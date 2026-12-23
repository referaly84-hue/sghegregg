// @ts-nocheck
// Auth, secrets, PostgreSQL/file database & sync
// Extracted from server.ts (69 top-level declarations, 6 routes).
import type { Express } from "express";
import { AsyncLocalStorage } from "node:async_hooks";
import { ALLOWED_CLEANUP_REASONS, buildCleanupBackupTableName, buildCleanupPlan } from "./scripts/cleanup_player_templates_core.mjs";
import {
  ALLOWED_STAFF_OFFICIALS_REASONS,
  buildStaffOfficialsBackupTableName,
  buildStaffOfficialsCleanupPlan,
  neutralOfficialBio
} from "./scripts/cleanup_staff_officials_core.mjs";

export function registerAuthDbModule(app: Express, __srvCtx: any) {
  Object.defineProperties(__srvCtx, {
    CHUNK_ROWS: { enumerable: true, configurable: true, get: () => CHUNK_ROWS },
    INSTANCE_ID: { enumerable: true, configurable: true, get: () => INSTANCE_ID },
    _pgHardcodedManualUrl: { enumerable: true, configurable: true, get: () => _pgHardcodedManualUrl, set: (v: any) => { _pgHardcodedManualUrl = v; } },
    canEditNation: { enumerable: true, configurable: true, get: () => canEditNation },
    canManageClubId: { enumerable: true, configurable: true, get: () => canManageClubId },
    cleanSecretKeyValue: { enumerable: true, configurable: true, get: () => cleanSecretKeyValue },
    connConfig: { enumerable: true, configurable: true, get: () => connConfig },
    dirtyTables: { enumerable: true, configurable: true, get: () => dirtyTables },
    durableHttpSaveMiddleware: { enumerable: true, configurable: true, get: () => durableHttpSaveMiddleware },
    getSecretsStatus: { enumerable: true, configurable: true, get: () => getSecretsStatus },
    hasStaffRole: { enumerable: true, configurable: true, get: () => hasStaffRole },
    httpSaveCtx: { enumerable: true, configurable: true, get: () => httpSaveCtx },
    initOrReloadDatabaseStorage: { enumerable: true, configurable: true, get: () => initOrReloadDatabaseStorage },
    isRegularFile: { enumerable: true, configurable: true, get: () => isRegularFile },
    jstr: { enumerable: true, configurable: true, get: () => jstr },
    lastSynced: { enumerable: true, configurable: true, get: () => lastSynced },
    markDirty: { enumerable: true, configurable: true, get: () => markDirty },
    maskSecretKey: { enumerable: true, configurable: true, get: () => maskSecretKey },
    md5: { enumerable: true, configurable: true, get: () => md5 },
    normalizeDbUrlValue: { enumerable: true, configurable: true, get: () => normalizeDbUrlValue },
    pgActive: { enumerable: true, configurable: true, get: () => pgActive, set: (v: any) => { pgActive = v; } },
    pgAcquireSingleInstanceLock: { enumerable: true, configurable: true, get: () => pgAcquireSingleInstanceLock },
    pgHasInstanceLock: { enumerable: true, configurable: true, get: () => () => !!instanceLockClient },
    pgFlushTargets: { enumerable: true, configurable: true, get: () => pgFlushTargets },
    pgClose: { enumerable: true, configurable: true, get: () => pgClose },
    pgGetTableVersions: { enumerable: true, configurable: true, get: () => pgGetTableVersions },
    pgRequired: { enumerable: true, configurable: true, get: () => pgRequired, set: (v: any) => { pgRequired = v; } },
    rollbackTargetsFromLastSynced: { enumerable: true, configurable: true, get: () => rollbackTargetsFromLastSynced },
    pgClearAiHistory: { enumerable: true, configurable: true, get: () => pgClearAiHistory },
    pgCommitDictEntries: { enumerable: true, configurable: true, get: () => pgCommitDictEntries },
    pgCommitLineupTx: { enumerable: true, configurable: true, get: () => pgCommitLineupTx },
    pgLastError: { enumerable: true, configurable: true, get: () => pgLastError, set: (v: any) => { pgLastError = v; } },
    pgLoadAiHistory: { enumerable: true, configurable: true, get: () => pgLoadAiHistory },
    pgLoadMatchesByIds: { enumerable: true, configurable: true, get: () => pgLoadMatchesByIds },
    pgQueueState: { enumerable: true, configurable: true, get: () => pgQueueState },
    pgSaveAiHistoryItem: { enumerable: true, configurable: true, get: () => pgSaveAiHistoryItem },
    pool: { enumerable: true, configurable: true, get: () => pool, set: (v: any) => { pool = v; } },
    q: { enumerable: true, configurable: true, get: () => q },
    readDbUrlFromSecrets: { enumerable: true, configurable: true, get: () => readDbUrlFromSecrets },
    readSecretsFile: { enumerable: true, configurable: true, get: () => readSecretsFile },
    rowsOf: { enumerable: true, configurable: true, get: () => rowsOf },
    saveSecretsFile: { enumerable: true, configurable: true, get: () => saveSecretsFile },
    syncDatabaseWithSecretsIfChanged: { enumerable: true, configurable: true, get: () => syncDatabaseWithSecretsIfChanged },
    syncSecretsFromDisk: { enumerable: true, configurable: true, get: () => syncSecretsFromDisk },
    syncState: { enumerable: true, configurable: true, get: () => syncState }
  });

var _pgHardcodedManualUrl = "";
var PG_HARDCODED = {
  get url() {
    return readDbUrlFromSecrets() || _pgHardcodedManualUrl || "";
  },
  set url(v) {
    _pgHardcodedManualUrl = String(v || "").trim();
  }
};
var pgActive = false;
var pgRequired = false;
var pgLastError = "";
var lastAutoDbUrlAttempted = "";
var pool = null;
var INSTANCE_ID = __srvCtx.crypto.randomBytes(6).toString("hex") + "_" + process.pid;
var md5 = (s) => __srvCtx.crypto.createHash("md5").update(s).digest("hex");
var clean = (json) => json.includes("\\u0000") ? json.replace(/\\u0000/g, "") : json;
var jstr = (v) => clean(JSON.stringify(v === void 0 ? null : v));
var gen = (col, field) => `${col} text GENERATED ALWAYS AS (data->>'${field}') STORED`;
var ARRAYS = [
  { key: "comps", table: "comps", cols: [gen("name", "name"), gen("type", "type")] },
  { key: "teams", table: "teams", cols: [gen("name", "name"), gen("comp", "comp"), gen("city", "city")] },
  { key: "players", table: "players", cols: [gen("name", "name"), gen("team_id", "teamId"), gen("position", "pos")] },
  { key: "fixtures", table: "fixtures", cols: [gen("season", "season"), gen("comp", "comp"), gen("status", "status"), gen("home", "home"), gen("away", "away"), gen("match_date", "date")] },
  { key: "derbies", table: "derbies" },
  { key: "transfers", table: "transfers", cols: [gen("player_id", "pid"), gen("from_team", "from"), gen("to_team", "to"), gen("type", "type")] },
  { key: "llmlog", table: "llmlog" },
  { key: "tournaments", table: "tournaments" },
  { key: "transferRequests", table: "transfer_requests", cols: [gen("status", "status")] },
  { key: "referees", table: "referees", cols: [gen("name", "name")] },
  { key: "assistants", table: "assistants", cols: [gen("name", "name")] },
  { key: "internationalBreaks", table: "international_breaks" },
  { key: "coaches", table: "coaches", cols: [gen("name", "name")] },
  { key: "staff", table: "staff", cols: [gen("name", "name"), gen("team_id", "teamId")] },
  { key: "budgetHistory", table: "budget_history", cols: [gen("team_id", "teamId")] },
  { key: "foreignOffers", table: "foreign_offers", cols: [gen("status", "status")] },
  { key: "staffOffers", table: "staff_offers", cols: [gen("status", "status")] },
  { key: "coachRequests", table: "coach_requests", cols: [gen("status", "status")] },
  { key: "squadEditRequests", table: "squad_edit_requests", cols: [gen("status", "status")] },
  { key: "staffRoles", table: "staff_roles" },
  { key: "friendlyRequests", table: "friendly_requests", cols: [gen("status", "status")] }
];
var DICTS = [
  { key: "squads", table: "squads" },
  { key: "lineups", table: "lineups" },
  { key: "tactics", table: "tactics" },
  { key: "cup", table: "cup" },
  { key: "staffDiscipline", table: "staff_discipline" },
  { key: "dailyWeather", table: "daily_weather" },
  { key: "cityClimates", table: "city_climates" }
];
var HANDLED = /* @__PURE__ */ new Set([...ARRAYS.map((a) => a.key), ...DICTS.map((d) => d.key), "settings", "sessions", "_savedAt", "insiderPosts", "eskCases", "aiHistory"]);
var DB_URL_ALIAS_KEYS = [
  "databaseUrl",
  "database_url",
  "postgresUrl",
  "postgres_url",
  "dbUrl",
  "db_url",
  "pgUrl",
  "pg_url",
  "pgHardcodedUrl",
  "DATABASE_URL",
  "POSTGRES_URL",
  "url"
];
function normalizeDbUrlValue(rawVal: any): string {
  let s = String(rawVal || "").trim();
  if (!s) return "";
  if (/^psql\s+/i.test(s)) s = s.replace(/^psql\s+/i, "").trim();
  if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) {
    s = s.slice(1, -1).trim();
  }
  if (!s || s.includes("\u2022") || /^(MY_|YOUR_)/i.test(s)) return "";
  return s;
}
function extractDbUrlFromSecObj(sec: any): string {
  if (!sec || typeof sec !== "object") return "";
  for (const k of DB_URL_ALIAS_KEYS) {
    const v = normalizeDbUrlValue(sec[k]);
    if (v) return v;
  }
  const pgHard = normalizeDbUrlValue(typeof sec.PG_HARDCODED === "string" ? sec.PG_HARDCODED : sec.PG_HARDCODED?.url);
  if (pgHard) return pgHard;
  const pgNested = normalizeDbUrlValue(sec.pg?.url);
  if (pgNested) return pgNested;
  return "";
}
function isRegularFile(p: string): boolean {
  try {
    return !!p && __srvCtx.fs3.existsSync(p) && __srvCtx.fs3.statSync(p).isFile();
  } catch {
    return false;
  }
}
function getSecretsCandidatePaths(): string[] {
  const candidates: string[] = [];
  const pushUnique = (p: string) => {
    if (p && !candidates.includes(p)) candidates.push(p);
  };
  if (process.env.SECRETS_FILE) pushUnique(__srvCtx.path3.resolve(process.env.SECRETS_FILE));
  pushUnique(__srvCtx.path3.resolve("secret"));
  pushUnique(__srvCtx.path3.resolve("secrets"));
  pushUnique(__srvCtx.path3.resolve("secret.json"));
  pushUnique(__srvCtx.path3.resolve("secrets.json"));
  pushUnique(__srvCtx.path3.resolve("secret", "secrets.json"));
  pushUnique(__srvCtx.path3.resolve("secrets", "secrets.json"));
  try {
    const modDir = __srvCtx.path3.dirname(__srvCtx.fileURLToPath(import.meta.url));
    pushUnique(__srvCtx.path3.join(modDir, "secret"));
    pushUnique(__srvCtx.path3.join(modDir, "secrets"));
    pushUnique(__srvCtx.path3.join(modDir, "secret.json"));
    pushUnique(__srvCtx.path3.join(modDir, "secrets.json"));
    pushUnique(__srvCtx.path3.join(modDir, "secret", "secrets.json"));
    pushUnique(__srvCtx.path3.join(modDir, "secrets", "secrets.json"));
    pushUnique(__srvCtx.path3.resolve("data", "secret"));
    pushUnique(__srvCtx.path3.resolve("data", "secrets"));
    pushUnique(__srvCtx.path3.resolve("data", "secrets.json"));
    pushUnique(__srvCtx.path3.join(modDir, "data", "secret"));
    pushUnique(__srvCtx.path3.join(modDir, "data", "secrets"));
    pushUnique(__srvCtx.path3.join(modDir, "data", "secrets.json"));
  } catch {
    pushUnique(__srvCtx.path3.resolve("data", "secret"));
    pushUnique(__srvCtx.path3.resolve("data", "secrets"));
    pushUnique(__srvCtx.path3.resolve("data", "secrets.json"));
  }
  pushUnique("/etc/secrets/secret");
  pushUnique("/etc/secrets/secrets");
  pushUnique("/etc/secrets/secrets.json");
  pushUnique("/run/secrets/secret");
  pushUnique("/run/secrets/secrets");
  pushUnique("/run/secrets/secrets.json");
  return candidates;
}
function readDbUrlFromSecrets() {
  for (const f of getSecretsCandidatePaths()) {
    try {
      if (!isRegularFile(f)) continue;
      const raw = __srvCtx.fs3.readFileSync(f, "utf8").replace(/^\uFEFF/, "");
      const sec = JSON.parse(raw);
      const url = extractDbUrlFromSecObj(sec);
      if (url) return url;
    } catch {
    }
  }
  if (process.env.SECRETS_JSON) {
    try {
      const sec = JSON.parse(String(process.env.SECRETS_JSON).replace(/^\uFEFF/, ""));
      const url = extractDbUrlFromSecObj(sec);
      if (url) return url;
    } catch {
    }
  }
  return "";
}
function sanitizePgError(err: any, rawUrl?: string): string {
  let msg = String(err?.message || err || "Ошибка подключения к PostgreSQL");
  if (rawUrl) {
    msg = msg.split(rawUrl).join(__srvCtx.maskDatabaseUrl(rawUrl));
    try {
      const u = new URL(rawUrl);
      if (u.password) {
        const decoded = decodeURIComponent(u.password);
        if (decoded) msg = msg.split(decoded).join("***");
        msg = msg.split(u.password).join("***");
      }
    } catch {
    }
  }
  msg = msg.replace(/(postgres(?:ql)?:\/\/[^:\s]+:)([^@\s]+)(@)/gi, "$1***$3");
  return msg.slice(0, 240);
}
function connConfig() {
  const raw = String(readDbUrlFromSecrets() || process.env.DATABASE_URL || process.env.POSTGRES_URL || _pgHardcodedManualUrl || "").trim();
  if (!raw) return null;
  let cs = raw;
  let ssl: any = false;
  try {
    const u = new URL(raw);
    const mode = u.searchParams.get("sslmode");
    const host = String(u.hostname || "").toLowerCase();
    const isManagedCloudHost = /\.(neon\.tech|supabase\.co|supabase\.com|render\.com|railway\.app|rds\.amazonaws\.com|aivencloud\.com)$/i.test(host);
    if ((mode && mode !== "disable") || (!mode && isManagedCloudHost)) ssl = { rejectUnauthorized: false };
    u.searchParams.delete("sslmode");
    u.searchParams.delete("uselibpqcompat");
    cs = u.toString();
  } catch {
  }
  if (process.env.PGSSL === "1") ssl = { rejectUnauthorized: false };
  if (process.env.PGSSL === "0") ssl = false;
  return {
    connectionString: cs,
    ssl,
    max: 13,
    idleTimeoutMillis: 3e4,
    connectionTimeoutMillis: 5e3,
    statement_timeout: 8e3,
    query_timeout: 8e3
  };
}
var pgConfigured = () => !!connConfig();
async function q(text, params) {
  return pool.query(text, params);
}
async function createSchema() {
  const ddl = [
    `CREATE TABLE IF NOT EXISTS meta (key text PRIMARY KEY, value jsonb NOT NULL)`,
    `CREATE TABLE IF NOT EXISTS settings (key text PRIMARY KEY, value jsonb NOT NULL)`,
    `CREATE TABLE IF NOT EXISTS kv (key text PRIMARY KEY, value jsonb NOT NULL)`,
    `CREATE TABLE IF NOT EXISTS matches (id text PRIMARY KEY, data jsonb NOT NULL, updated_at timestamptz NOT NULL DEFAULT now())`,
    `CREATE TABLE IF NOT EXISTS sessions (token text PRIMARY KEY, data jsonb NOT NULL, at bigint NOT NULL DEFAULT 0)`,
    `CREATE TABLE IF NOT EXISTS club_codes (name text PRIMARY KEY, code text NOT NULL)`,
    `CREATE TABLE IF NOT EXISTS ai_history (id text PRIMARY KEY, ts bigint NOT NULL, data jsonb NOT NULL)`
  ];
  for (const a of ARRAYS) {
    ddl.push(`CREATE TABLE IF NOT EXISTS ${a.table} (id text PRIMARY KEY, pos integer NOT NULL, data jsonb NOT NULL${a.cols ? ", " + a.cols.join(", ") : ""})`);
    ddl.push(`CREATE INDEX IF NOT EXISTS ${a.table}_pos_idx ON ${a.table} (pos)`);
  }
  for (const d of DICTS) ddl.push(`CREATE TABLE IF NOT EXISTS ${d.table} (key text PRIMARY KEY, data jsonb NOT NULL)`);
  ddl.push(`CREATE INDEX IF NOT EXISTS fixtures_season_idx ON fixtures (season, comp)`);
  ddl.push(`CREATE INDEX IF NOT EXISTS players_team_idx ON players (team_id)`);
  ddl.push(`CREATE INDEX IF NOT EXISTS transfers_player_idx ON transfers (player_id)`);
  ddl.push(`CREATE INDEX IF NOT EXISTS ai_history_ts_idx ON ai_history (ts DESC)`);
  const c = await pool.connect();
  let gotLock = false;
  try {
    for (let i = 0; i < 6; i++) {
      const r = await c.query("SELECT pg_try_advisory_lock(7788001) AS ok");
      if (r.rows?.[0]?.ok) {
        gotLock = true;
        break;
      }
      await new Promise((res) => setTimeout(res, 500));
    }
    const existing = !gotLock ? await c.query("SELECT to_regclass('public.meta') AS tbl") : null;
    if (gotLock || !existing?.rows?.[0]?.tbl) {
      for (const s of ddl) await c.query(s);
    }
  } finally {
    if (gotLock) {
      try {
        await c.query("SELECT pg_advisory_unlock(7788001)");
      } catch {
      }
    }
    c.release();
  }
}
var SINGLE_INSTANCE_LOCK_KEY = 7788002;
var instanceLockClient: any = null;
var instanceLockTimer: any = null;
var instanceLockClosing = false;

async function releaseSingleInstanceLock() {
  if (instanceLockTimer) {
    clearTimeout(instanceLockTimer);
    instanceLockTimer = null;
  }
  const c = instanceLockClient;
  instanceLockClient = null;
  if (!c) return;
  try {
    await c.query(
      `DELETE FROM meta WHERE key = 'active_instance' AND value->>'instanceId' = $1`,
      [INSTANCE_ID]
    ).catch(() => {});
  } catch {}
  try {
    await c.query("SELECT pg_advisory_unlock($1)", [SINGLE_INSTANCE_LOCK_KEY]);
  } catch {}
  try {
    c.release();
  } catch {}
}

function scheduleInstanceLockReacquire() {
  if (instanceLockClosing || instanceLockTimer || !pool || !pgActive) return;
  instanceLockTimer = setTimeout(async () => {
    instanceLockTimer = null;
    if (instanceLockClosing || instanceLockClient || !pool || !pgActive) return;
    try {
      await pgAcquireSingleInstanceLock(2000);
      console.log(`PostgreSQL: эксклюзивная блокировка инстанса ${INSTANCE_ID} восстановлена.`);
    } catch (e: any) {
      console.error("PostgreSQL: не удалось восстановить блокировку единственного инстанса:", e?.message || e);
      scheduleInstanceLockReacquire();
    }
  }, 3000);
  if (typeof instanceLockTimer.unref === "function") instanceLockTimer.unref();
}

async function pgAcquireSingleInstanceLock(waitMs = 12000) {
  if (!pool) throw new Error("PostgreSQL pool не инициализирован");
  if (instanceLockClient) return true;
  const deadline = Date.now() + Math.max(0, Number(waitMs) || 0);
  let lastOwner = "";
  while (true) {
    let c: any = null;
    try {
      c = await pool.connect();
      const r = await c.query("SELECT pg_try_advisory_lock($1) AS ok", [SINGLE_INSTANCE_LOCK_KEY]);
      if (r.rows?.[0]?.ok) {
        const metaPayload = JSON.stringify({
          instanceId: INSTANCE_ID,
          pid: process.pid,
          startedAt: new Date().toISOString()
        });
        await c.query(
          `INSERT INTO meta (key, value) VALUES ('active_instance', $1::jsonb) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`,
          [metaPayload]
        ).catch(() => {});
        const onDrop = (err?: any) => {
          if (instanceLockClient !== c) return;
          instanceLockClient = null;
          if (!instanceLockClosing) {
            console.warn("PostgreSQL: соединение блокировки единственного инстанса прервано:", err?.message || "end");
            scheduleInstanceLockReacquire();
          }
        };
        c.on?.("error", onDrop);
        c.on?.("end", onDrop);
        instanceLockClient = c;
        return true;
      }
      try {
        const ownerRes = await c.query(`SELECT value FROM meta WHERE key = 'active_instance'`);
        const ov = ownerRes.rows?.[0]?.value;
        if (ov && typeof ov === "object") {
          lastOwner = `${ov.instanceId || "unknown"} (pid ${ov.pid || "?"}, с ${ov.startedAt || "?"})`;
        }
      } catch {}
      c.release();
      c = null;
    } catch (e) {
      if (c) {
        try { c.release(true); } catch {}
      }
      throw e;
    }
    if (Date.now() >= deadline) {
      const who = lastOwner ? ` Активный инстанс: ${lastOwner}.` : "";
      const err: any = new Error(
        `Обнаружена другая работающая копия сервера для этой базы PostgreSQL.${who} Запуск второй копии заблокирован, чтобы исключить рассинхрон данных.`
      );
      err.code = "SINGLE_INSTANCE_LOCK_HELD";
      throw err;
    }
    await new Promise((r) => setTimeout(r, 500));
  }
}

async function pgClose() {
  instanceLockClosing = true;
  if (__srvCtx.stateTimer) {
    clearTimeout(__srvCtx.stateTimer);
    __srvCtx.stateTimer = null;
  }
  if (__srvCtx.stateRunning) {
    try { await __srvCtx.stateRunning; } catch {}
  }
  if (fullScanBarrier) {
    try { await fullScanBarrier; } catch {}
  }
  if (tableWriteChains.size) {
    try { await Promise.allSettled(Array.from(tableWriteChains.values())); } catch {}
  }
  tableWriteChains.clear();
  fullScanBarrier = null;
  for (const t of __srvCtx.matchTimers.values()) clearTimeout(t);
  __srvCtx.matchTimers.clear();
  __srvCtx.pendingMatches.clear();
  lastSynced.clear();
  dirtyTables.clear();
  dirtyKvKeys.clear();
  fullScanPending = false;
  __srvCtx.syncedCodes.admin = void 0;
  __srvCtx.syncedCodes.clubs.clear();
  await releaseSingleInstanceLock();
  if (pool) {
    try { await pool.end(); } catch {}
    pool = null;
  }
  pgActive = false;
  __srvCtx.PG_STATE = null;
  __srvCtx.pgCodes = null;
  instanceLockClosing = false;
}
async function pgInit() {
  const cfg = connConfig();
  if (!cfg) {
    await pgClose();
    return false;
  }
  if (pool) await pgClose();
  instanceLockClosing = false;
  pool = new __srvCtx.pg.Pool(cfg);
  pool.on("error", (e) => console.error("PostgreSQL (\u043F\u0443\u043B):", e.message));
  try {
    await q("SELECT 1");
    await createSchema();
    await pgAcquireSingleInstanceLock(12000);
    pgActive = true;
    return true;
  } catch (e) {
    await releaseSingleInstanceLock();
    try { await pool.end(); } catch {}
    pool = null;
    pgActive = false;
    throw e;
  }
}
var lastSynced = /* @__PURE__ */ new Map();
var dirtyTables = /* @__PURE__ */ new Set();
var dirtyKvKeys = /* @__PURE__ */ new Set();
var fullScanPending = false;
var tableWriteChains = /* @__PURE__ */ new Map<string, Promise<any>>();
var fullScanBarrier: Promise<any> | null = null;
var SYNC_SLICE_MS = 8;
var SYNC_YIELD_EVERY = 128;
var yieldToLoop = () => new Promise<void>((r) => setImmediate(r));
var ARRAY_TABLE_SET = new Set(ARRAYS.map((a) => a.table));
var TABLE_DEF_MAP = new Map<string, { kind: "array" | "dict" | "settings" | "kv"; key?: string }>();
var KEY_TO_TABLE_MAP = new Map<string, string>();
for (const a of ARRAYS) {
  TABLE_DEF_MAP.set(a.table, { kind: "array", key: a.key });
  KEY_TO_TABLE_MAP.set(a.key, a.table);
}
for (const d of DICTS) {
  TABLE_DEF_MAP.set(d.table, { kind: "dict", key: d.key });
  KEY_TO_TABLE_MAP.set(d.key, d.table);
}
TABLE_DEF_MAP.set("settings", { kind: "settings", key: "settings" });
KEY_TO_TABLE_MAP.set("settings", "settings");
TABLE_DEF_MAP.set("kv", { kind: "kv" });
KEY_TO_TABLE_MAP.set("kv", "kv");

var httpSaveCtx = new AsyncLocalStorage<{ tables: Set<string>; kvKeys: Set<string>; full: boolean; touched: boolean }>();

function markDirty(keys?: string | string[] | Set<string>) {
  const reqStore = httpSaveCtx.getStore();
  if (reqStore) reqStore.touched = true;
  if (!keys) {
    fullScanPending = true;
    if (reqStore) reqStore.full = true;
    return;
  }
  const list = typeof keys === "string" ? [keys] : Array.from(keys);
  if (!list.length) {
    fullScanPending = true;
    if (reqStore) reqStore.full = true;
    return;
  }
  for (const raw of list) {
    const k = String(raw || "").trim();
    if (!k || k === "*") {
      fullScanPending = true;
      if (reqStore) reqStore.full = true;
      continue;
    }
    if (TABLE_DEF_MAP.has(k)) {
      dirtyTables.add(k);
      if (reqStore) reqStore.tables.add(k);
    } else if (KEY_TO_TABLE_MAP.has(k)) {
      const tbl = KEY_TO_TABLE_MAP.get(k)!;
      dirtyTables.add(tbl);
      if (reqStore) reqStore.tables.add(tbl);
    } else if (!HANDLED.has(k)) {
      dirtyKvKeys.add(k);
      if (reqStore) reqStore.kvKeys.add(k);
    }
  }
}

function rowsOf(db2, onlyTables?: Set<string> | string[]) {
  const filter = onlyTables ? (onlyTables instanceof Set ? onlyTables : new Set(onlyTables)) : null;
  const out = /* @__PURE__ */ new Map();
  const put = (table2, key, pos, v) => {
    let s = out.get(table2);
    if (!s) {
      s = /* @__PURE__ */ new Map();
      out.set(table2, s);
    }
    let k = key;
    if (s.has(k)) k = `${key}#${pos}`;
    const json = jstr(v);
    s.set(k, { pos, json, h: md5(pos + "|" + json) });
  };
  for (const a of ARRAYS) {
    if (filter && !filter.has(a.table)) continue;
    const arr = db2?.[a.key];
    if (arr === void 0) continue;
    out.set(a.table, /* @__PURE__ */ new Map());
    if (!Array.isArray(arr)) continue;
    arr.forEach((it, i) => put(a.table, String(it?.id ?? it?.ts ?? "i" + i), i, it));
  }
  for (const d of DICTS) {
    if (filter && !filter.has(d.table)) continue;
    const o = db2?.[d.key];
    if (o === void 0) continue;
    out.set(d.table, /* @__PURE__ */ new Map());
    if (o && typeof o === "object" && !Array.isArray(o)) for (const [k, v] of Object.entries(o)) put(d.table, k, 0, v);
  }
  if ((!filter || filter.has("settings")) && db2?.settings && typeof db2.settings === "object") {
    out.set("settings", /* @__PURE__ */ new Map());
    for (const [k, v] of Object.entries(db2.settings)) put("settings", k, 0, v);
  }
  if (!filter || filter.has("kv")) {
    out.set("kv", /* @__PURE__ */ new Map());
    for (const [k, v] of Object.entries(db2 || {})) {
      if (HANDLED.has(k) || v === void 0) continue;
      put("kv", k, 0, v);
    }
  }
  return out;
}
var isArrTable = (t) => ARRAY_TABLE_SET.has(t);
var CHUNK_ROWS = 400;
async function upsertRows(c, table2, rows) {
  for (let i = 0; i < rows.length; i += CHUNK_ROWS) {
    const part = rows.slice(i, i + CHUNK_ROWS);
    const keys = part.map((r) => r.key), datas = part.map((r) => r.json);
    if (isArrTable(table2)) {
      await c.query(
        `INSERT INTO ${table2} (id, pos, data) SELECT u.id, u.pos, u.data::jsonb FROM unnest($1::text[], $2::int[], $3::text[]) AS u(id, pos, data)
         ON CONFLICT (id) DO UPDATE SET pos = EXCLUDED.pos, data = EXCLUDED.data`,
        [keys, part.map((r) => r.pos), datas]
      );
    } else if (table2 === "settings" || table2 === "kv") {
      await c.query(
        `INSERT INTO ${table2} (key, value) SELECT u.key, u.data::jsonb FROM unnest($1::text[], $2::text[]) AS u(key, data)
         ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`,
        [keys, datas]
      );
    } else {
      await c.query(
        `INSERT INTO ${table2} (key, data) SELECT u.key, u.data::jsonb FROM unnest($1::text[], $2::text[]) AS u(key, data)
         ON CONFLICT (key) DO UPDATE SET data = EXCLUDED.data`,
        [keys, datas]
      );
    }
  }
}
async function deleteKeys(c, table2, keys) {
  const col = isArrTable(table2) ? "id" : "key";
  for (let i = 0; i < keys.length; i += 1e3) {
    await c.query(`DELETE FROM ${table2} WHERE ${col} = ANY($1::text[])`, [keys.slice(i, i + 1e3)]);
  }
}
async function diffTableAsync(db2, table2, force = false, onlyKvKeys?: Set<string> | null) {
  const prev = force ? /* @__PURE__ */ new Map() : lastSynced.get(table2) || /* @__PURE__ */ new Map();
  const up: Array<{ key: string; pos: number; json: string }> = [];
  const del: string[] = [];
  let sliceStart = Date.now();
  let seen = 0;

  if (table2 === "kv" && onlyKvKeys && onlyKvKeys.size > 0 && !force) {
    const partialNext = /* @__PURE__ */ new Map();
    const partialDeleted: string[] = [];
    for (const k of onlyKvKeys) {
      if (HANDLED.has(k)) continue;
      const v = db2?.[k];
      const prevRow = prev.get(k);
      if (v === void 0) {
        if (prevRow) {
          del.push(k);
          partialDeleted.push(k);
        }
        continue;
      }
      const json = jstr(v);
      if (prevRow && prevRow.pos === 0 && prevRow.json === json) {
        partialNext.set(k, prevRow);
      } else {
        const entry = { pos: 0, json, h: md5("0|" + json) };
        partialNext.set(k, entry);
        if (prevRow?.h !== entry.h) up.push({ key: k, pos: 0, json });
      }
      seen++;
      if (seen % SYNC_YIELD_EVERY === 0 && Date.now() - sliceStart >= SYNC_SLICE_MS) {
        await yieldToLoop();
        sliceStart = Date.now();
      }
    }
    return {
      table: table2,
      up,
      del,
      isPartialKv: true,
      partialNext,
      partialDeleted,
      nextRows: null
    };
  }

  const def = TABLE_DEF_MAP.get(table2);
  if (!def) return null;
  let sourceExists = false;
  const nextRows = /* @__PURE__ */ new Map();
  const processRow = (rawKey: string, pos: number, v: any) => {
    let k = rawKey;
    if (nextRows.has(k)) k = `${rawKey}#${pos}`;
    const json = jstr(v);
    const prevRow = prev.get(k);
    if (prevRow && prevRow.pos === pos && prevRow.json === json) {
      nextRows.set(k, prevRow);
    } else {
      const entry = { pos, json, h: md5(pos + "|" + json) };
      nextRows.set(k, entry);
      if (force || prevRow?.h !== entry.h) up.push({ key: k, pos, json });
    }
  };

  if (def.kind === "array") {
    const arr = db2?.[def.key!];
    if (arr === void 0) return null;
    sourceExists = true;
    if (Array.isArray(arr)) {
      for (let i = 0; i < arr.length; i++) {
        const it = arr[i];
        processRow(String(it?.id ?? it?.ts ?? "i" + i), i, it);
        seen++;
        if (seen % SYNC_YIELD_EVERY === 0 && Date.now() - sliceStart >= SYNC_SLICE_MS) {
          await yieldToLoop();
          sliceStart = Date.now();
        }
      }
    }
  } else if (def.kind === "dict") {
    const o = db2?.[def.key!];
    if (o === void 0) return null;
    sourceExists = true;
    if (o && typeof o === "object" && !Array.isArray(o)) {
      for (const [k, v] of Object.entries(o)) {
        processRow(k, 0, v);
        seen++;
        if (seen % SYNC_YIELD_EVERY === 0 && Date.now() - sliceStart >= SYNC_SLICE_MS) {
          await yieldToLoop();
          sliceStart = Date.now();
        }
      }
    }
  } else if (def.kind === "settings") {
    if (!db2?.settings || typeof db2.settings !== "object") return null;
    sourceExists = true;
    for (const [k, v] of Object.entries(db2.settings)) {
      processRow(k, 0, v);
      seen++;
      if (seen % SYNC_YIELD_EVERY === 0 && Date.now() - sliceStart >= SYNC_SLICE_MS) {
        await yieldToLoop();
        sliceStart = Date.now();
      }
    }
  } else if (def.kind === "kv") {
    sourceExists = true;
    for (const [k, v] of Object.entries(db2 || {})) {
      if (HANDLED.has(k) || v === void 0) continue;
      processRow(k, 0, v);
      seen++;
      if (seen % SYNC_YIELD_EVERY === 0 && Date.now() - sliceStart >= SYNC_SLICE_MS) {
        await yieldToLoop();
        sliceStart = Date.now();
      }
    }
  }

  if (!sourceExists) return null;
  if (!force) {
    for (const k of prev.keys()) if (!nextRows.has(k)) del.push(k);
  }
  return {
    table: table2,
    up,
    del,
    isPartialKv: false,
    partialNext: null,
    partialDeleted: null,
    nextRows
  };
}

function applyDiffToLastSynced(diff: any) {
  if (diff.isPartialKv) {
    let m = lastSynced.get("kv");
    if (!m) {
      m = /* @__PURE__ */ new Map();
      lastSynced.set("kv", m);
    }
    for (const k of diff.partialDeleted || []) m.delete(k);
    for (const [k, v] of diff.partialNext || []) m.set(k, v);
    return;
  }
  if (diff.nextRows) lastSynced.set(diff.table, diff.nextRows);
}

async function syncState(
  db2,
  force = false,
  target?: Set<string> | string[] | { tables?: Set<string> | string[]; kvKeys?: Set<string> | string[] }
) {
  const savedAt = Number(db2?._savedAt) || Date.now();
  let tableList: string[];
  let kvKeysFilter: Set<string> | null = null;
  if (force || !target) {
    tableList = [...ARRAYS.map((a) => a.table), ...DICTS.map((d) => d.table), "settings", "kv"];
  } else if (target instanceof Set || Array.isArray(target)) {
    const uniq = /* @__PURE__ */ new Set<string>();
    const kvOnly = /* @__PURE__ */ new Set<string>();
    for (const raw of target) {
      const k = String(raw || "").trim();
      if (!k) continue;
      if (TABLE_DEF_MAP.has(k)) uniq.add(k);
      else if (KEY_TO_TABLE_MAP.has(k)) uniq.add(KEY_TO_TABLE_MAP.get(k)!);
      else if (!HANDLED.has(k)) kvOnly.add(k);
    }
    if (uniq.has("kv")) {
      kvKeysFilter = null;
    } else if (kvOnly.size > 0) {
      uniq.add("kv");
      kvKeysFilter = kvOnly;
    }
    tableList = Array.from(uniq);
  } else {
    const uniq = /* @__PURE__ */ new Set<string>();
    for (const raw of target.tables || []) {
      const k = String(raw || "").trim();
      if (!k) continue;
      if (TABLE_DEF_MAP.has(k)) uniq.add(k);
      else if (KEY_TO_TABLE_MAP.has(k)) uniq.add(KEY_TO_TABLE_MAP.get(k)!);
    }
    if (target.kvKeys) {
      const kvOnly = /* @__PURE__ */ new Set<string>();
      for (const raw of target.kvKeys) {
        const k = String(raw || "").trim();
        if (k && !HANDLED.has(k)) kvOnly.add(k);
      }
      if (!uniq.has("kv") && kvOnly.size > 0) {
        uniq.add("kv");
        kvKeysFilter = kvOnly;
      }
    }
    tableList = Array.from(uniq);
  }

  const changed: any[] = [];
  const allDiffs: any[] = [];
  let ups = 0, dels = 0;
  for (let i = 0; i < tableList.length; i++) {
    const table2 = tableList[i];
    const diff = await diffTableAsync(db2, table2, force, table2 === "kv" ? kvKeysFilter : null);
    if (!diff) continue;
    allDiffs.push(diff);
    if (diff.up.length || diff.del.length) {
      changed.push(diff);
      ups += diff.up.length;
      dels += diff.del.length;
    }
    if (i + 1 < tableList.length) await yieldToLoop();
  }

  if (!changed.length && !force) {
    for (const d of allDiffs) applyDiffToLastSynced(d);
    return { upserts: 0, deletes: 0 };
  }

  if (force) {
    // Full wipe/reimport stays atomic in a single transaction with global advisory lock
    const c = await pool.connect();
    try {
      await c.query("BEGIN");
      await c.query("SELECT pg_advisory_xact_lock(hashtext('vrpl_tbl:__full__'))");
      for (const d of allDiffs) {
        await c.query(`DELETE FROM ${d.table}`);
      }
      for (const d of changed) {
        if (d.up.length) await upsertRows(c, d.table, d.up);
        await c.query(
          `INSERT INTO meta (key, value) VALUES ($1, '1'::jsonb) ON CONFLICT (key) DO UPDATE SET value = to_jsonb((COALESCE((meta.value)::bigint, 0) + 1))`,
          [`sync_ver:${d.table}`]
        );
      }
      await c.query(`INSERT INTO meta (key, value) VALUES ('saved_at', $1::jsonb) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`, [String(savedAt)]);
      await c.query(`INSERT INTO meta (key, value) VALUES ('initialized', 'true'::jsonb) ON CONFLICT (key) DO NOTHING`);
      await c.query("COMMIT");
    } catch (e) {
      await c.query("ROLLBACK").catch(() => {
      });
      throw e;
    } finally {
      c.release();
    }
    for (const d of allDiffs) applyDiffToLastSynced(d);
    return { upserts: ups, deletes: dels };
  }

  // Incremental mode: short per-table transaction + transaction-scoped advisory lock for multi-instance safety
  for (const d of changed) {
    const c = await pool.connect();
    try {
      await c.query("BEGIN");
      await c.query("SELECT pg_advisory_xact_lock(hashtext($1))", [`vrpl_tbl:${d.table}`]);
      if (d.del.length) await deleteKeys(c, d.table, d.del);
      if (d.up.length) await upsertRows(c, d.table, d.up);
      await c.query(
        `INSERT INTO meta (key, value) VALUES ($1, '1'::jsonb) ON CONFLICT (key) DO UPDATE SET value = to_jsonb((COALESCE((meta.value)::bigint, 0) + 1))`,
        [`sync_ver:${d.table}`]
      );
      await c.query("COMMIT");
    } catch (e) {
      await c.query("ROLLBACK").catch(() => {
      });
      // Re-mark failed table dirty so retry picks it back up
      if (d.isPartialKv) {
        for (const k of d.partialDeleted || []) dirtyKvKeys.add(k);
        for (const k of (d.partialNext || new Map()).keys()) dirtyKvKeys.add(k);
      } else {
        dirtyTables.add(d.table);
      }
      throw e;
    } finally {
      c.release();
    }
    applyDiffToLastSynced(d);
  }
  await q(`INSERT INTO meta (key, value) VALUES ('saved_at', $1::jsonb) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`, [String(savedAt)]);
  await q(`INSERT INTO meta (key, value) VALUES ('initialized', 'true'::jsonb) ON CONFLICT (key) DO NOTHING`);
  return { upserts: ups, deletes: dels };
}
async function pgGetTableVersions(): Promise<Record<string, number>> {
  if (!pgActive) return {};
  const r = await q(`SELECT key, value FROM meta WHERE key LIKE 'sync_ver:%'`);
  const out: Record<string, number> = {};
  for (const row of r.rows || []) {
    const tbl = String(row.key || "").slice("sync_ver:".length);
    if (tbl) out[tbl] = Number(row.value) || 0;
  }
  return out;
}
function rollbackTargetsFromLastSynced(db2: any, target: { tables?: Set<string> | string[]; kvKeys?: Set<string> | string[]; full?: boolean }): string[] {
  const restored: string[] = [];
  if (!db2 || lastSynced.size === 0) return restored;
  const restoreTable = (table2: string) => {
    const def = TABLE_DEF_MAP.get(table2);
    const snap = lastSynced.get(table2);
    if (!def || !snap) return;
    if (def.kind === "array" && def.key) {
      const entries = Array.from(snap.values()).sort((a: any, b: any) => (Number(a.pos) || 0) - (Number(b.pos) || 0));
      db2[def.key] = entries.map((e: any) => JSON.parse(e.json));
      dirtyTables.delete(table2);
      restored.push(table2);
    } else if (def.kind === "dict" && def.key) {
      const next: Record<string, any> = {};
      for (const [k, e] of snap.entries()) next[k] = JSON.parse((e as any).json);
      db2[def.key] = next;
      dirtyTables.delete(table2);
      restored.push(table2);
    } else if (def.kind === "settings") {
      const next: Record<string, any> = {};
      for (const [k, e] of snap.entries()) next[k] = JSON.parse((e as any).json);
      db2.settings = next;
      dirtyTables.delete("settings");
      restored.push("settings");
    } else if (def.kind === "kv") {
      for (const k of Object.keys(db2)) {
        if (!HANDLED.has(k) && !snap.has(k)) delete db2[k];
      }
      for (const [k, e] of snap.entries()) {
        db2[k] = JSON.parse((e as any).json);
      }
      dirtyTables.delete("kv");
      dirtyKvKeys.clear();
      restored.push("kv");
    }
  };
  if (target.full) {
    for (const table2 of lastSynced.keys()) restoreTable(table2);
    fullScanPending = false;
    return restored;
  }
  const tables = target.tables ? Array.from(target.tables) : [];
  for (const t of tables) {
    const tbl = TABLE_DEF_MAP.has(t) ? t : KEY_TO_TABLE_MAP.get(t);
    if (tbl) restoreTable(tbl);
  }
  const kvKeys = target.kvKeys ? Array.from(target.kvKeys) : [];
  if (kvKeys.length) {
    const kvSnap = lastSynced.get("kv");
    for (const k of kvKeys) {
      if (HANDLED.has(k)) continue;
      if (kvSnap && kvSnap.has(k)) db2[k] = JSON.parse(kvSnap.get(k).json);
      else delete db2[k];
      dirtyKvKeys.delete(k);
      restored.push(`kv:${k}`);
    }
  }
  return restored;
}
var ALLOWED_DICT_TABLES = new Set(DICTS.map((d) => d.table));
function markLastSyncedEntry(table: string, key: string, json: string | null) {
  let m = lastSynced.get(table);
  if (!m) {
    if (json === null) return;
    m = /* @__PURE__ */ new Map();
    lastSynced.set(table, m);
  }
  if (json === null) {
    m.delete(key);
  } else {
    m.set(key, { pos: 0, json, h: md5("0|" + json) });
  }
}
async function pgCommitDictEntries(opts: {
  dictUpserts?: Array<{ table: string; key: string; value: any }>;
  dictDeletes?: Array<{ table: string; key: string }>;
  kvUpserts?: Array<{ key: string; value: any }>;
  savedAt?: number;
}) {
  if (!pgActive || !pool) {
    if (pgRequired) throw new Error("PostgreSQL недоступен — изменение не сохранено");
    return { committed: false };
  }
  const dictUpserts = (opts.dictUpserts || []).filter((u) => ALLOWED_DICT_TABLES.has(u.table) && u.key);
  const dictDeletes = (opts.dictDeletes || []).filter((d) => ALLOWED_DICT_TABLES.has(d.table) && d.key);
  const kvUpserts = (opts.kvUpserts || []).filter((k) => k && k.key);
  const savedAt = Number(opts.savedAt) || Date.now();
  const syncedUpdates: Array<{ table: string; key: string; json: string | null }> = [];
  const c = await pool.connect();
  try {
    await c.query("BEGIN");
    for (const d of dictDeletes) {
      await c.query(`DELETE FROM ${d.table} WHERE key = $1`, [String(d.key)]);
      syncedUpdates.push({ table: d.table, key: String(d.key), json: null });
    }
    for (const u of dictUpserts) {
      const json = jstr(u.value);
      await c.query(
        `INSERT INTO ${u.table} (key, data) VALUES ($1, $2::jsonb)
         ON CONFLICT (key) DO UPDATE SET data = EXCLUDED.data`,
        [String(u.key), json]
      );
      syncedUpdates.push({ table: u.table, key: String(u.key), json });
    }
    for (const k of kvUpserts) {
      const json = jstr(k.value);
      await c.query(
        `INSERT INTO kv (key, value) VALUES ($1, $2::jsonb)
         ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`,
        [String(k.key), json]
      );
      syncedUpdates.push({ table: "kv", key: String(k.key), json });
    }
    await c.query(
      `INSERT INTO meta (key, value) VALUES ('saved_at', $1::jsonb)
       ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`,
      [String(savedAt)]
    );
    await c.query("COMMIT");
  } catch (e) {
    await c.query("ROLLBACK").catch(() => {});
    throw e;
  } finally {
    c.release();
  }
  for (const s of syncedUpdates) markLastSyncedEntry(s.table, s.key, s.json);
  if (__srvCtx.db) __srvCtx.db._savedAt = Math.max(Number(__srvCtx.db._savedAt) || 0, savedAt);
  return { committed: true, savedAt };
}
async function pgCommitLineupTx(opts: {
  lineupUpserts: Array<{ key: string; value: any; expectedUpdatedAt?: number | null }>;
  lineupDeletes?: string[];
  tacticsUpsert?: { key: string; value: any } | null;
  kvUpserts?: Array<{ key: string; value: any }>;
  savedAt?: number;
}) {
  if (!pgActive || !pool) {
    if (pgRequired) throw new Error("PostgreSQL недоступен — состав не сохранён");
    return { ok: true, committed: false };
  }
  const savedAt = Number(opts.savedAt) || Date.now();
  const syncedUpdates: Array<{ table: string; key: string; json: string | null }> = [];
  const c = await pool.connect();
  try {
    await c.query("BEGIN");
    for (const u of opts.lineupUpserts || []) {
      const key = String(u.key);
      if (u.expectedUpdatedAt !== undefined && u.expectedUpdatedAt !== null) {
        const curRes = await c.query(`SELECT data FROM lineups WHERE key = $1 FOR UPDATE`, [key]);
        const curData = curRes.rowCount ? curRes.rows[0]?.data : null;
        const curVer = Number(curData?.updatedAt ?? curData?.at ?? 0) || 0;
        const expVer = Number(u.expectedUpdatedAt) || 0;
        if (curData && curVer !== expVer) {
          await c.query("ROLLBACK").catch(() => {});
          return {
            ok: false,
            conflict: true,
            key,
            current: curData,
            currentUpdatedAt: curVer
          };
        }
      }
      const json = jstr(u.value);
      await c.query(
        `INSERT INTO lineups (key, data) VALUES ($1, $2::jsonb)
         ON CONFLICT (key) DO UPDATE SET data = EXCLUDED.data`,
        [key, json]
      );
      syncedUpdates.push({ table: "lineups", key, json });
    }
    for (const dk of opts.lineupDeletes || []) {
      const key = String(dk);
      await c.query(`DELETE FROM lineups WHERE key = $1`, [key]);
      syncedUpdates.push({ table: "lineups", key, json: null });
    }
    if (opts.tacticsUpsert && opts.tacticsUpsert.key) {
      const tk = String(opts.tacticsUpsert.key);
      const tJson = jstr(opts.tacticsUpsert.value);
      await c.query(
        `INSERT INTO tactics (key, data) VALUES ($1, $2::jsonb)
         ON CONFLICT (key) DO UPDATE SET data = EXCLUDED.data`,
        [tk, tJson]
      );
      syncedUpdates.push({ table: "tactics", key: tk, json: tJson });
    }
    for (const k of opts.kvUpserts || []) {
      if (!k || !k.key) continue;
      const kJson = jstr(k.value);
      await c.query(
        `INSERT INTO kv (key, value) VALUES ($1, $2::jsonb)
         ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`,
        [String(k.key), kJson]
      );
      syncedUpdates.push({ table: "kv", key: String(k.key), json: kJson });
    }
    await c.query(
      `INSERT INTO meta (key, value) VALUES ('saved_at', $1::jsonb)
       ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`,
      [String(savedAt)]
    );
    await c.query("COMMIT");
  } catch (e) {
    await c.query("ROLLBACK").catch(() => {});
    throw e;
  } finally {
    c.release();
  }
  for (const s of syncedUpdates) markLastSyncedEntry(s.table, s.key, s.json);
  if (__srvCtx.db) __srvCtx.db._savedAt = Math.max(Number(__srvCtx.db._savedAt) || 0, savedAt);
  return { ok: true, committed: true, savedAt };
}
async function selectAll(table2) {
  return (await q(isArrTable(table2) ? `SELECT id AS k, pos, data AS v FROM ${table2} ORDER BY pos, id` : table2 === "settings" ? `SELECT key AS k, 0 AS pos, value AS v FROM ${table2}` : table2 === "kv" ? `SELECT key AS k, 0 AS pos, value AS v FROM kv WHERE key <> 'aiHistory'` : `SELECT key AS k, 0 AS pos, data AS v FROM ${table2}`)).rows;
}
async function pgHasData() {
  const r = await q(`SELECT 1 FROM meta WHERE key = 'initialized'`);
  return r.rowCount > 0;
}
async function pgLoadState() {
  const db2 = {};
  for (const a of ARRAYS) db2[a.key] = (await selectAll(a.table)).map((r) => r.v);
  for (const d of DICTS) {
    const o = {};
    for (const r of await selectAll(d.table)) o[r.k] = r.v;
    db2[d.key] = o;
  }
  db2.settings = {};
  for (const r of await selectAll("settings")) db2.settings[r.k] = r.v;
  for (const r of await selectAll("kv")) db2[r.k] = r.v;
  const m = await q(`SELECT value FROM meta WHERE key = 'saved_at'`);
  db2._savedAt = m.rowCount ? Number(m.rows[0].value) || 0 : 0;
  lastSynced.clear();
  dirtyTables.clear();
  dirtyKvKeys.clear();
  fullScanPending = false;
  for (const [t, rows] of rowsOf(db2)) lastSynced.set(t, rows);
  return db2;
}
async function pgLoadMatches() {
  const out = /* @__PURE__ */ new Map();
  const r = await q(`SELECT id, data FROM matches`);
  for (const row of r.rows) out.set(row.id, row.data);
  return out;
}
async function pgLoadMatchesByIds(ids: string[]) {
  const out = /* @__PURE__ */ new Map();
  const uniq = [...new Set((ids || []).filter(Boolean))];
  if (!uniq.length) return out;
  const r = await q(`SELECT id, data FROM matches WHERE id = ANY($1::text[])`, [uniq]);
  for (const row of r.rows) out.set(row.id, row.data);
  return out;
}
async function pgMigrateLegacyAiHistory(maxKeep = 50) {
  if (!pgActive) return;
  try {
    const legacy = await q(`SELECT value FROM kv WHERE key = 'aiHistory'`);
    if (!legacy.rowCount) return;
    const existing = await q(`SELECT 1 FROM ai_history LIMIT 1`);
    if (!existing.rowCount && Array.isArray(legacy.rows[0]?.value)) {
      const items = legacy.rows[0].value.slice(0, maxKeep);
      for (const it of items) {
        if (!it || !it.id) continue;
        await q(
          `INSERT INTO ai_history (id, ts, data) VALUES ($1, $2, $3::jsonb) ON CONFLICT (id) DO NOTHING`,
          [String(it.id), Number(it.ts) || Date.now(), jstr(it)]
        );
      }
    }
    await q(`DELETE FROM kv WHERE key = 'aiHistory'`);
  } catch (e: any) {
    console.error("PostgreSQL: перенос aiHistory:", e?.message || e);
  }
}
async function pgLoadAiHistory(limit = 50) {
  if (!pgActive) return [];
  const r = await q(`SELECT data FROM ai_history ORDER BY ts DESC LIMIT $1`, [Math.max(1, Math.min(100, limit))]);
  return r.rows.map((row: any) => row.data);
}
function pgSaveAiHistoryItem(item: any, maxKeep = 50) {
  if (!pgActive || !item?.id) return;
  const ts = Number(item.ts) || Date.now();
  q(
    `INSERT INTO ai_history (id, ts, data) VALUES ($1, $2, $3::jsonb) ON CONFLICT (id) DO UPDATE SET ts = EXCLUDED.ts, data = EXCLUDED.data`,
    [String(item.id), ts, jstr(item)]
  )
    .then(() => q(`DELETE FROM ai_history WHERE id NOT IN (SELECT id FROM ai_history ORDER BY ts DESC LIMIT $1)`, [maxKeep]))
    .catch((e: any) => console.error("PostgreSQL: запись ai_history:", e?.message || e));
}
async function pgClearAiHistory() {
  if (!pgActive) return;
  try {
    await q(`DELETE FROM ai_history`);
    await q(`DELETE FROM kv WHERE key = 'aiHistory'`);
  } catch (e: any) {
    console.error("PostgreSQL: очистка ai_history:", e?.message || e);
  }
}
async function pgLoadSessions() {
  const out = {};
  const r = await q(`SELECT token, data FROM sessions`);
  for (const row of r.rows) out[row.token] = row.data;
  return out;
}
var STATE_DELAY_MS = 1500;
async function runState(opts?: { forceFull?: boolean }) {
  if (!__srvCtx.getDb) return;
  __srvCtx.stateDirty = false;
  const doFull = !!opts?.forceFull || fullScanPending || lastSynced.size === 0;
  const snapTables = new Set(dirtyTables);
  const snapKvKeys = new Set(dirtyKvKeys);
  if (!doFull && snapTables.size === 0 && snapKvKeys.size === 0) return;

  const exec = async () => {
    try {
      const r = doFull
        ? await syncState(__srvCtx.getDb(), false)
        : await syncState(__srvCtx.getDb(), false, { tables: snapTables, kvKeys: snapKvKeys });
      if (r.upserts || r.deletes) {
      }
    } catch (e: any) {
      console.error("PostgreSQL: запись базы не удалась, повторю:", e?.message || e);
      __srvCtx.stabilityCtrl?.recordDatabaseError("PostgreSQL syncState", e);
      if (doFull) {
        fullScanPending = true;
      } else {
        for (const t of snapTables) dirtyTables.add(t);
        for (const k of snapKvKeys) dirtyKvKeys.add(k);
      }
      __srvCtx.stateDirty = true;
    }
    if (__srvCtx.stateDirty) {
      __srvCtx.stateDirty = false;
      schedule(5e3);
    }
  };

  if (doFull) {
    fullScanPending = false;
    dirtyTables.clear();
    dirtyKvKeys.clear();
    await runWithFullBarrier(exec);
  } else {
    for (const t of snapTables) dirtyTables.delete(t);
    for (const k of snapKvKeys) dirtyKvKeys.delete(k);
    const lockKeys: string[] = [];
    for (const t of snapTables) lockKeys.push(`tbl:${t}`);
    for (const k of snapKvKeys) lockKeys.push(`kv:${k}`);
    await runWithLocks(lockKeys, exec);
  }
}
function enqueueRunState(): Promise<void> {
  const next = runState();
  const tracked = next.catch(() => {});
  __srvCtx.stateRunning = tracked.finally(() => {
    if (__srvCtx.stateRunning === tracked) __srvCtx.stateRunning = null;
  });
  return __srvCtx.stateRunning;
}
function schedule(ms) {
  if (__srvCtx.stateTimer) return;
  __srvCtx.stateTimer = setTimeout(() => {
    __srvCtx.stateTimer = null;
    void enqueueRunState();
  }, ms);
}
function pgQueueState(get, immediate = false, dirtyKeys?: string | string[] | Set<string>) {
  if (!pgActive) {
    if (httpSaveCtx.getStore() && pgRequired) markDirty(dirtyKeys);
    return;
  }
  __srvCtx.getDb = get;
  markDirty(dirtyKeys);
  if (immediate) {
    if (__srvCtx.stateTimer) {
      clearTimeout(__srvCtx.stateTimer);
      __srvCtx.stateTimer = null;
    }
    return enqueueRunState();
  }
  schedule(STATE_DELAY_MS);
}

function runWithLocks(lockKeys: string[], fn: () => Promise<any>): Promise<any> {
  const sorted = Array.from(new Set(lockKeys)).sort();
  const waitList: Promise<any>[] = [];
  if (fullScanBarrier) waitList.push(fullScanBarrier);
  for (const k of sorted) {
    const prev = tableWriteChains.get(k);
    if (prev) waitList.push(prev);
  }
  const run = (waitList.length ? Promise.allSettled(waitList) : Promise.resolve()).then(fn);
  const tracked = run.catch(() => {});
  for (const k of sorted) {
    tableWriteChains.set(k, tracked);
    tracked.finally(() => {
      if (tableWriteChains.get(k) === tracked) tableWriteChains.delete(k);
    });
  }
  return run;
}

function runWithFullBarrier(fn: () => Promise<any>): Promise<any> {
  const waitList: Promise<any>[] = Array.from(tableWriteChains.values());
  if (fullScanBarrier) waitList.push(fullScanBarrier);
  const run = (waitList.length ? Promise.allSettled(waitList) : Promise.resolve()).then(fn);
  const tracked = run.catch(() => {});
  fullScanBarrier = tracked;
  tracked.finally(() => {
    if (fullScanBarrier === tracked) fullScanBarrier = null;
  });
  return run;
}

async function pgFlushTargets(db2: any, target: { tables?: Set<string>; kvKeys?: Set<string>; full?: boolean }) {
  if (!pgActive) {
    if (pgRequired) throw new Error("PostgreSQL недоступен — изменение не сохранено");
    return { upserts: 0, deletes: 0 };
  }
  const doFull = !!target.full || lastSynced.size === 0;
  const snapTables = new Set(target.tables || []);
  const snapKvKeys = new Set(target.kvKeys || []);
  if (!doFull && !snapTables.size && !snapKvKeys.size) return { upserts: 0, deletes: 0 };

  if (doFull) {
    return runWithFullBarrier(async () => {
      fullScanPending = false;
      dirtyTables.clear();
      dirtyKvKeys.clear();
      try {
        return await syncState(db2, false);
      } catch (e) {
        fullScanPending = true;
        throw e;
      }
    });
  }

  const lockKeys: string[] = [];
  for (const t of snapTables) lockKeys.push(`tbl:${t}`);
  for (const k of snapKvKeys) lockKeys.push(`kv:${k}`);
  return runWithLocks(lockKeys, async () => {
    for (const t of snapTables) dirtyTables.delete(t);
    for (const k of snapKvKeys) dirtyKvKeys.delete(k);
    try {
      return await syncState(db2, false, { tables: snapTables, kvKeys: snapKvKeys });
    } catch (e) {
      for (const t of snapTables) dirtyTables.add(t);
      for (const k of snapKvKeys) dirtyKvKeys.add(k);
      throw e;
    }
  });
}

var DURABLE_SKIP_RE = /^\/api\/(?:login|logout|presence|live(?:\/|$)|analytics\/ping|ads\/track|metrics|health|state)/i;
function durableHttpSaveMiddleware(req: any, res: any, next: any) {
  const m = String(req.method || "").toUpperCase();
  if ((m !== "POST" && m !== "PUT" && m !== "PATCH" && m !== "DELETE") || !String(req.path || "").startsWith("/api/") || DURABLE_SKIP_RE.test(String(req.path || ""))) {
    return next();
  }
  const store = { tables: new Set<string>(), kvKeys: new Set<string>(), full: false, touched: false };
  const origJson = res.json.bind(res);
  let flushed = false;
  res.json = (body: any) => {
    if (flushed || res.headersSent || res.statusCode >= 400 || !store.touched) {
      return origJson(body);
    }
    if (!pgActive && !pgRequired) {
      return origJson(body);
    }
    flushed = true;
    const targetDb = __srvCtx.getDb ? __srvCtx.getDb() : __srvCtx.db;
    pgFlushTargets(targetDb, store)
      .then(() => {
        if (!res.headersSent) origJson(body);
      })
      .catch((e: any) => {
        console.error("PostgreSQL: ошибка сохранения HTTP-запроса", req.method, req.path, e?.message || e);
        __srvCtx.stabilityCtrl?.recordDatabaseError(`HTTP ${req.method} ${req.path}`, e);
        try {
          rollbackTargetsFromLastSynced(targetDb, store);
        } catch (rbErr: any) {
          console.error("PostgreSQL: ошибка отката памяти после сбоя:", rbErr?.message || rbErr);
        }
        if (!res.headersSent) {
          res.status(503);
          origJson({ ok: 0, error: "Не удалось сохранить изменения в PostgreSQL — изменения отменены, повторите попытку позже." });
        }
      });
    return res;
  };
  return httpSaveCtx.run(store, () => next());
}
function hasPopulatedSecretsObj(sec: any): boolean {
  if (!sec || typeof sec !== "object") return false;
  if (extractDbUrlFromSecObj(sec)) return true;
  if (__srvCtx.secList(sec.geminiKeys, sec.geminiKey, sec.mistralKeys, sec.mistralKey, sec.openrouterKeys, sec.openrouterKey).length > 0) return true;
  if (String(sec.tgToken || "").trim() || String(sec.tgChat || "").trim()) return true;
  if (sec.tgChannels && typeof sec.tgChannels === "object" && !Array.isArray(sec.tgChannels)) {
    for (const v of Object.values(sec.tgChannels)) {
      if (String(v || "").trim()) return true;
    }
  }
  if (String(sec.workerUrl || "").trim() || String(sec.workerSecret || "").trim()) return true;
  if (String(sec.adminCode || "").trim()) return true;
  if (__srvCtx.extractFlyeroKeyFromObj(sec)) return true;
  if (__srvCtx.extractMgramKeyFromObj(sec)) return true;
  if (__srvCtx.extractLinkniSellCodeFromObj(sec)) return true;
  return false;
}
function resolveSecretsFilePath() {
  let firstExistingJson = "";
  let firstExisting = "";
  for (const f of getSecretsCandidatePaths()) {
    try {
      if (!isRegularFile(f)) continue;
      if (!firstExisting) firstExisting = f;
      const raw = __srvCtx.fs3.readFileSync(f, "utf8").replace(/^\uFEFF/, "").trim();
      if (!raw || raw.startsWith("{")) {
        if (!firstExistingJson) firstExistingJson = f;
      }
      const parsed = JSON.parse(raw);
      if (hasPopulatedSecretsObj(parsed)) return f;
    } catch {
      if (!firstExisting) firstExisting = f;
    }
  }
  return firstExistingJson || firstExisting || __srvCtx.path3.resolve("secrets.json");
}
function resolveWritableSecretsFilePath() {
  for (const f of getSecretsCandidatePaths()) {
    if (f.startsWith("/etc/secrets/") || f.startsWith("/run/secrets/")) continue;
    try {
      if (!isRegularFile(f)) continue;
      const raw = __srvCtx.fs3.readFileSync(f, "utf8").replace(/^\uFEFF/, "").trim();
      if (!raw || raw.startsWith("{")) {
        if (raw) JSON.parse(raw);
        return f;
      }
    } catch {}
  }
  return __srvCtx.path3.resolve("secrets.json");
}
const SECRETS_FILE = resolveSecretsFilePath();
var lastSecretsStamp = "";
var lastSecretsParseError = "";
function readSecretsFromEnvJson(): any | null {
  const rawEnv = String(process.env.SECRETS_JSON || "").trim();
  if (!rawEnv) return null;
  try {
    const parsed = JSON.parse(rawEnv.replace(/^\uFEFF/, ""));
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) return parsed;
  } catch (e: any) {
    lastSecretsParseError = "SECRETS_JSON: " + String(e?.message || e).slice(0, 140);
  }
  return null;
}
function readSecretsFile() {
  const target = resolveSecretsFilePath();
  try {
    if (isRegularFile(target)) {
      const st = __srvCtx.fs3.statSync(target);
      const stamp = `${st.mtimeMs}:${st.size}`;
      if (stamp !== __srvCtx._secCache.stamp || target !== __srvCtx._secCache.path) {
        const raw = __srvCtx.fs3.readFileSync(target, "utf8").replace(/^\uFEFF/, "").trim();
        let parsed: any = {};
        if (!raw) {
          parsed = {};
        } else if (raw.startsWith("{")) {
          parsed = JSON.parse(raw);
          if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
            throw new Error("Файл секретов должен содержать JSON-объект");
          }
        } else {
          for (const line of raw.split(/\r?\n/)) {
            const cleanLine = line.trim().replace(/^export\s+/i, "");
            if (!cleanLine || cleanLine.startsWith("#")) continue;
            const m = cleanLine.match(/^([A-Za-z0-9_.-]+)\s*[:=]\s*(.+)$/);
            if (!m) continue;
            const k = m[1].trim();
            const v = cleanSecretKeyValue(m[2]);
            if (k && v) parsed[k] = v;
          }
        }
        lastSecretsParseError = "";
        __srvCtx._secCache = { path: target, stamp, data: parsed };
      }
      if (hasPopulatedSecretsObj(__srvCtx._secCache.data)) return __srvCtx._secCache.data;
      const envSec = readSecretsFromEnvJson();
      if (envSec) return { ...__srvCtx._secCache.data, ...envSec };
      return __srvCtx._secCache.data;
    }
    lastSecretsParseError = "";
  } catch (e: any) {
    lastSecretsParseError = String(e?.message || e).slice(0, 180);
    console.warn("[Secrets] Ошибка чтения файла секретов:", lastSecretsParseError);
  }
  const envSec = readSecretsFromEnvJson();
  if (envSec) return envSec;
  return {};
}
function getSecretsStatus() {
  const target = resolveSecretsFilePath();
  const fileExists = isRegularFile(target);
  const envSec = readSecretsFromEnvJson();
  const sec = readSecretsFile();
  const exists = fileExists || !!envSec;
  const populated = exists && !lastSecretsParseError && hasPopulatedSecretsObj(sec);
  const baseName = __srvCtx.path3.basename(target);
  let location = baseName || "secrets.json";
  if (!fileExists && envSec) location = "env:SECRETS_JSON";
  else if (target.startsWith("/etc/secrets/")) location = `/etc/secrets/${baseName}`;
  else if (target.startsWith("/run/secrets/")) location = `/run/secrets/${baseName}`;
  else if (target.includes(`${__srvCtx.path3.sep}secret${__srvCtx.path3.sep}`)) location = `secret/${baseName}`;
  else if (target.includes(`${__srvCtx.path3.sep}secrets${__srvCtx.path3.sep}`)) location = `secrets/${baseName}`;
  else if (target.includes(`${__srvCtx.path3.sep}data${__srvCtx.path3.sep}`)) location = `data/${baseName}`;
  return {
    exists,
    empty: exists && !lastSecretsParseError && !populated,
    parseError: lastSecretsParseError,
    location
  };
}
function saveSecretsFile(updates) {
  const target = resolveWritableSecretsFilePath();
  try {
    const dir = __srvCtx.path3.dirname(target);
    if (dir && !__srvCtx.fs3.existsSync(dir)) __srvCtx.fs3.mkdirSync(dir, { recursive: true });
    const cur = readSecretsFile();
    const merged: Record<string, any> = { ...cur, ...updates };
    if (Object.prototype.hasOwnProperty.call(updates || {}, "databaseUrl")) {
      merged.databaseUrl = normalizeDbUrlValue(updates.databaseUrl);
      for (const k of DB_URL_ALIAS_KEYS) {
        if (k !== "databaseUrl") delete merged[k];
      }
      delete merged.PG_HARDCODED;
      delete merged.pg;
    }
    delete merged.groqKeys;
    delete merged.groqKey;
    delete merged.groqModel;
    __srvCtx.fs3.writeFileSync(target, JSON.stringify(merged, null, 2), "utf8");
    try {
      const st = __srvCtx.fs3.statSync(target);
      lastSecretsStamp = `${st.mtimeMs}:${st.size}`;
      lastSecretsParseError = "";
      __srvCtx._secCache = { path: target, stamp: lastSecretsStamp, data: merged };
    } catch {}
    return true;
  } catch (e) {
    console.error("[Secrets] Ошибка записи в secrets.json:", e.message);
    return false;
  }
}
function syncSecretsFromDisk(force = false) {
  try {
    const target = resolveSecretsFilePath();
    if (!isRegularFile(target)) return false;
    const st = __srvCtx.fs3.statSync(target);
    const stamp = `${st.mtimeMs}:${st.size}`;
    if (!force && stamp === lastSecretsStamp) return false;
    lastSecretsStamp = stamp;
    const sec = readSecretsFile();
    if (typeof __srvCtx.resetAllAiFailoverState === "function") __srvCtx.resetAllAiFailoverState();
    else if (typeof __srvCtx.keyCooldown !== "undefined" && __srvCtx.keyCooldown) __srvCtx.keyCooldown.clear();
    if (!__srvCtx.db || !__srvCtx.db.settings) return true;
    let changed = false;
    if (!__srvCtx.db.settings.keys) __srvCtx.db.settings.keys = {};
    if (!__srvCtx.db.settings.models) __srvCtx.db.settings.models = {};
    if (__srvCtx.db.settings.keys && Object.keys(__srvCtx.db.settings.keys).length) { delete __srvCtx.db.settings.keys; changed = true; }
    if (__srvCtx.db.settings.models && Object.keys(__srvCtx.db.settings.models).length) { delete __srvCtx.db.settings.models; changed = true; }
    if (__srvCtx.db.settings.tgToken) { delete __srvCtx.db.settings.tgToken; changed = true; }
    if (__srvCtx.db.settings.tgChat) { delete __srvCtx.db.settings.tgChat; changed = true; }
    if (typeof sec.adminCode === "string" && sec.adminCode.trim() && !process.env.ADMIN_CODE) {
      const ac = sec.adminCode.trim();
      if (__srvCtx.db.settings.adminCode !== ac) {
        __srvCtx.db.settings.adminCode = ac;
        changed = true;
      }
      if (typeof __srvCtx.codeReg !== "undefined" && __srvCtx.codeReg && __srvCtx.codeReg.admin !== ac) {
        __srvCtx.codeReg.admin = ac;
        __srvCtx.saveCodeRegistry();
      }
    }
    if (changed) __srvCtx.save("settings");
    return true;
  } catch (e) {
    console.warn("[Secrets] Ошибка синхронизации secrets.json:", e?.message || e);
    return false;
  }
}
function cleanSecretKeyValue(raw: any): string {
  let s = String(raw || "").replace(/^\uFEFF/, "").trim();
  if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) {
    s = s.slice(1, -1).trim();
  }
  if (!s || s.includes("\u2022") || /^(MY_|YOUR_|PLACEHOLDER|EXAMPLE)/i.test(s)) return "";
  return s;
}
function maskSecretKey(rawKey: string): string {
  const s = String(rawKey || "").trim();
  if (!s) return "";
  if (s.length <= 8) return "\u2022\u2022\u2022\u2022";
  return `${s.slice(0, 3)}\u2022\u2022\u2022\u2022${s.slice(-4)}`;
}
function emptyDb() {
  return {
    _wipedEmpty: true,
    settings: {
      season: "2026/27",
      secPerMin: 4,
      breakSec: 20,
      chunks: 2,
      auto: true,
      aiLeadSec: 240,
      maxAiCalls: 12,
      techDefeat: true,
      techDefeatComps: [],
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
      adminCode: process.env.ADMIN_CODE || __srvCtx.HARDCODED.adminCode || __srvCtx.mkCode(),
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
    comps: [],
    teams: [],
    players: [],
    squads: {},
    lineups: {},
    tactics: {},
    tacticsHistory: {},
    fixtures: [],
    derbies: [],
    transfers: [],
    transferRequests: [],
    sessions: {},
    llmlog: [],
    aiHistory: [],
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
    coachPressures: {},
    coachDirectorRelations: {},
    clubConflicts: [],
    clubScandals: [],
    coachResignations: [],
    clubActivity: {},
    stadiumMatchPlans: {},
    clubFanRatings: {},
    clubSeasonTickets: {},
    communityActivities: [],
    communityPromises: [],
    communityPendingVisits: [],
    telegramAdminMessages: [],
    preMatchTgAlerts: {},
    stadiums: [],
    staff: [],
    staffOffers: [],
    coachRequests: [],
    squadEditRequests: [],
    staffRoles: [],
    coaches: {},
    referees: [],
    assistants: [],
    internationalBreaks: [],
    cityClimates: {},
    dailyWeather: {},
    foreignOffers: [],
    foreignScoutDecisions: [],
    scoutWatchlist: [],
    tournaments: [],
    trainingCamps: [],
    friendlyRequests: []
  };
}
function load() {
  try {
    if (__srvCtx.PG_STATE) {
      __srvCtx.db = __srvCtx.PG_STATE;
      __srvCtx.PG_STATE = null;
    } else if (pgActive) __srvCtx.db = __srvCtx.seed();
    else if (!__srvCtx.fs3.existsSync(__srvCtx.DB_FILE)) {
      __srvCtx.db = __srvCtx.seed();
    } else {
      __srvCtx.db = JSON.parse(__srvCtx.fs3.readFileSync(__srvCtx.DB_FILE, "utf8"));
    }
  } catch {
    __srvCtx.db = __srvCtx.seed();
  }
  if (__srvCtx.db?._wipedEmpty) return;
  const def = __srvCtx.seed();
  for (const k of Object.keys(def.settings)) {
    if (__srvCtx.db.settings[k] === void 0) __srvCtx.db.settings[k] = def.settings[k];
  }
  if (!Array.isArray(__srvCtx.db.settings.techDefeatComps)) {
    __srvCtx.db.settings.techDefeatComps = def.settings.techDefeatComps.slice();
  } else if (__srvCtx.db.settings.techDefeatComps.includes("cup")) {
    const expanded = [];
    for (const cid of __srvCtx.db.settings.techDefeatComps) {
      if (cid === "cup") expanded.push("cup_rpl", "cup_regions");
      else expanded.push(cid);
    }
    __srvCtx.db.settings.techDefeatComps = [...new Set(expanded)];
  }
  if (__srvCtx.db.settings.squadMax === 25) __srvCtx.db.settings.squadMax = 28;
  if (!__srvCtx.db.settings.transferWindow || typeof __srvCtx.db.settings.transferWindow !== "object") {
    __srvCtx.db.settings.transferWindow = { isOpen: true, closedAtRound: null, closedAtSeason: null, graceRounds: 2, windowSeq: 1, windowId: `${__srvCtx.S()}_w1` };
  }
  if (!__srvCtx.db.settings.transferWindow.graceRounds) __srvCtx.db.settings.transferWindow.graceRounds = 2;
  if (!__srvCtx.db.settings.transferWindow.windowSeq) __srvCtx.db.settings.transferWindow.windowSeq = 1;
  if (!__srvCtx.db.settings.transferWindow.windowId) __srvCtx.db.settings.transferWindow.windowId = `${__srvCtx.S()}_w${__srvCtx.db.settings.transferWindow.windowSeq}`;
  if (!__srvCtx.db.settings.squadSubmissions || typeof __srvCtx.db.settings.squadSubmissions !== "object") {
    __srvCtx.db.settings.squadSubmissions = {};
  }
  if (!__srvCtx.db.settings.ownerSplitTechMigrated) {
    __srvCtx.db.settings.techDefeat = true;
    __srvCtx.db.settings.ownerSplitTechMigrated = true;
  }
  if (!__srvCtx.db.settings.aiLead240Migrated) {
    if (__srvCtx.db.settings.aiLeadSec === void 0 || __srvCtx.db.settings.aiLeadSec === 60 || __srvCtx.db.settings.aiLeadSec === 90) {
      __srvCtx.db.settings.aiLeadSec = 240;
    }
    if (!__srvCtx.db.settings.maxAiCalls || Number(__srvCtx.db.settings.maxAiCalls) < 12) {
      __srvCtx.db.settings.maxAiCalls = 12;
    }
    __srvCtx.db.settings.aiLead240Migrated = true;
  }
  __srvCtx.db.settings.chunks = 2;
  for (const k of ["comps", "teams", "stadiums", "players", "fixtures", "derbies", "transfers", "llmlog", "tournaments", "transferRequests", "budgetHistory", "clubNotifications", "clubWatchlist", "clubCoachWatchlist", "staffOffers", "coachRequests", "squadEditRequests", "staffRoles"]) {
    if (!Array.isArray(__srvCtx.db[k])) __srvCtx.db[k] = [];
  }
  for (const defComp of __srvCtx.COMPS) {
    if (!__srvCtx.db.comps.some((c: any) => c && c.id === defComp.id)) {
      __srvCtx.db.comps.push({ ...defComp });
    }
  }
  if (!__srvCtx.db.awayLogistics || typeof __srvCtx.db.awayLogistics !== "object" || Array.isArray(__srvCtx.db.awayLogistics)) {
    __srvCtx.db.awayLogistics = {};
  }
  if (!__srvCtx.db.matchBonuses || typeof __srvCtx.db.matchBonuses !== "object" || Array.isArray(__srvCtx.db.matchBonuses)) {
    __srvCtx.db.matchBonuses = {};
  }
  if (!Array.isArray(__srvCtx.db.clubFines)) __srvCtx.db.clubFines = [];
  if (!Array.isArray(__srvCtx.db.clubFairPlayAdjustments)) __srvCtx.db.clubFairPlayAdjustments = [];
  if (!__srvCtx.db.clubFinesProcessed || typeof __srvCtx.db.clubFinesProcessed !== "object" || Array.isArray(__srvCtx.db.clubFinesProcessed)) {
    __srvCtx.db.clubFinesProcessed = {};
  }
  if (!__srvCtx.db.preMatchTgAlerts || typeof __srvCtx.db.preMatchTgAlerts !== "object" || Array.isArray(__srvCtx.db.preMatchTgAlerts)) {
    __srvCtx.db.preMatchTgAlerts = {};
  }
  __srvCtx.ensureMoraleStores(__srvCtx.db);
  __srvCtx.ensureRelationshipsStores(__srvCtx.db);
  __srvCtx.ensureDramaStores(__srvCtx.db);
  __srvCtx.ensureStadiumActivitiesDb(__srvCtx.db);
  __srvCtx.ensureCampsDb(__srvCtx.db);
  __srvCtx.sanitizeNoOvrRatingData(__srvCtx.db);
  delete __srvCtx.db.insiderPosts;
  delete __srvCtx.db.eskCases;
  if (Array.isArray(__srvCtx.db.aiHistory) && __srvCtx.db.aiHistory.length > 50) {
    __srvCtx.db.aiHistory.length = 50;
  }
  if (!__srvCtx.db.referees || __srvCtx.db.referees.length < 26) __srvCtx.db.referees = JSON.parse(JSON.stringify(__srvCtx.DEFAULT_REFEREES));
  if (!__srvCtx.db.assistants || !__srvCtx.db.assistants.length) {
    __srvCtx.db.assistants = __srvCtx.DEFAULT_ASSISTANT_DETAILS.map((a, i) => ({
      id: "asst_" + (i + 1),
      name: a.name,
      city: a.city || "",
      leagues: [...a.leagues],
      rating: 0,
      matches: 0,
      bio: neutralOfficialBio(a, "assistant")
    }));
  }
  const yCur = parseInt(String(__srvCtx.db.settings?.season || __srvCtx.S()).slice(0, 4), 10) || 2026;
  const currentSeasonBreaks = __srvCtx.getSeasonBreaks(yCur);
  const hasLegacyBreaks = (__srvCtx.db.internationalBreaks || []).some((b) => b.id === "ib_sep" || b.id === "ib_oct" || b.id && String(b.id).includes("_2025"));
  if (!__srvCtx.db.internationalBreaks || !__srvCtx.db.internationalBreaks.length || hasLegacyBreaks) {
    __srvCtx.db.internationalBreaks = JSON.parse(JSON.stringify(currentSeasonBreaks));
  } else {
    for (const def2 of currentSeasonBreaks) {
      if (!__srvCtx.db.internationalBreaks.some((b) => b.id === def2.id)) {
        __srvCtx.db.internationalBreaks.push(JSON.parse(JSON.stringify(def2)));
      }
    }
  }
  for (const k of ["squads", "lineups", "tactics", "tacticsHistory", "sessions"]) {
    if (!__srvCtx.db[k]) __srvCtx.db[k] = {};
  }
  if (!__srvCtx.db.cityClimates || !Object.keys(__srvCtx.db.cityClimates).length) {
    __srvCtx.db.cityClimates = { ...__srvCtx.CLIMATE_DATA };
  } else {
    for (const [k, v] of Object.entries(__srvCtx.db.cityClimates)) {
      const norm = __srvCtx.normalizeCityClimate(v, k);
      if (norm) __srvCtx.db.cityClimates[k] = norm;
    }
  }
  const climateNeedsSync = !__srvCtx.db.settings?.campTournamentClimateV2 || Object.keys(__srvCtx.CLIMATE_DATA).some((cName) => !__srvCtx.db.cityClimates[cName]);
  if (climateNeedsSync) {
    for (const [cName, cVal] of Object.entries(__srvCtx.CLIMATE_DATA)) {
      const prev = __srvCtx.db.cityClimates[cName];
      const prevIsPlaceholder = !prev || (Number(prev.lat) === 55 && Number(prev.lon) === 45) || (Number(prev.lat) === 55.75 && Number(prev.lon) === 37.62 && cName !== "\u041C\u043E\u0441\u043A\u0432\u0430");
      if (!__srvCtx.db.settings?.campTournamentClimateV2 || prevIsPlaceholder || !prev) {
        __srvCtx.db.cityClimates[cName] = cVal;
      }
    }
  }
  if (!__srvCtx.db.dailyWeather) __srvCtx.db.dailyWeather = {};
  for (const [k, v] of Object.entries(__srvCtx.db.dailyWeather)) {
    if (!__srvCtx.isValidRichWeather(v) || (v as any)?.isStatistical) delete __srvCtx.db.dailyWeather[k];
  }
  for (const t of __srvCtx.db.teams || []) {
    const geo = __srvCtx.ALL_TEAMS_GEO[t.name];
    if (geo) {
      if (!t.city) t.city = geo.city;
      if (!t.stadium) t.stadium = geo.stadium;
      if (t.lat == null) t.lat = geo.lat;
      if (t.lon == null) t.lon = geo.lon;
    } else if (!t.city) {
      t.city = "\u041C\u043E\u0441\u043A\u0432\u0430";
      t.lat = 55.75;
      t.lon = 37.62;
    }
    if (t.city && !__srvCtx.db.cityClimates[t.city]) {
      __srvCtx.db.cityClimates[t.city] = __srvCtx.getOrCreateCityClimate(t.city);
    }
  }
  for (const trn of __srvCtx.db.tournaments || []) {
    if (trn?.city && !__srvCtx.db.cityClimates[trn.city]) {
      __srvCtx.db.cityClimates[trn.city] = __srvCtx.getOrCreateCityClimate(trn.city);
    }
  }
  if (!__srvCtx.db.foreignOffers) __srvCtx.db.foreignOffers = [];
  for (const f of __srvCtx.db.fixtures || []) {
    if (f.weatherDetails?.isStatistical || f.weatherDetails?.source === "climate") {
      f.weather = "";
      f.weatherShort = "";
      f.weatherDetails = null;
    }
  }
  if (__srvCtx.db.settings) {
    __srvCtx.db.settings.campTournamentClimateV2 = true;
    __srvCtx.db.settings.campTournamentClimateDoneRepairV1 = true;
  }
  if (!__srvCtx.db.settings.fnlRefPoolSeparated) {
    const defaultRefIds = new Set(__srvCtx.DEFAULT_REFEREES.map((x) => x.id));
    for (const r of __srvCtx.db.referees || []) {
      if (defaultRefIds.has(r.id) && Array.isArray(r.leagues)) {
        r.leagues = r.leagues.filter((l) => l !== "fnl");
        if (!r.leagues.length) r.leagues = ["rpl", "cup", "friendly"];
      }
    }
    for (const f of __srvCtx.db.fixtures || []) {
      if (f.comp === "fnl" && f.status !== "done" && f.status !== "live" && !f.manualReferees) {
        delete f.refereeId;
        delete f.refereeName;
        delete f.assistants;
        delete f.reserveReferee;
        delete f.varReferee;
        delete f.avarReferee;
      }
    }
    __srvCtx.db.settings.fnlRefPoolSeparated = true;
  }
  if (!__srvCtx.db.settings.fnlRefRosterAdded2026) {
    const normPersonName = (s) => String(s || "").trim().toLowerCase().replace(/ё/g, "е");
    if (!Array.isArray(__srvCtx.db.referees)) __srvCtx.db.referees = [];
    if (!Array.isArray(__srvCtx.db.assistants)) __srvCtx.db.assistants = [];
    const sharedUpdateIds = new Set(["ref_matveev", "ref_opeykina", "ref_naboka", "ref_novikov"]);
    for (const defRef of __srvCtx.DEFAULT_REFEREES) {
      const existing = __srvCtx.db.referees.find((r) => r.id === defRef.id || normPersonName(r.name) === normPersonName(defRef.name));
      if (existing) {
        const curLeagues = Array.isArray(existing.leagues) ? existing.leagues.map((l) => String(l || "").toLowerCase()) : [];
        for (const lg of defRef.leagues || []) {
          if (!curLeagues.includes(lg)) curLeagues.push(lg);
        }
        existing.leagues = curLeagues;
        if (sharedUpdateIds.has(defRef.id) || !existing.city || existing.city === "новичок") {
          if (defRef.city) existing.city = defRef.city;
        }
      } else {
        __srvCtx.db.referees.push(JSON.parse(JSON.stringify(defRef)));
      }
    }
    let nextAsstNum = __srvCtx.db.assistants.length + 1;
    for (const defAsst of __srvCtx.DEFAULT_ASSISTANT_DETAILS) {
      const existingA = __srvCtx.db.assistants.find((a) => normPersonName(a.name) === normPersonName(defAsst.name));
      if (existingA) {
        if (defAsst.city) existingA.city = defAsst.city;
        const curLeagues = Array.isArray(existingA.leagues) ? existingA.leagues.map((l) => String(l || "").toLowerCase()) : [];
        for (const lg of defAsst.leagues || []) {
          if (!curLeagues.includes(lg)) curLeagues.push(lg);
        }
        existingA.leagues = curLeagues;
      } else {
        __srvCtx.db.assistants.push({
          id: "asst_" + nextAsstNum++,
          name: defAsst.name,
          city: defAsst.city || "",
          leagues: [...defAsst.leagues],
          rating: 0,
          matches: 0,
          bio: neutralOfficialBio(defAsst, "assistant")
        });
      }
    }
    for (const a of __srvCtx.db.assistants) {
      if (!Array.isArray(a.leagues) || !a.leagues.length) {
        a.leagues = ["rpl", "cup", "friendly"];
      }
    }
    __srvCtx.db.settings.fnlRefRosterAdded2026 = true;
  }
  const refByIdStartup = new Map((__srvCtx.db.referees || []).map((r) => [r.id, r]));
  const refByNameStartup = new Map((__srvCtx.db.referees || []).map((r) => [r.name, r]));
  for (const f of __srvCtx.db.fixtures) {
    if (!__srvCtx.isRefereeManagedComp(f) && !f.manualReferees) {
      delete f.refereeId;
      delete f.refereeName;
      delete f.assistants;
      delete f.reserveReferee;
      delete f.varReferee;
      delete f.avarReferee;
    } else if (f.status !== "done" && f.status !== "live" && !f.manualReferees) {
      if (!__srvCtx.fixtureSupportsVar(f)) {
        delete f.varReferee;
        delete f.avarReferee;
      }
      if (f.refereeId || f.refereeName) {
        const assignedRef = (f.refereeId ? refByIdStartup.get(f.refereeId) : null) || (f.refereeName ? refByNameStartup.get(f.refereeName) : null);
        if (!assignedRef || !__srvCtx.isRefereeEligibleForFixture(assignedRef, f)) {
          delete f.refereeId;
          delete f.refereeName;
          delete f.assistants;
          delete f.reserveReferee;
        }
      }
    }
  }
  __srvCtx.reconcileRefereeStats();
  const tours: Record<string, any[]> = {};
  for (const f of __srvCtx.db.fixtures) {
    if (__srvCtx.isRefereeManagedComp(f)) {
      const k = __srvCtx.getFixtureTourKey(f);
      tours[k] = tours[k] || [];
      tours[k].push(f);
    }
  }
  const sortedTourLists = Object.values(tours).sort((a, b) => {
    const ad = String(a[0]?.date || "9999-99-99");
    const bd = String(b[0]?.date || "9999-99-99");
    return ad.localeCompare(bd) || (Number(a[0]?.round || 0) - Number(b[0]?.round || 0));
  });
  const schedRplCup = __srvCtx.db.fixtures.filter((f) => (f.season || __srvCtx.S()) === __srvCtx.S() && __srvCtx.isRefereeManagedComp(f) && f.status === "scheduled" && !f.manualReferees);
  const distinctScheduledHeads = new Set(schedRplCup.map((f) => f.refereeId).filter(Boolean));
  const headCapableCount = (__srvCtx.db.referees || []).filter((r) => r.role !== "\u0420\u0435\u0437\u0435\u0440\u0432\u043D\u044B\u0439 \u0441\u0443\u0434\u044C\u044F").length;
  const needsRotationRebalance = schedRplCup.length >= 16 && headCapableCount >= 18 && distinctScheduledHeads.size > 0 && distinctScheduledHeads.size <= 10;
  for (const list of sortedTourLists) {
    __srvCtx.assignTourReferees(list, needsRotationRebalance);
  }
  __srvCtx.save(["fixtures", "referees"]);
  __srvCtx.db.comps = __srvCtx.COMPS;
  const wantedMap = /* @__PURE__ */ new Map();
  for (const [name, city, lat, lon, stadium] of __srvCtx.RPL) wantedMap.set(name, { comp: "rpl", city, stadium, lat, lon });
  for (const [name, city, lat, lon, stadium] of __srvCtx.FNL_TEAMS) wantedMap.set(name, { comp: "fnl", city, stadium, lat, lon });
  for (const c of Object.keys(__srvCtx.LOWER)) {
    for (const name of __srvCtx.LOWER[c]) wantedMap.set(name, { comp: c });
  }
  for (const name of __srvCtx.DROPPED_TEAMS) {
    if (wantedMap.has(name)) continue;
    const dt = __srvCtx.db.teams.find((x) => x.name === name);
    if (!dt) continue;
    const busy = __srvCtx.db.players.some((pl) => pl.teamId === dt.id) || __srvCtx.db.fixtures.some((fx2) => fx2.home === dt.id || fx2.away === dt.id) || (__srvCtx.db.squads?.[dt.id] || []).length > 0 || (__srvCtx.db.staff || []).some((sm) => sm.teamId === dt.id);
    if (busy) {
      console.warn(`[\u043B\u0438\u0433\u0438] \xAB${name}\xBB \u0438\u0441\u043A\u043B\u044E\u0447\u0451\u043D \u0438\u0437 \u043B\u0438\u0433, \u043D\u043E \u0437\u0430 \u043A\u043B\u0443\u0431\u043E\u043C \u0435\u0441\u0442\u044C \u0438\u0433\u0440\u043E\u043A\u0438/\u043C\u0430\u0442\u0447\u0438/\u0448\u0442\u0430\u0431 \u2014 \u043E\u0441\u0442\u0430\u0432\u043B\u0435\u043D, \u0443\u0431\u0435\u0440\u0438\u0442\u0435 \u0432\u0440\u0443\u0447\u043D\u0443\u044E`);
      continue;
    }
    __srvCtx.db.teams = __srvCtx.db.teams.filter((x) => x.id !== dt.id);
    for (const k of ["squads", "tactics"]) if (__srvCtx.db[k]) delete __srvCtx.db[k][dt.id];
    __srvCtx.db.derbies = (__srvCtx.db.derbies || []).filter((d) => d.a !== dt.id && d.b !== dt.id);
  }
  const UPPER_DUPES = /* @__PURE__ */ new Set(["2DROTS", "\u0410\u041C\u041A\u0410\u041B", "BROKE BOYS", "LIT ENERGY", "\u0421\u0418\u041D\u0414\u0415\u041A\u0410\u0422", "\u0421\u041A\u0410 \u0420\u041E\u0421\u0422\u041E\u0412", "\u041D\u0410\u0420\u041E\u0414\u041D\u0410\u042F \u041A\u041E\u041C\u0410\u041D\u0414\u0410", "FIGHT NIGHTS", "PRIME SQUAD", "\u0424\u041A \u0410\u043F\u0441\u043D\u044B", "\u0424\u041A \u041C\u0410\u0422\u0427"]);
  const seenNames = /* @__PURE__ */ new Set();
  __srvCtx.db.teams = __srvCtx.db.teams.filter((t) => {
    if (UPPER_DUPES.has(t.name)) return false;
    const key = String(t.name || "").toLowerCase().trim();
    if (seenNames.has(key)) return false;
    seenNames.add(key);
    return true;
  });
  for (const t of __srvCtx.db.teams) {
    if (wantedMap.has(t.name)) {
      const w = wantedMap.get(t.name);
      t.comp = w.comp;
      if (w.city) t.city = w.city;
      if (w.stadium) t.stadium = w.stadium;
      if (w.lat != null) t.lat = w.lat;
      if (w.lon != null) t.lon = w.lon;
    }
    const officialBoot = __srvCtx.getTeamLogo(t.name, null, t.comp);
    t.logo = officialBoot || (!__srvCtx.isManagedBundledLogo(t.logo) ? __srvCtx.getTeamLogo(t.name, t.logo, t.comp) : "");
  }
  for (const [name, w] of wantedMap.entries()) {
    if (!__srvCtx.db.teams.some((t) => t.name === name)) {
      const geo = __srvCtx.ALL_TEAMS_GEO[name] || {};
      __srvCtx.db.teams.push({
        id: __srvCtx.uid(),
        name,
        comp: w.comp,
        city: w.city || geo.city || "",
        lat: w.lat ?? geo.lat ?? null,
        lon: w.lon ?? geo.lon ?? null,
        stadium: w.stadium || geo.stadium || "",
        code: w.comp === "rpl" || w.comp === "fnl" ? __srvCtx.mkCode() : "",
        logo: __srvCtx.getTeamLogo(name, null, w.comp)
      });
    }
  }
  __srvCtx.ensureStadiumsSynced();
  const T = (n) => __srvCtx.db.teams.find((t) => t.name === n);
  {
    const pairKey = (a, b) => [String(a || ""), String(b || "")].sort().join("|");
    const customDerbies = (__srvCtx.db.derbies || []).filter((d) => d.custom && __srvCtx.db.teams.some((t) => t.id === d.a) && __srvCtx.db.teams.some((t) => t.id === d.b));
    const customKeys = new Set(customDerbies.map((d) => pairKey(d.a, d.b)));
    const deletedKeys = new Set(Array.isArray(__srvCtx.db.settings?.deletedDerbies) ? __srvCtx.db.settings.deletedDerbies : []);
    const baseDerbies = __srvCtx.buildDerbyList(T).filter((d) => !customKeys.has(pairKey(d.a, d.b)) && !deletedKeys.has(pairKey(d.a, d.b)));
    __srvCtx.db.derbies = [...baseDerbies, ...customDerbies];
  }
  if (__srvCtx.db.settings.noAutoStaff) {
    if (!Array.isArray(__srvCtx.db.staff)) __srvCtx.db.staff = [];
  } else if (!__srvCtx.db.staff || !Array.isArray(__srvCtx.db.staff) || __srvCtx.db.staff.length < 50) {
    __srvCtx.db.staff = __srvCtx.getAllInitialStaff(__srvCtx.db.teams);
  } else {
    const existingTeamIds = new Set(__srvCtx.db.staff.map((s) => s.teamId));
    for (const t of __srvCtx.db.teams) {
      if (!existingTeamIds.has(t.id)) {
        __srvCtx.db.staff.push(...__srvCtx.generateClubStaff(t));
      }
    }
  }
  if (!__srvCtx.db.settings.noAutoStaff) {
    __srvCtx.ensureFreeAgentStaffPool?.(__srvCtx.db);
  }
  if (Array.isArray(__srvCtx.db.fixtures)) {
    __srvCtx.db.fixtures = __srvCtx.db.fixtures.filter((f) => !(f && f.comp === "cup" && !f.cupPath && !f.cupStage && f.round == null && /^\u0413\u0440\u0443\u043F\u043F\u0430\s+[A-D]$/i.test(String(f.stage || "")) && f.status !== "done"));
  }
  const hasAnySeasonFx = __srvCtx.db.fixtures.some((f) => (f.season || __srvCtx.S()) === __srvCtx.S());
  const hasRplSchedule = __srvCtx.db.fixtures.some((f) => f.comp === "rpl" && (f.season || __srvCtx.S()) === __srvCtx.S());
  if (!__srvCtx.db.settings.scheduleCleared && !__srvCtx.db.settings.manualDraw && !hasAnySeasonFx && !hasRplSchedule) {
    __srvCtx.genSeason("2026-07-18", __srvCtx.S());
  } else if (__srvCtx.db.cupState2026 && __srvCtx.db.fixtures.length) {
    __srvCtx.recalculateCupGroups(__srvCtx.db.cupState2026, __srvCtx.seasonFx());
  }
  __srvCtx.loadCodeRegistry();
  __srvCtx.ensureTeamCodes();
  syncSecretsFromDisk(true);
  __srvCtx.ensureInitialBudgets();
  const seasonsWithFx = new Set<string>(
    __srvCtx.db.fixtures.map((f) => f?.season).filter(Boolean)
  );
  if (!__srvCtx.db.settings.scheduleCleared && !__srvCtx.db.settings.manualDraw) {
    seasonsWithFx.add(__srvCtx.S());
  }
  for (const s of seasonsWithFx) {
    __srvCtx.ensureSuperCupFixture(s);
  }
  __srvCtx.migrateDisciplineByComp();
  __srvCtx.pruneUnavailableFromSavedLineups();
  __srvCtx.save();
}
function hasStaffRole(tid, role) {
  if (__srvCtx.getStaffForTeam(tid).some((x) => x.role === role)) return true;
  return role === "head" && !!(__srvCtx.db.coaches && !Array.isArray(__srvCtx.db.coaches) && __srvCtx.db.coaches[tid]);
}
function canManageClubId(me: any, targetTid: string) {
  if (!me || !targetTid || !__srvCtx.team(targetTid)) return false;
  if (me.role === "admin") return true;
  if (me.role === "club" && me.teamId) {
    if (targetTid === me.teamId) return true;
    const homeTeam = __srvCtx.team(me.teamId);
    if (__srvCtx.isMainClubTeam(homeTeam) && __srvCtx.clubFamilyOf(me.teamId).includes(targetTid)) {
      return true;
    }
  }
  return false;
}
__srvCtx.app.post("/api/login", async (req, res) => {
  if (__srvCtx.isAuthRateLimited?.(req)) {
    return __srvCtx.fail(res, "Слишком много неудачных попыток входа. Попробуйте через 5 минут.", 429);
  }
  const raw = String(req.body?.code || "").trim();
  const c = __srvCtx.codeKey(raw);
  if (!c) return __srvCtx.fail(res, "\u0412\u0432\u0435\u0434\u0438\u0442\u0435 \u043A\u043E\u0434");
  syncSecretsFromDisk();
  __srvCtx.ensureTeamCodes();
  const eq = __srvCtx.safeCodeEquals || ((a: string, b: string) => Boolean(a && b && a === b));
  let s = null;
  const adminKey = __srvCtx.codeKey(process.env.ADMIN_CODE || __srvCtx.HARDCODED.adminCode || __srvCtx.db.settings?.adminCode || __srvCtx.codeReg.admin);
  if (eq(c, adminKey)) {
    s = { role: "admin" };
  } else {
    const t = __srvCtx.db.teams.find((t2) => t2.code && eq(__srvCtx.codeKey(t2.code), c));
    if (t) s = { role: "club", teamId: t.id, teamName: t.name, code: t.code };
  }
  if (!s) {
    __srvCtx.recordAuthFailure?.(req);
    return __srvCtx.fail(res, "\u041A\u043E\u0434 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D", 401);
  }
  __srvCtx.clearAuthFailures?.(req);
  const token = __srvCtx.crypto3.randomBytes(20).toString("hex");
  const sessionObj = { ...s, at: Date.now() };
  if (pgRequired && !pgActive) {
    return __srvCtx.fail(res, "База данных PostgreSQL временно недоступна — вход отложен, повторите позже.", 503);
  }
  try {
    if (pgActive) {
      await __srvCtx.pgSaveSession(token, sessionObj);
    }
  } catch (e: any) {
    console.error("PostgreSQL: ошибка сохранения сессии при входе:", e?.message || e);
    __srvCtx.stabilityCtrl?.recordDatabaseError("PostgreSQL pgSaveSession(login)", e);
    return __srvCtx.fail(res, "Не удалось сохранить сессию в PostgreSQL. Повторите вход через пару секунд.", 503);
  }
  __srvCtx.db.sessions[token] = sessionObj;
  if (s.role === "club" && s.teamId) {
    const loggedTeam = __srvCtx.team(s.teamId);
    if (loggedTeam) loggedTeam.hasOwner = true;
    __srvCtx.linkTelegramToClub(__srvCtx.getAdsCtx(), s.teamId, req);
    __srvCtx.recordClubActivity(s.teamId, { isLogin: true, immediateSave: !pgActive });
  }
  if (!pgActive) __srvCtx.save(["teams", "sessions", "clubActivity"]);
  res.json({ token, ...s, team: s.teamId ? __srvCtx.pubTeam(__srvCtx.team(s.teamId), s?.role === "admin") : null, code: s.code || raw });
});
__srvCtx.app.post("/api/logout", async (req, res) => {
  const token = String(req.headers["x-token"] || req.body?.token || "").trim();
  if (token && __srvCtx.db.sessions[token]) {
    if (pgActive) {
      try {
        await __srvCtx.pgDeleteSession(token);
      } catch (e: any) {
        console.error("PostgreSQL: ошибка удаления сессии при выходе:", e?.message || e);
        __srvCtx.stabilityCtrl?.recordDatabaseError("PostgreSQL pgDeleteSession(logout)", e);
        return __srvCtx.fail(res, "Не удалось завершить сессию в PostgreSQL", 503);
      }
    }
    delete __srvCtx.db.sessions[token];
    if (!pgActive) __srvCtx.save("sessions");
  }
  res.json({ ok: 1 });
});
__srvCtx.app.get("/api/admin/secrets", __srvCtx.admin, async (req, res) => {
  syncSecretsFromDisk();
  await syncDatabaseWithSecretsIfChanged(req);
  const sec = readSecretsFile();
  const secStatus = getSecretsStatus();
  const activeGemini = __srvCtx.getGeminiKeys();
  const envGemini = __srvCtx.getEnvGeminiKeys();
  const effectiveModel = __srvCtx.HARDCODED.geminiModel;
  res.json({
    ok: 1,
    file: secStatus.location,
    exists: secStatus.exists,
    secretsStatus: secStatus,
    geminiCount: activeGemini.length,
    geminiFileCount: Array.isArray(sec.geminiKeys) ? sec.geminiKeys.length : (typeof sec.geminiKeys === "string" && sec.geminiKeys.trim() ? sec.geminiKeys.split(/[\n,;\s|]+/).filter(Boolean).length : 0),
    geminiEnvCount: envGemini.length,
    geminiModel: effectiveModel,
    workerUrl: __srvCtx.workerBase(),
    hasWorkerSecret: !!__srvCtx.HARDCODED.workerSecret,
    hasDatabaseUrl: !!__srvCtx.HARDCODED.databaseUrl,
    databaseUrlMasked: __srvCtx.maskDatabaseUrl(__srvCtx.HARDCODED.databaseUrl),
    pgActive,
    pgError: pgLastError,
    hasMistral: __srvCtx.HARDCODED.mistralKeys.length > 0 || !!process.env.MISTRAL_API_KEY,
    mistralModel: __srvCtx.HARDCODED.mistralModel,
    mistralFallbackModel: __srvCtx.HARDCODED.mistralFallbackModel,
    mistralActiveModel: __srvCtx.getEffectiveMistralModel(),
    hasOpenrouter: __srvCtx.HARDCODED.openrouterKeys.length > 0 || !!process.env.OPENROUTER_API_KEY,
    openrouterModel: __srvCtx.HARDCODED.openrouterModel,
    hasTgToken: !!__srvCtx.tgToken(),
    tgChat: __srvCtx.tgChat(),
    hasAdminCode: !!(process.env.ADMIN_CODE || sec.adminCode || __srvCtx.db.settings?.adminCode),
    hasFlyeroApiKey: !!__srvCtx.resolveFlyeroApiKey(),
    flyeroKeyMasked: maskSecretKey(__srvCtx.resolveFlyeroApiKey()),
    flyeroEnabled: __srvCtx.db.settings?.flyeroEnabled !== false,
    flyeroIntervalHours: Number.isFinite(Number(__srvCtx.db.settings?.flyeroIntervalHours)) ? Math.max(0, Math.min(168, Number(__srvCtx.db.settings.flyeroIntervalHours))) : 24,
    flyeroTasksLimit: 1,
    requireFlyeroOutsideTg: !!__srvCtx.db.settings?.requireFlyeroOutsideTg,
    hasMgramApiKey: !!__srvCtx.resolveMgramApiKey(),
    mgramKeyMasked: maskSecretKey(__srvCtx.resolveMgramApiKey()),
    mgramEnabled: __srvCtx.db.settings?.mgramEnabled !== false,
    linkniSellCode: __srvCtx.resolveLinkniSellCode()
  });
});
__srvCtx.app.post("/api/admin/secrets/import", __srvCtx.admin, async (req, res) => {
  let obj: any = null;
  if (typeof req.body?.rawJson === "string") {
    try {
      obj = JSON.parse(req.body.rawJson.replace(/^\uFEFF/, ""));
    } catch (e: any) {
      return __srvCtx.fail(res, "Некорректный JSON в файле secrets.json: " + String(e?.message || e));
    }
  } else if (req.body?.data && typeof req.body.data === "object") {
    obj = req.body.data;
  }
  if (!obj || typeof obj !== "object" || Array.isArray(obj)) {
    return __srvCtx.fail(res, "Файл secrets.json должен содержать JSON-объект");
  }
  const updates: Record<string, any> = {};
  const dbUrl = extractDbUrlFromSecObj(obj);
  if (dbUrl) {
    updates.databaseUrl = dbUrl;
    _pgHardcodedManualUrl = "";
  }
  const gKeys = __srvCtx.secList(obj.geminiKeys, obj.geminiKey);
  if (gKeys.length || Array.isArray(obj.geminiKeys)) {
    updates.geminiKeys = gKeys;
    updates.geminiKey = "";
  }
  const mKeys = __srvCtx.secList(obj.mistralKeys, obj.mistralKey);
  if (mKeys.length || Array.isArray(obj.mistralKeys)) {
    updates.mistralKeys = mKeys;
    updates.mistralKey = "";
  }
  const oKeys = __srvCtx.secList(obj.openrouterKeys, obj.openrouterKey);
  if (oKeys.length || Array.isArray(obj.openrouterKeys)) {
    updates.openrouterKeys = oKeys;
    updates.openrouterKey = "";
  }
  if (typeof obj.geminiModel === "string" && obj.geminiModel.trim()) updates.geminiModel = __srvCtx.resolveGeminiModel(obj.geminiModel.trim());
  if (typeof obj.mistralModel === "string" && obj.mistralModel.trim()) updates.mistralModel = obj.mistralModel.trim();
  if (typeof obj.mistralFallbackModel === "string" && obj.mistralFallbackModel.trim()) updates.mistralFallbackModel = obj.mistralFallbackModel.trim();
  if (typeof obj.openrouterModel === "string" && obj.openrouterModel.trim()) updates.openrouterModel = obj.openrouterModel.trim();
  if (typeof obj.workerUrl === "string") updates.workerUrl = __srvCtx.normalizeWorkerUrl(obj.workerUrl);
  if (typeof obj.workerSecret === "string" && !obj.workerSecret.includes("\u2022")) updates.workerSecret = obj.workerSecret.trim();
  if (typeof obj.tgToken === "string" && !obj.tgToken.includes("\u2022")) {
    updates.tgToken = obj.tgToken.trim();
    __srvCtx.tgCooldownUntil = 0;
    __srvCtx.tgLastStatus = { ok: true };
  }
  if (typeof obj.tgChat === "string") {
    updates.tgChat = __srvCtx.normalizeTgChat(obj.tgChat);
    __srvCtx.tgCooldownUntil = 0;
    __srvCtx.tgLastStatus = { ok: true };
  }
  if (obj.tgChannels && typeof obj.tgChannels === "object" && !Array.isArray(obj.tgChannels)) {
    const chMap: Record<string, string> = {};
    for (const [k, v] of Object.entries(obj.tgChannels)) {
      const key = String(k || "").trim().toLowerCase();
      if (!key) continue;
      chMap[key] = __srvCtx.normalizeTgChat(v);
    }
    updates.tgChannels = chMap;
    if (updates.tgChat === undefined && chMap.matchtv) {
      updates.tgChat = chMap.matchtv;
    }
    __srvCtx.tgCooldownUntil = 0;
    __srvCtx.tgLastStatus = { ok: true };
  }
  if (typeof obj.adminCode === "string" && obj.adminCode.trim() && !process.env.ADMIN_CODE) {
    updates.adminCode = obj.adminCode.trim();
    __srvCtx.db.settings.adminCode = updates.adminCode;
    __srvCtx.codeReg.admin = updates.adminCode;
    __srvCtx.saveCodeRegistry();
  }
  const impFlyero = __srvCtx.extractFlyeroKeyFromObj(obj);
  if (impFlyero) {
    updates.flyeroApiKey = impFlyero;
  }
  const impMgram = __srvCtx.extractMgramKeyFromObj(obj);
  if (impMgram) {
    updates.mgramApiKey = impMgram;
  }
  const impLinkni = __srvCtx.extractLinkniSellCodeFromObj(obj);
  if (impLinkni) {
    updates.linkniSellCode = impLinkni;
  }
  if (!saveSecretsFile(updates)) {
    return __srvCtx.fail(res, "Не удалось сохранить файл секретов на диск");
  }
  syncSecretsFromDisk(true);
  __srvCtx.resetAllAiFailoverState();
  __srvCtx.db.settings.lastAuthFailedKeyIds = [];
  __srvCtx.clearStaleFixtureAiErrors();
  if (dbUrl) {
    await initOrReloadDatabaseStorage({ preserveToken: req.tok, preserveSession: req.sess });
  } else {
    __srvCtx.save("settings");
  }
  res.json({
    ok: 1,
    secretsStatus: getSecretsStatus(),
    pgActive,
    pgError: pgLastError,
    hasDatabaseUrl: !!__srvCtx.HARDCODED.databaseUrl,
    databaseUrlMasked: __srvCtx.maskDatabaseUrl(__srvCtx.HARDCODED.databaseUrl),
    geminiCount: __srvCtx.getGeminiKeys().length,
    mistralCount: __srvCtx.HARDCODED.mistralKeys.length,
    openrouterCount: __srvCtx.HARDCODED.openrouterKeys.length,
    hasTgToken: !!__srvCtx.tgToken(),
    hasFlyeroApiKey: !!__srvCtx.resolveFlyeroApiKey(),
    hasMgramApiKey: !!__srvCtx.resolveMgramApiKey(),
    linkniSellCode: __srvCtx.resolveLinkniSellCode(),
    workerUrl: __srvCtx.workerBase()
  });
});
function canEditNation(p, req) {
  return req.me?.role === "admin" || !p.teamId || p.teamId === req.tid;
}
__srvCtx.app.post("/api/admin/database/reconnect", __srvCtx.admin, async (req, res) => {
  syncSecretsFromDisk(true);
  const r = await initOrReloadDatabaseStorage({ preserveToken: req.tok, preserveSession: req.sess });
  if (r && r.ok === false) {
    return res.status(503).json({ ...r, ok: 0, error: r.pgError || "PostgreSQL недоступен" });
  }
  res.json({ ...r, ok: 1 });
});
__srvCtx.app.post("/api/admin/database/cleanup-player-templates", __srvCtx.admin, async (req, res) => {
  const apply = Boolean(req.body?.apply);
  const trimLong = Boolean(req.body?.trimLong);
  const includeItems = req.body?.includeItems !== false;
  const rawReasons = Array.isArray(req.body?.reasons) ? req.body.reasons : null;
  const reasons = rawReasons ? rawReasons.map((x: any) => String(x || "")).filter((x: string) => ALLOWED_CLEANUP_REASONS.has(x)) : null;
  const hasSelectedIds = Array.isArray(req.body?.selectedIds);
  const selectedSet = hasSelectedIds
    ? new Set<string>(req.body.selectedIds.map((x: any) => String(x || "").trim()).filter(Boolean))
    : null;
  if (apply && hasSelectedIds && selectedSet!.size === 0) {
    return __srvCtx.fail(res, "Выберите хотя бы одного игрока для очистки.", 400);
  }
  if (pgRequired && !pgActive) {
    return __srvCtx.fail(res, "База данных PostgreSQL временно недоступна — очистка описаний не выполнена.", 503);
  }
  if (pgActive && pool) {
    let qRes: any;
    try {
      qRes = await pool.query(`
        SELECT p.id, p.pos, p.team_id, p.data, coalesce(t.comp, 'FREE') AS comp, coalesce(t.name, 'Без клуба') AS team_name
        FROM players p
        LEFT JOIN teams t ON t.id = p.team_id
        ORDER BY p.pos, p.id
      `);
    } catch (e: any) {
      console.error("PostgreSQL: ошибка чтения игроков для очистки шаблонов:", e?.message || e);
      __srvCtx.stabilityCtrl?.recordDatabaseError("PostgreSQL cleanup-player-templates(select)", e);
      return __srvCtx.fail(res, "Не удалось прочитать игроков из PostgreSQL: " + (e?.message || e), 503);
    }
    const plan = buildCleanupPlan(qRes.rows, { trimLong, reasons, includeItems: !apply && includeItems });
    const targetUpdates = selectedSet ? plan.toUpdate.filter((x: any) => selectedSet.has(String(x.id))) : plan.toUpdate;
    if (!apply || !targetUpdates.length) {
      return res.json({
        ok: 1,
        mode: apply ? "apply" : "dry-run",
        applied: false,
        trimLong,
        storage: "postgresql",
        totalPlayers: plan.totalPlayers,
        updateCount: apply ? targetUpdates.length : plan.updateCount,
        reasonCounts: plan.reasonCounts,
        byComp: plan.byComp,
        samples: plan.samples,
        items: plan.items || [],
        itemsTruncated: Boolean(plan.itemsTruncated),
        backupTable: null,
        rollbackSql: ""
      });
    }
    const backupTable = buildCleanupBackupTableName();
    if (!/^players_backup_tpl_\d{14}$/.test(backupTable)) {
      return __srvCtx.fail(res, "Некорректное имя резервной таблицы", 500);
    }
    const savedAt = Date.now();
    const c = await pool.connect();
    try {
      await c.query("BEGIN");
      await c.query(`CREATE TABLE ${backupTable} (id text PRIMARY KEY, pos integer NOT NULL, data jsonb NOT NULL)`);
      const ids = targetUpdates.map((x: any) => x.id);
      await c.query(
        `INSERT INTO ${backupTable} (id, pos, data) SELECT id, pos, data FROM players WHERE id = ANY($1::text[])`,
        [ids]
      );
      const CHUNK = 250;
      for (let i = 0; i < targetUpdates.length; i += CHUNK) {
        const part = targetUpdates.slice(i, i + CHUNK);
        const pIds = part.map((x: any) => x.id);
        const pData = part.map((x: any) => JSON.stringify(x.next));
        await c.query(
          `UPDATE players AS p
           SET data = u.data::jsonb
           FROM unnest($1::text[], $2::text[]) AS u(id, data)
           WHERE p.id = u.id`,
          [pIds, pData]
        );
      }
      await c.query(
        `INSERT INTO meta (key, value) VALUES ('saved_at', $1::jsonb)
         ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`,
        [String(savedAt)]
      );
      await c.query("COMMIT");
    } catch (e: any) {
      await c.query("ROLLBACK").catch(() => {});
      console.error("PostgreSQL: ошибка очистки шаблонных описаний игроков:", e?.message || e);
      __srvCtx.stabilityCtrl?.recordDatabaseError("PostgreSQL cleanup-player-templates", e);
      return __srvCtx.fail(res, "Ошибка транзакции PostgreSQL — изменения отменены: " + (e?.message || e), 503);
    } finally {
      c.release();
    }
    const updatedMap = new Map<string, any>();
    for (const item of targetUpdates) updatedMap.set(item.id, item);
    if (Array.isArray(__srvCtx.db?.players)) {
      for (let i = 0; i < __srvCtx.db.players.length; i++) {
        const p = __srvCtx.db.players[i];
        const u = p?.id ? updatedMap.get(p.id) : null;
        if (u) __srvCtx.db.players[i] = u.next;
      }
    }
    const prevPlayersSync = lastSynced.get("players");
    if (prevPlayersSync) {
      for (const item of targetUpdates) {
        const pos = Number.isInteger(item.pos) ? item.pos : (prevPlayersSync.get(item.id)?.pos ?? 0);
        const json = jstr(item.next);
        prevPlayersSync.set(item.id, { pos, json, h: md5(pos + "|" + json) });
      }
    }
    if (__srvCtx.db) __srvCtx.db._savedAt = Math.max(Number(__srvCtx.db._savedAt) || 0, savedAt);
    if (typeof __srvCtx.invalidateAgg === "function") __srvCtx.invalidateAgg();
    const appliedReasonCounts: Record<string, number> = {};
    const appliedByComp: Record<string, number> = {};
    for (const item of targetUpdates) {
      appliedByComp[item.comp] = (appliedByComp[item.comp] || 0) + 1;
      for (const ch of item.changes) appliedReasonCounts[ch] = (appliedReasonCounts[ch] || 0) + 1;
    }
    return res.json({
      ok: 1,
      mode: "apply",
      applied: true,
      appliedIds: targetUpdates.map((x: any) => x.id),
      trimLong,
      storage: "postgresql",
      totalPlayers: plan.totalPlayers,
      updateCount: targetUpdates.length,
      reasonCounts: appliedReasonCounts,
      byComp: appliedByComp,
      samples: plan.samples,
      backupTable,
      rollbackSql: `UPDATE players p SET data = b.data FROM ${backupTable} b WHERE p.id = b.id;`
    });
  }
  const teamMap = new Map<string, any>((__srvCtx.db?.teams || []).map((t: any) => [t.id, t]));
  const rows = (__srvCtx.db?.players || []).map((p: any, idx: number) => {
    const t = p?.teamId ? teamMap.get(p.teamId) : null;
    return {
      id: p.id,
      pos: idx,
      team_id: p.teamId || null,
      data: p,
      comp: t?.comp || "FREE",
      team_name: t?.name || "Без клуба"
    };
  });
  const plan = buildCleanupPlan(rows, { trimLong, reasons, includeItems: !apply && includeItems });
  const targetUpdates = selectedSet ? plan.toUpdate.filter((x: any) => selectedSet.has(String(x.id))) : plan.toUpdate;
  if (apply && targetUpdates.length > 0) {
    const updatedMap = new Map<string, any>();
    for (const item of targetUpdates) updatedMap.set(item.id, item.next);
    __srvCtx.db.players = (__srvCtx.db.players || []).map((p: any) => (p?.id && updatedMap.has(p.id) ? updatedMap.get(p.id) : p));
    __srvCtx.saveNow(false, "players");
    if (typeof __srvCtx.invalidateAgg === "function") __srvCtx.invalidateAgg();
  }
  return res.json({
    ok: 1,
    mode: apply ? "apply" : "dry-run",
    applied: Boolean(apply && targetUpdates.length > 0),
    appliedIds: apply ? targetUpdates.map((x: any) => x.id) : [],
    trimLong,
    storage: "local",
    totalPlayers: plan.totalPlayers,
    updateCount: apply ? targetUpdates.length : plan.updateCount,
    reasonCounts: plan.reasonCounts,
    byComp: plan.byComp,
    samples: plan.samples,
    items: plan.items || [],
    itemsTruncated: Boolean(plan.itemsTruncated),
    backupTable: null,
    rollbackSql: ""
  });
});
__srvCtx.app.post("/api/admin/database/cleanup-staff-officials", __srvCtx.admin, async (req, res) => {
  const apply = Boolean(req.body?.apply);
  const includeItems = req.body?.includeItems !== false;
  const trimRefBioMax = Math.max(200, Math.min(2000, Number(req.body?.trimRefBioMax) || 700));
  const trimAsstBioMax = Math.max(150, Math.min(1500, Number(req.body?.trimAsstBioMax) || 450));
  const rawReasons = Array.isArray(req.body?.reasons) ? req.body.reasons : null;
  const reasons = rawReasons
    ? rawReasons.map((x: any) => String(x || "")).filter((x: string) => ALLOWED_STAFF_OFFICIALS_REASONS.has(x))
    : null;
  const hasSelectedKeys = Array.isArray(req.body?.selectedKeys);
  const selectedSet = hasSelectedKeys
    ? new Set<string>(req.body.selectedKeys.map((x: any) => String(x || "").trim()).filter(Boolean))
    : null;
  if (apply && hasSelectedKeys && selectedSet!.size === 0) {
    return __srvCtx.fail(res, "Выберите хотя бы одну запись для исправления.", 400);
  }
  if (pgRequired && !pgActive) {
    return __srvCtx.fail(res, "База данных PostgreSQL временно недоступна — правки штаба и судей не выполнены.", 503);
  }
  const coachLookup = typeof __srvCtx.getTeamCoach === "function" ? __srvCtx.getTeamCoach : null;
  if (pgActive && pool) {
    let teamsRes: any, staffRes: any, refRes: any, asstRes: any;
    try {
      [teamsRes, staffRes, refRes, asstRes] = await Promise.all([
        pool.query("SELECT id, pos, data FROM teams ORDER BY pos, id"),
        pool.query("SELECT id, pos, data FROM staff ORDER BY pos, id"),
        pool.query("SELECT id, pos, data FROM referees ORDER BY pos, id"),
        pool.query("SELECT id, pos, data FROM assistants ORDER BY pos, id")
      ]);
    } catch (e: any) {
      console.error("PostgreSQL: ошибка чтения staff/referees/assistants для очистки:", e?.message || e);
      __srvCtx.stabilityCtrl?.recordDatabaseError("PostgreSQL cleanup-staff-officials(select)", e);
      return __srvCtx.fail(res, "Не удалось прочитать таблицы штаба и судей из PostgreSQL: " + (e?.message || e), 503);
    }
    const plan = buildStaffOfficialsCleanupPlan({
      teams: teamsRes.rows,
      staff: staffRes.rows,
      referees: refRes.rows,
      assistants: asstRes.rows,
      getTeamCoach: coachLookup,
      trimRefBioMax,
      trimAsstBioMax,
      reasons,
      includeItems: !apply && includeItems
    });
    const targetUpdates = selectedSet ? plan.toUpdate.filter((x: any) => selectedSet.has(String(x.key))) : plan.toUpdate;
    if (!apply || !targetUpdates.length) {
      return res.json({
        ok: 1,
        mode: apply ? "apply" : "dry-run",
        applied: false,
        storage: "postgresql",
        totalScanned: plan.totalScanned,
        updateCount: apply ? targetUpdates.length : plan.updateCount,
        countsByTable: plan.countsByTable,
        reasonCounts: plan.reasonCounts,
        items: plan.items || [],
        itemsTruncated: Boolean(plan.itemsTruncated),
        backupTables: {},
        rollbackSql: ""
      });
    }
    const byTable: Record<string, any[]> = { staff: [], referees: [], assistants: [] };
    for (const entry of targetUpdates) {
      if (byTable[entry.table]) byTable[entry.table].push(entry);
    }
    const backupTables: Record<string, string> = {};
    const rollbackSqlParts: string[] = [];
    const savedAt = Date.now();
    const c = await pool.connect();
    try {
      await c.query("BEGIN");
      for (const table of ["staff", "referees", "assistants"] as const) {
        const entries = byTable[table];
        if (!entries.length) continue;
        const updateIds = entries.filter((x) => x.action === "update").map((x) => x.id);
        if (updateIds.length) {
          const backupTable = buildStaffOfficialsBackupTableName(table);
          if (!/^(staff|referees|assistants)_backup_fix_\d{14}$/.test(backupTable)) {
            throw new Error("Некорректное имя резервной таблицы: " + backupTable);
          }
          backupTables[table] = backupTable;
          await c.query(`CREATE TABLE ${backupTable} (id text PRIMARY KEY, pos integer NOT NULL, data jsonb NOT NULL)`);
          await c.query(
            `INSERT INTO ${backupTable} (id, pos, data) SELECT id, pos, data FROM ${table} WHERE id = ANY($1::text[])`,
            [updateIds]
          );
          rollbackSqlParts.push(`UPDATE ${table} t SET data = b.data FROM ${backupTable} b WHERE t.id = b.id;`);
        }
        const insertIds = entries.filter((x) => x.action === "insert").map((x) => x.id);
        if (insertIds.length) {
          rollbackSqlParts.push(`DELETE FROM ${table} WHERE id IN (${insertIds.map((id) => `'${String(id).replace(/'/g, "''")}'`).join(", ")});`);
        }
        const ids = entries.map((x) => x.id);
        const positions = entries.map((x) => x.pos);
        const payloads = entries.map((x) => JSON.stringify(x.next));
        await c.query(
          `INSERT INTO ${table} (id, pos, data)
           SELECT u.id, u.pos, u.data::jsonb
           FROM unnest($1::text[], $2::integer[], $3::text[]) AS u(id, pos, data)
           ON CONFLICT (id) DO UPDATE SET pos = EXCLUDED.pos, data = EXCLUDED.data`,
          [ids, positions, payloads]
        );
      }
      await c.query(
        `INSERT INTO meta (key, value) VALUES ('saved_at', $1::jsonb)
         ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`,
        [String(savedAt)]
      );
      await c.query("COMMIT");
    } catch (e: any) {
      await c.query("ROLLBACK").catch(() => {});
      console.error("PostgreSQL: ошибка исправления staff/referees/assistants:", e?.message || e);
      __srvCtx.stabilityCtrl?.recordDatabaseError("PostgreSQL cleanup-staff-officials", e);
      return __srvCtx.fail(res, "Ошибка транзакции PostgreSQL — изменения отменены: " + (e?.message || e), 503);
    } finally {
      c.release();
    }
    const appliedReasonCounts: Record<string, number> = {};
    const appliedByTable: Record<string, number> = { staff: 0, referees: 0, assistants: 0 };
    for (const table of ["staff", "referees", "assistants"] as const) {
      const entries = byTable[table];
      if (!entries.length) continue;
      appliedByTable[table] = entries.length;
      if (!Array.isArray(__srvCtx.db[table])) __srvCtx.db[table] = [];
      const arr = __srvCtx.db[table];
      const byId = new Map<string, number>();
      for (let i = 0; i < arr.length; i++) {
        if (arr[i]?.id) byId.set(arr[i].id, i);
      }
      const syncMap = lastSynced.get(table);
      for (const entry of entries) {
        const idx = byId.get(entry.id);
        if (idx !== undefined) {
          arr[idx] = entry.next;
        } else {
          arr.push(entry.next);
          byId.set(entry.id, arr.length - 1);
        }
        if (syncMap) {
          const pos = Number.isInteger(entry.pos) ? entry.pos : (syncMap.get(entry.id)?.pos ?? 0);
          const json = jstr(entry.next);
          syncMap.set(entry.id, { pos, json, h: md5(pos + "|" + json) });
        }
        for (const ch of entry.changes) appliedReasonCounts[ch] = (appliedReasonCounts[ch] || 0) + 1;
      }
    }
    if (__srvCtx.db) __srvCtx.db._savedAt = Math.max(Number(__srvCtx.db._savedAt) || 0, savedAt);
    if (typeof __srvCtx.invalidateAgg === "function") __srvCtx.invalidateAgg();
    return res.json({
      ok: 1,
      mode: "apply",
      applied: true,
      appliedKeys: targetUpdates.map((x: any) => x.key),
      storage: "postgresql",
      totalScanned: plan.totalScanned,
      updateCount: targetUpdates.length,
      countsByTable: appliedByTable,
      reasonCounts: appliedReasonCounts,
      backupTables,
      rollbackSql: rollbackSqlParts.join("\n")
    });
  }
  const plan = buildStaffOfficialsCleanupPlan({
    teams: Array.isArray(__srvCtx.db?.teams) ? __srvCtx.db.teams : [],
    staff: Array.isArray(__srvCtx.db?.staff) ? __srvCtx.db.staff : [],
    referees: Array.isArray(__srvCtx.db?.referees) ? __srvCtx.db.referees : [],
    assistants: Array.isArray(__srvCtx.db?.assistants) ? __srvCtx.db.assistants : [],
    getTeamCoach: coachLookup,
    trimRefBioMax,
    trimAsstBioMax,
    reasons,
    includeItems: !apply && includeItems
  });
  const targetUpdates = selectedSet ? plan.toUpdate.filter((x: any) => selectedSet.has(String(x.key))) : plan.toUpdate;
  if (apply && targetUpdates.length > 0) {
    for (const table of ["staff", "referees", "assistants"] as const) {
      const entries = targetUpdates.filter((x: any) => x.table === table);
      if (!entries.length) continue;
      if (!Array.isArray(__srvCtx.db[table])) __srvCtx.db[table] = [];
      const arr = __srvCtx.db[table];
      const byId = new Map<string, number>();
      for (let i = 0; i < arr.length; i++) {
        if (arr[i]?.id) byId.set(arr[i].id, i);
      }
      for (const entry of entries) {
        const idx = byId.get(entry.id);
        if (idx !== undefined) arr[idx] = entry.next;
        else arr.push(entry.next);
      }
    }
    __srvCtx.saveNow(false, ["staff", "referees", "assistants"]);
    if (typeof __srvCtx.invalidateAgg === "function") __srvCtx.invalidateAgg();
  }
  return res.json({
    ok: 1,
    mode: apply ? "apply" : "dry-run",
    applied: Boolean(apply && targetUpdates.length > 0),
    appliedKeys: apply ? targetUpdates.map((x: any) => x.key) : [],
    storage: "local",
    totalScanned: plan.totalScanned,
    updateCount: apply ? targetUpdates.length : plan.updateCount,
    countsByTable: plan.countsByTable,
    reasonCounts: plan.reasonCounts,
    items: plan.items || [],
    itemsTruncated: Boolean(plan.itemsTruncated),
    backupTables: {},
    rollbackSql: ""
  });
});
__srvCtx.app.post("/api/admin/database/wipe", __srvCtx.admin, async (req, res) => {
  await __srvCtx.stabilityCtrl?.ensurePreUpdateBackup("database_wipe", "Перед полной очисткой базы данных", { forceEvenIfDisabled: true, includeMatches: true });
  if (__srvCtx.saveT) {
    clearTimeout(__srvCtx.saveT);
    __srvCtx.saveT = null;
  }
  for (const tid of Object.keys(__srvCtx.timers || {})) {
    try { clearTimeout(__srvCtx.timers[tid]); } catch {}
    delete __srvCtx.timers[tid];
  }
  if (typeof __srvCtx.mcache !== "undefined" && __srvCtx.mcache) __srvCtx.mcache.clear();
  if (typeof __srvCtx.matchMissingCache !== "undefined" && __srvCtx.matchMissingCache) __srvCtx.matchMissingCache.clear();
  if (typeof __srvCtx.matchFetchInflight !== "undefined" && __srvCtx.matchFetchInflight) __srvCtx.matchFetchInflight.clear();
  try {
    for (const f of __srvCtx.fs3.readdirSync(__srvCtx.MDIR)) {
      if (f.endsWith(".json")) {
        try { __srvCtx.fs3.unlinkSync(__srvCtx.path3.join(__srvCtx.MDIR, f)); } catch {}
      }
    }
  } catch {}
  try { if (__srvCtx.fs3.existsSync(__srvCtx.DB_FILE)) __srvCtx.fs3.unlinkSync(__srvCtx.DB_FILE); } catch {}
  try { if (__srvCtx.fs3.existsSync(__srvCtx.DB_FILE + ".tmp")) __srvCtx.fs3.unlinkSync(__srvCtx.DB_FILE + ".tmp"); } catch {}
  __srvCtx.db = emptyDb();
  if (typeof __srvCtx.invalidateAgg === "function") __srvCtx.invalidateAgg();
  res.json({ ok: 1, wiped: true });
});
async function initOrReloadDatabaseStorage(opts: { isBoot?: boolean; preserveToken?: string; preserveSession?: any } = {}) {
  if (__srvCtx._dbReloadInFlight) return __srvCtx._dbReloadInFlight;
  const run = async () => {
    const currentUrl = __srvCtx.HARDCODED.databaseUrl;
    lastAutoDbUrlAttempted = currentUrl;
    if (!opts.isBoot) {
      if (pgActive) {
        await __srvCtx.pgFlush(() => __srvCtx.db);
      } else if (__srvCtx.db && Array.isArray(__srvCtx.db.teams)) {
        __srvCtx.saveNow();
      }
      if (typeof __srvCtx.mcache !== "undefined" && __srvCtx.mcache) __srvCtx.mcache.clear();
      if (typeof __srvCtx.matchMissingCache !== "undefined" && __srvCtx.matchMissingCache) __srvCtx.matchMissingCache.clear();
      if (typeof __srvCtx.matchFetchInflight !== "undefined" && __srvCtx.matchFetchInflight) __srvCtx.matchFetchInflight.clear();
      await pgClose();
    }
    const isTest = process.env.NODE_ENV === "test";
    const allowFallback = process.env.ALLOW_DB_JSON_FALLBACK === "1";
    const configured = !isTest && pgConfigured();
    pgRequired = configured && !allowFallback;
    let usePg = configured;
    let pgSessions: Record<string, any> = {};
    pgLastError = "";
    if (usePg) {
      const retryDelays = opts.isBoot ? [0, 1000, 2000, 4000] : [0];
      let connected = false;
      for (let attempt = 0; attempt < retryDelays.length; attempt++) {
        if (retryDelays[attempt] > 0) {
          console.warn(`PostgreSQL: повторная попытка подключения (${attempt}/${retryDelays.length - 1}) через ${retryDelays[attempt]} мс…`);
          await new Promise((r) => setTimeout(r, retryDelays[attempt]));
        }
        try {
          await pgInit();
          connected = true;
          pgLastError = "";
          break;
        } catch (e: any) {
          pgLastError = sanitizePgError(e, currentUrl);
          await pgClose();
          if (e?.code === "SINGLE_INSTANCE_LOCK_HELD") break;
        }
      }
      if (!connected) {
        usePg = false;
        if (allowFallback) {
          console.warn("PostgreSQL недоступен — ALLOW_DB_JSON_FALLBACK=1, переключаюсь на data/db.json:", pgLastError);
        } else {
          const msg = `PostgreSQL задан в DATABASE_URL/secrets.json, но недоступен — откат на data/db.json ЗАПРЕЩЁН во избежание потери составов и рассинхрона данных: ${pgLastError}`;
          console.error("❌ " + msg);
          if (opts.isBoot) {
            throw new Error(msg);
          }
          return {
            ok: false,
            pgActive: false,
            pgRequired: true,
            pgError: pgLastError,
            hasDatabaseUrl: !!__srvCtx.HARDCODED.databaseUrl,
            databaseUrlMasked: __srvCtx.maskDatabaseUrl(__srvCtx.HARDCODED.databaseUrl)
          };
        }
      }
    }
    if (usePg) {
      if (!await pgHasData()) {
        console.log("PostgreSQL: \u0431\u0430\u0437\u0430 \u043F\u0443\u0441\u0442\u0430 \u2014 \u043F\u0435\u0440\u0435\u043D\u043E\u0448\u0443 \u0434\u0430\u043D\u043D\u044B\u0435 \u0438\u0437 \u043B\u043E\u043A\u0430\u043B\u044C\u043D\u044B\u0445 \u0444\u0430\u0439\u043B\u043E\u0432\u2026");
        const legacy = await __srvCtx.collectLegacy({ dataDir: __srvCtx.DATA_DIR, codesFile: __srvCtx.CODES_FILE });
        if (legacy) {
          const r = await __srvCtx.pgImportAll(legacy);
          console.log(`PostgreSQL: \u043F\u0435\u0440\u0435\u043D\u043E\u0441 \u0437\u0430\u0432\u0435\u0440\u0448\u0451\u043D (${legacy.source}). \u041C\u0430\u0442\u0447\u0435\u0439: ${r.matches}, \u043A\u043E\u0434\u043E\u0432 \u043A\u043B\u0443\u0431\u043E\u0432: ${r.codes}, \u0441\u0435\u0441\u0441\u0438\u0439: ${r.sessions}.`);
        } else {
          console.log("PostgreSQL: \u0441\u0442\u0430\u0440\u044B\u0445 \u0434\u0430\u043D\u043D\u044B\u0445 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u043E \u2014 \u043D\u0430\u0447\u0438\u043D\u0430\u044E \u0441 \u0447\u0438\u0441\u0442\u043E\u0439 \u0431\u0430\u0437\u044B.");
        }
      }
      if (await pgHasData()) {
        await pgMigrateLegacyAiHistory(50);
        __srvCtx.PG_STATE = await pgLoadState();
        const activeMatchIds = Array.isArray(__srvCtx.PG_STATE?.fixtures)
          ? __srvCtx.PG_STATE.fixtures
              .filter((f: any) => f && (f.status === "live" || f.status === "generating"))
              .map((f: any) => f.id)
              .filter(Boolean)
          : [];
        for (const [id, m] of await pgLoadMatchesByIds(activeMatchIds)) __srvCtx.setMatchCache(id, m);
        pgSessions = await pgLoadSessions();
      }
      __srvCtx.pgCodes = await __srvCtx.pgLoadCodes();
      if (!__srvCtx.pgCodes.admin && !Object.keys(__srvCtx.pgCodes.clubs).length) {
        try {
          const j = JSON.parse(__srvCtx.fs3.readFileSync(__srvCtx.CODES_FILE, "utf8"));
          __srvCtx.pgCodes = { admin: j.admin, clubs: j.clubs && typeof j.clubs === "object" ? j.clubs : {} };
        } catch {
        }
      }
      console.log(`PostgreSQL: \u043F\u043E\u0434\u043A\u043B\u044E\u0447\u0435\u043D\u043E (\u043C\u0430\u0442\u0447\u0435\u0439 \u0432 \u043F\u0430\u043C\u044F\u0442\u0438: ${__srvCtx.mcache.size}, \u043A\u043B\u0443\u0431\u043E\u0432 \u0441 \u043A\u043E\u0434\u0430\u043C\u0438: ${Object.keys(__srvCtx.pgCodes.clubs).length}, \u0441\u0435\u0441\u0441\u0438\u0439: ${Object.keys(pgSessions).length})`);
    } else if (!isTest) {
      console.warn("\u26A0 PostgreSQL не задан — база хранится в файле data/db.json.");
    }
    load();
    if (usePg) {
      __srvCtx.db.sessions = pgSessions;
      __srvCtx.pgSyncCodes(__srvCtx.codeReg);
    }
    if (opts.preserveToken && opts.preserveSession) {
      __srvCtx.db.sessions = __srvCtx.db.sessions || {};
      __srvCtx.db.sessions[opts.preserveToken] = opts.preserveSession;
      if (usePg) {
        try {
          await __srvCtx.pgSaveSession(opts.preserveToken, opts.preserveSession);
        } catch (e: any) {
          console.error("PostgreSQL: сохранение текущей сессии при переподключении:", e?.message || e);
        }
      }
    }
    if (!opts.isBoot && typeof __srvCtx.invalidateAgg === "function") __srvCtx.invalidateAgg();
    if (usePg && __srvCtx.stabilityCtrl) {
      await __srvCtx.stabilityCtrl.syncFromPgOnReady();
    }
    return {
      ok: true,
      pgActive,
      pgRequired,
      pgError: pgLastError,
      hasDatabaseUrl: !!__srvCtx.HARDCODED.databaseUrl,
      databaseUrlMasked: __srvCtx.maskDatabaseUrl(__srvCtx.HARDCODED.databaseUrl)
    };
  };
  __srvCtx._dbReloadInFlight = run().finally(() => {
    __srvCtx._dbReloadInFlight = null;
  });
  return __srvCtx._dbReloadInFlight;
}
async function syncDatabaseWithSecretsIfChanged(req?: any) {
  if (process.env.NODE_ENV === "test") return;
  const currentUrl = __srvCtx.HARDCODED.databaseUrl;
  if (currentUrl !== lastAutoDbUrlAttempted) {
    await initOrReloadDatabaseStorage({ preserveToken: req?.tok, preserveSession: req?.sess });
  }
}
}
