// @ts-nocheck
// Logo/color helpers, league regulations, legionnaires, staff defaults, match/sub/VAR/tie-breaker formats & match ratings
// Extracted from server.ts (44 top-level statements).

import { isManagedBundledLogo, lookupExactOfficialLogo, resolveOfficialLogo } from "./src/logos.ts";
import fs3 from "fs";
import path3 from "path";

export function registerCoreConfigModule(__srvCtx: any) {
  Object.defineProperties(__srvCtx, {
    MIN_MATCH_PLAYERS: { enumerable: true, configurable: true, get: () => MIN_MATCH_PLAYERS },
    STAFF_ROLES: { enumerable: true, configurable: true, get: () => STAFF_ROLES },
    SUB_COND_LABELS: { enumerable: true, configurable: true, get: () => SUB_COND_LABELS },
    buildMatchFormatPeriods: { enumerable: true, configurable: true, get: () => buildMatchFormatPeriods },
    computeMatchRatings: { enumerable: true, configurable: true, get: () => computeMatchRatings },
    computeMatchRatingsWithAI: { enumerable: true, configurable: true, get: () => computeMatchRatingsWithAI },
    ensureFreeAgentStaffPool: { enumerable: true, configurable: true, get: () => ensureFreeAgentStaffPool },
    generateClubStaff: { enumerable: true, configurable: true, get: () => generateClubStaff },
    getAllInitialStaff: { enumerable: true, configurable: true, get: () => getAllInitialStaff },
    getFixtureLegionLimit: { enumerable: true, configurable: true, get: () => getFixtureLegionLimit },
    getLegionnaireStatus: { enumerable: true, configurable: true, get: () => getLegionnaireStatus },
    getRplLegionLimit: { enumerable: true, configurable: true, get: () => getRplLegionLimit },
    getSeasonRegulations: { enumerable: true, configurable: true, get: () => getSeasonRegulations },
    getTeamCoach: { enumerable: true, configurable: true, get: () => getTeamCoach },
    getTeamColors: { enumerable: true, configurable: true, get: () => getTeamColors },
    getTeamLogo: { enumerable: true, configurable: true, get: () => getTeamLogo },
    getTeamZoneClass: { enumerable: true, configurable: true, get: () => getTeamZoneClass },
    isCtxPidLegionnaire: { enumerable: true, configurable: true, get: () => isCtxPidLegionnaire },
    isLegionnaire: { enumerable: true, configurable: true, get: () => isLegionnaire },
    mergeMatchRatingsResult: { enumerable: true, configurable: true, get: () => mergeMatchRatingsResult },
    normalizeMatchFormatCode: { enumerable: true, configurable: true, get: () => normalizeMatchFormatCode },
    normalizeSubFormatCode: { enumerable: true, configurable: true, get: () => normalizeSubFormatCode },
    normalizeTieBreakerMode: { enumerable: true, configurable: true, get: () => normalizeTieBreakerMode },
    normalizeVarMode: { enumerable: true, configurable: true, get: () => normalizeVarMode },
    parseExtraFormatCode: { enumerable: true, configurable: true, get: () => parseExtraFormatCode },
    resolveMatchFormat: { enumerable: true, configurable: true, get: () => resolveMatchFormat },
    resolveMatchSubRules: { enumerable: true, configurable: true, get: () => resolveMatchSubRules },
    resolveMatchTieBreakerRule: { enumerable: true, configurable: true, get: () => resolveMatchTieBreakerRule },
    resolveMatchVarRule: { enumerable: true, configurable: true, get: () => resolveMatchVarRule },
    resolveMinMatchPlayers: { enumerable: true, configurable: true, get: () => resolveMinMatchPlayers },
  });

function localLogoAssetExists(url: string | null | undefined): boolean {
  const s = String(url || "").trim();
  if (!s) return false;
  const normalized = s.startsWith("/public/") ? s.slice("/public".length) : s;
  if (!normalized.startsWith("/assets/aistudio/") && !normalized.startsWith("/logos/")) return true;
  const rel = normalized.slice(1);
  return fs3.existsSync(path3.join(__srvCtx.PUBLIC_ROOT_DIR, rel)) || fs3.existsSync(path3.join(__srvCtx.DIST_ROOT_DIR, rel));
}

function lookupExactOfficialClubLogo(rawKey: string): string {
  return lookupExactOfficialLogo(rawKey, localLogoAssetExists);
}

const _teamLogoMemo = new Map<string, string>();

function getTeamLogo(name: string | null | undefined, customLogo?: string | null, comp?: string | null): string {
  const rawCustom = customLogo && customLogo.trim() ? customLogo.trim() : "";
  if (!name && comp !== "national_u21") {
    return rawCustom && !isManagedBundledLogo(rawCustom) ? rawCustom : "";
  }
  const memoKey = !rawCustom ? `${String(name || "")}|${String(comp || "")}` : "";
  if (memoKey) {
    const cached = _teamLogoMemo.get(memoKey);
    if (cached !== undefined) return cached;
  }
  let resolved = resolveOfficialLogo(name, comp, localLogoAssetExists);
  if (!resolved && rawCustom && !isManagedBundledLogo(rawCustom)) resolved = rawCustom;
  if (memoKey) {
    if (_teamLogoMemo.size > 1500) _teamLogoMemo.clear();
    _teamLogoMemo.set(memoKey, resolved);
  }
  return resolved;
}

function getTeamColors(teamName) {
  const nm = String(teamName || "").toLowerCase();
  if (nm.includes("\u0437\u0435\u043D\u0438\u0442")) return { primary: "#1e88e5", secondary: "#ffffff" };
  if (nm.includes("\u0441\u043F\u0430\u0440\u0442\u0430\u043A")) return { primary: "#e53935", secondary: "#ffffff" };
  if (nm.includes("\u0446\u0441\u043A\u0430")) return { primary: "#c62828", secondary: "#1565c0" };
  if (nm.includes("\u043B\u043E\u043A\u043E\u043C\u043E\u0442\u0438\u0432")) return { primary: "#2e7d32", secondary: "#c62828" };
  if (nm.includes("\u0434\u0438\u043D\u0430\u043C\u043E")) return { primary: "#1976d2", secondary: "#ffffff" };
  if (nm.includes("\u043A\u0440\u0430\u0441\u043D\u043E\u0434\u0430\u0440")) return { primary: "#1b5e20", secondary: "#000000" };
  if (nm.includes("\u0440\u043E\u0441\u0442\u043E\u0432")) return { primary: "#fbc02d", secondary: "#0d47a1" };
  if (nm.includes("\u0440\u0443\u0431\u0438\u043D")) return { primary: "#b71c1c", secondary: "#2e7d32" };
  if (nm.includes("\u043A\u0440\u044B\u043B\u044C\u044F")) return { primary: "#42a5f5", secondary: "#ffffff" };
  if (nm.includes("\u0430\u0445\u043C\u0430\u0442")) return { primary: "#2e7d32", secondary: "#ffffff" };
  if (nm.includes("\u0441\u043E\u0447\u0438")) return { primary: "#0288d1", secondary: "#ffffff" };
  if (nm.includes("\u043F\u0430\u0440\u0438")) return { primary: "#1565c0", secondary: "#00bcd4" };
  if (nm.includes("\u0431\u0430\u043B\u0442\u0438\u043A\u0430")) return { primary: "#0d47a1", secondary: "#ffffff" };
  if (nm.includes("\u043E\u0440\u0435\u043D\u0431\u0443\u0440\u0433")) return { primary: "#1565c0", secondary: "#ffffff" };
  if (nm.includes("\u0430\u043A\u0440\u043E\u043D")) return { primary: "#d32f2f", secondary: "#000000" };
  if (nm.includes("\u0444\u0430\u043A\u0435\u043B")) return { primary: "#1565c0", secondary: "#ffffff" };
  return { primary: "#334155", secondary: "#94a3b8" };
}

var LEAGUE_REGULATIONS = {
  rpl: {
    name: "\u0420\u043E\u0441\u0441\u0438\u0439\u0441\u043A\u0430\u044F \u041F\u0440\u0435\u043C\u044C\u0435\u0440-\u041B\u0438\u0433\u0430",
    format: "16 \u043A\u043B\u0443\u0431\u043E\u0432, 30 \u0442\u0443\u0440\u043E\u0432 (\u0434\u0432\u0443\u0445\u043A\u0440\u0443\u0433\u043E\u0432\u043E\u0439 \u0442\u0443\u0440\u043D\u0438\u0440)",
    zones: [
      { pos: [1], label: "\u0427\u0435\u043C\u043F\u0438\u043E\u043D \u0420\u043E\u0441\u0441\u0438\u0438 / \u0417\u043E\u043B\u043E\u0442\u043E", color: "#eab308" },
      { pos: [13, 14], label: "\u0421\u0442\u044B\u043A\u043E\u0432\u044B\u0435 \u043C\u0430\u0442\u0447\u0438 \u0441 \u041F\u0435\u0440\u0432\u043E\u0439 \u043B\u0438\u0433\u043E\u0439", color: "#f97316" },
      { pos: [15, 16], label: "\u041F\u0440\u044F\u043C\u043E\u0439 \u0432\u044B\u043B\u0435\u0442 \u0432 \u041F\u0435\u0440\u0432\u0443\u044E \u043B\u0438\u0433\u0443", color: "#ef4444" }
    ],
    legionLimit: {
      inSquad: 12,
      onPitch: 7,
      desc: "Не более 12 легионеров в заявке, не более 7 одновременно на поле (2026/27: 12+7, 2027/28: 11+6, 2028/29+: 10+5). Граждане ЕАЭС не считаются легионерами.",
      label: "Лимит: 12+7 (12 в заявке / 7 на поле)"
    }
  },
  fnl: {
    name: "\u041F\u0435\u0440\u0432\u0430\u044F \u043B\u0438\u0433\u0430 (\u0424\u041D\u041B)",
    format: "18 \u043A\u043B\u0443\u0431\u043E\u0432, 34 \u0442\u0443\u0440\u0430",
    zones: [
      { pos: [1, 2], label: "\u041F\u0440\u044F\u043C\u043E\u0439 \u0432\u044B\u0445\u043E\u0434 \u0432 \u0420\u041F\u041B", color: "#22c55e" },
      { pos: [3, 4], label: "\u0421\u0442\u044B\u043A\u043E\u0432\u044B\u0435 \u043C\u0430\u0442\u0447\u0438 \u0437\u0430 \u0432\u044B\u0445\u043E\u0434 \u0432 \u0420\u041F\u041B", color: "#38bdf8" },
      { pos: [16, 17, 18], label: "\u0412\u044B\u043B\u0435\u0442 \u0432\u043E \u0412\u0442\u043E\u0440\u0443\u044E \u043B\u0438\u0433\u0443 \u0410", color: "#ef4444" }
    ],
    legionLimit: {
      inSquad: 4,
      onPitch: 4,
      desc: "\u041D\u0435 \u0431\u043E\u043B\u0435\u0435 4 \u043B\u0435\u0433\u0438\u043E\u043D\u0435\u0440\u043E\u0432 \u0432 \u0437\u0430\u044F\u0432\u043A\u0435 \u0438 \u043D\u0430 \u043F\u043E\u043B\u0435.",
      label: "\u041B\u0438\u043C\u0438\u0442: 4 \u0432 \u0437\u0430\u044F\u0432\u043A\u0435 / 4 \u043D\u0430 \u043F\u043E\u043B\u0435"
    }
  },
  cup: {
    name: "\u041A\u0443\u0431\u043E\u043A \u0420\u043E\u0441\u0441\u0438\u0438",
    format: "\u041F\u0443\u0442\u044C \u0420\u041F\u041B (\u0433\u0440\u0443\u043F\u043F\u044B) + \u041F\u0443\u0442\u044C \u0420\u0435\u0433\u0438\u043E\u043D\u043E\u0432 (\u043F\u043B\u0435\u0439-\u043E\u0444\u0444 \u043D\u0430 \u0432\u044B\u043B\u0435\u0442) + \u0421\u0443\u043F\u0435\u0440\u0444\u0438\u043D\u0430\u043B",
    legionLimit: {
      inSquad: 12,
      onPitch: 7,
      desc: "Лимит Кубка России: 12+7 в 2026/27, 11+6 в 2027/28, 10+5 в 2028/29+",
      label: "Лимит: 12+7"
    }
  },
  "2la": {
    name: "\u0412\u0442\u043E\u0440\u0430\u044F \u043B\u0438\u0433\u0430 \u0410",
    zones: []
  },
  "2lb": {
    name: "\u0412\u0442\u043E\u0440\u0430\u044F \u043B\u0438\u0433\u0430 \u0411",
    zones: []
  }
};

var EAEU_COUNTRIES = /* @__PURE__ */ new Set([
  "\u0440\u043E\u0441\u0441\u0438\u044F",
  "russia",
  "rus",
  "\u0431\u0435\u043B\u0430\u0440\u0443\u0441\u044C",
  "belarus",
  "blr",
  "\u043A\u0430\u0437\u0430\u0445\u0441\u0442\u0430\u043D",
  "kazakhstan",
  "kaz",
  "\u0430\u0440\u043C\u0435\u043D\u0438\u044F",
  "armenia",
  "arm",
  "\u043A\u044B\u0440\u0433\u044B\u0437\u0441\u0442\u0430\u043D",
  "kyrgyzstan",
  "kgz"
]);

function isLegionnaire(player2) {
  if (!player2) return false;
  const nation = String(player2.nation || player2.nationality || player2.country || "\u0420\u043E\u0441\u0441\u0438\u044F").trim().toLowerCase();
  return !EAEU_COUNTRIES.has(nation);
}

function getLegionnaireStatus(player2) {
  if (!player2) return "local";
  const nation = String(player2.nation || player2.nationality || player2.country || "\u0420\u043E\u0441\u0441\u0438\u044F").trim().toLowerCase();
  if (nation === "\u0440\u043E\u0441\u0441\u0438\u044F" || nation === "russia" || nation === "rus") return "local";
  if (EAEU_COUNTRIES.has(nation)) return "eaue";
  return "legionnaire";
}

function getRplLegionLimit(season) {
  const startYear = parseInt(String(season || "2026/27").slice(0, 4), 10) || 2026;
  if (startYear >= 2028) {
    return {
      inSquad: 10,
      onPitch: 5,
      desc: "Лимит: 10 в заявке / 5 на поле",
      label: "10+5"
    };
  }
  if (startYear === 2027) {
    return {
      inSquad: 11,
      onPitch: 6,
      desc: "Лимит: 11 в заявке / 6 на поле",
      label: "11+6"
    };
  }
  return {
    inSquad: 12,
    onPitch: 7,
    desc: "Лимит: 12 в заявке / 7 на поле",
    label: "12+7"
  };
}

function getSeasonRegulations(season) {
  const lim = getRplLegionLimit(season);
  return {
    ...LEAGUE_REGULATIONS,
    rpl: {
      ...LEAGUE_REGULATIONS.rpl,
      legionLimit: {
        inSquad: lim.inSquad,
        onPitch: lim.onPitch,
        desc: `Не более ${lim.inSquad} легионеров в заявке, не более ${lim.onPitch} одновременно на поле (сезон ${season || "2026/27"}: ${lim.label}). Граждане ЕАЭС не считаются легионерами.`,
        label: `Лимит: ${lim.label} (${lim.inSquad} в заявке / ${lim.onPitch} на поле)`
      }
    },
    cup: {
      ...LEAGUE_REGULATIONS.cup,
      legionLimit: {
        inSquad: lim.inSquad,
        onPitch: lim.onPitch,
        desc: `Лимит Кубка России на сезон ${season || "2026/27"}: ${lim.label}`,
        label: `Лимит: ${lim.label}`
      }
    }
  };
}

function getTeamZoneClass(comp, pos, total) {
  if (comp === "rpl") {
    if (pos === 1) return { zoneClass: "zone-gold", badgeLabel: "Чемпион", tooltip: "1 место: Чемпион России" };
    if (pos >= 15) return { zoneClass: "zone-bad", badgeLabel: "Вылет в Первую лигу", tooltip: "15-16 места: Прямой вылет" };
    if (pos >= 13 && pos <= 14) return { zoneClass: "zone-playoff", badgeLabel: "Стыки с ФНЛ", tooltip: "13-14 места: Переходные матчи" };
  } else if (comp === "fnl") {
    if (pos <= 2) return { zoneClass: "zone-top", badgeLabel: "В РПЛ", tooltip: "1-2 места: Прямой выход в Премьер-Лигу (зелёная зона)" };
    if (pos <= 4) return { zoneClass: "zone-playoff", badgeLabel: "Стыки в РПЛ", tooltip: "3-4 места: Стыковые матчи за выход в РПЛ" };
    if (pos >= 16 || (total && pos >= total - 2)) return { zoneClass: "zone-bad", badgeLabel: "Вылет во Вторую лигу", tooltip: "16-18 места: Вылет во 2-ю лигу" };
  } else if (comp === "2la_gold") {
    if (pos <= 2) return { zoneClass: "zone-top", badgeLabel: "В 1-ю лигу", tooltip: "1-2 места: Прямой выход в Первую лигу" };
    if (pos === 3) return { zoneClass: "zone-playoff", badgeLabel: "Стыки", tooltip: "3 место: Стыковой матч" };
    if (pos >= 7) return { zoneClass: "zone-bad", badgeLabel: "В Серебро", tooltip: "7-10 места: Ротация в «Серебро»" };
  } else if (comp === "2la_silver") {
    if (pos <= 4) return { zoneClass: "zone-top", badgeLabel: "В Золото", tooltip: "1-4 места: Повышение в «Золото»" };
    if (pos >= 7) return { zoneClass: "zone-bad", badgeLabel: "Во 2-ю лигу Б", tooltip: "7-10 места: Вылет во Вторую лигу Б" };
  } else if (comp && comp.startsWith("2lb")) {
    if (pos === 1) return { zoneClass: "zone-top", badgeLabel: "В «А»", tooltip: "1 место: Прямой выход в Серебро" };
    if (pos >= total) return { zoneClass: "zone-bad", badgeLabel: "3-я лига", tooltip: "Аутсайдер: Зона вылета" };
  } else if (comp === "media") {
    if (pos <= 4) return { zoneClass: "zone-top", badgeLabel: "1/2 финала", tooltip: "1-4 места: 1/2 финала плей-офф" };
    if (pos <= 8) return { zoneClass: "zone-playoff", badgeLabel: "Стыки", tooltip: "5-8 места: Квалификационные стыки" };
  }
  return { zoneClass: "", badgeLabel: "", tooltip: "" };
}

var STAFF_ROLES = {
  head: { title: "\u0413\u043B\u0430\u0432\u043D\u044B\u0439 \u0442\u0440\u0435\u043D\u0435\u0440", desc: "\u041E\u043F\u0440\u0435\u0434\u0435\u043B\u044F\u0435\u0442 \u0442\u0430\u043A\u0442\u0438\u043A\u0443, \u0441\u043E\u0441\u0442\u0430\u0432 \u0438 \u0443\u043F\u0440\u0430\u0432\u043B\u044F\u0435\u0442 \u043A\u043E\u043C\u0430\u043D\u0434\u043E\u0439 \u0432\u043E \u0432\u0440\u0435\u043C\u044F \u043C\u0430\u0442\u0447\u0430" },
  assistant: { title: "\u0410\u0441\u0441\u0438\u0441\u0442\u0435\u043D\u0442 \u0442\u0440\u0435\u043D\u0435\u0440\u0430", desc: "\u041F\u043E\u043C\u043E\u0433\u0430\u0435\u0442 \u0433\u043B\u0430\u0432\u043D\u043E\u043C\u0443 \u0442\u0440\u0435\u043D\u0435\u0440\u0443 \u0432 \u0442\u0430\u043A\u0442\u0438\u0447\u0435\u0441\u043A\u043E\u0439 \u043F\u043E\u0434\u0433\u043E\u0442\u043E\u0432\u043A\u0435" },
  gk: { title: "\u0422\u0440\u0435\u043D\u0435\u0440 \u0432\u0440\u0430\u0442\u0430\u0440\u0435\u0439", desc: "\u041E\u0442\u0432\u0435\u0447\u0430\u0435\u0442 \u0437\u0430 \u043F\u043E\u0434\u0433\u043E\u0442\u043E\u0432\u043A\u0443 \u0433\u043E\u043B\u043A\u0438\u043F\u0435\u0440\u043E\u0432 \u0438 \u0440\u0435\u0430\u043A\u0446\u0438\u044E \u043D\u0430 \u0441\u0442\u0430\u043D\u0434\u0430\u0440\u0442\u0430\u0445" },
  fitness: { title: "\u0422\u0440\u0435\u043D\u0435\u0440 \u043F\u043E \u0444\u0438\u0437\u043F\u043E\u0434\u0433\u043E\u0442\u043E\u0432\u043A\u0435", desc: "\u0421\u043D\u0438\u0436\u0430\u0435\u0442 \u0443\u0442\u043E\u043C\u043B\u044F\u0435\u043C\u043E\u0441\u0442\u044C \u0438\u0433\u0440\u043E\u043A\u043E\u0432 \u0438 \u0442\u0440\u0430\u0432\u043C\u0430\u0442\u0438\u0437\u043C" },
  set_pieces: { title: "Тренер по стандартам", desc: "Отработка угловых, штрафных ударов и тактики при стандартных положениях" },
  attack: { title: "Тренер по атаке", desc: "Индивидуальная работа с нападающими, завершение атак и игра в штрафной" },
  doctor: { title: "\u0413\u043B\u0430\u0432\u043D\u044B\u0439 \u0432\u0440\u0430\u0447", desc: "\u0414\u0438\u0430\u0433\u043D\u043E\u0441\u0442\u0438\u043A\u0430 \u0442\u0440\u0430\u0432\u043C \u0438 \u0443\u0441\u043A\u043E\u0440\u0435\u043D\u0438\u0435 \u0440\u0435\u0430\u0431\u0438\u043B\u0438\u0442\u0430\u0446\u0438\u0438 \u0438\u0433\u0440\u043E\u043A\u043E\u0432" },
  analyst: { title: "\u0410\u043D\u0430\u043B\u0438\u0442\u0438\u043A", desc: "\u0421\u0431\u043E\u0440 \u0434\u0430\u043D\u043D\u044B\u0445 \u043F\u043E \u0441\u043E\u043F\u0435\u0440\u043D\u0438\u043A\u0430\u043C \u0438 xG \u0441\u0442\u0430\u0442\u0438\u0441\u0442\u0438\u043A\u0430" },
  scout: { title: "\u0421\u043A\u0430\u0443\u0442\u0438\u043D\u0433", desc: "\u041F\u043E\u0438\u0441\u043A \u0442\u0430\u043B\u0430\u043D\u0442\u043E\u0432 \u043D\u0430 \u0442\u0440\u0430\u043D\u0441\u0444\u0435\u0440\u043D\u043E\u043C \u0440\u044B\u043D\u043A\u0435" }
};

var DEFAULT_COACHES = {
  "сборная россии u21": { name: "Иван Шабаров", formation: "4-3-3", favoriteFormation: "4-3-3", style: "Системный и атакующий футбол", temperament: "Уравновешенный", quote: "Развитие молодых игроков и смелая комбинационная игра — наш главный ориентир.", age: 46, nationality: "Россия" },
  "россия u21": { name: "Иван Шабаров", formation: "4-3-3", favoriteFormation: "4-3-3", style: "Системный и атакующий футбол", temperament: "Уравновешенный", quote: "Развитие молодых игроков и смелая комбинационная игра — наш главный ориентир.", age: 46, nationality: "Россия" },
  "сборная россии": { name: "Валерий Карпин", formation: "4-3-3", favoriteFormation: "4-3-3", style: "Интенсивный прессинг и выход через пас", temperament: "Харизматичный", quote: "Играем смело, не боимся ошибаться под прессингом.", age: 57, nationality: "Россия" },
  "кндр": { name: "Син Ён Нам", formation: "4-4-2", favoriteFormation: "4-4-2", style: "Жёсткая дисциплина и контратаки", temperament: "Строгий", quote: "Выдержка, коллективная дисциплина и самоотдача до последней секунды — основа нашей команды.", age: 48, nationality: "КНДР" },
  "северная корея": { name: "Син Ён Нам", formation: "4-4-2", favoriteFormation: "4-4-2", style: "Жёсткая дисциплина и контратаки", temperament: "Строгий", quote: "Выдержка, коллективная дисциплина и самоотдача до последней секунды — основа нашей команды.", age: 48, nationality: "КНДР" },
  "япония": { name: "Хадзимэ Мориясу", formation: "4-2-3-1", favoriteFormation: "4-2-3-1", style: "Высокая интенсивность и быстрый прессинг", temperament: "Аналитический", quote: "Мы стремимся навязать высокий темп и доминировать за счёт скорости и взаимодействия.", age: 57, nationality: "Япония" },
  "китай": { name: "Бранко Иванкович", formation: "4-4-2", favoriteFormation: "4-4-2", style: "Прагматичная организация и компактность", temperament: "Опытный", quote: "Опыт и строгая тактическая структура позволяют бороться с любым соперником.", age: 72, nationality: "Хорватия" },
  "\u0437\u0435\u043D\u0438\u0442": { name: "\u0421\u0435\u0440\u0433\u0435\u0439 \u0421\u0435\u043C\u0430\u043A", formation: "4-3-3", favoriteFormation: "4-3-3", style: "\u0410\u0442\u0430\u043A\u0443\u044E\u0449\u0438\u0439 \u043A\u043E\u043D\u0442\u0440\u043E\u043B\u044C", temperament: "\u0421\u0434\u0435\u0440\u0436\u0430\u043D\u043D\u044B\u0439", quote: "\u0413\u043B\u0430\u0432\u043D\u043E\u0435 \u2014 \u0440\u0435\u0437\u0443\u043B\u044C\u0442\u0430\u0442 \u0438 \u0434\u0438\u0441\u0446\u0438\u043F\u043B\u0438\u043D\u0430 \u043D\u0430 \u043A\u0430\u0436\u0434\u043E\u043C \u0443\u0447\u0430\u0441\u0442\u043A\u0435 \u043F\u043E\u043B\u044F." },
  "\u0441\u043F\u0430\u0440\u0442\u0430\u043A": { name: "\u0414\u0435\u044F\u043D \u0421\u0442\u0430\u043D\u043A\u043E\u0432\u0438\u0447", formation: "4-2-3-1", favoriteFormation: "4-2-3-1", style: "\u0412\u044B\u0441\u043E\u043A\u0438\u0439 \u043F\u0440\u0435\u0441\u0441\u0438\u043D\u0433", temperament: "\u042D\u043C\u043E\u0446\u0438\u043E\u043D\u0430\u043B\u044C\u043D\u044B\u0439", quote: "\u0421\u043F\u0430\u0440\u0442\u0430\u043A \u0434\u043E\u043B\u0436\u0435\u043D \u0432\u0441\u0435\u0433\u0434\u0430 \u0431\u0438\u0442\u044C\u0441\u044F \u0437\u0430 \u043F\u0435\u0440\u0432\u043E\u0435 \u043C\u0435\u0441\u0442\u043E \u0441 \u0433\u043E\u0440\u044F\u0449\u0438\u043C \u0441\u0435\u0440\u0434\u0446\u0435\u043C." },
  "\u0446\u0441\u043A\u0430": { name: "\u041C\u0430\u0440\u043A\u043E \u041D\u0438\u043A\u043E\u043B\u0438\u0447", formation: "3-4-2-1", favoriteFormation: "3-4-2-1", style: "\u041E\u0440\u0433\u0430\u043D\u0438\u0437\u043E\u0432\u0430\u043D\u043D\u044B\u0439 \u0431\u0430\u043B\u0430\u043D\u0441", temperament: "\u041F\u0440\u0430\u0433\u043C\u0430\u0442\u0438\u0447\u043D\u044B\u0439", quote: "\u041F\u043E\u0440\u044F\u0434\u043E\u043A \u0431\u044C\u0451\u0442 \u043A\u043B\u0430\u0441\u0441, \u0435\u0441\u043B\u0438 \u043A\u0430\u0436\u0434\u044B\u0439 \u043E\u0442\u0434\u0430\u0451\u0442\u0441\u044F \u043D\u0430 \u0441\u0442\u043E \u043F\u0440\u043E\u0446\u0435\u043D\u0442\u043E\u0432." },
  "\u043B\u043E\u043A\u043E\u043C\u043E\u0442\u0438\u0432": { name: "\u041C\u0438\u0445\u0430\u0438\u043B \u0413\u0430\u043B\u0430\u043A\u0442\u0438\u043E\u043D\u043E\u0432", formation: "4-2-3-1", favoriteFormation: "4-2-3-1", style: "\u0411\u044B\u0441\u0442\u0440\u044B\u0435 \u0444\u043B\u0430\u043D\u0433\u043E\u0432\u044B\u0435 \u0430\u0442\u0430\u043A\u0438", temperament: "\u0410\u043D\u0430\u043B\u0438\u0442\u0438\u0447\u0435\u0441\u043A\u0438\u0439", quote: "\u0414\u043E\u0432\u0435\u0440\u044F\u0435\u043C \u043C\u043E\u043B\u043E\u0434\u0451\u0436\u0438 \u0438 \u0440\u0430\u0437\u0432\u0438\u0432\u0430\u0435\u043C \u0441\u043A\u043E\u0440\u043E\u0441\u0442\u044C \u0432 \u043F\u0435\u0440\u0435\u0445\u043E\u0434\u043D\u044B\u0445 \u0444\u0430\u0437\u0430\u0445." },
  "\u0434\u0438\u043D\u0430\u043C\u043E \u043C\u043E\u0441\u043A\u0432\u0430": { name: "\u041C\u0430\u0440\u0446\u0435\u043B \u041B\u0438\u0447\u043A\u0430", formation: "4-3-3", favoriteFormation: "4-3-3", style: "\u0422\u043E\u0442\u0430\u043B\u044C\u043D\u044B\u0439 \u0430\u0442\u0430\u043A\u0443\u044E\u0449\u0438\u0439 \u0444\u0443\u0442\u0431\u043E\u043B", temperament: "\u041E\u0442\u043A\u0440\u044B\u0442\u044B\u0439", quote: "\u0424\u0443\u0442\u0431\u043E\u043B \u0434\u043B\u044F \u0431\u043E\u043B\u0435\u043B\u044C\u0449\u0438\u043A\u043E\u0432: \u043B\u0443\u0447\u0448\u0435 \u0432\u044B\u0438\u0433\u0440\u0430\u0442\u044C 4:3, \u0447\u0435\u043C 1:0." },
  "\u043A\u0440\u0430\u0441\u043D\u043E\u0434\u0430\u0440": { name: "\u041C\u0443\u0440\u0430\u0434 \u041C\u0443\u0441\u0430\u0435\u0432", formation: "4-3-3", favoriteFormation: "4-3-3", style: "\u041A\u043E\u043C\u0431\u0438\u043D\u0430\u0446\u0438\u043E\u043D\u043D\u044B\u0439 \u0441\u0442\u0438\u043B\u044C", temperament: "\u0422\u0440\u0435\u0431\u043E\u0432\u0430\u0442\u0435\u043B\u044C\u043D\u044B\u0439", quote: "\u0410\u0442\u0430\u043A\u0443\u044E\u0449\u0430\u044F \u0444\u0438\u043B\u043E\u0441\u043E\u0444\u0438\u044F \u043A\u043B\u0443\u0431\u0430 \u043D\u0435\u0438\u0437\u043C\u0435\u043D\u043D\u0430." },
  "\u0440\u043E\u0441\u0442\u043E\u0432": { name: "\u0412\u0430\u043B\u0435\u0440\u0438\u0439 \u041A\u0430\u0440\u043F\u0438\u043D", formation: "4-3-3", favoriteFormation: "4-3-3", style: "\u0412\u044B\u0445\u043E\u0434 \u0438\u0437 \u043E\u0431\u043E\u0440\u043E\u043D\u044B \u0447\u0435\u0440\u0435\u0437 \u043F\u0430\u0441", temperament: "\u0425\u0430\u0440\u0438\u0437\u043C\u0430\u0442\u0438\u0447\u043D\u044B\u0439", quote: "\u0418\u0433\u0440\u0430\u0435\u043C \u0441\u043C\u0435\u043B\u043E, \u043D\u0435 \u0431\u043E\u0438\u043C\u0441\u044F \u043E\u0448\u0438\u0431\u0430\u0442\u044C\u0441\u044F \u043F\u043E\u0434 \u043F\u0440\u0435\u0441\u0441\u0438\u043D\u0433\u043E\u043C." },
  "\u0440\u0443\u0431\u0438\u043D": { name: "\u0420\u0430\u0448\u0438\u0434 \u0420\u0430\u0445\u0438\u043C\u043E\u0432", formation: "3-5-2", favoriteFormation: "3-5-2", style: "\u041F\u043B\u043E\u0442\u043D\u0430\u044F \u043E\u0431\u043E\u0440\u043E\u043D\u0430 \u0438 \u043A\u043E\u043D\u0442\u0440\u0430\u0442\u0430\u043A\u0438", temperament: "\u0421\u0442\u0440\u043E\u0433\u0438\u0439", quote: "\u041D\u0430\u0434\u0451\u0436\u043D\u043E\u0441\u0442\u044C \u0441\u0437\u0430\u0434\u0438 \u2014 \u0444\u0443\u043D\u0434\u0430\u043C\u0435\u043D\u0442 \u043B\u044E\u0431\u044B\u0445 \u043F\u043E\u0431\u0435\u0434." }
};

function getTeamCoach(name, comp) {
  const nm = String(name || "").toLowerCase().replace(/ё/g, "е");
  const entries = Object.entries(DEFAULT_COACHES).sort((a, b) => b[0].length - a[0].length);
  for (const [k, c] of entries) {
    if (nm.includes(k) || (nm.length >= 4 && k.includes(nm))) {
      return {
        id: `coach_${k}`,
        name: c.name || "\u0413\u043B\u0430\u0432\u043D\u044B\u0439 \u0442\u0440\u0435\u043D\u0435\u0440",
        club: name,
        clubName: name,
        comp: comp || "rpl",
        tactic: c.style || "\u0421\u0431\u0430\u043B\u0430\u043D\u0441\u0438\u0440\u043E\u0432\u0430\u043D\u043D\u0430\u044F",
        styleTitle: c.style || "\u0421\u0431\u0430\u043B\u0430\u043D\u0441\u0438\u0440\u043E\u0432\u0430\u043D\u043D\u0430\u044F",
        formation: c.formation || "4-3-3",
        favoriteFormation: c.favoriteFormation || "4-3-3",
        temperament: c.temperament || "\u0421\u043F\u043E\u043A\u043E\u0439\u043D\u044B\u0439",
        quote: c.quote || "\u041C\u044B \u0432\u044B\u0445\u043E\u0434\u0438\u043C \u043F\u043E\u0431\u0435\u0436\u0434\u0430\u0442\u044C \u0432 \u043A\u0430\u0436\u0434\u043E\u043C \u043C\u0430\u0442\u0447\u0435.",
        nationality: c.nationality || "\u0420\u043E\u0441\u0441\u0438\u044F",
        age: c.age || 48,
        reputation: 80,
        salary: 12e6
      };
    }
  }
  return {
    id: `coach_${Date.now()}_${Math.floor(Math.random() * 1e3)}`,
    name: "\u0413\u043B\u0430\u0432\u043D\u044B\u0439 \u0442\u0440\u0435\u043D\u0435\u0440",
    club: name,
    clubName: name,
    comp: comp || "rpl",
    tactic: "\u0421\u0431\u0430\u043B\u0430\u043D\u0441\u0438\u0440\u043E\u0432\u0430\u043D\u043D\u0430\u044F",
    formation: "4-4-2",
    favoriteFormation: "4-4-2",
    temperament: "\u0423\u0440\u0430\u0432\u043D\u043E\u0432\u0435\u0448\u0435\u043D\u043D\u044B\u0439",
    quote: "\u0420\u0430\u0431\u043E\u0442\u0430\u0435\u043C \u043D\u0430 \u0442\u0440\u0435\u043D\u0438\u0440\u043E\u0432\u043A\u0430\u0445, \u0447\u0442\u043E\u0431\u044B \u0440\u0430\u0434\u043E\u0432\u0430\u0442\u044C \u0444\u0430\u043D\u0430\u0442\u043E\u0432.",
    reputation: 65,
    salary: 5e6
  };
}

var FIRST_NAMES = ["\u0410\u043B\u0435\u043A\u0441\u0430\u043D\u0434\u0440", "\u0421\u0435\u0440\u0433\u0435\u0439", "\u041C\u0438\u0445\u0430\u0438\u043B", "\u0414\u043C\u0438\u0442\u0440\u0438\u0439", "\u0410\u043D\u0434\u0440\u0435\u0439", "\u0410\u043B\u0435\u043A\u0441\u0435\u0439", "\u0412\u043B\u0430\u0434\u0438\u043C\u0438\u0440", "\u0418\u0433\u043E\u0440\u044C", "\u041E\u043B\u0435\u0433", "\u041F\u0430\u0432\u0435\u043B"];

var LAST_NAMES = ["\u0418\u0432\u0430\u043D\u043E\u0432", "\u0421\u043C\u0438\u0440\u043D\u043E\u0432", "\u041A\u0443\u0437\u043D\u0435\u0446\u043E\u0432", "\u041F\u043E\u043F\u043E\u0432", "\u0412\u0430\u0441\u0438\u043B\u044C\u0435\u0432", "\u041F\u0435\u0442\u0440\u043E\u0432", "\u0421\u043E\u043A\u043E\u043B\u043E\u0432", "\u041C\u0438\u0445\u0430\u0439\u043B\u043E\u0432", "\u041D\u043E\u0432\u0438\u043A\u043E\u0432", "\u0424\u0435\u0434\u043E\u0440\u043E\u0432"];

function randomName() {
  const fn = FIRST_NAMES[Math.floor(Math.random() * FIRST_NAMES.length)];
  const ln = LAST_NAMES[Math.floor(Math.random() * LAST_NAMES.length)];
  return `${fn} ${ln}`;
}

function generateClubStaff(team2) {
  const tid = team2.id || team2;
  const tName = team2.name || "\u041A\u043B\u0443\u0431";
  const roles = ["head", "assistant", "gk", "fitness", "doctor"];
  const coach = getTeamCoach(tName, team2.comp);
  return roles.map((role) => {
    const isHead = role === "head";
    return {
      id: `staff_${tid}_${role}`,
      teamId: tid,
      teamName: tName,
      name: isHead ? coach.name : randomName(),
      role,
      roleTitle: STAFF_ROLES[role]?.title || role,
      specialty: STAFF_ROLES[role]?.desc || "",
      salary: isHead ? 8e6 : 25e5,
      reputation: isHead ? (Number(coach.reputation) || 80) : 65,
      age: isHead ? (Number(coach.age) || 48) : Math.floor(35 + Math.random() * 25),
      nationality: isHead ? (coach.nationality || "\u0420\u043E\u0441\u0441\u0438\u044F") : "\u0420\u043E\u0441\u0441\u0438\u044F",
      ...(isHead ? {
        style: coach.tactic || "",
        styleTitle: coach.styleTitle || coach.tactic || "",
        favoriteFormation: coach.favoriteFormation || coach.formation || "4-3-3",
        temperament: coach.temperament || "",
        quote: coach.quote || ""
      } : {}),
      brief: STAFF_ROLES[role]?.desc || "",
      pending: false
    };
  });
}

var FREE_AGENT_STAFF_SEED = [
  {
    id: "staff_free_cherchesov",
    name: "Станислав Черчесов",
    role: "head",
    age: 62,
    nationality: "Россия",
    reputation: 82,
    salary: 9e6,
    style: "Жёсткая вертикаль и дисциплина",
    styleTitle: "Жёсткая вертикаль и дисциплина",
    favoriteFormation: "4-2-3-1",
    temperament: "Строгий и авторитетный",
    formerClub: "Сборная Казахстана",
    quote: "Дисциплина в обороне и физическая готовность решают исход тяжёлых матчей.",
  },
  {
    id: "staff_free_fedotov",
    name: "Владимир Федотов",
    role: "head",
    age: 59,
    nationality: "Россия",
    reputation: 79,
    salary: 7e6,
    style: "Интенсивный 3-4-2-1 и фланговое давление",
    styleTitle: "Интенсивный 3-4-2-1 и фланговое давление",
    favoriteFormation: "3-4-2-1",
    temperament: "Требовательный и спокойный",
    formerClub: "ЦСКА",
    quote: "Команда должна работать на высокой интенсивности с первой до девяностой минуты.",
  },
  {
    id: "staff_free_karpin_reserve",
    name: "Игорь Шалимов",
    role: "head",
    age: 57,
    nationality: "Россия",
    reputation: 72,
    salary: 45e5,
    style: "Контроль мяча и выход через короткий пас",
    styleTitle: "Контроль мяча и выход через короткий пас",
    favoriteFormation: "4-3-3",
    temperament: "Эмоциональный и открытый",
    formerClub: "Урал",
    quote: "Не бойтесь играть в футбол даже под давлением таблицы.",
  },
  {
    id: "staff_free_tashuev",
    name: "Сергей Ташуев",
    role: "head",
    age: 67,
    nationality: "Россия",
    reputation: 71,
    salary: 4e6,
    style: "Комбинационный прессинг",
    styleTitle: "Комбинационный прессинг",
    favoriteFormation: "4-2-3-1",
    temperament: "Харизматичный и принципиальный",
    formerClub: "Факел",
    quote: "Смелый высокий отбор превращает любую команду в неудобного соперника.",
  },
  {
    id: "staff_free_goncharenko",
    name: "Виктор Ганчаренко",
    role: "head",
    age: 48,
    nationality: "Беларусь",
    reputation: 78,
    salary: 65e5,
    style: "Гибкая тактическая структура",
    styleTitle: "Гибкая тактическая структура",
    favoriteFormation: "3-5-2",
    temperament: "Вдумчивый и эмоциональный",
    formerClub: "Пари НН",
    quote: "Системность и развитие молодых игроков дают стабильный прогресс.",
  },
  {
    id: "staff_free_ignashevich",
    name: "Сергей Игнашевич",
    role: "head",
    age: 46,
    nationality: "Россия",
    reputation: 73,
    salary: 48e5,
    style: "Компактная тройка защитников и быстрый переход",
    styleTitle: "Компактная тройка защитников и быстрый переход",
    favoriteFormation: "3-4-3",
    temperament: "Хладнокровный и расчётливый",
    formerClub: "Балтика",
    quote: "Порядок в штрафной и смелые стандарты вытаскивают даже самые сложные выезды.",
  },
  {
    id: "staff_free_asst_1",
    name: "Олег Фоменко",
    role: "assistant",
    age: 53,
    nationality: "Россия",
    reputation: 70,
    salary: 22e5,
    formerClub: "Краснодар",
  },
  {
    id: "staff_free_gk_1",
    name: "Виталий Кафанов",
    role: "gk",
    age: 66,
    nationality: "Россия",
    reputation: 84,
    salary: 3e6,
    formerClub: "Ростов",
  },
  {
    id: "staff_free_fit_1",
    name: "Паулино Гранеро",
    role: "fitness",
    age: 56,
    nationality: "Испания",
    reputation: 80,
    salary: 28e5,
    formerClub: "ЦСКА",
  },
  {
    id: "staff_free_doc_1",
    name: "Эдуард Безуглов",
    role: "doctor",
    age: 44,
    nationality: "Россия",
    reputation: 83,
    salary: 28e5,
    formerClub: "ЦСКА",
  },
];

function ensureFreeAgentStaffPool(db: any): number {
  if (!db || db.settings?.noAutoStaff) return 0;
  if (!Array.isArray(db.staff)) db.staff = [];
  const freeHeadsCount = db.staff.filter((m: any) => m && (!m.teamId || m.freeAgent) && m.freeAgent !== false && m.role === "head").length;
  if (freeHeadsCount > 0) return 0;
  const existingIds = new Set(db.staff.map((m: any) => String(m?.id || "")));
  const existingNames = new Set(db.staff.map((m: any) => String(m?.name || "").toLowerCase()));
  let added = 0;
  for (const tpl of FREE_AGENT_STAFF_SEED) {
    if (existingIds.has(tpl.id) || existingNames.has(tpl.name.toLowerCase())) continue;
    const roleMeta = STAFF_ROLES[tpl.role] || { title: tpl.role, desc: "" };
    db.staff.push({
      ...tpl,
      teamId: null,
      teamName: "",
      freeAgent: true,
      roleTitle: roleMeta.title,
      specialty: roleMeta.desc,
      brief: roleMeta.desc,
      pending: false,
    });
    added++;
  }
  return added;
}

function getAllInitialStaff(teams) {
  const staff = [];
  for (const t of teams || []) {
    staff.push(...generateClubStaff(t));
  }
  return staff;
}

var SUB_COND_LABELS: Record<string, string> = {
  always: "при любом счёте",
  winning: "если ведём в счёте",
  losing: "если проигрываем",
  drawing: "при ничейном счёте",
  not_winning: "если не ведём (ничья/проигрыш)",
  tired: "при усталости игрока"
};

var MIN_MATCH_PLAYERS = 11;

function resolveMinMatchPlayers(f?: any): number {
  return f?.noRestrictions ? 1 : MIN_MATCH_PLAYERS;
}

function getFixtureLegionLimit(f: any, tid?: string) {
  if (!f || f.noRestrictions || __srvCtx.isIntraSquad(f) || f.comp === __srvCtx.FRIENDLY_COMP || f.comp === "friendly" || f.comp === "friendly_match" || f.comp === "national" || f.comp === "national_u21") return null;
  if (f.comp === "rpl" || f.comp === "fnl" || f.comp === "cup" || f.comp === "supercup" || (tid && (__srvCtx.team(tid)?.comp === "rpl" || __srvCtx.team(tid)?.comp === "fnl"))) {
    return getRplLegionLimit(f.season || __srvCtx.S());
  }
  return null;
}

function isCtxPidLegionnaire(ctx: any, pid: string): boolean {
  if (!pid) return false;
  if (ctx?.isLeg && typeof ctx.isLeg[pid] === "boolean") return ctx.isLeg[pid];
  const p = __srvCtx.player(pid);
  return p ? isLegionnaire(p) : false;
}

const SUB_FORMAT_PRESETS: Record<string, {
  mode: string;
  maxSubs: number | null;
  maxWindows: number | null;
  maxBench: number;
  label: string;
}> = {
  none: { mode: "none", maxSubs: 0, maxWindows: 0, maxBench: 12, label: "без замен" },
  "1_1": { mode: "1_1", maxSubs: 1, maxWindows: 1, maxBench: 12, label: "до 1 замены (1 окно)" },
  "2_2": { mode: "2_2", maxSubs: 2, maxWindows: 2, maxBench: 12, label: "до 2 замен (2 окна)" },
  "3_3": { mode: "3_3", maxSubs: 3, maxWindows: 3, maxBench: 12, label: "до 3 замен (3 окна)" },
  "4_3": { mode: "4_3", maxSubs: 4, maxWindows: 3, maxBench: 12, label: "до 4 замен (3 окна)" },
  standard: { mode: "standard", maxSubs: 5, maxWindows: 3, maxBench: 12, label: "до 5 замен в 3 окна" },
  "5_3": { mode: "standard", maxSubs: 5, maxWindows: 3, maxBench: 12, label: "до 5 замен в 3 окна" },
  "5_free": { mode: "5_free", maxSubs: 5, maxWindows: null, maxBench: 14, label: "до 5 замен (окна без ограничений)" },
  "6_3": { mode: "6_3", maxSubs: 6, maxWindows: 3, maxBench: 15, label: "до 6 замен в 3 окна" },
  "6_4": { mode: "6_4", maxSubs: 6, maxWindows: 4, maxBench: 15, label: "до 6 замен в 4 окна" },
  "7_4": { mode: "7_4", maxSubs: 7, maxWindows: 4, maxBench: 16, label: "до 7 замен в 4 окна" },
  "8_4": { mode: "8_4", maxSubs: 8, maxWindows: 4, maxBench: 17, label: "до 8 замен в 4 окна" },
  "9_5": { mode: "9_5", maxSubs: 9, maxWindows: 5, maxBench: 18, label: "до 9 замен в 5 окон" },
  "10_free": { mode: "10_free", maxSubs: 10, maxWindows: null, maxBench: 20, label: "до 10 замен (окна без ограничений)" },
  "11_free": { mode: "11_free", maxSubs: 11, maxWindows: null, maxBench: 22, label: "до 11 замен (окна без ограничений)" },
  "15_free": { mode: "15_free", maxSubs: 15, maxWindows: null, maxBench: 25, label: "до 15 замен (окна без ограничений)" },
  unlimited_3: { mode: "unlim_3", maxSubs: null, maxWindows: 3, maxBench: 25, label: "неограниченное количество замен (в 3 окна)" },
  unlim_3: { mode: "unlim_3", maxSubs: null, maxWindows: 3, maxBench: 25, label: "неограниченное количество замен (в 3 окна)" },
  unlimited: { mode: "unlimited", maxSubs: null, maxWindows: null, maxBench: 25, label: "неограниченное количество замен (окна без ограничений)" }
};

function parseSubFormatPair(code: string): { mode: string; maxSubs: number | null; maxWindows: number | null } | null {
  const s = String(code || "").trim().toLowerCase();
  if (!s || s === "auto") return null;
  if (SUB_FORMAT_PRESETS[s]) {
    const p = SUB_FORMAT_PRESETS[s];
    return { mode: p.mode, maxSubs: p.maxSubs, maxWindows: p.maxWindows };
  }
  const unlimWin = s.match(/^(?:unlim|unlimited)_(\d{1,2})$/);
  if (unlimWin) {
    const w = __srvCtx.clamp(Number(unlimWin[1]), 1, 30);
    return { mode: `unlim_${w}`, maxSubs: null, maxWindows: w };
  }
  if (/^(?:unlim|unlimited)_(?:free|unlim|unlimited)$/.test(s)) {
    return { mode: "unlimited", maxSubs: null, maxWindows: null };
  }
  const numFree = s.match(/^(\d{1,2})_(?:free|unlim|unlimited)$/);
  if (numFree) {
    const n = __srvCtx.clamp(Number(numFree[1]), 0, 30);
    if (n === 0) return { mode: "none", maxSubs: 0, maxWindows: 0 };
    return { mode: `${n}_free`, maxSubs: n, maxWindows: null };
  }
  const pair = s.match(/^(\d{1,2})_(\d{1,2})$/);
  if (pair) {
    const n = __srvCtx.clamp(Number(pair[1]), 0, 30);
    if (n === 0) return { mode: "none", maxSubs: 0, maxWindows: 0 };
    const w = __srvCtx.clamp(Number(pair[2]), 1, 30);
    if (n === 5 && w === 3) return { mode: "standard", maxSubs: 5, maxWindows: 3 };
    return { mode: `${n}_${w}`, maxSubs: n, maxWindows: w };
  }
  return null;
}

function normalizeSubFormatCode(raw: any): string {
  if (raw && typeof raw === "object") {
    if (raw.subUnlimited || raw.unlimitedSubs || raw.maxSubs === null) {
      if (raw.winUnlimited || raw.unlimitedWindows || raw.maxWindows === null || raw.maxWindows === undefined) return "unlimited";
      const w = __srvCtx.clamp(Math.round(Number(raw.maxWindows) || 3), 1, 30);
      return `unlim_${w}`;
    }
    const n = __srvCtx.clamp(Math.round(Number(raw.maxSubs ?? 5)), 0, 30);
    if (n === 0) return "none";
    if (raw.winUnlimited || raw.unlimitedWindows || raw.maxWindows === null) return `${n}_free`;
    const w = __srvCtx.clamp(Math.round(Number(raw.maxWindows ?? 3)), 1, 30);
    return n === 5 && w === 3 ? "standard" : `${n}_${w}`;
  }
  const s = String(raw || "").trim().toLowerCase();
  if (!s || s === "auto") return "auto";
  const parsed = parseSubFormatPair(s);
  return parsed ? parsed.mode : "auto";
}

function formatSubRulesLabel(maxSubs: number | null, maxWindows: number | null) {
  if (maxSubs === 0) return "без замен";
  const subsPart = maxSubs == null ? "неограниченное количество замен" : (maxSubs === 1 ? "до 1 замены" : `до ${maxSubs} замен`);
  if (maxSubs == null && maxWindows == null) return "неограниченное количество замен (окна без ограничений)";
  const winPart = maxWindows == null ? "окна без ограничений" : `в ${maxWindows} ${maxWindows === 1 ? "окно" : (maxWindows >= 2 && maxWindows <= 4 ? "окна" : "окон")}`;
  return `${subsPart} (${winPart})`;
}

function resolveMatchSubRules(target: any) {
  const makeRes = (mode: string, maxSubs: number | null, maxWindows: number | null, maxBench: number, isCustom: boolean, customLabel?: string) => {
    const label = customLabel || formatSubRulesLabel(maxSubs, maxWindows);
    const unlimitedSubs = maxSubs === null;
    const unlimitedWindows = maxWindows === null;
    const promptSummary = maxSubs === 0
      ? "ЗАМЕНЫ ЗАПРЕЩЕНЫ (0 замен в этом матче)."
      : `${label}${unlimitedWindows ? "" : " (перерыв в окно не считается)"}`;
    const computedBench = maxSubs == null
      ? Math.max(25, maxBench)
      : maxSubs === 0
        ? Math.max(12, maxBench)
        : __srvCtx.clamp(Math.max(maxBench, maxSubs > 5 ? maxSubs + 5 : 12), 12, 30);
    return {
      mode,
      maxSubs,
      maxWindows,
      maxBench: computedBench,
      autoBench: 9,
      unlimitedSubs,
      unlimitedWindows,
      isCustom,
      label,
      promptSummary
    };
  };
  const comp = String(target?.comp || "").trim().toLowerCase();
  const isFriendlyLike = comp === __srvCtx.FRIENDLY_COMP || comp === "friendly" || comp === "intra_squad" || !!target?.intraSquad || !!target?.friendlyId || (!comp && target && ("conditions" in target || "subFormat" in target || "friendlySubFormat" in target));
  if (!isFriendlyLike) {
    return makeRes("standard", 5, 3, 12, false, SUB_FORMAT_PRESETS.standard.label);
  }
  const explicit = normalizeSubFormatCode(target?.friendlySubFormat || target?.subFormat);
  if (explicit !== "auto") {
    const parsed = parseSubFormatPair(explicit);
    if (parsed) {
      const presetLabel = SUB_FORMAT_PRESETS[explicit]?.label;
      const isCust = !(parsed.maxSubs === 5 && parsed.maxWindows === 3);
      return makeRes(parsed.mode, parsed.maxSubs, parsed.maxWindows, parsed.maxSubs == null ? 25 : 12, isCust, presetLabel);
    }
  }
  const text = String(target?.friendlyConditions || target?.conditions || target?.note || "")
    .toLowerCase()
    .replace(/ё/g, "е");
  if (!text) {
    return makeRes("standard", 5, 3, 12, false, SUB_FORMAT_PRESETS.standard.label);
  }
  const noSubsRe = /(?:без\s+замен|замен\s+нет|\b0\s*замен|без\s+права\s+на\s+замен)/i;
  const unlimSubsRe = /(?:неограниченн[а-я]*\s+(?:количеств[а-я]*\s+|числ[а-я]*\s+)?замен|замен[аы]?\s+(?:не\s+ограничен[а-я]*|без\s+ограничени[йя]|без\s+лимита|безлимит)|без\s+(?:всяких\s+)?ограничени[йя]\s+(?:по\s+|на\s+)?замен|без\s+лимит[а]?\s+(?:по\s+|на\s+)?замен|безлимит[а-я]*\s+(?:по\s+|на\s+)?замен|(?:любое|сколько\s+угодно)\s+(?:количество\s+|число\s+)?замен|свободн(?:ые|ых)\s+замен|обратн(?:ые|ых)\s+замен|∞\s*замен|замен\s*[:-]?\s*∞)/i;
  const genericUnlimRe = /(?:\bбез\s+ограничений\b|\bбез\s+лимита\b|\bбезлимит\b|\bнеограниченн(?:ое|о|ые|ых)?\b)/i;
  const numSubMatch = text.match(/(?:до|максимум|не\s+более)?\s*(\d{1,2})\s*замен[аы]?/i) || text.match(/замен[аы]?\s*[:-]?\s*(\d{1,2})/i);
  const unlimWinRe = /(?:окн[ао]\s+без\s+ограничени|без\s+ограничени[йя]\s+(?:по\s+)?(?:окн|слот)|без\s+ок[о]?н|без\s+лимит[а]?\s+(?:по\s+)?(?:окнам|слотам)|любое\s+(?:число|количество)\s+(?:окон|слотов)|неограниченн[а-я]*\s+(?:числ[а-я]*\s+|количеств[а-я]*\s+)?(?:окон|слотов))/i;
  const numWinMatch = text.match(/(?:до|максимум|в)?\s*(\d{1,2})\s*(?:окн[ао]?|окон|слот[аов]*)/i);

  if (unlimSubsRe.test(text) || (genericUnlimRe.test(text) && !numSubMatch && !noSubsRe.test(text) && !/только\s+по\s+окнам/i.test(text))) {
    const win = numWinMatch ? __srvCtx.clamp(Number(numWinMatch[1]), 1, 30) : null;
    return makeRes(win == null ? "unlimited" : `unlim_${win}`, null, win, 25, true);
  }
  if (noSubsRe.test(text)) {
    return makeRes("none", 0, 0, 12, true, "без замен");
  }
  if (numSubMatch) {
    const maxSubs = __srvCtx.clamp(Number(numSubMatch[1]), 0, 30);
    const maxWindows = unlimWinRe.test(text)
      ? null
      : numWinMatch
        ? __srvCtx.clamp(Number(numWinMatch[1]), 1, 30)
        : (maxSubs === 0 ? 0 : (maxSubs > 5 ? null : Math.min(3, maxSubs)));
    const maxBench = maxSubs > 5 ? Math.min(30, Math.max(15, maxSubs + 5)) : 12;
    const isCustom = maxSubs !== 5 || maxWindows !== 3;
    return makeRes(isCustom ? (maxWindows == null ? `${maxSubs}_free` : `${maxSubs}_${maxWindows}`) : "standard", maxSubs, maxWindows, maxBench, isCustom);
  }
  if (unlimWinRe.test(text) || numWinMatch) {
    const maxWindows = unlimWinRe.test(text) ? null : __srvCtx.clamp(Number(numWinMatch![1]), 1, 30);
    const isCustom = maxWindows !== 3;
    return makeRes(isCustom ? (maxWindows == null ? "5_free" : `5_${maxWindows}`) : "standard", 5, maxWindows, 12, isCustom);
  }
  return makeRes("standard", 5, 3, 12, false, SUB_FORMAT_PRESETS.standard.label);
}

const MATCH_FORMAT_PRESETS: Record<string, {
  mode: string;
  periodsCount: number;
  periodMinutes: number;
  label: string;
}> = {
  standard: { mode: "2x45", periodsCount: 2, periodMinutes: 45, label: "2 тайма по 45 мин (90 мин)" },
  "2x60": { mode: "2x60", periodsCount: 2, periodMinutes: 60, label: "2 тайма по 60 мин (120 мин)" },
  "2x50": { mode: "2x50", periodsCount: 2, periodMinutes: 50, label: "2 тайма по 50 мин (100 мин)" },
  "2x45": { mode: "2x45", periodsCount: 2, periodMinutes: 45, label: "2 тайма по 45 мин (90 мин)" },
  "2x40": { mode: "2x40", periodsCount: 2, periodMinutes: 40, label: "2 тайма по 40 мин (80 мин)" },
  "2x35": { mode: "2x35", periodsCount: 2, periodMinutes: 35, label: "2 тайма по 35 мин (70 мин)" },
  "2x30": { mode: "2x30", periodsCount: 2, periodMinutes: 30, label: "2 тайма по 30 мин (60 мин)" },
  "2x25": { mode: "2x25", periodsCount: 2, periodMinutes: 25, label: "2 тайма по 25 мин (50 мин)" },
  "2x20": { mode: "2x20", periodsCount: 2, periodMinutes: 20, label: "2 тайма по 20 мин (40 мин)" },
  "2x15": { mode: "2x15", periodsCount: 2, periodMinutes: 15, label: "2 тайма по 15 мин (30 мин)" },
  "2x10": { mode: "2x10", periodsCount: 2, periodMinutes: 10, label: "2 тайма по 10 мин (20 мин)" },
  "3x45": { mode: "3x45", periodsCount: 3, periodMinutes: 45, label: "3 тайма по 45 мин (135 мин)" },
  "3x40": { mode: "3x40", periodsCount: 3, periodMinutes: 40, label: "3 тайма по 40 мин (120 мин)" },
  "3x35": { mode: "3x35", periodsCount: 3, periodMinutes: 35, label: "3 тайма по 35 мин (105 мин)" },
  "3x30": { mode: "3x30", periodsCount: 3, periodMinutes: 30, label: "3 тайма по 30 мин (90 мин)" },
  "3x25": { mode: "3x25", periodsCount: 3, periodMinutes: 25, label: "3 тайма по 25 мин (75 мин)" },
  "3x20": { mode: "3x20", periodsCount: 3, periodMinutes: 20, label: "3 тайма по 20 мин (60 мин)" },
  "3x15": { mode: "3x15", periodsCount: 3, periodMinutes: 15, label: "3 тайма по 15 мин (45 мин)" },
  "4x30": { mode: "4x30", periodsCount: 4, periodMinutes: 30, label: "4 тайма по 30 мин (120 мин)" },
  "4x25": { mode: "4x25", periodsCount: 4, periodMinutes: 25, label: "4 тайма по 25 мин (100 мин)" },
  "4x20": { mode: "4x20", periodsCount: 4, periodMinutes: 20, label: "4 тайма по 20 мин (80 мин)" },
  "4x15": { mode: "4x15", periodsCount: 4, periodMinutes: 15, label: "4 тайма по 15 мин (60 мин)" },
  "1x90": { mode: "1x90", periodsCount: 1, periodMinutes: 90, label: "1 тайм · 90 мин (без перерыва)" },
  "1x60": { mode: "1x60", periodsCount: 1, periodMinutes: 60, label: "1 тайм · 60 мин (без перерыва)" },
  "1x45": { mode: "1x45", periodsCount: 1, periodMinutes: 45, label: "1 тайм · 45 мин (без перерыва)" },
  "1x30": { mode: "1x30", periodsCount: 1, periodMinutes: 30, label: "1 тайм · 30 мин (без перерыва)" },
  "1x20": { mode: "1x20", periodsCount: 1, periodMinutes: 20, label: "1 тайм · 20 мин (без перерыва)" }
};

function normalizeMatchFormatCode(raw: any): string {
  if (raw && typeof raw === "object") {
    const pc = __srvCtx.clamp(Math.round(Number(raw.periodsCount ?? raw.periods ?? 2) || 2), 1, 6);
    const maxPm = Math.min(90, Math.max(5, Math.floor(240 / pc)));
    const pm = __srvCtx.clamp(Math.round(Number(raw.periodMinutes ?? raw.minutes ?? 45) || 45), 5, maxPm);
    return `${pc}x${pm}`;
  }
  const s = String(raw || "").trim().toLowerCase().replace(/х/g, "x");
  if (!s || s === "auto") return "auto";
  if (MATCH_FORMAT_PRESETS[s]) return MATCH_FORMAT_PRESETS[s].mode;
  const m = s.match(/^([1-6])x(\d{1,3})$/);
  if (m) {
    const pc = __srvCtx.clamp(Number(m[1]), 1, 6);
    const maxPm = Math.min(90, Math.max(5, Math.floor(240 / pc)));
    const pm = __srvCtx.clamp(Number(m[2]), 5, maxPm);
    return `${pc}x${pm}`;
  }
  return "auto";
}

function formatMatchFormatLabel(periodsCount: number, periodMinutes: number) {
  const total = periodsCount * periodMinutes;
  if (periodsCount === 1) return `1 тайм · ${periodMinutes} мин (без перерыва)`;
  const tWord = periodsCount >= 2 && periodsCount <= 4 ? "тайма" : "таймов";
  return `${periodsCount} ${tWord} по ${periodMinutes} мин (${total} мин)`;
}

function stripTieBreakerClausesFromText(rawText: string) {
  let s = String(rawText || "").toLowerCase().replace(/ё/g, "е");
  s = s.replace(/(?:если|при|в\s+случае)\s+(?:ничь[а-я]*|ничейн[а-я]+\s+[а-я]+|равн[а-я]+\s+сч[её]т[а-я]*)\s*,?\s*(?:то\s+)?(?:(?:одп\.?|доп\.?|дополнительн[а-я]*|овертайм[а-я]*|экстра-?тайм[а-я]*|сразу\s+пенальти|сери[яию]\s+пенальти|пенальти|золот[а-я]+\s+гол|без\s+пенальти)[^,.;!\n]*)*/gi, " ");
  s = s.replace(/(?:одп\.?|доп\.?|дополнительн[а-я]*|овертайм[а-я]*|экстра-?тайм[а-я]*)\s*(?:врем[а-я]*)?[^,.;!\n]*/gi, " ");
  s = s.replace(/(?:сери[яию]\s+(?:послематчевых\s+)?пенальти|послематчев[а-я]*\s+пенальти|пенальти\s+в\s+любом\s+случае|по\s+\d{1,2}\s+(?:пенальти|удар[аов]*))[^,.;!\n]*/gi, " ");
  return s.replace(/\s+/g, " ").trim();
}

function resolveMatchFormat(target: any) {
  const makeFmt = (periodsCount: number, periodMinutes: number, isCustom: boolean) => {
    const pc = __srvCtx.clamp(Math.round(periodsCount), 1, 6);
    const maxPm = Math.min(90, Math.max(5, Math.floor(240 / pc)));
    const pm = __srvCtx.clamp(Math.round(periodMinutes), 5, maxPm);
    const totalMinutes = pc * pm;
    const periodStarts: number[] = [];
    const breakMinutes: number[] = [];
    for (let i = 0; i < pc; i++) {
      periodStarts.push(i * pm + 1);
      if (i < pc - 1) breakMinutes.push((i + 1) * pm);
    }
    const mode = `${pc}x${pm}`;
    const label = formatMatchFormatLabel(pc, pm);
    const breaksTxt = breakMinutes.length
      ? `Перерывы (событие halftime) после: ${breakMinutes.map((bm, idx) => `${idx + 1}-го тайма на ${bm}-й мин`).join(", ")}.`
      : "Формат в 1 тайм без перерыва — событие halftime НЕ создавай.";
    const promptSummary = `${label}. Игровое время: 1–${totalMinutes} мин. ${breaksTxt} Финальный свисток (fulltime) на ${totalMinutes}-й минуте (доп. время при необходимости ${totalMinutes}–${totalMinutes + 5}).`;
    return {
      mode,
      periodsCount: pc,
      periodMinutes: pm,
      totalMinutes,
      periodStarts,
      breakMinutes,
      isCustom,
      label,
      promptSummary
    };
  };
  if (target && target.matchFormat && typeof target.matchFormat === "object" && Number.isFinite(Number(target.matchFormat.totalMinutes))) {
    const mf = target.matchFormat;
    return makeFmt(Number(mf.periodsCount) || 2, Number(mf.periodMinutes) || 45, !!mf.isCustom);
  }
  const comp = String(target?.comp || "").trim().toLowerCase();
  const isFriendlyLike = comp === __srvCtx.FRIENDLY_COMP || comp === "friendly" || comp === "intra_squad" || !!target?.intraSquad || !!target?.friendlyId || (!comp && target && ("conditions" in target || "matchFormat" in target || "friendlyMatchFormat" in target));
  if (!isFriendlyLike) {
    return makeFmt(2, 45, false);
  }
  const explicit = normalizeMatchFormatCode(target?.friendlyMatchFormat || target?.matchFormat);
  if (explicit !== "auto") {
    const m = explicit.match(/^([1-6])x(\d{1,3})$/);
    if (m) {
      const pc = Number(m[1]), pm = Number(m[2]);
      return makeFmt(pc, pm, !(pc === 2 && pm === 45));
    }
  }
  const rawText = String(target?.friendlyConditions || target?.conditions || target?.note || "")
    .toLowerCase()
    .replace(/ё/g, "е");
  if (!rawText) return makeFmt(2, 45, false);
  const text = stripTieBreakerClausesFromText(rawText);
  if (!text) return makeFmt(2, 45, false);
  const nxmMatch = text.match(/\b([1-6])\s*[xх*]\s*(\d{1,3})\b/);
  if (nxmMatch) {
    const pc = Number(nxmMatch[1]);
    const maxPm = Math.min(90, Math.max(5, Math.floor(240 / pc)));
    const pm = __srvCtx.clamp(Number(nxmMatch[2]), 5, maxPm);
    return makeFmt(pc, pm, !(pc === 2 && pm === 45));
  }
  const halvesMatch = text.match(/\b([1-6])\s*(?:тайм(?:а|ов)?|период(?:а|ов)?|четверт(?:ь|и|ей)?|отрез(?:ок|ка|ков)|по)\s*(?:по\s+)?(\d{1,3})\s*(?:мин(?:ут[аы]?)?|')?/);
  if (halvesMatch) {
    const pc = Number(halvesMatch[1]);
    const maxPm = Math.min(90, Math.max(5, Math.floor(240 / pc)));
    const pm = __srvCtx.clamp(Number(halvesMatch[2]), 5, maxPm);
    return makeFmt(pc, pm, !(pc === 2 && pm === 45));
  }
  const singleMatch = text.match(/(?:без\s+перерыва|одним?\s+тайм(?:ом)?)\s*(?:на\s+|по\s+)?(\d{1,3})\s*(?:мин|')?/);
  if (singleMatch) {
    const pm = __srvCtx.clamp(Number(singleMatch[1]), 5, 90);
    return makeFmt(1, pm, true);
  }
  return makeFmt(2, 45, false);
}

function normalizeVarMode(raw: any): "auto" | "on" | "off" {
  if (raw === true) return "on";
  if (raw === false) return "off";
  const s = String(raw || "").trim().toLowerCase();
  if (s === "on" || s === "true" || s === "1" || s === "yes" || s === "enable" || s === "enabled") return "on";
  if (s === "off" || s === "false" || s === "0" || s === "no" || s === "disable" || s === "disabled") return "off";
  return "auto";
}

function resolveMatchVarRule(target: any) {
  const makeVar = (mode: "auto" | "on" | "off", enabled: boolean, isCustom: boolean) => ({
    mode,
    enabled,
    isCustom,
    label: enabled ? "С системой VAR (включён)" : "Без VAR (выключен)",
    shortLabel: enabled ? "VAR вкл." : "Без VAR"
  });
  if (target && typeof target.varEnabled === "boolean") {
    return makeVar(target.varEnabled ? "on" : "off", target.varEnabled, true);
  }
  const comp = String(target?.comp || "").trim().toLowerCase();
  const isFriendlyLike = comp === __srvCtx.FRIENDLY_COMP || comp === "friendly" || comp === "intra_squad" || !!target?.intraSquad || !!target?.friendlyId || (!comp && target && ("conditions" in target || "varMode" in target || "friendlyVarMode" in target));
  if (isFriendlyLike) {
    const explicit = normalizeVarMode(target?.friendlyVarMode ?? target?.varMode);
    if (explicit === "on") return makeVar("on", true, true);
    if (explicit === "off") return makeVar("off", false, false);
    const text = String(target?.friendlyConditions || target?.conditions || target?.note || "")
      .toLowerCase()
      .replace(/ё/g, "е");
    if (/(?:без\s+(?:системы\s+)?(?:вар|var)|(?:вар|var)\s*(?:выкл|откл|нет|не\s+нуж)|отключить\s+(?:вар|var))/i.test(text)) {
      return makeVar("off", false, false);
    }
    if (/(?:с\s+(?:системой\s+)?(?:вар|var)|(?:вар|var)\s*(?:вкл|да|есть|работает)|включить\s+(?:вар|var)|подключить\s+(?:вар|var))/i.test(text)) {
      return makeVar("on", true, true);
    }
    return makeVar("off", false, false);
  }
  const c = comp;
  if (c === "rpl" || c === "supercup" || c === "playoff" || c === "playoff_rpl_fnl") return makeVar("on", true, false);
  if (c === "cup") {
    const cp = target?.cupPath || (Number(target?.round) <= 6 ? "rpl_group" : "regions_qual");
    if (cp === "regions_qual") {
      const qr = Number(target?.qualRound || (Number(target?.round) > 100 && Number(target?.round) < 200 ? Number(target?.round) - 100 : target?.round) || 1);
      return makeVar(qr >= 7 ? "on" : "off", qr >= 7, false);
    }
    if (!target?.cupPath && !target?.cupStage && target?.qualRound) {
      const en = Number(target.qualRound) >= 7;
      return makeVar(en ? "on" : "off", en, false);
    }
    return makeVar("on", true, false);
  }
  if (c.startsWith("tournament_")) {
    const trn = (__srvCtx.db?.tournaments || []).find((t: any) => String(t?.compId || "").toLowerCase() === c);
    const vm = String(trn?.formatConfig?.varMode || "auto").toLowerCase();
    return vm === "off" ? makeVar("off", false, false) : makeVar("on", true, false);
  }
  return makeVar("off", false, false);
}

type FriendlyTieBreakerMode = "auto" | "none" | "extra_then_penalties" | "extra_only" | "penalties" | "always_penalties";

function normalizeTieBreakerMode(raw: any): FriendlyTieBreakerMode {
  const s = String(raw || "").trim().toLowerCase();
  if (s === "none" || s === "draw" || s === "off") return "none";
  if (s === "extra_then_penalties" || s === "et_pen" || s === "extra_pen") return "extra_then_penalties";
  if (s === "extra_only" || s === "et_only" || s === "extra") return "extra_only";
  if (s === "penalties" || s === "pen" || s === "shootout") return "penalties";
  if (s === "always_penalties" || s === "always_pen") return "always_penalties";
  return "auto";
}

function parseExtraFormatCode(raw: any): { periods: number; periodMinutes: number } | null {
  if (raw && typeof raw === "object") {
    const pc = __srvCtx.clamp(Math.round(Number(raw.periods ?? raw.extraPeriods ?? 2) || 2), 1, 2);
    const pm = __srvCtx.clamp(Math.round(Number(raw.periodMinutes ?? raw.extraPeriodMinutes ?? 15) || 15), 3, 30);
    return { periods: pc, periodMinutes: pm };
  }
  const s = String(raw || "").trim().toLowerCase().replace(/х/g, "x");
  const m = s.match(/^([12])x(\d{1,2})$/);
  if (m) return { periods: Number(m[1]), periodMinutes: __srvCtx.clamp(Number(m[2]), 3, 30) };
  return null;
}

function resolveMatchTieBreakerRule(target: any) {
  const buildRule = (
    mode: string,
    extraPeriodsCount: number,
    extraPeriodMinutes: number,
    goldenGoal: boolean,
    shootoutKicks: number,
    isCustom: boolean
  ) => {
    const ep = __srvCtx.clamp(Math.round(extraPeriodsCount || 2), 1, 2);
    const epm = __srvCtx.clamp(Math.round(extraPeriodMinutes || 15), 3, 30);
    const etTotal = ep * epm;
    const kicks = __srvCtx.clamp(Math.round(shootoutKicks || 5), 1, 10);
    const hasExtraTime = mode === "extra_then_penalties" || mode === "extra_only";
    const hasShootout = mode === "extra_then_penalties" || mode === "penalties" || mode === "always_penalties";
    const alwaysShootout = mode === "always_penalties";
    const etFmtLabel = ep === 1 ? `1×${epm} мин` : `2×${epm} (${etTotal} мин)`;
    const kicksNote = kicks !== 5 ? ` (по ${kicks} уд.)` : "";
    const ggNote = goldenGoal ? " · золотой гол" : "";
    let label = "При ничьей — ничья";
    let shortLabel = "Ничья (без доп.)";
    if (mode === "extra_then_penalties") {
      label = `При ничьей — доп. время ${etFmtLabel}${ggNote}, затем пенальти${kicksNote}`;
      shortLabel = `Доп. ${etFmtLabel}${ggNote} + пен.`;
    } else if (mode === "extra_only") {
      label = `При ничьей — доп. время ${etFmtLabel}${ggNote} (без пенальти)`;
      shortLabel = `Доп. ${etFmtLabel}${ggNote}`;
    } else if (mode === "penalties") {
      label = `При ничьей — сразу серия пенальти${kicksNote}`;
      shortLabel = `Сразу пенальти${kicksNote}`;
    } else if (mode === "always_penalties") {
      label = `После матча — серия пенальти при любом счёте${kicksNote}`;
      shortLabel = `Пенальти всегда${kicksNote}`;
    } else if (mode === "playoff") {
      label = "Плей-офф (пенальти по регламенту)";
      shortLabel = "Регламент плей-офф";
    }
    return {
      mode,
      hasExtraTime,
      hasShootout,
      alwaysShootout,
      extraPeriodsCount: ep,
      extraPeriodMinutes: epm,
      extraTotalMinutes: etTotal,
      extraFormatLabel: etFmtLabel,
      goldenGoal: !!(hasExtraTime && goldenGoal),
      shootoutKicks: kicks,
      isCustom,
      label,
      shortLabel
    };
  };
  if (target && target.tieBreakerRule && typeof target.tieBreakerRule === "object" && "hasExtraTime" in target.tieBreakerRule) {
    const r = target.tieBreakerRule;
    return buildRule(r.mode || "none", r.extraPeriodsCount, r.extraPeriodMinutes, !!r.goldenGoal, r.shootoutKicks, !!r.isCustom);
  }
  const comp = String(target?.comp || "").trim().toLowerCase();
  const isFriendlyLike = comp === __srvCtx.FRIENDLY_COMP || comp === "friendly" || comp === "intra_squad" || !!target?.intraSquad || !!target?.friendlyId || (!comp && target && ("conditions" in target || "tieBreakerMode" in target || "friendlyTieBreaker" in target));
  if (!isFriendlyLike) {
    if (comp === "cup" && target?.cupPath === "rpl_playoff") {
      const legNum = Number(target?.leg || target?.playoffLeg || 0);
      if (legNum === 1) return buildRule("none", 2, 15, false, 5, false);
      if (legNum === 2) return buildRule("playoff", 2, 15, false, 5, false);
    }
    if (comp === "cup" || comp === "supercup") return buildRule("penalties", 2, 15, false, 5, false);
    if (comp === "playoff" || comp === "playoff_rpl_fnl") return buildRule("playoff", 2, 15, false, 5, false);
    return buildRule("none", 2, 15, false, 5, false);
  }
  const rawText = String(target?.friendlyConditions || target?.conditions || target?.note || "")
    .toLowerCase()
    .replace(/ё/g, "е");
  const explicitMode = normalizeTieBreakerMode(target?.friendlyTieBreaker ?? target?.tieBreakerMode);
  const parsedExplicitEt = parseExtraFormatCode(target?.friendlyExtraFormat ?? target?.extraFormat);
  let ep = parsedExplicitEt ? parsedExplicitEt.periods : (target?.extraPeriods ? __srvCtx.clamp(Number(target.extraPeriods), 1, 2) : 2);
  let epm = parsedExplicitEt ? parsedExplicitEt.periodMinutes : (target?.extraPeriodMinutes ? __srvCtx.clamp(Number(target.extraPeriodMinutes), 3, 30) : 15);
  let goldenGoal = Boolean(target?.friendlyGoldenGoal ?? target?.goldenGoal);
  let shootoutKicks = Number(target?.friendlyShootoutKicks ?? target?.shootoutKicks);
  shootoutKicks = Number.isFinite(shootoutKicks) && shootoutKicks > 0 ? __srvCtx.clamp(Math.round(shootoutKicks), 1, 10) : 5;

  const etClauseMatch = rawText.match(/(?:одп\.?|доп\.?|дополнительн[а-я]*|овертайм[а-я]*|экстра-?тайм[а-я]*)\s*(?:врем[а-я]*)?([^.;!\n]*)/i);
  if (etClauseMatch && !parsedExplicitEt) {
    const sub = String(etClauseMatch[1] || "");
    const nxm = sub.match(/\b([12])\s*[xх*]\s*(\d{1,2})\b/) || sub.match(/\b([12])\s*(?:тайм(?:а|ов)?|по)\s*(?:по\s+)?(\d{1,2})\s*(?:мин[а-я]*|')?/);
    if (nxm) {
      ep = __srvCtx.clamp(Number(nxm[1]), 1, 2);
      epm = __srvCtx.clamp(Number(nxm[2]), 3, 30);
    } else {
      const singleMin = sub.match(/\b(\d{1,2})\s*(?:мин[а-я]*|')/);
      if (singleMin) {
        const tot = __srvCtx.clamp(Number(singleMin[1]), 3, 60);
        if (tot >= 20 && tot % 2 === 0) {
          ep = 2;
          epm = __srvCtx.clamp(tot / 2, 3, 30);
        } else {
          ep = 1;
          epm = __srvCtx.clamp(tot, 3, 30);
        }
      }
    }
  }
  if (!goldenGoal && /(?:золот[а-я]+\s+гол|до\s+(?:первого|1-?го|одного)\s+гол[а]?|правил[оа]\s+золотого\s+гола)/i.test(rawText)) {
    goldenGoal = true;
  }
  const kicksMatch = rawText.match(/(?:по\s*(\d{1,2})\s*(?:пенальти|удар[аов]*)|сери[яи]\s+пенальти\s*(?:по|из)\s*(\d{1,2}))/i);
  if (kicksMatch && !(Number(target?.friendlyShootoutKicks ?? target?.shootoutKicks) > 0)) {
    shootoutKicks = __srvCtx.clamp(Number(kicksMatch[1] || kicksMatch[2]), 1, 10);
  }
  if (explicitMode !== "auto") {
    return buildRule(explicitMode, ep, epm, goldenGoal, shootoutKicks, explicitMode !== "none");
  }
  if (!rawText) return buildRule("none", ep, epm, false, 5, false);
  const hasAlwaysPenText = /(?:пенальти\s+в\s+любом\s+случае|сери[яи]\s+пенальти\s+(?:в\s+любом\s+случае|независимо\s+от\s+сч[её]та|после\s+матча\s+при\s+любом)|обязательн[а-я]+\s+сери[яи]\s+пенальти)/i.test(rawText);
  const noPenText = /(?:без\s+(?:серии\s+)?пенальти|пенальти\s+не\s+(?:бь[юё]т|провод|нужн)|без\s+11-?метровых)/i.test(rawText);
  const noEtText = /(?:без\s+(?:одп|доп\.?|дополнительн[а-я]*)\s*врем|сразу\s+(?:сери[яи]\s+)?пенальти|без\s+овертайм)/i.test(rawText);
  const hasEtText = /(?:одп\.?\s*врем|доп\.?\s*врем|дополнительн[а-я]*\s+врем|овертайм|экстра-?тайм|золот[а-я]+\s+гол)/i.test(rawText);
  const hasPenShootoutText = /(?:сери[яию]\s+(?:послематчевых\s+)?пенальти|послематчев[а-я]*\s+пенальти|сразу\s+пенальти|(?:если|при|в\s+случае)\s+(?:ничь[а-я]*|ничейн[а-я]+|равн[а-я]+\s+сч[её]т)[^.;!\n]{0,60}пенальти|по\s+\d{1,2}\s*(?:пенальти|удар[аов]*\s*(?:пенальти)?)|по\s+пенальти|11-?метров[а-я]*\s+сери)/i.test(rawText) || (hasEtText && /(?:затем|потом|далее|и)\s+пенальти/i.test(rawText));

  if (hasAlwaysPenText) return buildRule("always_penalties", ep, epm, goldenGoal, shootoutKicks, true);
  if (hasEtText && !noEtText) return buildRule(noPenText ? "extra_only" : "extra_then_penalties", ep, epm, goldenGoal, shootoutKicks, true);
  if (hasPenShootoutText && !noPenText) return buildRule("penalties", ep, epm, false, shootoutKicks, true);
  return buildRule("none", ep, epm, false, 5, false);
}

function buildMatchFormatPeriods(mf: ReturnType<typeof resolveMatchFormat>, _sixChunks = false): Array<[number, number]> {
  const periods: Array<[number, number]> = [];
  const pc = mf?.periodsCount || 2;
  const pm = mf?.periodMinutes || 45;
  for (let p = 0; p < pc; p++) {
    const pStart = p * pm + 1;
    const pEnd = (p + 1) * pm;
    const forceSplit = pm >= 80;
    if (!forceSplit) {
      periods.push([pStart, pEnd]);
      continue;
    }
    const subCnt = 2;
    let cur = pStart;
    for (let s = 0; s < subCnt; s++) {
      const sEnd = s === subCnt - 1 ? pEnd : pStart + Math.round(((s + 1) * pm) / subCnt) - 1;
      periods.push([cur, sEnd]);
      cur = sEnd + 1;
    }
  }
  return periods;
}

function computeMatchRatings(match, fixture, homeName, awayName) {
  if (fixture?.tech) return [];
  const ctx = match?.ctx;
  const events = Array.isArray(match?.events) ? match.events : [];
  const stats = match?.stats || fixture?.st || (ctx && events.length ? __srvCtx.computeStats(events, ctx) : null);
  const pStatsMap = stats?.players || {};

  const homeScore = Number.isFinite(Number(stats?.teams?.home?.g)) ? Number(stats.teams.home.g) : Number(fixture?.hg ?? fixture?.final?.[0] ?? 0);
  const awayScore = Number.isFinite(Number(stats?.teams?.away?.g)) ? Number(stats.teams.away.g) : Number(fixture?.ag ?? fixture?.final?.[1] ?? 0);

  const ownGoalCount: Record<string, number> = {};
  const touchCount: Record<string, number> = {};
  const bigMissCount: Record<string, number> = {};
  for (const ev of events) {
    const p0 = ev?.pids?.[0];
    const p1 = ev?.pids?.[1];
    if (ev?.type === "own_goal" && p0) ownGoalCount[p0] = (ownGoalCount[p0] || 0) + 1;
    if (["dribble", "pass", "highlight", "freekick", "corner", "penalty"].includes(ev?.type)) {
      if (p0) touchCount[p0] = (touchCount[p0] || 0) + 1;
      if (p1) touchCount[p1] = (touchCount[p1] || 0) + 1;
    }
    if ((ev?.type === "miss" || ev?.type === "post") && p0 && Number(ev?.xg || 0) >= 0.25) {
      bigMissCount[p0] = (bigMissCount[p0] || 0) + 1;
    }
  }

  const candidateIds: string[] = [];
  const seen = new Set<string>();
  const addPid = (pid: string) => {
    if (!pid || seen.has(pid)) return;
    seen.add(pid);
    candidateIds.push(pid);
  };
  for (const pid of Object.keys(pStatsMap)) addPid(pid);
  if (ctx?.lineup) {
    for (const s of ["home", "away"]) {
      for (const pid of ctx.lineup[s]?.starters || []) addPid(pid);
      for (const pid of ctx.lineup[s]?.bench || []) {
        if ((pStatsMap[pid]?.min || 0) > 0) addPid(pid);
      }
    }
  }
  if (!candidateIds.length && (match?.lineup?.home || fixture?.lineup?.home)) {
    for (const sideKey of ["home", "away"]) {
      const legacyList = match?.lineup?.[sideKey] || fixture?.lineup?.[sideKey] || [];
      if (Array.isArray(legacyList)) {
        for (const lp of legacyList) {
          if (lp && (lp.id || lp.playerId)) addPid(lp.id || lp.playerId);
        }
      }
    }
  }

  const isLive = fixture?.status === "live";
  const maxEvMin = events.reduce((mx, ev) => {
    const em = Number(ev?.min);
    return Number.isFinite(em) && em > mx ? em : mx;
  }, 0);

  const schedMin = Math.max(5, Number(ctx?.matchFormat?.totalMinutes || resolveMatchFormat(fixture).totalMinutes || 90));
  const ratings: any[] = [];
  for (const pid of candidateIds) {
    const ps = pStatsMap[pid] || {};
    const dbP = __srvCtx.player(pid);
    const min = Number(ps.min || 0);
    const isStarterPid = !!(ctx?.lineup?.home?.starters?.includes(pid) || ctx?.lineup?.away?.starters?.includes(pid));
    if (min <= 0 && !isStarterPid) continue;
    const effMin = min > 0 ? min : (isStarterPid ? (isLive ? maxEvMin : schedMin) : 0);
    if (effMin <= 0 && !isLive) continue;

    const side = ps.side || ctx?.pidSide?.[pid] || (dbP?.teamId === fixture?.away && fixture?.home !== fixture?.away ? "away" : "home");
    const tid = ps.t || ctx?.pidTeam?.[pid] || (side === "away" ? fixture?.away : fixture?.home);
    const tName = side === "away" ? (awayName || __srvCtx.tn(tid)) : (homeName || __srvCtx.tn(tid));
    const name = ps.n || ctx?.names?.[pid] || dbP?.name || "Игрок";
    const pos = ctx?.pos?.[pid] || dbP?.pos || "ЦП";
    const slotPos = ctx?.slotPos?.[pid] || pos;

    const g = Number(ps.g || 0);
    const a = Number(ps.a || 0);
    const og = Number(ps.og || ownGoalCount[pid] || 0);
    const sh = Number(ps.sh || 0);
    const xg = Number(ps.xg || 0);
    const tk = Number(ps.tk || 0);
    const isGkPos = pos === "ВР" || slotPos === "ВР";
    const sv = isGkPos ? Number(ps.sv || 0) : 0;
    const yc = Number(ps.yc || 0);
    const rc = Number(ps.rc || 0);
    const cs = isGkPos ? Number(ps.cs || 0) : 0;
    const touches = touchCount[pid] || 0;
    const bigMiss = bigMissCount[pid] || 0;

    ratings.push({
      playerId: pid,
      id: pid,
      name,
      pos,
      slotPos,
      team: tName,
      teamId: tid,
      side,
      min: Math.round(effMin),
      rating: null,
      source: "unavailable",
      goals: g,
      assists: a,
      saves: sv,
      shots: sh,
      xg: +xg.toFixed(2),
      tackles: tk,
      yc,
      rc,
      cs
    });
  }

  ratings.sort((a, b) =>
    (b.rating ?? -1) - (a.rating ?? -1) ||
    b.goals - a.goals ||
    b.assists - a.assists ||
    b.saves - a.saves ||
    b.tackles - a.tackles ||
    b.min - a.min
  );
  return ratings;
}

function mergeMatchRatingsResult(baseRatings: any[], res: any) {
  const items = Array.isArray(res) ? res : (Array.isArray(res?.ratings) ? res.ratings : []);
  const byId = new Map<string, any>();
  const byName = new Map<string, any>();
  for (const it of items) {
    if (!it || typeof it !== "object") continue;
    const rid = String(it.id || it.playerId || it.pid || "").trim();
    const rname = String(it.name || it.player || "").trim().toLowerCase();
    if (rid) byId.set(rid, it);
    if (rname) byName.set(rname, it);
  }

  let aiApplied = 0;
  const merged = baseRatings.map((base) => {
    const hit = byId.get(String(base.playerId)) || byName.get(String(base.name || "").trim().toLowerCase());
    const rawStr = hit ? String(hit.rating ?? hit.score ?? "").trim().replace(",", ".") : "";
    const rawNumMatch = rawStr.match(/^(\d+(?:\.\d+)?)/);
    const rawVal = hit ? (typeof hit.rating === "number" ? hit.rating : typeof hit.score === "number" ? hit.score : (rawNumMatch ? Number(rawNumMatch[1]) : NaN)) : NaN;
    if (Number.isFinite(rawVal) && rawVal >= 1 && rawVal <= 10.5) {
      aiApplied++;
      const clamped = +__srvCtx.clamp(rawVal, 4.0, 10.0).toFixed(1);
      const note = String(hit.note || hit.reason || "").trim().slice(0, 140);
      return {
        ...base,
        rating: clamped,
        ...(note ? { reason: note } : {}),
        source: "ai"
      };
    }
    return {
      ...base,
      rating: null,
      source: "unavailable"
    };
  });

  const aiMotmRaw = String(res?.motmId || res?.motm_id || "").trim();
  const byNameMotm = !aiMotmRaw && res?.motmName
    ? merged.find((x) => String(x.name || "").trim().toLowerCase() === String(res.motmName).trim().toLowerCase())?.playerId
    : null;
  const resolvedMotmCandidate = aiMotmRaw
    ? (merged.find((x) => String(x.playerId) === aiMotmRaw || String(x.name || "").trim().toLowerCase() === aiMotmRaw.toLowerCase())?.playerId || null)
    : (byNameMotm || null);
  const aiMotmId = resolvedMotmCandidate ? String(resolvedMotmCandidate) : null;

  const rawMi = res?.motmInterview && typeof res.motmInterview === "object" ? res.motmInterview : null;
  const rawMiQa = __srvCtx.normalizeQaList(rawMi?.qa, 1, 4);
  const rawMiQuote = rawMiQa[0]?.answer || __srvCtx.stripOuterQuotes(String(rawMi?.quote || "")).slice(0, 600);
  const aiMotmInterview = rawMi && (rawMiQa.length > 0 || rawMiQuote.length >= 12)
    ? {
        headline: __srvCtx.stripOuterQuotes(String(rawMi.headline || "")).slice(0, 160),
        quote: rawMiQuote,
        qa: rawMiQa,
        tacticsComment: "",
        mood: String(rawMi.mood || "blunt").slice(0, 32)
      }
    : null;

  merged.sort((a, b) =>
    (b.rating ?? -1) - (a.rating ?? -1) ||
    (aiMotmId ? ((String(b.playerId) === aiMotmId ? 1 : 0) - (String(a.playerId) === aiMotmId ? 1 : 0)) : 0) ||
    b.goals - a.goals ||
    b.assists - a.assists ||
    b.saves - a.saves ||
    b.tackles - a.tackles ||
    b.min - a.min
  );

  return {
    ratings: merged,
    source: aiApplied > 0 ? "ai" : "unavailable",
    aiMotmId,
    aiMotmInterview
  };
}

async function computeMatchRatingsWithAI(match, fixture, homeName, awayName, opts: { skipLLM?: boolean } = {}) {
  const baseRatings = computeMatchRatings(match, fixture, homeName, awayName);
  if (!baseRatings.length) {
    return { ratings: baseRatings, source: "unavailable", aiMotmId: null, aiMotmInterview: null };
  }
  if (match?.aiMatchRatings && Array.isArray(match.aiMatchRatings.ratings) && match.aiMatchRatings.ratings.length > 0) {
    const precomputed = mergeMatchRatingsResult(baseRatings, match.aiMatchRatings);
    const allRated = precomputed.ratings.every((r: any) => r.rating != null && r.source === "ai");
    if (precomputed.source === "ai" && (opts?.skipLLM || allRated)) {
      return precomputed;
    }
  }
  if (opts?.skipLLM || !__srvCtx.hasLLM()) {
    return { ratings: baseRatings, source: "unavailable", aiMotmId: null, aiMotmInterview: null };
  }
  const ctx = match?.ctx || {};
  const events = Array.isArray(match?.events) ? match.events : [];
  const stats = match?.stats || fixture?.st || (ctx && events.length ? __srvCtx.computeStats(events, ctx) : null);
  const pStatsMap = stats?.players || {};
  const homeScore = Number.isFinite(Number(stats?.teams?.home?.g)) ? Number(stats.teams.home.g) : Number(fixture?.hg ?? fixture?.final?.[0] ?? 0);
  const awayScore = Number.isFinite(Number(stats?.teams?.away?.g)) ? Number(stats.teams.away.g) : Number(fixture?.ag ?? fixture?.final?.[1] ?? 0);

  const ownGoalCount: Record<string, number> = {};
  const bigMissCount: Record<string, number> = {};
  const keyEvents: string[] = [];
  for (const ev of events) {
    const p0 = ev?.pids?.[0];
    if (ev?.type === "own_goal" && p0) ownGoalCount[p0] = (ownGoalCount[p0] || 0) + 1;
    if ((ev?.type === "miss" || ev?.type === "post") && p0 && Number(ev?.xg || 0) >= 0.25) {
      bigMissCount[p0] = (bigMissCount[p0] || 0) + 1;
    }
    if ([
      "goal", "own_goal", "penalty", "pen_goal", "pen_miss", "save",
      "post", "red", "yellow", "var", "ref_error", "injury", "sub",
      "pen_shootout_goal", "pen_shootout_save", "pen_shootout_miss"
    ].includes(ev?.type) || ev?.disallowedGoal) {
      const sideTag = ev.team === "home" ? homeName : ev.team === "away" ? awayName : "";
      const txt = String(ev.text || "").replace(/\s+/g, " ").trim().slice(0, 140);
      const pls = Array.isArray(ev.players) && ev.players.length ? ` [${ev.players.join(", ")}]` : "";
      keyEvents.push(`${ev.min}' ${ev.type}${sideTag ? ` (${sideTag})` : ""}${pls}: ${txt}`);
    }
  }
  const keySummary = keyEvents.length > 55
    ? [...keyEvents.slice(0, 28), "... (пропущена середина)", ...keyEvents.slice(-27)]
    : keyEvents;

  const hT = stats?.teams?.home || {};
  const aT = stats?.teams?.away || {};
  const possH = Array.isArray(stats?.poss) ? stats.poss[0] : (hT.poss ?? 50);
  const possA = Array.isArray(stats?.poss) ? stats.poss[1] : (100 - possH);
  const penNote = fixture?.pen?.kicks?.length
    ? `\nПослематчевая серия пенальти: ${homeName} ${fixture.pen.hg}:${fixture.pen.ag} ${awayName} (победил: ${fixture.pen.winner === "home" ? homeName : awayName})`
    : "";

  const playerLines = baseRatings.map((r) => {
    const ps = pStatsMap[r.playerId] || {};
    const og = ownGoalCount[r.playerId] || 0;
    const bm = bigMissCount[r.playerId] || 0;
    const en = ps.energySpent != null ? `${ps.energySpent}%` : "-";
    return `${r.playerId} | ${r.name} | ${r.team} (${r.side}) | поз:${r.slotPos || r.pos} | мин:${r.min} | Г:${r.goals} А:${r.assists} | уд:${r.shots} xG:${r.xg} | отб:${r.tackles} сейв:${r.saves} сух:${r.cs} | фолы:${ps.ff || 0}/${ps.fa || 0} ЖК:${r.yc} КК:${r.rc}${og ? ` АГ:${og}` : ""}${bm ? ` упущ.момент:${bm}` : ""} | устал:${en}`;
  });

  const sys = `Ты — профессиональный футбольный аналитик (уровень SofaScore / WhoScored / Opta).
В конце матча ты выставляешь справедливые, реалистичные индивидуальные оценки КАЖДОМУ футболисту, вышедшему на поле (строго по шкале от 4.0 до 10.0, шаг 0.1).

ПРАВИЛА ОЦЕНИВАНИЯ:
1. Ориентир для игрока основы за ровный, ничем не выдающийся матч: 6.4–6.8 (у победителей чуть выше ~6.6–7.1, у проигравших ниже ~5.9–6.5).
2. Герои матча (победный гол/ассист, дубль, хет-трик, серия ключевых сейвов вратаря, доминирование в центре/обороне при победе): 7.8–9.7. 9.5–10.0 — только за исторический перформанс (хет-трик, 3+ Г+П, 8+ сейвов в победе на ноль).
3. Сильный матч без голов/ассистов (много отборов/перехватов, высокий xG/активность, сухая надёжная оборона в победе/ничьей): 7.1–7.8.
4. Запасные, вышедшие менее чем на 15–20 минут без результативных или грубых ошибок: нейтральная оценка 6.0–6.4. Если вышел и забил/отдал решающий пас — 7.1–8.4; если удалился/привёз гол — 4.5–5.5.
5. Провальный матч (много пропущенных при слабой игре вратаря, красная карточка, автогол, упущенные явные моменты при высоком xG без голов, разгромное поражение с фолами): 4.2–5.8.
6. Учитывай контекст: гол в проигранном 1:5 матче даёт меньше (напр. 6.9–7.3), чем победный гол в 1:0 (8.0–8.5); сухая победа повышает оценки защитникам и вратарю; разница в счёте, xG и ключевые события важнее сухой формулы.
7. ОБЯЗАТЕЛЬНО верни оценку ДЛЯ КАЖДОГО playerId из списка участников без исключения.

Верни строго один JSON-объект:
{
  "ratings": [
    { "id": "точный_playerId", "rating": 7.4, "note": "коротко за что оценка (4–8 слов по-русски)" }
  ],
  "motmId": "playerId лучшего игрока матча",
  "motmInterview": {
    "headline": "резкий нешаблонный заголовок флеш-интервью",
    "qa": [
      { "question": "первый колкий/неудобный вопрос журналиста под конкретный нерв этого матча (НЕ про тактику)", "answer": "живой эмоциональный ответ без пресс-штампов, в характере игрока (2–3 предложения)" },
      { "question": "второй острый вопрос про жёсткий стык, ошибку, трибуны или судейство", "answer": "нефильтрованный живой ответ: с самоиронией, злостью, уколом или коротким отказом" }
    ],
    "mood": "tense | irritated | proud | blunt | refusal | fired_up"
  }
}
Для motmInterview придумай 2–3 РАЗНЫХ вопроса и ответа в зависимости от событий матча. Запрещены стерильные штампы пресс-службы («рады победе», «отдали все силы», «единая семья») — говори живо, по характеру, позиции и возрасту игрока (молодой на адреналине, жёсткий ветеран, колючий бунтарь или сухой молчун). СТРОГО ЗАПРЕЩЕНО задавать вопросы про тактику, схемы или установку тренера — игрок говорит об игре, эпизодах, эмоциях, борьбе, партнёрах и болельщиках, без разбора тактики.`;

  const user = `Матч: ${homeName} ${homeScore}:${awayScore} ${awayName}${penNote}
Турнир: ${__srvCtx.compName(fixture) || fixture?.comp || ""} · ${__srvCtx.roundLabel(fixture) || ""}
Схемы: ${homeName} (${ctx?.lineup?.home?.formation || "4-3-3"}) — ${awayName} (${ctx?.lineup?.away?.formation || "4-3-3"})
Статистика команд:
• ${homeName}: владение ${possH}%, удары ${hT.sh ?? 0} (в створ ${hT.sot ?? 0}), xG ${hT.xg ?? 0}, угл ${hT.co ?? 0}, отб ${hT.tk ?? 0}, фолы ${hT.fo ?? 0}
• ${awayName}: владение ${possA}%, удары ${aT.sh ?? 0} (в створ ${aT.sot ?? 0}), xG ${aT.xg ?? 0}, угл ${aT.co ?? 0}, отб ${aT.tk ?? 0}, фолы ${aT.fo ?? 0}

Ключевые события матча:
${keySummary.length ? keySummary.join("\n") : "Спокойный матч без крупных инцидентов."}

Участники матча (ОБЯЗАТЕЛЬНО оцени каждого):
${playerLines.join("\n")}`;

  try {
    const res: any = await __srvCtx.aiCtx.run({ ai: true, calls: 0, cap: 2 }, async () =>
      __srvCtx.llmJSON(sys, user, { task: "match-ratings", temp: 0.4, max: 4200 })
    );
    return mergeMatchRatingsResult(baseRatings, res);
  } catch (e: any) {
    console.error("ИИ-оценки матча не получены:", e?.message || e);
    return {
      ratings: baseRatings,
      source: "unavailable",
      aiMotmId: null,
      aiMotmInterview: null,
      aiError: String(e?.message || e)
    };
  }
}
}
