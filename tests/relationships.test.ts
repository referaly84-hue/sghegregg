import assert from "node:assert/strict";
import { describe, it } from "node:test";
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

function makeCtx(overrides: Partial<RelationshipsContext> = {}) {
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

describe("Relationships system (coach, director, favorite player)", () => {
  it("resolves human director identity vs AI club", () => {
    const { ctx } = makeCtx();
    const humanDir = resolveDirectorIdentity(ctx, "t1");
    assert.equal(humanDir.isHuman, true);
    assert.equal(humanDir.directorKey, "tg_123456");
    assert.equal(humanDir.displayName, "Алексей Гендир");

    const aiDir = resolveDirectorIdentity(ctx, "t2");
    assert.equal(aiDir.isHuman, false);
  });

  it("earns favorite director when bond reaches 60+", () => {
    const { ctx } = makeCtx();
    const before = getPlayerRelationshipsSummary(ctx, "p1");
    assert.equal(before.favoriteDirector, null);

    recordDirectorBond(ctx, "t1", "p1", 15, "Личная беседа прошла отлично");
    const after = getPlayerRelationshipsSummary(ctx, "p1");
    assert.ok(after.favoriteDirector, "Expected favoriteDirector to be unlocked");
    assert.equal(after.favoriteDirector?.directorKey, "tg_123456");
    assert.equal(after.favoriteDirector?.isCurrentClubDirector, true);
    assert.ok((after.favoriteDirector?.score || 0) >= 60);
  });

  it("allows up to 2 favorite players per club and locks user changes for 1.5 game years", () => {
    const { ctx, setGameDate } = makeCtx();
    assert.equal(MAX_FAVORITE_PLAYERS, 2);

    // Pick 1st and 2nd favorite players
    const r1 = setClubFavoritePlayer(ctx, "t1", "p1");
    assert.equal(r1.ok, true);
    const r2 = setClubFavoritePlayer(ctx, "t1", "p2");
    assert.equal(r2.ok, true);

    const rec = getClubFavoritePlayerRecord(ctx, "t1");
    assert.equal(rec.activeCount, 2);
    assert.equal(rec.hasFreeSlot, false);
    assert.equal(rec.canChange, false);
    assert.equal(rec.items[0].unlockGameDate, addGameMonths("2026-07-01", 18)); // 2028-01-01

    const summary = getPlayerRelationshipsSummary(ctx, "p1");
    assert.ok(summary.isClubFavoritePlayer);
    assert.equal(summary.isClubFavoritePlayer?.teamId, "t1");

    // 1 year later (2027-07-01): still locked (< 1.5 game years)
    setGameDate("2027-07-01");
    const rTooSoon = setClubFavoritePlayer(ctx, "t1", "p3", { replacePlayerId: "p1" });
    assert.equal(rTooSoon.ok, false);

    // 1.5 game years later (2028-01-01): unlocked!
    setGameDate("2028-01-01");
    const rAfter18m = setClubFavoritePlayer(ctx, "t1", "p3", { replacePlayerId: "p1" });
    assert.equal(rAfter18m.ok, true);
    const recAfter = getClubFavoritePlayerRecord(ctx, "t1");
    assert.deepEqual(
      recAfter.items.map((x: any) => x.playerId).sort(),
      ["p2", "p3"]
    );
  });

  it("caps coach favorites at 2 players max", () => {
    const { db, ctx } = makeCtx();
    recordCoachBond(ctx, db.coaches.t1, "p1", 25, "Сильная игра");
    recordCoachBond(ctx, db.coaches.t1, "p2", 25, "Сильная игра");
    recordCoachBond(ctx, db.coaches.t1, "p3", 25, "Сильная игра");

    const coachFavs = getCoachAdmirers(ctx, db.coaches.t1);
    assert.equal(coachFavs.length, 2);
  });

  it("drops morale when favorite coach is dismissed", () => {
    const { db, ctx } = makeCtx();
    db.playerRelationships = {
      p1: {
        favoriteCoach: { key: "id:coach_t1", id: "coach_t1", name: "Деян Станкович", teamId: "t1", score: 80 },
      },
      p2: { favoriteCoachDisabled: true },
      p3: { favoriteCoachDisabled: true },
    };
    const affected = handleCoachDismissalForRelationships(ctx, "t1", db.coaches.t1);
    assert.deepEqual(affected, ["Иван Смирнов"]);
    assert.ok(db.playerMorale.p1.talkDelta < 0);
    assert.ok(db.playerMorale.p1.leaveBias > 0);
  });

  it("boosts Peoples Rating on favorite player star match and penalizes healthy bench streak", () => {
    const { db, ctx } = makeCtx();
    setClubFavoritePlayer(ctx, "t1", "p1");

    const fWin: any = {
      home: "t1",
      away: "t2",
      hg: 2,
      ag: 0,
      date: "2026-08-01",
      comp: "rpl",
      st: { players: { p1: { min: 90, started: true, g: 1, a: 0 } } },
      motm: { pid: "p1" },
    };
    const mWin: any = {
      ratings: [{ playerId: "p1", rating: 8.2 }],
      ctx: { lineup: { home: { starters: ["p1"], bench: ["p2"] }, away: { starters: [], bench: [] } } },
    };
    updateRelationshipsAfterMatch(ctx, fWin, mWin);
    assert.ok(db.clubFanRatings.t1.fanPoints > 40, "Expected Peoples Rating boost after MOTM performance");

    const fBench: any = {
      home: "t1",
      away: "t2",
      hg: 1,
      ag: 1,
      date: "2026-08-08",
      comp: "rpl",
      st: { players: {} },
    };
    const mBench: any = {
      ratings: [],
      ctx: { lineup: { home: { starters: ["p2"], bench: ["p1"] }, away: { starters: [], bench: [] } } },
    };
    const scoreBeforeBench = getPlayerRelationshipsSummary(ctx, "p1").currentDirectorBond?.score || 0;
    updateRelationshipsAfterMatch(ctx, fBench, mBench);
    updateRelationshipsAfterMatch(ctx, fBench, mBench);
    updateRelationshipsAfterMatch(ctx, fBench, mBench);
    const afterBench = getPlayerRelationshipsSummary(ctx, "p1");
    assert.equal(afterBench.isClubFavoritePlayer?.benchStreak, 3);
    assert.ok((afterBench.currentDirectorBond?.score || 0) < scoreBeforeBench);
  });

  it("aggregates full director statistics, favorite players, transfers, and public summary", () => {
    const { db, ctx } = makeCtx({
      getTableForSeason: () => [
        { id: "t1", pts: 4 },
        { id: "t2", pts: 1 },
      ],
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
    assert.equal(pub.favoritePlayers[0].id, "p1");
    assert.equal(pub.admirersCount, 2); // p1 (+22 => 72) and p2 (+16 => 66)

    const stats = buildDirectorStats(ctx, "tg_123456", true);
    assert.ok(stats);
    assert.equal(stats.totals.games, 2);
    assert.equal(stats.totals.wins, 1);
    assert.equal(stats.totals.draws, 1);
    assert.equal(stats.totals.losses, 0);
    assert.equal(stats.totals.points, 4);
    assert.equal(stats.totals.ppg, 2);
    assert.equal(stats.totals.winRate, 50);
    assert.equal(stats.totals.cleanSheets, 1);
    assert.equal(stats.allTimeTotals.games, 3);
    assert.equal(stats.management.transfersTotal, 2);
    assert.equal(stats.management.transfersIn, 1);
    assert.equal(stats.management.transfersOut, 1);
    assert.equal(stats.admirersTotal, 2);
    assert.equal(stats.leagueStanding?.pos, 1);

    const dirList = listAllDirectorsStats(ctx);
    assert.equal(dirList.directors.length, 1);
    assert.equal(dirList.directors[0].director.directorKey, "tg_123456");
    assert.equal(dirList.directors[0].favoritePlayers[0].name, "Иван Смирнов");
  });
});
