import assert from "node:assert/strict";
import { describe, it } from "node:test";
import express from "express";
import { registerCoreConfigModule } from "../server_core_config.ts";
import { registerPublicHelpersModule } from "../server_public_helpers.ts";
import {
  computeStaffTeamImpact,
  registerTacticsFatigueModule,
  scoreStaffSpecialist,
} from "../server_tactics_fatigue.ts";
import { registerMatchEngineModule } from "../server_match_engine.ts";
import { registerTmUtilsModule } from "../server_tm_utils.ts";
import { registerClubOpsModule } from "../server_club_ops.ts";
import { registerAdminCoreModule } from "../server_admin_core.ts";
import { registerTelegramAiModule } from "../server_telegram_ai.ts";
import { checkBankSpendingLimit, ensureClubBankStore } from "../server_club_bank.ts";
import {
  registerCampsAndTournamentsRoutes,
  type CampsTournamentsContext,
} from "../server_camps_tournaments.ts";
import {
  registerStadiumActivitiesRoutes,
  type StadiumActivitiesServerContext,
} from "../server_stadium_activities.ts";

function buildFullTestSrv(db: any, app?: express.Express) {
  let seq = 1;
  const tgLog: string[] = [];
  const srv: any = {
    app,
    db,
    DATA_DIR: "/tmp",
    PUBLIC_ROOT_DIR: "/app/applet/public",
    DIST_ROOT_DIR: "/app/applet/dist",
    APP_VERSION: "1.0.0-test",
    DEFAULT_GEMINI_PRIMARY_MODEL: "gemini-2.5-flash",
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
    S: () => db.settings?.season || "2026/27",
    clamp: (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n)),
    uid: () => `u_${seq++}_${Math.random().toString(36).slice(2, 6)}`,
    save: () => {},
    tg: (msg: string) => tgLog.push(msg),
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
    computeBreakWindow: (start: string, _days: number) => ({ start, end: start }),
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
    getLogisticsCtx: () => ({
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
    }),
    getBonusesCtx: () => ({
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
    }),
    getStadiumActCtx: () => ({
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
      findStadiumForTeam: () => ({ id: "st1", name: "Арена", capacity: 35000 }),
      findStadiumById: () => ({ id: "st1", name: "Арена", capacity: 35000 }),
      resolveFixtureStadiumId: () => "st1",
      getMatchOfTheTourInfo: () => ({ isMatchOfTheTour: false, reason: "" }),
      table: () => [],
      playersOfTeam: srv.rosterOf,
      getCoachForTeam: srv.getCoachForTeam,
      getCurrentGameDate: () => "2026-09-10",
    }),
    needClub: (req: any, _res: any, next: any) => {
      const role = String(req.headers["x-test-role"] || "club");
      const tid = String(req.headers["x-test-tid"] || "t1");
      req.tid = tid;
      req.me = { role, teamId: tid };
      next();
    },
    admin: (req: any, res: any, next: any) => {
      const role = String(req.headers["x-test-role"] || "admin");
      if (role !== "admin") return res.status(403).json({ ok: 0, error: "Forbidden" });
      req.me = { role: "admin" };
      next();
    },
    fail: (res: any, msg: string, code = 400) => res.status(code).json({ ok: 0, error: msg }),
    getLineup: (_f: any, tid: string) => ({
      formation: "4-3-3",
      starters: (db.players || []).filter((p: any) => p.teamId === tid && p.starter).map((p: any) => p.id),
      bench: (db.players || []).filter((p: any) => p.teamId === tid && !p.starter).map((p: any) => p.id),
      roles: {},
      tactics: "",
      speech: "",
      training: "",
    }),
    tgLog,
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

describe("Regression fixes for audit exploits & coaching impact", () => {
  it("1. Prevents naturalization & position editing cheat by clubs, enforcing admin moderation + RPL legion limit", async () => {
    // 2026/27 RPL squad limit is 12 legionnaires; create 12 foreign + 1 Russian + 1 foreign target
    const players: any[] = [];
    for (let i = 1; i <= 12; i++) {
      players.push({
        id: `leg_${i}`,
        teamId: "t1",
        name: `Легионер ${i}`,
        pos: "ЦП",
        nation: "Бразилия",
        altPositions: [],
      });
    }
    players.push({
      id: "rus_1",
      teamId: "t1",
      name: "Иван Петров",
      pos: "ЦЗ",
      nation: "Россия",
      altPositions: [],
    });
    players.push({
      id: "bra_1",
      teamId: "t1",
      name: "Жоао Силва",
      pos: "АП",
      nation: "Бразилия",
      altPositions: ["ЛВ"],
    });

    const db: any = {
      settings: { season: "2026/27" },
      teams: [{ id: "t1", name: "Тест ФК", comp: "rpl", city: "Москва" }],
      players,
      squads: { t1: players.map((p) => p.id) },
      squadEditRequests: [],
      clubNotifications: [],
      staff: [],
      staffRoles: [],
      staffDiscipline: {},
      fixtures: [],
    };

    const app = express();
    app.use(express.json());
    buildFullTestSrv(db, app);

    const server = app.listen(0);
    const port = (server.address() as any).port;
    const base = `http://127.0.0.1:${port}`;
    try {
      // 1a. Club tries to naturalize Brazilian player to Russia -> MUST go to pending approval, nation unchanged
      const natRes = await fetch(`${base}/api/club/squad/nation`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-test-role": "club", "x-test-tid": "t1" },
        body: JSON.stringify({ playerId: "bra_1", nation: "Россия" }),
      });
      assert.equal(natRes.status, 200);
      const natBody: any = await natRes.json();
      assert.equal(natBody.ok, 1);
      assert.equal(natBody.pendingApproval, true);
      assert.equal(natBody.nation, "Бразилия");
      assert.equal(db.players.find((p: any) => p.id === "bra_1").nation, "Бразилия");
      assert.equal(db.squadEditRequests.filter((r: any) => r.status === "pending").length, 1);
      const natReqId = natBody.request.id;

      // 1b. Duplicate identical nation request rejected
      const dupRes = await fetch(`${base}/api/club/squad/nation`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-test-role": "club", "x-test-tid": "t1" },
        body: JSON.stringify({ playerId: "bra_1", nation: "Россия" }),
      });
      assert.equal(dupRes.status, 400);

      // 1c. Club tries to change positions -> MUST go to pending approval, pos/altPositions unchanged
      const posRes = await fetch(`${base}/api/club/squad/positions`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-test-role": "club", "x-test-tid": "t1" },
        body: JSON.stringify({ playerId: "bra_1", pos: "ЦФ", altPositions: ["ЛВ", "ПВ"] }),
      });
      assert.equal(posRes.status, 200);
      const posBody: any = await posRes.json();
      assert.equal(posBody.pendingApproval, true);
      assert.equal(posBody.pos, "АП");
      assert.equal(db.players.find((p: any) => p.id === "bra_1").pos, "АП");
      const posReqId = posBody.request.id;

      // 1d. Club can cancel its own pending position request
      const cancelRes = await fetch(`${base}/api/club/squad/edit-cancel`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-test-role": "club", "x-test-tid": "t1" },
        body: JSON.stringify({ requestId: posReqId }),
      });
      assert.equal(cancelRes.status, 200);
      assert.equal(db.squadEditRequests.find((r: any) => r.id === posReqId).status, "cancelled");

      // 1e. Club resubmits position change & Admin views pending requests
      const posRes2 = await fetch(`${base}/api/club/squad/positions`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-test-role": "club", "x-test-tid": "t1" },
        body: JSON.stringify({ playerId: "bra_1", pos: "ЦФ", altPositions: ["ЛВ"] }),
      });
      const posBody2: any = await posRes2.json();
      const posReqId2 = posBody2.request.id;

      const admListRes = await fetch(`${base}/api/admin/squad-edit-requests`, {
        headers: { "x-test-role": "admin" },
      });
      assert.equal(admListRes.status, 200);
      const admList: any = await admListRes.json();
      assert.equal(admList.pending.length, 2);

      // 1f. Admin rejects nationality cheat request -> nation remains Бразилия, notification pushed
      const rejRes = await fetch(`${base}/api/admin/squad-edit-request/respond`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-test-role": "admin" },
        body: JSON.stringify({ requestId: natReqId, action: "reject", reason: "Нет паспорта РФ" }),
      });
      assert.equal(rejRes.status, 200);
      assert.equal(db.players.find((p: any) => p.id === "bra_1").nation, "Бразилия");
      assert.ok(db.clubNotifications.some((n: any) => n.teamId === "t1" && n.subtype === "rejected"));

      // 1g. Admin approves position request -> player positions updated + notification pushed
      const appPosRes = await fetch(`${base}/api/admin/squad-edit-request/respond`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-test-role": "admin" },
        body: JSON.stringify({ requestId: posReqId2, action: "approve" }),
      });
      assert.equal(appPosRes.status, 200);
      const bra1 = db.players.find((p: any) => p.id === "bra_1");
      assert.equal(bra1.pos, "ЦФ");
      assert.deepEqual(bra1.altPositions, ["ЛВ"]);
      assert.ok(db.clubNotifications.some((n: any) => n.teamId === "t1" && n.subtype === "approved"));

      // 1h. Russian player -> foreign submitted by club -> Admin approve blocked by RPL 12+7 limit (already 13 leg in squad!)
      const rusReqRes = await fetch(`${base}/api/club/squad/nation`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-test-role": "club", "x-test-tid": "t1" },
        body: JSON.stringify({ playerId: "rus_1", nation: "Аргентина" }),
      });
      const rusReq: any = await rusReqRes.json();
      const rusAppBlocked = await fetch(`${base}/api/admin/squad-edit-request/respond`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-test-role": "admin" },
        body: JSON.stringify({ requestId: rusReq.request.id, action: "approve" }),
      });
      assert.equal(rusAppBlocked.status, 400);
      assert.equal(db.players.find((p: any) => p.id === "rus_1").nation, "Россия");

      // 1i. Direct Admin call to /api/club/squad/nation applies immediately without pending queue
      const admDirectRes = await fetch(`${base}/api/club/squad/nation`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-test-role": "admin", "x-test-tid": "t1" },
        body: JSON.stringify({ playerId: "bra_1", nation: "Армения" }),
      });
      assert.equal(admDirectRes.status, 200);
      const admDirect: any = await admDirectRes.json();
      assert.equal(admDirect.pendingApproval, false);
      assert.equal(db.players.find((p: any) => p.id === "bra_1").nation, "Армения");
    } finally {
      server.close();
    }
  });

  it("2. Uses dynamic staff quality for ALL standard & custom roles, updates fatigue & Light engine, and passes ALL staff to AI", async () => {
    const eliteStaff = [
      { id: "sh1", teamId: "t_elite", role: "head", name: "Элитный Тренер", age: 52, reputation: 92, verified: true, bio: "Системный прессинг и тотальный контроль мяча с глубокой вариативностью.", specialty: "Высокий прессинг" },
      { id: "sa1", teamId: "t_elite", role: "assistant", name: "Сильный Ассистент", age: 45, reputation: 86, verified: true, bio: "Разбор соперников и подстраховка флангов.", specialty: "Компактность линий" },
      { id: "sg1", teamId: "t_elite", role: "gk", name: "Тренер Вратарей Про", age: 49, reputation: 88, verified: true, bio: "Работа на выходах и игра ногами.", specialty: "Вратарская школа" },
      { id: "sf1", teamId: "t_elite", role: "fitness", name: "Топ Физрук", age: 43, reputation: 90, verified: true, bio: "Микроциклы восстановления и пиковая скорость на 75-90 минутах.", specialty: "Скоростная выносливость" },
      { id: "sd1", teamId: "t_elite", role: "doctor", name: "Профессор Медицины", age: 55, reputation: 91, verified: true, bio: "Биохимический контроль усталости и профилактика мышечных травм.", specialty: "Реабилитация и восстановление" },
      { id: "sp1", teamId: "t_elite", role: "set_pieces", name: "Мастер Стандартов", age: 41, reputation: 87, verified: true, bio: "Розыгрыши угловых и штрафных ударов.", specialty: "Угловые и штрафные" },
      { id: "sat1", teamId: "t_elite", role: "attack", name: "Тренер Атаки", age: 44, reputation: 88, verified: true, bio: "Завершение атак и игра в штрафной площади.", specialty: "Реализация моментов" },
      { id: "san1", teamId: "t_elite", role: "analyst", name: "Видеоаналитик xG", age: 38, reputation: 85, verified: true, bio: "Анализ xG, билд-апа и зон прессинга соперника.", specialty: "xG-аналитика и видеоразбор" },
      { id: "c_psy", teamId: "t_elite", role: "c_psych", roleTitle: "Спортивный психолог", name: "Доктор Ментальности", age: 46, reputation: 84, verified: true, bio: "Устойчивость под давлением трибун и сплочённость раздевалки.", specialty: "Психология и мотивация", brief: "Спокойствие в концовках" },
      { id: "c_thr", teamId: "t_elite", role: "c_throwins", roleTitle: "Тренер по аутам", name: "Томас Гроннемарк", age: 48, reputation: 83, verified: true, bio: "Длинные и быстрые вбрасывания аутов в финальной трети.", specialty: "Ауты и стандарты", brief: "Быстрый ввод в атаку" },
    ];

    const weakStaff = [
      { id: "wh1", teamId: "t_weak", role: "head", name: "Новичок Тренер", age: 27, reputation: 45, pending: true },
      { id: "wf1", teamId: "t_weak", role: "fitness", name: "Стажёр Физрук", age: 25, reputation: 44, pending: true },
      { id: "wd1", teamId: "t_weak", role: "doctor", name: "Дежурный Фельдшер", age: 26, reputation: 46, pending: true },
    ];

    // Verify dynamic specialist impact differences (not fixed +0.8/+0.7 constants)
    const impactElite = computeStaffTeamImpact({ staff: eliteStaff });
    const impactWeak = computeStaffTeamImpact({ staff: weakStaff });
    assert.ok(
      impactElite.recoveryPerDayBonus > impactWeak.recoveryPerDayBonus + 0.5,
      `Elite medical/fitness (${impactElite.recoveryPerDayBonus}) must noticeably outperform weak staff (${impactWeak.recoveryPerDayBonus})`
    );
    assert.ok(impactElite.powerMod > impactWeak.powerMod + 0.25);
    assert.ok(impactElite.attMod > 0.25);
    assert.ok(impactElite.defMod > 0.25);
    assert.ok(impactElite.possMod > 1.5);
    assert.ok(impactElite.tempoMod > 0.03);

    // Check custom role & gk/attack/set_pieces/analyst individual impact
    const onlyGk = computeStaffTeamImpact({ staff: [eliteStaff[0], eliteStaff[2]] });
    const baseHeadOnly = computeStaffTeamImpact({ staff: [eliteStaff[0]] });
    assert.ok(onlyGk.defMod > baseHeadOnly.defMod, "GK coach must add defensive quality");

    const withAttackAndSetPieces = computeStaffTeamImpact({ staff: [eliteStaff[0], eliteStaff[5], eliteStaff[6]] });
    assert.ok(withAttackAndSetPieces.attMod > baseHeadOnly.attMod, "Attack & set_pieces coaches must raise attMod");

    const withCustomPsy = computeStaffTeamImpact({ staff: [eliteStaff[0], eliteStaff[8], eliteStaff[9]] });
    assert.ok(withCustomPsy.powerMod > baseHeadOnly.powerMod, "Custom staff roles (c_*) must measurably increase team impact");

    // Check active ban penalty lowers staff impact
    const bannedNames = new Set<string>(["элитный тренер", "топ физрук"]);
    const impactBanned = computeStaffTeamImpact({ staff: eliteStaff, bannedNames });
    assert.ok(impactBanned.powerMod < impactElite.powerMod, "Suspended head/fitness coach must reduce powerMod");
    assert.ok(impactBanned.recoveryPerDayBonus < impactElite.recoveryPerDayBonus, "Suspended fitness coach must reduce recovery bonus");

    // Verify full E2E buildCtx, buildUser, computeLightMatchProfile, computePlayerFatigue & public visibility
    const db: any = {
      settings: { season: "2026/27" },
      teams: [
        { id: "t_elite", name: "Элита ФК", comp: "rpl", city: "Москва", reputation: 76 },
        { id: "t_weak", name: "Слабый Штаб ФК", comp: "rpl", city: "Москва", reputation: 76 },
      ],
      players: [
        { id: "pe1", teamId: "t_elite", name: "Форвард Элиты", pos: "ЦФ", starter: true, ovr: 75, rating: 75, born: "2000-01-01" },
        { id: "pe2", teamId: "t_elite", name: "Вратарь Элиты", pos: "ВР", starter: true, ovr: 75, rating: 75, born: "2000-01-01" },
        ...Array.from({ length: 9 }, (_, i) => ({ id: `pe_ex_${i}`, teamId: "t_elite", name: `Игрок Элиты ${i + 3}`, pos: i < 4 ? "ЦЗ" : i < 7 ? "ЦП" : "ЛВ", starter: true, ovr: 75, rating: 75, born: "2000-01-01" })),
        { id: "pw1", teamId: "t_weak", name: "Форвард Слабых", pos: "ЦФ", starter: true, ovr: 75, rating: 75, born: "2000-01-01" },
        { id: "pw2", teamId: "t_weak", name: "Вратарь Слабых", pos: "ВР", starter: true, ovr: 75, rating: 75, born: "2000-01-01" },
        ...Array.from({ length: 9 }, (_, i) => ({ id: `pw_ex_${i}`, teamId: "t_weak", name: `Игрок Слабых ${i + 3}`, pos: i < 4 ? "ЦЗ" : i < 7 ? "ЦП" : "ЛВ", starter: true, ovr: 75, rating: 75, born: "2000-01-01" })),
      ],
      staff: [...eliteStaff, ...weakStaff],
      staffRoles: [
        { id: "c_psych", teamId: "t_elite", title: "Спортивный психолог", desc: "Ментальная устойчивость" },
        { id: "c_throwins", teamId: "t_elite", title: "Тренер по аутам", desc: "Ввод мяча из аута в штрафную" },
      ],
      fixtures: [
        {
          id: "fx_prev",
          comp: "rpl",
          season: "2026/27",
          home: "t_elite",
          away: "t_weak",
          date: "2026-09-09",
          time: "19:00",
          status: "done",
          st: {
            players: {
              pe1: { min: 90, g: 1, sh: 12, tk: 10, ff: 6 },
              pw1: { min: 90, g: 0, sh: 12, tk: 10, ff: 6 },
            },
          },
        },
        {
          id: "fx_next",
          comp: "rpl",
          season: "2026/27",
          home: "t_elite",
          away: "t_weak",
          date: "2026-09-10",
          time: "19:00",
          refereeName: "Арбитр Тест",
          status: "scheduled",
        },
      ],
      staffDiscipline: {},
      derbies: [],
      lineups: {
        "fx_next:t_elite": { formation: "4-3-3", starters: ["pe2", "pe1", ...Array.from({ length: 9 }, (_, i) => `pe_ex_${i}`)], bench: [], roles: {}, tactics: "", speech: "", training: "" },
        "fx_next:t_weak": { formation: "4-3-3", starters: ["pw2", "pw1", ...Array.from({ length: 9 }, (_, i) => `pw_ex_${i}`)], bench: [], roles: {}, tactics: "", speech: "", training: "" },
      },
      savedLineups: {},
      tactics: {},
      teamTactics: {},
      referees: [{ name: "Арбитр Тест", bio: "Ровное судейство", matches: 5, yellows: 15, reds: 0 }],
    };

    const srv = buildFullTestSrv(db, express());

    // Public visibility: specialty, bio, effRating preserved for club users
    const pubElite = srv.pubTeam(db.teams[0], false);
    const pubDoctor = pubElite.staff.find((s: any) => s.id === "sd1");
    assert.equal(pubDoctor.specialty, "Реабилитация и восстановление");
    assert.match(pubDoctor.bio, /Биохимический контроль/);
    assert.ok(pubElite.coach.styleDesc.length > 10);

    const slots = srv.staffSlots("t_elite");
    const docSlot = slots.find((x: any) => x.role === "doctor");
    assert.ok(docSlot?.member?.effRating >= 75);
    assert.equal(docSlot?.member?.specialty, "Реабилитация и восстановление");
    const psySlot = slots.find((x: any) => x.role === "c_psych");
    assert.ok(psySlot?.member?.focusLabels.includes("психология"));

    // Match context + fatigue + Light engine + AI prompt (ALL 9 assistants/custom specialists passed!)
    const ctx = await srv.buildCtx(db.fixtures[1]);
    assert.ok(ctx.staffImpact.home.recoveryPerDayBonus > ctx.staffImpact.away.recoveryPerDayBonus);
    assert.ok(ctx.fatigue.home.pe1.readiness > ctx.fatigue.away.pw1.readiness, `Elite recovery readiness (${ctx.fatigue.home.pe1.readiness}) must exceed weak (${ctx.fatigue.away.pw1.readiness})`);

    const prof = srv.computeLightMatchProfile(ctx);
    assert.ok(prof.powH > prof.powA, `Elite staff powH (${prof.powH}) must exceed weak staff powA (${prof.powA})`);
    assert.ok(ctx.staffImpact.home.summaryLine && ctx.staffImpact.home.summaryLine.length > 5);
    const ctxEmptyStaff = {
      ...ctx,
      coaches: {
        home: { coach: null, staff: [] },
        away: ctx.coaches.away,
      },
      staffImpact: {
        home: computeStaffTeamImpact({ staff: [] }),
        away: ctx.staffImpact.away,
      },
    };
    const profEmpty = srv.computeLightMatchProfile(ctxEmptyStaff);
    assert.ok(prof.powH > profEmpty.powH, `Elite staff powH (${prof.powH}) must exceed empty-staff baseline (${profEmpty.powH})`);

    const prompt = srv.buildUser(ctx, 1, 90, null, [], "full");
    // Ensure ALL >4 staff specialists (including analyst, attack, set_pieces, custom c_psych & c_throwins) appear in AI prompt
    for (const expectedName of [
      "Тренер Вратарей Про",
      "Мастер Стандартов",
      "Тренер Атаки",
      "Видеоаналитик xG",
      "Доктор Ментальности",
      "Томас Гроннемарк",
    ]) {
      assert.ok(prompt.includes(expectedName), `AI match prompt must include staff specialist "${expectedName}" (no 4-member truncation)`);
    }
    assert.match(prompt, /xG-аналитика и видеоразбор/);
    assert.match(prompt, /Психология и мотивация/);
  });

  it("3. Enforces VLF Bank spending limits in Training Camps, Tournaments & Stadium/Community activities", async () => {
    const db: any = {
      teams: [
        { id: "t1", name: "Спартак", city: "Москва", comp: "rpl", budget: 20_000_000, stadium: "Лукойл Арена", reputation: 80 },
        { id: "t2", name: "Зенит", city: "Санкт-Петербург", comp: "rpl", budget: 20_000_000, stadium: "Газпром Арена", reputation: 80 },
      ],
      players: [
        { id: "p1", name: "Игрок 1", pos: "ЦФ", teamId: "t1", rating: 80, available: true },
        { id: "p2", name: "Игрок 2", pos: "ЦП", teamId: "t1", rating: 79, available: true },
      ],
      staff: [{ id: "s1", teamId: "t1", role: "head", name: "Главный Тренер", age: 50 }],
      fixtures: [
        {
          id: "fx_h",
          comp: "rpl",
          season: "2026/27",
          home: "t1",
          away: "t2",
          date: "2099-09-12",
          time: "19:00",
          status: "scheduled",
        },
        {
          id: "fx_a",
          comp: "rpl",
          season: "2026/27",
          home: "t2",
          away: "t1",
          date: "2099-09-19",
          time: "19:00",
          status: "scheduled",
        },
      ],
      trainingCamps: [],
      tournaments: [
        {
          id: "trn_1",
          compId: "tourn_1",
          name: "Кубок Юга",
          country: "Турция",
          city: "Белек",
          startDate: "2026-07-05",
          endDate: "2026-07-12",
          teamIds: ["t1", "t2"],
          status: "inviting",
          invitations: {
            t1: { teamId: "t1", status: "pending", invitedAt: "2026-06-20T10:00:00Z", travelPlan: null },
          },
        },
      ],
      internationalBreaks: [],
      budgetHistory: [],
      clubNotifications: [],
      communityActivities: [],
      communityPromises: [],
      communityPendingVisits: {},
      communityTaskQuota: {
        t1: {
          completedTimestamps: [],
          longDone: true,
          shortDone: true,
          longWatchedAt: Date.now(),
          shortWatchedAt: Date.now(),
          lastAdAt: { community_long: 0, community_short: 0 },
          totalCompleted: 0,
        },
      },
      stadiumMatchPlans: {},
    };

    ensureClubBankStore(db, "t1");
    assert.equal(db.clubBank.t1.spendingLimits.stadium, 1_000_000);
    // Strict low limits to verify blocking
    db.clubBank.t1.spendingLimits = {
      transfers: 100_000,
      logistics: 5_000,
      bonuses: 10_000,
      stadium: 2_000,
    };

    // community_activity maps to stadium limit in checkBankSpendingLimit
    const stCheck = checkBankSpendingLimit(db, "t1", "stadium", 5_000);
    assert.equal(stCheck.ok, false);
    assert.match((stCheck as any).error, /лимит VLF Банка/);

    const app = express();
    app.use(express.json());

    const campsCtx: CampsTournamentsContext = {
      getDb: () => db,
      save: () => {},
      S: () => "2026/27",
      uid: () => `u_${Math.random().toString(36).slice(2, 7)}`,
      team: (id) => db.teams.find((t: any) => t.id === id) || null,
      tn: (id) => db.teams.find((t: any) => t.id === id)?.name || id,
      teamLogo: () => "",
      player: (id) => db.players.find((p: any) => p.id === id) || null,
      rosterOf: (tid) => db.players.filter((p: any) => p.teamId === tid),
      squadOf: (tid) => db.players.filter((p: any) => p.teamId === tid),
      getStaffForTeam: (tid) => db.staff.filter((s: any) => s.teamId === tid),
      isAvail: () => true,
      unavailText: () => "",
      isClubOwned: () => true,
      assignReferee: () => {},
      addDays: (iso, delta) => {
        const d = new Date(`${iso}T00:00:00Z`);
        d.setUTCDate(d.getUTCDate() + delta);
        return d.toISOString().slice(0, 10);
      },
      shuffle: (arr) => [...arr],
      esc: (s) => String(s ?? ""),
      compName: () => "РПЛ",
      getCurrentGameDate: () => "2026-06-25",
      cleanTxt: (v, max = 200) => String(v || "").trim().slice(0, max),
      fail: (res, msg, code = 400) => res.status(code).json({ ok: 0, error: msg }),
      needClub: (req: any, _res: any, next: any) => {
        req.tid = "t1";
        req.me = { role: String(req.headers["x-test-role"] || "club") };
        next();
      },
      admin: (req: any, _res: any, next: any) => { req.me = { role: "admin" }; next(); },
    };

    const stadiumCtx: StadiumActivitiesServerContext = {
      getDb: () => db,
      save: () => {},
      S: () => "2026/27",
      uid: () => `st_${Math.random().toString(36).slice(2, 7)}`,
      team: campsCtx.team,
      tn: campsCtx.tn,
      teamLogo: () => "",
      fx: (id) => db.fixtures.find((f: any) => f.id === id) || null,
      pubFx: (f: any) => f,
      isIntraSquad: () => false,
      isFinalMatch: () => false,
      realAt: (f: any) => new Date(`${f?.date || "2099-09-12"}T${f?.time || "19:00"}:00Z`),
      compName: () => "РПЛ",
      isClubOwned: () => true,
      needClub: campsCtx.needClub,
      admin: campsCtx.admin,
      fail: campsCtx.fail,
      getCoachForTeam: (tid) => db.staff.find((s: any) => s.teamId === tid && s.role === "head") || null,
      findStadiumForTeam: () => ({ id: "st1", name: "Лукойл Арена", capacity: 45360 }),
      findStadiumById: () => ({ id: "st1", name: "Лукойл Арена", capacity: 45360 }),
      resolveFixtureStadiumId: () => "st1",
      getMatchOfTheTourInfo: () => ({ isMatchOfTheTour: false, reason: "", manual: null }),
      table: () => [],
      playersOfTeam: campsCtx.rosterOf,
      getCurrentGameDate: () => "2026-06-25",
    };

    registerCampsAndTournamentsRoutes(app, campsCtx);
    registerStadiumActivitiesRoutes(app, stadiumCtx);

    const server = app.listen(0);
    const port = (server.address() as any).port;
    const base = `http://127.0.0.1:${port}`;
    try {
      // 3a. Booking a camp above logistics limit (5,000) is blocked for club
      const campRes = await fetch(`${base}/api/club/camps/book`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-test-role": "club" },
        body: JSON.stringify({
          city: "Белек",
          country: "Турция",
          startDate: "2026-07-01",
          endDate: "2026-07-04",
          transport: "flight_charter",
          hotelTier: "luxury_5",
          playerIds: ["p1", "p2"],
        }),
      });
      assert.equal(campRes.status, 400);
      const campErr: any = await campRes.json();
      assert.match(String(campErr.error || ""), /лимит VLF Банка/);

      // 3b. Accepting tournament travel above logistics limit (5,000) is blocked for club
      const trnRes = await fetch(`${base}/api/club/tournaments/trn_1/accept`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-test-role": "club" },
        body: JSON.stringify({
          transport: "flight_charter",
          hotelTier: "luxury_5",
          playerIds: ["p1", "p2"],
        }),
      });
      assert.equal(trnRes.status, 400);
      const trnErr: any = await trnRes.json();
      assert.match(String(trnErr.error || ""), /лимит VLF Банка/);

      // 3c. Admin bypasses logistics limit on camp booking
      const campAdminRes = await fetch(`${base}/api/club/camps/book`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-test-role": "admin" },
        body: JSON.stringify({
          city: "Белек",
          country: "Турция",
          startDate: "2026-07-01",
          endDate: "2026-07-04",
          transport: "flight_charter",
          hotelTier: "luxury_5",
          playerIds: ["p1", "p2"],
        }),
      });
      assert.equal(campAdminRes.status, 200);
      const campOk: any = await campAdminRes.json();
      assert.equal(campOk.ok, 1);

      // 3d. Community activity above stadium limit (2,000 EUR = ~200,000 RUB -> 500,000 RUB = 5,000 EUR) blocked
      const commRes = await fetch(`${base}/api/club/community/activity`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-test-role": "club" },
        body: JSON.stringify({
          activityDate: "2026-06-26",
          venueName: "Детский дом №1",
          description: "Команда привезла форму, мячи и оплатила ремонт площадки.",
          aidRub: 500_000,
          playerIds: ["p1"],
        }),
      });
      assert.equal(commRes.status, 400);
      const commErr: any = await commRes.json();
      assert.match(String(commErr.error || ""), /лимит VLF Банка/);

      // 3e. Home stadium show plan above stadium limit (2,000 EUR) blocked
      const stadPlanRes = await fetch(`${base}/api/club/stadium/plan`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-test-role": "club" },
        body: JSON.stringify({
          fixtureId: "fx_h",
          homeTicketPriceRub: 1200,
          customShowTitle: "Большое шоу",
          customShowText: "Световое шоу и приглашённый оркестр",
          customShowBudgetRub: 1_500_000,
        }),
      });
      assert.equal(stadPlanRes.status, 400);
      const stadPlanErr: any = await stadPlanRes.json();
      assert.match(String(stadPlanErr.error || ""), /лимит VLF Банка/);

      // 3f. Away ticket buyout above stadium limit (2,000 EUR) blocked
      const awayRes = await fetch(`${base}/api/club/stadium/away-tickets`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-test-role": "club" },
        body: JSON.stringify({
          fixtureId: "fx_a",
          awayBuyoutPct: 100,
          awayResalePriceRub: 500,
        }),
      });
      assert.equal(awayRes.status, 400);
      const awayErr: any = await awayRes.json();
      assert.match(String(awayErr.error || ""), /лимит VLF Банка/);

      // 3g. Raising stadium limit allows stadium plan to succeed
      db.clubBank.t1.spendingLimits.stadium = 500_000;
      const stadPlanOk = await fetch(`${base}/api/club/stadium/plan`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-test-role": "club" },
        body: JSON.stringify({
          fixtureId: "fx_h",
          homeTicketPriceRub: 1200,
          customShowTitle: "Большое шоу",
          customShowText: "Световое шоу и приглашённый оркестр",
          customShowBudgetRub: 1_500_000,
        }),
      });
      assert.equal(stadPlanOk.status, 200);
    } finally {
      server.close();
    }
  });

  it("4. Responds to private /start with Virt RPL welcome message, records user, and deduplicates updates", async () => {
    const db: any = {
      settings: {},
      teams: [],
      players: [],
      telegramUsers: {},
    };
    const app = express();
    app.use(express.json());
    const srv: any = {
      app,
      db,
      HARDCODED: {},
      DEFAULT_GEMINI_PRIMARY_MODEL: "gemini-4-hydrogen",
      syncSecretsFromDisk: () => {},
      save: () => {},
      esc: (s: any) => String(s ?? ""),
      splitTgText: (t: string) => [t],
      sleep: async () => {},
      admin: (_req: any, _res: any, next: any) => next(),
      fail: (res: any, msg: string, code = 400) => res.status(code).json({ ok: 0, error: msg }),
    };
    registerTelegramAiModule(app, srv);

    const replies: Array<{ chatId: string; text: string }> = [];
    const nowSec = Math.floor(Date.now() / 1000);
    const sendReply = async (chatId: string, text: string) => {
      replies.push({ chatId, text });
      return { ok: true };
    };

    const res1 = await srv.processIncomingTelegramUpdates(
      "test-token",
      [
        {
          update_id: 900001,
          message: {
            message_id: 1,
            date: nowSec,
            chat: { id: 123456789, type: "private" },
            from: { id: 123456789, is_bot: false, first_name: "Максим", username: "test_dir" },
            text: "/start",
          },
        },
        {
          update_id: 900002,
          message: {
            message_id: 2,
            date: nowSec,
            chat: { id: -100999888, type: "supergroup" },
            from: { id: 555666777, is_bot: false, first_name: "GroupUser" },
            text: "/start",
          },
        },
        {
          update_id: 900003,
          message: {
            message_id: 3,
            date: nowSec,
            chat: { id: 222333444, type: "private" },
            from: { id: 222333444, is_bot: false, first_name: "Алексей" },
            text: "Привет!",
          },
        },
        {
          update_id: 900004,
          message: {
            message_id: 4,
            date: nowSec - 3600,
            chat: { id: 333444555, type: "private" },
            from: { id: 333444555, is_bot: false, first_name: "Старый" },
            text: "/start",
          },
        },
      ],
      { skipStaleBeforeSec: nowSec - 600, sendReply }
    );

    assert.equal(res1.startRepliesSent, 1);
    assert.equal(replies.length, 1);
    assert.equal(replies[0].chatId, "123456789");
    assert.match(replies[0].text, /Добро пожаловать в приложение — VRPL\./);
    assert.match(replies[0].text, /https:\/\/t\.me\/vrplkw/);
    assert.match(replies[0].text, /@Maks_A77/);
    assert.ok(db.telegramUsers.tg_123456789);
    assert.ok(db.telegramUsers.tg_222333444);
    assert.equal(db.settings.tgBotUpdateOffset, 900005);

    // Duplicate update_id 900001 must not trigger another reply, while /start@Bot with payload succeeds
    const res2 = await srv.processIncomingTelegramUpdates(
      "test-token",
      [
        {
          update_id: 900001,
          message: {
            message_id: 1,
            date: nowSec,
            chat: { id: 123456789, type: "private" },
            from: { id: 123456789, is_bot: false, first_name: "Максим" },
            text: "/start",
          },
        },
        {
          update_id: 900005,
          message: {
            message_id: 5,
            date: nowSec,
            chat: { id: 444555666, type: "private" },
            from: { id: 444555666, is_bot: false, first_name: "Денис" },
            text: "/start@RPLVIRT_bot ref123",
          },
        },
      ],
      { sendReply }
    );
    assert.equal(res2.startRepliesSent, 1);
    assert.equal(replies.length, 2);
    assert.equal(replies[1].chatId, "444555666");
  });
});
