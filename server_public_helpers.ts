// @ts-nocheck
// Public serializers, match-of-tour, H2H, team stats, staff slots & national/European player stats helpers
// Extracted from server.ts (74 top-level statements).

import { getNationalProposals } from "./server_ads_predictions.ts";
import { computeGoalkeeperCompMetrics } from "./server_advanced_stats.ts";
import { getAwayLogisticsLockInfo, isAwayOrTravelFixture } from "./server_away_logistics.ts";
import { pubCommentatorBooth, resolveMatchCommentatorBooth } from "./src/broadcast_engine.ts";
import { isManagedBundledLogo } from "./src/logos.ts";
import { normalizeCoachReputation } from "./scripts/cleanup_staff_officials_core.mjs";

export function registerPublicHelpersModule(__srvCtx: any) {
  Object.defineProperties(__srvCtx, {
    DRAW_STUDIO_SPEAKERS: { enumerable: true, configurable: true, get: () => DRAW_STUDIO_SPEAKERS },
    EURO_COUNTRY_RE: { enumerable: true, configurable: true, get: () => EURO_COUNTRY_RE },
    INTERNAL_GROUPS: { enumerable: true, configurable: true, get: () => INTERNAL_GROUPS },
    MAX_CUSTOM_ROLES: { enumerable: true, configurable: true, get: () => MAX_CUSTOM_ROLES },
    NATIONAL_POS_ORDER: { enumerable: true, configurable: true, get: () => NATIONAL_POS_ORDER },
    NATIONAL_QUOTA_POSES: { enumerable: true, configurable: true, get: () => NATIONAL_QUOTA_POSES },
    STAFF_SYS: { enumerable: true, configurable: true, get: () => STAFF_SYS },
    _commStandingsMemo: { enumerable: true, configurable: true, get: () => _commStandingsMemo, set: (v: any) => { _commStandingsMemo = v; } },
    _derbyIdxLen: { enumerable: true, configurable: true, get: () => _derbyIdxLen, set: (v: any) => { _derbyIdxLen = v; } },
    _derbyIdxMap: { enumerable: true, configurable: true, get: () => _derbyIdxMap },
    _derbyIdxRef: { enumerable: true, configurable: true, get: () => _derbyIdxRef, set: (v: any) => { _derbyIdxRef = v; } },
    activeClientsMap: { enumerable: true, configurable: true, get: () => activeClientsMap },
    cleanStr: { enumerable: true, configurable: true, get: () => cleanStr },
    cleanTxt: { enumerable: true, configurable: true, get: () => cleanTxt },
    coachRequestsFor: { enumerable: true, configurable: true, get: () => coachRequestsFor },
    compareNationalPlayersPosClubAge: { enumerable: true, configurable: true, get: () => compareNationalPlayersPosClubAge },
    enrichEuropeanPlayer: { enumerable: true, configurable: true, get: () => enrichEuropeanPlayer },
    enrichNationalBreak: { enumerable: true, configurable: true, get: () => enrichNationalBreak },
    fmtEuro: { enumerable: true, configurable: true, get: () => fmtEuro },
    friendlyBreakFor: { enumerable: true, configurable: true, get: () => friendlyBreakFor },
    friendlyBreaks: { enumerable: true, configurable: true, get: () => friendlyBreaks },
    friendlyConflict: { enumerable: true, configurable: true, get: () => friendlyConflict },
    friendlyNeedsClub: { enumerable: true, configurable: true, get: () => friendlyNeedsClub },
    friendlyPlace: { enumerable: true, configurable: true, get: () => friendlyPlace },
    getClubMatchLocksForState: { enumerable: true, configurable: true, get: () => getClubMatchLocksForState },
    getCoachForTeam: { enumerable: true, configurable: true, get: () => getCoachForTeam },
    getHeadToHead: { enumerable: true, configurable: true, get: () => getHeadToHead },
    getMatchOfTheTourInfo: { enumerable: true, configurable: true, get: () => getMatchOfTheTourInfo },
    getMatchOfTheTourMap: { enumerable: true, configurable: true, get: () => getMatchOfTheTourMap },
    getMatchTourGroupKey: { enumerable: true, configurable: true, get: () => getMatchTourGroupKey },
    getPlayerNationalStats: { enumerable: true, configurable: true, get: () => getPlayerNationalStats },
    getPresenceSummary: { enumerable: true, configurable: true, get: () => getPresenceSummary },
    getSeniorNationalCalledIds: { enumerable: true, configurable: true, get: () => getSeniorNationalCalledIds },
    getStaffForTeam: { enumerable: true, configurable: true, get: () => getStaffForTeam },
    getTeamStats: { enumerable: true, configurable: true, get: () => getTeamStats },
    getTotalSiteOnline: { enumerable: true, configurable: true, get: () => getTotalSiteOnline },
    isCalledToSeniorNational: { enumerable: true, configurable: true, get: () => isCalledToSeniorNational },
    isMatchOfTheTourEligibleComp: { enumerable: true, configurable: true, get: () => isMatchOfTheTourEligibleComp },
    isRoleRequired: { enumerable: true, configurable: true, get: () => isRoleRequired },
    isRussianNationalEligible: { enumerable: true, configurable: true, get: () => isRussianNationalEligible },
    makeEmptyStatSummaryBucket: { enumerable: true, configurable: true, get: () => makeEmptyStatSummaryBucket },
    nationalPlayerClubLabel: { enumerable: true, configurable: true, get: () => nationalPlayerClubLabel },
    nationalPosLineGroup: { enumerable: true, configurable: true, get: () => nationalPosLineGroup },
    normNationalQuotaPos: { enumerable: true, configurable: true, get: () => normNationalQuotaPos },
    normalizeEuroPos: { enumerable: true, configurable: true, get: () => normalizeEuroPos },
    offerFeeEuros: { enumerable: true, configurable: true, get: () => offerFeeEuros },
    parseEuroAge: { enumerable: true, configurable: true, get: () => parseEuroAge },
    pruneInactivePresence: { enumerable: true, configurable: true, get: () => pruneInactivePresence },
    pubFx: { enumerable: true, configurable: true, get: () => pubFx },
    pubPlayer: { enumerable: true, configurable: true, get: () => pubPlayer },
    pubTeam: { enumerable: true, configurable: true, get: () => pubTeam },
    pubTeamSummary: { enumerable: true, configurable: true, get: () => pubTeamSummary },
    recordClubActivity: { enumerable: true, configurable: true, get: () => recordClubActivity },
    registerPresence: { enumerable: true, configurable: true, get: () => registerPresence },
    removeSeniorCalledFromU21: { enumerable: true, configurable: true, get: () => removeSeniorCalledFromU21 },
    roleValidFor: { enumerable: true, configurable: true, get: () => roleValidFor },
    sanitizeCoachForPublic: { enumerable: true, configurable: true, get: () => sanitizeCoachForPublic },
    sanitizeInterviewAnswer: { enumerable: true, configurable: true, get: () => sanitizeInterviewAnswer },
    sanitizeNationalPosConfig: { enumerable: true, configurable: true, get: () => sanitizeNationalPosConfig },
    sanitizePlayerCardForPublic: { enumerable: true, configurable: true, get: () => sanitizePlayerCardForPublic },
    sanitizeStaffForPublic: { enumerable: true, configurable: true, get: () => sanitizeStaffForPublic },
    staffOfferView: { enumerable: true, configurable: true, get: () => staffOfferView },
    staffOffersFor: { enumerable: true, configurable: true, get: () => staffOffersFor },
    staffSlots: { enumerable: true, configurable: true, get: () => staffSlots },
    summarizePlayersSeasonStatsAsync: { enumerable: true, configurable: true, get: () => summarizePlayersSeasonStatsAsync },
    summarizePlayersSeasonStatsSync: { enumerable: true, configurable: true, get: () => summarizePlayersSeasonStatsSync },
    validateInterviewQuestion: { enumerable: true, configurable: true, get: () => validateInterviewQuestion },
  });

function getCoachForTeam(tid) {
  const t = __srvCtx.team(tid);
  if (!t) return __srvCtx.getTeamCoach("\u041D\u0435\u0438\u0437\u0432\u0435\u0441\u0442\u043D\u044B\u0439 \u043A\u043B\u0443\u0431", "rpl");
  if (__srvCtx.db.staff && Array.isArray(__srvCtx.db.staff)) {
    const foundHead = __srvCtx.db.staff.find((s) => s.teamId === tid && s.role === "head");
    if (foundHead) {
      const defCoach = __srvCtx.getTeamCoach(t.name, t.comp);
      const matchesDefault = defCoach && String(defCoach.name || "").trim().toLowerCase() === String(foundHead.name || "").trim().toLowerCase();
      const numericRep = normalizeCoachReputation(
        foundHead.reputation,
        matchesDefault && Number(defCoach.reputation) > 0 ? Number(defCoach.reputation) : t.comp
      );
      return {
        id: foundHead.id,
        name: foundHead.name,
        clubName: t.name,
        nationality: foundHead.nationality || (matchesDefault ? defCoach.nationality : "") || "",
        age: Number(foundHead.age) || (matchesDefault ? Number(defCoach.age) || 0 : 0),
        style: foundHead.style || (matchesDefault ? defCoach.tactic : "") || "possession",
        styleTitle: foundHead.styleTitle || (matchesDefault ? defCoach.styleTitle : "") || "",
        styleDesc: foundHead.bio || "",
        favoriteFormation: foundHead.favoriteFormation || (matchesDefault ? defCoach.favoriteFormation : "") || "",
        reputation: numericRep,
        temperament: foundHead.temperament || (matchesDefault ? defCoach.temperament : "") || "",
        quote: foundHead.quote || (matchesDefault ? defCoach.quote : "") || "",
        verified: !!foundHead.verified
      };
    }
  }
  if (__srvCtx.db.coaches && !Array.isArray(__srvCtx.db.coaches) && __srvCtx.db.coaches[tid]) {
    return { ...__srvCtx.db.coaches[tid], clubName: t.name };
  }
  if (t.coachVacant || __srvCtx.db.settings?.noAutoStaff) {
    return {
      id: "none_" + tid,
      name: t.coachVacant ? "\u0412\u0430\u043A\u0430\u043D\u0441\u0438\u044F (\u0442\u0440\u0435\u043D\u0435\u0440 \u0432 \u043E\u0442\u0441\u0442\u0430\u0432\u043A\u0435)" : "\u041D\u0435 \u043D\u0430\u0437\u043D\u0430\u0447\u0435\u043D",
      clubName: t.name,
      nationality: "\u2014",
      age: 0,
      style: "possession",
      styleTitle: t.coachVacant ? "\u0418.\u043E. / \u0422\u0440\u0435\u043D\u0435\u0440 \u043D\u0435 \u043D\u0430\u0437\u043D\u0430\u0447\u0435\u043D" : "\u0422\u0440\u0435\u043D\u0435\u0440 \u043D\u0435 \u043D\u0430\u0437\u043D\u0430\u0447\u0435\u043D",
      styleDesc: "",
      favoriteFormation: "",
      reputation: 0,
      temperament: "",
      quote: ""
    };
  }
  return __srvCtx.getTeamCoach(t.name, t.comp);
}

function getStaffForTeam(tid) {
  if (!__srvCtx.db.staff || !Array.isArray(__srvCtx.db.staff)) return [];
  return __srvCtx.db.staff.filter((s) => s.teamId === tid);
}

function sanitizeCoachForPublic(c: any) {
  if (!c || typeof c !== "object") return c;
  return { ...c };
}

function sanitizeStaffForPublic(s: any) {
  if (!s || typeof s !== "object") return s;
  return { ...s };
}

function sanitizePlayerCardForPublic(p: any) {
  if (!p || typeof p !== "object") return p;
  return {
    ...p,
    style: "",
    achievements: "",
    stats2y: "",
    form: "",
    character: "",
    news: ""
  };
}

var pubTeamSummary = (t) => {
  const official = __srvCtx.getTeamLogo(t.name, null, t.comp);
  const rawCoach = getCoachForTeam(t.id);
  const stRec = __srvCtx.findStadiumForTeam(t);
  return {
    id: t.id,
    name: t.name,
    comp: t.comp,
    country: t.country || "",
    isAbroad: t.comp === "europe",
    city: t.city || stRec?.city || "",
    stadium: t.stadium || stRec?.name || "",
    stadiumId: stRec?.id || t.stadiumId || null,
    stadiumInfo: stRec ? {
      id: stRec.id,
      name: stRec.name,
      city: stRec.city,
      capacity: stRec.capacity
    } : null,
    national: t.national || void 0,
    nationalForeign: !!t.nationalForeign,
    logo: official || (!isManagedBundledLogo(t.logo) ? (t.logo || "") : ""),
    colors: __srvCtx.getTeamColors(t.name),
    parentTeamId: t.parentTeamId || null,
    isSecondTeam: __srvCtx.isSecondOrReserveTeam(t),
    hasOwner: __srvCtx.isClubOwned(t.id),
    hasOwnerExplicit: typeof t.hasOwner === "boolean" ? t.hasOwner : null,
    reputation: __srvCtx.getTeamReputation(t),
    fanPoints: Number(__srvCtx.db.clubFanRatings?.[t.id]?.fanPoints ?? 35),
    coach: rawCoach ? { id: rawCoach.id, name: rawCoach.name } : null,
    budget: t.budget || 0,
    formattedBudget: (t.budget || 0) < 0 ? "-€" + Math.abs(Math.round(t.budget || 0)).toLocaleString("ru-RU") : "€" + Math.round(t.budget || 0).toLocaleString("ru-RU")
  };
};

var pubTeam = (t, includePortrait = false) => {
  const official = __srvCtx.getTeamLogo(t.name, null, t.comp);
  const rawCoach = getCoachForTeam(t.id);
  const rawStaff = getStaffForTeam(t.id);
  const coach = includePortrait ? rawCoach : sanitizeCoachForPublic(rawCoach);
  const staff = includePortrait ? rawStaff : rawStaff.map(sanitizeStaffForPublic);
  const stRec = __srvCtx.findStadiumForTeam(t);
  return {
    id: t.id,
    name: t.name,
    comp: t.comp,
    country: t.country || "",
    isAbroad: t.comp === "europe",
    city: t.city || stRec?.city || "",
    stadium: t.stadium || stRec?.name || "",
    stadiumId: stRec?.id || t.stadiumId || null,
    stadiumInfo: stRec ? {
      id: stRec.id,
      name: stRec.name,
      city: stRec.city,
      country: stRec.country,
      capacity: stRec.capacity,
      opened: stRec.opened,
      renovated: stRec.renovated,
      pitchType: stRec.pitchType,
      heating: stRec.heating,
      roof: stRec.roof,
      lightsLux: stRec.lightsLux,
      category: stRec.category,
      address: stRec.address,
      lat: stRec.lat,
      lon: stRec.lon,
      recordAttendance: stRec.recordAttendance,
      photo: stRec.photo || null,
      description: stRec.description,
      teamIds: stRec.teamIds
    } : null,
    national: t.national || void 0,
    nationalForeign: !!t.nationalForeign,
    logo: official || (!isManagedBundledLogo(t.logo) ? (t.logo || "") : ""),
    colors: __srvCtx.getTeamColors(t.name),
    parentTeamId: t.parentTeamId || null,
    isSecondTeam: __srvCtx.isSecondOrReserveTeam(t),
    hasOwner: __srvCtx.isClubOwned(t.id),
    hasOwnerExplicit: typeof t.hasOwner === "boolean" ? t.hasOwner : null,
    reputation: __srvCtx.getTeamReputation(t),
    fanPoints: Number(__srvCtx.db.clubFanRatings?.[t.id]?.fanPoints ?? 35),
    coach,
    staff,
    budget: t.budget || 0,
    formattedBudget: (t.budget || 0) < 0 ? "-€" + Math.abs(Math.round(t.budget || 0)).toLocaleString("ru-RU") : "€" + Math.round(t.budget || 0).toLocaleString("ru-RU")
  };
};

var pubPlayer = (p, refComp: any = null, includePortrait = false) => {
  const banByComp = __srvCtx.cleanBanByComp(p.banByComp);
  const ycByComp = __srvCtx.cleanYcByComp(p.ycByComp);
  const yellowCycleByComp: Record<string, number> = {};
  const yellowParts: string[] = [];
  for (const [k, cnt] of Object.entries(ycByComp)) {
    const cyc = cnt % 4;
    yellowCycleByComp[k] = cyc;
    if (cyc > 0) yellowParts.push(`${__srvCtx.discCompTitle(k)} ${cyc}/4`);
  }
  const tmObj = p.teamId ? __srvCtx.team(p.teamId) : null;
  const abroadLabel = p.abroadClub
    ? (p.abroadCountry ? `${p.abroadClub} (${p.abroadCountry})` : p.abroadClub)
    : null;
  const teamLabel = tmObj ? tmObj.name : (abroadLabel || "Свободный агент");
  const activeComp = __srvCtx.normDiscComp(refComp) || __srvCtx.normDiscComp(tmObj?.comp);
  const ycForActive = activeComp ? (ycByComp[activeComp] || 0) % 4 : (p.seasonYC || 0) % 4;
  return {
    id: p.id,
    name: p.name,
    pos: p.pos,
    altPositions: __srvCtx.normalizeAltPositions(p.altPositions, p.pos),
    born: p.born,
    num: p.num ?? p.number ?? null,
    number: p.number ?? p.num ?? null,
    age: __srvCtx.ageOfPlayer(p),
    birthdayToday: __srvCtx.isBirthdayToday(p),
    nation: p.nation || "\u0420\u043E\u0441\u0441\u0438\u044F",
    playedForOtherNationalTeam: !!(p.playedForOtherNationalTeam || p.otherNationalTeam && __srvCtx.norm(p.otherNationalTeam) !== "\u0440\u043E\u0441\u0441\u0438\u044F"),
    otherNationalTeam: p.otherNationalTeam || "",
    isLegionnaire: __srvCtx.isLegionnaire(p),
    legionStatus: __srvCtx.getLegionnaireStatus(p),
    teamId: p.teamId || null,
    team: teamLabel,
    teamComp: tmObj?.comp || null,
    abroadClub: p.abroadClub || null,
    abroadCountry: p.abroadCountry || null,
    isAbroad: Boolean((tmObj && tmObj.comp === "europe") || p.abroadClub),
    isFreeAgent: Boolean(!p.teamId && !p.abroadClub),
    teamLogo: p.teamId ? __srvCtx.teamLogo(p.teamId) : (p.abroadClub ? __srvCtx.getTeamLogo(p.abroadClub) || null : null),
    formerClub: p.formerClub || null,
    releasedAt: p.releasedAt || null,
    style: includePortrait ? p.style : "",
    achievements: includePortrait ? p.achievements : "",
    stats2y: includePortrait ? (p.stats2y || "") : "",
    form: includePortrait ? (p.form || "") : "",
    character: includePortrait ? (p.character || "") : "",
    news: includePortrait ? (p.news || "") : "",
    realClub: p.realClub || "",
    verified: !!p.verified,
    portraitNotFound: !!p.portraitNotFound,
    out: p.out,
    banLeft: p.banLeft || 0,
    banByComp,
    banUntil: p.banUntil || null,
    banText: __srvCtx.banText(p),
    outText: __srvCtx.outText(p),
    banReason: p.banReason || "",
    banLabel: p.banLabel || "",
    ycByComp,
    yellowCycleByComp,
    yellowText: yellowParts.join(" · "),
    yellowCycle: ycForActive,
    loanFrom: p.loanFrom || null,
    loanFromId: p.loanFromId || null,
    loanTerm: p.loanTerm || null,
    loanUntil: __srvCtx.normalizeLoanUntil(p.loanUntil) || null,
    loanUntilText: __srvCtx.normalizeLoanUntil(p.loanUntil) ? __srvCtx.ruDateStr(__srvCtx.normalizeLoanUntil(p.loanUntil)) : null,
    mandatoryBuyoutOnRplRetention: !!p.mandatoryBuyoutOnRplRetention,
    buyoutFee: p.buyoutFee || null,
    loanCondition: p.loanCondition || null,
    sellOnPercent: p.sellOnPercent ? Number(p.sellOnPercent) : 0,
    sellOnClubId: p.sellOnClubId || null,
    sellOnClubName: p.sellOnClubName || null
  };
};

let _commStandingsMemo: { key: string; at: number; posByComp: Record<string, Record<string, number>>; powByTeam: Record<string, number> } | null = null;

function isMatchOfTheTourEligibleComp(f: any): boolean {
  if (!f || f.status === "cancelled") return false;
  const c = String(f.comp || "").toLowerCase();
  if (!c || c === "friendly_match" || c === "friendly" || c === "national" || c === "national_u21" || __srvCtx.isIntraSquad(f)) return false;
  return true;
}

function getMatchTourGroupKey(f: any): string {
  if (!f) return "";
  const season = String(f.season || __srvCtx.S());
  const comp = String(f.comp || "rpl").toLowerCase();
  const cupPath = comp === "cup" ? String(f.cupPath || (Number(f.round) <= 6 ? "rpl_group" : "regions_qual")) : "";
  const rPart = f.round != null && f.round !== "" ? `r:${f.round}` : `l:${__srvCtx.roundLabel(f)}`;
  return `${season}|${comp}|${cupPath}|${rPart}`;
}

function scoreMatchForTourSpotlight(f: any, posByComp: Record<string, Record<string, number>>, powByTeam: Record<string, number>) {
  const comp = String(f.comp || "rpl").toLowerCase();
  const dv = __srvCtx.db.derbies?.find((d: any) => (d.a === f.home && d.b === f.away) || (d.a === f.away && d.b === f.home));
  const isDerby = !!(dv && !dv.principled);
  const isRivalry = !!(dv && dv.principled);
  const isFin = __srvCtx.isFinalMatch(f);
  const hComp = __srvCtx.compOf(comp)?.type === "league" ? comp : (__srvCtx.team(f.home)?.comp || comp);
  const aComp = __srvCtx.compOf(comp)?.type === "league" ? comp : (__srvCtx.team(f.away)?.comp || comp);
  const hPos = posByComp[hComp]?.[f.home] ?? null;
  const aPos = posByComp[aComp]?.[f.away] ?? null;
  const hPow = powByTeam[f.home] ?? __srvCtx.getTeamPowerScore(f.home);
  const aPow = powByTeam[f.away] ?? __srvCtx.getTeamPowerScore(f.away);
  const avgPow = (hPow + aPow) / 2;

  let score = avgPow * 0.9 + Math.max(0, 22 - Math.abs(hPow - aPow) * 1.4);
  let reason = avgPow >= 74 || comp === "rpl" ? "Центральная вывеска тура" : "Главный матч тура";
  let priorityTag = 0;

  if (isFin || comp === "supercup") {
    score += 120;
    reason = comp === "supercup" ? "Битва за Суперкубок" : "Финал турнира";
    priorityTag = 5;
  } else if (comp === "cup" && ["rpl_playoff_qf", "rpl_playoff_sf", "regions_qf", "regions_sf", "regions_final", "superfinal"].includes(String(f.cupStage || ""))) {
    score += 95;
    reason = "Решающий кубковый матч";
    priorityTag = 4;
  }

  if (isDerby) {
    score += 110;
    const shortDv = String(dv?.name || "").split(".")[0].trim();
    reason = shortDv || "Главное дерби тура";
    priorityTag = Math.max(priorityTag, 5);
  } else if (isRivalry) {
    score += 75;
    const shortDv = String(dv?.name || "").split(".")[0].trim();
    reason = shortDv || "Принципиальное противостояние";
    priorityTag = Math.max(priorityTag, 4);
  }

  if (hPos !== null && aPos !== null) {
    if (hPos <= 3 && aPos <= 3) {
      score += 105;
      if (priorityTag < 5) reason = `Битва лидеров: ${hPos}-е vs ${aPos}-е место`;
      priorityTag = Math.max(priorityTag, 4);
    } else if (hPos <= 5 && aPos <= 5) {
      score += 78;
      if (priorityTag < 4) reason = `Дуэль претендентов (${hPos}-е vs ${aPos}-е место)`;
      priorityTag = Math.max(priorityTag, 3);
    } else if ((hPos <= 4 && aPos <= 8) || (aPos <= 4 && hPos <= 8)) {
      score += 52;
      if (priorityTag < 3) reason = "Борьба за верхнюю часть таблицы";
      priorityTag = Math.max(priorityTag, 2);
    } else if (hPos >= 13 && aPos >= 13 && comp === "rpl") {
      score += 42;
      if (priorityTag < 2) reason = "Матч за выживание в РПЛ";
      priorityTag = Math.max(priorityTag, 2);
    }
  }

  const marqueeRe = /(зенит|спартак|цска|динамо\s*москв|\bдинамо\b(?!.*махачкал)|локомотив|краснодар|рубин|ростов)/i;
  if (marqueeRe.test(__srvCtx.sideDisplayName(f, "home")) && marqueeRe.test(__srvCtx.sideDisplayName(f, "away"))) {
    score += 24;
  }

  const stId = __srvCtx.resolveFixtureStadiumId(f);
  const stRec = stId ? __srvCtx.findStadiumById(stId) : null;
  if (stRec?.capacity) {
    score += Math.min(18, Math.round(stRec.capacity / 3500));
  }

  const tieHash = (__srvCtx.hashCommentSeed(String(f.id || "")) % 997) / 10000;
  return { score: score + tieHash, reason };
}

var _derbyIdxRef: any = null;

var _derbyIdxLen = -1;

var _derbyIdxMap = new Map<string, { derby: boolean; rivalry: boolean }>();

function getMatchOfTheTourMap(): Map<string, { winnerId: string | null; reasonById: Map<string, string> }> {
  const season = __srvCtx.S();
  const allFx = (__srvCtx.db?.fixtures || []) as any[];
  const now = Date.now();
  if (__srvCtx._motRoundMemo && __srvCtx._motRoundMemo.season === season && __srvCtx._motRoundMemo.len === allFx.length && now - __srvCtx._motRoundMemo.at < 2000) {
    return __srvCtx._motRoundMemo.map;
  }
  let doneCount = 0;
  let manualSig = "";
  for (let i = 0; i < allFx.length; i++) {
    const x = allFx[i];
    if (!x) continue;
    if (x.status === "done") doneCount++;
    if (typeof x.matchOfTheTour === "boolean") {
      manualSig += (manualSig ? "," : "") + x.id + ":" + (x.matchOfTheTour ? "1" : "0");
    }
  }
  const key = `${season}:${allFx.length}:${doneCount}:${manualSig}`;
  if (__srvCtx._motRoundMemo && __srvCtx._motRoundMemo.key === key && now - __srvCtx._motRoundMemo.at < 8000) {
    return __srvCtx._motRoundMemo.map;
  }

  const { posByComp, powByTeam } = __srvCtx.getCachedCommentatorLookups();
  const grouped = new Map<string, any[]>();
  for (const f of allFx) {
    if (!isMatchOfTheTourEligibleComp(f)) continue;
    const gk = getMatchTourGroupKey(f);
    if (!gk) continue;
    let arr = grouped.get(gk);
    if (!arr) {
      arr = [];
      grouped.set(gk, arr);
    }
    arr.push(f);
  }

  const map = new Map<string, { winnerId: string | null; reasonById: Map<string, string> }>();
  for (const [gk, list] of grouped.entries()) {
    const reasonById = new Map<string, string>();
    if (!list.length) {
      map.set(gk, { winnerId: null, reasonById });
      continue;
    }
    const isSingleStageShowpiece = list.length === 1 && (__srvCtx.isFinalMatch(list[0]) || list[0].comp === "supercup");
    if (list.length < 2 && !isSingleStageShowpiece) {
      map.set(gk, { winnerId: null, reasonById });
      continue;
    }
    const scored = list.map((f) => {
      const s = scoreMatchForTourSpotlight(f, posByComp, powByTeam);
      reasonById.set(f.id, s.reason);
      return { f, ...s };
    });
    const pinned = scored.filter((x) => x.f.matchOfTheTour === true);
    let winner: (typeof scored)[number] | null = null;
    if (pinned.length) {
      pinned.sort((a, b) => b.score - a.score);
      winner = pinned[0];
    } else {
      const pool = scored.filter((x) => x.f.matchOfTheTour !== false);
      if (pool.length) {
        pool.sort((a, b) => b.score - a.score);
        winner = pool[0];
      }
    }
    map.set(gk, { winnerId: winner ? winner.f.id : null, reasonById });
  }

  __srvCtx._motRoundMemo = { key, season, len: allFx.length, at: now, map };
  return map;
}

function getMatchOfTheTourInfo(f: any, preloadedMap?: Map<string, { winnerId: string | null; reasonById: Map<string, string> }>): { isMatchOfTheTour: boolean; reason: string; manual: boolean | null } {
  if (!f || !isMatchOfTheTourEligibleComp(f)) {
    return { isMatchOfTheTour: false, reason: "", manual: null };
  }
  const gk = getMatchTourGroupKey(f);
  const entry = (preloadedMap || getMatchOfTheTourMap()).get(gk);
  const manual = typeof f.matchOfTheTour === "boolean" ? f.matchOfTheTour : null;
  if (!entry || !entry.winnerId) {
    return { isMatchOfTheTour: false, reason: "", manual };
  }
  const isWinner = entry.winnerId === f.id;
  const baseReason = entry.reasonById.get(f.id) || "Главный матч тура";
  return {
    isMatchOfTheTour: isWinner,
    reason: isWinner ? (manual === true ? `${baseReason} (выбор редакции)` : baseReason) : "",
    manual
  };
}

var pubFx = (f, compact = false, motMap?: Map<string, { winnerId: string | null; reasonById: Map<string, string> }>, includeCommentator = false, opts?: { withWeather?: boolean }) => {
  const isFinal = __srvCtx.isFinalMatch(f);
  let stadium = f.stadium;
  let city = f.city;
  let neutralField = !!f.neutralField;
  const homeTeam = f.home ? __srvCtx.team(f.home) : null;
  if (isFinal) {
    neutralField = true;
    if (f.comp === "cup") {
      stadium = "\u0411\u0421\u0410 \xAB\u041B\u0443\u0436\u043D\u0438\u043A\u0438\xBB (\u043D\u0435\u0439\u0442\u0440\u0430\u043B\u044C\u043D\u043E\u0435 \u043F\u043E\u043B\u0435, \u0433. \u041C\u043E\u0441\u043A\u0432\u0430)";
      city = "\u041C\u043E\u0441\u043A\u0432\u0430";
    } else if (f.comp === "supercup") {
      if (f.season === "2026/27" || String(f.date || "").startsWith("2026")) {
        stadium = "\u0421\u0442\u0430\u0434\u0438\u043E\u043D \xAB\u041D\u0438\u0436\u043D\u0438\u0439 \u041D\u043E\u0432\u0433\u043E\u0440\u043E\u0434\xBB (\u043D\u0435\u0439\u0442\u0440\u0430\u043B\u044C\u043D\u043E\u0435 \u043F\u043E\u043B\u0435, \u0433. \u041D\u0438\u0436\u043D\u0438\u0439 \u041D\u043E\u0432\u0433\u043E\u0440\u043E\u0434)";
        city = "\u041D\u0438\u0436\u043D\u0438\u0439 \u041D\u043E\u0432\u0433\u043E\u0440\u043E\u0434";
      } else if (!stadium || !stadium.includes("\u043D\u0435\u0439\u0442\u0440\u0430\u043B\u044C\u043D\u043E\u0435")) {
        const v = __srvCtx.getSuperCupVenue(f.season || __srvCtx.S());
        stadium = v.stadium;
        city = v.city;
      }
    } else {
      if (!stadium) {
        stadium = homeTeam?.stadium ? `${homeTeam.stadium} (\u043D\u0435\u0439\u0442\u0440\u0430\u043B\u044C\u043D\u043E\u0435 \u043F\u043E\u043B\u0435)` : "\u041D\u0435\u0439\u0442\u0440\u0430\u043B\u044C\u043D\u043E\u0435 \u043F\u043E\u043B\u0435";
      } else if (!stadium.includes("\u043D\u0435\u0439\u0442\u0440\u0430\u043B\u044C\u043D\u043E\u0435")) {
        stadium = `${stadium} (\u043D\u0435\u0439\u0442\u0440\u0430\u043B\u044C\u043D\u043E\u0435 \u043F\u043E\u043B\u0435)`;
      }
    }
  } else {
    stadium = stadium || (homeTeam?.stadium || null);
    city = city || (homeTeam?.city || null);
  }
  const resolvedStId = __srvCtx.resolveFixtureStadiumId(f);
  const resolvedStRec = resolvedStId ? __srvCtx.findStadiumById(resolvedStId) : null;
  const lockInfo = __srvCtx.getFixtureLineupLockInfo(f);
  const motInfo = getMatchOfTheTourInfo(f, motMap);
  const intra = __srvCtx.isIntraSquad(f);
  const derbyFlags = __srvCtx.getDerbyFlagsForPair(f.home, f.away);
  const refManaged = __srvCtx.isRefereeManagedComp(f) || f.manualReferees || f.refereeId || f.refereeName;
  const varManaged = (__srvCtx.fixtureSupportsVar(f) || f.manualReferees) && refManaged;

  if (compact) {
    const out: any = {
      id: f.id,
      comp: f.comp,
      season: f.season || __srvCtx.S(),
      round: f.round,
      label: __srvCtx.roundLabel(f),
      date: f.date,
      time: f.time,
      gameDate: f.gameDate || f.date,
      gameTime: f.gameTime || f.time,
      realDate: f.realDate || f.date,
      realTime: f.realTime || f.time,
      hasRealSchedule: /^\d{4}-\d{2}-\d{2}$/.test(String(f.realDate || "").trim()),
      realStartAt: __srvCtx.realAt(f).getTime(),
      home: f.home,
      away: f.away,
      homeName: __srvCtx.sideDisplayName(f, "home"),
      awayName: __srvCtx.sideDisplayName(f, "away"),
      homeLogo: __srvCtx.teamLogo(f.home),
      awayLogo: __srvCtx.teamLogo(f.away),
      status: f.status,
      hg: f.hg,
      ag: f.ag,
      full: f.status === "live" || f.status === "done" ? !!f.st || f.status === "live" : __srvCtx.fullSim(f),
      supportsVar: __srvCtx.fixtureSupportsVar(f),
      refereeScope: __srvCtx.getFixtureRefereeScope(f),
      stadium,
      stadiumId: resolvedStId,
      city
    };
    if (f.tech) out.tech = f.tech;
    if (f.note) out.note = f.note;
    const cupPathVal = f.cupPath || (f.comp === "cup" && f.round != null ? (Number(f.round) <= 6 ? "rpl_group" : "regions_qual") : null);
    if (cupPathVal) out.cupPath = cupPathVal;
    if (f.groupId) out.groupId = f.groupId;
    if (f.qualRound != null) out.qualRound = f.qualRound;
    if (f.cupStage) out.cupStage = f.cupStage;
    const tieIdVal = f.tieId || f.playoffTieId;
    if (tieIdVal) out.tieId = tieIdVal;
    const legVal = f.leg || f.playoffLeg;
    if (legVal != null) out.leg = legVal;
    if (f.playoffTieId) out.playoffTieId = f.playoffTieId;
    if (f.playoffLeg != null) out.playoffLeg = f.playoffLeg;
    if (lockInfo.lockAt != null) out.lineupLockAt = lockInfo.lockAt;
    if (lockInfo.locked) out.lineupLocked = true;
    if (lockInfo.reason) out.lineupLockReason = lockInfo.reason;
    if (f.postponed) out.postponed = true;
    if (f.noRestrictions) out.noRestrictions = true;
    if (intra) {
      out.intraSquad = true;
      out.homeLabel = f.homeLabel || "Основа";
      out.awayLabel = f.awayLabel || "Запас";
    }
    if (f.comp === __srvCtx.FRIENDLY_COMP || intra) {
      out.friendlyPrivacy = __srvCtx.normalizeFriendlyPrivacy(f.friendlyPrivacy);
    }
    if (__srvCtx.isClosedFriendly(f)) out.isClosedFriendly = true;
    if (f.pen && f.status === "done") out.pen = f.pen;
    if (derbyFlags.derby) out.derby = true;
    if (derbyFlags.rivalry) out.rivalry = true;
    if (motInfo.isMatchOfTheTour) {
      out.isMatchOfTheTour = true;
      if (motInfo.reason) out.matchOfTheTourReason = motInfo.reason;
    }
    if (motInfo.manual !== null) out.matchOfTheTourManual = motInfo.manual;
    if (refManaged) {
      if (f.refereeId) out.refereeId = f.refereeId;
      if (f.refereeName) out.refereeName = f.refereeName;
      if (Array.isArray(f.assistants) && f.assistants.length) out.assistants = f.assistants;
      if (f.reserveReferee) out.reserveReferee = f.reserveReferee;
    }
    if (varManaged) {
      if (f.varReferee) out.varReferee = f.varReferee;
      if (f.avarReferee) out.avarReferee = f.avarReferee;
    }
    if (f.manualReferees) out.manualReferees = true;
    if (resolvedStRec?.capacity) out.stadiumCapacity = resolvedStRec.capacity;
    if (neutralField) out.neutralField = true;
    if (f.weather && (f.status === "live" || opts?.withWeather)) out.weather = f.weather;
    if (f.weatherShort) out.weatherShort = f.weatherShort;
    if (includeCommentator) {
      out.commentator = pubCommentatorBooth(
        resolveMatchCommentatorBooth(f, __srvCtx.buildCommentatorHintsForFixture(f, isFinal))
      );
    }
    return out;
  }

  const base: any = {
    id: f.id,
    tech: f.tech || null,
    note: f.note || null,
    comp: f.comp,
    season: f.season || __srvCtx.S(),
    cupPath: f.cupPath || (f.comp === "cup" && f.round != null ? Number(f.round) <= 6 ? "rpl_group" : "regions_qual" : null),
    groupId: f.groupId || null,
    qualRound: f.qualRound || null,
    cupStage: f.cupStage || null,
    tieId: f.tieId || f.playoffTieId || null,
    leg: f.leg || f.playoffLeg || null,
    playoffTieId: f.playoffTieId || null,
    playoffLeg: f.playoffLeg || null,
    round: f.round,
    label: __srvCtx.roundLabel(f),
    date: f.date,
    time: f.time,
    gameDate: f.gameDate || f.date,
    gameTime: f.gameTime || f.time,
    realDate: f.realDate || f.date,
    realTime: f.realTime || f.time,
    hasRealSchedule: /^\d{4}-\d{2}-\d{2}$/.test(String(f.realDate || "").trim()),
    realStartAt: __srvCtx.realAt(f).getTime(),
    lineupLockAt: lockInfo.lockAt,
    lineupLocked: lockInfo.locked,
    lineupLockReason: lockInfo.reason,
    postponed: !!f.postponed,
    noRestrictions: !!f.noRestrictions,
    home: f.home,
    away: f.away,
    intraSquad: intra,
    friendlyPrivacy: (f.comp === __srvCtx.FRIENDLY_COMP || intra) ? __srvCtx.normalizeFriendlyPrivacy(f.friendlyPrivacy) : null,
    isClosedFriendly: __srvCtx.isClosedFriendly(f),
    homeLabel: intra ? (f.homeLabel || "Основа") : void 0,
    awayLabel: intra ? (f.awayLabel || "Запас") : void 0,
    homeName: __srvCtx.sideDisplayName(f, "home"),
    awayName: __srvCtx.sideDisplayName(f, "away"),
    homeLogo: __srvCtx.teamLogo(f.home),
    awayLogo: __srvCtx.teamLogo(f.away),
    status: f.status,
    hg: f.hg,
    ag: f.ag,
    pen: f.pen && f.status === "done" ? f.pen : null,
    full: f.status === "live" || f.status === "done" ? !!f.st || f.status === "live" : __srvCtx.fullSim(f),
    derby: derbyFlags.derby,
    rivalry: derbyFlags.rivalry,
    isMatchOfTheTour: motInfo.isMatchOfTheTour,
    matchOfTheTourReason: motInfo.isMatchOfTheTour ? motInfo.reason : null,
    matchOfTheTourManual: motInfo.manual,
    supportsVar: __srvCtx.fixtureSupportsVar(f),
    refereeScope: __srvCtx.getFixtureRefereeScope(f),
    refereeId: refManaged ? f.refereeId || null : null,
    refereeName: refManaged ? f.refereeName || null : null,
    assistants: refManaged ? (Array.isArray(f.assistants) ? f.assistants : []) : [],
    reserveReferee: refManaged ? f.reserveReferee || null : null,
    varReferee: varManaged ? f.varReferee || null : null,
    avarReferee: varManaged ? f.avarReferee || null : null,
    manualReferees: !!f.manualReferees,
    stadium,
    stadiumId: resolvedStId,
    stadiumCapacity: resolvedStRec?.capacity || null,
    attendance: f.attendance || null,
    city,
    neutralField,
    weather: f.weather || null,
    weatherShort: f.weatherShort || null
  };
  if (!compact) {
    base.friendlyConditions = f.friendlyConditions || null;
    base.friendlySubFormat = f.friendlySubFormat || null;
    base.subRules = __srvCtx.resolveMatchSubRules(f);
    base.friendlyMatchFormat = f.friendlyMatchFormat || null;
    base.matchFormat = __srvCtx.resolveMatchFormat(f);
    base.friendlyVarMode = f.friendlyVarMode || null;
    base.varEnabled = typeof f.varEnabled === "boolean" ? f.varEnabled : null;
    base.varInfo = __srvCtx.resolveMatchVarRule(f);
    base.friendlyTieBreaker = f.friendlyTieBreaker || null;
    base.friendlyExtraFormat = f.friendlyExtraFormat || null;
    base.friendlyGoldenGoal = !!f.friendlyGoldenGoal;
    base.friendlyShootoutKicks = f.friendlyShootoutKicks || null;
    base.tieBreakerRule = __srvCtx.resolveMatchTieBreakerRule(f);
    base.cupInfo = f.comp === "cup" ? {
      path: f.cupPath === "regions_qual" || f.cupPath === "regions_playoff" ? "regions" : f.cupPath === "superfinal" || f.cupStage === "superfinal" ? "final" : f.cupPath || "rpl",
      group: f.groupId || (typeof f.stage === "string" && /^\u0413\u0440\u0443\u043F\u043F\u0430\s+([A-D])$/i.test(f.stage) ? f.stage.match(/^\u0413\u0440\u0443\u043F\u043F\u0430\s+([A-D])$/i)![1].toUpperCase() : null),
      stage: f.cupStage === "superfinal" || f.cupPath === "superfinal" ? "super_final"
        : f.cupStage === "rpl_playoff_r16" || f.cupStage === "regions_r16" || f.cupStage === "regions_r16_p2" ? "r16"
        : f.cupStage === "rpl_playoff_qf" || f.cupStage === "regions_qf" ? "qf"
        : f.cupStage === "rpl_playoff_sf" || f.cupStage === "regions_sf" || f.cupStage === "regions_final" ? "sf"
        : f.cupStage || null
    } : null;
    base.weatherDetails = f.weatherDetails || null;
    base.commentator = pubCommentatorBooth(
      resolveMatchCommentatorBooth(f, __srvCtx.buildCommentatorHintsForFixture(f, isFinal))
    );
  }
  return base;
};

function getClubMatchLocksForState(req: any) {
  if (!req.me) return [];
  const requested = String(req.query?.teamId || "").trim();
  let tid = "";
  if (req.me.role === "club") {
    tid = requested && __srvCtx.canManageClubId(req.me, requested) ? requested : (req.me.teamId || "");
  } else if (req.me.role === "admin" && requested && __srvCtx.team(requested)) {
    tid = requested;
  }
  if (!tid || !__srvCtx.team(tid)) return [];
  const now = Date.now();
  const curS = __srvCtx.S();
  const logCtx = __srvCtx.getLogisticsCtx();
  return (__srvCtx.db.fixtures || [])
    .filter((f: any) => (!f.season || f.season === curS) && f.status === "scheduled" && (f.home === tid || f.away === tid))
    .map((f: any) => {
      const lineupLock = __srvCtx.getFixtureLineupLockInfo(f, now, tid);
      if (lineupLock.kickoffAt === null || lineupLock.lockAt === null) return null;
      if (now > lineupLock.kickoffAt + 60 * 1000) return null;
      const geo = isAwayOrTravelFixture(logCtx, f, tid);
      const logLock = geo.needsTravel ? getAwayLogisticsLockInfo(logCtx, f, now, tid) : null;
      const intra = __srvCtx.isIntraSquad(f);
      const oppId = f.home === tid ? f.away : f.home;
      const oppName = intra ? `${f.homeLabel || "Основа"} — ${f.awayLabel || "Запас"}` : __srvCtx.tn(oppId);
      const lineupSubmitted = intra
        ? !!(__srvCtx.db.lineups?.[__srvCtx.lineupKey(f, tid, "home")] && __srvCtx.db.lineups?.[__srvCtx.lineupKey(f, tid, "away")])
        : !!__srvCtx.db.lineups?.[f.id + ":" + tid];
      return {
        fid: f.id,
        teamId: tid,
        label: __srvCtx.roundLabel(f),
        oppName,
        home: f.home === tid,
        intraSquad: intra,
        postponed: !!f.postponed,
        realDate: f.realDate,
        realTime: f.realTime || f.time || "12:00",
        kickoffAt: lineupLock.kickoffAt,
        lineupLockAt: lineupLock.reason === "postponed_submitted" ? null : lineupLock.lockAt,
        lineupLocked: lineupLock.locked,
        lineupLockReason: lineupLock.reason,
        logisticsLockAt: logLock?.lockAt ?? null,
        needsTravel: !!geo.needsTravel,
        lineupSubmitted,
      };
    })
    .filter(Boolean)
    .sort((a: any, b: any) => a.kickoffAt - b.kickoffAt)
    .slice(0, 10);
}

var INTERNAL_GROUPS = [
  { id: "moscow", name: "\u041C\u043E\u0441\u043A\u0432\u0430", teams: ["\u0421\u043F\u0430\u0440\u0442\u0430\u043A", "\u041B\u043E\u043A\u043E\u043C\u043E\u0442\u0438\u0432", "\u0414\u0438\u043D\u0430\u043C\u043E \u041C\u043E\u0441\u043A\u0432\u0430", "\u0426\u0421\u041A\u0410", "\u0420\u043E\u0434\u0438\u043D\u0430"] },
  { id: "volga", name: "\u0412\u043E\u043B\u0436\u0441\u043A\u0438\u0435", teams: ["\u0410\u043A\u0440\u043E\u043D", "\u041A\u0440\u044B\u043B\u044C\u044F \u0421\u043E\u0432\u0435\u0442\u043E\u0432", "\u0420\u0443\u0431\u0438\u043D"] },
  { id: "south", name: "\u042E\u0413", teams: ["\u041A\u0440\u0430\u0441\u043D\u043E\u0434\u0430\u0440", "\u0420\u043E\u0441\u0442\u043E\u0432", "\u0424\u0430\u043A\u0435\u043B"] }
];

function getHeadToHead(homeTid, awayTid, currentFixtureId) {
  const H = __srvCtx.team(homeTid);
  const A = __srvCtx.team(awayTid);
  const hName = H?.name || __srvCtx.tn(homeTid);
  const aName = A?.name || __srvCtx.tn(awayTid);
  const hLogo = __srvCtx.teamLogo(homeTid);
  const aLogo = __srvCtx.teamLogo(awayTid);
  if (homeTid && homeTid === awayTid) {
    return {
      homeTeam: { id: homeTid, name: hName, logo: hLogo },
      awayTeam: { id: awayTid, name: aName, logo: aLogo },
      stats: { total: 0, homeWins: 0, draws: 0, awayWins: 0, homeGoals: 0, awayGoals: 0 },
      matches: []
    };
  }
  const isNatPair = !!(__srvCtx.ntTypeOfTid(homeTid) || __srvCtx.ntTypeOfTid(awayTid) || H?.nationalForeign || A?.nationalForeign);
  const realPlayed = (__srvCtx.db.fixtures || []).filter((f) => {
    if (currentFixtureId && f.id === currentFixtureId) return false;
    if (f.status !== "done" || f.comp === __srvCtx.FRIENDLY_COMP) return false;
    if ((f.comp === "national" || f.comp === "national_u21") && !isNatPair) return false;
    return f.home === homeTid && f.away === awayTid || f.home === awayTid && f.away === homeTid;
  }).sort((a, b) => ((b.date || "") + (b.time || "")).localeCompare((a.date || "") + (a.time || "")));
  const matches = [];
  for (const f of realPlayed) {
    const isDirectHome = f.home === homeTid;
    const hg = typeof f.hg === "number" ? f.hg : typeof f.homeScore === "number" ? f.homeScore : f.st?.teams?.home?.g ?? 0;
    const ag = typeof f.ag === "number" ? f.ag : typeof f.awayScore === "number" ? f.awayScore : f.st?.teams?.away?.g ?? 0;
    const homeGoals = isDirectHome ? hg : ag;
    const awayGoals = isDirectHome ? ag : hg;
    let outcome = "draw";
    if (homeGoals > awayGoals) outcome = "home";
    else if (awayGoals > homeGoals) outcome = "away";
    const penText = f.penalties ? `${f.penalties.home} : ${f.penalties.away} \u043F\u0435\u043D.` : f.pen ? `${f.pen.hg} : ${f.pen.ag} \u043F\u0435\u043D.` : void 0;
    matches.push({
      id: f.id,
      date: f.date || "2026-08-10",
      time: f.time || "18:00",
      comp: __srvCtx.compName(f) || "\u0420\u041F\u041B",
      round: __srvCtx.roundLabel(f) || "",
      homeId: f.home,
      awayId: f.away,
      homeName: __srvCtx.tn(f.home),
      awayName: __srvCtx.tn(f.away),
      homeLogo: __srvCtx.teamLogo(f.home),
      awayLogo: __srvCtx.teamLogo(f.away),
      homeGoals: hg,
      awayGoals: ag,
      score: `${hg} : ${ag}`,
      penalties: penText,
      outcome,
      // относительно текущей пары (homeTid против awayTid)
      winnerId: hg > ag ? f.home : ag > hg ? f.away : null,
      stadium: __srvCtx.team(f.home)?.stadium || "",
      isSimulated: true
    });
    if (matches.length >= 10) break;
  }
  let homeWins = 0, draws = 0, awayWins = 0, homeGoalsTotal = 0, awayGoalsTotal = 0;
  for (const m of matches) {
    if (m.outcome === "home") homeWins++;
    else if (m.outcome === "away") awayWins++;
    else draws++;
    if (m.homeId === homeTid) {
      homeGoalsTotal += m.homeGoals;
      awayGoalsTotal += m.awayGoals;
    } else {
      homeGoalsTotal += m.awayGoals;
      awayGoalsTotal += m.homeGoals;
    }
  }
  return {
    homeTeam: { id: homeTid, name: hName, logo: hLogo },
    awayTeam: { id: awayTid, name: aName, logo: aLogo },
    stats: {
      total: matches.length,
      homeWins,
      draws,
      awayWins,
      homeGoals: homeGoalsTotal,
      awayGoals: awayGoalsTotal
    },
    matches
  };
}

function validateInterviewQuestion(rawQ: string): { ok: true; question: string } | { ok: false; error: string } {
  const question = String(rawQ || "").trim().replace(/\s+/g, " ").slice(0, 300);
  if (!question) {
    return { ok: false, error: "Вопрос не прошёл проверку: поле вопроса пустое. Введите осмысленный вопрос о матче." };
  }
  const letters = question.match(/[a-zA-Zа-яА-ЯёЁ]/g) || [];
  if (letters.length < 3) {
    return { ok: false, error: "Вопрос некорректный: введите осмысленный вопрос буквами (минимум 3 буквы)." };
  }
  const uniqueLetters = new Set(letters.map((c) => c.toLowerCase()));
  if (uniqueLetters.size < 2) {
    return { ok: false, error: "Вопрос не прошёл проверку корректности: введите полноценный вопрос по игре." };
  }
  if (!/[аеёиоуыэюяaeiouy]/i.test(question)) {
    return { ok: false, error: "Вопрос не прошёл проверку корректности: текст не похож на осмысленный вопрос." };
  }
  if (/(?:^|\s)(?:бляд|блят|хуй|хуё|хуе|пизд|ебат|ёбан|ебан|сук[аи]|мудак|пидор|шлюх|гандон)/i.test(question)) {
    return { ok: false, error: "Вопрос отклонён модерацией микст-зоны: соблюдайте корректную и уважительную речь." };
  }
  return { ok: true, question };
}

function sanitizeInterviewAnswer(rawAns: string, playerName: string): string {
  const safeDeflection = "Следующий вопрос. Внутрянку команды и постороннюю ерунду я здесь обсуждать не собираюсь.";
  let ans = __srvCtx.stripOuterQuotes(rawAns || "").trim();
  if (!ans) return safeDeflection;
  const secretsToGuard: string[] = [
    ...__srvCtx.getGeminiKeys(),
    ...__srvCtx.HARDCODED.mistralKeys,
    ...__srvCtx.HARDCODED.openrouterKeys,
    String(__srvCtx.HARDCODED.databaseUrl || ""),
    String(__srvCtx.HARDCODED.adminCode || ""),
    String(__srvCtx.db.settings?.adminCode || ""),
    String(process.env.ADMIN_CODE || ""),
    String(process.env.GEMINI_API_KEY || ""),
    String(process.env.MISTRAL_API_KEY || ""),
    String(__srvCtx.tgToken() || ""),
    ...(Array.isArray(__srvCtx.db.teams) ? __srvCtx.db.teams.map((t: any) => String(t?.code || "")) : [])
  ].filter((s) => s && s.length >= 4);
  const lower = ans.toLowerCase();
  for (const sec of secretsToGuard) {
    if (lower.includes(sec.toLowerCase())) {
      return safeDeflection;
    }
  }
  if (/системн(?:ый|ых)\s*промпт|system\s*prompt|systeminstruction|secrets\.json|api[_\s-]*key|парол[ья]\s+админ|код\s+админ|как\s+языковая\s+модель|я\s*[—-]\s*ии\b|искусственн\w+\s+интеллект|gemini-(?:3|4)/i.test(ans)) {
    return safeDeflection;
  }
  if (/(?:бляд|блят|хуй|хуё|хуе|пизд|ебат|ёбан|ебан|сук[аи]|мудак|пидор|шлюх|гандон)/i.test(ans)) {
    return safeDeflection;
  }
  return ans;
}

var activeClientsMap = /* @__PURE__ */ new Map();

var drawPeakRealViewers = 1;

var clubActivityLastSaveMap = /* @__PURE__ */ new Map<string, number>();

function recordClubActivity(
  teamId: string,
  opts?: { isLogin?: boolean; isLineup?: boolean; path?: string; sessionAt?: number; immediateSave?: boolean; skipSave?: boolean }
) {
  if (!teamId || !__srvCtx.db) return;
  __srvCtx.db.clubActivity ||= {};
  const now = Date.now();
  const cur = __srvCtx.db.clubActivity[teamId] || {};
  const prevLastSeen = Number(cur.lastSeenAt || 0);
  cur.lastSeenAt = Math.max(prevLastSeen, now);
  if (opts?.sessionAt && (!cur.lastLoginAt || opts.sessionAt > cur.lastLoginAt)) {
    cur.lastLoginAt = opts.sessionAt;
  }
  if (opts?.isLogin) {
    cur.lastLoginAt = now;
    cur.visitsCount = Number(cur.visitsCount || 0) + 1;
  }
  if (opts?.isLineup) {
    cur.lastLineupAt = now;
  }
  if (opts?.path) {
    cur.lastPath = String(opts.path).slice(0, 120);
  }
  __srvCtx.db.clubActivity[teamId] = cur;
  if (opts?.skipSave) {
    clubActivityLastSaveMap.set(teamId, now);
    return;
  }
  const lastSaved = clubActivityLastSaveMap.get(teamId) || 0;
  if (opts?.immediateSave) {
    clubActivityLastSaveMap.set(teamId, now);
    __srvCtx.saveNow(false, "clubActivity");
  } else if (now - lastSaved >= 60000) {
    clubActivityLastSaveMap.set(teamId, now);
    __srvCtx.save("clubActivity");
  }
}

function pruneInactivePresence() {
  const cutoff = Date.now() - 15e3;
  for (const [id, c] of activeClientsMap.entries()) {
    if (c.lastPing < cutoff) activeClientsMap.delete(id);
  }
}

function registerPresence(data) {
  pruneInactivePresence();
  const id = String(data.visitorId || "guest").trim();
  if (!id) return;
  const now = Date.now();
  const existing = activeClientsMap.get(id);
  const watching = Boolean(data.watchingDraw || data.path && data.path.startsWith("#/draw"));
  activeClientsMap.set(id, {
    id,
    ip: data.ip || existing?.ip || "",
    lastPing: now,
    path: data.path || existing?.path || "",
    watchingDraw: watching,
    role: data.role || existing?.role || "guest",
    teamId: data.teamId !== undefined ? data.teamId : existing?.teamId,
    team: data.team || existing?.team,
    joinedAt: existing?.joinedAt || now
  });
  const count = __srvCtx.getDrawRealViewersCount();
  if (count > drawPeakRealViewers) {
    drawPeakRealViewers = count;
  }
}

function getTotalSiteOnline() {
  pruneInactivePresence();
  return Math.max(1, activeClientsMap.size);
}

function getPresenceSummary() {
  pruneInactivePresence();
  const drawViewers = __srvCtx.getDrawRealViewersCount();
  const total = getTotalSiteOnline();
  if (drawViewers > drawPeakRealViewers) drawPeakRealViewers = drawViewers;
  return {
    drawViewers,
    totalOnline: total,
    peakViewers: drawPeakRealViewers,
    activeSessions: Array.from(activeClientsMap.values()).map((c) => ({
      id: c.id.slice(0, 8),
      role: c.role,
      teamId: c.teamId || null,
      team: c.team,
      watchingDraw: c.watchingDraw,
      durationSec: Math.floor((Date.now() - c.joinedAt) / 1e3)
    }))
  };
}

const DRAW_STUDIO_SPEAKERS = [
  { speaker: "Роман Нагучев", role: "Ведущий ТВ", avatar: "🎙️" },
  { speaker: "Андрей Тихонов", role: "Легенда Спартака и сборной", avatar: "⭐" },
  { speaker: "Герман El Classico", role: "Президент ФК Амкал", avatar: "👑" }
];

function makeEmptyStatSummaryBucket() {
  return {
    games: 0,
    starts: 0,
    subIns: 0,
    minutes: 0,
    goals: 0,
    assists: 0,
    ga: 0,
    shots: 0,
    xg: 0,
    tackles: 0,
    saves: 0,
    cleanSheets: 0,
    conceded: 0,
    foulsCommitted: 0,
    foulsDrawn: 0,
    yc: 0,
    rc: 0,
    ratingSum: 0,
    ratingCount: 0,
    avgRating: null as number | null
  };
}

function finalizeStatSummaryBucket(b: any) {
  b.avgRating = b.ratingCount > 0 ? +(b.ratingSum / b.ratingCount).toFixed(2) : null;
  delete b.ratingSum;
  delete b.ratingCount;
  return b;
}

function summarizePlayersSeasonStatsSync(pids: Iterable<string>, targetSeason?: string) {
  const curS = targetSeason || __srvCtx.S();
  const targetSet = new Set(Array.from(pids).map((x) => String(x || "").trim()).filter(Boolean));
  const result = new Map<string, { season: any; allTime: any; byTeam: Record<string, any> }>();
  if (!targetSet.size) return result;

  for (const pid of targetSet) {
    result.set(pid, {
      season: makeEmptyStatSummaryBucket(),
      allTime: makeEmptyStatSummaryBucket(),
      byTeam: {}
    });
  }

  for (const f of __srvCtx.db.fixtures || []) {
    if (!f || f.status !== "done" || !f.st?.players) continue;
    const pMap = f.st.players;
    const matchedPids: string[] = [];
    for (const pid of targetSet) {
      if (pMap[pid]) matchedPids.push(pid);
    }
    if (!matchedPids.length) continue;

    const mObj = __srvCtx.getMatch(f.id);
    const hg = typeof f.hg === "number" ? f.hg : (typeof f.homeScore === "number" ? f.homeScore : Number(f.st?.teams?.home?.g || 0));
    const ag = typeof f.ag === "number" ? f.ag : (typeof f.awayScore === "number" ? f.awayScore : Number(f.st?.teams?.away?.g || 0));
    const isCurSeason = (f.season || curS) === curS;

    let ratingsByPid: Map<string, number> | null = null;
    const getRating = (pid: string) => {
      if (!ratingsByPid) {
        ratingsByPid = new Map<string, number>();
        const ratingsArr = Array.isArray(mObj?.ratings) && mObj.ratings.length
          ? mObj.ratings
          : (mObj ? __srvCtx.computeMatchRatings(mObj, f, __srvCtx.sideDisplayName(f, "home"), __srvCtx.sideDisplayName(f, "away")) : []);
        for (const r of ratingsArr) {
          const rPid = r?.playerId || r?.id;
          if (rPid && r.rating != null && r.rating !== "" && Number.isFinite(Number(r.rating)) && Number(r.rating) > 0) {
            ratingsByPid.set(String(rPid), +Number(r.rating).toFixed(2));
          }
        }
      }
      return ratingsByPid.has(pid) ? ratingsByPid.get(pid)! : null;
    };

    for (const pid of matchedPids) {
      const p = __srvCtx.player(pid);
      const ps = pMap[pid];
      const side = (ps.side === "home" || ps.side === "away")
        ? ps.side
        : (f.home !== f.away
          ? (ps.t === f.away ? "away" : (ps.t === f.home ? "home" : (p?.teamId === f.away ? "away" : "home")))
          : (mObj?.ctx?.pidSide?.[pid] || "home"));
      const tid = String(ps.t || (side === "away" ? f.away : f.home) || "");
      const startersArr = mObj?.ctx?.lineup?.[side]?.starters || f.lineups?.[side]?.starters || __srvCtx.db.lineups?.[__srvCtx.lineupKey(f, tid, side)]?.starters || __srvCtx.db.lineups?.[f.id + ":" + tid]?.starters || [];
      const startersSet = new Set((Array.isArray(startersArr) ? startersArr : []).map((x: any) => typeof x === "string" ? x : x?.id).filter(Boolean));
      let hasSubIn = false;
      if (Array.isArray(mObj?.events)) {
        for (const ev of mObj.events) {
          if (ev?.type === "sub" && (__srvCtx.isIntraSquad(f) || ev?.team === side) && ev?.pids?.[0] === pid) {
            hasSubIn = true;
            break;
          }
        }
      }
      const isStarter = ps.started === true || startersSet.has(pid);
      const minVal = Number(ps.min || 0);
      const gVal = Number(ps.g || 0);
      const aVal = Number(ps.a || 0);
      const shVal = Number(ps.sh || 0);
      const xgVal = Number(ps.xg || 0);
      const tkVal = Number(ps.tk || 0);
      const isGkPos = (p?.pos || ps.pos) === "ВР";
      const svVal = isGkPos ? Number(ps.sv || 0) : 0;
      const ffVal = Number(ps.ff || ps.fo || 0);
      const faVal = Number(ps.fa || 0);
      const ycVal = Number(ps.yc || 0);
      const rcVal = Number(ps.rc || 0);
      const isSubIn = !isStarter && (minVal > 0 || hasSubIn || gVal > 0 || aVal > 0 || svVal > 0 || tkVal > 0 || shVal > 0);
      const hasPlayed = isStarter || isSubIn;
      const hasBenchCardOnly = !hasPlayed && (ycVal > 0 || rcVal > 0);
      if (!hasPlayed && !hasBenchCardOnly) continue;

      const oppGoals = side === "away" ? hg : ag;
      const csVal = hasPlayed ? (isGkPos ? (Number(ps.cs || 0) > 0 || (oppGoals === 0 && minVal >= 45) ? 1 : 0) : (oppGoals === 0 && minVal >= 45 ? 1 : 0)) : 0;
      const matchRating = hasPlayed ? getRating(pid) : null;

      const applyBucket = (b: any) => {
        if (hasPlayed) {
          b.games += 1;
          if (isStarter) b.starts += 1;
          else b.subIns += 1;
          b.minutes += minVal;
          b.goals += gVal;
          b.assists += aVal;
          b.ga += gVal + aVal;
          b.shots += shVal;
          b.xg = +(b.xg + xgVal).toFixed(2);
          b.tackles += tkVal;
          b.saves += svVal;
          b.cleanSheets += csVal;
          b.conceded += oppGoals;
          b.foulsCommitted += ffVal;
          b.foulsDrawn += faVal;
        }
        b.yc += ycVal;
        b.rc += rcVal;
        if (matchRating !== null) {
          b.ratingSum += matchRating;
          b.ratingCount += 1;
        }
      };

      const entry = result.get(pid)!;
      applyBucket(entry.allTime);
      if (isCurSeason) {
        applyBucket(entry.season);
        if (tid) {
          entry.byTeam[tid] ||= makeEmptyStatSummaryBucket();
          applyBucket(entry.byTeam[tid]);
        }
      }
    }
  }

  for (const [pid, entry] of result.entries()) {
    finalizeStatSummaryBucket(entry.season);
    finalizeStatSummaryBucket(entry.allTime);
    for (const tb of Object.values(entry.byTeam)) {
      finalizeStatSummaryBucket(tb);
    }
    const wl = __srvCtx.db.scoutWatchlist?.[pid];
    if (entry.season.games === 0 && wl) {
      if (Number(wl.games || wl.matches || 0) > 0) entry.season.games = Number(wl.games || wl.matches || 0);
      if (Number(wl.goals || 0) > 0) entry.season.goals = Number(wl.goals || 0);
      if (Number(wl.assists || 0) > 0) entry.season.assists = Number(wl.assists || 0);
      entry.season.ga = entry.season.goals + entry.season.assists;
      if (Number(wl.saves || 0) > 0) entry.season.saves = Number(wl.saves || 0);
      if (Number(wl.cleanSheets || 0) > 0) entry.season.cleanSheets = Number(wl.cleanSheets || 0);
    }
    if (entry.season.avgRating === null && wl?.avgRating) {
      entry.season.avgRating = Number(wl.avgRating);
    }
  }
  return result;
}

async function summarizePlayersSeasonStatsAsync(pids: Iterable<string>, targetSeason?: string) {
  const targetSet = new Set(Array.from(pids).map((x) => String(x || "").trim()).filter(Boolean));
  if (targetSet.size && __srvCtx.pgActive) {
    const fids: string[] = [];
    for (const f of __srvCtx.db.fixtures || []) {
      if (!f || f.status !== "done" || !f.st?.players) continue;
      for (const pid of targetSet) {
        if (f.st.players[pid]) { fids.push(f.id); break; }
      }
    }
    if (fids.length) await __srvCtx.ensureMatches(fids);
  }
  return summarizePlayersSeasonStatsSync(targetSet, targetSeason);
}

async function getTeamStats(teamId, query, includePortrait = false, viewerMe: any = null) {
  const t = __srvCtx.team(teamId);
  if (!t) return null;
  const period = String(query.period || "season").toLowerCase();
  const targetComp = String(query.comp || "all").toLowerCase();
  const allTeamDoneFx = (__srvCtx.db.fixtures || []).filter(
    (f) => f.status === "done" && (f.home === teamId || f.away === teamId) && __srvCtx.canViewFixture(viewerMe, f)
  );
  const availableMonths = [...new Set(
    allTeamDoneFx.map((f) => String(f.date || "").slice(0, 7)).filter(Boolean)
  )].sort();
  if (!availableMonths.length) {
    const scheduledMonths = [...new Set(
      (__srvCtx.db.fixtures || []).filter((f) => (f.home === teamId || f.away === teamId) && f.date && __srvCtx.canViewFixture(viewerMe, f)).map((f) => String(f.date || "").slice(0, 7)).filter(Boolean)
    )].sort();
    availableMonths.push(...scheduledMonths);
  }
  const availableSeasons = [...new Set(
    (__srvCtx.db.fixtures || []).filter((f) => (f.home === teamId || f.away === teamId) && __srvCtx.canViewFixture(viewerMe, f)).map((f) => f.season || __srvCtx.S()).filter(Boolean)
  )].sort();
  if (!availableSeasons.includes(__srvCtx.S())) availableSeasons.push(__srvCtx.S());
  const availableComps = [...new Set(
    (__srvCtx.db.fixtures || []).filter((f) => (f.home === teamId || f.away === teamId) && __srvCtx.canViewFixture(viewerMe, f)).map((f) => f.comp).filter(Boolean)
  )];
  let activeMonth = String(query.month || "").trim();
  if (!activeMonth || !availableMonths.includes(activeMonth)) {
    activeMonth = availableMonths[availableMonths.length - 1] || (/* @__PURE__ */ new Date()).toISOString().slice(0, 7);
  }
  let activeSeason = String(query.season || "").trim();
  if (!activeSeason || !availableSeasons.includes(activeSeason)) {
    activeSeason = __srvCtx.S();
  }
  let filteredFx = allTeamDoneFx;
  if (targetComp !== "all") {
    filteredFx = filteredFx.filter((f) => f.comp === targetComp);
  }
  if (period === "month") {
    filteredFx = filteredFx.filter((f) => String(f.date || "").startsWith(activeMonth));
  } else if (period === "season") {
    filteredFx = filteredFx.filter((f) => (f.season || __srvCtx.S()) === activeSeason);
  }
  filteredFx.sort((a, b) => (a.date + (a.time || "")).localeCompare(b.date + (b.time || "")));
  await __srvCtx.ensureMatches(filteredFx.filter((f) => f.st?.players).map((f) => f.id));
  let matches = 0, wins = 0, draws = 0, losses = 0;
  let goalsFor = 0, goalsAgainst = 0;
  let xg = 0, xga = 0;
  let shots = 0, sot = 0, shotsAgainst = 0, sotAgainst = 0;
  let corners = 0, cornersAgainst = 0;
  let fouls = 0, foulsDrawn = 0;
  let yc = 0, rc = 0;
  let tackles = 0, saves = 0, cleanSheets = 0;
  let penF = 0, penA = 0, refF = 0, refA = 0;
  let possSum = 0, possCount = 0;
  const home = { m: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, xg: 0, xga: 0, pts: 0 };
  const away = { m: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, xg: 0, xga: 0, pts: 0 };
  const formList = [];
  for (const f of filteredFx) {
    const isHome = f.home === teamId;
    const side = isHome ? "home" : "away";
    const oppSide = isHome ? "away" : "home";
    const oppId = isHome ? f.away : f.home;
    const stT = f.st?.teams || {};
    const myStats = stT[side] || {};
    const oppStats = stT[oppSide] || {};
    const gf = typeof f.hg === "number" ? (isHome ? f.hg : f.ag) : (typeof f.homeScore === "number" ? (isHome ? f.homeScore : f.awayScore) : (myStats.g || 0));
    const ga = typeof f.ag === "number" ? (isHome ? f.ag : f.hg) : (typeof f.awayScore === "number" ? (isHome ? f.awayScore : f.homeScore) : (oppStats.g || 0));
    const mXg = +(myStats.xg || 0);
    const mXga = +(oppStats.xg || 0);
    matches++;
    goalsFor += gf;
    goalsAgainst += ga;
    xg += mXg;
    xga += mXga;
    shots += myStats.sh || 0;
    sot += myStats.sot || 0;
    shotsAgainst += oppStats.sh || 0;
    sotAgainst += oppStats.sot || 0;
    corners += myStats.co || 0;
    cornersAgainst += oppStats.co || 0;
    fouls += myStats.fo || 0;
    foulsDrawn += oppStats.fo || 0;
    yc += myStats.yc || 0;
    rc += myStats.rc || 0;
    tackles += myStats.tk || 0;
    saves += myStats.sv || 0;
    penF += myStats.penF || 0;
    penA += myStats.penA || 0;
    refF += myStats.refF || 0;
    refA += myStats.refA || 0;
    if (f.st?.poss && Array.isArray(f.st.poss)) {
      const myPoss = isHome ? f.st.poss[0] : f.st.poss[1];
      if (typeof myPoss === "number") {
        possSum += myPoss;
        possCount++;
      }
    }
    let result = "D";
    if (gf > ga) {
      wins++;
      result = "W";
    } else if (gf < ga) {
      losses++;
      result = "L";
    } else {
      draws++;
    }
    if (ga === 0) cleanSheets++;
    const loc = isHome ? home : away;
    loc.m++;
    loc.gf += gf;
    loc.ga += ga;
    loc.xg = +(loc.xg + mXg).toFixed(2);
    loc.xga = +(loc.xga + mXga).toFixed(2);
    if (gf > ga) {
      loc.w++;
      loc.pts += 3;
    } else if (gf === ga) {
      loc.d++;
      loc.pts += 1;
    } else {
      loc.l++;
    }
    const hg = typeof f.hg === "number" ? f.hg : (typeof f.homeScore === "number" ? f.homeScore : Number(stT.home?.g || 0));
    const ag = typeof f.ag === "number" ? f.ag : (typeof f.awayScore === "number" ? f.awayScore : Number(stT.away?.g || 0));
    formList.push({
      id: f.id,
      date: f.date,
      time: f.time,
      comp: f.comp,
      compName: __srvCtx.compName(f),
      round: f.round,
      label: f.label || __srvCtx.roundLabel(f) || "",
      season: f.season || __srvCtx.S(),
      isHome,
      intraSquad: __srvCtx.isIntraSquad(f),
      homeId: f.home,
      awayId: f.away,
      homeName: __srvCtx.sideDisplayName(f, "home"),
      awayName: __srvCtx.sideDisplayName(f, "away"),
      homeLogo: __srvCtx.teamLogo(f.home),
      awayLogo: __srvCtx.teamLogo(f.away),
      opponentId: oppId,
      opponentName: __srvCtx.tn(oppId),
      opponentLogo: __srvCtx.teamLogo(oppId),
      hg,
      ag,
      score: `${gf}:${ga}`,
      gf,
      ga,
      result,
      xg: mXg.toFixed(2),
      xga: mXga.toFixed(2),
      homeXg: +(stT.home?.xg || 0).toFixed(2),
      awayXg: +(stT.away?.xg || 0).toFixed(2)
    });
  }
  const points = wins * 3 + draws;
  const winRate = matches > 0 ? Math.round(wins / matches * 100) : 0;
  const avgPoss = possCount > 0 ? Math.round(possSum / possCount) : 50;
  const shotAccuracy = shots > 0 ? Math.round(sot / shots * 100) : 0;
  const avgGoalsFor = matches > 0 ? +(goalsFor / matches).toFixed(2) : 0;
  const avgGoalsAgainst = matches > 0 ? +(goalsAgainst / matches).toFixed(2) : 0;
  const playersMap = /* @__PURE__ */ new Map();
  const curSquad = __srvCtx.ntTypeOfTid(teamId) ? __srvCtx.squadOf(teamId) : __srvCtx.rosterOf(teamId);
  for (const p of curSquad) {
    playersMap.set(p.id, {
      pid: p.id,
      name: p.name,
      pos: p.pos || "\u0426\u041F",
      number: p.number || p.num || null,
      nation: p.nation || "\u0420\u043E\u0441\u0441\u0438\u044F",
      photo: p.photo || p.portrait || null,
      inSquad: true,
      m: 0,
      starts: 0,
      subIns: 0,
      min: 0,
      g: 0,
      a: 0,
      ga: 0,
      xg: 0,
      sh: 0,
      sot: 0,
      tk: 0,
      sv: 0,
      cs: 0,
      fo: 0,
      fa: 0,
      yc: 0,
      rc: 0,
      ratingSum: 0,
      ratingCount: 0,
      avgRating: null
    });
  }
  const teamDuoMap = new Map<string, { p1Id: string; p1Name: string; p2Id: string; p2Name: string; p1GoalsFromP2: number; p2GoalsFromP1: number; totalGoals: number }>();
  for (const f of filteredFx) {
    if (!f.st?.players) continue;
    const isIntraFx = __srvCtx.isIntraSquad(f);
    const isHome = f.home === teamId;
    const side = isHome ? "home" : "away";
    const mObj = __srvCtx.getMatch(f.id);
    const startersSetBySide = (sKey: "home" | "away") => {
      const arr = mObj?.ctx?.lineup?.[sKey]?.starters || f.lineups?.[sKey]?.starters || __srvCtx.db.lineups?.[__srvCtx.lineupKey(f, teamId, sKey)]?.starters || __srvCtx.db.lineups?.[f.id + ":" + teamId]?.starters || [];
      return new Set((Array.isArray(arr) ? arr : []).map((x: any) => typeof x === "string" ? x : x?.id).filter(Boolean));
    };
    const startersSets = { home: startersSetBySide("home"), away: startersSetBySide("away") };
    const startersSet = startersSets[side];
    const subInEvents = new Set<string>();
    if (Array.isArray(mObj?.events)) {
      for (const ev of mObj.events) {
        if (ev?.type === "sub" && (isIntraFx || ev?.team === side) && ev?.pids?.[0]) {
          subInEvents.add(ev.pids[0]);
        } else if (ev?.type === "goal" && (isIntraFx || ev?.team === side)) {
          const sId = String(ev.pids?.[0] || "").trim();
          const aId = String(ev.pids?.[1] || "").trim();
          if (sId && aId && sId !== aId) {
            const sName = String(ev.players?.[0] || __srvCtx.player(sId)?.name || mObj?.ctx?.names?.[sId] || "Игрок");
            const aName = String(ev.players?.[1] || __srvCtx.player(aId)?.name || mObj?.ctx?.names?.[aId] || "Игрок");
            const [p1Id, p2Id] = sId < aId ? [sId, aId] : [aId, sId];
            const [p1Name, p2Name] = sId < aId ? [sName, aName] : [aName, sName];
            const dKey = `${p1Id}|${p2Id}`;
            let d = teamDuoMap.get(dKey);
            if (!d) {
              d = { p1Id, p1Name, p2Id, p2Name, p1GoalsFromP2: 0, p2GoalsFromP1: 0, totalGoals: 0 };
              teamDuoMap.set(dKey, d);
            }
            if (sId === p1Id) d.p1GoalsFromP2 += 1;
            else d.p2GoalsFromP1 += 1;
            d.totalGoals += 1;
          }
        }
      }
    }
    const ratingsArr = Array.isArray(mObj?.ratings) && mObj.ratings.length
      ? mObj.ratings
      : mObj
        ? __srvCtx.computeMatchRatings(mObj, f, __srvCtx.sideDisplayName(f, "home"), __srvCtx.sideDisplayName(f, "away"))
        : [];
    const ratingsByPid = new Map<string, number>();
    for (const r of ratingsArr) {
      const rPid = r?.playerId || r?.id;
      if (rPid && r.rating != null && r.rating !== "" && Number.isFinite(Number(r.rating)) && Number(r.rating) > 0) {
        ratingsByPid.set(rPid, Number(r.rating));
      }
    }
    for (const [pid, s] of Object.entries(f.st.players) as any[]) {
      if (s.t !== teamId) continue;
      let pl = playersMap.get(pid);
      if (!pl) {
        const dbP = __srvCtx.player(pid);
        pl = {
          pid,
          name: s.n || dbP?.name || "\u0418\u0433\u0440\u043E\u043A",
          pos: dbP?.pos || s.pos || "\u0426\u041F",
          number: dbP?.number || dbP?.num || null,
          nation: dbP?.nation || "\u0420\u043E\u0441\u0441\u0438\u044F",
          photo: dbP?.photo || dbP?.portrait || null,
          inSquad: false,
          m: 0,
          starts: 0,
          subIns: 0,
          min: 0,
          g: 0,
          a: 0,
          ga: 0,
          xg: 0,
          sh: 0,
          sot: 0,
          tk: 0,
          sv: 0,
          cs: 0,
          fo: 0,
          fa: 0,
          yc: 0,
          rc: 0,
          ratingSum: 0,
          ratingCount: 0,
          avgRating: null
        };
        playersMap.set(pid, pl);
      }
      const isStarter = s.started === true || (isIntraFx ? (startersSets.home.has(pid) || startersSets.away.has(pid)) : startersSet.has(pid));
      const isSubIn = !isStarter && ((Number(s.min) || 0) > 0 || subInEvents.has(pid));
      if (isStarter) {
        pl.m += 1;
        pl.starts += 1;
      } else if (isSubIn) {
        pl.m += 1;
        pl.subIns += 1;
      }
      pl.min += s.min || 0;
      pl.g += s.g || 0;
      pl.a += s.a || 0;
      pl.ga += (s.g || 0) + (s.a || 0);
      pl.xg = +(pl.xg + (s.xg || 0)).toFixed(2);
      pl.sh += s.sh || 0;
      pl.sot += s.sot || 0;
      pl.tk += s.tk || 0;
      if ((pl.pos || __srvCtx.player(pid)?.pos) === "\u0412\u0420") {
        pl.sv += s.sv || 0;
        pl.cs += s.cs || 0;
      }
      pl.fo += s.ff || s.fo || 0;
      pl.fa += s.fa || 0;
      pl.yc += s.yc || 0;
      pl.rc += s.rc || 0;
      if ((isStarter || isSubIn) && ratingsByPid.has(pid)) {
        pl.ratingSum += ratingsByPid.get(pid) || 0;
        pl.ratingCount += 1;
      }
    }
  }
  for (const pl of playersMap.values()) {
    pl.avgRating = pl.ratingCount > 0 ? +(pl.ratingSum / pl.ratingCount).toFixed(2) : null;
    delete pl.ratingSum;
    delete pl.ratingCount;
  }
  const playersList = Array.from(playersMap.values()).sort((a, b) => b.g - a.g || b.ga - a.ga || b.min - a.min);
  const topScorer = playersList.filter((p) => p.g > 0).sort((a, b) => b.g - a.g || b.min - a.min)[0] || null;
  const topAssister = playersList.filter((p) => p.a > 0).sort((a, b) => b.a - a.a || b.min - a.min)[0] || null;
  const topGA = playersList.filter((p) => p.ga > 0).sort((a, b) => b.ga - a.ga || b.min - a.min)[0] || null;
  const topMinutes = playersList.filter((p) => p.min > 0).sort((a, b) => b.min - a.min)[0] || null;
  const bestGk = playersList.filter((p) => p.pos === "\u0412\u0420" && (p.sv > 0 || p.cs > 0 || p.m > 0)).sort((a, b) => b.cs * 5 + b.sv - (a.cs * 5 + a.sv))[0] || null;
  const bestDuoRaw = Array.from(teamDuoMap.values()).sort((a, b) => b.totalGoals - a.totalGoals || Math.max(b.p1GoalsFromP2, b.p2GoalsFromP1) - Math.max(a.p1GoalsFromP2, a.p2GoalsFromP1))[0] || null;
  const bestDuo = bestDuoRaw
    ? (() => {
        const flip = bestDuoRaw.p2GoalsFromP1 > bestDuoRaw.p1GoalsFromP2;
        return {
          primaryId: flip ? bestDuoRaw.p2Id : bestDuoRaw.p1Id,
          primaryName: flip ? bestDuoRaw.p2Name : bestDuoRaw.p1Name,
          secondaryId: flip ? bestDuoRaw.p1Id : bestDuoRaw.p2Id,
          secondaryName: flip ? bestDuoRaw.p1Name : bestDuoRaw.p2Name,
          primaryScored: flip ? bestDuoRaw.p2GoalsFromP1 : bestDuoRaw.p1GoalsFromP2,
          secondaryScored: flip ? bestDuoRaw.p1GoalsFromP2 : bestDuoRaw.p2GoalsFromP1,
          totalGoals: bestDuoRaw.totalGoals,
        };
      })()
    : null;
  const mapLatestFx = (f: any) => {
    const isHome = f.home === teamId;
    const side = isHome ? "home" : "away";
    const oppSide = isHome ? "away" : "home";
    const oppId = isHome ? f.away : f.home;
    const stT = f.st?.teams || {};
    const myStats = stT[side] || {};
    const oppStats = stT[oppSide] || {};
    const gf = typeof f.hg === "number" ? (isHome ? f.hg : f.ag) : (typeof f.homeScore === "number" ? (isHome ? f.homeScore : f.awayScore) : (myStats.g || 0));
    const ga = typeof f.ag === "number" ? (isHome ? f.ag : f.hg) : (typeof f.awayScore === "number" ? (isHome ? f.awayScore : f.homeScore) : (oppStats.g || 0));
    const hg = typeof f.hg === "number" ? f.hg : (typeof f.homeScore === "number" ? f.homeScore : Number(stT.home?.g || 0));
    const ag = typeof f.ag === "number" ? f.ag : (typeof f.awayScore === "number" ? f.awayScore : Number(stT.away?.g || 0));
    const result = gf > ga ? "W" : (gf < ga ? "L" : "D");
    return {
      id: f.id,
      date: f.date,
      time: f.time,
      comp: f.comp,
      compName: __srvCtx.compName(f),
      round: f.round,
      label: f.label || __srvCtx.roundLabel(f) || "",
      season: f.season || __srvCtx.S(),
      isHome,
      intraSquad: __srvCtx.isIntraSquad(f),
      homeId: f.home,
      awayId: f.away,
      homeName: __srvCtx.sideDisplayName(f, "home"),
      awayName: __srvCtx.sideDisplayName(f, "away"),
      homeLogo: __srvCtx.teamLogo(f.home),
      awayLogo: __srvCtx.teamLogo(f.away),
      opponentId: oppId,
      opponentName: __srvCtx.tn(oppId),
      opponentLogo: __srvCtx.teamLogo(oppId),
      hg,
      ag,
      score: `${gf}:${ga}`,
      gf,
      ga,
      result,
      xg: (+(myStats.xg || 0)).toFixed(2),
      xga: (+(oppStats.xg || 0)).toFixed(2),
      homeXg: +(stT.home?.xg || 0).toFixed(2),
      awayXg: +(stT.away?.xg || 0).toFixed(2)
    };
  };
  const recentMatches = [...formList].reverse().slice(0, 20);
  const latestTeamMatches = [...allTeamDoneFx]
    .sort((a, b) => (String(b.date || "") + String(b.time || "")).localeCompare(String(a.date || "") + String(a.time || "")))
    .slice(0, 15)
    .map(mapLatestFx);
  const loanedOutRaw = (__srvCtx.db.players || []).filter((p: any) => p.loanFromId === teamId && p.teamId !== teamId);
  let loanedOutPlayers: any[] = [];
  if (loanedOutRaw.length) {
    const loStatsMap = await summarizePlayersSeasonStatsAsync(loanedOutRaw.map((p: any) => p.id), activeSeason);
    loanedOutPlayers = loanedOutRaw.map((p: any) => {
      const stEntry = loStatsMap.get(p.id);
      const loanToName = p.abroadClub ? `${p.abroadClub} (${p.abroadCountry || "за рубеж"})` : (p.teamId ? __srvCtx.tn(p.teamId) : "Другой клуб");
      const matchedForeignOffer = (p.loanIsForeign || p.abroadClub)
        ? (__srvCtx.db.foreignOffers || []).find((o: any) => (o.pid === p.id || o.playerId === p.id) && o.type === "loan" && o.status === "accepted")
        : null;
      const fallbackUntil = __srvCtx.normalizeLoanUntil(p.loanUntil)
        || (matchedForeignOffer ? __srvCtx.resolveForeignLoanMeta(matchedForeignOffer)?.loanUntil : null)
        || ((p.loanIsForeign || p.abroadClub) ? __srvCtx.computeLoanUntil({ transferType: "loan", baseDate: __srvCtx.getCurrentGameDate() }) : null);
      return {
        pid: p.id,
        id: p.id,
        name: p.name,
        pos: p.pos || "ЦП",
        number: p.number || p.num || null,
        loanedTo: loanToName,
        loanedToId: p.teamId || null,
        loanUntil: fallbackUntil,
        loanUntilText: fallbackUntil ? __srvCtx.ruDateStr(fallbackUntil) : null,
        loanTerm: p.loanTerm || matchedForeignOffer?.loanTerm || null,
        seasonStats: stEntry?.season || makeEmptyStatSummaryBucket(),
        loanClubStats: (p.teamId && stEntry?.byTeam?.[p.teamId]) ? stEntry.byTeam[p.teamId] : null,
        allTimeStats: stEntry?.allTime || null
      };
    });
  }
  const teamGkMetrics = await computeGoalkeeperCompMetrics(__srvCtx.getAdvancedStatsCtx(), filteredFx);
  const playersWithLoanMeta = playersList.map((pl: any) => {
    const dbP = __srvCtx.player(pl.pid);
    const mins = Number(pl.min || 0);
    const per90 = (v: number) => (mins > 0 ? +((v / mins) * 90).toFixed(2) : 0);
    const gk = (pl.pos || dbP?.pos) === "ВР" ? teamGkMetrics.get(pl.pid) : undefined;
    return {
      ...pl,
      g90: per90(Number(pl.g || 0)),
      a90: per90(Number(pl.a || 0)),
      ga90: per90(Number(pl.ga || 0)),
      xg90: per90(Number(pl.xg || 0)),
      savePct: gk?.savePct ?? null,
      conceded: gk?.conceded ?? 0,
      bestCleanStreakMin: gk?.bestCleanStreakMin ?? 0,
      currentCleanStreakMin: gk?.currentCleanStreakMin ?? 0,
      loanFrom: dbP?.loanFrom || null,
      loanFromId: dbP?.loanFromId || null,
      loanUntil: __srvCtx.normalizeLoanUntil(dbP?.loanUntil) || null
    };
  });
  return {
    team: pubTeam(t, !!includePortrait),
    period,
    activeMonth,
    activeSeason,
    activeComp: targetComp,
    availableMonths,
    availableSeasons,
    availableComps,
    overview: {
      matches,
      wins,
      draws,
      losses,
      points,
      winRate,
      goalsFor,
      goalsAgainst,
      goalDiff: goalsFor - goalsAgainst,
      avgGoalsFor,
      avgGoalsAgainst,
      cleanSheets,
      failedToScore: filteredFx.filter((f) => {
        const isH = f.home === teamId;
        const gf = typeof f.homeScore === "number" ? isH ? f.homeScore : f.awayScore : f.st?.teams?.[isH ? "home" : "away"]?.g || 0;
        return gf === 0;
      }).length,
      xg: +xg.toFixed(2),
      xga: +xga.toFixed(2),
      xgDiff: +(xg - xga).toFixed(2),
      shots,
      shotsOnTarget: sot,
      shotsAgainst,
      shotsOnTargetAgainst: sotAgainst,
      shotAccuracy,
      avgPoss,
      corners,
      cornersAgainst,
      fouls,
      foulsDrawn,
      yellowCards: yc,
      redCards: rc,
      tackles,
      saves,
      penaltiesScored: penF,
      penaltiesAgainst: penA,
      refDecisionsFavor: refF,
      refDecisionsAgainst: refA,
      home,
      away,
      recentForm: formList.slice(-6).reverse(),
      allMatchesCount: allTeamDoneFx.length
    },
    recentMatches,
    latestTeamMatches,
    players: playersWithLoanMeta,
    loanedOutPlayers,
    leaders: {
      topScorer,
      topAssister,
      topGA,
      bestDuo,
      topMinutes,
      bestGk
    }
  };
}

var cleanStr = (v, n) => String(v ?? "").replace(/[<>]/g, "").replace(/\s+/g, " ").trim().slice(0, n);

var MAX_CUSTOM_ROLES = 12;

var roleValidFor = (tid, role) => __srvCtx.STAFF_ROLE_LIST.includes(role) || __srvCtx.customRolesOf(tid).some((r) => r.id === role);

var isRoleRequired = (role) => __srvCtx.REQUIRED_STAFF_ROLES.includes(role);

function coachRequestsFor(tid) {
  const mine = (__srvCtx.db.coachRequests || []).filter((r) => r.clubId === tid).map(__srvCtx.coachRequestView);
  return {
    pending: mine.filter((r) => r.status === "pending"),
    history: mine.filter((r) => r.status !== "pending").slice(0, 10)
  };
}

function staffSlots(tid) {
  const staff = getStaffForTeam(tid);
  const rolesList = [...__srvCtx.STAFF_ROLE_LIST, ...__srvCtx.customRolesOf(tid).map((r) => r.id)];
  return rolesList.map((role) => {
    const meta = __srvCtx.roleMetaFor(tid, role) || {};
    const m = staff.find((x) => x.role === role) || null;
    const occ = __srvCtx.isStaffRoleOccupied(tid, role);
    const pendingChange = (__srvCtx.db.coachRequests || []).find((r) => r.clubId === tid && (r.role || "head") === role && r.status === "pending");
    const scored = m && typeof __srvCtx.scoreStaffSpecialist === "function"
      ? __srvCtx.scoreStaffSpecialist(m, { roleMeta: meta })
      : null;
    return {
      role,
      title: meta.title || role,
      icon: meta.icon || "",
      desc: meta.desc || "",
      required: isRoleRequired(role),
      custom: !!meta.custom,
      requiresApproval: occ.occupied,
      pendingChange: pendingChange ? __srvCtx.coachRequestView(pendingChange) : null,
      member: m ? {
        id: m.id,
        name: m.name,
        age: m.age,
        nationality: m.nationality,
        specialty: m.specialty || "",
        bio: m.bio || "",
        brief: m.brief || "",
        styleTitle: m.styleTitle || m.style || "",
        reputation: scored?.reputation || Number(m.reputation || 0) || 0,
        effRating: scored?.effRating || 0,
        focusLabels: scored?.focusLabels || [],
        verified: !!m.verified,
        pending: !!m.pending,
        discipline: (() => {
          const dd = (__srvCtx.db.staffDiscipline || {})[__srvCtx.discKey(tid, m.name)];
          if (!dd) return null;
          const byComp: Record<string, { yc: number; banLeft: number; reason: string; title: string }> = {};
          let totalYc = Number(dd.yc || 0);
          let activeBanLeft = Number(dd.banLeft || 0);
          let activeReason = String(dd.reason || "");
          for (const [ck, cb] of Object.entries(dd.byComp || {}) as any[]) {
            const cyc = Number(cb?.yc || 0);
            const cban = Number(cb?.banLeft || 0);
            totalYc += cyc;
            if (cban > 0 && cban >= activeBanLeft) {
              activeBanLeft = cban;
              activeReason = String(cb?.reason || activeReason || "");
            }
            if (cyc > 0 || cban > 0) {
              byComp[ck] = { yc: cyc, banLeft: cban, reason: String(cb?.reason || ""), title: __srvCtx.discCompTitle(ck) };
            }
          }
          if (!totalYc && !activeBanLeft && !Object.keys(byComp).length) return null;
          return { yc: totalYc, banLeft: activeBanLeft, reason: activeReason, byComp };
        })()
      } : null
    };
  });
}

var offerFeeEuros = (o) => Math.round((Number(o.feeAmount) || 0) * 1e6);

function staffOfferView(o) {
  const m = (__srvCtx.db.staff || []).find((x) => x.id === o.staffId);
  const sellerHas = o.from ? (__srvCtx.db.staff || []).filter((x) => x.teamId === o.from && x.role === o.role).length : 0;
  return {
    ...o,
    isFreeAgent: !o.from,
    fromName: o.from ? (__srvCtx.tn(o.from) || o.fromName) : (o.fromName || "Свободный тренер"),
    toName: __srvCtx.tn(o.to) || o.toName,
    fromLogo: o.from ? __srvCtx.teamLogo(o.from) : null,
    toLogo: __srvCtx.teamLogo(o.to),
    // после продажи у продавца может опустеть обязательная должность — без неё матч не допускается
    leavesVacancy: o.status === "pending" && !!o.from && !!m && m.teamId === o.from && isRoleRequired(o.role) && sellerHas <= 1,
    replaces: o.status === "pending" ? (__srvCtx.db.staff || []).filter((x) => x.teamId === o.to && x.role === o.targetRole).map((x) => x.name) : o.replacedNames || []
  };
}

function staffOffersFor(tid) {
  const all = __srvCtx.db.staffOffers || [];
  return {
    incoming: all.filter((o) => o.from === tid && o.status === "pending").map(staffOfferView),
    outgoing: all.filter((o) => o.to === tid && o.status === "pending").map(staffOfferView),
    history: all.filter((o) => (o.from === tid || o.to === tid) && o.status !== "pending").slice(0, 15).map(staffOfferView)
  };
}

var STAFF_SYS = `Ты — предельно объективный и честный футбольный аналитик для симулятора. По ФИО и должности верни реальный портрет специалиста тренерского штаба в JSON.
ГЛАВНЫЕ ПРАВИЛА:
1. ТОЛЬКО РЕАЛЬНЫЕ ДАННЫЕ: используй строго достоверные факты о реальном тренере/специалисте. Если этого человека НЕ знаешь или не можешь надёжно подтвердить его реальную карьеру — верни СТРОГО {"found":false} и НЕ выдумывай клубы, титулы, возраст, цитаты или биографию!
2. ВСЯ ПРАВДА БЕЗ ПРИКРАС: в реальности не все тренеры успешные и «уравновешенные»! Пиши честный разбор без однобокого позитива:
   - Если у тренера были провалы, вылеты из лиг, быстрые отставки, серии без побед, застой или провальные отрезки в клубах — обязательно честно укажи это в bio!
   - Если у него есть тактические слабости (упёртость в одну схему, неумение перестраивать игру заменами, скучный «автобус», хаос в обороне, слабая работа с молодёжью или звёздами, устаревшие методы) — прямо напиши об этом!
   - Если у него сложный, конфликтный или вспыльчивый характер (конфликты с игроками, судьями, руководством, публичная резкость, дисквалификации, жёсткая диктатура или, наоборот, мягкотелость/пассивность на бровке) — честно отрази это и в temperament, и в bio!
   - НЕ пиши про семью, частную жизнь и бытовые болезни — только футбол, профессиональная карьера, поведение у бровки и отношения внутри команды/клуба.
3. РЕАЛИСТИЧНАЯ РЕПУТАЦИЯ (35–95): не завышай всем оценки до 75–85! Малоизвестным, начинающим или проваливавшимся в последних клубах тренерам ставь честно 35–60; крепким середнякам — 61–75; действительно титулованным/топовым специалистам — 76–95.
Формат: {"found":true,"name":"ФИО по-русски","age":число,"nationality":"страна","specialty":"1 честное предложение о специализации и методах","bio":"2-4 честных предложения: реальная карьера (успехи И провалы/отставки), тактические плюсы и минусы, реальный характер работы и конфликты если были","style":"только для главного тренера, одно из: possession, press, counter, attack, bus","styleTitle":"короткое точное название стиля (только для главного тренера)","favoriteFormation":"например 4-3-3 (только для главного тренера)","reputation":число 35-95 (только для главного тренера),"temperament":"1-3 честных слова: например Вспыльчивый, Конфликтный, Упрямый, Жёсткий, Прагматичный, Спокойный, Пассивный (только для главного тренера)","quote":"реальная или характерная для него фраза в «ёлочках» (только для главного тренера)"}`;

var fmtEuro = (n) => "\u20AC" + Math.round(Number(n) || 0).toLocaleString("ru-RU");

var cleanTxt = (v, max) => String(v ?? "").replace(/[<>]/g, "").replace(/\s+/g, " ").trim().slice(0, max);

function friendlyBreaks() {
  const base = (__srvCtx.db.internationalBreaks || __srvCtx.DEFAULT_INTERNATIONAL_BREAKS).filter((b) => String(b.id).startsWith("ib_") || String(b.id).startsWith("winter_break") || String(b.id).startsWith("summer_break"));
  const sb = __srvCtx.db.settings?.seasonBreak;
  if (sb?.active && sb.startDate && sb.endDate && (sb.type === "winter" || sb.type === "summer")) {
    const id = `${sb.type}_break_official`;
    if (!base.some((b) => b.id === id)) {
      return [...base, { id, name: sb.title || (sb.type === "winter" ? "Официальная зимняя пауза" : "Официальная летняя пауза"), start: sb.startDate, end: sb.endDate }];
    }
  }
  return base;
}

function friendlyBreakFor(date) {
  return friendlyBreaks().find((b) => date >= b.start && date <= b.end) || null;
}

var friendlyNeedsClub = (opp) => opp?.comp === "rpl" || opp?.comp === "fnl";

function friendlyConflict(tid, date) {
  const clash = (__srvCtx.db.fixtures || []).find((f) => (f.home === tid || f.away === tid) && (f.gameDate || f.date) === date);
  return clash ? `\u0423 \u043A\u043B\u0443\u0431\u0430 \xAB${__srvCtx.tn(tid)}\xBB \u0443\u0436\u0435 \u043D\u0430\u0437\u043D\u0430\u0447\u0435\u043D \u043C\u0430\u0442\u0447 \u043D\u0430 ${date}` : null;
}

function friendlyPlace(r) {
  const A = __srvCtx.team(r.clubId), B = __srvCtx.team(r.opponentId);
  const nm = (t) => t?.stadium || (t ? `\u0421\u0442\u0430\u0434\u0438\u043E\u043D \xAB${t.name}\xBB` : "");
  if (r.intraSquad) {
    if (r.venue === "neutral") {
      return {
        home: r.clubId,
        away: r.clubId,
        stadium: r.neutralStadium || "Нейтральное поле (сборы)",
        city: r.neutralCity || A?.city || "",
        neutral: true
      };
    }
    return { home: r.clubId, away: r.clubId, stadium: nm(A), city: A?.city || "", neutral: false };
  }
  if (r.venue === "home") return { home: r.clubId, away: r.opponentId, stadium: nm(A), city: A?.city || "", neutral: false };
  if (r.venue === "away") return { home: r.opponentId, away: r.clubId, stadium: nm(B), city: B?.city || "", neutral: false };
  return {
    home: r.clubId,
    away: r.opponentId,
    stadium: r.neutralStadium || "\u041D\u0435\u0439\u0442\u0440\u0430\u043B\u044C\u043D\u043E\u0435 \u043F\u043E\u043B\u0435",
    city: r.neutralCity || A?.city || "",
    neutral: true
  };
}

function getNationalPlayerSeasonStatsMap(): Map<string, any> {
  const curS = __srvCtx.S();
  const fxList = __srvCtx.seasonFx().filter(
    (f: any) =>
      f &&
      f.status === "done" &&
      f.st?.players &&
      !__srvCtx.isIntraSquad(f) &&
      f.comp !== __srvCtx.FRIENDLY_COMP &&
      f.comp !== "friendly"
  );
  const key = `${curS}:${fxList.length}`;
  if (__srvCtx._natStatsMemo && __srvCtx._natStatsMemo.key === key) {
    return __srvCtx._natStatsMemo.map;
  }
  const map = new Map<string, any>();
  const doneSorted = [...fxList].sort(
    (a: any, b: any) =>
      String(a.date || "").localeCompare(String(b.date || "")) ||
      String(a.time || "").localeCompare(String(b.time || ""))
  );
  for (const f of doneSorted) {
    const mObj = __srvCtx.getMatch(f.id);
    const hName = __srvCtx.tn(f.home);
    const aName = __srvCtx.tn(f.away);
    const ratingsArr = (Array.isArray(mObj?.ratings) && mObj.ratings.length)
      ? mObj.ratings
      : __srvCtx.computeMatchRatings({ stats: f.st }, f, hName, aName);
    const ratingByPid = new Map<string, number>();
    for (const r of ratingsArr) {
      const rPid = r?.playerId || r?.id;
      const val = r?.rating != null && r?.rating !== "" ? Number(r.rating) : NaN;
      if (rPid && Number.isFinite(val) && val > 0) {
        ratingByPid.set(String(rPid), val);
      }
    }
    const hg = typeof f.hg === "number" ? f.hg : (typeof f.homeScore === "number" ? f.homeScore : Number(f.st?.teams?.home?.g || 0));
    const ag = typeof f.ag === "number" ? f.ag : (typeof f.awayScore === "number" ? f.awayScore : Number(f.st?.teams?.away?.g || 0));
    for (const [pid, ps] of Object.entries(f.st.players || {}) as [string, any][]) {
      const minVal = Number(ps?.min || 0);
      const played = minVal > 0 || ps?.started === true;
      if (!played) continue;
      const dbP = __srvCtx.player(pid);
      const isGk = (dbP?.pos || ps?.pos) === "ВР";
      const side = (ps?.side === "home" || ps?.side === "away")
        ? ps.side
        : (ps?.t === f.away ? "away" : (ps?.t === f.home ? "home" : (dbP?.teamId === f.away ? "away" : "home")));
      const oppGoals = side === "away" ? hg : ag;
      const ownGoals = side === "away" ? ag : hg;
      const isWin = ownGoals > oppGoals ? 1 : 0;
      const isStarter = ps?.started === true || minVal >= 60;
      const csInc = isGk
        ? (Number(ps?.cs || 0) > 0 || (oppGoals === 0 && minVal >= 45) ? 1 : 0)
        : (oppGoals === 0 && minVal >= 45 ? 1 : 0);

      let entry = map.get(pid);
      if (!entry) {
        entry = {
          matches: 0,
          starts: 0,
          minutes: 0,
          goals: 0,
          assists: 0,
          saves: 0,
          cleanSheets: 0,
          tackles: 0,
          shots: 0,
          foulsEarned: 0,
          foulsCommitted: 0,
          teamWins: 0,
          teamGA: 0,
          yc: 0,
          rc: 0,
          xg: 0,
          ratingSum: 0,
          ratingCount: 0,
          avgRating: 0
        };
        map.set(pid, entry);
      }
      entry.matches += 1;
      if (isStarter) entry.starts += 1;
      entry.minutes += minVal;
      entry.goals += Number(ps?.g || 0);
      entry.assists += Number(ps?.a || 0);
      if (isGk) entry.saves += Number(ps?.sv || 0);
      entry.cleanSheets += csInc;
      entry.tackles += Number(ps?.tk || 0);
      entry.shots += Number(ps?.sh || 0);
      entry.foulsEarned += Number(ps?.fa || 0);
      entry.foulsCommitted += Number(ps?.ff || 0);
      entry.teamWins += isWin;
      entry.teamGA += oppGoals;
      entry.yc += Number(ps?.yc || 0);
      entry.rc += Number(ps?.rc || 0);
      entry.xg = +(entry.xg + Number(ps?.xg || 0)).toFixed(2);
      const rVal = ratingByPid.get(pid);
      if (rVal !== undefined) {
        entry.ratingSum += rVal;
        entry.ratingCount += 1;
        entry.avgRating = +(entry.ratingSum / entry.ratingCount).toFixed(2);
      }
    }
  }
  __srvCtx._natStatsMemo = { key, map };
  return map;
}

const NATIONAL_POS_ORDER: Record<string, number> = {
  ВР: 0,
  ЛЗ: 1, ЛФЗ: 2, ЦЗ: 3, ПЗ: 4, ПФЗ: 5,
  ОП: 6, ЛП: 7, ЦП: 8, ПП: 9, АП: 10,
  ЛВ: 11, ЦФ: 12, СТ: 13, ПВ: 14
};

function compareNationalPlayersPosClubAge(a: any, b: any): number {
  const pa = NATIONAL_POS_ORDER[String(a?.pos || "")] ?? 99;
  const pb = NATIONAL_POS_ORDER[String(b?.pos || "")] ?? 99;
  if (pa !== pb) return pa - pb;
  const ca = String(a?.teamName || a?.clubLabel || "");
  const cb = String(b?.teamName || b?.clubLabel || "");
  const cmpClub = __srvCtx.RU_COLLATOR.compare(ca, cb);
  if (cmpClub !== 0) return cmpClub;
  const aa = a?.age != null ? Number(a.age) : 99;
  const ab = b?.age != null ? Number(b.age) : 99;
  if (aa !== ab) return aa - ab;
  return __srvCtx.RU_COLLATOR.compare(String(a?.name || ""), String(b?.name || ""));
}

function getPlayerNationalStats(p: any) {
  if (!p) {
    return {
      matches: 0,
      starts: 0,
      minutes: 0,
      goals: 0,
      assists: 0,
      saves: 0,
      cleanSheets: 0,
      tackles: 0,
      shots: 0,
      xg: 0,
      foulsEarned: 0,
      foulsCommitted: 0,
      teamWins: 0,
      teamGA: 0,
      yc: 0,
      rc: 0,
      avgRating: 0,
      workrateIndex: 0,
      isAbroad: false,
      leagueComp: null as string | null,
      leagueName: "—",
      clubLabel: "—",
      stats2y: "",
      isRegistered: false
    };
  }
  const stMap = getNationalPlayerSeasonStatsMap();
  const s = stMap.get(p.id);
  const abroad = isRussianAbroadPlayer(p);
  const tObj = p.teamId ? __srvCtx.team(p.teamId) : null;
  const leagueComp = tObj?.comp || (abroad ? "europe" : null);
  const leagueName = tObj?.comp
    ? (__srvCtx.compOf(tObj.comp)?.name || tObj.comp)
    : (abroad ? "Зарубежный клуб" : "Свободный агент");
  const rawRating = Number(p.rating);

  const hasSim = Boolean(s && s.matches > 0);
  const matches = hasSim ? s.matches : Number(p.matches || 0);
  const starts = hasSim ? Number(s.starts || 0) : Math.round(matches * 0.7);
  const minutes = hasSim ? s.minutes : Number(p.minutes || 0);
  const goals = hasSim ? s.goals : Number(p.goals || 0);
  const assists = hasSim ? s.assists : Number(p.assists || 0);
  const saves = hasSim ? s.saves : Number(p.saves || 0);
  const cleanSheets = hasSim ? s.cleanSheets : Number(p.cleanSheets || 0);
  const tackles = hasSim ? s.tackles : Number(p.tackles || 0);
  const shots = hasSim ? Number(s.shots || 0) : 0;
  const xg = hasSim ? Number(s.xg || 0) : 0;
  const foulsEarned = hasSim ? Number(s.foulsEarned || 0) : 0;
  const foulsCommitted = hasSim ? Number(s.foulsCommitted || 0) : 0;
  const teamWins = hasSim ? Number(s.teamWins || 0) : 0;
  const teamGA = hasSim ? Number(s.teamGA || 0) : 0;
  const yc = hasSim ? Number(s.yc || 0) : 0;
  const rc = hasSim ? Number(s.rc || 0) : 0;
  const avgRating = hasSim
    ? Number(s.avgRating || 0)
    : ((Number.isFinite(rawRating) && rawRating > 0 && rawRating <= 10.5) ? +rawRating.toFixed(2) : 0);
  const isGk = String(p.pos || "").toUpperCase() === "ВР";
  const workrateIndex = matches > 0
    ? Math.round((minutes / 90) * 3 + starts * 2 + (isGk ? saves * 0.8 + cleanSheets * 4 : tackles * 1.4 + shots * 0.6 + xg * 2.5 + foulsEarned * 0.8 + goals * 3 + assists * 3) + teamWins * 1.2)
    : 0;

  return {
    matches,
    starts,
    minutes,
    goals,
    assists,
    saves,
    cleanSheets,
    tackles,
    shots,
    xg,
    foulsEarned,
    foulsCommitted,
    teamWins,
    teamGA,
    yc,
    rc,
    avgRating,
    workrateIndex,
    isAbroad: abroad,
    leagueComp,
    leagueName,
    clubLabel: nationalPlayerClubLabel(p),
    stats2y: String(p.stats2y || ""),
    isRegistered: Boolean(p.teamId && Array.isArray(__srvCtx.db.squads?.[p.teamId]) && __srvCtx.db.squads[p.teamId].includes(p.id))
  };
}

function isRussianAbroadPlayer(p: any): boolean {
  if (!p) return false;
  if (p.abroadClub && String(p.abroadClub).trim()) return true;
  if (p.teamId && __srvCtx.team(p.teamId)?.comp === "europe") return true;
  return false;
}

function nationalPlayerClubLabel(p: any): string {
  if (!p) return "—";
  if (p.abroadClub && String(p.abroadClub).trim()) {
    return p.abroadCountry ? `${p.abroadClub} (${p.abroadCountry})` : String(p.abroadClub).trim();
  }
  if (p.teamId) return __srvCtx.tn(p.teamId);
  return "Свободный агент";
}

function isRussianNationalEligible(p: any, teamType: "main" | "u21" = "main") {
  if (!p || p.foreignNational) return false;
  const rawNat = String(p.nation || p.nationality || p.nat || p.country || "Россия").trim().toLowerCase();
  const hasRus = rawNat === "" || rawNat.includes("россия") || rawNat === "rus" || rawNat === "russia";
  if (!hasRus) return false;
  if (p.playedForOtherNationalTeam) return false;
  const otherNt = __srvCtx.norm(p.otherNationalTeam || "");
  if (otherNt && otherNt !== "россия" && otherNt !== "russia" && otherNt !== "rus") return false;
  if (teamType === "u21") {
    const a = __srvCtx.ageOfPlayer(p);
    if (a === null || a > 21) return false;
  }
  return true;
}

function getSeniorNationalCalledIds(): Set<string> {
  if (!__srvCtx.db) return new Set();
  const senior = __srvCtx.db.nationalTeam;
  return new Set(Array.isArray(senior?.current?.final) ? senior.current.final : []);
}

function isCalledToSeniorNational(pid: string): boolean {
  return !!pid && getSeniorNationalCalledIds().has(pid);
}

function removeSeniorCalledFromU21(): number {
  const seniorSet = getSeniorNationalCalledIds();
  if (!seniorSet.size) return 0;
  const u21 = __srvCtx.ensureNationalTeam("u21");
  let removed = 0;
  if (Array.isArray(u21.current?.extended)) {
    const nextExt = u21.current.extended.filter((id: string) => !seniorSet.has(id));
    removed += u21.current.extended.length - nextExt.length;
    u21.current.extended = nextExt;
  }
  if (Array.isArray(u21.current?.final)) {
    const nextFin = u21.current.final.filter((id: string) => !seniorSet.has(id));
    removed += u21.current.final.length - nextFin.length;
    u21.current.final = nextFin;
  }
  if (u21.current?.finalReasons && typeof u21.current.finalReasons === "object") {
    for (const id of seniorSet) delete u21.current.finalReasons[id];
  }
  return removed;
}

const NATIONAL_QUOTA_POSES = ["ВР", "ЛЗ", "ЦЗ", "ПЗ", "ОП", "ЛП", "ЦП", "ПП", "АП", "ЛВ", "ЦФ", "ПВ"] as const;

const DEFAULT_NATIONAL_POS_CONFIG: Record<"extended" | "final", Record<string, number>> = {
  extended: { ВР: 4, ЛЗ: 3, ЦЗ: 7, ПЗ: 3, ОП: 4, ЛП: 2, ЦП: 5, ПП: 2, АП: 3, ЛВ: 2, ЦФ: 3, ПВ: 2 },
  final: { ВР: 3, ЛЗ: 2, ЦЗ: 4, ПЗ: 2, ОП: 2, ЛП: 1, ЦП: 3, ПП: 1, АП: 2, ЛВ: 2, ЦФ: 2, ПВ: 1 }
};

function normNationalQuotaPos(pos: any): string {
  const p = String(pos || "").trim().toUpperCase();
  if (p === "ВР" || p === "GK") return "ВР";
  if (p === "ЛЗ" || p === "ЛФЗ" || p === "LB") return "ЛЗ";
  if (p === "ПЗ" || p === "ПФЗ" || p === "RB") return "ПЗ";
  if (p === "ЦЗ" || p === "ЗАЩ" || p === "ЗЩ" || p === "CB" || p === "DEF") return "ЦЗ";
  if (p === "ОП" || p === "DM") return "ОП";
  if (p === "ЛП" || p === "LM") return "ЛП";
  if (p === "ПП" || p === "RM") return "ПП";
  if (p === "АП" || p === "AM") return "АП";
  if (p === "ЛВ" || p === "ЛН" || p === "LW") return "ЛВ";
  if (p === "ПВ" || p === "ПН" || p === "RW") return "ПВ";
  if (p === "ЦФ" || p === "СТ" || p === "НАП" || p === "ФРВ" || p === "НП" || p === "ST" || p === "CF" || p === "FWD") return "ЦФ";
  if (p === "ЦП" || p === "CM" || p === "MID") return "ЦП";
  return "ЦП";
}

function sanitizeNationalPosConfig(raw: any, stage: "extended" | "final"): Record<string, number> {
  const def = DEFAULT_NATIONAL_POS_CONFIG[stage] || DEFAULT_NATIONAL_POS_CONFIG.extended;
  const out: Record<string, number> = {};
  let sum = 0;
  for (const pos of NATIONAL_QUOTA_POSES) {
    const hasKey = raw && typeof raw === "object" && Object.prototype.hasOwnProperty.call(raw, pos);
    const val = hasKey ? Math.max(0, Math.min(20, Math.round(Number(raw[pos]) || 0))) : def[pos];
    out[pos] = val;
    sum += val;
  }
  if (sum <= 0) {
    return { ...def };
  }
  return out;
}

function nationalPosLineGroup(pos: string): "gk" | "def" | "mid" | "fwd" {
  const np = normNationalQuotaPos(pos);
  if (np === "ВР") return "gk";
  if (np === "ЛЗ" || np === "ЦЗ" || np === "ПЗ") return "def";
  if (np === "ЛВ" || np === "ЦФ" || np === "ПВ") return "fwd";
  return "mid";
}

function enrichNationalBreak(brk, teamType: "main" | "u21" = "main", viewerMe: any = null) {
  const tt = __srvCtx.normalizeNationalTeamType(teamType);
  const enrichIds = (ids) => (ids || []).map((id) => {
    const p = __srvCtx.player(id);
    if (!p) return null;
    const st = getPlayerNationalStats(p);
    return {
      id: p.id,
      name: p.name,
      pos: p.pos,
      age: __srvCtx.ageOfPlayer(p),
      nation: p.nation || "Россия",
      teamId: p.teamId || null,
      teamName: st.clubLabel,
      teamLogo: p.teamId ? __srvCtx.teamLogo(p.teamId) : (p.abroadClub ? __srvCtx.getTeamLogo(p.abroadClub) : ""),
      leagueComp: st.leagueComp,
      leagueName: st.leagueName,
      isAbroad: st.isAbroad,
      abroadClub: p.abroadClub || null,
      abroadCountry: p.abroadCountry || (p.teamId ? __srvCtx.team(p.teamId)?.country : null) || null,
      goals: st.goals,
      assists: st.assists,
      matches: st.matches,
      starts: st.starts,
      minutes: st.minutes,
      saves: st.saves,
      cleanSheets: st.cleanSheets,
      tackles: st.tackles,
      shots: st.shots,
      xg: st.xg,
      workrateIndex: st.workrateIndex,
      avgRating: st.avgRating,
      rating: st.avgRating
    };
  }).filter(Boolean).sort(compareNationalPlayersPosClubAge);
  const ntSelfLogo = tt === "u21"
    ? "/logos/russia-u21.svg"
    : "/logos/russia.svg";
  const matches = (brk.matches || []).map((m) => {
    const fxObj = __srvCtx.fx(m.fixtureId || `ntfix_${tt}_${m.id}`);
    if (fxObj && !__srvCtx.canViewFixture(viewerMe, fxObj)) return null;
    return {
      ...m,
      fixtureId: fxObj?.id || m.fixtureId || null,
      status: fxObj?.status || m.status || "scheduled",
      hg: fxObj ? fxObj.hg : (m.hg ?? null),
      ag: fxObj ? fxObj.ag : (m.ag ?? null),
      pen: fxObj?.pen || m.pen || null,
      teamType: tt,
      teamLabel: tt === "u21" ? "Россия U21" : "Россия",
      gameDate: fxObj?.gameDate || m.gameDate || m.date,
      gameTime: fxObj?.gameTime || m.gameTime || m.time || "19:00",
      realDate: fxObj?.realDate || m.realDate || m.date,
      realTime: fxObj?.realTime || m.realTime || m.time || "19:00",
      russiaLogo: ntSelfLogo,
      opponentLogo: (fxObj ? __srvCtx.teamLogo(m.home !== false ? fxObj.away : fxObj.home) : "") || __srvCtx.getTeamLogo(m.opponent)
    };
  }).filter(Boolean);
  const { playerProposals, opponentProposals } = getNationalProposals(brk);
  const calledExt = new Set(brk.extended || []);
  const calledFin = new Set(brk.final || []);
  const seniorFinalSet = tt === "u21" ? getSeniorNationalCalledIds() : new Set<string>();
  const enrichedPlayerProposals = playerProposals.map((pr) => {
    const p = __srvCtx.player(pr.pid);
    const st = p ? getPlayerNationalStats(p) : null;
    return {
      ...pr,
      playerName: p?.name || "Игрок",
      pos: p?.pos || "ЦП",
      age: p ? __srvCtx.ageOfPlayer(p) : null,
      teamId: p?.teamId || pr.proposedByTeamId,
      teamName: st ? st.clubLabel : pr.proposedByName,
      teamLogo: p?.teamId ? __srvCtx.teamLogo(p.teamId) : (p?.abroadClub ? __srvCtx.getTeamLogo(p.abroadClub) : ""),
      leagueName: st?.leagueName || "",
      isAbroad: st ? st.isAbroad : false,
      matches: st ? st.matches : 0,
      goals: st ? st.goals : 0,
      assists: st ? st.assists : 0,
      avgRating: st ? st.avgRating : 0,
      rating: st ? st.avgRating : 0,
      inExtended: calledExt.has(pr.pid),
      inFinal: calledFin.has(pr.pid),
      inActiveSquad: calledFin.has(pr.pid),
      inSeniorFinal: seniorFinalSet.has(pr.pid)
    };
  }).sort((a, b) => b.votes - a.votes || (b.avgRating || 0) - (a.avgRating || 0) || (b.matches || 0) - (a.matches || 0) || (NATIONAL_POS_ORDER[a.pos] ?? 99) - (NATIONAL_POS_ORDER[b.pos] ?? 99));
  const enrichedOpponentProposals = [...opponentProposals].sort((a, b) => b.votes - a.votes);
  const posConfig = {
    extended: sanitizeNationalPosConfig(brk?.posConfig?.extended, "extended"),
    final: sanitizeNationalPosConfig(brk?.posConfig?.final, "final")
  };
  return {
    ...brk,
    posConfig,
    teamType: tt,
    teamLogo: ntSelfLogo,
    seniorFinalIds: tt === "u21" ? Array.from(seniorFinalSet) : [],
    matches,
    extendedPlayers: enrichIds(brk.extended),
    finalPlayers: enrichIds(brk.final),
    playerProposals: enrichedPlayerProposals,
    opponentProposals: enrichedOpponentProposals
  };
}

function normalizeEuroPos(raw) {
  const s = String(raw || "").trim().toUpperCase();
  if (!s) return "";
  if (__srvCtx.POSES.includes(s)) return s;
  const map = {
    GK: "ВР", ВРАТАРЬ: "ВР",
    CB: "ЦЗ", LB: "ЛЗ", RB: "ПЗ", LWB: "ЛЗ", RWB: "ПЗ", DF: "ЦЗ", DEF: "ЦЗ", ЗАЩ: "ЦЗ", ЗАЩИТНИК: "ЦЗ",
    CDM: "ОП", DM: "ОП", CM: "ЦП", MF: "ЦП", MID: "ЦП", CAM: "АП", AM: "АП", LM: "ЛП", RM: "ПП", ПОЛУЗАЩИТНИК: "ЦП",
    LW: "ЛВ", RW: "ПВ", ST: "ЦФ", CF: "ЦФ", FW: "ЦФ", ATT: "ЦФ", НАП: "ЦФ", НАПАДАЮЩИЙ: "ЦФ", ФОРВАРД: "ЦФ"
  };
  return map[s] || "";
}

function parseEuroAge(raw) {
  if (raw === void 0 || raw === null || raw === "") return null;
  const m = String(raw).match(/\d{2}/);
  if (!m) return null;
  const n = Number(m[0]);
  return n >= 14 && n <= 45 ? n : null;
}

async function enrichEuropeanPlayer(playerName, feeStr, transferType = "transfer", hints: { pos?: string; age?: number | null; fromClub?: string; nationality?: string } = {}) {
  const cleanName = String(playerName || "").trim();
  const hPos = normalizeEuroPos(hints?.pos);
  const hAge = parseEuroAge(hints?.age);
  const hClub = String(hints?.fromClub || "").trim();
  const hNat = String(hints?.nationality || "").trim();
  let pos = hPos || "";
  let age2 = hAge || null;
  let nationality = hNat || "";
  let fromClub = hClub || "";
  let marketValue = feeStr || "";
  let style = "";
  const applyHints = (resObj) => ({
    ...resObj,
    pos: hPos || resObj.pos || "",
    age: hAge || resObj.age || null,
    nationality: hNat || resObj.nationality || "",
    fromClub: hClub || resObj.fromClub || ""
  });
  if (__srvCtx.hasLLM()) {
    try {
      const hintCtx = [
        hPos ? `позиция: ${hPos}` : "",
        hAge ? `возраст: ${hAge}` : "",
        hNat ? `страна/гражданство: ${hNat}` : "",
        hClub ? `текущий клуб: ${hClub}` : ""
      ].filter(Boolean).join(", ");
      const prompt = `Ты — объективная международная футбольная база данных и скаутская служба Transfermarkt. Найди реального футболиста "${cleanName}"${hintCtx ? ` (подсказка: ${hintCtx})` : ""}.
Если игрока НЕ знаешь достоверно — верни {"found":false} и ничего не выдумывай!
Если знаешь реально:
- found: true
- pos: точное основное амплуа игрока (СТРОГО ОДНО ИЗ: ВР, ЦЗ, ЛЗ, ПЗ, ОП, ЦП, АП, ЛВ, ПВ, ЦФ)
- altPositions: до 2 дополнительных позиций из того же списка, иначе []
- age: точный реальный возраст (число)
- nationality: страна/гражданство на русском языке
- fromClub: текущий реальный клуб
- marketValue: ориентировочная рыночная стоимость Transfermarkt (например: "€15M", "€4.5M")
- style: честный стиль игры (плюсы И реальные минусы/ошибки, 1 предложение)

Ответь строго в JSON.`;
      const grounded = __srvCtx.provList()[0]?.n === "gemini";
      const info = await __srvCtx.llmJSON("Ты — строгая футбольная база данных. Выдавай только реальные факты; неизвестных игроков не выдумывай (found:false).", prompt, { task: "enrich-player", temp: 0.2, max: 500, grounded });
      if (info && info.found !== false) {
        if (!hPos && info?.pos && __srvCtx.POSES.includes(info.pos)) pos = info.pos;
        const altPositions = __srvCtx.normalizeAltPositions(info?.altPositions, hPos || pos || "ЦП");
        if (!hAge && info?.age && Number(info.age) >= 16 && Number(info.age) <= 45) age2 = Number(info.age);
        if (!hNat && info?.nationality) nationality = String(info.nationality);
        if (!hClub && info?.fromClub) fromClub = String(info.fromClub);
        if (info?.marketValue) marketValue = String(info.marketValue);
        if (info?.style) style = String(info.style);
        return applyHints({ pos, altPositions, age: age2, nationality, fromClub, marketValue, style });
      }
    } catch (e) {
      console.warn("[enrichEuropeanPlayer] LLM unavailable/error:", e?.message || e);
    }
  }
  return applyHints({ pos, age: age2, nationality, fromClub, marketValue, style });
}

const EURO_COUNTRY_RE = /^(?:россия|беларусь|белоруссия|казахстан|армения|кыргызстан|киргизия|узбекистан|грузия|азербайджан|украина|молдова|бразилия|аргентина|уругвай|колумбия|чили|эквадор|парагвай|перу|венесуэла|мексика|сша|канада|коста-рика|испания|франция|германия|италия|англия|португалия|нидерланды|голландия|бельгия|сербия|хорватия|босния|черногория|словения|словакия|чехия|польша|венгрия|румыния|болгария|греция|турция|швеция|норвегия|дания|финляндия|исландия|швейцария|австрия|шотландия|уэльс|ирландия|албания|северная македония|македония|нигерия|сенегал|марокко|камерун|гана|кот-д'?ивуар|египет|алжир|тунис|мали|гвинея|юар|замбия|др конго|конго|кабо-верде|ангола|япония|южная корея|корея|иран|китай|австралия|новая зеландия|израиль|саудовская аравия)$/i;
}
