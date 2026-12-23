/* Статистика платформы (живые пользователи, бот, рассылки, прогнозы, реклама) и персональные «Итоги» (год / зима / весна / лето / осень) */
import type { Express, Request, Response } from "express";

export type WrappedPeriodId = "year" | "winter" | "spring" | "summer" | "autumn";

export interface WrappedConfig {
  enabled: boolean;
  activePeriod: WrappedPeriodId;
  year: number;
  customMessage: string;
  launchedAt: number | null;
}

export interface AnalyticsWrappedContext {
  getDb: () => any;
  save: () => void;
  S: () => string;
  admin: any;
  fail: (res: Response, msg: string, code?: number) => any;
  team: (id: string) => any;
  tn: (id: string) => string;
  teamLogo: (id: string) => string;
  compOf: (id: string) => any;
  compName: (idOrFixture: any) => string;
  seasonFx: () => any[];
  table: (comp: string) => any[];
  ensureMatches: (ids: string[]) => Promise<void>;
  getMatch: (id: string) => any;
  getPresenceSummary: () => any;
  getActiveClients: () => any[];
  resolveActor: (req: any) => {
    actorKey: string;
    teamId: string | null;
    tgId?: string;
    username?: string;
    displayName?: string;
  };
}

const VALID_PERIODS: WrappedPeriodId[] = ["year", "winter", "spring", "summer", "autumn"];

const MONTH_NAMES_SHORT = ["Янв", "Фев", "Мар", "Апр", "Май", "Июн", "Июл", "Авг", "Сен", "Окт", "Ноя", "Дек"];
const MONTH_NAMES_FULL = [
  "Январь", "Февраль", "Март", "Апрель", "Май", "Июнь",
  "Июль", "Август", "Сентябрь", "Октябрь", "Ноябрь", "Декабрь",
];

export const PERIOD_META: Record<
  WrappedPeriodId,
  { id: WrappedPeriodId; title: string; shortTitle: string; genitive: string; accent: string; accentSoft: string }
> = {
  year: {
    id: "year",
    title: "Итоги года",
    shortTitle: "Год",
    genitive: "года",
    accent: "#f0c419",
    accentSoft: "rgba(240, 196, 25, 0.22)",
  },
  winter: {
    id: "winter",
    title: "Итоги зимы",
    shortTitle: "Зима",
    genitive: "зимы",
    accent: "#7dd3fc",
    accentSoft: "rgba(125, 211, 252, 0.22)",
  },
  spring: {
    id: "spring",
    title: "Итоги весны",
    shortTitle: "Весна",
    genitive: "весны",
    accent: "#6ee7b7",
    accentSoft: "rgba(110, 231, 183, 0.22)",
  },
  summer: {
    id: "summer",
    title: "Итоги лета",
    shortTitle: "Лето",
    genitive: "лета",
    accent: "#fbbf24",
    accentSoft: "rgba(251, 191, 36, 0.22)",
  },
  autumn: {
    id: "autumn",
    title: "Итоги осени",
    shortTitle: "Осень",
    genitive: "осени",
    accent: "#fb923c",
    accentSoft: "rgba(251, 146, 60, 0.22)",
  },
};

export function normalizePeriod(raw: any): WrappedPeriodId {
  const s = String(raw || "").trim().toLowerCase() as WrappedPeriodId;
  return VALID_PERIODS.includes(s) ? s : "year";
}

export function getWrappedConfig(db: any): WrappedConfig {
  const raw = db?.settings?.wrappedConfig || {};
  const curYear = new Date().getFullYear();
  const yr = Number(raw.year);
  return {
    enabled: !!raw.enabled,
    activePeriod: normalizePeriod(raw.activePeriod),
    year: Number.isFinite(yr) && yr >= 2024 && yr <= 2035 ? Math.round(yr) : curYear,
    customMessage: typeof raw.customMessage === "string" ? raw.customMessage.slice(0, 240) : "",
    launchedAt: raw.launchedAt ? Number(raw.launchedAt) : null,
  };
}

function getPeriodRange(period: WrappedPeriodId, year: number): {
  startMs: number;
  endMs: number;
  startIso: string;
  endIso: string;
  dateLabel: string;
  months: Array<{ y: number; m: number; label: string; fullLabel: string; key: string }>;
} {
  let sy = year;
  let sm = 0; // 0-indexed
  let ey = year;
  let em = 11;

  if (period === "winter") {
    sy = year - 1;
    sm = 11; // Dec previous year
    ey = year;
    em = 1; // Feb current year
  } else if (period === "spring") {
    sm = 2; // Mar
    em = 4; // May
  } else if (period === "summer") {
    sm = 5; // Jun
    em = 7; // Aug
  } else if (period === "autumn") {
    sm = 8; // Sep
    em = 10; // Nov
  }

  const startDate = new Date(Date.UTC(sy, sm, 1, 0, 0, 0, 0));
  const endDate = new Date(Date.UTC(ey, em + 1, 0, 23, 59, 59, 999));

  const months: Array<{ y: number; m: number; label: string; fullLabel: string; key: string }> = [];
  let cy = sy;
  let cm = sm;
  for (let i = 0; i < 14; i++) {
    months.push({
      y: cy,
      m: cm,
      label: MONTH_NAMES_SHORT[cm],
      fullLabel: MONTH_NAMES_FULL[cm],
      key: `${cy}-${String(cm + 1).padStart(2, "0")}`,
    });
    if (cy === ey && cm === em) break;
    cm += 1;
    if (cm > 11) {
      cm = 0;
      cy += 1;
    }
  }

  const dateLabel =
    period === "year"
      ? `Янв — Дек ${year}`
      : period === "winter"
        ? `Дек ${year - 1} — Фев ${year}`
        : `${MONTH_NAMES_SHORT[sm]} — ${MONTH_NAMES_SHORT[em]} ${year}`;

  return {
    startMs: startDate.getTime(),
    endMs: endDate.getTime(),
    startIso: startDate.toISOString().slice(0, 10),
    endIso: endDate.toISOString().slice(0, 10),
    dateLabel,
    months,
  };
}

function toMs(val: any): number {
  if (!val) return 0;
  if (typeof val === "number") {
    return val > 1e12 ? val : val > 1e9 ? val * 1000 : 0;
  }
  const s = String(val).trim();
  if (!s) return 0;
  const n = Number(s);
  if (Number.isFinite(n) && n > 1e9) return n > 1e12 ? n : n * 1000;
  const t = Date.parse(s);
  return Number.isFinite(t) ? t : 0;
}

function fixtureDateKey(f: any): string {
  const raw = String(f?.realDate || f?.date || f?.gameDate || "").trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(raw)) return raw.slice(0, 10);
  const ms = toMs(f?.finishedAt || f?.startedAt || f?.at || raw);
  return ms ? new Date(ms).toISOString().slice(0, 10) : "";
}

function fixtureInRange(f: any, range: ReturnType<typeof getPeriodRange>): boolean {
  const dk = fixtureDateKey(f);
  if (!dk) return false;
  return dk >= range.startIso && dk <= range.endIso;
}

function tsInRange(val: any, range: ReturnType<typeof getPeriodRange>): boolean {
  const ms = toMs(val);
  if (!ms) return false;
  return ms >= range.startMs && ms <= range.endMs;
}

function dayKey(tsMs: number): string {
  const d = new Date(tsMs);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${dd}`;
}

function shortDayLabel(key: string): string {
  const [, m, d] = key.split("-");
  return `${d}.${m}`;
}

function parseLineupTeamId(lk: string): { fid: string; tid: string } | null {
  const idx = lk.indexOf(":");
  if (idx <= 0) return null;
  const fid = lk.slice(0, idx);
  let rest = lk.slice(idx + 1);
  if (rest.endsWith(":home")) rest = rest.slice(0, -5);
  else if (rest.endsWith(":away")) rest = rest.slice(0, -5);
  if (!rest) return null;
  return { fid, tid: rest };
}

function getLeagueGroup(comp: string): string {
  const c = String(comp || "").toLowerCase();
  if (c === "rpl") return "РПЛ";
  if (c === "fnl") return "ФНЛ";
  if (c.startsWith("2la")) return "2-я лига А";
  if (c.startsWith("2lb")) return "2-я лига Б";
  if (c.startsWith("media")) return "Медиалига";
  return "Другие";
}

function calcWinRecordForTeam(
  fixtures: any[],
  teamId: string,
  months: ReturnType<typeof getPeriodRange>["months"],
  tn: (id: string) => string
) {
  let played = 0;
  let wins = 0;
  let draws = 0;
  let losses = 0;
  let gf = 0;
  let ga = 0;
  let homeWins = 0;
  let homeDraws = 0;
  let homeLosses = 0;
  let homeGf = 0;
  let homeGa = 0;
  let awayWins = 0;
  let awayDraws = 0;
  let awayLosses = 0;
  let awayGf = 0;
  let awayGa = 0;
  let cleanSheets = 0;
  let techDefeats = 0;
  let thrillers = 0;
  let bigWins = 0;
  let bestWin: { diff: number; gf: number; ga: number; oppId: string; date: string; fid: string; home: boolean } | null = null;
  let biggestLoss: { diff: number; gf: number; ga: number; oppId: string; date: string; fid: string; home: boolean } | null = null;
  let hottestMatch: { total: number; gf: number; ga: number; oppId: string; date: string; fid: string; home: boolean } | null = null;
  let currentStreak = 0;
  let bestWinStreak = 0;
  let currentUnbeaten = 0;
  let bestUnbeatenStreak = 0;

  const formAll: Array<{ res: "W" | "D" | "L"; score: string; oppName: string; date: string; home: boolean }> = [];
  const oppMap = new Map<string, { oppId: string; oppName: string; played: number; wins: number; draws: number; losses: number; gf: number; ga: number }>();
  const monthMap = new Map<string, { key: string; label: string; fullLabel: string; played: number; wins: number; draws: number; losses: number; gf: number; ga: number; pts: number }>();
  for (const mo of months) {
    monthMap.set(mo.key, { key: mo.key, label: mo.label, fullLabel: mo.fullLabel, played: 0, wins: 0, draws: 0, losses: 0, gf: 0, ga: 0, pts: 0 });
  }

  const done = fixtures
    .filter((f) => f && f.status === "done" && (f.home === teamId || f.away === teamId))
    .sort((a, b) => fixtureDateKey(a).localeCompare(fixtureDateKey(b)));

  for (const f of done) {
    const isHome = f.home === teamId;
    const myG = Number(isHome ? f.hg : f.ag);
    const opG = Number(isHome ? f.ag : f.hg);
    const oppId = isHome ? f.away : f.home;
    const oppName = tn(oppId);
    const dk = fixtureDateKey(f);
    if (!Number.isFinite(myG) || !Number.isFinite(opG)) continue;

    if (f.tech) {
      const sideTech = isHome ? f.tech?.home : f.tech?.away;
      if (Array.isArray(sideTech) && sideTech.length > 0) techDefeats += 1;
    }

    played += 1;
    gf += myG;
    ga += opG;
    if (opG === 0) cleanSheets += 1;
    if (myG + opG >= 5) thrillers += 1;

    if (isHome) {
      homeGf += myG;
      homeGa += opG;
    } else {
      awayGf += myG;
      awayGa += opG;
    }

    const opp = oppMap.get(oppId) || { oppId, oppName, played: 0, wins: 0, draws: 0, losses: 0, gf: 0, ga: 0 };
    opp.played += 1;
    opp.gf += myG;
    opp.ga += opG;

    const mKey = dk.slice(0, 7);
    const mRow = monthMap.get(mKey);
    if (mRow) {
      mRow.played += 1;
      mRow.gf += myG;
      mRow.ga += opG;
    }

    let resChar: "W" | "D" | "L" = "D";
    if (myG > opG) {
      resChar = "W";
      wins += 1;
      opp.wins += 1;
      if (mRow) { mRow.wins += 1; mRow.pts += 3; }
      if (isHome) homeWins += 1;
      else awayWins += 1;
      currentStreak += 1;
      currentUnbeaten += 1;
      if (currentStreak > bestWinStreak) bestWinStreak = currentStreak;
      if (currentUnbeaten > bestUnbeatenStreak) bestUnbeatenStreak = currentUnbeaten;
      const diff = myG - opG;
      if (diff >= 3) bigWins += 1;
      if (!bestWin || diff > bestWin.diff || (diff === bestWin.diff && myG > bestWin.gf)) {
        bestWin = { diff, gf: myG, ga: opG, oppId, date: dk, fid: String(f.id || ""), home: isHome };
      }
    } else if (myG === opG) {
      resChar = "D";
      draws += 1;
      opp.draws += 1;
      if (mRow) { mRow.draws += 1; mRow.pts += 1; }
      if (isHome) homeDraws += 1;
      else awayDraws += 1;
      currentStreak = 0;
      currentUnbeaten += 1;
      if (currentUnbeaten > bestUnbeatenStreak) bestUnbeatenStreak = currentUnbeaten;
    } else {
      resChar = "L";
      losses += 1;
      opp.losses += 1;
      if (mRow) mRow.losses += 1;
      if (isHome) homeLosses += 1;
      else awayLosses += 1;
      currentStreak = 0;
      currentUnbeaten = 0;
      const diff = opG - myG;
      if (!biggestLoss || diff > biggestLoss.diff || (diff === biggestLoss.diff && opG > biggestLoss.ga)) {
        biggestLoss = { diff, gf: myG, ga: opG, oppId, date: dk, fid: String(f.id || ""), home: isHome };
      }
    }

    oppMap.set(oppId, opp);
    formAll.push({ res: resChar, score: `${myG}:${opG}`, oppName, date: dk, home: isHome });

    const total = myG + opG;
    if (!hottestMatch || total > hottestMatch.total || (total === hottestMatch.total && myG > hottestMatch.gf)) {
      hottestMatch = { total, gf: myG, ga: opG, oppId, date: dk, fid: String(f.id || ""), home: isHome };
    }
  }

  const opps = Array.from(oppMap.values());
  const favoriteOpponent =
    opps
      .filter((o) => o.wins > 0)
      .sort((a, b) => b.wins - a.wins || (b.gf - b.ga) - (a.gf - a.ga) || b.gf - a.gf)[0] || null;
  const nemesisOpponent =
    opps
      .filter((o) => o.losses > 0)
      .sort((a, b) => b.losses - a.losses || (b.ga - b.gf) - (a.ga - a.gf) || b.ga - a.ga)[0] || null;

  const monthlySeries = months.map((mo) => monthMap.get(mo.key)!);
  const peakMonth =
    monthlySeries
      .filter((m) => m.played > 0)
      .sort((a, b) => b.pts - a.pts || (b.gf - b.ga) - (a.gf - a.ga) || b.gf - a.gf)[0] || null;

  return {
    played,
    wins,
    draws,
    losses,
    points: wins * 3 + draws,
    winRate: played > 0 ? Math.round((wins / played) * 100) : 0,
    gf,
    ga,
    gd: gf - ga,
    avgGoalsFor: played > 0 ? Math.round((gf / played) * 100) / 100 : 0,
    homeRecord: { wins: homeWins, draws: homeDraws, losses: homeLosses, gf: homeGf, ga: homeGa },
    awayRecord: { wins: awayWins, draws: awayDraws, losses: awayLosses, gf: awayGf, ga: awayGa },
    cleanSheets,
    techDefeats,
    thrillers,
    bigWins,
    bestWinStreak,
    bestUnbeatenStreak,
    bestWin,
    biggestLoss,
    hottestMatch,
    favoriteOpponent,
    nemesisOpponent,
    monthlySeries,
    peakMonth,
    formRecent: formAll.slice(-10),
    doneFixtures: done,
  };
}

function buildClubLeaderboards(
  db: any,
  ctx: AnalyticsWrappedContext,
  fixturesScope: any[],
  range?: ReturnType<typeof getPeriodRange>
) {
  const scopeFxIds = new Set(fixturesScope.map((f) => f.id));
  const manualLineupsByTeam = new Map<string, number>();
  for (const [lk, lv] of Object.entries(db.lineups || {}) as [string, any][]) {
    if (!lv || lv.aiGenerated) continue;
    const parsed = parseLineupTeamId(lk);
    if (!parsed || !ctx.team(parsed.tid)) continue;
    if (range) {
      const inDate = tsInRange(lv.at, range);
      const inScope = scopeFxIds.has(parsed.fid);
      if (!inDate && !inScope) continue;
    } else if (scopeFxIds.size && !scopeFxIds.has(parsed.fid) && !parsed.fid.startsWith("fr_")) {
      continue;
    }
    manualLineupsByTeam.set(parsed.tid, (manualLineupsByTeam.get(parsed.tid) || 0) + 1);
  }

  const transfersByTeam = new Map<string, number>();
  for (const tr of db.transfers || []) {
    if (!tr || tr.status === "cancelled") continue;
    if (range && !tsInRange(tr.at || tr.createdAt, range)) continue;
    if (tr.to && tr.type !== "release") transfersByTeam.set(tr.to, (transfersByTeam.get(tr.to) || 0) + 1);
    else if (tr.from && tr.type === "release") transfersByTeam.set(tr.from, (transfersByTeam.get(tr.from) || 0) + 1);
  }
  for (const r of db.transferRequests || []) {
    if (!r?.clubId) continue;
    if (range && !tsInRange(r.createdAt || r.at, range)) continue;
    transfersByTeam.set(r.clubId, (transfersByTeam.get(r.clubId) || 0) + 1);
  }

  const friendliesByTeam = new Map<string, number>();
  for (const r of db.friendlyRequests || []) {
    if (!r?.clubId) continue;
    if (range && !tsInRange(r.createdAt || r.at, range)) continue;
    friendliesByTeam.set(r.clubId, (friendliesByTeam.get(r.clubId) || 0) + 1);
  }

  const predsByActor = new Map<
    string,
    { total: number; won: number; lost: number; pending: number; points: number; coins: number; bestOdd: number; bestMatch: string; months: Record<string, number> }
  >();
  for (const p of db.predictions || []) {
    if (!p?.actorKey) continue;
    if (range && !tsInRange(p.createdAt || p.at || p.settledAt, range)) continue;
    const cur = predsByActor.get(p.actorKey) || {
      total: 0, won: 0, lost: 0, pending: 0, points: 0, coins: 0, bestOdd: 0, bestMatch: "", months: {},
    };
    cur.total += 1;
    const pm = toMs(p.createdAt || p.at);
    if (pm) {
      const mk = new Date(pm).toISOString().slice(0, 7);
      cur.months[mk] = (cur.months[mk] || 0) + 1;
    }
    if (p.status === "won") {
      cur.won += 1;
      cur.points += Number(p.pointsAwarded || 0);
      cur.coins += Number(p.coinsWon || 0);
      const odd = Number(p.odd || 0);
      if (odd > cur.bestOdd) {
        cur.bestOdd = odd;
        cur.bestMatch = [p.homeName, p.awayName].filter(Boolean).join(" — ");
      }
    } else if (p.status === "lost") {
      cur.lost += 1;
    } else if (p.status === "pending") {
      cur.pending += 1;
    }
    predsByActor.set(p.actorKey, cur);
  }

  const interviewsByActor = new Map<string, number>();
  for (const mRec of Object.values(db.interviewUsage || {}) as any[]) {
    if (!mRec || typeof mRec !== "object") continue;
    for (const [ak, val] of Object.entries(mRec) as [string, any][]) {
      if (range && val?.lastAt && !tsInRange(val.lastAt, range)) continue;
      interviewsByActor.set(ak, (interviewsByActor.get(ak) || 0) + Number(val?.count || 0));
    }
  }

  return { manualLineupsByTeam, transfersByTeam, friendliesByTeam, predsByActor, interviewsByActor };
}

export function registerAnalyticsWrappedRoutes(app: Express, ctx: AnalyticsWrappedContext) {
  /* ───────────────────── 1. АДМИН: НАСТРОЙКИ ЗАПУСКА ИТОГОВ ───────────────────── */
  app.get("/api/admin/wrapped/config", ctx.admin, (_req: Request, res: Response) => {
    const db = ctx.getDb();
    res.json({
      ok: 1,
      config: getWrappedConfig(db),
      periods: VALID_PERIODS.map((id) => PERIOD_META[id]),
    });
  });

  app.post("/api/admin/wrapped/config", ctx.admin, (req: Request, res: Response) => {
    try {
      const db = ctx.getDb();
      db.settings ||= {};
      const prev = getWrappedConfig(db);
      const b = req.body || {};
      const nextEnabled = b.enabled !== undefined ? !!b.enabled : prev.enabled;
      const nextPeriod = b.activePeriod !== undefined ? normalizePeriod(b.activePeriod) : prev.activePeriod;
      const yr = b.year !== undefined ? Number(b.year) : prev.year;
      const nextYear = Number.isFinite(yr) && yr >= 2024 && yr <= 2035 ? Math.round(yr) : prev.year;
      const nextMsg = b.customMessage !== undefined ? String(b.customMessage || "").trim().slice(0, 240) : prev.customMessage;

      db.settings.wrappedConfig = {
        enabled: nextEnabled,
        activePeriod: nextPeriod,
        year: nextYear,
        customMessage: nextMsg,
        launchedAt: nextEnabled ? (prev.enabled && prev.launchedAt ? prev.launchedAt : Date.now()) : null,
      };
      ctx.save();
      res.json({
        ok: 1,
        config: getWrappedConfig(db),
        periods: VALID_PERIODS.map((id) => PERIOD_META[id]),
      });
    } catch (err: any) {
      return ctx.fail(res, err?.message || "Не удалось сохранить настройки итогов", 500);
    }
  });

  /* ───────────────────── 2. АДМИН: СТАТИСТИКА ПЛАТФОРМЫ И БОТА ───────────────────── */
  app.get("/api/admin/platform-stats", ctx.admin, (_req: Request, res: Response) => {
    try {
      const db = ctx.getDb();
      const now = Date.now();
      const curSeason = ctx.S();
      const h24 = 24 * 3600 * 1000;
      const d7 = 7 * h24;
      const d30 = 30 * h24;

      const allTeams: any[] = Array.isArray(db.teams) ? db.teams : [];
      const seasonFxList: any[] = ctx.seasonFx() || [];
      const allFixtures: any[] = Array.isArray(db.fixtures) ? db.fixtures : [];
      const presence = ctx.getPresenceSummary() || {};
      const activeClients: any[] = ctx.getActiveClients() || [];

      const { manualLineupsByTeam, transfersByTeam, friendliesByTeam, predsByActor, interviewsByActor } =
        buildClubLeaderboards(db, ctx, seasonFxList);

      // Telegram club links
      const tgLinksByTeam = new Map<string, string[]>();
      const linkedTgIds = new Set<string>();
      for (const [k, tid] of Object.entries(db.telegramClubLinks || {}) as [string, string][]) {
        const clean = String(k || "").replace(/^tg_/, "").replace(/[^0-9]/g, "");
        if (tid && ctx.team(tid)) {
          const arr = tgLinksByTeam.get(tid) || [];
          if (clean && !arr.includes(clean)) arr.push(clean);
          tgLinksByTeam.set(tid, arr);
          if (clean) linkedTgIds.add(clean);
        }
      }

      // Live online map
      const onlineTeamIds = new Set<string>();
      const onlinePages = new Map<string, number>();
      let onlineClubs = 0;
      let onlineGuests = 0;
      let onlineAdmins = 0;
      for (const c of activeClients) {
        if (c.role === "admin") onlineAdmins += 1;
        else if (c.role === "club") {
          onlineClubs += 1;
          const tid = c.teamId || allTeams.find((t) => t.name === c.team)?.id;
          if (tid) onlineTeamIds.add(tid);
        } else {
          onlineGuests += 1;
        }
        const rawPath = String(c.path || "#/").split("?")[0];
        const seg = rawPath.replace(/^#\/?/, "").split("/")[0] || "home";
        const label =
          seg === "home" ? "Главная" :
          seg === "table" ? "Таблицы" :
          seg === "fixtures" ? "Расписание" :
          seg === "match" ? "Матч" :
          seg === "club" ? "Мой клуб" :
          seg === "predictions" ? "Прогнозы" :
          seg === "transfers" ? "Трансферы" :
          seg === "leaders" ? "Статистика" :
          seg === "tv" ? "ТВ" :
          seg === "national" ? "Сборная" :
          seg === "stadiums" ? "Стадионы" :
          seg === "wrapped" ? "Итоги" :
          seg === "draw" ? "Жеребьёвка" :
          seg === "admin" ? "Админка" : seg;
        onlinePages.set(label, (onlinePages.get(label) || 0) + 1);
      }

      // Sessions
      const sessionsByTeam = new Map<string, { count: number; lastAt: number }>();
      let totalSessions = 0;
      let activeSessions24h = 0;
      for (const s of Object.values(db.sessions || {}) as any[]) {
        totalSessions += 1;
        const at = toMs(s?.at);
        if (at && now - at <= h24) activeSessions24h += 1;
        if (s?.role === "club" && s?.teamId) {
          const cur = sessionsByTeam.get(s.teamId) || { count: 0, lastAt: 0 };
          cur.count += 1;
          cur.lastAt = Math.max(cur.lastAt, at);
          sessionsByTeam.set(s.teamId, cur);
        }
      }

      // Telegram users & Bot health
      const tgEntries = Object.entries(db.telegramUsers || {}) as [string, any][];
      const uniqueTg = new Map<string, any>();
      for (const [key, u] of tgEntries) {
        const cleanId = String(u?.tgId || key).replace(/^tg_/, "").replace(/[^0-9]/g, "");
        if (!cleanId) continue;
        uniqueTg.set(cleanId, { ...u, cleanId });
      }
      for (const cleanId of linkedTgIds) {
        if (!uniqueTg.has(cleanId)) {
          uniqueTg.set(cleanId, { cleanId, tgId: cleanId, source: "club_link" });
        }
      }

      let botTotal = uniqueTg.size;
      let botBlocked = 0;
      let botActive24h = 0;
      let botActive7d = 0;
      let botActive30d = 0;
      let botLinkedClubs = 0;
      const sourceCounts = new Map<string, number>();

      const viewerRows: any[] = [];
      for (const [tgId, u] of uniqueTg.entries()) {
        if (u?.blockedBot) botBlocked += 1;
        const isLinked = linkedTgIds.has(tgId);
        if (isLinked) botLinkedClubs += 1;
        const src = String(u?.source || "unknown");
        sourceCounts.set(src, (sourceCounts.get(src) || 0) + 1);
        const lastAt = Math.max(toMs(u?.lastSeenAt), toMs(u?.updatedAt), toMs(u?.createdAt));
        if (lastAt) {
          if (now - lastAt <= h24) botActive24h += 1;
          if (now - lastAt <= d7) botActive7d += 1;
          if (now - lastAt <= d30) botActive30d += 1;
        }
        if (!isLinked) {
          const ak = `user:tg_${tgId}`;
          const pr = predsByActor.get(ak);
          const interviews = interviewsByActor.get(ak) || 0;
          const prof = db.ownerProfiles?.[ak] || {};
          const score = (pr?.total || 0) * 4 + (pr?.won || 0) * 3 + interviews * 3 + (lastAt && now - lastAt <= d7 ? 10 : 0);
          viewerRows.push({
            tgId,
            actorKey: ak,
            displayName: String(prof?.displayName || u?.displayName || (u?.username ? `@${u.username}` : `TG #${tgId}`)),
            username: String(u?.username || prof?.telegramUsername || "").replace(/^@/, ""),
            blockedBot: !!u?.blockedBot,
            predictions: pr?.total || 0,
            predWon: pr?.won || 0,
            predPoints: pr?.points || 0,
            interviews,
            lastSeenAt: lastAt || null,
            score,
          });
        }
      }
      viewerRows.sort((a, b) => b.score - a.score || (b.lastSeenAt || 0) - (a.lastSeenAt || 0));

      const botActive = Math.max(0, botTotal - botBlocked);
      const botDeliveryPct = botTotal > 0 ? Math.round((botActive / botTotal) * 100) : 100;

      // Broadcasts / Admin bot messages
      const botMessages: any[] = Array.isArray(db.telegramAdminMessages) ? db.telegramAdminMessages : [];
      let totalBotSent = 0;
      let totalBotFailed = 0;
      for (const m of botMessages) {
        totalBotSent += Number(m?.sentCount ?? m?.sent ?? m?.okCount ?? (m?.ok ? 1 : 0));
        totalBotFailed += Number(m?.failCount ?? m?.failed ?? m?.errCount ?? 0);
      }
      const lastBroadcast = botMessages[0] || null;

      // Clubs & live owners
      const leagueBuckets = new Map<string, { label: string; total: number; owned: number; active7d: number; online: number }>();
      let clubsOwned = 0;
      let clubsActive24h = 0;
      let clubsActive7d = 0;
      let clubsActive30d = 0;
      let clubsRiskInactive = 0;
      const ownerRows: any[] = [];

      for (const t of allTeams) {
        const tgList = tgLinksByTeam.get(t.id) || [];
        const sess = sessionsByTeam.get(t.id);
        const act = db.clubActivity?.[t.id] || {};
        const prof = db.ownerProfiles?.[`club:${t.id}`] || {};
        const manualLineups = manualLineupsByTeam.get(t.id) || 0;
        const transfers = transfersByTeam.get(t.id) || 0;
        const friendlies = friendliesByTeam.get(t.id) || 0;
        const pr = predsByActor.get(`club:${t.id}`);
        const interviews = interviewsByActor.get(`club:${t.id}`) || 0;
        const visits = Number(act?.visitsCount || act?.visits || 0);
        const lastSeenAt = Math.max(
          toMs(act?.lastSeenAt),
          toMs(act?.lastLoginAt),
          sess?.lastAt || 0,
          onlineTeamIds.has(t.id) ? now : 0,
        );
        const isOwned = Boolean(tgList.length > 0 || (sess && sess.count > 0) || Number(act?.lastLoginAt || 0) > 0 || manualLineups > 0);
        const isOnline = onlineTeamIds.has(t.id);
        const is24h = isOnline || (lastSeenAt > 0 && now - lastSeenAt <= h24);
        const is7d = isOnline || (lastSeenAt > 0 && now - lastSeenAt <= d7);
        const is30d = isOnline || (lastSeenAt > 0 && now - lastSeenAt <= d30);

        if (isOwned) {
          clubsOwned += 1;
          if (!is7d && lastSeenAt > 0 && now - lastSeenAt >= 4 * h24) clubsRiskInactive += 1;
        }
        if (is24h) clubsActive24h += 1;
        if (is7d) clubsActive7d += 1;
        if (is30d) clubsActive30d += 1;

        const lg = getLeagueGroup(t.comp);
        const bucket = leagueBuckets.get(lg) || { label: lg, total: 0, owned: 0, active7d: 0, online: 0 };
        bucket.total += 1;
        if (isOwned) bucket.owned += 1;
        if (is7d) bucket.active7d += 1;
        if (isOnline) bucket.online += 1;
        leagueBuckets.set(lg, bucket);

        const score = manualLineups * 6 + transfers * 4 + friendlies * 3 + (pr?.total || 0) * 3 + interviews * 3 + Math.min(40, visits * 2) + (isOnline ? 25 : is24h ? 15 : is7d ? 6 : 0);
        if (isOwned || score > 0) {
          ownerRows.push({
            teamId: t.id,
            teamName: t.name,
            teamLogo: ctx.teamLogo(t.id),
            compName: ctx.compOf(t.comp)?.name || t.comp,
            ownerName: String(prof?.displayName || (prof?.telegramUsername ? `@${prof.telegramUsername}` : "") || "Владелец"),
            tgLinked: tgList.length > 0,
            online: isOnline,
            visits,
            manualLineups,
            transfers,
            friendlies,
            predictions: pr?.total || 0,
            predWon: pr?.won || 0,
            interviews,
            lastSeenAt: lastSeenAt || null,
            score,
          });
        }
      }
      ownerRows.sort((a, b) => b.score - a.score || (b.lastSeenAt || 0) - (a.lastSeenAt || 0));

      // 14-day activity timeline
      const timelineKeys: string[] = [];
      for (let i = 13; i >= 0; i--) {
        timelineKeys.push(dayKey(now - i * h24));
      }
      const timelineMap = new Map<string, { day: string; label: string; tgUsers: number; predictions: number; transfers: number; lineups: number; total: number }>();
      for (const k of timelineKeys) {
        timelineMap.set(k, { day: k, label: shortDayLabel(k), tgUsers: 0, predictions: 0, transfers: 0, lineups: 0, total: 0 });
      }
      const bumpTimeline = (ts: number, field: "tgUsers" | "predictions" | "transfers" | "lineups") => {
        if (!ts) return;
        const row = timelineMap.get(dayKey(ts));
        if (!row) return;
        row[field] += 1;
        row.total += 1;
      };
      for (const u of uniqueTg.values()) {
        bumpTimeline(toMs(u?.createdAt) || toMs(u?.updatedAt) || toMs(u?.lastSeenAt), "tgUsers");
      }
      for (const p of db.predictions || []) {
        bumpTimeline(toMs(p?.createdAt || p?.at), "predictions");
      }
      for (const tr of db.transfers || []) {
        bumpTimeline(toMs(tr?.at || tr?.createdAt), "transfers");
      }
      for (const r of db.transferRequests || []) {
        bumpTimeline(toMs(r?.createdAt || r?.at), "transfers");
      }
      for (const lv of Object.values(db.lineups || {}) as any[]) {
        if (lv && !lv.aiGenerated) bumpTimeline(toMs(lv?.at), "lineups");
      }

      // Matches & Goals
      let fxDone = 0;
      let fxLive = 0;
      let fxScheduled = 0;
      let fxTech = 0;
      let totalGoals = 0;
      let highestScoring: { total: number; score: string; homeName: string; awayName: string; date: string; id: string } | null = null;
      for (const f of seasonFxList) {
        if (f.status === "done") {
          fxDone += 1;
          const hg = Number(f.hg);
          const ag = Number(f.ag);
          if (Number.isFinite(hg) && Number.isFinite(ag)) {
            totalGoals += hg + ag;
            if (!f.tech && (!highestScoring || hg + ag > highestScoring.total)) {
              highestScoring = {
                total: hg + ag,
                score: `${hg}:${ag}`,
                homeName: ctx.tn(f.home),
                awayName: ctx.tn(f.away),
                date: String(f.date || ""),
                id: String(f.id || ""),
              };
            }
          }
          if (f.tech) fxTech += 1;
        } else if (f.status === "live" || f.status === "generating" || f.status === "queued") {
          fxLive += 1;
        } else {
          fxScheduled += 1;
        }
      }
      const avgGoals = fxDone > 0 ? Math.round((totalGoals / fxDone) * 100) / 100 : 0;

      // Predictions totals
      const allPreds: any[] = Array.isArray(db.predictions) ? db.predictions : [];
      let predWon = 0;
      let predLost = 0;
      let predPending = 0;
      let predSeason = 0;
      let predPointsSum = 0;
      let predCoinsSum = 0;
      const predActors = new Set<string>();
      for (const p of allPreds) {
        if (!p) continue;
        if (p.season === curSeason) predSeason += 1;
        if (p.actorKey) predActors.add(p.actorKey);
        if (p.status === "won") {
          predWon += 1;
          predPointsSum += Number(p.pointsAwarded || 0);
          predCoinsSum += Number(p.coinsWon || 0);
        } else if (p.status === "lost") predLost += 1;
        else if (p.status === "pending") predPending += 1;
      }
      const predSettled = predWon + predLost;
      const predAccuracyPct = predSettled > 0 ? Math.round((predWon / predSettled) * 100) : 0;

      // Ads & Flyero
      let adsCompleted = 0;
      let adsApproved = 0;
      let adsDeclined = 0;
      const adBlocks: any[] = [];
      for (const [k, v] of Object.entries(db.adStats || {}) as [string, any][]) {
        if (!v || typeof v !== "object") continue;
        const c = Number(v.completed || 0) + Number(v.mgramCompleted || 0);
        const a = Number(v.approved || 0) + Number(v.mgramApproved || 0);
        const d = Number(v.declined || 0) + Number(v.mgramDeclined || 0);
        adsCompleted += c;
        adsApproved += a;
        adsDeclined += d;
        adBlocks.push({ key: k, completed: c, approved: a, declined: d, lastAt: toMs(v.lastAt) || null });
      }
      adBlocks.sort((a, b) => b.completed - a.completed);

      const flyeroEntries = Object.values(db.flyeroPasses || {}) as any[];
      const flyeroActive = flyeroEntries.filter((x) => Number(x?.expiresAt || 0) > now).length;

      // Health score (0–100)
      const ownedPct = allTeams.length > 0 ? Math.round((clubsOwned / allTeams.length) * 100) : 0;
      const activeOfOwnedPct = clubsOwned > 0 ? Math.round((clubsActive7d / clubsOwned) * 100) : 0;
      const healthScore = Math.min(100, Math.round(
        Math.min(40, activeOfOwnedPct * 0.4) +
        Math.min(30, botDeliveryPct * 0.3) +
        Math.min(15, (presence.totalOnline ? 15 : clubsActive24h > 0 ? 10 : 3)) +
        Math.min(15, predSettled > 0 ? 12 : allPreds.length > 0 ? 8 : 4)
      ));

      res.json({
        ok: 1,
        generatedAt: now,
        season: curSeason,
        healthScore,
        wrappedConfig: getWrappedConfig(db),
        online: {
          total: Number(presence.totalOnline || activeClients.length),
          clubs: onlineClubs,
          guests: onlineGuests,
          admins: onlineAdmins,
          drawViewers: Number(presence.drawViewers || 0),
          topPages: Array.from(onlinePages.entries())
            .map(([page, count]) => ({ page, count }))
            .sort((a, b) => b.count - a.count)
            .slice(0, 8),
        },
        users: {
          tgTotal: botTotal,
          tgLinkedClubs: botLinkedClubs,
          tgViewers: Math.max(0, botTotal - botLinkedClubs),
          active24h: botActive24h,
          active7d: botActive7d,
          active30d: botActive30d,
          sessionsTotal: totalSessions,
          sessions24h: activeSessions24h,
          ownerProfiles: Object.keys(db.ownerProfiles || {}).length,
        },
        clubs: {
          total: allTeams.length,
          owned: clubsOwned,
          ownedPct,
          active24h: clubsActive24h,
          active7d: clubsActive7d,
          active30d: clubsActive30d,
          riskInactive: clubsRiskInactive,
          byLeague: ["РПЛ", "ФНЛ", "2-я лига А", "2-я лига Б", "Медиалига", "Другие"]
            .map((k) => leagueBuckets.get(k))
            .filter(Boolean),
        },
        bot: {
          total: botTotal,
          active: botActive,
          blocked: botBlocked,
          deliveryPct: botDeliveryPct,
          sources: Array.from(sourceCounts.entries())
            .map(([source, count]) => ({ source, count }))
            .sort((a, b) => b.count - a.count),
          broadcastsCount: botMessages.length,
          messagesSent: totalBotSent,
          messagesFailed: totalBotFailed,
          lastBroadcast: lastBroadcast
            ? {
                at: toMs(lastBroadcast.at || lastBroadcast.createdAt || lastBroadcast.sentAt) || null,
                sent: Number(lastBroadcast.sentCount ?? lastBroadcast.sent ?? lastBroadcast.okCount ?? (lastBroadcast.ok ? 1 : 0)),
                failed: Number(lastBroadcast.failCount ?? lastBroadcast.failed ?? lastBroadcast.errCount ?? 0),
                preview: String(lastBroadcast.text || lastBroadcast.message || "").slice(0, 120),
              }
            : null,
          flyeroTotal: flyeroEntries.length,
          flyeroActive,
        },
        league: {
          fixturesAllTime: allFixtures.length,
          seasonTotal: seasonFxList.length,
          seasonDone: fxDone,
          seasonLive: fxLive,
          seasonScheduled: fxScheduled,
          seasonTech: fxTech,
          totalGoals,
          avgGoals,
          highestScoring,
          playersTotal: Array.isArray(db.players) ? db.players.length : 0,
          transfersTotal: Array.isArray(db.transfers) ? db.transfers.length : 0,
          transferRequests: Array.isArray(db.transferRequests) ? db.transferRequests.length : 0,
          friendlyRequests: Array.isArray(db.friendlyRequests) ? db.friendlyRequests.length : 0,
          refereesTotal: Array.isArray(db.referees) ? db.referees.length : 0,
          staffTotal: Array.isArray(db.staff) ? db.staff.length : 0,
          stadiumsTotal: Array.isArray(db.stadiums) ? db.stadiums.length : 0,
        },
        predictions: {
          total: allPreds.length,
          season: predSeason,
          won: predWon,
          lost: predLost,
          pending: predPending,
          accuracyPct: predAccuracyPct,
          uniquePredictors: predActors.size,
          pointsAwarded: predPointsSum,
          coinsWon: predCoinsSum,
        },
        ads: {
          completed: adsCompleted,
          approved: adsApproved,
          declined: adsDeclined,
          errorsCount: Array.isArray(db.adErrorLogs) ? db.adErrorLogs.length : 0,
          blocks: adBlocks.slice(0, 8),
        },
        timeline: timelineKeys.map((k) => timelineMap.get(k)!),
        topOwners: ownerRows.slice(0, 12),
        topViewers: viewerRows.slice(0, 12),
      });
    } catch (err: any) {
      return ctx.fail(res, err?.message || "Ошибка расчёта статистики платформы", 500);
    }
  });

  /* ───────────────────── 3. ЛИЧНЫЕ ИТОГИ (ГОД / ЗИМА / ВЕСНА / ЛЕТО / ОСЕНЬ) ───────────────────── */
  app.get("/api/wrapped/me", async (req: Request, res: Response) => {
    try {
      const db = ctx.getDb();
      const me = (req as any).me || null;
      const isAdmin = me?.role === "admin";
      const cfg = getWrappedConfig(db);

      // Regular users cannot see Wrapped while hidden by admin
      if (!cfg.enabled && !isAdmin) {
        const pm = PERIOD_META[cfg.activePeriod];
        return res.json({
          ok: 1,
          hidden: true,
          config: {
            enabled: false,
            activePeriod: cfg.activePeriod,
            year: cfg.year,
            periodTitle: pm.title,
          },
          message: "Итоги сейчас готовятся и скоро откроются. Администратор запустит их в нужный момент.",
        });
      }

      const curSeason = ctx.S();
      const allTeams: any[] = Array.isArray(db.teams) ? db.teams : [];
      const allFixtures: any[] = Array.isArray(db.fixtures) ? db.fixtures : [];
      const seasonFxList: any[] = ctx.seasonFx() || [];

      // Admin can preview any period/year; regular users get the launched period/year
      const periodId = isAdmin && req.query.period ? normalizePeriod(req.query.period) : cfg.activePeriod;
      const reqYearNum = isAdmin && req.query.year ? Number(req.query.year) : cfg.year;
      const year = Number.isFinite(reqYearNum) && reqYearNum >= 2024 && reqYearNum <= 2035 ? Math.round(reqYearNum) : cfg.year;
      const pMeta = PERIOD_META[periodId];
      const range = getPeriodRange(periodId, year);

      // Choose fixtures matching the requested period range across all fixtures
      const allPeriodDone = allFixtures.filter((f) => f && f.status === "done" && fixtureInRange(f, range));
      const useFallbackSeason = allPeriodDone.length === 0;
      const scopedFixtures = useFallbackSeason ? seasonFxList : allFixtures.filter((f) => f && fixtureInRange(f, range));
      const effectiveRange = useFallbackSeason ? undefined : range;

      const reqTeamId = isAdmin && req.query.teamId ? String(req.query.teamId).trim() : "";
      const reqTgId = isAdmin && req.query.tgId ? String(req.query.tgId).replace(/[^0-9]/g, "") : "";
      const resolved = ctx.resolveActor(req);

      let targetTeamId: string | null = null;
      let targetActorKey = resolved.actorKey;
      let targetTgId = resolved.tgId || "";

      if (reqTeamId && ctx.team(reqTeamId)) {
        targetTeamId = reqTeamId;
        targetActorKey = `club:${reqTeamId}`;
      } else if (reqTgId) {
        targetTgId = reqTgId;
        const linked = db.telegramClubLinks?.[`tg_${reqTgId}`];
        if (linked && ctx.team(linked)) {
          targetTeamId = linked;
          targetActorKey = `club:${linked}`;
        } else {
          targetActorKey = `user:tg_${reqTgId}`;
        }
      } else if (me?.role === "club" && me.teamId && ctx.team(me.teamId)) {
        targetTeamId = me.teamId;
        targetActorKey = `club:${me.teamId}`;
      } else if (resolved.tgId) {
        const linked = db.telegramClubLinks?.[`tg_${resolved.tgId}`];
        if (linked && ctx.team(linked)) {
          targetTeamId = linked;
          targetActorKey = `club:${linked}`;
        }
      }

      const { manualLineupsByTeam, transfersByTeam, friendliesByTeam, predsByActor, interviewsByActor } =
        buildClubLeaderboards(db, ctx, scopedFixtures, effectiveRange);

      const tgRec = targetTgId ? db.telegramUsers?.[`tg_${targetTgId}`] : null;
      const prof = db.ownerProfiles?.[targetActorKey] || {};
      const targetTeam = targetTeamId ? ctx.team(targetTeamId) : null;

      const displayName = targetTeam
        ? (String(prof?.displayName || "").trim() && !/^Владелец ФК\b/.test(String(prof.displayName)) ? prof.displayName : tgRec?.displayName || targetTeam.name)
        : String(prof?.displayName || tgRec?.displayName || resolved.displayName || (resolved.username ? `@${resolved.username}` : "Болельщик VRPL"));
      const photoUrl = String(prof?.photoUrl || tgRec?.photoUrl || "");

      const predStats = predsByActor.get(targetActorKey) || {
        total: 0, won: 0, lost: 0, pending: 0, points: 0, coins: 0, bestOdd: 0, bestMatch: "", months: {},
      };
      const allPredRank = Array.from(predsByActor.entries())
        .sort((a, b) => b[1].points - a[1].points || b[1].won - a[1].won);
      const predRankIdx = allPredRank.findIndex(([ak]) => ak === targetActorKey);
      const predRank = predRankIdx >= 0 ? predRankIdx + 1 : null;
      const predTotalPlayers = allPredRank.length;
      const predAccuracy = predStats.won + predStats.lost > 0
        ? Math.round((predStats.won / (predStats.won + predStats.lost)) * 100)
        : 0;
      const interviewsCount = interviewsByActor.get(targetActorKey) || 0;

      // League benchmarks for the period
      const periodDone = scopedFixtures.filter((f) => f && f.status === "done");
      const leagueGoals = periodDone.reduce((s, f) => s + (Number(f.hg) || 0) + (Number(f.ag) || 0), 0);
      const leagueAvgGoals = periodDone.length > 0 ? Math.round((leagueGoals / periodDone.length) * 100) / 100 : 0;

      let club: any = null;
      let manualLineups = 0;
      let transfersCount = 0;
      let friendliesCount = 0;
      let visitsCount = 0;
      let clubActivityRank: number | null = null;
      let clubActivityTotal = allTeams.length;
      let clubActivityPercentile = 0;

      if (targetTeam) {
        const rec = calcWinRecordForTeam(scopedFixtures, targetTeam.id, range.months, ctx.tn);
        const tbl = ctx.table(targetTeam.comp || "rpl") || [];
        const posIdx = tbl.findIndex((row: any) => row.id === targetTeam.id);
        const compInfo = ctx.compOf(targetTeam.comp);
        const act = db.clubActivity?.[targetTeam.id] || {};
        visitsCount = Number(act?.visitsCount || act?.visits || 0);
        manualLineups = manualLineupsByTeam.get(targetTeam.id) || 0;
        transfersCount = transfersByTeam.get(targetTeam.id) || 0;
        friendliesCount = friendliesByTeam.get(targetTeam.id) || 0;

        // Top scorers & best rated players in period matches
        const matchIds = rec.doneFixtures.filter((f) => !f.tech && f.id).slice(-40).map((f) => f.id);
        if (matchIds.length) {
          try { await ctx.ensureMatches(matchIds); } catch {}
        }
        const goalCounts = new Map<string, { name: string; goals: number; matches: number }>();
        const ratingSums = new Map<string, { name: string; sum: number; games: number }>();
        for (const f of rec.doneFixtures) {
          if (f.tech) continue;
          const m = ctx.getMatch(f.id);
          if (!m) continue;
          const isHome = f.home === targetTeam.id;
          const seenScorers = new Set<string>();
          for (const ev of m.events || []) {
            if (!ev || ev.type !== "goal") continue;
            const sideMatches = ev.side === (isHome ? "home" : "away") || ev.teamId === targetTeam.id || ev.team === targetTeam.name;
            if (!sideMatches) continue;
            const pname = String(ev.player || ev.playerName || "").trim();
            if (!pname) continue;
            const cur = goalCounts.get(pname) || { name: pname, goals: 0, matches: 0 };
            cur.goals += 1;
            if (!seenScorers.has(pname)) {
              cur.matches += 1;
              seenScorers.add(pname);
            }
            goalCounts.set(pname, cur);
          }
          const sideRatings = isHome ? (m.ratings?.home || m.playerRatings?.home) : (m.ratings?.away || m.playerRatings?.away);
          if (Array.isArray(sideRatings)) {
            for (const r of sideRatings) {
              const pname = String(r?.name || r?.player || "").trim();
              const rv = Number(r?.rating);
              if (!pname || !Number.isFinite(rv) || rv <= 0) continue;
              const cur = ratingSums.get(pname) || { name: pname, sum: 0, games: 0 };
              cur.sum += rv;
              cur.games += 1;
              ratingSums.set(pname, cur);
            }
          }
        }
        const topScorers = Array.from(goalCounts.values())
          .sort((a, b) => b.goals - a.goals || a.matches - b.matches)
          .slice(0, 3);
        const topRated = Array.from(ratingSums.values())
          .filter((x) => x.games >= Math.min(2, Math.max(1, matchIds.length)))
          .map((x) => ({ name: x.name, avg: Math.round((x.sum / x.games) * 100) / 100, games: x.games }))
          .sort((a, b) => b.avg - a.avg)
          .slice(0, 3);

        const clubScores = allTeams.map((tm) => {
          const s = (manualLineupsByTeam.get(tm.id) || 0) * 6 +
            (transfersByTeam.get(tm.id) || 0) * 4 +
            (friendliesByTeam.get(tm.id) || 0) * 3 +
            (predsByActor.get(`club:${tm.id}`)?.total || 0) * 3 +
            Math.min(40, Number(db.clubActivity?.[tm.id]?.visitsCount || db.clubActivity?.[tm.id]?.visits || 0) * 2);
          return { id: tm.id, score: s };
        }).sort((a, b) => b.score - a.score);
        const crIdx = clubScores.findIndex((x) => x.id === targetTeam.id);
        clubActivityRank = crIdx >= 0 ? crIdx + 1 : null;
        clubActivityPercentile = clubActivityRank && allTeams.length > 0
          ? Math.max(1, Math.round((clubActivityRank / allTeams.length) * 100))
          : 50;

        club = {
          id: targetTeam.id,
          name: targetTeam.name,
          logo: ctx.teamLogo(targetTeam.id),
          city: targetTeam.city || "",
          stadium: targetTeam.stadium || "",
          compId: targetTeam.comp || "rpl",
          compName: compInfo?.name || targetTeam.comp || "РПЛ",
          position: posIdx >= 0 ? posIdx + 1 : null,
          totalInLeague: tbl.length || null,
          played: rec.played,
          wins: rec.wins,
          draws: rec.draws,
          losses: rec.losses,
          points: rec.points,
          winRate: rec.winRate,
          gf: rec.gf,
          ga: rec.ga,
          gd: rec.gd,
          avgGoalsFor: rec.avgGoalsFor,
          homeRecord: rec.homeRecord,
          awayRecord: rec.awayRecord,
          homeWins: rec.homeRecord.wins,
          awayWins: rec.awayRecord.wins,
          cleanSheets: rec.cleanSheets,
          techDefeats: rec.techDefeats,
          thrillers: rec.thrillers,
          bigWins: rec.bigWins,
          bestWinStreak: rec.bestWinStreak,
          bestUnbeatenStreak: rec.bestUnbeatenStreak,
          bestWin: rec.bestWin ? {
            score: `${rec.bestWin.gf}:${rec.bestWin.ga}`,
            diff: rec.bestWin.diff,
            oppName: ctx.tn(rec.bestWin.oppId),
            date: rec.bestWin.date,
            home: rec.bestWin.home,
          } : null,
          biggestLoss: rec.biggestLoss ? {
            score: `${rec.biggestLoss.gf}:${rec.biggestLoss.ga}`,
            oppName: ctx.tn(rec.biggestLoss.oppId),
            date: rec.biggestLoss.date,
          } : null,
          hottestMatch: rec.hottestMatch ? {
            score: `${rec.hottestMatch.gf}:${rec.hottestMatch.ga}`,
            total: rec.hottestMatch.total,
            oppName: ctx.tn(rec.hottestMatch.oppId),
            date: rec.hottestMatch.date,
          } : null,
          favoriteOpponent: rec.favoriteOpponent,
          nemesisOpponent: rec.nemesisOpponent,
          monthlySeries: rec.monthlySeries,
          peakMonth: rec.peakMonth,
          formRecent: rec.formRecent,
          topScorer: topScorers[0] || null,
          topScorers,
          bestRated: topRated[0] || null,
          topRated,
        };
      }

      // Dynamic archetype title
      let archetype = {
        tag: "Хранитель трибун",
        title: "Голос живой лиги",
        subtitle: `Ты был частью истории VRPL в периоде «${pMeta.title}».`,
      };
      if (predStats.won >= 5 && predAccuracy >= 55) {
        archetype = {
          tag: "Прогнозы",
          title: "Оракул тура",
          subtitle: `${predAccuracy}% точных попаданий — твоя интуиция обходит большинство лиги.`,
        };
      } else if (club && club.winRate >= 65 && club.played >= 3) {
        archetype = {
          tag: "Результат",
          title: "Доминатор поля",
          subtitle: `${club.winRate}% побед с «${club.name}» — серьёзный темп для чемпионской гонки.`,
        };
      } else if (transfersCount >= 4) {
        archetype = {
          tag: "Селекция",
          title: "Архитектор рынка",
          subtitle: `${transfersCount} трансферных решений — состав меняется под твоё видение игры.`,
        };
      } else if (manualLineups >= 5) {
        archetype = {
          tag: "Тактика",
          title: "Тренер-стратег",
          subtitle: `${manualLineups} составов собрано вручную — каждая минута под контролем.`,
        };
      } else if (club && club.cleanSheets >= 3) {
        archetype = {
          tag: "Оборона",
          title: "Железная стена",
          subtitle: `${club.cleanSheets} матчей на ноль — соперникам тяжело пробить твою защиту.`,
        };
      } else if (club && club.bestWin && club.bestWin.diff >= 3) {
        archetype = {
          tag: "Атака",
          title: "Мастер разгромов",
          subtitle: `Запомнившаяся победа ${club.bestWin.score} над «${club.bestWin.oppName}».`,
        };
      } else if (predStats.total >= 4) {
        archetype = {
          tag: "Аналитика",
          title: "Чтец таблицы",
          subtitle: `${predStats.total} прогнозов за период — ни одного тура без твоей ставки.`,
        };
      } else if (club) {
        archetype = {
          tag: "Клуб",
          title: "Верный босс клуба",
          subtitle: `Твой отрезок у руля «${club.name}» — фундамент для больших побед.`,
        };
      }

      // Earned real achievements / medals
      const achievements: Array<{ title: string; detail: string; code: string }> = [];
      if (club) {
        if (club.bestWinStreak >= 3) achievements.push({ code: "streak", title: "Горячая серия", detail: `${club.bestWinStreak} побед подряд` });
        if (club.bestUnbeatenStreak >= 5) achievements.push({ code: "unbeaten", title: "Непобедимый отрезок", detail: `${club.bestUnbeatenStreak} матчей без поражений` });
        if (club.cleanSheets >= 3) achievements.push({ code: "wall", title: "Каменная оборона", detail: `${club.cleanSheets} сухих игр` });
        if (club.bigWins >= 1) achievements.push({ code: "rout", title: "Автограф разгрома", detail: `${club.bigWins} побед с разницей 3+` });
        if (club.thrillers >= 2) achievements.push({ code: "show", title: "Шоу-команда", detail: `${club.thrillers} триллеров (5+ голов)` });
        if (club.awayWins >= 3) achievements.push({ code: "road", title: "Король выездов", detail: `${club.awayWins} гостевых побед` });
        if (manualLineups >= 5) achievements.push({ code: "coach", title: "Полный контроль", detail: `${manualLineups} ручных составов` });
        if (transfersCount >= 3) achievements.push({ code: "market", title: "Охотник за талантами", detail: `${transfersCount} сделок и заявок` });
      }
      if (predStats.won >= 3 && predAccuracy >= 50) {
        achievements.push({ code: "oracle", title: "Меткий прогноз", detail: `${predAccuracy}% заходов` });
      }
      if (predStats.bestOdd >= 2.5) {
        achievements.push({ code: "sniper", title: "Снайпер коэффициентов", detail: `Взял кэф ${predStats.bestOdd.toFixed(2)}` });
      }
      if (interviewsCount >= 2) {
        achievements.push({ code: "press", title: "Звезда микст-зоны", detail: `${interviewsCount} интервью` });
      }

      // Concise editorial insights
      const insights: string[] = [];
      if (club && club.played > 0) {
        const cmp = club.avgGoalsFor >= leagueAvgGoals ? "выше среднего по лиге" : "осторожнее среднего по лиге";
        insights.push(`В среднем «${club.name}» забивает ${club.avgGoalsFor} мяча за игру — это ${cmp} (${leagueAvgGoals / 2 ? (leagueAvgGoals / 2).toFixed(2) : "—"}).`);
        if (club.peakMonth) {
          insights.push(`Лучший месяц периода — ${club.peakMonth.fullLabel}: ${club.peakMonth.pts} очк. в ${club.peakMonth.played} матчах.`);
        }
        if (club.favoriteOpponent) {
          insights.push(`Удобный соперник: «${club.favoriteOpponent.oppName}» (${club.favoriteOpponent.wins} побед, мячи ${club.favoriteOpponent.gf}:${club.favoriteOpponent.ga}).`);
        }
        if (club.nemesisOpponent) {
          insights.push(`Самый неудобный соперник: «${club.nemesisOpponent.oppName}» (${club.nemesisOpponent.losses} поражений).`);
        }
      }
      if (predStats.total > 0) {
        insights.push(`В прогнозах вы закрыли ${predStats.won} из ${predStats.won + predStats.lost} расчётных ставок.`);
      }

      res.json({
        ok: 1,
        hidden: false,
        generatedAt: Date.now(),
        year,
        season: curSeason,
        isAdminPreview: Boolean(isAdmin && (reqTeamId || reqTgId || req.query.period || req.query.year || !cfg.enabled)),
        config: {
          enabled: cfg.enabled,
          activePeriod: cfg.activePeriod,
          year: cfg.year,
          customMessage: cfg.customMessage,
        },
        period: {
          id: periodId,
          title: pMeta.title,
          shortTitle: pMeta.shortTitle,
          genitive: pMeta.genitive,
          dateLabel: range.dateLabel,
          year,
          accent: pMeta.accent,
          accentSoft: pMeta.accentSoft,
          hasPeriodMatches: !useFallbackSeason,
          isFallbackSeason: useFallbackSeason,
        },
        identity: {
          actorKey: targetActorKey,
          role: targetTeam ? "club" : (me?.role || "viewer"),
          displayName,
          photoUrl,
          hasClub: Boolean(targetTeam),
        },
        archetype,
        club,
        achievements: achievements.slice(0, 6),
        insights,
        activity: {
          manualLineups,
          transfersCount,
          friendliesCount,
          interviewsCount,
          visitsCount,
          rank: clubActivityRank,
          totalClubs: clubActivityTotal,
          topPercent: clubActivityPercentile,
        },
        predictions: {
          total: predStats.total,
          won: predStats.won,
          lost: predStats.lost,
          pending: predStats.pending,
          accuracyPct: predAccuracy,
          points: predStats.points,
          coins: predStats.coins,
          bestOdd: predStats.bestOdd,
          bestMatch: predStats.bestMatch,
          rank: predRank,
          totalPlayers: predTotalPlayers,
        },
        league: {
          seasonMatchesDone: periodDone.length,
          seasonTotalGoals: leagueGoals,
          avgGoalsPerMatch: leagueAvgGoals,
          totalClubs: allTeams.length,
        },
        availablePeriods: VALID_PERIODS.map((id) => PERIOD_META[id]),
        availableClubs: isAdmin
          ? allTeams.map((t) => ({ id: t.id, name: t.name, comp: ctx.compOf(t.comp)?.name || t.comp }))
          : undefined,
      });
    } catch (err: any) {
      return ctx.fail(res, err?.message || "Ошибка формирования итогов", 500);
    }
  });
}
