// Расширенные изолированные автотесты: КДК/Fair Play, мораль, трансляция и склонения РФ,
// расширенная статистика/Wrapped, безопасность и редактирование секретов, премии/логистика/цели и граничные кейсы.
import assert from "node:assert/strict";
import express from "express";
import {
  applyNoShowTechDefeatFine,
  computeFairPlayStandings,
  getAllClubFinesSummaries,
  getClubFinesSummary,
  processMatchFinesAndFairPlay,
  registerFinesFairPlayRoutes,
  type FinesFairPlayContext,
} from "../server_fines_fairplay.ts";
import {
  buildClubMoraleMap,
  computePlayerMood,
  hasTalkedToPlayerInWindow,
  resetPlayerMoraleOnTransfer,
  updateMoraleAfterMatch,
  type PlayerMoraleContext,
} from "../server_player_morale.ts";
import {
  auditAiMatchRepetition,
  buildDisciplinaryProfile,
  COMMENTATORS,
  diversifyMatchEvents,
  getCommentatorById,
  inflectRuClub,
  inflectRuPerson,
  pubCommentatorBooth,
  resolveMatchCommentatorBooth,
} from "../src/broadcast_engine.ts";
import {
  computeExpectedPointsPair,
  extractMatchPenaltyAttempts,
  type AdvancedStatsServerContext,
} from "../server_advanced_stats.ts";
import {
  getWrappedConfig,
  normalizePeriod,
  PERIOD_META,
} from "../server_analytics_wrapped.ts";
import { redactSensitiveText } from "../server_stability.ts";
import {
  computeRecordMaxPayout,
  getBonusPresetsForTeam,
  getCommittedBonusTotal,
  getMatchBonusLockInfo,
  type MatchBonusContext,
} from "../server_match_bonuses.ts";
import {
  buildLogisticsCatalog,
  getAwayLogisticsLockInfo,
  sanitizeSelection,
  type AwayLogisticsServerContext,
} from "../server_away_logistics.ts";
import { MIN_CLUB_BUDGET_FLOORS } from "../server_board_goals.ts";
import { type DiagnosticSuiteDef, withIsolatedServer } from "./types.ts";

function makeFinesCtx(db: any): FinesFairPlayContext {
  let seq = 1;
  return {
    getDb: () => db,
    save: () => {},
    S: () => "2026/27",
    team: (id) => (db.teams || []).find((t: any) => t.id === id) || null,
    tn: (id) => (db.teams || []).find((t: any) => t.id === id)?.name || id,
    teamLogo: () => "",
    fx: (id) => (db.fixtures || []).find((f: any) => f.id === id) || null,
    compName: (id) => String(id || "rpl").toUpperCase(),
    admin: (_req: any, _res: any, next: any) => next(),
    needClub: (req: any, _res: any, next: any) => { req.tid = "t1"; next(); },
    fail: (res, msg, code = 400) => { res.status(code).json({ ok: 0, error: msg }); },
    uid: () => `fn_${seq++}`,
    tg: () => {},
    esc: (s) => String(s ?? ""),
  };
}

function makeMoraleCtx(db: any, windowId = "2026/27_w1"): PlayerMoraleContext {
  return {
    getDb: () => db,
    save: () => {},
    S: () => "2026/27",
    team: (id) => (db.teams || []).find((t: any) => t.id === id) || null,
    tn: (id) => (db.teams || []).find((t: any) => t.id === id)?.name || id,
    player: (id) => (db.players || []).find((p: any) => p.id === id) || null,
    squadOf: (tid) => (db.players || []).filter((p: any) => p.teamId === tid),
    rosterOf: (tid) => (db.players || []).filter((p: any) => p.teamId === tid),
    getMatch: () => null,
    table: () => db.leagueTable || [],
    ageOfPlayer: () => 24,
    isAvail: (p) => p?.available !== false,
    getCoachForTeam: () => ({ name: "Тренер", temperament: "Спокойный" }),
    getTransferWindowState: () => ({ windowId, isOpen: true }),
    needClub: (_req: any, _res: any, next: any) => next(),
    fail: () => {},
    cleanTxt: (v) => String(v || "").trim(),
    compName: (id) => String(id || "rpl").toUpperCase(),
  };
}

function makeBonusCtx(db: any): MatchBonusContext {
  return {
    getDb: () => db,
    save: () => {},
    S: () => "2026/27",
    uid: () => "b_1",
    team: (id) => (db.teams || []).find((t: any) => t.id === id) || null,
    tn: (id) => (db.teams || []).find((t: any) => t.id === id)?.name || id,
    player: (id) => (db.players || []).find((p: any) => p.id === id) || null,
    squadOf: (tid) => (db.players || []).filter((p: any) => p.teamId === tid),
    loanPoolFor: () => [],
    fx: (id) => (db.fixtures || []).find((f: any) => f.id === id) || null,
    isIntraSquad: () => false,
    realAt: (f: any) => new Date(`${f?.realDate || f?.date || "2099-09-10"}T${f?.realTime || f?.time || "19:00"}:00Z`),
    compName: () => "РПЛ",
    tg: () => {},
    needClub: (_req: any, _res: any, next: any) => next(),
    fail: (res: any, msg: string, code = 400) => res.status(code).json({ ok: 0, error: msg }),
  };
}

export function buildExtendedModuleSuites(appCtx: any): DiagnosticSuiteDef[] {
  return [
    {
      id: "fines_fairplay",
      title: "КДК, штрафы и таблица Fair Play",
      description: "Пропуск товарняков, штрафы за пиротехнику, дедупликация, неявка 0:3, исключение отменённых штрафов и API Fair Play.",
      checks: [
        {
          name: "Товарищеские, внутриклубные, сборные и турнирные матчи не штрафуются",
          run: () => {
            const db: any = { teams: [{ id: "t1", name: "К1", comp: "rpl" }, { id: "t2", name: "К2", comp: "rpl" }], fixtures: [] };
            const ctx = makeFinesCtx(db);
            for (const comp of ["friendly_match", "intra", "national", "national_u21", "tournament_abc"]) {
              processMatchFinesAndFairPlay(ctx, { id: `fx_${comp}`, comp, home: "t1", away: "t2" }, {
                events: [{ type: "crowd", team: "home", text: "Файеры и пиротехника на трибунах" }],
              });
            }
            assert.equal((db.clubFines || []).length, 0);
          },
        },
        {
          name: "Штраф за пиротехнику начисляется один раз (дедупликация по fixture.id)",
          run: () => {
            const db: any = {
              teams: [{ id: "t1", name: "Спартак", comp: "rpl", budget: 5_000_000 }, { id: "t2", name: "ЦСКА", comp: "rpl", budget: 5_000_000 }],
              fixtures: [],
            };
            const ctx = makeFinesCtx(db);
            const fx = { id: "fx_pyro_1", comp: "rpl", season: "2026/27", home: "t1", away: "t2", status: "done" };
            const match = { events: [{ type: "crowd", team: "home", text: "Фанаты зажгли пиротехнику и файеры" }] };
            processMatchFinesAndFairPlay(ctx, fx, match);
            const firstCount = (db.clubFines || []).length;
            assert.ok(firstCount >= 1, "Ожидался штраф за пиротехнику");
            processMatchFinesAndFairPlay(ctx, fx, match);
            assert.equal(db.clubFines.length, firstCount, "Повторная обработка матча не должна дублировать штраф");
          },
        },
        {
          name: "Неявка (отсутствие выезда) выписывает штраф no_show без дублирования",
          run: () => {
            const db: any = {
              teams: [{ id: "t1", name: "Гость", comp: "rpl", budget: 5_000_000 }, { id: "t2", name: "Хозяин", comp: "rpl", budget: 5_000_000 }],
              fixtures: [],
            };
            const ctx = makeFinesCtx(db);
            const fx = { id: "fx_ns_1", comp: "rpl", home: "t2", away: "t1" };
            const r1 = applyNoShowTechDefeatFine(ctx, fx, "t1", ["Не организован выезд"]);
            assert.ok(r1.amount > 0 && r1.fine?.category === "no_show");
            const r2 = applyNoShowTechDefeatFine(ctx, fx, "t1", ["Не организован выезд"]);
            assert.equal(r2.amount, r1.amount);
            assert.equal(db.clubFines.length, 1);
          },
        },
        {
          name: "Таблица Fair Play исключает отменённые (revoked) штрафы",
          run: () => {
            const db: any = {
              teams: [{ id: "t1", name: "Чистый", comp: "rpl" }, { id: "t2", name: "Штрафник", comp: "rpl" }],
              fixtures: [],
              clubFines: [
                { id: "f1", season: "2026/27", teamId: "t1", comp: "rpl", category: "fans_pyro", amount: 1000, fairPlayPenalty: 5, revoked: true },
                { id: "f2", season: "2026/27", teamId: "t2", comp: "rpl", category: "fans_pyro", amount: 1000, fairPlayPenalty: 5, revoked: false },
              ],
            };
            const rows = computeFairPlayStandings(makeFinesCtx(db), "rpl", "2026/27");
            assert.equal(rows.length, 2);
            assert.equal(rows[0].teamId, "t1");
            assert.equal(rows[0].finesCount, 0);
            assert.equal(rows[1].finesCount, 1);
          },
        },
        {
          name: "Сводки getClubFinesSummary и getAllClubFinesSummaries согласованы",
          run: () => {
            const db: any = {
              teams: [{ id: "t1", name: "Клуб 1", comp: "rpl" }, { id: "t2", name: "Клуб 2", comp: "rpl" }],
              fixtures: [],
              clubFines: [
                { id: "f1", season: "2026/27", teamId: "t1", comp: "rpl", category: "fans_pyro", amount: 2500, fairPlayPenalty: 2, revoked: false },
                { id: "f2", season: "2026/27", teamId: "t1", comp: "rpl", category: "other", amount: 1000, fairPlayPenalty: 1, revoked: true },
              ],
            };
            const ctx = makeFinesCtx(db);
            const single = getClubFinesSummary(ctx, "t1");
            const all = getAllClubFinesSummaries(ctx, "2026/27");
            assert.equal(single.totalFinedEur, all.get("t1")?.totalFinedEur);
            assert.equal(single.finesCount, 1);
          },
        },
        {
          name: "Изолированный GET /api/fines/fair-play возвращает 200 и массив standings",
          run: async () => {
            const db: any = {
              teams: [{ id: "t1", name: "Спартак", comp: "rpl" }],
              fixtures: [],
              clubFines: [],
            };
            const app = express();
            registerFinesFairPlayRoutes(app, makeFinesCtx(db));
            await withIsolatedServer(app, async (base) => {
              const r = await fetch(`${base}/api/fines/fair-play`);
              assert.equal(r.status, 200);
              const data: any = await r.json();
              assert.ok(Array.isArray(data.standings));
            });
          },
        },
      ],
    },
    {
      id: "morale_engine",
      title: "Мораль и настроение игроков",
      description: "Свободный агент, влияние голов/поражений, беседы в окне, сброс при трансфере и границы 0–100 без NaN.",
      checks: [
        {
          name: "Свободный агент получает спокойное настроение (score 60, wantsToLeave=false)",
          run: () => {
            const mood = computePlayerMood(makeMoraleCtx({ teams: [], players: [] }), { id: "fa1", name: "Свободный", teamId: null });
            assert.equal(mood.code, "calm");
            assert.equal(mood.score, 60);
            assert.equal(mood.wantsToLeave, false);
          },
        },
        {
          name: "Карта морали состава возвращает валидные оценки 0–100 без NaN",
          run: () => {
            const db: any = {
              teams: [{ id: "t1", name: "Тест", comp: "rpl" }],
              players: [
                { id: "p1", name: "Игрок 1", teamId: "t1", pos: "ЦФ", available: true },
                { id: "p2", name: "Игрок 2", teamId: "t1", pos: "ЦЗ", available: true },
              ],
              fixtures: [],
              playerMorale: { p1: { talkDelta: 20, matchDelta: 10 }, p2: { talkDelta: -40, matchDelta: -20 } },
            };
            const map = buildClubMoraleMap(makeMoraleCtx(db), "t1");
            for (const pid of ["p1", "p2"]) {
              assert.ok(Number.isFinite(map[pid].score));
              assert.ok(map[pid].score >= 0 && map[pid].score <= 100);
            }
            assert.ok(map.p1.score > map.p2.score);
          },
        },
        {
          name: "hasTalkedToPlayerInWindow привязан к конкретному трансферному окну",
          run: () => {
            const db: any = { playerTalks: { "2026/27_w1": { "t1:p1": { topic: "playing_time" } } } };
            assert.ok(hasTalkedToPlayerInWindow(db, "t1", "p1", "2026/27_w1"));
            assert.equal(hasTalkedToPlayerInWindow(db, "t1", "p1", "2026/27_w2"), null);
            assert.equal(hasTalkedToPlayerInWindow(db, "t2", "p1", "2026/27_w1"), null);
          },
        },
        {
          name: "resetPlayerMoraleOnTransfer сбрасывает трение с тренером и обиды",
          run: () => {
            const db: any = { playerMorale: { p1: { talkDelta: -30, matchDelta: -15, coachFriction: 85, leaveBias: 40 } } };
            resetPlayerMoraleOnTransfer(db, "p1");
            assert.equal(db.playerMorale.p1.coachFriction, 0);
            assert.equal(db.playerMorale.p1.matchDelta, 0);
            assert.ok(db.playerMorale.p1.talkDelta > 0);
            assert.ok(db.playerMorale.p1.leaveBias < 0);
          },
        },
        {
          name: "updateMoraleAfterMatch безопасно работает на минимальной статистике",
          run: () => {
            const db: any = {
              teams: [{ id: "t1", name: "К1", comp: "rpl" }, { id: "t2", name: "К2", comp: "rpl" }],
              players: [{ id: "p1", name: "Игрок 1", teamId: "t1", pos: "ЦФ", available: true }],
              fixtures: [],
              playerMorale: {},
            };
            const ctx = makeMoraleCtx(db);
            updateMoraleAfterMatch(ctx, { id: "fx_m1", comp: "rpl", home: "t1", away: "t2", hg: 3, ag: 0, st: { players: { p1: { min: 90, g: 2 } } } }, { ratings: [{ playerId: "p1", rating: 8.5 }], events: [], ctx: { lineup: { home: { starters: ["p1"], bench: [] }, away: { starters: [], bench: [] } } } });
            assert.ok(Number.isFinite(db.playerMorale.p1?.matchDelta ?? 0));
          },
        },
        {
          name: "Высокое недовольство (coachFriction + negative deltas) снижает балл морали",
          run: () => {
            const db: any = {
              teams: [{ id: "t1", name: "Тест", comp: "rpl" }],
              players: [
                { id: "p_ok", name: "Ок", teamId: "t1", pos: "ЦП", available: true },
                { id: "p_bad", name: "Конфликт", teamId: "t1", pos: "ЦП", available: true },
              ],
              playerMorale: { p_bad: { talkDelta: -25, coachFriction: 80, leaveBias: 20 } },
              fixtures: [],
            };
            const ctx = makeMoraleCtx(db);
            assert.ok(computePlayerMood(ctx, db.players[0]).score > computePlayerMood(ctx, db.players[1]).score + 10);
          },
        },
      ],
    },
    {
      id: "broadcast_ru",
      title: "Трансляция, комментаторы и склонения РФ",
      description: "Падежи имён/клубов, уникальность пула комментаторов, эскалация дерби/финала и аудит повторов текста ИИ.",
      checks: [
        {
          name: "Склонение русских имён и фамилий по падежам (муж. и жен.)",
          run: () => {
            assert.equal(inflectRuPerson("Иван Петров", "gen"), "Ивана Петрова");
            assert.equal(inflectRuPerson("Иван Петров", "dat"), "Ивану Петрову");
            assert.equal(inflectRuPerson("Иван Петров", "inst"), "Иваном Петровым");
            const fem = inflectRuPerson("Анна Смирнова", "gen");
            assert.ok(fem.includes("Анн"), `Неожиданное склонение: ${fem}`);
          },
        },
        {
          name: "Склонение названий клубов (исключения и обычные формы)",
          run: () => {
            assert.equal(inflectRuClub("Крылья Советов", "gen"), "Крыльев Советов");
            assert.equal(inflectRuClub("Динамо Москва", "gen"), "московского «Динамо»");
            assert.equal(inflectRuClub("ЦСКА", "dat"), "ЦСКА");
            assert.equal(inflectRuClub("Пари НН", "gen"), "«Пари НН»");
            assert.equal(inflectRuClub("Тюмень", "gen"), "«Тюмени»");
          },
        },
        {
          name: "Пул COMMENTATORS не пуст, ID уникальны, getCommentatorById безопасен",
          run: () => {
            assert.ok(Array.isArray(COMMENTATORS) && COMMENTATORS.length >= 5);
            const ids = COMMENTATORS.map((c) => c.id);
            assert.equal(new Set(ids).size, ids.length, "Найдены дубли ID комментаторов");
            assert.equal(getCommentatorById(ids[0])?.id, ids[0]);
            assert.equal(getCommentatorById("__no_such_commentator__"), null);
          },
        },
        {
          name: "resolveMatchCommentatorBooth и pubCommentatorBooth работают для дерби и ручного выбора",
          run: () => {
            const autoBooth = resolveMatchCommentatorBooth({ comp: "rpl" }, { homeName: "Спартак", awayName: "ЦСКА", derby: true });
            assert.ok(autoBooth.lead && autoBooth.label);
            const pub = pubCommentatorBooth(autoBooth);
            assert.ok(pub.id && pub.name && pub.label);
            const manual = resolveMatchCommentatorBooth({ commentatorId: COMMENTATORS[0].id, coCommentatorId: "none" }, {});
            assert.equal(manual.manual, true);
            assert.equal(manual.co, null);
          },
        },
        {
          name: "buildDisciplinaryProfile повышает накал в дерби и финале по сравнению с обычным матчем",
          run: () => {
            const baseCtx = { refereeCrew: { head: { name: "Арбитр", matches: 10, yellows: 30, reds: 0 } }, sides: { home: { name: "А" }, away: { name: "Б" } } };
            const calm = buildDisciplinaryProfile(baseCtx, false, false, false);
            const derby = buildDisciplinaryProfile(baseCtx, true, true, true);
            assert.ok(derby.yellowOnFoulProb >= calm.yellowOnFoulProb);
            assert.ok(derby.staffBenchCardProb >= calm.staffBenchCardProb);
          },
        },
        {
          name: "auditAiMatchRepetition не падает на коротком и повторяющемся массиве событий",
          run: () => {
            assert.deepEqual(auditAiMatchRepetition([], [], {}), []);
            const rep = Array.from({ length: 8 }, (_, i) => ({ min: i + 1, type: "shot", team: "home", text: "Удар по воротам прямо в руки вратарю" }));
            const issues = auditAiMatchRepetition(rep, rep, {});
            assert.ok(Array.isArray(issues));
          },
        },
        {
          name: "diversifyMatchEvents сохраняет количество событий и не ломает структуру",
          run: () => {
            const evs = [
              { min: 1, type: "kickoff", team: "none", text: "Стартовый свисток" },
              { min: 5, type: "shot", team: "home", text: "Мощный удар из-за штрафной" },
              { min: 12, type: "save", team: "away", text: "Голкипер тащит мяч из девятки" },
            ];
            const out = diversifyMatchEvents(evs, [], {});
            assert.equal(out.length, evs.length);
            assert.equal(out[0].type, "kickoff");
          },
        },
      ],
    },
    {
      id: "advanced_stats_wrapped",
      title: "Расширенная статистика (xPts/пенальти) и Wrapped",
      description: "Пуассоновские вероятности xPts, пенальти, защита от NaN, периоды и валидация настроек Wrapped.",
      checks: [
        {
          name: "computeExpectedPointsPair: сумма вероятностей ≈ 1 для равного и перекошенного xG",
          run: () => {
            const eq = computeExpectedPointsPair(1.2, 1.2);
            assert.ok(Math.abs(eq.pHomeWin + eq.pDraw + eq.pAwayWin - 1) < 0.02);
            assert.ok(Math.abs(eq.pHomeWin - eq.pAwayWin) < 0.01);
            const skew = computeExpectedPointsPair(3.0, 0.2);
            assert.ok(Math.abs(skew.pHomeWin + skew.pDraw + skew.pAwayWin - 1) < 0.02);
            assert.ok(skew.pHomeWin > 0.85);
          },
        },
        {
          name: "Пороги xPts: ничья (1/1) при |ΔxG| < 0.2 и победа (3/0) при |ΔxG| >= 0.2",
          run: () => {
            const draw = computeExpectedPointsPair(1.15, 1.0);
            assert.equal(draw.homeXPts, 1);
            assert.equal(draw.awayXPts, 1);
            const winH = computeExpectedPointsPair(1.5, 1.0);
            assert.equal(winH.homeXPts, 3);
            assert.equal(winH.awayXPts, 0);
            const winA = computeExpectedPointsPair(0.8, 1.4);
            assert.equal(winA.homeXPts, 0);
            assert.equal(winA.awayXPts, 3);
          },
        },
        {
          name: "computeExpectedPointsPair безопасно обрабатывает отрицательные и NaN значения xG",
          run: () => {
            const res = computeExpectedPointsPair(Number.NaN, -5);
            assert.ok(Number.isFinite(res.pHomeWin) && Number.isFinite(res.pDraw) && Number.isFinite(res.pAwayWin));
          },
        },
        {
          name: "extractMatchPenaltyAttempts игнорирует техпоражения и пустые матчи",
          run: () => {
            const ctx: AdvancedStatsServerContext = {
              getDb: () => ({ players: [], fixtures: [], teams: [] }),
              S: () => "2026/27",
              team: () => null,
              tn: (id) => id,
              teamLogo: () => "",
              player: () => null,
              compOf: (id) => ({ id, type: "league", name: id }),
              compName: (id) => String(id || "rpl"),
              roundLabel: () => "Тур 1",
              isIntraSquad: () => false,
              isClosedFriendly: () => false,
              canViewFixture: () => true,
              ensureMatches: async () => {},
              getMatch: () => null,
              findStadiumById: () => null,
              findStadiumForTeam: () => null,
              resolveFixtureStadiumId: () => "",
              extractVarEpisodesFromEvents: () => ({ varCheckEvents: 0, varEpisodes: 0, varOverturns: 0, varConfirmations: 0 }),
              fail: (res, msg, code = 400) => res.status(code).json({ ok: 0, error: msg }),
            };
            assert.deepEqual(extractMatchPenaltyAttempts(ctx, { id: "f1", tech: { home: ["x"] } }, { events: [{ type: "goal", text: "Пенальти" }] }), []);
            assert.deepEqual(extractMatchPenaltyAttempts(ctx, { id: "f2" }, { events: [] }), []);
          },
        },
        {
          name: "normalizePeriod поддерживает все сезоны года и безопасно сбрасывает мусор в year",
          run: () => {
            for (const p of ["year", "winter", "spring", "summer", "autumn"] as const) {
              assert.equal(normalizePeriod(p), p);
            }
            assert.equal(normalizePeriod("SUMMER"), "summer");
            assert.equal(normalizePeriod("invalid_period"), "year");
            assert.equal(normalizePeriod(null), "year");
          },
        },
        {
          name: "getWrappedConfig ограничивает год (2024–2035) и обрезает customMessage до 240 символов",
          run: () => {
            const cfg = getWrappedConfig({ settings: { wrappedConfig: { enabled: true, activePeriod: "winter", year: 1999, customMessage: "A".repeat(400) } } });
            assert.equal(cfg.enabled, true);
            assert.equal(cfg.activePeriod, "winter");
            assert.ok(cfg.year >= 2024 && cfg.year <= 2035);
            assert.equal(cfg.customMessage.length, 240);
          },
        },
        {
          name: "PERIOD_META содержит непустые заголовки для всех 5 периодов Wrapped",
          run: () => {
            for (const p of ["year", "winter", "spring", "summer", "autumn"] as const) {
              assert.ok(PERIOD_META[p]?.title && PERIOD_META[p]?.shortTitle);
            }
          },
        },
      ],
    },
    {
      id: "stability_security",
      title: "Стабильность и маскирование секретов",
      description: "redactSensitiveText скрывает ключи Gemini/OpenAI, токены Telegram, пароли БД, Bearer-токены и коды входа в логах.",
      checks: [
        {
          name: "Маскирование строк подключения PostgreSQL",
          run: () => {
            const out = redactSensitiveText("DB err postgresql://admin:SuperSecretPass@db.internal:5432/vrpl");
            assert.ok(!out.includes("SuperSecretPass"));
            assert.ok(out.includes("[REDACTED]"));
          },
        },
        {
          name: "Маскирование API-ключей AIza* (Gemini) и sk-* (OpenAI/Mistral)",
          run: () => {
            const out = redactSensitiveText("key=AIzaSyAbCdEfGhIjKlMnOpQrStUvWxYz1234 other=sk-1234567890abcdef123456");
            assert.ok(!out.includes("AIzaSyAbCdEfGhIjKlMnOpQrStUvWxYz1234"));
            assert.ok(!out.includes("sk-1234567890abcdef123456"));
          },
        },
        {
          name: "Маскирование токена Telegram-бота",
          run: () => {
            const out = redactSensitiveText("https://api.telegram.org/bot7123456789:AAHfakeSecretTokenValue123456/getMe");
            assert.ok(!out.includes("AAHfakeSecretTokenValue123456"));
            assert.ok(out.includes("[BOT_TOKEN_REDACTED]"));
          },
        },
        {
          name: "Маскирование Bearer-токенов и 8-символьных кодов входа XXXX-XXXX",
          run: () => {
            const out = redactSensitiveText("Authorization: Bearer eyJhbGciOiJIUzI1NiJ9.payload token AB12-CD34");
            assert.ok(!out.includes("eyJhbGciOiJIUzI1NiJ9"));
            assert.ok(!out.includes("AB12-CD34"));
            assert.ok(out.includes("[CODE]"));
            assert.ok(out.includes("Bearer [REDACTED]"));
          },
        },
        {
          name: "Маскирование секретных JSON-полей (password, secret, token, apiKey, x-code)",
          run: () => {
            const out = redactSensitiveText('{"password":"mySecret123","apiKey":"abcde12345","x-code":"9999-8888"}');
            assert.ok(!out.includes("mySecret123"));
            assert.ok(!out.includes("abcde12345"));
            assert.ok(!out.includes("9999-8888"));
          },
        },
        {
          name: "Ограничение длины строки maxLen с многоточием",
          run: () => {
            const out = redactSensitiveText("x".repeat(200), 50);
            assert.equal(out.length, 51);
            assert.ok(out.endsWith("…"));
          },
        },
        {
          name: "Безопасная обработка null, undefined и пустой строки",
          run: () => {
            assert.equal(redactSensitiveText(null), "");
            assert.equal(redactSensitiveText(undefined), "");
            assert.equal(redactSensitiveText(""), "");
          },
        },
      ],
    },
    {
      id: "bonuses_logistics_goals",
      title: "Премии, дедлайны выездов и лимиты бюджета",
      description: "Расчёт максимальных премий, резерв под запланированные матчи, замки за 10/60 минут, санитайзер логистики и полы бюджета.",
      checks: [
        {
          name: "computeRecordMaxPayout суммирует командную премию (если enabled) и личные бонусы",
          run: () => {
            assert.equal(computeRecordMaxPayout({ enabled: true, condition: "win", amount: 100_000 }, [{ playerId: "p1", condition: "goal", amount: 25_000 } as any]), 125_000);
            assert.equal(computeRecordMaxPayout({ enabled: false, condition: "win", amount: 100_000 }, [{ playerId: "p1", condition: "goal", amount: 25_000 } as any]), 25_000);
          },
        },
        {
          name: "getCommittedBonusTotal учитывает только невыплаченные премии на scheduled-матчи",
          run: () => {
            const db: any = {
              teams: [{ id: "t1", name: "К1", comp: "rpl" }],
              players: [],
              fixtures: [
                { id: "fx_open", status: "scheduled" },
                { id: "fx_done", status: "done" },
              ],
              matchBonuses: {
                "fx_open:t1": { fixtureId: "fx_open", teamId: "t1", settled: false, maxPotentialPayout: 150_000 },
                "fx_done:t1": { fixtureId: "fx_done", teamId: "t1", settled: false, maxPotentialPayout: 900_000 },
              },
            };
            assert.equal(getCommittedBonusTotal(makeBonusCtx(db), "t1"), 150_000);
            assert.equal(getCommittedBonusTotal(makeBonusCtx(db), "t1", "fx_open"), 0);
          },
        },
        {
          name: "Замок премий (10 минут до начала) корректно блокирует и открывает матч",
          run: () => {
            const fx = { id: "fx1", status: "scheduled", realDate: "2026-09-10", realTime: "19:00" };
            const ctx = makeBonusCtx({ teams: [], players: [], fixtures: [fx] });
            const kickoff = new Date("2026-09-10T19:00:00Z").getTime();
            assert.equal(getMatchBonusLockInfo(ctx, fx, kickoff - 30 * 60_000).locked, false);
            assert.equal(getMatchBonusLockInfo(ctx, fx, kickoff - 5 * 60_000).locked, true);
          },
        },
        {
          name: "Замок выездной логистики (60 минут до начала) корректно блокирует изменения",
          run: () => {
            const fx = { id: "fx1", status: "scheduled", realDate: "2026-09-10", realTime: "19:00" };
            const logCtx: AwayLogisticsServerContext = {
              getDb: () => ({ teams: [], fixtures: [fx] }),
              save: () => {}, S: () => "2026/27", uid: () => "l1",
              team: () => null, tn: (id) => id, teamLogo: () => "", fx: () => fx, pubFx: (x) => x,
              isIntraSquad: () => false, isFinalMatch: () => false,
              realAt: () => new Date("2026-09-10T19:00:00Z"),
              compName: () => "РПЛ", isClubOwned: () => true,
              needClub: (_req: any, _res: any, next: any) => next(), fail: () => {}, hasLLM: () => false,
            };
            const kickoff = new Date("2026-09-10T19:00:00Z").getTime();
            assert.equal(getAwayLogisticsLockInfo(logCtx, fx, kickoff - 90 * 60_000).locked, false);
            assert.equal(getAwayLogisticsLockInfo(logCtx, fx, kickoff - 45 * 60_000).locked, true);
          },
        },
        {
          name: "buildLogisticsCatalog и sanitizeSelection отклоняют поддельные ID опций",
          run: () => {
            const db: any = {
              teams: [
                { id: "t1", name: "Спартак", city: "Москва", comp: "rpl", lat: 55.75, lon: 37.62 },
                { id: "t2", name: "Зенит", city: "Санкт-Петербург", comp: "rpl", lat: 59.95, lon: 30.32 },
              ],
              fixtures: [{ id: "fx1", comp: "rpl", home: "t2", away: "t1", realDate: "2099-09-10", realTime: "19:00", status: "scheduled" }],
            };
            const logCtx: AwayLogisticsServerContext = {
              getDb: () => db, save: () => {}, S: () => "2026/27", uid: () => "l1",
              team: (id) => db.teams.find((t: any) => t.id === id) || null,
              tn: (id) => db.teams.find((t: any) => t.id === id)?.name || id,
              teamLogo: () => "", fx: () => db.fixtures[0], pubFx: (x) => x,
              isIntraSquad: () => false, isFinalMatch: () => false,
              realAt: () => new Date("2099-09-10T19:00:00Z"),
              compName: () => "РПЛ", isClubOwned: () => true,
              needClub: (_req: any, _res: any, next: any) => next(), fail: () => {}, hasLLM: () => false,
            };
            const cat = buildLogisticsCatalog(logCtx, db.fixtures[0], "t1");
            const clean = sanitizeSelection(cat, { transport: "__hacked__" as any, hotel: "__fake__" as any });
            assert.ok(cat.transportOptions.some((o) => o.id === clean.transport));
            assert.ok(cat.hotelOptions.some((o) => o.id === clean.hotel));
          },
        },
        {
          name: "Пресеты премий getBonusPresetsForTeam не пусты для РПЛ и ФНЛ",
          run: () => {
            const rpl = getBonusPresetsForTeam("rpl");
            const fnl = getBonusPresetsForTeam("fnl");
            assert.ok(Array.isArray(rpl.teamPresets) && rpl.teamPresets.length >= 1);
            assert.ok(Array.isArray(rpl.playerPresets) && rpl.playerPresets.length >= 1);
            assert.ok(Array.isArray(fnl.teamPresets) && fnl.teamPresets.length >= 1);
            assert.ok(rpl.minTeam > 0 && rpl.minPlayer > 0);
          },
        },
        {
          name: "MIN_CLUB_BUDGET_FLOORS содержит конечные положительные пороги для топ-клубов",
          run: () => {
            assert.ok(MIN_CLUB_BUDGET_FLOORS["Зенит"] > 0 && Number.isFinite(MIN_CLUB_BUDGET_FLOORS["Зенит"]));
            assert.ok(MIN_CLUB_BUDGET_FLOORS["Спартак"] > 0 && Number.isFinite(MIN_CLUB_BUDGET_FLOORS["Спартак"]));
            assert.ok(Object.keys(MIN_CLUB_BUDGET_FLOORS).length >= 10);
          },
        },
      ],
    },
    {
      id: "edge_cases",
      title: "Граничные кейсы парсера, схем и аренд",
      description: "Защита Transfermarkt-парсера от мусора/XSS, все популярные схемы по 11 слотов, високосный год и нестандартные правила замен.",
      checks: [
        {
          name: "Парсер Transfermarkt не падает на битом HTML и строках со script-тегами",
          run: () => {
            const res = appCtx.parseTransfermarktPastedText("<script>alert(1)</script><div>broken table <tr><td></td>");
            assert.ok(Array.isArray(res.players));
            assert.equal(typeof res.clubName, "string");
          },
        },
        {
          name: "Популярные тактические схемы (4-4-2, 3-5-2, 4-2-3-1, 5-3-2) дают ровно 11 слотов с ВР",
          run: () => {
            for (const fm of ["4-4-2", "3-5-2", "4-2-3-1", "5-3-2"]) {
              const slots = appCtx.formationSlots(fm);
              assert.equal(slots.length, 11, `Схема ${fm} должна давать 11 слотов`);
              assert.equal(slots[0], "ВР", `Первый слот ${fm} должен быть ВР`);
            }
          },
        },
        {
          name: "Неизвестная схема безопасно откатывается на 11 слотов с вратарём",
          run: () => {
            const slots = appCtx.formationSlots("9-9-9-invalid");
            assert.equal(slots.length, 11);
            assert.equal(slots[0], "ВР");
          },
        },
        {
          name: "normalizeLoanUntil корректно фильтрует невозможные даты и принимает високосный 2028-02-29",
          run: () => {
            assert.equal(appCtx.normalizeLoanUntil("2028-02-29"), "2028-02-29");
            assert.equal(appCtx.normalizeLoanUntil("2027-02-29"), null);
            assert.equal(appCtx.normalizeLoanUntil("2026-13-45"), null);
          },
        },
        {
          name: "evaluatePositionFit всегда даёт неотрицательную стоимость с минимумом на родной позиции",
          run: () => {
            const own = appCtx.evaluatePositionFit({ pos: "ЛВ", altPositions: ["ПВ", "ЦФ"] }, "ЛВ");
            const alt = appCtx.evaluatePositionFit({ pos: "ЛВ", altPositions: ["ПВ", "ЦФ"] }, "ЦФ");
            const bad = appCtx.evaluatePositionFit({ pos: "ЛВ", altPositions: ["ПВ", "ЦФ"] }, "ВР");
            assert.equal(own.cost, 0);
            assert.ok(alt.cost > 0 && bad.cost > alt.cost);
          },
        },
        {
          name: "resolveMatchSubRules: Кубок и Суперкубок по умолчанию используют 5 замен / 3 окна",
          run: () => {
            for (const comp of ["cup", "supercup", "fnl"]) {
              const r = appCtx.resolveMatchSubRules({ comp });
              assert.equal(r.maxSubs, 5, `${comp}: ожидалось 5 замен`);
              assert.equal(r.maxWindows, 3, `${comp}: ожидалось 3 окна`);
            }
          },
        },
      ],
    },
  ];
}
