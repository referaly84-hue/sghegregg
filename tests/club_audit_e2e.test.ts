import assert from "node:assert/strict";
import { describe, it } from "node:test";
import express from "express";
import { registerCoreConfigModule } from "../server_core_config.ts";
import { checkBankSpendingLimit, ensureClubBankStore } from "../server_club_bank.ts";
import { saveMatchBonusRecord, type MatchBonusContext } from "../server_match_bonuses.ts";
import {
  registerAwayLogisticsRoutes,
  type AwayLogisticsServerContext,
} from "../server_away_logistics.ts";
import {
  getClubCommunityHub,
  type StadiumActivitiesServerContext,
} from "../server_stadium_activities.ts";
import {
  settleClubBoardGoals,
  type BoardGoalsContext,
} from "../server_board_goals.ts";
import {
  buildTeamMatchPsychologyImpact,
  evaluateClubDramaAfterMatch,
  getClubDramaSnapshot,
  recordKeyPlayerSaleDramaImpact,
  type ClubDramaContext,
} from "../server_club_drama.ts";
import { type PlayerMoraleContext } from "../server_player_morale.ts";
import { type RelationshipsContext } from "../server_relationships.ts";
import { buildDisciplinaryProfile } from "../src/broadcast_engine.ts";
import { registerMatchEngineModule } from "../server_match_engine.ts";
import { registerTacticsFatigueModule } from "../server_tactics_fatigue.ts";

function makeMinimalSrvCtx(db: any = {}) {
  const srv: any = {
    db,
    PUBLIC_ROOT_DIR: "/app/applet/public",
    DIST_ROOT_DIR: "/app/applet/dist",
    APP_VERSION: "1.0.0-test",
    DEFAULT_GEMINI_PRIMARY_MODEL: "gemini-2.5-flash",
    S: () => "2026/27",
    clamp: (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n)),
    uid: () => `uid_${Math.random().toString(36).slice(2, 10)}`,
    ROLE_KEYS: ["captain", "penalty", "freekickNear", "freekickFar", "cornerRight", "cornerLeft"],
    ROLE_LABELS: {
      captain: "Капитан",
      penalty: "Пенальтист",
      freekickNear: "Штрафные (близ.)",
      freekickFar: "Штрафные (даль.)",
      cornerRight: "Угловые (прав.)",
      cornerLeft: "Угловые (лев.)",
    },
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

describe("Club Manager Audit & Fixes E2E", () => {
  it("1. Staff roles cover set_pieces/attack, coaches have numeric reputation, and free-agent pool seeds safely", () => {
    const db: any = {
      staff: [],
      settings: {},
      teams: [{ id: "t1", name: "Спартак", comp: "rpl" }],
    };
    const srv = makeMinimalSrvCtx(db);

    assert.equal(srv.STAFF_ROLES.set_pieces.title, "Тренер по стандартам");
    assert.equal(srv.STAFF_ROLES.attack.title, "Тренер по атаке");

    const generated = srv.generateClubStaff("t1", "Спартак", "rpl");
    const head = generated.find((s: any) => s.role === "head");
    assert.ok(head, "Head coach must be generated");
    assert.equal(typeof head.reputation, "number");
    assert.ok(head.reputation >= 50 && head.reputation <= 100);
    assert.ok(head.temperament || head.styleTitle);

    const added = srv.ensureFreeAgentStaffPool(db);
    assert.ok(added >= 8, "Initial free-agent staff pool must be seeded when empty");
    const freeCoaches = db.staff.filter((s: any) => !s.teamId);
    assert.ok(freeCoaches.some((s: any) => s.role === "head" && typeof s.reputation === "number"));

    // Idempotent second call shouldn't duplicate
    const addedAgain = srv.ensureFreeAgentStaffPool(db);
    assert.equal(addedAgain, 0);

    // Respect noAutoStaff when empty
    const dbDisabled: any = { staff: [], settings: { noAutoStaff: true }, teams: [] };
    assert.equal(srv.ensureFreeAgentStaffPool(dbDisabled), 0);
  });

  it("2. VLF Bank spendingLimits actively block overspending in match bonuses and away logistics", async () => {
    const db: any = {
      teams: [
        { id: "t1", name: "Спартак", city: "Москва", comp: "rpl", budget: 10_000_000, stadium: "Лукойл Арена" },
        { id: "t2", name: "Зенит", city: "Санкт-Петербург", comp: "rpl", budget: 10_000_000, stadium: "Газпром Арена" },
      ],
      players: [
        { id: "p1", name: "Манфред Угальде", pos: "ЦФ", teamId: "t1", available: true },
      ],
      fixtures: [
        {
          id: "fx1",
          comp: "rpl",
          season: "2026/27",
          home: "t2",
          away: "t1",
          date: "2099-09-10",
          time: "19:00",
          status: "scheduled",
        },
      ],
      matchBonuses: {},
      awayLogistics: {},
      budgetHistory: [],
      clubNotifications: [],
      clubCamps: {},
    };
    ensureClubBankStore(db, "t1");
    db.clubBank.t1 = {
      spendingLimits: {
        transfers: 500_000,
        logistics: 5_000,
        bonuses: 100_000,
      },
    };

    // Direct helper check for transfers
    const trBlocked = checkBankSpendingLimit(db, "t1", "transfers", 750_000);
    assert.equal(trBlocked.ok, false);
    assert.match((trBlocked as any).error, /лимит VLF Банка/);

    // Match bonuses check
    const bonusCtx: MatchBonusContext = {
      getDb: () => db,
      save: () => {},
      S: () => "2026/27",
      uid: () => "u_b1",
      team: (id) => db.teams.find((t: any) => t.id === id) || null,
      tn: (id) => db.teams.find((t: any) => t.id === id)?.name || id,
      player: (id) => db.players.find((p: any) => p.id === id) || null,
      squadOf: (tid) => db.players.filter((p: any) => p.teamId === tid),
      loanPoolFor: () => [],
      fx: (id) => db.fixtures.find((f: any) => f.id === id) || null,
      isIntraSquad: () => false,
      realAt: (f: any) => new Date(`${f?.date || "2099-09-10"}T${f?.time || "19:00"}:00Z`),
      compName: () => "РПЛ",
      tg: () => {},
      needClub: (req: any, _res: any, next: any) => { req.tid = "t1"; next(); },
      fail: (res: any, msg: string, code = 400) => res.status(code).json({ ok: 0, error: msg }),
    };

    const blockedBonus = saveMatchBonusRecord(bonusCtx, "fx1", "t1", {
      teamBonus: { enabled: true, condition: "win", amount: 250_000 },
      playerBonuses: [],
    });
    assert.equal(blockedBonus.ok, false);
    assert.match(blockedBonus.error || "", /лимит VLF Банка/);

    // Compliant bonus passes
    const okBonus = saveMatchBonusRecord(bonusCtx, "fx1", "t1", {
      teamBonus: { enabled: true, condition: "win", amount: 80_000 },
      playerBonuses: [],
    });
    assert.equal(okBonus.ok, true);

    // Admin bypass works
    const adminBonus = saveMatchBonusRecord(
      bonusCtx,
      "fx1",
      "t1",
      { teamBonus: { enabled: true, condition: "win", amount: 300_000 }, playerBonuses: [] },
      { byAdmin: true }
    );
    assert.equal(adminBonus.ok, true);

    // Away logistics route check
    const app = express();
    app.use(express.json());
    const logCtx: AwayLogisticsServerContext = {
      getDb: () => db,
      save: () => {},
      S: () => "2026/27",
      uid: () => "u_l1",
      team: bonusCtx.team,
      tn: bonusCtx.tn,
      teamLogo: () => "",
      fx: bonusCtx.fx,
      pubFx: (f: any) => f,
      isIntraSquad: () => false,
      isFinalMatch: () => false,
      realAt: (f: any) => new Date(`${f?.date || "2099-09-10"}T${f?.time || "19:00"}:00Z`),
      compName: () => "РПЛ",
      isClubOwned: () => true,
      needClub: (req: any, _res: any, next: any) => {
        req.tid = "t1";
        req.me = { role: "club" };
        next();
      },
      fail: bonusCtx.fail,
      hasLLM: () => false,
    };
    registerAwayLogisticsRoutes(app, logCtx);

    const server = app.listen(0);
    const port = (server.address() as any).port;
    try {
      const respBlocked = await fetch(`http://127.0.0.1:${port}/api/club/logistics/save`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fixtureId: "fx1",
          selection: {
            transport: "flight_charter",
            delegation: "vip_media",
            hotel: "resort_5",
            arrival: "minus_36h",
          },
        }),
      });
      assert.equal(respBlocked.status, 400);
      const dataBlocked: any = await respBlocked.json();
      assert.match(String(dataBlocked.error || ""), /лимит VLF Банка/);

      // Raising limit allows budget logistics plan
      db.clubBank.t1.spendingLimits.logistics = 500_000;
      const respAllowed = await fetch(`http://127.0.0.1:${port}/api/club/logistics/save`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fixtureId: "fx1",
          selection: { transport: "rail_vip", hotel: "chain_4", arrival: "minus_24h" },
        }),
      });
      assert.equal(respAllowed.status, 200);
      const dataAllowed: any = await respAllowed.json();
      assert.equal(dataAllowed.ok, true);
    } finally {
      server.close();
    }
  });

  it("3. Community Hub resolves coachName via staff/getCoachForTeam and Board Goals alerts emit `message`", () => {
    const db: any = {
      teams: [{ id: "t1", name: "Спартак", city: "Москва", comp: "rpl", budget: 12_000_000, reputation: 80 }],
      players: [{ id: "p1", name: "Барко", pos: "АП", teamId: "t1", rating: 82 }],
      staff: [{ id: "s1", teamId: "t1", role: "head", name: "Хуан Карседо", age: 52 }],
      fixtures: [],
      clubNotifications: [],
      boardGoals: {},
      leagueTable: [{ id: "t1", p: 30, pts: 64, gf: 55, ga: 24, w: 20, d: 4, l: 6 }],
    };

    const stadiumCtx: StadiumActivitiesServerContext = {
      getDb: () => db,
      save: () => {},
      S: () => "2026/27",
      uid: () => "st_1",
      team: (id) => db.teams.find((t: any) => t.id === id) || null,
      tn: (id) => db.teams.find((t: any) => t.id === id)?.name || id,
      teamLogo: () => "",
      fx: () => null,
      pubFx: (f: any) => f,
      isIntraSquad: () => false,
      isFinalMatch: () => false,
      realAt: () => new Date("2026-08-20T19:00:00Z"),
      compName: () => "РПЛ",
      isClubOwned: () => true,
      needClub: (_req: any, _res: any, next: any) => next(),
      admin: (_req: any, _res: any, next: any) => next(),
      fail: (res, msg, code = 400) => res.status(code).json({ ok: 0, error: msg }),
      getCoachForTeam: (tid) => db.staff.find((s: any) => s.teamId === tid && s.role === "head") || null,
      findStadiumForTeam: () => ({ id: "st1", name: "Лукойл Арена", capacity: 45360 }),
      findStadiumById: () => ({ id: "st1", name: "Лукойл Арена", capacity: 45360 }),
      resolveFixtureStadiumId: () => "st1",
      getMatchOfTheTourInfo: () => ({ isMatchOfTheTour: false, reason: "", manual: null }),
      table: () => db.leagueTable,
      playersOfTeam: (tid) => db.players.filter((p: any) => p.teamId === tid),
      getCurrentGameDate: () => "2026-08-20",
    };

    const hub = getClubCommunityHub(stadiumCtx, "t1");
    assert.ok(hub);
    assert.equal(hub.coachName, "Хуан Карседо");

    const boardCtx: BoardGoalsContext = {
      getDb: () => db,
      save: () => {},
      S: () => "2026/27",
      uid: () => "bg_1",
      team: stadiumCtx.team,
      tn: stadiumCtx.tn,
      teamLogo: () => "",
      compName: () => "РПЛ",
      table: () => db.leagueTable,
      seasonFx: () => db.fixtures || [],
      needClub: (_req: any, _res: any, next: any) => next(),
      admin: (_req: any, _res: any, next: any) => next(),
      fail: stadiumCtx.fail,
      getFinesSummary: () => ({ finesCount: 0, totalFinesRub: 0, totalFinesEur: 0 }),
      getInitialBudgetForTeam: () => 12_000_000,
    };

    const settled = settleClubBoardGoals(boardCtx, "t1", { force: true });
    assert.equal(settled.ok, true);
    assert.equal(db.clubNotifications.length, 1);
    assert.ok(db.clubNotifications[0].message && db.clubNotifications[0].message.length > 5, "Notification must populate `message` for frontend inbox");
  });

  it("4. Locker-room drama & player morale measurably impact Light match profile, referee tension, and AI match prompts", async () => {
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
        // Deliberately legacy-style coach missing temperament/styleTitle/numeric rep
        { id: "sx1", name: "Валерий Карпин", role: "head", teamId: "t_chaos", reputation: "Высокая" },
      ],
      ownerProfiles: {
        "club:t_calm": { displayName: "Гендир 1" },
        "club:t_chaos": { displayName: "Гендир 2" },
      },
      playerRelationships: {},
      playerMorale: {
        pc1: { bonusDelta: 22 },
        pc2: { bonusDelta: 20 },
        px1: { coachFriction: 75, bonusDelta: -18 },
        px2: { bonusDelta: -22 },
      },
      clubFavoritePlayers: {},
      clubFanRatings: {},
      clubNotifications: [],
      staffOffers: [],
      fixtures: [
        {
          id: "fx_test",
          comp: "rpl",
          season: "2026/27",
          home: "t_calm",
          away: "t_chaos",
          date: "2026-09-01",
          time: "19:30",
          status: "scheduled",
        },
      ],
      derbies: [],
      referees: [{ name: "Мягкий Судья", bio: "Либеральный арбитр, редко достаёт карточки", matches: 10, yellows: 24, reds: 0 }],
    };

    const srv = makeMinimalSrvCtx(db);
    // Override getCoachForTeam for legacy enrichment verification
    srv.getCoachForTeam = (tid: string) => {
      const s = db.staff.find((x: any) => x.teamId === tid && x.role === "head");
      if (tid === "t_chaos") {
        return { ...s, reputation: 82, temperament: "Вспыльчивый и принципиальный", styleTitle: "Агрессивный прессинг" };
      }
      return s;
    };

    const relCtx: RelationshipsContext = {
      getDb: () => db,
      save: () => {},
      S: () => "2026/27",
      uid: srv.uid,
      team: srv.team,
      tn: srv.tn,
      teamLogo: () => "",
      player: srv.player,
      rosterOf: srv.rosterOf,
      squadOf: srv.squadOf,
      getCoachForTeam: srv.getCoachForTeam,
      isClubOwned: () => true,
      isAvail: srv.isAvail,
      getTransferWindowState: () => ({ windowId: "2026/27_w1", isOpen: true }),
      getCurrentGameDate: () => "2026-09-01",
      ensureOwnerProfile: (key, hint) => (db.ownerProfiles[key] ||= { displayName: hint || "Гендир" }),
      needClub: (_req, _res, next) => next(),
      fail: (res, msg, code = 400) => res.status(code).json({ ok: 0, error: msg }),
      cleanTxt: (v) => String(v || "").trim(),
      compName: (id) => id.toUpperCase(),
    };
    const dramaCtx: ClubDramaContext = {
      getDb: () => db,
      save: () => {},
      S: () => "2026/27",
      uid: srv.uid,
      todayMsk: () => "2026-09-01",
      getCurrentGameDate: () => "2026-09-01",
      team: srv.team,
      tn: srv.tn,
      teamLogo: () => "",
      player: srv.player,
      rosterOf: srv.rosterOf,
      squadOf: srv.squadOf,
      getCoachForTeam: srv.getCoachForTeam,
      isClubOwned: () => true,
      isAvail: srv.isAvail,
      cleanTxt: relCtx.cleanTxt,
      compName: relCtx.compName,
      needClub: relCtx.needClub,
      fail: relCtx.fail,
      getRelationshipsCtx: () => relCtx,
    };
    const moraleCtx: PlayerMoraleContext = {
      getDb: () => db,
      save: () => {},
      S: () => "2026/27",
      team: srv.team,
      tn: srv.tn,
      player: srv.player,
      squadOf: srv.squadOf,
      rosterOf: srv.rosterOf,
      getMatch: () => null,
      table: () => [],
      ageOfPlayer: () => 25,
      isAvail: srv.isAvail,
      getCoachForTeam: srv.getCoachForTeam,
      getTransferWindowState: relCtx.getTransferWindowState,
      needClub: relCtx.needClub,
      fail: relCtx.fail,
      cleanTxt: relCtx.cleanTxt,
      compName: relCtx.compName,
    };

    // Trigger scandal, active conflict, and key-sale pressure in t_chaos
    db.clubConflicts = [
      {
        id: "cf1",
        teamId: "t_chaos",
        axis: "player_coach",
        severity: "critical",
        tension: 82,
        title: "Бунтарь Форвард ↔ Валерий Карпин",
        summary: "Открытая ссора на тренировке",
        reasonTags: ["Разлад"],
        playerId: "px1",
        playerName: "Бунтарь Форвард",
        status: "active",
        createdAt: "2026-09-01T10:00:00Z",
        updatedAt: "2026-09-01T10:00:00Z",
      },
    ];
    db.clubScandals = [
      {
        id: "sc1",
        teamId: "t_chaos",
        category: "locker_explosion",
        severity: "explosive",
        title: "Разлад в раздевалке Кризис ФК",
        summary: "Игроки разделились на группировки",
        tags: ["Раздевалка"],
        involvedPlayerIds: ["px1", "px2"],
        involvedPlayerNames: ["Бунтарь Форвард", "Обиженный Капитан"],
        coachName: "Валерий Карпин",
        directorName: "Гендир 2",
        status: "active",
        createdAt: "2026-09-01T10:00:00Z",
        updatedAt: "2026-09-01T10:00:00Z",
      },
    ];
    // Simulate key player sale pressure + check legacy coach temperament resolved as "proud"
    recordKeyPlayerSaleDramaImpact(dramaCtx, "t_chaos", { id: "sold_star", name: "Звезда", starter: true, ovr: 82 });
    const chaosSnap = getClubDramaSnapshot(dramaCtx, "t_chaos");
    assert.ok(chaosSnap.coachPressure);
    assert.ok(chaosSnap.coachPressure.breakdown.temperamentMult > 1.1, "Legacy head coach should inherit fiery/proud multiplier from enriched profile");

    // Simulate 4-match slump + key-sale pressure so coach enters brink genuinely via recomputeCoachPressure
    db.coachPressures.t_chaos.lossStreak = 4;
    db.coachPressures.t_chaos.winlessStreak = 5;
    db.coachPressures.t_chaos.heavyLossPoints = 10;
    const chaosAfterSlump = getClubDramaSnapshot(dramaCtx, "t_chaos");
    assert.equal(chaosAfterSlump.coachPressure?.status, "brink");

    const psyCalm = buildTeamMatchPsychologyImpact(dramaCtx, moraleCtx, "t_calm", { starters: ["pc1", "pc2"], bench: [] });
    const psyChaos = buildTeamMatchPsychologyImpact(dramaCtx, moraleCtx, "t_chaos", { starters: ["px1", "px2"], bench: [] });

    assert.ok(psyCalm.powerMod > 0, `Expected positive powerMod for calm harmonious club, got ${psyCalm.powerMod}`);
    assert.ok(psyChaos.powerMod <= -0.4, `Expected significant negative powerMod for scandal-hit club, got ${psyChaos.powerMod}`);
    assert.ok(psyChaos.tensionLevel >= 70);
    assert.ok(psyChaos.starterAlertsByPid.px1.length > 0);
    assert.match(psyChaos.promptSummary, /скандал|конфликт|отставк/i);

    // Wire tactics & match engine modules to test end-to-end context + Light profile + referee discipline
    srv.getDramaCtx = () => dramaCtx;
    srv.getMoraleCtx = () => moraleCtx;
    srv.getLogisticsCtx = () => ({
      getDb: () => db,
      S: () => "2026/27",
      team: srv.team,
      tn: srv.tn,
      teamLogo: () => "",
      fx: srv.fx,
      pubFx: (f: any) => f,
      isIntraSquad: () => false,
      isFinalMatch: () => false,
      realAt: srv.realAt,
      compName: () => "РПЛ",
    });
    srv.getBonusesCtx = () => ({
      getDb: () => db,
      S: () => "2026/27",
      team: srv.team,
      tn: srv.tn,
      fx: srv.fx,
      player: srv.player,
      squadOf: srv.squadOf,
      loanPoolFor: () => [],
      isIntraSquad: () => false,
      isFinalMatch: () => false,
    });
    srv.getStadiumActCtx = () => ({
      getDb: () => db,
      S: () => "2026/27",
      team: srv.team,
      tn: srv.tn,
      teamLogo: () => "",
      fx: srv.fx,
      pubFx: (f: any) => f,
      isClubOwned: () => true,
      isIntraSquad: () => false,
      isFinalMatch: () => false,
      compName: () => "РПЛ",
      realAt: srv.realAt,
      hasLLM: () => false,
      findStadiumForTeam: () => ({ id: "st1", name: "Арена 1", capacity: 35000 }),
      findStadiumById: () => ({ id: "st1", name: "Арена 1", capacity: 35000 }),
      resolveFixtureStadiumId: () => "st1",
      getMatchOfTheTourInfo: () => ({ isMatchOfTheTour: false, reason: "" }),
      table: () => [],
      playersOfTeam: srv.rosterOf,
      getCoachForTeam: srv.getCoachForTeam,
      getCurrentGameDate: () => "2026-09-01",
    });
    srv.assignFormationSlots = () => ({ entries: [] });
    srv.getLineup = (_f: any, tid: string) => ({
      formation: "4-3-3",
      starters: tid === "t_calm"
        ? ["pc1", "pc2", ...Array.from({ length: 9 }, (_, i) => `pc_ex_${i}`)]
        : ["px1", "px2", ...Array.from({ length: 9 }, (_, i) => `px_ex_${i}`)],
      bench: [],
      roles: {},
      tactics: "",
      speech: "",
      training: "",
    });
    srv.getMatch = () => null;
    srv.buildTeamMatchPsychologyImpact = buildTeamMatchPsychologyImpact;

    registerTacticsFatigueModule(srv);
    registerMatchEngineModule(srv);

    const ctxBuilt = await srv.buildCtx(db.fixtures[0]);
    assert.ok(ctxBuilt.psychology?.home && ctxBuilt.psychology?.away);
    assert.ok(ctxBuilt.psychology.away.tensionLevel >= 70);

    // Even with a soft referee, active scandals prevent downgrading match to "calm"
    const disc = buildDisciplinaryProfile(ctxBuilt, false, false, false);
    assert.notEqual(disc.tier, "calm", "Active dressing-room scandal must prevent 'calm' disciplinary profile");
    assert.ok(disc.staffBenchCardProb > 0.03);

    // Compute Light match profile with vs without psychology difference
    const profWithPsy = srv.computeLightMatchProfile(ctxBuilt);
    const ctxNeutral = { ...ctxBuilt, psychology: { home: null, away: null } };
    const profWithoutPsy = srv.computeLightMatchProfile(ctxNeutral);

    assert.ok(profWithPsy.powH > profWithoutPsy.powH, "Harmonious home club should gain powH over neutral baseline");
    assert.ok(profWithPsy.powA < profWithoutPsy.powA, "Scandal-hit away club should lose powA compared to neutral baseline");
    assert.match(profWithPsy.psychologyHint, /Разлад|атмосфер|скандал/i);

    const userPrompt = srv.buildUser(ctxBuilt, 1, 90, null, [], "light");
    assert.match(userPrompt, /5\.1\. ПСИХОЛОГИЯ, КОНФЛИКТЫ И АТМОСФЕРА В РАЗДЕВАЛКЕ/);
    assert.match(userPrompt, /Психологический фон:/);
  });
});
