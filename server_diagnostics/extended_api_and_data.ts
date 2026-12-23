// Расширенные дымовые проверки API (публичные, негативные 4xx, защита RBAC) и read-only аудит целостности БД.
import assert from "node:assert/strict";
import express from "express";
import type { DiagnosticSuiteDef } from "./types.ts";
import { withIsolatedServer } from "./types.ts";
import { DB_INTEGRITY_CHECK_DEFS, runDbIntegrityAudit } from "./db_integrity_check.ts";
import { createStabilityController } from "../server_stability.ts";

async function fetchRaw(baseUrl: string, path: string, init?: RequestInit) {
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

export function buildExtendedApiAndDataSuites(ctx: any): DiagnosticSuiteDef[] {
  const extraPublicGets = [
    "/api/fixtures?compact=1",
    "/api/fixtures?compact=1&includeCommentator=1",
    "/api/coaches",
    "/api/awards/round",
    "/api/awards/month",
    "/api/awards/season",
    "/api/season/rotation-preview",
    "/api/stats/analytics",
    "/api/stats/var-esk",
    "/api/stats/attendance",
    "/api/stats/records",
    "/api/fan-awards",
    "/api/fan-awards/leaderboard",
    "/api/fines/fair-play",
    "/api/tv/current",
    "/api/regulations/rpl",
    "/api/players/search?q=__unlikely_xyz_999__",
    "/api/coaches/search?q=__unlikely_xyz_999__",
  ];

  const rbacGets = [
    "/api/admin/channels",
    "/api/admin/channels/preview",
    "/api/admin/ai-history",
    "/api/admin/board-goals",
    "/api/admin/camps",
    "/api/admin/coach-requests",
    "/api/admin/wrapped/config",
    "/api/admin/platform-stats",
    "/api/admin/squad-edit-requests",
    "/api/admin/telegram/commands",
    "/api/club/fines",
    "/api/club/transfer-requests",
    "/api/club/drama",
  ];

  return [
    {
      id: "api_public_extended",
      title: "Расширенный дымовой тест публичных API",
      description: "Все дополнительные публичные GET-эндпоинты: награды, аналитика, VAR/ЭСК, рекорды, Fair Play, ТВ-шоу, компактные матчи.",
      checks: extraPublicGets.map((ep) => ({
        name: `GET ${ep}`,
        run: async (baseUrl: string) => {
          const { status, json } = await fetchRaw(baseUrl, ep);
          assert.equal(status, 200, `Ожидался статус 200, получен ${status}`);
          assert.notEqual(json, null, "Ответ не является валидным JSON");
        },
      })),
    },
    {
      id: "api_negative_4xx",
      title: "Негативные проверки API (без 500)",
      description: "Несуществующие ID игроков, клубов, стадионов, тренеров, выпусков ТВ и пустой логин не должны вызывать ошибку 500.",
      checks: [
        {
          name: "GET /api/stadiums/missing → 4xx",
          run: async (baseUrl: string) => {
            const { status } = await fetchRaw(baseUrl, "/api/stadiums/__missing_stadium_id__");
            assert.ok(status >= 400 && status < 500, `Ожидался 4xx, получен ${status}`);
          },
        },
        {
          name: "GET /api/player/missing/stats → 4xx",
          run: async (baseUrl: string) => {
            const { status } = await fetchRaw(baseUrl, "/api/player/__missing_id__/stats");
            assert.ok(status >= 400 && status < 500, `Ожидался 4xx, получен ${status}`);
          },
        },
        {
          name: "GET /api/team/missing/stats → 4xx",
          run: async (baseUrl: string) => {
            const { status } = await fetchRaw(baseUrl, "/api/team/__missing_id__/stats");
            assert.ok(status >= 400 && status < 500, `Ожидался 4xx, получен ${status}`);
          },
        },
        {
          name: "GET /api/coach/missing → 4xx",
          run: async (baseUrl: string) => {
            const { status } = await fetchRaw(baseUrl, "/api/coach/__missing_team__");
            assert.ok(status >= 400 && status < 500, `Ожидался 4xx, получен ${status}`);
          },
        },
        {
          name: "GET /api/coach-profile/missing/stats → 4xx",
          run: async (baseUrl: string) => {
            const { status } = await fetchRaw(baseUrl, "/api/coach-profile/__missing_id__/stats");
            assert.ok(status >= 400 && status < 500, `Ожидался 4xx, получен ${status}`);
          },
        },
        {
          name: "GET /api/tv/episodes/missing → 4xx",
          run: async (baseUrl: string) => {
            const { status } = await fetchRaw(baseUrl, "/api/tv/episodes/__missing_ep__");
            assert.ok(status >= 400 && status < 500, `Ожидался 4xx, получен ${status}`);
          },
        },
        {
          name: "GET /api/table/nonexistent → не 500 и валидный JSON",
          run: async (baseUrl: string) => {
            const { status, json } = await fetchRaw(baseUrl, "/api/table/__nonexistent_comp__");
            assert.ok(status < 500, `Сервер вернул ${status}`);
            assert.notEqual(json, null);
          },
        },
        {
          name: "POST /api/login с пустым телом {} → 4xx",
          run: async (baseUrl: string) => {
            const { status } = await fetchRaw(baseUrl, "/api/login", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: "{}",
            });
            assert.ok(status >= 400 && status < 500, `Ожидался 4xx, получен ${status}`);
          },
        },
      ],
    },
    {
      id: "api_rbac_extended",
      title: "Расширенная защита прав доступа (RBAC)",
      description: "Блокировка закрытых админских и клубных маршрутов (включая опасный database/wipe) без авторизации.",
      checks: [
        ...rbacGets.map((ep) => ({
          name: `Защита GET ${ep} (401/403 без входа)`,
          run: async (baseUrl: string) => {
            const { status } = await fetchRaw(baseUrl, ep);
            assert.ok(status === 401 || status === 403, `Ожидался 401/403, получен ${status}`);
          },
        })),
        {
          name: "Защита POST /api/admin/database/wipe (401/403 без входа)",
          run: async (baseUrl: string) => {
            const { status } = await fetchRaw(baseUrl, "/api/admin/database/wipe", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: "{}",
            });
            assert.ok(status === 401 || status === 403, `Ожидался 401/403, получен ${status}`);
          },
        },
        {
          name: "Защита POST /api/awards/round/ai (401/403 без входа)",
          run: async (baseUrl: string) => {
            const { status } = await fetchRaw(baseUrl, "/api/awards/round/ai", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: "{}",
            });
            assert.ok(status === 401 || status === 403, `Ожидался 401/403, получен ${status}`);
          },
        },
        {
          name: "Защита POST /api/awards/month/ai (401/403 без входа)",
          run: async (baseUrl: string) => {
            const { status } = await fetchRaw(baseUrl, "/api/awards/month/ai", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: "{}",
            });
            assert.ok(status === 401 || status === 403, `Ожидался 401/403, получен ${status}`);
          },
        },
        {
          name: "HTTP-заголовки безопасности (nosniff, Referrer-Policy, без X-Powered-By)",
          run: async (baseUrl: string) => {
            const res = await fetch(`${baseUrl}/api/health`);
            assert.equal(res.headers.get("x-powered-by"), null, "X-Powered-By не должен отдаваться");
            assert.equal(res.headers.get("x-content-type-options"), "nosniff");
            assert.equal(res.headers.get("referrer-policy"), "strict-origin-when-cross-origin");
          },
        },
      ],
    },
    {
      id: "data_integrity",
      title: "Целостность живой базы данных (только чтение)",
      description: "Поиск дубликатов ID, битых счетов, «сиротских» матчей, отрицательных/NaN бюджетов, самоаренд и проблем таблицы ФНЛ.",
      checks: [
        ...DB_INTEGRITY_CHECK_DEFS.map((def) => ({
          name: def.name,
          run: () => def.run(ctx),
        })),
        {
          name: "Компактный API /api/fixtures?compact=1&includeCommentator=1 отдаёт нужные поля без мусора",
          run: async (baseUrl: string) => {
            const { status, json } = await fetchRaw(baseUrl, "/api/fixtures?compact=1&includeCommentator=1");
            assert.equal(status, 200);
            assert.ok(Array.isArray(json) && json.length > 0, "Список матчей пуст");
            const sample = json[0];
            assert.ok(sample.id && sample.home && sample.away && sample.status);
          },
        },
      ],
    },
    {
      id: "monitoring_health",
      title: "Мониторинг, /api/health и перехват ошибок",
      description: "Внешний health-check без утечки секретов, приём падений вкладок (page_crash) с фильтром шума и работа автопроверки целостности БД.",
      checks: [
        {
          name: "GET /api/health → 200 JSON, ready: true, без секретов и путей к db.json",
          run: async (baseUrl: string) => {
            const controller = new AbortController();
            const timer = setTimeout(() => controller.abort(), 8000);
            try {
              const res = await fetch(`${baseUrl}/api/health`, { signal: controller.signal });
              assert.equal(res.status, 200, `Ожидался статус 200, получен ${res.status}`);
              assert.equal(res.headers.get("cache-control"), "no-store", "Ожидался Cache-Control: no-store");
              const text = await res.text();
              const json = JSON.parse(text);
              assert.equal(json.ok, true);
              assert.equal(json.status, "ok");
              assert.equal(json.ready, true);
              assert.ok(json.storage === "postgres" || json.storage === "memory", `Неожиданный storage: ${json.storage}`);
              assert.ok(typeof json.uptimeSec === "number" && json.uptimeSec >= 0);
              assert.ok(!/db\.json|secret|token|password|api[_-]?key|postgres:\/\//i.test(text), "Утечка лишних данных в /api/health");
            } finally {
              clearTimeout(timer);
            }
          },
        },
        {
          name: "GET /api/health на деградированной/пустой БД возвращает 503 (ok: false)",
          run: async () => {
            const isoApp = express();
            isoApp.use(express.json());
            const ctrl = createStabilityController({
              app: isoApp,
              getDb: () => ({ teams: [] }),
              setDb: () => {},
              save: () => {},
              saveNow: () => {},
              S: () => "2026/27",
              admin: (_req, res) => res.status(403).end(),
              fail: (res, msg, code = 400) => res.status(code).json({ error: msg }),
              uid: () => "u1",
              esc: (s) => String(s ?? ""),
              tn: (id) => id,
              compName: (id) => id,
              roundLabel: () => "",
              getDataDir: () => "/tmp/__unused_diag_stability__",
              getDbFile: () => "",
              getMatchesDir: () => "",
              getCodeReg: () => ({}),
              setCodeReg: () => {},
              saveCodeRegistry: () => {},
              getPgActive: () => true,
              pgQuery: async () => ({ rows: [] }),
              pgImportAll: async () => ({}),
              invalidateAgg: () => {},
              clearMatchCaches: () => {},
              getRunningCount: () => 0,
              getQueueLength: () => 0,
              areAllProvidersAuthBlocked: () => false,
              getTgToken: () => "",
              getTgChat: () => "",
              sendTelegramDirectMessage: async () => ({ ok: true }),
              buildTelegramRecipientsList: () => [],
              readSecretsFile: () => ({}),
              saveSecretsFile: () => true,
              getAppVersion: () => "test",
              getSiteUrl: () => "",
              disableDiskIO: true,
            });
            ctrl.registerRoutes(isoApp);
            await withIsolatedServer(isoApp, async (isoUrl) => {
              const { status, json } = await fetchRaw(isoUrl, "/api/health");
              assert.equal(status, 503);
              assert.equal(json?.ok, false);
              assert.equal(json?.ready, false);
              assert.equal(json?.storage, "postgres");
            });
          },
        },
        {
          name: "POST /api/client-error (page_crash) шлёт алерт в Telegram и маскирует секреты",
          run: async () => {
            const sent: Array<{ chatId: string; text: string }> = [];
            const isoApp = express();
            isoApp.use(express.json());
            const ctrl = createStabilityController({
              app: isoApp,
              getDb: () => ({
                teams: [{ id: "t1", name: "Клуб" }],
                settings: { stability: { alertsEnabled: true, alertChatIds: "123456", minSeverity: "error", cooldownSec: 300 } },
              }),
              setDb: () => {},
              save: () => {},
              saveNow: () => {},
              S: () => "2026/27",
              admin: (_req, res) => res.status(403).end(),
              fail: (res, msg, code = 400) => res.status(code).json({ error: msg }),
              uid: () => "u_diag_1",
              esc: (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"),
              tn: (id) => id,
              compName: (id) => id,
              roundLabel: () => "",
              getDataDir: () => "/tmp/__unused_diag_stability__",
              getDbFile: () => "",
              getMatchesDir: () => "",
              getCodeReg: () => ({}),
              setCodeReg: () => {},
              saveCodeRegistry: () => {},
              getPgActive: () => true,
              pgQuery: async () => ({ rows: [] }),
              pgImportAll: async () => ({}),
              invalidateAgg: () => {},
              clearMatchCaches: () => {},
              getRunningCount: () => 0,
              getQueueLength: () => 0,
              areAllProvidersAuthBlocked: () => false,
              getTgToken: () => "bot_tok_test",
              getTgChat: () => "",
              sendTelegramDirectMessage: async (_tok, chatId, text) => {
                sent.push({ chatId, text });
                return { ok: true };
              },
              buildTelegramRecipientsList: () => [],
              readSecretsFile: () => ({}),
              saveSecretsFile: () => true,
              getAppVersion: () => "test",
              getSiteUrl: () => "",
              disableDiskIO: true,
            });
            ctrl.registerRoutes(isoApp);
            await withIsolatedServer(isoApp, async (isoUrl) => {
              const { status, json } = await fetchRaw(isoUrl, "/api/client-error", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  type: "page_crash",
                  code: "ROUTE_CRASH",
                  page: "#/table",
                  message: "boom token=SUPERSECRET999",
                }),
              });
              assert.equal(status, 200);
              assert.equal(json?.ok, 1);
              // Дадим микротаскам alertQueue доотправить сообщение
              await new Promise((r) => setTimeout(r, 30));
              assert.equal(sent.length, 1, `Ожидалась 1 отправка в TG, было ${sent.length}`);
              assert.equal(sent[0].chatId, "123456");
              assert.ok(sent[0].text.includes("вкладки/раздела"), "Заголовок page_crash отсутствует в TG-алерте");
              assert.ok(!sent[0].text.includes("SUPERSECRET999"), "Секрет не замаскирован в TG-алерте!");

              // Шум ResizeObserver должен игнорироваться и НЕ слать второй алерт
              const noise = await fetchRaw(isoUrl, "/api/client-error", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  type: "js_error",
                  message: "ResizeObserver loop limit exceeded",
                }),
              });
              assert.equal(noise.json?.ignored, true);
              await new Promise((r) => setTimeout(r, 20));
              assert.equal(sent.length, 1, "Шум ResizeObserver не должен отправлять алерт в TG");
            });
          },
        },
        {
          name: "runDbIntegrityAudit ловит битый бюджет, дубликат ID и самоаренду на изолированной БД",
          run: () => {
            const cleanRes = runDbIntegrityAudit({
              db: {
                teams: [{ id: "t1", name: "Клуб А", budget: 1000 }],
                players: [{ id: "p1", name: "Игрок 1", teamId: "t1" }],
                fixtures: [{ id: "f1", home: "t1", away: "nt_ru", status: "done", hg: 2, ag: 1 }],
                squads: { t1: ["p1"] },
                lineups: { t1: { starters: ["p1"], bench: [] } },
              },
            });
            assert.equal(cleanRes.ok, true, `Чистая БД не должна давать ошибок: ${cleanRes.summary}`);

            const brokenRes = runDbIntegrityAudit({
              db: {
                teams: [
                  { id: "t1", name: "Клуб А", budget: -50 },
                  { id: "t1", name: "Дубль", budget: NaN },
                ],
                players: [{ id: "p1", name: "Игрок 1", teamId: "t1", loanFrom: "t1" }],
                fixtures: [{ id: "f1", home: "t1", away: "missing_club", status: "done", hg: -1, ag: 0 }],
                squads: { t1: ["p1", "p1"] },
                lineups: {},
              },
            });
            assert.equal(brokenRes.ok, false);
            const ids = new Set(brokenRes.issues.map((x) => x.id));
            assert.ok(ids.has("teams_dup_ids"));
            assert.ok(ids.has("team_bad_budgets"));
            assert.ok(ids.has("fixture_bad_scores"));
            assert.ok(ids.has("orphan_fixtures"));
            assert.ok(ids.has("squad_dup_players"));
            assert.ok(ids.has("self_loans"));
          },
        },
      ],
    },
  ];
}
