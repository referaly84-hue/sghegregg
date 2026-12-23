import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildPreMatchTgAlertMessage,
  DEFAULT_PREMATCH_ALERT_LEAD_HOURS,
  evaluateClubPreMatchRisks,
  PREMATCH_ALERT_CHECK_INTERVAL_MS,
  scanPreMatchTgAlerts,
  type PreMatchAlertsContext,
} from "../server_prematch_alerts.ts";
import { type AwayLogisticsServerContext } from "../server_away_logistics.ts";

function createHarness(overrides?: {
  nowMs?: number;
  leadHours?: number;
  techDefeat?: boolean;
  personalBotEnabled?: boolean;
  hasBotToken?: boolean;
}) {
  const baseNowMs = overrides?.nowMs ?? new Date("2026-08-15T17:00:00+03:00").getTime();
  let saveCalls = 0;
  const sentMessages: Array<{ teamIds: string[]; text: string; replyMarkup?: any }> = [];

  const db: any = {
    settings: {
      season: "2026/27",
      siteUrl: "https://example.test",
      techDefeat: overrides?.techDefeat !== false,
      preMatchTgLeadHours: overrides?.leadHours ?? DEFAULT_PREMATCH_ALERT_LEAD_HOURS,
    },
    teams: [
      { id: "spartak", name: "Спартак", comp: "rpl", city: "Москва", lat: 55.75, lon: 37.62, hasOwner: true },
      { id: "zenit", name: "Зенит", comp: "rpl", city: "Санкт-Петербург", lat: 59.95, lon: 30.32, hasOwner: true },
      { id: "bot_fc", name: "Бот-Клуб", comp: "rpl", city: "Казань", lat: 55.79, lon: 49.12, hasOwner: false },
    ],
    players: Array.from({ length: 14 }, (_, idx) => ({
      id: `p_${idx + 1}`,
      name: `Игрок ${idx + 1}`,
      pos: idx === 0 ? "ВР" : "ЦП",
      teamId: "spartak",
      available: true,
    })).concat(
      Array.from({ length: 14 }, (_, idx) => ({
        id: `zp_${idx + 1}`,
        name: `Зенитовец ${idx + 1}`,
        pos: idx === 0 ? "ВР" : "ЦП",
        teamId: "zenit",
        available: true,
      }))
    ),
    squads: {
      spartak: Array.from({ length: 14 }, (_, idx) => `p_${idx + 1}`),
      zenit: Array.from({ length: 14 }, (_, idx) => `zp_${idx + 1}`),
    },
    lineups: {},
    awayLogistics: {},
    trainingCamps: [],
    tournaments: [],
    friendlyRequests: [],
    fixtures: [],
    telegramClubLinks: {
      tg_1001: "spartak",
      tg_2002: "zenit",
    },
    ownerProfiles: {},
    preMatchTgAlerts: {},
  };

  const teamStaffReady = new Set(["spartak", "zenit"]);

  const realAt = (f: any) => {
    const d = String(f.realDate || f.date || "2026-08-15").trim();
    const t = String(f.realTime || f.time || "19:00").trim();
    return new Date(`${d}T${t.length === 5 ? `${t}:00` : t}+03:00`);
  };

  const team = (id: string) => db.teams.find((x: any) => x.id === id) || null;
  const tn = (id: string) => team(id)?.name || id;
  const esc = (s: any) =>
    String(s ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");

  const logisticsCtx: AwayLogisticsServerContext = {
    getDb: () => db,
    save: () => { saveCalls++; },
    S: () => db.settings.season,
    team,
    tn,
    teamLogo: () => "",
    fx: (id: string) => db.fixtures.find((x: any) => x.id === id) || null,
    pubFx: (f: any) => f,
    isIntraSquad: (f: any) => Boolean(f?.intraSquad),
    isFinalMatch: (f: any) => Boolean(f?.isFinal),
    realAt,
    needClub: (_req: any, _res: any, next: any) => next(),
    fail: () => {},
    uid: () => "uid_1",
    compName: (id: string) => (id === "rpl" ? "МИР РПЛ" : id),
    isClubOwned: (tid: string) => Boolean(team(tid)?.hasOwner),
    isSecondOrReserveTeam: () => false,
  };

  const ctx: PreMatchAlertsContext = {
    getDb: () => db,
    save: () => { saveCalls++; },
    S: () => db.settings.season,
    team,
    tn,
    compName: (id: string) => (id === "rpl" ? "МИР РПЛ" : id === "friendly_match" ? "Товарищеский матч" : id),
    roundLabel: (f: any) => (f.round ? `${f.round} тур` : ""),
    sideDisplayName: (f: any, side: "home" | "away") => tn(f[side]),
    esc,
    realAt,
    isClubOwned: (tid: string) => Boolean(team(tid)?.hasOwner),
    isSecondOrReserveTeam: () => false,
    isIntraSquad: (f: any) => Boolean(f?.intraSquad),
    intraSquadClubPlayers: (tid: string) => db.players.filter((p: any) => p.teamId === tid),
    ntTypeOfTid: () => null,
    squadOf: (tid: string) => (db.squads[tid] || []).map((pid: string) => db.players.find((p: any) => p.id === pid)).filter(Boolean),
    hasStaffRole: (tid: string) => teamStaffReady.has(tid),
    REQUIRED_STAFF_ROLES: ["head", "assistant", "gk", "fitness", "doctor"],
    STAFF_ROLES: {
      head: { title: "Главный тренер" },
      assistant: { title: "Ассистент" },
      gk: { title: "Тренер вратарей" },
      fitness: { title: "Тренер по физподготовке" },
      doctor: { title: "Врач" },
    },
    lineupKey: (f: any, tid: string, side?: "home" | "away") => (f?.intraSquad ? `${f.id}:${tid}:${side || "home"}` : `${f.id}:${tid}`),
    isTechDefeatEnabledForFixture: (f: any) => {
      if (f?.noRestrictions || db.settings.techDefeat !== true) return false;
      return f?.comp !== "friendly_match";
    },
    getSeasonBreakBlockReason: () => null,
    isOwnedByOtherInstance: () => false,
    getLogisticsCtx: () => logisticsCtx,
    resolveClubTgChatIds: (tids: Array<string | null | undefined>) => {
      const out: string[] = [];
      for (const tid of tids) {
        for (const [k, v] of Object.entries(db.telegramClubLinks || {})) {
          if (v === tid) out.push(k.replace(/^tg_/, ""));
        }
      }
      return out;
    },
    enqueueClubTgMessage: (tids, text, opts) => {
      sentMessages.push({
        teamIds: tids.filter(Boolean) as string[],
        text,
        replyMarkup: opts?.replyMarkup,
      });
    },
    hasBotTokenConfigured: () => overrides?.hasBotToken !== false,
    isPersonalBotAlertsEnabled: () => overrides?.personalBotEnabled !== false,
    FRIENDLY_COMP: "friendly_match",
    LINEUP_LOCK_BEFORE_MS: 10 * 60 * 1000,
  };

  return {
    db,
    ctx,
    baseNowMs,
    sentMessages,
    teamStaffReady,
    getSaveCalls: () => saveCalls,
    runScan: (nowMs = baseNowMs, extra?: any) =>
      scanPreMatchTgAlerts(ctx, {
        nowMs,
        dispatch: (tids, text, opts) => {
          sentMessages.push({ teamIds: tids, text, replyMarkup: opts?.replyMarkup });
        },
        ...extra,
      }),
  };
}

describe("pre-match Telegram DM alerts", () => {
  it("uses 45-minute check interval and defaults to 2h lead window", () => {
    assert.equal(DEFAULT_PREMATCH_ALERT_LEAD_HOURS, 2);
    assert.equal(PREMATCH_ALERT_CHECK_INTERVAL_MS, 45 * 60 * 1000);
  });

  it("alerts away club 2h before kickoff with exact countdowns to logistics (1h) and lineup (1h 50m)", () => {
    const h = createHarness({ nowMs: new Date("2026-08-15T17:00:00+03:00").getTime() });
    h.db.fixtures.push({
      id: "fx_1",
      comp: "rpl",
      season: "2026/27",
      round: 5,
      status: "scheduled",
      home: "zenit",
      away: "spartak",
      realDate: "2026-08-15",
      realTime: "19:00",
    });
    // Home club Zenit already submitted its lineup
    h.db.lineups["fx_1:zenit"] = { starters: ["zp_1"] };

    const res = h.runScan();
    assert.equal(res.checkedFixtures, 1);
    assert.equal(res.alertsQueued, 1);
    assert.equal(h.sentMessages.length, 1);
    assert.deepEqual(h.sentMessages[0].teamIds, ["spartak"]);
    assert.match(h.sentMessages[0].text, /До матча 2 часа — грозит техническое поражение \(0:3\)/);
    assert.match(h.sentMessages[0].text, /Не подан стартовый состав/);
    assert.match(h.sentMessages[0].text, /до закрытия подачи состава осталось 1 час 50 минут \(до 18:50 МСК\) — успей подать, иначе будет тех\. поражение/);
    assert.match(h.sentMessages[0].text, /выезд не оформлен/);
    assert.match(h.sentMessages[0].text, /до закрытия возможности подать выезд остался 1 час \(до 18:00 МСК\) — успей подать, иначе будет тех\. поражение/);
    assert.match(h.sentMessages[0].text, /Санкт-Петербург/);
    assert.match(h.sentMessages[0].text, /18:00 МСК/);
    assert.ok(h.sentMessages[0].replyMarkup?.inline_keyboard?.[0]?.[0]?.web_app?.url?.endsWith("/#/club"));
    assert.ok(h.db.preMatchTgAlerts["fx_1:spartak"]);
    assert.equal(h.getSaveCalls() > 0, true);
  });

  it("alerts for unresolved away travel incident even after trip confirmation", () => {
    const h = createHarness({ nowMs: new Date("2026-08-15T17:15:00+03:00").getTime() });
    h.db.fixtures.push({
      id: "fx_inc",
      comp: "rpl",
      season: "2026/27",
      round: 6,
      status: "scheduled",
      home: "zenit",
      away: "spartak",
      realDate: "2026-08-15",
      realTime: "19:00",
    });
    h.db.lineups["fx_inc:zenit"] = { starters: ["zp_1"] };
    h.db.lineups["fx_inc:spartak"] = { starters: ["p_1"] };
    h.db.awayLogistics["fx_inc:spartak"] = {
      confirmedAt: "2026-08-15T10:00:00.000Z",
      incident: {
        id: "inc1",
        title: "Задержка чартера <Шереметьево & Пулково>",
        fixCost: 15000,
        resolved: false,
      },
    };

    const res = h.runScan();
    assert.equal(res.alertsQueued, 1);
    assert.match(h.sentMessages[0].text, /Дорожная накладка по выезду/);
    // Verifies HTML escaping for dynamic incident title
    assert.match(h.sentMessages[0].text, /&lt;Шереметьево &amp; Пулково&gt;/);
    assert.doesNotMatch(h.sentMessages[0].text, /<Шереметьево/);
  });

  it("does not alert when lineup and clean away logistics are already submitted", () => {
    const h = createHarness();
    h.db.fixtures.push({
      id: "fx_ok",
      comp: "rpl",
      season: "2026/27",
      status: "scheduled",
      home: "zenit",
      away: "spartak",
      realDate: "2026-08-15",
      realTime: "19:00",
    });
    h.db.lineups["fx_ok:zenit"] = { starters: ["zp_1"] };
    h.db.lineups["fx_ok:spartak"] = { starters: ["p_1"] };
    h.db.awayLogistics["fx_ok:spartak"] = {
      confirmedAt: "2026-08-15T09:00:00.000Z",
      incident: null,
    };

    const res = h.runScan();
    assert.equal(res.checkedFixtures, 1);
    assert.equal(res.alertsQueued, 0);
    assert.equal(h.sentMessages.length, 0);
  });

  it("alerts home team when departing from a distant training camp requires away logistics", () => {
    const h = createHarness();
    h.db.trainingCamps.push({
      id: "camp_sochi",
      teamId: "spartak",
      status: "active",
      city: "Сочи",
      country: "Россия",
      hotelName: "Лазурный берег",
      lat: 43.41,
      lon: 39.96,
      tz: 3,
      startDate: "2026-08-10",
      endDate: "2026-08-20",
    });
    h.db.fixtures.push({
      id: "fx_camp",
      comp: "rpl",
      season: "2026/27",
      status: "scheduled",
      home: "spartak",
      away: "zenit",
      gameDate: "2026-08-15",
      realDate: "2026-08-15",
      realTime: "19:00",
    });
    h.db.lineups["fx_camp:spartak"] = { starters: ["p_1"] };
    h.db.lineups["fx_camp:zenit"] = { starters: ["zp_1"] };
    h.db.awayLogistics["fx_camp:zenit"] = { confirmedAt: "2026-08-15T10:00:00.000Z" };

    const evalHome = evaluateClubPreMatchRisks(h.ctx, h.db.fixtures[0], "spartak", h.baseNowMs);
    assert.ok(evalHome);
    assert.equal(evalHome.needsTravel, true);
    assert.ok(evalHome.issues.some((i) => i.code === "missing_logistics"));

    const res = h.runScan();
    assert.equal(res.alertsQueued, 1);
    assert.deepEqual(h.sentMessages[0].teamIds, ["spartak"]);
  });

  it("respects lead hours window (2h vs 3h), deduplicates repeated ticks, and re-alerts if rescheduled", () => {
    const h = createHarness({
      nowMs: new Date("2026-08-15T16:15:00+03:00").getTime(), // 2h 45m before 19:00
      leadHours: 2,
    });
    h.db.fixtures.push({
      id: "fx_win",
      comp: "rpl",
      season: "2026/27",
      status: "scheduled",
      home: "zenit",
      away: "spartak",
      realDate: "2026-08-15",
      realTime: "19:00",
    });
    h.db.lineups["fx_win:zenit"] = { starters: ["zp_1"] };

    // 2h 45m away with leadHours=2 -> not yet
    assert.equal(h.runScan().alertsQueued, 0);

    // At 17:10 MSK (1h 50m away) -> triggers once
    const t1710 = new Date("2026-08-15T17:10:00+03:00").getTime();
    assert.equal(h.runScan(t1710).alertsQueued, 1);

    // Repeated tick 45 minutes later -> deduplicated
    assert.equal(h.runScan(t1710 + PREMATCH_ALERT_CHECK_INTERVAL_MS).alertsQueued, 0);

    // Match rescheduled to 22:00 MSK; scan at 20:15 MSK (1h 45m away) -> alerts for new kickoff!
    h.db.fixtures[0].realTime = "22:00";
    const t2015 = new Date("2026-08-15T20:15:00+03:00").getTime();
    assert.equal(h.runScan(t2015).alertsQueued, 1);
    assert.equal(h.sentMessages.length, 2);
  });

  it("skips bot clubs, noRestrictions matches, and unlinked clubs without marking them sent", () => {
    const h = createHarness();
    h.db.fixtures.push(
      {
        id: "fx_norestr",
        comp: "rpl",
        season: "2026/27",
        status: "scheduled",
        noRestrictions: true,
        home: "zenit",
        away: "spartak",
        realDate: "2026-08-15",
        realTime: "19:00",
      },
      {
        id: "fx_bot",
        comp: "rpl",
        season: "2026/27",
        status: "scheduled",
        home: "zenit",
        away: "bot_fc",
        realDate: "2026-08-15",
        realTime: "19:00",
      }
    );
    h.db.lineups["fx_bot:zenit"] = { starters: ["zp_1"] };
    assert.equal(h.runScan().alertsQueued, 0);

    // Unlinked club doesn't get marked sent until TG is linked
    delete h.db.telegramClubLinks.tg_1001;
    h.db.fixtures.push({
      id: "fx_link_later",
      comp: "rpl",
      season: "2026/27",
      status: "scheduled",
      home: "zenit",
      away: "spartak",
      realDate: "2026-08-15",
      realTime: "19:00",
    });
    h.db.lineups["fx_link_later:zenit"] = { starters: ["zp_1"] };
    assert.equal(h.runScan().alertsQueued, 0);
    assert.equal(h.db.preMatchTgAlerts["fx_link_later:spartak"], undefined);

    // Owner links Telegram 20 mins later -> next tick delivers the alert
    h.db.telegramClubLinks.tg_1001 = "spartak";
    assert.equal(h.runScan(h.baseNowMs + 20 * 60_000).alertsQueued, 1);
  });

  it("includes missing staff/squad risks and uses non-TP wording for friendly fixtures", () => {
    const h = createHarness();
    h.teamStaffReady.delete("spartak");
    h.db.squads.spartak = ["p_1", "p_2"];
    h.db.fixtures.push({
      id: "fx_rpl_staff",
      comp: "rpl",
      season: "2026/27",
      status: "scheduled",
      home: "spartak",
      away: "zenit",
      realDate: "2026-08-15",
      realTime: "19:00",
    });
    h.db.lineups["fx_rpl_staff:spartak"] = { starters: ["p_1"] };
    h.db.lineups["fx_rpl_staff:zenit"] = { starters: ["zp_1"] };
    h.db.awayLogistics["fx_rpl_staff:zenit"] = { confirmedAt: "2026-08-15T10:00:00.000Z" };

    const res = h.runScan();
    assert.equal(res.alertsQueued, 1);
    assert.match(h.sentMessages[0].text, /Не подана полная заявка/);
    assert.match(h.sentMessages[0].text, /подайте заявку \(минимум 11 игроков\) в кабинете клуба.*иначе будет тех\. поражение/);
    assert.match(h.sentMessages[0].text, /Не укомплектован обязательный тренерский штаб/);
    assert.match(h.sentMessages[0].text, /назначьте недостающих специалистов в разделе «Штаб».*иначе будет тех\. поражение/);

    // Non-TP friendly fixture should remind without claiming 0:3 tech defeat
    const friendlyFx = {
      id: "fx_fr",
      comp: "friendly_match",
      season: "2026/27",
      status: "scheduled",
      home: "zenit",
      away: "spartak",
      realDate: "2026-08-15",
      realTime: "19:00",
    };
    const evFr = evaluateClubPreMatchRisks(h.ctx, friendlyFx, "spartak", h.baseNowMs)!;
    assert.equal(evFr.techDefeatEnabled, false);
    const msgFr = buildPreMatchTgAlertMessage(h.ctx, friendlyFx, evFr, h.baseNowMs);
    assert.match(msgFr.text, /Срочное напоминание перед матчем/);
    assert.doesNotMatch(msgFr.text, /техническое поражение \(0:3\)/);
  });
});
