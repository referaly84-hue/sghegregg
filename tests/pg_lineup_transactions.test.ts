import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, it } from "node:test";
import express from "express";
import { registerAuthDbModule } from "../server_auth_db.ts";
import { registerWeatherScoutsModule } from "../server_weather_scouts.ts";
import { registerWorldDbModule } from "../server_world_db.ts";
import { registerClubOpsModule } from "../server_club_ops.ts";
import {
  capOfficialBio,
  isPlaceholderOfficialBio,
  neutralOfficialBio,
  normalizeCoachReputation,
  normalizeCoachStyle
} from "../scripts/cleanup_staff_officials_core.mjs";

type TableMap = Record<string, Map<string, any>>;

function createTransactionalFakePg() {
  const tables: TableMap = {
    lineups: new Map(),
    tactics: new Map(),
    squads: new Map(),
    cup: new Map(),
    staff_discipline: new Map(),
    daily_weather: new Map(),
    city_climates: new Map(),
    kv: new Map(),
    meta: new Map(),
    sessions: new Map(),
    players: new Map(),
    teams: new Map(),
    staff: new Map(),
    referees: new Map(),
    assistants: new Map(),
  };

  const events: string[] = [];
  const lockedKeys: string[] = [];
  let activeClients = 0;
  let totalReleased = 0;
  let totalConnects = 0;
  let failOnMatch: RegExp | null = null;
  let commitGate: Promise<void> | null = null;
  let onCommitStart: (() => void) | null = null;

  function cloneTables(src: TableMap): TableMap {
    const out: TableMap = {};
    for (const [k, m] of Object.entries(src)) {
      const copy = new Map<string, any>();
      for (const [rk, rv] of m.entries()) {
        copy.set(rk, rv === undefined ? undefined : JSON.parse(JSON.stringify(rv)));
      }
      out[k] = copy;
    }
    return out;
  }

  function applyTables(dst: TableMap, src: TableMap) {
    for (const [k, m] of Object.entries(src)) {
      dst[k] = m;
    }
  }

  async function execQuery(target: TableMap, sqlRaw: string, params: any[] = []) {
    const sql = sqlRaw.replace(/\s+/g, " ").trim();
    events.push(sql);

    if (failOnMatch && failOnMatch.test(sql)) {
      throw new Error(`Simulated PG failure on: ${sql}`);
    }

    const selectForUpdate = sql.match(/^SELECT data FROM (\w+) WHERE key = \$1 FOR UPDATE$/i);
    if (selectForUpdate) {
      const table = selectForUpdate[1];
      const key = String(params[0]);
      lockedKeys.push(`${table}:${key}`);
      const val = target[table]?.get(key);
      if (val === undefined) return { rowCount: 0, rows: [] };
      return { rowCount: 1, rows: [{ data: JSON.parse(JSON.stringify(val)) }] };
    }

    const deleteDict = sql.match(/^DELETE FROM (\w+) WHERE key = \$1$/i);
    if (deleteDict) {
      const table = deleteDict[1];
      const key = String(params[0]);
      target[table]?.delete(key);
      return { rowCount: 1, rows: [] };
    }

    const deleteSess = sql.match(/^DELETE FROM sessions WHERE token = \$1$/i);
    if (deleteSess) {
      const key = String(params[0]);
      const had = target.sessions.delete(key);
      return { rowCount: had ? 1 : 0, rows: [] };
    }

    const upsertSession = sql.match(/^INSERT INTO sessions \(token, data, at\) VALUES \(\$1, \$2::jsonb, \$3\)/i);
    if (upsertSession) {
      const token = String(params[0]);
      const data = JSON.parse(String(params[1]));
      target.sessions.set(token, { data, at: Number(params[2]) });
      return { rowCount: 1, rows: [] };
    }

    const upsertKv = sql.match(/^INSERT INTO kv \(key, value\) VALUES \(\$1, \$2::jsonb\)/i);
    if (upsertKv) {
      target.kv.set(String(params[0]), JSON.parse(String(params[1])));
      return { rowCount: 1, rows: [] };
    }

    const upsertMeta = sql.match(/^INSERT INTO meta \(key, value\) VALUES \('([^']+)', \$1::jsonb\)/i);
    if (upsertMeta) {
      target.meta.set(upsertMeta[1], JSON.parse(String(params[0])));
      return { rowCount: 1, rows: [] };
    }

    const upsertDict = sql.match(/^INSERT INTO (\w+) \(key, data\) VALUES \(\$1, \$2::jsonb\)/i);
    if (upsertDict) {
      const table = upsertDict[1];
      if (!target[table]) throw new Error(`Unknown table: ${table}`);
      target[table].set(String(params[0]), JSON.parse(String(params[1])));
      return { rowCount: 1, rows: [] };
    }

    if (/^SELECT p\.id, p\.pos, p\.team_id, p\.data/i.test(sql)) {
      const rows = Array.from(target.players.values()).map((r: any) => {
        const t = r.data?.teamId ? target.teams.get(r.data.teamId) : null;
        return {
          id: r.id,
          pos: r.pos,
          team_id: r.data?.teamId || null,
          data: JSON.parse(JSON.stringify(r.data)),
          comp: t?.comp || "FREE",
          team_name: t?.name || "Без клуба",
        };
      });
      return { rowCount: rows.length, rows };
    }

    const createBackup = sql.match(/^CREATE TABLE (players_backup_tpl_\d{14}) /i);
    if (createBackup) {
      target[createBackup[1]] = new Map();
      return { rowCount: 0, rows: [] };
    }

    const insertBackup = sql.match(/^INSERT INTO (players_backup_tpl_\d{14}) \(id, pos, data\) SELECT id, pos, data FROM players WHERE id = ANY\(\$1::text\[\]\)/i);
    if (insertBackup) {
      const bTable = target[insertBackup[1]];
      if (!bTable) throw new Error(`Missing backup table: ${insertBackup[1]}`);
      for (const id of params[0] || []) {
        const cur = target.players.get(String(id));
        if (cur) bTable.set(String(id), JSON.parse(JSON.stringify(cur)));
      }
      return { rowCount: (params[0] || []).length, rows: [] };
    }

    if (/^UPDATE players AS p SET data = u\.data::jsonb FROM unnest\(\$1::text\[\], \$2::text\[\]\)/i.test(sql)) {
      const ids: string[] = params[0] || [];
      const datas: string[] = params[1] || [];
      for (let i = 0; i < ids.length; i++) {
        const cur = target.players.get(String(ids[i]));
        if (cur) {
          cur.data = JSON.parse(String(datas[i]));
        }
      }
      return { rowCount: ids.length, rows: [] };
    }

    const selectAll = sql.match(/^SELECT id, pos, data FROM (teams|staff|referees|assistants) ORDER BY pos, id$/i);
    if (selectAll) {
      const tbl = selectAll[1];
      const rows = Array.from((target[tbl] || new Map()).values())
        .sort((a: any, b: any) => (Number(a.pos) || 0) - (Number(b.pos) || 0) || String(a.id).localeCompare(String(b.id)))
        .map((r: any) => ({
          id: r.id,
          pos: Number.isInteger(r.pos) ? r.pos : 0,
          data: JSON.parse(JSON.stringify(r.data !== undefined ? r.data : r)),
        }));
      return { rowCount: rows.length, rows };
    }

    const createFixBackup = sql.match(/^CREATE TABLE ((?:staff|referees|assistants)_backup_fix_\d{14}) /i);
    if (createFixBackup) {
      target[createFixBackup[1]] = new Map();
      return { rowCount: 0, rows: [] };
    }

    const insertFixBackup = sql.match(/^INSERT INTO ((?:staff|referees|assistants)_backup_fix_\d{14}) \(id, pos, data\) SELECT id, pos, data FROM (staff|referees|assistants) WHERE id = ANY\(\$1::text\[\]\)/i);
    if (insertFixBackup) {
      const bTable = target[insertFixBackup[1]];
      const srcTable = target[insertFixBackup[2]];
      if (!bTable || !srcTable) throw new Error(`Missing table for backup: ${insertFixBackup[1]} / ${insertFixBackup[2]}`);
      for (const id of params[0] || []) {
        const cur = srcTable.get(String(id));
        if (cur) bTable.set(String(id), JSON.parse(JSON.stringify(cur)));
      }
      return { rowCount: (params[0] || []).length, rows: [] };
    }

    const upsertArray = sql.match(/^INSERT INTO (staff|referees|assistants) \(id, pos, data\) SELECT u\.id, u\.pos, u\.data::jsonb FROM unnest\(\$1::text\[\], \$2::integer\[\], \$3::text\[\]\)/i);
    if (upsertArray) {
      const tbl = upsertArray[1];
      const ids: string[] = params[0] || [];
      const positions: number[] = params[1] || [];
      const datas: string[] = params[2] || [];
      for (let i = 0; i < ids.length; i++) {
        target[tbl].set(String(ids[i]), {
          id: String(ids[i]),
          pos: Number(positions[i]) || 0,
          data: JSON.parse(String(datas[i])),
        });
      }
      return { rowCount: ids.length, rows: [] };
    }

    throw new Error(`Unhandled SQL in fake PG: ${sql}`);
  }

  const pool = {
    async query(sqlRaw: string, params: any[] = []) {
      return execQuery(tables, sqlRaw, params);
    },
    async connect() {
      totalConnects += 1;
      activeClients += 1;
      let txSnapshot: TableMap | null = null;
      let released = false;

      return {
        async query(sqlRaw: string, params: any[] = []) {
          const sql = sqlRaw.replace(/\s+/g, " ").trim();
          if (/^BEGIN$/i.test(sql)) {
            events.push("BEGIN");
            txSnapshot = cloneTables(tables);
            return { rowCount: 0, rows: [] };
          }
          if (/^COMMIT$/i.test(sql)) {
            events.push("COMMIT");
            if (onCommitStart) onCommitStart();
            if (commitGate) await commitGate;
            if (failOnMatch && failOnMatch.test("COMMIT")) {
              throw new Error("Simulated PG failure on COMMIT");
            }
            if (txSnapshot) {
              applyTables(tables, txSnapshot);
              txSnapshot = null;
            }
            return { rowCount: 0, rows: [] };
          }
          if (/^ROLLBACK$/i.test(sql)) {
            events.push("ROLLBACK");
            txSnapshot = null;
            return { rowCount: 0, rows: [] };
          }
          return execQuery(txSnapshot || tables, sqlRaw, params);
        },
        release() {
          if (!released) {
            released = true;
            activeClients -= 1;
            totalReleased += 1;
          }
        },
      };
    },
    on() {},
    async end() {},
  };

  return {
    tables,
    events,
    lockedKeys,
    pool,
    stats: () => ({ activeClients, totalReleased, totalConnects }),
    setFailOn(re: RegExp | null) {
      failOnMatch = re;
    },
    setCommitGate(p: Promise<void> | null, cb?: (() => void) | null) {
      commitGate = p;
      onCommitStart = cb || null;
    },
    resetLogs() {
      events.length = 0;
      lockedKeys.length = 0;
    },
  };
}

function makeTestHarness() {
  const app = express();
  app.use(express.json());

  const dbErrors: Array<{ label: string; msg: string }> = [];
  let saveCalls = 0;
  let saveNowCalls = 0;
  let pgQueueCalls = 0;

  const players = Array.from({ length: 14 }, (_, i) => ({
    id: `p${i + 1}`,
    teamId: "t1",
    name: `Игрок ${i + 1}`,
    pos: i === 0 ? "ВР" : i < 5 ? "ЦЗ" : i < 9 ? "ЦП" : "ЦН",
    available: true,
    citizenship: "RU",
  }));

  const db: any = {
    _savedAt: 100,
    settings: {},
    sessions: {},
    teams: [
      { id: "t1", name: "Клуб 1", code: "CLUB1", comp: "rpl" },
      { id: "t2", name: "Клуб 2", code: "CLUB2", comp: "rpl" },
    ],
    players,
    fixtures: [
      {
        id: "fx1",
        comp: "rpl",
        season: "2026/27",
        round: 1,
        home: "t1",
        away: "t2",
        status: "scheduled",
        date: "2099-01-01",
      },
    ],
    lineups: {},
    tactics: {},
    tacticsHistory: {},
    clubActivity: {},
    matchBonuses: {},
    squads: { t1: players.map((p) => p.id), t2: [] },
    staff: [],
  };

  const srv: any = {
    app,
    db,
    crypto,
    crypto3: crypto,
    fs3: fs,
    path3: path,
    fileURLToPath,
    DATA_DIR: "/tmp/vrpl-test-nonexistent",
    DB_FILE: "/tmp/vrpl-test-nonexistent/db.json",
    CODES_FILE: "/tmp/vrpl-test-nonexistent/codes.json",
    HARDCODED: { admin: "ADMIN_SECRET_CODE", databaseUrl: "" },
    FORMATIONS: {
      "4-3-3": ["GK", "LB", "CB", "CB", "RB", "CM", "CM", "CM", "LW", "ST", "RW"],
    },
    ROLE_KEYS: ["captain", "penalty", "freekickNear", "freekickFar", "cornerRight", "cornerLeft"],
    stabilityCtrl: {
      recordDatabaseError: (label: string, e: any) => {
        dbErrors.push({ label, msg: String(e?.message || e) });
      },
    },
    fail: (res: any, msg: string, code = 400) => res.status(code).json({ ok: 0, error: msg }),
    save: () => { saveCalls += 1; },
    saveNow: () => { saveNowCalls += 1; },
    pgQueueState: () => { pgQueueCalls += 1; },
    recordAuthFailure: () => {},
    clearAuthFailures: () => {},
    linkTelegramToClub: () => {},
    recordClubActivity: (tid: string, opts?: any) => {
      db.clubActivity[tid] = {
        lastLoginAt: opts?.isLogin ? Date.now() : db.clubActivity[tid]?.lastLoginAt || 0,
        lastLineupAt: opts?.isLineup ? Date.now() : db.clubActivity[tid]?.lastLineupAt || 0,
      };
    },
    recordTacticSnapshot: (tid: string, _f: any, L: any) => {
      db.tacticsHistory[tid] = [{ tactics: L.tactics || "", at: L.at }];
    },
    pubTeam: (t: any) => t,
    team: (id: string) => db.teams.find((t: any) => t.id === id) || null,
    fx: (id: string) => db.fixtures.find((f: any) => f.id === id) || null,
    player: (id: string) => db.players.find((p: any) => p.id === id) || null,
    squadOf: (tid: string) => db.players.filter((p: any) => p.teamId === tid),
    isAvail: () => true,
    unavailText: () => "",
    isLegionnaire: () => false,
    isCtxPidLegionnaire: () => false,
    getFixtureLegionLimit: () => null,
    normalizeRoles: (roles: any) => roles || {},
    normalizePlannedSubs: () => [],
    resolveFixtureSubRules: () => ({ maxSubs: 5, maxWindows: 3 }),
    sanitizeMatchBonusInput: () => null,
    getBonusesCtx: () => ({ db }),
    saveMatchBonusRecord: () => ({ ok: true }),
    needClub: (req: any, res: any, next: any) => {
      const token = String(req.headers["x-token"] || "");
      const s = db.sessions[token];
      if (!s) return res.status(401).json({ ok: 0, error: "unauthorized" });
      req.me = s;
      req.tid = s.teamId || req.body?.teamId || "t1";
      next();
    },
    admin: (_req: any, _res: any, next: any) => next(),
    needNation: (_req: any, _res: any, next: any) => next(),
    maskDatabaseUrl: (u: string) => (u ? "postgres://***" : ""),
    workerBase: () => "",
    codeKey: (s: string) => String(s || "").trim().toUpperCase(),
    isSecondOrReserveTeam: () => false,
    isMainClubTeam: () => true,
    ntTypeOfTid: () => null,
    lineupKey: (fid: string, tid: string) => `${fid}:${tid}`,
    LINEUP_LOCK_BEFORE_MS: 0,
    resolveMinMatchPlayers: () => 11,
    resolveMatchSubRules: () => ({ maxSubs: 5, maxWindows: 3, maxBench: 12 }),
    resolveMatchFormat: () => ({ totalMinutes: 90 }),
    playerPositions: (p: any) => [p?.pos || "ЦП"],
    normPosCode: (s: string) => String(s || "ЦП"),
    buildOutfieldLineSlots: (fm: string) => ["ЛЗ", "ЦЗ", "ЦЗ", "ПЗ", "ЦП", "ЦП", "ЦП", "ЛВ", "ЦН", "ПВ"],
    areExplicitSlotsCorrupted: () => false,
    evaluateSinglePositionFit: () => ({ penalty: 0, level: "exact" }),
    loanBusyWith: () => null,
    cleanTxt: (s: any) => String(s || ""),
    cleanStr: (s: any) => String(s || ""),
    ensureTeamCodes: () => {},
    codeReg: { admin: "ADMIN_SECRET_CODE", clubs: {} },
    getAdsCtx: () => ({}),
    pg: { Pool: class DummyPool { on() {} async end() {} async query() { return { rowCount: 0, rows: [] }; } } },
  };

  registerAuthDbModule(app, srv);
  const origFetch = globalThis.fetch;
  registerWeatherScoutsModule(srv);
  globalThis.fetch = origFetch;
  registerClubOpsModule(app, srv);
  app.use((err: any, _req: any, res: any, _next: any) => {
    res.status(500).json({ ok: 0, error: String(err?.message || err) });
  });

  // Also test world_db saveNow guard cleanly on an isolated context
  const worldSrv: any = {
    __dirname: "/tmp/vrpl-should-never-be-written",
    db: { _savedAt: 100, teams: [{ id: "t1" }] },
    DB_FILE: "/tmp/vrpl-should-never-be-written/db.json",
    pgActive: false,
    pgRequired: false,
    pgQueueState: () => { pgQueueCalls += 1; },
    stabilityCtrl: srv.stabilityCtrl,
  };
  registerWorldDbModule(worldSrv);

  return {
    app,
    db,
    srv,
    worldSrv,
    dbErrors,
    counts: () => ({ saveCalls, saveNowCalls, pgQueueCalls }),
  };
}

async function startServer(app: express.Express) {
  const server = await new Promise<any>((resolve) => {
    const s = app.listen(0, "127.0.0.1", () => resolve(s));
  });
  const addr = server.address();
  const base = `http://127.0.0.1:${addr.port}`;
  return { server, base };
}

describe("PostgreSQL transactional lineup, dict, session & fallback safeguards", () => {
  it("pgCommitLineupTx commits atomically with FOR UPDATE lock and incremental lastSynced (no full-DB sync)", async () => {
    const { srv, db } = makeTestHarness();
    const fakePg = createTransactionalFakePg();
    srv.pool = fakePg.pool;
    srv.pgActive = true;
    srv.pgRequired = true;

    let rowsOfCalled = 0;
    const origRowsOf = srv.rowsOf;
    Object.defineProperty(srv, "rowsOf", {
      configurable: true,
      get: () => () => {
        rowsOfCalled += 1;
        return origRowsOf();
      },
    });

    const res = await srv.pgCommitLineupTx({
      lineupUpserts: [
        {
          key: "fx1:t1",
          value: { formation: "4-3-3", starters: ["p1"], bench: [], at: 5000, updatedAt: 5000 },
          expectedUpdatedAt: 0,
        },
      ],
      tacticsUpsert: { key: "t1", value: { formation: "4-3-3", updatedAt: 5000 } },
      kvUpserts: [{ key: "tacticsHistory", value: { t1: [{ at: 5000 }] } }],
      savedAt: 5000,
    });

    assert.equal(res.ok, true);
    assert.equal(res.committed, true);
    assert.equal(rowsOfCalled, 0, "Must not run full-DB rowsOf/re-hashing");
    assert.equal(fakePg.events[0], "BEGIN");
    assert.equal(fakePg.events[fakePg.events.length - 1], "COMMIT");
    assert.deepEqual(fakePg.lockedKeys, ["lineups:fx1:t1"]);
    assert.equal(fakePg.tables.lineups.get("fx1:t1")?.updatedAt, 5000);
    assert.equal(fakePg.tables.tactics.get("t1")?.updatedAt, 5000);
    assert.deepEqual(fakePg.tables.kv.get("tacticsHistory"), { t1: [{ at: 5000 }] });
    assert.equal(fakePg.tables.meta.get("saved_at"), 5000);
    assert.equal(db._savedAt, 5000);
    assert.ok(srv.lastSynced.get("lineups")?.has("fx1:t1"));
    assert.ok(srv.lastSynced.get("tactics")?.has("t1"));
    assert.ok(srv.lastSynced.get("kv")?.has("tacticsHistory"));
    assert.equal(fakePg.stats().activeClients, 0);
    assert.equal(fakePg.stats().totalReleased, 1);
  });

  it("pgCommitLineupTx rolls back ALL upserts on version conflict in multi-key intra-squad tx", async () => {
    const { srv } = makeTestHarness();
    const fakePg = createTransactionalFakePg();
    fakePg.tables.lineups.set("fx1:t1:home", { starters: ["p1"], updatedAt: 1000 });
    fakePg.tables.lineups.set("fx1:t1:away", { starters: ["p2"], updatedAt: 9999 });
    srv.pool = fakePg.pool;
    srv.pgActive = true;
    srv.pgRequired = true;

    const res = await srv.pgCommitLineupTx({
      lineupUpserts: [
        { key: "fx1:t1:home", value: { starters: ["p3"], updatedAt: 2000 }, expectedUpdatedAt: 1000 },
        { key: "fx1:t1:away", value: { starters: ["p4"], updatedAt: 2000 }, expectedUpdatedAt: 1000 },
      ],
      savedAt: 2000,
    });

    assert.equal(res.ok, false);
    assert.equal(res.conflict, true);
    assert.equal(res.key, "fx1:t1:away");
    assert.equal(res.currentUpdatedAt, 9999);
    assert.equal(fakePg.events.includes("ROLLBACK"), true);
    assert.equal(fakePg.events.includes("COMMIT"), false);
    // Crucial: first key MUST NOT have been committed!
    assert.deepEqual(fakePg.tables.lineups.get("fx1:t1:home"), { starters: ["p1"], updatedAt: 1000 });
    assert.deepEqual(fakePg.tables.lineups.get("fx1:t1:away"), { starters: ["p2"], updatedAt: 9999 });
    assert.equal(srv.lastSynced.get("lineups")?.has("fx1:t1:home") || false, false);
    assert.equal(fakePg.stats().activeClients, 0);
  });

  it("pgCommitLineupTx rolls back and releases client when mid-tx query fails", async () => {
    const { srv, db } = makeTestHarness();
    const fakePg = createTransactionalFakePg();
    srv.pool = fakePg.pool;
    srv.pgActive = true;
    srv.pgRequired = true;
    fakePg.setFailOn(/INSERT INTO tactics/i);

    await assert.rejects(
      () =>
        srv.pgCommitLineupTx({
          lineupUpserts: [{ key: "fx1:t1", value: { starters: ["p1"], updatedAt: 7000 }, expectedUpdatedAt: 0 }],
          tacticsUpsert: { key: "t1", value: { formation: "4-3-3" } },
          savedAt: 7000,
        }),
      /Simulated PG failure/
    );

    assert.equal(fakePg.events.includes("ROLLBACK"), true);
    assert.equal(fakePg.events.includes("COMMIT"), false);
    assert.equal(fakePg.tables.lineups.has("fx1:t1"), false);
    assert.equal(fakePg.tables.tactics.has("t1"), false);
    assert.equal(db._savedAt, 100);
    assert.equal(fakePg.stats().activeClients, 0);
  });

  it("pgCommitDictEntries ignores non-whitelisted tables and rolls back on failure", async () => {
    const { srv } = makeTestHarness();
    const fakePg = createTransactionalFakePg();
    srv.pool = fakePg.pool;
    srv.pgActive = true;
    srv.pgRequired = true;

    const okRes = await srv.pgCommitDictEntries({
      dictUpserts: [
        { table: "tactics", key: "t1", value: { formation: "4-4-2" } },
        { table: "users; DROP TABLE lineups; --", key: "evil", value: { x: 1 } },
      ],
      dictDeletes: [{ table: "lineups", key: "old1" }],
      savedAt: 3000,
    });
    assert.equal(okRes.committed, true);
    assert.deepEqual(fakePg.tables.tactics.get("t1"), { formation: "4-4-2" });
    assert.equal(fakePg.events.some((e) => /DROP TABLE/i.test(e)), false);

    fakePg.setFailOn(/INSERT INTO meta/i);
    await assert.rejects(
      () => srv.pgCommitDictEntries({ dictUpserts: [{ table: "tactics", key: "t1", value: { formation: "5-3-2" } }], savedAt: 4000 }),
      /Simulated PG failure/
    );
    assert.deepEqual(fakePg.tables.tactics.get("t1"), { formation: "4-4-2" });
    assert.equal(fakePg.stats().activeClients, 0);
  });

  it("POST /api/club/lineup waits for COMMIT before responding, handles 409 conflict and 503 rollback", async () => {
    const { app, db, srv, counts, dbErrors } = makeTestHarness();
    const fakePg = createTransactionalFakePg();
    srv.pool = fakePg.pool;
    srv.pgActive = true;
    srv.pgRequired = true;
    db.sessions.tok1 = { role: "club", teamId: "t1", teamName: "Клуб 1", at: 100 };

    const { server, base } = await startServer(app);
    try {
      const payload = {
        fid: "fx1",
        formation: "4-3-3",
        starters: db.players.slice(0, 11).map((p: any) => p.id),
        bench: db.players.slice(11, 14).map((p: any) => p.id),
        tactics: "Высокий прессинг",
        expectedUpdatedAt: 0,
      };

      // 1. Response must NOT resolve while COMMIT is still pending
      let releaseCommit!: () => void;
      const gate = new Promise<void>((r) => { releaseCommit = r; });
      let commitStartedResolve!: () => void;
      const commitStarted = new Promise<void>((r) => { commitStartedResolve = r; });
      fakePg.setCommitGate(gate, () => commitStartedResolve());

      let responded = false;
      const reqPromise = fetch(`${base}/api/club/lineup`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-token": "tok1" },
        body: JSON.stringify(payload),
      }).then((r) => {
        responded = true;
        return r;
      });

      await commitStarted;
      await new Promise((r) => setTimeout(r, 30));
      assert.equal(responded, false, "HTTP response must wait for PostgreSQL COMMIT");

      releaseCommit();
      const okResp = await reqPromise;
      assert.equal(okResp.status, 200);
      const okBody: any = await okResp.json();
      assert.equal(okBody.ok, 1);
      assert.ok(okBody.updatedAt > 0);
      assert.equal(fakePg.tables.lineups.get("fx1:t1")?.updatedAt, okBody.updatedAt);
      assert.equal(counts().saveCalls, 0, "Must not use delayed save()");
      assert.equal(counts().pgQueueCalls, 0, "Must not queue full-DB pgQueueState()");

      // 2. Stale version from second tab returns 409 Conflict and preserves saved data
      fakePg.setCommitGate(null, null);
      const conflictResp = await fetch(`${base}/api/club/lineup`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-token": "tok1" },
        body: JSON.stringify({ ...payload, tactics: "Старая вкладка", expectedUpdatedAt: 0 }),
      });
      assert.equal(conflictResp.status, 409);
      const conflictBody: any = await conflictResp.json();
      assert.equal(conflictBody.conflict, true);
      assert.equal(db.lineups["fx1:t1"].tactics, "Высокий прессинг");

      // 3. PG failure during COMMIT returns 503 and rolls back in-memory mutations
      const prevUpdatedAt = okBody.updatedAt;
      fakePg.setFailOn(/COMMIT/);
      const failResp = await fetch(`${base}/api/club/lineup`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-token": "tok1" },
        body: JSON.stringify({ ...payload, tactics: "Не сохранится", expectedUpdatedAt: prevUpdatedAt }),
      });
      assert.equal(failResp.status, 503);
      assert.equal(db.lineups["fx1:t1"].tactics, "Высокий прессинг", "In-memory lineup must roll back");
      assert.equal(db.tactics.t1.updatedAt, prevUpdatedAt, "In-memory tactics must roll back");
      assert.ok(dbErrors.some((e) => e.label.includes("pgCommitLineupTx")));

      // 4. pgRequired && !pgActive rejects immediately with 503
      fakePg.setFailOn(null);
      srv.pgActive = false;
      const downResp = await fetch(`${base}/api/club/lineup`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-token": "tok1" },
        body: JSON.stringify({ ...payload, tactics: "БД лежит", expectedUpdatedAt: prevUpdatedAt }),
      });
      assert.equal(downResp.status, 503);
      assert.equal(db.lineups["fx1:t1"].tactics, "Высокий прессинг");
    } finally {
      server.closeAllConnections?.();
      server.close();
    }
  });

  it("pgSaveSession/pgDeleteSession are awaited, propagate errors, and login/logout return 503 on PG failure", async () => {
    const { app, db, srv } = makeTestHarness();
    const fakePg = createTransactionalFakePg();
    srv.pool = fakePg.pool;
    srv.pgActive = true;
    srv.pgRequired = true;

    const { server, base } = await startServer(app);
    try {
      // Successful login persists session into PG before returning token
      const loginOk = await fetch(`${base}/api/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: "CLUB1" }),
      });
      assert.equal(loginOk.status, 200);
      const loginData: any = await loginOk.json();
      assert.ok(loginData.token);
      assert.ok(fakePg.tables.sessions.has(loginData.token));

      // Failing PG save on login returns 503 and does NOT leak session into memory
      fakePg.setFailOn(/INSERT INTO sessions/i);
      const beforeSessions = Object.keys(db.sessions).length;
      const loginFail = await fetch(`${base}/api/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: "CLUB1" }),
      });
      assert.equal(loginFail.status, 503);
      assert.equal(Object.keys(db.sessions).length, beforeSessions);

      // Failing PG delete on logout returns 503 and keeps session in memory
      fakePg.setFailOn(/DELETE FROM sessions/i);
      const logoutFail = await fetch(`${base}/api/logout`, {
        method: "POST",
        headers: { "x-token": loginData.token },
      });
      assert.equal(logoutFail.status, 503);
      assert.ok(db.sessions[loginData.token]);

      // Successful logout deletes from both PG and memory
      fakePg.setFailOn(null);
      const logoutOk = await fetch(`${base}/api/logout`, {
        method: "POST",
        headers: { "x-token": loginData.token },
      });
      assert.equal(logoutOk.status, 200);
      assert.equal(fakePg.tables.sessions.has(loginData.token), false);
      assert.equal(db.sessions[loginData.token], undefined);

      // pgRequired && !pgActive throws in direct helpers
      srv.pgActive = false;
      await assert.rejects(() => srv.pgSaveSession("tokX", { role: "club" }), /PostgreSQL недоступен/);
      await assert.rejects(() => srv.pgDeleteSession("tokX"), /PostgreSQL недоступен/);
    } finally {
      server.closeAllConnections?.();
      server.close();
    }
  });

  it("saveNow refuses local data/db.json writes when pgRequired is true and pgActive is false", () => {
    const { worldSrv, dbErrors } = makeTestHarness();
    worldSrv.pgRequired = true;
    worldSrv.pgActive = false;

    worldSrv.saveNow(true);
    assert.equal(fs.existsSync(worldSrv.DB_FILE), false);
    assert.ok(dbErrors.some((e) => e.label.includes("db.json blocked")));
  });

  it("initOrReloadDatabaseStorage refuses silent data/db.json fallback when PG URL is configured and unreachable", async () => {
    const { srv } = makeTestHarness();
    const prevEnv = process.env.NODE_ENV;
    const prevFallback = process.env.ALLOW_DB_JSON_FALLBACK;
    const prevUrl = process.env.DATABASE_URL;
    process.env.NODE_ENV = "production";
    delete process.env.ALLOW_DB_JSON_FALLBACK;
    process.env.DATABASE_URL = "postgres://user:pass@127.0.0.1:1/unreachable";
    srv.pg = {
      Pool: class FailingPool {
        on() {}
        async end() {}
        async query() {
          throw new Error("connect ECONNREFUSED 127.0.0.1:1");
        }
      },
    };
    try {
      const res = await srv.initOrReloadDatabaseStorage({ isBoot: false });
      assert.equal(res.ok, false);
      assert.equal(res.pgActive, false);
      assert.equal(res.pgRequired, true);
      assert.match(String(res.pgError || ""), /ECONNREFUSED/);
      assert.equal(srv.pgRequired, true);
      assert.equal(srv.pgActive, false);
    } finally {
      process.env.NODE_ENV = prevEnv;
      if (prevFallback === undefined) delete process.env.ALLOW_DB_JSON_FALLBACK;
      else process.env.ALLOW_DB_JSON_FALLBACK = prevFallback;
      if (prevUrl === undefined) delete process.env.DATABASE_URL;
      else process.env.DATABASE_URL = prevUrl;
    }
  });

  it("POST /api/admin/database/cleanup-player-templates supports dry-run, transactional apply with backup & in-memory refresh, and rollback on failure", async () => {
    const { app, db, srv } = makeTestHarness();
    const fakePg = createTransactionalFakePg();
    srv.pool = fakePg.pool;
    srv.pgActive = true;
    srv.pgRequired = true;

    const pBad = {
      id: "pb1",
      name: "Тестов",
      teamId: "t1",
      pos: "ЦП",
      style: "Диспетчер центра поля с идеальным видением игры и разрезающими передачами",
      form: "[object Object]",
      character: "Дисциплинированный командный игрок, мотивирован на победу",
      news: "Готовится к предстоящему туру в составе «Клуб 1»",
    };
    const pStar = {
      id: "ps1",
      name: "Уникальный",
      teamId: "t1",
      pos: "ЦФ",
      style: "Уникальное досье игрока. Ориентир — Кевин Де Брюйне. Хорошо открывается в штрафной.",
      form: "Забил 3 гола в последних 4 матчах.",
    };
    const pLong = {
      id: "pl1",
      name: "Длинный",
      teamId: "t1",
      pos: "ЦЗ",
      style: "А".repeat(500),
      form: "Нормальная форма",
    };
    db.players = [structuredClone(pBad), structuredClone(pStar), structuredClone(pLong)];
    fakePg.tables.teams.set("t1", { id: "t1", name: "Клуб 1", comp: "rpl" });
    fakePg.tables.players.set("pb1", { id: "pb1", pos: 0, data: structuredClone(pBad) });
    fakePg.tables.players.set("ps1", { id: "ps1", pos: 1, data: structuredClone(pStar) });
    fakePg.tables.players.set("pl1", { id: "pl1", pos: 2, data: structuredClone(pLong) });
    srv.lastSynced.set("players", new Map([
      ["pb1", { pos: 0, json: JSON.stringify(pBad), h: "old0" }],
      ["ps1", { pos: 1, json: JSON.stringify(pStar), h: "old1" }],
      ["pl1", { pos: 2, json: JSON.stringify(pLong), h: "old2" }],
    ]));

    const { server, base } = await startServer(app);
    try {
      // 1. DRY-RUN with full preview items leaves DB and memory untouched
      const dryRes = await fetch(`${base}/api/admin/database/cleanup-player-templates`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ apply: false, trimLong: true, includeItems: true }),
      });
      assert.equal(dryRes.status, 200);
      const dryBody: any = await dryRes.json();
      assert.equal(dryBody.ok, 1);
      assert.equal(dryBody.applied, false);
      assert.equal(dryBody.updateCount, 3);
      assert.equal(dryBody.items.length, 3);
      assert.ok(dryBody.items.find((x: any) => x.id === "pl1")?.diffs.some((d: any) => d.field === "style" && d.beforeLen === 500));
      assert.equal(dryBody.reasonCounts["style:template"], 1);
      assert.equal(dryBody.reasonCounts["form:broken_object"], 1);
      assert.equal(dryBody.reasonCounts["style:star_comparison"], 1);
      assert.equal(dryBody.reasonCounts["style:trim"], 1);
      assert.equal(fakePg.tables.players.get("pb1").data.form, "[object Object]");
      assert.equal(db.players[0].form, "[object Object]");

      // 1b. Category filter (reasons) returns only matching players
      const reasonRes = await fetch(`${base}/api/admin/database/cleanup-player-templates`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ apply: false, trimLong: false, reasons: ["form:broken_object"], includeItems: true }),
      });
      assert.equal(reasonRes.status, 200);
      const reasonBody: any = await reasonRes.json();
      assert.equal(reasonBody.updateCount, 1);
      assert.equal(reasonBody.items[0].id, "pb1");
      assert.deepEqual(reasonBody.items[0].changes, ["form:broken_object"]);

      // 1c. Empty selectedIds on apply is rejected with 400 (no blind apply)
      const emptySelRes = await fetch(`${base}/api/admin/database/cleanup-player-templates`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ apply: true, selectedIds: [] }),
      });
      assert.equal(emptySelRes.status, 400);

      // 2. Failing COMMIT rolls back and leaves DB & memory untouched
      fakePg.setFailOn(/COMMIT/);
      const failRes = await fetch(`${base}/api/admin/database/cleanup-player-templates`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ apply: true, trimLong: true, selectedIds: ["pb1", "ps1", "pl1"] }),
      });
      assert.equal(failRes.status, 503);
      assert.equal(fakePg.events.includes("ROLLBACK"), true);
      assert.equal(fakePg.tables.players.get("pb1").data.form, "[object Object]");
      assert.equal(db.players[0].form, "[object Object]");

      // 3. SELECTIVE APPLY updates ONLY selected pb1 with form:broken_object, leaving ps1/pl1/pb1.style untouched
      fakePg.setFailOn(null);
      const applyRes = await fetch(`${base}/api/admin/database/cleanup-player-templates`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ apply: true, trimLong: false, reasons: ["form:broken_object"], selectedIds: ["pb1"] }),
      });
      assert.equal(applyRes.status, 200);
      const applyBody: any = await applyRes.json();
      assert.equal(applyBody.ok, 1);
      assert.equal(applyBody.applied, true);
      assert.equal(applyBody.updateCount, 1);
      assert.deepEqual(applyBody.appliedIds, ["pb1"]);
      assert.match(applyBody.backupTable, /^players_backup_tpl_\d{14}$/);
      assert.match(applyBody.rollbackSql, new RegExp(applyBody.backupTable));
      assert.equal(fakePg.tables[applyBody.backupTable].size, 1);
      assert.equal(fakePg.tables[applyBody.backupTable].get("pb1").data.form, "[object Object]");
      assert.notEqual(fakePg.tables.players.get("pb1").data.form, "[object Object]");
      assert.equal(fakePg.tables.players.get("pb1").data.style, pBad.style, "Unselected reason must stay untouched");
      assert.equal(db.players[1].style.includes("Де Брюйне"), true, "Unselected player must stay untouched");
      assert.equal(db.players[2].style.length, 500, "Unselected player must stay untouched");
      assert.equal(srv.lastSynced.get("players").get("pb1").pos, 0);
      assert.notEqual(srv.lastSynced.get("players").get("pb1").h, "old0");
      assert.equal(fakePg.stats().activeClients, 0);

      // 4. pgRequired && !pgActive returns 503
      srv.pgActive = false;
      const downRes = await fetch(`${base}/api/admin/database/cleanup-player-templates`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ apply: false }),
      });
      assert.equal(downRes.status, 503);
    } finally {
      server.closeAllConnections?.();
      server.close();
    }
  });

  it("normalizeCoachReputation, normalizeCoachStyle and capOfficialBio handle inconsistent types cleanly", () => {
    assert.equal(normalizeCoachReputation(78, "rpl"), 78);
    assert.equal(normalizeCoachReputation("Национальная", "rpl"), 72);
    assert.equal(normalizeCoachReputation("Высокая", "fnl"), 78);
    assert.equal(normalizeCoachReputation("Стабильная", "2lb_1"), 65);
    assert.equal(normalizeCoachReputation(null, "rpl"), 72);
    assert.equal(normalizeCoachReputation(undefined, "2lb_3"), 46);
    assert.equal(normalizeCoachReputation(120, "rpl"), 95);
    assert.equal(normalizeCoachReputation(10, "rpl"), 35);

    assert.equal(normalizeCoachStyle("counter", "", "rpl"), "counter");
    assert.equal(normalizeCoachStyle("", "Интенсивный прессинг", "rpl"), "press");
    assert.equal(normalizeCoachStyle("Плотная оборона и контратаки", "", "fnl"), "counter");
    assert.equal(normalizeCoachStyle("", "Строгая оборона", "fnl"), "bus");
    assert.equal(normalizeCoachStyle("", "", "2lb_2"), "counter");

    const placeholder = 'Нажмите «Сделать портрет (ИИ)», чтобы сформировать подробное портфолио ассистента.';
    assert.equal(isPlaceholderOfficialBio(placeholder), true);
    const neutral = neutralOfficialBio({ name: "Иван Петров", city: "Казань", leagues: ["rpl", "cup"] }, "assistant");
    assert.match(neutral, /Иван Петров/);
    assert.match(neutral, /Казань/);
    assert.equal(isPlaceholderOfficialBio(neutral), false);
    assert.equal(capOfficialBio(placeholder, { name: "Тест", city: "", leagues: ["fnl"] }, "assistant"), neutralOfficialBio({ name: "Тест", city: "", leagues: ["fnl"] }, "assistant"));
    const longText = "Арбитр уверенно контролирует центр поля. ".repeat(60);
    const capped = capOfficialBio(longText, { name: "Тест" }, "referee", 700);
    assert.ok(capped.length <= 700);
    assert.ok(capped.endsWith(".") || capped.endsWith("…"));
  });

  it("POST /api/admin/database/cleanup-staff-officials previews, rolls back, and selectively applies backup-protected fixes", async () => {
    const { app, db, srv } = makeTestHarness();
    const fakePg = createTransactionalFakePg();
    srv.pool = fakePg.pool;
    srv.pgActive = true;
    srv.pgRequired = true;

    const t1 = { id: "t1", name: "Клуб 1", comp: "rpl" };
    const t2 = { id: "t2", name: "Клуб Без Тренера", comp: "2lb_3" };
    const tVac = { id: "tv", name: "Вакантный", comp: "rpl", coachVacant: true };

    const stStr = { id: "st_str", teamId: "t1", role: "head", name: "Евсеев", reputation: "Национальная", style: "" };
    const stNull = { id: "st_null", teamId: "t1", role: "head", name: "Рахимов", reputation: null, style: "counter" };
    const stDoc = { id: "st_doc", teamId: "t1", role: "doctor", name: "Доктор", reputation: null, style: "" };

    const longRefBio = "Судья строго трактует фолы в штрафной площади. ".repeat(40);
    const refLong = { id: "ref_long", name: "Карасёв", city: "Москва", leagues: ["rpl"], bio: longRefBio };
    const refPh = { id: "ref_ph", name: "Заглушка Судья", city: "Пермь", leagues: ["fnl"], bio: 'Нажмите «Сделать портрет (ИИ)», чтобы сформировать подробное портфолио.' };

    const asstPh = { id: "asst_1", name: "Максим Белокур", city: "", leagues: ["rpl", "cup"], bio: 'Нажмите «Сделать портрет (ИИ)», чтобы сформировать подробное портфолио ассистента.' };

    db.teams = [t1, t2, tVac];
    db.staff = [structuredClone(stStr), structuredClone(stNull), structuredClone(stDoc)];
    db.referees = [structuredClone(refLong), structuredClone(refPh)];
    db.assistants = [structuredClone(asstPh)];

    fakePg.tables.teams.set("t1", { id: "t1", pos: 0, data: structuredClone(t1) });
    fakePg.tables.teams.set("t2", { id: "t2", pos: 1, data: structuredClone(t2) });
    fakePg.tables.teams.set("tv", { id: "tv", pos: 2, data: structuredClone(tVac) });
    fakePg.tables.staff.set("st_str", { id: "st_str", pos: 0, data: structuredClone(stStr) });
    fakePg.tables.staff.set("st_null", { id: "st_null", pos: 1, data: structuredClone(stNull) });
    fakePg.tables.staff.set("st_doc", { id: "st_doc", pos: 2, data: structuredClone(stDoc) });
    fakePg.tables.referees.set("ref_long", { id: "ref_long", pos: 0, data: structuredClone(refLong) });
    fakePg.tables.referees.set("ref_ph", { id: "ref_ph", pos: 1, data: structuredClone(refPh) });
    fakePg.tables.assistants.set("asst_1", { id: "asst_1", pos: 0, data: structuredClone(asstPh) });

    srv.lastSynced.set("staff", new Map([["st_str", { pos: 0, json: JSON.stringify(stStr), h: "old_st" }]]));
    srv.lastSynced.set("referees", new Map([["ref_long", { pos: 0, json: JSON.stringify(refLong), h: "old_ref" }]]));
    srv.lastSynced.set("assistants", new Map([["asst_1", { pos: 0, json: JSON.stringify(asstPh), h: "old_asst" }]]));

    const { server, base } = await startServer(app);
    try {
      // 1. Default dry-run detects staff reputation/style, missing head (skipping coachVacant), referee trim/placeholder, assistant placeholder (city NOT changed by default)
      const dryRes = await fetch(`${base}/api/admin/database/cleanup-staff-officials`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ apply: false, includeItems: true }),
      });
      assert.equal(dryRes.status, 200);
      const dryBody: any = await dryRes.json();
      assert.equal(dryBody.ok, 1);
      assert.equal(dryBody.applied, false);
      assert.equal(dryBody.reasonCounts["staff:reputation"], 2);
      assert.equal(dryBody.reasonCounts["staff:style"], 1);
      assert.equal(dryBody.reasonCounts["staff:missing_head"], 1);
      assert.equal(dryBody.reasonCounts["referees:bio_trim"], 1);
      assert.equal(dryBody.reasonCounts["referees:bio_placeholder"], 1);
      assert.equal(dryBody.reasonCounts["assistants:bio_placeholder"], 1);
      assert.equal(dryBody.reasonCounts["assistants:city_missing"], undefined);
      assert.equal(dryBody.items.some((x: any) => x.id === "st_doc"), false, "Non-head staff should not be modified");
      assert.equal(dryBody.items.some((x: any) => x.id === "staff_tv_head"), false, "coachVacant team must be skipped");
      assert.equal(fakePg.tables.staff.get("st_str").data.reputation, "Национальная");

      // 2. Empty selectedKeys on apply -> 400
      const emptyRes = await fetch(`${base}/api/admin/database/cleanup-staff-officials`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ apply: true, selectedKeys: [] }),
      });
      assert.equal(emptyRes.status, 400);

      // 3. Failed COMMIT -> ROLLBACK + 503 + DB & memory untouched
      fakePg.setFailOn(/COMMIT/);
      const failRes = await fetch(`${base}/api/admin/database/cleanup-staff-officials`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ apply: true, selectedKeys: ["staff:st_str", "referees:ref_long", "assistants:asst_1"] }),
      });
      assert.equal(failRes.status, 503);
      assert.equal(fakePg.events.includes("ROLLBACK"), true);
      assert.equal(fakePg.tables.staff.get("st_str").data.reputation, "Национальная");
      assert.equal(db.staff[0].reputation, "Национальная");

      // 4. Selective apply updates chosen rows + inserts missing head coach + creates backup tables + updates lastSynced
      fakePg.setFailOn(null);
      const applyRes = await fetch(`${base}/api/admin/database/cleanup-staff-officials`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          apply: true,
          selectedKeys: ["staff:st_str", "staff:staff_t2_head", "referees:ref_long", "assistants:asst_1"],
        }),
      });
      assert.equal(applyRes.status, 200);
      const applyBody: any = await applyRes.json();
      assert.equal(applyBody.ok, 1);
      assert.equal(applyBody.applied, true);
      assert.equal(applyBody.updateCount, 4);
      assert.match(applyBody.backupTables.staff, /^staff_backup_fix_\d{14}$/);
      assert.match(applyBody.backupTables.referees, /^referees_backup_fix_\d{14}$/);
      assert.match(applyBody.backupTables.assistants, /^assistants_backup_fix_\d{14}$/);
      assert.match(applyBody.rollbackSql, /DELETE FROM staff WHERE id IN \('staff_t2_head'\);/);

      assert.equal(fakePg.tables.staff.get("st_str").data.reputation, 72);
      assert.equal(fakePg.tables.staff.get("st_str").data.style, "possession");
      assert.equal(fakePg.tables.staff.get("st_null").data.reputation, null, "Unselected coach must stay untouched");
      assert.equal(fakePg.tables.staff.get("staff_t2_head").data.role, "head");
      assert.equal(fakePg.tables.staff.get("staff_t2_head").data.reputation, 46);
      assert.ok(fakePg.tables.referees.get("ref_long").data.bio.length <= 700);
      assert.equal(isPlaceholderOfficialBio(fakePg.tables.referees.get("ref_ph").data.bio), true, "Unselected referee must stay untouched");
      assert.equal(isPlaceholderOfficialBio(fakePg.tables.assistants.get("asst_1").data.bio), false);
      assert.equal(fakePg.tables.assistants.get("asst_1").data.city, "", "City must stay empty when opt-in disabled");

      // Memory & incremental sync updated immediately
      assert.equal(db.staff.find((x: any) => x.id === "st_str").reputation, 72);
      assert.ok(db.staff.some((x: any) => x.id === "staff_t2_head"));
      assert.notEqual(srv.lastSynced.get("staff").get("st_str").h, "old_st");
      assert.ok(srv.lastSynced.get("staff").has("staff_t2_head"));
      assert.notEqual(srv.lastSynced.get("referees").get("ref_long").h, "old_ref");
      assert.notEqual(srv.lastSynced.get("assistants").get("asst_1").h, "old_asst");
      assert.equal(fakePg.stats().activeClients, 0);

      // 5. Explicit opt-in for assistants:city_missing marks empty city as "Не указан"
      const cityDry = await fetch(`${base}/api/admin/database/cleanup-staff-officials`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ apply: false, reasons: ["assistants:city_missing"], includeItems: true }),
      });
      const cityBody: any = await cityDry.json();
      assert.equal(cityBody.updateCount, 1);
      assert.equal(cityBody.items[0].diffs[0].after, "Не указан");

      // 6. pgRequired && !pgActive returns 503
      srv.pgActive = false;
      const downRes = await fetch(`${base}/api/admin/database/cleanup-staff-officials`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ apply: false }),
      });
      assert.equal(downRes.status, 503);
    } finally {
      server.closeAllConnections?.();
      server.close();
    }
  });
});
