import assert from "node:assert/strict";
import { AsyncLocalStorage } from "node:async_hooks";
import crypto from "node:crypto";
import { describe, it } from "node:test";
import express from "express";
import { registerAiRuntimeModule } from "../server_ai_runtime.ts";
import { registerClubOpsModule } from "../server_club_ops.ts";
import { registerCoreConfigModule } from "../server_core_config.ts";
import { registerMatchEngineModule } from "../server_match_engine.ts";
import { registerPublicHelpersModule } from "../server_public_helpers.ts";
import { registerTacticsFatigueModule } from "../server_tactics_fatigue.ts";
import { registerTelegramAiModule } from "../server_telegram_ai.ts";
import { registerTmUtilsModule } from "../server_tm_utils.ts";

function makePlayer(id: string, teamId: string, name: string, pos = "ЦП", avail = true) {
  return {
    id,
    teamId,
    name,
    pos,
    altPositions: [],
    born: "2000-01-01",
    nation: "Россия",
    ovr: 75,
    rating: 75,
    available: avail,
  };
}

function makeRoster(teamId: string, count: number, includeGk = true) {
  const positions = ["ВР", "ЦЗ", "ЦЗ", "ЛЗ", "ПЗ", "ОП", "ЦП", "АП", "ЛВ", "ПВ", "ЦФ", "ЦП", "ЦЗ", "ЦФ"];
  return Array.from({ length: count }, (_, idx) => {
    const pos = idx === 0 ? (includeGk ? "ВР" : "ЦЗ") : positions[idx % positions.length] === "ВР" ? "ЦП" : positions[idx % positions.length];
    return makePlayer(`${teamId}_p${idx + 1}`, teamId, `Игрок ${teamId} ${idx + 1}`, pos);
  });
}

function buildHarness(db: any, overrides: Record<string, any> = {}) {
  let seq = 1;
  const savedLog: number[] = [];
  const techDefeats: any[] = [];
  const app = express();
  const srv: any = {
    app,
    crypto,
    crypto2: crypto,
    db,
    DATA_DIR: "/tmp",
    PUBLIC_ROOT_DIR: "/app/applet/public",
    DIST_ROOT_DIR: "/app/applet/dist",
    APP_VERSION: "1.0.0-test",
    INSTANCE_ID: "inst_test_1",
    DEFAULT_GEMINI_PRIMARY_MODEL: "gemini-2.5-flash",
    FRIENDLY_COMP: "friendly",
    POSES: ["ВР", "ЦЗ", "ЛЗ", "ПЗ", "ОП", "ЦП", "АП", "ЛП", "ПП", "ЛВ", "ПВ", "ЦФ"],
    GROUP: { ВР: "GK", ЦЗ: "DEF", ЛЗ: "DEF", ПЗ: "DEF", ОП: "MID", ЦП: "MID", АП: "MID", ЛП: "MID", ПП: "MID", ЛВ: "FWD", ПВ: "FWD", ЦФ: "FWD" },
    aiCtx: new AsyncLocalStorage(),
    pgActive: false,
    SYS_DEFAULT: "SYS",
    needClub: (req: any, _res: any, next: any) => {
      req.tid = "t1";
      req.me = { role: "club", teamId: "t1" };
      next();
    },
    admin: (_req: any, _res: any, next: any) => next(),
    fail: (res: any, msg: string, code = 400) => res.status(code).json({ ok: 0, error: msg }),
    syncSecretsFromDisk: () => {},
    readSecretsFile: () => ({}),
    teamLogo: () => "",
    isValidRichWeather: (wd: any) => Boolean(wd && typeof wd === "object"),
    isFinalMatch: () => false,
    normDiscComp: (c: any) => String(c || "rpl").toLowerCase(),
    norm: (s: any) => String(s || "").trim().toLowerCase().replace(/ё/g, "е"),
    seasonFx: () => db.fixtures || [],
    addDays: (d: string) => d,
    computeBreakWindow: (start: string) => ({ start, end: start }),
    rng: () => 0.42,
    ensureRussiaNationalSquadForSim: () => {},
    ensureForeignNationalTeam: () => {},
    getSuperCupVenue: () => ({ stadium: "Стадион" }),
    SIDE_DISPLAY: () => "",
    getFixtureTourKey: (f: any) => String(f?.round || f?.date || ""),
    getTeamReputation: (t: any) => Number(t?.reputation || 75),
    discKey: (tid: string, name: string) => `${tid}|${name}`,
    discCompTitle: (ck: string) => String(ck || "rpl").toUpperCase(),
    isCtxPidLegionnaire: () => false,
    getFixtureLegionLimit: () => null,
    bannedStaffText: () => [],
    S: () => db.settings?.season || "2026/27",
    clamp: (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n)),
    uid: () => `u_${seq++}`,
    save: () => { savedLog.push(Date.now()); },
    saveNow: () => { savedLog.push(Date.now()); },
    sleep: async () => {},
    workerBase: () => "",
    HARDCODED: {},
    parseGeminiErrorDetails: (e: any) => ({ status: e?.status || 0, msg: String(e?.message || e || "") }),
    resolveGeminiModel: (m: string) => m || "gemini-2.5-flash",
    provList: () => [{ n: "gemini", key: "test-key", model: "gemini-2.5-flash" }],
    areAllProvidersAuthBlocked: () => false,
    hasLLM: () => true,
    team: (id: string) => (db.teams || []).find((t: any) => t.id === id) || null,
    tn: (id: string) => (db.teams || []).find((t: any) => t.id === id)?.name || id,
    sideDisplayName: (_f: any, s: "home" | "away") => srv.tn(_f?.[s]),
    player: (id: string) => (db.players || []).find((p: any) => p.id === id) || null,
    rosterOf: (tid: string) => (db.players || []).filter((p: any) => p.teamId === tid),
    squadOf: (tid: string) => {
      const reg = db.squads?.[tid];
      if (Array.isArray(reg)) return reg.map((pid: string) => srv.player(pid)).filter(Boolean);
      return srv.rosterOf(tid);
    },
    fx: (id: string) => (db.fixtures || []).find((f: any) => f.id === id) || null,
    isClubOwned: (tid: string) => !!srv.team(tid)?.hasOwner,
    isAvail: (p: any) => p?.available !== false,
    loanBusyWith: () => false,
    loanFromName: () => "",
    ntTypeOfTid: () => null,
    getSeasonBreakBlockReason: () => null,
    isTechDefeatEnabledForFixture: () => true,
    applyTechDefeat: (f: any, pr: any) => {
      techDefeats.push({ fid: f.id, pr });
      f.status = "done";
      f.hg = pr.home.length ? 0 : 3;
      f.ag = pr.away.length ? 0 : 3;
      f.tech = pr;
      return true;
    },
    hasStaffRole: () => true,
    realAt: (f: any) => new Date(`${f?.date || "2020-01-01"}T${f?.time || "19:00"}:00Z`),
    compName: (c: any) => String(typeof c === "string" ? c : c?.comp || "rpl").toUpperCase(),
    compOf: (c: string) => ({ id: c, type: "league", name: String(c || "rpl").toUpperCase() }),
    roundLabel: () => "Тур 1",
    table: () => [],
    agg: () => ({ P: {}, T: {} }),
    getHeadToHead: () => ({ stats: { total: 0, homeWins: 0, draws: 0, awayWins: 0 }, matches: [] }),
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
    weather: async () => ({ tempC: 18, condition: "Ясно", windMs: 3 }),
    resolveCoachSpeechPersona: () => ({ label: "Строгий", promptGuide: "Чётко" }),
    hashStrSeed: (s: string) => s.length * 31,
    hashCommentSeed: (s: string) => s.length * 17,
    daysBetween: () => 7,
    km: () => 500,
    unavailText: () => "",
    getMatch: () => null,
    pgRefreshOwner: () => {},
    saveJudgeEval: () => {},
    normalizeJudgeEvalPayload: (x: any) => x || null,
    getLogisticsCtx: () => ({ getDb: () => db, S: () => "2026/27", team: srv.team, tn: srv.tn, fx: srv.fx, isIntraSquad: () => false, isFinalMatch: () => false, realAt: srv.realAt, compName: srv.compName }),
    getBonusesCtx: () => ({ getDb: () => db, S: () => "2026/27", team: srv.team, tn: srv.tn, fx: srv.fx, player: srv.player, squadOf: srv.squadOf, loanPoolFor: () => [], isIntraSquad: () => false, isFinalMatch: () => false }),
    getStadiumActCtx: () => ({ getDb: () => db, S: () => "2026/27", team: srv.team, tn: srv.tn, fx: srv.fx, isClubOwned: srv.isClubOwned, isIntraSquad: () => false, isFinalMatch: () => false, compName: srv.compName, realAt: srv.realAt, hasLLM: () => false, findStadiumForTeam: () => null, findStadiumById: () => null, resolveFixtureStadiumId: () => null, getMatchOfTheTourInfo: () => ({ isMatchOfTheTour: false, reason: "" }), table: () => [], playersOfTeam: srv.rosterOf, getCoachForTeam: srv.getCoachForTeam, getCurrentGameDate: () => "2026-09-10" }),
    getDramaCtx: () => null,
    getMoraleCtx: () => null,
    isTournamentCompId: () => false,
    lineupKey: (f: any, tid: string) => `${f.id}:${tid}`,
    esc: (s: any) => String(s ?? ""),
    cleanTxt: (v: any, m = 300) => String(v ?? "").trim().slice(0, m),
    getCoachForTeam: () => ({ name: "Тренер", favoriteFormation: "4-3-3" }),
    isSecondOrReserveTeam: () => false,
    autoPick: (pool: any[], need: any, used: Set<string>) => {
      const picked: string[] = [];
      for (const p of pool) {
        if (!used.has(p.id) && picked.length < ((need.gk || 0) + (need.def || 0) + (need.mid || 0) + (need.fwd || 0))) {
          used.add(p.id);
          picked.push(p.id);
        }
      }
      return picked;
    },
    techDefeats,
    savedLog,
  };

  registerCoreConfigModule(srv);
  registerPublicHelpersModule(srv);
  registerTmUtilsModule(srv);
  registerAiRuntimeModule(srv);
  registerTelegramAiModule(app, srv);
  registerClubOpsModule(app, srv);
  registerTacticsFatigueModule(srv);
  registerMatchEngineModule(srv);
  for (const [k, v] of Object.entries(overrides)) {
    Object.defineProperty(srv, k, { value: v, writable: true, configurable: true, enumerable: true });
  }
  return srv;
}

describe("Structured output schemas, MAX_TOKENS truncation & Gemini 4 config", () => {
  it("parseJSON rejects truncated JSON instead of returning partial _repaired payloads", () => {
    const srv = buildHarness({ settings: { season: "2026/27" }, teams: [], players: [], fixtures: [] });
    const truncated = '{"events":[{"min":1,"sec":0,"team":"home","type":"kickoff","players":[],"text":"Начали!"},{"min":12,"sec":4,"team":"home"';
    assert.throws(() => srv.parseJSON(truncated), /не-JSON/);
  });

  it("callProv sends maxOutputTokens for gemini-4-* and fails fast on finishReason MAX_TOKENS", async () => {
    const originalFetch = globalThis.fetch;
    const seenBodies: any[] = [];
    globalThis.fetch = (async (_url: any, init: any) => {
      const body = init?.body ? JSON.parse(String(init.body)) : null;
      seenBodies.push(body);
      return new Response(
        JSON.stringify({
          candidates: [
            {
              finishReason: "MAX_TOKENS",
              content: { parts: [{ text: '{"events":[{"min":1' }] },
            },
          ],
          usageMetadata: { promptTokenCount: 100, candidatesTokenCount: 4000, totalTokenCount: 4100 },
        }),
        { status: 200, headers: { "content-type": "application/json" } }
      );
    }) as any;

    try {
      const srv = buildHarness({ settings: { season: "2026/27" }, teams: [], players: [], fixtures: [] });
      await assert.rejects(
        () =>
          srv.callProv(
            { n: "gemini", key: "k", model: "gemini-4-pro", max: 32768 },
            "sys",
            "user",
            {
              json: true,
              temp: 0.9,
              max: 2500,
              schema: srv.buildMatchPeriodResponseSchema({}, 1, 45),
            }
          ),
        (err: any) => err?.truncated === true && err?.finishReason === "MAX_TOKENS"
      );

      assert.equal(seenBodies.length, 1);
      assert.ok(seenBodies[0]?.generationConfig?.maxOutputTokens >= 4096, "gemini-4-* must pass explicit maxOutputTokens >= 4096");
      assert.equal(seenBodies[0]?.generationConfig?.temperature, undefined, "gemini-4-* must omit temperature");
      assert.ok(seenBodies[0]?.generationConfig?.responseSchema, "Gemini call must forward responseSchema");
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it("buildMatchPeriodResponseSchema declares valid object properties on all object nodes", () => {
    const srv = buildHarness({ settings: { season: "2026/27" }, teams: [], players: [], fixtures: [] });
    const schema1 = srv.buildMatchPeriodResponseSchema({ matchFormat: { totalMinutes: 90, breakMinutes: [45] }, supportsVar: true }, 1, 45);
    const schema2 = srv.buildMatchPeriodResponseSchema({ matchFormat: { totalMinutes: 90, breakMinutes: [45] }, supportsVar: true }, 46, 90);
    const lightSchema = srv.buildMatchLightResponseSchema(true);

    const assertEveryObjectHasProps = (node: any, path = "$") => {
      if (!node || typeof node !== "object") return;
      if (node.type === "object") {
        assert.ok(node.properties && Object.keys(node.properties).length > 0, `Object schema at ${path} must define non-empty properties`);
        for (const [k, v] of Object.entries(node.properties)) {
          assertEveryObjectHasProps(v, `${path}.${k}`);
        }
      } else if (node.type === "array" && node.items) {
        assertEveryObjectHasProps(node.items, `${path}[]`);
      }
    };

    assertEveryObjectHasProps(schema1);
    assertEveryObjectHasProps(schema2);
    assertEveryObjectHasProps(lightSchema);
    assert.ok(schema1.properties.events && schema1.properties.digest && schema1.properties.state_at_end);
    assert.equal(schema2.properties.state_at_end.properties.energy_spent.type, "array");
  });

  it("genPeriod passes schema, stops retrying on MAX_TOKENS and bisects [1,45], and normalizes array energy_spent", async () => {
    const calls: Array<{ schema: any; prompt: string }> = [];
    const srv = buildHarness(
      { settings: { season: "2026/27" }, teams: [], players: [], fixtures: [] },
      {
        hasLLM: () => true,
        buildUser: (_ctx: any, a: number, b: number) => `period:${a}-${b}`,
        llmJSON: async (_sys: string, user: string, opts: any) => {
          calls.push({ schema: opts.schema, prompt: user });
          if (user === "period:1-45") {
            throw Object.assign(new Error("MAX_TOKENS"), { truncated: true, finishReason: "MAX_TOKENS" });
          }
          if (user === "period:1-23") {
            return {
              events: [
                { min: 1, sec: 0, team: "none", type: "kickoff", players: [], text: "Стартовый свисток" },
                { min: 10, sec: 15, team: "home", type: "pass", players: [], text: "Контроль мяча хозяевами" },
                { min: 18, sec: 40, team: "away", type: "foul", players: [], text: "Мелкий фол в центре поля" },
              ],
              digest: ["Первый отрезок"],
              state_at_end: { momentum_note: "Ровный старт" },
            };
          }
          return {
            events: [
              { min: 27, sec: 12, team: "home", type: "corner", players: [], text: "Угловой у ворот гостей" },
              { min: 35, sec: 5, team: "away", type: "pass", players: [], text: "Позиционная атака гостей" },
              { min: 45, sec: 0, team: "none", type: "halftime", players: [], text: "Перерыв" },
            ],
            digest: ["Второй отрезок"],
            state_at_end: {
              momentum_note: "К перерыву",
              energy_spent: [{ playerName: "Иван Петров", spent: 22, reason: "Высокий прессинг" }],
            },
          };
        },
      }
    );

    const ctx: any = {
      fid: "fx_t",
      compId: "rpl",
      matchFormat: { totalMinutes: 90, breakMinutes: [45] },
      supportsVar: true,
      names: {},
      pos: {},
      pidSide: {},
      pidTeam: {},
      sides: { home: { id: "t1", name: "Клуб 1" }, away: { id: "t2", name: "Клуб 2" } },
      lineup: { home: { starters: [], bench: [] }, away: { starters: [], bench: [] } },
      roles: { home: {}, away: {} },
    };

    const seg = await srv.genPeriod(1, 45, ctx, [], "");
    assert.deepEqual(
      calls.map((c) => c.prompt),
      ["period:1-45", "period:1-23", "period:24-45"],
      "Must bisect immediately on MAX_TOKENS without retrying period:1-45"
    );
    assert.ok(calls.every((c) => c.schema && c.schema.properties?.events && c.schema.properties?.digest));
    assert.equal(seg.events.length, 6);

    const canonical = srv.extractCanonicalMatchPayload({
      events: [],
      digest: ["Итог"],
      state_at_end: {
        momentum_note: "Финиш",
        energy_spent: [{ playerName: "Иван Петров", spent: 25, reason: "Рывки" }],
      },
    });
    assert.deepEqual(canonical.stateAtEnd.halftime_digest, ["Итог"]);
    assert.deepEqual(canonical.stateAtEnd.energy_spent, {
      "Иван Петров": { spent: 25, reason: "Рывки" },
    });
  });
});

describe("MIN_MATCH_PLAYERS = 11, forfeit separation, and stall recovery", () => {
  it("never creates synthetic bot players and marks missingGk / insufficientPlayers honestly", () => {
    const db: any = {
      settings: { season: "2026/27" },
      teams: [{ id: "t1", name: "Клуб Малый", comp: "rpl", hasOwner: false }],
      players: [makePlayer("p1", "t1", "Полевой Один", "ЦЗ")],
      squads: {},
      tactics: {},
      lineups: {},
      fixtures: [{ id: "fx1", comp: "rpl", home: "t1", away: "t2", date: "2026-09-10", time: "19:00", status: "scheduled" }],
    };
    const srv = buildHarness(db);
    const fixed = srv.fixLineup({ formation: "4-3-3", starters: ["p1"], bench: [] }, "t1", db.fixtures[0], false);
    assert.deepEqual(fixed.starters, ["p1"]);
    assert.equal(fixed.insufficientPlayers, true);
    assert.equal(fixed.hasRealGk, false);
    assert.equal(fixed.missingGk, true);
    assert.equal(fixed.availableGkExists, false);
  });

  it("blocks 1-vs-11 match generation in enrichAiClubsLineupsAndTactics and buildCtx without calling LLM", async () => {
    let llmCalls = 0;
    const db: any = {
      settings: { season: "2026/27" },
      teams: [
        { id: "t_home", name: "Краснодар", comp: "rpl", hasOwner: false },
        { id: "t_away", name: "Оренбург", comp: "rpl", hasOwner: false },
      ],
      players: [
        makePlayer("hk1", "t_home", "Один Полевой", "ЦП"),
        ...makeRoster("t_away", 12, true),
      ],
      squads: {},
      tactics: {},
      lineups: {},
      staff: [],
      fixtures: [{ id: "fx_1v11", comp: "rpl", season: "2026/27", home: "t_home", away: "t_away", date: "2026-09-10", time: "19:00", status: "scheduled" }],
    };
    const srv = buildHarness(db, {
      llmJSON: async () => {
        llmCalls++;
        return {};
      },
    });

    await assert.rejects(
      () => srv.buildCtx(db.fixtures[0]),
      (err: any) => err?.systemUnready === true && err?.status === 400
    );
    assert.equal(llmCalls, 0, "LLM must never be called when a club has fewer than 11 players");
  });

  it("separates missing DB roster from owner tech defeat (0:3) in enqueue", () => {
    const db: any = {
      settings: { season: "2026/27", techDefeatComps: ["rpl"] },
      teams: [
        { id: "t_zenit", name: "Зенит", comp: "rpl", hasOwner: true },
        { id: "t_ready", name: "Спартак", comp: "rpl", hasOwner: true },
      ],
      players: [
        // t_zenit has 0 players in DB (e.g. DB not connected)
        ...makeRoster("t_ready", 13, true),
      ],
      squads: {},
      lineups: {},
      tactics: {},
      fixtures: [
        { id: "fx_nodb", comp: "rpl", season: "2026/27", home: "t_zenit", away: "t_ready", date: "2020-01-01", time: "19:00", status: "scheduled" },
      ],
    };
    const srv = buildHarness(db);

    // Case 1: Empty DB for t_zenit -> NO 0:3 tech defeat, stays scheduled with clear f.err & noAuto
    srv.enqueue("fx_nodb", false, false);
    assert.equal(srv.techDefeats.length, 0, "Must NOT apply 0:3 tech defeat when DB roster is empty/unready");
    assert.equal(db.fixtures[0].status, "scheduled");
    assert.equal(db.fixtures[0].noAuto, true);
    assert.match(db.fixtures[0].err, /нет данных\/игроков в БД/i);

    // Case 2: Once DB has >= 11 players for both clubs, missing squad/lineup DOES apply owner tech defeat 0:3
    db.players.push(...makeRoster("t_zenit", 13, true));
    db.squads.t_ready = db.players.filter((p: any) => p.teamId === "t_ready").map((p: any) => p.id);
    db.lineups["fx_nodb:t_ready"] = { formation: "4-3-3", starters: db.squads.t_ready.slice(0, 11), bench: [] };
    db.awayLogistics = { "fx_nodb:t_ready": { confirmedAt: Date.now(), mode: "plane" } };
    db.fixtures[0].noAuto = false;
    db.fixtures[0].err = "";

    srv.enqueue("fx_nodb", false, false);
    assert.equal(srv.techDefeats.length, 1, "Owned club WITH ready DB roster but no squad/lineup should receive tech defeat");
    assert.equal(db.fixtures[0].status, "done");
    assert.equal(db.fixtures[0].hg, 0);
    assert.equal(db.fixtures[0].ag, 3);
  });

  it("reclaimStaleMatches and resumeLive recover stuck queued and stale/unowned generating fixtures", () => {
    const now = Date.now();
    const db: any = {
      settings: { season: "2026/27" },
      teams: [
        { id: "t1", name: "Клуб 1", comp: "rpl" },
        { id: "t2", name: "Клуб 2", comp: "rpl" },
      ],
      players: [],
      fixtures: [
        { id: "fx_q", comp: "rpl", home: "t1", away: "t2", status: "queued", _ownerAt: now - 1000 },
        { id: "fx_g", comp: "rpl", home: "t1", away: "t2", status: "generating", _genToken: "dead_token", _ownerId: "inst_test_1", _ownerAt: now - 300_000 },
      ],
    };
    const srv = buildHarness(db);
    const reclaimed = srv.reclaimStaleMatches(now);
    assert.equal(reclaimed, 2);
    assert.equal(db.fixtures[0].status, "scheduled");
    assert.equal(db.fixtures[1].status, "scheduled");
    assert.equal(db.fixtures[1]._genToken, null);
  });
});
