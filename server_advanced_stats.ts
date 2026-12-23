/* Расширенная футбольная статистика: xPTS, дуэты, джокеры, вратари (Save% и сухие минуты), per 90, ВАР и ЭСК, посещаемость, Книга рекордов */

import type { Express, Request, Response } from "express";

export interface AdvancedStatsServerContext {
  getDb: () => any;
  S: () => string;
  team: (id: string) => any;
  tn: (id: string) => string;
  teamLogo: (id: string) => string;
  player: (id: string) => any;
  ageOfPlayer?: (p: any) => number | null;
  compOf: (id: string) => any;
  compName: (idOrFixture: any) => string;
  roundLabel: (f: any) => string;
  isIntraSquad: (f: any) => boolean;
  isClosedFriendly: (f: any) => boolean;
  canViewFixture: (me: any, f: any) => boolean;
  ensureMatches: (ids: string[]) => Promise<void>;
  getMatch: (id: string) => any;
  findStadiumForTeam: (tid: string) => any;
  findStadiumById: (sid: string) => any;
  resolveFixtureStadiumId: (f: any) => string;
  extractVarEpisodesFromEvents: (events: any[]) => {
    varCheckEvents: number;
    varEpisodes: number;
    varOverturns: number;
    varConfirmations: number;
  };
  fail: (res: Response, msg: string, code?: number) => any;
}

const POISSON_MAX_GOALS = 8;

function factorial(n: number): number {
  let r = 1;
  for (let i = 2; i <= n; i++) r *= i;
  return r;
}

const FACTORIALS = Array.from({ length: POISSON_MAX_GOALS + 1 }, (_, i) => factorial(i));

function poissonProbs(lambda: number): number[] {
  const safeLambda = Math.max(0.05, Math.min(8.0, Number(lambda) || 0.05));
  const probs: number[] = [];
  let sum = 0;
  for (let k = 0; k <= POISSON_MAX_GOALS; k++) {
    const p = (Math.exp(-safeLambda) * Math.pow(safeLambda, k)) / FACTORIALS[k];
    probs.push(p);
    sum += p;
  }
  if (sum > 0 && sum < 1) {
    probs[POISSON_MAX_GOALS] += 1 - sum;
  }
  return probs;
}

export function computeExpectedPointsPair(xgHome: number, xgAway: number): {
  homeXPts: number;
  awayXPts: number;
  pHomeWin: number;
  pDraw: number;
  pAwayWin: number;
} {
  const ph = poissonProbs(xgHome);
  const pa = poissonProbs(xgAway);
  let pHomeWin = 0;
  let pDraw = 0;
  let pAwayWin = 0;
  for (let i = 0; i <= POISSON_MAX_GOALS; i++) {
    for (let j = 0; j <= POISSON_MAX_GOALS; j++) {
      const p = ph[i] * pa[j];
      if (i > j) pHomeWin += p;
      else if (i === j) pDraw += p;
      else pAwayWin += p;
    }
  }
  const rawH = Math.max(0, Number(xgHome) || 0);
  const rawA = Math.max(0, Number(xgAway) || 0);
  const xgDiff = rawH - rawA;
  const XPTS_DRAW_MARGIN = 0.2;
  const homeXPts = xgDiff >= XPTS_DRAW_MARGIN ? 3 : xgDiff <= -XPTS_DRAW_MARGIN ? 0 : 1;
  const awayXPts = xgDiff <= -XPTS_DRAW_MARGIN ? 3 : xgDiff >= XPTS_DRAW_MARGIN ? 0 : 1;
  return {
    homeXPts,
    awayXPts,
    pHomeWin: +pHomeWin.toFixed(3),
    pDraw: +pDraw.toFixed(3),
    pAwayWin: +pAwayWin.toFixed(3),
  };
}

function getFixtureGoals(f: any): { hg: number; ag: number } {
  const hg = typeof f.hg === "number"
    ? f.hg
    : typeof f.homeScore === "number"
      ? f.homeScore
      : Number(f.st?.teams?.home?.g || 0);
  const ag = typeof f.ag === "number"
    ? f.ag
    : typeof f.awayScore === "number"
      ? f.awayScore
      : Number(f.st?.teams?.away?.g || 0);
  return { hg, ag };
}

function sortChrono(a: any, b: any): number {
  return (
    String(a.date || "").localeCompare(String(b.date || "")) ||
    String(a.time || "").localeCompare(String(b.time || "")) ||
    (Number(a.round || 0) - Number(b.round || 0)) ||
    String(a.id || "").localeCompare(String(b.id || ""))
  );
}

async function processMatchesInChunks(
  ctx: AdvancedStatsServerContext,
  fixtures: any[],
  cb: (f: any, mObj: any) => void
) {
  const CHUNK = 35;
  for (let i = 0; i < fixtures.length; i += CHUNK) {
    const slice = fixtures.slice(i, i + CHUNK);
    await ctx.ensureMatches(slice.map((f) => f.id));
    for (const f of slice) {
      const mObj = ctx.getMatch(f.id);
      cb(f, mObj);
    }
  }
}

function resolveEventPlayerName(ctx: AdvancedStatsServerContext, pid: string, fallbackName?: string, mObj?: any): string {
  if (fallbackName && String(fallbackName).trim()) return String(fallbackName).trim();
  const dbP = pid ? ctx.player(pid) : null;
  if (dbP?.name) return dbP.name;
  const ctxName = pid && mObj?.ctx?.names?.[pid];
  if (ctxName) return String(ctxName);
  return "Игрок";
}

function resolvePlayerAge(ctx: AdvancedStatsServerContext, pid?: string | null): number | null {
  if (!pid) return null;
  const p = ctx.player(pid);
  if (!p) return null;
  if (typeof ctx.ageOfPlayer === "function") {
    const a = ctx.ageOfPlayer(p);
    if (a != null && Number.isFinite(Number(a)) && Number(a) > 0) return Number(a);
  }
  const num = Number(p.age);
  return Number.isFinite(num) && num > 0 ? num : null;
}

function buildStartersSet(db: any, f: any, mObj: any, tid: string, side: "home" | "away"): Set<string> {
  const arr =
    mObj?.ctx?.lineup?.[side]?.starters ||
    f.lineups?.[side]?.starters ||
    db.lineups?.[f.id + ":" + tid + ":" + side]?.starters ||
    db.lineups?.[f.id + ":" + tid]?.starters ||
    [];
  return new Set(
    (Array.isArray(arr) ? arr : [])
      .map((x: any) => (typeof x === "string" ? x : x?.id))
      .filter(Boolean)
  );
}

function resolveCompDisplay(ctx: AdvancedStatsServerContext, compId: string): string {
  if (!compId || compId === "all") return "Все турниры";
  const c = ctx.compOf(compId);
  return c?.name || ctx.compName(compId) || compId;
}

export interface MatchPenaltyAttempt {
  attSide: "home" | "away";
  defSide: "home" | "away";
  takerPid: string | null;
  takerName: string;
  takerTeamId: string;
  gkPid: string | null;
  gkName: string;
  gkTeamId: string;
  outcome: "goal" | "save" | "miss";
  minute: number;
}

export function extractMatchPenaltyAttempts(
  ctx: AdvancedStatsServerContext,
  f: any,
  mObj: any
): MatchPenaltyAttempt[] {
  const events: any[] = Array.isArray(mObj?.events) ? mObj.events : [];
  if (!events.length || f?.tech) return [];
  const db = ctx.getDb();

  const getPos = (pid: string | null | undefined): string => {
    if (!pid) return "";
    return String(
      ctx.player(pid)?.pos ||
      f.st?.players?.[pid]?.pos ||
      mObj?.ctx?.pos?.[pid] ||
      ""
    );
  };

  const nameToPid = new Map<string, string>();
  const regName = (pid: string, rawName?: string) => {
    const nm = String(rawName || "").trim().toLowerCase();
    if (pid && nm && !nameToPid.has(nm)) nameToPid.set(nm, pid);
  };
  for (const [pid, nm] of Object.entries(mObj?.ctx?.names || {}) as [string, any][]) {
    regName(pid, String(nm || ""));
  }
  for (const [pid, ps] of Object.entries(f.st?.players || {}) as [string, any][]) {
    regName(pid, ps?.n || ctx.player(pid)?.name || "");
  }
  const resolvePid = (rawPid: any, rawName?: any): string | null => {
    const sPid = String(rawPid || "").trim();
    if (sPid) return sPid;
    const nm = String(rawName || "").trim().toLowerCase();
    return nm ? (nameToPid.get(nm) || null) : null;
  };

  const activeGk: Record<"home" | "away", string | null> = { home: null, away: null };
  for (const s of ["home", "away"] as const) {
    const tid = s === "away" ? String(f.away || "") : String(f.home || "");
    const starters = buildStartersSet(db, f, mObj, tid, s);
    let gk = [...starters].find((pid) => getPos(pid) === "ВР") || null;
    if (!gk && f.st?.players) {
      let bestMin = -1;
      for (const [pid, ps] of Object.entries(f.st.players) as [string, any][]) {
        const psSide: "home" | "away" = ps?.side === "away" || ps?.t === f.away ? "away" : "home";
        if (psSide !== s || getPos(pid) !== "ВР") continue;
        if (ps?.started === true) {
          gk = pid;
          break;
        }
        const mins = Number(ps?.min || 0);
        if (mins > bestMin) {
          bestMin = mins;
          gk = pid;
        }
      }
    }
    activeGk[s] = gk;
  }

  const out: MatchPenaltyAttempt[] = [];
  let pending: {
    side: "home" | "away";
    time: number;
    min: number;
    takerPid: string | null;
    takerName: string;
  } | null = null;

  const sideTid = (s: "home" | "away") => (s === "away" ? String(f.away || "") : String(f.home || ""));
  const pushAtt = (
    attSide: "home" | "away",
    takerPid: string | null,
    takerNameFallback: string,
    gkPid: string | null,
    gkNameFallback: string,
    outcome: "goal" | "save" | "miss",
    minute: number
  ) => {
    const defSide: "home" | "away" = attSide === "home" ? "away" : "home";
    const takerTeamId = String((takerPid && (mObj?.ctx?.pidTeam?.[takerPid] || f.st?.players?.[takerPid]?.t)) || sideTid(attSide));
    const gkTeamId = String((gkPid && (mObj?.ctx?.pidTeam?.[gkPid] || f.st?.players?.[gkPid]?.t)) || sideTid(defSide));
    out.push({
      attSide,
      defSide,
      takerPid: takerPid || null,
      takerName: takerPid ? resolveEventPlayerName(ctx, takerPid, takerNameFallback, mObj) : (takerNameFallback || "Игрок"),
      takerTeamId,
      gkPid: gkPid || null,
      gkName: gkPid ? resolveEventPlayerName(ctx, gkPid, gkNameFallback, mObj) : (gkNameFallback || "Вратарь"),
      gkTeamId,
      outcome,
      minute,
    });
  };

  for (const ev of events) {
    if (!ev || Number(ev.min) < 0) continue;
    const evType = String(ev.type || "");
    if (evType.startsWith("pen_shootout")) continue;

    const tSec = Number(ev.min || 0) * 60 + Number(ev.sec || 0);
    if (pending && Math.abs(tSec - pending.time) > 180) pending = null;

    const rawTeam = ev.team;
    const ok = rawTeam === "home" || rawTeam === "away";
    const s: "home" | "away" = rawTeam === "away" ? "away" : "home";
    const o: "home" | "away" = s === "home" ? "away" : "home";
    const p0 = resolvePid(ev.pids?.[0], ev.players?.[0]);
    const p1 = resolvePid(ev.pids?.[1], ev.players?.[1]);

    if (evType === "sub" && ok) {
      if (p0 && (getPos(p0) === "ВР" || (p1 && p1 === activeGk[s]))) {
        activeGk[s] = p0;
      }
      continue;
    }
    if ((evType === "red" || evType === "injury") && p0 && !ev.benchCard) {
      if (p0 === activeGk.home) activeGk.home = null;
      if (p0 === activeGk.away) activeGk.away = null;
      continue;
    }
    if (evType === "var" && /отмен|не\s+назнач|не\s+будет|нет\s+пенальти/i.test(String(ev.text || ""))) {
      pending = null;
      continue;
    }
    if (evType === "penalty" && ok) {
      pending = {
        side: s,
        time: tSec,
        min: Number(ev.min || 0),
        takerPid: p0,
        takerName: String(ev.players?.[0] || ""),
      };
      continue;
    }
    if (evType === "pen_goal" && ok) {
      pushAtt(s, p0 || pending?.takerPid || null, String(ev.players?.[0] || pending?.takerName || ""), activeGk[o], "", "goal", Number(ev.min || 0));
      pending = null;
      continue;
    }
    if (evType === "pen_miss" && ok) {
      const isSaved = /вратар|отби|парир|сейв|спас/i.test(String(ev.text || ""));
      pushAtt(s, p0 || pending?.takerPid || null, String(ev.players?.[0] || pending?.takerName || ""), activeGk[o], "", isSaved ? "save" : "miss", Number(ev.min || 0));
      pending = null;
      continue;
    }
    if (evType === "shot" && ok && pending && pending.side === s) {
      if (p0) pending.takerPid = p0;
      if (ev.players?.[0]) pending.takerName = String(ev.players[0]);
      continue;
    }
    if (evType === "goal" && ok && pending && pending.side === s) {
      pushAtt(
        s,
        p0 || pending.takerPid,
        String(ev.players?.[0] || pending.takerName || ""),
        activeGk[o],
        "",
        "goal",
        Number(ev.min || pending.min || 0)
      );
      pending = null;
      continue;
    }
    if (evType === "save" && pending) {
      const attSide = pending.side;
      const defSide: "home" | "away" = attSide === "home" ? "away" : "home";
      const gkCand = (p0 && getPos(p0) === "ВР")
        ? p0
        : (p1 && getPos(p1) === "ВР")
          ? p1
          : activeGk[defSide];
      const takerCand =
        pending.takerPid ||
        (p1 && p1 !== gkCand && getPos(p1) !== "ВР" ? p1 : (p0 && p0 !== gkCand && getPos(p0) !== "ВР" ? p0 : null));
      pushAtt(
        attSide,
        takerCand,
        pending.takerName,
        gkCand || activeGk[defSide] || null,
        String(ev.players?.[0] || ""),
        "save",
        Number(ev.min || pending.min || 0)
      );
      pending = null;
      continue;
    }
    if ((evType === "miss" || evType === "post") && ok && pending && pending.side === s) {
      pushAtt(
        s,
        p0 || pending.takerPid,
        String(ev.players?.[0] || pending.takerName || ""),
        activeGk[o],
        "",
        "miss",
        Number(ev.min || pending.min || 0)
      );
      pending = null;
      continue;
    }
  }

  return out;
}

export async function computeGoalkeeperCompMetrics(
  ctx: AdvancedStatsServerContext,
  fixtures: any[]
): Promise<Map<string, {
  pid: string;
  name: string;
  age: number | null;
  teamId: string;
  team: string;
  teamLogo: string;
  games: number;
  minutes: number;
  saves: number;
  conceded: number;
  cleanSheets: number;
  savePct: number | null;
  bestCleanStreakMin: number;
  currentCleanStreakMin: number;
  streakTeamName: string;
}>> {
  const db = ctx.getDb();
  const sorted = [...fixtures].sort(sortChrono);
  const gkMap = new Map<string, {
    pid: string;
    name: string;
    age: number | null;
    teamId: string;
    team: string;
    teamLogo: string;
    games: number;
    minutes: number;
    saves: number;
    conceded: number;
    cleanSheets: number;
    savePct: number | null;
    bestCleanStreakMin: number;
    currentCleanStreakMin: number;
    streakTeamName: string;
  }>();

  await processMatchesInChunks(ctx, sorted, (f, mObj) => {
    if (!f.st?.players || f.tech || ctx.isIntraSquad(f)) return;
    const { hg, ag } = getFixtureGoals(f);
    const events: any[] = Array.isArray(mObj?.events) ? mObj.events : [];
    const ftEv = events.find((e) => e?.type === "fulltime");
    const matchEndMin = Math.max(90, Number(ftEv?.min || 90));

    // Sub events for exact pitch intervals
    const subInAt = new Map<string, number>();
    const subOutAt = new Map<string, number>();
    const redAt = new Map<string, number>();
    for (const ev of events) {
      if (ev?.type === "sub" && Array.isArray(ev.pids)) {
        const m = Math.max(0, Number(ev.min || 0));
        if (ev.pids[0]) subInAt.set(String(ev.pids[0]), m);
        if (ev.pids[1]) subOutAt.set(String(ev.pids[1]), m);
      } else if (ev?.type === "red" && ev.pids?.[0] && !ev.benchCard) {
        redAt.set(String(ev.pids[0]), Math.max(0, Number(ev.min || 0)));
      }
    }

    // Collect opponent goal minutes by defending side
    const concGoalMins: Record<"home" | "away", number[]> = { home: [], away: [] };
    for (const ev of events) {
      if (ev?.type === "goal" || ev?.type === "own_goal") {
        const scoringSide = ev.team;
        if (scoringSide === "home") concGoalMins.away.push(Math.max(0, Number(ev.min || 0)));
        else if (scoringSide === "away") concGoalMins.home.push(Math.max(0, Number(ev.min || 0)));
      }
    }
    concGoalMins.home.sort((a, b) => a - b);
    concGoalMins.away.sort((a, b) => a - b);

    for (const [pid, ps] of Object.entries(f.st.players) as [string, any][]) {
      const dbP = ctx.player(pid);
      const pos = dbP?.pos || ps.pos || mObj?.ctx?.pos?.[pid] || "";
      if (pos !== "ВР") continue;
      const minPlayed = Number(ps.min || 0);
      const played = minPlayed > 0 || ps.started === true;
      if (!played) continue;

      const side: "home" | "away" =
        ps.side === "home" || ps.side === "away"
          ? ps.side
          : ps.t === f.away
            ? "away"
            : "home";
      const tid = String(ps.t || (side === "away" ? f.away : f.home) || "");
      const oppGoalsTotal = side === "home" ? ag : hg;

      const startM = subInAt.has(pid) ? subInAt.get(pid)! : 0;
      const endM = subOutAt.has(pid)
        ? subOutAt.get(pid)!
        : redAt.has(pid)
          ? redAt.get(pid)!
          : Math.min(matchEndMin, startM + Math.max(minPlayed, 1));
      const effectiveSpan = Math.max(1, endM - startM);

      // Determine exact goals conceded while GK was on pitch
      let goalMinsInSpan: number[] = [];
      if (events.length > 0 && concGoalMins[side].length === oppGoalsTotal) {
        goalMinsInSpan = concGoalMins[side].filter((gm) => gm >= startM && gm <= endM);
      } else if (oppGoalsTotal > 0) {
        // Fallback when events don't match scoreline: distribute proportionally if full match
        if (startM === 0 && endM >= 85) {
          goalMinsInSpan = concGoalMins[side].length
            ? concGoalMins[side]
            : Array.from({ length: oppGoalsTotal }, (_, idx) =>
                Math.round(((idx + 1) * effectiveSpan) / (oppGoalsTotal + 1))
              );
        }
      }

      const concededInMatch = goalMinsInSpan.length;
      const svInMatch = Number(ps.sv || 0);
      const csInMatch = Number(ps.cs || 0) > 0 || (concededInMatch === 0 && minPlayed >= 45) ? 1 : 0;

      let rec = gkMap.get(pid);
      if (!rec) {
        rec = {
          pid,
          name: ps.n || dbP?.name || "Вратарь",
          age: resolvePlayerAge(ctx, pid),
          teamId: tid,
          team: ctx.tn(tid),
          teamLogo: ctx.teamLogo(tid),
          games: 0,
          minutes: 0,
          saves: 0,
          conceded: 0,
          cleanSheets: 0,
          savePct: null,
          bestCleanStreakMin: 0,
          currentCleanStreakMin: 0,
          streakTeamName: ctx.tn(tid),
        };
        gkMap.set(pid, rec);
      }

      rec.teamId = tid;
      rec.team = ctx.tn(tid);
      rec.teamLogo = ctx.teamLogo(tid);
      rec.games += 1;
      rec.minutes += minPlayed;
      rec.saves += svInMatch;
      rec.conceded += concededInMatch;
      rec.cleanSheets += csInMatch;

      // Update dry streak in minutes
      if (goalMinsInSpan.length === 0) {
        rec.currentCleanStreakMin += minPlayed;
        if (rec.currentCleanStreakMin > rec.bestCleanStreakMin) {
          rec.bestCleanStreakMin = rec.currentCleanStreakMin;
          rec.streakTeamName = ctx.tn(tid);
        }
      } else {
        let cursor = startM;
        for (const gm of goalMinsInSpan) {
          const seg = Math.max(0, Math.min(gm, endM) - cursor);
          rec.currentCleanStreakMin += seg;
          if (rec.currentCleanStreakMin > rec.bestCleanStreakMin) {
            rec.bestCleanStreakMin = rec.currentCleanStreakMin;
            rec.streakTeamName = ctx.tn(tid);
          }
          rec.currentCleanStreakMin = 0;
          cursor = Math.min(gm, endM);
        }
        const tail = Math.max(0, endM - cursor);
        rec.currentCleanStreakMin += tail;
        if (rec.currentCleanStreakMin > rec.bestCleanStreakMin) {
          rec.bestCleanStreakMin = rec.currentCleanStreakMin;
          rec.streakTeamName = ctx.tn(tid);
        }
      }
    }
  });

  for (const rec of gkMap.values()) {
    const shotsFaced = rec.saves + rec.conceded;
    rec.savePct = shotsFaced > 0 ? +((rec.saves / shotsFaced) * 100).toFixed(1) : null;
  }

  return gkMap;
}

export function registerAdvancedStatsRoutes(app: Express, ctx: AdvancedStatsServerContext) {
  // 1. xPTS, Дуэты, Джокеры, Вратари (Save% и сухая серия в минутах)
  app.get("/api/stats/analytics", async (req: Request, res: Response) => {
    try {
      const db = ctx.getDb();
      const comp = String(req.query.comp || "rpl").trim();
      const curSeason = ctx.S();
      const scope = String(req.query.scope || "comp").trim(); // comp | all

      const allDone = (db.fixtures || []).filter(
        (f: any) =>
          f &&
          f.status === "done" &&
          (f.season || curSeason) === curSeason &&
          !ctx.isIntraSquad(f) &&
          !ctx.isClosedFriendly(f) &&
          ctx.canViewFixture((req as any).me, f)
      );

      const compFx = (comp === "all" || scope === "all")
        ? allDone
        : allDone.filter((f: any) => f.comp === comp);

      // --- 1A. xPTS Table ---
      const xptsTeamMap = new Map<string, {
        tid: string;
        team: string;
        teamLogo: string;
        m: number;
        w: number;
        d: number;
        l: number;
        xw: number;
        xd: number;
        xl: number;
        gf: number;
        ga: number;
        pts: number;
        xPts: number;
        xg: number;
        xga: number;
        pWinSum: number;
        pDrawSum: number;
        pLossSum: number;
        hasXgMatches: number;
      }>();

      const ensureXptsTeam = (tid: string) => {
        if (!tid) return null;
        let row = xptsTeamMap.get(tid);
        if (!row) {
          row = {
            tid,
            team: ctx.tn(tid),
            teamLogo: ctx.teamLogo(tid),
            m: 0,
            w: 0,
            d: 0,
            l: 0,
            xw: 0,
            xd: 0,
            xl: 0,
            gf: 0,
            ga: 0,
            pts: 0,
            xPts: 0,
            xg: 0,
            xga: 0,
            pWinSum: 0,
            pDrawSum: 0,
            pLossSum: 0,
            hasXgMatches: 0,
          };
          xptsTeamMap.set(tid, row);
        }
        return row;
      };

      if (comp !== "all") {
        if (comp.startsWith("tournament_")) {
          const trn = (db.tournaments || []).find((x: any) => x && (x.compId === comp || `tournament_${x.id}` === comp));
          const tIds = new Set<string>(Array.isArray(trn?.teamIds) ? trn.teamIds : []);
          for (const fx of db.fixtures || []) {
            if (fx && fx.comp === comp && (fx.season || curSeason) === curSeason) {
              if (fx.home) tIds.add(fx.home);
              if (fx.away) tIds.add(fx.away);
            }
          }
          for (const tid of tIds) ensureXptsTeam(tid);
        } else {
          for (const t of db.teams || []) {
            if (t && t.comp === comp) ensureXptsTeam(t.id);
          }
        }
      }

      for (const f of compFx) {
        if (f.tech?.both) continue;
        const { hg, ag } = getFixtureGoals(f);
        const stHome = f.st?.teams?.home;
        const stAway = f.st?.teams?.away;
        const hasXg = stHome && stAway && (Number.isFinite(Number(stHome.xg)) || Number.isFinite(Number(stAway.xg)));
        const xgH = hasXg ? Math.max(0, Number(stHome.xg || 0)) : hg;
        const xgA = hasXg ? Math.max(0, Number(stAway.xg || 0)) : ag;

        const ep = computeExpectedPointsPair(xgH, xgA);
        const hRow = ensureXptsTeam(f.home);
        const aRow = ensureXptsTeam(f.away);
        if (hRow) {
          hRow.m += 1;
          hRow.gf += hg;
          hRow.ga += ag;
          hRow.xg += hasXg ? Number(stHome.xg || 0) : hg;
          hRow.xga += hasXg ? Number(stAway.xg || 0) : ag;
          if (hasXg) hRow.hasXgMatches += 1;
          hRow.xPts += ep.homeXPts;
          if (ep.homeXPts === 3) hRow.xw += 1;
          else if (ep.homeXPts === 1) hRow.xd += 1;
          else hRow.xl += 1;
          hRow.pWinSum += ep.pHomeWin;
          hRow.pDrawSum += ep.pDraw;
          hRow.pLossSum += ep.pAwayWin;
          if (hg > ag) { hRow.w += 1; hRow.pts += 3; }
          else if (hg === ag) { hRow.d += 1; hRow.pts += 1; }
          else { hRow.l += 1; }
        }
        if (aRow) {
          aRow.m += 1;
          aRow.gf += ag;
          aRow.ga += hg;
          aRow.xg += hasXg ? Number(stAway.xg || 0) : ag;
          aRow.xga += hasXg ? Number(stHome.xg || 0) : hg;
          if (hasXg) aRow.hasXgMatches += 1;
          aRow.xPts += ep.awayXPts;
          if (ep.awayXPts === 3) aRow.xw += 1;
          else if (ep.awayXPts === 1) aRow.xd += 1;
          else aRow.xl += 1;
          aRow.pWinSum += ep.pAwayWin;
          aRow.pDrawSum += ep.pDraw;
          aRow.pLossSum += ep.pHomeWin;
          if (ag > hg) { aRow.w += 1; aRow.pts += 3; }
          else if (ag === hg) { aRow.d += 1; aRow.pts += 1; }
          else { aRow.l += 1; }
        }
      }

      const xptsList = Array.from(xptsTeamMap.values()).map((r) => ({
        ...r,
        gd: r.gf - r.ga,
        xg: +r.xg.toFixed(2),
        xga: +r.xga.toFixed(2),
        xgd: +(r.xg - r.xga).toFixed(2),
        xPts: Math.round(r.xPts),
        ptsDiff: Math.round(r.pts - Math.round(r.xPts)),
        actualPos: 0,
        xPos: 0,
        posDiff: 0,
      }));

      const byActual = [...xptsList].sort(
        (a, b) => b.pts - a.pts || b.w - a.w || b.gd - a.gd || b.gf - a.gf || a.team.localeCompare(b.team)
      );
      byActual.forEach((r, idx) => { r.actualPos = idx + 1; });

      const byXpts = [...xptsList].sort(
        (a, b) => b.xPts - a.xPts || b.xgd - a.xgd || b.xg - a.xg || b.pts - a.pts || a.team.localeCompare(b.team)
      );
      byXpts.forEach((r, idx) => {
        r.xPos = idx + 1;
        r.posDiff = r.xPos - r.actualPos; // >0 means team is higher in actual table than expected (luck/clinical)
      });

      // --- 1B. Duos & 1C. Jokers ---
      const duoMap = new Map<string, {
        key: string;
        p1Id: string;
        p1Name: string;
        p1Age: number | null;
        p2Id: string;
        p2Name: string;
        p2Age: number | null;
        teamId: string;
        team: string;
        teamLogo: string;
        p1GoalsFromP2: number;
        p2GoalsFromP1: number;
        totalGoals: number;
        matchesSet: Set<string>;
      }>();

      const jokerMap = new Map<string, {
        pid: string;
        name: string;
        age: number | null;
        pos: string;
        teamId: string;
        team: string;
        teamLogo: string;
        subIns: number;
        subMin: number;
        subGoals: number;
        subAssists: number;
        subGa: number;
        totalGames: number;
      }>();

      const penaltyTakerMap = new Map<string, {
        pid: string;
        name: string;
        age: number | null;
        pos: string;
        teamId: string;
        team: string;
        teamLogo: string;
        scored: number;
        savedByGk: number;
        missed: number;
        taken: number;
      }>();

      const penaltyGkMap = new Map<string, {
        pid: string;
        name: string;
        age: number | null;
        teamId: string;
        team: string;
        teamLogo: string;
        saved: number;
        conceded: number;
        missed: number;
        faced: number;
      }>();

      const nonTechFx = compFx.filter((f: any) => !f.tech);
      await processMatchesInChunks(ctx, nonTechFx, (f, mObj) => {
        const events: any[] = Array.isArray(mObj?.events) ? mObj.events : [];

        // Penalty attempts (takers & goalkeepers)
        const penAttempts = extractMatchPenaltyAttempts(ctx, f, mObj);
        for (const pa of penAttempts) {
          if (pa.takerPid) {
            const dbP = ctx.player(pa.takerPid);
            const tTid = pa.takerTeamId || (pa.attSide === "away" ? f.away : f.home);
            let pt = penaltyTakerMap.get(pa.takerPid);
            if (!pt) {
              pt = {
                pid: pa.takerPid,
                name: dbP?.name || pa.takerName || "Игрок",
                age: resolvePlayerAge(ctx, pa.takerPid),
                pos: dbP?.pos || f.st?.players?.[pa.takerPid]?.pos || "",
                teamId: tTid,
                team: ctx.tn(tTid),
                teamLogo: ctx.teamLogo(tTid),
                scored: 0,
                savedByGk: 0,
                missed: 0,
                taken: 0,
              };
              penaltyTakerMap.set(pa.takerPid, pt);
            }
            pt.taken += 1;
            if (pa.outcome === "goal") pt.scored += 1;
            else if (pa.outcome === "save") pt.savedByGk += 1;
            else pt.missed += 1;
          }
          if (pa.gkPid) {
            const dbGk = ctx.player(pa.gkPid);
            const gTid = pa.gkTeamId || (pa.defSide === "away" ? f.away : f.home);
            let pg = penaltyGkMap.get(pa.gkPid);
            if (!pg) {
              pg = {
                pid: pa.gkPid,
                name: dbGk?.name || pa.gkName || "Вратарь",
                age: resolvePlayerAge(ctx, pa.gkPid),
                teamId: gTid,
                team: ctx.tn(gTid),
                teamLogo: ctx.teamLogo(gTid),
                saved: 0,
                conceded: 0,
                missed: 0,
                faced: 0,
              };
              penaltyGkMap.set(pa.gkPid, pg);
            }
            pg.faced += 1;
            if (pa.outcome === "save") pg.saved += 1;
            else if (pa.outcome === "goal") pg.conceded += 1;
            else pg.missed += 1;
          }
        }

        // Duos from goal events
        for (const ev of events) {
          if (ev?.type !== "goal") continue;
          const scorerId = String(ev.pids?.[0] || "").trim();
          const assistId = String(ev.pids?.[1] || "").trim();
          if (!scorerId || !assistId || scorerId === assistId) continue;
          const side: "home" | "away" = ev.team === "away" ? "away" : "home";
          const tid = String(
            mObj?.ctx?.pidTeam?.[scorerId] ||
            f.st?.players?.[scorerId]?.t ||
            (side === "away" ? f.away : f.home) ||
            ""
          );
          const scorerName = resolveEventPlayerName(ctx, scorerId, ev.players?.[0], mObj);
          const assistName = resolveEventPlayerName(ctx, assistId, ev.players?.[1], mObj);

          const [aId, bId] = scorerId < assistId ? [scorerId, assistId] : [assistId, scorerId];
          const [aName, bName] = scorerId < assistId ? [scorerName, assistName] : [assistName, scorerName];
          const key = `${tid}|${aId}|${bId}`;
          let d = duoMap.get(key);
          if (!d) {
            d = {
              key,
              p1Id: aId,
              p1Name: aName,
              p1Age: resolvePlayerAge(ctx, aId),
              p2Id: bId,
              p2Name: bName,
              p2Age: resolvePlayerAge(ctx, bId),
              teamId: tid,
              team: ctx.tn(tid),
              teamLogo: ctx.teamLogo(tid),
              p1GoalsFromP2: 0,
              p2GoalsFromP1: 0,
              totalGoals: 0,
              matchesSet: new Set<string>(),
            };
            duoMap.set(key, d);
          }
          if (scorerId === aId) d.p1GoalsFromP2 += 1;
          else d.p2GoalsFromP1 += 1;
          d.totalGoals += 1;
          d.matchesSet.add(f.id);
        }

        // Jokers (substitutes impact)
        if (!f.st?.players) return;
        const ftEv = events.find((e) => e?.type === "fulltime");
        const matchEndMin = Math.max(90, Number(ftEv?.min || 90));
        const startersHome = buildStartersSet(db, f, mObj, f.home, "home");
        const startersAway = buildStartersSet(db, f, mObj, f.away, "away");
        const subInMinByPid = new Map<string, number>();
        for (const ev of events) {
          if (ev?.type === "sub" && ev.pids?.[0]) {
            subInMinByPid.set(String(ev.pids[0]), Math.max(0, Number(ev.min || 0)));
          }
        }

        for (const [pid, ps] of Object.entries(f.st.players) as [string, any][]) {
          const minVal = Number(ps.min || 0);
          const gVal = Number(ps.g || 0);
          const aVal = Number(ps.a || 0);
          const side: "home" | "away" =
            ps.side === "home" || ps.side === "away"
              ? ps.side
              : ps.t === f.away
                ? "away"
                : "home";
          const startersSet = side === "away" ? startersAway : startersHome;
          const isStarter = ps.started === true || startersSet.has(pid);
          const hasSubIn = subInMinByPid.has(pid);
          const isSubIn = !isStarter && (hasSubIn || minVal > 0);
          const played = isStarter || isSubIn;
          if (!played) continue;

          const effectiveSubMin = minVal > 0
            ? minVal
            : hasSubIn
              ? Math.max(1, matchEndMin - (subInMinByPid.get(pid) || 0))
              : 0;

          const dbP = ctx.player(pid);
          const tid = String(ps.t || (side === "away" ? f.away : f.home) || "");
          let jk = jokerMap.get(pid);
          if (!jk) {
            jk = {
              pid,
              name: ps.n || dbP?.name || "Игрок",
              age: resolvePlayerAge(ctx, pid),
              pos: dbP?.pos || ps.pos || "",
              teamId: tid,
              team: ctx.tn(tid),
              teamLogo: ctx.teamLogo(tid),
              subIns: 0,
              subMin: 0,
              subGoals: 0,
              subAssists: 0,
              subGa: 0,
              totalGames: 0,
            };
            jokerMap.set(pid, jk);
          }
          jk.totalGames += 1;
          jk.teamId = tid;
          jk.team = ctx.tn(tid);
          jk.teamLogo = ctx.teamLogo(tid);
          if (isSubIn) {
            jk.subIns += 1;
            jk.subMin += effectiveSubMin;
            jk.subGoals += gVal;
            jk.subAssists += aVal;
            jk.subGa += gVal + aVal;
          }
        }
      });

      const duos = Array.from(duoMap.values())
        .map((d) => {
          // Order so the primary scorer is first for display clarity
          const flip = d.p2GoalsFromP1 > d.p1GoalsFromP2;
          return {
            key: d.key,
            primaryId: flip ? d.p2Id : d.p1Id,
            primaryName: flip ? d.p2Name : d.p1Name,
            primaryAge: flip ? d.p2Age : d.p1Age,
            secondaryId: flip ? d.p1Id : d.p2Id,
            secondaryName: flip ? d.p1Name : d.p2Name,
            secondaryAge: flip ? d.p1Age : d.p2Age,
            primaryScored: flip ? d.p2GoalsFromP1 : d.p1GoalsFromP2,
            secondaryScored: flip ? d.p1GoalsFromP2 : d.p2GoalsFromP1,
            totalGoals: d.totalGoals,
            matchesCount: d.matchesSet.size,
            teamId: d.teamId,
            team: d.team,
            teamLogo: d.teamLogo,
          };
        })
        .sort((a, b) => b.totalGoals - a.totalGoals || b.primaryScored - a.primaryScored || a.matchesCount - b.matchesCount)
        .slice(0, 40);

      const jokers = Array.from(jokerMap.values())
        .filter((j) => j.subIns > 0 && (j.subGa > 0 || j.subMin > 0))
        .map((j) => ({
          ...j,
          subGaPer90: j.subMin > 0 ? +((j.subGa / j.subMin) * 90).toFixed(2) : 0,
          subGoalsPer90: j.subMin > 0 ? +((j.subGoals / j.subMin) * 90).toFixed(2) : 0,
        }))
        .sort((a, b) => b.subGa - a.subGa || b.subGoals - a.subGoals || b.subGaPer90 - a.subGaPer90 || b.subIns - a.subIns)
        .slice(0, 40);

      // --- 1D. Goalkeepers (Save % and Clean Streak in minutes) ---
      const gkMap = await computeGoalkeeperCompMetrics(ctx, nonTechFx);
      const goalkeepers = Array.from(gkMap.values()).sort(
        (a, b) =>
          b.bestCleanStreakMin - a.bestCleanStreakMin ||
          (b.savePct ?? -1) - (a.savePct ?? -1) ||
          b.saves - a.saves
      );

      const penaltyTakers = Array.from(penaltyTakerMap.values())
        .map((t) => ({
          ...t,
          pct: t.taken > 0 ? +((t.scored / t.taken) * 100).toFixed(1) : 0,
        }))
        .sort((a, b) => b.scored - a.scored || b.pct - a.pct || b.taken - a.taken || a.name.localeCompare(b.name));

      const penaltyGoalkeepers = Array.from(penaltyGkMap.values())
        .map((g) => ({
          ...g,
          savePct: g.faced > 0 ? +((g.saved / g.faced) * 100).toFixed(1) : 0,
        }))
        .sort((a, b) => b.saved - a.saved || b.savePct - a.savePct || b.faced - a.faced || a.name.localeCompare(b.name));

      res.json({
        comp,
        compName: resolveCompDisplay(ctx, comp),
        season: curSeason,
        matchesAnalyzed: compFx.length,
        xptsTable: byXpts,
        duos,
        jokers,
        goalkeepers,
        penaltyTakers,
        penaltyGoalkeepers,
      });
    } catch (err: any) {
      console.error("[GET /api/stats/analytics]", err);
      return ctx.fail(res, err?.message || "Ошибка расчёта расширенной аналитики", 500);
    }
  });

  // 2. Баланс ВАР и ЭСК по клубам
  app.get("/api/stats/var-esk", async (req: Request, res: Response) => {
    try {
      const db = ctx.getDb();
      const comp = String(req.query.comp || "rpl").trim();
      const showAll = String(req.query.all || "") === "1" || comp === "all";
      const curSeason = ctx.S();

      const doneFx = (db.fixtures || []).filter(
        (f: any) =>
          f &&
          f.status === "done" &&
          !f.tech &&
          !ctx.isIntraSquad(f) &&
          !ctx.isClosedFriendly(f) &&
          (f.season || curSeason) === curSeason &&
          (showAll || f.comp === comp) &&
          ctx.canViewFixture((req as any).me, f)
      );

      const clubMap = new Map<string, {
        tid: string;
        team: string;
        teamLogo: string;
        comp: string;
        matches: number;
        varEpisodes: number;
        varFavor: number;
        varAgainst: number;
        varNeutral: number;
        varOverturns: number;
        refFavor: number;
        refAgainst: number;
        penFavor: number;
        penAgainst: number;
        eskTotal: number;
        eskIncorrect: number;
        eskCorrect: number;
        eskPending: number;
        netBalance: number;
      }>();

      const ensureClub = (tid: string, cId = "") => {
        if (!tid) return null;
        let r = clubMap.get(tid);
        if (!r) {
          const tObj = ctx.team(tid);
          r = {
            tid,
            team: ctx.tn(tid),
            teamLogo: ctx.teamLogo(tid),
            comp: tObj?.comp || cId,
            matches: 0,
            varEpisodes: 0,
            varFavor: 0,
            varAgainst: 0,
            varNeutral: 0,
            varOverturns: 0,
            refFavor: 0,
            refAgainst: 0,
            penFavor: 0,
            penAgainst: 0,
            eskTotal: 0,
            eskIncorrect: 0,
            eskCorrect: 0,
            eskPending: 0,
            netBalance: 0,
          };
          clubMap.set(tid, r);
        }
        return r;
      };

      if (!showAll && comp !== "all") {
        for (const t of db.teams || []) {
          if (t && t.comp === comp) ensureClub(t.id, comp);
        }
      }

      const notableVarEpisodes: Array<{
        matchId: string;
        date: string;
        compName: string;
        homeName: string;
        awayName: string;
        score: string;
        minute: number;
        verdictType: "favor_home" | "favor_away" | "confirmed";
        text: string;
      }> = [];

      const classifyVarClusterSide = (
        cl: any[],
        f: any,
        hName: string,
        aName: string,
        mObj: any
      ): { verdict: "favor_home" | "favor_away" | "confirmed"; overturned: boolean; summaryText: string; minute: number } => {
        const texts = cl.map((e) => String(e.text || "")).join(" | ");
        const lastEv = cl[cl.length - 1] || {};
        const lastText = String(lastEv.text || "");
        const minute = Number(lastEv.min || cl[0]?.min || 0);
        const disallowed = cl.some((e) => Boolean(e.disallowedGoal));
        const overturned =
          disallowed ||
          cl.some((e) => {
            const txt = String(e.text || "");
            return (
              e.type === "var" &&
              /(?:отмен|изменил|пересмотр|не\s+засчитан|гол\s+отмен|пенальти\s+не\s+назначен|пенальти\s+отмен|снял\s+красн|вместо\s+ж[её]лт)/i.test(txt) &&
              !/подтвердил|гол\s+засчитан|в\s+силе/i.test(txt)
            );
          });

        if (!overturned) {
          return { verdict: "confirmed", overturned: false, summaryText: lastText || texts, minute };
        }

        // Determine which side suffered or benefitted
        const lower = texts.toLowerCase();
        const hLow = hName.toLowerCase();
        const aLow = aName.toLowerCase();

        // Check pids involved
        let sideMentioned: "home" | "away" | null = null;
        for (const ev of cl) {
          if (ev.team === "home" || ev.team === "away") {
            sideMentioned = ev.team;
            break;
          }
          for (const pid of ev.pids || []) {
            const ps = mObj?.ctx?.pidSide?.[pid] || f.st?.players?.[pid]?.side;
            if (ps === "home" || ps === "away") {
              sideMentioned = ps;
              break;
            }
          }
          if (sideMentioned) break;
        }
        if (!sideMentioned) {
          if (hLow && lower.includes(hLow) && !(aLow && lower.includes(aLow))) sideMentioned = "home";
          else if (aLow && lower.includes(aLow) && !(hLow && lower.includes(hLow))) sideMentioned = "away";
        }

        const isPenaltyDenied = /пенальти\s+(?:не\s+назначен|отмен|не\s+будет)|нет\s+пенальти/i.test(lower);
        const isGoalDisallowed = disallowed || /гол\s+(?:не\s+засчитан|отмен)|отменя[ею]т\s+гол|взятие\s+ворот\s+отмен/i.test(lower);
        const isPenaltyAwarded = /(?:назначен\s+пенальти|указывает\s+на\s+точку|ставит\s+на\s+точку)/i.test(lower);
        const isRedCancelled = /красн[а-яё]*\s+(?:карточк[ауы]\s+)?отмен|снял\s+красн/i.test(lower);

        if (sideMentioned === "home") {
          if (isPenaltyDenied || isRedCancelled) {
            return { verdict: "favor_home", overturned: true, summaryText: lastText, minute };
          }
          if (isGoalDisallowed || isPenaltyAwarded) {
            return { verdict: "favor_away", overturned: true, summaryText: lastText, minute };
          }
        } else if (sideMentioned === "away") {
          if (isPenaltyDenied || isRedCancelled) {
            return { verdict: "favor_away", overturned: true, summaryText: lastText, minute };
          }
          if (isGoalDisallowed || isPenaltyAwarded) {
            return { verdict: "favor_home", overturned: true, summaryText: lastText, minute };
          }
        }
        return { verdict: "confirmed", overturned: true, summaryText: lastText, minute };
      };

      await processMatchesInChunks(ctx, doneFx, (f, mObj) => {
        const hClub = ensureClub(f.home, f.comp);
        const aClub = ensureClub(f.away, f.comp);
        if (hClub) hClub.matches += 1;
        if (aClub) aClub.matches += 1;

        const stH = f.st?.teams?.home || {};
        const stA = f.st?.teams?.away || {};
        if (hClub) {
          hClub.refFavor += Number(stH.refF || 0);
          hClub.refAgainst += Number(stH.refA || 0);
          hClub.penFavor += Number(stH.penF || 0);
          hClub.penAgainst += Number(stH.penA || 0);
        }
        if (aClub) {
          aClub.refFavor += Number(stA.refF || 0);
          aClub.refAgainst += Number(stA.refA || 0);
          aClub.penFavor += Number(stA.penF || 0);
          aClub.penAgainst += Number(stA.penA || 0);
        }

        const events: any[] = Array.isArray(mObj?.events) ? mObj.events : [];
        if (!events.length) return;

        // Reconstruct clusters similar to extractVarEpisodesFromEvents
        const varRaw = events.filter(
          (e) =>
            e &&
            (e.type === "var" ||
              (e.type === "offside" && e.disallowedGoal && /вар|var|видео|повтор|стоп-кадр|лини/i.test(String(e.text || ""))))
        );
        const sortedVar = [...varRaw].sort(
          (a, b) => (Number(a.min || 0) * 60 + Number(a.sec || 0)) - (Number(b.min || 0) * 60 + Number(b.sec || 0))
        );
        const clusters: any[][] = [];
        for (const ev of sortedVar) {
          const m = Number(ev.min || 0);
          const lastCl = clusters[clusters.length - 1];
          if (!lastCl || m - Number(lastCl[lastCl.length - 1]?.min || 0) > 6) {
            clusters.push([ev]);
          } else {
            lastCl.push(ev);
          }
        }

        const hName = ctx.tn(f.home);
        const aName = ctx.tn(f.away);
        const { hg, ag } = getFixtureGoals(f);

        for (const cl of clusters) {
          const resCl = classifyVarClusterSide(cl, f, hName, aName, mObj);
          if (hClub) hClub.varEpisodes += 1;
          if (aClub) aClub.varEpisodes += 1;
          if (resCl.overturned) {
            if (hClub) hClub.varOverturns += 1;
            if (aClub) aClub.varOverturns += 1;
          }
          if (resCl.verdict === "favor_home") {
            if (hClub) hClub.varFavor += 1;
            if (aClub) aClub.varAgainst += 1;
          } else if (resCl.verdict === "favor_away") {
            if (aClub) aClub.varFavor += 1;
            if (hClub) hClub.varAgainst += 1;
          } else {
            if (hClub) hClub.varNeutral += 1;
            if (aClub) aClub.varNeutral += 1;
          }

          if (notableVarEpisodes.length < 30 && resCl.summaryText) {
            notableVarEpisodes.push({
              matchId: f.id,
              date: f.date || "",
              compName: resolveCompDisplay(ctx, f.comp),
              homeName: hName,
              awayName: aName,
              score: `${hg}:${ag}`,
              minute: resCl.minute,
              verdictType: resCl.verdict,
              text: resCl.summaryText.slice(0, 220),
            });
          }
        }
      });

      // ESK RFS cases (db.eskCases)
      const eskCases: any[] = Array.isArray(db.eskCases) ? db.eskCases : [];
      const teamByNameLow = new Map<string, any>();
      for (const t of db.teams || []) {
        if (t?.name) teamByNameLow.set(String(t.name).trim().toLowerCase(), t);
      }
      const eskList: any[] = [];
      for (const ec of eskCases) {
        if (!ec) continue;
        const fxMatch = ec.matchId ? (db.fixtures || []).find((x: any) => x.id === ec.matchId) : null;
        if (!showAll && fxMatch && fxMatch.comp !== comp) continue;
        const claimantStr = String(ec.clubClaimant || "").trim().toLowerCase();
        const claimantTeam =
          (ec.clubId && ctx.team(ec.clubId)) ||
          teamByNameLow.get(claimantStr) ||
          null;
        if (claimantTeam) {
          if (!showAll && claimantTeam.comp !== comp && !fxMatch) continue;
          const row = ensureClub(claimantTeam.id, claimantTeam.comp);
          if (row) {
            row.eskTotal += 1;
            if (ec.verdict === "incorrect") row.eskIncorrect += 1;
            else if (ec.verdict === "correct") row.eskCorrect += 1;
            else row.eskPending += 1;
          }
        }
        eskList.push({
          id: ec.id,
          matchId: ec.matchId || "",
          matchTitle: ec.matchTitle || "",
          minute: ec.minute ?? null,
          episode: ec.episode || "",
          referee: ec.referee || "",
          varReferee: ec.varReferee || "",
          clubClaimant: ec.clubClaimant || "",
          status: ec.status || "pending",
          verdict: ec.verdict || "",
          officialComment: ec.officialComment || "",
          createdAt: ec.createdAt || "",
        });
      }

      const clubs = Array.from(clubMap.values())
        .map((c) => {
          const netVar = c.varFavor - c.varAgainst;
          const netRef = c.refFavor - c.refAgainst;
          return {
            ...c,
            netVar,
            netRef,
            netBalance: netVar + netRef,
          };
        })
        .sort(
          (a, b) =>
            b.netBalance - a.netBalance ||
            b.varEpisodes - a.varEpisodes ||
            (b.refFavor + b.refAgainst) - (a.refFavor + a.refAgainst) ||
            a.team.localeCompare(b.team)
        );

      res.json({
        comp,
        compName: showAll ? "Все турниры" : resolveCompDisplay(ctx, comp),
        showAll,
        season: curSeason,
        clubs,
        notableVarEpisodes: notableVarEpisodes.sort((a, b) => b.date.localeCompare(a.date)).slice(0, 20),
        eskCases: eskList.slice(0, 30),
        totals: {
          matches: doneFx.length,
          varEpisodes: clubs.reduce((s, c) => s + c.varEpisodes, 0) / 2,
          varOverturns: clubs.reduce((s, c) => s + c.varOverturns, 0) / 2,
          refErrors: clubs.reduce((s, c) => s + c.refFavor, 0),
          eskCases: eskList.length,
        },
      });
    } catch (err: any) {
      console.error("[GET /api/stats/var-esk]", err);
      return ctx.fail(res, err?.message || "Ошибка загрузки статистики ВАР и ЭСК", 500);
    }
  });

  // 3. Посещаемость и заполняемость трибун
  app.get("/api/stats/attendance", (req: Request, res: Response) => {
    try {
      const db = ctx.getDb();
      const comp = String(req.query.comp || "rpl").trim();
      const showAll = String(req.query.all || "") === "1" || comp === "all";
      const curSeason = ctx.S();

      const plans: Record<string, any> = db.stadiumMatchPlans || {};
      const clubStats = new Map<string, {
        tid: string;
        team: string;
        teamLogo: string;
        comp: string;
        stadiumId: string;
        stadiumName: string;
        city: string;
        capacity: number;
        matches: number;
        totalAttendance: number;
        totalCapacity: number;
        totalHomeFans: number;
        totalAwayFans: number;
        maxAttendance: number;
        maxFillPct: number;
        maxMatchId: string;
        maxOpponent: string;
        maxDate: string;
        highFillMatches: number;
        highFillPts: number;
        homePts: number;
      }>();

      const matchesList: Array<{
        matchId: string;
        date: string;
        comp: string;
        compName: string;
        roundLabel: string;
        homeId: string;
        homeName: string;
        homeLogo: string;
        awayId: string;
        awayName: string;
        awayLogo: string;
        score: string;
        stadiumName: string;
        capacity: number;
        totalAttendance: number;
        homeFans: number;
        awayFans: number;
        fillPct: number;
      }> = [];

      const relevantFx = (db.fixtures || []).filter(
        (f: any) =>
          f &&
          (f.season || curSeason) === curSeason &&
          !ctx.isIntraSquad(f) &&
          !ctx.isClosedFriendly(f) &&
          (showAll || f.comp === comp) &&
          ctx.canViewFixture((req as any).me, f)
      );

      for (const f of relevantFx) {
        const plan = plans[f.id];
        const stlm = plan?.settlement || null;
        const aiEv = plan?.aiEval || null;
        const totalAtt = Number(stlm?.totalAttendance ?? aiEv?.totalAttendance ?? f.attendance ?? 0);
        if (!totalAtt || totalAtt <= 0) continue;

        const stadId = ctx.resolveFixtureStadiumId(f);
        const stad = (stadId && ctx.findStadiumById(stadId)) || ctx.findStadiumForTeam(f.home);
        const cap = Number(stlm?.capacity || f.stadiumCapacity || stad?.capacity || 0);
        const fillPct = Number(
          stlm?.fillPct ?? (cap > 0 ? Math.min(100, Math.round((totalAtt / cap) * 100)) : 0)
        );
        const homeFans = Number(stlm?.homeFans ?? aiEv?.homeFans ?? totalAtt);
        const awayFans = Number(stlm?.awayFans ?? aiEv?.awayFans ?? 0);
        const { hg, ag } = getFixtureGoals(f);
        const isDone = f.status === "done";
        const scoreStr = isDone ? `${hg}:${ag}` : "—:—";

        matchesList.push({
          matchId: f.id,
          date: f.date || "",
          comp: f.comp || "",
          compName: resolveCompDisplay(ctx, f.comp),
          roundLabel: f.label || ctx.roundLabel(f) || "",
          homeId: f.home,
          homeName: ctx.tn(f.home),
          homeLogo: ctx.teamLogo(f.home),
          awayId: f.away,
          awayName: ctx.tn(f.away),
          awayLogo: ctx.teamLogo(f.away),
          score: scoreStr,
          stadiumName: f.stadium || stad?.name || "Стадион",
          capacity: cap,
          totalAttendance: totalAtt,
          homeFans,
          awayFans,
          fillPct,
        });

        let c = clubStats.get(f.home);
        if (!c) {
          const homeTeam = ctx.team(f.home);
          const homeStad = ctx.findStadiumForTeam(f.home);
          c = {
            tid: f.home,
            team: ctx.tn(f.home),
            teamLogo: ctx.teamLogo(f.home),
            comp: homeTeam?.comp || f.comp,
            stadiumId: homeStad?.id || stad?.id || "",
            stadiumName: homeStad?.name || f.stadium || stad?.name || "Стадион",
            city: homeStad?.city || homeTeam?.city || f.city || "",
            capacity: Number(homeStad?.capacity || cap || 0),
            matches: 0,
            totalAttendance: 0,
            totalCapacity: 0,
            totalHomeFans: 0,
            totalAwayFans: 0,
            maxAttendance: 0,
            maxFillPct: 0,
            maxMatchId: "",
            maxOpponent: "",
            maxDate: "",
            highFillMatches: 0,
            highFillPts: 0,
            homePts: 0,
          };
          clubStats.set(f.home, c);
        }

        c.matches += 1;
        c.totalAttendance += totalAtt;
        c.totalCapacity += cap > 0 ? cap : totalAtt;
        c.totalHomeFans += homeFans;
        c.totalAwayFans += awayFans;
        if (totalAtt > c.maxAttendance) {
          c.maxAttendance = totalAtt;
          c.maxFillPct = fillPct;
          c.maxMatchId = f.id;
          c.maxOpponent = ctx.tn(f.away);
          c.maxDate = f.date || "";
        }
        if (isDone) {
          const pts = hg > ag ? 3 : hg === ag ? 1 : 0;
          c.homePts += pts;
          if (fillPct >= 75) {
            c.highFillMatches += 1;
            c.highFillPts += pts;
          }
        }
      }

      const clubs = Array.from(clubStats.values())
        .map((c) => ({
          ...c,
          avgAttendance: c.matches > 0 ? Math.round(c.totalAttendance / c.matches) : 0,
          avgFillPct: c.totalCapacity > 0 ? Math.min(100, Math.round((c.totalAttendance / c.totalCapacity) * 100)) : 0,
          avgHomeFans: c.matches > 0 ? Math.round(c.totalHomeFans / c.matches) : 0,
          avgAwayFans: c.matches > 0 ? Math.round(c.totalAwayFans / c.matches) : 0,
        }))
        .sort((a, b) => b.avgAttendance - a.avgAttendance || b.avgFillPct - a.avgFillPct);

      const totalAttSum = matchesList.reduce((s, m) => s + m.totalAttendance, 0);
      const totalCapSum = matchesList.reduce((s, m) => s + (m.capacity > 0 ? m.capacity : m.totalAttendance), 0);

      res.json({
        comp,
        compName: showAll ? "Все турниры" : resolveCompDisplay(ctx, comp),
        showAll,
        season: curSeason,
        summary: {
          matchesCount: matchesList.length,
          totalAttendance: totalAttSum,
          avgAttendance: matchesList.length > 0 ? Math.round(totalAttSum / matchesList.length) : 0,
          avgFillPct: totalCapSum > 0 ? Math.min(100, Math.round((totalAttSum / totalCapSum) * 100)) : 0,
          maxMatch: [...matchesList].sort((a, b) => b.totalAttendance - a.totalAttendance)[0] || null,
        },
        clubs,
        topByAttendance: [...matchesList].sort((a, b) => b.totalAttendance - a.totalAttendance).slice(0, 15),
        topByFillPct: [...matchesList].sort((a, b) => b.fillPct - a.fillPct || b.totalAttendance - a.totalAttendance).slice(0, 15),
      });
    } catch (err: any) {
      console.error("[GET /api/stats/attendance]", err);
      return ctx.fail(res, err?.message || "Ошибка загрузки статистики посещаемости", 500);
    }
  });

  // 4. Книга рекордов сезона и всей истории
  app.get("/api/stats/records", async (req: Request, res: Response) => {
    try {
      const db = ctx.getDb();
      const comp = String(req.query.comp || "all").trim();
      const scope = String(req.query.scope || "season").trim(); // season | all
      const curSeason = ctx.S();

      const doneFx = (db.fixtures || []).filter(
        (f: any) =>
          f &&
          f.status === "done" &&
          !ctx.isIntraSquad(f) &&
          !ctx.isClosedFriendly(f) &&
          (scope === "all" || (f.season || curSeason) === curSeason) &&
          (comp === "all" || f.comp === comp) &&
          ctx.canViewFixture((req as any).me, f)
      );

      const nonTechFx = doneFx.filter((f: any) => !f.tech).sort(sortChrono);

      // Match-level records
      let biggestWin: any = null;
      let highestScoringMatch: any = null;
      let mostCardsMatch: any = null;
      let highestAttendanceMatch: any = null;
      let fastestGoal: any = null;
      let latestGoal: any = null;

      const roundGoalMap = new Map<string, {
        key: string;
        comp: string;
        compName: string;
        season: string;
        roundLabel: string;
        totalGoals: number;
        matchesCount: number;
      }>();

      // Team streak trackers per comp+season (or across all official matches)
      type StreakAcc = {
        curWin: number; curWinFrom: string;
        bestWin: number; bestWinFrom: string; bestWinTo: string; bestWinSeason: string; bestWinComp: string;
        curUnbeaten: number; curUnbeatenFrom: string;
        bestUnbeaten: number; bestUnbeatenFrom: string; bestUnbeatenTo: string; bestUnbeatenSeason: string; bestUnbeatenComp: string;
        curGoalless: number; curGoallessFrom: string;
        bestGoalless: number; bestGoallessFrom: string; bestGoallessTo: string; bestGoallessSeason: string; bestGoallessComp: string;
        curClean: number; curCleanFrom: string;
        bestClean: number; bestCleanFrom: string; bestCleanTo: string; bestCleanSeason: string; bestCleanComp: string;
      };
      const teamStreaks = new Map<string, StreakAcc>();

      const getTeamAcc = (tid: string): StreakAcc => {
        let a = teamStreaks.get(tid);
        if (!a) {
          a = {
            curWin: 0, curWinFrom: "",
            bestWin: 0, bestWinFrom: "", bestWinTo: "", bestWinSeason: "", bestWinComp: "",
            curUnbeaten: 0, curUnbeatenFrom: "",
            bestUnbeaten: 0, bestUnbeatenFrom: "", bestUnbeatenTo: "", bestUnbeatenSeason: "", bestUnbeatenComp: "",
            curGoalless: 0, curGoallessFrom: "",
            bestGoalless: 0, bestGoallessFrom: "", bestGoallessTo: "", bestGoallessSeason: "", bestGoallessComp: "",
            curClean: 0, curCleanFrom: "",
            bestClean: 0, bestCleanFrom: "", bestCleanTo: "", bestCleanSeason: "", bestCleanComp: "",
          };
          teamStreaks.set(tid, a);
        }
        return a;
      };

      const plans: Record<string, any> = db.stadiumMatchPlans || {};

      for (const f of nonTechFx) {
        const { hg, ag } = getFixtureGoals(f);
        const hName = ctx.tn(f.home);
        const aName = ctx.tn(f.away);
        const cName = resolveCompDisplay(ctx, f.comp);
        const fSeason = f.season || curSeason;
        const diff = Math.abs(hg - ag);
        const totalGoals = hg + ag;

        if (diff > 0 && (!biggestWin || diff > biggestWin.diff || (diff === biggestWin.diff && totalGoals > biggestWin.totalGoals))) {
          const homeWon = hg > ag;
          biggestWin = {
            diff,
            totalGoals,
            hg,
            ag,
            score: `${hg}:${ag}`,
            winnerId: homeWon ? f.home : f.away,
            winnerName: homeWon ? hName : aName,
            winnerLogo: ctx.teamLogo(homeWon ? f.home : f.away),
            loserId: homeWon ? f.away : f.home,
            loserName: homeWon ? aName : hName,
            loserLogo: ctx.teamLogo(homeWon ? f.away : f.home),
            matchId: f.id,
            date: f.date || "",
            season: fSeason,
            compName: cName,
          };
        }

        if (!highestScoringMatch || totalGoals > highestScoringMatch.totalGoals) {
          highestScoringMatch = {
            totalGoals,
            hg,
            ag,
            score: `${hg}:${ag}`,
            homeId: f.home,
            awayId: f.away,
            homeName: hName,
            awayName: aName,
            homeLogo: ctx.teamLogo(f.home),
            awayLogo: ctx.teamLogo(f.away),
            matchId: f.id,
            date: f.date || "",
            season: fSeason,
            compName: cName,
          };
        }

        // Round goals
        const rLabel = f.label || ctx.roundLabel(f) || (f.round ? `${f.round}-й тур` : "");
        if (rLabel) {
          const rKey = `${fSeason}|${f.comp}|${rLabel}`;
          let rg = roundGoalMap.get(rKey);
          if (!rg) {
            rg = {
              key: rKey,
              comp: f.comp,
              compName: cName,
              season: fSeason,
              roundLabel: rLabel,
              totalGoals: 0,
              matchesCount: 0,
            };
            roundGoalMap.set(rKey, rg);
          }
          rg.totalGoals += totalGoals;
          rg.matchesCount += 1;
        }

        // Cards record
        const stH = f.st?.teams?.home || {};
        const stA = f.st?.teams?.away || {};
        const yc = Number(stH.yc || 0) + Number(stA.yc || 0);
        const rc = Number(stH.rc || 0) + Number(stA.rc || 0);
        const totalCards = yc + rc * 2;
        if (totalCards > 0 && (!mostCardsMatch || totalCards > mostCardsMatch.scoreWeight)) {
          mostCardsMatch = {
            scoreWeight: totalCards,
            totalCards: yc + rc,
            yc,
            rc,
            score: `${hg}:${ag}`,
            homeName: hName,
            awayName: aName,
            homeLogo: ctx.teamLogo(f.home),
            awayLogo: ctx.teamLogo(f.away),
            matchId: f.id,
            date: f.date || "",
            season: fSeason,
            compName: cName,
          };
        }

        // Attendance record
        const plan = plans[f.id];
        const att = Number(plan?.settlement?.totalAttendance ?? plan?.aiEval?.totalAttendance ?? f.attendance ?? 0);
        if (att > 0 && (!highestAttendanceMatch || att > highestAttendanceMatch.totalAttendance)) {
          const cap = Number(plan?.settlement?.capacity || f.stadiumCapacity || 0);
          highestAttendanceMatch = {
            totalAttendance: att,
            capacity: cap,
            fillPct: Number(plan?.settlement?.fillPct ?? (cap > 0 ? Math.min(100, Math.round((att / cap) * 100)) : 0)),
            stadiumName: f.stadium || "Стадион",
            score: `${hg}:${ag}`,
            homeName: hName,
            awayName: aName,
            homeLogo: ctx.teamLogo(f.home),
            awayLogo: ctx.teamLogo(f.away),
            matchId: f.id,
            date: f.date || "",
            season: fSeason,
            compName: cName,
          };
        }

        // Streaks update for both teams
        for (const [tid, gf, ga] of [[f.home, hg, ag], [f.away, ag, hg]] as [string, number, number][]) {
          if (!tid) continue;
          const acc = getTeamAcc(tid);
          const fDate = f.date || "";

          // Win streak
          if (gf > ga) {
            if (acc.curWin === 0) acc.curWinFrom = fDate;
            acc.curWin += 1;
            if (acc.curWin > acc.bestWin) {
              acc.bestWin = acc.curWin;
              acc.bestWinFrom = acc.curWinFrom;
              acc.bestWinTo = fDate;
              acc.bestWinSeason = fSeason;
              acc.bestWinComp = cName;
            }
          } else {
            acc.curWin = 0;
            acc.curWinFrom = "";
          }

          // Unbeaten streak
          if (gf >= ga) {
            if (acc.curUnbeaten === 0) acc.curUnbeatenFrom = fDate;
            acc.curUnbeaten += 1;
            if (acc.curUnbeaten > acc.bestUnbeaten) {
              acc.bestUnbeaten = acc.curUnbeaten;
              acc.bestUnbeatenFrom = acc.curUnbeatenFrom;
              acc.bestUnbeatenTo = fDate;
              acc.bestUnbeatenSeason = fSeason;
              acc.bestUnbeatenComp = cName;
            }
          } else {
            acc.curUnbeaten = 0;
            acc.curUnbeatenFrom = "";
          }

          // Goalless streak
          if (gf === 0) {
            if (acc.curGoalless === 0) acc.curGoallessFrom = fDate;
            acc.curGoalless += 1;
            if (acc.curGoalless > acc.bestGoalless) {
              acc.bestGoalless = acc.curGoalless;
              acc.bestGoallessFrom = acc.curGoallessFrom;
              acc.bestGoallessTo = fDate;
              acc.bestGoallessSeason = fSeason;
              acc.bestGoallessComp = cName;
            }
          } else {
            acc.curGoalless = 0;
            acc.curGoallessFrom = "";
          }

          // Clean sheet streak (matches)
          if (ga === 0) {
            if (acc.curClean === 0) acc.curCleanFrom = fDate;
            acc.curClean += 1;
            if (acc.curClean > acc.bestClean) {
              acc.bestClean = acc.curClean;
              acc.bestCleanFrom = acc.curCleanFrom;
              acc.bestCleanTo = fDate;
              acc.bestCleanSeason = fSeason;
              acc.bestCleanComp = cName;
            }
          } else {
            acc.curClean = 0;
            acc.curCleanFrom = "";
          }
        }
      }

      // Scan match events in chunks for fastest / latest goals
      await processMatchesInChunks(ctx, nonTechFx, (f, mObj) => {
        const events: any[] = Array.isArray(mObj?.events) ? mObj.events : [];
        if (!events.length) return;
        const { hg, ag } = getFixtureGoals(f);
        const hName = ctx.tn(f.home);
        const aName = ctx.tn(f.away);
        const cName = resolveCompDisplay(ctx, f.comp);
        const fSeason = f.season || curSeason;

        for (const ev of events) {
          if (ev?.type !== "goal" && ev?.type !== "own_goal") continue;
          const min = Number(ev.min);
          const sec = Number(ev.sec || 0);
          if (!Number.isFinite(min) || min < 0) continue;
          const totalSec = min * 60 + sec;
          const scorerId = String(ev.pids?.[0] || "");
          const scorerName = resolveEventPlayerName(ctx, scorerId, ev.players?.[0], mObj);
          const side: "home" | "away" = ev.team === "away" ? "away" : "home";
          const tid = String(
            mObj?.ctx?.pidTeam?.[scorerId] ||
            f.st?.players?.[scorerId]?.t ||
            (side === "away" ? f.away : f.home) ||
            ""
          );
          const rec = {
            min,
            sec,
            totalSec,
            isOwnGoal: ev.type === "own_goal",
            playerId: scorerId,
            playerName: scorerName,
            teamId: tid,
            teamName: ctx.tn(tid),
            teamLogo: ctx.teamLogo(tid),
            matchId: f.id,
            matchLabel: `${hName} — ${aName}`,
            score: `${hg}:${ag}`,
            date: f.date || "",
            season: fSeason,
            compName: cName,
          };
          if (!fastestGoal || totalSec < fastestGoal.totalSec) fastestGoal = rec;
          if (!latestGoal || totalSec > latestGoal.totalSec) latestGoal = rec;
        }
      });

      const gkMap = await computeGoalkeeperCompMetrics(ctx, nonTechFx);
      const bestGkCleanStreak = Array.from(gkMap.values())
        .filter((g) => g.bestCleanStreakMin > 0)
        .sort((a, b) => b.bestCleanStreakMin - a.bestCleanStreakMin || b.currentCleanStreakMin - a.currentCleanStreakMin)[0] || null;

      const mostGoalsRound = Array.from(roundGoalMap.values())
        .map((r) => ({
          ...r,
          avgGoals: r.matchesCount > 0 ? +(r.totalGoals / r.matchesCount).toFixed(2) : 0,
        }))
        .sort((a, b) => b.totalGoals - a.totalGoals || b.avgGoals - a.avgGoals)[0] || null;

      const buildTopStreaks = (
        fieldBest: "bestWin" | "bestUnbeaten" | "bestGoalless" | "bestClean",
        fieldCur: "curWin" | "curUnbeaten" | "curGoalless" | "curClean",
        fromField: "bestWinFrom" | "bestUnbeatenFrom" | "bestGoallessFrom" | "bestCleanFrom",
        toField: "bestWinTo" | "bestUnbeatenTo" | "bestGoallessTo" | "bestCleanTo",
        seasonField: "bestWinSeason" | "bestUnbeatenSeason" | "bestGoallessSeason" | "bestCleanSeason",
        compField: "bestWinComp" | "bestUnbeatenComp" | "bestGoallessComp" | "bestCleanComp"
      ) =>
        Array.from(teamStreaks.entries())
          .map(([tid, acc]) => ({
            teamId: tid,
            teamName: ctx.tn(tid),
            teamLogo: ctx.teamLogo(tid),
            length: acc[fieldBest],
            active: acc[fieldCur] > 0 && acc[fieldCur] === acc[fieldBest],
            currentLength: acc[fieldCur],
            fromDate: acc[fromField],
            toDate: acc[toField],
            season: acc[seasonField],
            compName: acc[compField],
          }))
          .filter((x) => x.length > 0)
          .sort((a, b) => b.length - a.length || (b.active ? 1 : 0) - (a.active ? 1 : 0))
          .slice(0, 8);

      const winStreaks = buildTopStreaks("bestWin", "curWin", "bestWinFrom", "bestWinTo", "bestWinSeason", "bestWinComp");
      const unbeatenStreaks = buildTopStreaks("bestUnbeaten", "curUnbeaten", "bestUnbeatenFrom", "bestUnbeatenTo", "bestUnbeatenSeason", "bestUnbeatenComp");
      const goallessStreaks = buildTopStreaks("bestGoalless", "curGoalless", "bestGoallessFrom", "bestGoallessTo", "bestGoallessSeason", "bestGoallessComp");
      const cleanStreaks = buildTopStreaks("bestClean", "curClean", "bestCleanFrom", "bestCleanTo", "bestCleanSeason", "bestCleanComp");

      res.json({
        scope,
        comp,
        compName: comp === "all" ? "Все турниры" : resolveCompDisplay(ctx, comp),
        season: curSeason,
        matchesScanned: nonTechFx.length,
        records: {
          fastestGoal,
          latestGoal,
          biggestWin,
          highestScoringMatch,
          mostGoalsRound,
          longestWinStreak: winStreaks[0] || null,
          longestUnbeatenStreak: unbeatenStreaks[0] || null,
          longestGoallessStreak: goallessStreaks[0] || null,
          longestTeamCleanSheetStreak: cleanStreaks[0] || null,
          bestGkCleanStreak,
          highestAttendanceMatch,
          mostCardsMatch,
        },
        leaderboards: {
          winStreaks,
          unbeatenStreaks,
          goallessStreaks,
          cleanStreaks,
        },
      });
    } catch (err: any) {
      console.error("[GET /api/stats/records]", err);
      return ctx.fail(res, err?.message || "Ошибка загрузки Книги рекордов", 500);
    }
  });
}
