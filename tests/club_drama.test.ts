import assert from "node:assert/strict";
import { describe, it } from "node:test";
import express from "express";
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
import { type RelationshipsContext } from "../server_relationships.ts";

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
  opts: {
    starters?: string[];
    bench?: string[];
    events?: any[];
  } = {}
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

describe("Club Drama: voluntary coach resignation, conflicts & scandals", () => {
  it("triggers voluntary coach resignation on 5-match losing streak with €0 severance fee", () => {
    const { db, ctx } = makeDramaHarness();
    const initialBudget = db.teams[0].budget;

    for (let i = 1; i <= 5; i++) {
      const { f, m } = makeFixtureAndMatch(`fx_loss_${i}`, 0, 2);
      evaluateClubDramaAfterMatch(ctx, f, m);
    }

    const head = db.staff.find((s: any) => s.id === "st_head_1");
    assert.equal(db.teams[0].coachVacant, true);
    assert.equal(db.teams[0].budget, initialBudget, "Voluntary resignation must deduct €0");
    assert.equal(head.teamId, null);
    assert.equal(head.freeAgent, true);
    assert.equal(head.resignedVoluntarily, true);
    assert.equal(db.coachResignations.length, 1);
    assert.equal(db.coachResignations[0].lossStreak, 5);
    assert.ok(db.clubNotifications.some((n: any) => n.type === "coach_resignation"));
  });

  it("keeps pragmatic coach slightly more resilient than proud emotional coach on moderate slump", () => {
    const proud = makeDramaHarness({ temperament: "Эмоциональный и гордый" });
    const pragmatic = makeDramaHarness({ temperament: "Спокойный прагматик" });

    for (let i = 1; i <= 3; i++) {
      const { f, m } = makeFixtureAndMatch(`fx_p_${i}`, 1, 2);
      evaluateClubDramaAfterMatch(proud.ctx, f, m);
      evaluateClubDramaAfterMatch(pragmatic.ctx, f, m);
    }

    const pSnap = getClubDramaSnapshot(proud.ctx, "t1");
    const prSnap = getClubDramaSnapshot(pragmatic.ctx, "t1");
    assert.ok((pSnap.coachPressure?.shameScore || 0) > (prSnap.coachPressure?.shameScore || 0));
  });

  it("allows GM to persuade coach at brink once and enforces 2-match ultimatum outcome", () => {
    const { db, ctx } = makeDramaHarness({ temperament: "Спокойный прагматик" });
    for (let i = 1; i <= 4; i++) {
      const { f, m } = makeFixtureAndMatch(`fx_brk_${i}`, 0, 3);
      evaluateClubDramaAfterMatch(ctx, f, m);
    }
    let snap = getClubDramaSnapshot(ctx, "t1");
    assert.equal(snap.coachPressure?.status, "brink");

    const pleaRes = handleCoachResignationResponse(ctx, "t1", "support_stay");
    assert.equal(pleaRes.ok, true);
    const pleaAgain = handleCoachResignationResponse(ctx, "t1", "support_stay");
    assert.equal(pleaAgain.ok, false, "Should block infinite plea spam");

    const ultRes = handleCoachResignationResponse(ctx, "t1", "ultimatum");
    assert.equal(ultRes.ok, true);

    // Fails 2-match ultimatum (2 losses) -> automatic resignation
    evaluateClubDramaAfterMatch(ctx, ...Object.values(makeFixtureAndMatch("fx_u1", 0, 1)) as [any, any]);
    assert.ok(!db.teams[0].coachVacant, "Still 1 ultimatum match left");
    evaluateClubDramaAfterMatch(ctx, ...Object.values(makeFixtureAndMatch("fx_u2", 0, 2)) as [any, any]);
    assert.equal(db.teams[0].coachVacant, true);
    assert.equal(db.coachResignations[0]?.type, "ultimatum_failed");
  });

  it("promotes assistant to interim head coach when coach resigned voluntarily", () => {
    const { db, ctx } = makeDramaHarness();
    for (let i = 1; i <= 5; i++) {
      const { f, m } = makeFixtureAndMatch(`fx_l_${i}`, 0, 2);
      evaluateClubDramaAfterMatch(ctx, f, m);
    }
    assert.equal(db.teams[0].coachVacant, true);

    const promo = promoteAssistantToInterimCoach(ctx, "t1");
    assert.equal(promo.ok, true);
    assert.equal(promo.member.role, "head");
    assert.equal(promo.member.isInterim, true);
    assert.equal(Boolean(db.teams[0].coachVacant), false);
    const snap = getClubDramaSnapshot(ctx, "t1");
    assert.equal(snap.coachPressure?.isInterim, true);
    assert.equal(snap.coachPressure?.status, "calm");
  });

  it("generates all 3 conflict axes and dressing-room scandals and resolves them with realistic cross-effects", () => {
    const { db, ctx } = makeDramaHarness();

    // Favorite player sitting on bench -> coach_director + player_director conflict
    db.clubFavoritePlayers.t1 = [
      { playerId: "p3", playerName: "Игорь Дмитриев", benchStreak: 3 },
    ];
    // Tense talk & transfer rejection -> player_director for p2
    recordPlayerTalkDramaImpact(ctx, "t1", "p2", "tense", "Игровое время");
    recordTransferRejectionDramaImpact(ctx, "t1", "p2");

    // Match defeat where fiery starter p1 stayed unused on bench AND p2 got red card -> player_coach + scandal
    const { f, m } = makeFixtureAndMatch("fx_chaos", 0, 3, {
      starters: ["p2"],
      bench: ["p1", "p3"],
      events: [{ type: "red", team: "home", min: 41, pids: ["p2"] }],
    });
    evaluateClubDramaAfterMatch(ctx, f, m);

    let snap = getClubDramaSnapshot(ctx, "t1");
    const axes = new Set(snap.activeConflicts.map((c: any) => c.axis));
    assert.ok(axes.has("player_coach"), "Expected player_coach conflict");
    assert.ok(axes.has("coach_director"), "Expected coach_director conflict");
    assert.ok(axes.has("player_director"), "Expected player_director conflict");
    assert.ok(snap.activeScandals.length >= 1, "Expected dressing-room scandal after red card + heavy loss");
    assert.ok(getPlayerDramaFlags(ctx, "p1").length >= 1);

    // Resolving player conflict by backing player hurts coach-director trust
    const trustBefore = snap.coachDirectorRelation.trust;
    const pConflict = snap.activeConflicts.find((c: any) => c.axis === "player_coach");
    assert.ok(pConflict, "Expected active player_coach conflict");
    const rSupportPlayer = resolveClubConflictOrScandal(ctx, "t1", {
      targetType: "conflict",
      targetId: pConflict.id,
      action: "support_player",
    });
    assert.equal(rSupportPlayer.ok, true);
    assert.ok(rSupportPlayer.snapshot.coachDirectorRelation.trust < trustBefore);

    // Mediating scandal resolves it cleanly and boosts stability
    const scandalId = rSupportPlayer.snapshot.activeScandals[0].id;
    const rMediate = resolveClubConflictOrScandal(ctx, "t1", {
      targetType: "scandal",
      targetId: scandalId,
      action: "mediate",
    });
    assert.equal(rMediate.ok, true);
    snap = rMediate.snapshot;
    assert.equal(snap.activeScandals.length, 0);

    // Reset on hiring new coach clears old pressure & coach_director conflict
    resetCoachDramaOnChange(ctx, "t1", { id: "st_new", name: "Валерий Карпин" });
    const afterReset = getClubDramaSnapshot(ctx, "t1");
    assert.equal(afterReset.activeConflicts.filter((c: any) => c.axis === "coach_director").length, 0);
  });

  it("exposes working Express endpoints for drama snapshot and coach-response", async () => {
    const { ctx } = makeDramaHarness();
    const app = express();
    app.use(express.json());
    registerClubDramaRoutes(app, ctx);

    const server = app.listen(0);
    try {
      const addr: any = server.address();
      const base = `http://127.0.0.1:${addr.port}`;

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
      assert.equal(postJson.drama.recentResignations.length, 1);
    } finally {
      server.close();
    }
  });

  it("sparks coach-director conflict on wins via GM lineup interference or key sell-off, and player-director when GM benches own favorite", () => {
    const { db, ctx } = makeDramaHarness();
    db.clubFavoritePlayers.t1 = [{ playerId: "p3", playerName: "Игорь Дмитриев", benchStreak: 3 }];

    // 1) GM left their own favorite (p3) on the bench -> player_director (GM picked the XI!)
    const { f: f1, m: m1 } = makeFixtureAndMatch("fx_win_fav_bench", 2, 0, { starters: ["p1", "p2"], bench: ["p3"] });
    evaluateClubDramaAfterMatch(ctx, f1, m1);
    let snap = getClubDramaSnapshot(ctx, "t1");
    assert.ok(
      snap.activeConflicts.some((c: any) => c.axis === "player_director" && c.playerId === "p3"),
      "Benching GM's own favorite should blame the GM (player_director)"
    );

    // 2) GM puts weaker favorite (p3, ovr 73) into starting XI while stronger starter (p1, ovr 78) sits unused -> coach_director EVEN ON A WIN!
    const { f: f2, m: m2 } = makeFixtureAndMatch("fx_win_fav_forced", 3, 0, { starters: ["p2", "p3"], bench: ["p1"] });
    evaluateClubDramaAfterMatch(ctx, f2, m2);
    snap = getClubDramaSnapshot(ctx, "t1");
    assert.ok(
      snap.activeConflicts.some((c: any) => c.axis === "coach_director"),
      "Forcing a weaker favorite into XI over a stronger starter should spark coach_director even in a 3:0 win"
    );

    // 3) Selling a key starter (p1) adds sellOffPts and escalates coach_director even while winning
    recordKeyPlayerSaleDramaImpact(ctx, "t1", { id: "p1", name: "Александр Соболев", starter: true, ovr: 79 });
    snap = getClubDramaSnapshot(ctx, "t1");
    assert.ok((snap.coachPressure?.breakdown?.sellOffPts || 0) >= 12);
  });

  it("allows voluntary coach resignation even with great GM relations and zero losing streak (dressing-room mutiny / sell-off / burnout)", () => {
    const { db, ctx } = makeDramaHarness({ temperament: "Эмоциональный и гордый" });
    // Great trust with director (82/100) + winning recent form
    db.coachDirectorRelations = {
      t1: {
        teamId: "t1",
        coachKey: "st_head_1",
        coachId: "st_head_1",
        coachName: "Деян Станкович",
        directorKey: "club_t1",
        directorName: "Алексей Гендир",
        trust: 82,
        tension: 6,
        reasons: ["Полное взаимопонимание с руководством"],
        lastTalkAt: null,
        updatedAt: new Date().toISOString(),
      },
    };
    const { f, m } = makeFixtureAndMatch("fx_w1", 2, 0, { starters: ["p1", "p2"], bench: ["p3"] });
    evaluateClubDramaAfterMatch(ctx, f, m);

    // Trigger full dressing-room mutiny (3 active player_coach conflicts + 2 scandals) with good GM relations
    db.clubConflicts.push(
      { id: "c_m1", teamId: "t1", axis: "player_coach", severity: "critical", tension: 86, title: "p1 ↔ coach", summary: "s1", reasonTags: [], status: "active", createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
      { id: "c_m2", teamId: "t1", axis: "player_coach", severity: "critical", tension: 82, title: "p2 ↔ coach", summary: "s2", reasonTags: [], status: "active", createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
      { id: "c_m3", teamId: "t1", axis: "player_coach", severity: "open", tension: 68, title: "p3 ↔ coach", summary: "s3", reasonTags: [], status: "active", createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }
    );
    db.clubScandals.push(
      { id: "s_m1", teamId: "t1", category: "captain_mutiny", severity: "explosive", title: "Бунт в раздевалке", summary: "b1", tags: [], involvedPlayerIds: ["p1"], involvedPlayerNames: ["p1"], coachName: "Деян Станкович", directorName: "Алексей Гендир", status: "active", createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
      { id: "s_m2", teamId: "t1", category: "locker_explosion", severity: "major", title: "Раскол лидеров", summary: "b2", tags: [], involvedPlayerIds: ["p2"], involvedPlayerNames: ["p2"], coachName: "Деян Станкович", directorName: "Алексей Гендир", status: "active", createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }
    );

    evaluateCoachExitOrBrink(ctx, "t1", { prevStatus: "calm" });

    assert.equal(db.teams[0].coachVacant, true, "Coach can resign after losing dressing room even with 0 losses");
    assert.equal(db.coachResignations.length, 1);
    assert.equal(db.coachResignations[0].reasonCategory, "dressing_room");
    assert.equal(db.coachResignations[0].goodDirectorRelation, true);
    assert.ok((db.coachResignations[0].directorTrustAtExit || 0) >= 65);
  });
});
