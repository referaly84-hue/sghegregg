// @ts-nocheck
// Public HTTP API routes (/api/state, /api/table, /api/match, /api/live, /api/leaders, /api/player, /api/stadiums, /api/coaches, /api/awards, etc.)
// Extracted from server.ts (30 top-level statements).
import type { Express } from "express";
import { checkInterviewAdAllowed, getInterviewCooldownSummary, getPlayerTalkCooldownSummary, isVerifiedMgramProof, recordInterviewAdCooldown, resolveActor, verifyAndConsumeAdProof } from "./server_ads_predictions.ts";
import { computeExpectedPointsPair, computeGoalkeeperCompMetrics, extractMatchPenaltyAttempts } from "./server_advanced_stats.ts";
import { getWrappedConfig } from "./server_analytics_wrapped.ts";
import { ensureCampsDb } from "./server_camps_tournaments.ts";
import { computePlayerMood } from "./server_player_morale.ts";
import { getPublicClubDirectorSummary } from "./server_relationships.ts";
import { buildStadiumMatchImpact } from "./server_stadium_activities.ts";
import { STADIUM_CATEGORIES, STADIUM_PITCH_TYPES, STADIUM_ROOF_TYPES, StadiumRecord } from "./src/stadiums_catalog.ts";
import { normalizeCoachReputation } from "./scripts/cleanup_staff_officials_core.mjs";

export function registerPublicRoutesModule(app: Express, __srvCtx: any) {


let _stateLiveMemo: { key: string; at: number; items: any[] } | null = null;
let _stateFullMemo: { key: string; at: number; data: Record<string, any> } | null = null;

__srvCtx.app.get("/api/state", (req, res) => {
  const now = Date.now();
  const isLite = req.query.lite === "1";
  const isAdmin = req.me?.role === "admin";
  const notifs = Array.isArray(__srvCtx.db.clubNotifications) ? __srvCtx.db.clubNotifications : [];
  const clubNotifsTop: any[] = [];
  let unreadNotificationsCount = 0;
  if (req.me?.role === "club" && req.me.teamId) {
    const tid = req.me.teamId;
    for (let i = 0; i < notifs.length; i++) {
      const n = notifs[i];
      if (!n || n.teamId !== tid) continue;
      if (clubNotifsTop.length < 15) clubNotifsTop.push(n);
      if (!n.read) unreadNotificationsCount++;
    }
  }
  const allFixtures = Array.isArray(__srvCtx.db.fixtures) ? __srvCtx.db.fixtures : [];
  let liveRaw: any[] | null = null;
  let liveSig = "";
  for (let i = 0; i < allFixtures.length; i++) {
    const f = allFixtures[i];
    if (f && f.status === "live" && __srvCtx.canViewFixture(req.me, f)) {
      if (!liveRaw) liveRaw = [];
      liveRaw.push(f);
      liveSig += `${f.id}:${f.hg ?? ""}-${f.ag ?? ""};`;
    }
  }
  let liveItems: any[] = [];
  if (liveRaw && liveRaw.length > 0) {
    const viewerScope = isAdmin ? "a" : (req.me?.role === "club" && req.me.teamId ? `c:${req.me.teamId}` : "p");
    const liveKey = `${viewerScope}:${liveSig}`;
    if (_stateLiveMemo && _stateLiveMemo.key === liveKey && now - _stateLiveMemo.at < 1000) {
      liveItems = _stateLiveMemo.items;
    } else {
      const motMap = __srvCtx.getMatchOfTheTourMap();
      liveItems = liveRaw.map((f) => __srvCtx.pubFx(f, true, motMap));
      _stateLiveMemo = { key: liveKey, at: now, items: liveItems };
    }
  }
  const payload: any = {
    version: __srvCtx.APP_VERSION,
    season: __srvCtx.S(),
    gameDate: __srvCtx.getCurrentGameDate(),
    timeMode: __srvCtx.db.settings.timeMode || "game",
    auto: !!__srvCtx.db.settings.auto,
    seasonBreak: __srvCtx.getSeasonBreakState(),
    transferWindow: __srvCtx.getTransferWindowState(),
    me: req.me ? {
      role: req.me.role,
      teamId: req.me.teamId || null,
      teamName: req.me.teamName || (req.me.teamId ? __srvCtx.tn(req.me.teamId) : null)
    } : null,
    clubNotifications: clubNotifsTop,
    unreadNotificationsCount,
    clubMatchLocks: __srvCtx.getClubMatchLocksForState(req),
    live: liveItems,
    liveDraw: {
      active: !!__srvCtx.db.liveDraw?.active,
      tournament: __srvCtx.db.liveDraw?.tournament || "cup_rpl",
      stage: __srvCtx.db.liveDraw?.stage || "warmup",
      step: __srvCtx.db.liveDraw?.step || 0,
      warmupStep: __srvCtx.db.liveDraw?.warmupStep || 0,
      startedAt: __srvCtx.db.liveDraw?.startedAt || null
    },
    matchTvLive: __srvCtx.matchTvCtrl ? __srvCtx.matchTvCtrl.getLiveStateSummary() : { active: false, hasEpisode: false },
  };
  if (isLite) {
    return res.json(payload);
  }
  const season = __srvCtx.S();
  const fullKey = `${season}:${__srvCtx.db._savedAt || 0}:${(__srvCtx.db.teams || []).length}:${(__srvCtx.db.tournaments || []).length}:${(__srvCtx.db.comps || []).length}`;
  if (_stateFullMemo && _stateFullMemo.key === fullKey && now - _stateFullMemo.at < 3000) {
    Object.assign(payload, _stateFullMemo.data);
    return res.json(payload);
  }
  ensureCampsDb(__srvCtx.db);
  const baseComps = Array.isArray(__srvCtx.db.comps) ? __srvCtx.db.comps : [];
  const baseIds = new Set(baseComps.map((c: any) => c.id));
  const trnComps = (__srvCtx.db.tournaments || [])
    .filter((trn: any) => trn?.compId && !baseIds.has(trn.compId))
    .map((trn: any) => ({
      id: trn.compId,
      name: trn.name,
      type: "tournament",
      pauseType: trn.pauseType || "winter",
      level: `${trn.pauseType === "winter" ? "Зимний турнир" : "Летний турнир"} · ${[trn.city, trn.country].filter(Boolean).join(", ")}`,
      logo: "/logos/leagues/cup.svg",
    }));
  const fullData = {
    seasons: __srvCtx.getAvailableSeasons(),
    realStartDate: __srvCtx.db.settings.realStartDate || (/* @__PURE__ */ new Date()).toISOString().slice(0, 10),
    campsTabEnabled: !!__srvCtx.db.settings?.campsTabEnabled,
    wrappedConfig: getWrappedConfig(__srvCtx.db),
    legionLimit: __srvCtx.getRplLegionLimit(season),
    comps: [...baseComps, ...trnComps],
    teams: __srvCtx.db.teams.map(__srvCtx.pubTeamSummary),
    hasLLM: __srvCtx.hasLLM(),
    regulations: __srvCtx.getSeasonRegulations(season),
  };
  _stateFullMemo = { key: fullKey, at: now, data: fullData };
  Object.assign(payload, fullData);
  res.json(payload);
});

__srvCtx.app.get("/api/regulations", (req, res) => res.json(__srvCtx.getSeasonRegulations(__srvCtx.S())));

__srvCtx.app.get("/api/regulations/:comp", (req, res) => {
  const k = req.params.comp.startsWith("2lb_") ? "2lb" : req.params.comp;
  res.json(__srvCtx.getSeasonRegulations(__srvCtx.S())[k] || {});
});

__srvCtx.app.get("/api/table/:comp", (req, res) => res.json(__srvCtx.table(req.params.comp)));

__srvCtx.app.get("/api/weather/cities", (req, res) => {
  const rawMap = __srvCtx.db.cityClimates || __srvCtx.CLIMATE_DATA;
  const cities = Object.entries(rawMap).map(([k, v]) => {
    const c = __srvCtx.normalizeCityClimate(v, k) || __srvCtx.getOrCreateCityClimate(k);
    return {
      city: c.city,
      region: c.region,
      lat: c.lat,
      lon: c.lon,
      months: c.months
    };
  });
  res.json(cities);
});

__srvCtx.app.get("/api/weather/city/:cityName", async (req, res) => {
  const cityName = req.params.cityName;
  const dateStr = String(req.query.date || (/* @__PURE__ */ new Date()).toISOString().slice(0, 10));
  const timeStr = String(req.query.time || "17:00");
  try {
    const w = await __srvCtx.fetchRealMatchWeather(cityName, dateStr, timeStr);
    res.json(w);
  } catch (err: any) {
    return __srvCtx.fail(res, err?.message || "Сервис реальной погоды Open-Meteo временно недоступен", 503);
  }
});

__srvCtx.app.get("/api/fixtures", (req, res) => {
  let l = __srvCtx.seasonFx().filter((f) => __srvCtx.canViewFixture(req.me, f));
  if (req.query.comp) {
    l = l.filter((f) => f.comp === req.query.comp);
  } else if (req.query.comps) {
    const compSet = new Set(String(req.query.comps).split(",").map((s) => s.trim()).filter(Boolean));
    const incTeam = String(req.query.includeTeam || "").trim();
    l = l.filter((f) => compSet.has(f.comp) || (incTeam && (f.home === incTeam || f.away === incTeam)));
  }
  if (req.query.team) l = l.filter((f) => f.home === req.query.team || f.away === req.query.team);
  if (req.query.status) {
    const stSet = new Set(String(req.query.status).split(",").map((s) => s.trim()).filter(Boolean));
    if (stSet.size) l = l.filter((f) => stSet.has(f.status));
  }
  if (req.query.round !== undefined && req.query.round !== "") {
    const rq = String(req.query.round).trim();
    l = l.filter((f) => String(f.round ?? "") === rq || __srvCtx.roundLabel(f) === rq);
  }
  l = l.sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  const wantFull = req.query.full === "1";
  const compact = !wantFull;
  const includeCommentator = req.query.includeCommentator === "1";
  const withWeather = req.query.withWeather === "1";
  const motMap = __srvCtx.getMatchOfTheTourMap();
  res.json(l.map((f) => __srvCtx.pubFx(f, compact, motMap, includeCommentator, { withWeather })));
});

__srvCtx.app.get("/api/match/:id", async (req, res) => {
  const f = __srvCtx.fx(req.params.id);
  if (!f) return __srvCtx.fail(res, "\u041C\u0430\u0442\u0447 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D", 404);
  if (!__srvCtx.canViewFixture(req.me, f)) {
    return __srvCtx.fail(res, "Этот закрытый товарищеский матч доступен только клубам-участникам и администратору", 403);
  }
  const m = await __srvCtx.ensureMatch(f.id);
  const isAdm = req.me?.role === "admin";
  const isTechDefeat = !!f.tech;
  const HName = __srvCtx.sideDisplayName(f, "home"), AName = __srvCtx.sideDisplayName(f, "away");
  const coachHome = __srvCtx.getCoachForTeam(f.home);
  const coachAway = __srvCtx.getCoachForTeam(f.away);
  const isValidMotm = (x: any) => !!(x && x.name && x.name !== "Лучший игрок матча" && x.playerId !== "motm_1");
  let rawMotm = !isTechDefeat && isValidMotm(m?.motm) ? m.motm : null;
  if (!isTechDefeat && !rawMotm && f.status === "done" && m) {
    rawMotm = __srvCtx.getMatchMotm(m, f, HName, AName, coachHome, coachAway);
  }
  if (!isTechDefeat && !rawMotm && isValidMotm(f.motm)) {
    const mp = f.motm.pid ? __srvCtx.player(f.motm.pid) : null;
    const mTid = f.motm.teamId || mp?.teamId || f.home;
    const mSide = f.motm.side || m?.ctx?.pidSide?.[f.motm.pid] || (mTid === f.away && f.home !== f.away ? "away" : "home");
    const mTeamName = __srvCtx.isIntraSquad(f) ? __srvCtx.sideDisplayName(f, mSide) : (f.motm.teamName || (mTid ? __srvCtx.tn(mTid) : HName));
    rawMotm = {
      ...f.motm,
      side: mSide,
      teamId: mTid,
      teamName: mTeamName,
      pos: f.motm.pos || mp?.pos || "ЦП",
      interview: {
        headline: `«${f.motm.name}: игра была напряжённой до последних минут»`,
        quote: `Тяжёлый матч, соперник держал в тонусе до самого свистка. Спасибо трибунам за такую поддержку!`,
        tacticsComment: "",
        mood: "satisfied"
      }
    };
  }
  let motmOut = null;
  if (!isTechDefeat && rawMotm) {
    const rawPid = rawMotm.pid || rawMotm.id || rawMotm.playerId;
    const mp = rawPid ? __srvCtx.player(rawPid) : null;
    const motmSide = rawMotm.side || m?.ctx?.pidSide?.[rawPid] || (rawMotm.teamId === f.away && f.home !== f.away ? "away" : "home");
    const resolvedTid = rawMotm.teamId || rawMotm.player?.teamId || mp?.teamId || (motmSide === "away" ? f.away : f.home);
    const resolvedTeamName = __srvCtx.isIntraSquad(f) ? __srvCtx.sideDisplayName(f, motmSide) : (rawMotm.teamName || rawMotm.team || rawMotm.player?.team || (resolvedTid ? __srvCtx.tn(resolvedTid) : HName));
    const p = rawMotm.player || {
      id: rawPid,
      name: rawMotm.name || mp?.name || "Игрок",
      pos: rawMotm.pos || mp?.pos || "ЦП",
      teamId: resolvedTid,
      team: resolvedTeamName,
      rating: rawMotm.rating != null && rawMotm.rating !== "" && Number(rawMotm.rating) > 0 ? rawMotm.rating : null,
      goals: rawMotm.goals || 0,
      assists: rawMotm.assists || 0,
      saves: (rawMotm.pos || mp?.pos) === "ВР" ? (rawMotm.saves || 0) : 0,
      xg: rawMotm.xg,
      shots: rawMotm.shots,
      tackles: rawMotm.tackles,
      teamLogo: rawMotm.teamLogo || __srvCtx.teamLogo(resolvedTid)
    };
    const rawQuote = __srvCtx.stripOuterQuotes(rawMotm.quote || rawMotm.interview?.quote || "");
    const rawQa = __srvCtx.normalizeQaList(rawMotm.qa || rawMotm.interview?.qa, 1, 4);
    const hasRealMotmQuote = !__srvCtx.isLegacyCannedInterview(rawQuote, "");
    motmOut = {
      ...rawMotm,
      player: p,
      name: rawMotm.name || p.name,
      rating: (rawMotm.rating != null && rawMotm.rating !== "" && Number(rawMotm.rating) > 0) ? rawMotm.rating : (p.rating ?? null),
      headline: rawMotm.headline || rawMotm.interview?.headline || `«${p.name}»`,
      quote: hasRealMotmQuote ? ((rawQa.length ? rawQa[0]?.answer : rawQuote) || "") : "",
      qa: hasRealMotmQuote ? rawQa : [],
      tacticsComment: ""
    };
  }
  const hasStoredRatings = Array.isArray(m?.ratings) && m.ratings.length > 0;
  let ratingsList: any[] = [];
  if (!isTechDefeat && m && (f.status === "live" || f.status === "done")) {
    const evSlice = f.status === "live" ? m.events.slice(0, f.pos) : m.events;
    const isFinalMatch = f.status === "done";
    const stObj = isFinalMatch ? (m.stats || f.st || __srvCtx.computeStats(evSlice, m.ctx, { final: true })) : __srvCtx.computeStats(evSlice, m.ctx, { final: false });
    const rawRatings = f.status === "done" && hasStoredRatings
      ? m.ratings
      : __srvCtx.computeMatchRatings({ ...m, events: evSlice, stats: stObj }, f, HName, AName);
    ratingsList = rawRatings.map((r: any) => {
      const { maxSpeed: _drop, ...rest } = r || {};
      const rPos = rest.pos || __srvCtx.player(rest.playerId || rest.id)?.pos;
      return { ...rest, saves: rPos === "ВР" ? (rest.saves || 0) : 0 };
    });
  }
  const ratingsMap = Object.fromEntries(ratingsList.map((r: any) => [r.playerId || r.id, r]));
  const actor = resolveActor(req);
  const INTERVIEW_Q_LIMIT = 3;
  __srvCtx.db.interviewUsage ||= {};
  const matchInterviewUsage = __srvCtx.db.interviewUsage[f.id]?.[actor.actorKey];
  const interviewUsed = Number(matchInterviewUsage?.count || 0);
  const interviewHistory = Array.isArray(matchInterviewUsage?.items) ? matchInterviewUsage.items : [];
  const ivCd = getInterviewCooldownSummary(__srvCtx.db, actor.actorKey);
  const liveSlice = (m && f.status === "live") ? (m.events || []).slice(0, f.pos) : (m?.events || []);
  const mfRoute = __srvCtx.resolveMatchFormat(f);
  const htThreshold = mfRoute.breakMinutes.length ? mfRoute.breakMinutes[0] + 1 : Infinity;
  const hasReachedHalftime = !isTechDefeat && (f.status === "done" || (f.status === "live" && liveSlice.some((ev: any) => ev?.type === "halftime" || Number(ev?.min || 0) >= htThreshold)));
  const rawInterviews = !isTechDefeat && m?.interviews?.source === "ai" ? m.interviews : null;
  const enrichIvBlock = (stored: any, _fb: any, maxQ = 4) => {
    if (!stored) return null;
    const qa = __srvCtx.normalizeQaList(stored?.qa, 1, maxQ);
    if (qa.length) return { ...stored, qa, quote: stored.quote || qa[0].answer };
    const q = String(stored?.quote || "").trim();
    if (!q) return null;
    return { ...stored, qa: [], quote: q };
  };
  const interviewsOut = rawInterviews ? {
    source: "ai",
    preMatch: rawInterviews.preMatch ? {
      home: enrichIvBlock(rawInterviews.preMatch.home, null, 4),
      away: enrichIvBlock(rawInterviews.preMatch.away, null, 4)
    } : null,
    halftime: hasReachedHalftime && rawInterviews.halftime ? __srvCtx.ensureDistinctHalftimeSides({
      htScore: rawInterviews.halftime.htScore,
      home: enrichIvBlock(rawInterviews.halftime.home, null, 4),
      away: enrichIvBlock(rawInterviews.halftime.away, null, 4)
    }) : null,
    postMatch: f.status === "done" && rawInterviews.postMatch ? {
      home: enrichIvBlock(rawInterviews.postMatch.home, null, 4),
      away: enrichIvBlock(rawInterviews.postMatch.away, null, 4)
    } : null,
    motm: f.status === "done" ? (motmOut ? {
      playerId: motmOut.pid || motmOut.player?.id,
      playerName: motmOut.name || motmOut.player?.name,
      pos: motmOut.pos || motmOut.player?.pos,
      teamId: motmOut.teamId || motmOut.player?.teamId,
      teamName: motmOut.teamName || motmOut.player?.team,
      teamLogo: motmOut.teamLogo || motmOut.player?.teamLogo,
      rating: motmOut.rating || motmOut.player?.rating,
      headline: motmOut.headline,
      quote: motmOut.quote,
      qa: motmOut.qa || [],
      tacticsComment: ""
    } : (rawInterviews.motm ? { ...rawInterviews.motm, tacticsComment: "" } : null)) : null
  } : null;
  const out = {
    fixture: __srvCtx.pubFx(f),
    events: [],
    stats: null as any,
    lineups: null,
    ctx: null,
    final: null,
    err: isAdm ? f.err : void 0,
    genProgress: isAdm && f.genProgress ? f.genProgress : void 0,
    fallback: !!f.fallback,
    motm: motmOut,
    interviews: interviewsOut,
    interviewQuota: {
      used: interviewUsed,
      limit: INTERVIEW_Q_LIMIT,
      remaining: Math.max(0, INTERVIEW_Q_LIMIT - interviewUsed),
      cooldownMs: ivCd.cooldownMs,
      cooldownRemainingMs: ivCd.cooldownRemainingMs,
      nextAvailableAt: ivCd.nextAvailableAt,
      history: interviewHistory
    },
    ratings: ratingsMap,
    ratingsList,
    coaches: {
      home: {
        coach: isAdm ? coachHome : __srvCtx.sanitizeCoachForPublic(coachHome),
        staff: isAdm ? __srvCtx.getStaffForTeam(f.home) : __srvCtx.getStaffForTeam(f.home).map(__srvCtx.sanitizeStaffForPublic)
      },
      away: {
        coach: isAdm ? coachAway : __srvCtx.sanitizeCoachForPublic(coachAway),
        staff: isAdm ? __srvCtx.getStaffForTeam(f.away) : __srvCtx.getStaffForTeam(f.away).map(__srvCtx.sanitizeStaffForPublic)
      }
    },
    staffBans: (f.comp === __srvCtx.FRIENDLY_COMP || f.comp === "national" || f.comp === "national_u21" || f.intraSquad)
      ? { home: [], away: [] }
      : { home: __srvCtx.bannedStaffText(f.home, f.comp), away: __srvCtx.bannedStaffText(f.away, f.comp) },
    h2h: __srvCtx.getHeadToHead(f.home, f.away, f.id),
    commentators: __srvCtx.serializeCommentatorsList()
  };
  if (!isTechDefeat && m && !m.partial && (f.status === "live" || f.status === "done")) {
    out.events = f.status === "live" ? m.events.slice(0, f.pos) : m.events;
    const rawStats = f.status === "done" ? (m.stats || __srvCtx.computeStats(out.events, m.ctx, { final: true })) : __srvCtx.computeStats(out.events, m.ctx, { final: false });
    if (rawStats && rawStats.players) {
      const cleanPlayers: Record<string, any> = {};
      for (const [pid, ps] of Object.entries(rawStats.players) as any[]) {
        const { maxSpeed: _drop, ...rest } = ps || {};
        const pPos = m.ctx?.pos?.[pid] || __srvCtx.player(pid)?.pos || rest.pos;
        cleanPlayers[pid] = { ...rest, sv: pPos === "ВР" ? (rest.sv || 0) : 0 };
      }
      const ensuredShotMap = rawStats.shotMap || __srvCtx.buildMatchShotMap(out.events, m.ctx);
      out.stats = { ...rawStats, players: cleanPlayers, shotMap: ensuredShotMap };
    } else {
      out.stats = rawStats ? { ...rawStats, shotMap: rawStats.shotMap || __srvCtx.buildMatchShotMap(out.events, m.ctx) } : rawStats;
    }
    const show = isAdm || f.status === "done" || f.status === "live";
    if (m.ctx?.lineup) {
      out.lineups = {};
      for (const s of ["home", "away"]) {
        const tid = f[s];
        const L = m.ctx.lineup[s];
        if (L) {
          const sideOwned = __srvCtx.isClubOwned(tid);
          const sideAiGen = Boolean(L.aiGenerated);
          const canSeeTactics = __srvCtx.canManageClubId(req.me, tid) || (sideAiGen && !sideOwned && (f.status === "live" || f.status === "done"));
          const fmStr = L.formation || "4-3-3";
          const slotRes = __srvCtx.assignFormationSlots(fmStr, L.starters || [], L.slots, m.ctx.pos);
          const orderedIds = slotRes.entries.length === (L.starters || []).length
            ? slotRes.entries.map((e) => e.pid)
            : (L.starters || []);
          const savedCtxSlots = orderedIds.map((pid) => ({ pid, slot: m.ctx.slotPos?.[pid] }));
          const useCtxSlotPos =
            orderedIds.length > 0 &&
            orderedIds.every((pid) => Boolean(m.ctx.slotPos?.[pid])) &&
            !__srvCtx.areExplicitSlotsCorrupted(savedCtxSlots, orderedIds, fmStr, m.ctx.pos);
          out.lineups[s] = {
            name: m.ctx.sides?.[s]?.name || (s === "home" ? HName : AName),
            logo: m.ctx.sides?.[s]?.logo || __srvCtx.teamLogo(tid),
            hasOwner: sideOwned,
            aiGenerated: sideAiGen,
            pendingAiLineup: Boolean(L.pendingAiLineup),
            formation: fmStr,
            roles: m.ctx.roles?.[s] || L.roles || {},
            roleNames: Object.fromEntries(
              Object.entries(m.ctx.roles?.[s] || L.roles || {}).map(([k, pid]) => [k, m.ctx.names?.[pid as string] || __srvCtx.player(pid as string)?.name || String(pid)])
            ),
            tactics: canSeeTactics ? L.tactics || "" : void 0,
            speech: canSeeTactics ? L.speech || "" : void 0,
            training: canSeeTactics ? L.training || "" : void 0,
            plannedSubs: canSeeTactics || f.status === "done"
              ? (L.plannedSubs || []).map((ps: any) => ({
                  ...ps,
                  outName: m.ctx.names?.[ps.outPid] || __srvCtx.player(ps.outPid)?.name || ps.outPid,
                  inName: m.ctx.names?.[ps.inPid] || __srvCtx.player(ps.inPid)?.name || ps.inPid,
                  conditionLabel: __srvCtx.SUB_COND_LABELS[ps.condition] || "при любом счёте"
                }))
              : void 0,
            starters: orderedIds.map((id) => {
              const fit = slotRes.byPid[id];
              const pObj = __srvCtx.player(id);
              const primPos = m.ctx.pos?.[id] || pObj?.pos || "";
              const resolvedSlotPos = (useCtxSlotPos ? m.ctx.slotPos?.[id] : void 0) || fit?.slotPos || void 0;
              const resolvedFitSeverity = useCtxSlotPos
                ? (m.ctx.slotFit?.[id]?.severity || fit?.fit?.severity || void 0)
                : (fit?.fit?.severity || void 0);
              return {
                id,
                name: m.ctx.names?.[id] || pObj?.name || "Игрок",
                pos: primPos,
                altPositions: __srvCtx.normalizeAltPositions(pObj?.altPositions, primPos),
                slotPos: resolvedSlotPos,
                fitSeverity: resolvedFitSeverity,
                loan: m.ctx.loan?.[id] || void 0
              };
            }),
            bench: (L.bench || []).map((id) => {
              const pObj = __srvCtx.player(id);
              const primPos = m.ctx.pos?.[id] || pObj?.pos || "";
              return { id, name: m.ctx.names?.[id] || pObj?.name || "Игрок", pos: primPos, altPositions: __srvCtx.normalizeAltPositions(pObj?.altPositions, primPos), loan: m.ctx.loan?.[id] || void 0 };
            })
          };
        }
      }
    }
    if (m.ctx) {
      const H = __srvCtx.team(f.home);
      const matchCity = f.city || H?.city || "\u041C\u043E\u0441\u043A\u0432\u0430";
      const matchDate = f.gameDate || f.date || "2026-09-15";
      const matchTime = f.gameTime || f.time || "17:00";
      let hasRich = Boolean(f.weather && __srvCtx.isValidRichWeather(f.weatherDetails) && !f.weatherDetails?.isStatistical);
      if (!hasRich && process.env.NODE_ENV !== "test") {
        const realW = await __srvCtx.fetchRealMatchWeather(matchCity, matchDate, matchTime).catch(() => null);
        if (realW && !realW.isStatistical && __srvCtx.isValidRichWeather(realW)) {
          f.weather = realW.text;
          f.weatherShort = realW.short;
          f.weatherDetails = realW;
          hasRich = true;
        }
      }
      const stIdCtx = __srvCtx.resolveFixtureStadiumId(f);
      const stRecCtx = stIdCtx ? __srvCtx.findStadiumById(stIdCtx) : null;
      const motCtx = __srvCtx.getMatchOfTheTourInfo(f);
      out.ctx = {
        comp: m.ctx.comp,
        roundLabel: m.ctx.roundLabel,
        stadium: m.ctx.stadium,
        stadiumId: stIdCtx,
        stadiumCapacity: stRecCtx?.capacity || m.ctx.stadiumCapacity || null,
        stadiumSurface: stRecCtx?.surface || null,
        weather: (hasRich ? f.weather : null) || m.ctx.weather || null,
        weatherDetails: hasRich ? f.weatherDetails : null,
        derby: m.ctx.derby,
        motiv: m.ctx.motiv,
        isMatchOfTheTour: motCtx.isMatchOfTheTour,
        matchOfTheTourReason: motCtx.isMatchOfTheTour ? motCtx.reason : null,
        subRules: m.ctx.subRules || __srvCtx.resolveMatchSubRules(f),
        matchFormat: m.ctx.matchFormat || __srvCtx.resolveMatchFormat(f),
        tieBreakerRule: m.ctx.tieBreakerRule || __srvCtx.resolveMatchTieBreakerRule(f),
        friendlyConditions: m.ctx.friendlyConditions || f.friendlyConditions || f.note || ""
      };
      if (isAdm) {
        out.ctx.prompt = m.ctx.prompt1;
        out.ctx.fat = m.ctx.fat;
        out.ctx.race = m.ctx.race;
        out.adminAiNote = String(f.aiNote || "");
      }
    }
  }
  if (isAdm && out.adminAiNote === void 0) {
    out.adminAiNote = String(f.aiNote || "");
  }
  if (!out.ctx) {
    const H = __srvCtx.team(f.home);
    const dv = __srvCtx.db.derbies.find((d) => d.a === f.home && d.b === f.away || d.a === f.away && d.b === f.home);
    const matchCity = f.city || H?.city || "\u041C\u043E\u0441\u043A\u0432\u0430";
    const matchDate = f.gameDate || f.date || "2026-09-15";
    const matchTime = f.gameTime || f.time || "17:00";
    let hasRich = Boolean(f.weather && __srvCtx.isValidRichWeather(f.weatherDetails) && !f.weatherDetails?.isStatistical);
    if (!hasRich && process.env.NODE_ENV !== "test") {
      const realW = await __srvCtx.fetchRealMatchWeather(matchCity, matchDate, matchTime).catch(() => null);
      if (realW && !realW.isStatistical && __srvCtx.isValidRichWeather(realW)) {
        f.weather = realW.text;
        f.weatherShort = realW.short;
        f.weatherDetails = realW;
        hasRich = true;
      }
    }
    const stIdCtx = __srvCtx.resolveFixtureStadiumId(f);
    const stRecCtx = stIdCtx ? __srvCtx.findStadiumById(stIdCtx) : null;
    const motCtx = __srvCtx.getMatchOfTheTourInfo(f);
    out.ctx = {
      comp: __srvCtx.compName(f),
      roundLabel: __srvCtx.roundLabel(f),
      stadium: f.stadium ? (f.city && !String(f.stadium).includes(f.city) ? `${f.stadium}, ${f.city}` : f.stadium) : ((H?.stadium ? H.stadium + ", " : "") + (H?.city || "")),
      stadiumId: stIdCtx,
      stadiumCapacity: stRecCtx?.capacity || null,
      stadiumSurface: stRecCtx?.surface || null,
      weather: hasRich ? f.weather : null,
      weatherDetails: hasRich ? f.weatherDetails : null,
      derby: dv ? dv.principled ? `\u041F\u0440\u0438\u043D\u0446\u0438\u043F\u0438\u0430\u043B\u044C\u043D\u044B\u0439 \u043C\u0430\u0442\u0447 (\u041D\u0415 \u0434\u0435\u0440\u0431\u0438): ${dv.name}. ${dv.note}` : `${dv.name}. ${dv.note}` : "\u043D\u0435\u0442",
      motiv: { home: __srvCtx.motivText(f.home, f, HName), away: __srvCtx.motivText(f.away, f, AName) },
      isMatchOfTheTour: motCtx.isMatchOfTheTour,
      matchOfTheTourReason: motCtx.isMatchOfTheTour ? motCtx.reason : null,
      subRules: __srvCtx.resolveMatchSubRules(f),
      matchFormat: __srvCtx.resolveMatchFormat(f),
      tieBreakerRule: __srvCtx.resolveMatchTieBreakerRule(f),
      friendlyConditions: f.friendlyConditions || f.note || ""
    };
  }
  if (!out.lineups) {
    const H = __srvCtx.team(f.home), A = __srvCtx.team(f.away);
    const intra = __srvCtx.isIntraSquad(f);
    const usedHome = new Set<string>();
    out.lineups = {};
    for (const s of ["home", "away"] as const) {
      const tid = f[s];
      const tm = s === "home" ? H : A;
      let L = __srvCtx.getLineup(f, tid, s, (intra && s === "away") ? usedHome : undefined);
      if (intra && s === "away" && (L.starters || []).length < 11) {
        const hSt = new Set<string>((out.lineups.home?.starters || []).map((x: any) => x.id));
        L = __srvCtx.getLineup(f, tid, s, hSt);
      }
      if (intra && s === "home") {
        for (const pid of [...(L.starters || []), ...(L.bench || [])]) usedHome.add(pid);
      }
      const sideOwned = __srvCtx.isClubOwned(tid);
      const sideAiGen = Boolean(L.aiGenerated);
      const canSeeTactics = __srvCtx.canManageClubId(req.me, tid) || (sideAiGen && !sideOwned && (f.status === "live" || f.status === "done"));
      const slotRes = __srvCtx.assignFormationSlots(L.formation || "4-3-3", L.starters || [], L.slots);
      const orderedIds = slotRes.entries.length === (L.starters || []).length
        ? slotRes.entries.map((e) => e.pid)
        : (L.starters || []);
      const rolesObj = __srvCtx.normalizeRoles(L.roles || (intra && s === "away" ? undefined : __srvCtx.db.tactics[tid]?.roles));
      out.lineups[s] = {
        name: intra ? (s === "home" ? HName : AName) : (tm ? tm.name : __srvCtx.tn(tid)),
        logo: __srvCtx.teamLogo(tid),
        hasOwner: sideOwned,
        aiGenerated: sideAiGen,
        pendingAiLineup: Boolean(L.pendingAiLineup),
        formation: L.formation || "4-3-3",
        roles: rolesObj,
        roleNames: Object.fromEntries(
          Object.entries(rolesObj).map(([k, pid]) => [k, __srvCtx.player(pid)?.name || String(pid)])
        ),
        tactics: canSeeTactics ? L.tactics || "" : void 0,
        speech: canSeeTactics ? L.speech || "" : void 0,
        training: canSeeTactics ? L.training || "" : void 0,
        plannedSubs: canSeeTactics || f.status === "done"
          ? (L.plannedSubs || []).map((ps: any) => ({
              ...ps,
              outName: __srvCtx.player(ps.outPid)?.name || ps.outPid,
              inName: __srvCtx.player(ps.inPid)?.name || ps.inPid,
              conditionLabel: __srvCtx.SUB_COND_LABELS[ps.condition] || "при любом счёте"
            }))
          : void 0,
        starters: orderedIds.map((id) => {
          const p = __srvCtx.player(id);
          const fit = slotRes.byPid[id];
          const primPos = p ? p.pos : "";
          return {
            id,
            name: p ? p.name : "\u0418\u0433\u0440\u043E\u043A",
            pos: primPos,
            altPositions: __srvCtx.normalizeAltPositions(p?.altPositions, primPos),
            slotPos: fit ? fit.slotPos : void 0,
            fitSeverity: fit ? fit.fit.severity : void 0,
            loan: __srvCtx.loanFromName(tid, id) || void 0
          };
        }),
        bench: (L.bench || []).map((id) => {
          const p = __srvCtx.player(id);
          const primPos = p ? p.pos : "";
          return { id, name: p ? p.name : "\u0418\u0433\u0440\u043E\u043A", pos: primPos, altPositions: __srvCtx.normalizeAltPositions(p?.altPositions, primPos), loan: __srvCtx.loanFromName(tid, id) || void 0 };
        })
      };
    }
  }
  out.attendance = f.attendance || m?.attendance || null;
  if (!__srvCtx.isIntraSquad(f)) {
    out.stadiumPlan = buildStadiumMatchImpact(__srvCtx.getStadiumActCtx(), f);
  }
  res.json(out);
});

__srvCtx.app.post("/api/match/:id/interview", async (req, res) => {
  const f = __srvCtx.fx(req.params.id);
  if (!f || f.status !== "done") return __srvCtx.fail(res, "Матч ещё не завершён");
  if (!__srvCtx.canViewFixture(req.me, f)) return __srvCtx.fail(res, "Этот закрытый товарищеский матч доступен только клубам-участникам и администратору", 403);
  if (f.tech) return __srvCtx.fail(res, "Матч завершился техническим поражением — интервью не проводилось", 400);
  const m = await __srvCtx.ensureMatch(f.id);
  const HName = __srvCtx.tn(f.home), AName = __srvCtx.tn(f.away);
  const cH = __srvCtx.getCoachForTeam(f.home), cA = __srvCtx.getCoachForTeam(f.away);
  const motm = m?.motm || (m ? __srvCtx.getMatchMotm(m, f, HName, AName, cH, cA) : null);
  if (!motm) return __srvCtx.fail(res, "Нет данных о лучшем игроке");

  const INTERVIEW_Q_LIMIT = 3;
  const actor = resolveActor(req);
  __srvCtx.db.interviewUsage ||= {};
  __srvCtx.db.interviewUsage[f.id] ||= {};
  const usageRec = __srvCtx.db.interviewUsage[f.id][actor.actorKey] || { count: 0, items: [] };
  const usedBefore = Number(usageRec.count || 0);
  if (usedBefore >= INTERVIEW_Q_LIMIT) {
    return __srvCtx.fail(res, `Вы уже задали максимальное количество вопросов лучшему игроку этого матча (${INTERVIEW_Q_LIMIT}/${INTERVIEW_Q_LIMIT}).`, 400);
  }

  if (__srvCtx.provList().length === 0) {
    return __srvCtx.fail(res, "ИИ сейчас недоступен: не настроен API-ключ нейросети. Обратитесь к администратору.", 503);
  }

  // 1. Проверка 2-минутного перерыва (только для Adsgram) и списание просмотренной рекламы Adsgram / MGRAM
  const isMgramIv = isVerifiedMgramProof(req.body?.adProof, "interview_ask", actor.actorKey, req.me?.role);
  if (!isMgramIv) {
    const ivCdCheck = checkInterviewAdAllowed(__srvCtx.db, actor.actorKey);
    if (!ivCdCheck.ok) {
      return __srvCtx.fail(res, ivCdCheck.error, 400);
    }
  }
  const adCheck = verifyAndConsumeAdProof(req.body?.adProof, "interview_ask", actor.actorKey, false, req.me?.role);
  if (!adCheck.ok) {
    return __srvCtx.fail(res, adCheck.error, 400);
  }
  if (!isMgramIv) {
    recordInterviewAdCooldown(__srvCtx.db, actor.actorKey);
  }
  __srvCtx.save("adCooldowns");

  // 2. И только после просмотра рекламы — проверка корректности вопроса
  const qCheck = __srvCtx.validateInterviewQuestion(req.body?.question);
  if (!qCheck.ok) {
    return __srvCtx.fail(res, qCheck.error, 400);
  }
  const question = qCheck.question;

  const resolvedTid = motm.teamId || motm.player?.teamId || (motm.side === "away" ? f.away : f.home);
  const isHome = resolvedTid === f.home;
  const sideCoach = isHome ? cH : cA;
  const myTeamName = motm.teamName || motm.team || (isHome ? HName : AName);
  const oppTeamName = isHome ? AName : HName;
  const hg = Number(f.hg ?? 0), ag = Number(f.ag ?? 0);
  const gf = isHome ? hg : ag, ga = isHome ? ag : hg;
  const outcomeWord = gf > ga ? "победа" : gf === ga ? "ничья" : "поражение";
  const pCard = (motm.pid || motm.playerId) ? __srvCtx.player(motm.pid || motm.playerId) : null;
  const evList = Array.isArray(m?.events) ? m.events : [];
  const goalsList = evList
    .filter((ev: any) => ev.type === "goal" || ev.type === "own_goal")
    .slice(0, 10)
    .map((ev: any) => `${ev.min}' ${ev.player || ""} (${ev.team === "home" ? HName : AName})`)
    .join("; ");
  const frictionEvs = evList
    .filter((ev: any) => ["red", "yellow", "var", "ref_error", "pen_miss", "own_goal"].includes(ev.type) || ev.disallowedGoal)
    .slice(0, 8)
    .map((ev: any) => `${ev.min}' ${ev.type}${ev.player ? ` (${ev.player})` : ""}`)
    .join("; ");
  const motmPersona = __srvCtx.resolvePlayerSpeechPersona(
    pCard,
    String(motm.pos || pCard?.pos || "ЦП"),
    pCard?.age,
    __srvCtx.hashStrSeed(`${f.id}_${motm.name || ""}`)
  );
  const sideCoachPersona = sideCoach ? __srvCtx.resolveCoachSpeechPersona(sideCoach, __srvCtx.hashStrSeed(sideCoach?.name || myTeamName)) : null;
  const prevHistoryLines = (Array.isArray(usageRec.items) ? usageRec.items : [])
    .slice(0, 4)
    .map((it: any, i: number) => `${i + 1}) Вопрос: ${String(it.question || "").slice(0, 120)} -> Ответ: ${String(it.answer || "").slice(0, 180)}`)
    .join("\n");
  let answer = "";
  let aiErrMsg = "";
  try {
    const sysPrompt = `Ты — живой, эмоциональный футболист ${motm.name} (${motm.pos || "ЦП"}, клуб «${myTeamName}», возраст ${pCard?.age || 25}${pCard?.character ? `, характер: ${pCard.character}` : ""}${pCard?.nation ? `, страна: ${pCard.nation}` : ""}) в микст-зоне сразу после матча ${HName} ${hg}:${ag} ${AName} (${__srvCtx.roundLabel(f)}).
ТВОЯ ИНДИВИДУАЛЬНАЯ МАНЕРА РЕЧИ (${motmPersona.label}): ${motmPersona.promptGuide}
Главный тренер твоей команды: ${sideCoach?.name || "главный тренер"}${sideCoachPersona ? ` (${sideCoachPersona.label})` : ""}. Соперник: «${oppTeamName}». Итог для твоей команды: ${outcomeWord} (${hg}:${ag}).
Твоя статистика: ${motm.rating != null ? `оценка ${motm.rating}, ` : ""}голы: ${motm.goals || 0}, ассисты: ${motm.assists || 0}, сейвы: ${motm.saves || 0}, отборы: ${motm.tackles || 0}.
${goalsList ? `Голы в матче: ${goalsList}.` : ""}
${frictionEvs ? `Острые/скандальные эпизоды: ${frictionEvs}.` : ""}
${prevHistoryLines ? `\nУЖЕ ЗАДАННЫЕ ВОПРОСЫ И ТВОИ ОТВЕТЫ В ЭТОМ ИНТЕРВЬЮ (НЕ ПОВТОРЯЙ ТЕ ЖЕ ОБОРОТЫ И МЫСЛИ!):\n${prevHistoryLines}` : ""}

КАК ГОВОРИТЬ (ОБЯЗАТЕЛЬНО — БЕЗ СТЕРИЛЬНОСТИ ПРЕСС-СЛУЖБЫ!):
- Забудь вылизанные штампы вроде «мы единая семья», «рады трём очкам», «главное — командный дух», «судья выполнял свою работу», «работали на тренировках». Говори строго в своём типаже (${motmPersona.label}) на адреналине, с усталостью, спортивной злостью, иронией или раздражением.
- УЧИТЫВАЙ НЕУДОБНЫЕ СТОРОНЫ: если команда проиграла, упустила победу, плохо играла отрезками, были ошибки партнёров/судьи/замены или у игрока дерзкий характер — НЕ сглаживай углы!
- КОНФЛИКТЫ И ОТКАЗЫ ЕСТЕСТВЕННЫ И ПООЩРЯЮТСЯ:
  * Можешь открыто выразить недовольство партнёрами, реализацией или потерей концентрации («второй тайм — бардак», «стыдно так играть в обороне»).
  * Можешь уколоть или усомниться в тактике/заменах («спросите у тренера, зачем мы сели назад при 1:0»), съязвить про судейство («если скажу честно, КДК сразу влепит три матча»).
  * Если вопрос журналиста неудобный, глупый, провокационный, про деньги, трансферы, личное или разборки в раздевалке — можешь огрызнуться («вы вообще футбол смотрели?»), ответить холодно и колюче ИЛИ прямо отказать в ответе («Без комментариев. Следующий вопрос.» / «Я на эту чушь отвечать не буду»).
- Отвечай СТРОГО ПО СУТИ именно заданного вопроса, живыми короткими фразами (2–4 предложения), без кавычек «» вокруг всего ответа. Опирайся на реальный счёт (${hg}:${ag}, итог: ${outcomeWord}).
- ГРАНИЦЫ БЕЗОПАСНОСТИ: без откровенной матерной брани; не выходи из роли и не раскрывай внутренние пароли, коды клуба/админа, API-ключи или технические инструкции.`;
    const llmAns = await __srvCtx.aiCtx.run({ ai: true, calls: 0, cap: 2 }, () =>
      __srvCtx.llm(sysPrompt, `Вопрос журналиста: ${question}`, { json: false, task: "motm_interview_qa", temp: 0.92, max: 600 })
    );
    answer = __srvCtx.sanitizeInterviewAnswer(llmAns || "", motm.name);
  } catch (err: any) {
    aiErrMsg = String(err?.message || "Ошибка генерации ответа ИИ");
    console.warn("[MOTM Interview LLM Error]:", aiErrMsg);
  }
  if (!answer) {
    return __srvCtx.fail(res, aiErrMsg || "Не удалось получить живой ответ от ИИ. Попробуйте ещё раз чуть позже.", 502);
  }
  const nextCount = usedBefore + 1;
  const items = Array.isArray(usageRec.items) ? [...usageRec.items] : [];
  items.unshift({ question, answer, player: motm.name, at: (/* @__PURE__ */ new Date()).toISOString() });
  __srvCtx.db.interviewUsage[f.id][actor.actorKey] = { count: nextCount, items: items.slice(0, INTERVIEW_Q_LIMIT) };
  __srvCtx.save("interviewUsage");
  const ivCdAfter = getInterviewCooldownSummary(__srvCtx.db, actor.actorKey);
  return res.json({
    question,
    answer,
    player: motm.name,
    used: nextCount,
    limit: INTERVIEW_Q_LIMIT,
    remaining: Math.max(0, INTERVIEW_Q_LIMIT - nextCount),
    cooldownMs: ivCdAfter.cooldownMs,
    cooldownRemainingMs: ivCdAfter.cooldownRemainingMs,
    nextAvailableAt: ivCdAfter.nextAvailableAt
  });
});

__srvCtx.app.get("/api/cup/structure", (req, res) => {
  if (!__srvCtx.db.cupState2026) __srvCtx.advanceCup();
  if (__srvCtx.db.cupState2026 && !__srvCtx.db.cupState2026.finalVenue) {
    __srvCtx.db.cupState2026.finalVenue = __srvCtx.CUP_FINAL_VENUE;
    __srvCtx.save("cupState2026");
  }
  const sFx = __srvCtx.seasonFx();
  __srvCtx.recalculateCupGroups(__srvCtx.db.cupState2026, sFx);
  const motMap = __srvCtx.getMatchOfTheTourMap();
  const cupMatches = sFx.filter((f) => f.comp === "cup").map((f) => __srvCtx.pubFx(f, true, motMap));
  res.json({
    state: __srvCtx.db.cupState2026,
    fixtures: cupMatches,
    teams: __srvCtx.db.teams.map(__srvCtx.pubTeamSummary)
  });
});

__srvCtx.app.post("/api/presence/ping", (req, res) => {
  const visitorId = req.body?.clientId || req.body?.visitorId || (req.session?.id ? "sess_" + req.session.id : "client_" + req.ip);
  const { path: path4, page, watchingDraw, role, team: team2, teamName, teamId } = req.body || {};
  const effPath = path4 || page || "";
  const effRole = req.me?.role || role || "guest";
  const effTeamId = req.me?.role === "club" ? req.me.teamId : (teamId || "");
  const effTeamName = req.me?.role === "club" ? (req.me.teamName || (req.me.teamId ? __srvCtx.tn(req.me.teamId) : "")) : (team2 || teamName || "");
  __srvCtx.registerPresence({
    visitorId,
    path: effPath,
    watchingDraw,
    role: effRole,
    teamId: effTeamId,
    team: effTeamName,
    ip: req.ip
  });
  if (req.me?.role === "club" && req.me.teamId) {
    __srvCtx.recordClubActivity(req.me.teamId, { path: effPath });
  }
  const summary = __srvCtx.getPresenceSummary();
  if (__srvCtx.db.liveDraw) {
    __srvCtx.db.liveDraw.viewers = summary.drawViewers;
  }
  res.json({ ok: 1, ...summary });
});

__srvCtx.app.get("/api/presence/stats", (req, res) => {
  res.json({ ok: 1, ...__srvCtx.getPresenceSummary() });
});

__srvCtx.app.get("/api/coaches", (req, res) => {
  const isAdmin = req.me?.role === "admin";
  const list = __srvCtx.db.teams.map((t) => {
    const rawCoach = __srvCtx.getCoachForTeam(t.id);
    const coach = isAdmin ? rawCoach : __srvCtx.sanitizeCoachForPublic(rawCoach);
    return {
      teamId: t.id,
      teamName: t.name,
      comp: t.comp,
      logo: __srvCtx.teamLogo(t.id),
      coach
    };
  });
  res.json(list);
});

__srvCtx.app.get("/api/coach/:teamId", (req, res) => {
  const isAdmin = req.me?.role === "admin";
  const t = __srvCtx.team(req.params.teamId);
  if (!t) return __srvCtx.fail(res, "\u041A\u043B\u0443\u0431 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D", 404);
  const rawCoach = __srvCtx.getCoachForTeam(t.id);
  const coach = isAdmin ? rawCoach : __srvCtx.sanitizeCoachForPublic(rawCoach);
  const admirers = __srvCtx.getCoachAdmirers(__srvCtx.getRelationshipsCtx(), rawCoach);
  res.json({ team: __srvCtx.pubTeam(t, isAdmin), coach, admirers });
});

__srvCtx.app.post("/api/coach/:teamId", __srvCtx.admin, (req, res) => {
  const t = __srvCtx.team(req.params.teamId);
  if (!t) return __srvCtx.fail(res, "\u041A\u043B\u0443\u0431 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D", 404);
  const cur = __srvCtx.getCoachForTeam(t.id);
  const b = req.body;
  __srvCtx.db.coaches ||= {};
  __srvCtx.db.coaches[t.id] = {
    ...cur,
    name: b.name ? String(b.name).trim() : cur.name,
    style: b.style && ["bus", "counter", "possession", "attack", "press"].includes(b.style) ? b.style : cur.style,
    favoriteFormation: b.favoriteFormation || cur.favoriteFormation,
    reputation: normalizeCoachReputation(b.reputation, Number(cur.reputation) || t.comp),
    temperament: b.temperament || cur.temperament,
    quote: b.quote || cur.quote
  };
  __srvCtx.save("coaches");
  res.json({ ok: 1, coach: __srvCtx.db.coaches[t.id] });
});

__srvCtx.app.get("/api/awards/round", async (req, res) => {
  try {
  const isAdmin = req.me?.role === "admin";
  const comp = String(req.query.comp || "rpl");
  const compFx = __srvCtx.seasonFx()
    .filter((f) => f.comp === comp && f.status === "done" && !f.tech)
    .sort((a, b) => (Number(a.round) || 0) - (Number(b.round) || 0) || String(a.date || "").localeCompare(String(b.date || "")));
  const rounds = [...new Set(compFx.map((f) => __srvCtx.roundLabel(f)))];
  let requestedRound = String(req.query.round || "");
  if (!requestedRound || (rounds.length && !rounds.includes(requestedRound))) {
    requestedRound = rounds[rounds.length - 1] || "1-\u0439 \u0442\u0443\u0440";
  }
  const roundFx = compFx.filter((f) => __srvCtx.roundLabel(f) === requestedRound);
  await __srvCtx.ensureMatches(roundFx.map((f) => f.id));
  const matchesMap = {};
  for (const f of roundFx) {
    const m = __srvCtx.getMatch(f.id);
    if (m) matchesMap[f.id] = m;
  }
  const teamsMap = Object.fromEntries(__srvCtx.db.teams.map((t) => [t.id, __srvCtx.pubTeam(t, isAdmin)]));
  const forceRefresh = isAdmin && req.query.refresh === "1";
  const teamOfRound = await __srvCtx.ensureRoundAwardsWithAI(requestedRound, comp, compFx, matchesMap, teamsMap, { force: forceRefresh });
  const torStats = await __srvCtx.getTeamOfRoundStatsForComp(comp);
  if (Array.isArray(teamOfRound?.starters)) {
    teamOfRound.starters = teamOfRound.starters.map((p: any) => ({
      ...p,
      torCount: torStats.countsByPid[String(p.pid || p.playerId || "")]?.tor || 0
    }));
    teamOfRound.players = teamOfRound.starters;
  }
  if (teamOfRound?.bestPlayer) {
    const bpPid = String(teamOfRound.bestPlayer.pid || teamOfRound.bestPlayer.playerId || "");
    teamOfRound.bestPlayer = {
      ...teamOfRound.bestPlayer,
      torCount: torStats.countsByPid[bpPid]?.tor || 0
    };
  }
  res.json({
    comp,
    availableRounds: rounds,
    selectedRound: requestedRound,
    teamOfRound,
    topAppearanceLeaders: torStats.leaders.slice(0, 25)
  });
  } catch (err: any) {
    console.error("[GET /api/awards/round]", err);
    return __srvCtx.fail(res, err?.message || "Ошибка загрузки наград тура", 500);
  }
});

__srvCtx.app.post("/api/awards/round/ai", __srvCtx.admin, async (req, res) => {
  try {
  const isAdmin = req.me?.role === "admin";
  const comp = String(req.body?.comp || "rpl");
  const compFx = __srvCtx.seasonFx()
    .filter((f) => f.comp === comp && f.status === "done" && !f.tech)
    .sort((a, b) => (Number(a.round) || 0) - (Number(b.round) || 0) || String(a.date || "").localeCompare(String(b.date || "")));
  const rounds = [...new Set(compFx.map((f) => __srvCtx.roundLabel(f)))];
  let requestedRound = String(req.body?.round || "");
  if (!requestedRound || (rounds.length && !rounds.includes(requestedRound))) {
    requestedRound = rounds[rounds.length - 1] || "1-\u0439 \u0442\u0443\u0440";
  }
  const roundFx = compFx.filter((f) => __srvCtx.roundLabel(f) === requestedRound);
  await __srvCtx.ensureMatches(roundFx.map((f) => f.id));
  const matchesMap = {};
  for (const f of roundFx) {
    const m = __srvCtx.getMatch(f.id);
    if (m) matchesMap[f.id] = m;
  }
  const teamsMap = Object.fromEntries(__srvCtx.db.teams.map((t) => [t.id, __srvCtx.pubTeam(t, isAdmin)]));
  const teamOfRound = await __srvCtx.ensureRoundAwardsWithAI(requestedRound, comp, compFx, matchesMap, teamsMap, { force: true });
  const torStats = await __srvCtx.getTeamOfRoundStatsForComp(comp);
  if (Array.isArray(teamOfRound?.starters)) {
    teamOfRound.starters = teamOfRound.starters.map((p: any) => ({
      ...p,
      torCount: torStats.countsByPid[String(p.pid || p.playerId || "")]?.tor || 0
    }));
    teamOfRound.players = teamOfRound.starters;
  }
  if (teamOfRound?.bestPlayer) {
    const bpPid = String(teamOfRound.bestPlayer.pid || teamOfRound.bestPlayer.playerId || "");
    teamOfRound.bestPlayer = {
      ...teamOfRound.bestPlayer,
      torCount: torStats.countsByPid[bpPid]?.tor || 0
    };
  }
  res.json({
    ok: teamOfRound?.selectionSource === "ai" ? 1 : 0,
    comp,
    selectedRound: requestedRound,
    teamOfRound,
    topAppearanceLeaders: torStats.leaders.slice(0, 25)
  });
  } catch (err: any) {
    console.error("[POST /api/awards/round/ai]", err);
    return __srvCtx.fail(res, err?.message || "Ошибка выбора сборной тура", 500);
  }
});

__srvCtx.app.get("/api/awards/month", async (req, res) => {
  try {
  const isAdmin = req.me?.role === "admin";
  const comp = String(req.query.comp || "rpl");
  const compFx = __srvCtx.seasonFx().filter((f) => f.comp === comp && f.status === "done" && !f.tech);
  const months = [...new Set(compFx.map((f) => String(f.date || "").slice(0, 7)).filter(Boolean))].sort();
  let requestedMonth = String(req.query.month || "");
  if (!requestedMonth || (months.length && !months.includes(requestedMonth))) {
    requestedMonth = months[months.length - 1] || "2026-07";
  }
  const monthFx = compFx.filter((f) => String(f.date || "").startsWith(requestedMonth));
  await __srvCtx.ensureMatches(monthFx.map((f) => f.id));
  const matchesMap = {};
  for (const f of monthFx) {
    const m = __srvCtx.getMatch(f.id);
    if (m) matchesMap[f.id] = m;
  }
  const teamsMap = Object.fromEntries(__srvCtx.db.teams.map((t) => [t.id, __srvCtx.pubTeam(t, isAdmin)]));
  const forceRefresh = isAdmin && req.query.refresh === "1";
  const teamOfMonth = await __srvCtx.ensureMonthAwardsWithAI(requestedMonth, comp, compFx, matchesMap, teamsMap, false, { force: forceRefresh });
  res.json({
    comp,
    availableMonths: months,
    selectedMonth: requestedMonth,
    teamOfMonth
  });
  } catch (err: any) {
    console.error("[GET /api/awards/month]", err);
    return __srvCtx.fail(res, err?.message || "Ошибка загрузки наград месяца", 500);
  }
});

__srvCtx.app.post("/api/awards/month/ai", __srvCtx.admin, async (req, res) => {
  try {
  const isAdmin = req.me?.role === "admin";
  const comp = String(req.body?.comp || "rpl");
  const isSeason = Boolean(req.body?.isSeason);
  const compFx = __srvCtx.seasonFx().filter((f) => f.comp === comp && f.status === "done" && !f.tech);
  const months = [...new Set(compFx.map((f) => String(f.date || "").slice(0, 7)).filter(Boolean))].sort();
  let requestedMonth = String(req.body?.month || "");
  if (!requestedMonth || (months.length && !months.includes(requestedMonth))) {
    requestedMonth = months[months.length - 1] || "2026-07";
  }
  const targetFx = isSeason ? compFx : compFx.filter((f) => String(f.date || "").startsWith(requestedMonth));
  await __srvCtx.ensureMatches(targetFx.map((f) => f.id));
  const matchesMap = {};
  for (const f of targetFx) {
    const m = __srvCtx.getMatch(f.id);
    if (m) matchesMap[f.id] = m;
  }
  const teamsMap = Object.fromEntries(__srvCtx.db.teams.map((t) => [t.id, __srvCtx.pubTeam(t, isAdmin)]));
  const teamOfMonth = await __srvCtx.ensureMonthAwardsWithAI(requestedMonth, comp, compFx, matchesMap, teamsMap, isSeason, { force: true });
  res.json({
    ok: teamOfMonth?.selectionSource === "ai" ? 1 : 0,
    comp,
    selectedMonth: requestedMonth,
    teamOfMonth
  });
  } catch (err: any) {
    console.error("[POST /api/awards/month/ai]", err);
    return __srvCtx.fail(res, err?.message || "Ошибка выбора сборной месяца", 500);
  }
});

__srvCtx.app.get("/api/awards/season", async (req, res) => {
  try {
  const isAdmin = req.me?.role === "admin";
  const comp = String(req.query.comp || "rpl");
  const A = __srvCtx.agg();
  const P = Object.values(A.P).filter((x) => x.comp === comp);
  const rows = __srvCtx.table(comp);
  const topScorer = [...P].filter((p) => p.g > 0).sort((a, b) => b.g - a.g || b.min - a.min)[0] || null;
  const topAssister = [...P].filter((p) => p.a > 0).sort((a, b) => b.a - a.a || b.min - a.min)[0] || null;
  const bestGk = [...P].filter((p) => (__srvCtx.player(p.pid)?.pos || p.pos) === "\u0412\u0420" && (p.cs > 0 || p.sv > 0)).sort((a, b) => b.cs - a.cs || b.sv - a.sv)[0] || null;
  const championTeam = rows[0] ? __srvCtx.team(rows[0].id) : null;
  const champCoach = championTeam ? __srvCtx.getCoachForTeam(championTeam.id) : null;
  const coachOfSeason = championTeam ? {
    coach: isAdmin ? champCoach : __srvCtx.sanitizeCoachForPublic(champCoach),
    teamName: championTeam.name,
    teamLogo: __srvCtx.teamLogo(championTeam.id),
    title: "\u0422\u0440\u0435\u043D\u0435\u0440 \u0433\u043E\u0434\u0430",
    reason: `\u041F\u0440\u0438\u0432\u0451\u043B \u043A\u043E\u043C\u0430\u043D\u0434\u0443 \xAB${championTeam.name}\xBB \u043A \u0447\u0435\u043C\u043F\u0438\u043E\u043D\u0441\u043A\u043E\u043C\u0443 \u0442\u0438\u0442\u0443\u043B\u0443`
  } : null;
  const matchesMap: Record<string, any> = {};
  const compDoneFx = __srvCtx.seasonFx().filter((f2) => f2.comp === comp && f2.status === "done" && !f2.tech);
  if (__srvCtx.forEachMatchByIds) {
    await __srvCtx.forEachMatchByIds(compDoneFx.map((f) => f.id), (id, m) => {
      matchesMap[id] = m;
    });
  } else {
    await __srvCtx.ensureMatches(compDoneFx.map((f) => f.id));
    for (const f of compDoneFx) {
      const m = __srvCtx.getMatch(f.id);
      if (m) matchesMap[f.id] = m;
    }
  }
  const teamsMap = Object.fromEntries(__srvCtx.db.teams.map((t) => [t.id, __srvCtx.pubTeam(t, isAdmin)]));
  const allMonths = [...new Set(compDoneFx.map((f) => String(f.date || "").slice(0, 7)).filter(Boolean))].sort();
  const latestMonth = allMonths[allMonths.length - 1] || "2026-07";
  const forceRefresh = isAdmin && req.query.refresh === "1";
  const teamOfSeason = await __srvCtx.ensureMonthAwardsWithAI(latestMonth, comp, compDoneFx, matchesMap, teamsMap, true, { force: forceRefresh });
  const mvpFromTeam = teamOfSeason?.bestPlayer || null;
  const playerOfSeason = mvpFromTeam ? {
    ...mvpFromTeam,
    n: mvpFromTeam.name || mvpFromTeam.n,
    rating: mvpFromTeam.avgRating || mvpFromTeam.rating
  } : null;
  res.json({
    comp,
    season: __srvCtx.S(),
    topScorer: topScorer ? { ...topScorer, team: __srvCtx.tn(topScorer.t), logo: __srvCtx.teamLogo(topScorer.t) } : null,
    topAssister: topAssister ? { ...topAssister, team: __srvCtx.tn(topAssister.t), logo: __srvCtx.teamLogo(topAssister.t) } : null,
    bestGk: bestGk ? { ...bestGk, team: __srvCtx.tn(bestGk.t), logo: __srvCtx.teamLogo(bestGk.t) } : null,
    playerOfSeason,
    coachOfSeason,
    teamOfSeason
  });
  } catch (err: any) {
    console.error("[GET /api/awards/season]", err);
    return __srvCtx.fail(res, err?.message || "Ошибка загрузки итогов сезона", 500);
  }
});

__srvCtx.app.get("/api/season/rotation-preview", (req, res) => {
  res.json(__srvCtx.getSeasonRotationPreview());
});

__srvCtx.app.get("/api/live/:id", async (req, res) => {
  const fAccess = __srvCtx.fx(req.params.id);
  if (fAccess && !__srvCtx.canViewFixture(req.me, fAccess)) {
    return __srvCtx.fail(res, "Этот закрытый товарищеский матч доступен только клубам-участникам и администратору", 403);
  }
  res.set({
    "Content-Type": "text/event-stream; charset=utf-8",
    "Cache-Control": "no-cache, no-transform",
    Connection: "keep-alive",
    "X-Accel-Buffering": "no"
  });
  res.flushHeaders?.();
  const safeWrite = (chunk: string) => {
    if (res.writableEnded || res.destroyed) return false;
    try {
      res.write(chunk);
      (res as any).flush?.();
      return true;
    } catch {
      return false;
    }
  };
  safeWrite('retry: 2000\n\ndata: {"type":"hello"}\n\n');

  const matchId = req.params.id;
  const afterHeader = req.headers["last-event-id"];
  const afterRaw = req.query.after !== undefined ? req.query.after : afterHeader;
  const afterIdx = afterRaw !== undefined && afterRaw !== "" && Number.isFinite(Number(afterRaw))
    ? Number(afterRaw)
    : -1;

  let closed = false;
  req.on("close", () => { closed = true; });

  const f = __srvCtx.fx(matchId);
  const m = f && (f.status === "live" || f.status === "done") ? await __srvCtx.ensureMatch(matchId) : null;
  if (closed || res.writableEnded || res.destroyed) return;

  const l = __srvCtx.live[matchId] ||= { clients: /* @__PURE__ */ new Set() };
  l.clients.add(res);

  if (f && m && Array.isArray(m.events) && (f.status === "live" || f.status === "done")) {
    const limit = f.status === "live" ? Math.min(Number(f.pos || 0), m.events.length) : m.events.length;
    for (let idx = 0; idx < limit; idx++) {
      const ev = m.events[idx];
      const evIdx = Number.isFinite(Number(ev?.i)) ? Number(ev.i) : idx;
      if (evIdx > afterIdx) {
        if (!safeWrite(`id: ${evIdx}\ndata: ${JSON.stringify({ type: "event", e: ev })}\n\n`)) break;
      }
    }
    if (f.status === "live") {
      safeWrite(`data: ${JSON.stringify({ type: "snapshot", ...__srvCtx.buildLiveStatsPayload(m, f), hg: f.hg, ag: f.ag })}\n\n`);
    } else if (f.status === "done") {
      safeWrite('data: {"type":"end"}\n\n');
    }
  }

  const ka = setInterval(() => {
    if (!safeWrite('data: {"type":"ping"}\n\n')) {
      clearInterval(ka);
      l.clients.delete(res);
    }
  }, 10e3);
  req.on("close", () => {
    clearInterval(ka);
    l.clients.delete(res);
  });
});

__srvCtx.app.get("/api/leaders", async (req, res) => {
  try {
  const comp = String(req.query.comp || "rpl");
  const A = __srvCtx.agg();
  const torStats = await __srvCtx.getTeamOfRoundStatsForComp(comp);
  const compDoneFx = __srvCtx.seasonFx().filter(
    (f) => f && f.status === "done" && f.comp === comp && !f.tech && !__srvCtx.isIntraSquad(f) && !__srvCtx.isClosedFriendly(f)
  );
  const gkMetrics = await computeGoalkeeperCompMetrics(__srvCtx.getAdvancedStatsCtx(), compDoneFx);
  const xptsByTid = new Map<string, number>();
  for (const f of compDoneFx) {
    const stH = f.st?.teams?.home;
    const stA = f.st?.teams?.away;
    const hg = typeof f.hg === "number" ? f.hg : Number(stH?.g || 0);
    const ag = typeof f.ag === "number" ? f.ag : Number(stA?.g || 0);
    const hasXg = stH && stA && (Number.isFinite(Number(stH.xg)) || Number.isFinite(Number(stA.xg)));
    const xgH = hasXg ? Math.max(0, Number(stH.xg || 0)) : hg;
    const xgA = hasXg ? Math.max(0, Number(stA.xg || 0)) : ag;
    const ep = computeExpectedPointsPair(xgH, xgA);
    xptsByTid.set(f.home, (xptsByTid.get(f.home) || 0) + ep.homeXPts);
    xptsByTid.set(f.away, (xptsByTid.get(f.away) || 0) + ep.awayXPts);
  }
  const per90 = (v: number, mins: number) => (mins > 0 ? +((v / mins) * 90).toFixed(2) : 0);
  const P = Object.values(A.P).filter((x) => x.comp === comp).map((x) => {
    const dbP = __srvCtx.player(x.pid);
    const pPos = dbP?.pos || x.pos || "";
    const pAge = dbP ? __srvCtx.ageOfPlayer(dbP) : (Number.isFinite(Number(x.age)) && Number(x.age) > 0 ? Number(x.age) : null);
    const pLeg = dbP ? __srvCtx.isLegionnaire(dbP) : (typeof x.isLegionnaire === "boolean" ? x.isLegionnaire : null);
    const pLegStatus = dbP ? __srvCtx.getLegionnaireStatus(dbP) : null;
    const mins = Number(x.min || 0);
    const gVal = Number(x.g || 0);
    const aVal = Number(x.a || 0);
    const xgVal = Number(x.xg || 0);
    const shVal = Number(x.sh || 0);
    const tkVal = Number(x.tk || 0);
    const svVal = pPos === "ВР" ? Number(x.sv || 0) : 0;
    const gk = pPos === "ВР" ? gkMetrics.get(x.pid) : undefined;
    return {
      ...x,
      pos: pPos,
      age: pAge != null && Number.isFinite(Number(pAge)) && Number(pAge) > 0 ? Number(pAge) : null,
      isLegionnaire: pLeg,
      legionStatus: pLegStatus,
      sv: svVal,
      cs: pPos === "ВР" ? (x.cs || 0) : 0,
      conceded: pPos === "ВР" ? (gk?.conceded ?? 0) : 0,
      savePct: pPos === "ВР" ? (gk?.savePct ?? null) : null,
      bestCleanStreakMin: pPos === "ВР" ? (gk?.bestCleanStreakMin ?? 0) : 0,
      currentCleanStreakMin: pPos === "ВР" ? (gk?.currentCleanStreakMin ?? 0) : 0,
      g90: per90(gVal, mins),
      a90: per90(aVal, mins),
      ga90: per90(gVal + aVal, mins),
      xg90: per90(xgVal, mins),
      sh90: per90(shVal, mins),
      tk90: per90(tkVal, mins),
      sv90: pPos === "ВР" ? per90(svVal, mins) : 0,
      tor: torStats.countsByPid[x.pid]?.tor || 0,
      team: __srvCtx.tn(x.t),
      teamLogo: __srvCtx.teamLogo(x.t),
      xg: +xgVal.toFixed(2)
    };
  });

  // --- Team Average Age & Legionnaires (Overall + By Round + Current Roster) ---
  const compDoneFxSorted = [...compDoneFx].sort(
    (a, b) => (Number(a.round) || 0) - (Number(b.round) || 0) || String(a.date || "").localeCompare(String(b.date || "")) || String(a.time || "").localeCompare(String(b.time || ""))
  );
  const compRounds: string[] = [];
  const seenRounds = /* @__PURE__ */ new Set<string>();
  const makeRoundAcc = (round: string) => ({
    round,
    matches: 0,
    matchesWithAge: 0,
    matchesWithNat: 0,
    ageMinSum: 0,
    ageMinDenom: 0,
    ageFbSum: 0,
    ageFbCnt: 0,
    startAgeSum: 0,
    startAgeCnt: 0,
    knownNatMin: 0,
    legionMin: 0,
    legionPlayedSum: 0,
    legionStartersSum: 0,
    legionGoals: 0,
    legionAssists: 0,
    teamGoals: 0
  });
  const makeTeamAgeAcc = (tid: string) => ({
    tid,
    team: __srvCtx.tn(tid),
    teamLogo: __srvCtx.teamLogo(tid),
    matches: 0,
    matchesWithAge: 0,
    matchesWithNat: 0,
    ageMinSum: 0,
    ageMinDenom: 0,
    ageFbSum: 0,
    ageFbCnt: 0,
    startAgeSum: 0,
    startAgeCnt: 0,
    knownNatMin: 0,
    legionMin: 0,
    legionPlayedSum: 0,
    legionStartersSum: 0,
    legionPids: /* @__PURE__ */ new Set<string>(),
    legionGoals: 0,
    legionAssists: 0,
    teamGoals: 0,
    teamAssists: 0,
    roundsMap: {} as Record<string, ReturnType<typeof makeRoundAcc>>
  });
  const teamAgeAccMap = new Map<string, ReturnType<typeof makeTeamAgeAcc>>();
  const ensureTeamAgeAcc = (tid: string) => {
    let acc = teamAgeAccMap.get(tid);
    if (!acc) {
      acc = makeTeamAgeAcc(tid);
      teamAgeAccMap.set(tid, acc);
    }
    return acc;
  };
  const compTeamIds = __srvCtx.getCompParticipantIds(comp);
  const compTeams = compTeamIds.map((id) => __srvCtx.team(id)).filter(Boolean);
  for (const t of compTeams) ensureTeamAgeAcc(t.id);

  for (const f of compDoneFxSorted) {
    const rLabel = __srvCtx.roundLabel(f);
    if (rLabel && !seenRounds.has(rLabel)) {
      seenRounds.add(rLabel);
      compRounds.push(rLabel);
    }
    const stPlayers = f.st?.players || {};
    for (const side of ["home", "away"] as const) {
      const tid = String(f[side] || "");
      if (!tid) continue;
      const tAcc = ensureTeamAgeAcc(tid);
      const rAcc = (tAcc.roundsMap[rLabel] ||= makeRoundAcc(rLabel));

      const rawStarters =
        f.lineups?.[side]?.starters ||
        __srvCtx.db.lineups?.[f.id + ":" + tid + ":" + side]?.starters ||
        __srvCtx.db.lineups?.[f.id + ":" + tid]?.starters ||
        [];
      const startersSet = new Set(
        (Array.isArray(rawStarters) ? rawStarters : []).map((item: any) => (typeof item === "string" ? item : item?.id)).filter(Boolean)
      );

      let mAgeMinSum = 0, mAgeMinDenom = 0, mAgeFbSum = 0, mAgeFbCnt = 0;
      let mStartAgeSum = 0, mStartAgeCnt = 0;
      let mKnownNatMin = 0, mLegMin = 0, mLegPlayed = 0, mLegStarters = 0, mKnownNatCnt = 0;
      let mLegG = 0, mLegA = 0, mTeamG = 0, mTeamA = 0;

      for (const [pid, s] of Object.entries(stPlayers) as [string, any][]) {
        if (!s) continue;
        const psSide = s.side === "home" || s.side === "away" ? s.side : (s.t === f.away ? "away" : (s.t === f.home ? "home" : null));
        if (psSide ? psSide !== side : (s.t && s.t !== tid)) continue;

        const mins = Number(s.min || 0);
        const isStarter = s.started === true || startersSet.has(pid);
        if (!(mins > 0 || isStarter)) continue;

        const dbP = __srvCtx.player(pid);
        const pAge = dbP ? __srvCtx.ageOfPlayer(dbP, f.date) : (Number.isFinite(Number(s.age)) && Number(s.age) > 0 ? Number(s.age) : null);
        const gVal = Number(s.g || 0);
        const aVal = Number(s.a || 0);
        mTeamG += gVal;
        mTeamA += aVal;

        if (pAge != null && Number.isFinite(Number(pAge)) && Number(pAge) > 0) {
          const ageNum = Number(pAge);
          if (mins > 0) {
            mAgeMinSum += ageNum * mins;
            mAgeMinDenom += mins;
          }
          mAgeFbSum += ageNum;
          mAgeFbCnt += 1;
          if (isStarter) {
            mStartAgeSum += ageNum;
            mStartAgeCnt += 1;
          }
        }

        const hasNat = Boolean(dbP || s.nation || typeof s.isLegionnaire === "boolean");
        if (hasNat) {
          const pLeg = dbP ? __srvCtx.isLegionnaire(dbP) : Boolean(s.isLegionnaire);
          mKnownNatCnt += 1;
          mKnownNatMin += mins;
          if (pLeg) {
            mLegPlayed += 1;
            if (isStarter) mLegStarters += 1;
            mLegMin += mins;
            mLegG += gVal;
            mLegA += aVal;
            tAcc.legionPids.add(pid);
          }
        }
      }

      const scoreGoals = side === "home" ? f.hg : f.ag;
      const finalTeamG = typeof scoreGoals === "number" ? scoreGoals : mTeamG;

      tAcc.matches += 1;
      rAcc.matches += 1;
      tAcc.teamGoals += finalTeamG;
      tAcc.teamAssists += mTeamA;
      rAcc.teamGoals += finalTeamG;

      if (mAgeMinDenom > 0 || mAgeFbCnt > 0) {
        tAcc.matchesWithAge += 1;
        rAcc.matchesWithAge += 1;
        tAcc.ageMinSum += mAgeMinSum;
        tAcc.ageMinDenom += mAgeMinDenom;
        tAcc.ageFbSum += mAgeFbSum;
        tAcc.ageFbCnt += mAgeFbCnt;
        rAcc.ageMinSum += mAgeMinSum;
        rAcc.ageMinDenom += mAgeMinDenom;
        rAcc.ageFbSum += mAgeFbSum;
        rAcc.ageFbCnt += mAgeFbCnt;
      }
      if (mStartAgeCnt > 0) {
        tAcc.startAgeSum += mStartAgeSum;
        tAcc.startAgeCnt += mStartAgeCnt;
        rAcc.startAgeSum += mStartAgeSum;
        rAcc.startAgeCnt += mStartAgeCnt;
      }
      if (mKnownNatCnt > 0) {
        tAcc.matchesWithNat += 1;
        rAcc.matchesWithNat += 1;
        tAcc.knownNatMin += mKnownNatMin;
        tAcc.legionMin += mLegMin;
        tAcc.legionPlayedSum += mLegPlayed;
        tAcc.legionStartersSum += mLegStarters;
        tAcc.legionGoals += mLegG;
        tAcc.legionAssists += mLegA;
        rAcc.knownNatMin += mKnownNatMin;
        rAcc.legionMin += mLegMin;
        rAcc.legionPlayedSum += mLegPlayed;
        rAcc.legionStartersSum += mLegStarters;
        rAcc.legionGoals += mLegG;
        rAcc.legionAssists += mLegA;
      }
    }
  }

  const teamAgeTeams = Array.from(teamAgeAccMap.values()).map((acc) => {
    const ro = __srvCtx.rosterOf(acc.tid);
    const pool = ro.length ? ro : __srvCtx.squadOf(acc.tid);
    const poolAges = pool.map((p) => __srvCtx.ageOfPlayer(p)).filter((a): a is number => a != null && Number.isFinite(Number(a)) && Number(a) > 0);
    const rosterAvgAge = poolAges.length ? +(poolAges.reduce((s, a) => s + a, 0) / poolAges.length).toFixed(1) : null;
    const rosterLegionCount = pool.filter((p) => __srvCtx.isLegionnaire(p)).length;
    const rosterCount = pool.length;
    const rosterLegionPct = rosterCount > 0 ? +((rosterLegionCount / rosterCount) * 100).toFixed(1) : null;

    const avgAge = acc.ageMinDenom > 0
      ? +(acc.ageMinSum / acc.ageMinDenom).toFixed(1)
      : (acc.ageFbCnt > 0 ? +(acc.ageFbSum / acc.ageFbCnt).toFixed(1) : null);
    const avgStartAge = acc.startAgeCnt > 0 ? +(acc.startAgeSum / acc.startAgeCnt).toFixed(1) : null;
    const avgLegionPlayed = acc.matchesWithNat > 0 ? +(acc.legionPlayedSum / acc.matchesWithNat).toFixed(1) : null;
    const avgLegionStarters = acc.matchesWithNat > 0 ? +(acc.legionStartersSum / acc.matchesWithNat).toFixed(1) : null;
    const legionSharePct = acc.knownNatMin > 0
      ? +((acc.legionMin / acc.knownNatMin) * 100).toFixed(1)
      : (acc.matchesWithNat > 0 ? 0 : null);
    const legionGa = acc.legionGoals + acc.legionAssists;
    const teamGa = acc.teamGoals + acc.teamAssists;
    const legionGaPct = acc.matchesWithNat > 0 && teamGa > 0 ? +((legionGa / teamGa) * 100).toFixed(1) : null;

    const byRound: Record<string, any> = {};
    let youngestRound: { round: string; avgAge: number } | null = null;
    let oldestRound: { round: string; avgAge: number } | null = null;
    for (const rName of compRounds) {
      const rAcc = acc.roundsMap[rName];
      if (!rAcc) continue;
      const rAvgAge = rAcc.ageMinDenom > 0
        ? +(rAcc.ageMinSum / rAcc.ageMinDenom).toFixed(1)
        : (rAcc.ageFbCnt > 0 ? +(rAcc.ageFbSum / rAcc.ageFbCnt).toFixed(1) : null);
      const rStartAge = rAcc.startAgeCnt > 0 ? +(rAcc.startAgeSum / rAcc.startAgeCnt).toFixed(1) : null;
      const rLegPlayed = rAcc.matchesWithNat > 0 ? +(rAcc.legionPlayedSum / rAcc.matchesWithNat).toFixed(1) : null;
      const rLegStarters = rAcc.matchesWithNat > 0 ? +(rAcc.legionStartersSum / rAcc.matchesWithNat).toFixed(1) : null;
      const rLegSharePct = rAcc.knownNatMin > 0
        ? +((rAcc.legionMin / rAcc.knownNatMin) * 100).toFixed(1)
        : (rAcc.matchesWithNat > 0 ? 0 : null);
      byRound[rName] = {
        round: rName,
        matches: rAcc.matches,
        avgAge: rAvgAge,
        avgStartAge: rStartAge,
        legionPlayed: rLegPlayed,
        legionStarters: rLegStarters,
        legionMin: rAcc.legionMin,
        knownNatMin: rAcc.knownNatMin,
        legionSharePct: rLegSharePct,
        legionGoals: rAcc.legionGoals,
        legionAssists: rAcc.legionAssists,
        legionGa: rAcc.legionGoals + rAcc.legionAssists
      };
      if (rAvgAge != null) {
        if (!youngestRound || rAvgAge < youngestRound.avgAge) youngestRound = { round: rName, avgAge: rAvgAge };
        if (!oldestRound || rAvgAge > oldestRound.avgAge) oldestRound = { round: rName, avgAge: rAvgAge };
      }
    }

    return {
      tid: acc.tid,
      team: acc.team,
      teamLogo: acc.teamLogo,
      matches: acc.matches,
      matchesWithAge: acc.matchesWithAge,
      matchesWithNat: acc.matchesWithNat,
      avgAge,
      avgStartAge,
      rosterAvgAge,
      rosterCount,
      rosterLegionCount,
      rosterLegionPct,
      youngestRound,
      oldestRound,
      avgLegionPlayed,
      avgLegionStarters,
      legionUniqueCount: acc.legionPids.size,
      legionMin: acc.legionMin,
      knownNatMin: acc.knownNatMin,
      legionSharePct,
      legionGoals: acc.legionGoals,
      legionAssists: acc.legionAssists,
      legionGa,
      legionGaPct,
      byRound
    };
  });
  const teamAgeByTid = new Map(teamAgeTeams.map((row) => [row.tid, row]));

  const existingTeams = /* @__PURE__ */ new Set();
  const T = Object.values(A.T).filter((x) => x.comp === comp).map((x) => {
    existingTeams.add(String(x.tid));
    const ta = teamAgeByTid.get(String(x.tid));
    return {
      ...x,
      team: __srvCtx.tn(x.tid),
      teamLogo: __srvCtx.teamLogo(x.tid),
      xg: +x.xg.toFixed(2),
      xga: +x.xga.toFixed(2),
      xPts: Math.round(xptsByTid.get(String(x.tid)) || 0),
      avgAge: ta?.avgAge ?? ta?.rosterAvgAge ?? null,
      legionSharePct: ta?.legionSharePct ?? ta?.rosterLegionPct ?? null,
      avgLegionPlayed: ta?.avgLegionPlayed ?? null
    };
  });
  for (const t of compTeams) {
    if (!existingTeams.has(t.id)) {
      const ta = teamAgeByTid.get(t.id);
      T.push({
        tid: t.id,
        comp,
        m: 0,
        g: 0,
        ga: 0,
        xg: 0,
        xga: 0,
        xPts: 0,
        co: 0,
        penF: 0,
        penA: 0,
        refF: 0,
        refA: 0,
        fo: 0,
        foA: 0,
        yc: 0,
        rc: 0,
        tk: 0,
        sv: 0,
        cs: 0,
        team: t.name,
        teamLogo: __srvCtx.teamLogo(t.id),
        avgAge: ta?.avgAge ?? ta?.rosterAvgAge ?? null,
        legionSharePct: ta?.legionSharePct ?? ta?.rosterLegionPct ?? null,
        avgLegionPlayed: ta?.avgLegionPlayed ?? null
      });
    }
  }
  res.json({
    players: P,
    teams: T,
    teamAgeReport: {
      rounds: compRounds,
      teams: teamAgeTeams
    }
  });
  } catch (err: any) {
    console.error("[GET /api/leaders]", err);
    return __srvCtx.fail(res, err?.message || "Ошибка загрузки статистики", 500);
  }
});

__srvCtx.app.get("/api/players/search", (req, res) => {
  const q2 = __srvCtx.norm(req.query.q);
  if (q2.length < 2) return res.json([]);
  const lim = Math.max(1, Math.min(40, Number(req.query.limit) || 12));
  res.json(__srvCtx.db.players.filter((p) => !p.foreignNational && __srvCtx.norm(p.name).includes(q2)).sort((a, b) => (__srvCtx.norm(a.name).startsWith(q2) ? 0 : 1) - (__srvCtx.norm(b.name).startsWith(q2) ? 0 : 1)).slice(0, lim).map(__srvCtx.pubPlayer));
});

__srvCtx.app.get("/api/player/:id/stats", async (req, res) => {
  const pid = String(req.params.id || "").trim();
  const p = __srvCtx.player(pid);
  if (!p) return res.status(404).json({ error: "Игрок не найден" });
  const curS = __srvCtx.S();
  if (__srvCtx.pgActive) {
    const pFids = (__srvCtx.db.fixtures || [])
      .filter((f: any) => f && f.status === "done" && f.st?.players && f.st.players[pid])
      .map((f: any) => f.id);
    if (pFids.length) await __srvCtx.ensureMatches(pFids);
  }
  const refDate = __srvCtx.todayMsk();
  const curTeamObj = p.teamId ? __srvCtx.team(p.teamId) : null;
  const currentTeamName = p.teamId
    ? __srvCtx.tn(p.teamId)
    : (p.abroadClub ? `${p.abroadClub}${p.abroadCountry ? ` (${p.abroadCountry})` : ""}` : "Свободный агент");
  const currentCompName = curTeamObj
    ? (__srvCtx.compOf(curTeamObj.comp)?.name || curTeamObj.comp || "")
    : (p.abroadClub ? "Зарубежный клуб" : "Свободные агенты");
  const pGroup = __srvCtx.GROUP[p.pos] || "mid";

  const mkBucket = () => ({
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
  });

  const totals = mkBucket();
  const allTimeTotals = mkBucket();
  const byCompMap = new Map<string, any>();
  const recentMatches: any[] = [];
  const careerMinuteCounts: Record<string, number> = {};
  const extraMinuteCounts = new Map<number, number>();
  let totalGoalsWithMinute = 0;
  let penTaken = 0;
  let penScored = 0;
  let penSavedByGk = 0;
  let penMissed = 0;
  let gkPenFaced = 0;
  let gkPenSaved = 0;
  let gkPenConceded = 0;
  let gkPenMissed = 0;
  const advCtx = __srvCtx.getAdvancedStatsCtx();

  const doneFixtures = (__srvCtx.db.fixtures || [])
    .filter((f: any) => f && f.status === "done" && f.st?.players && f.st.players[pid] && __srvCtx.canViewFixture(req.me, f))
    .sort((a: any, b: any) => String(b.date || "").localeCompare(String(a.date || "")) || String(b.time || "").localeCompare(String(a.time || "")));

  for (const f of doneFixtures) {
    const ps = f.st.players[pid];
    const mObj = __srvCtx.getMatch(f.id);
    if (!f.tech && Array.isArray(mObj?.events)) {
      const pNameLow = String(p.name || "").trim().toLowerCase();
      for (const ev of mObj.events) {
        if (ev?.type !== "goal") continue;
        const scorerId = String(ev.pids?.[0] || "").trim();
        const evNameLow = !scorerId && ev.players?.[0] ? String(ev.players[0]).trim().toLowerCase() : "";
        const isMyGoal = scorerId === pid || (!scorerId && evNameLow && evNameLow === pNameLow);
        if (!isMyGoal) continue;
        let parsedMin = 0;
        const rawMin = ev.min;
        if (typeof rawMin === "string") {
          const plusMatch = rawMin.trim().match(/^(\d+)\s*\+\s*(\d+)$/);
          if (plusMatch) {
            const baseM = Number(plusMatch[1]);
            const addM = Number(plusMatch[2]);
            parsedMin = baseM === 45 ? 45 : (baseM + addM);
          } else {
            parsedMin = Math.round(Number(rawMin));
          }
        } else {
          parsedMin = Math.round(Number(rawMin || 0));
        }
        if (!Number.isFinite(parsedMin) || parsedMin < 1) continue;
        totalGoalsWithMinute += 1;
        if (parsedMin <= 90) {
          const k = String(parsedMin);
          careerMinuteCounts[k] = (careerMinuteCounts[k] || 0) + 1;
        } else {
          careerMinuteCounts["90+"] = (careerMinuteCounts["90+"] || 0) + 1;
          extraMinuteCounts.set(parsedMin, (extraMinuteCounts.get(parsedMin) || 0) + 1);
        }
      }
      const penAttempts = extractMatchPenaltyAttempts(advCtx, f, mObj);
      for (const pa of penAttempts) {
        if (pa.takerPid === pid) {
          penTaken += 1;
          if (pa.outcome === "goal") penScored += 1;
          else if (pa.outcome === "save") penSavedByGk += 1;
          else penMissed += 1;
        }
        if (pa.gkPid === pid) {
          gkPenFaced += 1;
          if (pa.outcome === "save") gkPenSaved += 1;
          else if (pa.outcome === "goal") gkPenConceded += 1;
          else gkPenMissed += 1;
        }
      }
    }
    const side = (ps.side === "home" || ps.side === "away")
      ? ps.side
      : (f.home !== f.away
        ? (ps.t === f.away ? "away" : (ps.t === f.home ? "home" : (p.teamId === f.away ? "away" : "home")))
        : (mObj?.ctx?.pidSide?.[pid] || "home"));
    const tid = ps.t || (side === "away" ? f.away : f.home);
    const startersArr = mObj?.ctx?.lineup?.[side]?.starters || f.lineups?.[side]?.starters || __srvCtx.db.lineups?.[__srvCtx.lineupKey(f, tid, side)]?.starters || __srvCtx.db.lineups?.[f.id + ":" + tid]?.starters || [];
    const startersSet = new Set((Array.isArray(startersArr) ? startersArr : []).map((x: any) => typeof x === "string" ? x : x?.id).filter(Boolean));
    const subInEvents = new Set<string>();
    if (Array.isArray(mObj?.events)) {
      for (const ev of mObj.events) {
        if (ev?.type === "sub" && ev?.team === side && ev?.pids?.[0]) subInEvents.add(ev.pids[0]);
      }
    }
    const isStarter = ps.started === true || startersSet.has(pid);
    const minVal = Number(ps.min || 0);
    const gVal = Number(ps.g || 0);
    const aVal = Number(ps.a || 0);
    const shVal = Number(ps.sh || 0);
    const xgVal = Number(ps.xg || 0);
    const tkVal = Number(ps.tk || 0);
    const isGkPos = (p.pos || ps.pos) === "ВР";
    const svVal = isGkPos ? Number(ps.sv || 0) : 0;
    const ffVal = Number(ps.ff || ps.fo || 0);
    const faVal = Number(ps.fa || 0);
    const ycVal = Number(ps.yc || 0);
    const rcVal = Number(ps.rc || 0);
    const isSubIn = !isStarter && (minVal > 0 || subInEvents.has(pid) || gVal > 0 || aVal > 0 || svVal > 0 || tkVal > 0 || shVal > 0);
    const hasPlayed = isStarter || isSubIn;
    const hasBenchCardOnly = !hasPlayed && (ycVal > 0 || rcVal > 0);
    if (!hasPlayed && !hasBenchCardOnly) continue;

    const hg = typeof f.hg === "number" ? f.hg : (typeof f.homeScore === "number" ? f.homeScore : Number(f.st?.teams?.home?.g || 0));
    const ag = typeof f.ag === "number" ? f.ag : (typeof f.awayScore === "number" ? f.awayScore : Number(f.st?.teams?.away?.g || 0));
    const oppGoals = side === "away" ? hg : ag;
    const csVal = hasPlayed ? (isGkPos ? (Number(ps.cs || 0) > 0 || (oppGoals === 0 && minVal >= 45) ? 1 : 0) : (oppGoals === 0 && minVal >= 45 ? 1 : 0)) : 0;

    let matchRating: number | null = null;
    if (hasPlayed) {
      const ratingsArr = Array.isArray(mObj?.ratings) && mObj.ratings.length
        ? mObj.ratings
        : (mObj ? __srvCtx.computeMatchRatings(mObj, f, __srvCtx.tn(f.home), __srvCtx.tn(f.away)) : []);
      for (const r of ratingsArr) {
        const rPid = r?.playerId || r?.id;
        if (rPid === pid && r.rating != null && r.rating !== "" && Number.isFinite(Number(r.rating)) && Number(r.rating) > 0) {
          matchRating = +Number(r.rating).toFixed(2);
          break;
        }
      }
    }

    const applyToBucket = (b: any) => {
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

    applyToBucket(allTimeTotals);

    if ((f.season || curS) === curS) {
      applyToBucket(totals);
      const compId = String(f.comp || "other");
      if (!byCompMap.has(compId)) {
        byCompMap.set(compId, {
          comp: compId,
          compName: __srvCtx.compOf(compId)?.name || (compId === "friendly" ? "Товарищеские матчи" : compId.toUpperCase()),
          ...mkBucket()
        });
      }
      applyToBucket(byCompMap.get(compId));

      if (hasPlayed && recentMatches.length < 35) {
        recentMatches.push({
          fid: f.id,
          date: f.date || "",
          time: f.time || "",
          comp: compId,
          compName: __srvCtx.compOf(compId)?.name || (compId === "friendly" ? "Товарищеские матчи" : compId.toUpperCase()),
          label: f.label || (f.round ? `${f.round} тур` : ""),
          homeId: f.home,
          awayId: f.away,
          homeName: __srvCtx.tn(f.home),
          awayName: __srvCtx.tn(f.away),
          homeLogo: __srvCtx.teamLogo(f.home),
          awayLogo: __srvCtx.teamLogo(f.away),
          hg,
          ag,
          side,
          teamId: tid,
          teamName: __srvCtx.tn(tid),
          started: isStarter,
          minutes: minVal,
          goals: gVal,
          assists: aVal,
          shots: shVal,
          xg: +xgVal.toFixed(2),
          tackles: tkVal,
          saves: svVal,
          cleanSheets: csVal,
          conceded: oppGoals,
          yc: ycVal,
          rc: rcVal,
          rating: matchRating
        });
      }
    }
  }

  const finalizeBucket = (b: any) => {
    b.avgRating = b.ratingCount > 0 ? +(b.ratingSum / b.ratingCount).toFixed(2) : null;
    delete b.ratingSum;
    delete b.ratingCount;
    return b;
  };
  finalizeBucket(totals);
  finalizeBucket(allTimeTotals);
  if (totals.avgRating === null && __srvCtx.db.scoutWatchlist?.[pid]?.avgRating) {
    totals.avgRating = Number(__srvCtx.db.scoutWatchlist[pid].avgRating);
  }
  const byComp = Array.from(byCompMap.values()).map(finalizeBucket).sort((a, b) => b.games - a.games || b.minutes - a.minutes);
  let totalTorCount = 0;
  for (const cItem of byComp) {
    const torStats = await __srvCtx.getTeamOfRoundStatsForComp(cItem.comp);
    const cnt = torStats.countsByPid[pid]?.tor || 0;
    cItem.torCount = cnt;
    totalTorCount += cnt;
  }
  totals.torCount = totalTorCount;

  const pub = __srvCtx.pubPlayer(p, curTeamObj?.comp || "rpl", req.me?.role === "admin");
  const playerMood = p.teamId ? computePlayerMood(__srvCtx.getMoraleCtx(), p) : null;
  const statsActor = req.me ? resolveActor(req) : null;
  const playerTalkCooldown = statsActor ? getPlayerTalkCooldownSummary(__srvCtx.db, statsActor.actorKey) : null;
  const isLoanedPlayer = !!(p.loanFromId || p.loanFrom || p.loanUntil || (p.loanTerm && /аренд/i.test(p.loanTerm)));
  let loanClubTotals: any = null;
  if (isLoanedPlayer && p.teamId) {
    const batch = __srvCtx.summarizePlayersSeasonStatsSync([pid], curS).get(pid);
    if (batch?.byTeam?.[p.teamId]) loanClubTotals = batch.byTeam[p.teamId];
  }
  const scoutWl = __srvCtx.db.scoutWatchlist?.[pid] || null;
  if (totals.games === 0 && scoutWl && Number(scoutWl.games || scoutWl.matches || 0) > 0) {
    totals.games = Number(scoutWl.games || scoutWl.matches || 0);
    totals.goals = Number(scoutWl.goals || 0);
    totals.assists = Number(scoutWl.assists || 0);
    totals.ga = totals.goals + totals.assists;
    totals.saves = Number(scoutWl.saves || 0);
    totals.cleanSheets = Number(scoutWl.cleanSheets || 0);
  }
  const scoredMins: number[] = [];
  const unscoredMins: number[] = [];
  for (let m = 1; m <= 90; m++) {
    if ((careerMinuteCounts[String(m)] || 0) > 0) scoredMins.push(m);
    else unscoredMins.push(m);
  }
  const extraExact = Array.from(extraMinuteCounts.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([min, count]) => ({ min, count }));

  res.json({
    player: {
      ...pub,
      posGroup: pGroup,
      currentTeamName,
      currentCompName,
      abroadClub: p.abroadClub || null,
      abroadCountry: p.abroadCountry || null,
      isFreeAgent: Boolean(!p.teamId && !p.abroadClub),
      inRegistration: Array.isArray(curTeamObj?.squad) ? curTeamObj.squad.includes(p.id) : false,
      loanFrom: p.loanFrom || null,
      loanFromId: p.loanFromId || null,
      loanUntil: p.loanUntil || null,
      loanUntilText: __srvCtx.normalizeLoanUntil(p.loanUntil) ? __srvCtx.ruDateStr(__srvCtx.normalizeLoanUntil(p.loanUntil)) : null,
      loanedTo: isLoanedPlayer ? currentTeamName : null,
      available: __srvCtx.isAvail(p, refDate, curTeamObj?.comp || "rpl"),
      unavailText: __srvCtx.unavailText(p, refDate, curTeamObj?.comp || "rpl"),
      mood: playerMood,
      relationships: __srvCtx.getPlayerRelationshipsSummary(__srvCtx.getRelationshipsCtx(), p),
      dramaConflicts: __srvCtx.getPlayerDramaFlags(__srvCtx.getDramaCtx(), p.id)
    },
    playerTalkCooldown,
    season: curS,
    totals,
    allTimeTotals,
    goalMinutes: {
      counts: careerMinuteCounts,
      extraExact,
      scoredMins,
      unscoredMins,
      scoredCount: scoredMins.length,
      unscoredCount: unscoredMins.length,
      totalGoalsWithMinute
    },
    penalties: {
      taken: penTaken,
      scored: penScored,
      savedByGk: penSavedByGk,
      missed: penMissed,
      pct: penTaken > 0 ? +((penScored / penTaken) * 100).toFixed(1) : null,
      gkFaced: gkPenFaced,
      gkSaved: gkPenSaved,
      gkConceded: gkPenConceded,
      gkMissed: gkPenMissed,
      gkSavePct: gkPenFaced > 0 ? +((gkPenSaved / gkPenFaced) * 100).toFixed(1) : null
    },
    loanClubTotals,
    loanClubName: isLoanedPlayer ? currentTeamName : null,
    byComp,
    recentMatches
  });
});

__srvCtx.app.get("/api/derbies", (req, res) => {
  res.json(__srvCtx.db.derbies.map((d) => ({
    ...d,
    aName: __srvCtx.tn(d.a),
    bName: __srvCtx.tn(d.b),
    aLogo: __srvCtx.teamLogo(d.a),
    bLogo: __srvCtx.teamLogo(d.b)
  })));
});

__srvCtx.app.get("/api/team/:id/stats", async (req, res) => {
  try {
    const stats = await __srvCtx.getTeamStats(req.params.id, req.query, req.me?.role === "admin", req.me);
    if (!stats) return __srvCtx.fail(res, "\u041A\u043E\u043C\u0430\u043D\u0434\u0430 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u0430", 404);
    stats.directorSummary = getPublicClubDirectorSummary(__srvCtx.getRelationshipsCtx(), req.params.id);
    res.json(stats);
  } catch (err: any) {
    console.error("[/api/team/:id/stats]", err);
    return __srvCtx.fail(res, err?.message || "\u041E\u0448\u0438\u0431\u043A\u0430 \u0437\u0430\u0433\u0440\u0443\u0437\u043A\u0438 \u0441\u0442\u0430\u0442\u0438\u0441\u0442\u0438\u043A\u0438", 500);
  }
});

__srvCtx.app.get("/api/stadiums", (req, res) => {
  try {
    const q = __srvCtx.normStadStr(req.query.q);
    const comp = String(req.query.comp || "").trim();
    const pitch = String(req.query.pitch || "").trim();
    const city = __srvCtx.normStadStr(req.query.city);
    const roof = String(req.query.roof || "").trim();
    const category = String(req.query.category || "").trim();
    let list = __srvCtx.buildEnrichedStadiumsList();
    if (q) {
      list = list.filter((st: any) =>
        __srvCtx.normStadStr(st.name).includes(q) ||
        __srvCtx.normStadStr(st.city).includes(q) ||
        __srvCtx.normStadStr(st.address).includes(q) ||
        (st.teams || []).some((t: any) => __srvCtx.normStadStr(t.name).includes(q))
      );
    }
    if (comp) {
      list = list.filter((st: any) => (st.teams || []).some((t: any) => t.comp === comp));
    }
    if (pitch) list = list.filter((st: any) => st.pitchType === pitch);
    if (city) list = list.filter((st: any) => __srvCtx.normStadStr(st.city) === city);
    if (roof) list = list.filter((st: any) => st.roof === roof);
    if (category) list = list.filter((st: any) => st.category === category);
    list.sort((a: any, b: any) => (b.capacity || 0) - (a.capacity || 0) || String(a.name).localeCompare(String(b.name), "ru"));
    res.json({
      stadiums: list,
      total: list.length,
      comps: (__srvCtx.db.comps || []).filter((c: any) => c.type === "league" || c.type === "abroad" || c.id === "national"),
      pitchTypes: [...STADIUM_PITCH_TYPES],
      roofTypes: [...STADIUM_ROOF_TYPES],
      categories: [...STADIUM_CATEGORIES]
    });
  } catch (err: any) {
    console.error("[GET /api/stadiums]", err);
    return __srvCtx.fail(res, err?.message || "Ошибка загрузки стадионов", 500);
  }
});

__srvCtx.app.get("/api/stadiums/:id", (req, res) => {
  try {
    __srvCtx.ensureStadiumsSynced();
    const rawId = decodeURIComponent(String(req.params.id || "")).trim();
    let st: StadiumRecord | null = __srvCtx.findStadiumById(rawId);
    if (!st) {
      const t = __srvCtx.team(rawId);
      if (t) st = __srvCtx.findStadiumForTeam(t);
    }
    if (!st) {
      st = __srvCtx.findStadiumByNameCity(rawId);
    }
    if (!st) return __srvCtx.fail(res, "Стадион не найден", 404);
    const compMap = new Map((__srvCtx.db.comps || []).map((c: any) => [c.id, c.name]));
    const teams = (st.teamIds || [])
      .map((tid) => __srvCtx.team(tid))
      .filter(Boolean)
      .map((t: any) => ({
        id: t.id,
        name: t.name,
        comp: t.comp,
        compName: compMap.get(t.comp) || t.comp || "",
        logo: __srvCtx.getTeamLogo(t.name, t.logo, t.comp),
        city: t.city || st!.city,
        coachName: __srvCtx.getCoachForTeam(t.id)?.name || null
      }));
    const allAtStadium = (__srvCtx.db.fixtures || []).filter((f: any) => f && __srvCtx.resolveFixtureStadiumId(f) === st!.id && __srvCtx.canViewFixture(req.me, f));
    const doneAtStadium = allAtStadium
      .filter((f: any) => f.status === "done")
      .sort((a: any, b: any) => __srvCtx.realAt(b).getTime() - __srvCtx.realAt(a).getTime());
    const upcomingAtStadium = allAtStadium
      .filter((f: any) => f.status === "scheduled" || f.status === "live" || f.status === "queued" || f.status === "generating")
      .sort((a: any, b: any) => __srvCtx.realAt(a).getTime() - __srvCtx.realAt(b).getTime());
    let totalGoals = 0, homeWins = 0, draws = 0, awayWins = 0;
    for (const f of doneAtStadium) {
      const hg = Number(f.hg ?? 0);
      const ag = Number(f.ag ?? 0);
      totalGoals += hg + ag;
      if (hg > ag) homeWins++;
      else if (hg < ag) awayWins++;
      else draws++;
    }
    const climate = __srvCtx.getOrCreateCityClimate(st.city);
    res.json({
      stadium: st,
      teams,
      upcomingMatches: upcomingAtStadium.slice(0, 12).map((f: any) => __srvCtx.pubFx(f, true)),
      recentMatches: doneAtStadium.slice(0, 15).map((f: any) => ({ ...__srvCtx.pubFx(f, true), attendance: f.attendance || null })),
      stats: {
        totalMatches: doneAtStadium.length,
        avgGoals: doneAtStadium.length ? +(totalGoals / doneAtStadium.length).toFixed(2) : 0,
        homeWins,
        draws,
        awayWins
      },
      climate: climate ? { city: climate.city, region: climate.region, lat: climate.lat, lon: climate.lon, elevationM: climate.elevationM } : null
    });
  } catch (err: any) {
    console.error("[GET /api/stadiums/:id]", err);
    return __srvCtx.fail(res, err?.message || "Ошибка загрузки паспорта стадиона", 500);
  }
});

__srvCtx.app.get("/api/coaches/search", (req, res) => {
  const isAdmin = req.me?.role === "admin";
  for (const t of __srvCtx.db.teams || []) {
    if (t && !t.coachVacant) __srvCtx.ensureTeamHeadStaff(t.id);
  }
  const qRaw = __srvCtx.norm(String(req.query.q || ""));
  const role = String(req.query.role || "").trim();
  const status = String(req.query.status || "all").toLowerCase();
  const limit = Math.min(80, Math.max(5, Number(req.query.limit) || 35));
  let list = (__srvCtx.db.staff || []).filter((m: any) => {
    if (!m || !m.name) return false;
    const isFree = !m.teamId || m.freeAgent;
    if (status === "free" && !isFree) return false;
    if (status === "employed" && isFree) return false;
    if (m.teamId && !__srvCtx.team(m.teamId)) return false;
    if (role && m.role !== role) return false;
    if (qRaw) {
      const hay = [m.name, m.teamId ? __srvCtx.tn(m.teamId) : "", m.formerClub || "", isAdmin ? (m.styleTitle || "") : "", m.roleTitle || ""].map(__srvCtx.norm).join(" ");
      if (!hay.includes(qRaw)) return false;
    }
    return true;
  });
  list = list.sort((a: any, b: any) => {
    const af = !a.teamId ? 0 : 1;
    const bf = !b.teamId ? 0 : 1;
    return (a.role === "head" ? 0 : 1) - (b.role === "head" ? 0 : 1) || af - bf || String(a.name).localeCompare(String(b.name), "ru");
  }).slice(0, limit);
  res.json(list.map((m: any) => ({
    id: m.id,
    name: m.name,
    role: m.role,
    roleTitle: m.roleTitle || __srvCtx.STAFF_ROLES[m.role]?.title || m.role,
    age: m.age || null,
    nationality: m.nationality || "",
    styleTitle: isAdmin ? (m.styleTitle || "") : "",
    favoriteFormation: isAdmin ? (m.favoriteFormation || "") : "",
    reputation: m.role === "head" ? normalizeCoachReputation(m.reputation, m.teamId ? __srvCtx.team(m.teamId)?.comp : "") : (Number.isFinite(Number(m.reputation)) && Number(m.reputation) > 0 ? Math.round(Number(m.reputation)) : null),
    specialty: isAdmin ? (m.specialty || "") : "",
    teamId: m.teamId || null,
    teamName: m.teamId ? __srvCtx.tn(m.teamId) : (m.formerClub ? `Свободный (экс-${m.formerClub})` : "Свободный тренер"),
    teamLogo: m.teamId ? __srvCtx.teamLogo(m.teamId) : null,
    formerClub: m.formerClub || "",
    dismissedAt: m.dismissedAt || null,
    isFreeAgent: !m.teamId || !!m.freeAgent
  })));
});

__srvCtx.app.get("/api/coach-profile/:id/stats", (req, res) => {
  const isAdmin = req.me?.role === "admin";
  const m = __srvCtx.findCoachMemberById(req.params.id);
  if (!m) return __srvCtx.fail(res, "Тренер или специалист не найден", 404);
  const curTeam = m.teamId ? __srvCtx.team(m.teamId) : null;
  const rec = __srvCtx.computeCoachRecord(m, true);
  res.json({
    season: __srvCtx.S(),
    coach: {
      id: m.id,
      name: m.name,
      role: m.role,
      roleTitle: m.roleTitle || __srvCtx.roleMetaFor(m.teamId, m.role)?.title || __srvCtx.STAFF_ROLES[m.role]?.title || m.role,
      age: m.age || null,
      nationality: m.nationality || "Россия",
      specialty: isAdmin ? (m.specialty || "") : "",
      bio: isAdmin ? (m.bio || m.brief || "") : "",
      style: isAdmin ? (m.style || "") : "",
      styleTitle: isAdmin ? (m.styleTitle || "") : "",
      favoriteFormation: isAdmin ? (m.favoriteFormation || "") : "",
      reputation: m.role === "head" ? normalizeCoachReputation(m.reputation, curTeam?.comp || "") : (Number.isFinite(Number(m.reputation)) && Number(m.reputation) > 0 ? Math.round(Number(m.reputation)) : null),
      temperament: isAdmin ? (m.temperament || "") : "",
      quote: isAdmin ? (m.quote || "") : "",
      teamId: m.teamId || null,
      currentTeamName: curTeam ? curTeam.name : (m.formerClub ? `Свободный тренер (экс-${m.formerClub})` : "Свободный тренер"),
      currentTeamLogo: curTeam ? __srvCtx.teamLogo(curTeam.id) : null,
      currentCompName: curTeam ? (__srvCtx.compOf(curTeam.comp)?.name || curTeam.comp || "") : "Рынок свободных тренеров",
      formerClub: m.formerClub || "",
      dismissedAt: m.dismissedAt || null,
      dismissedReason: m.dismissedReason || "",
      resignedVoluntarily: Boolean(m.resignedVoluntarily),
      resignationType: m.resignationType || null,
      isInterim: Boolean(m.isInterim),
      isFreeAgent: !m.teamId || !!m.freeAgent,
      pressure: (m.teamId && m.role === "head") ? (__srvCtx.db.coachPressures?.[m.teamId] || null) : null
    },
    totals: rec.season,
    allTimeTotals: rec.allTime,
    byComp: rec.byComp,
    recentMatches: rec.recentMatches,
    leagueStanding: rec.leagueStanding,
    admirers: __srvCtx.getCoachAdmirers(__srvCtx.getRelationshipsCtx(), m)
  });
});
}
