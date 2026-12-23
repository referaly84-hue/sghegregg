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
import { registerPublicRoutesModule } from "../server_public_routes.ts";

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
    const advLock = sql.match(/^SELECT pg_advisory_xact_lock\(hashtext\(('[^']+'|\$1)\)\)/i);
    if (advLock) {
      return { rowCount: 1, rows: [{ pg_advisory_xact_lock: "" }] };
    }
    if (/^INSERT INTO meta \(key, value\) VALUES \(\$1, (?:'1'::jsonb|to_jsonb\(1\))\) ON CONFLICT \(key\) DO UPDATE/i.test(sql)) {
      const k = String(params[0]);
      const cur = Number(tables.meta.get(k) || 0);
      tables.meta.set(k, cur + 1);
      return { rowCount: 1, rows: [] };
    }
    if (/^SELECT key, value FROM meta WHERE key LIKE 'sync_ver:%'/i.test(sql)) {
      const rows: any[] = [];
      for (const [k, v] of tables.meta.entries()) {
        if (k.startsWith("sync_ver:")) rows.push({ key: k, value: v });
      }
      return { rowCount: rows.length, rows };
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

  it("durableHttpSaveMiddleware waits for PG commit before 200 OK and returns 503 on failure", async () => {
    const { srv, db } = makeHarness();
    const fake = makeSyncFakePg();
    srv.pool = fake.pool;
    srv.pgActive = true;
    srv.pgRequired = true;
    for (const [t, rows] of srv.rowsOf(db)) srv.lastSynced.set(t, rows);

    const app = express();
    app.use(express.json());
    app.use(srv.durableHttpSaveMiddleware);
    app.post("/api/test-save", (_req, res) => {
      db.fixtures[0].status = "live";
      srv.pgQueueState(() => db, false, "fixtures");
      res.json({ ok: 1 });
    });
    app.post("/api/test-fail", (_req, res) => {
      db.fixtures[0].status = "done";
      srv.pgQueueState(() => db, false, "fixtures");
      res.json({ ok: 1 });
    });
    app.post("/api/login", (_req, res) => {
      srv.markDirty("fixtures");
      res.json({ ok: 1 });
    });
    app.get("/api/read", (_req, res) => {
      res.json({ ok: 1 });
    });

    const server = await new Promise<any>((resolve) => {
      const s = app.listen(0, () => resolve(s));
    });
    const base = `http://127.0.0.1:${server.address().port}`;
    try {
      // Normal mutating request commits fixtures BEFORE returning 200 OK
      const r1 = await fetch(`${base}/api/test-save`, { method: "POST" });
      assert.equal(r1.status, 200);
      assert.equal(fake.tables.fixtures.get("fx1")?.data.status, "live");

      // Failed PG commit returns 503 AND rolls back mutated in-memory state + clears dirtyTables
      fake.setFailOn(/INSERT INTO fixtures/i);
      const r2 = await fetch(`${base}/api/test-fail`, { method: "POST" });
      assert.equal(r2.status, 503);
      assert.equal(db.fixtures[0].status, "live", "In-memory fixtures must roll back to lastSynced snapshot on 503");
      assert.equal(srv.dirtyTables.has("fixtures"), false, "Rolled-back table must not stay dirty");

      // /api/login is skipped by durable middleware even if markDirty called
      fake.resetLogs();
      const r3 = await fetch(`${base}/api/login`, { method: "POST" });
      assert.equal(r3.status, 200);
      assert.equal(fake.txBlocks.length, 0);

      // GET is skipped
      const r4 = await fetch(`${base}/api/read`);
      assert.equal(r4.status, 200);

      // pgRequired && !pgActive returns 503 on dirty POST and rolls back memory
      srv.pgActive = false;
      const r5 = await fetch(`${base}/api/test-fail`, { method: "POST" });
      assert.equal(r5.status, 503);
      assert.equal(db.fixtures[0].status, "live", "In-memory fixtures must roll back when PG is unavailable");
    } finally {
      server.close();
    }
  });

  it("per-table write queues let unrelated settings commit while fixtures write is blocked", async () => {
    const { srv, db } = makeHarness();
    const fake = makeSyncFakePg();
    let releaseFx!: () => void;
    const fxGate = new Promise<void>((r) => { releaseFx = r; });
    const events: string[] = [];

    const origConnect = fake.pool.connect.bind(fake.pool);
    fake.pool.connect = async () => {
      const c = await origConnect();
      const origQ = c.query.bind(c);
      c.query = async (sql: string, params?: any[]) => {
        if (/INSERT INTO fixtures/i.test(sql)) {
          events.push("fixtures_start");
          await fxGate;
          events.push("fixtures_end");
        }
        if (/INSERT INTO settings/i.test(sql)) {
          events.push("settings_commit");
        }
        return origQ(sql, params);
      };
      return c;
    };

    srv.pool = fake.pool;
    srv.pgActive = true;
    for (const [t, rows] of srv.rowsOf(db)) srv.lastSynced.set(t, rows);

    db.fixtures[0].status = "live";
    db.settings.siteName = "VRPL Next";

    const pFx = srv.pgFlushTargets(db, { tables: new Set(["fixtures"]), kvKeys: new Set(), full: false });
    await new Promise((r) => setTimeout(r, 15));
    const pSet = srv.pgFlushTargets(db, { tables: new Set(["settings"]), kvKeys: new Set(), full: false });
    await pSet;

    assert.equal(events.includes("settings_commit"), true, "settings flush must finish without waiting for fixtures");
    assert.equal(events.includes("fixtures_end"), false, "fixtures flush is still blocked while settings committed");

    releaseFx();
    await pFx;
    assert.equal(events.includes("fixtures_end"), true);

    // Verify advisory locks and monotonic sync_ver:* counters
    assert.ok(fake.allQueries.some((q) => /pg_advisory_xact_lock/i.test(q)), "syncState must acquire per-table advisory xact lock");
    const versions = await srv.pgGetTableVersions();
    assert.equal(versions.fixtures, 1);
    assert.equal(versions.settings, 1);
  });

  it("single-instance advisory lock blocks duplicate server copy and releases on pgClose", async () => {
    const { srv: srvA } = makeHarness();
    const { srv: srvB } = makeHarness();
    let lockHeldBy: string | null = null;
    const sharedMeta = new Map<string, any>();

    function makeLockPool(tag: string) {
      return {
        async query() { return { rowCount: 0, rows: [] }; },
        async connect() {
          let holdsLock = false;
          return {
            on() {},
            async query(sqlRaw: string, params: any[] = []) {
              const sql = sqlRaw.replace(/\s+/g, " ").trim();
              if (/^SELECT pg_try_advisory_lock\(\$1\)/i.test(sql)) {
                if (!lockHeldBy || lockHeldBy === tag) {
                  lockHeldBy = tag;
                  holdsLock = true;
                  return { rowCount: 1, rows: [{ ok: true }] };
                }
                return { rowCount: 1, rows: [{ ok: false }] };
              }
              if (/^SELECT pg_advisory_unlock\(\$1\)/i.test(sql)) {
                if (holdsLock && lockHeldBy === tag) {
                  lockHeldBy = null;
                  holdsLock = false;
                }
                return { rowCount: 1, rows: [{ ok: true }] };
              }
              if (/^INSERT INTO meta \(key, value\) VALUES \('active_instance'/i.test(sql)) {
                sharedMeta.set("active_instance", JSON.parse(String(params[0])));
                return { rowCount: 1, rows: [] };
              }
              if (/^SELECT value FROM meta WHERE key = 'active_instance'/i.test(sql)) {
                return sharedMeta.has("active_instance")
                  ? { rowCount: 1, rows: [{ value: sharedMeta.get("active_instance") }] }
                  : { rowCount: 0, rows: [] };
              }
              if (/^DELETE FROM meta WHERE key = 'active_instance'/i.test(sql)) {
                const cur = sharedMeta.get("active_instance");
                if (cur && cur.instanceId === params[0]) sharedMeta.delete("active_instance");
                return { rowCount: 1, rows: [] };
              }
              return { rowCount: 0, rows: [] };
            },
            release() {},
          };
        },
        on() {},
        async end() {},
      };
    }

    srvA.pool = makeLockPool("A");
    srvB.pool = makeLockPool("B");

    assert.equal(await srvA.pgAcquireSingleInstanceLock(0), true);
    assert.equal(srvA.pgHasInstanceLock(), true);

    await assert.rejects(
      () => srvB.pgAcquireSingleInstanceLock(0),
      (err: any) => err?.code === "SINGLE_INSTANCE_LOCK_HELD" && /Обнаружена другая работающая копия сервера/.test(err.message)
    );
    assert.equal(srvB.pgHasInstanceLock(), false);

    // After instance A closes, instance B can acquire cleanly
    await srvA.pgClose();
    assert.equal(srvA.pgHasInstanceLock(), false);
    assert.equal(await srvB.pgAcquireSingleInstanceLock(0), true);
    assert.equal(srvB.pgHasInstanceLock(), true);
    await srvB.pgClose();
  });
});

describe("ensureMatches deduplication, batch chunking & LRU cache", () => {
  it("deduplicates concurrent calls, chunks >20 IDs, and promotes cache hits", async () => {
    const app = express();
    const db: any = {
      settings: { season: "2026" },
      teams: [],
      fixtures: Array.from({ length: 180 }, (_, i) => ({ id: `m${i}`, status: "done" })),
    };
    const batches: string[][] = [];
    let releaseBatch!: () => void;
    const gate = new Promise<void>((r) => { releaseBatch = r; });

    const srv: any = {
      app,
      db,
      __dirname: "/tmp/vrpl-m-test",
      crypto,
      crypto2: crypto,
      crypto3: crypto,
      fs2: fs,
      fs3: fs,
      path2: path,
      path3: path,
      MDIR: "/tmp/vrpl-m-test",
      DB_FILE: "/tmp/vrpl-m-test/db.json",
      CODES_FILE: "/tmp/vrpl-m-test/codes.json",
      DATA_DIR: "/tmp/vrpl-m-test",
      pgActive: true,
      pgLoadMatchesByIds: async (ids: string[]) => {
        batches.push([...ids]);
        await gate;
        const map = new Map<string, any>();
        for (const id of ids) map.set(id, { id, events: [] });
        return map;
      },
      pgFetchMatch: async (id: string) => ({ id, events: [] }),
    };
    registerWorldDbModule(srv);

    // Fire two overlapping concurrent ensureMatches requests totaling 45 unique IDs
    const idsA = Array.from({ length: 30 }, (_, i) => `m${i}`);
    const idsB = Array.from({ length: 30 }, (_, i) => `m${i + 15}`); // m15..m29 overlap
    const pA = srv.ensureMatches(idsA);
    const pB = srv.ensureMatches(idsB);

    releaseBatch();
    await Promise.all([pA, pB]);

    // Must chunk into <=20 per call and fetch every unique ID exactly once
    const fetchedAll = batches.flat();
    assert.ok(batches.every((b) => b.length <= 20), `Expected batch <=20, got ${batches.map((b) => b.length)}`);
    assert.equal(fetchedAll.length, 45, "Overlapping IDs must be deduplicated via inflight map");
    assert.equal(new Set(fetchedAll).size, 45);

    // LRU promotion: touch m0 so m1 becomes oldest, then fill past 160 to evict m1 (not m0)
    assert.ok(srv.getMatch("m0"));
    for (let i = 45; i < 170; i++) {
      srv.setMatchCache(`m${i}`, { id: `m${i}`, events: [] });
    }
    assert.ok(srv.mcache.has("m0"), "Recently accessed m0 must survive LRU eviction");
    assert.equal(srv.mcache.has("m1"), false, "Unaccessed oldest m1 must be evicted first");
  });

  it("forEachMatchByIds streams >20 matches in batches without evicting mcache", async () => {
    const app = express();
    const db: any = { settings: { season: "2026" }, teams: [], fixtures: [] };
    const batches: string[][] = [];
    const srv: any = {
      app,
      db,
      __dirname: "/tmp/vrpl-stream-test",
      crypto,
      crypto2: crypto,
      crypto3: crypto,
      fs2: fs,
      fs3: fs,
      path2: path,
      path3: path,
      MDIR: "/tmp/vrpl-stream-test",
      DB_FILE: "/tmp/vrpl-stream-test/db.json",
      CODES_FILE: "/tmp/vrpl-stream-test/codes.json",
      DATA_DIR: "/tmp/vrpl-stream-test",
      pgActive: true,
      pgLoadMatchesByIds: async (ids: string[]) => {
        batches.push([...ids]);
        const map = new Map<string, any>();
        for (const id of ids) map.set(id, { id, events: [{ t: "goal" }] });
        return map;
      },
      pgFetchMatch: async (id: string) => ({ id, events: [{ t: "goal" }] }),
    };
    registerWorldDbModule(srv);
    srv.setMatchCache("hot_0", { id: "hot_0", events: [] });
    const seen: string[] = [];
    const streamIds = ["hot_0", ...Array.from({ length: 45 }, (_, i) => `s${i}`)];
    await srv.forEachMatchByIds(streamIds, (id: string, m: any) => {
      if (m) seen.push(id);
    });
    assert.equal(seen.length, 46);
    assert.ok(batches.every((b) => b.length <= 20), `Expected batch <=20, got ${batches.map((b) => b.length)}`);
    assert.equal(batches.flat().includes("hot_0"), false, "Cached match must be reused without DB fetch");
    assert.equal(srv.mcache.size, 1, "forEachMatchByIds must not insert streamed matches into mcache");
    assert.ok(srv.mcache.has("hot_0"), "Existing hot cache entry must stay untouched");
  });
});

describe("GET /api/state optimizations", () => {
  it("skips getMatchOfTheTourMap when no live fixtures exist and counts unread notifications in one pass", async () => {
    const app = express();
    let motCalls = 0;
    const db: any = {
      _savedAt: 12345,
      settings: { season: "2026", timeMode: "game", auto: true },
      teams: [{ id: "t1", name: "Spartak" }],
      comps: [{ id: "rpl", name: "RPL" }],
      tournaments: [],
      fixtures: [{ id: "fx1", comp: "rpl", status: "scheduled" }],
      clubNotifications: [
        { id: "n1", teamId: "t1", read: false, text: "A" },
        { id: "n2", teamId: "t1", read: true, text: "B" },
        { id: "n3", teamId: "t2", read: false, text: "Other" },
      ],
      liveDraw: { active: false },
    };
    const srv: any = {
      app,
      db,
      APP_VERSION: "1.0.0",
      S: () => "2026",
      getCurrentGameDate: () => "2026-07-15",
      getSeasonBreakState: () => ({ active: false }),
      getTransferWindowState: () => ({ isOpen: true }),
      getClubMatchLocksForState: () => [],
      getMatchOfTheTourMap: () => {
        motCalls++;
        return new Map();
      },
      canViewFixture: () => true,
      pubFx: (f: any) => f,
      tn: (id: string) => id,
      getAvailableSeasons: () => ["2026"],
      getRplLegionLimit: () => 8,
      pubTeamSummary: (t: any) => t,
      hasLLM: () => true,
      getSeasonRegulations: () => ({}),
      fail: (res: any, msg: string, code = 400) => res.status(code).json({ ok: 0, error: msg }),
      admin: (_req: any, _res: any, next: any) => next(),
    };
    app.use((req: any, _res, next) => {
      req.me = { role: "club", teamId: "t1", teamName: "Spartak" };
      next();
    });
    registerPublicRoutesModule(app, srv);

    const server = await new Promise<any>((resolve) => {
      const s = app.listen(0, () => resolve(s));
    });
    const base = `http://127.0.0.1:${server.address().port}`;
    try {
      const res = await fetch(`${base}/api/state?lite=1`);
      assert.equal(res.status, 200);
      const body: any = await res.json();
      assert.equal(motCalls, 0, "Idle /api/state?lite=1 must not compute match-of-the-tour map");
      assert.equal(body.clubNotifications.length, 2);
      assert.equal(body.unreadNotificationsCount, 1);
      assert.deepEqual(body.live, []);

      // With a live fixture, motMap IS computed once and memoized for repeated polls
      db.fixtures[0].status = "live";
      const rLive1 = await fetch(`${base}/api/state?lite=1`);
      const rLive2 = await fetch(`${base}/api/state?lite=1`);
      assert.equal(rLive1.status, 200);
      assert.equal(rLive2.status, 200);
      assert.equal(motCalls, 1, "Repeated polls within 1s must reuse memoized live payload");
    } finally {
      server.close();
    }
  });
});
