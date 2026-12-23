// @ts-nocheck
// Admin seasons, breaks, playoffs, draw studio & prize structure
import type { Express } from "express";
import type { ServerContext } from "../server_types.ts";

export function registerAdminSeasonDrawModule(_app: Express, __srvCtx: ServerContext) {
  Object.defineProperties(__srvCtx, {
    DEFAULT_INTERNATIONAL_BREAKS: { enumerable: true, configurable: true, get: () => DEFAULT_INTERNATIONAL_BREAKS },
    buildDrawTournamentBrief: { enumerable: true, configurable: true, get: () => buildDrawTournamentBrief },
    buildFallbackDrawScript: { enumerable: true, configurable: true, get: () => buildFallbackDrawScript },
    checkMidnightScheduleTick: { enumerable: true, configurable: true, get: () => checkMidnightScheduleTick },
    determineSuperCupTeams: { enumerable: true, configurable: true, get: () => determineSuperCupTeams },
    ensureInitialBudgets: { enumerable: true, configurable: true, get: () => ensureInitialBudgets },
    ensureSeasonBreakSettings: { enumerable: true, configurable: true, get: () => ensureSeasonBreakSettings },
    ensureSuperCupFixture: { enumerable: true, configurable: true, get: () => ensureSuperCupFixture },
    generateDrawAiScript: { enumerable: true, configurable: true, get: () => generateDrawAiScript },
    getAvailableSeasons: { enumerable: true, configurable: true, get: () => getAvailableSeasons },
    getCompParticipantIds: { enumerable: true, configurable: true, get: () => getCompParticipantIds },
    getDrawRealViewersCount: { enumerable: true, configurable: true, get: () => getDrawRealViewersCount },
    getPreviousSeason: { enumerable: true, configurable: true, get: () => getPreviousSeason },
    getSeasonBreakBlockReason: { enumerable: true, configurable: true, get: () => getSeasonBreakBlockReason },
    getSeasonBreakState: { enumerable: true, configurable: true, get: () => getSeasonBreakState },
    getSeasonBreakWindows: { enumerable: true, configurable: true, get: () => getSeasonBreakWindows },
    getSeasonBreaks: { enumerable: true, configurable: true, get: () => getSeasonBreaks },
    getSeasonRotationPreview: { enumerable: true, configurable: true, get: () => getSeasonRotationPreview },
    getSuperCupVenue: { enumerable: true, configurable: true, get: () => getSuperCupVenue },
    isTournamentCompId: { enumerable: true, configurable: true, get: () => isTournamentCompId },
    maybeAutoStartSeasonBreak: { enumerable: true, configurable: true, get: () => maybeAutoStartSeasonBreak },
    calculateCupPrizeSuggestions: { enumerable: true, configurable: true, get: () => calculateCupPrizeSuggestions },
  });

function getSeasonBreaks(startYear, customCfg?: any) {
  const y = Number(startYear) || 2026;
  const sepOct = __srvCtx.computeBreakWindow(`${y}-09-21`, 16);
  const nov = __srvCtx.computeBreakWindow(`${y}-11-09`, 9);
  const wDays = __srvCtx.clamp(Number(customCfg?.winterConfig?.durationDays) || 76, 1, 240);
  const wRound = __srvCtx.clamp(Number(customCfg?.winterConfig?.afterRound) || 18, 1, 29);
  const wEnabled = customCfg?.winterConfig?.enabled !== false;
  const winter = __srvCtx.computeBreakWindow(`${y}-12-14`, wDays);
  const mar = __srvCtx.computeBreakWindow(`${y + 1}-03-23`, 9);
  const jun = __srvCtx.computeBreakWindow(`${y + 1}-06-01`, 9);
  const sDays = __srvCtx.clamp(Number(customCfg?.summerConfig?.durationDays) || 38, 1, 240);
  const sRound = __srvCtx.clamp(Number(customCfg?.summerConfig?.afterRound) || 30, 1, 30);
  const sEnabled = customCfg?.summerConfig?.enabled !== false;
  const summer = __srvCtx.computeBreakWindow(`${y + 1}-06-10`, sDays);
  const res = [
    { id: "ib_sepoct", name: "\u041F\u0430\u0443\u0437\u0430 \u043D\u0430 \u0441\u0431\u043E\u0440\u043D\u044B\u0435 (21 \u0441\u0435\u043D\u0442\u044F\u0431\u0440\u044F \u2014 6 \u043E\u043A\u0442\u044F\u0431\u0440\u044F, 16 \u0434\u043D\u0435\u0439)", start: sepOct.start, end: sepOct.end, duration: 16 },
    { id: "ib_nov", name: "\u041F\u0430\u0443\u0437\u0430 \u043D\u0430 \u0441\u0431\u043E\u0440\u043D\u044B\u0435 (9\u201317 \u043D\u043E\u044F\u0431\u0440\u044F, 9 \u0434\u043D\u0435\u0439)", start: nov.start, end: nov.end, duration: 9 },
    ...(wEnabled ? [{ id: "winter_break", name: `\u0417\u0438\u043C\u043D\u044F\u044F \u043F\u0430\u0443\u0437\u0430 (\u043F\u043E\u0441\u043B\u0435 ${wRound}-\u0433\u043E \u0442\u0443\u0440\u0430, ${wDays} \u0434\u043D.)`, start: winter.start, end: winter.end, afterRound: wRound, duration: wDays }] : []),
    { id: "ib_mar", name: "\u041F\u0430\u0443\u0437\u0430 \u043D\u0430 \u0441\u0431\u043E\u0440\u043D\u044B\u0435 (23\u201331 \u043C\u0430\u0440\u0442\u0430, 9 \u0434\u043D\u0435\u0439)", start: mar.start, end: mar.end, duration: 9 },
    { id: "ib_jun", name: "\u041F\u0430\u0443\u0437\u0430 \u043D\u0430 \u0441\u0431\u043E\u0440\u043D\u044B\u0435 (1\u20139 \u0438\u044E\u043D\u044F, 9 \u0434\u043D\u0435\u0439)", start: jun.start, end: jun.end, duration: 9 },
    ...(sEnabled ? [{ id: "summer_break", name: `\u041B\u0435\u0442\u043D\u044F\u044F \u043F\u0430\u0443\u0437\u0430 (\u043F\u043E\u0441\u043B\u0435 ${sRound}-\u0433\u043E \u0442\u0443\u0440\u0430, ${sDays} \u0434\u043D.)`, start: summer.start, end: summer.end, afterRound: sRound, duration: sDays }] : [])
  ];
  return res;
}
var DEFAULT_INTERNATIONAL_BREAKS = getSeasonBreaks(2026);
function ensureSeasonBreakSettings() {
  if (!__srvCtx.db.settings || typeof __srvCtx.db.settings !== "object") __srvCtx.db.settings = {};
  if (!__srvCtx.db.settings.seasonBreak || typeof __srvCtx.db.settings.seasonBreak !== "object") {
    __srvCtx.db.settings.seasonBreak = {
      active: false,
      type: null,
      season: __srvCtx.S(),
      title: "",
      subtitle: "",
      startDate: "",
      endDate: "",
      durationDays: 0,
      startedAt: null,
      endedAt: null,
      startedBy: null,
      autoStart: true,
      openTransferWindowOnStart: true,
      showCampsTabOnStart: true,
      notifyClubsOnStart: true,
      notifyTgOnStart: true,
      eventId: null,
      dismissedKeys: [],
      winterConfig: { enabled: true, afterRound: 18, durationDays: 76 },
      summerConfig: { enabled: true, afterRound: 30, durationDays: 38 }
    };
  }
  const sb = __srvCtx.db.settings.seasonBreak;
  if (sb.autoStart === void 0) sb.autoStart = true;
  if (!Array.isArray(sb.dismissedKeys)) sb.dismissedKeys = [];
  if (!sb.winterConfig || typeof sb.winterConfig !== "object") {
    sb.winterConfig = { enabled: true, afterRound: 18, durationDays: 76 };
  }
  if (!sb.summerConfig || typeof sb.summerConfig !== "object") {
    sb.summerConfig = { enabled: true, afterRound: 30, durationDays: 38 };
  }
  sb.winterConfig.enabled = sb.winterConfig.enabled !== false;
  sb.winterConfig.afterRound = __srvCtx.clamp(Math.round(Number(sb.winterConfig.afterRound) || 18), 1, 29);
  sb.winterConfig.durationDays = __srvCtx.clamp(Math.round(Number(sb.winterConfig.durationDays) || 76), 1, 240);
  sb.summerConfig.enabled = sb.summerConfig.enabled !== false;
  sb.summerConfig.afterRound = __srvCtx.clamp(Math.round(Number(sb.summerConfig.afterRound) || 30), 1, 30);
  sb.summerConfig.durationDays = __srvCtx.clamp(Math.round(Number(sb.summerConfig.durationDays) || 38), 1, 240);
  return sb;
}
function getRplRoundDateSummary(season = __srvCtx.S()) {
  const s = String(season || __srvCtx.S());
  const rplFx = (__srvCtx.db.fixtures || []).filter((f: any) => f && f.comp === "rpl" && (!f.season || f.season === s) && !f.tech);
  const roundDates: Record<number, { minDate: string; maxDate: string; done: number; total: number }> = {};
  let maxRound = 0;
  let lockedRound = 0;
  for (const f of rplFx) {
    const r = Number(f.round || 0);
    if (!r) continue;
    if (r > maxRound) maxRound = r;
    if (f.status !== "scheduled" && r > lockedRound) lockedRound = r;
    const d = String(f.gameDate || f.date || "").slice(0, 10);
    if (!roundDates[r]) {
      roundDates[r] = { minDate: d || "", maxDate: d || "", done: 0, total: 0 };
    }
    const entry = roundDates[r];
    entry.total++;
    if (f.status === "done") entry.done++;
    if (d) {
      if (!entry.minDate || d < entry.minDate) entry.minDate = d;
      if (!entry.maxDate || d > entry.maxDate) entry.maxDate = d;
    }
  }
  return { maxRound: maxRound || 30, lockedRound, roundDates };
}
function getSeasonBreakWindows(season = __srvCtx.S()) {
  const sb = ensureSeasonBreakSettings();
  const startYear = parseInt(String(season || __srvCtx.S()).slice(0, 4), 10) || 2026;
  const brks = Array.isArray(__srvCtx.db?.internationalBreaks) && __srvCtx.db.internationalBreaks.length ? __srvCtx.db.internationalBreaks : getSeasonBreaks(startYear, sb);
  const wBrk = brks.find((b: any) => String(b.id) === "winter_break") || brks.find((b: any) => String(b.id).startsWith("winter_break"));
  const sBrk = brks.find((b: any) => String(b.id) === "summer_break") || brks.find((b: any) => String(b.id).startsWith("summer_break"));
  const { roundDates } = getRplRoundDateSummary(season);

  const wCfg = sb.winterConfig;
  const wAfterInfo = roundDates[wCfg.afterRound];
  const wStart = wAfterInfo?.maxDate
    ? __srvCtx.addDays(wAfterInfo.maxDate, 1)
    : (wBrk?.start || `${startYear}-12-14`);
  const wDays = __srvCtx.clamp(Number(wCfg.durationDays) || 76, 1, 240);
  const wEnd = __srvCtx.addDays(wStart, wDays - 1);

  const sCfg = sb.summerConfig;
  const sAfterInfo = roundDates[sCfg.afterRound];
  const sStart = sAfterInfo?.maxDate
    ? __srvCtx.addDays(sAfterInfo.maxDate, 1)
    : (sBrk?.start || `${startYear + 1}-06-10`);
  const sDays = __srvCtx.clamp(Number(sCfg.durationDays) || 38, 1, 240);
  const sEnd = __srvCtx.addDays(sStart, sDays - 1);

  return {
    winter: {
      enabled: wCfg.enabled !== false,
      afterRound: wCfg.afterRound,
      durationDays: wDays,
      start: wStart,
      end: wEnd,
      name: `Зимняя пауза (после ${wCfg.afterRound}-го тура, ${wDays} дн.)`
    },
    summer: {
      enabled: sCfg.enabled !== false,
      afterRound: sCfg.afterRound,
      durationDays: sDays,
      start: sStart,
      end: sEnd,
      name: `Летняя пауза (после ${sCfg.afterRound}-го тура, ${sDays} дн.)`
    }
  };
}
function getSeasonBreakState(opts: { includeRounds?: boolean } = {}) {
  const sb = ensureSeasonBreakSettings();
  const season = __srvCtx.S();
  const windows = getSeasonBreakWindows(season);
  const currentGameDate = __srvCtx.getCurrentGameDate(season);
  const rplFx = (__srvCtx.db.fixtures || []).filter((f: any) => f && f.comp === "rpl" && (!f.season || f.season === season) && !f.tech);
  const wAfter = sb.winterConfig.afterRound;
  const sAfter = sb.summerConfig.afterRound;

  const wUpToFx = rplFx.filter((f: any) => Number(f.round) >= 1 && Number(f.round) <= wAfter);
  const wAfterFx = rplFx.filter((f: any) => Number(f.round) > wAfter);
  const wUpToDone = wUpToFx.filter((f: any) => f.status === "done").length;
  const wNextStarted = wAfterFx.some((f: any) => f.status === "done" || f.status === "live");

  const sUpToFx = rplFx.filter((f: any) => Number(f.round) >= 1 && Number(f.round) <= sAfter);
  const sAfterFx = rplFx.filter((f: any) => Number(f.round) > sAfter);
  const sUpToDone = sUpToFx.filter((f: any) => f.status === "done").length;
  const sNextStarted = sAfterFx.some((f: any) => f.status === "done" || f.status === "live");

  const fullRplDone = rplFx.filter((f: any) => f.status === "done").length;
  const nextOfficialFx = (__srvCtx.db.fixtures || [])
    .filter((f: any) => f && (!f.season || f.season === season) && f.status === "scheduled" && ["rpl", "cup", "supercup", "playoff", "playoff_rpl_fnl"].includes(String(f.comp || "")))
    .sort((a: any, b: any) => String(a.gameDate || a.date || "").localeCompare(String(b.gameDate || b.date || "")))[0] || null;

  let recommendedType: "winter" | "summer" | null = null;
  let recommendedReason = "";
  const winterReady = sb.winterConfig.enabled && wUpToFx.length > 0 && wUpToDone >= wUpToFx.length && !wNextStarted;
  const hasUnfinishedPostSeason =
    sAfter >= 30 &&
    (__srvCtx.db.fixtures || []).some(
      (f: any) =>
        f &&
        (!f.season || f.season === season) &&
        f.status !== "done" &&
        (f.comp === "playoff" || f.comp === "playoff_rpl_fnl" || f.comp === "cup")
    );
  const summerReady = sb.summerConfig.enabled && sUpToFx.length > 0 && sUpToDone >= sUpToFx.length && !sNextStarted && !hasUnfinishedPostSeason;
  if (winterReady && (!summerReady || wAfter <= sAfter)) {
    recommendedType = "winter";
    recommendedReason = `Все матчи до ${wAfter}-го тура РПЛ (${wUpToDone}/${wUpToFx.length}) сыграны — можно начинать зимнюю паузу (${sb.winterConfig.durationDays} дн.).`;
  } else if (summerReady) {
    recommendedType = "summer";
    recommendedReason = `Все матчи до ${sAfter}-го тура РПЛ (${sUpToDone}/${sUpToFx.length}) сыграны — можно открывать летнюю паузу (${sb.summerConfig.durationDays} дн.).`;
  }

  const activeType = sb.active && (sb.type === "winter" || sb.type === "summer") ? sb.type : null;
  const activeStart = sb.startDate || (activeType === "winter" ? windows.winter.start : activeType === "summer" ? windows.summer.start : "");
  const activeEnd = sb.endDate || (activeType === "winter" ? windows.winter.end : activeType === "summer" ? windows.summer.end : "");
  const activeDuration = (activeStart && activeEnd && activeEnd >= activeStart)
    ? (__srvCtx.daysBetween(activeStart, activeEnd) + 1)
    : (activeType === "winter" ? windows.winter.durationDays : activeType === "summer" ? windows.summer.durationDays : 0);

  let rplRoundDatesCompact: Record<number, string> | undefined = void 0;
  let lockedRplRound = 0;
  if (opts.includeRounds) {
    const sum = getRplRoundDateSummary(season);
    lockedRplRound = sum.lockedRound;
    rplRoundDatesCompact = {};
    for (const [rk, rv] of Object.entries(sum.roundDates)) {
      if (rv.maxDate) rplRoundDatesCompact[Number(rk)] = rv.maxDate;
    }
  }

  return {
    active: !!sb.active && !!activeType,
    type: activeType,
    season: sb.season || season,
    title: sb.title || (activeType === "winter" ? `Зимняя пауза в РПЛ ${season}` : activeType === "summer" ? `Летняя пауза и межсезонье ${season}` : ""),
    subtitle: sb.subtitle || "",
    startDate: activeStart,
    endDate: activeEnd,
    durationDays: activeDuration,
    startedAt: sb.startedAt || null,
    endedAt: sb.endedAt || null,
    startedBy: sb.startedBy || null,
    autoStart: sb.autoStart !== false,
    eventId: sb.eventId || null,
    currentGameDate,
    winterConfig: { ...sb.winterConfig },
    summerConfig: { ...sb.summerConfig },
    winterWindow: windows.winter,
    summerWindow: windows.summer,
    progress: {
      autumnDone: wUpToDone,
      autumnTotal: wUpToFx.length,
      winterAfterRound: wAfter,
      springDone: wAfterFx.filter((f: any) => f.status === "done" || f.status === "live").length,
      summerDone: sUpToDone,
      summerTotal: sUpToFx.length,
      summerAfterRound: sAfter,
      fullRplDone,
      fullRplTotal: rplFx.length
    },
    ...(opts.includeRounds ? { rplRoundDates: rplRoundDatesCompact, lockedRplRound } : {}),
    recommendedType,
    recommendedReason,
    nextOfficialDate: nextOfficialFx ? String(nextOfficialFx.gameDate || nextOfficialFx.date || "") : "",
    nextOfficialLabel: nextOfficialFx ? String(nextOfficialFx.label || __srvCtx.compOf(nextOfficialFx.comp)?.name || "") : ""
  };
}
function startOfficialSeasonBreak(typeRaw: string, opts: any = {}) {
  const type: "winter" | "summer" = typeRaw === "summer" ? "summer" : "winter";
  const sb = ensureSeasonBreakSettings();
  const season = __srvCtx.S();
  const windows = getSeasonBreakWindows(season);
  const gNow = __srvCtx.getCurrentGameDate(season);
  const win = type === "winter" ? windows.winter : windows.summer;
  const cfg = type === "winter" ? sb.winterConfig : sb.summerConfig;
  const startDate = opts.startDate && /^\d{4}-\d{2}-\d{2}$/.test(String(opts.startDate))
    ? String(opts.startDate)
    : (win.start || gNow);
  const explicitDays = Number(opts.durationDays);
  const endDate = opts.endDate && /^\d{4}-\d{2}-\d{2}$/.test(String(opts.endDate))
    ? String(opts.endDate)
    : (Number.isFinite(explicitDays) && explicitDays >= 1
      ? __srvCtx.addDays(startDate, __srvCtx.clamp(Math.round(explicitDays), 1, 240) - 1)
      : __srvCtx.addDays(startDate, __srvCtx.clamp(Number(cfg.durationDays) || (type === "winter" ? 76 : 38), 1, 240) - 1));
  const finalEnd = endDate >= startDate ? endDate : startDate;
  const actualDays = __srvCtx.daysBetween(startDate, finalEnd) + 1;

  const defaultTitle = type === "winter"
    ? `Официальная зимняя пауза в РПЛ · Сезон ${season}`
    : `Официальная летняя пауза и межсезонье · Сезон ${season}`;
  const defaultSub = type === "winter"
    ? `После ${cfg.afterRound}-го тура наступает зимняя пауза на ${actualDays} дн. Открыты сборы, турниры, спарринги и трансферное окно.`
    : `После ${cfg.afterRound}-го тура наступает летняя пауза на ${actualDays} дн. Время сборов, межсезонных турниров, спаррингов и трансферов.`;
  sb.active = true;
  sb.type = type;
  sb.season = season;
  sb.title = String(opts.title || "").trim() || defaultTitle;
  sb.subtitle = String(opts.subtitle || "").trim() || defaultSub;
  sb.startDate = startDate;
  sb.endDate = finalEnd;
  sb.durationDays = actualDays;
  sb.startedAt = Date.now();
  sb.endedAt = null;
  sb.startedBy = opts.startedBy === "auto" ? "auto" : "admin";
  sb.eventId = "brk_" + __srvCtx.uid();
  sb.dismissedKeys = (sb.dismissedKeys || []).filter((k: string) => k !== `${season}:${type}`);

  const openTw = opts.openTransferWindow !== false;
  if (openTw) {
    if (!__srvCtx.db.settings.transferWindow || typeof __srvCtx.db.settings.transferWindow !== "object") {
      __srvCtx.db.settings.transferWindow = { isOpen: true, closedAtRound: null, closedAtSeason: null, graceRounds: 2, windowSeq: 1, windowId: `${season}_w1` };
    }
    const tw = __srvCtx.db.settings.transferWindow;
    if (!tw.isOpen) {
      tw.windowSeq = Number(tw.windowSeq || 1) + 1;
      tw.windowId = `${season}_w${tw.windowSeq}`;
      tw.isOpen = true;
      tw.closedAtRound = null;
      tw.closedAtSeason = null;
      try {
        __srvCtx.processScheduledTransfersOnWindowOpen();
      } catch (e) {
        console.error("[startOfficialSeasonBreak processScheduledTransfersOnWindowOpen]", e);
      }
    }
  }
  const enableCamps = opts.enableCampsTab !== false;
  if (enableCamps) {
    __srvCtx.db.settings.campsTabEnabled = true;
  }
  if (opts.notifyClubs !== false) {
    if (!Array.isArray(__srvCtx.db.clubNotifications)) __srvCtx.db.clubNotifications = [];
    const activeComps = new Set(["rpl", "fnl", "2la_gold", "2la_silver", "2lb_1", "2lb_2", "2lb_3", "2lb_4", "media", "media_div2"]);
    const nowIso = (new Date()).toISOString();
    const icon = type === "winter" ? "❄️" : "☀️";
    for (const tm of __srvCtx.db.teams || []) {
      if (!tm || !activeComps.has(tm.comp)) continue;
      __srvCtx.db.clubNotifications.unshift({
        id: __srvCtx.uid(),
        teamId: tm.id,
        type: "season_break",
        subtype: type,
        title: `${icon} ${sb.title}`,
        message: `${sb.subtitle} Период паузы: ${sb.startDate} — ${sb.endDate} (${actualDays} дн.). Планируйте сборы, турниры, товарищеские матчи и трансферы!`,
        amount: 0,
        formattedAmount: "",
        createdAt: Date.now(),
        date: nowIso,
        read: false
      });
    }
    if (__srvCtx.db.clubNotifications.length > 500) __srvCtx.db.clubNotifications.length = 500;
  }
  if (opts.notifyTg !== false) {
    const icon = type === "winter" ? "❄️" : "☀️";
    const siteLink = __srvCtx.db.settings.siteUrl ? `\n🔗 ${__srvCtx.esc(__srvCtx.db.settings.siteUrl)}/#/tournaments` : "";
    __srvCtx.tg(`${icon} <b>${__srvCtx.esc(sb.title)}</b>\n\n${__srvCtx.esc(sb.subtitle)}\n📅 <b>Даты паузы:</b> ${__srvCtx.esc(sb.startDate)} — ${__srvCtx.esc(sb.endDate)} (${actualDays} дн.)\n🏕️ Раздел «Сборы и турниры» открыт для всех клубов!\n🔄 Трансферное окно: <b>${__srvCtx.db.settings.transferWindow?.isOpen ? "ОТКРЫТО" : "по регламенту"}</b>${siteLink}`);
  }
  __srvCtx.save(["settings", "clubNotifications", "teams"]);
  return getSeasonBreakState({ includeRounds: true });
}
function endOfficialSeasonBreak(opts: any = {}) {
  const sb = ensureSeasonBreakSettings();
  const prevType = sb.type;
  const prevSeason = sb.season || __srvCtx.S();
  if (prevType) {
    const key = `${prevSeason}:${prevType}`;
    if (!sb.dismissedKeys.includes(key)) sb.dismissedKeys.push(key);
  }
  sb.active = false;
  sb.endedAt = Date.now();
  if (opts.closeTransferWindow && __srvCtx.db.settings.transferWindow?.isOpen) {
    __srvCtx.db.settings.transferWindow.isOpen = false;
    __srvCtx.db.settings.transferWindow.closedAtRound = __srvCtx.getCurrentRplRound(__srvCtx.S());
    __srvCtx.db.settings.transferWindow.closedAtSeason = __srvCtx.S();
  }
  if (opts.hideCampsTab) {
    __srvCtx.db.settings.campsTabEnabled = false;
  }
  if (opts.notifyClubs && prevType) {
    if (!Array.isArray(__srvCtx.db.clubNotifications)) __srvCtx.db.clubNotifications = [];
    const activeComps = new Set(["rpl", "fnl", "2la_gold", "2la_silver", "2lb_1", "2lb_2", "2lb_3", "2lb_4", "media", "media_div2"]);
    const nowIso = (new Date()).toISOString();
    const label = prevType === "winter" ? "Зимняя пауза завершена" : "Летняя пауза завершена";
    for (const tm of __srvCtx.db.teams || []) {
      if (!tm || !activeComps.has(tm.comp)) continue;
      __srvCtx.db.clubNotifications.unshift({
        id: __srvCtx.uid(),
        teamId: tm.id,
        type: "season_break",
        subtype: "ended",
        title: `⚽ ${label} — сезон возобновляется!`,
        message: "Официальная пауза подошла к концу. Проверьте заявки, составы и расписание ближайших туров.",
        amount: 0,
        formattedAmount: "",
        createdAt: Date.now(),
        date: nowIso,
        read: false
      });
    }
    if (__srvCtx.db.clubNotifications.length > 500) __srvCtx.db.clubNotifications.length = 500;
  }
  if (opts.notifyTg && prevType) {
    const label = prevType === "winter" ? "Зимняя пауза официально завершена" : "Летняя пауза официально завершена";
    __srvCtx.tg(`⚽ <b>${label}!</b>\nОфициальные матчи сезона ${__srvCtx.esc(__srvCtx.S())} возобновляются.`);
  }
  __srvCtx.save(["settings", "clubNotifications", "teams"]);
  return getSeasonBreakState({ includeRounds: true });
}
function maybeAutoStartSeasonBreak() {
  try {
    if (!__srvCtx.db || __srvCtx.db._wipedEmpty || !Array.isArray(__srvCtx.db.teams) || !__srvCtx.db.teams.length) return;
    const sb = ensureSeasonBreakSettings();
    if (sb.autoStart === false) return;
    const state = getSeasonBreakState();
    const season = __srvCtx.S();
    if (!sb.active) {
      if (state.recommendedType === "winter" && !sb.dismissedKeys.includes(`${season}:winter`)) {
        startOfficialSeasonBreak("winter", { startedBy: "auto", notifyClubs: true, notifyTg: true });
      } else if (state.recommendedType === "summer" && !sb.dismissedKeys.includes(`${season}:summer`)) {
        startOfficialSeasonBreak("summer", { startedBy: "auto", notifyClubs: true, notifyTg: true });
      }
    } else if (sb.startedBy === "auto" && sb.type === "winter") {
      if (state.currentGameDate && state.endDate && state.currentGameDate > state.endDate) {
        endOfficialSeasonBreak({ notifyClubs: false, notifyTg: false });
      }
    }
  } catch (e: any) {
    console.warn("[seasonBreak auto]", e?.message || e);
  }
}
function isTournamentCompId(comp?: string | null) {
  return String(comp || "").startsWith("tournament_");
}
function getSeasonBreakBlockReason(f: any): string | null {
  if (!f) return null;
  if (__srvCtx.isFriendlyFixture(f)) return null;
  const comp = String(f.comp || "");
  const sb = __srvCtx.db?.settings?.seasonBreak;
  const activeBreakType: "winter" | "summer" | null =
    sb?.active && (sb.type === "winter" || sb.type === "summer") ? sb.type : null;
  const fDate = String(f.gameDate || f.date || "").slice(0, 10);
  const dateWin = __srvCtx.getBreakWindowForDate(fDate);

  if (isTournamentCompId(comp)) {
    const trn = (__srvCtx.db?.tournaments || []).find(
      (x: any) => x && (x.compId === comp || "tournament_" + x.id === comp)
    );
    const trnType = trn?.pauseType || f.pauseType;
    if (activeBreakType && trnType && trnType !== activeBreakType) {
      return activeBreakType === "winter"
        ? "Во время зимней паузы могут проводиться только товарищеские матчи и зимние турниры"
        : "Во время летней паузы могут проводиться только товарищеские матчи и летние турниры";
    }
    if (dateWin && trnType && trnType !== dateWin.type) {
      return dateWin.type === "winter"
        ? "На даты зимней паузы разрешены только товарищеские матчи и зимние турниры"
        : "На даты летней паузы разрешены только товарищеские матчи и летние турниры";
    }
    return null;
  }

  if (activeBreakType) {
    const pauseName = activeBreakType === "winter" ? "зимней" : "летней";
    const trnName = activeBreakType === "winter" ? "зимние" : "летние";
    return `Сейчас действует официальная ${pauseName} пауза — могут играться только товарищеские матчи и ${trnName} турниры`;
  }

  if (dateWin) {
    if (dateWin.type === "winter") {
      return `Дата матча (${fDate}) попадает в зимнюю паузу (${dateWin.start} — ${dateWin.end}): в этот период разрешены только товарищеские матчи и зимние турниры`;
    }
    const sCfgAfter = Number(sb?.summerConfig?.afterRound || 30);
    const isPostSeasonDecider =
      sCfgAfter >= 30 &&
      (comp === "playoff" ||
        comp === "playoff_rpl_fnl" ||
        (comp === "cup" && (f.cupStage === "superfinal" || f.cupPath === "superfinal")));
    if (!isPostSeasonDecider) {
      return `Дата матча (${fDate}) попадает в летнюю паузу (${dateWin.start} — ${dateWin.end}): в этот период разрешены только товарищеские матчи и летние турниры`;
    }
  }
  return null;
}
function getCompParticipantIds(comp: string): string[] {
  if (!comp) return [];
  if (isTournamentCompId(comp)) {
    const trn = (__srvCtx.db.tournaments || []).find((x: any) => x && (x.compId === comp || `tournament_${x.id}` === comp));
    const ids = new Set<string>(Array.isArray(trn?.teamIds) ? trn.teamIds : []);
    for (const f of __srvCtx.seasonFx()) {
      if (f && f.comp === comp) {
        if (f.home) ids.add(f.home);
        if (f.away) ids.add(f.away);
      }
    }
    return [...ids];
  }
  return (__srvCtx.db.teams || []).filter((t: any) => t && t.comp === comp).map((t: any) => t.id);
}
function ensureInitialBudgets() {
  if (!Array.isArray(__srvCtx.db.budgetHistory)) __srvCtx.db.budgetHistory = [];
  let changed = false;
  for (const t of __srvCtx.db.teams) {
    if (t.budget === void 0 || t.budget === 0 && __srvCtx.INITIAL_RPL_BUDGETS[t.name] !== void 0) {
      if (__srvCtx.INITIAL_RPL_BUDGETS[t.name] !== void 0) {
        t.budget = __srvCtx.INITIAL_RPL_BUDGETS[t.name];
      } else if (t.comp === "fnl") {
        t.budget = 1e6;
      } else {
        t.budget = 5e5;
      }
      changed = true;
    }
  }
  if (__srvCtx.db.budgetHistory.length === 0) {
    const rplTeams = __srvCtx.db.teams.filter((t) => t.comp === "rpl");
    for (const t of rplTeams) {
      __srvCtx.db.budgetHistory.push({
        id: __srvCtx.uid(),
        teamId: t.id,
        teamName: t.name,
        amount: t.budget || 0,
        prevBudget: 0,
        newBudget: t.budget || 0,
        type: "initial",
        typeLabel: "\u0421\u0442\u0430\u0440\u0442\u043E\u0432\u044B\u0439 \u0431\u044E\u0434\u0436\u0435\u0442 \u0441\u0435\u0437\u043E\u043D\u0430",
        description: `\u0423\u0442\u0432\u0435\u0440\u0436\u0434\u0451\u043D \u0441\u0442\u0430\u0440\u0442\u043E\u0432\u044B\u0439 \u0431\u044E\u0434\u0436\u0435\u0442 \u0441\u0435\u0437\u043E\u043D\u0430 2026/27: \u20AC${(t.budget || 0).toLocaleString("ru-RU")}`,
        date: "2026-07-01T10:00:00.000Z",
        byAdmin: true
      });
    }
    changed = true;
  }
  if (changed) __srvCtx.save(["budgetHistory", "teams"]);
}
function getPreviousSeason(season) {
  const parts = String(season || "").split("/");
  if (parts.length === 2 && !isNaN(+parts[0])) {
    const y1 = +parts[0] - 1;
    const y2 = (+parts[1] - 1 + 100) % 100;
    return `${y1}/${String(y2).padStart(2, "0")}`;
  }
  return null;
}
function determineSuperCupTeams(targetSeason) {
  const season = targetSeason || __srvCtx.S();
  const prevSeason = getPreviousSeason(season);
  const spartak = __srvCtx.db.teams.find((t) => t.name === "\u0421\u043F\u0430\u0440\u0442\u0430\u043A") || __srvCtx.db.teams.find((t) => t.comp === "rpl");
  const zenit = __srvCtx.db.teams.find((t) => t.name === "\u0417\u0435\u043D\u0438\u0442") || __srvCtx.db.teams.find((t) => t.comp === "rpl" && t.id !== spartak?.id);
  const isFirstSeason = !prevSeason || season === "2026/27";
  if (isFirstSeason) {
    return {
      homeId: spartak?.id || "spartak",
      homeName: spartak?.name || "\u0421\u043F\u0430\u0440\u0442\u0430\u043A",
      homeLogo: __srvCtx.teamLogo(spartak?.id),
      awayId: zenit?.id || "zenit",
      awayName: zenit?.name || "\u0417\u0435\u043D\u0438\u0442",
      awayLogo: __srvCtx.teamLogo(zenit?.id),
      reason: "\u041C\u0430\u0442\u0447 \u0437\u0430 \u0421\u0443\u043F\u0435\u0440\u043A\u0443\u0431\u043E\u043A \u043F\u0435\u0440\u0432\u043E\u0433\u043E \u0441\u0435\u0437\u043E\u043D\u0430: \u0421\u043F\u0430\u0440\u0442\u0430\u043A \u2014 \u0417\u0435\u043D\u0438\u0442",
      isFirstSeason: true
    };
  }
  const prevRplTable = __srvCtx.getTableForSeason("rpl", prevSeason);
  const rplChamp = prevRplTable[0] || zenit;
  const rplRunnerUp = prevRplTable.find((t) => t.id !== rplChamp.id) || (spartak?.id !== rplChamp.id ? spartak : __srvCtx.db.teams.find((t) => t.comp === "rpl" && t.id !== rplChamp.id));
  const cupWinner = __srvCtx.getCupWinnerForSeason(prevSeason);
  let awayId = "";
  let awayName = "";
  let reason = "";
  if (cupWinner && cupWinner.id && cupWinner.id !== rplChamp.id) {
    awayId = cupWinner.id;
    awayName = cupWinner.name;
    reason = `\u0427\u0435\u043C\u043F\u0438\u043E\u043D \u0420\u041F\u041B (${rplChamp.name}) vs \u041E\u0431\u043B\u0430\u0434\u0430\u0442\u0435\u043B\u044C \u041A\u0443\u0431\u043A\u0430 \u0420\u043E\u0441\u0441\u0438\u0438 (${cupWinner.name})`;
  } else if (cupWinner && cupWinner.id === rplChamp.id) {
    awayId = rplRunnerUp.id;
    awayName = rplRunnerUp.name;
    reason = `\u0417\u043E\u043B\u043E\u0442\u043E\u0439 \u0434\u0443\u0431\u043B\u044C ${rplChamp.name} (\u043F\u043E\u0431\u0435\u0434\u0430 \u0432 \u0420\u041F\u041B \u0438 \u041A\u0443\u0431\u043A\u0435 \u0420\u043E\u0441\u0441\u0438\u0438) \u2014 \u0441\u043E\u043F\u0435\u0440\u043D\u0438\u043A: 2-\u0435 \u043C\u0435\u0441\u0442\u043E \u0420\u041F\u041B (${rplRunnerUp.name})`;
  } else {
    awayId = rplRunnerUp.id;
    awayName = rplRunnerUp.name;
    reason = `\u0427\u0435\u043C\u043F\u0438\u043E\u043D \u0420\u041F\u041B (${rplChamp.name}) vs 2-\u0435 \u043C\u0435\u0441\u0442\u043E \u0420\u041F\u041B (${rplRunnerUp.name})`;
  }
  return {
    homeId: rplChamp.id,
    homeName: rplChamp.name,
    homeLogo: __srvCtx.teamLogo(rplChamp.id),
    awayId,
    awayName,
    awayLogo: __srvCtx.teamLogo(awayId),
    reason,
    isFirstSeason: false
  };
}
function getSuperCupVenue(season) {
  const startYear = parseInt(season.slice(0, 4), 10) || 2026;
  if (season === "2026/27" || startYear === 2026) {
    return {
      stadium: "\u0421\u0442\u0430\u0434\u0438\u043E\u043D \xAB\u041D\u0438\u0436\u043D\u0438\u0439 \u041D\u043E\u0432\u0433\u043E\u0440\u043E\u0434\xBB (\u043D\u0435\u0439\u0442\u0440\u0430\u043B\u044C\u043D\u043E\u0435 \u043F\u043E\u043B\u0435, \u0433. \u041D\u0438\u0436\u043D\u0438\u0439 \u041D\u043E\u0432\u0433\u043E\u0440\u043E\u0434)",
      city: "\u041D\u0438\u0436\u043D\u0438\u0439 \u041D\u043E\u0432\u0433\u043E\u0440\u043E\u0434",
      neutralField: true
    };
  }
  const stadiums = [
    { stadium: "\xAB\u0410\u043A \u0411\u0430\u0440\u0441 \u0410\u0440\u0435\u043D\u0430\xBB (\u043D\u0435\u0439\u0442\u0440\u0430\u043B\u044C\u043D\u043E\u0435 \u043F\u043E\u043B\u0435, \u0433. \u041A\u0430\u0437\u0430\u043D\u044C)", city: "\u041A\u0430\u0437\u0430\u043D\u044C" },
    { stadium: "\xAB\u0413\u0430\u0437\u043F\u0440\u043E\u043C \u0410\u0440\u0435\u043D\u0430\xBB (\u043D\u0435\u0439\u0442\u0440\u0430\u043B\u044C\u043D\u043E\u0435 \u043F\u043E\u043B\u0435, \u0433. \u0421\u0430\u043D\u043A\u0442-\u041F\u0435\u0442\u0435\u0440\u0431\u0443\u0440\u0433)", city: "\u0421\u0430\u043D\u043A\u0442-\u041F\u0435\u0442\u0435\u0440\u0431\u0443\u0440\u0433" },
    { stadium: "\xAB\u0412\u043E\u043B\u0433\u043E\u0433\u0440\u0430\u0434 \u0410\u0440\u0435\u043D\u0430\xBB (\u043D\u0435\u0439\u0442\u0440\u0430\u043B\u044C\u043D\u043E\u0435 \u043F\u043E\u043B\u0435, \u0433. \u0412\u043E\u043B\u0433\u043E\u0433\u0440\u0430\u0434)", city: "\u0412\u043E\u043B\u0433\u043E\u0433\u0440\u0430\u0434" },
    { stadium: "\xAB\u0424\u0438\u0448\u0442\xBB (\u043D\u0435\u0439\u0442\u0440\u0430\u043B\u044C\u043D\u043E\u0435 \u043F\u043E\u043B\u0435, \u0433. \u0421\u043E\u0447\u0438)", city: "\u0421\u043E\u0447\u0438" },
    { stadium: "\xAB\u0415\u043A\u0430\u0442\u0435\u0440\u0438\u043D\u0431\u0443\u0440\u0433 \u0410\u0440\u0435\u043D\u0430\xBB (\u043D\u0435\u0439\u0442\u0440\u0430\u043B\u044C\u043D\u043E\u0435 \u043F\u043E\u043B\u0435, \u0433. \u0415\u043A\u0430\u0442\u0435\u0440\u0438\u043D\u0431\u0443\u0440\u0433)", city: "\u0415\u043A\u0430\u0442\u0435\u0440\u0438\u043D\u0431\u0443\u0440\u0433" },
    { stadium: "\xAB\u0421\u043E\u043B\u0438\u0434\u0430\u0440\u043D\u043E\u0441\u0442\u044C \u0421\u0430\u043C\u0430\u0440\u0430 \u0410\u0440\u0435\u043D\u0430\xBB (\u043D\u0435\u0439\u0442\u0440\u0430\u043B\u044C\u043D\u043E\u0435 \u043F\u043E\u043B\u0435, \u0433. \u0421\u0430\u043C\u0430\u0440\u0430)", city: "\u0421\u0430\u043C\u0430\u0440\u0430" },
    { stadium: "\xAB\u0420\u043E\u0441\u0442\u043E\u0432 \u0410\u0440\u0435\u043D\u0430\xBB (\u043D\u0435\u0439\u0442\u0440\u0430\u043B\u044C\u043D\u043E\u0435 \u043F\u043E\u043B\u0435, \u0433. \u0420\u043E\u0441\u0442\u043E\u0432-\u043D\u0430-\u0414\u043E\u043D\u0443)", city: "\u0420\u043E\u0441\u0442\u043E\u0432-\u043D\u0430-\u0414\u043E\u043D\u0443" }
  ];
  const idx = Math.abs((startYear - 2027) % stadiums.length);
  const venue = stadiums[idx] || stadiums[0];
  return { ...venue, neutralField: true };
}
function ensureSuperCupFixture(sName, startDate) {
  const season = sName || __srvCtx.S();
  if (!Array.isArray(__srvCtx.db.fixtures)) __srvCtx.db.fixtures = [];
  const teams = determineSuperCupTeams(season);
  const startYear = parseInt(season.slice(0, 4), 10) || 2026;
  const satBefore = (d) => {
    let x = __srvCtx.addDays(d, -1);
    while ((/* @__PURE__ */ new Date(x + "T12:00:00Z")).getUTCDay() !== 6) x = __srvCtx.addDays(x, -1);
    return x;
  };
  const otherDates = (__srvCtx.db.fixtures || []).filter((f) => f.season === season && f.comp !== "supercup" && f.date).map((f) => f.date).sort();
  const scDate = startDate ? satBefore(startDate) : otherDates.length ? satBefore(otherDates[0]) : season === "2026/27" ? "2026-07-11" : `${startYear}-07-11`;
  const venue = getSuperCupVenue(season);
  const existing = __srvCtx.db.fixtures.find((f) => f.comp === "supercup" && f.season === season);
  if (existing) {
    let changed = false;
    if (!existing.neutralField) { existing.neutralField = true; changed = true; }
    if (!existing.stadium) {
      if (season === "2026/27" || startYear === 2026) {
        existing.stadium = "\u0421\u0442\u0430\u0434\u0438\u043E\u043D \xAB\u041D\u0438\u0436\u043D\u0438\u0439 \u041D\u043E\u0432\u0433\u043E\u0440\u043E\u0434\xBB (\u043D\u0435\u0439\u0442\u0440\u0430\u043B\u044C\u043D\u043E\u0435 \u043F\u043E\u043B\u0435, \u0433. \u041D\u0438\u0436\u043D\u0438\u0439 \u041D\u043E\u0432\u0433\u043E\u0440\u043E\u0434)";
        existing.city = existing.city || "\u041D\u0438\u0436\u043D\u0438\u0439 \u041D\u043E\u0432\u0433\u043E\u0440\u043E\u0434";
      } else {
        existing.stadium = venue.stadium;
        existing.city = existing.city || venue.city;
      }
      changed = true;
    }
    if (existing.status === "scheduled") {
      if (startDate) {
        existing.home = teams.homeId;
        existing.away = teams.awayId;
        existing.label = "\u0421\u0443\u043F\u0435\u0440\u043A\u0443\u0431\u043E\u043A \u0420\u043E\u0441\u0441\u0438\u0438 \xB7 \u0424\u0438\u043D\u0430\u043B";
        existing.note = teams.reason;
        if (existing.date !== scDate) {
          existing.date = scDate;
          existing.gameDate = scDate;
        }
        changed = true;
      } else {
        if (!existing.home) { existing.home = teams.homeId; changed = true; }
        if (!existing.away) { existing.away = teams.awayId; changed = true; }
        if (!existing.label) { existing.label = "\u0421\u0443\u043F\u0435\u0440\u043A\u0443\u0431\u043E\u043A \u0420\u043E\u0441\u0441\u0438\u0438 \xB7 \u0424\u0438\u043D\u0430\u043B"; changed = true; }
        if (!existing.note && teams.reason) { existing.note = teams.reason; changed = true; }
        if (!existing.date) { existing.date = scDate; changed = true; }
        if (!existing.gameDate) { existing.gameDate = existing.date; changed = true; }
      }
    }
    if (changed) __srvCtx.save("fixtures");
    return existing;
  }
  if (!startDate && (__srvCtx.db.settings.scheduleCleared || __srvCtx.db.settings.manualDraw)) {
    return null;
  }
  const newFx = {
    id: __srvCtx.uid(),
    comp: "supercup",
    season,
    round: 1,
    cupPath: "supercup",
    label: "\u0421\u0443\u043F\u0435\u0440\u043A\u0443\u0431\u043E\u043A \u0420\u043E\u0441\u0441\u0438\u0438 \xB7 \u0424\u0438\u043D\u0430\u043B",
    note: teams.reason,
    home: teams.homeId,
    away: teams.awayId,
    date: scDate,
    time: "17:30",
    gameDate: scDate,
    gameTime: "17:30",
    stadium: venue.stadium,
    city: venue.city,
    status: "scheduled",
    hg: null,
    ag: null,
    neutralField: true
  };
  __srvCtx.db.fixtures.unshift(newFx);
  __srvCtx.assignReferee(newFx);
  __srvCtx.save(["settings", "fixtures"]);
  return newFx;
}
function calculateCupPrizeSuggestions() {
  const rplTeams = __srvCtx.db.teams.filter((t) => t.comp === "rpl");
  const fnlTeams = __srvCtx.db.teams.filter((t) => t.comp === "fnl");
  const suggestions = [];
  const cupFx = (__srvCtx.db.fixtures || []).filter((f) => f.comp === "cup");
  const didTeamWin = (f, tid) => {
    const isHome = f.home === tid;
    const isAway = f.away === tid;
    if (!isHome && !isAway) return false;
    if (f.tech?.winner === "home") return isHome;
    if (f.tech?.winner === "away") return isAway;
    const hs = Number(f.hg ?? f.homeScore ?? 0);
    const as = Number(f.ag ?? f.awayScore ?? 0);
    if (hs !== as) return isHome ? hs > as : as > hs;
    if (f.pen?.winner) return isHome ? f.pen.winner === "home" : f.pen.winner === "away";
    if (f.penalties || f.pen) {
      const hp = Number(f.pen?.hg ?? f.homePen ?? 0);
      const ap = Number(f.pen?.ag ?? f.awayPen ?? 0);
      return isHome ? hp > ap : ap > hp;
    }
    return false;
  };
  for (const t of rplTeams) {
    let stage = "\u0413\u0440\u0443\u043F\u043F\u043E\u0432\u043E\u0439 \u044D\u0442\u0430\u043F";
    const base = __srvCtx.CUP_PRIZE_SCALE.groupParticipation;
    let groupWins = 0;
    let r16Wins = 0;
    let qfWins = 0;
    let sfWins = 0;
    let isFinalWinner = false;
    let isFinalRunnerUp = false;
    for (const f of cupFx) {
      if (f.status !== "done") continue;
      if (f.home !== t.id && f.away !== t.id) continue;
      const won = didTeamWin(f, t.id);
      const label = String(f.label || "").toLowerCase();
      const stageField = String(f.cupStage || f.stage || "").toLowerCase();
      if (f.cupStage === "superfinal" || f.cupPath === "superfinal" || (label.includes("\u0444\u0438\u043D\u0430\u043B") && !label.includes("1/2") && !label.includes("1/4") && !label.includes("1/8") && !label.includes("\u043F\u0443\u0442\u0438"))) {
        stage = "\u0424\u0438\u043D\u0430\u043B \u041A\u0443\u0431\u043A\u0430 \u0420\u043E\u0441\u0441\u0438\u0438";
        if (won) isFinalWinner = true;
        else isFinalRunnerUp = true;
      } else if (label.includes("1/2") || stageField.includes("semi") || stageField.includes("_sf")) {
        stage = "\u041F\u043E\u043B\u0443\u0444\u0438\u043D\u0430\u043B \u041F\u0443\u0442\u0438 \u0420\u041F\u041B";
        if (won) sfWins++;
      } else if (label.includes("1/4") || stageField.includes("quarter") || stageField.includes("_qf")) {
        stage = "1/4 \u0444\u0438\u043D\u0430\u043B\u0430";
        if (won) qfWins++;
      } else if (label.includes("1/8") || stageField.includes("r16")) {
        stage = "1/8 \u0444\u0438\u043D\u0430\u043B\u0430";
        if (won) r16Wins++;
      } else {
        if (won) groupWins++;
      }
    }
    let totalPrize = base + groupWins * __srvCtx.CUP_PRIZE_SCALE.groupWin;
    if (stage === "1/8 \u0444\u0438\u043D\u0430\u043B\u0430") {
      totalPrize += __srvCtx.CUP_PRIZE_SCALE.r16Participation + r16Wins * __srvCtx.CUP_PRIZE_SCALE.r16Win;
    } else if (stage === "1/4 \u0444\u0438\u043D\u0430\u043B\u0430") {
      totalPrize += __srvCtx.CUP_PRIZE_SCALE.r16Participation + __srvCtx.CUP_PRIZE_SCALE.qfParticipation + qfWins * __srvCtx.CUP_PRIZE_SCALE.qfWin;
    } else if (stage === "\u041F\u043E\u043B\u0443\u0444\u0438\u043D\u0430\u043B \u041F\u0443\u0442\u0438 \u0420\u041F\u041B") {
      totalPrize += __srvCtx.CUP_PRIZE_SCALE.r16Participation + __srvCtx.CUP_PRIZE_SCALE.qfParticipation + __srvCtx.CUP_PRIZE_SCALE.sfParticipation + sfWins * __srvCtx.CUP_PRIZE_SCALE.sfWin;
    } else if (stage === "\u0424\u0438\u043D\u0430\u043B \u041A\u0443\u0431\u043A\u0430 \u0420\u043E\u0441\u0441\u0438\u0438") {
      totalPrize += __srvCtx.CUP_PRIZE_SCALE.r16Participation + __srvCtx.CUP_PRIZE_SCALE.qfParticipation + __srvCtx.CUP_PRIZE_SCALE.sfParticipation + (isFinalWinner ? __srvCtx.CUP_PRIZE_SCALE.finalWinner : __srvCtx.CUP_PRIZE_SCALE.finalRunnerUp);
    }
    suggestions.push({
      teamId: t.id,
      teamName: t.name,
      comp: t.comp,
      logo: __srvCtx.teamLogo(t.id),
      stage,
      groupWins,
      playoffWins: r16Wins + qfWins + sfWins,
      prize: totalPrize,
      formattedPrize: "\u20AC" + totalPrize.toLocaleString("ru-RU"),
      breakdown: `\u0423\u0447\u0430\u0441\u0442\u0438\u0435 \u20AC300K + ${groupWins} \u043F\u043E\u0431\u0435\u0434 \u0432 \u0433\u0440\u0443\u043F\u043F\u0435 (\u20AC${(groupWins * 100).toLocaleString("ru-RU")}K)`
    });
  }
  for (const t of fnlTeams) {
    let stage = "\u041F\u0443\u0442\u044C \u0440\u0435\u0433\u0438\u043E\u043D\u043E\u0432 \xB7 \u041E\u0442\u0431\u043E\u0440";
    let qualWins = 0;
    let playoffWins = 0;
    let bonus = 5e4;
    let isFinalWinner = false;
    let isFinalRunnerUp = false;
    for (const f of cupFx) {
      if (f.status !== "done") continue;
      if (f.home !== t.id && f.away !== t.id) continue;
      const won = didTeamWin(f, t.id);
      const label = String(f.label || "").toLowerCase();
      const stageField = String(f.cupStage || f.stage || "").toLowerCase();
      if (f.cupStage === "superfinal" || f.cupPath === "superfinal") {
        stage = "\u0424\u0438\u043D\u0430\u043B \u041A\u0443\u0431\u043A\u0430 \u0420\u043E\u0441\u0441\u0438\u0438";
        if (won) isFinalWinner = true;
        else isFinalRunnerUp = true;
      } else if (stageField.includes("regions_final") || label.includes("\u0444\u0438\u043D\u0430\u043B \u043F\u0443\u0442\u0438 \u0440\u0435\u0433\u0438\u043E\u043D")) {
        stage = "\u0424\u0438\u043D\u0430\u043B \u041F\u0443\u0442\u0438 \u0440\u0435\u0433\u0438\u043E\u043D\u043E\u0432";
        if (won) playoffWins++;
      } else if (label.includes("1/2") || stageField.includes("semi") || stageField.includes("_sf")) {
        if (stage !== "\u0424\u0438\u043D\u0430\u043B \u041F\u0443\u0442\u0438 \u0440\u0435\u0433\u0438\u043E\u043D\u043E\u0432" && stage !== "\u0424\u0438\u043D\u0430\u043B \u041A\u0443\u0431\u043A\u0430 \u0420\u043E\u0441\u0441\u0438\u0438") {
          stage = "\u041F\u0443\u0442\u044C \u0440\u0435\u0433\u0438\u043E\u043D\u043E\u0432 \xB7 1/2 \u0444\u0438\u043D\u0430\u043B\u0430";
        }
        if (won) playoffWins++;
      } else if (label.includes("1/4") || stageField.includes("quarter") || stageField.includes("_qf")) {
        if (!stage.includes("1/2") && !stage.includes("\u0424\u0438\u043D\u0430\u043B")) {
          stage = "\u041F\u0443\u0442\u044C \u0440\u0435\u0433\u0438\u043E\u043D\u043E\u0432 \xB7 1/4 \u0444\u0438\u043D\u0430\u043B\u0430";
        }
        if (won) playoffWins++;
      } else if (label.includes("1/8") || stageField.includes("r16")) {
        if (stage === "\u041F\u0443\u0442\u044C \u0440\u0435\u0433\u0438\u043E\u043D\u043E\u0432 \xB7 \u041E\u0442\u0431\u043E\u0440") {
          stage = "\u041F\u0443\u0442\u044C \u0440\u0435\u0433\u0438\u043E\u043D\u043E\u0432 \xB7 1/8 \u0444\u0438\u043D\u0430\u043B\u0430";
        }
        if (won) playoffWins++;
      } else {
        if (won) qualWins++;
      }
    }
    if (stage === "\u041F\u0443\u0442\u044C \u0440\u0435\u0433\u0438\u043E\u043D\u043E\u0432 \xB7 1/8 \u0444\u0438\u043D\u0430\u043B\u0430") bonus += 1e5;
    else if (stage === "\u041F\u0443\u0442\u044C \u0440\u0435\u0433\u0438\u043E\u043D\u043E\u0432 \xB7 1/4 \u0444\u0438\u043D\u0430\u043B\u0430") bonus += 2e5;
    else if (stage === "\u041F\u0443\u0442\u044C \u0440\u0435\u0433\u0438\u043E\u043D\u043E\u0432 \xB7 1/2 \u0444\u0438\u043D\u0430\u043B\u0430") bonus += 35e4;
    else if (stage === "\u0424\u0438\u043D\u0430\u043B \u041F\u0443\u0442\u0438 \u0440\u0435\u0433\u0438\u043E\u043D\u043E\u0432") bonus += 55e4;
    else if (stage === "\u0424\u0438\u043D\u0430\u043B \u041A\u0443\u0431\u043A\u0430 \u0420\u043E\u0441\u0441\u0438\u0438") bonus += isFinalWinner ? __srvCtx.CUP_PRIZE_SCALE.finalWinner : __srvCtx.CUP_PRIZE_SCALE.finalRunnerUp;
    const totalPrize = bonus + qualWins * 5e4 + playoffWins * 75e3;
    suggestions.push({
      teamId: t.id,
      teamName: t.name,
      comp: t.comp,
      logo: __srvCtx.teamLogo(t.id),
      stage,
      groupWins: qualWins,
      playoffWins,
      prize: totalPrize,
      formattedPrize: "\u20AC" + totalPrize.toLocaleString("ru-RU"),
      breakdown: `\u041F\u0443\u0442\u044C \u0440\u0435\u0433\u0438\u043E\u043D\u043E\u0432: \u0443\u0447\u0430\u0441\u0442\u0438\u0435 \u20AC50K + ${qualWins} \u043F\u043E\u0431\u0435\u0434 \u0432 \u043E\u0442\u0431\u043E\u0440\u0435 (\u20AC${(qualWins * 50).toLocaleString("ru-RU")}K)`
    });
  }
  return suggestions.sort((a, b) => {
    if (a.comp === "rpl" && b.comp !== "rpl") return -1;
    if (a.comp !== "rpl" && b.comp === "rpl") return 1;
    return b.prize - a.prize;
  });
}
function checkMidnightScheduleTick() {
  if (!__srvCtx.db || __srvCtx.db._wipedEmpty || !Array.isArray(__srvCtx.db.teams) || !__srvCtx.db.teams.length) return;
  if (__srvCtx.channelsCtrl) {
    void __srvCtx.channelsCtrl.runDailyMidnightTick();
    return;
  }
  if (!__srvCtx.db?.settings) return;
  const { dateStr, hour } = __srvCtx.nowMskParts();
  if (hour !== 0) return;
  if (__srvCtx.db.settings.tgDailyScheduleSentDate === dateStr) return;
  __srvCtx.db.settings.tgDailyScheduleSentDate = dateStr;
  __srvCtx.save("settings");
  const digest = __srvCtx.buildTodayMatchesTgMessage(dateStr);
  if (digest.count > 0 && digest.text) {
    __srvCtx.tg(digest.text);
  }
}
function getAvailableSeasons() {
  const set = /* @__PURE__ */ new Set();
  if (__srvCtx.db.settings?.season) set.add(__srvCtx.db.settings.season);
  if (Array.isArray(__srvCtx.db.fixtures)) {
    __srvCtx.db.fixtures.forEach((f) => {
      if (f.season) set.add(f.season);
    });
  }
  const cur = __srvCtx.S();
  const parts = cur.split("/");
  if (parts.length === 2 && !isNaN(+parts[0])) {
    const next = `${+parts[0] + 1}/${(+parts[1] + 1) % 100}`;
    set.add(next);
  }
  return Array.from(set).sort();
}
function getSeasonPlayoffs(targetSeason) {
  const season = targetSeason || __srvCtx.S();
  const rplRows = __srvCtx.table("rpl");
  const fnlRows = __srvCtx.table("fnl");
  const goldRows = __srvCtx.table("2la_gold");
  const mediaRows = __srvCtx.table("media");
  const rpl13 = rplRows[12] || { id: "rubin", name: "\u0420\u0443\u0431\u0438\u043D", pos: 13 };
  const rpl14 = rplRows[13] || { id: "fakel", name: "\u0424\u0430\u043A\u0435\u043B", pos: 14 };
  const fnl3 = fnlRows[2] || { id: "volga-ulyanovsk", name: "\u0412\u043E\u043B\u0433\u0430 \u0423\u043B\u044C\u044F\u043D\u043E\u0432\u0441\u043A", pos: 3 };
  const fnl4 = fnlRows[3] || { id: "yenisey", name: "\u0415\u043D\u0438\u0441\u0435\u0439", pos: 4 };
  const fnl16 = fnlRows[15] || { id: "sokol", name: "\u0421\u043E\u043A\u043E\u043B", pos: 16 };
  const gold3 = goldRows[2] || { id: "mashuk-kmv", name: "\u041C\u0430\u0448\u0443\u043A-\u041A\u041C\u0412", pos: 3 };
  const media5 = mediaRows[4] || { id: "2drots", name: "2Drots", pos: 5 };
  const media6 = mediaRows[5] || { id: "brokeboys", name: "\u0411\u0440\u043E\u0443\u043A\u0438 (Brokeboys)", pos: 6 };
  const media7 = mediaRows[6] || { id: "amkal", name: "\u0410\u043C\u043A\u0430\u043B", pos: 7 };
  const media8 = mediaRows[7] || { id: "lit_energy", name: "Lit Energy", pos: 8 };
  const allPlayoffFx = (__srvCtx.db.fixtures || []).filter((f) => f.season === season && (f.comp === "playoff" || f.comp === "playoff_rpl_fnl"));
  const tieDefs = [
    {
      id: "rpl_fnl_1",
      category: "rpl_fnl",
      categoryTitle: "\u0421\u0442\u044B\u043A\u0438: \u0420\u041F\u041B \u21C4 \u041F\u0435\u0440\u0432\u0430\u044F \u043B\u0438\u0433\u0430 (\u041F\u0430\u0440\u0430 1)",
      title: `${rpl13.name} (13-\u0435 \u0420\u041F\u041B) \u2014 ${fnl4.name} (4-\u0435 \u0424\u041D\u041B)`,
      twoLegged: true,
      teamHigher: { id: rpl13.id, name: rpl13.name, comp: "rpl", place: 13, logo: __srvCtx.teamLogo(rpl13.id) },
      teamLower: { id: fnl4.id, name: fnl4.name, comp: "fnl", place: 4, logo: __srvCtx.teamLogo(fnl4.id) }
    },
    {
      id: "rpl_fnl_2",
      category: "rpl_fnl",
      categoryTitle: "\u0421\u0442\u044B\u043A\u0438: \u0420\u041F\u041B \u21C4 \u041F\u0435\u0440\u0432\u0430\u044F \u043B\u0438\u0433\u0430 (\u041F\u0430\u0440\u0430 2)",
      title: `${rpl14.name} (14-\u0435 \u0420\u041F\u041B) \u2014 ${fnl3.name} (3-\u0435 \u0424\u041D\u041B)`,
      twoLegged: true,
      teamHigher: { id: rpl14.id, name: rpl14.name, comp: "rpl", place: 14, logo: __srvCtx.teamLogo(rpl14.id) },
      teamLower: { id: fnl3.id, name: fnl3.name, comp: "fnl", place: 3, logo: __srvCtx.teamLogo(fnl3.id) }
    },
    {
      id: "fnl_gold_1",
      category: "fnl_gold",
      categoryTitle: "\u0421\u0442\u044B\u043A\u0438: \u041F\u0435\u0440\u0432\u0430\u044F \u043B\u0438\u0433\u0430 \u21C4 2-\u044F \u043B\u0438\u0433\u0430 \xAB\u0410\xBB \xAB\u0417\u043E\u043B\u043E\u0442\u043E\xBB",
      title: `${fnl16.name} (16-\u0435 \u0424\u041D\u041B) \u2014 ${gold3.name} (3-\u0435 \u0417\u043E\u043B\u043E\u0442\u043E)`,
      twoLegged: true,
      teamHigher: { id: fnl16.id, name: fnl16.name, comp: "fnl", place: 16, logo: __srvCtx.teamLogo(fnl16.id) },
      teamLower: { id: gold3.id, name: gold3.name, comp: "2la_gold", place: 3, logo: __srvCtx.teamLogo(gold3.id) }
    },
    {
      id: "media_playin_1",
      category: "media",
      categoryTitle: "\u0421\u0442\u044B\u043A\u0438 \u041C\u0435\u0434\u0438\u0430\u043B\u0438\u0433\u0438 (MFL \u041F\u043B\u0435\u0439-\u0438\u043D, \u041F\u0430\u0440\u0430 1)",
      title: `${media5.name} (5-\u0435 MFL) \u2014 ${media8.name} (8-\u0435 MFL)`,
      twoLegged: false,
      teamHigher: { id: media5.id, name: media5.name, comp: "media", place: 5, logo: __srvCtx.teamLogo(media5.id) },
      teamLower: { id: media8.id, name: media8.name, comp: "media", place: 8, logo: __srvCtx.teamLogo(media8.id) }
    },
    {
      id: "media_playin_2",
      category: "media",
      categoryTitle: "\u0421\u0442\u044B\u043A\u0438 \u041C\u0435\u0434\u0438\u0430\u043B\u0438\u0433\u0438 (MFL \u041F\u043B\u0435\u0439-\u0438\u043D, \u041F\u0430\u0440\u0430 2)",
      title: `${media6.name} (6-\u0435 MFL) \u2014 ${media7.name} (7-\u0435 MFL)`,
      twoLegged: false,
      teamHigher: { id: media6.id, name: media6.name, comp: "media", place: 6, logo: __srvCtx.teamLogo(media6.id) },
      teamLower: { id: media7.id, name: media7.name, comp: "media", place: 7, logo: __srvCtx.teamLogo(media7.id) }
    }
  ];
  const ties = tieDefs.map((def) => {
    const fxList = allPlayoffFx.filter((f) => f.playoffTieId === def.id || (f.home === def.teamHigher.id && f.away === def.teamLower.id || f.home === def.teamLower.id && f.away === def.teamHigher.id)).sort((a, b) => (a.playoffLeg || 1) - (b.playoffLeg || 1) || (a.date + a.time).localeCompare(b.date + b.time));
    const leg1 = fxList[0];
    const leg2 = fxList[1];
    const isDone = def.twoLegged ? !!leg1 && !!leg2 && leg1.status === "done" && leg2.status === "done" : !!leg1 && leg1.status === "done";
    let scoreText = "\u2014";
    let winnerId = null;
    let winnerName = null;
    let winnerNote = "";
    if (def.twoLegged) {
      if (leg1 && leg2 && leg1.status === "done" && leg2.status === "done") {
        const isLeg1LowerHome = leg1.home === def.teamLower.id;
        const lowerLeg1 = isLeg1LowerHome ? leg1.hg ?? 0 : leg1.ag ?? 0;
        const higherLeg1 = isLeg1LowerHome ? leg1.ag ?? 0 : leg1.hg ?? 0;
        const isLeg2HigherHome = leg2.home === def.teamHigher.id;
        const higherLeg2 = isLeg2HigherHome ? leg2.hg ?? 0 : leg2.ag ?? 0;
        const lowerLeg2 = isLeg2HigherHome ? leg2.ag ?? 0 : leg2.hg ?? 0;
        const totalHigher = higherLeg1 + higherLeg2;
        const totalLower = lowerLeg1 + lowerLeg2;
        if (totalHigher > totalLower) {
          winnerId = def.teamHigher.id;
        } else if (totalLower > totalHigher) {
          winnerId = def.teamLower.id;
        } else {
          if (!leg2.pen) leg2.pen = __srvCtx.shootout(leg2);
          const leg2HomeWon = leg2.pen.winner === "home";
          winnerId = isLeg2HigherHome ? leg2HomeWon ? def.teamHigher.id : def.teamLower.id : leg2HomeWon ? def.teamLower.id : def.teamHigher.id;
        }
        winnerName = winnerId ? __srvCtx.tn(winnerId) : "";
        scoreText = `${leg1.hg}:${leg1.ag}, ${leg2.hg}:${leg2.ag} (\u043F\u043E \u0441\u0443\u043C\u043C\u0435 ${totalHigher}:${totalLower}${leg2.pen ? `, \u043F\u0435\u043D. ${leg2.pen.hg}:${leg2.pen.ag}` : ""})`;
        winnerNote = winnerId === def.teamLower.id ? `\u041F\u043E\u0431\u0435\u0434\u0430 ${winnerName} (\u0432\u044B\u0445\u043E\u0434 \u0432 ${def.teamHigher.comp === "rpl" ? "\u0420\u041F\u041B" : "\u041F\u0435\u0440\u0432\u0443\u044E \u043B\u0438\u0433\u0443"})` : `\u041F\u043E\u0431\u0435\u0434\u0430 ${winnerName} (\u0441\u043E\u0445\u0440\u0430\u043D\u0435\u043D\u0438\u0435 \u043F\u0440\u043E\u043F\u0438\u0441\u043A\u0438)`;
      } else if (leg1 && leg1.status === "done") {
        scoreText = `1-\u0439 \u043C\u0430\u0442\u0447: ${leg1.hg}:${leg1.ag} (\u043E\u0442\u0432\u0435\u0442\u043D\u044B\u0439 \u043D\u0435 \u0441\u044B\u0433\u0440\u0430\u043D)`;
      }
    } else {
      if (leg1 && leg1.status === "done") {
        if ((leg1.hg ?? 0) > (leg1.ag ?? 0)) winnerId = leg1.home;
        else if ((leg1.ag ?? 0) > (leg1.hg ?? 0)) winnerId = leg1.away;
        else {
          if (!leg1.pen) leg1.pen = __srvCtx.shootout(leg1);
          winnerId = leg1.pen.winner === "home" ? leg1.home : leg1.away;
        }
        winnerName = winnerId ? __srvCtx.tn(winnerId) : "";
        scoreText = `${leg1.hg}:${leg1.ag}${leg1.pen ? ` (\u043F\u0435\u043D. ${leg1.pen.hg}:${leg1.pen.ag})` : ""}`;
        winnerNote = `\u041F\u043E\u0431\u0435\u0434\u0438\u0442\u0435\u043B\u044C \u0441\u0442\u044B\u043A\u0430: ${winnerName}`;
      }
    }
    return {
      ...def,
      legs: fxList.map(__srvCtx.pubFx),
      isDone,
      scoreText,
      winnerId,
      winnerName,
      winnerNote
    };
  });
  const totalRequired = tieDefs.reduce((acc, t) => acc + (t.twoLegged ? 2 : 1), 0);
  const playedCount = allPlayoffFx.filter((f) => f.status === "done").length;
  const isCreated = allPlayoffFx.length >= totalRequired;
  const allTiesDone = isCreated && ties.every((t) => t.isDone);
  return {
    season,
    ties,
    playoffsCreated: isCreated,
    playoffsTotal: totalRequired,
    playoffsPlayed: playedCount,
    playoffsAllPlayed: allTiesDone,
    canRotate: allTiesDone
  };
}
function generateSeasonPlayoffs(targetSeason) {
  const season = targetSeason || __srvCtx.S();
  const rplRows = __srvCtx.table("rpl");
  const fnlRows = __srvCtx.table("fnl");
  const goldRows = __srvCtx.table("2la_gold");
  const mediaRows = __srvCtx.table("media");
  const rpl13 = rplRows[12] || { id: "rubin", name: "\u0420\u0443\u0431\u0438\u043D" };
  const rpl14 = rplRows[13] || { id: "fakel", name: "\u0424\u0430\u043A\u0435\u043B" };
  const fnl3 = fnlRows[2] || { id: "volga-ulyanovsk", name: "\u0412\u043E\u043B\u0433\u0430 \u0423\u043B\u044C\u044F\u043D\u043E\u0432\u0441\u043A" };
  const fnl4 = fnlRows[3] || { id: "yenisey", name: "\u0415\u043D\u0438\u0441\u0435\u0439" };
  const fnl16 = fnlRows[15] || { id: "sokol", name: "\u0421\u043E\u043A\u043E\u043B" };
  const gold3 = goldRows[2] || { id: "mashuk-kmv", name: "\u041C\u0430\u0448\u0443\u043A-\u041A\u041C\u0412" };
  const media5 = mediaRows[4] || { id: "2drots", name: "2Drots" };
  const media6 = mediaRows[5] || { id: "brokeboys", name: "\u0411\u0440\u043E\u0443\u043A\u0438 (Brokeboys)" };
  const media7 = mediaRows[6] || { id: "amkal", name: "\u0410\u043C\u043A\u0430\u043B" };
  const media8 = mediaRows[7] || { id: "lit_energy", name: "Lit Energy" };
  __srvCtx.db.fixtures = __srvCtx.db.fixtures.filter((f) => !(f.season === season && (f.comp === "playoff" || f.comp === "playoff_rpl_fnl")));
  const sFx = __srvCtx.seasonFx();
  let latestDate = sFx.reduce((max, f) => f.date && f.date > max ? f.date : max, "2027-05-24");
  const leg1Date = __srvCtx.addDays(latestDate, 3);
  const leg2Date = __srvCtx.addDays(latestDate, 7);
  const newFixtures = [
    // 1. RPL 13 vs FNL 4
    {
      id: __srvCtx.uid(),
      season,
      comp: "playoff",
      playoffTieId: "rpl_fnl_1",
      playoffLeg: 1,
      round: 1,
      label: "\u0421\u0442\u044B\u043A: \u0420\u041F\u041B \u2014 1-\u044F \u043B\u0438\u0433\u0430 (1-\u0439 \u043C\u0430\u0442\u0447)",
      date: leg1Date,
      time: "17:00",
      home: fnl4.id,
      away: rpl13.id,
      status: "scheduled",
      hg: null,
      ag: null,
      pos: 0
    },
    {
      id: __srvCtx.uid(),
      season,
      comp: "playoff",
      playoffTieId: "rpl_fnl_1",
      playoffLeg: 2,
      round: 2,
      label: "\u0421\u0442\u044B\u043A: \u0420\u041F\u041B \u2014 1-\u044F \u043B\u0438\u0433\u0430 (\u041E\u0442\u0432\u0435\u0442\u043D\u044B\u0439 \u043C\u0430\u0442\u0447)",
      date: leg2Date,
      time: "19:30",
      home: rpl13.id,
      away: fnl4.id,
      status: "scheduled",
      hg: null,
      ag: null,
      pos: 0
    },
    // 2. RPL 14 vs FNL 3
    {
      id: __srvCtx.uid(),
      season,
      comp: "playoff",
      playoffTieId: "rpl_fnl_2",
      playoffLeg: 1,
      round: 1,
      label: "\u0421\u0442\u044B\u043A: \u0420\u041F\u041B \u2014 1-\u044F \u043B\u0438\u0433\u0430 (1-\u0439 \u043C\u0430\u0442\u0447)",
      date: leg1Date,
      time: "19:15",
      home: fnl3.id,
      away: rpl14.id,
      status: "scheduled",
      hg: null,
      ag: null,
      pos: 0
    },
    {
      id: __srvCtx.uid(),
      season,
      comp: "playoff",
      playoffTieId: "rpl_fnl_2",
      playoffLeg: 2,
      round: 2,
      label: "\u0421\u0442\u044B\u043A: \u0420\u041F\u041B \u2014 1-\u044F \u043B\u0438\u0433\u0430 (\u041E\u0442\u0432\u0435\u0442\u043D\u044B\u0439 \u043C\u0430\u0442\u0447)",
      date: leg2Date,
      time: "17:00",
      home: rpl14.id,
      away: fnl3.id,
      status: "scheduled",
      hg: null,
      ag: null,
      pos: 0
    },
    // 3. FNL 16 vs 2LA Gold 3
    {
      id: __srvCtx.uid(),
      season,
      comp: "playoff",
      playoffTieId: "fnl_gold_1",
      playoffLeg: 1,
      round: 1,
      label: "\u0421\u0442\u044B\u043A: 1-\u044F \u043B\u0438\u0433\u0430 \u2014 2-\u044F \u043B\u0438\u0433\u0430 \u0410 (1-\u0439 \u043C\u0430\u0442\u0447)",
      date: leg1Date,
      time: "14:30",
      home: gold3.id,
      away: fnl16.id,
      status: "scheduled",
      hg: null,
      ag: null,
      pos: 0
    },
    {
      id: __srvCtx.uid(),
      season,
      comp: "playoff",
      playoffTieId: "fnl_gold_1",
      playoffLeg: 2,
      round: 2,
      label: "\u0421\u0442\u044B\u043A: 1-\u044F \u043B\u0438\u0433\u0430 \u2014 2-\u044F \u043B\u0438\u0433\u0430 \u0410 (\u041E\u0442\u0432\u0435\u0442\u043D\u044B\u0439 \u043C\u0430\u0442\u0447)",
      date: leg2Date,
      time: "15:00",
      home: fnl16.id,
      away: gold3.id,
      status: "scheduled",
      hg: null,
      ag: null,
      pos: 0
    },
    // 4. Media play-in 1 (5 vs 8)
    {
      id: __srvCtx.uid(),
      season,
      comp: "playoff",
      playoffTieId: "media_playin_1",
      playoffLeg: 1,
      round: 1,
      label: "\u0421\u0442\u044B\u043A MFL: \u041F\u043B\u0435\u0439-\u0438\u043D (5-\u0435 vs 8-\u0435)",
      date: leg1Date,
      time: "13:00",
      home: media5.id,
      away: media8.id,
      status: "scheduled",
      hg: null,
      ag: null,
      pos: 0
    },
    // 5. Media play-in 2 (6 vs 7)
    {
      id: __srvCtx.uid(),
      season,
      comp: "playoff",
      playoffTieId: "media_playin_2",
      playoffLeg: 1,
      round: 1,
      label: "\u0421\u0442\u044B\u043A MFL: \u041F\u043B\u0435\u0439-\u0438\u043D (6-\u0435 vs 7-\u0435)",
      date: leg1Date,
      time: "15:30",
      home: media6.id,
      away: media7.id,
      status: "scheduled",
      hg: null,
      ag: null,
      pos: 0
    }
  ];
  newFixtures.forEach((f) => {
    __srvCtx.assignReferee(f);
    __srvCtx.assignFixtureWeather(f);
    __srvCtx.db.fixtures.push(f);
  });
  __srvCtx.ensureDualTimes(season, false);
  __srvCtx.invalidateAgg();
  __srvCtx.save("fixtures");
  return { ok: 1, created: newFixtures.length, playoffs: getSeasonPlayoffs(season) };
}
function performSeasonRotation(customNextSeason, customStartDate, force = false) {
  if (customStartDate && !/^\d{4}-07-\d{2}$/.test(customStartDate)) {
    throw new Error("\u041F\u043E \u0438\u0433\u0440\u043E\u0432\u043E\u043C\u0443 \u0432\u0440\u0435\u043C\u0435\u043D\u0438 \u0441\u0435\u0437\u043E\u043D \u043C\u043E\u0436\u043D\u043E \u043D\u0430\u0447\u0438\u043D\u0430\u0442\u044C \u0442\u043E\u043B\u044C\u043A\u043E \u0432 \u0438\u044E\u043B\u0435.");
  }
  const currentSeason = __srvCtx.S();
  const pl = getSeasonPlayoffs(currentSeason);
  if (!force) {
    if (!pl.playoffsCreated) {
      throw new Error("\u0421\u0442\u044B\u043A\u043E\u0432\u044B\u0435 \u043C\u0430\u0442\u0447\u0438 \u0435\u0449\u0435 \u043D\u0435 \u0441\u043E\u0437\u0434\u0430\u043D\u044B! \u0421\u043D\u0430\u0447\u0430\u043B\u0430 \u043D\u0430\u0436\u043C\u0438\u0442\u0435 \xAB\u0421\u043E\u0437\u0434\u0430\u0442\u044C \u043F\u0435\u0440\u0435\u0445\u043E\u0434\u043D\u044B\u0435 \u043C\u0430\u0442\u0447\u0438\xBB.");
    }
    if (!pl.playoffsAllPlayed) {
      throw new Error(`\u041D\u0435 \u0432\u0441\u0435 \u0441\u0442\u044B\u043A\u043E\u0432\u044B\u0435 \u043C\u0430\u0442\u0447\u0438 \u0441\u044B\u0433\u0440\u0430\u043D\u044B (\u0441\u044B\u0433\u0440\u0430\u043D\u043E ${pl.playoffsPlayed} \u0438\u0437 ${pl.playoffsTotal})! \u0421\u044B\u0433\u0440\u0430\u0439\u0442\u0435 \u0432\u0441\u0435 \u043F\u0435\u0440\u0435\u0445\u043E\u0434\u043D\u044B\u0435 \u043C\u0430\u0442\u0447\u0438 \u0432\u043E \u0432\u0441\u0435\u0445 \u043B\u0438\u0433\u0430\u0445 \u043F\u0435\u0440\u0435\u0434 \u043F\u0435\u0440\u0435\u0445\u043E\u0434\u043E\u043C \u043A \u043D\u043E\u0432\u043E\u043C\u0443 \u0441\u0435\u0437\u043E\u043D\u0443.`);
    }
  }
  const [y1, y2] = currentSeason.split("/");
  const defaultNextSeason = `${+y1 + 1}/${(+y2 + 1) % 100}`;
  const nextSeason = customNextSeason || defaultNextSeason;
  const rplRows = __srvCtx.table("rpl");
  const fnlRows = __srvCtx.table("fnl");
  const goldRows = __srvCtx.table("2la_gold");
  const silverRows = __srvCtx.table("2la_silver");
  const b1Rows = __srvCtx.table("2lb_1");
  const b2Rows = __srvCtx.table("2lb_2");
  const b3Rows = __srvCtx.table("2lb_3");
  const b4Rows = __srvCtx.table("2lb_4");
  const report = {
    promotions: [],
    relegations: [],
    playoffs: []
  };
  const rplRelegatedIds = [];
  const fnlPromotedIds = [];
  if (rplRows.length >= 16) {
    const rpl15 = rplRows[14], rpl16 = rplRows[15];
    rplRelegatedIds.push(rpl15.id, rpl16.id);
    report.relegations.push(
      { team: rpl15.name, from: "\u0420\u041F\u041B", to: "\u041F\u0435\u0440\u0432\u0430\u044F \u043B\u0438\u0433\u0430", reason: "15-\u0435 \u043C\u0435\u0441\u0442\u043E \u0432 \u0420\u041F\u041B (\u043F\u0440\u044F\u043C\u043E\u0439 \u0432\u044B\u043B\u0435\u0442)" },
      { team: rpl16.name, from: "\u0420\u041F\u041B", to: "\u041F\u0435\u0440\u0432\u0430\u044F \u043B\u0438\u0433\u0430", reason: "16-\u0435 \u043C\u0435\u0441\u0442\u043E \u0432 \u0420\u041F\u041B (\u043F\u0440\u044F\u043C\u043E\u0439 \u0432\u044B\u043B\u0435\u0442)" }
    );
  }
  if (fnlRows.length >= 2) {
    const fnl1 = fnlRows[0], fnl2 = fnlRows[1];
    fnlPromotedIds.push(fnl1.id, fnl2.id);
    report.promotions.push(
      { team: fnl1.name, from: "\u041F\u0435\u0440\u0432\u0430\u044F \u043B\u0438\u0433\u0430", to: "\u0420\u041F\u041B", reason: "1-\u0435 \u043C\u0435\u0441\u0442\u043E \u0432 \u041F\u0435\u0440\u0432\u043E\u0439 \u043B\u0438\u0433\u0435 (\u043F\u0440\u044F\u043C\u043E\u0439 \u0432\u044B\u0445\u043E\u0434)" },
      { team: fnl2.name, from: "\u041F\u0435\u0440\u0432\u0430\u044F \u043B\u0438\u0433\u0430", to: "\u0420\u041F\u041B", reason: "2-\u0435 \u043C\u0435\u0441\u0442\u043E \u0432 \u041F\u0435\u0440\u0432\u043E\u0439 \u043B\u0438\u0433\u0435 (\u043F\u0440\u044F\u043C\u043E\u0439 \u0432\u044B\u0445\u043E\u0434)" }
    );
  }
  const tieRplFnl1 = pl.ties.find((t) => t.id === "rpl_fnl_1");
  if (tieRplFnl1) {
    if (tieRplFnl1.winnerId === tieRplFnl1.teamLower.id) {
      fnlPromotedIds.push(tieRplFnl1.teamLower.id);
      rplRelegatedIds.push(tieRplFnl1.teamHigher.id);
      report.promotions.push({ team: tieRplFnl1.teamLower.name, from: "\u041F\u0435\u0440\u0432\u0430\u044F \u043B\u0438\u0433\u0430", to: "\u0420\u041F\u041B", reason: `\u041F\u043E\u0431\u0435\u0434\u0430 \u0432 \u0441\u0442\u044B\u043A\u0430\u0445 \u043D\u0430\u0434 ${tieRplFnl1.teamHigher.name} (${tieRplFnl1.scoreText})` });
      report.relegations.push({ team: tieRplFnl1.teamHigher.name, from: "\u0420\u041F\u041B", to: "\u041F\u0435\u0440\u0432\u0430\u044F \u043B\u0438\u0433\u0430", reason: `\u041F\u043E\u0440\u0430\u0436\u0435\u043D\u0438\u0435 \u0432 \u0441\u0442\u044B\u043A\u0430\u0445 \u043E\u0442 ${tieRplFnl1.teamLower.name} (${tieRplFnl1.scoreText})` });
    }
    report.playoffs.push({
      match: tieRplFnl1.title,
      score: tieRplFnl1.scoreText,
      winner: tieRplFnl1.winnerName || tieRplFnl1.teamHigher.name,
      note: tieRplFnl1.winnerNote
    });
  }
  const tieRplFnl2 = pl.ties.find((t) => t.id === "rpl_fnl_2");
  if (tieRplFnl2) {
    if (tieRplFnl2.winnerId === tieRplFnl2.teamLower.id) {
      fnlPromotedIds.push(tieRplFnl2.teamLower.id);
      rplRelegatedIds.push(tieRplFnl2.teamHigher.id);
      report.promotions.push({ team: tieRplFnl2.teamLower.name, from: "\u041F\u0435\u0440\u0432\u0430\u044F \u043B\u0438\u0433\u0430", to: "\u0420\u041F\u041B", reason: `\u041F\u043E\u0431\u0435\u0434\u0430 \u0432 \u0441\u0442\u044B\u043A\u0430\u0445 \u043D\u0430\u0434 ${tieRplFnl2.teamHigher.name} (${tieRplFnl2.scoreText})` });
      report.relegations.push({ team: tieRplFnl2.teamHigher.name, from: "\u0420\u041F\u041B", to: "\u041F\u0435\u0440\u0432\u0430\u044F \u043B\u0438\u0433\u0430", reason: `\u041F\u043E\u0440\u0430\u0436\u0435\u043D\u0438\u0435 \u0432 \u0441\u0442\u044B\u043A\u0430\u0445 \u043E\u0442 ${tieRplFnl2.teamLower.name} (${tieRplFnl2.scoreText})` });
    }
    report.playoffs.push({
      match: tieRplFnl2.title,
      score: tieRplFnl2.scoreText,
      winner: tieRplFnl2.winnerName || tieRplFnl2.teamHigher.name,
      note: tieRplFnl2.winnerNote
    });
  }
  const fnlRelegatedIds = [];
  const goldPromotedIds = [];
  if (fnlRows.length >= 18) {
    const fnl17 = fnlRows[16], fnl18 = fnlRows[17];
    fnlRelegatedIds.push(fnl17.id, fnl18.id);
    report.relegations.push(
      { team: fnl17.name, from: "\u041F\u0435\u0440\u0432\u0430\u044F \u043B\u0438\u0433\u0430", to: "2-\u044F \u043B\u0438\u0433\u0430 \xAB\u0410\xBB \u0417\u043E\u043B\u043E\u0442\u043E", reason: "17-\u0435 \u043C\u0435\u0441\u0442\u043E (\u0432\u044B\u043B\u0435\u0442)" },
      { team: fnl18.name, from: "\u041F\u0435\u0440\u0432\u0430\u044F \u043B\u0438\u0433\u0430", to: "2-\u044F \u043B\u0438\u0433\u0430 \xAB\u0410\xBB \u0417\u043E\u043B\u043E\u0442\u043E", reason: "18-\u0435 \u043C\u0435\u0441\u0442\u043E (\u0432\u044B\u043B\u0435\u0442)" }
    );
  }
  if (goldRows.length >= 2) {
    const g1 = goldRows[0], g2 = goldRows[1];
    goldPromotedIds.push(g1.id, g2.id);
    report.promotions.push(
      { team: g1.name, from: "2-\u044F \u043B\u0438\u0433\u0430 \xAB\u0410\xBB \u0417\u043E\u043B\u043E\u0442\u043E", to: "\u041F\u0435\u0440\u0432\u0430\u044F \u043B\u0438\u0433\u0430", reason: "1-\u0435 \u043C\u0435\u0441\u0442\u043E (\u043F\u0440\u044F\u043C\u043E\u0439 \u0432\u044B\u0445\u043E\u0434)" },
      { team: g2.name, from: "2-\u044F \u043B\u0438\u0433\u0430 \xAB\u0410\xBB \u0417\u043E\u043B\u043E\u0442\u043E", to: "\u041F\u0435\u0440\u0432\u0430\u044F \u043B\u0438\u0433\u0430", reason: "2-\u0435 \u043C\u0435\u0441\u0442\u043E (\u043F\u0440\u044F\u043C\u043E\u0439 \u0432\u044B\u0445\u043E\u0434)" }
    );
  }
  const tieFnlGold = pl.ties.find((t) => t.id === "fnl_gold_1");
  if (tieFnlGold) {
    if (tieFnlGold.winnerId === tieFnlGold.teamLower.id) {
      goldPromotedIds.push(tieFnlGold.teamLower.id);
      fnlRelegatedIds.push(tieFnlGold.teamHigher.id);
      report.promotions.push({ team: tieFnlGold.teamLower.name, from: "2-\u044F \u043B\u0438\u0433\u0430 \xAB\u0410\xBB \u0417\u043E\u043B\u043E\u0442\u043E", to: "\u041F\u0435\u0440\u0432\u0430\u044F \u043B\u0438\u0433\u0430", reason: `\u041F\u043E\u0431\u0435\u0434\u0430 \u0432 \u0441\u0442\u044B\u043A\u0430\u0445 \u043D\u0430\u0434 ${tieFnlGold.teamHigher.name} (${tieFnlGold.scoreText})` });
      report.relegations.push({ team: tieFnlGold.teamHigher.name, from: "\u041F\u0435\u0440\u0432\u0430\u044F \u043B\u0438\u0433\u0430", to: "2-\u044F \u043B\u0438\u0433\u0430 \xAB\u0410\xBB \u0417\u043E\u043B\u043E\u0442\u043E", reason: `\u041F\u043E\u0440\u0430\u0436\u0435\u043D\u0438\u0435 \u0432 \u0441\u0442\u044B\u043A\u0430\u0445 \u043E\u0442 ${tieFnlGold.teamLower.name} (${tieFnlGold.scoreText})` });
    }
    report.playoffs.push({
      match: tieFnlGold.title,
      score: tieFnlGold.scoreText,
      winner: tieFnlGold.winnerName || tieFnlGold.teamHigher.name,
      note: tieFnlGold.winnerNote
    });
  }
  const mediaTies = pl.ties.filter((t) => t.id.startsWith("media"));
  for (const mt of mediaTies) {
    report.playoffs.push({
      match: mt.title,
      score: mt.scoreText,
      winner: mt.winnerName || "\u041D\u0435 \u043E\u043F\u0440\u0435\u0434\u0435\u043B\u0451\u043D",
      note: mt.winnerNote
    });
  }
  const goldToSilverIds = [];
  const silverToGoldIds = [];
  if (goldRows.length >= 10) {
    const gDown = goldRows.slice(6, 10);
    gDown.forEach((t) => {
      goldToSilverIds.push(t.id);
      report.relegations.push({ team: t.name, from: "\u0413\u0440\u0443\u043F\u043F\u0430 \xAB\u0417\u043E\u043B\u043E\u0442\u043E\xBB", to: "\u0413\u0440\u0443\u043F\u043F\u0430 \xAB\u0421\u0435\u0440\u0435\u0431\u0440\u043E\xBB", reason: "7\u201310 \u043C\u0435\u0441\u0442\u0430 (\u0440\u043E\u0442\u0430\u0446\u0438\u044F)" });
    });
  }
  if (silverRows.length >= 4) {
    const sUp = silverRows.slice(0, 4);
    sUp.forEach((t) => {
      silverToGoldIds.push(t.id);
      report.promotions.push({ team: t.name, from: "\u0413\u0440\u0443\u043F\u043F\u0430 \xAB\u0421\u0435\u0440\u0435\u0431\u0440\u043E\xBB", to: "\u0413\u0440\u0443\u043F\u043F\u0430 \xAB\u0417\u043E\u043B\u043E\u0442\u043E\xBB", reason: "1\u20134 \u043C\u0435\u0441\u0442\u0430 (\u0440\u043E\u0442\u0430\u0446\u0438\u044F)" });
    });
  }
  const silverDownIds = [];
  const bUpIds = [];
  if (silverRows.length >= 7) {
    const sOut = silverRows.slice(Math.max(0, silverRows.length - 4));
    sOut.forEach((t) => {
      silverDownIds.push(t.id);
      report.relegations.push({ team: t.name, from: "\u0413\u0440\u0443\u043F\u043F\u0430 \xAB\u0421\u0435\u0440\u0435\u0431\u0440\u043E\xBB", to: "\u0412\u0442\u043E\u0440\u0430\u044F \u043B\u0438\u0433\u0430 \xAB\u0411\xBB", reason: "\u0412\u044B\u043B\u0435\u0442 \u0438\u0437 \u0434\u0438\u0432\u0438\u0437\u0438\u043E\u043D\u0430 \xAB\u0410\xBB" });
    });
  }
  [b1Rows[0], b2Rows[0], b3Rows[0], b4Rows[0]].filter(Boolean).forEach((bTeam, idx) => {
    bUpIds.push(bTeam.id);
    report.promotions.push({ team: bTeam.name, from: `2-\u044F \u043B\u0438\u0433\u0430 \u0411 (\u0413\u0440\u0443\u043F\u043F\u0430 ${idx + 1})`, to: "\u0413\u0440\u0443\u043F\u043F\u0430 \xAB\u0421\u0435\u0440\u0435\u0431\u0440\u043E\xBB", reason: "\u041F\u043E\u0431\u0435\u0434\u0438\u0442\u0435\u043B\u044C \u0433\u0440\u0443\u043F\u043F\u044B" });
  });
  for (const t of __srvCtx.db.teams) {
    if (rplRelegatedIds.includes(t.id)) t.comp = "fnl";
    else if (fnlPromotedIds.includes(t.id)) t.comp = "rpl";
    else if (fnlRelegatedIds.includes(t.id)) t.comp = "2la_gold";
    else if (goldPromotedIds.includes(t.id)) t.comp = "fnl";
    else if (goldToSilverIds.includes(t.id)) t.comp = "2la_silver";
    else if (silverToGoldIds.includes(t.id)) t.comp = "2la_gold";
    else if (silverDownIds.includes(t.id)) t.comp = "2lb_1";
    else if (bUpIds.includes(t.id)) t.comp = "2la_silver";
  }
  const nextStartYear = parseInt(nextSeason.slice(0, 4), 10) || +y1 + 1;
  const startDate = customStartDate || `${nextStartYear}-07-20`;
  __srvCtx.genSeason(startDate, nextSeason, { realStart: customStartDate && /^\d{4}-\d{2}-\d{2}$/.test(customStartDate) ? customStartDate : void 0 });
  try {
    report.predictionAwards = __srvCtx.awardSeasonPredictionPrizes(__srvCtx.getAdsCtx(), currentSeason);
  } catch (e) {
    console.error("awardSeasonPredictionPrizes:", e?.message);
  }
  __srvCtx.ensureDualTimes(nextSeason, true);
  __srvCtx.db.settings.season = nextSeason;
  __srvCtx.db.settings.squadSubmissions = {};
  __srvCtx.db.settings.transferWindow = {
    isOpen: true,
    closedAtRound: null,
    closedAtSeason: nextSeason,
    graceRounds: 2,
    windowSeq: 1,
    windowId: `${nextSeason}_w1`
  };
  const sbReset = ensureSeasonBreakSettings();
  sbReset.active = false;
  sbReset.type = null;
  sbReset.season = nextSeason;
  sbReset.endedAt = Date.now();
  sbReset.dismissedKeys = [];
  __srvCtx.invalidateAgg();
  __srvCtx.save("settings");
  const scInfo = determineSuperCupTeams(nextSeason);
  report.supercup = {
    home: scInfo.homeName,
    away: scInfo.awayName,
    match: `${scInfo.homeName} \u2014 ${scInfo.awayName}`,
    reason: scInfo.reason
  };
  return { ok: 1, currentSeason, nextSeason, startDate, report };
}
function getSeasonRotationPreview() {
  const currentSeason = __srvCtx.S();
  const [y1, y2] = currentSeason.split("/");
  const nextSeason = `${+y1 + 1}/${(+y2 + 1) % 100}`;
  const nextStartYear = parseInt(nextSeason.slice(0, 4), 10) || +y1 + 1;
  const defaultStartDate = `${nextStartYear}-07-20`;
  const rplRows = __srvCtx.table("rpl");
  const fnlRows = __srvCtx.table("fnl");
  const rpl15 = rplRows[14] || { name: "\u0426\u0421\u041A\u0410", pts: 0 };
  const rpl16 = rplRows[15] || { name: "\u0410\u043A\u0440\u043E\u043D", pts: 0 };
  const fnl1 = fnlRows[0] || { name: "\u0410\u0440\u0441\u0435\u043D\u0430\u043B \u0422\u0443\u043B\u0430", pts: 0 };
  const fnl2 = fnlRows[1] || { name: "\u0412\u0435\u043B\u0435\u0441", pts: 0 };
  const pl = getSeasonPlayoffs(currentSeason);
  const scInfo = determineSuperCupTeams(nextSeason);
  return {
    currentSeason,
    nextSeason,
    defaultStartDate,
    relegations: [
      { name: rpl15.name, place: 15, pts: rpl15.pts || 0 },
      { name: rpl16.name, place: 16, pts: rpl16.pts || 0 }
    ],
    promotions: [
      { name: fnl1.name, place: 1, pts: fnl1.pts || 0 },
      { name: fnl2.name, place: 2, pts: fnl2.pts || 0 }
    ],
    playoffs: pl.ties,
    playoffsCreated: pl.playoffsCreated,
    playoffsTotal: pl.playoffsTotal,
    playoffsPlayed: pl.playoffsPlayed,
    playoffsAllPlayed: pl.playoffsAllPlayed,
    canRotate: pl.canRotate,
    supercup: scInfo
  };
}
function getDrawRealViewersCount() {
  __srvCtx.pruneInactivePresence();
  let count = 0;
  for (const c of __srvCtx.activeClientsMap.values()) {
    if (c.watchingDraw) count++;
  }
  return Math.max(1, count);
}
function matchDrawSpeaker(rawName: any, idx = 0) {
  const s = String(rawName || "").toLowerCase();
  if (s.includes("тих") || s.includes("андрей")) return __srvCtx.DRAW_STUDIO_SPEAKERS[1];
  if (s.includes("герм") || s.includes("el") || s.includes("class") || s.includes("амкал")) return __srvCtx.DRAW_STUDIO_SPEAKERS[2];
  if (s.includes("нагуч") || s.includes("роман") || s.includes("вед")) return __srvCtx.DRAW_STUDIO_SPEAKERS[0];
  return __srvCtx.DRAW_STUDIO_SPEAKERS[idx % __srvCtx.DRAW_STUDIO_SPEAKERS.length];
}
function buildDrawTournamentBrief(tournament = "cup_rpl") {
  const rplTeams = __srvCtx.db.teams.filter((t) => t.comp === "rpl");
  const mediaTeams = __srvCtx.db.teams.filter((t) => t.comp === "media" || t.comp === "media_div2");
  const secondTeams = __srvCtx.db.teams.filter((t) => t.comp.startsWith("2la") || t.comp.startsWith("2lb"));
  if (tournament === "cup_rpl") {
    const pots = __srvCtx.buildOfficialRplPots(rplTeams);
    const rplTbl = typeof __srvCtx.table === "function" ? __srvCtx.table("rpl") : [];
    const posMap = new Map(rplTbl.map((r, i) => [r.id, i + 1]));
    const fmtPot = (num: number, list: any[]) => `Корзина ${num}: ` + list.map((t) => {
      const dos = __srvCtx.getClubDossier(t.id) || __srvCtx.getClubDossier(t.name);
      const coach = typeof __srvCtx.getCoachForTeam === "function" ? __srvCtx.getCoachForTeam(t.id)?.name : dos?.coach;
      const pos = posMap.get(t.id);
      const stars = dos?.stars?.slice(0, 2).join(", ");
      return `${t.name}${t.city ? ` (${t.city})` : ""}${pos ? ` [${pos}-е место РПЛ]` : ""}${coach ? `, тренер ${coach}` : ""}${stars ? `, лидеры: ${stars}` : ""}`;
    }).join("; ");
    return {
      title: "FONBET Кубок России — Путь РПЛ (групповой этап)",
      format: "16 клубов РПЛ разделены на 4 корзины, формируют 4 группы (A, B, C, D) по 4 команды. 6 туров дома и в гостях. 1-2 места выходят в 1/8 финала Пути РПЛ (случайная жеребьёвка между первыми и вторыми местами разных групп — любая с любой), проигравшие в плей-офф РПЛ переходят в Путь регионов; 3-е место падает в 1/8 Пути регионов, 4-е вылетает.",
      participantsText: [fmtPot(1, pots.pot1), fmtPot(2, pots.pot2), fmtPot(3, pots.pot3), fmtPot(4, pots.pot4)].join("\n")
    };
  }
  if (tournament === "cup_regions") {
    const mediaList = mediaTeams.slice(0, 10).map((t) => `${t.name}${t.city ? ` (${t.city})` : ""}`).join(", ");
    const secList = secondTeams.slice(0, 14).map((t) => `${t.name}${t.city ? ` (${t.city})` : ""}`).join(", ");
    return {
      title: "FONBET Кубок России — Путь Регионов (1-й отборочный раунд)",
      format: "Матчи на выбывание из одной игры (с серией пенальти при ничьей). Медиаклубы принимают профессиональные команды Второй лиги.",
      participantsText: `Медиаклубы: ${mediaList}.\nКлубы Второй лиги: ${secList}.`
    };
  }
  const mediaAll = mediaTeams.slice(0, 14).map((t) => `${t.name}${t.city ? ` (${t.city})` : ""}`).join(", ");
  return {
    title: "Winline Кубок Медиалиги (MFL)",
    format: "12 главных медиакоманд страны делятся на 3 группы (A, B, C) по 4 команды на лучших аренах Москвы, затем плей-офф на вылет.",
    participantsText: `Участники MFL: ${mediaAll}.`
  };
}
function buildFallbackDrawScript(_phase = "preshow", _tournament = "cup_rpl", _resultsSummary = "") {
  return [];
}
function normalizeDrawPhrases(rawList: any[], targetCount: number, phase: string, _tournament: string, _resultsSummary = "") {
  const cleaned: any[] = [];
  if (Array.isArray(rawList)) {
    for (let i = 0; i < rawList.length; i++) {
      const item = rawList[i];
      if (!item || typeof item !== "object") continue;
      const text = String(item.text || item.speech || item.line || "").trim();
      if (!text) continue;
      const sp = matchDrawSpeaker(item.speaker || item.name, cleaned.length);
      const topic = String(item.topic || item.theme || (phase === "postdraw" ? "Итоги жеребьёвки" : "Обсуждение в студии")).trim().slice(0, 90);
      cleaned.push({
        speaker: sp.speaker,
        role: sp.role,
        avatar: sp.avatar,
        topic,
        text: text.replace(/^[«"]|[»"]$/g, "")
      });
    }
  }
  if (cleaned.length >= targetCount) {
    return cleaned.slice(0, targetCount);
  }
  return cleaned;
}
async function generateDrawAiScript(opts: {
  phase?: string;
  tournament?: string;
  resultsSummary?: string;
  potsSummary?: string;
  force?: boolean;
  allowAi?: boolean;
} = {}) {
  const phase = opts.phase === "postdraw" ? "postdraw" : "preshow";
  const tournament = ["cup_rpl", "cup_regions", "media_cup"].includes(opts.tournament || "") ? opts.tournament! : "cup_rpl";
  const targetCount = phase === "postdraw" ? 15 : 35;
  const resultsSummary = String(opts.resultsSummary || "").trim();
  const potsSummary = String(opts.potsSummary || "").trim();

  if (!__srvCtx.db.liveDraw) __srvCtx.db.liveDraw = { active: false };
  if (phase === "preshow" && !opts.force && Array.isArray(__srvCtx.db.liveDraw.preshowScripts?.[tournament]) && __srvCtx.db.liveDraw.preshowScripts[tournament].length === targetCount) {
    return {
      phrases: __srvCtx.db.liveDraw.preshowScripts[tournament],
      aiGenerated: !!__srvCtx.db.liveDraw.preshowMeta?.[tournament]?.aiGenerated,
      cached: true,
      phase,
      tournament,
      count: targetCount
    };
  }
  if (phase === "postdraw" && !opts.force && Array.isArray(__srvCtx.db.liveDraw.postdrawScripts?.[tournament]) && __srvCtx.db.liveDraw.postdrawScripts[tournament].length === targetCount && (!resultsSummary || __srvCtx.db.liveDraw.postdrawMeta?.[tournament]?.resultsSummary === resultsSummary)) {
    return {
      phrases: __srvCtx.db.liveDraw.postdrawScripts[tournament],
      aiGenerated: !!__srvCtx.db.liveDraw.postdrawMeta?.[tournament]?.aiGenerated,
      cached: true,
      phase,
      tournament,
      count: targetCount
    };
  }

  const brief = buildDrawTournamentBrief(tournament);
  let phrases: any[] | null = null;
  let aiGenerated = false;
  let aiError: string | null = null;

  if (opts.allowAi && __srvCtx.provList().length > 0) {
    try {
      const sys = `Ты — сценарист и голос прямого телеэфира студии ТВ в Останкино на церемонии жеребьёвки российского футбола.
В студии работают три ярких ведущих с живым диалогом:
1. "Роман Нагучев" — главный ведущий эфира ТВ (ведёт программу, задаёт темп, называет регламент, подводит к шарам).
2. "Андрей Тихонов" — легенда Спартака и сборной (тактика, тренеры, кубковый характер, оценка групп).
3. "Герман El Classico" — президент ФК Амкал (аудитория, хайп, медийные интриги, зрительский чат, андердоги).

Верни СТРОГО валидный JSON-объект формата:
{"phrases":[{"speaker":"Роман Нагучев","topic":"Короткий заголовок темы (3-6 слов)","text":"Живая реплика 1-3 предложения на русском языке"}]}
Никаких пояснений вне JSON.`;

      const user = phase === "preshow"
        ? `Напиши ОДНИМ ответом полный сценарий пре-шоу перед жеребьёвкой турнира "${brief.title}" из РОВНО ${targetCount} реплик (длина массива phrases строго ${targetCount}).
Реплики будут автоматически звучать в прямом эфире с перерывом 7 секунд одна за другой!

Данные о турнире и участниках:
Формат: ${brief.format}
${potsSummary ? `Актуальный посев/корзины:\n${potsSummary}\n` : ""}${brief.participantsText}

Структура 35 реплик:
- Реплики 1–4: открытие прямого эфира из Останкино, приветствие болельщиков, атмосфера, объяснение формата и цены каждого раунда.
- Реплики 5–22: подробное обсуждение участников, корзин посева, тренеров, звёздных игроков, особенностей городов и стадионов (включая андердогов и дерзких претендентов).
- Реплики 23–31: горячий спор экспертов о потенциальной «группе смерти», главных дерби, шансах на сенсации и реакции зрительского чата.
- Реплики 32–35: финальный разогрев перед чашей с шарами и команда ведущего запускать лототрон.

Чередуй всех трёх спикеров естественно, чтобы они реагировали на слова друг друга. Каждая реплика — 1-3 сочных, естественных для ТВ-эфира предложения (без канцелярита и повторов).`
        : `Жеребьёвка турнира "${brief.title}" только что ЗАВЕРШИЛАСЬ!
Напиши ОДНИМ ответом живое послежеребьёвочное обсуждение итогов в студии из РОВНО ${targetCount} реплик (длина массива phrases строго ${targetCount}).
Реплики будут автоматически звучать в эфире каждые 7 секунд.

Турнир: ${brief.title} (${brief.format})
ИТОГИ ЖЕРЕБЬЁВКИ (реальные выпавшие группы/пары — обязательно ссылайся именно на них!):
${resultsSummary || brief.participantsText}

Структура 15 реплик:
- Реплики 1–3: первые яркие эмоции от увиденных итогов жеребьёвки.
- Реплики 4–9: конкретный разбор каждой выпавшей группы или самых громких пар, кто кому достался, где сложилась «группа смерти», где главные дерби и выезды.
- Реплики 10–13: кому из фаворитов повезло, кому будет тяжелее всего, где возможна главная сенсация и кто выйдет в плей-офф.
- Реплики 14–15: финальные прогнозы от Андрея Тихонова и Германа, и красивое закрытие студийного эфира от Романа Нагучева.`;

      const resp = await __srvCtx.aiCtx.run({ ai: true, calls: 0, cap: 5 }, () =>
        __srvCtx.llmJSON(sys, user, {
          json: true,
          task: phase === "postdraw" ? "draw_postdraw_15" : "draw_preshow_35",
          temp: 0.9,
          max: 16e3
        })
      );
      const rawArr = Array.isArray(resp?.phrases) ? resp.phrases : Array.isArray(resp) ? resp : [];
      if (rawArr.length > 0) {
        phrases = normalizeDrawPhrases(rawArr, targetCount, phase, tournament, resultsSummary);
        aiGenerated = true;
      }
    } catch (err: any) {
      aiError = err?.message || String(err);
      console.warn(`[Draw AI Script ${phase}/${tournament} fallback]:`, aiError);
    }
  }

  if (!phrases || !phrases.length) {
    return {
      phrases: [],
      aiGenerated: false,
      aiUnavailable: true,
      cached: false,
      phase,
      tournament,
      count: 0,
      error: aiError || (__srvCtx.provList().length === 0
        ? "ИИ сейчас недоступен: не настроены ключи нейросети, сценарий жеребьёвки не сгенерирован."
        : "ИИ сейчас недоступен — не удалось сгенерировать сценарий жеребьёвки.")
    };
  }

  if (phase === "preshow") {
    __srvCtx.db.liveDraw.preshowScripts = { ...(__srvCtx.db.liveDraw.preshowScripts || {}), [tournament]: phrases };
    __srvCtx.db.liveDraw.preshowMeta = { ...(__srvCtx.db.liveDraw.preshowMeta || {}), [tournament]: { aiGenerated, generatedAt: Date.now() } };
  } else {
    __srvCtx.db.liveDraw.postdrawScripts = { ...(__srvCtx.db.liveDraw.postdrawScripts || {}), [tournament]: phrases };
    __srvCtx.db.liveDraw.postdrawMeta = { ...(__srvCtx.db.liveDraw.postdrawMeta || {}), [tournament]: { aiGenerated, resultsSummary, generatedAt: Date.now() } };
  }
  __srvCtx.save("liveDraw");

  return {
    phrases,
    aiGenerated,
    cached: false,
    phase,
    tournament,
    count: phrases.length,
    aiError
  };
}
__srvCtx.app.post("/api/draw/ai-script", async (req, res) => {
  const { phase = "preshow", tournament = "cup_rpl", force = false, resultsSummary = "", potsSummary = "" } = req.body || {};
  const result = await generateDrawAiScript({ phase, tournament, force: !!force, resultsSummary, potsSummary, allowAi: req.me?.role === "admin" });
  if ((result as any)?.aiUnavailable) {
    return res.status(503).json({ ok: 0, ...result });
  }
  res.json({ ok: 1, ...result });
});
__srvCtx.app.get("/api/draw/data", (req, res) => {
  if (!__srvCtx.db.cupState2026) __srvCtx.advanceCup();
  const rplTeams = __srvCtx.db.teams.filter((t) => t.comp === "rpl");
  const mediaTeams = __srvCtx.db.teams.filter((t) => t.comp === "media" || t.comp === "media_div2");
  const secondLeagueTeams = __srvCtx.db.teams.filter((t) => t.comp.startsWith("2la") || t.comp.startsWith("2lb"));
  const fnlTeams = __srvCtx.db.teams.filter((t) => t.comp === "fnl");
  const rplPots = __srvCtx.buildOfficialRplPots(rplTeams);
  const presence = __srvCtx.getPresenceSummary();
  if (__srvCtx.db.liveDraw) {
    __srvCtx.db.liveDraw.viewers = presence.drawViewers;
  }
  res.json({
    rplPots: {
      pot1: rplPots.pot1.map(__srvCtx.pubTeam),
      pot2: rplPots.pot2.map(__srvCtx.pubTeam),
      pot3: rplPots.pot3.map(__srvCtx.pubTeam),
      pot4: rplPots.pot4.map(__srvCtx.pubTeam)
    },
    rplTeams: rplTeams.map(__srvCtx.pubTeam),
    mediaTeams: mediaTeams.map(__srvCtx.pubTeam),
    secondLeagueTeams: secondLeagueTeams.map(__srvCtx.pubTeam),
    fnlTeams: fnlTeams.map(__srvCtx.pubTeam),
    currentCupState: __srvCtx.db.cupState2026,
    cupRplGroupsCount: Object.keys(__srvCtx.db.cupState2026?.rplGroups || {}).length,
    hasRplGroups: Object.keys(__srvCtx.db.cupState2026?.rplGroups || {}).length > 0,
    regionsQual1FixturesCount: __srvCtx.db.fixtures.filter((f) => f.comp === "cup" && f.cupPath === "regions_qual" && f.qualRound === 1).length,
    hasRegionsPairs: __srvCtx.db.fixtures.some((f) => f.comp === "cup" && f.cupPath === "regions_qual" && f.qualRound === 1),
    mediaCupFixturesCount: __srvCtx.db.fixtures.filter((f) => f.comp === "media_cup").length,
    hasMediaCup: (__srvCtx.db.tournaments || []).some((t) => t.compId === "media_cup") || __srvCtx.db.fixtures.some((f) => f.comp === "media_cup"),
    tournaments: __srvCtx.db.tournaments || [],
    liveDraw: __srvCtx.db.liveDraw || { active: false },
    viewers: presence.drawViewers,
    peakViewers: presence.peakViewers,
    totalOnline: presence.totalOnline,
    warmupDialogues: __srvCtx.WARMUP_DIALOGUES,
    preshowScripts: __srvCtx.db.liveDraw?.preshowScripts || {},
    postdrawScripts: __srvCtx.db.liveDraw?.postdrawScripts || {},
    aiEnabled: __srvCtx.provList().length > 0,
    rplDossiers: __srvCtx.RPL_CLUB_DOSSIERS,
    isAdmin: req.me?.role === "admin"
  });
});
__srvCtx.app.post("/api/admin/draw/start", __srvCtx.admin, (req, res) => {
  const tournament = req.body?.tournament || "cup_rpl";
  const viewers = getDrawRealViewersCount();
  __srvCtx.db.liveDraw = {
    active: true,
    startedAt: (/* @__PURE__ */ new Date()).toISOString(),
    tournament,
    stage: "warmup",
    step: 0,
    warmupStep: 0,
    history: [],
    preshowScripts: {},
    postdrawScripts: {},
    preshowMeta: {},
    postdrawMeta: {},
    viewers
  };
  __srvCtx.save(["cupState2026", "fixtures", "tournaments", "liveDraw"]);
  const appUrl = (process.env.APP_URL || __srvCtx.db.settings?.siteUrl || "http://localhost:3000").replace(/\/+$/, "");
  const tTitle = tournament === "media_cup" ? "Winline \u041A\u0443\u0431\u043A\u0430 \u041C\u0435\u0434\u0438\u0430\u043B\u0438\u0433\u0438 (MFL)" : tournament === "cup_regions" ? "FONBET \u041A\u0443\u0431\u043A\u0430 \u0420\u043E\u0441\u0441\u0438\u0438 (\u041F\u0443\u0442\u044C \u0420\u0435\u0433\u0438\u043E\u043D\u043E\u0432 \xB7 \u041C\u0435\u0434\u0438\u0430\u043B\u0438\u0433\u0430 vs 2-\u044F \u043B\u0438\u0433\u0430)" : "FONBET \u041A\u0443\u0431\u043A\u0430 \u0420\u043E\u0441\u0441\u0438\u0438 (\u041F\u0443\u0442\u044C \u0420\u041F\u041B)";
  try {
    const drawComp = tournament === "media_cup" ? "media_cup" : "cup";
    __srvCtx.tgComp(drawComp, `\u{1F534} <b>\u041F\u0420\u042F\u041C\u041E\u0419 \u042D\u0424\u0418\u0420: \u0416\u0415\u0420\u0415\u0411\u042C\u0401\u0412\u041A\u0410 ${tTitle.toUpperCase()} \u041D\u0410\u0427\u0410\u041B\u0410\u0421\u042C!</b>

\u{1F399} \u041C\u044B \u0432\u044B\u0445\u043E\u0434\u0438\u043C \u0432 \u043F\u0440\u044F\u043C\u043E\u0439 \u0422\u0412-\u044D\u0444\u0438\u0440 \u0438\u0437 \u0441\u0442\u0443\u0434\u0438\u0438 \u0432 \u041E\u0441\u0442\u0430\u043D\u043A\u0438\u043D\u043E! \u0412\u0435\u0434\u0443\u0449\u0438\u0439 \u0420\u043E\u043C\u0430\u043D \u041D\u0430\u0433\u0443\u0447\u0435\u0432 \u0438 \u044D\u043A\u0441\u043F\u0435\u0440\u0442\u044B \u0441\u0442\u0443\u0434\u0438\u0438 \u043D\u0430\u0447\u0438\u043D\u0430\u044E\u0442 \u0418\u0418-\u043F\u0440\u0435-\u0448\u043E\u0443 (35 \u0440\u0435\u043F\u043B\u0438\u043A \u043A\u0430\u0436\u0434\u044B\u0435 7 \u0441\u0435\u043A\u0443\u043D\u0434) \u0438 \u0434\u0435\u0442\u0430\u043B\u044C\u043D\u044B\u0439 \u0440\u0430\u0437\u0431\u043E\u0440 \u043A\u043B\u0443\u0431\u043E\u0432 \u043F\u0435\u0440\u0435\u0434 \u043E\u0442\u043A\u0440\u044B\u0442\u0438\u0435\u043C \u043B\u043E\u0442\u043E\u0442\u0440\u043E\u043D\u0430.

\u{1F4FA} <b>\u041F\u0440\u0438\u0441\u043E\u0435\u0434\u0438\u043D\u044F\u0439\u0442\u0435\u0441\u044C \u043A \u043F\u0440\u044F\u043C\u043E\u0439 \u0442\u0440\u0430\u043D\u0441\u043B\u044F\u0446\u0438\u0438:</b>
${appUrl}/#/draw`, { ruleKey: "transfersAndNews", kind: "draw" });
  } catch (err) {
    console.error("[Telegram Send Error]:", err);
  }
  res.json({ ok: 1, liveDraw: __srvCtx.db.liveDraw, viewers, aiEnabled: __srvCtx.provList().length > 0 });
});
__srvCtx.app.post("/api/draw/ai-chat", async (req, res) => {
  const { question, speaker = "\u0420\u043E\u043C\u0430\u043D \u041D\u0430\u0433\u0443\u0447\u0435\u0432", teamId = "" } = req.body || {};
  if (!question || typeof question !== "string") {
    return res.status(400).json({ ok: 0, error: "\u0412\u043E\u043F\u0440\u043E\u0441 \u043D\u0435 \u0443\u043A\u0430\u0437\u0430\u043D" });
  }
  const cleanQuestion = question.trim().slice(0, 300);
  const chosenSpeaker = ["\u0420\u043E\u043C\u0430\u043D \u041D\u0430\u0433\u0443\u0447\u0435\u0432", "\u0410\u043D\u0434\u0440\u0435\u0439 \u0422\u0438\u0445\u043E\u043D\u043E\u0432", "\u0413\u0435\u0440\u043C\u0430\u043D El Classico"].includes(speaker) ? speaker : "\u0420\u043E\u043C\u0430\u043D \u041D\u0430\u0433\u0443\u0447\u0435\u0432";
  const roleDesc = chosenSpeaker === "\u0410\u043D\u0434\u0440\u0435\u0439 \u0422\u0438\u0445\u043E\u043D\u043E\u0432" ? "\u041B\u0435\u0433\u0435\u043D\u0434\u0430 \u043C\u043E\u0441\u043A\u043E\u0432\u0441\u043A\u043E\u0433\u043E \u0421\u043F\u0430\u0440\u0442\u0430\u043A\u0430, 8-\u043A\u0440\u0430\u0442\u043D\u044B\u0439 \u0447\u0435\u043C\u043F\u0438\u043E\u043D \u0420\u043E\u0441\u0441\u0438\u0438, \u0444\u0443\u0442\u0431\u043E\u043B\u044C\u043D\u044B\u0439 \u044D\u043A\u0441\u043F\u0435\u0440\u0442 \u0441\u0442\u0443\u0434\u0438\u0438 \u0432 \u041E\u0441\u0442\u0430\u043D\u043A\u0438\u043D\u043E" : chosenSpeaker === "\u0413\u0435\u0440\u043C\u0430\u043D El Classico" ? "\u041F\u0440\u0435\u0437\u0438\u0434\u0435\u043D\u0442 \u0424\u041A \u0410\u043C\u043A\u0430\u043B, \u043F\u0435\u0440\u0432\u043E\u043F\u0440\u043E\u0445\u043E\u0434\u0435\u0446 \u043C\u0435\u0434\u0438\u0430\u0444\u0443\u0442\u0431\u043E\u043B\u0430, \u043F\u0440\u0435\u0434\u0441\u0442\u0430\u0432\u0438\u0442\u0435\u043B\u044C \u041C\u0435\u0434\u0438\u0430\u043B\u0438\u0433\u0438 \u0432 \u0441\u0442\u0443\u0434\u0438\u0438" : "\u0413\u043B\u0430\u0432\u043D\u044B\u0439 \u043A\u043E\u043C\u043C\u0435\u043D\u0442\u0430\u0442\u043E\u0440 \u041C\u0410\u0422\u0427 \u0422\u0412, \u0432\u0435\u0434\u0443\u0449\u0438\u0439 \u043F\u0440\u044F\u043C\u043E\u0433\u043E \u044D\u0444\u0438\u0440\u0430 \u0436\u0435\u0440\u0435\u0431\u044C\u0451\u0432\u043A\u0438 \u041A\u0443\u0431\u043A\u0430 \u0420\u043E\u0441\u0441\u0438\u0438 \u0438\u0437 \u0441\u0442\u0443\u0434\u0438\u0438 \u0432 \u041E\u0441\u0442\u0430\u043D\u043A\u0438\u043D\u043E";
  const teamDossier = teamId ? __srvCtx.getClubDossier(teamId) : null;
  const teamContext = teamDossier ? `\u041A\u043E\u043C\u0430\u043D\u0434\u0430 \u0432 \u0444\u043E\u043A\u0443\u0441\u0435 \u0437\u0440\u0438\u0442\u0435\u043B\u044F: ${teamDossier.name} (\u0433\u043E\u0440\u043E\u0434: ${teamDossier.city}, \u0433\u043B\u0430\u0432\u043D\u044B\u0439 \u0442\u0440\u0435\u043D\u0435\u0440: ${teamDossier.coach}, \u043A\u043B\u044E\u0447\u0435\u0432\u044B\u0435 \u0437\u0432\u0435\u0437\u0434\u044B: ${teamDossier.stars.join(", ")}, \u0442\u0430\u043A\u0442\u0438\u0447\u0435\u0441\u043A\u0438\u0439 \u0441\u0442\u0438\u043B\u044C: ${teamDossier.tactic}, \u0446\u0435\u043B\u044C \u043D\u0430 \u041A\u0443\u0431\u043E\u043A: ${teamDossier.cupAmbition}, \u0433\u043B\u0430\u0432\u043D\u0430\u044F \u0438\u043D\u0442\u0440\u0438\u0433\u0430: ${teamDossier.keyIntrigue}).` : "";
  const sysPrompt = `\u0422\u044B \u2014 ${chosenSpeaker} (${roleDesc}). \u0422\u044B \u043D\u0430\u0445\u043E\u0434\u0438\u0448\u044C\u0441\u044F \u0432 \u043F\u0440\u044F\u043C\u043E\u043C \u044D\u0444\u0438\u0440\u0435 \u0433\u043B\u0430\u0432\u043D\u043E\u0439 \u0442\u0435\u043B\u0435\u0432\u0438\u0437\u0438\u043E\u043D\u043D\u043E\u0439 \u0441\u0442\u0443\u0434\u0438\u0438 \u0432 \u041E\u0441\u0442\u0430\u043D\u043A\u0438\u043D\u043E \u043D\u0430 \u0442\u043E\u0440\u0436\u0435\u0441\u0442\u0432\u0435\u043D\u043D\u043E\u0439 \u0446\u0435\u0440\u0435\u043C\u043E\u043D\u0438\u0438 \u0436\u0435\u0440\u0435\u0431\u044C\u0451\u0432\u043A\u0438 FONBET \u041A\u0443\u0431\u043A\u0430 \u0420\u043E\u0441\u0441\u0438\u0438.
\u0417\u0440\u0438\u0442\u0435\u043B\u044C \u043F\u0440\u044F\u043C\u043E\u0439 \u0442\u0440\u0430\u043D\u0441\u043B\u044F\u0446\u0438\u0438 \u043D\u0430 \u0441\u0430\u0439\u0442\u0435 \u0442\u043E\u043B\u044C\u043A\u043E \u0447\u0442\u043E \u043F\u0440\u0438\u0441\u043B\u0430\u043B \u0441\u0432\u043E\u0439 \u0432\u043E\u043F\u0440\u043E\u0441 \u0432 \u044D\u0444\u0438\u0440\u043D\u044B\u0439 \u0447\u0430\u0442.
\u0422\u0432\u043E\u044F \u0437\u0430\u0434\u0430\u0447\u0430 \u2014 \u043E\u0442\u0432\u0435\u0442\u0438\u0442\u044C \u0451\u043C\u043A\u043E, \u0445\u0430\u0440\u0438\u0437\u043C\u0430\u0442\u0438\u0447\u043D\u043E, \u044D\u043A\u0441\u043F\u0435\u0440\u0442\u043D\u043E \u0438 \u0436\u0438\u0432\u043E, \u043A\u0430\u043A \u0432 \u043D\u0430\u0441\u0442\u043E\u044F\u0449\u0435\u043C \u0442\u0435\u043B\u0435\u044D\u0444\u0438\u0440\u0435 \u0444\u0435\u0434\u0435\u0440\u0430\u043B\u044C\u043D\u043E\u0433\u043E \u0441\u043F\u043E\u0440\u0442\u0438\u0432\u043D\u043E\u0433\u043E \u043A\u0430\u043D\u0430\u043B\u0430.
${teamContext}
\u041F\u0440\u0430\u0432\u0438\u043B\u0430 \u043E\u0442\u0432\u0435\u0442\u0430:
1. \u041F\u0438\u0448\u0438 \u043D\u0430 \u0447\u0438\u0441\u0442\u043E\u043C \u0440\u0443\u0441\u0441\u043A\u043E\u043C \u044F\u0437\u044B\u043A\u0435 \u043E\u0442 \u043F\u0435\u0440\u0432\u043E\u0433\u043E \u043B\u0438\u0446\u0430 (${chosenSpeaker}).
2. \u0414\u043B\u0438\u043D\u0430 \u043E\u0442\u0432\u0435\u0442\u0430: \u0441\u0442\u0440\u043E\u0433\u043E 2-3 \u044F\u0440\u043A\u0438\u0445 \u043F\u0440\u0435\u0434\u043B\u043E\u0436\u0435\u043D\u0438\u044F (\u043D\u0435 \u0440\u0430\u0441\u0442\u0435\u043A\u0430\u0439\u0441\u044F \u043C\u044B\u0441\u043B\u0438\u044E \u043F\u043E \u0434\u0440\u0435\u0432\u0443, \u044D\u0442\u043E \u0434\u0438\u043D\u0430\u043C\u0438\u0447\u043D\u044B\u0439 \u043F\u0440\u044F\u043C\u043E\u0439 \u044D\u0444\u0438\u0440!).
3. \u041E\u043F\u0438\u0440\u0430\u0439\u0441\u044F \u043D\u0430 \u0440\u0435\u0430\u043B\u0438\u0438 \u0440\u043E\u0441\u0441\u0438\u0439\u0441\u043A\u043E\u0433\u043E \u0444\u0443\u0442\u0431\u043E\u043B\u0430 (\u0420\u041F\u041B, \u041A\u0443\u0431\u043E\u043A \u0420\u043E\u0441\u0441\u0438\u0438), \u0444\u0430\u043C\u0438\u043B\u0438\u0438 \u0438\u0433\u0440\u043E\u043A\u043E\u0432, \u0442\u0440\u0435\u043D\u0435\u0440\u043E\u0432, \u0441\u0442\u0430\u0434\u0438\u043E\u043D\u044B \u0438 \u043A\u0443\u0431\u043A\u043E\u0432\u044B\u0435 \u0441\u0442\u0440\u0430\u0441\u0442\u0438.
4. \u041E\u0442\u0432\u0435\u0447\u0430\u0439 \u043F\u0440\u044F\u043C\u043E \u043D\u0430 \u0432\u043E\u043F\u0440\u043E\u0441 \u0437\u0440\u0438\u0442\u0435\u043B\u044F. \u041D\u0438\u043A\u0430\u043A\u0438\u0445 \u0448\u0430\u0431\u043B\u043E\u043D\u043D\u044B\u0445 \u0444\u0440\u0430\u0437 \u0432\u0440\u043E\u0434\u0435 "\u041A\u0430\u043A \u0418\u0418...". \u0422\u044B \u0432 \u043F\u0440\u044F\u043C\u043E\u043C \u044D\u0444\u0438\u0440\u0435 \u0432 \u041E\u0441\u0442\u0430\u043D\u043A\u0438\u043D\u043E!`;
  let answer = "";
  if (req.me?.role === "admin") {
    try {
      answer = await __srvCtx.aiCtx.run({ ai: true, calls: 0, cap: 5 }, async () => {
        const text = await __srvCtx.llm(sysPrompt, cleanQuestion, { json: false, task: "draw_chat_qa", temp: 0.85, max: 800 });
        return text.trim();
      });
    } catch (err) {
      console.warn("[AI Studio Draw Chat Fallback]:", err?.message);
    }
  }
  if (!answer) {
    return res.status(503).json({
      ok: 0,
      aiUnavailable: true,
      error: __srvCtx.provList().length === 0
        ? "ИИ сейчас недоступен: не настроены ключи нейросети, студия не может ответить."
        : "ИИ сейчас недоступен — студия временно не смогла ответить на вопрос."
    });
  }
  res.json({
    ok: 1,
    answer,
    speaker: chosenSpeaker,
    role: roleDesc,
    avatar: chosenSpeaker === "\u0410\u043D\u0434\u0440\u0435\u0439 \u0422\u0438\u0445\u043E\u043D\u043E\u0432" ? "\u2B50" : chosenSpeaker === "\u0413\u0435\u0440\u043C\u0430\u043D El Classico" ? "\u{1F451}" : "\u{1F399}\uFE0F"
  });
});
__srvCtx.app.post("/api/admin/draw/stop", __srvCtx.admin, (req, res) => {
  const wasActive = __srvCtx.db.liveDraw?.active;
  if (!__srvCtx.db.liveDraw) __srvCtx.db.liveDraw = {};
  __srvCtx.db.liveDraw.active = false;
  if (wasActive) {
    try {
      const drawComp = __srvCtx.db.liveDraw?.tournament === "media_cup" ? "media_cup" : "cup";
      __srvCtx.tgComp(drawComp, `\u{1F3C1} <b>\u041F\u0440\u044F\u043C\u043E\u0439 \u044D\u0444\u0438\u0440 \u0436\u0435\u0440\u0435\u0431\u044C\u0451\u0432\u043A\u0438 \u0437\u0430\u0432\u0435\u0440\u0448\u0451\u043D!</b>
\u0421\u043F\u0430\u0441\u0438\u0431\u043E \u0432\u0441\u0435\u043C \u0437\u0440\u0438\u0442\u0435\u043B\u044F\u043C \u0442\u0440\u0430\u043D\u0441\u043B\u044F\u0446\u0438\u0438!`, { ruleKey: "transfersAndNews", kind: "draw" });
    } catch (err) {
    }
  }
  __srvCtx.save("liveDraw");
  res.json({ ok: 1, liveDraw: __srvCtx.db.liveDraw });
});
__srvCtx.app.post("/api/admin/draw/clear-groups", __srvCtx.admin, (req, res) => {
  const tournament = String(req.body?.tournament || "all").toLowerCase();
  const cleared = [];
  if (tournament === "all" || tournament === "cup_rpl") {
    if (__srvCtx.db.cupState2026) {
      __srvCtx.db.cupState2026.rplGroups = {};
    }
    const before = __srvCtx.db.fixtures.length;
    __srvCtx.db.fixtures = __srvCtx.db.fixtures.filter((f) => !(f.comp === "cup" && (f.cupPath === "rpl_group" || (!f.cupPath && !f.cupStage && f.round == null && /^\u0413\u0440\u0443\u043F\u043F\u0430\s+[A-D]$/i.test(String(f.stage || ""))))));
    const removed = before - __srvCtx.db.fixtures.length;
    if (__srvCtx.db.liveDraw?.tournament === "cup_rpl") {
      __srvCtx.db.liveDraw.active = false;
      __srvCtx.db.liveDraw.step = 0;
      __srvCtx.db.liveDraw.history = [];
    }
    cleared.push(`\u041A\u0443\u0431\u043E\u043A \u0420\u043E\u0441\u0441\u0438\u0438 (\u041F\u0443\u0442\u044C \u0420\u041F\u041B: \u043E\u0447\u0438\u0449\u0435\u043D\u044B \u0433\u0440\u0443\u043F\u043F\u044B A, B, C, D \u0438 \u0443\u0434\u0430\u043B\u0435\u043D\u043E ${removed} \u043C\u0430\u0442\u0447\u0435\u0439)`);
  }
  if (tournament === "all" || tournament === "cup_regions") {
    const before = __srvCtx.db.fixtures.length;
    __srvCtx.db.fixtures = __srvCtx.db.fixtures.filter((f) => !(f.comp === "cup" && f.cupPath === "regions_qual" && f.qualRound === 1));
    const removed = before - __srvCtx.db.fixtures.length;
    if (__srvCtx.db.liveDraw?.tournament === "cup_regions") {
      __srvCtx.db.liveDraw.active = false;
      __srvCtx.db.liveDraw.step = 0;
      __srvCtx.db.liveDraw.history = [];
    }
    cleared.push(`\u041A\u0443\u0431\u043E\u043A \u0420\u043E\u0441\u0441\u0438\u0438 (\u041F\u0443\u0442\u044C \u0420\u0435\u0433\u0438\u043E\u043D\u043E\u0432: \u0443\u0434\u0430\u043B\u0435\u043D\u043E ${removed} \u043C\u0430\u0442\u0447\u0435\u0439 1-\u0433\u043E \u043E\u0442\u0431\u043E\u0440\u043E\u0447\u043D\u043E\u0433\u043E \u0440\u0430\u0443\u043D\u0434\u0430)`);
  }
  if (tournament === "all" || tournament === "media_cup") {
    const beforeT = (__srvCtx.db.tournaments || []).length;
    __srvCtx.db.tournaments = (__srvCtx.db.tournaments || []).filter((t) => t.compId !== "media_cup");
    const beforeF = __srvCtx.db.fixtures.length;
    __srvCtx.db.fixtures = __srvCtx.db.fixtures.filter((f) => f.comp !== "media_cup");
    const removed = beforeF - __srvCtx.db.fixtures.length;
    if (__srvCtx.db.liveDraw?.tournament === "media_cup") {
      __srvCtx.db.liveDraw.active = false;
      __srvCtx.db.liveDraw.step = 0;
      __srvCtx.db.liveDraw.history = [];
    }
    cleared.push(`\u041A\u0443\u0431\u043E\u043A \u041C\u0435\u0434\u0438\u0430\u043B\u0438\u0433\u0438 (\u0441\u0435\u0442\u043A\u0430/\u0442\u0443\u0440\u043D\u0438\u0440 \u0443\u0434\u0430\u043B\u0435\u043D\u044B, \u043E\u0447\u0438\u0449\u0435\u043D\u043E ${removed} \u043C\u0430\u0442\u0447\u0435\u0439)`);
  }
  __srvCtx.save(["fixtures", "liveDraw", "tournaments"]);
  __srvCtx.invalidateAgg();
  res.json({
    ok: 1,
    tournament,
    cleared,
    message: tournament === "all" ? `\u0413\u0440\u0443\u043F\u043F\u044B \u0438 \u0441\u0435\u0442\u043A\u0438 \u0443\u0441\u043F\u0435\u0448\u043D\u043E \u0443\u0434\u0430\u043B\u0435\u043D\u044B \u0441\u0440\u0430\u0437\u0443 \u0432\u043E \u0432\u0441\u0435\u0445 3 \u0442\u0443\u0440\u043D\u0438\u0440\u0430\u0445:

\u2022 ${cleared.join("\n\u2022 ")}` : `\u0420\u0435\u0437\u0443\u043B\u044C\u0442\u0430\u0442\u044B \u0436\u0435\u0440\u0435\u0431\u044C\u0451\u0432\u043A\u0438 \u0443\u0441\u043F\u0435\u0448\u043D\u043E \u0441\u0431\u0440\u043E\u0448\u0435\u043D\u044B:
${cleared.join("\n")}`
  });
});
__srvCtx.app.post("/api/draw/tg-event", (req, res) => {
  const { type, payload } = req.body || {};
  if (!type || !payload) return res.json({ ok: 1 });
  const appUrl = (process.env.APP_URL || __srvCtx.db.settings?.siteUrl || "http://localhost:3000").replace(/\/+$/, "");
  if (__srvCtx.db.liveDraw) {
    __srvCtx.db.liveDraw.viewers = getDrawRealViewersCount();
  }
  __srvCtx.save(["tournaments", "fixtures", "liveDraw", "settings"]);
  try {
    const drawComp = __srvCtx.db.liveDraw?.tournament === "media_cup" ? "media_cup" : "cup";
    const sendDraw = (msg: string) => __srvCtx.tgComp(drawComp, msg, { ruleKey: "transfersAndNews", kind: "draw" });
    if (type === "warmup") {
      const { speaker, role, text } = payload;
      sendDraw(`\u{1F399} <b>\u041F\u0440\u0435-\u0448\u043E\u0443 \u0436\u0435\u0440\u0435\u0431\u044C\u0451\u0432\u043A\u0438 \xB7 ${__srvCtx.esc(speaker)} (${__srvCtx.esc(role)}):</b>

\xAB${__srvCtx.esc(text)}\xBB

<i>\u0417\u0440\u0438\u0442\u0435\u043B\u0438 \u043F\u043E\u0434\u0442\u044F\u0433\u0438\u0432\u0430\u044E\u0442\u0441\u044F \u043A \u044D\u0444\u0438\u0440\u0443, \u0434\u043E \u0441\u0442\u0430\u0440\u0442\u0430 \u043B\u043E\u0442\u043E\u0442\u0440\u043E\u043D\u0430 \u0441\u0447\u0438\u0442\u0430\u043D\u043D\u044B\u0435 \u043C\u0438\u043D\u0443\u0442\u044B!</i>`);
    } else if (type === "draw_start") {
      sendDraw(`\u{1F3B1} <b>\u0412\u041D\u0418\u041C\u0410\u041D\u0418\u0415! \u041E\u0444\u0438\u0446\u0438\u0430\u043B\u044C\u043D\u0430\u044F \u0447\u0430\u0441\u0442\u044C \u0436\u0435\u0440\u0435\u0431\u044C\u0451\u0432\u043A\u0438 \u043D\u0430\u0447\u0430\u043B\u0430\u0441\u044C!</b>

\u041B\u043E\u0442\u043E\u0442\u0440\u043E\u043D \u0437\u0430\u043F\u0443\u0449\u0435\u043D, \u0448\u0430\u0440\u044B \u043F\u0435\u0440\u0435\u043C\u0435\u0448\u0438\u0432\u0430\u044E\u0442\u0441\u044F \u0432 \u0447\u0430\u0448\u0435! \u0413\u043E\u0441\u0442\u0438 \u0441\u0442\u0443\u0434\u0438\u0438 \u043F\u043E\u0434\u0445\u043E\u0434\u044F\u0442 \u043A \u043B\u043E\u0442\u043E\u0442\u0440\u043E\u043D\u0443.

\u{1F4FA} <b>\u0421\u043C\u043E\u0442\u0440\u0438\u0442\u0435 \u043F\u0440\u044F\u043C\u043E\u0439 \u044D\u0444\u0438\u0440:</b> ${appUrl}/#/draw`);
    } else if (type === "ball") {
      const { teamName, slot, commentator, guest, isDerby } = payload;
      sendDraw(`\u{1F3B1} <b>\u0416\u0435\u0440\u0435\u0431\u044C\u0451\u0432\u043A\u0430 \xB7 ${__srvCtx.esc(slot)}</b>
\u041A\u043B\u0443\u0431: <b>${__srvCtx.esc(teamName)}</b>
` + (isDerby ? `
\u{1F525} <b>\u0412\u041D\u0418\u041C\u0410\u041D\u0418\u0415, \u0414\u0415\u0420\u0411\u0418 \u0412 \u0413\u0420\u0423\u041F\u041F\u0415!</b>
` : "") + `
\u{1F399} <b>\u041A\u043E\u043C\u043C\u0435\u043D\u0442\u0430\u0440\u0438\u0439 \u0441\u0442\u0443\u0434\u0438\u0438:</b> \xAB${__srvCtx.esc(commentator)}\xBB
` + (guest ? `\u2B50 <b>\u042D\u043A\u0441\u043F\u0435\u0440\u0442:</b> \xAB${__srvCtx.esc(guest)}\xBB
` : "") + `
\u{1F4FA} <b>\u041F\u0440\u044F\u043C\u043E\u0439 \u044D\u0444\u0438\u0440:</b> ${appUrl}/#/draw`);
    } else if (type === "finish") {
      const { tournamentName, summary } = payload;
      sendDraw(`\u{1F3C6} <b>\u0416\u0415\u0420\u0415\u0411\u042C\u0401\u0412\u041A\u0410 \xAB${__srvCtx.esc(tournamentName)}\xBB \u0423\u0421\u041F\u0415\u0428\u041D\u041E \u0417\u0410\u0412\u0415\u0420\u0428\u0415\u041D\u0410!</b>

${__srvCtx.esc(summary)}

\u{1F4C5} <b>\u041F\u043E\u043B\u043D\u043E\u0435 \u0440\u0430\u0441\u043F\u0438\u0441\u0430\u043D\u0438\u0435 \u043C\u0430\u0442\u0447\u0435\u0439 \u0442\u0443\u0440\u043D\u0438\u0440\u0430:</b>
${appUrl}/#/fixtures/cup`);
    }
  } catch (e) {
    console.error("[Draw Telegram Send Error]:", e);
  }
  res.json({ ok: 1, viewers: __srvCtx.db.liveDraw?.viewers || 184500 });
});
__srvCtx.app.post("/api/admin/draw/apply-cup-rpl", __srvCtx.admin, async (req, res) => {
  const { groups } = req.body;
  if (!groups || !groups.A || !groups.B || !groups.C || !groups.D) {
    return __srvCtx.fail(res, "\u041D\u0435\u043E\u0431\u0445\u043E\u0434\u0438\u043C\u043E \u043F\u0440\u0435\u0434\u043E\u0441\u0442\u0430\u0432\u0438\u0442\u044C \u0441\u043E\u0441\u0442\u0430\u0432\u044B \u0432\u0441\u0435\u0445 4 \u0433\u0440\u0443\u043F\u043F (A, B, C, D)");
  }
  await __srvCtx.stabilityCtrl?.ensurePreUpdateBackup("draw_cup_rpl", "Жеребьёвка Кубка России (Путь РПЛ)");
  const season = __srvCtx.S();
  if (!__srvCtx.db.cupState2026) __srvCtx.advanceCup();
  const groupIds = ["A", "B", "C", "D"];
  const rplGroups = {};
  for (const gid of groupIds) {
    const gTeams = groups[gid];
    if (!Array.isArray(gTeams) || gTeams.length !== 4) {
      return __srvCtx.fail(res, `\u0412 \u0433\u0440\u0443\u043F\u043F\u0435 ${gid} \u0434\u043E\u043B\u0436\u043D\u043E \u0431\u044B\u0442\u044C \u0440\u043E\u0432\u043D\u043E 4 \u043A\u043E\u043C\u0430\u043D\u0434\u044B`);
    }
    rplGroups[gid] = {
      id: gid,
      name: `\u0413\u0440\u0443\u043F\u043F\u0430 ${gid}`,
      teams: gTeams,
      table: gTeams.map((tid, idx) => {
        const teamObj = __srvCtx.team(tid);
        return {
          id: tid,
          name: teamObj?.name || tid,
          pos: idx + 1,
          p: 0,
          w: 0,
          d: 0,
          l: 0,
          gf: 0,
          ga: 0,
          gd: 0,
          pts: 0,
          zone: idx < 2 ? "top" : idx === 2 ? "playoff" : "bad",
          zoneLabel: idx < 2 ? "1/8 \u041F\u0443\u0442\u0438 \u0420\u041F\u041B" : idx === 2 ? "\u0412 \u041F\u0443\u0442\u044C \u0440\u0435\u0433\u0438\u043E\u043D\u043E\u0432" : "\u0412\u044B\u043B\u0435\u0442 \u0438\u0437 \u0442\u0443\u0440\u043D\u0438\u0440\u0430"
        };
      })
    };
  }
  __srvCtx.db.cupState2026.rplGroups = rplGroups;
  __srvCtx.db.fixtures = __srvCtx.db.fixtures.filter((f) => !(f.comp === "cup" && f.cupPath === "rpl_group" && f.status !== "done"));
  const rplDates = __srvCtx.db.cupState2026.rplWeeks || [
    { tue: "2026-07-28", wed: "2026-07-29", thu: "2026-07-30" },
    { tue: "2026-08-11", wed: "2026-08-12", thu: "2026-08-13" },
    { tue: "2026-08-25", wed: "2026-08-26", thu: "2026-08-27" },
    { tue: "2026-09-22", wed: "2026-09-23", thu: "2026-09-24" },
    { tue: "2026-10-20", wed: "2026-10-21", thu: "2026-10-22" },
    { tue: "2026-11-03", wed: "2026-11-04", thu: "2026-11-05" }
  ];
  const groupRoundPairs = {
    A: [[[0, 1], [2, 3]], [[0, 2], [3, 1]], [[3, 0], [1, 2]], [[1, 0], [3, 2]], [[2, 0], [1, 3]], [[0, 3], [2, 1]]],
    B: [[[0, 1], [2, 3]], [[0, 2], [3, 1]], [[3, 0], [1, 2]], [[1, 0], [3, 2]], [[2, 0], [1, 3]], [[0, 3], [2, 1]]],
    C: [[[0, 1], [2, 3]], [[0, 2], [3, 1]], [[3, 0], [1, 2]], [[1, 0], [3, 2]], [[2, 0], [1, 3]], [[0, 3], [2, 1]]],
    D: [[[0, 1], [2, 3]], [[0, 2], [3, 1]], [[3, 0], [1, 2]], [[1, 0], [3, 2]], [[2, 0], [1, 3]], [[0, 3], [2, 1]]]
  };
  const newFixtures = [];
  for (let roundIdx = 0; roundIdx < 6; roundIdx++) {
    const dates = rplDates[roundIdx] || rplDates[rplDates.length - 1];
    const roundMatches = [];
    for (const gid of groupIds) {
      const pairs = groupRoundPairs[gid][roundIdx];
      const gTeams = rplGroups[gid].teams;
      for (const [hIdx, aIdx] of pairs) {
        roundMatches.push({ home: gTeams[hIdx], away: gTeams[aIdx], gid });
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
      const schedule2 = slotSchedule[slotIdx] || { date: dates.wed, time: "18:00" };
      const resolvedDate = __srvCtx.pickNonRplGameDate(schedule2.date, season);
      const fxObj = {
        id: __srvCtx.uid(),
        season,
        comp: "cup",
        cupPath: "rpl_group",
        groupId: m.gid,
        round: roundIdx + 1,
        label: `\u041F\u0443\u0442\u044C \u0420\u041F\u041B \xB7 ${roundIdx + 1}-\u0439 \u0442\u0443\u0440`,
        date: resolvedDate,
        time: schedule2.time,
        home: m.home,
        away: m.away,
        status: "scheduled",
        hg: null,
        ag: null,
        pos: 0
      };
      __srvCtx.assignReferee(fxObj);
      newFixtures.push(fxObj);
    });
  }
  __srvCtx.db.fixtures.push(...newFixtures);
  __srvCtx.syncRplFridaySchedules();
  __srvCtx.ensureDualTimes(season, false);
  __srvCtx.save("fixtures");
  __srvCtx.invalidateAgg();
  res.json({ ok: 1, message: "\u0413\u0440\u0443\u043F\u043F\u043E\u0432\u043E\u0439 \u044D\u0442\u0430\u043F \u041F\u0443\u0442\u0438 \u0420\u041F\u041B \u0443\u0441\u043F\u0435\u0448\u043D\u043E \u0441\u0444\u043E\u0440\u043C\u0438\u0440\u043E\u0432\u0430\u043D \u043F\u043E \u0438\u0442\u043E\u0433\u0430\u043C \u0436\u0435\u0440\u0435\u0431\u044C\u0451\u0432\u043A\u0438!", count: newFixtures.length });
});
__srvCtx.app.post("/api/admin/draw/apply-cup-regions", __srvCtx.admin, async (req, res) => {
  const { pairs } = req.body;
  if (!Array.isArray(pairs) || !pairs.length) {
    return __srvCtx.fail(res, "\u041D\u0435\u043E\u0431\u0445\u043E\u0434\u0438\u043C\u043E \u043F\u0440\u0435\u0434\u043E\u0441\u0442\u0430\u0432\u0438\u0442\u044C \u043F\u0430\u0440\u044B \u043A\u043E\u043C\u0430\u043D\u0434");
  }
  await __srvCtx.stabilityCtrl?.ensurePreUpdateBackup("draw_cup_regions", "Жеребьёвка Кубка России (Путь регионов)");
  const season = __srvCtx.S();
  if (!__srvCtx.db.cupState2026) __srvCtx.advanceCup();
  __srvCtx.db.fixtures = __srvCtx.db.fixtures.filter((f) => !(f.comp === "cup" && f.cupPath === "regions_qual" && f.qualRound === 1 && f.status !== "done"));
  const regDates = __srvCtx.db.cupState2026.regWeeks?.[0] || { tue: "2026-07-21", wed: "2026-07-22", thu: "2026-07-23" };
  const newFixtures = [];
  pairs.forEach(([homeId, awayId], idx) => {
    const slot = idx % 3;
    const date = slot === 0 ? regDates.tue : slot === 1 ? regDates.wed : regDates.thu;
    const time = ["14:00", "16:30", "18:30", "20:00"][idx % 4];
    const fxObj = {
      id: __srvCtx.uid(),
      season,
      comp: "cup",
      cupPath: "regions_qual",
      qualRound: 1,
      round: 101,
      label: "\u041F\u0443\u0442\u044C \u0440\u0435\u0433\u0438\u043E\u043D\u043E\u0432 \xB7 1-\u0439 \u043E\u0442\u0431\u043E\u0440\u043E\u0447\u043D\u044B\u0439 \u0440\u0430\u0443\u043D\u0434",
      date,
      time,
      home: homeId,
      away: awayId,
      status: "scheduled",
      hg: null,
      ag: null,
      pos: 0
    };
    __srvCtx.assignReferee(fxObj);
    newFixtures.push(fxObj);
  });
  __srvCtx.db.fixtures.push(...newFixtures);
  __srvCtx.ensureDualTimes(season, false);
  __srvCtx.save(["cupState2026", "fixtures"]);
  __srvCtx.invalidateAgg();
  res.json({ ok: 1, message: `1-\u0439 \u0440\u0430\u0443\u043D\u0434 \u041F\u0443\u0442\u0438 \u0440\u0435\u0433\u0438\u043E\u043D\u043E\u0432 \u0441\u0444\u043E\u0440\u043C\u0438\u0440\u043E\u0432\u0430\u043D (${newFixtures.length} \u043C\u0430\u0442\u0447\u0435\u0439)!` });
});
__srvCtx.app.post("/api/admin/draw/apply-media-cup", __srvCtx.admin, async (req, res) => {
  const { name = "\u041A\u0443\u0431\u043E\u043A \u041C\u0435\u0434\u0438\u0430\u043B\u0438\u0433\u0438", mode = "groups", groups, pairs } = req.body;
  await __srvCtx.stabilityCtrl?.ensurePreUpdateBackup("draw_media_cup", `Жеребьёвка турнира «${name}»`);
  const tid = "mcup_" + __srvCtx.uid();
  const compId = "media_cup";
  const season = __srvCtx.S();
  __srvCtx.db.tournaments = (__srvCtx.db.tournaments || []).filter((t) => t.compId !== compId);
  __srvCtx.db.fixtures = __srvCtx.db.fixtures.filter((f) => !(f.comp === compId && f.status !== "done"));
  const teamIds = [];
  const newFixtures = [];
  const baseDate = __srvCtx.db.cupState2026?.calBase || "2026-08-01";
  const stadiumList = ["\u0412\u0422\u0411 \u0410\u0440\u0435\u043D\u0430 (\u041C\u043E\u0441\u043A\u0432\u0430)", "\u0411\u0421\u0410 \u041B\u0443\u0436\u043D\u0438\u043A\u0438 (\u041C\u043E\u0441\u043A\u0432\u0430)", "\u0421\u0430\u043F\u0441\u0430\u043D \u0410\u0440\u0435\u043D\u0430 (\u041C\u043E\u0441\u043A\u0432\u0430)", "\u0421\u0442\u0430\u0434\u0438\u043E\u043D \u041C\u043E\u0441\u043A\u0432\u0438\u0447 (\u041C\u043E\u0441\u043A\u0432\u0430)"];
  if (mode === "groups" && groups) {
    const groupKeys = Object.keys(groups);
    groupKeys.forEach((gKey) => {
      teamIds.push(...groups[gKey]);
    });
    groupKeys.forEach((gKey, gIdx) => {
      const gTeams = groups[gKey];
      const roundPairs = [
        [[0, 1], [2, 3]],
        [[0, 2], [3, 1]],
        [[0, 3], [1, 2]]
      ];
      roundPairs.forEach((pairsInRound, rIdx) => {
        const matchDate = __srvCtx.addDays(baseDate, 14 + rIdx * 7);
        pairsInRound.forEach(([h, a], pIdx) => {
          if (gTeams[h] && gTeams[a]) {
            const fxObj = {
              id: __srvCtx.uid(),
              season,
              comp: compId,
              groupId: gKey,
              round: rIdx + 1,
              label: `${name} \xB7 \u0413\u0440\u0443\u043F\u043F\u0430 ${gKey} \xB7 ${rIdx + 1}-\u0439 \u0442\u0443\u0440`,
              date: matchDate,
              time: ["16:00", "18:30", "21:00"][(gIdx + pIdx) % 3],
              home: gTeams[h],
              away: gTeams[a],
              status: "scheduled",
              hg: null,
              ag: null,
              pos: 0,
              tournamentName: name,
              venue: stadiumList[(gIdx + pIdx) % stadiumList.length]
            };
            __srvCtx.assignReferee(fxObj);
            newFixtures.push(fxObj);
          }
        });
      });
    });
  } else if (pairs && Array.isArray(pairs)) {
    pairs.forEach(([h, a], idx) => {
      teamIds.push(h, a);
      const matchDate = __srvCtx.addDays(baseDate, 20 + Math.floor(idx / 4) * 3);
      const fxObj = {
        id: __srvCtx.uid(),
        season,
        comp: compId,
        round: 1,
        label: `${name} \xB7 1/4 \u0444\u0438\u043D\u0430\u043B\u0430 \xB7 \u041F\u0430\u0440\u0430 ${idx + 1}`,
        date: matchDate,
        time: ["15:00", "17:30", "20:00", "21:30"][idx % 4],
        home: h,
        away: a,
        status: "scheduled",
        hg: null,
        ag: null,
        pos: 0,
        tournamentName: name,
        venue: stadiumList[idx % stadiumList.length]
      };
      __srvCtx.assignReferee(fxObj);
      newFixtures.push(fxObj);
    });
  }
  const trn = {
    id: tid,
    compId,
    name: String(name).trim(),
    mode,
    country: "\u0420\u043E\u0441\u0441\u0438\u044F",
    city: "\u041C\u043E\u0441\u043A\u0432\u0430",
    startDate: baseDate,
    teamIds: [...new Set(teamIds)],
    createdAt: (/* @__PURE__ */ new Date()).toISOString()
  };
  __srvCtx.db.tournaments.push(trn);
  __srvCtx.db.fixtures.push(...newFixtures);
  __srvCtx.save(["tournaments", "fixtures"]);
  __srvCtx.invalidateAgg();
  res.json({ ok: 1, message: `\u041A\u0443\u0431\u043E\u043A \u041C\u0435\u0434\u0438\u0430\u043B\u0438\u0433\u0438 \xAB${name}\xBB \u0443\u0441\u043F\u0435\u0448\u043D\u043E \u0443\u0442\u0432\u0435\u0440\u0436\u0434\u0435\u043D (${newFixtures.length} \u043C\u0430\u0442\u0447\u0435\u0439)!`, tournament: trn });
});
__srvCtx.app.post("/api/draw/commentary", async (req, res) => {
  const { tournament, step, team: teamObj, targetSlot, assignedGroup, rivalsInSlot = [] } = req.body || {};
  if (!teamObj) {
    return res.status(400).json({ ok: 0, error: "Не переданы данные команды." });
  }
  if (__srvCtx.provList().length === 0) {
    return res.status(503).json({
      ok: 0,
      aiUnavailable: true,
      commentator: "",
      guest: "",
      error: "ИИ сейчас недоступен: не настроены ключи нейросети, живой комментарий не получен."
    });
  }
  try {
    const rivalsText = rivalsInSlot.length ? `Уже в этой группе/паре: ${rivalsInSlot.map((r: any) => r.name).join(", ")}.` : "Первая команда в этой корзине/группе.";
    const sys = "Ты — режиссёр прямого эфира жеребьёвки на ТВ (Роман Нагучев + эксперт в студии Андрей Тихонов или Герман El Classico). Верни СТРОГО JSON.";
    const prompt = `Турнир: ${tournament === "media_cup" ? "Winline Кубок Медиалиги" : tournament === "cup_regions" ? "FONBET Кубок России (Путь Регионов)" : "FONBET Кубок России (Путь РПЛ)"}.
Только что вытянули шар #${step || 1}: ${teamObj.name} (${teamObj.city || "Россия"}).
Отправляется в слот: ${targetSlot} (Группа ${assignedGroup || ""}).
${rivalsText}

Напиши короткую, сочную реакцию студии в прямом эфире.
Верни JSON строго формата:
{"commentator":"1-2 ярких предложения от Романа Нагучева про этот шар и расклад (без кавычек)","guest":"1 живая реплика-реакция от Андрея Тихонова или Германа El Classico в «кавычках»","dramaLevel":"normal или derby"}`;
    const aiReply = await __srvCtx.aiCtx.run({ ai: true, calls: 0, cap: 5 }, () =>
      __srvCtx.llmJSON(sys, prompt, { json: true, task: "draw_ball_commentary", max: 600, temp: 0.85 })
    );
    const comm = String(aiReply?.commentator || "").trim().replace(/^[«"]|[»"]$/g, "");
    const gst = String(aiReply?.guest || "").trim();
    if (!comm) {
      return res.status(503).json({
        ok: 0,
        aiUnavailable: true,
        commentator: "",
        guest: "",
        error: "ИИ вернул пустой комментарий."
      });
    }
    return res.json({
      commentator: comm,
      guest: gst ? (gst.startsWith("«") ? gst : `«${gst.replace(/^[«"]|[»"]$/g, "")}»`) : "",
      dramaLevel: aiReply?.dramaLevel === "derby" ? "derby" : "normal",
      aiGenerated: true
    });
  } catch (e: any) {
    return res.status(503).json({
      ok: 0,
      aiUnavailable: true,
      commentator: "",
      guest: "",
      error: `ИИ сейчас недоступен: ${e?.message || "не удалось получить комментарий"}`
    });
  }
});
__srvCtx.app.post("/api/admin/playoffs/generate", __srvCtx.admin, async (req, res) => {
  try {
    await __srvCtx.stabilityCtrl?.ensurePreUpdateBackup("playoffs_generate", `Формирование стыков сезона ${__srvCtx.S()}`);
    const result = generateSeasonPlayoffs(__srvCtx.S());
    res.json(result);
  } catch (e) {
    __srvCtx.fail(res, e.message);
  }
});
__srvCtx.app.post("/api/admin/playoffs/run-all", __srvCtx.admin, async (req, res) => {
  try {
    const scheduled = __srvCtx.seasonFx().filter((f) => (f.comp === "playoff" || f.comp === "playoff_rpl_fnl") && f.status !== "done");
    if (!scheduled.length) {
      return res.json({ ok: 1, ran: 0, message: "\u0412\u0441\u0435 \u0441\u0442\u044B\u043A\u043E\u0432\u044B\u0435 \u043C\u0430\u0442\u0447\u0438 \u0443\u0436\u0435 \u0441\u044B\u0433\u0440\u0430\u043D\u044B", playoffs: getSeasonPlayoffs(__srvCtx.S()) });
    }
    await __srvCtx.stabilityCtrl?.ensurePreTourBackup(`${__srvCtx.S()}:playoffs`, `Перед стыковыми матчами (${scheduled.length} игр)`);
    const breakBlk = scheduled.map((f) => getSeasonBreakBlockReason(f)).find(Boolean);
    if (breakBlk) return __srvCtx.fail(res, breakBlk, 400);
    for (const f of scheduled) {
      const idx = __srvCtx.queue.findIndex((j) => j.id === f.id);
      if (idx >= 0) __srvCtx.queue.splice(idx, 1);
    }
    scheduled.sort((a, b) => (a.playoffLeg || 1) - (b.playoffLeg || 1) || a.date.localeCompare(b.date));
    for (const f of scheduled) {
      const r = __srvCtx.rng(f.id + Date.now());
      f.hg = __srvCtx.poisson(1.45, r);
      f.ag = __srvCtx.poisson(1.1, r);
      f.status = "done";
      f.st = null;
      f.note = f.note || "";
      __srvCtx.checkPlayoffShootout(f);
      __srvCtx.settlePredictionsForFixture(__srvCtx.getAdsCtx(), f);
      const hSq = __srvCtx.squadOf(f.home), aSq = __srvCtx.squadOf(f.away);
      const winSq = f.hg >= f.ag ? hSq : aSq;
      const pMotm = winSq[0] || hSq[0];
      if (pMotm) {
        f.motm = { pid: pMotm.id, name: pMotm.name, rating: null };
      }
    }
    __srvCtx.invalidateAgg();
    __srvCtx.save(["fixtures", "cupState2026", "tournaments", "predictions", "settings"]);
    res.json({ ok: 1, ran: scheduled.length, playoffs: getSeasonPlayoffs(__srvCtx.S()) });
  } catch (e) {
    __srvCtx.fail(res, e.message);
  }
});
__srvCtx.app.post("/api/admin/season/rotate", __srvCtx.admin, async (req, res) => {
  try {
    await __srvCtx.stabilityCtrl?.ensurePreUpdateBackup("season_rotate", `Смена сезона с ${__srvCtx.S()}`);
    const result = performSeasonRotation(req.body.nextSeason, req.body.startDate, !!req.body.force);
    res.json(result);
  } catch (e) {
    __srvCtx.fail(res, e.message);
  }
});
__srvCtx.app.post("/api/season/switch", async (req, res) => {
  const target = String(req.body.season || "").trim();
  const doRotate = !!req.body.rotate || !!req.body.next;
  if (doRotate) {
    try {
      await __srvCtx.stabilityCtrl?.ensurePreUpdateBackup("season_rotate", `Смена сезона с ${__srvCtx.S()}`);
      const customNext = req.body.nextSeason ? String(req.body.nextSeason).trim() : void 0;
      const customStart = req.body.startDate ? String(req.body.startDate).trim() : void 0;
      const result = performSeasonRotation(customNext, customStart, !!req.body.force);
      return res.json({ season: __srvCtx.S(), seasons: getAvailableSeasons(), ...result });
    } catch (e) {
      return __srvCtx.fail(res, e.message);
    }
  }
  if (!target) return __srvCtx.fail(res, "\u0423\u043A\u0430\u0436\u0438\u0442\u0435 \u0441\u0435\u0437\u043E\u043D");
  if (!__srvCtx.db.fixtures.some((f) => f.season === target && f.comp === "rpl")) {
    await __srvCtx.stabilityCtrl?.ensurePreUpdateBackup(`season_gen:${target}`, `Создание расписания сезона ${target}`);
  }
  __srvCtx.db.settings.season = target;
  __srvCtx.db.settings.scheduleCleared = false;
  const hasRpl = __srvCtx.db.fixtures.some((f) => f.season === target && f.comp === "rpl");
  if (!hasRpl) {
    const startYear = parseInt(target.slice(0, 4), 10) || 2026;
    __srvCtx.genSeason(`${startYear}-07-18`, target);
  }
  __srvCtx.ensureDualTimes(target);
  __srvCtx.invalidateAgg();
  __srvCtx.save(["fixtures", "settings"]);
  res.json({ ok: 1, season: __srvCtx.S(), seasons: getAvailableSeasons() });
});
__srvCtx.app.post("/api/admin/schedule/real-times", __srvCtx.admin, (req, res) => {
  if (req.body.realStartDate && /^\d{4}-\d{2}-\d{2}$/.test(req.body.realStartDate)) {
    __srvCtx.db.settings.realStartDate = req.body.realStartDate;
  }
  __srvCtx.ensureDualTimes(__srvCtx.S(), true);
  __srvCtx.save(["fixtures", "settings"]);
  res.json({ ok: 1, realStartDate: __srvCtx.db.settings.realStartDate, fixtures: __srvCtx.seasonFx().length });
});
__srvCtx.app.post("/api/admin/schedule/delete", __srvCtx.admin, async (req, res) => {
  const allSeasons = req.body?.all || !req.body?.season;
  const targetSeason = req.body?.season || __srvCtx.S();
  const comp = req.body?.comp;
  await __srvCtx.stabilityCtrl?.ensurePreUpdateBackup("schedule_delete", `Удаление расписания (${comp || (allSeasons ? "все сезоны" : targetSeason)})`, { includeMatches: true });
  const beforeCount = (__srvCtx.db.fixtures || []).length;
  if (comp) {
    __srvCtx.db.fixtures = (__srvCtx.db.fixtures || []).filter((f) => !(f.season === targetSeason && f.comp === comp));
  } else if (allSeasons) {
    __srvCtx.db.fixtures = [];
  } else {
    __srvCtx.db.fixtures = (__srvCtx.db.fixtures || []).filter((f) => f.season !== targetSeason);
  }
  __srvCtx.db.settings.scheduleCleared = true;
  const deletedCount = beforeCount - (__srvCtx.db.fixtures || []).length;
  __srvCtx.mcache.clear();
  __srvCtx.pgDeleteAllMatches();
  __srvCtx.fs3.promises.readdir(__srvCtx.MDIR)
    .then((files: string[]) => Promise.all(
      files.filter((file) => file.endsWith(".json")).map((file) =>
        __srvCtx.fs3.promises.unlink(__srvCtx.path3.join(__srvCtx.MDIR, file)).catch(() => {})
      )
    ))
    .catch(() => {});
  __srvCtx.invalidateAgg();
  __srvCtx.saveNow(false, ["settings", "fixtures"]);
  res.json({ ok: 1, season: targetSeason, deletedCount, remainingFixtures: __srvCtx.db.fixtures.length });
});
__srvCtx.app.post("/api/admin/season-break/start", __srvCtx.admin, async (req, res) => {
  const type = String(req.body?.type || "").toLowerCase();
  if (type !== "winter" && type !== "summer") {
    return __srvCtx.fail(res, "Укажите тип паузы: 'winter' или 'summer'");
  }
  await __srvCtx.stabilityCtrl?.ensurePreUpdateBackup(`season_break_start:${type}`, `Старт ${type === "winter" ? "зимней" : "летней"} паузы`);
  const state = startOfficialSeasonBreak(type, {
    startedBy: "admin",
    title: req.body?.title,
    subtitle: req.body?.subtitle,
    startDate: req.body?.startDate,
    endDate: req.body?.endDate,
    durationDays: req.body?.durationDays,
    openTransferWindow: req.body?.openTransferWindow !== false,
    enableCampsTab: req.body?.enableCampsTab !== false,
    notifyClubs: req.body?.notifyClubs !== false,
    notifyTg: req.body?.notifyTg !== false
  });
  res.json({
    ok: 1,
    seasonBreak: state,
    transferWindow: __srvCtx.getTransferWindowState(),
    campsTabEnabled: !!__srvCtx.db.settings?.campsTabEnabled
  });
});
__srvCtx.app.post("/api/admin/season-break/end", __srvCtx.admin, async (req, res) => {
  await __srvCtx.stabilityCtrl?.ensurePreUpdateBackup("season_break_end", "Завершение сезонной паузы");
  const state = endOfficialSeasonBreak({
    closeTransferWindow: !!req.body?.closeTransferWindow,
    hideCampsTab: !!req.body?.hideCampsTab,
    notifyClubs: req.body?.notifyClubs !== false,
    notifyTg: req.body?.notifyTg !== false
  });
  res.json({
    ok: 1,
    seasonBreak: state,
    transferWindow: __srvCtx.getTransferWindowState(),
    campsTabEnabled: !!__srvCtx.db.settings?.campsTabEnabled
  });
});
__srvCtx.app.post("/api/admin/season-break/config", __srvCtx.admin, (req, res) => {
  const sb = ensureSeasonBreakSettings();
  if (req.body?.autoStart !== void 0) {
    sb.autoStart = !!req.body.autoStart;
  }
  if (req.body?.winterConfig && typeof req.body.winterConfig === "object") {
    const wc = req.body.winterConfig;
    if (wc.enabled !== void 0) sb.winterConfig.enabled = !!wc.enabled;
    if (wc.afterRound !== void 0) sb.winterConfig.afterRound = __srvCtx.clamp(Math.round(Number(wc.afterRound) || 18), 1, 29);
    if (wc.durationDays !== void 0) sb.winterConfig.durationDays = __srvCtx.clamp(Math.round(Number(wc.durationDays) || 76), 1, 240);
  }
  if (req.body?.summerConfig && typeof req.body.summerConfig === "object") {
    const sc = req.body.summerConfig;
    if (sc.enabled !== void 0) sb.summerConfig.enabled = !!sc.enabled;
    if (sc.afterRound !== void 0) sb.summerConfig.afterRound = __srvCtx.clamp(Math.round(Number(sc.afterRound) || 30), 1, 30);
    if (sc.durationDays !== void 0) sb.summerConfig.durationDays = __srvCtx.clamp(Math.round(Number(sc.durationDays) || 38), 1, 240);
  }
  const hasScheduleEdit = !!(req.body?.winterConfig || req.body?.summerConfig);
  if (hasScheduleEdit) {
    if (req.body?.rescheduleFixtures !== false) {
      __srvCtx.rescheduleSeasonByBreakConfig(__srvCtx.S());
    } else {
      __srvCtx.syncInternationalBreaksFromSeasonConfig(__srvCtx.S());
    }
    __srvCtx.invalidateAgg();
  }
  __srvCtx.save("settings");
  if (sb.autoStart) maybeAutoStartSeasonBreak();
  res.json({
    ok: 1,
    seasonBreak: getSeasonBreakState({ includeRounds: true }),
    breaks: __srvCtx.db.internationalBreaks
  });
});
}
