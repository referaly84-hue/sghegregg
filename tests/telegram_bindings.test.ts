import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Server } from "node:http";

const TEST_ADMIN_CODE = "TEST_ADMIN_TG_BINDINGS_991";
process.env.ADMIN_CODE = TEST_ADMIN_CODE;

const { app } = await import("../server.ts");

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

describe("Telegram Bot Bindings Inspector & Unbinder API", () => {
  const sampleToken = "7123456789:AAHfakeTokenForUnitTestingOnly123456789";

  it("blocks unauthenticated callers with 401/403", async () => {
    const r1 = await fetch(`${baseUrl}/api/admin/telegram/inspect-bindings`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ botToken: sampleToken }),
    });
    assert.ok(r1.status === 401 || r1.status === 403, `Expected 401/403, got ${r1.status}`);

    const r2 = await fetch(`${baseUrl}/api/admin/telegram/unbind-services`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ botToken: sampleToken, action: "unbind_all" }),
    });
    assert.ok(r2.status === 401 || r2.status === 403, `Expected 401/403, got ${r2.status}`);
  });

  it("detects PuzzleBot webhook, commands, menu button, and unbinds everything cleanly", async () => {
    const originalFetch = globalThis.fetch;
    let webhookUrl = "https://api.puzzlebot.top/webhook/645427";
    let commandsMap: Record<string, Array<{ command: string; description: string }>> = {
      default: [{ command: "start", description: "Start PuzzleBot" }, { command: "course", description: "Бесплатный курс" }],
      all_private_chats: [{ command: "menu", description: "Menu" }],
    };
    let menuButton: any = {
      type: "web_app",
      text: "Открыть",
      web_app: { url: "https://puzzle.bot/miniapp/123" },
    };
    let description = "The bot is made in PuzzleBot";
    let shortDescription = "⏸️ This bot is currently paused";
    let pollingConflict = false;
    let deleteWebhookPayload: any = null;

    globalThis.fetch = (async (input: any, init?: any) => {
      const url = typeof input === "string" ? input : input?.url || "";
      if (!url.startsWith("https://api.telegram.org/bot")) {
        return originalFetch(input, init);
      }
      const methodMatch = url.match(/\/bot[^/]+\/([^?]+)/);
      const method = methodMatch ? methodMatch[1] : "";
      const body = init?.body ? JSON.parse(String(init.body)) : {};

      const okJson = (result: any) =>
        new Response(JSON.stringify({ ok: true, result }), {
          status: 200,
          headers: { "content-type": "application/json" },
        });

      if (method === "getMe") {
        return okJson({ id: 7123456789, is_bot: true, first_name: "VRPL", username: "RPLVIRT_bot" });
      }
      if (method === "getWebhookInfo") {
        return okJson({
          url: webhookUrl,
          has_custom_certificate: false,
          pending_update_count: webhookUrl ? 3 : 0,
          ip_address: webhookUrl ? "185.10.10.10" : "",
        });
      }
      if (method === "getChatMenuButton") {
        return okJson(menuButton);
      }
      if (method === "getMyDescription") {
        return okJson({ description });
      }
      if (method === "getMyShortDescription") {
        return okJson({ short_description: shortDescription });
      }
      if (method === "getMyCommands") {
        const sc = body?.scope?.type || "default";
        const lang = body?.language_code || "";
        return okJson(!lang ? (commandsMap[sc] || []) : []);
      }
      if (method === "getUpdates") {
        if (pollingConflict) {
          return new Response(
            JSON.stringify({ ok: false, error_code: 409, description: "Conflict: terminated by other getUpdates request" }),
            { status: 409, headers: { "content-type": "application/json" } }
          );
        }
        return okJson([]);
      }
      if (method === "deleteWebhook") {
        deleteWebhookPayload = body;
        webhookUrl = "";
        return okJson(true);
      }
      if (method === "deleteMyCommands") {
        const sc = body?.scope?.type || "default";
        delete commandsMap[sc];
        return okJson(true);
      }
      if (method === "setChatMenuButton") {
        menuButton = body?.menu_button || { type: "default" };
        return okJson(true);
      }
      if (method === "setMyDescription") {
        description = body?.description ?? "";
        return okJson(true);
      }
      if (method === "setMyShortDescription") {
        shortDescription = body?.short_description ?? "";
        return okJson(true);
      }
      return okJson(true);
    }) as typeof fetch;

    try {
      // 1. Inspect detects PuzzleBot & commands & menu button & bio
      const inspectRes = await originalFetch(`${baseUrl}/api/admin/telegram/inspect-bindings`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-code": TEST_ADMIN_CODE,
        },
        body: JSON.stringify({ botToken: sampleToken }),
      });
      assert.equal(inspectRes.status, 200);
      const insp: any = await inspectRes.json();
      assert.equal(insp.ok, 1);
      assert.equal(insp.hasThirdPartyRisk, true);
      assert.equal(insp.webhook.service.id, "puzzlebot");
      assert.equal(insp.webhook.service.name, "PuzzleBot");
      assert.equal(insp.commandEntries.length, 2);
      assert.equal(insp.menuButton.type, "web_app");
      assert.ok(insp.responders.some((r: any) => r.type === "webhook" && r.serviceName === "PuzzleBot"));

      // 2. Unbind all cleans webhook, commands, menu button, and PuzzleBot descriptions
      const unbindRes = await originalFetch(`${baseUrl}/api/admin/telegram/unbind-services`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-code": TEST_ADMIN_CODE,
        },
        body: JSON.stringify({ botToken: sampleToken, action: "unbind_all" }),
      });
      assert.equal(unbindRes.status, 200);
      const unb: any = await unbindRes.json();
      assert.equal(unb.ok, 1);
      assert.equal(deleteWebhookPayload?.drop_pending_updates, true);
      assert.equal(unb.inspection.webhook.url, "");
      assert.equal(unb.inspection.commandEntries.length, 0);
      assert.equal(unb.inspection.menuButton.type, "default");
      assert.equal(unb.inspection.profile.description, "");
      assert.equal(unb.inspection.profile.shortDescription, "");
      assert.equal(unb.inspection.hasThirdPartyRisk, false);

      // 3. Detects competing getUpdates 409 conflict if external polling remains
      pollingConflict = true;
      const conflictRes = await originalFetch(`${baseUrl}/api/admin/telegram/inspect-bindings`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-code": TEST_ADMIN_CODE,
        },
        body: JSON.stringify({ botToken: sampleToken }),
      });
      assert.equal(conflictRes.status, 200);
      const conf: any = await conflictRes.json();
      assert.equal(conf.pollingConflict, true);
      assert.equal(conf.hasThirdPartyRisk, true);
      assert.ok(conf.responders.some((r: any) => r.type === "polling_conflict"));
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it("configures custom & built-in commands, syncs Telegram menu, and replies to /table, /matches, /club, /help, /rules", async () => {
    const originalFetch = globalThis.fetch;
    const prevEnvToken = process.env.TELEGRAM_BOT_TOKEN;
    process.env.TELEGRAM_BOT_TOKEN = sampleToken;

    let syncedMenuCommands: any[] = [];
    const sentMessages: Array<{ chatId: string; text: string }> = [];

    globalThis.fetch = (async (input: any, init?: any) => {
      const url = typeof input === "string" ? input : input?.url || "";
      if (!url.startsWith("https://api.telegram.org/bot")) {
        return originalFetch(input, init);
      }
      const methodMatch = url.match(/\/bot[^/]+\/([^?]+)/);
      const method = methodMatch ? methodMatch[1] : "";
      const body = init?.body ? JSON.parse(String(init.body)) : {};

      const okJson = (result: any) =>
        new Response(JSON.stringify({ ok: true, result }), {
          status: 200,
          headers: { "content-type": "application/json" },
        });

      if (method === "getMe") return okJson({ id: 7123456789, is_bot: true, first_name: "VRPL", username: "RPLVIRT_bot" });
      if (method === "getWebhookInfo") return okJson({ url: "", has_custom_certificate: false, pending_update_count: 0 });
      if (method === "getChatMenuButton") return okJson({ type: "default" });
      if (method === "getMyDescription") return okJson({ description: "" });
      if (method === "getMyShortDescription") return okJson({ short_description: "" });
      if (method === "getMyCommands") return okJson(syncedMenuCommands);
      if (method === "getUpdates") return okJson([]);
      if (method === "setMyCommands") {
        syncedMenuCommands = Array.isArray(body?.commands) ? body.commands : [];
        return okJson(true);
      }
      if (method === "sendMessage") {
        sentMessages.push({ chatId: String(body?.chat_id || ""), text: String(body?.text || "") });
        return okJson({ message_id: sentMessages.length });
      }
      return okJson(true);
    }) as typeof fetch;

    try {
      // 1. Unauthenticated GET /api/admin/telegram/commands is blocked
      const unauthGet = await originalFetch(`${baseUrl}/api/admin/telegram/commands`);
      assert.ok(unauthGet.status === 401 || unauthGet.status === 403);

      // 2. Admin GET returns 6 default commands
      const getRes = await originalFetch(`${baseUrl}/api/admin/telegram/commands`, {
        headers: { "x-code": TEST_ADMIN_CODE },
      });
      assert.equal(getRes.status, 200);
      const getData: any = await getRes.json();
      assert.equal(getData.ok, 1);
      assert.ok(getData.commands.some((c: any) => c.command === "start"));
      assert.ok(getData.commands.some((c: any) => c.command === "table"));
      assert.ok(getData.commands.some((c: any) => c.command === "matches"));
      assert.ok(getData.commands.some((c: any) => c.command === "club"));
      assert.ok(getData.commands.some((c: any) => c.command === "help"));

      // 3. Add a custom /rules command and save + sync to Telegram
      const nextCommands = [
        ...getData.commands,
        {
          command: "rules",
          description: "Регламент лиги",
          mode: "custom_text",
          replyText: "Привет, {name}! Регламент лиги: https://t.me/vrplkw",
          enabled: true,
          showInMenu: true,
          attachWebAppButton: false,
        },
      ];
      const saveRes = await originalFetch(`${baseUrl}/api/admin/telegram/commands`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-code": TEST_ADMIN_CODE },
        body: JSON.stringify({ commands: nextCommands, syncMenu: true }),
      });
      assert.equal(saveRes.status, 200);
      const saveData: any = await saveRes.json();
      assert.equal(saveData.syncedToTelegram, true);
      assert.ok(syncedMenuCommands.some((c) => c.command === "rules"));
      assert.ok(syncedMenuCommands.some((c) => c.command === "table"));

      // 4. Simulate incoming Telegram commands via webhook
      const sendUpdate = async (updateId: number, text: string) => {
        const res = await originalFetch(`${baseUrl}/api/telegram/bot-webhook`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            update_id: updateId,
            message: {
              message_id: updateId,
              date: Math.floor(Date.now() / 1000),
              chat: { id: 555001122, type: "private" },
              from: { id: 555001122, is_bot: false, first_name: "Максим", username: "max_test" },
              text,
            },
          }),
        });
        assert.equal(res.status, 200);
      };

      await sendUpdate(910001, "/table");
      await sendUpdate(910002, "/matches");
      await sendUpdate(910003, "/club");
      await sendUpdate(910004, "/help");
      await sendUpdate(910005, "/rules");

      assert.equal(sentMessages.length, 5);
      assert.ok(sentMessages[0].text.includes("Турнирная таблица"));
      assert.ok(sentMessages[1].text.includes("Матчи") || sentMessages[1].text.includes("Ближайшие матчи"));
      assert.ok(sentMessages[2].text.includes("Ваш клуб"));
      assert.ok(sentMessages[3].text.includes("/rules") && sentMessages[3].text.includes("/table"));
      assert.ok(sentMessages[4].text.includes("Привет, Максим!"));

      // 5. Reset back to defaults cleanly
      const resetRes = await originalFetch(`${baseUrl}/api/admin/telegram/commands/reset`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-code": TEST_ADMIN_CODE },
        body: JSON.stringify({ mode: "replace", syncMenu: true }),
      });
      assert.equal(resetRes.status, 200);
      const resetData: any = await resetRes.json();
      assert.equal(resetData.commands.some((c: any) => c.command === "rules"), false);
    } finally {
      globalThis.fetch = originalFetch;
      if (prevEnvToken === undefined) delete process.env.TELEGRAM_BOT_TOKEN;
      else process.env.TELEGRAM_BOT_TOKEN = prevEnvToken;
    }
  });
});
