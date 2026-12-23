// Изолированные автотесты отношений, драмы в клубе, предматчевых TG-уведомлений и привязок Telegram-бота.
// Работают на временных in-memory БД и заглушках fetch — боевые данные и внешние API не затрагиваются.
import assert from "node:assert/strict";
import express from "express";
import {
  addGameMonths,
  buildDirectorStats,
  getCoachAdmirers,
  getClubFavoritePlayerRecord,
  getPlayerRelationshipsSummary,
  getPublicClubDirectorSummary,
  handleCoachDismissalForRelationships,
  listAllDirectorsStats,
  MAX_FAVORITE_PLAYERS,
  recordCoachBond,
  recordDirectorBond,
  resolveDirectorIdentity,
  setClubFavoritePlayer,
  updateRelationshipsAfterMatch,
  type RelationshipsContext,
} from "../server_relationships.ts";
import {
  evaluateClubDramaAfterMatch,
  evaluateCoachExitOrBrink,
  getClubDramaSnapshot,
  getPlayerDramaFlags,
  handleCoachResignationResponse,
  promoteAssistantToInterimCoach,
  recordKeyPlayerSaleDramaImpact,
  recordPlayerTalkDramaImpact,
  recordTransferRejectionDramaImpact,
  registerClubDramaRoutes,
  resetCoachDramaOnChange,
  resolveClubConflictOrScandal,
  type ClubDramaContext,
} from "../server_club_drama.ts";
import {
  buildPreMatchTgAlertMessage,
  DEFAULT_PREMATCH_ALERT_LEAD_HOURS,
  evaluateClubPreMatchRisks,
  PREMATCH_ALERT_CHECK_INTERVAL_MS,
  scanPreMatchTgAlerts,
  type PreMatchAlertsContext,
} from "../server_prematch_alerts.ts";
import { type AwayLogisticsServerContext } from "../server_away_logistics.ts";
import { registerTelegramAiModule } from "../server_telegram_ai.ts";
import { type DiagnosticSuiteDef, withIsolatedServer } from "./types.ts";

function makeRelCtx(overrides: Partial<RelationshipsContext> = {}) {
  const db: any = {
    players: [
      { id: "p1", name: "Иван Смирнов", pos: "ЦФ", age: 24, teamId: "t1", nat: "Россия", available: true },
      { id: "p2", name: "Олег Волков", pos: "ЦП", age: 27, teamId: "t1", nat: "Россия", available: true },
      { id: "p3", name: "Дмитрий Орлов", pos: "ЦЗ", age: 25, teamId: "t1", nat: "Россия", available: true },
    ],
    teams: [
      { id: "t1", name: "Спартак", comp: "rpl", hasOwner: true },
      { id: "t2", name: "ЦСКА", comp: "rpl", hasOwner: false },
    ],
    coaches: {
      t1: { id: "coach_t1", name: "Деян Станкович", teamId: "t1", nationality: "Сербия" },
    },
    ownerProfiles: {
      "club:t1": { displayName: "Алексей Гендир", telegramId: "123456", telegramUsername: "alex_gm" },
    },
    clubFanRatings: {
      t1: { fanPoints: 40 },
    },
    playerMorale: {},
    clubNotifications: [],
  };

  let gameDate = "2026-07-01";
  const ctx: RelationshipsContext = {
    getDb: () => db,
    save: () => {},
    S: () => "2026/27",
    uid: () => `id_${Math.random().toString(36).slice(2, 8)}`,
    team: (id) => db.teams.find((t: any) => t.id === id) || null,
    tn: (id) => db.teams.find((t: any) => t.id === id)?.name || id,
    teamLogo: () => "",
    player: (id) => db.players.find((p: any) => p.id === id) || null,
    rosterOf: (tid) => db.players.filter((p: any) => p.teamId === tid),
    squadOf: (tid) => db.players.filter((p: any) => p.teamId === tid),
    getCoachForTeam: (tid) => db.coaches[tid] || null,
    isClubOwned: (tid) => Boolean(db.teams.find((t: any) => t.id === tid)?.hasOwner),
    isAvail: (p) => p.available !== false,
    getTransferWindowState: () => ({ windowId: "2026/27:w1", isOpen: true }),
    getCurrentGameDate: () => gameDate,
    ensureOwnerProfile: (key, hint) => (db.ownerProfiles[key] ||= { displayName: hint || "Гендир" }),
    needClub: (_req, _res, next) => next(),
    fail: () => {},
    cleanTxt: (v, max = 60) => String(v || "").trim().slice(0, max),
    compName: (id) => id.toUpperCase(),
    ...overrides,
  };

  return {
    db,
    ctx,
    setGameDate: (d: string) => {
      gameDate = d;
    },
  };
}

function makeDramaHarness(coachOverrides: any = {}) {
  let idSeq = 1;
  const uid = () => `id_${idSeq++}`;
  const db: any = {
    teams: [
      { id: "t1", name: "Спартак", comp: "rpl", hasOwner: true, reputation: 82, budget: 5_000_000 },
      { id: "t2", name: "Зенит", comp: "rpl", hasOwner: true, reputation: 86, budget: 8_000_000 },
    ],
    players: [
      { id: "p1", name: "Александр Соболев", pos: "ЦФ", age: 27, teamId: "t1", starter: true, ovr: 78, character: "Вспыльчивый и гордый", available: true },
      { id: "p2", name: "Роман Зобнин", pos: "ЦП", age: 30, teamId: "t1", starter: true, ovr: 76, character: "Спокойный лидер", available: true },
      { id: "p3", name: "Игорь Дмитриев", pos: "ЛП", age: 21, teamId: "t1", starter: false, ovr: 73, character: "Амбициозный", available: true },
    ],
    staff: [
      {
        id: "st_head_1",
        name: "Деян Станкович",
        role: "head",
        roleTitle: "Главный тренер",
        teamId: "t1",
        reputation: 78,
        temperament: "Эмоциональный и принципиальный",
        ...coachOverrides,
      },
      {
        id: "st_asst_1",
        name: "Ненад Сакич",
        role: "assistant",
        roleTitle: "Ассистент главного тренера",
        teamId: "t1",
      },
    ],
    coaches: {},
    ownerProfiles: {
      "club:t1": { displayName: "Алексей Гендир", telegramId: "9001", telegramUsername: "gm_alex" },
    },
    clubFavoritePlayers: {},
    playerRelationships: {},
    playerMorale: {},
    clubFanRatings: { t1: { fanPoints: 45 } },
    clubNotifications: [],
    staffOffers: [],
    fixtures: [],
    leagueTable: [
      { id: "t2", p: 5, pts: 15 },
      { id: "t1", p: 5, pts: 3 },
    ],
  };

  const relCtx: RelationshipsContext = {
    getDb: () => db,
    save: () => {},
    S: () => "2026/27",
    uid,
    team: (id) => db.teams.find((t: any) => t.id === id) || null,
    tn: (id) => db.teams.find((t: any) => t.id === id)?.name || id,
    teamLogo: () => "",
    player: (id) => db.players.find((p: any) => p.id === id) || null,
    rosterOf: (tid) => db.players.filter((p: any) => p.teamId === tid),
    squadOf: (tid) => db.players.filter((p: any) => p.teamId === tid),
    getCoachForTeam: (tid) => db.staff.find((s: any) => s.teamId === tid && s.role === "head") || null,
    isClubOwned: (tid) => Boolean(db.teams.find((t: any) => t.id === tid)?.hasOwner),
    isAvail: (p) => p?.available !== false,
    getTransferWindowState: () => ({ windowId: "2026/27_w1", isOpen: true }),
    getCurrentGameDate: () => "2026-08-15",
    ensureOwnerProfile: (key, hint) => (db.ownerProfiles[key] ||= { displayName: hint || "Гендир" }),
    needClub: (req: any, _res: any, next: any) => { req.tid = "t1"; next(); },
    fail: (res: any, msg: string, code = 400) => res.status(code).json({ ok: 0, error: msg }),
    cleanTxt: (v, max = 100) => String(v || "").trim().slice(0, max),
    compName: (id) => id.toUpperCase(),
  };

  const ctx: ClubDramaContext = {
    getDb: () => db,
    save: () => {},
    S: () => "2026/27",
    uid,
    todayMsk: () => "2026-08-15",
    getCurrentGameDate: () => "2026-08-15",
    team: relCtx.team,
    tn: relCtx.tn,
    teamLogo: relCtx.teamLogo,
    player: relCtx.player,
    rosterOf: relCtx.rosterOf,
    squadOf: relCtx.squadOf,
    getCoachForTeam: relCtx.getCoachForTeam,
    isClubOwned: relCtx.isClubOwned,
    isAvail: relCtx.isAvail,
    getTableForSeason: () => db.leagueTable,
    cleanTxt: relCtx.cleanTxt,
    compName: relCtx.compName,
    needClub: relCtx.needClub,
    fail: relCtx.fail,
    getRelationshipsCtx: () => relCtx,
  };

  return { db, ctx, relCtx };
}

function makeFixtureAndMatch(
  fid: string,
  hg: number,
  ag: number,
  opts: { starters?: string[]; bench?: string[]; events?: any[] } = {}
) {
  const f = { id: fid, comp: "rpl", home: "t1", away: "t2", hg, ag, status: "done" };
  const m = {
    score: [hg, ag],
    ctx: {
      lineup: {
        home: { starters: opts.starters || ["p2"], bench: opts.bench || ["p1", "p3"] },
        away: { starters: [], bench: [] },
      },
    },
    events: opts.events || [],
    ratings: [],
  };
  return { f, m };
}

function makePreMatchHarness(overrides?: {
  nowMs?: number;
  leadHours?: number;
  techDefeat?: boolean;
  personalBotEnabled?: boolean;
  hasBotToken?: boolean;
}) {
  const baseNowMs = overrides?.nowMs ?? new Date("2026-08-15T17:00:00+03:00").getTime();
  let saveCalls = 0;
  const sentMessages: Array<{ teamIds: string[]; text: string; replyMarkup?: any }> = [];

  const db: any = {
    settings: {
      season: "2026/27",
      siteUrl: "https://example.test",
      techDefeat: overrides?.techDefeat !== false,
      preMatchTgLeadHours: overrides?.leadHours ?? DEFAULT_PREMATCH_ALERT_LEAD_HOURS,
    },
    teams: [
      { id: "spartak", name: "Спартак", comp: "rpl", city: "Москва", lat: 55.75, lon: 37.62, hasOwner: true },
      { id: "zenit", name: "Зенит", comp: "rpl", city: "Санкт-Петербург", lat: 59.95, lon: 30.32, hasOwner: true },
      { id: "bot_fc", name: "Бот-Клуб", comp: "rpl", city: "Казань", lat: 55.79, lon: 49.12, hasOwner: false },
    ],
    players: Array.from({ length: 14 }, (_, idx) => ({
      id: `p_${idx + 1}`,
      name: `Игрок ${idx + 1}`,
      pos: idx === 0 ? "ВР" : "ЦП",
      teamId: "spartak",
      available: true,
    })).concat(
      Array.from({ length: 14 }, (_, idx) => ({
        id: `zp_${idx + 1}`,
        name: `Зенитовец ${idx + 1}`,
        pos: idx === 0 ? "ВР" : "ЦП",
        teamId: "zenit",
        available: true,
      }))
    ),
    squads: {
      spartak: Array.from({ length: 14 }, (_, idx) => `p_${idx + 1}`),
      zenit: Array.from({ length: 14 }, (_, idx) => `zp_${idx + 1}`),
    },
    lineups: {},
    awayLogistics: {},
    trainingCamps: [],
    tournaments: [],
    friendlyRequests: [],
    fixtures: [],
    telegramClubLinks: {
      tg_1001: "spartak",
      tg_2002: "zenit",
    },
    ownerProfiles: {},
    preMatchTgAlerts: {},
  };

  const teamStaffReady = new Set(["spartak", "zenit"]);

  const realAt = (f: any) => {
    const d = String(f.realDate || f.date || "2026-08-15").trim();
    const t = String(f.realTime || f.time || "19:00").trim();
    return new Date(`${d}T${t.length === 5 ? `${t}:00` : t}+03:00`);
  };

  const team = (id: string) => db.teams.find((x: any) => x.id === id) || null;
  const tn = (id: string) => team(id)?.name || id;
  const esc = (s: any) =>
    String(s ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");

  const logisticsCtx: AwayLogisticsServerContext = {
    getDb: () => db,
    save: () => { saveCalls++; },
    S: () => db.settings.season,
    team,
    tn,
    teamLogo: () => "",
    fx: (id: string) => db.fixtures.find((x: any) => x.id === id) || null,
    pubFx: (f: any) => f,
    isIntraSquad: (f: any) => Boolean(f?.intraSquad),
    isFinalMatch: (f: any) => Boolean(f?.isFinal),
    realAt,
    needClub: (_req: any, _res: any, next: any) => next(),
    fail: () => {},
    uid: () => "uid_1",
    compName: (id: string) => (id === "rpl" ? "МИР РПЛ" : id),
    isClubOwned: (tid: string) => Boolean(team(tid)?.hasOwner),
    isSecondOrReserveTeam: () => false,
  };

  const ctx: PreMatchAlertsContext = {
    getDb: () => db,
    save: () => { saveCalls++; },
    S: () => db.settings.season,
    team,
    tn,
    compName: (id: string) => (id === "rpl" ? "МИР РПЛ" : id === "friendly_match" ? "Товарищеский матч" : id),
    roundLabel: (f: any) => (f.round ? `${f.round} тур` : ""),
    sideDisplayName: (f: any, side: "home" | "away") => tn(f[side]),
    esc,
    realAt,
    isClubOwned: (tid: string) => Boolean(team(tid)?.hasOwner),
    isSecondOrReserveTeam: () => false,
    isIntraSquad: (f: any) => Boolean(f?.intraSquad),
    intraSquadClubPlayers: (tid: string) => db.players.filter((p: any) => p.teamId === tid),
    ntTypeOfTid: () => null,
    squadOf: (tid: string) => (db.squads[tid] || []).map((pid: string) => db.players.find((p: any) => p.id === pid)).filter(Boolean),
    hasStaffRole: (tid: string) => teamStaffReady.has(tid),
    REQUIRED_STAFF_ROLES: ["head", "assistant", "gk", "fitness", "doctor"],
    STAFF_ROLES: {
      head: { title: "Главный тренер" },
      assistant: { title: "Ассистент" },
      gk: { title: "Тренер вратарей" },
      fitness: { title: "Тренер по физподготовке" },
      doctor: { title: "Врач" },
    },
    lineupKey: (f: any, tid: string, side?: "home" | "away") => (f?.intraSquad ? `${f.id}:${tid}:${side || "home"}` : `${f.id}:${tid}`),
    isTechDefeatEnabledForFixture: (f: any) => {
      if (f?.noRestrictions || db.settings.techDefeat !== true) return false;
      return f?.comp !== "friendly_match";
    },
    getSeasonBreakBlockReason: () => null,
    isOwnedByOtherInstance: () => false,
    getLogisticsCtx: () => logisticsCtx,
    resolveClubTgChatIds: (tids: Array<string | null | undefined>) => {
      const out: string[] = [];
      for (const tid of tids) {
        for (const [k, v] of Object.entries(db.telegramClubLinks || {})) {
          if (v === tid) out.push(k.replace(/^tg_/, ""));
        }
      }
      return out;
    },
    enqueueClubTgMessage: (tids, text, opts) => {
      sentMessages.push({
        teamIds: tids.filter(Boolean) as string[],
        text,
        replyMarkup: opts?.replyMarkup,
      });
    },
    hasBotTokenConfigured: () => overrides?.hasBotToken !== false,
    isPersonalBotAlertsEnabled: () => overrides?.personalBotEnabled !== false,
    FRIENDLY_COMP: "friendly_match",
    LINEUP_LOCK_BEFORE_MS: 10 * 60 * 1000,
  };

  return {
    db,
    ctx,
    baseNowMs,
    sentMessages,
    teamStaffReady,
    getSaveCalls: () => saveCalls,
    runScan: (nowMs = baseNowMs, extra?: any) =>
      scanPreMatchTgAlerts(ctx, {
        nowMs,
        dispatch: (tids, text, opts) => {
          sentMessages.push({ teamIds: tids, text, replyMarkup: opts?.replyMarkup });
        },
        ...extra,
      }),
  };
}

function makeIsolatedTelegramApp(sampleToken: string) {
  const adminCode = "DIAG_ISOLATED_TG_ADMIN";
  const db: any = {
    settings: { season: "2026/27", siteUrl: "https://example.test" },
    teams: [{ id: "t1", name: "Спартак", comp: "rpl", hasOwner: true }],
    players: [],
    fixtures: [],
    telegramUsers: {},
    telegramClubLinks: {},
  };
  const app = express();
  app.use(express.json());
  const srv: any = {
    app,
    db,
    HARDCODED: {},
    DEFAULT_GEMINI_PRIMARY_MODEL: "gemini-4-hydrogen",
    S: () => "2026/27",
    syncSecretsFromDisk: () => {},
    readSecretsFile: () => ({}),
    save: () => {},
    esc: (s: any) => String(s ?? ""),
    splitTgText: (t: string) => [t],
    sleep: async () => {},
    team: (id: string) => db.teams.find((t: any) => t.id === id) || null,
    tn: (id: string) => db.teams.find((t: any) => t.id === id)?.name || id,
    compName: (id: string) => String(id || "rpl").toUpperCase(),
    roundLabel: () => "Тур 1",
    table: () => [],
    getTableForSeason: () => [],
    channelsCtrl: {
      resolveChannelCredentials: (ch: string) => (ch === "personal_bot" ? { token: sampleToken } : null),
    },
    admin: (req: any, res: any, next: any) => {
      if (String(req.headers["x-code"] || "") !== adminCode) {
        return res.status(401).json({ error: "Unauthorized" });
      }
      req.me = { role: "admin" };
      next();
    },
    fail: (res: any, msg: string, code = 400) => res.status(code).json({ ok: 0, error: msg }),
  };
  registerTelegramAiModule(app, srv);
  return { app, adminCode, db };
}

export function buildSocialAndAlertSuites(): DiagnosticSuiteDef[] {
  const sampleToken = "7123456789:AAHfakeTokenForUnitTestingOnly123456789";

  return [
    {
      id: "relationships",
      title: "Отношения: тренер, гендир, любимчики",
      description: "Идентификация гендиректора, любимые игроки клуба (лимит 2 и заморозка 1,5 года), любимчики тренера и статистика.",
      checks: [
        {
          name: "Определение живого гендиректора vs ИИ-клуба",
          run: () => {
            const { ctx } = makeRelCtx();
            const humanDir = resolveDirectorIdentity(ctx, "t1");
            assert.equal(humanDir.isHuman, true);
            assert.equal(humanDir.directorKey, "tg_123456");
            assert.equal(humanDir.displayName, "Алексей Гендир");
            const aiDir = resolveDirectorIdentity(ctx, "t2");
            assert.equal(aiDir.isHuman, false);
          },
        },
        {
          name: "Открытие любимого гендиректора при связи 60+",
          run: () => {
            const { ctx } = makeRelCtx();
            const before = getPlayerRelationshipsSummary(ctx, "p1");
            assert.equal(before.favoriteDirector, null);
            recordDirectorBond(ctx, "t1", "p1", 15, "Личная беседа прошла отлично");
            const after = getPlayerRelationshipsSummary(ctx, "p1");
            assert.ok(after.favoriteDirector);
            assert.equal(after.favoriteDirector?.directorKey, "tg_123456");
            assert.equal(after.favoriteDirector?.isCurrentClubDirector, true);
            assert.ok((after.favoriteDirector?.score || 0) >= 60);
          },
        },
        {
          name: "Лимит 2 любимчика клуба и блокировка смены на 1,5 игровых года",
          run: () => {
            const { ctx, setGameDate } = makeRelCtx();
            assert.equal(MAX_FAVORITE_PLAYERS, 2);
            assert.equal(setClubFavoritePlayer(ctx, "t1", "p1").ok, true);
            assert.equal(setClubFavoritePlayer(ctx, "t1", "p2").ok, true);
            const rec = getClubFavoritePlayerRecord(ctx, "t1");
            assert.equal(rec.activeCount, 2);
            assert.equal(rec.hasFreeSlot, false);
            assert.equal(rec.canChange, false);
            assert.equal(rec.items[0].unlockGameDate, addGameMonths("2026-07-01", 18));
            assert.equal(getPlayerRelationshipsSummary(ctx, "p1").isClubFavoritePlayer?.teamId, "t1");
            setGameDate("2027-07-01");
            assert.equal(setClubFavoritePlayer(ctx, "t1", "p3", { replacePlayerId: "p1" }).ok, false);
            setGameDate("2028-01-01");
            assert.equal(setClubFavoritePlayer(ctx, "t1", "p3", { replacePlayerId: "p1" }).ok, true);
            const recAfter = getClubFavoritePlayerRecord(ctx, "t1");
            assert.deepEqual(recAfter.items.map((x: any) => x.playerId).sort(), ["p2", "p3"]);
          },
        },
        {
          name: "Лимит любимчиков тренера (максимум 2 игрока)",
          run: () => {
            const { db, ctx } = makeRelCtx();
            recordCoachBond(ctx, db.coaches.t1, "p1", 25, "Сильная игра");
            recordCoachBond(ctx, db.coaches.t1, "p2", 25, "Сильная игра");
            recordCoachBond(ctx, db.coaches.t1, "p3", 25, "Сильная игра");
            assert.equal(getCoachAdmirers(ctx, db.coaches.t1).length, 2);
          },
        },
        {
          name: "Падение морали при увольнении любимого тренера",
          run: () => {
            const { db, ctx } = makeRelCtx();
            db.playerRelationships = {
              p1: { favoriteCoach: { key: "id:coach_t1", id: "coach_t1", name: "Деян Станкович", teamId: "t1", score: 80 } },
              p2: { favoriteCoachDisabled: true },
              p3: { favoriteCoachDisabled: true },
            };
            const affected = handleCoachDismissalForRelationships(ctx, "t1", db.coaches.t1);
            assert.deepEqual(affected, ["Иван Смирнов"]);
            assert.ok(db.playerMorale.p1.talkDelta < 0);
            assert.ok(db.playerMorale.p1.leaveBias > 0);
          },
        },
        {
          name: "Рост Народного рейтинга за MOTM любимчика и штраф за серию на скамейке",
          run: () => {
            const { db, ctx } = makeRelCtx();
            setClubFavoritePlayer(ctx, "t1", "p1");
            const fWin: any = {
              home: "t1", away: "t2", hg: 2, ag: 0, date: "2026-08-01", comp: "rpl",
              st: { players: { p1: { min: 90, started: true, g: 1, a: 0 } } },
              motm: { pid: "p1" },
            };
            const mWin: any = {
              ratings: [{ playerId: "p1", rating: 8.2 }],
              ctx: { lineup: { home: { starters: ["p1"], bench: ["p2"] }, away: { starters: [], bench: [] } } },
            };
            updateRelationshipsAfterMatch(ctx, fWin, mWin);
            assert.ok(db.clubFanRatings.t1.fanPoints > 40);
            const fBench: any = { home: "t1", away: "t2", hg: 1, ag: 1, date: "2026-08-08", comp: "rpl", st: { players: {} } };
            const mBench: any = {
              ratings: [],
              ctx: { lineup: { home: { starters: ["p2"], bench: ["p1"] }, away: { starters: [], bench: [] } } },
            };
            const scoreBefore = getPlayerRelationshipsSummary(ctx, "p1").currentDirectorBond?.score || 0;
            updateRelationshipsAfterMatch(ctx, fBench, mBench);
            updateRelationshipsAfterMatch(ctx, fBench, mBench);
            updateRelationshipsAfterMatch(ctx, fBench, mBench);
            const afterBench = getPlayerRelationshipsSummary(ctx, "p1");
            assert.equal(afterBench.isClubFavoritePlayer?.benchStreak, 3);
            assert.ok((afterBench.currentDirectorBond?.score || 0) < scoreBefore);
          },
        },
        {
          name: "Полная сводка статистики гендиректора, трансферов и публичного профиля",
          run: () => {
            const { db, ctx } = makeRelCtx({
              getTableForSeason: () => [{ id: "t1", pts: 4 }, { id: "t2", pts: 1 }],
            });
            setClubFavoritePlayer(ctx, "t1", "p1");
            recordDirectorBond(ctx, "t1", "p2", 16, "Личная беседа");
            db.transfers = [
              { id: "tr1", status: "approved", to: "t1", from: "t2" },
              { id: "tr2", status: "approved", to: "t2", from: "t1" },
              { id: "tr3", status: "pending", to: "t1", from: "t2" },
            ];
            db.fixtures = [
              { id: "fx1", status: "done", season: "2026/27", comp: "rpl", date: "2026-08-01", home: "t1", away: "t2", hg: 2, ag: 0 },
              { id: "fx2", status: "done", season: "2026/27", comp: "rpl", date: "2026-08-08", home: "t2", away: "t1", hg: 1, ag: 1 },
              { id: "fx3", status: "done", season: "2025/26", comp: "cup", date: "2026-05-10", home: "t1", away: "t2", hg: 0, ag: 1 },
            ];
            const pub = getPublicClubDirectorSummary(ctx, "t1");
            assert.equal(pub.director.displayName, "Алексей Гендир");
            assert.equal(pub.favoritePlayers.length, 1);
            assert.equal(pub.admirersCount, 2);
            const stats = buildDirectorStats(ctx, "tg_123456", true);
            assert.ok(stats);
            assert.equal(stats.totals.games, 2);
            assert.equal(stats.totals.wins, 1);
            assert.equal(stats.totals.points, 4);
            assert.equal(stats.allTimeTotals.games, 3);
            assert.equal(stats.management.transfersTotal, 2);
            assert.equal(stats.leagueStanding?.pos, 1);
            const dirList = listAllDirectorsStats(ctx);
            assert.equal(dirList.directors.length, 1);
            assert.equal(dirList.directors[0].favoritePlayers[0].name, "Иван Смирнов");
          },
        },
      ],
    },
    {
      id: "club_drama",
      title: "Клубная драма: отставки и скандалы",
      description: "Самоотставка тренера, ультиматум на 2 матча, и.о. из ассистента, 3 оси конфликтов, API драмы и бунт раздевалки.",
      checks: [
        {
          name: "Самоотставка тренера после 5 поражений подряд (неустойка €0)",
          run: () => {
            const { db, ctx } = makeDramaHarness();
            const initialBudget = db.teams[0].budget;
            for (let i = 1; i <= 5; i++) {
              const { f, m } = makeFixtureAndMatch(`fx_loss_${i}`, 0, 2);
              evaluateClubDramaAfterMatch(ctx, f, m);
            }
            const head = db.staff.find((s: any) => s.id === "st_head_1");
            assert.equal(db.teams[0].coachVacant, true);
            assert.equal(db.teams[0].budget, initialBudget);
            assert.equal(head.teamId, null);
            assert.equal(head.freeAgent, true);
            assert.equal(head.resignedVoluntarily, true);
            assert.equal(db.coachResignations.length, 1);
            assert.equal(db.coachResignations[0].lossStreak, 5);
            assert.ok(db.clubNotifications.some((n: any) => n.type === "coach_resignation"));
          },
        },
        {
          name: "Прагматичный тренер устойчивее эмоционального при спаде",
          run: () => {
            const proud = makeDramaHarness({ temperament: "Эмоциональный и гордый" });
            const pragmatic = makeDramaHarness({ temperament: "Спокойный прагматик" });
            for (let i = 1; i <= 3; i++) {
              const { f, m } = makeFixtureAndMatch(`fx_p_${i}`, 1, 2);
              evaluateClubDramaAfterMatch(proud.ctx, f, m);
              evaluateClubDramaAfterMatch(pragmatic.ctx, f, m);
            }
            assert.ok(
              (getClubDramaSnapshot(proud.ctx, "t1").coachPressure?.shameScore || 0) >
                (getClubDramaSnapshot(pragmatic.ctx, "t1").coachPressure?.shameScore || 0)
            );
          },
        },
        {
          name: "Убеждение тренера на грани (1 раз) и ультиматум на 2 матча",
          run: () => {
            const { db, ctx } = makeDramaHarness({ temperament: "Спокойный прагматик" });
            for (let i = 1; i <= 4; i++) {
              const { f, m } = makeFixtureAndMatch(`fx_brk_${i}`, 0, 3);
              evaluateClubDramaAfterMatch(ctx, f, m);
            }
            assert.equal(getClubDramaSnapshot(ctx, "t1").coachPressure?.status, "brink");
            assert.equal(handleCoachResignationResponse(ctx, "t1", "support_stay").ok, true);
            assert.equal(handleCoachResignationResponse(ctx, "t1", "support_stay").ok, false);
            assert.equal(handleCoachResignationResponse(ctx, "t1", "ultimatum").ok, true);
            const u1 = makeFixtureAndMatch("fx_u1", 0, 1);
            evaluateClubDramaAfterMatch(ctx, u1.f, u1.m);
            assert.ok(!db.teams[0].coachVacant);
            const u2 = makeFixtureAndMatch("fx_u2", 0, 2);
            evaluateClubDramaAfterMatch(ctx, u2.f, u2.m);
            assert.equal(db.teams[0].coachVacant, true);
            assert.equal(db.coachResignations[0]?.type, "ultimatum_failed");
          },
        },
        {
          name: "Назначение ассистента и.о. главного тренера после отставки",
          run: () => {
            const { db, ctx } = makeDramaHarness();
            for (let i = 1; i <= 5; i++) {
              const { f, m } = makeFixtureAndMatch(`fx_l_${i}`, 0, 2);
              evaluateClubDramaAfterMatch(ctx, f, m);
            }
            const promo = promoteAssistantToInterimCoach(ctx, "t1");
            assert.equal(promo.ok, true);
            assert.equal(promo.member.role, "head");
            assert.equal(promo.member.isInterim, true);
            assert.equal(Boolean(db.teams[0].coachVacant), false);
            assert.equal(getClubDramaSnapshot(ctx, "t1").coachPressure?.status, "calm");
          },
        },
        {
          name: "Генерация 3 осей конфликтов, скандала и перекрёстные эффекты разрешения",
          run: () => {
            const { db, ctx } = makeDramaHarness();
            db.clubFavoritePlayers.t1 = [{ playerId: "p3", playerName: "Игорь Дмитриев", benchStreak: 3 }];
            recordPlayerTalkDramaImpact(ctx, "t1", "p2", "tense", "Игровое время");
            recordTransferRejectionDramaImpact(ctx, "t1", "p2");
            const { f, m } = makeFixtureAndMatch("fx_chaos", 0, 3, {
              starters: ["p2"], bench: ["p1", "p3"],
              events: [{ type: "red", team: "home", min: 41, pids: ["p2"] }],
            });
            evaluateClubDramaAfterMatch(ctx, f, m);
            let snap = getClubDramaSnapshot(ctx, "t1");
            const axes = new Set(snap.activeConflicts.map((c: any) => c.axis));
            assert.ok(axes.has("player_coach"));
            assert.ok(axes.has("coach_director"));
            assert.ok(axes.has("player_director"));
            assert.ok(snap.activeScandals.length >= 1);
            assert.ok(getPlayerDramaFlags(ctx, "p1").length >= 1);
            const trustBefore = snap.coachDirectorRelation.trust;
            const pConflict = snap.activeConflicts.find((c: any) => c.axis === "player_coach");
            assert.ok(pConflict, "Ожидался активный конфликт player_coach");
            const rSupport = resolveClubConflictOrScandal(ctx, "t1", {
              targetType: "conflict", targetId: pConflict.id, action: "support_player",
            });
            assert.equal(rSupport.ok, true);
            assert.ok(rSupport.snapshot.coachDirectorRelation.trust < trustBefore);
            const rMediate = resolveClubConflictOrScandal(ctx, "t1", {
              targetType: "scandal", targetId: rSupport.snapshot.activeScandals[0].id, action: "mediate",
            });
            assert.equal(rMediate.ok, true);
            assert.equal(rMediate.snapshot.activeScandals.length, 0);
            resetCoachDramaOnChange(ctx, "t1", { id: "st_new", name: "Валерий Карпин" });
            assert.equal(getClubDramaSnapshot(ctx, "t1").activeConflicts.filter((c: any) => c.axis === "coach_director").length, 0);
          },
        },
        {
          name: "Express-маршруты /api/club/drama и /coach-response (изолированно)",
          run: async () => {
            const { ctx } = makeDramaHarness();
            const app = express();
            app.use(express.json());
            registerClubDramaRoutes(app, ctx);
            await withIsolatedServer(app, async (base) => {
              const getRes = await fetch(`${base}/api/club/drama`);
              assert.equal(getRes.status, 200);
              const getJson: any = await getRes.json();
              assert.equal(getJson.ok, 1);
              assert.equal(getJson.atmosphereScore, 100);
              const postRes = await fetch(`${base}/api/club/drama/coach-response`, {
                method: "POST",
                headers: { "content-type": "application/json" },
                body: JSON.stringify({ action: "accept_resignation" }),
              });
              assert.equal(postRes.status, 200);
              const postJson: any = await postRes.json();
              assert.equal(postJson.ok, 1);
              assert.equal(postJson.drama.coachVacant, true);
            });
          },
        },
        {
          name: "Конфликты на победах: вмешательство в состав и распродажа лидеров",
          run: () => {
            const { db, ctx } = makeDramaHarness();
            db.clubFavoritePlayers.t1 = [{ playerId: "p3", playerName: "Игорь Дмитриев", benchStreak: 3 }];
            const { f: f1, m: m1 } = makeFixtureAndMatch("fx_win_fav_bench", 2, 0, { starters: ["p1", "p2"], bench: ["p3"] });
            evaluateClubDramaAfterMatch(ctx, f1, m1);
            assert.ok(getClubDramaSnapshot(ctx, "t1").activeConflicts.some((c: any) => c.axis === "player_director" && c.playerId === "p3"));
            const { f: f2, m: m2 } = makeFixtureAndMatch("fx_win_fav_forced", 3, 0, { starters: ["p2", "p3"], bench: ["p1"] });
            evaluateClubDramaAfterMatch(ctx, f2, m2);
            assert.ok(getClubDramaSnapshot(ctx, "t1").activeConflicts.some((c: any) => c.axis === "coach_director"));
            recordKeyPlayerSaleDramaImpact(ctx, "t1", { id: "p1", name: "Александр Соболев", starter: true, ovr: 79 });
            assert.ok((getClubDramaSnapshot(ctx, "t1").coachPressure?.breakdown?.sellOffPts || 0) >= 12);
          },
        },
        {
          name: "Самоотставка при бунте раздевалки даже при хороших отношениях с гендиром",
          run: () => {
            const { db, ctx } = makeDramaHarness({ temperament: "Эмоциональный и гордый" });
            db.coachDirectorRelations = {
              t1: {
                teamId: "t1", coachKey: "st_head_1", coachId: "st_head_1", coachName: "Деян Станкович",
                directorKey: "club_t1", directorName: "Алексей Гендир", trust: 82, tension: 6,
                reasons: ["Полное взаимопонимание"], lastTalkAt: null, updatedAt: new Date().toISOString(),
              },
            };
            const { f, m } = makeFixtureAndMatch("fx_w1", 2, 0, { starters: ["p1", "p2"], bench: ["p3"] });
            evaluateClubDramaAfterMatch(ctx, f, m);
            const nowIso = new Date().toISOString();
            db.clubConflicts.push(
              { id: "c_m1", teamId: "t1", axis: "player_coach", severity: "critical", tension: 86, title: "p1 ↔ coach", summary: "s1", reasonTags: [], status: "active", createdAt: nowIso, updatedAt: nowIso },
              { id: "c_m2", teamId: "t1", axis: "player_coach", severity: "critical", tension: 82, title: "p2 ↔ coach", summary: "s2", reasonTags: [], status: "active", createdAt: nowIso, updatedAt: nowIso },
              { id: "c_m3", teamId: "t1", axis: "player_coach", severity: "open", tension: 68, title: "p3 ↔ coach", summary: "s3", reasonTags: [], status: "active", createdAt: nowIso, updatedAt: nowIso }
            );
            db.clubScandals.push(
              { id: "s_m1", teamId: "t1", category: "captain_mutiny", severity: "explosive", title: "Бунт", summary: "b1", tags: [], involvedPlayerIds: ["p1"], involvedPlayerNames: ["p1"], coachName: "Деян Станкович", directorName: "Алексей Гендир", status: "active", createdAt: nowIso, updatedAt: nowIso },
              { id: "s_m2", teamId: "t1", category: "locker_explosion", severity: "major", title: "Раскол", summary: "b2", tags: [], involvedPlayerIds: ["p2"], involvedPlayerNames: ["p2"], coachName: "Деян Станкович", directorName: "Алексей Гендир", status: "active", createdAt: nowIso, updatedAt: nowIso }
            );
            evaluateCoachExitOrBrink(ctx, "t1", { prevStatus: "calm" });
            assert.equal(db.teams[0].coachVacant, true);
            assert.equal(db.coachResignations[0].reasonCategory, "dressing_room");
            assert.equal(db.coachResignations[0].goodDirectorRelation, true);
          },
        },
      ],
    },
    {
      id: "prematch_alerts",
      title: "Предматчевые Telegram-напоминания",
      description: "Интервал проверки 45 мин, дедлайны состава/выезда, накладки, сборы, дедупликация и товарищеские матчи.",
      checks: [
        {
          name: "Константы: интервал 45 мин и окно предупреждения 2 часа",
          run: () => {
            assert.equal(DEFAULT_PREMATCH_ALERT_LEAD_HOURS, 2);
            assert.equal(PREMATCH_ALERT_CHECK_INTERVAL_MS, 45 * 60 * 1000);
          },
        },
        {
          name: "Алерт гостю за 2 ч с точным обратным отсчётом до дедлайнов",
          run: () => {
            const h = makePreMatchHarness({ nowMs: new Date("2026-08-15T17:00:00+03:00").getTime() });
            h.db.fixtures.push({
              id: "fx_1", comp: "rpl", season: "2026/27", round: 5, status: "scheduled",
              home: "zenit", away: "spartak", realDate: "2026-08-15", realTime: "19:00",
            });
            h.db.lineups["fx_1:zenit"] = { starters: ["zp_1"] };
            const res = h.runScan();
            assert.equal(res.checkedFixtures, 1);
            assert.equal(res.alertsQueued, 1);
            assert.deepEqual(h.sentMessages[0].teamIds, ["spartak"]);
            assert.match(h.sentMessages[0].text, /До матча 2 часа — грозит техническое поражение \(0:3\)/);
            assert.match(h.sentMessages[0].text, /1 час 50 минут/);
            assert.match(h.sentMessages[0].text, /остался 1 час/);
            assert.ok(h.sentMessages[0].replyMarkup?.inline_keyboard?.[0]?.[0]?.web_app?.url?.endsWith("/#/club"));
            assert.equal(h.getSaveCalls() > 0, true);
          },
        },
        {
          name: "Алерт по нерешённой дорожной накладке + HTML-экранирование",
          run: () => {
            const h = makePreMatchHarness({ nowMs: new Date("2026-08-15T17:15:00+03:00").getTime() });
            h.db.fixtures.push({
              id: "fx_inc", comp: "rpl", season: "2026/27", round: 6, status: "scheduled",
              home: "zenit", away: "spartak", realDate: "2026-08-15", realTime: "19:00",
            });
            h.db.lineups["fx_inc:zenit"] = { starters: ["zp_1"] };
            h.db.lineups["fx_inc:spartak"] = { starters: ["p_1"] };
            h.db.awayLogistics["fx_inc:spartak"] = {
              confirmedAt: "2026-08-15T10:00:00.000Z",
              incident: { id: "inc1", title: "Задержка чартера <Шереметьево & Пулково>", fixCost: 15000, resolved: false },
            };
            assert.equal(h.runScan().alertsQueued, 1);
            assert.match(h.sentMessages[0].text, /&lt;Шереметьево &amp; Пулково&gt;/);
            assert.doesNotMatch(h.sentMessages[0].text, /<Шереметьево/);
          },
        },
        {
          name: "Молчание при готовом составе и чистой логистике",
          run: () => {
            const h = makePreMatchHarness();
            h.db.fixtures.push({
              id: "fx_ok", comp: "rpl", season: "2026/27", status: "scheduled",
              home: "zenit", away: "spartak", realDate: "2026-08-15", realTime: "19:00",
            });
            h.db.lineups["fx_ok:zenit"] = { starters: ["zp_1"] };
            h.db.lineups["fx_ok:spartak"] = { starters: ["p_1"] };
            h.db.awayLogistics["fx_ok:spartak"] = { confirmedAt: "2026-08-15T09:00:00.000Z", incident: null };
            const res = h.runScan();
            assert.equal(res.alertsQueued, 0);
            assert.equal(h.sentMessages.length, 0);
          },
        },
        {
          name: "Требование логистики хозяевам при выезде со сборов в другом городе",
          run: () => {
            const h = makePreMatchHarness();
            h.db.trainingCamps.push({
              id: "camp_sochi", teamId: "spartak", status: "active", city: "Сочи", country: "Россия",
              hotelName: "Лазурный берег", lat: 43.41, lon: 39.96, tz: 3, startDate: "2026-08-10", endDate: "2026-08-20",
            });
            h.db.fixtures.push({
              id: "fx_camp", comp: "rpl", season: "2026/27", status: "scheduled",
              home: "spartak", away: "zenit", gameDate: "2026-08-15", realDate: "2026-08-15", realTime: "19:00",
            });
            h.db.lineups["fx_camp:spartak"] = { starters: ["p_1"] };
            h.db.lineups["fx_camp:zenit"] = { starters: ["zp_1"] };
            h.db.awayLogistics["fx_camp:zenit"] = { confirmedAt: "2026-08-15T10:00:00.000Z" };
            const evalHome = evaluateClubPreMatchRisks(h.ctx, h.db.fixtures[0], "spartak", h.baseNowMs);
            assert.equal(evalHome?.needsTravel, true);
            assert.ok(evalHome?.issues.some((i) => i.code === "missing_logistics"));
            assert.equal(h.runScan().alertsQueued, 1);
            assert.deepEqual(h.sentMessages[0].teamIds, ["spartak"]);
          },
        },
        {
          name: "Окно leadHours, дедупликация повторов и повторное оповещение при переносе",
          run: () => {
            const h = makePreMatchHarness({ nowMs: new Date("2026-08-15T16:15:00+03:00").getTime(), leadHours: 2 });
            h.db.fixtures.push({
              id: "fx_win", comp: "rpl", season: "2026/27", status: "scheduled",
              home: "zenit", away: "spartak", realDate: "2026-08-15", realTime: "19:00",
            });
            h.db.lineups["fx_win:zenit"] = { starters: ["zp_1"] };
            assert.equal(h.runScan().alertsQueued, 0);
            const t1710 = new Date("2026-08-15T17:10:00+03:00").getTime();
            assert.equal(h.runScan(t1710).alertsQueued, 1);
            assert.equal(h.runScan(t1710 + PREMATCH_ALERT_CHECK_INTERVAL_MS).alertsQueued, 0);
            h.db.fixtures[0].realTime = "22:00";
            assert.equal(h.runScan(new Date("2026-08-15T20:15:00+03:00").getTime()).alertsQueued, 1);
            assert.equal(h.sentMessages.length, 2);
          },
        },
        {
          name: "Пропуск ботов, noRestrictions и непривязанных клубов без ложной отметки",
          run: () => {
            const h = makePreMatchHarness();
            h.db.fixtures.push(
              { id: "fx_nr", comp: "rpl", season: "2026/27", status: "scheduled", noRestrictions: true, home: "zenit", away: "spartak", realDate: "2026-08-15", realTime: "19:00" },
              { id: "fx_bot", comp: "rpl", season: "2026/27", status: "scheduled", home: "zenit", away: "bot_fc", realDate: "2026-08-15", realTime: "19:00" }
            );
            h.db.lineups["fx_bot:zenit"] = { starters: ["zp_1"] };
            assert.equal(h.runScan().alertsQueued, 0);
            delete h.db.telegramClubLinks.tg_1001;
            h.db.fixtures.push({ id: "fx_ll", comp: "rpl", season: "2026/27", status: "scheduled", home: "zenit", away: "spartak", realDate: "2026-08-15", realTime: "19:00" });
            h.db.lineups["fx_ll:zenit"] = { starters: ["zp_1"] };
            assert.equal(h.runScan().alertsQueued, 0);
            assert.equal(h.db.preMatchTgAlerts["fx_ll:spartak"], undefined);
            h.db.telegramClubLinks.tg_1001 = "spartak";
            assert.equal(h.runScan(h.baseNowMs + 20 * 60_000).alertsQueued, 1);
          },
        },
        {
          name: "Проверка нехватки заявки/штаба и мягкая формулировка для товарняка",
          run: () => {
            const h = makePreMatchHarness();
            h.teamStaffReady.delete("spartak");
            h.db.squads.spartak = ["p_1", "p_2"];
            h.db.fixtures.push({
              id: "fx_st", comp: "rpl", season: "2026/27", status: "scheduled",
              home: "spartak", away: "zenit", realDate: "2026-08-15", realTime: "19:00",
            });
            h.db.lineups["fx_st:spartak"] = { starters: ["p_1"] };
            h.db.lineups["fx_st:zenit"] = { starters: ["zp_1"] };
            h.db.awayLogistics["fx_st:zenit"] = { confirmedAt: "2026-08-15T10:00:00.000Z" };
            assert.equal(h.runScan().alertsQueued, 1);
            assert.match(h.sentMessages[0].text, /Не подана полная заявка/);
            assert.match(h.sentMessages[0].text, /Не укомплектован обязательный тренерский штаб/);
            const fr = {
              id: "fx_fr", comp: "friendly_match", season: "2026/27", status: "scheduled",
              home: "zenit", away: "spartak", realDate: "2026-08-15", realTime: "19:00",
            };
            const evFr = evaluateClubPreMatchRisks(h.ctx, fr, "spartak", h.baseNowMs)!;
            assert.equal(evFr.techDefeatEnabled, false);
            const msgFr = buildPreMatchTgAlertMessage(h.ctx, fr, evFr, h.baseNowMs);
            assert.match(msgFr.text, /Срочное напоминание перед матчем/);
            assert.doesNotMatch(msgFr.text, /техническое поражение \(0:3\)/);
          },
        },
      ],
    },
    {
      id: "telegram_bindings",
      title: "Инспектор и команды Telegram-бота",
      description: "Изолированная проверка защиты роутов, обнаружения/отвязки PuzzleBot и обработки команд /table, /matches, /club, /help, /rules (без сети).",
      checks: [
        {
          name: "Блокировка неавторизованных вызовов inspect-bindings и unbind-services",
          run: async () => {
            const { app } = makeIsolatedTelegramApp(sampleToken);
            await withIsolatedServer(app, async (base) => {
              const r1 = await fetch(`${base}/api/admin/telegram/inspect-bindings`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ botToken: sampleToken }),
              });
              assert.ok(r1.status === 401 || r1.status === 403);
              const r2 = await fetch(`${base}/api/admin/telegram/unbind-services`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ botToken: sampleToken, action: "unbind_all" }),
              });
              assert.ok(r2.status === 401 || r2.status === 403);
            });
          },
        },
        {
          name: "Обнаружение PuzzleBot, отвязка webhook/меню/описания и конфликт 409",
          run: async () => {
            const { app, adminCode } = makeIsolatedTelegramApp(sampleToken);
            const originalFetch = globalThis.fetch;
            let webhookUrl = "https://api.puzzlebot.top/webhook/645427";
            const commandsMap: Record<string, Array<{ command: string; description: string }>> = {
              default: [{ command: "start", description: "Start PuzzleBot" }, { command: "course", description: "Курс" }],
              all_private_chats: [{ command: "menu", description: "Menu" }],
            };
            let menuButton: any = { type: "web_app", text: "Открыть", web_app: { url: "https://puzzle.bot/miniapp/123" } };
            let description = "The bot is made in PuzzleBot";
            let shortDescription = "Paused";
            let pollingConflict = false;
            let deleteWebhookPayload: any = null;

            globalThis.fetch = (async (input: any, init?: any) => {
              const url = typeof input === "string" ? input : input?.url || "";
              if (!url.startsWith("https://api.telegram.org/bot")) return originalFetch(input, init);
              const method = (url.match(/\/bot[^/]+\/([^?]+)/) || [])[1] || "";
              const body = init?.body ? JSON.parse(String(init.body)) : {};
              const okJson = (result: any) =>
                new Response(JSON.stringify({ ok: true, result }), { status: 200, headers: { "content-type": "application/json" } });
              if (method === "getMe") return okJson({ id: 7123456789, is_bot: true, first_name: "VRPL", username: "RPLVIRT_bot" });
              if (method === "getWebhookInfo") return okJson({ url: webhookUrl, has_custom_certificate: false, pending_update_count: webhookUrl ? 3 : 0, ip_address: webhookUrl ? "185.10.10.10" : "" });
              if (method === "getChatMenuButton") return okJson(menuButton);
              if (method === "getMyDescription") return okJson({ description });
              if (method === "getMyShortDescription") return okJson({ short_description: shortDescription });
              if (method === "getMyCommands") return okJson(!body?.language_code ? (commandsMap[body?.scope?.type || "default"] || []) : []);
              if (method === "getUpdates") {
                if (pollingConflict) {
                  return new Response(JSON.stringify({ ok: false, error_code: 409, description: "Conflict: terminated by other getUpdates request" }), { status: 409, headers: { "content-type": "application/json" } });
                }
                return okJson([]);
              }
              if (method === "deleteWebhook") { deleteWebhookPayload = body; webhookUrl = ""; return okJson(true); }
              if (method === "deleteMyCommands") { delete commandsMap[body?.scope?.type || "default"]; return okJson(true); }
              if (method === "setChatMenuButton") { menuButton = body?.menu_button || { type: "default" }; return okJson(true); }
              if (method === "setMyDescription") { description = body?.description ?? ""; return okJson(true); }
              if (method === "setMyShortDescription") { shortDescription = body?.short_description ?? ""; return okJson(true); }
              return okJson(true);
            }) as typeof fetch;

            try {
              await withIsolatedServer(app, async (base) => {
                const inspectRes = await originalFetch(`${base}/api/admin/telegram/inspect-bindings`, {
                  method: "POST",
                  headers: { "Content-Type": "application/json", "x-code": adminCode },
                  body: JSON.stringify({ botToken: sampleToken }),
                });
                const insp: any = await inspectRes.json();
                assert.equal(insp.hasThirdPartyRisk, true);
                assert.equal(insp.webhook.service.id, "puzzlebot");
                assert.equal(insp.commandEntries.length, 2);

                const unbindRes = await originalFetch(`${base}/api/admin/telegram/unbind-services`, {
                  method: "POST",
                  headers: { "Content-Type": "application/json", "x-code": adminCode },
                  body: JSON.stringify({ botToken: sampleToken, action: "unbind_all" }),
                });
                const unb: any = await unbindRes.json();
                assert.equal(deleteWebhookPayload?.drop_pending_updates, true);
                assert.equal(unb.inspection.webhook.url, "");
                assert.equal(unb.inspection.commandEntries.length, 0);
                assert.equal(unb.inspection.menuButton.type, "default");
                assert.equal(unb.inspection.hasThirdPartyRisk, false);

                pollingConflict = true;
                const confRes = await originalFetch(`${base}/api/admin/telegram/inspect-bindings`, {
                  method: "POST",
                  headers: { "Content-Type": "application/json", "x-code": adminCode },
                  body: JSON.stringify({ botToken: sampleToken }),
                });
                const conf: any = await confRes.json();
                assert.equal(conf.pollingConflict, true);
                assert.equal(conf.hasThirdPartyRisk, true);
              });
            } finally {
              globalThis.fetch = originalFetch;
            }
          },
        },
        {
          name: "Настройка меню и ответы бота на /table, /matches, /club, /help, /rules",
          run: async () => {
            const { app, adminCode } = makeIsolatedTelegramApp(sampleToken);
            const originalFetch = globalThis.fetch;
            let syncedMenuCommands: any[] = [];
            const sentMessages: Array<{ chatId: string; text: string }> = [];

            globalThis.fetch = (async (input: any, init?: any) => {
              const url = typeof input === "string" ? input : input?.url || "";
              if (!url.startsWith("https://api.telegram.org/bot")) return originalFetch(input, init);
              const method = (url.match(/\/bot[^/]+\/([^?]+)/) || [])[1] || "";
              const body = init?.body ? JSON.parse(String(init.body)) : {};
              const okJson = (result: any) =>
                new Response(JSON.stringify({ ok: true, result }), { status: 200, headers: { "content-type": "application/json" } });
              if (method === "getMe") return okJson({ id: 7123456789, is_bot: true, first_name: "VRPL", username: "RPLVIRT_bot" });
              if (method === "getWebhookInfo") return okJson({ url: "", has_custom_certificate: false, pending_update_count: 0 });
              if (method === "getChatMenuButton") return okJson({ type: "default" });
              if (method === "getMyDescription") return okJson({ description: "" });
              if (method === "getMyShortDescription") return okJson({ short_description: "" });
              if (method === "getMyCommands") return okJson(syncedMenuCommands);
              if (method === "getUpdates") return okJson([]);
              if (method === "setMyCommands") { syncedMenuCommands = Array.isArray(body?.commands) ? body.commands : []; return okJson(true); }
              if (method === "sendMessage") { sentMessages.push({ chatId: String(body?.chat_id || ""), text: String(body?.text || "") }); return okJson({ message_id: sentMessages.length }); }
              return okJson(true);
            }) as typeof fetch;

            try {
              await withIsolatedServer(app, async (base) => {
                const unauth = await originalFetch(`${base}/api/admin/telegram/commands`);
                assert.ok(unauth.status === 401 || unauth.status === 403);
                const getRes = await originalFetch(`${base}/api/admin/telegram/commands`, { headers: { "x-code": adminCode } });
                const getData: any = await getRes.json();
                assert.ok(getData.commands.some((c: any) => c.command === "table"));
                const nextCommands = [
                  ...getData.commands,
                  { command: "rules", description: "Регламент", mode: "custom_text", replyText: "Привет, {name}! https://t.me/vrplkw", enabled: true, showInMenu: true, attachWebAppButton: false },
                ];
                const saveRes = await originalFetch(`${base}/api/admin/telegram/commands`, {
                  method: "POST",
                  headers: { "Content-Type": "application/json", "x-code": adminCode },
                  body: JSON.stringify({ commands: nextCommands, syncMenu: true }),
                });
                const saveData: any = await saveRes.json();
                assert.equal(saveData.syncedToTelegram, true);
                assert.ok(syncedMenuCommands.some((c) => c.command === "rules"));

                for (const [id, text] of [[910001, "/table"], [910002, "/matches"], [910003, "/club"], [910004, "/help"], [910005, "/rules"]] as const) {
                  const r = await originalFetch(`${base}/api/telegram/bot-webhook`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      update_id: id,
                      message: {
                        message_id: id,
                        date: Math.floor(Date.now() / 1000),
                        chat: { id: 555001122, type: "private" },
                        from: { id: 555001122, is_bot: false, first_name: "Максим", username: "max_test" },
                        text,
                      },
                    }),
                  });
                  assert.equal(r.status, 200);
                }
                assert.equal(sentMessages.length, 5);
                assert.ok(sentMessages[0].text.includes("Турнирная таблица"));
                assert.ok(sentMessages[1].text.includes("Матчи") || sentMessages[1].text.includes("Ближайшие матчи"));
                assert.ok(sentMessages[2].text.includes("Ваш клуб"));
                assert.ok(sentMessages[3].text.includes("/rules") && sentMessages[3].text.includes("/table"));
                assert.ok(sentMessages[4].text.includes("Привет, Максим!"));

                const resetRes = await originalFetch(`${base}/api/admin/telegram/commands/reset`, {
                  method: "POST",
                  headers: { "Content-Type": "application/json", "x-code": adminCode },
                  body: JSON.stringify({ mode: "replace", syncMenu: true }),
                });
                const resetData: any = await resetRes.json();
                assert.equal(resetData.commands.some((c: any) => c.command === "rules"), false);
              });
            } finally {
              globalThis.fetch = originalFetch;
            }
          },
        },
      ],
    },
  ];
}
