// Встроенные автотесты и дымовые проверки API для вкладки «Автотесты» в админке.
import assert from "node:assert/strict";
import type { Express, Request, Response } from "express";
import {
  buildClubBankSummary,
  classifyTxCategory,
  type ClubBankContext,
} from "./server_club_bank.ts";
import { buildSocialAndAlertSuites } from "./server_diagnostics/social_and_alerts.ts";
import { buildEngineAndRegressionSuites } from "./server_diagnostics/engine_and_regression.ts";
import { buildExtendedModuleSuites } from "./server_diagnostics/extended_modules.ts";
import { buildExtendedApiAndDataSuites } from "./server_diagnostics/extended_api_and_data.ts";
import type {
  DiagnosticCheckResult,
  DiagnosticSuiteDef,
  DiagnosticSuiteResult,
} from "./server_diagnostics/types.ts";

export type { DiagnosticCheckResult, DiagnosticSuiteResult };

type SuiteDef = DiagnosticSuiteDef;

async function fetchJson(baseUrl: string, path: string, init?: RequestInit) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const res = await fetch(`${baseUrl}${path}`, { ...init, signal: controller.signal });
    const text = await res.text();
    let json: any = null;
    try {
      json = JSON.parse(text);
    } catch {
      json = null;
    }
    return { status: res.status, text, json };
  } finally {
    clearTimeout(timer);
  }
}

function buildSuites(ctx: any): SuiteDef[] {
  const publicEndpoints = [
    "/api/state",
    "/api/table/rpl",
    "/api/table/fnl",
    "/api/fixtures",
    "/api/cup/structure",
    "/api/stadiums",
    "/api/transfers",
    "/api/foreign-offers",
    "/api/free-agents",
    "/api/commentators",
    "/api/tournaments",
    "/api/national",
    "/api/media_cup/structure",
    "/api/draw/data",
    "/api/leaders",
    "/api/derbies",
    "/api/weather/cities",
    "/api/presence/stats",
    "/api/regulations",
    "/api/players/search?q=а",
    "/api/coaches/search?q=а",
  ];

  const protectedGets = [
    "/api/club",
    "/api/admin/overview",
    "/api/admin/telegram/recipients",
    "/api/admin/ai-status",
    "/api/admin/ai-queue",
    "/api/admin/transfer-requests",
    "/api/admin/referees",
    "/api/admin/budgets",
    "/api/admin/coaches",
    "/api/admin/friendly-requests",
    "/api/admin/diagnostics/suites",
  ];

  return [
    {
      id: "standings",
      title: "Таблицы и сезоны",
      description: "Расчёт прошлого сезона, список сезонов, математика очков и сортировка турнирной таблицы.",
      checks: [
        {
          name: "Корректный расчёт предыдущего сезона",
          run: () => {
            assert.equal(ctx.getPreviousSeason("2026/27"), "2025/26");
            assert.equal(ctx.getPreviousSeason("2027/28"), "2026/27");
          },
        },
        {
          name: "Список доступных сезонов не пуст",
          run: () => {
            const seasons = ctx.getAvailableSeasons();
            assert.ok(Array.isArray(seasons) && seasons.length >= 1, "Ожидался непустой массив сезонов");
          },
        },
        {
          name: "Сортировка таблицы РПЛ и целостность И/В/Н/П/О",
          run: () => {
            const seasons = ctx.getAvailableSeasons();
            const rows = ctx.getTableForSeason("rpl", seasons[0] || "2026/27");
            assert.ok(Array.isArray(rows) && rows.length > 0, "Таблица РПЛ пуста");
            for (let i = 0; i < rows.length; i++) {
              const r: any = rows[i];
              assert.equal(r.p, r.w + r.d + r.l, `Несовпадение матчей у ${r.name}`);
              assert.equal(r.pts, r.w * 3 + r.d, `Несовпадение очков у ${r.name}`);
              if (i > 0) {
                const prev: any = rows[i - 1];
                assert.ok(
                  prev.pts > r.pts ||
                    (prev.pts === r.pts && prev.gf - prev.ga > r.gf - r.ga) ||
                    (prev.pts === r.pts && prev.gf - prev.ga === r.gf - r.ga && prev.gf >= r.gf),
                  `Нарушен порядок сортировки: ${prev.name} и ${r.name}`
                );
              }
            }
          },
        },
      ],
    },
    {
      id: "cup",
      title: "Кубок и Суперкубок",
      description: "Определение участников и арены Суперкубка, безопасный поиск обладателя Кубка.",
      checks: [
        {
          name: "Два разных участника Суперкубка",
          run: () => {
            const sc = ctx.determineSuperCupTeams("2026/27");
            assert.ok(sc.homeId && sc.awayId, "Не определены участники");
            assert.notEqual(sc.homeId, sc.awayId, "Участники совпадают");
            assert.ok(sc.homeName && sc.awayName, "Пустые названия клубов");
          },
        },
        {
          name: "Определена арена Суперкубка",
          run: () => {
            const venue = ctx.getSuperCupVenue("2026/27");
            assert.ok(venue && String(venue).trim().length > 0, "Арена Суперкубка не задана");
          },
        },
        {
          name: "Поиск обладателя Кубка без ошибок",
          run: () => {
            const winner = ctx.getCupWinnerForSeason("2025/26");
            assert.ok(winner === null || typeof winner === "string" || typeof winner === "object");
          },
        },
      ],
    },
    {
      id: "subs",
      title: "Правила замен",
      description: "Стандартный лимит 5/3, расширенные лимиты, безлимит и запрет замен в спаррингах.",
      checks: [
        {
          name: "Официальные матчи по умолчанию: 5 замен / 3 окна",
          run: () => {
            const rules = ctx.resolveMatchSubRules({ comp: "rpl" });
            assert.equal(rules.maxSubs, 5);
            assert.equal(rules.maxWindows, 3);
            assert.equal(rules.unlimitedSubs, false);
            assert.equal(rules.unlimitedWindows, false);
          },
        },
        {
          name: "Пользовательский лимит («до 8 замен в 4 окнах»)",
          run: () => {
            const rules = ctx.resolveMatchSubRules({ comp: "friendly_match", conditions: "до 8 замен в 4 окнах" });
            assert.equal(rules.maxSubs, 8);
            assert.equal(rules.maxWindows, 4);
            assert.ok(rules.maxBench >= 13, "Заявка на скамейку должна вмещать расширенный лимит");
          },
        },
        {
          name: "Безлимитные замены",
          run: () => {
            const rules = ctx.resolveMatchSubRules({ comp: "friendly_match", friendlySubFormat: "unlimited" });
            assert.equal(rules.maxSubs, null);
            assert.equal(rules.unlimitedSubs, true);
            assert.ok(rules.maxBench >= 25);
          },
        },
        {
          name: "Матч без замен (0)",
          run: () => {
            const rules = ctx.resolveMatchSubRules({ comp: "friendly_match", conditions: "без замен" });
            assert.equal(rules.maxSubs, 0);
            assert.match(rules.promptSummary, /ЗАПРЕЩЕНЫ/);
          },
        },
      ],
    },
    {
      id: "transfermarkt",
      title: "Парсер Transfermarkt",
      description: "Обработка пустого ввода и разбор HTML-таблицы состава с номерами, позициями и датой рождения.",
      checks: [
        {
          name: "Пустой ввод возвращает пустой список",
          run: () => {
            const res = ctx.parseTransfermarktPastedText("   ");
            assert.deepEqual(res.players, []);
            assert.equal(res.clubName, "");
          },
        },
        {
          name: "Разбор HTML-таблицы игроков Transfermarkt",
          run: () => {
            const html = `
              <table class="items">
                <tr class="odd">
                  <td class="zentriert"><div class="rn_nummer">10</div></td>
                  <td class="posrela">
                    <table class="inline-table">
                      <tr><td class="hauptlink"><a href="/profil/spieler/12345">Иван Петров</a></td></tr>
                      <tr><td>Атакующий полузащитник</td></tr>
                    </table>
                  </td>
                  <td class="zentriert">15.05.2001 (25)</td>
                  <td class="zentriert"><img class="flaggenrahmen" title="Россия" alt="Россия" /></td>
                </tr>
                <tr class="even">
                  <td class="zentriert"><div class="rn_nummer">1</div></td>
                  <td class="posrela">
                    <table class="inline-table">
                      <tr><td class="hauptlink"><a href="/profil/spieler/67890">Алексей Смирнов</a></td></tr>
                      <tr><td>Вратарь</td></tr>
                    </table>
                  </td>
                  <td class="zentriert">02.11.1998 (28)</td>
                  <td class="zentriert"><img class="flaggenrahmen" title="Беларусь" alt="Беларусь" /></td>
                </tr>
              </table>
            `;
            const res = ctx.parseTransfermarktPastedText(html);
            assert.equal(res.players.length, 2);
            assert.equal(res.players[0].name, "Иван Петров");
            assert.equal(res.players[0].number, 10);
            assert.ok(res.players[0].pos, "Позиция должна нормализоваться");
            assert.equal(res.players[1].name, "Алексей Смирнов");
            assert.equal(res.players[1].number, 1);
            assert.equal(res.players[1].pos, "ВР");
          },
        },
      ],
    },
    {
      id: "lineup",
      title: "Аренды, позиции и расстановка",
      description: "Нормализация и расчёт дат аренды, оценка соответствия позиции и схема 11 игроков.",
      checks: [
        {
          name: "Нормализация дат аренды (ISO / DD.MM.YYYY / мусор)",
          run: () => {
            assert.equal(ctx.normalizeLoanUntil("2027-06-30"), "2027-06-30");
            assert.equal(ctx.normalizeLoanUntil("30.06.2027"), "2027-06-30");
            assert.equal(ctx.normalizeLoanUntil("not-a-date"), null);
            assert.equal(ctx.normalizeLoanUntil(""), null);
          },
        },
        {
          name: "Расчёт срока аренды на 1 и 2 года",
          run: () => {
            assert.equal(ctx.computeLoanUntil({ season: "2026/27", baseDate: "2026-08-01" }), "2027-06-30");
            assert.equal(ctx.computeLoanUntil({ season: "2026/27", baseDate: "2026-08-01", transferType: "loan_2" }), "2028-06-30");
          },
        },
        {
          name: "Оценка соответствия основной / доп. / чужой позиции",
          run: () => {
            const exact = ctx.evaluatePositionFit({ pos: "ЦП", altPositions: ["АП"] }, "ЦП");
            const alt = ctx.evaluatePositionFit({ pos: "ЦП", altPositions: ["АП"] }, "АП");
            const wrong = ctx.evaluatePositionFit({ pos: "ВР" }, "ЦФ");
            assert.equal(exact.cost, 0);
            assert.ok(alt.cost > 0 && alt.cost < wrong.cost);
          },
        },
        {
          name: "Генерация 11 слотов схемы 4-3-3 и назначение старта",
          run: () => {
            const slots = ctx.formationSlots("4-3-3");
            assert.equal(slots.length, 11);
            assert.equal(slots[0], "ВР");
            const ids = slots.map((_: string, idx: number) => `p${idx}`);
            const posLookup = Object.fromEntries(slots.map((pos: string, idx: number) => [`p${idx}`, pos]));
            const assigned = ctx.assignFormationSlots("4-3-3", ids, undefined, posLookup);
            assert.equal(assigned.entries.length, 11);
            assert.equal(Object.keys(assigned.byPid).length, 11);
          },
        },
      ],
    },
    {
      id: "bank",
      title: "Бюджет и банк клуба",
      description: "Классификация транзакций и ограничение целей свободным балансом (на изолированных данных).",
      checks: [
        {
          name: "Классификация категорий операций",
          run: () => {
            assert.equal(classifyTxCategory({ type: "transfer_in", description: "Покупка игрока" }), "transfers");
            assert.equal(classifyTxCategory({ type: "fine_kdk", description: "Штраф КДК" }), "fines");
            assert.equal(classifyTxCategory({ type: "away_logistics", description: "Выездной перелёт" }), "logistics");
            assert.equal(classifyTxCategory({ type: "match_bonus", description: "Премия за победу" }), "bonuses");
            assert.equal(classifyTxCategory({ type: "sponsor_payout", description: "Спонсорский бонус" }), "sponsors");
          },
        },
        {
          name: "Свободный баланс после бонусов и безопасный лимит целей",
          run: () => {
            const mockDb: any = {
              budgetHistory: [
                { id: "1", teamId: "t1", amount: 5_000_000, type: "sponsor_payout", createdAt: "2026-08-01T10:00:00Z" },
                { id: "2", teamId: "t1", amount: -1_000_000, type: "transfer_out", createdAt: "2026-08-02T10:00:00Z" },
              ],
              clubBank: {
                t1: {
                  cardTheme: "vlf",
                  hideBalance: false,
                  currency: "EUR",
                  spendingLimits: { transfers: 3_000_000, logistics: 500_000, bonuses: 500_000 },
                  goals: [
                    { id: "g1", title: "Новый форвард", targetAmount: 4_000_000, savedAmount: 3_500_000, icon: "⚽", category: "transfers", createdAt: "2026-08-01" },
                  ],
                  notes: {},
                },
              },
            };
            const mockCtx: ClubBankContext = {
              getDb: () => mockDb,
              save: () => {},
              team: (id) => (id === "t1" ? { id: "t1", name: "Тест ФК", budget: 4_000_000 } : null),
              tn: () => "Тест ФК",
              compName: (id) => id,
              needClub: (_req: any, _res: any, next: any) => next(),
              fail: () => {},
              uid: () => "u1",
              getSponsorsSummary: () => ({}),
              getAwaySummary: () => ({}),
              getFinesSummary: () => ({}),
              getBonusesSummary: () => ({ committedTotal: 1_500_000 }),
            };
            const summary = buildClubBankSummary(mockCtx, "t1");
            assert.ok(summary);
            assert.equal(summary.balance, 4_000_000);
            assert.equal(summary.goals[0].savedAmount, 2_500_000);
          },
        },
      ],
    },
    {
      id: "ai_honesty",
      title: "Честность оценок и составов ИИ",
      description: "Отсутствие формульных оценок матча при недоступном ИИ и ожидание ИИ-состава у клубов без владельца.",
      checks: [
        {
          name: "computeMatchRatings возвращает rating: null и unavailable без AI-оценок",
          run: () => {
            const sampleMatch = {
              stats: {
                players: {
                  p_a: { pid: "p_a", n: "Игрок А", t: "t_home", pos: "ЦФ", g: 2, a: 0, sv: 0, tk: 1, yc: 0, rc: 0, min: 90, started: true },
                  p_b: { pid: "p_b", n: "Игрок Б", t: "t_away", pos: "ВР", g: 0, a: 0, sv: 4, tk: 0, yc: 0, rc: 0, min: 90, started: true },
                },
                teams: { home: { g: 2 }, away: { g: 0 } },
              },
            };
            const sampleFixture = { id: "fx_diag_ratings", home: "t_home", away: "t_away", hg: 2, ag: 0 };
            const rows = ctx.computeMatchRatings(sampleMatch, sampleFixture, "Хозяева", "Гости");
            assert.equal(rows.length, 2);
            for (const r of rows) {
              assert.equal(r.rating, null);
              assert.equal(r.source, "unavailable");
            }
          },
        },
        {
          name: "computeMatchRatingsWithAI не придумывает формульные оценки при skipLLM",
          run: async () => {
            const sampleMatch = {
              stats: {
                players: {
                  p_a: { pid: "p_a", n: "Игрок А", t: "t_home", pos: "ЦФ", g: 1, a: 1, sv: 0, tk: 0, yc: 0, rc: 0, min: 90, started: true },
                },
                teams: { home: { g: 1 }, away: { g: 0 } },
              },
            };
            const sampleFixture = { id: "fx_diag_ai_ratings", home: "t_home", away: "t_away", hg: 1, ag: 0 };
            const res = await ctx.computeMatchRatingsWithAI(sampleMatch, sampleFixture, "Хозяева", "Гости", { skipLLM: true });
            assert.equal(res.source, "unavailable");
            assert.equal(res.ratings[0]?.rating, null);
          },
        },
        {
          name: "getLineup возвращает pendingAiLineup для бот-клуба без сохранённого состава",
          run: () => {
            const fx = { id: "__diag_fx_pending_ai__", home: "__nonexistent_bot_club__", away: "__nonexistent_bot_club_2__", comp: "rpl" };
            const lineup = ctx.getLineup(fx, fx.home, "h");
            assert.equal(lineup.pendingAiLineup, true);
            assert.equal(lineup.aiGenerated, false);
            assert.deepEqual(lineup.starters, []);
          },
        },
      ],
    },
    {
      id: "api_public",
      title: "Публичные API (дымовой тест)",
      description: "Проверка, что основные GET-эндпоинты возвращают 200 и валидный JSON без сбоев сервера.",
      checks: [
        ...publicEndpoints.map((ep) => ({
          name: `GET ${ep}`,
          run: async (baseUrl: string) => {
            const { status, json } = await fetchJson(baseUrl, ep);
            assert.equal(status, 200, `Ожидался статус 200, получен ${status}`);
            assert.notEqual(json, null, "Ответ не является валидным JSON");
          },
        })),
        {
          name: "Структура /api/state (teams и comps)",
          run: async (baseUrl: string) => {
            const { status, json } = await fetchJson(baseUrl, "/api/state");
            assert.equal(status, 200);
            assert.ok(Array.isArray(json.teams) && json.teams.length > 0, "teams пуст");
            assert.ok(Array.isArray(json.comps), "comps не массив");
          },
        },
        {
          name: "Структура /api/cup/structure (state, fixtures, teams)",
          run: async (baseUrl: string) => {
            const { status, json } = await fetchJson(baseUrl, "/api/cup/structure");
            assert.equal(status, 200);
            assert.ok(json.state && typeof json.state === "object", "Нет поля state");
            assert.ok(Array.isArray(json.fixtures), "Нет массива fixtures");
            assert.ok(Array.isArray(json.teams) && json.teams.length > 0, "Нет массива teams");
          },
        },
        {
          name: "GET /api/table/rpl возвращает отсортированную таблицу",
          run: async (baseUrl: string) => {
            const { status, json } = await fetchJson(baseUrl, "/api/table/rpl");
            assert.equal(status, 200);
            assert.ok(Array.isArray(json) && json.length >= 2, "Таблица РПЛ должна содержать команды");
            for (let i = 1; i < json.length; i++) {
              assert.ok(
                json[i - 1].pts >= json[i].pts,
                `Нарушена сортировка по очкам на позиции ${i}: ${json[i - 1].pts} < ${json[i].pts}`
              );
            }
          },
        },
        {
          name: "GET /api/match/nonexistent возвращает 4xx, не 500",
          run: async (baseUrl: string) => {
            const { status } = await fetchJson(baseUrl, "/api/match/__missing_match_id__");
            assert.ok(status >= 400 && status < 500, `Ожидался 4xx, получен ${status}`);
          },
        },
      ],
    },
    {
      id: "api_auth",
      title: "Авторизация и защита API",
      description: "Проверка отказа на неверный код входа и блокировки закрытых эндпоинтов без токена.",
      checks: [
        {
          name: "POST /api/login отклоняет неверный код (401)",
          run: async (baseUrl: string) => {
            const { status, json } = await fetchJson(baseUrl, "/api/login", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ code: "__invalid_smoke_test_code__" }),
            });
            assert.equal(status, 401, `Ожидался 401, получен ${status}`);
            assert.ok(json?.error, "Ожидалось сообщение об ошибке");
          },
        },
        {
          name: "POST /api/logout отвечает 200",
          run: async (baseUrl: string) => {
            const { status, json } = await fetchJson(baseUrl, "/api/logout", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({}),
            });
            assert.equal(status, 200, `Ожидался 200, получен ${status}`);
            assert.equal(json?.ok, 1);
          },
        },
        ...protectedGets.map((ep) => ({
          name: `Защита GET ${ep} (401/403 без входа)`,
          run: async (baseUrl: string) => {
            const { status } = await fetchJson(baseUrl, ep);
            assert.ok(status === 401 || status === 403, `Ожидался 401/403, получен ${status}`);
          },
        })),
        {
          name: "Фоновые воркеры и таймеры Матч ТВ не стартуют в NODE_ENV=test",
          run: () => {
            assert.equal(typeof ctx.shouldStartWorkers, "function", "Отсутствует ctx.shouldStartWorkers");
            const prevNodeEnv = process.env.NODE_ENV;
            try {
              process.env.NODE_ENV = "test";
              assert.equal(ctx.shouldStartWorkers(), false, "В test-режиме фоновые воркеры не должны запускаться");
            } finally {
              if (prevNodeEnv === undefined) delete process.env.NODE_ENV;
              else process.env.NODE_ENV = prevNodeEnv;
            }
          },
        },
      ],
    },
    ...buildSocialAndAlertSuites(),
    ...buildEngineAndRegressionSuites(),
    ...buildExtendedModuleSuites(ctx),
    ...buildExtendedApiAndDataSuites(ctx),
  ];
}

let activeRunQueue: Promise<void> = Promise.resolve();

export function registerDiagnosticsRoutes(app: Express, ctx: any) {
  app.get("/api/admin/diagnostics/suites", ctx.admin, (_req: Request, res: Response) => {
    const suites = buildSuites(ctx).map((s) => ({
      id: s.id,
      title: s.title,
      description: s.description,
      count: s.checks.length,
    }));
    res.json({ suites, totalChecks: suites.reduce((sum, s) => sum + s.count, 0) });
  });

  app.post("/api/admin/diagnostics/run", ctx.admin, async (req: Request, res: Response) => {
    const requested = String(req.body?.suite || "all").trim();
    const allSuites = buildSuites(ctx);
    const selected = requested === "all"
      ? allSuites
      : allSuites.filter((s) => s.id === requested);

    if (!selected.length) {
      return res.status(400).json({ error: `Неизвестный набор тестов: ${requested}` });
    }

    const port = req.socket?.localPort || Number(process.env.PORT || 3000);
    const baseUrl = `http://127.0.0.1:${port}`;

    // Сериализуем параллельные запуски, чтобы заглушки globalThis.fetch не пересекались.
    let releaseLock!: () => void;
    const prevLock = activeRunQueue;
    activeRunQueue = new Promise<void>((resolve) => {
      releaseLock = resolve;
    });
    await prevLock;

    try {
      const startedAll = Date.now();
      const results: DiagnosticSuiteResult[] = [];
      let totalPassed = 0;
      let totalFailed = 0;

      for (const suite of selected) {
        const suiteStart = Date.now();
        const checks: DiagnosticCheckResult[] = [];
        let passed = 0;
        let failed = 0;

        for (const ch of suite.checks) {
          const chStart = Date.now();
          try {
            await ch.run(baseUrl);
            passed++;
            totalPassed++;
            checks.push({ name: ch.name, ok: true, durationMs: Date.now() - chStart });
          } catch (err: any) {
            failed++;
            totalFailed++;
            checks.push({
              name: ch.name,
              ok: false,
              durationMs: Date.now() - chStart,
              detail: String(err?.message || err || "Ошибка проверки"),
            });
          }
        }

        results.push({
          id: suite.id,
          title: suite.title,
          description: suite.description,
          passed,
          failed,
          durationMs: Date.now() - suiteStart,
          checks,
        });
      }

      res.json({
        ok: totalFailed === 0,
        suite: requested,
        ranAt: new Date().toISOString(),
        durationMs: Date.now() - startedAll,
        total: totalPassed + totalFailed,
        passed: totalPassed,
        failed: totalFailed,
        suites: results,
      });
    } finally {
      releaseLock();
    }
  });
}
