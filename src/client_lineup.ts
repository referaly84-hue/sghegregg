// Lineup, intra-squad lineup, interactive pitch slots, subs & friendly rules editors
// Extracted from src/app_client.js and migrated to TypeScript.
export function registerClientLineup(__cliCtx: any) {
  Object.defineProperties(__cliCtx, {
    AC_FILT: { enumerable: true, configurable: true, get: () => AC_FILT, set: (v: any) => { AC_FILT = v; } },
    ADMIN_RENDER_SEQ: { enumerable: true, configurable: true, get: () => ADMIN_RENDER_SEQ, set: (v: any) => { ADMIN_RENDER_SEQ = v; } },
    ADM_FO_TAB: { enumerable: true, configurable: true, get: () => ADM_FO_TAB, set: (v: any) => { ADM_FO_TAB = v; } },
    ADM_RPL_TR_TAB: { enumerable: true, configurable: true, get: () => ADM_RPL_TR_TAB, set: (v: any) => { ADM_RPL_TR_TAB = v; } },
    ADM_TRQ_TAB: { enumerable: true, configurable: true, get: () => ADM_TRQ_TAB, set: (v: any) => { ADM_TRQ_TAB = v; } },
    AF: { enumerable: true, configurable: true, get: () => AF },
    AP_QUERY: { enumerable: true, configurable: true, get: () => AP_QUERY, set: (v: any) => { AP_QUERY = v; } },
    AP_TEAM_FILT: { enumerable: true, configurable: true, get: () => AP_TEAM_FILT, set: (v: any) => { AP_TEAM_FILT = v; } },
    AT: { enumerable: true, configurable: true, get: () => AT, set: (v: any) => { AT = v; } },
    BOT_MSG_CUSTOM_ID: { enumerable: true, configurable: true, get: () => BOT_MSG_CUSTOM_ID, set: (v: any) => { BOT_MSG_CUSTOM_ID = v; } },
    BOT_MSG_LAST_RES: { enumerable: true, configurable: true, get: () => BOT_MSG_LAST_RES, set: (v: any) => { BOT_MSG_LAST_RES = v; } },
    BOT_MSG_LINK_TEAM: { enumerable: true, configurable: true, get: () => BOT_MSG_LINK_TEAM, set: (v: any) => { BOT_MSG_LINK_TEAM = v; } },
    BOT_MSG_MODE: { enumerable: true, configurable: true, get: () => BOT_MSG_MODE, set: (v: any) => { BOT_MSG_MODE = v; } },
    BOT_MSG_PARSE: { enumerable: true, configurable: true, get: () => BOT_MSG_PARSE, set: (v: any) => { BOT_MSG_PARSE = v; } },
    BOT_MSG_Q: { enumerable: true, configurable: true, get: () => BOT_MSG_Q, set: (v: any) => { BOT_MSG_Q = v; } },
    BOT_MSG_SEL: { enumerable: true, configurable: true, get: () => BOT_MSG_SEL },
    BOT_MSG_TEXT: { enumerable: true, configurable: true, get: () => BOT_MSG_TEXT, set: (v: any) => { BOT_MSG_TEXT = v; } },
    CLIENT_POSES: { enumerable: true, configurable: true, get: () => CLIENT_POSES },
    PART_COMP: { enumerable: true, configurable: true, get: () => PART_COMP, set: (v: any) => { PART_COMP = v; } },
    PART_EXPANDED: { enumerable: true, configurable: true, get: () => PART_EXPANDED },
    PART_ONLY_CODES: { enumerable: true, configurable: true, get: () => PART_ONLY_CODES, set: (v: any) => { PART_ONLY_CODES = v; } },
    PART_Q: { enumerable: true, configurable: true, get: () => PART_Q, set: (v: any) => { PART_Q = v; } },
    PART_SORT: { enumerable: true, configurable: true, get: () => PART_SORT, set: (v: any) => { PART_SORT = v; } },
    PART_STATUS: { enumerable: true, configurable: true, get: () => PART_STATUS, set: (v: any) => { PART_STATUS = v; } },
    UR_FILT: { enumerable: true, configurable: true, get: () => UR_FILT, set: (v: any) => { UR_FILT = v; } },
    UR_Q: { enumerable: true, configurable: true, get: () => UR_Q, set: (v: any) => { UR_Q = v; } },
    UR_SORT: { enumerable: true, configurable: true, get: () => UR_SORT, set: (v: any) => { UR_SORT = v; } },
    bindFriendlyRulesControls: { enumerable: true, configurable: true, get: () => bindFriendlyRulesControls },
    clientAreExplicitSlotsCorrupted: { enumerable: true, configurable: true, get: () => clientAreExplicitSlotsCorrupted },
    clientFormationSlots: { enumerable: true, configurable: true, get: () => clientFormationSlots },
    clientGroupPitchNodes: { enumerable: true, configurable: true, get: () => clientGroupPitchNodes },
    clientMatchStartersToSlots: { enumerable: true, configurable: true, get: () => clientMatchStartersToSlots },
    clientNormPos: { enumerable: true, configurable: true, get: () => clientNormPos },
    clientPlayerPositions: { enumerable: true, configurable: true, get: () => clientPlayerPositions },
    clientPosBadgeHtml: { enumerable: true, configurable: true, get: () => clientPosBadgeHtml },
    clientPosLabel: { enumerable: true, configurable: true, get: () => clientPosLabel },
    intraLineupForm: { enumerable: true, configurable: true, get: () => intraLineupForm },
    lineupForm: { enumerable: true, configurable: true, get: () => lineupForm },
    readFriendlyRulesPayload: { enumerable: true, configurable: true, get: () => readFriendlyRulesPayload },
    renderFatigueBadge: { enumerable: true, configurable: true, get: () => renderFatigueBadge },
    renderFriendlyRulesControlsHtml: { enumerable: true, configurable: true, get: () => renderFriendlyRulesControlsHtml },
    resolveClientMatchFormat: { enumerable: true, configurable: true, get: () => resolveClientMatchFormat },
    resolveClientMatchSubRules: { enumerable: true, configurable: true, get: () => resolveClientMatchSubRules },
    resolveClientTieBreakerRule: { enumerable: true, configurable: true, get: () => resolveClientTieBreakerRule },
    resolveClientVarRule: { enumerable: true, configurable: true, get: () => resolveClientVarRule }
  });

const CLIENT_SUB_PRESETS : Record<string, any> = {
  none: { mode: 'none', maxSubs: 0, maxWindows: 0, maxBench: 12, label: 'без замен' },
  '1_1': { mode: '1_1', maxSubs: 1, maxWindows: 1, maxBench: 12, label: 'до 1 замены (1 окно)' },
  '2_2': { mode: '2_2', maxSubs: 2, maxWindows: 2, maxBench: 12, label: 'до 2 замен (2 окна)' },
  '3_3': { mode: '3_3', maxSubs: 3, maxWindows: 3, maxBench: 12, label: 'до 3 замен (3 окна)' },
  '4_3': { mode: '4_3', maxSubs: 4, maxWindows: 3, maxBench: 12, label: 'до 4 замен (3 окна)' },
  standard: { mode: 'standard', maxSubs: 5, maxWindows: 3, maxBench: 12, label: 'до 5 замен в 3 окна' },
  '5_3': { mode: 'standard', maxSubs: 5, maxWindows: 3, maxBench: 12, label: 'до 5 замен в 3 окна' },
  '5_free': { mode: '5_free', maxSubs: 5, maxWindows: null, maxBench: 14, label: 'до 5 замен (окна без ограничений)' },
  '6_3': { mode: '6_3', maxSubs: 6, maxWindows: 3, maxBench: 15, label: 'до 6 замен в 3 окна' },
  '6_4': { mode: '6_4', maxSubs: 6, maxWindows: 4, maxBench: 15, label: 'до 6 замен в 4 окна' },
  '7_4': { mode: '7_4', maxSubs: 7, maxWindows: 4, maxBench: 16, label: 'до 7 замен в 4 окна' },
  '8_4': { mode: '8_4', maxSubs: 8, maxWindows: 4, maxBench: 17, label: 'до 8 замен в 4 окна' },
  '9_5': { mode: '9_5', maxSubs: 9, maxWindows: 5, maxBench: 18, label: 'до 9 замен в 5 окон' },
  '10_free': { mode: '10_free', maxSubs: 10, maxWindows: null, maxBench: 20, label: 'до 10 замен (окна без ограничений)' },
  '11_free': { mode: '11_free', maxSubs: 11, maxWindows: null, maxBench: 22, label: 'до 11 замен (окна без ограничений)' },
  '15_free': { mode: '15_free', maxSubs: 15, maxWindows: null, maxBench: 25, label: 'до 15 замен (окна без ограничений)' },
  unlimited_3: { mode: 'unlim_3', maxSubs: null, maxWindows: 3, maxBench: 25, label: 'неограниченное количество замен (в 3 окна)' },
  unlim_3: { mode: 'unlim_3', maxSubs: null, maxWindows: 3, maxBench: 25, label: 'неограниченное количество замен (в 3 окна)' },
  unlimited: { mode: 'unlimited', maxSubs: null, maxWindows: null, maxBench: 25, label: 'неограниченное количество замен (окна без ограничений)' }
};
function formatClientSubRulesLabel(maxSubs: any, maxWindows: any) {
  if (maxSubs === 0) return 'без замен';
  const subsPart = maxSubs == null ? 'неограниченное количество замен' : (maxSubs === 1 ? 'до 1 замены' : `до ${maxSubs} замен`);
  if (maxSubs == null && maxWindows == null) return 'неограниченное количество замен (окна без ограничений)';
  const winPart = maxWindows == null ? 'окна без ограничений' : `в ${maxWindows} ${maxWindows === 1 ? 'окно' : (maxWindows >= 2 && maxWindows <= 4 ? 'окна' : 'окон')}`;
  return `${subsPart} (${winPart})`;
}
function parseClientSubFormatCode(code: any) {
  const s = String(code || '').trim().toLowerCase();
  if (!s || s === 'auto') return null;
  if (CLIENT_SUB_PRESETS[s]) {
    const p = CLIENT_SUB_PRESETS[s];
    return { mode: p.mode, maxSubs: p.maxSubs, maxWindows: p.maxWindows, maxBench: p.maxBench, label: p.label };
  }
  const clampN = (v: any, lo: any, hi: any) => Math.max(lo, Math.min(hi, v));
  const uw = s.match(/^(?:unlim|unlimited)_(\d{1,2})$/);
  if (uw) {
    const w = clampN(Number(uw[1]), 1, 30);
    return { mode: `unlim_${w}`, maxSubs: null, maxWindows: w, maxBench: 25 };
  }
  if (/^(?:unlim|unlimited)_(?:free|unlim|unlimited)$/.test(s)) {
    return { mode: 'unlimited', maxSubs: null, maxWindows: null, maxBench: 25 };
  }
  const nf = s.match(/^(\d{1,2})_(?:free|unlim|unlimited)$/);
  if (nf) {
    const n = clampN(Number(nf[1]), 0, 30);
    if (n === 0) return { mode: 'none', maxSubs: 0, maxWindows: 0, maxBench: 12, label: 'без замен' };
    return { mode: `${n}_free`, maxSubs: n, maxWindows: null, maxBench: n > 5 ? Math.min(30, n + 5) : 14 };
  }
  const pr = s.match(/^(\d{1,2})_(\d{1,2})$/);
  if (pr) {
    const n = clampN(Number(pr[1]), 0, 30);
    if (n === 0) return { mode: 'none', maxSubs: 0, maxWindows: 0, maxBench: 12, label: 'без замен' };
    const w = clampN(Number(pr[2]), 1, 30);
    return { mode: n === 5 && w === 3 ? 'standard' : `${n}_${w}`, maxSubs: n, maxWindows: w, maxBench: n > 5 ? Math.min(30, n + 5) : 12 };
  }
  return null;
}
function resolveClientMatchSubRules(f: any) {
  const clampN = (v: any, lo: any, hi: any) => Math.max(lo, Math.min(hi, v));
  if (f && f.subRules && typeof f.subRules === 'object') {
    const r = f.subRules;
    const ms = r.maxSubs === undefined ? 5 : r.maxSubs;
    const mw = r.maxWindows === undefined ? 3 : r.maxWindows;
    return {
      mode: r.mode || 'standard',
      maxSubs: ms,
      maxWindows: mw,
      maxBench: Number(r.maxBench) || (ms == null ? 25 : (ms > 5 ? Math.min(30, ms + 5) : 12)),
      unlimitedSubs: ms === null,
      unlimitedWindows: mw === null,
      isCustom: !!r.isCustom,
      label: r.label || formatClientSubRulesLabel(ms, mw)
    };
  }
  const make = (mode: any, maxSubs?: any, maxWindows?: any, maxBench?: any, isCustom?: any, label?: any) => {
    const compBench = maxSubs == null
      ? Math.max(25, maxBench || 25)
      : (maxSubs === 0 ? 12 : clampN(Math.max(maxBench || 12, maxSubs > 5 ? maxSubs + 5 : 12), 12, 30));
    return {
      mode,
      maxSubs,
      maxWindows,
      maxBench: compBench,
      unlimitedSubs: maxSubs === null,
      unlimitedWindows: maxWindows === null,
      isCustom: !!isCustom,
      label: label || formatClientSubRulesLabel(maxSubs, maxWindows)
    };
  };
  const comp = String(f?.comp || '').trim().toLowerCase();
  const isFriendlyLike = comp === 'friendly_match' || comp === 'friendly' || comp === 'intra_squad' || !!f?.intraSquad || !!f?.friendlyId || (!comp && f && ('conditions' in f || 'subFormat' in f || 'friendlySubFormat' in f));
  if (!isFriendlyLike) return make('standard', 5, 3, 12, false, CLIENT_SUB_PRESETS.standard.label);
  const expRaw = String(f?.friendlySubFormat || f?.subFormat || '').trim().toLowerCase();
  if (expRaw === 'custom') {
    const ms = f?.subUnlimited ? null : clampN(Math.round(Number(f?.customMaxSubs ?? 5)), 0, 30);
    const mw = ms === 0 ? 0 : (f?.winUnlimited ? null : clampN(Math.round(Number(f?.customMaxWindows ?? 3) || 3), 1, 30));
    const isCust = !(ms === 5 && mw === 3);
    const mKey = ms === 0 ? 'none' : (ms == null ? (mw == null ? 'unlimited' : `unlim_${mw}`) : (mw == null ? `${ms}_free` : (ms === 5 && mw === 3 ? 'standard' : `${ms}_${mw}`)));
    return make(mKey, ms, mw, ms == null ? 25 : 12, isCust);
  }
  const parsed = parseClientSubFormatCode(expRaw);
  if (parsed) {
    return make(parsed.mode, parsed.maxSubs, parsed.maxWindows, parsed.maxBench || 12, !(parsed.maxSubs === 5 && parsed.maxWindows === 3), parsed.label);
  }
  const text = String(f?.friendlyConditions || f?.conditions || f?.note || '').toLowerCase().replace(/ё/g, 'е');
  if (!text) return make('standard', 5, 3, 12, false, CLIENT_SUB_PRESETS.standard.label);
  const noSubsRe = /(?:без\s+замен|замен\s+нет|\b0\s*замен|без\s+права\s+на\s+замен)/i;
  const unlimSubsRe = /(?:неограниченн[а-я]*\s+(?:количеств[а-я]*\s+|числ[а-я]*\s+)?замен|замен[аы]?\s+(?:не\s+ограничен[а-я]*|без\s+ограничени[йя]|без\s+лимита|безлимит)|без\s+(?:всяких\s+)?ограничени[йя]\s+(?:по\s+|на\s+)?замен|без\s+лимит[а]?\s+(?:по\s+|на\s+)?замен|безлимит[а-я]*\s+(?:по\s+|на\s+)?замен|(?:любое|сколько\s+угодно)\s+(?:количество\s+|число\s+)?замен|свободн(?:ые|ых)\s+замен|обратн(?:ые|ых)\s+замен|∞\s*замен|замен\s*[:-]?\s*∞)/i;
  const genericUnlimRe = /(?:\bбез\s+ограничений\b|\bбез\s+лимита\b|\bбезлимит\b|\bнеограниченн(?:ое|о|ые|ых)?\b)/i;
  const numSubMatch = text.match(/(?:до|максимум|не\s+более)?\s*(\d{1,2})\s*замен[аы]?/i) || text.match(/замен[аы]?\s*[:-]?\s*(\d{1,2})/i);
  const unlimWinRe = /(?:окн[ао]\s+без\s+ограничени|без\s+ограничени[йя]\s+(?:по\s+)?(?:окн|слот)|без\s+ок[о]?н|без\s+лимит[а]?\s+(?:по\s+)?(?:окнам|слотам)|любое\s+(?:число|количество)\s+(?:окон|слотов)|неограниченн[а-я]*\s+(?:числ[а-я]*\s+|количеств[а-я]*\s+)?(?:окон|слотов))/i;
  const numWinMatch: any = text.match(/(?:до|максимум|в)?\s*(\d{1,2})\s*(?:окн[ао]?|окон|слот[аов]*)/i);
  if (unlimSubsRe.test(text) || (genericUnlimRe.test(text) && !numSubMatch && !noSubsRe.test(text) && !/только\s+по\s+окнам/i.test(text))) {
    const win = numWinMatch ? clampN(Number(numWinMatch[1]), 1, 30) : null;
    return make(win == null ? 'unlimited' : `unlim_${win}`, null, win, 25, true);
  }
  if (noSubsRe.test(text)) return make('none', 0, 0, 12, true, 'без замен');
  if (numSubMatch) {
    const maxSubs = clampN(Number(numSubMatch[1]), 0, 30);
    const maxWindows = unlimWinRe.test(text) ? null : numWinMatch ? clampN(Number(numWinMatch[1]), 1, 30) : (maxSubs === 0 ? 0 : (maxSubs > 5 ? null : Math.min(3, maxSubs)));
    const maxBench = maxSubs > 5 ? Math.min(30, Math.max(15, maxSubs + 5)) : 12;
    const isCustom = maxSubs !== 5 || maxWindows !== 3;
    return make(isCustom ? (maxWindows == null ? `${maxSubs}_free` : `${maxSubs}_${maxWindows}`) : 'standard', maxSubs, maxWindows, maxBench, isCustom);
  }
  if (unlimWinRe.test(text) || numWinMatch) {
    const maxWindows = unlimWinRe.test(text) ? null : clampN(Number(numWinMatch[1]), 1, 30);
    const isCustom = maxWindows !== 3;
    return make(isCustom ? (maxWindows == null ? '5_free' : `5_${maxWindows}`) : 'standard', 5, maxWindows, 12, isCustom);
  }
  return make('standard', 5, 3, 12, false, CLIENT_SUB_PRESETS.standard.label);
}
const CLIENT_MATCH_FORMAT_PRESETS : Record<string, any> = {
  standard: { mode: '2x45', periodsCount: 2, periodMinutes: 45, label: '2 тайма по 45 мин (90 мин)' },
  '2x60': { mode: '2x60', periodsCount: 2, periodMinutes: 60, label: '2 тайма по 60 мин (120 мин)' },
  '2x50': { mode: '2x50', periodsCount: 2, periodMinutes: 50, label: '2 тайма по 50 мин (100 мин)' },
  '2x45': { mode: '2x45', periodsCount: 2, periodMinutes: 45, label: '2 тайма по 45 мин (90 мин)' },
  '2x40': { mode: '2x40', periodsCount: 2, periodMinutes: 40, label: '2 тайма по 40 мин (80 мин)' },
  '2x35': { mode: '2x35', periodsCount: 2, periodMinutes: 35, label: '2 тайма по 35 мин (70 мин)' },
  '2x30': { mode: '2x30', periodsCount: 2, periodMinutes: 30, label: '2 тайма по 30 мин (60 мин)' },
  '2x25': { mode: '2x25', periodsCount: 2, periodMinutes: 25, label: '2 тайма по 25 мин (50 мин)' },
  '2x20': { mode: '2x20', periodsCount: 2, periodMinutes: 20, label: '2 тайма по 20 мин (40 мин)' },
  '2x15': { mode: '2x15', periodsCount: 2, periodMinutes: 15, label: '2 тайма по 15 мин (30 мин)' },
  '2x10': { mode: '2x10', periodsCount: 2, periodMinutes: 10, label: '2 тайма по 10 мин (20 мин)' },
  '3x45': { mode: '3x45', periodsCount: 3, periodMinutes: 45, label: '3 тайма по 45 мин (135 мин)' },
  '3x40': { mode: '3x40', periodsCount: 3, periodMinutes: 40, label: '3 тайма по 40 мин (120 мин)' },
  '3x35': { mode: '3x35', periodsCount: 3, periodMinutes: 35, label: '3 тайма по 35 мин (105 мин)' },
  '3x30': { mode: '3x30', periodsCount: 3, periodMinutes: 30, label: '3 тайма по 30 мин (90 мин)' },
  '3x25': { mode: '3x25', periodsCount: 3, periodMinutes: 25, label: '3 тайма по 25 мин (75 мин)' },
  '3x20': { mode: '3x20', periodsCount: 3, periodMinutes: 20, label: '3 тайма по 20 мин (60 мин)' },
  '3x15': { mode: '3x15', periodsCount: 3, periodMinutes: 15, label: '3 тайма по 15 мин (45 мин)' },
  '4x30': { mode: '4x30', periodsCount: 4, periodMinutes: 30, label: '4 тайма по 30 мин (120 мин)' },
  '4x25': { mode: '4x25', periodsCount: 4, periodMinutes: 25, label: '4 тайма по 25 мин (100 мин)' },
  '4x20': { mode: '4x20', periodsCount: 4, periodMinutes: 20, label: '4 тайма по 20 мин (80 мин)' },
  '4x15': { mode: '4x15', periodsCount: 4, periodMinutes: 15, label: '4 тайма по 15 мин (60 мин)' },
  '1x90': { mode: '1x90', periodsCount: 1, periodMinutes: 90, label: '1 тайм · 90 мин (без перерыва)' },
  '1x60': { mode: '1x60', periodsCount: 1, periodMinutes: 60, label: '1 тайм · 60 мин (без перерыва)' },
  '1x45': { mode: '1x45', periodsCount: 1, periodMinutes: 45, label: '1 тайм · 45 мин (без перерыва)' },
  '1x30': { mode: '1x30', periodsCount: 1, periodMinutes: 30, label: '1 тайм · 30 мин (без перерыва)' },
  '1x20': { mode: '1x20', periodsCount: 1, periodMinutes: 20, label: '1 тайм · 20 мин (без перерыва)' }
};
const CLIENT_MATCH_FORMAT_OPTIONS_HTML = `
  <option value="auto">По условиям (по умолчанию 2×45 = 90 мин)</option>
  <optgroup label="2 тайма (классика и укороченные)">
    <option value="2x45">Стандарт: 2 тайма по 45 мин (90 мин)</option>
    <option value="2x60">2 тайма по 60 мин (120 мин)</option>
    <option value="2x50">2 тайма по 50 мин (100 мин)</option>
    <option value="2x40">2 тайма по 40 мин (80 мин)</option>
    <option value="2x35">2 тайма по 35 мин (70 мин)</option>
    <option value="2x30">2 тайма по 30 мин (60 мин)</option>
    <option value="2x25">2 тайма по 25 мин (50 мин)</option>
    <option value="2x20">2 тайма по 20 мин (40 мин)</option>
    <option value="2x15">Блиц: 2 тайма по 15 мин (30 мин)</option>
    <option value="2x10">Блиц: 2 тайма по 10 мин (20 мин)</option>
  </optgroup>
  <optgroup label="3 тайма (формат сборов)">
    <option value="3x45">3 тайма по 45 мин (135 мин)</option>
    <option value="3x40">3 тайма по 40 мин (120 мин)</option>
    <option value="3x35">3 тайма по 35 мин (105 мин)</option>
    <option value="3x30">3 тайма по 30 мин (90 мин)</option>
    <option value="3x25">3 тайма по 25 мин (75 мин)</option>
    <option value="3x20">3 тайма по 20 мин (60 мин)</option>
    <option value="3x15">3 тайма по 15 мин (45 мин)</option>
  </optgroup>
  <optgroup label="4 тайма / четверти">
    <option value="4x30">4 тайма по 30 мин (120 мин)</option>
    <option value="4x25">4 тайма по 25 мин (100 мин)</option>
    <option value="4x20">4 тайма по 20 мин (80 мин)</option>
    <option value="4x15">4 тайма по 15 мин (60 мин)</option>
  </optgroup>
  <optgroup label="1 тайм (без перерыва)">
    <option value="1x90">1 тайм · 90 мин (без перерыва)</option>
    <option value="1x60">1 тайм · 60 мин (без перерыва)</option>
    <option value="1x45">1 тайм · 45 мин (без перерыва)</option>
    <option value="1x30">1 тайм · 30 мин (без перерыва)</option>
    <option value="1x20">1 тайм · 20 мин (без перерыва)</option>
  </optgroup>
  <option value="custom">✏️ Свой формат (ввести таймы и минуты вручную)</option>
`;
function buildClientSubOptionsHtml(autoLabel: any = 'По тексту заметки (по умолчанию 5 / 3 окна)') {
  return `
    <option value="auto">${__cliCtx.e(autoLabel)}</option>
    <optgroup label="Малые и классические">
      <option value="none">Без замен (0)</option>
      <option value="1_1">До 1 замены (1 окно)</option>
      <option value="2_2">До 2 замен (2 окна)</option>
      <option value="3_3">До 3 замен (3 окна)</option>
      <option value="4_3">До 4 замен (3 окна)</option>
      <option value="standard">Стандарт: до 5 замен (3 окна)</option>
      <option value="5_free">До 5 замен (окна без ограничений)</option>
    </optgroup>
    <optgroup label="Расширенные для сборов и спаррингов">
      <option value="6_3">До 6 замен (3 окна)</option>
      <option value="6_4">До 6 замен (4 окна)</option>
      <option value="7_4">До 7 замен (4 окна)</option>
      <option value="8_4">До 8 замен (4 окна)</option>
      <option value="9_5">До 9 замен (5 окон)</option>
      <option value="10_free">До 10 замен (окна без ограничений)</option>
      <option value="11_free">До 11 замен (окна без ограничений · полная смена)</option>
      <option value="15_free">До 15 замен (окна без ограничений)</option>
    </optgroup>
    <optgroup label="Безлимит">
      <option value="unlim_3">Неограниченно замен (в 3 окна)</option>
      <option value="unlimited">Неограниченно замен и окон (полный безлимит)</option>
    </optgroup>
    <option value="custom">✏️ Свои правила (ввести замены и окна вручную)</option>
  `;
}
function resolveClientMatchFormat(f: any) {
  const clampN = (v: any, lo: any, hi: any) => Math.max(lo, Math.min(hi, v));
  const make = (pc: any, pm?: any, isCustom?: any) => {
    const pCnt = clampN(Math.round(pc || 2), 1, 6);
    const maxPm = Math.min(90, Math.max(5, Math.floor(240 / pCnt)));
    const pMin = clampN(Math.round(pm || 45), 5, maxPm);
    const totalMinutes = pCnt * pMin;
    const tWord = pCnt >= 2 && pCnt <= 4 ? 'тайма' : 'таймов';
    const label = pCnt === 1 ? `1 тайм · ${pMin} мин (без перерыва)` : `${pCnt} ${tWord} по ${pMin} мин (${totalMinutes} мин)`;
    return { mode: `${pCnt}x${pMin}`, periodsCount: pCnt, periodMinutes: pMin, totalMinutes, isCustom: !!isCustom, label };
  };
  if (f && f.matchFormat && typeof f.matchFormat === 'object' && Number.isFinite(Number(f.matchFormat.totalMinutes))) {
    const mf = f.matchFormat;
    return make(mf.periodsCount, mf.periodMinutes, mf.isCustom);
  }
  const comp = String(f?.comp || '').trim().toLowerCase();
  const isFriendlyLike = comp === 'friendly_match' || comp === 'friendly' || comp === 'intra_squad' || !!f?.intraSquad || !!f?.friendlyId || (!comp && f && ('conditions' in f || 'matchFormat' in f || 'friendlyMatchFormat' in f));
  if (!isFriendlyLike) return make(2, 45, false);
  const exp = String(f?.friendlyMatchFormat || f?.matchFormat || '').trim().toLowerCase().replace(/х/g, 'x');
  if (exp === 'custom') {
    const pc = clampN(Math.round(Number(f?.customPeriods ?? f?.periodsCount ?? 2) || 2), 1, 6);
    const pm = Number(f?.customPeriodMinutes ?? f?.periodMinutes ?? 45) || 45;
    return make(pc, pm, !(pc === 2 && pm === 45));
  }
  if (exp && exp !== 'auto') {
    if (CLIENT_MATCH_FORMAT_PRESETS[exp]) {
      const p = CLIENT_MATCH_FORMAT_PRESETS[exp];
      return make(p.periodsCount, p.periodMinutes, !(p.periodsCount === 2 && p.periodMinutes === 45));
    }
    const mm = exp.match(/^([1-6])x(\d{1,3})$/);
    if (mm) return make(Number(mm[1]), Number(mm[2]), !(Number(mm[1]) === 2 && Number(mm[2]) === 45));
  }
  const rawText = String(f?.friendlyConditions || f?.conditions || f?.note || '').toLowerCase().replace(/ё/g, 'е');
  if (!rawText) return make(2, 45, false);
  let text = rawText
    .replace(/(?:если|при|в\s+случае)\s+(?:ничь[а-я]*|ничейн[а-я]+\s+[а-я]+|равн[а-я]+\s+сч[её]т[а-я]*)\s*,?\s*(?:то\s+)?(?:(?:одп\.?|доп\.?|дополнительн[а-я]*|овертайм[а-я]*|экстра-?тайм[а-я]*|сразу\s+пенальти|сери[яию]\s+пенальти|пенальти|золот[а-я]+\s+гол|без\s+пенальти)[^,.;!\n]*)*/gi, ' ')
    .replace(/(?:одп\.?|доп\.?|дополнительн[а-я]*|овертайм[а-я]*|экстра-?тайм[а-я]*)\s*(?:врем[а-я]*)?[^,.;!\n]*/gi, ' ')
    .replace(/(?:сери[яию]\s+(?:послематчевых\s+)?пенальти|послематчев[а-я]*\s+пенальти|пенальти\s+в\s+любом\s+случае|по\s+\d{1,2}\s+(?:пенальти|удар[аов]*))[^,.;!\n]*/gi, ' ')
    .replace(/\s+/g, ' ').trim();
  if (!text) return make(2, 45, false);
  const nxm = text.match(/\b([1-6])\s*[xх*]\s*(\d{1,3})\b/);
  if (nxm) return make(Number(nxm[1]), Number(nxm[2]), !(Number(nxm[1]) === 2 && clampN(Number(nxm[2]), 5, 90) === 45));
  const halves = text.match(/\b([1-6])\s*(?:тайм(?:а|ов)?|период(?:а|ов)?|четверт(?:ь|и|ей)?|отрез(?:ок|ка|ков)|по)\s*(?:по\s+)?(\d{1,3})\s*(?:мин(?:ут[аы]?)?|')?/);
  if (halves) return make(Number(halves[1]), Number(halves[2]), !(Number(halves[1]) === 2 && clampN(Number(halves[2]), 5, 90) === 45));
  const single = text.match(/(?:без\s+перерыва|одним?\s+тайм(?:ом)?)\s*(?:на\s+|по\s+)?(\d{1,3})\s*(?:мин|')?/);
  if (single) return make(1, clampN(Number(single[1]), 5, 90), true);
  return make(2, 45, false);
}
function resolveClientVarRule(f: any) {
  const makeVar = (mode: any, enabled: any, isCustom: any) => ({
    mode,
    enabled: !!enabled,
    isCustom: !!isCustom,
    label: enabled ? 'С системой VAR (включён)' : 'Без VAR (выключен)',
    shortLabel: enabled ? 'VAR вкл.' : 'Без VAR'
  });
  if (f && typeof f.varEnabled === 'boolean') {
    return makeVar(f.varEnabled ? 'on' : 'off', f.varEnabled, true);
  }
  if (f && f.varInfo && typeof f.varInfo === 'object' && typeof f.varInfo.enabled === 'boolean') {
    return f.varInfo;
  }
  const comp = String(f?.comp || '').trim().toLowerCase();
  const isFriendlyLike = comp === 'friendly_match' || comp === 'friendly' || comp === 'intra_squad' || !!f?.intraSquad || !!f?.friendlyId || (!comp && f && ('conditions' in f || 'varMode' in f || 'friendlyVarMode' in f));
  if (isFriendlyLike) {
    const rawMode = String(f?.friendlyVarMode ?? f?.varMode ?? 'auto').trim().toLowerCase();
    if (rawMode === 'on' || rawMode === 'true' || rawMode === '1') return makeVar('on', true, true);
    if (rawMode === 'off' || rawMode === 'false' || rawMode === '0') return makeVar('off', false, false);
    const text = String(f?.friendlyConditions || f?.conditions || f?.note || '').toLowerCase().replace(/ё/g, 'е');
    if (/(?:без\s+(?:системы\s+)?(?:вар|var)|(?:вар|var)\s*(?:выкл|откл|нет|не\s+нуж)|отключить\s+(?:вар|var))/i.test(text)) {
      return makeVar('off', false, false);
    }
    if (/(?:с\s+(?:системой\s+)?(?:вар|var)|(?:вар|var)\s*(?:вкл|да|есть|работает)|включить\s+(?:вар|var)|подключить\s+(?:вар|var))/i.test(text)) {
      return makeVar('on', true, true);
    }
    return makeVar('off', false, false);
  }
  const sup = comp === 'rpl' || comp === 'supercup' || comp === 'playoff' || comp === 'playoff_rpl_fnl' || comp.startsWith('tournament_') || (comp === 'cup' && __cliCtx.clientFixtureSupportsVar(f));
  return makeVar(sup ? 'on' : 'off', sup, false);
}
function resolveClientTieBreakerRule(f: any) {
  const clampN = (v: any, lo: any, hi: any) => Math.max(lo, Math.min(hi, v));
  const buildRule = (mode: any, epRaw: any, epmRaw: any, ggRaw: any, kicksRaw: any, isCustom: any) => {
    const ep = clampN(Math.round(epRaw || 2), 1, 2);
    const epm = clampN(Math.round(epmRaw || 15), 3, 30);
    const etTotal = ep * epm;
    const kicks = clampN(Math.round(kicksRaw || 5), 1, 10);
    const hasExtraTime = mode === 'extra_then_penalties' || mode === 'extra_only';
    const hasShootout = mode === 'extra_then_penalties' || mode === 'penalties' || mode === 'always_penalties';
    const alwaysShootout = mode === 'always_penalties';
    const etFmtLabel = ep === 1 ? `1×${epm} мин` : `2×${epm} (${etTotal} мин)`;
    const kicksNote = kicks !== 5 ? ` (по ${kicks} уд.)` : '';
    const ggNote = ggRaw ? ' · золотой гол' : '';
    let label = 'При ничьей — ничья';
    let shortLabel = 'Ничья (без доп.)';
    if (mode === 'extra_then_penalties') {
      label = `При ничьей — доп. время ${etFmtLabel}${ggNote}, затем пенальти${kicksNote}`;
      shortLabel = `Доп. ${etFmtLabel}${ggNote} + пен.`;
    } else if (mode === 'extra_only') {
      label = `При ничьей — доп. время ${etFmtLabel}${ggNote} (без пенальти)`;
      shortLabel = `Доп. ${etFmtLabel}${ggNote}`;
    } else if (mode === 'penalties') {
      label = `При ничьей — сразу серия пенальти${kicksNote}`;
      shortLabel = `Сразу пенальти${kicksNote}`;
    } else if (mode === 'always_penalties') {
      label = `После матча — серия пенальти при любом счёте${kicksNote}`;
      shortLabel = `Пенальти всегда${kicksNote}`;
    } else if (mode === 'playoff') {
      label = 'Плей-офф (пенальти по регламенту)';
      shortLabel = 'Регламент плей-офф';
    }
    return {
      mode,
      hasExtraTime,
      hasShootout,
      alwaysShootout,
      extraPeriodsCount: ep,
      extraPeriodMinutes: epm,
      extraTotalMinutes: etTotal,
      goldenGoal: !!(hasExtraTime && ggRaw),
      shootoutKicks: kicks,
      isCustom: !!isCustom,
      label,
      shortLabel
    };
  };
  if (f && f.tieBreakerRule && typeof f.tieBreakerRule === 'object' && 'hasExtraTime' in f.tieBreakerRule) {
    return f.tieBreakerRule;
  }
  if (f && f.tieBreakerInfo && typeof f.tieBreakerInfo === 'object' && 'hasExtraTime' in f.tieBreakerInfo) {
    return f.tieBreakerInfo;
  }
  const comp = String(f?.comp || '').trim().toLowerCase();
  const isFriendlyLike = comp === 'friendly_match' || comp === 'friendly' || comp === 'intra_squad' || !!f?.intraSquad || !!f?.friendlyId || (!comp && f && ('conditions' in f || 'tieBreakerMode' in f || 'friendlyTieBreaker' in f));
  if (!isFriendlyLike) {
    if (comp === 'cup' || comp === 'supercup') return buildRule('penalties', 2, 15, false, 5, false);
    if (comp === 'playoff' || comp === 'playoff_rpl_fnl') return buildRule('playoff', 2, 15, false, 5, false);
    return buildRule('none', 2, 15, false, 5, false);
  }
  const rawText = String(f?.friendlyConditions || f?.conditions || f?.note || '').toLowerCase().replace(/ё/g, 'е');
  const expMode = String(f?.friendlyTieBreaker ?? f?.tieBreakerMode ?? 'auto').trim().toLowerCase();
  const expCode = String(f?.friendlyExtraFormat ?? f?.extraFormat ?? '').trim().toLowerCase().replace(/х/g, 'x');
  const codeMatch = expCode.match(/^([12])x(\d{1,2})$/);
  let ep = codeMatch ? Number(codeMatch[1]) : (Number(f?.extraPeriods ?? f?.friendlyExtraPeriods) || 2);
  let epm = codeMatch ? Number(codeMatch[2]) : (Number(f?.extraPeriodMinutes ?? f?.friendlyExtraPeriodMinutes) || 15);
  let gg = Boolean(f?.friendlyGoldenGoal ?? f?.goldenGoal);
  let kicks = Number(f?.friendlyShootoutKicks ?? f?.shootoutKicks);
  kicks = Number.isFinite(kicks) && kicks > 0 ? clampN(Math.round(kicks), 1, 10) : 5;
  const etClause = rawText.match(/(?:одп\.?|доп\.?|дополнительн[а-я]*|овертайм[а-я]*|экстра-?тайм[а-я]*)\s*(?:врем[а-я]*)?([^.;!\n]*)/i);
  if (etClause && !codeMatch && !f?.extraPeriods && !f?.extraPeriodMinutes) {
    const sub = String(etClause[1] || '');
    const nxm = sub.match(/\b([12])\s*[xх*]\s*(\d{1,2})\b/) || sub.match(/\b([12])\s*(?:тайм(?:а|ов)?|по)\s*(?:по\s+)?(\d{1,2})\s*(?:мин[а-я]*|')?/);
    if (nxm) {
      ep = clampN(Number(nxm[1]), 1, 2);
      epm = clampN(Number(nxm[2]), 3, 30);
    } else {
      const sMin = sub.match(/\b(\d{1,2})\s*(?:мин[а-я]*|')/);
      if (sMin) {
        const tot = clampN(Number(sMin[1]), 3, 60);
        if (tot >= 20 && tot % 2 === 0) { ep = 2; epm = clampN(tot / 2, 3, 30); }
        else { ep = 1; epm = clampN(tot, 3, 30); }
      }
    }
  }
  if (!gg && /(?:золот[а-я]+\s+гол|до\s+(?:первого|1-?го|одного)\s+гол[а]?|правил[оа]\s+золотого\s+гола)/i.test(rawText)) gg = true;
  const km = rawText.match(/(?:по\s*(\d{1,2})\s*(?:пенальти|удар[аов]*)|сери[яи]\s+пенальти\s*(?:по|из)\s*(\d{1,2}))/i);
  if (km && !(Number(f?.friendlyShootoutKicks ?? f?.shootoutKicks) > 0)) kicks = clampN(Number(km[1] || km[2]), 1, 10);
  if (expMode && expMode !== 'auto') {
    return buildRule(expMode, ep, epm, gg, kicks, expMode !== 'none');
  }
  if (!rawText) return buildRule('none', ep, epm, false, 5, false);
  const hasAlwaysPenText = /(?:пенальти\s+в\s+любом\s+случае|сери[яи]\s+пенальти\s+(?:в\s+любом\s+случае|независимо\s+от\s+сч[её]та|после\s+матча\s+при\s+любом)|обязательн[а-я]+\s+сери[яи]\s+пенальти)/i.test(rawText);
  const noPenText = /(?:без\s+(?:серии\s+)?пенальти|пенальти\s+не\s+(?:бь[юё]т|провод|нужн)|без\s+11-?метровых)/i.test(rawText);
  const noEtText = /(?:без\s+(?:одп|доп\.?|дополнительн[а-я]*)\s*врем|сразу\s+(?:сери[яи]\s+)?пенальти|без\s+овертайм)/i.test(rawText);
  const hasEtText = /(?:одп\.?\s*врем|доп\.?\s*врем|дополнительн[а-я]*\s+врем|овертайм|экстра-?тайм|золот[а-я]+\s+гол)/i.test(rawText);
  const hasPenText = /(?:сери[яию]\s+(?:послематчевых\s+)?пенальти|послематчев[а-я]*\s+пенальти|сразу\s+пенальти|(?:если|при|в\s+случае)\s+(?:ничь[а-я]*|ничейн[а-я]+|равн[а-я]+\s+сч[её]т)[^.;!\n]{0,60}пенальти|по\s+\d{1,2}\s*(?:пенальти|удар[аов]*\s*(?:пенальти)?)|по\s+пенальти|11-?метров[а-я]*\s+сери)/i.test(rawText) || (hasEtText && /(?:затем|потом|далее|и)\s+пенальти/i.test(rawText));
  if (hasAlwaysPenText) return buildRule('always_penalties', ep, epm, gg, kicks, true);
  if (hasEtText && !noEtText) return buildRule(noPenText ? 'extra_only' : 'extra_then_penalties', ep, epm, gg, kicks, true);
  if (hasPenText && !noPenText) return buildRule('penalties', ep, epm, false, kicks, true);
  return buildRule('none', ep, epm, false, 5, false);
}
function renderFriendlyRulesControlsHtml(prefix: any, opts: any = {}) {
  const formatLabel = opts.formatLabel || 'Формат спарринга (таймы и длительность)';
  const subsAutoLabel = opts.subsAutoLabel || 'По тексту заметки (по умолчанию 5 / 3 окна)';
  return `
    <div style="background:var(--soft);border:1px solid var(--border);border-radius:8px;padding:12px;margin-top:10px">
      <div style="font-weight:700;font-size:13px;margin-bottom:8px;display:flex;align-items:center;gap:6px">⚙️ Правила матча / спарринга</div>
      <div class="row" style="gap:10px;flex-wrap:wrap;align-items:flex-end">
        <div style="flex:1.2;min-width:210px">
          <label class="small" style="display:block">${__cliCtx.e(formatLabel)}<br>
            <select id="${prefix}_match_format" style="width:100%">${CLIENT_MATCH_FORMAT_OPTIONS_HTML}</select>
          </label>
          <div id="${prefix}_mf_custom_row" class="row" style="display:none;gap:8px;flex-wrap:wrap;margin-top:6px;padding:8px;background:#fff;border:1px dashed #93c5fd;border-radius:6px">
            <label class="small" style="flex:1;min-width:95px">Таймов (1–6)<br><input type="number" id="${prefix}_mf_periods" min="1" max="6" value="2" style="width:100%"></label>
            <label class="small" style="flex:1;min-width:110px">Минут в тайме (5–90)<br><input type="number" id="${prefix}_mf_minutes" min="5" max="90" value="45" style="width:100%"></label>
          </div>
        </div>
        <div style="flex:1.2;min-width:210px">
          <label class="small" style="display:block">Формат замен<br>
            <select id="${prefix}_subs_mode" style="width:100%">${buildClientSubOptionsHtml(subsAutoLabel)}</select>
          </label>
          <div id="${prefix}_sub_custom_row" class="row" style="display:none;gap:8px;flex-wrap:wrap;margin-top:6px;padding:8px;background:#fff;border:1px dashed #93c5fd;border-radius:6px;align-items:flex-end">
            <label class="small" style="flex:1;min-width:95px">Макс. замен (0–30)<br><input type="number" id="${prefix}_sub_max" min="0" max="30" value="5" style="width:100%"></label>
            <label class="small" style="flex:1;min-width:95px">Окон (1–30)<br><input type="number" id="${prefix}_sub_win" min="1" max="30" value="3" style="width:100%"></label>
            <div style="width:100%;display:flex;gap:12px;flex-wrap:wrap;margin-top:2px">
              <label class="small" style="display:inline-flex;align-items:center;gap:4px;cursor:pointer"><input type="checkbox" id="${prefix}_sub_unlim"> Безлимит замен</label>
              <label class="small" style="display:inline-flex;align-items:center;gap:4px;cursor:pointer"><input type="checkbox" id="${prefix}_sub_win_unlim"> Окна без ограничений</label>
            </div>
          </div>
        </div>
        <div style="flex:1.1;min-width:210px">
          <label class="small" style="display:block">При ничьей / пенальти<br>
            <select id="${prefix}_tie_breaker" style="width:100%">
              <option value="auto">📝 По тексту условий (по умолч. ничья)</option>
              <option value="none">🤝 Ничья (без доп. времени и пенальти)</option>
              <option value="extra_then_penalties">⏱ Доп. время + серия пенальти</option>
              <option value="extra_only">⏱ Только доп. время (без пенальти)</option>
              <option value="penalties">🥅 Сразу серия пенальти</option>
              <option value="always_penalties">🎯 Серия пенальти при любом счёте</option>
            </select>
          </label>
          <div id="${prefix}_tb_custom_row" class="row" style="display:none;gap:8px;flex-wrap:wrap;margin-top:6px;padding:8px;background:#fff;border:1px dashed #93c5fd;border-radius:6px;align-items:flex-end">
            <div id="${prefix}_tb_et_fields" class="row" style="gap:8px;flex-wrap:wrap;width:100%">
              <label class="small" style="flex:1;min-width:95px">Доп. таймов<br><select id="${prefix}_tb_ep" style="width:100%"><option value="2">2 тайма</option><option value="1">1 тайм</option></select></label>
              <label class="small" style="flex:1;min-width:100px">Мин. в доп. тайме (3–30)<br><input type="number" id="${prefix}_tb_epm" min="3" max="30" value="15" style="width:100%"></label>
              <label class="small" style="width:100%;display:inline-flex;align-items:center;gap:5px;cursor:pointer"><input type="checkbox" id="${prefix}_tb_gg"> 🥇 Правило золотого гола (до 1-го гола в доп. время)</label>
            </div>
            <div id="${prefix}_tb_pen_fields" style="width:100%">
              <label class="small" style="display:block">Ударов в серии пенальти на команду (1–10)<br><input type="number" id="${prefix}_tb_kicks" min="1" max="10" value="5" style="width:100%;max-width:120px"></label>
            </div>
          </div>
        </div>
        <div style="flex:0.85;min-width:180px">
          <label class="small" style="display:block">Система VAR<br>
            <select id="${prefix}_var_mode" style="width:100%">
              <option value="off">🚫 Без VAR (выключен)</option>
              <option value="on">📺 С системой VAR (включён)</option>
              <option value="auto">📝 По тексту условий (по умолч. выкл.)</option>
            </select>
          </label>
        </div>
        <div style="flex:1.15;min-width:220px">
          <label class="small" style="display:block">Формат проведения (трансляция)<br>
            <select id="${prefix}_friendly_privacy" style="width:100%">
              <option value="open">🔓 Открытый (трансляция в канал)</option>
              <option value="closed">🔒 Закрытый (только в боте команд)</option>
            </select>
          </label>
        </div>
      </div>
      <div class="muted small" style="margin-top:6px">💡 В закрытом формате матч не публикуется в общий Telegram-канал — ход игры, события и итог приходят только в личный бот привязанным участникам команд (удобно для тестирования тактик).</div>
      <div id="${prefix}_rules_preview" class="small" style="margin-top:8px;padding:6px 10px;border-radius:6px;background:#eff6ff;border:1px solid #bfdbfe;color:#1e3a8a"></div>
    </div>
  `;
}
function readFriendlyRulesPayload(rootEl: any, prefix: any) {
  const g = (sel: any) => rootEl?.querySelector(sel);
  const mfVal = g(`#${prefix}_match_format`)?.value || 'auto';
  const mfPeriods = Math.max(1, Math.min(6, Math.round(Number(g(`#${prefix}_mf_periods`)?.value || 2) || 2)));
  const maxPm = Math.min(90, Math.max(5, Math.floor(240 / mfPeriods)));
  const mfMinutes = Math.max(5, Math.min(maxPm, Math.round(Number(g(`#${prefix}_mf_minutes`)?.value || 45) || 45)));
  const subVal = g(`#${prefix}_subs_mode`)?.value || 'auto';
  const subUnlimited = !!g(`#${prefix}_sub_unlim`)?.checked;
  const winUnlimited = !!g(`#${prefix}_sub_win_unlim`)?.checked;
  const customMaxSubs = Math.max(0, Math.min(30, Math.round(Number(g(`#${prefix}_sub_max`)?.value ?? 5))));
  const customMaxWindows = Math.max(1, Math.min(30, Math.round(Number(g(`#${prefix}_sub_win`)?.value || 3))));
  const varMode = g(`#${prefix}_var_mode`)?.value || 'off';
  const friendlyPrivacy = g(`#${prefix}_friendly_privacy`)?.value === 'closed' ? 'closed' : 'open';
  const tieBreakerMode = g(`#${prefix}_tie_breaker`)?.value || 'auto';
  const extraPeriods = Math.max(1, Math.min(2, Math.round(Number(g(`#${prefix}_tb_ep`)?.value || 2) || 2)));
  const extraPeriodMinutes = Math.max(3, Math.min(30, Math.round(Number(g(`#${prefix}_tb_epm`)?.value || 15) || 15)));
  const goldenGoal = !!g(`#${prefix}_tb_gg`)?.checked;
  const shootoutKicks = Math.max(1, Math.min(10, Math.round(Number(g(`#${prefix}_tb_kicks`)?.value || 5) || 5)));
  return {
    matchFormat: mfVal,
    customPeriods: mfVal === 'custom' ? mfPeriods : undefined,
    customPeriodMinutes: mfVal === 'custom' ? mfMinutes : undefined,
    subFormat: subVal,
    customMaxSubs: subVal === 'custom' && !subUnlimited ? customMaxSubs : undefined,
    subUnlimited: subVal === 'custom' ? subUnlimited : undefined,
    customMaxWindows: subVal === 'custom' && !winUnlimited ? customMaxWindows : undefined,
    winUnlimited: subVal === 'custom' ? winUnlimited : undefined,
    varMode,
    friendlyPrivacy,
    tieBreakerMode,
    extraPeriods,
    extraPeriodMinutes,
    goldenGoal,
    shootoutKicks
  };
}
function bindFriendlyRulesControls(rootEl: any, prefix: any, condSelector: any) {
  if (!rootEl) return;
  const g = (sel: any) => rootEl.querySelector(sel);
  const mfSel = g(`#${prefix}_match_format`);
  const mfCustomRow = g(`#${prefix}_mf_custom_row`);
  const mfPeriodsEl = g(`#${prefix}_mf_periods`);
  const mfMinutesEl = g(`#${prefix}_mf_minutes`);
  const subSel = g(`#${prefix}_subs_mode`);
  const subCustomRow = g(`#${prefix}_sub_custom_row`);
  const subMaxEl = g(`#${prefix}_sub_max`);
  const subWinEl = g(`#${prefix}_sub_win`);
  const subUnlimEl = g(`#${prefix}_sub_unlim`);
  const winUnlimEl = g(`#${prefix}_sub_win_unlim`);
  const tbSel = g(`#${prefix}_tie_breaker`);
  const tbCustomRow = g(`#${prefix}_tb_custom_row`);
  const tbEtFields = g(`#${prefix}_tb_et_fields`);
  const tbPenFields = g(`#${prefix}_tb_pen_fields`);
  const tbEpEl = g(`#${prefix}_tb_ep`);
  const tbEpmEl = g(`#${prefix}_tb_epm`);
  const tbGgEl = g(`#${prefix}_tb_gg`);
  const tbKicksEl = g(`#${prefix}_tb_kicks`);
  const varSel = g(`#${prefix}_var_mode`);
  const privSel = g(`#${prefix}_friendly_privacy`);
  const previewEl = g(`#${prefix}_rules_preview`);
  const condEl = condSelector ? g(condSelector) : null;
  const sync = () => {
    const isMfCustom = mfSel?.value === 'custom';
    if (mfCustomRow) mfCustomRow.style.display = isMfCustom ? 'flex' : 'none';
    const isSubCustom = subSel?.value === 'custom';
    if (subCustomRow) subCustomRow.style.display = isSubCustom ? 'flex' : 'none';
    const isZeroSubs = isSubCustom && !subUnlimEl?.checked && Number(subMaxEl?.value ?? 5) === 0;
    if (subMaxEl) subMaxEl.disabled = !!subUnlimEl?.checked;
    if (subWinEl) subWinEl.disabled = !!winUnlimEl?.checked || isZeroSubs;
    const tbVal = tbSel?.value || 'auto';
    const showEtFields = tbVal === 'extra_then_penalties' || tbVal === 'extra_only';
    const showPenFields = tbVal === 'extra_then_penalties' || tbVal === 'penalties' || tbVal === 'always_penalties';
    if (tbCustomRow) tbCustomRow.style.display = (showEtFields || showPenFields) ? 'flex' : 'none';
    if (tbEtFields) tbEtFields.style.display = showEtFields ? 'flex' : 'none';
    if (tbPenFields) tbPenFields.style.display = showPenFields ? 'block' : 'none';
    if (previewEl) {
      const payload = readFriendlyRulesPayload(rootEl, prefix);
      const fake = {
        comp: 'friendly_match',
        matchFormat: payload.matchFormat,
        customPeriods: payload.customPeriods,
        customPeriodMinutes: payload.customPeriodMinutes,
        subFormat: payload.subFormat,
        customMaxSubs: payload.customMaxSubs,
        subUnlimited: payload.subUnlimited,
        customMaxWindows: payload.customMaxWindows,
        winUnlimited: payload.winUnlimited,
        varMode: payload.varMode,
        friendlyPrivacy: payload.friendlyPrivacy,
        tieBreakerMode: payload.tieBreakerMode,
        extraPeriods: payload.extraPeriods,
        extraPeriodMinutes: payload.extraPeriodMinutes,
        goldenGoal: payload.goldenGoal,
        shootoutKicks: payload.shootoutKicks,
        conditions: condEl?.value || ''
      };
      const mf = resolveClientMatchFormat(fake);
      const sr = resolveClientMatchSubRules(fake);
      const tb = resolveClientTieBreakerRule(fake);
      const vr = resolveClientVarRule(fake);
      const rawP = Number(mfPeriodsEl?.value || 2);
      const rawM = Number(mfMinutesEl?.value || 45);
      const cappedNote = (isMfCustom && rawP * rawM > 240) ? ` <span style="color:#b45309">(ограничено до макс. 240 мин)</span>` : '';
      const privLbl = payload.friendlyPrivacy === 'closed' ? '🔒 Закрытый (бот команд)' : '🔓 Открытый (в канал)';
      previewEl.innerHTML = `<b>Итог:</b> ⏱ ${__cliCtx.e(mf.label)}${cappedNote} · 🔄 ${__cliCtx.e(sr.label)} · ⚖️ ${__cliCtx.e(tb.label)} · 📺 ${__cliCtx.e(vr.label)} · <b>${privLbl}</b>`;
    }
  };
  [mfSel, mfPeriodsEl, mfMinutesEl, subSel, subMaxEl, subWinEl, subUnlimEl, winUnlimEl, tbSel, tbEpEl, tbEpmEl, tbGgEl, tbKicksEl, varSel, privSel, condEl].forEach((el: any) => {
    if (!el) return;
    el.addEventListener('change', sync);
    if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') el.addEventListener('input', sync);
  });
  sync();
}
const ROLE_DEFS = [
  { key: 'captain', label: '© Капитан команды' },
  { key: 'penalty', label: '⚽ Пенальти' },
  { key: 'freekickNear', label: '🎯 Ближний штрафной' },
  { key: 'freekickFar', label: '🚀 Дальний штрафной' },
  { key: 'freekickRight', label: '➡️ Штрафной справа' },
  { key: 'freekickLeft', label: '⬅️ Штрафной слева' },
  { key: 'cornerRight', label: '🚩 Угловой справа' },
  { key: 'cornerLeft', label: '🏳️ Угловой слева' }
];
const CLIENT_POSES = ['ВР', 'ЦЗ', 'ЛЗ', 'ПЗ', 'ОП', 'ЦП', 'АП', 'ЛП', 'ПП', 'ЛВ', 'ПВ', 'ЦФ'];
function clientNormPos(pos: any) {
  const p = String(pos || '').trim().toUpperCase();
  if (p === 'ЗАЩ') return 'ЦЗ';
  if (p === 'НАП') return 'ЦФ';
  return p || 'ЦП';
}
function clientPlayerPositions(p: any) {
  if (!p) return ['ЦП'];
  if (typeof p === 'string') return [clientNormPos(p)];
  const prim = clientNormPos(p.pos || 'ЦП');
  const raw = Array.isArray(p.altPositions) ? p.altPositions : (typeof p.altPositions === 'string' ? p.altPositions.split(/[,;/|\s]+/) : []);
  const out = [prim];
  const seen = new Set([prim]);
  for (const item of raw) {
    const code = clientNormPos(item);
    if (CLIENT_POSES.includes(code) && !seen.has(code)) {
      seen.add(code);
      out.push(code);
      if (out.length >= 3) break;
    }
  }
  return out;
}
function clientPosLabel(p: any) {
  return clientPlayerPositions(p).join(' / ');
}
function clientPosBadgeHtml(p: any, extraStyle: any = '') {
  const list = clientPlayerPositions(p);
  if (list.length <= 1) return `<span class="tag"${extraStyle ? ` style="${extraStyle}"` : ''}>${__cliCtx.e(list[0])}</span>`;
  return `<span class="tag"${extraStyle ? ` style="${extraStyle}"` : ''} title="Основная: ${__cliCtx.e(list[0])}; доп.: ${__cliCtx.e(list.slice(1).join(', '))}"><b>${__cliCtx.e(list[0])}</b><span style="opacity:.72;font-weight:500"> / ${__cliCtx.e(list.slice(1).join(' / '))}</span></span>`;
}
const CLIENT_FORMATION_PRESETS = ['4-3-3', '4-4-2', '4-2-3-1', '3-5-2', '3-4-2-1', '5-3-2', '4-1-2-1-2'];
function clientParseFormationNums(formation: any) {
  const raw = String(formation || '').trim();
  const matches = raw.match(/\d+/g);
  if (!matches || !matches.length) return [4, 3, 3];
  const nums = matches.slice(0, 14).map((x: any) => Math.max(0, Math.min(20, Math.round(Number(x)))));
  return nums.some((x: any) => x > 0) ? nums : [4, 3, 3];
}
function clientNormalizeFormationStr(raw: any) {
  const s = String(raw || '').replace(/[<>]/g, '').trim();
  if (!s) return '4-3-3';
  if (/^\d+(?:[-/\s.,:]+\d+)*$/.test(s)) {
    return clientParseFormationNums(s).join('-').slice(0, 36) || '4-3-3';
  }
  return s.slice(0, 36) || '4-3-3';
}
function clientIsValidFormationInput(fmStr: any) {
  const s = String(fmStr || '').trim();
  if (!s) return false;
  if (/[-/\s.,:]$/.test(s)) return false;
  const m = s.match(/\d+/g);
  return !!(m && m.length >= 1 && m.some((x: any) => Number(x) > 0));
}
function clientBuildOutfieldLineSlots(count: any, lineIdx: any, totalLines: any) {
  if (count <= 0) return [];
  if (totalLines === 1) {
    if (count === 1) return ['ЦФ'];
    if (count === 2) return ['ЦЗ', 'ЦФ'];
    if (count === 3) return ['ЦЗ', 'ЦП', 'ЦФ'];
    const slots: any = [];
    const defCnt = Math.max(1, Math.round(count * 0.35));
    const fwdCnt = Math.max(1, Math.round(count * 0.25));
    const midCnt = Math.max(0, count - defCnt - fwdCnt);
    slots.push(...clientBuildOutfieldLineSlots(defCnt, 0, 3));
    slots.push(...clientBuildOutfieldLineSlots(midCnt, 1, 3));
    slots.push(...clientBuildOutfieldLineSlots(fwdCnt, 2, 3));
    return slots.slice(0, count);
  }
  if (lineIdx === 0) {
    if (count === 1) return ['ЦЗ'];
    if (count === 2) return ['ЦЗ', 'ЦЗ'];
    if (count === 3) return ['ЦЗ', 'ЦЗ', 'ЦЗ'];
    if (count === 4) return ['ЛЗ', 'ЦЗ', 'ЦЗ', 'ПЗ'];
    if (count === 5) return ['ЛЗ', 'ЦЗ', 'ЦЗ', 'ЦЗ', 'ПЗ'];
    return ['ЛЗ', ...Array(count - 2).fill('ЦЗ'), 'ПЗ'];
  }
  if (lineIdx === totalLines - 1) {
    if (count === 1) return ['ЦФ'];
    if (count === 2) return ['ЦФ', 'ЦФ'];
    if (count === 3) return ['ЛВ', 'ЦФ', 'ПВ'];
    if (count === 4) return ['ЛВ', 'ЦФ', 'ЦФ', 'ПВ'];
    return ['ЛВ', ...Array(count - 2).fill('ЦФ'), 'ПВ'];
  }
  if (totalLines === 3) {
    if (count === 1) return ['ЦП'];
    if (count === 2) return ['ЦП', 'ЦП'];
    if (count === 3) return ['ОП', 'ЦП', 'АП'];
    if (count === 4) return ['ЛП', 'ЦП', 'ЦП', 'ПП'];
    if (count === 5) return ['ЛП', 'ОП', 'ЦП', 'АП', 'ПП'];
    return ['ЛП', 'ОП', ...Array(count - 4).fill('ЦП'), 'АП', 'ПП'];
  }
  if (lineIdx === 1) {
    if (count === 1) return ['ОП'];
    if (count === 2) return ['ОП', 'ОП'];
    if (count === 3) return ['ЦП', 'ОП', 'ЦП'];
    if (count === 4) return ['ЛП', 'ЦП', 'ЦП', 'ПП'];
    return ['ЛП', 'ОП', ...Array(count - 4).fill('ЦП'), 'ОП', 'ПП'];
  }
  if (lineIdx === totalLines - 2) {
    if (count === 1) return ['АП'];
    if (count === 2) return ['АП', 'АП'];
    if (count === 3) return ['ЛВ', 'АП', 'ПВ'];
    if (count === 4) return ['ЛП', 'ЦП', 'АП', 'ПП'];
    return ['ЛП', 'ЦП', 'АП', ...Array(count - 4).fill('ЦП'), 'ПП'];
  }
  if (count === 1) return ['ЦП'];
  if (count === 2) return ['ЦП', 'ЦП'];
  if (count === 3) return ['ЛП', 'ЦП', 'ПП'];
  if (count === 4) return ['ЛП', 'ЦП', 'ЦП', 'ПП'];
  return ['ЛП', ...Array(count - 2).fill('ЦП'), 'ПП'];
}
function clientFormationLayout(formation: any, targetCount: any = 11) {
  const nTarget = Math.max(0, Math.min(11, Math.round(Number(targetCount) ?? 11)));
  const nums = clientParseFormationNums(formation);
  const sumAll = nums.reduce((a: any, b: any) => a + b, 0);
  const hasExplicitGk = nums.length >= 2 && nums[0] === 1 && sumAll === (nTarget || 11);
  const outfieldRaw = (hasExplicitGk ? nums.slice(1) : nums).filter((x: any) => x > 0);
  const lines = outfieldRaw.length ? outfieldRaw : [4, 3, 3];
  const rawRowSpecs = [{ kind: 'gk', slots: ['ВР'] }];
  lines.forEach((cnt: any, idx: any) => {
    rawRowSpecs.push({ kind: 'line', slots: clientBuildOutfieldLineSlots(cnt, idx, lines.length) });
  });
  const rawTotal = rawRowSpecs.reduce((acc: any, r: any) => acc + r.slots.length, 0);
  const rowsBottomToTop: any = [];
  let cursor = 0;
  for (const r of rawRowSpecs) {
    if (cursor >= nTarget) break;
    const take = Math.min(r.slots.length, nTarget - cursor);
    if (take > 0) {
      const items: any = [];
      for (let k = 0; k < take; k++) {
        items.push({ slotIdx: cursor + k, slotPos: r.slots[k] });
      }
      rowsBottomToTop.push({ kind: r.kind, items });
      cursor += take;
    }
  }
  if (cursor < nTarget) {
    const extraItems: any = [];
    while (cursor < nTarget) {
      extraItems.push({ slotIdx: cursor, slotPos: 'ЦП' });
      cursor++;
    }
    const insertAt = Math.min(rowsBottomToTop.length, 2);
    rowsBottomToTop.splice(insertAt, 0, { kind: 'extra', items: extraItems });
  }
  const slots: any = [];
  rowsBottomToTop.forEach((r: any) => r.items.forEach((it: any) => { slots[it.slotIdx] = it.slotPos; }));
  return {
    normalized: lines.join('-'),
    rawLines: lines,
    hasExplicitGk,
    rawTotal,
    sumMismatch: nTarget > 0 && rawTotal !== nTarget,
    slots,
    rowCounts: rowsBottomToTop.map((r: any) => r.items.length),
    rowsBottomToTop,
    rowsTopToBottom: [...rowsBottomToTop].reverse()
  };
}
function clientFormationSlots(formation: any, targetCount: any = 11) {
  return clientFormationLayout(formation, targetCount).slots;
}
function clientSinglePosFit(naturalPos: any, slotPos: any) {
  const nat = clientNormPos(naturalPos), slot = clientNormPos(slotPos);
  if (nat === slot) return { cost: 0, severity: 'exact', badge: '✓ Своя', color: '#15803d', bg: '#f0fdf4', border: '#86efac' };
  if (nat === 'ВР' || slot === 'ВР') return { cost: 50, severity: 'critical', badge: '🚫 Критическая (ВР/поле)', color: '#b91c1c', bg: '#fef2f2', border: '#fca5a5' };
  if ((nat === 'ЦЗ' && slot === 'ЦФ') || (nat === 'ЦФ' && slot === 'ЦЗ')) {
    return { cost: 12, severity: 'forced', badge: '⚠ ЦЗ↔ЦФ', color: '#b45309', bg: '#fffbeb', border: '#fcd34d' };
  }
  if ((nat === 'ЛЗ' && slot === 'ЛП') || (nat === 'ПЗ' && slot === 'ПП') || (nat === 'ЛП' && slot === 'ЛЗ') || (nat === 'ПП' && slot === 'ПЗ') || (nat === 'ЛВ' && slot === 'ЛП') || (nat === 'ЛП' && slot === 'ЛВ') || (nat === 'ПВ' && slot === 'ПП') || (nat === 'ПП' && slot === 'ПВ')) {
    return { cost: 1.5, severity: 'minor', badge: '~ Смежная (фланг)', color: '#0369a1', bg: '#f0f9ff', border: '#bae6fd' };
  }
  if ((nat === 'ЛЗ' && slot === 'ЦЗ') || (nat === 'ПЗ' && slot === 'ЦЗ') || (nat === 'ЦЗ' && (slot === 'ЛЗ' || slot === 'ПЗ'))) {
    return { cost: 2, severity: 'minor', badge: '~ Смежная (защ.)', color: '#0369a1', bg: '#f0f9ff', border: '#bae6fd' };
  }
  if ((nat === 'ЛЗ' && slot === 'ПЗ') || (nat === 'ПЗ' && slot === 'ЛЗ')) {
    return { cost: 2.5, severity: 'minor', badge: '~ Против. фланг', color: '#0369a1', bg: '#f0f9ff', border: '#bae6fd' };
  }
  const minors = [
    nat === 'ОП' && slot === 'ЦП', nat === 'ЦП' && (slot === 'ОП' || slot === 'АП'), nat === 'АП' && slot === 'ЦП',
    ['ЛВ', 'ПВ', 'АП', 'ЦФ'].includes(nat) && ['ЛВ', 'ПВ', 'АП', 'ЦФ'].includes(slot),
    ['ЛП', 'ПП'].includes(nat) && ['ЦП', 'ЛП', 'ПП', 'АП'].includes(slot),
    nat === 'ЦП' && (slot === 'ЛП' || slot === 'ПП'),
    nat === 'ОП' && ['АП', 'ЛП', 'ПП'].includes(slot)
  ];
  if (minors.some(Boolean)) return { cost: 2, severity: 'minor', badge: '~ Смежная', color: '#0369a1', bg: '#f0f9ff', border: '#bae6fd' };
  return { cost: 7, severity: 'minor', badge: '↔ По профилю', color: '#0369a1', bg: '#f0f9ff', border: '#bae6fd' };
}
function clientPosFit(playerOrPos: any, slotPos: any) {
  const list = clientPlayerPositions(playerOrPos);
  const prim = list[0] || 'ЦП';
  const slot = clientNormPos(slotPos);
  if (prim === slot) return { cost: 0, severity: 'exact', badge: '✓ Своя', color: '#15803d', bg: '#f0fdf4', border: '#86efac' };
  if (list.slice(1).includes(slot)) return { cost: 0.5, severity: 'exact', badge: '✓ Доп. поз.', color: '#15803d', bg: '#f0fdf4', border: '#86efac' };
  let best = clientSinglePosFit(prim, slot);
  for (const alt of list.slice(1)) {
    const cand = clientSinglePosFit(alt, slot);
    if (cand.cost < best.cost) best = cand;
  }
  return best;
}
function clientMatchStartersToSlots(slotList: any, starterIds: any, poolById: any) {
  const n = Math.min(slotList.length, starterIds.length);
  const chosen = starterIds.slice(0, n);
  if (n <= 0) return [];
  if (n === 1) return [{ idx: 0, slotPos: slotList[0], pid: chosen[0] || '' }];
  const costOf = (slotPos: any, pid: any) => {
    const p = poolById[pid];
    return clientPosFit(p || 'ЦП', slotPos).cost;
  };
  const assigned = new Array(n).fill('');
  const used = new Set();
  const pairs: any = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) pairs.push({ i, j, cost: costOf(slotList[i], chosen[j]) });
  pairs.sort((a: any, b: any) => a.cost - b.cost || a.i - b.i || a.j - b.j);
  for (const pr of pairs) {
    if (!assigned[pr.i] && !used.has(chosen[pr.j])) { assigned[pr.i] = chosen[pr.j]; used.add(chosen[pr.j]); }
  }
  let improved = true;
  for (let iter = 0; iter < 30 && improved; iter++) {
    improved = false;
    for (let i = 0; i < n; i++) for (let k = i + 1; k < n; k++) {
      const cur = costOf(slotList[i], assigned[i]) + costOf(slotList[k], assigned[k]);
      const sw = costOf(slotList[i], assigned[k]) + costOf(slotList[k], assigned[i]);
      if (sw < cur) { const tmp = assigned[i]; assigned[i] = assigned[k]; assigned[k] = tmp; improved = true; }
    }
  }
  return slotList.slice(0, n).map((slotPos: any, idx: any) => ({ idx, slotPos, pid: assigned[idx] }));
}
function clientAreExplicitSlotsCorrupted(savedSlots: any, starterIds: any, formation: any, poolById: any) {
  const starters = Array.isArray(starterIds) ? starterIds : [];
  const n = starters.length;
  if (!n || !Array.isArray(savedSlots) || savedSlots.length !== n) return true;
  const stSet = new Set(starters);
  const used = new Set();
  const freq: any = {};
  let hasPrimaryGkStarter = false;
  for (const pid of starters) {
    if (clientNormPos(poolById?.[pid]?.pos || '') === 'ВР') {
      hasPrimaryGkStarter = true;
      break;
    }
  }
  for (let i = 0; i < n; i++) {
    const it = savedSlots[i];
    const pid = String(it?.pid || '').trim();
    const normSlot = clientNormPos(it?.slot || it?.slotPos || '');
    if (!pid || !stSet.has(pid) || used.has(pid)) return true;
    if (!normSlot || !CLIENT_POSES.includes(normSlot)) return true;
    used.add(pid);
    freq[normSlot] = (freq[normSlot] || 0) + 1;
  }
  const counts: number[] = Object.values(freq) as number[];
  const maxFreq = counts.length ? Math.max(...counts) : 0;
  const gkCount = freq['ВР'] || 0;
  if (n >= 5 && gkCount >= 2) return true;
  if (n >= 6) {
    const defSlots = clientFormationSlots(formation || '4-3-3', n);
    const defFreq: any = {};
    for (const s of defSlots) defFreq[s] = (defFreq[s] || 0) + 1;
    const defMaxFreq = Math.max(0, ...(Object.values(defFreq) as number[]));
    if (maxFreq >= Math.max(5, defMaxFreq + 2)) return true;
    if (hasPrimaryGkStarter && gkCount === 0 && maxFreq >= 4) return true;
    if (n >= 8 && Object.keys(freq).length <= 2 && new Set(defSlots).size >= 3) return true;
  }
  return false;
}
function clientGroupPitchNodes(items: any, formation: any, getPosFn: any) {
  const list = Array.isArray(items) ? items : [];
  const layout = clientFormationLayout(formation || '4-3-3', Math.max(1, list.length || 11));
  const lines = layout.rawLines || [4, 3, 3];
  const getPos = typeof getPosFn === 'function' ? getPosFn : ((x: any) => x?.slotPos || x?.slot || x?.pos || 'ЦП');
  const gk: any = [], def: any = [], dm: any = [], cm: any = [], am: any = [], wings: any = [], cf: any = [];
  list.forEach((it: any, orderIdx: any) => {
    const p = clientNormPos(getPos(it));
    const wrapped = { it, p, orderIdx };
    if (p === 'ВР') gk.push(wrapped);
    else if (p === 'ЛЗ' || p === 'ЦЗ' || p === 'ПЗ') def.push(wrapped);
    else if (p === 'ОП') dm.push(wrapped);
    else if (p === 'ЛП' || p === 'ЦП' || p === 'ПП') cm.push(wrapped);
    else if (p === 'АП') am.push(wrapped);
    else if (p === 'ЛВ' || p === 'ПВ') wings.push(wrapped);
    else if (p === 'ЦФ') cf.push(wrapped);
    else cm.push(wrapped);
  });
  const wingsBehindStriker = cf.length > 0 && am.length > 0 && lines.length >= 4 && (lines[lines.length - 1] ?? 3) <= 2;
  const amFinal = [...am];
  const fwdFinal = [...cf];
  if (wingsBehindStriker) amFinal.push(...wings);
  else fwdFinal.push(...wings);

  const totalMid = dm.length + cm.length + amFinal.length;
  const splitDm = dm.length > 0 && (cm.length + amFinal.length) > 0 && (lines.length >= 4 || dm.length >= 2 || totalMid >= 4);
  const splitAm = amFinal.length > 0 && cm.length > 0 && (lines.length >= 4 || totalMid >= 4);

  const rowList: any = [];
  if (gk.length) rowList.push(gk);
  if (def.length) rowList.push(def);
  if (splitDm) {
    rowList.push(dm);
    if (splitAm) {
      if (cm.length) rowList.push(cm);
      rowList.push(amFinal);
    } else {
      const midComb = [...cm, ...amFinal];
      if (midComb.length) rowList.push(midComb);
    }
  } else if (splitAm) {
    const dmCm = [...dm, ...cm];
    if (dmCm.length) rowList.push(dmCm);
    rowList.push(amFinal);
  } else {
    const midAll = [...dm, ...cm, ...amFinal];
    if (midAll.length) rowList.push(midAll);
  }
  if (fwdFinal.length) rowList.push(fwdFinal);

  const flankX = (pos: any) => {
    const p = clientNormPos(pos);
    if (p === 'ЛЗ' || p === 'ЛП' || p === 'ЛВ') return 0;
    if (p === 'ОП') return 1.5;
    if (p === 'ЦЗ' || p === 'ЦП' || p === 'ЦФ') return 2;
    if (p === 'АП') return 2.5;
    if (p === 'ПЗ' || p === 'ПП' || p === 'ПВ') return 4;
    return 2;
  };
  const rowsBottomToTop = rowList.map((r: any) =>
    r.sort((a: any, b: any) => flankX(a.p) - flankX(b.p) || a.orderIdx - b.orderIdx).map((x: any) => x.it)
  );
  return {
    rowsBottomToTop,
    rowsTopToBottom: [...rowsBottomToTop].reverse()
  };
}
function clientPatchSlotsOnChange(prevSlots: any, starterIds: any, poolById: any, formation: any) {
  if (!Array.isArray(prevSlots) || !Array.isArray(starterIds) || !starterIds.length || prevSlots.length !== starterIds.length) return prevSlots;
  if (clientAreExplicitSlotsCorrupted(prevSlots, prevSlots.map((x: any) => x?.pid || ''), formation, poolById)) {
    const freq: any = {};
    for (const x of prevSlots) {
      const s = clientNormPos(x?.slot || 'ЦП');
      freq[s] = (freq[s] || 0) + 1;
    }
    const maxF = Math.max(0, ...(Object.values(freq) as number[]));
    if (prevSlots.length >= 6 && maxF >= 5) return [];
  }
  const sSet = new Set(starterIds);
  const oldSet = new Set(prevSlots.map((x: any) => x?.pid).filter(Boolean));
  const added = starterIds.filter((id: any) => !oldSet.has(id));
  if (!added.length) return prevSlots;
  const vacIdxs: any = [];
  const vacSlotNames: any = [];
  prevSlots.forEach((x: any, idx: any) => {
    if (!x?.pid || !sSet.has(x.pid)) {
      vacIdxs.push(idx);
      vacSlotNames.push(x?.slot || 'ЦП');
    }
  });
  if (vacIdxs.length !== added.length) return prevSlots;
  const matched = clientMatchStartersToSlots(vacSlotNames, added, poolById);
  const next = prevSlots.map((x: any) => ({ ...x }));
  let hasSevereAddition = added.length > 1;
  vacIdxs.forEach((slotIdx: any, mIdx: any) => {
    const pid = matched[mIdx]?.pid || added[mIdx] || '';
    next[slotIdx].pid = pid;
    const fit = clientPosFit(poolById?.[pid] || 'ЦП', next[slotIdx].slot || 'ЦП');
    if (fit.severity === 'critical' || fit.severity === 'forced') hasSevereAddition = true;
  });
  if (!next.every((x: any) => x.pid)) return prevSlots;
  if (hasSevereAddition) {
    const slotNames = next.map((x: any) => clientNormPos(x.slot || 'ЦП'));
    return clientMatchStartersToSlots(slotNames, starterIds, poolById).map((a: any) => ({ slot: a.slotPos, pid: a.pid }));
  }
  return next;
}
function clientAssignSlots(formation: any, starterIds: any, savedSlots: any, poolById: any) {
  const n = (starterIds || []).length;
  if (!n) return [];
  const slotList = clientFormationSlots(formation, n);
  if (!clientAreExplicitSlotsCorrupted(savedSlots, starterIds, formation, poolById)) {
    return savedSlots.map((it: any, idx: any) => {
      const normSlot = clientNormPos(it.slot || slotList[idx]);
      const slotPos = CLIENT_POSES.includes(normSlot) ? normSlot : slotList[idx];
      return { idx, slotIdx: idx, slotPos, pid: it.pid };
    });
  }
  return clientMatchStartersToSlots(slotList, starterIds, poolById).map((x: any, idx: any) => ({ ...x, idx: x.idx ?? idx, slotIdx: x.idx ?? idx }));
}
function renderInteractivePitchSlotsEditor({
  wrap,
  fm,
  sPids,
  currentSlots,
  poolById,
  roles,
  isAdmin,
  fFatMap,
  fAvailMap,
  sideTheme = 'home',
  slotPosCls = 'slot-pos-pick',
  slotPickCls = 'slot-pick',
  autoBtnId = 'auto_slots_btn',
  resetBtnId = 'reset_slots_btn',
  titleText,
  emptyMsg,
  isLocked = false,
  allowAnyCount = false,
  onSyncSlots,
  onUpdateSlots,
  onResetSlots,
  onAutoSlots
}: any) {
  if (!wrap) return;
  const needCount = allowAnyCount ? sPids.length >= 1 : sPids.length === 11;
  const layout = clientFormationLayout(fm || '4-3-3', Math.max(1, sPids.length || 11));
  const fmLabel = String(fm || layout.normalized || '4-3-3').trim() || '4-3-3';
  if (!needCount) {
    wrap._swapSrcIdx = null;
    wrap.innerHTML = `
      <div class="pitch-edit-head">
        <div style="font-weight:700;font-size:13.5px">${titleText || `📍 Схема на поле (${__cliCtx.e(fmLabel)})`}</div>
        <span class="tag" style="font-size:11px">Линии: ${__cliCtx.e(layout.normalized)}</span>
      </div>
      <div class="muted small" style="margin-bottom:8px">${emptyMsg || 'Выберите игроков стартового состава, чтобы увидеть и настроить их на поле.'}</div>
      <div class="pitch-edit-board compact-rows" style="min-height:240px;opacity:.78">
        <div class="m-pitch-line-mid"></div>
        <div class="m-pitch-circle-mid"></div>
        <div class="m-pitch-box-top"></div>
        <div class="m-pitch-box-bot"></div>
        <div class="pitch-edit-dir"><span>▲ Атака</span><span>${__cliCtx.e(fmLabel)}</span></div>
        <div class="pitch-edit-rows">
          ${layout.rowsTopToBottom.map((row: any) => `<div class="pitch-edit-row">${row.items.map((it: any) => `
            <div class="pitch-edit-node is-locked" style="width:76px;min-width:68px;flex:0 1 76px;opacity:.85">
              <div class="pitch-edit-circle ${sideTheme} ${it.slotPos === 'ВР' ? 'gk' : ''}" style="width:34px;height:34px;font-size:11px">${__cliCtx.e(it.slotPos)}</div>
              <div class="pitch-edit-nat">Слот ${it.slotIdx + 1}</div>
            </div>`).join('')}</div>`).join('')}
        </div>
        <div class="pitch-edit-dir"><span>▼ Свои ворота</span><span>Ожидание старта</span></div>
      </div>`;
    return;
  }

  let workingSlots = Array.isArray(currentSlots) ? currentSlots.map((x: any) => ({ ...x })) : [];
  if (workingSlots.length === sPids.length) {
    workingSlots = clientPatchSlotsOnChange(workingSlots, sPids, poolById, fm);
  }
  const defaultSlots = layout.slots;
  const assigned = clientAssignSlots(fm, sPids, workingSlots, poolById);
  workingSlots = assigned.map((a: any) => ({ slot: a.slotPos, pid: a.pid }));
  if (onSyncSlots) onSyncSlots(workingSlots);

  if (wrap._swapSrcIdx != null && (wrap._swapSrcIdx < 0 || wrap._swapSrcIdx >= assigned.length || isLocked)) {
    wrap._swapSrcIdx = null;
  }
  const hasCustomSlots = workingSlots.some((s: any, idx: any) => s.slot !== defaultSlots[idx]);
  const forcedList: any = [];
  assigned.forEach((item: any) => {
    const chosenP = poolById[item.pid];
    const fit = clientPosFit(chosenP || 'ЦП', item.slotPos);
    if (fit.severity === 'forced' || fit.severity === 'critical') {
      forcedList.push(`${chosenP?.name || item.pid}: ${clientPosLabel(chosenP || '?')} → ${item.slotPos}`);
    }
  });

  const shortPitchName = (full: any) => {
    const parts = String(full || '').trim().split(/\s+/);
    if (parts.length <= 1) return parts[0] || '';
    if (parts[0].length <= 3 && parts.length >= 2) return parts.join(' ');
    return parts.length >= 2 ? `${parts[0]} ${parts[1][0]}.` : parts[0];
  };

  const visualRows = clientGroupPitchNodes(assigned, fm, (item: any) => item.slotPos).rowsTopToBottom;
  const rowsHtml = visualRows.map((rowItems: any) => `
    <div class="pitch-edit-row" data-row-cnt="${rowItems.length}">
      ${rowItems.map((item: any) => {
        if (!item) return '';
        const slotIdx = item.slotIdx ?? item.idx;
        const chosenP = poolById[item.pid];
        const fit = clientPosFit(chosenP || 'ЦП', item.slotPos);
        const natPos = clientNormPos(chosenP?.pos || 'ЦП');
        const isSwapSrc = wrap._swapSrcIdx === slotIdx;
        const isCap = roles?.captain === item.pid;
        const pFat = isAdmin ? (fFatMap?.[item.pid] || chosenP?.fatigue) : null;
        const pAvail = fAvailMap?.[item.pid] ? fAvailMap[item.pid].available : (chosenP?.available ?? true);
        const fatReadiness: any = pAvail === false ? 0 : (pFat?.readiness != null ? Math.round(Number(pFat.readiness)) : null);
        const fatCol = pAvail === false ? '#dc2626' : (fatReadiness >= 85 ? '#16a34a' : (fatReadiness >= 65 ? '#f59e0b' : '#dc2626'));
        const fitShort = fit.severity === 'exact' ? '✓' : (fit.severity === 'minor' ? '~' : (fit.severity === 'forced' ? '⚠' : '🚫'));
        const ringColor = fit.severity === 'critical' ? '#f87171' : (fit.severity === 'forced' ? '#fbbf24' : (fit.severity === 'minor' ? '#7dd3fc' : 'rgba(255,255,255,0.92)'));
        const slotPosOpts = CLIENT_POSES.map((pos: any) => `<option value="${pos}" ${pos === item.slotPos ? 'selected' : ''}>${pos}</option>`).join('');
        const opts = sPids.map((pid: any) => {
          const sp = poolById[pid];
          return `<option value="${__cliCtx.e(pid)}" ${pid === item.pid ? 'selected' : ''}>${__cliCtx.e(shortPitchName(sp?.name || pid))} · ${__cliCtx.e(clientPosLabel(sp || '?'))}</option>`;
        }).join('');
        return `<div class="pitch-edit-node ${isSwapSrc ? 'is-swap-src' : ''} ${isLocked ? 'is-locked' : ''}" draggable="${isLocked ? 'false' : 'true'}" data-pitch-slot-idx="${slotIdx}" title="${__cliCtx.e((chosenP?.name || item.pid) + ' · позиция ' + item.slotPos + ' (' + fit.badge + ')')}">
          <div class="pitch-edit-top">
            <select class="${slotPosCls}" data-slot-idx="${slotIdx}" title="Позиция слота в схеме">${slotPosOpts}</select>
            <span class="pitch-edit-fit-pill" style="background:${fit.bg};color:${fit.color};border:1px solid ${fit.border}" title="${__cliCtx.e(fit.badge)}">${fitShort}</span>
          </div>
          <div class="pitch-edit-circle ${sideTheme} ${item.slotPos === 'ВР' ? 'gk' : ''}" style="border-color:${ringColor}${isLocked ? '' : ';touch-action:none'}" title="${isLocked ? '' : 'Потяните за кружок или нажмите для обмена'}">
            <span>${__cliCtx.e(item.slotPos)}</span>
            ${isCap ? '<span class="pitch-edit-cap" title="Капитан">©</span>' : ''}
            ${isAdmin && fatReadiness !== null ? `<span class="pitch-edit-fat" style="background:${fatCol};color:#fff">${fatReadiness}%</span>` : ''}
          </div>
          <select class="${slotPickCls} pitch-edit-player-sel" data-slot-idx="${slotIdx}" data-slot-pos="${__cliCtx.e(item.slotPos)}" title="Выбрать игрока на эту позицию">${opts}</select>
          ${natPos !== item.slotPos ? `<div class="pitch-edit-nat" style="${fit.severity === 'critical' || fit.severity === 'forced' ? 'color:#fde68a' : ''}">родн: ${__cliCtx.e(clientPosLabel(chosenP || natPos))}</div>` : ''}
        </div>`;
      }).join('')}
    </div>`).join('');

  const renderSwapBannerHtml = (srcIdx: any) => {
    const srcIt = srcIdx != null ? assigned[srcIdx] : null;
    if (!srcIt) return '';
    const srcNm = poolById[srcIt.pid]?.name || srcIt.pid;
    return `<div class="pitch-edit-swap-banner">
      <span>🔄 Выбран <b>${__cliCtx.e(srcNm)}</b> (${__cliCtx.e(srcIt.slotPos)}) — нажмите на другую карточку на поле для обмена местами.</span>
      <button type="button" class="btn sm alt pitch-cancel-swap-btn" style="padding:2px 8px;font-size:11px">Отмена</button>
    </div>`;
  };

  wrap.innerHTML = `
    <div class="pitch-edit-head">
      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
        <div style="font-weight:700;font-size:13.5px">${titleText || `📍 Визуальная схема на поле (${__cliCtx.e(fmLabel)})`}</div>
        <span class="tag" style="font-size:11px;background:#ecfdf5;color:#166534;border-color:#a7f3d0">Слоты: ВР + ${__cliCtx.e(layout.normalized)} (${assigned.length})</span>
        ${layout.sumMismatch ? `<span class="tag" style="font-size:11px;background:#fffbeb;color:#92400e;border-color:#fcd34d" title="Схема и число игроков адаптированы автоматически">⚠ Линий на ${layout.rawTotal}, выбрано ${assigned.length}</span>` : ''}
      </div>
      <div class="row" style="gap:6px;flex-wrap:wrap">
        <button type="button" class="btn sm alt" id="${autoBtnId}" style="font-size:11.5px;padding:3px 9px">✨ Автоподбор</button>
        ${hasCustomSlots && resetBtnId ? `<button type="button" class="btn sm alt" id="${resetBtnId}" style="font-size:11.5px;padding:3px 9px" title="Вернуть стандартные позиции схемы ${__cliCtx.e(fmLabel)}">↺ Сбросить позиции</button>` : ''}
      </div>
    </div>
    <div class="pitch-edit-swap-slot">${renderSwapBannerHtml(wrap._swapSrcIdx)}</div>
    <div class="pitch-edit-board ${visualRows.length >= 5 ? 'compact-rows' : ''}">
      <div class="m-pitch-line-mid"></div>
      <div class="m-pitch-circle-mid"></div>
      <div class="m-pitch-box-top"></div>
      <div class="m-pitch-box-bot"></div>
      <div class="pitch-edit-dir"><span>▲ Направление атаки</span><span>${__cliCtx.e(fmLabel)}</span></div>
      <div class="pitch-edit-rows">${rowsHtml}</div>
      <div class="pitch-edit-dir"><span>▼ Свои ворота</span><span>Игроков на поле: ${assigned.length}</span></div>
    </div>
    <div class="muted small" style="margin-top:7px">Потяните за кружок игрока на нужную позицию (или нажмите на двух игроков по очереди), чтобы поменять их местами; в белом списке вверху меняется позиция в схеме, в нижнем списке — игрок.</div>
    ${forcedList.length ? `<div style="margin-top:8px;padding:7px 10px;border-radius:6px;background:#fffbeb;border:1px solid #fcd34d;color:#b45309;font-size:12px"><b>⚠ Предупреждение по роли:</b> ${__cliCtx.e(forcedList.join('; '))} — крайне непривычная позиция (ВР в поле/в ворота или ЦЗ↔ЦФ); оценивается симулятором с учётом профиля игрока.</div>` : ''}
  `;

  const syncSwapSelectionUi = () => {
    wrap.querySelectorAll('.pitch-edit-node[data-pitch-slot-idx]').forEach((el: any) => {
      const idx = Number(el.dataset.pitchSlotIdx);
      el.classList.toggle('is-swap-src', wrap._swapSrcIdx === idx);
    });
    const bannerSlot = wrap.querySelector('.pitch-edit-swap-slot');
    if (bannerSlot) {
      bannerSlot.innerHTML = renderSwapBannerHtml(wrap._swapSrcIdx);
      bannerSlot.querySelector('.pitch-cancel-swap-btn')?.addEventListener('click', () => {
        wrap._swapSrcIdx = null;
        syncSwapSelectionUi();
      });
    }
  };
  wrap.querySelector('.pitch-cancel-swap-btn')?.addEventListener('click', () => {
    wrap._swapSrcIdx = null;
    syncSwapSelectionUi();
  });

  wrap.querySelector(`#${autoBtnId}`)?.addEventListener('click', () => {
    if (isLocked) return;
    wrap._swapSrcIdx = null;
    if (onAutoSlots) onAutoSlots(layout.slots);
  });
  if (resetBtnId) {
    wrap.querySelector(`#${resetBtnId}`)?.addEventListener('click', () => {
      if (isLocked) return;
      wrap._swapSrcIdx = null;
      if (onResetSlots) onResetSlots();
    });
  }
  wrap.querySelectorAll(`.${slotPosCls}`).forEach((sel: any) => {
    sel.addEventListener('change', () => {
      if (isLocked) return;
      const idx = Number(sel.dataset.slotIdx);
      const next = workingSlots.map((x: any) => ({ ...x }));
      if (next[idx]) next[idx].slot = sel.value;
      wrap._swapSrcIdx = null;
      onUpdateSlots(next);
    });
  });
  wrap.querySelectorAll(`.${slotPickCls}`).forEach((sel: any) => {
    sel.addEventListener('change', () => {
      if (isLocked) return;
      const idx = Number(sel.dataset.slotIdx);
      const newPid = sel.value;
      const next = workingSlots.map((x: any) => ({ ...x }));
      const oldPid = next[idx]?.pid;
      const prevIdx = next.findIndex((x: any, k: any) => k !== idx && x.pid === newPid);
      if (prevIdx >= 0 && oldPid) next[prevIdx].pid = oldPid;
      if (next[idx]) next[idx].pid = newPid;
      wrap._swapSrcIdx = null;
      onUpdateSlots(next);
    });
  });

  if (!isLocked) {
    let dragFromIdx: any = null;
    let touchState: any = null;
    let suppressClickUntil = 0;
    const clearTouchVisuals = () => {
      if (touchState?.timer) clearTimeout(touchState.timer);
      if (touchState?.ghost) touchState.ghost.remove();
      wrap.querySelectorAll('.pitch-edit-node.is-dragging-src').forEach((el: any) => el.classList.remove('is-dragging-src'));
      wrap.querySelectorAll('.pitch-edit-node.is-drop-over').forEach((el: any) => el.classList.remove('is-drop-over'));
    };
    const swapSlots = (idxA: any, idxB: any) => {
      if (idxA == null || idxB == null || idxA === idxB) return;
      const next = workingSlots.map((x: any) => ({ ...x }));
      if (!next[idxA] || !next[idxB]) return;
      const tmpPid = next[idxA].pid;
      next[idxA].pid = next[idxB].pid;
      next[idxB].pid = tmpPid;
      wrap._swapSrcIdx = null;
      onUpdateSlots(next);
    };
    const activateTouchDrag = (st: any) => {
      if (!st || st.active) return;
      st.active = true;
      st.node.classList.add('is-dragging-src');
      const rect = st.node.getBoundingClientRect();
      const ghost = st.node.cloneNode(true);
      ghost.classList.remove('is-swap-src', 'is-drop-over', 'is-dragging-src');
      ghost.classList.add('pitch-drag-ghost');
      ghost.style.width = `${rect.width}px`;
      ghost.style.left = `${st.curX - rect.width / 2}px`;
      ghost.style.top = `${st.curY - rect.height / 2}px`;
      document.body.appendChild(ghost);
      st.ghost = ghost;
      st.halfW = rect.width / 2;
      st.halfH = rect.height / 2;
    };
    wrap.querySelectorAll('.pitch-edit-node[data-pitch-slot-idx]').forEach((node: any) => {
      const idx = Number(node.dataset.pitchSlotIdx);
      node.addEventListener('dragstart', (ev: any) => {
        if (ev.target.closest('select,button')) {
          ev.preventDefault();
          return;
        }
        dragFromIdx = idx;
        if (ev.dataTransfer) {
          ev.dataTransfer.effectAllowed = 'move';
          ev.dataTransfer.setData('text/plain', String(idx));
        }
        node.style.opacity = '0.6';
      });
      node.addEventListener('dragend', () => {
        dragFromIdx = null;
        node.style.opacity = '';
        wrap.querySelectorAll('.pitch-edit-node.is-drop-over').forEach((el: any) => el.classList.remove('is-drop-over'));
      });
      node.addEventListener('dragover', (ev: any) => {
        if (dragFromIdx === null || dragFromIdx === idx) return;
        ev.preventDefault();
        if (ev.dataTransfer) ev.dataTransfer.dropEffect = 'move';
        node.classList.add('is-drop-over');
      });
      node.addEventListener('dragleave', () => {
        node.classList.remove('is-drop-over');
      });
      node.addEventListener('drop', (ev: any) => {
        ev.preventDefault();
        node.classList.remove('is-drop-over');
        const from = dragFromIdx != null ? dragFromIdx : Number(ev.dataTransfer?.getData('text/plain'));
        dragFromIdx = null;
        if (Number.isFinite(from) && from !== idx) {
          swapSlots(from, idx);
        }
      });
      node.addEventListener('touchstart', (ev: any) => {
        if (ev.touches.length !== 1 || ev.target.closest('select,button')) return;
        const t = ev.touches[0];
        clearTouchVisuals();
        const st: any = {
          srcIdx: idx,
          node,
          startX: t.clientX,
          startY: t.clientY,
          curX: t.clientX,
          curY: t.clientY,
          startedOnCircle: !!ev.target.closest('.pitch-edit-circle'),
          active: false,
          ghost: null,
          overIdx: null,
          halfW: 45,
          halfH: 50,
          timer: null
        };
        st.timer = setTimeout(() => {
          if (touchState === st && !st.active) {
            activateTouchDrag(st);
          }
        }, 180);
        touchState = st;
      }, { passive: true });
      node.addEventListener('touchmove', (ev: any) => {
        if (!touchState || touchState.srcIdx !== idx || !ev.touches.length) return;
        const t = ev.touches[0];
        touchState.curX = t.clientX;
        touchState.curY = t.clientY;
        const dist = Math.hypot(t.clientX - touchState.startX, t.clientY - touchState.startY);
        if (!touchState.active) {
          if (touchState.startedOnCircle && dist > 6) {
            if (touchState.timer) { clearTimeout(touchState.timer); touchState.timer = null; }
            activateTouchDrag(touchState);
          } else if (!touchState.startedOnCircle && dist > 10) {
            clearTouchVisuals();
            touchState = null;
            return;
          } else {
            return;
          }
        }
        ev.preventDefault();
        if (touchState.ghost) {
          touchState.ghost.style.left = `${t.clientX - touchState.halfW}px`;
          touchState.ghost.style.top = `${t.clientY - touchState.halfH}px`;
        }
        const elUnder = document.elementFromPoint(t.clientX, t.clientY);
        const targetNode = elUnder?.closest?.('.pitch-edit-node[data-pitch-slot-idx]');
        wrap.querySelectorAll('.pitch-edit-node.is-drop-over').forEach((el: any) => {
          if (el !== targetNode) el.classList.remove('is-drop-over');
        });
        const tIdx = targetNode ? Number((targetNode as any).dataset.pitchSlotIdx) : null;
        if (targetNode && wrap.contains(targetNode) && Number.isFinite(tIdx) && tIdx !== idx) {
          targetNode.classList.add('is-drop-over');
          touchState.overIdx = tIdx;
        } else {
          touchState.overIdx = null;
        }
      }, { passive: false });
      const endTouch = (ev: any) => {
        if (!touchState || touchState.srcIdx !== idx) return;
        const st = touchState;
        const wasActive = st.active;
        const dropTargetIdx = st.overIdx;
        clearTouchVisuals();
        touchState = null;
        if (wasActive) {
          suppressClickUntil = Date.now() + 450;
          if (ev.cancelable) ev.preventDefault();
          if (ev.type === 'touchend' && dropTargetIdx != null && dropTargetIdx !== idx) {
            swapSlots(idx, dropTargetIdx);
          }
        }
      };
      node.addEventListener('touchend', endTouch, { passive: false });
      node.addEventListener('touchcancel', endTouch);
      node.addEventListener('click', (ev: any) => {
        if (Date.now() < suppressClickUntil) return;
        if (ev.target.closest('select,button')) return;
        if (wrap._swapSrcIdx == null) {
          wrap._swapSrcIdx = idx;
          syncSwapSelectionUi();
        } else if (wrap._swapSrcIdx === idx) {
          wrap._swapSrcIdx = null;
          syncSwapSelectionUi();
        } else {
          swapSlots(wrap._swapSrcIdx, idx);
        }
      });
    });
  }
}
function renderFatigueBadge(fat: any, available: any, unavailReason: any, opts: any = {}) {
  const compact = !!opts.compact;
  const showDetail = !!opts.showDetail;
  if (available === false) {
    const why = unavailReason || 'травма / дисквал.';
    return `<span class="fat-ind ${compact ? 'compact' : ''}" style="background:#fef2f2;color:#b91c1c;border-color:#fca5a5" title="${__cliCtx.e('Не готов к матчу: ' + why)}">
      <span class="fat-ind-top"><span>🚫 ${compact ? 'Не готов' : 'Не готов играть'}</span>${compact ? '' : '<span>0%</span>'}</span>
      <span class="fat-bar"><span style="width:0%;background:#dc2626"></span></span>
      ${showDetail && !compact ? `<span style="font-size:10.5px;font-weight:500;opacity:.9">${__cliCtx.e(why)}</span>` : ''}
    </span>`;
  }
  const f = fat || { level: 'fresh', readiness: 100, shortText: 'Готов', label: 'свежий (начало игрового отрезка)' };
  const pct = Math.max(0, Math.min(100, Math.round(Number(f.readiness ?? (f.level === 'exhausted' ? 40 : f.level === 'tired' ? 65 : f.level === 'moderate' ? 84 : 100)))));
  let ico = '🔋', statusTxt = f.shortText || 'Готов', bg = '#f0fdf4', fg = '#15803d', bd = '#86efac', bar = '#16a34a', hint = 'полностью готов к матчу';
  if (f.isGk) {
    ico = '🧤';
    hint = f.lastSpent ? `вратарь · прошл. игра −${f.lastSpent}%${f.lastReason ? ` (${f.lastReason})` : ''}` : 'вратарь · минимальный расход сил';
  } else if (f.level === 'exhausted') {
    ico = '🔥'; statusTxt = f.shortText || 'Истощён'; bg = '#fef2f2'; fg = '#b91c1c'; bd = '#fca5a5'; bar = '#dc2626';
    hint = f.lastSpent ? `прошл. игра −${f.lastSpent}%${f.lastReason ? ` · ${f.lastReason}` : ''} · нужен отдых` : 'нужен отдых · риск просадки после 65\'';
  } else if (f.level === 'tired') {
    ico = '😓'; statusTxt = f.shortText || 'Устал'; bg = '#fffbeb'; fg = '#b45309'; bd = '#fcd34d'; bar = '#f59e0b';
    hint = f.lastSpent ? `прошл. игра −${f.lastSpent}%${f.lastReason ? ` · ${f.lastReason}` : ''} · спад во 2-м тайме` : 'высокая нагрузка · спад во 2-м тайме';
  } else if (f.level === 'moderate') {
    ico = '⚡'; statusTxt = f.shortText || 'В тонусе'; bg = '#f0fdfa'; fg = '#0f766e'; bd = '#99f6e4'; bar = '#14b8a6';
    hint = f.lastSpent ? `прошл. игра −${f.lastSpent}%${f.lastReason ? ` (${f.lastReason})` : ''} · готов играть` : `${f.min14d || 0} мин за 14 дн. · готов играть`;
  } else if (f.apps14d > 0 && f.starts14d === 0) {
    hint = `свежий (${f.min14d} мин со скамейки)`;
  } else if (f.lastSpent) {
    hint = `восстановился (прошл. игра −${f.lastSpent}%${f.lastReason ? ` · ${f.lastReason}` : ''})`;
  }
  const tip = f.label ? `${statusTxt} (${pct}%) — ${f.label}` : `${statusTxt} (${pct}%)`;
  if (compact) {
    return `<span class="fat-ind compact" style="background:${bg};color:${fg};border-color:${bd}" title="${__cliCtx.e(tip)}">
      <span>${ico} <b>${pct}%</b></span>
      <span class="fat-bar"><span style="width:${pct}%;background:${bar}"></span></span>
    </span>`;
  }
  return `<span class="fat-ind" style="background:${bg};color:${fg};border-color:${bd}" title="${__cliCtx.e(tip)}">
    <span class="fat-ind-top"><span>${ico} ${__cliCtx.e(statusTxt)}</span><span>${pct}%</span></span>
    <span class="fat-bar"><span style="width:${pct}%;background:${bar}"></span></span>
    ${showDetail ? `<span style="font-size:10.5px;font-weight:500;opacity:.88;white-space:normal">${__cliCtx.e(hint)}</span>` : ''}
  </span>`;
}
const CLIENT_SUB_COND_OPTIONS = [
  ['always', 'При любом счёте'],
  ['winning', 'Если ведём в счёте'],
  ['losing', 'Если проигрываем'],
  ['drawing', 'При ничьей'],
  ['not_winning', 'Если не ведём'],
  ['tired', 'При усталости игрока']
];
function normalizeClientPlannedSubs(rawSubs: any, sPids: any, bPids: any, maxSubs: any, maxMatchMin: any, minStarters: any = 11) {
  if (!Array.isArray(rawSubs) || sPids.length < minStarters || !bPids.length || maxSubs === 0) return [];
  const sSet = new Set(sPids);
  const bSet = new Set(bPids);
  const validSubs: any = [];
  const usedIn = new Set();
  const usedOut = new Set();
  const onPitch = new Set(sSet);
  const maxMin = Math.max(5, Number(maxMatchMin || 90));
  const defMin = Math.min(maxMin, Math.max(1, maxMin >= 85 ? 60 : Math.round(maxMin * 0.65)));
  const sorted = rawSubs
    .filter((x: any) => x && typeof x === 'object')
    .map((item: any, origIdx: any) => ({
      ...item,
      minute: Math.max(1, Math.min(maxMin, Math.round(Number(item.minute) || defMin))),
      origIdx
    }))
    .sort((a: any, b: any) => a.minute - b.minute || a.origIdx - b.origIdx);
  for (const ps of sorted) {
    if (maxSubs != null && validSubs.length >= maxSubs) break;
    if (!ps.outPid || !ps.inPid || ps.outPid === ps.inPid) continue;
    if (!bSet.has(ps.inPid) || usedIn.has(ps.inPid)) continue;
    if (!onPitch.has(ps.outPid) || usedOut.has(ps.outPid)) continue;
    usedIn.add(ps.inPid);
    usedOut.add(ps.outPid);
    onPitch.delete(ps.outPid);
    onPitch.add(ps.inPid);
    validSubs.push({
      minute: ps.minute,
      outPid: ps.outPid,
      inPid: ps.inPid,
      condition: ps.condition || 'always'
    });
  }
  return validSubs;
}
function renderGroupedSubsEditor({
  wrap,
  titlePrefix,
  emptyNeedsPlayersMsg,
  sPids,
  bPids,
  poolById,
  subRules,
  maxMatchMin,
  plannedSubs,
  draftWindow,
  isLocked,
  isRpl,
  limit,
  minStarters = 11,
  simulateSubsLegionClient,
  onSyncValid,
  onChange,
  onAfterRender
}: any) {
  if (!wrap) return;
  const maxMin = Math.max(5, Number(maxMatchMin || 90));
  const defMin = Math.min(Math.max(1, maxMin - 2), maxMin >= 85 ? 60 : Math.round(maxMin * 0.65));
  const subCapTxt = subRules.maxSubs == null ? '∞' : String(subRules.maxSubs);
  const winCapTxt = subRules.maxWindows == null ? '∞' : String(subRules.maxWindows);

  if (subRules.maxSubs === 0) {
    if (onSyncValid) onSyncValid([]);
    wrap.innerHTML = `<div style="font-weight:700;font-size:13px;margin-bottom:4px">${titlePrefix} (без замен)</div><div class="muted small">По условиям этого матча замены отключены.</div>`;
    if (onAfterRender) onAfterRender([]);
    return;
  }
  if (sPids.length < minStarters || bPids.length === 0) {
    wrap.innerHTML = `<div style="font-weight:700;font-size:13px;margin-bottom:4px">${titlePrefix} (${__cliCtx.e(subRules.label)})</div><div class="muted small">${emptyNeedsPlayersMsg}</div>`;
    if (onAfterRender) onAfterRender([]);
    return;
  }

  const validSubs = normalizeClientPlannedSubs(plannedSubs, sPids, bPids, subRules.maxSubs, maxMin, minStarters);
  if (onSyncValid) onSyncValid(validSubs);

  const distinctTimes: any = [];
  for (const tSec of validSubs.map((x: any) => x.minute * 60).sort((a: any, b: any) => a - b)) {
    if (!distinctTimes.length || tSec - distinctTimes[distinctTimes.length - 1] > 90) distinctTimes.push(tSec);
  }
  const tooManyWindows = subRules.maxWindows != null && distinctTimes.length > subRules.maxWindows;
  const subSim = isRpl && simulateSubsLegionClient ? simulateSubsLegionClient(validSubs, sPids) : null;
  const hasLegSubChange = !!(isRpl && subSim && validSubs.some((_: any, k: any) => (subSim.rowStates[k]?.delta || 0) !== 0));

  const availBenchForNew = bPids.filter((pid: any) => !validSubs.some((x: any) => x.inPid === pid));
  const maxBySubs = subRules.maxSubs != null ? Math.max(0, subRules.maxSubs - validSubs.length) : availBenchForNew.length;
  const maxCanAdd = Math.max(0, Math.min(availBenchForNew.length, maxBySubs));

  if (!draftWindow.minute || draftWindow.minute < 1 || draftWindow.minute > maxMin) {
    draftWindow.minute = defMin;
  }
  draftWindow.count = Math.max(1, Math.min(Math.max(1, maxCanAdd), Math.round(Number(draftWindow.count) || 1)));
  if (!draftWindow.condition) draftWindow.condition = 'always';

  const groups: any = [];
  const byMin = new Map();
  validSubs.forEach((ps: any, idx: any) => {
    let g = byMin.get(ps.minute);
    if (!g) {
      g = { minute: ps.minute, items: [] };
      byMin.set(ps.minute, g);
      groups.push(g);
    }
    g.items.push({ ps, idx });
  });

  const renderPlayerOpt = (pid: any) => {
    const p = poolById[pid];
    const legHint = isRpl && p?.isLegionnaire ? ' [Лег]' : '';
    return `${__cliCtx.e(clientPosLabel(p || '?'))} · ${__cliCtx.e(p?.name || pid)}${legHint}`;
  };

  const groupsHtml = groups.map((grp: any, wIdx: any) => {
    const rowsHtml = grp.items.map(({ ps, idx }: any) => {
      const outCandidates = [...sPids, ...validSubs.slice(0, idx).filter((x: any) => x.minute < ps.minute).map((x: any) => x.inPid)]
        .filter((pid: any, k: any, arr: any) => arr.indexOf(pid) === k && (pid === ps.outPid || !validSubs.some((o: any, oi: any) => oi !== idx && o.outPid === pid)));
      const inCandidates = bPids.filter((pid: any) => pid === ps.inPid || !validSubs.some((o: any, oi: any) => oi !== idx && o.inPid === pid));
      const outOpts = outCandidates.map((pid: any) => `<option value="${__cliCtx.e(pid)}" ${pid === ps.outPid ? 'selected' : ''}>${renderPlayerOpt(pid)}</option>`).join('');
      const inOpts = inCandidates.map((pid: any) => `<option value="${__cliCtx.e(pid)}" ${pid === ps.inPid ? 'selected' : ''}>${renderPlayerOpt(pid)}</option>`).join('');
      const condOpts = CLIENT_SUB_COND_OPTIONS.map(([val, lbl]: any) => `<option value="${val}" ${ps.condition === val ? 'selected' : ''}>${lbl}</option>`).join('');
      const stInfo = subSim?.rowStates?.[idx];
      const rowIsOver = !!(isRpl && stInfo?.isOver);
      const legBadge = isRpl && stInfo
        ? `<span class="tag" style="font-size:11px;white-space:nowrap;${rowIsOver ? 'background:#fee2e2;color:#991b1b;border-color:#fca5a5;font-weight:700' : 'background:rgba(22,163,74,.1);color:#15803d;border-color:rgba(22,163,74,.28)'}">${rowIsOver ? '⛔' : '⚡'} ${stInfo.projected}/${limit.onPitch} лег.</span>`
        : '';
      return `<div class="gs-sub-row ${rowIsOver ? 'is-over' : ''}">
        <div class="gs-sub-pair">
          <span class="small muted">Уходит:</span>
          <select class="gs-out-pick" data-sub-idx="${idx}">${outOpts}</select>
        </div>
        <div class="gs-sub-pair">
          <span class="small muted">Выходит:</span>
          <select class="gs-in-pick" data-sub-idx="${idx}">${inOpts}</select>
        </div>
        <select class="gs-cond-pick" data-sub-idx="${idx}">${condOpts}</select>
        <div class="gs-sub-tail">
          ${legBadge}
          <button type="button" class="btn sm alt gs-del-btn" data-sub-idx="${idx}" title="Удалить замену">✕</button>
        </div>
      </div>`;
    }).join('');

    return `<div class="gs-win-card">
      <div class="gs-win-head">
        <div class="gs-win-meta">
          <span class="tag" style="font-weight:700">Окно #${wIdx + 1}</span>
          <label class="small gs-min-lbl">
            <span>Минута:</span>
            <input type="number" min="1" max="${maxMin}" class="gs-win-min" data-win-min="${grp.minute}" value="${grp.minute}">
          </label>
          <span class="small muted">замен: <b>${grp.items.length}</b></span>
        </div>
        <div class="gs-win-actions">
          <button type="button" class="btn sm alt gs-win-add-one" data-win-min="${grp.minute}" ${maxCanAdd ? '' : 'disabled'}>+ Замена в окно</button>
          <button type="button" class="btn sm alt gs-win-del" data-win-min="${grp.minute}" title="Удалить всё окно замен">✕ Окно</button>
        </div>
      </div>
      <div>${rowsHtml}</div>
    </div>`;
  }).join('');

  const newCondOpts = CLIENT_SUB_COND_OPTIONS.map(([val, lbl]: any) => `<option value="${val}" ${draftWindow.condition === val ? 'selected' : ''}>${lbl}</option>`).join('');
  wrap.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px">
      <div style="font-weight:700;font-size:13px">${titlePrefix} (${validSubs.length}/${subCapTxt} · окон: ${distinctTimes.length}/${winCapTxt})</div>
    </div>
    <div class="gs-create-bar">
      <span class="small gs-create-title">⏱ Создать окно замен:</span>
      <label class="small gs-min-lbl">
        <span>Минута:</span>
        <input type="number" min="1" max="${maxMin}" class="gs-new-min" value="${draftWindow.minute}" ${maxCanAdd ? '' : 'disabled'}>
      </label>
      <label class="small gs-min-lbl">
        <span>Замен:</span>
        <input type="number" min="1" max="${Math.max(1, maxCanAdd)}" class="gs-new-cnt" value="${draftWindow.count}" ${maxCanAdd ? '' : 'disabled'}>
      </label>
      <select class="gs-new-cond" ${maxCanAdd ? '' : 'disabled'}>${newCondOpts}</select>
      <button type="button" class="btn sm gs-add-win-btn" ${maxCanAdd ? '' : 'disabled'}>+ Добавить окно</button>
    </div>
    <div class="muted small" style="margin-bottom:${groups.length ? '4px' : '0'}">${subRules.unlimitedSubs ? 'Укажите минуту один раз и количество замен в этом окне (число замен и окон не ограничено).' : 'Укажите минуту один раз и сколько замен сделать в этом окне — все замены внутри окна выйдут на одной остановке.'}</div>
    ${groupsHtml}
    ${tooManyWindows ? `<div style="margin-top:8px;padding:7px 10px;border-radius:6px;background:#fef2f2;border:1px solid #fecaca;color:#991b1b;font-size:12px"><b>⚠ Превышено число окон замен (${distinctTimes.length} из ${subRules.maxWindows}):</b> по правилам этого матча допускается максимум ${subRules.maxWindows} ${subRules.maxWindows === 1 ? 'остановка' : 'остановки'} для замен. Измените минуту у одного из окон на уже существующую.</div>` : ''}
    ${isRpl && subSim?.issues?.length ? `<div style="margin-top:8px;padding:8px 10px;border-radius:6px;background:#fef2f2;border:1px solid #fecaca;color:#991b1b;font-size:12px"><b>⛔ Превышен лимит легионеров при заменах (максимум ${limit.onPitch} на поле):</b> ${__cliCtx.e(subSim.issues.join('; '))}. Сначала выпустите игрока РФ/ЕАЭС вместо легионера либо объедините встречные замены в одно окно с тем же условием.</div>` : ''}
    ${isRpl && subSim && !subSim.issues.length && hasLegSubChange ? `<div style="margin-top:8px;padding:7px 10px;border-radius:6px;background:#f0fdf4;border:1px solid #bbf7d0;color:#166534;font-size:12px"><b>✅ Лимит легионеров при заменах соблюдён:</b> одновременно на поле не более ${subSim.maxLeg} из ${limit.onPitch} легионеров.</div>` : ''}
  `;

  const addBatchToMinute = (targetMin: any, countVal: any, condVal: any) => {
    const minVal = Math.max(1, Math.min(maxMin, Math.round(Number(targetMin) || defMin)));
    const want = Math.max(1, Math.round(Number(countVal) || 1));
    const cVal = condVal || 'always';
    const nextList = validSubs.map((x: any) => ({ ...x }));
    const usedIn = new Set(nextList.map((x: any) => x.inPid));
    const usedOut = new Set(nextList.map((x: any) => x.outPid));
    let added = 0;
    for (let k = 0; k < want; k++) {
      if (subRules.maxSubs != null && nextList.length >= subRules.maxSubs) break;
      const nextIn = bPids.find((pid: any) => !usedIn.has(pid));
      if (!nextIn) break;
      const nextInPos = poolById[nextIn]?.pos;
      const availOutPool = [...sPids, ...nextList.filter((x: any) => x.minute < minVal).map((x: any) => x.inPid)]
        .filter((pid: any, i: any, arr: any) => arr.indexOf(pid) === i && !usedOut.has(pid));
      const samePosOut = availOutPool.find((pid: any) => poolById[pid]?.pos === nextInPos && poolById[pid]?.pos !== 'ВР');
      const nonGkOut = availOutPool.find((pid: any) => poolById[pid]?.pos !== 'ВР');
      const nextOut = samePosOut || nonGkOut || availOutPool[0];
      if (!nextOut) break;
      usedIn.add(nextIn);
      usedOut.add(nextOut);
      nextList.push({ minute: minVal, outPid: nextOut, inPid: nextIn, condition: cVal });
      added++;
    }
    if (!added) return;
    draftWindow.minute = Math.min(maxMin - 1, minVal + 10 <= maxMin - 1 ? minVal + 10 : minVal);
    draftWindow.count = 1;
    onChange(nextList);
  };

  const newMinInp = wrap.querySelector('.gs-new-min');
  const newCntInp = wrap.querySelector('.gs-new-cnt');
  const newCondSel = wrap.querySelector('.gs-new-cond');
  newMinInp?.addEventListener('input', () => {
    const v = Math.round(Number(newMinInp.value));
    if (Number.isFinite(v) && v >= 1) draftWindow.minute = Math.min(maxMin, v);
  });
  newCntInp?.addEventListener('input', () => {
    const v = Math.round(Number(newCntInp.value));
    if (Number.isFinite(v) && v >= 1) draftWindow.count = Math.min(Math.max(1, maxCanAdd), v);
  });
  newCondSel?.addEventListener('change', () => {
    draftWindow.condition = newCondSel.value || 'always';
  });
  const submitNewWindow = () => {
    const mVal = Math.max(1, Math.min(maxMin, Math.round(Number(newMinInp?.value) || draftWindow.minute || defMin)));
    const cVal = Math.max(1, Math.min(Math.max(1, maxCanAdd), Math.round(Number(newCntInp?.value) || draftWindow.count || 1)));
    const cond = newCondSel?.value || draftWindow.condition || 'always';
    addBatchToMinute(mVal, cVal, cond);
  };
  wrap.querySelector('.gs-add-win-btn')?.addEventListener('click', submitNewWindow);
  [newMinInp, newCntInp].forEach((inp: any) => inp?.addEventListener('keydown', (ev: any) => {
    if (ev.key === 'Enter') {
      ev.preventDefault();
      submitNewWindow();
    }
  }));

  wrap.querySelectorAll('.gs-win-min').forEach((inp: any) => inp.addEventListener('change', () => {
    const oldMin = Number(inp.dataset.winMin);
    const newMin = Math.max(1, Math.min(maxMin, Math.round(Number(inp.value) || oldMin || defMin)));
    const nextList = validSubs.map((x: any) => (x.minute === oldMin ? { ...x, minute: newMin } : { ...x }));
    onChange(nextList);
  }));
  wrap.querySelectorAll('.gs-win-add-one').forEach((btn: any) => btn.addEventListener('click', () => {
    const winMin = Number(btn.dataset.winMin);
    const firstInWin = validSubs.find((x: any) => x.minute === winMin);
    addBatchToMinute(winMin, 1, firstInWin?.condition || 'always');
  }));
  wrap.querySelectorAll('.gs-win-del').forEach((btn: any) => btn.addEventListener('click', () => {
    const winMin = Number(btn.dataset.winMin);
    onChange(validSubs.filter((x: any) => x.minute !== winMin));
  }));
  wrap.querySelectorAll('.gs-out-pick').forEach((sel: any) => sel.addEventListener('change', () => {
    const idx = Number(sel.dataset.subIdx);
    const nextList = validSubs.map((x: any, k: any) => (k === idx ? { ...x, outPid: sel.value } : { ...x }));
    onChange(nextList);
  }));
  wrap.querySelectorAll('.gs-in-pick').forEach((sel: any) => sel.addEventListener('change', () => {
    const idx = Number(sel.dataset.subIdx);
    const nextList = validSubs.map((x: any, k: any) => (k === idx ? { ...x, inPid: sel.value } : { ...x }));
    onChange(nextList);
  }));
  wrap.querySelectorAll('.gs-cond-pick').forEach((sel: any) => sel.addEventListener('change', () => {
    const idx = Number(sel.dataset.subIdx);
    const nextList = validSubs.map((x: any, k: any) => (k === idx ? { ...x, condition: sel.value } : { ...x }));
    onChange(nextList);
  }));
  wrap.querySelectorAll('.gs-del-btn').forEach((btn: any) => btn.addEventListener('click', () => {
    const idx = Number(btn.dataset.subIdx);
    onChange(validSubs.filter((_: any, k: any) => k !== idx));
  }));

  if (isLocked) {
    wrap.querySelectorAll('input, select, button').forEach((el: any) => { el.disabled = true; });
  }
  if (onAfterRender) onAfterRender(validSubs);
}
function lineupForm(box: any, f: any, c: any, withT: any, app: any) {
  const isAdmin = __cliCtx.S.me?.role === 'admin';
  const noRestrictions = !!f.noRestrictions;
  const L = f.lineup || { ...(f.auto || c.tactic || {}), tactics: '', speech: '', training: '', plannedSubs: [] };
  const presets = Array.isArray(c.tacticPresets) ? c.tacticPresets : [];
  const order: Record<string, any> = { ВР: 0, ЛЗ: 1, ЦЗ: 2, ПЗ: 3, ЛП: 4, ОП: 5, ЦП: 6, АП: 7, ПП: 8, ЛВ: 9, ЦФ: 10, ПВ: 11 };
  const extraRosterMap = new Set((c.squad || []).map((p: any) => p.id));
  const extraRoster = noRestrictions && Array.isArray(f.extraRosterPlayers)
    ? f.extraRosterPlayers.filter((p: any) => p && p.id && !extraRosterMap.has(p.id)).map((p: any) => ({ ...p, _unregistered: true }))
    : [];
  const sq = [...(c.squad || []), ...extraRoster].sort((a: any, b: any) => (order[a.pos] ?? 6) - (order[b.pos] ?? 6));
  const isFriendlyComp = f.comp === 'friendly' || f.comp === 'friendly_match' || f.isIntraSquad || f.intraSquad;
  const subRules = resolveClientMatchSubRules(f);
  const matchFmt = resolveClientMatchFormat(f);
  const varRule = resolveClientVarRule(f);
  const tbRule = resolveClientTieBreakerRule(f);
  const maxMatchMin = Math.max(5, Number(matchFmt?.totalMinutes || 90));
  const isRpl = !noRestrictions && !isFriendlyComp && (f.comp === 'rpl' || f.comp === 'fnl' || f.comp === 'cup' || f.comp === 'supercup' || c.team.comp === 'rpl' || c.team.comp === 'fnl');
  const limit = c.legionLimit || { inSquad: 12, onPitch: 7, label: '12+7' };
  const fFatMap = isAdmin ? (f.fatigueByPid || {}) : {};
  const fAvailMap = f.availByPid || {};

  const poolById: any = {};
  sq.forEach((p: any) => { poolById[p.id] = p; });
  const isSqAvail = (p: any) => {
    if (!p) return false;
    const avInfo = fAvailMap[p.id];
    return avInfo ? !!avInfo.available : !!p.available;
  };
  const canPickSq = (p: any) => !!(p && (noRestrictions || isSqAvail(p)));
  const availIds = new Set(sq.filter(canPickSq).map((p: any) => p.id));
  const rawStarters = Array.isArray(L.starters) ? L.starters : [];
  const rawBench = Array.isArray(L.bench) ? L.bench : [];
  const st = new Set(rawStarters.filter((id: any) => availIds.has(id)));
  const bn = new Set(rawBench.filter((id: any) => availIds.has(id) && !st.has(id)));
  const excludedFromLineup = noRestrictions
    ? []
    : [...new Set([...rawStarters, ...rawBench])]
        .filter((id: any) => !availIds.has(id))
        .map((id: any) => {
          const p = poolById[id];
          if (!p) return null;
          const avInfo = fAvailMap[id];
          const isTrnComp = String(f.comp || '').startsWith('tournament_');
          const why = (avInfo ? avInfo.unavailText : p.unavailText) || (((!isTrnComp && (p.banLeft > 0 || p.banUntil)) || p.banByComp?.[f.comp]?.left > 0) ? 'дисквалификация' : 'травма');
          return { id, name: p.name, pos: p.pos, why };
        })
        .filter(Boolean);
  const initRoles = (f.lineup?.roles && Object.keys(f.lineup.roles).length) ? f.lineup.roles : (L.roles || c.tactic?.roles || {});

  const unavailNotice = excludedFromLineup.length
    ? `<div style="margin:0 0 10px;padding:8px 12px;border-radius:8px;background:#fffbeb;border:1px solid #fcd34d;color:#92400e;font-size:12.5px">
        <b>🚫 Вне заявки на матч (недоступны):</b> ${excludedFromLineup.map((x: any) => `${__cliCtx.e(x.name)} (${__cliCtx.e(x.why)})`).join(', ')}. Они автоматически сняты с заявки на этот матч — выберите замену при необходимости.
      </div>`
    : (!noRestrictions && sq.some((p: any) => !isSqAvail(p))
      ? `<div class="muted small" style="margin:0 0 8px">Игроки с травмой или дисквалификацией автоматически оставлены вне заявки на этот матч.</div>`
      : '');

  const noRestrictionsBanner = noRestrictions
    ? `<div style="margin:0 0 10px;padding:8px 12px;border-radius:8px;background:#ecfeff;border:1px solid #67e8f9;color:#155e75;font-size:12.5px">
        🔓 <b>Ограничения на этот матч сняты администратором:</b> не проверяются выезд, дедлайн за 10 минут, лимит легионеров, травмы/дисквалификации, заявка, штаб, наличие вратаря и точное число игроков (достаточно 1–11 в старте).
      </div>`
    : '';

  const postponedInfoBanner = (f.postponed && !__cliCtx.getClientLineupLockInfo(f).locked)
    ? `<div style="margin:0 0 10px;padding:8px 12px;border-radius:8px;background:#fffbeb;border:1px solid #fde68a;color:#92400e;font-size:12.5px">📅 <b>Матч перенесён:</b> ваш состав ещё не был подан, поэтому его можно подать по обычному правилу${noRestrictions ? ' (на матч сняты ограничения)' : ' (не позднее чем за 10 минут до начала)'}. После подачи изменить состав на перенесённый матч будет нельзя.</div>`
    : '';
  box.innerHTML = `${noRestrictionsBanner}${postponedInfoBanner}<div class="lineup-lock-notice" style="display:none;margin:0 0 10px;padding:8px 12px;border-radius:8px;background:#fef2f2;border:1px solid #fecaca;color:#991b1b;font-size:12.5px;font-weight:600">🔒 До начала матча осталось менее 10 минут — вносить правки в состав и тактику уже нельзя (доступен только просмотр).</div>
  ${(isFriendlyComp || subRules.isCustom || matchFmt.isCustom || varRule.isCustom || tbRule.isCustom) ? `<div style="margin:0 0 10px;padding:8px 12px;border-radius:8px;background:#eff6ff;border:1px solid #bfdbfe;color:#1e3a8a;font-size:12.5px">⏱ <b>Формат матча:</b> ${__cliCtx.e(matchFmt.label)} · 🔄 <b>Замены:</b> ${__cliCtx.e(subRules.label)} · ⚖️ <b>При ничьей:</b> ${__cliCtx.e(tbRule.shortLabel)} · 📺 <b>VAR:</b> ${__cliCtx.e(varRule.shortLabel)}${(f.friendlyConditions || f.note) ? ` · <span class="muted">${__cliCtx.e(f.friendlyConditions || f.note)}</span>` : ''}</div>` : ''}
  <label>Схема <span class="muted small">(можно ввести абсолютно любую: 4-1-2-1-2, 3-2-2-2-1, 5-5, 10 и т.д.)</span></label>
  <div class="fm-row-box">
    <input class="fm" value="${__cliCtx.e(L.formation || '4-3-3')}" placeholder="Например: 4-1-2-1-2" style="max-width:170px">
    <div class="fm-presets">${CLIENT_FORMATION_PRESETS.map((pf: any) => `<button type="button" class="fm-preset-chip ${String(L.formation || '4-3-3').trim() === pf ? 'on' : ''}" data-fm-preset="${pf}">${pf}</button>`).join('')}</div>
  </div>
  <div class="row sp" style="gap:8px;align-items:center;flex-wrap:wrap;margin:10px 0 6px">
    <label style="margin:0">${noRestrictions ? 'Состав: выберите 1–11 игроков в старт (без ограничений)' : `Состав: выберите 11 в старт и до ${subRules.maxBench > 12 ? subRules.maxBench : 9} на скамейку`} <span class="muted small" data-cnt></span></label>
    <button type="button" class="btn sm alt reset-lineup-btn" title="Снять всех игроков со старта и скамейки">🧹 Сбросить состав</button>
  </div>
  ${unavailNotice}
  ${isAdmin ? `<div class="small muted" style="margin:0 0 8px;padding:6px 10px;background:var(--soft);border:1px solid var(--line);border-radius:6px;display:flex;flex-wrap:wrap;gap:8px;align-items:center">
    <span><b>🔒 Индикатор готовности (только админ):</b></span>
    <span style="color:#15803d">🔋 90–100% Готов</span>
    <span style="color:#0f766e">⚡ 75–89% В тонусе</span>
    <span style="color:#b45309">😓 50–74% Устал (спад во 2-м тайме)</span>
    <span style="color:#b91c1c">🔥 &lt;50% Истощён (рекомендуется отдых)</span>
  </div>` : ''}
  <div>${sq.map((p: any) => {
    const leg = __cliCtx.resolveLegionBadge(p);
    const legPill = leg.tagClass === 'legion'
      ? `<span class="tag" style="background:#fee2e2;color:#991b1b;border-color:#fca5a5;font-size:10px" title="${__cliCtx.e(leg.details || '')}">⚡ Легионер</span>`
      : (leg.tagClass === 'eaeu' ? `<span class="tag" style="background:#f0fdf4;color:#166534;border-color:#bbf7d0;font-size:10px" title="${__cliCtx.e(leg.details || '')}">ЕАЭС</span>` : '');
    const unregPill = p._unregistered ? `<span class="tag" style="background:#f3f4f6;color:#4b5563;font-size:10px">вне заявки</span>` : '';
    const avInfo = fAvailMap[p.id];
    const rawAvail = isSqAvail(p);
    const pSelectable = canPickSq(p);
    const isTrnComp = String(f.comp || '').startsWith('tournament_');
    const pUnavailWhy = (avInfo ? avInfo.unavailText : p.unavailText) || (((!isTrnComp && (p.banLeft > 0 || p.banUntil)) || p.banByComp?.[f.comp]?.left > 0) ? 'дисквалификация' : 'травма');
    const pFat = isAdmin ? (fFatMap[p.id] || p.fatigue) : null;
    const fatBadge = isAdmin ? renderFatigueBadge(pFat, rawAvail, pUnavailWhy, { compact: false }) : '';
    return `<div class="pick ${pSelectable ? '' : 'off'}">
      ${clientPosBadgeHtml(p)}
      <div style="flex:1;display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;min-width:0">
        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;min-width:0">
          <span>${__cliCtx.e(p.name)}</span>
          ${legPill}
          ${unregPill}
          ${rawAvail ? '' : `<span class="muted small">(${__cliCtx.e(pUnavailWhy)}${noRestrictions ? ' — допущен' : ''})</span>`}
        </div>
        ${fatBadge}
      </div>
      <select data-p="${p.id}" ${pSelectable ? '' : 'disabled'}>
        <option value="">—</option>
        <option value="s" ${pSelectable && st.has(p.id) ? 'selected' : ''}>В старте</option>
        <option value="b" ${pSelectable && bn.has(p.id) ? 'selected' : ''}>Скамейка</option>
      </select>
    </div>`;
  }).join('')}</div>
  <div id="slots_editor" style="margin:14px 0;padding:12px 14px;background:rgba(255,255,255,0.04);border:1px solid var(--line);border-radius:10px"></div>
  <div id="subs_editor" style="margin:14px 0;padding:12px 14px;background:rgba(255,255,255,0.04);border:1px solid var(--line);border-radius:10px"></div>
  <div id="roles_editor" style="margin:14px 0;padding:12px 14px;background:rgba(255,255,255,0.04);border:1px solid var(--line);border-radius:10px"></div>
  ${presets.length ? `<div class="row" style="gap:8px;align-items:center;flex-wrap:wrap;margin-top:10px;margin-bottom:6px;padding:8px 10px;border-radius:8px;background:rgba(255,255,255,0.04);border:1px solid var(--line)">
    <span class="small" style="font-weight:600">📋 Вернуться к прошлой тактике:</span>
    <select class="tactic-preset-sel" style="flex:1;min-width:200px">
      <option value="">— Выберите сохранённую тактику —</option>
      ${presets.map((pr: any, idx: any) => `<option value="${idx}">${__cliCtx.e(pr.title || pr.label || ('Тактика #' + (idx + 1)))}</option>`).join('')}
    </select>
    <button type="button" class="btn sm alt apply-tactic-preset-btn">Подставить</button>
  </div>` : ''}
  <div class="row" style="justify-content:space-between;align-items:flex-end;gap:8px;margin-top:10px;margin-bottom:4px"><label style="margin:0">Тактика — план на игру, прессинг, игра по сопернику</label><div class="row" style="gap:8px;align-items:center"><span class="small muted tc1-cnt">0 / 10 000</span><button type="button" class="btn sm alt clear-tactics-btn">Очистить</button></div></div><textarea class="tc1" maxlength="10000" placeholder="Опишите тактику: высокий прессинг или низкий блок, игра через фланги/центр, опека лидеров и т.д.">${__cliCtx.e(L.tactics || '')}</textarea>
  <div class="row" style="justify-content:space-between;align-items:flex-end;gap:8px;margin-top:10px;margin-bottom:4px"><label style="margin:0">Речь тренера — всё, что тренер говорит игрокам перед матчем</label><div class="row" style="gap:8px;align-items:center"><span class="small muted sp1-cnt">0 / 10 000</span><button type="button" class="btn sm alt clear-speech-btn">Очистить</button></div></div><textarea class="sp1" maxlength="10000" placeholder="Обращение к команде в раздевалке, настрой, мотивация. Молчание — тоже речь.">${__cliCtx.e(L.speech || '')}</textarea>
  <div class="row" style="justify-content:space-between;align-items:flex-end;gap:8px;margin-top:10px;margin-bottom:4px"><label style="margin:0">Тренировочный план перед матчем (произвольный текст)</label><div class="row" style="gap:8px;align-items:center"><span class="small muted tr1-cnt">0 / 7 000</span><button type="button" class="btn sm alt clear-training-btn">Очистить</button></div></div><textarea class="tr1" maxlength="7000" placeholder="Например: пн — отдых, вт — прессинг 2 часа, ср — стандарты, чт — разминка, пт — отдых">${__cliCtx.e(L.training || '')}</textarea>
  <div id="bonuses_editor_mount"></div>
  <div id="tactical_preview_widget" style="margin:14px 0;padding:12px 14px;background:rgba(255,255,255,0.04);border:1px solid var(--line);border-radius:10px;font-size:12.5px;line-height:1.45">
    <div class="muted small">${isAdmin ? '⏳ Анализ состава, позиций и усталости…' : '⏳ Анализ состава и позиций…'}</div>
  </div>
  <div class="row" style="margin-top:14px"><button class="btn save">Сохранить</button><span class="muted small lineup-deadline-note">Состав и тактику можно менять не позднее чем за 10 минут до начала матча.</span></div>`;

  let currentSlots = Array.isArray(L.slots)
    ? L.slots.filter((x: any) => x && st.has(x.pid)).map((x: any) => ({ slot: x.slot, pid: x.pid }))
    : [];
  let currentRoles = { ...initRoles };
  let currentPlannedSubs = Array.isArray(L.plannedSubs)
    ? L.plannedSubs
        .filter((x: any) => x && st.has(String(x.outPid || '')) && bn.has(String(x.inPid || '')))
        .map((x: any) => ({
          minute: Math.max(1, Math.min(maxMatchMin, Math.round(Number(x.minute) || Math.min(maxMatchMin, 65)))),
          outPid: String(x.outPid || ''),
          inPid: String(x.inPid || ''),
          condition: String(x.condition || 'always')
        }))
    : [];
  let lastValidFm = String(L.formation || '4-3-3').trim();
  const isCompleteFormation = (fmStr: any) => clientIsValidFormationInput(fmStr);

  let bonusEditorApi: any = null;
  const getLineupLockState = () => __cliCtx.getClientLineupLockInfo(f);
  const isLineupLocked = () => getLineupLockState().locked;
  const getLineupLockToast = () => (getLineupLockState().reason === 'postponed_submitted'
    ? 'Матч перенесён — состав уже был подан, поэтому менять его больше нельзя'
    : 'До начала матча осталось менее 10 минут — вносить правки в состав и тактику уже нельзя');
  const applyLineupLockUi = () => {
    const lockState = getLineupLockState();
    const locked = lockState.locked;
    const isPostponedLock = lockState.reason === 'postponed_submitted';
    const notice = box.querySelector('.lineup-lock-notice');
    if (notice) {
      notice.style.display = locked ? '' : 'none';
      notice.textContent = isPostponedLock
        ? '🔒 Матч перенесён — состав уже был подан, поэтому менять его больше нельзя (доступен только просмотр).'
        : '🔒 До начала матча осталось менее 10 минут — вносить правки в состав и тактику уже нельзя (доступен только просмотр).';
    }
    const deadlineNote = box.querySelector('.lineup-deadline-note');
    if (deadlineNote) {
      deadlineNote.textContent = locked
        ? (isPostponedLock
            ? '🔒 Матч перенесён — состав уже подан, правки больше недоступны.'
            : '🔒 До начала матча осталось менее 10 минут — вносить правки в настройки матча уже нельзя.')
        : (f.postponed && !noRestrictions && !f.lineupLockExempt
            ? 'Матч перенесён: состав можно подать не позднее чем за 10 минут до начала (после подачи изменить его будет нельзя).'
            : f.lineupLockExempt
              ? '🔓 Для вторых команд блокировка за 10 минут до матча снята — состав, тактику и премиальные можно менять вплоть до старта игры.'
              : 'Состав, тактику и премиальные на матч можно менять не позднее чем за 10 минут до начала матча.');
      deadlineNote.style.color = locked ? '#991b1b' : '';
    }
    if (!locked) return;
    box.querySelectorAll('.fm, .fm-preset-chip, select[data-p], .reset-lineup-btn, #slots_editor select, #slots_editor button, #subs_editor input, #subs_editor select, #subs_editor button, #roles_editor select, .tactic-preset-sel, .apply-tactic-preset-btn, .tc1, .sp1, .tr1, .clear-tactics-btn, .clear-speech-btn, .clear-training-btn, .save').forEach((el: any) => {
      el.disabled = true;
    });
    if (bonusEditorApi?.applyLockUi) bonusEditorApi.applyLockUi();
    const saveBtn = box.querySelector('.save');
    if (saveBtn) {
      saveBtn.title = isPostponedLock
        ? 'Матч перенесён — состав уже был подан, менять его больше нельзя'
        : 'Редактирование закрыто менее чем за 10 минут до матча';
    }
  };

  const getSelected = () => {
    const sel = [...box.querySelectorAll('select[data-p]:not(:disabled)')];
    return {
      sPids: sel.filter((s: any) => s.value === 's' && availIds.has(s.dataset.p)).map((s: any) => s.dataset.p),
      bPids: sel.filter((s: any) => s.value === 'b' && availIds.has(s.dataset.p)).map((s: any) => s.dataset.p)
    };
  };

  const syncFmPresetChips = () => {
    const cur = String(box.querySelector('.fm')?.value || '').trim();
    box.querySelectorAll('.fm-preset-chip[data-fm-preset]').forEach((btn: any) => {
      btn.classList.toggle('on', btn.dataset.fmPreset === cur);
    });
  };

  const renderSlotsEditor = () => {
    const wrap = box.querySelector('#slots_editor');
    if (!wrap) return;
    const { sPids } = getSelected();
    const rawFm = String(box.querySelector('.fm')?.value || '').trim();
    const fm = clientIsValidFormationInput(rawFm) ? rawFm : (lastValidFm || '4-3-3');
    syncFmPresetChips();
    renderInteractivePitchSlotsEditor({
      wrap,
      fm,
      sPids,
      currentSlots,
      poolById,
      roles: currentRoles,
      isAdmin,
      fFatMap,
      fAvailMap,
      sideTheme: 'home',
      slotPosCls: 'slot-pos-pick',
      slotPickCls: 'slot-pick',
      autoBtnId: 'auto_slots_btn',
      resetBtnId: 'reset_slots_btn',
      titleText: `📍 Визуальная схема на поле (${__cliCtx.e(fm)})`,
      emptyMsg: noRestrictions
        ? 'Выберите хотя бы 1 игрока в старт, чтобы расставить их на поле.'
        : 'Выберите 11 игроков в стартовый состав, чтобы расставить их на поле.',
      isLocked: isLineupLocked(),
      allowAnyCount: noRestrictions,
      onSyncSlots: (valid: any) => { currentSlots = valid; },
      onUpdateSlots: (next: any) => {
        currentSlots = next;
        renderSlotsEditor();
        applyLineupLockUi();
        schedulePreview();
      },
      onResetSlots: () => {
        currentSlots = [];
        renderSlotsEditor();
        applyLineupLockUi();
        schedulePreview();
      },
      onAutoSlots: (defaultSlotsList: any) => {
        const rematched = clientMatchStartersToSlots(defaultSlotsList, sPids, poolById);
        currentSlots = rematched.map((a: any) => ({ slot: a.slotPos, pid: a.pid }));
        renderSlotsEditor();
        applyLineupLockUi();
        schedulePreview();
      }
    });
  };

  const renderRolesEditor = () => {
    const wrap = box.querySelector('#roles_editor');
    if (!wrap) return;
    const { sPids } = getSelected();
    const sSet = new Set(sPids);
    const starterPlayers = sPids
      .map((pid: any) => poolById[pid])
      .filter(Boolean)
      .sort((a: any, b: any) => (order[a.pos] ?? 6) - (order[b.pos] ?? 6) || String(a.name || '').localeCompare(String(b.name || ''), 'ru'));
    const warnings: any = [];
    const fieldsHtml = ROLE_DEFS.map((rd: any) => {
      const rawVal = currentRoles[rd.key] || '';
      const curVal = rawVal && sSet.has(rawVal) ? rawVal : '';
      if (rawVal && !sSet.has(rawVal)) {
        const rp = poolById[rawVal];
        warnings.push(`${rd.label.replace(/^[^ ]+ /, '')}: ${rp?.name || rawVal}`);
        delete currentRoles[rd.key];
      }
      const opts = starterPlayers.map((p: any) =>
        `<option value="${__cliCtx.e(p.id)}" ${curVal === p.id ? 'selected' : ''}>${__cliCtx.e(clientPosLabel(p))} · ${__cliCtx.e(p.name)}</option>`
      ).join('');
      return `<div>
        <label style="display:block;font-size:12px;font-weight:600;margin-bottom:3px">${rd.label}</label>
        <select class="role-pick" data-role="${rd.key}" style="width:100%" ${starterPlayers.length ? '' : 'disabled'}><option value="">${starterPlayers.length ? '— не назначен —' : '— сначала выберите старт —'}</option>${opts}</select>
      </div>`;
    }).join('');
    wrap.innerHTML = `
      <div style="font-weight:700;font-size:13px;margin-bottom:4px">⭐ Капитан и исполнители стандартов на матч</div>
      <div class="muted small" style="margin-bottom:8px">Отображаются только игроки стартового состава (${starterPlayers.length}).</div>
      <div class="grid g2" style="gap:8px">${fieldsHtml}</div>
      ${warnings.length ? `<div style="margin-top:8px;padding:7px 10px;border-radius:6px;background:#fffbeb;border:1px solid #fcd34d;color:#b45309;font-size:12px"><b>⚠ Сняты роли игроков вне старта:</b> ${__cliCtx.e(warnings.join('; '))} — назначьте исполнителей из стартового состава.</div>` : ''}
    `;
    wrap.querySelectorAll('.role-pick').forEach((sel: any) => {
      sel.addEventListener('change', () => {
        if (sel.value) currentRoles[sel.dataset.role] = sel.value;
        else delete currentRoles[sel.dataset.role];
        renderRolesEditor();
        if (sel.dataset.role === 'captain') {
          renderSlotsEditor();
          applyLineupLockUi();
        }
      });
    });
  };

  const getNormalizedPlannedSubs = (sPids: any, bPids: any) =>
    normalizeClientPlannedSubs(currentPlannedSubs, sPids, bPids, subRules.maxSubs, maxMatchMin, noRestrictions ? 1 : 11);

  const simulateSubsLegionClient = (subs: any, sPids: any) => {
    const isLeg = (pid: any) => !!poolById[pid]?.isLegionnaire;
    const starterLeg = sPids.filter(isLeg).length;
    if (!isRpl) {
      return { ok: true, starterLeg, maxLeg: starterLeg, badIndices: new Set(), issues: [], rowStates: subs.map(() => ({ projected: 0, isOver: false, delta: 0 })) };
    }
    let curAlwaysLeg = starterLeg;
    let extraCondLeg = 0;
    let maxLeg = starterLeg;
    const badIndices = new Set();
    const issues: any = [];
    const rowStates = new Array(subs.length);
    let i = 0;
    while (i < subs.length) {
      const minVal = subs[i].minute;
      const condVal = subs[i].condition || 'always';
      let j = i;
      while (j < subs.length && subs[j].minute === minVal && (subs[j].condition || 'always') === condVal) j++;
      const batch = subs.slice(i, j);
      const batchDelta = batch.reduce((acc: any, ps: any) => acc + ((isLeg(ps.inPid) ? 1 : 0) - (isLeg(ps.outPid) ? 1 : 0)), 0);
      const projected = curAlwaysLeg + extraCondLeg + batchDelta;
      if (projected > maxLeg) maxLeg = projected;
      const isOver = projected > limit.onPitch;
      for (let k = i; k < j; k++) {
        const ps = subs[k];
        const d = (isLeg(ps.inPid) ? 1 : 0) - (isLeg(ps.outPid) ? 1 : 0);
        if (isOver && (d > 0 || batchDelta > 0)) badIndices.add(k);
        rowStates[k] = { projected, isOver, delta: d, cond: condVal };
      }
      if (isOver) {
        const culprit = batch.find((ps: any) => isLeg(ps.inPid) && !isLeg(ps.outPid)) || batch[0];
        const inNm = poolById[culprit.inPid]?.name || culprit.inPid;
        const outNm = poolById[culprit.outPid]?.name || culprit.outPid;
        const condNote = (condVal === 'always' && extraCondLeg > 0)
          ? ' (с учётом более ранних условных замен)'
          : (condVal !== 'always' ? ' (при срабатывании условия)' : '');
        issues.push(`${minVal}' (${inNm} вместо ${outNm}): станет ${projected}/${limit.onPitch}${condNote}`);
      }
      if (condVal === 'always') curAlwaysLeg += batchDelta;
      else if (batchDelta > 0) extraCondLeg += batchDelta;
      i = j;
    }
    return {
      ok: issues.length === 0 && starterLeg <= limit.onPitch,
      starterLeg,
      maxLeg,
      badIndices,
      issues,
      rowStates
    };
  };

  const cnt = () => {
    const { sPids, bPids } = getSelected();
    const a = sPids.length;
    const b = bPids.length;
    const legOnPitch = sPids.filter((id: any) => !!poolById[id]?.isLegionnaire).length;
    const validSubs = getNormalizedPlannedSubs(sPids, bPids);
    const subSim = simulateSubsLegionClient(validSubs, sPids);

    let legionInfo = '';
    if (isRpl) {
      const startOver = legOnPitch > limit.onPitch;
      const subsOver = !startOver && !subSim.ok;
      const isOver = startOver || subsOver;
      const subSuffix = subsOver
        ? ` · после замен до ${subSim.maxLeg}/${limit.onPitch} — ПРЕВЫШЕН ЛИМИТ!`
        : (validSubs.length && subSim.maxLeg !== legOnPitch ? ` (с заменами до ${subSim.maxLeg}/${limit.onPitch})` : '');
      legionInfo = ` · <span style="font-weight:700;color:${isOver ? '#dc2626' : '#15803d'}">⚡ Легионеров на поле: ${legOnPitch}/${limit.onPitch} (лимит ${limit.label})${startOver ? ' — ПРЕВЫШЕН ЛИМИТ!' : subSuffix}</span>`;
      const saveBtn = box.querySelector('.save');
      if (saveBtn && !isLineupLocked()) {
        if (isOver) {
          saveBtn.disabled = true;
          saveBtn.title = startOver
            ? `Превышен лимит легионеров в старте (${legOnPitch} из ${limit.onPitch})`
            : `Превышен лимит легионеров при заменах (${subSim.issues[0] || `до ${subSim.maxLeg} из ${limit.onPitch}`})`;
        } else {
          saveBtn.disabled = false;
          saveBtn.title = '';
        }
      }
    }
    box.querySelector('[data-cnt]').innerHTML = `— старт ${a}/11, скамейка ${b}${legionInfo}`;
    box.querySelectorAll('select[data-p]').forEach((sel: any) => {
      const row = sel.closest('.pick');
      if (!row) return;
      row.style.background = sel.value === 's'
        ? 'rgba(22,163,74,0.09)'
        : (sel.value === 'b' ? 'rgba(59,130,246,0.07)' : '');
    });
    const resetBtn = box.querySelector('.reset-lineup-btn');
    if (resetBtn) resetBtn.disabled = a === 0 && b === 0;
    if (bonusEditorApi) bonusEditorApi.updateSets(sPids, bPids);
  };
  const draftSubWindow = {
    minute: Math.min(maxMatchMin, Math.max(1, maxMatchMin >= 85 ? 60 : Math.round(maxMatchMin * 0.65))),
    count: 1,
    condition: 'always'
  };
  const renderSubsEditor = () => {
    const { sPids, bPids } = getSelected();
    renderGroupedSubsEditor({
      wrap: box.querySelector('#subs_editor'),
      titlePrefix: '🔄 Плановые замены на матч',
      emptyNeedsPlayersMsg: noRestrictions
        ? 'Чтобы поставить замены, выберите хотя бы 1 игрока в старт и хотя бы 1 игрока на скамейку.'
        : 'Чтобы поставить замены, выберите 11 игроков в стартовый состав и хотя бы 1 игрока на скамейку.',
      sPids,
      bPids,
      poolById,
      subRules,
      maxMatchMin,
      plannedSubs: currentPlannedSubs,
      draftWindow: draftSubWindow,
      isLocked: isLineupLocked(),
      isRpl,
      limit,
      minStarters: noRestrictions ? 1 : 11,
      simulateSubsLegionClient,
      onSyncValid: (valid: any) => { currentPlannedSubs = valid; },
      onChange: (nextList: any) => {
        currentPlannedSubs = nextList;
        renderSubsEditor();
      },
      onAfterRender: () => { cnt(); }
    });
  };

  cnt();
  renderSlotsEditor();
  renderSubsEditor();
  renderRolesEditor();
  applyLineupLockUi();
  const initialLockInfo = __cliCtx.getClientLineupLockInfo(f);
  if (!initialLockInfo.locked && Number.isFinite(initialLockInfo.remainingToLockMs) && initialLockInfo.remainingToLockMs <= 24 * 60 * 60 * 1000) {
    setTimeout(() => {
      if (box.isConnected) applyLineupLockUi();
    }, initialLockInfo.remainingToLockMs + 250);
  }
  let fmEditTimer: any = null;
  const handleFormationEdit = () => {
    if (isLineupLocked()) return;
    const fmVal = String(box.querySelector('.fm')?.value || '').trim();
    if (!isCompleteFormation(fmVal)) return;
    const normVal = clientNormalizeFormationStr(fmVal);
    if (normVal !== clientNormalizeFormationStr(lastValidFm)) {
      lastValidFm = fmVal;
      currentSlots = [];
      renderSlotsEditor();
      applyLineupLockUi();
    }
  };
  box.addEventListener('change', (ev: any) => {
    if (isLineupLocked()) return;
    if (ev.target.matches('select[data-p]')) {
      cnt();
      renderSlotsEditor();
      renderSubsEditor();
      renderRolesEditor();
      applyLineupLockUi();
    } else if (ev.target.matches('.fm')) {
      clearTimeout(fmEditTimer);
      cnt();
      handleFormationEdit();
      renderRolesEditor();
      applyLineupLockUi();
    }
  });
  box.querySelector('.fm')?.addEventListener('input', () => {
    clearTimeout(fmEditTimer);
    fmEditTimer = setTimeout(() => {
      handleFormationEdit();
      schedulePreview();
    }, 360);
  });
  box.querySelectorAll('.fm-preset-chip[data-fm-preset]').forEach((btn: any) => {
    btn.addEventListener('click', () => {
      if (isLineupLocked()) return;
      clearTimeout(fmEditTimer);
      const fmEl = box.querySelector('.fm');
      if (!fmEl) return;
      fmEl.value = btn.dataset.fmPreset;
      lastValidFm = btn.dataset.fmPreset;
      currentSlots = [];
      renderSlotsEditor();
      applyLineupLockUi();
      schedulePreview();
    });
  });
  box.querySelector('.reset-lineup-btn')?.addEventListener('click', () => {
    if (isLineupLocked()) {
      applyLineupLockUi();
      return __cliCtx.toast('До начала матча осталось менее 10 минут — вносить правки в состав и тактику уже нельзя', 1);
    }
    const sels = [...box.querySelectorAll('select[data-p]:not(:disabled)')];
    if (!sels.some((s: any) => s.value !== '')) return;
    sels.forEach((s: any) => { s.value = ''; });
    currentSlots = [];
    currentPlannedSubs = [];
    cnt();
    renderSlotsEditor();
    renderSubsEditor();
    renderRolesEditor();
    applyLineupLockUi();
    schedulePreview();
    __cliCtx.toast('Состав сброшен — выберите игроков заново');
  });

  const bonusMount = box.querySelector('#bonuses_editor_mount');
  if (bonusMount) {
    __cliCtx.ensureBonuses().then((m: any) => {
      const { sPids, bPids } = getSelected();
      bonusEditorApi = m.mountBonusEditor(bonusMount, {
        fixture: f,
        clubData: c,
        players: [...sq],
        startersSet: new Set(sPids),
        benchSet: new Set(bPids)
      });
      bonusEditorApi?.applyLockUi?.();
      applyLineupLockUi();
    }).catch(() => {});
  }

  const liveBox = box.querySelector('#tactical_preview_widget');
  let prevTimer: any = null;
  const updateLiveTactics = async () => {
    if (!liveBox) return;
    const { sPids: starters } = getSelected();
    const tactics = box.querySelector('.tc1')?.value || '';
    const speech = box.querySelector('.sp1')?.value || '';
    const training = box.querySelector('.tr1')?.value || '';
    const formation = box.querySelector('.fm')?.value || '4-3-3';
    const slotsPayload = currentSlots.length === starters.length && starters.length > 0 ? currentSlots : undefined;

    try {
      const res = await __cliCtx.api('/club/tactics/preview', withT({ fid: f.id, starters, tactics, speech, training, formation, slots: slotsPayload }));
      if (!res || !res.ok) return;
      const coach = res.coach || c.team?.coach;
      const slotEntries = Array.isArray(res.slots) ? res.slots : [];
      const forcedSlots = slotEntries.filter((x: any) => x.fit && (x.fit.severity === 'forced' || x.fit.severity === 'critical'));
      const minorSlots = slotEntries.filter((x: any) => x.fit && x.fit.severity === 'minor');
      const fatWarns = Array.isArray(res.fatigueWarnings) ? res.fatigueWarnings : [];
      const rSum = res.readinessSummary || null;
      const avgPct = rSum ? Math.max(0, Math.min(100, Math.round(rSum.avgReadiness ?? 100))) : 100;
      const avgColor = avgPct >= 85 ? '#16a34a' : (avgPct >= 65 ? '#f59e0b' : '#dc2626');
      const avgVerdict = !rSum || !rSum.total
        ? 'Выберите игроков в стартовый состав для оценки физической готовности.'
        : (rSum.exhaustedCount > 0
          ? `Внимание: ${rSum.exhaustedCount} игрок(а) старта истощены — высокий риск просадки после 65-й минуты, лучше дать им отдых.`
          : (rSum.tiredCount > 0
            ? `${rSum.tiredCount} игрок(а) старта с повышенной нагрузкой — планируйте замену во 2-м тайме.`
            : 'Все выбранные игроки старта свежие или в отличном игровом тонусе — готовы на весь матч.'));

      liveBox.innerHTML = `
        ${coach ? `<div class="muted small" style="margin-bottom:6px"><b>👔 Главный тренер:</b> ${__cliCtx.e(coach.name)}${isAdmin && (coach.styleTitle || coach.style || coach.favoriteFormation) ? ` (${[coach.styleTitle || coach.style ? `профиль: ${__cliCtx.e(coach.styleTitle || coach.style)}` : '', coach.favoriteFormation ? `схема: ${__cliCtx.e(coach.favoriteFormation)}` : ''].filter(Boolean).join(', ')})` : ''}</div>` : ''}
        ${slotEntries.length > 0 && (noRestrictions || slotEntries.length === 11) ? `
        <div style="margin-top:6px">
          <div style="font-weight:700;margin-bottom:4px">🧭 Соответствие позициям в схеме</div>
          ${forcedSlots.length
            ? forcedSlots.map((x: any) => `<div class="small" style="color:#b45309">⚠️ <b>${__cliCtx.e(poolById[x.pid]?.name || x.pid)}</b> (${__cliCtx.e(clientPosLabel(poolById[x.pid] || x.naturalPos))} → <b>${__cliCtx.e(x.slotPos)}</b>): ${__cliCtx.e(x.fit.note || x.fit.label)}</div>`).join('')
            : (minorSlots.length
              ? `<div class="small" style="color:#0369a1">ℹ️ ${minorSlots.length} смен/адаптаций ролей (${minorSlots.map((x: any) => `${__cliCtx.e(poolById[x.pid]?.name || '')}: ${__cliCtx.e(clientPosLabel(poolById[x.pid] || x.naturalPos))}→${__cliCtx.e(x.slotPos)}`).join(', ')}) — оцениваются индивидуально по профилю игрока.</div>`
              : `<div class="small" style="color:#15803d">✅ Все ${slotEntries.length} игроков старта выходят на своих родных или дополнительных позициях.</div>`)}
        </div>` : ''}
        ${isAdmin ? `<div style="margin-top:10px;padding-top:10px;border-top:1px dashed var(--line)">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:4px">
            <div style="font-weight:700">🔒 🔋 Готовность и усталость старта (только админ)</div>
            ${rSum && rSum.total ? `<span class="tag" style="font-weight:700;background:#fff;border-color:${avgColor};color:${avgColor}">Средняя готовность: ${avgPct}%</span>` : ''}
          </div>
          ${rSum && rSum.total ? `
            <div class="fat-bar" style="height:6px;margin:4px 0 6px"><span style="width:${avgPct}%;background:${avgColor}"></span></div>
            <div class="small" style="margin-bottom:6px;color:${rSum.exhaustedCount ? '#b91c1c' : (rSum.tiredCount ? '#b45309' : '#15803d')}">${__cliCtx.e(avgVerdict)}</div>
            <div class="row" style="gap:6px;flex-wrap:wrap;margin-bottom:${fatWarns.length ? '6px' : '0'}">
              <span class="tag" style="font-size:11px;background:#f0fdf4;color:#15803d;border-color:#86efac">🔋 Свежие: ${rSum.freshCount}</span>
              <span class="tag" style="font-size:11px;background:#f0fdfa;color:#0f766e;border-color:#99f6e4">⚡ В тонусе: ${rSum.moderateCount}</span>
              ${rSum.tiredCount ? `<span class="tag" style="font-size:11px;background:#fffbeb;color:#b45309;border-color:#fcd34d">😓 Устали: ${rSum.tiredCount}</span>` : ''}
              ${rSum.exhaustedCount ? `<span class="tag" style="font-size:11px;background:#fef2f2;color:#b91c1c;border-color:#fca5a5">🔥 Истощены: ${rSum.exhaustedCount}</span>` : ''}
            </div>
          ` : ''}
          ${fatWarns.length
            ? `<div style="display:flex;flex-wrap:wrap;gap:6px">${fatWarns.map((w: any) => `<span class="tag" style="font-size:11px;background:${w.level === 'exhausted' ? '#fee2e2' : '#fffbeb'};color:${w.level === 'exhausted' ? '#b91c1c' : '#b45309'};border-color:${w.level === 'exhausted' ? '#fca5a5' : '#fcd34d'}">${w.level === 'exhausted' ? '🔥' : '😓'} ${__cliCtx.e(w.name)}${w.readiness != null ? ` (${w.readiness}%)` : ''} — ${__cliCtx.e(w.label)}</span>`).join('')}</div>`
            : (!rSum || !rSum.total ? '<div class="small muted">Выберите игроков старта для анализа готовности.</div>' : '')}
        </div>` : ''}
      `;
    } catch (_: any) {}
  };

  const schedulePreview = () => {
    clearTimeout(prevTimer);
    prevTimer = setTimeout(updateLiveTactics, 300);
  };
  schedulePreview();
  const tcEl = box.querySelector('.tc1');
  const tcCntEl = box.querySelector('.tc1-cnt');
  const clearTacticsBtn = box.querySelector('.clear-tactics-btn');
  const syncTacticsMeta = () => {
    if (tcEl && tcEl.value.length > 10000) tcEl.value = tcEl.value.slice(0, 10000);
    if (tcCntEl && tcEl) tcCntEl.textContent = `${tcEl.value.length.toLocaleString('ru-RU')} / 10 000`;
    if (clearTacticsBtn && tcEl) clearTacticsBtn.disabled = !tcEl.value.length;
  };
  syncTacticsMeta();
  tcEl?.addEventListener('input', () => {
    syncTacticsMeta();
    schedulePreview();
  });
  if (clearTacticsBtn && tcEl) {
    clearTacticsBtn.onclick = async () => {
      if (isLineupLocked()) {
        applyLineupLockUi();
        return __cliCtx.toast(getLineupLockToast(), 1);
      }
      if (!tcEl.value.length) return;
      clearTacticsBtn.disabled = true;
      tcEl.value = '';
      if (f.lineup) f.lineup.tactics = '';
      syncTacticsMeta();
      schedulePreview();
      const r = await __cliCtx.act(() => __cliCtx.api('/club/tactics/clear-tactics', withT({ fid: f.id })), 'Тактика очищена');
      if (!r) syncTacticsMeta();
      applyLineupLockUi();
    };
  }
  const spEl = box.querySelector('.sp1');
  const spCntEl = box.querySelector('.sp1-cnt');
  const clearSpeechBtn = box.querySelector('.clear-speech-btn');
  const syncSpeechMeta = () => {
    if (spEl && spEl.value.length > 10000) spEl.value = spEl.value.slice(0, 10000);
    if (spCntEl && spEl) spCntEl.textContent = `${spEl.value.length.toLocaleString('ru-RU')} / 10 000`;
    if (clearSpeechBtn && spEl) clearSpeechBtn.disabled = isLineupLocked() || !spEl.value.length;
  };
  syncSpeechMeta();
  spEl?.addEventListener('input', () => {
    syncSpeechMeta();
    schedulePreview();
  });
  if (clearSpeechBtn && spEl) {
    clearSpeechBtn.onclick = async () => {
      if (isLineupLocked()) {
        applyLineupLockUi();
        return __cliCtx.toast(getLineupLockToast(), 1);
      }
      if (!spEl.value.length) return;
      clearSpeechBtn.disabled = true;
      spEl.value = '';
      if (f.lineup) f.lineup.speech = '';
      syncSpeechMeta();
      schedulePreview();
      const r = await __cliCtx.act(() => __cliCtx.api('/club/tactics/clear-speech', withT({ fid: f.id })), 'Речь тренера очищена');
      if (!r) syncSpeechMeta();
      applyLineupLockUi();
    };
  }
  const trEl = box.querySelector('.tr1');
  const trCntEl = box.querySelector('.tr1-cnt');
  const clearTrainingBtn = box.querySelector('.clear-training-btn');
  const syncTrainingMeta = () => {
    if (trEl && trEl.value.length > 7000) trEl.value = trEl.value.slice(0, 7000);
    if (trCntEl && trEl) trCntEl.textContent = `${trEl.value.length.toLocaleString('ru-RU')} / 7 000`;
    if (clearTrainingBtn && trEl) clearTrainingBtn.disabled = isLineupLocked() || !trEl.value.length;
  };
  syncTrainingMeta();
  trEl?.addEventListener('input', () => {
    syncTrainingMeta();
    schedulePreview();
  });
  if (clearTrainingBtn && trEl) {
    clearTrainingBtn.onclick = async () => {
      if (isLineupLocked()) {
        applyLineupLockUi();
        return __cliCtx.toast(getLineupLockToast(), 1);
      }
      if (!trEl.value.length) return;
      clearTrainingBtn.disabled = true;
      trEl.value = '';
      if (f.lineup) f.lineup.training = '';
      syncTrainingMeta();
      schedulePreview();
      const r = await __cliCtx.act(() => __cliCtx.api('/club/tactics/clear-training', withT({ fid: f.id })), 'Тренировочный план очищен');
      if (!r) syncTrainingMeta();
      applyLineupLockUi();
    };
  }
  const presetSel = box.querySelector('.tactic-preset-sel');
  const applyPresetBtn = box.querySelector('.apply-tactic-preset-btn');
  if (presetSel && applyPresetBtn) {
    applyPresetBtn.onclick = () => {
      if (isLineupLocked()) {
        applyLineupLockUi();
        return __cliCtx.toast(getLineupLockToast(), 1);
      }
      const idx = presetSel.value === '' ? -1 : Number(presetSel.value);
      const pr = presets[idx];
      if (!pr) return __cliCtx.toast('Выберите тактику из списка', 1);
      if (tcEl) tcEl.value = String(pr.tactics || '').slice(0, 10000);
      if (spEl) spEl.value = String(pr.speech || '').slice(0, 10000);
      if (trEl) trEl.value = String(pr.training || '').slice(0, 7000);
      const fmEl = box.querySelector('.fm');
      if (fmEl && pr.formation && isCompleteFormation(pr.formation)) {
        const nextFm = String(pr.formation).trim();
        if (nextFm !== lastValidFm) {
          fmEl.value = nextFm;
          lastValidFm = nextFm;
          currentSlots = [];
          renderSlotsEditor();
        }
      }
      syncTacticsMeta();
      syncSpeechMeta();
      syncTrainingMeta();
      applyLineupLockUi();
      schedulePreview();
      __cliCtx.toast('Тактика подставлена — нажмите «Сохранить» для этого матча');
    };
  }
  box.querySelector('.fm')?.addEventListener('input', schedulePreview);
  box.addEventListener('change', schedulePreview);
  applyLineupLockUi();

  box.querySelector('.save').onclick = async () => {
    if (isLineupLocked()) {
      applyLineupLockUi();
      return __cliCtx.toast(getLineupLockToast(), 1);
    }
    const { sPids: starters, bPids: bench } = getSelected();
    const validSubs = getNormalizedPlannedSubs(starters, bench);
    currentPlannedSubs = validSubs;
    if (isRpl) {
      const subSim = simulateSubsLegionClient(validSubs, starters);
      if (subSim.starterLeg > limit.onPitch) {
        return __cliCtx.toast(`Превышен лимит легионеров в старте (${subSim.starterLeg}/${limit.onPitch})`, 1);
      }
      if (!subSim.ok) {
        return __cliCtx.toast(`Превышен лимит легионеров при заменах: ${subSim.issues[0] || `до ${subSim.maxLeg}/${limit.onPitch}`}`, 1);
      }
    }
    const rolesPayload: any = {};
    box.querySelectorAll('.role-pick').forEach((sel: any) => {
      if (sel.value) rolesPayload[sel.dataset.role] = sel.value;
    });
    const normalizedFm = clientNormalizeFormationStr(box.querySelector('.fm').value);
    const fmChangedBeforeRender = normalizedFm !== clientNormalizeFormationStr(lastValidFm);
    let slotsPayload = [...box.querySelectorAll('.slot-pick')]
      .filter((sel: any) => Number.isFinite(Number(sel.dataset.slotIdx)))
      .sort((a: any, b: any) => Number(a.dataset.slotIdx) - Number(b.dataset.slotIdx))
      .map((sel: any) => {
        const sIdx = sel.dataset.slotIdx;
        const posSel = box.querySelector(`.slot-pos-pick[data-slot-idx="${sIdx}"]`);
        return {
          slot: posSel?.value || sel.dataset.slotPos,
          pid: sel.value
        };
      });
    if (fmChangedBeforeRender || slotsPayload.length !== starters.length || clientAreExplicitSlotsCorrupted(slotsPayload, starters, normalizedFm, poolById)) {
      const baseSlots = fmChangedBeforeRender ? [] : currentSlots;
      slotsPayload = clientAssignSlots(normalizedFm, starters, baseSlots, poolById).map((a: any) => ({ slot: a.slotPos, pid: a.pid }));
    }
    const expectedUpdatedAt = Number(f.lineup?.updatedAt ?? f.lineup?.at ?? 0) || 0;
    const r = await __cliCtx.act(() => __cliCtx.api('/club/lineup', withT({
      fid: f.id,
      expectedUpdatedAt,
      formation: normalizedFm,
      starters,
      bench,
      slots: (slotsPayload.length === starters.length && slotsPayload.length > 0) ? slotsPayload : undefined,
      roles: rolesPayload,
      plannedSubs: currentPlannedSubs,
      tactics: (box.querySelector('.tc1')?.value || '').slice(0, 10000),
      speech: (box.querySelector('.sp1')?.value || '').slice(0, 10000),
      training: (box.querySelector('.tr1')?.value || '').slice(0, 7000),
      matchBonuses: bonusEditorApi ? bonusEditorApi.getPayload() : undefined
    })), 'Сохранено');
    if (r) __cliCtx.pgClub(app);
  };
}
function intraLineupForm(box: any, f: any, c: any, withT: any, app: any) {
  const isAdmin = __cliCtx.S.me?.role === 'admin';
  const subRules = resolveClientMatchSubRules(f);
  const matchFmt = resolveClientMatchFormat(f);
  const varRule = resolveClientVarRule(f);
  const tbRule = resolveClientTieBreakerRule(f);
  const maxMatchMin = Math.max(5, Number(matchFmt?.totalMinutes || 90));
  const presets = Array.isArray(c.tacticPresets) ? c.tacticPresets : [];
  const hLbl = f.homeLabel || 'Основа';
  const aLbl = f.awayLabel || 'Запас';
  const order: Record<string, any> = { ВР: 0, ЛЗ: 1, ЦЗ: 2, ПЗ: 3, ЛП: 4, ОП: 5, ЦП: 6, АП: 7, ПП: 8, ЛВ: 9, ЦФ: 10, ПВ: 11 };
  const fFatMap = isAdmin ? (f.fatigueByPid || {}) : {};
  const fAvailMap = f.availByPid || {};

  const sq = [...(c.squad || [])];
  const extraRoster = [...(f.extraRosterPlayers || [])];
  const seenPool = new Set();
  const allPool: any = [];
  const poolById: any = {};
  const pushPool = (p: any, srcGroup: any) => {
    if (!p || !p.id || seenPool.has(p.id)) return;
    seenPool.add(p.id);
    const wrapped = { ...p, _src: srcGroup };
    allPool.push(wrapped);
    poolById[p.id] = wrapped;
  };
  sq.forEach((p: any) => pushPool(p, 'squad'));
  extraRoster.forEach((p: any) => pushPool(p, 'roster'));
  const perfScore = (p: any) => {
    const r = Number(p.avgRating || (Number(p.rating) > 0 && Number(p.rating) <= 10.5 ? p.rating : 0));
    return r * 2 + Number(p.goals || 0) * 3 + Number(p.assists || 0) * 2 + Number(p.matches || 0) * 0.5;
  };
  allPool.sort((a: any, b: any) => (order[a.pos] ?? 6) - (order[b.pos] ?? 6) || perfScore(b) - perfScore(a) || String(a.name || '').localeCompare(String(b.name || ''), 'ru'));

  const noRestrictions = !!f.noRestrictions;
  const isPlayerAvail = (p: any) => {
    if (!p) return false;
    if (noRestrictions) return true;
    const av = fAvailMap[p.id];
    return av ? !!av.available : !!p.available;
  };
  const availIds = new Set(allPool.filter(isPlayerAvail).map((p: any) => p.id));
  const availGkTotal = allPool.filter((p: any) => availIds.has(p.id) && clientPlayerPositions(p).includes('ВР')).length;

  const initH = f.homeLineup || f.autoHome || { formation: '4-3-3', starters: [], bench: [], roles: {}, plannedSubs: [], slots: [], tactics: '', speech: '', training: '' };
  const initA = f.awayLineup || f.autoAway || { formation: '4-3-3', starters: [], bench: [], roles: {}, plannedSubs: [], slots: [], tactics: '', speech: '', training: '' };

  const assign: any = {};
  allPool.forEach((p: any) => { assign[p.id] = 'none'; });
  const seedAssignments = (Lh: any, La: any) => {
    allPool.forEach((p: any) => { assign[p.id] = 'none'; });
    const taken = new Set();
    const put = (ids: any, code: any) => {
      for (const pid of (Array.isArray(ids) ? ids : [])) {
        if (availIds.has(pid) && !taken.has(pid)) {
          assign[pid] = code;
          taken.add(pid);
        }
      }
    };
    put(Lh?.starters, 'home_start');
    put(La?.starters, 'away_start');
    put(Lh?.bench, 'home_bench');
    put(La?.bench, 'away_bench');
  };
  seedAssignments(initH, initA);

  const defSubMin = Math.min(maxMatchMin, Math.max(1, maxMatchMin >= 85 ? 60 : Math.round(maxMatchMin * 0.65)));
  const sideState: Record<string, any> = {
    home: {
      formation: initH.formation || '4-3-3',
      lastValidFm: initH.formation || '4-3-3',
      slots: Array.isArray(initH.slots) ? initH.slots.map((x: any) => ({ ...x })) : [],
      roles: { ...(initH.roles || {}) },
      plannedSubs: Array.isArray(initH.plannedSubs) ? initH.plannedSubs.map((x: any) => ({ ...x })) : [],
      draftWindow: { minute: defSubMin, count: 1, condition: 'always' },
      tactics: initH.tactics || '',
      speech: initH.speech || '',
      training: initH.training || ''
    },
    away: {
      formation: initA.formation || '4-3-3',
      lastValidFm: initA.formation || '4-3-3',
      slots: Array.isArray(initA.slots) ? initA.slots.map((x: any) => ({ ...x })) : [],
      roles: { ...(initA.roles || {}) },
      plannedSubs: Array.isArray(initA.plannedSubs) ? initA.plannedSubs.map((x: any) => ({ ...x })) : [],
      draftWindow: { minute: defSubMin, count: 1, condition: 'always' },
      tactics: initA.tactics || '',
      speech: initA.speech || '',
      training: initA.training || ''
    }
  };
  let activeSide = 'home';
  let poolFilter = 'all';

  const getSidePids = (sKey: any) => {
    const sPids: any = [], bPids: any = [];
    for (const p of allPool) {
      const v = assign[p.id];
      if (v === `${sKey}_start`) sPids.push(p.id);
      else if (v === `${sKey}_bench`) bPids.push(p.id);
    }
    return { sPids, bPids };
  };

  const srcBadge = (p: any) => {
    if (p._src === 'roster') return '<span class="tag" style="background:#f3f4f6;color:#4b5563;font-size:10px">вне заявки</span>';
    return '';
  };

  box.innerHTML = `
    <div style="margin-top:12px;border-top:1px solid var(--line);padding-top:12px">
      ${noRestrictions ? `<div style="margin:0 0 10px;padding:8px 12px;border-radius:8px;background:#ecfeff;border:1px solid #67e8f9;color:#155e75;font-size:12.5px">🔓 <b>Ограничения на этот матч сняты администратором:</b> разрешены травмированные/дисквалифицированные игроки, не проверяется 10-минутный дедлайн, наличие вратаря и точное число игроков (достаточно от 1 до 11 в каждой команде).</div>` : ''}
      ${(f.postponed && !__cliCtx.getClientLineupLockInfo(f).locked) ? `<div style="margin:0 0 10px;padding:8px 12px;border-radius:8px;background:#fffbeb;border:1px solid #fde68a;color:#92400e;font-size:12.5px">📅 <b>Матч перенесён:</b> оба состава ещё не были поданы, поэтому их можно подать по обычному правилу${noRestrictions ? ' (на матч сняты ограничения)' : ' (не позднее чем за 10 минут до начала)'}. После подачи изменить составы на перенесённый матч будет нельзя.</div>` : ''}
      <div style="margin:0 0 10px;padding:8px 12px;border-radius:8px;background:#eff6ff;border:1px solid #bfdbfe;color:#1e3a8a;font-size:12.5px">⏱ <b>Формат спарринга:</b> ${__cliCtx.e(matchFmt.label)} · 🔄 <b>Замены:</b> ${__cliCtx.e(subRules.label)} · ⚖️ <b>При ничьей:</b> ${__cliCtx.e(tbRule.shortLabel)} · 📺 <b>VAR:</b> ${__cliCtx.e(varRule.shortLabel)}${(f.friendlyConditions || f.note) ? ` · <span class="muted">${__cliCtx.e(f.friendlyConditions || f.note)}</span>` : ''}</div>
      <div class="row sp" style="gap:8px;flex-wrap:wrap;margin-bottom:8px">
        <div id="intra_summary_bar" style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"></div>
        <div class="row" style="gap:6px;flex-wrap:wrap">
          <button type="button" class="btn sm alt" id="intra_auto_btn">⚡ Авторазделение 11 на 11</button>
          <button type="button" class="btn sm alt" id="intra_swap_btn">🔄 Поменять команды</button>
          <button type="button" class="btn sm alt" id="intra_reset_btn">🧹 Сбросить</button>
        </div>
      </div>

      <div class="row" style="gap:6px;flex-wrap:wrap;margin-bottom:8px" id="intra_filter_bar">
        <button type="button" class="btn sm" data-ifilter="all">Все (${allPool.length})</button>
        <button type="button" class="btn sm alt" data-ifilter="home">🏠 ${__cliCtx.e(hLbl)}</button>
        <button type="button" class="btn sm alt" data-ifilter="away">✈️ ${__cliCtx.e(aLbl)}</button>
        <button type="button" class="btn sm alt" data-ifilter="none">Не распределены</button>
      </div>

      <div style="max-height:380px;overflow:auto;border:1px solid var(--border);border-radius:8px;padding:6px 10px;background:#fff" id="intra_pool_list"></div>

      <div class="tabs" style="margin-top:12px" id="intra_side_tabs">
        <button type="button" data-iside="home" class="on">🏠 Тактика: ${__cliCtx.e(hLbl)}</button>
        <button type="button" data-iside="away">✈️ Тактика: ${__cliCtx.e(aLbl)}</button>
      </div>

      <div style="margin-top:8px;padding:12px;border:1px solid var(--border);border-radius:8px;background:#fff" id="intra_tactics_pane">
        <label class="small">Схема (${__cliCtx.e(hLbl)} / ${__cliCtx.e(aLbl)}) <span class="muted">(можно написать любую: 4-1-2-1-2, 3-2-2-2-1, 5-5...)</span></label>
        <div class="fm-row-box" style="margin-top:4px">
          <input id="intra_fm" placeholder="4-3-3" style="max-width:170px">
          <div class="fm-presets">${CLIENT_FORMATION_PRESETS.map((pf: any) => `<button type="button" class="fm-preset-chip intra-fm-chip" data-intra-fm-preset="${pf}">${pf}</button>`).join('')}</div>
        </div>
        <div id="intra_slots_editor" style="margin-top:10px;padding:10px 12px;border-radius:8px;background:var(--soft);border:1px solid var(--border)"></div>
        <div id="intra_subs_editor" style="margin-top:10px;padding:10px 12px;border-radius:8px;background:var(--soft);border:1px solid var(--border)"></div>
        <div id="intra_roles_editor" style="margin-top:10px;padding:10px 12px;border-radius:8px;background:var(--soft);border:1px solid var(--border)"></div>
        ${presets.length ? `<div class="row" style="gap:8px;align-items:center;flex-wrap:wrap;margin-top:10px;padding:8px 10px;border-radius:8px;background:var(--soft);border:1px solid var(--border)">
          <span class="small" style="font-weight:600">📋 Подставить прошлую тактику:</span>
          <select id="intra_preset_sel" style="flex:1;min-width:190px">
            <option value="">— Выберите сохранённую тактику —</option>
            ${presets.map((pr: any, idx: any) => `<option value="${idx}">${__cliCtx.e(pr.title || pr.label || ('Тактика #' + (idx + 1)))}</option>`).join('')}
          </select>
          <button type="button" class="btn sm alt" id="intra_apply_preset">Подставить</button>
        </div>` : ''}
        <div class="row sp" style="align-items:center;margin-top:10px"><label class="small" style="margin:0;font-weight:600">Тактика выбранной команды</label><div class="row" style="gap:8px;align-items:center"><span class="small muted" id="intra_tc_cnt">0 / 10 000</span><button type="button" class="btn sm alt" id="intra_clear_tc">Очистить</button></div></div>
        <textarea id="intra_tc" rows="2" maxlength="10000" style="width:100%;margin-top:4px" placeholder="Тактические указания на спарринг для выбранной команды"></textarea>
        <div class="row sp" style="align-items:center;margin-top:8px"><label class="small" style="margin:0;font-weight:600">Речь тренера команде</label><div class="row" style="gap:8px;align-items:center"><span class="small muted" id="intra_sp_cnt">0 / 10 000</span><button type="button" class="btn sm alt" id="intra_clear_sp">Очистить</button></div></div>
        <textarea id="intra_sp" rows="2" maxlength="10000" style="width:100%;margin-top:4px" placeholder="Обращение и настрой тренера в раздевалке"></textarea>
        <div class="row sp" style="align-items:center;margin-top:8px"><label class="small" style="margin:0;font-weight:600">План тренировок / акценты спарринга</label><div class="row" style="gap:8px;align-items:center"><span class="small muted" id="intra_tr_cnt">0 / 7 000</span><button type="button" class="btn sm alt" id="intra_clear_tr">Очистить</button></div></div>
        <textarea id="intra_tr" rows="2" maxlength="7000" style="width:100%;margin-top:4px" placeholder="Например: отработка прессинга и стандартов"></textarea>
        <div id="intra_preview_widget" style="margin-top:10px;padding:10px 12px;border-radius:8px;background:var(--soft);border:1px solid var(--border);font-size:12.5px"></div>
      </div>

      <div id="intra_lock_notice" style="display:none;margin-top:10px;padding:8px 12px;border-radius:8px;background:#fef2f2;border:1px solid #fecaca;color:#991b1b;font-size:12.5px;font-weight:600">🔒 До начала матча осталось менее 10 минут — вносить правки в составы и тактику уже нельзя (доступен только просмотр).</div>
      <div id="intra_err_hint" class="small" style="margin-top:8px;color:#991b1b"></div>
      <div class="row" style="gap:8px;margin-top:10px;flex-wrap:wrap;align-items:center">
        <button type="button" class="btn" id="intra_save_btn">💾 Сохранить оба состава (11 на 11)</button>
        <span class="muted small" id="intra_deadline_note">Составы и тактику можно менять не позднее чем за 10 минут до начала матча.</span>
      </div>
    </div>`;

  const getIntraLockState = () => __cliCtx.getClientLineupLockInfo(f);
  const isIntraLocked = () => getIntraLockState().locked;
  const getIntraLockToast = () => (getIntraLockState().reason === 'postponed_submitted'
    ? 'Матч перенесён — составы уже были поданы, поэтому менять их больше нельзя'
    : 'До начала матча осталось менее 10 минут — вносить правки в составы и тактику уже нельзя');
  const applyIntraLockUi = () => {
    const lockState = getIntraLockState();
    const locked = lockState.locked;
    const isPostponedLock = lockState.reason === 'postponed_submitted';
    const notice = box.querySelector('#intra_lock_notice');
    if (notice) {
      notice.style.display = locked ? '' : 'none';
      notice.textContent = isPostponedLock
        ? '🔒 Матч перенесён — составы уже были поданы, поэтому менять их больше нельзя (доступен только просмотр).'
        : '🔒 До начала матча осталось менее 10 минут — вносить правки в составы и тактику уже нельзя (доступен только просмотр).';
    }
    const note = box.querySelector('#intra_deadline_note');
    if (note) {
      note.textContent = locked
        ? (isPostponedLock
            ? '🔒 Матч перенесён — составы уже поданы, правки больше недоступны.'
            : '🔒 До начала матча осталось менее 10 минут — вносить правки в составы и тактику уже нельзя.')
        : (f.postponed && !noRestrictions && !f.lineupLockExempt
            ? 'Матч перенесён: составы можно подать не позднее чем за 10 минут до начала (после подачи изменить их будет нельзя).'
            : f.lineupLockExempt
              ? '🔓 Для вторых команд блокировка за 10 минут до матча снята — составы и тактику можно менять вплоть до старта игры.'
              : 'Составы и тактику можно менять не позднее чем за 10 минут до начала матча.');
      note.style.color = locked ? '#991b1b' : '';
    }
    if (!locked) return;
    box.querySelectorAll('#intra_auto_btn, #intra_swap_btn, #intra_reset_btn, select[data-intra-p], #intra_fm, .intra-fm-chip, #intra_slots_editor select, #intra_slots_editor button, #intra_subs_editor input, #intra_subs_editor select, #intra_subs_editor button, #intra_roles_editor select, #intra_preset_sel, #intra_apply_preset, #intra_tc, #intra_sp, #intra_tr, #intra_clear_tc, #intra_clear_sp, #intra_clear_tr, #intra_save_btn').forEach((el: any) => {
      el.disabled = true;
    });
  };

  const isCompleteFormation = (fm: any) => clientIsValidFormationInput(fm);

  const renderSummary = () => {
    const h = getSidePids('home');
    const a = getSidePids('away');
    const hGk = h.sPids.filter((id: any) => clientPlayerPositions(poolById[id]).includes('ВР')).length;
    const aGk = a.sPids.filter((id: any) => clientPlayerPositions(poolById[id]).includes('ВР')).length;
    const hOk = noRestrictions ? (h.sPids.length >= 1 && h.sPids.length <= 11) : (h.sPids.length === 11 && (availGkTotal < 1 || hGk >= 1));
    const aOk = noRestrictions ? (a.sPids.length >= 1 && a.sPids.length <= 11) : (a.sPids.length === 11 && (availGkTotal < 2 || aGk >= 1));
    box.querySelector('#intra_summary_bar').innerHTML = `
      <span class="tag" style="font-weight:700;background:${hOk ? '#dcfce7;color:#166534;border-color:#86efac' : '#fef9c3;color:#854d0e;border-color:#fde047'}">🏠 ${__cliCtx.e(hLbl)}: ${h.sPids.length}/11 (зап. ${h.bPids.length}, ВР: ${hGk})</span>
      <span class="tag" style="font-weight:700;background:${aOk ? '#dcfce7;color:#166534;border-color:#86efac' : '#fef9c3;color:#854d0e;border-color:#fde047'}">✈️ ${__cliCtx.e(aLbl)}: ${a.sPids.length}/11 (зап. ${a.bPids.length}, ВР: ${aGk})</span>`;
    const errs: any = [];
    if (noRestrictions) {
      if (h.sPids.length < 1 || h.sPids.length > 11) errs.push(`${hLbl}: выберите 1–11 игроков в старт`);
      if (a.sPids.length < 1 || a.sPids.length > 11) errs.push(`${aLbl}: выберите 1–11 игроков в старт`);
    } else {
      if (h.sPids.length !== 11) errs.push(`${hLbl}: нужно 11 в старте (сейчас ${h.sPids.length})`);
      else if (availGkTotal >= 1 && hGk === 0) errs.push(`${hLbl}: нужен вратарь в старте`);
      if (a.sPids.length !== 11) errs.push(`${aLbl}: нужно 11 в старте (сейчас ${a.sPids.length})`);
      else if (availGkTotal >= 2 && aGk === 0) errs.push(`${aLbl}: нужен вратарь в старте`);
    }
    box.querySelector('#intra_err_hint').textContent = errs.length ? '⚠ ' + errs.join(' · ') : '';
    const saveBtn = box.querySelector('#intra_save_btn');
    if (saveBtn) saveBtn.disabled = isIntraLocked() || errs.length > 0;
  };

  const renderPool = () => {
    const listEl = box.querySelector('#intra_pool_list');
    const filtered = allPool.filter((p: any) => {
      const v = assign[p.id];
      if (poolFilter === 'home') return v === 'home_start' || v === 'home_bench';
      if (poolFilter === 'away') return v === 'away_start' || v === 'away_bench';
      if (poolFilter === 'none') return v === 'none';
      return true;
    });
    listEl.innerHTML = filtered.length ? filtered.map((p: any) => {
      const ok = isPlayerAvail(p);
      const rawOk = fAvailMap[p.id] ? !!fAvailMap[p.id].available : !!p.available;
      const v = assign[p.id] || 'none';
      const av = fAvailMap[p.id];
      const why = !rawOk ? ((av?.unavailText || p.unavailText) || 'недоступен') : '';
      const fatHtml = isAdmin ? renderFatigueBadge(fFatMap[p.id], rawOk, why, { compact: true }) : '';
      const rowBg = v.startsWith('home_') ? 'background:#f0fdf4' : v.startsWith('away_') ? 'background:#eff6ff' : '';
      return `<div class="row sp" style="padding:5px 6px;border-bottom:1px solid var(--line);gap:8px;${rowBg}${!ok ? ';opacity:.6' : ''}">
        <span style="min-width:0;flex:1">${clientPosBadgeHtml(p)} <b>${__cliCtx.e(p.name)}</b> ${srcBadge(p)} ${fatHtml}${why && ok ? ` <span class="muted small">(${__cliCtx.e(why)} — допущен)</span>` : ''}</span>
        ${ok ? `<select data-intra-p="${__cliCtx.e(p.id)}" style="min-width:190px">
          <option value="none" ${v === 'none' ? 'selected' : ''}>— Не играет —</option>
          <option value="home_start" ${v === 'home_start' ? 'selected' : ''}>🏠 Старт: ${__cliCtx.e(hLbl)}</option>
          <option value="home_bench" ${v === 'home_bench' ? 'selected' : ''}>🏠 Запас: ${__cliCtx.e(hLbl)}</option>
          <option value="away_start" ${v === 'away_start' ? 'selected' : ''}>✈️ Старт: ${__cliCtx.e(aLbl)}</option>
          <option value="away_bench" ${v === 'away_bench' ? 'selected' : ''}>✈️ Запас: ${__cliCtx.e(aLbl)}</option>
        </select>` : `<span class="small" style="color:#b91c1c">${__cliCtx.e(why)}</span>`}
      </div>`;
    }).join('') : '<div class="muted small" style="padding:10px">Нет игроков в этом фильтре.</div>';

    box.querySelectorAll('#intra_filter_bar [data-ifilter]').forEach((btn: any) => {
      btn.classList.toggle('alt', btn.dataset.ifilter !== poolFilter);
    });
  };

  let prevTimer: any = null;
  const schedulePreview = () => {
    clearTimeout(prevTimer);
    prevTimer = setTimeout(async () => {
      const liveBox = box.querySelector('#intra_preview_widget');
      if (!liveBox) return;
      const stSide = sideState[activeSide];
      const { sPids: starters } = getSidePids(activeSide);
      const slotsPayload = stSide.slots.length === starters.length && starters.length > 0 ? stSide.slots : undefined;
      try {
        const res = await __cliCtx.api('/club/tactics/preview', withT({ fid: f.id, starters, tactics: stSide.tactics, speech: stSide.speech, training: stSide.training, formation: stSide.formation, slots: slotsPayload }));
        if (!res || !res.ok) return;
        const slotEntries = Array.isArray(res.slots) ? res.slots : [];
        const forcedSlots = slotEntries.filter((x: any) => x.fit && (x.fit.severity === 'forced' || x.fit.severity === 'critical'));
        const minorSlots = slotEntries.filter((x: any) => x.fit && x.fit.severity === 'minor');
        liveBox.innerHTML = (slotEntries.length > 0 && (noRestrictions || slotEntries.length === 11))
          ? (forcedSlots.length
              ? forcedSlots.map((x: any) => `<div class="small" style="color:#b45309">⚠️ <b>${__cliCtx.e(poolById[x.pid]?.name || x.pid)}</b> (${__cliCtx.e(clientPosLabel(poolById[x.pid] || x.naturalPos))} → <b>${__cliCtx.e(x.slotPos)}</b>)</div>`).join('')
              : (minorSlots.length
                  ? `<div class="small" style="color:#0369a1">ℹ️ Роли со сменой позиции (${minorSlots.length}): ${minorSlots.map((x: any) => `${__cliCtx.e(poolById[x.pid]?.name || '')} → ${__cliCtx.e(x.slotPos)}`).join(', ')} (по профилю)</div>`
                  : `<div class="small" style="color:#15803d">✅ Все ${slotEntries.length} игроков старта выходят на родные/подходящие позиции.</div>`))
          : '<div class="small muted">Выберите 11 игроков старта, чтобы проверить расстановку на поле.</div>';
      } catch (_: any) {}
    }, 250);
  };

  const renderTacticsPane = () => {
    const stSide = sideState[activeSide];
    const sideLabel = activeSide === 'home' ? hLbl : aLbl;
    const { sPids, bPids } = getSidePids(activeSide);
    box.querySelectorAll('#intra_side_tabs [data-iside]').forEach((btn: any) => {
      btn.classList.toggle('on', btn.dataset.iside === activeSide);
    });
    const syncIntraCounts = () => {
      const tcCnt = box.querySelector('#intra_tc_cnt');
      const spCnt = box.querySelector('#intra_sp_cnt');
      const trCnt = box.querySelector('#intra_tr_cnt');
      if (tcCnt) tcCnt.textContent = `${String(stSide.tactics || '').length.toLocaleString('ru-RU')} / 10 000`;
      if (spCnt) spCnt.textContent = `${String(stSide.speech || '').length.toLocaleString('ru-RU')} / 10 000`;
      if (trCnt) trCnt.textContent = `${String(stSide.training || '').length.toLocaleString('ru-RU')} / 7 000`;
    };
    const fmInp = box.querySelector('#intra_fm');
    if (fmInp) fmInp.value = stSide.formation;
    box.querySelectorAll('.intra-fm-chip[data-intra-fm-preset]').forEach((btn: any) => {
      btn.classList.toggle('on', btn.dataset.intraFmPreset === String(stSide.formation || '').trim());
    });
    const tcInp = box.querySelector('#intra_tc');
    if (tcInp) tcInp.value = stSide.tactics;
    const spInp = box.querySelector('#intra_sp');
    if (spInp) spInp.value = stSide.speech;
    const trInp = box.querySelector('#intra_tr');
    if (trInp) trInp.value = stSide.training;
    syncIntraCounts();

    // Slots editor (visual pitch)
    const slotsWrap = box.querySelector('#intra_slots_editor');
    if (slotsWrap) {
      const fm = isCompleteFormation(stSide.formation) ? stSide.formation : (stSide.lastValidFm || '4-3-3');
      renderInteractivePitchSlotsEditor({
        wrap: slotsWrap,
        fm,
        sPids,
        currentSlots: stSide.slots,
        poolById,
        roles: stSide.roles,
        isAdmin,
        fFatMap: {},
        fAvailMap: {},
        sideTheme: activeSide,
        slotPosCls: 'intra-slot-pos',
        slotPickCls: 'intra-slot-pick',
        autoBtnId: 'intra_auto_slots',
        resetBtnId: 'intra_reset_slots',
        titleText: `📍 Визуальная схема ${__cliCtx.e(fm)} — ${__cliCtx.e(sideLabel)}`,
        emptyMsg: noRestrictions
          ? `Выберите хотя бы 1 игрока старта у «${__cliCtx.e(sideLabel)}» (${sPids.length}), чтобы расставить их на поле.`
          : `Выберите ровно 11 игроков в старт (${sPids.length}/11), чтобы настроить схему.`,
        isLocked: isIntraLocked(),
        allowAnyCount: noRestrictions,
        onSyncSlots: (valid: any) => { stSide.slots = valid; },
        onUpdateSlots: (next: any) => {
          stSide.slots = next;
          renderTacticsPane();
        },
        onResetSlots: () => {
          stSide.slots = [];
          renderTacticsPane();
        },
        onAutoSlots: (defaultSlotsList: any) => {
          stSide.slots = clientMatchStartersToSlots(defaultSlotsList, sPids, poolById).map((x: any) => ({ slot: x.slotPos, pid: x.pid }));
          renderTacticsPane();
        }
      });
    }

    // Subs editor
    renderGroupedSubsEditor({
      wrap: box.querySelector('#intra_subs_editor'),
      titlePrefix: `🔄 Плановые замены — ${__cliCtx.e(sideLabel)}`,
      emptyNeedsPlayersMsg: noRestrictions
        ? `Нужен хотя бы 1 игрок старта и минимум 1 запасной у «${__cliCtx.e(sideLabel)}».`
        : `Нужно 11 игроков старта и минимум 1 запасной у «${__cliCtx.e(sideLabel)}».`,
      sPids,
      bPids,
      poolById,
      subRules,
      maxMatchMin,
      plannedSubs: stSide.plannedSubs,
      draftWindow: stSide.draftWindow,
      isLocked: isIntraLocked(),
      isRpl: false,
      minStarters: noRestrictions ? 1 : 11,
      onSyncValid: (valid: any) => { stSide.plannedSubs = valid; },
      onChange: (nextList: any) => {
        stSide.plannedSubs = nextList;
        renderTacticsPane();
      }
    });

    // Roles editor
    const rolesWrap = box.querySelector('#intra_roles_editor');
    if (rolesWrap) {
      const sSet = new Set(sPids);
      const sidePlayers = sPids
        .map((pid: any) => poolById[pid])
        .filter(Boolean)
        .sort((a: any, b: any) => (order[a.pos] ?? 6) - (order[b.pos] ?? 6) || String(a.name || '').localeCompare(String(b.name || ''), 'ru'));
      const fieldsHtml = ROLE_DEFS.map((rd: any) => {
        const rawVal = stSide.roles[rd.key] || '';
        const curVal = rawVal && sSet.has(rawVal) ? rawVal : '';
        if (rawVal && !sSet.has(rawVal)) delete stSide.roles[rd.key];
        const opts = sidePlayers.map((p: any) => `<option value="${__cliCtx.e(p.id)}" ${curVal === p.id ? 'selected' : ''}>${__cliCtx.e(clientPosLabel(p))} · ${__cliCtx.e(p.name)}</option>`).join('');
        return `<div><label style="display:block;font-size:12px;font-weight:600;margin-bottom:3px">${rd.label}</label><select class="intra-role-pick" data-role="${rd.key}" style="width:100%" ${sidePlayers.length ? '' : 'disabled'}><option value="">${sidePlayers.length ? '— авто —' : '— сначала выберите старт —'}</option>${opts}</select></div>`;
      }).join('');
      rolesWrap.innerHTML = `<div style="font-weight:700;font-size:13px;margin-bottom:4px">⭐ Капитан и стандарты — ${__cliCtx.e(sideLabel)}</div><div class="muted small" style="margin-bottom:8px">Отображаются только игроки стартового состава (${sidePlayers.length}).</div><div class="grid g2" style="gap:8px">${fieldsHtml}</div>`;
      rolesWrap.querySelectorAll('.intra-role-pick').forEach((sel: any) => sel.addEventListener('change', () => {
        if (sel.value) stSide.roles[sel.dataset.role] = sel.value;
        else delete stSide.roles[sel.dataset.role];
        if (sel.dataset.role === 'captain') renderTacticsPane();
      }));
    }

    schedulePreview();
    applyIntraLockUi();
  };

  box.addEventListener('change', (ev: any) => {
    if (isIntraLocked()) return;
    const sel = ev.target.closest('select[data-intra-p]');
    if (sel) {
      assign[sel.dataset.intraP] = sel.value;
      renderSummary();
      renderPool();
      renderTacticsPane();
    }
  });
  box.querySelector('#intra_filter_bar')?.addEventListener('click', (ev: any) => {
    const btn: any = (ev.target as any).closest('[data-ifilter]');
    if (!btn) return;
    poolFilter = btn.dataset.ifilter;
    renderPool();
    applyIntraLockUi();
  });
  box.querySelector('#intra_side_tabs')?.addEventListener('click', (ev: any) => {
    const btn: any = (ev.target as any).closest('[data-iside]');
    if (!btn) return;
    activeSide = btn.dataset.iside;
    renderTacticsPane();
  });
  let intraFmTimer: any = null;
  const applyIntraFmValue = (rawVal: any) => {
    const val = String(rawVal || '').trim();
    sideState[activeSide].formation = rawVal;
    if (isCompleteFormation(val) && clientNormalizeFormationStr(val) !== clientNormalizeFormationStr(sideState[activeSide].lastValidFm)) {
      sideState[activeSide].lastValidFm = val;
      sideState[activeSide].slots = [];
      const curFocus: any = document.activeElement;
      const selStart = curFocus && curFocus.id === 'intra_fm' ? curFocus.selectionStart : null;
      renderTacticsPane();
      const restored = box.querySelector('#intra_fm');
      if (restored && curFocus && curFocus.id === 'intra_fm') {
        restored.focus();
        if (selStart != null) restored.setSelectionRange(selStart, selStart);
      }
    }
  };
  box.querySelector('#intra_fm')?.addEventListener('input', (ev: any) => {
    if (isIntraLocked()) return;
    sideState[activeSide].formation = ev.target.value;
    clearTimeout(intraFmTimer);
    intraFmTimer = setTimeout(() => applyIntraFmValue(ev.target.value), 360);
  });
  box.querySelector('#intra_fm')?.addEventListener('change', (ev: any) => {
    if (isIntraLocked()) return;
    clearTimeout(intraFmTimer);
    applyIntraFmValue(ev.target.value);
  });
  box.querySelectorAll('.intra-fm-chip[data-intra-fm-preset]').forEach((btn: any) => {
    btn.addEventListener('click', () => {
      if (isIntraLocked()) return;
      clearTimeout(intraFmTimer);
      const fm = btn.dataset.intraFmPreset;
      sideState[activeSide].formation = fm;
      sideState[activeSide].lastValidFm = fm;
      sideState[activeSide].slots = [];
      renderTacticsPane();
    });
  });
  box.querySelector('#intra_tc')?.addEventListener('input', (ev: any) => {
    if (isIntraLocked()) return;
    const val = String(ev.target.value || '').slice(0, 10000);
    if (ev.target.value !== val) ev.target.value = val;
    sideState[activeSide].tactics = val;
    const cnt = box.querySelector('#intra_tc_cnt');
    if (cnt) cnt.textContent = `${val.length.toLocaleString('ru-RU')} / 10 000`;
  });
  box.querySelector('#intra_sp')?.addEventListener('input', (ev: any) => {
    if (isIntraLocked()) return;
    const val = String(ev.target.value || '').slice(0, 10000);
    if (ev.target.value !== val) ev.target.value = val;
    sideState[activeSide].speech = val;
    const cnt = box.querySelector('#intra_sp_cnt');
    if (cnt) cnt.textContent = `${val.length.toLocaleString('ru-RU')} / 10 000`;
  });
  box.querySelector('#intra_tr')?.addEventListener('input', (ev: any) => {
    if (isIntraLocked()) return;
    const val = String(ev.target.value || '').slice(0, 7000);
    if (ev.target.value !== val) ev.target.value = val;
    sideState[activeSide].training = val;
    const cnt = box.querySelector('#intra_tr_cnt');
    if (cnt) cnt.textContent = `${val.length.toLocaleString('ru-RU')} / 7 000`;
  });
  box.querySelector('#intra_apply_preset')?.addEventListener('click', () => {
    if (isIntraLocked()) {
      applyIntraLockUi();
      return __cliCtx.toast('До начала матча осталось менее 10 минут — вносить правки в составы и тактику уже нельзя', 1);
    }
    const sel = box.querySelector('#intra_preset_sel');
    const idx = sel && sel.value !== '' ? Number(sel.value) : -1;
    const pr = presets[idx];
    if (!pr) return __cliCtx.toast('Выберите тактику из списка', 1);
    const stSide = sideState[activeSide];
    stSide.tactics = String(pr.tactics || '').slice(0, 10000);
    stSide.speech = String(pr.speech || '').slice(0, 10000);
    stSide.training = String(pr.training || '').slice(0, 7000);
    if (pr.formation && isCompleteFormation(pr.formation)) {
      const nextFm = String(pr.formation).trim();
      if (nextFm !== stSide.lastValidFm) {
        stSide.formation = nextFm;
        stSide.lastValidFm = nextFm;
        stSide.slots = [];
      }
    }
    renderTacticsPane();
    __cliCtx.toast('Тактика подставлена для выбранной команды — сохраните составы');
  });
  box.querySelector('#intra_clear_tc')?.addEventListener('click', () => {
    if (isIntraLocked()) return applyIntraLockUi();
    sideState[activeSide].tactics = '';
    if (box.querySelector('#intra_tc')) box.querySelector('#intra_tc').value = '';
    const cnt = box.querySelector('#intra_tc_cnt');
    if (cnt) cnt.textContent = '0 / 10 000';
  });
  box.querySelector('#intra_clear_sp')?.addEventListener('click', () => {
    if (isIntraLocked()) return applyIntraLockUi();
    sideState[activeSide].speech = '';
    if (box.querySelector('#intra_sp')) box.querySelector('#intra_sp').value = '';
    const cnt = box.querySelector('#intra_sp_cnt');
    if (cnt) cnt.textContent = '0 / 10 000';
  });
  box.querySelector('#intra_clear_tr')?.addEventListener('click', () => {
    if (isIntraLocked()) return applyIntraLockUi();
    sideState[activeSide].training = '';
    if (box.querySelector('#intra_tr')) box.querySelector('#intra_tr').value = '';
    const cnt = box.querySelector('#intra_tr_cnt');
    if (cnt) cnt.textContent = '0 / 7 000';
  });
  box.querySelector('#intra_auto_btn')?.addEventListener('click', () => {
    if (isIntraLocked()) return applyIntraLockUi();
    seedAssignments(f.autoHome, f.autoAway);
    sideState.home.slots = [];
    sideState.away.slots = [];
    renderSummary(); renderPool(); renderTacticsPane();
  });
  box.querySelector('#intra_swap_btn')?.addEventListener('click', () => {
    if (isIntraLocked()) return applyIntraLockUi();
    for (const pid of Object.keys(assign)) {
      if (assign[pid] === 'home_start') assign[pid] = 'away_start';
      else if (assign[pid] === 'home_bench') assign[pid] = 'away_bench';
      else if (assign[pid] === 'away_start') assign[pid] = 'home_start';
      else if (assign[pid] === 'away_bench') assign[pid] = 'home_bench';
    }
    const tmp = sideState.home;
    sideState.home = sideState.away;
    sideState.away = tmp;
    renderSummary(); renderPool(); renderTacticsPane();
  });
  box.querySelector('#intra_reset_btn')?.addEventListener('click', () => {
    if (isIntraLocked()) return applyIntraLockUi();
    allPool.forEach((p: any) => { assign[p.id] = 'none'; });
    sideState.home.slots = []; sideState.away.slots = [];
    sideState.home.plannedSubs = []; sideState.away.plannedSubs = [];
    renderSummary(); renderPool(); renderTacticsPane();
  });
  box.querySelector('#intra_save_btn')?.addEventListener('click', async () => {
    if (isIntraLocked()) {
      applyIntraLockUi();
      return __cliCtx.toast(getIntraLockToast(), 1);
    }
    const buildPayload = (sKey: any) => {
      const { sPids, bPids } = getSidePids(sKey);
      const sSet = new Set(sPids);
      const stSide = sideState[sKey];
      const fm = clientNormalizeFormationStr(stSide.formation || stSide.lastValidFm || '4-3-3');
      const slotsPayload = clientAssignSlots(fm, sPids, stSide.slots, poolById).map((x: any) => ({ slot: x.slotPos, pid: x.pid }));
      const cleanRoles: any = {};
      for (const [rk, rPid] of Object.entries(stSide.roles || {})) {
        if (rPid && sSet.has(rPid)) cleanRoles[rk] = rPid;
      }
      const cleanSubs = normalizeClientPlannedSubs(stSide.plannedSubs, sPids, bPids, subRules.maxSubs, maxMatchMin, noRestrictions ? 1 : 11);
      return {
        formation: fm,
        starters: slotsPayload.length === sPids.length && slotsPayload.length > 0 ? slotsPayload.map((x: any) => x.pid) : sPids,
        bench: bPids.slice(0, noRestrictions ? Math.max(subRules.maxBench, 25) : subRules.maxBench),
        slots: slotsPayload.length === sPids.length && slotsPayload.length > 0 ? slotsPayload : undefined,
        roles: cleanRoles,
        plannedSubs: cleanSubs,
        tactics: String(stSide.tactics || '').slice(0, 10000),
        speech: String(stSide.speech || '').slice(0, 10000),
        training: String(stSide.training || '').slice(0, 7000)
      };
    };
    const homeExpected = f.homeLineup ? (Number(f.homeLineup.updatedAt ?? f.homeLineup.at ?? 0) || 0) : 0;
    const awayExpected = f.awayLineup ? (Number(f.awayLineup.updatedAt ?? f.awayLineup.at ?? 0) || 0) : 0;
    const r = await __cliCtx.act(() => __cliCtx.api('/club/lineup', withT({
      fid: f.id,
      both: true,
      home: { ...buildPayload('home'), expectedUpdatedAt: homeExpected },
      away: { ...buildPayload('away'), expectedUpdatedAt: awayExpected }
    })), 'Оба состава спарринга сохранены');
    if (r) __cliCtx.pgClub(app);
  });

  renderSummary();
  renderPool();
  renderTacticsPane();
  applyIntraLockUi();
  const initialIntraLock = __cliCtx.getClientLineupLockInfo(f);
  if (!initialIntraLock.locked && Number.isFinite(initialIntraLock.remainingToLockMs) && initialIntraLock.remainingToLockMs <= 24 * 60 * 60 * 1000) {
    setTimeout(() => {
      if (box.isConnected) applyIntraLockUi();
    }, initialIntraLock.remainingToLockMs + 250);
  }
}
let AT = 'matches', AF = { comp: 'rpl', round: '' }, ADM_TRQ_TAB = 'pending', ADM_FO_TAB = 'pending', ADM_RPL_TR_TAB = 'pending', ADMIN_RENDER_SEQ = 0, AC_FILT = 'all', AP_TEAM_FILT = '', AP_QUERY = '';
let PART_COMP = 'all', PART_STATUS = 'all', PART_Q = '', PART_SORT = 'league', PART_ONLY_CODES = false;
const PART_EXPANDED = new Set();
let UR_FILT = 'all', UR_SORT = 'score_desc', UR_Q = '';
let BOT_MSG_MODE = 'all', BOT_MSG_Q = '', BOT_MSG_PARSE = 'HTML', BOT_MSG_TEXT = '', BOT_MSG_CUSTOM_ID = '';
let BOT_MSG_LINK_TEAM = '', BOT_MSG_LAST_RES: any = null;
const BOT_MSG_SEL = new Set();
}
