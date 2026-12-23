import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Server } from "node:http";
import {
  app,
  isBackgroundWorkersRunning,
  shouldStartBackgroundWorkers,
} from "../server.ts";

let server: Server;
let baseUrl = "";

before(async () => {
  await new Promise<void>((resolve) => {
    server = app.listen(0, "127.0.0.1", () => {
      const addr = server.address();
      if (addr && typeof addr === "object") {
        baseUrl = `http://127.0.0.1:${addr.port}`;
      }
      resolve();
    });
  });
});

after(async () => {
  await new Promise<void>((resolve) => {
    if (!server) return resolve();
    server.close(() => resolve());
  });
});

async function getJson(path: string) {
  const res = await fetch(`${baseUrl}${path}`);
  const text = await res.text();
  let json: any = null;
  try {
    json = JSON.parse(text);
  } catch {
    json = null;
  }
  return { status: res.status, text, json };
}

describe("API smoke tests — public GET endpoints", () => {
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

  for (const endpoint of publicEndpoints) {
    it(`GET ${endpoint} returns 200 valid JSON`, async () => {
      const { status, json } = await getJson(endpoint);
      assert.equal(status, 200, `Expected 200 for ${endpoint}, got ${status}`);
      assert.notEqual(json, null, `Expected valid JSON body for ${endpoint}`);
    });
  }

  it("GET /api/state contains core collections", async () => {
    const { status, json } = await getJson("/api/state");
    assert.equal(status, 200);
    assert.ok(Array.isArray(json.teams), "teams should be an array");
    assert.ok(json.teams.length > 0, "teams should not be empty");
    assert.ok(Array.isArray(json.comps), "comps should be an array");
  });

  it("GET /api/table/rpl returns sorted standings", async () => {
    const { status, json } = await getJson("/api/table/rpl");
    assert.equal(status, 200);
    assert.ok(Array.isArray(json) && json.length >= 2, "RPL table should contain teams");
    for (let i = 1; i < json.length; i++) {
      assert.ok(
        json[i - 1].pts >= json[i].pts,
        `Table not sorted by points at index ${i}: ${json[i - 1].pts} < ${json[i].pts}`
      );
    }
  });

  it("GET /api/cup/structure returns valid bracket structure", async () => {
    const { status, json } = await getJson("/api/cup/structure");
    assert.equal(status, 200);
    assert.equal(typeof json, "object");
    assert.ok(json.state && typeof json.state === "object", "Cup structure should include state");
    assert.ok(Array.isArray(json.fixtures), "Cup structure should include fixtures array");
    assert.ok(Array.isArray(json.teams) && json.teams.length > 0, "Cup structure should include teams array");
  });

  it("GET /api/match/nonexistent does not crash with 500", async () => {
    const { status } = await getJson("/api/match/__missing_match_id__");
    assert.ok(status >= 400 && status < 500, `Expected 4xx for missing match, got ${status}`);
  });
});

describe("API smoke tests — auth & protected routes", () => {
  it("POST /api/login rejects invalid code with 401", async () => {
    const res = await fetch(`${baseUrl}/api/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: "__invalid_smoke_test_code__" }),
    });
    assert.equal(res.status, 401);
    const body: any = await res.json();
    assert.ok(body.error, "Expected error message on invalid login");
  });

  it("POST /api/logout succeeds cleanly", async () => {
    const res = await fetch(`${baseUrl}/api/logout`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    assert.equal(res.status, 200);
    const body: any = await res.json();
    assert.equal(body.ok, 1);
  });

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

  for (const endpoint of protectedGets) {
    it(`GET ${endpoint} blocks unauthenticated requests (401/403)`, async () => {
      const { status } = await getJson(endpoint);
      assert.ok(
        status === 401 || status === 403,
        `Expected 401/403 for ${endpoint}, got ${status}`
      );
    });
  }

  it("background workers and midnight MatchTV timers do not auto-start on server.ts import in test mode", () => {
    assert.equal(shouldStartBackgroundWorkers(), false);
    assert.equal(isBackgroundWorkersRunning(), false);
  });
});
