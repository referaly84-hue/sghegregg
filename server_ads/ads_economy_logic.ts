import type { Request, Response } from 'express';
import crypto from 'crypto';

export interface AdsgramBlockDef {
  key: string;
  label: string;
  category: 'sponsors' | 'friendly' | 'predictions' | 'national' | 'interview' | 'transfers' | 'morale' | 'logistics' | 'community' | 'fan_awards';
  format: 'long' | 'short' | 'banner' | 'click_long';
  durationSec: number;
  requiresClick: boolean;
  defaultBlockId: string;
  maxPerCycle: number;
}

export const ADSGRAM_BLOCKS: AdsgramBlockDef[] = [
  {
    key: 'sponsor_long',
    label: 'Спонсор клуба (Газпром Нефть) — Длинная реклама (€1 000, лимит 10)',
    category: 'sponsors',
    format: 'long',
    durationSec: 30,
    requiresClick: false,
    defaultBlockId: '62768',
    maxPerCycle: 10,
  },
  {
    key: 'sponsor_short',
    label: 'Спонсор клуба (Т-Банк) — Короткая реклама (€500, лимит 10)',
    category: 'sponsors',
    format: 'short',
    durationSec: 10,
    requiresClick: false,
    defaultBlockId: 'int-62781',
    maxPerCycle: 10,
  },
  {
    key: 'sponsor_banner',
    label: 'Спонсор клуба (Аэрофлот) — Баннер / Task (€250, лимит 10)',
    category: 'sponsors',
    format: 'banner',
    durationSec: 5,
    requiresClick: false,
    defaultBlockId: 'task-62780',
    maxPerCycle: 10,
  },
  {
    key: 'rfs_bonus',
    label: 'Бонус от РФС — Премиум-реклама (€1 000 после 30/30)',
    category: 'sponsors',
    format: 'long',
    durationSec: 15,
    requiresClick: false,
    defaultBlockId: '62769',
    maxPerCycle: 30,
  },
  {
    key: 'friendly_request',
    label: 'Товарищеский матч — Подать заявку (большая реклама + клик)',
    category: 'friendly',
    format: 'click_long',
    durationSec: 30,
    requiresClick: true,
    defaultBlockId: '62771',
    maxPerCycle: 9,
  },
  {
    key: 'friendly_accept',
    label: 'Товарищеский матч — Принять приглашение (РПЛ)',
    category: 'friendly',
    format: 'short',
    durationSec: 10,
    requiresClick: false,
    defaultBlockId: 'int-62783',
    maxPerCycle: 30,
  },
  {
    key: 'nt_friendly_a',
    label: 'Матч со сборной России / U21 — Реклама 1 (лимит 30/сутки на блок, 100 на заявку)',
    category: 'friendly',
    format: 'long',
    durationSec: 15,
    requiresClick: false,
    defaultBlockId: '62777',
    maxPerCycle: 30,
  },
  {
    key: 'nt_friendly_b',
    label: 'Матч со сборной России / U21 — Реклама 2 (лимит 30/сутки на блок, 100 на заявку)',
    category: 'friendly',
    format: 'short',
    durationSec: 5,
    requiresClick: false,
    defaultBlockId: 'int-62784',
    maxPerCycle: 30,
  },
  {
    key: 'coins_short',
    label: 'Прогнозы — Быстрый пас (5с, +1 монета)',
    category: 'predictions',
    format: 'short',
    durationSec: 5,
    requiresClick: false,
    defaultBlockId: 'int-62782',
    maxPerCycle: 30,
  },
  {
    key: 'coins_banner',
    label: 'Прогнозы — Щит у поля (баннер, +2 монеты)',
    category: 'predictions',
    format: 'banner',
    durationSec: 5,
    requiresClick: false,
    defaultBlockId: 'task-62780',
    maxPerCycle: 30,
  },
  {
    key: 'coins_long',
    label: 'Прогнозы — Перерыв матча (30с, +3 монеты)',
    category: 'predictions',
    format: 'long',
    durationSec: 30,
    requiresClick: false,
    defaultBlockId: '62770',
    maxPerCycle: 30,
  },
  {
    key: 'nt_propose_player',
    label: 'Сборная России — Предложить игрока в сборную',
    category: 'national',
    format: 'short',
    durationSec: 10,
    requiresClick: false,
    defaultBlockId: '62772',
    maxPerCycle: 30,
  },
  {
    key: 'nt_vote_player',
    label: 'Сборная России — Голосовать за игрока в сборную',
    category: 'national',
    format: 'short',
    durationSec: 5,
    requiresClick: false,
    defaultBlockId: 'int-62812',
    maxPerCycle: 30,
  },
  {
    key: 'nt_propose_opp',
    label: 'Сборная России — Предложить соперника на матч',
    category: 'national',
    format: 'short',
    durationSec: 10,
    requiresClick: false,
    defaultBlockId: '62773',
    maxPerCycle: 30,
  },
  {
    key: 'nt_vote_opp',
    label: 'Сборная России — Голосовать за соперника сборной',
    category: 'national',
    format: 'short',
    durationSec: 5,
    requiresClick: false,
    defaultBlockId: 'int-62815',
    maxPerCycle: 30,
  },
  {
    key: 'nt_u21_propose_player',
    label: 'Сборная России U21 — Предложить игрока в сборную',
    category: 'national',
    format: 'short',
    durationSec: 10,
    requiresClick: false,
    defaultBlockId: '62774',
    maxPerCycle: 30,
  },
  {
    key: 'nt_u21_vote_player',
    label: 'Сборная России U21 — Голосовать за игрока в сборную',
    category: 'national',
    format: 'short',
    durationSec: 5,
    requiresClick: false,
    defaultBlockId: 'int-62813',
    maxPerCycle: 30,
  },
  {
    key: 'nt_u21_propose_opp',
    label: 'Сборная России U21 — Предложить соперника на матч',
    category: 'national',
    format: 'short',
    durationSec: 10,
    requiresClick: false,
    defaultBlockId: '62775',
    maxPerCycle: 30,
  },
  {
    key: 'nt_u21_vote_opp',
    label: 'Сборная России U21 — Голосовать за соперника сборной',
    category: 'national',
    format: 'short',
    durationSec: 5,
    requiresClick: false,
    defaultBlockId: 'int-62815',
    maxPerCycle: 30,
  },
  {
    key: 'interview_ask',
    label: 'Интервью после матча — Задать вопрос игроку',
    category: 'interview',
    format: 'short',
    durationSec: 5,
    requiresClick: false,
    defaultBlockId: 'int-62814',
    maxPerCycle: 50,
  },
  {
    key: 'transfer_request',
    label: 'Трансферы — Подача заявки на трансфер (РПЛ / Европа / Свободные агенты)',
    category: 'transfers',
    format: 'short',
    durationSec: 5,
    requiresClick: false,
    defaultBlockId: 'int-62816',
    maxPerCycle: 100,
  },
  {
    key: 'player_talk',
    label: 'Настроение — Поговорить с игроком (1 раз за ТО, клик обязателен, перерыв 3 мин)',
    category: 'morale',
    format: 'click_long',
    durationSec: 15,
    requiresClick: true,
    defaultBlockId: '62767',
    maxPerCycle: 100,
  },
  {
    key: 'logistics_note',
    label: 'Выездная логистика — Особое поручение начальнику команды (реклама с кликом)',
    category: 'logistics',
    format: 'click_long',
    durationSec: 15,
    requiresClick: true,
    defaultBlockId: '62847',
    maxPerCycle: 100,
  },
  {
    key: 'community_long',
    label: 'Общество — Длинная реклама (выполнение задачи 1/2, клик обязателен, перерыв 2 мин)',
    category: 'community',
    format: 'click_long',
    durationSec: 30,
    requiresClick: true,
    defaultBlockId: '63414',
    maxPerCycle: 5,
  },
  {
    key: 'community_short',
    label: 'Общество — Короткая реклама (выполнение задачи 2/2, клик обязателен, перерыв 2 мин)',
    category: 'community',
    format: 'short',
    durationSec: 5,
    requiresClick: true,
    defaultBlockId: 'int-63413',
    maxPerCycle: 5,
  },
  {
    key: 'fan_awards_vote',
    label: 'Зрительские симпатии — Голосование (месяц / полгода / год)',
    category: 'fan_awards',
    format: 'short',
    durationSec: 5,
    requiresClick: false,
    defaultBlockId: 'int-65712',
    maxPerCycle: 100,
  },
];

export interface SponsorConfig {
  id: string;
  name: string;
  tagline: string;
  description: string;
  blockKey: 'sponsor_long' | 'sponsor_short' | 'sponsor_banner' | 'sponsor_mgram';
  formatLabel: string;
  rewardEur: number;
  maxViews: number;
  unlimited?: boolean;
  approvalRate: number;
  accentColor: string;
}

export const SPONSORS: SponsorConfig[] = [
  {
    id: 'gazprom_neft',
    name: 'Газпром Нефть',
    tagline: 'Генеральный спонсор клуба',
    description: 'Длинная реклама Adsgram (30 сек): +€1 000 в бюджет за каждый одобренный просмотр (одобрение 95/5). Лимит: 10 показов за 24 часа.',
    blockKey: 'sponsor_long',
    formatLabel: 'Adsgram · 30с видео',
    rewardEur: 1000,
    maxViews: 10,
    unlimited: false,
    approvalRate: 0.95,
    accentColor: '#0284c7',
  },
  {
    id: 'tbank',
    name: 'Т-Банк',
    tagline: 'Финансовый партнёр клуба',
    description: 'Короткая реклама Adsgram (10 сек): +€500 в бюджет за каждый одобренный просмотр (одобрение 95/5). Лимит: 10 показов за 24 часа.',
    blockKey: 'sponsor_short',
    formatLabel: 'Adsgram · 10с короткая',
    rewardEur: 500,
    maxViews: 10,
    unlimited: false,
    approvalRate: 0.95,
    accentColor: '#ca8a04',
  },
  {
    id: 'aeroflot',
    name: 'Аэрофлот',
    tagline: 'Официальный перевозчик',
    description: 'Баннерная реклама Adsgram (Task): +€250 в бюджет за каждый одобренный просмотр (одобрение 95/5). Лимит: 10 показов за 24 часа.',
    blockKey: 'sponsor_banner',
    formatLabel: 'Adsgram · баннер / Task',
    rewardEur: 250,
    maxViews: 10,
    unlimited: false,
    approvalRate: 0.95,
    accentColor: '#1d4ed8',
  },
];

export const MGRAM_SPONSOR_CONFIG: SponsorConfig = {
  id: 'mgram',
  name: 'MGRAM — Безлимитный спонсор',
  tagline: 'Отдельный рекламный блок без ограничений',
  description: 'Отдельный блок рекламы MGRAM без суточных лимитов и ограничений по показам: +€1 000 в бюджет за каждый одобренный просмотр (одобрение 95/5, пауза 2 сек). Не тратит лимиты Adsgram и не идёт в прогресс РФС.',
  blockKey: 'sponsor_mgram',
  formatLabel: 'MGRAM · без ограничений',
  rewardEur: 1000,
  maxViews: 0,
  unlimited: true,
  approvalRate: 0.95,
  accentColor: '#6d28d9',
};

export const CYCLE_MS = 24 * 60 * 60 * 1000;
export const AD_COOLDOWN_MS = 2 * 60 * 1000;
export const TRANSFER_COOLDOWN_MS = 60 * 1000;
export const PLAYER_TALK_REQUIRED_BLOCK_ID = '62767';
export const PLAYER_TALK_COOLDOWN_MS = 3 * 60 * 1000;
export const FRIENDLY_BREAK_LIMIT = 9;
export const STARTER_COINS = 5;
export const RFS_REQUIRED_VIEWS = 30;
export const PREDICTION_AD_MAX_PER_CYCLE = 30;
export const NATIONAL_AD_MAX_PER_DAY = 30;
export const LINKNI_SPONSOR_REWARD_EUR = 1000;
export const LINKNI_SPONSOR_MAX_VIEWS = 10;
export const LINKNI_PREDICTIONS_REWARD_COINS = 4;
export const LINKNI_PREDICTIONS_MAX_VIEWS = 30;
export const DEFAULT_FLYERO_INTERVAL_HOURS = 24;
export const DEFAULT_FLYERO_TASKS_LIMIT = 1;
export const AD_SESSION_TTL_MS = 60 * 60 * 1000;
export const MGRAM_BASE_URL = 'https://api.mgram.biz';
export const MGRAM_COOLDOWN_MS = 2000;

export function getCooldownLeftMs(lastAt: any): number {
  const ts = Number(lastAt || 0);
  if (!ts) return 0;
  return Math.max(0, ts + AD_COOLDOWN_MS - Date.now());
}

/* ───────── Товарищеский матч со сборной России / U21: 100 реклам ─────────
   Два блока (nt_friendly_a и nt_friendly_b) начисляются в общий счётчик клуба (st.points).
   Лимит — 30 просмотров за 24 часа на КАЖДЫЙ блок отдельно, пауза между просмотрами блока — 3 минуты.
   Просмотры накапливаются на счёте клуба (в том числе свыше 100) и списываются только при подаче заявки (100).
   При отказе, отклонении, отзыве или истечении заявки возвращается 80 просмотров (а не 100). */
export const NT_FRIENDLY_BLOCK_KEYS = ['nt_friendly_a', 'nt_friendly_b'] as const;
export const NT_FRIENDLY_REQUIRED_ADS = 100;
export const NT_FRIENDLY_REFUND_ADS = 80;
export const NT_FRIENDLY_DAILY_LIMIT = 30;
export const NT_FRIENDLY_COOLDOWN_MS = 3 * 60 * 1000;

function ensureNtFriendlyState(db: any, teamId: string) {
  db.ntFriendlyAds ||= {};
  let st = db.ntFriendlyAds[teamId];
  if (!st || typeof st !== 'object') {
    st = { points: 0, total: 0, spent: 0, byBlock: {}, blockCycles: {}, cycleStartedAt: 0, dayViews: 0, lastAdAt: 0 };
    db.ntFriendlyAds[teamId] = st;
  }
  const now = Date.now();
  st.points = Math.max(0, Number(st.points || 0));
  st.total = Math.max(0, Number(st.total || 0));
  st.spent = Math.max(0, Number(st.spent || 0));
  st.lastAdAt = Number(st.lastAdAt || 0);
  st.byBlock ||= {};

  if (!st.blockCycles || typeof st.blockCycles !== 'object') {
    st.blockCycles = {};
    const legacyActive = Number(st.cycleStartedAt || 0) > 0 && now - Number(st.cycleStartedAt) < CYCLE_MS;
    const legacyDayViews = legacyActive ? Math.max(0, Number(st.dayViews || 0)) : 0;
    for (const bk of NT_FRIENDLY_BLOCK_KEYS) {
      const seeded = legacyActive
        ? Math.min(NT_FRIENDLY_DAILY_LIMIT, legacyDayViews, Math.max(0, Number(st.byBlock[bk] || 0)))
        : 0;
      st.blockCycles[bk] = {
        cycleStartedAt: seeded > 0 ? Number(st.cycleStartedAt || 0) : 0,
        dayViews: seeded,
        lastAdAt: seeded > 0 ? st.lastAdAt : 0,
      };
    }
  }

  for (const bk of NT_FRIENDLY_BLOCK_KEYS) {
    let bc = st.blockCycles[bk];
    if (!bc || typeof bc !== 'object') {
      bc = { cycleStartedAt: 0, dayViews: 0, lastAdAt: 0 };
      st.blockCycles[bk] = bc;
    }
    bc.cycleStartedAt = Number(bc.cycleStartedAt || 0);
    bc.dayViews = Math.max(0, Number(bc.dayViews || 0));
    bc.lastAdAt = Number(bc.lastAdAt || 0);
    if (bc.cycleStartedAt > 0 && now - bc.cycleStartedAt >= CYCLE_MS) {
      bc.cycleStartedAt = 0;
      bc.dayViews = 0;
      bc.lastAdAt = 0;
    }
  }
  return st;
}

export function getNtFriendlyAdSummary(db: any, teamId: string) {
  const st = ensureNtFriendlyState(db, teamId);
  const now = Date.now();
  const blocks: Record<string, {
    blockKey: string;
    dailyLimit: number;
    dailyUsed: number;
    limitReached: boolean;
    limitResetsAt: number | null;
    cooldownMs: number;
    cooldownRemainingMs: number;
    nextAvailableAt: number | null;
    totalViews: number;
  }> = {};

  let totalDailyUsed = 0;
  let allLimitsReached = true;
  let minCdLeft = 0;
  let hasReadyBlock = false;

  for (const bk of NT_FRIENDLY_BLOCK_KEYS) {
    const bc = st.blockCycles[bk];
    const dailyUsed = Math.min(NT_FRIENDLY_DAILY_LIMIT, bc.dayViews);
    const limitReached = dailyUsed >= NT_FRIENDLY_DAILY_LIMIT;
    const cdLeft = limitReached ? 0 : (bc.lastAdAt ? Math.max(0, bc.lastAdAt + NT_FRIENDLY_COOLDOWN_MS - now) : 0);
    totalDailyUsed += dailyUsed;
    if (!limitReached) {
      allLimitsReached = false;
      if (cdLeft === 0) hasReadyBlock = true;
      else if (minCdLeft === 0 || cdLeft < minCdLeft) minCdLeft = cdLeft;
    }
    blocks[bk] = {
      blockKey: bk,
      dailyLimit: NT_FRIENDLY_DAILY_LIMIT,
      dailyUsed,
      limitReached,
      limitResetsAt: limitReached && bc.cycleStartedAt ? bc.cycleStartedAt + CYCLE_MS : null,
      cooldownMs: NT_FRIENDLY_COOLDOWN_MS,
      cooldownRemainingMs: cdLeft,
      nextAvailableAt: cdLeft > 0 ? now + cdLeft : null,
      totalViews: Number(st.byBlock[bk] || 0),
    };
  }

  const effectiveCd = hasReadyBlock ? 0 : minCdLeft;

  return {
    required: NT_FRIENDLY_REQUIRED_ADS,
    refundAds: NT_FRIENDLY_REFUND_ADS,
    points: st.points,
    total: st.total,
    spent: st.spent,
    ready: st.points >= NT_FRIENDLY_REQUIRED_ADS,
    dailyLimit: NT_FRIENDLY_DAILY_LIMIT,
    dailyUsed: totalDailyUsed,
    limitReached: allLimitsReached,
    limitResetsAt: null,
    cooldownMs: NT_FRIENDLY_COOLDOWN_MS,
    cooldownRemainingMs: effectiveCd,
    nextAvailableAt: effectiveCd > 0 ? now + effectiveCd : null,
    blocks,
    byBlock: { ...st.byBlock },
    blockKeys: [...NT_FRIENDLY_BLOCK_KEYS],
  };
}

export function checkNtFriendlyAdAllowed(
  db: any,
  teamId: string,
  blockKey?: string
): { ok: true } | { ok: false; error: string } {
  const st = ensureNtFriendlyState(db, teamId);
  const bk = (NT_FRIENDLY_BLOCK_KEYS as readonly string[]).includes(String(blockKey || ''))
    ? (blockKey as (typeof NT_FRIENDLY_BLOCK_KEYS)[number])
    : null;
  if (blockKey && !bk) {
    return { ok: false, error: 'Неизвестный рекламный блок для матча со сборной.' };
  }
  const keysToCheck = bk ? [bk] : [...NT_FRIENDLY_BLOCK_KEYS];
  let lastErr = '';
  for (const k of keysToCheck) {
    const bc = st.blockCycles[k];
    if (bc.dayViews >= NT_FRIENDLY_DAILY_LIMIT) {
      lastErr = `Дневной лимит этого блока исчерпан (${NT_FRIENDLY_DAILY_LIMIT}/${NT_FRIENDLY_DAILY_LIMIT}). Можно смотреть другой блок или дождаться обновления лимита.`;
      continue;
    }
    const cdLeft = bc.lastAdAt ? Math.max(0, bc.lastAdAt + NT_FRIENDLY_COOLDOWN_MS - Date.now()) : 0;
    if (cdLeft > 0) {
      lastErr = `Перерыв между просмотрами этого блока: подождите ещё ${fmtCooldownWords(cdLeft)}.`;
      continue;
    }
    return { ok: true };
  }
  return { ok: false, error: lastErr || 'Реклама временно недоступна.' };
}

/** Засчитывает один просмотр (adProof от /api/ads/complete) на счёт клуба. */
export function creditNtFriendlyAd(
  ctx: AdServerContext,
  teamId: string,
  blockKey: string,
  actorKey: string,
  adProof?: string
): { ok: true } | { ok: false; error: string } {
  const db = ctx.getDb();
  if (!(NT_FRIENDLY_BLOCK_KEYS as readonly string[]).includes(blockKey)) {
    recordAdFailure(ctx, {
      stage: 'credit',
      category: 'config_block',
      blockKey,
      actorKey,
      userMistake: 'Передан неизвестный ключ рекламного блока для матча со сборной.',
      howToFix: 'Обновите страницу или выберите один из двух доступных рекламных блоков.',
      detail: `creditNtFriendlyAd: неизвестный blockKey=${blockKey}`,
    });
    return { ok: false, error: 'Неизвестный рекламный блок для матча со сборной.' };
  }
  const isMgram = isVerifiedMgramProof(adProof, blockKey, actorKey, actorKey.startsWith('club:') ? 'admin' : undefined);
  if (!isMgram) {
    const chk = checkNtFriendlyAdAllowed(db, teamId, blockKey);
    if (!chk.ok) {
      recordAdFailure(ctx, {
        stage: 'credit',
        blockKey,
        actorKey,
        detail: chk.error,
      });
      return chk;
    }
  }
  const v = verifyAndConsumeAdProof(adProof, blockKey, actorKey, false, actorKey.startsWith('club:') ? 'admin' : undefined);
  if (!v.ok) return v;
  const st = ensureNtFriendlyState(db, teamId);
  const bc = st.blockCycles[blockKey];
  const now = Date.now();
  if (!isMgram) {
    if (!bc.cycleStartedAt) bc.cycleStartedAt = now;
    bc.dayViews += 1;
    bc.lastAdAt = now;
    st.lastAdAt = now;
  } else {
    st.mgramTotal = Number(st.mgramTotal || 0) + 1;
  }
  st.points += 1;
  st.total += 1;
  st.byBlock[blockKey] = Number(st.byBlock[blockKey] || 0) + 1;
  pushAdEvent(ctx, {
    type: 'credit',
    blockKey,
    blockId: isMgram ? 'mgram' : (getAdsgramBlocks(db)[blockKey] || blockKey),
    actorKey,
    detail: isMgram
      ? `Матч со сборной MGRAM (${blockKey}): на счёте клуба ${st.points} просм.`
      : `Матч со сборной (${blockKey}): на счёте клуба ${st.points} просм. (блок ${bc.dayViews}/${NT_FRIENDLY_DAILY_LIMIT})`,
  });
  return { ok: true };
}

/** Списывает 100 просмотров со счёта клуба при подаче заявки. */
export function spendNtFriendlyAds(db: any, teamId: string): { ok: true } | { ok: false; error: string } {
  const st = ensureNtFriendlyState(db, teamId);
  if (st.points < NT_FRIENDLY_REQUIRED_ADS) {
    return { ok: false, error: `Для заявки нужно ${NT_FRIENDLY_REQUIRED_ADS} просмотров рекламы, на счёте клуба ${st.points}.` };
  }
  st.points -= NT_FRIENDLY_REQUIRED_ADS;
  st.spent += NT_FRIENDLY_REQUIRED_ADS;
  return { ok: true };
}

/** Возвращает 80 просмотров на счёт клуба, если заявка отклонена / отозвана / истекла. */
export function refundNtFriendlyAds(db: any, teamId: string) {
  const st = ensureNtFriendlyState(db, teamId);
  st.points += NT_FRIENDLY_REFUND_ADS;
  st.spent = Math.max(0, st.spent - NT_FRIENDLY_REFUND_ADS);
}

/* ───────── Задачи общества вне поля: макс. 5 за 24 часа + 2 рекламы (длинная и короткая) с кликом ───────── */
export const COMMUNITY_TASKS_MAX_PER_24H = 5;
export const COMMUNITY_AD_BLOCK_KEYS = ['community_long', 'community_short'] as const;

export interface CommunityTaskQuotaSummary {
  maxPerDay: number;
  used: number;
  remainingTasks: number;
  limitReached: boolean;
  resetAt: number | null;
  remainingMs: number;
  longDone: boolean;
  shortDone: boolean;
  adsWatchedCount: number;
  adsRequiredPerTask: number;
  taskUnlocked: boolean;
  mgramOverride?: boolean;
  requiresClick: boolean;
  cooldownMs: number;
  blocks: {
    community_long: {
      cooldownRemainingMs: number;
      nextAvailableAt: number | null;
    };
    community_short: {
      cooldownRemainingMs: number;
      nextAvailableAt: number | null;
    };
  };
}

function ensureCommunityTaskQuotaState(db: any, teamId: string) {
  db.communityTaskQuota ||= {};
  let st = db.communityTaskQuota[teamId];
  if (!st || typeof st !== 'object') {
    st = {
      completedTimestamps: [],
      longDone: false,
      shortDone: false,
      longWatchedAt: 0,
      shortWatchedAt: 0,
      lastAdAt: { community_long: 0, community_short: 0 },
      totalCompleted: 0,
    };
    db.communityTaskQuota[teamId] = st;
  }
  const now = Date.now();
  const rawTs = Array.isArray(st.completedTimestamps) ? st.completedTimestamps : [];
  st.completedTimestamps = rawTs
    .map((x: any) => Number(x || 0))
    .filter((ts: number) => Number.isFinite(ts) && ts > 0 && now - ts < CYCLE_MS)
    .sort((a: number, b: number) => a - b);

  // Expire dangling partial ad progress after 24h
  if (st.longDone && Number(st.longWatchedAt || 0) > 0 && now - Number(st.longWatchedAt) >= CYCLE_MS) {
    st.longDone = false;
    st.longWatchedAt = 0;
  }
  if (st.shortDone && Number(st.shortWatchedAt || 0) > 0 && now - Number(st.shortWatchedAt) >= CYCLE_MS) {
    st.shortDone = false;
    st.shortWatchedAt = 0;
  }
  if (st.completedTimestamps.length >= COMMUNITY_TASKS_MAX_PER_24H && !st.mgramOverride) {
    st.longDone = false;
    st.shortDone = false;
  }
  if (!st.lastAdAt || typeof st.lastAdAt !== 'object') {
    st.lastAdAt = {};
  }
  st.lastAdAt.community_long = Number(st.lastAdAt.community_long || st.longWatchedAt || 0);
  st.lastAdAt.community_short = Number(st.lastAdAt.community_short || st.shortWatchedAt || 0);
  st.longDone = !!st.longDone;
  st.shortDone = !!st.shortDone;
  st.mgramOverride = !!st.mgramOverride;
  st.totalCompleted = Math.max(0, Number(st.totalCompleted || 0));
  return st;
}

export function getCommunityTaskQuotaSummary(db: any, teamId: string): CommunityTaskQuotaSummary {
  const st = ensureCommunityTaskQuotaState(db, teamId);
  const now = Date.now();
  const used = st.completedTimestamps.length;
  const remainingTasks = Math.max(0, COMMUNITY_TASKS_MAX_PER_24H - used);
  const limitReached = used >= COMMUNITY_TASKS_MAX_PER_24H;
  const oldestTs = st.completedTimestamps[0] || 0;
  const resetAt = oldestTs ? oldestTs + CYCLE_MS : null;
  const remainingMs = resetAt ? Math.max(0, resetAt - now) : 0;
  const canUseSlot = !limitReached || !!st.mgramOverride;
  const longDone = canUseSlot && !!st.longDone;
  const shortDone = canUseSlot && !!st.shortDone;
  const longCdLeft = limitReached ? 0 : getCooldownLeftMs(st.lastAdAt.community_long);
  const shortCdLeft = limitReached ? 0 : getCooldownLeftMs(st.lastAdAt.community_short);
  return {
    maxPerDay: COMMUNITY_TASKS_MAX_PER_24H,
    used,
    remainingTasks,
    limitReached,
    resetAt,
    remainingMs,
    longDone,
    shortDone,
    adsWatchedCount: (longDone ? 1 : 0) + (shortDone ? 1 : 0),
    adsRequiredPerTask: 2,
    taskUnlocked: canUseSlot && longDone && shortDone,
    mgramOverride: !!st.mgramOverride,
    requiresClick: true,
    cooldownMs: AD_COOLDOWN_MS,
    blocks: {
      community_long: {
        cooldownRemainingMs: longCdLeft,
        nextAvailableAt: longCdLeft > 0 ? now + longCdLeft : null,
      },
      community_short: {
        cooldownRemainingMs: shortCdLeft,
        nextAvailableAt: shortCdLeft > 0 ? now + shortCdLeft : null,
      },
    },
  };
}

export function checkCommunityTaskAdAllowed(
  db: any,
  teamId: string,
  blockKey: string
): { ok: true } | { ok: false; error: string; isCooldown?: boolean } {
  if (!(COMMUNITY_AD_BLOCK_KEYS as readonly string[]).includes(String(blockKey || ''))) {
    return { ok: false, error: 'Неизвестный рекламный блок для задачи общества.' };
  }
  const q = getCommunityTaskQuotaSummary(db, teamId);
  if (q.limitReached) {
    return {
      ok: false,
      error: `За 24 часа можно выполнить максимум ${COMMUNITY_TASKS_MAX_PER_24H} задач общества (${q.used}/${COMMUNITY_TASKS_MAX_PER_24H}). Новый слот откроется через ${fmtCooldownWords(q.remainingMs)}.`,
    };
  }
  if (blockKey === 'community_long' && q.longDone) {
    return {
      ok: false,
      error: 'Длинная реклама для текущей задачи уже просмотрена и подтверждена. Осталось посмотреть короткую рекламу с кликом.',
    };
  }
  if (blockKey === 'community_short' && q.shortDone) {
    return {
      ok: false,
      error: 'Короткая реклама для текущей задачи уже просмотрена и подтверждена. Осталось посмотреть длинную рекламу с кликом.',
    };
  }
  const st = ensureCommunityTaskQuotaState(db, teamId);
  const cdLeft = getCooldownLeftMs(st.lastAdAt[blockKey]);
  if (cdLeft > 0) {
    return {
      ok: false,
      isCooldown: true,
      error: `Перерыв между просмотрами этого блока (2 мин): подождите ещё ${fmtCooldownWords(cdLeft)}.`,
    };
  }
  return { ok: true };
}

export function creditCommunityTaskAd(
  db: any,
  teamId: string,
  blockKey: string,
  actorKey: string,
  adProof?: string
): { ok: true; quota: CommunityTaskQuotaSummary } | { ok: false; error: string } {
  if (!(COMMUNITY_AD_BLOCK_KEYS as readonly string[]).includes(String(blockKey || ''))) {
    return { ok: false, error: 'Неизвестный рекламный блок для задачи общества.' };
  }
  const isMgram = isVerifiedMgramProof(adProof, blockKey, actorKey, actorKey.startsWith('club:') ? 'admin' : undefined);
  if (!isMgram) {
    const chk = checkCommunityTaskAdAllowed(db, teamId, blockKey);
    if (!chk.ok) {
      recordAdFailure(registeredAdCtx, {
        stage: 'credit',
        category: chk.isCooldown ? 'cooldown' : 'limit',
        blockKey,
        actorKey,
        detail: chk.error,
      });
      return chk;
    }
  }
  const v = verifyAndConsumeAdProof(
    adProof,
    blockKey,
    actorKey,
    true,
    actorKey.startsWith('club:') ? 'admin' : undefined
  );
  if (!v.ok) return v;

  const st = ensureCommunityTaskQuotaState(db, teamId);
  const now = Date.now();
  if (!isMgram) {
    st.lastAdAt[blockKey] = now;
  } else {
    st.mgramOverride = true;
  }
  if (blockKey === 'community_long') {
    st.longDone = true;
    st.longWatchedAt = now;
  } else {
    st.shortDone = true;
    st.shortWatchedAt = now;
  }
  const quota = getCommunityTaskQuotaSummary(db, teamId);
  pushAdEvent(registeredAdCtx, {
    type: 'credit',
    blockKey,
    blockId: isMgram ? 'mgram' : (getAdsgramBlocks(db)[blockKey] || blockKey),
    actorKey,
    detail: `Задача общества (${isMgram ? 'MGRAM · ' : ''}${blockKey === 'community_long' ? 'длинная' : 'короткая'}): прогресс ${quota.adsWatchedCount}/2 · за 24 ч ${quota.used}/${quota.maxPerDay}`,
  });
  return { ok: true, quota };
}

export function checkCommunityTaskReadyToExecute(
  db: any,
  teamId: string
): { ok: true; quota: CommunityTaskQuotaSummary } | { ok: false; error: string } {
  const st = ensureCommunityTaskQuotaState(db, teamId);
  const q = getCommunityTaskQuotaSummary(db, teamId);
  if (q.limitReached && !st.mgramOverride) {
    return {
      ok: false,
      error: `За 24 часа можно выполнить максимум ${COMMUNITY_TASKS_MAX_PER_24H} задач общества (${q.used}/${COMMUNITY_TASKS_MAX_PER_24H}). Новый слот откроется через ${fmtCooldownWords(q.remainingMs)}.`,
    };
  }
  if (!q.longDone && !q.shortDone) {
    return {
      ok: false,
      error: 'Для выполнения 1 задачи общества посмотрите 2 рекламы (длинную и короткую) через Adsgram или MGRAM.',
    };
  }
  if (!q.longDone) {
    return {
      ok: false,
      error: 'Для выполнения задачи осталось пройти длинную рекламу (Adsgram или MGRAM).',
    };
  }
  if (!q.shortDone) {
    return {
      ok: false,
      error: 'Для выполнения задачи осталось пройти короткую рекламу (Adsgram или MGRAM).',
    };
  }
  return { ok: true, quota: q };
}

export function consumeCommunityTaskCredit(
  db: any,
  teamId: string
): { ok: true; quota: CommunityTaskQuotaSummary } | { ok: false; error: string } {
  const ready = checkCommunityTaskReadyToExecute(db, teamId);
  if (!ready.ok) return ready;
  const st = ensureCommunityTaskQuotaState(db, teamId);
  st.completedTimestamps.push(Date.now());
  st.longDone = false;
  st.shortDone = false;
  st.mgramOverride = false;
  st.longWatchedAt = 0;
  st.shortWatchedAt = 0;
  st.totalCompleted = Number(st.totalCompleted || 0) + 1;
  return { ok: true, quota: getCommunityTaskQuotaSummary(db, teamId) };
}

export function fmtCooldownWords(ms: number): string {
  const sec = Math.max(1, Math.ceil(ms / 1000));
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return m > 0 ? `${m} мин ${String(s).padStart(2, '0')} сек` : `${s} сек`;
}


export interface AdServerContext {
  getDb: () => any;
  save: (dirtyKeys?: string | string[] | Set<string>) => void;
  S: () => string;
  team: (id: string) => any;
  tn: (id: string) => string;
  teamLogo: (id: string) => string;
  player: (id: string) => any;
  getMatch?: (id: string) => any;
  uid: () => string;
  needClub: (req: Request, res: Response, next: () => void) => void;
  admin: (req: Request, res: Response, next: () => void) => void;
  fail: (res: Response, msg: string, code?: number) => void;
  cleanTxt: (v: any, max?: number) => string;
  ensureNationalTeam: (teamType?: 'main' | 'u21') => any;
  ageOfPlayer?: (p: any) => number | null;
  ensureInitialBudgets: () => void;
  compName: (id: string) => string;
  getTgBotToken?: () => string;
  getSiteUrl?: () => string;
  getFlyeroApiKey?: () => string;
  saveFlyeroApiKey?: (key: string) => boolean;
  getMgramApiKey?: () => string;
  saveMgramApiKey?: (key: string) => boolean;
  getLinkniSellCode?: () => string;
  getMatchOfTheTourInfo?: (f: any) => { isMatchOfTheTour: boolean; reason: string; manual: boolean | null };
}


export function clampNum(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function roundCoins(v: number): number {
  return Math.round(Number(v || 0) * 100) / 100;
}

export interface PendingAdSession {
  token: string;
  blockKey: string;
  blockId: string;
  source?: 'adsgram' | 'mgram';
  actorKey: string;
  tgId: string;
  startedAt: number;
  minWatchMs: number;
  requiresClick: boolean;
  clicked: boolean;
  verified: boolean;
  verifiedAt?: number;
  s2sConfirmed?: boolean;
  consumed: boolean;
  isAdminTest?: boolean;
}

export const adSessions = new Map<string, PendingAdSession>();

interface SdkS2SRewardEntry {
  tgId: string;
  blockId: string;
  blockKey?: string;
  receivedAt: number;
  used: boolean;
}
export const recentSdkS2SRewards: SdkS2SRewardEntry[] = [];

export interface AdEventLogItem {
  id: string;
  ts: number;
  iso: string;
  type: 'start' | 'complete' | 'credit' | 'cancel' | 'error' | 's2s' | 's2s_fail';
  blockKey: string;
  blockId: string;
  actorKey: string;
  actorLabel: string;
  tgId: string;
  detail: string;
  durationMs?: number;
  eur?: number;
  coins?: number;
}

export const recentAdEvents: AdEventLogItem[] = [];
export const memAdCounters: Record<string, {
  started: number;
  completed: number;
  errors: number;
  cancels: number;
  s2sReceived: number;
  s2sMatched: number;
}> = {};
export const errorReasonCounts: Record<string, number> = {};

export function getMemBlockCounter(blockKey: string) {
  const k = blockKey || '__unknown__';
  if (!memAdCounters[k]) {
    memAdCounters[k] = { started: 0, completed: 0, errors: 0, cancels: 0, s2sReceived: 0, s2sMatched: 0 };
  }
  return memAdCounters[k];
}

export function ensureDbAdStat(db: any, blockKey: string) {
  db.adStats ||= {};
  if (!db.adStats[blockKey] || typeof db.adStats[blockKey] !== 'object') {
    db.adStats[blockKey] = {
      completed: 0,
      approved: 0,
      declined: 0,
      eur: 0,
      coins: 0,
      mgramCompleted: 0,
      mgramApproved: 0,
      mgramDeclined: 0,
      mgramEur: 0,
      mgramCoins: 0,
      lastAt: 0,
    };
  }
  return db.adStats[blockKey];
}

export function resolveActorLabelForLog(ctx: AdServerContext | null, actorKey: string, tgId?: string): string {
  if (!ctx) return actorKey || (tgId ? `TG #${tgId}` : 'Гость');
  try {
    const db = ctx.getDb();
    if (actorKey.startsWith('club:')) {
      const tid = actorKey.slice(5);
      const tName = ctx.tn(tid);
      const prof = db.ownerProfiles?.[actorKey];
      const extra = prof?.displayName ? ` (${prof.displayName})` : '';
      return tName ? `${tName}${extra}` : actorKey;
    }
    if (actorKey.startsWith('admin:')) return 'Администратор';
    const prof = db.ownerProfiles?.[actorKey];
    if (prof?.displayName) return prof.displayName;
    if (tgId && db.telegramUsers?.[`tg_${tgId}`]?.displayName) {
      return db.telegramUsers[`tg_${tgId}`].displayName;
    }
  } catch {}
  return tgId ? `TG #${tgId}` : (actorKey || 'Пользователь');
}

export function pushAdEvent(
  ctx: AdServerContext | null,
  ev: {
    type: AdEventLogItem['type'];
    blockKey: string;
    blockId: string;
    actorKey: string;
    tgId?: string;
    detail: string;
    durationMs?: number;
    eur?: number;
    coins?: number;
  }
) {
  const now = Date.now();
  const tgId = String(ev.tgId || '').replace(/[^0-9]/g, '').slice(0, 32);
  recentAdEvents.unshift({
    id: 'adev_' + now.toString(36) + '_' + Math.random().toString(36).slice(2, 6),
    ts: now,
    iso: new Date(now).toISOString(),
    type: ev.type,
    blockKey: ev.blockKey || '',
    blockId: ev.blockId || '',
    actorKey: ev.actorKey || '',
    actorLabel: resolveActorLabelForLog(ctx, ev.actorKey || '', tgId),
    tgId,
    detail: String(ev.detail || '').slice(0, 260),
    durationMs: ev.durationMs,
    eur: ev.eur,
    coins: ev.coins,
  });
  if (recentAdEvents.length > 250) recentAdEvents.length = 250;
}

export function bumpErrorReason(rawReason: string) {
  const clean = String(rawReason || '').trim().slice(0, 120);
  if (!clean) return;
  errorReasonCounts[clean] = (errorReasonCounts[clean] || 0) + 1;
}

export type AdErrorCategory =
  | 'skip_cancel'
  | 'no_click'
  | 'too_fast'
  | 'cooldown'
  | 'limit'
  | 'outside_telegram'
  | 's2s_fail'
  | 'no_ad'
  | 'sdk_blocked'
  | 'session_proof'
  | 'config_block'
  | 'other';

export const AD_ERROR_CATEGORY_LABELS: Record<AdErrorCategory, string> = {
  skip_cancel: 'Пропуск / закрытие',
  no_click: 'Не кликнул по рекламе',
  too_fast: 'Слишком быстро (антибот)',
  cooldown: 'Не выдержан перерыв',
  limit: 'Достигнут лимит',
  outside_telegram: 'Вне Telegram Mini App',
  s2s_fail: 'Нет S2S-подтверждения',
  no_ad: 'Adsgram не выдал рекламу',
  sdk_blocked: 'Блокировщик / сбой SDK',
  session_proof: 'Проблема с сессией',
  config_block: 'Неверный / не настроен Block ID',
  other: 'Отказ на проверке',
};

export interface AdErrorLogItem {
  id: string;
  ts: number;
  iso: string;
  stage: 'start' | 'sdk' | 'complete' | 'credit';
  stageLabel: string;
  category: AdErrorCategory;
  categoryLabel: string;
  blockKey: string;
  blockLabel: string;
  blockId: string;
  actorKey: string;
  actorLabel: string;
  tgId: string;
  tgUsername: string;
  teamId: string | null;
  teamName: string;
  userMistake: string;
  howToFix: string;
  detail: string;
  durationMs?: number;
  requiresClick?: boolean;
  clicked?: boolean;
}

const MAX_AD_ERROR_LOGS = 350;
export const fallbackAdErrorLogs: AdErrorLogItem[] = [];
let registeredAdCtx: AdServerContext | null = null;
export function setRegisteredAdCtx(ctx: AdServerContext) { registeredAdCtx = ctx; }

export function getAdErrorLogs(db: any): AdErrorLogItem[] {
  if (db && Array.isArray(db.adErrorLogs)) return db.adErrorLogs;
  return fallbackAdErrorLogs;
}

function diagnoseAdError(params: {
  stage: 'start' | 'sdk' | 'complete' | 'credit';
  category?: AdErrorCategory;
  reasonCode?: string;
  blockKey?: string;
  blockId?: string;
  tgId?: string;
  detail: string;
  durationMs?: number;
  minWatchMs?: number;
  requiresClick?: boolean;
  clicked?: boolean;
  userMistake?: string;
  howToFix?: string;
}): { category: AdErrorCategory; userMistake: string; howToFix: string } {
  const raw = String(params.detail || '').trim();
  const low = raw.toLowerCase();
  const rc = String(params.reasonCode || '').trim().toLowerCase();
  const hasTgId = Boolean(String(params.tgId || '').replace(/[^0-9]/g, ''));
  const secStr = params.durationMs !== undefined ? `${(params.durationMs / 1000).toFixed(1)} сек` : '';

  let category: AdErrorCategory | undefined = params.category;

  if (!category) {
    const isExplicitOutsideTg =
      rc === 'outside_telegram' ||
      /unable to retrieve launch parameters|open your app in telegram|nouserdata|открыт вне telegram|только внутри telegram|нет initdata|не передаёт параметры запуска|для строгой s2s-проверки.*откройте игру внутри telegram/i.test(low) ||
      (!hasTgId && /outside telegram|initdata|вне telegram|откройте игру.*telegram/i.test(low));
    const isSdkBlocked =
      rc === 'sdk_error' ||
      rc === 'too_long_session' ||
      /блокировщик|adblock|adsgram\.init|не загружен|<adsgram-task>|sdk_error|wrong prefix|is not active|is not found|url.*not equal|ontoolongsession|сессия устарела|сессия слишком долгая|session.*too old|restart the app|перезапустите приложение|onnonstopshow|failed to fetch|networkerror/i.test(low);

    if (rc === 'no_click' || /клик.*не зафиксирован|без клика|без обязательного клика|необходимо кликнуть/i.test(low)) {
      category = 'no_click';
    } else if (rc === 'fast_return' || /слишком быстро|too_fast|onfastreturn/i.test(low)) {
      category = 'too_fast';
    } else if (isSdkBlocked && rc !== 'outside_telegram') {
      category = 'sdk_blocked';
    } else if (isExplicitOutsideTg) {
      category = 'outside_telegram';
    } else if (rc === 'no_ad' || /no ads|bannernotfound|onbannernotfound|нет активных кампаний|не подобрана для показа|не найдено/i.test(low)) {
      category = 'no_ad';
    } else if (/s2s|reward url|reward callback/i.test(low)) {
      category = 's2s_fail';
    } else if (rc === 'skip' || rc === 'cancel' || /пропущ|skip|закрыл|закрыто|отменён|отменен|не была досмотрена|не завершён|не завершен|promise show\(\) отклонился/i.test(low)) {
      category = 'skip_cancel';
    } else if (/перерыв|подождите ещё|cooldown|несколько секунд/i.test(low)) {
      category = 'cooldown';
    } else if (/лимит|исчерпан|уже разговаривали|100 просмотров|30 просмотров/i.test(low)) {
      category = 'limit';
    } else if (/не настроен|заглушк|неизвестный рекламный блок|неверный id рекламного блока|block id/i.test(low)) {
      category = 'config_block';
    } else if (/сесси|использован|не принадлежит|истекл|не найдена|просмотреть рекламу/i.test(low)) {
      category = 'session_proof';
    } else {
      category = 'other';
    }
  }

  let userMistake = String(params.userMistake || '').trim();
  let howToFix = String(params.howToFix || '').trim();

  if (!userMistake) {
    switch (category) {
      case 'skip_cancel':
        userMistake = secStr
          ? `Пользователь закрыл или пропустил рекламу до завершения показа (через ${secStr}).`
          : 'Пользователь закрыл или пропустил рекламу до завершения показа.';
        howToFix = 'Не нажимать «Закрыть / Пропустить» и дождаться окончания таймера и выдачи награды.';
        break;
      case 'no_click':
        userMistake = `Пользователь досмотрел рекламу${secStr ? ` (${secStr})` : ''}, но НЕ кликнул / не перешёл по объявлению (для этого блока клик обязателен).`;
        howToFix = 'Во время показа обязательно нажать на само рекламное объявление/кнопку перехода, а не только закрывать окно.';
        break;
      case 'too_fast':
        userMistake = /onfastreturn|быстрый возврат/i.test(low)
          ? 'Пользователь перешёл в Task-задание и мгновенно вернулся назад, не дождавшись проверки.'
          : `Показ завершился подозрительно быстро (${secStr || 'меньше минимума'}), сервер сработал как антибот-защита.`;
        howToFix = 'Открыть рекламное объявление/задание, выдержать несколько секунд на странице и только потом вернуться.';
        break;
      case 'cooldown':
        userMistake = `Пользователь попытался посмотреть рекламу повторно, не дождавшись окончания обязательного перерыва (${raw}).`;
        howToFix = 'Дождаться окончания таймера перерыва и повторить просмотр.';
        break;
      case 'limit':
        userMistake = `Исчерпан суточный или турнирный лимит просмотров: ${raw}`;
        howToFix = 'Выбрать другой доступный рекламный блок или дождаться сброса суточного лимита.';
        break;
      case 'outside_telegram':
        userMistake = 'Игрок открыл приложение в обычном браузере вне Telegram Mini App, поэтому Telegram не передал данные пользователя для проверки Adsgram.';
        howToFix = 'Открыть игру именно внутри Telegram через кнопку Mini App в боте.';
        break;
      case 's2s_fail':
        userMistake = 'Клиент прислал завершение, но сервер Adsgram не прислал S2S Reward-подтверждение за 3 секунды (строгий режим S2S).';
        howToFix = 'Проверить Reward URL в кабинете Adsgram и стабильность интернета игрока (либо играть в Telegram Mini App с корректным tgId).';
        break;
      case 'no_ad':
        userMistake = 'У Adsgram в этот момент не оказалось подходящей рекламы (ошибка не на стороне игрока: пустой подбор / прогрев Mini App / нехватка кампаний).';
        howToFix = 'Подождать 1–2 минуты или попробовать нажать «Повторить» чуть позже.';
        break;
      case 'sdk_blocked':
        if (/сессия устарела|сессия слишком долгая|ontoolongsession|too old|restart the app|перезапустите приложение/i.test(low) || rc === 'too_long_session') {
          userMistake = 'Adsgram отклонил токен запуска Telegram (Mini App был открыт слишком давно).';
          howToFix = 'Закрыть и заново открыть Mini App в Telegram (чтобы Telegram выдал свежий initData для Adsgram).';
        } else {
          userMistake = `Не загрузился или оборвался скрипт/запрос Adsgram (${raw}). Причина: блокировщик/Private DNS (AdGuard), VPN или сетевая фильтрация домена adsgram.ai у провайдера.`;
          howToFix = 'Проверить доступность sad.adsgram.ai / api.adsgram.ai, отключить AdBlock/VPN/AdGuard DNS и перезапустить Mini App.';
        }
        break;
      case 'session_proof':
        userMistake = `Сессия показа не найдена на сервере (${raw}).`;
        howToFix = 'Повторить просмотр рекламы или воспользоваться кнопкой MGRAM.';
        break;
      case 'config_block':
        userMistake = `Административная или техническая проблема настройки рекламного блока: ${raw}`;
        howToFix = 'Проверить Block ID в разделе Админка → Реклама → Настройки блоков.';
        break;
      default:
        userMistake = `Действие после просмотра отклонено сервером: ${raw}`;
        howToFix = 'Проверить игровые условия действия перед повторным просмотром рекламы.';
        break;
    }
  }

  return { category, userMistake, howToFix };
}

export function recordAdFailure(
  ctx: AdServerContext | null,
  params: {
    stage: 'start' | 'sdk' | 'complete' | 'credit';
    category?: AdErrorCategory;
    reasonCode?: string;
    blockKey?: string;
    blockId?: string;
    actorKey?: string;
    tgId?: string;
    tgUsername?: string;
    durationMs?: number;
    minWatchMs?: number;
    requiresClick?: boolean;
    clicked?: boolean;
    detail: string;
    userMistake?: string;
    howToFix?: string;
  }
) {
  const now = Date.now();
  const blockKey = String(params.blockKey || '').trim();
  const def = ADSGRAM_BLOCKS.find((b) => b.key === blockKey);
  const db = ctx?.getDb();
  const configuredId = blockKey && db ? getAdsgramBlocks(db)[blockKey] : '';
  const blockId = String(params.blockId || configuredId || def?.defaultBlockId || '').trim();
  const actorKey = String(params.actorKey || '').trim();
  const teamId = actorKey.startsWith('club:') ? actorKey.slice(5) : null;
  const teamName = teamId && ctx ? (ctx.tn(teamId) || teamId) : '';
  const tgId = String(params.tgId || '').replace(/[^0-9]/g, '').slice(0, 32);

  let tgUsername = String(params.tgUsername || '').replace(/^@/, '').trim();
  if (!tgUsername && db) {
    const prof = actorKey ? db.ownerProfiles?.[actorKey] : null;
    const tgRec = tgId ? db.telegramUsers?.[`tg_${tgId}`] : null;
    tgUsername = String(prof?.telegramUsername || tgRec?.username || '').replace(/^@/, '').trim();
  }

  const stageLabelMap: Record<AdErrorLogItem['stage'], string> = {
    start: 'Перед показом',
    sdk: 'Во время показа SDK',
    complete: 'Проверка просмотра',
    credit: 'Начисление награды',
  };

  const diag = diagnoseAdError({ ...params, tgId });
  const item: AdErrorLogItem = {
    id: 'aderr_' + now.toString(36) + '_' + Math.random().toString(36).slice(2, 6),
    ts: now,
    iso: new Date(now).toISOString(),
    stage: params.stage,
    stageLabel: stageLabelMap[params.stage] || params.stage,
    category: diag.category,
    categoryLabel: AD_ERROR_CATEGORY_LABELS[diag.category] || diag.category,
    blockKey,
    blockLabel: def?.label || (blockKey || 'Неизвестный блок'),
    blockId: blockId || '—',
    actorKey,
    actorLabel: resolveActorLabelForLog(ctx, actorKey, tgId),
    tgId,
    tgUsername,
    teamId,
    teamName,
    userMistake: diag.userMistake.slice(0, 320),
    howToFix: diag.howToFix.slice(0, 260),
    detail: String(params.detail || '').slice(0, 280),
    durationMs: params.durationMs,
    requiresClick: params.requiresClick,
    clicked: params.clicked,
  };

  if (db) {
    if (!Array.isArray(db.adErrorLogs)) db.adErrorLogs = [];
    db.adErrorLogs.unshift(item);
    if (db.adErrorLogs.length > MAX_AD_ERROR_LOGS) {
      db.adErrorLogs.length = MAX_AD_ERROR_LOGS;
    }
    try {
      ctx?.save();
    } catch {}
  } else {
    fallbackAdErrorLogs.unshift(item);
    if (fallbackAdErrorLogs.length > MAX_AD_ERROR_LOGS) {
      fallbackAdErrorLogs.length = MAX_AD_ERROR_LOGS;
    }
  }
}

function resolveBlockKeyBySdkId(db: any, blockId: string): string {
  const clean = String(blockId || '').trim();
  if (!clean) return '';
  const bare = clean.replace(/^(int-|task-)/i, '');
  const blocks = getAdsgramBlocks(db);
  for (const def of ADSGRAM_BLOCKS) {
    const cfg = String(blocks[def.key] || '').trim();
    if (!cfg) continue;
    if (cfg === clean || (bare && cfg.replace(/^(int-|task-)/i, '') === bare)) {
      return def.key;
    }
  }
  return '';
}

export function pruneAdSessions() {
  const now = Date.now();
  for (const [k, v] of adSessions.entries()) {
    if (now - v.startedAt > AD_SESSION_TTL_MS) adSessions.delete(k);
  }
  while (recentSdkS2SRewards.length > 500) {
    recentSdkS2SRewards.shift();
  }
  for (let i = recentSdkS2SRewards.length - 1; i >= 0; i--) {
    if (now - recentSdkS2SRewards[i].receivedAt > 20 * 60 * 1000) {
      recentSdkS2SRewards.splice(i, 1);
    }
  }
}

export function isConfiguredAdsgramBlockId(def: AdsgramBlockDef | undefined, rawBlockId: string): boolean {
  const v = String(rawBlockId || '').trim();
  if (!def || !v) return false;
  return /^\d+$/.test(v) || /^task-\d+$/i.test(v) || /^int-\d+$/i.test(v);
}

export function recordSdkS2SReward(tgId: string, blockId: string, ctx?: AdServerContext) {
  pruneAdSessions();
  const cleanTg = String(tgId || '').replace(/[^0-9]/g, '').slice(0, 32);
  if (!cleanTg) return false;
  const cleanBlk = String(blockId || '').trim().slice(0, 64);
  const cleanBlkBare = cleanBlk.replace(/^(int-|task-)/i, '');
  const now = Date.now();
  let matchedBlockKey = ctx ? resolveBlockKeyBySdkId(ctx.getDb(), cleanBlk) : '';
  let matchedSession = false;
  // Mark any matching active session for this user as S2S confirmed
  for (const s of adSessions.values()) {
    const sBare = s.blockId.replace(/^(int-|task-)/i, '');
    if (
      !s.consumed &&
      s.tgId === cleanTg &&
      now - s.startedAt <= AD_SESSION_TTL_MS &&
      (!cleanBlk || cleanBlk === s.blockId || (cleanBlkBare && cleanBlkBare === sBare))
    ) {
      s.s2sConfirmed = true;
      matchedSession = true;
      if (!matchedBlockKey) matchedBlockKey = s.blockKey;
    }
  }
  recentSdkS2SRewards.push({
    tgId: cleanTg,
    blockId: cleanBlk,
    blockKey: matchedBlockKey || undefined,
    receivedAt: now,
    used: false,
  });
  const cnt = getMemBlockCounter(matchedBlockKey || '__unknown__');
  cnt.s2sReceived += 1;
  if (matchedSession) cnt.s2sMatched += 1;
  pushAdEvent(ctx || null, {
    type: 's2s',
    blockKey: matchedBlockKey,
    blockId: cleanBlk || '—',
    actorKey: `user:tg_${cleanTg}`,
    tgId: cleanTg,
    detail: matchedSession
      ? `S2S callback от Adsgram подтвердил активную сессию (${cleanBlk || 'без blockId'})`
      : `S2S callback получен (${cleanBlk || 'без blockId'})`,
  });
  return true;
}

export function consumeSdkS2SReward(tgId: string, blockId: string, startedAt: number): boolean {
  if (!tgId) return false;
  const now = Date.now();
  const blockBare = String(blockId || '').replace(/^(int-|task-)/i, '');
  for (let i = recentSdkS2SRewards.length - 1; i >= 0; i--) {
    const entry = recentSdkS2SRewards[i];
    const entryBare = String(entry.blockId || '').replace(/^(int-|task-)/i, '');
    if (
      !entry.used &&
      entry.tgId === tgId &&
      entry.receivedAt >= startedAt - 5000 &&
      now - entry.receivedAt <= 15 * 60 * 1000 &&
      (!entry.blockId || entry.blockId === blockId || (entryBare && entryBare === blockBare))
    ) {
      entry.used = true;
      return true;
    }
  }
  return false;
}

export function getAdsgramBlocks(db: any): Record<string, string> {
  db.settings ||= {};
  const saved = db.settings.adsgramBlocks && typeof db.settings.adsgramBlocks === 'object' ? db.settings.adsgramBlocks : {};
  const out: Record<string, string> = {};
  for (const b of ADSGRAM_BLOCKS) {
    if (b.key === 'player_talk') {
      out[b.key] = PLAYER_TALK_REQUIRED_BLOCK_ID;
      continue;
    }
    const candidate = String(saved[b.key] || '').trim();
    out[b.key] = isConfiguredAdsgramBlockId(b, candidate) ? candidate : b.defaultBlockId;
  }
  return out;
}

export function ensureAdsgramBlocksSyncedToCode(db: any, force = false): boolean {
  if (!db) return false;
  db.settings ||= {};
  if (!force && db.settings.adsgramBlocksSyncedV2) return false;
  db.settings.adsgramBlocks ||= {};
  for (const b of ADSGRAM_BLOCKS) {
    db.settings.adsgramBlocks[b.key] = b.defaultBlockId;
  }
  db.settings.adsgramBlocksSyncedV2 = true;
  return true;
}

function cleanClientId(raw: any): string {
  const s = String(raw || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
  return s || 'anon';
}

export function resolveActor(req: any): {
  actorKey: string;
  type: 'club' | 'admin' | 'user';
  teamId: string | null;
  clientId: string;
} {
  const cid = cleanClientId(req.headers?.['x-client-id'] || req.body?.clientId || req.query?.clientId);
  if (req.me?.role === 'club' && req.me.teamId) {
    const qTid = String(req.tid || req.body?.teamId || req.query?.teamId || '').trim();
    if (qTid && qTid !== req.me.teamId && typeof req.canManageTeam === 'function' && req.canManageTeam(qTid)) {
      return { actorKey: `club:${qTid}`, type: 'club', teamId: qTid, clientId: cid };
    }
    return { actorKey: `club:${req.me.teamId}`, type: 'club', teamId: req.me.teamId, clientId: cid };
  }
  if (req.me?.role === 'admin') {
    const qTid = String(req.body?.teamId || req.query?.teamId || '').trim();
    if (qTid) {
      return { actorKey: `club:${qTid}`, type: 'club', teamId: qTid, clientId: cid };
    }
    return { actorKey: `admin:${cid}`, type: 'admin', teamId: null, clientId: cid };
  }
  return { actorKey: `user:${cid}`, type: 'user', teamId: null, clientId: cid };
}

export function ensureSponsorState(db: any, teamId: string) {
  db.sponsorCycles ||= {};
  const now = Date.now();
  let st = db.sponsorCycles[teamId];
  if (!st || typeof st !== 'object') {
    st = {
      cycleStartedAt: 0,
      views: { gazprom_neft: 0, tbank: 0, aeroflot: 0, linkni: 0 },
      mgramViews: { gazprom_neft: 0, tbank: 0, aeroflot: 0, mgram: 0 },
      approved: { gazprom_neft: 0, tbank: 0, aeroflot: 0, linkni: 0, mgram: 0 },
      declined: { gazprom_neft: 0, tbank: 0, aeroflot: 0, mgram: 0 },
      lastAdAt: {},
      earnedEur: 0,
      rfsClaimed: false,
      rfsExtraViews: 0,
      rfsMgramViews: 0,
      rfsEarnedEur: 0,
      history: [],
    };
    db.sponsorCycles[teamId] = st;
  }
  if (st.cycleStartedAt > 0 && now - st.cycleStartedAt >= CYCLE_MS) {
    st.cycleStartedAt = 0;
    st.views = { gazprom_neft: 0, tbank: 0, aeroflot: 0, linkni: 0 };
    st.mgramViews = { gazprom_neft: 0, tbank: 0, aeroflot: 0, mgram: 0 };
    st.approved = { gazprom_neft: 0, tbank: 0, aeroflot: 0, linkni: 0, mgram: 0 };
    st.declined = { gazprom_neft: 0, tbank: 0, aeroflot: 0, mgram: 0 };
    st.lastAdAt = {};
    st.earnedEur = 0;
    st.rfsClaimed = false;
    st.rfsExtraViews = 0;
    st.rfsMgramViews = 0;
    st.rfsEarnedEur = 0;
  }
  st.views ||= { gazprom_neft: 0, tbank: 0, aeroflot: 0, linkni: 0 };
  st.mgramViews ||= { gazprom_neft: 0, tbank: 0, aeroflot: 0, mgram: 0 };
  if (st.mgramViews.mgram === undefined) st.mgramViews.mgram = 0;
  if (st.views.linkni === undefined) st.views.linkni = 0;
  st.approved ||= { gazprom_neft: 0, tbank: 0, aeroflot: 0, linkni: 0, mgram: 0 };
  if (st.approved.linkni === undefined) st.approved.linkni = 0;
  if (st.approved.mgram === undefined) st.approved.mgram = 0;
  st.declined ||= { gazprom_neft: 0, tbank: 0, aeroflot: 0, mgram: 0 };
  if (st.declined.mgram === undefined) st.declined.mgram = 0;
  st.lastAdAt ||= {};
  st.history ||= [];
  return st;
}

export function getFlyeroSettings(ctx: AdServerContext, db: any) {
  const apiKey = String(ctx.getFlyeroApiKey?.() || '').trim();
  db.settings ||= {};
  const s = db.settings;
  if (!s.flyeroIntervalMigrated24) {
    if (s.flyeroIntervalHours === 4) {
      s.flyeroIntervalHours = DEFAULT_FLYERO_INTERVAL_HOURS;
    }
    s.flyeroIntervalMigrated24 = true;
  }
  s.flyeroTasksLimit = 1;
  const enabled = s.flyeroEnabled !== false;
  const intervalHoursRaw = Number(s.flyeroIntervalHours ?? DEFAULT_FLYERO_INTERVAL_HOURS);
  const intervalHours = Number.isFinite(intervalHoursRaw) ? Math.max(0, Math.min(168, intervalHoursRaw)) : DEFAULT_FLYERO_INTERVAL_HOURS;
  const tasksLimit = DEFAULT_FLYERO_TASKS_LIMIT;
  const requireOutsideTg = !!s.requireFlyeroOutsideTg;
  const keyMasked = !apiKey ? '' : (apiKey.length <= 8 ? '••••' : `${apiKey.slice(0, 3)}••••${apiKey.slice(-4)}`);
  return { apiKey, configured: !!apiKey, keyMasked, enabled, intervalHours, tasksLimit, requireOutsideTg };
}

export function getMgramSettings(ctx: AdServerContext, db: any) {
  const apiKey = String(ctx.getMgramApiKey?.() || '').trim();
  const s = db?.settings || {};
  const enabled = s.mgramEnabled !== false;
  const keyMasked = !apiKey ? '' : (apiKey.length <= 8 ? '••••' : `${apiKey.slice(0, 3)}••••${apiKey.slice(-4)}`);
  return { apiKey, configured: !!apiKey, keyMasked, enabled, cooldownMs: MGRAM_COOLDOWN_MS };
}

export function extractLinkniSellCode(raw: any): string {
  const s = String(raw || '').trim();
  if (!s) return '';
  if (/startapp=/i.test(s) || /^https?:\/\//i.test(s) || /linknibot/i.test(s)) {
    const m = s.match(/startapp=([A-Za-z0-9_-]+)/i);
    if (m && m[1]) {
      const p = m[1].startsWith('x_') ? m[1].slice(2) : m[1];
      const code = p.split('_')[0].trim();
      if (/^[A-Za-z0-9-]{2,32}$/.test(code)) return code;
    }
  }
  const stripped = s.startsWith('x_') ? s.slice(2).split('_')[0].trim() : s;
  return /^[A-Za-z0-9_-]{2,32}$/.test(stripped) ? stripped : '';
}

export function getLinkniConfig(ctx: AdServerContext, db: any) {
  const s = db?.settings || {};
  const fromDb = extractLinkniSellCode(s.linkniSellCode);
  const fromCtx = extractLinkniSellCode(ctx.getLinkniSellCode?.());
  const sellCode = fromDb || fromCtx || '12t3d';
  const enabled = s.linkniEnabled !== false;
  return { sellCode, enabled };
}

export function buildSponsorSummary(ctx: AdServerContext, teamId: string) {
  const db = ctx.getDb();
  const st = ensureSponsorState(db, teamId);
  const blocks = getAdsgramBlocks(db);
  const now = Date.now();
  const rawTotalViews = SPONSORS.reduce((acc, s) => acc + Number(st.views[s.id] || 0), 0);
  const totalViews = Math.min(RFS_REQUIRED_VIEWS, rawTotalViews);
  const totalRequired = RFS_REQUIRED_VIEWS;
  const resetAt = st.cycleStartedAt > 0 ? st.cycleStartedAt + CYCLE_MS : null;
  const remainingMs = resetAt ? Math.max(0, resetAt - now) : 0;
  const rfsUnlocked = rawTotalViews >= RFS_REQUIRED_VIEWS;
  const rfsCooldownLeft = getCooldownLeftMs(st.lastAdAt.rfs);
  const linkniCfg = getLinkniConfig(ctx, db);
  const mgramCfg = getMgramSettings(ctx, db);
  const linkniViews = Math.min(LINKNI_SPONSOR_MAX_VIEWS, Number(st.views.linkni || 0));
  const linkniCdLeft = getCooldownLeftMs(st.lastAdAt.linkni);
  const mgramTotalViews =
    Number(st.mgramViews?.mgram || 0) +
    Number(st.mgramViews?.gazprom_neft || 0) +
    Number(st.mgramViews?.tbank || 0) +
    Number(st.mgramViews?.aeroflot || 0);

  return {
    cycleStartedAt: st.cycleStartedAt || null,
    resetAt,
    remainingMs,
    cooldownMs: AD_COOLDOWN_MS,
    totalViews,
    rawTotalViews,
    totalRequired,
    rfsUnlocked,
    rfsClaimed: !!st.rfsClaimed,
    rfsExtraViews: Number(st.rfsExtraViews || 0),
    rfsMgramViews: Number(st.rfsMgramViews || 0),
    rfsMaxViews: 30,
    rfsRewardPerAd: 1000,
    rfsEarnedEur: Number(st.rfsEarnedEur || 0),
    rfsCooldownRemainingMs: rfsCooldownLeft,
    rfsNextAvailableAt: rfsCooldownLeft > 0 ? now + rfsCooldownLeft : null,
    earnedEurCycle: Number(st.earnedEur || 0),
    rfsBlockId: blocks.rfs_bonus,
    mgram: {
      configured: mgramCfg.configured,
      enabled: mgramCfg.enabled,
      cooldownMs: MGRAM_COOLDOWN_MS,
    },
    mgramSponsor: {
      ...MGRAM_SPONSOR_CONFIG,
      unlimited: true,
      configured: mgramCfg.configured,
      enabled: mgramCfg.enabled,
      cooldownMs: MGRAM_COOLDOWN_MS,
      views: mgramTotalViews,
      approvedCount: Number(st.approved?.mgram || 0),
      declinedCount: Number(st.declined?.mgram || 0),
    },
    sponsors: SPONSORS.map((s) => {
      const cdLeft = getCooldownLeftMs(st.lastAdAt[s.id]);
      const def = ADSGRAM_BLOCKS.find((b) => b.key === s.blockKey);
      const blkId = blocks[s.blockKey];
      const spViews = Number(st.views[s.id] || 0);
      const isUnlimited = !!s.unlimited || s.maxViews <= 0;
      return {
        ...s,
        unlimited: isUnlimited,
        blockId: blkId,
        blockConfigured: isConfiguredAdsgramBlockId(def, blkId),
        views: isUnlimited ? spViews : Math.min(s.maxViews, spViews),
        mgramViews: Number(st.mgramViews?.[s.id] || 0),
        approvedCount: Number(st.approved[s.id] || 0),
        declinedCount: Number(st.declined[s.id] || 0),
        remaining: isUnlimited ? null : Math.max(0, s.maxViews - spViews),
        cooldownRemainingMs: cdLeft,
        nextAvailableAt: cdLeft > 0 ? now + cdLeft : null,
      };
    }),
    linkni: {
      id: 'linkni',
      name: 'Linkni — Партнёрская подписка',
      tagline: 'Гарантированная спонсорская выплата через Telegram',
      description: 'Откройте задание Linkni, подпишитесь на предложенных спонсоров и нажмите «Проверить». Средства зачисляются сразу после подтверждения.',
      enabled: linkniCfg.enabled,
      sellCode: linkniCfg.sellCode,
      rewardEur: LINKNI_SPONSOR_REWARD_EUR,
      views: linkniViews,
      maxViews: LINKNI_SPONSOR_MAX_VIEWS,
      approvedCount: Number(st.approved.linkni || linkniViews),
      remaining: Math.max(0, LINKNI_SPONSOR_MAX_VIEWS - linkniViews),
      cooldownRemainingMs: linkniCdLeft,
      nextAvailableAt: linkniCdLeft > 0 ? now + linkniCdLeft : null,
    },
    rfsBlockConfigured: isConfiguredAdsgramBlockId(ADSGRAM_BLOCKS.find((b) => b.key === 'rfs_bonus'), blocks.rfs_bonus),
    history: (st.history || []).slice(0, 15),
  };
}

export function verifyAndParseTelegramAuth(
  db: any,
  initData: string | undefined,
  fallbackUser: any,
  headers?: any,
  botTokenOverride?: string
): {
  ok: boolean;
  verified: boolean;
  tgId: string;
  displayName: string;
  username: string;
  photoUrl: string;
} | null {
  const botToken = String(
    botTokenOverride ||
    process.env.TELEGRAM_BOT_TOKEN ||
    process.env.TG_BOT_TOKEN ||
    process.env.TG_TOKEN ||
    db?.settings?.tgToken ||
    ''
  ).trim();
  let parsedUser: any = null;
  let verified = false;

  if (initData && typeof initData === 'string' && initData.includes('user=')) {
    try {
      const params = new URLSearchParams(initData);
      const userJson = params.get('user');
      const hash = params.get('hash');
      if (userJson) parsedUser = JSON.parse(userJson);
      if (botToken && hash) {
        const entries: string[] = [];
        params.forEach((v, k) => {
          if (k !== 'hash') entries.push(`${k}=${v}`);
        });
        entries.sort();
        const dataCheckString = entries.join('\n');
        const secretKey = crypto.createHmac('sha256', 'WebAppData').update(botToken).digest();
        const calcHash = crypto.createHmac('sha256', secretKey).update(dataCheckString).digest('hex');
        const providedHash = String(hash).trim().toLowerCase();
        const authDateSec = Number(params.get('auth_date') || 0);
        const freshEnough = !authDateSec || (Number.isFinite(authDateSec) && Math.abs(Date.now() / 1000 - authDateSec) <= 86400);
        if (
          freshEnough &&
          providedHash.length === calcHash.length &&
          /^[a-f0-9]+$/.test(providedHash) &&
          crypto.timingSafeEqual(Buffer.from(providedHash, 'hex'), Buffer.from(calcHash, 'hex'))
        ) {
          verified = true;
        }
      }
    } catch {
      parsedUser = null;
    }
  }

  if (!parsedUser && fallbackUser && typeof fallbackUser === 'object' && fallbackUser.id) {
    parsedUser = fallbackUser;
  }

  if (!parsedUser && headers?.['x-tg-id']) {
    parsedUser = {
      id: headers['x-tg-id'],
      first_name: decodeHeaderTxt(headers['x-tg-name']),
      username: decodeHeaderTxt(headers['x-tg-username']),
      photo_url: decodeHeaderTxt(headers['x-tg-photo']),
    };
  }

  if (!parsedUser || !parsedUser.id) return null;
  const tgId = String(parsedUser.id).replace(/[^0-9]/g, '').slice(0, 32);
  if (!tgId) return null;

  const first = String(parsedUser.first_name || '').trim();
  const last = String(parsedUser.last_name || '').trim();
  const username = String(parsedUser.username || '').replace(/^@/, '').trim().slice(0, 48);
  const fullName = [first, last].filter(Boolean).join(' ').trim() || (username ? `@${username}` : `Болельщик #${tgId.slice(-4)}`);
  const rawPhoto = String(parsedUser.photo_url || '').trim();
  const photoUrl = /^https?:\/\//i.test(rawPhoto) ? rawPhoto.slice(0, 500) : '';

  return { ok: true, verified, tgId, displayName: fullName.slice(0, 60), username, photoUrl };
}

function decodeHeaderTxt(raw: any): string {
  if (!raw) return '';
  const s = String(raw);
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
}

export function extractTgHintsFromReq(ctx: AdServerContext, req: any): {
  tgId?: string;
  username?: string;
  name?: string;
  photo?: string;
} {
  const db = ctx.getDb();
  const tgParsed = verifyAndParseTelegramAuth(db, req.body?.tgInitData, req.body?.tgUser, req.headers, ctx.getTgBotToken?.());
  if (tgParsed) {
    return {
      tgId: tgParsed.tgId,
      username: tgParsed.username,
      name: tgParsed.displayName,
      photo: tgParsed.photoUrl,
    };
  }
  const hName = ctx.cleanTxt(decodeHeaderTxt(req.headers?.['x-tg-name']), 60);
  const hPhoto = String(req.headers?.['x-tg-photo'] || '').trim();
  const cid = cleanClientId(req.headers?.['x-client-id']);
  const tgIdFromCid = cid.startsWith('tg_') ? cid.slice(3) : '';
  const stored = tgIdFromCid ? db.telegramUsers?.[`tg_${tgIdFromCid}`] : null;
  return {
    tgId: tgIdFromCid || stored?.tgId || undefined,
    username: stored?.username || undefined,
    name: hName || stored?.displayName || undefined,
    photo: /^https?:\/\//i.test(hPhoto) ? hPhoto : stored?.photoUrl || undefined,
  };
}

export function ensureOwnerProfile(
  ctx: AdServerContext,
  actorKey: string,
  hintName?: string,
  hintPhoto?: string,
  hintTg?: { tgId?: string; username?: string }
) {
  const db = ctx.getDb();
  db.ownerProfiles ||= {};
  const isClub = actorKey.startsWith('club:');
  const isAdmin = actorKey.startsWith('admin:');
  const profileKind: 'owner' | 'spectator' | 'admin' = isClub ? 'owner' : isAdmin ? 'admin' : 'spectator';
  const teamId = isClub ? actorKey.slice(5) : null;
  const t = teamId ? ctx.team(teamId) : null;

  let existing = db.ownerProfiles[actorKey];
  let linkedTgKey = '';
  if (actorKey.startsWith('user:tg_')) {
    linkedTgKey = actorKey.slice(5);
  } else if (hintTg?.tgId) {
    linkedTgKey = `tg_${hintTg.tgId}`;
  } else if (existing?.telegramId) {
    linkedTgKey = `tg_${existing.telegramId}`;
  } else if (teamId && db.telegramClubLinks) {
    for (const [k, tid] of Object.entries(db.telegramClubLinks)) {
      if (tid === teamId) {
        linkedTgKey = k;
        break;
      }
    }
  }

  const tgRec = linkedTgKey ? db.telegramUsers?.[linkedTgKey] : null;
  const specRec = linkedTgKey ? db.ownerProfiles?.[`user:${linkedTgKey}`] : null;
  const isLegacyClubPlaceholder = (name: any) => typeof name === 'string' && /^Владелец ФК\b/.test(name.trim());
  const cleanRealName = (name: any) => {
    const s = String(name || '').trim();
    if (!s || isLegacyClubPlaceholder(s) || s === 'Зритель РПЛ' || s === 'Участник') return '';
    return s;
  };

  const effTgId = hintTg?.tgId || tgRec?.tgId || specRec?.telegramId || (linkedTgKey.startsWith('tg_') ? linkedTgKey.slice(3) : undefined) || undefined;
  const effTgUsername = hintTg?.username || tgRec?.username || specRec?.telegramUsername || undefined;
  const effName = cleanRealName(hintName) || cleanRealName(tgRec?.displayName) || cleanRealName(specRec?.displayName) || undefined;
  const effPhoto = hintPhoto || tgRec?.photoUrl || specRec?.photoUrl || undefined;
  const fallbackName = effTgUsername ? `@${effTgUsername}` : isAdmin ? 'Администратор лиги' : 'Участник';

  let prof = existing;
  if (!prof) {
    prof = {
      actorKey,
      type: isClub ? 'club' : 'user',
      profileKind,
      teamId: teamId || null,
      favoriteTeamId: null,
      telegramId: effTgId || null,
      telegramUsername: effTgUsername || '',
      displayName: effName || fallbackName,
      photoUrl: effPhoto || '',
      bio: '',
      career: isClub && t ? `Руководство клубом «${t.name}» в лиге ${ctx.compName(t.comp || 'rpl')}.` : '',
      trophies: [],
      customName: false,
      customPhoto: false,
      updatedAt: new Date().toISOString(),
    };
    db.ownerProfiles[actorKey] = prof;
  } else {
    prof.profileKind = profileKind;
    if (effTgId && !prof.telegramId) prof.telegramId = effTgId;
    if (effTgUsername && !prof.telegramUsername) prof.telegramUsername = effTgUsername;
    if (!prof.customName) {
      if (effName) {
        prof.displayName = effName;
      } else if (isLegacyClubPlaceholder(prof.displayName)) {
        prof.displayName = fallbackName;
      }
    }
    if (effPhoto && !prof.customPhoto && !prof.photoUrl) {
      prof.photoUrl = effPhoto;
    } else if (effPhoto && !prof.customPhoto && (hintPhoto || tgRec?.photoUrl)) {
      prof.photoUrl = effPhoto;
    }
    if (teamId && !prof.teamId) prof.teamId = teamId;
  }
  prof.trophies ||= [];
  return prof;
}

export function linkTelegramToClub(
  ctx: AdServerContext,
  teamId: string,
  req: any
) {
  const db = ctx.getDb();
  const hints = extractTgHintsFromReq(ctx, req);
  if (hints.tgId) {
    const tgKey = `tg_${hints.tgId}`;
    db.telegramClubLinks ||= {};
    db.telegramClubLinks[tgKey] = teamId;
    db.telegramUsers ||= {};
    if (!db.telegramUsers[tgKey] && hints.name) {
      db.telegramUsers[tgKey] = {
        tgId: hints.tgId,
        displayName: hints.name,
        username: hints.username || '',
        photoUrl: hints.photo || '',
        updatedAt: new Date().toISOString(),
      };
    }
  }
  if (teamId) {
    ensureOwnerProfile(ctx, `club:${teamId}`, hints.name, hints.photo, {
      tgId: hints.tgId,
      username: hints.username,
    });
  }
}

export function ensureWallet(db: any, actorKey: string) {
  db.predictionWallets ||= {};
  let w = db.predictionWallets[actorKey];
  const now = Date.now();
  if (!w) {
    w = {
      coins: STARTER_COINS,
      totalEarnedCoins: STARTER_COINS,
      cycleStartedAt: 0,
      adCounts: { coins_short: 0, coins_banner: 0, coins_long: 0 },
      mgramCounts: { coins_short: 0, coins_banner: 0, coins_long: 0, coins_mgram: 0 },
      lastAdAt: {},
    };
    db.predictionWallets[actorKey] = w;
  }
  if (w.cycleStartedAt > 0 && now - w.cycleStartedAt >= CYCLE_MS) {
    w.cycleStartedAt = 0;
    w.adCounts = { coins_short: 0, coins_banner: 0, coins_long: 0 };
    w.mgramCounts = { coins_short: 0, coins_banner: 0, coins_long: 0, coins_mgram: 0 };
    w.lastAdAt = {};
  }
  w.adCounts ||= { coins_short: 0, coins_banner: 0, coins_long: 0 };
  w.mgramCounts ||= { coins_short: 0, coins_banner: 0, coins_long: 0, coins_mgram: 0 };
  if (w.mgramCounts.coins_mgram === undefined) w.mgramCounts.coins_mgram = 0;
  w.lastAdAt ||= {};
  return w;
}

export function isVerifiedMgramProof(
  adProof: string | undefined,
  expectedBlockKey: string,
  actorKey: string,
  callerRole?: string
): boolean {
  const tok = String(adProof || '').trim();
  if (!tok.startsWith('mg_')) return false;
  const s = adSessions.get(tok);
  if (!s || s.source !== 'mgram' || s.consumed || !s.verified) return false;
  if (Date.now() - (s.verifiedAt || s.startedAt) > AD_SESSION_TTL_MS) return false;
  if (s.blockKey !== expectedBlockKey) return false;
  const adminClubBridge = callerRole === 'admin' && s.actorKey.startsWith('admin:') && actorKey.startsWith('club:');
  return s.actorKey === actorKey || adminClubBridge;
}

export function verifyAndConsumeAdProof(
  adProof: string | undefined,
  expectedBlockKey: string,
  actorKey: string,
  requireClick = false,
  callerRole?: string,
  expectedBlockId?: string
): { ok: true } | { ok: false; error: string } {
  const failProof = (
    error: string,
    category: AdErrorCategory,
    s?: PendingAdSession
  ): { ok: false; error: string } => {
    getMemBlockCounter(expectedBlockKey).errors += 1;
    bumpErrorReason(error);
    recordAdFailure(registeredAdCtx, {
      stage: 'credit',
      category,
      blockKey: expectedBlockKey,
      blockId: s?.blockId || expectedBlockId,
      actorKey,
      tgId: s?.tgId,
      durationMs: s ? Date.now() - s.startedAt : undefined,
      requiresClick: requireClick || s?.requiresClick,
      clicked: s?.clicked,
      detail: error,
    });
    return { ok: false, error };
  };

  if (!adProof) {
    return failProof('Необходимо просмотреть рекламу (Adsgram или MGRAM) перед выполнением действия.', 'session_proof');
  }
  const s = adSessions.get(String(adProof));
  if (!s) {
    return failProof('Рекламная сессия не найдена или истекла. Пройдите рекламу заново.', 'session_proof');
  }
  if (s.consumed) {
    return failProof('Этот просмотр рекламы уже использован.', 'session_proof', s);
  }
  if (!s.verified) {
    return failProof('Просмотр рекламы не завершён и не подтверждён.', 'session_proof', s);
  }
  const now = Date.now();
  if (now - (s.verifiedAt || s.startedAt) > AD_SESSION_TTL_MS) {
    adSessions.delete(s.token);
    return failProof('Подтверждение просмотра рекламы истекло. Посмотрите рекламу заново.', 'session_proof', s);
  }
  if (s.blockKey !== expectedBlockKey) {
    return failProof(`Несоответствие рекламного блока (ожидался ${expectedBlockKey}, получен ${s.blockKey}).`, 'session_proof', s);
  }
  const isMgram = s.source === 'mgram' || String(s.token).startsWith('mg_');
  if (!isMgram) {
    const requiredBlockId = expectedBlockId || (expectedBlockKey === 'player_talk' ? PLAYER_TALK_REQUIRED_BLOCK_ID : undefined);
    if (requiredBlockId && String(s.blockId || '').trim() !== String(requiredBlockId).trim()) {
      adSessions.delete(s.token);
      return failProof(`Требуется рекламный блок Adsgram #${requiredBlockId} (получен ${s.blockId || '—'}).`, 'config_block', s);
    }
    const def = ADSGRAM_BLOCKS.find((b) => b.key === expectedBlockKey);
    if (!isConfiguredAdsgramBlockId(def, s.blockId)) {
      adSessions.delete(s.token);
      return failProof('Рекламный блок Adsgram не настроен.', 'config_block', s);
    }
  }
  const adminClubBridge =
    callerRole === 'admin' && s.actorKey.startsWith('admin:') && actorKey.startsWith('club:');
  if (s.actorKey !== actorKey && !adminClubBridge) {
    return failProof('Сессия рекламы принадлежит другому пользователю.', 'session_proof', s);
  }
  if (!isMgram && (requireClick || expectedBlockKey === 'player_talk') && !s.clicked) {
    return failProof('Необходимо кликнуть по рекламному объявлению (просмотр без клика не засчитан).', 'no_click', s);
  }
  s.consumed = true;
  return { ok: true };
}

export const NATIONAL_BLOCK_KEYS = [
  'nt_propose_player',
  'nt_vote_player',
  'nt_propose_opp',
  'nt_vote_opp',
  'nt_u21_propose_player',
  'nt_u21_vote_player',
  'nt_u21_propose_opp',
  'nt_u21_vote_opp',
] as const;

type NationalBlockKey = (typeof NATIONAL_BLOCK_KEYS)[number];

function normalizeNationalBlockKey(blockKey?: string): NationalBlockKey {
  if ((NATIONAL_BLOCK_KEYS as readonly string[]).includes(String(blockKey || ''))) {
    return blockKey as NationalBlockKey;
  }
  return 'nt_propose_player';
}

function ensureNationalAdState(db: any, actorKey: string, blockKey?: string) {
  db.nationalAdUsage ||= {};
  const now = Date.now();
  let actorMap = db.nationalAdUsage[actorKey];
  if (!actorMap || typeof actorMap !== 'object' || typeof actorMap.views === 'number' || typeof actorMap.cycleStartedAt === 'number') {
    actorMap = {};
    db.nationalAdUsage[actorKey] = actorMap;
  }
  const bk = normalizeNationalBlockKey(blockKey);
  let st = actorMap[bk];
  if (!st || typeof st !== 'object') {
    st = { cycleStartedAt: 0, views: 0, lastAdAt: 0 };
    actorMap[bk] = st;
  }
  if (st.cycleStartedAt > 0 && now - st.cycleStartedAt >= CYCLE_MS) {
    st.cycleStartedAt = 0;
    st.views = 0;
    st.lastAdAt = 0;
  }
  st.views = Math.max(0, Number(st.views || 0));
  st.lastAdAt = Number(st.lastAdAt || 0);
  return st;
}

export function buildNationalAdSummary(db: any, actorKey: string) {
  const now = Date.now();
  const buttons: Record<string, { limitReached: boolean; cooldownRemainingMs: number; nextAvailableAt: number | null }> = {};
  for (const bk of NATIONAL_BLOCK_KEYS) {
    const st = ensureNationalAdState(db, actorKey, bk);
    const views = Math.min(NATIONAL_AD_MAX_PER_DAY, Number(st.views || 0));
    const limitReached = views >= NATIONAL_AD_MAX_PER_DAY;
    const cdLeft = limitReached ? 0 : getCooldownLeftMs(st.lastAdAt);
    buttons[bk] = {
      limitReached,
      cooldownRemainingMs: cdLeft,
      nextAvailableAt: cdLeft > 0 ? now + cdLeft : null,
    };
  }
  return {
    cooldownMs: AD_COOLDOWN_MS,
    buttons,
  };
}

export function checkNationalAdAllowed(
  db: any,
  actorKey: string,
  blockKey?: string
): { ok: true } | { ok: false; error: string } {
  const st = ensureNationalAdState(db, actorKey, blockKey);
  if (Number(st.views || 0) >= NATIONAL_AD_MAX_PER_DAY) {
    return {
      ok: false,
      error: 'На сегодня лимит пройден.',
    };
  }
  const cdLeft = getCooldownLeftMs(st.lastAdAt);
  if (cdLeft > 0) {
    return {
      ok: false,
      error: `Перерыв между рекламами для этой кнопки: подождите ещё ${fmtCooldownWords(cdLeft)}.`,
    };
  }
  return { ok: true };
}

export function recordNationalAdUsage(ctx: AdServerContext, actorKey: string, blockKey: string, opts?: { isMgram?: boolean }) {
  const db = ctx.getDb();
  const bk = normalizeNationalBlockKey(blockKey);
  const st = ensureNationalAdState(db, actorKey, bk);
  const now = Date.now();
  const isMgram = !!opts?.isMgram;
  if (!isMgram) {
    if (!st.cycleStartedAt) st.cycleStartedAt = now;
    st.views = Number(st.views || 0) + 1;
    st.lastAdAt = now;
  } else {
    st.mgramViews = Number(st.mgramViews || 0) + 1;
  }

  const dbStat = ensureDbAdStat(db, bk);
  if (!isMgram) {
    dbStat.completed = Number(dbStat.completed || 0) + 1;
  }
  dbStat.lastAt = now;

  const blocks = getAdsgramBlocks(db);
  pushAdEvent(ctx, {
    type: 'credit',
    blockKey: bk,
    blockId: isMgram ? 'mgram' : (blocks[bk] || bk),
    actorKey,
    detail: isMgram ? `Реклама MGRAM в разделе сборной (${bk})` : `Реклама в разделе сборной (${bk})`,
  });
}

function ensureCategoryCooldownMap(db: any, category: 'friendly' | 'interview' | 'transfer' | 'player_talk'): Record<string, number> {
  db.adCooldowns ||= {};
  db.adCooldowns[category] ||= {};
  return db.adCooldowns[category];
}

export function getPlayerTalkCooldownSummary(db: any, actorKey: string) {
  const map = ensureCategoryCooldownMap(db, 'player_talk');
  const now = Date.now();
  const lastAt = Number(map[actorKey] || 0);
  const cdLeft = lastAt ? Math.max(0, lastAt + PLAYER_TALK_COOLDOWN_MS - now) : 0;
  return {
    cooldownMs: PLAYER_TALK_COOLDOWN_MS,
    cooldownRemainingMs: cdLeft,
    nextAvailableAt: cdLeft > 0 ? now + cdLeft : null,
  };
}

export function checkPlayerTalkAdAllowed(
  db: any,
  actorKey: string
): { ok: true } | { ok: false; error: string } {
  const cd = getPlayerTalkCooldownSummary(db, actorKey);
  if (cd.cooldownRemainingMs > 0) {
    return {
      ok: false,
      error: `Перерыв 3 минуты между вызовами рекламы: подождите ещё ${fmtCooldownWords(cd.cooldownRemainingMs)}.`,
    };
  }
  return { ok: true };
}

export function recordPlayerTalkAdCooldown(db: any, actorKey: string) {
  const map = ensureCategoryCooldownMap(db, 'player_talk');
  map[actorKey] = Date.now();
}

export function getFriendlyCooldownSummary(db: any, actorKey: string) {
  const map = ensureCategoryCooldownMap(db, 'friendly');
  const now = Date.now();
  const cdLeft = getCooldownLeftMs(map[actorKey]);
  return {
    cooldownMs: AD_COOLDOWN_MS,
    cooldownRemainingMs: cdLeft,
    nextAvailableAt: cdLeft > 0 ? now + cdLeft : null,
  };
}

export function getInterviewCooldownSummary(db: any, actorKey: string) {
  const map = ensureCategoryCooldownMap(db, 'interview');
  const now = Date.now();
  const cdLeft = getCooldownLeftMs(map[actorKey]);
  return {
    cooldownMs: AD_COOLDOWN_MS,
    cooldownRemainingMs: cdLeft,
    nextAvailableAt: cdLeft > 0 ? now + cdLeft : null,
  };
}

export function checkInterviewAdAllowed(
  db: any,
  actorKey: string
): { ok: true } | { ok: false; error: string } {
  const cd = getInterviewCooldownSummary(db, actorKey);
  if (cd.cooldownRemainingMs > 0) {
    return {
      ok: false,
      error: `Перерыв между рекламами: подождите ещё ${fmtCooldownWords(cd.cooldownRemainingMs)}.`,
    };
  }
  return { ok: true };
}

export function recordInterviewAdCooldown(db: any, actorKey: string) {
  const map = ensureCategoryCooldownMap(db, 'interview');
  map[actorKey] = Date.now();
}

export function getTransferCooldownSummary(db: any, actorKey: string) {
  const map = ensureCategoryCooldownMap(db, 'transfer');
  const now = Date.now();
  const lastAt = Number(map[actorKey] || 0);
  const cdLeft = lastAt ? Math.max(0, lastAt + TRANSFER_COOLDOWN_MS - now) : 0;
  return {
    cooldownMs: TRANSFER_COOLDOWN_MS,
    cooldownRemainingMs: cdLeft,
    nextAvailableAt: cdLeft > 0 ? now + cdLeft : null,
  };
}

export function checkTransferAdAllowed(
  db: any,
  actorKey: string
): { ok: true } | { ok: false; error: string } {
  const cd = getTransferCooldownSummary(db, actorKey);
  if (cd.cooldownRemainingMs > 0) {
    return {
      ok: false,
      error: `Перерыв на рекламу: подождите ещё ${fmtCooldownWords(cd.cooldownRemainingMs)}.`,
    };
  }
  return { ok: true };
}

export function recordTransferAdCooldown(db: any, actorKey: string) {
  const map = ensureCategoryCooldownMap(db, 'transfer');
  map[actorKey] = Date.now();
}

export function getFriendlyBreakUsage(db: any, teamId: string): Record<string, number> {
  db.friendlyAdUsage ||= {};
  const rec = db.friendlyAdUsage[teamId];
  return rec && typeof rec === 'object' ? { ...rec } : {};
}

export function checkAndConsumeFriendlyRequestAd(
  db: any,
  teamId: string,
  breakId: string,
  actorKey: string,
  adProof?: string
): { ok: true; used: number; limit: number } | { ok: false; error: string } {
  db.friendlyAdUsage ||= {};
  db.friendlyAdUsage[teamId] ||= {};
  const used = Number(db.friendlyAdUsage[teamId][breakId] || 0);
  const isMgram = isVerifiedMgramProof(adProof, 'friendly_request', actorKey, actorKey.startsWith('club:') ? 'admin' : undefined);
  if (!isMgram) {
    if (used >= FRIENDLY_BREAK_LIMIT) {
      const err = `Достигнут лимит заявок на товарищеские матчи за этот перерыв на сборные (${FRIENDLY_BREAK_LIMIT}/${FRIENDLY_BREAK_LIMIT}).`;
      recordAdFailure(registeredAdCtx, { stage: 'credit', category: 'limit', blockKey: 'friendly_request', actorKey, detail: err });
      return { ok: false, error: err };
    }
    const frCd = getFriendlyCooldownSummary(db, actorKey);
    if (frCd.cooldownRemainingMs > 0) {
      const err = `Перерыв между рекламами: подождите ещё ${fmtCooldownWords(frCd.cooldownRemainingMs)}.`;
      recordAdFailure(registeredAdCtx, { stage: 'credit', category: 'cooldown', blockKey: 'friendly_request', actorKey, detail: err });
      return { ok: false, error: err };
    }
  }
  const v = verifyAndConsumeAdProof(adProof, 'friendly_request', actorKey, true, actorKey.startsWith('club:') ? 'admin' : undefined);
  if (!v.ok) return v;
  if (!isMgram) {
    db.friendlyAdUsage[teamId][breakId] = used + 1;
    ensureCategoryCooldownMap(db, 'friendly')[actorKey] = Date.now();
    return { ok: true, used: used + 1, limit: FRIENDLY_BREAK_LIMIT };
  }
  return { ok: true, used, limit: FRIENDLY_BREAK_LIMIT };
}

export function checkAndConsumeFriendlyAcceptAd(
  db: any,
  actorKey: string,
  adProof?: string
): { ok: true } | { ok: false; error: string } {
  const isMgram = isVerifiedMgramProof(adProof, 'friendly_accept', actorKey, actorKey.startsWith('club:') ? 'admin' : undefined);
  if (!isMgram) {
    const frCd = getFriendlyCooldownSummary(db, actorKey);
    if (frCd.cooldownRemainingMs > 0) {
      const err = `Перерыв между рекламами: подождите ещё ${fmtCooldownWords(frCd.cooldownRemainingMs)}.`;
      recordAdFailure(registeredAdCtx, { stage: 'credit', category: 'cooldown', blockKey: 'friendly_accept', actorKey, detail: err });
      return { ok: false, error: err };
    }
  }
  const v = verifyAndConsumeAdProof(adProof, 'friendly_accept', actorKey, false, actorKey.startsWith('club:') ? 'admin' : undefined);
  if (!v.ok) return v;
  if (!isMgram) {
    ensureCategoryCooldownMap(db, 'friendly')[actorKey] = Date.now();
  }
  return { ok: true };
}


export function executeSponsorCredit(
  ctx: AdServerContext,
  teamId: string,
  sp: SponsorConfig,
  opts?: { isMgram?: boolean }
): { ok: true; approved: boolean; amount: number; newBudget: number; message: string; summary: any } | { ok: false; error: string } {
  const db = ctx.getDb();
  const st = ensureSponsorState(db, teamId);
  const currentViews = Number(st.views[sp.id] || 0);
  const isMgram = !!opts?.isMgram;
  const isUnlimited = !!sp.unlimited || sp.maxViews <= 0;
  if (!isMgram) {
    if (!isUnlimited && currentViews >= sp.maxViews) {
      return {
        ok: false,
        error: `Лимит показов у спонсора «${sp.name}» исчерпан (${sp.maxViews}/${sp.maxViews}) в этом 24-часовом цикле.`,
      };
    }
    const cdLeft = getCooldownLeftMs(st.lastAdAt[sp.id]);
    if (cdLeft > 0) {
      return {
        ok: false,
        error: `Перерыв между рекламами у спонсора «${sp.name}»: подождите ещё ${fmtCooldownWords(cdLeft)}.`,
      };
    }
  }
  const now = Date.now();
  if (!st.cycleStartedAt) st.cycleStartedAt = now;
  if (!isMgram) {
    st.views[sp.id] = currentViews + 1;
    st.lastAdAt[sp.id] = now;
  } else {
    st.mgramViews ||= {};
    st.mgramViews[sp.id] = Number(st.mgramViews[sp.id] || 0) + 1;
  }

  const approved = Math.random() < sp.approvalRate;
  const t = ctx.team(teamId);
  ctx.ensureInitialBudgets();
  const nowIso = new Date().toISOString();

  if (approved) {
    st.approved[sp.id] = Number(st.approved[sp.id] || 0) + 1;
    st.earnedEur = Number(st.earnedEur || 0) + sp.rewardEur;
    if (t) {
      t.budget = Number(t.budget || 0) + sp.rewardEur;
      db.budgetHistory ||= [];
      db.budgetHistory.push({
        id: 'bh_' + ctx.uid(),
        teamId: t.id,
        amount: sp.rewardEur,
        type: 'sponsor_ad',
        ...(isMgram ? { isMgram: true } : {}),
        typeLabel: `Спонсор: ${sp.name}${isMgram ? ' (MGRAM)' : ''}`,
        description: `${sp.name} (${isMgram ? 'MGRAM' : sp.formatLabel}): +€${sp.rewardEur.toLocaleString('ru-RU')}`,
        date: nowIso,
      });
    }
  } else {
    st.declined[sp.id] = Number(st.declined[sp.id] || 0) + 1;
  }

  st.history.unshift({
    id: 'sph_' + ctx.uid(),
    sponsorId: sp.id,
    sponsorName: isMgram ? `${sp.name} · MGRAM` : sp.name,
    approved,
    amount: approved ? sp.rewardEur : 0,
    date: nowIso,
  });
  st.history = st.history.slice(0, 30);

  const dbStat = ensureDbAdStat(db, sp.blockKey);
  if (isMgram) {
    const mgGlobal = ensureDbAdStat(db, 'mgram_global');
    if (approved) {
      dbStat.mgramApproved = Number(dbStat.mgramApproved || 0) + 1;
      dbStat.mgramEur = Number(dbStat.mgramEur || 0) + sp.rewardEur;
      mgGlobal.eur = Number(mgGlobal.eur || 0) + sp.rewardEur;
    } else {
      dbStat.mgramDeclined = Number(dbStat.mgramDeclined || 0) + 1;
    }
    mgGlobal.lastAt = now;
  } else {
    if (approved) {
      dbStat.approved = Number(dbStat.approved || 0) + 1;
      dbStat.eur = Number(dbStat.eur || 0) + sp.rewardEur;
    } else {
      dbStat.declined = Number(dbStat.declined || 0) + 1;
    }
  }
  dbStat.lastAt = now;

  const blocks = getAdsgramBlocks(db);
  pushAdEvent(ctx, {
    type: 'credit',
    blockKey: sp.blockKey,
    blockId: isMgram ? 'mgram' : (blocks[sp.blockKey] || sp.blockKey),
    actorKey: `club:${teamId}`,
    detail: approved
      ? `Спонсор «${sp.name}»${isMgram ? ' (MGRAM)' : ''} одобрил выплату +€${sp.rewardEur.toLocaleString('ru-RU')}`
      : `Спонсор «${sp.name}»${isMgram ? ' (MGRAM)' : ''} отклонил выплату (шанс 5%)${isMgram ? '' : ', показ засчитан в Adsgram'}`,
    eur: approved ? sp.rewardEur : 0,
  });

  ctx.save(["teams", "budgetHistory", "sponsorCycles", "adStats"]);
  const summary = buildSponsorSummary(ctx, teamId);
  return {
    ok: true,
    approved,
    amount: approved ? sp.rewardEur : 0,
    newBudget: t?.budget || 0,
    message: approved
      ? `Спонсор «${sp.name}» одобрил заявку! Начислено +€${sp.rewardEur.toLocaleString('ru-RU')}.`
      : isMgram
        ? `Спонсор «${sp.name}» отклонил запрос на финансирование (шанс отказа 5%).`
        : `Спонсор «${sp.name}» отклонил запрос на финансирование (шанс отказа 5%), но просмотр Adsgram засчитан в прогресс к бонусу РФС!`,
    summary,
  };
}

export function executeCoinsCredit(
  ctx: AdServerContext,
  actorKey: string,
  blockKey: 'coins_short' | 'coins_banner' | 'coins_long' | 'coins_mgram',
  opts?: { isMgram?: boolean }
): { ok: true; coinsAdded: number; coins: number; message: string } | { ok: false; error: string } {
  const db = ctx.getDb();
  const rewardMap: Record<string, number> = { coins_short: 1, coins_banner: 2, coins_long: 3, coins_mgram: 4 };
  const reward = rewardMap[blockKey];
  if (!reward) return { ok: false, error: 'Неверный тип рекламы для получения монет' };

  const wallet = ensureWallet(db, actorKey);
  const maxViews = PREDICTION_AD_MAX_PER_CYCLE;
  const cur = Number(wallet.adCounts[blockKey] || 0);
  const isMgram = blockKey === 'coins_mgram' || !!opts?.isMgram;
  if (!isMgram) {
    if (cur >= maxViews) {
      return {
        ok: false,
        error: `Достигнут лимит рекламного блока (${maxViews}/${maxViews} за 24 часа). Выберите другой формат или дождитесь сброса.`,
      };
    }
    const cdLeft = getCooldownLeftMs(wallet.lastAdAt[blockKey]);
    if (cdLeft > 0) {
      return {
        ok: false,
        error: `Перерыв между рекламами: подождите ещё ${fmtCooldownWords(cdLeft)}.`,
      };
    }
  }
  const now = Date.now();
  if (!wallet.cycleStartedAt) wallet.cycleStartedAt = now;
  if (!isMgram) {
    wallet.adCounts[blockKey] = cur + 1;
    wallet.lastAdAt[blockKey] = now;
  } else {
    wallet.mgramCounts ||= {};
    wallet.mgramCounts[blockKey] = Number(wallet.mgramCounts[blockKey] || 0) + 1;
  }
  wallet.coins = roundCoins(Number(wallet.coins || 0) + reward);
  wallet.totalEarnedCoins = roundCoins(Number(wallet.totalEarnedCoins || 0) + reward);

  const dbStat = ensureDbAdStat(db, blockKey);
  if (isMgram) {
    dbStat.mgramCoins = Number(dbStat.mgramCoins || 0) + reward;
    const mgGlobal = ensureDbAdStat(db, 'mgram_global');
    mgGlobal.coins = Number(mgGlobal.coins || 0) + reward;
    mgGlobal.lastAt = now;
  } else {
    dbStat.coins = Number(dbStat.coins || 0) + reward;
  }
  dbStat.lastAt = now;

  const blocks = getAdsgramBlocks(db);
  pushAdEvent(ctx, {
    type: 'credit',
    blockKey,
    blockId: isMgram ? 'mgram' : (blocks[blockKey] || blockKey),
    actorKey,
    detail: `Начислено +${reward} мон. за рекламу ${isMgram ? 'MGRAM ' : ''}прогнозов (баланс: ${wallet.coins})`,
    coins: reward,
  });

  ctx.save(["predictionWallets", "adStats"]);

  return {
    ok: true,
    coinsAdded: reward,
    coins: wallet.coins,
    message: `Начислено +${reward} ${reward === 1 ? 'монета' : 'монеты'} за просмотр рекламы${isMgram ? ' MGRAM' : ''}!`,
  };
}


let _adsSdkFetchFn: ((forceRefresh?: boolean) => Promise<string>) | null = null;
let _adsSdkWarmupTimeout: ReturnType<typeof setTimeout> | null = null;
let _adsSdkWarmupInterval: ReturnType<typeof setInterval> | null = null;

export function registerAdsSdkWarmupRef(fn: (forceRefresh?: boolean) => Promise<string>) {
  _adsSdkFetchFn = fn;
}

export function startAdsSdkWarmup() {
  if (!_adsSdkFetchFn || _adsSdkWarmupTimeout || _adsSdkWarmupInterval) return;
  const fetchFn = _adsSdkFetchFn;
  _adsSdkWarmupTimeout = setTimeout(() => {
    _adsSdkWarmupTimeout = null;
    fetchFn(false).catch(() => {});
  }, 400);
  _adsSdkWarmupTimeout.unref?.();
  _adsSdkWarmupInterval = setInterval(() => {
    fetchFn(true).catch(() => {});
  }, 25 * 60 * 1000);
  _adsSdkWarmupInterval.unref?.();
}

export function stopAdsSdkWarmup() {
  if (_adsSdkWarmupTimeout) {
    clearTimeout(_adsSdkWarmupTimeout);
    _adsSdkWarmupTimeout = null;
  }
  if (_adsSdkWarmupInterval) {
    clearInterval(_adsSdkWarmupInterval);
    _adsSdkWarmupInterval = null;
  }
}
