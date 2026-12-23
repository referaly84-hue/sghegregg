// @ts-nocheck
// Teams/leagues seed, code registry, VAR eval, file DB flush, national teams, breaks, club families, discipline, ages & standings
// Extracted from server.ts (169 top-level statements).

import { computeExpectedPointsPair } from "./server_advanced_stats.ts";
import { computeTournamentStandings } from "./server_camps_tournaments.ts";
import { isManagedBundledLogo } from "./src/logos.ts";
import { StadiumRecord } from "./src/stadiums_catalog.ts";
import crypto3 from "crypto";
import fs3 from "fs";
import path3 from "path";

export function registerWorldDbModule(__srvCtx: any) {
  Object.defineProperties(__srvCtx, {
    CODES_FILE: { enumerable: true, configurable: true, get: () => CODES_FILE },
    COMPS: { enumerable: true, configurable: true, get: () => COMPS },
    CUP_PRIZE_SCALE: { enumerable: true, configurable: true, get: () => CUP_PRIZE_SCALE },
    DEFAULT_ASSISTANT_DETAILS: { enumerable: true, configurable: true, get: () => DEFAULT_ASSISTANT_DETAILS },
    DERBIES: { enumerable: true, configurable: true, get: () => DERBIES },
    DROPPED_TEAMS: { enumerable: true, configurable: true, get: () => DROPPED_TEAMS },
    FNL_PRIZE_SCALE: { enumerable: true, configurable: true, get: () => FNL_PRIZE_SCALE },
    FNL_TEAMS: { enumerable: true, configurable: true, get: () => FNL_TEAMS },
    FOREIGN_NT_FALLBACK_FIRST: { enumerable: true, configurable: true, get: () => FOREIGN_NT_FALLBACK_FIRST },
    FOREIGN_NT_FALLBACK_LAST: { enumerable: true, configurable: true, get: () => FOREIGN_NT_FALLBACK_LAST },
    FOREIGN_NT_NAME_BANKS: { enumerable: true, configurable: true, get: () => FOREIGN_NT_NAME_BANKS },
    FRIENDLY_COMP: { enumerable: true, configurable: true, get: () => FRIENDLY_COMP },
    FRIENDLY_PAY_OPPONENT: { enumerable: true, configurable: true, get: () => FRIENDLY_PAY_OPPONENT },
    GROUP: { enumerable: true, configurable: true, get: () => GROUP },
    INITIAL_RPL_BUDGETS: { enumerable: true, configurable: true, get: () => INITIAL_RPL_BUDGETS },
    LOWER: { enumerable: true, configurable: true, get: () => LOWER },
    NT_TID: { enumerable: true, configurable: true, get: () => NT_TID },
    PG_STATE: { enumerable: true, configurable: true, get: () => PG_STATE, set: (v: any) => { PG_STATE = v; } },
    POSES: { enumerable: true, configurable: true, get: () => POSES },
    RIVALRIES: { enumerable: true, configurable: true, get: () => RIVALRIES },
    RPL: { enumerable: true, configurable: true, get: () => RPL },
    RPL_PRIZE_SCALE: { enumerable: true, configurable: true, get: () => RPL_PRIZE_SCALE },
    RU_COLLATOR: { enumerable: true, configurable: true, get: () => RU_COLLATOR },
    S: { enumerable: true, configurable: true, get: () => S },
    _motRoundMemo: { enumerable: true, configurable: true, get: () => _motRoundMemo, set: (v: any) => { _motRoundMemo = v; } },
    _natStatsMemo: { enumerable: true, configurable: true, get: () => _natStatsMemo, set: (v: any) => { _natStatsMemo = v; } },
    _stadiumIdIdx: { enumerable: true, configurable: true, get: () => _stadiumIdIdx },
    _stadiumIdxLen: { enumerable: true, configurable: true, get: () => _stadiumIdxLen, set: (v: any) => { _stadiumIdxLen = v; } },
    _stadiumIdxRef: { enumerable: true, configurable: true, get: () => _stadiumIdxRef, set: (v: any) => { _stadiumIdxRef = v; } },
    _stadiumTeamIdx: { enumerable: true, configurable: true, get: () => _stadiumTeamIdx },
    addDays: { enumerable: true, configurable: true, get: () => addDays },
    age: { enumerable: true, configurable: true, get: () => age },
    ageOfPlayer: { enumerable: true, configurable: true, get: () => ageOfPlayer },
    ageOn: { enumerable: true, configurable: true, get: () => ageOn },
    agg: { enumerable: true, configurable: true, get: () => agg },
    assignFixtureWeather: { enumerable: true, configurable: true, get: () => assignFixtureWeather },
    banText: { enumerable: true, configurable: true, get: () => banText },
    bannedStaffText: { enumerable: true, configurable: true, get: () => bannedStaffText },
    clamp: { enumerable: true, configurable: true, get: () => clamp },
    clampJudgeScore2to10: { enumerable: true, configurable: true, get: () => clampJudgeScore2to10 },
    classifyMatchTier: { enumerable: true, configurable: true, get: () => classifyMatchTier },
    cleanBanByComp: { enumerable: true, configurable: true, get: () => cleanBanByComp },
    cleanYcByComp: { enumerable: true, configurable: true, get: () => cleanYcByComp },
    clubFamilyOf: { enumerable: true, configurable: true, get: () => clubFamilyOf },
    codeKey: { enumerable: true, configurable: true, get: () => codeKey },
    codeReg: { enumerable: true, configurable: true, get: () => codeReg, set: (v: any) => { codeReg = v; } },
    compName: { enumerable: true, configurable: true, get: () => compName },
    compOf: { enumerable: true, configurable: true, get: () => compOf },
    computeBreakWindow: { enumerable: true, configurable: true, get: () => computeBreakWindow },
    computeVarMatchEval: { enumerable: true, configurable: true, get: () => computeVarMatchEval },
    daysBetween: { enumerable: true, configurable: true, get: () => daysBetween },
    daysLabel: { enumerable: true, configurable: true, get: () => daysLabel },
    discCompTitle: { enumerable: true, configurable: true, get: () => discCompTitle },
    discKey: { enumerable: true, configurable: true, get: () => discKey },
    ensureMatch: { enumerable: true, configurable: true, get: () => ensureMatch },
    ensureMatches: { enumerable: true, configurable: true, get: () => ensureMatches },
    forEachMatchByIds: { enumerable: true, configurable: true, get: () => forEachMatchByIds },
    ensureNtTeams: { enumerable: true, configurable: true, get: () => ensureNtTeams },
    ensureTeamCodes: { enumerable: true, configurable: true, get: () => ensureTeamCodes },
    esc: { enumerable: true, configurable: true, get: () => esc },
    extractVarEpisodesFromEvents: { enumerable: true, configurable: true, get: () => extractVarEpisodesFromEvents },
    findLinkedNationalMatchByFixture: { enumerable: true, configurable: true, get: () => findLinkedNationalMatchByFixture },
    fixtureSupportsVar: { enumerable: true, configurable: true, get: () => fixtureSupportsVar },
    formatFeeDisplay: { enumerable: true, configurable: true, get: () => formatFeeDisplay },
    fx: { enumerable: true, configurable: true, get: () => fx },
    getBreakWindowForDate: { enumerable: true, configurable: true, get: () => getBreakWindowForDate },
    getCupWinnerForSeason: { enumerable: true, configurable: true, get: () => getCupWinnerForSeason },
    getCurrentGameDate: { enumerable: true, configurable: true, get: () => getCurrentGameDate },
    getCurrentRplRound: { enumerable: true, configurable: true, get: () => getCurrentRplRound },
    getDisc: { enumerable: true, configurable: true, get: () => getDisc },
    getFixtureTourKey: { enumerable: true, configurable: true, get: () => getFixtureTourKey },
    getMatch: { enumerable: true, configurable: true, get: () => getMatch },
    getTableForSeason: { enumerable: true, configurable: true, get: () => getTableForSeason },
    getTeamOfRoundStatsForComp: { enumerable: true, configurable: true, get: () => getTeamOfRoundStatsForComp },
    getTeamPowerScore: { enumerable: true, configurable: true, get: () => getTeamPowerScore },
    getTeamReputation: { enumerable: true, configurable: true, get: () => getTeamReputation },
    invalidateAgg: { enumerable: true, configurable: true, get: () => invalidateAgg },
    isAvail: { enumerable: true, configurable: true, get: () => isAvail },
    isBirthdayToday: { enumerable: true, configurable: true, get: () => isBirthdayToday },
    isClubOwned: { enumerable: true, configurable: true, get: () => isClubOwned },
    isFinalMatch: { enumerable: true, configurable: true, get: () => isFinalMatch },
    isInInternationalBreak: { enumerable: true, configurable: true, get: () => isInInternationalBreak },
    km: { enumerable: true, configurable: true, get: () => km },
    loadCodeRegistry: { enumerable: true, configurable: true, get: () => loadCodeRegistry },
    loanBusyWith: { enumerable: true, configurable: true, get: () => loanBusyWith },
    loanFromName: { enumerable: true, configurable: true, get: () => loanFromName },
    loanPoolFor: { enumerable: true, configurable: true, get: () => loanPoolFor },
    matchFetchInflight: { enumerable: true, configurable: true, get: () => matchFetchInflight },
    matchMissingCache: { enumerable: true, configurable: true, get: () => matchMissingCache },
    mcache: { enumerable: true, configurable: true, get: () => mcache },
    migrateDisciplineByComp: { enumerable: true, configurable: true, get: () => migrateDisciplineByComp },
    mkCode: { enumerable: true, configurable: true, get: () => mkCode },
    norm: { enumerable: true, configurable: true, get: () => norm },
    normDiscComp: { enumerable: true, configurable: true, get: () => normDiscComp },
    normStadStr: { enumerable: true, configurable: true, get: () => normStadStr },
    normalizeJudgeEvalPayload: { enumerable: true, configurable: true, get: () => normalizeJudgeEvalPayload },
    ntActiveIds: { enumerable: true, configurable: true, get: () => ntActiveIds },
    ntBreakHasMatches: { enumerable: true, configurable: true, get: () => ntBreakHasMatches },
    ntCurrent: { enumerable: true, configurable: true, get: () => ntCurrent },
    ntTypeOfTid: { enumerable: true, configurable: true, get: () => ntTypeOfTid },
    outText: { enumerable: true, configurable: true, get: () => outText },
    pgCodes: { enumerable: true, configurable: true, get: () => pgCodes, set: (v: any) => { pgCodes = v; } },
    player: { enumerable: true, configurable: true, get: () => player },
    putMatch: { enumerable: true, configurable: true, get: () => putMatch },
    putMatchNow: { enumerable: true, configurable: true, get: () => putMatchNow },
    removePlayerFromClubUsage: { enumerable: true, configurable: true, get: () => removePlayerFromClubUsage },
    rescheduleSeasonByBreakConfig: { enumerable: true, configurable: true, get: () => rescheduleSeasonByBreakConfig },
    rng: { enumerable: true, configurable: true, get: () => rng },
    rosterOf: { enumerable: true, configurable: true, get: () => rosterOf },
    roundLabel: { enumerable: true, configurable: true, get: () => roundLabel },
    ruDateStr: { enumerable: true, configurable: true, get: () => ruDateStr },
    ruPlural: { enumerable: true, configurable: true, get: () => ruPlural },
    sanitizeFeePair: { enumerable: true, configurable: true, get: () => sanitizeFeePair },
    sanitizeNoOvrRatingData: { enumerable: true, configurable: true, get: () => sanitizeNoOvrRatingData },
    save: { enumerable: true, configurable: true, get: () => save },
    saveCodeRegistry: { enumerable: true, configurable: true, get: () => saveCodeRegistry },
    saveNow: { enumerable: true, configurable: true, get: () => saveNow },
    saveT: { enumerable: true, configurable: true, get: () => saveT, set: (v: any) => { saveT = v; } },
    seasonFx: { enumerable: true, configurable: true, get: () => seasonFx },
    seed: { enumerable: true, configurable: true, get: () => seed },
    setMatchCache: { enumerable: true, configurable: true, get: () => setMatchCache },
    shuffle: { enumerable: true, configurable: true, get: () => shuffle },
    sisterIdsOf: { enumerable: true, configurable: true, get: () => sisterIdsOf },
    sleep: { enumerable: true, configurable: true, get: () => sleep },
    slugifyNtId: { enumerable: true, configurable: true, get: () => slugifyNtId },
    squadOf: { enumerable: true, configurable: true, get: () => squadOf },
    stripNationalOpponentCountry: { enumerable: true, configurable: true, get: () => stripNationalOpponentCountry },
    stripVenueDecorations: { enumerable: true, configurable: true, get: () => stripVenueDecorations },
    syncInternationalBreaksFromSeasonConfig: { enumerable: true, configurable: true, get: () => syncInternationalBreaksFromSeasonConfig },
    syncPlayerAges: { enumerable: true, configurable: true, get: () => syncPlayerAges },
    table: { enumerable: true, configurable: true, get: () => table },
    team: { enumerable: true, configurable: true, get: () => team },
    teamLogo: { enumerable: true, configurable: true, get: () => teamLogo },
    tn: { enumerable: true, configurable: true, get: () => tn },
    todayMsk: { enumerable: true, configurable: true, get: () => todayMsk },
    tryAutoRegisterPlayer: { enumerable: true, configurable: true, get: () => tryAutoRegisterPlayer },
    uid: { enumerable: true, configurable: true, get: () => uid },
    unavailText: { enumerable: true, configurable: true, get: () => unavailText },
    upsertNtHeadCoach: { enumerable: true, configurable: true, get: () => upsertNtHeadCoach },
    winnerOf: { enumerable: true, configurable: true, get: () => winnerOf },
  });

var uid = () => crypto3.randomBytes(5).toString("hex");

var mkCode = () => {
  const a = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let s = "";
  for (let i = 0; i < 8; i++) s += a[crypto3.randomInt(a.length)];
  return s.slice(0, 4) + "-" + s.slice(4);
};

var CODES_FILE = process.env.CODES_FILE || path3.join(__srvCtx.__dirname, "club_codes.json");

var RU_TO_EN_MAP = {
  "\u0410": "A",
  "\u0412": "B",
  "\u0421": "C",
  "\u0415": "E",
  "\u041D": "H",
  "\u041A": "K",
  "\u041C": "M",
  "\u041E": "O",
  "\u0420": "P",
  "\u0422": "T",
  "\u0425": "X",
  "\u0423": "Y"
};

var codeKey = (s) => {
  let str = String(s || "").toUpperCase().replace(/[\s\-_]/g, "");
  for (const [ru, en] of Object.entries(RU_TO_EN_MAP)) {
    str = str.split(ru).join(en);
  }
  return str;
};

var codeReg = { clubs: {} };

var pgCodes = null;

function loadCodeRegistry() {
  if (__srvCtx.pgActive && pgCodes) {
    codeReg = { admin: pgCodes.admin, clubs: { ...pgCodes.clubs } };
    return;
  }
  try {
    const j = JSON.parse(fs3.readFileSync(CODES_FILE, "utf8"));
    codeReg = { admin: j.admin, clubs: j.clubs && typeof j.clubs === "object" ? j.clubs : {} };
  } catch {
    codeReg = { clubs: {} };
  }
}

var _codeSaveRunning = false;
var _codeSaveQueued = false;

function saveCodeRegistry() {
  if (__srvCtx.pgActive) {
    pgCodes = { admin: codeReg.admin, clubs: { ...codeReg.clubs } };
    __srvCtx.pgSyncCodes(codeReg);
    return;
  }
  if (process.env.NODE_ENV === "test") return;
  if (_codeSaveRunning) {
    _codeSaveQueued = true;
    return;
  }
  _codeSaveRunning = true;
  let payload = "";
  try {
    payload = JSON.stringify(codeReg, null, 2);
  } catch (e: any) {
    _codeSaveRunning = false;
    console.error("codes save:", e?.message || e);
    return;
  }
  const tmpFile = CODES_FILE + ".tmp";
  fs3.promises.writeFile(tmpFile, payload)
    .then(() => fs3.promises.rename(tmpFile, CODES_FILE))
    .catch((e: any) => {
      console.error("codes save:", e?.message || e);
    })
    .finally(() => {
      _codeSaveRunning = false;
      if (_codeSaveQueued) {
        _codeSaveQueued = false;
        saveCodeRegistry();
      }
    });
}

function ensureTeamCodes() {
  if (!codeReg.admin || !Object.keys(codeReg.clubs || {}).length) loadCodeRegistry();
  if (!__srvCtx.db || !Array.isArray(__srvCtx.db.teams)) return;
  const byNorm = /* @__PURE__ */ new Map();
  for (const [name, c] of Object.entries(codeReg.clubs)) byNorm.set(norm(name), c);
  const used = new Set(Object.values(codeReg.clubs).map(codeKey));
  if (codeReg.admin) used.add(codeKey(codeReg.admin));
  let dirty = false;
  for (const t of __srvCtx.db.teams) {
    const k = norm(t.name);
    let c = byNorm.get(k);
    if (!c) {
      c = t.code && !used.has(codeKey(t.code)) ? t.code : "";
      while (!c || used.has(codeKey(c))) c = mkCode();
      codeReg.clubs[t.name] = c;
      byNorm.set(k, c);
      used.add(codeKey(c));
      dirty = true;
    }
    t.code = c;
  }
  const envAdmin = process.env.ADMIN_CODE;
  const secAdmin = __srvCtx.HARDCODED.adminCode;
  if (secAdmin && codeReg.admin !== secAdmin) {
    codeReg.admin = secAdmin;
    dirty = true;
  } else if (!codeReg.admin) {
    codeReg.admin = __srvCtx.db.settings?.adminCode || mkCode();
    dirty = true;
  }
  if (__srvCtx.db.settings && !envAdmin) __srvCtx.db.settings.adminCode = codeReg.admin;
  if (dirty) saveCodeRegistry();
}

var clamp = (v, a, b) => Math.max(a, Math.min(b, v));

var norm = (s) => String(s || "").toLowerCase().replace(/ё/g, "\u0435").replace(/[^a-zа-я0-9]+/g, " ").trim();

var sleep = (ms) => new Promise((r) => setTimeout(r, ms));

var addDays = (d, n) => {
  const t = /* @__PURE__ */ new Date(d + "T12:00:00Z");
  t.setUTCDate(t.getUTCDate() + n);
  return t.toISOString().slice(0, 10);
};

var daysBetween = (a, b) => Math.round(((/* @__PURE__ */ new Date(b + "T12:00:00Z")).getTime() - (/* @__PURE__ */ new Date(a + "T12:00:00Z")).getTime()) / 864e5);

var esc = (s) => String(s == null ? "" : s).replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c] || c);

function rng(seed2) {
  let a = 0;
  for (const c of String(seed2)) a = a * 31 + c.charCodeAt(0) >>> 0;
  return () => {
    a |= 0;
    a = a + 1831565813 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

function shuffle(arr, r) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function km(a, b) {
  if (!a || !b || a.lat == null || b.lat == null) return null;
  const R = 6371, t = (x) => x * Math.PI / 180;
  const dLa = t(b.lat - a.lat), dLo = t(b.lon - a.lon);
  const h = Math.sin(dLa / 2) ** 2 + Math.cos(t(a.lat)) * Math.cos(t(b.lat)) * Math.sin(dLo / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.sqrt(h)) / 10) * 10;
}

var RPL = [
  ["\u0417\u0435\u043D\u0438\u0442", "\u0421\u0430\u043D\u043A\u0442-\u041F\u0435\u0442\u0435\u0440\u0431\u0443\u0440\u0433", 59.95, 30.32, "\u0413\u0430\u0437\u043F\u0440\u043E\u043C \u0410\u0440\u0435\u043D\u0430"],
  ["\u041A\u0440\u0430\u0441\u043D\u043E\u0434\u0430\u0440", "\u041A\u0440\u0430\u0441\u043D\u043E\u0434\u0430\u0440", 45.04, 38.97, "\u041F\u0430\u0440\u043A \u041A\u0440\u0430\u0441\u043D\u043E\u0434\u0430\u0440"],
  ["\u041B\u043E\u043A\u043E\u043C\u043E\u0442\u0438\u0432", "\u041C\u043E\u0441\u043A\u0432\u0430", 55.81, 37.74, "\u0420\u0416\u0414 \u0410\u0440\u0435\u043D\u0430"],
  ["\u0421\u043F\u0430\u0440\u0442\u0430\u043A", "\u041C\u043E\u0441\u043A\u0432\u0430", 55.82, 37.44, "\u041B\u0443\u043A\u043E\u0439\u043B \u0410\u0440\u0435\u043D\u0430"],
  ["\u0426\u0421\u041A\u0410", "\u041C\u043E\u0441\u043A\u0432\u0430", 55.79, 37.53, "\u0412\u042D\u0411 \u0410\u0440\u0435\u043D\u0430"],
  ["\u0411\u0430\u043B\u0442\u0438\u043A\u0430", "\u041A\u0430\u043B\u0438\u043D\u0438\u043D\u0433\u0440\u0430\u0434", 54.71, 20.51, "\u0420\u043E\u0441\u0442\u0435\u0445 \u0410\u0440\u0435\u043D\u0430"],
  ["\u0414\u0438\u043D\u0430\u043C\u043E \u041C\u043E\u0441\u043A\u0432\u0430", "\u041C\u043E\u0441\u043A\u0432\u0430", 55.79, 37.56, "\u0412\u0422\u0411 \u0410\u0440\u0435\u043D\u0430"],
  ["\u0420\u0443\u0431\u0438\u043D", "\u041A\u0430\u0437\u0430\u043D\u044C", 55.79, 49.12, "\u0410\u043A \u0411\u0430\u0440\u0441 \u0410\u0440\u0435\u043D\u0430"],
  ["\u0410\u0445\u043C\u0430\u0442", "\u0413\u0440\u043E\u0437\u043D\u044B\u0439", 43.32, 45.69, "\u0410\u0445\u043C\u0430\u0442-\u0410\u0440\u0435\u043D\u0430"],
  ["\u0420\u043E\u0441\u0442\u043E\u0432", "\u0420\u043E\u0441\u0442\u043E\u0432-\u043D\u0430-\u0414\u043E\u043D\u0443", 47.22, 39.72, "\u0420\u043E\u0441\u0442\u043E\u0432 \u0410\u0440\u0435\u043D\u0430"],
  ["\u041A\u0440\u044B\u043B\u044C\u044F \u0421\u043E\u0432\u0435\u0442\u043E\u0432", "\u0421\u0430\u043C\u0430\u0440\u0430", 53.2, 50.15, "\u0421\u043E\u043B\u0438\u0434\u0430\u0440\u043D\u043E\u0441\u0442\u044C \u0410\u0440\u0435\u043D\u0430"],
  ["\u041E\u0440\u0435\u043D\u0431\u0443\u0440\u0433", "\u041E\u0440\u0435\u043D\u0431\u0443\u0440\u0433", 51.77, 55.1, "\u0413\u0430\u0437\u043E\u0432\u0438\u043A"],
  ["\u0410\u043A\u0440\u043E\u043D", "\u0422\u043E\u043B\u044C\u044F\u0442\u0442\u0438", 53.5, 49.42, "\u041A\u0440\u0438\u0441\u0442\u0430\u043B\u043B"],
  ["\u0414\u0438\u043D\u0430\u043C\u043E \u041C\u0430\u0445\u0430\u0447\u043A\u0430\u043B\u0430", "\u041C\u0430\u0445\u0430\u0447\u043A\u0430\u043B\u0430", 42.98, 47.5, "\u0410\u043D\u0436\u0438-\u0410\u0440\u0435\u043D\u0430"],
  ["\u0420\u043E\u0434\u0438\u043D\u0430", "\u041C\u043E\u0441\u043A\u0432\u0430", 55.75, 37.61, "\u0421\u043F\u0430\u0440\u0442\u0430\u043A\u043E\u0432\u0435\u0446"],
  ["\u0424\u0430\u043A\u0435\u043B", "\u0412\u043E\u0440\u043E\u043D\u0435\u0436", 51.67, 39.18, "\u0424\u0430\u043A\u0435\u043B \u0410\u0440\u0435\u043D\u0430"]
];

var FNL_TEAMS = [
  ["\u0410\u0440\u0441\u0435\u043D\u0430\u043B \u0422\u0443\u043B\u0430", "\u0422\u0443\u043B\u0430", 54.19, 37.61, "\u0410\u0440\u0441\u0435\u043D\u0430\u043B"],
  ["\u0412\u0435\u043B\u0435\u0441", "\u041C\u043E\u0441\u043A\u0432\u0430", 55.7, 37.6, "\u0421\u043F\u0430\u0440\u0442\u0430\u043A\u043E\u0432\u0435\u0446"],
  ["\u0412\u043E\u043B\u0433\u0430", "\u0423\u043B\u044C\u044F\u043D\u043E\u0432\u0441\u043A", 54.32, 48.39, "\u0422\u0440\u0443\u0434"],
  ["\u0415\u043D\u0438\u0441\u0435\u0439", "\u041A\u0440\u0430\u0441\u043D\u043E\u044F\u0440\u0441\u043A", 56.01, 92.87, "\u0426\u0435\u043D\u0442\u0440\u0430\u043B\u044C\u043D\u044B\u0439"],
  ["\u041A\u0410\u041C\u0410\u0417", "\u041D\u0430\u0431\u0435\u0440\u0435\u0436\u043D\u044B\u0435 \u0427\u0435\u043B\u043D\u044B", 55.74, 52.41, "\u041A\u0410\u041C\u0410\u0417"],
  ["\u041B\u0435\u043D\u0438\u043D\u0433\u0440\u0430\u0434\u0435\u0446", "\u0421\u0430\u043D\u043A\u0442-\u041F\u0435\u0442\u0435\u0440\u0431\u0443\u0440\u0433", 59.93, 30.3, "\u0420\u043E\u0449\u0438\u043D\u043E \u0410\u0440\u0435\u043D\u0430"],
  ["\u041D\u0435\u0444\u0442\u0435\u0445\u0438\u043C\u0438\u043A", "\u041D\u0438\u0436\u043D\u0435\u043A\u0430\u043C\u0441\u043A", 55.64, 51.82, "\u041D\u0435\u0444\u0442\u0435\u0445\u0438\u043C\u0438\u043A"],
  ["\u041D\u0438\u0436\u043D\u0438\u0439 \u041D\u043E\u0432\u0433\u043E\u0440\u043E\u0434", "\u041D\u0438\u0436\u043D\u0438\u0439 \u041D\u043E\u0432\u0433\u043E\u0440\u043E\u0434", 56.33, 44, "\u0421\u0442\u0430\u0434\u0438\u043E\u043D \u041D\u0438\u0436\u043D\u0438\u0439 \u041D\u043E\u0432\u0433\u043E\u0440\u043E\u0434"],
  ["\u0420\u043E\u0442\u043E\u0440", "\u0412\u043E\u043B\u0433\u043E\u0433\u0440\u0430\u0434", 48.73, 44.55, "\u0412\u043E\u043B\u0433\u043E\u0433\u0440\u0430\u0434 \u0410\u0440\u0435\u043D\u0430"],
  ["\u0421\u041A\u0410-\u0425\u0430\u0431\u0430\u0440\u043E\u0432\u0441\u043A", "\u0425\u0430\u0431\u0430\u0440\u043E\u0432\u0441\u043A", 48.48, 135.07, "\u0421\u0442\u0430\u0434\u0438\u043E\u043D \u0438\u043C. \u041B\u0435\u043D\u0438\u043D\u0430"],
  ["\u0421\u043E\u0447\u0438", "\u0421\u043E\u0447\u0438", 43.6, 39.73, "\u0424\u0438\u0448\u0442"],
  ["\u0421\u043F\u0430\u0440\u0442\u0430\u043A \u041A\u043E\u0441\u0442\u0440\u043E\u043C\u0430", "\u041A\u043E\u0441\u0442\u0440\u043E\u043C\u0430", 57.77, 40.93, "\u0423\u0440\u043E\u0436\u0430\u0439"],
  ["\u0422\u0435\u043A\u0441\u0442\u0438\u043B\u044C\u0449\u0438\u043A", "\u0418\u0432\u0430\u043D\u043E\u0432\u043E", 57, 40.97, "\u0422\u0435\u043A\u0441\u0442\u0438\u043B\u044C\u0449\u0438\u043A"],
  ["\u0422\u043E\u0440\u043F\u0435\u0434\u043E", "\u041C\u043E\u0441\u043A\u0432\u0430", 55.71, 37.65, "\u0411\u0421\u0410 \u041B\u0443\u0436\u043D\u0438\u043A\u0438"],
  ["\u0423\u0440\u0430\u043B", "\u0415\u043A\u0430\u0442\u0435\u0440\u0438\u043D\u0431\u0443\u0440\u0433", 56.83, 60.57, "\u0415\u043A\u0430\u0442\u0435\u0440\u0438\u043D\u0431\u0443\u0440\u0433 \u0410\u0440\u0435\u043D\u0430"],
  ["\u0423\u0444\u0430", "\u0423\u0444\u0430", 54.74, 55.97, "\u041D\u0435\u0444\u0442\u044F\u043D\u0438\u043A"],
  ["\u0427\u0435\u043B\u044F\u0431\u0438\u043D\u0441\u043A", "\u0427\u0435\u043B\u044F\u0431\u0438\u043D\u0441\u043A", 55.16, 61.4, "\u0426\u0435\u043D\u0442\u0440\u0430\u043B\u044C\u043D\u044B\u0439"],
  ["\u0428\u0438\u043D\u043D\u0438\u043A", "\u042F\u0440\u043E\u0441\u043B\u0430\u0432\u043B\u044C", 57.63, 39.87, "\u0428\u0438\u043D\u043D\u0438\u043A"]
];

var LOWER = {
  "2la_gold": [
    "\u0414\u0438\u043D\u0430\u043C\u043E \u041A\u0438\u0440\u043E\u0432",
    "\u0420\u043E\u0434\u0438\u043D\u0430-2",
    "\u0414\u0438\u043D\u0430\u043C\u043E-\u0412\u043B\u0430\u0434\u0438\u0432\u043E\u0441\u0442\u043E\u043A",
    "\u0410\u043B\u0430\u043D\u0438\u044F",
    "\u0421\u0438\u0431\u0438\u0440\u044C",
    "\u0421\u043E\u043A\u043E\u043B",
    "\u0414\u0438\u043D\u0430\u043C\u043E-\u0411\u0440\u044F\u043D\u0441\u043A",
    "\u041C\u0430\u0448\u0443\u043A-\u041A\u041C\u0412",
    "\u0412\u043E\u043B\u0433\u0430\u0440\u044C",
    "\u041A\u0430\u043B\u0443\u0433\u0430"
  ],
  "2la_silver": [
    "\u0417\u0435\u043D\u0438\u0442-2",
    "\u0410\u043C\u043A\u0430\u0440",
    "\u0422\u044E\u043C\u0435\u043D\u044C",
    "\u0422\u043E\u0440\u043F\u0435\u0434\u043E \u041C\u0438\u0430\u0441\u0441",
    "\u0414\u0438\u043D\u0430\u043C\u043E \u0421\u0442\u0430\u0432\u0440\u043E\u043F\u043E\u043B\u044C",
    "\u0414\u0438\u043D\u0430\u043C\u043E-2",
    "\u0418\u0440\u0442\u044B\u0448"
  ],
  "2lb_1": [
    "\u0421\u0435\u0432\u0430\u0441\u0442\u043E\u043F\u043E\u043B\u044C",
    "\u0420\u043E\u0441\u0442\u043E\u0432-2",
    "\u0428\u0430\u0445\u0442\u0451\u0440 \u0414",
    "\u041F\u043E\u0431\u0435\u0434\u0430",
    "\u0420\u0443\u0431\u0438\u043D \u042F\u043B\u0442\u0430",
    "\u0414\u0440\u0443\u0436\u0431\u0430",
    "\u041A\u044B\u0437\u044B\u043B\u0442\u0430\u0448",
    "\u041D\u0430\u0440\u0442",
    "\u0421\u043F\u0430\u0440\u0442\u0430\u043A-\u041D\u0430\u043B\u044C\u0447\u0438\u043A",
    "\u0417\u0430\u0440\u044F",
    "\u041D\u0435\u0444\u0442\u044F\u043D\u0438\u043A \u0418",
    "\u0410\u0441\u0442\u0440\u0430\u0445\u0430\u043D\u044C",
    "\u0410\u043D\u0433\u0443\u0448\u0442",
    "\u0427\u0430\u0439\u043A\u0430-\u041C",
    "\u0414\u0438\u043D\u0430\u043C\u043E-2 \u041C\u0445"
  ],
  "2lb_2": [
    "\u041C\u0443\u0440\u043E\u043C",
    "\u0414\u0438\u043D\u0430\u043C\u043E-\u0421\u041F\u0431",
    "\u0427\u0435\u0440\u0442\u0430\u043D\u043E\u0432\u043E-\u043C\u043E\u043B.",
    "\u041B\u0443\u043A\u0438-\u042D\u043D\u0435\u0440\u0433\u0438\u044F",
    "\u0411\u0430\u043B\u0442\u0438\u043A\u0430-2",
    "\u041A\u043E\u0441\u043C\u043E\u0441",
    "\u0422\u0432\u0435\u0440\u044C",
    "\u0422\u043E\u0440\u043F\u0435\u0434\u043E-\u0412\u043B\u0430\u0434\u0438\u043C\u0438\u0440",
    "\u0427\u0435\u0440\u0435\u043F\u043E\u0432\u0435\u0446",
    "\u0421\u043F\u0430\u0440\u0442\u0430\u043A-2",
    "\u0414\u0438\u043D\u0430\u043C\u043E \u0412\u0433",
    "\u0417\u0432\u0435\u0437\u0434\u0430 \u0421\u041F\u0431",
    "\u0415\u043D\u0438\u0441\u0435\u0439-2",
    "\u0418\u0441\u043A\u0440\u0430",
    "\u0418\u0440\u043A\u0443\u0442\u0441\u043A"
  ],
  "2lb_3": [
    "\u0421\u043F\u0430\u0440\u0442\u0430\u043A \u0422\u043C",
    "\u0412\u043E\u043B\u043D\u0430",
    "\u0421\u0430\u043B\u044E\u0442 \u0411\u0435\u043B\u0433\u043E\u0440\u043E\u0434",
    "\u0420\u044F\u0437\u0430\u043D\u044C",
    "\u041C\u0435\u0442\u0430\u043B\u043B\u0443\u0440\u0433 \u041B\u043F",
    "\u041B\u0435\u043E\u043D \u0421\u0430\u0442\u0443\u0440\u043D",
    "\u0420\u043E\u0434\u0438\u043D\u0430-3",
    "\u0428\u0443\u043C\u0431\u0440\u0430\u0442",
    "\u041E\u0440\u0451\u043B",
    "\u0410\u0432\u0430\u043D\u0433\u0430\u0440\u0434 \u041A",
    "\u0421\u0442\u0440\u043E\u0433\u0438\u043D\u043E",
    "\u0421\u041A\u0410-\u0425\u0430\u0431\u0430\u0440\u043E\u0432\u0441\u043A-2",
    "\u0417\u0435\u043D\u0438\u0442 \u041F\u0437",
    "\u0420\u043E\u0442\u043E\u0440-2",
    "\u0410\u0440\u0441\u0435\u043D\u0430\u043B-2",
    "\u041A\u0432\u0430\u043D\u0442"
  ],
  "2lb_4": [
    "\u0425\u0438\u043C\u0438\u043A \u0414\u0437",
    "\u041A\u0414\u0412",
    "\u041F\u043E\u0431\u0435\u0434\u0430 \u041D\u041D",
    "\u0410\u043A\u0440\u043E\u043D-2",
    "\u041A\u0440\u044B\u043B\u044C\u044F \u0421\u043E\u0432\u0435\u0442\u043E\u0432-2",
    "\u0414\u0438\u043D\u0430\u043C\u043E-\u0411\u0430\u0440\u043D\u0430\u0443\u043B",
    "\u041E\u0440\u0435\u043D\u0431\u0443\u0440\u0433-2",
    "\u0418\u0436\u0435\u0432\u0441\u043A",
    "\u0423\u0440\u0430\u043B-2",
    "\u0420\u0443\u0431\u0438\u043D-2",
    "\u041D\u043E\u0441\u0442\u0430",
    "\u0427\u0435\u043B\u044F\u0431\u0438\u043D\u0441\u043A-2"
  ],
  "media": [
    "2Drots",
    "\u0410\u043C\u043A\u0430\u043B",
    "\u0411\u0440\u043E\u0443\u043A\u0438 (Brokeboys)",
    "\u0424\u041A 10",
    "Lit Energy",
    "\u0421\u0438\u043D\u0434\u0415\u043A\u0430\u0442",
    "\u0421\u041A\u0410 \u0420\u043E\u0441\u0442\u043E\u0432",
    "\u041D\u0430\u0440\u043E\u0434\u043D\u0430\u044F \u041A\u043E\u043C\u0430\u043D\u0434\u0430",
    "Fight Nights",
    "Prime Squad",
    "\u0410\u043F\u0441\u043D\u044B",
    "\u041C\u0430\u0442\u0447 \u0422\u0412"
  ],
  "media_div2": [
    "FC ARS",
    "\xAB\u0424\xBB \u041C\u043E\u0441\u043A\u0432\u0430",
    "\u0410\u043B\u044C\u0442\u0435\u0440\u043E\u043D",
    "\u0410\u043D\u0436\u0438",
    "\u0413\u043E\u0440\u043A\u0438",
    "\u0424\u041A Vibe",
    "\u0424\u041A \u041F\u041F",
    "\u0424\u041A \u042E\u041D\u0418\u0421\u041E\u041D"
  ]
};

var DROPPED_TEAMS = [
  "Rocket Team",
  "\u0411\u0430\u043D\u043A\u0430",
  "\u0427\u0438\u0441\u0442\u043E \u041F\u0438\u0442\u0435\u0440",
  "\u042D\u0433\u0440\u0438\u0441\u0438"
];

var COMPS = [
  { id: "rpl", name: "\u0420\u041F\u041B", type: "league", tier: 1, level: "1-\u0439 \u0443\u0440\u043E\u0432\u0435\u043D\u044C (16 \u043A\u043E\u043C\u0430\u043D\u0434)", logo: "/logos/leagues/rpl.svg" },
  { id: "supercup", name: "\u0421\u0443\u043F\u0435\u0440\u043A\u0443\u0431\u043E\u043A \u0420\u043E\u0441\u0441\u0438\u0438", type: "cup", level: "\u0421\u0443\u043F\u0435\u0440\u043A\u0443\u0431\u043E\u043A \xB7 \u041C\u0430\u0442\u0447 \u0437\u0430 \u0442\u0440\u043E\u0444\u0435\u0439", logo: "/logos/leagues/supercup.svg" },
  { id: "cup", name: "\u041A\u0443\u0431\u043E\u043A \u0420\u043E\u0441\u0441\u0438\u0438", type: "cup", level: "\u041D\u0430\u0446\u0438\u043E\u043D\u0430\u043B\u044C\u043D\u044B\u0439 \u043A\u0443\u0431\u043E\u043A", logo: "/logos/leagues/cup.svg" },
  { id: "playoff", name: "\u0421\u0442\u044B\u043A\u043E\u0432\u044B\u0435 \u043C\u0430\u0442\u0447\u0438", type: "cup", tier: 1, level: "\u041F\u0435\u0440\u0435\u0445\u043E\u0434\u043D\u044B\u0435 \u0441\u0442\u044B\u043A\u0438 \u043B\u0438\u0433", logo: "/logos/leagues/rpl.svg" },
  { id: "fnl", name: "\u041F\u0435\u0440\u0432\u0430\u044F \u043B\u0438\u0433\u0430", type: "league", tier: 2, level: "2-\u0439 \u0443\u0440\u043E\u0432\u0435\u043D\u044C (18 \u043A\u043E\u043C\u0430\u043D\u0434)", logo: "/logos/leagues/fnl.svg" },
  { id: "2la_gold", name: "\u0412\u0442\u043E\u0440\u0430\u044F \u043B\u0438\u0433\u0430 \u0410 \xB7 \u0417\u043E\u043B\u043E\u0442\u043E", type: "league", tier: 3, cat: "2la", level: "3-\u0439 \u0443\u0440\u043E\u0432\u0435\u043D\u044C (10 \u043A\u043E\u043C\u0430\u043D\u0434)", logo: "/logos/leagues/2la.svg" },
  { id: "2la_silver", name: "\u0412\u0442\u043E\u0440\u0430\u044F \u043B\u0438\u0433\u0430 \u0410 \xB7 \u0421\u0435\u0440\u0435\u0431\u0440\u043E", type: "league", tier: 3, cat: "2la", level: "3-\u0439 \u0443\u0440\u043E\u0432\u0435\u043D\u044C (7 \u043A\u043E\u043C\u0430\u043D\u0434)", logo: "/logos/leagues/2la.svg" },
  { id: "2lb_1", name: "\u0412\u0442\u043E\u0440\u0430\u044F \u043B\u0438\u0433\u0430 \u0411 \xB7 \u0413\u0440\u0443\u043F\u043F\u0430 1 (\u042E\u0433)", type: "league", tier: 4, cat: "2lb", level: "4-\u0439 \u0443\u0440\u043E\u0432\u0435\u043D\u044C (15 \u043A\u043E\u043C\u0430\u043D\u0434)", logo: "/logos/leagues/2lb.svg" },
  { id: "2lb_2", name: "\u0412\u0442\u043E\u0440\u0430\u044F \u043B\u0438\u0433\u0430 \u0411 \xB7 \u0413\u0440\u0443\u043F\u043F\u0430 2 (\u0417\u0430\u043F\u0430\u0434)", type: "league", tier: 4, cat: "2lb", level: "4-\u0439 \u0443\u0440\u043E\u0432\u0435\u043D\u044C (15 \u043A\u043E\u043C\u0430\u043D\u0434)", logo: "/logos/leagues/2lb.svg" },
  { id: "2lb_3", name: "\u0412\u0442\u043E\u0440\u0430\u044F \u043B\u0438\u0433\u0430 \u0411 \xB7 \u0413\u0440\u0443\u043F\u043F\u0430 3 (\u0426\u0435\u043D\u0442\u0440)", type: "league", tier: 4, cat: "2lb", level: "4-\u0439 \u0443\u0440\u043E\u0432\u0435\u043D\u044C (16 \u043A\u043E\u043C\u0430\u043D\u0434)", logo: "/logos/leagues/2lb.svg" },
  { id: "2lb_4", name: "\u0412\u0442\u043E\u0440\u0430\u044F \u043B\u0438\u0433\u0430 \u0411 \xB7 \u0413\u0440\u0443\u043F\u043F\u0430 4 (\u0423\u0440\u0430\u043B)", type: "league", tier: 4, cat: "2lb", level: "4-\u0439 \u0443\u0440\u043E\u0432\u0435\u043D\u044C (12 \u043A\u043E\u043C\u0430\u043D\u0434)", logo: "/logos/leagues/2lb.svg" },
  { id: "media", name: "Winline \u041C\u0435\u0434\u0438\u0439\u043D\u0430\u044F \u0444\u0443\u0442\u0431\u043E\u043B\u044C\u043D\u0430\u044F \u043B\u0438\u0433\u0430 (7-\u0441\u0435\u0437\u043E\u043D)", type: "league", tier: 5, level: "\u041C\u0435\u0434\u0438\u0430\u043B\u0438\u0433\u0430 \xB7 12 \u043A\u043E\u043C\u0430\u043D\u0434", logo: "/logos/leagues/media.svg" },
  { id: "media_div2", name: "\u0412\u0442\u043E\u0440\u043E\u0439 \u0434\u0438\u0432\u0438\u0437\u0438\u043E\u043D (\u041C\u0435\u0434\u0438\u0430\u043B\u0438\u0433\u0430)", type: "league", tier: 6, level: "8 \u043A\u043E\u043C\u0430\u043D\u0434 \xB7 \u041F\u043B\u0435\u0439-\u043E\u0444\u0444 \u0442\u043E\u043F-4", logo: "/logos/leagues/media.svg" },
  { id: "media_cup", name: "Winline \u041A\u0443\u0431\u043E\u043A \u041B\u0438\u0433\u0438 (2026)", type: "cup", tier: 5, level: "20 \u043A\u043E\u043C\u0430\u043D\u0434 \xB7 4 \u0433\u0440\u0443\u043F\u043F\u044B \u043F\u043E 5 \u043A\u043E\u043C\u0430\u043D\u0434", logo: "/logos/leagues/media.svg" },
  { id: "friendly_match", name: "\u0422\u043E\u0432\u0430\u0440\u0438\u0449\u0435\u0441\u043A\u0438\u0435 \u043C\u0430\u0442\u0447\u0438", type: "friendly", level: "\u0422\u043E\u0432\u0430\u0440\u0438\u0449\u0435\u0441\u043A\u0438\u0435 \u043C\u0430\u0442\u0447\u0438 \u0432 \u043F\u0430\u0443\u0437\u044B \u043D\u0430 \u0441\u0431\u043E\u0440\u043D\u044B\u0435", logo: "/logos/leagues/cup.svg" },
  { id: "national", name: "Сборная России", type: "national", level: "Международные и товарищеские матчи", logo: "/logos/russia.svg" },
  { id: "national_u21", name: "Сборная России U21", type: "national", level: "Молодёжная сборная до 21 года", logo: "/logos/russia-u21.svg" },
  { id: "europe", name: "\u0415\u0432\u0440\u043E\u043F\u0430 (\u0437\u0430\u0440\u0443\u0431\u0435\u0436\u043D\u044B\u0435 \u043A\u043B\u0443\u0431\u044B)", type: "abroad", tier: 99, level: "\u0415\u0432\u0440\u043E\u043F\u0435\u0439\u0441\u043A\u0438\u0435 \u0438 \u0437\u0430\u0440\u0443\u0431\u0435\u0436\u043D\u044B\u0435 \u043A\u043B\u0443\u0431\u044B", logo: "/logos/leagues/cup.svg" }
];

var FRIENDLY_COMP = "friendly_match";

var FRIENDLY_PAY_OPPONENT = true;

var DERBIES = [
  ["\u0421\u043F\u0430\u0440\u0442\u0430\u043A", "\u0426\u0421\u041A\u0410", "\u0414\u0435\u0440\u0431\u0438 \u0432\u0441\u0435\u044F \u0420\u0443\u0441\u0438", "\u042D\u0442\u043E \u043F\u0440\u043E\u0442\u0438\u0432\u043E\u0441\u0442\u043E\u044F\u043D\u0438\u0435 \u0443\u0436\u0435 \u043C\u043D\u043E\u0433\u043E \u0434\u0435\u0441\u044F\u0442\u0438\u043B\u0435\u0442\u0438\u0439 \u043D\u0430\u0437\u044B\u0432\u0430\u044E\u0442 \u0433\u043B\u0430\u0432\u043D\u044B\u043C \u0434\u0435\u0440\u0431\u0438 \u0420\u043E\u0441\u0441\u0438\u0438. \u0418\u0441\u0442\u043E\u0440\u0438\u044F \u0432\u0441\u0442\u0440\u0435\u0447 \u043D\u0430\u0441\u0447\u0438\u0442\u044B\u0432\u0430\u0435\u0442 \u0431\u043E\u043B\u0435\u0435 \u0432\u0435\u043A\u0430, \u0430 \u043C\u0430\u0442\u0447\u0438 \u043F\u043E\u0447\u0442\u0438 \u0432\u0441\u0435\u0433\u0434\u0430 \u0441\u043E\u043F\u0440\u043E\u0432\u043E\u0436\u0434\u0430\u044E\u0442\u0441\u044F \u043F\u043E\u0432\u044B\u0448\u0435\u043D\u043D\u044B\u043C \u043D\u0430\u043F\u0440\u044F\u0436\u0435\u043D\u0438\u0435\u043C \u0438 \u0441\u043A\u0430\u043D\u0434\u0430\u043B\u0430\u043C\u0438. \u041C\u043D\u043E\u0433\u0438\u0435 \u0438\u0437\u0432\u0435\u0441\u0442\u043D\u044B\u0435 \u043B\u0438\u0447\u043D\u043E\u0441\u0442\u0438 \u0432 \u0440\u043E\u0441\u0441\u0438\u0439\u0441\u043A\u043E\u043C \u0444\u0443\u0442\u0431\u043E\u043B\u0435, \u0432\u043A\u043B\u044E\u0447\u0430\u044F \u043F\u0440\u0435\u0437\u0438\u0434\u0435\u043D\u0442\u0430 \u0426\u0421\u041A\u0410 \u0415\u0432\u0433\u0435\u043D\u0438\u044F \u0413\u0438\u043D\u0435\u0440\u0430, \u043F\u043E\u0434\u0447\u0435\u0440\u043A\u0438\u0432\u0430\u044E\u0442, \u0447\u0442\u043E \u0432 \u0420\u041F\u041B \u0441\u0443\u0449\u0435\u0441\u0442\u0432\u0443\u0435\u0442 \u0442\u043E\u043B\u044C\u043A\u043E \u043E\u0434\u043D\u043E \u043D\u0430\u0441\u0442\u043E\u044F\u0449\u0435\u0435 \u0434\u0435\u0440\u0431\u0438 \u2014 \u043C\u0435\u0436\u0434\u0443 \u0430\u0440\u043C\u0435\u0439\u0446\u0430\u043C\u0438 \u0438 \u043A\u0440\u0430\u0441\u043D\u043E-\u0431\u0435\u043B\u044B\u043C\u0438. \u041F\u043E\u043C\u0438\u043C\u043E \u0438\u0441\u0442\u043E\u0440\u0438\u0447\u0435\u0441\u043A\u043E\u0439 \u0432\u0440\u0430\u0436\u0434\u044B, \u044D\u0442\u0438 \u043C\u0430\u0442\u0447\u0438 \u0447\u0430\u0441\u0442\u043E \u0438\u043C\u0435\u043B\u0438 \u0440\u0435\u0448\u0430\u044E\u0449\u0435\u0435 \u0437\u043D\u0430\u0447\u0435\u043D\u0438\u0435 \u0432 \u0447\u0435\u043C\u043F\u0438\u043E\u043D\u0441\u043A\u043E\u0439 \u0433\u043E\u043D\u043A\u0435, \u043A\u0430\u043A, \u043D\u0430\u043F\u0440\u0438\u043C\u0435\u0440, \u0432\u0441\u0442\u0440\u0435\u0447\u0430 2013 \u0433\u043E\u0434\u0430, \u0432\u043E \u043C\u043D\u043E\u0433\u043E\u043C \u043E\u043F\u0440\u0435\u0434\u0435\u043B\u0438\u0432\u0448\u0430\u044F \u0441\u0443\u0434\u044C\u0431\u0443 \u0437\u043E\u043B\u043E\u0442\u044B\u0445 \u043C\u0435\u0434\u0430\u043B\u0435\u0439"],
  ["\u0421\u043F\u0430\u0440\u0442\u0430\u043A", "\u0417\u0435\u043D\u0438\u0442", "\u0411\u0438\u0442\u0432\u0430 \u0434\u0432\u0443\u0445 \u0441\u0442\u043E\u043B\u0438\u0446", "\u0425\u043E\u0442\u044F \u043E\u0441\u0442\u0440\u0435\u0439\u0448\u0435\u0435 \u0441\u043E\u043F\u0435\u0440\u043D\u0438\u0447\u0435\u0441\u0442\u0432\u043E \u043C\u0435\u0436\u0434\u0443 \u043C\u043E\u0441\u043A\u043E\u0432\u0441\u043A\u0438\u043C \xAB\u0421\u043F\u0430\u0440\u0442\u0430\u043A\u043E\u043C\xBB \u0438 \u043F\u0435\u0442\u0435\u0440\u0431\u0443\u0440\u0433\u0441\u043A\u0438\u043C \xAB\u0417\u0435\u043D\u0438\u0442\u043E\u043C\xBB \u043D\u0430\u0447\u0430\u043B\u043E\u0441\u044C \u043E\u0442\u043D\u043E\u0441\u0438\u0442\u0435\u043B\u044C\u043D\u043E \u043D\u0435\u0434\u0430\u0432\u043D\u043E, \u0441 \u0441\u0435\u0440\u0435\u0434\u0438\u043D\u044B 2000-\u0445, \u043E\u043D\u043E \u0431\u044B\u0441\u0442\u0440\u043E \u0441\u0442\u0430\u043B\u043E \u043E\u0434\u043D\u0438\u043C \u0438\u0437 \u0441\u0430\u043C\u044B\u0445 \u043F\u0440\u0438\u043D\u0446\u0438\u043F\u0438\u0430\u043B\u044C\u043D\u044B\u0445 \u0432 \u0441\u0442\u0440\u0430\u043D\u0435. \u041F\u0438\u043A \u044D\u0442\u043E\u0433\u043E \u043F\u0440\u043E\u0442\u0438\u0432\u043E\u0441\u0442\u043E\u044F\u043D\u0438\u044F \u043F\u0440\u0438\u0448\u0435\u043B\u0441\u044F \u043D\u0430 \u0431\u043E\u0440\u044C\u0431\u0443 \u0437\u0430 \u0447\u0435\u043C\u043F\u0438\u043E\u043D\u0441\u0442\u0432\u043E \u0432 \u043A\u043E\u043D\u0446\u0435 2000-\u0445 \u0438 \u043D\u0430\u0447\u0430\u043B\u0435 2010-\u0445 \u0433\u043E\u0434\u043E\u0432. \u041C\u0430\u0442\u0447\u0438 \u043C\u0435\u0436\u0434\u0443 \u044D\u0442\u0438\u043C\u0438 \u043A\u043E\u043C\u0430\u043D\u0434\u0430\u043C\u0438 \u0432\u0441\u0435\u0433\u0434\u0430 \u043F\u0440\u0438\u0432\u043B\u0435\u043A\u0430\u044E\u0442 \u043E\u0433\u0440\u043E\u043C\u043D\u043E\u0435 \u0432\u043D\u0438\u043C\u0430\u043D\u0438\u0435 \u0438 \u0447\u0430\u0441\u0442\u043E \u0441\u043E\u043F\u0440\u043E\u0432\u043E\u0436\u0434\u0430\u044E\u0442\u0441\u044F \u044F\u0440\u043A\u0438\u043C\u0438 \u0438 \u0434\u0440\u0430\u043C\u0430\u0442\u0438\u0447\u043D\u044B\u043C\u0438 \u0441\u044E\u0436\u0435\u0442\u0430\u043C\u0438."],
  ["\u0421\u043F\u0430\u0440\u0442\u0430\u043A", "\u0414\u0438\u043D\u0430\u043C\u043E \u041C\u043E\u0441\u043A\u0432\u0430", "\u041C\u043E\u0441\u043A\u043E\u0432\u0441\u043A\u043E\u0435 \u0434\u0435\u0440\u0431\u0438", "\u042D\u0442\u043E \u043F\u0440\u043E\u0442\u0438\u0432\u043E\u0441\u0442\u043E\u044F\u043D\u0438\u0435 \u044F\u0432\u043B\u044F\u0435\u0442\u0441\u044F \u0441\u0442\u0430\u0440\u0435\u0439\u0448\u0438\u043C \u043C\u043E\u0441\u043A\u043E\u0432\u0441\u043A\u0438\u043C \u0434\u0435\u0440\u0431\u0438 \u0438 \u0438\u043C\u0435\u0435\u0442 \u0434\u0430\u0432\u043D\u044E\u044E \u0438\u0441\u0442\u043E\u0440\u0438\u044E. \u0414\u043B\u044F \u0438\u0433\u0440\u043E\u043A\u043E\u0432 \u0438 \u0431\u043E\u043B\u0435\u043B\u044C\u0449\u0438\u043A\u043E\u0432 \xAB\u0414\u0438\u043D\u0430\u043C\u043E\xBB \xAB\u0421\u043F\u0430\u0440\u0442\u0430\u043A\xBB \u0447\u0430\u0441\u0442\u043E \u044F\u0432\u043B\u044F\u0435\u0442\u0441\u044F \u0441\u0430\u043C\u044B\u043C \u043F\u0440\u0438\u043D\u0446\u0438\u043F\u0438\u0430\u043B\u044C\u043D\u044B\u043C \u0438 \u043D\u0435\u043B\u044E\u0431\u0438\u043C\u044B\u043C \u0441\u043E\u043F\u0435\u0440\u043D\u0438\u043A\u043E\u043C. \u041C\u0430\u0442\u0447\u0438 \u043C\u0435\u0436\u0434\u0443 \u044D\u0442\u0438\u043C\u0438 \u043A\u043B\u0443\u0431\u0430\u043C\u0438 \u2014 \u044D\u0442\u043E \u043A\u043B\u0430\u0441\u0441\u0438\u043A\u0430 \u043C\u043E\u0441\u043A\u043E\u0432\u0441\u043A\u043E\u0433\u043E \u0444\u0443\u0442\u0431\u043E\u043B\u0430, \u043F\u043E\u043B\u043D\u0430\u044F \u0438\u0441\u0442\u043E\u0440\u0438\u0438 \u0438 \u0432\u0437\u0430\u0438\u043C\u043D\u043E\u0433\u043E \u0443\u0432\u0430\u0436\u0435\u043D\u0438\u044F-\u0432\u0440\u0430\u0436\u0434\u044B. \u041C\u0430\u0442\u0447\u0438 \u0432\u0441\u0435\u0433\u0434\u0430 \u043F\u043E\u043B\u0443\u0447\u0430\u044E\u0442\u0441\u044F \u044F\u0440\u043A\u0438\u043C\u0438 \u0441 \u043C\u043D\u043E\u0436\u0435\u0441\u0442\u0432\u043E\u043C \u0433\u043E\u043B\u043E\u0432. "],
  ["\u041A\u0440\u0430\u0441\u043D\u043E\u0434\u0430\u0440", "\u0417\u0435\u043D\u0438\u0442", "\u041F\u0440\u0438\u043D\u0446\u0438\u043F\u0438\u0430\u043B\u044C\u043D\u043E\u0435 \u043F\u0440\u043E\u0442\u0438\u0432\u043E\u0441\u0442\u043E\u044F\u043D\u0438\u0435", "\u0412 \u043F\u043E\u0441\u043B\u0435\u0434\u043D\u0438\u0435 \u0433\u043E\u0434\u044B \u0432 \u0420\u041F\u041B \u0441\u0444\u043E\u0440\u043C\u0438\u0440\u043E\u0432\u0430\u043B\u043E\u0441\u044C \u043D\u043E\u0432\u043E\u0435, \u043D\u043E \u0443\u0436\u0435 \u043E\u0447\u0435\u043D\u044C \u043F\u0440\u0438\u043D\u0446\u0438\u043F\u0438\u0430\u043B\u044C\u043D\u043E\u0435 \u0441\u043E\u043F\u0435\u0440\u043D\u0438\u0447\u0435\u0441\u0442\u0432\u043E \u2014 \u043C\u0435\u0436\u0434\u0443 \u043F\u0435\u0442\u0435\u0440\u0431\u0443\u0440\u0433\u0441\u043A\u0438\u043C \xAB\u0417\u0435\u043D\u0438\u0442\u043E\u043C\xBB \u0438 \xAB\u041A\u0440\u0430\u0441\u043D\u043E\u0434\u0430\u0440\u043E\u043C\xBB. \u0413\u043B\u0430\u0432\u0430 \u0420\u041F\u041B \u0410\u043B\u0435\u043A\u0441\u0430\u043D\u0434\u0440 \u0410\u043B\u0430\u0435\u0432 \u043E\u0442\u043C\u0435\u0447\u0430\u0435\u0442, \u0447\u0442\u043E \u044D\u0442\u0438 \u043C\u0430\u0442\u0447\u0438 \u0441\u0442\u0430\u043B\u0438 \u043E\u0441\u043E\u0431\u0435\u043D\u043D\u044B\u043C\u0438, \u0442\u0430\u043A \u043A\u0430\u043A \u043E\u0431\u0430 \u043A\u043B\u0443\u0431\u0430 \u043D\u0430 \u043F\u0440\u043E\u0442\u044F\u0436\u0435\u043D\u0438\u0438 \u043D\u0435\u0441\u043A\u043E\u043B\u044C\u043A\u0438\u0445 \u0441\u0435\u0437\u043E\u043D\u043E\u0432 \u0432\u0435\u0434\u0443\u0442 \u043D\u0430\u043F\u0440\u044F\u0436\u0435\u043D\u043D\u0443\u044E \u0431\u043E\u0440\u044C\u0431\u0443 \u0437\u0430 \u0447\u0435\u043C\u043F\u0438\u043E\u043D\u0441\u043A\u0438\u0439 \u0442\u0438\u0442\u0443\u043B. \u042D\u0442\u0430 \u0431\u043E\u0440\u044C\u0431\u0430 \u0441\u0434\u0435\u043B\u0430\u043B\u0430 \u0438\u0445 \u043E\u0447\u043D\u044B\u0435 \u0432\u0441\u0442\u0440\u0435\u0447\u0438 \u043E\u0434\u043D\u0438\u043C\u0438 \u0438\u0437 \u0441\u0430\u043C\u044B\u0445 \u043E\u0436\u0438\u0434\u0430\u0435\u043C\u044B\u0445 \u0438 \u0432\u0430\u0436\u043D\u044B\u0445 \u0432 \u043A\u0430\u043B\u0435\u043D\u0434\u0430\u0440\u0435"],
  ["\u0421\u043F\u0430\u0440\u0442\u0430\u043A", "\u041B\u043E\u043A\u043E\u043C\u043E\u0442\u0438\u0432", "\u041C\u043E\u0441\u043A\u043E\u0432\u0441\u043A\u043E\u0435 \u0434\u0435\u0440\u0431\u0438", "\u042D\u0442\u043E \u0435\u0449\u0451 \u043E\u0434\u043D\u043E \u043F\u0440\u0438\u043D\u0446\u0438\u043F\u0438\u0430\u043B\u044C\u043D\u043E\u0435 \u043C\u043E\u0441\u043A\u043E\u0432\u0441\u043A\u043E\u0435 \u0434\u0435\u0440\u0431\u0438, \u043A\u043E\u0442\u043E\u0440\u043E\u0435 \u0432\u0441\u0435\u0433\u0434\u0430 \u043E\u0442\u043B\u0438\u0447\u0430\u0435\u0442\u0441\u044F \u0432\u044B\u0441\u043E\u043A\u0438\u043C \u043D\u0430\u043A\u0430\u043B\u043E\u043C \u0438 \u043D\u0435\u043F\u0440\u0435\u0434\u0441\u043A\u0430\u0437\u0443\u0435\u043C\u043E\u0441\u0442\u044C\u044E. \u041F\u0435\u0440\u0432\u044B\u0439 \u043C\u0430\u0442\u0447 \u043C\u0435\u0436\u0434\u0443 \u043A\u043E\u043C\u0430\u043D\u0434\u0430\u043C\u0438 \u0441\u043E\u0441\u0442\u043E\u044F\u043B\u0441\u044F 17 \u0438\u044E\u043D\u044F 1936 \u0433\u043E\u0434\u0430. \u0412\u0441\u0435\u0433\u043E \u0437\u0430 \u0438\u0441\u0442\u043E\u0440\u0438\u044E \u043F\u0440\u043E\u0442\u0438\u0432\u043E\u0441\u0442\u043E\u044F\u043D\u0438\u044F \u043A\u043E\u043C\u0430\u043D\u0434\u044B \u043F\u0440\u043E\u0432\u0435\u043B\u0438 144 \u043C\u0430\u0442\u0447\u0430, \u0438 \u0437\u0434\u0435\u0441\u044C \u043F\u0440\u0435\u0438\u043C\u0443\u0449\u0435\u0441\u0442\u0432\u043E \u043D\u0430 \u0441\u0442\u043E\u0440\u043E\u043D\u0435 \xAB\u0421\u043F\u0430\u0440\u0442\u0430\u043A\u0430\xBB: 79 \u043F\u043E\u0431\u0435\u0434 \u043F\u0440\u043E\u0442\u0438\u0432 32 \u0443 \xAB\u041B\u043E\u043A\u043E\u043C\u043E\u0442\u0438\u0432\u0430\xBB \u043F\u0440\u0438 33 \u043D\u0438\u0447\u044C\u0438\u0445.\u041E\u0441\u043E\u0431\u044B\u0439 \u0441\u0442\u0430\u0442\u0443\u0441 \u044D\u0442\u043E\u043C\u0443 \u0434\u0435\u0440\u0431\u0438 \u043F\u0440\u0438\u0434\u0430\u0451\u0442 \u0442\u043E, \u0447\u0442\u043E \u0438\u043C\u0435\u043D\u043D\u043E \xAB\u041B\u043E\u043A\u043E\u043C\u043E\u0442\u0438\u0432\xBB \u0432 2002 \u0433\u043E\u0434\u0443 \u043F\u0440\u0435\u0440\u0432\u0430\u043B \u0441\u0435\u0440\u0438\u044E \u0447\u0435\u043C\u043F\u0438\u043E\u043D\u0441\u0442\u0432 \xAB\u0421\u043F\u0430\u0440\u0442\u0430\u043A\u0430\xBB, \u0441\u0442\u0430\u0432 \u0447\u0435\u043C\u043F\u0438\u043E\u043D\u043E\u043C \u0420\u043E\u0441\u0441\u0438\u0438. \u041C\u0430\u0442\u0447\u0438 \u043C\u0435\u0436\u0434\u0443 \u044D\u0442\u0438\u043C\u0438 \u043A\u043E\u043C\u0430\u043D\u0434\u0430\u043C\u0438 \u0447\u0430\u0441\u0442\u043E \u043F\u043E\u043B\u0443\u0447\u0430\u044E\u0442\u0441\u044F \xAB\u0432\u0430\u043B\u0438\u0434\u043E\u043B\u044C\u043D\u044B\u043C\u0438\xBB. \u041E\u0434\u0438\u043D \u0438\u0437 \u0441\u0430\u043C\u044B\u0445 \u044F\u0440\u043A\u0438\u0445 \u043F\u0440\u0438\u043C\u0435\u0440\u043E\u0432 \u2014 \u0432\u0441\u0442\u0440\u0435\u0447\u0430 \u0432 2007 \u0433\u043E\u0434\u0443, \u043A\u043E\u0433\u0434\u0430 \xAB\u041B\u043E\u043A\u043E\u043C\u043E\u0442\u0438\u0432\xBB \u043F\u043E\u0434 \u0440\u0443\u043A\u043E\u0432\u043E\u0434\u0441\u0442\u0432\u043E\u043C \u0410\u043D\u0430\u0442\u043E\u043B\u0438\u044F \u0411\u044B\u0448\u043E\u0432\u0446\u0430 \u043E\u0431\u044B\u0433\u0440\u0430\u043B \xAB\u0421\u043F\u0430\u0440\u0442\u0430\u043A\xBB \u0421\u0442\u0430\u043D\u0438\u0441\u043B\u0430\u0432\u0430 \u0427\u0435\u0440\u0447\u0435\u0441\u043E\u0432\u0430 \u0441\u043E \u0441\u0447\u0451\u0442\u043E\u043C 4:3, \u0443\u0441\u0442\u0443\u043F\u0430\u044F \u043F\u043E \u0445\u043E\u0434\u0443 \u043C\u0430\u0442\u0447\u0430 0:2 \u0438 \u0437\u0430\u0431\u0438\u0432 \u0440\u0435\u0448\u0430\u044E\u0449\u0438\u0439 \u0433\u043E\u043B \u043D\u0430 94-\u0439 \u043C\u0438\u043D\u0443\u0442\u0435. \u0412 \u043F\u043E\u0441\u043B\u0435\u0434\u043D\u0438\u0435 \u0433\u043E\u0434\u044B \u043C\u0430\u0442\u0447\u0438 \u043C\u0435\u0436\u0434\u0443 \u044D\u0442\u0438\u043C\u0438 \u043A\u043E\u043C\u0430\u043D\u0434\u0430\u043C\u0438 \u0442\u0430\u043A\u0436\u0435 \u0447\u0430\u0441\u0442\u043E \u043F\u043E\u043B\u0443\u0447\u0430\u044E\u0442\u0441\u044F \u0440\u0435\u0437\u0443\u043B\u044C\u0442\u0430\u0442\u0438\u0432\u043D\u044B\u043C\u0438 \u0438 \u0434\u0440\u0430\u043C\u0430\u0442\u0438\u0447\u043D\u044B\u043C\u0438"],
  ["\u0426\u0421\u041A\u0410", "\u0414\u0438\u043D\u0430\u043C\u043E \u041C\u043E\u0441\u043A\u0432\u0430", "\u0411\u0440\u0430\u0442\u0441\u043A\u043E\u0435 \u0434\u0435\u0440\u0431\u0438", "\u042D\u0442\u043E \u0438\u0441\u0442\u043E\u0440\u0438\u0447\u0435\u0441\u043A\u043E\u0435 \u0441\u0442\u043E\u043B\u0438\u0447\u043D\u043E\u0435 \u0434\u0435\u0440\u0431\u0438, \u043A\u043E\u0442\u043E\u0440\u043E\u0435 \u043D\u0430\u0437\u044B\u0432\u0430\u044E\u0442 \xAB\u0431\u0440\u0430\u0442\u0441\u043A\u0438\u043C\xBB, \u043D\u043E \u043F\u0440\u0438\u043D\u0446\u0438\u043F\u0438\u0430\u043B\u044C\u043D\u043E\u0441\u0442\u0438 \u0435\u043C\u0443 \u043D\u0435 \u0437\u0430\u043D\u0438\u043C\u0430\u0442\u044C. \u041E\u0431\u0435 \u043A\u043E\u043C\u0430\u043D\u0434\u044B \u2014 \u0441\u0442\u0430\u0440\u043E\u0436\u0438\u043B\u044B \u043C\u043E\u0441\u043A\u043E\u0432\u0441\u043A\u043E\u0433\u043E \u0444\u0443\u0442\u0431\u043E\u043B\u0430, \u0438 \u0438\u0445 \u0441\u043E\u043F\u0435\u0440\u043D\u0438\u0447\u0435\u0441\u0442\u0432\u043E \u0432\u0441\u0435\u0433\u0434\u0430 \u0441\u0432\u044F\u0437\u0430\u043D\u043E \u0441 \u0431\u043E\u0440\u044C\u0431\u043E\u0439 \u0437\u0430 \u0441\u0442\u043E\u043B\u0438\u0447\u043D\u044B\u0439 \u043F\u0440\u0438\u043E\u0440\u0438\u0442\u0435\u0442 \u0438 \u0443\u0432\u0430\u0436\u0435\u043D\u0438\u0435. \u041C\u0430\u0442\u0447\u0438 \u043F\u0440\u043E\u0445\u043E\u0434\u044F\u0442 \u0436\u0430\u0440\u043A\u043E \u0438 \u0441 \u0438\u043D\u0442\u0440\u0438\u0433\u043E\u0439, \u0430 \u0432\u043D\u0435\u0448\u043D\u044F\u044F \xAB\u0431\u0440\u0430\u0442\u0441\u043A\u0430\u044F\xBB \u0432\u044B\u0432\u0435\u0441\u043A\u0430 \u0442\u043E\u043B\u044C\u043A\u043E \u043F\u043E\u0434\u0447\u0451\u0440\u043A\u0438\u0432\u0430\u0435\u0442 \u0441\u0435\u0440\u044C\u0451\u0437\u043D\u043E\u0441\u0442\u044C \u0431\u043E\u0440\u044C\u0431\u044B \u043D\u0430 \u043F\u043E\u043B\u0435."],
  ["\u0426\u0421\u041A\u0410", "\u041B\u043E\u043A\u043E\u043C\u043E\u0442\u0438\u0432", "\u041C\u043E\u0441\u043A\u043E\u0432\u0441\u043A\u043E\u0435 \u0434\u0435\u0440\u0431\u0438", "\u042D\u0442\u043E \u043F\u0440\u0438\u043D\u0446\u0438\u043F\u0438\u0430\u043B\u044C\u043D\u043E\u0435 \u043C\u043E\u0441\u043A\u043E\u0432\u0441\u043A\u043E\u0435 \u043F\u0440\u043E\u0442\u0438\u0432\u043E\u0441\u0442\u043E\u044F\u043D\u0438\u0435, \u0433\u0434\u0435 \u0430\u0440\u043C\u0435\u0439\u0446\u044B \u0438 \u0436\u0435\u043B\u0435\u0437\u043D\u043E\u0434\u043E\u0440\u043E\u0436\u043D\u0438\u043A\u0438 \u0432\u0441\u0435\u0433\u0434\u0430 \u0438\u0433\u0440\u0430\u044E\u0442 \u043D\u0430 \u043D\u0435\u0440\u0432\u0435. \u041F\u0440\u0438\u043D\u0446\u0438\u043F\u0438\u0430\u043B\u044C\u043D\u043E\u0441\u0442\u044C \u0443\u0441\u0438\u043B\u0438\u0432\u0430\u0435\u0442\u0441\u044F \u0442\u0435\u043C, \u0447\u0442\u043E \u043E\u0431\u0430 \u043A\u043B\u0443\u0431\u0430 \u043F\u0440\u0435\u0442\u0435\u043D\u0434\u0443\u044E\u0442 \u043D\u0430 \u0432\u044B\u0441\u043E\u043A\u0438\u0435 \u043C\u0435\u0441\u0442\u0430 \u0438 \u0431\u043E\u043B\u0435\u0437\u043D\u0435\u043D\u043D\u043E \u043E\u0442\u043D\u043E\u0441\u044F\u0442\u0441\u044F \u043A \u043F\u043E\u0440\u0430\u0436\u0435\u043D\u0438\u044F\u043C \u0434\u0440\u0443\u0433 \u0434\u0440\u0443\u0433\u0443. \u041C\u0430\u0442\u0447\u0438 \u0432\u0441\u0435\u0433\u0434\u0430 \u0436\u0430\u0440\u043A\u0438\u0435, \u0441 \u0431\u043E\u0440\u044C\u0431\u043E\u0439 \u0438 \u0438\u043D\u0442\u0440\u0438\u0433\u043E\u0439, \u0430 \u0438\u0445 \u0438\u0441\u0445\u043E\u0434 \u0447\u0430\u0441\u0442\u043E \u0440\u0435\u0448\u0430\u0435\u0442\u0441\u044F \u0432 \u0441\u0430\u043C\u044B\u0445 \u0434\u0440\u0430\u043C\u0430\u0442\u0438\u0447\u043D\u044B\u0445 \u044D\u043F\u0438\u0437\u043E\u0434\u0430\u0445."],
  ["\u0414\u0438\u043D\u0430\u043C\u043E \u041C\u043E\u0441\u043A\u0432\u0430", "\u041B\u043E\u043A\u043E\u043C\u043E\u0442\u0438\u0432", "\u041C\u043E\u0441\u043A\u043E\u0432\u0441\u043A\u043E\u0435 \u0434\u0435\u0440\u0431\u0438", "\u042D\u0442\u043E \u0431\u043E\u0440\u044C\u0431\u0430 \u0437\u0430 \u043C\u043E\u0441\u043A\u043E\u0432\u0441\u043A\u0438\u0439 \u043F\u0440\u0438\u043E\u0440\u0438\u0442\u0435\u0442 \u043C\u0435\u0436\u0434\u0443 \u0434\u0432\u0443\u043C\u044F \u0441\u0442\u0430\u0440\u0435\u0439\u0448\u0438\u043C\u0438 \u0441\u0442\u043E\u043B\u0438\u0447\u043D\u044B\u043C\u0438 \u043A\u043B\u0443\u0431\u0430\u043C\u0438. \u041F\u0440\u0438\u043D\u0446\u0438\u043F\u0438\u0430\u043B\u044C\u043D\u043E\u0441\u0442\u044C \u0437\u0434\u0435\u0441\u044C \u0434\u0435\u0440\u0436\u0438\u0442\u0441\u044F \u043D\u0430 \u0438\u0441\u0442\u043E\u0440\u0438\u0438, \u0433\u0435\u043E\u0433\u0440\u0430\u0444\u0438\u0438 \u0438 \u0436\u0435\u043B\u0430\u043D\u0438\u0438 \u0434\u043E\u043A\u0430\u0437\u0430\u0442\u044C, \u043A\u0442\u043E \u0441\u0438\u043B\u044C\u043D\u0435\u0435 \u0432 \u041C\u043E\u0441\u043A\u0432\u0435. \u041C\u0430\u0442\u0447\u0438 \u0447\u0430\u0441\u0442\u043E \u043F\u043E\u043B\u0443\u0447\u0430\u044E\u0442\u0441\u044F \u043E\u0442\u043A\u0440\u044B\u0442\u044B\u043C\u0438 \u0438 \u0436\u0430\u0440\u043A\u0438\u043C\u0438, \u0441 \u0438\u043D\u0442\u0440\u0438\u0433\u043E\u0439 \u0438 \u0431\u043E\u043B\u044C\u0448\u0438\u043C \u043A\u043E\u043B\u0438\u0447\u0435\u0441\u0442\u0432\u043E\u043C \u0431\u043E\u0440\u044C\u0431\u044B \u2014 \u0441\u043F\u043E\u043A\u043E\u0439\u043D\u044B\u0445 \u0438\u0433\u0440 \u043C\u0435\u0436\u0434\u0443 \u044D\u0442\u0438\u043C\u0438 \u043A\u043E\u043C\u0430\u043D\u0434\u0430\u043C\u0438 \u043F\u043E\u0447\u0442\u0438 \u043D\u0435 \u0431\u044B\u0432\u0430\u0435\u0442."],
  ["\u0417\u0435\u043D\u0438\u0442", "\u0426\u0421\u041A\u0410", "\u041F\u0440\u0438\u043D\u0446\u0438\u043F\u0438\u0430\u043B\u044C\u043D\u043E\u0435 \u043F\u0440\u043E\u0442\u0438\u0432\u043E\u0441\u0442\u043E\u044F\u043D\u0438\u0435", "\u042D\u0442\u043E \u043F\u0440\u043E\u0442\u0438\u0432\u043E\u0441\u0442\u043E\u044F\u043D\u0438\u0435 \u0434\u0432\u0443\u0445 \u0441\u0430\u043C\u044B\u0445 \u0443\u0441\u043F\u0435\u0448\u043D\u044B\u0445 \u0438 \u0442\u0438\u0442\u0443\u043B\u043E\u0432\u0430\u043D\u043D\u044B\u0445 \u043A\u043B\u0443\u0431\u043E\u0432 \u043F\u043E\u0441\u043B\u0435\u0434\u043D\u0438\u0445 \u0434\u0435\u0441\u044F\u0442\u0438\u043B\u0435\u0442\u0438\u0439, \u043F\u043E\u044D\u0442\u043E\u043C\u0443 \u043E\u043D\u043E \u043F\u0440\u0438\u043D\u0446\u0438\u043F\u0438\u0430\u043B\u044C\u043D\u043E \u043F\u043E \u043E\u043F\u0440\u0435\u0434\u0435\u043B\u0435\u043D\u0438\u044E. \u041A \u043D\u0435\u043C\u0443 \u0434\u043E\u0431\u0430\u0432\u043B\u044F\u0435\u0442\u0441\u044F \u0438 \u0433\u0435\u043E\u0433\u0440\u0430\u0444\u0438\u0447\u0435\u0441\u043A\u0430\u044F \u043F\u043E\u0434\u043E\u043F\u043B\u0451\u043A\u0430 \u2014 \u041F\u0435\u0442\u0435\u0440\u0431\u0443\u0440\u0433 \u043F\u0440\u043E\u0442\u0438\u0432 \u041C\u043E\u0441\u043A\u0432\u044B. \u041C\u0430\u0442\u0447\u0438 \u0438\u0441\u0442\u043E\u0440\u0438\u0447\u0435\u0441\u043A\u0438 \u043E\u0441\u0442\u0440\u044B\u0435, \u0432\u0441\u0435\u0433\u0434\u0430 \u0441 \u0432\u044B\u0441\u043E\u043A\u0438\u043C \u043D\u0430\u043A\u0430\u043B\u043E\u043C \u0438 \u0438\u043D\u0442\u0440\u0438\u0433\u043E\u0439, \u0430 \u043F\u043E\u0431\u0435\u0434\u0430 \u0432 \u043D\u0438\u0445 \u0446\u0435\u043D\u0438\u0442\u0441\u044F \u043E\u0441\u043E\u0431\u0435\u043D\u043D\u043E \u0432\u044B\u0441\u043E\u043A\u043E.\u0438 "],
  ["\u041A\u0440\u0430\u0441\u043D\u043E\u0434\u0430\u0440", "\u0426\u0421\u041A\u0410", "\u041D\u043E\u0432\u0430\u044F \u043A\u043B\u0430\u0441\u0441\u0438\u043A\u0430", "\u042D\u0442\u043E \u043F\u0440\u043E\u0442\u0438\u0432\u043E\u0441\u0442\u043E\u044F\u043D\u0438\u0435 \u0435\u0449\u0435 \u043D\u0435\u0434\u0430\u0432\u043D\u043E \u0432\u043E\u0441\u043F\u0440\u0438\u043D\u0438\u043C\u0430\u043B\u043E\u0441\u044C \u043F\u0440\u043E\u0441\u0442\u043E \u043A\u0430\u043A \u0431\u043E\u0440\u044C\u0431\u0430 \u043A\u043E\u043D\u043A\u0443\u0440\u0435\u043D\u0442\u043E\u0432 \u0437\u0430 \u0432\u044B\u0441\u043E\u043A\u0438\u0435 \u043C\u0435\u0441\u0442\u0430, \u043D\u043E \u0442\u0435\u043F\u0435\u0440\u044C \u0435\u0433\u043E \u0443\u0436\u0435 \u043D\u0430\u0437\u044B\u0432\u0430\u044E\u0442 \xAB\u043D\u043E\u0432\u043E\u0439 \u043A\u043B\u0430\u0441\u0441\u0438\u043A\u043E\u0439\xBB \u0438 \u043E\u0434\u043D\u0438\u043C \u0438\u0437 \u0441\u0430\u043C\u044B\u0445 \u043F\u0440\u0438\u043D\u0446\u0438\u043F\u0438\u0430\u043B\u044C\u043D\u044B\u0445 \u0432 \u0420\u041F\u041B. \u041F\u0440\u0438\u043D\u0446\u0438\u043F\u0438\u0430\u043B\u044C\u043D\u043E\u0441\u0442\u044C \u0437\u0434\u0435\u0441\u044C \u0441\u0442\u0440\u043E\u0438\u0442\u0441\u044F \u043D\u0435 \u043D\u0430 \u0432\u0435\u043A\u043E\u0432\u043E\u0439 \u0438\u0441\u0442\u043E\u0440\u0438\u0438, \u0430 \u043D\u0430 \u0441\u0435\u0440\u0438\u0438 \u043A\u0440\u0430\u0439\u043D\u0435 \u043D\u0430\u043F\u0440\u044F\u0436\u0435\u043D\u043D\u044B\u0445 \u0438 \u0434\u0440\u0430\u043C\u0430\u0442\u0438\u0447\u043D\u044B\u0445 \u043C\u0430\u0442\u0447\u0435\u0439, \u043A\u043E\u0442\u043E\u0440\u044B\u0435 \u043E\u0441\u0442\u0430\u0432\u0438\u043B\u0438 \u0437\u0430\u043C\u0435\u0442\u043D\u044B\u0439 \u0441\u043B\u0435\u0434. \u041C\u0430\u0442\u0447\u0438 \u0432\u0441\u0435\u0433\u0434\u0430 \u043E\u0447\u0435\u043D\u044C \u043D\u0430\u043F\u0440\u044F\u0436\u0435\u043D\u043D\u044B\u0435 \u0438 \u043A\u043E\u043D\u0444\u043B\u0438\u043A\u0442\u043D\u044B\u0435. "],
  ["\u0414\u0438\u043D\u0430\u043C\u043E \u041C\u043E\u0441\u043A\u0432\u0430", "\u041A\u0440\u0430\u0441\u043D\u043E\u0434\u0430\u0440", "\u041F\u0440\u0438\u043D\u0446\u0438\u043F\u0438\u0430\u043B\u044C\u043D\u043E\u0435 \u043F\u0440\u043E\u0442\u0438\u0432\u043E\u0441\u0442\u043E\u044F\u043D\u0438\u0435", "\u042D\u0442\u043E \u043F\u0440\u043E\u0442\u0438\u0432\u043E\u0441\u0442\u043E\u044F\u043D\u0438\u0435 \u0441\u0440\u0430\u0432\u043D\u0438\u0442\u0435\u043B\u044C\u043D\u043E \u043D\u0435\u0434\u0430\u0432\u043D\u043E \u0441\u0442\u0430\u043B\u043E \u043F\u043E-\u043D\u0430\u0441\u0442\u043E\u044F\u0449\u0435\u043C\u0443 \u043F\u0440\u0438\u043D\u0446\u0438\u043F\u0438\u0430\u043B\u044C\u043D\u044B\u043C, \u0438 \u0435\u0433\u043E \u043A\u043E\u0440\u043D\u0438 \u2014 \u0432 \u043F\u0440\u044F\u043C\u043E\u0439 \u043A\u043E\u043D\u043A\u0443\u0440\u0435\u043D\u0446\u0438\u0438 \u0437\u0430 \u0447\u0435\u043C\u043F\u0438\u043E\u043D\u0441\u0442\u0432\u043E \u0438 \u0435\u0432\u0440\u043E\u043A\u0443\u0431\u043A\u043E\u0432\u044B\u0435 \u043C\u0435\u0441\u0442\u0430. \u041F\u0438\u043A \u043D\u0430\u043F\u0440\u044F\u0436\u0435\u043D\u0438\u044F \u043F\u0440\u0438\u0448\u0451\u043B\u0441\u044F \u043D\u0430 \u0441\u0435\u0437\u043E\u043D, \u043A\u043E\u0433\u0434\u0430 \xAB\u041A\u0440\u0430\u0441\u043D\u043E\u0434\u0430\u0440\xBB \u0432 \u043E\u0447\u043D\u043E\u043C \u043C\u0430\u0442\u0447\u0435 \u0441 \xAB\u0414\u0438\u043D\u0430\u043C\u043E\xBB \u043E\u0444\u043E\u0440\u043C\u0438\u043B \u0441\u0432\u043E\u0451 \u043F\u0435\u0440\u0432\u043E\u0435 \u0432 \u0438\u0441\u0442\u043E\u0440\u0438\u0438 \u0437\u043E\u043B\u043E\u0442\u043E \u0420\u041F\u041B, \u0440\u0430\u0437\u0433\u0440\u043E\u043C\u0438\u0432 \u0431\u0435\u043B\u043E-\u0433\u043E\u043B\u0443\u0431\u044B\u0445 (3:0). \u0421 \u0442\u0435\u0445 \u043F\u043E\u0440 \u043A\u0430\u0436\u0434\u0430\u044F \u0438\u0445 \u0432\u0441\u0442\u0440\u0435\u0447\u0430 \u0432\u043E\u0441\u043F\u0440\u0438\u043D\u0438\u043C\u0430\u0435\u0442\u0441\u044F \u043A\u0430\u043A \u0432\u043E\u0437\u043C\u043E\u0436\u043D\u043E\u0441\u0442\u044C \u0434\u043B\u044F \xAB\u0414\u0438\u043D\u0430\u043C\u043E\xBB \u043F\u043E\u043A\u0432\u0438\u0442\u0430\u0442\u044C\u0441\u044F \u0438 \u0434\u043E\u043A\u0430\u0437\u0430\u0442\u044C, \u0447\u0442\u043E \u0442\u043E\u0442 \u0440\u0435\u0437\u0443\u043B\u044C\u0442\u0430\u0442 \u0431\u044B\u043B \u0441\u043B\u0443\u0447\u0430\u0439\u043D\u043E\u0441\u0442\u044C\u044E, \u0430 \u0434\u043B\u044F \xAB\u041A\u0440\u0430\u0441\u043D\u043E\u0434\u0430\u0440\u0430\xBB \u2014 \u043F\u043E\u0434\u0442\u0432\u0435\u0440\u0434\u0438\u0442\u044C \u0441\u0432\u043E\u0439 \u0441\u0442\u0430\u0442\u0443\u0441. \u041C\u0430\u0442\u0447\u0438 \u043F\u043E\u043B\u0443\u0447\u0430\u044E\u0442\u0441\u044F \u044D\u043C\u043E\u0446\u0438\u043E\u043D\u0430\u043B\u044C\u043D\u044B\u043C\u0438 \u0438 \u043F\u0440\u0438\u043D\u0446\u0438\u043F\u0438\u0430\u043B\u044C\u043D\u044B\u043C\u0438, \u0445\u043E\u0442\u044F \u0441\u0430\u043C\u0438 \u0444\u0443\u0442\u0431\u043E\u043B\u0438\u0441\u0442\u044B \xAB\u0414\u0438\u043D\u0430\u043C\u043E\xBB \u043F\u043E\u0440\u043E\u0439 \u0438 \u043E\u0433\u043E\u0432\u0430\u0440\u0438\u0432\u0430\u044E\u0442\u0441\u044F, \u0447\u0442\u043E \xAB\u0421\u043F\u0430\u0440\u0442\u0430\u043A\xBB \u0432\u0441\u0451 \u0440\u0430\u0432\u043D\u043E \u043E\u0441\u0442\u0430\u0451\u0442\u0441\u044F \u0433\u043B\u0430\u0432\u043D\u044B\u043C \u0440\u0430\u0437\u0434\u0440\u0430\u0436\u0438\u0442\u0435\u043B\u0435\u043C. \u041A\u043E\u043C\u0430\u043D\u0434\u044B \u0432\u0441\u0435 \u0435\u0449\u0435 \u043D\u0438\u043A\u0430\u043A \u043D\u0435 \u043C\u043E\u0433\u0443\u0442 \u0440\u0435\u0448\u0438\u0442\u044C, \u043A\u0442\u043E \u0434\u043E\u0441\u0442\u043E\u0438\u043D \u0447\u0435\u043C\u043F\u0438\u043E\u043D\u0441\u0442\u0432\u0430, \u0432\u0432\u0435\u0434\u044C \u0432 \u043E\u0434\u043D\u043E\u043C \u0441\u0435\u0437\u043E\u0435 \u041A\u0440\u0430\u0441\u043D\u043E\u0434\u0430\u0440 \u0443\u043A\u0440\u0430\u043B \u0447\u0435\u043C\u043F\u0438\u043E\u043D\u0441\u0442\u0432\u043E \u0443 \u0414\u0438\u043D\u0430\u043C\u043E, \u0430 \u0432 \u0434\u0440\u0443\u0433\u043E\u043C \u0441\u0435\u0437\u043E\u043D\u0435 \u0414\u0438\u043D\u0430\u043C\u043E \u0443 \u041A\u0440\u0430\u0441\u043D\u043E\u0434\u0430\u0440\u0430"],
  ["\u0411\u0430\u043B\u0442\u0438\u043A\u0430", "\u0417\u0435\u043D\u0438\u0442", "\u041F\u0440\u0438\u0431\u0430\u043B\u0442\u0438\u0439\u0441\u043A\u043E\u0435 \u0434\u0435\u0440\u0431\u0438", "\u041F\u0440\u0438\u043D\u0446\u0438\u043F\u0438\u0430\u043B\u044C\u043D\u043E\u0441\u0442\u044C \u044D\u0442\u043E\u0433\u043E \u043F\u0440\u043E\u0442\u0438\u0432\u043E\u0441\u0442\u043E\u044F\u043D\u0438\u044F \u0441\u0442\u0440\u043E\u0438\u0442\u0441\u044F \u043D\u0430 \u0443\u043D\u0438\u043A\u0430\u043B\u044C\u043D\u043E\u0439 \u0438\u0441\u0442\u043E\u0440\u0438\u0438 \u0438 \u0433\u0435\u043E\u0433\u0440\u0430\u0444\u0438\u0447\u0435\u0441\u043A\u043E\u0439 \u0431\u043B\u0438\u0437\u043E\u0441\u0442\u0438, \u043A\u043E\u0442\u043E\u0440\u0430\u044F \u043A\u043E\u0433\u0434\u0430-\u0442\u043E \u0441\u0434\u0435\u043B\u0430\u043B\u0430 \u044D\u0442\u0438 \u043A\u043E\u043C\u0430\u043D\u0434\u044B \u043F\u0440\u044F\u043C\u044B\u043C\u0438 \u043A\u043E\u043D\u043A\u0443\u0440\u0435\u043D\u0442\u0430\u043C\u0438. \u0418\u0441\u0442\u043E\u0440\u0438\u0447\u0435\u0441\u043A\u0430\u044F \u043E\u0441\u043D\u043E\u0432\u0430: \u0412 1990-\u0435 \u0433\u043E\u0434\u044B \xAB\u0411\u0430\u043B\u0442\u0438\u043A\u0430\xBB \u0438 \xAB\u0417\u0435\u043D\u0438\u0442\xBB \u0431\u044B\u043B\u0438 \u043F\u0440\u0438\u043C\u0435\u0440\u043D\u043E \u043E\u0434\u043D\u043E\u0433\u043E \u0443\u0440\u043E\u0432\u043D\u044F. \u041E\u043D\u0438 \u0432\u043C\u0435\u0441\u0442\u0435 \u0438\u0433\u0440\u0430\u043B\u0438 \u0432 \u041F\u0435\u0440\u0432\u043E\u0439 \u043B\u0438\u0433\u0435, \u0430 \u0432 1996 \u0433\u043E\u0434\u0443 \u0441\u0438\u043D\u0445\u0440\u043E\u043D\u043D\u043E \u0432\u044B\u0448\u043B\u0438 \u0432 \u0412\u044B\u0441\u0448\u0443\u044E \u043B\u0438\u0433\u0443. \u0418\u043C\u0435\u043D\u043D\u043E \u0442\u043E\u0433\u0434\u0430, \u043D\u0430 \u0444\u043E\u043D\u0435 \u0438\u0445 \u0440\u0430\u0432\u0435\u043D\u0441\u0442\u0432\u0430, \u0437\u0430\u0440\u043E\u0434\u0438\u043B\u043E\u0441\u044C \u0441\u0430\u043C\u043E \u043F\u043E\u043D\u044F\u0442\u0438\u0435 \xAB\u0431\u0430\u043B\u0442\u0438\u0439\u0441\u043A\u043E\u0433\u043E \u0434\u0435\u0440\u0431\u0438\xBB, \u0430 \u043C\u0430\u0442\u0447\u0438 \u0441\u0442\u0430\u043B\u0438 \u043D\u0435\u0432\u0435\u0440\u043E\u044F\u0442\u043D\u043E \u043D\u0430\u043F\u0440\u044F\u0436\u0451\u043D\u043D\u044B\u043C\u0438. \u0423\u043D\u0438\u043A\u0430\u043B\u044C\u043D\u044B\u0439 \u0441\u0442\u0430\u0442\u0443\u0441 \xAB\u0411\u0430\u043B\u0442\u0438\u043A\u0438\xBB: \u0414\u043E\u043B\u0433\u043E\u0435 \u0432\u0440\u0435\u043C\u044F \xAB\u0411\u0430\u043B\u0442\u0438\u043A\u0430\xBB \u043E\u0441\u0442\u0430\u0432\u0430\u043B\u0430\u0441\u044C \u0435\u0434\u0438\u043D\u0441\u0442\u0432\u0435\u043D\u043D\u044B\u043C \u043A\u043B\u0443\u0431\u043E\u043C \u041F\u0440\u0435\u043C\u044C\u0435\u0440-\u043B\u0438\u0433\u0438, \u043A\u043E\u0442\u043E\u0440\u044B\u0439 \u0438\u043C\u0435\u043B \u043F\u043E\u043B\u043E\u0436\u0438\u0442\u0435\u043B\u044C\u043D\u044B\u0439 \u0431\u0430\u043B\u0430\u043D\u0441 \u0432\u0441\u0442\u0440\u0435\u0447 \u0441 \xAB\u0417\u0435\u043D\u0438\u0442\u043E\u043C\xBB (7 \u043F\u043E\u0431\u0435\u0434 \u043F\u0440\u043E\u0442\u0438\u0432 4 \u043F\u0440\u0438 3 \u043D\u0438\u0447\u044C\u0438\u0445 \u0432 14 \u043C\u0430\u0442\u0447\u0430\u0445). \u042D\u0442\u043E \u043E\u0431\u0441\u0442\u043E\u044F\u0442\u0435\u043B\u044C\u0441\u0442\u0432\u043E \u043F\u0440\u0438\u0434\u0430\u0451\u0442 \u043A\u0430\u043B\u0438\u043D\u0438\u043D\u0433\u0440\u0430\u0434\u0446\u0430\u043C \u0443\u0432\u0435\u0440\u0435\u043D\u043D\u043E\u0441\u0442\u0438 \u0438 \u0434\u0435\u043B\u0430\u0435\u0442 \u043A\u0430\u0436\u0434\u0443\u044E \u0438\u0433\u0440\u0443 \u0441 \u043F\u0435\u0442\u0435\u0440\u0431\u0443\u0440\u0436\u0446\u0430\u043C\u0438 \u0434\u043B\u044F \u043D\u0438\u0445 \u0434\u0435\u043B\u043E\u043C \u043F\u0440\u0438\u043D\u0446\u0438\u043F\u0430. \u041F\u043E\u0447\u0435\u043C\u0443 \u043C\u0430\u0442\u0447\u0438 \u0432\u0441\u0435\u0433\u0434\u0430 \u0436\u0430\u0440\u043A\u0438\u0435 \u0438 \u0441 \u0438\u043D\u0442\u0440\u0438\u0433\u043E\u0439? \u0418\u0433\u0440\u044B \u043C\u0435\u0436\u0434\u0443 \u044D\u0442\u0438\u043C\u0438 \u043A\u043E\u043C\u0430\u043D\u0434\u0430\u043C\u0438 \u0440\u0435\u0434\u043A\u043E \u043E\u0431\u0445\u043E\u0434\u044F\u0442\u0441\u044F \u0431\u0435\u0437 \u0434\u0440\u0430\u043C\u044B, \u0441\u043A\u0430\u043D\u0434\u0430\u043B\u043E\u0432 \u0438 \u043D\u0435\u043F\u0440\u0435\u0434\u0441\u043A\u0430\u0437\u0443\u0435\u043C\u044B\u0445 \u0440\u0430\u0437\u0432\u044F\u0437\u043E\u043A."]
];

var RIVALRIES = [
  ["\u041A\u0440\u044B\u043B\u044C\u044F \u0421\u043E\u0432\u0435\u0442\u043E\u0432", "\u0410\u043A\u0440\u043E\u043D", "\u0411\u0438\u0442\u0432\u0430 \u0421\u0430\u043C\u0430\u0440\u044B", "\u041F\u0440\u0438\u043D\u0446\u0438\u043F\u0438\u0430\u043B\u044C\u043D\u043E\u0435 \u0441\u043E\u043F\u0435\u0440\u043D\u0438\u0447\u0435\u0441\u0442\u0432\u043E \u0434\u0432\u0443\u0445 \u043A\u043B\u0443\u0431\u043E\u0432 \u0438\u0437 \u0421\u0430\u043C\u0430\u0440\u044B, \u0431\u0438\u0442\u0432\u0430 \u0437\u0430 \u0437\u0432\u0430\u043D\u0438\u0435 \u043B\u0443\u0447\u0448\u0435\u0433\u043E \u043A\u043B\u0443\u0431\u0430 \u0421\u0430\u043C\u0430\u0440\u044B"],
  ["\u0420\u0443\u0431\u0438\u043D", "\u041A\u0440\u044B\u043B\u044C\u044F \u0421\u043E\u0432\u0435\u0442\u043E\u0432", "\u0412\u043E\u043B\u0436\u0441\u043A\u043E\u0435 \u043F\u0440\u043E\u0442\u0438\u0432\u043E\u0441\u0442\u043E\u044F\u043D\u0438\u0435", "\u041F\u0440\u043E\u0442\u0438\u0432\u043E\u0441\u0442\u043E\u044F\u043D\u0438\u0435 \u0434\u0432\u0443\u0445 \u043A\u043B\u0443\u0431\u043E\u0432 \u0441 \u0431\u0435\u0440\u0435\u0433\u043E\u0432 \u0412\u043E\u043B\u0433\u0438 \u2014 \xAB\u0420\u0443\u0431\u0438\u043D\u0430\xBB \u0438\u0437 \u041A\u0430\u0437\u0430\u043D\u0438 \u0438 \xAB\u041A\u0440\u044B\u043B\u044C\u0435\u0432 \u0421\u043E\u0432\u0435\u0442\u043E\u0432\xBB \u0438\u0437 \u0421\u0430\u043C\u0430\u0440\u044B \u2014 \u043D\u043E\u0441\u0438\u0442 \u043D\u0435\u0433\u043B\u0430\u0441\u043D\u043E\u0435 \u043D\u0430\u0437\u0432\u0430\u043D\u0438\u0435 \xAB\u0412\u043E\u043B\u0436\u0441\u043A\u043E\u0435 \u0434\u0435\u0440\u0431\u0438\xBB. \u042D\u0442\u043E \u043E\u0434\u0438\u043D \u0438\u0437 \u0441\u0430\u043C\u044B\u0445 \u043F\u0440\u0438\u043D\u0446\u0438\u043F\u0438\u0430\u043B\u044C\u043D\u044B\u0445 \u043C\u0430\u0442\u0447\u0435\u0439 \u0434\u043B\u044F \u0431\u043E\u043B\u0435\u043B\u044C\u0449\u0438\u043A\u043E\u0432 \u043E\u0431\u0435\u0438\u0445 \u043A\u043E\u043C\u0430\u043D\u0434, \u043A\u043E\u0442\u043E\u0440\u044B\u0439 \u0447\u0430\u0441\u0442\u043E \u0441\u0440\u0430\u0432\u043D\u0438\u0432\u0430\u044E\u0442 \u0441 \u0440\u0435\u0433\u0438\u043E\u043D\u0430\u043B\u044C\u043D\u043E\u0439 \u0432\u0435\u0440\u0441\u0438\u0435\u0439 \u043F\u0440\u043E\u0442\u0438\u0432\u043E\u0441\u0442\u043E\u044F\u043D\u0438\u044F \xAB\u0421\u043F\u0430\u0440\u0442\u0430\u043A\xBB \u2014 \u0426\u0421\u041A\u0410, \u043D\u0430\u0441\u0442\u043E\u043B\u044C\u043A\u043E \u0432\u044B\u0441\u043E\u043A\u0438\u043C \u0431\u044B\u0432\u0430\u0435\u0442 \u043D\u0430\u043A\u0430\u043B \u0432 \u044D\u0442\u0438\u0445 \u0432\u0441\u0442\u0440\u0435\u0447\u0430\u0445. \u0418\u0441\u0442\u043E\u0440\u0438\u044F \u043B\u0438\u0447\u043D\u044B\u0445 \u0432\u0441\u0442\u0440\u0435\u0447 \u043D\u0430\u0441\u0447\u0438\u0442\u044B\u0432\u0430\u0435\u0442 56 \u043C\u0430\u0442\u0447\u0435\u0439: 24 \u043F\u043E\u0431\u0435\u0434\u044B \u0443 \xAB\u0420\u0443\u0431\u0438\u043D\u0430\xBB, 15 \u2014 \u0443 \xAB\u041A\u0440\u044B\u043B\u044C\u0435\u0432 \u0421\u043E\u0432\u0435\u0442\u043E\u0432\xBB \u0438 17 \u043D\u0438\u0447\u044C\u0438\u0445. \u0414\u043B\u044F \u0431\u043E\u043B\u0435\u043B\u044C\u0449\u0438\u043A\u043E\u0432 \u044D\u0442\u043E \u0441\u0430\u043C\u044B\u0439 \u043F\u0440\u0438\u043D\u0446\u0438\u043F\u0438\u0430\u043B\u044C\u043D\u044B\u0439 \u043C\u0430\u0442\u0447 \u0441\u0435\u0437\u043E\u043D\u0430, \u0430 \u043D\u0430 \u0442\u0440\u0438\u0431\u0443\u043D\u0430\u0445 \u043F\u043E\u0440\u043E\u0439 \u0441\u043B\u0443\u0447\u0430\u043B\u0438\u0441\u044C \u0438 \u0441\u0442\u044B\u0447\u043A\u0438, \u0438 \u0441\u0442\u043E\u043B\u043A\u043D\u043E\u0432\u0435\u043D\u0438\u044F \u0441 \u043F\u043E\u043B\u0438\u0446\u0438\u0435\u0439. \u0412 \u0447\u0435\u043C\u043F\u0438\u043E\u043D\u0441\u043A\u0438\u0435 \u0432\u0440\u0435\u043C\u0435\u043D\u0430 \u041A\u0443\u0440\u0431\u0430\u043D\u0430 \u0411\u0435\u0440\u0434\u044B\u0435\u0432\u0430 \xAB\u0420\u0443\u0431\u0438\u043D\xBB \u0447\u0430\u0441\u0442\u043E \u0431\u0440\u0430\u043B \u0432\u0435\u0440\u0445, \u043D\u043E \u0432 \u043F\u043E\u0441\u043B\u0435\u0434\u043D\u0438\u0435 \u0433\u043E\u0434\u044B \xAB\u041A\u0440\u044B\u043B\u044C\u044F \u0421\u043E\u0432\u0435\u0442\u043E\u0432\xBB \u043D\u0435 \u043F\u0440\u043E\u0438\u0433\u0440\u044B\u0432\u0430\u044E\u0442 \u043F\u0440\u0438\u043D\u0446\u0438\u043F\u0438\u0430\u043B\u044C\u043D\u043E\u043C\u0443 \u0441\u043E\u043F\u0435\u0440\u043D\u0438\u043A\u0443 \u0432 \u043E\u0444\u0438\u0446\u0438\u0430\u043B\u044C\u043D\u044B\u0445 \u043C\u0430\u0442\u0447\u0430\u0445. \u0421 \u0441\u0435\u0437\u043E\u043D\u0430-2024/25 \u043E\u0447\u043D\u044B\u0435 \u0432\u0441\u0442\u0440\u0435\u0447\u0438 \u0432\u043E\u043B\u0436\u0441\u043A\u0438\u0445 \u043A\u043B\u0443\u0431\u043E\u0432 \u0431\u044B\u043B\u0438 \u043E\u0431\u044A\u0435\u0434\u0438\u043D\u0435\u043D\u044B \u0432 \u043D\u0435\u043E\u0444\u0438\u0446\u0438\u0430\u043B\u044C\u043D\u044B\u0439 \xAB\u041A\u0443\u0431\u043E\u043A \u0412\u043E\u043B\u0433\u0438\xBB, \u0447\u0442\u043E \u043F\u0440\u0438\u0434\u0430\u043B\u043E \u044D\u0442\u043E\u043C\u0443 \u0434\u0435\u0440\u0431\u0438 \u0434\u043E\u043F\u043E\u043B\u043D\u0438\u0442\u0435\u043B\u044C\u043D\u044B\u0439 \u0441\u043E\u0440\u0435\u0432\u043D\u043E\u0432\u0430\u0442\u0435\u043B\u044C\u043D\u044B\u0439 \u0441\u043C\u044B\u0441\u043B."],
  ["\u0420\u043E\u0441\u0442\u043E\u0432", "\u041A\u0440\u0430\u0441\u043D\u043E\u0434\u0430\u0440", "\u042E\u0436\u043D\u043E\u0435 \u043F\u0440\u043E\u0442\u0438\u0432\u043E\u0441\u0442\u043E\u044F\u043D\u0438\u0435", "\u042D\u0442\u043E \u0433\u043B\u0430\u0432\u043D\u0430\u044F \u0431\u0438\u0442\u0432\u0430 \u0437\u0430 \u044E\u0433 \u0420\u043E\u0441\u0441\u0438\u0438, \u0438 \u043F\u0440\u0438\u043D\u0446\u0438\u043F\u0438\u0430\u043B\u044C\u043D\u043E\u0441\u0442\u044C \u0437\u0434\u0435\u0441\u044C \u0441\u0442\u0440\u043E\u0438\u0442\u0441\u044F \u043D\u0430 \u0433\u0435\u043E\u0433\u0440\u0430\u0444\u0438\u0447\u0435\u0441\u043A\u043E\u043C \u0441\u043E\u0441\u0435\u0434\u0441\u0442\u0432\u0435 \u0438 \u0431\u043E\u0440\u044C\u0431\u0435 \u0437\u0430 \u0440\u0435\u0433\u0438\u043E\u043D\u0430\u043B\u044C\u043D\u044B\u0439 \u043F\u0440\u0435\u0441\u0442\u0438\u0436. \u041E\u0431\u0435 \u043A\u043E\u043C\u0430\u043D\u0434\u044B \u0445\u043E\u0442\u044F\u0442 \u0431\u044B\u0442\u044C \u043B\u0443\u0447\u0448\u0438\u043C\u0438 \u043D\u0430 \u044E\u0433\u0435, \u043F\u043E\u044D\u0442\u043E\u043C\u0443 \u043C\u0430\u0442\u0447\u0438 \u043F\u0440\u043E\u0445\u043E\u0434\u044F\u0442 \u0441 \u043E\u0441\u043E\u0431\u044B\u043C \u044D\u043C\u043E\u0446\u0438\u043E\u043D\u0430\u043B\u044C\u043D\u044B\u043C \u0444\u043E\u043D\u043E\u043C. \u0418\u0433\u0440\u044B \u0432\u0441\u0435\u0433\u0434\u0430 \u0436\u0430\u0440\u043A\u0438\u0435, \u0441 \u0438\u043D\u0442\u0440\u0438\u0433\u043E\u0439 \u0438 \u043F\u043E\u0432\u044B\u0448\u0435\u043D\u043D\u043E\u0439 \u0430\u0433\u0440\u0435\u0441\u0441\u0438\u0435\u0439 \u0432 \u0431\u043E\u0440\u044C\u0431\u0435 \u2014 \u0443\u0441\u0442\u0443\u043F\u0430\u0442\u044C \u043F\u0440\u0438\u043D\u0446\u0438\u043F\u0438\u0430\u043B\u044C\u043D\u043E\u043C\u0443 \u0441\u043E\u0441\u0435\u0434\u0443 \u043D\u0438\u043A\u0442\u043E \u043D\u0435 \u0445\u043E\u0447\u0435\u0442."],
  ["\u0410\u0445\u043C\u0430\u0442", "\u0414\u0438\u043D\u0430\u043C\u043E \u041C\u0430\u0445\u0430\u0447\u043A\u0430\u043B\u0430", "\u041A\u0430\u0432\u043A\u0430\u0437\u0441\u043A\u043E\u0435 \u043F\u0440\u043E\u0442\u0438\u0432\u043E\u0441\u0442\u043E\u044F\u043D\u0438\u0435", "\u042D\u0442\u043E \u0440\u0435\u0433\u0438\u043E\u043D\u0430\u043B\u044C\u043D\u043E\u0435 \u043A\u0430\u0432\u043A\u0430\u0437\u0441\u043A\u043E\u0435 \u0434\u0435\u0440\u0431\u0438, \u043F\u0440\u0438\u043D\u0446\u0438\u043F\u0438\u0430\u043B\u044C\u043D\u043E\u0441\u0442\u044C \u043A\u043E\u0442\u043E\u0440\u043E\u0433\u043E \u043E\u043F\u0440\u0435\u0434\u0435\u043B\u044F\u0435\u0442\u0441\u044F \u0431\u043E\u0440\u044C\u0431\u043E\u0439 \u0437\u0430 \u043F\u0440\u0435\u0441\u0442\u0438\u0436 \u0440\u0435\u0433\u0438\u043E\u043D\u0430 \u0438 \u043F\u043E\u0432\u044B\u0448\u0435\u043D\u043D\u043E\u0439 \u044D\u043C\u043E\u0446\u0438\u043E\u043D\u0430\u043B\u044C\u043D\u043E\u0441\u0442\u044C\u044E. \u0414\u043B\u044F \u0431\u043E\u043B\u0435\u043B\u044C\u0449\u0438\u043A\u043E\u0432 \u043E\u0431\u0435\u0438\u0445 \u043A\u043E\u043C\u0430\u043D\u0434 \u044D\u0442\u043E \u043D\u0435 \u043F\u0440\u043E\u0441\u0442\u043E \u043C\u0430\u0442\u0447 \u0437\u0430 \u043E\u0447\u043A\u0438, \u0430 \u0432\u043E\u043F\u0440\u043E\u0441 \u0443\u0432\u0430\u0436\u0435\u043D\u0438\u044F \u0438 \u0441\u0442\u0430\u0442\u0443\u0441\u0430. \u041C\u0430\u0442\u0447\u0438 \u0432\u0441\u0435\u0433\u0434\u0430 \u0436\u0430\u0440\u043A\u0438\u0435, \u0441 \u0438\u043D\u0442\u0440\u0438\u0433\u043E\u0439 \u0438 \u0431\u043E\u043B\u044C\u0448\u0438\u043C \u043A\u043E\u043B\u0438\u0447\u0435\u0441\u0442\u0432\u043E\u043C \u0435\u0434\u0438\u043D\u043E\u0431\u043E\u0440\u0441\u0442\u0432 \u2014 \u0441\u0442\u0440\u0430\u0441\u0442\u0438 \u0437\u0434\u0435\u0441\u044C \u043A\u0438\u043F\u044F\u0442 \u0438 \u043D\u0430 \u043F\u043E\u043B\u0435, \u0438 \u043D\u0430 \u0442\u0440\u0438\u0431\u0443\u043D\u0430\u0445."]
];

function seed() {
  const d = {
    settings: {
      season: "2026/27",
      secPerMin: 4,
      breakSec: 20,
      chunks: 2,
      auto: true,
      aiLeadSec: 240,
      maxAiCalls: 12,
      techDefeat: true,
      techDefeatComps: ["rpl", "supercup", "cup_rpl", "cup_regions", "playoff", "fnl", "2la_gold", "2la_silver", "2lb_1", "2lb_2", "2lb_3", "2lb_4", "media", "media_div2", "media_cup"],
      squadMax: 28,
      campsTabEnabled: false,
      grounding: false,
      tgToken: "",
      tgChat: "",
      siteUrl: "",
      systemPrompt: "",
      aiPromptNote: "",
      aiPromptNoteScope: "all",
      keys: {},
      models: {},
      adminCode: mkCode(),
      transferWindow: {
        isOpen: true,
        closedAtRound: null,
        closedAtSeason: null,
        graceRounds: 2,
        windowSeq: 1,
        windowId: "2026/27_w1"
      },
      squadSubmissions: {},
      tgDailyScheduleSentDate: "",
      tgRoundAwardsSent: {},
      preMatchTgLeadHours: 2
    },
    comps: COMPS,
    teams: [],
    players: [],
    squads: {},
    lineups: {},
    tactics: {},
    fixtures: [],
    derbies: [],
    transfers: [],
    sessions: {},
    llmlog: [],
    cup: null,
    budgetHistory: [],
    clubNotifications: [],
    clubWatchlist: [],
    clubCoachWatchlist: [],
    awayLogistics: {},
    matchBonuses: {},
    clubFines: [],
    clubFairPlayAdjustments: [],
    clubFinesProcessed: {},
    playerMorale: {},
    playerTalks: {},
    clubActivity: {},
    stadiumMatchPlans: {},
    clubFanRatings: {},
    clubSeasonTickets: {},
    communityActivities: [],
    telegramAdminMessages: [],
    preMatchTgAlerts: {},
    stadiums: []
  };
  for (const [name, city, lat, lon, stadium] of RPL) {
    d.teams.push({ id: uid(), name, comp: "rpl", city, lat, lon, stadium, code: mkCode(), logo: __srvCtx.getTeamLogo(name, null, "rpl") });
  }
  for (const [name, city, lat, lon, stadium] of FNL_TEAMS) {
    d.teams.push({ id: uid(), name, comp: "fnl", city, lat, lon, stadium, code: mkCode(), logo: __srvCtx.getTeamLogo(name, null, "fnl") });
  }
  for (const c of Object.keys(LOWER)) {
    for (const name of LOWER[c]) {
      d.teams.push({ id: uid(), name, comp: c, city: "", lat: null, lon: null, stadium: "", code: "", logo: __srvCtx.getTeamLogo(name, null, c) });
    }
  }
  const T = (n) => d.teams.find((t) => t.name === n);
  d.derbies = __srvCtx.buildDerbyList(T);
  return d;
}

var DEFAULT_ASSISTANT_DETAILS = [
  { name: "Максим Белокур", city: "", leagues: ["rpl", "cup", "friendly"] },
  { name: "Денис Березнов", city: "", leagues: ["rpl", "cup", "friendly"] },
  { name: "Александр Богданов", city: "", leagues: ["rpl", "cup", "friendly"] },
  { name: "Андрей Болотенков", city: "", leagues: ["rpl", "cup", "friendly"] },
  { name: "Егор Болховитин", city: "", leagues: ["rpl", "cup", "friendly"] },
  { name: "Кирилл Большаков", city: "", leagues: ["rpl", "cup", "friendly"] },
  { name: "Андрей Веретешкин", city: "", leagues: ["rpl", "cup", "friendly"] },
  { name: "Максим Гаврилин", city: "", leagues: ["rpl", "cup", "friendly"] },
  { name: "Дмитрий Ермаков", city: "", leagues: ["rpl", "cup", "friendly"] },
  { name: "Алексей Ермилов", city: "", leagues: ["rpl", "cup", "friendly"] },
  { name: "Михаил Иванов", city: "", leagues: ["rpl", "cup", "friendly"] },
  { name: "Ярослав Калиниченко", city: "", leagues: ["rpl", "cup", "friendly"] },
  { name: "Екатерина Курочкина", city: "Малаховка", leagues: ["rpl", "fnl", "cup", "friendly"] },
  { name: "Алексей Лунев", city: "", leagues: ["rpl", "cup", "friendly"] },
  { name: "Дмитрий Маликов", city: "Новоалтайск", leagues: ["rpl", "fnl", "cup", "friendly"] },
  { name: "Никита Матиеску", city: "Псков", leagues: ["rpl", "fnl", "cup", "friendly"] },
  { name: "Дмитрий Мосякин", city: "", leagues: ["rpl", "cup", "friendly"] },
  { name: "Рустам Мухтаров", city: "", leagues: ["rpl", "cup", "friendly"] },
  { name: "Андрей Образко", city: "", leagues: ["rpl", "cup", "friendly"] },
  { name: "Александр Павлов", city: "", leagues: ["rpl", "cup", "friendly"] },
  { name: "Денис Петров", city: "", leagues: ["rpl", "cup", "friendly"] },
  { name: "Варанцо Петросян", city: "", leagues: ["rpl", "cup", "friendly"] },
  { name: "Дмитрий Сафьян", city: "", leagues: ["rpl", "cup", "friendly"] },
  { name: "Дмитрий Семенов", city: "", leagues: ["rpl", "cup", "friendly"] },
  { name: "Александр Туркин", city: "Астрахань", leagues: ["rpl", "fnl", "cup", "friendly"] },
  { name: "Андрей Филипкин", city: "", leagues: ["rpl", "cup", "friendly"] },
  { name: "Альмир Хатмуллин", city: "Московская область", leagues: ["rpl", "fnl", "cup", "friendly"] },
  { name: "Адлан Хатуев", city: "", leagues: ["rpl", "cup", "friendly"] },
  { name: "Руслан Шекемов", city: "", leagues: ["rpl", "cup", "friendly"] },
  { name: "Алексей Ширяев", city: "", leagues: ["rpl", "cup", "friendly"] },
  { name: "Дмитрий Лысенко", city: "Благовещенск", leagues: ["fnl", "cup", "friendly"] },
  { name: "Вячеслав Охрименко", city: "Майкоп", leagues: ["fnl", "cup", "friendly"] },
  { name: "Арсений Новиков", city: "Подольск", leagues: ["fnl", "cup", "friendly"] },
  { name: "Евгений Синянский", city: "Ярославль", leagues: ["fnl", "cup", "friendly"] },
  { name: "Алексей Линкин", city: "Воронеж", leagues: ["fnl", "cup", "friendly"] },
  { name: "Игорь Золотарёв", city: "Брянск", leagues: ["fnl", "cup", "friendly"] },
  { name: "Андрей Пелых", city: "Санкт-Петербург", leagues: ["fnl", "cup", "friendly"] },
  { name: "Яков Клепцов", city: "Ростов-на-Дону", leagues: ["fnl", "cup", "friendly"] },
  { name: "Александр Приходько", city: "Москва", leagues: ["fnl", "cup", "friendly"] },
  { name: "Виктор Медведев", city: "Москва", leagues: ["fnl", "cup", "friendly"] },
  { name: "Денис Мирошник", city: "Ставрополь", leagues: ["fnl", "cup", "friendly"] },
  { name: "Фёдор Валявин", city: "Саратов", leagues: ["fnl", "cup", "friendly"] },
  { name: "Степан Щербаков", city: "Омск", leagues: ["fnl", "cup", "friendly"] }
];

var ASSISTANT_REFEREES = DEFAULT_ASSISTANT_DETAILS.map((a) => a.name);

function computeBreakWindow(baseDateStr, durationDays) {
  const dow = (/* @__PURE__ */ new Date(baseDateStr + "T12:00:00Z")).getUTCDay();
  let start = baseDateStr;
  if (dow !== 1 && dow !== 2) {
    const shift = (8 - dow) % 7;
    start = addDays(baseDateStr, shift);
  }
  const end = addDays(start, durationDays - 1);
  return { start, end };
}

function isInInternationalBreak(dateStr) {
  if (!dateStr || !__srvCtx.db?.internationalBreaks) return false;
  return __srvCtx.db.internationalBreaks.some((b) => String(b.id) !== "summer_break" && dateStr >= b.start && dateStr <= b.end);
}

function getFixtureTourKey(f) {
  const s = f.season || S();
  if (f.comp === "rpl" || f.comp === "fnl") return `${s}:${f.comp}:${f.round}`;
  if (f.comp === "cup") {
    const p = f.cupPath || (f.round <= 6 ? "rpl_group" : "regions_qual");
    const r = f.qualRound || f.round || f.cupStage || 1;
    return `${s}:cup:${p}:${r}`;
  }
  return `${s}:${f.comp}:${f.round || 1}`;
}

function fixtureSupportsVar(f) {
  if (!f) return false;
  if (typeof f.varEnabled === "boolean") return f.varEnabled;
  const c = String(f.comp || "");
  if (c === FRIENDLY_COMP || c === "friendly" || c === "intra_squad" || !!f.intraSquad || !!f.friendlyId || f.friendlyVarMode || f.varMode) {
    return __srvCtx.resolveMatchVarRule(f).enabled;
  }
  if (c === "rpl" || c === "supercup" || c === "playoff" || c === "playoff_rpl_fnl") return true;
  if (c === "cup") {
    const cp = f.cupPath || (Number(f.round) <= 6 ? "rpl_group" : "regions_qual");
    if (cp === "regions_qual") {
      const qr = Number(f.qualRound || (Number(f.round) > 100 && Number(f.round) < 200 ? Number(f.round) - 100 : f.round) || 1);
      return qr >= 7;
    }
    if (!f.cupPath && !f.cupStage && f.qualRound) {
      return Number(f.qualRound) >= 7;
    }
    return true;
  }
  if (c.startsWith("tournament_")) {
    const trn = (__srvCtx.db?.tournaments || []).find((t: any) => t?.compId === c);
    const vm = String(trn?.formatConfig?.varMode || "auto").toLowerCase();
    return vm !== "off";
  }
  return false;
}

function getTeamPowerScore(tid) {
  const t = (__srvCtx.db?.teams || []).find((x) => x.id === tid);
  const comp = String(t?.comp || "rpl").toLowerCase();
  const base = comp === "rpl" ? 75 : comp === "fnl" ? 69 : comp === "2la_gold" ? 65 : comp === "2la_silver" ? 63 : comp.startsWith("2lb") ? 59 : comp.startsWith("media") ? 64 : 68;
  const budgetMln = Math.max(0.5, Number(t?.budget || 3e6) / 1e6);
  const budgetEdge = clamp(Math.log10(budgetMln / 6) * 2.4, -2.5, 3.5);
  let formEdge = 0;
  try {
    const rows = table(comp);
    const row = Array.isArray(rows) ? rows.find((r) => r.id === tid) : null;
    if (row && row.p >= 1) {
      const ppg = row.pts / Math.max(1, row.p);
      const gdpm = (row.gf - row.ga) / Math.max(1, row.p);
      formEdge = clamp((ppg - 1.35) * 2.2 + gdpm * 0.9, -4, 4.5);
    }
  } catch {
  }
  return +(base + budgetEdge + formEdge).toFixed(2);
}

function classifyMatchTier(f) {
  if (!f) return { tier: "mid", label: "Обычный матч", reason: "Стандартный матч" };
  const isDerby = (__srvCtx.db?.derbies || []).some((x) => (x.a === f.home && x.b === f.away) || (x.a === f.away && x.b === f.home));
  const isCupDecisive = f.comp === "cup" && (f.cupStage === "final" || f.cupStage === "semi" || f.cupStage === "quarter" || /финал|полуфинал|1\/2|1\/4/i.test(f.label || ""));
  const leagueComp = f.comp === "fnl" ? "fnl" : "rpl";
  const leagueTeams = (__srvCtx.db?.teams || []).filter((t) => t.comp === leagueComp);
  const pool = leagueTeams.length >= 6 ? leagueTeams : (__srvCtx.db?.teams || []);
  const ranked = [...pool].map((t) => ({ id: t.id, pow: getTeamPowerScore(t.id) })).sort((a, b) => b.pow - a.pow);
  const topCount = Math.max(4, Math.min(6, Math.floor(ranked.length * 0.375) || 6));
  const botCount = Math.max(4, Math.min(6, Math.floor(ranked.length * 0.375) || 6));
  const topIds = new Set(ranked.slice(0, topCount).map((x) => x.id));
  const bottomIds = new Set(ranked.slice(-botCount).map((x) => x.id));
  const pH = getTeamPowerScore(f.home);
  const pA = getTeamPowerScore(f.away);
  const avgPow = (pH + pA) / 2;
  const topCut = ranked[Math.max(0, topCount - 1)]?.pow ?? 74;
  const botCut = ranked[Math.max(0, ranked.length - botCount)]?.pow ?? 70;
  if (isDerby) {
    return { tier: "top", label: "Топовый матч", reason: "Принципиальное дерби", avgPower: +avgPow.toFixed(1) };
  }
  if (isCupDecisive) {
    return { tier: "top", label: "Топовый матч", reason: "Решающая стадия Кубка", avgPower: +avgPow.toFixed(1) };
  }
  if (topIds.has(f.home) && topIds.has(f.away)) {
    return { tier: "top", label: "Топовый матч", reason: "Очный матч лидеров", avgPower: +avgPow.toFixed(1) };
  }
  if ((topIds.has(f.home) || topIds.has(f.away)) && avgPow >= topCut) {
    return { tier: "top", label: "Топовый матч", reason: "Матч высокой статусности", avgPower: +avgPow.toFixed(1) };
  }
  if (!topIds.has(f.home) && !topIds.has(f.away) && (bottomIds.has(f.home) || bottomIds.has(f.away) || avgPow <= botCut)) {
    return { tier: "weak", label: "Слабый матч", reason: "Матч команд нижней части таблицы", avgPower: +avgPow.toFixed(1) };
  }
  return { tier: "mid", label: "Обычный матч", reason: "Стандартный матч тура", avgPower: +avgPow.toFixed(1) };
}

function clampJudgeScore2to10(v: any): number | null {
  if (v == null || typeof v === "boolean") return null;
  let n = typeof v === "number" ? v : NaN;
  if (!Number.isFinite(n) && typeof v === "string") {
    const clean = v.trim().replace(",", ".");
    const m = clean.match(/^(-?\d+(?:\.\d+)?)(?:\s*(?:\/|из)\s*10)?$/i) || clean.match(/(-?\d+(?:\.\d+)?)\s*(?:\/|из)\s*10/i);
    if (m) n = Number(m[1]);
  }
  if (!Number.isFinite(n) || n <= 0) return null;
  return +clamp(n, 2.0, 10.0).toFixed(2);
}

function normalizeJudgeEvalPayload(
  raw: any,
  opts: { allowAvar?: boolean; maxSummaryLen?: number } = {}
): { rating: number; avarRating?: number; summary: string; byAi: true; evaluatedAt: number } | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const rating = clampJudgeScore2to10(
    raw.rating ?? raw.score ?? raw.grade ?? raw.mark ?? raw.eval ?? raw.value
  );
  if (rating === null) return null;
  const summary = String(raw.summary ?? raw.reason ?? raw.comment ?? raw.verdict ?? raw.note ?? "")
    .trim()
    .slice(0, opts.maxSummaryLen ?? 320);
  const avarRating = opts.allowAvar
    ? clampJudgeScore2to10(raw.avarRating ?? raw.avar_rating ?? raw.avarScore ?? raw.avar_score)
    : null;
  return {
    rating,
    ...(avarRating !== null ? { avarRating } : {}),
    summary,
    byAi: true,
    evaluatedAt: Number(raw.evaluatedAt) > 0 ? Number(raw.evaluatedAt) : Date.now()
  };
}

function extractVarEpisodesFromEvents(events: any[] = []) {
  const varRaw = events.filter((e) => {
    if (!e) return false;
    if (e.type === "var") return true;
    if (e.type === "offside" && e.disallowedGoal && /вар|var|видео|повтор|стоп-кадр|лини/i.test(String(e.text || ""))) return true;
    return false;
  });
  const sorted = [...varRaw].sort((a, b) => (Number(a.min || 0) * 60 + Number(a.sec || 0)) - (Number(b.min || 0) * 60 + Number(b.sec || 0)));
  const clusters: any[][] = [];
  for (const ev of sorted) {
    const m = Number(ev.min || 0);
    const lastCluster = clusters[clusters.length - 1];
    if (!lastCluster) {
      clusters.push([ev]);
    } else {
      const prevM = Number(lastCluster[lastCluster.length - 1]?.min || 0);
      if (m - prevM <= 6) lastCluster.push(ev);
      else clusters.push([ev]);
    }
  }
  let varOverturns = 0;
  for (const cl of clusters) {
    const overturned = cl.some((e) => {
      const txt = String(e.text || "");
      if (e.disallowedGoal) return true;
      if (e.type === "var" && /(?:отмен|изменил|пересмотр|не\s+засчитан|снял\s+красн|вместо\s+ж[её]лт)/i.test(txt) && !/подтвердил|засчитан|в силе/i.test(txt)) return true;
      return false;
    });
    if (overturned) varOverturns++;
  }
  return {
    varCheckEvents: events.filter((e) => e?.type === "var").length,
    varEpisodes: clusters.length,
    varOverturns,
    varConfirmations: Math.max(0, clusters.length - varOverturns)
  };
}

function computeVarMatchEval(f, events = [], matchObj: any = null, storedVarHist: any = null, roleInMatch: "var" | "avar" = "var") {
  const yc = events.length ? events.filter((e) => e.type === "yellow").length : ((f.st?.teams?.home?.yc ?? f.st?.home?.yc ?? 0) + (f.st?.teams?.away?.yc ?? f.st?.away?.yc ?? 0));
  const rc = events.length ? events.filter((e) => e.type === "red").length : ((f.st?.teams?.home?.rc ?? f.st?.home?.rc ?? 0) + (f.st?.teams?.away?.rc ?? f.st?.away?.rc ?? 0));
  const pen = events.length ? events.filter((e) => e.type === "pen_goal" || e.type === "pen_miss" || e.type === "penalty").length : ((f.st?.teams?.home?.penF ?? f.st?.home?.penF ?? 0) + (f.st?.teams?.away?.penF ?? f.st?.away?.penF ?? 0));
  const goals = events.length ? events.filter((e) => e.type === "goal" || e.type === "own_goal").length : ((Number(f.hg) || 0) + (Number(f.ag) || 0));
  const refErr = events.length ? events.filter((e) => e.type === "ref_error").length : ((f.st?.teams?.home?.refF ?? f.st?.home?.refF ?? 0) + (f.st?.teams?.away?.refF ?? f.st?.away?.refF ?? 0));

  let varCheckEvents = Number(storedVarHist?.varCheckEvents) || 0;
  let varEpisodes = Number(storedVarHist?.varEpisodes ?? storedVarHist?.varChecks) || 0;
  let varOverturns = Number(storedVarHist?.varOverturns) || 0;
  let varConfirmations = Number(storedVarHist?.varConfirmations) || Math.max(0, varEpisodes - varOverturns);
  if (events.length) {
    const ep = extractVarEpisodesFromEvents(events);
    varCheckEvents = ep.varCheckEvents;
    varEpisodes = ep.varEpisodes;
    varOverturns = ep.varOverturns;
    varConfirmations = ep.varConfirmations;
  }

  const tierInfo = classifyMatchTier(f);
  const roleWeight = roleInMatch === "avar" ? 0.85 : 1.0;

  const objVarRating: number | null = null;

  const rawAiVarEval = matchObj?.varReport || f?.varReport || storedVarHist?.aiEval || null;
  let aiEval: { rating: number; avarRating?: number; summary: string } | null = null;
  if (rawAiVarEval && typeof rawAiVarEval === "object") {
    const mainR = clampJudgeScore2to10(rawAiVarEval.rating);
    const avarR = clampJudgeScore2to10(rawAiVarEval.avarRating);
    const chosenR = roleInMatch === "avar" ? (avarR ?? mainR) : mainR;
    if (chosenR !== null) {
      aiEval = {
        rating: chosenR,
        ...(avarR !== null ? { avarRating: avarR } : {}),
        summary: String(rawAiVarEval.summary || rawAiVarEval.reason || "").trim().slice(0, 320)
      };
    }
  }

  const evalSource: "ai" | "pending" = aiEval ? "ai" : "pending";
  const varMatchRating = aiEval ? aiEval.rating : null;
  const aiAdjustment = 0;

  return {
    yc, rc, pen, goals, refErr,
    varCheckEvents, varEpisodes, varOverturns, varConfirmations,
    tierInfo,
    baseGrade: null,
    interventionDelta: 0,
    complexityDelta: 0,
    errorDelta: 0,
    roleWeight,
    objVarRating, aiEval, aiAdjustment, varMatchRating, evalSource
  };
}

const _pendingWeatherFetches = new Set<string>();

function assignFixtureWeather(f) {
  if (!f) return f;
  if (f.weatherDetails?.isStatistical || f.weatherDetails?.source === "climate") {
    f.weather = "";
    f.weatherShort = "";
    f.weatherDetails = null;
  }
  if (f.weather && __srvCtx.isValidRichWeather(f.weatherDetails) && !f.weatherDetails?.isStatistical) {
    return f;
  }
  if (process.env.NODE_ENV === "test" || typeof __srvCtx.fetchRealMatchWeather !== "function") {
    return f;
  }
  const homeTeam = (__srvCtx.db?.teams || []).find((t) => t.id === f.home);
  const matchCity = f.city || homeTeam?.city || "\u041C\u043E\u0441\u043A\u0432\u0430";
  const matchDate = f.gameDate || f.date || new Date().toISOString().slice(0, 10);
  const matchTime = f.gameTime || f.time || "17:00";
  const fetchKey = `${f.id || ""}:${matchCity}:${matchDate}:${matchTime}`;
  if (_pendingWeatherFetches.has(fetchKey)) return f;
  _pendingWeatherFetches.add(fetchKey);
  __srvCtx.fetchRealMatchWeather(matchCity, matchDate, matchTime)
    .then((w: any) => {
      if (!w || w.isStatistical) return;
      f.weather = w.text;
      f.weatherShort = w.short;
      f.weatherDetails = {
        temp: w.temp,
        feelsLike: w.feelsLike,
        condition: w.condition,
        icon: w.icon,
        wind: w.wind,
        windDir: w.windDir,
        humidity: w.humidity,
        pressure: w.pressure,
        precipitation: w.precipitation,
        pitch: w.pitch,
        source: w.source,
        sourceLabel: w.sourceLabel,
        isStatistical: false
      };
      if (__srvCtx.db?.dailyWeather) {
        __srvCtx.db.dailyWeather[`${matchCity}_${matchDate}`] = w;
      }
      save();
    })
    .catch(() => {})
    .finally(() => {
      _pendingWeatherFetches.delete(fetchKey);
    });
  return f;
}

function normStadStr(s: any) {
  return String(s || "")
    .trim()
    .toLowerCase()
    .replace(/[«»"']/g, "")
    .replace(/ё/g, "е")
    .replace(/\s+/g, " ");
}

function stripVenueDecorations(s: any) {
  return String(s || "")
    .replace(/\((?:нейтральное поле|г\.)[^)]*\)/gi, "")
    .replace(/\s+/g, " ")
    .trim();
}

var _stadiumIdxRef: any = null;

var _stadiumIdxLen = -1;

var _stadiumIdIdx = new Map<string, StadiumRecord>();

var _stadiumTeamIdx = new Map<string, StadiumRecord>();

var PG_STATE = null;

function sanitizeNoOvrRatingData(dbObj: any): boolean {
  if (!dbObj || typeof dbObj !== "object") return false;
  let dirty = false;
  if (Array.isArray(dbObj.players)) {
    for (const p of dbObj.players) {
      if (!p || typeof p !== "object") continue;
      if ("ovr" in p) { delete p.ovr; dirty = true; }
      if ("baseRating" in p) { delete p.baseRating; dirty = true; }
      if ("rating" in p) {
        const rv = Number(p.rating);
        if (!Number.isFinite(rv) || rv > 10.5 || !(Number(p.matches) > 0)) {
          delete p.rating;
          dirty = true;
        }
      }
    }
  }
  for (const key of ["staff", "coaches"]) {
    if (Array.isArray(dbObj[key])) {
      for (const s of dbObj[key]) {
        if (!s || typeof s !== "object") continue;
        if ("rating" in s) { delete s.rating; dirty = true; }
        if ("ovr" in s) { delete s.ovr; dirty = true; }
      }
    }
  }
  for (const key of ["transferRequests", "transfers"]) {
    if (Array.isArray(dbObj[key])) {
      for (const tr of dbObj[key]) {
        if (!tr || typeof tr !== "object") continue;
        if ("ovr" in tr) { delete tr.ovr; dirty = true; }
      }
    }
  }
  return dirty;
}

var saveT = null;

var _weatherCheckedFxRef: any = null;

var _weatherCheckedFxLen = -1;

var _fileSaveRunning = false;

var _fileSaveQueued = false;

function flushFileDbAsync() {
  if (_fileSaveRunning) {
    _fileSaveQueued = true;
    return;
  }
  _fileSaveRunning = true;
  let payload = "";
  try {
    payload = JSON.stringify(__srvCtx.db);
  } catch (e: any) {
    _fileSaveRunning = false;
    console.error("save:", e?.message || e);
    __srvCtx.stabilityCtrl?.recordDatabaseError("saveNow(db.json)", e);
    return;
  }
  fs3.promises.writeFile(__srvCtx.DB_FILE + ".tmp", payload)
    .then(() => fs3.promises.rename(__srvCtx.DB_FILE + ".tmp", __srvCtx.DB_FILE))
    .catch((e: any) => {
      console.error("save:", e?.message || e);
      __srvCtx.stabilityCtrl?.recordDatabaseError("saveNow(db.json)", e);
    })
    .finally(() => {
      _fileSaveRunning = false;
      if (_fileSaveQueued) {
        _fileSaveQueued = false;
        flushFileDbAsync();
      }
    });
}

function save(dirtyKeys?: string | string[] | Set<string>) {
  if (__srvCtx.pgActive) {
    __srvCtx.db._savedAt = Date.now();
    __srvCtx.pgQueueState(() => __srvCtx.db, false, dirtyKeys);
    return;
  }
  if (saveT) return;
  saveT = setTimeout(() => saveNow(false, dirtyKeys), 350);
}

function saveNow(immediatePg = false, dirtyKeys?: string | string[] | Set<string>) {
  if (saveT) {
    clearTimeout(saveT);
    saveT = null;
  }
  try {
    if (!__srvCtx.pgActive && __srvCtx.db?._wipedEmpty) return;
    __srvCtx.db._savedAt = Date.now();
    if (__srvCtx.pgActive) {
      __srvCtx.pgQueueState(() => __srvCtx.db, immediatePg, dirtyKeys);
      return;
    }
    if (__srvCtx.pgRequired) {
      const msg = "PostgreSQL временно недоступен — запись в локальный data/db.json заблокирована.";
      console.error("saveNow:", msg);
      __srvCtx.stabilityCtrl?.recordDatabaseError("PostgreSQL unavailable (db.json blocked)", new Error(msg));
      return;
    }
    if (process.env.NODE_ENV === "test") return;
    if (immediatePg) {
      fs3.writeFileSync(__srvCtx.DB_FILE + ".tmp", JSON.stringify(__srvCtx.db));
      fs3.renameSync(__srvCtx.DB_FILE + ".tmp", __srvCtx.DB_FILE);
    } else {
      flushFileDbAsync();
    }
  } catch (e: any) {
    console.error("save:", e?.message || e);
    __srvCtx.stabilityCtrl?.recordDatabaseError("saveNow(db.json)", e);
  }
}

var mcache = /* @__PURE__ */ new Map();

var MAX_MATCH_CACHE = 160;

var MATCH_FETCH_BATCH_SIZE = 20;

var matchMissingCache = /* @__PURE__ */ new Map();

var matchFetchInflight = /* @__PURE__ */ new Map();

var matchFileWriteChains = /* @__PURE__ */ new Map<string, Promise<void>>();

function touchMatchCache(id: string) {
  if (!id || !mcache.has(id)) return undefined;
  const val = mcache.get(id);
  mcache.delete(id);
  mcache.set(id, val);
  return val;
}

function setMatchCache(id: string, m: any) {
  if (!id || !m) return;
  matchMissingCache.delete(id);
  if (mcache.has(id)) mcache.delete(id);
  mcache.set(id, m);
  if (mcache.size > MAX_MATCH_CACHE) {
    for (const k of mcache.keys()) {
      if (mcache.size <= MAX_MATCH_CACHE) break;
      const f = fx(k);
      if (f && (f.status === "live" || f.status === "generating")) continue;
      mcache.delete(k);
    }
  }
}

async function ensureMatch(id: string, includeScheduled = false) {
  if (!id) return null;
  if (mcache.has(id)) return touchMatchCache(id);
  if (!__srvCtx.pgActive) return getMatch(id);
  const f = fx(id);
  if (!includeScheduled && f && f.status === "scheduled") return null;
  const missedAt = matchMissingCache.get(id);
  if (missedAt && Date.now() - missedAt < 6e4) return null;
  if (matchFetchInflight.has(id)) return matchFetchInflight.get(id);
  const p = (async () => {
    try {
      const m = await __srvCtx.pgFetchMatch(id);
      if (m) {
        setMatchCache(id, m);
        return m;
      }
      matchMissingCache.set(id, Date.now());
      return null;
    } finally {
      matchFetchInflight.delete(id);
    }
  })();
  matchFetchInflight.set(id, p);
  return p;
}

async function ensureMatches(ids: string[]) {
  if (!__srvCtx.pgActive || !Array.isArray(ids) || !ids.length) return;
  const now = Date.now();
  const seen = new Set<string>();
  const waitPromises: Promise<any>[] = [];
  const toFetch: string[] = [];
  for (const rawId of ids) {
    const id = String(rawId || "");
    if (!id || seen.has(id)) continue;
    seen.add(id);
    if (mcache.has(id)) {
      touchMatchCache(id);
      continue;
    }
    const f = fx(id);
    if (f && f.status === "scheduled") continue;
    const missedAt = matchMissingCache.get(id);
    if (missedAt && now - missedAt < 6e4) continue;
    const inflight = matchFetchInflight.get(id);
    if (inflight) {
      waitPromises.push(inflight);
      continue;
    }
    toFetch.push(id);
  }
  for (let i = 0; i < toFetch.length; i += MATCH_FETCH_BATCH_SIZE) {
    const chunk = toFetch.slice(i, i + MATCH_FETCH_BATCH_SIZE);
    const resolvers = new Map<string, { resolve: (v: any) => void; reject: (e: any) => void }>();
    for (const id of chunk) {
      const p = new Promise<any>((resolve, reject) => {
        resolvers.set(id, { resolve, reject });
      });
      // Prevent unhandled rejection if caller only awaits waitPromises via allSettled
      p.catch(() => {});
      matchFetchInflight.set(id, p);
      waitPromises.push(p);
    }
    __srvCtx.pgLoadMatchesByIds(chunk).then(
      (loaded: Map<string, any>) => {
        const missAt = Date.now();
        for (const id of chunk) {
          const m = loaded?.get ? loaded.get(id) : null;
          if (m) setMatchCache(id, m);
          else matchMissingCache.set(id, missAt);
          matchFetchInflight.delete(id);
          resolvers.get(id)?.resolve(m || null);
        }
      },
      (err: any) => {
        for (const id of chunk) {
          matchFetchInflight.delete(id);
          resolvers.get(id)?.reject(err);
        }
      }
    );
  }
  if (waitPromises.length) {
    await Promise.all(waitPromises);
  }
}

async function forEachMatchByIds(
  ids: string[],
  fn: (id: string, m: any) => void | Promise<void>,
  opts?: { batchSize?: number }
) {
  if (!Array.isArray(ids) || !ids.length) return;
  const batchSize = Math.max(1, Math.min(50, Number(opts?.batchSize) || MATCH_FETCH_BATCH_SIZE));
  const seen = new Set<string>();
  const uncached: string[] = [];
  const now = Date.now();
  for (const rawId of ids) {
    const id = String(rawId || "");
    if (!id || seen.has(id)) continue;
    seen.add(id);
    if (mcache.has(id)) {
      await fn(id, mcache.get(id));
      continue;
    }
    if (!__srvCtx.pgActive) {
      const m = getMatch(id);
      if (m) await fn(id, m);
      continue;
    }
    const f = fx(id);
    if (f && f.status === "scheduled") continue;
    const missedAt = matchMissingCache.get(id);
    if (missedAt && now - missedAt < 6e4) continue;
    uncached.push(id);
  }
  for (let i = 0; i < uncached.length; i += batchSize) {
    const chunk = uncached.slice(i, i + batchSize);
    const toQuery: string[] = [];
    const inflightHits: Array<{ id: string; p: Promise<any> }> = [];
    for (const id of chunk) {
      const inf = matchFetchInflight.get(id);
      if (inf) inflightHits.push({ id, p: inf });
      else toQuery.push(id);
    }
    if (inflightHits.length) {
      const resolved = await Promise.allSettled(inflightHits.map((x) => x.p));
      for (let j = 0; j < inflightHits.length; j++) {
        const r = resolved[j];
        if (r.status === "fulfilled" && r.value) await fn(inflightHits[j].id, r.value);
      }
    }
    if (toQuery.length) {
      const loaded = await __srvCtx.pgLoadMatchesByIds(toQuery);
      const missAt = Date.now();
      for (const id of toQuery) {
        const m = loaded?.get ? loaded.get(id) : null;
        if (m) {
          await fn(id, m);
        } else {
          matchMissingCache.set(id, missAt);
        }
      }
    }
  }
}

var getMatch = (id) => {
  if (mcache.has(id)) return touchMatchCache(id);
  if (__srvCtx.pgActive) return null;
  try {
    const m = JSON.parse(fs3.readFileSync(path3.join(__srvCtx.MDIR, id + ".json"), "utf8"));
    setMatchCache(id, m);
    return m;
  } catch {
    return null;
  }
};

function writeMatchFileAtomicAsync(id: string, m: any): Promise<void> {
  let payload = "";
  try {
    payload = JSON.stringify(m);
  } catch (e) {
    return Promise.reject(e);
  }
  const dest = path3.join(__srvCtx.MDIR, id + ".json");
  const tmp = `${dest}.${process.pid}.tmp`;
  const prev = matchFileWriteChains.get(id) || Promise.resolve();
  const next = prev
    .catch(() => {})
    .then(async () => {
      await fs3.promises.writeFile(tmp, payload);
      await fs3.promises.rename(tmp, dest);
    })
    .finally(() => {
      if (matchFileWriteChains.get(id) === next) {
        matchFileWriteChains.delete(id);
      }
    });
  matchFileWriteChains.set(id, next);
  return next;
}

var putMatch = (id, m) => {
  setMatchCache(id, m);
  if (__srvCtx.pgActive) {
    __srvCtx.pgQueueMatch(id, () => m);
    return;
  }
  if (process.env.NODE_ENV === "test") return;
  writeMatchFileAtomicAsync(id, m).catch((e: any) => {
    console.error("putMatch:", id, e?.message || e);
  });
};

var putMatchNow = async (id, m) => {
  setMatchCache(id, m);
  if (__srvCtx.pgActive) {
    await __srvCtx.pgWriteMatchNow(id, m);
    return;
  }
  if (process.env.NODE_ENV === "test") return;
  await writeMatchFileAtomicAsync(id, m);
};

var S = () => __srvCtx.db.settings.season;

var _teamIdxRef: any = null;

var _teamIdxLen = -1;

var _teamIdx = new Map<string, any>();

var team = (id) => {
  if (!id || !Array.isArray(__srvCtx.db?.teams)) return undefined;
  if (_teamIdxRef !== __srvCtx.db.teams || _teamIdxLen !== __srvCtx.db.teams.length) {
    _teamIdx.clear();
    for (const t of __srvCtx.db.teams) {
      if (t?.id) _teamIdx.set(t.id, t);
    }
    _teamIdxRef = __srvCtx.db.teams;
    _teamIdxLen = __srvCtx.db.teams.length;
  }
  const hit = _teamIdx.get(id);
  if (hit && hit.id === id) return hit;
  const fb = __srvCtx.db.teams.find((t) => t.id === id);
  if (fb) _teamIdx.set(id, fb);
  return fb;
};

var tn = (id) => team(id)?.name || "?";

var teamLogo = (id) => {
  const t = team(id);
  if (!t) return __srvCtx.getTeamLogo(id);
  const official = __srvCtx.getTeamLogo(t.name, null, t.comp);
  const raw = official || (!isManagedBundledLogo(t.logo) ? (t.logo || "") : "");
  return typeof raw === "string" && raw.startsWith("/public/assets/") ? raw.slice("/public".length) : raw;
};

var _playerIdxRef: any = null;

var _playerIdxLen = -1;

var _playerIdx = new Map<string, any>();

var player = (id) => {
  if (!id || !Array.isArray(__srvCtx.db?.players)) return undefined;
  if (_playerIdxRef !== __srvCtx.db.players || _playerIdxLen !== __srvCtx.db.players.length) {
    _playerIdx.clear();
    for (const p of __srvCtx.db.players) {
      if (p?.id) _playerIdx.set(p.id, p);
    }
    _playerIdxRef = __srvCtx.db.players;
    _playerIdxLen = __srvCtx.db.players.length;
  }
  const hit = _playerIdx.get(id);
  if (hit && hit.id === id) return hit;
  const fb = __srvCtx.db.players.find((p) => p.id === id);
  if (fb) _playerIdx.set(id, fb);
  return fb;
};

var _fxIdxRef: any = null;

var _fxIdxLen = -1;

var _fxIdx = new Map<string, any>();

var fx = (id) => {
  if (!id || !Array.isArray(__srvCtx.db?.fixtures)) return undefined;
  if (_fxIdxRef !== __srvCtx.db.fixtures || _fxIdxLen !== __srvCtx.db.fixtures.length) {
    _fxIdx.clear();
    for (const f of __srvCtx.db.fixtures) {
      if (f?.id) _fxIdx.set(f.id, f);
    }
    _fxIdxRef = __srvCtx.db.fixtures;
    _fxIdxLen = __srvCtx.db.fixtures.length;
  }
  const hit = _fxIdx.get(id);
  if (hit && hit.id === id) return hit;
  const fb = __srvCtx.db.fixtures.find((f) => f.id === id);
  if (fb) _fxIdx.set(id, fb);
  return fb;
};

var compOf = (id) => {
  const base = __srvCtx.db.comps.find((c) => c.id === id);
  if (base) return base;
  if (typeof id === "string" && id.startsWith("tournament_")) {
    const trn = (__srvCtx.db.tournaments || []).find((x: any) => x && (x.compId === id || "tournament_" + x.id === id));
    if (trn) {
      return {
        id,
        name: trn.name,
        type: "tournament",
        pauseType: trn.pauseType,
        country: trn.country,
        city: trn.city,
        logo: "/logos/leagues/cup.svg",
      };
    }
  }
  return undefined;
};

var seasonFx = () => __srvCtx.db.fixtures.filter((f) => f.season === S());

var GROUP = { \u0412\u0420: "gk", \u0426\u0417: "def", \u041B\u0417: "def", \u041F\u0417: "def", \u0417\u0410\u0429: "def", \u041E\u041F: "mid", \u0426\u041F: "mid", \u0410\u041F: "mid", \u041B\u041F: "mid", \u041F\u041F: "mid", \u041B\u0412: "fwd", \u041F\u0412: "fwd", \u0426\u0424: "fwd", \u041D\u0410\u041F: "fwd" };

var POSES = Object.keys(GROUP);

function rosterOf(tid) {
  return __srvCtx.db.players.filter((p) => p.teamId === tid);
}

var NT_TID = { main: "tm_nt_main", u21: "tm_nt_u21" };

function ntTypeOfTid(tid) {
  return tid === NT_TID.main ? "main" : tid === NT_TID.u21 ? "u21" : null;
}

function upsertNtHeadCoach(tid: string, teamName: string, coachSpec: { name: string; nationality: string; age: number; style: string; styleTitle: string; favoriteFormation: string; reputation: number; temperament: string; quote: string }) {
  let ch = false;
  __srvCtx.db.coaches ||= {};
  const isBlankCoach = (c: any) => !c || !c.name || c.name === "Не назначен" || String(c.id || "").startsWith("none_") || /^Главный тренер\b/.test(String(c.name));
  if (!Array.isArray(__srvCtx.db.coaches) && isBlankCoach(__srvCtx.db.coaches[tid])) {
    __srvCtx.db.coaches[tid] = {
      id: `coach_${tid}`,
      name: coachSpec.name,
      club: teamName,
      clubName: teamName,
      nationality: coachSpec.nationality,
      age: coachSpec.age,
      style: coachSpec.style,
      styleTitle: coachSpec.styleTitle,
      favoriteFormation: coachSpec.favoriteFormation,
      reputation: coachSpec.reputation,
      temperament: coachSpec.temperament,
      quote: coachSpec.quote
    };
    ch = true;
  }
  if (!Array.isArray(__srvCtx.db.staff)) __srvCtx.db.staff = [];
  const headIdx = __srvCtx.db.staff.findIndex((s: any) => s && s.teamId === tid && s.role === "head");
  const curCoach = (!Array.isArray(__srvCtx.db.coaches) && __srvCtx.db.coaches[tid]) ? __srvCtx.db.coaches[tid] : coachSpec;
  if (headIdx === -1) {
    __srvCtx.db.staff.push({
      id: `staff_${tid}_head`,
      teamId: tid,
      teamName,
      name: curCoach.name || coachSpec.name,
      role: "head",
      roleTitle: __srvCtx.STAFF_ROLES.head?.title || "Главный тренер",
      specialty: curCoach.styleTitle || coachSpec.styleTitle,
      bio: curCoach.quote || coachSpec.quote,
      age: Number(curCoach.age) || coachSpec.age,
      nationality: curCoach.nationality || coachSpec.nationality,
      style: curCoach.style || coachSpec.style,
      styleTitle: curCoach.styleTitle || coachSpec.styleTitle,
      favoriteFormation: curCoach.favoriteFormation || coachSpec.favoriteFormation,
      reputation: curCoach.reputation || coachSpec.reputation,
      temperament: curCoach.temperament || coachSpec.temperament,
      quote: curCoach.quote || coachSpec.quote,
      pending: false
    });
    ch = true;
  } else if (isBlankCoach(__srvCtx.db.staff[headIdx])) {
    __srvCtx.db.staff[headIdx].name = curCoach.name || coachSpec.name;
    __srvCtx.db.staff[headIdx].age = Number(curCoach.age) || coachSpec.age;
    __srvCtx.db.staff[headIdx].nationality = curCoach.nationality || coachSpec.nationality;
    __srvCtx.db.staff[headIdx].style = curCoach.style || coachSpec.style;
    __srvCtx.db.staff[headIdx].styleTitle = curCoach.styleTitle || coachSpec.styleTitle;
    __srvCtx.db.staff[headIdx].favoriteFormation = curCoach.favoriteFormation || coachSpec.favoriteFormation;
    ch = true;
  }
  return ch;
}

function ensureNtTeams() {
  let ch = false;
  const defs: [string, string][] = [["main", "Сборная России"], ["u21", "Сборная России U21"]];
  for (const [type, name] of defs) {
    const id = NT_TID[type];
    const compId = type === "u21" ? "national_u21" : "national";
    const ntLogo = type === "u21"
      ? "/logos/russia-u21.svg"
      : "/logos/russia.svg";
    let t = __srvCtx.db.teams.find((x) => x.id === id);
    if (!t) {
      t = { id, name, comp: compId, city: "Москва", country: "Россия", lat: null, lon: null, stadium: type === "u21" ? "«Арена Химки»" : "БСА «Лужники»", logo: ntLogo, national: type };
      __srvCtx.db.teams.push(t);
      ch = true;
    } else {
      if (t.national !== type) { t.national = type; ch = true; }
      if (t.comp !== compId) { t.comp = compId; ch = true; }
      if (!t.logo || t.logo !== ntLogo) { t.logo = ntLogo; ch = true; }
    }
    const coachSpec = type === "u21"
      ? {
          name: "Иван Шабаров",
          nationality: "Россия",
          age: 46,
          style: "attack",
          styleTitle: "Системный и атакующий футбол",
          favoriteFormation: "4-3-3",
          reputation: 79,
          temperament: "Уравновешенный",
          quote: "Развитие молодых игроков и смелая комбинационная игра — наш главный ориентир."
        }
      : {
          name: "Валерий Карпин",
          nationality: "Россия",
          age: 57,
          style: "press",
          styleTitle: "Интенсивный прессинг и выход через пас",
          favoriteFormation: "4-3-3",
          reputation: 84,
          temperament: "Харизматичный",
          quote: "Играем смело, не боимся ошибаться под прессингом."
        };
    if (upsertNtHeadCoach(id, name, coachSpec)) ch = true;
  }
  return ch;
}

function ntCurrent(type) {
  return type === "u21" ? __srvCtx.db?.nationalTeamU21?.current : __srvCtx.db?.nationalTeam?.current;
}

function ntActiveIds(type) {
  const c = ntCurrent(type) || {};
  return Array.isArray(c.final) ? c.final : [];
}

function ntBreakOf(date) {
  if (!date) return null;
  return (__srvCtx.db.internationalBreaks || __srvCtx.DEFAULT_INTERNATIONAL_BREAKS).find((b) => String(b.id).startsWith("ib_") && date >= b.start && date <= b.end) || null;
}

function ntBreakHasMatches(type, brk) {
  if (!brk) return false;
  return ((ntCurrent(type)?.matches) || []).some((m) => {
    const d = m.gameDate || m.date;
    return d && d >= brk.start && d <= brk.end;
  });
}

function ntCalledUpTypeOn(pid, date) {
  if (!date || !__srvCtx.db || !pid) return null;
  const b = ntBreakOf(date);
  if (!b) return null;
  for (const type of ["main", "u21"]) {
    if (ntBreakHasMatches(type, b) && ntActiveIds(type).includes(pid)) return type;
  }
  return null;
}

function hasOwnerSignal(tid: string): boolean {
  if (!tid || !__srvCtx.db) return false;
  if (Number(__srvCtx.db.clubActivity?.[tid]?.lastLoginAt || 0) > 0) return true;
  for (const sess of Object.values(__srvCtx.db.sessions || {}) as any[]) {
    if (sess?.role === "club" && sess.teamId === tid) return true;
  }
  for (const linkedTid of Object.values(__srvCtx.db.telegramClubLinks || {}) as any[]) {
    if (linkedTid === tid) return true;
  }
  const prof = __srvCtx.db.ownerProfiles?.[`club:${tid}`];
  if (prof && (prof.tgId || prof.telegramId || prof.customName)) return true;
  return false;
}

function isClubOwned(tid: string): boolean {
  if (!tid || !__srvCtx.db) return false;
  if (ntTypeOfTid(tid)) return false;
  const t = team(tid);
  if (!t || t.national || t.nationalForeign) return false;
  if (typeof t.hasOwner === "boolean") return t.hasOwner;
  if (t.comp === "europe") return hasOwnerSignal(t.id);
  if (hasOwnerSignal(t.id)) return true;
  const parentTid = t.parentTeamId || (!__srvCtx.isMainClubTeam(t) ? clubFamilyOf(t.id).find((id) => id !== t.id && __srvCtx.isMainClubTeam(team(id))) : null);
  if (parentTid) {
    const pt = team(parentTid);
    if (pt && typeof pt.hasOwner === "boolean") return pt.hasOwner;
    if (hasOwnerSignal(parentTid)) return true;
  }
  return false;
}

function squadOf(tid) {
  const ntType = ntTypeOfTid(tid);
  if (ntType) return ntActiveIds(ntType).map(player).filter(Boolean);
  const ids = __srvCtx.db.squads[tid];
  const reg = Array.isArray(ids) ? ids.map(player).filter((p) => p && p.teamId === tid) : [];
  if (reg.length < 11 && !isClubOwned(tid)) {
    const tmObj = team(tid);
    const isExtended = !!(tmObj?.comp === "europe" || tmObj?.national || tmObj?.nationalForeign || tmObj?.comp === "national" || tmObj?.comp === "national_u21");
    const squadMax = isExtended ? 80 : Math.min(28, __srvCtx.db?.settings?.squadMax || 28);
    const seen = new Set(reg.map((p) => p.id));
    const extra = rosterOf(tid)
      .filter((p) => p && !seen.has(p.id))
      .sort((a, b) => {
        const sc = (p) => {
          const mv = Number(p?.marketValue || 0);
          const mvMln = mv >= 1000 ? mv / 1e6 : mv;
          return (Number(p?.goals) || 0) * 3 + (Number(p?.assists) || 0) * 2 + (Number(p?.matches) || 0) * 0.5 + mvMln;
        };
        return sc(b) - sc(a);
      });
    return [...reg, ...extra].slice(0, squadMax);
  }
  return reg;
}

var FOREIGN_NT_NAME_BANKS: Record<string, { capital: string; stadium: string; coach: string; first: string[]; last: string[] }> = {
  "иран": { capital: "Тегеран", stadium: "Стадион «Азади»", coach: "Амир Галенои", first: ["Алиреза", "Мехди", "Сердар", "Саман", "Мохаммад", "Саид", "Маджид", "Милад", "Шоджа", "Рамин", "Рузбех", "Омид"], last: ["Бейранванд", "Тареми", "Азмун", "Годдос", "Джаханбахш", "Эзатолахи", "Мохаммади", "Халилзаде", "Канаани", "Хоссейни", "Мохеби", "Нурафкан"] },
  "сербия": { capital: "Белград", stadium: "Стадион «Райко Митич»", coach: "Драган Стойкович", first: ["Предраг", "Душан", "Александар", "Сергей", "Никола", "Филип", "Страхиня", "Саша", "Лука", "Неманья", "Иван", "Андрия"], last: ["Райкович", "Влахович", "Митрович", "Милинкович-Савич", "Миленкович", "Костич", "Павлович", "Лукич", "Йович", "Гудель", "Живкович", "Илич"] },
  "камерун": { capital: "Яунде", stadium: "Стадион «Олембе»", coach: "Марк Брис", first: ["Андре", "Венсан", "Бриан", "Карл", "Андре-Франк", "Жан-Шарль", "Кристофер", "Нуху", "Фай", "Оливье", "Мартин", "Николас"], last: ["Онана", "Абубакар", "Мбемо", "Токо-Экамби", "Замбо-Ангисса", "Кастеллетто", "Ву", "Толо", "Коллинз", "Нтчам", "Хонгла", "Нгамалё"] },
  "узбекистан": { capital: "Ташкент", stadium: "Стадион «Бунёдкор»", coach: "Тимур Кападзе", first: ["Уткир", "Элдор", "Аббосбек", "Отабек", "Остон", "Жалолиддин", "Абдукодир", "Рустам", "Ходжиакбар", "Шерзод", "Одилжон", "Игорь"], last: ["Юсупов", "Шомуродов", "Файзуллаев", "Шукуров", "Урунов", "Машарипов", "Хусанов", "Ашурматов", "Алижонов", "Насруллаев", "Хамробеков", "Сергеев"] },
  "сирия": { capital: "Дамаск", stadium: "Стадион «Аббасийин»", coach: "Хосе Лана", first: ["Ибрагим", "Омар", "Мохаммад", "Махмуд", "Таер", "Аммар", "Айхам", "Халиль", "Абдул", "Фахд", "Эсекьель", "Пабло"], last: ["Альма", "Хрибин", "Аль-Сома", "Аль-Мавас", "Крома", "Рамадан", "Усу", "Элиас", "Аль-Аджан", "Юссеф", "Хам", "Саббаг"] },
  "беларусь": { capital: "Минск", stadium: "Стадион «Динамо»", coach: "Карлос Алос", first: ["Фёдор", "Сергей", "Владислав", "Кирилл", "Евгений", "Макс", "Денис", "Захар", "Валерий", "Артём", "Никита", "Павел"], last: ["Лапоухов", "Политевич", "Морозов", "Печенин", "Яблонский", "Эбонг", "Поляков", "Волков", "Громыко", "Шуманский", "Корзун", "Савицкий"] },
  "парагвай": { capital: "Асунсьон", stadium: "«Дефенсорес дель Чако»", coach: "Густаво Альфаро", first: ["Роберто", "Мигель", "Хулио", "Антонио", "Густаво", "Омар", "Матиас", "Андрес", "Рамон", "Диего", "Фабиан", "Алекс"], last: ["Фернандес", "Альмирон", "Энсисо", "Санабрия", "Гомес", "Альдерете", "Вильясанти", "Кубас", "Соса", "Бобуадилья", "Бальбуэна", "Арсе"] },
  "нигерия": { capital: "Абуджа", stadium: "Национальный стадион Абуджи", coach: "Эрик Шелль", first: ["Стэнли", "Виктор", "Адемола", "Алекс", "Вилфред", "Калвин", "Уильям", "Сэмюэл", "Ола", "Франк", "Мозес", "Рафаэль"], last: ["Нвабили", "Осимхен", "Лукман", "Ивоби", "Ндиди", "Бэсси", "Трост-Эконг", "Чуквуезе", "Айна", "Оньека", "Симон", "Оньедика"] },
  "эквадор": { capital: "Кито", stadium: "Стадион «Родриго Пас Дельгадо»", coach: "Себастьян Беккасесе", first: ["Эрнан", "Эннер", "Мойсес", "Пьеро", "Виллиан", "Первис", "Анхело", "Алан", "Гонсало", "Кевин", "Феликс", "Карлос"], last: ["Галиндес", "Валенсия", "Кайседо", "Инкапье", "Пачо", "Эступиньян", "Пресиадо", "Франко", "Плата", "Родригес", "Торрес", "Груэсо"] },
  "казахстан": { capital: "Астана", stadium: "«Астана Арена»", coach: "Али Алиев", first: ["Игорь", "Нуралы", "Бахтиёр", "Асхат", "Максим", "Ислам", "Ян", "Александр", "Эльхан", "Абат", "Рамазан", "Марат"], last: ["Шацкий", "Алип", "Зайнутдинов", "Тагыберген", "Самородов", "Чесноков", "Вороговский", "Марочкин", "Астанов", "Аймбетов", "Оразов", "Быстров"] },
  "турция": { capital: "Анкара", stadium: "Стадион «Эрьяман»", coach: "Винченцо Монтелла", first: ["Мерт", "Хакан", "Арда", "Кенан", "Керем", "Оркун", "Мерих", "Чаглар", "Ферди", "Барыш", "Исмаил", "Юнус"], last: ["Гюнок", "Чалханоглу", "Гюлер", "Йылдыз", "Актюркоглу", "Кёкчю", "Демирал", "Сёюнджю", "Кадыоглу", "Йылмаз", "Юксек", "Акгюн"] },
  "египет": { capital: "Каир", stadium: "Каирский международный стадион", coach: "Хоссам Хассан", first: ["Мохамед", "Омар", "Махмуд", "Ахмед", "Рами", "Марван", "Имам", "Тарек", "Хамди", "Мостафа", "Яссер", "Халид"], last: ["Салах", "Мармуш", "Трезеге", "Зизо", "Рабиа", "Аттия", "Ашур", "Хамед", "Фатхи", "Мохамед", "Ибрагим", "Собхи"] },
  "азербайджан": { capital: "Баку", stadium: "Бакинский олимпийский стадион", coach: "Фернанду Сантуш", first: ["Шахруддин", "Бахлул", "Эльвин", "Эмин", "Торал", "Рамиль", "Ренат", "Махир", "Озан", "Джошгун", "Аббас", "Антон"], last: ["Магомедалиев", "Мустафазаде", "Джафаргулиев", "Махмудов", "Байрамов", "Шейдаев", "Дадашов", "Эмрели", "Кёкчю", "Диниев", "Гусейнов", "Кривоцюк"] },
  "армения": { capital: "Ереван", stadium: "Республиканский стадион", coach: "Егише Меликян", first: ["Огнен", "Эдуард", "Лукас", "Вараздат", "Наир", "Георгий", "Угочукву", "Ваан", "Грант-Леон", "Артак", "Саргис", "Тигран"], last: ["Чанчаревич", "Сперцян", "Селараян", "Ароян", "Тикнизян", "Арутюнян", "Иву", "Бичахчян", "Ранос", "Дашян", "Адамян", "Барсегян"] },
  "бахрейн": { capital: "Манама", stadium: "Национальный стадион Бахрейна", coach: "Драган Талаич", first: ["Эбрахим", "Валид", "Саид", "Амин", "Мохамед", "Камиль", "Махди", "Али", "Хамад", "Абдулла", "Джасим", "Исмаил"], last: ["Лутфалла", "Аль-Хаям", "Бакер", "Бенадди", "Мархун", "Аль-Асвад", "Аль-Хумайдан", "Мадан", "Аль-Шамсан", "Аль-Халаси", "Аль-Шайх", "Абдуллатиф"] },
  "бангладеш": { capital: "Дакка", stadium: "Национальный стадион Бангабанду", coach: "Хавьер Кабрера", first: ["Митул", "Топу", "Тарик", "Джамал", "Сохель", "Ракиб", "Фойсал", "Шейх", "Хридой", "Мохаммад", "Саад", "Иса"], last: ["Марма", "Барман", "Кази", "Бхуян", "Рана", "Хоссейн", "Ахмед", "Морсалин", "Рахман", "Ибрахим", "Уддин", "Файсал"] },
  "бруней": { capital: "Бандар-Сери-Бегаван", stadium: "Стадион Хассанала Болкиаха", coach: "Винисиус Эутропио", first: ["Хайми", "Азизи", "Юра", "Назри", "Ади", "Хендра", "Хаким", "Азван", "Шафик", "Назирул", "Фаик", "Хариз"], last: ["Ньяринг", "Али", "Индра", "Якоб", "Саид", "Азам", "Язид", "Рахман", "Сафиуддин", "Азман", "Болкиах", "Даниал"] },
  "камбоджа": { capital: "Пномпень", stadium: "Олимпийский стадион Пномпеня", coach: "Кодзи Гётоку", first: ["Вирак", "Соеуй", "Тек", "Чантхеа", "Орн", "Сос", "Ченг", "Сованн", "Лим", "Юдай", "Ник", "Камбуч"], last: ["Дара", "Висал", "Чанполин", "Сиенг", "Чанполин", "Сухана", "Менг", "Оум", "Писот", "Огава", "Тейлор", "Раттанак"] },
  "индия": { capital: "Нью-Дели", stadium: "Стадион Джавахарлала Неру", coach: "Маноло Маркес", first: ["Гурприт", "Сандеш", "Рахул", "Субхашиш", "Анирудх", "Суреш", "Лаллианзуала", "Манвир", "Сахал", "Брэндон", "Листон", "Викрам"], last: ["Сингх Сандху", "Джинган", "Бхеке", "Босе", "Тхапа", "Вангджам", "Чхангте", "Сингх", "Самад", "Фернандес", "Колако", "Пратап"] },
  "киргизия": { capital: "Бишкек", stadium: "Стадион имени Долона Омурзакова", coach: "Максим Лисицын", first: ["Эржан", "Валерий", "Тамирлан", "Кайрат", "Гулжигит", "Алимардон", "Одилжон", "Джоэл", "Александр", "Элдияр", "Бекназ", "Эрмек"], last: ["Токотаев", "Кичин", "Козубаев", "Жыргалбек уулу", "Алыкулов", "Шукуров", "Абдурахманов", "Кожо", "Мищенко", "Зарыпбеков", "Алмазбеков", "Кенжебаев"] },
  "кыргызстан": { capital: "Бишкек", stadium: "Стадион имени Долона Омурзакова", coach: "Максим Лисицын", first: ["Эржан", "Валерий", "Тамирлан", "Кайрат", "Гулжигит", "Алимардон", "Одилжон", "Джоэл", "Александр", "Элдияр", "Бекназ", "Эрмек"], last: ["Токотаев", "Кичин", "Козубаев", "Жыргалбек уулу", "Алыкулов", "Шукуров", "Абдурахманов", "Кожо", "Мищенко", "Зарыпбеков", "Алмазбеков", "Кенжебаев"] },
  "япония": { capital: "Токио", stadium: "Японский национальный стадион", coach: "Хадзимэ Мориясу", first: ["Дзион", "Ко", "Такехиро", "Ватару", "Такефуса", "Каору", "Рицу", "Такуми", "Аясэ", "Кейто", "Ао", "Юки"], last: ["Судзуки", "Итакура", "Томиясу", "Эндо", "Кубо", "Митома", "Доан", "Минамино", "Уэда", "Накамура", "Танака", "Сома"] },
  "китай": { capital: "Пекин", stadium: "Стадион «Уокерс»", coach: "Бранко Иванкович", first: ["Ван", "Чжу", "Цзян", "Лю", "Ли", "Сюй", "Се", "Вэй", "Чжан", "У", "Линь", "Юань"], last: ["Далэй", "Чэньцзе", "Гуантай", "Ян", "Юаньи", "Хаоян", "Пэнфэй", "Шихао", "Юйнин", "Лэй", "Лянмин", "Ван"] },
  "кндр": { capital: "Пхеньян", stadium: "Стадион имени Ким Ир Сена", coach: "Син Ён Нам", first: ["Кан", "Чан", "Ким", "Чхве", "Пак", "Ри", "Хан", "Чон", "Мун", "Пэк", "Юн", "О"], last: ["Чу Хёк", "Кук Чхоль", "Ю Сон", "Ок Чхоль", "Кван Рён", "Иль Гван", "Кван Сон", "Иль Гван", "Ин Чжу", "Чхун Сон", "Кён Хун", "Хён Чхоль"] },
  "северная корея": { capital: "Пхеньян", stadium: "Стадион имени Ким Ир Сена", coach: "Син Ён Нам", first: ["Кан", "Чан", "Ким", "Чхве", "Пак", "Ри", "Хан", "Чон", "Мун", "Пэк", "Юн", "О"], last: ["Чу Хёк", "Кук Чхоль", "Ю Сон", "Ок Чхоль", "Кван Рён", "Иль Гван", "Кван Сон", "Иль Гван", "Ин Чжу", "Чхун Сон", "Кён Хун", "Хён Чхоль"] }
};

var FOREIGN_NT_FALLBACK_FIRST = ["Марко", "Лукас", "Давид", "Даниэль", "Томас", "Алекс", "Самуэль", "Николас", "Андреас", "Эмиль", "Иван", "Карлос"];

var FOREIGN_NT_FALLBACK_LAST = ["Силва", "Ковач", "Петрович", "Мендеш", "Мюллер", "Новак", "Морено", "Траоре", "Хасан", "Ким", "Диаш", "Хан"];

function stripNationalOpponentCountry(rawOpp: string): { cleanName: string; country: string; isU21: boolean } {
  const s = String(rawOpp || "").trim();
  const isU21 = /\bu21\b|u-21|молод[её]ж/i.test(s);
  const country = s
    .replace(/\bU-?21\b/gi, "")
    .replace(/^(?:молод[её]жная\s+)?(?:сборная\s+)?/i, "")
    .replace(/\s+/g, " ")
    .trim() || s;
  return { cleanName: s, country, isU21 };
}

function slugifyNtId(s: string): string {
  const map: Record<string, string> = { "а": "a", "б": "b", "в": "v", "г": "g", "д": "d", "е": "e", "ё": "e", "ж": "zh", "з": "z", "и": "i", "й": "y", "к": "k", "л": "l", "м": "m", "н": "n", "о": "o", "п": "p", "р": "r", "с": "s", "т": "t", "у": "u", "ф": "f", "х": "h", "ц": "ts", "ч": "ch", "ш": "sh", "щ": "sch", "ъ": "", "ы": "y", "ь": "", "э": "e", "ю": "yu", "я": "ya" };
  return String(s || "").toLowerCase().split("").map((ch) => map[ch] ?? ch).join("").replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "") || "team";
}

function findLinkedNationalMatchByFixture(f: any): { tt: "main" | "u21"; nt: any; m: any } | null {
  if (!f) return null;
  for (const tt of ["main", "u21"] as const) {
    const nt = __srvCtx.ensureNationalTeam(tt);
    const list = nt?.current?.matches || [];
    const found = list.find((m: any) => m && (m.fixtureId === f.id || f.ntMatchId === m.id || f.id === `ntfix_${tt}_${m.id}`));
    if (found) return { tt, nt, m: found };
  }
  return null;
}

function getCurrentRplRound(season = S()) {
  let maxR = 0;
  for (const f of __srvCtx.db.fixtures || []) {
    if (f.season === season && f.comp === "rpl" && (f.status === "done" || f.status === "live")) {
      const r = Number(f.round) || 0;
      if (r > maxR) maxR = r;
    }
  }
  return maxR;
}

function getDefaultTeamReputation(t: any): number {
  const comp = String(t?.comp || "").toLowerCase();
  const b = Number(t?.budget || 0);
  if (comp === "rpl") {
    if (b >= 30e6) return 85;
    if (b >= 14e6) return 79;
    if (b >= 8e6) return 74;
    if (b >= 3.5e6) return 68;
    return 61;
  }
  if (comp === "fnl") return b >= 2e6 ? 55 : 48;
  if (comp === "2la_gold") return 42;
  if (comp === "2la_silver" || comp.startsWith("2lb")) return 34;
  if (comp === "media") return 54;
  if (comp === "media_div2") return 44;
  if (comp === "europe") return b >= 25e6 ? 86 : 76;
  if (comp === "national") return 68;
  if (comp === "national_u21") return 55;
  return 58;
}

function getTeamReputation(t: any): number {
  if (!t) return 60;
  const raw = Number(t.reputation);
  if (Number.isFinite(raw) && raw > 0) {
    return Math.max(1, Math.min(100, Math.round(raw)));
  }
  return getDefaultTeamReputation(t);
}

function syncInternationalBreaksFromSeasonConfig(season = S()) {
  const sb = __srvCtx.ensureSeasonBreakSettings();
  const windows = __srvCtx.getSeasonBreakWindows(season);
  const current = Array.isArray(__srvCtx.db.internationalBreaks) ? __srvCtx.db.internationalBreaks : [];
  const onlyIb = current.filter((b: any) => String(b?.id || "").startsWith("ib_"));
  const out = [...onlyIb];
  if (sb.winterConfig.enabled) {
    out.push({
      id: "winter_break",
      name: windows.winter.name,
      start: windows.winter.start,
      end: windows.winter.end,
      afterRound: windows.winter.afterRound,
      duration: windows.winter.durationDays
    });
  }
  if (sb.summerConfig.enabled) {
    out.push({
      id: "summer_break",
      name: windows.summer.name,
      start: windows.summer.start,
      end: windows.summer.end,
      afterRound: windows.summer.afterRound,
      duration: windows.summer.durationDays
    });
  }
  out.sort((a: any, b: any) => String(a.start || "").localeCompare(String(b.start || "")));
  __srvCtx.db.internationalBreaks = out;
  return windows;
}

function satOfDateStr(dateStr: string): string {
  const d = /* @__PURE__ */ new Date(String(dateStr).slice(0, 10) + "T12:00:00Z");
  const dow = d.getUTCDay();
  if (dow === 5) return addDays(dateStr, 1);
  if (dow === 6) return dateStr;
  if (dow === 0) return addDays(dateStr, -1);
  if (dow === 1) return addDays(dateStr, -2);
  return addDays(dateStr, 6 - dow);
}

function rescheduleSeasonByBreakConfig(season = S()) {
  const s = String(season || S());
  const sb = __srvCtx.ensureSeasonBreakSettings();
  const startYear = parseInt(s.slice(0, 4), 10) || 2026;
  const leagueComps = new Set(["rpl", "fnl", "2la_gold", "2la_silver", "2lb_1", "2lb_2", "2lb_3", "2lb_4", "media", "media_div2"]);
  const seasonFixtures = (__srvCtx.db.fixtures || []).filter((f: any) => f && (!f.season || f.season === s) && !f.tech);
  const rplFx = seasonFixtures.filter((f: any) => f.comp === "rpl");
  if (!rplFx.length) {
    return syncInternationalBreaksFromSeasonConfig(s);
  }
  const ibBreaks = (__srvCtx.db.internationalBreaks || []).filter((b: any) => String(b?.id || "").startsWith("ib_"));
  const isIb = (d: string) => ibBreaks.some((b: any) => d >= b.start && d <= b.end);

  const oldRplSat: Record<number, string> = {};
  const oldRplMaxDate: Record<number, string> = {};
  let maxRplRound = 0;
  let lockedRplRound = 0;
  for (const f of rplFx) {
    const r = Number(f.round || 0);
    if (!r) continue;
    if (r > maxRplRound) maxRplRound = r;
    if (f.status !== "scheduled" && r > lockedRplRound) lockedRplRound = r;
    const d = String(f.gameDate || f.date || "").slice(0, 10);
    if (!d) continue;
    if (!oldRplMaxDate[r] || d > oldRplMaxDate[r]) oldRplMaxDate[r] = d;
    if (!oldRplSat[r]) oldRplSat[r] = satOfDateStr(d);
    const dow = (/* @__PURE__ */ new Date(d + "T12:00:00Z")).getUTCDay();
    if (dow === 6) oldRplSat[r] = d;
  }

  const maxLeagueRound = Math.max(
    maxRplRound || 30,
    ...seasonFixtures.filter((f: any) => leagueComps.has(f.comp)).map((f: any) => Number(f.round || 0)),
    34
  );

  const breaksList: Array<{ type: string; afterRound: number; durationDays: number }> = [];
  if (sb.winterConfig.enabled) {
    breaksList.push({ type: "winter", afterRound: sb.winterConfig.afterRound, durationDays: sb.winterConfig.durationDays });
  }
  if (sb.summerConfig.enabled && sb.summerConfig.afterRound < maxRplRound) {
    breaksList.push({ type: "summer", afterRound: sb.summerConfig.afterRound, durationDays: sb.summerConfig.durationDays });
  }
  breaksList.sort((a, b) => a.afterRound - b.afterRound);

  const newWeekends: Record<number, string> = {};
  for (let r = 1; r <= lockedRplRound; r++) {
    if (oldRplSat[r]) newWeekends[r] = oldRplSat[r];
    else if (r > 1 && newWeekends[r - 1]) newWeekends[r] = addDays(newWeekends[r - 1], 7);
    else newWeekends[r] = `${startYear}-07-25`;
  }

  let curSat = lockedRplRound >= 1
    ? addDays(newWeekends[lockedRplRound], 7)
    : (oldRplSat[1] || `${startYear}-07-25`);

  for (let r = lockedRplRound + 1; r <= maxLeagueRound + 6; r++) {
    const matchingBreaks = breaksList.filter((b) => b.afterRound === r - 1);
    for (const brk of matchingBreaks) {
      const prevMax = (r - 1 <= lockedRplRound && oldRplMaxDate[r - 1])
        ? oldRplMaxDate[r - 1]
        : addDays(newWeekends[r - 1] || addDays(curSat, -7), 1);
      const brkStart = addDays(prevMax, 1);
      const brkEnd = addDays(brkStart, brk.durationDays - 1);
      while (curSat <= brkEnd) {
        curSat = addDays(curSat, 7);
      }
    }
    let guard = 0;
    while ((isIb(curSat) || isIb(addDays(curSat, 1))) && guard < 30) {
      curSat = addDays(curSat, 7);
      guard++;
    }
    newWeekends[r] = curSat;
    curSat = addDays(curSat, 7);
  }

  for (const comp of leagueComps) {
    const compFx = seasonFixtures.filter((f: any) => f.comp === comp);
    if (!compFx.length) continue;
    let compLocked = 0;
    const compOldSat: Record<number, string> = {};
    for (const f of compFx) {
      const r = Number(f.round || 0);
      if (!r) continue;
      if (f.status !== "scheduled" && r > compLocked) compLocked = r;
      const d = String(f.gameDate || f.date || "").slice(0, 10);
      if (!d) continue;
      if (!compOldSat[r]) compOldSat[r] = satOfDateStr(d);
      const dow = (/* @__PURE__ */ new Date(d + "T12:00:00Z")).getUTCDay();
      if (dow === 6) compOldSat[r] = d;
    }
    for (const f of compFx) {
      if (f.status !== "scheduled") continue;
      const r = Number(f.round || 0);
      if (!r || r <= compLocked) continue;
      const oldSat = compOldSat[r];
      const newSat = newWeekends[r];
      if (!oldSat || !newSat || oldSat === newSat) continue;
      const delta = daysBetween(oldSat, newSat);
      if (!delta) continue;
      if (f.date) f.date = addDays(String(f.date).slice(0, 10), delta);
      if (f.gameDate) f.gameDate = addDays(String(f.gameDate).slice(0, 10), delta);
      else if (f.date) f.gameDate = f.date;
    }
  }

  const windows = syncInternationalBreaksFromSeasonConfig(s);

  const cupScheduled = seasonFixtures.filter((f: any) => f.comp === "cup" && f.status === "scheduled");
  for (const f of cupScheduled) {
    const d = String(f.gameDate || f.date || "").slice(0, 10);
    if (!d) continue;
    const insideWinter = sb.winterConfig.enabled && d >= windows.winter.start && d <= windows.winter.end;
    const insideSummer = sb.summerConfig.enabled && sb.summerConfig.afterRound < maxRplRound && d >= windows.summer.start && d <= windows.summer.end;
    if (insideWinter || insideSummer) {
      const endRef = insideWinter ? windows.winter.end : windows.summer.end;
      let target = addDays(endRef, 3);
      let guard = 0;
      while ((isIb(target) || (sb.winterConfig.enabled && target >= windows.winter.start && target <= windows.winter.end)) && guard < 40) {
        target = addDays(target, 7);
        guard++;
      }
      if (f.date) f.date = target;
      if (f.gameDate) f.gameDate = target;
    }
  }

  return windows;
}

function getBreakWindowForDate(dateStr?: string | null) {
  const d = String(dateStr || "").slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return null;
  const brks = Array.isArray(__srvCtx.db?.internationalBreaks) && __srvCtx.db.internationalBreaks.length
    ? __srvCtx.db.internationalBreaks
    : __srvCtx.DEFAULT_INTERNATIONAL_BREAKS;
  for (const b of brks) {
    const bid = String(b?.id || "");
    if (!bid.startsWith("winter_break") && !bid.startsWith("summer_break")) continue;
    if (b.start && b.end && d >= b.start && d <= b.end) {
      return {
        id: bid,
        type: (bid.startsWith("winter_break") ? "winter" : "summer") as "winter" | "summer",
        name: String(b.name || (bid.startsWith("winter_break") ? "Зимняя пауза" : "Летняя пауза")),
        start: String(b.start),
        end: String(b.end),
        afterRound: Number(b.afterRound || 0),
      };
    }
  }
  return null;
}

function tryAutoRegisterPlayer(tid, p, force = false) {
  if (!tid || !p) return false;
  const tm = team(tid);
  const isEurope = tm?.comp === "europe";
  const isNational = !!(tm?.national || tm?.nationalForeign || tm?.comp === "national" || tm?.comp === "national_u21");
  const tw = __srvCtx.getTransferWindowState();
  if (!tw.canEdit && !force && !isEurope && !isNational) return false;
  const squadMax = (isEurope || isNational) ? 80 : Math.min(28, __srvCtx.db.settings.squadMax || 28);
  const cur = squadOf(tid);
  if (cur.some((x) => x.id === p.id)) return true;
  if (cur.length >= squadMax) return false;
  if ((tm?.comp === "rpl" || tm?.comp === "fnl") && __srvCtx.isLegionnaire(p)) {
    const limit = __srvCtx.getRplLegionLimit(S());
    if (cur.filter(__srvCtx.isLegionnaire).length >= limit.inSquad) return false;
  }
  __srvCtx.db.squads[tid] = [...cur.map((x) => x.id), p.id];
  return true;
}

function removePlayerFromClubUsage(tid, pid) {
  if (!tid || !pid) return;
  if (Array.isArray(__srvCtx.db.squads[tid])) {
    __srvCtx.db.squads[tid] = __srvCtx.db.squads[tid].filter((id) => id !== pid);
  }
  const tac = __srvCtx.db.tactics?.[tid];
  if (tac) {
    if (Array.isArray(tac.starters)) tac.starters = tac.starters.filter((id) => id !== pid);
    if (Array.isArray(tac.bench)) tac.bench = tac.bench.filter((id) => id !== pid);
    if (Array.isArray(tac.slots)) tac.slots = tac.slots.filter((s) => s?.pid !== pid);
    if (tac.roles && typeof tac.roles === "object") {
      for (const rk of Object.keys(tac.roles)) {
        if (tac.roles[rk] === pid) delete tac.roles[rk];
      }
    }
  }
  for (const f of __srvCtx.db.fixtures || []) {
    if (f.status !== "scheduled") continue;
    for (const side of ["home", "away"] as const) {
      if (f[side] !== tid) continue;
      const k = __srvCtx.lineupKey(f, tid, side);
      const L = __srvCtx.db.lineups?.[k];
      if (L) {
        if (Array.isArray(L.starters)) L.starters = L.starters.filter((id) => id !== pid);
        if (Array.isArray(L.bench)) L.bench = L.bench.filter((id) => id !== pid);
        if (Array.isArray(L.slots)) L.slots = L.slots.filter((s) => s?.pid !== pid);
        if (L.roles && typeof L.roles === "object") {
          for (const rk of Object.keys(L.roles)) {
            if (L.roles[rk] === pid) delete L.roles[rk];
          }
        }
      }
    }
  }
}

function familyTierRank(tm) {
  if (!tm) return 999;
  const compOrder = { rpl: 0, fnl: 1, "2la_gold": 2, "2la_silver": 3, "2lb_1": 4, "2lb_2": 4, "2lb_3": 4, "2lb_4": 4, media: 5, media_div2: 6 };
  const cRank = compOrder[tm.comp] ?? 8;
  const nm = String(tm.name || "").trim();
  const isRes = !!tm.parentTeamId || __srvCtx.isReserveOrYouthName(nm);
  const subRank = !isRes ? 0 : /(?:-2| 2)(?:\s|$)/i.test(nm) ? 1 : /(?:-3| 3)(?:\s|$)/i.test(nm) ? 2 : 3;
  return (isRes ? 20 : 0) + subRank * 10 + cRank;
}

const _clubFamilyMemo = new Map<string, { at: number; ids: string[] }>();

let _clubFamilyMemoLen = -1;

function clubFamilyOf(tid) {
  const teamsArr = __srvCtx.db.teams || [];
  const now = Date.now();
  if (_clubFamilyMemoLen !== teamsArr.length) {
    _clubFamilyMemo.clear();
    _clubFamilyMemoLen = teamsArr.length;
  }
  const cached = _clubFamilyMemo.get(tid);
  if (cached && now - cached.at < 3000) return cached.ids;
  const t = team(tid);
  if (!t) return [tid];
  const visited = /* @__PURE__ */ new Set([tid]);
  const queue = [tid];
  while (queue.length) {
    const curId = queue.shift();
    const cur = team(curId);
    if (!cur) continue;
    const nameKeys = new Set(__srvCtx.familyNamesOf(cur.name).map((n) => n.trim().toLowerCase()));
    for (const x of teamsArr) {
      if (visited.has(x.id)) continue;
      const xKey = String(x.name || "").trim().toLowerCase();
      const byName = nameKeys.has(xKey);
      const byParent = (x.parentTeamId && x.parentTeamId === cur.id) || (cur.parentTeamId && cur.parentTeamId === x.id) || (cur.parentTeamId && x.parentTeamId && cur.parentTeamId === x.parentTeamId);
      if (byName || byParent) {
        visited.add(x.id);
        queue.push(x.id);
      }
    }
  }
  const ids = [...visited].sort((a, b) => {
    const ta = team(a), tb = team(b);
    const diff = familyTierRank(ta) - familyTierRank(tb);
    if (diff !== 0) return diff;
    return RU_COLLATOR.compare(String(ta?.name || ""), String(tb?.name || ""));
  });
  for (const id of ids) _clubFamilyMemo.set(id, { at: now, ids });
  return ids;
}

var sisterIdsOf = (tid) => clubFamilyOf(tid).filter((id) => id !== tid);

function loanBusyWith(pid, date, tid) {
  const sis = sisterIdsOf(tid);
  if (!sis.length) return null;
  for (const g of __srvCtx.db.fixtures) {
    if (g.date !== date) continue;
    for (const side of ["home", "away"] as const) {
      const gt = g[side];
      if (!sis.includes(gt)) continue;
      const L = __srvCtx.db.lineups[__srvCtx.lineupKey(g, gt, side)];
      if (L && ((L.starters || []).includes(pid) || (L.bench || []).includes(pid))) return tn(gt);
    }
  }
  return null;
}

function loanPoolFor(_tid, _f) {
  return [];
}

function loanFromName(_tid, _pid) {
  return null;
}

function normDiscComp(comp: any): string | null {
  const s = String(comp || "").trim();
  if (!s || s === "all" || s === "*") return null;
  if (s === "playoff_rpl_fnl") return "playoff";
  return s;
}

function discCompTitle(comp: string | null): string {
  if (!comp || comp === "all") return "\u0432\u0441\u0435 \u0442\u0443\u0440\u043D\u0438\u0440\u044B";
  return compOf(comp)?.name || comp;
}

function cleanBanByComp(raw: any): Record<string, { left: number; reason: string; label: string }> {
  const out: Record<string, { left: number; reason: string; label: string }> = {};
  if (!raw || typeof raw !== "object") return out;
  for (const [k, v] of Object.entries(raw)) {
    const c = normDiscComp(k);
    const left = Math.max(0, Math.round(Number((v as any)?.left ?? (v as any)?.banLeft ?? v) || 0));
    if (!c || left <= 0) continue;
    out[c] = {
      left,
      reason: String((v as any)?.reason || "").trim(),
      label: String((v as any)?.label || "").trim() || `${left} ${ruPlural(left, "\u043C\u0430\u0442\u0447", "\u043C\u0430\u0442\u0447\u0430", "\u043C\u0430\u0442\u0447\u0435\u0439")}`
    };
  }
  return out;
}

function cleanYcByComp(raw: any): Record<string, number> {
  const out: Record<string, number> = {};
  if (!raw || typeof raw !== "object") return out;
  for (const [k, v] of Object.entries(raw)) {
    const c = normDiscComp(k);
    const n = Math.max(0, Math.round(Number(v) || 0));
    if (!c || n <= 0) continue;
    out[c] = n;
  }
  return out;
}

function migrateDisciplineByComp() {
  if (!__srvCtx.db || !Array.isArray(__srvCtx.db.players)) return;
  if (!__srvCtx.db.settings) __srvCtx.db.settings = {};
  if (__srvCtx.db.settings.discByCompV1) return;
  const doneOfficial = seasonFx().filter((f) => f.status === "done" && f.comp !== FRIENDLY_COMP && f.comp !== "national" && f.comp !== "national_u21" && !f.tech).sort((a, b) => String(a.date || "").localeCompare(String(b.date || "")));
  const ycMap = new Map<string, Record<string, number>>();
  const lastRedComp = new Map<string, string>();
  const staffEvents: Array<{ tid: string; name: string; comp: string; type: string; ban_matches?: number; text?: string }> = [];
  for (const f of doneOfficial) {
    const c = normDiscComp(f.comp);
    if (!c) continue;
    const m = getMatch(f.id);
    if (m && Array.isArray(m.events)) {
      for (const e of m.events) {
        if (e.person && (e.type === "yellow" || e.type === "red")) {
          const tid = f[e.team];
          if (tid) staffEvents.push({ tid, name: e.person, comp: c, type: e.type, ban_matches: e.ban_matches, text: e.text });
          continue;
        }
        const pid = e.pids?.[0];
        if (!pid) continue;
        if (e.type === "yellow") {
          const rec = ycMap.get(pid) || {};
          rec[c] = (rec[c] || 0) + 1;
          ycMap.set(pid, rec);
        } else if (e.type === "red") {
          lastRedComp.set(pid, c);
        }
      }
    } else if (f.st?.players) {
      for (const [pid, st] of Object.entries(f.st.players as Record<string, any>)) {
        if ((st?.yc || 0) > 0) {
          const rec = ycMap.get(pid) || {};
          rec[c] = (rec[c] || 0) + Number(st.yc || 0);
          ycMap.set(pid, rec);
        }
        if ((st?.rc || 0) > 0) {
          lastRedComp.set(pid, c);
        }
      }
    }
  }
  const refDate = getCurrentGameDate();
  for (const p of __srvCtx.db.players) {
    const rec = ycMap.get(p.id);
    if (rec && Object.keys(rec).length) {
      p.ycByComp = cleanYcByComp({ ...(p.ycByComp || {}), ...rec });
    } else if ((p.seasonYC || 0) > 0 && !p.ycByComp) {
      const tc = normDiscComp(team(p.teamId)?.comp) || "rpl";
      p.ycByComp = { [tc]: p.seasonYC };
    } else {
      p.ycByComp = cleanYcByComp(p.ycByComp);
    }
    p.seasonYC = 0;
    p.banByComp = cleanBanByComp(p.banByComp);
    if ((p.banLeft || 0) > 0) {
      const reason = String(p.banReason || "");
      const isExplicitAll = /\u043A\u0434\u043A|\u0432\u0441\u0435 \u0442\u0443\u0440\u043D\u0438\u0440/i.test(reason);
      if (!isExplicitAll) {
        const bc = lastRedComp.get(p.id) || normDiscComp(team(p.teamId)?.comp) || "rpl";
        const cur = p.banByComp[bc] || { left: 0, reason: "", label: "" };
        cur.left = Math.max(cur.left || 0, p.banLeft);
        if (!cur.reason) cur.reason = reason || "\u0434\u0438\u0441\u043A\u0432\u0430\u043B\u0438\u0444\u0438\u043A\u0430\u0446\u0438\u044F";
        if (!cur.label) cur.label = p.banLabel || `${cur.left} ${ruPlural(cur.left, "\u043C\u0430\u0442\u0447", "\u043C\u0430\u0442\u0447\u0430", "\u043C\u0430\u0442\u0447\u0435\u0439")}`;
        p.banByComp[bc] = cur;
        p.banLeft = 0;
        if (!(p.banUntil && p.banUntil >= refDate)) {
          p.banReason = "";
          p.banLabel = "";
        }
      }
    }
  }
  if (__srvCtx.db.staffDiscipline && typeof __srvCtx.db.staffDiscipline === "object") {
    for (const d of Object.values(__srvCtx.db.staffDiscipline) as any[]) {
      if (!d || typeof d !== "object") continue;
      if (!d.byComp || typeof d.byComp !== "object") d.byComp = {};
      const matching = staffEvents.filter((se) => se.tid === d.tid && norm(se.name) === norm(d.name));
      for (const se of matching) {
        const entry = d.byComp[se.comp] ||= { yc: 0, banLeft: 0, reason: "" };
        if (se.type === "yellow") entry.yc = (entry.yc || 0) + 1;
      }
      if ((d.banLeft || 0) > 0) {
        const lastSe = matching.filter((se) => se.type === "red").pop() || matching.pop();
        const sc = lastSe?.comp || normDiscComp(team(d.tid)?.comp) || "rpl";
        const entry = d.byComp[sc] ||= { yc: 0, banLeft: 0, reason: "" };
        entry.banLeft = Math.max(entry.banLeft || 0, d.banLeft);
        if (!entry.reason && d.reason) entry.reason = d.reason;
        d.banLeft = 0;
        d.reason = "";
      }
      d.yc = 0;
    }
  }
  __srvCtx.db.settings.discByCompV1 = true;
}

function isAvail(p, date, comp: any = null, forTid: any = null) {
  if (!p) return false;
  const c = normDiscComp(comp);
  const isTrn = __srvCtx.isTournamentCompId(c);
  if (isTrn) {
    // Зимние/летние турниры полностью изолированы: внешние и глобальные дисквалификации (РПЛ, Кубок, бан по дате, «все турниры») не действуют.
    if ((p.banByComp?.[c!]?.left || 0) > 0) return false;
  } else {
    if ((p.banLeft || 0) > 0) return false;
    if (c) {
      if ((p.banByComp?.[c]?.left || 0) > 0) return false;
    } else if (
      p.banByComp &&
      Object.entries(p.banByComp).some(([k, b]: [string, any]) => !__srvCtx.isTournamentCompId(k) && (b?.left || 0) > 0)
    ) {
      return false;
    }
    if (p.banUntil && (!date || p.banUntil >= date)) return false;
  }
  if (p.out && (!date || p.out.until >= date)) return false;
  // вызван в сборную: недоступен клубу (кроме матчей самой сборной, где forTid — её tid)
  const forNt = ntTypeOfTid(forTid);
  if (date && ntCalledUpTypeOn(p.id, date)) {
    if (!forNt) return false;
    if (!ntActiveIds(forNt).includes(p.id) && ntCalledUpTypeOn(p.id, date) !== forNt) return false;
  }
  return true;
}

var ruPlural = (n, a, b, c) => {
  const m = Math.abs(n) % 100, d = m % 10;
  return m > 10 && m < 20 ? c : d === 1 ? a : d >= 2 && d <= 4 ? b : c;
};

var ruDateStr = (d) => {
  const [y, m, dd] = String(d || "").split("-");
  return y && m && dd ? `${dd}.${m}.${y}` : String(d || "");
};

function getCurrentGameDate(season = S()): string {
  const s = String(season || S() || "").trim();
  const fx = (__srvCtx.db?.fixtures || []).filter((f) => (!s || (f.season || S()) === s) && !f.tech);
  const doneDates: string[] = [];
  const pendingDates: string[] = [];
  for (const f of fx) {
    const raw = String(f.gameDate || f.date || "").slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) continue;
    if (f.status === "done" || f.status === "live") doneDates.push(raw);
    else pendingDates.push(raw);
  }
  if (doneDates.length) {
    doneDates.sort();
    return doneDates[doneDates.length - 1];
  }
  if (pendingDates.length) {
    pendingDates.sort();
    return pendingDates[0];
  }
  const sm = s.match(/^(\d{4})/);
  if (sm) return `${sm[1]}-07-18`;
  return todayMsk();
}

function daysLabel(d) {
  d = Math.max(1, Math.round(d));
  if (d >= 45) {
    const n = Math.round(d / 30);
    return `${n} ${ruPlural(n, "\u043C\u0435\u0441\u044F\u0446", "\u043C\u0435\u0441\u044F\u0446\u0430", "\u043C\u0435\u0441\u044F\u0446\u0435\u0432")}`;
  }
  if (d >= 14) {
    const n = Math.round(d / 7);
    return `${n} ${ruPlural(n, "\u043D\u0435\u0434\u0435\u043B\u044F", "\u043D\u0435\u0434\u0435\u043B\u0438", "\u043D\u0435\u0434\u0435\u043B\u044C")}`;
  }
  return `${d} ${ruPlural(d, "\u0434\u0435\u043D\u044C", "\u0434\u043D\u044F", "\u0434\u043D\u0435\u0439")}`;
}

function banText(p, date = null, comp: any = null) {
  if (!p) return "";
  const parts: string[] = [];
  const c = normDiscComp(comp);
  const isTrn = __srvCtx.isTournamentCompId(c);
  if (isTrn) {
    const cb = p.banByComp?.[c!];
    if ((cb?.left || 0) > 0) {
      parts.push(`${cb.left} ${ruPlural(cb.left, "\u043C\u0430\u0442\u0447", "\u043C\u0430\u0442\u0447\u0430", "\u043C\u0430\u0442\u0447\u0435\u0439")} (${discCompTitle(c)})${cb.reason ? ` \u2014 ${cb.reason}` : ""}`);
    }
    return parts.join(" + ");
  }
  if (c) {
    const cb = p.banByComp?.[c];
    if ((cb?.left || 0) > 0) {
      parts.push(`${cb.left} ${ruPlural(cb.left, "\u043C\u0430\u0442\u0447", "\u043C\u0430\u0442\u0447\u0430", "\u043C\u0430\u0442\u0447\u0435\u0439")} (${discCompTitle(c)})${cb.reason ? ` \u2014 ${cb.reason}` : ""}`);
    }
  } else if (p.banByComp && typeof p.banByComp === "object") {
    for (const [k, raw] of Object.entries(p.banByComp)) {
      const b = raw as any;
      if ((b?.left || 0) > 0) {
        parts.push(`${discCompTitle(k)}: ${b.left} ${ruPlural(b.left, "\u043C\u0430\u0442\u0447", "\u043C\u0430\u0442\u0447\u0430", "\u043C\u0430\u0442\u0447\u0435\u0439")}${b.reason ? ` (${b.reason})` : ""}`);
      }
    }
  }
  if ((p.banLeft || 0) > 0) {
    parts.push(`${p.banLeft} ${ruPlural(p.banLeft, "\u043C\u0430\u0442\u0447", "\u043C\u0430\u0442\u0447\u0430", "\u043C\u0430\u0442\u0447\u0435\u0439")} (\u0432\u0441\u0435 \u0442\u0443\u0440\u043D\u0438\u0440\u044B)${p.banReason ? ` \u2014 ${p.banReason}` : ""}`);
  }
  if (p.banUntil && (!date || p.banUntil >= date)) {
    parts.push(`\u0434\u043E ${ruDateStr(p.banUntil)}${p.banLabel ? ` (${p.banLabel})` : ""}, \u0432\u0441\u0435 \u0442\u0443\u0440\u043D\u0438\u0440\u044B${p.banReason ? ` \u2014 ${p.banReason}` : ""}`);
  }
  return parts.join(" + ");
}

function outText(p, date = null) {
  if (!p || !p.out || !p.out.until) return "";
  if (date && p.out.until < date) return "";
  const lbl = p.out.label || (p.out.days ? daysLabel(p.out.days) : "");
  return `${lbl ? lbl + " " : ""}(\u0434\u043E ${ruDateStr(p.out.until)})`.trim();
}

function unavailText(p, date = null, comp: any = null, forTid: any = null) {
  const out = [];
  const forNt = ntTypeOfTid(forTid);
  const ntT = date ? ntCalledUpTypeOn(p?.id, date) : null;
  if (ntT && (!forNt || (!ntActiveIds(forNt).includes(p?.id) && ntT !== forNt))) {
    out.push(ntT === "u21" ? "вызван в молодёжную сборную России U21" : "вызван в сборную России");
  }
  const b = banText(p, date, comp);
  if (b) out.push(`\u0434\u0438\u0441\u043A\u0432\u0430\u043B\u0438\u0444\u0438\u043A\u0430\u0446\u0438\u044F: ${b}`);
  const o = outText(p, date);
  if (o) out.push(`\u0442\u0440\u0430\u0432\u043C\u0430: ${o}`);
  return out.join("; ");
}

function discKey(tid, name) {
  return `${tid}|${norm(name)}`;
}

function getDisc(tid, name) {
  if (!__srvCtx.db.staffDiscipline || typeof __srvCtx.db.staffDiscipline !== "object") __srvCtx.db.staffDiscipline = {};
  const k = discKey(tid, name);
  if (!__srvCtx.db.staffDiscipline[k]) __srvCtx.db.staffDiscipline[k] = { tid, name, yc: 0, banLeft: 0, reason: "", byComp: {} };
  if (!__srvCtx.db.staffDiscipline[k].byComp || typeof __srvCtx.db.staffDiscipline[k].byComp !== "object") __srvCtx.db.staffDiscipline[k].byComp = {};
  return __srvCtx.db.staffDiscipline[k];
}

function bannedStaffText(tid, comp: any = null) {
  const out = [];
  const c = normDiscComp(comp);
  const isTrn = __srvCtx.isTournamentCompId(c);
  for (const d of Object.values(__srvCtx.db.staffDiscipline || {}) as any[]) {
    if (d.tid !== tid) continue;
    if (c) {
      const cb = d.byComp?.[c];
      if ((cb?.banLeft || 0) > 0) {
        out.push(`${d.name} \u2014 \u0434\u0438\u0441\u043A\u0432\u0430\u043B\u0438\u0444\u0438\u0446\u0438\u0440\u043E\u0432\u0430\u043D \u0435\u0449\u0451 \u043D\u0430 ${cb.banLeft} ${ruPlural(cb.banLeft, "\u043C\u0430\u0442\u0447", "\u043C\u0430\u0442\u0447\u0430", "\u043C\u0430\u0442\u0447\u0435\u0439")} (${discCompTitle(c)})${cb.reason ? ` (${cb.reason})` : ""}, \u043D\u0430 \u0441\u043A\u0430\u043C\u0435\u0439\u043A\u0435 \u0438 \u0432 \u0442\u0435\u0445\u043D\u0438\u0447\u0435\u0441\u043A\u043E\u0439 \u0437\u043E\u043D\u0435 \u043E\u0442\u0441\u0443\u0442\u0441\u0442\u0432\u0443\u0435\u0442`);
      }
    }
    if (!isTrn && (d.banLeft || 0) > 0) {
      out.push(`${d.name} \u2014 \u0434\u0438\u0441\u043A\u0432\u0430\u043B\u0438\u0444\u0438\u0446\u0438\u0440\u043E\u0432\u0430\u043D \u0435\u0449\u0451 \u043D\u0430 ${d.banLeft} ${ruPlural(d.banLeft, "\u043C\u0430\u0442\u0447", "\u043C\u0430\u0442\u0447\u0430", "\u043C\u0430\u0442\u0447\u0435\u0439")}${d.reason ? ` (${d.reason})` : ""}, \u043D\u0430 \u0441\u043A\u0430\u043C\u0435\u0439\u043A\u0435 \u0438 \u0432 \u0442\u0435\u0445\u043D\u0438\u0447\u0435\u0441\u043A\u043E\u0439 \u0437\u043E\u043D\u0435 \u043E\u0442\u0441\u0443\u0442\u0441\u0442\u0432\u0443\u0435\u0442`);
    }
  }
  return out;
}

const RU_COLLATOR = new Intl.Collator("ru");

const MSK_DATE_FMT = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Moscow", year: "numeric", month: "2-digit", day: "2-digit" });

let _todayMskMemo = { at: 0, val: "" };

function todayMsk() {
  const now = Date.now();
  if (_todayMskMemo.val && now - _todayMskMemo.at < 5000) return _todayMskMemo.val;
  let val = "";
  try {
    val = MSK_DATE_FMT.format(new Date(now));
  } catch {
    val = new Date(now).toISOString().slice(0, 10);
  }
  _todayMskMemo = { at: now, val };
  return val;
}

function ageOn(born, date) {
  const m = String(born || "").match(/^(\d{4})(?:-(\d{2})-(\d{2}))?/);
  if (!m) return null;
  const on = String(date || todayMsk()).slice(0, 10);
  let a = +on.slice(0, 4) - +m[1];
  if (m[2] && m[3] && on.slice(5, 10) < `${m[2]}-${m[3]}`) a--;
  return a;
}

function ageOfPlayer(p, date) {
  const a = ageOn(p?.born, date);
  return a !== null ? a : p?.age != null ? Number(p.age) : null;
}

function isBirthdayToday(p) {
  const m = String(p?.born || "").match(/^\d{4}-(\d{2}-\d{2})/);
  return !!m && m[1] === todayMsk().slice(5, 10);
}

function syncPlayerAges() {
  let n = 0;
  for (const p of __srvCtx.db?.players || []) {
    const a = ageOn(p.born);
    if (a !== null && a >= 14 && a <= 55 && p.age !== a) {
      p.age = a;
      n++;
    }
  }
  return n;
}

function age(p, date) {
  return ageOn(p.born, date);
}

function roundLabel(f) {
  if (f.comp === "cup" && (f.cupPath === "rpl_playoff" || String(f.cupStage || "").startsWith("rpl_playoff"))) {
    const legNum = Number(f.leg || f.playoffLeg || (f.round === 202 || f.round === 212 || f.round === 222 || /ответн/i.test(String(f.label || "")) ? 2 : 1));
    if (f.cupStage === "rpl_playoff_r16") {
      return legNum === 2 ? "Путь РПЛ · 1/8 финала (Ответные матчи)" : "Путь РПЛ · 1/8 финала (1-е матчи)";
    }
    if (f.cupStage === "rpl_playoff_qf") {
      return legNum === 2 ? "Путь РПЛ · 1/4 финала (Ответные матчи)" : "Путь РПЛ · 1/4 финала (1-е матчи)";
    }
    if (f.cupStage === "rpl_playoff_sf") {
      return legNum === 2 ? "Финал Пути РПЛ (Ответный матч)" : "Финал Пути РПЛ (1-й матч)";
    }
  }
  if (f.label) return f.label;
  if (f.comp === "supercup") return "\u041C\u0430\u0442\u0447 \u0437\u0430 \u0421\u0443\u043F\u0435\u0440\u043A\u0443\u0431\u043E\u043A \u0420\u043E\u0441\u0441\u0438\u0438";
  if (f.comp === "cup") {
    if (f.cupPath === "superfinal" || f.cupStage === "superfinal") {
      return "\u0421\u0443\u043F\u0435\u0440\u0444\u0438\u043D\u0430\u043B FONBET \u041A\u0443\u0431\u043A\u0430 \u0420\u043E\u0441\u0441\u0438\u0438";
    }
    if (f.cupPath === "rpl_group") {
      return f.round != null ? `\u041F\u0443\u0442\u044C \u0420\u041F\u041B \xB7 ${f.round}-\u0439 \u0442\u0443\u0440` : (f.stage || "\u041F\u0443\u0442\u044C \u0420\u041F\u041B \xB7 \u0413\u0440\u0443\u043F\u043F\u043E\u0432\u043E\u0439 \u044D\u0442\u0430\u043F");
    }
    if (f.cupPath === "regions_qual") {
      const qr = f.qualRound || f.round;
      return qr != null ? `\u041F\u0443\u0442\u044C \u0440\u0435\u0433\u0438\u043E\u043D\u043E\u0432 \xB7 ${qr}-\u0439 \u043E\u0442\u0431\u043E\u0440\u043E\u0447\u043D\u044B\u0439 \u0440\u0430\u0443\u043D\u0434` : (f.stage || "\u041F\u0443\u0442\u044C \u0440\u0435\u0433\u0438\u043E\u043D\u043E\u0432");
    }
    if (f.cupPath === "rpl_playoff") {
      if (f.cupStage === "rpl_playoff_qf") return "Путь РПЛ · 1/4 финала";
      if (f.cupStage === "rpl_playoff_sf") return "Финал Пути РПЛ";
      return "Путь РПЛ · 1/8 финала";
    }
    if (f.cupPath === "regions_playoff") {
      if (f.cupStage === "regions_r16_p2") return "Путь регионов · 1/8 финала (Этап 2)";
      if (f.cupStage === "regions_qf") return "Путь регионов · 1/4 финала";
      if (f.cupStage === "regions_sf") return "Путь регионов · 1/2 финала";
      if (f.cupStage === "regions_final") return "Финал Пути регионов";
      return "Путь регионов · 1/8 финала";
    }
    if (f.stage) return String(f.stage);
    if (f.round != null) {
      const n = seasonFx().filter((x) => x.comp === "cup" && x.round === f.round).length;
      return { 16: "1/16 \u0444\u0438\u043D\u0430\u043B\u0430", 8: "1/8 \u0444\u0438\u043D\u0430\u043B\u0430", 4: "1/4 \u0444\u0438\u043D\u0430\u043B\u0430", 2: "\u041F\u043E\u043B\u0443\u0444\u0438\u043D\u0430\u043B", 1: "\u0424\u0438\u043D\u0430\u043B" }[n] || `\u0420\u0430\u0443\u043D\u0434 ${f.round}`;
    }
    return "\u041A\u0443\u0431\u043E\u043A \u0420\u043E\u0441\u0441\u0438\u0438";
  }
  if (f.round != null) return `${f.round}-\u0439 \u0442\u0443\u0440`;
  if (f.stage) return String(f.stage);
  return compName(f) || "\u041C\u0430\u0442\u0447";
}

var compName = (f) => compOf(f.comp)?.name || f.comp;

var winnerOf = (f) => {
  if (!f) return null;
  if (f.tech?.winner === "home") return f.home;
  if (f.tech?.winner === "away") return f.away;
  if (f.tech?.both) return null;
  return f.hg > f.ag ? f.home : f.hg < f.ag ? f.away : f.pen ? f.pen.winner === "home" ? f.home : f.away : null;
};

function formatFeeDisplay(feeAmt) {
  const num = Number(feeAmt);
  if (!Number.isFinite(num) || num <= 0) return "€0";
  if (num < 1) {
    const k = Math.round(num * 1000);
    if (k > 0 && Math.abs(num * 1000 - k) < 0.01 && num < 0.1) {
      return `€${k}K`;
    }
    const rounded = parseFloat(num.toFixed(3));
    return `€${Number.isInteger(rounded * 10) ? rounded.toFixed(1) : rounded}M`;
  }
  const rounded = parseFloat(num.toFixed(3));
  return `€${Number.isInteger(rounded) ? rounded.toFixed(1) : rounded}M`;
}

function sanitizeFeePair(rawFee, fallback = "€1.0M") {
  const hasInput = rawFee !== void 0 && rawFee !== null && String(rawFee).trim() !== "";
  const src = hasInput ? rawFee : fallback;
  const feeAmount = __srvCtx.parseFeeAmount(src);
  return { feeStr: formatFeeDisplay(feeAmount), feeAmount };
}

var INITIAL_RPL_BUDGETS = {
  "\u0417\u0435\u043D\u0438\u0442": 45e6,
  "\u0421\u043F\u0430\u0440\u0442\u0430\u043A": 3e7,
  "\u0414\u0438\u043D\u0430\u043C\u043E \u041C\u043E\u0441\u043A\u0432\u0430": 18e6,
  "\u041A\u0440\u0430\u0441\u043D\u043E\u0434\u0430\u0440": 15e6,
  "\u0426\u0421\u041A\u0410": 105e5,
  "\u0420\u0443\u0431\u0438\u043D": 5e6,
  "\u041B\u043E\u043A\u043E\u043C\u043E\u0442\u0438\u0432": 39e5,
  "\u0411\u0430\u043B\u0442\u0438\u043A\u0430": 36e5,
  "\u0420\u043E\u0434\u0438\u043D\u0430": 3e6,
  "\u0410\u0445\u043C\u0430\u0442": 3e6,
  "\u0420\u043E\u0441\u0442\u043E\u0432": 3e6,
  "\u0410\u043A\u0440\u043E\u043D": 25e5,
  "\u041A\u0440\u044B\u043B\u044C\u044F \u0421\u043E\u0432\u0435\u0442\u043E\u0432": 2e6,
  "\u041E\u0440\u0435\u043D\u0431\u0443\u0440\u0433": 2e6,
  "\u0414\u0438\u043D\u0430\u043C\u043E \u041C\u0430\u0445\u0430\u0447\u043A\u0430\u043B\u0430": 17e5,
  "\u0424\u0430\u043A\u0435\u043B": 12e5
};

var RPL_PRIZE_SCALE = [
  { place: 1, prize: 13e6, label: "1 \u043C\u0435\u0441\u0442\u043E \u2014 \u0427\u0435\u043C\u043F\u0438\u043E\u043D \u0420\u041F\u041B" },
  { place: 2, prize: 118e5, label: "2 \u043C\u0435\u0441\u0442\u043E \u2014 \u0421\u0435\u0440\u0435\u0431\u0440\u044F\u043D\u044B\u0439 \u043F\u0440\u0438\u0437\u0451\u0440" },
  { place: 3, prize: 1e7, label: "3 \u043C\u0435\u0441\u0442\u043E \u2014 \u0411\u0440\u043E\u043D\u0437\u043E\u0432\u044B\u0439 \u043F\u0440\u0438\u0437\u0451\u0440" },
  { place: 4, prize: 9e6, label: "4 \u043C\u0435\u0441\u0442\u043E" },
  { place: 5, prize: 8e6, label: "5 \u043C\u0435\u0441\u0442\u043E" },
  { place: 6, prize: 7e6, label: "6 \u043C\u0435\u0441\u0442\u043E" },
  { place: 7, prize: 62e5, label: "7 \u043C\u0435\u0441\u0442\u043E" },
  { place: 8, prize: 55e5, label: "8 \u043C\u0435\u0441\u0442\u043E" },
  { place: 9, prize: 49e5, label: "9 \u043C\u0435\u0441\u0442\u043E" },
  { place: 10, prize: 44e5, label: "10 \u043C\u0435\u0441\u0442\u043E" },
  { place: 11, prize: 41e5, label: "11 \u043C\u0435\u0441\u0442\u043E" },
  { place: 12, prize: 39e5, label: "12 \u043C\u0435\u0441\u0442\u043E" },
  { place: 13, prize: 37e5, label: "13 \u043C\u0435\u0441\u0442\u043E (\u0421\u0442\u044B\u043A\u0438)" },
  { place: 14, prize: 36e5, label: "14 \u043C\u0435\u0441\u0442\u043E (\u0421\u0442\u044B\u043A\u0438)" },
  { place: 15, prize: 35e5, label: "15 \u043C\u0435\u0441\u0442\u043E (\u0412\u044B\u043B\u0435\u0442)" },
  { place: 16, prize: 34e5, label: "16 \u043C\u0435\u0441\u0442\u043E (\u0412\u044B\u043B\u0435\u0442)" }
];

var FNL_PRIZE_SCALE = [
  { place: 1, prize: 25e5, label: "1 \u043C\u0435\u0441\u0442\u043E \u2014 \u0427\u0435\u043C\u043F\u0438\u043E\u043D \u0424\u041D\u041B (\u0412 \u0420\u041F\u041B)" },
  { place: 2, prize: 21e5, label: "2 \u043C\u0435\u0441\u0442\u043E \u2014 \u0421\u0435\u0440\u0435\u0431\u0440\u044F\u043D\u044B\u0439 \u043F\u0440\u0438\u0437\u0451\u0440 (\u0412 \u0420\u041F\u041B)" },
  { place: 3, prize: 18e5, label: "3 \u043C\u0435\u0441\u0442\u043E (\u0421\u0442\u044B\u043A\u0438 \u0432 \u0420\u041F\u041B)" },
  { place: 4, prize: 16e5, label: "4 \u043C\u0435\u0441\u0442\u043E (\u0421\u0442\u044B\u043A\u0438 \u0432 \u0420\u041F\u041B)" },
  { place: 5, prize: 14e5, label: "5 \u043C\u0435\u0441\u0442\u043E" },
  { place: 6, prize: 125e4, label: "6 \u043C\u0435\u0441\u0442\u043E" },
  { place: 7, prize: 115e4, label: "7 \u043C\u0435\u0441\u0442\u043E" },
  { place: 8, prize: 105e4, label: "8 \u043C\u0435\u0441\u0442\u043E" },
  { place: 9, prize: 95e4, label: "9 \u043C\u0435\u0441\u0442\u043E" },
  { place: 10, prize: 9e5, label: "10 \u043C\u0435\u0441\u0442\u043E" },
  { place: 11, prize: 85e4, label: "11 \u043C\u0435\u0441\u0442\u043E" },
  { place: 12, prize: 8e5, label: "12 \u043C\u0435\u0441\u0442\u043E" },
  { place: 13, prize: 75e4, label: "13 \u043C\u0435\u0441\u0442\u043E" },
  { place: 14, prize: 7e5, label: "14 \u043C\u0435\u0441\u0442\u043E" },
  { place: 15, prize: 65e4, label: "15 \u043C\u0435\u0441\u0442\u043E" },
  { place: 16, prize: 6e5, label: "16 \u043C\u0435\u0441\u0442\u043E (\u0412\u044B\u043B\u0435\u0442)" },
  { place: 17, prize: 55e4, label: "17 \u043C\u0435\u0441\u0442\u043E (\u0412\u044B\u043B\u0435\u0442)" },
  { place: 18, prize: 5e5, label: "18 \u043C\u0435\u0441\u0442\u043E (\u0412\u044B\u043B\u0435\u0442)" }
];

var CUP_PRIZE_SCALE = {
  groupParticipation: 3e5,
  // 300 тысяч за участие в групповом этапе
  groupWin: 1e5,
  // 100 тысяч за победу в группе
  r16Participation: 11e4,
  // 110 тысяч за участие в 1/8 финала
  r16Win: 125e3,
  // 125 тысяч за победу в 1/8 финала
  qfParticipation: 11e4,
  // 110 тысяч за участие в 1/4 финала
  qfWin: 25e4,
  // 250 тысяч за победу в 1/4 финала
  sfParticipation: 11e4,
  // 110 тысяч за участие в полуфинале Пути РПЛ
  sfWin: 5e5,
  // 500 тысяч за победу в полуфинале
  finalWinner: 113e4,
  // 1 130 000 € для победителя финала
  finalRunnerUp: 38e4
  // 380 000 € для проигравшего финалиста
};

function getTableForSeason(comp, targetSeason) {
  if (targetSeason === S()) {
    const cur = table(comp);
    if (cur && cur.length) return cur;
  }
  const list = __srvCtx.db.fixtures.filter((f) => f.season === targetSeason && f.comp === comp && f.status === "done");
  const teamIds = /* @__PURE__ */ new Set();
  list.forEach((f) => {
    if (f.home) teamIds.add(f.home);
    if (f.away) teamIds.add(f.away);
  });
  if (!teamIds.size) {
    __srvCtx.db.teams.filter((t) => t.comp === comp).forEach((t) => teamIds.add(t.id));
  }
  const R = {};
  teamIds.forEach((id) => {
    const tm = team(id);
    R[id] = { id, name: tn(id), logo: teamLogo(id), p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 };
  });
  for (const f of list) {
    for (const [t, gf, ga] of [[f.home, f.hg, f.ag], [f.away, f.ag, f.hg]]) {
      const r = R[t];
      if (!r) continue;
      r.p++;
      r.gf += gf || 0;
      r.ga += ga || 0;
      if (gf > ga) {
        r.w++;
        r.pts += 3;
      } else if (gf === ga) {
        r.d++;
        r.pts += 1;
      } else r.l++;
    }
  }
  return Object.values(R).sort(
    (a, b) => b.pts - a.pts || b.gf - b.ga - (a.gf - a.ga) || b.w - a.w || b.gf - a.gf || a.name.localeCompare(b.name)
  );
}

function getCupWinnerForSeason(targetSeason) {
  const cupFx = __srvCtx.db.fixtures.filter((f) => f.season === targetSeason && f.comp === "cup" && f.status === "done");
  const finalMatch = cupFx.find(
    (f) => f.cupStage === "superfinal" || f.cupStage === "final" || f.label && f.label.toLowerCase().includes("\u0441\u0443\u043F\u0435\u0440\u0444\u0438\u043D\u0430\u043B") || f.label && f.label.toLowerCase().includes("\u0444\u0438\u043D\u0430\u043B") && !f.label.toLowerCase().includes("1/")
  );
  if (finalMatch) {
    const wId = winnerOf(finalMatch);
    if (wId) return { id: wId, name: tn(wId) };
  }
  if (__srvCtx.db.cupState2026 && __srvCtx.db.cupState2026.season === targetSeason && __srvCtx.db.cupState2026.winnerId) {
    const wId = __srvCtx.db.cupState2026.winnerId;
    return { id: wId, name: tn(wId) };
  }
  return null;
}

function isFinalMatch(f) {
  if (!f) return false;
  if (f.comp === "supercup") return true;
  if (f.cupStage === "superfinal" || f.cupStage === "final") return true;
  if (f.label && typeof f.label === "string") {
    const l = f.label.toLowerCase();
    if (l.includes("\u0441\u0443\u043F\u0435\u0440\u0444\u0438\u043D\u0430\u043B") || l.includes("\u0441\u0443\u043F\u0435\u0440\u043A\u0443\u0431\u043E\u043A")) return true;
    if (l.includes("\u0444\u0438\u043D\u0430\u043B") && !l.includes("1/2") && !l.includes("1/4") && !l.includes("1/8") && !l.includes("1/16") && !l.includes("\u043F\u043E\u043B\u0443\u0444\u0438\u043D\u0430\u043B")) {
      return true;
    }
  }
  return false;
}

function table(comp, beforeDate) {
  if (String(comp).startsWith("tournament_")) {
    const trn = (__srvCtx.db.tournaments || []).find((x: any) => x && (x.compId === comp || "tournament_" + x.id === comp));
    if (trn) {
      return computeTournamentStandings(__srvCtx.getCampsCtx(), trn, undefined, undefined, beforeDate);
    }
  }
  let ids = __srvCtx.db.teams.filter((t) => t.comp === comp).map((t) => t.id);
  if (comp === "media_cup" || String(comp).startsWith("tournament_")) {
    const s = /* @__PURE__ */ new Set();
    if (String(comp).startsWith("tournament_")) {
      const trn = (__srvCtx.db.tournaments || []).find((x: any) => x && (x.compId === comp || "tournament_" + x.id === comp));
      (trn?.teamIds || []).forEach((id: string) => s.add(id));
    }
    seasonFx().filter((f) => f.comp === comp).forEach((f) => {
      if (f.home) s.add(f.home);
      if (f.away) s.add(f.away);
    });
    ids = [...s];
  }
  const R = {};
  ids.forEach((i) => {
    const tm = team(i);
    R[i] = {
      id: i,
      name: tn(i),
      logo: teamLogo(i),
      colors: __srvCtx.getTeamColors(tm?.name || ""),
      p: 0,
      w: 0,
      d: 0,
      l: 0,
      gf: 0,
      ga: 0,
      pts: 0,
      form: [],
      xw: 0,
      xd: 0,
      xl: 0,
      xg: 0,
      xga: 0,
      xPts: 0,
      xForm: []
    };
  });
  const list = seasonFx().filter((f) => f.comp === comp && f.status === "done" && (!beforeDate || f.date < beforeDate)).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  for (const f of list) {
    if (f.tech?.both) {
      for (const t of [f.home, f.away]) {
        const r = R[t];
        if (r) {
          r.p++;
          r.l++;
          r.form.push("\u041F");
          r.xl++;
          r.xForm.push("\u041F");
        }
      }
      continue;
    }
    const stHome = f.st?.teams?.home;
    const stAway = f.st?.teams?.away;
    const hasXg = stHome && stAway && (Number.isFinite(Number(stHome.xg)) || Number.isFinite(Number(stAway.xg)));
    const xgH = hasXg ? Math.max(0, Number(stHome.xg || 0)) : f.hg;
    const xgA = hasXg ? Math.max(0, Number(stAway.xg || 0)) : f.ag;
    const ep = computeExpectedPointsPair(xgH, xgA);

    for (const [t, gf, ga, xp, xgf, xga] of [
      [f.home, f.hg, f.ag, ep.homeXPts, xgH, xgA],
      [f.away, f.ag, f.hg, ep.awayXPts, xgA, xgH]
    ]) {
      const r = R[t];
      if (!r) continue;
      r.p++;
      r.gf += gf;
      r.ga += ga;
      if (gf > ga) {
        r.w++;
        r.pts += 3;
        r.form.push("\u0412");
      } else if (gf === ga) {
        r.d++;
        r.pts++;
        r.form.push("\u041D");
      } else {
        r.l++;
        r.form.push("\u041F");
      }
      r.xPts += xp;
      r.xg += xgf;
      r.xga += xga;
      if (xp === 3) {
        r.xw++;
        r.xForm.push("\u0412");
      } else if (xp === 1) {
        r.xd++;
        r.xForm.push("\u041D");
      } else {
        r.xl++;
        r.xForm.push("\u041F");
      }
    }
  }
  const rows = Object.values(R).sort((a, b) => b.pts - a.pts || b.w - a.w || b.gf - b.ga - (a.gf - a.ga) || b.gf - a.gf || a.name.localeCompare(b.name));
  rows.forEach((r: any, i) => {
    r.pos = i + 1;
    r.gd = r.gf - r.ga;
    r.form = r.form.slice(-5).join("");
    const z = __srvCtx.getTeamZoneClass(comp, r.pos, rows.length);
    r.zone = z.zoneClass;
    r.zoneLabel = z.badgeLabel || "";
    r.zoneTooltip = z.tooltip || "";
    r.xg = +Number(r.xg || 0).toFixed(2);
    r.xga = +Number(r.xga || 0).toFixed(2);
    r.xgd = +((r.xg || 0) - (r.xga || 0)).toFixed(2);
    r.xPts = Math.round(Number(r.xPts || 0));
    r.ptsDiff = Math.round(r.pts - r.xPts);
    r.xForm = Array.isArray(r.xForm) ? r.xForm.slice(-5).join("") : "";
  });
  const byXpts = [...rows].sort(
    (a: any, b: any) =>
      b.xPts - a.xPts ||
      b.xgd - a.xgd ||
      b.xg - a.xg ||
      b.pts - a.pts ||
      a.name.localeCompare(b.name)
  );
  byXpts.forEach((r: any, idx) => {
    r.xPos = idx + 1;
    const xz = __srvCtx.getTeamZoneClass(comp, r.xPos, rows.length);
    r.xZone = xz.zoneClass;
    r.xZoneLabel = xz.badgeLabel || "";
    r.xZoneTooltip = xz.tooltip || "";
  });
  return rows;
}

var aggCache = null;

function agg() {
  if (aggCache && aggCache.season === S()) return aggCache;
  const P = {}, T = {};
  const add = (o, k, v) => {
    o[k] = (o[k] || 0) + v;
  };
  const doneSorted = seasonFx()
    .filter((f) => f.status === "done" && f.st && !__srvCtx.isClosedFriendly(f))
    .sort((a, b) => String(a.date || "").localeCompare(String(b.date || "")) || String(a.time || "").localeCompare(String(b.time || "")));
  for (const f of doneSorted) {
    for (const [pid, s] of Object.entries(f.st.players || {}) as any[]) {
      const played = (Number(s.min) || 0) > 0 || s.started === true;
      if (!played) continue;
      const dbP = player(pid);
      const pPos = dbP?.pos || s.pos || "";
      const isGk = pPos === "ВР";
      const o = P[f.comp + "|" + pid] ||= { pid, comp: f.comp, n: s.n || dbP?.name || "Игрок", pos: pPos, t: s.t, logo: teamLogo(s.t), m: 0 };
      if (s.t) {
        o.t = s.t;
        o.logo = teamLogo(s.t);
      }
      if (pPos && !o.pos) o.pos = pPos;
      o.m += 1;
      for (const k of ["min", "g", "a", "yc", "rc", "tk", "sv", "sh", "xg", "ff", "fa", "cs"]) {
        if ((k === "sv" || k === "cs") && !isGk) continue;
        add(o, k, s[k] || 0);
      }
    }
    if (!__srvCtx.isIntraSquad(f)) {
      for (const side of ["home", "away"]) {
        const tid = f[side], s = f.st.teams?.[side] || {}, o = f.st.teams?.[side === "home" ? "away" : "home"] || {};
        const x = T[f.comp + "|" + tid] ||= { tid, comp: f.comp, logo: teamLogo(tid), m: 0 };
        x.m++;
        for (const k of ["sh", "sot", "xg", "fo", "co", "yc", "rc", "tk", "sv", "off", "penF", "penA", "refF", "refA"]) add(x, k, s[k] || 0);
        const gf = typeof f.hg === "number" ? (side === "home" ? f.hg : f.ag) : (s.g || 0);
        const ga = typeof f.ag === "number" ? (side === "home" ? f.ag : f.hg) : (o.g || 0);
        add(x, "g", gf);
        add(x, "ga", ga);
        add(x, "xga", o.xg || 0);
        add(x, "foA", o.fo || 0);
        if (!(ga > 0)) add(x, "cs", 1);
      }
    }
  }
  aggCache = { season: S(), P, T };
  return aggCache;
}

var _natStatsMemo: { key: string; map: Map<string, any> } | null = null;

var _motRoundMemo: { key: string; season: string; len: number; at: number; map: Map<string, { winnerId: string | null; reasonById: Map<string, string> }> } | null = null;

type TorCompStats = {
  countsByPid: Record<string, { pid: string; n: string; pos: string; t: string; team: string; teamLogo: string; tor: number; rounds: string[] }>;
  leaders: Array<{ pid: string; n: string; pos: string; t: string; team: string; teamLogo: string; tor: number; min: number; g: number; a: number; rounds: string[] }>;
};

var _torCountsMemo: { season: string; byComp: Map<string, TorCompStats> } | null = null;

async function getTeamOfRoundStatsForComp(comp: string): Promise<TorCompStats> {
  const curS = S();
  if (!_torCountsMemo || _torCountsMemo.season !== curS) {
    _torCountsMemo = { season: curS, byComp: /* @__PURE__ */ new Map() };
  }
  const cached = _torCountsMemo.byComp.get(comp);
  if (cached) return cached;

  const compFx = seasonFx()
    .filter((f: any) => f.comp === comp && f.status === "done" && !f.tech)
    .sort((a: any, b: any) => (Number(a.round) || 0) - (Number(b.round) || 0) || String(a.date || "").localeCompare(String(b.date || "")));

  const countsByPid: Record<string, { pid: string; n: string; pos: string; t: string; team: string; teamLogo: string; tor: number; rounds: string[] }> = {};
  if (!compFx.length) {
    const emptyRes: TorCompStats = { countsByPid, leaders: [] };
    _torCountsMemo.byComp.set(comp, emptyRes);
    return emptyRes;
  }

  const matchesMap: Record<string, any> = {};
  await forEachMatchByIds(compFx.map((f: any) => f.id), (id, m) => {
    matchesMap[id] = m;
  });
  const teamsMap = Object.fromEntries(__srvCtx.db.teams.map((t: any) => [t.id, __srvCtx.pubTeam(t, false)]));
  const rounds = [...new Set(compFx.map((f: any) => roundLabel(f)))];

  for (const rLabel of rounds) {
    const tor = __srvCtx.buildTeamOfRound(rLabel, comp, compFx, matchesMap, teamsMap);
    for (const p of (tor?.starters || [])) {
      const pid = String(p.pid || p.playerId || "");
      if (!pid) continue;
      if (!countsByPid[pid]) {
        countsByPid[pid] = {
          pid,
          n: p.n || p.name || "Игрок",
          pos: p.pos || "",
          t: p.teamId || "",
          team: p.team || tn(p.teamId),
          teamLogo: p.teamLogo || teamLogo(p.teamId),
          tor: 0,
          rounds: []
        };
      }
      countsByPid[pid].tor += 1;
      countsByPid[pid].rounds.push(rLabel);
      if (p.team) countsByPid[pid].team = p.team;
      if (p.teamLogo) countsByPid[pid].teamLogo = p.teamLogo;
      if (p.teamId) countsByPid[pid].t = p.teamId;
    }
  }

  const A = agg();
  const leaders = Object.values(countsByPid)
    .map((x) => {
      const pAgg = A.P[comp + "|" + x.pid] || {};
      return {
        ...x,
        min: Number(pAgg.min || 0),
        g: Number(pAgg.g || 0),
        a: Number(pAgg.a || 0)
      };
    })
    .sort((a, b) => b.tor - a.tor || (b.g + b.a) - (a.g + a.a) || b.min - a.min);

  const res: TorCompStats = { countsByPid, leaders };
  _torCountsMemo.byComp.set(comp, res);
  return res;
}

var invalidateAgg = () => {
  aggCache = null;
  _natStatsMemo = null;
  _motRoundMemo = null;
  __srvCtx._commStandingsMemo = null;
  _torCountsMemo = null;
};
}
