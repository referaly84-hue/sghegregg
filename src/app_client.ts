// Core client runtime, router, shared helpers & module wiring.
// Migrated from src/app_client.js to TypeScript with page/UI modules split out.

import {
  OFFICIAL_LOGOS,
  COMPETITION_LOGOS,
  isManagedBundledLogo,
  normClubLogoKey,
  lookupExactOfficialLogo,
  resolveOfficialLogo,
} from './logos.ts';
import { registerClientModals } from './client_modals.ts';
import { registerClientCupFixtures } from './client_cup_fixtures.ts';
import { registerClientMatch } from './client_match.ts';
import { registerClientLeaders } from './client_leaders.ts';
import { registerClientTeamStats } from './client_team_stats.ts';
import { registerClientClub } from './client_club.ts';
import { registerClientLineup } from './client_lineup.ts';
import { registerClientAdmin } from './client_admin.ts';
import { registerClientNationalDraw } from './client_national_draw.ts';

const __cliCtx: any = {};
  Object.defineProperties(__cliCtx, {
    loadState: { enumerable: true, configurable: true, get: () => loadState },
    $: { enumerable: true, configurable: true, get: () => $ },
    CLUB_RENDER_SEQ: { enumerable: true, configurable: true, get: () => CLUB_RENDER_SEQ, set: (v: any) => { CLUB_RENDER_SEQ = v; } },
    CUP_TAB: { enumerable: true, configurable: true, get: () => CUP_TAB, set: (v: any) => { CUP_TAB = v; } },
    EVI: { enumerable: true, configurable: true, get: () => EVI },
    NT_ADD_QUERY: { enumerable: true, configurable: true, get: () => NT_ADD_QUERY, set: (v: any) => { NT_ADD_QUERY = v; } },
    NT_POS_CONFIG_DRAFT: { enumerable: true, configurable: true, get: () => NT_POS_CONFIG_DRAFT },
    NT_POS_QUOTA_STAGE: { enumerable: true, configurable: true, get: () => NT_POS_QUOTA_STAGE, set: (v: any) => { NT_POS_QUOTA_STAGE = v; } },
    NT_PUB_TARGET: { enumerable: true, configurable: true, get: () => NT_PUB_TARGET, set: (v: any) => { NT_PUB_TARGET = v; } },
    NT_QUOTA_GROUPS: { enumerable: true, configurable: true, get: () => NT_QUOTA_GROUPS },
    NT_RENDER_SEQ: { enumerable: true, configurable: true, get: () => NT_RENDER_SEQ, set: (v: any) => { NT_RENDER_SEQ = v; } },
    NT_SORT: { enumerable: true, configurable: true, get: () => NT_SORT, set: (v: any) => { NT_SORT = v; } },
    NT_SORT_DIR: { enumerable: true, configurable: true, get: () => NT_SORT_DIR, set: (v: any) => { NT_SORT_DIR = v; } },
    NT_TAB: { enumerable: true, configurable: true, get: () => NT_TAB, set: (v: any) => { NT_TAB = v; } },
    NT_TEAM: { enumerable: true, configurable: true, get: () => NT_TEAM, set: (v: any) => { NT_TEAM = v; } },
    NT_VIEW_STAGE: { enumerable: true, configurable: true, get: () => NT_VIEW_STAGE, set: (v: any) => { NT_VIEW_STAGE = v; } },
    PREV_HASH: { enumerable: true, configurable: true, get: () => PREV_HASH, set: (v: any) => { PREV_HASH = v; } },
    ROUTE_SEQ: { enumerable: true, configurable: true, get: () => ROUTE_SEQ, set: (v: any) => { ROUTE_SEQ = v; } },
    RU_COLLATOR: { enumerable: true, configurable: true, get: () => RU_COLLATOR },
    S: { enumerable: true, configurable: true, get: () => S },
    TEAM_STATS_STATE: { enumerable: true, configurable: true, get: () => TEAM_STATS_STATE },
    TIME_MODE: { enumerable: true, configurable: true, get: () => TIME_MODE, set: (v: any) => { TIME_MODE = v; } },
    TIME_ZONE_MODE: { enumerable: true, configurable: true, get: () => TIME_ZONE_MODE, set: (v: any) => { TIME_ZONE_MODE = v; } },
    act: { enumerable: true, configurable: true, get: () => act },
    age: { enumerable: true, configurable: true, get: () => age },
    api: { enumerable: true, configurable: true, get: () => api },
    applyLastTransferAdCooldown: { enumerable: true, configurable: true, get: () => applyLastTransferAdCooldown },
    bindFeeWidget: { enumerable: true, configurable: true, get: () => bindFeeWidget },
    compLogo: { enumerable: true, configurable: true, get: () => compLogo },
    compName: { enumerable: true, configurable: true, get: () => compName },
    drawChrome: { enumerable: true, configurable: true, get: () => drawChrome },
    e: { enumerable: true, configurable: true, get: () => e },
    ensureAdvStats: { enumerable: true, configurable: true, get: () => ensureAdvStats },
    ensureAnalytics: { enumerable: true, configurable: true, get: () => ensureAnalytics },
    ensureBank: { enumerable: true, configurable: true, get: () => ensureBank },
    ensureBoardGoals: { enumerable: true, configurable: true, get: () => ensureBoardGoals },
    ensureBonuses: { enumerable: true, configurable: true, get: () => ensureBonuses },
    ensureCamps: { enumerable: true, configurable: true, get: () => ensureCamps },
    ensureChannels: { enumerable: true, configurable: true, get: () => ensureChannels },
    ensureExt: { enumerable: true, configurable: true, get: () => ensureExt },
    ensureFanAwards: { enumerable: true, configurable: true, get: () => ensureFanAwards },
    ensureFines: { enumerable: true, configurable: true, get: () => ensureFines },
    ensureLogistics: { enumerable: true, configurable: true, get: () => ensureLogistics },
    ensureMatchTv: { enumerable: true, configurable: true, get: () => ensureMatchTv },
    ensureMorale: { enumerable: true, configurable: true, get: () => ensureMorale },
    ensureStability: { enumerable: true, configurable: true, get: () => ensureStability },
    ensureStadiumAct: { enumerable: true, configurable: true, get: () => ensureStadiumAct },
    ensureStadiums: { enumerable: true, configurable: true, get: () => ensureStadiums },
    ensureTransferAdProof: { enumerable: true, configurable: true, get: () => ensureTransferAdProof },
    feeQuickChipsHtml: { enumerable: true, configurable: true, get: () => feeQuickChipsHtml },
    formatClientLoanStatsHtml: { enumerable: true, configurable: true, get: () => formatClientLoanStatsHtml },
    formatFeeMillions: { enumerable: true, configurable: true, get: () => formatFeeMillions },
    formatLineupLockRemaining: { enumerable: true, configurable: true, get: () => formatLineupLockRemaining },
    formatMatchTime: { enumerable: true, configurable: true, get: () => formatMatchTime },
    formatWatchlistSeasonStats: { enumerable: true, configurable: true, get: () => formatWatchlistSeasonStats },
    fxRow: { enumerable: true, configurable: true, get: () => fxRow },
    getClientLineupLockInfo: { enumerable: true, configurable: true, get: () => getClientLineupLockInfo },
    getClientLogisticsLockInfo: { enumerable: true, configurable: true, get: () => getClientLogisticsLockInfo },
    getStateApiUrl: { enumerable: true, configurable: true, get: () => getStateApiUrl },
    getTransferCooldownLeftMs: { enumerable: true, configurable: true, get: () => getTransferCooldownLeftMs },
    getUserTzAbbr: { enumerable: true, configurable: true, get: () => getUserTzAbbr },
    isBday: { enumerable: true, configurable: true, get: () => isBday },
    mapNationalMatchToFixture: { enumerable: true, configurable: true, get: () => mapNationalMatchToFixture },
    markClubNotifSeen: { enumerable: true, configurable: true, get: () => markClubNotifSeen },
    modal: { enumerable: true, configurable: true, get: () => modal },
    parseFeeToMillions: { enumerable: true, configurable: true, get: () => parseFeeToMillions },
    posGroupOf: { enumerable: true, configurable: true, get: () => posGroupOf },
    refreshCornerLocksState: { enumerable: true, configurable: true, get: () => refreshCornerLocksState },
    renderAiAdviceBlock: { enumerable: true, configurable: true, get: () => renderAiAdviceBlock },
    renderCompTabs: { enumerable: true, configurable: true, get: () => renderCompTabs },
    renderCompetitionAiBlock: { enumerable: true, configurable: true, get: () => renderCompetitionAiBlock },
    renderEuropeanAiVerdict: { enumerable: true, configurable: true, get: () => renderEuropeanAiVerdict },
    renderEuropeanTransferPanelHtml: { enumerable: true, configurable: true, get: () => renderEuropeanTransferPanelHtml },
    resolveLegionBadge: { enumerable: true, configurable: true, get: () => resolveLegionBadge },
    route: { enumerable: true, configurable: true, get: () => route },
    setTransferCooldown: { enumerable: true, configurable: true, get: () => setTransferCooldown },
    setupEuropeanTransferHandlers: { enumerable: true, configurable: true, get: () => setupEuropeanTransferHandlers },
    sortFixturesByActiveTime: { enumerable: true, configurable: true, get: () => sortFixturesByActiveTime },
    syncTransferCooldownUi: { enumerable: true, configurable: true, get: () => syncTransferCooldownUi },
    tableHtml: { enumerable: true, configurable: true, get: () => tableHtml },
    teamLogo: { enumerable: true, configurable: true, get: () => teamLogo },
    toast: { enumerable: true, configurable: true, get: () => toast }
  });


const S: any = { tok: localStorage.getItem('tok') || '', code: localStorage.getItem('rpl_auth_code') || '', me: null, st: null, es: null, matchCleanup: null, matchToken: 0 };
const $: any = (s: any, r: any = document) => r.querySelector(s);
window.S = S;
window.$ = $;
const e = (s: any) => String(s == null ? '' : s).replace(/[&<>"']/g, (c: any) => (({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' } as Record<string, string>)[c] || c));
function resolveLegionBadge(p: any) {
  const nation = (p && p.nation ? String(p.nation).trim() : '') || 'Россия';
  if (p && p.legionStatus && typeof p.legionStatus === 'object' && p.legionStatus.label) {
    return p.legionStatus;
  }
  const st = typeof p?.legionStatus === 'string' ? p.legionStatus.toLowerCase() : '';
  if (st === 'legionnaire' || st === 'legion' || (!st && p?.isLegionnaire)) {
    return {
      label: `${nation} · Легионер`,
      tagClass: 'legion',
      details: 'Считается легионером по лимиту заявок'
    };
  }
  if (st === 'eaue' || st === 'eaeu') {
    return {
      label: `${nation} · ЕАЭС`,
      tagClass: 'eaeu',
      details: 'Гражданин страны ЕАЭС — не считается легионером'
    };
  }
  return {
    label: nation,
    tagClass: 'rus',
    details: 'Не считается легионером'
  };
}
let TIME_MODE = localStorage.getItem('rpl_time_mode') || 'game'; 
let TIME_ZONE_MODE = localStorage.getItem('rpl_tz_mode') || 'local'; 
function getUserTzAbbr() {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Moscow';
    const city = (tz.split('/').pop() || tz).replace(/_/g, ' ');
    const offsetMin = -new Date().getTimezoneOffset();
    const sign = offsetMin >= 0 ? '+' : '-';
    const h = Math.floor(Math.abs(offsetMin) / 60);
    return `UTC${sign}${h} (${city})`;
  } catch {
    return 'Местное';
  }
}
function formatMatchTime(f: any) {
  if (TIME_MODE === 'game') {
    const d = f.gameDate || f.date || '';
    const t = f.gameTime || f.time || '';
    return {
      dateStr: __cliCtx.fmtD(d),
      timeStr: t,
      fullLabel: `${__cliCtx.fmtD(d)}${t ? ' · ' + t : ''}`,
      mode: 'game'
    };
  }

  // Real time mode (generated in MSK, UTC+3)
  const rd = f.realDate || f.date || '';
  const rt = f.realTime || f.time || '12:00';

  if (TIME_ZONE_MODE === 'msk') {
    return {
      dateStr: __cliCtx.fmtD(rd),
      timeStr: `${rt} МСК`,
      fullLabel: `${__cliCtx.fmtD(rd)} · ${rt} МСК`,
      mode: 'real'
    };
  }

  // Local device timezone conversion:
  try {
    const mskIso = `${rd}T${rt}:00+03:00`;
    const dt = new Date(mskIso);
    if (isNaN(dt.getTime())) throw new Error();

    const userHours = String(dt.getHours()).padStart(2, '0');
    const userMins = String(dt.getMinutes()).padStart(2, '0');
    const userDateStr = dt.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' });
    const userOffset = -dt.getTimezoneOffset();

    if (userOffset === 180) {
      // User device is already in MSK (UTC+3)
      return {
        dateStr: __cliCtx.fmtD(rd),
        timeStr: `${rt} МСК`,
        fullLabel: `${__cliCtx.fmtD(rd)} · ${rt} МСК`,
        mode: 'real'
      };
    } else {
      return {
        dateStr: userDateStr,
        timeStr: `${userHours}:${userMins}`,
        fullLabel: `${userDateStr} · ${userHours}:${userMins} (${rt} МСК)`,
        mode: 'real'
      };
    }
  } catch {
    return {
      dateStr: __cliCtx.fmtD(rd),
      timeStr: `${rt} МСК`,
      fullLabel: `${__cliCtx.fmtD(rd)} · ${rt} МСК`,
      mode: 'real'
    };
  }
}
function getFixtureSortTs(f: any) {
  if (TIME_MODE === 'real') {
    if (Number.isFinite(f?.realStartAt)) return f.realStartAt;
    const rd = String(f?.realDate || f?.date || '').trim();
    const rt = String(f?.realTime || f?.time || '12:00').trim();
    const m = rt.match(/^(\d{1,2}):(\d{2})/);
    const hhmm = m ? `${m[1].padStart(2, '0')}:${m[2]}` : '12:00';
    const ts = Date.parse(`${rd}T${hhmm}:00+03:00`);
    return Number.isFinite(ts) ? ts : 0;
  }
  const gd = String(f?.gameDate || f?.date || '').trim();
  const gt = String(f?.gameTime || f?.time || '12:00').trim();
  const m = gt.match(/^(\d{1,2}):(\d{2})/);
  const hhmm = m ? `${m[1].padStart(2, '0')}:${m[2]}` : '12:00';
  const ts = Date.parse(`${gd}T${hhmm}:00+03:00`);
  return Number.isFinite(ts) ? ts : 0;
}
const LINEUP_LOCK_BEFORE_MS = 10 * 60 * 1000;
function getClientLineupLockInfo(f: any, nowMs: any = Date.now()) {
  if (!f || (f.status && f.status !== 'scheduled')) {
    return {
      locked: true,
      reason: 'status',
      lockAt: f?.lineupLockAt || null,
      kickoffAt: f?.realStartAt || null,
      remainingToLockMs: 0,
      remainingToKickoffMs: 0
    };
  }
  if (f.noRestrictions || f.lineupLockExempt) {
    return {
      locked: false,
      reason: null,
      lockAt: null,
      kickoffAt: Number.isFinite(f?.realStartAt) ? Number(f.realStartAt) : null,
      remainingToLockMs: Infinity,
      remainingToKickoffMs: Infinity
    };
  }
  const hasExplicitRealDate = f?.hasRealSchedule !== false && /^\d{4}-\d{2}-\d{2}$/.test(String(f.realDate || '').trim());
  let kickoffAt = Number.isFinite(f?.realStartAt) ? Number(f.realStartAt) : null;
  if (kickoffAt === null && hasExplicitRealDate) {
    const rd = String(f?.realDate || '').trim();
    const rt = String(f?.realTime || f?.time || '12:00').trim();
    const m = rt.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?/);
    const hhmmss = m ? `${m[1].padStart(2, '0')}:${m[2]}:${m[3] || '00'}` : '12:00:00';
    const parsed = Date.parse(`${rd}T${hhmmss}+03:00`);
    if (Number.isFinite(parsed)) kickoffAt = parsed;
  }
  const lockAt = Number.isFinite(f?.lineupLockAt)
    ? Number(f.lineupLockAt)
    : (kickoffAt !== null ? kickoffAt - LINEUP_LOCK_BEFORE_MS : null);
  const hasSubmitted = f?.intraSquad ? !!(f.homeLineup && f.awayLineup) : !!f?.lineup;
  if (f?.lineupLockReason === 'postponed_submitted' || (f?.postponed && hasSubmitted)) {
    return {
      locked: true,
      reason: 'postponed_submitted',
      lockAt,
      kickoffAt,
      remainingToLockMs: 0,
      remainingToKickoffMs: kickoffAt !== null ? Math.max(0, kickoffAt - nowMs) : 0
    };
  }
  const serverTimeLocked = !!(f?.lineupLocked && f?.lineupLockReason !== 'postponed_submitted');
  if (!hasExplicitRealDate && !Number.isFinite(f?.realStartAt) && !Number.isFinite(f?.lineupLockAt)) {
    return {
      locked: serverTimeLocked,
      reason: serverTimeLocked ? 'time' : null,
      lockAt: null,
      kickoffAt: null,
      remainingToLockMs: Infinity,
      remainingToKickoffMs: Infinity
    };
  }
  if (lockAt === null) {
    return {
      locked: serverTimeLocked,
      reason: serverTimeLocked ? 'time' : null,
      lockAt: null,
      kickoffAt,
      remainingToLockMs: Infinity,
      remainingToKickoffMs: Infinity
    };
  }
  const locked = serverTimeLocked || nowMs >= lockAt;
  return {
    locked,
    reason: locked ? 'time' : null,
    lockAt,
    kickoffAt,
    remainingToLockMs: Math.max(0, lockAt - nowMs),
    remainingToKickoffMs: kickoffAt !== null ? Math.max(0, kickoffAt - nowMs) : 0
  };
}
function formatLineupLockRemaining(ms: any) {
  if (!Number.isFinite(ms) || ms <= 0) return '0 сек';
  const totalSec = Math.ceil(ms / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  if (mins >= 60) {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return m ? `${h} ч ${m} мин` : `${h} ч`;
  }
  if (mins >= 1) return `${mins} мин ${String(secs).padStart(2, '0')} сек`;
  return `${secs} сек`;
}
const AWAY_LOGISTICS_LOCK_BEFORE_MS = 60 * 60 * 1000;
function getClientLogisticsLockInfo(f: any, nowMs: any = Date.now()) {
  if (!f || (f.status && f.status !== 'scheduled')) {
    return {
      locked: true,
      reason: 'status',
      lockAt: f?.logisticsLockAt || null,
      kickoffAt: f?.realStartAt || null,
      remainingToLockMs: 0
    };
  }
  if (f.noRestrictions || f.logisticsLockExempt) {
    return {
      locked: false,
      reason: null,
      lockAt: null,
      kickoffAt: Number.isFinite(f?.realStartAt) ? Number(f.realStartAt) : null,
      remainingToLockMs: Infinity
    };
  }
  const hasExplicitRealDate = f?.hasRealSchedule !== false && /^\d{4}-\d{2}-\d{2}$/.test(String(f.realDate || '').trim());
  if (!hasExplicitRealDate && !Number.isFinite(f?.realStartAt) && !Number.isFinite(f?.logisticsLockAt)) {
    return {
      locked: !!f?.logisticsLocked,
      reason: f?.logisticsLocked ? 'time' : null,
      lockAt: null,
      kickoffAt: null,
      remainingToLockMs: Infinity
    };
  }
  let kickoffAt = Number.isFinite(f?.realStartAt) ? Number(f.realStartAt) : null;
  if (kickoffAt === null && hasExplicitRealDate) {
    const rd = String(f?.realDate || '').trim();
    const rt = String(f?.realTime || f?.time || '12:00').trim();
    const m = rt.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?/);
    const hhmmss = m ? `${m[1].padStart(2, '0')}:${m[2]}:${m[3] || '00'}` : '12:00:00';
    const parsed = Date.parse(`${rd}T${hhmmss}+03:00`);
    if (Number.isFinite(parsed)) kickoffAt = parsed;
  }
  const lockAt = Number.isFinite(f?.logisticsLockAt)
    ? Number(f.logisticsLockAt)
    : (kickoffAt !== null ? kickoffAt - AWAY_LOGISTICS_LOCK_BEFORE_MS : null);
  if (lockAt === null) {
    return {
      locked: !!f?.logisticsLocked,
      reason: f?.logisticsLocked ? 'time' : null,
      lockAt: null,
      kickoffAt,
      remainingToLockMs: Infinity
    };
  }
  const locked = !!f?.logisticsLocked || nowMs >= lockAt;
  return {
    locked,
    reason: locked ? 'time' : null,
    lockAt,
    kickoffAt,
    remainingToLockMs: Math.max(0, lockAt - nowMs)
  };
}
function sortFixturesByActiveTime(arr: any) {
  return [...(arr || [])].sort((a: any, b: any) => {
    const ta = getFixtureSortTs(a);
    const tb = getFixtureSortTs(b);
    if (ta !== tb) return ta - tb;
    const ka = TIME_MODE === 'real'
      ? `${a?.realDate || a?.date || ''} ${a?.realTime || a?.time || ''}`
      : `${a?.gameDate || a?.date || ''} ${a?.gameTime || a?.time || ''}`;
    const kb = TIME_MODE === 'real'
      ? `${b?.realDate || b?.date || ''} ${b?.realTime || b?.time || ''}`
      : `${b?.gameDate || b?.date || ''} ${b?.gameTime || b?.time || ''}`;
    return ka.localeCompare(kb);
  });
}
const OFFICIAL_CLIENT_LOGOS = OFFICIAL_LOGOS;
function isManagedClientBundledLogo(url: any) {
  return isManagedBundledLogo(url);
}
function normClientLogoKey(s: any) {
  return normClubLogoKey(s);
}
function lookupExactOfficialClientLogo(rawKey: any) {
  return lookupExactOfficialLogo(rawKey);
}
function resolveOfficialClientLogo(name: any, comp: any) {
  return resolveOfficialLogo(name, comp);
}
function teamLogo(idOrName: any) {
  if (!idOrName) return '';
  const teams = S.st?.teams || [];
  const t = teams.find((x: any) => x.id === idOrName || x.name === idOrName);
  const official = resolveOfficialClientLogo(t?.name || idOrName, t?.comp);
  if (official) return official;
  if (t?.logo) {
    const normTLogo = t.logo.startsWith('/public/assets/') ? t.logo.slice('/public'.length) : t.logo;
    if (!isManagedClientBundledLogo(normTLogo)) return normTLogo;
  }
  return '';
}
const COMPETITION_CLIENT_LOGOS = COMPETITION_LOGOS;
function compLogo(id: any) {
  if (!id) return '';
  const c = (S.st?.comps || []).find((x: any) => x.id === id);
  if (c?.logo) return c.logo;
  const key = String(id).toLowerCase().trim();
  if (COMPETITION_CLIENT_LOGOS[key]) return COMPETITION_CLIENT_LOGOS[key];
  if (key.includes('supercup') || key.includes('суперкубок')) return COMPETITION_CLIENT_LOGOS.supercup;
  if (key.startsWith('2la')) return COMPETITION_CLIENT_LOGOS['2la'];
  if (key.startsWith('2lb')) return COMPETITION_CLIENT_LOGOS['2lb'];
  return COMPETITION_CLIENT_LOGOS.rpl;
}
const RU_COLLATOR = new Intl.Collator('ru');
let ROUTE_SEQ = 0, NT_RENDER_SEQ = 0, CLUB_RENDER_SEQ = 0;
const API_GET_CACHE = new Map();
const API_INFLIGHT = new Map();
const NT_ELIGIBLE_CACHE = new Map();
function getApiCacheTtl(p: any) {
  if (!p) return 0;
  if (p.startsWith('/admin/players?eligible=')) return 60000;
  if (p.startsWith('/fixtures')) return 10000;
  if (p.startsWith('/table/') || p.startsWith('/cup/structure') || p.startsWith('/media_cup/structure')) return 10000;
  if (p.startsWith('/leaders') || p.startsWith('/awards/')) return 12000;
  if (p.startsWith('/national')) return 8000;
  if (p.startsWith('/club')) return 6000;
  if (p.startsWith('/admin/overview')) return 12000;
  if (p.startsWith('/commentators') || p.startsWith('/admin/referees') || p.startsWith('/admin/coaches') || p.startsWith('/tournaments') || p.startsWith('/weather/cities') || p.startsWith('/stadiums') || p.startsWith('/transfers')) return 15000;
  return 0;
}
function invalidateApiCaches(p: any) {
  if (!p) return;
  if (p === '/presence/ping' || p.startsWith('/client-error') || p.startsWith('/admin/ai/test-key') || p.startsWith('/admin/ask')) return;
  API_GET_CACHE.clear();
  if (p === '/login' || p === '/logout' || (!p.startsWith('/admin/national') && !p.startsWith('/national'))) {
    NT_ELIGIBLE_CACHE.clear();
  }
}
async function api(p: any, body?: any) {
  const isLogin = p === '/login';
  const isLogout = p === '/logout';
  const isGet = body === undefined;
  const authScope = (S.me?.role || 'guest') + '|' + (S.me?.teamId || '') + '|' + (S.tok ? 't' : 'n');
  const cacheKey = authScope + '|' + p;

  if (isGet) {
    if (p.startsWith('/admin/players?eligible=')) {
      const ntHit = NT_ELIGIBLE_CACHE.get(cacheKey);
      if (ntHit && (Date.now() - ntHit.at) < 60000) return ntHit.data;
    } else {
      const ttl = getApiCacheTtl(p);
      if (ttl > 0) {
        const hit = API_GET_CACHE.get(cacheKey);
        if (hit && (Date.now() - hit.at) < ttl) return hit.data;
      }
    }
    const existing = API_INFLIGHT.get(cacheKey);
    if (existing) return existing;
  } else {
    invalidateApiCaches(p);
  }

  const headers = {
    'content-type': 'application/json',
    ...(window.__RPL_EXT__?.getClientHeaders ? window.__RPL_EXT__.getClientHeaders() : {})
  };
  if (!headers['X-Client-Id']) {
    try {
      const tgU = window.Telegram?.WebApp?.initDataUnsafe?.user;
      const tgCached = window.__TG_USER__;
      const tid = tgU?.id || tgCached?.tgId;
      let cid = tid ? ('tg_' + tid) : (localStorage.getItem('rpl_client_uid') || '');
      if (!cid) { cid = 'u_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36); localStorage.setItem('rpl_client_uid', cid); }
      headers['X-Client-Id'] = cid;
      if (tid) headers['X-Tg-Id'] = String(tid);
      const tName = tgU ? ([tgU.first_name, tgU.last_name].filter(Boolean).join(' ').trim() || (tgU.username ? '@' + tgU.username : '')) : (tgCached?.displayName || '');
      const tUser = tgU?.username || tgCached?.username || '';
      const tPhoto = tgU?.photo_url || tgCached?.photoUrl || '';
      if (tName) headers['X-Tg-Name'] = encodeURIComponent(tName);
      if (tUser) headers['X-Tg-Username'] = encodeURIComponent(tUser);
      if (tPhoto) headers['X-Tg-Photo'] = tPhoto;
    } catch {}
  }
  if (isLogout) {
    if (S.tok) headers['x-token'] = S.tok;
  } else if (!isLogin) {
    if (S.tok) headers['x-token'] = S.tok;
    let cachedCode = S.code || '';
    if (!cachedCode) {
      try { cachedCode = localStorage.getItem('rpl_auth_code') || ''; } catch {}
    }
    if (cachedCode) headers['x-code'] = cachedCode;
  }

  const isMonitorSkip = p === '/client-error' || p === '/presence/ping';
  const isAuthReq = p === '/login' || p === '/auth/telegram';
  const isLongPost = !isGet && /\/admin\/(run|ask|generate|import|squad|season)|\/draw|\/match\/.*(sim|gen|run)|\/matchtv|\/camps/i.test(p);
  const isStateGet = isGet && p.startsWith('/state');
  const reqTimeoutMs = isStateGet ? 30000 : (isGet ? 10000 : (isLongPost ? 120000 : 20000));
  const hangWarnMs = isAuthReq ? 5500 : (isLongPost ? 35000 : 9000);

  const reportApiIssue = (payload: any) => {
    if (isMonitorSkip) return;
    try { window.__RPL_STABILITY__?.reportError(payload); } catch {}
  };

  const runReq = async () => {
    const maxAttempts = isStateGet ? 1 : (isGet ? 3 : 1);
    let lastErr: any = null;
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      const url = '/api' + p + (isGet ? (p.includes('?') ? '&' : '?') + '_=' + Date.now() : '');
      const waitMs = Math.min(1200, 400 * (attempt + 1));
      const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
      const timer = ctrl ? setTimeout(() => { try { ctrl.abort(); } catch {} }, reqTimeoutMs) : null;
      const reqStart = Date.now();
      let hangReported = false;
      const hangTimer = !isMonitorSkip ? setTimeout(() => {
        hangReported = true;
        reportApiIssue({
          type: p === '/login' ? 'login_hang' : (p === '/auth/telegram' ? 'tg_auth_hang' : 'api_hang'),
          code: 'HANG_PROBE',
          endpoint: p,
          ms: Date.now() - reqStart,
          message: isAuthReq
            ? `Зависает вход (${p}) дольше ${Math.round(hangWarnMs / 1000)} сек.`
            : `Запрос ${p} выполняется дольше ${Math.round(hangWarnMs / 1000)} сек.`
        });
      }, hangWarnMs) : null;
      try {
        const r = await fetch(url, {
          method: !isGet ? 'POST' : 'GET',
          headers,
          cache: 'no-store',
          signal: ctrl ? ctrl.signal : undefined,
          body: !isGet ? JSON.stringify(body) : undefined
        });
        if (timer) clearTimeout(timer);
        if (hangTimer) clearTimeout(hangTimer);
        if (isGet && [502, 503, 504].includes(r.status) && attempt < maxAttempts - 1) {
          await new Promise((res: any) => setTimeout(res, waitMs));
          continue;
        }
        const ct = (r.headers.get('content-type') || '').toLowerCase();
        if (!ct.includes('application/json')) {
          if (isGet && attempt < maxAttempts - 1) {
            await new Promise((res: any) => setTimeout(res, waitMs));
            continue;
          }
          const badCtErr: any = new Error('Сервер API недоступен (ожидался JSON' + (r.status ? ', HTTP ' + r.status : '') + ')');
          badCtErr.code = r.status ? ('BAD_RESPONSE_' + r.status) : 'BAD_RESPONSE';
          badCtErr.status = r.status;
          throw badCtErr;
        }
        const j = await r.json().catch(() => ({}));
        if (!r.ok) {
          const httpErr: any = new Error(j.error || 'Ошибка сервера ' + r.status);
          httpErr.code = 'HTTP_' + r.status;
          httpErr.status = r.status;
          throw httpErr;
        }
        const elapsedMs = Date.now() - reqStart;
        if (!hangReported && elapsedMs >= hangWarnMs) {
          reportApiIssue({
            type: p === '/login' ? 'login_hang' : (p === '/auth/telegram' ? 'tg_auth_hang' : 'api_hang'),
            code: 'SLOW_OK',
            endpoint: p,
            ms: elapsedMs,
            message: isAuthReq ? `Долгий вход (${p}): ${elapsedMs} мс` : `Медленный ответ ${p}: ${elapsedMs} мс`
          });
        }
        if (isGet) {
          if (p.startsWith('/admin/players?eligible=')) {
            NT_ELIGIBLE_CACHE.set(cacheKey, { at: Date.now(), data: j });
          } else {
            const ttl = getApiCacheTtl(p);
            if (ttl > 0) API_GET_CACHE.set(cacheKey, { at: Date.now(), data: j });
          }
        }
        return j;
      } catch (err: any) {
        if (timer) clearTimeout(timer);
        if (hangTimer) clearTimeout(hangTimer);
        if (err && err.name === 'AbortError') {
          lastErr = new Error('Превышено время ожидания ответа от сервера');
          lastErr.code = 'TIMEOUT';
        } else {
          lastErr = err;
          if (lastErr && !lastErr.code) {
            if (typeof navigator !== 'undefined' && navigator.onLine === false) lastErr.code = 'OFFLINE';
            else if (err && (err.name === 'TypeError' || /failed to fetch|networkerror|load failed/i.test(String(err.message || '')))) lastErr.code = 'NETWORK';
          }
        }
        const isTransientNet = err && (err.name === 'TypeError' || err.name === 'AbortError' || /failed to fetch|networkerror|load failed|время ожидания/i.test(String(lastErr?.message || '')));
        if (isGet && isTransientNet && attempt < maxAttempts - 1) {
          await new Promise((res: any) => setTimeout(res, waitMs));
          continue;
        }
        const stNum = Number(lastErr?.status || 0);
        const shouldReport =
          lastErr?.code === 'TIMEOUT' ||
          lastErr?.code === 'NETWORK' ||
          String(lastErr?.code || '').startsWith('BAD_RESPONSE') ||
          stNum >= 500 ||
          (isAuthReq && stNum >= 500);
        if (shouldReport) {
          reportApiIssue({
            type: p === '/login'
              ? (lastErr?.code === 'TIMEOUT' ? 'login_hang' : 'login_error')
              : p === '/auth/telegram'
                ? (lastErr?.code === 'TIMEOUT' ? 'tg_auth_hang' : 'tg_auth_error')
                : lastErr?.code === 'TIMEOUT'
                  ? 'api_timeout'
                  : 'api_bad_response',
            code: lastErr?.code || 'ERR',
            status: stNum || undefined,
            endpoint: p,
            ms: Date.now() - reqStart,
            message: lastErr?.message || 'Ошибка API'
          });
        }
        throw lastErr;
      }
    }
    throw lastErr || new Error('Ошибка сети');
  };

  if (!isGet) return runReq();
  const inflight = runReq().finally(() => {
    if (API_INFLIGHT.get(cacheKey) === inflight) API_INFLIGHT.delete(cacheKey);
  });
  API_INFLIGHT.set(cacheKey, inflight);
  return inflight;
}
function toast(m: any, err?: any) {
  const d = document.createElement('div');
  const isDeduct = err === 'deduct';
  d.className = 'toast' + (isDeduct ? ' deduct' : (err ? ' err' : ''));
  d.textContent = m;
  document.body.append(d);
  setTimeout(() => d.remove(), isDeduct ? 6500 : (err ? 5000 : 2600));
}
const SEEN_CLUB_NOTIF_KEY = 'rpl_seen_club_notif_ids';
const SEEN_CLUB_NOTIF_SET = (() => {
  try {
    const raw = localStorage.getItem(SEEN_CLUB_NOTIF_KEY);
    return new Set(raw ? JSON.parse(raw) : []);
  } catch (e: any) {
    return new Set();
  }
})();
function markClubNotifSeen(id: any) {
  if (!id) return;
  SEEN_CLUB_NOTIF_SET.add(String(id));
  try {
    const arr = Array.from(SEEN_CLUB_NOTIF_SET).slice(-200);
    localStorage.setItem(SEEN_CLUB_NOTIF_KEY, JSON.stringify(arr));
  } catch (e: any) {}
}
function announceNewClubNotifications(notifs: any) {
  if (!Array.isArray(notifs) || !notifs.length) return;
  const freshUnread = notifs.filter((n: any) => n && !n.read && n.id && !SEEN_CLUB_NOTIF_SET.has(String(n.id)));
  if (!freshUnread.length) return;
  for (const n of freshUnread.slice(0, 3)) {
    markClubNotifSeen(n.id);
    const prefix = n.type === 'budget_deduction' ? '💸 ' : '🔔 ';
    toast(prefix + (n.message || n.title || 'Новое уведомление клуба'), n.type === 'budget_deduction' ? 'deduct' : false);
  }
  for (const n of freshUnread.slice(3)) {
    markClubNotifSeen(n.id);
  }
}
async function act(fn: any, ok?: any) {
  try {
    const r = await fn();
    if (ok) toast(typeof ok === 'function' ? ok(r) : ok);
    return r;
  } catch (x: any) {
    toast(x.message, true);
  }
}
function modal(html: any, mount?: any) {
  const m = document.createElement('div');
  m.className = 'modal';
  m.innerHTML = '<div>' + html + '</div>';
  m.addEventListener('mousedown', (ev: any) => { if (ev.target === m) m.remove(); });
  document.body.append(m);
  mount && mount(m, () => m.remove());
  return m;
}
function posGroupOf(pos: any) {
  if (pos === 'ВР') return 'gk';
  if (['ЦЗ', 'ЛЗ', 'ПЗ', 'ЗАЩ'].includes(pos)) return 'def';
  if (['ЛВ', 'ПВ', 'ЦФ', 'НАП'].includes(pos)) return 'fwd';
  return 'mid';
}
function formatWatchlistSeasonStats(w: any) {
  const st = w?.seasonStats;
  if (!st) return '<span class="muted small">Внешний игрок</span>';
  const grp = posGroupOf(w.pos);
  const minTag = st.minutes ? ` <span class="muted">(${st.minutes}')</span>` : '';
  const cardsTag = (st.yc || st.rc) ? ` · <span class="muted">ЖК ${st.yc || 0}${st.rc ? ' / КК ' + st.rc : ''}</span>` : '';
  const rateTag = st.avgRating ? `<div><span class="tag sm" style="background:#f0fdf4;color:#15803d;border-color:#86efac">★ ${Number(st.avgRating).toFixed(2)}</span></div>` : '';

  if (grp === 'gk') {
    const concLine = st.games > 0 ? `<div class="muted">Пропущено: <b>${st.conceded || 0}</b>${st.games ? ` (${(Number(st.conceded || 0) / st.games).toFixed(2)}/и)` : ''}${cardsTag}</div>` : (cardsTag ? `<div>${cardsTag.slice(3)}</div>` : '');
    return `<div class="small" style="white-space:normal;line-height:1.45">
      <div><b>${st.games || 0}</b> игр${minTag} · <b>${st.cleanSheets || 0}</b> сух. · <b>${st.saves || 0}</b> сейв.</div>
      ${concLine}
      ${rateTag}
    </div>`;
  }
  if (grp === 'def') {
    const gaPart = (st.goals || st.assists) ? ` · <b>${st.goals || 0}</b> Г + <b>${st.assists || 0}</b> П` : '';
    return `<div class="small" style="white-space:normal;line-height:1.45">
      <div><b>${st.games || 0}</b> игр${minTag} · <b>${st.tackles || 0}</b> отб. · <b>${st.cleanSheets || 0}</b> сух.${gaPart}${cardsTag}</div>
      ${rateTag}
    </div>`;
  }
  if (grp === 'fwd') {
    const shotsPart = (st.shots || st.xg > 0) ? ` · <b>${st.shots || 0}</b> уд.${st.xg > 0 ? ` <span class="muted">(${Number(st.xg).toFixed(1)} xG)</span>` : ''}` : '';
    return `<div class="small" style="white-space:normal;line-height:1.45">
      <div><b>${st.games || 0}</b> игр${minTag} · <b>${st.goals || 0}</b> Г + <b>${st.assists || 0}</b> П${shotsPart}${cardsTag}</div>
      ${rateTag}
    </div>`;
  }
  const midExtra = (st.tackles || w.pos === 'ОП') ? ` · <b>${st.tackles || 0}</b> отб.` : (st.shots ? ` · <b>${st.shots}</b> уд.` : '');
  return `<div class="small" style="white-space:normal;line-height:1.45">
    <div><b>${st.games || 0}</b> игр${minTag} · <b>${st.goals || 0}</b> Г + <b>${st.assists || 0}</b> П${midExtra}${cardsTag}</div>
    ${rateTag}
  </div>`;
}
function formatClientLoanStatsHtml(p: any, opts: any = {}) {
  if (!p) return '';
  const ls = p.loanClubStats && typeof p.loanClubStats === 'object' ? p.loanClubStats : null;
  const ss = p.seasonStats && typeof p.seasonStats === 'object' ? p.seasonStats : null;
  const primary = (ls && (ls.games > 0 || !ss || ss.games === 0)) ? ls : (ss || ls);
  const usingLoanClub = !!(ls && primary === ls && ls.games > 0);
  if (!primary || (!primary.games && !primary.yc && !primary.rc)) {
    return `<div class="muted small" style="margin-top:3px">📊 Статистика сезона: пока нет сыгранных матчей</div>`;
  }
  const isGk = p.pos === 'ВР' || p.posGroup === 'gk';
  const cardsStr = (primary.yc || primary.rc) ? ` · ЖК/КК: ${primary.yc || 0}/${primary.rc || 0}` : '';
  const ratStr = primary.avgRating != null ? ` · ★ <b>${Number(primary.avgRating).toFixed(2)}</b>` : '';
  const metrics = isGk
    ? `И: <b>${primary.games || 0}</b> (${primary.starts || 0} ст · ${primary.minutes || 0}') · Сейвы: <b>${primary.saves || 0}</b> · Сух: <b>${primary.cleanSheets || 0}</b> · Проп: <b>${primary.conceded || 0}</b>${cardsStr}${ratStr}`
    : `И: <b>${primary.games || 0}</b> (${primary.starts || 0} ст · ${primary.minutes || 0}') · Г: <b>${primary.goals || 0}</b> · П: <b>${primary.assists || 0}</b> · Г+П: <b>${primary.ga || ((primary.goals || 0) + (primary.assists || 0))}</b>${cardsStr}${ratStr}`;
  const extraSeason = (usingLoanClub && ss && ss.games > (ls.games || 0))
    ? ` <span class="muted">(всего за сезон: ${ss.games} игр, ${isGk ? `${ss.saves || 0} сейв., ${ss.cleanSheets || 0} сух.` : `${ss.goals || 0}Г+${ss.assists || 0}П`})</span>`
    : '';
  const scopeLbl = opts.scopeLabel || (usingLoanClub ? 'В аренде' : 'За сезон');
  return `<div class="small" style="margin-top:3px;color:#334155;font-variant-numeric:tabular-nums">📊 <b>${e(scopeLbl)}:</b> ${metrics}${extraSeason}</div>`;
}
const compName = (id: any) => (S.st?.comps?.find((c: any) => c.id === id) || {}).name || (({ national: 'Сборная России', national_u21: 'Россия U21', friendly_match: 'Товарищеские матчи' } as Record<string, string>)[id] || id);
const mapNationalMatchToFixture = (m: any, teamType: any = 'main', breakTitle: any = '') => {
  const isU21 = teamType === 'u21';
  const rusName = isU21 ? 'Россия U21' : 'Россия';
  const rusLogo = isU21 ? '/logos/russia-u21.svg' : '/logos/russia.svg';
  const oppLogo = m.opponentLogo || teamLogo(m.opponent) || '';
  const gDate = m.gameDate || m.date || '';
  const gTime = m.gameTime || m.time || '19:00';
  const rDate = m.realDate || m.date || gDate;
  const rTime = m.realTime || m.time || gTime;
  const fid = m.fixtureId || ((isU21 ? 'ntu21_' : 'nt_') + (m.id || `${gDate}_${m.opponent || ''}`));
  return {
    id: fid,
    fixtureId: m.fixtureId || null,
    comp: isU21 ? 'national_u21' : 'national',
    label: breakTitle || (isU21 ? 'Сборная России U21 · Товарищеский матч' : 'Сборная России · Товарищеский матч'),
    date: gDate,
    time: gTime,
    gameDate: gDate,
    gameTime: gTime,
    realDate: rDate,
    realTime: rTime,
    home: m.home ? (isU21 ? 'tm_nt_u21' : 'tm_nt_main') : (m.opponent || 'opp'),
    away: m.home ? (m.opponent || 'opp') : (isU21 ? 'tm_nt_u21' : 'tm_nt_main'),
    homeName: m.home ? rusName : (m.opponent || 'Соперник'),
    awayName: m.home ? (m.opponent || 'Соперник') : rusName,
    homeLogo: m.home ? rusLogo : oppLogo,
    awayLogo: m.home ? oppLogo : rusLogo,
    status: m.status || 'scheduled',
    hg: m.hg ?? null,
    ag: m.ag ?? null,
    pen: m.pen || null,
    isNational: !m.fixtureId,
    isNationalU21: isU21
  };
};
const age = (b: any, d: any) => {
  const m = String(b || '').match(/^(\d{4})(?:-(\d{2})-(\d{2}))?/);
  if (!m) return '';
  const on = String(d || new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Moscow' })).slice(0, 10);
  let a = +on.slice(0, 4) - +m[1];
  if (m[2] && m[3] && on.slice(5, 10) < m[2] + '-' + m[3]) a--;
  return a;
};
const isBday = (b: any) => {
  const m = String(b || '').match(/^\d{4}-(\d{2}-\d{2})/);
  return !!m && m[1] === new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Moscow' }).slice(5, 10);
};
function parseFeeToMillions(raw: any) {
  if (typeof raw === 'number') {
    if (!Number.isFinite(raw) || raw < 0) return NaN;
    if (raw === 0) return 0;
    const val = raw >= 1000 ? raw / 1_000_000 : raw;
    return Math.round(val * 1_000_000) / 1_000_000;
  }
  let s = String(raw ?? '').trim();
  if (!s) return NaN;
  if (/^(0|бесплатно|свободный\s*агент|free)$/i.test(s)) return 0;
  s = s.replace(/(\d)[\s\u00A0_]+(?=\d)/g, '$1');
  if (/^\D*\d{1,3}(?:,\d{3})+(?:\.\d+)?\D*$/.test(s)) {
    s = s.replace(/,/g, '');
  } else if (/^\D*\d{1,3}(?:\.\d{3})+(?:,\d+)?\D*$/.test(s)) {
    s = s.replace(/\./g, '');
  }
  const numMatch = s.match(/(-?[0-9]+(?:[.,][0-9]+)?)/);
  if (!numMatch) return NaN;
  let val = parseFloat(numMatch[1].replace(',', '.'));
  if (!Number.isFinite(val) || val < 0) return NaN;
  if (val === 0) return 0;
  const hasMlrd = /млрд|\bbn\b|(?:\d|\s)[bб](?=[\s.,€$₽]|$)/i.test(s);
  const hasMln = /млн|\bmln\b|\bmio\b|(?:\d|\s)[mм](?=[\s.,€$₽]|$)/i.test(s);
  const hasK = /тыс|(?:\d|\s)[kк](?=[\s.,€$₽]|$)/i.test(s);
  if (hasMlrd) val *= 1000;
  else if (hasK && !hasMln) val /= 1000;
  else if (!hasMln && val >= 1000) val /= 1_000_000;
  if (/₽|руб/i.test(s)) val /= 100;
  return Math.max(0, Math.round(val * 1_000_000) / 1_000_000);
}
function formatFeeMillions(mln: any) {
  const num = Number(mln);
  if (!Number.isFinite(num) || num <= 0) return '€0';
  if (num < 1) {
    const k = Math.round(num * 1000);
    if (k > 0 && Math.abs(num * 1000 - k) < 0.01 && num < 0.1) return `€${k}K`;
    const r = parseFloat(num.toFixed(3));
    return `€${Number.isInteger(r * 10) ? r.toFixed(1) : r}M`;
  }
  const r = parseFloat(num.toFixed(3));
  return `€${Number.isInteger(r) ? r.toFixed(1) : r}M`;
}
function formatFeePreviewText(raw: any) {
  const s = String(raw ?? '').trim();
  if (!s) return { text: 'Введите число: 1 = €1 000 000 (1 млн €)', cls: 'fee-hint err' };
  const mln = parseFeeToMillions(s);
  if (!Number.isFinite(mln)) return { text: 'Непонятный формат. Пример: 1 (= 1 млн €) или 0.5 (= 500 тыс. €)', cls: 'fee-hint err' };
  if (mln === 0) return { text: '= €0 (без доплаты / бесплатно)', cls: 'fee-hint zero' };
  const eur = Math.round(mln * 1_000_000);
  const shortLabel = mln >= 1
    ? `${Number.isInteger(mln) ? mln : parseFloat(mln.toFixed(3))} млн €`
    : `${Math.round(mln * 1000)} тыс. €`;
  return { text: `= €${eur.toLocaleString('ru-RU')} (${shortLabel})`, cls: 'fee-hint' };
}
function feeQuickChipsHtml(targetId: any, chips: any = [['0', '€0'], ['0.5', '500K'], ['1', '1M'], ['3', '3M'], ['5', '5M'], ['10', '10M']]) {
  return `<div class="fee-chips" data-fee-chips="${e(targetId)}">${chips.map(([val, label]: any) => `<button type="button" class="fee-chip" data-fee-val="${e(val)}">${e(label)}</button>`).join('')}</div>`;
}
function bindFeeWidget(root: any, inputSel: any, hintSel: any) {
  const scope = root || document;
  const inp = scope.querySelector(inputSel);
  const hint = scope.querySelector(hintSel);
  if (!inp) return;
  const update = () => {
    if (!hint) return;
    const p = formatFeePreviewText(inp.value);
    hint.textContent = p.text;
    hint.className = p.cls;
  };
  inp.addEventListener('input', update);
  const chipsWrap = inp.id ? scope.querySelector(`[data-fee-chips="${inp.id}"]`) : null;
  if (chipsWrap) {
    chipsWrap.querySelectorAll('[data-fee-val]').forEach((btn: any) => {
      btn.onclick = () => {
        inp.value = btn.dataset.feeVal;
        update();
      };
    });
  }
  update();
}
function renderAiAdviceBlock(adv: any) {
  if (!adv) return '';
  const isPos = String(adv.verdict || '').toLowerCase().includes('одобр') || (adv.ratingScore && adv.ratingScore >= 7);
  const isNeg = String(adv.verdict || '').toLowerCase().includes('отклон') || (adv.ratingScore && adv.ratingScore <= 4);
  const bg = isPos ? '#f0fdf4' : isNeg ? '#fef2f2' : '#fffbeb';
  const border = isPos ? '#86efac' : isNeg ? '#fca5a5' : '#fde68a';
  const col = isPos ? '#166534' : isNeg ? '#991b1b' : '#92400e';
  return `<div class="panel" style="margin-top:10px;background:${bg};border:1px solid ${border};padding:12px 14px;border-radius:8px">
    <div class="row sp" style="margin-bottom:6px;flex-wrap:wrap;gap:8px">
      <b style="color:${col};font-size:14px">🤖 Совет ИИ: ${e(adv.verdict || 'Анализ проведён')}${adv.ratingScore ? ` (Оценка: ${adv.ratingScore}/10)` : ''}</b>
      ${adv.fairPrice ? `<span class="tag" style="background:#fff;border:1px solid ${border};font-weight:700">Справедливая цена: ${e(adv.fairPrice)}</span>` : ''}
    </div>
    ${adv.recommendation ? `<div style="font-weight:600;margin-bottom:8px;color:#1e293b;line-height:1.4">${e(adv.recommendation)}</div>` : ''}
    <div class="small" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:8px;margin-top:8px">
      ${adv.financialAnalysis ? `<div style="background:#ffffffea;padding:8px 10px;border-radius:6px;border:1px solid #e2e8f0"><b style="color:#0f172a">💰 Финансовый аудит:</b> ${e(adv.financialAnalysis)}</div>` : ''}
      ${adv.sportAnalysis ? `<div style="background:#ffffffea;padding:8px 10px;border-radius:6px;border:1px solid #e2e8f0"><b style="color:#0f172a">⚽ Спортивная польза:</b> ${e(adv.sportAnalysis)}</div>` : ''}
      ${adv.risks ? `<div style="background:#ffffffea;padding:8px 10px;border-radius:6px;border:1px solid #e2e8f0"><b style="color:#0f172a">⚠️ Риски сделки:</b> ${e(adv.risks)}</div>` : ''}
    </div>
  </div>`;
}
function renderEuropeanAiVerdict(v: any) {
  if (!v) return '';
  const isRealistic = v.realistic || (v.realismScore && v.realismScore >= 65);
  const isQuestionable = String(v.verdict || '').toLowerCase().includes('спорн') || (v.realismScore && v.realismScore >= 40 && v.realismScore < 65);
  const bg = isRealistic && !isQuestionable ? '#f0fdf4' : isQuestionable ? '#fffbeb' : '#fef2f2';
  const border = isRealistic && !isQuestionable ? '#86efac' : isQuestionable ? '#fde68a' : '#fca5a5';
  const col = isRealistic && !isQuestionable ? '#166534' : isQuestionable ? '#92400e' : '#991b1b';
  const badge = isRealistic && !isQuestionable ? '✅ Реалистично' : isQuestionable ? '⚠️ Спорный трансфер' : '❌ Нереалистично';

  return `<div class="panel" style="margin-top:8px;background:${bg};border:1px solid ${border};padding:12px 14px;border-radius:8px">
    <div class="row sp" style="margin-bottom:6px;flex-wrap:wrap;gap:8px">
      <div style="display:flex;align-items:center;gap:8px">
        <span class="tag" style="background:#fff;border:1px solid ${border};color:${col};font-weight:800;font-size:12.5px">${badge}</span>
        <b style="color:${col};font-size:13.5px">${e(v.verdict || '')}${v.realismScore ? ` (${v.realismScore}/100)` : ''}</b>
      </div>
      ${v.fairPrice ? `<span class="tag" style="background:#fff;border:1px solid ${border};font-weight:700">Рыночная цена: ${e(v.fairPrice)}</span>` : ''}
    </div>
    ${v.playerDesire ? `<div style="font-size:13px;margin-bottom:6px;color:#1e293b;background:#ffffffd0;padding:6px 10px;border-radius:6px;border:1px solid #e2e8f0"><b style="color:#0369a1">🎯 Желание футболиста:</b> ${e(v.playerDesire)}</div>` : ''}
    ${v.recommendation ? `<div style="font-size:13px;font-weight:600;margin-bottom:8px;color:#0f172a;line-height:1.4"><b>Рекомендация админу:</b> ${e(v.recommendation)}</div>` : ''}
    <div class="small" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:6px">
      ${v.financialAnalysis ? `<div style="background:#ffffffea;padding:6px 8px;border-radius:6px;border:1px solid #e2e8f0"><b style="color:#0f172a">💰 Финансы & Бюджет:</b> ${e(v.financialAnalysis)}</div>` : ''}
      ${v.sportAnalysis ? `<div style="background:#ffffffea;padding:6px 8px;border-radius:6px;border:1px solid #e2e8f0"><b style="color:#0f172a">⚽ Тактическая роль:</b> ${e(v.sportAnalysis)}</div>` : ''}
      ${v.risks ? `<div style="background:#ffffffea;padding:6px 8px;border-radius:6px;border:1px solid #e2e8f0"><b style="color:#0f172a">⚠️ Риски & Лимит:</b> ${e(v.risks)}</div>` : ''}
    </div>
  </div>`;
}
function renderCompetitionAiBlock(v: any) {
  if (!v) return '';
  const isRejectAll = v.decision === 'reject_all' || String(v.playerChoiceClubName || '').toLowerCase().includes('отказ');
  const bg = isRejectAll ? '#fef2f2' : '#f0fdf4';
  const border = isRejectAll ? '#fca5a5' : '#86efac';
  const col = isRejectAll ? '#991b1b' : '#166534';

  return `<div class="panel" style="margin-top:10px;background:${bg};border:1.5px solid ${border};padding:14px;border-radius:10px">
    <div class="row sp" style="margin-bottom:8px;flex-wrap:wrap;gap:8px;align-items:center">
      <div style="display:flex;align-items:center;gap:8px">
        <span class="tag" style="background:#fff;border:1px solid ${border};font-weight:800;color:${col}">
          ${isRejectAll ? '❌ Футболист отклонил все предложения' : `⭐ Выбор игрока: «${e(v.playerChoiceClubName)}»`}
        </span>
        ${v.financialLeader ? `<span class="tag" style="background:#fef08a;color:#713f12;font-weight:700">👑 Финансовый фаворит: «${e(v.financialLeader)}»</span>` : ''}
      </div>
    </div>
    ${v.playerChoiceReason ? `<div style="font-size:13.5px;color:#1e293b;line-height:1.45;margin-bottom:10px;background:#ffffffcc;padding:8px 12px;border-radius:6px;border:1px solid #e2e8f0"><b style="color:#4338ca">🧠 Позиция и мотивация игрока:</b> ${e(v.playerChoiceReason)}</div>` : ''}
    ${v.offersEvaluation && v.offersEvaluation.length ? `
      <div style="margin-bottom:10px">
        <div class="small" style="font-weight:700;color:#334155;margin-bottom:4px">Сравнение предложений от клубов:</div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:8px">
          ${v.offersEvaluation.map((o: any) => `
            <div style="background:#fff;padding:8px 10px;border-radius:6px;border:1px solid #e2e8f0;font-size:12.5px">
              <div class="row sp" style="font-weight:700;color:#0f172a;margin-bottom:2px">
                <span>«${e(o.clubName)}»</span>
                ${o.score ? `<span class="tag sm" style="background:#e0f2fe;color:#0369a1">${o.score}/100</span>` : ''}
              </div>
              ${o.pros ? `<div style="color:#166534;margin-top:2px"><b>+</b> ${e(o.pros)}</div>` : ''}
              ${o.cons ? `<div style="color:#991b1b;margin-top:2px"><b>-</b> ${e(o.cons)}</div>` : ''}
            </div>
          `).join('')}
        </div>
      </div>
    ` : ''}
    ${v.recommendation ? `<div style="font-size:13.5px;font-weight:700;color:#0f172a"><b>💡 Рекомендация администратору:</b> ${e(v.recommendation)}</div>` : ''}
  </div>`;
}
const CORNER_LOCK_WINDOW_MS = 60 * 60 * 1000;
const CORNER_TIMER_STATE: any = {
  collapsed: false,
  activeKeys: new Set(),
  notifiedExpired: new Set(),
  tickId: null
};
function getStateApiUrl(lite: any = false) {
  const qs: any = [];
  if (lite) qs.push('lite=1');
  if (__cliCtx.CLUB_TID) qs.push('teamId=' + encodeURIComponent(__cliCtx.CLUB_TID));
  return qs.length ? ('/state?' + qs.join('&')) : '/state';
}
function formatCornerClock(ms: any) {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
function ensureCornerTimerEl() {
  let el = document.getElementById('corner_lock_timer');
  if (!el) {
    el = document.createElement('div');
    el.id = 'corner_lock_timer';
    el.className = 'corner-lock-timer';
    el.style.display = 'none';
    el.addEventListener('click', (ev: any) => {
      const toggleBtn = ev.target.closest('[data-corner-toggle]');
      if (toggleBtn) {
        ev.stopPropagation();
        CORNER_TIMER_STATE.collapsed = !CORNER_TIMER_STATE.collapsed;
        renderCornerEditTimer();
        return;
      }
      const jumpBtn = ev.target.closest('[data-corner-jump]');
      if (jumpBtn) {
        const fid = jumpBtn.dataset.fid || '';
        const kind = jumpBtn.dataset.kind || 'lineup';
        const tid = jumpBtn.dataset.tid || '';
        if (tid) {
          __cliCtx.CLUB_TID = tid;
          if (S.me?.role === 'club') {
            try { localStorage.setItem('rpl_club_tid', __cliCtx.CLUB_TID); } catch (e: any) {}
          }
        }
        if (kind === 'logistics') {
          __cliCtx.LOGISTICS_PRESELECT_FID = fid;
          __cliCtx.CT = 'logistics';
        } else {
          __cliCtx.CT = 'matches';
        }
        if (location.hash.startsWith('#/club')) __cliCtx.pgClub($('#app'));
        else location.hash = '#/club';
      }
    });
    document.body.appendChild(el);
  }
  return el;
}
function renderCornerEditTimer() {
  const el = ensureCornerTimerEl();
  const locks = S.me && Array.isArray(S.st?.clubMatchLocks) ? S.st.clubMatchLocks : [];
  if (!locks.length) {
    el.style.display = 'none';
    return;
  }
  const nowMs = Date.now();
  const activeItems: any = [];
  const nextActiveKeys = new Set();

  for (const m of locks) {
    if (!m.lineupLocked && m.lineupLockReason !== 'postponed_submitted' && Number.isFinite(m.lineupLockAt)) {
      const rem = m.lineupLockAt - nowMs;
      const key = `lineup:${m.fid}`;
      if (rem <= 0) {
        if (CORNER_TIMER_STATE.activeKeys.has(key) && !CORNER_TIMER_STATE.notifiedExpired.has(key)) {
          CORNER_TIMER_STATE.notifiedExpired.add(key);
          toast(`🔒 Правки состава и тактики на матч «${m.oppName}» закрыты (<10 мин до начала)`, true);
        }
      } else if (rem <= CORNER_LOCK_WINDOW_MS) {
        nextActiveKeys.add(key);
        activeItems.push({
          key,
          kind: 'lineup',
          rem,
          title: 'Правки состава и тактики',
          ruleText: 'закрытие за 10 мин до матча',
          m
        });
      }
    }
    if (m.needsTravel && Number.isFinite(m.logisticsLockAt)) {
      const rem = m.logisticsLockAt - nowMs;
      const key = `logistics:${m.fid}`;
      if (rem <= 0) {
        if (CORNER_TIMER_STATE.activeKeys.has(key) && !CORNER_TIMER_STATE.notifiedExpired.has(key)) {
          CORNER_TIMER_STATE.notifiedExpired.add(key);
          toast(`🔒 Выездная логистика на матч «${m.oppName}» закрыта (<1 ч до начала)`, true);
        }
      } else if (rem <= CORNER_LOCK_WINDOW_MS) {
        nextActiveKeys.add(key);
        activeItems.push({
          key,
          kind: 'logistics',
          rem,
          title: 'Выездная логистика',
          ruleText: 'закрытие за 1 ч до матча',
          m
        });
      }
    }
  }

  CORNER_TIMER_STATE.activeKeys = nextActiveKeys;
  if (!activeItems.length) {
    el.style.display = 'none';
    return;
  }

  activeItems.sort((a: any, b: any) => a.rem - b.rem);
  const topUrgent = activeItems[0].rem <= 10 * 60 * 1000;
  el.classList.toggle('is-urgent', topUrgent);
  el.classList.toggle('is-min', !!CORNER_TIMER_STATE.collapsed);

  if (CORNER_TIMER_STATE.collapsed) {
    const first = activeItems[0];
    el.innerHTML = `
      <button type="button" class="corner-lock-pill" data-corner-toggle="1" title="Развернуть таймер закрытия правок">
        <span>${topUrgent ? '🔴' : '⏳'} Правки${activeItems.length > 1 ? ` (${activeItems.length})` : ''}</span>
        <span style="font-variant-numeric:tabular-nums">${formatCornerClock(first.rem)}</span>
      </button>`;
    el.style.display = '';
    return;
  }

  el.innerHTML = `
    <div class="corner-lock-hdr">
      <span>${topUrgent ? '🔴' : '⏳'} До закрытия правок (${activeItems.length})</span>
      <button type="button" class="corner-lock-toggle" data-corner-toggle="1" title="Свернуть">–</button>
    </div>
    <div class="corner-lock-list">
      ${activeItems.map((it: any) => {
        const isUrgent = it.rem <= 10 * 60 * 1000;
        const rd = it.m.realDate ? __cliCtx.fmtD(it.m.realDate) : '';
        const rt = it.m.realTime ? `${it.m.realTime} МСК` : '';
        return `
          <button type="button" class="corner-lock-item ${isUrgent ? 'is-urgent' : ''}" data-corner-jump="1" data-fid="${e(it.m.fid)}" data-kind="${e(it.kind)}" data-tid="${e(it.m.teamId || '')}">
            <div style="min-width:0;flex:1">
              <div style="font-weight:700;font-size:12.5px;color:${isUrgent ? '#991b1b' : 'var(--deep)'};line-height:1.25">${e(it.title)}</div>
              <div style="font-size:12px;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:2px">${e(it.m.oppName)}${it.m.label ? ` · ${e(it.m.label)}` : ''}</div>
              <div class="muted" style="font-size:11px;margin-top:2px">${rd ? `${e(rd)} ` : ''}${e(rt)} · ${e(it.ruleText)}</div>
            </div>
            <div class="corner-lock-cd">${formatCornerClock(it.rem)}</div>
          </button>`;
      }).join('')}
    </div>`;
  el.style.display = '';
}
async function refreshCornerLocksState() {
  if (!S.me) return;
  try {
    const fresh = await api(getStateApiUrl());
    if (fresh) {
      S.st = fresh;
      renderCornerEditTimer();
    }
  } catch (e: any) {}
}
function safeLsGet(k: any) { try { return localStorage.getItem(k) || ''; } catch { return ''; } }
function markBooted() {
  window.__RPL_BOOTED__ = true;
  try { sessionStorage.removeItem('rpl_boot_retries'); } catch {}
  if (window.__RPL_BOOT_WATCHDOG__) {
    try { clearTimeout(window.__RPL_BOOT_WATCHDOG__); } catch {}
    window.__RPL_BOOT_WATCHDOG__ = null;
  }
}
async function loadState() {
  S.st = await api(getStateApiUrl());
  return S.st;
}
async function boot() {
  if (/[?&]preview_recovery=1\b/.test(location.search || '')) {
    markBooted();
    if (typeof window.__RPL_SHOW_BOOT_RECOVERY__ === 'function') {
      window.__RPL_SHOW_BOOT_RECOVERY__('Превышено время ожидания ответа от сервера.', { preview: true });
    }
    return;
  }
  S.tok = safeLsGet('tok');
  S.code = safeLsGet('rpl_auth_code');
  if (S.tok && !__cliCtx.CLUB_TID) {
    __cliCtx.CLUB_TID = safeLsGet('rpl_club_tid');
  }
  try {
    S.st = await api(getStateApiUrl());
  } catch (x: any) {
    const errCode = x?.code || (typeof navigator !== 'undefined' && navigator.onLine === false ? 'OFFLINE' : 'API_ERROR');
    const errMsg = x?.message || 'Сервер запускается или временно недоступен';
    if (typeof window.__RPL_SHOW_BOOT_RECOVERY__ === 'function') {
      window.__RPL_SHOW_BOOT_RECOVERY__(errMsg, {
        code: errCode,
        detail: x?.status ? ('HTTP статус: ' + x.status + ' · запрос /api/state') : 'Запрос состояния /api/state',
        force: true,
      });
      const retryBtn = document.getElementById('boot_wd_retry');
      if (retryBtn) retryBtn.onclick = () => {
        try { sessionStorage.setItem('rpl_boot_retries', String((Number(sessionStorage.getItem('rpl_boot_retries') || '0') || 0) + 1)); } catch {}
        $('#app').innerHTML = '<div class="empty">Повторное подключение…</div>';
        boot();
      };
      markBooted();
      return;
    }
    markBooted();
    const ver = (document.getElementById('app-ver-tag')?.textContent || '').trim() || 'v1.0.1';
    $('#app').innerHTML = `
      <div class="panel" style="max-width:460px;margin:20px auto;text-align:center;padding:22px 16px">
        <div style="font-size:28px;margin-bottom:8px">📡</div>
        <h2 style="margin:0 0 8px;font-size:18px;color:var(--deep)">Нет связи с сервером</h2>
        <div style="text-align:left;background:#fef2f2;border:1px solid #fecaca;border-radius:8px;padding:10px 12px;font-size:12.5px;line-height:1.45;margin-bottom:12px;color:#7f1d1d">
          <div><b>Ошибка:</b> <span style="font-family:monospace;font-weight:700">${e(errCode)}</span></div>
          <div style="margin-top:3px;overflow-wrap:anywhere">${e(errMsg)}</div>
        </div>
        <div style="text-align:left;background:var(--soft);border:1px solid var(--line);border-radius:8px;padding:10px 12px;font-size:13px;line-height:1.45;margin-bottom:14px">
          <b>Что попробовать:</b><br>
          • Выключите <b>VPN</b> или смените регион<br>
          • Переключитесь между Wi-Fi и мобильной сетью<br>
          • Нажмите «Сбросить кэш» ниже
        </div>
        <div style="display:flex;flex-direction:column;gap:8px">
          <button type="button" class="btn" id="boot_retry_btn" style="width:100%">🔄 Повторить подключение</button>
          <button type="button" class="btn alt" id="boot_clear_btn" style="width:100%">🧹 Сбросить кэш и войти заново</button>
        </div>
        <div class="muted" style="margin-top:12px;font-size:11.5px">Версия приложения: <b style="color:var(--deep)">${e(ver)}</b></div>
      </div>`;
    const retryBtn = document.getElementById('boot_retry_btn');
    if (retryBtn) retryBtn.onclick = () => {
      $('#app').innerHTML = '<div class="empty">Повторное подключение…</div>';
      boot();
    };
    const clearBtn = document.getElementById('boot_clear_btn');
    if (clearBtn) clearBtn.onclick = () => {
      if (typeof window.__RPL_CLEAR_AND_RELOAD__ === 'function') window.__RPL_CLEAR_AND_RELOAD__();
      else { try { localStorage.clear(); } catch {} location.reload(); }
    };
    return;
  }
  S.me = S.st.me;

  // Если сессия не восстановилась по токену, но есть сохранённый код клуба/админа в кэше
  if (!S.me && S.code) {
    try {
      const r = await api('/login', { code: S.code });
      if (r && r.token) {
        S.tok = r.token;
        S.code = r.code || S.code;
        if (r.teamId && !__cliCtx.CLUB_TID) __cliCtx.CLUB_TID = r.teamId;
        try {
          localStorage.setItem('tok', r.token);
          localStorage.setItem('rpl_auth_code', S.code);
          if (r.teamId) localStorage.setItem('rpl_club_tid', __cliCtx.CLUB_TID || r.teamId);
        } catch (e: any) {}
        S.st = await api(getStateApiUrl());
        S.me = {
          role: r.role,
          teamId: r.teamId || null,
          teamName: r.teamName || (r.team?.name) || (r.teamId ? __cliCtx.teamName(r.teamId) : null)
        };
        if (r.teamId && !__cliCtx.CLUB_TID) __cliCtx.CLUB_TID = r.teamId;
      }
    } catch (loginErr: any) {
      console.warn('Автоматический вход по кэшу не удался:', loginErr);
      S.code = '';
      try {
        localStorage.removeItem('rpl_auth_code');
        localStorage.removeItem('rpl_club_tid');
      } catch (e: any) {}
    }
  }

  // Восстанавливаем активную команду клуба (основная или дубль), по умолчанию — свой клуб
  if (S.me?.role === 'club' && S.me.teamId) {
    let savedTid = safeLsGet('rpl_club_tid');
    if (!__cliCtx.CLUB_TID) __cliCtx.CLUB_TID = savedTid || S.me.teamId;
    try { localStorage.setItem('rpl_club_tid', __cliCtx.CLUB_TID); } catch (e: any) {}
  }

  // Коротко ждём telegram-web-app.js только если страница реально открыта внутри Telegram
  try {
    const looksLikeTg = /tgWebAppData|tgWebAppPlatform/i.test(location.hash + location.search) || /Telegram/i.test(navigator.userAgent || '');
    if (looksLikeTg && !window.Telegram?.WebApp) {
      await new Promise((resolve: any) => {
        let waited = 0;
        const iv = setInterval(() => {
          waited += 50;
          if (window.Telegram?.WebApp || waited >= 1200) {
            clearInterval(iv);
            resolve();
          }
        }, 50);
      });
    }
    if (typeof window.__initTelegramWebApp__ === 'function') window.__initTelegramWebApp__();
  } catch {}

  // Автоматическая авторизация через Telegram WebApp (профиль зрителя или привязка к владельцу клуба)
  try {
    const wa = window.Telegram?.WebApp;
    const tgUser = wa?.initDataUnsafe?.user;
    if (tgUser?.id || (wa?.initData && wa.initData.includes('user='))) {
      const authRes = await Promise.race([
        api('/auth/telegram', {
          initData: wa?.initData || '',
          user: tgUser || null
        }),
        new Promise((_: any, reject: any) => setTimeout(() => reject(new Error('tg auth timeout')), 4500))
      ]);
      if (authRes?.telegramUser) {
        window.__TG_USER__ = { ...authRes.telegramUser, linkedTeamId: authRes.linkedTeamId || null };
      }
    }
  } catch (tgErr: any) {
    console.warn('Telegram auto-auth skipped:', tgErr);
    try {
      window.__RPL_STABILITY__?.reportError({
        type: /timeout/i.test(String(tgErr?.message || '')) ? 'tg_auth_hang' : 'tg_auth_error',
        code: tgErr?.code || 'TG_AUTH_FAIL',
        endpoint: '/auth/telegram',
        message: tgErr?.message || 'Сбой авто-авторизации Telegram'
      });
    } catch {}
  }

  // Обязательная стартовая реклама / проверка спонсоров Flyero при запуске (не блокирует навсегда при сбое сети)
  try {
    const ext = await Promise.race([
      ensureExt(),
      new Promise((_: any, reject: any) => setTimeout(() => reject(new Error('ext timeout')), 4500))
    ]);
    if (ext && typeof ext.ensureFlyeroStartupGate === 'function') {
      await ext.ensureFlyeroStartupGate();
    }
  } catch (flyErr: any) {
    console.warn('Flyero startup gate skipped:', flyErr);
  }

  markBooted();
  drawChrome();
  announceNewClubNotifications(S.st?.clubNotifications);
  __cliCtx.maybeShowSeasonBreakModal();
  renderCornerEditTimer();
  if (!CORNER_TIMER_STATE.tickId) {
    CORNER_TIMER_STATE.tickId = setInterval(renderCornerEditTimer, 1000);
  }
  route();

  // Адаптивный фоновый опрос: 4с во время лайв-матчей/жеребьёвки/эфира, 12с в покое, пауза в скрытой вкладке и backoff при ошибках
  let statePollInflight = false;
  let statePollTimer: any = null;
  let statePollErrors = 0;
  let lastStatePollAt = Date.now();
  function nextStatePollDelayMs() {
    const isBusy = !!(
      (Array.isArray(S.st?.live) && S.st.live.length > 0) ||
      S.st?.liveDraw?.active ||
      S.st?.matchTvLive?.active
    );
    const base = isBusy ? 4000 : 12000;
    if (statePollErrors <= 0) return base;
    return Math.min(30000, base * Math.pow(2, Math.min(statePollErrors, 3)));
  }
  function scheduleNextStatePoll(delayMs?: number) {
    if (statePollTimer) {
      clearTimeout(statePollTimer);
      statePollTimer = null;
    }
    if (typeof document !== 'undefined' && document.hidden) return;
    statePollTimer = setTimeout(() => {
      statePollTimer = null;
      void pollBackgroundState();
    }, delayMs ?? nextStatePollDelayMs());
  }
  async function pollBackgroundState() {
    if (statePollInflight) return;
    if (typeof document !== 'undefined' && document.hidden) return;
    statePollInflight = true;
    lastStatePollAt = Date.now();
    try {
      const fresh = await api(getStateApiUrl(true));
      statePollErrors = 0;
      if (fresh) {
        const prevSeason = S.st?.season || '';
        const prevVersion = S.st?.version || '';
        const prevLive = !!S.st?.liveDraw?.active;
        const nowLive = !!fresh.liveDraw?.active;
        const prevBreakActive = !!S.st?.seasonBreak?.active;
        const nowBreakActive = !!fresh.seasonBreak?.active;
        const prevBreakEventId = S.st?.seasonBreak?.eventId || '';
        const nowBreakEventId = fresh.seasonBreak?.eventId || '';
        const prevLiveIds = (S.st?.live || []).map((x: any) => x.id).sort().join(',');
        const nowLiveIds = (fresh.live || []).map((x: any) => x.id).sort().join(',');
        const prevUnread = Number(S.st?.unreadNotificationsCount || 0);
        const nowUnread = Number(fresh.unreadNotificationsCount || 0);
        S.st = { ...(S.st || {}), ...fresh };
        if ((fresh.season && fresh.season !== prevSeason) || (fresh.version && fresh.version !== prevVersion) || !Array.isArray(S.st?.teams)) {
          try {
            const full = await api(getStateApiUrl(false));
            if (full) S.st = full;
          } catch {}
        }
        announceNewClubNotifications(fresh.clubNotifications);
        renderCornerEditTimer();
        if (prevUnread !== nowUnread) {
          drawChrome();
        }
        if (prevBreakActive !== nowBreakActive || prevBreakEventId !== nowBreakEventId) {
          drawChrome();
          if (nowBreakActive && nowBreakEventId !== prevBreakEventId) {
            __cliCtx.maybeShowSeasonBreakModal();
          }
          if (location.hash === '' || location.hash === '#/' || location.hash === '#' || location.hash.startsWith('#/transfers') || location.hash.startsWith('#/fixtures')) {
            route();
          }
        }
        if (prevLive !== nowLive) {
          drawChrome();
          if (nowLive && S.me?.role !== 'admin') {
            toast('🔴 Внимание! В эфире началась прямая трансляция жеребьёвки!');
          }
          if (location.hash.startsWith('#/draw')) {
            route();
          }
        }
        if (prevLiveIds !== nowLiveIds && location.hash.startsWith('#/table')) {
          route();
        }
      }
    } catch (e: any) {
      statePollErrors = Math.min(statePollErrors + 1, 5);
    }
    finally {
      statePollInflight = false;
      scheduleNextStatePoll();
    }
  }
  scheduleNextStatePoll();
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        if (statePollTimer) {
          clearTimeout(statePollTimer);
          statePollTimer = null;
        }
        return;
      }
      const elapsed = Date.now() - lastStatePollAt;
      if (elapsed >= 3500) {
        void pollBackgroundState();
      } else {
        scheduleNextStatePoll(Math.max(1000, nextStatePollDelayMs() - elapsed));
      }
    });
  }
}
function drawChrome() {
  const isDrawLive = !!(S.st?.liveDraw?.active);
  const isAdmin = S.me?.role === 'admin';
  const navTeamId = S.me?.role === 'club' ? (__cliCtx.CLUB_TID || S.me?.teamId || '') : '';
  const navTeamComp = navTeamId ? ((S.st?.teams || []).find((t: any) => t.id === navTeamId)?.comp || '') : '';
  const navComp = ['rpl', 'fnl', '2la_gold', '2la_silver', '2lb_1', '2lb_2', '2lb_3', '2lb_4', 'media', 'media_div2'].includes(navTeamComp) ? navTeamComp : 'rpl';
  const sbActive = !!(S.st?.seasonBreak?.active);
  const showCamps = !!(isAdmin || S.st?.campsTabEnabled || sbActive);
  const campsLabel = sbActive
    ? (S.st.seasonBreak.type === 'winter' ? '❄️ Сборы и турниры' : '☀️ Сборы и турниры')
    : 'Сборы и турниры';

  const links = [
    ['#/', 'Главная', '🏠', 'main', true],
    ['#/table/' + navComp, 'Таблицы', '🏆', 'main', true],
    ['#/fixtures/' + navComp, 'Расписание', '📅', 'main', true],
    ['#/guide', '📘 Новичкам', '📘', 'main', true],
  ];
  // Вкладка жеребьевки появляется у пользователей только когда админ запускает трансляцию
  if (isAdmin || isDrawLive) {
    links.push(['#/draw', isDrawLive ? '🔴 Жеребьёвка LIVE' : '🎲 Жеребьёвка', '🎲', 'main', isDrawLive]);
  }
  if (showCamps) {
    links.push(['#/tournaments', campsLabel, sbActive && S.st.seasonBreak.type === 'winter' ? '❄️' : '🏕️', 'main', sbActive]);
  }
  const wrappedCfg = S.st?.wrappedConfig || null;
  const showWrapped = !!(wrappedCfg?.enabled);
  const wrappedTitles: Record<string, any> = { year: 'Итоги года', winter: 'Итоги зимы', spring: 'Итоги весны', summer: 'Итоги лета', autumn: 'Итоги осени' };
  const wrappedLabel = wrappedTitles[wrappedCfg?.activePeriod] || 'Итоги года';
  links.push(
    ['#/leaders', 'Статистика', '📊', 'extra', false],
    ['#/transfers', 'Трансферы', '🔄', 'extra', false],
    ['#/predictions', 'Прогноз на тур', '🎯', 'extra', true],
    ['#/awards', 'Симпатии', '🏅', 'extra', true],
    ['#/tv', 'ТВ', '📺', 'extra', false],
    ['#/national', 'Сборная', '🇷🇺', 'extra', false],
    ['#/stadiums', 'Стадионы', '🏟️', 'extra', false]
  );
  if (showWrapped) links.push(['#/wrapped', wrappedLabel, '✨', 'extra', true]);
  if (isAdmin) links.push(['#/weather', '🌤️ Погода', '🌤️', 'manage', false]);
  if (S.me?.role === 'club') links.push(['#/club', 'Мой клуб', '⚽', 'manage', true]);
  if (isAdmin) links.push(['#/club', 'Клуб', '⚽', 'manage', false], ['#/admin', 'Админка', '⚙️', 'manage', true]);

  const cur = location.hash || '#/';
  const curSeg = cur.split('/')[1];
  const isActiveLink = (h: any) => {
    const hSeg = h.split('/')[1];
    return !!((curSeg === hSeg || (hSeg === 'leaders' && (curSeg === 'fair-play' || curSeg === 'peoples-rating')) || (hSeg === 'guide' && curSeg === 'regulations')) && (h !== '#/' || cur === '#/' || cur === '#'));
  };

  const navEl = $('#nav');
  if (navEl) {
    const prevScrollLeft = navEl.scrollLeft;
    navEl.innerHTML = links.map(([h, t]: any) => {
      const isLive = h === '#/draw' && isDrawLive;
      const activeClass = isActiveLink(h) ? 'on' : '';
      const liveStyle = isLive ? 'style="color:#fef08a;font-weight:700;background:rgba(239,68,68,0.25);border:1px solid rgba(239,68,68,0.5)"' : '';
      return `<a href="${h}" class="${activeClass}" ${liveStyle}>${t}</a>`;
    }).join('');
    navEl.scrollLeft = prevScrollLeft;
    const activeEl = navEl.querySelector('a.on');
    if (activeEl && navEl.scrollWidth > navEl.clientWidth) {
      const left = activeEl.offsetLeft;
      const right = left + activeEl.offsetWidth;
      if (left < navEl.scrollLeft) {
        navEl.scrollLeft = Math.max(0, left - 12);
      } else if (right > navEl.scrollLeft + navEl.clientWidth) {
        navEl.scrollLeft = right - navEl.clientWidth + 12;
      }
    }
  }

  const displayName = S.me
    ? (S.me.role === 'admin'
        ? 'Администратор'
        : (S.me.teamName || __cliCtx.teamName(S.me.teamId) || 'Клуб'))
    : '';

  const tgMeta = window.__TG_USER__ || (() => {
    const u = window.Telegram?.WebApp?.initDataUnsafe?.user;
    if (!u?.id) return null;
    return {
      tgId: String(u.id),
      displayName: [u.first_name, u.last_name].filter(Boolean).join(' ').trim() || (u.username ? '@' + u.username : 'Зритель'),
      username: u.username || '',
      photoUrl: u.photo_url || ''
    };
  })();

  const tgAva = tgMeta?.photoUrl
    ? `<img src="${e(tgMeta.photoUrl)}" alt="" referrerpolicy="no-referrer" style="width:20px;height:20px;border-radius:50%;object-fit:cover;flex-shrink:0" onerror="this.style.display='none'">`
    : '';

  const userBox = S.me
    ? `<span style="display:inline-flex;align-items:center;gap:6px">${tgAva}<span>${e(displayName)}</span></span><button id="out" title="Выйти из клуба">Выйти</button>`
    : `${tgMeta?.displayName ? `<span class="who-tg" style="display:inline-flex;align-items:center;gap:6px;opacity:.92">${tgAva}<span>${e(tgMeta.displayName)}</span></span>` : ''}<a href="#/login" style="color:#fff;font-weight:600;white-space:nowrap">Войти</a>`;
  $('#who').innerHTML = userBox;

  const btnOut = $('#out');
  if (btnOut) {
    btnOut.onclick = async (ev: any) => {
      ev.preventDefault();
      const oldTok = S.tok;
      S.tok = '';
      S.code = '';
      S.me = null;
      if (S.st) {
        S.st.me = null;
        S.st.clubMatchLocks = [];
      }
      __cliCtx.CLUB_TID = '';
      try {
        localStorage.removeItem('tok');
        localStorage.removeItem('rpl_auth_code');
        localStorage.removeItem('rpl_club_tid');
      } catch (x: any) { }

      drawChrome();
      renderCornerEditTimer();

      if (oldTok) {
        try {
          await fetch('/api/logout', {
            method: 'POST',
            headers: { 'content-type': 'application/json', 'x-token': oldTok },
            body: '{}'
          });
        } catch (e: any) { }
      }

      toast('Вы вышли из системы');
      location.hash = '#/login';
      route();
    };
  }

  const verEl = document.getElementById('app-ver-tag');
  if (verEl) {
    const vStr = 'v' + String(S.st?.version || '1.0.1');
    if (verEl.textContent !== vStr && !verEl.textContent.includes('Сброс')) {
      verEl.textContent = vStr;
      verEl.title = vStr;
    }
  }
}
let PREV_HASH = '#/';
window.addEventListener('hashchange', (ev: any) => {
  const oldUrl = ev.oldURL;
  if (oldUrl && oldUrl.includes('#')) {
    const oldHash = '#' + oldUrl.split('#')[1];
    if (!oldHash.startsWith('#/match/')) {
      PREV_HASH = oldHash;
    }
  }
  drawChrome();
  route();
});
function route() {
  if (S.matchCleanup) { S.matchCleanup(); S.matchCleanup = null; }
  if (S.es) { S.es.close(); S.es = null; }
  const rSeq = ++ROUTE_SEQ;
  __cliCtx.ADMIN_RENDER_SEQ++;
  NT_RENDER_SEQ++;
  CLUB_RENDER_SEQ++;
  const [, page, a, b] = (location.hash || '#/').split('/');
  const app = $('#app');
  scrollTo(0, 0);
  let loaderCancelled = false;
  let obs: any = null;
  const loadingTimer = setTimeout(() => {
    if (!loaderCancelled && rSeq === ROUTE_SEQ && app && app.isConnected) {
      app.innerHTML = '<div class="panel"><div class="empty">Загрузка…</div></div>';
    }
  }, 90);
  const cancelLoader = () => {
    if (loaderCancelled) return;
    loaderCancelled = true;
    clearTimeout(loadingTimer);
    if (obs) obs.disconnect();
  };
  if (app && typeof MutationObserver !== 'undefined') {
    obs = new MutationObserver(() => cancelLoader());
    obs.observe(app, { childList: true });
  }
  const [, rawPage, rawA, rawB, rawC] = (location.hash || '#/').split('?')[0].split('/');
  const hashQuery = new URLSearchParams((location.hash || '').split('?')[1] || '');
  const R: Record<string, any> = { '': pgHome, undefined: pgHome, 'preview-recovery': () => { if (typeof window.__RPL_SHOW_BOOT_RECOVERY__ === 'function') window.__RPL_SHOW_BOOT_RECOVERY__('Превышено время ожидания ответа от сервера.', { preview: true }); }, table: __cliCtx.pgTable, fixtures: __cliCtx.pgFixtures, guide: async (app: any, a: any) => (await ensureGuide() as any).renderGuidePage(app, { e, S, teamName: __cliCtx.teamName, compName, getClubTid: () => __cliCtx.CLUB_TID }, a), tournaments: async (app: any, a: any) => (await ensureCamps() as any).renderPublicTournamentsPage(app, a, { api, act, e, fmtD: __cliCtx.fmtD, teamLogo, teamName: __cliCtx.teamName, toast, getTeams: () => S.st?.teams || [], isAdmin: () => S.me?.role === 'admin' }), match: __cliCtx.pgMatch, draw: __cliCtx.pgDraw, leaders: (app: any, a: any, b: any) => __cliCtx.pgLeaders(app, a, b), transfers: pgTransfers, 'fair-play': (app: any) => __cliCtx.pgLeaders(app, 'fairplay'), predictions: async (app: any) => (await ensureExt() as any).renderPredictionsPage(app), awards: async (app: any) => (await ensureFanAwards() as any).renderFanAwardsPage(app, { api, e, toast, teamLogo, isAdmin: () => S.me?.role === 'admin' }), wrapped: async (app: any) => (await ensureAnalytics() as any).renderWrappedPage(app, { api, e, fmtD: __cliCtx.fmtD, toast, teamLogo, isAdmin: () => S.me?.role === 'admin' }, rawA === 'team' && rawB ? { teamId: decodeURIComponent(rawB), period: hashQuery.get('period') || undefined, year: hashQuery.get('year') || undefined } : rawA === 'tg' && rawB ? { tgId: decodeURIComponent(rawB), period: hashQuery.get('period') || undefined, year: hashQuery.get('year') || undefined } : rawA === 'period' && rawB ? { period: decodeURIComponent(rawB), year: rawC ? decodeURIComponent(rawC) : undefined, teamId: hashQuery.get('team') || undefined } : undefined), tv: async (app: any) => (await ensureMatchTv() as any).renderMatchTvPage(app), national: __cliCtx.pgNational, stadiums: async (app: any, a: any) => (await ensureStadiums() as any).renderStadiumsPage(app, a), 'peoples-rating': (app: any) => __cliCtx.pgLeaders(app, 'peoples'), weather: (app: any, a: any, b: any) => { if (S.me?.role !== 'admin') { location.hash = '#/'; return pgHome(app); } return pgWeather(app); }, regulations: async (app: any) => (await ensureGuide() as any).renderGuidePage(app, { e, S, teamName: __cliCtx.teamName, compName, getClubTid: () => __cliCtx.CLUB_TID }, 'leagues'), club: __cliCtx.pgClub, admin: __cliCtx.pgAdmin, login: pgLogin, team: __cliCtx.pgTeamStats };
  Promise.resolve((R[rawPage] || pgHome)(app, a, b)).catch((x: any) => {
    const errMsg = x?.message || String(x || 'Сбой отрисовки раздела');
    if (rSeq === ROUTE_SEQ && app && app.isConnected) {
      app.innerHTML = `<div class="panel warn">${e(errMsg)}</div>`;
    }
    try {
      window.__RPL_STABILITY__?.reportError({
        type: 'page_crash',
        code: 'ROUTE_CRASH',
        page: '#/' + (rawPage || ''),
        message: errMsg,
        stack: x?.stack || ''
      });
    } catch {}
  }).finally(() => {
    cancelLoader();
  });
}
const fxRow = (f: any, showComp: any = false) => {
  const ti = formatMatchTime(f);
  const sc = f.status === 'scheduled' || f.status === 'queued' || f.status === 'generating' ? (ti.timeStr || '—:—') : `${f.hg}:${f.ag}`;
  const st = f.status === 'live' ? '<span class="tag live">LIVE</span>' : (f.status === 'generating' || f.status === 'queued' ? '<span class="tag">готовится</span>' : '');
  const homeLogo = f.homeLogo || teamLogo(f.home);
  const awayLogo = f.awayLogo || teamLogo(f.away);

  const tooltipText = TIME_MODE === 'game'
    ? `Игровое время: ${ti.fullLabel} (Реальное: ${__cliCtx.fmtD(f.realDate || f.date)} ${f.realTime || f.time || ''} МСК)`
    : `Реальное время: ${ti.fullLabel} (Игровое: ${__cliCtx.fmtD(f.gameDate || f.date)} ${f.gameTime || f.time || ''})`;

  const badgeHtml = TIME_MODE === 'real'
    ? `<span class="time-mode-badge real" title="Реальное время трансляции (1 тур в день)">РЕАЛ</span>`
    : `<span class="time-mode-badge game" title="Игровое футбольное расписание">ИГРА</span>`;

  let compBadgeHtml = '';
  if (showComp === true) {
    const fullTip = e(f.label || (f.comp === 'rpl' && f.round ? `РПЛ · ${f.round}-й тур` : f.comp === 'fnl' && f.round ? `Первая лига · ${f.round}-й тур` : compName(f.comp)));
    if (f.comp === 'rpl') {
      compBadgeHtml = `<span class="tag" title="${fullTip}" style="background:#ecfdf5;color:#065f46;border-color:#a7f3d0;font-size:10px;padding:1px 5px;line-height:1.2;white-space:nowrap">РПЛ</span>`;
    } else if (f.comp === 'fnl') {
      compBadgeHtml = `<span class="tag" title="${fullTip}" style="background:#eff6ff;color:#1e40af;border-color:#bfdbfe;font-size:10px;padding:1px 5px;line-height:1.2;white-space:nowrap">Первая лига</span>`;
    } else if (f.comp === 'cup') {
      const cp = f.cupPath || (Number(f.round) <= 6 ? 'rpl_group' : '');
      const stg = String(f.cupStage || '').toLowerCase();
      const lbl = String(f.label || '').toLowerCase();
      const cupTag = (cp === 'rpl_group' || cp === 'rpl_playoff' || stg.startsWith('rpl_') || lbl.includes('путь рпл') || lbl.includes('пути рпл'))
        ? 'Кубок · РПЛ'
        : (cp === 'regions_qual' || cp === 'regions_playoff' || stg.startsWith('regions_') || lbl.includes('путь регион') || lbl.includes('пути регион') || (!f.cupPath && !f.cupStage && f.qualRound))
          ? 'Кубок · Регионы'
          : (cp === 'superfinal' || stg === 'superfinal' ? 'Суперфинал' : 'Кубок');
      compBadgeHtml = `<span class="tag" title="${fullTip}" style="background:#eff6ff;color:#1d4ed8;border-color:#bfdbfe;font-size:10px;padding:1px 5px;line-height:1.2;white-space:nowrap">${cupTag}</span>`;
    } else if (f.comp === 'supercup') {
      compBadgeHtml = `<span class="tag" title="${fullTip}" style="background:#fef3c7;color:#92400e;border-color:#fde68a;font-size:10px;padding:1px 5px;line-height:1.2;white-space:nowrap">Суперкубок</span>`;
    } else if (f.comp === 'playoff' || f.comp === 'playoff_rpl_fnl') {
      compBadgeHtml = `<span class="tag" title="${fullTip}" style="background:#fef2f2;color:#991b1b;border-color:#fecaca;font-size:10px;padding:1px 5px;line-height:1.2;white-space:nowrap">Стыки</span>`;
    } else if (f.comp === 'friendly_match') {
      compBadgeHtml = `<span class="tag" title="${fullTip}" style="background:#f8fafc;color:#475569;border-color:#cbd5e1;font-size:10px;padding:1px 5px;line-height:1.2;white-space:nowrap">Тов.</span>`;
    } else if (f.comp === 'national') {
      compBadgeHtml = `<span class="tag" title="${fullTip}" style="background:#fef2f2;color:#991b1b;border-color:#fecaca;font-size:10px;padding:1px 5px;line-height:1.2;white-space:nowrap">🇷🇺 Сборная</span>`;
    } else if (f.comp === 'national_u21') {
      compBadgeHtml = `<span class="tag" title="${fullTip}" style="background:#eef2ff;color:#3730a3;border-color:#c7d2fe;font-size:10px;padding:1px 5px;line-height:1.2;white-space:nowrap">🇷🇺 U21</span>`;
    } else {
      compBadgeHtml = `<span class="tag" title="${fullTip}" style="font-size:10px;padding:1px 5px;line-height:1.2;white-space:nowrap">${e(compName(f.comp))}</span>`;
    }
  }

  const rowHref = (f.fixtureId || !f.isNational)
    ? `#/match/${f.fixtureId || f.id}`
    : ((f.isNationalU21 || f.comp === 'national_u21') ? '#/national/u21' : '#/national');

  const motBadge = f.isMatchOfTheTour
    ? `<span class="tag mot" title="${e(f.matchOfTheTourReason || 'Главный матч тура')}">⭐ Матч тура</span>`
    : '';

  return `<a href="${rowHref}" class="fx fxl${f.isMatchOfTheTour ? ' fx-mot' : ''}" title="${tooltipText}${showComp === true && f.label ? ' · ' + e(f.label) : ''}">
  <div class="d">${ti.dateStr}${ti.timeStr ? ' · ' + ti.timeStr : ''} <span style="display:inline-flex;align-items:center;gap:3px;vertical-align:middle">${badgeHtml}${compBadgeHtml}</span></div>
  <div class="t r">
    <span class="t-name">${e(f.homeName)}</span>
    ${homeLogo ? `<img class="t-logo md" src="${homeLogo}" alt="${e(f.homeName)}" loading="lazy" onerror="this.style.display='none'"/>` : ''}
  </div>
  <div class="sc">${sc}</div>
  <div class="t">
    ${awayLogo ? `<img class="t-logo md" src="${awayLogo}" alt="${e(f.awayName)}" loading="lazy" onerror="this.style.display='none'"/>` : ''}
    <span class="t-name">${e(f.awayName)}</span>
  </div>
  <div class="x row" style="justify-content:flex-end;gap:5px">
    ${motBadge}
    ${(f.isClosedFriendly || f.friendlyPrivacy === 'closed') ? '<span class="tag" title="Закрытый товарищеский матч — транслируется только в боте для команд" style="background:#1e293b;color:#f8fafc;border-color:#334155;font-size:10.5px;font-weight:700">🔒 Закрытый</span>' : ''}
    ${f.neutralField && showComp !== true ? '<span class="tag" style="background:#fef3c7;color:#92400e;border-color:#fde047;font-size:10.5px">нейтральное поле</span>' : ''}
    ${f.groupId && showComp !== true ? `<span class="tag" style="background:#f1f5f9;color:#334155;border-color:#cbd5e1;font-size:11px">Группа ${f.groupId}</span>` : ''}
    ${f.weatherShort ? `<span class="tag weather-pill" title="Погода: ${e(f.weather || '')}" style="background:#f0f9ff;color:#0369a1;border-color:#bae6fd;font-size:11px;font-weight:600">${e(f.weatherShort)}</span>` : ''}
    ${f.derby ? '<span class="tag derby">дерби</span>' : ''}
    ${f.rivalry ? '<span class="tag" style="background:#ede9fe;color:#5b21b6;border-color:#c4b5fd">принципиальный</span>' : ''}
    ${st}
    ${f.postponed && f.status !== 'done' ? '<span class="tag" title="Матч перенесён: клубы с уже поданным составом не могут его менять" style="background:#fef3c7;color:#92400e;border-color:#fde68a;font-size:10.5px;font-weight:700">📅 Перенесён</span>' : ''}
    ${f.noRestrictions ? '<span class="tag" title="Администратор снял все ограничения на этот матч (выезд, состав, лимит, дедлайн и др.)" style="background:#ecfeff;color:#0e7490;border-color:#67e8f9;font-size:10.5px;font-weight:700">🔓 Без ограничений</span>' : ''}
    ${f.tech ? `<span class="tag" title="${e(f.note || 'Техническое поражение')}" style="background:#fef2f2;color:#991b1b;border-color:#fca5a5;font-size:10.5px;font-weight:700">ТП</span>` : ''}
    ${f.pen ? `<span class="tag">пен. ${f.pen.hg}:${f.pen.ag}</span>` : ''}
    ${(S.me?.role === 'admin' && (f.fixtureId || !f.isNational)) ? `<button type="button" class="btn alt sm admin-edit-time-btn" data-admin-edit-time="${f.fixtureId || f.id}" title="Изменить дату, время и ограничения этого матча (Администратор)" style="padding:2px 7px;font-size:11px;z-index:2;position:relative" onclick="event.preventDefault();event.stopPropagation();window.openMatchScheduleModal('${f.fixtureId || f.id}')">✏️ Время</button>` : ''}
  </div>
</a>`;
};
function renderTableLegend(comp: any, total: any) {
  if (comp === 'rpl') {
    return `<div class="table-legend">
      <div class="table-legend-item"><span class="table-legend-dot gold"></span><b>1:</b> Чемпион России (золото)</div>
      <div class="table-legend-item"><span class="table-legend-dot playoff"></span><b>13–14:</b> Стыковые матчи с Первой лигой</div>
      <div class="table-legend-item"><span class="table-legend-dot bad"></span><b>15–16:</b> Прямой вылет в Первую лигу</div>
      <a href="#/regulations" style="margin-left:auto;font-weight:600;color:var(--green)">Регламент ротации →</a>
    </div>`;
  }
  if (comp === 'fnl') {
    return `<div class="table-legend">
      <div class="table-legend-item"><span class="table-legend-dot top"></span><b>1–2:</b> Прямой выход в РПЛ (зелёная зона)</div>
      <div class="table-legend-item"><span class="table-legend-dot playoff"></span><b>3–4:</b> Стыковые матчи за выход в РПЛ</div>
      <div class="table-legend-item"><span class="table-legend-dot bad"></span><b>16–18:</b> Вылет во Вторую лигу «А»</div>
      <a href="#/regulations" style="margin-left:auto;font-weight:600;color:var(--green)">Регламент ротации →</a>
    </div>`;
  }
  if (comp === '2la_gold') {
    return `<div class="table-legend">
      <div class="table-legend-item"><span class="table-legend-dot top"></span><b>1–2:</b> Прямой выход в Первую лигу</div>
      <div class="table-legend-item"><span class="table-legend-dot playoff"></span><b>3:</b> Стыковой матч за Первую лигу</div>
      <div class="table-legend-item"><span class="table-legend-dot bad"></span><b>7–10:</b> Ротация в группу «Серебро»</div>
      <a href="#/regulations" style="margin-left:auto;font-weight:600;color:var(--green)">Регламент ротации →</a>
    </div>`;
  }
  if (comp === '2la_silver') {
    return `<div class="table-legend">
      <div class="table-legend-item"><span class="table-legend-dot top"></span><b>1–4:</b> Повышение в группу «Золото»</div>
      <div class="table-legend-item"><span class="table-legend-dot bad"></span><b>7–10:</b> Вылет во Вторую лигу «Б»</div>
      <a href="#/regulations" style="margin-left:auto;font-weight:600;color:var(--green)">Регламент ротации →</a>
    </div>`;
  }
  if (comp && comp.startsWith('2lb')) {
    return `<div class="table-legend">
      <div class="table-legend-item"><span class="table-legend-dot top"></span><b>1:</b> Прямой выход в «Серебро» (дивизион «А»)</div>
      <div class="table-legend-item"><span class="table-legend-dot bad"></span><b>Аутсайдеры:</b> Зона вылета в Третью лигу</div>
      <a href="#/regulations" style="margin-left:auto;font-weight:600;color:var(--green)">Регламент ротации →</a>
    </div>`;
  }
  if (comp === 'media') {
    return `<div class="table-legend">
      <div class="table-legend-item"><span class="table-legend-dot top"></span><b>1–4:</b> 1/2 финала плей-офф MFL</div>
      <div class="table-legend-item"><span class="table-legend-dot playoff"></span><b>5–8:</b> Квалификационные стыки плей-офф</div>
      <a href="#/regulations" style="margin-left:auto;font-weight:600;color:var(--green)">Регламент лиги →</a>
    </div>`;
  }
  return '';
}
const tableHtml = (rows: any, opts: any = {}) => {
  const comp = opts.comp || 'rpl';
  const getZone = (c: any, pos: any, total: any) => {
    if (c === 'rpl') {
      if (pos === 1) return { cls: 'zone-gold', label: 'Чемпион' };
      if (pos >= 15) return { cls: 'zone-bad', label: 'Вылет' };
      if (pos >= 13 && pos <= 14) return { cls: 'zone-playoff', label: 'Стыки' };
    } else if (c === 'fnl') {
      if (pos <= 2) return { cls: 'zone-top', label: 'В РПЛ' };
      if (pos <= 4) return { cls: 'zone-playoff', label: 'Стыки' };
      if (pos >= 16 || (total && pos >= total - 2)) return { cls: 'zone-bad', label: 'Вылет' };
    } else if (c === '2la_gold') {
      if (pos <= 2) return { cls: 'zone-top', label: 'В 1-ю лигу' };
      if (pos === 3) return { cls: 'zone-playoff', label: 'Стыки' };
      if (pos >= 7) return { cls: 'zone-bad', label: 'В Серебро' };
    } else if (c === '2la_silver') {
      if (pos <= 4) return { cls: 'zone-top', label: 'В Золото' };
      if (pos >= 7) return { cls: 'zone-bad', label: 'Во 2-ю лигу Б' };
    } else if (c && c.startsWith('2lb')) {
      if (pos === 1) return { cls: 'zone-top', label: 'В «А»' };
      if (pos >= total) return { cls: 'zone-bad', label: '3-я лига' };
    } else if (c === 'media') {
      if (pos <= 4) return { cls: 'zone-top', label: '1/2 финала' };
      if (pos <= 8) return { cls: 'zone-playoff', label: 'Стыки' };
    }
    return { cls: '', label: '' };
  };

  const rowsHtml = rows.map((r: any) => {
    const logo = r.logo || teamLogo(r.id);
    const z = r.zone ? { cls: r.zone, label: r.zoneLabel } : getZone(comp, r.pos, rows.length);
    let normCls = z.cls || '';
    if (normCls === 'zone-champion') normCls = 'zone-gold';
    if (normCls === 'zone-promotion') normCls = 'zone-top';
    if (normCls === 'zone-relegation') normCls = 'zone-bad';
    return `<tr class="${normCls}">
    <td class="l">
      <div class="t-cell team-clickable" data-open-team-stats="${r.id}" title="${z.label ? e(z.label) + ' · ' : ''}Посмотреть статистику команды и игроков">
        <span class="pos">${r.pos}</span>
        ${logo ? `<img class="t-logo" src="${logo}" alt="${e(r.name)}" loading="lazy" onerror="this.style.display='none'"/>` : ''}
        <span>${e(r.name)}</span>
      </div>
    </td>
    <td>${r.p}</td><td>${r.w}</td><td>${r.d}</td><td>${r.l}</td><td>${r.gf}–${r.ga}</td><td>${r.gd > 0 ? '+' : ''}${r.gd}</td><td><b>${r.pts}</b></td><td class="l muted">${e(r.form)}</td></tr>`;
  }).join('');

  return `<div class="scroll-hint"><span>👉 Прокручивайте таблицу вправо</span></div><div class="wrap"><table><thead><tr><th class="l">Команда</th><th>И</th><th>В</th><th>Н</th><th>П</th><th>Мячи</th><th>РМ</th><th>О</th><th class="l">Форма</th></tr></thead><tbody>${rowsHtml}</tbody></table></div>${opts.compact ? '' : renderTableLegend(comp, rows.length)}`;
};
async function pgLogin(app?: any) {
  app.innerHTML = '';
  const wrap = document.createElement('div');
  wrap.className = 'login-wrap';

  const card = document.createElement('form');
  card.className = 'login-card';

  const currentWho = S.me ? (S.me.role === 'admin' ? 'Администратор' : (S.me.teamName || __cliCtx.teamName(S.me.teamId) || 'Клуб')) : null;
  const tgLoginUser = window.__TG_USER__ || (() => {
    const u = window.Telegram?.WebApp?.initDataUnsafe?.user;
    if (!u?.id) return null;
    return {
      tgId: String(u.id),
      displayName: [u.first_name, u.last_name].filter(Boolean).join(' ').trim() || (u.username ? '@' + u.username : 'Зритель'),
      username: u.username || '',
      photoUrl: u.photo_url || ''
    };
  })();

  const head = document.createElement('div');
  head.style.cssText = 'text-align:center;margin-bottom:20px';
  head.innerHTML = `<div style="display:inline-flex;align-items:center;gap:6px;background:#ecfdf5;color:#065f46;font-weight:700;font-size:12px;letter-spacing:0.08em;padding:5px 12px;border-radius:999px;margin-bottom:12px">⚽ ВИРТ РПЛ</div>
    <h1 style="margin:0 0 6px;font-size:24px;font-weight:700;color:#0f172a">Вход в систему</h1>
    <p class="muted small" style="margin:0">Введите персональный код клуба или администратора</p>
    ${tgLoginUser ? `
      <div style="margin-top:12px;background:#eff6ff;border:1px solid #bfdbfe;padding:10px 12px;border-radius:10px;text-align:left;display:flex;align-items:center;gap:10px">
        ${tgLoginUser.photoUrl
          ? `<img src="${e(tgLoginUser.photoUrl)}" alt="" referrerpolicy="no-referrer" style="width:38px;height:38px;border-radius:10px;object-fit:cover;flex-shrink:0" onerror="this.style.display='none'">`
          : `<div style="width:38px;height:38px;border-radius:10px;background:#075985;color:#fff;display:flex;align-items:center;justify-content:center;font-weight:700;flex-shrink:0">${e((tgLoginUser.displayName || 'Т').slice(0, 1))}</div>`}
        <div style="min-width:0;flex:1">
          <div style="font-weight:700;color:#1e3a8a;font-size:13.5px">Telegram: ${e(tgLoginUser.displayName)} ${tgLoginUser.username ? `(@${e(tgLoginUser.username)})` : ''}</div>
          <div class="small muted" style="font-size:11.5px;line-height:1.35">Имя и аватар Telegram автоматически сохраняются и отображаются в таблице лидеров прогнозов.</div>
        </div>
      </div>
    ` : ''}
    ${currentWho ? `
      <div style="margin-top:14px;background:#f0fdf4;border:1px solid #bbf7d0;padding:10px 14px;border-radius:10px;text-align:left;display:flex;align-items:center;justify-content:space-between;gap:8px">
        <div>
          <div class="small muted" style="font-size:11.5px">Текущая сессия:</div>
          <div style="font-weight:700;color:#166534;font-size:14px">🟢 ${e(currentWho)}</div>
        </div>
        <button type="button" id="login_reset_btn" class="btn alt sm" style="font-size:12px;padding:4px 10px">Сменить / Выйти</button>
      </div>
    ` : ''}`;

  const lbl = document.createElement('label');
  lbl.htmlFor = 'code';
  lbl.textContent = 'Код доступа';
  lbl.style.cssText = 'display:block;font-size:13px;font-weight:600;color:#334155;margin-bottom:6px';

  const inp = document.createElement('input');
  inp.id = 'code';
  inp.name = 'code';
  inp.type = 'text';
  inp.placeholder = 'XXXX-XXXX';
  inp.autocomplete = 'off';
  inp.style.cssText = 'display:block;width:100%;font-family:ui-monospace,Consolas,monospace;font-size:18px;letter-spacing:0.14em;text-align:center;padding:12px 14px;border-radius:10px;border:1.5px solid #cbd5e1;background:#f8fafc;color:#0f172a;caret-color:#1b5c3f';

  const btn = document.createElement('button');
  btn.id = 'go';
  btn.type = 'submit';
  btn.className = 'btn';
  btn.textContent = 'Войти в клуб';
  btn.style.cssText = 'width:100%;margin-top:16px;padding:12px 16px;font-size:15px;font-weight:600;border-radius:10px;justify-content:center;text-align:center';

  const foot = document.createElement('p');
  foot.className = 'muted small';
  foot.textContent = 'Код доступа выдаётся администратором лиги. При вводе другого кода сессия переключается на выбранный клуб.';
  foot.style.cssText = 'text-align:center;margin:16px 0 0;font-size:12px';

  card.append(head, lbl, inp, btn, foot);
  const guideCard = document.createElement('div');
  guideCard.className = 'login-guide-card';
  guideCard.innerHTML = `
    <div style="font-weight:700;font-size:14px;color:var(--deep)">Впервые в симуляторе и нет кода клуба?</div>
    <div class="small muted" style="line-height:1.45">
      Вы можете играть как болельщик и прогнозист без кода: делать прогнозы на тур, голосовать в «Симпатиях» и смотреть LIVE-матчи. А если вы уже получили клуб — откройте инструкцию по первым шагам и дедлайнам.
    </div>
    <div class="row" style="gap:8px;margin-top:4px;flex-wrap:wrap">
      <a href="#/guide" class="btn alt sm">📘 Инструкция для новичков</a>
      <a href="#/predictions" class="btn alt sm">🎯 Прогноз на тур</a>
    </div>
  `;
  wrap.append(card, guideCard);
  app.appendChild(wrap);

  const resetBtn: any = card.querySelector('#login_reset_btn');
  if (resetBtn) {
    resetBtn.onclick = async () => {
      const oldTok = S.tok;
      S.tok = '';
      S.code = '';
      S.me = null;
      if (S.st) {
        S.st.me = null;
        S.st.clubMatchLocks = [];
      }
      __cliCtx.CLUB_TID = '';
      try {
        localStorage.removeItem('tok');
        localStorage.removeItem('rpl_auth_code');
        localStorage.removeItem('rpl_club_tid');
      } catch (e: any) {}
      drawChrome();
      renderCornerEditTimer();
      if (oldTok) {
        try {
          await fetch('/api/logout', {
            method: 'POST',
            headers: { 'content-type': 'application/json', 'x-token': oldTok },
            body: '{}'
          });
        } catch (e: any) {}
      }
      toast('Сессия сброшена');
      pgLogin(app);
    };
  }

  card.addEventListener('submit', async (ev: any) => {
    ev.preventDefault();
    const enteredCode = inp.value.trim();
    if (!enteredCode) return toast('Введите код клуба', true);

    btn.disabled = true;
    btn.textContent = 'Проверка кода…';

    // Очищаем старые данные сессии перед авторизацией
    const prevToken = S.tok;
    S.tok = '';
    S.code = '';
    S.me = null;
    if (S.st) {
      S.st.me = null;
      S.st.clubMatchLocks = [];
    }
    __cliCtx.CLUB_TID = '';
    renderCornerEditTimer();
    try {
      localStorage.removeItem('tok');
      localStorage.removeItem('rpl_auth_code');
      localStorage.removeItem('rpl_club_tid');
    } catch (e: any) {}

    let r: any;
    try {
      r = await api('/login', { code: enteredCode });
    } catch (loginErr: any) {
      btn.disabled = false;
      btn.textContent = 'Войти в клуб';
      return toast(loginErr.message || 'Ошибка входа по коду', true);
    }

    if (!r || !r.token) {
      btn.disabled = false;
      btn.textContent = 'Войти в клуб';
      return toast('Не удалось войти по коду', true);
    }

    // Сохраняем новые реквизиты авторизованного клуба
    S.tok = r.token;
    S.code = r.code || enteredCode;
    const finalTeamName = r.teamName || (r.team?.name) || (r.teamId ? __cliCtx.teamName(r.teamId) : null);
    S.me = {
      role: r.role,
      teamId: r.teamId || null,
      teamName: finalTeamName
    };
    if (r.teamId) {
      __cliCtx.CLUB_TID = r.teamId;
    }

    try {
      localStorage.setItem('tok', r.token);
      localStorage.setItem('rpl_auth_code', S.code);
      if (r.teamId) localStorage.setItem('rpl_club_tid', r.teamId);
    } catch (x: any) {}

    if (S.st) {
      S.st.me = { ...S.me };
    }

    // Моментально обновляем шапку, чтобы отобразился верный клуб
    drawChrome();

    // Запрашиваем актуальный state с новым токеном
    try {
      const freshState = await api(getStateApiUrl());
      if (freshState) {
        S.st = freshState;
        // Личность берём из ответа /login, а не из state: state нужен только для данных
        S.st.me = { ...S.me };
      }
    } catch (x: any) {
      console.warn('Обновление state после логина:', x);
    }

    drawChrome();
    announceNewClubNotifications(S.st?.clubNotifications);
    renderCornerEditTimer();

    // Обновляем связь Telegram с клубом после входа
    try {
      const wa = window.Telegram?.WebApp;
      if (wa?.initDataUnsafe?.user?.id || (wa?.initData && wa.initData.includes('user='))) {
        const authRes = await api('/auth/telegram', { initData: wa?.initData || '', user: wa?.initDataUnsafe?.user || null });
        if (authRes?.telegramUser) {
          window.__TG_USER__ = { ...authRes.telegramUser, linkedTeamId: authRes.linkedTeamId || null };
          drawChrome();
        }
      }
    } catch {}

    // Проверяем задания Flyer для вошедшего пользователя/клуба (с учётом 4-часового перерыва)
    try {
      const ext = await ensureExt();
      if (ext && typeof ext.ensureFlyeroStartupGate === 'function') {
        await ext.ensureFlyeroStartupGate();
      }
    } catch {}

    toast(`Вход выполнен: ${S.me.role === 'admin' ? 'Администратор' : S.me.teamName || 'Клуб'}`);
    const target = r.role === 'admin' ? '#/admin' : '#/club';
    if (location.hash === target) route();
    else location.hash = target;
  });
}
async function pgHome(app?: any) {
  const rSeq = ROUTE_SEQ;
  const myTeamId = S.me?.role === 'club' ? (__cliCtx.CLUB_TID || S.me?.teamId || '') : '';
  const myTeam = myTeamId ? (S.st?.teams || []).find((t: any) => t.id === myTeamId) : null;
  let myComp = myTeam?.comp || '';
  const tableCompFor = (c: any) => c === 'fnl' ? 'fnl' : (c === 'rpl' ? 'rpl' : (['2la_gold', '2la_silver', '2lb_1', '2lb_2', '2lb_3', '2lb_4', 'media', 'media_div2'].includes(c) ? c : 'rpl'));
  let resolvedTableComp = tableCompFor(myComp);

  const homeComps = ['rpl', 'fnl', 'cup', 'friendly_match', 'national', 'national_u21'];
  if (myComp && !homeComps.includes(myComp)) homeComps.push(myComp);
  const homeFxUrl = '/fixtures?compact=1&comps=' + encodeURIComponent(homeComps.join(',')) + (myTeamId ? '&includeTeam=' + encodeURIComponent(myTeamId) : '');
  const [rawFx, rawTbInitial, ntMain, ntU21] = await Promise.all([
    api(homeFxUrl).catch(() => []),
    api('/table/' + resolvedTableComp).catch(() => []),
    api('/national').catch(() => null),
    api('/national?team=u21').catch(() => null)
  ]);
  if (rSeq !== ROUTE_SEQ || !app.isConnected) return;
  const allFx = Array.isArray(rawFx) ? rawFx : [];
  if (myTeamId && !myComp) {
    myComp = allFx.find((f: any) => (f.comp === 'rpl' || f.comp === 'fnl') && (f.home === myTeamId || f.away === myTeamId))?.comp || '';
  }
  const nextTableComp = tableCompFor(myComp);
  let rawTb = rawTbInitial;
  if (nextTableComp !== resolvedTableComp) {
    resolvedTableComp = nextTableComp;
    rawTb = await api('/table/' + resolvedTableComp).catch(() => []);
    if (rSeq !== ROUTE_SEQ || !app.isConnected) return;
  }
  const tb = Array.isArray(rawTb) ? rawTb : [];
  const rplTeamIds = new Set([
    ...((S.st?.teams || []).filter((t: any) => t.comp === 'rpl').map((t: any) => t.id)),
    ...(resolvedTableComp === 'rpl' ? tb.map((r: any) => r.id).filter(Boolean) : [])
  ]);
  if (myTeamId && !myComp && rplTeamIds.has(myTeamId)) {
    myComp = 'rpl';
  }
  const seenHomeIds = new Set(allFx.map((f: any) => f.id));
  const ntFixtures = [
    ...((ntMain?.current?.matches || []).map((m: any) => mapNationalMatchToFixture(m, 'main', ntMain?.current?.title || ''))),
    ...((ntU21?.current?.matches || []).map((m: any) => mapNationalMatchToFixture(m, 'u21', ntU21?.current?.title || '')))
  ].filter((f: any) => !seenHomeIds.has(f.id));
  const fx = [
    ...allFx.filter((f: any) => f.comp === 'rpl' || f.comp === 'fnl' || f.comp === 'cup' || f.comp === 'friendly_match' || f.comp === 'national' || f.comp === 'national_u21' || rplTeamIds.has(f.home) || rplTeamIds.has(f.away)),
    ...ntFixtures
  ];
  const isCupRplPath = (f: any) => {
    if (!f || f.comp !== 'cup') return false;
    if (f.cupPath === 'rpl_group' || f.cupPath === 'rpl_playoff') return true;
    const stg = String(f.cupStage || '').toLowerCase();
    if (stg.startsWith('rpl_')) return true;
    const lbl = String(f.label || '').toLowerCase();
    return lbl.includes('путь рпл') || lbl.includes('пути рпл');
  };
  const isCupRegionsPath = (f: any) => {
    if (!f || f.comp !== 'cup') return false;
    if (f.cupPath === 'regions_qual' || f.cupPath === 'regions_playoff') return true;
    const stg = String(f.cupStage || '').toLowerCase();
    if (stg.startsWith('regions_')) return true;
    const lbl = String(f.label || '').toLowerCase();
    if (lbl.includes('путь регион') || lbl.includes('пути регион')) return true;
    return !f.cupPath && !f.cupStage && !!f.qualRound;
  };

  const isNatFx = (f: any) => f && (f.comp === 'national' || f.comp === 'national_u21');
  const natPool = [
    ...allFx.filter(isNatFx),
    ...ntFixtures
  ];

  let leagueFx = fx;
  let leagueScopeTag = '';
  if (myComp === 'rpl') {
    leagueFx = [...allFx.filter((f: any) => f.comp === 'rpl' || isCupRplPath(f)), ...natPool];
    leagueScopeTag = 'РПЛ и Кубок (Путь РПЛ)';
  } else if (myComp === 'fnl') {
    leagueFx = [...allFx.filter((f: any) => f.comp === 'fnl' || isCupRegionsPath(f)), ...natPool];
    leagueScopeTag = 'ФНЛ и Кубок (Путь регионов)';
  } else if (myTeamId && myComp) {
    leagueFx = [...allFx.filter((f: any) => f.comp === myComp || isCupRegionsPath(f)), ...natPool];
    leagueScopeTag = compName(myComp);
  }

  const fxRealTs = (f: any) => {
    if (Number.isFinite(f?.realStartAt)) return f.realStartAt;
    const rd = String(f?.realDate || f?.date || '').trim();
    const rt = String(f?.realTime || f?.time || '12:00').trim();
    const m = rt.match(/^(\d{1,2}):(\d{2})/);
    const hhmm = m ? `${m[1].padStart(2, '0')}:${m[2]}` : '12:00';
    const ts = Date.parse(`${rd}T${hhmm}:00+03:00`);
    return Number.isFinite(ts) ? ts : 0;
  };
  const nowMs = Date.now();
  const upcomingGraceMs = 15 * 60 * 1000;
  const live = fx.filter((f: any) => f.status === 'live');
  const sortUpcoming = (a: any, b: any) => {
    const ta = fxRealTs(a), tb = fxRealTs(b);
    const aFuture = ta >= nowMs - upcomingGraceMs;
    const bFuture = tb >= nowMs - upcomingGraceMs;
    if (aFuture !== bFuture) return aFuture ? -1 : 1;
    if (aFuture) return ta - tb || String((a.date || '') + (a.time || '')).localeCompare(String((b.date || '') + (b.time || '')));
    return tb - ta || String((a.date || '') + (a.time || '')).localeCompare(String((b.date || '') + (b.time || '')));
  };
  const isUpcomingStatus = (f: any) => f.status === 'scheduled' || f.status === 'queued' || f.status === 'generating';
  const teamNext = myTeamId
    ? allFx
        .filter((f: any) => (f.home === myTeamId || f.away === myTeamId) && isUpcomingStatus(f))
        .sort(sortUpcoming)
        .slice(0, 3)
    : [];
  const nextRegular = leagueFx
    .filter((f: any) => !isNatFx(f) && isUpcomingStatus(f))
    .sort(sortUpcoming)
    .slice(0, 3);
  const nextNational = natPool
    .filter(isUpcomingStatus)
    .sort(sortUpcoming)
    .slice(0, 4);
  const nextSeen = new Set();
  const next = [...nextRegular, ...nextNational]
    .filter((f: any) => {
      if (!f?.id || nextSeen.has(f.id)) return false;
      nextSeen.add(f.id);
      return true;
    })
    .sort(sortUpcoming)
    .slice(0, 3);

  const last = leagueFx
    .filter((f: any) => f.status === 'done')
    .sort((a: any, b: any) => fxRealTs(b) - fxRealTs(a) || String((b.date || '') + (b.time || '')).localeCompare(String((a.date || '') + (a.time || ''))))
    .slice(0, 3);

  const tableTitle = resolvedTableComp === 'fnl'
    ? 'Таблица ФНЛ (Первая лига)'
    : resolvedTableComp === 'rpl'
      ? 'Таблица РПЛ'
      : `Таблица · ${compName(resolvedTableComp)}`;
  const tableLogoUrl = compLogo(resolvedTableComp) || '/logos/leagues/rpl.svg';

  app.innerHTML = `<h1>Сезон ${e(S.st?.season || '2026/27')}</h1>
  <div id="home_welcome_slot"></div>

  ${live.length ? `<div class="panel"><h3><span class="live-dot"></span>Сейчас идут</h3>${live.map((f: any) => fxRow(f, true)).join('')}</div>` : ''}
  <div class="grid g2">
    <div>
      ${myTeamId ? `<div class="panel"><h3>Ближайшие матчи команды${myTeam?.name ? ` <span class="tag" style="margin-left:6px;font-weight:600;vertical-align:middle">${e(myTeam.name)}</span>` : ''}</h3>${teamNext.length ? teamNext.map((f: any) => fxRow(f, true)).join('') : '<div class="empty">У команды пока нет ближайших матчей.</div>'}</div>` : ''}
      <div class="panel"><h3>Ближайшие матчи${leagueScopeTag ? ` <span class="tag" style="margin-left:6px;font-weight:600;vertical-align:middle">${e(leagueScopeTag)}</span>` : ''}</h3>${next.length ? next.map((f: any) => fxRow(f, true)).join('') : '<div class="empty">Расписание ещё не создано или сезон завершён.</div>'}</div>
      <div class="panel"><h3>Последние результаты${leagueScopeTag ? ` <span class="tag" style="margin-left:6px;font-weight:600;vertical-align:middle">${e(leagueScopeTag)}</span>` : ''}</h3>${last.length ? last.map((f: any) => fxRow(f, true)).join('') : '<div class="empty">Матчей пока не было.</div>'}</div>
    </div>
    <div class="panel">
      <div style="display:flex;align-items:center;gap:10px;margin-bottom:12px;">
        <img src="${tableLogoUrl}" alt="${e(tableTitle)}" style="width:26px;height:26px;object-fit:contain;filter:drop-shadow(0 1px 3px rgba(0,0,0,0.15));"/>
        <h3 style="margin:0;">${e(tableTitle)}</h3>
      </div>
      ${tb.some((r: any) => r.p) || tb.length ? tableHtml(tb, { comp: resolvedTableComp }) : '<div class="empty">Нет команд</div>'}
      <p class="small" style="margin-top:12px"><a href="#/table/${e(resolvedTableComp)}">Все турнирные таблицы с эмблемами лиг →</a></p>
    </div>
  </div>`;

  const welcomeSlot = app.querySelector('#home_welcome_slot');
  if (welcomeSlot) {
    ensureGuide()
      .then((mod: any) => {
        if (rSeq === ROUTE_SEQ && welcomeSlot.isConnected) {
          mod.renderHomeWelcomeBanner(welcomeSlot, { e, S, teamName: __cliCtx.teamName, compName, getClubTid: () => __cliCtx.CLUB_TID });
        }
      })
      .catch(() => {});
  }
}
function renderCompTabs(curComp: any, prefix: any = 'table') {
  const groups = [
    { id: 'rpl', name: 'РПЛ', compId: 'rpl', logo: '/logos/leagues/rpl.svg' },
    { id: 'cup', name: 'Кубок России', compId: 'cup', logo: '/logos/leagues/cup.svg' },
    { id: 'fnl', name: 'Первая лига', compId: 'fnl', logo: '/logos/leagues/fnl.svg' },
    { id: 'supercup', name: 'Суперкубок', compId: 'supercup', logo: '/logos/leagues/supercup.svg' },
    { id: '2la', name: 'Вторая лига «А»', compId: '2la_gold', logo: '/logos/leagues/2la.svg', children: [
      { id: '2la_gold', name: '🥇 Группа «Золото»' },
      { id: '2la_silver', name: '🥈 Группа «Серебро»' }
    ]},
    { id: '2lb', name: 'Вторая лига «Б»', compId: '2lb_1', logo: '/logos/leagues/2lb.svg', children: [
      { id: '2lb_1', name: 'Группа 1 · Юг' },
      { id: '2lb_2', name: 'Группа 2 · Запад' },
      { id: '2lb_3', name: 'Группа 3 · Центр' },
      { id: '2lb_4', name: 'Группа 4 · Урал' }
    ]},
    { id: 'media', name: 'Медиалига', compId: 'media', logo: '/logos/leagues/media.svg', children: [
      { id: 'media', name: 'Winline МФЛ' },
      { id: 'media_div2', name: 'Второй дивизион' },
      { id: 'media_cup', name: 'Winline Кубок Лиги' }
    ]},
    ...(prefix === 'fixtures' ? [
      { id: 'friendly_match', name: 'Товарищеские', compId: 'friendly_match', logo: '/logos/leagues/cup.svg' },
      { id: 'national', name: 'Сборная', compId: 'national', logo: curComp === 'national_u21' ? '/logos/russia-u21.svg' : '/logos/russia.svg', children: [
        { id: 'national', name: '🇷🇺 Основная сборная' },
        { id: 'national_u21', name: '⚡ Сборная U21' }
      ]}
    ] : [])
  ];

  const activeGroup = groups.find((g: any) => g.compId === curComp || g.children?.some((c: any) => c.id === curComp)) || groups[0];

  let html = `<div class="tabs">${groups.map((g: any) => {
    const isAct = g.id === activeGroup.id;
    return `<button class="${isAct ? 'on' : ''}" data-nav="${g.compId}"><img src="${g.logo}" alt="" class="tab-comp-icon"/><span>${e(g.name)}</span></button>`;
  }).join('')}</div>`;

  if (activeGroup.children) {
    html += `<div class="tabs sub-tabs" style="margin-top:-6px;margin-bottom:14px;background:var(--soft);padding:6px 8px;border-radius:8px;">${activeGroup.children.map((c: any) => {
      const isAct = c.id === curComp;
      return `<button class="${isAct ? 'on' : ''}" style="font-size:13px;padding:4px 10px;border-bottom-width:2px;" data-nav="${c.id}">${e(c.name)}</button>`;
    }).join('')}</div>`;
  }

  return html;
}
let CUP_TAB = 'groups'; 
const EVI = { goal: '⚽', own_goal: '⚽', yellow: '🟨', red: '🟥', injury: '🚑', penalty: '🎯', pen_shootout_start: '🥅', pen_shootout_goal: '✅', pen_shootout_save: '🧤', pen_shootout_miss: '❌', var: '📺', ref_error: '🧑‍⚖️', halftime: '⏸', fulltime: '🏁', highlight: '🔥', incident: '❗', save: '🧤', post: '🥅', sub: '🔁', corner: '🚩', foul: '✋', shot: '💥', miss: '↗', tackle: '🛡', kickoff: '▶', offside: '🚫', freekick: '🎯', possession: '·', pass: '·', dribble: '·', duel: '·', commentator_intro: '🎙', tactical_note: '📋', stat_display: '📊', fact: '📖', crowd: '📣', lineup: '📃', walkout: '🚶', anthem: '🎶', coin_toss: '🪙', photo: '📸', warmup: '🏃', kickoff_buildup: '⏳', kit_issue: '👕', verbal_warning: '☝️', cooling_break: '💧' };
let REG_TAB: any = 'all';
async function pgRegulations(app?: any, reqTab?: any) {
  if (reqTab) REG_TAB = reqTab;

  const tabs = [
    { id: 'all', name: 'Все лиги' },
    { id: 'rpl_fnl', name: 'РПЛ ⇄ 1-я лига' },
    { id: 'fnl_2la', name: '1-я лига ⇄ 2-я «А»' },
    { id: '2la_rot', name: '2-я «А» (Золото ⇄ Серебро)' },
    { id: '2la_2lb', name: '2-я «А» ⇄ «Б»' },
    { id: '2lb_3l', name: '2-я «Б» ⇄ 3-я лига' },
    { id: 'media', name: 'Медиалига (MFL)' }
  ];

  const cards = [
    {
      id: 'rpl_fnl',
      title: '🚪 РПЛ ⇄ Первая лига (Система «осень-весна»)',
      sub: '1-й уровень ⇄ 2-й уровень · Сезон: июль—май',
      logos: ['/logos/leagues/rpl.svg', '/logos/leagues/fnl.svg'],
      badge: 'Высший эшелон',
      steps: [
        {
          icon: '🔻',
          title: 'Прямой вылет из РПЛ',
          desc: 'Команды, занявшие <b>15-е и 16-е места</b> в РПЛ, напрямую вылетают в Первую лигу на следующий сезон.'
        },
        {
          icon: '🔺',
          title: 'Прямой выход из Первой лиги',
          desc: 'Две лучшие команды Первой лиги (<b>1-е и 2-е места</b>) напрямую поднимаются в Российскую Премьер-Лигу.'
        },
        {
          icon: '⚔️',
          title: 'Переходные стыковые матчи (стыки)',
          desc: 'Стыки играются парами крест-накрест: <b>13-е место РПЛ против 4-го места Первой лиги</b> и <b>14-е место РПЛ против 3-го места Первой лиги</b>.'
        },
        {
          icon: '📋',
          title: 'Формат стыковых игр',
          desc: 'Двухматчевые противостояния. <b>1-й матч</b> проводится на поле команды Первой лиги, <b>2-й (ответный) матч</b> — на поле команды РПЛ. В случае ничейного суммарного счёта по сумме двух встреч назначается <b>дополнительное время (2 тайма по 15 минут)</b>, а затем при необходимости — <b>серия пенальти</b>. <i>Важно: правило выездного гола не применяется!</i>'
        }
      ]
    },
    {
      id: 'fnl_2la',
      title: '🔄 Первая лига ⇄ Вторая лига «А» (Группа «Золото»)',
      sub: '2-й уровень ⇄ 3-й уровень · Летний переход',
      logos: ['/logos/leagues/fnl.svg', '/logos/leagues/2la.svg'],
      badge: 'Профессиональный стык',
      steps: [
        {
          icon: '🔻',
          title: 'Вылет из Первой лиги',
          desc: 'По итогам сезона из Первой лиги выбывают команды, занявшие <b>17-е и 18-е места</b>, опускаясь в группу «Золото» Второй лиги дивизиона «А».'
        },
        {
          icon: '🔺',
          title: 'Прямой выход из группы «Золото»',
          desc: 'Команды, занявшие <b>1-е и 2-е места</b> по итогам весеннего этапа группы «Золото», напрямую получают путёвки в Первую лигу.'
        },
        {
          icon: '⚔️',
          title: 'Стыковые матчи за повышение / 3-я путёвка',
          desc: '<b>3-е место весеннего этапа</b> играет стыковой матч с победителем осеннего этапа группы «Золото». Если победитель осени уже занял 1-е или 2-е место весной, 3-я команда поднимается в Первую лигу напрямую без стыков.'
        }
      ]
    },
    {
      id: '2la_rot',
      title: '🥇🥈 Вторая лига «А»: группа «Золото» ⇄ группа «Серебро»',
      sub: 'Внутренняя ротация каждые полгода! · 40% состава групп обновляется каждые 6 месяцев',
      logos: ['/logos/leagues/2la.svg'],
      badge: 'Уникальная система РФС',
      steps: [
        {
          icon: '🔄',
          title: 'Полугодичные этапы (Осень и Весна)',
          desc: 'Дивизион «А» разделён на 2 группы по 10 команд. Сезон разбит на два автономных турнира: осенний (июль—ноябрь) и весенний (март—июнь).'
        },
        {
          icon: '🔻',
          title: 'Понижение из «Золота» в «Серебро»',
          desc: 'Каждые полгода <b>4 худшие команды</b> группы «Золото» (<b>7, 8, 9 и 10 места</b>) опускаются в группу «Серебро».'
        },
        {
          icon: '🔺',
          title: 'Повышение из «Серебра» в «Золото»',
          desc: 'Каждые полгода <b>4 лучшие команды</b> группы «Серебро» (<b>1, 2, 3 и 4 места</b>) поднимаются в группу «Золото».'
        },
        {
          icon: '⚖️',
          title: 'Сохранение прописки',
          desc: 'Команды, занявшие <b>4, 5 и 6 места</b> в «Золоте», и <b>5 и 6 места</b> в «Серебре», сохраняют своё участие в тех же группах на следующий полугодичный этап.'
        }
      ]
    },
    {
      id: '2la_2lb',
      title: '🥈🥉 Вторая лига «А» («Серебро») ⇄ Вторая лига «Б»',
      sub: '3-й уровень ⇄ 4-й уровень · Синхронизация разных систем календаря',
      logos: ['/logos/leagues/2la.svg', '/logos/leagues/2lb.svg'],
      badge: 'Годовой обмен без стыков',
      steps: [
        {
          icon: '📅',
          title: 'Календарное различие дивизионов',
          desc: 'Дивизион «А» играет по системе «осень-весна», тогда как Дивизион «Б» проводит первенство по классической системе <b>«весна-осень»</b> (март—ноябрь).'
        },
        {
          icon: '🔻',
          title: 'Вылет из дивизиона «А»',
          desc: 'По итогам <b>весеннего этапа</b> группы «Серебро» <b>4 худшие команды (7, 8, 9 и 10 места)</b> покидают дивизион «А» и выбывают во Вторую лигу «Б».'
        },
        {
          icon: '🔺',
          title: 'Прямой выход победителей групп дивизиона «Б»',
          desc: '<b>4 победителя</b> географических групп Второй лиги «Б» (<b>1-е места</b> Группы 1 «Юг», Группы 2 «Запад», Группы 3 «Центр» и Группы 4 «Урал-Сибирь») <b>напрямую поднимаются</b> в группу «Серебро» дивизиона «А». <b>Стыковые матчи не проводятся</b>.'
        }
      ]
    },
    {
      id: '2lb_3l',
      title: '🏟️ Вторая лига «Б» ⇄ Третья лига (Любительский футбол / КФК)',
      sub: '4-й уровень ⇄ 5-й уровень (Профессионалы ⇄ Любители)',
      logos: ['/logos/leagues/2lb.svg'],
      badge: 'Профессиональный статус',
      steps: [
        {
          icon: '🔻',
          title: 'Вылет в любительские соревнования',
          desc: 'Команды, занявшие последние места в группах дивизиона «Б», либо не прошедшие процедуру лицензирования РФС на следующий сезон, утрачивают профессиональный статус и выбывают в <b>Третью лигу</b> (региональные МРО).'
        },
        {
          icon: '🔺',
          title: 'Выход любительских клубов в профи',
          desc: 'Победители зональных первенств Третьей лиги и финалисты Кубка среди любительских команд получают право подать заявку и пройти лицензирование РФС для вступления во Вторую лигу «Б».'
        }
      ]
    },
    {
      id: 'media',
      title: '🔥 Winline Медийная Футбольная Лига (MFL)',
      sub: 'Медийный футбол · 16 медиаклубов',
      logos: ['/logos/leagues/media.svg'],
      badge: 'Медийный регламент',
      steps: [
        {
          icon: '⏱️',
          title: 'Чистое игровое время',
          desc: 'Матчи состоят из 2 таймов по 25 минут чистого игрового времени (секундомер останавливается при паузах).'
        },
        {
          icon: '🔴',
          title: 'Специальные правила MFL',
          desc: 'Красный мяч (гол засчитывается за 2 очка при ударе во время действия бонуса), буллиталити (комбинация буллита и пенальти) вместо классических послематчевых 11-метровых.'
        },
        {
          icon: '🏆',
          title: 'Сетка плей-офф',
          desc: '<b>1–4 места</b> регулярного чемпионата напрямую выходят в <b>1/2 финала</b>. Команды с <b>5 по 8 места</b> проводят квалификационные стыковые матчи (раунд плей-ин) за оставшиеся путевки в финальную часть.'
        }
      ]
    }
  ];

  const visibleCards = REG_TAB === 'all' ? cards : cards.filter((c: any) => c.id === REG_TAB);

  app.innerHTML = `
  <div class="comp-banner" style="background:linear-gradient(135deg,#0d2917 0%,#144327 100%);color:#fff;border-radius:12px;padding:24px;margin-bottom:20px;">
    <div style="display:flex;align-items:center;gap:16px;">
      <span style="font-size:36px;">🔄</span>
      <div>
        <h1 style="margin:0 0 4px 0;font-size:24px;color:#fff;">Система ротации и регламент лиг</h1>
        <div style="font-size:13.5px;color:#a3e0b8;">Официальные правила переходов между дивизионами российского футбола (сезон 2026/2027)</div>
      </div>
    </div>
  </div>

  <div class="tabs" style="margin-bottom:18px;">
    ${tabs.map((t: any) => `<button class="${t.id === REG_TAB ? 'on' : ''}" data-reg="${t.id}"><span>${e(t.name)}</span></button>`).join('')}
  </div>

  <div class="reg-container">
    ${visibleCards.map((c: any) => `
      <div class="reg-card">
        <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:12px;margin-bottom:12px;flex-wrap:wrap;">
          <div>
            <span class="reg-badge">${e(c.badge)}</span>
            <h2 style="font-size:18px;margin:2px 0 4px 0;color:var(--text);">${e(c.title)}</h2>
            <div class="muted small">${e(c.sub)}</div>
          </div>
          <div style="display:flex;align-items:center;gap:8px;">
            ${c.logos.map((l: any) => `<img src="${l}" alt="" style="height:32px;object-fit:contain;filter:drop-shadow(0 2px 4px rgba(0,0,0,0.15));"/>`).join('')}
          </div>
        </div>
        <div style="margin-top:14px;">
          ${c.steps.map((s: any) => `
            <div class="reg-step">
              <span class="reg-icon">${s.icon}</span>
              <div>
                <div style="font-weight:700;font-size:13.5px;margin-bottom:2px;color:var(--text);">${e(s.title)}</div>
                <div style="font-size:13px;line-height:1.5;color:var(--muted);">${s.desc}</div>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    `).join('')}
  </div>

  <div class="panel" style="margin-top:20px;">
    <h3>Сводная иерархия лиг России (2026/2027)</h3>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:12px;margin-top:12px;">
      <a href="#/table/rpl" class="card" style="text-decoration:none;display:block;padding:14px;background:var(--soft);border-radius:8px;border:1px solid var(--line);">
        <div style="display:flex;align-items:center;gap:10px;margin-bottom:6px;">
          <img src="/logos/leagues/rpl.svg" alt="" style="width:24px;height:24px;object-fit:contain;"/>
          <b style="color:var(--text);">РПЛ · 1-й уровень</b>
        </div>
        <div class="small muted">16 клубов · Осень-весна · 15–16 вылет, 13–14 стыки</div>
      </a>
      <a href="#/table/fnl" class="card" style="text-decoration:none;display:block;padding:14px;background:var(--soft);border-radius:8px;border:1px solid var(--line);">
        <div style="display:flex;align-items:center;gap:10px;margin-bottom:6px;">
          <img src="/logos/leagues/fnl.svg" alt="" style="width:24px;height:24px;object-fit:contain;"/>
          <b style="color:var(--text);">Первая лига · 2-й уровень</b>
        </div>
        <div class="small muted">18 клубов · 1–2 выход, 3–4 стыки, 17–18 вылет</div>
      </a>
      <a href="#/table/2la_gold" class="card" style="text-decoration:none;display:block;padding:14px;background:var(--soft);border-radius:8px;border:1px solid var(--line);">
        <div style="display:flex;align-items:center;gap:10px;margin-bottom:6px;">
          <img src="/logos/leagues/2la.svg" alt="" style="width:24px;height:24px;object-fit:contain;"/>
          <b style="color:var(--text);">2-я лига «А» «Золото»</b>
        </div>
        <div class="small muted">10 клубов · Ротация каждые полгода · 7–10 в Серебро</div>
      </a>
      <a href="#/table/2la_silver" class="card" style="text-decoration:none;display:block;padding:14px;background:var(--soft);border-radius:8px;border:1px solid var(--line);">
        <div style="display:flex;align-items:center;gap:10px;margin-bottom:6px;">
          <img src="/logos/leagues/2la.svg" alt="" style="width:24px;height:24px;object-fit:contain;"/>
          <b style="color:var(--text);">2-я лига «А» «Серебро»</b>
        </div>
        <div class="small muted">10 клубов · 1–4 в Золото · 7–10 вылет во 2-ю лигу «Б»</div>
      </a>
      <a href="#/table/2lb_1" class="card" style="text-decoration:none;display:block;padding:14px;background:var(--soft);border-radius:8px;border:1px solid var(--line);">
        <div style="display:flex;align-items:center;gap:10px;margin-bottom:6px;">
          <img src="/logos/leagues/2lb.svg" alt="" style="width:24px;height:24px;object-fit:contain;"/>
          <b style="color:var(--text);">2-я лига «Б» · 4 группы</b>
        </div>
        <div class="small muted">Весна-осень · 4 победителя групп напрямую в «Серебро»</div>
      </a>
      <a href="#/table/media" class="card" style="text-decoration:none;display:block;padding:14px;background:var(--soft);border-radius:8px;border:1px solid var(--line);">
        <div style="display:flex;align-items:center;gap:10px;margin-bottom:6px;">
          <img src="/logos/leagues/media.svg" alt="" style="width:24px;height:24px;object-fit:contain;"/>
          <b style="color:var(--text);">Медиалига (MFL)</b>
        </div>
        <div class="small muted">16 медиаклубов · Плей-офф топ-4 в 1/2, 5–8 стыки</div>
      </a>
    </div>
  </div>
  `;

  app.querySelectorAll('[data-reg]').forEach((b: any) => {
    b.onclick = () => {
      REG_TAB = b.dataset.reg;
      pgRegulations(app);
    };
  });
}
function renderEuropeanTransferPanelHtml() {
  return `
    <div class="panel eur-tr-panel">
      <div class="eur-tr-head">
        <div style="flex:1;min-width:0">
          <div class="eur-tr-title-row">
            <h3 class="eur-tr-title">🌍 Заявка на трансфер из Европы</h3>
            <span class="tag" style="background:#dbeafe;color:#1e40af;font-size:11.5px">Проверка админа + ИИ</span>
          </div>
          <p class="muted small" style="margin:6px 0 0">
            Укажите <b>ФИО игрока</b>, <b>позицию</b>, <b>возраст</b>, <b>страну</b>, <b>текущий клуб</b> и <b>сумму сделки</b> (покупка или аренда). Остальные данные (рыночную цену и профиль) <b>нейросеть дополнит автоматически</b>.
          </p>
        </div>
        <div class="eur-tr-mode-switch">
          <button type="button" class="btn sm on" id="tr_tab_single">👤 Один игрок</button>
          <button type="button" class="btn sm alt" id="tr_tab_batch">📋 Добавить списком</button>
        </div>
      </div>

      <!-- Ввод одного игрока -->
      <div id="tr_single_wrap" style="margin-top:8px">
        <div class="eur-tr-grid">
          <div class="eur-tr-field eur-tr-span-name">
            <label for="tr_name">ФИО игрока</label>
            <input id="tr_name" placeholder="Напр. Виктор Дьёкереш" autocomplete="off">
          </div>
          <div class="eur-tr-field eur-tr-span-pos">
            <label for="tr_pos">Позиция</label>
            <select id="tr_pos" title="Позиция игрока">
              <option value="">Выберите…</option>
              <option value="ВР">ВР (Вратарь)</option>
              <option value="ЦЗ">ЦЗ (Центр. защитник)</option>
              <option value="ЛЗ">ЛЗ (Левый защитник)</option>
              <option value="ПЗ">ПЗ (Правый защитник)</option>
              <option value="ОП">ОП (Опорный полузащитник)</option>
              <option value="ЦП">ЦП (Центр. полузащитник)</option>
              <option value="АП">АП (Атак. полузащитник)</option>
              <option value="ЛВ">ЛВ (Левый вингер)</option>
              <option value="ПВ">ПВ (Правый вингер)</option>
              <option value="ЦФ">ЦФ (Центр. нападающий)</option>
            </select>
          </div>
          <div class="eur-tr-field eur-tr-span-age">
            <label for="tr_age">Возраст</label>
            <input type="number" id="tr_age" min="14" max="45" inputmode="numeric" placeholder="Напр. 26" title="Возраст игрока (лет)">
          </div>

          <div class="eur-tr-field eur-tr-span-country">
            <label for="tr_country">Страна / гражданство</label>
            <input id="tr_country" placeholder="Напр. Швеция" title="Страна / гражданство игрока" autocomplete="off">
          </div>
          <div class="eur-tr-field eur-tr-span-club">
            <label for="tr_club">Текущий клуб</label>
            <input id="tr_club" placeholder="Напр. Спортинг" autocomplete="off">
          </div>
          <div class="eur-tr-field eur-tr-span-fee">
            <label for="tr_fee">Сумма сделки (млн €)</label>
            <input id="tr_fee" inputmode="decimal" placeholder="Напр. 1 (= 1 млн €)" value="1">
            <div id="tr_fee_hint" class="fee-hint"></div>
            ${feeQuickChipsHtml('tr_fee')}
          </div>

          <div class="eur-tr-field eur-tr-span-sellon">
            <label for="tr_sell_on" title="Процент от перепродажи в пользу европейского клуба (от 0% до 90%)">🏷️ Sell-on (%)</label>
            <div class="eur-tr-sellon">
              <input type="number" id="tr_sell_on" min="0" max="90" step="1" inputmode="numeric" value="20" placeholder="0–90" title="Любой процент от 0% до 90%">
              <span class="eur-tr-sellon-pct">%</span>
            </div>
          </div>
          <div class="eur-tr-field eur-tr-span-type">
            <label for="tr_type">Тип сделки</label>
            <select id="tr_type">
              <option value="transfer">Полноценный трансфер</option>
              <option value="loan">Аренда</option>
              <option value="loan_mandatory_rpl">🛡️ Аренда с обязательным выкупом</option>
            </select>
          </div>
          <div class="eur-tr-field" id="tr_loan_until_wrap" style="display:none;min-width:165px">
            <label for="tr_loan_until" title="Расчёт по игровому времени">Аренда до (игр. время)</label>
            <input type="date" id="tr_loan_until" value="${__cliCtx.defaultLoanUntil('loan')}">
          </div>
          <div class="eur-tr-span-submit" style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
            <button class="btn eur-tr-submit" id="tr_send">Отправить заявку админу</button>
            <button type="button" class="btn mgram-btn" id="tr_send_mgram" data-mgram-btn="1">⚡ MGRAM</button>
          </div>
        </div>

        <div id="tr_condition_wrap" class="eur-tr-cond-box">
          <label style="cursor:pointer;display:inline-flex;align-items:center;gap:8px;font-size:13px;font-weight:700;color:#92400e;margin:0">
            <input type="checkbox" id="tr_mandatory_rpl" style="width:auto"> 🛡️ Обязательное право выкупа при наступлении условия
          </label>
          <div class="eur-tr-cond-grid">
            <div class="eur-tr-field eur-tr-cond-main">
              <label for="tr_condition" style="color:#78350f">Условие обязательного выкупа</label>
              <input id="tr_condition" list="tr_cond_presets" placeholder="Напр. сохранение в РПЛ, еврокубки, от 15 матчей..." value="Сохранение прописки в РПЛ">
              <datalist id="tr_cond_presets">
                <option value="Сохранение прописки в РПЛ">
                <option value="Выход в еврокубки / топ-4">
                <option value="Сыграно от 15 матчей в сезоне">
                <option value="Забито не менее 10 мячей">
                <option value="Безусловный обязательный выкуп">
              </datalist>
            </div>
            <div class="eur-tr-field eur-tr-cond-fee">
              <label for="tr_buyout_fee" style="color:#78350f">Сумма выкупа (млн €)</label>
              <input id="tr_buyout_fee" inputmode="decimal" placeholder="Напр. 1 (= 1 млн €)" value="1">
              <div id="tr_buyout_hint" class="fee-hint"></div>
            </div>
          </div>
          <div class="eur-tr-presets">
            <span class="small muted" style="font-size:11.5px">Пресеты:</span>
            <button type="button" class="btn alt sm" style="padding:3px 8px;font-size:11.5px;min-height:28px" onclick="$('#tr_condition').value='Сохранение прописки в РПЛ'">В РПЛ</button>
            <button type="button" class="btn alt sm" style="padding:3px 8px;font-size:11.5px;min-height:28px" onclick="$('#tr_condition').value='Выход в топ-4'">Топ-4</button>
            <button type="button" class="btn alt sm" style="padding:3px 8px;font-size:11.5px;min-height:28px" onclick="$('#tr_condition').value='Сыграно от 15 матчей'">От 15 матчей</button>
            <button type="button" class="btn alt sm" style="padding:3px 8px;font-size:11.5px;min-height:28px" onclick="$('#tr_condition').value='Безусловный выкуп'">Безусловный</button>
          </div>
        </div>
      </div>

      <!-- Ввод списка игроков -->
      <div id="tr_batch_wrap" style="display:none;margin-top:10px">
        <p class="muted small" style="margin:0 0 8px">
          Введите список игроков (каждый с новой строки). Формат: <code>ФИО, Позиция, Возраст, Страна, Клуб, Сумма, Тип сделки, Sell-on</code>. Сумму можно писать в млн (<code>1M</code> или <code>€1.5M</code>) или в евро (<code>1 000 000</code>). Можно указать условие выкупа (например: <code>условие: выход в еврокубки</code>).
        </p>
        <textarea id="tr_batch_text" class="eur-tr-batch-text" rows="4" placeholder="Виктор Дьёкереш, ЦФ, 26, Швеция, Спортинг, 5M, покупка, 25% sell-on&#10;Арда Гюлер, АП, 21, Турция, Реал Мадрид, 2M, аренда с обязательным выкупом (условие: выход в топ-4), 30% sell-on&#10;Эндрик, ЦФ, 20, Бразилия, Реал Мадрид, 1.5M, аренда с выкупом, 15% sell-on"></textarea>
        <div class="row sp" style="margin-top:10px;align-items:center;flex-wrap:wrap;gap:8px">
          <span class="muted small">💡 Позиция: ВР, ЦЗ, ЛЗ, ПЗ, ОП, ЦП, АП, ЛВ, ПВ, ЦФ · Sell-on от 0% до 90%</span>
          <div class="row" style="gap:8px;flex-wrap:wrap">
            <button class="btn" id="tr_batch_send" style="background:#1d4ed8;color:#fff">Отправить весь список админу 🚀</button>
            <button type="button" class="btn mgram-btn" id="tr_batch_send_mgram" data-mgram-btn="1">⚡ Через MGRAM</button>
          </div>
        </div>
      </div>

      <div data-tr-cd-banner class="warn" style="display:none;margin:10px 0 0"></div>
      <div id="tr_list" style="margin-top:16px;border-top:1px solid #e2e8f0;padding-top:12px"></div>
    </div>
  `;
}
window.__trCdByClub = window.__trCdByClub || {};
function getTransferCdClubKey(clubId?: any) {
  return clubId || __cliCtx.CLUB_TID || S.me?.teamId || 'self';
}
function setTransferCooldown(clubId?: any, cd?: any) {
  const k = getTransferCdClubKey(clubId);
  const rem = Number(cd?.cooldownRemainingMs || 0);
  const next = Number(cd?.nextAvailableAt || 0) || (rem > 0 ? Date.now() + rem : 0);
  if (next > Date.now()) window.__trCdByClub[k] = next;
  else delete window.__trCdByClub[k];
}
function getTransferCooldownLeftMs(clubId?: any) {
  const k = getTransferCdClubKey(clubId);
  const target = Number(window.__trCdByClub[k] || 0);
  return target > Date.now() ? target - Date.now() : 0;
}
function fmtTrCd(ms?: any) {
  const s = Math.max(1, Math.ceil(ms / 1000));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}
function syncTransferCooldownUi(clubId?: any) {
  if (window.__trCdTimer) { clearInterval(window.__trCdTimer); window.__trCdTimer = null; }
  const k = getTransferCdClubKey(clubId);
  const getBtns = () => [
    document.querySelector('#cl_tr_submit'),
    document.querySelector('#tr_send'),
    document.querySelector('#tr_batch_send'),
    ...Array.from(document.querySelectorAll('[data-fa-sign]'))
  ].filter(Boolean);
  const getBanners = () => Array.from(document.querySelectorAll('[data-tr-cd-banner]'));
  const rememberLabels = () => {
    getBtns().forEach((b: any) => {
      if (!b.dataset.origLabel) b.dataset.origLabel = b.textContent.trim();
    });
  };
  rememberLabels();
  const tick = () => {
    const btns = getBtns();
    const banners = getBanners();
    if (!btns.length && !banners.length) {
      if (window.__trCdTimer) { clearInterval(window.__trCdTimer); window.__trCdTimer = null; }
      return;
    }
    rememberLabels();
    const rem = getTransferCooldownLeftMs(k);
    if (rem > 0) {
      const cdStr = fmtTrCd(rem);
      btns.forEach((b: any) => {
        b.disabled = true;
        b.textContent = `⏳ Перерыв ${cdStr}`;
      });
      banners.forEach((el: any) => {
        el.style.display = 'block';
        el.textContent = `⏳ Перерыв на рекламу перед следующей заявкой (1 мин): подождите ${cdStr}`;
      });
    } else {
      if (window.__trCdTimer) { clearInterval(window.__trCdTimer); window.__trCdTimer = null; }
      delete window.__trCdByClub[k];
      btns.forEach((b: any) => {
        if (b.dataset.origLabel && b.textContent.startsWith('⏳ Перерыв')) {
          b.textContent = b.dataset.origLabel;
          b.disabled = false;
        }
      });
      banners.forEach((el: any) => {
        el.style.display = 'none';
        el.textContent = '';
      });
    }
  };
  tick();
  if (getTransferCooldownLeftMs(k) > 0) {
    window.__trCdTimer = setInterval(tick, 1000);
  }
}
function applyLastTransferAdCooldown(clubId: any) {
  const rec = window.__lastTransferAdCd;
  const k = getTransferCdClubKey(clubId);
  if (rec && rec.clubKey === k && rec.cd) {
    setTransferCooldown(k, rec.cd);
    syncTransferCooldownUi(k);
  }
}
async function ensureTransferAdProof(title: any, subtitle: any, useMgram: any = false) {
  if (useMgram) {
    try {
      const ext = await ensureExt();
      const opts = __cliCtx.CLUB_TID ? { teamId: __cliCtx.CLUB_TID } : undefined;
      const mgRes = await ext.runMgramBlock(
        'transfer_request',
        `MGRAM · ${title}`,
        subtitle || 'Выполните задание MGRAM (без ограничений и перерывов, пауза 2 сек) перед отправкой трансферной заявки.',
        opts
      );
      return mgRes?.adProof || null;
    } catch (err: any) {
      toast(err?.message || 'Не удалось запустить MGRAM', true);
      return null;
    }
  }
  if (!subtitle) {
    const blkId = S.st?.settings?.adsgramBlocks?.transfer_request || 'int-62816';
    subtitle = `Просмотрите короткую рекламу Adsgram (${blkId}) перед отправкой трансферной заявки.`;
  }
  const cdLeft = getTransferCooldownLeftMs();
  if (cdLeft > 0) {
    toast(`Перерыв на рекламу (1 мин): подождите ещё ${fmtTrCd(cdLeft)}.`, true);
    syncTransferCooldownUi();
    return null;
  }
  try {
    const ext = await ensureExt();
    const opts = __cliCtx.CLUB_TID ? { teamId: __cliCtx.CLUB_TID } : undefined;
    const adRes = await ext.runAdsgramBlock('transfer_request', title, subtitle, opts);
    if (adRes?.adProof) {
      window.__lastTransferAdCd = {
        clubKey: getTransferCdClubKey(),
        cd: adRes.cooldown || { cooldownRemainingMs: 60000, nextAvailableAt: Date.now() + 60000 }
      };
      return adRes.adProof;
    }
    return null;
  } catch (err: any) {
    toast(err?.message || 'Не удалось запустить рекламу Adsgram', true);
    return null;
  }
}
function setupEuropeanTransferHandlers(app: any, refreshFn: any) {
  const withT = (o: any) => __cliCtx.CLUB_TID ? { ...o, teamId: __cliCtx.CLUB_TID } : o;
  const tabSingle = $('#tr_tab_single');
  const tabBatch = $('#tr_tab_batch');
  const wrapSingle = $('#tr_single_wrap');
  const wrapBatch = $('#tr_batch_wrap');

  if (tabSingle && tabBatch && wrapSingle && wrapBatch) {
    tabSingle.onclick = () => {
      tabSingle.className = 'btn sm on';
      tabBatch.className = 'btn sm alt';
      wrapSingle.style.display = 'block';
      wrapBatch.style.display = 'none';
    };
    tabBatch.onclick = () => {
      tabSingle.className = 'btn sm alt';
      tabBatch.className = 'btn sm on';
      wrapSingle.style.display = 'none';
      wrapBatch.style.display = 'block';
    };
  }

  const trTypeSel = $('#tr_type');
  const trMandChk = $('#tr_mandatory_rpl');
  const trCondWrap = $('#tr_condition_wrap');
  const trLoanWrap = $('#tr_loan_until_wrap');
  const trLoanInp = $('#tr_loan_until');
  const syncTrLoanVisibility = () => {
    const isLn = trTypeSel?.value === 'loan' || trTypeSel?.value === 'loan_mandatory_rpl' || !!trMandChk?.checked;
    if (trLoanWrap) trLoanWrap.style.display = isLn ? 'block' : 'none';
    if (isLn && trLoanInp && !trLoanInp.value) trLoanInp.value = __cliCtx.defaultLoanUntil(trTypeSel?.value || 'loan');
  };
  if (trTypeSel) {
    trTypeSel.onchange = () => {
      if (trTypeSel.value === 'loan_mandatory_rpl') {
        if (trMandChk) trMandChk.checked = true;
        if (trCondWrap) trCondWrap.style.display = 'block';
      } else {
        if (trCondWrap) trCondWrap.style.display = trMandChk?.checked ? 'block' : 'none';
      }
      syncTrLoanVisibility();
    };
  }
  if (trMandChk && trCondWrap) {
    trMandChk.onchange = () => {
      trCondWrap.style.display = trMandChk.checked ? 'block' : 'none';
      if (trMandChk.checked && trTypeSel && trTypeSel.value === 'transfer') {
        trTypeSel.value = 'loan_mandatory_rpl';
      }
      syncTrLoanVisibility();
    };
  }
  syncTrLoanVisibility();

  const trqUrl = '/club/transfer-requests' + (__cliCtx.CLUB_TID ? '?teamId=' + encodeURIComponent(__cliCtx.CLUB_TID) : '');
  api(trqUrl).then((r: any) => {
    const box = $('#tr_list');
    if (!box) return;
    let allReqs = r?.requests || [];
    if (!allReqs.length) {
      box.innerHTML = '<div class="muted small">Заявок на трансферы из Европы пока нет.</div>';
      return;
    }
    const statusKey = (st: any) => (st === 'approved' || st === 'rejected' || st === 'scheduled') ? st : 'pending';
    const getCounts = () => ({
      pending: allReqs.filter((x: any) => statusKey(x.status) === 'pending').length,
      scheduled: allReqs.filter((x: any) => statusKey(x.status) === 'scheduled').length,
      approved: allReqs.filter((x: any) => statusKey(x.status) === 'approved').length,
      rejected: allReqs.filter((x: any) => statusKey(x.status) === 'rejected').length
    });
    const renderClubTrq = () => {
      if (!allReqs.length) {
        box.innerHTML = '<div class="muted small">Заявок на трансферы из Европы пока нет.</div>';
        return;
      }
      const counts = getCounts();
      const filtered = allReqs.filter((x: any) => statusKey(x.status) === __cliCtx.CLUB_TRQ_TAB);
      const emptyLabel = __cliCtx.CLUB_TRQ_TAB === 'approved'
        ? 'Подтверждённых заявок пока нет.'
        : __cliCtx.CLUB_TRQ_TAB === 'scheduled'
        ? 'Сделок в ожидании открытия ТО пока нет.'
        : __cliCtx.CLUB_TRQ_TAB === 'rejected'
        ? 'Отклонённых заявок пока нет.'
        : 'Ожидающих заявок пока нет.';
      box.innerHTML = `
        <div class="small muted" style="font-weight:700;margin-bottom:8px;color:#334155">Ваши поданные заявки на трансферы из Европы (${allReqs.length}):</div>
        <div class="eur-trq-tabs">
          <button type="button" data-club-trq-tab="pending" class="${__cliCtx.CLUB_TRQ_TAB === 'pending' ? 'on' : ''}">⏳ Ожидающие (${counts.pending})</button>
          <button type="button" data-club-trq-tab="scheduled" class="${__cliCtx.CLUB_TRQ_TAB === 'scheduled' ? 'on' : ''}">🗓️ Ждут ТО (${counts.scheduled})</button>
          <button type="button" data-club-trq-tab="approved" class="${__cliCtx.CLUB_TRQ_TAB === 'approved' ? 'on' : ''}">✅ Подтверждённые (${counts.approved})</button>
          <button type="button" data-club-trq-tab="rejected" class="${__cliCtx.CLUB_TRQ_TAB === 'rejected' ? 'on' : ''}">❌ Отклонённые (${counts.rejected})</button>
        </div>
        <div style="display:flex;flex-direction:column;gap:8px">
          ${filtered.length ? filtered.map((x: any) => {
            const isPending = statusKey(x.status) === 'pending';
            const statusBadge = x.status === 'approved'
              ? '<span class="tag" style="background:#dcfce7;color:#166534;font-weight:700">✅ Одобрено (в составе)</span>'
              : x.status === 'scheduled'
              ? '<span class="tag" style="background:#e0f2fe;color:#0369a1;font-weight:700">🗓️ Одобрено (придёт при открытии ТО)</span>'
              : x.status === 'rejected'
              ? '<span class="tag" style="background:#fee2e2;color:#991b1b;font-weight:700">❌ Отклонено</span>'
              : '<span class="tag" style="background:#fef3c7;color:#92400e;font-weight:700">⏳ На рассмотрении админа</span>';

            const isMand = !!(x.mandatoryBuyoutOnRplRetention || x.mandatoryBuyout || x.transferType === 'loan_mandatory_rpl');
            const isLoanReq = isMand || x.transferType === 'loan';
            const typeLabel = isMand
              ? '🛡️ Аренда с обязательным выкупом'
              : x.transferType === 'loan' ? '🔄 Аренда' : '📦 Покупка';
            const loanUntilTxt = isLoanReq && x.loanUntil ? ` до ${__cliCtx.fmtRuDate(x.loanUntil)}` : '';

            return `
              <div class="row sp" style="padding:8px 12px;background:#fff;border-radius:6px;border:1px solid #e2e8f0;flex-wrap:wrap;gap:8px;align-items:center">
                <div>
                  <div class="row" style="gap:6px;align-items:center;flex-wrap:wrap">
                    <b style="font-size:14px;color:#0f172a">${e(x.playerName)}</b>
                    <span class="tag sm">${e(x.pos || 'Игрок')}</span>
                    <span class="muted small">${x.age ? x.age + ' лет' : ''}${x.nationality ? ' · ' + e(x.nationality) : ''}</span>
                    <span class="muted small">из европейского клуба <b>${e(x.fromClub || 'Европа')}</b></span>
                  </div>
                  <div class="small muted" style="margin-top:4px;display:flex;gap:6px;align-items:center;flex-wrap:wrap">
                    <span>Условия: <b>${e(x.fee)}</b> · ${typeLabel}${loanUntilTxt ? ` <b>${e(loanUntilTxt)}</b>` : ''}</span>
                    ${x.buyoutFee && isMand ? `<span class="tag sm" style="background:#ecfdf5;color:#047857;font-weight:600">Выкуп: ${e(x.buyoutFee)} (${e(x.loanCondition || 'при сохранении в РПЛ')})</span>` : ''}
                    ${x.sellOnPercent ? `<span class="tag sm" style="background:#fef3c7;color:#92400e;font-weight:700">🏷️ Sell-on: ${x.sellOnPercent}%</span>` : ''}
                    ${x.marketValue ? `<span>· Рыночная стоимость: ${e(x.marketValue)}</span>` : ''}
                  </div>
                  ${x.status === 'rejected' && x.rejectReason ? `<div class="small" style="color:#991b1b;margin-top:4px">Причина: ${e(x.rejectReason)}</div>` : ''}
                </div>
                <div class="row" style="gap:6px;align-items:center;flex-wrap:wrap">
                  ${statusBadge}
                  ${isPending ? `<button type="button" class="btn alt sm" data-trq-cancel="${x.id}" style="color:#b91c1c;border-color:#fca5a5;background:#fff">Отменить</button>` : ''}
                </div>
              </div>
            `;
          }).join('') : `<div class="muted small" style="padding:10px 0">${emptyLabel}</div>`}
        </div>
      `;
      box.querySelectorAll('[data-club-trq-tab]').forEach((btn: any) => {
        btn.onclick = () => {
          __cliCtx.CLUB_TRQ_TAB = btn.dataset.clubTrqTab;
          renderClubTrq();
        };
      });
      box.querySelectorAll('[data-trq-cancel]').forEach((btn: any) => {
        btn.onclick = async () => {
          const reqId = btn.dataset.trqCancel;
          btn.disabled = true;
          const res = await act(() => api('/club/transfer-request/cancel', withT({ requestId: reqId })), 'Заявка отменена');
          if (res) {
            allReqs = allReqs.filter((item: any) => item.id !== reqId);
            renderClubTrq();
          } else {
            btn.disabled = false;
          }
        };
      });
    };
    renderClubTrq();
  }).catch(() => {});

  bindFeeWidget(app, '#tr_fee', '#tr_fee_hint');
  bindFeeWidget(app, '#tr_buyout_fee', '#tr_buyout_hint');

  const submitEuroSingle = async (btnEl: any, useMgram: any) => {
    const pName = $('#tr_name')?.value?.trim();
    const pPos = $('#tr_pos')?.value?.trim();
    const pAgeRaw = $('#tr_age')?.value?.trim();
    const pAge = pAgeRaw ? Number(pAgeRaw) : 0;
    const pCountry = $('#tr_country')?.value?.trim();
    const pClub = $('#tr_club')?.value?.trim();
    const feeRaw = $('#tr_fee')?.value?.trim() || '';
    const feeMln = parseFeeToMillions(feeRaw);
    if (!feeRaw || !Number.isFinite(feeMln)) return toast('Укажите сумму сделки (например: 1 = €1 000 000, или 0)');
    const feeVal = formatFeeMillions(feeMln);
    const trType = $('#tr_type')?.value || 'transfer';
    const isMand = $('#tr_mandatory_rpl')?.checked || trType === 'loan_mandatory_rpl';
    let buyoutFeeVal: any;
    if (isMand) {
      const bRaw = $('#tr_buyout_fee')?.value?.trim() || '';
      if (!bRaw) buyoutFeeVal = feeVal;
      else {
        const bMln = parseFeeToMillions(bRaw);
        if (!Number.isFinite(bMln)) return toast('Укажите корректную сумму выкупа (например: 1 = €1 000 000)');
        buyoutFeeVal = formatFeeMillions(bMln);
      }
    }
    const loanCondVal = isMand ? ($('#tr_condition')?.value?.trim() || 'Сохранение прописки в РПЛ') : undefined;
    let sellOnVal = Number($('#tr_sell_on')?.value || 0);
    if (sellOnVal > 90) {
      toast('Максимальный процент перепродажи — 90%');
      sellOnVal = 90;
      $('#tr_sell_on').value = 90;
    }
    if (sellOnVal < 0) sellOnVal = 0;

    if (!pName) return toast('Укажите ФИО игрока');
    if (!pPos) return toast('Укажите позицию игрока');
    if (!pAge || pAge < 14 || pAge > 45) return toast('Укажите корректный возраст игрока (от 14 до 45 лет)');
    if (!pCountry) return toast('Укажите страну игрока');
    if (!pClub) return toast('Укажите текущий клуб игрока');
    const origText = btnEl.textContent;
    btnEl.disabled = true;
    if (useMgram) btnEl.dataset.busy = '1';
    const adProof = await ensureTransferAdProof(`Заявка на трансфер: ${pName}`, undefined, useMgram);
    if (!adProof) {
      if (useMgram) {
        delete btnEl.dataset.busy;
        btnEl.disabled = false;
        window.__RPL_EXT__?.startMgramCooldownTick?.();
      } else {
        if (getTransferCooldownLeftMs() > 0) syncTransferCooldownUi();
        else btnEl.disabled = false;
      }
      return;
    }
    btnEl.textContent = 'Нейросеть обрабатывает…';
    const isLnReq = isMand || trType === 'loan';
    const loanUntilVal = isLnReq ? ($('#tr_loan_until')?.value?.trim() || __cliCtx.defaultLoanUntil(trType)) : undefined;
    const r = await act(() => api('/club/transfer-request', withT({
      playerName: pName,
      pos: pPos,
      age: pAge,
      nationality: pCountry,
      fromClub: pClub,
      fee: feeVal,
      transferType: trType,
      loanUntil: loanUntilVal,
      mandatoryBuyout: isMand,
      buyoutFee: buyoutFeeVal,
      loanCondition: loanCondVal,
      sellOnPercent: sellOnVal,
      adProof
    })), 'Заявка отправлена админу на проверку');
    if (useMgram) delete btnEl.dataset.busy;
    if (r) {
      if (!useMgram) {
        if (r.transferCooldown) setTransferCooldown(__cliCtx.CLUB_TID, r.transferCooldown);
        else applyLastTransferAdCooldown(__cliCtx.CLUB_TID);
      }
      refreshFn();
    } else {
      btnEl.disabled = false;
      btnEl.textContent = origText;
      if (useMgram) window.__RPL_EXT__?.startMgramCooldownTick?.();
      else applyLastTransferAdCooldown(__cliCtx.CLUB_TID);
    }
  };

  const btnSend = $('#tr_send');
  if (btnSend) btnSend.onclick = () => submitEuroSingle(btnSend, false);
  const btnSendMgram = $('#tr_send_mgram');
  if (btnSendMgram) btnSendMgram.onclick = () => submitEuroSingle(btnSendMgram, true);

  const submitEuroBatch = async (btnEl: any, useMgram: any) => {
    const textVal = $('#tr_batch_text')?.value?.trim();
    if (!textVal) return toast('Введите хотя бы одного игрока в список');
    const origText = btnEl.textContent;
    btnEl.disabled = true;
    if (useMgram) btnEl.dataset.busy = '1';
    const adProof = await ensureTransferAdProof('Заявки на трансферы из Европы (список)', undefined, useMgram);
    if (!adProof) {
      if (useMgram) {
        delete btnEl.dataset.busy;
        btnEl.disabled = false;
        window.__RPL_EXT__?.startMgramCooldownTick?.();
      } else {
        if (getTransferCooldownLeftMs() > 0) syncTransferCooldownUi();
        else btnEl.disabled = false;
      }
      return;
    }
    btnEl.textContent = 'Нейросеть обрабатывает список игроков…';
    const r = await act(() => api('/club/transfer-request', withT({
      text: textVal,
      adProof
    })), 'Список заявок отправлен админу');
    if (useMgram) delete btnEl.dataset.busy;
    if (r) {
      if (!useMgram) {
        if (r.transferCooldown) setTransferCooldown(__cliCtx.CLUB_TID, r.transferCooldown);
        else applyLastTransferAdCooldown(__cliCtx.CLUB_TID);
      }
      refreshFn();
    } else {
      btnEl.disabled = false;
      btnEl.textContent = origText;
      if (useMgram) window.__RPL_EXT__?.startMgramCooldownTick?.();
      else applyLastTransferAdCooldown(__cliCtx.CLUB_TID);
    }
  };

  const btnBatchSend = $('#tr_batch_send');
  if (btnBatchSend) btnBatchSend.onclick = () => submitEuroBatch(btnBatchSend, false);
  const btnBatchSendMgram = $('#tr_batch_send_mgram');
  if (btnBatchSendMgram) btnBatchSendMgram.onclick = () => submitEuroBatch(btnBatchSendMgram, true);
  syncTransferCooldownUi();
  window.__RPL_EXT__?.startMgramCooldownTick?.();
}
let TEAM_STATS_STATE = {
  period: 'season', // 'month' | 'season' | 'all'
  month: '',
  season: '',
  comp: 'all',
  playerSort: 'g',
  playerSortDir: 'desc',
  playerPos: 'all',
  per90Mode: false,
  searchQuery: '',
  recentMatchesOpen: true,
  recentMatchesAll: false
};
function showTeamStatsModal(teamId: any) {
  const m = modal(`
    <div class="ts-modal-box" id="team_stats_modal_inner"></div>
  `);
  const inner = m.querySelector('#team_stats_modal_inner');
  __cliCtx.renderTeamStatsView(inner, teamId, {
    isModal: true,
    onClose: () => m.remove()
  });
}
const TR_STATE: any = { comp: 'all', type: 'all', teamId: '', q: '', lastRouteTeamId: null };
async function pgTransfers(app?: any, reqTeamId?: any) {
  const rSeq = ROUTE_SEQ;
  const decodedTeamId = reqTeamId ? decodeURIComponent(String(reqTeamId)).trim() : '';
  if (decodedTeamId && TR_STATE.lastRouteTeamId !== decodedTeamId) {
    TR_STATE.teamId = decodedTeamId;
    TR_STATE.comp = 'all';
    TR_STATE.lastRouteTeamId = decodedTeamId;
  } else if (!decodedTeamId && TR_STATE.lastRouteTeamId !== null) {
    TR_STATE.lastRouteTeamId = null;
  }

  const data = await api('/transfers');
  if (rSeq !== ROUTE_SEQ || !app || !app.isConnected) return;

  const allTransfers = Array.isArray(data?.transfers) ? data.transfers : [];
  const summary = data?.summary || {
    total: allTransfers.length,
    transfers: 0,
    loans: 0,
    exchanges: 0,
    freeAgents: 0,
    releases: 0,
    foreign: 0,
    internalFamily: 0,
    totalVolumeMln: 0
  };
  const tw = data?.transferWindow || null;
  const compsList = Array.isArray(data?.comps) ? data.comps : [];
  const teamsList = Array.isArray(data?.teams) ? data.teams : [];

  const typeMeta = (t: any) => {
    if (t.category === 'exchange') return { label: '🔄 Обмен', bg: '#f5f3ff', fg: '#6b21a8', bd: '#ddd6fe' };
    if (t.category === 'loan_mandatory') return { label: '📝 Аренда + выкуп', bg: '#fffbeb', fg: '#92400e', bd: '#fde68a' };
    if (t.category === 'loan') return { label: t.isForeign ? '📝 Аренда (за рубеж)' : '📝 Аренда', bg: '#eff6ff', fg: '#1d4ed8', bd: '#bfdbfe' };
    if (t.category === 'free_agent') return { label: '✍️ Свободный агент', bg: '#ecfdf5', fg: '#065f46', bd: '#a7f3d0' };
    if (t.category === 'release') return { label: '📄 Расторжение', bg: '#fef2f2', fg: '#991b1b', bd: '#fecaca' };
    if (t.category === 'internal_family') return { label: '🏛️ Внутри клуба', bg: '#f1f5f9', fg: '#475569', bd: '#cbd5e1' };
    if (t.isForeign) return { label: t.to ? '🌍 Из-за рубежа' : '✈️ За рубеж', bg: '#f0f9ff', fg: '#0369a1', bd: '#bae6fd' };
    return { label: '🤝 Трансфер', bg: '#dcfce7', fg: '#166534', bd: '#bbf7d0' };
  };

  const formatVolume = (v: any) => {
    const num = Number(v) || 0;
    if (num <= 0) return '€0';
    return '€' + (Number.isInteger(num) ? String(num) : num.toFixed(1)) + 'M';
  };

  const renderClubPill = (clubId: any, clubName: any, clubLogo: any, flag: any, country: any, isAgent: any) => {
    const logoSrc = clubLogo || (clubId ? teamLogo(clubId) : '');
    const safeName = e(clubName || 'Клуб');
    const countryTxt = country ? ` <span class="muted small">(${e(country)})</span>` : '';
    const flagTxt = flag ? `<span>${e(flag)}</span>` : '';
    const inner = `
      ${logoSrc ? `<img class="t-logo" src="${logoSrc}" alt="">` : (isAgent ? '<span>🆓</span>' : flagTxt)}
      <span style="font-weight:600;color:var(--ink)">${safeName}${countryTxt}</span>
    `;
    if (clubId) {
      return `<div class="t-cell team-clickable" data-open-team-stats="${e(clubId)}" style="cursor:pointer" title="Открыть статистику клуба ${safeName}">${inner}</div>`;
    }
    return `<div class="t-cell">${inner}</div>`;
  };

  const filterList = () => {
    const qComp = String(TR_STATE.comp || 'all').toLowerCase();
    const qTeam = String(TR_STATE.teamId || '').trim();
    const qType = String(TR_STATE.type || 'all').toLowerCase();
    const qStr = String(TR_STATE.q || '').trim().toLowerCase();
    return allTransfers.filter((t: any) => {
      if (qComp !== 'all' && t.fromComp !== qComp && t.toComp !== qComp) return false;
      if (qTeam && t.from !== qTeam && t.to !== qTeam) return false;
      if (qType !== 'all') {
        if (qType === 'loan') {
          if (t.category !== 'loan' && t.category !== 'loan_mandatory') return false;
        } else if (qType === 'foreign') {
          if (!t.isForeign) return false;
        } else if (t.category !== qType) {
          return false;
        }
      }
      if (qStr) {
        const hay = `${t.pName || ''} ${t.exchangePName || ''} ${t.fromName || ''} ${t.toName || ''} ${t.buyerCountry || ''} ${t.comment || ''}`.toLowerCase();
        if (!hay.includes(qStr)) return false;
      }
      return true;
    });
  };

  const typeTabs = [
    ['all', 'Все сделки', summary.total],
    ['transfer', 'Переходы', summary.transfers],
    ['loan', 'Аренды', summary.loans],
    ['exchange', 'Обмены', summary.exchanges],
    ['free_agent', 'Свободные агенты', summary.freeAgents],
    ['foreign', 'За рубеж', summary.foreign],
    ['release', 'Расторжения', summary.releases],
    ...(summary.internalFamily > 0 ? [['internal_family', 'Внутри клуба', summary.internalFamily]] : [])
  ];

  const sbTr = S.st?.seasonBreak?.active ? S.st.seasonBreak : null;
  const sbTrBadge = sbTr
    ? `<span class="tag" style="background:${sbTr.type === 'winter' ? '#e0f2fe;color:#0369a1;border-color:#7dd3fc' : '#fef3c7;color:#92400e;border-color:#fcd34d'};font-weight:700">${sbTr.type === 'winter' ? '❄️ Зимнее трансферное окно' : '☀️ Летнее трансферное окно'}</span>`
    : '';
  const twBadge = tw
    ? `<span class="tag" style="background:${tw.isOpen ? '#dcfce7;color:#166534;border-color:#86efac' : tw.inGracePeriod ? '#fef3c7;color:#92400e;border-color:#fde68a' : '#f1f5f9;color:#475569;border-color:#cbd5e1'};font-weight:700">${tw.isOpen ? '🟢 ' : tw.inGracePeriod ? '🟡 ' : '🔒 '}${e(tw.label)}</span>`
    : '';

  app.innerHTML = `
    <div class="comp-banner">
      <div style="width:52px;height:52px;border-radius:12px;background:var(--soft);border:1px solid var(--line);display:flex;align-items:center;justify-content:center;font-size:26px;flex-shrink:0">🔄</div>
      <div style="flex:1;min-width:0">
        <h1 class="comp-banner-title">Трансферы</h1>
        <div class="comp-banner-sub">Оформленные переходы, аренды, обмены и подписания всех клубов лиги</div>
      </div>
      <div class="row" style="gap:6px;flex-wrap:wrap;justify-content:flex-end">
        ${data?.season ? `<span class="tag">Сезон ${e(data.season)}</span>` : ''}
        ${sbTrBadge}
        ${twBadge}
      </div>
    </div>

    <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px;margin-bottom:14px">
      <div class="panel" style="margin-bottom:0;padding:12px 14px">
        <div class="small muted">Всего сделок</div>
        <div style="font:700 22px Unbounded,sans-serif;color:var(--deep);margin-top:2px">${summary.total}</div>
      </div>
      <div class="panel" style="margin-bottom:0;padding:12px 14px">
        <div class="small muted">Переходы и обмены</div>
        <div style="font:700 22px Unbounded,sans-serif;color:var(--ink);margin-top:2px">${(summary.transfers || 0) + (summary.exchanges || 0)}</div>
      </div>
      <div class="panel" style="margin-bottom:0;padding:12px 14px">
        <div class="small muted">Аренды</div>
        <div style="font:700 22px Unbounded,sans-serif;color:var(--ink);margin-top:2px">${summary.loans || 0}</div>
      </div>
      <div class="panel" style="margin-bottom:0;padding:12px 14px">
        <div class="small muted">Объём сделок</div>
        <div style="font:700 22px Unbounded,sans-serif;color:var(--green);margin-top:2px">${formatVolume(summary.totalVolumeMln)}</div>
      </div>
    </div>

    <div class="panel">
      <div class="tabs" id="tr_type_tabs">
        ${typeTabs.map(([k, lbl, cnt]: any) => `
          <button type="button" data-tr-type="${k}" class="${TR_STATE.type === k ? 'on' : ''}">${lbl}${cnt > 0 ? ` (${cnt})` : ''}</button>
        `).join('')}
      </div>
      <div class="row" style="gap:10px;align-items:center">
        <select id="tr_comp" style="flex:1 1 180px;max-width:240px">
          <option value="all">Все турниры</option>
          ${compsList.map((c: any) => `<option value="${e(c.id)}" ${TR_STATE.comp === c.id ? 'selected' : ''}>${e(c.name)}</option>`).join('')}
        </select>
        <select id="tr_team" style="flex:1 1 200px;max-width:280px">
          <option value="">Все клубы</option>
          ${teamsList.map((tm: any) => `<option value="${e(tm.id)}" ${TR_STATE.teamId === tm.id ? 'selected' : ''}>${e(tm.name)}${tm.compName ? ' (' + e(tm.compName) + ')' : ''}</option>`).join('')}
        </select>
        <input id="tr_q" type="search" value="${e(TR_STATE.q)}" placeholder="Поиск по игроку, клубу или стране…" style="flex:2 1 220px">
        <button type="button" class="btn alt sm" id="tr_reset" style="display:none">Сбросить</button>
      </div>
    </div>

    <div id="tr_list_wrap"></div>
  `;

  const renderList = () => {
    const wrap = $('#tr_list_wrap');
    if (!wrap) return;
    const filtered = filterList();
    const hasFilter = TR_STATE.comp !== 'all' || TR_STATE.type !== 'all' || !!TR_STATE.teamId || !!TR_STATE.q.trim();
    const resetBtn = $('#tr_reset');
    if (resetBtn) resetBtn.style.display = hasFilter ? 'inline-flex' : 'none';

    if (!filtered.length) {
      wrap.innerHTML = `
        <div class="panel">
          <div class="empty">
            ${allTransfers.length === 0
              ? 'Оформленных трансферов пока нет. Как только клубы завершат первые переходы, аренды или подписания, они появятся здесь.'
              : 'По выбранным фильтрам трансферов не найдено.'}
            ${hasFilter ? '<div style="margin-top:12px"><button type="button" class="btn alt sm" id="tr_empty_reset">Сбросить фильтры</button></div>' : ''}
          </div>
        </div>
      `;
      const emptyReset = $('#tr_empty_reset');
      if (emptyReset) {
        emptyReset.onclick = () => {
          TR_STATE.comp = 'all';
          TR_STATE.type = 'all';
          TR_STATE.teamId = '';
          TR_STATE.q = '';
          pgTransfers(app);
        };
      }
      return;
    }

    wrap.innerHTML = `
      <div class="small muted" style="margin:0 0 8px 2px">Показано сделок: <b>${filtered.length}</b></div>
      <div style="display:flex;flex-direction:column;gap:10px">
        ${filtered.map((t: any) => {
          const meta = typeMeta(t);
          const playerNode = t.pid && !String(t.pid).startsWith('match_')
            ? `<button type="button" data-player-stats="${e(t.pid)}" title="Открыть профиль и статистику игрока" style="background:none;border:0;padding:0;margin:0;text-align:left;cursor:pointer;font:inherit;font-size:16px;font-weight:700;color:var(--deep);text-decoration:underline;text-decoration-style:dotted;text-underline-offset:3px">${e(t.pName)}</button>`
            : `<b style="font-size:16px;color:var(--ink)">${e(t.pName)}</b>`;
          const exPlayerNode = t.exchangePName
            ? (t.exchangePid
              ? `<button type="button" data-player-stats="${e(t.exchangePid)}" style="background:none;border:0;padding:0;margin:0;cursor:pointer;font:inherit;font-weight:700;color:var(--deep);text-decoration:underline;text-decoration-style:dotted">${e(t.exchangePName)}</button>`
              : `<b>${e(t.exchangePName)}</b>`)
            : '';

          const showFromAgent = t.category === 'free_agent' && !t.from;
          const showToAgent = t.category === 'release' && !t.to;
          const dateLabel = t.date ? __cliCtx.fmtD(t.date) : '';

          const feeBadge = t.fee && t.fee !== 'Свободный агент' && t.fee !== 'Внутри клуба'
            ? `<span class="tag" style="background:#fef3c7;color:#92400e;border-color:#fde68a;font-weight:700">${e(t.fee)}</span>`
            : '';
          const loanBadge = (t.category === 'loan' || t.category === 'loan_mandatory') && t.loanUntilText
            ? `<span class="tag" style="background:#eff6ff;color:#1e40af;border-color:#bfdbfe">до ${e(t.loanUntilText)}</span>`
            : '';
          const buyoutBadge = t.isMandatoryBuyout && t.buyoutFee
            ? `<span class="tag" style="background:#fffbeb;color:#92400e;border-color:#fde68a">Выкуп: ${e(t.buyoutFee)}${t.loanCondition ? ' · ' + e(t.loanCondition) : ''}</span>`
            : '';
          const sellOnBadge = Number(t.sellOnPercent) > 0
            ? `<span class="tag">Sell-on ${Number(t.sellOnPercent)}%</span>`
            : '';

          return `
            <div class="panel" style="margin-bottom:0;padding:14px 16px">
              <div class="row sp" style="gap:8px;margin-bottom:8px">
                <div class="row" style="gap:6px">
                  <span class="tag" style="background:${meta.bg};color:${meta.fg};border-color:${meta.bd};font-weight:700">${meta.label}</span>
                  ${t.fromCompName && t.toCompName && t.fromCompName !== t.toCompName
                    ? `<span class="tag sm">${e(t.fromCompName)} → ${e(t.toCompName)}</span>`
                    : (t.toCompName || t.fromCompName)
                      ? `<span class="tag sm">${e(t.toCompName || t.fromCompName)}</span>`
                      : ''}
                </div>
                <span class="small muted">${e(dateLabel)}</span>
              </div>

              <div class="row sp" style="gap:12px;align-items:center">
                <div style="flex:1 1 260px;min-width:0">
                  <div class="row" style="gap:7px;align-items:center">
                    ${playerNode}
                    <span class="tag">${e(t.pos || 'Игрок')}</span>
                    ${t.age || t.nation ? `<span class="small muted">${[t.age ? t.age + ' л.' : '', t.nation].filter(Boolean).map(e).join(' · ')}</span>` : ''}
                  </div>
                  <div class="row" style="gap:8px;margin-top:8px;align-items:center">
                    ${renderClubPill(t.from, t.fromName, t.fromLogo, '', '', showFromAgent)}
                    <span class="muted" style="font-weight:700">${t.category === 'exchange' ? '⇄' : '→'}</span>
                    ${renderClubPill(t.to, t.toName, t.toLogo, t.buyerFlag, t.buyerCountry, showToAgent)}
                  </div>
                  ${exPlayerNode ? `
                    <div class="small muted" style="margin-top:6px">
                      В обратном направлении: ${exPlayerNode}${t.exchangePos ? ` (${e(t.exchangePos)})` : ''}
                    </div>
                  ` : ''}
                </div>

                <div class="row" style="gap:6px;justify-content:flex-end">
                  ${feeBadge}
                  ${loanBadge}
                  ${buyoutBadge}
                  ${sellOnBadge}
                </div>
              </div>

              ${t.comment ? `<div class="small" style="margin-top:10px;background:var(--soft);color:var(--ink);border:1px solid var(--line);border-radius:7px;padding:7px 11px;line-height:1.45">💬 ${e(t.comment)}</div>` : ''}
            </div>
          `;
        }).join('')}
      </div>
    `;
  };

  renderList();

  app.querySelectorAll('[data-tr-type]').forEach((btn: any) => {
    btn.onclick = () => {
      TR_STATE.type = btn.dataset.trType || 'all';
      app.querySelectorAll('[data-tr-type]').forEach((b: any) => b.classList.toggle('on', b.dataset.trType === TR_STATE.type));
      renderList();
    };
  });

  const selComp = $('#tr_comp');
  if (selComp) {
    selComp.onchange = () => {
      TR_STATE.comp = selComp.value || 'all';
      renderList();
    };
  }
  const selTeam = $('#tr_team');
  if (selTeam) {
    selTeam.onchange = () => {
      TR_STATE.teamId = selTeam.value || '';
      renderList();
    };
  }
  const inpQ = $('#tr_q');
  if (inpQ) {
    inpQ.oninput = () => {
      TR_STATE.q = inpQ.value || '';
      renderList();
    };
  }
  const btnReset = $('#tr_reset');
  if (btnReset) {
    btnReset.onclick = () => {
      TR_STATE.comp = 'all';
      TR_STATE.type = 'all';
      TR_STATE.teamId = '';
      TR_STATE.q = '';
      pgTransfers(app);
    };
  }
}
let NT_TAB = 'current';
let NT_TEAM = 'main';
let NT_VIEW_STAGE: any = null;
let NT_SORT = 'pos';
let NT_SORT_DIR = 'asc';
let NT_ADD_QUERY = '';
let NT_PUB_TARGET = 'channel';
let NT_POS_QUOTA_STAGE: any = null;
const NT_POS_CONFIG_DRAFT = { main: {}, u21: {} };
const NT_QUOTA_GROUPS = [
  { label: 'Вратари', poses: ['ВР'] },
  { label: 'Защита', poses: ['ЛЗ', 'ЦЗ', 'ПЗ'] },
  { label: 'Полузащита', poses: ['ОП', 'ЛП', 'ЦП', 'ПП', 'АП'] },
  { label: 'Атака', poses: ['ЛВ', 'ЦФ', 'ПВ'] }
];
let WEATHER_TIME = '17:00';
async function pgWeather(app: any) {
  const rSeq = ROUTE_SEQ;
  if (S.me?.role !== 'admin') {
    location.hash = '#/';
    return;
  }
  let cities: any = [];
  try {
    cities = await api('/weather/cities');
  } catch (err: any) {
    cities = [];
  }
  if (rSeq !== ROUTE_SEQ || !app.isConnected) return;
  if (!cities.length) {
    const teamCities = [...new Set((S.st?.teams || []).map((t: any) => t.city).filter(Boolean))].sort();
    cities = teamCities.map((c: any) => ({ city: c, region: 'Город футбольного клуба' }));
  }

  if (!cities.some((c: any) => c.city === __cliCtx.WEATHER_CITY)) {
    __cliCtx.WEATHER_CITY = cities[0]?.city || 'Москва';
  }

  let w: any = null;
  try {
    w = await api(`/weather/city/${encodeURIComponent(__cliCtx.WEATHER_CITY)}?date=${encodeURIComponent(__cliCtx.WEATHER_DATE)}&time=${encodeURIComponent(WEATHER_TIME)}`);
  } catch {
    w = null;
  }
  if (rSeq !== ROUTE_SEQ || !app.isConnected) return;

  const cityTeams = (S.st?.teams || []).filter((t: any) => (t.city || '').trim() === __cliCtx.WEATHER_CITY);
  const allFixtures = (S.st?.live || []).concat(await api('/fixtures?compact=1').catch(() => []));
  if (rSeq !== ROUTE_SEQ || !app.isConnected) return;
  const cityFixtures = allFixtures.filter((f: any) => (f.city || (S.st?.teams || []).find((t: any) => t.id === f.home)?.city || '').trim() === __cliCtx.WEATHER_CITY).slice(0, 8);

  const cityObj = cities.find((c: any) => c.city === __cliCtx.WEATHER_CITY);
  const MONTHS_NAMES = ['Янв', 'Фев', 'Мар', 'Апр', 'Май', 'Июн', 'Июл', 'Авг', 'Сен', 'Окт', 'Ноя', 'Дек'];

  const monthRows = cityObj?.months ? `
  <div class="panel wrap" style="margin-top:16px">
    <h3>Климатическая норма по месяцам для г. ${e(__cliCtx.WEATHER_CITY)}</h3>
    <p class="muted small">Среднестатистические многолетние метеорологические данные Гидрометцентра</p>
    <table style="width:100%;text-align:center;font-size:13px">
      <thead>
        <tr>
          <th>Показатель</th>
          ${MONTHS_NAMES.map((m: any) => `<th>${m}</th>`).join('')}
        </tr>
      </thead>
      <tbody>
        <tr>
          <td class="l"><b>Днём (°C)</b></td>
          ${cityObj.months.map((m: any) => `<td style="color:${m.tDay > 20 ? '#b91c1c' : m.tDay > 0 ? '#15803d' : '#1d4ed8'};font-weight:700">${m.tDay > 0 ? '+' : ''}${Math.round(m.tDay)}°</td>`).join('')}
        </tr>
        <tr>
          <td class="l"><b>Ночью (°C)</b></td>
          ${cityObj.months.map((m: any) => `<td>${m.tNight > 0 ? '+' : ''}${Math.round(m.tNight)}°</td>`).join('')}
        </tr>
        <tr>
          <td class="l"><b>Осадки (% дней)</b></td>
          ${cityObj.months.map((m: any) => `<td>${Math.round(m.precipProb * 100)}%</td>`).join('')}
        </tr>
        <tr>
          <td class="l"><b>Ветер (м/с)</b></td>
          ${cityObj.months.map((m: any) => `<td>${m.avgWind}</td>`).join('')}
        </tr>
        <tr>
          <td class="l"><b>Влажность</b></td>
          ${cityObj.months.map((m: any) => `<td>${m.humidity}%</td>`).join('')}
        </tr>
      </tbody>
    </table>
  </div>` : '';

  app.innerHTML = `
  <div class="comp-banner" style="background:linear-gradient(135deg, #0369a1, #0284c7);color:#fff">
    <div style="font-size:36px;margin-right:14px">🌤️</div>
    <div>
      <h1 class="comp-banner-title" style="color:#fff">Погода и климат футбольных городов</h1>
      <div class="comp-banner-sub" style="color:#e0f2fe">Климатическая база среднестатистических метеоданных для каждого дня и каждого матча</div>
    </div>
  </div>

  <div class="panel" style="margin-top:16px">
    <div class="row sp" style="flex-wrap:wrap;gap:12px">
      <div style="flex:1;min-width:240px">
        <label style="font-size:12px;font-weight:700;color:var(--muted);display:block;margin-bottom:4px">ГОРОД КЛУБА</label>
        <select id="weather_city_sel" style="width:100%;font-size:15px;padding:8px 12px;border-radius:6px;border:1px solid var(--line)">
          ${cities.map((c: any) => `<option value="${e(c.city)}" ${c.city === __cliCtx.WEATHER_CITY ? 'selected' : ''}>${e(c.city)} ${c.region ? '· ' + e(c.region) : ''}</option>`).join('')}
        </select>
      </div>
      <div style="width:180px">
        <label style="font-size:12px;font-weight:700;color:var(--muted);display:block;margin-bottom:4px">ДАТА МАТЧА</label>
        <input type="date" id="weather_date_inp" value="${__cliCtx.WEATHER_DATE}" style="width:100%;font-size:15px;padding:7px 10px;border-radius:6px;border:1px solid var(--line)"/>
      </div>
      <div style="width:130px">
        <label style="font-size:12px;font-weight:700;color:var(--muted);display:block;margin-bottom:4px">ВРЕМЯ МАТЧА</label>
        <input type="time" id="weather_time_inp" value="${WEATHER_TIME}" style="width:100%;font-size:15px;padding:7px 10px;border-radius:6px;border:1px solid var(--line)"/>
      </div>
    </div>

    ${cityTeams.length ? `
    <div style="margin-top:12px;display:flex;align-items:center;gap:8px;flex-wrap:wrap">
      <span class="muted small">Клубы в этом городе:</span>
      ${cityTeams.map((t: any) => `<a href="#/fixtures/${t.comp}" class="tag" style="font-weight:700;display:inline-flex;align-items:center;gap:6px"><img src="${teamLogo(t.id)}" style="width:16px;height:16px" alt=""/>${e(t.name)} (${e(compName(t.comp))})</a>`).join('')}
    </div>` : ''}
  </div>

  ${w ? `
  <div class="panel" style="background:#f0f9ff;border:1.5px solid #7dd3fc;margin-top:16px">
    <div class="row sp" style="align-items:center;flex-wrap:wrap;gap:16px">
      <div style="display:flex;align-items:center;gap:16px">
        <div style="font-size:48px;line-height:1">${w.icon || '🌤️'}</div>
        <div>
          <div style="font-size:28px;font-weight:800;color:#0369a1">${w.temp > 0 ? '+' : ''}${w.temp}°C</div>
          <div style="font-size:15px;font-weight:600;color:#0284c7">${e(w.condition)}</div>
          <div class="small muted">Ощущается как ${w.feelsLike > 0 ? '+' : ''}${w.feelsLike}°C</div>
        </div>
      </div>
      <div style="display:flex;gap:20px;flex-wrap:wrap;font-size:13.5px;color:#0c4a6e">
        <div>
          <div>💨 <b>Ветер:</b> ${w.wind} м/с (${e(w.windDir)})</div>
          <div style="margin-top:4px">💧 <b>Влажность:</b> ${w.humidity}%</div>
        </div>
        <div>
          <div>🌡 <b>Давление:</b> ${w.pressure} мм рт. ст.</div>
          <div style="margin-top:4px">🌧 <b>Осадки:</b> ${e(w.precipitation)}</div>
        </div>
      </div>
    </div>
    <div style="margin-top:14px;padding:8px 12px;background:#ffffffcc;border-radius:6px;border:1px dashed #38bdf8;font-size:13.5px;color:#0369a1">
      🌱 <b>Состояние поля:</b> ${e(w.pitch)}
    </div>
    ${w.sourceLabel ? `<div class="small muted" style="margin-top:8px">📡 <b>Источник:</b> ${e(w.sourceLabel)}</div>` : ''}
  </div>` : ''}

  ${monthRows}

  ${cityFixtures.length ? `
  <div class="panel" style="margin-top:16px">
    <h3>Матчи в г. ${e(__cliCtx.WEATHER_CITY)}</h3>
    <div style="margin-top:10px">${cityFixtures.map(fxRow).join('')}</div>
  </div>` : ''}
  `;

  const wCitySel = $('#weather_city_sel');
  if (wCitySel) wCitySel.onchange = (ev: any) => {
    __cliCtx.WEATHER_CITY = ev.target.value;
    pgWeather(app);
  };
  const wDateInp = $('#weather_date_inp');
  if (wDateInp) wDateInp.onchange = (ev: any) => {
    __cliCtx.WEATHER_DATE = ev.target.value;
    pgWeather(app);
  };
  const wTimeInp = $('#weather_time_inp');
  if (wTimeInp) wTimeInp.onchange = (ev: any) => {
    WEATHER_TIME = ev.target.value || '17:00';
    pgWeather(app);
  };
}
document.body.addEventListener('click', (ev: any) => {
  const el = ev.target.closest('[data-open-team-stats]');
  if (el) {
    ev.preventDefault();
    const tid = el.dataset.openTeamStats;
    if (tid) showTeamStatsModal(tid);
  }
});

// Register extracted page & UI block modules before boot()
registerClientModals(__cliCtx);
registerClientCupFixtures(__cliCtx);
registerClientMatch(__cliCtx);
registerClientLeaders(__cliCtx);
registerClientTeamStats(__cliCtx);
registerClientClub(__cliCtx);
registerClientLineup(__cliCtx);
registerClientAdmin(__cliCtx);
registerClientNationalDraw(__cliCtx);

boot();
(function initRealPresenceTracker() {
  let clientId: any = null;
  try {
    clientId = localStorage.getItem('rpl_presence_client_id');
    if (!clientId) {
      clientId = 'cl_' + Math.random().toString(36).substring(2, 10) + Date.now().toString(36);
      localStorage.setItem('rpl_presence_client_id', clientId);
    }
  } catch (e: any) {
    clientId = 'cl_temp_' + Math.random().toString(36).substring(2, 8);
  }

  async function pingPresence(force: any = false) {
    if (!force && document.hidden) return;
    try {
      const isWatching = location.hash.startsWith('#/draw');
      const payload = {
        clientId,
        page: location.hash || '/',
        watchingDraw: isWatching,
        teamId: window.S?.me?.teamId || '',
        teamName: window.S?.me?.teamName || '',
        role: window.S?.me?.role || 'visitor'
      };

      const res = await api('/presence/ping', payload);
      if (res && res.drawViewers !== undefined) {
        if (typeof __cliCtx.DRAW_CTX !== 'undefined') {
          __cliCtx.DRAW_CTX.viewers = res.drawViewers;
          if (res.peakViewers) __cliCtx.DRAW_CTX.peakViewers = res.peakViewers;
          if (typeof __cliCtx.updateDrawViewersDisplay === 'function') {
            __cliCtx.updateDrawViewersDisplay();
          }
        }
      }
    } catch (e: any) {
      // Игнорируем фоновые задержки пинга
    }
  }

  let lastPingAt = 0;
  setTimeout(() => {
    lastPingAt = Date.now();
    pingPresence();
  }, 6000);
  setInterval(() => {
    const isDraw = location.hash.startsWith('#/draw');
    const minInterval = isDraw ? 4000 : 20000;
    if (Date.now() - lastPingAt >= minInterval) {
      lastPingAt = Date.now();
      pingPresence();
    }
  }, 4000);
  window.addEventListener('hashchange', () => setTimeout(() => {
    lastPingAt = Date.now();
    pingPresence(true);
  }, 250));
})();
(window as any).__RPL_APP__ = {
  api,
  act,
  e,
  toast,
  modal,
  S,
  teamName: __cliCtx.teamName,
  teamLogo,
  compName,
  pgClub: __cliCtx.pgClub,
  pgNational: __cliCtx.pgNational,
  pgAdmin: __cliCtx.pgAdmin,
  openAdminTab: (tab: any) => { __cliCtx.AT = tab; if (location.hash === '#/admin') { const app = $('#app'); if (app) __cliCtx.pgAdmin(app); } else { location.hash = '#/admin'; } },
  getClubTid: () => __cliCtx.CLUB_TID
};
const _lazyModCache = new Map<string, Promise<any>>();
function loadLazyModule<T = any>(
  key: string,
  loader: () => Promise<any>,
  getter: () => T | undefined,
  errMsg: string
): Promise<T> {
  const existing = getter();
  if (existing) return Promise.resolve(existing);
  const cached = _lazyModCache.get(key);
  if (cached) return cached;
  const p = loader()
    .then(() => {
      const mod = getter();
      if (!mod) throw new Error(errMsg);
      return mod;
    })
    .catch((err) => {
      _lazyModCache.delete(key);
      throw err;
    });
  _lazyModCache.set(key, p);
  return p;
}
function ensureExt() {
  if (window.__RPL_EXT__) return Promise.resolve(window.__RPL_EXT__);
  return loadLazyModule('ext', () => import('./ads_predictions_client.ts'), () => window.__RPL_EXT__, 'Модуль прогнозов и рекламы не загрузился');
}
function ensureLogistics() {
  return loadLazyModule('logistics', () => import('./away_logistics_client.ts'), () => window.__RPL_LOGISTICS__, 'Модуль выездной логистики не загрузился');
}
function ensureCamps() {
  return loadLazyModule('camps', () => import('./camps_tournaments_client.ts'), () => window.__RPL_CAMPS__, 'Модуль сборов и турниров не загрузился');
}
function ensureFines() {
  return loadLazyModule('fines', () => import('./fines_fairplay_client.ts'), () => window.__RPL_FINES__, 'Модуль КДК и Фэйр-плэй не загрузился');
}
function ensureBonuses() {
  return loadLazyModule('bonuses', () => import('./match_bonuses_client.ts'), () => window.__RPL_BONUSES__, 'Модуль премиальных не загрузился');
}
function ensureMorale() {
  return loadLazyModule('morale', () => import('./player_morale_client.ts'), () => window.__RPL_MORALE__, 'Модуль настроения игроков не загрузился');
}
function ensureBank() {
  return loadLazyModule('bank', () => import('./club_bank_client.ts'), () => window.__RPL_BANK__, 'Банковский модуль не загрузился');
}
function ensureChannels() {
  return loadLazyModule('channels', () => import('./channels_admin_client.ts'), () => window.__RPL_CHANNELS__, 'Модуль каналов не загрузился');
}
function ensureMatchTv() {
  return loadLazyModule('matchtv', () => import('./matchtv_show_client.ts'), () => window.__RPL_MATCHTV__, 'Модуль телепрограммы ТВ не загрузился');
}
function ensureStadiums() {
  return loadLazyModule('stadiums', () => import('./stadiums_client.ts'), () => window.__RPL_STADIUMS__, 'Модуль стадионов не загрузился');
}
function ensureStadiumAct() {
  return loadLazyModule('stadiumAct', () => import('./stadium_activities_client.ts'), () => window.__RPL_STADIUM_ACT__, 'Модуль стадионных активностей не загрузился');
}
function ensureAdvStats() {
  return loadLazyModule('advStats', () => import('./advanced_stats_client.ts'), () => window.__RPL_ADV_STATS__, 'Модуль расширенной статистики не загрузился');
}
function ensureAnalytics() {
  return loadLazyModule('analytics', () => import('./analytics_wrapped_client.ts'), () => window.__RPL_ANALYTICS__, 'Модуль статистики и итогов года не загрузился');
}
function ensureBoardGoals() {
  return loadLazyModule('boardGoals', () => import('./board_goals_client.ts'), () => window.__RPL_BOARD_GOALS__, 'Модуль целей Совета директоров не загрузился');
}
function ensureFanAwards() {
  return loadLazyModule('fanAwards', () => import('./fan_awards_client.ts'), () => window.__RPL_FAN_AWARDS__, 'Модуль зрительских симпатий не загрузился');
}
function ensureStability() {
  if (window.__RPL_STABILITY__) return Promise.resolve(window.__RPL_STABILITY__);
  return loadLazyModule('stability', () => import('./stability_client.ts'), () => window.__RPL_STABILITY__, 'Модуль стабильности не загрузился');
}
function ensureGuide() {
  return loadLazyModule('guide', () => import('./guide_client.ts'), () => window.__RPL_GUIDE__, 'Модуль инструкции не загрузился');
}
document.addEventListener('click', (ev: any) => {
  const btn = (ev.target as any) && (ev.target as any).closest ? ev.target.closest('[data-open-stadium]') : null;
  if (!btn) return;
  const sid = btn.getAttribute('data-open-stadium');
  if (!sid) return;
  ev.preventDefault();
  ensureStadiums().then((m: any) => m.openStadiumModal(sid)).catch(() => {});
});
(function(){
  var lastCenteredEl: any = null;
  function upd(){
    document.querySelectorAll('.wrap').forEach(function(w: any){
      var fits = w.scrollWidth <= w.clientWidth + 1;
      w.classList.toggle('no-scroll', fits);
      var h = w.previousElementSibling;
      if (h && h.classList && h.classList.contains('scroll-hint')) h.classList.toggle('off', fits);
    });
    if (window.innerWidth <= 1024) {
      document.querySelectorAll('.tabs button.on').forEach(function(btn: any){
        if (btn === lastCenteredEl) return;
        var parent = btn.parentElement;
        if (parent && parent.scrollWidth > parent.clientWidth + 4) {
          lastCenteredEl = btn;
          try {
            var targetLeft = btn.offsetLeft - Math.max(0, (parent.clientWidth - btn.offsetWidth) / 2);
            parent.scrollLeft = Math.max(0, targetLeft);
          } catch (e: any) {}
        }
      });
      if (document.documentElement.scrollLeft !== 0) {
        document.documentElement.scrollLeft = 0;
      }
      if (document.body.scrollLeft !== 0) {
        document.body.scrollLeft = 0;
      }
    }
  }
  var t: any; function later(){ clearTimeout(t); t = setTimeout(upd, 90); }
  window.addEventListener('resize', later);
  window.addEventListener('load', later);
  new MutationObserver(later).observe(document.documentElement, {childList:true, subtree:true});
})();
