// Изолированные автотесты движка матчей, E2E-аудита клуба и регрессий безопасности/штаба.
// Все проверки идут в памяти на тестовых БД и изолированных Express-приложениях без влияния на боевые данные.
import assert from "node:assert/strict";
import { AsyncLocalStorage } from "node:async_hooks";
import crypto from "node:crypto";
import path from "node:path";
import express from "express";
import { registerAiRuntimeModule } from "../server_ai_runtime.ts";
import { registerClubOpsModule } from "../server_club_ops.ts";
import { registerCoreConfigModule } from "../server_core_config.ts";
import { registerMatchEngineModule } from "../server_match_engine.ts";
import { registerPublicHelpersModule } from "../server_public_helpers.ts";
import { computeStaffTeamImpact, registerTacticsFatigueModule } from "../server_tactics_fatigue.ts";
import { registerTelegramAiModule } from "../server_telegram_ai.ts";
import { registerTmUtilsModule } from "../server_tm_utils.ts";
import { registerAdminCoreModule } from "../server_admin_core.ts";
import { checkBankSpendingLimit, ensureClubBankStore } from "../server_club_bank.ts";
import { saveMatchBonusRecord, type MatchBonusContext } from "../server_match_bonuses.ts";
import { registerAwayLogisticsRoutes, type AwayLogisticsServerContext } from "../server_away_logistics.ts";
import {
  getClubCommunityHub,
  registerStadiumActivitiesRoutes,
  type StadiumActivitiesServerContext,
} from "../server_stadium_activities.ts";
import { settleClubBoardGoals, type BoardGoalsContext } from "../server_board_goals.ts";
import { registerCampsAndTournamentsRoutes, type CampsTournamentsContext } from "../server_camps_tournaments.ts";
import {
  buildTeamMatchPsychologyImpact,
  getClubDramaSnapshot,
  recordKeyPlayerSaleDramaImpact,
  type ClubDramaContext,
} from "../server_club_drama.ts";
import { type PlayerMoraleContext } from "../server_player_morale.ts";
import { type RelationshipsContext } from "../server_relationships.ts";
import { buildDisciplinaryProfile } from "../src/broadcast_engine.ts";
import { type DiagnosticSuiteDef, withIsolatedServer } from "./types.ts";

const ROOT = process.cwd();
const PUB_DIR = path.join(ROOT, "public");
const DIST_DIR = path.join(ROOT, "dist");

function makePlayer(id: string, teamId: string, name: string, pos = "ЦП", avail = true) {
  return { id, teamId, name, pos, altPositions: [], born: "2000-01-01", nation: "Россия", ovr: 75, rating: 75, available: avail };
}

function makeRoster(teamId: string, count: number, includeGk = true) {
  const positions = ["ВР", "ЦЗ", "ЦЗ", "ЛЗ", "ПЗ", "ОП", "ЦП", "АП", "ЛВ", "ПВ", "ЦФ", "ЦП", "ЦЗ", "ЦФ"];
  return Array.from({ length: count }, (_, idx) => {
    const pos = idx === 0 ? (includeGk ? "ВР" : "ЦЗ") : positions[idx % positions.length] === "ВР" ? "ЦП" : positions[idx % positions.length];
    return makePlayer(`${teamId}_p${idx + 1}`, teamId, `Игрок ${teamId} ${idx + 1}`, pos);
  });
}

function buildEngineHarness(db: any, overrides: Record<string, any> = {}) {
  let seq = 1;
  const techDefeats: any[] = [];
  const app = express();
  const srv: any = {
    app,
    crypto,
    crypto2: crypto,
    db,
    DATA_DIR: "/tmp",
    PUBLIC_ROOT_DIR: PUB_DIR,
    DIST_ROOT_DIR: DIST_DIR,
    APP_VERSION: "1.0.0-diag",
    INSTANCE_ID: "inst_diag_1",
    DEFAULT_GEMINI_PRIMARY_MODEL: "gemini-2.5-flash",
    FRIENDLY_COMP: "friendly",
    POSES: ["ВР", "ЦЗ", "ЛЗ", "ПЗ", "ОП", "ЦП", "АП", "ЛП", "ПП", "ЛВ", "ПВ", "ЦФ"],
    GROUP: { ВР: "GK", ЦЗ: "DEF", ЛЗ: "DEF", ПЗ: "DEF", ОП: "MID", ЦП: "MID", АП: "MID", ЛП: "MID", ПП: "MID", ЛВ: "FWD", ПВ: "FWD", ЦФ: "FWD" },
    aiCtx: new AsyncLocalStorage(),
    pgActive: false,
    SYS_DEFAULT: "SYS",
    needClub: (req: any, _res: any, next: any) => { req.tid = "t1"; req.me = { role: "club", teamId: "t1" }; next(); },
    admin: (_req: any, _res: any, next: any) => next(),
    fail: (res: any, msg: string, code = 400) => res.status(code).json({ ok: 0, error: msg }),
    syncSecretsFromDisk: () => {},
    readSecretsFile: () => ({}),
    teamLogo: () => "",
    isValidRichWeather: (wd: any) => Boolean(wd && typeof wd === "object"),
    isFinalMatch: () => false,
    normDiscComp: (c: any) => String(c || "rpl").toLowerCase(),
    norm: (s: any) => String(s || "").trim().toLowerCase().replace(/ё/g, "е"),
    seasonFx: () => db.fixtures || [],
    addDays: (d: string) => d,
    computeBreakWindow: (start: string) => ({ start, end: start }),
    rng: () => 0.42,
    ensureRussiaNationalSquadForSim: () => {},
    ensureForeignNationalTeam: () => {},
    getSuperCupVenue: () => ({ stadium: "Стадион" }),
    SIDE_DISPLAY: () => "",
    getFixtureTourKey: (f: any) => String(f?.round || f?.date || ""),
    getTeamReputation: (t: any) => Number(t?.reputation || 75),
    discKey: (tid: string, name: string) => `${tid}|${name}`,
    discCompTitle: (ck: string) => String(ck || "rpl").toUpperCase(),
    isCtxPidLegionnaire: () => false,
    getFixtureLegionLimit: () => null,
    bannedStaffText: () => [],
    S: () => db.settings?.season || "2026/27",
    clamp: (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n)),
    uid: () => `u_${seq++}`,
    save: () => {},
    saveNow: () => {},
    sleep: async () => {},
    workerBase: () => "",
    HARDCODED: {},
    parseGeminiErrorDetails: (e: any) => ({ status: e?.status || 0, msg: String(e?.message || e || "") }),
    resolveGeminiModel: (m: string) => m || "gemini-2.5-flash",
    provList: () => [{ n: "gemini", key: "test-key", model: "gemini-2.5-flash" }],
    areAllProvidersAuthBlocked: () => false,
    hasLLM: () => true,
    team: (id: string) => (db.teams || []).find((t: any) => t.id === id) || null,
    tn: (id: string) => (db.teams || []).find((t: any) => t.id === id)?.name || id,
    sideDisplayName: (f: any, s: "home" | "away") => srv.tn(f?.[s]),
    player: (id: string) => (db.players || []).find((p: any) => p.id === id) || null,
    rosterOf: (tid: string) => (db.players || []).filter((p: any) => p.teamId === tid),
    squadOf: (tid: string) => {
      const reg = db.squads?.[tid];
      if (Array.isArray(reg)) return reg.map((pid: string) => srv.player(pid)).filter(Boolean);
      return srv.rosterOf(tid);
    },
    fx: (id: string) => (db.fixtures || []).find((f: any) => f.id === id) || null,
    isClubOwned: (tid: string) => !!srv.team(tid)?.hasOwner,
    isAvail: (p: any) => p?.available !== false,
    loanBusyWith: () => false,
    loanFromName: () => "",
    ntTypeOfTid: () => null,
    getSeasonBreakBlockReason: () => null,
    isTechDefeatEnabledForFixture: () => true,
    applyTechDefeat: (f: any, pr: any) => {
      techDefeats.push({ fid: f.id, pr });
      f.status = "done";
      f.hg = pr.home.length ? 0 : 3;
      f.ag = pr.away.length ? 0 : 3;
      f.tech = pr;
      return true;
    },
    hasStaffRole: () => true,
    realAt: (f: any) => new Date(`${f?.date || "2020-01-01"}T${f?.time || "19:00"}:00Z`),
    compName: (c: any) => String(typeof c === "string" ? c : c?.comp || "rpl").toUpperCase(),
    compOf: (c: string) => ({ id: c, type: "league", name: String(c || "rpl").toUpperCase() }),
    roundLabel: () => "Тур 1",
    table: () => [],
    agg: () => ({ P: {}, T: {} }),
    getHeadToHead: () => ({ stats: { total: 0, homeWins: 0, draws: 0, awayWins: 0 }, matches: [] }),
    fixtureSupportsVar: () => true,
    isRefereeManagedComp: () => true,
    assignReferee: () => {},
    classifyMatchTier: () => "ordinary",
    getMatchOfTheTourInfo: () => ({ isMatchOfTheTour: false, reason: "" }),
    resolveFixtureStadiumId: () => null,
    findStadiumById: () => null,
    findStadiumForTeam: () => null,
    getTeamPowerScore: () => 75,
    getRefereeSeedRating: () => 7.2,
    weather: async () => ({ tempC: 18, condition: "Ясно", windMs: 3 }),
    resolveCoachSpeechPersona: () => ({ label: "Строгий", promptGuide: "Чётко" }),
    hashStrSeed: (s: string) => s.length * 31,
    hashCommentSeed: (s: string) => s.length * 17,
    daysBetween: () => 7,
    km: () => 500,
    unavailText: () => "",
    getMatch: () => null,
    pgRefreshOwner: () => {},
    saveJudgeEval: () => {},
    normalizeJudgeEvalPayload: (x: any) => x || null,
    getLogisticsCtx: () => ({ getDb: () => db, S: () => "2026/27", team: srv.team, tn: srv.tn, fx: srv.fx, isIntraSquad: () => false, isFinalMatch: () => false, realAt: srv.realAt, compName: srv.compName }),
    getBonusesCtx: () => ({ getDb: () => db, S: () => "2026/27", team: srv.team, tn: srv.tn, fx: srv.fx, player: srv.player, squadOf: srv.squadOf, loanPoolFor: () => [], isIntraSquad: () => false, isFinalMatch: () => false }),
    getStadiumActCtx: () => ({ getDb: () => db, S: () => "2026/27", team: srv.team, tn: srv.tn, fx: srv.fx, isClubOwned: srv.isClubOwned, isIntraSquad: () => false, isFinalMatch: () => false, compName: srv.compName, realAt: srv.realAt, hasLLM: () => false, findStadiumForTeam: () => null, findStadiumById: () => null, resolveFixtureStadiumId: () => null, getMatchOfTheTourInfo: () => ({ isMatchOfTheTour: false, reason: "" }), table: () => [], playersOfTeam: srv.rosterOf, getCoachForTeam: srv.getCoachForTeam, getCurrentGameDate: () => "2026-09-10" }),
    getDramaCtx: () => null,
    getMoraleCtx: () => null,
    isTournamentCompId: () => false,
    lineupKey: (f: any, tid: string) => `${f.id}:${tid}`,
    esc: (s: any) => String(s ?? ""),
    cleanTxt: (v: any, m = 300) => String(v ?? "").trim().slice(0, m),
    getCoachForTeam: () => ({ name: "Тренер", favoriteFormation: "4-3-3" }),
    isSecondOrReserveTeam: () => false,
    autoPick: (pool: any[], need: any, used: Set<string>) => {
      const picked: string[] = [];
      for (const p of pool) {
        if (!used.has(p.id) && picked.length < ((need.gk || 0) + (need.def || 0) + (need.mid || 0) + (need.fwd || 0))) {
          used.add(p.id);
          picked.push(p.id);
        }
      }
      return picked;
    },
    techDefeats,
  };
  registerCoreConfigModule(srv);
  registerPublicHelpersModule(srv);
  registerTmUtilsModule(srv);
  registerAiRuntimeModule(srv);
  registerTelegramAiModule(app, srv);
  registerClubOpsModule(app, srv);
  registerTacticsFatigueModule(srv);
  registerMatchEngineModule(srv);
  for (const [k, v] of Object.entries(overrides)) {
    Object.defineProperty(srv, k, { value: v, writable: true, configurable: true, enumerable: true });
  }
  return srv;
}

function makeMinimalAuditCtx(db: any = {}) {
  const srv: any = {
    db,
    PUBLIC_ROOT_DIR: PUB_DIR,
    DIST_ROOT_DIR: DIST_DIR,
    APP_VERSION: "1.0.0-diag",
    DEFAULT_GEMINI_PRIMARY_MODEL: "gemini-2.5-flash",
    S: () => "2026/27",
    clamp: (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n)),
    uid: () => `uid_${Math.random().toString(36).slice(2, 10)}`,
    ROLE_KEYS: ["captain", "penalty", "freekickNear", "freekickFar", "cornerRight", "cornerLeft"],
    ROLE_LABELS: { captain: "Капитан", penalty: "Пенальтист", freekickNear: "Штрафные (близ.)", freekickFar: "Штрафные (даль.)", cornerRight: "Угловые (прав.)", cornerLeft: "Угловые (лев.)" },
    FRIENDLY_COMP: "friendly",
    compOf: (c: string) => ({ id: c, type: c === "rpl" ? "league" : "friendly", name: c.toUpperCase() }),
    compName: (f: any) => (typeof f === "string" ? f.toUpperCase() : String(f?.comp || "RPL").toUpperCase()),
    roundLabel: (f: any) => (f?.round ? `Тур ${f.round}` : "Матч"),
    team: (id: string) => (db.teams || []).find((t: any) => t.id === id) || null,
    tn: (id: string) => (db.teams || []).find((t: any) => t.id === id)?.name || id,
    teamLogo: () => "",
    player: (id: string) => (db.players || []).find((p: any) => p.id === id) || null,
    squadOf: (tid: string) => (db.players || []).filter((p: any) => p.teamId === tid),
    rosterOf: (tid: string) => (db.players || []).filter((p: any) => p.teamId === tid),
    age: () => 25,
    agg: () => ({ P: {}, T: {} }),
    table: () => db.leagueTable || [],
    fx: (id: string) => (db.fixtures || []).find((x: any) => x.id === id) || null,
    isIntraSquad: (f: any) => Boolean(f?.intraSquad),
    isFinalMatch: () => false,
    isAvail: (p: any) => p?.available !== false,
    unavailText: () => "",
    isLegionnaire: () => false,
    isCtxPidLegionnaire: () => false,
    getFixtureLegionLimit: () => null,
    ntTypeOfTid: () => null,
    getCoachForTeam: (tid: string) => (db.staff || []).find((s: any) => s.teamId === tid && s.role === "head") || null,
    getStaffForTeam: (tid: string) => (db.staff || []).filter((s: any) => s.teamId === tid),
    bannedStaffText: () => [],
    getHeadToHead: () => ({ stats: { total: 0, homeWins: 0, draws: 0, awayWins: 0 }, matches: [] }),
    loanFromName: () => "",
    fixtureSupportsVar: () => true,
    isRefereeManagedComp: () => true,
    assignReferee: () => {},
    classifyMatchTier: () => "ordinary",
    getMatchOfTheTourInfo: () => ({ isMatchOfTheTour: false, reason: "" }),
    resolveFixtureStadiumId: () => null,
    findStadiumById: () => null,
    getTeamPowerScore: () => 75,
    getRefereeSeedRating: () => 7.2,
    enrichAiClubsLineupsAndTactics: async () => {},
    weather: async () => ({ tempC: 18, condition: "Ясно", windMs: 3 }),
    resolveCoachSpeechPersona: () => ({ label: "Строгий", promptGuide: "Чётко и по делу." }),
    hashStrSeed: (s: string) => s.length * 131,
    normDiscComp: (c: any) => String(c || "rpl").toLowerCase(),
    daysBetween: () => 7,
    seasonFx: () => db.fixtures || [],
    km: () => 700,
    POSES: ["ВР", "ЦЗ", "ЛЗ", "ПЗ", "ОП", "ЦП", "АП", "ЛП", "ПП", "ЛВ", "ПВ", "ЦФ"],
    GROUP: { ВР: "GK", ЦЗ: "DEF", ЛЗ: "DEF", ПЗ: "DEF", ОП: "MID", ЦП: "MID", АП: "MID", ЛП: "MID", ПП: "MID", ЛВ: "FWD", ПВ: "FWD", ЦФ: "FWD" },
    formationSlots: () => [],
    addDays: (d: string) => d,
    rng: () => 0.42,
    realAt: (f: any) => new Date(`${f?.date || "2099-09-10"}T${f?.time || "19:00"}:00Z`),
    hasStaffRole: () => true,
    ensureRussiaNationalSquadForSim: () => {},
    ensureForeignNationalTeam: () => {},
    getSuperCupVenue: () => ({ stadium: "Стадион" }),
    SIDE_DISPLAY: () => "",
  };
  registerCoreConfigModule(srv);
  return srv;
}

function buildFullRegressionSrv(db: any, app?: express.Express) {
  let seq = 1;
  const srv: any = {
    app,
    db,
    DATA_DIR: "/tmp",
    PUBLIC_ROOT_DIR: PUB_DIR,
    DIST_ROOT_DIR: DIST_DIR,
    APP_VERSION: "1.0.0-diag",
    DEFAULT_GEMINI_PRIMARY_MODEL: "gemini-2.5-flash",
    ROLE_KEYS: ["captain", "penalty", "freekickNear", "freekickFar", "cornerRight", "cornerLeft"],
    ROLE_LABELS: { captain: "Капитан", penalty: "Пенальтист", freekickNear: "Штрафные (близ.)", freekickFar: "Штрафные (даль.)", cornerRight: "Угловые (прав.)", cornerLeft: "Угловые (лев.)" },
    FRIENDLY_COMP: "friendly",
    S: () => db.settings?.season || "2026/27",
    clamp: (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n)),
    uid: () => `u_${seq++}_${Math.random().toString(36).slice(2, 6)}`,
    save: () => {},
    tg: () => {},
    esc: (s: any) => String(s ?? ""),
    cleanStr: (v: any, max = 300) => String(v ?? "").trim().slice(0, max),
    cleanTxt: (v: any, max = 300) => String(v ?? "").trim().slice(0, max),
    compOf: (c: string) => ({ id: c, type: c === "rpl" ? "league" : "friendly", name: String(c || "rpl").toUpperCase() }),
    compName: (f: any) => (typeof f === "string" ? f.toUpperCase() : String(f?.comp || "RPL").toUpperCase()),
    roundLabel: (f: any) => (f?.round ? `Тур ${f.round}` : "Матч"),
    team: (id: string) => (db.teams || []).find((t: any) => t.id === id) || null,
    tn: (id: string) => (db.teams || []).find((t: any) => t.id === id)?.name || id,
    teamLogo: () => "",
    player: (id: string) => (db.players || []).find((p: any) => p.id === id) || null,
    rosterOf: (tid: string) => (db.players || []).filter((p: any) => p.teamId === tid),
    squadOf: (tid: string) => {
      const reg = db.squads?.[tid];
      if (Array.isArray(reg)) return reg.map((pid: string) => (db.players || []).find((p: any) => p.id === pid)).filter(Boolean);
      return (db.players || []).filter((p: any) => p.teamId === tid);
    },
    age: () => 25,
    agg: () => ({ P: {}, T: {} }),
    table: () => db.leagueTable || [],
    fx: (id: string) => (db.fixtures || []).find((x: any) => x.id === id) || null,
    isIntraSquad: (f: any) => Boolean(f?.intraSquad),
    isFinalMatch: () => false,
    isAvail: (p: any) => p?.available !== false,
    unavailText: () => "",
    getHeadToHead: () => ({ stats: { total: 0, homeWins: 0, draws: 0, awayWins: 0 }, matches: [] }),
    loanFromName: () => "",
    fixtureSupportsVar: () => true,
    isRefereeManagedComp: () => true,
    assignReferee: () => {},
    classifyMatchTier: () => "ordinary",
    getMatchOfTheTourInfo: () => ({ isMatchOfTheTour: false, reason: "" }),
    resolveFixtureStadiumId: () => null,
    findStadiumById: () => null,
    findStadiumForTeam: () => null,
    getTeamPowerScore: () => 75,
    getRefereeSeedRating: () => 7.2,
    enrichAiClubsLineupsAndTactics: async () => {},
    weather: async () => ({ tempC: 18, condition: "Ясно", windMs: 3 }),
    resolveCoachSpeechPersona: () => ({ label: "Строгий", promptGuide: "Чётко и по делу." }),
    hashStrSeed: (s: string) => s.length * 131,
    normDiscComp: (c: any) => String(c || "rpl").toLowerCase(),
    daysBetween: (d1: string, d2: string) => {
      const t1 = Date.parse(d1);
      const t2 = Date.parse(d2);
      return Number.isFinite(t1) && Number.isFinite(t2) ? Math.max(0, Math.round((t2 - t1) / 86400000)) : 7;
    },
    seasonFx: () => db.fixtures || [],
    km: () => 700,
    POSES: ["ВР", "ЦЗ", "ЛЗ", "ПЗ", "ОП", "ЦП", "АП", "ЛП", "ПП", "ЛВ", "ПВ", "ЦФ"],
    GROUP: { ВР: "GK", ЦЗ: "DEF", ЛЗ: "DEF", ПЗ: "DEF", ОП: "MID", ЦП: "MID", АП: "MID", ЛП: "MID", ПП: "MID", ЛВ: "FWD", ПВ: "FWD", ЦФ: "FWD" },
    addDays: (d: string) => d,
    computeBreakWindow: (start: string) => ({ start, end: start }),
    rng: () => 0.42,
    realAt: (f: any) => new Date(`${f?.date || "2099-09-10"}T${f?.time || "19:00"}:00Z`),
    ensureRussiaNationalSquadForSim: () => {},
    ensureForeignNationalTeam: () => {},
    getSuperCupVenue: () => ({ stadium: "Стадион" }),
    SIDE_DISPLAY: () => "",
    sideDisplayName: (f: any, s: "home" | "away") => srv.tn(f?.[s]),
    hashCommentSeed: (s: string) => String(s || "").length * 37,
    getFixtureTourKey: (f: any) => String(f?.round || f?.date || ""),
    getMatch: () => null,
    isSecondOrReserveTeam: () => false,
    isClubOwned: () => true,
    getTeamReputation: (t: any) => Number(t?.reputation || 75),
    discKey: (tid: string, name: string) => `${tid}|${name}`,
    discCompTitle: (ck: string) => String(ck || "rpl").toUpperCase(),
    ntTypeOfTid: () => null,
    isCtxPidLegionnaire: () => false,
    getFixtureLegionLimit: () => null,
    bannedStaffText: (tid: string) => {
      const out: string[] = [];
      for (const [k, dd] of Object.entries(db.staffDiscipline || {}) as any[]) {
        if (!k.startsWith(`${tid}|`)) continue;
        if (Number(dd?.banLeft || 0) > 0) out.push(k.split("|")[1]);
      }
      return out;
    },
    getLogisticsCtx: () => ({ getDb: () => db, S: () => "2026/27", team: srv.team, tn: srv.tn, teamLogo: () => "", fx: srv.fx, pubFx: (f: any) => f, isIntraSquad: () => false, isFinalMatch: () => false, realAt: srv.realAt, compName: () => "РПЛ" }),
    getBonusesCtx: () => ({ getDb: () => db, S: () => "2026/27", team: srv.team, tn: srv.tn, fx: srv.fx, player: srv.player, squadOf: srv.squadOf, loanPoolFor: () => [], isIntraSquad: () => false, isFinalMatch: () => false }),
    getStadiumActCtx: () => ({ getDb: () => db, S: () => "2026/27", team: srv.team, tn: srv.tn, teamLogo: () => "", fx: srv.fx, pubFx: (f: any) => f, isClubOwned: () => true, isIntraSquad: () => false, isFinalMatch: () => false, compName: () => "РПЛ", realAt: srv.realAt, hasLLM: () => false, findStadiumForTeam: () => ({ id: "st1", name: "Арена", capacity: 35000 }), findStadiumById: () => ({ id: "st1", name: "Арена", capacity: 35000 }), resolveFixtureStadiumId: () => "st1", getMatchOfTheTourInfo: () => ({ isMatchOfTheTour: false, reason: "" }), table: () => [], playersOfTeam: srv.rosterOf, getCoachForTeam: srv.getCoachForTeam, getCurrentGameDate: () => "2026-09-10" }),
    needClub: (req: any, _res: any, next: any) => {
      const role = String(req.headers["x-test-role"] || "club");
      const tid = String(req.headers["x-test-tid"] || "t1");
      req.tid = tid;
      req.me = { role, teamId: tid };
      next();
    },
    admin: (req: any, res: any, next: any) => {
      if (String(req.headers["x-test-role"] || "admin") !== "admin") {
        return res.status(403).json({ ok: 0, error: "Forbidden" });
      }
      req.me = { role: "admin" };
      next();
    },
    fail: (res: any, msg: string, code = 400) => res.status(code).json({ ok: 0, error: msg }),
    getLineup: (_f: any, tid: string) => ({
      formation: "4-3-3",
      starters: (db.players || []).filter((p: any) => p.teamId === tid && p.starter).map((p: any) => p.id),
      bench: (db.players || []).filter((p: any) => p.teamId === tid && !p.starter).map((p: any) => p.id),
      roles: {}, tactics: "", speech: "", training: "",
    }),
  };
  registerCoreConfigModule(srv);
  registerPublicHelpersModule(srv);
  registerTacticsFatigueModule(srv);
  registerTmUtilsModule(srv);
  registerMatchEngineModule(srv);
  if (app) {
    registerClubOpsModule(app, srv);
    registerAdminCoreModule(app, srv);
  }
  return srv;
}

export function buildEngineAndRegressionSuites(): DiagnosticSuiteDef[] {
  return [
    {
      id: "match_engine_fixes",
      title: "Движок матчей и защита от сбоев",
      description: "JSON-схемы Gemini, обрезка MAX_TOKENS, бисекция таймов, MIN_MATCH_PLAYERS=11, отделение техпоражений и reclaim зависших матчей.",
      checks: [
        {
          name: "parseJSON отклоняет обрезанный JSON вместо частичного _repaired",
          run: () => {
            const srv = buildEngineHarness({ settings: { season: "2026/27" }, teams: [], players: [], fixtures: [] });
            const truncated = '{"events":[{"min":1,"sec":0,"team":"home","type":"kickoff","players":[],"text":"Начали!"},{"min":12,"sec":4,"team":"home"';
            assert.throws(() => srv.parseJSON(truncated), /не-JSON/);
          },
        },
        {
          name: "callProv для gemini-4-* задаёт maxOutputTokens и прерывается на MAX_TOKENS",
          run: async () => {
            const originalFetch = globalThis.fetch;
            const seenBodies: any[] = [];
            globalThis.fetch = (async (_url: any, init: any) => {
              seenBodies.push(init?.body ? JSON.parse(String(init.body)) : null);
              return new Response(
                JSON.stringify({
                  candidates: [{ finishReason: "MAX_TOKENS", content: { parts: [{ text: '{"events":[{"min":1' }] } }],
                  usageMetadata: { promptTokenCount: 100, candidatesTokenCount: 4000, totalTokenCount: 4100 },
                }),
                { status: 200, headers: { "content-type": "application/json" } }
              );
            }) as any;
            try {
              const srv = buildEngineHarness({ settings: { season: "2026/27" }, teams: [], players: [], fixtures: [] });
              await assert.rejects(
                () =>
                  srv.callProv({ n: "gemini", key: "k", model: "gemini-4-pro", max: 32768 }, "sys", "user", {
                    json: true, temp: 0.9, max: 2500, schema: srv.buildMatchPeriodResponseSchema({}, 1, 45),
                  }),
                (err: any) => err?.truncated === true && err?.finishReason === "MAX_TOKENS"
              );
              assert.equal(seenBodies.length, 1);
              assert.ok(seenBodies[0]?.generationConfig?.maxOutputTokens >= 4096);
              assert.equal(seenBodies[0]?.generationConfig?.temperature, undefined);
              assert.ok(seenBodies[0]?.generationConfig?.responseSchema);
            } finally {
              globalThis.fetch = originalFetch;
            }
          },
        },
        {
          name: "Схемы buildMatchPeriodResponseSchema содержат properties на всех object-узлах",
          run: () => {
            const srv = buildEngineHarness({ settings: { season: "2026/27" }, teams: [], players: [], fixtures: [] });
            const schema1 = srv.buildMatchPeriodResponseSchema({ matchFormat: { totalMinutes: 90, breakMinutes: [45] }, supportsVar: true }, 1, 45);
            const schema2 = srv.buildMatchPeriodResponseSchema({ matchFormat: { totalMinutes: 90, breakMinutes: [45] }, supportsVar: true }, 46, 90);
            const lightSchema = srv.buildMatchLightResponseSchema(true);
            const assertObjProps = (node: any, p = "$") => {
              if (!node || typeof node !== "object") return;
              if (node.type === "object") {
                assert.ok(node.properties && Object.keys(node.properties).length > 0, `Empty properties at ${p}`);
                for (const [k, v] of Object.entries(node.properties)) assertObjProps(v, `${p}.${k}`);
              } else if (node.type === "array" && node.items) {
                assertObjProps(node.items, `${p}[]`);
              }
            };
            assertObjProps(schema1);
            assertObjProps(schema2);
            assertObjProps(lightSchema);
            assert.equal(schema2.properties.state_at_end.properties.energy_spent.type, "array");
          },
        },
        {
          name: "genPeriod бисектит отрезок [1,45] при MAX_TOKENS и нормализует energy_spent",
          run: async () => {
            const calls: Array<{ schema: any; prompt: string }> = [];
            const srv = buildEngineHarness(
              { settings: { season: "2026/27" }, teams: [], players: [], fixtures: [] },
              {
                hasLLM: () => true,
                buildUser: (_ctx: any, a: number, b: number) => `period:${a}-${b}`,
                llmJSON: async (_sys: string, user: string, opts: any) => {
                  calls.push({ schema: opts.schema, prompt: user });
                  if (user === "period:1-45") throw Object.assign(new Error("MAX_TOKENS"), { truncated: true, finishReason: "MAX_TOKENS" });
                  if (user === "period:1-23") {
                    return {
                      events: [
                        { min: 1, sec: 0, team: "none", type: "kickoff", players: [], text: "Стартовый свисток" },
                        { min: 10, sec: 15, team: "home", type: "pass", players: [], text: "Контроль мяча" },
                        { min: 18, sec: 40, team: "away", type: "foul", players: [], text: "Фол" },
                      ],
                      digest: ["Первый отрезок"],
                      state_at_end: { momentum_note: "Ровный старт" },
                    };
                  }
                  return {
                    events: [
                      { min: 27, sec: 12, team: "home", type: "corner", players: [], text: "Угловой" },
                      { min: 35, sec: 5, team: "away", type: "pass", players: [], text: "Атака" },
                      { min: 45, sec: 0, team: "none", type: "halftime", players: [], text: "Перерыв" },
                    ],
                    digest: ["Второй отрезок"],
                    state_at_end: { momentum_note: "К перерыву", energy_spent: [{ playerName: "Иван Петров", spent: 22, reason: "Прессинг" }] },
                  };
                },
              }
            );
            const seg = await srv.genPeriod(1, 45, {
              fid: "fx_t", compId: "rpl", matchFormat: { totalMinutes: 90, breakMinutes: [45] }, supportsVar: true,
              names: {}, pos: {}, pidSide: {}, pidTeam: {},
              sides: { home: { id: "t1", name: "Клуб 1" }, away: { id: "t2", name: "Клуб 2" } },
              lineup: { home: { starters: [], bench: [] }, away: { starters: [], bench: [] } },
              roles: { home: {}, away: {} },
            }, [], "");
            assert.deepEqual(calls.map((c) => c.prompt), ["period:1-45", "period:1-23", "period:24-45"]);
            assert.equal(seg.events.length, 6);
            const canonical = srv.extractCanonicalMatchPayload({
              events: [], digest: ["Итог"],
              state_at_end: { momentum_note: "Финиш", energy_spent: [{ playerName: "Иван Петров", spent: 25, reason: "Рывки" }] },
            });
            assert.deepEqual(canonical.stateAtEnd.energy_spent, { "Иван Петров": { spent: 25, reason: "Рывки" } });
          },
        },
        {
          name: "fixLineup не создаёт фейковых ботов и честно помечает missingGk/insufficientPlayers",
          run: () => {
            const db: any = {
              settings: { season: "2026/27" },
              teams: [{ id: "t1", name: "Клуб Малый", comp: "rpl", hasOwner: false }],
              players: [makePlayer("p1", "t1", "Полевой Один", "ЦЗ")],
              squads: {}, tactics: {}, lineups: {},
              fixtures: [{ id: "fx1", comp: "rpl", home: "t1", away: "t2", date: "2026-09-10", time: "19:00", status: "scheduled" }],
            };
            const fixed = buildEngineHarness(db).fixLineup({ formation: "4-3-3", starters: ["p1"], bench: [] }, "t1", db.fixtures[0], false);
            assert.deepEqual(fixed.starters, ["p1"]);
            assert.equal(fixed.insufficientPlayers, true);
            assert.equal(fixed.hasRealGk, false);
            assert.equal(fixed.missingGk, true);
          },
        },
        {
          name: "buildCtx блокирует матч 1-против-11 без вызова LLM",
          run: async () => {
            let llmCalls = 0;
            const db: any = {
              settings: { season: "2026/27" },
              teams: [{ id: "t_home", name: "Краснодар", comp: "rpl", hasOwner: false }, { id: "t_away", name: "Оренбург", comp: "rpl", hasOwner: false }],
              players: [makePlayer("hk1", "t_home", "Один Полевой", "ЦП"), ...makeRoster("t_away", 12, true)],
              squads: {}, tactics: {}, lineups: {}, staff: [],
              fixtures: [{ id: "fx_1v11", comp: "rpl", season: "2026/27", home: "t_home", away: "t_away", date: "2026-09-10", time: "19:00", status: "scheduled" }],
            };
            const srv = buildEngineHarness(db, { llmJSON: async () => { llmCalls++; return {}; } });
            await assert.rejects(() => srv.buildCtx(db.fixtures[0]), (err: any) => err?.systemUnready === true && err?.status === 400);
            assert.equal(llmCalls, 0);
          },
        },
        {
          name: "Разделение пустой БД и техпоражения 0:3 в очереди enqueue",
          run: () => {
            const db: any = {
              settings: { season: "2026/27", techDefeatComps: ["rpl"] },
              teams: [{ id: "t_zenit", name: "Зенит", comp: "rpl", hasOwner: true }, { id: "t_ready", name: "Спартак", comp: "rpl", hasOwner: true }],
              players: [...makeRoster("t_ready", 13, true)],
              squads: {}, lineups: {}, tactics: {},
              fixtures: [{ id: "fx_nodb", comp: "rpl", season: "2026/27", home: "t_zenit", away: "t_ready", date: "2020-01-01", time: "19:00", status: "scheduled" }],
            };
            const srv = buildEngineHarness(db);
            srv.enqueue("fx_nodb", false, false);
            assert.equal(srv.techDefeats.length, 0);
            assert.equal(db.fixtures[0].status, "scheduled");
            assert.equal(db.fixtures[0].noAuto, true);
            assert.match(db.fixtures[0].err, /нет данных\/игроков в БД/i);

            db.players.push(...makeRoster("t_zenit", 13, true));
            db.squads.t_ready = db.players.filter((p: any) => p.teamId === "t_ready").map((p: any) => p.id);
            db.lineups["fx_nodb:t_ready"] = { formation: "4-3-3", starters: db.squads.t_ready.slice(0, 11), bench: [] };
            db.awayLogistics = { "fx_nodb:t_ready": { confirmedAt: Date.now(), mode: "plane" } };
            db.fixtures[0].noAuto = false;
            db.fixtures[0].err = "";
            srv.enqueue("fx_nodb", false, false);
            assert.equal(srv.techDefeats.length, 1);
            assert.equal(db.fixtures[0].status, "done");
            assert.equal(db.fixtures[0].hg, 0);
            assert.equal(db.fixtures[0].ag, 3);
          },
        },
        {
          name: "reclaimStaleMatches возвращает зависшие queued и generating матчи",
          run: () => {
            const now = Date.now();
            const db: any = {
              settings: { season: "2026/27" },
              teams: [{ id: "t1", name: "Клуб 1", comp: "rpl" }, { id: "t2", name: "Клуб 2", comp: "rpl" }],
              players: [],
              fixtures: [
                { id: "fx_q", comp: "rpl", home: "t1", away: "t2", status: "queued", _ownerAt: now - 1000 },
                { id: "fx_g", comp: "rpl", home: "t1", away: "t2", status: "generating", _genToken: "dead_token", _ownerId: "inst_diag_1", _ownerAt: now - 300_000 },
              ],
            };
            const reclaimed = buildEngineHarness(db).reclaimStaleMatches(now);
            assert.equal(reclaimed, 2);
            assert.equal(db.fixtures[0].status, "scheduled");
            assert.equal(db.fixtures[1].status, "scheduled");
            assert.equal(db.fixtures[1]._genToken, null);
          },
        },
      ],
    },
    {
      id: "club_audit_e2e",
      title: "E2E-аудит управления клубом",
      description: "Роли штаба и свободные тренеры, лимиты VLF Банка в премиях/выездах, Community Hub/цели и влияние психологии на движок.",
      checks: [
        {
          name: "Роли set_pieces/attack, числовая репутация тренеров и пул свободных агентов",
          run: () => {
            const db: any = { staff: [], settings: {}, teams: [{ id: "t1", name: "Спартак", comp: "rpl" }] };
            const srv = makeMinimalAuditCtx(db);
            assert.equal(srv.STAFF_ROLES.set_pieces.title, "Тренер по стандартам");
            assert.equal(srv.STAFF_ROLES.attack.title, "Тренер по атаке");
            const head = srv.generateClubStaff("t1", "Спартак", "rpl").find((s: any) => s.role === "head");
            assert.ok(head && typeof head.reputation === "number" && head.reputation >= 50 && head.reputation <= 100);
            assert.ok(srv.ensureFreeAgentStaffPool(db) >= 8);
            assert.equal(srv.ensureFreeAgentStaffPool(db), 0);
            assert.equal(srv.ensureFreeAgentStaffPool({ staff: [], settings: { noAutoStaff: true }, teams: [] }), 0);
          },
        },
        {
          name: "Лимиты VLF Банка блокируют перерасход в премиях и выездной логистике",
          run: async () => {
            const db: any = {
              teams: [
                { id: "t1", name: "Спартак", city: "Москва", comp: "rpl", budget: 10_000_000, stadium: "Лукойл Арена" },
                { id: "t2", name: "Зенит", city: "Санкт-Петербург", comp: "rpl", budget: 10_000_000, stadium: "Газпром Арена" },
              ],
              players: [{ id: "p1", name: "Манфред Угальде", pos: "ЦФ", teamId: "t1", available: true }],
              fixtures: [{ id: "fx1", comp: "rpl", season: "2026/27", home: "t2", away: "t1", date: "2099-09-10", time: "19:00", status: "scheduled" }],
              matchBonuses: {}, awayLogistics: {}, budgetHistory: [], clubNotifications: [], clubCamps: {},
            };
            ensureClubBankStore(db, "t1");
            db.clubBank.t1 = { spendingLimits: { transfers: 500_000, logistics: 5_000, bonuses: 100_000 } };
            assert.equal(checkBankSpendingLimit(db, "t1", "transfers", 750_000).ok, false);

            const bonusCtx: MatchBonusContext = {
              getDb: () => db, save: () => {}, S: () => "2026/27", uid: () => "u_b1",
              team: (id) => db.teams.find((t: any) => t.id === id) || null,
              tn: (id) => db.teams.find((t: any) => t.id === id)?.name || id,
              player: (id) => db.players.find((p: any) => p.id === id) || null,
              squadOf: (tid) => db.players.filter((p: any) => p.teamId === tid),
              loanPoolFor: () => [],
              fx: (id) => db.fixtures.find((f: any) => f.id === id) || null,
              isIntraSquad: () => false,
              realAt: (f: any) => new Date(`${f?.date || "2099-09-10"}T${f?.time || "19:00"}:00Z`),
              compName: () => "РПЛ", tg: () => {},
              needClub: (req: any, _res: any, next: any) => { req.tid = "t1"; next(); },
              fail: (res: any, msg: string, code = 400) => res.status(code).json({ ok: 0, error: msg }),
            };
            assert.equal(saveMatchBonusRecord(bonusCtx, "fx1", "t1", { teamBonus: { enabled: true, condition: "win", amount: 250_000 }, playerBonuses: [] }).ok, false);
            assert.equal(saveMatchBonusRecord(bonusCtx, "fx1", "t1", { teamBonus: { enabled: true, condition: "win", amount: 80_000 }, playerBonuses: [] }).ok, true);
            assert.equal(saveMatchBonusRecord(bonusCtx, "fx1", "t1", { teamBonus: { enabled: true, condition: "win", amount: 300_000 }, playerBonuses: [] }, { byAdmin: true }).ok, true);

            const app = express();
            app.use(express.json());
            const logCtx: AwayLogisticsServerContext = {
              getDb: () => db, save: () => {}, S: () => "2026/27", uid: () => "u_l1",
              team: bonusCtx.team, tn: bonusCtx.tn, teamLogo: () => "", fx: bonusCtx.fx, pubFx: (f: any) => f,
              isIntraSquad: () => false, isFinalMatch: () => false,
              realAt: (f: any) => new Date(`${f?.date || "2099-09-10"}T${f?.time || "19:00"}:00Z`),
              compName: () => "РПЛ", isClubOwned: () => true,
              needClub: (req: any, _res: any, next: any) => { req.tid = "t1"; req.me = { role: "club" }; next(); },
              fail: bonusCtx.fail, hasLLM: () => false,
            };
            registerAwayLogisticsRoutes(app, logCtx);
            await withIsolatedServer(app, async (base) => {
              const rBlocked = await fetch(`${base}/api/club/logistics/save`, {
                method: "POST", headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ fixtureId: "fx1", selection: { transport: "flight_charter", delegation: "vip_media", hotel: "resort_5", arrival: "minus_36h" } }),
              });
              assert.equal(rBlocked.status, 400);
              db.clubBank.t1.spendingLimits.logistics = 500_000;
              const rOk = await fetch(`${base}/api/club/logistics/save`, {
                method: "POST", headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ fixtureId: "fx1", selection: { transport: "rail_vip", hotel: "chain_4", arrival: "minus_24h" } }),
              });
              assert.equal(rOk.status, 200);
            });
          },
        },
        {
          name: "Community Hub находит coachName, а уведомления целей содержат message",
          run: () => {
            const db: any = {
              teams: [{ id: "t1", name: "Спартак", city: "Москва", comp: "rpl", budget: 12_000_000, reputation: 80 }],
              players: [{ id: "p1", name: "Барко", pos: "АП", teamId: "t1", rating: 82 }],
              staff: [{ id: "s1", teamId: "t1", role: "head", name: "Хуан Карседо", age: 52 }],
              fixtures: [], clubNotifications: [], boardGoals: {},
              leagueTable: [{ id: "t1", p: 30, pts: 64, gf: 55, ga: 24, w: 20, d: 4, l: 6 }],
            };
            const stCtx: StadiumActivitiesServerContext = {
              getDb: () => db, save: () => {}, S: () => "2026/27", uid: () => "st_1",
              team: (id) => db.teams.find((t: any) => t.id === id) || null,
              tn: (id) => db.teams.find((t: any) => t.id === id)?.name || id,
              teamLogo: () => "", fx: () => null, pubFx: (f: any) => f, isIntraSquad: () => false, isFinalMatch: () => false,
              realAt: () => new Date("2026-08-20T19:00:00Z"), compName: () => "РПЛ", isClubOwned: () => true,
              needClub: (_req: any, _res: any, next: any) => next(), admin: (_req: any, _res: any, next: any) => next(),
              fail: (res, msg, code = 400) => res.status(code).json({ ok: 0, error: msg }),
              getCoachForTeam: (tid) => db.staff.find((s: any) => s.teamId === tid && s.role === "head") || null,
              findStadiumForTeam: () => ({ id: "st1", name: "Лукойл Арена", capacity: 45360 }),
              findStadiumById: () => ({ id: "st1", name: "Лукойл Арена", capacity: 45360 }),
              resolveFixtureStadiumId: () => "st1",
              getMatchOfTheTourInfo: () => ({ isMatchOfTheTour: false, reason: "", manual: null }),
              table: () => db.leagueTable, playersOfTeam: (tid) => db.players.filter((p: any) => p.teamId === tid),
              getCurrentGameDate: () => "2026-08-20",
            };
            assert.equal(getClubCommunityHub(stCtx, "t1")?.coachName, "Хуан Карседо");
            const bgCtx: BoardGoalsContext = {
              getDb: () => db, save: () => {}, S: () => "2026/27", uid: () => "bg_1",
              team: stCtx.team, tn: stCtx.tn, teamLogo: () => "", compName: () => "РПЛ",
              table: () => db.leagueTable, seasonFx: () => db.fixtures || [],
              needClub: (_req: any, _res: any, next: any) => next(), admin: (_req: any, _res: any, next: any) => next(),
              fail: stCtx.fail, getFinesSummary: () => ({ finesCount: 0, totalFinesRub: 0, totalFinesEur: 0 }),
              getInitialBudgetForTeam: () => 12_000_000,
            };
            assert.equal(settleClubBoardGoals(bgCtx, "t1", { force: true }).ok, true);
            assert.ok(db.clubNotifications[0]?.message && db.clubNotifications[0].message.length > 5);
          },
        },
        {
          name: "Психология раздевалки влияет на Light-профиль, дисциплину и AI-промпт",
          run: async () => {
            const db: any = {
              teams: [
                { id: "t_calm", name: "Спокойный ФК", city: "Москва", comp: "rpl", hasOwner: true, reputation: 76, budget: 8_000_000, stadium: "Арена 1" },
                { id: "t_chaos", name: "Кризис ФК", city: "Москва", comp: "rpl", hasOwner: true, reputation: 76, budget: 8_000_000, stadium: "Арена 2" },
              ],
              players: [
                { id: "pc1", name: "Иван Спокойный", pos: "ЦФ", teamId: "t_calm", starter: true, ovr: 76, rating: 76, available: true },
                { id: "pc2", name: "Павел Надежный", pos: "ЦЗ", teamId: "t_calm", starter: true, ovr: 75, rating: 75, available: true },
                ...Array.from({ length: 9 }, (_, i) => ({ id: `pc_ex_${i}`, name: `Игрок Спокойный ${i + 3}`, pos: i === 0 ? "ВР" : i < 4 ? "ЦЗ" : i < 7 ? "ЦП" : "ПВ", teamId: "t_calm", starter: true, ovr: 75, rating: 75, available: true })),
                { id: "px1", name: "Бунтарь Форвард", pos: "ЦФ", teamId: "t_chaos", starter: true, ovr: 76, rating: 76, character: "Вспыльчивый", available: true },
                { id: "px2", name: "Обиженный Капитан", pos: "ЦЗ", teamId: "t_chaos", starter: true, ovr: 75, rating: 75, available: true },
                ...Array.from({ length: 9 }, (_, i) => ({ id: `px_ex_${i}`, name: `Игрок Кризис ${i + 3}`, pos: i === 0 ? "ВР" : i < 4 ? "ЦЗ" : i < 7 ? "ЦП" : "ПВ", teamId: "t_chaos", starter: true, ovr: 75, rating: 75, available: true })),
              ],
              staff: [
                { id: "sc1", name: "Прагматик", role: "head", teamId: "t_calm", reputation: 78, temperament: "Спокойный" },
                { id: "sx1", name: "Валерий Карпин", role: "head", teamId: "t_chaos", reputation: "Высокая" },
              ],
              ownerProfiles: { "club:t_calm": { displayName: "Гендир 1" }, "club:t_chaos": { displayName: "Гендир 2" } },
              playerRelationships: {},
              playerMorale: { pc1: { bonusDelta: 22 }, pc2: { bonusDelta: 20 }, px1: { coachFriction: 75, bonusDelta: -18 }, px2: { bonusDelta: -22 } },
              clubFavoritePlayers: {}, clubFanRatings: {}, clubNotifications: [], staffOffers: [],
              fixtures: [{ id: "fx_test", comp: "rpl", season: "2026/27", home: "t_calm", away: "t_chaos", date: "2026-09-01", time: "19:30", status: "scheduled" }],
              derbies: [],
              referees: [{ name: "Мягкий Судья", bio: "Либеральный арбитр", matches: 10, yellows: 24, reds: 0 }],
            };
            const srv = makeMinimalAuditCtx(db);
            srv.getCoachForTeam = (tid: string) => {
              const s = db.staff.find((x: any) => x.teamId === tid && x.role === "head");
              return tid === "t_chaos" ? { ...s, reputation: 82, temperament: "Вспыльчивый и принципиальный", styleTitle: "Агрессивный прессинг" } : s;
            };
            const relCtx: RelationshipsContext = {
              getDb: () => db, save: () => {}, S: () => "2026/27", uid: srv.uid,
              team: srv.team, tn: srv.tn, teamLogo: () => "", player: srv.player, rosterOf: srv.rosterOf, squadOf: srv.squadOf,
              getCoachForTeam: srv.getCoachForTeam, isClubOwned: () => true, isAvail: srv.isAvail,
              getTransferWindowState: () => ({ windowId: "2026/27_w1", isOpen: true }), getCurrentGameDate: () => "2026-09-01",
              ensureOwnerProfile: (key, hint) => (db.ownerProfiles[key] ||= { displayName: hint || "Гендир" }),
              needClub: (_req, _res, next) => next(), fail: (res, msg, code = 400) => res.status(code).json({ ok: 0, error: msg }),
              cleanTxt: (v) => String(v || "").trim(), compName: (id) => id.toUpperCase(),
            };
            const dramaCtx: ClubDramaContext = {
              getDb: () => db, save: () => {}, S: () => "2026/27", uid: srv.uid,
              todayMsk: () => "2026-09-01", getCurrentGameDate: () => "2026-09-01",
              team: srv.team, tn: srv.tn, teamLogo: () => "", player: srv.player, rosterOf: srv.rosterOf, squadOf: srv.squadOf,
              getCoachForTeam: srv.getCoachForTeam, isClubOwned: () => true, isAvail: srv.isAvail,
              cleanTxt: relCtx.cleanTxt, compName: relCtx.compName, needClub: relCtx.needClub, fail: relCtx.fail,
              getRelationshipsCtx: () => relCtx,
            };
            const moraleCtx: PlayerMoraleContext = {
              getDb: () => db, save: () => {}, S: () => "2026/27", team: srv.team, tn: srv.tn,
              player: srv.player, squadOf: srv.squadOf, rosterOf: srv.rosterOf, getMatch: () => null, table: () => [],
              ageOfPlayer: () => 25, isAvail: srv.isAvail, getCoachForTeam: srv.getCoachForTeam,
              getTransferWindowState: relCtx.getTransferWindowState, needClub: relCtx.needClub, fail: relCtx.fail,
              cleanTxt: relCtx.cleanTxt, compName: relCtx.compName,
            };
            db.clubConflicts = [{ id: "cf1", teamId: "t_chaos", axis: "player_coach", severity: "critical", tension: 82, title: "Ссора", summary: "Ссора", reasonTags: ["Разлад"], playerId: "px1", playerName: "Бунтарь Форвард", status: "active", createdAt: "2026-09-01T10:00:00Z", updatedAt: "2026-09-01T10:00:00Z" }];
            db.clubScandals = [{ id: "sc1", teamId: "t_chaos", category: "locker_explosion", severity: "explosive", title: "Разлад в раздевалке", summary: "Раскол", tags: ["Раздевалка"], involvedPlayerIds: ["px1", "px2"], involvedPlayerNames: ["Бунтарь Форвард", "Обиженный Капитан"], coachName: "Валерий Карпин", directorName: "Гендир 2", status: "active", createdAt: "2026-09-01T10:00:00Z", updatedAt: "2026-09-01T10:00:00Z" }];
            recordKeyPlayerSaleDramaImpact(dramaCtx, "t_chaos", { id: "sold_star", name: "Звезда", starter: true, ovr: 82 });
            assert.ok((getClubDramaSnapshot(dramaCtx, "t_chaos").coachPressure?.breakdown.temperamentMult || 0) > 1.1);
            db.coachPressures.t_chaos.lossStreak = 4;
            db.coachPressures.t_chaos.winlessStreak = 5;
            db.coachPressures.t_chaos.heavyLossPoints = 10;
            assert.equal(getClubDramaSnapshot(dramaCtx, "t_chaos").coachPressure?.status, "brink");

            const psyCalm = buildTeamMatchPsychologyImpact(dramaCtx, moraleCtx, "t_calm", { starters: ["pc1", "pc2"], bench: [] });
            const psyChaos = buildTeamMatchPsychologyImpact(dramaCtx, moraleCtx, "t_chaos", { starters: ["px1", "px2"], bench: [] });
            assert.ok(psyCalm.powerMod > 0 && psyChaos.powerMod <= -0.4 && psyChaos.tensionLevel >= 70);

            srv.getDramaCtx = () => dramaCtx;
            srv.getMoraleCtx = () => moraleCtx;
            srv.getLogisticsCtx = () => ({ getDb: () => db, S: () => "2026/27", team: srv.team, tn: srv.tn, teamLogo: () => "", fx: srv.fx, pubFx: (f: any) => f, isIntraSquad: () => false, isFinalMatch: () => false, realAt: srv.realAt, compName: () => "РПЛ" });
            srv.getBonusesCtx = () => ({ getDb: () => db, S: () => "2026/27", team: srv.team, tn: srv.tn, fx: srv.fx, player: srv.player, squadOf: srv.squadOf, loanPoolFor: () => [], isIntraSquad: () => false, isFinalMatch: () => false });
            srv.getStadiumActCtx = () => ({ getDb: () => db, S: () => "2026/27", team: srv.team, tn: srv.tn, teamLogo: () => "", fx: srv.fx, pubFx: (f: any) => f, isClubOwned: () => true, isIntraSquad: () => false, isFinalMatch: () => false, compName: () => "РПЛ", realAt: srv.realAt, hasLLM: () => false, findStadiumForTeam: () => ({ id: "st1", name: "Арена 1", capacity: 35000 }), findStadiumById: () => ({ id: "st1", name: "Арена 1", capacity: 35000 }), resolveFixtureStadiumId: () => "st1", getMatchOfTheTourInfo: () => ({ isMatchOfTheTour: false, reason: "" }), table: () => [], playersOfTeam: srv.rosterOf, getCoachForTeam: srv.getCoachForTeam, getCurrentGameDate: () => "2026-09-01" });
            srv.assignFormationSlots = () => ({ entries: [] });
            srv.getLineup = (_f: any, tid: string) => ({
              formation: "4-3-3",
              starters: tid === "t_calm" ? ["pc1", "pc2", ...Array.from({ length: 9 }, (_, i) => `pc_ex_${i}`)] : ["px1", "px2", ...Array.from({ length: 9 }, (_, i) => `px_ex_${i}`)],
              bench: [], roles: {}, tactics: "", speech: "", training: "",
            });
            srv.getMatch = () => null;
            srv.buildTeamMatchPsychologyImpact = buildTeamMatchPsychologyImpact;
            registerTacticsFatigueModule(srv);
            registerMatchEngineModule(srv);

            const ctxBuilt = await srv.buildCtx(db.fixtures[0]);
            const disc = buildDisciplinaryProfile(ctxBuilt, false, false, false);
            assert.notEqual(disc.tier, "calm");
            const profWithPsy = srv.computeLightMatchProfile(ctxBuilt);
            const profWithoutPsy = srv.computeLightMatchProfile({ ...ctxBuilt, psychology: { home: null, away: null } });
            assert.ok(profWithPsy.powH > profWithoutPsy.powH);
            assert.ok(profWithPsy.powA < profWithoutPsy.powA);
            assert.match(srv.buildUser(ctxBuilt, 1, 90, null, [], "light"), /5\.1\. ПСИХОЛОГИЯ/);
          },
        },
      ],
    },
    {
      id: "audit_regression",
      title: "Регрессии аудита и безопасности",
      description: "Модерация смены гражданства/позиций и лимит легионеров, влияние всего штаба на AI, лимиты банка в сборах/турнирах/стадионе, приветствие /start.",
      checks: [
        {
          name: "Запрет обхода гражданства/позиций клубом + модерация админом и лимит легионеров РПЛ",
          run: async () => {
            const players: any[] = [];
            for (let i = 1; i <= 12; i++) players.push({ id: `leg_${i}`, teamId: "t1", name: `Легионер ${i}`, pos: "ЦП", nation: "Бразилия", altPositions: [] });
            players.push({ id: "rus_1", teamId: "t1", name: "Иван Петров", pos: "ЦЗ", nation: "Россия", altPositions: [] });
            players.push({ id: "bra_1", teamId: "t1", name: "Жоао Силва", pos: "АП", nation: "Бразилия", altPositions: ["ЛВ"] });
            const db: any = {
              settings: { season: "2026/27" },
              teams: [{ id: "t1", name: "Тест ФК", comp: "rpl", city: "Москва" }],
              players, squads: { t1: players.map((p) => p.id) },
              squadEditRequests: [], clubNotifications: [], staff: [], staffRoles: [], staffDiscipline: {}, fixtures: [],
            };
            const app = express();
            app.use(express.json());
            buildFullRegressionSrv(db, app);
            await withIsolatedServer(app, async (base) => {
              const natBody: any = await (await fetch(`${base}/api/club/squad/nation`, {
                method: "POST", headers: { "Content-Type": "application/json", "x-test-role": "club", "x-test-tid": "t1" },
                body: JSON.stringify({ playerId: "bra_1", nation: "Россия" }),
              })).json();
              assert.equal(natBody.pendingApproval, true);
              assert.equal(db.players.find((p: any) => p.id === "bra_1").nation, "Бразилия");

              const dupRes = await fetch(`${base}/api/club/squad/nation`, {
                method: "POST", headers: { "Content-Type": "application/json", "x-test-role": "club", "x-test-tid": "t1" },
                body: JSON.stringify({ playerId: "bra_1", nation: "Россия" }),
              });
              assert.equal(dupRes.status, 400);

              const posBody: any = await (await fetch(`${base}/api/club/squad/positions`, {
                method: "POST", headers: { "Content-Type": "application/json", "x-test-role": "club", "x-test-tid": "t1" },
                body: JSON.stringify({ playerId: "bra_1", pos: "ЦФ", altPositions: ["ЛВ", "ПВ"] }),
              })).json();
              assert.equal(posBody.pendingApproval, true);
              await fetch(`${base}/api/club/squad/edit-cancel`, {
                method: "POST", headers: { "Content-Type": "application/json", "x-test-role": "club", "x-test-tid": "t1" },
                body: JSON.stringify({ requestId: posBody.request.id }),
              });

              const posBody2: any = await (await fetch(`${base}/api/club/squad/positions`, {
                method: "POST", headers: { "Content-Type": "application/json", "x-test-role": "club", "x-test-tid": "t1" },
                body: JSON.stringify({ playerId: "bra_1", pos: "ЦФ", altPositions: ["ЛВ"] }),
              })).json();
              const admList: any = await (await fetch(`${base}/api/admin/squad-edit-requests`, { headers: { "x-test-role": "admin" } })).json();
              assert.equal(admList.pending.length, 2);

              await fetch(`${base}/api/admin/squad-edit-request/respond`, {
                method: "POST", headers: { "Content-Type": "application/json", "x-test-role": "admin" },
                body: JSON.stringify({ requestId: natBody.request.id, action: "reject", reason: "Нет паспорта РФ" }),
              });
              assert.equal(db.players.find((p: any) => p.id === "bra_1").nation, "Бразилия");

              await fetch(`${base}/api/admin/squad-edit-request/respond`, {
                method: "POST", headers: { "Content-Type": "application/json", "x-test-role": "admin" },
                body: JSON.stringify({ requestId: posBody2.request.id, action: "approve" }),
              });
              assert.equal(db.players.find((p: any) => p.id === "bra_1").pos, "ЦФ");

              const rusReq: any = await (await fetch(`${base}/api/club/squad/nation`, {
                method: "POST", headers: { "Content-Type": "application/json", "x-test-role": "club", "x-test-tid": "t1" },
                body: JSON.stringify({ playerId: "rus_1", nation: "Аргентина" }),
              })).json();
              const rusBlock = await fetch(`${base}/api/admin/squad-edit-request/respond`, {
                method: "POST", headers: { "Content-Type": "application/json", "x-test-role": "admin" },
                body: JSON.stringify({ requestId: rusReq.request.id, action: "approve" }),
              });
              assert.equal(rusBlock.status, 400);

              const admDirect: any = await (await fetch(`${base}/api/club/squad/nation`, {
                method: "POST", headers: { "Content-Type": "application/json", "x-test-role": "admin", "x-test-tid": "t1" },
                body: JSON.stringify({ playerId: "bra_1", nation: "Армения" }),
              })).json();
              assert.equal(admDirect.pendingApproval, false);
              assert.equal(db.players.find((p: any) => p.id === "bra_1").nation, "Армения");
            });
          },
        },
        {
          name: "Динамический вклад всех ролей штаба (включая кастомные) в усталость, движок и AI-промпт",
          run: async () => {
            const eliteStaff = [
              { id: "sh1", teamId: "t_elite", role: "head", name: "Элитный Тренер", age: 52, reputation: 92, verified: true, bio: "Системный прессинг", specialty: "Высокий прессинг" },
              { id: "sa1", teamId: "t_elite", role: "assistant", name: "Сильный Ассистент", age: 45, reputation: 86, verified: true, bio: "Разбор соперников", specialty: "Компактность линий" },
              { id: "sg1", teamId: "t_elite", role: "gk", name: "Тренер Вратарей Про", age: 49, reputation: 88, verified: true, bio: "Игра на выходах", specialty: "Вратарская школа" },
              { id: "sf1", teamId: "t_elite", role: "fitness", name: "Топ Физрук", age: 43, reputation: 90, verified: true, bio: "Восстановление", specialty: "Скоростная выносливость" },
              { id: "sd1", teamId: "t_elite", role: "doctor", name: "Профессор Медицины", age: 55, reputation: 91, verified: true, bio: "Биохимический контроль", specialty: "Реабилитация и восстановление" },
              { id: "sp1", teamId: "t_elite", role: "set_pieces", name: "Мастер Стандартов", age: 41, reputation: 87, verified: true, bio: "Угловые и штрафные", specialty: "Угловые и штрафные" },
              { id: "sat1", teamId: "t_elite", role: "attack", name: "Тренер Атаки", age: 44, reputation: 88, verified: true, bio: "Завершение атак", specialty: "Реализация моментов" },
              { id: "san1", teamId: "t_elite", role: "analyst", name: "Видеоаналитик xG", age: 38, reputation: 85, verified: true, bio: "Анализ xG", specialty: "xG-аналитика и видеоразбор" },
              { id: "c_psy", teamId: "t_elite", role: "c_psych", roleTitle: "Спортивный психолог", name: "Доктор Ментальности", age: 46, reputation: 84, verified: true, bio: "Сплочённость", specialty: "Психология и мотивация", brief: "Спокойствие в концовках" },
              { id: "c_thr", teamId: "t_elite", role: "c_throwins", roleTitle: "Тренер по аутам", name: "Томас Гроннемарк", age: 48, reputation: 83, verified: true, bio: "Вбрасывания", specialty: "Ауты и стандарты", brief: "Быстрый ввод" },
            ];
            const weakStaff = [
              { id: "wh1", teamId: "t_weak", role: "head", name: "Новичок Тренер", age: 27, reputation: 45, pending: true },
              { id: "wf1", teamId: "t_weak", role: "fitness", name: "Стажёр Физрук", age: 25, reputation: 44, pending: true },
              { id: "wd1", teamId: "t_weak", role: "doctor", name: "Дежурный Фельдшер", age: 26, reputation: 46, pending: true },
            ];
            const impactElite = computeStaffTeamImpact({ staff: eliteStaff });
            const impactWeak = computeStaffTeamImpact({ staff: weakStaff });
            assert.ok(impactElite.recoveryPerDayBonus > impactWeak.recoveryPerDayBonus + 0.5);
            assert.ok(impactElite.powerMod > impactWeak.powerMod + 0.25);
            const impactBanned = computeStaffTeamImpact({ staff: eliteStaff, bannedNames: new Set(["элитный тренер", "топ физрук"]) });
            assert.ok(impactBanned.powerMod < impactElite.powerMod);

            const db: any = {
              settings: { season: "2026/27" },
              teams: [{ id: "t_elite", name: "Элита ФК", comp: "rpl", city: "Москва", reputation: 76 }, { id: "t_weak", name: "Слабый Штаб ФК", comp: "rpl", city: "Москва", reputation: 76 }],
              players: [
                { id: "pe1", teamId: "t_elite", name: "Форвард Элиты", pos: "ЦФ", starter: true, ovr: 75, rating: 75, born: "2000-01-01" },
                { id: "pe2", teamId: "t_elite", name: "Вратарь Элиты", pos: "ВР", starter: true, ovr: 75, rating: 75, born: "2000-01-01" },
                ...Array.from({ length: 9 }, (_, i) => ({ id: `pe_ex_${i}`, teamId: "t_elite", name: `Игрок Элиты ${i + 3}`, pos: i < 4 ? "ЦЗ" : i < 7 ? "ЦП" : "ЛВ", starter: true, ovr: 75, rating: 75, born: "2000-01-01" })),
                { id: "pw1", teamId: "t_weak", name: "Форвард Слабых", pos: "ЦФ", starter: true, ovr: 75, rating: 75, born: "2000-01-01" },
                { id: "pw2", teamId: "t_weak", name: "Вратарь Слабых", pos: "ВР", starter: true, ovr: 75, rating: 75, born: "2000-01-01" },
                ...Array.from({ length: 9 }, (_, i) => ({ id: `pw_ex_${i}`, teamId: "t_weak", name: `Игрок Слабых ${i + 3}`, pos: i < 4 ? "ЦЗ" : i < 7 ? "ЦП" : "ЛВ", starter: true, ovr: 75, rating: 75, born: "2000-01-01" })),
              ],
              staff: [...eliteStaff, ...weakStaff],
              staffRoles: [{ id: "c_psych", teamId: "t_elite", title: "Спортивный психолог", desc: "Ментальная устойчивость" }, { id: "c_throwins", teamId: "t_elite", title: "Тренер по аутам", desc: "Ауты" }],
              fixtures: [
                { id: "fx_prev", comp: "rpl", season: "2026/27", home: "t_elite", away: "t_weak", date: "2026-09-09", time: "19:00", status: "done", st: { players: { pe1: { min: 90, g: 1, sh: 12, tk: 10, ff: 6 }, pw1: { min: 90, g: 0, sh: 12, tk: 10, ff: 6 } } } },
                { id: "fx_next", comp: "rpl", season: "2026/27", home: "t_elite", away: "t_weak", date: "2026-09-10", time: "19:00", refereeName: "Арбитр Тест", status: "scheduled" },
              ],
              staffDiscipline: {}, derbies: [],
              lineups: {
                "fx_next:t_elite": { formation: "4-3-3", starters: ["pe2", "pe1", ...Array.from({ length: 9 }, (_, i) => `pe_ex_${i}`)], bench: [], roles: {}, tactics: "", speech: "", training: "" },
                "fx_next:t_weak": { formation: "4-3-3", starters: ["pw2", "pw1", ...Array.from({ length: 9 }, (_, i) => `pw_ex_${i}`)], bench: [], roles: {}, tactics: "", speech: "", training: "" },
              },
              savedLineups: {}, tactics: {}, teamTactics: {}, referees: [{ name: "Арбитр Тест", bio: "Ровное судейство", matches: 5, yellows: 15, reds: 0 }],
            };
            const srv = buildFullRegressionSrv(db, express());
            const ctx = await srv.buildCtx(db.fixtures[1]);
            assert.ok(ctx.fatigue.home.pe1.readiness > ctx.fatigue.away.pw1.readiness);
            const prof = srv.computeLightMatchProfile(ctx);
            assert.ok(prof.powH > prof.powA);
            const prompt = srv.buildUser(ctx, 1, 90, null, [], "full");
            for (const name of ["Тренер Вратарей Про", "Мастер Стандартов", "Тренер Атаки", "Видеоаналитик xG", "Доктор Ментальности", "Томас Гроннемарк"]) {
              assert.ok(prompt.includes(name), `Missing specialist in prompt: ${name}`);
            }
          },
        },
        {
          name: "Лимиты VLF Банка в сборах, турнирах, соцпроектах и стадионе",
          run: async () => {
            const db: any = {
              teams: [{ id: "t1", name: "Спартак", city: "Москва", comp: "rpl", budget: 20_000_000, stadium: "Лукойл Арена", reputation: 80 }, { id: "t2", name: "Зенит", city: "Санкт-Петербург", comp: "rpl", budget: 20_000_000, stadium: "Газпром Арена", reputation: 80 }],
              players: [{ id: "p1", name: "Игрок 1", pos: "ЦФ", teamId: "t1", rating: 80, available: true }, { id: "p2", name: "Игрок 2", pos: "ЦП", teamId: "t1", rating: 79, available: true }],
              staff: [{ id: "s1", teamId: "t1", role: "head", name: "Главный Тренер", age: 50 }],
              fixtures: [
                { id: "fx_h", comp: "rpl", season: "2026/27", home: "t1", away: "t2", date: "2099-09-12", time: "19:00", status: "scheduled" },
                { id: "fx_a", comp: "rpl", season: "2026/27", home: "t2", away: "t1", date: "2099-09-19", time: "19:00", status: "scheduled" },
              ],
              trainingCamps: [],
              tournaments: [{ id: "trn_1", compId: "tourn_1", name: "Кубок Юга", country: "Турция", city: "Белек", startDate: "2026-07-05", endDate: "2026-07-12", teamIds: ["t1", "t2"], status: "inviting", invitations: { t1: { teamId: "t1", status: "pending", invitedAt: "2026-06-20T10:00:00Z", travelPlan: null } } }],
              internationalBreaks: [], budgetHistory: [], clubNotifications: [], communityActivities: [], communityPromises: [], communityPendingVisits: {},
              communityTaskQuota: { t1: { completedTimestamps: [], longDone: true, shortDone: true, longWatchedAt: Date.now(), shortWatchedAt: Date.now(), lastAdAt: { community_long: 0, community_short: 0 }, totalCompleted: 0 } },
              stadiumMatchPlans: {},
            };
            ensureClubBankStore(db, "t1");
            db.clubBank.t1.spendingLimits = { transfers: 100_000, logistics: 5_000, bonuses: 10_000, stadium: 2_000 };
            assert.equal(checkBankSpendingLimit(db, "t1", "stadium", 5_000).ok, false);

            const app = express();
            app.use(express.json());
            const campsCtx: CampsTournamentsContext = {
              getDb: () => db, save: () => {}, S: () => "2026/27", uid: () => `u_${Math.random().toString(36).slice(2, 7)}`,
              team: (id) => db.teams.find((t: any) => t.id === id) || null, tn: (id) => db.teams.find((t: any) => t.id === id)?.name || id,
              teamLogo: () => "", player: (id) => db.players.find((p: any) => p.id === id) || null,
              rosterOf: (tid) => db.players.filter((p: any) => p.teamId === tid), squadOf: (tid) => db.players.filter((p: any) => p.teamId === tid),
              getStaffForTeam: (tid) => db.staff.filter((s: any) => s.teamId === tid), isAvail: () => true, unavailText: () => "",
              isClubOwned: () => true, assignReferee: () => {},
              addDays: (iso, delta) => { const d = new Date(`${iso}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + delta); return d.toISOString().slice(0, 10); },
              shuffle: (arr) => [...arr], esc: (s) => String(s ?? ""), compName: () => "РПЛ", getCurrentGameDate: () => "2026-06-25",
              cleanTxt: (v, max = 200) => String(v || "").trim().slice(0, max),
              fail: (res, msg, code = 400) => res.status(code).json({ ok: 0, error: msg }),
              needClub: (req: any, _res: any, next: any) => { req.tid = "t1"; req.me = { role: String(req.headers["x-test-role"] || "club") }; next(); },
              admin: (req: any, _res: any, next: any) => { req.me = { role: "admin" }; next(); },
            };
            const stadiumCtx: StadiumActivitiesServerContext = {
              getDb: () => db, save: () => {}, S: () => "2026/27", uid: () => `st_${Math.random().toString(36).slice(2, 7)}`,
              team: campsCtx.team, tn: campsCtx.tn, teamLogo: () => "", fx: (id) => db.fixtures.find((f: any) => f.id === id) || null,
              pubFx: (f: any) => f, isIntraSquad: () => false, isFinalMatch: () => false,
              realAt: (f: any) => new Date(`${f?.date || "2099-09-12"}T${f?.time || "19:00"}:00Z`), compName: () => "РПЛ",
              isClubOwned: () => true, needClub: campsCtx.needClub, admin: campsCtx.admin, fail: campsCtx.fail,
              getCoachForTeam: (tid) => db.staff.find((s: any) => s.teamId === tid && s.role === "head") || null,
              findStadiumForTeam: () => ({ id: "st1", name: "Лукойл Арена", capacity: 45360 }),
              findStadiumById: () => ({ id: "st1", name: "Лукойл Арена", capacity: 45360 }),
              resolveFixtureStadiumId: () => "st1", getMatchOfTheTourInfo: () => ({ isMatchOfTheTour: false, reason: "", manual: null }),
              table: () => [], playersOfTeam: campsCtx.rosterOf, getCurrentGameDate: () => "2026-06-25",
            };
            registerCampsAndTournamentsRoutes(app, campsCtx);
            registerStadiumActivitiesRoutes(app, stadiumCtx);
            await withIsolatedServer(app, async (base) => {
              const post = (p: string, b: any, role = "club") =>
                fetch(`${base}${p}`, { method: "POST", headers: { "Content-Type": "application/json", "x-test-role": role }, body: JSON.stringify(b) });
              assert.equal((await post("/api/club/camps/book", { city: "Белек", country: "Турция", startDate: "2026-07-01", endDate: "2026-07-04", transport: "flight_charter", hotelTier: "luxury_5", playerIds: ["p1", "p2"] })).status, 400);
              assert.equal((await post("/api/club/tournaments/trn_1/accept", { transport: "flight_charter", hotelTier: "luxury_5", playerIds: ["p1", "p2"] })).status, 400);
              assert.equal((await post("/api/club/camps/book", { city: "Белек", country: "Турция", startDate: "2026-07-01", endDate: "2026-07-04", transport: "flight_charter", hotelTier: "luxury_5", playerIds: ["p1", "p2"] }, "admin")).status, 200);
              assert.equal((await post("/api/club/community/activity", { activityDate: "2026-06-26", venueName: "Детский дом №1", description: "Команда привезла форму, мячи и оплатила ремонт площадки.", aidRub: 500_000, playerIds: ["p1"] })).status, 400);
              assert.equal((await post("/api/club/stadium/plan", { fixtureId: "fx_h", homeTicketPriceRub: 1200, customShowTitle: "Большое шоу", customShowText: "Световое шоу и оркестр", customShowBudgetRub: 1_500_000 })).status, 400);
              assert.equal((await post("/api/club/stadium/away-tickets", { fixtureId: "fx_a", awayBuyoutPct: 100, awayResalePriceRub: 500 })).status, 400);
              db.clubBank.t1.spendingLimits.stadium = 500_000;
              assert.equal((await post("/api/club/stadium/plan", { fixtureId: "fx_h", homeTicketPriceRub: 1200, customShowTitle: "Большое шоу", customShowText: "Световое шоу и оркестр", customShowBudgetRub: 1_500_000 })).status, 200);
            });
          },
        },
        {
          name: "Личное приветствие /start в Telegram-боте, учёт пользователей и дедупликация",
          run: async () => {
            const db: any = { settings: {}, teams: [], players: [], telegramUsers: {} };
            const app = express();
            app.use(express.json());
            const srv: any = {
              app, db, HARDCODED: {}, DEFAULT_GEMINI_PRIMARY_MODEL: "gemini-4-hydrogen",
              syncSecretsFromDisk: () => {}, save: () => {}, esc: (s: any) => String(s ?? ""),
              splitTgText: (t: string) => [t], sleep: async () => {},
              admin: (_req: any, _res: any, next: any) => next(),
              fail: (res: any, msg: string, code = 400) => res.status(code).json({ ok: 0, error: msg }),
            };
            registerTelegramAiModule(app, srv);
            const replies: Array<{ chatId: string; text: string }> = [];
            const nowSec = Math.floor(Date.now() / 1000);
            const sendReply = async (chatId: string, text: string) => { replies.push({ chatId, text }); return { ok: true }; };
            const res1 = await srv.processIncomingTelegramUpdates("test-token", [
              { update_id: 900001, message: { message_id: 1, date: nowSec, chat: { id: 123456789, type: "private" }, from: { id: 123456789, is_bot: false, first_name: "Максим" }, text: "/start" } },
              { update_id: 900002, message: { message_id: 2, date: nowSec, chat: { id: -100999888, type: "supergroup" }, from: { id: 555666777, is_bot: false, first_name: "GroupUser" }, text: "/start" } },
              { update_id: 900003, message: { message_id: 3, date: nowSec, chat: { id: 222333444, type: "private" }, from: { id: 222333444, is_bot: false, first_name: "Алексей" }, text: "Привет!" } },
              { update_id: 900004, message: { message_id: 4, date: nowSec - 3600, chat: { id: 333444555, type: "private" }, from: { id: 333444555, is_bot: false, first_name: "Старый" }, text: "/start" } },
            ], { skipStaleBeforeSec: nowSec - 600, sendReply });
            assert.equal(res1.startRepliesSent, 1);
            assert.match(replies[0].text, /Добро пожаловать в приложение — VRPL\./);
            assert.equal(db.settings.tgBotUpdateOffset, 900005);
            const res2 = await srv.processIncomingTelegramUpdates("test-token", [
              { update_id: 900001, message: { message_id: 1, date: nowSec, chat: { id: 123456789, type: "private" }, from: { id: 123456789, is_bot: false, first_name: "Максим" }, text: "/start" } },
              { update_id: 900005, message: { message_id: 5, date: nowSec, chat: { id: 444555666, type: "private" }, from: { id: 444555666, is_bot: false, first_name: "Денис" }, text: "/start@RPLVIRT_bot ref123" } },
            ], { sendReply });
            assert.equal(res2.startRepliesSent, 1);
            assert.equal(replies.length, 2);
            assert.equal(replies[1].chatId, "444555666");
          },
        },
      ],
    },
  ];
}
