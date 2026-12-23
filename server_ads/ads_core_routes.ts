import type { Express, Request, Response } from 'express';
import crypto from 'crypto';
import {
  type AdErrorCategory,
  type AdServerContext,
  ADSGRAM_BLOCKS,
  AD_SESSION_TTL_MS,
  MGRAM_COOLDOWN_MS,
  MGRAM_SPONSOR_CONFIG,
  NATIONAL_BLOCK_KEYS,
  NT_FRIENDLY_BLOCK_KEYS,
  PLAYER_TALK_REQUIRED_BLOCK_ID,
  PREDICTION_AD_MAX_PER_CYCLE,
  RFS_REQUIRED_VIEWS,
  SPONSORS,
  STARTER_COINS,
  adSessions,
  buildSponsorSummary,
  bumpErrorReason,
  checkCommunityTaskAdAllowed,
  checkInterviewAdAllowed,
  checkNationalAdAllowed,
  checkNtFriendlyAdAllowed,
  checkPlayerTalkAdAllowed,
  checkTransferAdAllowed,
  consumeSdkS2SReward,
  creditNtFriendlyAd,
  ensureDbAdStat,
  ensureOwnerProfile,
  ensureSponsorState,
  ensureWallet,
  executeSponsorCredit,
  extractTgHintsFromReq,
  fmtCooldownWords,
  getAdsgramBlocks,
  getCommunityTaskQuotaSummary,
  getCooldownLeftMs,
  getFriendlyCooldownSummary,
  getMemBlockCounter,
  getMgramSettings,
  getNtFriendlyAdSummary,
  getPlayerTalkCooldownSummary,
  getTransferCooldownSummary,
  isConfiguredAdsgramBlockId,
  isVerifiedMgramProof,
  pruneAdSessions,
  pushAdEvent,
  recordAdFailure,
  recordPlayerTalkAdCooldown,
  recordSdkS2SReward,
  recordTransferAdCooldown,
  registerAdsSdkWarmupRef,
  resolveActor,
  verifyAndConsumeAdProof,
  verifyAndParseTelegramAuth,
} from './ads_economy_logic.ts';
import { SEASON_PRIZES, computePredictionLeaderboard } from './predictions_national_logic.ts';

export function registerAdsCoreRoutes(app: Express, ctx: AdServerContext) {
  // ─── Adsgram SDK Fallback Proxy & Config ─────────────────────────────────────
  let cachedAdsgramSdkJs = '';
  let cachedAdsgramSdkAt = 0;
  let adsgramSdkFetchInFlight: Promise<string> | null = null;
  const ADSGRAM_SDK_TTL_MS = 25 * 60 * 1000;

  async function getCachedAdsgramSdk(forceRefresh = false): Promise<string> {
    const now = Date.now();
    if (!forceRefresh && cachedAdsgramSdkJs && now - cachedAdsgramSdkAt < ADSGRAM_SDK_TTL_MS) {
      return cachedAdsgramSdkJs;
    }
    if (!adsgramSdkFetchInFlight) {
      adsgramSdkFetchInFlight = (async () => {
        try {
          const resp = await fetch('https://sad.adsgram.ai/js/sad.min.js', {
            headers: {
              'User-Agent': 'Mozilla/5.0 (compatible; VirtRPL-Adsgram-Proxy/1.0)',
              Accept: 'application/javascript, text/javascript, */*',
            },
            signal: AbortSignal.timeout(10000),
          });
          if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
          const text = await resp.text();
          if (text && !text.trimStart().startsWith('<') && text.length > 10000 && text.includes('Adsgram')) {
            cachedAdsgramSdkJs = text;
            cachedAdsgramSdkAt = Date.now();
          }
          return cachedAdsgramSdkJs;
        } catch (err) {
          if (cachedAdsgramSdkJs) return cachedAdsgramSdkJs;
          throw err;
        } finally {
          adsgramSdkFetchInFlight = null;
        }
      })();
    }
    return adsgramSdkFetchInFlight;
  }

  // Pre-warm SDK cache only when background workers explicitly start them
  registerAdsSdkWarmupRef(getCachedAdsgramSdk);

  app.get('/api/ads/sdk.js', async (_req, res) => {
    try {
      const code = await getCachedAdsgramSdk();
      if (!code) {
        return res.status(502).type('application/javascript').send('// Adsgram SDK upstream unavailable');
      }
      res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
      res.setHeader('Cache-Control', 'public, max-age=600');
      res.send(code);
    } catch {
      res.status(502).type('application/javascript').send('// Failed to fetch Adsgram SDK');
    }
  });

  const ALLOWED_ADSGRAM_PROXY_HOSTS = new Set([
    'api.adsgram.ai',
    'images.adsgram.ai',
    'image.adsgram.ai',
  ]);

  const handleAdsgramApiProxy = async (req: Request, res: Response) => {
    const rawUrl = req.method === 'POST'
      ? String(req.body?.url || '').trim()
      : String(req.query?.url || '').trim();
    if (!rawUrl) {
      return res.status(400).json({ error: 'Missing target url' });
    }
    let parsed: URL;
    try {
      parsed = new URL(rawUrl);
    } catch {
      return res.status(400).json({ error: 'Invalid target url' });
    }
    if (parsed.protocol !== 'https:' || !ALLOWED_ADSGRAM_PROXY_HOSTS.has(parsed.hostname.toLowerCase())) {
      return res.status(403).json({ error: 'Forbidden proxy host' });
    }

    const reqMethod = String(
      (req.method === 'POST' ? req.body?.method : 'GET') || 'GET'
    ).toUpperCase();
    if (reqMethod !== 'GET' && reqMethod !== 'HEAD') {
      return res.status(405).json({ error: 'Method not allowed' });
    }

    const clientIpRaw = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '').split(',')[0].trim();
    const fwdHeaders: Record<string, string> = {
      Accept: 'application/json, text/plain, */*',
    };
    const originHdr = String(req.headers.origin || '').trim();
    const refererHdr = String(req.headers.referer || '').trim();
    if (originHdr) fwdHeaders['Origin'] = originHdr;
    if (refererHdr) fwdHeaders['Referer'] = refererHdr;
    else if (originHdr) fwdHeaders['Referer'] = `${originHdr}/`;
    if (req.headers['user-agent']) fwdHeaders['User-Agent'] = String(req.headers['user-agent']);
    if (req.headers['accept-language']) fwdHeaders['Accept-Language'] = String(req.headers['accept-language']);
    if (clientIpRaw) {
      fwdHeaders['X-Forwarded-For'] = clientIpRaw;
      fwdHeaders['X-Real-IP'] = clientIpRaw;
    }

    const customHdrs = req.method === 'POST' && req.body?.headers && typeof req.body.headers === 'object'
      ? req.body.headers
      : {};
    for (const [k, v] of Object.entries(customHdrs)) {
      const lowK = String(k || '').toLowerCase();
      if (/^x-(color-scheme|is-fullscreen|accelerometer|gyroscope|device-orientation|viewport-height)$/.test(lowK) && v != null) {
        fwdHeaders[k] = String(v).slice(0, 256);
      }
    }

    try {
      const upstream = await fetch(parsed.toString(), {
        method: reqMethod,
        headers: fwdHeaders,
        redirect: 'manual',
        signal: AbortSignal.timeout(7500),
      });
      const ct = upstream.headers.get('content-type') || 'application/json; charset=utf-8';
      const buf = Buffer.from(await upstream.arrayBuffer());
      res.status(upstream.status);
      res.setHeader('Content-Type', ct);
      res.setHeader('Cache-Control', 'no-store');
      return res.send(buf);
    } catch (err: any) {
      return res.status(502).json({
        error: 'Adsgram upstream unreachable',
        detail: String(err?.message || 'Fetch error'),
      });
    }
  };

  app.post('/api/ads/api-proxy', handleAdsgramApiProxy);
  app.get('/api/ads/api-proxy', handleAdsgramApiProxy);

  app.get('/api/ads/config', (req, res) => {
    const db = ctx.getDb();
    const blocks = getAdsgramBlocks(db);
    const configuredBlocks: Record<string, boolean> = {};
    for (const def of ADSGRAM_BLOCKS) {
      configuredBlocks[def.key] = isConfiguredAdsgramBlockId(def, blocks[def.key]);
    }
    const mgramCfg = getMgramSettings(ctx, db);
    res.json({
      blocks,
      configuredBlocks,
      requireAdsgramS2S: !!db.settings?.requireAdsgramS2S,
      defs: ADSGRAM_BLOCKS,
      sponsors: SPONSORS,
      seasonPrizes: SEASON_PRIZES,
      mgram: {
        configured: mgramCfg.configured,
        enabled: mgramCfg.enabled,
        cooldownMs: MGRAM_COOLDOWN_MS,
      },
    });
  });

  app.post('/api/ads/start', (req, res) => {
    pruneAdSessions();
    const blockKey = String(req.body?.blockKey || '').trim();
    const def = ADSGRAM_BLOCKS.find((b) => b.key === blockKey);
    const actor = resolveActor(req);
    const hints = extractTgHintsFromReq(ctx, req);
    const tgId = String(hints.tgId || '').replace(/[^0-9]/g, '');

    const failStart = (
      msg: string,
      opts?: { category?: AdErrorCategory; blockId?: string; userMistake?: string; howToFix?: string }
    ) => {
      getMemBlockCounter(blockKey || '__unknown__').errors += 1;
      bumpErrorReason(msg);
      pushAdEvent(ctx, {
        type: 'error',
        blockKey,
        blockId: opts?.blockId || '',
        actorKey: actor.actorKey,
        tgId,
        detail: msg,
      });
      recordAdFailure(ctx, {
        stage: 'start',
        category: opts?.category,
        blockKey,
        blockId: opts?.blockId,
        actorKey: actor.actorKey,
        tgId,
        tgUsername: hints.username,
        detail: msg,
        userMistake: opts?.userMistake,
        howToFix: opts?.howToFix,
      });
      return ctx.fail(res, msg);
    };

    if (!def) {
      return failStart('Неизвестный рекламный блок Adsgram', { category: 'config_block' });
    }
    const db = ctx.getDb();
    const blocks = getAdsgramBlocks(db);
    const blockId = String(blocks[blockKey] || '').trim();
    if (!isConfiguredAdsgramBlockId(def, blockId)) {
      return failStart(
        `Рекламный блок «${def.label}» ещё не настроен (сейчас указана заглушка «${blockId}»). Укажите реальный Block ID из кабинета Adsgram в Админке → Настройки.`,
        { category: 'config_block', blockId }
      );
    }

    const supportsS2S = !blockId.toLowerCase().startsWith('int-');
    if (db.settings?.requireAdsgramS2S && supportsS2S && !tgId) {
      return failStart('Для строгой S2S-проверки просмотра рекламы откройте игру внутри Telegram Mini App.', {
        category: 'outside_telegram',
        blockId,
      });
    }

    const isAdminTest = req.body?.isAdminTest === true && (req as any).me?.role === 'admin';
    if (!isAdminTest) {
      if (blockKey === 'coins_short' || blockKey === 'coins_banner' || blockKey === 'coins_long') {
        const wallet = ensureWallet(db, actor.actorKey);
        const maxViews = PREDICTION_AD_MAX_PER_CYCLE;
        if (Number(wallet.adCounts[blockKey] || 0) >= maxViews) {
          return failStart(`Достигнут лимит блока (${maxViews}/${maxViews} за 24 часа).`, { category: 'limit', blockId });
        }
        const cdLeft = getCooldownLeftMs(wallet.lastAdAt[blockKey]);
        if (cdLeft > 0) {
          return failStart(`Перерыв между рекламами: подождите ещё ${fmtCooldownWords(cdLeft)}.`, { category: 'cooldown', blockId });
        }
      } else if ((blockKey === 'sponsor_long' || blockKey === 'sponsor_short' || blockKey === 'sponsor_banner') && actor.teamId) {
        const sp = SPONSORS.find((x) => x.blockKey === blockKey);
        if (sp) {
          const st = ensureSponsorState(db, actor.teamId);
          const isUnlimited = !!sp.unlimited || sp.maxViews <= 0;
          if (!isUnlimited && Number(st.views[sp.id] || 0) >= sp.maxViews) {
            return failStart(`Лимит показов у спонсора «${sp.name}» исчерпан (${sp.maxViews}/${sp.maxViews}) в этом 24-часовом цикле.`, { category: 'limit', blockId });
          }
          const cdLeft = getCooldownLeftMs(st.lastAdAt[sp.id]);
          if (cdLeft > 0) {
            return failStart(`Перерыв между рекламами у спонсора «${sp.name}»: подождите ещё ${fmtCooldownWords(cdLeft)}.`, { category: 'cooldown', blockId });
          }
        }
      } else if (blockKey === 'rfs_bonus' && actor.teamId) {
        const st = ensureSponsorState(db, actor.teamId);
        const cdLeft = getCooldownLeftMs(st.lastAdAt.rfs);
        if (cdLeft > 0) {
          return failStart(`Перерыв между рекламами РФС: подождите ещё ${fmtCooldownWords(cdLeft)}.`, { category: 'cooldown', blockId });
        }
      } else if ((NATIONAL_BLOCK_KEYS as readonly string[]).includes(blockKey)) {
        const ntCheck = checkNationalAdAllowed(db, actor.actorKey, blockKey);
        if (!ntCheck.ok) return failStart(ntCheck.error, { blockId });
      } else if (blockKey === 'friendly_request' || blockKey === 'friendly_accept') {
        const frCd = getFriendlyCooldownSummary(db, actor.actorKey);
        if (frCd.cooldownRemainingMs > 0) {
          return failStart(`Перерыв между рекламами: подождите ещё ${fmtCooldownWords(frCd.cooldownRemainingMs)}.`, { category: 'cooldown', blockId });
        }
      } else if ((NT_FRIENDLY_BLOCK_KEYS as readonly string[]).includes(blockKey)) {
        if (!actor.teamId) {
          return failStart('Реклама для матча со сборной доступна только из кабинета клуба.', {
            category: 'other',
            blockId,
            userMistake: 'Пользователь запустил рекламу для матча со сборной не из кабинета своего клуба.',
            howToFix: 'Войдите в кабинет клуба и запускайте просмотр оттуда.',
          });
        }
        const ntFrCheck = checkNtFriendlyAdAllowed(db, actor.teamId, blockKey);
        if (!ntFrCheck.ok) return failStart(ntFrCheck.error, { blockId });
      } else if (blockKey === 'interview_ask') {
        const ivCheck = checkInterviewAdAllowed(db, actor.actorKey);
        if (!ivCheck.ok) return failStart(ivCheck.error, { category: 'cooldown', blockId });
      } else if (blockKey === 'transfer_request') {
        const trCheck = checkTransferAdAllowed(db, actor.actorKey);
        if (!trCheck.ok) return failStart(trCheck.error, { category: 'cooldown', blockId });
      } else if (blockKey === 'player_talk') {
        if (blockId !== PLAYER_TALK_REQUIRED_BLOCK_ID) {
          return failStart(`Для разговора с игроком требуется рекламный блок #${PLAYER_TALK_REQUIRED_BLOCK_ID} (получен ${blockId}).`, { category: 'config_block', blockId });
        }
        const ptCheck = checkPlayerTalkAdAllowed(db, actor.actorKey);
        if (!ptCheck.ok) return failStart(ptCheck.error, { category: 'cooldown', blockId });
        const targetPid = String(req.body?.playerId || '').trim();
        if (targetPid && actor.teamId) {
          const seq = Math.max(1, Number(db.settings?.transferWindow?.windowSeq || 1));
          const winId = String(db.settings?.transferWindow?.windowId || `${ctx.S()}_w${seq}`);
          if (db.playerTalks?.[winId]?.[`${actor.teamId}:${targetPid}`]) {
            return failStart('Вы уже разговаривали с этим игроком в текущее трансферное окно.', {
              category: 'limit',
              blockId,
              userMistake: 'Пользователь пытался поговорить с игроком повторно в этом же трансферном окне (разрешено 1 раз за ТО).',
              howToFix: 'С этим игроком уже была беседа — выберите другого игрока или дождитесь следующего трансферного окна.',
            });
          }
        }
      } else if (blockKey === 'community_long' || blockKey === 'community_short') {
        if (!actor.teamId) {
          return failStart('Задачи общества доступны только из кабинета клуба.', { category: 'other', blockId });
        }
        const commChk = checkCommunityTaskAdAllowed(db, actor.teamId, blockKey);
        if (!commChk.ok) {
          const q = getCommunityTaskQuotaSummary(db, actor.teamId);
          return failStart(commChk.error, { category: q.limitReached ? 'limit' : commChk.isCooldown ? 'cooldown' : 'other', blockId });
        }
      }
    }
    if (blockKey === 'player_talk' && blockId !== PLAYER_TALK_REQUIRED_BLOCK_ID) {
      return failStart(`Неверный ID рекламного блока для разговора с игроком: ожидается ${PLAYER_TALK_REQUIRED_BLOCK_ID}.`, { category: 'config_block', blockId });
    }

    const minWatchMs = blockId.toLowerCase().startsWith('int-')
      ? 300
      : blockId.toLowerCase().startsWith('task-')
        ? 1000
        : def.format === 'long' || def.format === 'click_long'
          ? 3000
          : 1500;

    const token = 'ad_' + crypto.randomBytes(14).toString('hex');
    adSessions.set(token, {
      token,
      blockKey,
      blockId,
      actorKey: actor.actorKey,
      tgId,
      startedAt: Date.now(),
      minWatchMs,
      requiresClick: def.requiresClick,
      clicked: false,
      verified: false,
      s2sConfirmed: false,
      consumed: false,
      isAdminTest,
    });
    getMemBlockCounter(blockKey).started += 1;
    pushAdEvent(ctx, {
      type: 'start',
      blockKey,
      blockId,
      actorKey: actor.actorKey,
      tgId,
      detail: `Запуск блока (${def.format === 'short' && blockId.startsWith('int-') ? 'Interstitial' : blockId.startsWith('task-') ? 'Task' : 'Rewarded'})`,
    });
    res.json({
      ok: 1,
      sessionToken: token,
      blockKey,
      blockId,
      format: def.format,
      durationSec: def.durationSec,
      requiresClick: def.requiresClick,
      requireS2S: !!db.settings?.requireAdsgramS2S && supportsS2S,
    });
  });

  app.post('/api/ads/cancel', (req: any, res) => {
    const token = String(req.body?.sessionToken || '').trim();
    const reason = String(req.body?.reason || '').trim();
    const detail = String(req.body?.detail || '').trim();
    const afterError = req.body?.afterError === true;
    if (!token) return res.json({ ok: 1 });
    const s = adSessions.get(token);
    if (s && !s.consumed) {
      const actor = resolveActor(req);
      if (s.actorKey === actor.actorKey || (req.me?.role === 'admin' && s.actorKey.startsWith('admin:'))) {
        if (!afterError && reason !== 'too_long_session') {
          const isErr = reason === 'error' || reason === 'no_ad' || reason === 'sdk_error' || reason === 'no_click';
          const cnt = getMemBlockCounter(s.blockKey);
          if (isErr) cnt.errors += 1;
          else cnt.cancels += 1;
          const msg = detail || (reason === 'skip' ? 'Пользователь пропустил / закрыл рекламу' : 'Показ отменён');
          if (msg) bumpErrorReason(msg);
          const durationMs = Date.now() - s.startedAt;
          pushAdEvent(ctx, {
            type: isErr ? 'error' : 'cancel',
            blockKey: s.blockKey,
            blockId: s.blockId,
            actorKey: s.actorKey,
            tgId: s.tgId,
            durationMs,
            detail: msg,
          });
          recordAdFailure(ctx, {
            stage: 'sdk',
            reasonCode: reason,
            blockKey: s.blockKey,
            blockId: s.blockId,
            actorKey: s.actorKey,
            tgId: s.tgId,
            durationMs,
            requiresClick: s.requiresClick,
            clicked: s.clicked,
            detail: msg,
          });
        }
        if (s.blockKey === 'player_talk' && !s.isAdminTest && (reason === 'skip' || reason === 'no_click')) {
          const db = ctx.getDb();
          recordPlayerTalkAdCooldown(db, s.actorKey);
          ctx.save(["adCooldowns", "adStats"]);
        }
        adSessions.delete(token);
      }
    }
    res.json({ ok: 1 });
  });

  app.post('/api/ads/client-event', (req: any, res) => {
    const blockKey = String(req.body?.blockKey || '').trim().slice(0, 64);
    const blockId = String(req.body?.blockId || '').trim().slice(0, 64);
    const kind = String(req.body?.kind || 'error').trim();
    const reasonCode = String(req.body?.reasonCode || '').trim().slice(0, 48);
    const detail = String(req.body?.detail || '').trim().slice(0, 220);
    const sessionToken = String(req.body?.sessionToken || '').trim();
    const s = sessionToken ? adSessions.get(sessionToken) : undefined;
    const actor = resolveActor(req);
    const hints = extractTgHintsFromReq(ctx, req);
    const tgId = String(hints.tgId || s?.tgId || '').replace(/[^0-9]/g, '');
    if (detail) {
      const cnt = getMemBlockCounter(blockKey || s?.blockKey || '__unknown__');
      if (kind === 'cancel' || kind === 'skip') cnt.cancels += 1;
      else cnt.errors += 1;
      bumpErrorReason(detail);
      pushAdEvent(ctx, {
        type: kind === 'cancel' || kind === 'skip' ? 'cancel' : 'error',
        blockKey: blockKey || s?.blockKey || '',
        blockId: blockId || s?.blockId || '',
        actorKey: actor.actorKey,
        tgId,
        detail,
      });
      recordAdFailure(ctx, {
        stage: 'sdk',
        reasonCode: reasonCode || kind,
        blockKey: blockKey || s?.blockKey || '',
        blockId: blockId || s?.blockId || '',
        actorKey: actor.actorKey,
        tgId,
        tgUsername: hints.username,
        durationMs: s ? Date.now() - s.startedAt : undefined,
        requiresClick: s?.requiresClick,
        detail,
      });
    }
    res.json({ ok: 1 });
  });

  app.post('/api/ads/complete', async (req: any, res) => {
    pruneAdSessions();
    const db = ctx.getDb();
    const token = String(req.body?.sessionToken || '').trim();
    const s = adSessions.get(token);
    const actor = resolveActor(req);
    const hints = extractTgHintsFromReq(ctx, req);
    const fallbackTgId = String(hints.tgId || '').replace(/[^0-9]/g, '');

    if (!s) {
      const err = 'Рекламная сессия не найдена или уже закрыта.';
      recordAdFailure(ctx, {
        stage: 'complete',
        category: 'session_proof',
        actorKey: actor.actorKey,
        tgId: fallbackTgId,
        tgUsername: hints.username,
        detail: err,
      });
      return ctx.fail(res, err);
    }

    const durationMs = Date.now() - s.startedAt;
    const adminClubBridge =
      req.me?.role === 'admin' &&
      ((s.actorKey.startsWith('admin:') && actor.actorKey.startsWith('club:')) ||
        (s.actorKey.startsWith('club:') && actor.actorKey.startsWith('admin:')));
    if (s.actorKey !== actor.actorKey && !adminClubBridge) {
      const err = 'Сессия не принадлежит текущему пользователю.';
      recordAdFailure(ctx, {
        stage: 'complete',
        category: 'session_proof',
        blockKey: s.blockKey,
        blockId: s.blockId,
        actorKey: actor.actorKey,
        tgId: fallbackTgId || s.tgId,
        tgUsername: hints.username,
        durationMs,
        detail: `${err} (сессия ${s.actorKey}, запрос ${actor.actorKey})`,
      });
      return ctx.fail(res, err);
    }
    if (s.verified && !s.consumed) {
      return res.json({ ok: 1, adProof: token, blockKey: s.blockKey, blockId: s.blockId, clicked: s.clicked });
    }
    if (s.consumed) {
      const err = 'Этот просмотр рекламы уже использован.';
      return ctx.fail(res, err);
    }

    if (durationMs > AD_SESSION_TTL_MS) {
      const err = 'Истекло время рекламной сессии (>60 мин)';
      getMemBlockCounter(s.blockKey).errors += 1;
      bumpErrorReason(err);
      pushAdEvent(ctx, { type: 'error', blockKey: s.blockKey, blockId: s.blockId, actorKey: s.actorKey, tgId: s.tgId, durationMs, detail: err });
      recordAdFailure(ctx, {
        stage: 'complete',
        category: 'session_proof',
        blockKey: s.blockKey,
        blockId: s.blockId,
        actorKey: s.actorKey,
        tgId: s.tgId || fallbackTgId,
        tgUsername: hints.username,
        durationMs,
        detail: err,
      });
      adSessions.delete(token);
      return ctx.fail(res, 'Срок действия рекламной сессии истёк.');
    }

    const def = ADSGRAM_BLOCKS.find((b) => b.key === s.blockKey);
    const currentBlockId = String(getAdsgramBlocks(db)[s.blockKey] || '').trim();
    if (!isConfiguredAdsgramBlockId(def, s.blockId) || currentBlockId !== s.blockId) {
      const err = 'Рекламный блок Adsgram не настроен или был изменён.';
      recordAdFailure(ctx, {
        stage: 'complete',
        category: 'config_block',
        blockKey: s.blockKey,
        blockId: s.blockId,
        actorKey: s.actorKey,
        tgId: s.tgId || fallbackTgId,
        tgUsername: hints.username,
        durationMs,
        detail: `${err} (ожидался ${currentBlockId || '—'})`,
      });
      adSessions.delete(token);
      return ctx.fail(res, err);
    }

    const sdkCompleted = req.body?.sdkCompleted === true;
    const done = req.body?.done === true;
    const hasError = req.body?.error === true;
    if (!sdkCompleted || !done || hasError) {
      const errMsg = String(req.body?.description || 'Реклама Adsgram не была досмотрена до конца (показ не подтверждён).');
      getMemBlockCounter(s.blockKey).errors += 1;
      bumpErrorReason(errMsg);
      pushAdEvent(ctx, { type: 'error', blockKey: s.blockKey, blockId: s.blockId, actorKey: s.actorKey, tgId: s.tgId, durationMs, detail: errMsg });
      recordAdFailure(ctx, {
        stage: 'complete',
        reasonCode: 'skip',
        blockKey: s.blockKey,
        blockId: s.blockId,
        actorKey: s.actorKey,
        tgId: s.tgId || fallbackTgId,
        tgUsername: hints.username,
        durationMs,
        detail: errMsg,
      });
      adSessions.delete(token);
      return ctx.fail(res, errMsg);
    }

    if (durationMs < s.minWatchMs) {
      const fastMsg = `Слишком быстрое завершение (${durationMs} мс < ${s.minWatchMs} мс)`;
      getMemBlockCounter(s.blockKey).errors += 1;
      bumpErrorReason('Слишком быстрое завершение показа');
      pushAdEvent(ctx, { type: 'error', blockKey: s.blockKey, blockId: s.blockId, actorKey: s.actorKey, tgId: s.tgId, durationMs, detail: fastMsg });
      recordAdFailure(ctx, {
        stage: 'complete',
        category: 'too_fast',
        blockKey: s.blockKey,
        blockId: s.blockId,
        actorKey: s.actorKey,
        tgId: s.tgId || fallbackTgId,
        tgUsername: hints.username,
        durationMs,
        minWatchMs: s.minWatchMs,
        detail: fastMsg,
      });
      adSessions.delete(token);
      return ctx.fail(res, 'Слишком быстрое завершение показа — реклама не была просмотрена полностью.');
    }

    const clicked = req.body?.clicked === true;
    if (s.blockKey === 'player_talk' && s.blockId !== PLAYER_TALK_REQUIRED_BLOCK_ID) {
      const err = `Неверный ID рекламного блока Adsgram: ожидается ${PLAYER_TALK_REQUIRED_BLOCK_ID}.`;
      recordAdFailure(ctx, {
        stage: 'complete',
        category: 'config_block',
        blockKey: s.blockKey,
        blockId: s.blockId,
        actorKey: s.actorKey,
        tgId: s.tgId || fallbackTgId,
        tgUsername: hints.username,
        durationMs,
        detail: err,
      });
      adSessions.delete(token);
      return ctx.fail(res, err);
    }
    if (s.requiresClick && !clicked) {
      if (s.blockKey === 'player_talk' && !s.isAdminTest) {
        recordPlayerTalkAdCooldown(db, s.actorKey);
        ctx.save(["adCooldowns", "adStats"]);
      }
      getMemBlockCounter(s.blockKey).errors += 1;
      bumpErrorReason(s.blockKey === 'player_talk' ? `Просмотр блока ${PLAYER_TALK_REQUIRED_BLOCK_ID} без клика` : 'Не завершён клик/показ рекламного предложения');
      pushAdEvent(ctx, { type: 'error', blockKey: s.blockKey, blockId: s.blockId, actorKey: s.actorKey, tgId: s.tgId, durationMs, detail: 'Не зафиксирован обязательный клик по рекламе' });
      recordAdFailure(ctx, {
        stage: 'complete',
        category: 'no_click',
        blockKey: s.blockKey,
        blockId: s.blockId,
        actorKey: s.actorKey,
        tgId: s.tgId || fallbackTgId,
        tgUsername: hints.username,
        durationMs,
        requiresClick: true,
        clicked: false,
        detail: s.blockKey === 'player_talk' ? `Просмотр блока #${PLAYER_TALK_REQUIRED_BLOCK_ID} без обязательного клика` : 'Не зафиксирован обязательный клик по рекламе',
      });
      adSessions.delete(token);
      return ctx.fail(
        res,
        s.blockKey === 'player_talk'
          ? `Клик по рекламе (#${PLAYER_TALK_REQUIRED_BLOCK_ID}) не зафиксирован! Для разговора с игроком обязательно перейдите/кликните по объявлению. Следующая попытка через 3 минуты.`
          : 'Необходимо кликнуть и полностью завершить показ рекламного предложения.'
      );
    }

    if (db.settings?.requireAdsgramS2S && !s.blockId.toLowerCase().startsWith('int-')) {
      let s2sOk = !!s.s2sConfirmed || consumeSdkS2SReward(s.tgId, s.blockId, s.startedAt);
      if (!s2sOk && s.tgId) {
        // Adsgram sends the Reward URL GET request after client reward fires; wait briefly for callback delivery.
        for (let attempt = 0; attempt < 12 && !s2sOk; attempt++) {
          await new Promise((r) => setTimeout(r, 250));
          s2sOk = !!s.s2sConfirmed || consumeSdkS2SReward(s.tgId, s.blockId, s.startedAt);
        }
      }
      if (!s2sOk) {
        getMemBlockCounter(s.blockKey).errors += 1;
        bumpErrorReason('S2S Reward callback от Adsgram не поступил за 3с');
        pushAdEvent(ctx, { type: 's2s_fail', blockKey: s.blockKey, blockId: s.blockId, actorKey: s.actorKey, tgId: s.tgId, durationMs, detail: 'S2S Reward callback не поступил в течение 3 сек — просмотр отклонён строгим режимом' });
        recordAdFailure(ctx, {
          stage: 'complete',
          category: 's2s_fail',
          blockKey: s.blockKey,
          blockId: s.blockId,
          actorKey: s.actorKey,
          tgId: s.tgId || fallbackTgId,
          tgUsername: hints.username,
          durationMs,
          detail: 'S2S Reward callback от Adsgram не поступил в течение 3 сек (строгий режим)',
        });
        adSessions.delete(token);
        return ctx.fail(
          res,
          'Сервер Adsgram не подтвердил просмотр (S2S Reward callback не поступил). Проверьте Reward URL в блоке Adsgram или отключите строгий S2S-режим в Админке.'
        );
      }
    }

    if (s.blockKey === 'transfer_request' && !s.isAdminTest) {
      const trCd = checkTransferAdAllowed(db, s.actorKey);
      if (!trCd.ok) {
        recordAdFailure(ctx, {
          stage: 'complete',
          category: 'cooldown',
          blockKey: s.blockKey,
          blockId: s.blockId,
          actorKey: s.actorKey,
          tgId: s.tgId || fallbackTgId,
          tgUsername: hints.username,
          durationMs,
          detail: trCd.error,
        });
        adSessions.delete(token);
        return ctx.fail(res, trCd.error);
      }
    }
    if (s.blockKey === 'player_talk' && !s.isAdminTest) {
      const ptCd = checkPlayerTalkAdAllowed(db, s.actorKey);
      if (!ptCd.ok) {
        recordAdFailure(ctx, {
          stage: 'complete',
          category: 'cooldown',
          blockKey: s.blockKey,
          blockId: s.blockId,
          actorKey: s.actorKey,
          tgId: s.tgId || fallbackTgId,
          tgUsername: hints.username,
          durationMs,
          detail: ptCd.error,
        });
        adSessions.delete(token);
        return ctx.fail(res, ptCd.error);
      }
    }

    s.clicked = clicked;
    s.verified = true;
    s.verifiedAt = Date.now();
    let cooldown: any = null;
    if (s.blockKey === 'transfer_request' && !s.isAdminTest) {
      recordTransferAdCooldown(db, s.actorKey);
      cooldown = getTransferCooldownSummary(db, s.actorKey);
      ctx.save(["adCooldowns", "adStats"]);
    } else if (s.blockKey === 'player_talk' && !s.isAdminTest) {
      recordPlayerTalkAdCooldown(db, s.actorKey);
      cooldown = getPlayerTalkCooldownSummary(db, s.actorKey);
      ctx.save(["adCooldowns", "adStats"]);
    }
    getMemBlockCounter(s.blockKey).completed += 1;
    const dbStat = ensureDbAdStat(db, s.blockKey);
    dbStat.completed = Number(dbStat.completed || 0) + 1;
    dbStat.lastAt = s.verifiedAt;
    pushAdEvent(ctx, {
      type: 'complete',
      blockKey: s.blockKey,
      blockId: s.blockId,
      actorKey: s.actorKey,
      tgId: s.tgId,
      durationMs,
      detail: `Просмотр подтверждён (${Math.round(durationMs / 100) / 10}с${s.requiresClick ? (clicked ? ' · клик OK' : ' · без клика') : ''}${s.s2sConfirmed ? ' · S2S OK' : ''})`,
    });
    res.json({ ok: 1, adProof: token, blockKey: s.blockKey, blockId: s.blockId, clicked: s.clicked, ...(cooldown ? { cooldown } : {}) });
  });

  const handleSdkS2SReward = (req: any, res: Response) => {
    const rawTgId =
      req.query?.userid ||
      req.query?.userId ||
      req.query?.tgid ||
      req.query?.tgId ||
      req.query?.user_id ||
      req.query?.telegram_id ||
      req.body?.userid ||
      req.body?.userId ||
      req.body?.tgid ||
      '';
    const tgId = String(rawTgId).replace(/[^0-9]/g, '').slice(0, 32);
    const blockId = String(
      req.query?.blockid ||
      req.query?.blockId ||
      req.query?.block_id ||
      req.body?.blockid ||
      req.body?.blockId ||
      ''
    ).trim();
    if (!tgId) {
      return res.status(400).json({ ok: 0, error: 'Missing userid' });
    }
    recordSdkS2SReward(tgId, blockId, ctx);
    return res.json({ ok: 1, recorded: true });
  };

  app.get('/api/ads/sdk-reward', handleSdkS2SReward);
  app.post('/api/ads/sdk-reward', handleSdkS2SReward);

  // ─── Club Sponsors & RFS Bonus ────────────────────────────────────────────────
  // ─── Товарищеский матч со сборной: засчитать просмотр рекламы (100 просмотров на заявку) ───
  app.post('/api/club/friendly/national/ad-credit', ctx.needClub, (req: any, res) => {
    const db = ctx.getDb();
    const blockKey = String(req.body?.blockKey || '').trim();
    const actor = resolveActor(req);
    const out = creditNtFriendlyAd(ctx, req.tid, blockKey, actor.actorKey, req.body?.adProof);
    if (!out.ok) return ctx.fail(res, out.error);
    ctx.save(["ntFriendlyAds", "adStats"]);
    res.json({ ok: 1, ads: getNtFriendlyAdSummary(db, req.tid) });
  });

  app.get('/api/club/sponsors', ctx.needClub, (req: any, res) => {
    res.json(buildSponsorSummary(ctx, req.tid));
  });

  app.post('/api/club/sponsors/request', ctx.needClub, (req: any, res) => {
    const db = ctx.getDb();
    const sponsorId = String(req.body?.sponsorId || '').trim();
    const actor = resolveActor(req);
    if (sponsorId === 'mgram') {
      const isMgMain = isVerifiedMgramProof(req.body?.adProof, 'sponsor_mgram', actor.actorKey, req.me?.role);
      const isMgLegacy = !isMgMain && isVerifiedMgramProof(req.body?.adProof, 'sponsor_long', actor.actorKey, req.me?.role);
      if (!isMgMain && !isMgLegacy) {
        return ctx.fail(res, 'Для этого блока требуется подтверждённый просмотр MGRAM.');
      }
      const proofBlockKey = isMgMain ? 'sponsor_mgram' : 'sponsor_long';
      const v = verifyAndConsumeAdProof(req.body?.adProof, proofBlockKey, actor.actorKey, false, req.me?.role);
      if (!v.ok) return ctx.fail(res, v.error);
      const credit = executeSponsorCredit(ctx, req.tid, MGRAM_SPONSOR_CONFIG, { isMgram: true });
      if (!credit.ok) return ctx.fail(res, credit.error);
      return res.json(credit);
    }
    const sp = SPONSORS.find((x) => x.id === sponsorId);
    if (!sp) return ctx.fail(res, 'Спонсор не найден');
    const st = ensureSponsorState(db, req.tid);
    const currentViews = Number(st.views[sp.id] || 0);
    const isUnlimited = !!sp.unlimited || sp.maxViews <= 0;
    const isMgram = isVerifiedMgramProof(req.body?.adProof, sp.blockKey, actor.actorKey, req.me?.role);
    if (!isMgram) {
      if (!isUnlimited && currentViews >= sp.maxViews) {
        const err = `Лимит показов у спонсора «${sp.name}» исчерпан (${sp.maxViews}/${sp.maxViews}) в этом 24-часовом цикле.`;
        recordAdFailure(ctx, { stage: 'credit', category: 'limit', blockKey: sp.blockKey, actorKey: actor.actorKey, detail: err });
        return ctx.fail(res, err);
      }
      const spCdLeft = getCooldownLeftMs(st.lastAdAt[sp.id]);
      if (spCdLeft > 0) {
        const err = `Перерыв между рекламами у спонсора «${sp.name}»: подождите ещё ${fmtCooldownWords(spCdLeft)}.`;
        recordAdFailure(ctx, { stage: 'credit', category: 'cooldown', blockKey: sp.blockKey, actorKey: actor.actorKey, detail: err });
        return ctx.fail(res, err);
      }
    }
    const v = verifyAndConsumeAdProof(req.body?.adProof, sp.blockKey, actor.actorKey, false, req.me?.role);
    if (!v.ok) return ctx.fail(res, v.error);

    const credit = executeSponsorCredit(ctx, req.tid, sp, { isMgram });
    if (!credit.ok) return ctx.fail(res, credit.error);
    res.json(credit);
  });

  app.post('/api/club/sponsors/rfs-claim', ctx.needClub, (req: any, res) => {
    const db = ctx.getDb();
    const actor = resolveActor(req);
    const st = ensureSponsorState(db, req.tid);
    const totalViews = SPONSORS.reduce((acc, s) => acc + Number(st.views[s.id] || 0), 0);
    if (totalViews < RFS_REQUIRED_VIEWS) {
      const err = `Сначала нужно просмотреть ${RFS_REQUIRED_VIEWS} реклам Adsgram у спонсоров (сейчас ${totalViews}/${RFS_REQUIRED_VIEWS}).`;
      recordAdFailure(ctx, { stage: 'credit', category: 'other', blockKey: 'rfs_bonus', actorKey: actor.actorKey, detail: err, userMistake: err, howToFix: `Досмотрите ${RFS_REQUIRED_VIEWS} реклам Adsgram у спонсоров перед получением бонуса РФС.` });
      return ctx.fail(res, err);
    }
    const isMgram = isVerifiedMgramProof(req.body?.adProof, 'rfs_bonus', actor.actorKey, req.me?.role);
    if (!isMgram) {
      if (Number(st.rfsExtraViews || 0) >= 30) {
        const err = 'Достигнут лимит блока Adsgram для бонуса РФС (30/30). Дождитесь 24-часового сброса.';
        recordAdFailure(ctx, { stage: 'credit', category: 'limit', blockKey: 'rfs_bonus', actorKey: actor.actorKey, detail: err });
        return ctx.fail(res, err);
      }
      const rfsCdLeft = getCooldownLeftMs(st.lastAdAt.rfs);
      if (rfsCdLeft > 0) {
        const err = `Перерыв между рекламами РФС: подождите ещё ${fmtCooldownWords(rfsCdLeft)}.`;
        recordAdFailure(ctx, { stage: 'credit', category: 'cooldown', blockKey: 'rfs_bonus', actorKey: actor.actorKey, detail: err });
        return ctx.fail(res, err);
      }
    }
    const v = verifyAndConsumeAdProof(req.body?.adProof, 'rfs_bonus', actor.actorKey, false, req.me?.role);
    if (!v.ok) return ctx.fail(res, v.error);

    ctx.ensureInitialBudgets();
    const t = ctx.team(req.tid);
    const reward = 1000;
    const isActivation = !st.rfsClaimed;
    st.rfsClaimed = true;
    if (!isMgram) {
      st.rfsExtraViews = Number(st.rfsExtraViews || 0) + 1;
      st.lastAdAt.rfs = Date.now();
    } else {
      st.rfsMgramViews = Number(st.rfsMgramViews || 0) + 1;
    }
    st.rfsEarnedEur = Number(st.rfsEarnedEur || 0) + reward;
    const nowIso = new Date().toISOString();

    if (t) {
      t.budget = Number(t.budget || 0) + reward;
      db.budgetHistory ||= [];
      db.budgetHistory.push({
        id: 'bh_' + ctx.uid(),
        teamId: t.id,
        amount: reward,
        type: 'rfs_bonus_ad',
        ...(isMgram ? { isMgram: true } : {}),
        typeLabel: isMgram ? 'Бонус от РФС (MGRAM)' : 'Бонус от РФС',
        description: isActivation
          ? `Бонус от РФС активирован (после ${RFS_REQUIRED_VIEWS}/${RFS_REQUIRED_VIEWS} реклам): +€${reward.toLocaleString('ru-RU')}`
          : isMgram
            ? `Бонусная реклама РФС MGRAM #${st.rfsMgramViews}: +€${reward.toLocaleString('ru-RU')}`
            : `Бонусная реклама РФС #${st.rfsExtraViews}: +€${reward.toLocaleString('ru-RU')}`,
        date: nowIso,
      });
    }

    st.history.unshift({
      id: 'sph_' + ctx.uid(),
      sponsorId: 'rfs',
      sponsorName: isMgram ? 'Бонус от РФС · MGRAM' : 'Бонус от РФС',
      approved: true,
      amount: reward,
      date: nowIso,
    });
    st.history = st.history.slice(0, 30);

    const dbStat = ensureDbAdStat(db, 'rfs_bonus');
    if (isMgram) {
      dbStat.mgramApproved = Number(dbStat.mgramApproved || 0) + 1;
      dbStat.mgramEur = Number(dbStat.mgramEur || 0) + reward;
      const mgGlobal = ensureDbAdStat(db, 'mgram_global');
      mgGlobal.eur = Number(mgGlobal.eur || 0) + reward;
      mgGlobal.lastAt = Date.now();
    } else {
      dbStat.approved = Number(dbStat.approved || 0) + 1;
      dbStat.eur = Number(dbStat.eur || 0) + reward;
    }
    dbStat.lastAt = Date.now();

    pushAdEvent(ctx, {
      type: 'credit',
      blockKey: 'rfs_bonus',
      blockId: isMgram ? 'mgram' : (getAdsgramBlocks(db).rfs_bonus || 'rfs_bonus'),
      actorKey: `club:${req.tid}`,
      detail: isActivation
        ? `Активирован бонус от РФС${isMgram ? ' (MGRAM)' : ''}: +€${reward.toLocaleString('ru-RU')}`
        : isMgram
          ? `Бонусная реклама РФС MGRAM #${st.rfsMgramViews}: +€${reward.toLocaleString('ru-RU')}`
          : `Бонусная реклама РФС #${st.rfsExtraViews}: +€${reward.toLocaleString('ru-RU')}`,
      eur: reward,
    });

    ctx.save(["sponsorCycles", "teams", "budgetHistory", "adStats"]);
    res.json({
      ok: 1,
      amount: reward,
      isActivation,
      newBudget: t?.budget || 0,
      message: isActivation
        ? 'Бонус от РФС получен! +€1 000 на счёт, теперь каждая следующая реклама РФС приносит €1 000 до сброса таймера!'
        : `Бонусная реклама РФС засчитана: +€1 000 в бюджет клуба!`,
      summary: buildSponsorSummary(ctx, req.tid),
    });
  });

  // ─── Telegram WebApp Auto-Auth & Owner/Spectator Profiles ─────────────────────
  app.post('/api/auth/telegram', (req: any, res) => {
    const db = ctx.getDb();
    const parsed = verifyAndParseTelegramAuth(db, req.body?.initData, req.body?.user, req.headers, ctx.getTgBotToken?.());
    if (!parsed) {
      return ctx.fail(res, 'Данные Telegram не переданы');
    }
    const tgKey = `tg_${parsed.tgId}`;
    db.telegramUsers ||= {};
    const existingTgUser = db.telegramUsers[tgKey];
    if (!existingTgUser || !existingTgUser.verified || parsed.verified) {
      db.telegramUsers[tgKey] = {
        tgId: parsed.tgId,
        displayName: parsed.displayName,
        username: parsed.username,
        photoUrl: parsed.photoUrl,
        verified: parsed.verified,
        updatedAt: new Date().toISOString(),
      };
    }

    // Determine club link before creating any duplicate spectator profile
    db.telegramClubLinks ||= {};
    let activeTeamId: string | null = null;
    let clubProf: any = null;
    if (req.me?.role === 'club' && req.me.teamId) {
      activeTeamId = req.me.teamId;
      db.telegramClubLinks[tgKey] = activeTeamId;
      clubProf = ensureOwnerProfile(ctx, `club:${activeTeamId}`, parsed.displayName, parsed.photoUrl, {
        tgId: parsed.tgId,
        username: parsed.username,
      });
    } else if (db.telegramClubLinks[tgKey]) {
      const linkedTid = db.telegramClubLinks[tgKey];
      if (ctx.team(linkedTid)) {
        activeTeamId = linkedTid;
        clubProf = ensureOwnerProfile(ctx, `club:${activeTeamId}`, parsed.displayName, parsed.photoUrl, {
          tgId: parsed.tgId,
          username: parsed.username,
        });
      }
    }

    const specProf = clubProf
      ? (db.ownerProfiles?.[`user:${tgKey}`] || clubProf)
      : ensureOwnerProfile(ctx, `user:${tgKey}`, parsed.displayName, parsed.photoUrl, {
          tgId: parsed.tgId,
          username: parsed.username,
        });

    ctx.save(["telegramUsers", "telegramClubLinks", "ownerProfiles"]);
    res.json({
      ok: 1,
      verified: parsed.verified,
      telegramUser: db.telegramUsers[tgKey],
      spectatorProfile: specProf,
      linkedTeamId: activeTeamId,
    });
  });

  app.get('/api/profile', (req: any, res) => {
    const actor = resolveActor(req);
    const db = ctx.getDb();
    const hints = extractTgHintsFromReq(ctx, req);
    const prof = ensureOwnerProfile(ctx, actor.actorKey, hints.name, hints.photo, {
      tgId: hints.tgId,
      username: hints.username,
    });
    const board = computePredictionLeaderboard(ctx, ctx.S());
    const stats = board.find((x) => x.actorKey === actor.actorKey || (Array.isArray(x.aliasActorKeys) && x.aliasActorKeys.includes(actor.actorKey))) || {
      rank: null,
      correct: 0,
      wrong: 0,
      pending: 0,
      total: 0,
      kpd: 0,
      points: 0,
      coins: ensureWallet(db, actor.actorKey).coins,
    };
    const t = prof.teamId ? ctx.team(prof.teamId) : null;
    const favT = prof.favoriteTeamId ? ctx.team(prof.favoriteTeamId) : null;
    const tgKey = hints.tgId ? `tg_${hints.tgId}` : prof.telegramId ? `tg_${prof.telegramId}` : '';
    const tgRec = tgKey ? db.telegramUsers?.[tgKey] : null;
    res.json({
      profile: prof,
      profileKind: prof.profileKind || (actor.type === 'club' ? 'owner' : actor.type === 'admin' ? 'admin' : 'spectator'),
      stats,
      telegramUser: tgRec || (hints.tgId ? { tgId: hints.tgId, displayName: hints.name || '', username: hints.username || '', photoUrl: hints.photo || '' } : null),
      team: t ? { id: t.id, name: t.name, comp: t.comp, compName: ctx.compName(t.comp), logo: ctx.teamLogo(t.id), budget: t.budget || 0 } : null,
      favoriteTeam: favT ? { id: favT.id, name: favT.name, comp: favT.comp, logo: ctx.teamLogo(favT.id) } : null,
    });
  });

  app.get('/api/profile/:actorKey', (req, res) => {
    const targetKey = decodeURIComponent(String(req.params.actorKey || ''));
    if (!targetKey) return ctx.fail(res, 'Профиль не указан');
    const db = ctx.getDb();
    const prof = ensureOwnerProfile(ctx, targetKey);
    const board = computePredictionLeaderboard(ctx, ctx.S());
    const stats = board.find((x) => x.actorKey === targetKey || (Array.isArray(x.aliasActorKeys) && x.aliasActorKeys.includes(targetKey))) || {
      rank: null,
      correct: 0,
      wrong: 0,
      pending: 0,
      total: 0,
      kpd: 0,
      points: 0,
      coins: Number(db.predictionWallets?.[targetKey]?.coins ?? STARTER_COINS),
    };
    const t = prof.teamId ? ctx.team(prof.teamId) : null;
    const favT = prof.favoriteTeamId ? ctx.team(prof.favoriteTeamId) : null;
    res.json({
      profile: prof,
      profileKind: prof.profileKind || (targetKey.startsWith('club:') ? 'owner' : targetKey.startsWith('admin:') ? 'admin' : 'spectator'),
      stats,
      team: t ? { id: t.id, name: t.name, comp: t.comp, compName: ctx.compName(t.comp), logo: ctx.teamLogo(t.id), budget: t.budget || 0 } : null,
      favoriteTeam: favT ? { id: favT.id, name: favT.name, comp: favT.comp, logo: ctx.teamLogo(favT.id) } : null,
    });
  });

  app.post('/api/profile', (req: any, res) => {
    const actor = resolveActor(req);
    const db = ctx.getDb();
    const hints = extractTgHintsFromReq(ctx, req);
    const prof = ensureOwnerProfile(ctx, actor.actorKey, hints.name, hints.photo, {
      tgId: hints.tgId,
      username: hints.username,
    });

    if (req.body?.syncFromTelegram) {
      const tgKey = hints.tgId ? `tg_${hints.tgId}` : prof.telegramId ? `tg_${prof.telegramId}` : '';
      const tgRec = tgKey ? db.telegramUsers?.[tgKey] : null;
      const tgName = tgRec?.displayName || hints.name;
      const tgPhoto = tgRec?.photoUrl || hints.photo;
      if (!tgName && !tgPhoto) {
        return ctx.fail(res, 'Данные Telegram не обнаружены. Откройте приложение через Telegram-бота.');
      }
      if (tgName) {
        prof.displayName = tgName;
        prof.customName = false;
      }
      if (tgPhoto) {
        prof.photoUrl = tgPhoto;
        prof.customPhoto = false;
      }
      if (tgRec?.tgId || hints.tgId) prof.telegramId = tgRec?.tgId || hints.tgId;
      if (tgRec?.username || hints.username) prof.telegramUsername = tgRec?.username || hints.username;
      prof.updatedAt = new Date().toISOString();
      ctx.save("ownerProfiles");
      return res.json({ ok: 1, profile: prof, message: 'Имя и фото подтянуты из Telegram' });
    }

    const displayName = ctx.cleanTxt(req.body?.displayName, 60);
    const bio = ctx.cleanTxt(req.body?.bio, 400);
    const career = ctx.cleanTxt(req.body?.career, 800);
    const rawPhoto = String(req.body?.photoUrl || '').trim();
    if (displayName && displayName !== prof.displayName) {
      prof.displayName = displayName;
      prof.customName = true;
    }
    if (req.body?.bio !== undefined) prof.bio = bio;
    if (req.body?.career !== undefined && prof.profileKind !== 'spectator') prof.career = career;
    if (req.body?.favoriteTeamId !== undefined) {
      const ftid = String(req.body.favoriteTeamId || '').trim();
      prof.favoriteTeamId = ftid && ctx.team(ftid) ? ftid : null;
    }
    if (req.body?.photoUrl !== undefined) {
      if (!rawPhoto) {
        prof.photoUrl = '';
        prof.customPhoto = true;
      } else if (/^(https?:\/\/|data:image\/(png|jpeg|jpg|webp);base64,)/i.test(rawPhoto) && rawPhoto.length <= 220_000) {
        if (rawPhoto !== prof.photoUrl) prof.customPhoto = true;
        prof.photoUrl = rawPhoto;
      } else {
        return ctx.fail(res, 'Некорректное фото или слишком большой файл (макс. 200 КБ).');
      }
    }
    prof.updatedAt = new Date().toISOString();
    ctx.save("ownerProfiles");
    res.json({ ok: 1, profile: prof, message: prof.profileKind === 'spectator' ? 'Профиль зрителя обновлён' : 'Профиль владельца обновлён' });
  });
}
