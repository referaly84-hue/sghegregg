import crypto from "crypto";
import type { Express, Response } from "express";

export type AwardPeriodType = "month" | "halfyear" | "year";
export type AwardCategory = "best_player" | "clown_coach" | "absurd_var";

export const FAN_AWARDS_AD_BLOCK_KEY = "fan_awards_vote";
export const FAN_AWARDS_AD_BLOCK_ID = "int-65712";

const PERIOD_TYPES: AwardPeriodType[] = ["month", "halfyear", "year"];
const CATEGORIES: AwardCategory[] = ["best_player", "clown_coach", "absurd_var"];

const RU_MONTHS = [
  "Январь", "Февраль", "Март", "Апрель", "Май", "Июнь",
  "Июль", "Август", "Сентябрь", "Октябрь", "Ноябрь", "Декабрь",
];

const RU_MONTHS_GEN = [
  "января", "февраля", "марта", "апреля", "мая", "июня",
  "июля", "августа", "сентября", "октября", "ноября", "декабря",
];

export interface FanAwardsContext {
  getDb: () => any;
  save: () => void;
  S: () => string;
  team: (id: string) => any;
  tn: (id: string) => string;
  teamLogo: (id: string) => string;
  compName: (id: string) => string;
  seasonFx: () => any[];
  getMatch: (id: string) => any;
  getCoachForTeam: (tid: string) => any;
  admin: any;
  fail: (res: Response, msg: string, code?: number) => void;
  uid: () => string;
  resolveActor: (req: any) => {
    actorKey: string;
    type: "club" | "admin" | "user";
    teamId: string | null;
    clientId: string;
  };
  verifyAndConsumeAdProof: (
    adProof: string | undefined,
    expectedBlockKey: string,
    actorKey: string,
    requireClick?: boolean,
    callerRole?: string,
    expectedBlockId?: string
  ) => { ok: true } | { ok: false; error: string };
  getLeaderboard: (season?: string) => any[];
}

export interface AwardNominee {
  id: string;
  category: AwardCategory;
  title: string;
  subtitle: string;
  teamId?: string;
  teamName?: string;
  teamLogo?: string;
  badge?: string;
  stats: Array<{ label: string; value: string }>;
  reason: string;
  excerpt?: string;
  matchId?: string;
  score: number;
  custom?: boolean;
  votes: number;
  pct: number;
  isWinner?: boolean;
}

interface VoteRecord {
  voterKey: string;
  actorKey: string;
  voterName: string;
  tgId?: string;
  nomineeId: string;
  createdAt: string;
}

interface WinnerRecord {
  periodType: AwardPeriodType;
  periodKey: string;
  periodLabel: string;
  category: AwardCategory;
  nomineeId: string;
  title: string;
  subtitle: string;
  teamLogo?: string;
  votes: number;
  totalVotes: number;
  pct: number;
  publishedAt: string;
}

function ensureStore(db: any) {
  if (!db.fanAwards || typeof db.fanAwards !== "object") db.fanAwards = {};
  const st = db.fanAwards;
  if (!st.votes || typeof st.votes !== "object") st.votes = {};
  if (!st.closedPeriods || typeof st.closedPeriods !== "object") st.closedPeriods = {};
  if (!st.customNominees || typeof st.customNominees !== "object") st.customNominees = {};
  if (!st.hiddenNominees || typeof st.hiddenNominees !== "object") st.hiddenNominees = {};
  if (!Array.isArray(st.winners)) st.winners = [];
  if (!st.friends || typeof st.friends !== "object") st.friends = {};
  if (!st.friendCodes || typeof st.friendCodes !== "object") st.friendCodes = {};
  return st;
}

function makeFriendCode(canonicalKey: string): string {
  const hash = crypto.createHash("sha256").update(`vrpl_fr:${canonicalKey}`).digest("hex").toUpperCase();
  return `VRPL-${hash.slice(0, 6)}`;
}

function registerFriendCode(store: any, canonicalKey: string): string {
  const code = makeFriendCode(canonicalKey);
  store.friendCodes[code] = canonicalKey;
  return code;
}

function getPeriodKeyFromDate(dateStr: string, periodType: AwardPeriodType): string | null {
  const s = String(dateStr || "").trim().slice(0, 10);
  const m = /^(\d{4})-(\d{2})/.exec(s);
  if (!m) return null;
  const year = m[1];
  const month = Number(m[2]);
  if (month < 1 || month > 12) return null;
  if (periodType === "month") return `${year}-${m[2]}`;
  if (periodType === "halfyear") return `${year}-${month <= 6 ? "H1" : "H2"}`;
  return year;
}

function formatPeriodLabel(periodType: AwardPeriodType, periodKey: string): string {
  if (periodType === "month") {
    const m = /^(\d{4})-(\d{2})$/.exec(periodKey);
    if (!m) return periodKey;
    const idx = Number(m[2]) - 1;
    return idx >= 0 && idx < 12 ? `${RU_MONTHS[idx]} ${m[1]}` : periodKey;
  }
  if (periodType === "halfyear") {
    const m = /^(\d{4})-(H[12])$/.exec(periodKey);
    if (!m) return periodKey;
    return m[2] === "H1" ? `1-е полугодие ${m[1]} (янв–июн)` : `2-е полугодие ${m[1]} (июл–дек)`;
  }
  return `${periodKey} год`;
}

function formatShortDate(dateStr: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(dateStr || ""));
  if (!m) return String(dateStr || "");
  const mi = Number(m[2]) - 1;
  return `${Number(m[3])} ${RU_MONTHS_GEN[mi] || m[2]}`;
}

function extractAvailablePeriods(allFixtures: any[], periodType: AwardPeriodType): Array<{ key: string; label: string; matchCount: number }> {
  const counts = new Map<string, number>();
  for (const f of allFixtures) {
    if (!f || f.status !== "done") continue;
    const k = getPeriodKeyFromDate(f.date, periodType);
    if (!k) continue;
    counts.set(k, (counts.get(k) || 0) + 1);
  }
  if (counts.size === 0) {
    const now = new Date().toISOString().slice(0, 10);
    const k = getPeriodKeyFromDate(now, periodType) || (periodType === "year" ? "2026" : periodType === "halfyear" ? "2026-H2" : "2026-12");
    counts.set(k, 0);
  }
  return Array.from(counts.entries())
    .sort((a, b) => b[0].localeCompare(a[0]))
    .map(([key, matchCount]) => ({ key, label: formatPeriodLabel(periodType, key), matchCount }));
}

function resolveVoterMeta(ctx: FanAwardsContext, req: any): {
  actorKey: string;
  voterKey: string;
  voterName: string;
  tgId: string;
  role: string;
} {
  const actor = ctx.resolveActor(req);
  const rawTgId = String(req.body?.tgUser?.id || req.query?.tgId || "").replace(/[^0-9]/g, "");
  const rawTgName = [req.body?.tgUser?.first_name, req.body?.tgUser?.last_name]
    .filter(Boolean)
    .join(" ")
    .trim() || String(req.body?.tgUser?.username ? `@${req.body.tgUser.username}` : "").trim();

  let voterName = rawTgName;
  if (!voterName && actor.teamId) {
    voterName = ctx.tn(actor.teamId) || "Клуб";
  }
  if (!voterName) {
    voterName = actor.type === "admin" ? "Администратор" : "Болельщик";
  }
  const voterKey = actor.teamId ? `club:${actor.teamId}` : rawTgId ? `tg:${rawTgId}` : actor.actorKey;
  return {
    actorKey: actor.actorKey,
    voterKey,
    voterName: voterName.slice(0, 80),
    tgId: rawTgId,
    role: req.me?.role || "guest",
  };
}

function getAllDoneFixtures(db: any, seasonFxList: any[]): any[] {
  const source = Array.isArray(db.fixtures) && db.fixtures.length ? db.fixtures : seasonFxList;
  return source.filter((f: any) => f && f.status === "done" && f.home && f.away);
}

function isPeriodClosed(store: any, periodType: AwardPeriodType, periodKey: string): boolean {
  return !!store.closedPeriods[`${periodType}:${periodKey}`];
}

function bucketKey(periodType: AwardPeriodType, periodKey: string, category: AwardCategory): string {
  return `${periodType}:${periodKey}:${category}`;
}

function buildPlayerNominees(
  ctx: FanAwardsContext,
  fixtures: any[]
): Omit<AwardNominee, "votes" | "pct">[] {
  const agg = new Map<string, {
    pid: string;
    name: string;
    pos: string;
    teamId: string;
    teamName: string;
    apps: number;
    ratingSum: number;
    ratingCnt: number;
    goals: number;
    assists: number;
    motm: number;
    cleanSheets: number;
  }>();

  const ensure = (pid: string, name: string, pos: string, teamId: string) => {
    const key = pid || `${teamId}:${name}`;
    let row = agg.get(key);
    if (!row) {
      row = {
        pid: key,
        name: String(name || "Игрок").trim(),
        pos: String(pos || "").trim(),
        teamId: String(teamId || ""),
        teamName: ctx.tn(teamId) || "Клуб",
        apps: 0,
        ratingSum: 0,
        ratingCnt: 0,
        goals: 0,
        assists: 0,
        motm: 0,
        cleanSheets: 0,
      };
      agg.set(key, row);
    }
    if (!row.pos && pos) row.pos = String(pos).trim();
    if (!row.teamId && teamId) {
      row.teamId = String(teamId);
      row.teamName = ctx.tn(teamId) || row.teamName;
    }
    return row;
  };

  for (const f of fixtures) {
    const m = ctx.getMatch(f.id);
    const hg = Number(f.hg ?? 0);
    const ag = Number(f.ag ?? 0);

    // Track MOTM
    if (f.motm?.name) {
      const mr = ensure(f.motm.pid || f.motm.playerId, f.motm.name, f.motm.pos, f.motm.teamId || f.home);
      mr.motm += 1;
      if (!m?.ratings?.length && Number(f.motm.rating) > 0) {
        mr.ratingSum += Number(f.motm.rating);
        mr.ratingCnt += 1;
        mr.apps += 1;
      }
    }

    // Track ratings from match object
    const ratings: any[] = Array.isArray(m?.ratings) ? m.ratings : [];
    const seenInMatch = new Set<string>();
    for (const r of ratings) {
      if (!r || (!r.name && !r.playerName)) continue;
      const tid = r.teamId || (r.side === "away" ? f.away : f.home);
      const item = ensure(r.pid || r.playerId, r.name || r.playerName, r.pos, tid);
      const val = Number(r.rating ?? r.score ?? 0);
      if (val > 0 && val <= 10.5) {
        item.ratingSum += val;
        item.ratingCnt += 1;
      }
      if (!seenInMatch.has(item.pid)) {
        item.apps += 1;
        seenInMatch.add(item.pid);
        const posUp = String(item.pos || "").toUpperCase();
        const isGk = posUp === "ВР" || posUp === "GK";
        if (isGk && ((tid === f.home && ag === 0) || (tid === f.away && hg === 0))) {
          item.cleanSheets += 1;
        }
      }
    }

    // Track goals & assists from events
    const events: any[] = Array.isArray(m?.events) ? m.events : [];
    for (const ev of events) {
      if (!ev) continue;
      const tid = ev.teamId || (ev.side === "away" ? f.away : ev.side === "home" ? f.home : "");
      if (ev.type === "goal" && (ev.pid || ev.player || ev.scorer)) {
        const item = ensure(ev.pid, ev.player || ev.scorer, ev.pos, tid);
        item.goals += 1;
        if (!seenInMatch.has(item.pid)) {
          item.apps += 1;
          seenInMatch.add(item.pid);
        }
      }
      if ((ev.assistPid || ev.assist) && ev.type === "goal") {
        const aItem = ensure(ev.assistPid, ev.assist, "", tid);
        aItem.assists += 1;
      }
    }
  }

  const list = Array.from(agg.values()).map((r) => {
    const avgRating = r.ratingCnt > 0 ? Math.round((r.ratingSum / r.ratingCnt) * 100) / 100 : 0;
    const score =
      (avgRating > 0 ? avgRating * 10 : 0) +
      r.motm * 4.5 +
      r.goals * 2.4 +
      r.assists * 1.5 +
      r.cleanSheets * 2.2 +
      Math.min(10, r.apps) * 0.5;
    const stats: Array<{ label: string; value: string }> = [];
    if (avgRating > 0) stats.push({ label: "Ср. оценка", value: avgRating.toFixed(2) });
    if (r.motm > 0) stats.push({ label: "MOTM", value: String(r.motm) });
    if (r.goals > 0) stats.push({ label: "Голы", value: String(r.goals) });
    if (r.assists > 0) stats.push({ label: "Ассисты", value: String(r.assists) });
    if (r.cleanSheets > 0) stats.push({ label: "Сухари", value: String(r.cleanSheets) });
    if (r.apps > 0 && stats.length < 4) stats.push({ label: "Матчи", value: String(r.apps) });

    const parts: string[] = [];
    if (r.motm > 0) parts.push(`${r.motm}× игрок матча`);
    if (r.goals > 0) parts.push(`${r.goals} гол(а/ов)`);
    if (r.assists > 0) parts.push(`${r.assists} ассист(а/ов)`);
    if (r.cleanSheets > 0) parts.push(`${r.cleanSheets} сухих матча`);
    if (avgRating > 0) parts.push(`средний балл ${avgRating.toFixed(2)}`);

    return {
      id: `pl_${r.pid.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 40) || "x"}`,
      category: "best_player" as const,
      title: r.name,
      subtitle: `${r.teamName}${r.pos ? ` · ${r.pos}` : ""}`,
      teamId: r.teamId,
      teamName: r.teamName,
      teamLogo: r.teamId ? ctx.teamLogo(r.teamId) : "",
      badge: r.pos || "⭐",
      stats: stats.slice(0, 4),
      reason: parts.length ? parts.join(" · ") : "Яркие выступления в выбранном периоде",
      score: Math.round(score * 10) / 10,
    };
  });

  list.sort((a, b) => b.score - a.score || a.title.localeCompare(b.title, "ru"));
  return list.slice(0, 8);
}

function buildClownCoachNominees(
  ctx: FanAwardsContext,
  fixtures: any[],
  periodType: AwardPeriodType,
  periodKey: string
): Omit<AwardNominee, "votes" | "pct">[] {
  const db = ctx.getDb();
  const finesByTeam = new Map<string, number>();
  const finesArr: any[] = Array.isArray(db.fines) ? db.fines : [];
  for (const fn of finesArr) {
    if (!fn || !fn.teamId) continue;
    const fk = getPeriodKeyFromDate(fn.date || fn.createdAt || "", periodType);
    if (fk === periodKey) {
      finesByTeam.set(fn.teamId, (finesByTeam.get(fn.teamId) || 0) + 1);
    }
  }

  const agg = new Map<string, {
    teamId: string;
    teamName: string;
    coachName: string;
    played: number;
    wins: number;
    draws: number;
    losses: number;
    bigLosses: number;
    gf: number;
    ga: number;
    reds: number;
    ownGoals: number;
    missedPens: number;
    curLossStreak: number;
    worstLossStreak: number;
    biggestBlowout: { diff: number; text: string } | null;
  }>();

  const sortedFx = [...fixtures].sort((a, b) => String(a.date || "").localeCompare(String(b.date || "")));

  const getRow = (tid: string) => {
    let row = agg.get(tid);
    if (!row) {
      const c = ctx.getCoachForTeam(tid);
      row = {
        teamId: tid,
        teamName: ctx.tn(tid) || "Клуб",
        coachName: String(c?.name || "").trim() || `Тренер «${ctx.tn(tid) || "Клуба"}»`,
        played: 0,
        wins: 0,
        draws: 0,
        losses: 0,
        bigLosses: 0,
        gf: 0,
        ga: 0,
        reds: 0,
        ownGoals: 0,
        missedPens: 0,
        curLossStreak: 0,
        worstLossStreak: 0,
        biggestBlowout: null,
      };
      agg.set(tid, row);
    }
    return row;
  };

  for (const f of sortedFx) {
    const hg = Number(f.hg ?? 0);
    const ag = Number(f.ag ?? 0);
    const m = ctx.getMatch(f.id);
    const events: any[] = Array.isArray(m?.events) ? m.events : [];

    for (const side of ["home", "away"] as const) {
      const tid = side === "home" ? f.home : f.away;
      const oppId = side === "home" ? f.away : f.home;
      const myG = side === "home" ? hg : ag;
      const opG = side === "home" ? ag : hg;
      const r = getRow(tid);
      r.played += 1;
      r.gf += myG;
      r.ga += opG;
      if (myG > opG) {
        r.wins += 1;
        r.curLossStreak = 0;
      } else if (myG === opG) {
        r.draws += 1;
        r.curLossStreak = 0;
      } else {
        r.losses += 1;
        r.curLossStreak += 1;
        if (r.curLossStreak > r.worstLossStreak) r.worstLossStreak = r.curLossStreak;
        const diff = opG - myG;
        if (diff >= 3) r.bigLosses += 1;
        if (!r.biggestBlowout || diff > r.biggestBlowout.diff) {
          r.biggestBlowout = { diff, text: `${myG}:${opG} от «${ctx.tn(oppId)}»` };
        }
      }

      for (const ev of events) {
        if (!ev) continue;
        const evSide = ev.side || (ev.teamId === f.away ? "away" : ev.teamId === f.home ? "home" : "");
        if (evSide !== side) continue;
        if (ev.type === "red" || ev.type === "second_yellow") r.reds += 1;
        if (ev.type === "own_goal") r.ownGoals += 1;
        if (ev.type === "penalty_miss" || ev.type === "missed_pen") r.missedPens += 1;
      }
    }
  }

  const list = Array.from(agg.values()).map((r) => {
    const fines = finesByTeam.get(r.teamId) || 0;
    const score =
      r.bigLosses * 11 +
      r.losses * 4.5 +
      r.reds * 5.5 +
      r.ownGoals * 4 +
      r.missedPens * 4 +
      fines * 7 +
      r.ga * 0.75 +
      r.worstLossStreak * 3.5 -
      r.wins * 1.8;

    const reasons: string[] = [];
    if (r.bigLosses > 0) reasons.push(`${r.bigLosses} разгромн. пор.`);
    if (r.worstLossStreak >= 2) reasons.push(`серия из ${r.worstLossStreak} пор. подряд`);
    if (r.reds > 0) reasons.push(`${r.reds} удал.`);
    if (r.ownGoals > 0) reasons.push(`${r.ownGoals} автогол(ов)`);
    if (r.missedPens > 0) reasons.push(`${r.missedPens} не заб. пен.`);
    if (fines > 0) reasons.push(`${fines} штраф(ов) КДК`);
    if (r.biggestBlowout && r.biggestBlowout.diff >= 2) reasons.push(`худший матч: ${r.biggestBlowout.text}`);
    if (!reasons.length) reasons.push(`${r.losses} пор., пропущено ${r.ga} мячей`);

    return {
      id: `cc_${r.teamId.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 40)}`,
      category: "clown_coach" as const,
      title: r.coachName,
      subtitle: `«${r.teamName}» · ${r.wins}В–${r.draws}Н–${r.losses}П`,
      teamId: r.teamId,
      teamName: r.teamName,
      teamLogo: ctx.teamLogo(r.teamId),
      badge: "🤡",
      stats: [
        { label: "Поражения", value: `${r.losses}/${r.played}` },
        { label: "Пропущено", value: String(r.ga) },
        { label: "Разгромы", value: String(r.bigLosses) },
        { label: fines > 0 ? "КДК штрафы" : "Удаления", value: String(fines > 0 ? fines : r.reds) },
      ],
      reason: reasons.slice(0, 3).join(" · "),
      score: Math.round(score * 10) / 10,
    };
  });

  list.sort((a, b) => b.score - a.score || a.title.localeCompare(b.title, "ru"));
  return list.slice(0, 8);
}

function buildAbsurdVarNominees(
  ctx: FanAwardsContext,
  fixtures: any[]
): Omit<AwardNominee, "votes" | "pct">[] {
  const candidates: Array<Omit<AwardNominee, "votes" | "pct">> = [];

  for (const f of fixtures) {
    const m = ctx.getMatch(f.id);
    const events: any[] = Array.isArray(m?.events) ? m.events : [];
    const varRaw = events.filter((ev) => {
      if (!ev) return false;
      if (ev.type === "var") return true;
      if (ev.type === "offside" && ev.disallowedGoal && /вар|var|видео|повтор|стоп-кадр|лини/i.test(String(ev.text || ""))) {
        return true;
      }
      return false;
    });

    if (varRaw.length > 0) {
      const sorted = [...varRaw].sort(
        (a, b) => (Number(a.min || 0) * 60 + Number(a.sec || 0)) - (Number(b.min || 0) * 60 + Number(b.sec || 0))
      );
      const clusters: any[][] = [];
      for (const ev of sorted) {
        const min = Number(ev.min || 0);
        const last = clusters[clusters.length - 1];
        if (!last || min - Number(last[last.length - 1]?.min || 0) > 5) {
          clusters.push([ev]);
        } else {
          last.push(ev);
        }
      }

      clusters.forEach((cl, idx) => {
        const first = cl[0];
        const min = Number(first.min || 0);
        const txt = cl.map((x) => String(x.text || "").trim()).filter(Boolean).join(" ").replace(/\s+/g, " ").trim();
        const isOverturn = cl.some((x) =>
          x.disallowedGoal ||
          /(?:отмен|изменил|пересмотр|не\s+засчитан|снял\s+красн|вместо\s+ж[её]лт)/i.test(String(x.text || ""))
        );
        const isPen = /пенальти|11-метр|точк/i.test(txt);
        const isRed = /красн|удал/i.test(txt);
        const diff = Math.abs(Number(f.hg ?? 0) - Number(f.ag ?? 0));

        let score = 20;
        if (isOverturn) score += 22;
        if (min >= 88) score += 18;
        else if (min >= 75) score += 12;
        if (cl.length >= 2) score += 10;
        if (f.derby) score += 10;
        if (isPen) score += 9;
        if (isRed) score += 8;
        if (diff <= 1) score += 6;

        const tags: string[] = [];
        if (isOverturn) tags.push("Пересмотр/отмена");
        if (isPen) tags.push("Пенальти");
        if (isRed) tags.push("Красная");
        if (min >= 75) tags.push("Концовка");
        if (f.derby) tags.push("Дерби");

        const hName = ctx.tn(f.home) || "Хозяева";
        const aName = ctx.tn(f.away) || "Гости";
        const refName = String(f.referee?.name || m?.referee?.name || "").trim();

        candidates.push({
          id: `var_${String(f.id).replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 28)}_${idx}_${min}`,
          category: "absurd_var",
          title: `${hName} ${f.hg ?? 0}:${f.ag ?? 0} ${aName} (${min}')`,
          subtitle: `${ctx.compName(f.comp)} · ${formatShortDate(f.date)}${refName ? ` · Судья: ${refName}` : ""}`,
          teamId: f.home,
          teamName: hName,
          teamLogo: ctx.teamLogo(f.home),
          badge: `${min}'`,
          matchId: f.id,
          stats: [
            { label: "Минута", value: `${min}'` },
            { label: "Эпизод", value: isOverturn ? "Отмена" : "Проверка" },
            { label: "Кадров VAR", value: String(cl.length) },
            { label: "Счёт", value: `${f.hg ?? 0}:${f.ag ?? 0}` },
          ],
          reason: tags.length ? tags.join(" · ") : "Спорный видеопросмотр матча",
          excerpt: txt ? txt.slice(0, 230) : "Спорное вмешательство видеоассистентов по ходу встречи.",
          score,
        });
      });
    }
  }

  // If few full-event VAR clusters are in memory, supplement with real dramatic matches (red/missed pen/var checks)
  if (candidates.length < 3) {
    for (const f of fixtures) {
      if (candidates.some((c) => c.matchId === f.id)) continue;
      const m = ctx.getMatch(f.id);
      const events: any[] = Array.isArray(m?.events) ? m.events : [];
      const dramaEv = events.find((ev) => ev && (ev.type === "red" || ev.type === "penalty_miss" || ev.type === "penalty"));
      if (!dramaEv) continue;
      const min = Number(dramaEv.min || 0);
      const hName = ctx.tn(f.home) || "Хозяева";
      const aName = ctx.tn(f.away) || "Гости";
      const kindLbl = dramaEv.type === "red" ? "Удаление" : dramaEv.type === "penalty_miss" ? "Незаб. пенальти" : "Пенальти";
      candidates.push({
        id: `vard_${String(f.id).replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 28)}_${min}`,
        category: "absurd_var",
        title: `${hName} ${f.hg ?? 0}:${f.ag ?? 0} ${aName} (${min}')`,
        subtitle: `${ctx.compName(f.comp)} · ${formatShortDate(f.date)} · ${kindLbl}`,
        teamId: f.home,
        teamName: hName,
        teamLogo: ctx.teamLogo(f.home),
        badge: `${min}'`,
        matchId: f.id,
        stats: [
          { label: "Минута", value: `${min}'` },
          { label: "Эпизод", value: kindLbl },
          { label: "Дерби", value: f.derby ? "Да" : "Нет" },
          { label: "Счёт", value: `${f.hg ?? 0}:${f.ag ?? 0}` },
        ],
        reason: `Спорный эпизод матча (${kindLbl.toLowerCase()})`,
        excerpt: String(dramaEv.text || `${kindLbl} на ${min}-й минуте матча.`).slice(0, 230),
        score: 12 + (f.derby ? 8 : 0) + (min >= 75 ? 6 : 0),
      });
    }
  }

  candidates.sort((a, b) => b.score - a.score || a.title.localeCompare(b.title, "ru"));
  return candidates.slice(0, 8);
}

function buildCategoryNominees(
  ctx: FanAwardsContext,
  store: any,
  periodType: AwardPeriodType,
  periodKey: string,
  category: AwardCategory,
  periodFixtures: any[]
): {
  nominees: AwardNominee[];
  totalVotes: number;
  votesList: VoteRecord[];
} {
  let base: Array<Omit<AwardNominee, "votes" | "pct">>;
  if (category === "best_player") base = buildPlayerNominees(ctx, periodFixtures);
  else if (category === "clown_coach") base = buildClownCoachNominees(ctx, periodFixtures, periodType, periodKey);
  else base = buildAbsurdVarNominees(ctx, periodFixtures);

  const bk = bucketKey(periodType, periodKey, category);
  const customArr: any[] = Array.isArray(store.customNominees[bk]) ? store.customNominees[bk] : [];
  const hiddenSet = new Set<string>(Array.isArray(store.hiddenNominees[bk]) ? store.hiddenNominees[bk] : []);

  const mergedBase = [
    ...customArr.map((cn) => ({
      id: String(cn.id),
      category,
      title: String(cn.title || "Номинант"),
      subtitle: String(cn.subtitle || "Выбор редакции"),
      teamId: cn.teamId || "",
      teamName: cn.teamId ? ctx.tn(cn.teamId) : "",
      teamLogo: cn.teamId ? ctx.teamLogo(cn.teamId) : "",
      badge: cn.badge || (category === "best_player" ? "⭐" : category === "clown_coach" ? "🤡" : "📺"),
      stats: Array.isArray(cn.stats) ? cn.stats : [],
      reason: String(cn.reason || "Добавлено администратором"),
      excerpt: cn.excerpt ? String(cn.excerpt) : undefined,
      matchId: cn.matchId || undefined,
      score: 999,
      custom: true,
    })),
    ...base.filter((x) => !hiddenSet.has(x.id)),
  ];

  const votesList: VoteRecord[] = Array.isArray(store.votes[bk]) ? store.votes[bk] : [];
  const countMap = new Map<string, number>();
  for (const v of votesList) {
    countMap.set(v.nomineeId, (countMap.get(v.nomineeId) || 0) + 1);
  }
  const totalVotes = votesList.length;

  const winRec = (store.winners as WinnerRecord[]).find(
    (w) => w.periodType === periodType && w.periodKey === periodKey && w.category === category
  );

  const nominees: AwardNominee[] = mergedBase.map((n) => {
    const votes = countMap.get(n.id) || 0;
    const pct = totalVotes > 0 ? Math.round((votes / totalVotes) * 1000) / 10 : 0;
    return {
      ...n,
      votes,
      pct,
      isWinner: !!winRec && winRec.nomineeId === n.id,
    };
  });

  // Once votes exist, sort primarily by votes desc, keeping base score as tie-breaker
  nominees.sort((a, b) => b.votes - a.votes || b.score - a.score || a.title.localeCompare(b.title, "ru"));
  return { nominees, totalVotes, votesList };
}

function getVotesCastByVoter(store: any): Map<string, number> {
  const m = new Map<string, number>();
  for (const list of Object.values<any>(store.votes || {})) {
    if (!Array.isArray(list)) continue;
    for (const v of list) {
      if (v?.voterKey) m.set(v.voterKey, (m.get(v.voterKey) || 0) + 1);
      if (v?.actorKey && v.actorKey !== v.voterKey) m.set(v.actorKey, (m.get(v.actorKey) || 0) + 1);
    }
  }
  return m;
}

export function registerFanAwardsRoutes(app: Express, ctx: FanAwardsContext) {
  app.get("/api/fan-awards", (req: any, res: Response) => {
    try {
      const db = ctx.getDb();
      const store = ensureStore(db);
      const reqType = String(req.query?.periodType || "month") as AwardPeriodType;
      const periodType: AwardPeriodType = PERIOD_TYPES.includes(reqType) ? reqType : "month";

      const allDone = getAllDoneFixtures(db, ctx.seasonFx() || []);
      const periods = extractAvailablePeriods(allDone, periodType);
      const reqKey = String(req.query?.periodKey || "");
      const periodKey = periods.some((p) => p.key === reqKey) ? reqKey : (periods[0]?.key || "");
      const periodLabel = formatPeriodLabel(periodType, periodKey);

      const periodFixtures = allDone.filter((f) => getPeriodKeyFromDate(f.date, periodType) === periodKey);
      const voter = resolveVoterMeta(ctx, req);
      const closed = isPeriodClosed(store, periodType, periodKey);

      const categories: Record<AwardCategory, { nominees: AwardNominee[]; totalVotes: number; myVoteNomineeId: string | null }> = {
        best_player: { nominees: [], totalVotes: 0, myVoteNomineeId: null },
        clown_coach: { nominees: [], totalVotes: 0, myVoteNomineeId: null },
        absurd_var: { nominees: [], totalVotes: 0, myVoteNomineeId: null },
      };

      for (const cat of CATEGORIES) {
        const built = buildCategoryNominees(ctx, store, periodType, periodKey, cat, periodFixtures);
        const myVote = built.votesList.find((v) => v.voterKey === voter.voterKey || v.actorKey === voter.actorKey);
        categories[cat] = {
          nominees: built.nominees,
          totalVotes: built.totalVotes,
          myVoteNomineeId: myVote ? myVote.nomineeId : null,
        };
      }

      const winners = (store.winners as WinnerRecord[])
        .slice()
        .sort((a, b) => String(b.publishedAt || "").localeCompare(String(a.publishedAt || "")))
        .slice(0, 30);

      res.json({
        ok: 1,
        periodType,
        periodKey,
        periodLabel,
        closed,
        matchCount: periodFixtures.length,
        adBlockKey: FAN_AWARDS_AD_BLOCK_KEY,
        adBlockId: FAN_AWARDS_AD_BLOCK_ID,
        periods,
        categories,
        winners,
        voter: {
          voterKey: voter.voterKey,
          voterName: voter.voterName,
        },
      });
    } catch (err: any) {
      return ctx.fail(res, err?.message || "Ошибка загрузки зрительских симпатий", 500);
    }
  });

  app.post("/api/fan-awards/vote", (req: any, res: Response) => {
    try {
      const db = ctx.getDb();
      const store = ensureStore(db);
      const { periodType: rawType, periodKey: rawKey, category: rawCat, nomineeId, adProof } = req.body || {};

      const periodType = String(rawType || "") as AwardPeriodType;
      const category = String(rawCat || "") as AwardCategory;
      const periodKey = String(rawKey || "").trim();
      const nomId = String(nomineeId || "").trim();

      if (!PERIOD_TYPES.includes(periodType)) return ctx.fail(res, "Неверный тип периода (month / halfyear / year)");
      if (!CATEGORIES.includes(category)) return ctx.fail(res, "Неверная номинация");
      if (!periodKey || !nomId) return ctx.fail(res, "Не указан период или номинант");
      if (isPeriodClosed(store, periodType, periodKey)) return ctx.fail(res, "Голосование за этот период уже закрыто", 403);

      const voter = resolveVoterMeta(ctx, req);
      const bk = bucketKey(periodType, periodKey, category);
      if (!Array.isArray(store.votes[bk])) store.votes[bk] = [];
      const existing = (store.votes[bk] as VoteRecord[]).find(
        (v) => v.voterKey === voter.voterKey || v.actorKey === voter.actorKey
      );
      if (existing) {
        return ctx.fail(res, "Вы уже проголосовали в этой номинации за выбранный период", 409);
      }

      // Strictly require Adsgram int-65712 (reject MGRAM bypass)
      if (!adProof || String(adProof).startsWith("mg_")) {
        return ctx.fail(res, `Чтобы проголосовать, нужно посмотреть рекламу Adsgram (${FAN_AWARDS_AD_BLOCK_ID}).`, 400);
      }
      const adCheck = ctx.verifyAndConsumeAdProof(
        String(adProof),
        FAN_AWARDS_AD_BLOCK_KEY,
        voter.actorKey,
        false,
        voter.role,
        FAN_AWARDS_AD_BLOCK_ID
      );
      if (!adCheck.ok) {
        return ctx.fail(res, adCheck.error, 400);
      }

      const allDone = getAllDoneFixtures(db, ctx.seasonFx() || []);
      const periodFixtures = allDone.filter((f) => getPeriodKeyFromDate(f.date, periodType) === periodKey);
      const builtCheck = buildCategoryNominees(ctx, store, periodType, periodKey, category, periodFixtures);
      if (!builtCheck.nominees.some((n) => n.id === nomId)) {
        return ctx.fail(res, "Номинант не найден в этом периоде", 404);
      }

      (store.votes[bk] as VoteRecord[]).push({
        voterKey: voter.voterKey,
        actorKey: voter.actorKey,
        voterName: voter.voterName,
        tgId: voter.tgId || undefined,
        nomineeId: nomId,
        createdAt: new Date().toISOString(),
      });
      ctx.save();

      const updated = buildCategoryNominees(ctx, store, periodType, periodKey, category, periodFixtures);
      res.json({
        ok: 1,
        message: "Ваш голос учтён!",
        category,
        nominees: updated.nominees,
        totalVotes: updated.totalVotes,
        myVoteNomineeId: nomId,
      });
    } catch (err: any) {
      return ctx.fail(res, err?.message || "Ошибка сохранения голоса", 500);
    }
  });

  app.get("/api/fan-awards/leaderboard", (req: any, res: Response) => {
    try {
      const db = ctx.getDb();
      const store = ensureStore(db);
      const season = String(req.query?.season || ctx.S());
      const scope = String(req.query?.scope || "all") === "friends" ? "friends" : "all";
      const voter = resolveVoterMeta(ctx, req);
      const myCode = registerFriendCode(store, voter.voterKey);
      ctx.save();

      const rawBoard = ctx.getLeaderboard(season) || [];
      const votesByKey = getVotesCastByVoter(store);

      const myFriendKeys = new Set<string>(Array.isArray(store.friends[voter.voterKey]) ? store.friends[voter.voterKey] : []);

      // Register friend codes for everyone on the leaderboard so users can add each other by code
      const enriched = rawBoard.map((r: any) => {
        const canonical = String(r.actorKey || "");
        const aliases: string[] = Array.isArray(r.aliasActorKeys) ? r.aliasActorKeys : [canonical];
        const code = registerFriendCode(store, canonical);
        let votesCast = 0;
        const counted = new Set<string>();
        for (const k of [canonical, ...aliases]) {
          if (k && !counted.has(k)) {
            votesCast += votesByKey.get(k) || 0;
            counted.add(k);
          }
        }
        const isMe = canonical === voter.voterKey || canonical === voter.actorKey || aliases.includes(voter.voterKey) || aliases.includes(voter.actorKey);
        const isFriend = myFriendKeys.has(canonical) || aliases.some((a) => myFriendKeys.has(a));
        return {
          rank: r.rank,
          actorKey: canonical,
          displayName: r.displayName || "Участник",
          username: r.username || "",
          photoUrl: r.photoUrl || "",
          teamId: r.teamId || null,
          teamName: r.teamName || "",
          teamLogo: r.teamLogo || (r.teamId ? ctx.teamLogo(r.teamId) : ""),
          points: Number(r.points || 0),
          correct: Number(r.correct || 0),
          wrong: Number(r.wrong || 0),
          total: Number(r.total || 0),
          kpd: Number(r.kpd || 0),
          exactHits: Number(r.exactHits || 0),
          votesCast,
          friendCode: code,
          isMe,
          isFriend,
        };
      });

      const list = scope === "friends"
        ? enriched.filter((r) => r.isMe || r.isFriend)
        : enriched;

      res.json({
        ok: 1,
        season,
        scope,
        myCode,
        myVoterKey: voter.voterKey,
        myVotesCast: votesByKey.get(voter.voterKey) || 0,
        friendsCount: myFriendKeys.size,
        totalCount: enriched.length,
        rows: list.map((r, i) => ({ ...r, displayRank: scope === "friends" ? i + 1 : r.rank })),
      });
    } catch (err: any) {
      return ctx.fail(res, err?.message || "Ошибка загрузки рейтинга прогнозистов", 500);
    }
  });

  app.post("/api/fan-awards/friends/add", (req: any, res: Response) => {
    try {
      const db = ctx.getDb();
      const store = ensureStore(db);
      const voter = resolveVoterMeta(ctx, req);
      const rawCode = String(req.body?.code || "").trim().toUpperCase();
      const rawTarget = String(req.body?.targetKey || "").trim();

      let targetKey = rawTarget;
      if (!targetKey && rawCode) {
        const normalized = rawCode.startsWith("VRPL-") ? rawCode : `VRPL-${rawCode}`;
        targetKey = String(store.friendCodes[normalized] || "");
      }
      if (!targetKey) return ctx.fail(res, "Код друга не найден. Попросите друга открыть раздел «Симпатии → Прогнозисты».");
      if (targetKey === voter.voterKey || targetKey === voter.actorKey) {
        return ctx.fail(res, "Нельзя добавить самого себя в друзья");
      }

      if (!Array.isArray(store.friends[voter.voterKey])) store.friends[voter.voterKey] = [];
      const arr: string[] = store.friends[voter.voterKey];
      if (!arr.includes(targetKey)) arr.push(targetKey);
      ctx.save();
      res.json({ ok: 1, message: "Друг добавлен в ваш список!", friendsCount: arr.length });
    } catch (err: any) {
      return ctx.fail(res, err?.message || "Ошибка добавления друга", 500);
    }
  });

  app.post("/api/fan-awards/friends/remove", (req: any, res: Response) => {
    try {
      const db = ctx.getDb();
      const store = ensureStore(db);
      const voter = resolveVoterMeta(ctx, req);
      const targetKey = String(req.body?.targetKey || "").trim();
      if (!Array.isArray(store.friends[voter.voterKey])) store.friends[voter.voterKey] = [];
      store.friends[voter.voterKey] = store.friends[voter.voterKey].filter((k: string) => k !== targetKey);
      ctx.save();
      res.json({ ok: 1, message: "Удалено из списка друзей", friendsCount: store.friends[voter.voterKey].length });
    } catch (err: any) {
      return ctx.fail(res, err?.message || "Ошибка удаления друга", 500);
    }
  });

  // ===== ADMIN ENDPOINTS =====
  app.post("/api/admin/fan-awards/toggle-period", ctx.admin, (req: any, res: Response) => {
    try {
      const store = ensureStore(ctx.getDb());
      const { periodType, periodKey, closed } = req.body || {};
      if (!PERIOD_TYPES.includes(periodType) || !periodKey) return ctx.fail(res, "Неверные параметры периода");
      const k = `${periodType}:${periodKey}`;
      if (closed) store.closedPeriods[k] = true;
      else delete store.closedPeriods[k];
      ctx.save();
      res.json({ ok: 1, closed: !!closed, message: closed ? "Голосование закрыто" : "Голосование открыто" });
    } catch (err: any) {
      return ctx.fail(res, err?.message || "Ошибка переключения статуса", 500);
    }
  });

  app.post("/api/admin/fan-awards/publish-winner", ctx.admin, (req: any, res: Response) => {
    try {
      const db = ctx.getDb();
      const store = ensureStore(db);
      const { periodType, periodKey, category } = req.body || {};
      if (!PERIOD_TYPES.includes(periodType) || !CATEGORIES.includes(category) || !periodKey) {
        return ctx.fail(res, "Неверные параметры номинации");
      }
      const allDone = getAllDoneFixtures(db, ctx.seasonFx() || []);
      const periodFixtures = allDone.filter((f) => getPeriodKeyFromDate(f.date, periodType) === periodKey);
      const built = buildCategoryNominees(ctx, store, periodType, periodKey, category, periodFixtures);
      const leader = built.nominees[0];
      if (!leader) return ctx.fail(res, "Нет номинантов в этой категории");

      store.winners = (store.winners as WinnerRecord[]).filter(
        (w) => !(w.periodType === periodType && w.periodKey === periodKey && w.category === category)
      );
      store.winners.unshift({
        periodType,
        periodKey,
        periodLabel: formatPeriodLabel(periodType, periodKey),
        category,
        nomineeId: leader.id,
        title: leader.title,
        subtitle: leader.subtitle,
        teamLogo: leader.teamLogo,
        votes: leader.votes,
        totalVotes: built.totalVotes,
        pct: leader.pct,
        publishedAt: new Date().toISOString(),
      });
      ctx.save();
      res.json({ ok: 1, winner: leader, message: `Победитель опубликован: ${leader.title}` });
    } catch (err: any) {
      return ctx.fail(res, err?.message || "Ошибка публикации победителя", 500);
    }
  });

  app.post("/api/admin/fan-awards/add-nominee", ctx.admin, (req: any, res: Response) => {
    try {
      const store = ensureStore(ctx.getDb());
      const { periodType, periodKey, category, title, subtitle, reason, excerpt, teamId } = req.body || {};
      if (!PERIOD_TYPES.includes(periodType) || !CATEGORIES.includes(category) || !periodKey) {
        return ctx.fail(res, "Неверные параметры номинации");
      }
      const cleanTitle = String(title || "").trim();
      if (!cleanTitle) return ctx.fail(res, "Введите название/имя номинанта");

      const bk = bucketKey(periodType, periodKey, category);
      if (!Array.isArray(store.customNominees[bk])) store.customNominees[bk] = [];
      const item = {
        id: `adm_${ctx.uid()}`,
        title: cleanTitle.slice(0, 120),
        subtitle: String(subtitle || "Выбор редакции").trim().slice(0, 120),
        reason: String(reason || "Добавлено администратором").trim().slice(0, 200),
        excerpt: excerpt ? String(excerpt).trim().slice(0, 260) : undefined,
        teamId: teamId ? String(teamId) : "",
      };
      store.customNominees[bk].push(item);
      ctx.save();
      res.json({ ok: 1, nominee: item, message: "Номинант добавлен" });
    } catch (err: any) {
      return ctx.fail(res, err?.message || "Ошибка добавления номинанта", 500);
    }
  });

  app.post("/api/admin/fan-awards/hide-nominee", ctx.admin, (req: any, res: Response) => {
    try {
      const store = ensureStore(ctx.getDb());
      const { periodType, periodKey, category, nomineeId } = req.body || {};
      if (!PERIOD_TYPES.includes(periodType) || !CATEGORIES.includes(category) || !periodKey || !nomineeId) {
        return ctx.fail(res, "Неверные параметры");
      }
      const bk = bucketKey(periodType, periodKey, category);
      if (String(nomineeId).startsWith("adm_")) {
        store.customNominees[bk] = (store.customNominees[bk] || []).filter((x: any) => x.id !== nomineeId);
      } else {
        if (!Array.isArray(store.hiddenNominees[bk])) store.hiddenNominees[bk] = [];
        if (!store.hiddenNominees[bk].includes(nomineeId)) store.hiddenNominees[bk].push(nomineeId);
      }
      ctx.save();
      res.json({ ok: 1, message: "Номинант скрыт" });
    } catch (err: any) {
      return ctx.fail(res, err?.message || "Ошибка скрытия номинанта", 500);
    }
  });

  app.post("/api/admin/fan-awards/reset-votes", ctx.admin, (req: any, res: Response) => {
    try {
      const store = ensureStore(ctx.getDb());
      const { periodType, periodKey, category } = req.body || {};
      if (!PERIOD_TYPES.includes(periodType) || !periodKey) return ctx.fail(res, "Неверные параметры");
      if (category && CATEGORIES.includes(category)) {
        delete store.votes[bucketKey(periodType, periodKey, category)];
      } else {
        for (const cat of CATEGORIES) delete store.votes[bucketKey(periodType, periodKey, cat)];
      }
      ctx.save();
      res.json({ ok: 1, message: "Голоса сброшены" });
    } catch (err: any) {
      return ctx.fail(res, err?.message || "Ошибка сброса голосов", 500);
    }
  });
}
