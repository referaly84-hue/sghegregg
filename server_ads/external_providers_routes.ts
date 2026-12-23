import type { Express } from 'express';
import crypto from 'crypto';
import {
  type AdServerContext,
  ADSGRAM_BLOCKS,
  DEFAULT_FLYERO_INTERVAL_HOURS,
  DEFAULT_FLYERO_TASKS_LIMIT,
  LINKNI_PREDICTIONS_MAX_VIEWS,
  LINKNI_PREDICTIONS_REWARD_COINS,
  LINKNI_SPONSOR_MAX_VIEWS,
  LINKNI_SPONSOR_REWARD_EUR,
  MGRAM_BASE_URL,
  MGRAM_COOLDOWN_MS,
  adSessions,
  buildSponsorSummary,
  ensureDbAdStat,
  ensureSponsorState,
  ensureWallet,
  extractLinkniSellCode,
  extractTgHintsFromReq,
  fmtCooldownWords,
  getCooldownLeftMs,
  getFlyeroSettings,
  getLinkniConfig,
  getMgramSettings,
  pruneAdSessions,
  pushAdEvent,
  resolveActor,
  roundCoins,
} from './ads_economy_logic.ts';

const FLYERO_API_HOSTS = ['https://api.flyerhubs.com', 'https://api.flyerservice.io'] as const;
const LINKNI_API_BASE = 'https://go.linkni.me/api/subscriptions';

interface FlyeroTaskNormalized {
  signature: string;
  title: string;
  type: string;
  status: string;
  completed: boolean;
  links: string[];
  photo: string;
}

interface PendingFlyeroSession {
  token: string;
  actorKey: string;
  tgId: string;
  mode?: 'tasks' | 'sub';
  signatures: string[];
  createdAt: number;
  passed: boolean;
}

interface PendingLinkniSession {
  token: string;
  placement: 'sponsors' | 'predictions';
  sellCode: string;
  subCode: string;
  actorKey: string;
  teamId: string | null;
  tgId: string;
  createdAt: number;
  webhookStatus: 'subscribed' | 'not_subscribed' | 'no_sponsors' | null;
  webhookAt: number;
  webhookUserId: string;
  consumed: boolean;
}

const flyeroSessions = new Map<string, PendingFlyeroSession>();
const linkniSessions = new Map<string, PendingLinkniSession>();

function pruneFlyeroAndLinkniSessions() {
  const now = Date.now();
  for (const [k, s] of flyeroSessions.entries()) {
    if (now - s.createdAt > 30 * 60 * 1000) flyeroSessions.delete(k);
  }
  for (const [k, s] of linkniSessions.entries()) {
    if (now - s.createdAt > 20 * 60 * 1000) linkniSessions.delete(k);
  }
}

function isSafeOutboundExternalUrl(raw: any): string {
  let s = String(raw || '').trim();
  if (!s) return '';
  if (/^(?:t\.me|telegram\.me)\//i.test(s)) s = 'https://' + s;
  if (/^https?:\/\//i.test(s) || /^tg:\/\//i.test(s)) {
    return s.slice(0, 500);
  }
  return '';
}

let cachedFlyeroBotUsername = '';
let cachedFlyeroBotMeta: {
  apiKeyHash: string;
  fetchedAt: number;
  type: string;
  status: boolean;
  webhook: string | null;
  key_number: number | null;
  bot_id: number | null;
} | null = null;

function hashApiKeyShort(apiKey: string): string {
  return crypto.createHash('sha256').update(String(apiKey || '')).digest('hex').slice(0, 16);
}

async function resolveTelegramBotUsername(ctx: AdServerContext, apiKey?: string): Promise<string> {
  if (cachedFlyeroBotUsername) return cachedFlyeroBotUsername;
  if (apiKey) {
    const meRes = await callFlyeroApi(apiKey, 'get_me', {});
    const un = String(meRes.data?.result?.username || meRes.data?.username || '').replace(/^@/, '').trim();
    if (un) {
      cachedFlyeroBotUsername = un;
      return un;
    }
  }
  const tgToken = String(ctx.getTgBotToken?.() || '').trim();
  if (tgToken) {
    try {
      const r = await fetch(`https://api.telegram.org/bot${encodeURIComponent(tgToken)}/getMe`, {
        signal: AbortSignal.timeout(4000),
      });
      if (r.ok) {
        const j: any = await r.json();
        const un = String(j?.result?.username || '').replace(/^@/, '').trim();
        if (un) {
          cachedFlyeroBotUsername = un;
          return un;
        }
      }
    } catch {}
  }
  return '';
}

export function resolveFlyeroTgId(ctx: AdServerContext, req: any): {
  tgIdStr: string;
  tgIdNum: number;
  tgLang: string;
  hints: ReturnType<typeof extractTgHintsFromReq>;
} {
  const db = ctx.getDb();
  const hints = extractTgHintsFromReq(ctx, req);
  let tgIdStr = String(hints.tgId || '').replace(/[^0-9]/g, '');
  if (!tgIdStr && req.me?.role === 'club' && req.me.teamId) {
    const tid = String(req.me.teamId);
    const profTg = String(db?.ownerProfiles?.[`club:${tid}`]?.telegramId || '').replace(/[^0-9]/g, '');
    if (profTg) {
      tgIdStr = profTg;
    } else if (db?.telegramClubLinks && typeof db.telegramClubLinks === 'object') {
      for (const [k, linkedTid] of Object.entries(db.telegramClubLinks)) {
        if (linkedTid === tid && String(k).startsWith('tg_')) {
          const candidate = String(k).slice(3).replace(/[^0-9]/g, '');
          if (candidate) {
            tgIdStr = candidate;
            break;
          }
        }
      }
    }
  }
  let rawLang = String(req.body?.tgUser?.language_code || '').trim().toLowerCase();
  if (!rawLang) {
    try {
      const initRaw = String(req.body?.tgInitData || req.headers?.['x-tg-init-data'] || '').trim();
      if (initRaw) {
        const uStr = new URLSearchParams(initRaw).get('user');
        if (uStr) rawLang = String(JSON.parse(uStr)?.language_code || '').trim().toLowerCase();
      }
    } catch {}
  }
  const tgLang = /^[a-z]{2,3}(?:-[a-z0-9]{2,4})?$/i.test(rawLang) ? rawLang.slice(0, 8) : '';
  const tgIdNum = tgIdStr ? Number(tgIdStr) : 0;
  return {
    tgIdStr,
    tgIdNum: tgIdNum && Number.isFinite(tgIdNum) ? tgIdNum : 0,
    tgLang,
    hints,
  };
}

function normalizeFlyeroTasks(rawResult: any): FlyeroTaskNormalized[] {
  if (!Array.isArray(rawResult)) return [];
  const out: FlyeroTaskNormalized[] = [];
  for (const item of rawResult) {
    if (!item || typeof item !== 'object') continue;
    const signature = String(item.signature || item.id || '').trim().slice(0, 128);
    if (!signature) continue;
    const status = String(item.status || 'incomplete').trim().toLowerCase();
    // In FlyerAPI, 'incomplete' and 'abort' mean the task is NOT completed and must still be shown/checked.
    const completed = ['complete', 'completed', 'done', 'subscribed', 'success', 'ok'].includes(status);
    const linksSet = new Set<string>();
    const rawLinks = Array.isArray(item.links) ? item.links : [item.links, item.link, item.url].filter(Boolean);
    for (const rl of rawLinks) {
      const val = rl && typeof rl === 'object' ? (rl.url || rl.link || rl.href || '') : rl;
      const safe = isSafeOutboundExternalUrl(val);
      if (safe) linksSet.add(safe);
    }
    if (!linksSet.size) {
      const uname = String(item.username || item.channel || '').replace(/^@/, '').trim();
      if (uname && /^[A-Za-z0-9_]{3,64}$/.test(uname)) {
        linksSet.add(`https://t.me/${uname}`);
      }
    }
    const rawTitle = String(item.task || item.title || item.name || item.description || 'Партнёрский ресурс').trim();
    const title = rawTitle.slice(0, 140) || 'Партнёрский ресурс';
    const type = String(item.type || 'channel').trim().slice(0, 40);
    const photoRaw = isSafeOutboundExternalUrl(item.photo || item.avatar || item.icon);
    const photo = /^https?:\/\//i.test(photoRaw) ? photoRaw : '';
    out.push({
      signature,
      title,
      type,
      status,
      completed,
      links: Array.from(linksSet),
      photo,
    });
  }
  return out;
}

async function callFlyeroApi(
  apiKey: string,
  method: 'get_me' | 'get_tasks' | 'check_task' | 'check' | 'get_completed_tasks',
  payload: Record<string, any> = {}
): Promise<{ ok: boolean; data?: any; error?: string; host?: string; prohibitedMethod?: boolean }> {
  if (!apiKey) return { ok: false, error: 'Flyero API key is missing' };
  let lastError = 'Flyero API unavailable';
  for (const host of FLYERO_API_HOSTS) {
    try {
      const resp = await fetch(`${host}/${method}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({ key: apiKey, ...payload }),
        signal: AbortSignal.timeout(6000),
      });
      const text = await resp.text();
      let json: any = null;
      try {
        json = text ? JSON.parse(text) : {};
      } catch {
        lastError = `Invalid JSON (${resp.status})`;
        continue;
      }
      if (!resp.ok) {
        lastError = String(json?.error || json?.message || `HTTP ${resp.status}`).slice(0, 200);
        if (/Prohibited method/i.test(lastError)) {
          return { ok: false, error: lastError, host, prohibitedMethod: true };
        }
        continue;
      }
      // Flyer API returns HTTP 200 with { error: "..." } on auth/validation/prohibited-method errors.
      if (json && typeof json === 'object' && json.error) {
        const errStr = String(json.error).slice(0, 200);
        if (/Prohibited method/i.test(errStr)) {
          return { ok: false, error: errStr, host, prohibitedMethod: true };
        }
        if (json.result === null || json.result === undefined || method === 'get_me' || method === 'check') {
          lastError = errStr;
          continue;
        }
      }
      if (method === 'get_me' && json && typeof json === 'object') {
        const resObj = json.result && typeof json.result === 'object' ? json.result : json;
        cachedFlyeroBotMeta = {
          apiKeyHash: hashApiKeyShort(apiKey),
          fetchedAt: Date.now(),
          type: String(resObj.type || '').trim().toLowerCase(),
          status: resObj.status !== false,
          webhook: resObj.webhook ? String(resObj.webhook) : null,
          key_number: Number.isFinite(Number(resObj.key_number)) ? Number(resObj.key_number) : null,
          bot_id: Number.isFinite(Number(resObj.bot_id)) ? Number(resObj.bot_id) : null,
        };
      }
      return { ok: true, data: json, host };
    } catch (err: any) {
      lastError = String(err?.message || 'Network error').slice(0, 200);
    }
  }
  return { ok: false, error: lastError };
}

async function getFlyeroBotMeta(apiKey: string) {
  const keyHash = hashApiKeyShort(apiKey);
  if (cachedFlyeroBotMeta && cachedFlyeroBotMeta.apiKeyHash === keyHash && Date.now() - cachedFlyeroBotMeta.fetchedAt < 5 * 60 * 1000) {
    return cachedFlyeroBotMeta;
  }
  await callFlyeroApi(apiKey, 'get_me', {});
  return cachedFlyeroBotMeta && cachedFlyeroBotMeta.apiKeyHash === keyHash ? cachedFlyeroBotMeta : null;
}

function buildLinkniUrl(sellCode: string, subCode: string): string {
  const safeSell = encodeURIComponent(sellCode.replace(/[^A-Za-z0-9_-]/g, ''));
  const safeSub = encodeURIComponent(subCode.replace(/[^A-Za-z0-9_-]/g, ''));
  return `https://t.me/linknibot/app?startapp=x_${safeSell}_${safeSub}`;
}

function generateLinkniSubCode(placement: 'sponsors' | 'predictions', teamId?: string | null): string {
  const prefix = placement === 'sponsors' ? 'sp' : 'pr';
  const tag = teamId ? String(teamId).replace(/[^A-Za-z0-9]/g, '').slice(0, 6) : '';
  const rand = crypto.randomBytes(5).toString('hex');
  return [prefix, tag, rand].filter(Boolean).join('_').slice(0, 32);
}

async function queryLinkniSubscriptions(
  sellCode: string,
  opts?: { userId?: string; subCode?: string }
): Promise<{ ok: boolean; items: Array<{ user_id: string; status: string; sub_code: string; timestamp: string }>; error?: string }> {
  try {
    const u = new URL(LINKNI_API_BASE);
    u.searchParams.set('code', sellCode);
    if (opts?.userId) u.searchParams.set('user_id', opts.userId);
    if (opts?.subCode) u.searchParams.set('sub_code', opts.subCode);

    const resp = await fetch(u.toString(), {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(5500),
    });
    if (!resp.ok) {
      return { ok: false, items: [], error: `Linkni HTTP ${resp.status}` };
    }
    const raw = await resp.json();
    const arr = Array.isArray(raw) ? raw : Array.isArray(raw?.data) ? raw.data : Array.isArray(raw?.subscriptions) ? raw.subscriptions : [];
    const items = arr
      .filter((x: any) => x && typeof x === 'object')
      .map((x: any) => ({
        user_id: String(x.user_id || '').replace(/[^0-9]/g, ''),
        status: String(x.status || '').trim().toLowerCase(),
        sub_code: String(x.sub_code || '').trim(),
        timestamp: String(x.timestamp || '').trim(),
      }));
    return { ok: true, items };
  } catch (err: any) {
    return { ok: false, items: [], error: String(err?.message || 'Linkni API unavailable').slice(0, 180) };
  }
}

function creditLinkniSession(
  ctx: AdServerContext,
  sess: PendingLinkniSession,
  source: 'webhook' | 'api',
  externalUserId?: string
):
  | {
      ok: true;
      placement: 'sponsors' | 'predictions';
      amount?: number;
      newBudget?: number;
      summary?: any;
      coinsAdded?: number;
      coins?: number;
      message: string;
    }
  | { ok: false; error: string } {
  const db = ctx.getDb();
  const claimRef = `sub:${sess.subCode}`;
  db.linkniClaimedRefs ||= [];
  if (sess.consumed || db.linkniClaimedRefs.includes(claimRef)) {
    return { ok: false, error: 'Награда по этой сессии Linkni уже была зачислена.' };
  }

  const now = Date.now();
  const nowIso = new Date(now).toISOString();

  if (sess.placement === 'sponsors') {
    const tid = sess.teamId;
    if (!tid) return { ok: false, error: 'Клуб не определён для начисления от спонсора Linkni.' };
    const st = ensureSponsorState(db, tid);
    const curViews = Number(st.views.linkni || 0);
    if (curViews >= LINKNI_SPONSOR_MAX_VIEWS) {
      return {
        ok: false,
        error: `Лимит показов у спонсора Linkni исчерпан (${LINKNI_SPONSOR_MAX_VIEWS}/${LINKNI_SPONSOR_MAX_VIEWS}) в этом 24-часовом цикле.`,
      };
    }
    const cdLeft = getCooldownLeftMs(st.lastAdAt.linkni);
    if (cdLeft > 0) {
      return {
        ok: false,
        error: `Перерыв между заданиями Linkni: подождите ещё ${fmtCooldownWords(cdLeft)}.`,
      };
    }

    sess.consumed = true;
    db.linkniClaimedRefs.unshift(claimRef);
    if (db.linkniClaimedRefs.length > 500) db.linkniClaimedRefs.length = 500;

    if (!st.cycleStartedAt) st.cycleStartedAt = now;
    st.views.linkni = curViews + 1;
    st.approved.linkni = Number(st.approved.linkni || 0) + 1;
    st.lastAdAt.linkni = now;
    st.earnedEur = Number(st.earnedEur || 0) + LINKNI_SPONSOR_REWARD_EUR;

    ctx.ensureInitialBudgets();
    const t = ctx.team(tid);
    if (t) {
      t.budget = Number(t.budget || 0) + LINKNI_SPONSOR_REWARD_EUR;
      db.budgetHistory ||= [];
      db.budgetHistory.push({
        id: 'bh_' + ctx.uid(),
        teamId: t.id,
        amount: LINKNI_SPONSOR_REWARD_EUR,
        type: 'sponsor_ad',
        typeLabel: 'Спонсор: Linkni',
        description: `Linkni (${sess.subCode}): +€${LINKNI_SPONSOR_REWARD_EUR.toLocaleString('ru-RU')}`,
        date: nowIso,
      });
    }

    st.history.unshift({
      id: 'sph_' + ctx.uid(),
      sponsorId: 'linkni',
      sponsorName: 'Linkni',
      approved: true,
      amount: LINKNI_SPONSOR_REWARD_EUR,
      date: nowIso,
    });
    st.history = st.history.slice(0, 30);

    const dbStat = ensureDbAdStat(db, 'sponsor_linkni');
    dbStat.completed = Number(dbStat.completed || 0) + 1;
    dbStat.approved = Number(dbStat.approved || 0) + 1;
    dbStat.eur = Number(dbStat.eur || 0) + LINKNI_SPONSOR_REWARD_EUR;
    dbStat.lastAt = now;

    pushAdEvent(ctx, {
      type: 'credit',
      blockKey: 'sponsor_linkni',
      blockId: `linkni:${sess.sellCode}`,
      actorKey: sess.actorKey,
      tgId: externalUserId || sess.tgId,
      detail: `Linkni (${source}) подтвердил подписку [${sess.subCode}]: +€${LINKNI_SPONSOR_REWARD_EUR.toLocaleString('ru-RU')} клубу`,
      eur: LINKNI_SPONSOR_REWARD_EUR,
    });

    ctx.save(["teams", "budgetHistory", "sponsorCycles", "linkniClaimedRefs", "adStats"]);
    return {
      ok: true,
      placement: 'sponsors',
      amount: LINKNI_SPONSOR_REWARD_EUR,
      newBudget: t?.budget || 0,
      summary: buildSponsorSummary(ctx, tid),
      message: `Подписка в Linkni подтверждена! В бюджет клуба начислено +€${LINKNI_SPONSOR_REWARD_EUR.toLocaleString('ru-RU')}.`,
    };
  }

  // Predictions wallet credit (+4 coins)
  const wallet = ensureWallet(db, sess.actorKey);
  const curViews = Number(wallet.adCounts.coins_linkni || 0);
  if (curViews >= LINKNI_PREDICTIONS_MAX_VIEWS) {
    return {
      ok: false,
      error: `Достигнут суточный лимит Linkni в прогнозах (${LINKNI_PREDICTIONS_MAX_VIEWS}/${LINKNI_PREDICTIONS_MAX_VIEWS}).`,
    };
  }
  const cdLeft = getCooldownLeftMs(wallet.lastAdAt.coins_linkni);
  if (cdLeft > 0) {
    return {
      ok: false,
      error: `Перерыв между заданиями Linkni: подождите ещё ${fmtCooldownWords(cdLeft)}.`,
    };
  }

  sess.consumed = true;
  db.linkniClaimedRefs.unshift(claimRef);
  if (db.linkniClaimedRefs.length > 500) db.linkniClaimedRefs.length = 500;

  if (!wallet.cycleStartedAt) wallet.cycleStartedAt = now;
  wallet.adCounts.coins_linkni = curViews + 1;
  wallet.lastAdAt.coins_linkni = now;
  wallet.coins = roundCoins(Number(wallet.coins || 0) + LINKNI_PREDICTIONS_REWARD_COINS);
  wallet.totalEarnedCoins = roundCoins(Number(wallet.totalEarnedCoins || 0) + LINKNI_PREDICTIONS_REWARD_COINS);

  const dbStat = ensureDbAdStat(db, 'coins_linkni');
  dbStat.completed = Number(dbStat.completed || 0) + 1;
  dbStat.coins = Number(dbStat.coins || 0) + LINKNI_PREDICTIONS_REWARD_COINS;
  dbStat.lastAt = now;

  pushAdEvent(ctx, {
    type: 'credit',
    blockKey: 'coins_linkni',
    blockId: `linkni:${sess.sellCode}`,
    actorKey: sess.actorKey,
    tgId: externalUserId || sess.tgId,
    detail: `Linkni (${source}) подтвердил подписку [${sess.subCode}]: +${LINKNI_PREDICTIONS_REWARD_COINS} мон. (баланс: ${wallet.coins})`,
    coins: LINKNI_PREDICTIONS_REWARD_COINS,
  });

  ctx.save(["predictionWallets", "linkniClaimedRefs", "adStats"]);
  return {
    ok: true,
    placement: 'predictions',
    coinsAdded: LINKNI_PREDICTIONS_REWARD_COINS,
    coins: wallet.coins,
    message: `Подписка в Linkni подтверждена! Начислено +${LINKNI_PREDICTIONS_REWARD_COINS} монеты для ставок.`,
  };
}


export function registerExternalProvidersRoutes(app: Express, ctx: AdServerContext) {
  // ─── Flyer Mandatory Startup Ad Gate & Webhooks ─────────────────────────────
  const grantFlyeroPass = (db: any, passKey: string, tgIdStr: string, intervalHours: number, now = Date.now()) => {
    const ttlMs = intervalHours > 0 ? intervalHours * 3600 * 1000 : 0;
    db.flyeroPasses ||= {};
    if (ttlMs > 0) {
      db.flyeroPasses[passKey] = { passedAt: now, expiresAt: now + ttlMs, tgId: tgIdStr };
      return now + ttlMs;
    }
    delete db.flyeroPasses[passKey];
    return undefined;
  };

  const handleFlyeroStatus = async (req: any, res: any) => {
    pruneFlyeroAndLinkniSessions();
    const db = ctx.getDb();
    const cfg = getFlyeroSettings(ctx, db);
    if (!cfg.configured || !cfg.enabled) {
      return res.json({
        ok: 1,
        configured: cfg.configured,
        enabled: cfg.enabled,
        required: false,
        passed: true,
        intervalHours: cfg.intervalHours,
        tasksLimit: cfg.tasksLimit,
        tasks: [],
      });
    }

    const actor = resolveActor(req);
    const { tgIdStr, tgIdNum, tgLang } = resolveFlyeroTgId(ctx, req);
    const passKey = tgIdStr ? `tg_${tgIdStr}` : actor.actorKey;
    const forceCheck = req.body?.forceCheck === true || req.query?.forceCheck === '1';

    db.flyeroPasses ||= {};
    const existingPass = db.flyeroPasses[passKey];
    const now = Date.now();
    const passTtlMs = cfg.intervalHours > 0 ? cfg.intervalHours * 3600 * 1000 : 0;
    const passValidUntil = existingPass
      ? Math.min(Number(existingPass.expiresAt || 0), Number(existingPass.passedAt || 0) + passTtlMs)
      : 0;
    if (!forceCheck && passTtlMs > 0 && existingPass && passValidUntil > now) {
      return res.json({
        ok: 1,
        configured: true,
        enabled: true,
        required: true,
        passed: true,
        intervalHours: cfg.intervalHours,
        tasksLimit: cfg.tasksLimit,
        expiresAt: passValidUntil,
        tasks: [],
      });
    }

    if (!tgIdNum || !Number.isFinite(tgIdNum)) {
      if (cfg.requireOutsideTg) {
        const botUn = await resolveTelegramBotUsername(ctx, cfg.apiKey);
        return res.json({
          ok: 1,
          configured: true,
          enabled: true,
          required: true,
          passed: false,
          outsideTelegram: true,
          intervalHours: cfg.intervalHours,
          tasksLimit: cfg.tasksLimit,
          botUsername: botUn || undefined,
          botUrl: botUn ? `https://t.me/${botUn}` : undefined,
          tasks: [],
          message: 'Откройте игру внутри Telegram Mini App для обязательной проверки заданий Flyer.',
        });
      }
      return res.json({
        ok: 1,
        configured: true,
        enabled: true,
        required: false,
        passed: true,
        outsideTelegram: true,
        intervalHours: cfg.intervalHours,
        tasksLimit: cfg.tasksLimit,
        tasks: [],
      });
    }

    const botMeta = await getFlyeroBotMeta(cfg.apiKey);
    if (botMeta?.type === 'max') {
      return res.json({
        ok: 1,
        configured: true,
        enabled: true,
        required: false,
        passed: true,
        maxSkipped: true,
        intervalHours: cfg.intervalHours,
        tasksLimit: cfg.tasksLimit,
        tasks: [],
      });
    }

    const dbStat = ensureDbAdStat(db, 'flyero_startup');
    const runSubCheckFallback = async () => {
      const chkRes = await callFlyeroApi(cfg.apiKey, 'check', {
        user_id: tgIdNum,
        ...(tgLang ? { language_code: tgLang } : {}),
        message: {
          rows: 1,
          text: 'Подпишитесь на каналы спонсоров для доступа к приложению:',
          button_channel: 'Подписаться',
        },
      });
      if (!chkRes.ok) {
        dbStat.errors = Number(dbStat.errors || 0) + 1;
        pushAdEvent(ctx, {
          type: 'error',
          blockKey: 'flyero_startup',
          blockId: 'flyero',
          actorKey: actor.actorKey,
          tgId: tgIdStr,
          detail: `Flyer check недоступен (fail-open): ${chkRes.error || 'ошибка сети'}`,
        });
        return res.json({
          ok: 1,
          configured: true,
          enabled: true,
          required: true,
          passed: true,
          apiUnavailable: true,
          intervalHours: cfg.intervalHours,
          tasks: [],
        });
      }
      if (chkRes.data?.skip === true) {
        const expiresAt = grantFlyeroPass(db, passKey, tgIdStr, cfg.intervalHours, now);
        dbStat.lastAt = now;
        if (expiresAt) ctx.save(["flyeroPasses", "adStats"]);
        return res.json({
          ok: 1,
          configured: true,
          enabled: true,
          required: true,
          passed: true,
          mode: 'sub',
          expiresAt,
          intervalHours: cfg.intervalHours,
          tasksLimit: cfg.tasksLimit,
          tasks: [],
        });
      }
      const sessionToken = 'fly_' + crypto.randomBytes(14).toString('hex');
      flyeroSessions.set(sessionToken, {
        token: sessionToken,
        actorKey: actor.actorKey,
        tgId: tgIdStr,
        mode: 'sub',
        signatures: [],
        createdAt: now,
        passed: false,
      });
      dbStat.shown = Number(dbStat.shown || 0) + 1;
      dbStat.lastAt = now;
      const botUn = await resolveTelegramBotUsername(ctx, cfg.apiKey);
      pushAdEvent(ctx, {
        type: 'start',
        blockKey: 'flyero_startup',
        blockId: 'flyero',
        actorKey: actor.actorKey,
        tgId: tgIdStr,
        detail: 'Показан стартовый блок Flyer (обязательная подписка sub)',
      });
      return res.json({
        ok: 1,
        configured: true,
        enabled: true,
        required: true,
        passed: false,
        mode: 'sub',
        intervalHours: cfg.intervalHours,
        tasksLimit: cfg.tasksLimit,
        sessionToken,
        botUsername: botUn || undefined,
        botUrl: botUn ? `https://t.me/${botUn}` : undefined,
        tasks: [],
        message: 'Бот отправил вам список спонсоров в Telegram. Подпишитесь и нажмите «Проверить и войти на сайт».',
      });
    };

    if (botMeta?.type === 'sub') {
      return await runSubCheckFallback();
    }

    const apiRes = await callFlyeroApi(cfg.apiKey, 'get_tasks', {
      user_id: tgIdNum,
      ...(tgLang ? { language_code: tgLang } : {}),
      limit: 1,
    });

    if (!apiRes.ok) {
      if (apiRes.prohibitedMethod) {
        return await runSubCheckFallback();
      }
      dbStat.errors = Number(dbStat.errors || 0) + 1;
      pushAdEvent(ctx, {
        type: 'error',
        blockKey: 'flyero_startup',
        blockId: 'flyero',
        actorKey: actor.actorKey,
        tgId: tgIdStr,
        detail: `Flyer get_tasks недоступен (fail-open): ${apiRes.error || 'ошибка сети'}`,
      });
      return res.json({
        ok: 1,
        configured: true,
        enabled: true,
        required: true,
        passed: true,
        apiUnavailable: true,
        intervalHours: cfg.intervalHours,
        tasksLimit: 1,
        tasks: [],
      });
    }

    const allTasks = normalizeFlyeroTasks(apiRes.data?.result);
    const incomplete = allTasks
      .filter((t) => !t.completed && t.links.length > 0)
      .slice(0, 1)
      .map((t) => ({ ...t, links: t.links.slice(0, 1) }));
    if (!incomplete.length) {
      const expiresAt = grantFlyeroPass(db, passKey, tgIdStr, cfg.intervalHours, now);
      dbStat.lastAt = now;
      if (expiresAt) ctx.save(["flyeroPasses", "adStats"]);
      return res.json({
        ok: 1,
        configured: true,
        enabled: true,
        required: true,
        passed: true,
        expiresAt,
        intervalHours: cfg.intervalHours,
        tasksLimit: 1,
        tasks: [],
      });
    }

    const sessionToken = 'fly_' + crypto.randomBytes(14).toString('hex');
    flyeroSessions.set(sessionToken, {
      token: sessionToken,
      actorKey: actor.actorKey,
      tgId: tgIdStr,
      mode: 'tasks',
      signatures: incomplete.map((t) => t.signature),
      createdAt: now,
      passed: false,
    });
    dbStat.shown = Number(dbStat.shown || 0) + 1;
    dbStat.lastAt = now;

    pushAdEvent(ctx, {
      type: 'start',
      blockKey: 'flyero_startup',
      blockId: 'flyero',
      actorKey: actor.actorKey,
      tgId: tgIdStr,
      detail: `Показан стартовый блок Flyer (${incomplete.length} зад.)`,
    });

    return res.json({
      ok: 1,
      configured: true,
      enabled: true,
      required: true,
      passed: false,
      mode: 'tasks',
      intervalHours: cfg.intervalHours,
      tasksLimit: 1,
      sessionToken,
      tasks: incomplete.map((t) => ({
        signature: t.signature,
        title: t.title,
        type: t.type,
        links: t.links,
        photo: t.photo,
      })),
    });
  };

  app.get('/api/ads/flyero/status', handleFlyeroStatus);
  app.post('/api/ads/flyero/status', handleFlyeroStatus);

  app.post('/api/ads/flyero/verify', async (req: any, res) => {
    pruneFlyeroAndLinkniSessions();
    const db = ctx.getDb();
    const cfg = getFlyeroSettings(ctx, db);
    if (!cfg.configured || !cfg.enabled) {
      return res.json({ ok: 1, passed: true, intervalHours: cfg.intervalHours, tasks: [] });
    }

    const token = String(req.body?.sessionToken || '').trim();
    const sess = token ? flyeroSessions.get(token) : undefined;
    const actor = resolveActor(req);
    const resolved = resolveFlyeroTgId(ctx, req);
    const tgIdStr = String(sess?.tgId || resolved.tgIdStr || '').replace(/[^0-9]/g, '');
    const tgIdNum = tgIdStr ? Number(tgIdStr) : 0;

    if (!sess) {
      return ctx.fail(res, 'Стартовая сессия Flyer истекла. Обновите проверку.');
    }
    if (sess.actorKey !== actor.actorKey && !(sess.tgId && sess.tgId === tgIdStr)) {
      return ctx.fail(res, 'Сессия Flyer принадлежит другому пользователю.');
    }
    if (!tgIdNum || !Number.isFinite(tgIdNum)) {
      return ctx.fail(res, 'Не определён Telegram ID для проверки подписки Flyer.');
    }

    const dbStat = ensureDbAdStat(db, 'flyero_startup');
    const now = Date.now();
    const passKey = `tg_${tgIdStr}`;

    if (sess.mode === 'sub') {
      if (sess.passed) {
        const expiresAt = grantFlyeroPass(db, passKey, tgIdStr, cfg.intervalHours, now);
        dbStat.completed = Number(dbStat.completed || 0) + 1;
        dbStat.lastAt = now;
        ctx.save(["flyeroPasses", "adStats"]);
        return res.json({
          ok: 1,
          passed: true,
          mode: 'sub',
          passedAt: now,
          expiresAt,
          intervalHours: cfg.intervalHours,
          tasks: [],
          message: 'Подписка Flyer подтверждена! Добро пожаловать на сайт.',
        });
      }
      const chkRes = await callFlyeroApi(cfg.apiKey, 'check', {
        user_id: tgIdNum,
        ...(resolved.tgLang ? { language_code: resolved.tgLang } : {}),
      });
      if (chkRes.ok && chkRes.data?.skip === true) {
        sess.passed = true;
        const expiresAt = grantFlyeroPass(db, passKey, tgIdStr, cfg.intervalHours, now);
        dbStat.completed = Number(dbStat.completed || 0) + 1;
        dbStat.lastAt = now;
        pushAdEvent(ctx, {
          type: 'complete',
          blockKey: 'flyero_startup',
          blockId: 'flyero',
          actorKey: actor.actorKey,
          tgId: tgIdStr,
          detail: `Пользователь прошёл обязательную подписку Flyer (перерыв ${cfg.intervalHours} ч.)`,
        });
        ctx.save(["flyeroPasses", "adStats"]);
        return res.json({
          ok: 1,
          passed: true,
          mode: 'sub',
          passedAt: now,
          expiresAt,
          intervalHours: cfg.intervalHours,
          tasks: [],
          message: 'Подписка Flyer подтверждена! Добро пожаловать на сайт.',
        });
      }
      if (!chkRes.ok) {
        dbStat.errors = Number(dbStat.errors || 0) + 1;
        return res.json({
          ok: 1,
          passed: false,
          mode: 'sub',
          tasks: [],
          message: 'Не удалось подтвердить подписку. Повторите проверку через пару секунд.',
        });
      }
      return res.json({
        ok: 1,
        passed: false,
        mode: 'sub',
        intervalHours: cfg.intervalHours,
        tasks: [],
        message: 'Подписка ещё не выполнена. Подпишитесь на каналы из сообщения бота в Telegram и нажмите «Проверить».',
      });
    }

    // Check ONLY the assigned task signature(s) (strictly 1 subscription, never chain new tasks!)
    const targetSigs = sess.signatures.slice(0, 1);
    const checkCompletedVals = new Set(['complete', 'completed', 'done', 'subscribed', 'success', 'ok', 'true']);
    let allCheckPassed = targetSigs.length > 0;
    let anyExplicitIncomplete = false;
    for (const sig of targetSigs) {
      const ck = await callFlyeroApi(cfg.apiKey, 'check_task', { signature: sig });
      const ckVal = String(ck.data?.result ?? ck.data?.status ?? '').trim().toLowerCase();
      if (ck.ok && checkCompletedVals.has(ckVal)) {
        continue;
      }
      allCheckPassed = false;
      if (ckVal && !checkCompletedVals.has(ckVal)) {
        anyExplicitIncomplete = true;
      }
    }

    let remaining: FlyeroTaskNormalized[] = [];
    if (!allCheckPassed) {
      const tasksRes = await callFlyeroApi(cfg.apiKey, 'get_tasks', {
        user_id: tgIdNum,
        ...(resolved.tgLang ? { language_code: resolved.tgLang } : {}),
        limit: 5,
      });

      if (!tasksRes.ok) {
        dbStat.errors = Number(dbStat.errors || 0) + 1;
        if (anyExplicitIncomplete) {
          return res.json({
            ok: 1,
            passed: false,
            tasks: [],
            message: 'Не удалось подтвердить выполнение задания. Повторите проверку через пару секунд.',
          });
        }
        return res.json({ ok: 1, passed: true, apiUnavailable: true, intervalHours: cfg.intervalHours, tasksLimit: 1, tasks: [] });
      }

      const assignedSet = new Set(targetSigs);
      const refreshedAll = normalizeFlyeroTasks(tasksRes.data?.result);
      remaining = refreshedAll
        .filter((t) => assignedSet.has(t.signature) && !t.completed && t.links.length > 0)
        .slice(0, 1)
        .map((t) => ({ ...t, links: t.links.slice(0, 1) }));
      // If check_task explicitly flagged incomplete but get_tasks omitted it, honor check_task unless completed in refreshedAll
      if (!remaining.length && anyExplicitIncomplete) {
        const doneInList = refreshedAll.some((t) => assignedSet.has(t.signature) && t.completed);
        if (!doneInList) {
          return res.json({
            ok: 1,
            passed: false,
            intervalHours: cfg.intervalHours,
            tasksLimit: 1,
            tasks: [],
            message: 'Подписка ещё не подтверждена. Выполните задание и нажмите «Проверить» снова.',
          });
        }
      }
    }

    db.flyeroPasses ||= {};

    if (!remaining.length) {
      sess.passed = true;
      const expiresAt = grantFlyeroPass(db, passKey, tgIdStr, cfg.intervalHours, now);
      dbStat.completed = Number(dbStat.completed || 0) + 1;
      dbStat.lastAt = now;
      pushAdEvent(ctx, {
        type: 'complete',
        blockKey: 'flyero_startup',
        blockId: 'flyero',
        actorKey: actor.actorKey,
        tgId: tgIdStr,
        detail: `Пользователь прошёл обязательную 1 подписку Flyer при запуске (перерыв ${cfg.intervalHours} ч.)`,
      });
      ctx.save(["flyeroPasses", "adStats"]);
      return res.json({
        ok: 1,
        passed: true,
        passedAt: now,
        expiresAt,
        intervalHours: cfg.intervalHours,
        tasksLimit: 1,
        tasks: [],
        message: 'Подписка Flyer выполнена! Добро пожаловать на сайт.',
      });
    }

    sess.signatures = remaining.map((t) => t.signature);
    return res.json({
      ok: 1,
      passed: false,
      intervalHours: cfg.intervalHours,
      tasksLimit: 1,
      tasks: remaining.map((t) => ({
        signature: t.signature,
        title: t.title,
        type: t.type,
        links: t.links,
        photo: t.photo,
      })),
      message: 'Задание спонсора ещё не выполнено. Перейдите по ссылке, подпишитесь и нажмите «Проверить».',
    });
  });

  app.post('/api/admin/ads/flyero/test', ctx.admin, async (req: any, res) => {
    const db = ctx.getDb();
    const cfg = getFlyeroSettings(ctx, db);
    if (!cfg.configured) {
      return ctx.fail(res, 'API-ключ Flyer не найден. Положите ключ в файл secrets (flyeroApiKey) или задайте переменную FLYERO_API_KEY / FLYER_API_KEY.');
    }
    const meRes = await callFlyeroApi(cfg.apiKey, 'get_me', {});
    if (!meRes.ok) {
      return ctx.fail(res, `Flyer API ответил с ошибкой: ${meRes.error}`);
    }
    const rawMe = (meRes.data?.result && typeof meRes.data.result === 'object' ? meRes.data.result : meRes.data) || {};
    const botType = String(rawMe.type || '').trim().toLowerCase();
    const botStatus = rawMe.status !== false;
    const keyNumber = rawMe.key_number ?? null;
    const botId = rawMe.bot_id ?? null;
    const webhookUrl = rawMe.webhook || null;
    const botUsername = await resolveTelegramBotUsername(ctx, cfg.apiKey);

    const { tgIdNum, tgLang } = resolveFlyeroTgId(ctx, req);
    let tasksCount = 0;
    if (tgIdNum && botType !== 'sub' && botType !== 'max') {
      const tRes = await callFlyeroApi(cfg.apiKey, 'get_tasks', {
        user_id: tgIdNum,
        ...(tgLang ? { language_code: tgLang } : {}),
        limit: 1,
      });
      if (tRes.ok) tasksCount = normalizeFlyeroTasks(tRes.data?.result).slice(0, 1).length;
    }
    const details = [
      botType ? `тип: ${botType}` : '',
      botId ? `bot_id: ${botId}` : '',
      keyNumber !== null ? `key_number: ${keyNumber}` : '',
      `статус: ${botStatus ? 'активен' : 'выключен'}`,
      botUsername ? `@${botUsername}` : '',
    ].filter(Boolean).join(', ');
    const subWarning = botType === 'sub'
      ? ' ⚠️ Внимание: ключ типа "sub" показывает все каналы из настроек кабинета Flyer сразу. Чтобы строго показывалась 1 подписка, установите 1 спонсора в кабинете Flyer или переключите ресурс на тип "tasks" (задания).'
      : '';
    res.json({
      ok: 1,
      host: meRes.host,
      bot: rawMe,
      botType,
      botId,
      keyNumber,
      webhook: webhookUrl,
      tasksCount,
      message: `Flyer API подключён (${details || 'OK'})!${subWarning}`,
    });
  });

  app.post('/api/admin/ads/flyero/reset-passes', ctx.admin, (_req: any, res) => {
    const db = ctx.getDb();
    db.flyeroPasses = {};
    ctx.save("flyeroPasses");
    res.json({ ok: 1, message: 'Кэш перерывов Flyer сброшен — все пользователи пройдут проверку при следующем входе.' });
  });

  // ─── Flyer Webhook Receiver (test / sub_completed / new_status) ───────────
  const handleFlyeroWebhook = async (req: any, res: any) => {
    pruneFlyeroAndLinkniSessions();
    const db = ctx.getDb();
    const cfg = getFlyeroSettings(ctx, db);
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const evType = String(body.type || '').trim().toLowerCase();
    const keyNum = body.key_number !== undefined && body.key_number !== null ? Number(body.key_number) : null;
    const data = body.data && typeof body.data === 'object' ? body.data : {};

    if (!['test', 'sub_completed', 'new_status'].includes(evType)) {
      return res.status(400).json({ status: false, error: 'Unsupported Flyer webhook event type' });
    }

    if (cfg.apiKey) {
      if (keyNum === null || !Number.isFinite(keyNum)) {
        return res.status(403).json({ status: false, error: 'Missing key_number' });
      }
      const botMeta = await getFlyeroBotMeta(cfg.apiKey);
      if (botMeta?.key_number !== null && botMeta?.key_number !== undefined && Number(botMeta.key_number) !== keyNum) {
        return res.status(403).json({ status: false, error: 'key_number mismatch' });
      }
    }

    const now = Date.now();
    const uid = String(data.user_id ?? '').replace(/[^0-9]/g, '').slice(0, 24);
    const passKey = uid ? `tg_${uid}` : '';

    if (evType === 'test') {
      pushAdEvent(ctx, {
        type: 's2s',
        blockKey: 'flyero_startup',
        blockId: 'flyero',
        actorKey: 'flyer:webhook',
        detail: `Flyer webhook test OK${keyNum !== null ? ` (key_number=${keyNum})` : ''}`,
      });
      return res.status(200).json({ status: true });
    }

    if (evType === 'sub_completed' && passKey) {
      grantFlyeroPass(db, passKey, uid, cfg.intervalHours, now);
      for (const s of flyeroSessions.values()) {
        if (s.tgId === uid) s.passed = true;
      }
      const dbStat = ensureDbAdStat(db, 'flyero_startup');
      dbStat.completed = Number(dbStat.completed || 0) + 1;
      dbStat.lastAt = now;
      pushAdEvent(ctx, {
        type: 's2s',
        blockKey: 'flyero_startup',
        blockId: 'flyero',
        actorKey: `user:tg_${uid}`,
        tgId: uid,
        detail: `Flyer webhook sub_completed: подписка подтверждена (перерыв ${cfg.intervalHours} ч.)`,
      });
      ctx.save(["flyeroPasses", "adStats"]);
      return res.status(200).json({ status: true });
    }

    if (evType === 'new_status') {
      const status = String(data.status || '').trim().toLowerCase();
      const signature = String(data.signature || '').trim().slice(0, 128);
      if (status === 'abort' && passKey) {
        db.flyeroPasses ||= {};
        delete db.flyeroPasses[passKey];
        for (const s of flyeroSessions.values()) {
          if (s.tgId === uid) s.passed = false;
        }
        pushAdEvent(ctx, {
          type: 'cancel',
          blockKey: 'flyero_startup',
          blockId: 'flyero',
          actorKey: `user:tg_${uid}`,
          tgId: uid,
          detail: `Flyer webhook abort: отписка от канала${signature ? ` (${signature})` : ''} — допуск сброшен`,
        });
        ctx.save(["flyeroPasses", "adStats"]);
      }
      return res.status(200).json({ status: true });
    }

    return res.status(200).json({ status: true });
  };

  app.get('/api/ads/flyero/webhook', (_req, res) => {
    res.json({ status: true, service: 'flyer-webhook' });
  });
  app.post('/api/ads/flyero/webhook', handleFlyeroWebhook);

  // ─── Linkni Webhook Receiver & Client Flow (Sponsors + Predictions) ──────────
  const handleLinkniWebhook = (req: any, res: any) => {
    pruneFlyeroAndLinkniSessions();
    const db = ctx.getDb();
    const cfg = getLinkniConfig(ctx, db);
    const body = req.body && typeof req.body === 'object' ? req.body : {};

    const userIdStr = String(body.user_id ?? '').replace(/[^0-9]/g, '').slice(0, 24);
    const status = String(body.status || '').trim().toLowerCase();
    const sellCode = String(body.sell_code || '').trim().slice(0, 32);
    const subCode = String(body.sub_code || '').trim().slice(0, 64);

    if (!['subscribed', 'not_subscribed', 'no_sponsors'].includes(status)) {
      return res.status(400).json({ ok: 0, error: 'Invalid status' });
    }
    if (cfg.sellCode) {
      const a = crypto.createHash('sha256').update(sellCode).digest();
      const b = crypto.createHash('sha256').update(cfg.sellCode).digest();
      if (!sellCode || !crypto.timingSafeEqual(a, b)) {
        return res.status(403).json({ ok: 0, error: 'sell_code mismatch' });
      }
    }
    if (subCode && !/^[A-Za-z0-9_-]{1,64}$/.test(subCode)) {
      return res.status(400).json({ ok: 0, error: 'Invalid sub_code' });
    }

    const now = Date.now();
    db.linkniWebhooks ||= [];
    db.linkniWebhooks.unshift({
      id: 'lnwh_' + now.toString(36) + '_' + Math.random().toString(36).slice(2, 6),
      ts: now,
      iso: new Date(now).toISOString(),
      user_id: userIdStr,
      status,
      sell_code: sellCode || cfg.sellCode,
      sub_code: subCode,
    });
    if (db.linkniWebhooks.length > 150) db.linkniWebhooks.length = 150;

    let matchedSession: PendingLinkniSession | undefined;
    if (subCode) {
      for (const s of linkniSessions.values()) {
        if (!s.consumed && s.subCode === subCode && s.sellCode === (sellCode || s.sellCode)) {
          matchedSession = s;
          break;
        }
      }
    }
    if (!matchedSession && userIdStr) {
      for (const s of linkniSessions.values()) {
        if (!s.consumed && s.tgId === userIdStr && s.sellCode === (sellCode || s.sellCode)) {
          matchedSession = s;
          break;
        }
      }
    }

    if (matchedSession) {
      matchedSession.webhookStatus = status as PendingLinkniSession['webhookStatus'];
      matchedSession.webhookAt = now;
      if (userIdStr) matchedSession.webhookUserId = userIdStr;
    }

    pushAdEvent(ctx, {
      type: status === 'subscribed' ? 's2s' : 'cancel',
      blockKey: matchedSession?.placement === 'sponsors' ? 'sponsor_linkni' : matchedSession?.placement === 'predictions' ? 'coins_linkni' : 'linkni',
      blockId: `linkni:${sellCode || cfg.sellCode}`,
      actorKey: matchedSession?.actorKey || (userIdStr ? `user:tg_${userIdStr}` : 'linkni:webhook'),
      tgId: userIdStr,
      detail: `Linkni webhook: ${status}${subCode ? ` (sub=${subCode})` : ''}${matchedSession ? ' · сессия найдена' : ''}`,
    });

    ctx.save("adStats");
    return res.json({ ok: 1, matched: !!matchedSession });
  };

  app.get('/webhook', (_req, res) => {
    res.json({ ok: 1, status: true, service: 'ad-webhooks' });
  });
  app.post('/webhook', (req: any, res: any) => {
    const b = req.body && typeof req.body === 'object' ? req.body : {};
    if (['test', 'sub_completed', 'new_status'].includes(String(b.type || '').trim().toLowerCase()) && ('key_number' in b || 'data' in b)) {
      return void handleFlyeroWebhook(req, res);
    }
    return handleLinkniWebhook(req, res);
  });
  app.post('/api/linkni/webhook', handleLinkniWebhook);

  app.post('/api/ads/linkni/start', (req: any, res) => {
    pruneFlyeroAndLinkniSessions();
    const db = ctx.getDb();
    const cfg = getLinkniConfig(ctx, db);
    if (!cfg.enabled) {
      return ctx.fail(res, 'Партнёрский блок Linkni временно отключён администратором.');
    }

    const placement = String(req.body?.placement || '').trim() as 'sponsors' | 'predictions';
    if (placement !== 'sponsors' && placement !== 'predictions') {
      return ctx.fail(res, 'Укажите корректное размещение Linkni (sponsors или predictions).');
    }

    const actor = resolveActor(req);
    const hints = extractTgHintsFromReq(ctx, req);
    const tgId = String(hints.tgId || '').replace(/[^0-9]/g, '');

    if (placement === 'sponsors') {
      if (!req.me || (req.me.role !== 'club' && req.me.role !== 'admin')) {
        return ctx.fail(res, 'Войдите в кабинет клуба, чтобы получать спонсорские выплаты через Linkni.', 401);
      }
      const reqTid = String(req.tid || req.body?.teamId || req.me?.teamId || '').trim();
      const targetTid = req.me.role === 'admin' ? (reqTid || actor.teamId || '') : (req.tid || req.me.teamId || '');
      if (!targetTid) {
        return ctx.fail(res, 'Не выбран клуб для зачисления выплаты.');
      }
      const st = ensureSponsorState(db, targetTid);
      const curViews = Number(st.views.linkni || 0);
      if (curViews >= LINKNI_SPONSOR_MAX_VIEWS) {
        return ctx.fail(res, `Лимит показов Linkni на сегодня исчерпан (${LINKNI_SPONSOR_MAX_VIEWS}/${LINKNI_SPONSOR_MAX_VIEWS}).`);
      }
      const cdLeft = getCooldownLeftMs(st.lastAdAt.linkni);
      if (cdLeft > 0) {
        return ctx.fail(res, `Перерыв между заданиями Linkni: подождите ещё ${fmtCooldownWords(cdLeft)}.`);
      }

      const subCode = generateLinkniSubCode('sponsors', targetTid);
      const sessionToken = 'lnk_' + crypto.randomBytes(14).toString('hex');
      const url = buildLinkniUrl(cfg.sellCode, subCode);
      linkniSessions.set(sessionToken, {
        token: sessionToken,
        placement: 'sponsors',
        sellCode: cfg.sellCode,
        subCode,
        actorKey: `club:${targetTid}`,
        teamId: targetTid,
        tgId,
        createdAt: Date.now(),
        webhookStatus: null,
        webhookAt: 0,
        webhookUserId: '',
        consumed: false,
      });

      pushAdEvent(ctx, {
        type: 'start',
        blockKey: 'sponsor_linkni',
        blockId: `linkni:${cfg.sellCode}`,
        actorKey: `club:${targetTid}`,
        tgId,
        detail: `Старт Linkni (спонсоры, sub=${subCode})`,
      });

      return res.json({
        ok: 1,
        sessionToken,
        placement,
        sellCode: cfg.sellCode,
        subCode,
        url,
        telegramMeUrl: `https://telegram.me/linknibot/app?startapp=x_${cfg.sellCode}_${subCode}`,
        rewardText: `+€${LINKNI_SPONSOR_REWARD_EUR.toLocaleString('ru-RU')}`,
      });
    }

    // placement === 'predictions'
    const wallet = ensureWallet(db, actor.actorKey);
    const curViews = Number(wallet.adCounts.coins_linkni || 0);
    if (curViews >= LINKNI_PREDICTIONS_MAX_VIEWS) {
      return ctx.fail(res, `Достигнут суточный лимит Linkni в прогнозах (${LINKNI_PREDICTIONS_MAX_VIEWS}/${LINKNI_PREDICTIONS_MAX_VIEWS}).`);
    }
    const cdLeft = getCooldownLeftMs(wallet.lastAdAt.coins_linkni);
    if (cdLeft > 0) {
      return ctx.fail(res, `Перерыв между заданиями Linkni: подождите ещё ${fmtCooldownWords(cdLeft)}.`);
    }

    const subCode = generateLinkniSubCode('predictions', actor.teamId);
    const sessionToken = 'lnk_' + crypto.randomBytes(14).toString('hex');
    const url = buildLinkniUrl(cfg.sellCode, subCode);
    linkniSessions.set(sessionToken, {
      token: sessionToken,
      placement: 'predictions',
      sellCode: cfg.sellCode,
      subCode,
      actorKey: actor.actorKey,
      teamId: actor.teamId,
      tgId,
      createdAt: Date.now(),
      webhookStatus: null,
      webhookAt: 0,
      webhookUserId: '',
      consumed: false,
    });

    pushAdEvent(ctx, {
      type: 'start',
      blockKey: 'coins_linkni',
      blockId: `linkni:${cfg.sellCode}`,
      actorKey: actor.actorKey,
      tgId,
      detail: `Старт Linkni (прогнозы, sub=${subCode})`,
    });

    return res.json({
      ok: 1,
      sessionToken,
      placement,
      sellCode: cfg.sellCode,
      subCode,
      url,
      telegramMeUrl: `https://telegram.me/linknibot/app?startapp=x_${cfg.sellCode}_${subCode}`,
      rewardText: `+${LINKNI_PREDICTIONS_REWARD_COINS} монеты`,
    });
  });

  app.post('/api/ads/linkni/check', async (req: any, res) => {
    pruneFlyeroAndLinkniSessions();
    const token = String(req.body?.sessionToken || '').trim();
    const sess = token ? linkniSessions.get(token) : undefined;
    if (!sess) {
      return ctx.fail(res, 'Сессия Linkni не найдена или устарела. Откройте задание заново.');
    }
    const actor = resolveActor(req);
    const isSameOwner =
      sess.actorKey === actor.actorKey ||
      (sess.teamId && (actor.teamId === sess.teamId || req.me?.role === 'admin' || req.tid === sess.teamId));
    if (!isSameOwner) {
      return ctx.fail(res, 'Эта сессия Linkni принадлежит другому пользователю.');
    }
    if (sess.consumed) {
      return ctx.fail(res, 'Награда по этой сессии Linkni уже зачислена.');
    }

    // 1) Check real-time Webhook status first
    if (sess.webhookStatus === 'subscribed') {
      const credit = creditLinkniSession(ctx, sess, 'webhook', sess.webhookUserId);
      if (!credit.ok) return ctx.fail(res, credit.error);
      const { ok: _ok1, ...creditRest } = credit;
      return res.json({ ok: 1, status: 'subscribed', credited: true, source: 'webhook', ...creditRest });
    }

    // 2) Query Linkni Subscriptions API (GET https://go.linkni.me/api/subscriptions?code=...&sub_code=...)
    const apiRes = await queryLinkniSubscriptions(sess.sellCode, {
      subCode: sess.subCode,
      userId: sess.tgId || undefined,
    });

    if (apiRes.ok && apiRes.items.length > 0) {
      const matching = apiRes.items.filter((it) => {
        if (it.sub_code !== sess.subCode) return false;
        if (sess.tgId && it.user_id && it.user_id !== sess.tgId) return false;
        return true;
      });
      const subHit = matching.find((it) => it.status === 'subscribed');
      if (subHit) {
        const credit = creditLinkniSession(ctx, sess, 'api', subHit.user_id);
        if (!credit.ok) return ctx.fail(res, credit.error);
        const { ok: _ok2, ...creditRest } = credit;
        return res.json({ ok: 1, status: 'subscribed', credited: true, source: 'api', ...creditRest });
      }
      const noSpHit = matching.find((it) => it.status === 'no_sponsors');
      if (noSpHit) {
        return res.json({
          ok: 1,
          status: 'no_sponsors',
          credited: false,
          message: 'В Linkni сейчас не нашлось доступных спонсоров для вас. Попробуйте чуть позже.',
        });
      }
      const notSubHit = matching.find((it) => it.status === 'not_subscribed');
      if (notSubHit) {
        return res.json({
          ok: 1,
          status: 'not_subscribed',
          credited: false,
          message: 'Подписка ещё не завершена: подпишитесь на спонсоров в окне Linkni и нажмите «Проверить».',
        });
      }
    }

    // Fallback to non-subscribed / no_sponsors webhook if API returned empty
    if (sess.webhookStatus === 'no_sponsors') {
      return res.json({
        ok: 1,
        status: 'no_sponsors',
        credited: false,
        message: 'В Linkni сейчас не нашлось доступных спонсоров для вас. Попробуйте чуть позже.',
      });
    }
    if (sess.webhookStatus === 'not_subscribed') {
      return res.json({
        ok: 1,
        status: 'not_subscribed',
        credited: false,
        message: 'Подписка ещё не завершена: подпишитесь на спонсоров в окне Linkni и нажмите «Проверить».',
      });
    }

    return res.json({
      ok: 1,
      status: 'pending',
      credited: false,
      apiChecked: apiRes.ok,
      message: 'Ожидаем подтверждение подписки от Linkni…',
    });
  });

  app.post('/api/admin/ads/linkni/test', ctx.admin, async (_req, res) => {
    const db = ctx.getDb();
    const cfg = getLinkniConfig(ctx, db);
    const apiRes = await queryLinkniSubscriptions(cfg.sellCode);
    if (!apiRes.ok) {
      return ctx.fail(res, `Linkni API вернул ошибку: ${apiRes.error}`);
    }
    res.json({
      ok: 1,
      sellCode: cfg.sellCode,
      countLastHour: apiRes.items.length,
      sample: apiRes.items.slice(0, 5),
      message: `Linkni API отвечает! Найдено записей за последний час: ${apiRes.items.length} (код ${cfg.sellCode}).`,
    });
  });

  // ─── MGRAM (api.mgram.biz) Unlimited 2s-Pause Ad Tasks, Reply-Ads & Webhook ─
  interface PendingMgramSession {
    token: string;
    blockKey: string;
    actorKey: string;
    tgId: string;
    taskIds: string[];
    createdAt: number;
    completed: boolean;
    proofToken?: string;
    webhookConfirmedIds: Set<string>;
  }
  const mgramSessions = new Map<string, PendingMgramSession>();
  const mgramCooldowns = new Map<string, number>();
  const mgramWebhookConfirmed = new Map<string, number>();

  const pruneMgramSessions = () => {
    const now = Date.now();
    for (const [k, s] of mgramSessions.entries()) {
      if (now - s.createdAt > 20 * 60 * 1000) mgramSessions.delete(k);
    }
    for (const [k, ts] of mgramCooldowns.entries()) {
      if (now - ts > 60 * 1000) mgramCooldowns.delete(k);
    }
    for (const [k, ts] of mgramWebhookConfirmed.entries()) {
      if (now - ts > 20 * 60 * 1000) mgramWebhookConfirmed.delete(k);
    }
  };

  async function callMgramApi(
    apiKey: string,
    method: 'GET' | 'POST',
    endpointPath: '/bot' | '/tasks' | '/tasks/check' | '/reply-ads/show',
    bodyObj?: Record<string, any>
  ): Promise<{ ok: boolean; status: number; data?: any; error?: string; retryAfterSec?: number }> {
    if (!apiKey) return { ok: false, status: 401, error: 'Токен MGRAM не настроен' };
    try {
      const resp = await fetch(`${MGRAM_BASE_URL}${endpointPath}`, {
        method,
        headers: {
          Authorization: `Bearer ${apiKey}`,
          ...(method === 'POST' ? { 'Content-Type': 'application/json' } : {}),
          Accept: 'application/json',
        },
        ...(method === 'POST' ? { body: JSON.stringify(bodyObj || {}) } : {}),
        redirect: 'manual',
        signal: AbortSignal.timeout(7000),
      });
      const text = await resp.text();
      let json: any = null;
      try {
        json = text ? JSON.parse(text) : {};
      } catch {
        return { ok: false, status: resp.status, error: `MGRAM вернул некорректный ответ (${resp.status})` };
      }
      if (!resp.ok || json?.ok === false) {
        const retryAfterRaw = Number(resp.headers.get('retry-after') || 0);
        const code = String(json?.error?.code || '').trim();
        const rawMsg = String(json?.message || json?.error?.message || (typeof json?.error === 'string' ? json.error : '') || `MGRAM HTTP ${resp.status}`).slice(0, 220);
        const msg = code ? `[${resp.status} ${code}] ${rawMsg}` : `[${resp.status}] ${rawMsg}`;
        return {
          ok: false,
          status: resp.status,
          data: json,
          error: msg,
          ...(Number.isFinite(retryAfterRaw) && retryAfterRaw > 0 ? { retryAfterSec: retryAfterRaw } : {}),
        };
      }
      return { ok: true, status: resp.status, data: json };
    } catch (err: any) {
      return { ok: false, status: 502, error: String(err?.message || 'MGRAM API недоступен').slice(0, 200) };
    }
  }

  function extractMgramPayload(data: any): Record<string, any> {
    const inner = data?.data ?? data?.result ?? data ?? {};
    if (Array.isArray(inner)) return { tasks: inner };
    return inner && typeof inner === 'object' ? inner : {};
  }

  function normalizeMgramTasks(rawTasks: any) {
    if (!Array.isArray(rawTasks)) return [];
    const out: Array<{
      id: string;
      type: string;
      title: string;
      username: string;
      link: string;
      buttonText: string;
      completed: boolean;
    }> = [];
    for (let idx = 0; idx < rawTasks.length; idx++) {
      const item = rawTasks[idx];
      if (!item || typeof item !== 'object') continue;
      const rawId = item.id ?? item.task_id ?? item.taskId ?? item.signature;
      const id = String(rawId ?? '').trim() || `mg_${idx}`;
      const username = String(item.username || item.channel_username || '').replace(/^@/, '').trim();
      const rawLink = isSafeOutboundExternalUrl(
        item.link || item.url || item.invite_link || item.channel_url || item.bot_link
      );
      const link = rawLink || (/^[A-Za-z0-9_]{3,64}$/.test(username) ? `https://t.me/${username}` : '');
      const statusLow = String(item.status || '').trim().toLowerCase();
      const completed =
        item.earned === true ||
        item.completed === true ||
        item.is_completed === true ||
        ['completed', 'done', 'subscribed', 'ok', 'success'].includes(statusLow);
      out.push({
        id,
        type: String(item.type || 'channel').trim().slice(0, 40),
        title: String(item.title || item.name || item.text || item.description || item.channel_title || 'Задание MGRAM').trim().slice(0, 140) || 'Задание MGRAM',
        username,
        link,
        buttonText: String(item.button_text || item.buttonText || item.btn_text || 'Перейти').trim().slice(0, 60) || 'Перейти',
        completed,
      });
    }
    return out;
  }

  function issueMgramProofToken(db: any, blockKey: string, actorKey: string, tgId: string, now = Date.now()): string {
    pruneAdSessions();
    const token = 'mg_' + crypto.randomBytes(18).toString('hex');
    adSessions.set(token, {
      token,
      blockKey,
      blockId: 'mgram',
      source: 'mgram',
      actorKey,
      tgId,
      startedAt: now,
      minWatchMs: 0,
      requiresClick: true,
      clicked: true,
      verified: true,
      verifiedAt: now,
      s2sConfirmed: true,
      consumed: false,
    });
    mgramCooldowns.set(actorKey, now);
    // Track MGRAM stats strictly in mgram fields — never increment Adsgram completed counters
    const dbStat = ensureDbAdStat(db, blockKey);
    dbStat.mgramCompleted = Number(dbStat.mgramCompleted || 0) + 1;
    dbStat.lastAt = now;
    const mgGlobal = ensureDbAdStat(db, 'mgram_global');
    mgGlobal.completed = Number(mgGlobal.completed || 0) + 1;
    mgGlobal.lastAt = now;
    return token;
  }

  app.post('/api/ads/mgram/start', async (req: any, res) => {
    pruneMgramSessions();
    const db = ctx.getDb();
    const cfg = getMgramSettings(ctx, db);
    if (!cfg.configured || !cfg.enabled) {
      return ctx.fail(res, 'Реклама MGRAM сейчас не настроена или отключена администратором.');
    }
    const blockKey = String(req.body?.blockKey || '').trim();
    const def = ADSGRAM_BLOCKS.find((b) => b.key === blockKey);
    if (!def && blockKey !== 'sponsor_mgram' && blockKey !== 'coins_mgram') {
      return ctx.fail(res, 'Неизвестный рекламный блок.');
    }

    const actor = resolveActor(req);
    const now = Date.now();
    const lastMgAt = Number(mgramCooldowns.get(actor.actorKey) || 0);
    const cdLeft = lastMgAt ? Math.max(0, lastMgAt + MGRAM_COOLDOWN_MS - now) : 0;
    if (cdLeft > 0) {
      return res.status(429).json({
        error: `Перерыв MGRAM 2 секунды — подождите ${Math.max(1, Math.ceil(cdLeft / 1000))} сек.`,
        cooldownRemainingMs: cdLeft,
      });
    }

    const { tgIdStr, tgIdNum, tgLang } = resolveFlyeroTgId(ctx, req);
    if (!tgIdNum || !Number.isFinite(tgIdNum)) {
      return ctx.fail(res, 'Для выполнения рекламы MGRAM откройте игру в Telegram Mini App или привяжите Telegram к аккаунту.');
    }

    const userIdNum = Math.trunc(tgIdNum);
    // Official MGRAM POST /tasks body: { user_id, language_code? } (fallback to { user_id } on HTTP 400)
    let apiRes = await callMgramApi(cfg.apiKey, 'POST', '/tasks', {
      user_id: userIdNum,
      ...(tgLang ? { language_code: tgLang } : {}),
    });
    if (!apiRes.ok && apiRes.status === 400 && tgLang) {
      apiRes = await callMgramApi(cfg.apiKey, 'POST', '/tasks', {
        user_id: userIdNum,
      });
    }

    if (!apiRes.ok) {
      pushAdEvent(ctx, {
        type: 'error',
        blockKey,
        blockId: 'mgram',
        actorKey: actor.actorKey,
        tgId: tgIdStr,
        detail: `MGRAM /tasks ошибка: ${apiRes.error}`,
      });
      return ctx.fail(res, `Сервис MGRAM вернул ошибку: ${apiRes.error}`);
    }

    const payload = extractMgramPayload(apiRes.data);
    const tasks = normalizeMgramTasks(payload.tasks);
    const incomplete = tasks.filter((t) => !t.completed && t.link).slice(0, 1);

    if (incomplete.length > 0) {
      const sessionToken = 'mgs_' + crypto.randomBytes(14).toString('hex');
      mgramSessions.set(sessionToken, {
        token: sessionToken,
        blockKey,
        actorKey: actor.actorKey,
        tgId: tgIdStr,
        taskIds: incomplete.map((t) => t.id),
        createdAt: now,
        completed: false,
        webhookConfirmedIds: new Set<string>(),
      });
      const mgStat = ensureDbAdStat(db, 'mgram_global');
      mgStat.shown = Number(mgStat.shown || 0) + 1;
      mgStat.lastAt = now;
      pushAdEvent(ctx, {
        type: 'start',
        blockKey,
        blockId: 'mgram',
        actorKey: actor.actorKey,
        tgId: tgIdStr,
        detail: `Показано задание MGRAM (#${incomplete.map((t) => t.id).join(', ')})`,
      });

      return res.json({
        ok: 1,
        completed: false,
        sessionToken,
        cooldownMs: MGRAM_COOLDOWN_MS,
        tasks: incomplete.map((t) => ({
          id: t.id,
          type: t.type,
          title: t.title,
          username: t.username,
          link: t.link,
          buttonText: t.buttonText,
        })),
      });
    }

    // No subscription tasks available (skip: true or empty): check MGRAM Reply-Ads (POST /reply-ads/show)
    const replyRes = await callMgramApi(cfg.apiKey, 'POST', '/reply-ads/show', {
      user_id: userIdNum,
    });
    const replyPayload = replyRes.ok ? extractMgramPayload(replyRes.data) : {};
    const replyShown = Boolean(
      replyRes.ok && (replyPayload.shown === true || replyRes.data?.shown === true)
    );

    if (replyShown) {
      const mgStat = ensureDbAdStat(db, 'mgram_global');
      mgStat.shown = Number(mgStat.shown || 0) + 1;
      const adProof = issueMgramProofToken(db, blockKey, actor.actorKey, tgIdStr, now);
      pushAdEvent(ctx, {
        type: 'complete',
        blockKey,
        blockId: 'mgram',
        actorKey: actor.actorKey,
        tgId: tgIdStr,
        detail: `MGRAM /reply-ads/show: реклама отправлена ботом (shown=true)`,
      });
      ctx.save("adStats");
      return res.json({
        ok: 1,
        completed: true,
        shownReplyAd: true,
        adProof,
        cooldownMs: MGRAM_COOLDOWN_MS,
      });
    }

    const skipReason = String(
      payload.reason || payload.status || (payload.skip ? 'skip=true' : (tasks.length ? 'no_links_or_done' : 'empty_tasks'))
    );
    const replyInfo = replyRes.ok ? 'reply-ads: shown=false' : `reply-ads: ${replyRes.error || replyRes.status}`;
    pushAdEvent(ctx, {
      type: 'cancel',
      blockKey,
      blockId: 'mgram',
      actorKey: actor.actorKey,
      tgId: tgIdStr,
      detail: `MGRAM без начисления (/tasks: ${skipReason}; ${replyInfo})`,
    });
    return ctx.fail(
      res,
      `В MGRAM сейчас нет активных заданий для вас (/tasks: ${skipReason}) и Показы не отправили рекламу (${replyInfo}). Попробуйте позже или выберите Adsgram.`
    );
  });

  app.post('/api/ads/mgram/check', async (req: any, res) => {
    pruneMgramSessions();
    const db = ctx.getDb();
    const cfg = getMgramSettings(ctx, db);
    if (!cfg.configured || !cfg.enabled) {
      return ctx.fail(res, 'Реклама MGRAM отключена.');
    }
    const token = String(req.body?.sessionToken || '').trim();
    const sess = token ? mgramSessions.get(token) : undefined;
    if (!sess || !sess.taskIds.length) {
      return ctx.fail(res, 'Сессия MGRAM не найдена или истекла. Запустите задание заново.');
    }
    const actor = resolveActor(req);
    const { tgIdStr } = resolveFlyeroTgId(ctx, req);
    if (sess.actorKey !== actor.actorKey && !(sess.tgId && sess.tgId === tgIdStr)) {
      return ctx.fail(res, 'Сессия MGRAM принадлежит другому пользователю.');
    }
    if (sess.completed && sess.proofToken) {
      const existingProof = adSessions.get(sess.proofToken);
      if (existingProof && !existingProof.consumed) {
        return res.json({
          ok: 1,
          completed: true,
          adProof: sess.proofToken,
          cooldownMs: MGRAM_COOLDOWN_MS,
        });
      }
      return ctx.fail(res, 'Подтверждение этой сессии MGRAM уже использовано.');
    }

    if (req.body?.opened !== true) {
      return res.json({
        ok: 1,
        completed: false,
        cooldownMs: MGRAM_COOLDOWN_MS,
        message: 'Сначала нажмите «Перейти →», выполните задание в открывшемся окне и затем нажмите «Проверить выполнение».',
      });
    }

    const now = Date.now();
    // Check signed MGRAM webhook confirmations first
    const allConfirmedByWebhook = sess.taskIds.every(
      (id) => sess.webhookConfirmedIds.has(id) || mgramWebhookConfirmed.has(`${sess.tgId}:${id}`)
    );

    let verifiedCompleted = allConfirmedByWebhook;
    let incomplete: ReturnType<typeof normalizeMgramTasks> = [];

    if (!verifiedCompleted) {
      const userIdNum = Math.trunc(Number(sess.tgId));
      const typedTaskIds = sess.taskIds.map((x) => (/^\d+$/.test(x) ? Number(x) : x));
      let apiRes = await callMgramApi(cfg.apiKey, 'POST', '/tasks/check', {
        user_id: userIdNum,
        ...(typedTaskIds.length === 1 ? { task_id: typedTaskIds[0] } : { task_ids: typedTaskIds }),
      });
      // Fallback to bare { user_id } per official MGRAM /tasks/check docs if server rejects task_id/task_ids
      if (!apiRes.ok && apiRes.status === 400) {
        apiRes = await callMgramApi(cfg.apiKey, 'POST', '/tasks/check', {
          user_id: userIdNum,
        });
      }

      if (!apiRes.ok) {
        return ctx.fail(res, `Ошибка проверки MGRAM: ${apiRes.error}`);
      }

      const payload = extractMgramPayload(apiRes.data);
      const tasks = normalizeMgramTasks(payload.tasks);
      incomplete = tasks.filter((t) => !t.completed && t.link);

      const taskMap = new Map<string, (typeof tasks)[number]>();
      for (const t of tasks) taskMap.set(t.id, t);

      const everyTargetExplicitlyCompleted =
        tasks.length > 0 &&
        sess.taskIds.every((id) => {
          const found = taskMap.get(id);
          return Boolean(found && found.completed) || sess.webhookConfirmedIds.has(id) || mgramWebhookConfirmed.has(`${sess.tgId}:${id}`);
        });

      const completedArray: string[] = Array.isArray(payload.completed_tasks)
        ? payload.completed_tasks.map((x: any) => String(x).trim()).filter(Boolean)
        : [];
      const everyTargetInCompletedArray =
        completedArray.length > 0 && sess.taskIds.every((id) => completedArray.includes(id));

      // Official MGRAM /tasks/check returns { ok: true, data: { completed: true } }
      verifiedCompleted =
        everyTargetExplicitlyCompleted ||
        everyTargetInCompletedArray ||
        (payload.completed === true && incomplete.length === 0) ||
        (payload.success === true && payload.completed !== false && incomplete.length === 0);
    }

    if (verifiedCompleted) {
      for (const id of sess.taskIds) {
        mgramWebhookConfirmed.delete(`${sess.tgId}:${id}`);
      }
      sess.completed = true;
      const adProof = issueMgramProofToken(db, sess.blockKey, sess.actorKey, sess.tgId, now);
      sess.proofToken = adProof;
      pushAdEvent(ctx, {
        type: 'complete',
        blockKey: sess.blockKey,
        blockId: 'mgram',
        actorKey: sess.actorKey,
        tgId: sess.tgId,
        detail: `MGRAM подтвердил выполнение задания #${sess.taskIds.join(', ')} (${sess.blockKey})`,
      });
      ctx.save("adStats");
      return res.json({
        ok: 1,
        completed: true,
        adProof,
        cooldownMs: MGRAM_COOLDOWN_MS,
      });
    }

    return res.json({
      ok: 1,
      completed: false,
      cooldownMs: MGRAM_COOLDOWN_MS,
      tasks: incomplete.map((t) => ({
        id: t.id,
        type: t.type,
        title: t.title,
        username: t.username,
        link: t.link,
        buttonText: t.buttonText,
      })),
      message: 'Задание ещё не выполнено. Перейдите по ссылке, полностью выполните условие и нажмите «Проверить выполнение».',
    });
  });

  const handleMgramWebhook = (req: any, res: any) => {
    pruneMgramSessions();
    const db = ctx.getDb();
    const cfg = getMgramSettings(ctx, db);
    if (!cfg.configured) {
      return res.status(503).json({ ok: false, error: 'MGRAM API key not configured' });
    }
    const rawSigHeader = String(req.headers['x-mgram-signature'] || '').trim();
    let tsHeader = String(req.headers['x-mgram-timestamp'] || req.headers['x-timestamp'] || '').trim();
    let sigValue = rawSigHeader;

    // Support both "t=...,v1=..." inside X-MGRAM-Signature and separate timestamp header
    if (rawSigHeader.includes('t=') && rawSigHeader.includes('v1=')) {
      const tMatch = rawSigHeader.match(/t=([^,\s]+)/);
      const vMatch = rawSigHeader.match(/v1=([^,\s]+)/);
      if (tMatch?.[1]) tsHeader = tMatch[1].trim();
      if (vMatch?.[1]) sigValue = vMatch[1].trim();
    }

    if (!sigValue || !tsHeader) {
      return res.status(401).json({ ok: false, error: 'Missing MGRAM signature headers' });
    }
    const tsNum = Number(tsHeader);
    if (!Number.isFinite(tsNum)) {
      return res.status(401).json({ ok: false, error: 'Invalid MGRAM timestamp' });
    }
    const tsMs = tsNum < 1e12 ? tsNum * 1000 : tsNum;
    if (Math.abs(Date.now() - tsMs) > 5 * 60 * 1000) {
      return res.status(401).json({ ok: false, error: 'Expired MGRAM webhook timestamp' });
    }
    const rawBody = typeof req.rawBody === 'string' ? req.rawBody : JSON.stringify(req.body || {});
    const expectedHex = crypto.createHmac('sha256', cfg.apiKey).update(`${tsHeader}.${rawBody}`).digest('hex');
    const providedHex = sigValue.replace(/^sha256=/i, '').trim().toLowerCase();
    if (
      providedHex.length !== expectedHex.length ||
      !/^[a-f0-9]+$/.test(providedHex) ||
      !crypto.timingSafeEqual(Buffer.from(providedHex, 'hex'), Buffer.from(expectedHex, 'hex'))
    ) {
      return res.status(403).json({ ok: false, error: 'Invalid MGRAM signature' });
    }

    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const uid = String(body.user_id || body.data?.user_id || '').replace(/[^0-9]/g, '').slice(0, 24);
    const taskId = String(body.task_id ?? body.data?.task_id ?? body.id ?? '').trim();
    const evName = String(body.event || body.type || 'task').trim().toLowerCase();
    const isNegative = /refund|cancel|abort|fail|reject|unsubscribe/.test(evName);
    const isCompletedEv = !isNegative && (evName === 'task' || evName === 'task.completed' || /complete|earned|done|success|sub/.test(evName));
    if (uid && taskId) {
      if (isNegative) {
        mgramWebhookConfirmed.delete(`${uid}:${taskId}`);
        for (const s of mgramSessions.values()) {
          if (s.tgId === uid) s.webhookConfirmedIds.delete(taskId);
        }
      } else if (isCompletedEv) {
        mgramWebhookConfirmed.set(`${uid}:${taskId}`, Date.now());
        for (const s of mgramSessions.values()) {
          if (s.tgId === uid && s.taskIds.includes(taskId)) {
            s.webhookConfirmedIds.add(taskId);
          }
        }
      }
    }
    if (uid) {
      pushAdEvent(ctx, {
        type: 's2s',
        blockKey: 'mgram_global',
        blockId: 'mgram',
        actorKey: `user:tg_${uid}`,
        tgId: uid,
        detail: `MGRAM webhook (${evName}${taskId ? ` #${taskId}` : ''})`,
      });
    }
    return res.status(200).json({ ok: true });
  };

  app.get('/api/ads/mgram/webhook', (_req, res) => {
    res.json({ ok: true, service: 'mgram-webhook' });
  });
  app.post('/api/ads/mgram/webhook', handleMgramWebhook);

  app.post('/api/admin/ads/mgram/test', ctx.admin, async (req: any, res) => {
    const db = ctx.getDb();
    const cfg = getMgramSettings(ctx, db);
    if (!cfg.configured) {
      return ctx.fail(res, 'Токен MGRAM не найден. Добавьте "mgramApiKey" в файл секретов или настройки.');
    }
    const botRes = await callMgramApi(cfg.apiKey, 'GET', '/bot');
    if (!botRes.ok) {
      return ctx.fail(res, `MGRAM API ответил с ошибкой: ${botRes.error}`);
    }
    const botData = extractMgramPayload(botRes.data);
    const uname = botData.username ? `@${String(botData.username).replace(/^@/, '')}` : '';
    const { tgIdNum, tgLang } = resolveFlyeroTgId(ctx, req);
    let tasksDiagnostic = '';
    if (tgIdNum && Number.isFinite(tgIdNum)) {
      const tRes = await callMgramApi(cfg.apiKey, 'POST', '/tasks', {
        user_id: Math.trunc(tgIdNum),
        ...(tgLang ? { language_code: tgLang } : {}),
      });
      if (tRes.ok) {
        const tp = extractMgramPayload(tRes.data);
        const list = normalizeMgramTasks(tp.tasks);
        tasksDiagnostic = ` · /tasks: ${list.length} зад. (skip=${Boolean(tp.skip)})`;
      } else {
        tasksDiagnostic = ` · /tasks ошибка: ${tRes.error}`;
      }
    }
    res.json({
      ok: 1,
      bot: botData,
      message: `MGRAM API подключён${uname ? ` (${uname})` : ''}${tasksDiagnostic}!`,
    });
  });
}
