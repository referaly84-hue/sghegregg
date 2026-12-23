import type { Express } from 'express';
import crypto from 'crypto';
import {
  type AdErrorCategory,
  type AdServerContext,
  ADSGRAM_BLOCKS,
  AD_COOLDOWN_MS,
  AD_ERROR_CATEGORY_LABELS,
  AD_SESSION_TTL_MS,
  CYCLE_MS,
  LINKNI_PREDICTIONS_MAX_VIEWS,
  LINKNI_PREDICTIONS_REWARD_COINS,
  MGRAM_COOLDOWN_MS,
  PLAYER_TALK_REQUIRED_BLOCK_ID,
  PREDICTION_AD_MAX_PER_CYCLE,
  RFS_REQUIRED_VIEWS,
  SPONSORS,
  STARTER_COINS,
  adSessions,
  buildNationalAdSummary,
  checkNationalAdAllowed,
  ensureAdsgramBlocksSyncedToCode,
  ensureOwnerProfile,
  ensureWallet,
  errorReasonCounts,
  executeCoinsCredit,
  extractLinkniSellCode,
  extractTgHintsFromReq,
  fallbackAdErrorLogs,
  fmtCooldownWords,
  getAdErrorLogs,
  getAdsgramBlocks,
  getCooldownLeftMs,
  getFlyeroSettings,
  getLinkniConfig,
  getMemBlockCounter,
  getMgramSettings,
  isConfiguredAdsgramBlockId,
  isVerifiedMgramProof,
  memAdCounters,
  pruneAdSessions,
  recentAdEvents,
  recentSdkS2SRewards,
  recordAdFailure,
  recordNationalAdUsage,
  resolveActor,
  resolveActorLabelForLog,
  roundCoins,
  verifyAndConsumeAdProof,
} from './ads_economy_logic.ts';
import {
  PREDICTION_MARKETS,
  SEASON_PRIZES,
  awardSeasonPredictionPrizes,
  computeFixtureMarkets,
  computePredictionLeaderboard,
  findMarketOption,
  getFixtureBetLockInfo,
  getFixtureKickoffMs,
  getNationalProposals,
  settlePredictionsForFixture,
} from './predictions_national_logic.ts';

export function registerPredictionsAndAdsAdminRoutes(app: Express, ctx: AdServerContext) {
  // ─── Predictions Tab & Coin Economy ───────────────────────────────────────────
  app.get('/api/predictions', (req: any, res) => {
    const db = ctx.getDb();
    const season = ctx.S();
    const now = Date.now();

    // Ensure any recently finished matches settle pending predictions (only scan fixtures that actually have pending bets)
    const pendingFixIds = new Set<string>();
    for (const p of Array.isArray(db.predictions) ? db.predictions : []) {
      if (p && p.status === 'pending' && p.fixtureId) pendingFixIds.add(p.fixtureId);
    }
    if (pendingFixIds.size > 0) {
      for (const f of db.fixtures || []) {
        if (f.status === 'done' && pendingFixIds.has(f.id)) settlePredictionsForFixture(ctx, f);
      }
    }

    const hints = extractTgHintsFromReq(ctx, req);
    const actor = resolveActor(req);
    const profile = ensureOwnerProfile(ctx, actor.actorKey, hints.name, hints.photo, {
      tgId: hints.tgId,
      username: hints.username,
    });
    const wallet = ensureWallet(db, actor.actorKey);
    const blocks = getAdsgramBlocks(db);

    const openFixtures = (db.fixtures || [])
      .filter((f: any) => {
        if ((f.season || season) !== season) return false;
        if (f.comp !== 'rpl' && f.comp !== 'fnl' && f.comp !== 'cup' && f.comp !== 'supercup' && f.comp !== 'friendly_match') return false;
        if (f.comp === 'friendly_match' && String(f.friendlyPrivacy || '').toLowerCase() === 'closed') return false;
        return !getFixtureBetLockInfo(f, now).locked;
      })
      .sort((a: any, b: any) => {
        const ka = getFixtureKickoffMs(a);
        const kb = getFixtureKickoffMs(b);
        if (Number.isFinite(ka) && Number.isFinite(kb) && ka !== kb) return ka - kb;
        return String(a.date || '').localeCompare(String(b.date || '')) || String(a.time || '').localeCompare(String(b.time || ''));
      })
      .slice(0, 32)
      .map((f: any) => {
        const fxLine = computeFixtureMarkets(ctx, f);
        const lockInfo = getFixtureBetLockInfo(f, now);
        const mot = ctx.getMatchOfTheTourInfo ? ctx.getMatchOfTheTourInfo(f) : null;
        return {
          id: f.id,
          comp: f.comp,
          compName: ctx.compName(f.comp),
          round: f.round,
          label: f.label || `Тур ${f.round || 1}`,
          date: f.gameDate || f.date,
          time: f.gameTime || f.time || '19:00',
          realDate: f.realDate || f.date,
          realTime: f.realTime || f.time || '19:00',
          realStartAt: lockInfo.kickoffAt,
          betCloseAt: lockInfo.betCloseAt,
          homeId: f.home,
          awayId: f.away,
          homeName: ctx.tn(f.home),
          awayName: ctx.tn(f.away),
          homeLogo: ctx.teamLogo(f.home),
          awayLogo: ctx.teamLogo(f.away),
          markets: fxLine.markets,
          quickScores: fxLine.quickScores,
          exactMatrix: fxLine.exactMatrix,
          expectedGoals: fxLine.expectedGoals,
          probs: fxLine.probs,
          refereeName: fxLine.refereeName,
          isMatchOfTheTour: !!mot?.isMatchOfTheTour,
          matchOfTheTourReason: mot?.isMatchOfTheTour ? mot.reason : null,
        };
      });

    const allPreds = Array.isArray(db.predictions) ? db.predictions : [];
    const myPredictions = allPreds
      .filter((p: any) => p.actorKey === actor.actorKey && p.season === season)
      .slice(-120)
      .reverse()
      .map((p: any) => {
        const fxObj = (db.fixtures || []).find((f: any) => f.id === p.fixtureId);
        const market = p.market || 'outcome';
        const found = findMarketOption(market, p.pick);
        const mot = fxObj && ctx.getMatchOfTheTourInfo ? ctx.getMatchOfTheTourInfo(fxObj) : null;
        return {
          ...p,
          market,
          marketTitle: p.marketTitle || found?.marketDef.title || 'Исход матча',
          pickLabel: p.pickLabel || (market === 'exact_score' ? `Точный счёт ${p.exactHome}:${p.exactAway}` : found?.option.label || p.pick),
          homeName: fxObj ? ctx.tn(fxObj.home) : p.homeName || 'Хозяева',
          awayName: fxObj ? ctx.tn(fxObj.away) : p.awayName || 'Гости',
          label: fxObj?.label || p.label || '',
          date: fxObj?.date || p.date || '',
          isMatchOfTheTour: !!mot?.isMatchOfTheTour,
        };
      });

    const leaderboard = computePredictionLeaderboard(ctx, season);
    const leagues: any[] = [];
    const linkniCfg = getLinkniConfig(ctx, db);
    const linkniPredViews = Number(wallet.adCounts.coins_linkni || 0);
    const linkniPredCdLeft = getCooldownLeftMs(wallet.lastAdAt.coins_linkni);
    const offerMeta = [
      { blockKey: 'coins_short', blockId: blocks.coins_short, label: 'Быстрый пас', durationHint: '5 сек', rewardCoins: 1, maxViews: PREDICTION_AD_MAX_PER_CYCLE },
      { blockKey: 'coins_banner', blockId: blocks.coins_banner, label: 'Щит у поля', durationHint: 'баннер', rewardCoins: 2, maxViews: PREDICTION_AD_MAX_PER_CYCLE },
      { blockKey: 'coins_long', blockId: blocks.coins_long, label: 'Перерыв матча', durationHint: '30 сек', rewardCoins: 3, maxViews: PREDICTION_AD_MAX_PER_CYCLE },
    ];
    res.json({
      season,
      actorKey: actor.actorKey,
      profile,
      profileKind: profile.profileKind || (actor.type === 'club' ? 'owner' : actor.type === 'admin' ? 'admin' : 'spectator'),
      wallet: {
        coins: roundCoins(Number(wallet.coins || 0)),
        totalEarnedCoins: roundCoins(Number(wallet.totalEarnedCoins || 0)),
        adCounts: wallet.adCounts,
        resetAt: wallet.cycleStartedAt ? wallet.cycleStartedAt + CYCLE_MS : null,
        cooldownMs: AD_COOLDOWN_MS,
      },
      coinOffers: offerMeta.map((om) => {
        const cdLeft = getCooldownLeftMs(wallet.lastAdAt[om.blockKey]);
        return {
          ...om,
          views: Number(wallet.adCounts[om.blockKey] || 0),
          cooldownRemainingMs: cdLeft,
          nextAvailableAt: cdLeft > 0 ? now + cdLeft : null,
        };
      }),
      linkniOffer: {
        enabled: linkniCfg.enabled,
        sellCode: linkniCfg.sellCode,
        label: 'Linkni — Партнёры',
        durationHint: 'подписка',
        rewardCoins: LINKNI_PREDICTIONS_REWARD_COINS,
        views: linkniPredViews,
        maxViews: LINKNI_PREDICTIONS_MAX_VIEWS,
        cooldownRemainingMs: linkniPredCdLeft,
        nextAvailableAt: linkniPredCdLeft > 0 ? now + linkniPredCdLeft : null,
      },
      mgram: (() => {
        const mg = getMgramSettings(ctx, db);
        return { configured: mg.configured, enabled: mg.enabled, cooldownMs: MGRAM_COOLDOWN_MS };
      })(),
      mgramOffer: (() => {
        const mg = getMgramSettings(ctx, db);
        const mgramViewsTotal =
          Number(wallet.mgramCounts?.coins_mgram || 0) +
          Number(wallet.mgramCounts?.coins_short || 0) +
          Number(wallet.mgramCounts?.coins_banner || 0) +
          Number(wallet.mgramCounts?.coins_long || 0);
        return {
          blockKey: 'coins_mgram',
          label: 'MGRAM · Безлимит',
          durationHint: 'без ограничений',
          rewardCoins: 4,
          unlimited: true,
          views: mgramViewsTotal,
          configured: mg.configured,
          enabled: mg.enabled,
          cooldownMs: MGRAM_COOLDOWN_MS,
        };
      })(),
      markets: PREDICTION_MARKETS,
      fixtures: openFixtures,
      myPredictions,
      leaderboard,
      leagues,
      teamsList: (db.teams || []).filter((t: any) => t.comp === 'rpl' || t.comp === 'fnl').map((t: any) => ({ id: t.id, name: t.name })),
      seasonPrizes: SEASON_PRIZES,
      seasonAwards: db.predictionSeasonAwards || [],
    });
  });

  app.post('/api/predictions/earn-coins', (req: any, res) => {
    const db = ctx.getDb();
    const blockKey = String(req.body?.blockKey || '').trim() as 'coins_short' | 'coins_banner' | 'coins_long' | 'coins_mgram';
    const rewardMap: Record<string, number> = { coins_short: 1, coins_banner: 2, coins_long: 3, coins_mgram: 4 };
    const reward = rewardMap[blockKey];
    const actor = resolveActor(req);
    if (!reward) {
      recordAdFailure(ctx, { stage: 'credit', category: 'config_block', blockKey, actorKey: actor.actorKey, detail: 'Неверный тип рекламы для получения монет' });
      return ctx.fail(res, 'Неверный тип рекламы для получения монет');
    }

    if (blockKey === 'coins_mgram') {
      const isMgMain = isVerifiedMgramProof(req.body?.adProof, 'coins_mgram', actor.actorKey, req.me?.role);
      const isMgLegacy = !isMgMain && isVerifiedMgramProof(req.body?.adProof, 'coins_long', actor.actorKey, req.me?.role);
      if (!isMgMain && !isMgLegacy) {
        return ctx.fail(res, 'Для этого блока требуется подтверждённый просмотр MGRAM.');
      }
      const proofBlockKey = isMgMain ? 'coins_mgram' : 'coins_long';
      const v = verifyAndConsumeAdProof(req.body?.adProof, proofBlockKey, actor.actorKey, false, req.me?.role);
      if (!v.ok) return ctx.fail(res, v.error);
      const credit = executeCoinsCredit(ctx, actor.actorKey, 'coins_mgram', { isMgram: true });
      if (!credit.ok) return ctx.fail(res, credit.error);
      return res.json(credit);
    }

    const wallet = ensureWallet(db, actor.actorKey);
    const maxViews = PREDICTION_AD_MAX_PER_CYCLE;
    const cur = Number(wallet.adCounts[blockKey] || 0);
    const isMgram = isVerifiedMgramProof(req.body?.adProof, blockKey, actor.actorKey, req.me?.role);
    if (!isMgram) {
      if (cur >= maxViews) {
        const err = `Достигнут лимит рекламного блока (${maxViews}/${maxViews} за 24 часа). Выберите другой формат или дождитесь сброса.`;
        recordAdFailure(ctx, { stage: 'credit', category: 'limit', blockKey, actorKey: actor.actorKey, detail: err });
        return ctx.fail(res, err);
      }
      const cdLeft = getCooldownLeftMs(wallet.lastAdAt[blockKey]);
      if (cdLeft > 0) {
        const err = `Перерыв между рекламами: подождите ещё ${fmtCooldownWords(cdLeft)}.`;
        recordAdFailure(ctx, { stage: 'credit', category: 'cooldown', blockKey, actorKey: actor.actorKey, detail: err });
        return ctx.fail(res, err);
      }
    }

    const v = verifyAndConsumeAdProof(req.body?.adProof, blockKey, actor.actorKey, false, req.me?.role);
    if (!v.ok) return ctx.fail(res, v.error);

    const credit = executeCoinsCredit(ctx, actor.actorKey, blockKey, { isMgram });
    if (!credit.ok) return ctx.fail(res, credit.error);
    res.json(credit);
  });

  const validateAndStageBets = (rawItems: any[], actorKey: string) => {
    const db = ctx.getDb();
    if (!Array.isArray(rawItems) || !rawItems.length) {
      return { ok: false as const, error: 'Купон пуст — выберите хотя бы один пункт линии.' };
    }
    if (rawItems.length > 30) {
      return { ok: false as const, error: 'Максимум 30 ставок в одном купоне.' };
    }
    const wallet = ensureWallet(db, actorKey);
    db.predictions ||= [];

    const lineCache = new Map<string, ReturnType<typeof computeFixtureMarkets>>();
    const seenKeys = new Set<string>();
    const staged: any[] = [];
    let totalStake = 0;

    for (const item of rawItems) {
      const fixtureId = String(item?.fixtureId || '').trim();
      const market = String(item?.market || 'outcome').trim();
      const pick = String(item?.pick || '').trim();
      const stake = Math.max(1, Math.min(500, Math.round(Number(item?.stake || 1))));
      if (!Number.isFinite(stake) || stake < 1) {
        return { ok: false as const, error: 'Укажите корректную сумму монет (от 1) для каждого пункта.' };
      }

      const found = findMarketOption(market, pick);
      if (!found || market === 'specials') {
        return { ok: false as const, error: `Неизвестный пункт линии (${market}:${pick}).` };
      }

      const f = (db.fixtures || []).find((x: any) => x.id === fixtureId);
      if (!f) return { ok: false as const, error: 'Один из матчей не найден.' };
      if (f.comp === 'friendly_match' && String(f.friendlyPrivacy || '').toLowerCase() === 'closed') {
        return { ok: false as const, error: 'Прогнозы на закрытый товарищеский матч недоступны.' };
      }
      if (f.status !== 'scheduled') return { ok: false as const, error: `Приём ставок на матч «${ctx.tn(f.home)} — ${ctx.tn(f.away)}» уже закрыт.` };
      if (getFixtureBetLockInfo(f).locked) {
        return { ok: false as const, error: `Приём ставок на матч «${ctx.tn(f.home)} — ${ctx.tn(f.away)}» завершается за 2 минуты до начала.` };
      }

      const rawEh = item?.exactHome;
      const rawEa = item?.exactAway;
      const hasExact = rawEh !== '' && rawEh !== null && rawEh !== undefined && rawEa !== '' && rawEa !== null && rawEa !== undefined;
      const exactHome = market === 'exact_score' && hasExact ? Math.max(0, Math.min(20, Math.round(Number(rawEh)))) : null;
      const exactAway = market === 'exact_score' && hasExact ? Math.max(0, Math.min(20, Math.round(Number(rawEa)))) : null;
      if (market === 'exact_score' && (exactHome === null || exactAway === null)) {
        return { ok: false as const, error: 'Укажите точный счёт хозяев и гостей (например, 2:1).' };
      }

      const itemKey = market === 'exact_score'
        ? `${fixtureId}|${market}|${exactHome}:${exactAway}`
        : `${fixtureId}|${market}|${pick}`;
      if (seenKeys.has(itemKey)) {
        return { ok: false as const, error: 'В купоне есть дублирующийся пункт.' };
      }
      seenKeys.add(itemKey);

      const duplicate = db.predictions.find((p: any) => {
        if (p.fixtureId !== fixtureId || p.actorKey !== actorKey || (p.market || 'outcome') !== market) return false;
        if (market === 'exact_score') return Number(p.exactHome) === exactHome && Number(p.exactAway) === exactAway;
        return p.pick === pick;
      });
      if (duplicate) {
        return { ok: false as const, error: `Ставка «${duplicate.pickLabel}» в матче ${ctx.tn(f.home)} — ${ctx.tn(f.away)} уже принята.` };
      }

      let fxLine = lineCache.get(fixtureId);
      if (!fxLine) {
        fxLine = computeFixtureMarkets(ctx, f);
        lineCache.set(fixtureId, fxLine);
      }
      const fxMarket = fxLine.markets.find((m) => m.id === market);
      const fxOption = fxMarket?.options.find((o) => o.pick === pick) || found.option;
      const finalOdd = market === 'exact_score'
        ? fxLine.calcExactOdd(exactHome!, exactAway!)
        : Number(fxOption.odd || found.option.odd);
      const finalBasePts = Math.max(1, Math.round(finalOdd * 1.5));
      const pickLabel = market === 'exact_score'
        ? `Точный счёт ${exactHome}:${exactAway}`
        : fxOption.label;

      totalStake += stake;
      staged.push({
        f,
        season: f.season || ctx.S(),
        market,
        marketTitle: fxMarket?.title || found.marketDef.title,
        pick,
        pickLabel,
        odd: finalOdd,
        basePts: finalBasePts,
        exactHome,
        exactAway,
        stake,
      });
    }

    if (roundCoins(Number(wallet.coins || 0)) < totalStake) {
      return {
        ok: false as const,
        error: `Недостаточно монет: сумма ставок ${totalStake} мон., на балансе ${roundCoins(Number(wallet.coins || 0))} мон. Посмотрите рекламу, чтобы получить монеты.`,
      };
    }

    return { ok: true as const, wallet, staged, totalStake };
  };

  app.post('/api/predictions/bet', (req: any, res) => {
    const db = ctx.getDb();
    const hints = extractTgHintsFromReq(ctx, req);
    const actor = resolveActor(req);
    ensureOwnerProfile(ctx, actor.actorKey, hints.name, hints.photo, { tgId: hints.tgId, username: hints.username });

    const check = validateAndStageBets([req.body || {}], actor.actorKey);
    if (!check.ok) return ctx.fail(res, check.error);

    const s = check.staged[0];
    check.wallet.coins = roundCoins(Number(check.wallet.coins) - s.stake);
    const pred = {
      id: 'pr_' + ctx.uid(),
      season: s.season,
      actorKey: actor.actorKey,
      teamId: actor.teamId,
      fixtureId: s.f.id,
      homeName: ctx.tn(s.f.home),
      awayName: ctx.tn(s.f.away),
      label: s.f.label || `Тур ${s.f.round || 1}`,
      date: s.f.date,
      market: s.market,
      marketTitle: s.marketTitle,
      pick: s.pick,
      pickLabel: s.pickLabel,
      odd: s.odd,
      basePts: s.basePts,
      exactHome: s.exactHome,
      exactAway: s.exactAway,
      stake: s.stake,
      status: 'pending',
      pointsAwarded: 0,
      coinsWon: 0,
      createdAt: new Date().toISOString(),
    };
    db.predictions.push(pred);
    ctx.save("predictions");

    res.json({
      ok: 1,
      prediction: pred,
      coins: check.wallet.coins,
      message: `Ставка «${s.pickLabel}» (×${s.odd.toFixed(2)}) принята — списано ${s.stake} мон.`,
    });
  });

  app.post('/api/predictions/bet-batch', (req: any, res) => {
    const db = ctx.getDb();
    const hints = extractTgHintsFromReq(ctx, req);
    const actor = resolveActor(req);
    ensureOwnerProfile(ctx, actor.actorKey, hints.name, hints.photo, { tgId: hints.tgId, username: hints.username });

    const check = validateAndStageBets(req.body?.bets, actor.actorKey);
    if (!check.ok) return ctx.fail(res, check.error);

    check.wallet.coins = roundCoins(Number(check.wallet.coins) - check.totalStake);
    const created: any[] = [];
    const nowIso = new Date().toISOString();
    for (const s of check.staged) {
      const pred = {
        id: 'pr_' + ctx.uid(),
        season: s.season,
        actorKey: actor.actorKey,
        teamId: actor.teamId,
        fixtureId: s.f.id,
        homeName: ctx.tn(s.f.home),
        awayName: ctx.tn(s.f.away),
        label: s.f.label || `Тур ${s.f.round || 1}`,
        date: s.f.date,
        market: s.market,
        marketTitle: s.marketTitle,
        pick: s.pick,
        pickLabel: s.pickLabel,
        odd: s.odd,
        basePts: s.basePts,
        exactHome: s.exactHome,
        exactAway: s.exactAway,
        stake: s.stake,
        status: 'pending',
        pointsAwarded: 0,
        coinsWon: 0,
        createdAt: nowIso,
      };
      db.predictions.push(pred);
      created.push(pred);
    }
    ctx.save("predictions");

    res.json({
      ok: 1,
      predictions: created,
      coins: check.wallet.coins,
      totalStake: check.totalStake,
      message: created.length === 1
        ? `Ставка «${created[0].pickLabel}» (×${created[0].odd.toFixed(2)}) принята — ${check.totalStake} мон.`
        : `Принято ставок: ${created.length} (списано ${check.totalStake} мон.)!`,
    });
  });

  app.post('/api/predictions/league/create', (req: any, res) => {
    const db = ctx.getDb();
    const name = ctx.cleanTxt(req.body?.name, 50);
    if (name.length < 2) return ctx.fail(res, 'Введите название лиги (от 2 символов)');
    const description = ctx.cleanTxt(req.body?.description, 160);
    const isPublic = req.body?.isPublic !== false;
    const actor = resolveActor(req);
    ensureOwnerProfile(ctx, actor.actorKey);
    ensureWallet(db, actor.actorKey);

    db.predictionLeagues ||= [];
    const code = crypto.randomBytes(3).toString('hex').toUpperCase();
    const lg = {
      id: 'plg_' + ctx.uid(),
      name,
      description,
      code,
      isPublic,
      ownerKey: actor.actorKey,
      members: [actor.actorKey],
      createdAt: new Date().toISOString(),
    };
    db.predictionLeagues.unshift(lg);
    ctx.save("predictionLeagues");
    res.json({ ok: 1, league: lg, message: `Лига «${name}» создана! Код приглашения: ${code}` });
  });

  app.post('/api/predictions/league/join', (req: any, res) => {
    const db = ctx.getDb();
    const q = String(req.body?.codeOrId || '').trim();
    if (!q) return ctx.fail(res, 'Укажите код или ID лиги');
    const actor = resolveActor(req);
    ensureOwnerProfile(ctx, actor.actorKey);
    ensureWallet(db, actor.actorKey);

    db.predictionLeagues ||= [];
    const lg = db.predictionLeagues.find(
      (x: any) => x.id === q || String(x.code || '').toUpperCase() === q.toUpperCase()
    );
    if (!lg) return ctx.fail(res, 'Лига с таким кодом не найдена');
    lg.members ||= [];
    if (!lg.members.includes(actor.actorKey)) {
      lg.members.push(actor.actorKey);
      ctx.save("predictionLeagues");
    }
    res.json({ ok: 1, leagueId: lg.id, message: `Вы вступили в лигу «${lg.name}»!` });
  });

  app.post('/api/predictions/league/leave', (req: any, res) => {
    const db = ctx.getDb();
    const leagueId = String(req.body?.leagueId || '').trim();
    const actor = resolveActor(req);
    const lg = (db.predictionLeagues || []).find((x: any) => x.id === leagueId);
    if (!lg) return ctx.fail(res, 'Лига не найдена');
    lg.members = (lg.members || []).filter((m: string) => m !== actor.actorKey);
    ctx.save("predictionLeagues");
    res.json({ ok: 1, message: `Вы покинули лигу «${lg.name}»` });
  });

  app.post('/api/admin/predictions/award-season', ctx.admin, (req, res) => {
    const season = String(req.body?.season || ctx.S()).trim();
    const out = awardSeasonPredictionPrizes(ctx, season);
    if (out.alreadyAwarded) {
      return ctx.fail(res, `Призы за сезон ${season} уже были выданы.`);
    }
    if (!out.winners.length) {
      return ctx.fail(res, `Нет завершённых прогнозов за сезон ${season} для награждения.`);
    }
    res.json({ ok: 1, ...out, message: `Призы Топ-3 Лиги прогнозов за сезон ${season} успешно выданы!` });
  });

  // ─── National Team Proposals & Voting ─────────────────────────────────────────
  const resolveNtTeam = (req: any): 'main' | 'u21' => {
    const raw = String(req.body?.team || req.query?.team || '').trim().toLowerCase();
    return raw === 'u21' || raw === 'u-21' || raw === 'youth' ? 'u21' : 'main';
  };

  app.post('/api/national/propose-player', ctx.needClub, (req: any, res) => {
    const db = ctx.getDb();
    const teamType = resolveNtTeam(req);
    const nt = ctx.ensureNationalTeam(teamType);
    const pid = String(req.body?.pid || '').trim();
    const note = ctx.cleanTxt(req.body?.note, 180);
    const actor = resolveActor(req);
    const adBlockKey = teamType === 'u21' ? 'nt_u21_propose_player' : 'nt_propose_player';
    const failPostAd = (msg: string, category: AdErrorCategory = 'other') => {
      if (req.body?.adProof) {
        recordAdFailure(ctx, { stage: 'credit', category, blockKey: adBlockKey, actorKey: actor.actorKey, detail: msg });
      }
      return ctx.fail(res, msg);
    };
    const p = ctx.player(pid);
    if (!p) return failPostAd('Игрок не найден');
    if (req.me?.role !== 'admin' && p.teamId !== req.tid) {
      return failPostAd('Предложить в сборную можно только игрока своего клуба.');
    }
    const rawNat = String(p.nation || p.nationality || p.nat || p.country || 'Россия').trim().toLowerCase();
    const hasRus = rawNat === '' || rawNat.includes('россия') || rawNat === 'rus' || rawNat === 'russia';
    const hasOtherCap = Boolean(
      p.playedForOtherNationalTeam ||
      (p.otherNationalTeam && String(p.otherNationalTeam).trim().toLowerCase() !== 'россия')
    );
    if (!hasRus || hasOtherCap) {
      return failPostAd('В сборную России можно предложить только игрока с российским гражданством, не заигранного за другую сборную.');
    }
    if (teamType === 'u21') {
      const pAge = ctx.ageOfPlayer ? ctx.ageOfPlayer(p) : (p.age != null ? Number(p.age) : null);
      if (pAge === null || pAge > 21) {
        return failPostAd(`В молодёжную сборную России U21 можно предложить только игрока до 21 года включительно (сейчас ${pAge ?? '?'} л.).`);
      }
      const senior = ctx.ensureNationalTeam('main');
      const seniorFinalSet = new Set(Array.isArray(senior?.current?.final) ? senior.current.final : []);
      if (seniorFinalSet.has(pid)) {
        return failPostAd(`Игрок ${p.name} вызван в основную сборную России — в молодёжную U21 его брать нельзя.`);
      }
    }

    const { playerProposals } = getNationalProposals(nt.current);
    const existing = playerProposals.find((x) => x.pid === pid);
    if (existing) {
      return failPostAd('Этот игрок уже предложен на текущий сбор — вы можете поддержать его голосом.');
    }

    const isMgramNt = isVerifiedMgramProof(req.body?.adProof, adBlockKey, actor.actorKey, req.me?.role);
    if (!isMgramNt) {
      const ntCheck = checkNationalAdAllowed(db, actor.actorKey, adBlockKey);
      if (!ntCheck.ok) {
        recordAdFailure(ctx, { stage: 'credit', blockKey: adBlockKey, actorKey: actor.actorKey, detail: ntCheck.error });
        return ctx.fail(res, ntCheck.error);
      }
    }

    const v = verifyAndConsumeAdProof(req.body?.adProof, adBlockKey, actor.actorKey, false, req.me?.role);
    if (!v.ok) return ctx.fail(res, v.error);

    const prof = ensureOwnerProfile(ctx, actor.actorKey);
    playerProposals.push({
      pid,
      proposedBy: actor.actorKey,
      proposedByTeamId: req.tid,
      proposedByName: `${ctx.tn(req.tid)} (${prof.displayName})`,
      note,
      votes: 1,
      voters: [actor.actorKey],
      createdAt: new Date().toISOString(),
    });
    recordNationalAdUsage(ctx, actor.actorKey, adBlockKey, { isMgram: isMgramNt });
    ctx.save([teamType === "u21" ? "nationalTeamU21" : "nationalTeam", "adStats"]);
    res.json({
      ok: 1,
      adQuota: buildNationalAdSummary(db, actor.actorKey),
      message: teamType === 'u21'
        ? `${p.name} предложен в сборную России U21 (1 голос)!`
        : `${p.name} предложен в сборную России (1 голос)!`,
    });
  });

  app.post('/api/national/vote-player', (req: any, res) => {
    const db = ctx.getDb();
    const teamType = resolveNtTeam(req);
    const nt = ctx.ensureNationalTeam(teamType);
    const pid = String(req.body?.pid || '').trim();
    const actor = resolveActor(req);
    const adBlockKey = teamType === 'u21' ? 'nt_u21_vote_player' : 'nt_vote_player';
    const failPostAd = (msg: string) => {
      if (req.body?.adProof) {
        recordAdFailure(ctx, { stage: 'credit', category: 'other', blockKey: adBlockKey, actorKey: actor.actorKey, detail: msg });
      }
      return ctx.fail(res, msg);
    };
    const { playerProposals } = getNationalProposals(nt.current);
    const prop = playerProposals.find((x) => x.pid === pid);
    if (!prop) return failPostAd('Кандидат не найден среди предложенных');
    if (teamType === 'u21') {
      const senior = ctx.ensureNationalTeam('main');
      const seniorFinalSet = new Set(Array.isArray(senior?.current?.final) ? senior.current.final : []);
      if (seniorFinalSet.has(pid)) {
        return failPostAd('Этот игрок вызван в основную сборную России — в молодёжную U21 его брать нельзя.');
      }
    }
    prop.voters ||= [];
    if (prop.voters.includes(actor.actorKey)) {
      return failPostAd('Вы уже отдали свой голос за этого кандидата в текущем сборе.');
    }

    const isMgramNt = isVerifiedMgramProof(req.body?.adProof, adBlockKey, actor.actorKey, req.me?.role);
    if (!isMgramNt) {
      const ntCheck = checkNationalAdAllowed(db, actor.actorKey, adBlockKey);
      if (!ntCheck.ok) {
        recordAdFailure(ctx, { stage: 'credit', blockKey: adBlockKey, actorKey: actor.actorKey, detail: ntCheck.error });
        return ctx.fail(res, ntCheck.error);
      }
    }

    const v = verifyAndConsumeAdProof(req.body?.adProof, adBlockKey, actor.actorKey, false, req.me?.role);
    if (!v.ok) return ctx.fail(res, v.error);

    prop.voters.push(actor.actorKey);
    prop.votes = prop.voters.length;
    recordNationalAdUsage(ctx, actor.actorKey, adBlockKey, { isMgram: isMgramNt });
    ctx.save([teamType === "u21" ? "nationalTeamU21" : "nationalTeam", "adStats"]);
    res.json({
      ok: 1,
      votes: prop.votes,
      adQuota: buildNationalAdSummary(db, actor.actorKey),
      message: `Голос учтён! У кандидата теперь ${prop.votes} гол.`,
    });
  });

  app.post('/api/national/propose-opponent', (req: any, res) => {
    const db = ctx.getDb();
    const teamType = resolveNtTeam(req);
    const nt = ctx.ensureNationalTeam(teamType);
    const opponent = ctx.cleanTxt(req.body?.opponent, 60);
    const comment = ctx.cleanTxt(req.body?.comment, 160);
    const actor = resolveActor(req);
    const adBlockKey = teamType === 'u21' ? 'nt_u21_propose_opp' : 'nt_propose_opp';
    const failPostAd = (msg: string) => {
      if (req.body?.adProof) {
        recordAdFailure(ctx, { stage: 'credit', category: 'other', blockKey: adBlockKey, actorKey: actor.actorKey, detail: msg });
      }
      return ctx.fail(res, msg);
    };
    if (opponent.length < 2) return failPostAd('Укажите название сборной-соперника');

    const oppLow = opponent.toLowerCase();
    const isU21Opp = /\bu21\b|u-21|молод[её]ж/i.test(oppLow);
    const isRussiaBase = /^(?:сборная\s+)?(?:основная\s+сборная\s+)?(?:росси[ия]|рф)(?:\s+(?:основн\S*|взросл\S*))?$/i.test(oppLow);
    if (teamType === 'main' && isRussiaBase && !isU21Opp) {
      return failPostAd('Основная сборная не может сыграть сама с собой — выберите другую страну или «Россия U21».');
    }
    if (teamType === 'u21' && isU21Opp && /росси|рф/i.test(oppLow)) {
      return failPostAd('Сборная U21 не может сыграть сама с собой — выберите другую сборную или «Россия» (основную).');
    }

    const { opponentProposals } = getNationalProposals(nt.current);
    if (opponentProposals.some((x) => x.opponent.toLowerCase() === oppLow)) {
      return failPostAd(`Сборная «${opponent}» уже есть в списке — проголосуйте за готовый вариант!`);
    }

    const isMgramNt = isVerifiedMgramProof(req.body?.adProof, adBlockKey, actor.actorKey, req.me?.role);
    if (!isMgramNt) {
      const ntCheck = checkNationalAdAllowed(db, actor.actorKey, adBlockKey);
      if (!ntCheck.ok) {
        recordAdFailure(ctx, { stage: 'credit', blockKey: adBlockKey, actorKey: actor.actorKey, detail: ntCheck.error });
        return ctx.fail(res, ntCheck.error);
      }
    }

    const v = verifyAndConsumeAdProof(req.body?.adProof, adBlockKey, actor.actorKey, false, req.me?.role);
    if (!v.ok) return ctx.fail(res, v.error);

    const prof = ensureOwnerProfile(ctx, actor.actorKey);
    opponentProposals.push({
      id: 'ntop_' + ctx.uid(),
      opponent,
      comment,
      proposedBy: actor.actorKey,
      proposedByName: prof.teamId ? `${ctx.tn(prof.teamId)} · ${prof.displayName}` : prof.displayName,
      votes: 1,
      voters: [actor.actorKey],
      createdAt: new Date().toISOString(),
    });
    recordNationalAdUsage(ctx, actor.actorKey, adBlockKey, { isMgram: isMgramNt });
    ctx.save([teamType === "u21" ? "nationalTeamU21" : "nationalTeam", "adStats"]);
    res.json({
      ok: 1,
      adQuota: buildNationalAdSummary(db, actor.actorKey),
      message: `Соперник «${opponent}» предложен для голосования!`,
    });
  });

  app.post('/api/national/vote-opponent', (req: any, res) => {
    const db = ctx.getDb();
    const teamType = resolveNtTeam(req);
    const nt = ctx.ensureNationalTeam(teamType);
    const proposalId = String(req.body?.proposalId || '').trim();
    const actor = resolveActor(req);
    const adBlockKey = teamType === 'u21' ? 'nt_u21_vote_opp' : 'nt_vote_opp';
    const failPostAd = (msg: string) => {
      if (req.body?.adProof) {
        recordAdFailure(ctx, { stage: 'credit', category: 'other', blockKey: adBlockKey, actorKey: actor.actorKey, detail: msg });
      }
      return ctx.fail(res, msg);
    };
    const { opponentProposals } = getNationalProposals(nt.current);
    const prop = opponentProposals.find((x) => x.id === proposalId);
    if (!prop) return failPostAd('Вариант соперника не найден');
    prop.voters ||= [];
    if (prop.voters.includes(actor.actorKey)) {
      return failPostAd(`Вы уже голосовали за сборную «${prop.opponent}».`);
    }

    const isMgramNt = isVerifiedMgramProof(req.body?.adProof, adBlockKey, actor.actorKey, req.me?.role);
    if (!isMgramNt) {
      const ntCheck = checkNationalAdAllowed(db, actor.actorKey, adBlockKey);
      if (!ntCheck.ok) {
        recordAdFailure(ctx, { stage: 'credit', blockKey: adBlockKey, actorKey: actor.actorKey, detail: ntCheck.error });
        return ctx.fail(res, ntCheck.error);
      }
    }

    const v = verifyAndConsumeAdProof(req.body?.adProof, adBlockKey, actor.actorKey, false, req.me?.role);
    if (!v.ok) return ctx.fail(res, v.error);

    prop.voters.push(actor.actorKey);
    prop.votes = prop.voters.length;
    recordNationalAdUsage(ctx, actor.actorKey, adBlockKey, { isMgram: isMgramNt });
    ctx.save([teamType === "u21" ? "nationalTeamU21" : "nationalTeam", "adStats"]);
    res.json({
      ok: 1,
      votes: prop.votes,
      adQuota: buildNationalAdSummary(db, actor.actorKey),
      message: `Голос за матч со сборной «${prop.opponent}» учтён!`,
    });
  });

  app.post('/api/admin/national/proposal/player/delete', ctx.admin, (req: any, res) => {
    const teamType = resolveNtTeam(req);
    const nt = ctx.ensureNationalTeam(teamType);
    const pid = String(req.body?.pid || '').trim();
    if (!pid) return ctx.fail(res, 'Не указан игрок');
    const { playerProposals } = getNationalProposals(nt.current);
    const before = playerProposals.length;
    nt.current.playerProposals = playerProposals.filter((x) => x.pid !== pid);
    if (nt.current.playerProposals.length === before) {
      return ctx.fail(res, 'Предложенный игрок не найден');
    }
    ctx.save(teamType === "u21" ? "nationalTeamU21" : "nationalTeam");
    res.json({ ok: 1, message: 'Вариант игрока удалён из списка' });
  });

  app.post('/api/admin/national/proposal/player/clear', ctx.admin, (req: any, res) => {
    const teamType = resolveNtTeam(req);
    const nt = ctx.ensureNationalTeam(teamType);
    const { playerProposals } = getNationalProposals(nt.current);
    const removedCount = playerProposals.length;
    nt.current.playerProposals = [];
    if (removedCount > 0) ctx.save(teamType === "u21" ? "nationalTeamU21" : "nationalTeam");
    res.json({
      ok: 1,
      removedCount,
      message: removedCount > 0 ? `Список предложенных игроков очищен (${removedCount})` : 'Список предложенных игроков уже пуст',
    });
  });

  app.post('/api/admin/national/proposal/opponent/delete', ctx.admin, (req: any, res) => {
    const teamType = resolveNtTeam(req);
    const nt = ctx.ensureNationalTeam(teamType);
    const proposalId = String(req.body?.proposalId || req.body?.id || '').trim();
    if (!proposalId) return ctx.fail(res, 'Не указан вариант соперника');
    const { opponentProposals } = getNationalProposals(nt.current);
    const before = opponentProposals.length;
    nt.current.opponentProposals = opponentProposals.filter((x) => x.id !== proposalId);
    if (nt.current.opponentProposals.length === before) {
      return ctx.fail(res, 'Вариант соперника не найден');
    }
    ctx.save(teamType === "u21" ? "nationalTeamU21" : "nationalTeam");
    res.json({ ok: 1, message: 'Вариант соперника удалён' });
  });

  // ─── Admin Ads Publisher Cabinet & Telemetry ─────────────────────────────────
  app.get('/api/admin/ads/dashboard', ctx.admin, (req, res) => {
    pruneAdSessions();
    const db = ctx.getDb();
    const now = Date.now();
    const blocks = getAdsgramBlocks(db);
    const teams: any[] = Array.isArray(db.teams) ? db.teams : [];
    const budgetHistory: any[] = Array.isArray(db.budgetHistory) ? db.budgetHistory : [];

    // Aggregate historical sponsor & RFS payouts from budgetHistory
    const spEurByBlock: Record<string, { approved: number; eur: number; lastAt: number }> = {
      sponsor_long: { approved: 0, eur: 0, lastAt: 0 },
      sponsor_short: { approved: 0, eur: 0, lastAt: 0 },
      sponsor_banner: { approved: 0, eur: 0, lastAt: 0 },
      rfs_bonus: { approved: 0, eur: 0, lastAt: 0 },
    };
    const clubHistoryMap: Record<string, { eur: number; count: number; lastAt: number }> = {};

    for (const bh of budgetHistory) {
      if (!bh || (bh.type !== 'sponsor_ad' && bh.type !== 'rfs_bonus_ad')) continue;
      const amt = Number(bh.amount || 0);
      const ts = bh.date ? new Date(bh.date).getTime() || 0 : 0;
      const tid = String(bh.teamId || '');
      if (tid) {
        if (!clubHistoryMap[tid]) clubHistoryMap[tid] = { eur: 0, count: 0, lastAt: 0 };
        clubHistoryMap[tid].eur += amt;
        clubHistoryMap[tid].count += 1;
        if (ts > clubHistoryMap[tid].lastAt) clubHistoryMap[tid].lastAt = ts;
      }
      const isMgramHist = bh.isMgram === true || String(bh.typeLabel || '').includes('(MGRAM)') || String(bh.description || '').includes('(MGRAM)');
      if (!isMgramHist) {
        let bKey = 'sponsor_long';
        if (bh.type === 'rfs_bonus_ad') {
          bKey = 'rfs_bonus';
        } else {
          const lbl = String(bh.typeLabel || bh.description || '');
          if (lbl.includes('Т-Банк')) bKey = 'sponsor_short';
          else if (lbl.includes('Аэрофлот')) bKey = 'sponsor_banner';
          else bKey = 'sponsor_long';
        }
        spEurByBlock[bKey].approved += 1;
        spEurByBlock[bKey].eur += amt;
        if (ts > spEurByBlock[bKey].lastAt) spEurByBlock[bKey].lastAt = ts;
      }
    }

    // Current active cycle sums
    const sponsorCycles = db.sponsorCycles && typeof db.sponsorCycles === 'object' ? db.sponsorCycles : {};
    const cycleDeclinedByBlock: Record<string, number> = { sponsor_long: 0, sponsor_short: 0, sponsor_banner: 0 };
    for (const st of Object.values(sponsorCycles) as any[]) {
      if (!st || typeof st !== 'object') continue;
      cycleDeclinedByBlock.sponsor_long += Number(st.declined?.gazprom_neft || 0);
      cycleDeclinedByBlock.sponsor_short += Number(st.declined?.tbank || 0);
      cycleDeclinedByBlock.sponsor_banner += Number(st.declined?.aeroflot || 0);
    }

    // Friendly requests count
    const friendlyAdUsage = db.friendlyAdUsage && typeof db.friendlyAdUsage === 'object' ? db.friendlyAdUsage : {};
    const friendlyByTeam: Record<string, number> = {};
    let totalFriendlyBackfill = 0;
    for (const [tid, rec] of Object.entries(friendlyAdUsage) as any[]) {
      if (!rec || typeof rec !== 'object') continue;
      let tSum = 0;
      for (const v of Object.values(rec)) tSum += Number(v || 0);
      friendlyByTeam[tid] = tSum;
      totalFriendlyBackfill += tSum;
    }

    // Friendly accepted count (approximate from friendlyRequests accepted/done)
    const totalFriendlyAcceptedBackfill = Array.isArray(db.friendlyRequests)
      ? db.friendlyRequests.filter((r: any) => r.status === 'accepted' || r.status === 'done').length
      : 0;

    // Interview usage backfill
    const interviewUsage = db.interviewUsage && typeof db.interviewUsage === 'object' ? db.interviewUsage : {};
    let totalInterviewBackfill = 0;
    for (const matchRec of Object.values(interviewUsage) as any[]) {
      if (!matchRec || typeof matchRec !== 'object') continue;
      for (const actorRec of Object.values(matchRec) as any[]) {
        totalInterviewBackfill += Number(actorRec?.count || 0);
      }
    }

    // National proposals/votes backfill (Main and U21 separately)
    const countNtSet = (sets: any[]) => {
      let propPl = 0, votePl = 0, propOpp = 0, voteOpp = 0;
      for (const ntItem of sets) {
        const pp = Array.isArray(ntItem.playerProposals) ? ntItem.playerProposals : [];
        const op = Array.isArray(ntItem.opponentProposals) ? ntItem.opponentProposals : [];
        propPl += pp.length;
        for (const x of pp) votePl += Math.max(0, Number(x.votes || (Array.isArray(x.voters) ? x.voters.length : 1)) - 1);
        propOpp += op.length;
        for (const x of op) voteOpp += Math.max(0, Number(x.votes || (Array.isArray(x.voters) ? x.voters.length : 1)) - 1);
      }
      return { propPl, votePl, propOpp, voteOpp };
    };
    const ntMainCounts = countNtSet([
      ...(db.nationalTeam?.current ? [db.nationalTeam.current] : []),
      ...(Array.isArray(db.nationalTeam?.archive) ? db.nationalTeam.archive : []),
    ]);
    const ntU21Counts = countNtSet([
      ...(db.nationalTeamU21?.current ? [db.nationalTeamU21.current] : []),
      ...(Array.isArray(db.nationalTeamU21?.archive) ? db.nationalTeamU21.archive : []),
    ]);

    // Prediction wallets stats
    const walletsObj = db.predictionWallets && typeof db.predictionWallets === 'object' ? db.predictionWallets : {};
    let totalCoinsInCirculation = 0;
    let totalCoinsEarnedOverStarter = 0;
    let totalWalletCycleShort = 0, totalWalletCycleBanner = 0, totalWalletCycleLong = 0;
    const walletsTable = Object.entries(walletsObj).map(([actorKey, rawW]: [string, any]) => {
      const w = rawW || {};
      const coins = roundCoins(Number(w.coins || 0));
      const earnedTotal = roundCoins(Number(w.totalEarnedCoins || 0));
      const cycleValid = !(w.cycleStartedAt > 0 && now - w.cycleStartedAt >= CYCLE_MS);
      const cShort = cycleValid ? Number(w.adCounts?.coins_short || 0) : 0;
      const cBanner = cycleValid ? Number(w.adCounts?.coins_banner || 0) : 0;
      const cLong = cycleValid ? Number(w.adCounts?.coins_long || 0) : 0;
      totalCoinsInCirculation += coins;
      totalCoinsEarnedOverStarter += Math.max(0, earnedTotal - STARTER_COINS);
      totalWalletCycleShort += cShort;
      totalWalletCycleBanner += cBanner;
      totalWalletCycleLong += cLong;

      const prof = db.ownerProfiles?.[actorKey] || {};
      const tgKey = actorKey.startsWith('user:tg_') ? actorKey.slice(5) : prof.telegramId ? `tg_${prof.telegramId}` : '';
      const tgRec = tgKey ? db.telegramUsers?.[tgKey] : null;
      const teamId = actorKey.startsWith('club:') ? actorKey.slice(5) : (prof.teamId || null);
      const t = teamId ? ctx.team(teamId) : null;
      const lastAdTimes = Object.values(w.lastAdAt || {}).map((x: any) => Number(x || 0)).filter(Boolean);
      const lastAdAt = lastAdTimes.length ? Math.max(...lastAdTimes) : 0;

      return {
        actorKey,
        displayName: prof.displayName || tgRec?.displayName || (t ? t.name : actorKey),
        profileKind: prof.profileKind || (actorKey.startsWith('club:') ? 'owner' : actorKey.startsWith('admin:') ? 'admin' : 'spectator'),
        tgId: prof.telegramId || tgRec?.tgId || '',
        telegramUsername: prof.telegramUsername || tgRec?.username || '',
        photoUrl: prof.photoUrl || tgRec?.photoUrl || '',
        teamName: t?.name || '',
        teamLogo: t ? ctx.teamLogo(t.id) : '',
        coins,
        totalEarnedCoins: earnedTotal,
        earnedAdEst: Math.max(0, earnedTotal - STARTER_COINS),
        cycleShort: cShort,
        cycleBanner: cBanner,
        cycleLong: cLong,
        cycleTotal: cShort + cBanner + cLong,
        resetAt: cycleValid && w.cycleStartedAt ? w.cycleStartedAt + CYCLE_MS : null,
        lastAdAt,
      };
    }).sort((a, b) => b.totalEarnedCoins - a.totalEarnedCoins || b.coins - a.coins);

    // Reward label helper
    const rewardLabelOf = (key: string) => {
      switch (key) {
        case 'sponsor_long': return '+€1 000 (95% · 10/цикл)';
        case 'sponsor_short': return '+€500 (95% · 10/цикл)';
        case 'sponsor_banner': return '+€250 (95% · 10/цикл)';
        case 'sponsor_mgram': return '+€1 000 (MGRAM · безлимит)';
        case 'rfs_bonus': return '+€1 000';
        case 'friendly_request': return 'Заявка (9/пауза)';
        case 'friendly_accept': return 'Приём заявки';
        case 'nt_friendly_a': return '+1 просмотр (счёт клуба)';
        case 'nt_friendly_b': return '+1 просмотр (счёт клуба)';
        case 'coins_short': return '+1 монета';
        case 'coins_banner': return '+2 монеты';
        case 'coins_long': return '+3 монеты';
        case 'coins_mgram': return '+4 монеты (MGRAM · безлимит)';
        case 'nt_propose_player': return 'Игрок в сборную';
        case 'nt_vote_player': return '+1 голос игроку';
        case 'nt_propose_opp': return 'Соперник сборной';
        case 'nt_vote_opp': return '+1 голос сопернику';
        case 'nt_u21_propose_player': return 'Игрок в сборную U21';
        case 'nt_u21_vote_player': return '+1 голос игроку U21';
        case 'nt_u21_propose_opp': return 'Соперник сборной U21';
        case 'nt_u21_vote_opp': return '+1 голос сопернику U21';
        case 'interview_ask': return 'Вопрос игроку (5/матч)';
        case 'transfer_request': return 'Заявка на трансфер';
        case 'player_talk': return `Разговор с игроком (1/ТО · #${PLAYER_TALK_REQUIRED_BLOCK_ID})`;
        case 'logistics_note': return 'Особое поручение на выезд (клик)';
        case 'community_long': return 'Задача общества (длинная + клик, 5/24ч)';
        case 'community_short': return 'Задача общества (короткая + клик, 5/24ч)';
        default: return '—';
      }
    };

    const getSdkType = (blockId: string): 'reward' | 'interstitial' | 'task' => {
      const low = String(blockId || '').toLowerCase();
      if (low.startsWith('task-')) return 'task';
      if (low.startsWith('int-')) return 'interstitial';
      return 'reward';
    };

    const persistedStats = db.adStats && typeof db.adStats === 'object' ? db.adStats : {};
    const taskBlockIdSet = new Set<string>();

    let kpiCompleted = 0;
    let kpiStartedSession = 0;
    let kpiCompletedSession = 0;
    let kpiErrorsSession = 0;
    let kpiCancelsSession = 0;
    let kpiS2sReceived = 0;
    let kpiS2sMatched = 0;
    let kpiTotalCoinsFromDb = 0;

    const formatAgg: Record<'reward' | 'interstitial' | 'task', {
      blocks: number;
      configured: number;
      completed: number;
      startedSession: number;
      completedSession: number;
      errorsSession: number;
    }> = {
      reward: { blocks: 0, configured: 0, completed: 0, startedSession: 0, completedSession: 0, errorsSession: 0 },
      interstitial: { blocks: 0, configured: 0, completed: 0, startedSession: 0, completedSession: 0, errorsSession: 0 },
      task: { blocks: 0, configured: 0, completed: 0, startedSession: 0, completedSession: 0, errorsSession: 0 },
    };

    const blocksTable = ADSGRAM_BLOCKS.map((def) => {
      const blockId = String(blocks[def.key] || '').trim();
      const configured = isConfiguredAdsgramBlockId(def, blockId);
      const sdkType = getSdkType(blockId);
      if (sdkType === 'task' && configured) taskBlockIdSet.add(blockId.toLowerCase());

      const mem = getMemBlockCounter(def.key);
      const st = persistedStats[def.key] || {};

      let histCompleted = Number(st.completed || 0);
      let histEur = Number(st.eur || 0);
      let histCoins = Number(st.coins || 0);
      let approvedCount = Number(st.approved || 0);
      let declinedCount = Number(st.declined || 0);

      if (def.key === 'sponsor_long' || def.key === 'sponsor_short' || def.key === 'sponsor_banner' || def.key === 'rfs_bonus') {
        const spHist = spEurByBlock[def.key];
        approvedCount = Math.max(approvedCount, spHist.approved);
        histEur = Math.max(histEur, spHist.eur);
        declinedCount = Math.max(declinedCount, cycleDeclinedByBlock[def.key] || 0);
        histCompleted = Math.max(histCompleted, approvedCount + declinedCount);
      } else if (def.key === 'friendly_request') {
        histCompleted = Math.max(histCompleted, totalFriendlyBackfill);
      } else if (def.key === 'friendly_accept') {
        histCompleted = Math.max(histCompleted, totalFriendlyAcceptedBackfill);
      } else if (def.key === 'interview_ask') {
        histCompleted = Math.max(histCompleted, totalInterviewBackfill);
      } else if (def.key === 'nt_propose_player') {
        histCompleted = Math.max(histCompleted, ntMainCounts.propPl);
      } else if (def.key === 'nt_vote_player') {
        histCompleted = Math.max(histCompleted, ntMainCounts.votePl);
      } else if (def.key === 'nt_propose_opp') {
        histCompleted = Math.max(histCompleted, ntMainCounts.propOpp);
      } else if (def.key === 'nt_vote_opp') {
        histCompleted = Math.max(histCompleted, ntMainCounts.voteOpp);
      } else if (def.key === 'nt_u21_propose_player') {
        histCompleted = Math.max(histCompleted, ntU21Counts.propPl);
      } else if (def.key === 'nt_u21_vote_player') {
        histCompleted = Math.max(histCompleted, ntU21Counts.votePl);
      } else if (def.key === 'nt_u21_propose_opp') {
        histCompleted = Math.max(histCompleted, ntU21Counts.propOpp);
      } else if (def.key === 'nt_u21_vote_opp') {
        histCompleted = Math.max(histCompleted, ntU21Counts.voteOpp);
      } else if (def.key === 'coins_short') {
        histCompleted = Math.max(histCompleted, totalWalletCycleShort);
        histCoins = Math.max(histCoins, totalWalletCycleShort * 1);
      } else if (def.key === 'coins_banner') {
        histCompleted = Math.max(histCompleted, totalWalletCycleBanner);
        histCoins = Math.max(histCoins, totalWalletCycleBanner * 2);
      } else if (def.key === 'coins_long') {
        histCompleted = Math.max(histCompleted, totalWalletCycleLong);
        histCoins = Math.max(histCoins, totalWalletCycleLong * 3);
      }

      histCompleted = Math.max(histCompleted, mem.completed);

      kpiCompleted += histCompleted;
      kpiStartedSession += mem.started;
      kpiCompletedSession += mem.completed;
      kpiErrorsSession += mem.errors;
      kpiCancelsSession += mem.cancels;
      kpiS2sReceived += mem.s2sReceived;
      kpiS2sMatched += mem.s2sMatched;
      kpiTotalCoinsFromDb += histCoins;

      const fa = formatAgg[sdkType];
      fa.blocks += 1;
      if (configured) fa.configured += 1;
      fa.completed += histCompleted;
      fa.startedSession += mem.started;
      fa.completedSession += mem.completed;
      fa.errorsSession += mem.errors;

      const lastAt = Math.max(
        Number(st.lastAt || 0),
        spEurByBlock[def.key]?.lastAt || 0
      );

      return {
        key: def.key,
        label: def.label,
        category: def.category,
        format: def.format,
        sdkType,
        durationSec: def.durationSec,
        requiresClick: def.requiresClick,
        maxPerCycle: def.maxPerCycle,
        rewardLabel: rewardLabelOf(def.key),
        blockId,
        defaultBlockId: def.defaultBlockId,
        configured,
        completed: histCompleted,
        approvedCount,
        declinedCount,
        eur: histEur,
        coins: histCoins,
        sessionStarted: mem.started,
        sessionCompleted: mem.completed,
        sessionErrors: mem.errors,
        sessionCancels: mem.cancels,
        s2sReceived: mem.s2sReceived,
        conversionPct: mem.started > 0 ? Math.round((mem.completed / mem.started) * 100) : null,
        lastAt,
      };
    });

    const unkMem = memAdCounters['__unknown__'];
    if (unkMem) {
      kpiErrorsSession += unkMem.errors;
      kpiCancelsSession += unkMem.cancels;
      kpiS2sReceived += unkMem.s2sReceived;
      kpiS2sMatched += unkMem.s2sMatched;
    }

    // Clubs table
    let totalEurCycle = 0;
    let activeClubsInCycleCount = 0;
    const clubsTable = teams
      .filter((t) => t && !t.archived)
      .map((t) => {
        const rawSt = sponsorCycles[t.id] || {};
        const cycleValid = rawSt.cycleStartedAt > 0 && now - rawSt.cycleStartedAt < CYCLE_MS;
        const resetAt = cycleValid ? rawSt.cycleStartedAt + CYCLE_MS : null;
        const remainingMs = resetAt ? Math.max(0, resetAt - now) : 0;

        const gViews = cycleValid ? Number(rawSt.views?.gazprom_neft || 0) : 0;
        const tViews = cycleValid ? Number(rawSt.views?.tbank || 0) : 0;
        const aViews = cycleValid ? Number(rawSt.views?.aeroflot || 0) : 0;
        const totalViewsCycle = gViews + tViews + aViews;
        const earnedEurCycle = cycleValid ? Number(rawSt.earnedEur || 0) : 0;
        const rfsEarnedEurCycle = cycleValid ? Number(rawSt.rfsEarnedEur || 0) : 0;
        const rfsExtraViews = cycleValid ? Number(rawSt.rfsExtraViews || 0) : 0;
        const rfsClaimed = cycleValid && !!rawSt.rfsClaimed;
        const rfsUnlocked = cycleValid && totalViewsCycle >= RFS_REQUIRED_VIEWS;

        if (cycleValid && totalViewsCycle > 0) activeClubsInCycleCount += 1;
        totalEurCycle += earnedEurCycle + rfsEarnedEurCycle;

        const cdList = cycleValid
          ? [
              getCooldownLeftMs(rawSt.lastAdAt?.gazprom_neft),
              getCooldownLeftMs(rawSt.lastAdAt?.tbank),
              getCooldownLeftMs(rawSt.lastAdAt?.aeroflot),
              getCooldownLeftMs(rawSt.lastAdAt?.rfs),
            ]
          : [];
        const activeCooldownMs = cdList.length ? Math.max(0, ...cdList) : 0;
        const lastTimes = Object.values(rawSt.lastAdAt || {}).map((x: any) => Number(x || 0)).filter(Boolean);
        const hist = clubHistoryMap[t.id] || { eur: 0, count: 0, lastAt: 0 };
        const lastAdAt = Math.max(hist.lastAt, lastTimes.length ? Math.max(...lastTimes) : 0);

        return {
          teamId: t.id,
          name: t.name,
          comp: t.comp,
          compName: ctx.compName(t.comp || 'rpl'),
          logo: ctx.teamLogo(t.id),
          budget: Number(t.budget || 0),
          cycleActive: cycleValid,
          resetAt,
          remainingMs,
          sponsorViews: totalViewsCycle,
          sponsorApproved: cycleValid ? (Number(rawSt.approved?.gazprom_neft || 0) + Number(rawSt.approved?.tbank || 0) + Number(rawSt.approved?.aeroflot || 0)) : 0,
          sponsorDeclined: cycleValid ? (Number(rawSt.declined?.gazprom_neft || 0) + Number(rawSt.declined?.tbank || 0) + Number(rawSt.declined?.aeroflot || 0)) : 0,
          gazpromViews: gViews,
          gazpromApproved: cycleValid ? Number(rawSt.approved?.gazprom_neft || 0) : 0,
          gazpromDeclined: cycleValid ? Number(rawSt.declined?.gazprom_neft || 0) : 0,
          tbankViews: tViews,
          tbankApproved: cycleValid ? Number(rawSt.approved?.tbank || 0) : 0,
          tbankDeclined: cycleValid ? Number(rawSt.declined?.tbank || 0) : 0,
          aeroflotViews: aViews,
          aeroflotApproved: cycleValid ? Number(rawSt.approved?.aeroflot || 0) : 0,
          aeroflotDeclined: cycleValid ? Number(rawSt.declined?.aeroflot || 0) : 0,
          totalViewsCycle,
          rfsUnlocked,
          rfsClaimed,
          rfsExtraViews,
          earnedEurCycle,
          rfsEarnedEurCycle,
          activeCooldownMs,
          friendlyAdsTotal: friendlyByTeam[t.id] || 0,
          allTimeAdEur: Math.max(hist.eur, earnedEurCycle + rfsEarnedEurCycle),
          allTimeAdTxCount: hist.count,
          lastAdAt,
        };
      })
      .sort((a, b) =>
        b.allTimeAdEur - a.allTimeAdEur ||
        (b.earnedEurCycle + b.rfsEarnedEurCycle) - (a.earnedEurCycle + a.rfsEarnedEurCycle) ||
        b.totalViewsCycle - a.totalViewsCycle ||
        b.friendlyAdsTotal - a.friendlyAdsTotal ||
        a.name.localeCompare(b.name, 'ru')
      );

    const sponsorsBreakdown = [
      ...SPONSORS.map((sp) => {
        const bt = blocksTable.find((x) => x.key === sp.blockKey);
        return {
          id: sp.id,
          name: sp.name,
          blockKey: sp.blockKey,
          blockId: bt?.blockId || blocks[sp.blockKey],
          rewardEur: sp.rewardEur,
          accentColor: sp.accentColor,
          approved: bt?.approvedCount || 0,
          declined: bt?.declinedCount || 0,
          eur: bt?.eur || 0,
          lastAt: bt?.lastAt || 0,
        };
      }),
      (() => {
        const bt = blocksTable.find((x) => x.key === 'rfs_bonus');
        return {
          id: 'rfs',
          name: 'Бонус от РФС',
          blockKey: 'rfs_bonus',
          blockId: bt?.blockId || blocks.rfs_bonus,
          rewardEur: 1000,
          accentColor: '#15803d',
          approved: bt?.approvedCount || 0,
          declined: 0,
          eur: bt?.eur || 0,
          lastAt: bt?.lastAt || 0,
        };
      })(),
      (() => {
        const mgSp = persistedStats.sponsor_mgram || {};
        return {
          id: 'mgram',
          name: 'MGRAM (безлимит)',
          blockKey: 'sponsor_mgram',
          blockId: 'mgram',
          rewardEur: 1000,
          accentColor: '#6d28d9',
          approved: Number(mgSp.mgramApproved || 0),
          declined: Number(mgSp.mgramDeclined || 0),
          eur: Number(mgSp.mgramEur || 0),
          lastAt: Number(mgSp.lastAt || 0),
        };
      })(),
    ];

    const totalEurAllTime = sponsorsBreakdown.reduce((sum, x) => sum + Number(x.eur || 0), 0);
    const totalSponsorApprovals = sponsorsBreakdown.reduce((sum, x) => sum + Number(x.approved || 0), 0);
    const totalSponsorDeclines = sponsorsBreakdown.reduce((sum, x) => sum + Number(x.declined || 0), 0);

    const activeSessions = Array.from(adSessions.values())
      .filter((s) => !s.consumed && now - s.startedAt <= AD_SESSION_TTL_MS)
      .sort((a, b) => b.startedAt - a.startedAt)
      .map((s) => ({
        tokenTail: s.token.slice(-6),
        blockKey: s.blockKey,
        blockId: s.blockId,
        actorKey: s.actorKey,
        actorLabel: resolveActorLabelForLog(ctx, s.actorKey, s.tgId),
        tgId: s.tgId,
        startedAt: s.startedAt,
        elapsedSec: Math.round((now - s.startedAt) / 1000),
        verified: s.verified,
        s2sConfirmed: !!s.s2sConfirmed,
      }));

    const topErrorReasons = Object.entries(errorReasonCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 12)
      .map(([reason, count]) => ({ reason, count }));

    const baseUrl = String(ctx.getSiteUrl?.() || db.settings?.siteUrl || '').trim().replace(/\/+$/, '');
    const sdkRewardUrl = baseUrl ? `${baseUrl}/api/ads/sdk-reward?userid=[userId]` : '/api/ads/sdk-reward?userid=[userId]';
    const flyeroCfg = getFlyeroSettings(ctx, db);
    const mgramCfg = getMgramSettings(ctx, db);
    const linkniCfg = getLinkniConfig(ctx, db);
    const flyeroWebhookUrl = baseUrl ? `${baseUrl}/api/ads/flyero/webhook` : '/api/ads/flyero/webhook';
    const mgramWebhookUrl = baseUrl ? `${baseUrl}/api/ads/mgram/webhook` : '/api/ads/mgram/webhook';
    const linkniWebhookUrl = baseUrl ? `${baseUrl}/webhook` : '/webhook';
    const flyeroStat = db.adStats?.flyero_startup || {};
    const mgramStat = db.adStats?.mgram_global || {};
    const linkniSpStat = db.adStats?.sponsor_linkni || {};
    const linkniPrStat = db.adStats?.coins_linkni || {};

    res.json({
      generatedAt: now,
      config: {
        blocks,
        defs: ADSGRAM_BLOCKS,
        requireAdsgramS2S: !!db.settings?.requireAdsgramS2S,
        sdkRewardUrl,
        uniqueTaskIds: Array.from(taskBlockIdSet),
        flyero: {
          configured: flyeroCfg.configured,
          keyMasked: flyeroCfg.keyMasked,
          enabled: flyeroCfg.enabled,
          intervalHours: flyeroCfg.intervalHours,
          tasksLimit: flyeroCfg.tasksLimit,
          requireOutsideTg: flyeroCfg.requireOutsideTg,
          webhookUrl: flyeroWebhookUrl,
          shown: Number(flyeroStat.shown || 0),
          completed: Number(flyeroStat.completed || 0),
          errors: Number(flyeroStat.errors || 0),
          passedUsersCount: db.flyeroPasses ? Object.keys(db.flyeroPasses).length : 0,
        },
        mgram: {
          configured: mgramCfg.configured,
          keyMasked: mgramCfg.keyMasked,
          enabled: mgramCfg.enabled,
          cooldownMs: MGRAM_COOLDOWN_MS,
          webhookUrl: mgramWebhookUrl,
          shown: Number(mgramStat.shown || 0),
          completed: Number(mgramStat.completed || 0),
          eur: Number(mgramStat.eur || 0),
          coins: Number(mgramStat.coins || 0),
        },
        linkni: {
          enabled: linkniCfg.enabled,
          sellCode: linkniCfg.sellCode,
          webhookUrl: linkniWebhookUrl,
          apiWebhookUrl: baseUrl ? `${baseUrl}/api/linkni/webhook` : '/api/linkni/webhook',
          sponsorCompleted: Number(linkniSpStat.completed || 0),
          sponsorEur: Number(linkniSpStat.eur || 0),
          predictionsCompleted: Number(linkniPrStat.completed || 0),
          predictionsCoins: Number(linkniPrStat.coins || 0),
          recentWebhooks: Array.isArray(db.linkniWebhooks) ? db.linkniWebhooks.slice(0, 25) : [],
        },
      },
      kpis: {
        totalCompleted: kpiCompleted,
        totalStartedSession: kpiStartedSession,
        totalCompletedSession: kpiCompletedSession,
        totalErrorsSession: kpiErrorsSession,
        totalCancelsSession: kpiCancelsSession,
        completionRatePct: kpiStartedSession > 0 ? Math.round((kpiCompletedSession / kpiStartedSession) * 100) : null,
        totalEurAllTime,
        totalEurCycle,
        totalSponsorApprovals,
        totalSponsorDeclines,
        totalCoinsIssuedByAds: Math.max(kpiTotalCoinsFromDb, Math.round(totalCoinsEarnedOverStarter)),
        totalCoinsInCirculation: roundCoins(totalCoinsInCirculation),
        totalWallets: walletsTable.length,
        s2sReceivedSession: kpiS2sReceived,
        s2sMatchedSession: kpiS2sMatched,
        activeSessionsCount: activeSessions.length,
        activeClubsInCycleCount,
      },
      formatStats: formatAgg,
      blocksTable,
      sponsorsBreakdown,
      clubsTable,
      walletsTable: walletsTable.slice(0, 120),
      activeSessions,
      recentS2S: [...recentSdkS2SRewards].slice(-60).reverse(),
      recentEvents: recentAdEvents.slice(0, 150),
      topErrorReasons,
      adErrorsCount: getAdErrorLogs(db).length,
    });
  });

  app.get('/api/admin/ads/errors', ctx.admin, (req, res) => {
    const db = ctx.getDb();
    const blocks = getAdsgramBlocks(db);
    const allErrors = getAdErrorLogs(db);
    const limit = Math.max(10, Math.min(350, Number(req.query?.limit || 300)));
    const categoryCounts: Record<string, number> = {};
    const stageCounts: Record<string, number> = {};
    const mistakeFreq: Record<string, { count: number; label: string; category: string }> = {};

    for (const item of allErrors) {
      categoryCounts[item.category] = (categoryCounts[item.category] || 0) + 1;
      stageCounts[item.stage] = (stageCounts[item.stage] || 0) + 1;
      const key = item.categoryLabel + ' — ' + item.userMistake;
      if (!mistakeFreq[key]) {
        mistakeFreq[key] = { count: 0, label: item.userMistake, category: item.categoryLabel };
      }
      mistakeFreq[key].count += 1;
    }

    const topMistakes = Object.values(mistakeFreq)
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);

    res.json({
      ok: 1,
      generatedAt: Date.now(),
      totalErrors: allErrors.length,
      categoryCounts,
      stageCounts,
      categoryLabels: AD_ERROR_CATEGORY_LABELS,
      topMistakes,
      blocks: ADSGRAM_BLOCKS.map((b) => ({
        key: b.key,
        label: b.label,
        blockId: blocks[b.key] || b.defaultBlockId,
      })),
      errors: allErrors.slice(0, limit),
    });
  });

  app.post('/api/admin/ads/errors/clear', ctx.admin, (_req, res) => {
    const db = ctx.getDb();
    if (db) db.adErrorLogs = [];
    fallbackAdErrorLogs.length = 0;
    ctx.save("adErrorLogs");
    res.json({ ok: 1, message: 'Журнал ошибок рекламы очищен' });
  });

  app.post('/api/admin/ads/settings', ctx.admin, (req: any, res) => {
    const db = ctx.getDb();
    db.settings ||= {};
    const b = req.body || {};
    if (b.resetAdsgramBlocks) {
      ensureAdsgramBlocksSyncedToCode(db, true);
    } else if (b.adsgramBlocks && typeof b.adsgramBlocks === 'object') {
      db.settings.adsgramBlocks ||= {};
      for (const def of ADSGRAM_BLOCKS) {
        if (def.key === 'player_talk') {
          db.settings.adsgramBlocks[def.key] = PLAYER_TALK_REQUIRED_BLOCK_ID;
          continue;
        }
        if (typeof b.adsgramBlocks[def.key] === 'string') {
          const val = b.adsgramBlocks[def.key].trim().slice(0, 100);
          if (val) db.settings.adsgramBlocks[def.key] = val;
        }
      }
      db.settings.adsgramBlocksSyncedV2 = true;
    }
    if (b.requireAdsgramS2S !== undefined) {
      db.settings.requireAdsgramS2S = !!b.requireAdsgramS2S;
    }
    if (typeof b.linkniSellCode === 'string') {
      const cleanSell = extractLinkniSellCode(b.linkniSellCode);
      if (cleanSell) db.settings.linkniSellCode = cleanSell;
    }
    if (b.linkniEnabled !== undefined) {
      db.settings.linkniEnabled = !!b.linkniEnabled;
    }
    if (b.flyeroEnabled !== undefined) {
      db.settings.flyeroEnabled = !!b.flyeroEnabled;
    }
    if (b.flyeroIntervalHours !== undefined) {
      const h = Number(b.flyeroIntervalHours);
      if (Number.isFinite(h)) db.settings.flyeroIntervalHours = Math.max(0, Math.min(168, Math.round(h * 100) / 100));
    }
    if (b.flyeroTasksLimit !== undefined) {
      db.settings.flyeroTasksLimit = 1;
    }
    if (b.requireFlyeroOutsideTg !== undefined) {
      db.settings.requireFlyeroOutsideTg = !!b.requireFlyeroOutsideTg;
    }
    if (b.resetFlyeroPasses) {
      db.flyeroPasses = {};
    }
    if (b.clearFlyeroApiKey && ctx.saveFlyeroApiKey) {
      ctx.saveFlyeroApiKey('');
    } else if (typeof b.flyeroApiKey === 'string' && b.flyeroApiKey.trim() && !b.flyeroApiKey.includes('\u2022') && ctx.saveFlyeroApiKey) {
      ctx.saveFlyeroApiKey(b.flyeroApiKey.trim());
    }
    if (b.mgramEnabled !== undefined) {
      db.settings.mgramEnabled = !!b.mgramEnabled;
    }
    if (b.clearMgramApiKey && ctx.saveMgramApiKey) {
      ctx.saveMgramApiKey('');
    } else if (typeof b.mgramApiKey === 'string' && b.mgramApiKey.trim() && !b.mgramApiKey.includes('\u2022') && ctx.saveMgramApiKey) {
      ctx.saveMgramApiKey(b.mgramApiKey.trim());
    }
    ctx.save(b.resetFlyeroPasses ? ["settings", "flyeroPasses"] : "settings");
    res.json({
      ok: 1,
      adsgramBlocks: getAdsgramBlocks(db),
      requireAdsgramS2S: !!db.settings.requireAdsgramS2S,
      flyero: getFlyeroSettings(ctx, db),
      mgram: getMgramSettings(ctx, db),
      linkni: getLinkniConfig(ctx, db),
      message: 'Настройки рекламы (Adsgram, Flyer, MGRAM и Linkni) сохранены',
    });
  });

  app.post('/api/admin/ads/clear-logs', ctx.admin, (_req, res) => {
    recentAdEvents.length = 0;
    recentSdkS2SRewards.length = 0;
    for (const k of Object.keys(memAdCounters)) delete memAdCounters[k];
    for (const k of Object.keys(errorReasonCounts)) delete errorReasonCounts[k];
    res.json({ ok: 1, message: 'Журнал рекламных событий и диагностика сессии очищены' });
  });
}
