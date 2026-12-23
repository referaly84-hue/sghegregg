// @ts-nocheck
// PG match/fixture helpers, Regions draw, club dossier, RPL pots, Open-Meteo weather/climate & foreign scouts
// Extracted from server.ts (114 top-level statements).

import { resolveWorldLocation } from "./server_camps_tournaments.ts";
import fs3 from "fs";
import path3 from "path";
import { fileURLToPath } from "url";

export function registerWeatherScoutsModule(__srvCtx: any) {
  Object.defineProperties(__srvCtx, {
    ALL_TEAMS_GEO: { enumerable: true, configurable: true, get: () => ALL_TEAMS_GEO },
    CLIMATE_DATA: { enumerable: true, configurable: true, get: () => CLIMATE_DATA },
    CUP_FINAL_VENUE: { enumerable: true, configurable: true, get: () => CUP_FINAL_VENUE },
    FNL_MAX_BUYER_REPUTATION: { enumerable: true, configurable: true, get: () => FNL_MAX_BUYER_REPUTATION },
    FOREIGN_CLUBS: { enumerable: true, configurable: true, get: () => FOREIGN_CLUBS },
    FOREIGN_FNL_CLUB_MATCH_GAP: { enumerable: true, configurable: true, get: () => FOREIGN_FNL_CLUB_MATCH_GAP },
    FOREIGN_FNL_LEAGUE_MATCH_GAP: { enumerable: true, configurable: true, get: () => FOREIGN_FNL_LEAGUE_MATCH_GAP },
    FOREIGN_LEAGUE_MATCH_GAP: { enumerable: true, configurable: true, get: () => FOREIGN_LEAGUE_MATCH_GAP },
    FOREIGN_RU_CLUB_MATCH_GAP: { enumerable: true, configurable: true, get: () => FOREIGN_RU_CLUB_MATCH_GAP },
    HARDCODED: { enumerable: true, configurable: true, get: () => HARDCODED },
    MAX_FOREIGN_AUTO_OFFERS_PER_SEASON: { enumerable: true, configurable: true, get: () => MAX_FOREIGN_AUTO_OFFERS_PER_SEASON },
    MAX_FOREIGN_FNL_AUTO_OFFERS_PER_SEASON: { enumerable: true, configurable: true, get: () => MAX_FOREIGN_FNL_AUTO_OFFERS_PER_SEASON },
    MAX_FOREIGN_FNL_PENDING_LEAGUE_WIDE: { enumerable: true, configurable: true, get: () => MAX_FOREIGN_FNL_PENDING_LEAGUE_WIDE },
    MAX_FOREIGN_OFFERS_PER_BUYER_SEASON: { enumerable: true, configurable: true, get: () => MAX_FOREIGN_OFFERS_PER_BUYER_SEASON },
    MAX_FOREIGN_OFFERS_PER_FNL_CLUB_SEASON: { enumerable: true, configurable: true, get: () => MAX_FOREIGN_OFFERS_PER_FNL_CLUB_SEASON },
    MAX_FOREIGN_OFFERS_PER_RU_CLUB_SEASON: { enumerable: true, configurable: true, get: () => MAX_FOREIGN_OFFERS_PER_RU_CLUB_SEASON },
    MAX_FOREIGN_PENDING_LEAGUE_WIDE: { enumerable: true, configurable: true, get: () => MAX_FOREIGN_PENDING_LEAGUE_WIDE },
    MAX_FOREIGN_PENDING_PER_BUYER: { enumerable: true, configurable: true, get: () => MAX_FOREIGN_PENDING_PER_BUYER },
    MAX_WATCHERS_PER_FNL_PLAYER: { enumerable: true, configurable: true, get: () => MAX_WATCHERS_PER_FNL_PLAYER },
    MAX_WATCHERS_PER_PLAYER: { enumerable: true, configurable: true, get: () => MAX_WATCHERS_PER_PLAYER },
    RPL_CLUB_DOSSIERS: { enumerable: true, configurable: true, get: () => RPL_CLUB_DOSSIERS },
    RUSSIAN_FIRST_NAMES: { enumerable: true, configurable: true, get: () => RUSSIAN_FIRST_NAMES },
    RUSSIAN_LAST_NAMES: { enumerable: true, configurable: true, get: () => RUSSIAN_LAST_NAMES },
    WARMUP_DIALOGUES: { enumerable: true, configurable: true, get: () => WARMUP_DIALOGUES },
    _secCache: { enumerable: true, configurable: true, get: () => _secCache, set: (v: any) => { _secCache = v; } },
    buildOfficialRplPots: { enumerable: true, configurable: true, get: () => buildOfficialRplPots },
    collectLegacy: { enumerable: true, configurable: true, get: () => collectLegacy },
    collectPlayerSeasonScoutProfile: { enumerable: true, configurable: true, get: () => collectPlayerSeasonScoutProfile },
    drawNextRegionsRound: { enumerable: true, configurable: true, get: () => drawNextRegionsRound },
    estimateForeignFeeMln: { enumerable: true, configurable: true, get: () => estimateForeignFeeMln },
    extractFlyeroKeyFromObj: { enumerable: true, configurable: true, get: () => extractFlyeroKeyFromObj },
    extractLinkniSellCodeFromObj: { enumerable: true, configurable: true, get: () => extractLinkniSellCodeFromObj },
    extractMgramKeyFromObj: { enumerable: true, configurable: true, get: () => extractMgramKeyFromObj },
    familyNamesOf: { enumerable: true, configurable: true, get: () => familyNamesOf },
    fetchRealMatchWeather: { enumerable: true, configurable: true, get: () => fetchRealMatchWeather },
    formatForeignLoanDurationLabel: { enumerable: true, configurable: true, get: () => formatForeignLoanDurationLabel },
    formatSeasonSummaryText: { enumerable: true, configurable: true, get: () => formatSeasonSummaryText },
    getClubDossier: { enumerable: true, configurable: true, get: () => getClubDossier },
    getClubLeagueContext: { enumerable: true, configurable: true, get: () => getClubLeagueContext },
    getDb: { enumerable: true, configurable: true, get: () => getDb, set: (v: any) => { getDb = v; } },
    getForeignPlayerMvMln: { enumerable: true, configurable: true, get: () => getForeignPlayerMvMln },
    getOrCreateCityClimate: { enumerable: true, configurable: true, get: () => getOrCreateCityClimate },
    getPresetCommentary: { enumerable: true, configurable: true, get: () => getPresetCommentary },
    getSeasonMatchCounts: { enumerable: true, configurable: true, get: () => getSeasonMatchCounts },
    initCup2026: { enumerable: true, configurable: true, get: () => initCup2026 },
    isReserveOrYouthName: { enumerable: true, configurable: true, get: () => isReserveOrYouthName },
    isValidRichWeather: { enumerable: true, configurable: true, get: () => isValidRichWeather },
    maskDatabaseUrl: { enumerable: true, configurable: true, get: () => maskDatabaseUrl },
    matchTimers: { enumerable: true, configurable: true, get: () => matchTimers },
    normalizeCityClimate: { enumerable: true, configurable: true, get: () => normalizeCityClimate },
    normalizeForeignLoanCode: { enumerable: true, configurable: true, get: () => normalizeForeignLoanCode },
    normalizeWatchClubs: { enumerable: true, configurable: true, get: () => normalizeWatchClubs },
    pendingMatches: { enumerable: true, configurable: true, get: () => pendingMatches },
    pgDeleteAllMatches: { enumerable: true, configurable: true, get: () => pgDeleteAllMatches },
    pgDeleteMatch: { enumerable: true, configurable: true, get: () => pgDeleteMatch },
    pgDeleteSession: { enumerable: true, configurable: true, get: () => pgDeleteSession },
    pgFetchMatch: { enumerable: true, configurable: true, get: () => pgFetchMatch },
    pgFlush: { enumerable: true, configurable: true, get: () => pgFlush },
    pgImportAll: { enumerable: true, configurable: true, get: () => pgImportAll },
    pgLoadCodes: { enumerable: true, configurable: true, get: () => pgLoadCodes },
    pgMarkFixtureSynced: { enumerable: true, configurable: true, get: () => pgMarkFixtureSynced },
    pgQueueMatch: { enumerable: true, configurable: true, get: () => pgQueueMatch },
    pgRefreshOwner: { enumerable: true, configurable: true, get: () => pgRefreshOwner },
    pgSaveSession: { enumerable: true, configurable: true, get: () => pgSaveSession },
    pgSyncCodes: { enumerable: true, configurable: true, get: () => pgSyncCodes },
    pgTryClaimFixture: { enumerable: true, configurable: true, get: () => pgTryClaimFixture },
    pgWriteFixtureNow: { enumerable: true, configurable: true, get: () => pgWriteFixtureNow },
    pgWriteMatchNow: { enumerable: true, configurable: true, get: () => pgWriteMatchNow },
    pushForeignScoutDecision: { enumerable: true, configurable: true, get: () => pushForeignScoutDecision },
    recalculateCupGroups: { enumerable: true, configurable: true, get: () => recalculateCupGroups },
    resolveFlyeroApiKey: { enumerable: true, configurable: true, get: () => resolveFlyeroApiKey },
    resolveForeignLoanMeta: { enumerable: true, configurable: true, get: () => resolveForeignLoanMeta },
    resolveLinkniSellCode: { enumerable: true, configurable: true, get: () => resolveLinkniSellCode },
    resolveMgramApiKey: { enumerable: true, configurable: true, get: () => resolveMgramApiKey },
    runImport: { enumerable: true, configurable: true, get: () => runImport },
    secList: { enumerable: true, configurable: true, get: () => secList },
    stateDirty: { enumerable: true, configurable: true, get: () => stateDirty, set: (v: any) => { stateDirty = v; } },
    stateRunning: { enumerable: true, configurable: true, get: () => stateRunning, set: (v: any) => { stateRunning = v; } },
    stateTimer: { enumerable: true, configurable: true, get: () => stateTimer, set: (v: any) => { stateTimer = v; } },
    syncWatchSummary: { enumerable: true, configurable: true, get: () => syncWatchSummary },
    syncedCodes: { enumerable: true, configurable: true, get: () => syncedCodes },
  });

var stateTimer = null;

var getDb = null;

var stateRunning = null;

var stateDirty = false;

var matchTimers = /* @__PURE__ */ new Map();

var pendingMatches = /* @__PURE__ */ new Map();

async function writeMatch(id, m) {
  await __srvCtx.q(
    `INSERT INTO matches (id, data, updated_at) VALUES ($1, $2::jsonb, now()) ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = now()`,
    [id, __srvCtx.jstr(m)]
  );
}

async function pgWriteMatchNow(id, m) {
  if (!__srvCtx.pgActive) return;
  const t = matchTimers.get(id);
  if (t) clearTimeout(t);
  matchTimers.delete(id);
  pendingMatches.delete(id);
  try {
    await writeMatch(id, m);
  } catch (e) {
    console.error("PostgreSQL: немедленная запись матча", id, e.message);
    pgQueueMatch(id, () => m);
  }
}

async function pgFetchMatch(id) {
  if (!__srvCtx.pgActive) return null;
  try {
    const r = await __srvCtx.q(`SELECT data FROM matches WHERE id = $1`, [id]);
    return r.rowCount ? r.rows[0].data : null;
  } catch {
    return null;
  }
}

var fixtureWriteChains = /* @__PURE__ */ new Map();

function pgMarkFixtureSynced(id, fObj, preJson?: string, prePos?: number) {
  try {
    const prev = __srvCtx.lastSynced.get("fixtures");
    if (!prev || (!fObj && preJson === void 0)) return;
    const oldEntry = prev.get(id);
    const pos = prePos !== void 0 ? prePos : (oldEntry ? oldEntry.pos : 0);
    const json = preJson !== void 0 ? preJson : __srvCtx.jstr(fObj);
    prev.set(id, { pos, json, h: __srvCtx.md5(pos + "|" + json) });
  } catch {
  }
}

async function pgWriteFixtureNow(id: string, fObj: any, posIdx?: number) {
  if (!__srvCtx.pgActive || !id || !fObj) return;
  const prev = __srvCtx.lastSynced.get("fixtures");
  const oldEntry = prev?.get(id);
  const pos = oldEntry ? oldEntry.pos : (Number.isFinite(Number(posIdx)) ? Number(posIdx) : 0);
  const json = __srvCtx.jstr(fObj);
  const run = async () => {
    try {
      await __srvCtx.q(
        `INSERT INTO fixtures (id, pos, data) VALUES ($1, $2, $3::jsonb)
         ON CONFLICT (id) DO UPDATE SET pos = EXCLUDED.pos, data = EXCLUDED.data`,
        [id, pos, json]
      );
      pgMarkFixtureSynced(id, fObj, json, pos);
    } catch (e: any) {
      console.error("PostgreSQL: немедленная запись fixture", id, e?.message || e);
      __srvCtx.saveNow?.(false, "fixtures");
    }
  };
  const chain = (fixtureWriteChains.get(id) || Promise.resolve()).catch(() => {}).then(run);
  fixtureWriteChains.set(id, chain);
  try {
    await chain;
  } finally {
    if (fixtureWriteChains.get(id) === chain) fixtureWriteChains.delete(id);
  }
}

async function pgTryClaimFixture(id, instanceId, opts: { allowStatuses?: string[]; staleMs?: number } = {}) {
  if (!__srvCtx.pgActive) return { claimed: true, remote: null };
  const allowStatuses = opts.allowStatuses || ["scheduled", "queued"];
  const staleMs = Number(opts.staleMs) || 18e4;
  const now = Date.now();
  const staleBefore = now - staleMs;
  try {
    const r = await __srvCtx.q(
      `UPDATE fixtures
       SET data = jsonb_set(
         jsonb_set(
           jsonb_set(data, '{status}', '"generating"'::jsonb),
           '{_ownerId}', to_jsonb($2::text)
         ),
         '{_ownerAt}', to_jsonb($3::bigint)
       )
       WHERE id = $1
         AND (
           (data->>'status') = ANY($4::text[])
           OR (
             (data->>'status') IN ('generating', 'live')
             AND (
               (data->>'_ownerId') = $2
               OR COALESCE(NULLIF(data->>'_ownerAt', '')::bigint, 0) < $5::bigint
             )
           )
         )
       RETURNING data`,
      [id, instanceId, now, allowStatuses, staleBefore]
    );
    if (r.rowCount > 0) return { claimed: true, remote: r.rows[0].data };
    const cur = await __srvCtx.q(`SELECT data FROM fixtures WHERE id = $1`, [id]);
    if (!cur.rowCount) return { claimed: true, remote: null };
    return { claimed: false, remote: cur.rows[0].data };
  } catch (e) {
    console.error("PostgreSQL: ошибка блокировки матча", id, e.message);
    return { claimed: true, remote: null };
  }
}

function pgRefreshOwner(id, instanceId) {
  if (!__srvCtx.pgActive) return;
  const now = Date.now();
  __srvCtx.q(
    `UPDATE fixtures SET data = jsonb_set(data, '{_ownerAt}', to_jsonb($3::bigint)) WHERE id = $1 AND (data->>'_ownerId') = $2`,
    [id, instanceId, now]
  ).catch(() => {
  });
}

function pgQueueMatch(id, get) {
  if (!__srvCtx.pgActive) return;
  pendingMatches.set(id, get);
  if (matchTimers.has(id)) return;
  matchTimers.set(id, setTimeout(async () => {
    matchTimers.delete(id);
    const g = pendingMatches.get(id);
    pendingMatches.delete(id);
    if (!g) return;
    try {
      await writeMatch(id, g());
    } catch (e) {
      console.error("PostgreSQL: запись матча", id, e.message, "— повторю");
      if (!pendingMatches.has(id)) {
        pendingMatches.set(id, g);
        matchTimers.set(id, setTimeout(() => {
          matchTimers.delete(id);
          pgQueueMatch(id, g);
        }, 5e3));
      }
    }
  }, 2e3));
}

async function pgDeleteMatch(id) {
  if (!__srvCtx.pgActive) return;
  const t = matchTimers.get(id);
  if (t) clearTimeout(t);
  matchTimers.delete(id);
  pendingMatches.delete(id);
  try {
    await __srvCtx.q(`DELETE FROM matches WHERE id = $1`, [id]);
  } catch (e) {
    console.error("PostgreSQL: удаление матча:", e.message);
  }
}

async function pgDeleteAllMatches() {
  if (!__srvCtx.pgActive) return;
  for (const t of matchTimers.values()) clearTimeout(t);
  matchTimers.clear();
  pendingMatches.clear();
  try {
    await __srvCtx.q(`DELETE FROM matches`);
  } catch (e) {
    console.error("PostgreSQL: \u043E\u0447\u0438\u0441\u0442\u043A\u0430 \u043C\u0430\u0442\u0447\u0435\u0439:", e.message);
  }
}

async function pgSaveSession(token, s) {
  if (!__srvCtx.pgActive) {
    if (__srvCtx.pgRequired) throw new Error("PostgreSQL недоступен — сессия не сохранена");
    return false;
  }
  await __srvCtx.q(
    `INSERT INTO sessions (token, data, at) VALUES ($1, $2::jsonb, $3) ON CONFLICT (token) DO UPDATE SET data = EXCLUDED.data, at = EXCLUDED.at`,
    [token, __srvCtx.jstr(s), Number(s?.at) || Date.now()]
  );
  return true;
}

async function pgDeleteSession(token) {
  if (!__srvCtx.pgActive) {
    if (__srvCtx.pgRequired) throw new Error("PostgreSQL недоступен — сессия не удалена");
    return false;
  }
  await __srvCtx.q(`DELETE FROM sessions WHERE token = $1`, [token]);
  return true;
}

var syncedCodes = { admin: void 0, clubs: /* @__PURE__ */ new Map() };

async function pgLoadCodes() {
  const reg = { clubs: {} };
  const a = await __srvCtx.q(`SELECT value FROM meta WHERE key = 'admin_code'`);
  if (a.rowCount) reg.admin = String(a.rows[0].value);
  const r = await __srvCtx.q(`SELECT name, code FROM club_codes`);
  for (const row of r.rows) reg.clubs[row.name] = row.code;
  syncedCodes.admin = reg.admin;
  syncedCodes.clubs = new Map(Object.entries(reg.clubs));
  return reg;
}

async function writeCodes(admin2, clubs) {
  const names = Object.keys(clubs);
  for (let i = 0; i < names.length; i += __srvCtx.CHUNK_ROWS) {
    const part = names.slice(i, i + __srvCtx.CHUNK_ROWS);
    await __srvCtx.q(
      `INSERT INTO club_codes (name, code) SELECT * FROM unnest($1::text[], $2::text[]) ON CONFLICT (name) DO UPDATE SET code = EXCLUDED.code`,
      [part, part.map((n) => clubs[n])]
    );
  }
  if (admin2) await __srvCtx.q(`INSERT INTO meta (key, value) VALUES ('admin_code', $1::jsonb) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`, [JSON.stringify(admin2)]);
}

function pgSyncCodes(reg) {
  if (!__srvCtx.pgActive) return;
  const changed = {};
  for (const [n, c] of Object.entries(reg.clubs)) if (syncedCodes.clubs.get(n) !== c) changed[n] = c;
  const adminChanged = !!reg.admin && reg.admin !== syncedCodes.admin;
  if (!Object.keys(changed).length && !adminChanged) return;
  for (const [n, c] of Object.entries(changed)) syncedCodes.clubs.set(n, c);
  if (adminChanged) syncedCodes.admin = reg.admin;
  writeCodes(adminChanged ? reg.admin : void 0, changed).catch((e) => console.error("PostgreSQL: \u0437\u0430\u043F\u0438\u0441\u044C \u043A\u043E\u0434\u043E\u0432:", e.message));
}

async function pgImportAll(d) {
  d.db._savedAt = Number(d.db._savedAt) || Date.now();
  await __srvCtx.syncState(d.db, true);
  let nm = 0;
  const c = await __srvCtx.pool.connect();
  try {
    await c.query("BEGIN");
    await c.query("DELETE FROM matches");
    await c.query("DELETE FROM sessions");
    await c.query("DELETE FROM club_codes");
    await c.query("COMMIT");
  } catch (e) {
    await c.query("ROLLBACK").catch(() => {
    });
    throw e;
  } finally {
    c.release();
  }
  for (const [id, m] of d.matches) {
    await writeMatch(id, m);
    nm++;
  }
  for (const [tok, s] of Object.entries(d.sessions || {})) {
    await __srvCtx.q(`INSERT INTO sessions (token, data, at) VALUES ($1, $2::jsonb, $3) ON CONFLICT (token) DO UPDATE SET data = EXCLUDED.data`, [tok, __srvCtx.jstr(s), Number(s?.at) || 0]);
  }
  await writeCodes(d.codes?.admin, d.codes?.clubs || {});
  await __srvCtx.q(`INSERT INTO meta (key, value) VALUES ('imported_from', $1::jsonb) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`, [JSON.stringify({ source: d.source, at: (/* @__PURE__ */ new Date()).toISOString() })]);
  const rows = {};
  for (const [t, s] of __srvCtx.rowsOf(d.db)) rows[t] = s.size;
  return { rows, matches: nm, codes: Object.keys(d.codes?.clubs || {}).length, sessions: Object.keys(d.sessions || {}).length };
}

async function pgFlush(get) {
  if (!__srvCtx.pgActive) return;
  try {
    if (stateTimer) {
      clearTimeout(stateTimer);
      stateTimer = null;
    }
    if (fixtureWriteChains.size) {
      await Promise.allSettled(Array.from(fixtureWriteChains.values()));
    }
    if (stateRunning) await stateRunning;
    const g = get || getDb;
    if (g) await __srvCtx.syncState(g());
    for (const t of matchTimers.values()) clearTimeout(t);
    matchTimers.clear();
    for (const [id, g2] of [...pendingMatches]) {
      pendingMatches.delete(id);
      await writeMatch(id, g2());
    }
  } catch (e) {
    console.error("PostgreSQL: \u0444\u0438\u043D\u0430\u043B\u044C\u043D\u0430\u044F \u0437\u0430\u043F\u0438\u0441\u044C:", e.message);
  }
}

function readJson(file) {
  try {
    return JSON.parse(fs2.readFileSync(file, "utf8"));
  } catch {
    return null;
  }
}

function readMatchDir(dir) {
  const out = /* @__PURE__ */ new Map();
  let files = [];
  try {
    files = fs2.readdirSync(dir);
  } catch {
    return out;
  }
  for (const f of files) {
    if (!f.endsWith(".json")) continue;
    const m = readJson(path2.join(dir, f));
    if (m) out.set(f.slice(0, -5), m);
  }
  return out;
}

async function collectLegacy(opts) {
  const useFiles = opts.useFiles !== false;
  if (!useFiles) return null;
  const db2 = readJson(path2.join(opts.dataDir, "db.json"));
  if (!db2) return null;
  const matches = readMatchDir(path2.join(opts.dataDir, "matches"));
  const localCodesRaw = readJson(opts.codesFile);
  const codes = {
    admin: localCodesRaw?.admin,
    clubs: localCodesRaw?.clubs && typeof localCodesRaw.clubs === "object" ? localCodesRaw.clubs : {}
  };
  const sessions = db2?.sessions && typeof db2.sessions === "object" ? db2.sessions : {};
  return { db: db2, matches, codes, sessions, source: "\u043B\u043E\u043A\u0430\u043B\u044C\u043D\u044B\u0439 data/db.json" };
}

function runImport(db2, parsed, options) {
  const errors = [];
  let count = 0;
  const clubs = parsed?.clubs || [];
  for (const c of clubs) {
    count += (c.players || []).length;
  }
  return { imported: count, errors };
}

var CUP_FINAL_VENUE = "\u041B\u0443\u0436\u043D\u0438\u043A\u0438 (\u041C\u043E\u0441\u043A\u0432\u0430)";

function initCup2026(season, rplTeams, fnlTeams, secondLeagueTeams, mediaTeams, uidFn, options) {
  const calBase = options?.calBase || "2026-07-18";
  const defaultRegOffsets = [3, 17, 31, 66, 94, 115];
  const regWeeks = Array.isArray(options?.regWeeks) && options.regWeeks.length >= 6
    ? options.regWeeks
    : defaultRegOffsets.map((off) => ({
        tue: __srvCtx.addDays(calBase, off),
        wed: __srvCtx.addDays(calBase, off + 1),
        thu: __srvCtx.addDays(calBase, off + 2)
      }));
  const defaultRplOffsets = [10, 24, 38, 66, 94, 108];
  const rplWeeks = Array.isArray(options?.rplWeeks) && options.rplWeeks.length >= 6
    ? options.rplWeeks
    : defaultRplOffsets.map((off) => ({
        tue: __srvCtx.addDays(calBase, off),
        wed: __srvCtx.addDays(calBase, off + 1),
        thu: __srvCtx.addDays(calBase, off + 2)
      }));

  const groups = { A: [], B: [], C: [], D: [] };
  const rplGroups = {};
  const rpl = __srvCtx.shuffle(rplTeams || [], Math.random);
  const keys = ["A", "B", "C", "D"];
  rpl.forEach((t, i) => {
    const gKey = keys[i % 4];
    groups[gKey].push({
      id: t.id,
      name: t.name,
      logo: t.logo,
      p: 0,
      w: 0,
      wp: 0,
      lp: 0,
      d: 0,
      l: 0,
      gf: 0,
      ga: 0,
      gd: 0,
      pts: 0
    });
  });
  for (const gid of keys) {
    const gTeams = groups[gid].map((x) => x.id);
    rplGroups[gid] = {
      id: gid,
      name: `Группа ${gid}`,
      teams: gTeams,
      table: groups[gid].map((x, idx) => ({
        id: x.id,
        name: x.name,
        logo: x.logo || "",
        pos: idx + 1,
        p: 0,
        w: 0,
        wp: 0,
        lp: 0,
        d: 0,
        l: 0,
        gf: 0,
        ga: 0,
        gd: 0,
        pts: 0,
        zone: idx < 2 ? "top" : idx === 2 ? "playoff" : "bad",
        zoneLabel: idx < 2 ? "1/8 Пути РПЛ" : idx === 2 ? "В Путь регионов" : "Вылет из турнира"
      }))
    };
  }

  const fixtures = [];
  if (!options?.skipFixtures && typeof uidFn === "function") {
    const groupRoundPairs = [
      [[0, 1], [2, 3]],
      [[0, 2], [3, 1]],
      [[3, 0], [1, 2]],
      [[1, 0], [3, 2]],
      [[2, 0], [1, 3]],
      [[0, 3], [2, 1]]
    ];
    for (let rIdx = 0; rIdx < 6; rIdx++) {
      const dates = rplWeeks[rIdx] || rplWeeks[rplWeeks.length - 1];
      const roundMatches = [];
      for (const gid of keys) {
        const gIds = rplGroups[gid].teams;
        if (gIds.length < 4) continue;
        for (const [hi, ai] of groupRoundPairs[rIdx]) {
          roundMatches.push({ home: gIds[hi], away: gIds[ai], gid });
        }
      }
      const slotSchedule = [
        { date: dates.tue, time: "17:30" },
        { date: dates.tue, time: "20:00" },
        { date: dates.wed, time: "15:00" },
        { date: dates.wed, time: "17:30" },
        { date: dates.wed, time: "19:30" },
        { date: dates.wed, time: "20:45" },
        { date: dates.thu, time: "17:30" },
        { date: dates.thu, time: "20:00" }
      ];
      roundMatches.forEach((m, slotIdx) => {
        const sc = slotSchedule[slotIdx] || { date: dates.wed, time: "18:00" };
        fixtures.push({
          id: uidFn(),
          season,
          comp: "cup",
          cupPath: "rpl_group",
          groupId: m.gid,
          round: rIdx + 1,
          label: `Путь РПЛ · ${rIdx + 1}-й тур`,
          date: sc.date,
          time: sc.time,
          home: m.home,
          away: m.away,
          status: "scheduled",
          hg: null,
          ag: null,
          pos: 0
        });
      });
    }

    const mediaPool = __srvCtx.shuffle([...(mediaTeams || [])], Math.random);
    const lowSecondPool = __srvCtx.shuffle(
      (secondLeagueTeams || []).filter((t) => String(t.comp || "").startsWith("2lb") || t.comp === "2la_silver"),
      Math.random
    );
    const r1PairsCount = Math.min(8, mediaPool.length, lowSecondPool.length);
    const r1Dates = regWeeks[0];
    for (let i = 0; i < r1PairsCount; i++) {
      const mTeam = mediaPool[i];
      const sTeam = lowSecondPool[i];
      const slot = i % 3;
      fixtures.push({
        id: uidFn(),
        season,
        comp: "cup",
        cupPath: "regions_qual",
        qualRound: 1,
        round: 101,
        label: "Путь регионов · 1-й отборочный раунд",
        date: slot === 0 ? r1Dates.tue : slot === 1 ? r1Dates.wed : r1Dates.thu,
        time: ["14:00", "16:30", "18:30", "20:00"][i % 4],
        home: i % 2 === 0 ? mTeam.id : sTeam.id,
        away: i % 2 === 0 ? sTeam.id : mTeam.id,
        status: "scheduled",
        hg: null,
        ag: null,
        pos: 0
      });
    }
  }

  const r1Count = fixtures.filter((f) => f.cupPath === "regions_qual" && f.qualRound === 1).length;
  const cupState = {
    season,
    format: "rpl_and_regions",
    stage: "groups",
    calBase,
    rplWeeks,
    regWeeks,
    finalVenue: CUP_FINAL_VENUE,
    groups,
    rplGroups,
    playoffRpl: {},
    regionsQualRounds: r1Count > 0 ? [{ round: 1, label: "Путь регионов · 1-й отборочный раунд", matchesCount: r1Count, completed: false }] : [],
    regionsRounds: r1Count > 0 ? [{ round: 1, label: "Путь регионов · 1-й отборочный раунд", matchesCount: r1Count, completed: false }] : []
  };
  return { cupState, fixtures };
}

function recalculateCupGroups(cupState: any, fixtures: any[]) {
  if (!cupState || !Array.isArray(fixtures)) return;
  const targetSeason = cupState.season || null;
  const isGroupStageCupFixture = (f: any) => {
    if (!f || f.comp !== "cup" || f.status !== "done") return false;
    if (targetSeason && f.season && f.season !== targetSeason) return false;
    if (f.cupPath === "rpl_group") return true;
    if (!f.cupPath && !f.cupStage && !f.qualRound) {
      if (f.groupId && ["A", "B", "C", "D"].includes(String(f.groupId))) return true;
      if (f.round != null && Number(f.round) >= 1 && Number(f.round) <= 6) return true;
      if (/^\u0413\u0440\u0443\u043F\u043F\u0430\s+[A-D]$/i.test(String(f.stage || ""))) return true;
    }
    return false;
  };
  const groupDoneFx = fixtures.filter(isGroupStageCupFixture);
  const applyMatchResult = (h: any, a: any, f: any) => {
    if (f.tech?.both) {
      h.p++;
      a.p++;
      h.l++;
      a.l++;
      return;
    }
    const hg = Number(f.hg) || 0;
    const ag = Number(f.ag) || 0;
    h.p++;
    a.p++;
    h.gf += hg;
    h.ga += ag;
    a.gf += ag;
    a.ga += hg;
    if (hg > ag) {
      h.w++;
      h.pts += 3;
      a.l++;
    } else if (hg < ag) {
      a.w++;
      a.pts += 3;
      h.l++;
    } else if (f.pen) {
      const homeWonPen = f.pen.winner === "home" || (f.pen.winner !== "away" && Number(f.pen.hg) > Number(f.pen.ag));
      if (homeWonPen) {
        h.wp = (h.wp || 0) + 1;
        h.pts += 2;
        a.lp = (a.lp || 0) + 1;
        a.pts += 1;
      } else {
        a.wp = (a.wp || 0) + 1;
        a.pts += 2;
        h.lp = (h.lp || 0) + 1;
        h.pts += 1;
      }
    } else {
      h.d++;
      a.d++;
      h.pts += 1;
      a.pts += 1;
    }
  };
  const sortGroupRows = (rows: any[], groupMatches: any[]) => {
    const h2hStats = (tiedIds: Set<string>) => {
      const map = new Map<string, { pts: number; wins: number; gd: number; gf: number; games: number }>();
      for (const id of tiedIds) map.set(id, { pts: 0, wins: 0, gd: 0, gf: 0, games: 0 });
      for (const f of groupMatches) {
        if (!tiedIds.has(f.home) || !tiedIds.has(f.away)) continue;
        const h = map.get(f.home)!;
        const a = map.get(f.away)!;
        h.games++;
        a.games++;
        if (f.tech?.both) continue;
        const hg = Number(f.hg) || 0;
        const ag = Number(f.ag) || 0;
        h.gf += hg;
        h.gd += hg - ag;
        a.gf += ag;
        a.gd += ag - hg;
        if (hg > ag) {
          h.pts += 3;
          h.wins++;
        } else if (hg < ag) {
          a.pts += 3;
          a.wins++;
        } else if (f.pen) {
          const homeWonPen = f.pen.winner === "home" || (f.pen.winner !== "away" && Number(f.pen.hg) > Number(f.pen.ag));
          if (homeWonPen) {
            h.pts += 2;
            h.wins++;
            a.pts += 1;
          } else {
            a.pts += 2;
            a.wins++;
            h.pts += 1;
          }
        } else {
          h.pts += 1;
          a.pts += 1;
        }
      }
      return map;
    };
    const ptsCounts = new Map<number, Set<string>>();
    for (const r of rows) {
      if (!ptsCounts.has(r.pts)) ptsCounts.set(r.pts, new Set());
      ptsCounts.get(r.pts)!.add(r.id);
    }
    const h2hByPts = new Map<number, Map<string, { pts: number; wins: number; gd: number; gf: number; games: number }>>();
    for (const [pts, ids] of ptsCounts.entries()) {
      if (ids.size > 1) h2hByPts.set(pts, h2hStats(ids));
    }
    rows.sort((a, b) => {
      if (b.pts !== a.pts) return b.pts - a.pts;
      const h2h = h2hByPts.get(a.pts);
      if (h2h) {
        const ha = h2h.get(a.id);
        const hb = h2h.get(b.id);
        if (ha && hb && ha.games > 0 && hb.games > 0) {
          if (hb.pts !== ha.pts) return hb.pts - ha.pts;
          if (hb.wins !== ha.wins) return hb.wins - ha.wins;
          if (hb.gd !== ha.gd) return hb.gd - ha.gd;
          if (hb.gf !== ha.gf) return hb.gf - ha.gf;
        }
      }
      const aWins = (a.w || 0) + (a.wp || 0);
      const bWins = (b.w || 0) + (b.wp || 0);
      if (bWins !== aWins) return bWins - aWins;
      if ((b.w || 0) !== (a.w || 0)) return (b.w || 0) - (a.w || 0);
      const aGd = a.gf - a.ga;
      const bGd = b.gf - b.ga;
      if (bGd !== aGd) return bGd - aGd;
      if (b.gf !== a.gf) return b.gf - a.gf;
      return String(a.name || "").localeCompare(String(b.name || ""), "ru");
    });
  };
  if (cupState.rplGroups && typeof cupState.rplGroups === "object") {
    for (const [gid, g] of Object.entries(cupState.rplGroups as Record<string, any>)) {
      if (!g || typeof g !== "object") continue;
      const prevById = new Map<string, any>();
      if (Array.isArray(g.table)) {
        for (const r of g.table) {
          if (r?.id) prevById.set(r.id, r);
        }
      }
      const rawTeams = Array.isArray(g.teams) && g.teams.length
        ? g.teams
        : Array.isArray(g.table) ? g.table.map((r: any) => r.id) : [];
      const teamIds = rawTeams.map((item: any) => typeof item === "string" ? item : item?.id).filter(Boolean);
      if (!teamIds.length) continue;
      const rowsById = new Map<string, any>();
      teamIds.forEach((tid: string, idx: number) => {
        const prev = prevById.get(tid);
        const tObj = typeof __srvCtx.team === "function" ? __srvCtx.team(tid) : null;
        rowsById.set(tid, {
          id: tid,
          name: tObj?.name || prev?.name || tid,
          logo: (typeof __srvCtx.teamLogo === "function" ? __srvCtx.teamLogo(tid) : "") || prev?.logo || "",
          pos: idx + 1,
          p: 0,
          w: 0,
          wp: 0,
          lp: 0,
          d: 0,
          l: 0,
          gf: 0,
          ga: 0,
          gd: 0,
          pts: 0,
          zone: idx < 2 ? "top" : idx === 2 ? "playoff" : "bad",
          zoneLabel: idx < 2 ? "1/8 \u041F\u0443\u0442\u0438 \u0420\u041F\u041B" : idx === 2 ? "\u0412 \u041F\u0443\u0442\u044C \u0440\u0435\u0433\u0438\u043E\u043D\u043E\u0432" : "\u0412\u044B\u043B\u0435\u0442 \u0438\u0437 \u0442\u0443\u0440\u043D\u0438\u0440\u0430"
        });
      });
      const groupMatches: any[] = [];
      for (const f of groupDoneFx) {
        if (f.groupId && f.groupId !== gid) continue;
        const h = rowsById.get(f.home);
        const a = rowsById.get(f.away);
        if (h && a) {
          groupMatches.push(f);
          applyMatchResult(h, a, f);
        }
      }
      const rows = [...rowsById.values()];
      sortGroupRows(rows, groupMatches);
      rows.forEach((r, idx) => {
        r.pos = idx + 1;
        r.gd = r.gf - r.ga;
        r.zone = idx < 2 ? "top" : idx === 2 ? "playoff" : "bad";
        r.zoneLabel = idx < 2 ? "1/8 \u041F\u0443\u0442\u0438 \u0420\u041F\u041B" : idx === 2 ? "\u0412 \u041F\u0443\u0442\u044C \u0440\u0435\u0433\u0438\u043E\u043D\u043E\u0432" : "\u0412\u044B\u043B\u0435\u0442 \u0438\u0437 \u0442\u0443\u0440\u043D\u0438\u0440\u0430";
      });
      g.table = rows;
    }
  }
  if (cupState.groups && typeof cupState.groups === "object") {
    for (const [gid, group] of Object.entries(cupState.groups as Record<string, any>)) {
      if (!Array.isArray(group)) continue;
      for (const t of group) {
        t.p = 0;
        t.w = 0;
        t.wp = 0;
        t.lp = 0;
        t.d = 0;
        t.l = 0;
        t.gf = 0;
        t.ga = 0;
        t.gd = 0;
        t.pts = 0;
      }
      const groupMatches: any[] = [];
      for (const f of groupDoneFx) {
        if (f.groupId && f.groupId !== gid) continue;
        const hTeam = group.find((x) => x.id === f.home);
        const aTeam = group.find((x) => x.id === f.away);
        if (hTeam && aTeam) {
          groupMatches.push(f);
          applyMatchResult(hTeam, aTeam, f);
        }
      }
      sortGroupRows(group, groupMatches);
      group.forEach((t, idx) => {
        t.pos = idx + 1;
        t.gd = t.gf - t.ga;
      });
    }
  }
}

function drawNextRegionsRound(cupState: any, roundNumber: number, roundFx: any[] = [], uidFn: () => string = __srvCtx.uid, ctx: any = {}) {
  const nextRound = Number(roundNumber) + 1;
  if (!cupState || nextRound < 2 || nextRound > 6) return [];

  const allTeams: any[] = Array.isArray(ctx.teams)
    ? ctx.teams
    : typeof __srvCtx.db !== "undefined" && Array.isArray(__srvCtx.db.teams) ? __srvCtx.db.teams : [];
  const teamById = new Map<string, any>();
  for (const t of allTeams) if (t?.id) teamById.set(t.id, t);

  const seasonFxList: any[] = Array.isArray(ctx.seasonFx)
    ? ctx.seasonFx
    : typeof __srvCtx.seasonFx === "function" ? __srvCtx.seasonFx() : [];

  const alreadyEntered = new Set<string>();
  for (const f of [...seasonFxList, ...(roundFx || [])]) {
    if (f && f.comp === "cup" && (f.cupPath === "regions_qual" || (f.qualRound && f.qualRound >= 1 && f.qualRound <= 6))) {
      if (f.home) alreadyEntered.add(f.home);
      if (f.away) alreadyEntered.add(f.away);
    }
  }

  const resolveWinnerId = (f: any): string | null => {
    if (!f) return null;
    if (f.tech?.winner === "home") return f.home;
    if (f.tech?.winner === "away") return f.away;
    const hg = Number(f.hg);
    const ag = Number(f.ag);
    if (Number.isFinite(hg) && Number.isFinite(ag)) {
      if (hg > ag) return f.home;
      if (ag > hg) return f.away;
    }
    if (f.pen) {
      if (f.pen.winner === "home") return f.home;
      if (f.pen.winner === "away") return f.away;
      const ph = Number(f.pen.hg);
      const pa = Number(f.pen.ag);
      if (Number.isFinite(ph) && Number.isFinite(pa) && ph !== pa) return ph > pa ? f.home : f.away;
    }
    return f.home || f.away || null;
  };

  const winners: string[] = [];
  const winnerSet = new Set<string>();
  for (const f of roundFx || []) {
    const wId = resolveWinnerId(f);
    if (wId && !winnerSet.has(wId)) {
      winnerSet.add(wId);
      winners.push(wId);
    }
  }
  if (!winners.length) return [];

  const unused = allTeams.filter((t) => t?.id && !alreadyEntered.has(t.id) && t.comp !== "rpl");
  const unusedFnl = __srvCtx.shuffle(unused.filter((t) => t.comp === "fnl"), Math.random);
  const unused2laGold = __srvCtx.shuffle(unused.filter((t) => t.comp === "2la_gold"), Math.random);
  const unused2laSilver = __srvCtx.shuffle(unused.filter((t) => t.comp === "2la_silver"), Math.random);
  const unused2lb = __srvCtx.shuffle(unused.filter((t) => String(t.comp || "").startsWith("2lb")), Math.random);
  const unusedMedia = __srvCtx.shuffle(unused.filter((t) => t.comp === "media" || t.comp === "media_div2"), Math.random);

  const entrants: any[] = [];
  const takeFromPools = (pools: any[][], count: number) => {
    for (const pool of pools) {
      while (entrants.length < count && pool.length > 0) {
        const picked = pool.shift();
        if (picked && !alreadyEntered.has(picked.id) && !winnerSet.has(picked.id)) {
          alreadyEntered.add(picked.id);
          entrants.push(picked);
        }
      }
    }
  };

  if (nextRound === 2) {
    // 8 R1 winners + 28 lower-tier clubs = 36 -> 18 R2 winners
    const targetR4Total = Math.max(16, Math.min(32, unusedFnl.length + 14));
    const targetR3Winners = Math.max(2, targetR4Total - unusedFnl.length);
    const targetR3Total = targetR3Winners * 2;
    const reservedR3 = Math.min(unused2laGold.length, Math.max(0, targetR3Total - 2));
    const targetR2Winners = Math.max(1, targetR3Total - reservedR3);
    const targetR2Total = targetR2Winners * 2;
    const needed = Math.max(winners.length % 2, targetR2Total - winners.length);
    takeFromPools([unused2lb, unused2laSilver, unusedMedia], needed);
  } else if (nextRound === 3) {
    // 18 R2 winners + 10 2LA Gold clubs = 28 -> 14 R3 winners
    const targetR4Total = Math.max(16, Math.min(32, unusedFnl.length + 14));
    const targetR3Winners = Math.max(2, targetR4Total - unusedFnl.length);
    const targetR3Total = targetR3Winners * 2;
    const needed = Math.max(winners.length % 2, targetR3Total - winners.length);
    takeFromPools([unused2laGold, unused2laSilver, unused2lb, unusedMedia], needed);
  } else if (nextRound === 4) {
    // 14 R3 winners + all 18 FNL clubs = 32 -> 16 R4 winners
    takeFromPools([unusedFnl], unusedFnl.length);
    if ((winners.length + entrants.length) % 2 === 1) {
      takeFromPools([unused2laGold, unused2laSilver, unused2lb, unusedMedia], entrants.length + 1);
    }
  } else if (nextRound === 5 || nextRound === 6) {
    // R5: 16 -> 8 matches -> 8 winners; R6: 8 -> 4 matches -> 4 winners for Spring 1/8 vs RPL 3rd place
    if (winners.length % 2 === 1) {
      takeFromPools([unused2laGold, unused2laSilver, unused2lb, unusedFnl, unusedMedia], 1);
    }
  }

  let participants = [...winners, ...entrants.map((t) => t.id)];
  if (participants.length % 2 === 1) participants.pop();
  if (participants.length < 2) return [];

  // Mix shuffled winners and entrants so fresh entrants pair smoothly with round winners when possible
  const shufW = __srvCtx.shuffle([...winners], Math.random);
  const shufE = __srvCtx.shuffle(entrants.map((t) => t.id), Math.random);
  const pairs: Array<[string, string]> = [];
  while (shufW.length > 0 && shufE.length > 0) {
    pairs.push([shufW.shift()!, shufE.shift()!]);
  }
  const leftovers = __srvCtx.shuffle([...shufW, ...shufE], Math.random);
  for (let i = 0; i + 1 < leftovers.length; i += 2) {
    pairs.push([leftovers[i], leftovers[i + 1]]);
  }

  const tierRank = (tid: string) => {
    const c = String(teamById.get(tid)?.comp || "");
    if (c === "media_div2") return 1;
    if (c === "media") return 2;
    if (c.startsWith("2lb")) return 3;
    if (c === "2la_silver") return 4;
    if (c === "2la_gold") return 5;
    if (c === "fnl") return 6;
    return 7;
  };

  const regOffsets = [3, 17, 31, 66, 94, 115];
  const baseDate = cupState.calBase || "2026-07-18";
  const off = regOffsets[nextRound - 1] ?? (3 + (nextRound - 1) * 21);
  const regDates = cupState.regWeeks?.[nextRound - 1] || {
    tue: __srvCtx.addDays(baseDate, off),
    wed: __srvCtx.addDays(baseDate, off + 1),
    thu: __srvCtx.addDays(baseDate, off + 2)
  };
  const label = `Путь регионов · ${nextRound}-й отборочный раунд`;
  const targetSeason = cupState.season || ctx.season || (typeof __srvCtx.S === "function" ? __srvCtx.S() : "2026/27");
  const times = ["14:00", "16:30", "18:30", "20:00"];

  const newFixtures = pairs.map(([aId, bId], idx) => {
    const ra = tierRank(aId);
    const rb = tierRank(bId);
    let home = aId;
    let away = bId;
    if (rb < ra) {
      home = bId;
      away = aId;
    } else if (ra === rb && idx % 2 === 1) {
      home = bId;
      away = aId;
    }
    const slot = idx % 3;
    const rawDate = slot === 0 ? regDates.tue : slot === 1 ? regDates.wed : regDates.thu;
    const resolvedDate = typeof ctx.pickDate === "function" ? ctx.pickDate(rawDate, targetSeason) : rawDate;
    return {
      id: typeof uidFn === "function" ? uidFn() : __srvCtx.uid(),
      season: targetSeason,
      comp: "cup",
      cupPath: "regions_qual",
      qualRound: nextRound,
      round: 100 + nextRound,
      label,
      date: resolvedDate,
      time: times[idx % times.length],
      home,
      away,
      status: "scheduled",
      hg: null,
      ag: null,
      pos: 0
    };
  });

  if (!Array.isArray(cupState.regionsQualRounds)) cupState.regionsQualRounds = [];
  if (!Array.isArray(cupState.regionsRounds)) cupState.regionsRounds = [];
  const syncRoundMeta = (arr: any[], rNum: number, rLabel: string, count: number, completed: boolean) => {
    const existing = arr.find((x) => Number(x.round) === rNum);
    if (existing) {
      existing.label = rLabel;
      existing.matchesCount = count;
      existing.completed = completed;
    } else {
      arr.push({ round: rNum, label: rLabel, matchesCount: count, completed });
    }
    arr.sort((a, b) => Number(a.round) - Number(b.round));
  };
  const prevLabel = `Путь регионов · ${roundNumber}-й отборочный раунд`;
  syncRoundMeta(cupState.regionsQualRounds, roundNumber, prevLabel, roundFx.length, true);
  syncRoundMeta(cupState.regionsRounds, roundNumber, prevLabel, roundFx.length, true);
  syncRoundMeta(cupState.regionsQualRounds, nextRound, label, newFixtures.length, false);
  syncRoundMeta(cupState.regionsRounds, nextRound, label, newFixtures.length, false);

  return newFixtures;
}

var RPL_CLUB_DOSSIERS = {
  "\u0437\u0435\u043D\u0438\u0442": {
    id: "zenit",
    name: "\u0417\u0435\u043D\u0438\u0442",
    city: "\u0421\u0430\u043D\u043A\u0442-\u041F\u0435\u0442\u0435\u0440\u0431\u0443\u0440\u0433",
    coach: "\u0421\u0435\u0440\u0433\u0435\u0439 \u0421\u0435\u043C\u0430\u043A",
    formation: "4-3-3 / 4-2-3-1",
    pot: 1,
    stars: ["\u0412\u0435\u043D\u0434\u0435\u043B", "\u041A\u043B\u0430\u0443\u0434\u0438\u043D\u044C\u043E", "\u041C\u0430\u0442\u0435\u043E \u041A\u0430\u0441\u0441\u044C\u0435\u0440\u0440\u0430", "\u0414\u0443\u0433\u043B\u0430\u0441 \u0421\u0430\u043D\u0442\u043E\u0441", "\u0412\u0438\u043B\u044C\u043C\u0430\u0440 \u0411\u0430\u0440\u0440\u0438\u043E\u0441"],
    strengths: ["\u041A\u043E\u043B\u043E\u0441\u0441\u0430\u043B\u044C\u043D\u0430\u044F \u0433\u043B\u0443\u0431\u0438\u043D\u0430 \u0441\u043E\u0441\u0442\u0430\u0432\u0430 \u043D\u0430 \u0434\u0432\u0443\u0445 \u0444\u0440\u043E\u043D\u0442\u0430\u0445", "\u0412\u044B\u0441\u043E\u0447\u0430\u0439\u0448\u0435\u0435 \u0438\u043D\u0434\u0438\u0432\u0438\u0434\u0443\u0430\u043B\u044C\u043D\u043E\u0435 \u043C\u0430\u0441\u0442\u0435\u0440\u0441\u0442\u0432\u043E \u0431\u0440\u0430\u0437\u0438\u043B\u044C\u0441\u043A\u0438\u0445 \u0437\u0432\u0435\u0437\u0434", "\u041E\u043F\u044B\u0442 \u0440\u0435\u0448\u0430\u044E\u0449\u0438\u0445 \u043A\u0443\u0431\u043A\u043E\u0432\u044B\u0445 \u043C\u0430\u0442\u0447\u0435\u0439 \u0438 \u0445\u043B\u0430\u0434\u043D\u043E\u043A\u0440\u043E\u0432\u0438\u0435"],
    vulnerabilities: ["\u041F\u0435\u0440\u0438\u043E\u0434\u0438\u0447\u0435\u0441\u043A\u0430\u044F \u043D\u0435\u0434\u043E\u043E\u0446\u0435\u043D\u043A\u0430 \u0441\u043E\u043F\u0435\u0440\u043D\u0438\u043A\u043E\u0432 \u0438\u0437 3-4 \u043A\u043E\u0440\u0437\u0438\u043D", "\u0417\u0430\u0432\u0438\u0441\u0438\u043C\u043E\u0441\u0442\u044C \u0442\u0435\u043C\u043F\u0430 \u0438\u0433\u0440\u044B \u043E\u0442 \u043D\u0430\u0441\u0442\u0440\u043E\u0435\u043D\u0438\u044F \u0412\u0435\u043D\u0434\u0435\u043B\u0430 \u0438 \u041A\u043B\u0430\u0443\u0434\u0438\u043D\u044C\u043E"],
    tactic: "\u0422\u043E\u0442\u0430\u043B\u044C\u043D\u044B\u0439 \u043F\u043E\u0437\u0438\u0446\u0438\u043E\u043D\u043D\u044B\u0439 \u043A\u043E\u043D\u0442\u0440\u043E\u043B\u044C \u043C\u044F\u0447\u0430, \u043C\u0435\u0442\u043E\u0434\u0438\u0447\u043D\u043E\u0435 \u0440\u0430\u0441\u0448\u0430\u0442\u044B\u0432\u0430\u043D\u0438\u0435 \u043E\u0431\u043E\u0440\u043E\u043D\u044B \u0438 \u0432\u0437\u0440\u044B\u0432\u043D\u044B\u0435 \u043A\u043E\u043C\u0431\u0438\u043D\u0430\u0446\u0438\u0438 \u0432 \u0448\u0442\u0440\u0430\u0444\u043D\u043E\u0439.",
    cupAmbition: "\u0422\u043E\u043B\u044C\u043A\u043E \u0437\u043E\u043B\u043E\u0442\u043E\u0439 \u0434\u0443\u0431\u043B\u044C (\u0427\u0435\u043C\u043F\u0438\u043E\u043D\u0441\u0442\u0432\u043E + \u041A\u0443\u0431\u043E\u043A \u0420\u043E\u0441\u0441\u0438\u0438) \u2014 \u043B\u044E\u0431\u043E\u0439 \u0434\u0440\u0443\u0433\u043E\u0439 \u0440\u0435\u0437\u0443\u043B\u044C\u0442\u0430\u0442 \u0441\u0447\u0438\u0442\u0430\u0435\u0442\u0441\u044F \u043D\u0435\u0443\u0434\u0430\u0447\u0435\u0439.",
    keyIntrigue: "\u0421\u0432\u0435\u0434\u0435\u0442 \u043B\u0438 \u0436\u0440\u0435\u0431\u0438\u0439 \u0417\u0435\u043D\u0438\u0442 \u0432 \u043E\u0434\u043D\u0443 \u0433\u0440\u0443\u043F\u043F\u0443 \u0441\u043E \u0421\u043F\u0430\u0440\u0442\u0430\u043A\u043E\u043C \u0438\u043B\u0438 \u0426\u0421\u041A\u0410, \u0438 \u043A\u0430\u043A \u043F\u0438\u0442\u0435\u0440\u0446\u044B \u0441\u044B\u0433\u0440\u0430\u044E\u0442 \u043F\u0440\u043E\u0442\u0438\u0432 \u0410\u043A\u0440\u043E\u043D\u0430 \u0441 \u0414\u0437\u044E\u0431\u043E\u0439?",
    studioQuote: {
      speaker: "\u0410\u043D\u0434\u0440\u0435\u0439 \u0422\u0438\u0445\u043E\u043D\u043E\u0432",
      text: "\u0417\u0435\u043D\u0438\u0442 \u2014 \u044D\u0442\u0430\u043B\u043E\u043D \u0441\u0442\u0430\u0431\u0438\u043B\u044C\u043D\u043E\u0441\u0442\u0438, \u043D\u043E \u0432 \u041A\u0443\u0431\u043A\u0435 \u0434\u0430\u0436\u0435 \u0432 \u041F\u0435\u0442\u0435\u0440\u0431\u0443\u0440\u0433\u0435 \u0438\u0445 \u043C\u043E\u0436\u043D\u043E \u0446\u0435\u043F\u043B\u044F\u0442\u044C \u0437\u0430 \u0441\u0447\u0435\u0442 \u0437\u0430\u043F\u0440\u0435\u0434\u0435\u043B\u044C\u043D\u043E\u0439 \u0441\u0430\u043C\u043E\u043E\u0442\u0434\u0430\u0447\u0438."
    }
  },
  "\u043A\u0440\u0430\u0441\u043D\u043E\u0434\u0430\u0440": {
    id: "krasnodar",
    name: "\u041A\u0440\u0430\u0441\u043D\u043E\u0434\u0430\u0440",
    city: "\u041A\u0440\u0430\u0441\u043D\u043E\u0434\u0430\u0440",
    coach: "\u041C\u0443\u0440\u0430\u0434 \u041C\u0443\u0441\u0430\u0435\u0432",
    formation: "4-3-3",
    pot: 1,
    stars: ["\u042D\u0434\u0443\u0430\u0440\u0434 \u0421\u043F\u0435\u0440\u0446\u044F\u043D", "\u0414\u0436\u043E\u043D \u041A\u043E\u0440\u0434\u043E\u0431\u0430", "\u0411\u0430\u0442\u0447\u0438", "\u0414\u0438\u0435\u0433\u043E \u041A\u043E\u0441\u0442\u0430", "\u0421\u0442\u0430\u043D\u0438\u0441\u043B\u0430\u0432 \u0410\u0433\u043A\u0430\u0446\u0435\u0432"],
    strengths: ["\u041C\u043E\u0449\u043D\u0435\u0439\u0448\u0438\u0439 \u043F\u0440\u0435\u0441\u0441\u0438\u043D\u0433 \u0438 \u0440\u0430\u0437\u0440\u0443\u0448\u0438\u0442\u0435\u043B\u044C\u043D\u0430\u044F \u043C\u043E\u0449\u044C \u041A\u043E\u0440\u0434\u043E\u0431\u044B \u043D\u0430 \u043E\u0441\u0442\u0440\u0438\u0435", "\u041B\u0438\u0434\u0435\u0440\u0441\u043A\u0438\u0435 \u043A\u0430\u0447\u0435\u0441\u0442\u0432\u0430 \u0438 \u0441\u0442\u0430\u043D\u0434\u0430\u0440\u0442\u044B \u0421\u043F\u0435\u0440\u0446\u044F\u043D\u0430", "\u0421\u0432\u043E\u044F \u0443\u043D\u0438\u043A\u0430\u043B\u044C\u043D\u0430\u044F \u0434\u043E\u043C\u0430\u0448\u043D\u044F\u044F \u0430\u0442\u043C\u043E\u0441\u0444\u0435\u0440\u0430 \u043A\u043E\u043B\u0438\u0437\u0435\u044F"],
    vulnerabilities: ["\u042D\u043C\u043E\u0446\u0438\u043E\u043D\u0430\u043B\u044C\u043D\u0430\u044F \u043D\u0435\u0441\u0442\u0430\u0431\u0438\u043B\u044C\u043D\u043E\u0441\u0442\u044C \u0432 \u0441\u0442\u0440\u0435\u0441\u0441\u043E\u0432\u044B\u0445 \u043A\u043E\u043D\u0446\u043E\u0432\u043A\u0430\u0445", "\u0420\u0438\u0441\u043A \u0442\u0440\u0430\u0432\u043C\u044B \u041A\u043E\u0440\u0434\u043E\u0431\u044B \u2014 \u0430\u0442\u0430\u043A\u0430 \u0441\u0440\u0430\u0437\u0443 \u0442\u0435\u0440\u044F\u0435\u0442 40% \u043E\u0441\u0442\u0440\u043E\u0442\u044B"],
    tactic: "\u0410\u0433\u0440\u0435\u0441\u0441\u0438\u0432\u043D\u044B\u0439 \u0432\u0435\u0440\u0442\u0438\u043A\u0430\u043B\u044C\u043D\u044B\u0439 \u0444\u0443\u0442\u0431\u043E\u043B, \u043C\u043E\u043B\u043D\u0438\u0435\u043D\u043E\u0441\u043D\u044B\u0439 \u043F\u0435\u0440\u0435\u0445\u043E\u0434 \u0438\u0437 \u043E\u0431\u043E\u0440\u043E\u043D\u044B \u0432 \u0430\u0442\u0430\u043A\u0443 \u0438 \u0434\u043E\u0441\u0442\u0430\u0432\u043A\u0430 \u043C\u044F\u0447\u0430 \u043D\u0430 \u041A\u043E\u0440\u0434\u043E\u0431\u0443.",
    cupAmbition: "\u0412\u0437\u044F\u0442\u044C \u041F\u0415\u0420\u0412\u042B\u0419 \u0438\u0441\u0442\u043E\u0440\u0438\u0447\u0435\u0441\u043A\u0438\u0439 \u0442\u0440\u043E\u0444\u0435\u0439 \u0432 \u043A\u043B\u0443\u0431\u043D\u044B\u0439 \u043C\u0443\u0437\u0435\u0439 \u0421\u0435\u0440\u0433\u0435\u044F \u0413\u0430\u043B\u0438\u0446\u043A\u043E\u0433\u043E.",
    keyIntrigue: "\u0421\u043C\u043E\u0433\u0443\u0442 \u043B\u0438 \xAB\u0431\u044B\u043A\u0438\xBB \u0441\u043E\u0432\u043C\u0435\u0441\u0442\u0438\u0442\u044C \u0447\u0435\u043C\u043F\u0438\u043E\u043D\u0441\u043A\u0443\u044E \u0433\u043E\u043D\u043A\u0443 \u0432 \u0420\u041F\u041B \u0441 \u044D\u043D\u0435\u0440\u0433\u043E\u0437\u0430\u0442\u0440\u0430\u0442\u043D\u044B\u043C \u0433\u0440\u0443\u043F\u043F\u043E\u0432\u044B\u043C \u044D\u0442\u0430\u043F\u043E\u043C \u041F\u0443\u0442\u0438 \u0420\u041F\u041B?",
    studioQuote: {
      speaker: "\u0420\u043E\u043C\u0430\u043D \u041D\u0430\u0433\u0443\u0447\u0435\u0432",
      text: "\u041A\u0440\u0430\u0441\u043D\u043E\u0434\u0430\u0440 \u0434\u0430\u0432\u043D\u043E \u0441\u043E\u0437\u0440\u0435\u043B \u0434\u043B\u044F \u0442\u0440\u043E\u0444\u0435\u044F. \u0414\u043B\u044F \u041C\u0443\u0441\u0430\u0435\u0432\u0430 \u0438 \u0421\u043F\u0435\u0440\u0446\u044F\u043D\u0430 \u041A\u0443\u0431\u043E\u043A \u2014 \u0434\u0435\u043B\u043E \u043F\u0440\u0438\u043D\u0446\u0438\u043F\u0430 \u0438 \u0447\u0435\u0441\u0442\u0438 \u043A\u043B\u0443\u0431\u0430."
    }
  },
  "\u043B\u043E\u043A\u043E\u043C\u043E\u0442\u0438\u0432": {
    id: "lokomotiv",
    name: "\u041B\u043E\u043A\u043E\u043C\u043E\u0442\u0438\u0432",
    city: "\u041C\u043E\u0441\u043A\u0432\u0430",
    coach: "\u041C\u0438\u0445\u0430\u0438\u043B \u0413\u0430\u043B\u0430\u043A\u0442\u0438\u043E\u043D\u043E\u0432",
    formation: "4-2-3-1",
    pot: 1,
    stars: ["\u0410\u043B\u0435\u043A\u0441\u0435\u0439 \u0411\u0430\u0442\u0440\u0430\u043A\u043E\u0432", "\u0421\u0435\u0440\u0433\u0435\u0439 \u041F\u0438\u043D\u044F\u0435\u0432", "\u0414\u043C\u0438\u0442\u0440\u0438\u0439 \u0412\u043E\u0440\u043E\u0431\u044C\u0451\u0432", "\u0418\u043B\u044C\u044F \u0421\u0430\u043C\u043E\u0448\u043D\u0438\u043A\u043E\u0432", "\u0418\u043B\u044C\u044F \u041B\u0430\u043D\u0442\u0440\u0430\u0442\u043E\u0432"],
    strengths: ["\u0420\u0435\u0430\u043A\u0442\u0438\u0432\u043D\u0430\u044F \u0441\u043A\u043E\u0440\u043E\u0441\u0442\u044C \u043D\u0430 \u043A\u043E\u043D\u0442\u0440\u0430\u0442\u0430\u043A\u0430\u0445 \u0447\u0435\u0440\u0435\u0437 \u0444\u043B\u0430\u043D\u0433\u0438", "\u0413\u0435\u043D\u0438\u0430\u043B\u044C\u043D\u0430\u044F \u0444\u043E\u0440\u043C\u0430 \u044E\u043D\u043E\u0433\u043E \u0411\u0430\u0442\u0440\u0430\u043A\u043E\u0432\u0430 (\u043B\u0438\u0434\u0435\u0440 \u043F\u043E \u0433\u043E\u043B\u0430\u043C \u0438 \u043F\u0430\u0441\u0430\u043C)", "\u041A\u0443\u0431\u043A\u043E\u0432\u044B\u0439 \u0438\u0441\u0442\u043E\u0440\u0438\u0447\u0435\u0441\u043A\u0438\u0439 \u0434\u0443\u0445 (\u0440\u0435\u043A\u043E\u0440\u0434\u0441\u043C\u0435\u043D\u044B \u0442\u0443\u0440\u043D\u0438\u0440\u0430)"],
    vulnerabilities: ["\u041C\u043E\u043B\u043E\u0434\u043E\u0441\u0442\u044C \u0438 \u043F\u0435\u0440\u0438\u043E\u0434\u0438\u0447\u0435\u0441\u043A\u0438\u0435 \u043F\u043E\u0437\u0438\u0446\u0438\u043E\u043D\u043D\u044B\u0435 \u043E\u0448\u0438\u0431\u043A\u0438 \u0432 \u0446\u0435\u043D\u0442\u0440\u0435 \u0437\u0430\u0449\u0438\u0442\u044B", "\u0423\u044F\u0437\u0432\u0438\u043C\u043E\u0441\u0442\u044C \u043F\u0435\u0440\u0435\u0434 \u043F\u043B\u043E\u0442\u043D\u044B\u043C \xAB\u0430\u0432\u0442\u043E\u0431\u0443\u0441\u043E\u043C\xBB \u043D\u0430 \u0432\u044B\u0435\u0437\u0434\u0435"],
    tactic: "\u0421\u0432\u0435\u0440\u0445\u0431\u044B\u0441\u0442\u0440\u044B\u0439 \u0442\u0435\u043C\u043F, \u0444\u043B\u0430\u043D\u0433\u043E\u0432\u044B\u0435 \u043F\u0440\u043E\u0440\u044B\u0432\u044B \u041F\u0438\u043D\u044F\u0435\u0432\u0430 \u0438 \u0442\u043E\u043D\u043A\u0438\u0435 \u0440\u0430\u0437\u0440\u0435\u0437\u0430\u044E\u0449\u0438\u0435 \u043F\u0435\u0440\u0435\u0434\u0430\u0447\u0438 \u0411\u0430\u0442\u0440\u0430\u043A\u043E\u0432\u0430 \u043C\u0435\u0436\u0434\u0443 \u043B\u0438\u043D\u0438\u044F\u043C\u0438.",
    cupAmbition: "\u041F\u043E\u043F\u043E\u043B\u043D\u0438\u0442\u044C \u043A\u043E\u043B\u043B\u0435\u043A\u0446\u0438\u044E \u0434\u0435\u0432\u044F\u0442\u044B\u043C \u041A\u0443\u0431\u043A\u043E\u043C \u0420\u043E\u0441\u0441\u0438\u0438 \u0438 \u043F\u043E\u0434\u0442\u0432\u0435\u0440\u0434\u0438\u0442\u044C \u0441\u0442\u0430\u0442\u0443\u0441 \u0441\u0430\u043C\u043E\u0439 \u044F\u0440\u043A\u043E\u0439 \u043A\u043E\u043C\u0430\u043D\u0434\u044B \u0433\u043E\u0434\u0430.",
    keyIntrigue: "\u0425\u0432\u0430\u0442\u0438\u0442 \u043B\u0438 \u043C\u043E\u043B\u043E\u0434\u043E\u0439 \u043E\u0431\u043E\u0439\u043C\u0435 \u0413\u0430\u043B\u0430\u043A\u0442\u0438\u043E\u043D\u043E\u0432\u0430 \u043E\u043F\u044B\u0442\u0430 \u0432 \u043C\u0430\u0442\u0447\u0430\u0445 \u043D\u0430 \u0432\u044B\u043B\u0435\u0442 \u043F\u0440\u043E\u0442\u0438\u0432 \u0437\u0430\u043A\u0430\u043B\u0435\u043D\u043D\u044B\u0445 \u0433\u0440\u0430\u043D\u0434\u043E\u0432?",
    studioQuote: {
      speaker: "\u0410\u043D\u0434\u0440\u0435\u0439 \u0422\u0438\u0445\u043E\u043D\u043E\u0432",
      text: "\u0411\u0430\u0442\u0440\u0430\u043A\u043E\u0432 \u0438 \u041F\u0438\u043D\u044F\u0435\u0432 \u0441\u0435\u0439\u0447\u0430\u0441 \u043B\u0435\u0442\u0430\u044E\u0442 \u043F\u043E \u043F\u043E\u043B\u044E. \u041F\u0440\u043E\u0442\u0438\u0432 \u0442\u0430\u043A\u043E\u0433\u043E \u041B\u043E\u043A\u043E\u043C\u043E\u0442\u0438\u0432\u0430 \u043D\u0438 \u043E\u0434\u043D\u0430 \u043E\u0431\u043E\u0440\u043E\u043D\u0430 \u043D\u0435 \u0447\u0443\u0432\u0441\u0442\u0432\u0443\u0435\u0442 \u0441\u0435\u0431\u044F \u0432 \u0431\u0435\u0437\u043E\u043F\u0430\u0441\u043D\u043E\u0441\u0442\u0438."
    }
  },
  "\u0434\u0438\u043D\u0430\u043C\u043E": {
    id: "dynamo",
    name: "\u0414\u0438\u043D\u0430\u043C\u043E \u041C\u043E\u0441\u043A\u0432\u0430",
    city: "\u041C\u043E\u0441\u043A\u0432\u0430",
    coach: "\u041C\u0430\u0440\u0446\u0435\u043B \u041B\u0438\u0447\u043A\u0430",
    formation: "4-3-3 / 4-1-4-1",
    pot: 1,
    stars: ["\u041A\u043E\u043D\u0441\u0442\u0430\u043D\u0442\u0438\u043D \u0422\u044E\u043A\u0430\u0432\u0438\u043D", "\u0411\u0438\u0442\u0435\u043B\u043B\u043E", "\u0425\u043E\u0440\u0445\u0435 \u041A\u0430\u0440\u0440\u0430\u0441\u043A\u0430\u043B\u044C", "\u041D\u0438\u043A\u043E\u043B\u044F \u041D\u0433\u0430\u043C\u0430\u043B\u0451", "\u0424\u0430\u0431\u0438\u0430\u043D \u0411\u0430\u043B\u044C\u0431\u0443\u044D\u043D\u0430"],
    strengths: ["\u041E\u0434\u0438\u043D \u0438\u0437 \u043B\u0443\u0447\u0448\u0438\u0445 \u0444\u043E\u0440\u0432\u0430\u0440\u0434\u043E\u0432 \u0441\u0442\u0440\u0430\u043D\u044B \u2014 \u0422\u044E\u043A\u0430\u0432\u0438\u043D, \u0437\u0430\u0431\u0438\u0432\u0430\u044E\u0449\u0438\u0439 \u0438\u0437 \u043B\u044E\u0431\u044B\u0445 \u043F\u043E\u043B\u043E\u0436\u0435\u043D\u0438\u0439", "\u0421\u0443\u043C\u0430\u0441\u0448\u0435\u0434\u0448\u0438\u0439 \u043A\u0440\u0435\u0430\u0442\u0438\u0432 \u043F\u043E\u043B\u0443\u0437\u0430\u0449\u0438\u0442\u044B", "\u0423\u043C\u0435\u043D\u0438\u0435 \u043F\u0435\u0440\u0435\u0432\u043E\u0440\u0430\u0447\u0438\u0432\u0430\u0442\u044C \u0431\u0435\u0437\u043D\u0430\u0434\u0435\u0436\u043D\u044B\u0435 \u043C\u0430\u0442\u0447\u0438"],
    vulnerabilities: ["\u0410\u0432\u0430\u043D\u0442\u044E\u0440\u043D\u0430\u044F \u0438\u0433\u0440\u0430 \u0432 \u043E\u0431\u043E\u0440\u043E\u043D\u0435, \u0440\u0435\u0433\u0443\u043B\u044F\u0440\u043D\u044B\u0435 \u043F\u0440\u0438\u0432\u043E\u0437\u044B \u043F\u0440\u0438 \u0432\u044B\u0445\u043E\u0434\u0435 \u0438\u0437-\u043F\u043E\u0434 \u043F\u0440\u0435\u0441\u0441\u0438\u043D\u0433\u0430", "\u041F\u0441\u0438\u0445\u043E\u043B\u043E\u0433\u0438\u0447\u0435\u0441\u043A\u0438\u0439 \u0431\u0430\u0440\u044C\u0435\u0440 \u0432 \u0440\u0435\u0448\u0430\u044E\u0449\u0438\u0445 \u0444\u0438\u043D\u0430\u043B\u0430\u0445"],
    tactic: "\u0420\u043E\u043C\u0430\u043D\u0442\u0438\u0447\u043D\u044B\u0439, \u0430\u0442\u0430\u043A\u0443\u044E\u0449\u0438\u0439 \u0444\u0443\u0442\u0431\u043E\u043B \xAB\u0431\u0435\u0437 \u0442\u043E\u0440\u043C\u043E\u0437\u043E\u0432\xBB: \u043C\u043D\u043E\u0433\u043E \u0443\u0434\u0430\u0440\u043E\u0432, \u0441\u043C\u0435\u043B\u044B\u0435 \u0434\u0440\u0438\u0431\u043B\u0438\u043D\u0433\u0438 \u0438 \u0438\u0433\u0440\u0430 \u043D\u0430 \u0432\u0441\u0442\u0440\u0435\u0447\u043D\u044B\u0445 \u043A\u0443\u0440\u0441\u0430\u0445.",
    cupAmbition: "\u0421\u043D\u044F\u0442\u044C \u043F\u043E\u043B\u0443\u0432\u0435\u043A\u043E\u0432\u043E\u0435 \u043F\u0440\u043E\u043A\u043B\u044F\u0442\u0438\u0435 \u0431\u0435\u0437 \u0442\u0440\u043E\u0444\u0435\u0435\u0432 \u0438 \u0437\u0430\u0432\u043E\u0435\u0432\u0430\u0442\u044C \u041A\u0443\u0431\u043E\u043A \u0420\u043E\u0441\u0441\u0438\u0438.",
    keyIntrigue: "\u041A\u0430\u043A \u041B\u0438\u0447\u043A\u0430 \u0441\u0431\u0430\u043B\u0430\u043D\u0441\u0438\u0440\u0443\u0435\u0442 \u0441\u0443\u043F\u0435\u0440\u0430\u0442\u0430\u043A\u0443 \u0441 \u043D\u0435\u043D\u0430\u0434\u0435\u0436\u043D\u043E\u0439 \u0437\u0430\u0449\u0438\u0442\u043E\u0439 \u0432 \u043A\u0443\u0431\u043A\u043E\u0432\u044B\u0445 \u0432\u044B\u0435\u0437\u0434\u0430\u0445?",
    studioQuote: {
      speaker: "\u0420\u043E\u043C\u0430\u043D \u041D\u0430\u0433\u0443\u0447\u0435\u0432",
      text: "\u041C\u0430\u0442\u0447\u0438 \u0414\u0438\u043D\u0430\u043C\u043E \u2014 \u044D\u0442\u043E \u0432\u0441\u0435\u0433\u0434\u0430 \u0433\u0430\u0440\u0430\u043D\u0442\u0438\u044F \u0437\u0440\u0435\u043B\u0438\u0449\u0430, 4\u20135 \u043C\u044F\u0447\u0435\u0439 \u0438 \u0434\u0440\u0430\u043C\u044B \u0434\u043E \u043F\u043E\u0441\u043B\u0435\u0434\u043D\u0438\u0445 \u043A\u043E\u043C\u043F\u0435\u043D\u0441\u0438\u0440\u043E\u0432\u0430\u043D\u043D\u044B\u0445 \u0441\u0435\u043A\u0443\u043D\u0434!"
    }
  },
  "\u0441\u043F\u0430\u0440\u0442\u0430\u043A": {
    id: "spartak",
    name: "\u0421\u043F\u0430\u0440\u0442\u0430\u043A \u041C\u043E\u0441\u043A\u0432\u0430",
    city: "\u041C\u043E\u0441\u043A\u0432\u0430",
    coach: "\u0414\u0435\u044F\u043D \u0421\u0442\u0430\u043D\u043A\u043E\u0432\u0438\u0447",
    formation: "4-3-3",
    pot: 2,
    stars: ["\u042D\u0441\u0435\u043A\u044C\u0435\u043B\u044C \u0411\u0430\u0440\u043A\u043E", "\u041C\u0430\u043D\u0444\u0440\u0435\u0434 \u0423\u0433\u0430\u043B\u044C\u0434\u0435", "\u0421\u0440\u0434\u0436\u0430\u043D \u0411\u0430\u0431\u0438\u0447", "\u0422\u0435\u043E \u0411\u043E\u043D\u0433\u043E\u043D\u0434\u0430", "\u0410\u043B\u0435\u043A\u0441\u0430\u043D\u0434\u0440 \u041C\u0430\u043A\u0441\u0438\u043C\u0435\u043D\u043A\u043E"],
    strengths: ["\u0411\u0430\u0440\u043A\u043E \u043A\u0430\u043A \u0434\u0438\u0441\u043F\u0435\u0442\u0447\u0435\u0440 \u044D\u043A\u0441\u0442\u0440\u0430-\u043A\u043B\u0430\u0441\u0441\u0430 \u0438 \u043C\u043E\u0442\u043E\u0440 \u0432\u0441\u0435\u0445 \u0430\u0442\u0430\u043A", "\u0421\u043C\u0435\u0440\u0442\u043E\u043D\u043E\u0441\u043D\u043E\u0435 \u0433\u043E\u043B\u0435\u0432\u043E\u0435 \u0447\u0443\u0442\u044C\u0435 \u0423\u0433\u0430\u043B\u044C\u0434\u0435 \u0432 \u0448\u0442\u0440\u0430\u0444\u043D\u043E\u0439", "\u0411\u0435\u0448\u0435\u043D\u0430\u044F \u044D\u043D\u0435\u0440\u0433\u0438\u044F \u0421\u0442\u0430\u043D\u043A\u043E\u0432\u0438\u0447\u0430 \u043D\u0430 \u0431\u0440\u043E\u0432\u043A\u0435 \u0438 \u043D\u0430\u0440\u043E\u0434\u043D\u0430\u044F \u043F\u043E\u0434\u0434\u0435\u0440\u0436\u043A\u0430"],
    vulnerabilities: ["\u042D\u043C\u043E\u0446\u0438\u043E\u043D\u0430\u043B\u044C\u043D\u044B\u0435 \u043F\u0435\u0440\u0435\u043F\u0430\u0434\u044B \u0438 \u0441\u0443\u0434\u0435\u0439\u0441\u043A\u0438\u0435 \u0441\u043F\u043E\u0440\u044B, \u0441\u0431\u0438\u0432\u0430\u044E\u0449\u0438\u0435 \u043A\u043E\u043D\u0446\u0435\u043D\u0442\u0440\u0430\u0446\u0438\u044E", "\u041F\u0435\u0440\u0438\u043E\u0434\u0438\u0447\u0435\u0441\u043A\u0438\u0435 \u043F\u0440\u043E\u0432\u0430\u043B\u044B \u043E\u043F\u043E\u0440\u043D\u043E\u0439 \u0437\u043E\u043D\u044B \u043F\u0440\u0438 \u0431\u044B\u0441\u0442\u0440\u044B\u0445 \u0432\u044B\u043F\u0430\u0434\u0430\u0445 \u0441\u043E\u043F\u0435\u0440\u043D\u0438\u043A\u0430"],
    tactic: "\u0418\u043D\u0442\u0435\u043D\u0441\u0438\u0432\u043D\u044B\u0439 \u0441\u0438\u043B\u043E\u0432\u043E\u0439 \u0444\u0443\u0442\u0431\u043E\u043B, \u043F\u0440\u0435\u0441\u0441\u0438\u043D\u0433 \u043D\u0430 \u0447\u0443\u0436\u043E\u0439 \u043F\u043E\u043B\u043E\u0432\u0438\u043D\u0435, \u0438\u0433\u0440\u0430 \u0447\u0435\u0440\u0435\u0437 \u0434\u0440\u0438\u0431\u043B\u0438\u043D\u0433 \u0438 \u0441\u0442\u0430\u043D\u0434\u0430\u0440\u0442\u044B \u0411\u0430\u0440\u043A\u043E.",
    cupAmbition: "\u0412\u0437\u044F\u0442\u044C \u041A\u0443\u0431\u043E\u043A \u0420\u043E\u0441\u0441\u0438\u0438 \u2014 \u043A\u0440\u0430\u0441\u043D\u043E-\u0431\u0435\u043B\u044B\u0435 \u0444\u0430\u043D\u0430\u0442\u044B \u0442\u0440\u0435\u0431\u0443\u044E\u0442 \u0442\u0440\u0438\u0443\u043C\u0444\u0430 \u0432 \u041B\u0443\u0436\u043D\u0438\u043A\u0430\u0445.",
    keyIntrigue: "\u0421\u043F\u0430\u0440\u0442\u0430\u043A \u0432\u043E 2-\u0439 \u043A\u043E\u0440\u0437\u0438\u043D\u0435! \u042D\u0442\u043E \u0433\u0430\u0440\u0430\u043D\u0442\u0438\u0440\u0443\u0435\u0442 \u0432\u0441\u0442\u0440\u0435\u0447\u0443 \u0441 \u043A\u0435\u043C-\u0442\u043E \u0438\u0437 \u043F\u0435\u0440\u0432\u043E\u0439 \u0447\u0435\u0442\u0432\u0435\u0440\u043A\u0438 (\u0417\u0435\u043D\u0438\u0442, \u041A\u0440\u0430\u0441\u043D\u043E\u0434\u0430\u0440, \u0414\u0438\u043D\u0430\u043C\u043E, \u041B\u043E\u043A\u043E).",
    studioQuote: {
      speaker: "\u0410\u043D\u0434\u0440\u0435\u0439 \u0422\u0438\u0445\u043E\u043D\u043E\u0432",
      text: "\u0414\u043B\u044F \u0421\u043F\u0430\u0440\u0442\u0430\u043A\u0430 \u0436\u0435\u0440\u0435\u0431\u044C\u0435\u0432\u043A\u0430 \u041A\u0443\u0431\u043A\u0430 \u2014 \u0433\u043B\u0430\u0432\u043D\u044B\u0439 \u0442\u0435\u0441\u0442. \u0421\u043F\u0430\u0440\u0442\u0430\u043A\u0443 \u0432\u0441\u0451 \u0440\u0430\u0432\u043D\u043E, \u043A\u0442\u043E \u0432 \u0433\u0440\u0443\u043F\u043F\u0435, \u043D\u0443\u0436\u043D\u043E \u0432\u044B\u0445\u043E\u0434\u0438\u0442\u044C \u0438 \u043F\u043E\u0431\u0435\u0436\u0434\u0430\u0442\u044C \u0441 \u043F\u0435\u0440\u0432\u043E\u0439 \u0441\u0435\u043A\u0443\u043D\u0434\u044B."
    }
  },
  "\u0446\u0441\u043A\u0430": {
    id: "cska",
    name: "\u0426\u0421\u041A\u0410 \u041C\u043E\u0441\u043A\u0432\u0430",
    city: "\u041C\u043E\u0441\u043A\u0432\u0430",
    coach: "\u041C\u0430\u0440\u043A\u043E \u041D\u0438\u043A\u043E\u043B\u0438\u0447",
    formation: "3-4-2-1 / 4-4-2",
    pot: 2,
    stars: ["\u0418\u0433\u043E\u0440\u044C \u0410\u043A\u0438\u043D\u0444\u0435\u0435\u0432", "\u0418\u0432\u0430\u043D \u041E\u0431\u043B\u044F\u043A\u043E\u0432", "\u0412\u0438\u043B\u043B\u0438\u0430\u043D \u0420\u043E\u0448\u0430", "\u0422\u0430\u043C\u0435\u0440\u043B\u0430\u043D \u041C\u0443\u0441\u0430\u0435\u0432", "\u041C\u043E\u0439\u0437\u0435\u0441"],
    strengths: ["\u0424\u0430\u043A\u0442\u043E\u0440 \u043B\u0435\u0433\u0435\u043D\u0434\u0430\u0440\u043D\u043E\u0433\u043E \u0410\u043A\u0438\u043D\u0444\u0435\u0435\u0432\u0430 \u2014 \u043D\u0435\u043F\u0440\u0435\u0432\u0437\u043E\u0439\u0434\u0435\u043D\u043D\u044B\u0439 \u043C\u0430\u0441\u0442\u0435\u0440 \u043F\u0435\u043D\u0430\u043B\u044C\u0442\u0438 \u0438 \u043B\u0438\u0434\u0435\u0440 \u0440\u0430\u0437\u0434\u0435\u0432\u0430\u043B\u043A\u0438", "\u0416\u0435\u043B\u0435\u0437\u043D\u0430\u044F \u043E\u0440\u0433\u0430\u043D\u0438\u0437\u0430\u0446\u0438\u044F \u0438 \u0442\u0430\u043A\u0442\u0438\u0447\u0435\u0441\u043A\u0430\u044F \u0432\u044B\u0443\u0447\u043A\u0430 \u041D\u0438\u043A\u043E\u043B\u0438\u0447\u0430", "\u041E\u043F\u0430\u0441\u043D\u0435\u0439\u0448\u0438\u0435 \u0441\u0442\u0430\u043D\u0434\u0430\u0440\u0442\u044B \u0441 \u0443\u0447\u0430\u0441\u0442\u0438\u0435\u043C \u0420\u043E\u0448\u0438 \u0438 \u041C\u043E\u0439\u0437\u0435\u0441\u0430"],
    vulnerabilities: ["\u041E\u0433\u0440\u0430\u043D\u0438\u0447\u0435\u043D\u043D\u0430\u044F \u0440\u043E\u0442\u0430\u0446\u0438\u044F \u043D\u0430 \u0444\u043B\u0430\u043D\u0433\u0430\u0445 \u0438 \u0432 \u0441\u043E\u0437\u0438\u0434\u0430\u043D\u0438\u0438", "\u0421\u043B\u043E\u0436\u043D\u043E\u0441\u0442\u0438 \u0441 \u0432\u0437\u043B\u043E\u043C\u043E\u043C \u043D\u0438\u0437\u043A\u0438\u0445 \u0431\u043B\u043E\u043A\u043E\u0432"],
    tactic: "\u041F\u0440\u0430\u0433\u043C\u0430\u0442\u0438\u0447\u043D\u044B\u0439, \u043D\u0430\u0434\u0435\u0436\u043D\u044B\u0439 \u0444\u0443\u0442\u0431\u043E\u043B \u0441 \u043A\u043E\u043D\u0442\u0440\u043E\u043B\u0435\u043C \u0437\u043E\u043D, \u043C\u043E\u0449\u043D\u043E\u0439 \u043E\u0431\u043E\u0440\u043E\u043D\u043E\u0439 \u0438 \u043A\u0438\u043D\u0436\u0430\u043B\u044C\u043D\u044B\u043C\u0438 \u0443\u043A\u043E\u043B\u0430\u043C\u0438 \u043D\u0430 \u0441\u0442\u0430\u043D\u0434\u0430\u0440\u0442\u0430\u0445.",
    cupAmbition: "\u0414\u0435\u0432\u044F\u0442\u044B\u0439 \u041A\u0443\u0431\u043E\u043A \u0420\u043E\u0441\u0441\u0438\u0438 \u2014 \u0430\u0440\u043C\u0435\u0439\u0446\u044B \u0441\u043B\u0430\u0432\u044F\u0442\u0441\u044F \u043F\u043E\u0431\u0435\u0434\u0430\u043C\u0438 \u0438\u043C\u0435\u043D\u043D\u043E \u0432 \u043A\u0443\u0431\u043A\u043E\u0432\u044B\u0445 \u0444\u0438\u043D\u0430\u043B\u0430\u0445.",
    keyIntrigue: "\u0421\u043E\u0439\u0434\u0435\u0442\u0441\u044F \u043B\u0438 \u0426\u0421\u041A\u0410 \u0432 \xAB\u0411\u0440\u0430\u0442\u0441\u043A\u043E\u043C \u0434\u0435\u0440\u0431\u0438\xBB \u0441 \u0414\u0438\u043D\u0430\u043C\u043E \u0438\u043B\u0438 \u043F\u043E\u043B\u0443\u0447\u0438\u0442 \u0440\u0435\u0432\u0430\u043D\u0448 \u043F\u0440\u043E\u0442\u0438\u0432 \u0417\u0435\u043D\u0438\u0442\u0430?",
    studioQuote: {
      speaker: "\u0420\u043E\u043C\u0430\u043D \u041D\u0430\u0433\u0443\u0447\u0435\u0432",
      text: "\u0426\u0421\u041A\u0410 \u0432 \u041A\u0443\u0431\u043A\u0435 \u2014 \u043A\u0430\u043A \u0440\u044B\u0431\u0430 \u0432 \u0432\u043E\u0434\u0435. \u0414\u0430\u0436\u0435 \u043A\u043E\u0433\u0434\u0430 \u0430\u0440\u043C\u0435\u0439\u0446\u0435\u0432 \u043D\u0435 \u0441\u0447\u0438\u0442\u0430\u044E\u0442 \u0444\u0430\u0432\u043E\u0440\u0438\u0442\u0430\u043C\u0438, \u0410\u043A\u0438\u043D\u0444\u0435\u0435\u0432 \u0437\u0430\u0442\u0430\u0441\u043A\u0438\u0432\u0430\u0435\u0442 \u0441\u0435\u0440\u0438\u044E \u043F\u0435\u043D\u0430\u043B\u044C\u0442\u0438."
    }
  },
  "\u0440\u043E\u0441\u0442\u043E\u0432": {
    id: "rostov",
    name: "\u0420\u043E\u0441\u0442\u043E\u0432",
    city: "\u0420\u043E\u0441\u0442\u043E\u0432-\u043D\u0430-\u0414\u043E\u043D\u0443",
    coach: "\u0412\u0430\u043B\u0435\u0440\u0438\u0439 \u041A\u0430\u0440\u043F\u0438\u043D",
    formation: "4-3-3",
    pot: 2,
    stars: ["\u0414\u0430\u043D\u0438\u043B \u0413\u043B\u0435\u0431\u043E\u0432", "\u041A\u0438\u0440\u0438\u043B\u043B \u0429\u0435\u0442\u0438\u043D\u0438\u043D", "\u0420\u043E\u043D\u0430\u043B\u0434\u043E \u0434\u043E\u0441 \u0421\u0430\u043D\u0442\u043E\u0441", "\u041C\u0430\u043A\u0441\u0438\u043C \u041E\u0441\u0438\u043F\u0435\u043D\u043A\u043E", "\u0420\u0443\u0441\u0442\u0430\u043C \u042F\u0442\u0438\u043C\u043E\u0432"],
    strengths: ["\u041E\u0434\u0438\u043D \u0438\u0437 \u043B\u0443\u0447\u0448\u0438\u0445 \u043A\u043E\u043C\u0430\u043D\u0434\u043D\u044B\u0445 \u043F\u0440\u0435\u0441\u0441\u0438\u043D\u0433\u043E\u0432 \u0432 \u043B\u0438\u0433\u0435", "\u0421\u043C\u0435\u043B\u044B\u0439 \u0432\u044B\u0445\u043E\u0434 \u0438\u0437 \u043E\u0431\u043E\u0440\u043E\u043D\u044B \u0447\u0435\u0440\u0435\u0437 \u043A\u043E\u0440\u043E\u0442\u043A\u0438\u0439 \u043F\u0430\u0441", "\u042E\u0436\u043D\u044B\u0439 \u0445\u0430\u0440\u0430\u043A\u0442\u0435\u0440 \u0438 \u043B\u0438\u0434\u0435\u0440\u0441\u0442\u0432\u043E \u043A\u0430\u043F\u0438\u0442\u0430\u043D\u0430 \u0413\u043B\u0435\u0431\u043E\u0432\u0430"],
    vulnerabilities: ["\u041E\u0448\u0438\u0431\u043A\u0438 \u0432\u0440\u0430\u0442\u0430\u0440\u0435\u0439 \u0438 \u0437\u0430\u0449\u0438\u0442\u043D\u0438\u043A\u043E\u0432 \u043F\u0440\u0438 \u0440\u0438\u0441\u043A\u043E\u0432\u0430\u043D\u043D\u043E\u043C \u0440\u043E\u0437\u044B\u0433\u0440\u044B\u0448\u0435 \u043E\u0442 \u0432\u043E\u0440\u043E\u0442", "\u0422\u044F\u0436\u0435\u043B\u0430\u044F \u0434\u043E\u0440\u043E\u0436\u043D\u0430\u044F \u043B\u043E\u0433\u0438\u0441\u0442\u0438\u043A\u0430 \u043D\u0430 \u0432\u044B\u0435\u0437\u0434\u043D\u044B\u0435 \u043C\u0430\u0442\u0447\u0438"],
    tactic: "\u0412\u044B\u0441\u043E\u043A\u0430\u044F \u043B\u0438\u043D\u0438\u044F \u043E\u0431\u043E\u0440\u043E\u043D\u044B, \u043A\u043E\u043D\u0442\u0440\u043F\u0440\u0435\u0441\u0441\u0438\u043D\u0433 \u0432 \u0442\u0435\u0447\u0435\u043D\u0438\u0435 \u043F\u0435\u0440\u0432\u044B\u0445 5 \u0441\u0435\u043A\u0443\u043D\u0434 \u043F\u043E\u0441\u043B\u0435 \u043F\u043E\u0442\u0435\u0440\u0438 \u0438 \u0444\u043B\u0430\u043D\u0433\u043E\u0432\u044B\u0435 \u043F\u043E\u0434\u043A\u043B\u044E\u0447\u0435\u043D\u0438\u044F.",
    cupAmbition: "\u0414\u043E\u0439\u0442\u0438 \u0434\u043E \u0441\u0443\u043F\u0435\u0440\u0444\u0438\u043D\u0430\u043B\u0430 \u0438 \u043F\u043E\u0432\u0442\u043E\u0440\u0438\u0442\u044C \u0438\u0441\u0442\u043E\u0440\u0438\u0447\u0435\u0441\u043A\u0438\u0439 \u043A\u0443\u0431\u043A\u043E\u0432\u044B\u0439 \u0442\u0440\u0438\u0443\u043C\u0444 2014 \u0433\u043E\u0434\u0430.",
    keyIntrigue: "\u0421\u0432\u0435\u0434\u0435\u0442 \u043B\u0438 \u0441\u0435\u0442\u043A\u0430 \u0420\u043E\u0441\u0442\u043E\u0432 \u0441 \u041A\u0440\u0430\u0441\u043D\u043E\u0434\u0430\u0440\u043E\u043C \u0432 \u042E\u0436\u043D\u043E\u043C \u0434\u0435\u0440\u0431\u0438, \u0433\u0434\u0435 \u0432\u0441\u0435\u0433\u0434\u0430 \u043A\u0438\u043F\u044F\u0442 \u044D\u043C\u043E\u0446\u0438\u0438?",
    studioQuote: {
      speaker: "\u0410\u043D\u0434\u0440\u0435\u0439 \u0422\u0438\u0445\u043E\u043D\u043E\u0432",
      text: "\u041A\u043E\u043C\u0430\u043D\u0434\u0430 \u041A\u0430\u0440\u043F\u0438\u043D\u0430 \u043D\u0438\u043A\u043E\u0433\u043E \u043D\u0435 \u0431\u043E\u0438\u0442\u0441\u044F. \u041E\u043D\u0438 \u0438\u0433\u0440\u0430\u044E\u0442 \u0432 \u0441\u0432\u043E\u0439 \u0444\u0443\u0442\u0431\u043E\u043B \u0438 \u043F\u0440\u043E\u0442\u0438\u0432 \u0417\u0435\u043D\u0438\u0442\u0430, \u0438 \u043F\u0440\u043E\u0442\u0438\u0432 \u0421\u043F\u0430\u0440\u0442\u0430\u043A\u0430."
    }
  },
  "\u0440\u0443\u0431\u0438\u043D": {
    id: "rubin",
    name: "\u0420\u0443\u0431\u0438\u043D",
    city: "\u041A\u0430\u0437\u0430\u043D\u044C",
    coach: "\u0420\u0430\u0448\u0438\u0434 \u0420\u0430\u0445\u0438\u043C\u043E\u0432",
    formation: "5-3-2 / 3-5-2",
    pot: 2,
    stars: ["\u041C\u0438\u0440\u043B\u0438\u043D\u0434 \u0414\u0430\u043A\u0443", "\u0423\u0433\u043E\u0447\u0443\u043A\u0432\u0443 \u0418\u0432\u0443", "\u0414\u043C\u0438\u0442\u0440\u0438\u0439 \u041A\u0430\u0431\u0443\u0442\u043E\u0432", "\u0418\u0433\u043E\u0440 \u0412\u0443\u044F\u0447\u0438\u0447", "\u0415\u0432\u0433\u0435\u043D\u0438\u0439 \u0421\u0442\u0430\u0432\u0435\u0440"],
    strengths: ["\u0424\u0435\u043D\u043E\u043C\u0435\u043D\u0430\u043B\u044C\u043D\u044B\u0439 \u041C\u0438\u0440\u043B\u0438\u043D\u0434 \u0414\u0430\u043A\u0443 \u2014 \u0446\u0435\u043F\u043B\u044F\u0435\u0442\u0441\u044F \u0437\u0430 \u043B\u044E\u0431\u044B\u0435 \u0432\u0435\u0440\u0445\u043E\u0432\u044B\u0435 \u043C\u044F\u0447\u0438 \u0438 \u0441\u0442\u044F\u0433\u0438\u0432\u0430\u0435\u0442 \u043D\u0430 \u0441\u0435\u0431\u044F \u0442\u0440\u043E\u0438\u0445 \u0437\u0430\u0449\u0438\u0442\u043D\u0438\u043A\u043E\u0432", "\u041F\u043B\u043E\u0442\u043D\u0435\u0439\u0448\u0438\u0439 \u043E\u0431\u043E\u0440\u043E\u043D\u0438\u0442\u0435\u043B\u044C\u043D\u044B\u0439 \u0431\u043B\u043E\u043A \u0420\u0430\u0445\u0438\u043C\u043E\u0432\u0430", "\u041E\u043F\u0430\u0441\u043D\u0435\u0439\u0448\u0438\u0435 \u043A\u0440\u043E\u0441\u0441\u044B \u041A\u0430\u0431\u0443\u0442\u043E\u0432\u0430"],
    vulnerabilities: ["\u041D\u0438\u0437\u043A\u0430\u044F \u0440\u0435\u0437\u0443\u043B\u044C\u0442\u0430\u0442\u0438\u0432\u043D\u043E\u0441\u0442\u044C \u043F\u0440\u0438 \u043E\u0442\u0441\u0443\u0442\u0441\u0442\u0432\u0438\u0438 \u043F\u0440\u043E\u0441\u0442\u0440\u0430\u043D\u0441\u0442\u0432\u0430", "\u0412\u044B\u0441\u043E\u043A\u0430\u044F \u0437\u0430\u0432\u0438\u0441\u0438\u043C\u043E\u0441\u0442\u044C \u043E\u0442 \u0444\u043E\u0440\u043C\u044B \u0438 \u0437\u0434\u043E\u0440\u043E\u0432\u044C\u044F \u0414\u0430\u043A\u0443"],
    tactic: "\u0416\u0435\u0441\u0442\u043A\u0438\u0439 \u0441\u0438\u043B\u043E\u0432\u043E\u0439 \u0444\u0443\u0442\u0431\u043E\u043B, \u043A\u043E\u043C\u043F\u0430\u043A\u0442\u043D\u0430\u044F \u043E\u0431\u043E\u0440\u043E\u043D\u0430 \u0432 5 \u0437\u0430\u0449\u0438\u0442\u043D\u0438\u043A\u043E\u0432 \u0438 \u0434\u043B\u0438\u043D\u043D\u044B\u0435 \u0437\u0430\u0431\u0440\u043E\u0441\u044B \u043D\u0430 \u0442\u0430\u0440\u0430\u043D\u043D\u043E\u0433\u043E \u0444\u043E\u0440\u0432\u0430\u0440\u0434\u0430.",
    cupAmbition: "\u041A\u0443\u0431\u043A\u043E\u0432\u044B\u0439 \u043F\u0440\u043E\u0440\u044B\u0432 \u041A\u0430\u0437\u0430\u043D\u0438 \u2014 \u0432\u0441\u043F\u043E\u043C\u043D\u0438\u0442\u044C \u043F\u043E\u0431\u0435\u0434\u043D\u044B\u0435 \u0442\u0440\u0430\u0434\u0438\u0446\u0438\u0438 \u0411\u0435\u0440\u0434\u044B\u0435\u0432\u0430.",
    keyIntrigue: "\u041A\u043E\u043C\u0443 \u0432\u044B\u043F\u0430\u0434\u0435\u0442 \u0441\u043E\u043C\u043D\u0438\u0442\u0435\u043B\u044C\u043D\u043E\u0435 \u0443\u0434\u043E\u0432\u043E\u043B\u044C\u0441\u0442\u0432\u0438\u0435 \u0435\u0445\u0430\u0442\u044C \u043D\u0430 \u0432\u044B\u0435\u0437\u0434 \u0432 \u041A\u0430\u0437\u0430\u043D\u044C \u043F\u043E\u0434 \u043F\u0440\u0435\u0441\u0441\u0438\u043D\u0433 \u0414\u0430\u043A\u0443?",
    studioQuote: {
      speaker: "\u0420\u043E\u043C\u0430\u043D \u041D\u0430\u0433\u0443\u0447\u0435\u0432",
      text: "\u041F\u0440\u043E\u0442\u0438\u0432 \u0420\u0443\u0431\u0438\u043D\u0430 \u043D\u0435 \u043B\u044E\u0431\u0438\u0442 \u0438\u0433\u0440\u0430\u0442\u044C \u043D\u0438 \u043E\u0434\u0438\u043D \u0433\u0440\u0430\u043D\u0434. \u0420\u0430\u0445\u0438\u043C\u043E\u0432 \u0432\u044B\u0441\u0442\u0440\u0430\u0438\u0432\u0430\u0435\u0442 \u0441\u0442\u0435\u043D\u0443, \u0447\u0435\u0440\u0435\u0437 \u043A\u043E\u0442\u043E\u0440\u0443\u044E \u043D\u0430\u0434\u043E \u043F\u0440\u043E\u0431\u0438\u0432\u0430\u0442\u044C\u0441\u044F 90 \u043C\u0438\u043D\u0443\u0442."
    }
  },
  "\u043A\u0440\u044B\u043B\u044C\u044F \u0441\u043E\u0432\u0435\u0442\u043E\u0432": {
    id: "krylya",
    name: "\u041A\u0440\u044B\u043B\u044C\u044F \u0421\u043E\u0432\u0435\u0442\u043E\u0432",
    city: "\u0421\u0430\u043C\u0430\u0440\u0430",
    coach: "\u0418\u0433\u043E\u0440\u044C \u041E\u0441\u0438\u043D\u044C\u043A\u0438\u043D",
    formation: "4-2-3-1",
    pot: 3,
    stars: ["\u0420\u043E\u043C\u0430\u043D \u0415\u0436\u043E\u0432", "\u0424\u0435\u0440\u043D\u0430\u043D\u0434\u043E \u041A\u043E\u0441\u0442\u0430\u043D\u0446\u0430", "\u0418\u0432\u0430\u043D \u0421\u0435\u0440\u0433\u0435\u0435\u0432", "\u0422\u043E\u043C\u0430\u0441 \u0413\u0430\u043B\u0434\u0430\u043C\u0435\u0441", "\u0418\u0432\u0430\u043D \u041B\u043E\u043C\u0430\u0435\u0432"],
    strengths: ["\u0423\u043C\u043D\u044B\u0439 \u043F\u043E\u0437\u0438\u0446\u0438\u043E\u043D\u043D\u044B\u0439 \u0444\u0443\u0442\u0431\u043E\u043B \u0441 \u043A\u043E\u0440\u043E\u0442\u043A\u0438\u043C \u043F\u0430\u0441\u043E\u043C \u043E\u0442 \u041E\u0441\u0438\u043D\u044C\u043A\u0438\u043D\u0430", "\u0412\u043E\u0437\u0432\u0440\u0430\u0449\u0435\u043D\u0438\u0435 \u043A\u0443\u0431\u043A\u043E\u0432\u043E\u0433\u043E \u0431\u043E\u043C\u0431\u0430\u0440\u0434\u0438\u0440\u0430 \u0418\u0432\u0430\u043D\u0430 \u0421\u0435\u0440\u0433\u0435\u0435\u0432\u0430", "\u041A\u0430\u0447\u0435\u0441\u0442\u0432\u0435\u043D\u043D\u044B\u0435 \u0441\u0442\u0430\u043D\u0434\u0430\u0440\u0442\u044B \u0447\u0438\u043B\u0438\u0439\u0446\u0430 \u0413\u0430\u043B\u0434\u0430\u043C\u0435\u0441\u0430"],
    vulnerabilities: ["\u041F\u043E\u0442\u0435\u0440\u0438 \u043A\u043E\u043D\u0446\u0435\u043D\u0442\u0440\u0430\u0446\u0438\u0438 \u043D\u0430 \u043F\u043E\u0441\u043B\u0435\u0434\u043D\u0438\u0445 \u043C\u0438\u043D\u0443\u0442\u0430\u0445 \u043C\u0430\u0442\u0447\u0435\u0439", "\u041C\u043E\u043B\u043E\u0434\u044B\u0435 \u0438\u0433\u0440\u043E\u043A\u0438 \u043F\u043E\u0440\u043E\u0439 \u0443\u0441\u0442\u0443\u043F\u0430\u044E\u0442 \u0432 \u0441\u0438\u043B\u043E\u0432\u043E\u0439 \u0431\u043E\u0440\u044C\u0431\u0435"],
    tactic: "\u041A\u043E\u043C\u0431\u0438\u043D\u0430\u0446\u0438\u043E\u043D\u043D\u0430\u044F \u0438\u0433\u0440\u0430 \u043D\u0438\u0437\u043E\u043C, \u0431\u044B\u0441\u0442\u0440\u044B\u0435 \u043F\u0435\u0440\u0435\u0432\u043E\u0434\u044B \u0441 \u0444\u043B\u0430\u043D\u0433\u0430 \u043D\u0430 \u0444\u043B\u0430\u043D\u0433 \u0438 \u043F\u043E\u0438\u0441\u043A \u0441\u0432\u043E\u0431\u043E\u0434\u043D\u044B\u0445 \u0437\u043E\u043D \u0432 \u043F\u043E\u043B\u0443\u0444\u043B\u0430\u043D\u0433\u0430\u0445.",
    cupAmbition: "\u041F\u043E\u0432\u0442\u043E\u0440\u0438\u0442\u044C \u0441\u043A\u0430\u0437\u043E\u0447\u043D\u044B\u0439 \u0444\u0438\u043D\u0430\u043B \u041A\u0443\u0431\u043A\u0430 2021 \u0433\u043E\u0434\u0430 \u0438 \u043F\u043E\u0440\u0430\u0434\u043E\u0432\u0430\u0442\u044C \u0421\u0430\u043C\u0430\u0440\u0443 \u043A\u0440\u0430\u0441\u0438\u0432\u043E\u0439 \u0438\u0433\u0440\u043E\u0439.",
    keyIntrigue: "\u0421\u043C\u043E\u0433\u0443\u0442 \u043B\u0438 \u0441\u0430\u043C\u0430\u0440\u0446\u044B \u0432 \u0433\u0440\u0443\u043F\u043F\u0435 \u043E\u0442\u043E\u043C\u0441\u0442\u0438\u0442\u044C \u043C\u043E\u0441\u043A\u043E\u0432\u0441\u043A\u0438\u043C \u043A\u043B\u0443\u0431\u0430\u043C \u0437\u0430 \u043F\u0440\u043E\u0448\u043B\u044B\u0435 \u043A\u0443\u0431\u043A\u043E\u0432\u044B\u0435 \u043F\u043E\u0440\u0430\u0436\u0435\u043D\u0438\u044F?",
    studioQuote: {
      speaker: "\u0410\u043D\u0434\u0440\u0435\u0439 \u0422\u0438\u0445\u043E\u043D\u043E\u0432",
      text: "\u041A\u0440\u044B\u043B\u044C\u044F \u2014 \u044D\u0442\u043E \u043B\u044E\u0431\u043E\u0432\u044C \u0432\u0441\u0435\u0445 \u0446\u0435\u043D\u0438\u0442\u0435\u043B\u0435\u0439 \u0444\u0443\u0442\u0431\u043E\u043B\u0430. \u041E\u0441\u0438\u043D\u044C\u043A\u0438\u043D \u0441\u0442\u0430\u0432\u0438\u0442 \u0441\u0430\u043C\u0443\u044E \u0441\u0438\u043C\u043F\u0430\u0442\u0438\u0447\u043D\u0443\u044E \u043A\u043E\u043C\u0431\u0438\u043D\u0430\u0446\u0438\u043E\u043D\u043D\u0443\u044E \u0438\u0433\u0440\u0443 \u0441\u0440\u0435\u0434\u0438 \u043A\u043B\u0443\u0431\u043E\u0432 3 \u043A\u043E\u0440\u0437\u0438\u043D\u044B."
    }
  },
  "\u0430\u0445\u043C\u0430\u0442": {
    id: "akhmat",
    name: "\u0410\u0445\u043C\u0430\u0442",
    city: "\u0413\u0440\u043E\u0437\u043D\u044B\u0439",
    coach: "\u0421\u0435\u0440\u0433\u0435\u0439 \u0422\u0430\u0448\u0443\u0435\u0432",
    formation: "4-2-3-1 / 4-3-3",
    pot: 3,
    stars: ["\u041B\u0435\u0447\u0438 \u0421\u0430\u0434\u0443\u043B\u0430\u0435\u0432", "\u0411\u0435\u0440\u043D\u0430\u0440\u0434 \u0411\u0435\u0440\u0438\u0448\u0430", "\u041D\u0430\u0434\u0438\u0440 \u0413\u0430\u043D\u0434\u0440\u0438", "\u041C\u0430\u043A\u0441\u0438\u043C \u0421\u0430\u043C\u043E\u0440\u043E\u0434\u043E\u0432", "\u0413\u0435\u043E\u0440\u0433\u0438 \u0428\u0435\u043B\u0438\u044F"],
    strengths: ["\u041D\u0435\u0432\u0435\u0440\u043E\u044F\u0442\u043D\u044B\u0439 \u0434\u0440\u0438\u0431\u043B\u0438\u043D\u0433 \u0438 \u0432\u0437\u0440\u044B\u0432\u043D\u0430\u044F \u0441\u043A\u043E\u0440\u043E\u0441\u0442\u044C \u041B\u0435\u0447\u0438 \u0421\u0430\u0434\u0443\u043B\u0430\u0435\u0432\u0430", "\u0422\u044F\u0436\u0435\u043B\u0435\u0439\u0448\u0430\u044F \u0434\u043B\u044F \u043B\u044E\u0431\u043E\u0433\u043E \u0433\u043E\u0441\u0442\u044F \u0430\u0442\u043C\u043E\u0441\u0444\u0435\u0440\u0430 \xAB\u0410\u0445\u043C\u0430\u0442 \u0410\u0440\u0435\u043D\u044B\xBB \u0432 \u0413\u0440\u043E\u0437\u043D\u043E\u043C", "\u0411\u043E\u0439\u0446\u043E\u0432\u0441\u043A\u0438\u0439 \u0434\u0443\u0445 \u0432 \u043A\u0443\u0431\u043A\u043E\u0432\u044B\u0445 \u0435\u0434\u0438\u043D\u043E\u0431\u043E\u0440\u0441\u0442\u0432\u0430\u0445"],
    vulnerabilities: ["\u0427\u0430\u0441\u0442\u044B\u0435 \u0443\u0434\u0430\u043B\u0435\u043D\u0438\u044F \u0438 \u0432\u0441\u043F\u044B\u0448\u043A\u0438 \u044D\u043C\u043E\u0446\u0438\u0439 \u0432 \u043A\u043B\u044E\u0447\u0435\u0432\u044B\u0435 \u043C\u043E\u043C\u0435\u043D\u0442\u044B", "\u041D\u0435\u0441\u0442\u0430\u0431\u0438\u043B\u044C\u043D\u043E\u0441\u0442\u044C \u0432\u0440\u0430\u0442\u0430\u0440\u0441\u043A\u043E\u0439 \u043B\u0438\u043D\u0438\u0438 \u043D\u0430 \u0432\u044B\u0445\u043E\u0434\u0430\u0445"],
    tactic: "\u0412\u044B\u0441\u043E\u043A\u0438\u0439 \u043F\u0440\u0435\u0441\u0441\u0438\u043D\u0433, \u0444\u043B\u0430\u043D\u0433\u043E\u0432\u044B\u0435 \u0440\u0435\u0439\u0434\u044B \u0421\u0430\u0434\u0443\u043B\u0430\u0435\u0432\u0430 \u0438 \u0411\u0435\u0440\u0438\u0448\u0438, \u043F\u043B\u043E\u0442\u043D\u0430\u044F \u043E\u043F\u0435\u043A\u0430 \u043B\u0438\u0434\u0435\u0440\u043E\u0432 \u0441\u043E\u043F\u0435\u0440\u043D\u0438\u043A\u0430.",
    cupAmbition: "\u042E\u0431\u0438\u043B\u0435\u0439\u043D\u044B\u0439 \u0442\u0440\u0438\u0443\u043C\u0444 \u2014 \u0440\u043E\u0432\u043D\u043E 20+ \u043B\u0435\u0442 \u0441 \u043B\u0435\u0433\u0435\u043D\u0434\u0430\u0440\u043D\u043E\u0439 \u043F\u043E\u0431\u0435\u0434\u044B \u0433\u0440\u043E\u0437\u043D\u0435\u043D\u0446\u0435\u0432 \u0432 \u041A\u0443\u0431\u043A\u0435 \u0420\u043E\u0441\u0441\u0438\u0438 2004 \u0433\u043E\u0434\u0430.",
    keyIntrigue: "\u041A\u043E\u043C\u0443 \u0438\u0437 \u043C\u043E\u0441\u043A\u043E\u0432\u0441\u043A\u0438\u0445 \u0433\u0440\u0430\u043D\u0434\u043E\u0432 \u0434\u043E\u0441\u0442\u0430\u043D\u0435\u0442\u0441\u044F \u0442\u044F\u0436\u0435\u043B\u044B\u0439 \u043A\u0443\u0431\u043A\u043E\u0432\u044B\u0439 \u0432\u044B\u0435\u0437\u0434 \u0432 \u0413\u0440\u043E\u0437\u043D\u044B\u0439 \u0432 \u0441\u0435\u0440\u0435\u0434\u0438\u043D\u0435 \u043D\u0435\u0434\u0435\u043B\u0438?",
    studioQuote: {
      speaker: "\u0420\u043E\u043C\u0430\u043D \u041D\u0430\u0433\u0443\u0447\u0435\u0432",
      text: "\u0412 \u0413\u0440\u043E\u0437\u043D\u043E\u043C \u043D\u0438\u043A\u043E\u043C\u0443 \u043B\u0435\u0433\u043A\u043E \u043D\u0435 \u0431\u044B\u0432\u0430\u0435\u0442. \u0415\u0441\u043B\u0438 \u0421\u0430\u0434\u0443\u043B\u0430\u0435\u0432 \u043B\u043E\u0432\u0438\u0442 \u043A\u0443\u0440\u0430\u0436, \u043E\u0441\u0442\u0430\u043D\u043E\u0432\u0438\u0442\u044C \u0410\u0445\u043C\u0430\u0442 \u043F\u0440\u0430\u043A\u0442\u0438\u0447\u0435\u0441\u043A\u0438 \u043D\u0435\u0432\u043E\u0437\u043C\u043E\u0436\u043D\u043E."
    }
  },
  "\u0444\u0430\u043A\u0435\u043B": {
    id: "fakel",
    name: "\u0424\u0430\u043A\u0435\u043B",
    city: "\u0412\u043E\u0440\u043E\u043D\u0435\u0436",
    coach: "\u0414\u043C\u0438\u0442\u0440\u0438\u0439 \u041F\u044F\u0442\u0438\u0431\u0440\u0430\u0442\u043E\u0432",
    formation: "3-5-2 / 5-3-2",
    pot: 3,
    stars: ["\u0415\u0432\u0433\u0435\u043D\u0438\u0439 \u041C\u0430\u0440\u043A\u043E\u0432", "\u0418\u043B\u044C\u043D\u0443\u0440 \u0410\u043B\u044C\u0448\u0438\u043D", "\u0421\u0435\u0440\u0433\u0435\u0439 \u0411\u043E\u0436\u0438\u043D", "\u0412\u044F\u0447\u0435\u0441\u043B\u0430\u0432 \u042F\u043A\u0438\u043C\u043E\u0432", "\u0410\u043B\u0435\u043A\u0441\u0430\u043D\u0434\u0440 \u0411\u0435\u043B\u0435\u043D\u043E\u0432"],
    strengths: ["\u041B\u0443\u0447\u0448\u0430\u044F \u0437\u0430\u043F\u043E\u043B\u043D\u044F\u0435\u043C\u043E\u0441\u0442\u044C \u0438 \u0441\u0430\u043C\u0430\u044F \u0431\u0435\u0448\u0435\u043D\u0430\u044F \u043F\u043E\u0434\u0434\u0435\u0440\u0436\u043A\u0430 \u0442\u0440\u0438\u0431\u0443\u043D \u0432 \u0412\u043E\u0440\u043E\u043D\u0435\u0436\u0435", "\u0422\u0430\u0440\u0430\u043D\u043D\u044B\u0439 \u0444\u043E\u0440\u0432\u0430\u0440\u0434 \u041C\u0430\u0440\u043A\u043E\u0432, \u0441\u043D\u0438\u043C\u0430\u044E\u0449\u0438\u0439 \u0432\u0435\u0441\u044C \u0432\u0442\u043E\u0440\u043E\u0439 \u044D\u0442\u0430\u0436", "\u041E\u043F\u044B\u0442\u043D\u0435\u0439\u0448\u0438\u0439 \u0411\u0435\u043B\u0435\u043D\u043E\u0432 \u043D\u0430 \u043F\u043E\u0441\u043B\u0435\u0434\u043D\u0435\u043C \u0440\u0443\u0431\u0435\u0436\u0435"],
    vulnerabilities: ["\u041D\u0435\u0445\u0432\u0430\u0442\u043A\u0430 \u043F\u043E\u0437\u0438\u0446\u0438\u043E\u043D\u043D\u043E\u0439 \u0432\u0430\u0440\u0438\u0430\u0442\u0438\u0432\u043D\u043E\u0441\u0442\u0438 \u0432 \u0430\u0442\u0430\u043A\u0435", "\u0412\u044B\u0441\u043E\u043A\u0438\u0439 \u0440\u0438\u0441\u043A \u0444\u043E\u043B\u043E\u0432 \u0438 \u043A\u0430\u0440\u0442\u043E\u0447\u0435\u043A \u0438\u0437-\u0437\u0430 \u0436\u0435\u0441\u0442\u043A\u043E\u0433\u043E \u0441\u0442\u0438\u043B\u044F"],
    tactic: "\xAB\u041E\u0433\u043D\u0435\u043E\u043F\u0430\u0441\u043D\u044B\u0439\xBB \u0441\u0438\u043B\u043E\u0432\u043E\u0439 \u0444\u0443\u0442\u0431\u043E\u043B: \u0435\u0434\u0438\u043D\u043E\u0431\u043E\u0440\u0441\u0442\u0432\u0430, \u0432\u0435\u0440\u0445\u043E\u0432\u044B\u0435 \u0434\u0443\u044D\u043B\u0438, \u043F\u043E\u0434\u0431\u043E\u0440\u044B \u0438 \u0441\u0442\u0430\u043D\u0434\u0430\u0440\u0442\u044B.",
    cupAmbition: "\u041F\u0440\u0435\u0432\u0440\u0430\u0442\u0438\u0442\u044C \u043A\u0430\u0436\u0434\u044B\u0439 \u0434\u043E\u043C\u0430\u0448\u043D\u0438\u0439 \u043A\u0443\u0431\u043A\u043E\u0432\u044B\u0439 \u043C\u0430\u0442\u0447 \u0432 \u043F\u0440\u0430\u0437\u0434\u043D\u0438\u043A \u0438 \u0432\u044B\u0431\u0438\u0442\u044C \u043A\u043E\u0433\u043E-\u0442\u043E \u0438\u0437 \u0444\u0430\u0432\u043E\u0440\u0438\u0442\u043E\u0432.",
    keyIntrigue: "\u0412\u043E\u0440\u043E\u043D\u0435\u0436 \u0436\u0434\u0435\u0442 \u0432 \u0433\u043E\u0441\u0442\u0438 \u0417\u0435\u043D\u0438\u0442 \u0438\u043B\u0438 \u0421\u043F\u0430\u0440\u0442\u0430\u043A \u2014 \u0431\u0438\u043B\u0435\u0442\u044B \u0440\u0430\u0437\u043B\u0435\u0442\u044F\u0442\u0441\u044F \u0437\u0430 15 \u043C\u0438\u043D\u0443\u0442!",
    studioQuote: {
      speaker: "\u0410\u043D\u0434\u0440\u0435\u0439 \u0422\u0438\u0445\u043E\u043D\u043E\u0432",
      text: "\u0424\u0430\u043A\u0435\u043B \u2014 \u044D\u0442\u043E \u043D\u0430\u0441\u0442\u043E\u044F\u0449\u0430\u044F \u0434\u0443\u0448\u0430 \u043F\u0440\u043E\u0432\u0438\u043D\u0446\u0438\u0430\u043B\u044C\u043D\u043E\u0433\u043E \u0444\u0443\u0442\u0431\u043E\u043B\u0430. \u0412 \u0412\u043E\u0440\u043E\u043D\u0435\u0436\u0435 \u0442\u0440\u0438\u0431\u0443\u043D\u044B \u0433\u043E\u043D\u044F\u0442 \u043A\u043E\u043C\u0430\u043D\u0434\u0443 \u0442\u0430\u043A, \u0447\u0442\u043E \u0438\u0441\u043A\u0440\u044B \u043B\u0435\u0442\u044F\u0442!"
    }
  },
  "\u0431\u0430\u043B\u0442\u0438\u043A\u0430": {
    id: "baltika",
    name: "\u0411\u0430\u043B\u0442\u0438\u043A\u0430",
    city: "\u041A\u0430\u043B\u0438\u043D\u0438\u043D\u0433\u0440\u0430\u0434",
    coach: "\u0410\u043D\u0434\u0440\u0435\u0439 \u0422\u0430\u043B\u0430\u043B\u0430\u0435\u0432",
    formation: "4-3-3 / 3-4-3",
    pot: 3,
    stars: ["\u0410\u043B\u0435\u043A\u0441 \u0424\u0435\u0440\u043D\u0430\u043D\u0434\u0435\u0441", "\u0412\u0438\u0442\u0430\u043B\u0438\u0439 \u041B\u0438\u0441\u0430\u043A\u043E\u0432\u0438\u0447", "\u041A\u0435\u0432\u0438\u043D \u0410\u043D\u0434\u0440\u0430\u0434\u0435", "\u041C\u0430\u043A\u0441\u0438\u043C \u0411\u043E\u0440\u0438\u0441\u043A\u043E", "\u0410\u043B\u0435\u043A\u0441\u0430\u043D\u0434\u0440 \u041E\u043F\u0430\u0440\u0438\u043D"],
    strengths: ["\u0424\u0438\u043D\u0430\u043B\u0438\u0441\u0442 \u041A\u0443\u0431\u043A\u0430 \u0420\u043E\u0441\u0441\u0438\u0438 2024 \u0433\u043E\u0434\u0430 \u2014 \u0437\u043D\u0430\u044E\u0442 \u0444\u043E\u0440\u043C\u0443\u043B\u0443 \u0443\u0441\u043F\u0435\u0445\u0430 \u0432 \u043F\u043B\u0435\u0439-\u043E\u0444\u0444", "\u0424\u0435\u0440\u043D\u0430\u043D\u0434\u0435\u0441 \u0438 \u041B\u0438\u0441\u0430\u043A\u043E\u0432\u0438\u0447 \u0443\u043C\u0435\u044E\u0442 \u0440\u0435\u0448\u0430\u0442\u044C \u044D\u043F\u0438\u0437\u043E\u0434\u044B \u0432 \u043E\u0434\u0438\u043D\u043E\u0447\u043A\u0443", "\u0421\u043F\u043B\u043E\u0447\u0435\u043D\u043D\u043E\u0441\u0442\u044C \u0438 \u0431\u0430\u043B\u0442\u0438\u0439\u0441\u043A\u0438\u0439 \u0445\u0430\u0440\u0430\u043A\u0442\u0435\u0440"],
    vulnerabilities: ["\u041F\u0435\u0440\u0435\u0441\u0442\u0440\u043E\u0439\u043A\u0430 \u0441\u043E\u0441\u0442\u0430\u0432\u0430 \u043F\u043E\u0434 \u0442\u0440\u0435\u0431\u043E\u0432\u0430\u043D\u0438\u044F \u0422\u0430\u043B\u0430\u043B\u0430\u0435\u0432\u0430", "\u0422\u0440\u0443\u0434\u043D\u043E\u0441\u0442\u0438 \u043F\u0440\u0438 \u0432\u0437\u043B\u043E\u043C\u0435 \u043F\u043B\u043E\u0442\u043D\u043E\u0439 \u043E\u0431\u043E\u0440\u043E\u043D\u044B"],
    tactic: "\u0424\u0438\u0437\u0438\u0447\u0435\u0441\u043A\u0438 \u043C\u043E\u0449\u043D\u044B\u0439 \u043F\u0440\u0435\u0441\u0441\u0438\u043D\u0433, \u0444\u043B\u0430\u043D\u0433\u043E\u0432\u044B\u0435 \u043F\u043E\u0434\u0430\u0447\u0438 \u0438 \u0431\u044B\u0441\u0442\u0440\u044B\u0439 \u0432\u043E\u0437\u0432\u0440\u0430\u0442 \u043C\u044F\u0447\u0430.",
    cupAmbition: "\u0414\u043E\u043A\u0430\u0437\u0430\u0442\u044C, \u0447\u0442\u043E \u043F\u0440\u043E\u0448\u043B\u044B\u0439 \u0444\u0438\u043D\u0430\u043B \u0432 \u041B\u0443\u0436\u043D\u0438\u043A\u0430\u0445 \u043D\u0435 \u0431\u044B\u043B \u0441\u043B\u0443\u0447\u0430\u0439\u043D\u043E\u0441\u0442\u044C\u044E.",
    keyIntrigue: "\u0421\u043C\u043E\u0436\u0435\u0442 \u043B\u0438 \u0411\u0430\u043B\u0442\u0438\u043A\u0430 \u043F\u043E\u0432\u0442\u043E\u0440\u0438\u0442\u044C \u0441\u0432\u043E\u0439 \u043A\u0443\u0431\u043A\u043E\u0432\u044B\u0439 \u0444\u0435\u043D\u043E\u043C\u0435\u043D \u0438 \u0441\u043D\u043E\u0432\u0430 \u0441\u0442\u0430\u0442\u044C \u0433\u0440\u043E\u0437\u043E\u0439 \u0444\u0430\u0432\u043E\u0440\u0438\u0442\u043E\u0432?",
    studioQuote: {
      speaker: "\u0420\u043E\u043C\u0430\u043D \u041D\u0430\u0433\u0443\u0447\u0435\u0432",
      text: "\u0411\u0430\u043B\u0442\u0438\u043A\u0430 \u0443\u0436\u0435 \u0432\u043B\u044E\u0431\u0438\u043B\u0430 \u0432 \u0441\u0435\u0431\u044F \u0432\u0441\u044E \u0441\u0442\u0440\u0430\u043D\u0443 \u043A\u0443\u0431\u043A\u043E\u0432\u044B\u043C \u043F\u043E\u0445\u043E\u0434\u043E\u043C. \u041D\u0435\u0434\u043E\u043E\u0446\u0435\u043D\u0438\u0432\u0430\u0442\u044C \u041A\u0430\u043B\u0438\u043D\u0438\u043D\u0433\u0440\u0430\u0434 \u043D\u0435\u043B\u044C\u0437\u044F \u043D\u0438 \u0432 \u043A\u043E\u0435\u043C \u0441\u043B\u0443\u0447\u0430\u0435."
    }
  },
  "\u0430\u043A\u0440\u043E\u043D": {
    id: "akron",
    name: "\u0410\u043A\u0440\u043E\u043D",
    city: "\u0422\u043E\u043B\u044C\u044F\u0442\u0442\u0438",
    coach: "\u0417\u0430\u0443\u0440 \u0422\u0435\u0434\u0435\u0435\u0432",
    formation: "4-3-3",
    pot: 4,
    stars: ["\u0410\u0440\u0442\u0451\u043C \u0414\u0437\u044E\u0431\u0430", "\u0421\u0442\u0435\u0444\u0430\u043D \u041B\u043E\u043D\u0447\u0430\u0440", "\u0421\u043E\u043B\u0442\u043C\u0443\u0440\u0430\u0434 \u0411\u0430\u043A\u0430\u0435\u0432", "\u0416\u0438\u043B\u0441\u043E\u043D \u0422\u0430\u0432\u0430\u0440\u0435\u0448", "\u0421\u0435\u0440\u0433\u0435\u0439 \u0412\u043E\u043B\u043A\u043E\u0432"],
    strengths: ["\u0424\u0430\u043A\u0442\u043E\u0440 \u0432\u0435\u043B\u0438\u043A\u043E\u0433\u043E \u0410\u0440\u0442\u0451\u043C\u0430 \u0414\u0437\u044E\u0431\u044B \u2014 \u0445\u0430\u0440\u0438\u0437\u043C\u0430, \u0441\u043A\u0438\u0434\u043A\u0438, \u0433\u043E\u043B\u044B \u0438 \u0440\u0430\u0437\u0434\u0435\u0432\u0430\u043B\u043A\u0430", "\u0421\u043C\u0435\u043B\u044B\u0439 \u043A\u043E\u043C\u0431\u0438\u043D\u0430\u0446\u0438\u043E\u043D\u043D\u044B\u0439 \u0441\u0442\u0438\u043B\u044C \u0417\u0430\u0443\u0440\u0430 \u0422\u0435\u0434\u0435\u0435\u0432\u0430", "\u041D\u0435\u0432\u0435\u0440\u043E\u044F\u0442\u043D\u0430\u044F \u043A\u0443\u0431\u043A\u043E\u0432\u0430\u044F \u0438\u0441\u0442\u043E\u0440\u0438\u044F (\u0437\u043D\u0430\u043C\u0435\u043D\u0438\u0442\u044B\u0439 \u0432\u044B\u0431\u0438\u0432\u0430\u0442\u0435\u043B\u044C \u043C\u043E\u0441\u043A\u043E\u0432\u0441\u043A\u0438\u0445 \u043A\u043B\u0443\u0431\u043E\u0432)"],
    vulnerabilities: ["\u041F\u0440\u043E\u0432\u0430\u043B\u044B \u043F\u0440\u0438 \u0431\u044B\u0441\u0442\u0440\u044B\u0445 \u0432\u0441\u0442\u0440\u0435\u0447\u043D\u044B\u0445 \u043A\u043E\u043D\u0442\u0440\u0430\u0442\u0430\u043A\u0430\u0445 \u0442\u043E\u043F-\u043A\u043B\u0443\u0431\u043E\u0432", "\u041E\u0433\u0440\u0430\u043D\u0438\u0447\u0435\u043D\u043D\u0430\u044F \u043E\u0431\u043E\u0440\u043E\u043D\u0438\u0442\u0435\u043B\u044C\u043D\u0430\u044F \u0433\u043B\u0443\u0431\u0438\u043D\u0430"],
    tactic: "\u0421\u043C\u0435\u043B\u0430\u044F \u043F\u043E\u0437\u0438\u0446\u0438\u043E\u043D\u043D\u0430\u044F \u0438\u0433\u0440\u0430, \u0440\u043E\u0437\u044B\u0433\u0440\u044B\u0448 \u0447\u0435\u0440\u0435\u0437 \u0446\u0435\u043D\u0442\u0440 \u043F\u043E\u043B\u044F \u0438 \u0438\u0441\u043F\u043E\u043B\u044C\u0437\u043E\u0432\u0430\u043D\u0438\u0435 \u0433\u0430\u0431\u0430\u0440\u0438\u0442\u043E\u0432 \u0414\u0437\u044E\u0431\u044B \u0432 \u0448\u0442\u0440\u0430\u0444\u043D\u043E\u0439.",
    cupAmbition: "\u041F\u0440\u043E\u0434\u043E\u043B\u0436\u0438\u0442\u044C \u043B\u0435\u0433\u0435\u043D\u0434\u0443 \xAB\u0433\u0440\u043E\u0437\u044B \u0430\u0432\u0442\u043E\u0440\u0438\u0442\u0435\u0442\u043E\u0432\xBB \u0438 \u0432\u044B\u0439\u0442\u0438 \u0432 \u043A\u0443\u0431\u043A\u043E\u0432\u0443\u044E \u0432\u0435\u0441\u043D\u0443.",
    keyIntrigue: "\u041C\u0430\u0442\u0447 \u0410\u043A\u0440\u043E\u043D\u0430 \u043F\u0440\u043E\u0442\u0438\u0432 \u0421\u043F\u0430\u0440\u0442\u0430\u043A\u0430 \u0438\u043B\u0438 \u0417\u0435\u043D\u0438\u0442\u0430 \u2014 \u043B\u0438\u0447\u043D\u0430\u044F \u0432\u0435\u043D\u0434\u0435\u0442\u0442\u0430 \u0434\u043B\u044F \u0410\u0440\u0442\u0451\u043C\u0430 \u0414\u0437\u044E\u0431\u044B!",
    studioQuote: {
      speaker: "\u0413\u0435\u0440\u043C\u0430\u043D El Classico",
      text: "\u0410\u043A\u0440\u043E\u043D \u2014 \u0441\u0430\u043C\u0430\u044F \u043C\u0435\u0434\u0438\u0439\u043D\u0430\u044F \u0438 \u0434\u0435\u0440\u0437\u043A\u0430\u044F \u043A\u043E\u043C\u0430\u043D\u0434\u0430 \u0420\u041F\u041B \u043F\u0440\u044F\u043C\u043E \u0441\u0435\u0439\u0447\u0430\u0441! \u0421 \u0414\u0437\u044E\u0431\u043E\u0439 \u043E\u043D\u0438 \u0441\u043F\u043E\u0441\u043E\u0431\u043D\u044B \u0440\u0430\u0437\u043E\u0440\u0432\u0430\u0442\u044C \u043B\u044E\u0431\u043E\u0439 \u0448\u0430\u0431\u043B\u043E\u043D!"
    }
  },
  "\u0434\u0438\u043D\u0430\u043C\u043E \u043C\u0430\u0445\u0430\u0447\u043A\u0430\u043B\u0430": {
    id: "dynamo_mkh",
    name: "\u0414\u0438\u043D\u0430\u043C\u043E \u041C\u0430\u0445\u0430\u0447\u043A\u0430\u043B\u0430",
    city: "\u041C\u0430\u0445\u0430\u0447\u043A\u0430\u043B\u0430",
    coach: "\u0425\u0430\u0441\u0430\u043D\u0431\u0438 \u0411\u0438\u0434\u0436\u0438\u0435\u0432",
    formation: "5-3-2 / 5-4-1",
    pot: 4,
    stars: ["\u042D\u0433\u0430\u0448 \u041A\u0430\u0441\u0438\u043D\u0442\u0443\u0440\u0430", "\u0412\u0430\u043B\u0435\u043D\u0442\u0438\u043D \u041F\u0430\u043B\u044C\u0446\u0435\u0432", "\u0422\u0435\u043C\u0438\u0440\u043A\u0430\u043D \u0421\u0443\u043D\u0434\u0443\u043A\u043E\u0432", "\u0414\u0430\u0432\u0438\u0434 \u0412\u043E\u043B\u043A", "\u041C\u043E\u0445\u0430\u043C\u043C\u0430\u0434\u0436\u0430\u0432\u0430\u0434 \u0425\u043E\u0441\u0441\u0435\u0439\u043D\u043D\u0435\u0434\u0436\u0430\u0434"],
    strengths: ["\u041E\u0434\u043D\u0430 \u0438\u0437 \u043B\u0443\u0447\u0448\u0438\u0445 \u043F\u043E\u0437\u0438\u0446\u0438\u043E\u043D\u043D\u044B\u0445 \u043E\u0431\u043E\u0440\u043E\u043D \u0432 \u0441\u0442\u0440\u0430\u043D\u0435 \u2014 \u0436\u0435\u043B\u0435\u0437\u043E\u0431\u0435\u0442\u043E\u043D\u043D\u0430\u044F \u0434\u0438\u0441\u0446\u0438\u043F\u043B\u0438\u043D\u0430", "\u041A\u0430\u0441\u0438\u043D\u0442\u0443\u0440\u0430 \u0438 \u0438\u0440\u0430\u043D\u0435\u0446 \u0414\u0436\u0430\u0432\u0430\u0434 \u0441\u043F\u043E\u0441\u043E\u0431\u043D\u044B \u0443\u0431\u0435\u0436\u0430\u0442\u044C \u0432 \u0441\u043C\u0435\u0440\u0442\u0435\u043B\u044C\u043D\u0443\u044E \u043A\u043E\u043D\u0442\u0440\u0430\u0442\u0430\u043A\u0443", "\u0414\u0430\u0433\u0435\u0441\u0442\u0430\u043D\u0441\u043A\u0438\u0439 \u043D\u0435\u0443\u0441\u0442\u0443\u043F\u0447\u0438\u0432\u044B\u0439 \u0434\u0443\u0445"],
    vulnerabilities: ["\u041D\u0438\u0437\u043A\u0430\u044F \u0440\u0435\u0437\u0443\u043B\u044C\u0442\u0430\u0442\u0438\u0432\u043D\u043E\u0441\u0442\u044C \u2014 \u043C\u0430\u043B\u043E \u0441\u043E\u0437\u0434\u0430\u044E\u0442 \u043C\u043E\u043C\u0435\u043D\u0442\u043E\u0432 \u0441 \u0438\u0433\u0440\u044B", "\u0421\u043B\u043E\u0436\u043D\u043E \u043E\u0442\u044B\u0433\u0440\u044B\u0432\u0430\u0442\u044C\u0441\u044F, \u0435\u0441\u043B\u0438 \u043F\u0440\u043E\u043F\u0443\u0441\u0442\u0438\u043B\u0438 \u043F\u0435\u0440\u0432\u044B\u043C\u0438"],
    tactic: "\u042D\u0448\u0435\u043B\u043E\u043D\u0438\u0440\u043E\u0432\u0430\u043D\u043D\u044B\u0439 \u043D\u0438\u0437\u043A\u0438\u0439 \u0431\u043B\u043E\u043A, \u043C\u0438\u043D\u0438\u043C\u0443\u043C \u0441\u0432\u043E\u0431\u043E\u0434\u043D\u043E\u0433\u043E \u043F\u0440\u043E\u0441\u0442\u0440\u0430\u043D\u0441\u0442\u0432\u0430 \u0443 \u0441\u0432\u043E\u0438\u0445 \u0432\u043E\u0440\u043E\u0442 \u0438 \u0440\u0430\u0437\u044F\u0449\u0438\u0435 \u043A\u043E\u043D\u0442\u0440\u0430\u0442\u0430\u043A\u0438 \u0447\u0435\u0440\u0435\u0437 \u041A\u0430\u0441\u0438\u043D\u0442\u0443\u0440\u0443.",
    cupAmbition: "\u0421\u0443\u0445\u0438\u0435 \u043C\u0430\u0442\u0447\u0438, \u0441\u0435\u0440\u0438\u0438 \u043F\u0435\u043D\u0430\u043B\u044C\u0442\u0438 \u0438 \u0441\u0435\u043D\u0441\u0430\u0446\u0438\u043E\u043D\u043D\u044B\u0439 \u0432\u044B\u0445\u043E\u0434 \u0432 \u043F\u043B\u0435\u0439-\u043E\u0444\u0444 \u041F\u0443\u0442\u0438 \u0420\u041F\u041B.",
    keyIntrigue: "\u041A\u043E\u043C\u0443 \u043D\u0435 \u043F\u043E\u0432\u0435\u0437\u0435\u0442 \u0432\u0437\u043B\u0430\u043C\u044B\u0432\u0430\u0442\u044C \u043A\u0430\u0441\u043F\u0438\u0439\u0441\u043A\u0443\u044E \u0441\u0442\u0435\u043D\u0443 \u0432 \u041A\u0430\u0441\u043F\u0438\u0439\u0441\u043A\u0435?",
    studioQuote: {
      speaker: "\u0410\u043D\u0434\u0440\u0435\u0439 \u0422\u0438\u0445\u043E\u043D\u043E\u0432",
      text: "\u0412\u0441\u043A\u0440\u044B\u0442\u044C \u043E\u0431\u043E\u0440\u043E\u043D\u0443 \u041C\u0430\u0445\u0430\u0447\u043A\u0430\u043B\u044B \u2014 \u0437\u0430\u0434\u0430\u0447\u0430 \u0441\u043E \u0437\u0432\u0435\u0437\u0434\u043E\u0447\u043A\u043E\u0439 \u0434\u0430\u0436\u0435 \u0434\u043B\u044F \u0417\u0435\u043D\u0438\u0442\u0430 \u0438 \u0421\u043F\u0430\u0440\u0442\u0430\u043A\u0430. \u041F\u0430\u043B\u044C\u0446\u0435\u0432 \u0438 \u0412\u043E\u043B\u043A \u0442\u0430\u043C \u0441\u0442\u0435\u043B\u044F\u0442\u0441\u044F \u043F\u043E\u0434 \u043A\u0430\u0436\u0434\u044B\u0439 \u0443\u0434\u0430\u0440."
    }
  },
  "\u043E\u0440\u0435\u043D\u0431\u0443\u0440\u0433": {
    id: "orenburg",
    name: "\u041E\u0440\u0435\u043D\u0431\u0443\u0440\u0433",
    city: "\u041E\u0440\u0435\u043D\u0431\u0443\u0440\u0433",
    coach: "\u0412\u043B\u0430\u0434\u0438\u043C\u0438\u0440 \u0421\u043B\u0438\u0448\u043A\u043E\u0432\u0438\u0447",
    formation: "4-3-3",
    pot: 4,
    stars: ["\u0411\u0440\u0430\u0439\u0430\u043D \u041C\u0430\u043D\u0441\u0438\u043B\u044C\u044F", "\u0425\u043E\u0440\u0434\u0438 \u0422\u043E\u043C\u043F\u0441\u043E\u043D", "\u041C\u0430\u0442\u0438\u0430\u0441 \u041F\u0435\u0440\u0435\u0441", "\u041C\u043E\u0445\u0430\u043C\u043C\u0430\u0434 \u0413\u043E\u0440\u0431\u0430\u043D\u0438", "\u0411\u043E\u0433\u0434\u0430\u043D \u041C\u043E\u0441\u043A\u0432\u0438\u0447\u0451\u0432"],
    strengths: ["\u041B\u0430\u0442\u0438\u043D\u043E\u0430\u043C\u0435\u0440\u0438\u043A\u0430\u043D\u0441\u043A\u0430\u044F \u0442\u0435\u0445\u043D\u0438\u043A\u0430 \u0438 \u0432\u044B\u0441\u043E\u043A\u0430\u044F \u0441\u043A\u043E\u0440\u043E\u0441\u0442\u044C \u043D\u0430 \u0438\u0441\u043A\u0443\u0441\u0441\u0442\u0432\u0435\u043D\u043D\u043E\u043C \u043F\u043E\u043A\u0440\u044B\u0442\u0438\u0438", "\u041E\u043F\u0430\u0441\u043D\u0435\u0439\u0448\u0438\u0435 \u0441\u0442\u0430\u043D\u0434\u0430\u0440\u0442\u044B \u041C\u0430\u0442\u0438\u0430\u0441\u0430 \u041F\u0435\u0440\u0435\u0441\u0430", "\u041C\u043E\u043B\u043E\u0434\u043E\u0439 \u0433\u043E\u043B\u043A\u0438\u043F\u0435\u0440 \u041C\u043E\u0441\u043A\u0432\u0438\u0447\u0451\u0432, \u0431\u0435\u0440\u0443\u0449\u0438\u0439 \u043F\u0435\u043D\u0430\u043B\u044C\u0442\u0438"],
    vulnerabilities: ["\u041F\u0435\u0440\u0438\u043E\u0434\u0438\u0447\u0435\u0441\u043A\u0430\u044F \u0430\u043D\u0430\u0440\u0445\u0438\u044F \u0432 \u043E\u043F\u043E\u0440\u043D\u043E\u0439 \u0437\u043E\u043D\u0435 \u043F\u0440\u0438 \u043F\u043E\u0442\u0435\u0440\u044F\u0445", "\u0421\u043B\u0430\u0431\u0430\u044F \u0438\u0433\u0440\u0430 \u043D\u0430 \u043D\u0430\u0442\u0443\u0440\u0430\u043B\u044C\u043D\u044B\u0445 \u043C\u043E\u043A\u0440\u044B\u0445 \u043F\u043E\u043B\u044F\u0445 \u043D\u0430 \u0432\u044B\u0435\u0437\u0434\u0435"],
    tactic: "\u0411\u044B\u0441\u0442\u0440\u044B\u0435 \u043F\u0435\u0440\u0435\u0445\u043E\u0434\u044B, \u0438\u0433\u0440\u0430 \u043E\u0434\u0438\u043D \u0432 \u043E\u0434\u0438\u043D \u043D\u0430 \u0444\u043B\u0430\u043D\u0433\u0430\u0445 \u0447\u0435\u0440\u0435\u0437 \u041C\u0430\u043D\u0441\u0438\u043B\u044C\u044E \u0438 \u0422\u043E\u043C\u043F\u0441\u043E\u043D\u0430, \u0430\u0433\u0440\u0435\u0441\u0441\u0438\u044F \u0432 \u0448\u0442\u0440\u0430\u0444\u043D\u043E\u0439.",
    cupAmbition: "\u0412\u044B\u0439\u0442\u0438 \u0438\u0437 \u0433\u0440\u0443\u043F\u043F\u044B \u0438 \u0443\u0441\u0442\u0440\u043E\u0438\u0442\u044C \u043F\u0440\u0430\u0437\u0434\u043D\u0438\u043A \u0432 \u041E\u0440\u0435\u043D\u0431\u0443\u0440\u0433\u0435.",
    keyIntrigue: "\u0421\u043C\u043E\u0436\u0435\u0442 \u043B\u0438 \u0421\u043B\u0438\u0448\u043A\u043E\u0432\u0438\u0447 \u043F\u043E\u0432\u0442\u043E\u0440\u0438\u0442\u044C \u0441\u0432\u043E\u0439 \u043A\u0443\u0431\u043A\u043E\u0432\u044B\u0439 \u043A\u0443\u0440\u0430\u0436, \u043A\u043E\u0442\u043E\u0440\u044B\u0439 \u0431\u044B\u043B \u0443 \u043D\u0435\u0433\u043E \u0432 \u0421\u043F\u0430\u0440\u0442\u0430\u043A\u0435?",
    studioQuote: {
      speaker: "\u0420\u043E\u043C\u0430\u043D \u041D\u0430\u0433\u0443\u0447\u0435\u0432",
      text: "\u041E\u0440\u0435\u043D\u0431\u0443\u0440\u0433 \u043D\u0430 \u0440\u043E\u0434\u043D\u043E\u043C \u0433\u0430\u0437\u043E\u043D\u0435 \u2014 \u044D\u0442\u043E \u0443\u0440\u0430\u0433\u0430\u043D. \u041E\u043D\u0438 \u043D\u0435 \u0431\u043E\u044F\u0442\u0441\u044F \u043D\u0438\u043A\u043E\u0433\u043E \u0438 \u0438\u0433\u0440\u0430\u044E\u0442 \u0432 \u0430\u0442\u0430\u043A\u0443 \u0441 \u043E\u0442\u043A\u0440\u044B\u0442\u044B\u043C \u0437\u0430\u0431\u0440\u0430\u043B\u043E\u043C."
    }
  },
  "\u0440\u043E\u0434\u0438\u043D\u0430": {
    id: "rodina",
    name: "\u0420\u043E\u0434\u0438\u043D\u0430",
    city: "\u041C\u043E\u0441\u043A\u0432\u0430",
    coach: "\u0424\u0438\u043B\u0438\u043F\u043F \u0421\u043E\u043A\u043E\u043B\u0438\u043D\u0441\u043A\u0438\u0439",
    formation: "4-3-3",
    pot: 4,
    stars: ["\u0419\u043E\u0440\u0434\u0438 \u0420\u0435\u0439\u043D\u0430", "\u0410\u043C\u0443\u0440 \u041A\u0430\u043B\u043C\u044B\u043A\u043E\u0432", "\u0410\u043B\u0435\u043A\u0441\u0430\u043D\u0434\u0440 \u042E\u0448\u0438\u043D", "\u0410\u043B\u0430\u043D \u0411\u0430\u0433\u0430\u0435\u0432", "\u0414\u044D\u0432\u0438\u0434 \u0421\u0430\u043D\u0433\u0430\u0440\u0435"],
    strengths: ["\u041E\u043F\u044B\u0442\u043D\u044B\u0435 \u043B\u0435\u0433\u0438\u043E\u043D\u0435\u0440\u044B \u0432\u043E \u0433\u043B\u0430\u0432\u0435 \u0441 \u043F\u0435\u0440\u0443\u0430\u043D\u0446\u0435\u043C \u0420\u0435\u0439\u043D\u043E\u0439", "\u0410\u0442\u043B\u0435\u0442\u0438\u0447\u043D\u0430\u044F \u043B\u0438\u043D\u0438\u044F \u0430\u0442\u0430\u043A\u0438 \u0441 \u041A\u0430\u043B\u043C\u044B\u043A\u043E\u0432\u044B\u043C", "\u041E\u0442\u0441\u0443\u0442\u0441\u0442\u0432\u0438\u0435 \u0442\u0443\u0440\u043D\u0438\u0440\u043D\u043E\u0433\u043E \u0434\u0430\u0432\u043B\u0435\u043D\u0438\u044F"],
    vulnerabilities: ["\u041D\u0435\u0445\u0432\u0430\u0442\u043A\u0430 \u043E\u043F\u044B\u0442\u0430 \u043C\u0430\u0442\u0447\u0435\u0439 \u0442\u043E\u043F-\u0443\u0440\u043E\u0432\u043D\u044F \u0432 \u0420\u041F\u041B", "\u041F\u0440\u043E\u0431\u043B\u0435\u043C\u044B \u0441 \u043F\u043E\u0437\u0438\u0446\u0438\u043E\u043D\u043D\u043E\u0439 \u043E\u0431\u043E\u0440\u043E\u043D\u043E\u0439 \u043F\u0440\u043E\u0442\u0438\u0432 \u0442\u043E\u043F-\u043A\u043B\u0443\u0431\u043E\u0432"],
    tactic: "\u041A\u043E\u043D\u0442\u0440\u0430\u0442\u0430\u043A\u0443\u044E\u0449\u0438\u0439 \u0444\u0443\u0442\u0431\u043E\u043B \u0441 \u043E\u043F\u043E\u0440\u043E\u0439 \u043D\u0430 \u0438\u043D\u0434\u0438\u0432\u0438\u0434\u0443\u0430\u043B\u044C\u043D\u044B\u0439 \u0434\u0440\u0438\u0431\u043B\u0438\u043D\u0433 \u0420\u0435\u0439\u043D\u044B \u0438 \u0433\u0430\u0431\u0430\u0440\u0438\u0442\u044B \u041A\u0430\u043B\u043C\u044B\u043A\u043E\u0432\u0430.",
    cupAmbition: "\u0413\u0440\u043E\u043C\u043A\u043E \u0437\u0430\u044F\u0432\u0438\u0442\u044C \u043E \u0441\u0435\u0431\u0435 \u043D\u0430 \u0432\u0441\u044E \u0420\u043E\u0441\u0441\u0438\u044E \u0432 \u043A\u0432\u0430\u0440\u0442\u0435\u0442\u0435 \u041F\u0443\u0442\u0438 \u0420\u041F\u041B.",
    keyIntrigue: "\u041C\u043E\u0441\u043A\u043E\u0432\u0441\u043A\u0438\u0435 \u0434\u0435\u0440\u0431\u0438 \u0434\u043B\u044F \u0420\u043E\u0434\u0438\u043D\u044B \u2014 \u0438\u0434\u0435\u0430\u043B\u044C\u043D\u044B\u0439 \u0448\u0430\u043D\u0441 \u0434\u043E\u043A\u0430\u0437\u0430\u0442\u044C \u0441\u0432\u043E\u044E \u0441\u043E\u0441\u0442\u043E\u044F\u0442\u0435\u043B\u044C\u043D\u043E\u0441\u0442\u044C.",
    studioQuote: {
      speaker: "\u0410\u043D\u0434\u0440\u0435\u0439 \u0422\u0438\u0445\u043E\u043D\u043E\u0432",
      text: "\u0420\u043E\u0434\u0438\u043D\u0430 \u0433\u043E\u043B\u043E\u0434\u043D\u0430 \u0434\u043E \u0431\u043E\u043B\u044C\u0448\u0438\u0445 \u043F\u043E\u0431\u0435\u0434. \u0414\u043B\u044F \u043D\u0438\u0445 \u043A\u0430\u0436\u0434\u044B\u0439 \u043C\u0430\u0442\u0447 \u043F\u0440\u043E\u0442\u0438\u0432 \u043A\u043B\u0443\u0431\u0430 \u0420\u041F\u041B \u2014 \u043A\u0430\u043A \u0444\u0438\u043D\u0430\u043B \u041B\u0438\u0433\u0438 \u0427\u0435\u043C\u043F\u0438\u043E\u043D\u043E\u0432."
    }
  }
};

function getClubDossier(teamNameOrId) {
  const q2 = String(teamNameOrId || "").toLowerCase().trim();
  for (const [key, dossier] of Object.entries(RPL_CLUB_DOSSIERS)) {
    if (q2.includes(key) || dossier.name.toLowerCase().includes(q2) || dossier.id.toLowerCase() === q2) {
      return dossier;
    }
  }
  return null;
}

var WARMUP_DIALOGUES = { cup_rpl: [], cup_regions: [], media_cup: [] };

var DERBY_NARRATIVES = {
  "\u0441\u043F\u0430\u0440\u0442\u0430\u043A-\u0437\u0435\u043D\u0438\u0442": "\u0414\u0415\u0420\u0411\u0418 \u0414\u0412\u0423\u0425 \u0421\u0422\u041E\u041B\u0418\u0426! \u041F\u0440\u0438\u043D\u0446\u0438\u043F\u0438\u0430\u043B\u044C\u043D\u0435\u0439\u0448\u0435\u0435 \u043F\u0440\u043E\u0442\u0438\u0432\u043E\u0441\u0442\u043E\u044F\u043D\u0438\u0435 \u0441\u0442\u0440\u0430\u043D\u044B \u0432 \u043E\u0434\u043D\u043E\u0439 \u0433\u0440\u0443\u043F\u043F\u0435!",
  "\u0437\u0435\u043D\u0438\u0442-\u0441\u043F\u0430\u0440\u0442\u0430\u043A": "\u0414\u0415\u0420\u0411\u0418 \u0414\u0412\u0423\u0425 \u0421\u0422\u041E\u041B\u0418\u0426! \u041F\u0440\u0438\u043D\u0446\u0438\u043F\u0438\u0430\u043B\u044C\u043D\u0435\u0439\u0448\u0435\u0435 \u043F\u0440\u043E\u0442\u0438\u0432\u043E\u0441\u0442\u043E\u044F\u043D\u0438\u0435 \u0441\u0442\u0440\u0430\u043D\u044B \u0432 \u043E\u0434\u043D\u043E\u0439 \u0433\u0440\u0443\u043F\u043F\u0435!",
  "\u0441\u043F\u0430\u0440\u0442\u0430\u043A-\u0446\u0441\u043A\u0430": "\u0413\u041B\u0410\u0412\u041D\u041E\u0415 \u041C\u041E\u0421\u041A\u041E\u0412\u0421\u041A\u041E\u0415 \u0414\u0415\u0420\u0411\u0418! \u042D\u043C\u043E\u0446\u0438\u0438 \u0437\u0430\u0448\u043A\u0430\u043B\u0438\u0432\u0430\u044E\u0442, \u0431\u043E\u043B\u0435\u043B\u044C\u0449\u0438\u043A\u0438 \u0437\u0430\u043C\u0435\u0440\u043B\u0438 \u0443 \u044D\u043A\u0440\u0430\u043D\u043E\u0432!",
  "\u0446\u0441\u043A\u0430-\u0441\u043F\u0430\u0440\u0442\u0430\u043A": "\u0413\u041B\u0410\u0412\u041D\u041E\u0415 \u041C\u041E\u0421\u041A\u041E\u0412\u0421\u041A\u041E\u0415 \u0414\u0415\u0420\u0411\u0418! \u041D\u0435\u0432\u0435\u0440\u043E\u044F\u0442\u043D\u044B\u0439 \u0436\u0440\u0435\u0431\u0438\u0439 \u0441\u0432\u0435\u043B \u043A\u0440\u0430\u0441\u043D\u043E-\u0431\u0435\u043B\u044B\u0445 \u0438 \u0430\u0440\u043C\u0435\u0439\u0446\u0435\u0432!",
  "\u0441\u043F\u0430\u0440\u0442\u0430\u043A-\u0434\u0438\u043D\u0430\u043C\u043E": "\u0421\u0422\u0410\u0420\u0415\u0419\u0428\u0415\u0415 \u041C\u041E\u0421\u041A\u041E\u0412\u0421\u041A\u041E\u0415 \u0414\u0415\u0420\u0411\u0418! \u0418\u0441\u0442\u043E\u0440\u0438\u044F \u043F\u0440\u043E\u0442\u0438\u0432\u043E\u0441\u0442\u043E\u044F\u043D\u0438\u044F \u0434\u043B\u0438\u0442\u0441\u044F \u0443\u0436\u0435 \u0431\u043E\u043B\u0435\u0435 \u0432\u0435\u043A\u0430!",
  "\u0434\u0438\u043D\u0430\u043C\u043E-\u0441\u043F\u0430\u0440\u0442\u0430\u043A": "\u0421\u0422\u0410\u0420\u0415\u0419\u0428\u0415\u0415 \u041C\u041E\u0421\u041A\u041E\u0412\u0421\u041A\u041E\u0415 \u0414\u0415\u0420\u0411\u0418! \u0411\u0438\u0442\u0432\u0430 \u0441 \u043A\u043E\u043B\u043E\u0441\u0441\u0430\u043B\u044C\u043D\u043E\u0439 \u0438\u0441\u0442\u043E\u0440\u0438\u0435\u0439!",
  "\u0446\u0441\u043A\u0430-\u0434\u0438\u043D\u0430\u043C\u043E": "\u0411\u0440\u0430\u0442\u0441\u043A\u043E\u0435 \u0434\u0435\u0440\u0431\u0438 \u041C\u043E\u0441\u043A\u0432\u044B! \u041D\u043E \u043D\u0430 \u043F\u043E\u043B\u0435 \u0434\u0440\u0443\u0436\u0431\u044B \u043D\u0435 \u0431\u0443\u0434\u0435\u0442 \u2014 \u0431\u0438\u0442\u0432\u0430 \u0437\u0430 \u0432\u044B\u0445\u043E\u0434 \u0438\u0437 \u0433\u0440\u0443\u043F\u043F\u044B!",
  "\u0434\u0438\u043D\u0430\u043C\u043E-\u0446\u0441\u043A\u0430": "\u0411\u0440\u0430\u0442\u0441\u043A\u043E\u0435 \u0434\u0435\u0440\u0431\u0438 \u041C\u043E\u0441\u043A\u0432\u044B! \u041E\u0433\u043E\u043D\u044C \u0438 \u0441\u0442\u0440\u0430\u0441\u0442\u044C \u0433\u0430\u0440\u0430\u043D\u0442\u0438\u0440\u043E\u0432\u0430\u043D\u044B!",
  "\u043A\u0440\u0430\u0441\u043D\u043E\u0434\u0430\u0440-\u0440\u043E\u0441\u0442\u043E\u0432": "\u042E\u0416\u041D\u041E\u0415 \u0414\u0415\u0420\u0411\u0418! \u0416\u0430\u0440\u0430 \u043D\u0430 \u0431\u0435\u0440\u0435\u0433\u0430\u0445 \u0414\u043E\u043D\u0430 \u0438 \u041A\u0443\u0431\u0430\u043D\u0438 \u043F\u0435\u0440\u0435\u043D\u043E\u0441\u0438\u0442\u0441\u044F \u0432 \u0433\u0440\u0443\u043F\u043F\u043E\u0432\u043E\u0439 \u044D\u0442\u0430\u043F!",
  "\u0440\u043E\u0441\u0442\u043E\u0432-\u043A\u0440\u0430\u0441\u043D\u043E\u0434\u0430\u0440": "\u042E\u0416\u041D\u041E\u0415 \u0414\u0415\u0420\u0411\u0418! \u041F\u0440\u0438\u043D\u0446\u0438\u043F\u0438\u0430\u043B\u044C\u043D\u0430\u044F \u0431\u0438\u0442\u0432\u0430 \u044E\u0433\u0430 \u0420\u043E\u0441\u0441\u0438\u0438!",
  "\u0430\u043C\u043A\u0430\u043B-2drots": "\u042D\u041B\u042C-\u041A\u041B\u0410\u0421\u0418\u041A\u041E \u041C\u0415\u0414\u0418\u0410\u0424\u0423\u0422\u0411\u041E\u041B\u0410! \u0410\u043C\u043A\u0430\u043B \u043F\u0440\u043E\u0442\u0438\u0432 2Drots! \u0417\u0430\u043B \u0432\u0437\u0440\u044B\u0432\u0430\u0435\u0442\u0441\u044F \u043E\u0432\u0430\u0446\u0438\u044F\u043C\u0438!",
  "2drots-\u0430\u043C\u043A\u0430\u043B": "\u042D\u041B\u042C-\u041A\u041B\u0410\u0421\u0418\u041A\u041E \u041C\u0415\u0414\u0418\u0410\u0424\u0423\u0422\u0411\u041E\u041B\u0410! \u0413\u043B\u0430\u0432\u043D\u0430\u044F \u0430\u0444\u0438\u0448\u0430 \u043C\u0435\u0434\u0438\u0439\u043D\u043E\u0433\u043E \u0444\u0443\u0442\u0431\u043E\u043B\u0430!",
  "\u0430\u043C\u043A\u0430\u043B-\u0431\u0440\u043E\u0443\u043A\u0438": "\u041C\u0415\u0414\u0418\u0419\u041D\u042B\u0419 \u0421\u0423\u041F\u0415\u0420\u041C\u0410\u0422\u0427! \u0410\u043C\u043A\u0430\u043B \u043F\u0440\u043E\u0442\u0438\u0432 \u0411\u0440\u043E\u0443\u043A\u043E\u0432 \u2014 \u0420\u0430\u0439\u0437\u0435\u043D \u0438 \u0415\u0433\u043E\u0440\u043E\u0432 \u0443\u0436\u0435 \u043F\u0438\u0448\u0443\u0442 \u043E\u0431\u0440\u0430\u0449\u0435\u043D\u0438\u0435!",
  "\u0431\u0440\u043E\u0443\u043A\u0438-\u0430\u043C\u043A\u0430\u043B": "\u041C\u0415\u0414\u0418\u0419\u041D\u042B\u0419 \u0421\u0423\u041F\u0415\u0420\u041C\u0410\u0422\u0427! \u0411\u0440\u043E\u0443\u043A\u0438 \u043F\u0440\u043E\u0442\u0438\u0432 \u0410\u043C\u043A\u0430\u043B\u0430 \u2014 \u043D\u0435\u0440\u0432\u044B \u043D\u0430 \u043F\u0440\u0435\u0434\u0435\u043B\u0435!",
  "2drots-\u0431\u0440\u043E\u0443\u043A\u0438": "\u0424\u0418\u041D\u0410\u041B\u0418\u0421\u0422\u042B \u041C\u0424\u041B \u0412 \u041E\u0414\u041D\u041E\u0419 \u0421\u0415\u0422\u041A\u0415! \u0421\u0430\u043C\u0443\u0440\u0430\u0438 \u043F\u0440\u043E\u0442\u0438\u0432 \u0411\u0440\u043E\u0443\u043A\u043E\u0432, \u044D\u0442\u043E \u0431\u0443\u0434\u0435\u0442 \u0432\u043E\u0439\u043D\u0430!",
  "\u0431\u0440\u043E\u0443\u043A\u0438-2drots": "\u0424\u0418\u041D\u0410\u041B\u0418\u0421\u0422\u042B \u041C\u0424\u041B \u0412 \u041E\u0414\u041D\u041E\u0419 \u0421\u0415\u0422\u041A\u0415! \u0420\u0435\u0432\u0430\u043D\u0448 \u0437\u0430 \u0432\u0441\u0435 \u043F\u0440\u043E\u0448\u043B\u044B\u0435 \u0444\u0438\u043D\u0430\u043B\u044B!",
  "\u0430\u043C\u043A\u0430\u043B-\u0444\u043A 10": "\u0410\u043C\u043A\u0430\u043B \u043F\u0440\u043E\u0442\u0438\u0432 \u0414\u0435\u0441\u044F\u0442\u043A\u0438 \u0410\u0437\u0430\u043C\u0430\u0442\u0430 \u041C\u0443\u0441\u0430\u0433\u0430\u043B\u0438\u0435\u0432\u0430! \u0411\u0438\u0442\u0432\u0430 \u043C\u0435\u0434\u0438\u0439\u043D\u044B\u0445 \u0433\u0438\u0433\u0430\u043D\u0442\u043E\u0432!",
  "\u0444\u043A 10-\u0430\u043C\u043A\u0430\u043B": "\u0414\u0435\u0441\u044F\u0442\u043A\u0430 \u043F\u0440\u043E\u0442\u0438\u0432 \u0410\u043C\u043A\u0430\u043B\u0430! \u041A\u043E\u043C\u0438\u043A\u0438 \u043F\u0440\u043E\u0442\u0438\u0432 \u043F\u0435\u0440\u0432\u043E\u043F\u0440\u043E\u0445\u043E\u0434\u0446\u0435\u0432 \u043C\u0435\u0434\u0438\u0430\u0444\u0443\u0442\u0431\u043E\u043B\u0430!"
};

var TEAM_FLAVORS = {
  "\u0437\u0435\u043D\u0438\u0442": [
    "\u0414\u0435\u0439\u0441\u0442\u0432\u0443\u044E\u0449\u0438\u0439 \u0444\u043B\u0430\u0433\u043C\u0430\u043D \u0440\u043E\u0441\u0441\u0438\u0439\u0441\u043A\u043E\u0433\u043E \u0444\u0443\u0442\u0431\u043E\u043B\u0430 \u0438 \u0433\u0435\u0433\u0435\u043C\u043E\u043D \u043F\u043E\u0441\u043B\u0435\u0434\u043D\u0438\u0445 \u043B\u0435\u0442!",
    "\u0421\u0438\u043D\u0435-\u0431\u0435\u043B\u043E-\u0433\u043E\u043B\u0443\u0431\u044B\u0435 \u043D\u0430\u0441\u0442\u0440\u043E\u0435\u043D\u044B \u0437\u0430\u0431\u0440\u0430\u0442\u044C \u0438 \u044D\u0442\u043E\u0442 \u0442\u0440\u043E\u0444\u0435\u0439 \u0432 \u043A\u043E\u043B\u043B\u0435\u043A\u0446\u0438\u044E!",
    "\u041F\u0435\u0442\u0435\u0440\u0431\u0443\u0440\u0436\u0446\u044B \u043F\u043E\u043B\u0443\u0447\u0430\u044E\u0442 \u0441\u0432\u043E\u0439 \u0441\u0442\u0430\u0440\u0442\u043E\u0432\u044B\u0439 \u0441\u043B\u043E\u0442 \u2014 \u0441\u043E\u043F\u0435\u0440\u043D\u0438\u043A\u0430\u043C \u043F\u0440\u0438\u0434\u0435\u0442\u0441\u044F \u043D\u0435\u0441\u043B\u0430\u0434\u043A\u043E."
  ],
  "\u0441\u043F\u0430\u0440\u0442\u0430\u043A": [
    "\u041D\u0430\u0440\u043E\u0434\u043D\u0430\u044F \u043A\u043E\u043C\u0430\u043D\u0434\u0430 \u0420\u043E\u0441\u0441\u0438\u0438! \u041A\u0440\u0430\u0441\u043D\u043E-\u0431\u0435\u043B\u044B\u0435 \u0432\u0441\u0435\u0433\u0434\u0430 \u043D\u0430\u0446\u0435\u043B\u0435\u043D\u044B \u0438\u0441\u043A\u043B\u044E\u0447\u0438\u0442\u0435\u043B\u044C\u043D\u043E \u043D\u0430 \u041A\u0443\u0431\u043E\u043A!",
    "\u0421\u043F\u0430\u0440\u0442\u0430\u043A\u043E\u0432\u0441\u043A\u0438\u0435 \u0442\u0440\u0438\u0431\u0443\u043D\u044B \u0442\u0440\u0435\u0431\u0443\u044E\u0442 \u0442\u043E\u043B\u044C\u043A\u043E \u043F\u043E\u0431\u0435\u0434\u044B, \u0433\u0440\u0443\u043F\u043F\u0430 \u0431\u0443\u0434\u0435\u0442 \u043E\u0433\u043D\u0435\u043D\u043D\u043E\u0439!",
    "\u041A\u0440\u0430\u0441\u043D\u043E-\u0431\u0435\u043B\u044B\u0435 \u0432\u044B\u0445\u043E\u0434\u044F\u0442 \u043D\u0430 \u0430\u0440\u0435\u043D\u0443! \u0413\u043B\u0430\u0432\u043D\u0430\u044F \u0438\u043D\u0442\u0440\u0438\u0433\u0430 \u0436\u0435\u0440\u0435\u0431\u044C\u0435\u0432\u043A\u0438 \u0440\u0430\u0441\u043A\u0440\u044B\u0442\u0430!"
  ],
  "\u0446\u0441\u043A\u0430": [
    "\u0421\u0435\u043C\u0438\u043A\u0440\u0430\u0442\u043D\u044B\u0435 \u043E\u0431\u043B\u0430\u0434\u0430\u0442\u0435\u043B\u0438 \u041A\u0443\u0431\u043A\u0430 \u0420\u043E\u0441\u0441\u0438\u0438! \u0410\u0440\u043C\u0435\u0439\u0446\u044B \u0437\u043D\u0430\u044E\u0442 \u0442\u043E\u043B\u043A \u0432 \u043A\u0443\u0431\u043A\u043E\u0432\u044B\u0445 \u0431\u0438\u0442\u0432\u0430\u0445!",
    "\u041A\u0440\u0430\u0441\u043D\u043E-\u0441\u0438\u043D\u044F\u044F \u0441\u0442\u0435\u043D\u0430 \u0418\u0433\u043E\u0440\u044F \u0410\u043A\u0438\u043D\u0444\u0435\u0435\u0432\u0430 \u0433\u043E\u0442\u043E\u0432\u0430 \u043A \u043D\u043E\u0432\u043E\u043C\u0443 \u043F\u043E\u0445\u043E\u0434\u0443 \u0437\u0430 \u0442\u0440\u043E\u0444\u0435\u0435\u043C!",
    "\u041F\u0424\u041A \u0426\u0421\u041A\u0410 \u2014 \u043A\u043E\u043C\u0430\u043D\u0434\u0430 \u0441 \u043A\u0443\u0431\u043A\u043E\u0432\u044B\u043C \u0445\u0430\u0440\u0430\u043A\u0442\u0435\u0440\u043E\u043C \u0438 \u0441\u0442\u0430\u043B\u044C\u043D\u044B\u043C\u0438 \u043D\u0435\u0440\u0432\u0430\u043C\u0438."
  ],
  "\u0434\u0438\u043D\u0430\u043C\u043E": [
    "\u0411\u0435\u043B\u043E-\u0433\u043E\u043B\u0443\u0431\u044B\u0435 \u0441 \u0430\u0442\u0430\u043A\u0443\u044E\u0449\u0438\u043C \u0440\u0430\u0437\u043C\u0430\u0445\u043E\u043C \u0438 \u0436\u0430\u0436\u0434\u043E\u0439 \u0437\u043E\u043B\u043E\u0442\u044B\u0445 \u043A\u0443\u0431\u043A\u043E\u0432\u044B\u0445 \u043C\u0435\u0434\u0430\u043B\u0435\u0439!",
    "\u0414\u0438\u043D\u0430\u043C\u043E \u041C\u043E\u0441\u043A\u0432\u0430 \u2014 \u0442\u0440\u0430\u0434\u0438\u0446\u0438\u0438 \u041B\u044C\u0432\u0430 \u042F\u0448\u0438\u043D\u0430 \u0438 \u0441\u043E\u0432\u0440\u0435\u043C\u0435\u043D\u043D\u044B\u0439 \u0438\u0441\u043A\u0440\u043E\u043C\u0435\u0442\u043D\u044B\u0439 \u0444\u0443\u0442\u0431\u043E\u043B!",
    "\u041C\u043E\u0441\u043A\u043E\u0432\u0441\u043A\u043E\u0435 \u0414\u0438\u043D\u0430\u043C\u043E \u043F\u043E\u043F\u0430\u0434\u0430\u0435\u0442 \u0432 \u044D\u0442\u043E\u0442 \u043A\u0432\u0430\u0440\u0442\u0435\u0442 \u2014 \u043D\u0430\u0441 \u0436\u0434\u0443\u0442 \u0433\u043E\u043B\u0435\u0432\u044B\u0435 \u043F\u0435\u0440\u0435\u0441\u0442\u0440\u0435\u043B\u043A\u0438!"
  ],
  "\u043A\u0440\u0430\u0441\u043D\u043E\u0434\u0430\u0440": [
    "\u0411\u044B\u043A\u0438 \u0421\u0435\u0440\u0433\u0435\u044F \u0413\u0430\u043B\u0438\u0446\u043A\u043E\u0433\u043E! \u0424\u0438\u0440\u043C\u0435\u043D\u043D\u044B\u0439 \u0430\u0442\u0430\u043A\u0443\u044E\u0449\u0438\u0439 \u0441\u0442\u0438\u043B\u044C \u0438 \u043C\u043E\u0449\u043D\u0430\u044F \u0430\u043A\u0430\u0434\u0435\u043C\u0438\u044F!",
    "\u041A\u0440\u0430\u0441\u043D\u043E\u0434\u0430\u0440 \u043D\u0430\u0446\u0435\u043B\u0435\u043D \u043D\u0430 \u0441\u0432\u043E\u0439 \u043F\u0435\u0440\u0432\u044B\u0439 \u0438\u0441\u0442\u043E\u0440\u0438\u0447\u0435\u0441\u043A\u0438\u0439 \u0442\u0440\u043E\u0444\u0435\u0439!",
    "\u042E\u0436\u0430\u043D\u0435 \u0432 \u0434\u0435\u043B\u0435 \u2014 \u043D\u0430 \u0438\u0445 \u0434\u043E\u043C\u0430\u0448\u043D\u0435\u043C \u0441\u0442\u0430\u0434\u0438\u043E\u043D\u0435-\u043A\u043E\u043B\u0438\u0437\u0435\u0435 \u0432\u0441\u0435\u0433\u0434\u0430 \u0430\u043D\u0448\u043B\u0430\u0433."
  ],
  "\u043B\u043E\u043A\u043E\u043C\u043E\u0442\u0438\u0432": [
    "\u041A\u0443\u0431\u043A\u043E\u0432\u044B\u0435 \u043A\u043E\u0440\u043E\u043B\u0438 \u0420\u043E\u0441\u0441\u0438\u0438! \u0416\u0435\u043B\u0435\u0437\u043D\u043E\u0434\u043E\u0440\u043E\u0436\u043D\u0438\u043A\u0438 \u0440\u0435\u043A\u043E\u0440\u0434\u043D\u043E\u0435 \u0447\u0438\u0441\u043B\u043E \u0440\u0430\u0437 \u0431\u0440\u0430\u043B\u0438 \u044D\u0442\u043E\u0442 \u043A\u0443\u0431\u043E\u043A!",
    "\u041B\u043E\u043A\u043E\u043C\u043E\u0442\u0438\u0432 \u041C\u043E\u0441\u043A\u0432\u0430 \u2014 \u0441\u043A\u043E\u0440\u043E\u0441\u0442\u044C, \u043C\u043E\u043B\u043E\u0434\u043E\u0441\u0442\u044C \u0438 \u043A\u0443\u0431\u043A\u043E\u0432\u044B\u0435 \u0442\u0440\u0430\u0434\u0438\u0446\u0438\u0438!",
    "\u041A\u0440\u0430\u0441\u043D\u043E-\u0437\u0435\u043B\u0435\u043D\u044B\u0439 \u0431\u0440\u043E\u043D\u0435\u043F\u043E\u0435\u0437\u0434 \u043E\u0442\u043F\u0440\u0430\u0432\u043B\u044F\u0435\u0442\u0441\u044F \u0432 \u0442\u0443\u0440\u043D\u0438\u0440\u043D\u0443\u044E \u0441\u0435\u0442\u043A\u0443."
  ],
  "\u0430\u043C\u043A\u0430\u043B": [
    "\u041B\u0435\u0433\u0435\u043D\u0434\u0430\u0440\u043D\u044B\u0439 \u0410\u043C\u043A\u0430\u043B \u0413\u0435\u0440\u043C\u0430\u043D\u0430 \u041F\u043E\u043F\u043A\u043E\u0432\u0430! \u041A\u043E\u043C\u0430\u043D\u0434\u0430, \u043D\u0430\u0447\u0430\u0432\u0448\u0430\u044F \u0438\u0441\u0442\u043E\u0440\u0438\u044E \u043C\u0435\u0434\u0438\u0430\u0444\u0443\u0442\u0431\u043E\u043B\u0430!",
    "\u041A\u0440\u0430\u0441\u043D\u043E-\u0447\u0435\u0440\u043D\u044B\u0435 \u0441\u043D\u043E\u0432\u0430 \u0433\u043E\u0442\u043E\u0432\u044B \u0442\u0432\u043E\u0440\u0438\u0442\u044C \u0441\u0435\u043D\u0441\u0430\u0446\u0438\u0438 \u0438 \u0432\u044B\u0431\u0438\u0432\u0430\u0442\u044C \u043F\u0440\u043E\u0444\u0435\u0441\u0441\u0438\u043E\u043D\u0430\u043B\u043E\u0432!",
    "\u0410\u043C\u043A\u0430\u043B \u0432 \u0434\u0435\u043B\u0435! \u0418\u0445 \u043C\u0430\u0442\u0447\u0438 \u0432 \u041A\u0443\u0431\u043A\u0435 \u0420\u043E\u0441\u0441\u0438\u0438 \u0441\u043E\u0431\u0438\u0440\u0430\u044E\u0442 \u043C\u0438\u043B\u043B\u0438\u043E\u043D\u044B \u0443 \u044D\u043A\u0440\u0430\u043D\u043E\u0432!"
  ],
  "2drots": [
    "2Drots! \u0413\u043B\u0430\u0432\u043D\u044B\u0435 \u0441\u0430\u043C\u0443\u0440\u0430\u0438 \u043C\u0435\u0434\u0438\u0430\u0444\u0443\u0442\u0431\u043E\u043B\u0430 \u0441 \u0433\u0438\u0433\u0430\u043D\u0442\u0441\u043A\u043E\u0439 \u0430\u0440\u043C\u0438\u0435\u0439 \u0444\u0430\u043D\u0430\u0442\u043E\u0432!",
    "\u0414\u0440\u043E\u0442\u044B \u0443\u0436\u0435 \u0434\u043E\u043A\u0430\u0437\u044B\u0432\u0430\u043B\u0438, \u0447\u0442\u043E \u0441\u043F\u043E\u0441\u043E\u0431\u043D\u044B \u043F\u0440\u043E\u0445\u043E\u0434\u0438\u0442\u044C \u0440\u0430\u0443\u043D\u0434\u044B \u041A\u0443\u0431\u043A\u0430 \u0420\u043E\u0441\u0441\u0438\u0438!",
    "\u0421\u0435\u043C\u044C\u044F \u0414\u0440\u043E\u0442\u043E\u0432 \u0433\u043E\u0442\u043E\u0432\u0430 \u0448\u0443\u043C\u0435\u0442\u044C! \u041D\u0435\u0432\u0435\u0440\u043E\u044F\u0442\u043D\u044B\u0439 \u043C\u0435\u0434\u0438\u0439\u043D\u044B\u0439 \u0437\u0430\u0440\u044F\u0434!"
  ],
  "\u0431\u0440\u043E\u0443\u043A\u0438": [
    "Broke Boys! \u041A\u043E\u043C\u0430\u043D\u0434\u0430 \u0420\u0430\u0439\u0437\u0435\u043D\u0430 \u0438 \u0414\u043C\u0438\u0442\u0440\u0438\u044F \u0415\u0433\u043E\u0440\u043E\u0432\u0430, \u043B\u043E\u043C\u0430\u044E\u0449\u0430\u044F \u043B\u044E\u0431\u044B\u0435 \u0441\u0442\u0435\u0440\u0435\u043E\u0442\u0438\u043F\u044B!",
    "\u0411\u0440\u043E\u0443\u043A\u0438 \u0432\u044B\u0445\u043E\u0434\u044F\u0442 \u0432 \u044D\u0444\u0438\u0440! \u0425\u0430\u0440\u0438\u0437\u043C\u0430, \u043D\u0430\u043A\u0430\u043B \u0438 \u0431\u0435\u0448\u0435\u043D\u0430\u044F \u0441\u0430\u043C\u043E\u043E\u0442\u0434\u0430\u0447\u0430!",
    "\u0411\u0440\u043E\u0443\u043A \u0411\u043E\u0439\u0437 \u043D\u0430 \u043A\u0443\u0431\u043A\u043E\u0432\u043E\u043C \u043F\u0443\u0442\u0438 \u2014 \u044D\u0442\u043E \u0433\u0430\u0440\u0430\u043D\u0442\u0438\u0440\u043E\u0432\u0430\u043D\u043D\u043E\u0435 \u0448\u043E\u0443 \u0438 \u0431\u043E\u0440\u044C\u0431\u0430 \u0434\u043E \u043F\u043E\u0441\u043B\u0435\u0434\u043D\u0435\u0439 \u0441\u0435\u043A\u0443\u043D\u0434\u044B!"
  ],
  "\u0444\u043A 10": [
    "\u0424\u041A 10! \u041A\u043E\u043C\u0430\u043D\u0434\u0430 \u0410\u0437\u0430\u043C\u0430\u0442\u0430 \u041C\u0443\u0441\u0430\u0433\u0430\u043B\u0438\u0435\u0432\u0430 \u0438 \u0442\u043E\u043F\u043E\u0432\u044B\u0445 \u043A\u043E\u043C\u0438\u043A\u043E\u0432 \u0441\u0442\u0440\u0430\u043D\u044B!",
    "\u0414\u0435\u0441\u044F\u0442\u043A\u0430 \u0441\u043E\u0447\u0435\u0442\u0430\u0435\u0442 \u0442\u043E\u043D\u043A\u0438\u0439 \u044E\u043C\u043E\u0440 \u0441 \u043D\u0435\u0432\u0435\u0440\u043E\u044F\u0442\u043D\u043E \u043A\u0430\u0447\u0435\u0441\u0442\u0432\u0435\u043D\u043D\u044B\u043C \u0444\u0443\u0442\u0431\u043E\u043B\u043E\u043C!",
    "\u0424\u041A 10 \u043E\u0442\u043F\u0440\u0430\u0432\u043B\u044F\u0435\u0442\u0441\u044F \u043D\u0430 \u0436\u0435\u0440\u0435\u0431\u044C\u0435\u0432\u043A\u0443 \u2014 \u0448\u043E\u0443 \u043D\u0430\u0447\u0438\u043D\u0430\u0435\u0442\u0441\u044F!"
  ],
  "lit energy": [
    "Lit Energy \u041C\u0438\u0445\u0430\u0438\u043B\u0430 \u041B\u0438\u0442\u0432\u0438\u043D\u0430! \u0421\u0443\u043C\u0430\u0441\u0448\u0435\u0434\u0448\u0430\u044F \u044D\u043D\u0435\u0440\u0433\u0438\u044F, \u0441\u043A\u043E\u0440\u043E\u0441\u0442\u044C \u0438 \u0434\u0440\u0430\u0439\u0432!",
    "\u041B\u0438\u0442\u044B \u0437\u0430\u0440\u044F\u0436\u0435\u043D\u044B \u043D\u0430 \u043C\u0430\u043A\u0441\u0438\u043C\u0443\u043C \u2014 \u0441\u043E\u043F\u0435\u0440\u043D\u0438\u043A\u0430\u043C \u043D\u0443\u0436\u043D\u043E \u0434\u0435\u0440\u0436\u0430\u0442\u044C \u0443\u0445\u043E \u0432\u043E\u0441\u0442\u0440\u043E!",
    "Lit Energy \u0432\u0440\u044B\u0432\u0430\u0435\u0442\u0441\u044F \u0432 \u0442\u0443\u0440\u043D\u0438\u0440 \u0441 \u043C\u043E\u0449\u043D\u0435\u0439\u0448\u0438\u043C \u043D\u0430\u0441\u0442\u0440\u043E\u0435\u043C!"
  ],
  "\u0441\u043A\u0430 \u0440\u043E\u0441\u0442\u043E\u0432": [
    "\u0421\u041A\u0410 \u0420\u043E\u0441\u0442\u043E\u0432 \u0411\u0430\u0441\u0442\u044B! \u0418\u0441\u0442\u043E\u0440\u0438\u0447\u0435\u0441\u043A\u0438\u0439 \u0431\u0440\u0435\u043D\u0434 \u0441 \u0440\u043E\u0441\u0442\u043E\u0432\u0441\u043A\u0438\u043C \u0442\u0435\u043C\u043F\u0435\u0440\u0430\u043C\u0435\u043D\u0442\u043E\u043C!",
    "\u0412\u0430\u0441\u0438\u043B\u0438\u0439 \u0412\u0430\u043A\u0443\u043B\u0435\u043D\u043A\u043E \u0438 \u0430\u0440\u043C\u0435\u0439\u0446\u044B \u0441 \u0431\u0435\u0440\u0435\u0433\u043E\u0432 \u0414\u043E\u043D\u0430 \u0433\u043E\u0442\u043E\u0432\u044B \u043A \u043A\u0443\u0431\u043A\u043E\u0432\u043E\u0439 \u0431\u043E\u0440\u044C\u0431\u0435!"
  ]
};

function getPresetCommentary(_payload: any) {
  return {
    commentator: "",
    guest: "",
    dramaLevel: "normal",
    aiUnavailable: true,
    error: "ИИ сейчас недоступен: пресетные комментарии отключены."
  };
}

function buildOfficialRplPots(rplTeams) {
  const priority = [
    // Корзина 1: Топ-4
    "\u0437\u0435\u043D\u0438\u0442",
    "\u043A\u0440\u0430\u0441\u043D\u043E\u0434\u0430\u0440",
    "\u0434\u0438\u043D\u0430\u043C\u043E",
    "\u043B\u043E\u043A\u043E\u043C\u043E\u0442\u0438\u0432",
    // Корзина 2
    "\u0441\u043F\u0430\u0440\u0442\u0430\u043A",
    "\u0446\u0441\u043A\u0430",
    "\u0440\u043E\u0441\u0442\u043E\u0432",
    "\u0440\u0443\u0431\u0438\u043D",
    // Корзина 3
    "\u043A\u0440\u044B\u043B\u044C\u044F \u0441\u043E\u0432\u0435\u0442\u043E\u0432",
    "\u0430\u0445\u043C\u0430\u0442",
    "\u043F\u0430\u0440\u0438 \u043D\u043D",
    "\u0444\u0430\u043A\u0435\u043B",
    // Корзина 4
    "\u043E\u0440\u0435\u043D\u0431\u0443\u0440\u0433",
    "\u0445\u0438\u043C\u043A\u0438",
    "\u0434\u0438\u043D\u0430\u043C\u043E \u043C\u0430\u0445\u0430\u0447\u043A\u0430\u043B\u0430",
    "\u0430\u043A\u0440\u043E\u043D"
  ];
  const matchedTeams = [...rplTeams];
  const sorted = [];
  for (const p of priority) {
    const idx = matchedTeams.findIndex((t) => t.name.toLowerCase().includes(p));
    if (idx !== -1) {
      sorted.push(matchedTeams.splice(idx, 1)[0]);
    }
  }
  sorted.push(...matchedTeams);
  const pot1 = sorted.slice(0, 4).map((t) => ({ ...t, pot: 1 }));
  const pot2 = sorted.slice(4, 8).map((t) => ({ ...t, pot: 2 }));
  const pot3 = sorted.slice(8, 12).map((t) => ({ ...t, pot: 3 }));
  const pot4 = sorted.slice(12, 16).map((t) => ({ ...t, pot: 4 }));
  return { pot1, pot2, pot3, pot4 };
}

var SEASON_TEMP_CURVE = [0.0, 0.04, 0.22, 0.5, 0.76, 0.92, 1.0, 0.94, 0.72, 0.45, 0.18, 0.05];

var WIND_DIRS_8 = ["\u0421", "\u0421\u0412", "\u0412", "\u042E\u0412", "\u042E", "\u042E\u0417", "\u0417", "\u0421\u0417"];

function clampNum(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}

function round1(v: number) {
  return Math.round(v * 10) / 10;
}

function buildMonthlyClimate(opts: {
  city: string;
  region?: string;
  lat?: number;
  lon?: number;
  elevationM?: number;
  tSummerDay: number;
  tSummerNight?: number;
  tWinterDay: number;
  tWinterNight?: number;
  rainProb?: number;
  precipWinter?: number;
  precipSummer?: number;
  humidityWinter?: number;
  humiditySummer?: number;
  avgWind?: number;
  windDirWinter?: string;
  windDirSummer?: string;
}) {
  const lat = opts.lat ?? 55.75;
  const isSouth = lat < 0;
  const elev = opts.elevationM ?? 120;
  const tSummerDay = opts.tSummerDay;
  const tSummerNight = opts.tSummerNight ?? Math.round((tSummerDay - 9.5) * 10) / 10;
  const tWinterDay = opts.tWinterDay;
  const tWinterNight = opts.tWinterNight ?? Math.round((tWinterDay - 5.2) * 10) / 10;
  const rawRain = opts.rainProb ?? 0.25;
  const baseRain = clampNum(rawRain, 0.01, 0.75);
  const baseWind = opts.avgWind ?? 3.3;
  const months = SEASON_TEMP_CURVE.map((_, idx) => {
    const w = SEASON_TEMP_CURVE[isSouth ? (idx + 6) % 12 : idx];
    const tDay = round1(tWinterDay + (tSummerDay - tWinterDay) * w);
    const tNight = round1(tWinterNight + (tSummerNight - tWinterNight) * w);
    const tMax = Math.round(tDay + 9);
    const minDrop = tWinterNight >= 10 ? 4 : tWinterNight >= 3 ? 6 : tWinterNight >= -1 ? 9 : 13;
    const tMin = Math.round(tNight - minDrop);
    const snowProb = tDay <= -2 ? 0.95 : tDay <= 2 ? 0.7 : (tDay <= 5 && (tWinterDay <= 4 || elev >= 600)) ? 0.2 : 0;
    let precipProb: number;
    if (opts.precipWinter != null || opts.precipSummer != null) {
      const pw = clampNum(opts.precipWinter ?? rawRain, 0.01, 0.78);
      const ps = clampNum(opts.precipSummer ?? rawRain, 0.01, 0.78);
      precipProb = Math.round(clampNum(pw + (ps - pw) * w, 0.01, 0.78) * 100) / 100;
    } else if (rawRain < 0.12) {
      precipProb = Math.round(clampNum(baseRain * (1.35 - 0.85 * w), 0.01, 0.16) * 100) / 100;
    } else {
      const legacyBase = clampNum(baseRain, 0.1, 0.6);
      precipProb = Math.round(clampNum(legacyBase * (1.15 - 0.3 * w) + 0.28, 0.22, 0.78) * 100) / 100;
    }
    const avgWind = round1(baseWind * (1.16 - 0.24 * w));
    const humidity = (opts.humidityWinter != null || opts.humiditySummer != null)
      ? Math.round(clampNum((opts.humidityWinter ?? 70) + ((opts.humiditySummer ?? 58) - (opts.humidityWinter ?? 70)) * w, 18, 94))
      : Math.round(clampNum(86 - 17 * w, 52, 90));
    const windDir = w < 0.45 ? (opts.windDirWinter || "\u042E\u0417") : (opts.windDirSummer || "\u0417");
    return { tDay, tNight, tMax, tMin, precipProb, snowProb, avgWind, humidity, windDir };
  });
  return {
    city: opts.city,
    region: opts.region || "\u0420\u043E\u0441\u0441\u0438\u044F",
    lat,
    lon: opts.lon ?? 37.62,
    elevationM: elev,
    months
  };
}

var CLIMATE_DATA: Record<string, any> = {
  // Россия
  "\u041C\u043E\u0441\u043A\u0432\u0430": buildMonthlyClimate({ city: "\u041C\u043E\u0441\u043A\u0432\u0430", region: "\u0426\u0435\u043D\u0442\u0440\u0430\u043B\u044C\u043D\u044B\u0439 \u0424\u041E", lat: 55.75, lon: 37.62, elevationM: 156, tSummerDay: 24.3, tSummerNight: 14.8, tWinterDay: -4.0, tWinterNight: -9.1, rainProb: 0.25, avgWind: 3.3 }),
  "\u0425\u0438\u043C\u043A\u0438": buildMonthlyClimate({ city: "\u0425\u0438\u043C\u043A\u0438", region: "\u0426\u0435\u043D\u0442\u0440\u0430\u043B\u044C\u043D\u044B\u0439 \u0424\u041E", lat: 55.89, lon: 37.45, elevationM: 180, tSummerDay: 24.0, tSummerNight: 14.4, tWinterDay: -4.5, tWinterNight: -9.6, rainProb: 0.25, avgWind: 3.4 }),
  "\u0421\u0430\u043D\u043A\u0442-\u041F\u0435\u0442\u0435\u0440\u0431\u0443\u0440\u0433": buildMonthlyClimate({ city: "\u0421\u0430\u043D\u043A\u0442-\u041F\u0435\u0442\u0435\u0440\u0431\u0443\u0440\u0433", region: "\u0421\u0435\u0432\u0435\u0440\u043E-\u0417\u0430\u043F\u0430\u0434\u043D\u044B\u0439 \u0424\u041E", lat: 59.95, lon: 30.32, elevationM: 5, tSummerDay: 23.2, tSummerNight: 15.0, tWinterDay: -3.0, tWinterNight: -8.0, rainProb: 0.4, avgWind: 3.9, windDirWinter: "\u042E" }),
  "\u041A\u0440\u0430\u0441\u043D\u043E\u0434\u0430\u0440": buildMonthlyClimate({ city: "\u041A\u0440\u0430\u0441\u043D\u043E\u0434\u0430\u0440", region: "\u042E\u0436\u043D\u044B\u0439 \u0424\u041E", lat: 45.04, lon: 39.03, elevationM: 25, tSummerDay: 30.2, tSummerNight: 18.8, tWinterDay: 3.5, tWinterNight: -2.8, rainProb: 0.18, avgWind: 2.9, windDirWinter: "\u0421\u0412" }),
  "\u0420\u043E\u0441\u0442\u043E\u0432-\u043D\u0430-\u0414\u043E\u043D\u0443": buildMonthlyClimate({ city: "\u0420\u043E\u0441\u0442\u043E\u0432-\u043D\u0430-\u0414\u043E\u043D\u0443", region: "\u042E\u0436\u043D\u044B\u0439 \u0424\u041E", lat: 47.21, lon: 39.74, elevationM: 70, tSummerDay: 29.4, tSummerNight: 18.0, tWinterDay: -0.5, tWinterNight: -5.8, rainProb: 0.2, avgWind: 3.5, windDirWinter: "\u0412" }),
  "\u041A\u0430\u0437\u0430\u043D\u044C": buildMonthlyClimate({ city: "\u041A\u0430\u0437\u0430\u043D\u044C", region: "\u041F\u0440\u0438\u0432\u043E\u043B\u0436\u0441\u043A\u0438\u0439 \u0424\u041E", lat: 55.82, lon: 49.16, elevationM: 60, tSummerDay: 25.0, tSummerNight: 15.1, tWinterDay: -8.0, tWinterNight: -13.8, rainProb: 0.24, avgWind: 3.6 }),
  "\u0421\u0430\u043C\u0430\u0440\u0430": buildMonthlyClimate({ city: "\u0421\u0430\u043C\u0430\u0440\u0430", region: "\u041F\u0440\u0438\u0432\u043E\u043B\u0436\u0441\u043A\u0438\u0439 \u0424\u041E", lat: 53.2, lon: 50.15, elevationM: 130, tSummerDay: 26.2, tSummerNight: 15.8, tWinterDay: -7.5, tWinterNight: -13.4, rainProb: 0.22, avgWind: 3.5 }),
  "\u0422\u043E\u043B\u044C\u044F\u0442\u0442\u0438": buildMonthlyClimate({ city: "\u0422\u043E\u043B\u044C\u044F\u0442\u0442\u0438", region: "\u041F\u0440\u0438\u0432\u043E\u043B\u0436\u0441\u043A\u0438\u0439 \u0424\u041E", lat: 53.51, lon: 49.42, elevationM: 90, tSummerDay: 25.8, tSummerNight: 15.4, tWinterDay: -7.8, tWinterNight: -13.5, rainProb: 0.22, avgWind: 3.5 }),
  "\u041D\u0438\u0436\u043D\u0438\u0439 \u041D\u043E\u0432\u0433\u043E\u0440\u043E\u0434": buildMonthlyClimate({ city: "\u041D\u0438\u0436\u043D\u0438\u0439 \u041D\u043E\u0432\u0433\u043E\u0440\u043E\u0434", region: "\u041F\u0440\u0438\u0432\u043E\u043B\u0436\u0441\u043A\u0438\u0439 \u0424\u041E", lat: 56.33, lon: 44.01, elevationM: 120, tSummerDay: 24.0, tSummerNight: 14.2, tWinterDay: -6.8, tWinterNight: -12.2, rainProb: 0.25, avgWind: 3.4 }),
  "\u041A\u0430\u043B\u0438\u043D\u0438\u043D\u0433\u0440\u0430\u0434": buildMonthlyClimate({ city: "\u041A\u0430\u043B\u0438\u043D\u0438\u043D\u0433\u0440\u0430\u0434", region: "\u0421\u0435\u0432\u0435\u0440\u043E-\u0417\u0430\u043F\u0430\u0434\u043D\u044B\u0439 \u0424\u041E", lat: 54.71, lon: 20.51, elevationM: 10, tSummerDay: 22.8, tSummerNight: 14.0, tWinterDay: 0.5, tWinterNight: -4.2, rainProb: 0.36, avgWind: 4.1 }),
  "\u0413\u0440\u043E\u0437\u043D\u044B\u0439": buildMonthlyClimate({ city: "\u0413\u0440\u043E\u0437\u043D\u044B\u0439", region: "\u0421\u0435\u0432\u0435\u0440\u043E-\u041A\u0430\u0432\u043A\u0430\u0437\u0441\u043A\u0438\u0439 \u0424\u041E", lat: 43.32, lon: 45.69, elevationM: 130, tSummerDay: 29.8, tSummerNight: 18.2, tWinterDay: 2.0, tWinterNight: -4.2, rainProb: 0.18, avgWind: 2.6, windDirWinter: "\u0412" }),
  "\u041C\u0430\u0445\u0430\u0447\u043A\u0430\u043B\u0430": buildMonthlyClimate({ city: "\u041C\u0430\u0445\u0430\u0447\u043A\u0430\u043B\u0430", region: "\u0421\u0435\u0432\u0435\u0440\u043E-\u041A\u0430\u0432\u043A\u0430\u0437\u0441\u043A\u0438\u0439 \u0424\u041E", lat: 42.98, lon: 47.50, elevationM: 15, tSummerDay: 29.5, tSummerNight: 20.5, tWinterDay: 4.5, tWinterNight: -0.5, rainProb: 0.16, avgWind: 3.8, windDirWinter: "\u042E\u0412" }),
  "\u041E\u0440\u0435\u043D\u0431\u0443\u0440\u0433": buildMonthlyClimate({ city: "\u041E\u0440\u0435\u043D\u0431\u0443\u0440\u0433", region: "\u041F\u0440\u0438\u0432\u043E\u043B\u0436\u0441\u043A\u0438\u0439 \u0424\u041E", lat: 51.77, lon: 55.10, elevationM: 110, tSummerDay: 28.5, tSummerNight: 16.0, tWinterDay: -10.5, tWinterNight: -17.5, rainProb: 0.18, avgWind: 3.9 }),
  "\u0412\u043E\u0440\u043E\u043D\u0435\u0436": buildMonthlyClimate({ city: "\u0412\u043E\u0440\u043E\u043D\u0435\u0436", region: "\u0426\u0435\u043D\u0442\u0440\u0430\u043B\u044C\u043D\u044B\u0439 \u0424\u041E", lat: 51.67, lon: 39.20, elevationM: 105, tSummerDay: 26.5, tSummerNight: 15.8, tWinterDay: -4.2, tWinterNight: -9.5, rainProb: 0.22, avgWind: 3.3 }),
  "\u0412\u043E\u043B\u0433\u043E\u0433\u0440\u0430\u0434": buildMonthlyClimate({ city: "\u0412\u043E\u043B\u0433\u043E\u0433\u0440\u0430\u0434", region: "\u042E\u0436\u043D\u044B\u0439 \u0424\u041E", lat: 48.71, lon: 44.51, elevationM: 80, tSummerDay: 30.2, tSummerNight: 18.5, tWinterDay: -3.5, tWinterNight: -9.0, rainProb: 0.17, avgWind: 3.8 }),
  "\u0415\u043A\u0430\u0442\u0435\u0440\u0438\u043D\u0431\u0443\u0440\u0433": buildMonthlyClimate({ city: "\u0415\u043A\u0430\u0442\u0435\u0440\u0438\u043D\u0431\u0443\u0440\u0433", region: "\u0423\u0440\u0430\u043B\u044C\u0441\u043A\u0438\u0439 \u0424\u041E", lat: 56.84, lon: 60.60, elevationM: 250, tSummerDay: 23.8, tSummerNight: 13.0, tWinterDay: -10.5, tWinterNight: -17.2, rainProb: 0.24, avgWind: 3.4 }),
  "\u0422\u0443\u043B\u0430": buildMonthlyClimate({ city: "\u0422\u0443\u043B\u0430", region: "\u0426\u0435\u043D\u0442\u0440\u0430\u043B\u044C\u043D\u044B\u0439 \u0424\u041E", lat: 54.19, lon: 37.62, elevationM: 175, tSummerDay: 24.5, tSummerNight: 14.5, tWinterDay: -4.5, tWinterNight: -9.8, rainProb: 0.24, avgWind: 3.2 }),
  "\u042F\u0440\u043E\u0441\u043B\u0430\u0432\u043B\u044C": buildMonthlyClimate({ city: "\u042F\u0440\u043E\u0441\u043B\u0430\u0432\u043B\u044C", region: "\u0426\u0435\u043D\u0442\u0440\u0430\u043B\u044C\u043D\u044B\u0439 \u0424\u041E", lat: 57.63, lon: 39.88, elevationM: 100, tSummerDay: 23.2, tSummerNight: 13.4, tWinterDay: -6.5, tWinterNight: -12.0, rainProb: 0.26, avgWind: 3.3 }),
  "\u041A\u0440\u0430\u0441\u043D\u043E\u044F\u0440\u0441\u043A": buildMonthlyClimate({ city: "\u041A\u0440\u0430\u0441\u043D\u043E\u044F\u0440\u0441\u043A", region: "\u0421\u0438\u0431\u0438\u0440\u0441\u043A\u0438\u0439 \u0424\u041E", lat: 56.01, lon: 92.87, elevationM: 280, tSummerDay: 24.8, tSummerNight: 13.2, tWinterDay: -11.5, tWinterNight: -19.0, rainProb: 0.22, avgWind: 3.1 }),
  "\u0425\u0430\u0431\u0430\u0440\u043E\u0432\u0441\u043A": buildMonthlyClimate({ city: "\u0425\u0430\u0431\u0430\u0440\u043E\u0432\u0441\u043A", region: "\u0414\u0430\u043B\u044C\u043D\u0435\u0432\u043E\u0441\u0442\u043E\u0447\u043D\u044B\u0439 \u0424\u041E", lat: 48.48, lon: 135.07, elevationM: 75, tSummerDay: 26.2, tSummerNight: 16.5, tWinterDay: -15.5, tWinterNight: -23.0, precipWinter: 0.14, precipSummer: 0.34, avgWind: 3.6 }),
  "\u0412\u043B\u0430\u0434\u0438\u0432\u043E\u0441\u0442\u043E\u043A": buildMonthlyClimate({ city: "\u0412\u043B\u0430\u0434\u0438\u0432\u043E\u0441\u0442\u043E\u043A", region: "\u0414\u0430\u043B\u044C\u043D\u0435\u0432\u043E\u0441\u0442\u043E\u0447\u043D\u044B\u0439 \u0424\u041E", lat: 43.12, lon: 131.89, elevationM: 40, tSummerDay: 23.0, tSummerNight: 16.8, tWinterDay: -8.0, tWinterNight: -14.5, precipWinter: 0.12, precipSummer: 0.36, avgWind: 4.8 }),
  "\u0423\u0444\u0430": buildMonthlyClimate({ city: "\u0423\u0444\u0430", region: "\u041F\u0440\u0438\u0432\u043E\u043B\u0436\u0441\u043A\u0438\u0439 \u0424\u041E", lat: 54.73, lon: 55.97, elevationM: 150, tSummerDay: 25.5, tSummerNight: 14.0, tWinterDay: -9.5, tWinterNight: -16.5, rainProb: 0.24, avgWind: 3.3 }),
  "\u0427\u0435\u043B\u044F\u0431\u0438\u043D\u0441\u043A": buildMonthlyClimate({ city: "\u0427\u0435\u043B\u044F\u0431\u0438\u043D\u0441\u043A", region: "\u0423\u0440\u0430\u043B\u044C\u0441\u043A\u0438\u0439 \u0424\u041E", lat: 55.16, lon: 61.40, elevationM: 225, tSummerDay: 24.8, tSummerNight: 13.5, tWinterDay: -10.5, tWinterNight: -17.8, rainProb: 0.21, avgWind: 3.5 }),
  "\u0422\u044E\u043C\u0435\u043D\u044C": buildMonthlyClimate({ city: "\u0422\u044E\u043C\u0435\u043D\u044C", region: "\u0423\u0440\u0430\u043B\u044C\u0441\u043A\u0438\u0439 \u0424\u041E", lat: 57.15, lon: 65.53, elevationM: 80, tSummerDay: 24.2, tSummerNight: 13.0, tWinterDay: -11.8, tWinterNight: -19.2, rainProb: 0.23, avgWind: 3.4 }),
  "\u041F\u0435\u0440\u043C\u044C": buildMonthlyClimate({ city: "\u041F\u0435\u0440\u043C\u044C", region: "\u041F\u0440\u0438\u0432\u043E\u043B\u0436\u0441\u043A\u0438\u0439 \u0424\u041E", lat: 58.01, lon: 56.25, elevationM: 150, tSummerDay: 23.5, tSummerNight: 12.8, tWinterDay: -10.2, tWinterNight: -16.8, rainProb: 0.26, avgWind: 3.3 }),
  "\u041D\u043E\u0432\u043E\u0441\u0438\u0431\u0438\u0440\u0441\u043A": buildMonthlyClimate({ city: "\u041D\u043E\u0432\u043E\u0441\u0438\u0431\u0438\u0440\u0441\u043A", region: "\u0421\u0438\u0431\u0438\u0440\u0441\u043A\u0438\u0439 \u0424\u041E", lat: 55.03, lon: 82.92, elevationM: 150, tSummerDay: 24.8, tSummerNight: 13.6, tWinterDay: -13.0, tWinterNight: -20.5, rainProb: 0.22, avgWind: 3.5 }),
  "\u0421\u043E\u0447\u0438": buildMonthlyClimate({ city: "\u0421\u043E\u0447\u0438", region: "\u042E\u0436\u043D\u044B\u0439 \u0424\u041E (\u0441\u0443\u0431\u0442\u0440\u043E\u043F\u0438\u043A\u0438)", lat: 43.6, lon: 39.73, elevationM: 10, tSummerDay: 28.4, tSummerNight: 20.8, tWinterDay: 10.2, tWinterNight: 3.8, rainProb: 0.25, avgWind: 2.1, windDirWinter: "\u0421\u0412", windDirSummer: "\u042E\u0417" }),
  "\u041A\u0438\u0441\u043B\u043E\u0432\u043E\u0434\u0441\u043A": buildMonthlyClimate({ city: "\u041A\u0438\u0441\u043B\u043E\u0432\u043E\u0434\u0441\u043A", region: "\u0421\u0435\u0432\u0435\u0440\u043E-\u041A\u0430\u0432\u043A\u0430\u0437\u0441\u043A\u0438\u0439 \u0424\u041E (\u0441\u0440\u0435\u0434\u043D\u0435\u0433\u043E\u0440\u044C\u0435)", lat: 43.91, lon: 42.72, elevationM: 900, tSummerDay: 23.5, tSummerNight: 12.5, tWinterDay: 1.8, tWinterNight: -6.2, rainProb: 0.20, humidityWinter: 72, humiditySummer: 64, avgWind: 2.5 }),
  "\u041C\u0443\u0440\u043C\u0430\u043D\u0441\u043A": buildMonthlyClimate({ city: "\u041C\u0443\u0440\u043C\u0430\u043D\u0441\u043A", region: "\u0421\u0435\u0432\u0435\u0440\u043E-\u0417\u0430\u043F\u0430\u0434\u043D\u044B\u0439 \u0424\u041E (\u0417\u0430\u043F\u043E\u043B\u044F\u0440\u044C\u0435)", lat: 68.97, lon: 33.09, elevationM: 50, tSummerDay: 17.5, tSummerNight: 9.2, tWinterDay: -7.5, tWinterNight: -13.0, rainProb: 0.36, avgWind: 4.8, windDirWinter: "\u042E", windDirSummer: "\u0421" }),
  "\u041F\u044F\u0442\u0438\u0433\u043E\u0440\u0441\u043A": buildMonthlyClimate({ city: "\u041F\u044F\u0442\u0438\u0433\u043E\u0440\u0441\u043A", region: "\u0421\u0435\u0432\u0435\u0440\u043E-\u041A\u0430\u0432\u043A\u0430\u0437\u0441\u043A\u0438\u0439 \u0424\u041E", lat: 44.04, lon: 43.06, elevationM: 510, tSummerDay: 27.6, tSummerNight: 15.8, tWinterDay: 1.5, tWinterNight: -5.4, rainProb: 0.22, avgWind: 2.9, windDirWinter: "\u0412" }),
  "\u041E\u043C\u0441\u043A": buildMonthlyClimate({ city: "\u041E\u043C\u0441\u043A", region: "\u0421\u0438\u0431\u0438\u0440\u0441\u043A\u0438\u0439 \u0424\u041E", lat: 54.99, lon: 73.37, elevationM: 90, tSummerDay: 25.4, tSummerNight: 13.8, tWinterDay: -12.8, tWinterNight: -20.5, rainProb: 0.2, avgWind: 3.7 }),

  // Ближний Восток (ОАЭ, Катар, Саудовская Аравия, Египет)
  "\u0410\u0431\u0443-\u0414\u0430\u0431\u0438": buildMonthlyClimate({ city: "\u0410\u0431\u0443-\u0414\u0430\u0431\u0438", region: "\u041E\u0410\u042D \u00B7 \u041F\u0435\u0440\u0441\u0438\u0434\u0441\u043A\u0438\u0439 \u0437\u0430\u043B\u0438\u0432", lat: 24.45, lon: 54.38, elevationM: 12, tSummerDay: 41.5, tSummerNight: 30.5, tWinterDay: 24.5, tWinterNight: 15.0, rainProb: 0.03, humidityWinter: 58, humiditySummer: 50, avgWind: 3.6, windDirWinter: "\u0421\u0417", windDirSummer: "\u0421\u0417" }),
  "\u0414\u0443\u0431\u0430\u0439": buildMonthlyClimate({ city: "\u0414\u0443\u0431\u0430\u0439", region: "\u041E\u0410\u042D \u00B7 \u041F\u0435\u0440\u0441\u0438\u0434\u0441\u043A\u0438\u0439 \u0437\u0430\u043B\u0438\u0432", lat: 25.20, lon: 55.27, elevationM: 10, tSummerDay: 41.0, tSummerNight: 30.5, tWinterDay: 24.2, tWinterNight: 15.2, rainProb: 0.04, humidityWinter: 60, humiditySummer: 54, avgWind: 3.7, windDirWinter: "\u0421\u0417", windDirSummer: "\u0421\u0417" }),
  "\u0428\u0430\u0440\u0434\u0436\u0430": buildMonthlyClimate({ city: "\u0428\u0430\u0440\u0434\u0436\u0430", region: "\u041E\u0410\u042D \u00B7 \u041F\u0435\u0440\u0441\u0438\u0434\u0441\u043A\u0438\u0439 \u0437\u0430\u043B\u0438\u0432", lat: 25.35, lon: 55.42, elevationM: 10, tSummerDay: 41.2, tSummerNight: 30.2, tWinterDay: 24.0, tWinterNight: 14.8, rainProb: 0.04, humidityWinter: 60, humiditySummer: 52, avgWind: 3.5 }),
  "\u0414\u043E\u0445\u0430": buildMonthlyClimate({ city: "\u0414\u043E\u0445\u0430", region: "\u041A\u0430\u0442\u0430\u0440 \u00B7 \u041F\u0435\u0440\u0441\u0438\u0434\u0441\u043A\u0438\u0439 \u0437\u0430\u043B\u0438\u0432", lat: 25.29, lon: 51.53, elevationM: 10, tSummerDay: 42.0, tSummerNight: 31.0, tWinterDay: 22.5, tWinterNight: 13.5, rainProb: 0.03, humidityWinter: 58, humiditySummer: 46, avgWind: 3.8, windDirWinter: "\u0421\u0417", windDirSummer: "\u0421\u0417" }),
  "\u042D\u0440-\u0420\u0438\u044F\u0434": buildMonthlyClimate({ city: "\u042D\u0440-\u0420\u0438\u044F\u0434", region: "\u0421\u0430\u0443\u0434\u043E\u0432\u0441\u043A\u0430\u044F \u0410\u0440\u0430\u0432\u0438\u044F", lat: 24.71, lon: 46.68, elevationM: 610, tSummerDay: 43.0, tSummerNight: 29.0, tWinterDay: 20.5, tWinterNight: 9.5, rainProb: 0.03, humidityWinter: 44, humiditySummer: 20, avgWind: 3.4 }),
  "\u0414\u0436\u0438\u0434\u0434\u0430": buildMonthlyClimate({ city: "\u0414\u0436\u0438\u0434\u0434\u0430", region: "\u0421\u0430\u0443\u0434\u043E\u0432\u0441\u043A\u0430\u044F \u0410\u0440\u0430\u0432\u0438\u044F", lat: 21.49, lon: 39.19, elevationM: 12, tSummerDay: 39.5, tSummerNight: 29.5, tWinterDay: 28.5, tWinterNight: 18.5, rainProb: 0.02, humidityWinter: 56, humiditySummer: 58, avgWind: 3.5 }),
  "\u041A\u0430\u0438\u0440": buildMonthlyClimate({ city: "\u041A\u0430\u0438\u0440", region: "\u0415\u0433\u0438\u043F\u0435\u0442", lat: 30.04, lon: 31.24, elevationM: 25, tSummerDay: 35.0, tSummerNight: 22.5, tWinterDay: 19.5, tWinterNight: 10.0, rainProb: 0.02, humidityWinter: 58, humiditySummer: 46, avgWind: 3.2 }),
  "\u0428\u0430\u0440\u043C-\u044D\u043B\u044C-\u0428\u0435\u0439\u0445": buildMonthlyClimate({ city: "\u0428\u0430\u0440\u043C-\u044D\u043B\u044C-\u0428\u0435\u0439\u0445", region: "\u0415\u0433\u0438\u043F\u0435\u0442 \u00B7 \u041A\u0440\u0430\u0441\u043D\u043E\u0435 \u043C\u043E\u0440\u0435", lat: 27.92, lon: 34.33, elevationM: 15, tSummerDay: 38.0, tSummerNight: 28.0, tWinterDay: 22.5, tWinterNight: 14.0, rainProb: 0.01, humidityWinter: 48, humiditySummer: 38, avgWind: 4.1 }),

  // Турция и Кипр
  "\u0411\u0435\u043B\u0435\u043A": buildMonthlyClimate({ city: "\u0411\u0435\u043B\u0435\u043A", region: "\u0422\u0443\u0440\u0446\u0438\u044F \u00B7 \u0410\u043D\u0442\u0430\u043B\u0438\u0439\u0441\u043A\u043E\u0435 \u043F\u043E\u0431\u0435\u0440\u0435\u0436\u044C\u0435", lat: 36.86, lon: 31.05, elevationM: 12, tSummerDay: 33.5, tSummerNight: 23.0, tWinterDay: 15.0, tWinterNight: 7.0, precipWinter: 0.24, precipSummer: 0.03, humidityWinter: 68, humiditySummer: 62, avgWind: 2.8, windDirWinter: "\u0421", windDirSummer: "\u042E\u0417" }),
  "\u0410\u043D\u0442\u0430\u043B\u044C\u044F": buildMonthlyClimate({ city: "\u0410\u043D\u0442\u0430\u043B\u044C\u044F", region: "\u0422\u0443\u0440\u0446\u0438\u044F \u00B7 \u0421\u0440\u0435\u0434\u0438\u0437\u0435\u043C\u043D\u043E\u0435 \u043C\u043E\u0440\u0435", lat: 36.89, lon: 30.71, elevationM: 35, tSummerDay: 34.2, tSummerNight: 23.5, tWinterDay: 15.2, tWinterNight: 6.5, precipWinter: 0.25, precipSummer: 0.03, humidityWinter: 66, humiditySummer: 58, avgWind: 2.9, windDirWinter: "\u0421\u0417", windDirSummer: "\u042E\u0417" }),
  "\u0421\u0438\u0434\u0435": buildMonthlyClimate({ city: "\u0421\u0438\u0434\u0435", region: "\u0422\u0443\u0440\u0446\u0438\u044F \u00B7 \u0410\u043D\u0442\u0430\u043B\u0438\u0439\u0441\u043A\u043E\u0435 \u043F\u043E\u0431\u0435\u0440\u0435\u0436\u044C\u0435", lat: 36.77, lon: 31.39, elevationM: 10, tSummerDay: 33.2, tSummerNight: 23.0, tWinterDay: 15.0, tWinterNight: 7.0, precipWinter: 0.24, precipSummer: 0.03, humidityWinter: 68, humiditySummer: 62, avgWind: 2.7 }),
  "\u0421\u0442\u0430\u043C\u0431\u0443\u043B": buildMonthlyClimate({ city: "\u0421\u0442\u0430\u043C\u0431\u0443\u043B", region: "\u0422\u0443\u0440\u0446\u0438\u044F", lat: 41.01, lon: 28.98, elevationM: 40, tSummerDay: 28.5, tSummerNight: 20.5, tWinterDay: 8.5, tWinterNight: 3.5, precipWinter: 0.30, precipSummer: 0.10, humidityWinter: 76, humiditySummer: 66, avgWind: 4.1 }),
  "\u0410\u0439\u044F-\u041D\u0430\u043F\u0430": buildMonthlyClimate({ city: "\u0410\u0439\u044F-\u041D\u0430\u043F\u0430", region: "\u041A\u0438\u043F\u0440 \u00B7 \u0421\u0440\u0435\u0434\u0438\u0437\u0435\u043C\u043D\u043E\u043C\u043E\u0440\u044C\u0435", lat: 34.99, lon: 34.00, elevationM: 15, tSummerDay: 32.5, tSummerNight: 23.0, tWinterDay: 17.0, tWinterNight: 9.5, precipWinter: 0.20, precipSummer: 0.02, humidityWinter: 70, humiditySummer: 60, avgWind: 3.2 }),
  "\u041B\u0438\u043C\u0430\u0441\u043E\u043B": buildMonthlyClimate({ city: "\u041B\u0438\u043C\u0430\u0441\u043E\u043B", region: "\u041A\u0438\u043F\u0440", lat: 34.68, lon: 33.04, elevationM: 15, tSummerDay: 32.5, tSummerNight: 22.8, tWinterDay: 17.2, tWinterNight: 9.5, precipWinter: 0.20, precipSummer: 0.02, humidityWinter: 70, humiditySummer: 58, avgWind: 3.3 }),
  "\u041B\u0430\u0440\u043D\u0430\u043A\u0430": buildMonthlyClimate({ city: "\u041B\u0430\u0440\u043D\u0430\u043A\u0430", region: "\u041A\u0438\u043F\u0440", lat: 34.92, lon: 33.62, elevationM: 10, tSummerDay: 32.8, tSummerNight: 22.5, tWinterDay: 17.0, tWinterNight: 9.0, precipWinter: 0.19, precipSummer: 0.02, humidityWinter: 69, humiditySummer: 58, avgWind: 3.4 }),
  "\u041F\u0430\u0444\u043E\u0441": buildMonthlyClimate({ city: "\u041F\u0430\u0444\u043E\u0441", region: "\u041A\u0438\u043F\u0440", lat: 34.77, lon: 32.42, elevationM: 20, tSummerDay: 31.5, tSummerNight: 22.0, tWinterDay: 17.0, tWinterNight: 9.2, precipWinter: 0.21, precipSummer: 0.02, humidityWinter: 71, humiditySummer: 62, avgWind: 3.4 }),

  // Испания и Португалия
  "\u041C\u0430\u0440\u0431\u0435\u043B\u044C\u044F": buildMonthlyClimate({ city: "\u041C\u0430\u0440\u0431\u0435\u043B\u044C\u044F", region: "\u0418\u0441\u043F\u0430\u043D\u0438\u044F \u00B7 \u041A\u043E\u0441\u0442\u0430-\u0434\u0435\u043B\u044C-\u0421\u043E\u043B\u044C", lat: 36.51, lon: -4.88, elevationM: 20, tSummerDay: 29.5, tSummerNight: 21.0, tWinterDay: 16.5, tWinterNight: 9.0, precipWinter: 0.20, precipSummer: 0.03, humidityWinter: 68, humiditySummer: 60, avgWind: 3.1 }),
  "\u041B\u0430-\u041C\u0430\u043D\u0433\u0430": buildMonthlyClimate({ city: "\u041B\u0430-\u041C\u0430\u043D\u0433\u0430", region: "\u0418\u0441\u043F\u0430\u043D\u0438\u044F \u00B7 \u041C\u0443\u0440\u0441\u0438\u044F", lat: 37.64, lon: -0.71, elevationM: 15, tSummerDay: 30.5, tSummerNight: 22.0, tWinterDay: 16.0, tWinterNight: 8.5, precipWinter: 0.14, precipSummer: 0.04, humidityWinter: 66, humiditySummer: 62, avgWind: 3.3 }),
  "\u041C\u0430\u043B\u0430\u0433\u0430": buildMonthlyClimate({ city: "\u041C\u0430\u043B\u0430\u0433\u0430", region: "\u0418\u0441\u043F\u0430\u043D\u0438\u044F", lat: 36.72, lon: -4.42, elevationM: 15, tSummerDay: 30.8, tSummerNight: 21.2, tWinterDay: 16.8, tWinterNight: 8.5, precipWinter: 0.18, precipSummer: 0.02, humidityWinter: 68, humiditySummer: 58, avgWind: 3.2 }),
  "\u0410\u043B\u0438\u043A\u0430\u043D\u0442\u0435": buildMonthlyClimate({ city: "\u0410\u043B\u0438\u043A\u0430\u043D\u0442\u0435", region: "\u0418\u0441\u043F\u0430\u043D\u0438\u044F", lat: 38.35, lon: -0.49, elevationM: 15, tSummerDay: 30.5, tSummerNight: 21.5, tWinterDay: 16.5, tWinterNight: 7.5, precipWinter: 0.14, precipSummer: 0.03, humidityWinter: 64, humiditySummer: 60, avgWind: 3.0 }),
  "\u0411\u0430\u0440\u0441\u0435\u043B\u043E\u043D\u0430": buildMonthlyClimate({ city: "\u0411\u0430\u0440\u0441\u0435\u043B\u043E\u043D\u0430", region: "\u0418\u0441\u043F\u0430\u043D\u0438\u044F", lat: 41.39, lon: 2.17, elevationM: 20, tSummerDay: 29.0, tSummerNight: 21.5, tWinterDay: 13.5, tWinterNight: 6.5, precipWinter: 0.16, precipSummer: 0.10, humidityWinter: 68, humiditySummer: 65, avgWind: 3.1 }),
  "\u041C\u0430\u0434\u0440\u0438\u0434": buildMonthlyClimate({ city: "\u041C\u0430\u0434\u0440\u0438\u0434", region: "\u0418\u0441\u043F\u0430\u043D\u0438\u044F", lat: 40.42, lon: -3.70, elevationM: 650, tSummerDay: 32.5, tSummerNight: 18.5, tWinterDay: 10.0, tWinterNight: 2.5, precipWinter: 0.18, precipSummer: 0.05, humidityWinter: 68, humiditySummer: 38, avgWind: 2.7 }),
  "\u0424\u0430\u0440\u0443": buildMonthlyClimate({ city: "\u0424\u0430\u0440\u0443", region: "\u041F\u043E\u0440\u0442\u0443\u0433\u0430\u043B\u0438\u044F \u00B7 \u0410\u043B\u0433\u0430\u0440\u0432\u0435", lat: 37.02, lon: -7.93, elevationM: 15, tSummerDay: 29.0, tSummerNight: 19.5, tWinterDay: 16.2, tWinterNight: 8.5, precipWinter: 0.22, precipSummer: 0.02, humidityWinter: 72, humiditySummer: 58, avgWind: 3.7 }),
  "\u041B\u0438\u0441\u0441\u0430\u0431\u043E\u043D": buildMonthlyClimate({ city: "\u041B\u0438\u0441\u0441\u0430\u0431\u043E\u043D", region: "\u041F\u043E\u0440\u0442\u0443\u0433\u0430\u043B\u0438\u044F", lat: 38.72, lon: -9.14, elevationM: 40, tSummerDay: 28.0, tSummerNight: 18.5, tWinterDay: 14.8, tWinterNight: 8.5, precipWinter: 0.28, precipSummer: 0.03, humidityWinter: 76, humiditySummer: 60, avgWind: 4.0 }),

  // Альпы и Европа (летние сборы и турниры)
  "\u0417\u0435\u0435\u0444\u0435\u043B\u044C\u0434": buildMonthlyClimate({ city: "\u0417\u0435\u0435\u0444\u0435\u043B\u044C\u0434", region: "\u0410\u0432\u0441\u0442\u0440\u0438\u044F \u00B7 \u0422\u0438\u0440\u043E\u043B\u044C\u0441\u043A\u0438\u0435 \u0410\u043B\u044C\u043F\u044B", lat: 47.33, lon: 11.19, elevationM: 1180, tSummerDay: 20.0, tSummerNight: 9.5, tWinterDay: -1.5, tWinterNight: -8.5, rainProb: 0.30, humidityWinter: 78, humiditySummer: 66, avgWind: 2.5 }),
  "\u0411\u0430\u0434-\u0422\u0430\u0446\u043C\u0430\u043D\u0441\u0434\u043E\u0440\u0444": buildMonthlyClimate({ city: "\u0411\u0430\u0434-\u0422\u0430\u0446\u043C\u0430\u043D\u0441\u0434\u043E\u0440\u0444", region: "\u0410\u0432\u0441\u0442\u0440\u0438\u044F \u00B7 \u0411\u0443\u0440\u0433\u0435\u043D\u043B\u0430\u043D\u0434", lat: 47.33, lon: 16.23, elevationM: 350, tSummerDay: 25.0, tSummerNight: 14.0, tWinterDay: 2.2, tWinterNight: -4.0, rainProb: 0.24, humidityWinter: 78, humiditySummer: 64, avgWind: 2.8 }),
  "\u0411\u0430\u0434-\u0420\u0430\u0433\u0430\u0446": buildMonthlyClimate({ city: "\u0411\u0430\u0434-\u0420\u0430\u0433\u0430\u0446", region: "\u0428\u0432\u0435\u0439\u0446\u0430\u0440\u0438\u044F \u00B7 \u0410\u043B\u044C\u043F\u044B", lat: 47.00, lon: 9.50, elevationM: 520, tSummerDay: 24.0, tSummerNight: 13.0, tWinterDay: 3.0, tWinterNight: -3.0, rainProb: 0.26, humidityWinter: 78, humiditySummer: 66, avgWind: 2.4 }),
  "\u041F\u0438\u043D\u0446\u043E\u043B\u043E": buildMonthlyClimate({ city: "\u041F\u0438\u043D\u0446\u043E\u043B\u043E", region: "\u0418\u0442\u0430\u043B\u0438\u044F \u00B7 \u0414\u043E\u043B\u043E\u043C\u0438\u0442\u043E\u0432\u044B \u0410\u043B\u044C\u043F\u044B", lat: 46.16, lon: 10.76, elevationM: 800, tSummerDay: 22.0, tSummerNight: 11.0, tWinterDay: 1.5, tWinterNight: -5.8, rainProb: 0.26, humidityWinter: 75, humiditySummer: 65, avgWind: 2.3 }),
  "\u0421\u0442\u0430\u0440\u0430-\u041F\u0430\u0437\u043E\u0432\u0430": buildMonthlyClimate({ city: "\u0421\u0442\u0430\u0440\u0430-\u041F\u0430\u0437\u043E\u0432\u0430", region: "\u0421\u0435\u0440\u0431\u0438\u044F", lat: 44.98, lon: 20.16, elevationM: 85, tSummerDay: 28.2, tSummerNight: 16.5, tWinterDay: 4.2, tWinterNight: -2.0, rainProb: 0.22, humidityWinter: 78, humiditySummer: 60, avgWind: 3.1 }),
  "\u0411\u0435\u043B\u0433\u0440\u0430\u0434": buildMonthlyClimate({ city: "\u0411\u0435\u043B\u0433\u0440\u0430\u0434", region: "\u0421\u0435\u0440\u0431\u0438\u044F", lat: 44.82, lon: 20.46, elevationM: 120, tSummerDay: 28.5, tSummerNight: 17.0, tWinterDay: 4.5, tWinterNight: -1.5, rainProb: 0.22, humidityWinter: 78, humiditySummer: 60, avgWind: 3.1 }),
  "\u0412\u0435\u043D\u0430": buildMonthlyClimate({ city: "\u0412\u0435\u043D\u0430", region: "\u0410\u0432\u0441\u0442\u0440\u0438\u044F", lat: 48.21, lon: 16.37, elevationM: 170, tSummerDay: 26.5, tSummerNight: 16.0, tWinterDay: 3.2, tWinterNight: -2.0, rainProb: 0.23, humidityWinter: 76, humiditySummer: 60, avgWind: 3.6 }),
  "\u041C\u044E\u043D\u0445\u0435\u043D": buildMonthlyClimate({ city: "\u041C\u044E\u043D\u0445\u0435\u043D", region: "\u0413\u0435\u0440\u043C\u0430\u043D\u0438\u044F", lat: 48.14, lon: 11.58, elevationM: 520, tSummerDay: 24.5, tSummerNight: 14.0, tWinterDay: 2.8, tWinterNight: -3.2, rainProb: 0.27, humidityWinter: 78, humiditySummer: 64, avgWind: 3.0 }),
  "\u041C\u0438\u043B\u0430\u043D": buildMonthlyClimate({ city: "\u041C\u0438\u043B\u0430\u043D", region: "\u0418\u0442\u0430\u043B\u0438\u044F", lat: 45.46, lon: 9.19, elevationM: 120, tSummerDay: 29.5, tSummerNight: 19.0, tWinterDay: 6.5, tWinterNight: 0.0, rainProb: 0.22, humidityWinter: 78, humiditySummer: 62, avgWind: 2.1 }),
  "\u0420\u0438\u043C": buildMonthlyClimate({ city: "\u0420\u0438\u043C", region: "\u0418\u0442\u0430\u043B\u0438\u044F", lat: 41.90, lon: 12.50, elevationM: 35, tSummerDay: 31.0, tSummerNight: 20.0, tWinterDay: 12.5, tWinterNight: 4.5, precipWinter: 0.24, precipSummer: 0.05, humidityWinter: 74, humiditySummer: 56, avgWind: 2.8 }),
  "\u041F\u0430\u0440\u0438\u0436": buildMonthlyClimate({ city: "\u041F\u0430\u0440\u0438\u0436", region: "\u0424\u0440\u0430\u043D\u0446\u0438\u044F", lat: 48.86, lon: 2.35, elevationM: 40, tSummerDay: 25.5, tSummerNight: 16.0, tWinterDay: 7.2, tWinterNight: 2.5, rainProb: 0.28, humidityWinter: 80, humiditySummer: 64, avgWind: 3.2 }),
  "\u041B\u043E\u043D\u0434\u043E\u043D": buildMonthlyClimate({ city: "\u041B\u043E\u043D\u0434\u043E\u043D", region: "\u0410\u043D\u0433\u043B\u0438\u044F", lat: 51.51, lon: -0.13, elevationM: 25, tSummerDay: 23.0, tSummerNight: 14.5, tWinterDay: 8.0, tWinterNight: 3.0, rainProb: 0.34, humidityWinter: 82, humiditySummer: 66, avgWind: 3.8 }),

  // СНГ и Кавказ
  "\u0415\u0440\u0435\u0432\u0430\u043D": buildMonthlyClimate({ city: "\u0415\u0440\u0435\u0432\u0430\u043D", region: "\u0410\u0440\u043C\u0435\u043D\u0438\u044F \u00B7 \u041A\u0430\u0432\u043A\u0430\u0437", lat: 40.18, lon: 44.51, elevationM: 1000, tSummerDay: 32.5, tSummerNight: 18.0, tWinterDay: 1.5, tWinterNight: -6.0, precipWinter: 0.18, precipSummer: 0.08, humidityWinter: 72, humiditySummer: 44, avgWind: 2.4 }),
  "\u0411\u0430\u043A\u0443": buildMonthlyClimate({ city: "\u0411\u0430\u043A\u0443", region: "\u0410\u0437\u0435\u0440\u0431\u0430\u0439\u0434\u0436\u0430\u043D", lat: 40.41, lon: 49.87, elevationM: 10, tSummerDay: 31.0, tSummerNight: 22.0, tWinterDay: 7.5, tWinterNight: 2.5, precipWinter: 0.16, precipSummer: 0.04, humidityWinter: 74, humiditySummer: 56, avgWind: 5.5 }),
  "\u0422\u0431\u0438\u043B\u0438\u0441\u0438": buildMonthlyClimate({ city: "\u0422\u0431\u0438\u043B\u0438\u0441\u0438", region: "\u0413\u0440\u0443\u0437\u0438\u044F", lat: 41.72, lon: 44.78, elevationM: 450, tSummerDay: 31.0, tSummerNight: 19.0, tWinterDay: 6.0, tWinterNight: -1.0, precipWinter: 0.16, precipSummer: 0.14, humidityWinter: 68, humiditySummer: 54, avgWind: 3.0 }),
  "\u0422\u0430\u0448\u043A\u0435\u043D\u0442": buildMonthlyClimate({ city: "\u0422\u0430\u0448\u043A\u0435\u043D\u0442", region: "\u0423\u0437\u0431\u0435\u043A\u0438\u0441\u0442\u0430\u043D", lat: 41.30, lon: 69.24, elevationM: 455, tSummerDay: 35.5, tSummerNight: 20.0, tWinterDay: 6.5, tWinterNight: -1.5, precipWinter: 0.22, precipSummer: 0.03, humidityWinter: 68, humiditySummer: 38, avgWind: 2.4 }),
  "\u0410\u043B\u043C\u0430\u0442\u044B": buildMonthlyClimate({ city: "\u0410\u043B\u043C\u0430\u0442\u044B", region: "\u041A\u0430\u0437\u0430\u0445\u0441\u0442\u0430\u043D", lat: 43.24, lon: 76.95, elevationM: 800, tSummerDay: 30.0, tSummerNight: 17.5, tWinterDay: 0.5, tWinterNight: -8.0, precipWinter: 0.18, precipSummer: 0.14, humidityWinter: 72, humiditySummer: 44, avgWind: 2.1 }),
  "\u041C\u0438\u043D\u0441\u043A": buildMonthlyClimate({ city: "\u041C\u0438\u043D\u0441\u043A", region: "\u0411\u0435\u043B\u0430\u0440\u0443\u0441\u044C", lat: 53.90, lon: 27.56, elevationM: 220, tSummerDay: 23.5, tSummerNight: 13.8, tWinterDay: -2.8, tWinterNight: -7.5, rainProb: 0.28, avgWind: 3.4 }),

  // Дальние мировые направления (Азия, США, Южное полушарие)
  "\u0422\u043E\u043A\u0438\u043E": buildMonthlyClimate({ city: "\u0422\u043E\u043A\u0438\u043E", region: "\u042F\u043F\u043E\u043D\u0438\u044F", lat: 35.68, lon: 139.69, elevationM: 40, tSummerDay: 30.5, tSummerNight: 23.5, tWinterDay: 10.0, tWinterNight: 2.5, precipWinter: 0.14, precipSummer: 0.30, humidityWinter: 54, humiditySummer: 76, avgWind: 3.5 }),
  "\u041E\u043A\u0438\u043D\u0430\u0432\u0430": buildMonthlyClimate({ city: "\u041E\u043A\u0438\u043D\u0430\u0432\u0430", region: "\u042F\u043F\u043E\u043D\u0438\u044F \u00B7 \u0422\u0438\u0445\u043E\u043E\u043A\u0435\u0430\u043D\u0441\u043A\u0438\u0439 \u043E\u0441\u0442\u0440\u043E\u0432", lat: 26.21, lon: 127.68, elevationM: 20, tSummerDay: 32.0, tSummerNight: 26.5, tWinterDay: 19.5, tWinterNight: 14.5, rainProb: 0.28, humidityWinter: 68, humiditySummer: 78, avgWind: 4.5 }),
  "\u0421\u0435\u0443\u043B": buildMonthlyClimate({ city: "\u0421\u0435\u0443\u043B", region: "\u042E\u0436\u043D\u0430\u044F \u041A\u043E\u0440\u0435\u044F", lat: 37.57, lon: 126.98, elevationM: 40, tSummerDay: 29.5, tSummerNight: 21.8, tWinterDay: 1.5, tWinterNight: -6.0, precipWinter: 0.12, precipSummer: 0.38, humidityWinter: 56, humiditySummer: 76, avgWind: 2.7 }),
  "\u041F\u0435\u043A\u0438\u043D": buildMonthlyClimate({ city: "\u041F\u0435\u043A\u0438\u043D", region: "\u041A\u0438\u0442\u0430\u0439", lat: 39.90, lon: 116.41, elevationM: 45, tSummerDay: 31.0, tSummerNight: 21.5, tWinterDay: 2.0, tWinterNight: -7.5, precipWinter: 0.06, precipSummer: 0.30, humidityWinter: 44, humiditySummer: 68, avgWind: 2.9 }),
  "\u0411\u0430\u043D\u0433\u043A\u043E\u043A": buildMonthlyClimate({ city: "\u0411\u0430\u043D\u0433\u043A\u043E\u043A", region: "\u0422\u0430\u0438\u043B\u0430\u043D\u0434", lat: 13.76, lon: 100.50, elevationM: 5, tSummerDay: 33.5, tSummerNight: 26.0, tWinterDay: 32.0, tWinterNight: 23.0, precipWinter: 0.08, precipSummer: 0.38, humidityWinter: 64, humiditySummer: 76, avgWind: 2.4 }),
  "\u041E\u0440\u043B\u0430\u043D\u0434\u043E": buildMonthlyClimate({ city: "\u041E\u0440\u043B\u0430\u043D\u0434\u043E", region: "\u0421\u0428\u0410 \u00B7 \u0424\u043B\u043E\u0440\u0438\u0434\u0430", lat: 28.54, lon: -81.38, elevationM: 30, tSummerDay: 33.0, tSummerNight: 24.0, tWinterDay: 21.5, tWinterNight: 10.5, precipWinter: 0.15, precipSummer: 0.42, humidityWinter: 68, humiditySummer: 78, avgWind: 3.1 }),
  "\u0420\u0438\u043E-\u0434\u0435-\u0416\u0430\u043D\u0435\u0439\u0440\u043E": buildMonthlyClimate({ city: "\u0420\u0438\u043E-\u0434\u0435-\u0416\u0430\u043D\u0435\u0439\u0440\u043E", region: "\u0411\u0440\u0430\u0437\u0438\u043B\u0438\u044F (\u042E\u0436\u043D\u043E\u0435 \u043F\u043E\u043B\u0443\u0448\u0430\u0440\u0438\u0435)", lat: -22.91, lon: -43.17, elevationM: 15, tSummerDay: 30.5, tSummerNight: 24.0, tWinterDay: 25.0, tWinterNight: 18.0, precipWinter: 0.16, precipSummer: 0.34, humidityWinter: 72, humiditySummer: 78, avgWind: 3.2 }),
  "\u0411\u0443\u044D\u043D\u043E\u0441-\u0410\u0439\u0440\u0435\u0441": buildMonthlyClimate({ city: "\u0411\u0443\u044D\u043D\u043E\u0441-\u0410\u0439\u0440\u0435\u0441", region: "\u0410\u0440\u0433\u0435\u043D\u0442\u0438\u043D\u0430 (\u042E\u0436\u043D\u043E\u0435 \u043F\u043E\u043B\u0443\u0448\u0430\u0440\u0438\u0435)", lat: -34.60, lon: -58.38, elevationM: 25, tSummerDay: 29.5, tSummerNight: 20.0, tWinterDay: 15.0, tWinterNight: 7.5, rainProb: 0.22, humidityWinter: 76, humiditySummer: 66, avgWind: 3.8 }),
  "\u041A\u0435\u0439\u043F\u0442\u0430\u0443\u043D": buildMonthlyClimate({ city: "\u041A\u0435\u0439\u043F\u0442\u0430\u0443\u043D", region: "\u042E\u0410\u0420 (\u042E\u0436\u043D\u043E\u0435 \u043F\u043E\u043B\u0443\u0448\u0430\u0440\u0438\u0435)", lat: -33.92, lon: 18.42, elevationM: 25, tSummerDay: 26.5, tSummerNight: 16.5, tWinterDay: 17.5, tWinterNight: 8.5, precipWinter: 0.28, precipSummer: 0.06, humidityWinter: 78, humiditySummer: 66, avgWind: 4.5 }),
  "\u0421\u0438\u0434\u043D\u0435\u0439": buildMonthlyClimate({ city: "\u0421\u0438\u0434\u043D\u0435\u0439", region: "\u0410\u0432\u0441\u0442\u0440\u0430\u043B\u0438\u044F (\u042E\u0436\u043D\u043E\u0435 \u043F\u043E\u043B\u0443\u0448\u0430\u0440\u0438\u0435)", lat: -33.87, lon: 151.21, elevationM: 20, tSummerDay: 27.0, tSummerNight: 19.0, tWinterDay: 17.5, tWinterNight: 8.5, rainProb: 0.24, humidityWinter: 64, humiditySummer: 68, avgWind: 3.8 })
};

var ALL_TEAMS_GEO = {
  "\u0417\u0435\u043D\u0438\u0442": { lat: 59.972, lon: 30.221, city: "\u0421\u0430\u043D\u043A\u0442-\u041F\u0435\u0442\u0435\u0440\u0431\u0443\u0440\u0433" },
  "\u0421\u043F\u0430\u0440\u0442\u0430\u043A": { lat: 55.818, lon: 37.441, city: "\u041C\u043E\u0441\u043A\u0432\u0430" },
  "\u0426\u0421\u041A\u0410": { lat: 55.791, lon: 37.516, city: "\u041C\u043E\u0441\u043A\u0432\u0430" },
  "\u0414\u0438\u043D\u0430\u043C\u043E \u041C\u043E\u0441\u043A\u0432\u0430": { lat: 55.791, lon: 37.56, city: "\u041C\u043E\u0441\u043A\u0432\u0430" },
  "\u041B\u043E\u043A\u043E\u043C\u043E\u0442\u0438\u0432": { lat: 55.803, lon: 37.742, city: "\u041C\u043E\u0441\u043A\u0432\u0430" },
  "\u041A\u0440\u0430\u0441\u043D\u043E\u0434\u0430\u0440": { lat: 45.044, lon: 39.029, city: "\u041A\u0440\u0430\u0441\u043D\u043E\u0434\u0430\u0440" },
  "\u0420\u043E\u0441\u0442\u043E\u0432": { lat: 47.209, lon: 39.738, city: "\u0420\u043E\u0441\u0442\u043E\u0432-\u043D\u0430-\u0414\u043E\u043D\u0443" },
  "\u0420\u0443\u0431\u0438\u043D": { lat: 55.819, lon: 49.158, city: "\u041A\u0430\u0437\u0430\u043D\u044C" }
};

function normalizeCityClimate(raw: any, cityName: string) {
  if (!raw) return null;
  if (Array.isArray(raw.months) && raw.months.length === 12) {
    return raw.city ? raw : { ...raw, city: cityName };
  }
  if (raw.tempSummer !== void 0 || raw.tempWinter !== void 0) {
    return buildMonthlyClimate({
      city: raw.city || cityName,
      region: raw.region,
      lat: raw.lat,
      lon: raw.lon,
      elevationM: raw.elevationM,
      tSummerDay: Number(raw.tempSummer ?? 23),
      tWinterDay: Number(raw.tempWinter ?? -5),
      rainProb: Number(raw.rainProb ?? 0.22)
    });
  }
  return null;
}

function getOrCreateCityClimate(cityInput: string) {
  const city = String(cityInput || "\u041C\u043E\u0441\u043A\u0432\u0430").trim() || "\u041C\u043E\u0441\u043A\u0432\u0430";
  const lower = city.toLowerCase();
  const fbDirect = CLIMATE_DATA[city] || Object.entries(CLIMATE_DATA).find(([k]) => k.toLowerCase() === lower)?.[1] || null;
  const climates = __srvCtx.db?.cityClimates;
  if (climates && typeof climates === "object") {
    const direct = normalizeCityClimate(climates[city], city)
      || (() => {
        for (const [k, v] of Object.entries(climates)) {
          if (k.toLowerCase() === lower) {
            const found = normalizeCityClimate(v, k);
            if (found) return found;
          }
        }
        return null;
      })();
    if (direct) {
      const isPlaceholderMoscow = (Number(direct.lat) === 55.75 && Number(direct.lon) === 37.62) || (Number(direct.lat) === 55 && Number(direct.lon) === 45);
      if (fbDirect && isPlaceholderMoscow && lower !== "\u043C\u043E\u0441\u043A\u0432\u0430" && lower !== "moscow") {
        return fbDirect;
      }
      return direct;
    }
  }
  if (fbDirect) return fbDirect;

  const geoTeam = (__srvCtx.db?.teams || []).find((t: any) => String(t?.city || "").trim().toLowerCase() === lower && t.lat != null);
  const geoStatic = Object.values(ALL_TEAMS_GEO).find((g) => g.city.toLowerCase() === lower);
  const geoStadium = (__srvCtx.db?.stadiums || []).find((s: any) => String(s?.city || "").trim().toLowerCase() === lower && s.lat != null && s.lon != null);
  const geoTrn = (__srvCtx.db?.tournaments || []).find((t: any) => String(t?.city || "").trim().toLowerCase() === lower && t.country);
  let geoWorld: any = null;
  if (!geoTeam && !geoStatic && !geoStadium) {
    try {
      const wLoc = resolveWorldLocation({ city, country: geoTrn?.country || "" });
      if (wLoc && (geoTrn?.country || !wLoc.isCustomPlace || wLoc.country !== "\u0420\u043E\u0441\u0441\u0438\u044F")) {
        geoWorld = wLoc;
      }
    } catch {}
  }
  const lat = Number(geoTeam?.lat ?? geoStatic?.lat ?? geoStadium?.lat ?? geoWorld?.lat ?? 55.75);
  const lon = Number(geoTeam?.lon ?? geoStatic?.lon ?? geoStadium?.lon ?? geoWorld?.lon ?? 37.62);
  const absLat = Math.abs(lat);
  let tSummerDay: number;
  let tWinterDay: number;
  let rainProb = 0.24;
  if (absLat <= 28) {
    tSummerDay = round1(clampNum(38 - absLat * 0.15, 29, 41));
    tWinterDay = round1(clampNum(29 - absLat * 0.25, 19, 28));
    rainProb = (lon >= 30 && lon <= 65 && lat >= 15) ? 0.04 : 0.24;
  } else if (absLat <= 39) {
    tSummerDay = round1(clampNum(34 - (absLat - 28) * 0.35, 26, 36));
    tWinterDay = round1(clampNum(20 - (absLat - 28) * 0.45, 11, 21));
    rainProb = 0.18;
  } else {
    const continentality = clampNum((lon - 30) * 0.14, -1.5, 9);
    const latShift = (55.75 - absLat) * 0.55;
    tSummerDay = round1(clampNum(24.3 + latShift * 0.85, 13, 33));
    tWinterDay = round1(clampNum(-4.0 + latShift * 0.9 - continentality, -22, 12));
  }
  return buildMonthlyClimate({ city, region: geoWorld?.region, lat, lon, tSummerDay, tWinterDay, rainProb });
}

function isValidRichWeather(wd: any) {
  return !!(
    wd &&
    typeof wd.temp === "number" &&
    typeof wd.feelsLike === "number" &&
    typeof wd.wind === "number" &&
    wd.windDir &&
    typeof wd.humidity === "number" &&
    typeof wd.pressure === "number" &&
    wd.precipitation &&
    wd.pitch &&
    wd.icon &&
    wd.condition &&
    wd.condition !== "clear" &&
    wd.condition !== "rain"
  );
}

var geoCoordCache = /* @__PURE__ */ new Map();

var realWeatherCache = /* @__PURE__ */ new Map();

var seasonalRawCache = /* @__PURE__ */ new Map();

var REAL_WEATHER_TTL_MS = 6 * 3600 * 1e3;

function degToCompass(deg: number) {
  const d = ((Number(deg) || 0) % 360 + 360) % 360;
  return WIND_DIRS_8[Math.round(d / 45) % 8];
}

function computeFeelsLike(temp: number, windMs: number, humidity: number) {
  let fl = temp;
  if (temp <= 10 && windMs >= 1.4) {
    const wKmh = windMs * 3.6;
    fl = Math.round(13.12 + 0.6215 * temp - 11.37 * Math.pow(wKmh, 0.16) + 0.3965 * temp * Math.pow(wKmh, 0.16));
  } else if (temp >= 25 && humidity >= 50) {
    fl = Math.round(temp + (humidity - 45) * 0.05);
  }
  return Object.is(fl, -0) ? 0 : fl;
}

function computePitchState(temp: number, precipitation: string) {
  if (temp <= -5) {
    return "\u0433\u0430\u0437\u043E\u043D \u043F\u043E\u0434\u043C\u0451\u0440\u0437\u0448\u0438\u0439, \u043F\u043E\u0434\u043E\u0433\u0440\u0435\u0432 \u043F\u043E\u043B\u044F \u0432\u043A\u043B\u044E\u0447\u0451\u043D \u043D\u0430 \u043F\u043E\u043B\u043D\u0443\u044E \u043C\u043E\u0449\u043D\u043E\u0441\u0442\u044C";
  }
  const isSnowPrecip = /снег/i.test(precipitation);
  if (isSnowPrecip && temp <= 0) {
    return "\u0433\u0430\u0437\u043E\u043D \u0437\u0430\u0441\u043D\u0435\u0436\u0435\u043D, \u0440\u0430\u0437\u043C\u0435\u0442\u043A\u0430 \u043E\u0447\u0438\u0449\u0435\u043D\u0430, \u0432\u043A\u043B\u044E\u0447\u0451\u043D \u044D\u043B\u0435\u043A\u0442\u0440\u043E\u043F\u043E\u0434\u043E\u0433\u0440\u0435\u0432";
  }
  if (precipitation !== "\u0431\u0435\u0437 \u043E\u0441\u0430\u0434\u043A\u043E\u0432") {
    return "\u0433\u0430\u0437\u043E\u043D \u043C\u043E\u043A\u0440\u044B\u0439, \u0431\u044B\u0441\u0442\u0440\u044B\u0439 \u043E\u0442\u0441\u043A\u043E\u043A \u0438 \u0441\u043A\u043E\u043B\u044C\u0436\u0435\u043D\u0438\u0435 \u043C\u044F\u0447\u0430";
  }
  if (temp >= 28) {
    return "\u0433\u0430\u0437\u043E\u043D \u0441\u0443\u0445\u043E\u0439, \u0436\u0430\u0440\u043A\u0430\u044F \u043F\u043E\u0433\u043E\u0434\u0430, \u043F\u0440\u0435\u0434\u0443\u0441\u043C\u043E\u0442\u0440\u0435\u043D\u044B \u043F\u0430\u0443\u0437\u044B \u043D\u0430 \u0432\u043E\u0434\u043E\u043F\u043E\u0439";
  }
  if (temp < 8) {
    return "\u0433\u0430\u0437\u043E\u043D \u043F\u043B\u043E\u0442\u043D\u044B\u0439, \u0442\u0435\u043C\u043F\u0435\u0440\u0430\u0442\u0443\u0440\u0430 \u043A\u043E\u043C\u0444\u043E\u0440\u0442\u043D\u0430 \u0434\u043B\u044F \u0432\u044B\u0441\u043E\u043A\u043E\u0433\u043E \u0442\u0435\u043C\u043F\u0430";
  }
  return "\u0433\u0430\u0437\u043E\u043D \u0432 \u043E\u0442\u043B\u0438\u0447\u043D\u043E\u043C \u0441\u043E\u0441\u0442\u043E\u044F\u043D\u0438\u0438";
}

function mapWmoCode(code: number, temp: number, precipMm = 0, snowCm = 0) {
  if (code === 0) return { condition: "\u044F\u0441\u043D\u043E", icon: "\u2600\uFE0F", precipitation: "\u0431\u0435\u0437 \u043E\u0441\u0430\u0434\u043A\u043E\u0432" };
  if (code === 1) return { condition: "\u043C\u0430\u043B\u043E\u043E\u0431\u043B\u0430\u0447\u043D\u043E, \u0441\u043E\u043B\u043D\u0435\u0447\u043D\u043E", icon: "\u2600\uFE0F", precipitation: "\u0431\u0435\u0437 \u043E\u0441\u0430\u0434\u043A\u043E\u0432" };
  if (code === 2) return { condition: "\u043F\u0435\u0440\u0435\u043C\u0435\u043D\u043D\u0430\u044F \u043E\u0431\u043B\u0430\u0447\u043D\u043E\u0441\u0442\u044C", icon: "\u{1F324}\uFE0F", precipitation: "\u0431\u0435\u0437 \u043E\u0441\u0430\u0434\u043A\u043E\u0432" };
  if (code === 3) return { condition: "\u043E\u0431\u043B\u0430\u0447\u043D\u043E \u0441 \u043F\u0440\u043E\u044F\u0441\u043D\u0435\u043D\u0438\u044F\u043C\u0438", icon: "\u26C5", precipitation: "\u0431\u0435\u0437 \u043E\u0441\u0430\u0434\u043A\u043E\u0432" };
  if (code === 45 || code === 48) return { condition: "\u0442\u0443\u043C\u0430\u043D", icon: "\u{1F32B}\uFE0F", precipitation: "\u0431\u0435\u0437 \u043E\u0441\u0430\u0434\u043A\u043E\u0432" };
  if (code >= 51 && code <= 55) return { condition: "\u0432\u0440\u0435\u043C\u0435\u043D\u0430\u043C\u0438 \u043D\u0435\u0431\u043E\u043B\u044C\u0448\u043E\u0439 \u0434\u043E\u0436\u0434\u044C", icon: "\u{1F326}\uFE0F", precipitation: "\u043C\u0435\u043B\u043A\u0438\u0439 \u0434\u043E\u0436\u0434\u044C" };
  if (code === 56 || code === 57 || code === 66 || code === 67) return { condition: "\u043C\u043E\u043A\u0440\u044B\u0439 \u0441\u043D\u0435\u0433", icon: "\u2744\uFE0F", precipitation: "\u043C\u043E\u043A\u0440\u044B\u0439 \u0441\u043D\u0435\u0433" };
  if (code === 61 || code === 80) return { condition: "\u0432\u0440\u0435\u043C\u0435\u043D\u0430\u043C\u0438 \u043D\u0435\u0431\u043E\u043B\u044C\u0448\u043E\u0439 \u0434\u043E\u0436\u0434\u044C", icon: "\u{1F326}\uFE0F", precipitation: "\u043C\u0435\u043B\u043A\u0438\u0439 \u0434\u043E\u0436\u0434\u044C" };
  if (code === 63 || code === 81) return { condition: "\u0434\u043E\u0436\u0434\u044C", icon: "\u{1F327}\uFE0F", precipitation: "\u0434\u043E\u0436\u0434\u044C" };
  if (code === 65 || code === 82) return { condition: "\u043B\u0438\u0432\u043D\u0435\u0432\u044B\u0439 \u0434\u043E\u0436\u0434\u044C", icon: "\u{1F327}\uFE0F", precipitation: "\u043B\u0438\u0432\u043D\u0435\u0432\u044B\u0439 \u0434\u043E\u0436\u0434\u044C" };
  if (code === 71 || code === 77) return { condition: "\u043D\u0435\u0431\u043E\u043B\u044C\u0448\u043E\u0439 \u0441\u043D\u0435\u0433", icon: "\u{1F328}\uFE0F", precipitation: "\u043D\u0435\u0431\u043E\u043B\u044C\u0448\u043E\u0439 \u0441\u043D\u0435\u0433" };
  if (code === 73 || code === 75 || code === 85 || code === 86) {
    if (temp > 0 && snowCm <= 0.2) return { condition: "\u043C\u043E\u043A\u0440\u044B\u0439 \u0441\u043D\u0435\u0433", icon: "\u2744\uFE0F", precipitation: "\u043C\u043E\u043A\u0440\u044B\u0439 \u0441\u043D\u0435\u0433" };
    return { condition: "\u0441\u043D\u0435\u0433\u043E\u043F\u0430\u0434", icon: "\u2744\uFE0F", precipitation: "\u0441\u043D\u0435\u0433\u043E\u043F\u0430\u0434" };
  }
  if (code >= 95) return { condition: "\u0433\u0440\u043E\u0437\u0430 \u0441 \u0434\u043E\u0436\u0434\u0451\u043C", icon: "\u26C8\uFE0F", precipitation: "\u043B\u0438\u0432\u043D\u0435\u0432\u044B\u0439 \u0434\u043E\u0436\u0434\u044C" };
  if (precipMm > 0.2) {
    if (temp <= 0) return { condition: "\u043D\u0435\u0431\u043E\u043B\u044C\u0448\u043E\u0439 \u0441\u043D\u0435\u0433", icon: "\u{1F328}\uFE0F", precipitation: "\u043D\u0435\u0431\u043E\u043B\u044C\u0448\u043E\u0439 \u0441\u043D\u0435\u0433" };
    return { condition: "\u0434\u043E\u0436\u0434\u044C", icon: "\u{1F327}\uFE0F", precipitation: "\u0434\u043E\u0436\u0434\u044C" };
  }
  return { condition: "\u043E\u0431\u043B\u0430\u0447\u043D\u043E \u0441 \u043F\u0440\u043E\u044F\u0441\u043D\u0435\u043D\u0438\u044F\u043C\u0438", icon: "\u26C5", precipitation: "\u0431\u0435\u0437 \u043E\u0441\u0430\u0434\u043A\u043E\u0432" };
}

async function resolveCityCoords(cityInput: string) {
  const city = String(cityInput || "\u041C\u043E\u0441\u043A\u0432\u0430").trim() || "\u041C\u043E\u0441\u043A\u0432\u0430";
  const lower = city.toLowerCase();
  if (geoCoordCache.has(lower)) return geoCoordCache.get(lower);

  for (const [k, v] of Object.entries(CLIMATE_DATA)) {
    if (k.toLowerCase() === lower && v.lat != null && v.lon != null) {
      const res = { lat: v.lat, lon: v.lon, elevationM: v.elevationM ?? 120 };
      geoCoordCache.set(lower, res);
      return res;
    }
  }
  const teamMatch = (__srvCtx.db?.teams || []).find((t: any) => String(t?.city || "").trim().toLowerCase() === lower && t.lat != null && t.lon != null);
  const climateMatch = Object.entries(__srvCtx.db?.cityClimates || {}).find(([k]) => k.toLowerCase() === lower)?.[1] as any;
  if (teamMatch) {
    const res = {
      lat: Number(teamMatch.lat),
      lon: Number(teamMatch.lon),
      elevationM: Number(climateMatch?.elevationM ?? 120)
    };
    geoCoordCache.set(lower, res);
    return res;
  }
  const isPlaceholderCoords = (c: any) => (Number(c.lat) === 55 && Number(c.lon) === 45)
    || (Number(c.lat) === 55.75 && Number(c.lon) === 37.62 && lower !== "\u043C\u043E\u0441\u043A\u0432\u0430" && lower !== "moscow");
  if (climateMatch && climateMatch.lat != null && climateMatch.lon != null && !isPlaceholderCoords(climateMatch)) {
    const res = { lat: Number(climateMatch.lat), lon: Number(climateMatch.lon), elevationM: Number(climateMatch.elevationM ?? 120) };
    geoCoordCache.set(lower, res);
    return res;
  }
  try {
    const r = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=10&language=ru`, {
      signal: AbortSignal.timeout(2500)
    });
    if (r.ok) {
      const j: any = await r.json();
      const results = Array.isArray(j?.results) ? j.results : [];
      if (results.length) {
        const exact = results.find((x: any) => String(x.name || "").trim().toLowerCase() === lower && x.country_code === "RU")
          || results.find((x: any) => String(x.name || "").trim().toLowerCase() === lower)
          || [...results].sort((a: any, b: any) => (b.population || 0) - (a.population || 0))[0];
        if (exact && exact.latitude != null && exact.longitude != null) {
          const res = { lat: Number(exact.latitude), lon: Number(exact.longitude), elevationM: Number(exact.elevation ?? 120) };
          geoCoordCache.set(lower, res);
          return res;
        }
      }
    }
  } catch {
  }
  const fb = getOrCreateCityClimate(city);
  const res = { lat: Number(fb.lat ?? 55.75), lon: Number(fb.lon ?? 37.62), elevationM: Number(fb.elevationM ?? 120) };
  geoCoordCache.set(lower, res);
  return res;
}

function buildWeatherObject(params: {
  city: string;
  date: string;
  time: string;
  temp: number;
  feelsLike: number;
  condition: string;
  icon: string;
  wind: number;
  windDir: string;
  humidity: number;
  pressure: number;
  precipitation: string;
  source: string;
  sourceLabel: string;
  isStatistical: boolean;
}) {
  const temp = Object.is(params.temp, -0) ? 0 : params.temp;
  const feelsLike = Object.is(params.feelsLike, -0) ? 0 : params.feelsLike;
  const pitch = computePitchState(temp, params.precipitation);
  const tempStr = temp > 0 ? `+${temp}` : `${temp}`;
  const text = `${tempStr}\xB0C, ${params.condition}, \u0432\u0435\u0442\u0435\u0440 ${params.wind} \u043C/\u0441 (${params.windDir}), \u0432\u043B\u0430\u0436\u043D\u043E\u0441\u0442\u044C ${params.humidity}%; ${pitch}`;
  const short = `${params.icon} ${tempStr}\xB0C, ${params.condition}`;
  return {
    city: params.city,
    date: params.date,
    time: params.time,
    temp,
    feelsLike,
    condition: params.condition,
    icon: params.icon,
    wind: params.wind,
    windDir: params.windDir,
    humidity: params.humidity,
    pressure: params.pressure,
    precipitation: params.precipitation,
    pitch,
    text,
    short,
    source: params.source,
    sourceLabel: params.sourceLabel,
    isStatistical: params.isStatistical
  };
}

async function fetchHourlyOpenMeteo(
  endpoint: string,
  lat: number,
  lon: number,
  targetDate: string,
  hh: number,
  mm: number,
  displayCity: string,
  displayDate: string,
  displayTime: string,
  source: string,
  sourceLabel: string
) {
  const url = `${endpoint}?latitude=${lat}&longitude=${lon}&start_date=${targetDate}&end_date=${targetDate}&hourly=temperature_2m,apparent_temperature,relative_humidity_2m,precipitation,rain,snowfall,weather_code,surface_pressure,wind_speed_10m,wind_direction_10m&wind_speed_unit=ms&timezone=auto`;
  const r = await fetch(url, { signal: AbortSignal.timeout(3500) });
  if (!r.ok) return null;
  const j: any = await r.json();
  const h = j?.hourly;
  if (!h || !Array.isArray(h.time) || !h.time.length) return null;
  const idx = clampNum(hh, 0, h.time.length - 1);
  const idx2 = clampNum(idx + (mm >= 15 ? 1 : 0), 0, h.time.length - 1);
  const f = idx === idx2 ? 0 : mm / 60;
  const lerpArr = (arr: any, defVal: number) => {
    const a = Number(arr?.[idx]);
    const b = Number(arr?.[idx2]);
    if (!Number.isFinite(a)) return Number.isFinite(b) ? b : defVal;
    if (!Number.isFinite(b)) return a;
    return a + (b - a) * f;
  };
  const rawTemp = lerpArr(h.temperature_2m, NaN);
  if (!Number.isFinite(rawTemp)) return null;
  const temp = Math.round(rawTemp);
  const rawFeels = lerpArr(h.apparent_temperature, rawTemp);
  const windUnit = j?.hourly_units?.wind_speed_10m;
  let windVal = lerpArr(h.wind_speed_10m, 3);
  if (windUnit === "km/h") windVal /= 3.6;
  const wind = Math.max(0.2, round1(windVal));
  const humidity = Math.round(clampNum(lerpArr(h.relative_humidity_2m, 70), 15, 100));
  const feelsLike = Number.isFinite(rawFeels) ? Math.round(rawFeels) : computeFeelsLike(temp, wind, humidity);
  const windDir = degToCompass(Number(h.wind_direction_10m?.[idx] ?? 225));
  const pressure = Math.round(clampNum(lerpArr(h.surface_pressure, 1013) * 0.750062, 700, 790));
  const wCode = Number(h.weather_code?.[mm >= 30 ? idx2 : idx] ?? 2);
  const precipMm = Number(h.precipitation?.[idx] ?? 0);
  const snowCm = Number(h.snowfall?.[idx] ?? 0);
  const mapped = mapWmoCode(wCode, temp, precipMm, snowCm);
  return buildWeatherObject({
    city: displayCity,
    date: displayDate,
    time: displayTime,
    temp,
    feelsLike,
    condition: mapped.condition,
    icon: mapped.icon,
    wind,
    windDir,
    humidity,
    pressure,
    precipitation: mapped.precipitation,
    source,
    sourceLabel,
    isStatistical: false
  });
}

async function fetchSeasonalOpenMeteo(
  lat: number,
  lon: number,
  elevationM: number,
  city: string,
  cleanDate: string,
  cleanTime: string,
  hh: number,
  mm: number
) {
  const cKey = `${lat.toFixed(2)},${lon.toFixed(2)}`;
  let j: any = null;
  const cached = seasonalRawCache.get(cKey);
  if (cached && Date.now() - cached.ts < REAL_WEATHER_TTL_MS) {
    j = cached.data;
  } else {
    const url = `https://seasonal-api.open-meteo.com/v1/seasonal?latitude=${lat}&longitude=${lon}&hourly=temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m,wind_direction_10m,pressure_msl&wind_speed_unit=ms&forecast_days=215&timezone=auto`;
    const r = await fetch(url, { signal: AbortSignal.timeout(4500) });
    if (!r.ok) return null;
    j = await r.json();
    if (j?.hourly?.time?.length) {
      seasonalRawCache.set(cKey, { ts: Date.now(), data: j });
    }
  }
  const h = j?.hourly;
  if (!h || !Array.isArray(h.time) || !h.time.length) return null;
  const targetHour = hh + mm / 60;
  const dayIndices: { idx: number; hour: number }[] = [];
  for (let i = 0; i < h.time.length; i++) {
    const tStr = String(h.time[i]);
    if (tStr.startsWith(cleanDate)) {
      const hr = parseInt(tStr.slice(11, 13), 10) || 0;
      dayIndices.push({ idx: i, hour: hr });
    }
  }
  if (!dayIndices.length) return null;
  let a = dayIndices[0];
  let b = dayIndices[dayIndices.length - 1];
  for (const item of dayIndices) {
    if (item.hour <= targetHour) a = item;
    if (item.hour >= targetHour) {
      b = item;
      break;
    }
  }
  if (targetHour > b.hour) {
    const nextIdx = b.idx + 1;
    if (nextIdx < h.time.length) {
      b = { idx: nextIdx, hour: 24 };
    }
  }
  const span = b.hour - a.hour;
  const frac = span > 0 ? clampNum((targetHour - a.hour) / span, 0, 1) : 0;
  const lerpS = (arr: any, defVal: number) => {
    const va = Number(arr?.[a.idx]);
    const vb = Number(arr?.[b.idx]);
    if (!Number.isFinite(va)) return Number.isFinite(vb) ? vb : defVal;
    if (!Number.isFinite(vb)) return va;
    return va + (vb - va) * frac;
  };
  const rawTemp = lerpS(h.temperature_2m, NaN);
  if (!Number.isFinite(rawTemp)) return null;
  const temp = Math.round(rawTemp);
  const humidity = Math.round(clampNum(lerpS(h.relative_humidity_2m, 75), 20, 99));
  let windVal = lerpS(h.wind_speed_10m, 3);
  if (j?.hourly_units?.wind_speed_10m === "km/h") windVal /= 3.6;
  const wind = Math.max(0.3, round1(windVal));
  const windDir = degToCompass(Number(h.wind_direction_10m?.[frac >= 0.5 ? b.idx : a.idx] ?? 225));
  const msl = lerpS(h.pressure_msl, 1015);
  const surfaceHpa = msl * Math.pow(1 - 2.25577e-5 * clampNum(elevationM, 0, 3000), 5.25588);
  const pressure = Math.round(clampNum(surfaceHpa * 0.750062, 700, 790));
  const precip6h = Math.max(0, Number(h.precipitation?.[frac >= 0.5 ? b.idx : a.idx] ?? 0));

  let condition = "\u043F\u0435\u0440\u0435\u043C\u0435\u043D\u043D\u0430\u044F \u043E\u0431\u043B\u0430\u0447\u043D\u043E\u0441\u0442\u044C";
  let icon = "\u{1F324}\uFE0F";
  let precipitation = "\u0431\u0435\u0437 \u043E\u0441\u0430\u0434\u043A\u043E\u0432";
  if (precip6h >= 0.15) {
    if (temp <= 0) {
      if (precip6h < 1.2) {
        condition = "\u043D\u0435\u0431\u043E\u043B\u044C\u0448\u043E\u0439 \u0441\u043D\u0435\u0433";
        icon = "\u{1F328}\uFE0F";
        precipitation = "\u043D\u0435\u0431\u043E\u043B\u044C\u0448\u043E\u0439 \u0441\u043D\u0435\u0433";
      } else {
        condition = "\u0441\u043D\u0435\u0433\u043E\u043F\u0430\u0434";
        icon = "\u2744\uFE0F";
        precipitation = "\u0441\u043D\u0435\u0433\u043E\u043F\u0430\u0434";
      }
    } else if (temp <= 2) {
      condition = "\u043C\u043E\u043A\u0440\u044B\u0439 \u0441\u043D\u0435\u0433";
      icon = "\u2744\uFE0F";
      precipitation = "\u043C\u043E\u043A\u0440\u044B\u0439 \u0441\u043D\u0435\u0433";
    } else if (precip6h < 1.2) {
      condition = "\u0432\u0440\u0435\u043C\u0435\u043D\u0430\u043C\u0438 \u043D\u0435\u0431\u043E\u043B\u044C\u0448\u043E\u0439 \u0434\u043E\u0436\u0434\u044C";
      icon = "\u{1F326}\uFE0F";
      precipitation = "\u043C\u0435\u043B\u043A\u0438\u0439 \u0434\u043E\u0436\u0434\u044C";
    } else if (precip6h < 4.5) {
      condition = "\u0434\u043E\u0436\u0434\u044C";
      icon = "\u{1F327}\uFE0F";
      precipitation = "\u0434\u043E\u0436\u0434\u044C";
    } else {
      condition = "\u043B\u0438\u0432\u043D\u0435\u0432\u044B\u0439 \u0434\u043E\u0436\u0434\u044C";
      icon = "\u{1F327}\uFE0F";
      precipitation = "\u043B\u0438\u0432\u043D\u0435\u0432\u044B\u0439 \u0434\u043E\u0436\u0434\u044C";
    }
  } else if (humidity < 68) {
    condition = "\u043C\u0430\u043B\u043E\u043E\u0431\u043B\u0430\u0447\u043D\u043E, \u0441\u043E\u043B\u043D\u0435\u0447\u043D\u043E";
    icon = "\u2600\uFE0F";
  } else if (humidity >= 84) {
    condition = "\u043E\u0431\u043B\u0430\u0447\u043D\u043E \u0441 \u043F\u0440\u043E\u044F\u0441\u043D\u0435\u043D\u0438\u044F\u043C\u0438";
    icon = "\u26C5";
  }
  const feelsLike = computeFeelsLike(temp, wind, humidity);
  return buildWeatherObject({
    city,
    date: cleanDate,
    time: cleanTime,
    temp,
    feelsLike,
    condition,
    icon,
    wind,
    windDir,
    humidity,
    pressure,
    precipitation,
    source: "seasonal",
    sourceLabel: "\u0414\u043E\u043B\u0433\u043E\u0441\u0440\u043E\u0447\u043D\u044B\u0439 \u0441\u0435\u0437\u043E\u043D\u043D\u044B\u0439 \u043F\u0440\u043E\u0433\u043D\u043E\u0437 Open-Meteo (ECMWF, \u0434\u043E 7 \u043C\u0435\u0441.)",
    isStatistical: false
  });
}

async function fetchRealMatchWeather(cityName: string, dateStr?: string, timeStr?: string) {
  const city = String(cityName || "\u041C\u043E\u0441\u043A\u0432\u0430").trim() || "\u041C\u043E\u0441\u043A\u0432\u0430";
  const now = new Date();
  const todayStr = now.toISOString().slice(0, 10);
  const cleanDate = /^\d{4}-\d{2}-\d{2}$/.test(String(dateStr || "")) ? String(dateStr) : todayStr;
  const cleanTime = /^\d{1,2}:\d{2}$/.test(String(timeStr || "")) ? String(timeStr).padStart(5, "0") : "17:00";
  const cacheKey = `${city.toLowerCase()}|${cleanDate}|${cleanTime}`;
  const cached = realWeatherCache.get(cacheKey);
  if (cached && Date.now() - cached.ts < REAL_WEATHER_TTL_MS) {
    return cached.data;
  }

  const timeParts = cleanTime.split(":").map((n) => parseInt(n, 10));
  const hh = clampNum(Number.isFinite(timeParts[0]) ? timeParts[0] : 17, 0, 23);
  const mm = clampNum(Number.isFinite(timeParts[1]) ? timeParts[1] : 0, 0, 59);
  const targetMs = Date.parse(cleanDate + "T00:00:00Z");
  const todayMs = Date.parse(todayStr + "T00:00:00Z");
  const diffDays = Math.round((targetMs - todayMs) / 864e5);

  try {
    const coords = await resolveCityCoords(city);
    let result: any = null;
    if (diffDays >= -7 && diffDays <= 15) {
      const label = diffDays >= 0
        ? "\u0420\u0435\u0430\u043B\u044C\u043D\u044B\u0439 \u043F\u0440\u043E\u0433\u043D\u043E\u0437 Open-Meteo (\u0434\u043E 16 \u0434\u043D\u0435\u0439)"
        : "\u0424\u0430\u043A\u0442\u0438\u0447\u0435\u0441\u043A\u0430\u044F \u043F\u043E\u0433\u043E\u0434\u0430 Open-Meteo";
      result = await fetchHourlyOpenMeteo(
        "https://api.open-meteo.com/v1/forecast",
        coords.lat,
        coords.lon,
        cleanDate,
        hh,
        mm,
        city,
        cleanDate,
        cleanTime,
        diffDays >= 0 ? "forecast" : "observed",
        label
      );
    } else if (diffDays < -7 && diffDays >= -30000) {
      result = await fetchHourlyOpenMeteo(
        "https://archive-api.open-meteo.com/v1/archive",
        coords.lat,
        coords.lon,
        cleanDate,
        hh,
        mm,
        city,
        cleanDate,
        cleanTime,
        "archive",
        "\u0420\u0435\u0430\u043B\u044C\u043D\u044B\u0439 \u0430\u0440\u0445\u0438\u0432 \u043F\u043E\u0433\u043E\u0434\u044B Open-Meteo"
      );
    } else if (diffDays >= 16 && diffDays <= 210) {
      result = await fetchSeasonalOpenMeteo(coords.lat, coords.lon, coords.elevationM, city, cleanDate, cleanTime, hh, mm);
    }

    if (!result && diffDays > 15) {
      const [yStr, mStr, dStr] = cleanDate.split("-");
      let y = parseInt(yStr, 10) || now.getUTCFullYear();
      const safeD = mStr === "02" && dStr === "29" ? "28" : dStr;
      let analogDate = `${y}-${mStr}-${safeD}`;
      while (Date.parse(analogDate + "T00:00:00Z") > todayMs - 7 * 864e5) {
        y -= 1;
        analogDate = `${y}-${mStr}-${safeD}`;
      }
      result = await fetchHourlyOpenMeteo(
        "https://archive-api.open-meteo.com/v1/archive",
        coords.lat,
        coords.lon,
        analogDate,
        hh,
        mm,
        city,
        cleanDate,
        cleanTime,
        "archive_analog",
        `\u0420\u0435\u0430\u043B\u044C\u043D\u044B\u0435 \u0434\u0430\u043D\u043D\u044B\u0435 \u0437\u0430 \u0430\u043D\u0430\u043B\u043E\u0433\u0438\u0447\u043D\u0443\u044E \u0434\u0430\u0442\u0443 (${analogDate}, Open-Meteo)`
      );
    }

    if (result) {
      realWeatherCache.set(cacheKey, { ts: Date.now(), data: result });
      return result;
    }
  } catch (err: any) {
    throw new Error(`Сервис реальной погоды Open-Meteo временно недоступен: ${err?.message || "сетевая ошибка"}`);
  }
  throw new Error("Сервис реальной погоды Open-Meteo не вернул прогноз для выбранного города и даты.");
}

var RUSSIAN_FIRST_NAMES = ["\u0418\u0432\u0430\u043D", "\u0410\u043B\u0435\u043A\u0441\u0435\u0439", "\u0414\u043C\u0438\u0442\u0440\u0438\u0439", "\u041C\u0430\u043A\u0441\u0438\u043C", "\u0421\u0435\u0440\u0433\u0435\u0439", "\u0410\u0440\u0442\u0435\u043C", "\u041C\u0438\u0445\u0430\u0438\u043B", "\u0414\u0430\u043D\u0438\u0438\u043B", "\u041A\u0438\u0440\u0438\u043B\u043B", "\u041D\u0438\u043A\u0438\u0442\u0430", "\u0410\u043D\u0434\u0440\u0435\u0439", "\u0418\u043B\u044C\u044F"];

var RUSSIAN_LAST_NAMES = ["\u0421\u043C\u0438\u0440\u043D\u043E\u0432", "\u0418\u0432\u0430\u043D\u043E\u0432", "\u041A\u0443\u0437\u043D\u0435\u0446\u043E\u0432", "\u041F\u043E\u043F\u043E\u0432", "\u0421\u043E\u043A\u043E\u043B\u043E\u0432", "\u041B\u0435\u0431\u0435\u0434\u0435\u0432", "\u041A\u043E\u0437\u043B\u043E\u0432", "\u041D\u043E\u0432\u0438\u043A\u043E\u0432", "\u041C\u043E\u0440\u043E\u0437\u043E\u0432", "\u041F\u0435\u0442\u0440\u043E\u0432", "\u0412\u043E\u043B\u043A\u043E\u0432"];

var CLUB_FAMILY_GROUPS = [
  ["Динамо Москва", "Динамо-2", "Динамо-2 Москва", "Динамо М", "Динамо-М", "Динамо-мол."],
  ["Динамо Махачкала", "Динамо-2 Мх", "Динамо Мх-2", "Динамо-2 Махачкала", "Динамо Махачкала-2"],
  ["Арсенал Тула", "Арсенал-2", "Арсенал-2 Тула"],
  ["Родина", "Родина-2", "Родина-3", "Родина-М", "Родина-м", "Родина-д", "Родина-мол."],
  ["Балтика", "Балтика-2", "Балтика-БФУ", "Балтика-М"],
  ["Чайка", "Чайка-М", "Чайка-2"],
  ["Чертаново", "Чертаново-мол.", "Чертаново-М", "Чертаново-2"],
  ["Зенит", "Зенит-2", "Зенит-М", "Зенит-м", "Зенит-д"],
  ["Спартак", "Спартак-2", "Спартак-М", "Спартак-м", "Спартак-мол."],
  ["Рубин", "Рубин-2", "Рубин-М", "Рубин-м"],
  ["Краснодар", "Краснодар-2", "Краснодар-3", "Краснодар-М", "Краснодар-м"],
  ["Локомотив", "Локомотив-2", "Локомотив-М", "Локомотив-м", "Казанка"],
  ["ЦСКА", "ЦСКА-2", "ЦСКА-М", "ЦСКА-м"]
];

var RESERVE_SUFFIX_RE = /(?:\s*[-–]\s*(?:2|3|4|м|д|мол\.?|u19|u21|дубль|молод[её]жка)|\s+(?:2|3|4|м|д|мол\.?|u19|u21|\(дубль\)|\(мол\.?\)|дубль))$/i;

function isReserveOrYouthName(name) {
  if (!name) return false;
  const trimmed = String(name).trim();
  if (RESERVE_SUFFIX_RE.test(trimmed)) return true;
  if (/бфу|казанка|мх$/i.test(trimmed) && /2|бфу|казанка/i.test(trimmed)) return true;
  return false;
}

function familyNamesOf(name) {
  if (!name) return [];
  const raw = String(name).trim();
  const low = raw.toLowerCase();
  const out = [];
  const seen = /* @__PURE__ */ new Set();
  const add = (s) => {
    const k = s.trim().toLowerCase();
    if (k && !seen.has(k)) {
      seen.add(k);
      out.push(s.trim());
    }
  };
  let matchedGroup = CLUB_FAMILY_GROUPS.find((g) => g.some((item) => item.toLowerCase() === low));
  const stripped = raw.replace(RESERVE_SUFFIX_RE, "").trim();
  if (!matchedGroup && stripped && stripped.toLowerCase() !== low) {
    matchedGroup = CLUB_FAMILY_GROUPS.find((g) => g.some((item) => item.toLowerCase() === stripped.toLowerCase()));
  }
  if (matchedGroup) {
    for (const item of matchedGroup) add(item);
    const root = matchedGroup[0];
    for (const v of [root, `${root}-2`, `${root} 2`, `${root}-3`, `${root} 3`, `${root}-\u043C`, `${root}-\u041C`, `${root} \u041C`, `${root}-\u0434`, `${root}-\u043C\u043E\u043B.`, `${root}-\u043C\u043E\u043B`, `${root}-U19`, `${root} U19`, `${root}-U21`, `${root} U21`]) {
      add(v);
    }
    return out;
  }
  const base = stripped || raw;
  for (const v of [
    base,
    `${base}-2`,
    `${base} 2`,
    `${base}-3`,
    `${base} 3`,
    `${base}-\u043C`,
    `${base}-\u041C`,
    `${base} \u041C`,
    `${base}-\u0434`,
    `${base}-\u043C\u043E\u043B.`,
    `${base}-\u043C\u043E\u043B`,
    `${base}-U19`,
    `${base} U19`,
    `${base}-U21`,
    `${base} U21`,
    `${base}-\u0434\u0443\u0431\u043B\u044C`,
    `${base} (\u0434\u0443\u0431\u043B\u044C)`
  ]) {
    add(v);
  }
  return out;
}

var FOREIGN_CLUBS = [
  // Уровень 1 (Топ и предтоп Европы / саудовские гранды / Южная Америка)
  { id: "monaco", name: "Монако", country: "Франция", flag: "🇫🇷", league: "Лига 1", reputation: 84, tier: "top" },
  { id: "atalanta", name: "Аталанта", country: "Италия", flag: "🇮🇹", league: "Серия А", reputation: 84, tier: "top" },
  { id: "porto", name: "Порту", country: "Португалия", flag: "🇵🇹", league: "Примейра-лига", reputation: 84, tier: "top" },
  { id: "marseille", name: "Марсель", country: "Франция", flag: "🇫🇷", league: "Лига 1", reputation: 83, tier: "top" },
  { id: "sociedad", name: "Реал Сосьедад", country: "Испания", flag: "🇪🇸", league: "Ла Лига", reputation: 83, tier: "top" },
  { id: "alhilal", name: "Аль-Хиляль", country: "Саудовская Аравия", flag: "🇸🇦", league: "Про-лига", reputation: 83, tier: "top" },
  { id: "galatasaray", name: "Галатасарай", country: "Турция", flag: "🇹🇷", league: "Суперлига", reputation: 82, tier: "top" },
  { id: "alnasr", name: "Аль-Наср", country: "Саудовская Аравия", flag: "🇸🇦", league: "Про-лига", reputation: 82, tier: "top" },
  { id: "lyon", name: "Лион", country: "Франция", flag: "🇫🇷", league: "Лига 1", reputation: 81, tier: "top" },
  { id: "fenerbahce", name: "Фенербахче", country: "Турция", flag: "🇹🇷", league: "Суперлига", reputation: 81, tier: "top" },
  { id: "feyenoord", name: "Фейеноорд", country: "Нидерланды", flag: "🇳🇱", league: "Эредивизи", reputation: 81, tier: "top" },
  { id: "flamengo", name: "Фламенго", country: "Бразилия", flag: "🇧🇷", league: "Серия А", reputation: 81, tier: "top" },

  // Уровень 2 (Крепкие середняки топ-лиг и гранды Турции/Греции/Бельгии/Нидерландов/Португалии/Чехии/ОАЭ)
  { id: "sevilla", name: "Севилья", country: "Испания", flag: "🇪🇸", league: "Ла Лига", reputation: 80, tier: "mid" },
  { id: "fiorentina", name: "Фиорентина", country: "Италия", flag: "🇮🇹", league: "Серия А", reputation: 80, tier: "mid" },
  { id: "az_alkmaar", name: "АЗ Алкмаар", country: "Нидерланды", flag: "🇳🇱", league: "Эредивизи", reputation: 80, tier: "mid" },
  { id: "olympiacos", name: "Олимпиакос", country: "Греция", flag: "🇬🇷", league: "Суперлига", reputation: 79, tier: "mid" },
  { id: "braga", name: "Брага", country: "Португалия", flag: "🇵🇹", league: "Примейра-лига", reputation: 79, tier: "mid" },
  { id: "brugge", name: "Брюгге", country: "Бельгия", flag: "🇧🇪", league: "Про-лига", reputation: 79, tier: "mid" },
  { id: "anderlecht", name: "Андерлехт", country: "Бельгия", flag: "🇧🇪", league: "Про-лига", reputation: 78, tier: "mid" },
  { id: "besiktas", name: "Бешикташ", country: "Турция", flag: "🇹🇷", league: "Суперлига", reputation: 78, tier: "mid" },
  { id: "girona", name: "Жирона", country: "Испания", flag: "🇪🇸", league: "Ла Лига", reputation: 78, tier: "mid" },
  { id: "wolfsburg", name: "Вольфсбург", country: "Германия", flag: "🇩🇪", league: "Бундеслига", reputation: 78, tier: "mid" },
  { id: "slavia_prague", name: "Славия Прага", country: "Чехия", flag: "🇨🇿", league: "Шанс-лига", reputation: 78, tier: "mid" },
  { id: "paok", name: "ПАОК", country: "Греция", flag: "🇬🇷", league: "Суперлига", reputation: 77, tier: "mid" },
  { id: "twente", name: "Твенте", country: "Нидерланды", flag: "🇳🇱", league: "Эредивизи", reputation: 77, tier: "mid" },
  { id: "young_boys", name: "Янг Бойз", country: "Швейцария", flag: "🇨🇭", league: "Суперлига", reputation: 77, tier: "mid" },
  { id: "al_ain", name: "Аль-Айн", country: "ОАЭ", flag: "🇦🇪", league: "Про-лига", reputation: 77, tier: "mid" },

  // Уровень 3 (Середняки и балканские/восточноевропейские/турецкие/азиатские/МЛС клубы)
  { id: "trabzonspor", name: "Трабзонспор", country: "Турция", flag: "🇹🇷", league: "Суперлига", reputation: 76, tier: "lower" },
  { id: "crvena_zvezda", name: "Црвена Звезда", country: "Сербия", flag: "🇷🇸", league: "Суперлига", reputation: 76, tier: "lower" },
  { id: "aek_athens", name: "АЕК Афины", country: "Греция", flag: "🇬🇷", league: "Суперлига", reputation: 76, tier: "lower" },
  { id: "torino", name: "Торино", country: "Италия", flag: "🇮🇹", league: "Серия А", reputation: 76, tier: "lower" },
  { id: "dinamo_zagreb", name: "Динамо Загреб", country: "Хорватия", flag: "🇭🇷", league: "ХНЛ", reputation: 76, tier: "lower" },
  { id: "sturm_graz", name: "Штурм Грац", country: "Австрия", flag: "🇦🇹", league: "Бундеслига", reputation: 76, tier: "lower" },
  { id: "basaksehir", name: "Истанбул Башакшехир", country: "Турция", flag: "🇹🇷", league: "Суперлига", reputation: 75, tier: "lower" },
  { id: "ferencvaros", name: "Ференцварош", country: "Венгрия", flag: "🇭🇺", league: "НБ I", reputation: 75, tier: "lower" },
  { id: "qarabag", name: "Карабах", country: "Азербайджан", flag: "🇦🇿", league: "Премьер-лига", reputation: 75, tier: "lower" },
  { id: "viktoria_plzen", name: "Виктория Пльзень", country: "Чехия", flag: "🇨🇿", league: "Шанс-лига", reputation: 75, tier: "lower" },
  { id: "gent", name: "Гент", country: "Бельгия", flag: "🇧🇪", league: "Про-лига", reputation: 75, tier: "lower" },
  { id: "partizan", name: "Партизан", country: "Сербия", flag: "🇷🇸", league: "Суперлига", reputation: 74, tier: "lower" },
  { id: "alaves", name: "Алавес", country: "Испания", flag: "🇪🇸", league: "Ла Лига", reputation: 74, tier: "lower" },
  { id: "augsburg", name: "Аугсбург", country: "Германия", flag: "🇩🇪", league: "Бундеслига", reputation: 74, tier: "lower" },
  { id: "ludogorets", name: "Лудогорец", country: "Болгария", flag: "🇧🇬", league: "Первая лига", reputation: 74, tier: "lower" },
  { id: "shanghai_shenhua", name: "Шанхай Шэньхуа", country: "Китай", flag: "🇨🇳", league: "Суперлига", reputation: 74, tier: "lower" },
  { id: "legia_warsaw", name: "Легия Варшава", country: "Польша", flag: "🇵🇱", league: "Экстракласса", reputation: 74, tier: "lower" },
  { id: "basel", name: "Базель", country: "Швейцария", flag: "🇨🇭", league: "Суперлига", reputation: 74, tier: "lower" },
  { id: "cincinnati", name: "Цинциннати", country: "США", flag: "🇺🇸", league: "МЛС", reputation: 74, tier: "lower" },
  { id: "lehavre", name: "Гавр", country: "Франция", flag: "🇫🇷", league: "Лига 1", reputation: 73, tier: "lower" },
  { id: "slovan", name: "Слован Братислава", country: "Словакия", flag: "🇸🇰", league: "Найк-лига", reputation: 73, tier: "lower" },
  { id: "samsunspor", name: "Самсунспор", country: "Турция", flag: "🇹🇷", league: "Суперлига", reputation: 73, tier: "lower" },
  { id: "maccabi_ta", name: "Маккаби Тель-Авив", country: "Израиль", flag: "🇮🇱", league: "Премьер-лига", reputation: 73, tier: "lower" },
  { id: "hajduk", name: "Хайдук Сплит", country: "Хорватия", flag: "🇭🇷", league: "ХНЛ", reputation: 73, tier: "lower" },
  { id: "kasimpasa", name: "Касымпаша", country: "Турция", flag: "🇹🇷", league: "Суперлига", reputation: 73, tier: "lower" },

  // Уровень 4 (Скромные зарубежные и ближние лиги — активный спрос на игроков скамейки, ротации и аренды)
  { id: "aris_limassol", name: "Арис Лимасол", country: "Кипр", flag: "🇨🇾", league: "Дивизион А", reputation: 72, tier: "modest" },
  { id: "lech_poznan", name: "Лех Познань", country: "Польша", flag: "🇵🇱", league: "Экстракласса", reputation: 72, tier: "modest" },
  { id: "lask", name: "ЛАСК", country: "Австрия", flag: "🇦🇹", league: "Бундеслига", reputation: 72, tier: "modest" },
  { id: "astana", name: "Астана", country: "Казахстан", flag: "🇰🇿", league: "КПЛ", reputation: 71, tier: "modest" },
  { id: "vojvodina", name: "Войводина", country: "Сербия", flag: "🇷🇸", league: "Суперлига", reputation: 71, tier: "modest" },
  { id: "al_wasl", name: "Аль-Васль", country: "ОАЭ", flag: "🇦🇪", league: "Про-лига", reputation: 71, tier: "modest" },
  { id: "kairat", name: "Кайрат", country: "Казахстан", flag: "🇰🇿", league: "КПЛ", reputation: 70, tier: "modest" },
  { id: "ordabasy", name: "Ордабасы", country: "Казахстан", flag: "🇰🇿", league: "КПЛ", reputation: 69, tier: "modest" },
  { id: "neftchi_baku", name: "Нефтчи Баку", country: "Азербайджан", flag: "🇦🇿", league: "Премьер-лига", reputation: 69, tier: "modest" },
  { id: "dinamo_minsk", name: "Динамо Минск", country: "Беларусь", flag: "🇧🇾", league: "Высшая лига", reputation: 68, tier: "modest" },
  { id: "dinamo_batumi", name: "Динамо Батуми", country: "Грузия", flag: "🇬🇪", league: "Эровнули-лига", reputation: 68, tier: "modest" },
  { id: "pyunik", name: "Пюник", country: "Армения", flag: "🇦🇲", league: "Премьер-лига", reputation: 67, tier: "modest" },

  // Уровень 5 / слабые лиги (основной пул для редких офферов в ФНЛ — скромные клубы СНГ/Балкан/Центр. Азии)
  { id: "aktobe", name: "Актобе", country: "Казахстан", flag: "🇰🇿", league: "КПЛ", reputation: 68, tier: "modest" },
  { id: "spartak_subotica", name: "Спартак Суботица", country: "Сербия", flag: "🇷🇸", league: "Суперлига", reputation: 68, tier: "modest" },
  { id: "torpedo_zhodino", name: "Торпедо-БелАЗ", country: "Беларусь", flag: "🇧🇾", league: "Высшая лига", reputation: 67, tier: "modest" },
  { id: "tobol", name: "Тобол", country: "Казахстан", flag: "🇰🇿", league: "КПЛ", reputation: 67, tier: "modest" },
  { id: "zire", name: "Зиря", country: "Азербайджан", flag: "🇦🇿", league: "Премьер-лига", reputation: 67, tier: "modest" },
  { id: "ararat_armenia", name: "Арарат-Армения", country: "Армения", flag: "🇦🇲", league: "Премьер-лига", reputation: 66, tier: "modest" },
  { id: "neman_grodno", name: "Неман Гродно", country: "Беларусь", flag: "🇧🇾", league: "Высшая лига", reputation: 66, tier: "modest" },
  { id: "petrocub", name: "Петрокуб", country: "Молдова", flag: "🇲🇩", league: "Суперлига", reputation: 66, tier: "modest" },
  { id: "bunyodkor", name: "Бунёдкор", country: "Узбекистан", flag: "🇺🇿", league: "Суперлига", reputation: 66, tier: "modest" },
  { id: "torpedo_kutaisi", name: "Торпедо Кутаиси", country: "Грузия", flag: "🇬🇪", league: "Эровнули-лига", reputation: 65, tier: "modest" },
  { id: "slavia_mozyr", name: "Славия Мозырь", country: "Беларусь", flag: "🇧🇾", league: "Высшая лига", reputation: 64, tier: "modest" },
  { id: "zhenis", name: "Женис", country: "Казахстан", flag: "🇰🇿", league: "КПЛ", reputation: 64, tier: "modest" },
  { id: "alashkert", name: "Алашкерт", country: "Армения", flag: "🇦🇲", league: "Премьер-лига", reputation: 64, tier: "modest" },
  { id: "sumqayit", name: "Сумгайыт", country: "Азербайджан", flag: "🇦🇿", league: "Премьер-лига", reputation: 64, tier: "modest" },
  { id: "dordoi", name: "Дордой", country: "Кыргызстан", flag: "🇰🇬", league: "Премьер-лига", reputation: 63, tier: "modest" },

  // Уровень 6 (Слабые команды и очень слабые лиги — целевой пул редких запросов в ФНЛ)
  { id: "navbahor", name: "Навбахор", country: "Узбекистан", flag: "🇺🇿", league: "Суперлига", reputation: 65, tier: "modest" },
  { id: "istiklol_dushanbe", name: "Истиклол Душанбе", country: "Таджикистан", flag: "🇹🇯", league: "Высшая лига", reputation: 64, tier: "modest" },
  { id: "kyzylzhar", name: "Кызылжар", country: "Казахстан", flag: "🇰🇿", league: "КПЛ", reputation: 63, tier: "modest" },
  { id: "milsami", name: "Милсами", country: "Молдова", flag: "🇲🇩", league: "Суперлига", reputation: 63, tier: "modest" },
  { id: "vitebsk", name: "Витебск", country: "Беларусь", flag: "🇧🇾", league: "Высшая лига", reputation: 62, tier: "modest" },
  { id: "sogdiana", name: "Согдиана", country: "Узбекистан", flag: "🇺🇿", league: "Суперлига", reputation: 62, tier: "modest" },
  { id: "zimbru", name: "Зимбру", country: "Молдова", flag: "🇲🇩", league: "Суперлига", reputation: 62, tier: "modest" },
  { id: "sutjeska", name: "Сутьеска", country: "Черногория", flag: "🇲🇪", league: "Первая лига", reputation: 62, tier: "modest" },
  { id: "jedinstvo_ub", name: "Единство Уб", country: "Сербия", flag: "🇷🇸", league: "Суперлига", reputation: 62, tier: "modest" },
  { id: "zhetysu", name: "Жетысу", country: "Казахстан", flag: "🇰🇿", league: "КПЛ", reputation: 61, tier: "modest" },
  { id: "shirak", name: "Ширак", country: "Армения", flag: "🇦🇲", league: "Премьер-лига", reputation: 61, tier: "modest" },
  { id: "samgurali", name: "Самгурали", country: "Грузия", flag: "🇬🇪", league: "Эровнули-лига", reputation: 61, tier: "modest" },
  { id: "sabail", name: "Сабаил", country: "Азербайджан", flag: "🇦🇿", league: "Премьер-лига", reputation: 61, tier: "modest" },
  { id: "fk_auda", name: "Ауда", country: "Латвия", flag: "🇱🇻", league: "Высшая лига", reputation: 61, tier: "modest" },
  { id: "hebar", name: "Хебыр", country: "Болгария", flag: "🇧🇬", league: "Первая лига", reputation: 61, tier: "modest" },
  { id: "abdysh_ata", name: "Абдыш-Ата", country: "Кыргызстан", flag: "🇰🇬", league: "Премьер-лига", reputation: 61, tier: "modest" },
  { id: "kaisar", name: "Кайсар", country: "Казахстан", flag: "🇰🇿", league: "КПЛ", reputation: 60, tier: "modest" },
  { id: "telavi", name: "Телави", country: "Грузия", flag: "🇬🇪", league: "Эровнули-лига", reputation: 60, tier: "modest" },
  { id: "kapaz", name: "Кяпаз", country: "Азербайджан", flag: "🇦🇿", league: "Премьер-лига", reputation: 60, tier: "modest" },
  { id: "khujand", name: "Худжанд", country: "Таджикистан", flag: "🇹🇯", league: "Высшая лига", reputation: 60, tier: "modest" },
  { id: "tikvesh", name: "Тиквеш", country: "Северная Македония", flag: "🇲🇰", league: "Первая лига", reputation: 60, tier: "modest" },
  { id: "naftan", name: "Нафтан Новополоцк", country: "Беларусь", flag: "🇧🇾", league: "Высшая лига", reputation: 59, tier: "modest" },
  { id: "ravshan_kulob", name: "Равшан Куляб", country: "Таджикистан", flag: "🇹🇯", league: "Высшая лига", reputation: 59, tier: "modest" },
  { id: "metallurg_bekabad", name: "Металлург Бекабад", country: "Узбекистан", flag: "🇺🇿", league: "Суперлига", reputation: 59, tier: "modest" },
  { id: "smorgon", name: "Сморгонь", country: "Беларусь", flag: "🇧🇾", league: "Высшая лига", reputation: 58, tier: "modest" },
  { id: "west_armenia", name: "Вест Армения", country: "Армения", flag: "🇦🇲", league: "Премьер-лига", reputation: 58, tier: "modest" },
  { id: "alga_bishkek", name: "Алга Бишкек", country: "Кыргызстан", flag: "🇰🇬", league: "Премьер-лига", reputation: 58, tier: "modest" },
  { id: "trans_narva", name: "Нарва Транс", country: "Эстония", flag: "🇪🇪", league: "Премиум-лига", reputation: 58, tier: "modest" }
];

var MAX_FOREIGN_OFFERS_PER_BUYER_SEASON = 1;

var MAX_FOREIGN_PENDING_PER_BUYER = 1;

var MAX_FOREIGN_PENDING_LEAGUE_WIDE = 3;

var MAX_FOREIGN_AUTO_OFFERS_PER_SEASON = 10;

var MAX_FOREIGN_OFFERS_PER_RU_CLUB_SEASON = 2;

var FOREIGN_LEAGUE_MATCH_GAP = 12;

var FOREIGN_RU_CLUB_MATCH_GAP = 8;

var MAX_WATCHERS_PER_PLAYER = 2;

var MAX_FOREIGN_FNL_PENDING_LEAGUE_WIDE = 1;

var MAX_FOREIGN_FNL_AUTO_OFFERS_PER_SEASON = 3;

var MAX_FOREIGN_OFFERS_PER_FNL_CLUB_SEASON = 1;

var FOREIGN_FNL_LEAGUE_MATCH_GAP = 26;

var FOREIGN_FNL_CLUB_MATCH_GAP = 16;

var MAX_WATCHERS_PER_FNL_PLAYER = 1;

var FNL_MAX_BUYER_REPUTATION = 67;

function getForeignPlayerMvMln(p: any): number {
  const raw = p?.marketValue;
  if (typeof __srvCtx.parseFeeAmount === "function") {
    const parsed = Number(__srvCtx.parseFeeAmount(raw) || 0);
    if (Number.isFinite(parsed) && parsed > 0) return parsed;
  }
  const num = Number(raw || 0);
  if (!Number.isFinite(num) || num <= 0) return 0;
  return num >= 1000 ? num / 1e6 : num;
}

function getSeasonMatchCounts(db2: any, targetSeason: string, clubId?: string) {
  const allFx = Array.isArray(db2?.fixtures) ? db2.fixtures : [];
  let leagueDone = 0;
  let fnlDone = 0;
  let clubDone = 0;
  for (const f of allFx) {
    if (!f || f.status !== "done" || f.comp === "friendly" || f.comp === "friendly_match") continue;
    if (f.season && f.season !== targetSeason) continue;
    leagueDone++;
    if (String(f.comp || "").toLowerCase() === "fnl") fnlDone++;
    if (clubId && (f.home === clubId || f.away === clubId)) clubDone++;
  }
  return { leagueDone, fnlDone, clubDone };
}

function pushForeignScoutDecision(db2: any, entry: any) {
  if (!Array.isArray(db2.foreignScoutDecisions)) db2.foreignScoutDecisions = [];
  db2.foreignScoutDecisions.unshift(entry);
  if (db2.foreignScoutDecisions.length > 80) db2.foreignScoutDecisions.length = 80;

  if (!Array.isArray(db2.clubNotifications)) db2.clubNotifications = [];
  const prefix = entry.decision === "withdrawn_offer" ? "🚫" : "🔭";
  const verb = entry.decision === "withdrawn_offer" ? "отозвал предложение по игроку" : "отказался от слежки за игроком";
  db2.clubNotifications.unshift({
    id: typeof __srvCtx.uid === "function" ? __srvCtx.uid() : `fsn_${Date.now()}_${Math.floor(Math.random() * 1e4)}`,
    teamId: entry.clubId,
    type: "foreign_scout_drop",
    subtype: entry.decision || "dropped",
    title: entry.decision === "withdrawn_offer" ? "Зарубежный клуб отозвал предложение" : "Зарубежный клуб отказался от игрока",
    message: `${prefix} «${entry.foreignClubName}» (${entry.foreignCountry}) ${verb} ${entry.playerName}: ${entry.reason}`,
    playerName: entry.playerName,
    createdAt: Date.now(),
    date: entry.date || new Date().toISOString(),
    read: false
  });
  if (db2.clubNotifications.length > 500) db2.clubNotifications.length = 500;
}

function normalizeWatchClubs(watch: any): any[] {
  if (!watch || typeof watch !== "object") return [];
  if (!Array.isArray(watch.watchedClubs)) {
    watch.watchedClubs = [];
    if (watch.watchedClubId) {
      const c = FOREIGN_CLUBS.find((x) => x.id === watch.watchedClubId);
      if (c) {
        watch.watchedClubs.push({
          clubId: c.id,
          name: c.name,
          country: c.country,
          flag: c.flag || "🌍",
          league: c.league,
          tier: __srvCtx.getForeignClubTier(c),
          heat: Number(watch.heat || 35),
          watchedMatches: Number(watch.watchedMatches || 1),
          consecutivePoor: Number(watch.consecutivePoor || 0),
          watchStartedAt: watch.watchStartedAt || (/* @__PURE__ */ new Date()).toISOString(),
          focus: watch.focus || "form"
        });
      }
    }
  }
  return watch.watchedClubs;
}

function syncWatchSummary(watch: any) {
  const list = normalizeWatchClubs(watch);
  list.sort((a: any, b: any) => Number(b.heat || 0) - Number(a.heat || 0) || Number(b.watchedMatches || 0) - Number(a.watchedMatches || 0));
  const top = list[0] || null;
  watch.watchedClubId = top ? top.clubId : null;
  watch.watchedMatches = top ? Number(top.watchedMatches || 1) : 0;
  watch.consecutivePoor = top ? Number(top.consecutivePoor || 0) : 0;
  watch.status = list.length ? "watching" : (watch.status === "dropped" ? "dropped" : "none");
  if (list.length) {
    watch.heat = Math.max(Number(watch.heat || 0), ...list.map((w: any) => Number(w.heat || 0)));
  }
}

function getClubLeagueContext(db2: any, clubObj: any) {
  const comp = String(clubObj?.comp || "rpl").toLowerCase();
  const targetSeason = db2?.settings?.season || (typeof __srvCtx.S === "function" ? __srvCtx.S() : "2026/27");
  const compTeams = (db2?.teams || []).filter((t: any) => String(t?.comp || "").toLowerCase() === comp);
  const total = Math.max(compTeams.length || (comp === "fnl" ? 18 : 16), 2);
  let rows: any[] = [];
  if (typeof __srvCtx.getTableForSeason === "function" && db2 === __srvCtx.db) {
    rows = __srvCtx.getTableForSeason(comp, targetSeason) || [];
  } else {
    const doneFx = (db2?.fixtures || []).filter((f: any) =>
      f && f.status === "done" && f.comp === comp && (!f.season || f.season === targetSeason)
    );
    const map: Record<string, any> = {};
    for (const tm of compTeams) {
      map[tm.id] = { id: tm.id, name: tm.name || tm.id, p: 0, w: 0, gf: 0, ga: 0, pts: 0 };
    }
    for (const f of doneFx) {
      for (const [tid, gf, ga] of [[f.home, f.hg, f.ag], [f.away, f.ag, f.hg]]) {
        const r = map[tid];
        if (!r) continue;
        r.p++;
        r.gf += Number(gf || 0);
        r.ga += Number(ga || 0);
        if (gf > ga) { r.w++; r.pts += 3; }
        else if (gf === ga) { r.pts += 1; }
      }
    }
    rows = Object.values(map).sort((a: any, b: any) =>
      b.pts - a.pts || (b.gf - b.ga) - (a.gf - a.ga) || b.w - a.w || b.gf - a.gf || String(a.name).localeCompare(String(b.name))
    );
  }
  const idx = rows.findIndex((r: any) => r.id === clubObj?.id);
  const played = idx >= 0 ? Number(rows[idx]?.p || 0) : 0;
  let rank = idx >= 0 ? idx + 1 : Math.ceil(total / 2);
  if (played < 2 && compTeams.length >= 4) {
    const teamStrList = compTeams.map((tm: any) => {
      const sq = (db2?.players || []).filter((p: any) => p.teamId === tm.id);
      const mvs = sq
        .map((p: any) => getForeignPlayerMvMln(p))
        .sort((a: number, b: number) => b - a)
        .slice(0, 14);
      const avgMv = mvs.length ? mvs.reduce((s: number, v: number) => s + v, 0) / mvs.length : 0.8;
      const budgetMln = Math.min(45, Math.max(0, Number(tm?.budget || 0) / 1e6));
      return { id: tm.id, strScore: budgetMln * 0.65 + avgMv * 4.5 };
    }).sort((a: any, b: any) => b.strScore - a.strScore);
    const sIdx = teamStrList.findIndex((x: any) => x.id === clubObj?.id);
    if (sIdx >= 0) rank = sIdx + 1;
  }
  const pct = rank / total;
  const isTopLeague = comp === "rpl";
  const isFnl = comp === "fnl";
  const isRelegationOrBottom = (!isTopLeague && !isFnl) || rank >= Math.max(12, total - 4) || pct > 0.72;
  const isBottomHalf = (!isTopLeague && !isFnl) || rank > Math.ceil(total / 2);
  const isTopContender = isTopLeague && rank <= 6;
  const isUpperHalf = isTopLeague && rank <= Math.min(10, Math.ceil(total * 0.63));
  return { comp, season: targetSeason, rank, total, played, pct, isFnl, isRelegationOrBottom, isBottomHalf, isTopContender, isUpperHalf };
}

function collectPlayerSeasonScoutProfile(db2: any, pid: string, currentFixture?: any, currentMatch?: any) {
  const targetSeason = db2?.settings?.season || (typeof __srvCtx.S === "function" ? __srvCtx.S() : "2026/27");
  const allFx = Array.isArray(db2?.fixtures) ? db2.fixtures : [];
  const pObj = (db2?.players || []).find((x: any) => x.id === pid);
  const watchMap = (db2.scoutWatchlist && typeof db2.scoutWatchlist === "object") ? db2.scoutWatchlist : (db2.scoutWatchlist = {});
  const watch = watchMap[pid] || (watchMap[pid] = { heat: 0, ratingsByFixture: {}, motmFixtures: {}, watchedClubId: null, watchedClubs: [], updatedAt: "" });
  if (!watch.ratingsByFixture || typeof watch.ratingsByFixture !== "object") watch.ratingsByFixture = {};
  if (!watch.motmFixtures || typeof watch.motmFixtures !== "object") watch.motmFixtures = {};
  normalizeWatchClubs(watch);

  const officialTeamDone = allFx.filter((f: any) =>
    f && f.status === "done" &&
    f.comp !== "friendly" && f.comp !== "friendly_match" &&
    (!f.season || f.season === targetSeason) &&
    pObj?.teamId && (f.home === pObj.teamId || f.away === pObj.teamId)
  );

  const officialDone = allFx
    .filter((f: any) =>
      f && f.status === "done" &&
      f.comp !== "friendly" && f.comp !== "friendly_match" &&
      (!f.season || f.season === targetSeason) &&
      f.st?.players?.[pid] &&
      ((Number(f.st.players[pid].min) || 0) > 0 || f.st.players[pid].started === true)
    )
    .sort((a: any, b: any) => String(a.date || "").localeCompare(String(b.date || "")) || String(a.time || "").localeCompare(String(b.time || "")));

  const teamNameLookup = (tid: string) => {
    if (typeof __srvCtx.tn === "function") return __srvCtx.tn(tid);
    return (db2?.teams || []).find((t: any) => t.id === tid)?.name || tid;
  };

  let games = 0;
  let minutes = 0;
  let benchApps = 0;
  let goals = 0;
  let assists = 0;
  let saves = 0;
  let cleanSheets = 0;
  let tackles = 0;
  let motmCount = 0;
  const ratingSeq: number[] = [];

  for (const f of officialDone) {
    const ps = f.st.players[pid] || {};
    games += 1;
    minutes += Number(ps.min || 0);
    if (!ps.started && Number(ps.min || 0) <= 25) benchApps += 1;
    goals += Number(ps.g || 0);
    assists += Number(ps.a || 0);
    saves += Number(ps.sv || 0);
    cleanSheets += Number(ps.cs || 0);
    tackles += Number(ps.tk || 0);

    let rVal = Number(watch.ratingsByFixture[f.id]);
    if (!Number.isFinite(rVal) || rVal <= 0) {
      let ratingsArr: any[] = [];
      if (currentFixture && currentFixture.id === f.id && Array.isArray(currentMatch?.ratings)) {
        ratingsArr = currentMatch.ratings;
      } else if (typeof __srvCtx.getMatch === "function") {
        const cachedM = __srvCtx.getMatch(f.id);
        if (Array.isArray(cachedM?.ratings)) ratingsArr = cachedM.ratings;
      }
      const foundR = ratingsArr.find((x: any) => (x.playerId || x.id) === pid);
      const parsedR = foundR && foundR.rating != null && foundR.rating !== "" ? Number(foundR.rating) : NaN;
      rVal = Number.isFinite(parsedR) && parsedR > 0 ? parsedR : 0;
      if (rVal > 0) {
        watch.ratingsByFixture[f.id] = rVal;
      } else {
        delete watch.ratingsByFixture[f.id];
      }
    }

    const isFixtureMotm = Boolean(
      watch.motmFixtures[f.id] ||
      f.motm?.pid === pid ||
      f.motm?.playerId === pid ||
      (currentFixture?.id === f.id && (currentMatch?.motm?.pid === pid || currentMatch?.motm?.playerId === pid))
    );
    if (isFixtureMotm) {
      watch.motmFixtures[f.id] = true;
      motmCount += 1;
    }
    if (rVal > 0) ratingSeq.push(rVal);
  }

  const unusedBenchCount = Math.max(0, officialTeamDone.length - games) + benchApps;
  const teamMatches = officialTeamDone.length;
  const avgRating = ratingSeq.length ? +(ratingSeq.reduce((s, v) => s + v, 0) / ratingSeq.length).toFixed(2) : 0;
  const last5 = ratingSeq.slice(-5);
  const last5AvgRating = last5.length ? +(last5.reduce((s, v) => s + v, 0) / last5.length).toFixed(2) : 0;
  const last5StrongCount = last5.filter((v) => v >= 7.1).length;
  const lastMatchRating = ratingSeq.length ? ratingSeq[ratingSeq.length - 1] : 0;
  const isBenchTarget = teamMatches >= 8 && games <= 3 && (minutes / Math.max(1, teamMatches * 90)) < 0.22;

  return {
    season: targetSeason,
    games,
    minutes,
    benchApps,
    unusedBenchCount,
    teamMatches,
    isBenchTarget,
    goals,
    assists,
    saves,
    cleanSheets,
    tackles,
    motmCount,
    avgRating,
    last5AvgRating,
    last5StrongCount,
    lastMatchRating,
    recentRatings: last5
  };
}

function estimateForeignFeeMln(player2: any, offerType: "transfer" | "loan", seasonStats?: any, clubCtx?: any, buyer?: any): number {
  const age = Number(player2?.age || 25);
  const mvMlnParsed = getForeignPlayerMvMln(player2);
  const isFnlOrWeakBuyer = clubCtx?.comp === "fnl" || __srvCtx.getForeignClubTier(buyer) === "modest";
  let baseMln = 0;
  if (mvMlnParsed > 0) {
    baseMln = mvMlnParsed;
  } else {
    const comp = String(clubCtx?.comp || "rpl").toLowerCase();
    const rank = Number(clubCtx?.rank || 8);
    if (comp === "rpl") {
      baseMln = rank <= 4 ? 4.8 : rank <= 8 ? 2.8 : 1.6;
    } else if (comp === "fnl") {
      baseMln = rank <= 4 ? 0.85 : 0.45;
    } else {
      baseMln = 0.28;
    }
  }
  const ageMult = age <= 21 ? 1.25 : age <= 24 ? 1.12 : age <= 28 ? 1.0 : age <= 31 ? 0.8 : 0.6;
  let formMult = 1.0;
  if (seasonStats?.isBenchTarget) {
    formMult = 0.78;
  } else if (seasonStats && seasonStats.games >= 3) {
    const avgR = Number(seasonStats.avgRating || 0);
    if (avgR >= 7.5) formMult += 0.22;
    else if (avgR >= 7.2) formMult += 0.12;
    if ((seasonStats.goals || 0) + (seasonStats.assists || 0) >= 6) formMult += 0.08;
  }
  const leagueDiscount = clubCtx?.comp === "fnl" ? 0.42 : (isFnlOrWeakBuyer ? 0.72 : 1.0);
  const randomSpread = 1.0 + Math.random() * 0.18;
  let feeMln = baseMln * ageMult * formMult * leagueDiscount * randomSpread;
  if (clubCtx?.comp === "fnl") {
    feeMln = offerType === "loan" ? Math.max(0.04, Math.min(0.32, feeMln * 0.18)) : Math.max(0.10, Math.min(1.25, feeMln));
  } else if (offerType === "loan") {
    feeMln = Math.max(0.2, Math.min(2.6, feeMln * 0.18));
  } else {
    feeMln = Math.max(0.3, Math.min(38, feeMln));
  }
  return Math.round(feeMln * 100) / 100;
}

function formatSeasonSummaryText(pObj: any, st: any): string {
  if (!st) return "";
  if (!st.games) {
    return st.teamMatches > 0 ? `сидит в запасе / в ротации (${st.unusedBenchCount} игр без старта)` : "игровой резерв";
  }
  const isGk = pObj?.pos === "ВР";
  const parts = [`${st.games} ${__srvCtx.ruPlural(st.games, "матч", "матча", "матчей")}`];
  if (st.avgRating > 0) parts.push(`ср. оценка ${st.avgRating}`);
  if (isGk) {
    if (st.cleanSheets > 0) parts.push(`${st.cleanSheets} на ноль`);
    if (st.saves > 0) parts.push(`${st.saves} ${__srvCtx.ruPlural(st.saves, "сейв", "сейва", "сейвов")}`);
  } else {
    if (st.goals > 0) parts.push(`${st.goals} ${__srvCtx.ruPlural(st.goals, "гол", "гола", "голов")}`);
    if (st.assists > 0) parts.push(`${st.assists} ${__srvCtx.ruPlural(st.assists, "ассист", "ассиста", "ассистов")}`);
    if (st.goals === 0 && st.assists === 0 && st.tackles > 0) parts.push(`${st.tackles} отборов`);
  }
  if (st.isBenchTarget) {
    parts.push("мало практики в основе");
  } else if (st.last5AvgRating >= 7.1 && st.games >= 4) {
    parts.push(`${st.last5StrongCount} из 5 последних игр ≥ 7.1`);
  }
  return parts.join(" · ");
}

function formatForeignLoanDurationLabel(code: string): string {
  if (code === "0.5" || code === "loan_0.5") return "на 0.5 года (полсезона)";
  if (code === "1.5" || code === "loan_1.5") return "на 1.5 года";
  if (code === "2" || code === "loan_2") return "на 2 года";
  return "на 1 сезон";
}

function normalizeForeignLoanCode(raw: any, fallback: string = "1"): string {
  const s = String(raw ?? "").trim().toLowerCase().replace(",", ".");
  if (s === "0.5" || s === "loan_0.5" || /полгод|полсезон|0\.5/.test(s)) return "0.5";
  if (s === "1.5" || s === "loan_1.5" || /1\.5/.test(s)) return "1.5";
  if (s === "2" || s === "loan_2" || /\b2\s*(?:год|лет|сезон)/.test(s)) return "2";
  if (s === "1" || s === "loan_1" || /\b1\s*(?:год|сезон)/.test(s)) return "1";
  return fallback;
}

function resolveForeignLoanMeta(offer: any) {
  if (!offer || offer.type !== "loan") return null;
  const code = normalizeForeignLoanCode(offer.loanDuration || offer.transferType || offer.loanTerm, "1");
  const transferType = code === "0.5" ? "loan_0.5" : code === "1.5" ? "loan_1.5" : code === "2" ? "loan_2" : "loan_1";
  const seasonStr = offer.season || (typeof __srvCtx.S === "function" ? __srvCtx.S() : "2026/27");
  const baseDate = __srvCtx.normalizeLoanUntil(offer.gameDate) || __srvCtx.getCurrentGameDate(seasonStr);
  const loanUntil = __srvCtx.normalizeLoanUntil(offer.loanUntil) || __srvCtx.computeLoanUntil({
    transferType,
    loanUntil: offer.loanUntil,
    note: offer.loanTerm || offer.scoutReport,
    season: seasonStr,
    baseDate
  });
  const loanUntilText = __srvCtx.ruDateStr(loanUntil);
  const loanDurationLabel = offer.loanDurationLabel || formatForeignLoanDurationLabel(code);
  const loanTerm = offer.loanTerm || `Аренда ${loanDurationLabel} (до ${loanUntilText})`;
  return { code, transferType, loanUntil, loanUntilText, loanDurationLabel, loanTerm };
}

var _origFetch = globalThis.fetch;

var PROXY_ROUTES = [
  ["https://generativelanguage.googleapis.com", "/gemini"],
  ["https://api.mistral.ai", "/mistral"],
  ["https://openrouter.ai", "/openrouter"],
  ["https://api.telegram.org", "/telegram"]
];

globalThis.fetch = (async (input, init) => {
  const base = __srvCtx.workerBase();
  if (!base) return _origFetch(input, init);
  const url = typeof input === "string" ? input : input instanceof URL ? input.toString() : input?.url;
  const route = typeof url === "string" ? PROXY_ROUTES.find(([h]) => url.startsWith(h)) : null;
  if (!route) return _origFetch(input, init);
  const newUrl = base + route[1] + url.slice(route[0].length);
  const secret = String(HARDCODED.workerSecret || "").trim();
  if (typeof Request !== "undefined" && input instanceof Request) {
    const h = new Headers(input.headers);
    if (secret) h.set("x-proxy-secret", secret);
    const reqInit: any = {
      method: input.method,
      headers: h,
      signal: input.signal
    };
    if (!["GET", "HEAD"].includes(input.method.toUpperCase()) && input.body) {
      reqInit.body = input.body;
      reqInit.duplex = "half";
    }
    const req = new Request(newUrl, reqInit);
    return _origFetch(req, init);
  }
  const newInit = { ...(init || {}) };
  const h = new Headers(newInit.headers || {});
  if (secret) h.set("x-proxy-secret", secret);
  newInit.headers = h;
  return _origFetch(newUrl, newInit);
});

var _secCache = { path: "", stamp: "", data: {} };

function secList(...vals) {
  const out = [], seen = new Set();
  for (const v of vals) {
    const arr = Array.isArray(v) ? v : typeof v === "string" ? v.split(/[\n,;\s|]+/) : [];
    for (const x of arr) {
      const c = String(x || "").trim();
      if (!c || c.includes("\u2022") || /^(MY_|YOUR_)/i.test(c) || seen.has(c)) continue;
      seen.add(c); out.push(c);
    }
  }
  return out;
}

function maskDatabaseUrl(rawUrl: string): string {
  const s = String(rawUrl || "").trim();
  if (!s) return "";
  try {
    const u = new URL(s);
    const hasAuth = !!(u.username || u.password);
    const authPart = hasAuth ? "\u2022\u2022\u2022:\u2022\u2022\u2022@" : "";
    return `${u.protocol}//${authPart}${u.host}${u.pathname}`;
  } catch {
    return "\u2022\u2022\u2022\u2022\u2022\u2022";
  }
}

function extractFlyeroKeyFromObj(obj: any): string {
  if (!obj || typeof obj !== "object" || Array.isArray(obj)) return "";
  const candidates = [
    obj.flyeroApiKey,
    obj.flyeroKey,
    obj.flyeroToken,
    obj.flyero_api_key,
    obj.flyero_key,
    obj.flyero_token,
    typeof obj.flyero === "string" ? obj.flyero : undefined,
    obj.flyerApiKey,
    obj.flyerKey,
    obj.flyerToken,
    obj.flyer_api_key,
    obj.flyer_key,
    obj.flyer_token,
    typeof obj.flyer === "string" ? obj.flyer : undefined,
    obj.FLYERO_API_KEY,
    obj.FLYERO_KEY,
    obj.FLYERO_TOKEN,
    obj.FLYER_API_KEY,
    obj.FLYER_TOKEN,
    obj.flyero?.apiKey,
    obj.flyero?.key,
    obj.flyero?.token,
    obj.flyer?.apiKey,
    obj.flyer?.key,
    obj.flyer?.token,
    obj.apiKey,
    obj.api_key,
    obj.key,
    obj.token,
  ];
  for (const c of candidates) {
    if (c && typeof c === "object") continue;
    const clean = __srvCtx.cleanSecretKeyValue(c);
    if (clean) return clean;
  }
  return "";
}

function extractMgramKeyFromObj(obj: any): string {
  if (!obj || typeof obj !== "object" || Array.isArray(obj)) return "";
  const candidates = [
    obj.mgramApiKey,
    obj.mgramKey,
    obj.mgramToken,
    obj.mgram_api_key,
    obj.mgram_key,
    obj.mgram_token,
    typeof obj.mgram === "string" ? obj.mgram : undefined,
    obj.MGRAM_API_KEY,
    obj.MGRAM_KEY,
    obj.MGRAM_TOKEN,
    obj.mgram?.apiKey,
    obj.mgram?.key,
    obj.mgram?.token,
  ];
  for (const c of candidates) {
    if (c && typeof c === "object") continue;
    const clean = __srvCtx.cleanSecretKeyValue(c);
    if (clean) return clean;
  }
  return "";
}

function normalizeLinkniSellCode(raw: any): string {
  const s = __srvCtx.cleanSecretKeyValue(raw);
  if (!s) return "";
  if (/startapp=/i.test(s) || /^https?:\/\//i.test(s) || /linknibot/i.test(s)) {
    const m = s.match(/startapp=([A-Za-z0-9_-]+)/i);
    if (m && m[1]) {
      const p = m[1].startsWith("x_") ? m[1].slice(2) : m[1];
      const code = p.split("_")[0].trim();
      if (/^[A-Za-z0-9-]{2,32}$/.test(code)) return code;
    }
  }
  const stripped = s.startsWith("x_") ? s.slice(2).split("_")[0].trim() : s;
  return /^[A-Za-z0-9_-]{2,32}$/.test(stripped) ? stripped : "";
}

function extractLinkniSellCodeFromObj(obj: any): string {
  if (!obj || typeof obj !== "object" || Array.isArray(obj)) return "";
  const candidates = [
    obj.linkniSellCode,
    obj.linkniCode,
    obj.linkniUrl,
    obj.linkniLink,
    obj.LINKNI_SELL_CODE,
    obj.LINKNI_URL,
    typeof obj.linkni === "string" ? obj.linkni : undefined,
    obj.linkni?.sellCode,
    obj.linkni?.code,
    obj.linkni?.url,
  ];
  for (const c of candidates) {
    if (c && typeof c === "object") continue;
    const code = normalizeLinkniSellCode(c);
    if (code) return code;
  }
  return "";
}

function resolveFlyeroApiKey(): string {
  const fromEnv = __srvCtx.cleanSecretKeyValue(
    process.env.FLYERO_API_KEY ||
    process.env.FLYER_API_KEY ||
    process.env.FLYERO_TOKEN ||
    process.env.flyeroApiKey ||
    process.env.flyerApiKey
  );
  if (fromEnv) return fromEnv;
  const sec = __srvCtx.readSecretsFile();
  const fromSec = extractFlyeroKeyFromObj(sec);
  if (fromSec) return fromSec;

  const secretPaths: string[] = [];
  const pushPath = (d: string) => {
    if (d && !secretPaths.includes(d)) secretPaths.push(d);
  };
  pushPath(path3.resolve("secret"));
  pushPath(path3.resolve("secrets"));
  pushPath(path3.resolve("secret.json"));
  pushPath(path3.resolve("secret.txt"));
  pushPath(path3.resolve("secrets.json"));
  pushPath(path3.resolve("secrets.txt"));
  pushPath(path3.resolve("flyero.key"));
  pushPath(path3.resolve("flyero.txt"));
  pushPath(path3.resolve("flyero"));
  pushPath(path3.resolve("flyero.json"));
  pushPath(path3.resolve("data", "secret"));
  pushPath(path3.resolve("data", "secrets"));
  pushPath(path3.resolve("data", "secret.json"));
  pushPath(path3.resolve("data", "secrets.json"));
  try {
    const modDir = path3.dirname(fileURLToPath(import.meta.url));
    pushPath(path3.join(modDir, "secret"));
    pushPath(path3.join(modDir, "secrets"));
    pushPath(path3.join(modDir, "secret.json"));
    pushPath(path3.join(modDir, "secret.txt"));
    pushPath(path3.join(modDir, "secrets.json"));
    pushPath(path3.join(modDir, "secrets.txt"));
    pushPath(path3.join(modDir, "flyero.key"));
    pushPath(path3.join(modDir, "flyero.txt"));
    pushPath(path3.join(modDir, "flyero"));
    pushPath(path3.join(modDir, "flyero.json"));
    pushPath(path3.join(modDir, "data", "secret"));
    pushPath(path3.join(modDir, "data", "secrets"));
    pushPath(path3.join(modDir, "data", "secret.json"));
    pushPath(path3.join(modDir, "data", "secrets.json"));
  } catch {}
  pushPath("/etc/secrets/secret");
  pushPath("/etc/secrets/secrets");
  pushPath("/run/secrets/secret");
  pushPath("/run/secrets/secrets");
  pushPath("/etc/secrets");
  pushPath("/run/secrets");

  const priorityFiles = [
    "flyero.key",
    "flyero.txt",
    "flyero",
    "flyero.json",
    "flyer.key",
    "flyer.txt",
    "flyer",
    "flyer.json",
    "flyero_api_key",
    "flyero_api_key.txt",
    "secret",
    "secrets",
    "secret.json",
    "secret.txt",
    "secrets.json",
    "secrets.txt",
    ".env",
  ];

  const readFlyeroFromFile = (fullPath: string): string => {
    try {
      if (!__srvCtx.isRegularFile(fullPath)) return "";
      const st = fs3.statSync(fullPath);
      if (st.size <= 0 || st.size > 131072) return "";
      const raw = fs3.readFileSync(fullPath, "utf8").replace(/^\uFEFF/, "").trim();
      if (!raw) return "";
      if (fullPath.endsWith(".json") || raw.startsWith("{")) {
        try {
          return extractFlyeroKeyFromObj(JSON.parse(raw));
        } catch {
          return "";
        }
      }
      const nonEmptyLines = raw.split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith("#"));
      for (const t of nonEmptyLines) {
        const kvMatch = t.replace(/^export\s+/i, "").match(/^([A-Za-z0-9_.-]+)\s*[:=]\s*(.+)$/);
        if (kvMatch) {
          const lhs = kvMatch[1].trim().toUpperCase();
          const rhs = __srvCtx.cleanSecretKeyValue(kvMatch[2]);
          if (/FLYER/.test(lhs) && rhs) return rhs;
          if ((lhs === "KEY" || lhs === "API_KEY" || lhs === "TOKEN") && rhs) return rhs;
          continue;
        }
      }
      if (nonEmptyLines.length === 1) {
        const plain = __srvCtx.cleanSecretKeyValue(nonEmptyLines[0]);
        if (plain && !/\s/.test(plain)) return plain;
      }
    } catch {}
    return "";
  };

  for (const target of secretPaths) {
    try {
      if (!fs3.existsSync(target)) continue;
      const st = fs3.statSync(target);
      if (st.isFile()) {
        const val = readFlyeroFromFile(target);
        if (val) return val;
        continue;
      }
      if (!st.isDirectory()) continue;
      for (const name of priorityFiles) {
        const val = readFlyeroFromFile(path3.join(target, name));
        if (val) return val;
      }
      if (target.endsWith(`${path3.sep}secret`) || path3.basename(target) === "secret" || target.endsWith(`${path3.sep}secrets`) || path3.basename(target) === "secrets") {
        const entries = fs3.readdirSync(target);
        for (const entry of entries) {
          if (priorityFiles.includes(entry) || entry.endsWith(".example") || entry.startsWith("README")) continue;
          const val = readFlyeroFromFile(path3.join(target, entry));
          if (val) return val;
        }
      }
    } catch {}
  }
  return "";
}

function resolveMgramApiKey(): string {
  const fromEnv = __srvCtx.cleanSecretKeyValue(
    process.env.MGRAM_API_KEY ||
    process.env.MGRAM_TOKEN ||
    process.env.MGRAM_KEY ||
    process.env.mgramApiKey
  );
  if (fromEnv) return fromEnv;
  const sec = __srvCtx.readSecretsFile();
  const fromSec = extractMgramKeyFromObj(sec);
  if (fromSec) return fromSec;

  const secretPaths: string[] = [];
  const pushPath = (d: string) => {
    if (d && !secretPaths.includes(d)) secretPaths.push(d);
  };
  pushPath(path3.resolve("secret"));
  pushPath(path3.resolve("secrets"));
  pushPath(path3.resolve("secret.json"));
  pushPath(path3.resolve("secret.txt"));
  pushPath(path3.resolve("secrets.json"));
  pushPath(path3.resolve("secrets.txt"));
  pushPath(path3.resolve("mgram.key"));
  pushPath(path3.resolve("mgram.txt"));
  pushPath(path3.resolve("mgram"));
  pushPath(path3.resolve("mgram.json"));
  pushPath(path3.resolve("data", "secret"));
  pushPath(path3.resolve("data", "secrets"));
  pushPath(path3.resolve("data", "secret.json"));
  pushPath(path3.resolve("data", "secrets.json"));
  try {
    const modDir = path3.dirname(fileURLToPath(import.meta.url));
    pushPath(path3.join(modDir, "secret"));
    pushPath(path3.join(modDir, "secrets"));
    pushPath(path3.join(modDir, "secret.json"));
    pushPath(path3.join(modDir, "secret.txt"));
    pushPath(path3.join(modDir, "secrets.json"));
    pushPath(path3.join(modDir, "secrets.txt"));
    pushPath(path3.join(modDir, "mgram.key"));
    pushPath(path3.join(modDir, "mgram.txt"));
    pushPath(path3.join(modDir, "mgram"));
    pushPath(path3.join(modDir, "mgram.json"));
    pushPath(path3.join(modDir, "data", "secret"));
    pushPath(path3.join(modDir, "data", "secrets"));
    pushPath(path3.join(modDir, "data", "secret.json"));
    pushPath(path3.join(modDir, "data", "secrets.json"));
  } catch {}
  pushPath("/etc/secrets/secret");
  pushPath("/etc/secrets/secrets");
  pushPath("/run/secrets/secret");
  pushPath("/run/secrets/secrets");
  pushPath("/etc/secrets");
  pushPath("/run/secrets");

  const priorityFiles = [
    "mgram.key",
    "mgram.txt",
    "mgram",
    "mgram.json",
    "mgram_api_key",
    "mgram_api_key.txt",
    "secret",
    "secrets",
    "secret.json",
    "secret.txt",
    "secrets.json",
    "secrets.txt",
    ".env",
  ];

  const readMgramFromFile = (fullPath: string): string => {
    try {
      if (!__srvCtx.isRegularFile(fullPath)) return "";
      const st = fs3.statSync(fullPath);
      if (st.size <= 0 || st.size > 131072) return "";
      const raw = fs3.readFileSync(fullPath, "utf8").replace(/^\uFEFF/, "").trim();
      if (!raw) return "";
      if (fullPath.endsWith(".json") || raw.startsWith("{")) {
        try {
          return extractMgramKeyFromObj(JSON.parse(raw));
        } catch {
          return "";
        }
      }
      const base = path3.basename(fullPath).toLowerCase();
      const nonEmptyLines = raw.split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith("#"));
      for (const t of nonEmptyLines) {
        const kvMatch = t.replace(/^export\s+/i, "").match(/^([A-Za-z0-9_.-]+)\s*[:=]\s*(.+)$/);
        if (kvMatch) {
          const lhs = kvMatch[1].trim().toUpperCase();
          const rhs = __srvCtx.cleanSecretKeyValue(kvMatch[2]);
          if (/MGRAM/.test(lhs) && rhs) return rhs;
          if (base.startsWith("mgram") && (lhs === "KEY" || lhs === "API_KEY" || lhs === "TOKEN") && rhs) return rhs;
          continue;
        }
      }
      if (base.startsWith("mgram") && nonEmptyLines.length === 1) {
        const plain = __srvCtx.cleanSecretKeyValue(nonEmptyLines[0]);
        if (plain && !/\s/.test(plain)) return plain;
      }
    } catch {}
    return "";
  };

  for (const target of secretPaths) {
    try {
      if (!fs3.existsSync(target)) continue;
      const st = fs3.statSync(target);
      if (st.isFile()) {
        const val = readMgramFromFile(target);
        if (val) return val;
        continue;
      }
      if (!st.isDirectory()) continue;
      for (const name of priorityFiles) {
        const val = readMgramFromFile(path3.join(target, name));
        if (val) return val;
      }
      if (target.endsWith(`${path3.sep}secret`) || path3.basename(target) === "secret" || target.endsWith(`${path3.sep}secrets`) || path3.basename(target) === "secrets") {
        const entries = fs3.readdirSync(target);
        for (const entry of entries) {
          if (priorityFiles.includes(entry) || entry.endsWith(".example") || entry.startsWith("README")) continue;
          const val = readMgramFromFile(path3.join(target, entry));
          if (val) return val;
        }
      }
    } catch {}
  }
  return "";
}

function resolveLinkniSellCode(): string {
  const fromDb = normalizeLinkniSellCode(__srvCtx.db?.settings?.linkniSellCode);
  if (fromDb) return fromDb;
  const fromEnv = normalizeLinkniSellCode(process.env.LINKNI_SELL_CODE || process.env.LINKNI_URL);
  if (fromEnv) return fromEnv;
  const fromSec = extractLinkniSellCodeFromObj(__srvCtx.readSecretsFile());
  if (fromSec) return fromSec;
  return "12t3d";
}

var HARDCODED = {
  get geminiKeys() { const s = __srvCtx.readSecretsFile(); return secList(s.geminiKeys, s.geminiKey); },
  get mistralKeys() { const s = __srvCtx.readSecretsFile(); return secList(s.mistralKeys, s.mistralKey); },
  get openrouterKeys() { const s = __srvCtx.readSecretsFile(); return secList(s.openrouterKeys, s.openrouterKey); },
  get mistralKey() { return this.mistralKeys[0] || ""; },
  get openrouterKey() { return this.openrouterKeys[0] || ""; },
  get geminiModel() { return __srvCtx.resolveGeminiModel(__srvCtx.readSecretsFile().geminiModel || process.env.GEMINI_MODEL || __srvCtx.DEFAULT_GEMINI_PRIMARY_MODEL); },
  get mistralModel() { return String(__srvCtx.readSecretsFile().mistralModel || process.env.MISTRAL_MODEL || __srvCtx.DEFAULT_MISTRAL_PRIMARY_MODEL).trim() || __srvCtx.DEFAULT_MISTRAL_PRIMARY_MODEL; },
  get mistralFallbackModel() { return String(__srvCtx.readSecretsFile().mistralFallbackModel || process.env.MISTRAL_FALLBACK_MODEL || __srvCtx.DEFAULT_MISTRAL_FALLBACK_MODEL).trim() || __srvCtx.DEFAULT_MISTRAL_FALLBACK_MODEL; },
  get openrouterModel() { return String(__srvCtx.readSecretsFile().openrouterModel || process.env.OPENROUTER_MODEL || "openrouter/free").trim(); },
  get databaseUrl() { return String(__srvCtx.readDbUrlFromSecrets() || process.env.DATABASE_URL || process.env.POSTGRES_URL || __srvCtx._pgHardcodedManualUrl || "").trim(); },
  get tgToken() { const t = String(__srvCtx.readSecretsFile().tgToken || "").trim(); return t.includes("\u2022") ? "" : t; },
  get tgChat() { return String(__srvCtx.readSecretsFile().tgChat || "").trim(); },
  get adminCode() { return __srvCtx.readSecretsFile().adminCode || ""; },
  get workerUrl() { return String(__srvCtx.readSecretsFile().workerUrl || process.env.GEMINI_PROXY_URL || "").trim(); },
  get workerSecret() { return String(__srvCtx.readSecretsFile().workerSecret || process.env.GEMINI_PROXY_SECRET || "").trim(); },
  get flyeroApiKey() { return resolveFlyeroApiKey(); },
  get mgramApiKey() { return resolveMgramApiKey(); },
  get linkniSellCode() { return resolveLinkniSellCode(); }
};

var HARDCODED_LEGACY = {
  geminiKeys: [],
  geminiModel: __srvCtx.DEFAULT_GEMINI_PRIMARY_MODEL,
  mistralKey: "",
  openrouterKey: "",
  tgToken: "",
  tgChat: ""
};
}
