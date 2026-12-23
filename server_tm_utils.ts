// @ts-nocheck
// Allowlisted HTTPS fetcher, Wikimedia stadium photos, Transfermarkt HTML parsing, dedup & Cyrillic transliteration
// Extracted from server.ts (37 top-level statements).

import { getClubFanRatingSummary } from "./server_stadium_activities.ts";
import path3 from "path";

export function registerTmUtilsModule(__srvCtx: any) {
  Object.defineProperties(__srvCtx, {
    ALLOWED_TM_HOSTS: { enumerable: true, configurable: true, get: () => ALLOWED_TM_HOSTS },
    ALLOWED_WIKI_API_HOSTS: { enumerable: true, configurable: true, get: () => ALLOWED_WIKI_API_HOSTS },
    ALLOWED_WIKI_MEDIA_HOSTS: { enumerable: true, configurable: true, get: () => ALLOWED_WIKI_MEDIA_HOSTS },
    CONTRACT_TERMINATION_FEE_EUR: { enumerable: true, configurable: true, get: () => CONTRACT_TERMINATION_FEE_EUR },
    STADIUM_PHOTOS_DIR: { enumerable: true, configurable: true, get: () => STADIUM_PHOTOS_DIR },
    TM_BROWSER_HEADERS: { enumerable: true, configurable: true, get: () => TM_BROWSER_HEADERS },
    cleanNation: { enumerable: true, configurable: true, get: () => cleanNation },
    cleanTmPlayerName: { enumerable: true, configurable: true, get: () => cleanTmPlayerName },
    computeCoachRecord: { enumerable: true, configurable: true, get: () => computeCoachRecord },
    decodeHtmlEntities: { enumerable: true, configurable: true, get: () => decodeHtmlEntities },
    dedupTmPlayers: { enumerable: true, configurable: true, get: () => dedupTmPlayers },
    ensureTeamHeadStaff: { enumerable: true, configurable: true, get: () => ensureTeamHeadStaff },
    extractCountryFromTmUrl: { enumerable: true, configurable: true, get: () => extractCountryFromTmUrl },
    extractHtmlBalancedTablesByClass: { enumerable: true, configurable: true, get: () => extractHtmlBalancedTablesByClass },
    extractTopLevelTableRows: { enumerable: true, configurable: true, get: () => extractTopLevelTableRows },
    fetchAllowlistedBytes: { enumerable: true, configurable: true, get: () => fetchAllowlistedBytes },
    findCoachMemberById: { enumerable: true, configurable: true, get: () => findCoachMemberById },
    findPlayerByNameFlexible: { enumerable: true, configurable: true, get: () => findPlayerByNameFlexible },
    isKnownCountryName: { enumerable: true, configurable: true, get: () => isKnownCountryName },
    isPlausibleBirthDateStr: { enumerable: true, configurable: true, get: () => isPlausibleBirthDateStr },
    isTmNoiseLine: { enumerable: true, configurable: true, get: () => isTmNoiseLine },
    isTmPositionText: { enumerable: true, configurable: true, get: () => isTmPositionText },
    normalizeBirthDateStr: { enumerable: true, configurable: true, get: () => normalizeBirthDateStr },
    normalizeTmCountry: { enumerable: true, configurable: true, get: () => normalizeTmCountry },
    queryWikiPageImages: { enumerable: true, configurable: true, get: () => queryWikiPageImages },
    setClubAdminFanPoints: { enumerable: true, configurable: true, get: () => setClubAdminFanPoints },
    stripTagsText: { enumerable: true, configurable: true, get: () => stripTagsText },
    tmFirstNamesCompatible: { enumerable: true, configurable: true, get: () => tmFirstNamesCompatible },
    tmInitialSurnameInfo: { enumerable: true, configurable: true, get: () => tmInitialSurnameInfo },
    tmTokenSortKey: { enumerable: true, configurable: true, get: () => tmTokenSortKey },
    transliterateLatinNameToRu: { enumerable: true, configurable: true, get: () => transliterateLatinNameToRu },
    validateExternalHttpsUrl: { enumerable: true, configurable: true, get: () => validateExternalHttpsUrl },
  });

const STADIUM_PHOTOS_DIR = path3.join(__srvCtx.DATA_DIR, "stadiums");

const ALLOWED_TM_HOSTS = new Set([
  "transfermarkt.world", "www.transfermarkt.world",
  "transfermarkt.ru", "www.transfermarkt.ru",
  "transfermarkt.com", "www.transfermarkt.com",
  "transfermarkt.de", "www.transfermarkt.de",
  "transfermarkt.co.uk", "www.transfermarkt.co.uk",
  "transfermarkt.es", "www.transfermarkt.es",
  "transfermarkt.fr", "www.transfermarkt.fr",
  "transfermarkt.it", "www.transfermarkt.it",
  "transfermarkt.pt", "www.transfermarkt.pt",
  "transfermarkt.nl", "www.transfermarkt.nl",
  "transfermarkt.com.tr", "www.transfermarkt.com.tr"
]);

const ALLOWED_WIKI_API_HOSTS = new Set([
  "ru.wikipedia.org",
  "en.wikipedia.org",
  "commons.wikimedia.org"
]);

const ALLOWED_WIKI_MEDIA_HOSTS = new Set([
  "upload.wikimedia.org"
]);

function validateExternalHttpsUrl(raw: string, allowedHosts: Set<string>): URL | null {
  try {
    const u = new URL(String(raw || "").trim());
    if (u.protocol !== "https:") return null;
    if (u.username || u.password) return null;
    if (u.port && u.port !== "443") return null;
    const host = u.hostname.toLowerCase();
    if (!allowedHosts.has(host)) return null;
    return u;
  } catch {
    return null;
  }
}

async function fetchAllowlistedBytes(
  rawUrl: string,
  allowedHosts: Set<string>,
  headers: Record<string, string>,
  maxBytes: number,
  timeoutMs = 10000
): Promise<{ status: number; contentType: string; buf: Buffer; finalUrl: string } | null> {
  let cur = validateExternalHttpsUrl(rawUrl, allowedHosts);
  if (!cur) return null;
  for (let hop = 0; hop < 4; hop++) {
    const resp = await fetch(cur.toString(), {
      method: "GET",
      headers,
      redirect: "manual",
      signal: AbortSignal.timeout(timeoutMs)
    });
    if (resp.status >= 300 && resp.status < 400) {
      const loc = resp.headers.get("location");
      if (!loc) return null;
      const nextUrl = validateExternalHttpsUrl(new URL(loc, cur).toString(), allowedHosts);
      if (!nextUrl) return null;
      cur = nextUrl;
      continue;
    }
    const contentLen = Number(resp.headers.get("content-length") || 0);
    if (contentLen > maxBytes) return null;
    const ab = await resp.arrayBuffer();
    if (ab.byteLength > maxBytes) return null;
    return {
      status: resp.status,
      contentType: String(resp.headers.get("content-type") || "").toLowerCase(),
      buf: Buffer.from(ab),
      finalUrl: cur.toString()
    };
  }
  return null;
}

async function queryWikiPageImages(host: string, query: string): Promise<Array<{ url: string; thumbUrl: string; title: string; width: number; height: number; source: string }>> {
  const cleanQ = String(query || "").trim();
  if (!cleanQ) return [];
  const apiUrl = `https://${host}/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(cleanQ)}&gsrlimit=5&prop=pageimages&piprop=original|thumbnail&pithumbsize=1280&format=json&origin=*`;
  const fetched = await fetchAllowlistedBytes(
    apiUrl,
    ALLOWED_WIKI_API_HOSTS,
    { "User-Agent": "RPLFootballSim/1.0 (https://localhost; stadium-photo-lookup)", "Accept": "application/json" },
    1024 * 1024,
    8000
  ).catch(() => null);
  if (!fetched || fetched.status !== 200) return [];
  try {
    const data = JSON.parse(fetched.buf.toString("utf8"));
    const pages = Object.values(data?.query?.pages || {}) as any[];
    pages.sort((a, b) => Number(a?.index ?? 99) - Number(b?.index ?? 99));
    const out: Array<{ url: string; thumbUrl: string; title: string; width: number; height: number; source: string }> = [];
    for (const pg of pages) {
      const origUrl = String(pg?.original?.source || "").trim();
      const thumbUrl = String(pg?.thumbnail?.source || origUrl || "").trim();
      const pickUrl = origUrl || thumbUrl;
      if (!pickUrl) continue;
      if (!validateExternalHttpsUrl(pickUrl, ALLOWED_WIKI_MEDIA_HOSTS)) continue;
      if (__srvCtx.isBadStadiumImageName(pickUrl, String(pg?.title || ""))) continue;
      const w = Number(pg?.original?.width || pg?.thumbnail?.width || 0);
      const h = Number(pg?.original?.height || pg?.thumbnail?.height || 0);
      if ((w && w < 450) || (h && h < 220)) continue;
      if (w && h && h > w * 1.15) continue;
      out.push({
        url: pickUrl,
        thumbUrl: (thumbUrl && validateExternalHttpsUrl(thumbUrl, ALLOWED_WIKI_MEDIA_HOSTS)) ? thumbUrl : pickUrl,
        title: String(pg?.title || ""),
        width: w,
        height: h,
        source: host
      });
    }
    return out;
  } catch {
    return [];
  }
}

function cleanNation(v) {
  const t = String(v ?? "").replace(/[<>]/g, "").trim().slice(0, 40);
  if (!t) return "";
  const k = t.toLowerCase();
  if (k === "\u0440\u0444" || k === "russia" || k === "\u0440\u043E\u0441\u0441\u0438\u0439\u0441\u043A\u0430\u044F \u0444\u0435\u0434\u0435\u0440\u0430\u0446\u0438\u044F") return "\u0420\u043E\u0441\u0441\u0438\u044F";
  return t.charAt(0).toUpperCase() + t.slice(1);
}

const CONTRACT_TERMINATION_FEE_EUR = 100_000;

function ensureTeamHeadStaff(tid: string) {
  const t = __srvCtx.team(tid);
  if (!t || t.coachVacant) return null;
  if (!Array.isArray(__srvCtx.db.staff)) __srvCtx.db.staff = [];
  const existing = __srvCtx.db.staff.find((s: any) => s.teamId === tid && s.role === "head");
  if (existing) return existing;
  if (__srvCtx.db.settings?.noAutoStaff && !(__srvCtx.db.coaches && !Array.isArray(__srvCtx.db.coaches) && __srvCtx.db.coaches[tid])) return null;
  const cur = __srvCtx.getCoachForTeam(tid);
  if (!cur || !cur.name || String(cur.id || "").startsWith("none_")) return null;
  const member = {
    id: `staff_${tid}_head`,
    teamId: tid,
    teamName: t.name,
    name: cur.name,
    role: "head",
    roleTitle: __srvCtx.STAFF_ROLES.head?.title || "Главный тренер",
    specialty: cur.tactic || cur.styleTitle || "",
    bio: cur.styleDesc || "",
    age: Number(cur.age) > 0 ? Number(cur.age) : void 0,
    nationality: cur.nationality || "",
    style: cur.style || "",
    styleTitle: cur.styleTitle || cur.tactic || "",
    favoriteFormation: cur.favoriteFormation || cur.formation || "",
    reputation: Number(cur.reputation) > 0 ? Number(cur.reputation) : void 0,
    temperament: cur.temperament || "",
    quote: cur.quote || "",
    pending: false
  };
  if (!__srvCtx.db.staff.some((s: any) => s.id === member.id)) {
    __srvCtx.db.staff.push(member);
  }
  return __srvCtx.db.staff.find((s: any) => s.teamId === tid && s.role === "head") || member;
}

function findCoachMemberById(id: string) {
  const cleanId = String(id || "").trim();
  if (!cleanId) return null;
  let m = (__srvCtx.db.staff || []).find((x: any) => x.id === cleanId) || null;
  if (m) return m;
  if (cleanId.startsWith("coach_team_")) {
    return ensureTeamHeadStaff(cleanId.slice(11));
  }
  return null;
}

function computeCoachRecord(member: any, includeMatches = false) {
  const curS = __srvCtx.S();
  const mkBucket = () => ({
    games: 0,
    wins: 0,
    draws: 0,
    losses: 0,
    points: 0,
    gf: 0,
    ga: 0,
    gd: 0,
    cleanSheets: 0,
    ppg: 0,
    winRate: 0
  });
  const season = mkBucket();
  const allTime = mkBucket();
  const byCompMap = new Map<string, any>();
  const recentMatches: any[] = [];
  if (!member) {
    return { season, allTime, byComp: [], recentMatches, leagueStanding: null };
  }
  const mId = member.id;
  const mNameNorm = __srvCtx.norm(member.name || "");
  const appointedDate = member.appointedAt ? String(member.appointedAt).slice(0, 10) : "";

  const doneFixtures = [...(__srvCtx.db.fixtures || [])]
    .filter((f: any) => f && f.status === "done" && !f.err)
    .sort((a: any, b: any) => String(b.date || "").localeCompare(String(a.date || "")) || String(b.time || "").localeCompare(String(a.time || "")));

  for (const f of doneFixtures) {
    const mObj = __srvCtx.getMatch(f.id);
    let matchedSide: "home" | "away" | null = null;
    for (const side of ["home", "away"] as const) {
      const ctxCoach = mObj?.ctx?.coaches?.[side]?.coach;
      const ctxStaffList = Array.isArray(mObj?.ctx?.coaches?.[side]?.staff) ? mObj.ctx.coaches[side].staff : [];
      if (ctxCoach) {
        if ((ctxCoach.id && ctxCoach.id === mId) || (mNameNorm && __srvCtx.norm(ctxCoach.name || "") === mNameNorm && (f[side] === member.teamId || f[side] === member.formerTeamId))) {
          matchedSide = side;
          break;
        }
      }
      if (ctxStaffList.some((st: any) => st?.id === mId || (mNameNorm && __srvCtx.norm(st?.name || "") === mNameNorm && f[side] === member.teamId))) {
        matchedSide = side;
        break;
      }
      if (!ctxCoach && member.teamId && f[side] === member.teamId) {
        if (!appointedDate || !f.date || String(f.date) >= appointedDate) {
          matchedSide = side;
          break;
        }
      }
    }
    if (!matchedSide) continue;
    const hg = typeof f.hg === "number" ? f.hg : (typeof f.homeScore === "number" ? f.homeScore : Number(f.st?.teams?.home?.g || 0));
    const ag = typeof f.ag === "number" ? f.ag : (typeof f.awayScore === "number" ? f.awayScore : Number(f.st?.teams?.away?.g || 0));
    const gf = matchedSide === "home" ? hg : ag;
    const ga = matchedSide === "home" ? ag : hg;
    const win = gf > ga ? 1 : 0;
    const draw = gf === ga ? 1 : 0;
    const loss = gf < ga ? 1 : 0;
    const cs = ga === 0 ? 1 : 0;

    const apply = (b: any) => {
      b.games += 1;
      b.wins += win;
      b.draws += draw;
      b.losses += loss;
      b.points += win * 3 + draw;
      b.gf += gf;
      b.ga += ga;
      b.gd = b.gf - b.ga;
      b.cleanSheets += cs;
    };
    apply(allTime);

    if ((f.season || curS) === curS) {
      apply(season);
      if (includeMatches) {
        const compId = String(f.comp || "other");
        if (!byCompMap.has(compId)) {
          byCompMap.set(compId, {
            comp: compId,
            compName: __srvCtx.compOf(compId)?.name || (compId === "friendly" ? "Товарищеские матчи" : compId.toUpperCase()),
            ...mkBucket()
          });
        }
        apply(byCompMap.get(compId));
        if (recentMatches.length < 25) {
          recentMatches.push({
            fid: f.id,
            date: f.date || "",
            comp: compId,
            compName: __srvCtx.compOf(compId)?.name || (compId === "friendly" ? "Товарищеские матчи" : compId.toUpperCase()),
            label: f.label || (f.round ? `${f.round} тур` : ""),
            homeId: f.home,
            awayId: f.away,
            homeName: __srvCtx.tn(f.home),
            awayName: __srvCtx.tn(f.away),
            hg,
            ag,
            side: matchedSide,
            result: win ? "W" : draw ? "D" : "L"
          });
        }
      }
    }
  }

  const finalize = (b: any) => {
    b.ppg = b.games > 0 ? +(b.points / b.games).toFixed(2) : 0;
    b.winRate = b.games > 0 ? Math.round((b.wins * 100) / b.games) : 0;
    return b;
  };
  finalize(season);
  finalize(allTime);
  const byComp = includeMatches ? Array.from(byCompMap.values()).map(finalize).sort((a, b) => b.games - a.games) : [];

  let leagueStanding: any = null;
  if (member.teamId) {
    const curTm = __srvCtx.team(member.teamId);
    if (curTm?.comp && __srvCtx.compOf(curTm.comp)?.type === "league") {
      try {
        const rows = __srvCtx.table(curTm.comp);
        const r = rows.find((x: any) => x.id === curTm.id);
        if (r) {
          leagueStanding = {
            comp: curTm.comp,
            compName: __srvCtx.compOf(curTm.comp)?.name || curTm.comp,
            pos: r.pos,
            played: r.p,
            pts: r.pts,
            wins: r.w,
            draws: r.d,
            losses: r.l,
            gf: r.gf,
            ga: r.ga
          };
        }
      } catch {
      }
    }
  }
  return { season, allTime, byComp, recentMatches, leagueStanding };
}

function setClubAdminFanPoints(tid: string, targetFanRaw: number) {
  const targetFan = Math.max(10, Math.min(100, Math.round(targetFanRaw)));
  if (!__srvCtx.db.clubFanRatings || typeof __srvCtx.db.clubFanRatings !== "object") __srvCtx.db.clubFanRatings = {};
  if (!__srvCtx.db.clubFanRatings[tid] || typeof __srvCtx.db.clubFanRatings[tid] !== "object") {
    getClubFanRatingSummary(__srvCtx.getStadiumActCtx(), tid);
  }
  const rec = __srvCtx.db.clubFanRatings[tid];
  if (rec) {
    rec.adminFanOffset = 0;
    getClubFanRatingSummary(__srvCtx.getStadiumActCtx(), tid);
    const basePts = Number(__srvCtx.db.clubFanRatings[tid]?.fanPoints ?? 35);
    __srvCtx.db.clubFanRatings[tid].adminFanOffset = +(targetFan - basePts).toFixed(1);
    getClubFanRatingSummary(__srvCtx.getStadiumActCtx(), tid);
  }
}

function decodeHtmlEntities(str: string): string {
  return String(str || "")
    .replace(/&#(\d+);/g, (_m, n) => String.fromCharCode(Number(n)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_m, h) => String.fromCharCode(parseInt(h, 16)))
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#039;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&auml;/g, "ä").replace(/&ouml;/g, "ö").replace(/&uuml;/g, "ü")
    .replace(/&Auml;/g, "Ä").replace(/&Ouml;/g, "Ö").replace(/&Uuml;/g, "Ü")
    .replace(/&eacute;/g, "é").replace(/&egrave;/g, "è").replace(/&aacute;/g, "á")
    .replace(/&iacute;/g, "í").replace(/&oacute;/g, "ó").replace(/&uacute;/g, "ú")
    .replace(/&ntilde;/g, "ñ").replace(/&ccedil;/g, "ç").replace(/&szlig;/g, "ß")
    .replace(/\s+/g, " ")
    .trim();
}

function stripTagsText(html: string): string {
  return decodeHtmlEntities(String(html || "").replace(/<[^>]+>/g, " "));
}

const TM_MONTH_MAP: Record<string, number> = {
  // Russian (genitive, nominative, short)
  "янв": 1, "январ": 1, "фев": 2, "феврал": 2, "мар": 3, "март": 3, "апр": 4, "апрел": 4,
  "май": 5, "мая": 5, "мае": 5, "июн": 6, "июня": 6, "июне": 6, "июл": 7, "июля": 7, "июле": 7,
  "авг": 8, "август": 8, "сен": 9, "сент": 9, "сентябр": 9, "окт": 10, "октябр": 10,
  "ноя": 11, "нояб": 11, "ноябр": 11, "дек": 12, "декабр": 12,
  // English
  "jan": 1, "january": 1, "feb": 2, "february": 2, "mar": 3, "march": 3, "apr": 4, "april": 4,
  "may": 5, "jun": 6, "june": 6, "jul": 7, "july": 7, "aug": 8, "august": 8,
  "sep": 9, "sept": 9, "september": 9, "oct": 10, "october": 10, "nov": 11, "november": 11, "dec": 12, "december": 12,
  // German
  "januar": 1, "jänner": 1, "februar": 2, "märz": 3, "maerz": 3, "mrz": 3, "juni": 6, "juli": 7,
  "okt": 10, "oktober": 10, "dez": 12, "dezember": 12
};

function resolveTmMonth(rawMonth: string): number | null {
  const k = String(rawMonth || "").toLowerCase().replace(/[.\s]+/g, "").trim();
  if (!k) return null;
  if (TM_MONTH_MAP[k]) return TM_MONTH_MAP[k];
  for (const [prefix, num] of Object.entries(TM_MONTH_MAP)) {
    if (k.startsWith(prefix) || prefix.startsWith(k)) {
      if (k.length >= 3) return num;
    }
  }
  return null;
}

function fmtIsoYmd(y: number, m: number, d: number): string {
  if (!Number.isFinite(y) || !Number.isFinite(m) || !Number.isFinite(d)) return "";
  if (y < 1940 || y > 2035 || m < 1 || m > 12 || d < 1 || d > 31) return "";
  return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

function isPlausibleBirthDateStr(raw: string): boolean {
  const m = String(raw || "").trim().match(/^(\d{4})(?:-(\d{2})-(\d{2}))?$/);
  if (!m) return false;
  const yr = Number(m[1]);
  return yr >= 1965 && yr <= 2014;
}

function normalizeBirthDateStr(raw: string): string {
  const s = decodeHtmlEntities(String(raw || "")).replace(/\u00A0/g, " ").trim();
  if (!s) return "";
  const isoM = s.match(/\b(\d{4})[-./](\d{1,2})[-./](\d{1,2})\b/);
  if (isoM) {
    const out = fmtIsoYmd(Number(isoM[1]), Number(isoM[2]), Number(isoM[3]));
    if (out) return out;
  }
  const dmY = s.match(/\b(\d{1,2})[./-](\d{1,2})[./-](\d{4})\b/);
  if (dmY) {
    const out = fmtIsoYmd(Number(dmY[3]), Number(dmY[2]), Number(dmY[1]));
    if (out) return out;
  }
  // Named month: "11 июня 1997 г.", "11 июн. 1997", "11. Juni 1997", "11 Jun 1997"
  const dMonY = s.match(/\b(\d{1,2})\.?\s+([A-Za-zА-Яа-яЁёäöüÄÖÜß]+)\.?\s*,?\s*(\d{4})(?:\s*г\.?)?/i);
  if (dMonY) {
    const mon = resolveTmMonth(dMonY[2]);
    if (mon) {
      const out = fmtIsoYmd(Number(dMonY[3]), mon, Number(dMonY[1]));
      if (out) return out;
    }
  }
  // Named month: "Jun 11, 1997", "June 11, 1997", "июня 11, 1997"
  const monDY = s.match(/\b([A-Za-zА-Яа-яЁёäöüÄÖÜß]+)\.?\s+(\d{1,2})\s*,?\s*(\d{4})\b/i);
  if (monDY) {
    const mon = resolveTmMonth(monDY[1]);
    if (mon) {
      const out = fmtIsoYmd(Number(monDY[3]), mon, Number(monDY[2]));
      if (out) return out;
    }
  }
  // 2-digit year: "11.06.97" or "11/06/97"
  const dmShortY = s.match(/\b(\d{1,2})[./](\d{1,2})[./](\d{2})\b(?!\s*(?:млн|тыс|€|\$))/i);
  if (dmShortY) {
    const yy = Number(dmShortY[3]);
    const fullY = yy >= 40 ? 1900 + yy : 2000 + yy;
    const out = fmtIsoYmd(fullY, Number(dmShortY[2]), Number(dmShortY[1]));
    if (out) return out;
  }
  const yr = s.match(/\b(19\d\d|20[0-2]\d)\b/);
  return yr ? yr[1] : "";
}

function cleanTmPlayerName(raw: string): string {
  let s = String(raw || "")
    .replace(/\u00A0/g, " ")
    .replace(/\[[^\]]*\]/g, " ")
    .replace(/\((?:к|c|cap|captain|аренда|loan|травма|injured)\)/gi, " ")
    .replace(/^#?\d{1,2}[.)\s]+/, "")
    .replace(/\s+\d+[.,]\d+\s*(?:млн|тыс|m|k|€|\$).*$/i, "")
    .replace(/\s+/g, " ")
    .trim();
  if (!s) return "";
  // Collapse exact full-string duplicate: "Унаи Симон Унаи Симон" -> "Унаи Симон"
  const words = s.split(" ").filter(Boolean);
  if (words.length >= 2 && words.length % 2 === 0) {
    const half = words.length / 2;
    const left = words.slice(0, half).join(" ");
    const right = words.slice(half).join(" ");
    if (__srvCtx.norm(left) === __srvCtx.norm(right)) {
      s = left;
    } else {
      // Collapse full name + abbreviated mobile duplicate ("Унаи Симон У. Симон" or "У. Симон Унаи Симон")
      const lWords = left.split(" ");
      const rWords = right.split(" ");
      if (lWords.length >= 2 && rWords.length >= 2 && __srvCtx.norm(lWords[lWords.length - 1]) === __srvCtx.norm(rWords[rWords.length - 1])) {
        const lFirst = lWords[0].replace(/\.$/, "");
        const rFirst = rWords[0].replace(/\.$/, "");
        if (lFirst.length === 1 && rFirst.length > 1 && __srvCtx.norm(rFirst).startsWith(__srvCtx.norm(lFirst))) {
          s = right;
        } else if (rFirst.length === 1 && lFirst.length > 1 && __srvCtx.norm(lFirst).startsWith(__srvCtx.norm(rFirst))) {
          s = left;
        }
      }
    }
  }
  // Collapse consecutive identical words ("Дани Дани Карвахаль" -> "Дани Карвахаль")
  const dedupWords: string[] = [];
  for (const w of s.split(" ").filter(Boolean)) {
    if (!dedupWords.length || __srvCtx.norm(dedupWords[dedupWords.length - 1]) !== __srvCtx.norm(w)) {
      dedupWords.push(w);
    }
  }
  return dedupWords.join(" ").trim();
}

function tmTokenSortKey(name: string): string {
  const toks = __srvCtx.norm(name).split(/\s+/).filter(Boolean);
  if (toks.length <= 1) return toks.join(" ");
  return toks.slice().sort().join(" ");
}

function tmInitialSurnameInfo(name: string): { initial: string; surname: string; isAbbrev: boolean } | null {
  const rawToks = String(name || "").trim().split(/\s+/).filter(Boolean);
  const toks = __srvCtx.norm(name).split(/\s+/).filter(Boolean);
  if (toks.length < 2) return null;
  const firstRaw = rawToks[0].replace(/\.$/, "");
  const isAbbrev = firstRaw.length === 1;
  return {
    initial: toks[0].slice(0, 1),
    surname: toks[toks.length - 1],
    isAbbrev
  };
}

function tmFirstNamesCompatible(nameA: string, nameB: string, sharedLastTok: string): boolean {
  const toksA = __srvCtx.norm(nameA).split(/\s+/).filter(Boolean).filter((t) => t !== sharedLastTok);
  const toksB = __srvCtx.norm(nameB).split(/\s+/).filter(Boolean).filter((t) => t !== sharedLastTok);
  if (!toksA.length || !toksB.length) return true;
  const fA = toksA[0];
  const fB = toksB[0];
  if (fA === fB) return true;
  if ((fA.length === 1 && fB.startsWith(fA)) || (fB.length === 1 && fA.startsWith(fB))) return true;
  if (Math.min(fA.length, fB.length) >= 3 && (fA.startsWith(fB) || fB.startsWith(fA))) return true;
  return false;
}

function findPlayerByNameFlexible(
  name: string,
  opts?: { foreignTeamId?: string | null; born?: string; nonForeignOnly?: boolean }
) {
  const clean = cleanTmPlayerName(name);
  if (!clean) return null;
  const kExact = __srvCtx.norm(clean);
  const kSorted = tmTokenSortKey(clean);
  const born = String(opts?.born || "").trim();
  const toks = kExact.split(/\s+/).filter(Boolean);
  const lastTok = toks.length >= 2 ? toks[toks.length - 1] : "";

  const pool = (__srvCtx.db.players || []).filter((pl: any) => {
    if (!pl || !pl.name) return false;
    if (opts?.foreignTeamId) return pl.teamId === opts.foreignTeamId;
    if (opts?.nonForeignOnly) return !pl.foreignNational;
    return !pl.foreignNational;
  });

  const exactHit = pool.find((pl: any) => __srvCtx.norm(pl.name) === kExact);
  if (exactHit) return exactHit;

  if (kSorted) {
    const sortedHit = pool.find((pl: any) => tmTokenSortKey(pl.name) === kSorted);
    if (sortedHit) return sortedHit;
  }

  if (born && /^\d{4}-\d{2}-\d{2}$/.test(born) && lastTok.length >= 3) {
    const bornHits = pool.filter((pl: any) => String(pl.born || "").trim() === born);
    const sameLast = bornHits.find((pl: any) => {
      const pToks = __srvCtx.norm(pl.name).split(/\s+/).filter(Boolean);
      return pToks.includes(lastTok) && tmFirstNamesCompatible(clean, pl.name, lastTok);
    });
    if (sameLast) return sameLast;
  }
  return null;
}

function dedupTmPlayers<T extends {
  number?: number | null;
  name: string;
  pos?: string;
  altPositions?: string[];
  born?: string;
  nation?: string;
  style?: string;
  character?: string;
  stats2y?: string;
  form?: string;
}>(items: T[]): T[] {
  const out: T[] = [];
  const exactMap = new Map<string, number>();
  const sortedMap = new Map<string, number>();
  const bornNumMap = new Map<string, number>();
  const bornLastMap = new Map<string, number[]>();

  const mergeEntry = (idx: number, inc: T) => {
    const cur = out[idx];
    const curInfo = tmInitialSurnameInfo(cur.name);
    const incInfo = tmInitialSurnameInfo(inc.name);
    // Prefer non-abbreviated / longer cleaner name
    if ((curInfo?.isAbbrev && !incInfo?.isAbbrev) || (!incInfo?.isAbbrev && inc.name.length > cur.name.length && __srvCtx.norm(inc.name) !== __srvCtx.norm(cur.name))) {
      cur.name = inc.name;
    }
    if (cur.number == null && inc.number != null) cur.number = inc.number;
    if (!cur.born && inc.born) cur.born = inc.born;
    if (!cur.nation && inc.nation) cur.nation = inc.nation;
    if ((!cur.pos || cur.pos === "ЦП") && inc.pos && inc.pos !== "ЦП") cur.pos = inc.pos;
    if ((!cur.altPositions || !cur.altPositions.length) && inc.altPositions?.length) cur.altPositions = inc.altPositions;
    if (!cur.style && inc.style) cur.style = inc.style;
    if (!cur.character && inc.character) cur.character = inc.character;
    if (!cur.stats2y && inc.stats2y) cur.stats2y = inc.stats2y;
    if (!cur.form && inc.form) cur.form = inc.form;
  };

  for (const rawItem of items) {
    const cleanName = cleanTmPlayerName(rawItem?.name || "");
    if (!cleanName || cleanName.length < 2) continue;
    const item: T = { ...rawItem, name: cleanName };
    const kExact = __srvCtx.norm(cleanName);
    const kSorted = tmTokenSortKey(cleanName);
    const born = String(item.born || "").trim();
    const num = item.number ?? null;
    const toks = kExact.split(/\s+/).filter(Boolean);
    const lastTok = toks.length >= 2 ? toks[toks.length - 1] : "";

    let hitIdx: number | undefined = exactMap.get(kExact);
    if (hitIdx === undefined && kSorted) hitIdx = sortedMap.get(kSorted);
    if (hitIdx === undefined && born && /^\d{4}-\d{2}-\d{2}$/.test(born) && num !== null) {
      hitIdx = bornNumMap.get(`${born}#${num}`);
    }
    if (hitIdx === undefined && born && /^\d{4}-\d{2}-\d{2}$/.test(born) && lastTok.length >= 3) {
      const cands = bornLastMap.get(`${born}|${lastTok}`) || [];
      hitIdx = cands.find((ci) => tmFirstNamesCompatible(cleanName, out[ci].name, lastTok));
    }
    // Check unambiguous initial+surname duplicate (e.g. "У. Симон" vs "Унаи Симон")
    if (hitIdx === undefined) {
      const info = tmInitialSurnameInfo(cleanName);
      if (info && info.surname.length >= 3) {
        const matches: number[] = [];
        for (let j = 0; j < out.length; j++) {
          const exInfo = tmInitialSurnameInfo(out[j].name);
          if (!exInfo) continue;
          if (exInfo.surname === info.surname && exInfo.initial === info.initial) {
            if (info.isAbbrev || exInfo.isAbbrev) {
              if (!born || !out[j].born || born === out[j].born) {
                matches.push(j);
              }
            }
          }
        }
        if (matches.length === 1) hitIdx = matches[0];
      }
    }

    if (hitIdx !== undefined) {
      mergeEntry(hitIdx, item);
      const merged = out[hitIdx];
      exactMap.set(__srvCtx.norm(merged.name), hitIdx);
      const ms = tmTokenSortKey(merged.name);
      if (ms) sortedMap.set(ms, hitIdx);
      continue;
    }

    const newIdx = out.length;
    out.push(item);
    exactMap.set(kExact, newIdx);
    if (kSorted) sortedMap.set(kSorted, newIdx);
    if (born && /^\d{4}-\d{2}-\d{2}$/.test(born)) {
      if (num !== null) bornNumMap.set(`${born}#${num}`, newIdx);
      if (lastTok.length >= 3) {
        const bk = `${born}|${lastTok}`;
        const arr = bornLastMap.get(bk) || [];
        arr.push(newIdx);
        bornLastMap.set(bk, arr);
      }
    }
  }
  return out;
}

function extractHtmlBalancedTablesByClass(html: string, classRe: RegExp): string[] {
  const results: string[] = [];
  const openTagRe = /<table\b([^>]*)>/gi;
  let m: RegExpExecArray | null;
  let searchAfter = 0;
  while ((m = openTagRe.exec(html)) !== null) {
    if (m.index < searchAfter) continue;
    const attrs = m[1] || "";
    const classM = attrs.match(/\bclass\s*=\s*["']([^"']*)["']/i);
    if (!classM || !classRe.test(classM[1])) continue;
    const startIdx = m.index;
    let depth = 1;
    const tagRe = /<\/?table\b[^>]*>/gi;
    tagRe.lastIndex = openTagRe.lastIndex;
    let tm: RegExpExecArray | null;
    let endIdx = -1;
    while ((tm = tagRe.exec(html)) !== null) {
      if (tm[0].startsWith("</") || tm[0].startsWith("</".toUpperCase())) {
        depth--;
        if (depth === 0) {
          endIdx = tagRe.lastIndex;
          break;
        }
      } else {
        depth++;
      }
    }
    if (endIdx > startIdx) {
      results.push(html.slice(startIdx, endIdx));
      searchAfter = endIdx;
      openTagRe.lastIndex = endIdx;
    }
  }
  return results;
}

function extractTopLevelTableRows(tableHtml: string): string[] {
  const rows: string[] = [];
  let tableDepth = 0;
  let trStart = -1;
  let trTableDepth = 0;
  const tokRe = /<\/?(?:table|tr)\b[^>]*>/gi;
  let m: RegExpExecArray | null;
  while ((m = tokRe.exec(tableHtml)) !== null) {
    const tag = m[0].toLowerCase();
    if (tag.startsWith("<table")) {
      tableDepth++;
    } else if (tag.startsWith("</table")) {
      tableDepth = Math.max(0, tableDepth - 1);
    } else if (tag.startsWith("<tr")) {
      // Top-level rows inside the outer <table> (tableDepth === 1)
      if (tableDepth <= 1 && trStart === -1) {
        trStart = m.index;
        trTableDepth = tableDepth;
      }
    } else if (tag.startsWith("</tr")) {
      if (trStart !== -1 && tableDepth === trTableDepth) {
        rows.push(tableHtml.slice(trStart, tokRe.lastIndex));
        trStart = -1;
      }
    }
  }
  return rows;
}

const TM_COUNTRY_RU_MAP: Record<string, string> = {
  "russia": "Россия", "russland": "Россия", "rusia": "Россия", "russie": "Россия", "россия": "Россия", "рф": "Россия",
  "spain": "Испания", "spanien": "Испания", "espana": "Испания", "espagne": "Испания", "spagna": "Испания", "испания": "Испания",
  "france": "Франция", "frankreich": "Франция", "francia": "Франция", "франция": "Франция",
  "germany": "Германия", "deutschland": "Германия", "alemania": "Германия", "allemagne": "Германия", "germania": "Германия", "германия": "Германия",
  "england": "Англия", "inglaterra": "Англия", "angleterre": "Англия", "inghilterra": "Англия", "англия": "Англия",
  "united kingdom": "Великобритания", "great britain": "Великобритания", "великобритания": "Великобритания",
  "italy": "Италия", "italien": "Италия", "italia": "Италия", "italie": "Италия", "италия": "Италия",
  "portugal": "Португалия", "португалия": "Португалия",
  "netherlands": "Нидерланды", "niederlande": "Нидерланды", "holland": "Нидерланды", "paises bajos": "Нидерланды", "pays bas": "Нидерланды", "нидерланды": "Нидерланды", "голландия": "Нидерланды",
  "brazil": "Бразилия", "brasilien": "Бразилия", "brasil": "Бразилия", "bresil": "Бразилия", "бразилия": "Бразилия",
  "argentina": "Аргентина", "argentinien": "Аргентина", "argentine": "Аргентина", "аргентина": "Аргентина",
  "belgium": "Бельгия", "belgien": "Бельгия", "belgique": "Бельгия", "belgica": "Бельгия", "бельгия": "Бельгия",
  "croatia": "Хорватия", "kroatien": "Хорватия", "croacia": "Хорватия", "croatie": "Хорватия", "хорватия": "Хорватия",
  "serbia": "Сербия", "serbien": "Сербия", "serbie": "Сербия", "сербия": "Сербия",
  "belarus": "Беларусь", "weissrussland": "Беларусь", "bielorrusia": "Беларусь", "беларусь": "Беларусь", "белоруссия": "Беларусь",
  "kazakhstan": "Казахстан", "kasachstan": "Казахстан", "казахстан": "Казахстан",
  "armenia": "Армения", "armenien": "Армения", "армения": "Армения",
  "georgia": "Грузия", "georgien": "Грузия", "грузия": "Грузия",
  "azerbaijan": "Азербайджан", "aserbaidschan": "Азербайджан", "азербайджан": "Азербайджан",
  "uzbekistan": "Узбекистан", "usbekistan": "Узбекистан", "узбекистан": "Узбекистан",
  "kyrgyzstan": "Киргизия", "kirgisistan": "Киргизия", "киргизия": "Киргизия", "кыргызстан": "Киргизия",
  "tajikistan": "Таджикистан", "tadschikistan": "Таджикистан", "таджикистан": "Таджикистан",
  "turkmenistan": "Туркменистан", "туркменистан": "Туркменистан", "туркмения": "Туркменистан",
  "moldova": "Молдова", "moldawien": "Молдова", "молдова": "Молдова", "молдавия": "Молдова",
  "ukraine": "Украина", "ucrania": "Украина", "украина": "Украина",
  "colombia": "Колумбия", "kolumbien": "Колумбия", "colombie": "Колумбия", "колумбия": "Колумбия",
  "uruguay": "Уругвай", "уругвай": "Уругвай",
  "chile": "Чили", "чили": "Чили",
  "ecuador": "Эквадор", "эквадор": "Эквадор",
  "paraguay": "Парагвай", "парагвай": "Парагвай",
  "venezuela": "Венесуэла", "венесуэла": "Венесуэла",
  "mexico": "Мексика", "mexiko": "Мексика", "мексика": "Мексика",
  "united states": "США", "usa": "США", "vereinigte staaten": "США", "estados unidos": "США", "etats unis": "США", "сша": "США",
  "canada": "Канада", "kanada": "Канада", "канада": "Канада",
  "morocco": "Марокко", "marokko": "Марокко", "marruecos": "Марокко", "maroc": "Марокко", "марокко": "Марокко",
  "senegal": "Сенегал", "сенегал": "Сенегал",
  "nigeria": "Нигерия", "нигерия": "Нигерия",
  "cameroon": "Камерун", "kamerun": "Камерун", "cameroun": "Камерун", "камерун": "Камерун",
  "ghana": "Гана", "гана": "Гана",
  "cote d ivoire": "Кот-д’Ивуар", "ivory coast": "Кот-д’Ивуар", "elfenbeinkuste": "Кот-д’Ивуар", "costa de marfil": "Кот-д’Ивуар", "кот д ивуар": "Кот-д’Ивуар",
  "mali": "Мали", "мали": "Мали",
  "algeria": "Алжир", "algerien": "Алжир", "algerie": "Алжир", "алжир": "Алжир",
  "tunisia": "Тунис", "tunesien": "Тунис", "tunisie": "Тунис", "тунис": "Тунис",
  "egypt": "Египет", "agypten": "Египет", "egipto": "Египет", "egypte": "Египет", "египет": "Египет",
  "turkey": "Турция", "turkei": "Турция", "turkiye": "Турция", "turquia": "Турция", "turquie": "Турция", "турция": "Турция",
  "greece": "Греция", "griechenland": "Греция", "grecia": "Греция", "grece": "Греция", "греция": "Греция",
  "switzerland": "Швейцария", "schweiz": "Швейцария", "suiza": "Швейцария", "suisse": "Швейцария", "svizzera": "Швейцария", "швейцария": "Швейцария",
  "austria": "Австрия", "osterreich": "Австрия", "autriche": "Австрия", "австрия": "Австрия",
  "denmark": "Дания", "danemark": "Дания", "dinamarca": "Дания", "danemarke": "Дания", "дания": "Дания",
  "sweden": "Швеция", "schweden": "Швеция", "suecia": "Швеция", "suede": "Швеция", "швеция": "Швеция",
  "norway": "Норвегия", "norwegen": "Норвегия", "noruega": "Норвегия", "norvege": "Норвегия", "норвегия": "Норвегия",
  "finland": "Финляндия", "finnland": "Финляндия", "finlandia": "Финляндия", "finlande": "Финляндия", "финляндия": "Финляндия",
  "poland": "Польша", "polen": "Польша", "polonia": "Польша", "pologne": "Польша", "польша": "Польша",
  "czech republic": "Чехия", "czechia": "Чехия", "tschechien": "Чехия", "chequia": "Чехия", "tchequie": "Чехия", "чехия": "Чехия",
  "slovakia": "Словакия", "slowakei": "Словакия", "eslovaquia": "Словакия", "slovaquie": "Словакия", "словакия": "Словакия",
  "slovenia": "Словения", "slowenien": "Словения", "eslovenia": "Словения", "slovenie": "Словения", "словения": "Словения",
  "hungary": "Венгрия", "ungarn": "Венгрия", "hungria": "Венгрия", "hongrie": "Венгрия", "венгрия": "Венгрия",
  "romania": "Румыния", "rumanien": "Румыния", "roumanie": "Румыния", "румыния": "Румыния",
  "bulgaria": "Болгария", "bulgarien": "Болгария", "bulgarie": "Болгария", "болгария": "Болгария",
  "bosnia herzegovina": "Босния и Герцеговина", "bosnia and herzegovina": "Босния и Герцеговина", "bosnien herzegowina": "Босния и Герцеговина", "босния и герцеговина": "Босния и Герцеговина",
  "montenegro": "Черногория", "черногория": "Черногория",
  "scotland": "Шотландия", "schottland": "Шотландия", "escocia": "Шотландия", "ecosse": "Шотландия", "шотландия": "Шотландия",
  "wales": "Уэльс", "gales": "Уэльс", "pays de galles": "Уэльс", "уэльс": "Уэльс",
  "ireland": "Ирландия", "republic of ireland": "Ирландия", "irland": "Ирландия", "irlanda": "Ирландия", "irlande": "Ирландия", "ирландия": "Ирландия",
  "northern ireland": "Северная Ирландия", "nordirland": "Северная Ирландия", "северная ирландия": "Северная Ирландия",
  "japan": "Япония", "japon": "Япония", "giappone": "Япония", "япония": "Япония",
  "south korea": "Южная Корея", "sudkorea": "Южная Корея", "korea republic": "Южная Корея", "korea south": "Южная Корея", "южная корея": "Южная Корея",
  "north korea": "КНДР", "nordkorea": "КНДР", "korea north": "КНДР", "korea dpr": "КНДР", "кндр": "КНДР", "северная корея": "КНДР",
  "china": "Китай", "chine": "Китай", "китай": "Китай",
  "iran": "Иран", "иран": "Иран",
  "iraq": "Ирак", "irak": "Ирак", "ирак": "Ирак",
  "australia": "Австралия", "australien": "Австралия", "australie": "Австралия", "австралия": "Австралия",
  "india": "Индия", "indien": "Индия", "inde": "Индия", "индия": "Индия",
  "syria": "Сирия", "syrien": "Сирия", "сирия": "Сирия",
  "bahrain": "Бахрейн", "бахрейн": "Бахрейн",
  "bangladesh": "Бангладеш", "бангладеш": "Бангладеш",
  "brunei": "Бруней", "бруней": "Бруней",
  "cambodia": "Камбоджа", "камбоджа": "Камбоджа",
  "saudi arabia": "Саудовская Аравия", "saudi arabien": "Саудовская Аравия", "саудовская аравия": "Саудовская Аравия",
  "qatar": "Катар", "katar": "Катар", "катар": "Катар",
  "united arab emirates": "ОАЭ", "uae": "ОАЭ", "оаэ": "ОАЭ",
  "israel": "Израиль", "израиль": "Израиль",
  "iceland": "Исландия", "island": "Исландия", "исландия": "Исландия",
  "latvia": "Латвия", "lettland": "Латвия", "латвия": "Латвия",
  "lithuania": "Литва", "litauen": "Литва", "литва": "Литва",
  "estonia": "Эстония", "estland": "Эстония", "эстония": "Эстония",
  "albania": "Албания", "albanien": "Албания", "албания": "Албания",
  "north macedonia": "Северная Македония", "nordmazedonien": "Северная Македония", "северная македония": "Северная Македония",
  "kosovo": "Косово", "косово": "Косово",
  "luxembourg": "Люксембург", "luxemburg": "Люксембург", "люксембург": "Люксембург",
  "cyprus": "Кипр", "zypern": "Кипр", "кипр": "Кипр",
  "malta": "Мальта", "мальта": "Мальта",
  "andorra": "Андорра", "андорра": "Андорра",
  "san marino": "Сан-Марино", "сан марино": "Сан-Марино",
  "liechtenstein": "Лихтенштейн", "лихтенштейн": "Лихтенштейн",
  "faroe islands": "Фарерские острова", "faroer": "Фарерские острова", "фарерские острова": "Фарерские острова",
  "gibraltar": "Гибралтар", "гибралтар": "Гибралтар",
  "peru": "Перу", "перу": "Перу",
  "bolivia": "Боливия", "боливия": "Боливия",
  "costa rica": "Коста-Рика", "коста рика": "Коста-Рика",
  "panama": "Панама", "панама": "Панама",
  "honduras": "Гондурас", "гондурас": "Гондурас",
  "guatemala": "Гватемала", "гватемала": "Гватемала",
  "el salvador": "Сальвадор", "сальвадор": "Сальвадор",
  "nicaragua": "Никарагуа", "никарагуа": "Никарагуа",
  "cuba": "Куба", "kuba": "Куба", "куба": "Куба",
  "haiti": "Гаити", "гаити": "Гаити",
  "dominican republic": "Доминиканская Республика", "доминиканская республика": "Доминиканская Республика",
  "trinidad and tobago": "Тринидад и Тобаго", "тринидад и тобаго": "Тринидад и Тобаго",
  "curacao": "Кюрасао", "кюрасао": "Кюрасао",
  "suriname": "Суринам", "суринам": "Суринам",
  "south africa": "ЮАР", "sudafrika": "ЮАР", "юар": "ЮАР",
  "dr congo": "ДР Конго", "congo dr": "ДР Конго", "democratic republic of the congo": "ДР Конго", "др конго": "ДР Конго",
  "congo": "Конго", "republic of the congo": "Конго", "конго": "Конго",
  "cape verde": "Кабо-Верде", "cabo verde": "Кабо-Верде", "kap verde": "Кабо-Верде", "кабо верде": "Кабо-Верде",
  "angola": "Ангола", "ангола": "Ангола",
  "burkina faso": "Буркина-Фасо", "буркина фасо": "Буркина-Фасо",
  "guinea": "Гвинея", "гвинея": "Гвинея",
  "guinea bissau": "Гвинея-Бисау", "гвинея бисау": "Гвинея-Бисау",
  "equatorial guinea": "Экваториальная Гвинея", "экваториальная гвинея": "Экваториальная Гвинея",
  "gabon": "Габон", "габон": "Габон",
  "togo": "Того", "того": "Того",
  "benin": "Бенин", "бенин": "Бенин",
  "zambia": "Замбия", "sambia": "Замбия", "замбия": "Замбия",
  "zimbabwe": "Зимбабве", "simbabwe": "Зимбабве", "зимбабве": "Зимбабве",
  "kenya": "Кения", "кения": "Кения",
  "uganda": "Уганда", "уганда": "Уганда",
  "tanzania": "Танзания", "танзания": "Танзания",
  "mozambique": "Мозамбик", "мозамбик": "Мозамбик",
  "madagascar": "Мадагаскар", "мадагаскар": "Мадагаскар",
  "namibia": "Намибия", "намибия": "Намибия",
  "libya": "Ливия", "libyen": "Ливия", "ливия": "Ливия",
  "sudan": "Судан", "судан": "Судан",
  "gambia": "Гамбия", "гамбия": "Гамбия",
  "sierra leone": "Сьерра-Леоне", "сьерра леоне": "Сьерра-Леоне",
  "liberia": "Либерия", "либерия": "Либерия",
  "mauritania": "Мавритания", "мавритания": "Мавритания",
  "comoros": "Коморы", "коморы": "Коморы",
  "central african republic": "ЦАР", "цар": "ЦАР",
  "jamaica": "Ямайка", "jamaika": "Ямайка", "ямайка": "Ямайка",
  "new zealand": "Новая Зеландия", "neuseeland": "Новая Зеландия", "новая зеландия": "Новая Зеландия",
  "jordan": "Иордания", "jordanien": "Иордания", "иордания": "Иордания",
  "lebanon": "Ливан", "libanon": "Ливан", "ливан": "Ливан",
  "oman": "Оман", "оман": "Оман",
  "kuwait": "Кувейт", "кувейт": "Кувейт",
  "palestine": "Палестина", "палестина": "Палестина",
  "thailand": "Таиланд", "таиланд": "Таиланд",
  "vietnam": "Вьетнам", "вьетнам": "Вьетнам",
  "indonesia": "Индонезия", "индонезия": "Индонезия",
  "malaysia": "Малайзия", "малайзия": "Малайзия",
  "philippines": "Филиппины", "филиппины": "Филиппины",
  "singapore": "Сингапур", "сингапур": "Сингапур",
  "hong kong": "Гонконг", "гонконг": "Гонконг",
  "mongolia": "Монголия", "монголия": "Монголия"
};

function foldDiacriticsForLookup(s: string): string {
  return String(s || "")
    .replace(/ß/g, "ss")
    .replace(/[øØ]/g, "o")
    .replace(/[łŁ]/g, "l")
    .replace(/[đĐ]/g, "dj")
    .replace(/ı/g, "i")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function transliterateLatinNameToRu(raw: string): string {
  const input = String(raw || "").trim();
  if (!input || !/[a-zA-Z\u00C0-\u024F]/.test(input)) return input;
  // Preserve Cyrillic words if mixed, transliterate only Latin segments
  return input.split(/(\s+|-)/).map((part) => {
    if (!part || /^[\s-]+$/.test(part) || !/[a-zA-Z\u00C0-\u024F]/.test(part)) return part;
    const isUpperFirst = /^[A-Z\u00C0-\u024F]/.test(part);
    let w = foldDiacriticsForLookup(part).toLowerCase();
    w = w
      .replace(/sch/g, "ш")
      .replace(/shch/g, "щ")
      .replace(/zh/g, "ж")
      .replace(/kh/g, "х")
      .replace(/ch/g, "ч")
      .replace(/sh/g, "ш")
      .replace(/ts/g, "ц")
      .replace(/th/g, "т")
      .replace(/ph/g, "ф")
      .replace(/qu/g, "кв")
      .replace(/ck/g, "к")
      .replace(/oo/g, "у")
      .replace(/ee/g, "и")
      .replace(/ea/g, "и")
      .replace(/ai/g, "ай")
      .replace(/ay/g, "эй")
      .replace(/ey/g, "ей")
      .replace(/oy/g, "ой")
      .replace(/ya|ja/g, "я")
      .replace(/yu|ju/g, "ю")
      .replace(/yo|jo/g, "ё")
      .replace(/ye|je/g, "е")
      .replace(/j/g, "дж")
      .replace(/w/g, "в")
      .replace(/x/g, "кс")
      .replace(/c(?=[eiy])/g, "с")
      .replace(/c/g, "к")
      .replace(/y(?=$|[^aeiou])/g, "и")
      .replace(/y/g, "й")
      .replace(/a/g, "а")
      .replace(/b/g, "б")
      .replace(/d/g, "д")
      .replace(/e/g, "е")
      .replace(/f/g, "ф")
      .replace(/g/g, "г")
      .replace(/h/g, "х")
      .replace(/i/g, "и")
      .replace(/k/g, "к")
      .replace(/l/g, "л")
      .replace(/m/g, "м")
      .replace(/n/g, "н")
      .replace(/o/g, "о")
      .replace(/p/g, "п")
      .replace(/q/g, "к")
      .replace(/r/g, "р")
      .replace(/s/g, "с")
      .replace(/t/g, "т")
      .replace(/u/g, "у")
      .replace(/v/g, "в")
      .replace(/z/g, "з");
    if (isUpperFirst && w.length > 0) {
      w = w.charAt(0).toUpperCase() + w.slice(1);
    }
    return w;
  }).join("");
}

function normalizeTmCountry(raw: string): string {
  let s = decodeHtmlEntities(String(raw || "")).replace(/\u00A0/g, " ").trim();
  if (!s) return "";
  if (/^(?:\?|-|—|–|n\/a|none|unknown|неизв\w*|европа|europe|мир|world)$/i.test(s)) return "";
  // Take primary citizenship if multiple ("Испания / Бразилия", "Испания, Бразилия")
  if (/[\/,;|\n]/.test(s)) {
    const first = s.split(/[\/,;|\n]/)[0].trim();
    if (first) s = first;
  }
  const key = __srvCtx.norm(foldDiacriticsForLookup(s));
  if (!key) return "";
  if (TM_COUNTRY_RU_MAP[key]) return TM_COUNTRY_RU_MAP[key];
  if (/^(?:европа|europe)$/i.test(s)) return "";
  return s;
}

function isKnownCountryName(raw: string): string {
  const s = String(raw || "").replace(/\u00A0/g, " ").trim();
  if (!s || s.length < 2 || s.length > 42) return "";
  const primary = s.split(/[\/,;]/)[0].trim();
  const key = __srvCtx.norm(foldDiacriticsForLookup(primary));
  if (!key) return "";
  if (TM_COUNTRY_RU_MAP[key]) return TM_COUNTRY_RU_MAP[key];
  if (__srvCtx.FOREIGN_NT_NAME_BANKS[key]) return primary;
  return "";
}

function extractCountryFromTmUrl(rawUrl: string): string {
  const s = String(rawUrl || "").trim();
  if (!s) return "";
  const m = s.match(/https?:\/\/[^/]+\/([^/]+)\/(?:kader|startseite)\/verein\/\d+/i);
  if (!m?.[1]) return "";
  const slug = decodeURIComponent(m[1]).replace(/[-_]+/g, " ").replace(/\bu\s*21\b/gi, "").trim();
  return normalizeTmCountry(slug);
}

const TM_BROWSER_HEADERS = {
  "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
  "Accept-Language": "ru-RU,ru;q=0.9,en-US;q=0.8,en;q=0.7"
};

function isTmPositionText(raw: string): boolean {
  const s = String(raw || "").replace(/\u00A0/g, " ").trim().toLowerCase().replace(/\s+/g, " ");
  if (!s || s.length > 48) return false;
  return /^(вр|врт|gk|лз|цз|пз|лфз|пфз|оп|цп|ап|лп|пп|лв|пв|цф|ст|вратарь|защитник|полузащитник|нападающий|вингер|форвард|goalkeeper|torwart|gardien|portiere|portero|(?:лев(?:ый|ая|\.)?|прав(?:ый|ая|\.)?|центр(?:альный|альная|\.)?|атак(?:ующий|ующая|\.)?|оттян(?:утый|утая|\.)?|опорн(?:ый|ая|\.)?|крайн(?:ий|яя|\.)?)\s+(?:защитник|полузащитник|нападающий|вингер|форвард)|(?:left|right|centre|center|central|defensive|attacking|second)[-\s]+(?:back|midfield(?:er)?|winger|forward|striker)|(?:linker|rechter|zentraler|defensives|offensives|linkes|rechtes)[-\s]+(?:verteidiger|mittelfeld|außen)|mittelstürmer|innenverteidiger|hängende\s+spitze)$/i.test(s);
}

function isTmNoiseLine(raw: string): boolean {
  const s = String(raw || "").trim();
  if (!s) return true;
  if (/^(?:#|№|игроки|игрок|возраст|гражд\.?|гражданство|текущий клуб|клуб|стоимость|рыночная стоимость|срок|контракт|вратари|защитники|полузащитники|нападающие|player|players|age|nat\.?|market value|current club|goalkeepers|defenders|midfielders|forwards)$/i.test(s)) return true;
  if (/^(?:\d{1,2}|-|—|–|\?)$/.test(s)) return true;
  if (/\d{2}\.\d{2}\.\d{4}|(?:млн|тыс)\s*€|€|\$|transfermarkt|^до\s+\d/i.test(s)) return true;
  if (/^\d{1,2}\s*\(\d{2}\.\d{2}\.\d{4}\)$/.test(s)) return true;
  return false;
}
}
