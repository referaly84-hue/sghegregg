import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, it } from "node:test";
import express from "express";
import { registerAuthDbModule } from "../server_auth_db.ts";
import { registerWeatherScoutsModule } from "../server_weather_scouts.ts";

function makeSyncFakePg() {
  const txBlocks: Array<{ queries: string[]; committed: boolean; rolledBack: boolean }> = [];
  const allQueries: string[] = [];
  const tables: Record<string, Map<string, any>> = {
    fixtures: new Map(),
    players: new Map(),
    teams: new Map(),
    tactics: new Map(),
    settings: new Map(),
    kv: new Map(),
    meta: new Map(),
  };
  let failOn: RegExp | null = null;
  let activeClients = 0;

  async function exec(sqlRaw: string, params: any[] = [], block?: { queries: string[] }) {
    const sql = sqlRaw.replace(/\s+/g, " ").trim();
    allQueries.push(sql);
    block?.queries.push(sql);
    if (failOn && failOn.test(sql)) {
      throw new Error(`Simulated failure: ${sql}`);
    }
    const upsertArr = sql.match(/^INSERT INTO (\w+) \(id, pos, data\) SELECT u\.id, u\.pos, u\.data::jsonb FROM unnest/i);
    if (upsertArr) {
      const tbl = upsertArr[1];
      tables[tbl] ||= new Map();
      const [ids, poss, datas] = params;
      for (let i = 0; i < ids.length; i++) {
        tables[tbl].set(String(ids[i]), { pos: Number(poss[i]), data: JSON.parse(String(datas[i])) });
      }
      return { rowCount: ids.length, rows: [] };
    }
    const upsertKv = sql.match(/^INSERT INTO (settings|kv) \(key, value\) SELECT u\.key, u\.data::jsonb FROM unnest/i);
    if (upsertKv) {
      const tbl = upsertKv[1];
      tables[tbl] ||= new Map();
      const [keys, datas] = params;
      for (let i = 0; i < keys.length; i++) {
        tables[tbl].set(String(keys[i]), JSON.parse(String(datas[i])));
      }
      return { rowCount: keys.length, rows: [] };
    }
    const upsertDict = sql.match(/^INSERT INTO (\w+) \(key, data\) SELECT u\.key, u\.data::jsonb FROM unnest/i);
    if (upsertDict) {
      const tbl = upsertDict[1];
      tables[tbl] ||= new Map();
      const [keys, datas] = params;
      for (let i = 0; i < keys.length; i++) {
        tables[tbl].set(String(keys[i]), JSON.parse(String(datas[i])));
      }
      return { rowCount: keys.length, rows: [] };
    }
    const upsertSingleFx = sql.match(/^INSERT INTO fixtures \(id, pos, data\) VALUES \(\$1, \$2, \$3::jsonb\)/i);
    if (upsertSingleFx) {
      tables.fixtures.set(String(params[0]), { pos: Number(params[1]), data: JSON.parse(String(params[2])) });
      return { rowCount: 1, rows: [] };
    }
    const delMatch = sql.match(/^DELETE FROM (\w+) WHERE (id|key) = ANY\(\$1::text\[\]\)/i);
    if (delMatch) {
      const tbl = delMatch[1];
      for (const k of params[0] || []) tables[tbl]?.delete(String(k));
      return { rowCount: (params[0] || []).length, rows: [] };
    }
    const delAll = sql.match(/^DELETE FROM (\w+)$/i);
    if (delAll) {
      tables[delAll[1]]?.clear();
      return { rowCount: 0, rows: [] };
    }
    const metaUp = sql.match(/^INSERT INTO meta \(key, value\) VALUES \('([^']+)', (?:'true'::jsonb|\$1::jsonb)\)/i);
    if (metaUp) {
      tables.meta.set(metaUp[1], params.length ? JSON.parse(String(params[0])) : true);
      return { rowCount: 1, rows: [] };
    }
    return { rowCount: 0, rows: [] };
  }

  const pool = {
    async query(sql: string, params: any[] = []) {
      return exec(sql, params);
    },
    async connect() {
      activeClients++;
      let curBlock: { queries: string[]; committed: boolean; rolledBack: boolean } | null = null;
      let released = false;
      return {
        async query(sqlRaw: string, params: any[] = []) {
          const sql = sqlRaw.replace(/\s+/g, " ").trim();
          if (/^BEGIN$/i.test(sql)) {
            curBlock = { queries: [], committed: false, rolledBack: false };
            txBlocks.push(curBlock);
            return { rowCount: 0, rows: [] };
          }
          if (/^COMMIT$/i.test(sql)) {
            if (curBlock) curBlock.committed = true;
            return { rowCount: 0, rows: [] };
          }
          if (/^ROLLBACK$/i.test(sql)) {
            if (curBlock) curBlock.rolledBack = true;
            return { rowCount: 0, rows: [] };
          }
          return exec(sqlRaw, params, curBlock || undefined);
        },
        release() {
          if (!released) {
            released = true;
            activeClients--;
          }
        },
      };
    },
    on() {},
    async end() {},
  };

  return {
    pool,
    tables,
    txBlocks,
    allQueries,
    activeClients: () => activeClients,
    setFailOn: (re: RegExp | null) => { failOn = re; },
    resetLogs: () => { txBlocks.length = 0; allQueries.length = 0; },
  };
}

function makeHarness() {
  const app = express();
  const db: any = {
    _savedAt: 1000,
    teams: [{ id: "t1", name: "Team 1" }],
    players: [{ id: "p1", name: "Player 1", teamId: "t1" }],
    fixtures: [{ id: "fx1", home: "t1", away: "t2", status: "scheduled" }],
    tactics: { t1: { formation: "4-3-3" } },
    settings: { siteName: "VRPL" },
    clubActivity: { t1: { lastLoginAt: 100 } },
    otherKv: { intact: true },
  };
  const srv: any = {
    app,
    db,
    crypto,
    crypto3: crypto,
    fs3: fs,
    path3: path,
    fileURLToPath,
    DATA_DIR: "/tmp/vrpl-inc-test",
    DB_FILE: "/tmp/vrpl-inc-test/db.json",
    CODES_FILE: "/tmp/vrpl-inc-test/codes.json",
    HARDCODED: { admin: "ADMIN", databaseUrl: "" },
    fail: (res: any, msg: string, code = 400) => res.status(code).json({ ok: 0, error: msg }),
    admin: (_req: any, _res: any, next: any) => next(),
    needClub: (_req: any, _res: any, next: any) => next(),
    needNation: (_req: any, _res: any, next: any) => next(),
    maskDatabaseUrl: (u: string) => (u ? "postgres://***" : ""),
    pg: { Pool: class Dummy {} },
    stabilityCtrl: { recordDatabaseError: () => {} },
    saveNow: () => {},
  };
  registerAuthDbModule(app, srv);
  const origFetch = globalThis.fetch;
  registerWeatherScoutsModule(srv);
  globalThis.fetch = origFetch;
  return { srv, db };
}

describe("PostgreSQL pool config & incremental syncState", () => {
  it("connConfig sets max=13, connectionTimeoutMillis=5000, statement_timeout=8000, query_timeout=8000", () => {
    const { srv } = makeHarness();
    const prev = process.env.DATABASE_URL;
    process.env.DATABASE_URL = "postgres://u:p@localhost:5432/vrpl";
    try {
      const cfg = srv.connConfig();
      assert.ok(cfg);
      assert.equal(cfg.max, 13);
      assert.equal(cfg.connectionTimeoutMillis, 5000);
      assert.equal(cfg.statement_timeout, 8000);
      assert.equal(cfg.query_timeout, 8000);
      assert.equal(cfg.idleTimeoutMillis, 30000);
    } finally {
      if (prev === undefined) delete process.env.DATABASE_URL;
      else process.env.DATABASE_URL = prev;
    }
  });

  it("syncState with target table only diffs that table and reuses unchanged row entries", async () => {
    const { srv, db } = makeHarness();
    const fake = makeSyncFakePg();
    srv.pool = fake.pool;
    srv.pgActive = true;

    // Seed lastSynced from initial full snapshot
    for (const [t, rows] of srv.rowsOf(db)) srv.lastSynced.set(t, rows);
    const prevPlayersEntry = srv.lastSynced.get("players").get("p1");

    // Mutate BOTH a fixture AND a player, then pass a getter trap on players to prove it is NOT even read
    db.fixtures[0].status = "live";
    let playersRead = 0;
    const rawPlayers = db.players;
    Object.defineProperty(db, "players", {
      configurable: true,
      get() {
        playersRead++;
        return rawPlayers;
      },
    });

    const r = await srv.syncState(db, false, ["fixtures"]);
    assert.equal(r.upserts, 1);
    assert.equal(r.deletes, 0);
    assert.equal(playersRead, 0, "Targeted fixtures sync must not touch players");
    assert.equal(fake.tables.fixtures.get("fx1")?.data.status, "live");
    assert.equal(fake.tables.players.size, 0);
    assert.equal(srv.lastSynced.get("players").get("p1"), prevPlayersEntry);
    assert.equal(fake.activeClients(), 0);

    // Full incremental sync after unchanged fixture reuses exact cached entry
    Object.defineProperty(db, "players", { configurable: true, writable: true, value: rawPlayers });
    const prevFxEntry = srv.lastSynced.get("fixtures").get("fx1");
    fake.resetLogs();
    const r2 = await srv.syncState(db, false, ["fixtures"]);
    assert.equal(r2.upserts, 0);
    assert.equal(fake.txBlocks.length, 0, "Unchanged table must not open a transaction");
    assert.equal(srv.lastSynced.get("fixtures").get("fx1"), prevFxEntry);
  });

  it("syncState with kvKeys updates only the targeted kv key without touching other kv entries", async () => {
    const { srv, db } = makeHarness();
    const fake = makeSyncFakePg();
    srv.pool = fake.pool;
    srv.pgActive = true;

    for (const [t, rows] of srv.rowsOf(db)) srv.lastSynced.set(t, rows);
    db.clubActivity.t1.lastLoginAt = 999999;

    const r = await srv.syncState(db, false, { kvKeys: ["clubActivity"] });
    assert.equal(r.upserts, 1);
    assert.equal(r.deletes, 0);
    assert.equal(fake.tables.kv.get("clubActivity")?.t1.lastLoginAt, 999999);
    assert.equal(fake.tables.kv.has("otherKv"), false);
    assert.ok(srv.lastSynced.get("kv").has("otherKv"), "Other kv entries remain intact in lastSynced");
  });

  it("incremental syncState uses separate short per-table transactions and retries failed table cleanly", async () => {
    const { srv, db } = makeHarness();
    const fake = makeSyncFakePg();
    srv.pool = fake.pool;
    srv.pgActive = true;

    for (const [t, rows] of srv.rowsOf(db)) srv.lastSynced.set(t, rows);
    db.fixtures[0].status = "done";
    db.players[0].name = "Updated Name";

    // Fail only the players table
    fake.setFailOn(/INSERT INTO players/i);
    await assert.rejects(() => srv.syncState(db, false, ["fixtures", "players"]), /Simulated failure/);

    assert.equal(fake.txBlocks.length, 2, "Each changed table must use its own short transaction");
    assert.equal(fake.txBlocks[0].committed, true, "fixtures committed independently");
    assert.equal(fake.txBlocks[1].rolledBack, true, "players rolled back cleanly");
    assert.equal(fake.tables.fixtures.get("fx1")?.data.status, "done");
    assert.equal(srv.lastSynced.get("fixtures").get("fx1").json.includes('"done"'), true);
    assert.equal(srv.lastSynced.get("players").get("p1").json.includes('"Updated Name"'), false);

    // Retry succeeds and only writes players (fixtures already matches lastSynced)
    fake.setFailOn(null);
    fake.resetLogs();
    const r2 = await srv.syncState(db, false, ["fixtures", "players"]);
    assert.equal(r2.upserts, 1);
    assert.equal(fake.txBlocks.length, 1);
    assert.equal(fake.tables.players.get("p1")?.data.name, "Updated Name");
    assert.equal(fake.activeClients(), 0);
  });

  it("pgWriteFixtureNow serializes writes per fixture with synchronous JSON snapshot", async () => {
    const { srv, db } = makeHarness();
    const writtenStatuses: string[] = [];
    let releaseFirst!: () => void;
    const firstGate = new Promise<void>((r) => { releaseFirst = r; });
    let callNum = 0;

    srv.pgActive = true;
    srv.pool = {
      async query(_sql: string, params: any[]) {
        callNum++;
        const n = callNum;
        if (n === 1) await firstGate;
        const parsed = JSON.parse(String(params[2]));
        writtenStatuses.push(parsed.status);
        return { rowCount: 1, rows: [] };
      },
      on() {},
      async end() {},
    };
    for (const [t, rows] of srv.rowsOf(db)) srv.lastSynced.set(t, rows);

    db.fixtures[0].status = "generating";
    const p1 = srv.pgWriteFixtureNow("fx1", db.fixtures[0], 0);
    db.fixtures[0].status = "live";
    const p2 = srv.pgWriteFixtureNow("fx1", db.fixtures[0], 0);

    releaseFirst();
    await Promise.all([p1, p2]);
    assert.deepEqual(writtenStatuses, ["generating", "live"]);
    assert.equal(srv.lastSynced.get("fixtures").get("fx1").json.includes('"live"'), true);
  });
});
