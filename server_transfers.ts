// @ts-nocheck
// Transfers, foreign offers, free agents, watchlists & Transfermarkt parser
// Extracted from server.ts (31 top-level declarations, 32 routes).
import type { Express } from "express";
import { checkBankSpendingLimit } from "./server_club_bank.ts";

export function registerTransfersModule(app: Express, __srvCtx: any) {
  Object.defineProperties(__srvCtx, {
    checkForeignInterestAfterMatch: { enumerable: true, configurable: true, get: () => checkForeignInterestAfterMatch },
    computeLoanUntil: { enumerable: true, configurable: true, get: () => computeLoanUntil },
    createForeignOfferWithAI: { enumerable: true, configurable: true, get: () => createForeignOfferWithAI },
    enrichClubCoachWatchlist: { enumerable: true, configurable: true, get: () => enrichClubCoachWatchlist },
    enrichClubWatchlist: { enumerable: true, configurable: true, get: () => enrichClubWatchlist },
    enrichForeignOfferForClient: { enumerable: true, configurable: true, get: () => enrichForeignOfferForClient },
    ensureTransferComment: { enumerable: true, configurable: true, get: () => ensureTransferComment },
    getEligibleForeignClubPool: { enumerable: true, configurable: true, get: () => getEligibleForeignClubPool },
    getForeignClubQuota: { enumerable: true, configurable: true, get: () => getForeignClubQuota },
    getForeignClubTier: { enumerable: true, configurable: true, get: () => getForeignClubTier },
    getTransferWindowState: { enumerable: true, configurable: true, get: () => getTransferWindowState },
    isTransferWindowOpen: { enumerable: true, configurable: true, get: () => isTransferWindowOpen },
    normalizeLoanUntil: { enumerable: true, configurable: true, get: () => normalizeLoanUntil },
    parseFeeAmount: { enumerable: true, configurable: true, get: () => parseFeeAmount },
    parseTransfermarktPastedText: { enumerable: true, configurable: true, get: () => parseTransfermarktPastedText },
    pickMatchingForeignClub: { enumerable: true, configurable: true, get: () => pickMatchingForeignClub },
    processScheduledTransfersOnWindowOpen: { enumerable: true, configurable: true, get: () => processScheduledTransfersOnWindowOpen },
    resolveCompsForTransfer: { enumerable: true, configurable: true, get: () => resolveCompsForTransfer },
    resolveSafeFeeAmount: { enumerable: true, configurable: true, get: () => resolveSafeFeeAmount },
    respondToForeignOffer: { enumerable: true, configurable: true, get: () => respondToForeignOffer }
  });

function getForeignClubTier(c: any): "top" | "mid" | "lower" | "modest" {
  if (c?.tier) return c.tier;
  const rep = Number(c?.reputation || 75);
  if (rep >= 81) return "top";
  if (rep >= 77) return "mid";
  if (rep >= 73) return "lower";
  return "modest";
}
function getForeignClubQuota(db2: any, clubObjOrId: any, targetSeason?: string) {
  const fClub = typeof clubObjOrId === "string"
    ? __srvCtx.FOREIGN_CLUBS.find((c) => c.id.toLowerCase() === clubObjOrId.toLowerCase() || c.name.toLowerCase() === clubObjOrId.toLowerCase())
    : clubObjOrId;
  const cId = String(fClub?.id || clubObjOrId || "").trim().toLowerCase();
  const cName = String(fClub?.name || clubObjOrId || "").trim().toLowerCase();
  const season = targetSeason || db2?.settings?.season || (typeof __srvCtx.S === "function" ? __srvCtx.S() : "2026/27");
  const offers = Array.isArray(db2?.foreignOffers) ? db2.foreignOffers : [];
  let pending = 0;
  let seasonOffers = 0;
  let seasonAccepted = 0;
  for (const o of offers) {
    if (!o) continue;
    const oId = String(o.buyerClubId || "").trim().toLowerCase();
    const oName = String(o.buyerClub || "").trim().toLowerCase();
    const matchClub = (cId && oId === cId) || (cName && oName === cName);
    if (!matchClub) continue;
    if (o.status === "pending") pending++;
    if (!o.season || o.season === season) {
      seasonOffers++;
      if (o.status === "accepted") seasonAccepted++;
    }
  }
  const eligible = pending < __srvCtx.MAX_FOREIGN_PENDING_PER_BUYER && seasonOffers < __srvCtx.MAX_FOREIGN_OFFERS_PER_BUYER_SEASON;
  return { pending, seasonOffers, seasonAccepted, eligible };
}
function isForeignClubAllowedForFnl(c: any, maxRep = __srvCtx.FNL_MAX_BUYER_REPUTATION): boolean {
  if (!c) return false;
  return getForeignClubTier(c) === "modest" && Number(c.reputation || 75) <= maxRep;
}
function getEligibleForeignClubPool(player2: any, clubCtx?: any, db2?: any, seasonStats?: any) {
  const mvMln = __srvCtx.getForeignPlayerMvMln(player2);
  const age = Number(player2?.age || 25);
  const avgR = Number(seasonStats?.avgRating || 0);
  const games = Number(seasonStats?.games || 0);
  const ga = Number(seasonStats?.goals || 0) + Number(seasonStats?.assists || 0);
  const isBenchTarget = Boolean(seasonStats?.isBenchTarget);
  const comp = String(clubCtx?.comp || "rpl").toLowerCase();
  const rank = Number(clubCtx?.rank || 8);
  const isTopContender = clubCtx ? !!clubCtx.isTopContender : true;
  const isUpperHalf = clubCtx ? !!clubCtx.isUpperHalf : true;
  const isRelegationOrBottom = clubCtx ? !!clubCtx.isRelegationOrBottom : false;

  // В ФНЛ топ-, средние и даже крепкие зарубежные клубы никогда не приходят — только слабые команды / очень слабые лиги
  if (comp === "fnl") {
    const isFnlLeader = rank <= 3 && (avgR >= 7.25 || ga >= 6) && games >= 6;
    const fnlMaxRep = isBenchTarget
      ? 63
      : (isFnlLeader || (age <= 21 && avgR >= 7.15 && games >= 5))
        ? __srvCtx.FNL_MAX_BUYER_REPUTATION
        : rank <= 8
          ? 65
          : 63;
    let fnlPool = __srvCtx.FOREIGN_CLUBS.filter((c) => isForeignClubAllowedForFnl(c, fnlMaxRep));
    if (!fnlPool.length) {
      fnlPool = __srvCtx.FOREIGN_CLUBS.filter((c) => isForeignClubAllowedForFnl(c, __srvCtx.FNL_MAX_BUYER_REPUTATION));
    }
    if (db2) {
      const season = clubCtx?.season || db2?.settings?.season || (typeof __srvCtx.S === "function" ? __srvCtx.S() : "2026/27");
      fnlPool = fnlPool.filter((c) => getForeignClubQuota(db2, c, season).eligible);
    }
    return fnlPool;
  }

  const isTopLeague = comp === "rpl";
  const isWildcard = Boolean(seasonStats?.isWildcard);
  const isHighValueStar = mvMln >= 6.0 || (mvMln >= 3.5 && (ga >= 6 || (avgR >= 7.35 && games >= 6)));
  const isStrongOutput = games >= 6 && (ga >= 7 || (avgR >= 7.35 && ga >= 3));
  let maxReputation = 84;
  if (isWildcard) {
    maxReputation = 74;
  } else if (isBenchTarget) {
    maxReputation = (isTopLeague && isUpperHalf && age <= 23 && mvMln >= 3.0) ? 76 : 74;
  } else if (comp === "2la_gold" || comp === "2la_silver") {
    maxReputation = rank <= 3 && age <= 22 && avgR >= 7.05 ? 72 : 69;
  } else if (isRelegationOrBottom) {
    maxReputation = (mvMln >= 5.0 || (age <= 22 && avgR >= 7.35 && games >= 7)) ? 76 : 74;
  } else if (!isUpperHalf) {
    maxReputation = (mvMln >= 7.0 || (ga >= 9 && games >= 7)) ? 79 : 76;
  } else if (!isTopContender) {
    maxReputation = (isHighValueStar || isStrongOutput) ? 81 : 78;
  }

  let pool = __srvCtx.FOREIGN_CLUBS.filter((c) => Number(c.reputation || 75) <= maxReputation);
  if (isWildcard) {
    const pWild = pool.filter((c) => c.reputation <= 74);
    if (pWild.length) pool = pWild;
  } else if (isBenchTarget) {
    const pBench = pool.filter((c) => c.reputation <= (age <= 23 && mvMln >= 2.5 ? 76 : 74));
    if (pBench.length) pool = pBench;
  } else if ((isTopContender || isHighValueStar) && (mvMln >= 7.5 || isStrongOutput || (avgR >= 7.50 && games >= 7))) {
    const pTop = pool.filter((c) => c.reputation >= 78);
    if (pTop.length) pool = pTop;
  } else if (!isRelegationOrBottom && isTopLeague && (mvMln >= 2.5 || ga >= 5 || avgR >= 7.1 || isTopContender)) {
    const pMid = pool.filter((c) => c.reputation >= 74);
    if (pMid.length) pool = pMid;
  } else if (isRelegationOrBottom || (mvMln > 0 && mvMln < 1.2 && avgR < 6.95)) {
    const pLow = pool.filter((c) => c.reputation <= Math.min(maxReputation, 74));
    if (pLow.length) pool = pLow;
  }

  if (age <= 22 && !isBenchTarget) {
    const talentLeagues = pool.filter((c) => ["Португалия", "Нидерланды", "Бельгия", "Франция", "Италия", "Испания", "Германия", "Сербия", "Словакия", "Польша", "Чехия", "Швейцария", "Австрия", "Кипр"].includes(c.country));
    if (talentLeagues.length >= 4) pool = talentLeagues;
  } else if (age >= 29) {
    const expLeagues = pool.filter((c) => ["Турция", "Греция", "Сербия", "Саудовская Аравия", "Казахстан", "Азербайджан", "Китай", "Кипр", "ОАЭ", "Венгрия", "Болгария", "Израиль"].includes(c.country));
    if (expLeagues.length >= 4) pool = expLeagues;
  }

  if (db2) {
    const season = clubCtx?.season || db2?.settings?.season || (typeof __srvCtx.S === "function" ? __srvCtx.S() : "2026/27");
    pool = pool.filter((c) => getForeignClubQuota(db2, c, season).eligible);
  }
  return pool;
}
function pickMatchingForeignClub(player2: any, preferredNameOrId?: string, clubCtx?: any, db2?: any, seasonStats?: any) {
  const isFnl = String(clubCtx?.comp || "").toLowerCase() === "fnl";
  const pool = getEligibleForeignClubPool(player2, clubCtx, db2, seasonStats);
  if (preferredNameOrId) {
    const key = String(preferredNameOrId).trim().toLowerCase();
    const inPool = pool.find((c) => c.id.toLowerCase() === key || c.name.toLowerCase() === key);
    if (inPool) return inPool;
    const found = __srvCtx.FOREIGN_CLUBS.find((c) => c.id.toLowerCase() === key || c.name.toLowerCase() === key);
    if (found && (!isFnl || isForeignClubAllowedForFnl(found)) && (!db2 || getForeignClubQuota(db2, found, clubCtx?.season).eligible)) {
      return found;
    }
  }
  if (pool.length) return pool[Math.floor(Math.random() * pool.length)];
  if (db2) {
    const season = clubCtx?.season || db2?.settings?.season || (typeof __srvCtx.S === "function" ? __srvCtx.S() : "2026/27");
    const quotaPool = __srvCtx.FOREIGN_CLUBS.filter((c) =>
      (isFnl ? isForeignClubAllowedForFnl(c) : c.reputation <= (clubCtx?.isTopContender ? 84 : 76)) &&
      getForeignClubQuota(db2, c, season).eligible
    );
    if (quotaPool.length) return quotaPool[Math.floor(Math.random() * quotaPool.length)];
    return null;
  }
  return __srvCtx.FOREIGN_CLUBS[__srvCtx.FOREIGN_CLUBS.length - 1];
}
function enrichForeignOfferForClient(offer: any) {
  if (!offer || typeof offer !== "object") return offer;
  if (offer.type !== "loan") return offer;
  const meta = __srvCtx.resolveForeignLoanMeta(offer);
  if (!meta) return offer;
  return {
    ...offer,
    transferType: offer.transferType || meta.transferType,
    loanDuration: offer.loanDuration || meta.code,
    loanDurationLabel: meta.loanDurationLabel,
    loanUntil: meta.loanUntil,
    loanUntilText: meta.loanUntilText,
    loanTerm: meta.loanTerm
  };
}
async function createForeignOfferWithAI(options: { player: any; club: any; db2?: any; clubCtx?: any; performanceReason?: string; triggerReason?: string; preferLoan?: boolean; preferredType?: "transfer" | "loan"; seasonStats?: any; preferredBuyerId?: string }) {
  const player2 = options.player;
  const club = options.club;
  const db2 = options.db2 || (typeof __srvCtx.db !== "undefined" ? __srvCtx.db : null);
  const clubCtx = options.clubCtx || (db2 && club ? __srvCtx.getClubLeagueContext(db2, club) : null);
  const isFnl = String(clubCtx?.comp || club?.comp || "").toLowerCase() === "fnl";
  const age = Number(player2?.age || 25);
  const st = options.seasonStats;
  const isBench = Boolean(st?.isBenchTarget);
  const targetSeason = clubCtx?.season || db2?.settings?.season || (typeof __srvCtx.S === "function" ? __srvCtx.S() : "2026/27");
  let offerType: "transfer" | "loan" =
    options.preferredType === "transfer" || options.preferredType === "loan"
      ? options.preferredType
      : options.preferLoan === true
        ? "loan"
        : options.preferLoan === false
          ? "transfer"
          : isBench
            ? (Math.random() < 0.45 ? "loan" : "transfer")
            : isFnl
              ? (Math.random() < 0.25 ? "loan" : "transfer")
              : ((age <= 21 && Math.random() < 0.24) || Math.random() < 0.16 ? "loan" : "transfer");
  let loanDurationCode = isBench && Math.random() < 0.45 ? "0.5" : (age <= 21 && Math.random() < 0.2 ? "1.5" : "1");
  const eligiblePool = getEligibleForeignClubPool(player2, clubCtx, db2, st);
  let buyer = pickMatchingForeignClub(player2, options.preferredBuyerId, clubCtx, db2, st);
  if (!buyer) {
    buyer = __srvCtx.FOREIGN_CLUBS.find((c) =>
      (!isFnl || isForeignClubAllowedForFnl(c)) &&
      (!db2 || getForeignClubQuota(db2, c, targetSeason).eligible)
    ) || null;
  }
  if (!buyer) {
    throw new Error("Все подходящие зарубежные клубы уже использовали лимит запросов (1 в сезон от клуба)");
  }
  let feeAmount = __srvCtx.estimateForeignFeeMln(player2, offerType, st, clubCtx, buyer);
  let wage = isFnl
    ? `€${Math.round(__srvCtx.clamp(feeAmount * 8 + 4, 2, 12))} тыс./нед.`
    : `€${Math.round(__srvCtx.clamp(feeAmount * 7.5 + (Number(st?.avgRating || 0) >= 7.3 ? 14 : 9), 8, 140))} тыс./нед.`;
  const seasonStr = __srvCtx.formatSeasonSummaryText(player2, st);
  const triggerHint = options.triggerReason || options.performanceReason || (seasonStr ? `Игровая форма по сезону: ${seasonStr}` : "");

  if (typeof __srvCtx.hasLLM !== "function" || !__srvCtx.hasLLM() || typeof __srvCtx.llmJSON !== "function") {
    throw Object.assign(new Error("ИИ сейчас недоступен: не настроены ключи нейросети, генерация зарубежного предложения невозможна."), {
      status: 503
    });
  }

  const allowedList = (eligiblePool.length ? eligiblePool : [buyer]).slice(0, 14);
  const clubList = allowedList.map((c) => `${c.name} (${c.country}, ${c.league})`).join("; ");
  const tablePlaceStr = clubCtx
    ? `${clubCtx.rank}-е место из ${clubCtx.total} в лиге ${String(clubCtx.comp || "rpl").toUpperCase()}`
    : "";
  const fnlNote = isFnl
    ? " Игрок выступает в Первой лиге России (ФНЛ) — втором дивизионе. Топ-клубы и сильные европейские чемпионаты за ним никогда не приходят: предложение может делать только скромная команда или клуб из слабой зарубежной лиги строго из списка, с небольшой суммой или арендой."
    : "";
  const sys = `Ты — международный футбольный скаут. Сгенерируй реалистичное зарубежное предложение (полноценный трансфер или аренду) строго из переданного списка допустимых клубов-покупателей. Полноценный выкуп (transfer) должен использоваться регулярно наряду с арендами — особенно для стабильных и основных игроков. ЗАПРЕЩЕНО придумывать Барселону, Реал и любые клубы не из списка.${fnlNote} Отвечай строго в JSON.`;
  const feeRangeHint = isFnl ? "реалистично для ФНЛ и очень слабой зарубежной лиги: от 0.04 до 1.25" : "реалистично от 0.2 до 35.0";
  const relSnap = player2?.id && __srvCtx.getPlayerRelationshipsSummary
    ? __srvCtx.getPlayerRelationshipsSummary(__srvCtx.getRelationshipsCtx(), player2)
    : null;
  const relHints: string[] = [];
  if (relSnap?.favoriteCoach?.isCurrentClubCoach) relHints.push(`любит работать с текущим тренером (${relSnap.favoriteCoach.name})`);
  if (relSnap?.favoriteDirector?.isCurrentClubDirector) relHints.push(`высокое доверие гендиректору клуба (${relSnap.favoriteDirector.name})`);
  if (relSnap?.isClubFavoritePlayer) relHints.push(`выбран любимым игроком гендиректора («лицо проекта»)`);
  const prompt = `Игрок: ${player2?.name || "Игрок"}, позиция: ${player2?.pos || "ЦП"}, возраст: ${age}, стиль: ${player2?.style || "сбалансированный"}, клуб: «${club?.name || "Клуб"}»${tablePlaceStr ? ` (${tablePlaceStr})` : ""}.
Статус в клубе: ${isBench ? "игрок скамейки / ротации (мало игровой практики)" : "игрок обоймы"}.
${relHints.length ? `Личные связи в клубе: ${relHints.join("; ")}.\n` : ""}Сезонная статистика и форма: ${seasonStr || player2?.form || "игровая практика по профилю"}.
${triggerHint ? `Контекст интереса: ${triggerHint}.\n` : ""}Требуемый формат сделки: ${offerType === "loan" ? `аренда (type: "loan", срок ${__srvCtx.formatForeignLoanDurationLabel(loanDurationCode)})` : `полноценный трансфер / выкуп (type: "transfer")`}, базовый ориентир цены: €${feeAmount}M.
Клуб-наблюдатель: ${buyer.name}. Допустимые клубы (выбирай ТОЛЬКО из списка): ${clubList}.
Верни JSON строго в формате:
{
  "buyerClub": "Точное название клуба из допустимого списка",
  "type": "${offerType}",
  "loanDuration": "0.5" или "1" или "1.5" или "2" (обязательно для loan: 0.5 = полсезона, 1 = 1 сезон, 1.5 = полтора года, 2 = 2 года; для transfer можно null),
  "feeAmount": число_в_миллионах_евро (${feeRangeHint}),
  "wage": "€XX тыс./нед.",
  "triggerReason": "короткий конкретный повод по сезону или роли в команде (1 фраза)",
  "scoutReport": "профессиональный отчёт скаута (1-2 предложения на русском)"
}`;

  let aiRes: any = null;
  try {
    aiRes = await __srvCtx.aiCtx.run({ ai: true, calls: 0, cap: 2 }, async () =>
      __srvCtx.llmJSON(sys, prompt, { task: "foreign-scout-offer", temp: 0.4, max: 600 })
    );
  } catch (err: any) {
    throw Object.assign(new Error(`ИИ сейчас недоступен: ${err?.message || "не удалось сформировать зарубежное предложение"}`), {
      status: err?.status || 503
    });
  }
  if (!aiRes || typeof aiRes !== "object" || !String(aiRes.scoutReport || "").trim() || !String(aiRes.triggerReason || "").trim()) {
    throw Object.assign(new Error("ИИ вернул неполное зарубежное предложение — повторите попытку."), {
      status: 503
    });
  }

  if (aiRes.buyerClub) {
    const aiKey = String(aiRes.buyerClub).trim().toLowerCase();
    const matchedAllowed = allowedList.find((c) => c.id.toLowerCase() === aiKey || c.name.toLowerCase() === aiKey);
    if (matchedAllowed && (!isFnl || isForeignClubAllowedForFnl(matchedAllowed))) buyer = matchedAllowed;
  }
  if (!options.preferredType && (aiRes.type === "loan" || aiRes.type === "transfer")) {
    offerType = aiRes.type;
  }
  if (offerType === "loan" && aiRes.loanDuration !== undefined && aiRes.loanDuration !== null) {
    loanDurationCode = __srvCtx.normalizeForeignLoanCode(aiRes.loanDuration, loanDurationCode);
  }
  const aiFee = Number(aiRes.feeAmount);
  const maxAllowedFee = isFnl ? (offerType === "loan" ? 0.35 : 1.35) : 50;
  const minAllowedFee = isFnl ? 0.04 : 0.2;
  if (Number.isFinite(aiFee) && aiFee >= minAllowedFee && aiFee <= maxAllowedFee) {
    feeAmount = Math.round(aiFee * 100) / 100;
  }
  if (aiRes.wage && typeof aiRes.wage === "string") wage = aiRes.wage.slice(0, 40);
  const triggerReason = String(aiRes.triggerReason).trim().slice(0, 180);
  const scoutReport = String(aiRes.scoutReport).trim().slice(0, 350);

  const feeNum = Math.round(feeAmount * 1e6);
  const feeStr = __srvCtx.formatFeeDisplay(feeAmount);
  const gameDate = __srvCtx.getCurrentGameDate(targetSeason);
  const loanMeta = offerType === "loan"
    ? __srvCtx.resolveForeignLoanMeta({
        type: "loan",
        season: targetSeason,
        gameDate,
        loanDuration: loanDurationCode
      })
    : null;
  return {
    id: `fo_${Date.now()}_${Math.floor(Math.random() * 1e4)}`,
    season: targetSeason,
    gameDate,
    leagueComp: String(clubCtx?.comp || club?.comp || "").toLowerCase(),
    pid: player2?.id,
    playerId: player2?.id,
    playerName: player2?.name || "Игрок",
    pos: player2?.pos || "ЦП",
    clubId: club?.id,
    clubName: club?.name || "",
    buyerClubId: buyer.id,
    buyerClub: buyer.name,
    buyerCountry: buyer.country,
    buyerLeague: buyer.league,
    buyerFlag: buyer.flag || "🌍",
    buyerLogo: "",
    type: offerType,
    ...(loanMeta ? {
      transferType: loanMeta.transferType,
      loanDuration: loanMeta.code,
      loanDurationLabel: loanMeta.loanDurationLabel,
      loanUntil: loanMeta.loanUntil,
      loanUntilText: loanMeta.loanUntilText,
      loanTerm: loanMeta.loanTerm
    } : {}),
    fee: feeStr,
    feeAmount,
    feeNum,
    wage,
    triggerReason,
    scoutReport,
    seasonStats: st || null,
    status: "pending",
    date: (/* @__PURE__ */ new Date()).toISOString()
  };
}
async function checkForeignInterestAfterMatch(db2: any, match: any, fixture: any) {
  if (!db2 || !match || !fixture || fixture.comp === "friendly" || fixture.comp === "friendly_match") return [];
  if (!Array.isArray(db2.foreignOffers)) db2.foreignOffers = [];
  if (!Array.isArray(db2.transfers)) db2.transfers = [];
  if (!Array.isArray(db2.foreignScoutDecisions)) db2.foreignScoutDecisions = [];
  if (!db2.scoutWatchlist || typeof db2.scoutWatchlist !== "object") db2.scoutWatchlist = {};

  const targetSeason = db2?.settings?.season || (typeof __srvCtx.S === "function" ? __srvCtx.S() : "2026/27");
  // Пока трансферное окно закрыто, зарубежные клубы только следят за игроками — официальные предложения не приходят
  const transferWindowOpen = Boolean(db2?.settings?.transferWindow?.isOpen);
  const { leagueDone, fnlDone } = __srvCtx.getSeasonMatchCounts(db2, targetSeason);
  const isOfferFnl = (o: any) => {
    if (String(o?.leagueComp || "").toLowerCase() === "fnl") return true;
    const tm = (db2?.teams || []).find((t: any) => t.id === o?.clubId);
    return String(tm?.comp || "").toLowerCase() === "fnl";
  };

  const totalNonFnlPending = db2.foreignOffers.filter((o: any) => o.status === "pending" && !isOfferFnl(o)).length;
  const seasonNonFnlAutoOffers = db2.foreignOffers.filter((o: any) => (!o.season || o.season === targetSeason) && o.isAuto !== false && !isOfferFnl(o));
  const lastAutoMatchIndex = seasonNonFnlAutoOffers.reduce((mx: number, o: any) => Math.max(mx, Number(o.autoLeagueMatchIndex || 0)), -999);
  const leagueRateBlocked =
    !transferWindowOpen ||
    totalNonFnlPending >= __srvCtx.MAX_FOREIGN_PENDING_LEAGUE_WIDE ||
    seasonNonFnlAutoOffers.length >= __srvCtx.MAX_FOREIGN_AUTO_OFFERS_PER_SEASON ||
    (lastAutoMatchIndex >= 0 && (leagueDone - lastAutoMatchIndex) < __srvCtx.FOREIGN_LEAGUE_MATCH_GAP);

  const totalFnlPending = db2.foreignOffers.filter((o: any) => o.status === "pending" && isOfferFnl(o)).length;
  const seasonFnlAutoOffers = db2.foreignOffers.filter((o: any) => (!o.season || o.season === targetSeason) && o.isAuto !== false && isOfferFnl(o));
  const lastFnlAutoMatchIdx = seasonFnlAutoOffers.reduce((mx: number, o: any) => Math.max(mx, Number(o.autoLeagueMatchIndex || 0)), -999);
  const fnlLeagueRateBlocked =
    !transferWindowOpen ||
    totalFnlPending >= __srvCtx.MAX_FOREIGN_FNL_PENDING_LEAGUE_WIDE ||
    seasonFnlAutoOffers.length >= __srvCtx.MAX_FOREIGN_FNL_AUTO_OFFERS_PER_SEASON ||
    (lastFnlAutoMatchIdx >= 0 && (fnlDone - lastFnlAutoMatchIdx) < __srvCtx.FOREIGN_FNL_LEAGUE_MATCH_GAP);

  const hName = typeof __srvCtx.tn === "function" ? __srvCtx.tn(fixture.home) : fixture.home;
  const aName = typeof __srvCtx.tn === "function" ? __srvCtx.tn(fixture.away) : fixture.away;
  const ratings = Array.isArray(match.ratings) && match.ratings.length
    ? match.ratings
    : typeof __srvCtx.computeMatchRatings === "function"
      ? __srvCtx.computeMatchRatings(match, fixture, hName, aName)
      : [];

  const motmId = match.motm?.playerId || match.motm?.id || null;
  const now = Date.now();
  const nowIso = (/* @__PURE__ */ new Date()).toISOString();
  const recentRejectedCutoff = now - 21 * 864e5;
  const roundKey = `${targetSeason}:${fixture.comp}:${typeof __srvCtx.roundLabel === "function" ? __srvCtx.roundLabel(fixture) : (fixture.round || "")}`;
  const clubCtxCache = new Map<string, any>();
  const clubMatchesCache = new Map<string, number>();
  const readyCandidates: any[] = [];

  const countForeignClubWatching = (fClubId: string) => {
    let cnt = 0;
    for (const w of Object.values(db2.scoutWatchlist || {}) as any[]) {
      if (!w || w.status === "dropped") continue;
      const list = __srvCtx.normalizeWatchClubs(w);
      if (list.some((x: any) => x.clubId === fClubId)) cnt++;
    }
    return cnt;
  };
  const countRuClubWatched = (ruClubId: string) =>
    Object.values(db2.scoutWatchlist || {}).filter((w: any) => w && w.clubId === ruClubId && __srvCtx.normalizeWatchClubs(w).length > 0 && w.status === "watching").length;

  const ratingByPid = new Map<string, any>();
  for (const r of ratings) {
    const pid = r.playerId || r.id;
    if (pid) ratingByPid.set(pid, r);
  }

  // Собираем участников матча + запасных/резервистов обеих команд (чтобы слабые/средние клубы могли присматриваться и к скамейке)
  const candidatePids = new Set<string>(ratingByPid.keys());
  for (const tid of [fixture.home, fixture.away]) {
    if (!tid) continue;
    const sq = (db2.players || []).filter((x: any) => x.teamId === tid);
    for (const pObj of sq) {
      if (pObj?.id) candidatePids.add(pObj.id);
    }
  }

  for (const pid of candidatePids) {
    const pObj = (db2.players || []).find((x: any) => x.id === pid);
    if (!pObj || (pObj.teamId !== fixture.home && pObj.teamId !== fixture.away)) continue;
    if (pObj.out?.until && fixture.date && pObj.out.until >= fixture.date) continue;
    const clubObj = (db2.teams || []).find((x: any) => x.id === pObj.teamId);
    if (!clubObj) continue;
    if (!["rpl", "fnl", "cup", "supercup"].includes(fixture.comp) && !["rpl", "fnl"].includes(clubObj.comp)) continue;

    let clubCtx = clubCtxCache.get(clubObj.id);
    if (!clubCtx) {
      clubCtx = __srvCtx.getClubLeagueContext(db2, clubObj);
      clubCtxCache.set(clubObj.id, clubCtx);
    }
    let clubDone = clubMatchesCache.get(clubObj.id);
    if (clubDone === undefined) {
      clubDone = __srvCtx.getSeasonMatchCounts(db2, targetSeason, clubObj.id).clubDone;
      clubMatchesCache.set(clubObj.id, clubDone);
    }

    const r = ratingByPid.get(pid) || null;
    const didPlay = !!r && Number(r.min || 0) > 0;
    const st = __srvCtx.collectPlayerSeasonScoutProfile(db2, pid, fixture, match);
    const watch = db2.scoutWatchlist[pid];
    if (!watch.droppedClubs || typeof watch.droppedClubs !== "object") watch.droppedClubs = {};
    const watchers = __srvCtx.normalizeWatchClubs(watch);

    const mRating = didPlay ? (r?.rating != null && r?.rating !== "" && Number(r.rating) > 0 ? Number(r.rating) : (st.lastMatchRating > 0 ? st.lastMatchRating : 0)) : 0;
    const goals = didPlay ? Number(r.goals || 0) : 0;
    const assists = didPlay ? Number(r.assists || 0) : 0;
    const isMotm = didPlay && motmId === pid;
    const age = Number(pObj.age || 25);
    const mvMln = __srvCtx.getForeignPlayerMvMln(pObj);
    const gaSeason = Number(st.goals || 0) + Number(st.assists || 0);
    const isUnrealPhenom = st.games >= 3 && (gaSeason >= 10 || (gaSeason / Math.max(1, st.games)) >= 3.0);
    const isBenchSpot = !didPlay || (!r?.started && Number(r?.min || 0) <= 25) || st.isBenchTarget;

    // 1. Проверка на отзыв существующего висящего предложения (только если играл и провалился или просрочено)
    const pendingOffer = db2.foreignOffers.find((o: any) => (o.pid === pid || o.playerId === pid) && o.status === "pending");
    if (pendingOffer) {
      if (pendingOffer.clubMatchIndex === undefined) pendingOffer.clubMatchIndex = Math.max(0, clubDone - 1);
      const elapsedMatches = clubDone - Number(pendingOffer.clubMatchIndex || 0);
      const shouldWithdraw =
        (didPlay && mRating > 0 && mRating < 5.9) ||
        (didPlay && elapsedMatches >= 4 && mRating > 0 && mRating < 6.4) ||
        elapsedMatches >= 7;
      if (shouldWithdraw) {
        const withdrawReason = (didPlay && mRating > 0 && mRating < 5.9)
          ? `После неудачной игры (оценка ${mRating.toFixed(1)}) клуб «${pendingOffer.buyerClub}» отозвал своё предложение.`
          : elapsedMatches >= 7
            ? `Клуб не дождался ответа за ${elapsedMatches} матчей, и «${pendingOffer.buyerClub}» закрыл сделку.`
            : `«${pendingOffer.buyerClub}» передумал и отозвал оффер после спада игры футболиста (${mRating.toFixed(1)}).`;
        pendingOffer.status = "withdrawn";
        pendingOffer.respondedAt = nowIso;
        pendingOffer.withdrawReason = withdrawReason;
        const linkedTr = db2.transfers.find((t: any) => t.foreignOfferId === pendingOffer.id || t.id === "tr_" + pendingOffer.id);
        if (linkedTr) {
          linkedTr.status = "rejected";
          linkedTr.clubApproval = "rejected";
          linkedTr.rejectedAt = nowIso;
          linkedTr.rejectReason = withdrawReason;
        }
        __srvCtx.pushForeignScoutDecision(db2, {
          id: `fsd_${Date.now()}_${Math.floor(Math.random() * 1e4)}`,
          season: targetSeason,
          pid,
          playerName: pObj.name,
          pos: pObj.pos || "ЦП",
          clubId: clubObj.id,
          clubName: clubObj.name,
          foreignClubId: pendingOffer.buyerClubId || "",
          foreignClubName: pendingOffer.buyerClub,
          foreignCountry: pendingOffer.buyerCountry,
          foreignFlag: pendingOffer.buyerFlag || "🌍",
          foreignLeague: pendingOffer.buyerLeague || "",
          decision: "withdrawn_offer",
          reason: withdrawReason,
          watchedMatches: Number(watch.watchedMatches || 0),
          avgRating: st.avgRating,
          lastMatchRating: mRating,
          date: nowIso
        });
      }
      continue;
    }

    // Обновляем профиль наблюдения
    watch.clubId = clubObj.id;
    watch.playerName = pObj.name;
    watch.pos = pObj.pos || "ЦП";
    watch.games = st.games;
    watch.avgRating = st.avgRating;
    watch.last5AvgRating = st.last5AvgRating;
    if (didPlay) watch.lastMatchRating = mRating;
    watch.goals = st.goals;
    watch.assists = st.assists;
    watch.cleanSheets = st.cleanSheets;
    watch.saves = st.saves;
    watch.updatedAt = nowIso;

    // Накопление интереса зависит от стабильности на дистанции, цены игрока, результативности (2+6 и т.п.) и места клуба в таблице
    let formDelta = 0;
    if (didPlay) {
      if ((mRating > 0 && mRating >= 8.2) || goals + assists >= 2 || isMotm) formDelta = 11;
      else if ((mRating > 0 && mRating >= 7.5) || goals + assists >= 1) formDelta = 7;
      else if (mRating >= 7.0) formDelta = 4;
      else if (mRating >= 6.6) formDelta = 1;
      else if (mRating > 0 && mRating >= 6.2) formDelta = -4;
      else if (mRating > 0) formDelta = -10;

      if (formDelta > 0) {
        if (age <= 22) formDelta += 1;
        // Чем выше трансферная стоимость игрока — тем пристальнее за ним следят зарубежные скауты
        if (mvMln >= 10) formDelta += 5;
        else if (mvMln >= 5) formDelta += 3;
        else if (mvMln >= 2.5) formDelta += 2;
        else if (mvMln > 0 && mvMln < 1.2 && gaSeason < 4 && (st.avgRating || 0) > 0 && st.avgRating < 7.2) {
          formDelta = Math.max(1, Math.floor(formDelta * 0.6));
        }
        // Позиция клуба в таблице (топ-6 получает больше внимания, низ таблицы — только за реальный прорыв)
        if (clubCtx.isTopContender) formDelta += 2;
        else if (!clubCtx.isUpperHalf && mvMln < 4.0 && gaSeason < 5) formDelta = Math.max(1, formDelta - 2);
        // Накопленный Г+П (например, 2+6) и аномальные серии
        if (gaSeason >= 6) formDelta += 3;
        if (isUnrealPhenom) formDelta += 8;
        // 1–2 первых матча не разгоняют интерес сразу
        if (st.games <= 2 && !isUnrealPhenom) formDelta = Math.min(formDelta, 9);
      }
    } else if (isBenchSpot && st.isBenchTarget && mvMln >= 1.2 && age >= 19 && age <= 27 && clubDone >= 8 && (!clubCtx.isFnl || Number(clubCtx?.rank || 10) <= 8)) {
      // Очень умеренный интерес только к действительно ценным игрокам, засидевшимся в запасе на длинной дистанции (от 8 туров)
      formDelta = clubCtx.isFnl ? 2 : (age <= 23 ? 5 : 4);
    }
    watch.heat = Math.max(0, Math.min(100, Math.round((watch.heat || 0) + formDelta)));

    const isGk = pObj.pos === "ВР";
    const isDef = ["ЦЗ", "ЛЗ", "ПЗ", "ОП"].includes(pObj.pos);
    const eligibleFormPool = getEligibleForeignClubPool(pObj, clubCtx, db2, st);
    const eligibleBenchPool = getEligibleForeignClubPool(pObj, clubCtx, db2, { ...st, isBenchTarget: true });
    const eligibleWildcardPool = getEligibleForeignClubPool(pObj, clubCtx, db2, { ...st, isWildcard: true });

    // 2. Обновляем каждого текущего зарубежного наблюдателя за этим игроком
    const survivingWatchers: any[] = [];
    for (const wItem of watchers) {
      const wClub = __srvCtx.FOREIGN_CLUBS.find((c) => c.id === wItem.clubId);
      if (!wClub) continue;
      const wTier = getForeignClubTier(wClub);
      const isBenchWatch = wItem.focus === "bench_depth";
      const isWildcardWatch = wItem.focus === "wildcard";

      if (isBenchWatch) {
        wItem.watchedMatches = Number(wItem.watchedMatches || 0) + 1;
        wItem.consecutivePoor = (didPlay && mRating > 0 && mRating < 6.0) ? Number(wItem.consecutivePoor || 0) + 1 : 0;
        const wDelta = (didPlay && mRating >= 6.8) ? 7 : (!didPlay ? 6 : (mRating > 0 && mRating < 6.0 ? -12 : 2));
        wItem.heat = Math.max(0, Math.min(100, Math.round((wItem.heat || 30) + wDelta)));
      } else if (isWildcardWatch) {
        wItem.watchedMatches = Number(wItem.watchedMatches || 0) + 1;
        wItem.consecutivePoor = (didPlay && mRating > 0 && mRating < 5.9) ? Number(wItem.consecutivePoor || 0) + 1 : 0;
        const wDelta = didPlay
          ? (mRating >= 7.2 ? 8 : mRating >= 6.55 ? 5 : (mRating > 0 && mRating < 5.8) ? -10 : 1)
          : (clubDone >= 8 ? 3 : -2);
        wItem.heat = Math.max(0, Math.min(100, Math.round((wItem.heat || 34) + wDelta)));
      } else {
        if (!didPlay) {
          wItem.heat = Math.max(0, Number(wItem.heat || 30) - 3);
          if (Math.random() < 0.14) {
            __srvCtx.pushForeignScoutDecision(db2, {
              id: `fsd_${Date.now()}_${Math.floor(Math.random() * 1e4)}`,
              season: targetSeason,
              pid,
              playerName: pObj.name,
              pos: pObj.pos || "ЦП",
              clubId: clubObj.id,
              clubName: clubObj.name,
              foreignClubId: wClub.id,
              foreignClubName: wClub.name,
              foreignCountry: wClub.country,
              foreignFlag: wClub.flag || "🌍",
              foreignLeague: wClub.league,
              decision: "dropped",
              reason: `«${wClub.name}» не дождался игровой практики футболиста в основе и свернул слежку.`,
              watchedMatches: Number(wItem.watchedMatches || 1),
              avgRating: st.avgRating,
              lastMatchRating: Number(watch.lastMatchRating || 0),
              date: nowIso
            });
            watch.droppedClubs[wClub.id] = clubDone + 6;
            continue;
          }
          survivingWatchers.push(wItem);
          continue;
        }
        wItem.watchedMatches = Number(wItem.watchedMatches || 0) + 1;
        wItem.consecutivePoor = mRating < 6.4 ? Number(wItem.consecutivePoor || 0) + 1 : 0;
        let dHeat = formDelta;
        if (wTier === "top" && dHeat > 0) dHeat = Math.max(1, Math.round(dHeat * 0.72));
        else if (wTier === "mid" && dHeat > 0) dHeat = Math.max(1, Math.round(dHeat * 0.88));
        else if ((wTier === "lower" || wTier === "modest") && dHeat > 0) dHeat = Math.round(dHeat * 1.05);
        wItem.heat = Math.max(0, Math.min(100, Math.round((wItem.heat || 30) + dHeat)));
      }

      const poolForWatcher = isWildcardWatch ? eligibleWildcardPool : (isBenchWatch ? eligibleBenchPool : eligibleFormPool);
      const stillEligible = (clubCtx.isFnl ? isForeignClubAllowedForFnl(wClub) : true) &&
        (poolForWatcher.some((c) => c.id === wClub.id) || (!clubCtx.isFnl && getForeignClubQuota(db2, wClub, targetSeason).eligible));
      let dropReason = "";

      if (!stillEligible) {
        const quotaOk = getForeignClubQuota(db2, wClub, targetSeason).eligible;
        dropReason = !quotaOk
          ? `«${wClub.name}» закрыл свой лимит на сезон другим игроком и прекратил наблюдение.`
          : `«${wClub.name}» пересмотрел трансферный шорт-лист и отказался от игрока.`;
      } else if (!isBenchWatch && !isWildcardWatch && wItem.watchedMatches >= 2 && (mRating < 6.1 || wItem.consecutivePoor >= 2 || wItem.heat < 20)) {
        const dropChance = mRating < 5.8 || wItem.consecutivePoor >= 2 ? 0.85 : 0.55;
        if (Math.random() < dropChance) {
          dropReason = wItem.consecutivePoor >= 2
            ? `После ${wItem.consecutivePoor} слабых матчей подряд скауты «${wClub.name}» отказались от интереса.`
            : `Неудачная игра (${mRating.toFixed(1)}) охладила интерес скаутов «${wClub.name}».`;
        }
      } else if (isWildcardWatch && wItem.watchedMatches >= 2 && ((didPlay && mRating < 5.7) || wItem.consecutivePoor >= 2 || wItem.heat < 18)) {
        if (Math.random() < 0.7) {
          dropReason = `Скауты «${wClub.name}» отказались от точечного варианта после спада игрока.`;
        }
      } else if (wItem.watchedMatches >= (isBenchWatch ? 7 : isWildcardWatch ? 8 : (wTier === "top" ? 8 : 7)) && (transferWindowOpen || Number(wItem.heat || 0) < 55) && Math.random() < 0.28) {
        dropReason = `«${wClub.name}» завершил цикл просмотра (${wItem.watchedMatches} игр) и переключился на альтернативный вариант.`;
      }

      if (dropReason) {
        __srvCtx.pushForeignScoutDecision(db2, {
          id: `fsd_${Date.now()}_${Math.floor(Math.random() * 1e4)}`,
          season: targetSeason,
          pid,
          playerName: pObj.name,
          pos: pObj.pos || "ЦП",
          clubId: clubObj.id,
          clubName: clubObj.name,
          foreignClubId: wClub.id,
          foreignClubName: wClub.name,
          foreignCountry: wClub.country,
          foreignFlag: wClub.flag || "🌍",
          foreignLeague: wClub.league,
          decision: "dropped",
          reason: dropReason,
          watchedMatches: wItem.watchedMatches,
          avgRating: st.avgRating,
          lastMatchRating: mRating,
          date: nowIso
        });
        watch.droppedClubs[wClub.id] = clubDone + 6;
        continue;
      }

      survivingWatchers.push(wItem);
    }
    watch.watchedClubs = survivingWatchers;

    // 3. Добавление НОВЫХ наблюдателей: 1 хороший матч НЕ вызывает интерес — нужна стабильная игра на дистанции (от 4+ матчей, кроме аномалий 10+10) + учёт цены трансфера
    const isFnl = !!clubCtx.isFnl;
    const maxWatchersThisPlayer = isFnl
      ? __srvCtx.MAX_WATCHERS_PER_FNL_PLAYER
      : (mvMln >= 7.0 || gaSeason >= 8)
        ? __srvCtx.MAX_WATCHERS_PER_PLAYER
        : 1;
    const maxClubWatched = isFnl ? 1 : (clubCtx.isTopContender ? 4 : 2);
    const currentWatcherIds = new Set(watch.watchedClubs.map((w: any) => w.clubId));

    const minGamesToWatch = isFnl ? 6 : (mvMln >= 5.0 || gaSeason >= 6 ? 4 : 5);
    const minMinutesToWatch = minGamesToWatch * 60;
    const meetsStatsToWatch = isUnrealPhenom || (
      st.games >= minGamesToWatch &&
      st.minutes >= minMinutesToWatch &&
      (st.avgRating >= (isFnl ? 7.25 : (mvMln >= 4.0 ? 6.95 : 7.12)) || gaSeason >= (isFnl ? 5 : 4) || (isGk && st.cleanSheets >= 3))
    );
    const rankWatchBoost = clubCtx.isTopContender ? 1.15 : clubCtx.isUpperHalf ? 0.90 : 0.60;
    const mvWatchBonus = mvMln >= 8.0 ? 1.25 : mvMln >= 4.0 ? 1.05 : mvMln >= 1.5 ? 0.85 : 0.55;
    const watchJoinProb = Math.min(0.58, (isUnrealPhenom ? 0.65 : 0.34) * rankWatchBoost * mvWatchBonus);

    const canAddFormWatcher = isFnl
      ? (didPlay && meetsStatsToWatch && mRating >= 7.2 && watch.heat >= 50 && Math.random() < 0.10)
      : (didPlay && meetsStatsToWatch && (mRating >= 6.9 || goals + assists >= 1 || isUnrealPhenom) && watch.heat >= 38 && Math.random() < watchJoinProb);

    const canAddBenchWatcher = !canAddFormWatcher &&
      isBenchSpot &&
      st.isBenchTarget &&
      clubDone >= (isFnl ? 10 : 8) &&
      mvMln >= (isFnl ? 0.35 : 1.5) &&
      age >= 19 &&
      age <= 27 &&
      (!isFnl ? clubCtx.rank <= 10 : clubCtx.rank <= 8) &&
      Math.random() < (isFnl ? 0.01 : 0.035);

    // Редкие реалистичные скаутские истории («в очень редкие моменты»): крепкие рабочие игроки и ротация из любого клуба (строго не за 1 матч)
    const canAddWildcardWatcher = !canAddFormWatcher && !canAddBenchWatcher && (
      (didPlay && st.games >= (isFnl ? 7 : 6) && st.minutes >= (isFnl ? 420 : 320) && mRating >= 6.65 && st.avgRating >= (isFnl ? 6.80 : 6.65) && age <= 29 && Math.random() < (isFnl ? 0.005 : 0.012)) ||
      (clubDone >= (isFnl ? 10 : 8) && st.games >= 3 && st.games <= 6 && age >= 19 && age <= 26 && mvMln >= (isFnl ? 0.25 : 0.65) && Math.random() < (isFnl ? 0.004 : 0.008))
    );

    if (watch.watchedClubs.length < maxWatchersThisPlayer && countRuClubWatched(clubObj.id) < maxClubWatched && (canAddFormWatcher || canAddBenchWatcher || canAddWildcardWatcher)) {
      const targetPool = canAddWildcardWatcher ? eligibleWildcardPool : (canAddBenchWatcher ? eligibleBenchPool : eligibleFormPool);
      const availableWatchers = targetPool.filter((c) =>
        (!isFnl || isForeignClubAllowedForFnl(c)) &&
        !currentWatcherIds.has(c.id) &&
        Number(watch.droppedClubs[c.id] || 0) <= clubDone &&
        countForeignClubWatching(c.id) < (isFnl ? 1 : 3)
      );
      if (availableWatchers.length) {
        const shouldJoin = isFnl
          ? watch.watchedClubs.length === 0
          : (watch.watchedClubs.length === 0 || (canAddFormWatcher && (mvMln >= 4.0 || gaSeason >= 6 || watch.heat >= 62) && Math.random() < 0.42) || (canAddBenchWatcher && Math.random() < 0.25));
        if (shouldJoin) {
          const picked = availableWatchers[Math.floor(Math.random() * availableWatchers.length)];
          const watchFocus = canAddWildcardWatcher ? "wildcard" : (canAddBenchWatcher ? "bench_depth" : "form");
          const initHeat = canAddWildcardWatcher
            ? Math.max(32, Math.min(48, Math.round(34 + Math.max(0, st.avgRating - 6.3) * 10)))
            : canAddBenchWatcher
              ? Math.max(30, Math.min(48, Math.round(32 + mvMln * 2.5)))
              : Math.max(32, Math.min(62, Math.round(watch.heat * 0.85)));
          watch.watchedClubs.push({
            clubId: picked.id,
            name: picked.name,
            country: picked.country,
            flag: picked.flag || "🌍",
            league: picked.league,
            tier: getForeignClubTier(picked),
            heat: initHeat,
            watchedMatches: 1,
            consecutivePoor: 0,
            watchStartedAt: nowIso,
            focus: watchFocus
          });
          watch.watchStartedAt = watch.watchStartedAt || nowIso;
        }
      }
    }

    __srvCtx.syncWatchSummary(watch);

    // 4. Проверка готовности каждого наблюдателя сделать официальное предложение (только при открытом трансферном окне)
    const activeLeagueRateBlocked = isFnl ? fnlLeagueRateBlocked : leagueRateBlocked;
    if (!transferWindowOpen || activeLeagueRateBlocked || !watch.watchedClubs.length) continue;

    const clubPendingCount = db2.foreignOffers.filter((o: any) => o.clubId === clubObj.id && o.status === "pending").length;
    if (clubPendingCount >= 1) continue;

    const clubSeasonAutoOffers = db2.foreignOffers.filter((o: any) =>
      o.clubId === clubObj.id && (!o.season || o.season === targetSeason) && o.isAuto !== false
    );
    const maxOffersClubSeason = isFnl ? __srvCtx.MAX_FOREIGN_OFFERS_PER_FNL_CLUB_SEASON : __srvCtx.MAX_FOREIGN_OFFERS_PER_RU_CLUB_SEASON;
    if (clubSeasonAutoOffers.length >= maxOffersClubSeason) continue;
    const lastRuClubMatchIdx = clubSeasonAutoOffers.reduce((mx: number, o: any) => Math.max(mx, Number(o.clubMatchIndex || 0)), -999);
    const clubMatchGap = isFnl ? __srvCtx.FOREIGN_FNL_CLUB_MATCH_GAP : __srvCtx.FOREIGN_RU_CLUB_MATCH_GAP;
    if (lastRuClubMatchIdx >= 0 && (clubDone - lastRuClubMatchIdx) < clubMatchGap) continue;

    const recentlyRejected = db2.foreignOffers.some((o: any) =>
      (o.pid === pid || o.playerId === pid) &&
      (o.status === "rejected" || o.status === "withdrawn") &&
      ((o.clubMatchIndex !== undefined && (clubDone - Number(o.clubMatchIndex)) < 6) ||
        new Date(o.respondedAt || o.date || 0).getTime() > recentRejectedCutoff)
    );
    if (recentlyRejected) continue;

    for (const wItem of watch.watchedClubs) {
      const watchedClub = __srvCtx.FOREIGN_CLUBS.find((c) => c.id === wItem.clubId);
      if (!watchedClub || !getForeignClubQuota(db2, watchedClub, targetSeason).eligible) continue;
      if (isFnl && !isForeignClubAllowedForFnl(watchedClub)) continue;
      const buyerTier = getForeignClubTier(watchedClub);
      const isBenchWatch = wItem.focus === "bench_depth";
      const isWildcardWatch = wItem.focus === "wildcard";

      if (isBenchWatch) {
        if (!st.isBenchTarget || clubDone < (isFnl ? 10 : 8)) continue;
        if (mvMln < (isFnl ? 0.35 : 1.5)) continue;
        if (wItem.watchedMatches < (isFnl ? 6 : 5) || Number(wItem.heat || 0) < (isFnl ? 78 : 74)) continue;
        const benchPriority = 40 + Math.min(18, mvMln * 3.0) + (age <= 24 ? 5 : 0) + Number(wItem.heat || 0) * 0.25;
        readyCandidates.push({
          pObj,
          clubObj,
          clubCtx,
          clubDone,
          mvMln,
          st: { ...st, isBenchTarget: true },
          watch,
          watcher: wItem,
          watchedClub,
          buyerTier,
          isBenchOffer: true,
          preferLoan: Math.random() < 0.48,
          priority: benchPriority
        });
        continue;
      }

      if (isWildcardWatch) {
        if (buyerTier !== "lower" && buyerTier !== "modest") continue;
        if (wItem.watchedMatches < (isFnl ? 5 : 4) || Number(wItem.heat || 0) < (isFnl ? 78 : 72)) continue;
        if (st.games < 2) continue;
        const wildcardPriority = 36 + st.avgRating * 4.5 + (age <= 24 ? 4 : 0) + Math.min(8, mvMln * 1.5) + Number(wItem.heat || 0) * 0.15;
        readyCandidates.push({
          pObj,
          clubObj,
          clubCtx,
          clubDone,
          mvMln,
          st,
          watch,
          watcher: wItem,
          watchedClub,
          buyerTier,
          isBenchOffer: false,
          isWildcardOffer: true,
          preferLoan: Math.random() < 0.28,
          priority: wildcardPriority
        });
        continue;
      }

      if (!didPlay || (!isUnrealPhenom && mRating < (isFnl ? 7.0 : 6.7))) continue;
      const minWatchCycles = isUnrealPhenom ? 2 : (isFnl ? 5 : buyerTier === "top" ? 5 : buyerTier === "mid" ? 4 : 3);
      if (Number(wItem.watchedMatches || 0) < minWatchCycles) continue;

      const tierMinGames = isUnrealPhenom
        ? 3
        : isFnl
          ? (age <= 22 ? 6 : 7)
          : buyerTier === "top"
            ? (age <= 21 ? 8 : 10)
            : buyerTier === "mid"
              ? (age <= 22 ? 6 : 7)
              : (age <= 22 ? 5 : 6);
      const minSeasonMinutes = isUnrealPhenom ? 180 : tierMinGames * 62;
      if (st.games < tierMinGames || st.minutes < minSeasonMinutes) continue;

      const tierHeatGate = isFnl ? 82 : (buyerTier === "top" ? 88 : buyerTier === "mid" ? 78 : 72);
      const ratingBar = buyerTier === "top" ? (isDef || isGk ? 7.30 : 7.38) : buyerTier === "mid" ? (isDef || isGk ? 7.08 : 7.15) : (isDef || isGk ? 6.90 : 6.95);
      const strongSeasonRating = st.avgRating >= ratingBar;
      const strongLast5Form = st.games >= 5 && st.last5AvgRating >= (buyerTier === "top" ? 7.35 : buyerTier === "mid" ? 7.15 : 7.0) && st.last5StrongCount >= 3;
      const strongOutput = isGk
        ? (st.cleanSheets >= (buyerTier === "top" ? 5 : 3) || (st.saves / Math.max(1, st.games)) >= 3.2) && st.avgRating >= 6.85
        : (gaSeason >= (buyerTier === "top" ? 8 : 5) && st.avgRating >= 6.75);
      const highValueStandout = mvMln >= (buyerTier === "top" ? 7.5 : 3.5) && st.avgRating >= 6.95 && st.games >= tierMinGames;
      const youngBreakout = age <= 22 && mvMln >= (isFnl ? 0.35 : 2.0) && st.avgRating >= (buyerTier === "top" ? 7.25 : 7.00) && st.games >= tierMinGames;

      if (!(isUnrealPhenom || strongSeasonRating || strongLast5Form || strongOutput || highValueStandout || youngBreakout)) continue;
      if (Number(wItem.heat || watch.heat || 0) < tierHeatGate) continue;

      const rankBonus = clubCtx.isTopContender ? 14 : clubCtx.isUpperHalf ? 4 : -8;
      const mvBonus = Math.min(28, mvMln * 2.2);
      const seasonPriority =
        st.avgRating * 12 +
        Math.max(0, st.last5AvgRating - 6.5) * 8 +
        st.goals * 3.5 +
        st.assists * 3.5 +
        (isGk ? st.cleanSheets * 2.8 + st.saves * 0.25 : 0) +
        st.last5StrongCount * 3.0 +
        Number(wItem.heat || 0) * 0.25 +
        (age <= 22 ? 5 : 0) +
        mvBonus +
        rankBonus;

      readyCandidates.push({
        pObj,
        clubObj,
        clubCtx,
        clubDone,
        mvMln,
        st,
        watch,
        watcher: wItem,
        watchedClub,
        buyerTier,
        isBenchOffer: false,
        preferLoan: buyerTier === "lower" || buyerTier === "modest" ? (mvMln < 2.2 && Math.random() < 0.22) : (age <= 21 && mvMln < 3.5 && Math.random() < 0.16),
        priority: seasonPriority
      });
    }
  }

  if (!transferWindowOpen || !readyCandidates.length) return [];
  readyCandidates.sort((a, b) => b.priority - a.priority);

  const createdOffers: any[] = [];
  const usedPids = new Set<string>();
  const usedBuyerIds = new Set<string>();
  let createdFnlCount = 0;
  let createdNonFnlCount = 0;

  for (const cand of readyCandidates) {
    const isCandFnl = !!cand.clubCtx?.isFnl;
    if (isCandFnl && (fnlLeagueRateBlocked || createdFnlCount >= 1)) continue;
    if (!isCandFnl && (leagueRateBlocked || createdNonFnlCount >= 1)) continue;
    if (createdOffers.length >= 1) break;
    if (usedPids.has(cand.pObj.id) || usedBuyerIds.has(cand.watchedClub.id)) continue;
    if (!getForeignClubQuota(db2, cand.watchedClub, targetSeason).eligible) continue;

    const wHeat = Number(cand.watcher?.heat || cand.watch?.heat || 60);
    const gaTotal = Number(cand.st?.goals || 0) + Number(cand.st?.assists || 0);
    const mvCand = Number(cand.mvMln || 0);
    const rankMult = cand.clubCtx?.isTopContender ? 1.25 : cand.clubCtx?.isUpperHalf ? 1.0 : 0.65;
    const mvMult = mvCand >= 8 ? 1.25 : mvCand >= 4 ? 1.10 : mvCand >= 1.5 ? 0.90 : 0.65;
    const statsMult = gaTotal >= 7 ? 1.25 : gaTotal >= 5 ? 1.10 : 1.0;

    let baseProb = isCandFnl
      ? (cand.isWildcardOffer ? 0.015 : cand.isBenchOffer ? 0.015 : (wHeat >= 88 ? 0.04 : 0.025))
      : cand.isWildcardOffer
        ? 0.035
        : cand.isBenchOffer
          ? (wHeat >= 84 ? 0.08 : 0.05)
          : cand.buyerTier === "top"
            ? (wHeat >= 92 ? 0.11 : 0.07)
            : cand.buyerTier === "mid"
              ? (wHeat >= 86 ? 0.12 : 0.08)
              : (wHeat >= 78 ? 0.10 : 0.06);
    if (!isCandFnl && !cand.isBenchOffer && !cand.isWildcardOffer) {
      baseProb = Math.min(0.22, baseProb * rankMult * mvMult * statsMult);
    }
    if (Math.random() > baseProb) continue;

    const summary = __srvCtx.formatSeasonSummaryText(cand.pObj, cand.st);
    const triggerReason = cand.isWildcardOffer
      ? `Точечный запрос по игроку ротации/рабочего профиля (${cand.clubCtx.rank}-е место ${String(cand.clubCtx.comp || "rpl").toUpperCase()}): ${summary}`
      : cand.isBenchOffer
        ? `Усиление со скамейки / игровая практика (${cand.clubCtx.rank}-е место ${String(cand.clubCtx.comp || "rpl").toUpperCase()}): ${summary}`
        : `Сезонная форма (${cand.clubCtx.rank}-е место ${String(cand.clubCtx.comp || "rpl").toUpperCase()}): ${summary}`;
    let offer: any = null;
    try {
      offer = await createForeignOfferWithAI({
        player: cand.pObj,
        club: cand.clubObj,
        db2,
        clubCtx: cand.clubCtx,
        seasonStats: cand.st,
        preferLoan: cand.preferLoan,
        preferredType: cand.preferLoan ? "loan" : "transfer",
        preferredBuyerId: cand.watchedClub.id,
        triggerReason,
        performanceReason: cand.isWildcardOffer
          ? `Клуб «${cand.watchedClub.name}» вышел с точечным предложением по ${cand.pObj.name} (${summary}).`
          : cand.isBenchOffer
            ? `Интерес «${cand.watchedClub.name}» к резервисту ${cand.pObj.name} (${summary}).`
            : `Наблюдение «${cand.watchedClub.name}» за ${cand.pObj.name} (${cand.st.games} игр, ${summary}).`
      });
    } catch (err: any) {
      console.warn("checkForeignInterestAfterMatch skipped offer:", err?.message || err);
      continue;
    }
    offer.autoRoundKey = roundKey;
    offer.isAuto = true;
    offer.autoLeagueMatchIndex = isCandFnl ? fnlDone : leagueDone;
    offer.clubMatchIndex = cand.clubDone;

    // Убираем из списка наблюдателей только этот клуб, остальные (если следят за игроком) остаются!
    cand.watch.watchedClubs = __srvCtx.normalizeWatchClubs(cand.watch).filter((x: any) => x.clubId !== cand.watchedClub.id);
    if (!cand.watch.watchedClubs.length) {
      cand.watch.heat = 10;
    }
    __srvCtx.syncWatchSummary(cand.watch);

    db2.foreignOffers.push(offer);
    db2.transfers.push({
      id: "tr_" + offer.id,
      pid: offer.pid,
      playerName: offer.playerName,
      pos: offer.pos,
      from: cand.clubObj.id,
      fromName: cand.clubObj.name,
      to: null,
      toName: offer.buyerClub,
      isForeign: true,
      buyerCountry: offer.buyerCountry,
      buyerFlag: offer.buyerFlag,
      type: offer.type,
      ...(offer.type === "loan" ? {
        transferType: offer.transferType,
        loanDuration: offer.loanDuration,
        loanDurationLabel: offer.loanDurationLabel,
        loanUntil: offer.loanUntil,
        loanUntilText: offer.loanUntilText,
        loanTerm: offer.loanTerm
      } : {}),
      fee: offer.fee,
      feeAmount: offer.feeAmount,
      date: offer.date.slice(0, 10),
      status: "pending",
      clubApproval: "pending",
      adminApproval: "approved",
      note: offer.scoutReport,
      foreignOfferId: offer.id
    });
    createdOffers.push(offer);
    if (isCandFnl) createdFnlCount++;
    else createdNonFnlCount++;
    usedPids.add(cand.pObj.id);
    usedBuyerIds.add(cand.watchedClub.id);
  }

  return createdOffers;
}
function executeForeignOfferTransfer(db2: any, offer: any, opts?: { comment?: string }) {
  const comment = opts?.comment;
  const nowIso = (/* @__PURE__ */ new Date()).toISOString();
  if (!Array.isArray(db2.transfers)) db2.transfers = [];
  const linkedTransfer = db2.transfers.find((t: any) => t.foreignOfferId === offer.id || t.id === "tr_" + offer.id);

  const pid = offer.pid || offer.playerId;
  const p = (db2.players || []).find((x: any) => x.id === pid);
  const seller = (db2.teams || []).find((x: any) => x.id === offer.clubId);
  if (!p) throw new Error("Игрок не найден в базе");
  if (!seller) throw new Error("Клуб-продавец не найден");
  if (p.teamId !== seller.id) {
    throw new Error(`Игрок ${p.name} уже не числится в составе «${seller.name}»`);
  }

  const feeAmt = offer.feeAmount !== void 0 && offer.feeAmount !== null && Number.isFinite(Number(offer.feeAmount))
    ? Number(offer.feeAmount)
    : offer.feeNum && Number(offer.feeNum) >= 1000
      ? Number(offer.feeNum) / 1e6
      : parseFeeAmount(offer.fee);
  const feeEuros = Math.round(Math.max(0, feeAmt) * 1e6);

  if (typeof __srvCtx.removePlayerFromClubUsage === "function") {
    __srvCtx.removePlayerFromClubUsage(seller.id, p.id);
  }
  const loanMeta = offer.type === "loan" ? __srvCtx.resolveForeignLoanMeta(offer) : null;
  if (offer.type === "loan") {
    p.loanFromId = seller.id;
    p.loanFromName = seller.name;
    p.loanFrom = seller.name;
    p.loanIsForeign = true;
    p.teamId = null;
    p.abroadClub = offer.buyerClub;
    p.abroadCountry = offer.buyerCountry;
    if (loanMeta) {
      p.loanUntil = loanMeta.loanUntil;
      p.loanTerm = loanMeta.loanTerm;
      offer.loanUntil = loanMeta.loanUntil;
      offer.loanUntilText = loanMeta.loanUntilText;
      offer.loanDuration = loanMeta.code;
      offer.loanDurationLabel = loanMeta.loanDurationLabel;
      offer.loanTerm = loanMeta.loanTerm;
      offer.transferType = offer.transferType || loanMeta.transferType;
    }
  } else {
    p.teamId = null;
    p.formerClub = seller.name;
    p.abroadClub = offer.buyerClub;
    p.abroadCountry = offer.buyerCountry;
    delete p.loanFromId;
    delete p.loanFromName;
    delete p.loanFrom;
    delete p.loanIsForeign;
    delete p.loanUntil;
    delete p.loanTerm;
  }

  let sellOnPayout = 0;
  let sellOnClubObj = null;
  if (feeEuros > 0 && p.sellOnPercent && Number(p.sellOnPercent) > 0 && p.sellOnClubId && p.sellOnClubId !== seller.id) {
    sellOnClubObj = (db2.teams || []).find((x: any) => x.id === p.sellOnClubId) || null;
    if (sellOnClubObj) {
      sellOnPayout = Math.round(feeEuros * (Number(p.sellOnPercent) / 100));
    }
  }
  const netSellerIncome = Math.max(0, feeEuros - sellOnPayout);

  if (!Array.isArray(db2.budgetHistory)) db2.budgetHistory = [];
  if (netSellerIncome > 0) {
    const prevBudget = seller.budget || 0;
    seller.budget = prevBudget + netSellerIncome;
    db2.budgetHistory.push({
      id: typeof __srvCtx.uid === "function" ? __srvCtx.uid() : `bh_${Date.now()}`,
      teamId: seller.id,
      teamName: seller.name,
      amount: netSellerIncome,
      prevBudget,
      newBudget: seller.budget,
      type: offer.type === "loan" ? "foreign_loan" : "foreign_sale",
      typeLabel: offer.type === "loan" ? "Аренда за рубеж" : "Трансфер за рубеж",
      description: `${offer.type === "loan" ? `Аренда${loanMeta ? ` (${loanMeta.loanDurationLabel}, до ${loanMeta.loanUntilText})` : ""}` : "Продажа"} за рубеж: ${p.name} в «${offer.buyerClub}» (${offer.buyerCountry}) (+€${netSellerIncome.toLocaleString("ru-RU")}${sellOnPayout > 0 && sellOnClubObj ? `, sell-on ${p.sellOnPercent}% в «${sellOnClubObj.name}»: -€${sellOnPayout.toLocaleString("ru-RU")}` : ""})`,
      date: nowIso,
      byAdmin: false
    });
  }
  if (sellOnPayout > 0 && sellOnClubObj) {
    const prevSoc = sellOnClubObj.budget || 0;
    sellOnClubObj.budget = prevSoc + sellOnPayout;
    db2.budgetHistory.push({
      id: typeof __srvCtx.uid === "function" ? __srvCtx.uid() : `bh_so_${Date.now()}`,
      teamId: sellOnClubObj.id,
      teamName: sellOnClubObj.name,
      amount: sellOnPayout,
      prevBudget: prevSoc,
      newBudget: sellOnClubObj.budget,
      type: "sell_on_clause",
      typeLabel: "Выплата по Sell-on clause",
      description: `Пункт о перепродаже (${p.sellOnPercent}%): продажа ${p.name} из «${seller.name}» в «${offer.buyerClub}» (+€${sellOnPayout.toLocaleString("ru-RU")})`,
      date: nowIso,
      byAdmin: false
    });
  }

  offer.status = "accepted";
  offer.respondedAt = offer.respondedAt || nowIso;
  offer.executedAt = nowIso;
  delete offer.scheduledForNextWindow;
  offer.feeAmount = feeAmt;
  if (comment) offer.comment = String(comment).slice(0, 300);

  let foreignTrRecord = linkedTransfer;
  if (linkedTransfer) {
    linkedTransfer.status = "approved";
    linkedTransfer.clubApproval = "approved";
    linkedTransfer.adminApproval = "approved";
    linkedTransfer.executedAt = nowIso;
    delete linkedTransfer.scheduledForNextWindow;
    linkedTransfer.at = Date.now();
    linkedTransfer.date = nowIso.slice(0, 10);
    linkedTransfer.fee = offer.fee;
    linkedTransfer.feeAmount = feeAmt;
    if (loanMeta) {
      linkedTransfer.transferType = loanMeta.transferType;
      linkedTransfer.loanDuration = loanMeta.code;
      linkedTransfer.loanDurationLabel = loanMeta.loanDurationLabel;
      linkedTransfer.loanUntil = loanMeta.loanUntil;
      linkedTransfer.loanUntilText = loanMeta.loanUntilText;
      linkedTransfer.loanTerm = loanMeta.loanTerm;
    }
  } else {
    foreignTrRecord = {
      id: "tr_" + offer.id,
      pid: p.id,
      playerName: p.name,
      pos: p.pos || offer.pos || "ЦП",
      from: seller.id,
      fromName: seller.name,
      to: null,
      toName: offer.buyerClub,
      isForeign: true,
      buyerCountry: offer.buyerCountry,
      buyerFlag: offer.buyerFlag || "🌍",
      type: offer.type || "transfer",
      ...(loanMeta ? {
        transferType: loanMeta.transferType,
        loanDuration: loanMeta.code,
        loanDurationLabel: loanMeta.loanDurationLabel,
        loanUntil: loanMeta.loanUntil,
        loanUntilText: loanMeta.loanUntilText,
        loanTerm: loanMeta.loanTerm
      } : {}),
      fee: offer.fee,
      feeAmount: feeAmt,
      date: nowIso.slice(0, 10),
      at: Date.now(),
      status: "approved",
      clubApproval: "approved",
      adminApproval: "approved",
      executedAt: nowIso,
      note: offer.scoutReport,
      foreignOfferId: offer.id
    };
    db2.transfers.push(foreignTrRecord);
  }
  const foreignComment = typeof ensureTransferComment === "function" ? ensureTransferComment(foreignTrRecord, p) : "";

  if (typeof __srvCtx.tgComp === "function") {
    const commentLine = foreignComment ? `\n💬 <i>${__srvCtx.esc(foreignComment)}</i>` : "";
    const loanDetail = offer.type === "loan"
      ? `аренда${loanMeta ? ` ${loanMeta.loanDurationLabel} до ${loanMeta.loanUntilText}` : ""}`
      : "выкуп";
    __srvCtx.tgComp("matchtv", `✈️ <b>Трансфер за рубеж оформлен!</b>\n${__srvCtx.esc(p.name)} покидает «${__srvCtx.esc(seller.name)}» и переходит в «${__srvCtx.esc(offer.buyerClub)}» (${__srvCtx.esc(offer.buyerCountry)}) (${__srvCtx.esc(loanDetail)} за <b>${__srvCtx.esc(offer.fee)}</b>).${commentLine}`, { ruleKey: "transfersAndNews", kind: "transfer", onlyMatchTv: true });
  }

  return { ok: true, status: "accepted", executed: true, offer, netIncome: netSellerIncome, newBudget: seller.budget, comment: foreignComment };
}
function respondToForeignOffer(db2: any, offerId: string, action: string, tid?: string, comment?: string) {
  if (!db2 || !Array.isArray(db2.foreignOffers)) {
    throw new Error("База зарубежных предложений недоступна");
  }
  const offer = db2.foreignOffers.find((o: any) => o.id === offerId);
  if (!offer) throw new Error("Зарубежное предложение не найдено");
  if (tid && offer.clubId && offer.clubId !== tid) {
    throw new Error("Предложение адресовано другому клубу");
  }
  const allowRejectScheduled = action === "reject" && offer.status === "scheduled" && !tid;
  if (offer.status !== "pending" && !allowRejectScheduled) {
    throw new Error("По этому предложению уже принято решение");
  }
  if (action !== "accept" && action !== "reject") {
    throw new Error("Неизвестное действие по зарубежному предложению");
  }

  const nowIso = (/* @__PURE__ */ new Date()).toISOString();
  if (!Array.isArray(db2.transfers)) db2.transfers = [];
  const linkedTransfer = db2.transfers.find((t: any) => t.foreignOfferId === offer.id || t.id === "tr_" + offer.id);

  if (action === "reject") {
    offer.status = "rejected";
    offer.respondedAt = nowIso;
    delete offer.scheduledForNextWindow;
    if (offer.clubId) {
      const season = offer.season || db2?.settings?.season || (typeof __srvCtx.S === "function" ? __srvCtx.S() : "2026/27");
      offer.clubMatchIndex = __srvCtx.getSeasonMatchCounts(db2, season, offer.clubId).clubDone;
    }
    if (comment) offer.comment = String(comment).slice(0, 300);
    if (linkedTransfer) {
      linkedTransfer.status = "rejected";
      linkedTransfer.clubApproval = "rejected";
      linkedTransfer.rejectedAt = nowIso;
      delete linkedTransfer.scheduledForNextWindow;
      if (comment) linkedTransfer.rejectReason = String(comment).slice(0, 300);
    }
    return { ok: true, status: "rejected", offer };
  }

  const pid = offer.pid || offer.playerId;
  const p = (db2.players || []).find((x: any) => x.id === pid);
  const seller = (db2.teams || []).find((x: any) => x.id === offer.clubId);
  if (!p) throw new Error("Игрок не найден в базе");
  if (!seller) throw new Error("Клуб-продавец не найден");
  if (p.teamId !== seller.id) {
    throw new Error(`Игрок ${p.name} уже не числится в составе «${seller.name}»`);
  }

  const twOpen = typeof db2?.settings?.transferWindow?.isOpen === "boolean"
    ? db2.settings.transferWindow.isOpen
    : true;
  if (!twOpen) {
    const feeAmt = offer.feeAmount !== void 0 && offer.feeAmount !== null && Number.isFinite(Number(offer.feeAmount))
      ? Number(offer.feeAmount)
      : offer.feeNum && Number(offer.feeNum) >= 1000
        ? Number(offer.feeNum) / 1e6
        : parseFeeAmount(offer.fee);
    const loanMeta = offer.type === "loan" ? __srvCtx.resolveForeignLoanMeta(offer) : null;
    offer.status = "scheduled";
    offer.respondedAt = nowIso;
    offer.agreedAt = nowIso;
    offer.scheduledForNextWindow = true;
    offer.feeAmount = feeAmt;
    if (comment) offer.comment = String(comment).slice(0, 300);
    if (linkedTransfer) {
      linkedTransfer.status = "scheduled";
      linkedTransfer.clubApproval = "approved";
      linkedTransfer.adminApproval = "approved";
      linkedTransfer.agreedAt = nowIso;
      linkedTransfer.scheduledForNextWindow = true;
      linkedTransfer.fee = offer.fee;
      linkedTransfer.feeAmount = feeAmt;
      if (loanMeta) {
        linkedTransfer.transferType = loanMeta.transferType;
        linkedTransfer.loanDuration = loanMeta.code;
        linkedTransfer.loanDurationLabel = loanMeta.loanDurationLabel;
        linkedTransfer.loanUntil = loanMeta.loanUntil;
        linkedTransfer.loanUntilText = loanMeta.loanUntilText;
        linkedTransfer.loanTerm = loanMeta.loanTerm;
      }
    } else {
      db2.transfers.push({
        id: "tr_" + offer.id,
        pid: p.id,
        playerName: p.name,
        pos: p.pos || offer.pos || "ЦП",
        from: seller.id,
        fromName: seller.name,
        to: null,
        toName: offer.buyerClub,
        isForeign: true,
        buyerCountry: offer.buyerCountry,
        buyerFlag: offer.buyerFlag || "🌍",
        type: offer.type || "transfer",
        ...(loanMeta ? {
          transferType: loanMeta.transferType,
          loanDuration: loanMeta.code,
          loanDurationLabel: loanMeta.loanDurationLabel,
          loanUntil: loanMeta.loanUntil,
          loanUntilText: loanMeta.loanUntilText,
          loanTerm: loanMeta.loanTerm
        } : {}),
        fee: offer.fee,
        feeAmount: feeAmt,
        date: nowIso.slice(0, 10),
        at: Date.now(),
        status: "scheduled",
        clubApproval: "approved",
        adminApproval: "approved",
        agreedAt: nowIso,
        scheduledForNextWindow: true,
        note: offer.scoutReport,
        foreignOfferId: offer.id
      });
    }
    return {
      ok: true,
      status: "scheduled",
      scheduled: true,
      executed: false,
      offer,
      message: `Сделка по игроку ${p.name} в «${offer.buyerClub}» согласована! Так как трансферное окно закрыто, переход и зачисление средств состоятся при открытии следующего ТО.`
    };
  }

  return executeForeignOfferTransfer(db2, offer, { comment });
}
function getTransferWindowState() {
  if (!__srvCtx.db.settings.transferWindow || typeof __srvCtx.db.settings.transferWindow !== "object") {
    __srvCtx.db.settings.transferWindow = { isOpen: true, closedAtRound: null, closedAtSeason: null, graceRounds: 2, windowSeq: 1, windowId: `${__srvCtx.S()}_w1` };
  }
  const tw = __srvCtx.db.settings.transferWindow;
  const season = __srvCtx.S();
  if (!tw.windowSeq) tw.windowSeq = 1;
  if (!tw.windowId) tw.windowId = `${season}_w${tw.windowSeq}`;
  const graceRounds = Math.max(1, Number(tw.graceRounds ?? 2) || 2);
  const currentRound = __srvCtx.getCurrentRplRound(season);
  if (tw.isOpen) {
    return {
      isOpen: true,
      canEdit: true,
      inGracePeriod: false,
      currentRound,
      closedAtRound: null,
      closedAtSeason: null,
      graceRounds,
      graceRoundsLeft: graceRounds,
      roundsAfterClose: 0,
      windowSeq: tw.windowSeq,
      windowId: tw.windowId,
      label: "Трансферное окно открыто",
      reason: "Трансферное окно открыто — заявку на сезон можно изменять и подавать."
    };
  }
  const sameSeason = !tw.closedAtSeason || tw.closedAtSeason === season;
  const closedAt = tw.closedAtRound != null ? Number(tw.closedAtRound) : 0;
  const roundsAfterClose = Math.max(0, currentRound - closedAt);
  const inGrace = sameSeason && roundsAfterClose <= graceRounds;
  const graceRoundsLeft = inGrace ? Math.max(0, graceRounds - roundsAfterClose) : 0;
  if (inGrace) {
    return {
      isOpen: false,
      canEdit: true,
      inGracePeriod: true,
      currentRound,
      closedAtRound: closedAt,
      closedAtSeason: tw.closedAtSeason || season,
      graceRounds,
      graceRoundsLeft,
      roundsAfterClose,
      windowSeq: tw.windowSeq,
      windowId: tw.windowId,
      label: `Окно закрыто · льгота (пройдено туров: ${roundsAfterClose} из ${graceRounds})`,
      reason: `Трансферное окно закрыто после ${closedAt}-го тура, но менять заявку можно ещё в течение ${graceRounds} туров после закрытия (осталось дозаявок по турам: ${graceRoundsLeft}).`
    };
  }
  return {
    isOpen: false,
    canEdit: false,
    inGracePeriod: false,
    currentRound,
    closedAtRound: closedAt,
    closedAtSeason: tw.closedAtSeason || season,
    graceRounds,
    graceRoundsLeft: 0,
    roundsAfterClose,
    windowSeq: tw.windowSeq,
    windowId: tw.windowId,
    label: "Заявка закрыта",
    reason: `Трансферное окно закрыто (тур ${closedAt}), и льготный период в ${graceRounds} тура уже прошёл (текущий тур: ${currentRound}). Редактирование откроется в следующее трансферное окно.`
  };
}
function isTransferWindowOpen() {
  if (!__srvCtx.db.settings?.transferWindow || typeof __srvCtx.db.settings.transferWindow !== "object") return true;
  return !!__srvCtx.db.settings.transferWindow.isOpen;
}
function normalizeLoanUntil(raw: any): string | null {
  const s = String(raw || "").trim();
  if (!s) return null;
  let iso = "";
  let m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) {
    iso = `${m[1]}-${m[2]}-${m[3]}`;
  } else {
    m = s.match(/^(\d{2})\.(\d{2})\.(\d{4})$/);
    if (m) iso = `${m[3]}-${m[2]}-${m[1]}`;
  }
  if (!iso) return null;
  const yr = +iso.slice(0, 4);
  const mo = +iso.slice(5, 7);
  const dy = +iso.slice(8, 10);
  if (yr < 1990 || yr > 2100 || mo < 1 || mo > 12 || dy < 1 || dy > 31) return null;
  const check = new Date(Date.UTC(yr, mo - 1, dy));
  if (check.getUTCFullYear() !== yr || check.getUTCMonth() + 1 !== mo || check.getUTCDate() !== dy) return null;
  return iso;
}
function computeLoanUntil(opts: { transferType?: any; loanUntil?: any; note?: any; season?: any; baseDate?: any } = {}): string {
  const explicit = normalizeLoanUntil(opts.loanUntil);
  if (explicit) return explicit;
  const seasonStr = String(opts.season || __srvCtx.S() || "");
  const base = normalizeLoanUntil(opts.baseDate) || __srvCtx.getCurrentGameDate(seasonStr || __srvCtx.S());
  const baseYr = +base.slice(0, 4);
  const baseMo = +base.slice(5, 7);
  const effectiveSeason = seasonStr || `${baseMo >= 6 ? baseYr : baseYr - 1}/${String((baseMo >= 6 ? baseYr : baseYr - 1) + 1).slice(-2)}`;
  const sm = effectiveSeason.match(/^(\d{4})/);
  const startYr = sm ? +sm[1] : (baseMo >= 6 ? baseYr : baseYr - 1);
  const endYr = startYr + 1;
  const tt = String(opts.transferType || "").toLowerCase();
  const note = String(opts.note || "").toLowerCase();
  if (tt === "loan_2" || /\b2\s*(?:год|лет|г\.)/.test(note)) {
    return `${endYr + 1}-06-30`;
  }
  if (tt === "loan_1.5" || /1[.,]5\s*(?:год|г\.)/.test(note)) {
    if (base >= `${endYr}-05-15`) return `${endYr + 1}-12-31`;
    return baseMo >= 6 ? `${endYr}-12-31` : `${endYr + 1}-06-30`;
  }
  if (tt === "loan_0.5" || /0[.,]5\s*(?:год|г\.)|полгода/.test(note)) {
    if (baseMo >= 6 && baseMo <= 11) return `${startYr}-12-31`;
    if (base >= `${endYr}-05-15`) return `${endYr}-12-31`;
    return baseMo === 12 ? `${baseYr + 1}-06-30` : `${endYr}-06-30`;
  }
  if (base >= `${endYr}-05-15`) return `${endYr + 1}-06-30`;
  return `${endYr}-06-30`;
}
function parseFeeAmount(feeStr) {
  if (typeof feeStr === "number") {
    if (!Number.isFinite(feeStr) || feeStr <= 0) return 0;
    const val = feeStr >= 1000 ? feeStr / 1e6 : feeStr;
    return Math.round(val * 1e6) / 1e6;
  }
  let s = String(feeStr || "").trim();
  if (!s) return 0;
  s = s.replace(/(\d)[\s\u00A0_]+(?=\d)/g, "$1");
  if (/^\D*\d{1,3}(?:,\d{3})+(?:\.\d+)?\D*$/.test(s)) {
    s = s.replace(/,/g, "");
  } else if (/^\D*\d{1,3}(?:\.\d{3})+(?:,\d+)?\D*$/.test(s)) {
    s = s.replace(/\./g, "");
  }
  const numMatch = s.match(/([0-9]+(?:[.,][0-9]+)?)/);
  if (!numMatch) return 0;
  let val = parseFloat(numMatch[1].replace(",", "."));
  if (!Number.isFinite(val) || val <= 0) return 0;
  const hasMlrd = /млрд|\bbn\b|(?:\d|\s)[bб](?=[\s.,€$₽]|$)/i.test(s);
  const hasMln = /млн|\bmln\b|\bmio\b|(?:\d|\s)[mм](?=[\s.,€$₽]|$)/i.test(s);
  const hasK = /тыс|(?:\d|\s)[kк](?=[\s.,€$₽]|$)/i.test(s);
  if (hasMlrd) {
    val = val * 1e3;
  } else if (hasK && !hasMln) {
    val = val / 1e3;
  } else if (!hasMln && val >= 1000) {
    val = val / 1e6;
  }
  if (/₽|руб/i.test(s)) {
    val = val / 100;
  }
  return Math.max(0, Math.round(val * 1e6) / 1e6);
}
function resolveSafeFeeAmount(obj) {
  const parsed = parseFeeAmount(obj?.fee);
  if (obj?.feeAmount !== void 0 && obj?.feeAmount !== null) {
    const raw = Number(obj.feeAmount);
    if (Number.isFinite(raw)) {
      if (raw >= 1000) return parsed > 0 && parsed < 1000 ? parsed : Math.round((raw / 1e6) * 1e6) / 1e6;
      return raw;
    }
  }
  return parsed;
}
function rejectCompetingPendingDealsForTransfer(t, buyerName) {
  for (const other of __srvCtx.db.transfers || []) {
    if (other.id !== t.id && other.pid === t.pid && other.status === "pending") {
      other.status = "rejected";
      other.rejectReason = `\u0418\u0433\u0440\u043E\u043A/\u043A\u043B\u0443\u0431 \u0432\u044B\u0431\u0440\u0430\u043B \u043F\u0440\u0435\u0434\u043B\u043E\u0436\u0435\u043D\u0438\u0435 \xAB${buyerName}\xBB (${t.fee || "\u0441\u043E\u0433\u043B\u0430\u0441\u043E\u0432\u0430\u043D\u043E"})`;
    }
  }
  const p = __srvCtx.player(t.pid);
  const pClean = ((p?.name || t.playerName || "")).trim().toLowerCase();
  if (pClean) {
    for (const req of __srvCtx.db.transferRequests || []) {
      if (req.status === "pending" && (req.playerName || "").trim().toLowerCase() === pClean) {
        req.status = "rejected";
        req.rejectReason = `\u0418\u0433\u0440\u043E\u043A \u0443\u0436\u0435 \u0441\u043E\u0433\u043B\u0430\u0441\u043E\u0432\u0430\u043B \u043F\u0435\u0440\u0435\u0445\u043E\u0434 \u0432 \xAB${buyerName}\xBB`;
      }
    }
  }
}
function executeTransferIfBothApproved(t) {
  if (t.status === "approved") return true;
  const needClub2 = !!t.isRplToRpl;
  const clubOk = !needClub2 || t.clubApproval === "approved";
  const adminOk = t.adminApproval === "approved";
  if (clubOk && adminOk) {
    const buyer = __srvCtx.team(t.to);
    const buyerName = buyer?.name || t.toName || "\u043A\u043B\u0443\u0431";
    const nowIso = (/* @__PURE__ */ new Date()).toISOString();
    if (!isTransferWindowOpen()) {
      t.status = "scheduled";
      t.scheduledForNextWindow = true;
      t.agreedAt = t.agreedAt || nowIso;
      rejectCompetingPendingDealsForTransfer(t, buyerName);
      return false;
    }
    const p = __srvCtx.player(t.pid);
    if (t.type === "free_agent" && p?.teamId && p.teamId !== t.to) {
      t.status = "rejected";
      t.adminApproval = "rejected";
      t.rejectReason = `\u0418\u0433\u0440\u043E\u043A \u0443\u0436\u0435 \u043F\u043E\u0434\u043F\u0438\u0441\u0430\u043D \u043A\u043B\u0443\u0431\u043E\u043C \xAB${__srvCtx.tn(p.teamId)}\xBB`;
      delete t.scheduledForNextWindow;
      return false;
    }
    t.status = "approved";
    t.executedAt = nowIso;
    t.date = nowIso.slice(0, 10);
    t.at = Date.now();
    delete t.scheduledForNextWindow;
    if (p) {
      if (t.from) {
        __srvCtx.removePlayerFromClubUsage(t.from, p.id);
      }
      if (p.teamId && p.teamId !== t.to && p.teamId !== t.from) {
        __srvCtx.removePlayerFromClubUsage(p.teamId, p.id);
      }
      p.teamId = t.to;
      __srvCtx.resetPlayerMoraleOnTransfer(__srvCtx.db, p.id);
      delete p.formerClub;
      delete p.releasedAt;
      if (t.type !== "free_agent" || t.registerOnApprove) {
        __srvCtx.tryAutoRegisterPlayer(t.to, p);
      }
      const isMandatoryBuyout = !!(t.mandatoryBuyoutOnRplRetention || t.mandatoryBuyout || t.type === "loan_mandatory_rpl");
      const loanCond = t.loanCondition || (isMandatoryBuyout ? "\u0421\u043E\u0445\u0440\u0430\u043D\u0435\u043D\u0438\u0435 \u043F\u0440\u043E\u043F\u0438\u0441\u043A\u0438 \u0432 \u0420\u041F\u041B" : null);
      if (t.type === "loan" || isMandatoryBuyout) {
        const resolvedUntil = normalizeLoanUntil(t.loanUntil) || computeLoanUntil({
          transferType: t.transferType || t.type,
          note: t.note,
          baseDate: normalizeLoanUntil(t.gameDate) || __srvCtx.getCurrentGameDate()
        });
        p.loanFrom = t.fromName || (t.from ? __srvCtx.tn(t.from) : "\u041A\u043B\u0443\u0431");
        p.loanFromId = t.from || null;
        p.loanUntil = resolvedUntil;
        p.loanTerm = t.note || (isMandatoryBuyout ? `\u0410\u0440\u0435\u043D\u0434\u0430 \u0441 \u043E\u0431\u044F\u0437\u0430\u0442\u0435\u043B\u044C\u043D\u044B\u043C \u0432\u044B\u043A\u0443\u043F\u043E\u043C (${t.buyoutFee || "\u20AC8.0M"})${loanCond ? ` \u043F\u0440\u0438 \u0443\u0441\u043B\u043E\u0432\u0438\u0438: \xAB${loanCond}\xBB` : ""}` : "\u0410\u0440\u0435\u043D\u0434\u0430");
        if (isMandatoryBuyout) {
          p.mandatoryBuyoutOnRplRetention = true;
          p.mandatoryBuyout = true;
          p.buyoutFee = t.buyoutFee || t.fee || "\u20AC8.0M";
          p.loanCondition = loanCond || "\u041E\u0431\u044F\u0437\u0430\u0442\u0435\u043B\u044C\u043D\u044B\u0439 \u0432\u044B\u043A\u0443\u043F \u043A\u043E\u043D\u0442\u0440\u0430\u043A\u0442\u0430";
        }
      } else {
        delete p.loanFrom;
        delete p.loanFromId;
        delete p.loanTerm;
        delete p.loanUntil;
        delete p.mandatoryBuyoutOnRplRetention;
        delete p.mandatoryBuyout;
        delete p.buyoutFee;
        delete p.loanCondition;
      }
      let pSwap = null;
      if (t.type === "exchange" && t.exchangePid) {
        pSwap = __srvCtx.player(t.exchangePid);
        if (pSwap) {
          if (t.to) {
            __srvCtx.removePlayerFromClubUsage(t.to, pSwap.id);
          }
          if (pSwap.teamId && pSwap.teamId !== t.from && pSwap.teamId !== t.to) {
            __srvCtx.removePlayerFromClubUsage(pSwap.teamId, pSwap.id);
          }
          pSwap.teamId = t.from;
          __srvCtx.resetPlayerMoraleOnTransfer(__srvCtx.db, pSwap.id);
          delete pSwap.formerClub;
          delete pSwap.releasedAt;
          __srvCtx.tryAutoRegisterPlayer(t.from, pSwap);
        }
      }
      const safeRat = (Number(p.rating) > 0 && Number(p.rating) <= 10.5) ? Number(p.rating) : 0;
      t.statsForNewClub = {
        matches: p.matches || 0,
        goals: p.goals || 0,
        assists: p.assists || 0,
        rating: safeRat,
        impactScore: (p.goals || 0) * 4 + (p.assists || 0) * 2.5 + (p.matches || 0) * 1.2 + (safeRat >= 6.5 ? (safeRat - 6) * 10 : 0),
        summary: `${p.goals || 0} \u0433\u043E\u043B\u043E\u0432, ${p.assists || 0} \u0430\u0441\u0441\u0438\u0441\u0442\u043E\u0432 \u0432 ${p.matches || 0} \u043C\u0430\u0442\u0447\u0430\u0445`
      };
      const feeAmt = resolveSafeFeeAmount(t);
      const seller = __srvCtx.team(t.from);
      if (feeAmt && feeAmt > 0) {
        const feeEuros = Math.round(feeAmt * 1e6);
        if (buyer) {
          const prev = buyer.budget || 0;
          buyer.budget = prev - feeEuros;
          if (!Array.isArray(__srvCtx.db.budgetHistory)) __srvCtx.db.budgetHistory = [];
          __srvCtx.db.budgetHistory.push({
            id: __srvCtx.uid(),
            teamId: buyer.id,
            teamName: buyer.name,
            amount: -feeEuros,
            prevBudget: prev,
            newBudget: buyer.budget,
            type: t.type === "exchange" ? "transfer_exchange" : isMandatoryBuyout ? "transfer_loan_mandatory" : "transfer_buy",
            typeLabel: t.type === "exchange" ? "\u041E\u0431\u043C\u0435\u043D \u0441 \u0434\u043E\u043F\u043B\u0430\u0442\u043E\u0439" : isMandatoryBuyout ? "\u0410\u0440\u0435\u043D\u0434\u0430 \u0441 \u043E\u0431\u044F\u0437\u0430\u0442. \u0432\u044B\u043A\u0443\u043F\u043E\u043C \u0432 \u0420\u041F\u041B" : "\u041F\u043E\u043A\u0443\u043F\u043A\u0430 \u0438\u0433\u0440\u043E\u043A\u0430",
            description: t.type === "exchange" ? `\u041E\u0431\u043C\u0435\u043D: \u043F\u043E\u043B\u0443\u0447\u0435\u043D ${p.name}, \u043E\u0442\u0434\u0430\u043D ${pSwap?.name || "\u0438\u0433\u0440\u043E\u043A"} + \u0434\u043E\u043F\u043B\u0430\u0442\u0430 (-\u20AC${feeEuros.toLocaleString("ru-RU")}) \u0432 \xAB${seller?.name || t.fromName}\xBB` : `${isMandatoryBuyout ? "\u0410\u0440\u0435\u043D\u0434\u0430 \u0441 \u043E\u0431\u044F\u0437\u0430\u0442. \u0432\u044B\u043A\u0443\u043F\u043E\u043C" : "\u0422\u0440\u0430\u043D\u0441\u0444\u0435\u0440"}: ${p.name} \u0438\u0437 \xAB${seller?.name || t.fromName}\xBB (-\u20AC${feeEuros.toLocaleString("ru-RU")})`,
            date: nowIso,
            byAdmin: !!t.byAdmin
          });
        }
        let sellOnPayout = 0;
        let sellOnClubObj = null;
        if (p.sellOnPercent && p.sellOnPercent > 0 && p.sellOnClubId && p.sellOnClubId !== seller?.id && p.sellOnClubId !== buyer?.id) {
          sellOnClubObj = __srvCtx.team(p.sellOnClubId);
          if (sellOnClubObj) {
            sellOnPayout = Math.round(feeEuros * (Number(p.sellOnPercent) / 100));
          }
        }
        const netSellerIncome = Math.max(0, feeEuros - sellOnPayout);
        if (seller) {
          const prev = seller.budget || 0;
          seller.budget = prev + netSellerIncome;
          if (!Array.isArray(__srvCtx.db.budgetHistory)) __srvCtx.db.budgetHistory = [];
          __srvCtx.db.budgetHistory.push({
            id: __srvCtx.uid(),
            teamId: seller.id,
            teamName: seller.name,
            amount: netSellerIncome,
            prevBudget: prev,
            newBudget: seller.budget,
            type: t.type === "exchange" ? "transfer_exchange" : "transfer_sell",
            typeLabel: t.type === "exchange" ? "\u041E\u0431\u043C\u0435\u043D \u0441 \u0434\u043E\u043F\u043B\u0430\u0442\u043E\u0439" : "\u041F\u0440\u043E\u0434\u0430\u0436\u0430 \u0438\u0433\u0440\u043E\u043A\u0430",
            description: t.type === "exchange" ? `\u041E\u0431\u043C\u0435\u043D: \u043E\u0442\u0434\u0430\u043D ${p.name}, \u043F\u043E\u043B\u0443\u0447\u0435\u043D ${pSwap?.name || "\u0438\u0433\u0440\u043E\u043A"} + \u043A\u043E\u043C\u043F\u0435\u043D\u0441\u0430\u0446\u0438\u044F (+\u20AC${netSellerIncome.toLocaleString("ru-RU")}) \u043E\u0442 \xAB${buyer?.name || t.toName}\xBB` : `\u041F\u0440\u043E\u0434\u0430\u0436\u0430: ${p.name} \u0432 \xAB${buyer?.name || t.toName}\xBB (+\u20AC${netSellerIncome.toLocaleString("ru-RU")}${sellOnPayout > 0 ? `, \u0437\u0430 \u0432\u044B\u0447\u0435\u0442\u043E\u043C sell-on ${p.sellOnPercent}% \u0432 \xAB${sellOnClubObj?.name}\xBB: -\u20AC${sellOnPayout.toLocaleString("ru-RU")}` : ""})`,
            date: nowIso,
            byAdmin: !!t.byAdmin
          });
        }
        if (sellOnPayout > 0 && sellOnClubObj) {
          const prevSoc = sellOnClubObj.budget || 0;
          sellOnClubObj.budget = prevSoc + sellOnPayout;
          if (!Array.isArray(__srvCtx.db.budgetHistory)) __srvCtx.db.budgetHistory = [];
          __srvCtx.db.budgetHistory.push({
            id: __srvCtx.uid(),
            teamId: sellOnClubObj.id,
            teamName: sellOnClubObj.name,
            amount: sellOnPayout,
            prevBudget: prevSoc,
            newBudget: sellOnClubObj.budget,
            type: "sell_on_clause",
            typeLabel: "\u0412\u044B\u043F\u043B\u0430\u0442\u0430 \u043F\u043E Sell-on clause",
            description: `\u041F\u0443\u043D\u043A\u0442 \u043E \u043F\u0435\u0440\u0435\u043F\u0440\u043E\u0434\u0430\u0436\u0435 (${p.sellOnPercent}%): \u043F\u0440\u043E\u0434\u0430\u0436\u0430 ${p.name} \u0438\u0437 \xAB${seller?.name || t.fromName}\xBB \u0432 \xAB${buyer?.name || t.toName}\xBB (+\u20AC${sellOnPayout.toLocaleString("ru-RU")})`,
            date: nowIso,
            byAdmin: !!t.byAdmin
          });
        }
      }
      if (t.sellOnPercent && Number(t.sellOnPercent) > 0 && seller) {
        p.sellOnPercent = Number(t.sellOnPercent);
        p.sellOnClubId = seller.id;
        p.sellOnClubName = seller.name;
      }
      rejectCompetingPendingDealsForTransfer(t, buyerName);
      ensureTransferComment(t, p, pSwap);
      try {
        if (seller?.id && __srvCtx.recordKeyPlayerSaleDramaImpact) {
          __srvCtx.recordKeyPlayerSaleDramaImpact(__srvCtx.getDramaCtx(), seller.id, p, {
            isLoan: t.type === "loan" || isMandatoryBuyout,
            feeEuros,
          });
        }
        if (buyer?.id && __srvCtx.recordTransferArrivalDramaCooling) {
          __srvCtx.recordTransferArrivalDramaCooling(__srvCtx.getDramaCtx(), buyer.id, p);
        }
        if (t.type === "exchange" && pSwap && seller?.id && __srvCtx.recordTransferArrivalDramaCooling) {
          __srvCtx.recordTransferArrivalDramaCooling(__srvCtx.getDramaCtx(), seller.id, pSwap);
        }
      } catch {}
      try {
        __srvCtx.tgNotifyTransfer(t, p, pSwap);
      } catch {
      }
    }
    return true;
  }
  return false;
}
function finalizeApprovedTransferRequest(r: any) {
  const buyer = __srvCtx.team(r.clubId);
  const nowIso = (/* @__PURE__ */ new Date()).toISOString();
  const feeAmt = resolveSafeFeeAmount(r);
  const isMand = !!(r.mandatoryBuyoutOnRplRetention || r.transferType === "loan_mandatory_rpl");
  if (!Array.isArray(__srvCtx.db.transfers)) __srvCtx.db.transfers = [];
  const linkedTr = __srvCtx.db.transfers.find((x: any) => x.id === "tr_" + r.id || x.transferRequestId === r.id);

  const pClean = (r.playerName || "").trim().toLowerCase();
  if (pClean) {
    for (const otherReq of __srvCtx.db.transferRequests || []) {
      if (otherReq.id !== r.id && otherReq.status === "pending" && (otherReq.playerName || "").trim().toLowerCase() === pClean) {
        otherReq.status = "rejected";
        otherReq.rejectReason = `\u0418\u0433\u0440\u043E\u043A \u0432\u044B\u0431\u0440\u0430\u043B \u043F\u0440\u0435\u0434\u043B\u043E\u0436\u0435\u043D\u0438\u0435 \xAB${buyer?.name || r.clubName}\xBB (${r.fee})`;
      }
    }
  }

  if (!isTransferWindowOpen()) {
    r.status = "scheduled";
    r.agreedAt = r.agreedAt || nowIso;
    r.scheduledForNextWindow = true;
    const trPayload = {
      id: "tr_" + r.id,
      transferRequestId: r.id,
      pid: null,
      playerName: r.playerName,
      pos: r.pos,
      from: null,
      fromName: r.fromClub,
      to: r.clubId,
      toName: buyer?.name || r.clubName,
      isForeign: true,
      foreignDirection: "inbound",
      type: isMand ? "loan_mandatory_rpl" : r.transferType || "transfer",
      loanUntil: r.loanUntil || null,
      mandatoryBuyoutOnRplRetention: isMand,
      mandatoryBuyout: isMand,
      buyoutFee: isMand ? r.buyoutFee || r.fee : null,
      loanCondition: isMand ? r.loanCondition || "\u0421\u043E\u0445\u0440\u0430\u043D\u0435\u043D\u0438\u0435 \u043F\u0440\u043E\u043F\u0438\u0441\u043A\u0438 \u0432 \u0420\u041F\u041B" : null,
      sellOnPercent: Number(r.sellOnPercent) || 0,
      sellOnClubName: r.fromClub,
      fee: r.fee,
      feeAmount: feeAmt,
      status: "scheduled",
      adminApproval: "approved",
      clubApproval: "approved",
      agreedAt: r.agreedAt,
      scheduledForNextWindow: true,
      note: `\u041E\u0434\u043E\u0431\u0440\u0435\u043D\u043E, \u0436\u0434\u0451\u0442 \u043E\u0442\u043A\u0440\u044B\u0442\u0438\u044F \u0422\u041E`,
      date: nowIso.slice(0, 10),
      at: Date.now()
    };
    if (linkedTr) {
      Object.assign(linkedTr, trPayload);
    } else {
      __srvCtx.db.transfers.unshift(trPayload);
    }
    return { status: "scheduled", scheduled: true, executed: false, budget: buyer?.budget };
  }

  if (r.status === "approved" && r.executedAt) {
    return { status: "approved", scheduled: false, executed: true, budget: buyer?.budget };
  }

  r.status = "approved";
  r.executedAt = nowIso;
  delete r.scheduledForNextWindow;
  if (feeAmt && feeAmt > 0 && buyer) {
    const feeEuros = Math.round(feeAmt * 1e6);
    const prev = buyer.budget || 0;
    buyer.budget = prev - feeEuros;
    if (!Array.isArray(__srvCtx.db.budgetHistory)) __srvCtx.db.budgetHistory = [];
    __srvCtx.db.budgetHistory.push({
      id: __srvCtx.uid(),
      teamId: buyer.id,
      teamName: buyer.name,
      amount: -feeEuros,
      prevBudget: prev,
      newBudget: buyer.budget,
      type: isMand ? "transfer_loan_mandatory" : r.transferType === "loan" ? "transfer_loan" : "transfer_buy",
      typeLabel: isMand ? "\u0410\u0440\u0435\u043D\u0434\u0430 \u0441 \u043E\u0431\u044F\u0437\u0430\u0442. \u0432\u044B\u043A\u0443\u043F\u043E\u043C \u0432 \u0420\u041F\u041B" : r.transferType === "loan" ? "\u0410\u0440\u0435\u043D\u0434\u0430 \u0438\u0437 \u0415\u0432\u0440\u043E\u043F\u044B" : "\u0422\u0440\u0430\u043D\u0441\u0444\u0435\u0440 \u0438\u0437 \u0415\u0432\u0440\u043E\u043F\u044B",
      description: `${isMand ? "\u0410\u0440\u0435\u043D\u0434\u0430 \u0441 \u043E\u0431\u044F\u0437\u0430\u0442. \u0432\u044B\u043A\u0443\u043F\u043E\u043C" : r.transferType === "loan" ? "\u0410\u0440\u0435\u043D\u0434\u0430" : "\u0422\u0440\u0430\u043D\u0441\u0444\u0435\u0440"}: ${r.playerName} \u0438\u0437 \xAB${r.fromClub}\xBB (-\u20AC${feeEuros.toLocaleString("ru-RU")})`,
      date: nowIso,
      byAdmin: true
    });
  }
  const playerAge = r.age || 25;
  const seasonBaseYear = Number(String(__srvCtx.S()).slice(0, 4)) || 2026;
  const newPlayer = {
    id: "p_" + __srvCtx.uid(),
    name: r.playerName,
    pos: r.pos || "ЦП",
    age: playerAge,
    born: `${seasonBaseYear - playerAge}-05-15`,
    nation: r.nationality || "Иностранец",
    nat: r.nationality || "Иностранец",
    teamId: r.clubId,
    style: r.style || "\u041B\u0435\u0433\u0438\u043E\u043D\u0435\u0440 \u0441 \u043E\u043F\u044B\u0442\u043E\u043C \u0432\u044B\u0441\u0442\u0443\u043F\u043B\u0435\u043D\u0438\u0439 \u0432 \u0435\u0432\u0440\u043E\u043F\u0435\u0439\u0441\u043A\u043E\u043C \u0447\u0435\u043C\u043F\u0438\u043E\u043D\u0430\u0442\u0435",
    realClub: r.fromClub || "\u0415\u0432\u0440\u043E\u043F\u0435\u0439\u0441\u043A\u0438\u0439 \u043A\u043B\u0443\u0431",
    goals: 0,
    assists: 0,
    matches: 0,
    yellowCards: 0,
    redCards: 0,
    saves: 0,
    tackles: 0,
    shots: 0,
    xg: 0,
    cleanSheets: 0,
    rating: 0,
    seasonYC: 0,
    banLeft: 0,
    ycByComp: {},
    banByComp: {},
    loanFrom: r.transferType === "loan" || isMand ? r.fromClub : void 0,
    loanUntil: r.transferType === "loan" || isMand ? (normalizeLoanUntil(r.loanUntil) || computeLoanUntil({ transferType: r.transferType, baseDate: normalizeLoanUntil(r.gameDate) || __srvCtx.getCurrentGameDate() })) : void 0,
    loanTerm: isMand ? `\u0410\u0440\u0435\u043D\u0434\u0430 \u0441 \u043E\u0431\u044F\u0437\u0430\u0442\u0435\u043B\u044C\u043D\u044B\u043C \u0432\u044B\u043A\u0443\u043F\u043E\u043C (${r.buyoutFee || r.fee})${r.loanCondition ? ` \u043F\u0440\u0438 \u0443\u0441\u043B\u043E\u0432\u0438\u0438: \xAB${r.loanCondition}\xBB` : ""}` : r.transferType === "loan" ? r.fee || "\u0410\u0440\u0435\u043D\u0434\u0430" : void 0,
    mandatoryBuyoutOnRplRetention: isMand,
    mandatoryBuyout: isMand,
    buyoutFee: isMand ? r.buyoutFee || r.fee : void 0,
    loanCondition: isMand ? r.loanCondition || "\u0421\u043E\u0445\u0440\u0430\u043D\u0435\u043D\u0438\u0435 \u043F\u0440\u043E\u043F\u0438\u0441\u043A\u0438 \u0432 \u0420\u041F\u041B" : void 0,
    sellOnPercent: Number(r.sellOnPercent) || 0,
    sellOnClubName: Number(r.sellOnPercent) > 0 ? r.fromClub || "\u0415\u0432\u0440\u043E\u043F\u0435\u0439\u0441\u043A\u0438\u0439 \u043A\u043B\u0443\u0431" : void 0
  };
  __srvCtx.db.players.push(newPlayer);
  __srvCtx.tryAutoRegisterPlayer(r.clubId, newPlayer);
  const extTr: any = {
    id: "tr_" + r.id,
    transferRequestId: r.id,
    pid: newPlayer.id,
    playerName: r.playerName,
    pos: r.pos,
    from: null,
    fromName: r.fromClub,
    to: r.clubId,
    toName: buyer?.name || r.clubName,
    isForeign: true,
    foreignDirection: "inbound",
    type: isMand ? "loan_mandatory_rpl" : r.transferType || "transfer",
    loanUntil: newPlayer.loanUntil || null,
    mandatoryBuyoutOnRplRetention: isMand,
    mandatoryBuyout: isMand,
    buyoutFee: isMand ? r.buyoutFee || r.fee : null,
    loanCondition: isMand ? r.loanCondition || "\u0421\u043E\u0445\u0440\u0430\u043D\u0435\u043D\u0438\u0435 \u043F\u0440\u043E\u043F\u0438\u0441\u043A\u0438 \u0432 \u0420\u041F\u041B" : null,
    sellOnPercent: Number(r.sellOnPercent) || 0,
    sellOnClubName: r.fromClub,
    fee: r.fee,
    feeAmount: feeAmt,
    status: "approved",
    adminApproval: "approved",
    clubApproval: "approved",
    executedAt: nowIso,
    note: r.transferType === "loan" ? `\u0410\u0440\u0435\u043D\u0434\u0430 \u0438\u0437 \u0415\u0432\u0440\u043E\u043F\u044B (${r.fromClub})` : `\u0422\u0440\u0430\u043D\u0441\u0444\u0435\u0440 \u0438\u0437 \u0415\u0432\u0440\u043E\u043F\u044B (${r.fromClub})`,
    date: nowIso.slice(0, 10),
    at: Date.now()
  };
  delete extTr.scheduledForNextWindow;
  ensureTransferComment(extTr, newPlayer);
  if (linkedTr) {
    delete linkedTr.scheduledForNextWindow;
    Object.assign(linkedTr, extTr);
  } else {
    __srvCtx.db.transfers.unshift(extTr);
  }
  try {
    if (buyer?.id && __srvCtx.recordTransferArrivalDramaCooling) {
      __srvCtx.recordTransferArrivalDramaCooling(__srvCtx.getDramaCtx(), buyer.id, newPlayer);
    }
  } catch {}
  __srvCtx.tgNotifyTransfer(extTr, newPlayer);
  return { status: "approved", scheduled: false, executed: true, budget: buyer?.budget, player: newPlayer };
}
function processScheduledTransfersOnWindowOpen() {
  if (!isTransferWindowOpen()) return { executedCount: 0, failedCount: 0, details: [] };
  let executedCount = 0;
  let failedCount = 0;
  const details: string[] = [];

  for (const r of [...(__srvCtx.db.transferRequests || [])]) {
    if (!r || r.status !== "scheduled") continue;
    try {
      const out = finalizeApprovedTransferRequest(r);
      if (out?.executed) {
        executedCount++;
        details.push(`${r.playerName} → ${r.clubName || __srvCtx.tn(r.clubId)}`);
      }
    } catch (e: any) {
      failedCount++;
      r.status = "rejected";
      delete r.scheduledForNextWindow;
      r.rejectReason = e?.message || "Не удалось провести отложенный трансфер при открытии ТО";
    }
  }

  for (const o of [...(__srvCtx.db.foreignOffers || [])]) {
    if (!o || o.status !== "scheduled") continue;
    try {
      const out = executeForeignOfferTransfer(__srvCtx.db, o);
      if (out?.executed) {
        executedCount++;
        details.push(`${o.playerName} → ${o.buyerClub}`);
      }
    } catch (e: any) {
      failedCount++;
      o.status = "rejected";
      delete o.scheduledForNextWindow;
      o.comment = e?.message || "Игрок больше не доступен для перехода";
      const linked = (__srvCtx.db.transfers || []).find((x: any) => x.foreignOfferId === o.id || x.id === "tr_" + o.id);
      if (linked) {
        linked.status = "rejected";
        delete linked.scheduledForNextWindow;
        linked.rejectReason = o.comment;
      }
    }
  }

  for (const t of [...(__srvCtx.db.transfers || [])]) {
    if (!t || t.status !== "scheduled") continue;
    if (t.foreignOfferId || t.transferRequestId || String(t.id || "").startsWith("tr_trq_") || String(t.id || "").startsWith("tr_fo_")) {
      t.status = "rejected";
      delete t.scheduledForNextWindow;
      t.rejectReason = "Связанная заявка не найдена";
      continue;
    }
    try {
      const ok = executeTransferIfBothApproved(t);
      if (ok) {
        executedCount++;
        details.push(`${t.playerName || "Игрок"} → ${t.toName || __srvCtx.tn(t.to)}`);
      } else {
        failedCount++;
      }
    } catch (e: any) {
      failedCount++;
      t.status = "rejected";
      delete t.scheduledForNextWindow;
      t.rejectReason = e?.message || "Не удалось провести отложенный трансфер";
    }
  }

  return { executedCount, failedCount, details };
}
async function getTransferAiAdvice(t, p, fromT, toT) {
  const pName = p?.name || t.playerName || "\u0424\u0443\u0442\u0431\u043E\u043B\u0438\u0441\u0442";
  const pos = p?.pos || t.pos || "\u0418\u0433\u0440\u043E\u043A";
  const playerAge = p ? __srvCtx.ageOfPlayer(p) ?? 25 : 25;
  const fromName = fromT?.name || t.fromName || "\u041F\u0440\u0435\u0436\u043D\u0438\u0439 \u043A\u043B\u0443\u0431";
  const toName = toT?.name || t.toName || "\u041D\u043E\u0432\u044B\u0439 \u043A\u043B\u0443\u0431";
  const fee = t.fee || "\u041F\u043E \u0441\u043E\u0433\u043B\u0430\u0441\u043E\u0432\u0430\u043D\u0438\u044E";
  const isExchange = t.type === "exchange" || !!t.exchangePid;
  const swapP = isExchange && t.exchangePid ? __srvCtx.player(t.exchangePid) : null;
  const typeStr = isExchange ? `\u041E\u0431\u043C\u0435\u043D \u0438\u0433\u0440\u043E\u043A\u0430\u043C\u0438 (\u0432\u0437\u0430\u043C\u0435\u043D \u043F\u0440\u0435\u0434\u043B\u0430\u0433\u0430\u0435\u0442\u0441\u044F ${swapP?.name || t.exchangePlayerName || "\u0438\u0433\u0440\u043E\u043A"}${t.fee ? `, \u0434\u043E\u043F\u043B\u0430\u0442\u0430: ${t.fee}` : ""})` : t.type === "loan" ? "\u0410\u0440\u0435\u043D\u0434\u0430" : "\u041F\u043E\u043B\u043D\u043E\u0446\u0435\u043D\u043D\u044B\u0439 \u0442\u0440\u0430\u043D\u0441\u0444\u0435\u0440";
  const stats = p ? `\u041C\u0430\u0442\u0447\u0435\u0439: ${p.matches || 0}, \u0433\u043E\u043B\u043E\u0432: ${p.goals || 0}, \u0430\u0441\u0441\u0438\u0441\u0442\u043E\u0432: ${p.assists || 0}, \u0441\u0442\u0438\u043B\u044C: ${p.style || "\u0441\u0431\u0430\u043B\u0430\u043D\u0441\u0438\u0440\u043E\u0432\u0430\u043D\u043D\u044B\u0439"}` : "\u0421\u0442\u0430\u0442\u0438\u0441\u0442\u0438\u043A\u0430 \u0444\u043E\u0440\u043C\u0438\u0440\u0443\u0435\u0442\u0441\u044F";
  const swapStats = swapP ? `\u0418\u0433\u0440\u043E\u043A \u043D\u0430 \u043E\u0431\u043C\u0435\u043D: ${swapP.name} (${swapP.pos}, ${__srvCtx.ageOfPlayer(swapP) ?? 24} \u043B\u0435\u0442, \u0441\u0442\u0438\u043B\u044C: ${swapP.style || "\u0441\u0431\u0430\u043B\u0430\u043D\u0441\u0438\u0440\u043E\u0432\u0430\u043D\u043D\u044B\u0439"}, \u0438\u0433\u0440: ${swapP.matches || 0}, \u0433\u043E\u043B\u043E\u0432: ${swapP.goals || 0})` : "";
  const competing = (__srvCtx.db.transfers || []).filter((x) => x.pid === t.pid && x.id !== t.id && x.status === "pending");
  const competingText = competing.length ? `\u041A\u043E\u043D\u043A\u0443\u0440\u0438\u0440\u0443\u044E\u0449\u0438\u0435 \u043F\u0440\u0435\u0434\u043B\u043E\u0436\u0435\u043D\u0438\u044F \u043F\u043E \u044D\u0442\u043E\u043C\u0443 \u0436\u0435 \u0438\u0433\u0440\u043E\u043A\u0443:
` + competing.map((c, i) => `  - \u041A\u043B\u0443\u0431 \xAB${c.toName || __srvCtx.team(c.to)?.name}\xBB: ${c.fee} (${c.type === "exchange" ? "\u043E\u0431\u043C\u0435\u043D" : c.type === "loan" ? "\u0430\u0440\u0435\u043D\u0434\u0430" : "\u0432\u044B\u043A\u0443\u043F"})`).join("\n") : "\u0414\u0440\u0443\u0433\u0438\u0445 \u043F\u0440\u0435\u0434\u043B\u043E\u0436\u0435\u043D\u0438\u0439 \u043F\u043E \u0438\u0433\u0440\u043E\u043A\u0443 \u043D\u0435\u0442.";
  const sys = "\u0422\u044B \u2014 \u0433\u043B\u0430\u0432\u043D\u044B\u0439 \u0441\u043F\u043E\u0440\u0442\u0438\u0432\u043D\u044B\u0439 \u0434\u0438\u0440\u0435\u043A\u0442\u043E\u0440 \u0438 \u0444\u0438\u043D\u0430\u043D\u0441\u043E\u0432\u044B\u0439 \u043A\u043E\u043D\u0441\u0443\u043B\u044C\u0442\u0430\u043D\u0442 \u043B\u0438\u0433\u0438 \u0412\u0438\u0440\u0442 \u0420\u041F\u041B. \u041F\u0440\u043E\u0430\u043D\u0430\u043B\u0438\u0437\u0438\u0440\u0443\u0439 \u0442\u0440\u0430\u043D\u0441\u0444\u0435\u0440\u043D\u0443\u044E \u0441\u0434\u0435\u043B\u043A\u0443 (\u0432\u043A\u043B\u044E\u0447\u0430\u044F \u043E\u0431\u043C\u0435\u043D\u044B \u0438\u0433\u0440\u043E\u043A\u0430\u043C\u0438, \u0430\u0440\u0435\u043D\u0434\u044B \u0438\u043B\u0438 \u043F\u043E\u043A\u0443\u043F\u043A\u0438) \u0438 \u0434\u0430\u0439 \u043F\u0440\u043E\u0444\u0435\u0441\u0441\u0438\u043E\u043D\u0430\u043B\u044C\u043D\u044B\u0439 \u0432\u0435\u0440\u0434\u0438\u043A\u0442 \u0434\u043B\u044F \u0430\u0434\u043C\u0438\u043D\u0438\u0441\u0442\u0440\u0430\u0442\u043E\u0440\u0430 \u043B\u0438\u0433\u0438. \u041E\u0442\u0432\u0435\u0442\u044C \u0441\u0442\u0440\u043E\u0433\u043E \u0432 JSON.";
  const relSnap = p?.id && __srvCtx.getPlayerRelationshipsSummary
    ? __srvCtx.getPlayerRelationshipsSummary(__srvCtx.getRelationshipsCtx(), p)
    : null;
  const relTransferHints: string[] = [];
  if (relSnap?.favoriteCoach) {
    const buyerCoach = t.to ? __srvCtx.getCoachForTeam(t.to) : null;
    const sellerCoach = t.from ? __srvCtx.getCoachForTeam(t.from) : null;
    if (buyerCoach && buyerCoach.name === relSnap.favoriteCoach.name) {
      relTransferHints.push(`В клубе-покупателе работает любимый тренер игрока (${relSnap.favoriteCoach.name}) — игрок очень хочет к нему перейти.`);
    } else if (sellerCoach && sellerCoach.name === relSnap.favoriteCoach.name) {
      relTransferHints.push(`В текущем клубе игрока тренирует его любимый тренер (${relSnap.favoriteCoach.name}).`);
    }
  }
  if (relSnap?.favoriteDirector) {
    if (relSnap.favoriteDirector.teamId === t.to) {
      relTransferHints.push(`Клуб-покупатель возглавляет любимый гендиректор игрока (${relSnap.favoriteDirector.name}).`);
    } else if (relSnap.favoriteDirector.isCurrentClubDirector) {
      relTransferHints.push(`Игрок очень лоялен нынешнему гендиректору (${relSnap.favoriteDirector.name}).`);
    }
  }
  if (relSnap?.isClubFavoritePlayer) {
    relTransferHints.push(`Является выбранным любимым игроком гендиректора «${relSnap.isClubFavoritePlayer.teamName}».`);
  }
  const prompt = `\u0421\u0434\u0435\u043B\u043A\u0430:
\u0418\u0433\u0440\u043E\u043A: ${pName} (${pos}, \u0432\u043E\u0437\u0440\u0430\u0441\u0442: ${playerAge} \u043B\u0435\u0442, \u0433\u0440\u0430\u0436\u0434\u0430\u043D\u0438\u043D: ${p?.nat || "\u0420\u043E\u0441\u0441\u0438\u044F"})
\u0421\u0442\u0430\u0442\u0438\u0441\u0442\u0438\u043A\u0430: ${stats}
${relTransferHints.length ? `Личные симпатии игрока: ${relTransferHints.join(" ")}\n` : ""}${swapStats ? swapStats + "\n" : ""}\u041F\u0440\u043E\u0434\u0430\u0432\u0435\u0446 / \u043E\u0442\u0434\u0430\u044E\u0449\u0438\u0439 \u043A\u043B\u0443\u0431: "${fromName}" (\u0431\u044E\u0434\u0436\u0435\u0442: \u20AC${(fromT?.budget || 0).toLocaleString("ru-RU")})
\u041F\u043E\u043A\u0443\u043F\u0430\u0442\u0435\u043B\u044C / \u043F\u0440\u0438\u043D\u0438\u043C\u0430\u044E\u0449\u0438\u0439 \u043A\u043B\u0443\u0431: "${toName}" (\u0431\u044E\u0434\u0436\u0435\u0442: \u20AC${(toT?.budget || 0).toLocaleString("ru-RU")})
\u0422\u0438\u043F \u0441\u0434\u0435\u043B\u043A\u0438: ${typeStr} (\u0443\u0441\u043B\u043E\u0432\u0438\u044F: ${t.note || "\u0421\u0442\u0430\u043D\u0434\u0430\u0440\u0442\u043D\u044B\u0435"})
\u0417\u0430\u044F\u0432\u043B\u0435\u043D\u043D\u0430\u044F \u0441\u0443\u043C\u043C\u0430 \u0441\u0434\u0435\u043B\u043A\u0438 / \u0434\u043E\u043F\u043B\u0430\u0442\u0430: ${fee}

${competingText}

\u0414\u0430\u0439 \u0430\u0440\u0433\u0443\u043C\u0435\u043D\u0442\u0438\u0440\u043E\u0432\u0430\u043D\u043D\u044B\u0439 \u0432\u0435\u0440\u0434\u0438\u043A\u0442 \u0432 \u0444\u043E\u0440\u043C\u0430\u0442\u0435 JSON:
{
  "verdict": "\u0420\u0435\u043A\u043E\u043C\u0435\u043D\u0434\u0443\u0435\u0442\u0441\u044F \u043E\u0434\u043E\u0431\u0440\u0438\u0442\u044C" | "\u0420\u0435\u043A\u043E\u043C\u0435\u043D\u0434\u0443\u0435\u0442\u0441\u044F \u043E\u0442\u043A\u043B\u043E\u043D\u0438\u0442\u044C" | "\u0421\u043F\u043E\u0440\u043D\u0430\u044F \u0441\u0434\u0435\u043B\u043A\u0430 (\u0442\u0440\u0435\u0431\u0443\u0435\u0442 \u0432\u043D\u0438\u043C\u0430\u043D\u0438\u044F)",
  "realismScore": 85,
  "fairPrice": "\u043D\u0430\u043F\u0440\u0438\u043C\u0435\u0440, \u20AC6.0M \u2013 \u20AC7.5M",
  "financialAnalysis": "\u043A\u0440\u0430\u0442\u043A\u0438\u0439 \u0444\u0438\u043D\u0430\u043D\u0441\u043E\u0432\u044B\u0439 \u0430\u0443\u0434\u0438\u0442 (\u0430\u0434\u0435\u043A\u0432\u0430\u0442\u043D\u043E\u0441\u0442\u044C \u0446\u0435\u043D\u044B \u0438\u043B\u0438 \u0434\u043E\u043F\u043B\u0430\u0442\u044B, \u0432\u044B\u0433\u043E\u0434\u0430 \u0434\u043B\u044F \u043F\u0440\u043E\u0434\u0430\u0432\u0446\u0430, \u043D\u0430\u0433\u0440\u0443\u0437\u043A\u0430 \u043D\u0430 \u0431\u044E\u0434\u0436\u0435\u0442 \u043F\u043E\u043A\u0443\u043F\u0430\u0442\u0435\u043B\u044F)",
  "sportAnalysis": "\u0441\u043F\u043E\u0440\u0442\u0438\u0432\u043D\u0430\u044F \u043F\u043E\u043B\u044C\u0437\u0430 (\u043A\u0430\u043A \u0438\u0433\u0440\u043E\u043A \u0443\u0441\u0438\u043B\u0438\u0442 \u043F\u043E\u043A\u0443\u043F\u0430\u0442\u0435\u043B\u044F \u0438 \u043A\u0430\u043A \u043F\u043E\u0442\u0435\u0440\u044F/\u043F\u043E\u043B\u0443\u0447\u0435\u043D\u043D\u044B\u0439 \u0438\u0433\u0440\u043E\u043A \u0441\u043A\u0430\u0436\u0435\u0442\u0441\u044F \u043D\u0430 \u043F\u0440\u043E\u0434\u0430\u0432\u0446\u0435)",
  "playerPreference": "\u043A\u0443\u0434\u0430 \u0438\u0433\u0440\u043E\u043A \u0431\u043E\u043B\u044C\u0448\u0435 \u0441\u043A\u043B\u043E\u043D\u044F\u0435\u0442\u0441\u044F (\u043E\u0441\u043E\u0431\u0435\u043D\u043D\u043E \u0435\u0441\u043B\u0438 \u0435\u0441\u0442\u044C \u043A\u043E\u043D\u043A\u0443\u0440\u0435\u043D\u0442\u044B \u0438\u043B\u0438 \u043F\u0440\u0435\u0441\u0442\u0438\u0436 \u043A\u043B\u0443\u0431\u0430)",
  "risks": "\u043E\u0441\u043D\u043E\u0432\u043D\u044B\u0435 \u0440\u0438\u0441\u043A\u0438 (\u0430\u0434\u0430\u043F\u0442\u0430\u0446\u0438\u044F, \u043B\u0438\u043C\u0438\u0442 \u043B\u0435\u0433\u0438\u043E\u043D\u0435\u0440\u043E\u0432, \u0432\u043E\u0437\u0440\u0430\u0441\u0442, \u0442\u0440\u0430\u0432\u043C\u0430\u0442\u0438\u0447\u043D\u043E\u0441\u0442\u044C)",
  "recommendation": "\u0447\u0451\u0442\u043A\u043E\u0435 \u0440\u0435\u0437\u044E\u043C\u0435 \u0434\u043B\u044F \u0430\u0434\u043C\u0438\u043D\u0438\u0441\u0442\u0440\u0430\u0442\u043E\u0440\u0430 (\u043E\u0434\u043E\u0431\u0440\u044F\u0442\u044C \u0438\u043B\u0438 \u043D\u0435\u0442, \u0438 \u043F\u043E\u0447\u0435\u043C\u0443)"
}`;
  if (!__srvCtx.hasLLM()) {
    throw Object.assign(new Error("ИИ сейчас недоступен: не настроены ключи нейросети, анализ сделки невозможен."), {
      status: 503
    });
  }
  let parsed: any = null;
  try {
    parsed = await __srvCtx.llmJSON(sys, prompt, { task: "transfer-advice", temp: 0.4, max: 2e3 });
  } catch (e: any) {
    throw Object.assign(new Error(`ИИ не смог проанализировать сделку: ${e?.message || "ошибка нейросети"}`), {
      status: e?.status || 503
    });
  }
  if (!parsed?.verdict) {
    throw Object.assign(new Error("ИИ вернул неполный анализ сделки — повторите запрос."), {
      status: 503
    });
  }
  return parsed;
}
function getTransferClubTierInfo(teamOrId: any, fallbackName?: string) {
  const tm = teamOrId && typeof teamOrId === "object" ? teamOrId : (teamOrId ? __srvCtx.team(teamOrId) : null);
  const name = tm?.name || fallbackName || "";
  if (tm) {
    const comp = String(tm.comp || "rpl").toLowerCase();
    const ctx = __srvCtx.getClubLeagueContext(__srvCtx.db, tm);
    const power = __srvCtx.getTeamPowerScore(tm.id);
    const compTeams = (__srvCtx.db.teams || []).filter((x: any) => String(x?.comp || "").toLowerCase() === comp);
    const rankedByStrength = [...compTeams].map((x: any) => {
      const pScore = __srvCtx.getTeamPowerScore(x.id);
      const budgetMln = Math.min(45, Math.max(0, Number(x.budget || 0) / 1e6));
      return { id: x.id, str: pScore + budgetMln * 0.12 };
    }).sort((a, b) => b.str - a.str);
    const strRank = Math.max(1, rankedByStrength.findIndex((x) => x.id === tm.id) + 1);
    const tableRank = Number(ctx.rank || 8);
    const total = Math.max(2, Number(ctx.total || compTeams.length || 16));
    const played = Number(ctx.played || 0);
    const rank = played < 3 ? strRank : Math.round(tableRank * 0.75 + strRank * 0.25);

    let statusTier = 4;
    let leagueBase = 60;
    if (comp === "rpl" || comp === "fnl" || comp === "1l") {
      leagueBase = 100;
      if (rank <= 4 || (strRank <= 4 && played < 5)) {
        statusTier = 6;
      } else if (rank <= 8 || strRank <= 6) {
        statusTier = 5;
      } else if (rank <= 11) {
        statusTier = 4;
      } else {
        statusTier = 3;
      }
    } else {
      leagueBase = 28;
      statusTier = 1;
    }
    const rankScore = Math.max(0, 1 - (rank - 1) / Math.max(1, total - 1)) * 24;
    const score = leagueBase + rankScore + (power - 70) * 1.1;
    return { found: true, id: tm.id, name, comp, rank, strRank, total, played, power, statusTier, score, isReserve: __srvCtx.isReserveOrYouthName(name) };
  }
  const cleanName = String(name || "").trim().toLowerCase();
  const fClub = cleanName
    ? __srvCtx.FOREIGN_CLUBS.find((c) => c.name.toLowerCase() === cleanName || c.id.toLowerCase() === cleanName)
    : null;
  if (fClub) {
    const rep = Number(fClub.reputation || 75);
    const statusTier = fClub.tier === "top" ? 6 : fClub.tier === "mid" ? 5 : fClub.tier === "lower" ? 4 : 3;
    const score = 88 + (rep - 70) * 2.5;
    return { found: true, isForeign: true, foreignTier: fClub.tier, name: fClub.name, comp: "foreign", rank: 0, total: 0, played: 0, power: rep, statusTier, score, isReserve: false };
  }
  return { found: false, isForeign: !!cleanName && cleanName !== "свободный агент", name, comp: "", rank: 0, total: 0, played: 0, power: 72, statusTier: 4, score: 100, isReserve: false };
}
function buildTransferCommentary(t: any, p?: any, pSwap?: any): string {
  if (!t) return "";
  const pObj = p || (t.pid ? __srvCtx.player(t.pid) : null);
  const fullName = String(t.playerName || pObj?.name || "Игрок").trim();
  const nameParts = fullName.split(/\s+/).filter(Boolean);
  const surname = nameParts.length > 1 ? nameParts[nameParts.length - 1] : fullName;
  const pos = t.pos || pObj?.pos || "";
  const ageNum = pObj ? __srvCtx.ageOfPlayer(pObj) : Number(t.age || 25);
  const goals = Number(pObj?.goals || 0);
  const assists = Number(pObj?.assists || 0);
  const cs = Number(pObj?.cleanSheets || 0);
  const matches = Number(pObj?.matches || 0);
  const feeAmt = resolveSafeFeeAmount(t);
  const feeLabel = t.fee && String(t.fee).trim() && String(t.fee) !== "€0" ? String(t.fee).trim() : "";
  const toName = String(t.toName || (t.to ? __srvCtx.tn(t.to) : "новый клуб")).trim();
  const fromName = String(t.fromName || (t.from ? __srvCtx.tn(t.from) : "")).trim();
  const fromInfo = getTransferClubTierInfo(t.from, fromName);
  const toInfo = getTransferClubTierInfo(t.to, toName);

  const historyList = Array.isArray(__srvCtx.db?.transfers) ? __srvCtx.db.transfers : [];
  const sortedHistory = [...historyList]
    .map((prev: any, idx: number) => ({ prev, ts: Number(prev?.at || prev?.approvedAt || 0), idx }))
    .sort((a, b) => (b.ts !== a.ts ? b.ts - a.ts : a.idx - b.idx));
  const exactUsed = new Set<string>();
  const recentEntries: Array<{ text: string; open: string; stems: Set<string> }> = [];
  for (const item of sortedHistory) {
    const prev = item.prev;
    if (!prev || prev.id === t.id) continue;
    const c = typeof prev.comment === "string" ? prev.comment.trim() : "";
    if (!c) continue;
    exactUsed.add(c.toLowerCase());
    if (recentEntries.length < 80) {
      recentEntries.push({
        text: c,
        open: __srvCtx.extractRuOpeningKey(c),
        stems: __srvCtx.extractRuStems(c)
      });
    }
  }

  let scenario = "lateral";
  if (t.type === "release") scenario = "release";
  else if (t.type === "internal_family" || t.isInternalFamily) scenario = "internal_family";
  else if (t.type === "free_agent") scenario = "free_agent";
  else if (t.type === "exchange") scenario = "exchange";
  else if (t.isForeign && !t.to) scenario = "foreign_out";
  else if (t.isForeign && t.to) scenario = "foreign_in";
  else if (t.type === "loan" || t.type === "loan_mandatory_rpl" || t.mandatoryBuyout || t.mandatoryBuyoutOnRplRetention) {
    if (t.type === "loan_mandatory_rpl" || t.mandatoryBuyout || t.mandatoryBuyoutOnRplRetention) scenario = "loan_buyout";
    else if (fromInfo.found && toInfo.found && (toInfo.statusTier - fromInfo.statusTier >= 2 || toInfo.score - fromInfo.score >= 16)) scenario = "loan_up";
    else if (fromInfo.found && toInfo.found && (fromInfo.statusTier - toInfo.statusTier >= 1 || fromInfo.score - toInfo.score >= 12)) scenario = "loan_minutes";
    else scenario = "loan_even";
  } else if (fromInfo.found && toInfo.found) {
    const tierDiff = toInfo.statusTier - fromInfo.statusTier;
    const scoreDiff = toInfo.score - fromInfo.score;
    if ((fromInfo.statusTier <= 3 && toInfo.statusTier >= 5) || (tierDiff >= 2 && toInfo.statusTier >= 5) || (scoreDiff >= 25 && toInfo.statusTier >= 5)) {
      scenario = toInfo.statusTier >= 6 ? "promo_top" : "promo_upper";
    } else if (fromInfo.statusTier <= 2 && toInfo.statusTier >= 3) {
      scenario = "fnl_to_rpl";
    } else if (tierDiff >= 1 || scoreDiff >= 12) {
      scenario = "step_up";
    } else if (tierDiff <= -1 || scoreDiff <= -14) {
      scenario = fromInfo.statusTier >= 5 && toInfo.statusTier <= 3 ? "top_to_modest" : "step_down";
    } else if (fromInfo.statusTier >= 5 && toInfo.statusTier >= 5) {
      scenario = "top_rivals";
    }
  }

  const ruPlural = (n: number, one: string, few: string, many: string) => {
    const abs = Math.abs(Math.trunc(n));
    const mod100 = abs % 100;
    const mod10 = abs % 10;
    if (mod100 >= 11 && mod100 <= 19) return many;
    if (mod10 === 1) return one;
    if (mod10 >= 2 && mod10 <= 4) return few;
    return many;
  };

  const statBadge = (() => {
    if (matches < 2) return "";
    if (pos === "ВР" && cs >= 2) return `имея ${cs} ${ruPlural(cs, "сухой матч", "сухих матча", "сухих матчей")} в активе`;
    if (goals >= 4 && assists >= 2) return `оформив ${goals}+${assists} по системе гол+пас`;
    if (goals >= 3) return `забив уже ${goals} ${ruPlural(goals, "мяч", "мяча", "мячей")} в сезоне`;
    if (assists >= 3) return `отдав ${assists} ${ruPlural(assists, "голевую передачу", "голевые передачи", "голевых передач")}`;
    if (matches >= 6 && (goals + assists >= 2 || Number(pObj?.avgRating || 0) >= 6.8 || (Number(pObj?.rating) > 0 && Number(pObj?.rating) <= 10.5 && Number(pObj?.rating) >= 6.8))) return `после ровного отрезка из ${matches} ${ruPlural(matches, "матча", "матчей", "матчей")}`;
    return "";
  })();

  const ageFlavor = ageNum > 0 && ageNum <= 21
    ? `в свои ${ageNum} ${ruPlural(ageNum, "год", "года", "лет")}`
    : (ageNum >= 31 ? `с багажом в ${ageNum} ${ruPlural(ageNum, "год", "года", "лет")}` : "");

  const cap = (s: string) => s ? s.charAt(0).toUpperCase() + s.slice(1) : "";

  const renderByAttempt = (attempt: number): string => {
    const seed = __srvCtx.hashCommentSeed(`${t.id || ""}|${fullName}|${fromName}|${toName}|${t.type || ""}|${historyList.length}|${attempt}`);
    const pIdx = (n: number, salt = 0) => {
      if (n <= 1) return 0;
      let x = (seed ^ Math.imul(attempt + 1, 2654435761) ^ Math.imul(salt + 11, 2246822519)) >>> 0;
      x ^= x >>> 16;
      x = Math.imul(x, 2246822507) >>> 0;
      x ^= x >>> 13;
      return (x >>> 0) % n;
    };
    const role = __srvCtx.getPosRoleRuObj(pos, pIdx(7, 1));
    const whoNom = [surname, role.nom, ageNum <= 21 ? `молодой ${role.nom}` : ageNum >= 31 ? `опытный ${role.nom}` : `${role.nom} ${surname}`][pIdx(3, 2)];
    const toClubRef = `«${toName}»`;
    const toNom = `«${toName}»`;
    const toGen = `клуба «${toName}»`;
    const toDat = `клубу «${toName}»`;
    const toAcc = `клуб «${toName}»`;
    const toPrep = `клубе «${toName}»`;
    const toInst = `клубом «${toName}»`;
    const fromDesc = __srvCtx.getClubDescriptorGen(fromInfo, pIdx(5, 3));
    const toDesc = __srvCtx.getClubDescriptorGen(toInfo, pIdx(5, 4));
    const detailTail = statBadge
      ? `(${statBadge})`
      : ageFlavor
      ? `(${ageFlavor})`
      : (feeAmt >= 6 && feeLabel ? `за ${feeLabel}` : "");

    if (scenario === "promo_top" || scenario === "promo_upper") {
      const leads = [
        `${surname} делает мощный карьерный рывок`,
        `${cap(whoNom)} по делу заслужил долгожданное повышение`,
        `Резкий скачок из ${fromDesc} в стан ${toDesc}`,
        `Яркий отрезок в прошлой команде окупился сполна`,
        `Клуб ${toNom} подписывает голодного до больших побед новичка`,
        `Билет наверх: путь от скромных турнирных задач к борьбе за медали`,
        `Селекция ${toGen} разглядела усиление в составе ${fromDesc}`,
        `Из рабочей среды ${fromName ? `«${fromName}»` : "прошлой команды"} — прямо в обойму фаворита`,
        `Большой трамплин на высший уровень`,
        `Вызов совершенно иного калибра для ${role.gen}`,
        `Громкое повышение: ${surname} меняет скромную прописку на амбиции ${toGen}`,
        `Шанс всей карьеры — дорога в ${toAcc} открыта`
      ];
      const middles = [
        `теперь предстоит выдержать жёсткую конкуренцию за место в основе ${toGen}`,
        `новичок получает шанс доказать свой уровень среди лидеров чемпионата`,
        `впереди борьба за старт в команде с чемпионскими амбициями`,
        `игрок едет навязывать реальную конкуренцию лидерам обоймы`,
        `от ${role.gen} ждут смелости и быстрой адаптации к высоким скоростям`,
        `главная проверка — давление трибун и серьёзные цели ${toGen}`,
        `пора подтвердить, что успехи на прежнем месте не были случайностью`,
        `тренерский штаб рассчитывает на свежесть и настрой в гонке за основу`,
        `каждая тренировка покажет, готов ли он к стандартам большого клуба`,
        `новая среда быстро расставит приоритеты в споре за минуты на поле`
      ];
      const ends = [
        statBadge ? `Уверенная форма (${statBadge}) убедила руководство пойти на сделку.` : ageFlavor ? `Возрастной профиль (${ageFlavor}) идеально лёг в стратегию клуба.` : feeAmt >= 6 && feeLabel ? `Сумма ${feeLabel} подчёркивает серьёзность намерений стороны покупателя.` : `Характер должен помочь быстрее обжиться в новой раздевалке.`,
        `С ближайших туров конкуренция на этой позиции станет заметно острее.`,
        `Времени на долгую раскачку в таком коллективе обычно не дают.`,
        `Подобные переходы нередко открывают чемпионату новых звёзд.`,
        `Ставка здесь сделана на прогресс, а не на прошлые заслуги.`,
        `Для болельщиков ${toGen} это один из самых интригующих ходов окна.`,
        `Адаптация к плотному графику станет главным маркером первых недель.`,
        `Успех этой сделки измерят очки в ключевых матчах весны и осени.`
      ];
      const pat = (seed + attempt) % 4;
      if (pat === 0) return `${leads[pIdx(leads.length, 1)]}: ${middles[pIdx(middles.length, 2)]}.`;
      if (pat === 1) return `${leads[pIdx(leads.length, 1)]} — ${middles[pIdx(middles.length, 2)]}. ${ends[pIdx(ends.length, 3)]}`;
      if (pat === 2) return `Из ${fromDesc} прямиком в ${toAcc}${detailTail ? ` ${detailTail}` : ""}: ${middles[pIdx(middles.length, 2)]}.`;
      return `${cap(middles[pIdx(middles.length, 2)])}. ${ends[pIdx(ends.length, 3)]}`;
    }

    if (scenario === "fnl_to_rpl") {
      const a = [
        `Долгожданный подъём из Первой лиги в элиту`,
        `${surname} открывает новую главу в Премьер-лиге`,
        `После обкатки в ФНЛ ${role.nom} проверяет себя на скоростях РПЛ`,
        `Точная селекция ${toGen} на рынке Первой лиги`,
        `Повышение в статусе: шаг из ФНЛ сразу в элитный дивизион`,
        `Энергия низшей лиги переезжает в расположение ${toGen}`,
        `Свежая кровь из ФНЛ для укрепления состава ${toGen}`
      ];
      const b = [
        `в ${toPrep} сразу придётся доказывать готовность к плотной борьбе`,
        `хорошая возможность закрепиться в высшем эшелоне и заявить о себе`,
        `переход${detailTail ? ` ${detailTail}` : ""} выглядит логичным шагом вверх по лестнице`,
        `штаб рассчитывает на спортивную злость и желание проявить себя среди сильнейших`,
        `адаптация к более жёсткому темпу станет главной задачей первых недель`
      ];
      const pat = (seed + attempt) % 3;
      if (pat === 0) return `${a[pIdx(a.length, 1)]}: ${b[pIdx(b.length, 2)]}.`;
      if (pat === 1) return `${a[pIdx(a.length, 1)]}. ${cap(b[pIdx(b.length, 2)])}.`;
      return `${cap(b[pIdx(b.length, 2)])} — таков главный мотив сделки для ${toGen}.`;
    }

    if (scenario === "step_up") {
      const a = [
        `${surname} поднимается на ступень выше`,
        `Переход в более амбициозный проект — в стан ${toGen}`,
        `Выход на новый уровень конкуренции${detailTail ? ` ${detailTail}` : ""}`,
        `Поступательное движение: после работы в составе ${fromDesc} открывается клуб посерьёзнее`,
        `Новичок сменяет обстановку с прицелом на борьбу в верхней части`,
        `Логичное развитие карьеры для ${role.gen}`,
        `Шаг вперёд по таблице: ${toNom} забирает готового к росту исполнителя`
      ];
      const b = [
        `в новом штабе рассчитывают на быструю отдачу и борьбу за основу`,
        `тактика ${toGen} способна раскрыть лучшие качества ${role.gen}`,
        `свежий вызов должен подстегнуть прогресс уже в ближайших турах`,
        `от новичка ждут не просто глубины скамейки, а реального влияния на игру`,
        `в раздевалке ${toGen} такой голод до побед точно пригодится`,
        `под новые турнирные задачи требуется именно такой по профилю игрок`
      ];
      const pat = (seed + attempt) % 3;
      if (pat === 0) return `${a[pIdx(a.length, 1)]}: ${b[pIdx(b.length, 2)]}.`;
      if (pat === 1) return `${a[pIdx(a.length, 1)]}. ${cap(b[pIdx(b.length, 2)])}.`;
      return `${cap(b[pIdx(b.length, 2)])} — в ${toPrep} видят в этой сделке явный резерв для роста.`;
    }

    if (scenario === "top_to_modest" || scenario === "step_down") {
      const a = [
        `Перезагрузка ради стабильных минут на поле`,
        `Вместо роли игрока ротации ${surname} выбирает регулярную практику`,
        `Осознанный шаг в ${toAcc} за статусом одного из лидеров`,
        `Опыт больших матчей переезжает на помощь ${toDat}`,
        `Ставка на доверие тренера и твёрдое место в стартовой обойме`,
        `Свежий старт без лишнего давления — именно то, что сейчас нужно ${role.dat}`,
        `Шанс снова стать центральной фигурой на поле в футболке ${toGen}`,
        `После высокой конкуренции в прежней команде ${role.nom} ищет максимальный игровой объём`
      ];
      const b = [
        `для ${toGen} появление такого мастера способно серьёзно усилить игру`,
        `в новой схеме ${role.dat} наверняка отведут одну из ключевых ролей`,
        `постоянный игровой тонус поможет быстро вернуть лучшую форму`,
        `болельщики ждут, что прошлый багаж сразу добавит команде класса`,
        `в этой команде от ${role.gen} будет зависеть куда больше, чем на прежнем месте`,
        `авторитет и хладнокровие новичка пригодятся в тяжёлых отрезках календаря`,
        `при регулярном выходе с первых минут отдача не заставит себя ждать`
      ];
      const pat = (seed + attempt) % 3;
      if (pat === 0) return `${a[pIdx(a.length, 1)]}: ${b[pIdx(b.length, 2)]}.`;
      if (pat === 1) return `${cap(b[pIdx(b.length, 2)])}. ${a[pIdx(a.length, 1)]}.`;
      return `${a[pIdx(a.length, 1)]} — в новой среде у ${role.gen} есть все условия снова выйти на первый план.`;
    }

    if (scenario === "top_rivals") {
      const a = [
        `Прямой переход между конкурентами из верхней группы`,
        `Принципиальное усиление для ${toGen}${feeAmt >= 8 && feeLabel ? ` за ${feeLabel}` : ""}`,
        `Громкая перестановка в группе претендентов на медали`,
        `Переезд без необходимости привыкать к давлению борьбы за вершину`,
        `Точечный удар по глубине состава перед решающей частью сезона`,
        `Редкая сделка между амбициозными соседями по таблице`
      ];
      const b = [
        `${surname} без раскачки включится в гонку за стартовый состав`,
        `подобные трансферы напрямую меняют баланс сил наверху`,
        `тренеры получают готового бойца, знающего цену каждого очка`,
        `ожидания к новому ${role.dat} с первых минут будут максимальными`,
        `конкуренция за место на поле сразу взлетает до предела`
      ];
      const pat = (seed + attempt) % 3;
      if (pat === 0) return `${a[pIdx(a.length, 1)]} — ${b[pIdx(b.length, 2)]}.`;
      if (pat === 1) return `${a[pIdx(a.length, 1)]}. ${cap(b[pIdx(b.length, 2)])}.`;
      return `${cap(b[pIdx(b.length, 2)])}, ведь ставки для обоих клубов предельно высоки.`;
    }

    if (scenario === "loan_buyout" || scenario === "loan_up" || scenario === "loan_minutes" || scenario === "loan_even") {
      const loanHeads: Record<string, string[]> = {
        loan_buyout: [
          `Аренда с прицелом на полноценный контракт`,
          `Обязательный выкуп в перспективе мотивирует выкладываться с первого дня`,
          `${toNom} проверяет ${role.acc} в боевых условиях перед оформлением выкупа`,
          `Долгосрочный интерес оформлен через прагматичную аренду`
        ],
        loan_up: [
          `Смелая аренда на повышение в ${toAcc}`,
          `Шанс проявить себя в более статусном клубе без долгого ожидания`,
          `Временный шаг вверх по уровню задач`,
          `Редкая возможность обкататься в обойме сильного коллектива`
        ],
        loan_minutes: [
          `Рабочая командировка ради постоянной игровой практики`,
          `Вместо скамейки ${surname} едет в ${toAcc} за регулярными минутами`,
          `Грамотная аренда для перезапуска сезона и набора игрового ритма`,
          `Временная смена прописки ради гарантированного выхода в старте`
        ],
        loan_even: [
          `Взаимовыгодное арендное решение для обеих сторон`,
          `Прагматичная аренда: ${toNom} закрывает позицию, а ${surname} получает новый импульс`,
          `Короткая перезагрузка в свежем коллективе без трансферных рисков`,
          `Аккуратная сделка по усилению обоймы на ближайший отрезок`
        ]
      };
      const heads = loanHeads[scenario] || loanHeads.loan_even;
      const tails = [
        `Если контакт со штабом сложится быстро, от такого союза выиграют все.`,
        `Для ${toGen} это гибкий вариант укрепления ротации.`,
        `Количество минут на поле станет лучшим ответом о пользе сделки.`,
        `От ${role.gen} ждут быстрой включённости уже на ближайшей тренировке.`,
        `Ближайшие несколько матчей покажут, насколько точным оказался этот выбор.`
      ];
      return (seed + attempt) % 2 === 0
        ? `${heads[pIdx(heads.length, 1)]}. ${tails[pIdx(tails.length, 2)]}`
        : `${tails[pIdx(tails.length, 2)]} ${heads[pIdx(heads.length, 1)]}.`;
    }

    if (scenario === "free_agent") {
      const a = ageNum > 0 && ageNum <= 21
        ? [`Бесплатная находка на перспективу для ${toGen}`, `Без компенсации ${toNom} подписывает ${ageNum}-летнего ${role.acc}`, `Своевременная работа со свободными агентами на вырост`, `Молодой ${role.nom} достаётся клубу бесплатно`]
        : ageNum >= 30
        ? [`Ставка на зрелость и класс без затрат на трансфер`, `Опытный ${surname} пополняет ${toAcc} свободным агентом`, `Бюджетное усиление с внушительным багажом матчей`, `Холодный расчёт: возрастной ${role.nom} закрывает позицию без выкупа`]
        : [`Точный расчёт на рынке свободных агентов`, `${toNom} бесплатно укрепляет нужную зону состава`, `Оперативное подписание без компенсации прежнему клубу`, `Грамотный подбор кадров среди свободных игроков`];
      const b = [
        `новичок добавит вариативности и здоровой конкуренции в раздевалке`,
        `при должном настрое есть все шансы быстро пробиться в старт`,
        `для клубного бюджета такая находка выглядит максимально выгодно`,
        `желание доказать свою нужность после паузы часто даёт быстрый результат`,
        `штаб получает готового исполнителя прямо по ходу сезона`
      ];
      return (seed + attempt) % 2 === 0
        ? `${a[pIdx(a.length, 1)]} — ${b[pIdx(b.length, 2)]}.`
        : `${a[pIdx(a.length, 1)]}. ${cap(b[pIdx(b.length, 2)])}.`;
    }

    if (scenario === "exchange") {
      const swapName = t.exchangePlayerName || pSwap?.name || "напарник по обмену";
      const a = [
        `Редкий для чемпионата прямой размен (${fullName} ⇄ ${swapName})`,
        `Клубы решили кадровые вопросы напрямую, обменявшись футболистами`,
        `Нестандартная сделка между ${fromName ? `командой «${fromName}»` : "партнёрами"} и ${toInst}`,
        `Точечный обмен ресурсами: оба штаба закрыли свои запросы без доплат`
      ];
      const b = [
        `смена декораций нередко помогает заиграть на новом уровне сразу обоим игрокам`,
        `спустя пару туров будет видно, кто извлёк из этого размена больше пользы`,
        `для ${toGen} приход ${role.gen} закрывает актуальную кадровую задачу`,
        `такие сделки всегда добавляют турниру дополнительной интриги`
      ];
      return `${a[pIdx(a.length, 1)]} — ${b[pIdx(b.length, 2)]}.`;
    }

    if (scenario === "foreign_out") {
      const a = [
        `Новый этап за пределами России — ${surname} отправляется в ${toAcc}`,
        `Международный вызов для ${role.gen}${feeLabel ? ` (${feeLabel})` : ""}`,
        `Отъезд в зарубежный чемпионат открывает свежую главу карьеры`,
        `Шаг на иностранный рынок после выступлений за ${fromName ? `клуб «${fromName}»` : "российский клуб"}`
      ];
      const b = [
        `впереди быстрая проверка на новом темпе и в другой футбольной культуре`,
        `хорошая возможность проявить себя против непривычных соперников`,
        `требования нового клуба помогут взглянуть на свою игру по-новому`,
        `удачный старт за рубежом способен вывести карьеру на другой уровень`
      ];
      return `${a[pIdx(a.length, 1)]}: ${b[pIdx(b.length, 2)]}.`;
    }

    if (scenario === "foreign_in") {
      const a = [
        `Международный вектор селекции ${toGen}: приезд легионера`,
        `Свежая кровь из-за рубежа в распоряжении штаба ${toGen}`,
        `${feeAmt >= 8 && feeLabel ? `Статусная покупка из иностранной лиги за ${feeLabel}` : `Зарубежное усиление едет помогать ${toDat}`}`,
        `Иностранное пополнение под ключевые задачи команды`
      ];
      const b = [
        `главный фактор первых недель — насколько быстро новичок адаптируется к лиге`,
        `от ${role.gen} ждут нестандартных ходов и высокого класса работы с мячом`,
        `тренеры рассчитывают оперативно встроить легионера в стартовую обойму`,
        `болельщики ждут от заморского новичка яркого дебюта`
      ];
      return `${a[pIdx(a.length, 1)]} — ${b[pIdx(b.length, 2)]}.`;
    }

    if (scenario === "release") {
      const a = [
        `Досрочное прекращение контракта в клубе «${fromName || "бывшей команде"}»`,
        `Клуб и ${surname} ставят точку в соглашении — впереди рынок свободных агентов`,
        `Разгрузка зарплатной ведомости и свобода выбора следующего шага`,
        `Стороны разошлись мирно: ${surname} выходит на поиски нового проекта`,
        `Выход на рынок без контрактных обязательств`
      ];
      const b = [
        ageNum > 0 && ageNum <= 22 ? `в таком возрасте важно как можно скорее найти команду с практикой` : `с таким опытом без интереса со стороны других команд остаться трудно`,
        `вскоре увидим, кто быстрее всех подпишет игрока бесплатно`,
        `новая обстановка должна пойти на пользу дальнейшей карьере`,
        `для других клубов лиги появляется доступный вариант усиления`
      ];
      return `${a[pIdx(a.length, 1)]} — ${b[pIdx(b.length, 2)]}.`;
    }

    if (scenario === "internal_family") {
      const a = fromInfo.isReserve && !toInfo.isReserve
        ? [`Внутреннее повышение по клубной вертикали`, `Работа во второй команде открыла дорогу в основу для ${role.gen}`, `Собственный резерв подтягивается к главной команде`]
        : [`Кадровая ротация внутри единой клубной системы`, `Перераспределение минут между командами структуры`, `Внутренний перевод в ${toAcc} ради поддержания формы`];
      const b = [
        `знакомые требования позволят включиться без паузы на адаптацию`,
        `тренерский штаб держит футболиста в постоянном фокусе под ближайшие туры`,
        `переход внутри структуры проходит максимально плавно для всех сторон`
      ];
      return `${a[pIdx(a.length, 1)]} — ${b[pIdx(b.length, 2)]}.`;
    }

    const lateralLeads = [
      `Смена обстановки внутри чемпионата: ${surname} перебирается в ${toAcc}`,
      `Равноценный переезд из ${fromDesc} в стан ${toDesc}`,
      `Точечная работа селекции ${toGen}${feeAmt >= 4 && feeLabel ? ` с вложением ${feeLabel}` : ""}`,
      `Новый вызов в знакомой лиге для ${ageNum > 0 && ageNum <= 22 ? `молодого ${role.gen}` : ageNum >= 30 ? `опытного ${role.gen}` : role.gen}`,
      `Свежий импульс: ${surname} меняет форму «${fromName || "бывшего клуба"}» на цвета команды «${toName}»`,
      `Прицельное укрепление важной линии со стороны ${toGen}`,
      `${toNom} берёт адаптированного к лиге футболиста без риска долгой притирки`,
      `Сделка без лишней раскачки: ${surname} готовится к дебюту на новом месте`,
      `Прагматичный трансфер внутри турнира с понятным расчётом на пользу команде`
    ];
    const lateralAngles = [
      statBadge ? `игрок приходит в тонусе (${statBadge}), что обещает быструю отдачу` : `новичок с первых тренировок включится в плотную борьбу за старт`,
      `штаб получает надёжного исполнителя под текущую игровую схему`,
      `новая раздевалка и свежие задачи добавят мотивации на оставшуюся часть сезона`,
      `в обойме ${toGen} появляется дополнительная глубина на непростом отрезке`,
      `конкуренция за место в составе станет заметно острее уже к следующему туру`,
      `минимум адаптационных рисков и понятная роль на футбольном поле`,
      `от ${role.gen} ждут стабильности и уверенных решений в ключевых эпизодах`,
      `такой профиль отлично подходит под динамику ближайших туров`
    ];
    const lateralClosers = [
      `Всё покажет уже ближайший календарный отрезок.`,
      `Дебют не должен заставить себя долго ждать.`,
      `Сделка выглядит сбалансированной по цене и задачам.`,
      `Многое решится по мере налаживания связок на поле.`,
      `Мотивации проявить себя с лучшей стороны здесь точно хватит.`,
      `Шанс закрепиться в старте откроется практически сразу.`
    ];
    const pat = (seed + attempt) % 4;
    if (pat === 0) return `${lateralLeads[pIdx(lateralLeads.length, 1)]} — ${lateralAngles[pIdx(lateralAngles.length, 2)]}.`;
    if (pat === 1) return `${lateralLeads[pIdx(lateralLeads.length, 1)]}. ${cap(lateralAngles[pIdx(lateralAngles.length, 2)])}.`;
    if (pat === 2) return `${cap(lateralAngles[pIdx(lateralAngles.length, 2)])} — именно на это рассчитывает ${toNom}. ${lateralClosers[pIdx(lateralClosers.length, 3)]}`;
    return `${surname} вливается в состав ${toGen}: ${lateralAngles[pIdx(lateralAngles.length, 2)]}. ${lateralClosers[pIdx(lateralClosers.length, 3)]}`;
  };

  let bestCandidate = "";
  let bestPenalty = Infinity;
  for (let attempt = 0; attempt < 180; attempt++) {
    const cand = renderByAttempt(attempt).replace(/\s+/g, " ").trim().slice(0, 280);
    if (!cand) continue;
    if (exactUsed.has(cand.toLowerCase())) continue;

    const toClubMentions = toName ? (cand.split(`«${toName}»`).length - 1) : 0;
    const lowerCand = cand.toLowerCase();
    const roleMentions = ["вратар", "голкипер", "страж", "номер", "защитник", "нападающ", "форвард", "бомбардир", "полузащитник", "хавбек"]
      .reduce((mx, root) => Math.max(mx, lowerCand.split(root).length - 1), 0);
    const multiColon = (cand.match(/:/g) || []).length > 1;
    const candOpen = __srvCtx.extractRuOpeningKey(cand);
    const candStems = __srvCtx.extractRuStems(cand);
    let maxSim = 0;
    let sameOpen = false;
    for (let i = 0; i < recentEntries.length; i++) {
      const r = recentEntries[i];
      if (i < 40 && r.open && candOpen && r.open === candOpen) {
        sameOpen = true;
      }
      const sim = __srvCtx.stemJaccard(candStems, r.stems);
      if (sim > maxSim) maxSim = sim;
    }

    if (!sameOpen && maxSim < 0.28 && toClubMentions <= 1 && roleMentions <= 1 && !multiColon) {
      return cand;
    }
    const penalty = (sameOpen ? 10 : 0) + (toClubMentions > 1 ? 2 : 0) + (roleMentions > 1 ? 2 : 0) + (multiColon ? 1.5 : 0) + maxSim;
    if (penalty < bestPenalty) {
      bestPenalty = penalty;
      bestCandidate = cand;
    }
  }
  return bestCandidate || renderByAttempt(0).replace(/\s+/g, " ").trim().slice(0, 280);
}
function ensureTransferComment(t: any, p?: any, pSwap?: any): string {
  if (!t) return "";
  const existing = typeof t.comment === "string" ? t.comment.trim() : "";
  if (existing) {
    t.comment = existing.slice(0, 280);
    return t.comment;
  }
  const generated = buildTransferCommentary(t, p, pSwap).trim().slice(0, 280);
  if (generated) t.comment = generated;
  return generated;
}
function resolveCompsForTransfer(obj: any): { primary: string; extra: string[] } {
  const seen: string[] = [];
  for (const tid of [obj?.from, obj?.to, obj?.clubId]) {
    if (!tid) continue;
    const c = String(__srvCtx.team(tid)?.comp || "").toLowerCase();
    if (c && !seen.includes(c)) seen.push(c);
  }
  return { primary: seen[0] || "all", extra: seen.slice(1) };
}
__srvCtx.app.get("/api/transfers", (req, res) => {
  try {
    const qComp = String(req.query.comp || "all").trim().toLowerCase();
    const qTeamId = String(req.query.teamId || "").trim();
    const qType = String(req.query.type || "all").trim().toLowerCase();
    const qSearch = String(req.query.q || "").trim().toLowerCase();
    const qLimitRaw = Number(req.query.limit || 400);
    const qLimit = Number.isFinite(qLimitRaw) && qLimitRaw > 0 ? Math.min(800, Math.round(qLimitRaw)) : 400;

    const compOrder = new Map((__srvCtx.db.comps || []).map((c: any, i: number) => [c.id, i]));
    const refDate = __srvCtx.todayMsk();

    const approvedRaw = (Array.isArray(__srvCtx.db.transfers) ? __srvCtx.db.transfers : [])
      .filter((t: any) => t && t.status === "approved");

    const enrichedAll = approvedRaw.map((t: any) => {
      const pObj = t.pid ? __srvCtx.player(t.pid) : null;
      const exObj = t.exchangePid ? __srvCtx.player(t.exchangePid) : null;
      const fromId = t.from && t.from !== "free_agent" ? String(t.from) : null;
      const toId = t.to && t.to !== "free_agent" ? String(t.to) : null;
      const fromTeam = fromId ? __srvCtx.team(fromId) : null;
      const toTeam = toId ? __srvCtx.team(toId) : null;

      const rawType = String(t.type || "").toLowerCase();
      const isMand = rawType === "loan_mandatory_rpl" || !!t.mandatoryBuyout || !!t.mandatoryBuyoutOnRplRetention;
      const isExchange = rawType === "exchange";
      const isFreeAgent = rawType === "free_agent" || !!t.isFreeAgent;
      const isRelease = rawType === "release";
      const isInternal = rawType === "internal_family" || !!t.isInternalFamily;
      const isLoan = !isExchange && (isMand || rawType === "loan" || String(t.transferType || "").toLowerCase().includes("loan"));

      const category = isExchange
        ? "exchange"
        : isMand
          ? "loan_mandatory"
          : isLoan
            ? "loan"
            : isFreeAgent
              ? "free_agent"
              : isRelease
                ? "release"
                : isInternal
                  ? "internal_family"
                  : "transfer";

      const feeAmount = (() => {
        const direct = Number(t.feeAmount);
        if (Number.isFinite(direct) && direct >= 0) return direct;
        return Number(resolveSafeFeeAmount(t)) || 0;
      })();

      const parsedAt = Number(t.at)
        || (t.executedAt ? Date.parse(String(t.executedAt)) : 0)
        || (t.date ? Date.parse(String(t.date)) : 0)
        || 0;

      const fromComp = String(fromTeam?.comp || "").toLowerCase();
      const toComp = String(toTeam?.comp || "").toLowerCase();
      const pAge = pObj?.born ? __srvCtx.ageOn(pObj.born, t.date || refDate) : null;

      return {
        id: t.id,
        pid: t.pid || null,
        pName: pObj?.name || t.playerName || "Игрок",
        pos: pObj?.pos || t.pos || "ЦП",
        age: Number.isFinite(pAge) && pAge > 0 ? pAge : null,
        nation: pObj?.nation || "",
        category,
        type: t.type || category,
        isForeign: !!t.isForeign,
        isInternalFamily: isInternal,
        isMandatoryBuyout: isMand,
        buyerCountry: t.buyerCountry || "",
        buyerFlag: t.buyerFlag || "",
        from: fromId,
        fromName: fromTeam?.name || t.fromName || (isFreeAgent ? "Свободный агент" : "Клуб"),
        fromLogo: fromId ? (__srvCtx.teamLogo(fromId) || "") : "",
        fromComp,
        fromCompName: fromComp ? (__srvCtx.compOf(fromComp)?.name || fromComp.toUpperCase()) : "",
        to: toId,
        toName: toTeam?.name || t.toName || (isRelease ? "Свободный агент" : "Клуб"),
        toLogo: toId ? (__srvCtx.teamLogo(toId) || "") : "",
        toComp,
        toCompName: toComp ? (__srvCtx.compOf(toComp)?.name || toComp.toUpperCase()) : "",
        fee: t.fee || "",
        feeAmount: +feeAmount.toFixed(2),
        buyoutFee: isMand ? (t.buyoutFee || null) : null,
        loanCondition: isMand ? (t.loanCondition || null) : null,
        loanUntil: isLoan ? (t.loanUntil || null) : null,
        loanUntilText: isLoan ? (t.loanUntil ? __srvCtx.ruDateStr(t.loanUntil) : (t.loanUntilText || null)) : null,
        sellOnPercent: Number(t.sellOnPercent) || 0,
        exchangePid: t.exchangePid || null,
        exchangePName: exObj?.name || t.exchangePlayerName || null,
        exchangePos: exObj?.pos || t.exchangePlayerPos || null,
        date: t.date || (t.executedAt ? String(t.executedAt).slice(0, 10) : ""),
        gameDate: t.gameDate || null,
        at: parsedAt,
        comment: typeof t.comment === "string" && t.comment.trim()
          ? t.comment.trim()
          : (typeof t.note === "string" ? t.note.trim() : "")
      };
    }).sort((a: any, b: any) => (b.at || 0) - (a.at || 0) || String(b.date || "").localeCompare(String(a.date || "")));

    const summary = {
      total: enrichedAll.length,
      transfers: enrichedAll.filter((x: any) => x.category === "transfer" && !x.isForeign).length,
      loans: enrichedAll.filter((x: any) => x.category === "loan" || x.category === "loan_mandatory").length,
      exchanges: enrichedAll.filter((x: any) => x.category === "exchange").length,
      freeAgents: enrichedAll.filter((x: any) => x.category === "free_agent").length,
      releases: enrichedAll.filter((x: any) => x.category === "release").length,
      foreign: enrichedAll.filter((x: any) => x.isForeign).length,
      internalFamily: enrichedAll.filter((x: any) => x.category === "internal_family").length,
      totalVolumeMln: +enrichedAll
        .filter((x: any) => x.category !== "release" && x.category !== "internal_family")
        .reduce((s: number, x: any) => s + (Number(x.feeAmount) || 0), 0)
        .toFixed(2)
    };

    const compIds = new Set<string>();
    const teamMap = new Map<string, { id: string; name: string; logo: string; comp: string; compName: string }>();
    for (const item of enrichedAll) {
      if (item.fromComp) compIds.add(item.fromComp);
      if (item.toComp) compIds.add(item.toComp);
      if (item.from) {
        teamMap.set(item.from, {
          id: item.from,
          name: item.fromName,
          logo: item.fromLogo,
          comp: item.fromComp,
          compName: item.fromCompName
        });
      }
      if (item.to) {
        teamMap.set(item.to, {
          id: item.to,
          name: item.toName,
          logo: item.toLogo,
          comp: item.toComp,
          compName: item.toCompName
        });
      }
    }

    const comps = Array.from(compIds)
      .sort((a, b) => (Number(compOrder.get(a) ?? 99) - Number(compOrder.get(b) ?? 99)) || a.localeCompare(b))
      .map((id) => ({ id, name: __srvCtx.compOf(id)?.name || id.toUpperCase() }));
    const teams = Array.from(teamMap.values()).sort((a, b) => a.name.localeCompare(b.name, "ru"));

    const filtered = enrichedAll.filter((item: any) => {
      if (qComp && qComp !== "all" && item.fromComp !== qComp && item.toComp !== qComp) return false;
      if (qTeamId && item.from !== qTeamId && item.to !== qTeamId) return false;
      if (qType && qType !== "all") {
        if (qType === "loan") {
          if (item.category !== "loan" && item.category !== "loan_mandatory") return false;
        } else if (qType === "foreign") {
          if (!item.isForeign) return false;
        } else if (item.category !== qType) {
          return false;
        }
      }
      if (qSearch) {
        const hay = `${item.pName} ${item.exchangePName || ""} ${item.fromName} ${item.toName} ${item.buyerCountry} ${item.comment}`.toLowerCase();
        if (!hay.includes(qSearch)) return false;
      }
      return true;
    });

    res.json({
      season: __srvCtx.S(),
      transferWindow: getTransferWindowState(),
      summary,
      comps,
      teams,
      totalFiltered: filtered.length,
      transfers: filtered.slice(0, qLimit)
    });
  } catch (err: any) {
    console.error("[GET /api/transfers]", err);
    return __srvCtx.fail(res, err?.message || "Ошибка загрузки трансферов", 500);
  }
});
function enrichClubWatchlist(teamId: string) {
  const rawList = (Array.isArray(__srvCtx.db.clubWatchlist) ? __srvCtx.db.clubWatchlist : []).filter((w: any) => w && w.teamId === teamId);
  if (!rawList.length) return [];
  const pids = new Set(rawList.map((w: any) => w.playerId).filter(Boolean));
  const seasonStatsByPid: Record<string, {
    games: number;
    starts: number;
    minutes: number;
    goals: number;
    assists: number;
    shots: number;
    xg: number;
    tackles: number;
    saves: number;
    cleanSheets: number;
    conceded: number;
    yc: number;
    rc: number;
    ratingSum: number;
    ratingCount: number;
  }> = {};
  if (pids.size > 0) {
    const curS = __srvCtx.S();
    for (const f of __srvCtx.db.fixtures || []) {
      if (f.status !== "done" || (f.season || curS) !== curS || !f.st?.players) continue;
      let fRatingsByPid: Map<string, number> | null = null;
      const getFixtureRatings = () => {
        if (fRatingsByPid) return fRatingsByPid;
        fRatingsByPid = new Map();
        const mObj = __srvCtx.getMatch(f.id);
        const ratingsArr = Array.isArray(mObj?.ratings) && mObj.ratings.length
          ? mObj.ratings
          : (mObj ? __srvCtx.computeMatchRatings(mObj, f, __srvCtx.tn(f.home), __srvCtx.tn(f.away)) : []);
        for (const r of ratingsArr) {
          const rPid = r?.playerId || r?.id;
          if (rPid && r.rating != null && r.rating !== "" && Number.isFinite(Number(r.rating)) && Number(r.rating) > 0) fRatingsByPid.set(rPid, Number(r.rating));
        }
        return fRatingsByPid;
      };
      for (const pid of pids) {
        const ps = f.st.players[pid];
        if (!ps) continue;
        const pObj = __srvCtx.player(pid);
        const isGkPos = (pObj?.pos || ps.pos) === "ВР";
        const minVal = Number(ps.min || 0);
        const played = minVal > 0 || ps.started === true || Number(ps.g || 0) > 0 || Number(ps.a || 0) > 0 || Number(ps.sv || 0) > 0 || Number(ps.tk || 0) > 0 || Number(ps.sh || 0) > 0;
        const hasBenchCard = !played && (Number(ps.yc || 0) > 0 || Number(ps.rc || 0) > 0);
        if (!played && !hasBenchCard) continue;
        const side = (ps.side === "home" || ps.side === "away") ? ps.side : (f.home !== f.away ? (ps.t === f.away ? "away" : (ps.t === f.home ? "home" : null)) : null);
        const hg = typeof f.hg === "number" ? f.hg : (typeof f.homeScore === "number" ? f.homeScore : Number(f.st?.teams?.home?.g || 0));
        const ag = typeof f.ag === "number" ? f.ag : (typeof f.awayScore === "number" ? f.awayScore : Number(f.st?.teams?.away?.g || 0));
        const oppGoals = side === "away" ? hg : (side === "home" ? ag : 0);
        const csVal = played
          ? (isGkPos
            ? (Number(ps.cs || 0) > 0 || (side !== null && oppGoals === 0 && minVal >= 45) ? 1 : 0)
            : (side !== null && oppGoals === 0 && minVal >= 45 ? 1 : 0))
          : 0;

        if (!seasonStatsByPid[pid]) {
          seasonStatsByPid[pid] = {
            games: 0,
            starts: 0,
            minutes: 0,
            goals: 0,
            assists: 0,
            shots: 0,
            xg: 0,
            tackles: 0,
            saves: 0,
            cleanSheets: 0,
            conceded: 0,
            yc: 0,
            rc: 0,
            ratingSum: 0,
            ratingCount: 0
          };
        }
        const st = seasonStatsByPid[pid];
        if (played) {
          st.games += 1;
          if (ps.started === true) st.starts += 1;
          st.minutes += minVal;
          st.goals += Number(ps.g || 0);
          st.assists += Number(ps.a || 0);
          st.shots += Number(ps.sh || 0);
          st.xg = +(st.xg + Number(ps.xg || 0)).toFixed(2);
          st.tackles += Number(ps.tk || 0);
          if (isGkPos) st.saves += Number(ps.sv || 0);
          st.cleanSheets += csVal;
          st.conceded += oppGoals;
          const rMap = getFixtureRatings();
          if (rMap.has(pid)) {
            st.ratingSum += rMap.get(pid) || 0;
            st.ratingCount += 1;
          }
        }
        st.yc += Number(ps.yc || 0);
        st.rc += Number(ps.rc || 0);
      }
    }
  }
  const refDate = __srvCtx.todayMsk();
  const pendingOfferPids = new Set((__srvCtx.db.transfers || []).filter((tr: any) => tr.status === "pending" && tr.to === teamId && tr.pid).map((tr: any) => tr.pid));
  const ownComp = __srvCtx.team(teamId)?.comp || "rpl";
  return rawList.map((w: any) => {
    const p = w.playerId ? __srvCtx.player(w.playerId) : null;
    const isFreeAgent = Boolean(p && !p.teamId && !p.abroadClub);
    const isOwnPlayer = Boolean(p && p.teamId === teamId);
    const currentTeamObj = p?.teamId ? __srvCtx.team(p.teamId) : null;
    const currentTeamName = p
      ? (p.teamId ? __srvCtx.tn(p.teamId) : (p.abroadClub ? `${p.abroadClub}${p.abroadCountry ? ` (${p.abroadCountry})` : ""}` : "Свободный агент"))
      : (w.customTeam || "Зарубежный / внешний клуб");
    const currentCompName = currentTeamObj
      ? (__srvCtx.compOf(currentTeamObj.comp)?.name || currentTeamObj.comp || "")
      : (p?.abroadClub ? "Зарубежный клуб" : (p ? "Свободные агенты" : "Внешний игрок"));
    const rawSt = p ? (seasonStatsByPid[p.id] || {
      games: 0, starts: 0, minutes: 0, goals: 0, assists: 0, shots: 0, xg: 0, tackles: 0, saves: 0, cleanSheets: 0, conceded: 0, yc: 0, rc: 0, ratingSum: 0, ratingCount: 0
    }) : null;
    const scoutMeta = p && __srvCtx.db.scoutWatchlist ? __srvCtx.db.scoutWatchlist[p.id] : null;
    const computedAvg = rawSt && rawSt.ratingCount > 0 ? +(rawSt.ratingSum / rawSt.ratingCount).toFixed(2) : null;
    const avgRating = computedAvg !== null ? computedAvg : (scoutMeta?.avgRating ? Number(scoutMeta.avgRating) : null);
    const st = rawSt ? {
      games: rawSt.games,
      starts: rawSt.starts,
      minutes: rawSt.minutes,
      goals: rawSt.goals,
      assists: rawSt.assists,
      shots: rawSt.shots,
      xg: rawSt.xg,
      tackles: rawSt.tackles,
      saves: rawSt.saves,
      cleanSheets: rawSt.cleanSheets,
      conceded: rawSt.conceded,
      yc: rawSt.yc,
      rc: rawSt.rc,
      avgRating
    } : null;
    const clubChanged = Boolean(p && w.addedTeamName && w.addedTeamName !== currentTeamName);
    const becameFreeAgent = Boolean(p && isFreeAgent && w.addedTeamName && w.addedTeamName !== "Свободный агент");
    return {
      id: w.id,
      teamId: w.teamId,
      playerId: p ? p.id : null,
      isCustom: !p,
      name: p?.name || w.customName || "Игрок",
      pos: p?.pos || w.customPos || "ЦП",
      altPositions: p ? __srvCtx.normalizeAltPositions(p.altPositions, p.pos) : [],
      born: p?.born || null,
      age: p ? __srvCtx.ageOfPlayer(p) : (w.customAge || null),
      nation: p?.nation || w.customCountry || "Россия",
      isLegionnaire: p ? __srvCtx.isLegionnaire(p) : false,
      playedForOtherNationalTeam: p ? !!(p.playedForOtherNationalTeam || p.otherNationalTeam && __srvCtx.norm(p.otherNationalTeam) !== "россия") : false,
      style: p?.style || "",
      currentTeamId: p?.teamId || null,
      currentTeamName,
      currentTeamLogo: p?.teamId ? __srvCtx.teamLogo(p.teamId) : null,
      currentCompName,
      isFreeAgent,
      isOwnPlayer,
      isAbroad: Boolean((p && p.abroadClub) || !p),
      available: p ? __srvCtx.isAvail(p, refDate, currentTeamObj?.comp || ownComp) : true,
      unavailText: p ? __srvCtx.unavailText(p, refDate, currentTeamObj?.comp || ownComp) : "",
      loanFrom: p?.loanFrom || null,
      loanUntil: p?.loanUntil || null,
      seasonStats: st,
      hasPendingOffer: p ? pendingOfferPids.has(p.id) : false,
      clubChanged,
      becameFreeAgent,
      priority: w.priority || "medium",
      targetFee: w.targetFee || "",
      plannedType: w.plannedType || (isFreeAgent ? "free_agent" : "transfer"),
      note: w.note || "",
      addedAt: w.addedAt || Date.now(),
      addedTeamName: w.addedTeamName || ""
    };
  }).sort((a: any, b: any) => {
    const prioOrd: Record<string, number> = { high: 0, medium: 1, low: 2 };
    const pa = prioOrd[a.priority] ?? 1;
    const pb = prioOrd[b.priority] ?? 1;
    return pa - pb || (b.addedAt || 0) - (a.addedAt || 0);
  });
}
__srvCtx.app.post("/api/club/transfer/respond", __srvCtx.needClub, (req, res) => {
  const { transferId, action, comment } = req.body;
  const t = __srvCtx.db.transfers.find((x) => x.id === transferId);
  if (!t || t.status !== "pending") return __srvCtx.fail(res, "\u0417\u0430\u044F\u0432\u043A\u0430 \u043D\u0430 \u0442\u0440\u0430\u043D\u0441\u0444\u0435\u0440 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u0430 \u0438\u043B\u0438 \u0443\u0436\u0435 \u0437\u0430\u0432\u0435\u0440\u0448\u0435\u043D\u0430");
  if (t.from !== req.tid && t.to !== req.tid) {
    return __srvCtx.fail(res, "\u042D\u0442\u043E\u0442 \u0442\u0440\u0430\u043D\u0441\u0444\u0435\u0440 \u043D\u0435 \u043E\u0442\u043D\u043E\u0441\u0438\u0442\u0441\u044F \u043A \u0432\u0430\u0448\u0435\u043C\u0443 \u043A\u043B\u0443\u0431\u0443");
  }
  if (action === "approve") {
    t.clubApproval = "approved";
    t.clubRespondedAt = (/* @__PURE__ */ new Date()).toISOString();
    if (comment) t.clubComment = String(comment).slice(0, 200);
    const executed = executeTransferIfBothApproved(t);
    const isScheduled = t.status === "scheduled";
    __srvCtx.save(["transfers", "teams", "budgetHistory"]);
    return res.json({
      ok: 1,
      approved: true,
      executed,
      scheduled: isScheduled,
      message: executed
        ? "\u0421\u0434\u0435\u043B\u043A\u0430 \u043E\u043A\u043E\u043D\u0447\u0430\u0442\u0435\u043B\u044C\u043D\u043E \u0441\u043E\u0433\u043B\u0430\u0441\u043E\u0432\u0430\u043D\u0430 \u0438 \u0437\u0430\u0432\u0435\u0440\u0448\u0435\u043D\u0430! \u0424\u0443\u0442\u0431\u043E\u043B\u0438\u0441\u0442 \u043F\u0435\u0440\u0435\u0432\u0435\u0434\u0435\u043D \u0432 \u0441\u043E\u0441\u0442\u0430\u0432."
        : isScheduled
          ? `\u0421\u0434\u0435\u043B\u043A\u0430 \u0441\u043E\u0433\u043B\u0430\u0441\u043E\u0432\u0430\u043D\u0430! \u0422\u0430\u043A \u043A\u0430\u043A \u0442\u0440\u0430\u043D\u0441\u0444\u0435\u0440\u043D\u043E\u0435 \u043E\u043A\u043D\u043E \u0437\u0430\u043A\u0440\u044B\u0442\u043E, \u043F\u0435\u0440\u0435\u0445\u043E\u0434 ${t.playerName} \u0432\u0441\u0442\u0443\u043F\u0438\u0442 \u0432 \u0441\u0438\u043B\u0443 \u043F\u0440\u0438 \u043E\u0442\u043A\u0440\u044B\u0442\u0438\u0438 \u0441\u043B\u0435\u0434\u0443\u044E\u0449\u0435\u0433\u043E \u0422\u041E.`
          : "\u0412\u044B \u0434\u0430\u043B\u0438 \u0441\u043E\u0433\u043B\u0430\u0441\u0438\u0435 \u043D\u0430 \u0441\u0434\u0435\u043B\u043A\u0443. \u041E\u0436\u0438\u0434\u0430\u0435\u0442\u0441\u044F \u0444\u0438\u043D\u0430\u043B\u044C\u043D\u043E\u0435 \u043F\u043E\u0434\u0442\u0432\u0435\u0440\u0436\u0434\u0435\u043D\u0438\u0435 \u043E\u0442 \u0430\u0434\u043C\u0438\u043D\u0438\u0441\u0442\u0440\u0430\u0442\u043E\u0440\u0430 \u043B\u0438\u0433\u0438."
    });
  } else {
    t.clubApproval = "rejected";
    t.status = "rejected";
    t.rejectReason = `\u041E\u0442\u043A\u043B\u043E\u043D\u0435\u043D\u043E \u0432\u043B\u0430\u0434\u0435\u043B\u044C\u0446\u0435\u043C \u043A\u043B\u0443\u0431\u0430 \xAB${__srvCtx.tn(req.tid)}\xBB`;
    if (t.from === req.tid && t.pid) {
      try {
        const pObj = __srvCtx.player(t.pid);
        const mood = pObj ? __srvCtx.computePlayerMood(__srvCtx.getMoraleCtx(), pObj) : null;
        if (mood && (mood.wantsToLeave || mood.score < 52)) {
          __srvCtx.recordTransferRejectionDramaImpact(__srvCtx.getDramaCtx(), req.tid, t.pid);
        }
      } catch {}
    }
    __srvCtx.save(["transfers", "clubDrama"]);
    return res.json({ ok: 1, rejected: true, message: `\u0412\u044B \u043E\u0442\u043A\u043B\u043E\u043D\u0438\u043B\u0438 \u0441\u0434\u0435\u043B\u043A\u0443 \u043F\u043E \u0438\u0433\u0440\u043E\u043A\u0443 ${t.playerName}.` });
  }
});
__srvCtx.app.post("/api/club/transfer/cancel", __srvCtx.needClub, (req, res) => {
  const transferId = String(req.body?.transferId || "").trim();
  if (!transferId) return __srvCtx.fail(res, "Укажите трансфер для отмены");
  const list = __srvCtx.db.transfers || [];
  const idx = list.findIndex((x) => x.id === transferId);
  if (idx === -1) return __srvCtx.fail(res, "Заявка на трансфер не найдена", 404);
  const t = list[idx];
  if (t.to !== req.tid) {
    return __srvCtx.fail(res, "Вы можете отменять только исходящие предложения вашего клуба", 403);
  }
  if (t.status !== "pending") {
    return __srvCtx.fail(res, "Заявка уже закрыта или обработана");
  }
  const clubPending = t.type === "free_agent" ? true : (t.clubApproval || "pending") === "pending";
  const adminPending = (t.adminApproval || "pending") === "pending";
  if (!clubPending || !adminPending) {
    return __srvCtx.fail(res, "Нельзя отменить заявку: по ней уже поступил ответ от клуба или администратора");
  }
  list.splice(idx, 1);
  __srvCtx.save("transfers");
  return res.json({
    ok: 1,
    cancelled: true,
    transferId,
    message: `Исходящее предложение по игроку ${t.playerName || "игроку"} отменено.`
  });
});
__srvCtx.app.post("/api/club/foreign-offer/respond", __srvCtx.needClub, (req, res) => {
  const { offerId, action, comment } = req.body;
  try {
    const result = respondToForeignOffer(__srvCtx.db, offerId, action, req.tid, comment);
    __srvCtx.save("transfers");
    res.json({ ok: 1, ...result });
  } catch (err) {
    __srvCtx.fail(res, err.message || "\u041E\u0448\u0438\u0431\u043A\u0430 \u043E\u0431\u0440\u0430\u0431\u043E\u0442\u043A\u0438 \u0437\u0430\u0440\u0443\u0431\u0435\u0436\u043D\u043E\u0433\u043E \u043F\u0440\u0435\u0434\u043B\u043E\u0436\u0435\u043D\u0438\u044F");
  }
});
__srvCtx.app.post("/api/club/scout-request", __srvCtx.admin, __srvCtx.needClub, async (req, res) => {
  if (!__srvCtx.db.settings?.transferWindow?.isOpen) {
    return __srvCtx.fail(res, "Трансферное окно закрыто — зарубежные клубы сейчас только следят за игроками и не отправляют официальные предложения.");
  }
  const t = __srvCtx.team(req.tid);
  if (!t) return __srvCtx.fail(res, "Клуб не найден");
  const sq = __srvCtx.squadOf(req.tid);
  if (!sq.length) return __srvCtx.fail(res, "В составе клуба нет игроков для скаутинга");
  const pScore = (p: any) => {
    const mvMln = __srvCtx.getForeignPlayerMvMln(p);
    return (Number(p?.goals) || 0) * 3 + (Number(p?.assists) || 0) * 2 + (Number(p?.matches) || 0) * 0.5 + mvMln * 1.5;
  };
  const sorted = [...sq].sort((a, b) => pScore(b) - pScore(a));
  const pendingPids = new Set((__srvCtx.db.foreignOffers || []).filter((o) => o.status === "pending").map((o) => o.pid || o.playerId));
  const requestedPlayer = req.body?.playerId ? sorted.find((p) => p.id === req.body.playerId) : null;
  const candidate = requestedPlayer || sorted.find((p) => !pendingPids.has(p.id)) || sorted[0];
  try {
    const seasonProfile = __srvCtx.collectPlayerSeasonScoutProfile(__srvCtx.db, candidate.id);
    const clubCtx = __srvCtx.getClubLeagueContext(__srvCtx.db, t);
    const offer = await createForeignOfferWithAI({
      player: candidate,
      club: t,
      db2: __srvCtx.db,
      clubCtx,
      seasonStats: seasonProfile,
      triggerReason: req.body?.reason || undefined,
      performanceReason: req.body?.reason || undefined
    });
    if (!__srvCtx.db.foreignOffers) __srvCtx.db.foreignOffers = [];
    __srvCtx.db.foreignOffers.push(offer);
    if (!__srvCtx.db.transfers) __srvCtx.db.transfers = [];
    __srvCtx.db.transfers.push({
      id: "tr_" + offer.id,
      pid: offer.pid,
      playerName: offer.playerName,
      pos: offer.pos,
      from: t.id,
      fromName: t.name,
      to: null,
      toName: offer.buyerClub,
      isForeign: true,
      buyerCountry: offer.buyerCountry,
      buyerFlag: offer.buyerFlag,
      type: offer.type,
      ...(offer.type === "loan" ? {
        transferType: offer.transferType,
        loanDuration: offer.loanDuration,
        loanDurationLabel: offer.loanDurationLabel,
        loanUntil: offer.loanUntil,
        loanUntilText: offer.loanUntilText,
        loanTerm: offer.loanTerm
      } : {}),
      fee: offer.fee,
      feeAmount: offer.feeAmount,
      date: offer.date.slice(0, 10),
      at: Date.now(),
      status: "pending",
      clubApproval: "pending",
      adminApproval: "approved",
      note: offer.scoutReport,
      foreignOfferId: offer.id
    });
    __srvCtx.save(["foreignOffers", "transfers"]);
    const offerTypeDesc = offer.type === "loan"
      ? `аренда${offer.loanDurationLabel ? ` ${offer.loanDurationLabel}` : ""}${offer.loanUntilText ? ` до ${offer.loanUntilText}` : ""}`
      : "полноценный трансфер";
    __srvCtx.tgComp(t?.comp || "rpl", `\u{1F30D} <b>\u041D\u043E\u0432\u044B\u0439 \u0437\u0430\u0440\u0443\u0431\u0435\u0436\u043D\u044B\u0439 \u0437\u0430\u043F\u0440\u043E\u0441!</b>
\u041A\u043B\u0443\u0431 \xAB${__srvCtx.esc(offer.buyerClub)}\xBB (${__srvCtx.esc(offer.buyerCountry)}) \u0441\u0434\u0435\u043B\u0430\u043B \u043E\u0444\u0438\u0446\u0438\u0430\u043B\u044C\u043D\u043E\u0435 \u043F\u0440\u0435\u0434\u043B\u043E\u0436\u0435\u043D\u0438\u0435 (${__srvCtx.esc(offerTypeDesc)}) \u043F\u043E \u0438\u0433\u0440\u043E\u043A\u0443 <b>${__srvCtx.esc(offer.playerName)}</b> (\xAB${__srvCtx.esc(offer.clubName)}\xBB) \u043D\u0430 \u0441\u0443\u043C\u043C\u0443 <b>${__srvCtx.esc(offer.fee)}</b>!`, { ruleKey: "transfersAndNews", kind: "foreign_offer", onlyMatchTv: true });
    res.json({ ok: 1, offer, message: `\u041F\u043E\u0441\u0442\u0443\u043F\u0438\u043B\u043E \u043F\u0440\u0435\u0434\u043B\u043E\u0436\u0435\u043D\u0438\u0435 \u043E\u0442 \xAB${offer.buyerClub}\xBB (${offer.buyerCountry}) \u043D\u0430 \u0441\u0443\u043C\u043C\u0443 ${offer.fee}!` });
  } catch (err: any) {
    __srvCtx.fail(res, err?.message || "\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u043F\u043E\u043B\u0443\u0447\u0438\u0442\u044C \u043F\u0440\u0435\u0434\u043B\u043E\u0436\u0435\u043D\u0438\u0435 \u0441\u043A\u0430\u0443\u0442\u043E\u0432", Number(err?.status) || 500);
  }
});
__srvCtx.app.get("/api/foreign-offers", (req, res) => {
  res.json((__srvCtx.db.foreignOffers || []).map(enrichForeignOfferForClient));
});
__srvCtx.app.post("/api/club/watchlist/add", __srvCtx.needClub, (req, res) => {
  if (!Array.isArray(__srvCtx.db.clubWatchlist)) __srvCtx.db.clubWatchlist = [];
  const playerId = String(req.body?.playerId || "").trim();
  const customName = __srvCtx.cleanTxt(String(req.body?.customName || ""), 80);
  const customPos = String(req.body?.customPos || "ЦП").trim().toUpperCase().slice(0, 8) || "ЦП";
  const customTeam = __srvCtx.cleanTxt(String(req.body?.customTeam || ""), 80);
  const customCountry = __srvCtx.cleanTxt(String(req.body?.customCountry || ""), 40);
  const customAgeRaw = Number(req.body?.customAge);
  const customAge = Number.isFinite(customAgeRaw) && customAgeRaw >= 14 && customAgeRaw <= 50 ? Math.round(customAgeRaw) : null;
  const priorityRaw = String(req.body?.priority || "medium").toLowerCase();
  const priority = ["high", "medium", "low"].includes(priorityRaw) ? priorityRaw : "medium";
  const targetFee = __srvCtx.cleanTxt(String(req.body?.targetFee || ""), 40);
  const plannedTypeRaw = String(req.body?.plannedType || "").toLowerCase();
  const note = __srvCtx.cleanTxt(String(req.body?.note || ""), 300);

  const p = playerId ? __srvCtx.player(playerId) : null;
  if (playerId && !p) return __srvCtx.fail(res, "Игрок не найден", 404);
  if (!p && !customName) return __srvCtx.fail(res, "Выберите игрока из базы или введите имя игрока");

  const dup = p
    ? __srvCtx.db.clubWatchlist.find((w: any) => w.teamId === req.tid && w.playerId === p.id)
    : __srvCtx.db.clubWatchlist.find((w: any) => w.teamId === req.tid && !w.playerId && __srvCtx.norm(w.customName) === __srvCtx.norm(customName));
  if (dup) {
    return __srvCtx.fail(res, `${p ? p.name : customName} уже находится на карандаше у вашего клуба`);
  }

  const isFree = Boolean(p && !p.teamId && !p.abroadClub);
  const plannedType = ["transfer", "loan", "free_agent"].includes(plannedTypeRaw)
    ? plannedTypeRaw
    : (isFree ? "free_agent" : "transfer");
  const addedTeamName = p
    ? (p.teamId ? __srvCtx.tn(p.teamId) : (p.abroadClub ? `${p.abroadClub}${p.abroadCountry ? ` (${p.abroadCountry})` : ""}` : "Свободный агент"))
    : (customTeam || "Зарубежный / внешний клуб");

  const entry = {
    id: __srvCtx.uid(),
    teamId: req.tid,
    playerId: p ? p.id : null,
    customName: p ? "" : customName,
    customPos: p ? "" : customPos,
    customTeam: p ? "" : customTeam,
    customCountry: p ? "" : customCountry,
    customAge: p ? null : customAge,
    priority,
    targetFee,
    plannedType,
    note,
    addedAt: Date.now(),
    addedTeamName
  };
  __srvCtx.db.clubWatchlist.unshift(entry);
  __srvCtx.save("clubWatchlist");
  const watchlist = enrichClubWatchlist(req.tid);
  res.json({
    ok: 1,
    item: watchlist.find((x: any) => x.id === entry.id) || entry,
    watchlist,
    message: `${p ? p.name : customName} поставлен на карандаш`
  });
});
__srvCtx.app.post("/api/club/watchlist/update", __srvCtx.needClub, (req, res) => {
  if (!Array.isArray(__srvCtx.db.clubWatchlist)) __srvCtx.db.clubWatchlist = [];
  const id = String(req.body?.id || "").trim();
  const w = __srvCtx.db.clubWatchlist.find((x: any) => x.id === id && x.teamId === req.tid);
  if (!w) return __srvCtx.fail(res, "Запись на карандаше не найдена", 404);
  if (req.body?.priority !== void 0) {
    const pr = String(req.body.priority).toLowerCase();
    if (["high", "medium", "low"].includes(pr)) w.priority = pr;
  }
  if (req.body?.targetFee !== void 0) {
    w.targetFee = __srvCtx.cleanTxt(String(req.body.targetFee || ""), 40);
  }
  if (req.body?.plannedType !== void 0) {
    const pt = String(req.body.plannedType).toLowerCase();
    if (["transfer", "loan", "free_agent"].includes(pt)) w.plannedType = pt;
  }
  if (req.body?.note !== void 0) {
    w.note = __srvCtx.cleanTxt(String(req.body.note || ""), 300);
  }
  __srvCtx.save("clubWatchlist");
  res.json({
    ok: 1,
    watchlist: enrichClubWatchlist(req.tid),
    message: "План по игроку обновлён"
  });
});
__srvCtx.app.post("/api/club/watchlist/remove", __srvCtx.needClub, (req, res) => {
  if (!Array.isArray(__srvCtx.db.clubWatchlist)) __srvCtx.db.clubWatchlist = [];
  const id = String(req.body?.id || "").trim();
  const pid = String(req.body?.playerId || "").trim();
  const before = __srvCtx.db.clubWatchlist.length;
  __srvCtx.db.clubWatchlist = __srvCtx.db.clubWatchlist.filter((x: any) => {
    if (x.teamId !== req.tid) return true;
    if (id && x.id === id) return false;
    if (pid && x.playerId === pid) return false;
    return true;
  });
  if (__srvCtx.db.clubWatchlist.length === before) return __srvCtx.fail(res, "Игрок не найден на карандаше", 404);
  __srvCtx.save("clubWatchlist");
  res.json({
    ok: 1,
    watchlist: enrichClubWatchlist(req.tid),
    message: "Игрок убран с карандаша"
  });
});
function enrichClubCoachWatchlist(teamId: string, includePortrait = false) {
  const rawList = (Array.isArray(__srvCtx.db.clubCoachWatchlist) ? __srvCtx.db.clubCoachWatchlist : []).filter((w: any) => w && w.teamId === teamId);
  if (!rawList.length) return [];
  const pendingOfferStaffIds = new Set(
    (__srvCtx.db.staffOffers || []).filter((o: any) => o.status === "pending" && o.to === teamId && o.staffId).map((o: any) => o.staffId)
  );
  return rawList.map((w: any) => {
    const m = w.staffId ? __srvCtx.findCoachMemberById(w.staffId) : null;
    const isFreeAgent = Boolean(m && (!m.teamId || m.freeAgent));
    const isOwnCoach = Boolean(m && m.teamId === teamId);
    const curTeamObj = m?.teamId ? __srvCtx.team(m.teamId) : null;
    const currentTeamName = m
      ? (m.teamId && curTeamObj
        ? curTeamObj.name
        : (m.formerClub ? `Свободный тренер (экс-${m.formerClub})` : "Свободный тренер"))
      : (w.customTeam || "Зарубежный / внешний клуб");
    const currentCompName = curTeamObj
      ? (__srvCtx.compOf(curTeamObj.comp)?.name || curTeamObj.comp || "")
      : (m ? "Рынок свободных тренеров" : "Внешний специалист");
    const rec = m ? __srvCtx.computeCoachRecord(m, false) : null;
    const clubChanged = Boolean(m && w.addedTeamName && w.addedTeamName !== currentTeamName);
    const becameFreeAgent = Boolean(m && isFreeAgent && w.addedTeamName && !String(w.addedTeamName).startsWith("Свободный"));
    const role = m?.role || w.customRole || w.plannedRole || "head";
    return {
      id: w.id,
      teamId: w.teamId,
      staffId: m ? m.id : null,
      isCustom: !m,
      name: m?.name || w.customName || "Тренер",
      role,
      roleTitle: m?.roleTitle || __srvCtx.STAFF_ROLES[role]?.title || role,
      custom: Boolean(m && String(m.role).startsWith("c_")),
      age: m?.age || w.customAge || null,
      nationality: m?.nationality || w.customCountry || "",
      style: includePortrait ? (m?.style || "") : "",
      styleTitle: includePortrait ? (m?.styleTitle || w.customStyle || "") : "",
      favoriteFormation: includePortrait ? (m?.favoriteFormation || "") : "",
      reputation: m?.reputation || null,
      specialty: includePortrait ? (m?.specialty || "") : "",
      currentTeamId: m?.teamId || null,
      currentTeamName,
      currentTeamLogo: m?.teamId && curTeamObj ? __srvCtx.teamLogo(m.teamId) : null,
      currentCompName,
      formerClub: m?.formerClub || "",
      dismissedAt: m?.dismissedAt || null,
      isFreeAgent,
      isOwnCoach,
      seasonStats: rec ? rec.season : null,
      allTimeStats: rec ? rec.allTime : null,
      leagueStanding: rec ? rec.leagueStanding : null,
      hasPendingOffer: m ? pendingOfferStaffIds.has(m.id) : false,
      clubChanged,
      becameFreeAgent,
      priority: w.priority || "medium",
      plannedRole: w.plannedRole || role,
      targetFee: w.targetFee || "",
      note: w.note || "",
      addedAt: w.addedAt || Date.now(),
      addedTeamName: w.addedTeamName || ""
    };
  }).sort((a: any, b: any) => {
    const prioOrd: Record<string, number> = { high: 0, medium: 1, low: 2 };
    return (prioOrd[a.priority] ?? 1) - (prioOrd[b.priority] ?? 1) || (b.addedAt || 0) - (a.addedAt || 0);
  });
}
__srvCtx.app.post("/api/club/coach-watchlist/add", __srvCtx.needClub, (req, res) => {
  if (!Array.isArray(__srvCtx.db.clubCoachWatchlist)) __srvCtx.db.clubCoachWatchlist = [];
  const staffId = String(req.body?.staffId || "").trim();
  const customName = __srvCtx.cleanTxt(String(req.body?.customName || ""), 80);
  const customRoleRaw = String(req.body?.customRole || "head").trim();
  const customRole = __srvCtx.STAFF_ROLE_LIST.includes(customRoleRaw) ? customRoleRaw : "head";
  const customTeam = __srvCtx.cleanTxt(String(req.body?.customTeam || ""), 80);
  const customCountry = __srvCtx.cleanTxt(String(req.body?.customCountry || ""), 40);
  const customStyle = __srvCtx.cleanTxt(String(req.body?.customStyle || ""), 60);
  const customAgeRaw = Number(req.body?.customAge);
  const customAge = Number.isFinite(customAgeRaw) && customAgeRaw >= 22 && customAgeRaw <= 85 ? Math.round(customAgeRaw) : null;
  const priorityRaw = String(req.body?.priority || "medium").toLowerCase();
  const priority = ["high", "medium", "low"].includes(priorityRaw) ? priorityRaw : "medium";
  const plannedRole = String(req.body?.plannedRole || "").trim();
  const targetFee = __srvCtx.cleanTxt(String(req.body?.targetFee || ""), 40);
  const note = __srvCtx.cleanTxt(String(req.body?.note || ""), 300);

  const m = staffId ? __srvCtx.findCoachMemberById(staffId) : null;
  if (staffId && !m) return __srvCtx.fail(res, "Тренер или специалист не найден", 404);
  if (!m && !customName) return __srvCtx.fail(res, "Выберите тренера из базы или введите ФИО специалиста");
  if (m && m.teamId === req.tid) return __srvCtx.fail(res, `${m.name} уже работает в вашем клубе`);

  const dup = m
    ? __srvCtx.db.clubCoachWatchlist.find((w: any) => w.teamId === req.tid && w.staffId === m.id)
    : __srvCtx.db.clubCoachWatchlist.find((w: any) => w.teamId === req.tid && !w.staffId && __srvCtx.norm(w.customName) === __srvCtx.norm(customName));
  if (dup) {
    return __srvCtx.fail(res, `${m ? m.name : customName} уже находится на карандаше у вашего клуба`);
  }

  const addedTeamName = m
    ? (m.teamId && __srvCtx.team(m.teamId) ? __srvCtx.tn(m.teamId) : (m.formerClub ? `Свободный тренер (экс-${m.formerClub})` : "Свободный тренер"))
    : (customTeam || "Зарубежный / внешний клуб");

  const entry = {
    id: "cwl_" + __srvCtx.uid(),
    teamId: req.tid,
    staffId: m ? m.id : null,
    customName: m ? "" : customName,
    customRole: m ? "" : customRole,
    customTeam: m ? "" : customTeam,
    customCountry: m ? "" : customCountry,
    customStyle: m ? "" : customStyle,
    customAge: m ? null : customAge,
    priority,
    plannedRole: plannedRole || (m?.role || customRole || "head"),
    targetFee,
    note,
    addedAt: Date.now(),
    addedTeamName
  };
  __srvCtx.db.clubCoachWatchlist.unshift(entry);
  __srvCtx.save("clubCoachWatchlist");
  const coachWatchlist = enrichClubCoachWatchlist(req.tid, req.me?.role === "admin");
  res.json({
    ok: 1,
    item: coachWatchlist.find((x: any) => x.id === entry.id) || entry,
    coachWatchlist,
    message: `${m ? m.name : customName} поставлен на карандаш`
  });
});
__srvCtx.app.post("/api/club/coach-watchlist/update", __srvCtx.needClub, (req, res) => {
  if (!Array.isArray(__srvCtx.db.clubCoachWatchlist)) __srvCtx.db.clubCoachWatchlist = [];
  const id = String(req.body?.id || "").trim();
  const w = __srvCtx.db.clubCoachWatchlist.find((x: any) => x.id === id && x.teamId === req.tid);
  if (!w) return __srvCtx.fail(res, "Запись на карандаше не найдена", 404);
  if (req.body?.priority !== void 0) {
    const pr = String(req.body.priority).toLowerCase();
    if (["high", "medium", "low"].includes(pr)) w.priority = pr;
  }
  if (req.body?.plannedRole !== void 0) {
    const r = String(req.body.plannedRole).trim();
    if (r) w.plannedRole = r;
  }
  if (req.body?.targetFee !== void 0) {
    w.targetFee = __srvCtx.cleanTxt(String(req.body.targetFee || ""), 40);
  }
  if (req.body?.note !== void 0) {
    w.note = __srvCtx.cleanTxt(String(req.body.note || ""), 300);
  }
  __srvCtx.save("clubCoachWatchlist");
  res.json({
    ok: 1,
    coachWatchlist: enrichClubCoachWatchlist(req.tid, req.me?.role === "admin"),
    message: "План по тренеру обновлён"
  });
});
__srvCtx.app.post("/api/club/coach-watchlist/remove", __srvCtx.needClub, (req, res) => {
  if (!Array.isArray(__srvCtx.db.clubCoachWatchlist)) __srvCtx.db.clubCoachWatchlist = [];
  const id = String(req.body?.id || "").trim();
  const staffId = String(req.body?.staffId || "").trim();
  const before = __srvCtx.db.clubCoachWatchlist.length;
  __srvCtx.db.clubCoachWatchlist = __srvCtx.db.clubCoachWatchlist.filter((x: any) => {
    if (x.teamId !== req.tid) return true;
    if (id && x.id === id) return false;
    if (staffId && x.staffId === staffId) return false;
    return true;
  });
  if (__srvCtx.db.clubCoachWatchlist.length === before) return __srvCtx.fail(res, "Тренер не найден на карандаше", 404);
  __srvCtx.save("clubCoachWatchlist");
  res.json({
    ok: 1,
    coachWatchlist: enrichClubCoachWatchlist(req.tid, req.me?.role === "admin"),
    message: "Тренер убран с карандаша"
  });
});
__srvCtx.app.get("/api/free-agents", (req, res) => {
  const q = __srvCtx.norm(String(req.query.q || ""));
  const pos = String(req.query.pos || "").trim().toUpperCase();
  let list = (__srvCtx.db.players || []).filter((p) => !p.teamId && !p.abroadClub);
  if (pos && pos !== "ALL" && pos !== "ВСЕ") {
    if (pos === "DEF") list = list.filter((p) => ["ЦЗ", "ЛЗ", "ПЗ"].includes(p.pos));
    else if (pos === "MID") list = list.filter((p) => ["ОП", "ЦП", "АП"].includes(p.pos));
    else if (pos === "ATT") list = list.filter((p) => ["ЛВ", "ПВ", "ЦФ"].includes(p.pos));
    else list = list.filter((p) => p.pos === pos);
  }
  if (q) {
    list = list.filter((p) => __srvCtx.norm(p.name).includes(q) || __srvCtx.norm(p.nation || "").includes(q) || __srvCtx.norm(p.formerClub || "").includes(q));
  }
  list.sort((a, b) => (b.rating || 7) - (a.rating || 7) || String(a.name).localeCompare(String(b.name), "ru"));
  res.json({
    total: list.length,
    players: list.slice(0, 300).map((p) => __srvCtx.pubPlayer(p, null, req.me?.role === "admin"))
  });
});
__srvCtx.app.post("/api/club/free-agent/sign", __srvCtx.needClub, (req, res) => {
  const pid = String(req.body.playerId || "");
  const p = __srvCtx.player(pid);
  if (!p) return __srvCtx.fail(res, "Игрок не найден", 404);
  if (p.teamId) return __srvCtx.fail(res, `Игрок уже числится в клубе «${__srvCtx.tn(p.teamId)}»`);
  if (p.abroadClub) return __srvCtx.fail(res, `Игрок выступает за рубежом в клубе «${p.abroadClub}»`);
  if (!Array.isArray(__srvCtx.db.transfers)) __srvCtx.db.transfers = [];
  const dup = __srvCtx.db.transfers.find((t) => (t.status === "pending" || t.status === "scheduled") && t.type === "free_agent" && t.pid === p.id && t.to === req.tid);
  if (dup) {
    return __srvCtx.fail(res, dup.status === "scheduled"
      ? `Переход свободного агента ${p.name} в ваш клуб уже согласован и вступит в силу при открытии ТО`
      : `Заявка на подписание свободного агента ${p.name} уже отправлена и ожидает одобрения администратора`);
  }
  const scheduledOther = __srvCtx.db.transfers.find((t) => t.status === "scheduled" && t.type === "free_agent" && t.pid === p.id && t.to !== req.tid);
  if (scheduledOther) {
    return __srvCtx.fail(res, `Свободный агент ${p.name} уже согласовал переход в «${__srvCtx.tn(scheduledOther.to) || scheduledOther.toName}» (вступит в силу при открытии ТО)`);
  }
  const trActor = __srvCtx.resolveActor(req);
  const isMgramTr = __srvCtx.isVerifiedMgramProof(req.body?.adProof, "transfer_request", trActor.actorKey, req.me?.role);
  const vAd = __srvCtx.verifyAndConsumeAdProof(req.body?.adProof, "transfer_request", trActor.actorKey, false, req.me?.role);
  if (!vAd.ok) return __srvCtx.fail(res, vAd.error);
  const prevClub = p.formerClub || "Свободный агент";
  const trObj = {
    id: __srvCtx.uid(),
    pid: p.id,
    playerName: p.name,
    pos: p.pos || "ЦП",
    from: null,
    fromName: prevClub !== "Свободный агент" ? `Свободный агент (ранее: ${prevClub})` : "Свободный агент",
    to: req.tid,
    toName: __srvCtx.tn(req.tid),
    fee: "Свободный агент",
    feeAmount: 0,
    type: "free_agent",
    isFreeAgent: true,
    isRplToRpl: false,
    registerOnApprove: !!req.body.register,
    note: prevClub !== "Свободный агент" ? `Подписание свободного агента (ранее: ${prevClub})` : "Подписание свободного агента",
    status: "pending",
    clubApproval: "approved",
    adminApproval: "pending",
    initiator: req.tid,
    date: __srvCtx.todayMsk(),
    at: Date.now()
  };
  __srvCtx.db.transfers.unshift(trObj);
  __srvCtx.tgNotifyTransferOffer(trObj);
  if (!isMgramTr && !__srvCtx.getTransferCooldownSummary(__srvCtx.db, trActor.actorKey).cooldownRemainingMs) {
    __srvCtx.recordTransferAdCooldown(__srvCtx.db, trActor.actorKey);
  }
  __srvCtx.save("transfers");
  res.json({
    ok: 1,
    pending: true,
    transfer: trObj,
    transferCooldown: __srvCtx.getTransferCooldownSummary(__srvCtx.db, trActor.actorKey),
    message: `Заявка на подписание свободного агента ${p.name} в клуб «${__srvCtx.tn(req.tid)}» отправлена администратору на одобрение`
  });
});
__srvCtx.app.post("/api/admin/transfer-window", __srvCtx.admin, (req, res) => {
  const action = String(req.body.action || "").toLowerCase();
  if (!__srvCtx.db.settings.transferWindow || typeof __srvCtx.db.settings.transferWindow !== "object") {
    __srvCtx.db.settings.transferWindow = { isOpen: true, closedAtRound: null, closedAtSeason: null, graceRounds: 2, windowSeq: 1, windowId: `${__srvCtx.S()}_w1` };
  }
  const tw = __srvCtx.db.settings.transferWindow;
  if (!tw.windowSeq) tw.windowSeq = 1;
  if (req.body.graceRounds !== void 0) {
    tw.graceRounds = Math.max(0, Math.min(10, Number(req.body.graceRounds) || 2));
  }
  let scheduledProcessed = { executedCount: 0, failedCount: 0, details: [] as string[] };
  if (action === "open") {
    const wasClosed = !tw.isOpen;
    if (wasClosed || req.body?.newWindow === true) {
      tw.windowSeq = Number(tw.windowSeq || 1) + 1;
    }
    tw.windowId = `${__srvCtx.S()}_w${tw.windowSeq}`;
    tw.isOpen = true;
    tw.closedAtRound = null;
    tw.closedAtSeason = null;
    scheduledProcessed = processScheduledTransfersOnWindowOpen();
  } else if (action === "close") {
    tw.isOpen = false;
    tw.closedAtRound = __srvCtx.getCurrentRplRound(__srvCtx.S());
    tw.closedAtSeason = __srvCtx.S();
    if (!tw.windowId) tw.windowId = `${__srvCtx.S()}_w${tw.windowSeq}`;
  } else {
    return __srvCtx.fail(res, "Укажите action: 'open' или 'close'");
  }
  __srvCtx.save("settings");
  res.json({
    ok: 1,
    transferWindow: getTransferWindowState(),
    scheduledProcessed,
    message: action === "open"
      ? (scheduledProcessed.executedCount > 0
        ? `Трансферное окно открыто! Проведено отложенных переходов: ${scheduledProcessed.executedCount}.`
        : "Трансферное окно открыто")
      : "Трансферное окно закрыто (действует льгота 2 тура)"
  });
});
function normalizeTransfermarktPos(rawPos: string): { pos: string; altPositions: string[] } {
  const s = String(rawPos || "").trim().toLowerCase();
  const pick = (primary: string, alts: string[] = []) => ({ pos: primary, altPositions: alts });
  if (!s) return pick("ЦП");
  if (/^(вр|gk|goalkeeper|вратарь|torwart|gardien|portiere|portero)/.test(s) || /вратар|goalkeeper|keeper|torwart/.test(s)) return pick("ВР");
  if (/лев(?:ый|\.)\s+защитник|left-back|left back|linker verteidiger|^\s*лз\s*$/.test(s)) return pick("ЛЗ");
  if (/прав(?:ый|\.)\s+защитник|right-back|right back|rechter verteidiger|^\s*пз\s*$/.test(s)) return pick("ПЗ");
  if (/центр(?:альный|\.)\s+защитник|centre-back|center-back|centre back|innenverteidiger|^\s*цз\s*$/.test(s)) return pick("ЦЗ");
  if (/опорн(?:ый|\.)|defensive midfield|defensives mittelfeld|^\s*оп\s*$/.test(s)) return pick("ОП");
  if (/атак(?:ующий|\.)\s+полузащитник|attacking midfield|offensives mittelfeld|^\s*ап\s*$/.test(s)) return pick("АП");
  if (/лев(?:ый|\.)\s+вингер|left winger|linksaußen|^\s*лв\s*$/.test(s)) return pick("ЛВ");
  if (/прав(?:ый|\.)\s+вингер|right winger|rechtsaußen|^\s*пв\s*$/.test(s)) return pick("ПВ");
  if (/лев(?:ый|\.)\s+полузащитник|left midfield|linkes mittelfeld|^\s*лп\s*$/.test(s)) return pick("ЛП");
  if (/прав(?:ый|\.)\s+полузащитник|right midfield|rechtes mittelfeld|^\s*пп\s*$/.test(s)) return pick("ПП");
  if (/центр(?:альный|\.)\s+полузащитник|central midfield|zentrales mittelfeld|^\s*цп\s*$/.test(s)) return pick("ЦП");
  if (/оттян(?:утый|\.)\s+нападающий|second striker|hängende spitze/.test(s)) return pick("ЦФ", ["АП"]);
  if (/центр(?:альный|\.)\s+нападающий|centre-forward|center-forward|mittelstürmer|нападающий|striker|forward|^\s*цф\s*$/.test(s)) return pick("ЦФ");
  if (/защитник|defender|abwehr/.test(s)) return pick("ЦЗ");
  if (/полузащитник|midfield|mittelfeld/.test(s)) return pick("ЦП");
  const code = __srvCtx.normPosCode(s);
  return { pos: __srvCtx.CANON_POSES.includes(code) ? code : "ЦП", altPositions: [] };
}
function parseTransfermarktHtmlSquad(html: string): {
  clubName: string;
  clubCountry: string;
  coachName: string;
  players: Array<{ number: number | null; name: string; pos: string; altPositions: string[]; born: string; nation: string }>;
} {
  const outPlayers: Array<{ number: number | null; name: string; pos: string; altPositions: string[]; born: string; nation: string }> = [];
  if (!html || /cf-browser-verification|Just a moment\.\.\.|Access denied|Attention Required!/i.test(html.slice(0, 4000))) {
    return { clubName: "", clubCountry: "", coachName: "", players: [] };
  }
  let clubName = "";
  const h1Match = html.match(/<h1[^>]*class=["'][^"']*data-header__headline-wrapper[^"']*["'][^>]*>([\s\S]*?)<\/h1>/i);
  if (h1Match) clubName = __srvCtx.stripTagsText(h1Match[1]);

  let clubCountry = "";
  const headerNatMatch = html.match(/(?:<div[^>]*class=["'][^"']*data-header__box--big[^"']*["'][^>]*>|<span[^>]*itemprop=["']nationality["'][^>]*>)[\s\S]{0,1200}?<img[^>]*class=["'][^"']*flaggenrahmen[^"']*["'][^>]*>/i);
  if (headerNatMatch) {
    const tM = headerNatMatch[0].match(/(?:title|alt)=["']([^"']+)["']/i);
    if (tM?.[1]) clubCountry = __srvCtx.normalizeTmCountry(tM[1]);
  }
  if (!clubCountry) {
    const countryLi = html.match(/<li[^>]*class=["'][^"']*data-header__label[^"']*["'][^>]*>[\s\S]*?(?:Страна|Country|Land|Национальная лига)[\s\S]*?<img[^>]*class=["'][^"']*flaggenrahmen[^"']*["'][^>]*>/i);
    if (countryLi) {
      const tM = countryLi[0].match(/(?:title|alt)=["']([^"']+)["']/i);
      if (tM?.[1]) clubCountry = __srvCtx.normalizeTmCountry(tM[1]);
    }
  }
  if (!clubCountry && clubName) {
    const fromName = __srvCtx.normalizeTmCountry(clubName.replace(/^сборная\s+/i, "").replace(/\s*u-?21$/i, "").trim());
    if (fromName && __srvCtx.isKnownCountryName(fromName)) clubCountry = fromName;
  }

  let coachName = "";
  const coachMatch = html.match(/(?:Manager|Главный тренер|Trainer)\s*:?\s*<\/span>\s*<span[^>]*>\s*<a[^>]*>([\s\S]*?)<\/a>/i);
  if (coachMatch) coachName = __srvCtx.stripTagsText(coachMatch[1]);

  let itemTables = __srvCtx.extractHtmlBalancedTablesByClass(html, /\bitems\b/i);
  if (!itemTables.length && (/hauptlink/i.test(html) || /\/profil\/spieler\/\d+/i.test(html))) {
    itemTables = [html];
  }
  if (!itemTables.length) return { clubName, clubCountry, coachName, players: [] };

  const extractFlagsFromTd = (tdHtml: string): string[] => {
    // Skip current-club cells on national team pages so club's league flag isn't mistaken for player's citizenship
    if (/\/verein\/\d+|tiny_wappen|club_logo/i.test(tdHtml)) return [];
    const found: string[] = [];
    const flagMatches = [
      ...tdHtml.matchAll(/<img[^>]*(?:class=["'][^"']*flaggenrahmen[^"']*["']|src=["'][^"']*\/images\/flagge\/[^"']*["'])[^>]*>/gi)
    ];
    for (const fm of flagMatches) {
      const titleM = fm[0].match(/(?:title|alt|data-original-title)=["']([^"']+)["']/i);
      const nat = titleM ? __srvCtx.normalizeTmCountry(titleM[1]) : "";
      if (nat && !found.includes(nat)) found.push(nat);
    }
    return found;
  };

  const extractBirthDateFromTd = (tdHtml: string): string => {
    const rawTxt = __srvCtx.stripTagsText(tdHtml);
    if (rawTxt && !/^(?:до|until|bis)\b/i.test(rawTxt) && !/€|\$|млн|тыс|\bсм\b|\bcm\b/i.test(rawTxt)) {
      const cand = __srvCtx.normalizeBirthDateStr(rawTxt);
      if (cand && __srvCtx.isPlausibleBirthDateStr(cand)) return cand;
    }
    const attrMatches = [...tdHtml.matchAll(/(?:title|data-original-title|datetime)=["']([^"']+)["']/gi)];
    for (const am of attrMatches) {
      const aTxt = __srvCtx.decodeHtmlEntities(am[1] || "");
      if (!aTxt || /^(?:до|until|bis)\b/i.test(aTxt)) continue;
      const cand = __srvCtx.normalizeBirthDateStr(aTxt);
      if (cand && __srvCtx.isPlausibleBirthDateStr(cand)) return cand;
    }
    return "";
  };

  for (const tblHtml of itemTables) {
    const topRows = __srvCtx.extractTopLevelTableRows(tblHtml);
    for (const rowHtml of topRows) {
      if (!/hauptlink|\/profil\/spieler\/\d+/i.test(rowHtml)) continue;
      // Ignore header rows
      if (/<th\b/i.test(rowHtml) && !/<td\b/i.test(rowHtml)) continue;

      const numMatch = rowHtml.match(/<div[^>]*class=["'][^"']*rn_nummer[^"']*["'][^>]*>([\s\S]*?)<\/div>/i);
      const numVal = numMatch ? parseInt(__srvCtx.stripTagsText(numMatch[1]), 10) : NaN;
      const number = Number.isFinite(numVal) && numVal > 0 && numVal <= 99 ? numVal : null;

      // Extract player name from the first hauptlink cell (or player profile anchor), stripping mobile duplicates & images
      let rawName = "";
      const hauptTdMatch = rowHtml.match(/<td[^>]*class=["'][^"']*hauptlink[^"']*["'][^>]*>([\s\S]*?)<\/td>/i);
      if (hauptTdMatch) {
        const cleanedTd = hauptTdMatch[1]
          .replace(/<span[^>]*class=["'][^"']*show-for-small[^"']*["'][^>]*>[\s\S]*?<\/span>/gi, " ")
          .replace(/<img[^>]*>/gi, " ");
        const anchors = [...cleanedTd.matchAll(/<a\b[^>]*>([\s\S]*?)<\/a>/gi)]
          .map((am) => __srvCtx.stripTagsText(am[1]))
          .filter((t) => t && t.length >= 2 && !/^(?:€|\$|[\d.,]+\s*(?:млн|тыс|m|k))/i.test(t));
        if (anchors.length) {
          rawName = anchors.sort((a, b) => b.length - a.length)[0];
        } else {
          rawName = __srvCtx.stripTagsText(cleanedTd);
        }
      } else {
        const profLinks = [...rowHtml.matchAll(/<a\b[^>]*href=["'][^"']*\/profil\/spieler\/\d+[^"']*["'][^>]*>([\s\S]*?)<\/a>/gi)]
          .map((am) => __srvCtx.stripTagsText(am[1]))
          .filter((t) => t && t.length >= 2);
        if (profLinks.length) rawName = profLinks.sort((a, b) => b.length - a.length)[0];
      }
      const name = __srvCtx.cleanTmPlayerName(rawName);
      if (!name || name.length < 2) continue;

      let posRaw = "";
      const inlineTables = __srvCtx.extractHtmlBalancedTablesByClass(rowHtml, /\binline-table\b/i);
      if (inlineTables.length) {
        const trs = inlineTables[0].match(/<tr\b[\s\S]*?<\/tr>/gi) || [];
        for (let ti = trs.length - 1; ti >= 0; ti--) {
          const cand = __srvCtx.stripTagsText(trs[ti]);
          if (cand && __srvCtx.isTmPositionText(cand)) {
            posRaw = cand;
            break;
          }
        }
        if (!posRaw && trs.length >= 2) {
          posRaw = __srvCtx.stripTagsText(trs[trs.length - 1]);
        }
      }
      if (!posRaw) {
        const allTds = rowHtml.match(/<td\b[^>]*>([\s\S]*?)<\/td>/gi) || [];
        for (const td of allTds) {
          const txt = __srvCtx.stripTagsText(td);
          if (__srvCtx.isTmPositionText(txt)) {
            posRaw = txt;
            break;
          }
        }
      }
      const { pos, altPositions } = normalizeTransfermarktPos(posRaw);

      let born = "";
      const zentCells = rowHtml.match(/<td[^>]*class=["'][^"']*zentriert[^"']*["'][^>]*>([\s\S]*?)<\/td>/gi) || [];
      for (const td of zentCells) {
        const cand = extractBirthDateFromTd(td);
        if (!cand) continue;
        if (/^\d{4}-\d{2}-\d{2}$/.test(cand)) {
          born = cand;
          break;
        }
        if (!born) born = cand;
      }
      if (!born || !/^\d{4}-\d{2}-\d{2}$/.test(born)) {
        const allTds = rowHtml.match(/<td\b[^>]*>([\s\S]*?)<\/td>/gi) || [];
        for (const td of allTds) {
          const cand = extractBirthDateFromTd(td);
          if (!cand) continue;
          if (/^\d{4}-\d{2}-\d{2}$/.test(cand)) {
            born = cand;
            break;
          }
          if (!born) born = cand;
        }
      }

      let nations: string[] = [];
      for (const td of zentCells) {
        nations = extractFlagsFromTd(td);
        if (nations.length) break;
      }
      if (!nations.length) {
        const allTds = rowHtml.match(/<td\b[^>]*>([\s\S]*?)<\/td>/gi) || [];
        for (const td of allTds) {
          nations = extractFlagsFromTd(td);
          if (nations.length) break;
        }
      }
      outPlayers.push({
        number,
        name,
        pos,
        altPositions,
        born,
        nation: nations[0] || ""
      });
    }
  }
  return { clubName, clubCountry, coachName, players: __srvCtx.dedupTmPlayers(outPlayers) };
}
function toTransfermarktKaderUrl(rawUrl: URL): string {
  const u = new URL(rawUrl.toString());
  if (u.pathname.includes("/startseite/verein/")) {
    u.pathname = u.pathname.replace("/startseite/verein/", "/kader/verein/");
  }
  if (u.pathname.includes("/kader/verein/") && !u.pathname.includes("/plus/1")) {
    u.pathname = u.pathname.replace(/\/+$/, "") + "/plus/1";
  }
  return u.toString();
}
function parseTransfermarktPastedText(raw: string, fallbackPlainText?: string): {
  clubName: string;
  clubCountry: string;
  coachName: string;
  players: Array<{ number: number | null; name: string; pos: string; altPositions: string[]; born: string; nation: string }>;
} {
  const text = String(raw || "").trim();
  const plainFallback = String(fallbackPlainText || "").trim();
  if (!text && !plainFallback) return { clubName: "", clubCountry: "", coachName: "", players: [] };
  if (/<table[^>]*\bitems\b|hauptlink|rn_nummer|flaggenrahmen|\/profil\/spieler\/\d+|<tr\b[\s\S]*?<td\b/i.test(text)) {
    const htmlParsed = parseTransfermarktHtmlSquad(text);
    if (htmlParsed.players.length) {
      if (plainFallback && plainFallback !== text) {
        const textParsed = parseTransfermarktPastedText(plainFallback);
        if (textParsed.players.length) {
          if (!htmlParsed.clubCountry && textParsed.clubCountry) htmlParsed.clubCountry = textParsed.clubCountry;
          for (const hp of htmlParsed.players) {
            if (hp.born && hp.nation && hp.number !== null) continue;
            const hpKey = __srvCtx.norm(hp.name);
            const hpSort = __srvCtx.tmTokenSortKey(hp.name);
            const hpInfo = __srvCtx.tmInitialSurnameInfo(hp.name);
            const matchTp = textParsed.players.find((tp) => {
              const tpKey = __srvCtx.norm(tp.name);
              if (tpKey === hpKey) return true;
              if (hpSort && __srvCtx.tmTokenSortKey(tp.name) === hpSort) return true;
              if (hpInfo && hpInfo.surname.length >= 3) {
                const tpInfo = __srvCtx.tmInitialSurnameInfo(tp.name);
                if (tpInfo && tpInfo.surname === hpInfo.surname && __srvCtx.tmFirstNamesCompatible(hp.name, tp.name, hpInfo.surname)) {
                  return true;
                }
              }
              return false;
            });
            if (matchTp) {
              if (!hp.born && matchTp.born) hp.born = matchTp.born;
              if (!hp.nation && matchTp.nation) hp.nation = matchTp.nation;
              if (hp.number == null && matchTp.number != null) hp.number = matchTp.number;
            }
          }
        }
      }
      return htmlParsed;
    }
    if (plainFallback && plainFallback !== text) {
      return parseTransfermarktPastedText(plainFallback);
    }
  }

  const outPlayers: Array<{ number: number | null; name: string; pos: string; altPositions: string[]; born: string; nation: string }> = [];
  const rawLines = text.split(/\r?\n/).map((l) => l.replace(/\u00A0/g, " ").trim()).filter(Boolean);

  let clubCountry = "";
  for (const hl of rawLines.slice(0, 12)) {
    const natCand = __srvCtx.isKnownCountryName(hl.replace(/^сборная\s+/i, "").replace(/\s*u-?21$/i, "").trim());
    if (natCand && !__srvCtx.isTmPositionText(hl)) {
      clubCountry = natCand;
      break;
    }
  }

  // 1) Однострочные табличные / TSV / CSV строки ("35\tИгорь Акинфеев\tВратарь\t08.04.1986\tРоссия...")
  for (const line of rawLines) {
    const cols = line.includes("\t")
      ? line.split("\t").map((x) => x.trim()).filter(Boolean)
      : (line.includes(";") ? line.split(";").map((x) => x.trim()).filter(Boolean) : []);
    if (cols.length >= 2) {
      const posColIdx = cols.findIndex((c) => __srvCtx.isTmPositionText(c));
      if (posColIdx >= 1) {
        const numRaw = /^\d{1,2}$/.test(cols[0]) ? parseInt(cols[0], 10) : null;
        let nameCand = cols[posColIdx - 1] || cols[numRaw !== null ? 1 : 0] || "";
        if ((/^\d{1,2}$/.test(nameCand) || /^[-—]$/.test(nameCand)) && posColIdx >= 2) {
          nameCand = cols[posColIdx - 2];
        }
        const cleanName = __srvCtx.cleanTmPlayerName(nameCand);
        if (cleanName.length >= 3 && !/^\d+$/.test(cleanName) && !__srvCtx.isTmNoiseLine(cleanName)) {
          const { pos, altPositions } = normalizeTransfermarktPos(cols[posColIdx]);
          let born = "";
          let nation = "";
          for (let ci = 0; ci < cols.length; ci++) {
            if (ci === posColIdx) continue;
            const colVal = cols[ci];
            if (!born && !/^(?:до|until|bis)\b/i.test(colVal) && !/€|\$|млн|тыс/i.test(colVal)) {
              const b = __srvCtx.normalizeBirthDateStr(colVal);
              if (b && __srvCtx.isPlausibleBirthDateStr(b)) { born = b; continue; }
            }
            if (!nation && colVal !== nameCand) {
              const cNat = __srvCtx.isKnownCountryName(colVal);
              if (cNat) nation = cNat;
            }
          }
          outPlayers.push({ number: numRaw, name: cleanName, pos, altPositions, born, nation });
        }
      }
    }
  }

  // 2) Многострочный / гибридный текст со страницы Transfermarkt (Ctrl+A -> Ctrl+C),
  // где имя на отдельной строке, а позиция (или "Позиция\tДата\tКлуб\tЦена") на следующей строке!
  if (outPlayers.length < 3) {
    outPlayers.length = 0;
    const expandedTokens: string[] = [];
    for (const line of rawLines) {
      if (line.includes("\t")) {
        for (const part of line.split("\t")) {
          const pt = part.trim();
          if (pt) expandedTokens.push(pt);
        }
      } else {
        expandedTokens.push(line);
      }
    }

    for (let i = 0; i < expandedTokens.length; i++) {
      const tok = expandedTokens[i];
      if (!__srvCtx.isTmPositionText(tok)) continue;
      const { pos, altPositions } = normalizeTransfermarktPos(tok);
      let name = "";
      let number: number | null = null;
      const candidateNames: string[] = [];
      for (let back = 1; back <= 5 && i - back >= 0; back++) {
        const prev = expandedTokens[i - back];
        if (__srvCtx.isTmPositionText(prev)) break;
        if (/^\d{1,2}$/.test(prev)) {
          const nv = parseInt(prev, 10);
          if (nv >= 1 && nv <= 99 && number === null) number = nv;
          continue;
        }
        if (__srvCtx.isTmNoiseLine(prev) || __srvCtx.isKnownCountryName(prev)) continue;
        const inlineNum = prev.match(/^#?(\d{1,2})[.)\s]+/);
        if (inlineNum && number === null) number = parseInt(inlineNum[1], 10);
        const cleaned = __srvCtx.cleanTmPlayerName(prev);
        if (cleaned.length >= 3 && cleaned.length <= 64 && !__srvCtx.isTmNoiseLine(cleaned) && !__srvCtx.isKnownCountryName(cleaned)) {
          candidateNames.push(cleaned);
        }
      }
      if (candidateNames.length) {
        // Prefer full name over abbreviated mobile name ("У. Симон")
        const nonAbbrev = candidateNames.find((cn) => !__srvCtx.tmInitialSurnameInfo(cn)?.isAbbrev);
        name = nonAbbrev || candidateNames[0];
      }
      if (!name) continue;
      let born = "";
      let nation = "";
      for (let fwd = 1; fwd <= 8 && i + fwd < expandedTokens.length; fwd++) {
        const nextTok = expandedTokens[i + fwd];
        if (__srvCtx.isTmPositionText(nextTok)) break;
        if (!born && !/^(?:до|until|bis)\b/i.test(nextTok) && !/€|\$|млн|тыс/i.test(nextTok)) {
          const b = __srvCtx.normalizeBirthDateStr(nextTok);
          if (b && __srvCtx.isPlausibleBirthDateStr(b)) { born = b; continue; }
        }
        if (!nation) {
          const cNat = __srvCtx.isKnownCountryName(nextTok);
          if (cNat) { nation = cNat; continue; }
        }
      }
      outPlayers.push({ number, name, pos, altPositions, born, nation });
    }
  }

  return { clubName: "", clubCountry, coachName: "", players: __srvCtx.dedupTmPlayers(outPlayers) };
}
__srvCtx.app.post("/api/admin/transfermarkt/parse", __srvCtx.admin, async (req, res) => {
  try {
    const b = req.body || {};
    const tObj = b.teamId ? __srvCtx.team(String(b.teamId).trim()) : null;
    const reqComp = String(b.comp || tObj?.comp || "").trim();
    const clubName = String(b.clubName || tObj?.name || "").trim();
    const hint = String(b.hint || (tObj ? [__srvCtx.compName(tObj.comp), tObj.country, tObj.city].filter(Boolean).join(", ") : "")).trim();
    const rawUrl = String(b.url || "").trim();
    const isNationalTarget = reqComp === "national" || reqComp === "national_u21" || !!tObj?.national || !!tObj?.nationalForeign || /\bсборн/i.test(clubName) || /nationalmannschaft/i.test(rawUrl);
    const isU21Target = reqComp === "national_u21" || /\bu-?21\b|молод[её]ж/i.test(clubName);

    const rawInput = String(b.rawInput || "").trim();
    const rawText = String(b.rawText || "").trim();
    const usedManualInput = rawInput.length > 0 || rawText.length > 0;

    if (!clubName && !rawUrl && !usedManualInput) {
      return __srvCtx.fail(res, "Укажите название клуба/сборной, ссылку или вставьте HTML/текст с Transfermarkt");
    }

    let validTmUrl: URL | null = null;
    if (rawUrl) {
      validTmUrl = __srvCtx.validateExternalHttpsUrl(rawUrl, __srvCtx.ALLOWED_TM_HOSTS);
      if (!validTmUrl) {
        return __srvCtx.fail(res, "Разрешены только https-ссылки на домены Transfermarkt (transfermarkt.world, transfermarkt.ru, transfermarkt.com и др.)");
      }
    }

    let source: "transfermarkt_html" | "google_search" = "google_search";
    let sourceNote = "";
    const teamCountryClean = __srvCtx.normalizeTmCountry(tObj?.country || "");
    const derivedFromName = isNationalTarget
      ? __srvCtx.normalizeTmCountry(clubName.replace(/^сборная\s+/i, "").replace(/\s*u-?21$/i, "").trim())
      : "";
    const derivedFromUrl = __srvCtx.extractCountryFromTmUrl(rawUrl);
    const derivedFromHint = __srvCtx.isKnownCountryName(hint.split(/[,;]/)[0]?.trim() || "");
    const derivedCountry = teamCountryClean || derivedFromName || derivedFromUrl || derivedFromHint || "";
    let clubInfo: any = {
      name: clubName || tObj?.name || "",
      country: derivedCountry,
      city: tObj?.city || "",
      stadium: tObj?.stadium || "",
      coachName: "",
      isNational: isNationalTarget
    };
    let parsedPlayers: any[] = [];

    // 0) Ручной ввод HTML или скопированной таблицы с Transfermarkt
    if (usedManualInput) {
      const manual = parseTransfermarktPastedText(rawInput || rawText, rawText);
      if (manual.players.length > 0) {
        source = "transfermarkt_html";
        sourceNote = "Ручной импорт из вставленного HTML / текста Transfermarkt";
        if (manual.clubName && !clubInfo.name) clubInfo.name = manual.clubName;
        if (manual.clubCountry && !clubInfo.country) clubInfo.country = manual.clubCountry;
        if (manual.coachName) clubInfo.coachName = manual.coachName;
        parsedPlayers = manual.players;
      } else {
        return __srvCtx.fail(res, "Не удалось распознать игроков во вставленном тексте. Скопируйте таблицу состава целиком со страницы клуба/сборной на Transfermarkt (или исходный код Ctrl+U).");
      }
    }

    // 1) Попытка прямого HTML-парсинга Transfermarkt
    if (!usedManualInput) {
      try {
        let targetUrl = validTmUrl ? toTransfermarktKaderUrl(validTmUrl) : "";
        if (!targetUrl && clubName) {
          const searchQueries = isNationalTarget
            ? [clubName, clubName.replace(/^сборная\s+/i, "").trim()].filter(Boolean)
            : [clubName];
          outerSearch:
          for (const sq of searchQueries) {
            for (const tmHost of ["www.transfermarkt.world", "www.transfermarkt.ru"]) {
              const searchUrl = `https://${tmHost}/schnellsuche/ergebnis/schnellsuche?query=${encodeURIComponent(sq)}`;
              const sr = await __srvCtx.fetchAllowlistedBytes(searchUrl, __srvCtx.ALLOWED_TM_HOSTS, __srvCtx.TM_BROWSER_HEADERS, 2 * 1024 * 1024, 7000);
              if (sr && sr.status === 200) {
                const searchHtml = sr.buf.toString("utf8");
                const matches = [...searchHtml.matchAll(/href="(\/[^"]+\/(?:startseite|kader)\/verein\/\d+[^"]*)"[^>]*>([\s\S]*?)<\/a>/gi)];
                if (matches.length) {
                  let bestHref = "";
                  let bestScore = -999;
                  for (const m of matches) {
                    const href = m[1];
                    const linkTxt = __srvCtx.stripTagsText(m[2]).toLowerCase();
                    let score = 0;
                    if (/u-?(?:16|17|18|19|20|23)\b|жен|frauen|women|ii\b/i.test(linkTxt)) score -= 20;
                    if (isU21Target && /u-?21/i.test(linkTxt)) score += 25;
                    else if (!isU21Target && /u-?21/i.test(linkTxt)) score -= 18;
                    if (isNationalTarget && (/national|сборн|\/verein\/3\d{3}\b/i.test(href) || /сборн|national/i.test(linkTxt))) score += 15;
                    if (__srvCtx.norm(linkTxt) === __srvCtx.norm(sq) || __srvCtx.norm(linkTxt) === __srvCtx.norm(clubName)) score += 10;
                    if (score > bestScore) {
                      bestScore = score;
                      bestHref = href;
                    }
                  }
                  if (bestHref) {
                    const candidate = __srvCtx.validateExternalHttpsUrl(`https://${tmHost}${bestHref}`, __srvCtx.ALLOWED_TM_HOSTS);
                    if (candidate) {
                      targetUrl = toTransfermarktKaderUrl(candidate);
                      break outerSearch;
                    }
                  }
                }
              }
            }
          }
        }
        if (targetUrl) {
          const page = await __srvCtx.fetchAllowlistedBytes(targetUrl, __srvCtx.ALLOWED_TM_HOSTS, __srvCtx.TM_BROWSER_HEADERS, 3 * 1024 * 1024, 9000);
          if (page && page.status === 200) {
            const html = page.buf.toString("utf8");
            const tm = parseTransfermarktHtmlSquad(html);
            if (tm.players.length >= 5) {
              source = "transfermarkt_html";
              sourceNote = `Прямой разбор страницы Transfermarkt (${new URL(page.finalUrl).hostname})`;
              if (tm.clubName && !clubInfo.name) clubInfo.name = tm.clubName;
              if (tm.clubCountry && !clubInfo.country) clubInfo.country = tm.clubCountry;
              if (tm.coachName) clubInfo.coachName = tm.coachName;
              parsedPlayers = tm.players;
            }
          }
        }
      } catch {
        // Fallback smoothly to grounded search below
      }
    }

    // Если прямой парсинг/вставка дал латинские имена или не содержит гражданств у части/всех игроков клуба — аккуратно дополним/переведём профили (с мягким отказом без ошибки при квоте)
    const cleanResolvedClubCountry = __srvCtx.normalizeTmCountry(clubInfo.country || "");
    if (isNationalTarget && cleanResolvedClubCountry) {
      parsedPlayers = parsedPlayers.map((p) => ({
        ...p,
        nation: __srvCtx.normalizeTmCountry(String(p?.nation || "")) || cleanResolvedClubCountry
      }));
    }
    if (parsedPlayers.length >= 1 && __srvCtx.hasLLM() && (source === "transfermarkt_html" || usedManualInput)) {
      const hasLatinNames = parsedPlayers.some((p) => /[a-zA-Z\u00C0-\u024F]{2,}/.test(String(p?.name || "")));
      const hasLatinNations = parsedPlayers.some((p) => /[a-zA-Z\u00C0-\u024F]{2,}/.test(String(p?.nation || "")));
      const hasLatinClub = /[a-zA-Z\u00C0-\u024F]{2,}/.test(String(clubInfo.name || "")) || /[a-zA-Z\u00C0-\u024F]{2,}/.test(String(clubInfo.country || ""));
      const missingNations = parsedPlayers.filter((p) => !__srvCtx.normalizeTmCountry(String(p?.nation || ""))).length;
      const missingBorn = parsedPlayers.filter((p) => !__srvCtx.normalizeBirthDateStr(String(p?.born || ""))).length;
      const shouldEnrich = hasLatinNames || hasLatinNations || hasLatinClub || missingNations > 0 || missingBorn > 0;
      if (shouldEnrich) {
        try {
          const normSys = `Ты — футбольный редактор. Получив точный список из ${parsedPlayers.length} игроков, верни РОВНО ТЕ ЖЕ ${parsedPlayers.length} игроков в том же порядке JSON {"clubNameRu":"Название команды по-русски","clubCountryRu":"Страна команды по-русски","players":[{"idx":1,"name":"Имя Фамилия по-русски (только кириллица, без латиницы)","born":"YYYY-MM-DD (реальная дата рождения игрока)","nation":"Основное гражданство игрока по-русски (страна, напр. Испания, Россия, Бразилия)","style":"кратко стиль 1 фраза","character":"характер кратко"}]} — БЕЗ добавления, удаления или дублирования игроков. Поля "name", "born" и "nation" обязательно заполни по-русски для КАЖДОГО игрока.`;
          const listStr = parsedPlayers.map((p, idx) => `${idx + 1}. ${p.name} (${p.pos}${p.born ? `, ${p.born}` : ""}${p.nation ? `, ${p.nation}` : ""})`).join("\n");
          const trRes = await __srvCtx.llmJSON(normSys, `Команда: ${clubInfo.name || clubName || "Не указана"}${clubInfo.country ? `, страна: ${clubInfo.country}` : ""}${hint ? ` (${hint})` : ""}\n${listStr}`, {
            task: "tm_squad_translate",
            temp: 0.15,
            max: 12000,
            grounded: !usedManualInput && !!__srvCtx.db.settings.grounding && __srvCtx.provList()[0]?.n === "gemini"
          });
          if (trRes && typeof trRes === "object") {
            const cNameRu = String(trRes.clubNameRu || "").trim();
            if (cNameRu && /[а-яА-ЯёЁ]{2,}/.test(cNameRu) && /[a-zA-Z\u00C0-\u024F]{2,}/.test(String(clubInfo.name || ""))) {
              clubInfo.name = cNameRu;
            }
            const cCountryRu = __srvCtx.normalizeTmCountry(String(trRes.clubCountryRu || ""));
            if (cCountryRu && /[а-яА-ЯёЁ]{2,}/.test(cCountryRu)) {
              clubInfo.country = cCountryRu;
            }
          }
          if (Array.isArray(trRes?.players) && trRes.players.length) {
            const byIdx = new Map<number, any>();
            trRes.players.forEach((tp: any, i: number) => {
              const ti = Number(tp?.idx);
              if (Number.isFinite(ti) && ti >= 1 && ti <= parsedPlayers.length) {
                byIdx.set(ti - 1, tp);
              } else if (i < parsedPlayers.length && !byIdx.has(i)) {
                byIdx.set(i, tp);
              }
            });
            parsedPlayers = parsedPlayers.map((p, i) => {
              const tp = byIdx.get(i);
              if (!tp) return p;
              const translatedName = __srvCtx.cleanTmPlayerName(String(tp.name || ""));
              const pHasLatin = /[a-zA-Z\u00C0-\u024F]{2,}/.test(String(p.name || ""));
              const trHasCyrillic = /[а-яА-ЯёЁ]{2,}/.test(translatedName);
              const nextName = (translatedName.length >= 2 && (trHasCyrillic || !usedManualInput) && (pHasLatin || !usedManualInput))
                ? translatedName
                : p.name;
              const trNation = __srvCtx.normalizeTmCountry(String(tp.nation || tp.nationality || tp.country || ""));
              const curNation = __srvCtx.normalizeTmCountry(String(p.nation || ""));
              const nextNation = (trNation && /[а-яА-ЯёЁ]{2,}/.test(trNation)) ? trNation : (curNation || trNation);
              const existingBorn = __srvCtx.normalizeBirthDateStr(String(p.born || ""));
              const trBornRaw = __srvCtx.normalizeBirthDateStr(String(tp.born || tp.birthDate || tp.dob || tp.birthday || tp.dateOfBirth || ""));
              const nextBorn = existingBorn || (__srvCtx.isPlausibleBirthDateStr(trBornRaw) ? trBornRaw : "");
              return {
                ...p,
                name: nextName,
                born: nextBorn,
                nation: nextNation,
                style: String(tp.style || p.style || "").trim(),
                character: String(tp.character || p.character || "").trim()
              };
            });
          }
        } catch {
          // keep parsed HTML/pasted data as-is without failing manual mode
        }
      }
    }

    // 2) Автоматический поиск с Google Search Grounding (Gemini), если прямой доступ к Transfermarkt заблокирован или URL не дал таблицу
    if (!usedManualInput && parsedPlayers.length < 5) {
      if (!__srvCtx.hasLLM()) {
        return __srvCtx.fail(res, "Transfermarkt ограничил прямой запрос сервера, а ключ нейросети не настроен. Вставьте HTML или скопированную таблицу с сайта вручную в окне импорта.");
      }
      const entityLabel = isNationalTarget ? "национальной сборной" : "футбольного клуба";
      const tmSys = `Ты — футбольный скаут-аналитик и парсер актуальных составов с Transfermarkt.
Используй Google Поиск, найди актуальную ПОЛНУЮ заявку ${entityLabel} на Transfermarkt (transfermarkt.world / transfermarkt.ru / transfermarkt.com / официальная заявка) и верни строго валидный JSON без markdown.
НЕ выдумывай вымышленных игроков! Если команда не найдена — верни {"found":false,"reason":"..."}.
КРИТИЧЕСКИ ВАЖНО:
1) Включи ВСЕХ игроков из актуальной заявки целиком (не обрезай список до 11-18 человек — нужны все вратари, защитники, полузащитники и нападающие, обычно 23–40 игроков).
2) Каждого игрока указывай СТРОГО ОДИН РАЗ — без повторов, дублей, сокращений или перевёрнутых имён (формат всегда «Имя Фамилия», без «Фамилия Имя» или повторения фамилии).
3) Позиции СТРОГО из списка: ${__srvCtx.POSES.join(", ")}. Все имена, страны, города и описания — на русском языке.
4) ОБЯЗАТЕЛЬНО укажи поля "born" (точная дата рождения в формате "YYYY-MM-DD", например "1997-06-11") и "nation" (реальное гражданство игрока по-русски, например «Испания», «Бразилия», «Франция», «Россия») для КАЖДОГО игрока — НЕ оставляй их пустыми.
Формат ответа:
{
  "found": true,
  "sourceNote": "кратко откуда данные и на какой сезон",
  "clubInfo": {
    "name": "Официальное название ${isNationalTarget ? "сборной" : "клуба"} по-русски",
    "country": "Страна",
    "city": "Город",
    "stadium": "Домашний стадион",
    "coachName": "Главный тренер"
  },
  "players": [
    {
      "number": 1,
      "name": "Имя Фамилия",
      "pos": "ВР",
      "altPositions": [],
      "born": "YYYY-MM-DD",
      "nation": "Страна",
      "style": "кратко манера игры (1 фраза)",
      "character": "кратко характер на поле",
      "stats2y": "статистика за последние сезоны кратко",
      "form": "актуальная игровая форма"
    }
  ]
}`;
      const tmUser = `Найди актуальную ПОЛНУЮ заявку с Transfermarkt (все игроки заявки, без пропусков и без дублирования имён) для ${entityLabel}: «${clubName || clubInfo.name}».${hint ? `\nДополнительные данные / турнир / страна: ${hint}.` : ""}${rawUrl ? `\nОриентир ссылки Transfermarkt: ${rawUrl}` : ""}\nУкажи точные игровые номера, даты рождения (поле born в формате YYYY-MM-DD для каждого игрока!), гражданство (поле nation для каждого игрока!) и реальные позиции.`;
      let aiRes: any = null;
      try {
        aiRes = await __srvCtx.llmJSON(tmSys, tmUser, {
          task: "tm_squad_parse",
          temp: 0.15,
          max: 16000,
          grounded: __srvCtx.provList()[0]?.n === "gemini"
        });
      } catch (aiErr: any) {
        const msg = String(aiErr?.message || aiErr || "");
        if (/quota|rate limit|429|resource_exhausted/i.test(msg)) {
          return __srvCtx.fail(res, "Transfermarkt заблокировал прямой запрос сервера, а квота Gemini исчерпана. Быстрый обход: откройте состав на transfermarkt.world в браузере, скопируйте таблицу (Ctrl+A → Ctrl+C) или код страницы (Ctrl+U) и вставьте в блок «Вставить HTML / текст» ниже — он работает без ИИ.");
        }
        throw aiErr;
      }
      if (!aiRes || aiRes.found === false || !Array.isArray(aiRes.players) || !aiRes.players.length) {
        return __srvCtx.fail(res, aiRes?.reason || `Не удалось найти актуальный состав «${clubName}»`);
      }
      source = "google_search";
      sourceNote = String(aiRes.sourceNote || "Transfermarkt · Поиск по актуальной заявке").trim();
      if (aiRes.clubInfo && typeof aiRes.clubInfo === "object") {
        clubInfo = {
          name: String(aiRes.clubInfo.name || clubInfo.name || clubName).trim(),
          country: __srvCtx.normalizeTmCountry(String(aiRes.clubInfo.country || clubInfo.country || "")) || String(clubInfo.country || "").trim(),
          city: String(aiRes.clubInfo.city || clubInfo.city || "").trim(),
          stadium: String(aiRes.clubInfo.stadium || clubInfo.stadium || "").trim(),
          coachName: String(aiRes.clubInfo.coachName || "").trim(),
          isNational: isNationalTarget
        };
      }
      parsedPlayers = aiRes.players;
    }

    const posOrder = new Map(__srvCtx.CANON_POSES.map((p, idx) => [p, idx]));
    const fallbackCountry = __srvCtx.normalizeTmCountry(clubInfo.country || "") || derivedCountry || (!isNationalTarget && reqComp !== "europe" && !clubName ? "Россия" : "");
    if (clubInfo.country) {
      clubInfo.country = __srvCtx.normalizeTmCountry(clubInfo.country) || clubInfo.country;
    }
    const normalizedPreDedup = [];
    for (const raw of parsedPlayers) {
      let name = __srvCtx.cleanTmPlayerName(String(raw?.name || ""));
      if (!name || name.length < 2) continue;
      if (/[a-zA-Z\u00C0-\u024F]{2,}/.test(name)) {
        name = __srvCtx.cleanTmPlayerName(__srvCtx.transliterateLatinNameToRu(name));
      }
      const normP = normalizeTransfermarktPos(String(raw?.pos || ""));
      const altPositions = __srvCtx.normalizeAltPositions(raw?.altPositions?.length ? raw.altPositions : normP.altPositions, normP.pos);
      const numRaw = Number(raw?.number ?? raw?.num);
      const number = Number.isFinite(numRaw) && numRaw > 0 && numRaw <= 99 ? Math.round(numRaw) : null;
      const born = __srvCtx.normalizeBirthDateStr(String(raw?.born || raw?.birthDate || raw?.dob || raw?.birthday || raw?.dateOfBirth || raw?.birth_date || ""));
      let rawNation = __srvCtx.normalizeTmCountry(String(raw?.nation || raw?.nationality || raw?.country || raw?.citizenship || raw?.nat || ""));
      if (rawNation && /[a-zA-Z\u00C0-\u024F]{2,}/.test(rawNation)) {
        rawNation = __srvCtx.normalizeTmCountry(rawNation);
      }
      normalizedPreDedup.push({
        number,
        name,
        pos: normP.pos,
        altPositions,
        born,
        nation: rawNation || fallbackCountry || (reqComp !== "europe" && !isNationalTarget ? "Россия" : ""),
        style: String(raw?.style || "").trim(),
        character: String(raw?.character || "").trim(),
        stats2y: String(raw?.stats2y || "").trim(),
        form: String(raw?.form || "").trim()
      });
    }

    const dedupedPlayers = __srvCtx.dedupTmPlayers(normalizedPreDedup);
    const cleanPlayers = dedupedPlayers.map((pl) => {
      const existing = __srvCtx.findPlayerByNameFlexible(pl.name, {
        born: pl.born,
        foreignTeamId: (tObj?.nationalForeign ? tObj.id : undefined)
      });
      return {
        ...pl,
        born: pl.born || __srvCtx.normalizeBirthDateStr(String(existing?.born || "")),
        nation: pl.nation || __srvCtx.normalizeTmCountry(existing?.nation || ""),
        existsInDb: !!existing,
        existingTeam: existing?.teamId ? __srvCtx.tn(existing.teamId) : (existing?.abroadClub || null)
      };
    });

    cleanPlayers.sort((a, b) => {
      const pa = posOrder.get(a.pos) ?? 99;
      const pb = posOrder.get(b.pos) ?? 99;
      if (pa !== pb) return pa - pb;
      return (a.number ?? 999) - (b.number ?? 999);
    });

    if (!cleanPlayers.length) {
      return __srvCtx.fail(res, "Не удалось разобрать список игроков команды");
    }

    res.json({
      ok: 1,
      source,
      sourceNote,
      clubInfo,
      players: cleanPlayers
    });
  } catch (err: any) {
    console.error("[POST /api/admin/transfermarkt/parse]", err);
    return __srvCtx.fail(res, err?.message || "Ошибка загрузки состава с Transfermarkt", 500);
  }
});
__srvCtx.app.post("/api/admin/transfermarkt/apply", __srvCtx.admin, async (req, res) => {
  try {
    const b = req.body || {};
    const rawIncoming = Array.isArray(b.players) ? b.players.slice(0, 150) : [];
    const incomingPlayers = __srvCtx.dedupTmPlayers(
      rawIncoming.map((item: any) => ({
        ...item,
        name: __srvCtx.cleanTmPlayerName(String(item?.name || "")),
        number: Number.isFinite(Number(item?.number ?? item?.num)) && Number(item?.number ?? item?.num) > 0 && Number(item?.number ?? item?.num) <= 99 ? Math.round(Number(item?.number ?? item?.num)) : null,
        born: __srvCtx.normalizeBirthDateStr(String(item?.born || ""))
      }))
    );
    if (!incomingPlayers.length) return __srvCtx.fail(res, "Список игроков для импорта пуст");
    await __srvCtx.stabilityCtrl?.ensurePreUpdateBackup("transfermarkt_apply", `Импорт Transfermarkt (${incomingPlayers.length} игроков)`);

    const isFreeAgents = !!b.freeAgents || String(b.teamId || "").trim() === "__free__";
    if (isFreeAgents) {
      let added = 0;
      let updated = 0;
      let moved = 0;
      for (const item of incomingPlayers) {
        const name = String(item?.name || "").trim();
        if (!name) continue;
        const normP = normalizeTransfermarktPos(String(item?.pos || ""));
        const altPos = __srvCtx.normalizeAltPositions(item?.altPositions, normP.pos);
        const number = item.number ?? null;
        const born = item.born || "";
        const nation = String(item?.nation || "Россия").trim();

        let p = __srvCtx.findPlayerByNameFlexible(name, { born, nonForeignOnly: true });
        if (p) {
          if (p.teamId) {
            __srvCtx.removePlayerFromClubUsage(p.teamId, p.id);
            moved++;
          } else {
            updated++;
          }
          if (name.length > String(p.name || "").length && !__srvCtx.tmInitialSurnameInfo(name)?.isAbbrev) p.name = name;
          p.teamId = null;
          p.pos = normP.pos;
          if (altPos.length) p.altPositions = altPos;
          if (born) p.born = born;
          if (nation) p.nation = nation;
          if (number !== null) { p.number = number; p.num = number; }
          if (item?.style) p.style = String(item.style).trim();
          if (item?.character) p.character = String(item.character).trim();
          if (item?.stats2y) p.stats2y = String(item.stats2y).trim();
          if (item?.form) p.form = String(item.form).trim();
          p.verified = true;
          p.__tm = 1;
          delete p.abroadClub;
          delete p.abroadCountry;
          delete p.foreignNational;
          p.updatedAt = new Date().toISOString();
        } else {
          p = __srvCtx.cardFrom({
            name,
            pos: normP.pos,
            altPositions: altPos,
            born,
            nation,
            realClub: "Свободный агент",
            style: String(item?.style || "").trim(),
            character: String(item?.character || "").trim(),
            stats2y: String(item?.stats2y || "").trim(),
            form: String(item?.form || "").trim(),
            __llm: 1
          }, { teamId: null, name, pos: normP.pos, nation, altPositions: altPos });
          p.__tm = 1;
          if (number !== null) { p.number = number; p.num = number; }
          __srvCtx.db.players.push(p);
          added++;
        }
      }
      __srvCtx.syncPlayerAges();
      __srvCtx.invalidateAgg();
      __srvCtx.save("players");
      return res.json({
        ok: 1,
        freeAgents: true,
        stats: { added, updated, moved, removed: 0, registered: 0 }
      });
    }

    let targetTeam = b.teamId ? __srvCtx.team(String(b.teamId).trim()) : null;
    const rawClubName = String(b.clubName || "").trim();
    if (!targetTeam && rawClubName && !b.forceCreate) {
      targetTeam = (__srvCtx.db.teams || []).find((t: any) => __srvCtx.norm(t.name) === __srvCtx.norm(rawClubName)) || null;
    }

    let createdTeam = false;
    if (!targetTeam) {
      if (!rawClubName) return __srvCtx.fail(res, "Выберите существующий клуб / сборную или укажите название");
      const reqComp = String(b.comp || "").trim();
      const rawCountry = String(b.country || "").trim();
      const comp = (reqComp && __srvCtx.db.comps.some((c: any) => c.id === reqComp))
        ? reqComp
        : "europe";
      const isNewNational = comp === "national" || comp === "national_u21";
      const country = rawCountry || (isNewNational ? rawClubName.replace(/^сборная\s+/i, "").replace(/\s*u-?21$/i, "").trim() : (comp === "europe" ? "Европа" : "Россия"));
      targetTeam = {
        id: __srvCtx.uid(),
        code: "",
        name: rawClubName,
        comp,
        country,
        city: String(b.city || "").trim(),
        stadium: String(b.stadium || "").trim() || (isNewNational ? `Национальный стадион (${country || rawClubName})` : ""),
        logo: __srvCtx.getTeamLogo(rawClubName, null, comp),
        budget: isNewNational ? 0 : (comp === "europe" ? 1e7 : 5e5),
        hasOwner: false,
        tmImported: true,
        ...(isNewNational ? { national: "foreign", nationalForeign: true } : {})
      };
      __srvCtx.db.teams.push(targetTeam);
      createdTeam = true;
    } else {
      targetTeam.tmImported = true;
      if (b.country && !targetTeam.country) targetTeam.country = String(b.country).trim();
      if (b.city && !targetTeam.city) targetTeam.city = String(b.city).trim();
      if (b.stadium && !targetTeam.stadium) targetTeam.stadium = String(b.stadium).trim();
    }

    const replace = !!b.replace;
    const register = b.register !== false;
    const applyCoach = !!b.applyCoach && !!String(b.coachName || "").trim();
    const rusNtType = __srvCtx.ntTypeOfTid(targetTeam.id);
    const isForeignNt = !rusNtType && (!!targetTeam.nationalForeign || targetTeam.national === "foreign" || targetTeam.comp === "national" || targetTeam.comp === "national_u21");

    let added = 0;
    let updated = 0;
    let moved = 0;
    let removed = 0;
    let registered = 0;

    const importedPlayerIds = new Set<string>();

    if (rusNtType) {
      __srvCtx.db.nationalTeam ||= { main: { calledIds: [] }, u21: { calledIds: [] } };
      __srvCtx.db.nationalTeam[rusNtType] ||= { calledIds: [] };
      const calledSet = new Set<string>(replace ? [] : (Array.isArray(__srvCtx.db.nationalTeam[rusNtType].calledIds) ? __srvCtx.db.nationalTeam[rusNtType].calledIds : []));
      if (replace) {
        removed = Math.max(0, (Array.isArray(__srvCtx.db.nationalTeam[rusNtType].calledIds) ? __srvCtx.db.nationalTeam[rusNtType].calledIds.length : 0));
      }
      for (const item of incomingPlayers) {
        const name = String(item?.name || "").trim();
        if (!name) continue;
        const normP = normalizeTransfermarktPos(String(item?.pos || ""));
        const altPos = __srvCtx.normalizeAltPositions(item?.altPositions, normP.pos);
        const number = item.number ?? null;
        const born = item.born || "";
        const nation = String(item?.nation || "Россия").trim();

        let p = __srvCtx.findPlayerByNameFlexible(name, { born, nonForeignOnly: true });
        if (p) {
          if (born && !p.born) p.born = born;
          if (nation && !p.nation) p.nation = nation;
          if (number !== null && !p.number) { p.number = number; p.num = number; }
          p.__tm = 1;
          updated++;
        } else {
          p = __srvCtx.cardFrom({
            name,
            pos: normP.pos,
            altPositions: altPos,
            born,
            nation,
            realClub: "Свободный агент",
            style: String(item?.style || "").trim(),
            character: String(item?.character || "").trim(),
            stats2y: String(item?.stats2y || "").trim(),
            form: String(item?.form || "").trim(),
            __llm: 1
          }, { teamId: null, name, pos: normP.pos, nation, altPositions: altPos });
          p.__tm = 1;
          if (number !== null) { p.number = number; p.num = number; }
          __srvCtx.db.players.push(p);
          added++;
        }
        calledSet.add(p.id);
        importedPlayerIds.add(p.id);
        registered++;
      }
      __srvCtx.db.nationalTeam[rusNtType].calledIds = [...calledSet];
      __srvCtx.db.squads[targetTeam.id] = [...calledSet];
      if (replace) removed = Math.max(0, removed - calledSet.size);
    } else {
      for (const item of incomingPlayers) {
        const name = String(item?.name || "").trim();
        if (!name) continue;
        const normP = normalizeTransfermarktPos(String(item?.pos || ""));
        const altPos = __srvCtx.normalizeAltPositions(item?.altPositions, normP.pos);
        const number = item.number ?? null;
        const born = item.born || "";
        const nation = String(item?.nation || targetTeam.country || "Россия").trim();

        let p = isForeignNt
          ? __srvCtx.findPlayerByNameFlexible(name, { foreignTeamId: targetTeam.id, born })
          : __srvCtx.findPlayerByNameFlexible(name, { born, nonForeignOnly: true });
        if (p) {
          if (p.teamId && p.teamId !== targetTeam.id) {
            __srvCtx.removePlayerFromClubUsage(p.teamId, p.id);
            moved++;
          } else {
            updated++;
          }
          if (name.length > String(p.name || "").length && !__srvCtx.tmInitialSurnameInfo(name)?.isAbbrev) p.name = name;
          p.teamId = targetTeam.id;
          p.pos = normP.pos;
          if (altPos.length) p.altPositions = altPos;
          if (born) p.born = born;
          if (nation) p.nation = nation;
          if (number !== null) { p.number = number; p.num = number; }
          if (item?.style) p.style = String(item.style).trim();
          if (item?.character) p.character = String(item.character).trim();
          if (item?.stats2y) p.stats2y = String(item.stats2y).trim();
          if (item?.form) p.form = String(item.form).trim();
          if (isForeignNt) {
            p.foreignNational = true;
            p.playedForOtherNationalTeam = true;
            p.otherNationalTeam = targetTeam.country || targetTeam.name;
          }
          p.verified = true;
          p.__tm = 1;
          delete p.abroadClub;
          delete p.abroadCountry;
          delete p.formerClub;
          delete p.releasedAt;
          p.updatedAt = new Date().toISOString();
        } else {
          p = __srvCtx.cardFrom({
            name,
            pos: normP.pos,
            altPositions: altPos,
            born,
            nation,
            realClub: targetTeam.name,
            style: String(item?.style || "").trim(),
            character: String(item?.character || "").trim(),
            stats2y: String(item?.stats2y || "").trim(),
            form: String(item?.form || "").trim(),
            __llm: 1
          }, { teamId: targetTeam.id, name, pos: normP.pos, nation, altPositions: altPos });
          p.__tm = 1;
          if (number !== null) { p.number = number; p.num = number; }
          if (isForeignNt) {
            p.foreignNational = true;
            p.playedForOtherNationalTeam = true;
            p.otherNationalTeam = targetTeam.country || targetTeam.name;
          }
          __srvCtx.db.players.push(p);
          added++;
        }

        importedPlayerIds.add(p.id);
        if (register && __srvCtx.tryAutoRegisterPlayer(targetTeam.id, p, true)) {
          registered++;
        }
      }

      if (replace) {
        for (const pl of __srvCtx.db.players || []) {
          if (pl.teamId === targetTeam.id && !importedPlayerIds.has(pl.id)) {
            __srvCtx.removePlayerFromClubUsage(targetTeam.id, pl.id);
            pl.teamId = null;
            removed++;
          }
        }
      }
      if (Array.isArray(__srvCtx.db.squads[targetTeam.id])) {
        __srvCtx.db.squads[targetTeam.id] = [...new Set(__srvCtx.db.squads[targetTeam.id])];
      }
    }

    if (applyCoach) {
      const coachName = String(b.coachName || "").trim();
      __srvCtx.db.staff ||= [];
      const existingHead = __srvCtx.db.staff.find((s: any) => s.teamId === targetTeam.id && s.role === "head");
      if (existingHead) {
        existingHead.name = coachName;
      } else {
        __srvCtx.db.staff.push({
          id: `staff_${targetTeam.id}_head`,
          teamId: targetTeam.id,
          teamName: targetTeam.name,
          name: coachName,
          role: "head",
          roleTitle: __srvCtx.STAFF_ROLES?.head?.title || "Главный тренер",
          specialty: __srvCtx.STAFF_ROLES?.head?.desc || "",
          salary: 8e6,
          reputation: "Высокая",
          age: 45,
          nationality: targetTeam.country || "Россия",
          brief: __srvCtx.STAFF_ROLES?.head?.desc || "",
          pending: false
        });
      }
    }

    __srvCtx.ensureTeamCodes();
    __srvCtx.ensureStadiumsSynced();
    __srvCtx.syncPlayerAges();
    __srvCtx.invalidateAgg();
    __srvCtx.save(["squads", "staff", "players"]);

    res.json({
      ok: 1,
      createdTeam,
      team: __srvCtx.pubTeam(targetTeam, true),
      stats: { added, updated, moved, removed, registered }
    });
  } catch (err: any) {
    console.error("[POST /api/admin/transfermarkt/apply]", err);
    return __srvCtx.fail(res, err?.message || "Ошибка импорта состава в клуб", 500);
  }
});
__srvCtx.app.post("/api/admin/transfers/clear-offers", __srvCtx.admin, (req, res) => {
  const includeScheduled = !!req.body?.includeScheduled;
  const reqBefore = (__srvCtx.db.transferRequests || []).length;
  const foBefore = (__srvCtx.db.foreignOffers || []).length;
  const trBefore = (__srvCtx.db.transfers || []).length;
  if (includeScheduled) {
    __srvCtx.db.transferRequests = [];
    __srvCtx.db.foreignOffers = [];
    __srvCtx.db.transfers = (__srvCtx.db.transfers || []).filter((t) => t.status !== "pending" && t.status !== "scheduled");
  } else {
    __srvCtx.db.transferRequests = (__srvCtx.db.transferRequests || []).filter((r) => r.status === "scheduled");
    __srvCtx.db.foreignOffers = (__srvCtx.db.foreignOffers || []).filter((o) => o.status === "scheduled");
    __srvCtx.db.transfers = (__srvCtx.db.transfers || []).filter((t) => t.status !== "pending");
  }
  __srvCtx.db.foreignScoutDecisions = [];
  const reqCount = reqBefore - __srvCtx.db.transferRequests.length;
  const foreignCount = foBefore - __srvCtx.db.foreignOffers.length;
  const pendingCount = trBefore - __srvCtx.db.transfers.length;
  __srvCtx.save(["transferRequests", "foreignOffers", "transfers", "foreignScoutDecisions"]);
  res.json({
    ok: 1,
    requests: reqCount,
    foreign: foreignCount,
    pending: pendingCount,
    message: `\u0423\u0434\u0430\u043B\u0435\u043D\u043E: \u0437\u0430\u044F\u0432\u043E\u043A \u043D\u0430 \u0442\u0440\u0430\u043D\u0441\u0444\u0435\u0440\u044B \u0438\u0437 \u0415\u0432\u0440\u043E\u043F\u044B \u2014 ${reqCount}, \u043F\u0440\u0435\u0434\u043B\u043E\u0436\u0435\u043D\u0438\u0439 \u0437\u0430 \u0440\u0443\u0431\u0435\u0436 \u2014 ${foreignCount}, \u043F\u0440\u0435\u0434\u043B\u043E\u0436\u0435\u043D\u0438\u0439 \u043C\u0435\u0436\u0434\u0443 \u043A\u043B\u0443\u0431\u0430\u043C\u0438 \u2014 ${pendingCount}.`
  });
});
__srvCtx.app.post("/api/admin/players/clear-all", __srvCtx.admin, async (req, res) => {
  await __srvCtx.stabilityCtrl?.ensurePreUpdateBackup("players_clear_all", "Перед полным удалением всех игроков");
  const count = (__srvCtx.db.players || []).length;
  __srvCtx.db.players = [];
  __srvCtx.db.squads = {};
  __srvCtx.db.lineups = {};
  __srvCtx.db.foreignOffers = [];
  __srvCtx.db.foreignScoutDecisions = [];
  __srvCtx.db.scoutWatchlist = {};
  __srvCtx.save(["transferRequests", "foreignOffers", "transfers", "foreignScoutDecisions", "players", "squads", "lineups", "scoutWatchlist"]);
  res.json({ ok: 1, cleared: count, message: `\u0412\u0441\u0435 \u0438\u0433\u0440\u043E\u043A\u0438 (${count}) \u0443\u0441\u043F\u0435\u0448\u043D\u043E \u0443\u0434\u0430\u043B\u0435\u043D\u044B \u0438\u0437 \u0431\u0430\u0437\u044B \u0434\u0430\u043D\u043D\u044B\u0445.` });
});
__srvCtx.app.post("/api/admin/foreign-offers/generate", __srvCtx.admin, async (req, res) => {
  const { playerId, teamId } = req.body;
  let p = playerId ? __srvCtx.player(playerId) : null;
  if (!p && teamId) {
    const sq = __srvCtx.squadOf(teamId);
    p = sq[0];
  }
  if (!p) p = (__srvCtx.db.players || [])[0];
  if (!p) return __srvCtx.fail(res, "\u0418\u0433\u0440\u043E\u043A \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D");
  const clb = __srvCtx.team(p.teamId);
  if (!clb) return __srvCtx.fail(res, "\u041A\u043B\u0443\u0431 \u0438\u0433\u0440\u043E\u043A\u0430 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D");
  try {
    const seasonProfile = __srvCtx.collectPlayerSeasonScoutProfile(__srvCtx.db, p.id);
    const clubCtx = __srvCtx.getClubLeagueContext(__srvCtx.db, clb);
    const offer = await createForeignOfferWithAI({
      player: p,
      club: clb,
      db2: __srvCtx.db,
      clubCtx,
      seasonStats: seasonProfile,
      triggerReason: req.body?.reason || undefined,
      performanceReason: req.body?.reason || undefined
    });
    if (!__srvCtx.db.foreignOffers) __srvCtx.db.foreignOffers = [];
    __srvCtx.db.foreignOffers.push(offer);
    if (!__srvCtx.db.transfers) __srvCtx.db.transfers = [];
    const foreignTrObj = {
      id: "tr_" + offer.id,
      pid: offer.pid,
      playerName: offer.playerName,
      pos: offer.pos,
      from: clb.id,
      fromName: clb.name,
      to: null,
      toName: offer.buyerClub,
      isForeign: true,
      buyerCountry: offer.buyerCountry,
      buyerFlag: offer.buyerFlag,
      type: offer.type,
      ...(offer.type === "loan" ? {
        transferType: offer.transferType,
        loanDuration: offer.loanDuration,
        loanDurationLabel: offer.loanDurationLabel,
        loanUntil: offer.loanUntil,
        loanUntilText: offer.loanUntilText,
        loanTerm: offer.loanTerm
      } : {}),
      fee: offer.fee,
      feeAmount: offer.feeAmount,
      date: offer.date.slice(0, 10),
      status: "pending",
      clubApproval: "pending",
      adminApproval: "approved",
      note: offer.scoutReport,
      foreignOfferId: offer.id
    };
    __srvCtx.db.transfers.push(foreignTrObj);
    __srvCtx.save(["foreignOffers", "transfers"]);
    __srvCtx.tgNotifyTransferOffer(foreignTrObj);
    res.json({ ok: 1, offer, message: `\u041E\u0444\u0444\u0435\u0440 \u043E\u0442 \xAB${offer.buyerClub}\xBB \u0441\u0444\u043E\u0440\u043C\u0438\u0440\u043E\u0432\u0430\u043D.` });
  } catch (err: any) {
    __srvCtx.fail(res, err?.message || "\u041E\u0448\u0438\u0431\u043A\u0430 \u0433\u0435\u043D\u0435\u0440\u0430\u0446\u0438\u0438 \u043E\u0444\u0444\u0435\u0440\u0430", Number(err?.status) || 500);
  }
});
__srvCtx.app.post("/api/admin/transfer", __srvCtx.admin, (req, res) => {
  const t = __srvCtx.db.transfers.find((x) => x.id === req.body.id);
  const allowRejectScheduled = !req.body.approve && t?.status === "scheduled";
  if (!t || (t.status !== "pending" && !allowRejectScheduled)) return __srvCtx.fail(res, "\u0417\u0430\u044F\u0432\u043A\u0430 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u0430");
  if (req.body.approve) {
    t.adminApproval = "approved";
    if (req.body.force || !t.isRplToRpl) {
      t.clubApproval = "approved";
    }
    const executed = executeTransferIfBothApproved(t);
    __srvCtx.save("transfers");
    res.json({ ok: 1, approved: true, executed, scheduled: t.status === "scheduled", isRplToRpl: t.isRplToRpl, clubApproval: t.clubApproval });
  } else {
    t.adminApproval = "rejected";
    t.status = "rejected";
    delete t.scheduledForNextWindow;
    t.rejectReason = "\u041E\u0442\u043A\u043B\u043E\u043D\u0435\u043D\u043E \u0430\u0434\u043C\u0438\u043D\u0438\u0441\u0442\u0440\u0430\u0442\u043E\u0440\u043E\u043C";
    __srvCtx.save("transfers");
    res.json({ ok: 1, rejected: true });
  }
});
__srvCtx.app.post("/api/admin/transfer/respond", __srvCtx.admin, (req, res) => {
  const { transferId, action, force } = req.body;
  const t = __srvCtx.db.transfers.find((x) => x.id === transferId);
  const allowRejectScheduled = action !== "approve" && t?.status === "scheduled";
  if (!t || (t.status !== "pending" && !allowRejectScheduled)) return __srvCtx.fail(res, "Заявка не найдена или уже закрыта");
  if (t.foreignOfferId) {
    const linkedOffer = (__srvCtx.db.foreignOffers || []).find((o) => o.id === t.foreignOfferId);
    if (linkedOffer && (linkedOffer.status === "pending" || (action !== "approve" && linkedOffer.status === "scheduled"))) {
      try {
        const result: any = respondToForeignOffer(__srvCtx.db, linkedOffer.id, action === "approve" ? "accept" : "reject");
        __srvCtx.save(["transfers", "foreignOffers"]);
        const isScheduled = result?.status === "scheduled" || !!result?.scheduled;
        const isExecuted = action === "approve" && !isScheduled;
        return res.json({
          ok: 1,
          approved: action === "approve",
          rejected: action !== "approve",
          executed: isExecuted,
          scheduled: isScheduled,
          transfer: t,
          offer: result.offer,
          message: action === "approve"
            ? (isScheduled
              ? `Зарубежный трансфер ${t.playerName} в «${t.toName}» согласован! Так как ТО закрыто, он вступит в силу при открытии следующего окна.`
              : `Зарубежный трансфер ${t.playerName} в «${t.toName}» проведён администратором!`)
            : "Зарубежное предложение отклонено администратором"
        });
      } catch (err: any) {
        return __srvCtx.fail(res, err?.message || "Ошибка обработки зарубежного трансфера");
      }
    }
  }
  if (t.transferRequestId && action !== "approve") {
    const linkedReq = (__srvCtx.db.transferRequests || []).find((r) => r.id === t.transferRequestId);
    if (linkedReq && (linkedReq.status === "pending" || linkedReq.status === "scheduled")) {
      linkedReq.status = "rejected";
      delete linkedReq.scheduledForNextWindow;
      linkedReq.rejectReason = "Отклонено администратором";
    }
  }
  if (action === "approve") {
    if (t.type === "free_agent") {
      const p = __srvCtx.player(t.pid);
      if (!p) return __srvCtx.fail(res, "Игрок не найден", 404);
      if (p.teamId && p.teamId !== t.to) {
        t.adminApproval = "rejected";
        t.status = "rejected";
        t.rejectReason = `Игрок уже подписан клубом «${__srvCtx.tn(p.teamId)}»`;
        __srvCtx.save("transferRequests");
        return __srvCtx.fail(res, `Игрок ${p.name} уже подписан клубом «${__srvCtx.tn(p.teamId)}»`);
      }
    }
    t.adminApproval = "approved";
    if (force || !t.isRplToRpl) {
      t.clubApproval = "approved";
    }
    const executed = executeTransferIfBothApproved(t);
    const isScheduled = t.status === "scheduled";
    __srvCtx.save("transferRequests");
    res.json({
      ok: 1,
      approved: true,
      executed,
      scheduled: isScheduled,
      transfer: t,
      message: executed
        ? (t.type === "free_agent"
          ? `Подписание свободного агента ${t.playerName} в «${t.toName}» одобрено администратором!`
          : "Сделка окончательно одобрена и завершена!")
        : isScheduled
          ? `Сделка согласована! Так как трансферное окно закрыто, переход ${t.playerName} в «${t.toName}» вступит в силу при открытии следующего ТО.`
          : "Администратор одобрил сделку. Ожидается подтверждение от владельца клуба."
    });
  } else {
    t.adminApproval = "rejected";
    t.status = "rejected";
    delete t.scheduledForNextWindow;
    t.rejectReason = "Отклонено администратором";
    __srvCtx.save("transfers");
    res.json({ ok: 1, rejected: true, message: "Сделка отклонена администратором" });
  }
});
__srvCtx.app.post("/api/admin/transfer/ai-advice", __srvCtx.admin, async (req, res) => {
  const { transferId } = req.body;
  const t = __srvCtx.db.transfers.find((x) => x.id === transferId);
  if (!t) return __srvCtx.fail(res, "\u0422\u0440\u0430\u043D\u0441\u0444\u0435\u0440 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D");
  const p = __srvCtx.player(t.pid);
  const fromT = __srvCtx.team(t.from);
  const toT = __srvCtx.team(t.to);
  try {
    const advice = await getTransferAiAdvice(t, p, fromT, toT);
    t.aiAdvice = advice;
    __srvCtx.save("transfers");
    res.json({ ok: 1, advice, transferId: t.id });
  } catch (e: any) {
    res.status(Number(e?.status) || 503).json({ error: e?.message || "\u041E\u0448\u0438\u0431\u043A\u0430 \u0433\u0435\u043D\u0435\u0440\u0430\u0446\u0438\u0438 \u0441\u043E\u0432\u0435\u0442\u0430" });
  }
});
__srvCtx.app.post("/api/admin/transfer/direct", __srvCtx.admin, (req, res) => {
  const { pid, toTeamId, transferType, fee, force } = req.body;
  const p = __srvCtx.player(pid);
  const toTeam = __srvCtx.team(toTeamId);
  if (!p || !toTeam) return __srvCtx.fail(res, "\u0418\u0433\u0440\u043E\u043A \u0438\u043B\u0438 \u043A\u043B\u0443\u0431 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D");
  const fromTeamId = p.teamId;
  const fromTeam = __srvCtx.team(fromTeamId);
  const { feeStr, feeAmount: feeNum } = __srvCtx.sanitizeFeePair(fee, "\u20AC1.0M");
  const loanMap = {
    "loan_0.5": "\u0410\u0440\u0435\u043D\u0434\u0430 (0.5 \u0433\u043E\u0434\u0430)",
    "loan_1": "\u0410\u0440\u0435\u043D\u0434\u0430 (1 \u0433\u043E\u0434)",
    "loan_1.5": "\u0410\u0440\u0435\u043D\u0434\u0430 (1.5 \u0433\u043E\u0434\u0430)",
    "loan_2": "\u0410\u0440\u0435\u043D\u0434\u0430 (2 \u0433\u043E\u0434\u0430)",
    "loan_mandatory_rpl": "\u0410\u0440\u0435\u043D\u0434\u0430 \u0441 \u043E\u0431\u044F\u0437\u0430\u0442\u0435\u043B\u044C\u043D\u044B\u043C \u0432\u044B\u043A\u0443\u043F\u043E\u043C"
  };
  const isMandatoryBuyout = transferType === "loan_mandatory_rpl" || !!req.body.mandatoryBuyout;
  const isLoan = !!loanMap[transferType] || isMandatoryBuyout;
  const buyoutFeeStr = isMandatoryBuyout ? __srvCtx.sanitizeFeePair(req.body.buyoutFee, feeNum > 0 ? feeStr : "\u20AC1.0M").feeStr : null;
  const loanCondition = isMandatoryBuyout ? String(req.body.loanCondition || req.body.buyoutCondition || "\u0421\u043E\u0445\u0440\u0430\u043D\u0435\u043D\u0438\u0435 \u043F\u0440\u043E\u043F\u0438\u0441\u043A\u0438 \u0432 \u0420\u041F\u041B").trim() : null;
  const sellOnPct = Math.min(90, Math.max(0, Number(req.body.sellOnPercent) || 0));
  const gameNow = __srvCtx.getCurrentGameDate();
  const resolvedLoanUntil = isLoan ? computeLoanUntil({ transferType, loanUntil: req.body.loanUntil, baseDate: gameNow }) : null;
  let note = isMandatoryBuyout ? `\u0410\u0440\u0435\u043D\u0434\u0430 \u0441 \u043E\u0431\u044F\u0437\u0430\u0442\u0435\u043B\u044C\u043D\u044B\u043C \u0432\u044B\u043A\u0443\u043F\u043E\u043C (${buyoutFeeStr})${resolvedLoanUntil ? ` \u0434\u043E ${__srvCtx.ruDateStr(resolvedLoanUntil)}` : ""}${loanCondition ? ` \u043F\u0440\u0438 \u0443\u0441\u043B\u043E\u0432\u0438\u0438: \xAB${loanCondition}\xBB` : ""}` : isLoan ? `${loanMap[transferType] || "\u0410\u0440\u0435\u043D\u0434\u0430"}${resolvedLoanUntil ? ` \u0434\u043E ${__srvCtx.ruDateStr(resolvedLoanUntil)}` : ""}` : "\u041F\u043E\u043B\u043D\u043E\u0446\u0435\u043D\u043D\u044B\u0439 \u0442\u0440\u0430\u043D\u0441\u0444\u0435\u0440";
  if (sellOnPct > 0) {
    note += ` \xB7 Sell-on clause ${sellOnPct}%`;
  }
  const isRplToRpl = (fromTeam?.comp === "rpl" || fromTeam?.comp === "fnl") && (toTeam?.comp === "rpl" || toTeam?.comp === "fnl");
  const customComment = typeof req.body.comment === "string" ? req.body.comment.trim().slice(0, 280) : "";
  const trObj: any = {
    id: __srvCtx.uid(),
    pid: p.id,
    playerName: p.name,
    pos: p.pos || "\u0426\u041F",
    from: fromTeamId || "free_agent",
    fromName: fromTeam?.name || "\u0421\u0432\u043E\u0431\u043E\u0434\u043D\u044B\u0439 \u0430\u0433\u0435\u043D\u0442",
    to: toTeamId,
    toName: toTeam.name,
    fee: feeStr,
    feeAmount: feeNum,
    type: isMandatoryBuyout ? "loan_mandatory_rpl" : isLoan ? "loan" : "transfer",
    transferType,
    loanUntil: resolvedLoanUntil,
    mandatoryBuyoutOnRplRetention: isMandatoryBuyout,
    mandatoryBuyout: isMandatoryBuyout,
    buyoutFee: buyoutFeeStr,
    loanCondition,
    sellOnPercent: sellOnPct,
    note,
    ...(customComment ? { comment: customComment } : {}),
    status: "pending",
    isRplToRpl,
    adminApproval: "approved",
    clubApproval: isRplToRpl && !force ? "pending" : "approved",
    clubApprovedBy: fromTeamId,
    date: (/* @__PURE__ */ new Date()).toISOString().slice(0, 10),
    gameDate: gameNow,
    at: Date.now(),
    byAdmin: true
  };
  __srvCtx.db.transfers.unshift(trObj);
  if (!isRplToRpl || force) {
    const executed = executeTransferIfBothApproved(trObj);
    const isScheduled = trObj.status === "scheduled";
    __srvCtx.save(["transfers", "players", "squads", "teams", "budgetHistory", "lineups"]);
    return res.json({
      ok: 1,
      executed,
      scheduled: isScheduled,
      player: p,
      transfer: trObj,
      message: executed
        ? `\u0422\u0440\u0430\u043D\u0441\u0444\u0435\u0440 \u0438\u0433\u0440\u043E\u043A\u0430 ${p.name} \u0432 \xAB${toTeam.name}\xBB (${feeStr}) \u0443\u0441\u043F\u0435\u0448\u043D\u043E \u043E\u0444\u043E\u0440\u043C\u043B\u0435\u043D.`
        : `\u0421\u0434\u0435\u043B\u043A\u0430 \u0441\u043E\u0433\u043B\u0430\u0441\u043E\u0432\u0430\u043D\u0430! \u0422\u0430\u043A \u043A\u0430\u043A \u0442\u0440\u0430\u043D\u0441\u0444\u0435\u0440\u043D\u043E\u0435 \u043E\u043A\u043D\u043E \u0437\u0430\u043A\u0440\u044B\u0442\u043E, \u0438\u0433\u0440\u043E\u043A ${p.name} \u043F\u0435\u0440\u0435\u0439\u0434\u0451\u0442 \u0432 \xAB${toTeam.name}\xBB (${feeStr}) \u043F\u0440\u0438 \u043E\u0442\u043A\u0440\u044B\u0442\u0438\u0438 \u0441\u043B\u0435\u0434\u0443\u044E\u0449\u0435\u0433\u043E \u0422\u041E.`
    });
  }
  __srvCtx.save("transfers");
  __srvCtx.tgNotifyTransferOffer(trObj);
  res.json({
    ok: 1,
    executed: false,
    pendingClub: true,
    transfer: trObj,
    message: `\u0417\u0430\u043F\u0440\u043E\u0441 \u043D\u0430 ${isLoan ? "\u0430\u0440\u0435\u043D\u0434\u0443" : "\u0442\u0440\u0430\u043D\u0441\u0444\u0435\u0440"} \u0438\u0433\u0440\u043E\u043A\u0430 ${p.name} (${feeStr}) \u043E\u0442\u043F\u0440\u0430\u0432\u043B\u0435\u043D \u0432\u043B\u0430\u0434\u0435\u043B\u044C\u0446\u0443 \xAB${fromTeam?.name}\xBB. \u041F\u0435\u0440\u0435\u0445\u043E\u0434 \u0441\u043E\u0441\u0442\u043E\u0438\u0442\u0441\u044F \u043F\u0440\u0438 \u0441\u043E\u0433\u043B\u0430\u0441\u0438\u0438 \u043A\u043B\u0443\u0431\u0430.`
  });
});
__srvCtx.app.post("/api/club/transfer-request", __srvCtx.needClub, async (req, res) => {
  const { playerName, fee, transferType, list, text, players, pos, age, fromClub, club, europeanClub, nationality, nation, country, fromCountry } = req.body;
  const targetClubId = req.tid || req.me?.teamId;
  const buyerTeam = __srvCtx.team(targetClubId);
  if (!buyerTeam) return __srvCtx.fail(res, "Клуб не найден");
  let itemsToProcess = [];
  if (Array.isArray(players) && players.length > 0) {
    itemsToProcess = players.map((p) => {
      const isMand = String(p.transferType || p.type || "").includes("mandatory") || !!p.mandatoryBuyout;
      const isLn = isMand || String(p.transferType || p.type || "").includes("loan");
      const tp = isMand ? "loan_mandatory_rpl" : String(p.transferType || p.type || "").includes("loan") ? "loan" : "transfer";
      return {
        name: String(p.playerName || p.name || "").trim(),
        pos: __srvCtx.normalizeEuroPos(p.pos),
        age: __srvCtx.parseEuroAge(p.age),
        nationality: String(p.nationality || p.nation || p.country || p.fromCountry || "").trim(),
        fromClub: String(p.fromClub || p.club || p.europeanClub || "").trim(),
        fee: String(p.fee || "€5.0M").trim(),
        type: tp,
        loanUntil: isLn ? computeLoanUntil({ transferType: tp, loanUntil: p.loanUntil, baseDate: __srvCtx.getCurrentGameDate() }) : null,
        mandatoryBuyout: isMand,
        buyoutFee: isMand ? String(p.buyoutFee || p.fee || "€8.0M").trim() : void 0,
        loanCondition: isMand ? String(p.loanCondition || p.buyoutCondition || "Сохранение прописки в РПЛ").trim() : void 0,
        sellOnPercent: Math.min(90, Math.max(0, Number(p.sellOnPercent) || 0))
      };
    }).filter((x) => x.name.length > 0);
  } else if (typeof (list || text) === "string" && (list || text).trim().length > 0) {
    const rawLines = String(list || text).split("\n");
    for (const rawLine of rawLines) {
      const l = rawLine.trim();
      if (!l || l.startsWith("#") || l.startsWith("//")) continue;
      const parts = l.split(/[,;—–]+|\s+-\s+/).map((s) => s.trim()).filter(Boolean);
      if (parts.length === 0) continue;
      const name = parts[0];
      const fullLine = l.toLowerCase();
      const isMand = /сохранении|прописки|mandatory|выкуп|услови/i.test(fullLine);
      const isLoan = isMand || /аренда|loan/i.test(fullLine);
      const dateMatch = l.match(/(?:до\s+)?(\d{4}-\d{2}-\d{2}|\d{2}\.\d{2}\.\d{4})/i);
      const parsedLoanUntil = isLoan ? computeLoanUntil({
        transferType: isMand ? "loan_mandatory_rpl" : "loan",
        loanUntil: dateMatch ? dateMatch[1] : null,
        note: l,
        baseDate: __srvCtx.getCurrentGameDate()
      }) : null;
      const sellMatch = fullLine.match(/(?:sell[- ]?on|перепродаж\w*)[^\d]*(\d+)\s*%/i) || fullLine.match(/(\d+)\s*%\s*(?:sell[- ]?on|перепродаж\w*)/i);
      const sellOnPct = sellMatch ? Math.min(90, Math.max(0, Number(sellMatch[1]))) : 0;
      let cond = isMand ? "Сохранение прописки в РПЛ" : void 0;
      const condMatch = l.match(/услови[^\s:]*:\s*([^,;]+)/i) || l.match(/при условии\s*([^,;]+)/i);
      if (condMatch) cond = condMatch[1].trim();
      let parsedPos = "";
      let parsedAge = null;
      let parsedNat = "";
      let parsedClub = "";
      let feePart = "";
      const freeTextTokens = [];
      for (const tok of parts.slice(1)) {
        if (/^(?:до\s+)?(?:\d{4}-\d{2}-\d{2}|\d{2}\.\d{2}\.\d{4})$/i.test(tok)) {
          continue;
        }
        const maybePos = __srvCtx.normalizeEuroPos(tok);
        if (!parsedPos && maybePos) {
          parsedPos = maybePos;
          continue;
        }
        if (parsedAge === null && /^(?:возраст[:\s]*)?(\d{2})(?:\s*(?:л\.|лет|год|года))?$/i.test(tok)) {
          const a = __srvCtx.parseEuroAge(tok);
          if (a !== null) {
            parsedAge = a;
            continue;
          }
        }
        if (/^(?:страна|гражданство)[:\s]+/i.test(tok)) {
          parsedNat = tok.replace(/^(?:страна|гражданство)[:\s]+/i, "").trim();
          continue;
        }
        if (/^клуб[:\s]+/i.test(tok)) {
          parsedClub = tok.replace(/^клуб[:\s]+/i, "").trim();
          continue;
        }
        if (!feePart && (/[€$₽]|\b\d+(?:[.,]\d+)?\s*(?:M|K|млн|тыс)\b/i.test(tok) || /^\d[\d\s\u00A0]*(?:[.,]\d+)?$/.test(tok))) {
          feePart = tok;
          continue;
        }
        if (/(?:покупка|трансфер|аренда|loan|transfer|выкуп|sell[- ]?on|перепродаж|услови|%)/i.test(tok)) {
          continue;
        }
        freeTextTokens.push(tok);
      }
      if (freeTextTokens.length >= 2) {
        if (!parsedNat && !parsedClub) {
          if (__srvCtx.EURO_COUNTRY_RE.test(freeTextTokens[1]) && !__srvCtx.EURO_COUNTRY_RE.test(freeTextTokens[0])) {
            parsedClub = freeTextTokens[0];
            parsedNat = freeTextTokens[1];
          } else {
            parsedNat = freeTextTokens[0];
            parsedClub = freeTextTokens[1];
          }
        } else if (!parsedNat) {
          parsedNat = freeTextTokens[0];
        } else if (!parsedClub) {
          parsedClub = freeTextTokens[0];
        }
      } else if (freeTextTokens.length === 1) {
        if (!parsedNat && __srvCtx.EURO_COUNTRY_RE.test(freeTextTokens[0])) {
          parsedNat = freeTextTokens[0];
        } else if (!parsedClub) {
          parsedClub = freeTextTokens[0];
        } else if (!parsedNat) {
          parsedNat = freeTextTokens[0];
        }
      }
      if (!feePart) feePart = "€1.0M";
      const parsedBatchFee = __srvCtx.sanitizeFeePair(feePart, "€1.0M");
      itemsToProcess.push({
        name,
        pos: parsedPos,
        age: parsedAge,
        nationality: parsedNat,
        fromClub: parsedClub,
        fee: parsedBatchFee.feeStr,
        type: isMand ? "loan_mandatory_rpl" : isLoan ? "loan" : "transfer",
        loanUntil: parsedLoanUntil,
        mandatoryBuyout: isMand,
        buyoutFee: isMand ? parsedBatchFee.feeStr : void 0,
        loanCondition: cond,
        sellOnPercent: sellOnPct
      });
    }
  } else if (playerName) {
    const isMand = String(transferType || "").includes("mandatory") || !!req.body.mandatoryBuyout;
    const isLn = isMand || String(transferType || "").includes("loan");
    const parsedSingleFee = __srvCtx.sanitizeFeePair(fee, isLn ? "€0" : "€1.0M");
    const singleType = isMand ? "loan_mandatory_rpl" : String(transferType || "").includes("loan") ? "loan" : "transfer";
    itemsToProcess.push({
      name: String(playerName).trim(),
      pos: __srvCtx.normalizeEuroPos(pos),
      age: __srvCtx.parseEuroAge(age),
      nationality: String(nationality || nation || country || fromCountry || "").trim(),
      fromClub: String(fromClub || club || europeanClub || "").trim(),
      fee: parsedSingleFee.feeStr,
      type: singleType,
      loanUntil: isLn ? computeLoanUntil({ transferType: singleType, loanUntil: req.body.loanUntil, baseDate: __srvCtx.getCurrentGameDate() }) : null,
      mandatoryBuyout: isMand,
      buyoutFee: isMand ? __srvCtx.sanitizeFeePair(req.body.buyoutFee, parsedSingleFee.feeAmount > 0 ? parsedSingleFee.feeStr : "€1.0M").feeStr : void 0,
      loanCondition: isMand ? String(req.body.loanCondition || req.body.buyoutCondition || "Сохранение прописки в РПЛ").trim() : void 0,
      sellOnPercent: Math.min(90, Math.max(0, Number(req.body.sellOnPercent) || 0))
    });
  }
  if (!itemsToProcess.length) {
    return __srvCtx.fail(res, "Укажите ФИО игрока, позицию, возраст, страну, клуб и цену (или введите список игроков)");
  }
  if (req.me?.role !== "admin") {
    for (const item of itemsToProcess) {
      const defFee = item.type === "loan" ? "€0" : "€1.0M";
      const parsedCheck = __srvCtx.sanitizeFeePair(item.fee, defFee);
      const eurAmt = Math.round((Number(parsedCheck.feeAmount || 0)) * 1e6);
      const lim = checkBankSpendingLimit(__srvCtx.db, targetClubId, "transfers", eurAmt);
      if (!lim.ok) return __srvCtx.fail(res, (lim as { ok: false; error: string }).error);
    }
  }
  const trActor = __srvCtx.resolveActor(req);
  const isMgramTr = __srvCtx.isVerifiedMgramProof(req.body?.adProof, "transfer_request", trActor.actorKey, req.me?.role);
  const vAd = __srvCtx.verifyAndConsumeAdProof(req.body?.adProof, "transfer_request", trActor.actorKey, false, req.me?.role);
  if (!vAd.ok) return __srvCtx.fail(res, vAd.error);
  const createdRequests = [];
  const gameNowEuro = __srvCtx.getCurrentGameDate();
  for (const item of itemsToProcess) {
    const enriched = await __srvCtx.enrichEuropeanPlayer(item.name, item.fee, item.type, {
      pos: item.pos,
      age: item.age,
      nationality: item.nationality,
      fromClub: item.fromClub
    });
    if (!enriched.pos || !enriched.nationality || !enriched.fromClub) {
      if (!__srvCtx.hasLLM()) {
        return __srvCtx.fail(res, `ИИ сейчас недоступен и не смог автоматически определить данные игрока «${item.name}» — укажите позицию, страну и текущий клуб вручную.`, 503);
      }
      return __srvCtx.fail(res, `Не удалось автоматически определить все данные игрока «${item.name}» — укажите позицию, страну и текущий клуб вручную.`, 400);
    }
    const finalFee = __srvCtx.sanitizeFeePair(item.fee, enriched.marketValue || "€1.0M");
    const reqObj = {
      id: "trq_" + __srvCtx.uid(),
      clubId: targetClubId,
      clubName: buyerTeam.name,
      clubLogo: __srvCtx.teamLogo(targetClubId),
      playerName: item.name,
      pos: enriched.pos,
      age: enriched.age || 25,
      nationality: enriched.nationality,
      fromClub: enriched.fromClub,
      marketValue: enriched.marketValue,
      style: enriched.style,
      fee: finalFee.feeStr,
      feeAmount: finalFee.feeAmount,
      transferType: item.type,
      loanUntil: item.loanUntil || null,
      mandatoryBuyoutOnRplRetention: !!item.mandatoryBuyout,
      mandatoryBuyout: !!item.mandatoryBuyout,
      buyoutFee: item.buyoutFee || null,
      loanCondition: item.loanCondition || (item.mandatoryBuyout ? "Сохранение прописки в РПЛ" : null),
      sellOnPercent: Number(item.sellOnPercent) || 0,
      status: "pending",
      aiVerdict: null,
      gameDate: gameNowEuro,
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    createdRequests.push(reqObj);
  }
  for (const reqObj of createdRequests) {
    __srvCtx.db.transferRequests.unshift(reqObj);
  }
  if (!isMgramTr && !__srvCtx.getTransferCooldownSummary(__srvCtx.db, trActor.actorKey).cooldownRemainingMs) {
    __srvCtx.recordTransferAdCooldown(__srvCtx.db, trActor.actorKey);
  }
  __srvCtx.save("transferRequests");
  for (const reqItem of createdRequests) {
    __srvCtx.tgNotifyTransferOffer(reqItem);
  }
  res.json({
    ok: 1,
    count: createdRequests.length,
    requests: createdRequests,
    transferCooldown: __srvCtx.getTransferCooldownSummary(__srvCtx.db, trActor.actorKey),
    message: createdRequests.length === 1 ? `Заявка по игроку ${createdRequests[0].playerName} из Европы отправлена на рассмотрение администратору.` : `Отправлено ${createdRequests.length} заявок на трансферы из Европы администратору.`
  });
});
__srvCtx.app.get("/api/club/transfer-requests", __srvCtx.needClub, (req, res) => {
  const targetClubId = req.tid || req.me?.teamId;
  const list = (__srvCtx.db.transferRequests || []).filter((r) => r.clubId === targetClubId);
  res.json({ requests: list });
});
__srvCtx.app.post("/api/club/transfer-request/cancel", __srvCtx.needClub, (req, res) => {
  const requestId = String(req.body?.requestId || "").trim();
  if (!requestId) return __srvCtx.fail(res, "Укажите заявку для отмены");
  const targetClubId = req.tid || req.me?.teamId;
  const list = __srvCtx.db.transferRequests || [];
  const idx = list.findIndex((r) => r.id === requestId && r.clubId === targetClubId);
  if (idx === -1) return __srvCtx.fail(res, "Заявка на трансфер из Европы не найдена", 404);
  const reqObj = list[idx];
  if (reqObj.status !== "pending") {
    return __srvCtx.fail(res, "Нельзя отменить заявку: администратор уже принял по ней решение");
  }
  list.splice(idx, 1);
  __srvCtx.save("transferRequests");
  return res.json({
    ok: 1,
    cancelled: true,
    requestId,
    message: `Заявка на трансфер ${reqObj.playerName} из Европы отменена.`
  });
});
__srvCtx.app.get("/api/admin/transfer-requests", __srvCtx.admin, (req, res) => {
  const byClub = {};
  for (const r of __srvCtx.db.transferRequests || []) {
    if (!byClub[r.clubId]) {
      const t = __srvCtx.team(r.clubId);
      byClub[r.clubId] = {
        clubId: r.clubId,
        clubName: t?.name || r.clubName || r.clubId,
        clubLogo: __srvCtx.teamLogo(r.clubId),
        comp: t?.comp || "rpl",
        requests: []
      };
    }
    byClub[r.clubId].requests.push(r);
  }
  res.json({ groups: Object.values(byClub) });
});
__srvCtx.app.post("/api/admin/transfer-requests/check-ai", __srvCtx.admin, async (req, res) => {
  const { clubId: clubId2, requestId, requestIds } = req.body;
  let targetRequests = [];
  if (requestId) {
    const r = (__srvCtx.db.transferRequests || []).find((x) => x.id === requestId);
    if (r) targetRequests.push(r);
  } else if (Array.isArray(requestIds)) {
    targetRequests = (__srvCtx.db.transferRequests || []).filter((x) => requestIds.includes(x.id));
  } else if (clubId2) {
    targetRequests = (__srvCtx.db.transferRequests || []).filter((r) => r.clubId === clubId2 && r.status === "pending");
  }
  if (!targetRequests.length) return __srvCtx.fail(res, "\u041D\u0435\u0442 \u0430\u043A\u0442\u0438\u0432\u043D\u044B\u0445 \u0437\u0430\u044F\u0432\u043E\u043A \u0434\u043B\u044F \u043F\u0440\u043E\u0432\u0435\u0440\u043A\u0438");
  if (!__srvCtx.hasLLM()) {
    return __srvCtx.fail(res, "ИИ сейчас недоступен: не настроены ключи нейросети, проверка заявок невозможна.", 503);
  }
  for (const r of targetRequests) {
    const t = __srvCtx.team(r.clubId);
    const clubName = t?.name || r.clubName || "\u041A\u043B\u0443\u0431";
    const clubBudget = t?.budget || 0;
    const competing = (__srvCtx.db.transferRequests || []).filter(
      (x) => x.id !== r.id && x.status === "pending" && (x.playerName || "").trim().toLowerCase() === (r.playerName || "").trim().toLowerCase()
    );
    const competingNote = competing.length ? `\u041D\u0430 \u044D\u0442\u043E\u0433\u043E \u0436\u0435 \u0438\u0433\u0440\u043E\u043A\u0430 \u0442\u0430\u043A\u0436\u0435 \u043F\u0440\u0435\u0442\u0435\u043D\u0434\u0443\u044E\u0442:
` + competing.map((c) => `  - \u041A\u043B\u0443\u0431 \xAB${c.clubName || __srvCtx.team(c.clubId)?.name}\xBB: ${c.fee} (${c.transferType === "loan" ? "\u0430\u0440\u0435\u043D\u0434\u0430" : "\u0432\u044B\u043A\u0443\u043F"})`).join("\n") : "\u0414\u0440\u0443\u0433\u0438\u0445 \u043F\u0440\u0435\u0442\u0435\u043D\u0434\u0435\u043D\u0442\u043E\u0432 \u043D\u0430 \u0438\u0433\u0440\u043E\u043A\u0430 \u043D\u0435\u0442.";
    const sys = "\u0422\u044B \u2014 \u0432\u0435\u0434\u0443\u0449\u0438\u0439 \u043C\u0435\u0436\u0434\u0443\u043D\u0430\u0440\u043E\u0434\u043D\u044B\u0439 \u0444\u0443\u0442\u0431\u043E\u043B\u044C\u043D\u044B\u0439 \u0441\u043A\u0430\u0443\u0442 \u0438 \u0444\u0438\u043D\u0430\u043D\u0441\u043E\u0432\u044B\u0439 \u0441\u043E\u0432\u0435\u0442\u043D\u0438\u043A \u043B\u0438\u0433\u0438 \u0412\u0438\u0440\u0442 \u0420\u041F\u041B. \u041E\u0446\u0435\u043D\u0438 \u0440\u0435\u0430\u043B\u0438\u0441\u0442\u0438\u0447\u043D\u043E\u0441\u0442\u044C \u0442\u0440\u0430\u043D\u0441\u0444\u0435\u0440\u0430 \u0444\u0443\u0442\u0431\u043E\u043B\u0438\u0441\u0442\u0430 \u0438\u0437 \u0415\u0432\u0440\u043E\u043F\u044B \u0432 \u0440\u043E\u0441\u0441\u0438\u0439\u0441\u043A\u0438\u0439 \u043A\u043B\u0443\u0431 \u0432 \u0440\u0435\u0430\u043B\u044C\u043D\u044B\u0445 \u0443\u0441\u043B\u043E\u0432\u0438\u044F\u0445 2026/2027 \u0433\u043E\u0434\u0430. \u041E\u0442\u0432\u0435\u0442\u044C \u0441\u0442\u0440\u043E\u0433\u043E \u0432 JSON.";
    const prompt = `\u0417\u0430\u044F\u0432\u043A\u0430 \u043D\u0430 \u0442\u0440\u0430\u043D\u0441\u0444\u0435\u0440 \u0438\u0437 \u0415\u0432\u0440\u043E\u043F\u044B:
\u0424\u0443\u0442\u0431\u043E\u043B\u0438\u0441\u0442: ${r.playerName} (${r.pos}, ${r.age} \u043B\u0435\u0442, \u0433\u0440\u0430\u0436\u0434\u0430\u043D\u0438\u043D: ${r.nationality})
\u0415\u0432\u0440\u043E\u043F\u0435\u0439\u0441\u043A\u0438\u0439 \u043A\u043B\u0443\u0431: "${r.fromClub}" (\u043E\u0440\u0438\u0435\u043D\u0442\u0438\u0440 \u0440\u044B\u043D\u043E\u0447\u043D\u043E\u0439 \u0441\u0442\u043E\u0438\u043C\u043E\u0441\u0442\u0438: ${r.marketValue || "\u043D\u0435 \u0443\u043A\u0430\u0437\u0430\u043D"})
\u041A\u043B\u0443\u0431-\u043F\u043E\u043A\u0443\u043F\u0430\u0442\u0435\u043B\u044C: "${clubName}" (\u043B\u0438\u0433\u0430: ${t?.comp.toUpperCase() || "\u0420\u041F\u041B"}, \u0431\u044E\u0434\u0436\u0435\u0442: \u20AC${clubBudget.toLocaleString("ru-RU")})
\u041F\u0440\u0435\u0434\u043B\u043E\u0436\u0435\u043D\u043D\u044B\u0435 \u0443\u0441\u043B\u043E\u0432\u0438\u044F: ${r.fee} (\u0442\u0438\u043F: ${r.transferType === "loan" ? "\u0410\u0440\u0435\u043D\u0434\u0430" : "\u041F\u043E\u043B\u043D\u043E\u0446\u0435\u043D\u043D\u044B\u0439 \u0442\u0440\u0430\u043D\u0441\u0444\u0435\u0440"})

${competingNote}

\u041E\u0446\u0435\u043D\u0438:
1. \u0417\u0430\u0445\u043E\u0447\u0435\u0442 \u043B\u0438 \u0444\u0443\u0442\u0431\u043E\u043B\u0438\u0441\u0442 \u0438\u0437 \u0435\u0432\u0440\u043E\u043F\u0435\u0439\u0441\u043A\u043E\u0433\u043E \u043A\u043B\u0443\u0431\u0430 \u043F\u0440\u0438\u0435\u0445\u0430\u0442\u044C \u0432 ${clubName} (\u0441\u043F\u043E\u0440\u0442\u0438\u0432\u043D\u0430\u044F \u043C\u043E\u0442\u0438\u0432\u0430\u0446\u0438\u044F, \u0435\u0432\u0440\u043E\u043A\u0443\u0431\u043A\u0438, \u0434\u0435\u043D\u044C\u0433\u0438, \u0432\u043E\u0437\u0440\u0430\u0441\u0442)?
2. \u0424\u0438\u043D\u0430\u043D\u0441\u043E\u0432\u0430\u044F \u0430\u0434\u0435\u043A\u0432\u0430\u0442\u043D\u043E\u0441\u0442\u044C: \u043F\u043E\u0442\u044F\u043D\u0435\u0442 \u043B\u0438 \u043A\u043B\u0443\u0431 \u0442\u0440\u0430\u043D\u0441\u0444\u0435\u0440 \u043F\u0440\u0438 \u0431\u044E\u0434\u0436\u0435\u0442\u0435 \u20AC${clubBudget.toLocaleString("ru-RU")}, \u0441\u043E\u043E\u0442\u0432\u0435\u0442\u0441\u0442\u0432\u0443\u0435\u0442 \u043B\u0438 \u0441\u0443\u043C\u043C\u0430 \u0440\u044B\u043D\u043A\u0443?
3. \u0421\u043F\u043E\u0440\u0442\u0438\u0432\u043D\u0430\u044F \u043F\u043E\u043B\u044C\u0437\u0430 \u0438 \u0442\u0430\u043A\u0442\u0438\u0447\u0435\u0441\u043A\u0430\u044F \u0440\u043E\u043B\u044C \u0432 \u0441\u043E\u0441\u0442\u0430\u0432\u0435.
4. \u0420\u0438\u0441\u043A\u0438 (\u043B\u0438\u043C\u0438\u0442 \u043B\u0435\u0433\u0438\u043E\u043D\u0435\u0440\u043E\u0432, \u0430\u0434\u0430\u043F\u0442\u0430\u0446\u0438\u044F, \u043C\u043E\u0442\u0438\u0432\u0430\u0446\u0438\u044F).

\u041E\u0442\u0432\u0435\u0442\u044C \u0421\u0422\u0420\u041E\u0413\u041E \u0432 JSON:
{
  "realistic": true,
  "verdict": "\u0420\u0435\u0430\u043B\u0438\u0441\u0442\u0438\u0447\u043D\u043E" | "\u0421\u043F\u043E\u0440\u043D\u044B\u0439 \u0442\u0440\u0430\u043D\u0441\u0444\u0435\u0440 (\u0442\u0440\u0435\u0431\u0443\u0435\u0442 \u0432\u043D\u0438\u043C\u0430\u043D\u0438\u044F)" | "\u041D\u0435\u0440\u0435\u0430\u043B\u0438\u0441\u0442\u0438\u0447\u043D\u043E",
  "realismScore": 85,
  "fairPrice": "\u043D\u0430\u043F\u0440\u0438\u043C\u0435\u0440, \u20AC12M \u2013 \u20AC16M",
  "playerDesire": "\u043A\u0440\u0430\u0442\u043A\u043E: \u0445\u043E\u0447\u0435\u0442 \u043B\u0438 \u0438\u0433\u0440\u043E\u043A \u043F\u0435\u0440\u0435\u0439\u0442\u0438 \u0438 \u043D\u0430 \u043A\u0430\u043A\u0438\u0445 \u0443\u0441\u043B\u043E\u0432\u0438\u044F\u0445",
  "financialAnalysis": "\u043E\u0446\u0435\u043D\u043A\u0430 \u043F\u0440\u0435\u0434\u043B\u043E\u0436\u0435\u043D\u043D\u043E\u0439 \u0441\u0443\u043C\u043C\u044B \u043A \u0440\u044B\u043D\u043E\u0447\u043D\u043E\u0439 \u0441\u0442\u043E\u0438\u043C\u043E\u0441\u0442\u0438 \u0438 \u043D\u0430\u0433\u0440\u0443\u0437\u043A\u0430 \u043D\u0430 \u0431\u044E\u0434\u0436\u0435\u0442",
  "sportAnalysis": "\u043A\u0430\u043A \u0438\u0433\u0440\u043E\u043A \u0443\u0441\u0438\u043B\u0438\u0442 \u043A\u043E\u043C\u0430\u043D\u0434\u0443",
  "risks": "\u043E\u0441\u043D\u043E\u0432\u043D\u044B\u0435 \u0440\u0438\u0441\u043A\u0438",
  "recommendation": "\u0447\u0451\u0442\u043A\u0430\u044F \u0440\u0435\u043A\u043E\u043C\u0435\u043D\u0434\u0430\u0446\u0438\u044F \u0430\u0434\u043C\u0438\u043D\u0438\u0441\u0442\u0440\u0430\u0442\u043E\u0440\u0443: \u043E\u0434\u043E\u0431\u0440\u044F\u0442\u044C, \u043E\u0442\u043A\u043B\u043E\u043D\u044F\u0442\u044C \u0438\u043B\u0438 \u043F\u0435\u0440\u0435\u0441\u043C\u0430\u0442\u0440\u0438\u0432\u0430\u0442\u044C \u0446\u0435\u043D\u0443"
}`;
    let parsed: any = null;
    try {
      parsed = await __srvCtx.llmJSON(sys, prompt, { task: "foreign-check-ai", temp: 0.3, max: 1500 });
    } catch (e: any) {
      return __srvCtx.fail(res, `ИИ не смог проверить заявку: ${e?.message || "ошибка нейросети"}`, Number(e?.status) || 503);
    }
    if (!parsed?.verdict) {
      return __srvCtx.fail(res, "ИИ вернул неполный вердикт по заявке — повторите попытку.", 503);
    }
    r.aiVerdict = parsed;
  }
  __srvCtx.save("transferRequests");
  res.json({
    ok: 1,
    checkedCount: targetRequests.length,
    requests: targetRequests,
    results: targetRequests
  });
});
__srvCtx.app.post("/api/admin/transfer-requests/resolve", __srvCtx.admin, (req, res) => {
  const { requestId, action } = req.body;
  const r = (__srvCtx.db.transferRequests || []).find((x) => x.id === requestId);
  const allowRejectScheduled = action !== "approve" && r?.status === "scheduled";
  if (!r || (r.status !== "pending" && !allowRejectScheduled)) {
    return __srvCtx.fail(res, "\u0417\u0430\u044F\u0432\u043A\u0430 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u0430 \u0438\u043B\u0438 \u0443\u0436\u0435 \u043E\u0431\u0440\u0430\u0431\u043E\u0442\u0430\u043D\u0430");
  }
  const buyer = __srvCtx.team(r.clubId);
  if (action === "approve") {
    const out = finalizeApprovedTransferRequest(r);
    __srvCtx.save("transferRequests");
    return res.json({
      ok: 1,
      status: r.status,
      scheduled: !!out?.scheduled,
      executed: !!out?.executed,
      budget: buyer?.budget,
      message: out?.scheduled
        ? `Сделка по игроку ${r.playerName} одобрена! Так как ТО закрыто, игрок перейдёт в «${buyer?.name || r.clubName}» при открытии следующего трансферного окна.`
        : `Трансфер ${r.playerName} из Европы в «${buyer?.name || r.clubName}» завершён!`
    });
  } else {
    r.status = "rejected";
    delete r.scheduledForNextWindow;
    r.rejectReason = req.body.reason || "\u041E\u0442\u043A\u043B\u043E\u043D\u0435\u043D\u043E \u0430\u0434\u043C\u0438\u043D\u0438\u0441\u0442\u0440\u0430\u0442\u043E\u0440\u043E\u043C";
    const linkedTr = (__srvCtx.db.transfers || []).find((x: any) => x.id === "tr_" + r.id || x.transferRequestId === r.id);
    if (linkedTr && linkedTr.status === "scheduled") {
      linkedTr.status = "rejected";
      delete linkedTr.scheduledForNextWindow;
      linkedTr.rejectReason = r.rejectReason;
    }
    __srvCtx.save(["transferRequests", "transfers"]);
    return res.json({ ok: 1, status: r.status, budget: buyer?.budget, message: "Заявка отклонена" });
  }
});
__srvCtx.app.get("/api/admin/transfers/competitions", __srvCtx.admin, (req, res) => {
  const result = [];
  const byPid = {};
  for (const t of __srvCtx.db.transfers || []) {
    if (t.status === "pending" && t.pid) {
      if (!byPid[t.pid]) byPid[t.pid] = [];
      byPid[t.pid].push(t);
    }
  }
  for (const [pid, list] of Object.entries(byPid)) {
    const distinctBuyers = new Set(list.map((x) => x.to));
    if (distinctBuyers.size > 1) {
      const p = __srvCtx.player(pid);
      const sortedOffers = [...list].sort((a, b) => {
        const fa = a.feeAmount !== void 0 ? a.feeAmount : parseFeeAmount(a.fee);
        const fb = b.feeAmount !== void 0 ? b.feeAmount : parseFeeAmount(b.fee);
        return fb - fa;
      });
      const leader = sortedOffers[0];
      result.push({
        id: "comp_p_" + pid,
        type: "league",
        pid,
        playerName: p?.name || leader.playerName,
        pos: p?.pos || leader.pos,
        age: (p ? __srvCtx.ageOfPlayer(p) : null) ?? 25,
        currentClub: __srvCtx.tn(p?.teamId) || leader.fromName,
        currentClubId: p?.teamId || leader.from,
        financialLeaderId: leader.to,
        financialLeaderName: leader.toName || __srvCtx.tn(leader.to),
        financialLeaderFee: leader.fee,
        offers: sortedOffers.map((o) => ({
          transferId: o.id,
          clubId: o.to,
          clubName: o.toName || __srvCtx.tn(o.to),
          clubLogo: __srvCtx.teamLogo(o.to),
          clubBudget: __srvCtx.team(o.to)?.budget || 0,
          fee: o.fee,
          feeAmount: o.feeAmount !== void 0 ? o.feeAmount : parseFeeAmount(o.fee),
          type: o.type,
          exchangePid: o.exchangePid,
          exchangePlayerName: o.exchangePlayerName,
          clubApproval: o.clubApproval,
          adminApproval: o.adminApproval,
          isLeader: o.id === leader.id
        })),
        aiVerdict: leader.competitionAiVerdict || null
      });
    }
  }
  const byForeignName = {};
  for (const r of __srvCtx.db.transferRequests || []) {
    if (r.status === "pending" && r.playerName) {
      const key = (r.playerName || "").trim().toLowerCase();
      if (!byForeignName[key]) byForeignName[key] = [];
      byForeignName[key].push(r);
    }
  }
  for (const [nameKey, list] of Object.entries(byForeignName)) {
    const distinctBuyers = new Set(list.map((x) => x.clubId));
    if (distinctBuyers.size > 1) {
      const sortedOffers = [...list].sort((a, b) => {
        const fa = a.feeAmount !== void 0 ? a.feeAmount : parseFeeAmount(a.fee);
        const fb = b.feeAmount !== void 0 ? b.feeAmount : parseFeeAmount(b.fee);
        return fb - fa;
      });
      const leader = sortedOffers[0];
      result.push({
        id: "comp_f_" + leader.id,
        type: "foreign",
        nameKey,
        playerName: leader.playerName,
        pos: leader.pos,
        age: leader.age,
        currentClub: leader.fromClub,
        financialLeaderId: leader.clubId,
        financialLeaderName: leader.clubName || __srvCtx.team(leader.clubId)?.name,
        financialLeaderFee: leader.fee,
        offers: sortedOffers.map((o) => ({
          requestId: o.id,
          clubId: o.clubId,
          clubName: o.clubName || __srvCtx.team(o.clubId)?.name,
          clubLogo: __srvCtx.teamLogo(o.clubId),
          clubBudget: __srvCtx.team(o.clubId)?.budget || 0,
          fee: o.fee,
          feeAmount: o.feeAmount !== void 0 ? o.feeAmount : parseFeeAmount(o.fee),
          type: o.transferType,
          isLeader: o.id === leader.id
        })),
        aiVerdict: leader.competitionAiVerdict || null
      });
    }
  }
  res.json({ competitions: result });
});
__srvCtx.app.post("/api/admin/transfers/competition-ai", __srvCtx.admin, async (req, res) => {
  const { competitionId, type, pid, nameKey } = req.body;
  let offersList = [];
  let pName = "", pos = "", age2 = 25, currentClub = "";
  if (type === "league") {
    const p = __srvCtx.player(pid);
    pName = p?.name || "\u0418\u0433\u0440\u043E\u043A";
    pos = p?.pos || "\u0426\u041F";
    age2 = p?.age || 25;
    currentClub = __srvCtx.tn(p?.teamId) || "\u041A\u043B\u0443\u0431 \u0420\u041F\u041B";
    offersList = (__srvCtx.db.transfers || []).filter((t) => t.pid === pid && t.status === "pending");
  } else {
    offersList = (__srvCtx.db.transferRequests || []).filter(
      (r) => r.status === "pending" && (r.playerName || "").trim().toLowerCase() === String(nameKey || "").trim().toLowerCase()
    );
    if (offersList.length) {
      pName = offersList[0].playerName;
      pos = offersList[0].pos;
      age2 = offersList[0].age || 25;
      currentClub = offersList[0].fromClub || "\u0415\u0432\u0440\u043E\u043F\u0435\u0439\u0441\u043A\u0438\u0439 \u043A\u043B\u0443\u0431";
    }
  }
  if (offersList.length < 2) return __srvCtx.fail(res, "\u041D\u0435\u0434\u043E\u0441\u0442\u0430\u0442\u043E\u0447\u043D\u043E \u043A\u043E\u043D\u043A\u0443\u0440\u0438\u0440\u0443\u044E\u0449\u0438\u0445 \u043F\u0440\u0435\u0434\u043B\u043E\u0436\u0435\u043D\u0438\u0439 \u0434\u043B\u044F \u0430\u043D\u0430\u043B\u0438\u0437\u0430");
  offersList.sort((a, b) => {
    const fa = a.feeAmount !== void 0 ? a.feeAmount : parseFeeAmount(a.fee);
    const fb = b.feeAmount !== void 0 ? b.feeAmount : parseFeeAmount(b.fee);
    return fb - fa;
  });
  const leaderOffer = offersList[0];
  const leaderClub = type === "league" ? leaderOffer.toName || __srvCtx.tn(leaderOffer.to) : leaderOffer.clubName || __srvCtx.team(leaderOffer.clubId)?.name;
  const offersSummary = offersList.map((o, i) => {
    const cName = type === "league" ? o.toName || __srvCtx.tn(o.to) : o.clubName || __srvCtx.team(o.clubId)?.name;
    const cBudget = type === "league" ? __srvCtx.team(o.to)?.budget || 0 : __srvCtx.team(o.clubId)?.budget || 0;
    const swapInfo = o.exchangePlayerName ? ` (\u043E\u0431\u043C\u0435\u043D \u043D\u0430 ${o.exchangePlayerName})` : "";
    return `${i + 1}. \u041A\u043B\u0443\u0431 \xAB${cName}\xBB (\u0431\u044E\u0434\u0436\u0435\u0442: \u20AC${cBudget.toLocaleString("ru-RU")}): \u043F\u0440\u0435\u0434\u043B\u043E\u0436\u0438\u043B ${o.fee}${swapInfo}, \u0442\u0438\u043F: ${o.type || o.transferType}`;
  }).join("\n");
  if (!__srvCtx.hasLLM()) {
    return __srvCtx.fail(res, "ИИ сейчас недоступен: не настроены ключи нейросети, оценка конкуренции невозможна.", 503);
  }
  let aiVerdict: any = null;
  const sys = "\u0422\u044B \u2014 \u0433\u043B\u0430\u0432\u043D\u044B\u0439 \u0441\u043F\u043E\u0440\u0442\u0438\u0432\u043D\u044B\u0439 \u0434\u0438\u0440\u0435\u043A\u0442\u043E\u0440 \u0438 \u044D\u043A\u0441\u043F\u0435\u0440\u0442 \u043F\u043E \u0442\u0440\u0430\u043D\u0441\u0444\u0435\u0440\u043D\u044B\u043C \u043F\u0435\u0440\u0435\u0433\u043E\u0432\u043E\u0440\u0430\u043C \u043B\u0438\u0433\u0438 \u0412\u0438\u0440\u0442 \u0420\u041F\u041B. \u041F\u0440\u043E\u0430\u043D\u0430\u043B\u0438\u0437\u0438\u0440\u0443\u0439 \u043A\u043E\u043D\u043A\u0443\u0440\u0435\u043D\u0446\u0438\u044E \u043D\u0435\u0441\u043A\u043E\u043B\u044C\u043A\u0438\u0445 \u043A\u043B\u0443\u0431\u043E\u0432 \u0437\u0430 \u043E\u0434\u043D\u043E\u0433\u043E \u0444\u0443\u0442\u0431\u043E\u043B\u0438\u0441\u0442\u0430 \u0438 \u043E\u043F\u0440\u0435\u0434\u0435\u043B\u0438 \u0432\u044B\u0431\u043E\u0440 \u0438\u0433\u0440\u043E\u043A\u0430 \u0438 \u0444\u0438\u043D\u0430\u043D\u0441\u043E\u0432\u043E\u0433\u043E \u0444\u0430\u0432\u043E\u0440\u0438\u0442\u0430. \u041E\u0442\u0432\u0435\u0442\u044C \u0441\u0442\u0440\u043E\u0433\u043E \u0432 JSON.";
  const prompt = `\u0424\u0443\u0442\u0431\u043E\u043B\u0438\u0441\u0442: ${pName} (${pos}, \u0432\u043E\u0437\u0440\u0430\u0441\u0442: ${age2} \u043B\u0435\u0442, \u043A\u043B\u0443\u0431: "${currentClub}").
\u0417\u0430 \u0438\u0433\u0440\u043E\u043A\u0430 \u0431\u043E\u0440\u044E\u0442\u0441\u044F \u043D\u0435\u0441\u043A\u043E\u043B\u044C\u043A\u043E \u043A\u043B\u0443\u0431\u043E\u0432:
${offersSummary}

\u041F\u0440\u043E\u0430\u043D\u0430\u043B\u0438\u0437\u0438\u0440\u0443\u0439 \u0441\u0438\u0442\u0443\u0430\u0446\u0438\u044E:
1. \u041A\u0442\u043E \u043B\u0438\u0434\u0435\u0440 \u043F\u043E \u0441\u0443\u043C\u043C\u0435 \u043F\u0440\u0435\u0434\u043B\u043E\u0436\u0435\u043D\u0438\u044F (\u043D\u0430\u0438\u0431\u043E\u043B\u0435\u0435 \u0432\u044B\u0433\u043E\u0434\u043D\u0430\u044F \u0441\u0434\u0435\u043B\u043A\u0430 \u0434\u043B\u044F \u043F\u0440\u043E\u0434\u0430\u0432\u0446\u0430)?
2. \u0412 \u043A\u0430\u043A\u043E\u0439 \u043A\u043B\u0443\u0431 \u0411\u041E\u041B\u042C\u0428\u0415 \u0425\u041E\u0427\u0415\u0422 \u043F\u0435\u0440\u0435\u0439\u0442\u0438 \u0441\u0430\u043C \u0444\u0443\u0442\u0431\u043E\u043B\u0438\u0441\u0442 (\u0443\u0447\u0438\u0442\u044B\u0432\u0430\u044F \u0441\u043F\u043E\u0440\u0442\u0438\u0432\u043D\u044B\u0435 \u043F\u0435\u0440\u0441\u043F\u0435\u043A\u0442\u0438\u0432\u044B, \u0441\u0442\u0430\u0442\u0443\u0441 \u043A\u043B\u0443\u0431\u043E\u0432, \u0438\u0433\u0440\u043E\u0432\u043E\u0435 \u0432\u0440\u0435\u043C\u044F, \u0437\u0430\u0440\u043F\u043B\u0430\u0442\u0443)?
3. \u0418\u043B\u0438 \u0444\u0443\u0442\u0431\u043E\u043B\u0438\u0441\u0442 \u043E\u0442\u043A\u0430\u0437\u044B\u0432\u0430\u0435\u0442\u0441\u044F \u043E\u0442 \u0432\u0441\u0435\u0445 \u043F\u0440\u0435\u0434\u043B\u043E\u0436\u0435\u043D\u0438\u0439 (\u0435\u0441\u043B\u0438 \u0441\u0447\u0438\u0442\u0430\u0435\u0442 \u0443\u0440\u043E\u0432\u0435\u043D\u044C \u043A\u043B\u0443\u0431\u043E\u0432 \u0438\u043B\u0438 \u043F\u0440\u0435\u0434\u043B\u043E\u0436\u0435\u043D\u0438\u0439 \u043D\u0435\u043F\u0440\u0438\u0435\u043C\u043B\u0435\u043C\u044B\u043C\u0438)?
4. \u0414\u0430\u0439 \u0432\u0435\u0440\u0434\u0438\u043A\u0442 \u0438 \u0440\u0435\u043A\u043E\u043C\u0435\u043D\u0434\u0430\u0446\u0438\u044E \u0430\u0434\u043C\u0438\u043D\u0438\u0441\u0442\u0440\u0430\u0442\u043E\u0440\u0443 \u043B\u0438\u0433\u0438.

\u041E\u0442\u0432\u0435\u0442\u044C \u0441\u0442\u0440\u043E\u0433\u043E \u0432 JSON:
{
  "financialLeader": "${leaderClub}",
  "playerChoiceClubName": "\u041D\u0430\u0437\u0432\u0430\u043D\u0438\u0435 \u043A\u043B\u0443\u0431\u0430" | "\u041E\u0442\u043A\u0430\u0437 \u043E\u0442 \u0432\u0441\u0435\u0445 \u043F\u0440\u0435\u0434\u043B\u043E\u0436\u0435\u043D\u0438\u0439",
  "decision": "accept_one" | "reject_all",
  "playerChoiceReason": "\u041F\u043E\u0434\u0440\u043E\u0431\u043D\u043E\u0435 \u043E\u0431\u044A\u044F\u0441\u043D\u0435\u043D\u0438\u0435: \u043F\u043E\u0447\u0435\u043C\u0443 \u0438\u0433\u0440\u043E\u043A \u0432\u044B\u0431\u0438\u0440\u0430\u0435\u0442 \u0438\u043C\u0435\u043D\u043D\u043E \u044D\u0442\u043E\u0442 \u043A\u043B\u0443\u0431 (\u0438\u043B\u0438 \u043F\u043E\u0447\u0435\u043C\u0443 \u043E\u0442\u043A\u0430\u0437\u044B\u0432\u0430\u0435\u0442\u0441\u044F)",
  "offersEvaluation": [
    {
      "clubName": "\u041D\u0430\u0437\u0432\u0430\u043D\u0438\u0435 \u043A\u043B\u0443\u0431\u0430",
      "score": 88,
      "pros": "\u043F\u043B\u044E\u0441\u044B \u043F\u0435\u0440\u0435\u0445\u043E\u0434\u0430 \u0441\u044E\u0434\u0430",
      "cons": "\u043C\u0438\u043D\u0443\u0441\u044B \u043F\u0435\u0440\u0435\u0445\u043E\u0434\u0430 \u0441\u044E\u0434\u0430"
    }
  ],
  "recommendation": "\u0418\u0442\u043E\u0433\u043E\u0432\u044B\u0439 \u0441\u043E\u0432\u0435\u0442 \u0430\u0434\u043C\u0438\u043D\u0438\u0441\u0442\u0440\u0430\u0442\u043E\u0440\u0443, \u043A\u0430\u043A\u043E\u0435 \u0440\u0435\u0448\u0435\u043D\u0438\u0435 \u0443\u0442\u0432\u0435\u0440\u0434\u0438\u0442\u044C"
}`;
  try {
    const parsed = await __srvCtx.llmJSON(sys, prompt, { task: "competition-ai", temp: 0.3, max: 2e3 });
    if (parsed?.playerChoiceClubName) aiVerdict = parsed;
  } catch (e: any) {
    return __srvCtx.fail(res, `ИИ не смог оценить конкуренцию предложений: ${e?.message || "ошибка нейросети"}`, Number(e?.status) || 503);
  }
  if (!aiVerdict) {
    return __srvCtx.fail(res, "ИИ вернул неполный вердикт по конкуренции предложений — повторите попытку.", 503);
  }
  for (const o of offersList) {
    o.competitionAiVerdict = aiVerdict;
  }
  __srvCtx.save("foreignOffers");
  res.json({
    ok: 1,
    aiVerdict,
    financialLeader: leaderClub,
    offersCount: offersList.length
  });
});
}
