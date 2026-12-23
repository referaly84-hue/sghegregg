// @ts-nocheck
// Admin clubs, players, fixtures, budgets, coaches & league operations
import type { Express } from "express";
import type { ServerContext } from "../server_types.ts";

export function registerAdminClubLeagueModule(_app: Express, __srvCtx: ServerContext) {
  Object.defineProperties(__srvCtx, {
    applyTechDefeat: { enumerable: true, configurable: true, get: () => applyTechDefeat },
    buildDerbyList: { enumerable: true, configurable: true, get: () => buildDerbyList },
    checkPlayoffShootout: { enumerable: true, configurable: true, get: () => checkPlayoffShootout },
    formatBudgetEur: { enumerable: true, configurable: true, get: () => formatBudgetEur },
    getShootoutParticipants: { enumerable: true, configurable: true, get: () => getShootoutParticipants },
    isTechDefeatEnabledForFixture: { enumerable: true, configurable: true, get: () => isTechDefeatEnabledForFixture },
    syncRplFridaySchedules: { enumerable: true, configurable: true, get: () => syncRplFridaySchedules },
  });

function buildDerbyList(teamByName) {
  const out = [];
  for (const [a, b, name, note] of __srvCtx.DERBIES) {
    if (teamByName(a) && teamByName(b)) out.push({ id: __srvCtx.uid(), a: teamByName(a).id, b: teamByName(b).id, name, note, principled: false });
  }
  for (const [a, b, name, note] of __srvCtx.RIVALRIES) {
    if (teamByName(a) && teamByName(b)) out.push({ id: __srvCtx.uid(), a: teamByName(a).id, b: teamByName(b).id, name, note, principled: true });
  }
  return out;
}
function getOfficialTechDefeatComps() {
  const src = (Array.isArray(__srvCtx.db?.comps) && __srvCtx.db.comps.length ? __srvCtx.db.comps : __srvCtx.COMPS)
    .filter((c) => c && c.id && c.id !== __srvCtx.FRIENDLY_COMP && c.type !== "friendly" && c.type !== "abroad" && c.type !== "national");
  const out: Array<{ id: string; name: string; type: string; level: string }> = [];
  for (const c of src) {
    if (c.id === "cup") {
      out.push({ id: "cup_rpl", name: "Кубок России · Путь РПЛ", type: "cup", level: "Группы, плей-офф Пути РПЛ и Суперфинал" });
      out.push({ id: "cup_regions", name: "Кубок России · Путь регионов", type: "cup", level: "Отбор (Р1–Р6) и плей-офф Пути регионов" });
    } else {
      out.push({ id: String(c.id), name: String(c.name || c.id), type: String(c.type || "league"), level: String(c.level || "") });
    }
  }
  return out;
}
function getOfficialTechDefeatCompIds() {
  return getOfficialTechDefeatComps().map((c) => c.id);
}
function normalizeTechDefeatCompsList(rawList?: any) {
  if (!Array.isArray(rawList)) return getOfficialTechDefeatCompIds();
  const out: string[] = [];
  for (const x of rawList) {
    const id = String(x || "").trim();
    if (!id) continue;
    if (id === "cup") out.push("cup_rpl", "cup_regions");
    else out.push(id);
  }
  return [...new Set(out)];
}
function resolveTechDefeatCompKey(f: any) {
  const raw = String(f?.comp || "").trim();
  if (!raw) return "";
  if (raw === "cup") {
    if (__srvCtx.isCupRplPath(f) || f?.cupPath === "superfinal" || f?.cupStage === "superfinal") return "cup_rpl";
    return "cup_regions";
  }
  return raw === "playoff_rpl_fnl" ? "playoff" : raw;
}
function isTechDefeatEnabledForFixture(f: any) {
  if (f?.noRestrictions) return false;
  if (__srvCtx.db?.settings?.techDefeat !== true) return false;
  const raw = String(f?.comp || "").trim();
  if (!raw || raw === __srvCtx.FRIENDLY_COMP || raw === "friendly" || raw === "europe" || raw === "national" || raw === "national_u21") return false;
  if (!Array.isArray(__srvCtx.db.settings.techDefeatComps)) return true;
  const key = resolveTechDefeatCompKey(f);
  if (raw === "cup") {
    return __srvCtx.db.settings.techDefeatComps.includes(key) || __srvCtx.db.settings.techDefeatComps.includes("cup");
  }
  return __srvCtx.db.settings.techDefeatComps.includes(key) || __srvCtx.db.settings.techDefeatComps.includes(raw);
}
function isTechDefeatEnabledForComp(compId?: string | null) {
  return isTechDefeatEnabledForFixture({ comp: compId });
}
function applyTechDefeat(f, pr) {
  const hb = pr.home.length > 0, ab = pr.away.length > 0, both = hb && ab;
  if (both && __srvCtx.KNOCKOUT_COMPS.includes(f.comp)) {
    f.err = "\u041E\u0431\u0435 \u043A\u043E\u043C\u0430\u043D\u0434\u044B \u043D\u0435 \u0433\u043E\u0442\u043E\u0432\u044B \u043A \u043C\u0430\u0442\u0447\u0443 \u043F\u043B\u0435\u0439-\u043E\u0444\u0444/\u043A\u0443\u0431\u043A\u0430 (" + [...pr.home, ...pr.away].join("; ") + ") \u2014 \u0440\u0435\u0448\u0435\u043D\u0438\u0435 \u0437\u0430 \u0430\u0434\u043C\u0438\u043D\u0438\u0441\u0442\u0440\u0430\u0442\u043E\u0440\u043E\u043C (\u0440\u0435\u0437\u0443\u043B\u044C\u0442\u0430\u0442 \u0432\u0440\u0443\u0447\u043D\u0443\u044E \u0438\u043B\u0438 \u0437\u0430\u043F\u0443\u0441\u043A \u0441 force).";
    __srvCtx.save("settings");
    return false;
  }
  const techWinner = both ? null : (hb ? "away" : "home");
  f.tech = { home: pr.home, away: pr.away, both, winner: techWinner };
  f.hg = both ? 0 : hb ? 0 : 3;
  f.ag = both ? 0 : ab ? 0 : 3;
  f.final = null;
  f.pen = null;
  f.st = null;
  f.motm = null;
  f.ht = null;
  f.lateGoal75 = false;
  f.refereeReport = null;
  f.varReport = null;
  f.assistantsReport = null;
  f.pos = 0;
  f.err = "";
  f.genProgress = null;
  try {
    __srvCtx.fs3.unlinkSync(__srvCtx.path3.join(__srvCtx.MDIR, f.id + ".json"));
  } catch {
  }
  __srvCtx.pgDeleteMatch(f.id);
  __srvCtx.mcache.delete(f.id);
  const hName = __srvCtx.sideDisplayName(f, "home"), aName = __srvCtx.sideDisplayName(f, "away");
  const fineNotes: string[] = [];
  if (hb && f.home) {
    const fnRes = __srvCtx.applyNoShowTechDefeatFine(__srvCtx.getFinesCtx(), f, f.home, pr.home);
    if (fnRes.amount > 0) fineNotes.push(`штраф КДК для «${hName}»: €${fnRes.amount.toLocaleString("ru-RU")}`);
  }
  if (ab && f.away) {
    const fnRes = __srvCtx.applyNoShowTechDefeatFine(__srvCtx.getFinesCtx(), f, f.away, pr.away);
    if (fnRes.amount > 0) fineNotes.push(`штраф КДК для «${aName}»: €${fnRes.amount.toLocaleString("ru-RU")}`);
  }
  const why = (n, r) => `${n}: ${r.join(", ")}`;
  f.note = "\u0422\u0435\u0445\u043D\u0438\u0447\u0435\u0441\u043A\u043E\u0435 \u043F\u043E\u0440\u0430\u0436\u0435\u043D\u0438\u0435. " + [hb ? why(hName, pr.home) : "", ab ? why(aName, pr.away) : ""].filter(Boolean).join(" \xB7 ") + (fineNotes.length ? ` (${fineNotes.join("; ")})` : "");
  f.status = "done";
  if (!both) checkPlayoffShootout(f);
  __srvCtx.settlePredictionsForFixture(__srvCtx.getAdsCtx(), f);
  __srvCtx.reconcileRefereeStats();
  __srvCtx.invalidateAgg();
  __srvCtx.advanceCup();
  if (String(f.comp || "").startsWith("tournament_")) runSafe("advanceTournament", () => __srvCtx.advanceSeasonalTournament(__srvCtx.getCampsCtx(), f.comp));
  __srvCtx.save(["fixtures", "cupState2026", "tournaments", "referees", "predictions", "settings"]);
  try {
    __srvCtx.tgMatchBroadcast(f, f?.comp || "rpl", `⚠️ <b>Техническое поражение (${f.hg}:${f.ag})</b>
${__srvCtx.esc(hName)} — ${__srvCtx.esc(aName)}
${__srvCtx.esc(f.note)}`, { ruleKey: "liveMatchEvents", kind: "tech_defeat" });
  } catch {
  }
  return true;
}
function getShootoutParticipants(f: any, m: any, side: "home" | "away", rFn: () => number) {
  const tid = f[side];
  const off = new Set<string>();
  const onPitch = new Set<string>();
  if (m?.ctx?.lineup?.[side]?.starters) {
    for (const pid of m.ctx.lineup[side].starters) onPitch.add(pid);
    for (const ev of m.events || []) {
      if (ev.type === "red" && ev.pids?.[0] && m.ctx.pidSide?.[ev.pids[0]] === side) {
        onPitch.delete(ev.pids[0]);
        off.add(ev.pids[0]);
      }
      if (ev.type === "injury" && ev.pids?.[0] && (ev.out_days === void 0 || ev.out_days > 0) && m.ctx.pidSide?.[ev.pids[0]] === side) {
        onPitch.delete(ev.pids[0]);
        off.add(ev.pids[0]);
      }
      if (ev.type === "sub") {
        if (ev.pids?.[1] && m.ctx.pidSide?.[ev.pids[1]] === side) onPitch.delete(ev.pids[1]);
        if (ev.pids?.[0] && m.ctx.pidSide?.[ev.pids[0]] === side && !off.has(ev.pids[0])) onPitch.add(ev.pids[0]);
      }
    }
  }
  let pool: any[] = [];
  if (onPitch.size > 0) {
    pool = [...onPitch].map((pid) => {
      const dp = __srvCtx.player(pid);
      return dp || { id: pid, name: m.ctx.names?.[pid] || "Игрок", pos: m.ctx.pos?.[pid] || "ЦП" };
    });
  } else {
    const sq = __srvCtx.squadOf(tid);
    const rs = __srvCtx.rosterOf(tid);
    pool = (sq.length ? sq : rs).slice(0, 15);
  }
  const gk = pool.find((p) => p.pos === "ВР")
    || __srvCtx.squadOf(tid).find((p) => p.pos === "ВР")
    || __srvCtx.rosterOf(tid).find((p) => p.pos === "ВР")
    || { id: null, name: `вратарь «${__srvCtx.tn(tid)}»`, pos: "ВР" };
  const designatedPenPid = m?.ctx?.roles?.[side]?.penalty || __srvCtx.db.tactics?.[tid]?.roles?.penalty || null;
  const posPriority: Record<string, number> = {
    "ЦФ": 1, "ЛВ": 2, "ПВ": 2, "АП": 3, "ЦП": 4, "ОП": 5, "ПЗ": 6, "ЛЗ": 6, "ЦЗ": 7, "ВР": 9
  };
  const outfield = pool
    .filter((p) => p.id !== gk.id || pool.length <= 1)
    .sort((a, b) => {
      if (designatedPenPid && a.id === designatedPenPid) return -1;
      if (designatedPenPid && b.id === designatedPenPid) return 1;
      const pa = posPriority[a.pos] || 5;
      const pb = posPriority[b.pos] || 5;
      if (pa !== pb) return pa - pb;
      const sa = (Number(a.goals) || 0) * 3 + (Number(a.assists) || 0) + (Number(a.matches) || 0) * 0.5;
      const sb = (Number(b.goals) || 0) * 3 + (Number(b.assists) || 0) + (Number(b.matches) || 0) * 0.5;
      return sb - sa;
    });
  if (outfield.length > 3) {
    const head = outfield.slice(0, 1);
    const tail = outfield.slice(1, 10);
    for (let i = tail.length - 1; i > 0; i--) {
      if (rFn() < 0.35) {
        const j = Math.floor(rFn() * (i + 1));
        [tail[i], tail[j]] = [tail[j], tail[i]];
      }
    }
    const ordered = [...head, ...tail, gk];
    return { takers: ordered, gk };
  }
  return { takers: outfield.length ? [...outfield, gk] : [gk], gk };
}
function checkPlayoffShootout(f, m: any = null) {
  const isTrnPo = String(f.comp || "").startsWith("tournament_") && !!f.tournamentPlayoff;
  const isCupRplTwoLeg = f.comp === "cup" && f.cupPath === "rpl_playoff" && (Number(f.leg) === 1 || Number(f.leg) === 2);
  if (f.comp !== "playoff" && f.comp !== "playoff_rpl_fnl" && !isTrnPo && !isCupRplTwoLeg) return;
  if (isCupRplTwoLeg) {
    if (Number(f.leg) === 2) {
      const leg1 = __srvCtx.db.fixtures.find((x) => x.comp === "cup" && x.season === f.season && x.tieId === f.tieId && Number(x.leg) === 1);
      if (leg1 && (leg1.status === "done" || leg1.hg !== null)) {
        const teamH = f.home;
        const aggH = (leg1.home === teamH ? (leg1.hg || 0) : (leg1.ag || 0)) + (f.hg || 0);
        const aggA = (leg1.home === teamH ? (leg1.ag || 0) : (leg1.hg || 0)) + (f.ag || 0);
        if (aggH === aggA && !f.pen) {
          f.pen = __srvCtx.shootout(f, m);
        }
      }
    }
    return;
  }
  if (f.playoffLeg === 2) {
    const leg1 = __srvCtx.db.fixtures.find((x) => x.season === f.season && x.playoffTieId === f.playoffTieId && x.playoffLeg === 1);
    if (leg1 && (leg1.status === "done" || leg1.hg !== null)) {
      const aggH = (leg1.ag || 0) + (f.hg || 0);
      const aggA = (leg1.hg || 0) + (f.ag || 0);
      if (aggH === aggA && !f.pen) {
        f.pen = __srvCtx.shootout(f, m);
      }
    }
  } else if (!f.playoffLeg || f.playoffLeg === 1 && f.playoffTieId?.startsWith("media")) {
    if (f.hg === f.ag && !f.pen) {
      f.pen = __srvCtx.shootout(f, m);
    }
  }
}
function internalTournament(season) {
  const ssn = season || __srvCtx.S();
  const rplFx = __srvCtx.db.fixtures.filter((f) => f.comp === "rpl" && f.season === ssn);
  return __srvCtx.INTERNAL_GROUPS.map((g) => {
    const ids = g.teams.map((n) => __srvCtx.db.teams.find((t) => t.name === n && t.comp === "rpl")?.id).filter(Boolean);
    const idSet = new Set(ids);
    const R = {};
    ids.forEach((i) => {
      R[i] = { id: i, name: __srvCtx.tn(i), logo: __srvCtx.teamLogo(i), p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0, form: [] };
    });
    const games = rplFx.filter((f) => idSet.has(f.home) && idSet.has(f.away)).sort((a, b) => ((a.date || "") + (a.time || "")).localeCompare((b.date || "") + (b.time || "")));
    for (const f of games) {
      if (f.status !== "done" || f.hg == null) continue;
      for (const [t, gf, ga] of [[f.home, f.hg, f.ag], [f.away, f.ag, f.hg]]) {
        const r = R[t];
        r.p++;
        r.gf += gf;
        r.ga += ga;
        if (gf > ga) {
          r.w++;
          r.pts += 3;
          r.form.push("\u0412");
        } else if (gf === ga) {
          r.d++;
          r.pts++;
          r.form.push("\u041D");
        } else {
          r.l++;
          r.form.push("\u041F");
        }
      }
    }
    const rows = Object.values(R).sort((a, b) => b.pts - a.pts || b.w - a.w || b.gf - b.ga - (a.gf - a.ga) || b.gf - a.gf || a.name.localeCompare(b.name));
    rows.forEach((r, i) => {
      r.pos = i + 1;
      r.gd = r.gf - r.ga;
      r.form = r.form.slice(-5).join("");
    });
    const missing = g.teams.filter((n) => !__srvCtx.db.teams.some((t) => t.name === n && t.comp === "rpl"));
    return {
      id: g.id,
      name: g.name,
      rows,
      missing,
      total: games.length,
      played: games.filter((f) => f.status === "done").length,
      games: games.map((f) => ({ id: f.id, date: f.date, time: f.time, round: f.round, home: f.home, away: f.away, homeName: __srvCtx.tn(f.home), awayName: __srvCtx.tn(f.away), status: f.status, hg: f.hg, ag: f.ag }))
    };
  });
}
__srvCtx.app.get("/api/admin/internal-tournament", __srvCtx.admin, (req, res) => {
  res.json({ season: String(req.query.season || __srvCtx.S()), groups: internalTournament(req.query.season ? String(req.query.season) : void 0) });
});
__srvCtx.app.post("/api/admin/player/discipline", __srvCtx.admin, (req, res) => {
  const b = req.body;
  const p = b.id && __srvCtx.player(b.id);
  if (!p) return __srvCtx.fail(res, "Игрок не найден");

  const reqBanComp = b.banComp !== undefined ? String(b.banComp || "").trim() : undefined;
  const banCompNorm = __srvCtx.normDiscComp(reqBanComp);
  if (b.clearBan) {
    if (b.clearAllBans || !reqBanComp || reqBanComp === "all") {
      p.banLeft = 0;
      p.banByComp = {};
      p.banUntil = null;
      p.banLabel = "";
      p.banReason = "";
    } else if (banCompNorm) {
      if (p.banByComp && typeof p.banByComp === "object") delete p.banByComp[banCompNorm];
      if (!Object.keys(p.banByComp || {}).length && !p.banLeft && b.banUntil === null) {
        p.banUntil = null;
        p.banLabel = "";
        p.banReason = "";
      }
    }
  } else {
    if (banCompNorm) {
      if (b.banLeft !== undefined) {
        const left = Math.max(0, parseInt(b.banLeft, 10) || 0);
        p.banByComp = __srvCtx.cleanBanByComp(p.banByComp);
        if (left > 0) {
          p.banByComp[banCompNorm] = {
            left,
            reason: b.banReason !== undefined ? String(b.banReason || "").trim() : (p.banByComp[banCompNorm]?.reason || ""),
            label: b.banLabel !== undefined && String(b.banLabel || "").trim()
              ? String(b.banLabel || "").trim()
              : `${left} ${__srvCtx.ruPlural(left, "\u043C\u0430\u0442\u0447", "\u043C\u0430\u0442\u0447\u0430", "\u043C\u0430\u0442\u0447\u0435\u0439")}`
          };
        } else {
          delete p.banByComp[banCompNorm];
        }
      }
      if (b.banUntil !== undefined) p.banUntil = b.banUntil ? String(b.banUntil).trim() : null;
      if (b.banUntil) {
        if (b.banLabel !== undefined) p.banLabel = String(b.banLabel || "").trim();
        if (b.banReason !== undefined) p.banReason = String(b.banReason || "").trim();
      }
    } else {
      if (b.banLeft !== undefined) p.banLeft = Math.max(0, parseInt(b.banLeft, 10) || 0);
      if (b.banUntil !== undefined) p.banUntil = b.banUntil ? String(b.banUntil).trim() : null;
      if (b.banLabel !== undefined) p.banLabel = String(b.banLabel || "").trim();
      if (b.banReason !== undefined) p.banReason = String(b.banReason || "").trim();
    }
  }

  if (b.clearInjury || b.injuryActive === false) {
    p.out = null;
  } else if ("out" in b) {
    if (!b.out) {
      p.out = null;
    } else if (typeof b.out === "object" && b.out.until) {
      const dCount = b.out.days ? Math.max(1, Math.round(+b.out.days)) : 1;
      p.out = {
        until: String(b.out.until).trim(),
        days: dCount,
        label: b.out.label ? String(b.out.label).trim() : __srvCtx.daysLabel(dCount),
        reason: b.out.reason ? String(b.out.reason).trim() : (b.out.label ? String(b.out.label).trim() : "Травма")
      };
    }
  }

  p.updatedAt = new Date().toISOString();
  __srvCtx.pruneUnavailableFromSavedLineups();
  __srvCtx.save(["players", "lineups"]);
  res.json({ ok: 1, player: __srvCtx.pubPlayer(p, null, true) });
});
function formatBudgetEur(val: any) {
  const n = Math.round(Number(val) || 0);
  return n < 0 ? "-€" + Math.abs(n).toLocaleString("ru-RU") : "€" + n.toLocaleString("ru-RU");
}
__srvCtx.app.get("/api/admin/overview", __srvCtx.admin, async (req, res) => {
  __srvCtx.syncSecretsFromDisk();
  await __srvCtx.syncDatabaseWithSecretsIfChanged(req);
  __srvCtx.ensureTeamCodes();
  const sec = __srvCtx.readSecretsFile();
  const activeGemini = __srvCtx.getGeminiKeys();
  const envGemini = __srvCtx.getEnvGeminiKeys();
  const fileGeminiCount = Array.isArray(sec.geminiKeys) ? sec.geminiKeys.length : (typeof sec.geminiKeys === "string" && sec.geminiKeys.trim() ? sec.geminiKeys.split(/[\n,;\s|]+/).filter(Boolean).length : 0);
  const effModels = {
    gemini: __srvCtx.getGeminiModel(),
    mistral: __srvCtx.HARDCODED.mistralModel,
    mistralFallback: __srvCtx.HARDCODED.mistralFallbackModel,
    mistralActive: __srvCtx.getEffectiveMistralModel(),
    openrouter: __srvCtx.HARDCODED.openrouterModel
  };
  res.json({
    teams: __srvCtx.db.teams.map((t) => ({
      ...__srvCtx.pubTeam(t, true),
      roster: __srvCtx.rosterOf(t.id).length,
      squad: __srvCtx.squadOf(t.id).length,
      submitted: !!(__srvCtx.db.settings.squadSubmissions?.[t.id]?.season === __srvCtx.S() && Array.isArray(__srvCtx.db.squads[t.id])),
      code: t.code
    })),
    foreignClubPresets: __srvCtx.FOREIGN_CLUBS.map((c) => ({ id: c.id, name: c.name, country: c.country, league: c.league, flag: c.flag })),
    abroadPoolNames: [...new Set((__srvCtx.db.players || []).map((p) => String(p.abroadClub || "").trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b, "ru")),
    stadiumsCount: (__srvCtx.db.stadiums || []).length,
    comps: getOfficialTechDefeatComps(),
    transferWindow: __srvCtx.getTransferWindowState(),
    seasonBreak: __srvCtx.getSeasonBreakState({ includeRounds: true }),
    settings: {
      ...__srvCtx.db.settings,
      techDefeatComps: normalizeTechDefeatCompsList(__srvCtx.db.settings.techDefeatComps),
      keys: void 0,
      tgToken: __srvCtx.tgToken() ? "\u2022\u2022\u2022\u2022" : "",
      hasTgToken: !!__srvCtx.tgToken(),
      tgChat: __srvCtx.tgChat(),
      workerUrl: __srvCtx.workerBase(),
      hasWorkerSecret: !!__srvCtx.HARDCODED.workerSecret,
      hasDatabaseUrl: !!__srvCtx.HARDCODED.databaseUrl,
      databaseUrlMasked: __srvCtx.maskDatabaseUrl(__srvCtx.HARDCODED.databaseUrl),
      pgActive: __srvCtx.pgActive,
      pgError: __srvCtx.pgLastError,
      secretsStatus: __srvCtx.getSecretsStatus(),
      appBaseUrl: String(__srvCtx.db.settings.siteUrl || process.env.APP_URL || "").trim().replace(/\/+$/, ""),
      appVersion: String(__srvCtx.db.settings.appVersion || "").trim(),
      activeAppVersion: __srvCtx.APP_VERSION,
      yandexVerification: String(__srvCtx.db.settings.yandexVerification || "").trim(),
      googleVerification: String(__srvCtx.db.settings.googleVerification || "").trim(),
      bingVerification: String(__srvCtx.db.settings.bingVerification || "").trim(),
      yandexMetrikaId: String(__srvCtx.db.settings.yandexMetrikaId || "").trim(),
      indexNowKey: String(__srvCtx.db.settings.indexNowKey || "").trim(),
      adminCode: process.env.ADMIN_CODE || __srvCtx.HARDCODED.adminCode || __srvCtx.db.settings.adminCode,
      systemPrompt: __srvCtx.db.settings.systemPrompt || __srvCtx.SYS_DEFAULT,
      aiPromptNote: String(__srvCtx.db.settings.aiPromptNote || ""),
      aiPromptNoteScope: ["all", "matches_tv", "matches"].includes(String(__srvCtx.db.settings.aiPromptNoteScope || "")) ? String(__srvCtx.db.settings.aiPromptNoteScope) : "all",
      adsgramBlocks: __srvCtx.getAdsgramBlocks(__srvCtx.db),
      adsgramBlockDefs: __srvCtx.ADSGRAM_BLOCKS,
      requireAdsgramS2S: !!__srvCtx.db.settings.requireAdsgramS2S,
      hasFlyeroApiKey: !!__srvCtx.resolveFlyeroApiKey(),
      flyeroKeyMasked: __srvCtx.maskSecretKey(__srvCtx.resolveFlyeroApiKey()),
      flyeroEnabled: __srvCtx.db.settings.flyeroEnabled !== false,
      flyeroIntervalHours: Number.isFinite(Number(__srvCtx.db.settings.flyeroIntervalHours)) ? Math.max(0, Math.min(168, Number(__srvCtx.db.settings.flyeroIntervalHours))) : 24,
      flyeroTasksLimit: 1,
      requireFlyeroOutsideTg: !!__srvCtx.db.settings.requireFlyeroOutsideTg,
      flyeroPassedUsersCount: __srvCtx.db.flyeroPasses ? Object.keys(__srvCtx.db.flyeroPasses).length : 0,
      hasMgramApiKey: !!__srvCtx.resolveMgramApiKey(),
      mgramKeyMasked: __srvCtx.maskSecretKey(__srvCtx.resolveMgramApiKey()),
      mgramEnabled: __srvCtx.db.settings.mgramEnabled !== false,
      campsTabEnabled: !!__srvCtx.db.settings?.campsTabEnabled
    },
    telegramStatus: __srvCtx.tgLastStatus,
    keys: {
      gemini: !!activeGemini.length,
      geminiCount: activeGemini.length,
      geminiFileCount: fileGeminiCount,
      geminiEnvCount: envGemini.length,
      geminiTails: activeGemini.map((k) => "\u2026" + k.slice(-4)),
      geminiCooling: activeGemini.filter((k) => __srvCtx.isKeyBlocked(k, Date.now(), __srvCtx.getGeminiModel())).length,
      mistral: __srvCtx.HARDCODED.mistralKeys.length > 0 || !!process.env.MISTRAL_API_KEY,
      mistralCount: __srvCtx.secList(__srvCtx.HARDCODED.mistralKeys, process.env.MISTRAL_API_KEY).length,
      mistralTails: __srvCtx.secList(__srvCtx.HARDCODED.mistralKeys, process.env.MISTRAL_API_KEY).map((k) => "\u2026" + k.slice(-4)),
      openrouter: __srvCtx.HARDCODED.openrouterKeys.length > 0 || !!process.env.OPENROUTER_API_KEY,
      openrouterCount: __srvCtx.secList(__srvCtx.HARDCODED.openrouterKeys, process.env.OPENROUTER_API_KEY).length,
      openrouterTails: __srvCtx.secList(__srvCtx.HARDCODED.openrouterKeys, process.env.OPENROUTER_API_KEY).map((k) => "\u2026" + k.slice(-4))
    },
    models: effModels,
    log: __srvCtx.db.llmlog.slice(-25).reverse(),
    pendingTransferRequestsCount: (__srvCtx.db.transferRequests || []).filter((r) => r.status === "pending").length,
    pendingCoachRequestsCount: (__srvCtx.db.coachRequests || []).filter((r) => r.status === "pending").length,
    pendingSquadEditRequestsCount: (__srvCtx.db.squadEditRequests || []).filter((r) => r && r.status === "pending").length,
    pendingFriendlyCount: (__srvCtx.db.friendlyRequests || []).filter((r) => r.status === "pending" && r.date >= __srvCtx.todayMsk()).length,
    pendingSeasonTicketsCount: Object.values(__srvCtx.db.clubSeasonTickets || {}).filter((c: any) => c && String(c.season || "") === String(__srvCtx.S()) && c.launched && (c.status === "pending" || !c.status && !(Number(c.soldCount || 0) > 0))).length,
    adErrorsCount: Array.isArray(__srvCtx.db.adErrorLogs) ? __srvCtx.db.adErrorLogs.length : 0,
    stabilityOpenIncidentsCount: __srvCtx.stabilityCtrl ? __srvCtx.stabilityCtrl.getOpenCounts().open : 0,
    stabilityCriticalCount: __srvCtx.stabilityCtrl ? __srvCtx.stabilityCtrl.getOpenCounts().critical : 0,
    stabilityLastBackupAt: __srvCtx.stabilityCtrl ? __srvCtx.stabilityCtrl.getLastBackupAt() : 0,
    transfers: (__srvCtx.db.transfers || []).filter((t) => t.status === "pending").map((t) => ({
      ...t,
      pName: __srvCtx.player(t.pid)?.name || t.playerName,
      pos: __srvCtx.player(t.pid)?.pos || t.pos || "\u0426\u041F",
      exchangePName: t.exchangePid ? __srvCtx.player(t.exchangePid)?.name || t.exchangePlayerName : null,
      exchangePos: t.exchangePid ? __srvCtx.player(t.exchangePid)?.pos || t.exchangePlayerPos : null,
      fromName: __srvCtx.tn(t.from) || t.fromName || "\u041A\u043B\u0443\u0431",
      toName: __srvCtx.tn(t.to) || t.toName || "\u041A\u043B\u0443\u0431",
      fromLogo: t.from ? __srvCtx.teamLogo(t.from) : "",
      toLogo: t.to ? __srvCtx.teamLogo(t.to) : ""
    })),
    allTransfers: [...__srvCtx.db.transfers || []]
      .sort((a, b) => {
        const ta = Number(a?.at) || Date.parse(a?.executedAt || a?.respondedAt || a?.date || "") || 0;
        const tb = Number(b?.at) || Date.parse(b?.executedAt || b?.respondedAt || b?.date || "") || 0;
        return tb - ta;
      })
      .slice(0, 400)
      .map((t) => ({
        ...t,
        pName: __srvCtx.player(t.pid)?.name || t.playerName,
        pos: __srvCtx.player(t.pid)?.pos || t.pos || "\u0426\u041F",
        exchangePName: t.exchangePid ? __srvCtx.player(t.exchangePid)?.name || t.exchangePlayerName : null,
        exchangePos: t.exchangePid ? __srvCtx.player(t.exchangePid)?.pos || t.exchangePlayerPos : null,
        fromName: __srvCtx.tn(t.from) || t.fromName || "\u041A\u043B\u0443\u0431",
        toName: __srvCtx.tn(t.to) || t.toName || "\u041A\u043B\u0443\u0431",
        fromLogo: t.from ? __srvCtx.teamLogo(t.from) : "",
        toLogo: t.to ? __srvCtx.teamLogo(t.to) : ""
      })),
    foreignOffers: [...(__srvCtx.db.foreignOffers || [])]
      .sort((a, b) => (Date.parse(b?.date || "") || 0) - (Date.parse(a?.date || "") || 0))
      .slice(0, 150)
      .map((o) => {
        const enriched = __srvCtx.enrichForeignOfferForClient(o);
        const c = __srvCtx.team(o.clubId);
        return {
          ...enriched,
          clubName: c?.name || o.clubName || o.clubId,
          clubLogo: o.clubId ? __srvCtx.teamLogo(o.clubId) : "",
          comp: c?.comp || o.comp || "rpl",
        };
      }),
    foreignScoutDecisions: [...(__srvCtx.db.foreignScoutDecisions || [])].slice(-40).reverse()
  });
});
__srvCtx.app.get("/api/admin/participants", __srvCtx.admin, (_req, res) => {
  __srvCtx.ensureTeamCodes();
  __srvCtx.pruneInactivePresence();
  const now = Date.now();
  const curSeason = __srvCtx.S();
  const activeMode = __srvCtx.db.settings?.timeMode || "game";
  const allScheduledSeasonFx = __srvCtx.seasonFx().filter((f) => f.status === "scheduled");

  const sessionMap = new Map<string, { count: number; lastAt: number }>();
  for (const sess of Object.values(__srvCtx.db.sessions || {}) as any[]) {
    if (sess?.role === "club" && sess.teamId) {
      const cur = sessionMap.get(sess.teamId) || { count: 0, lastAt: 0 };
      cur.count += 1;
      cur.lastAt = Math.max(cur.lastAt, Number(sess.at || 0));
      sessionMap.set(sess.teamId, cur);
    }
  }

  const tgLinksByTeam = new Map<string, number>();
  const primaryTgIdByTeam = new Map<string, string>();
  for (const [tgKey, tid] of Object.entries(__srvCtx.db.telegramClubLinks || {}) as [string, string][]) {
    if (tid) {
      tgLinksByTeam.set(tid, (tgLinksByTeam.get(tid) || 0) + 1);
      if (!primaryTgIdByTeam.has(tid)) {
        const cleanId = String(tgKey).replace(/^tg_/, "");
        if (/^\d+$/.test(cleanId)) primaryTgIdByTeam.set(tid, cleanId);
      }
    }
  }

  const onlineByTeam = new Map<string, { path: string; joinedAt: number; lastPing: number }>();
  for (const c of __srvCtx.activeClientsMap.values()) {
    if (c.role === "club" && (c.teamId || c.team)) {
      const matchedTid = c.teamId || __srvCtx.db.teams.find((tm) => tm.name === c.team)?.id;
      if (matchedTid) {
        const prev = onlineByTeam.get(matchedTid);
        if (!prev || c.lastPing > prev.lastPing) {
          onlineByTeam.set(matchedTid, { path: c.path || "", joinedAt: c.joinedAt || c.lastPing, lastPing: c.lastPing });
        }
      }
    }
  }

  const COMP_ORDER: Record<string, number> = {
    rpl: 0, fnl: 1, media: 2, media_div2: 3, "2la_gold": 4, "2la_silver": 5
  };
  const compRank = (c: string) => COMP_ORDER[c] ?? (c.startsWith("2lb") ? 6 : c === "europe" ? 8 : 7);

  const participants = __srvCtx.db.teams.map((t) => {
    const actRec = __srvCtx.db.clubActivity?.[t.id] || {};
    const sessInfo = sessionMap.get(t.id) || { count: 0, lastAt: 0 };
    const onlineInfo = onlineByTeam.get(t.id) || null;
    const ownerProf = __srvCtx.db.ownerProfiles?.[`club:${t.id}`] || null;
    const ownerName = ownerProf?.customName || ownerProf?.displayName || "";
    const telegramUsername = ownerProf?.telegramUsername || "";
    const tgId = String(ownerProf?.telegramId || primaryTgIdByTeam.get(t.id) || "");
    const tgLinked = Boolean(tgId || (tgLinksByTeam.get(t.id) || 0) > 0);

    const teamScheduled = allScheduledSeasonFx
      .filter((f) => f.home === t.id || f.away === t.id)
      .sort((a, b) => {
        if (activeMode === "real") {
          const da = __srvCtx.realAt(a).getTime(), dbTime = __srvCtx.realAt(b).getTime();
          if (da !== dbTime) return da - dbTime;
        }
        return (String(a.date || "") + String(a.time || "")).localeCompare(String(b.date || "") + String(b.time || ""));
      });

    let latestLineupAt = Number(actRec.lastLineupAt || 0);
    const lineupEntries = teamScheduled.map((f) => {
      const intra = __srvCtx.isIntraSquad(f);
      let submitted = false;
      let savedAt = 0;
      let partial = false;
      if (intra) {
        const lh = __srvCtx.db.lineups?.[__srvCtx.lineupKey(f, t.id, "home")] || null;
        const la = __srvCtx.db.lineups?.[__srvCtx.lineupKey(f, t.id, "away")] || null;
        submitted = Boolean(lh && la);
        partial = Boolean((lh || la) && !(lh && la));
        savedAt = Math.max(Number(lh?.at || 0), Number(la?.at || 0));
      } else {
        const l = __srvCtx.db.lineups?.[__srvCtx.lineupKey(f, t.id)] || __srvCtx.db.lineups?.[f.id + ":" + t.id] || null;
        submitted = Boolean(l);
        savedAt = Number(l?.at || 0);
      }
      if (savedAt > latestLineupAt) latestLineupAt = savedAt;
      const oppId = f.home === t.id ? f.away : f.home;
      return {
        id: f.id,
        comp: f.comp,
        compName: __srvCtx.compName(f),
        round: f.round ?? null,
        label: f.label || __srvCtx.roundLabel(f) || "",
        date: f.date || "",
        realDate: f.realDate || f.date || "",
        time: f.time || "",
        realTime: f.realTime || f.time || "",
        opponentName: intra ? "Внутрикомандный матч" : (__srvCtx.tn(oppId) || oppId),
        isHome: f.home === t.id,
        intraSquad: intra,
        submitted,
        partial,
        savedAt: savedAt || null
      };
    });

    // Check historical lineups too in case only done matches had savedAt
    for (const [lk, lv] of Object.entries(__srvCtx.db.lineups || {}) as [string, any][]) {
      if (lk.includes(`:${t.id}`) && Number(lv?.at || 0) > latestLineupAt) {
        latestLineupAt = Number(lv.at);
      }
    }

    const totalScheduled = lineupEntries.length;
    const submittedUpcomingCount = lineupEntries.filter((x) => x.submitted).length;
    let consecutiveSubmittedCount = 0;
    let submittedThrough: any = null;
    for (const entry of lineupEntries) {
      if (!entry.submitted) break;
      consecutiveSubmittedCount += 1;
      submittedThrough = entry;
    }
    const furthestSubmitted = [...lineupEntries].reverse().find((x) => x.submitted) || null;
    const nextMatch = lineupEntries[0] || null;

    // Last seen / login timestamps
    const lastLoginAt = Math.max(Number(actRec.lastLoginAt || 0), sessInfo.lastAt) || null;
    const lastSeenAt = Math.max(
      Number(actRec.lastSeenAt || 0),
      lastLoginAt || 0,
      onlineInfo ? onlineInfo.lastPing : 0
    ) || null;

    let activityStatus: "online" | "active" | "idle" | "inactive" = "inactive";
    if (onlineInfo) {
      activityStatus = "online";
    } else if (lastSeenAt && now - lastSeenAt <= 24 * 3600 * 1000) {
      activityStatus = "active";
    } else if (lastSeenAt && now - lastSeenAt <= 72 * 3600 * 1000) {
      activityStatus = "idle";
    } else if (nextMatch?.submitted && latestLineupAt && now - latestLineupAt <= 48 * 3600 * 1000) {
      activityStatus = "active";
    }

    const seasonSubmitted = !!(__srvCtx.db.settings.squadSubmissions?.[t.id]?.season === curSeason && Array.isArray(__srvCtx.db.squads[t.id]));

    return {
      id: t.id,
      name: t.name,
      comp: t.comp,
      compName: __srvCtx.compOf(t.comp)?.name || t.comp,
      logo: __srvCtx.teamLogo(t.id),
      code: t.code || "",
      ownerName: ownerName && ownerName !== t.name ? ownerName : "",
      telegramUsername,
      tgId,
      tgLinked,
      onlineNow: Boolean(onlineInfo),
      lastPath: onlineInfo?.path || actRec.lastPath || null,
      lastSeenAt,
      lastLoginAt,
      lastLineupAt: latestLineupAt || null,
      visitsCount: Number(actRec.visitsCount || 0) || (lastLoginAt ? 1 : 0),
      activeSessionsCount: sessInfo.count,
      activityStatus,
      seasonSubmitted,
      hasOwner: __srvCtx.isClubOwned(t.id),
      hasOwnerExplicit: typeof t.hasOwner === "boolean" ? t.hasOwner : null,
      squadCount: __srvCtx.squadOf(t.id).length,
      rosterCount: __srvCtx.rosterOf(t.id).length,
      totalScheduled,
      submittedUpcomingCount,
      consecutiveSubmittedCount,
      submittedThroughLabel: submittedThrough ? `${submittedThrough.compName}${submittedThrough.label ? ` · ${submittedThrough.label}` : ""}` : null,
      submittedThroughRound: submittedThrough?.round ?? null,
      submittedThroughDate: submittedThrough ? (activeMode === "real" ? submittedThrough.realDate : submittedThrough.date) : null,
      furthestSubmittedLabel: furthestSubmitted ? `${furthestSubmitted.compName}${furthestSubmitted.label ? ` · ${furthestSubmitted.label}` : ""}` : null,
      furthestSubmittedRound: furthestSubmitted?.round ?? null,
      furthestSubmittedDate: furthestSubmitted ? (activeMode === "real" ? furthestSubmitted.realDate : furthestSubmitted.date) : null,
      nextMatch,
      upcomingFixtures: lineupEntries.slice(0, 10)
    };
  }).sort((a, b) => {
    const cr = compRank(a.comp) - compRank(b.comp);
    if (cr !== 0) return cr;
    return a.name.localeCompare(b.name, "ru");
  });

  const summary = {
    totalClubs: participants.length,
    ownedClubsCount: participants.filter((p) => p.hasOwner).length,
    aiClubsCount: participants.filter((p) => !p.hasOwner).length,
    withCodesCount: participants.filter((p) => Boolean(p.code)).length,
    onlineClubs: participants.filter((p) => p.onlineNow).length,
    totalSiteOnline: __srvCtx.getTotalSiteOnline(),
    active24h: participants.filter((p) => p.activityStatus === "online" || p.activityStatus === "active").length,
    idleCount: participants.filter((p) => p.activityStatus === "idle").length,
    inactiveCount: participants.filter((p) => p.activityStatus === "inactive").length,
    nextMatchSubmitted: participants.filter((p) => p.nextMatch?.submitted).length,
    nextMatchMissing: participants.filter((p) => p.hasOwner && p.nextMatch && !p.nextMatch.submitted).length,
    nextMatchAiAuto: participants.filter((p) => !p.hasOwner && p.nextMatch && !p.nextMatch.submitted).length,
    seasonSubmittedCount: participants.filter((p) => p.seasonSubmitted).length,
    season: curSeason,
    timeMode: activeMode,
    currentGameDate: __srvCtx.getCurrentGameDate()
  };

  res.json({ ok: 1, summary, participants });
});
__srvCtx.app.get("/api/admin/users-rating", __srvCtx.admin, (_req, res) => {
  __srvCtx.ensureTeamCodes();
  __srvCtx.pruneInactivePresence();
  const now = Date.now();
  const curSeason = __srvCtx.S();
  const activeMode = __srvCtx.db.settings?.timeMode || "game";
  const allSeasonFx = __srvCtx.seasonFx();
  const seasonFxIds = new Set(allSeasonFx.map((f: any) => f.id));
  const scheduledSeasonFx = allSeasonFx.filter((f: any) => f.status === "scheduled");

  const sessionMap = new Map<string, { count: number; lastAt: number }>();
  for (const sess of Object.values(__srvCtx.db.sessions || {}) as any[]) {
    if (sess?.role === "club" && sess.teamId) {
      const cur = sessionMap.get(sess.teamId) || { count: 0, lastAt: 0 };
      cur.count += 1;
      cur.lastAt = Math.max(cur.lastAt, Number(sess.at || 0));
      sessionMap.set(sess.teamId, cur);
    }
  }

  const tgLinksByTeam = new Map<string, string[]>();
  const linkedTgIds = new Set<string>();
  for (const [tgKey, tid] of Object.entries(__srvCtx.db.telegramClubLinks || {}) as [string, string][]) {
    const cleanTg = String(tgKey || "").replace(/^tg_/, "").replace(/[^0-9]/g, "");
    if (tid && __srvCtx.team(tid)) {
      const list = tgLinksByTeam.get(tid) || [];
      if (cleanTg && !list.includes(cleanTg)) list.push(cleanTg);
      tgLinksByTeam.set(tid, list);
      if (cleanTg) linkedTgIds.add(cleanTg);
    }
  }

  const onlineByTeam = new Map<string, { path: string; joinedAt: number; lastPing: number }>();
  for (const c of __srvCtx.activeClientsMap.values()) {
    if (c.role === "club" && (c.teamId || c.team)) {
      const matchedTid = c.teamId || __srvCtx.db.teams.find((tm) => tm.name === c.team)?.id;
      if (matchedTid) {
        const prev = onlineByTeam.get(matchedTid);
        if (!prev || c.lastPing > prev.lastPing) {
          onlineByTeam.set(matchedTid, { path: c.path || "", joinedAt: c.joinedAt || c.lastPing, lastPing: c.lastPing });
        }
      }
    }
  }

  // Precompute manual lineups per team in current season
  const manualLineupsByTeam = new Map<string, { total: number; lastAt: number }>();
  for (const [lk, lv] of Object.entries(__srvCtx.db.lineups || {}) as [string, any][]) {
    if (!lv || lv.aiGenerated) continue;
    const colonIdx = lk.indexOf(":");
    if (colonIdx <= 0) continue;
    const fid = lk.slice(0, colonIdx);
    const rest = lk.slice(colonIdx + 1);
    const tid = rest.endsWith(":home") ? rest.slice(0, -5) : rest.endsWith(":away") ? rest.slice(0, -5) : rest;
    if (!tid || !__srvCtx.team(tid)) continue;
    if (seasonFxIds.size && !seasonFxIds.has(fid) && !String(fid).startsWith("fr_")) continue;
    const cur = manualLineupsByTeam.get(tid) || { total: 0, lastAt: 0 };
    cur.total += 1;
    cur.lastAt = Math.max(cur.lastAt, Number(lv.at || 0));
    manualLineupsByTeam.set(tid, cur);
  }

  // Precompute tech defeats per team in current season
  const techDefeatsByTeam = new Map<string, number>();
  for (const f of allSeasonFx) {
    if (!f?.tech) continue;
    if (Array.isArray(f.tech.home) && f.tech.home.length > 0 && f.home) {
      techDefeatsByTeam.set(f.home, (techDefeatsByTeam.get(f.home) || 0) + 1);
    }
    if (Array.isArray(f.tech.away) && f.tech.away.length > 0 && f.away) {
      techDefeatsByTeam.set(f.away, (techDefeatsByTeam.get(f.away) || 0) + 1);
    }
  }

  // Precompute transfers / requests per team
  const transfersByTeam = new Map<string, { count: number; lastAt: number }>();
  const bumpTr = (tid: string, at: any) => {
    if (!tid) return;
    const cur = transfersByTeam.get(tid) || { count: 0, lastAt: 0 };
    cur.count += 1;
    cur.lastAt = Math.max(cur.lastAt, Number(at || 0));
    transfersByTeam.set(tid, cur);
  };
  for (const tr of __srvCtx.db.transfers || []) {
    if (!tr || tr.status === "cancelled") continue;
    if (tr.to && tr.type !== "release") bumpTr(tr.to, tr.at);
    else if (tr.from && tr.type === "release") bumpTr(tr.from, tr.at);
  }
  for (const r of __srvCtx.db.transferRequests || []) {
    if (r?.clubId) bumpTr(r.clubId, r.at || r.createdAt);
  }

  // Precompute friendlies per team
  const friendlyByTeam = new Map<string, { count: number; lastAt: number }>();
  for (const r of __srvCtx.db.friendlyRequests || []) {
    if (!r || !r.clubId) continue;
    const cur = friendlyByTeam.get(r.clubId) || { count: 0, lastAt: 0 };
    cur.count += 1;
    cur.lastAt = Math.max(cur.lastAt, Number(r.at || r.createdAt || 0));
    friendlyByTeam.set(r.clubId, cur);
  }

  // Precompute predictions & interviews by actorKey
  const predsByActor = new Map<string, { count: number; lastAt: number }>();
  for (const p of __srvCtx.db.predictions || []) {
    if (!p?.actorKey) continue;
    if (p.season && p.season !== curSeason) continue;
    const cur = predsByActor.get(p.actorKey) || { count: 0, lastAt: 0 };
    cur.count += 1;
    cur.lastAt = Math.max(cur.lastAt, Number(p.at || p.createdAt || 0));
    predsByActor.set(p.actorKey, cur);
  }

  const interviewsByActor = new Map<string, number>();
  for (const mRec of Object.values(__srvCtx.db.interviewUsage || {}) as any[]) {
    if (!mRec || typeof mRec !== "object") continue;
    for (const [ak, val] of Object.entries(mRec) as [string, any][]) {
      interviewsByActor.set(ak, (interviewsByActor.get(ak) || 0) + Number(val?.count || 0));
    }
  }

  const calcScoreAndTier = (metrics: {
    onlineNow: boolean;
    lastSeenAt: number | null;
    visitsCount: number;
    lineupsSubmittedTotal: number;
    submittedUpcomingCount: number;
    seasonSubmitted: boolean;
    transfersCount: number;
    friendlyCount: number;
    predictionsCount: number;
    adsCount: number;
    interviewsCount: number;
    techDefeatsCount: number;
    nextMatchSubmitted: boolean;
    hasClub: boolean;
  }) => {
    const ageMs = metrics.lastSeenAt ? Math.max(0, now - metrics.lastSeenAt) : Infinity;
    let recencyPts = 0;
    if (metrics.onlineNow || ageMs <= 6 * 3600 * 1000) recencyPts = 35;
    else if (ageMs <= 24 * 3600 * 1000) recencyPts = 25;
    else if (ageMs <= 72 * 3600 * 1000) recencyPts = 14;
    else if (ageMs <= 7 * 24 * 3600 * 1000) recencyPts = 6;

    const visitsPts = Math.min(40, metrics.visitsCount * 2);
    const lineupsPts =
      Math.min(120, metrics.lineupsSubmittedTotal * 6) +
      Math.min(30, metrics.submittedUpcomingCount * 4) +
      (metrics.seasonSubmitted ? 15 : 0);
    const managementPts =
      Math.min(40, metrics.transfersCount * 4) +
      Math.min(20, metrics.friendlyCount * 3);
    const interactivePts =
      Math.min(60, metrics.predictionsCount * 3) +
      Math.min(40, metrics.adsCount * 2) +
      Math.min(30, metrics.interviewsCount * 3);
    const techPenalty = metrics.techDefeatsCount * 15;

    const score = Math.max(0, Math.round(recencyPts + visitsPts + lineupsPts + managementPts + interactivePts - techPenalty));

    let tier: "top" | "active" | "low" | "inactive" = "inactive";
    if (score >= 80 || (metrics.onlineNow && score >= 45)) {
      tier = "top";
    } else if (score >= 35 || metrics.onlineNow || ageMs <= 24 * 3600 * 1000) {
      tier = "active";
    } else if (score >= 12 || ageMs <= 72 * 3600 * 1000) {
      tier = "low";
    }

    const daysSinceSeen = metrics.lastSeenAt ? Math.floor(ageMs / (24 * 3600 * 1000)) : null;
    const removalCandidate = Boolean(
      metrics.hasClub && (
        tier === "inactive" ||
        (daysSinceSeen !== null && daysSinceSeen >= 4 && !metrics.nextMatchSubmitted) ||
        (metrics.techDefeatsCount >= 2 && tier !== "top")
      )
    );

    return {
      score,
      tier,
      daysSinceSeen,
      removalCandidate,
      breakdown: {
        recencyPts,
        visitsPts,
        lineupsPts,
        managementPts,
        interactivePts,
        techPenalty
      }
    };
  };

  const rows: any[] = [];
  const coveredTgIds = new Set<string>();

  for (const t of __srvCtx.db.teams) {
    if (__srvCtx.ntTypeOfTid(t.id) || t.national || t.nationalForeign) continue;
    const owned = __srvCtx.isClubOwned(t.id);
    const actRec = __srvCtx.db.clubActivity?.[t.id] || {};
    const sessInfo = sessionMap.get(t.id) || { count: 0, lastAt: 0 };
    const onlineInfo = onlineByTeam.get(t.id) || null;
    const ownerProf = __srvCtx.db.ownerProfiles?.[`club:${t.id}`] || null;
    const linkedTgs = tgLinksByTeam.get(t.id) || [];
    const hasSignal = owned || Boolean(sessInfo.count > 0 || linkedTgs.length > 0 || actRec.lastSeenAt || actRec.lastLoginAt || ownerProf);
    if (!hasSignal) continue;

    const tgId = String(ownerProf?.telegramId || linkedTgs[0] || "").replace(/[^0-9]/g, "");
    if (tgId) coveredTgIds.add(tgId);
    for (const ltg of linkedTgs) coveredTgIds.add(ltg);
    const tgRec = tgId ? __srvCtx.db.telegramUsers?.[`tg_${tgId}`] : null;
    const telegramUsername = String(ownerProf?.telegramUsername || tgRec?.username || "").replace(/^@/, "");
    const rawOwnerName = ownerProf?.displayName || tgRec?.displayName || "";
    const ownerName = rawOwnerName && rawOwnerName !== t.name ? rawOwnerName : "";
    const photoUrl = ownerProf?.photoUrl || tgRec?.photoUrl || "";

    const teamScheduled = scheduledSeasonFx.filter((f: any) => f.home === t.id || f.away === t.id);
    let submittedUpcomingCount = 0;
    let nextMatchSubmitted = false;
    let latestLineupAt = Math.max(Number(actRec.lastLineupAt || 0), manualLineupsByTeam.get(t.id)?.lastAt || 0);
    const sortedSched = [...teamScheduled].sort((a: any, b: any) => {
      if (activeMode === "real") return __srvCtx.realAt(a).getTime() - __srvCtx.realAt(b).getTime();
      return (String(a.date || "") + String(a.time || "")).localeCompare(String(b.date || "") + String(b.time || ""));
    });
    sortedSched.forEach((f: any, idx: number) => {
      const intra = __srvCtx.isIntraSquad(f);
      const sub = intra
        ? Boolean(__srvCtx.db.lineups?.[__srvCtx.lineupKey(f, t.id, "home")] && __srvCtx.db.lineups?.[__srvCtx.lineupKey(f, t.id, "away")])
        : Boolean(__srvCtx.db.lineups?.[__srvCtx.lineupKey(f, t.id)] || __srvCtx.db.lineups?.[f.id + ":" + t.id]);
      if (sub) submittedUpcomingCount += 1;
      if (idx === 0) nextMatchSubmitted = sub;
    });

    const actorKeys = [`club:${t.id}`];
    if (tgId) actorKeys.push(`user:tg_${tgId}`);

    let predictionsCount = 0;
    let lastPredAt = 0;
    let interviewsCount = 0;
    for (const ak of actorKeys) {
      const pr = predsByActor.get(ak);
      if (pr) {
        predictionsCount += pr.count;
        lastPredAt = Math.max(lastPredAt, pr.lastAt);
      }
      interviewsCount += interviewsByActor.get(ak) || 0;
    }

    const spState = __srvCtx.db.sponsorCycles?.[t.id];
    const spHistory = Array.isArray(spState?.history) ? spState.history : [];
    const lastSponsorAt = spHistory.length ? Math.max(...spHistory.map((h: any) => Number(h?.at || 0))) : 0;
    const wallet = __srvCtx.db.predictionWallets?.[`club:${t.id}`] || (tgId ? __srvCtx.db.predictionWallets?.[`user:tg_${tgId}`] : null);
    const walletAdsEst = Math.max(0, Math.round(Number(wallet?.totalEarnedCoins || 0) - 20));
    const adsCount = spHistory.length + walletAdsEst;
    const lastWalletAt = wallet?.lastAdAt ? Math.max(0, ...Object.values(wallet.lastAdAt).map((v: any) => Number(v || 0))) : 0;

    const trInfo = transfersByTeam.get(t.id) || { count: 0, lastAt: 0 };
    const frInfo = friendlyByTeam.get(t.id) || { count: 0, lastAt: 0 };
    const lineupsSubmittedTotal = manualLineupsByTeam.get(t.id)?.total || 0;
    const techDefeatsCount = techDefeatsByTeam.get(t.id) || 0;
    const seasonSubmitted = !!(__srvCtx.db.settings.squadSubmissions?.[t.id]?.season === curSeason && Array.isArray(__srvCtx.db.squads[t.id]));

    const lastLoginAt = Math.max(Number(actRec.lastLoginAt || 0), sessInfo.lastAt) || null;
    const tgUpdatedAt = tgRec?.updatedAt ? (Date.parse(tgRec.updatedAt) || 0) : 0;
    const lastSeenAt = Math.max(
      Number(actRec.lastSeenAt || 0),
      lastLoginAt || 0,
      onlineInfo ? onlineInfo.lastPing : 0,
      latestLineupAt || 0,
      lastPredAt,
      lastSponsorAt,
      lastWalletAt,
      trInfo.lastAt,
      frInfo.lastAt,
      tgUpdatedAt
    ) || null;
    const visitsCount = Number(actRec.visitsCount || 0) || (lastLoginAt ? 1 : 0);

    const calc = calcScoreAndTier({
      onlineNow: Boolean(onlineInfo),
      lastSeenAt,
      visitsCount,
      lineupsSubmittedTotal,
      submittedUpcomingCount,
      seasonSubmitted,
      transfersCount: trInfo.count,
      friendlyCount: frInfo.count,
      predictionsCount,
      adsCount,
      interviewsCount,
      techDefeatsCount,
      nextMatchSubmitted,
      hasClub: true
    });

    rows.push({
      id: `club:${t.id}`,
      kind: "club",
      teamId: t.id,
      teamName: t.name,
      teamLogo: __srvCtx.teamLogo(t.id),
      comp: t.comp,
      compName: __srvCtx.compOf(t.comp)?.name || t.comp,
      hasOwner: owned,
      code: t.code || "",
      displayName: ownerName || (telegramUsername ? `@${telegramUsername}` : (owned ? `Менеджер «${t.name}»` : `Бывш. сессия «${t.name}»`)),
      ownerName,
      telegramUsername,
      tgId,
      tgLinked: Boolean(tgId || linkedTgs.length > 0),
      photoUrl,
      onlineNow: Boolean(onlineInfo),
      lastSeenAt,
      lastLoginAt,
      lastLineupAt: latestLineupAt || null,
      visitsCount,
      activeSessionsCount: sessInfo.count,
      lineupsSubmittedTotal,
      submittedUpcomingCount,
      totalScheduled: teamScheduled.length,
      nextMatchSubmitted,
      seasonSubmitted,
      transfersCount: trInfo.count,
      friendlyCount: frInfo.count,
      predictionsCount,
      adsCount,
      interviewsCount,
      techDefeatsCount,
      ...calc
    });
  }

  // Also include non-club Telegram / spectator / prediction users
  const spectatorKeys = new Set<string>();
  for (const [tgKey, tgU] of Object.entries(__srvCtx.db.telegramUsers || {}) as [string, any][]) {
    const cleanTg = String(tgU?.tgId || tgKey).replace(/^tg_/, "").replace(/[^0-9]/g, "");
    if (!cleanTg || coveredTgIds.has(cleanTg) || linkedTgIds.has(cleanTg)) continue;
    spectatorKeys.add(`user:tg_${cleanTg}`);
  }
  for (const [ak, prof] of Object.entries(__srvCtx.db.ownerProfiles || {}) as [string, any][]) {
    if (!ak.startsWith("user:")) continue;
    const cleanTg = String(prof?.telegramId || (ak.startsWith("user:tg_") ? ak.slice(8) : "")).replace(/[^0-9]/g, "");
    if (cleanTg && (coveredTgIds.has(cleanTg) || linkedTgIds.has(cleanTg))) continue;
    spectatorKeys.add(ak);
  }
  for (const ak of Object.keys(__srvCtx.db.predictionWallets || {})) {
    if (!ak.startsWith("user:")) continue;
    const cleanTg = ak.startsWith("user:tg_") ? ak.slice(8).replace(/[^0-9]/g, "") : "";
    if (cleanTg && (coveredTgIds.has(cleanTg) || linkedTgIds.has(cleanTg))) continue;
    spectatorKeys.add(ak);
  }

  for (const ak of spectatorKeys) {
    const prof = __srvCtx.db.ownerProfiles?.[ak] || {};
    const cleanTg = String(prof?.telegramId || (ak.startsWith("user:tg_") ? ak.slice(8) : "")).replace(/[^0-9]/g, "");
    const tgRec = cleanTg ? __srvCtx.db.telegramUsers?.[`tg_${cleanTg}`] : null;
    const telegramUsername = String(prof?.telegramUsername || tgRec?.username || "").replace(/^@/, "");
    const displayName = String(prof?.displayName || tgRec?.displayName || (telegramUsername ? `@${telegramUsername}` : (cleanTg ? `TG #${cleanTg}` : ak)));
    const photoUrl = String(prof?.photoUrl || tgRec?.photoUrl || "");

    const pr = predsByActor.get(ak);
    const predictionsCount = pr?.count || 0;
    const interviewsCount = interviewsByActor.get(ak) || 0;
    const wallet = __srvCtx.db.predictionWallets?.[ak];
    const adsCount = Math.max(0, Math.round(Number(wallet?.totalEarnedCoins || 0) - 20));
    const lastWalletAt = wallet?.lastAdAt ? Math.max(0, ...Object.values(wallet.lastAdAt).map((v: any) => Number(v || 0))) : 0;
    const tgUpdatedAt = tgRec?.updatedAt ? (Date.parse(tgRec.updatedAt) || 0) : 0;
    const profUpdatedAt = prof?.updatedAt ? (Date.parse(prof.updatedAt) || 0) : 0;
    const lastSeenAt = Math.max(tgUpdatedAt, profUpdatedAt, pr?.lastAt || 0, lastWalletAt) || null;

    const calc = calcScoreAndTier({
      onlineNow: false,
      lastSeenAt,
      visitsCount: Math.max(lastSeenAt ? 1 : 0, Math.min(20, Math.ceil((predictionsCount + adsCount) / 2))),
      lineupsSubmittedTotal: 0,
      submittedUpcomingCount: 0,
      seasonSubmitted: false,
      transfersCount: 0,
      friendlyCount: 0,
      predictionsCount,
      adsCount,
      interviewsCount,
      techDefeatsCount: 0,
      nextMatchSubmitted: false,
      hasClub: false
    });

    rows.push({
      id: ak,
      kind: "spectator",
      teamId: null,
      teamName: "",
      teamLogo: "",
      comp: "",
      compName: "Зритель / Прогнозы",
      hasOwner: false,
      code: "",
      displayName,
      ownerName: displayName,
      telegramUsername,
      tgId: cleanTg,
      tgLinked: Boolean(cleanTg),
      photoUrl,
      onlineNow: false,
      lastSeenAt,
      lastLoginAt: lastSeenAt,
      lastLineupAt: null,
      visitsCount: Math.max(lastSeenAt ? 1 : 0, Math.min(20, Math.ceil((predictionsCount + adsCount) / 2))),
      activeSessionsCount: 0,
      lineupsSubmittedTotal: 0,
      submittedUpcomingCount: 0,
      totalScheduled: 0,
      nextMatchSubmitted: false,
      seasonSubmitted: false,
      transfersCount: 0,
      friendlyCount: 0,
      predictionsCount,
      adsCount,
      interviewsCount,
      techDefeatsCount: 0,
      ...calc
    });
  }

  rows.sort((a, b) =>
    (b.score - a.score) ||
    ((b.onlineNow ? 1 : 0) - (a.onlineNow ? 1 : 0)) ||
    (Number(b.lastSeenAt || 0) - Number(a.lastSeenAt || 0)) ||
    String(a.displayName || "").localeCompare(String(b.displayName || ""), "ru")
  );
  rows.forEach((r, idx) => {
    r.rank = idx + 1;
  });

  const clubRows = rows.filter((r) => r.kind === "club");
  const summary = {
    season: curSeason,
    totalUsers: rows.length,
    clubManagersCount: clubRows.length,
    spectatorsCount: rows.length - clubRows.length,
    onlineNowCount: rows.filter((r) => r.onlineNow).length,
    topCount: rows.filter((r) => r.tier === "top").length,
    activeCount: rows.filter((r) => r.tier === "active").length,
    lowCount: rows.filter((r) => r.tier === "low").length,
    inactiveCount: rows.filter((r) => r.tier === "inactive").length,
    removalCandidatesCount: clubRows.filter((r) => r.removalCandidate).length
  };

  res.json({
    ok: 1,
    summary,
    topActive: rows.filter((r) => r.score > 0).slice(0, 10),
    users: rows,
    recentRemovals: Array.isArray(__srvCtx.db.adminRemovedUsersLog) ? __srvCtx.db.adminRemovedUsersLog.slice(0, 25) : []
  });
});
__srvCtx.app.post("/api/admin/settings", __srvCtx.admin, async (req, res) => {
  const b = req.body || {}, s = __srvCtx.db.settings;
  if (!s.keys) s.keys = {};
  if (!s.models) s.models = {};
  const secUpdates: Record<string, any> = {};
  for (const k of ["season", "siteUrl", "yandexVerification", "googleVerification", "bingVerification"]) if (typeof b[k] === "string") s[k] = b[k].trim();
  if (typeof b.yandexMetrikaId === "string") s.yandexMetrikaId = b.yandexMetrikaId.trim().replace(/[^\d]/g, "").slice(0, 20);
  if (typeof b.indexNowKey === "string") s.indexNowKey = b.indexNowKey.trim().replace(/[^a-zA-Z0-9-]/g, "").slice(0, 128);
  if (typeof b.appVersion === "string") {
    const cleanVer = b.appVersion.trim().replace(/^v/i, "").replace(/[^0-9A-Za-z._+-]/g, "").slice(0, 32);
    s.appVersion = cleanVer;
  }
  if (typeof b.tgChat === "string") {
    secUpdates.tgChat = __srvCtx.normalizeTgChat(b.tgChat);
    __srvCtx.tgCooldownUntil = 0;
    __srvCtx.tgLastStatus = { ok: true };
  }
  if (typeof b.tgToken === "string" && !b.tgToken.includes("\u2022")) {
    secUpdates.tgToken = b.tgToken.trim();
    __srvCtx.tgCooldownUntil = 0;
    __srvCtx.tgLastStatus = { ok: true };
  }
  if (typeof b.workerUrl === "string") {
    secUpdates.workerUrl = __srvCtx.normalizeWorkerUrl(b.workerUrl);
  }
  if (b.clearWorkerSecret) {
    secUpdates.workerSecret = "";
  } else if (typeof b.workerSecret === "string") {
    const ws = b.workerSecret.trim();
    if (ws && !ws.includes("\u2022")) secUpdates.workerSecret = ws;
  }
  let databaseUrlChanged = false;
  if (b.clearDatabaseUrl) {
    secUpdates.databaseUrl = "";
    __srvCtx._pgHardcodedManualUrl = "";
    databaseUrlChanged = true;
  } else if (typeof b.databaseUrl === "string") {
    const dbu = __srvCtx.normalizeDbUrlValue(b.databaseUrl);
    if (dbu) {
      secUpdates.databaseUrl = dbu;
      __srvCtx._pgHardcodedManualUrl = "";
      databaseUrlChanged = true;
    }
  }
  if (typeof b.adminCode === "string" && b.adminCode.trim() && !process.env.ADMIN_CODE) {
    s.adminCode = b.adminCode.trim();
    secUpdates.adminCode = s.adminCode;
    __srvCtx.codeReg.admin = s.adminCode;
    __srvCtx.saveCodeRegistry();
  }
  for (const k of ["secPerMin", "breakSec", "maxAiCalls", "aiParallel"]) if (b[k] !== void 0 && +b[k] > 0) s[k] = +b[k]; if (b.squadMax !== void 0) s.squadMax = Math.min(28, Math.max(1, +b.squadMax || 28));
  if (b.aiLeadSec !== void 0 && +b.aiLeadSec >= 0) s.aiLeadSec = Math.min(900, +b.aiLeadSec);
  if (b.chunks !== void 0) s.chunks = 2;
  if (b.auto !== void 0) s.auto = !!b.auto;
  if (b.campsTabEnabled !== void 0) s.campsTabEnabled = !!b.campsTabEnabled;
  if (b.techDefeat !== void 0) s.techDefeat = !!b.techDefeat;
  if (Array.isArray(b.techDefeatComps)) {
    s.techDefeatComps = [...new Set(b.techDefeatComps.map((x) => String(x || "").trim()).filter((x) => x && x !== __srvCtx.FRIENDLY_COMP && x !== "europe" && x !== "national" && x !== "national_u21"))];
  }
  if (b.grounding !== void 0) s.grounding = !!b.grounding;
  if (b.adsgramBlocks && typeof b.adsgramBlocks === "object") {
    s.adsgramBlocks ||= {};
    for (const def of __srvCtx.ADSGRAM_BLOCKS) {
      if (def.key === "player_talk") {
        s.adsgramBlocks[def.key] = __srvCtx.PLAYER_TALK_REQUIRED_BLOCK_ID;
        continue;
      }
      if (typeof b.adsgramBlocks[def.key] === "string") {
        const val = b.adsgramBlocks[def.key].trim().slice(0, 100);
        if (val) s.adsgramBlocks[def.key] = val;
      }
    }
    s.adsgramBlocksSyncedV2 = true;
  }
  if (b.requireAdsgramS2S !== undefined) {
    s.requireAdsgramS2S = !!b.requireAdsgramS2S;
  }
  if (b.flyeroEnabled !== undefined) {
    s.flyeroEnabled = !!b.flyeroEnabled;
  }
  if (b.flyeroIntervalHours !== undefined) {
    const fh = Number(b.flyeroIntervalHours);
    if (Number.isFinite(fh)) s.flyeroIntervalHours = Math.max(0, Math.min(168, Math.round(fh * 100) / 100));
  }
  if (b.flyeroTasksLimit !== undefined) {
    s.flyeroTasksLimit = 1;
  }
  if (b.requireFlyeroOutsideTg !== undefined) {
    s.requireFlyeroOutsideTg = !!b.requireFlyeroOutsideTg;
  }
  if (b.resetFlyeroPasses) {
    __srvCtx.db.flyeroPasses = {};
  }
  if (b.clearFlyeroApiKey) {
    secUpdates.flyeroApiKey = "";
  } else if (typeof b.flyeroApiKey === "string") {
    const fk = __srvCtx.cleanSecretKeyValue(b.flyeroApiKey);
    if (fk) secUpdates.flyeroApiKey = fk;
  }
  if (b.mgramEnabled !== undefined) {
    s.mgramEnabled = !!b.mgramEnabled;
  }
  if (b.clearMgramApiKey) {
    secUpdates.mgramApiKey = "";
  } else if (typeof b.mgramApiKey === "string") {
    const mk = __srvCtx.cleanSecretKeyValue(b.mgramApiKey);
    if (mk) secUpdates.mgramApiKey = mk;
  }
  if (typeof b.systemPrompt === "string") s.systemPrompt = b.systemPrompt.trim() === __srvCtx.SYS_DEFAULT.trim() ? "" : b.systemPrompt;
  if (typeof b.aiPromptNote === "string") s.aiPromptNote = b.aiPromptNote.trim().slice(0, 4e3);
  if (typeof b.aiPromptNoteScope === "string" && ["all", "matches_tv", "matches"].includes(b.aiPromptNoteScope.trim())) {
    s.aiPromptNoteScope = b.aiPromptNoteScope.trim();
  }
  const KEYF = { gemini: ["geminiKeys", "geminiKey"], mistral: ["mistralKeys", "mistralKey"], openrouter: ["openrouterKeys", "openrouterKey"] };
  const MODF = { gemini: "geminiModel", mistral: "mistralModel", openrouter: "openrouterModel" };
  for (const k of ["gemini", "mistral", "openrouter"]) {
    const raw = b.keys?.[k];
    const list = typeof raw === "string" ? raw.split(/[\n,;\s|]+/) : Array.isArray(raw) ? raw : null;
    if (list) {
      const clean = list.map((x) => String(x || "").trim()).filter((x) => x && !x.includes("\u2022"));
      if (clean.length) { secUpdates[KEYF[k][0]] = clean; secUpdates[KEYF[k][1]] = ""; }
      else if (typeof raw === "string" && raw.trim() === "") { secUpdates[KEYF[k][0]] = []; secUpdates[KEYF[k][1]] = ""; }
    }
    if (typeof b.models?.[k] === "string") {
      const mv = b.models[k].trim();
      secUpdates[MODF[k]] = mv
        ? (k === "gemini" ? __srvCtx.resolveGeminiModel(mv) : mv)
        : (k === "gemini" ? __srvCtx.DEFAULT_GEMINI_PRIMARY_MODEL : (k === "mistral" ? __srvCtx.DEFAULT_MISTRAL_PRIMARY_MODEL : ""));
    }
  }
  if (typeof b.models?.mistralFallback === "string") {
    secUpdates.mistralFallbackModel = b.models.mistralFallback.trim() || __srvCtx.DEFAULT_MISTRAL_FALLBACK_MODEL;
  }
  __srvCtx.resetAllAiFailoverState();
  if (Object.keys(secUpdates).length > 0) {
    __srvCtx.saveSecretsFile(secUpdates);
    if (secUpdates.geminiKeys !== void 0) {
      __srvCtx.db.settings.lastAuthFailedKeyIds = [];
      __srvCtx.clearStaleFixtureAiErrors();
    }
  }
  if (databaseUrlChanged) {
    await __srvCtx.initOrReloadDatabaseStorage({ preserveToken: req.tok, preserveSession: req.sess });
  } else {
    __srvCtx.save("settings");
  }
  if (__srvCtx.db.settings.auto) setTimeout(__srvCtx.runAutoStartTick, 50);
  res.json({
    ok: 1,
    secretsFile: "secrets.json",
    geminiCount: __srvCtx.getGeminiKeys().length,
    geminiModel: __srvCtx.getGeminiModel(),
    mistralModel: __srvCtx.HARDCODED.mistralModel,
    mistralFallbackModel: __srvCtx.HARDCODED.mistralFallbackModel,
    hasDatabaseUrl: !!__srvCtx.HARDCODED.databaseUrl,
    databaseUrlMasked: __srvCtx.maskDatabaseUrl(__srvCtx.HARDCODED.databaseUrl),
    pgActive: __srvCtx.pgActive,
    pgError: __srvCtx.pgLastError,
    databaseUrlChanged,
    workerUrl: __srvCtx.workerBase(),
    hasWorkerSecret: !!__srvCtx.HARDCODED.workerSecret,
    hasFlyeroApiKey: !!__srvCtx.resolveFlyeroApiKey(),
    flyeroKeyMasked: __srvCtx.maskSecretKey(__srvCtx.resolveFlyeroApiKey()),
    flyeroEnabled: __srvCtx.db.settings.flyeroEnabled !== false,
    flyeroIntervalHours: Number.isFinite(Number(__srvCtx.db.settings.flyeroIntervalHours)) ? Math.max(0, Math.min(168, Number(__srvCtx.db.settings.flyeroIntervalHours))) : 24,
    flyeroTasksLimit: 1,
    requireFlyeroOutsideTg: !!__srvCtx.db.settings.requireFlyeroOutsideTg,
    hasMgramApiKey: !!__srvCtx.resolveMgramApiKey(),
    mgramKeyMasked: __srvCtx.maskSecretKey(__srvCtx.resolveMgramApiKey()),
    mgramEnabled: __srvCtx.db.settings.mgramEnabled !== false,
    campsTabEnabled: !!__srvCtx.db.settings.campsTabEnabled,
    appVersion: __srvCtx.APP_VERSION
  });
});
__srvCtx.app.post("/api/admin/season", __srvCtx.admin, async (req, res) => {
  let start = String(req.body.start || "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(start)) return __srvCtx.fail(res, "\u0423\u043A\u0430\u0436\u0438\u0442\u0435 \u0434\u0430\u0442\u0443 \u0441\u0442\u0430\u0440\u0442\u0430 (\u0413\u0413\u0413\u0413-\u041C\u041C-\u0414\u0414)");
  if (!/^\d{4}-07-\d{2}$/.test(start)) return __srvCtx.fail(res, "\u041F\u043E \u0438\u0433\u0440\u043E\u0432\u043E\u043C\u0443 \u0432\u0440\u0435\u043C\u0435\u043D\u0438 \u0441\u0435\u0437\u043E\u043D \u043C\u043E\u0436\u043D\u043E \u043D\u0430\u0447\u0438\u043D\u0430\u0442\u044C \u0442\u043E\u043B\u044C\u043A\u043E \u0432 \u0438\u044E\u043B\u0435. \u0420\u0435\u0430\u043B\u044C\u043D\u043E\u0435 \u0432\u0440\u0435\u043C\u044F \u043C\u043E\u0436\u043D\u043E \u0432\u044B\u0431\u0440\u0430\u0442\u044C \u043B\u044E\u0431\u043E\u0435.");
  const name = String(req.body.name || __srvCtx.S()).trim();
  if (__srvCtx.seasonFx().length && __srvCtx.db.settings.season === name && !req.body.force) {
    return __srvCtx.fail(res, "\u0414\u043B\u044F \u044D\u0442\u043E\u0433\u043E \u0441\u0435\u0437\u043E\u043D\u0430 \u0440\u0430\u0441\u043F\u0438\u0441\u0430\u043D\u0438\u0435 \u0443\u0436\u0435 \u0435\u0441\u0442\u044C. \u0418\u0437\u043C\u0435\u043D\u0438\u0442\u0435 \u043D\u0430\u0437\u0432\u0430\u043D\u0438\u0435 \u0441\u0435\u0437\u043E\u043D\u0430 \u0438\u043B\u0438 \u043F\u043E\u0434\u0442\u0432\u0435\u0440\u0434\u0438\u0442\u0435 \u043F\u0435\u0440\u0435\u0441\u043E\u0437\u0434\u0430\u043D\u0438\u0435.");
  }
  await __srvCtx.stabilityCtrl?.ensurePreUpdateBackup(`season_create:${name}`, `Генерация расписания сезона ${name}`);
  if (__srvCtx.db.settings.season === name) __srvCtx.db.fixtures = __srvCtx.db.fixtures.filter((f) => f.season !== name);
  __srvCtx.db.settings.manualDraw = false;
  const realStartBody = String(req.body.realStart || "");
  __srvCtx.genSeason(start, name, { realStart: /^\d{4}-\d{2}-\d{2}$/.test(realStartBody) ? realStartBody : start });
  __srvCtx.save(["settings", "fixtures"]);
  res.json({ ok: 1, fixtures: __srvCtx.seasonFx().length, realStartDate: __srvCtx.db.settings.realStartDate });
});
__srvCtx.app.post("/api/admin/clear-fixtures", __srvCtx.admin, async (req, res) => {
  await __srvCtx.stabilityCtrl?.ensurePreUpdateBackup("clear_fixtures", "Перед очисткой всех турнирных матчей", { includeMatches: true });
  __srvCtx.db.fixtures = [];
  __srvCtx.db.cupState2026 = null;
  __srvCtx.db.settings.manualDraw = true;
  __srvCtx.db.settings.scheduleCleared = true;
  __srvCtx.invalidateAgg();
  __srvCtx.save(["settings", "fixtures", "cupState2026"]);
  res.json({ ok: 1, message: "\u0412\u0441\u0435 \u0442\u0443\u0440\u043D\u0438\u0440\u043D\u044B\u0435 \u043C\u0430\u0442\u0447\u0438 \u043E\u0447\u0438\u0449\u0435\u043D\u044B. \u0411\u0430\u0437\u0430 \u0433\u043E\u0442\u043E\u0432\u0430 \u043A \u043D\u043E\u0432\u043E\u0439 \u0436\u0435\u0440\u0435\u0431\u044C\u0451\u0432\u043A\u0435." });
});
__srvCtx.app.post("/api/admin/team", __srvCtx.admin, (req, res) => {
  const b = req.body;
  let t = b.id && __srvCtx.team(b.id);
  if (b.regen || b.clearCode) return __srvCtx.fail(res, "\u041A\u043E\u0434\u044B \u043A\u043B\u0443\u0431\u043E\u0432 \u0437\u0430\u043A\u0440\u0435\u043F\u043B\u0435\u043D\u044B \u0438 \u043D\u0435 \u043C\u0435\u043D\u044F\u044E\u0442\u0441\u044F", 403);
  if (b.delete) {
    if (!t) return __srvCtx.fail(res, "\u041D\u0435\u0442 \u0442\u0430\u043A\u043E\u0439 \u043A\u043E\u043C\u0430\u043D\u0434\u044B");
    if (__srvCtx.db.fixtures.some((f) => f.home === t.id || f.away === t.id)) return __srvCtx.fail(res, "\u0423 \u043A\u043E\u043C\u0430\u043D\u0434\u044B \u0435\u0441\u0442\u044C \u043C\u0430\u0442\u0447\u0438 \u2014 \u0443\u0434\u0430\u043B\u044F\u0442\u044C \u043D\u0435\u043B\u044C\u0437\u044F");
    for (const pl of __srvCtx.db.players || []) {
      if (pl.teamId === t.id) {
        __srvCtx.removePlayerFromClubUsage(t.id, pl.id);
        pl.teamId = null;
        if (t.comp === "europe") {
          pl.abroadClub = "\u0415\u0432\u0440\u043E\u043F\u0430";
          if (t.country) pl.abroadCountry = t.country;
        }
      }
    }
    if (__srvCtx.db.squads) delete __srvCtx.db.squads[t.id];
    if (__srvCtx.db.tactics) delete __srvCtx.db.tactics[t.id];
    if (Array.isArray(__srvCtx.db.staff)) __srvCtx.db.staff = __srvCtx.db.staff.filter((s) => s.teamId !== t.id);
    for (const st of __srvCtx.db.stadiums || []) {
      if (Array.isArray(st.teamIds) && st.teamIds.includes(t.id)) {
        st.teamIds = st.teamIds.filter((id) => id !== t.id);
        st.teamId = st.teamIds[0] || null;
      } else if (st.teamId === t.id) {
        st.teamId = null;
      }
    }
    __srvCtx.db.teams = __srvCtx.db.teams.filter((x) => x !== t);
    __srvCtx.save(["fixtures", "players", "squads", "tactics", "staff", "stadiums", "teams", "lineups"]);
    return res.json({ ok: 1 });
  }
  if (!String(b.name || "").trim()) return __srvCtx.fail(res, "\u041D\u0443\u0436\u043D\u043E \u043D\u0430\u0437\u0432\u0430\u043D\u0438\u0435");
  const isNew = !t;
  if (!t) {
    t = { id: __srvCtx.uid(), code: "", budget: b.comp === "europe" ? 1e7 : 5e5 };
    __srvCtx.db.teams.push(t);
  }
  const name = b.name.trim();
  const comp = __srvCtx.db.comps.some((c) => c.id === b.comp) ? b.comp : "rpl";
  const isNatComp = comp === "national" || comp === "national_u21";
  const isRusNt = !!__srvCtx.ntTypeOfTid(t.id);
  const logo = b.logo ? b.logo.trim() : (__srvCtx.getTeamLogo(name, null, comp) || (!__srvCtx.isManagedBundledLogo(t.logo) ? (t.logo || "") : ""));
  const parentTeamId = b.parentTeamId && String(b.parentTeamId).trim() !== t.id && __srvCtx.team(String(b.parentTeamId).trim()) ? String(b.parentTeamId).trim() : null;
  const rawCountry = b.country !== void 0 ? String(b.country || "").trim() : (t.country || "");
  const country = rawCountry || (isNatComp ? name.replace(/^сборная\s+/i, "").replace(/\s*u-?21$/i, "").trim() : "");
  const requestedStadiumId = b.stadiumId ? String(b.stadiumId).trim() : "";
  const linkedStadium = requestedStadiumId && requestedStadiumId !== "__new__" ? __srvCtx.findStadiumById(requestedStadiumId) : null;
  const nextCity = (b.city !== void 0 ? String(b.city || "").trim() : "") || (linkedStadium ? linkedStadium.city : (t.city || ""));
  const nextStadiumName = (b.stadium !== void 0 ? String(b.stadium || "").trim() : "") || (linkedStadium ? linkedStadium.name : (t.stadium || "")) || (isNatComp && !isRusNt ? `Национальный стадион (${country || name})` : "");
  const nextLat = b.lat === "" || b.lat == null ? (linkedStadium?.lat ?? t.lat ?? null) : +b.lat;
  const nextLon = b.lon === "" || b.lon == null ? (linkedStadium?.lon ?? t.lon ?? null) : +b.lon;
  Object.assign(t, {
    name,
    comp,
    country,
    logo,
    parentTeamId,
    city: nextCity,
    stadium: nextStadiumName,
    stadiumId: linkedStadium ? linkedStadium.id : (requestedStadiumId === "__new__" ? null : (t.stadiumId || null)),
    lat: nextLat,
    lon: nextLon,
    ...(isNatComp && !isRusNt
      ? { national: "foreign", nationalForeign: true, ...(typeof b.hasOwner === "boolean" ? { hasOwner: b.hasOwner } : (isNew ? { hasOwner: false } : {})) }
      : (typeof b.hasOwner === "boolean" ? { hasOwner: b.hasOwner } : {}))
  });
  if (b.reputation !== void 0 && b.reputation !== "" && b.reputation !== null && Number.isFinite(Number(b.reputation))) {
    t.reputation = Math.max(1, Math.min(100, Math.round(Number(b.reputation))));
  }
  if (!isNatComp && !isRusNt) {
    delete t.national;
    delete t.nationalForeign;
  }
  if (!linkedStadium && t.stadiumId && t.stadium) {
    const existingStad = __srvCtx.findStadiumById(t.stadiumId);
    if (existingStad && (existingStad.teamIds || []).length <= 1) {
      existingStad.name = t.stadium;
      if (t.city) existingStad.city = t.city;
      if (t.country) existingStad.country = t.country;
      if (t.lat != null) existingStad.lat = t.lat;
      if (t.lon != null) existingStad.lon = t.lon;
      existingStad.updatedAt = new Date().toISOString();
    } else if (existingStad && __srvCtx.normStadStr(existingStad.name) !== __srvCtx.normStadStr(t.stadium)) {
      t.stadiumId = null;
    }
  }
  if (isNew && (t.budget == null || isNatComp)) t.budget = isNatComp ? 0 : (comp === "europe" ? 1e7 : 5e5);
  __srvCtx.ensureTeamCodes();
  __srvCtx.ensureStadiumsSynced();
  if (b.fanPoints !== void 0 && b.fanPoints !== "" && b.fanPoints !== null && Number.isFinite(Number(b.fanPoints))) {
    __srvCtx.setClubAdminFanPoints(t.id, Number(b.fanPoints));
  }
  __srvCtx.save(["teams", "stadiums", "clubFanRatings", "settings"]);
  res.json({ ok: 1, team: __srvCtx.pubTeam(t, true) });
});
__srvCtx.app.post("/api/admin/team-reputation", __srvCtx.admin, (req, res) => {
  const tid = String(req.body?.teamId || "").trim();
  const t = tid ? __srvCtx.team(tid) : null;
  if (!t) return __srvCtx.fail(res, "Команда не найдена", 404);
  if (req.body?.reputation !== void 0 && req.body?.reputation !== "" && req.body?.reputation !== null) {
    const rep = Number(req.body.reputation);
    if (!Number.isFinite(rep)) return __srvCtx.fail(res, "Укажите корректное значение репутации (1–100)");
    t.reputation = Math.max(1, Math.min(100, Math.round(rep)));
  }
  if (req.body?.resetFanOffset) {
    if (__srvCtx.db.clubFanRatings?.[t.id]) {
      delete __srvCtx.db.clubFanRatings[t.id].adminFanOffset;
      __srvCtx.getClubFanRatingSummary(__srvCtx.getStadiumActCtx(), t.id);
    }
  } else if (req.body?.fanPoints !== void 0 && req.body?.fanPoints !== "" && req.body?.fanPoints !== null) {
    const fp = Number(req.body.fanPoints);
    if (!Number.isFinite(fp)) return __srvCtx.fail(res, "Укажите корректный народный рейтинг (10–100)");
    __srvCtx.setClubAdminFanPoints(t.id, fp);
  }
  __srvCtx.save(["teams", "clubFanRatings"]);
  res.json({
    ok: 1,
    team: __srvCtx.pubTeam(t, true),
    fanRating: __srvCtx.getClubFanRatingSummary(__srvCtx.getStadiumActCtx(), t.id),
    message: `Репутация клуба «${t.name}» обновлена (${__srvCtx.getTeamReputation(t)}/100)`
  });
});
__srvCtx.app.post("/api/admin/team-owner", __srvCtx.admin, (req, res) => {
  const tid = String(req.body?.teamId || "").trim();
  const t = tid ? __srvCtx.team(tid) : null;
  if (!t) return __srvCtx.fail(res, "Команда не найдена", 404);
  if (__srvCtx.ntTypeOfTid(t.id) || t.national || t.nationalForeign) {
    return __srvCtx.fail(res, "Сборные команды всегда управляются автоматически", 400);
  }
  const hasOwner = !!req.body?.hasOwner;
  t.hasOwner = hasOwner;
  if (!hasOwner && req.body?.clearSessions !== false) {
    for (const [tok, sess] of Object.entries(__srvCtx.db.sessions || {}) as [string, any][]) {
      if (sess?.role === "club" && sess.teamId === t.id) {
        delete __srvCtx.db.sessions[tok];
        __srvCtx.pgDeleteSession(tok);
      }
    }
  }
  if (req.body?.propagateFamily) {
    for (const fid of __srvCtx.clubFamilyOf(t.id)) {
      const ft = __srvCtx.team(fid);
      if (ft && ft.id !== t.id) ft.hasOwner = hasOwner;
    }
  }
  __srvCtx.save("sessions");
  res.json({ ok: 1, team: __srvCtx.pubTeam(t, true), hasOwner: __srvCtx.isClubOwned(t.id) });
});
__srvCtx.app.post("/api/admin/club/remove-user", __srvCtx.admin, (req, res) => {
  const tid = String(req.body?.teamId || "").trim();
  const t = tid ? __srvCtx.team(tid) : null;
  if (!t) return __srvCtx.fail(res, "Команда не найдена", 404);
  if (__srvCtx.ntTypeOfTid(t.id) || t.national || t.nationalForeign) {
    return __srvCtx.fail(res, "Сборные команды управляются только автоматически", 400);
  }
  const rotateCode = req.body?.rotateCode !== false;
  const propagateFamily = !!req.body?.propagateFamily;
  const clearActivity = req.body?.clearActivity !== false;
  const clearOwnerProfile = req.body?.clearOwnerProfile !== false;
  const reason = __srvCtx.cleanTxt(req.body?.reason || "Неактивность / решение администратора", 140);

  __srvCtx.ensureTeamCodes();
  const targetIds = propagateFamily ? [...new Set([t.id, ...__srvCtx.clubFamilyOf(t.id)])] : [t.id];
  const primaryProf = __srvCtx.db.ownerProfiles?.[`club:${t.id}`] || null;
  let primaryTgId = String(primaryProf?.telegramId || "").replace(/[^0-9]/g, "");
  let primaryTgUsername = String(primaryProf?.telegramUsername || "").replace(/^@/, "");
  if (!primaryTgId && __srvCtx.db.telegramClubLinks) {
    for (const [tgKey, linkedTid] of Object.entries(__srvCtx.db.telegramClubLinks) as [string, string][]) {
      if (linkedTid === t.id) {
        primaryTgId = String(tgKey).replace(/^tg_/, "").replace(/[^0-9]/g, "");
        break;
      }
    }
  }
  if (primaryTgId && !primaryTgUsername) {
    primaryTgUsername = String(__srvCtx.db.telegramUsers?.[`tg_${primaryTgId}`]?.username || "").replace(/^@/, "");
  }
  const removedOwnerName = String(
    primaryProf?.displayName ||
    (primaryTgId ? __srvCtx.db.telegramUsers?.[`tg_${primaryTgId}`]?.displayName : "") ||
    ""
  ).trim();

  let sessionsCleared = 0;
  let tgLinksRemoved = 0;
  let codesRotated = 0;
  const usedCodes = new Set(Object.values(__srvCtx.codeReg.clubs || {}).map(__srvCtx.codeKey));
  if (__srvCtx.codeReg.admin) usedCodes.add(__srvCtx.codeKey(__srvCtx.codeReg.admin));
  for (const tm of __srvCtx.db.teams || []) {
    if (tm?.code) usedCodes.add(__srvCtx.codeKey(tm.code));
  }

  for (const targetId of targetIds) {
    const tm = __srvCtx.team(targetId);
    if (!tm || __srvCtx.ntTypeOfTid(tm.id) || tm.national || tm.nationalForeign) continue;
    tm.hasOwner = false;

    for (const [tok, sess] of Object.entries(__srvCtx.db.sessions || {}) as [string, any][]) {
      if (sess?.role === "club" && sess.teamId === tm.id) {
        delete __srvCtx.db.sessions[tok];
        __srvCtx.pgDeleteSession(tok);
        sessionsCleared++;
      }
    }

    for (const c of __srvCtx.activeClientsMap.values()) {
      if (c.role === "club" && c.teamId === tm.id) {
        c.role = "guest";
        c.teamId = "";
        c.team = "";
      }
    }

    if (__srvCtx.db.telegramClubLinks && typeof __srvCtx.db.telegramClubLinks === "object") {
      for (const [tgKey, linkedTid] of Object.entries(__srvCtx.db.telegramClubLinks) as [string, string][]) {
        if (linkedTid === tm.id) {
          delete __srvCtx.db.telegramClubLinks[tgKey];
          tgLinksRemoved++;
        }
      }
    }

    if (clearOwnerProfile && __srvCtx.db.ownerProfiles) {
      delete __srvCtx.db.ownerProfiles[`club:${tm.id}`];
    }
    if (clearActivity && __srvCtx.db.clubActivity) {
      delete __srvCtx.db.clubActivity[tm.id];
    }

    if (rotateCode) {
      let freshCode = "";
      while (!freshCode || usedCodes.has(__srvCtx.codeKey(freshCode))) {
        freshCode = __srvCtx.mkCode();
      }
      usedCodes.add(__srvCtx.codeKey(freshCode));
      tm.code = freshCode;
      __srvCtx.codeReg.clubs ||= {};
      __srvCtx.codeReg.clubs[tm.name] = freshCode;
      codesRotated++;
    }
  }

  if (codesRotated > 0) __srvCtx.saveCodeRegistry();

  __srvCtx.db.adminRemovedUsersLog ||= [];
  const logItem = {
    id: __srvCtx.uid(),
    at: Date.now(),
    teamId: t.id,
    teamName: t.name,
    ownerName: removedOwnerName || (primaryTgUsername ? `@${primaryTgUsername}` : "Участник клуба"),
    tgId: primaryTgId || "",
    tgUsername: primaryTgUsername || "",
    reason,
    rotateCode: codesRotated > 0,
    newCode: rotateCode ? t.code : undefined,
    sessionsCleared,
    tgLinksRemoved
  };
  __srvCtx.db.adminRemovedUsersLog.unshift(logItem);
  if (__srvCtx.db.adminRemovedUsersLog.length > 100) __srvCtx.db.adminRemovedUsersLog.length = 100;

  __srvCtx.save(["teams", "sessions", "adminRemovedUsersLog"]);
  res.json({
    ok: 1,
    team: __srvCtx.pubTeam(t, true),
    hasOwner: __srvCtx.isClubOwned(t.id),
    newCode: t.code,
    rotatedCode: codesRotated > 0,
    sessionsCleared,
    tgLinksRemoved,
    affectedTeamIds: targetIds,
    removedInfo: logItem
  });
});
__srvCtx.app.post("/api/admin/import", __srvCtx.admin, async (req, res) => {
  const names = String(req.body.names || "").split(/[\n,;]+/).map((s) => s.trim()).filter(Boolean);
  if (!req.body.teamId || !__srvCtx.team(req.body.teamId)) return __srvCtx.fail(res, "\u0412\u044B\u0431\u0435\u0440\u0438\u0442\u0435 \u043A\u043E\u043C\u0430\u043D\u0434\u0443");
  if (!names.length) return __srvCtx.fail(res, "\u0412\u0441\u0442\u0430\u0432\u044C\u0442\u0435 \u0441\u043F\u0438\u0441\u043E\u043A \u0438\u0433\u0440\u043E\u043A\u043E\u0432");
  await __srvCtx.stabilityCtrl?.ensurePreUpdateBackup("players_import", `Массовый импорт игроков (${__srvCtx.tn(req.body.teamId)}, ${names.length})`);
  try {
    const out = [];
    for (let i = 0; i < names.length; i += 10) {
      out.push(...await __srvCtx.createPlayers(names.slice(i, i + 10), req.body.teamId, __srvCtx.team(req.body.teamId).name));
    }
    const tid = req.body.teamId;
    for (const p of out) {
      if (p.teamId && p.teamId !== tid) __srvCtx.removePlayerFromClubUsage(p.teamId, p.id);
      p.teamId = tid;
      delete p.abroadClub;
      delete p.abroadCountry;
      delete p.formerClub;
      delete p.releasedAt;
      __srvCtx.tryAutoRegisterPlayer(tid, p, true);
    }
    __srvCtx.save(["players", "squads"]);
    res.json({ ok: 1, added: out.length, verified: out.filter((p) => p.verified).length });
  } catch (e) {
    __srvCtx.fail(res, e.message);
  }
});
__srvCtx.app.post("/api/admin/squads/import", __srvCtx.admin, async (req, res) => {
  const text = String(req.body.text || "");
  if (!text.trim()) return __srvCtx.fail(res, "\u0412\u0441\u0442\u0430\u0432\u044C\u0442\u0435 \u0438\u043B\u0438 \u0437\u0430\u0433\u0440\u0443\u0437\u0438\u0442\u0435 \u0444\u0430\u0439\u043B \u0441 \u0441\u043E\u0441\u0442\u0430\u0432\u0430\u043C\u0438");
  const parsed = __srvCtx.parseSquads(text);
  if (!parsed.clubs.length) return __srvCtx.fail(res, "\u0412 \u0444\u0430\u0439\u043B\u0435 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u043E \u043D\u0438 \u043E\u0434\u043D\u043E\u0433\u043E \u043A\u043B\u0443\u0431\u0430. \u041E\u0436\u0438\u0434\u0430\u0435\u0442\u0441\u044F: \xAB\u041A\u043B\u0443\u0431:\xBB, \u0437\u0430\u0442\u0435\u043C \u0441\u0442\u0440\u043E\u043A\u0438 \xAB\u043D\u043E\u043C\u0435\u0440, \u0424\u0418\u041E, \u043F\u043E\u0437\u0438\u0446\u0438\u044F, \u0432\u043E\u0437\u0440\u0430\u0441\u0442 (\u0434\u0430\u0442\u0430 \u0440\u043E\u0436\u0434\u0435\u043D\u0438\u044F), \u0433\u0440\u0430\u0436\u0434\u0430\u043D\u0441\u0442\u0432\u043E\xBB");
  const apply = !!req.body.apply;
  if (apply) {
    await __srvCtx.stabilityCtrl?.ensurePreUpdateBackup("squads_import", `Массовый импорт составов (${parsed.clubs.length} клубов)`);
  }
  const rep = __srvCtx.runImport(__srvCtx.db, parsed, {
    dry: !apply,
    replace: !!req.body.replace,
    staff: req.body.staff !== false,
    overrides: req.body.map && typeof req.body.map === "object" ? req.body.map : {},
    uid: __srvCtx.uid,
    roleTitle: (r) => __srvCtx.STAFF_ROLES?.[r]?.title || r
  });
  if (apply) {
    __srvCtx.syncPlayerAges();
    __srvCtx.invalidateAgg();
    __srvCtx.save(["players", "squads", "staff", "teams"]);
  }
  res.json(rep);
});
__srvCtx.app.get("/api/admin/players", __srvCtx.admin, (req, res) => {
  const q2 = __srvCtx.norm(req.query.q || "");
  const tidF = String(req.query.teamId || "").trim();
  let l = tidF ? __srvCtx.db.players : __srvCtx.db.players.filter((p) => !p.foreignNational);
  if (tidF === "__free__") {
    l = l.filter((p) => !p.teamId && !p.abroadClub && !p.foreignNational);
  } else if (tidF === "__national__") {
    l = l.filter((p) => {
      const tm = p.teamId ? __srvCtx.team(p.teamId) : null;
      return !!(tm && (tm.national || tm.nationalForeign || tm.comp === "national" || tm.comp === "national_u21"));
    });
  } else if (tidF === "__europe__") {
    l = l.filter((p) => !p.foreignNational && ((p.teamId && __srvCtx.team(p.teamId)?.comp === "europe") || !!p.abroadClub));
  } else if (tidF === "__abroad_pool__") {
    l = l.filter((p) => !p.foreignNational && !p.teamId && !!p.abroadClub);
  } else if (tidF) {
    l = l.filter((p) => p.teamId === tidF);
  }
  const exTid = String(req.query.excludeTeamId || "").trim();
  if (exTid) {
    l = l.filter((p) => p.teamId !== exTid);
  }
  const eligible = String(req.query.eligible || "").trim().toLowerCase();
  if (eligible === "u21") {
    const seniorSet = __srvCtx.getSeniorNationalCalledIds();
    l = l.filter((p) => __srvCtx.isRussianNationalEligible(p, "u21") && !seniorSet.has(p.id));
  } else if (eligible === "main" || eligible === "rus") {
    l = l.filter((p) => __srvCtx.isRussianNationalEligible(p, "main"));
  }
  if (q2) l = l.filter((p) => __srvCtx.norm(p.name).includes(q2) || __srvCtx.norm(p.teamId ? __srvCtx.tn(p.teamId) : "").includes(q2) || __srvCtx.norm(p.abroadClub || "").includes(q2) || __srvCtx.norm(p.abroadCountry || "").includes(q2));
  const maxLimit = eligible ? 5000 : 2000;
  const limit = Math.min(maxLimit, Math.max(50, Number(req.query.limit) || (eligible ? 5000 : 300)));
  if (eligible) {
    l = [...l].sort((a, b) => {
      const pa = __srvCtx.NATIONAL_POS_ORDER[String(a.pos || "")] ?? 99;
      const pb = __srvCtx.NATIONAL_POS_ORDER[String(b.pos || "")] ?? 99;
      if (pa !== pb) return pa - pb;
      const ca = __srvCtx.nationalPlayerClubLabel(a);
      const cb = __srvCtx.nationalPlayerClubLabel(b);
      const cmpC = __srvCtx.RU_COLLATOR.compare(ca, cb);
      if (cmpC !== 0) return cmpC;
      const aa = __srvCtx.ageOfPlayer(a) ?? 99;
      const ab = __srvCtx.ageOfPlayer(b) ?? 99;
      if (aa !== ab) return aa - ab;
      return __srvCtx.RU_COLLATOR.compare(String(a.name || ""), String(b.name || ""));
    });
  }
  const compact = req.query.compact === "1";
  const sliced = l.slice(0, limit);
  const loanedAdminPids = !compact
    ? sliced.filter((p) => !!(p.loanFrom || p.loanFromId || p.loanUntil || (p.loanTerm && /аренд/i.test(p.loanTerm)))).map((p) => p.id)
    : [];
  const adminLoanStats = loanedAdminPids.length ? __srvCtx.summarizePlayersSeasonStatsSync(loanedAdminPids) : new Map();
  res.json(sliced.map((p) => {
    if (compact && eligible) {
      const st = __srvCtx.getPlayerNationalStats(p);
      return {
        id: p.id,
        name: p.name,
        pos: p.pos,
        age: __srvCtx.ageOfPlayer(p),
        teamId: p.teamId || null,
        teamName: st.clubLabel,
        abroadClub: p.abroadClub || null,
        abroadCountry: p.abroadCountry || null,
        isAbroad: st.isAbroad,
        matches: st.matches,
        goals: st.goals,
        assists: st.assists,
        avgRating: st.avgRating,
        rating: st.avgRating,
        leagueName: st.leagueName
      };
    }
    const out: any = __srvCtx.pubPlayer(p, null, true);
    const lSt = adminLoanStats.get(p.id);
    if (lSt) {
      out.seasonStats = lSt.season;
      if (p.teamId && lSt.byTeam?.[p.teamId]) out.loanClubStats = lSt.byTeam[p.teamId];
    }
    if (eligible) {
      const st = __srvCtx.getPlayerNationalStats(p);
      out.matches = st.matches;
      out.goals = st.goals;
      out.assists = st.assists;
      out.avgRating = st.avgRating;
      out.rating = st.avgRating;
      out.leagueName = st.leagueName;
    }
    const sis = p.teamId ? __srvCtx.sisterIdsOf(p.teamId) : [];
    if (sis.length) {
      out.familyTargets = sis.map((id) => ({ id, name: __srvCtx.tn(id), isMain: !__srvCtx.team(id)?.parentTeamId && !__srvCtx.isReserveOrYouthName(__srvCtx.tn(id)) }));
    }
    return out;
  }));
});
__srvCtx.app.post("/api/admin/player", __srvCtx.admin, (req, res) => {
  const b = req.body;
  if (b.delete) {
    for (const k of Object.keys(__srvCtx.db.squads)) __srvCtx.db.squads[k] = __srvCtx.db.squads[k].filter((i) => i !== b.id);
    const exDel = __srvCtx.player(b.id);
    if (exDel?.teamId) __srvCtx.removePlayerFromClubUsage(exDel.teamId, b.id);
    __srvCtx.db.players = __srvCtx.db.players.filter((p2) => p2.id !== b.id);
    __srvCtx.save(["squads", "players"]);
    return res.json({ ok: 1 });
  }
  let p = b.id && __srvCtx.player(b.id);
  const hasTeamField = "teamId" in b;
  const rawTid = hasTeamField ? String(b.teamId || "").trim() : void 0;
  const hasAbroadInput = ("abroadClub" in b) && String(b.abroadClub || "").trim().length > 0;
  const isEuropePool = rawTid === "__europe__" || (!rawTid && hasTeamField && hasAbroadInput);
  const resolvedCreateTid = (!isEuropePool && rawTid && __srvCtx.team(rawTid)) ? rawTid : null;
  if (!p) {
    if (!String(b.name || "").trim()) return __srvCtx.fail(res, "\u0423\u043A\u0430\u0436\u0438\u0442\u0435 \u0438\u043C\u044F \u0438\u0433\u0440\u043E\u043A\u0430");
    p = __srvCtx.cardFrom(
      { name: b.name },
      {
        teamId: resolvedCreateTid,
        abroadClub: isEuropePool ? (String(b.abroadClub || "").trim() || "\u0415\u0432\u0440\u043E\u043F\u0430") : (hasAbroadInput ? String(b.abroadClub || "").trim() : null),
        abroadCountry: (isEuropePool || hasAbroadInput) ? String(b.abroadCountry || "").trim() : ""
      }
    );
    __srvCtx.db.players.push(p);
  }
  for (const k of ["name", "born", "nation", "realClub", "style", "stats2y", "form", "character", "news", "otherNationalTeam"]) {
    if (typeof b[k] === "string") p[k] = b[k];
  }
  if (typeof b.pos === "string" && b.pos.trim()) {
    const np = __srvCtx.normPosCode(b.pos);
    p.pos = __srvCtx.POSES.includes(np) ? np : b.pos.trim().toUpperCase();
  }
  if (b.altPositions !== void 0) {
    p.altPositions = __srvCtx.normalizeAltPositions(b.altPositions, p.pos);
  } else {
    p.altPositions = __srvCtx.normalizeAltPositions(p.altPositions, p.pos);
  }
  if (b.num !== void 0 || b.number !== void 0) {
    const n = b.number !== void 0 ? b.number : b.num;
    p.number = n !== "" && n !== null ? Number(n) : null;
    p.num = p.number;
  }
  if (b.playedForOtherNationalTeam !== void 0) {
    p.playedForOtherNationalTeam = !!b.playedForOtherNationalTeam;
  }
  if (b.achievements !== void 0) {
    p.achievements = Array.isArray(b.achievements) ? b.achievements : String(b.achievements).split("\n").map((s) => s.trim()).filter(Boolean);
  }
  if (hasTeamField || ("abroadClub" in b) || ("abroadCountry" in b)) {
    if (isEuropePool || (!hasTeamField && !p.teamId && ("abroadClub" in b || "abroadCountry" in b))) {
      if (p.teamId) __srvCtx.removePlayerFromClubUsage(p.teamId, p.id);
      p.teamId = null;
      const nextAbroad = ("abroadClub" in b) ? String(b.abroadClub || "").trim() : (p.abroadClub || "");
      const finalAbroad = nextAbroad || (isEuropePool ? "\u0415\u0432\u0440\u043E\u043F\u0430" : "");
      if (finalAbroad) {
        p.abroadClub = finalAbroad;
        if ("abroadCountry" in b) {
          const ac = String(b.abroadCountry || "").trim();
          if (ac) p.abroadCountry = ac;
          else delete p.abroadCountry;
        }
        delete p.formerClub;
        delete p.releasedAt;
      } else {
        delete p.abroadClub;
        delete p.abroadCountry;
      }
    } else if (hasTeamField) {
      const nextTid = (rawTid && __srvCtx.team(rawTid)) ? rawTid : null;
      if (p.teamId && p.teamId !== nextTid) __srvCtx.removePlayerFromClubUsage(p.teamId, p.id);
      p.teamId = nextTid;
      delete p.abroadClub;
      delete p.abroadCountry;
      if (nextTid) {
        delete p.formerClub;
        delete p.releasedAt;
        if (b.register !== false) __srvCtx.tryAutoRegisterPlayer(nextTid, p, true);
      }
    }
  } else if (p.teamId && b.register !== false) {
    __srvCtx.tryAutoRegisterPlayer(p.teamId, p, true);
  }
  // Дисквалификация:
  const reqBanComp = b.banComp !== void 0 ? String(b.banComp || "").trim() : void 0;
  const banCompNorm = __srvCtx.normDiscComp(reqBanComp);
  if (b.clearBan) {
    if (b.clearAllBans || !reqBanComp || reqBanComp === "all") {
      p.banLeft = 0;
      p.banByComp = {};
      p.banUntil = null;
      p.banLabel = "";
      p.banReason = "";
    } else if (banCompNorm) {
      if (p.banByComp && typeof p.banByComp === "object") delete p.banByComp[banCompNorm];
      if (!Object.keys(p.banByComp || {}).length && !p.banLeft && b.banUntil === null) {
        p.banUntil = null;
        p.banLabel = "";
        p.banReason = "";
      }
    }
  } else {
    if (banCompNorm) {
      if (b.banLeft !== void 0) {
        const left = Math.max(0, parseInt(b.banLeft, 10) || 0);
        p.banByComp = __srvCtx.cleanBanByComp(p.banByComp);
        if (left > 0) {
          p.banByComp[banCompNorm] = {
            left,
            reason: b.banReason !== void 0 ? String(b.banReason || "").trim() : (p.banByComp[banCompNorm]?.reason || ""),
            label: b.banLabel !== void 0 && String(b.banLabel || "").trim()
              ? String(b.banLabel || "").trim()
              : `${left} ${__srvCtx.ruPlural(left, "\u043C\u0430\u0442\u0447", "\u043C\u0430\u0442\u0447\u0430", "\u043C\u0430\u0442\u0447\u0435\u0439")}`
          };
        } else {
          delete p.banByComp[banCompNorm];
        }
      }
      if (b.banUntil !== void 0) p.banUntil = b.banUntil ? String(b.banUntil).trim() : null;
      if (b.banUntil) {
        if (b.banLabel !== void 0) p.banLabel = String(b.banLabel || "").trim();
        if (b.banReason !== void 0) p.banReason = String(b.banReason || "").trim();
      }
    } else {
      if (b.banLeft !== void 0) p.banLeft = Math.max(0, parseInt(b.banLeft, 10) || 0);
      if (b.banUntil !== void 0) p.banUntil = b.banUntil ? String(b.banUntil).trim() : null;
      if (b.banLabel !== void 0) p.banLabel = String(b.banLabel || "").trim();
      if (b.banReason !== void 0) p.banReason = String(b.banReason || "").trim();
    }
  }

  // Травма:
  if (b.clearInjury || b.injuryActive === false) {
    p.out = null;
  } else if ("out" in b) {
    if (!b.out) {
      p.out = null;
    } else if (typeof b.out === "object" && b.out.until) {
      const dCount = b.out.days ? Math.max(1, Math.round(+b.out.days)) : 1;
      p.out = {
        until: String(b.out.until).trim(),
        days: dCount,
        label: b.out.label ? String(b.out.label).trim() : __srvCtx.daysLabel(dCount),
        reason: b.out.reason ? String(b.out.reason).trim() : (b.out.label ? String(b.out.label).trim() : "Травма")
      };
    }
  }
  __srvCtx.pruneUnavailableFromSavedLineups();
  // Аренда:
  if (b.clearLoan || b.isLoan === false) {
    delete p.loanFrom;
    delete p.loanFromId;
    delete p.loanUntil;
    delete p.loanTerm;
    delete p.mandatoryBuyoutOnRplRetention;
    delete p.mandatoryBuyout;
    delete p.buyoutFee;
    delete p.loanCondition;
  } else if (b.isLoan || b.loanFrom !== void 0 || b.loanUntil !== void 0 || b.loanTerm !== void 0) {
    if (b.loanFrom !== void 0) {
      const lf = String(b.loanFrom || "").trim() || null;
      p.loanFrom = lf;
      if (b.loanFromId === void 0) {
        const matchedTeam = lf ? __srvCtx.db.teams.find((tm) => String(tm.name || "").trim().toLowerCase() === lf.toLowerCase()) : null;
        p.loanFromId = matchedTeam ? matchedTeam.id : null;
      }
    }
    if (b.loanFromId !== void 0) p.loanFromId = String(b.loanFromId || "").trim() || null;
    if (b.loanUntil !== void 0) {
      const lu = __srvCtx.normalizeLoanUntil(b.loanUntil);
      p.loanUntil = lu || null;
    } else if (b.isLoan && !p.loanUntil) {
      p.loanUntil = __srvCtx.computeLoanUntil({ transferType: "loan", baseDate: __srvCtx.getCurrentGameDate() });
    }
    if (b.loanTerm !== void 0) p.loanTerm = String(b.loanTerm || "").trim() || null;
    else if (b.isLoan && !p.loanTerm) p.loanTerm = "\u0410\u0440\u0435\u043D\u0434\u0430";
  }
  p.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
  __srvCtx.save(["teams", "players"]);
  res.json({ ok: 1, player: __srvCtx.pubPlayer(p, null, true) });
});
__srvCtx.app.post("/api/admin/player/move", __srvCtx.admin, (req, res) => {
  const b = req.body || {};
  const rawIds = Array.isArray(b.playerIds) ? b.playerIds : (b.playerId ? [b.playerId] : []);
  const ids = [...new Set(rawIds.map((x) => String(x || "").trim()).filter(Boolean))];
  if (!ids.length) return __srvCtx.fail(res, "\u0412\u044B\u0431\u0435\u0440\u0438\u0442\u0435 \u0445\u043E\u0442\u044F \u0431\u044B \u043E\u0434\u043D\u043E\u0433\u043E \u0438\u0433\u0440\u043E\u043A\u0430");
  const rawTarget = String(b.targetTeamId ?? b.teamId ?? "").trim();
  const isEuropeTarget = rawTarget === "__europe__";
  const isFreeTarget = !rawTarget || rawTarget === "__free__";
  const targetClub = (!isEuropeTarget && !isFreeTarget) ? __srvCtx.team(rawTarget) : null;
  if (!isEuropeTarget && !isFreeTarget && !targetClub) {
    return __srvCtx.fail(res, "\u0426\u0435\u043B\u0435\u0432\u043E\u0439 \u043A\u043B\u0443\u0431 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D", 404);
  }
  const abroadClubName = isEuropeTarget ? (String(b.abroadClub || "").trim() || "\u0415\u0432\u0440\u043E\u043F\u0430") : "";
  const abroadCountryName = isEuropeTarget ? String(b.abroadCountry || "").trim() : "";
  const register = b.register !== false;
  const moved = [];
  for (const pid of ids) {
    const p = __srvCtx.player(pid);
    if (!p) continue;
    if (targetClub) {
      if (p.teamId && p.teamId !== targetClub.id) __srvCtx.removePlayerFromClubUsage(p.teamId, p.id);
      p.teamId = targetClub.id;
      delete p.abroadClub;
      delete p.abroadCountry;
      delete p.formerClub;
      delete p.releasedAt;
      if (register) __srvCtx.tryAutoRegisterPlayer(targetClub.id, p, true);
    } else if (isEuropeTarget) {
      if (p.teamId) __srvCtx.removePlayerFromClubUsage(p.teamId, p.id);
      p.teamId = null;
      p.abroadClub = abroadClubName;
      if (abroadCountryName) p.abroadCountry = abroadCountryName;
      else delete p.abroadCountry;
      delete p.formerClub;
      delete p.releasedAt;
    } else {
      if (p.teamId) __srvCtx.removePlayerFromClubUsage(p.teamId, p.id);
      p.teamId = null;
      delete p.abroadClub;
      delete p.abroadCountry;
    }
    p.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
    moved.push(p);
  }
  if (!moved.length) return __srvCtx.fail(res, "\u0418\u0433\u0440\u043E\u043A\u0438 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u044B", 404);
  __srvCtx.save(["players", "squads"]);
  const destLabel = targetClub ? `\xAB${targetClub.name}\xBB` : (isEuropeTarget ? `\xAB${abroadClubName}\xBB` : "\u0441\u0432\u043E\u0431\u043E\u0434\u043D\u044B\u0435 \u0430\u0433\u0435\u043D\u0442\u044B");
  res.json({
    ok: 1,
    movedCount: moved.length,
    players: moved.map((p) => __srvCtx.pubPlayer(p, null, true)),
    message: moved.length === 1
      ? `${moved[0].name} \u043F\u0435\u0440\u0435\u043C\u0435\u0449\u0451\u043D \u0432 ${destLabel}`
      : `\u041F\u0435\u0440\u0435\u043C\u0435\u0449\u0435\u043D\u043E \u0438\u0433\u0440\u043E\u043A\u043E\u0432: ${moved.length} \u2192 ${destLabel}`
  });
});
__srvCtx.app.post("/api/admin/refresh", __srvCtx.admin, async (req, res) => {
  const names = __srvCtx.squadOf(req.body.teamId).map((p) => p.name);
  if (!__srvCtx.hasLLM()) return __srvCtx.fail(res, "\u041D\u0435\u0442 \u043A\u043B\u044E\u0447\u0435\u0439 \u043D\u0435\u0439\u0440\u043E\u0441\u0435\u0442\u0438");
  let n = 0;
  try {
    for (let i = 0; i < names.length; i += 10) {
      const r = await __srvCtx.llmJSON(__srvCtx.CARD_SYS, `\u0418\u0433\u0440\u043E\u043A\u0438: ${names.slice(i, i + 10).map((x, j) => `${j + 1}. ${x}`).join("; ")}. \u041A\u043B\u0443\u0431: ${__srvCtx.tn(req.body.teamId)}. \u041E\u0431\u043D\u043E\u0432\u0438 \u0430\u043A\u0442\u0443\u0430\u043B\u044C\u043D\u0443\u044E \u0444\u043E\u0440\u043C\u0443 \u0438 \u043D\u043E\u0432\u043E\u0441\u0442\u0438.`, { task: "refresh", temp: 0.3, max: 8e3, grounded: !!__srvCtx.db.settings.grounding && __srvCtx.provList()[0]?.n === "gemini" });
      (r.players || []).forEach((c, j) => {
        const p = __srvCtx.findPlayerByName(names[i + j]);
        if (p && c && c.found !== false) {
          for (const k of ["style", "stats2y", "form", "character", "news"]) if (c[k]) p[k] = c[k];
          if (c.pos) {
            const np = __srvCtx.normPosCode(c.pos);
            if (__srvCtx.POSES.includes(np)) p.pos = np;
          }
          if (c.altPositions !== void 0) p.altPositions = __srvCtx.normalizeAltPositions(c.altPositions, p.pos);
          if (Array.isArray(c.achievements) && c.achievements.length) p.achievements = c.achievements;
          p.verified = true;
          p.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
          n++;
        }
      });
    }
    __srvCtx.save("settings");
    res.json({ ok: 1, updated: n });
  } catch (e) {
    __srvCtx.fail(res, e.message);
  }
});
__srvCtx.app.post("/api/admin/run", __srvCtx.admin, async (req, res) => {
  const b = req.body;
  if (b.fid) {
    const held = (__srvCtx.db.fixtures || []).find((f) => f.id === b.fid);
    if (held && held.status === "generating" && held.hold && await __srvCtx.ensureMatch(held.id)) {
      const heldBlk = __srvCtx.getSeasonBreakBlockReason(held);
      if (heldBlk) return __srvCtx.fail(res, heldBlk, 400);
      clearTimeout(__srvCtx.timers[held.id]);
      __srvCtx.beginLive(held.id);
      return res.json({ full: 1, bg: 0 });
    }
  }
  let list = __srvCtx.seasonFx().filter((f) => f.status === "scheduled");
  if (b.fid) list = (__srvCtx.db.fixtures || []).filter((f) => f.id === b.fid && f.status === "scheduled");
  else if (b.date) list = list.filter((f) => f.date === b.date);
  else if (b.comp && b.round) list = list.filter((f) => f.comp === b.comp && f.round === +b.round);
  else if (b.upto) list = list.filter((f) => f.date <= b.upto);
  else return __srvCtx.fail(res, "\u041D\u0435 \u0443\u043A\u0430\u0437\u0430\u043D\u043E, \u0447\u0442\u043E \u0437\u0430\u043F\u0443\u0441\u043A\u0430\u0442\u044C");
  if (!list.length) return __srvCtx.fail(res, "\u041D\u0435\u0442 \u043C\u0430\u0442\u0447\u0435\u0439 \u0434\u043B\u044F \u0437\u0430\u043F\u0443\u0441\u043A\u0430");
  const allowed = list.filter((f) => !__srvCtx.getSeasonBreakBlockReason(f));
  if (!allowed.length) {
    const firstBlk = list.map((f) => __srvCtx.getSeasonBreakBlockReason(f)).find(Boolean);
    return __srvCtx.fail(res, firstBlk || "Во время зимней или летней паузы могут проводиться только товарищеские матчи и сезонные турниры", 400);
  }
  res.json(await __srvCtx.runBatch(allowed, !!b.force));
});
__srvCtx.app.post("/api/admin/fixture", __srvCtx.admin, (req, res) => {
  const f = __srvCtx.fx(req.body.id);
  if (!f) return __srvCtx.fail(res, "\u041C\u0430\u0442\u0447 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D");
  if (req.body.reset) {
    if (__srvCtx.timers[f.id]) {
      clearTimeout(__srvCtx.timers[f.id]);
      delete __srvCtx.timers[f.id];
    }
    for (let qi = __srvCtx.queue.length - 1; qi >= 0; qi--) {
      if (__srvCtx.queue[qi]?.id === f.id) __srvCtx.queue.splice(qi, 1);
    }
    Object.assign(f, { status: "scheduled", hg: null, ag: null, pen: null, st: null, pos: 0, final: null, tech: null, note: "", motm: null, ht: null, lateGoal75: false, err: "", genProgress: null, hold: null, aiCalls: 0, noAuto: false, autoRetries: 0, autoRetryAt: 0, _genToken: null, _ownerId: null, _ownerAt: 0 });
    const linkedNtReset = __srvCtx.findLinkedNationalMatchByFixture(f);
    if (linkedNtReset) {
      linkedNtReset.m.status = "scheduled";
      linkedNtReset.m.hg = null;
      linkedNtReset.m.ag = null;
      linkedNtReset.m.pen = null;
    }
    try {
      __srvCtx.fs3.unlinkSync(__srvCtx.path3.join(__srvCtx.MDIR, f.id + ".json"));
    } catch {
    }
    __srvCtx.pgDeleteMatch(f.id);
    __srvCtx.mcache.delete(f.id);
    __srvCtx.invalidateAgg();
    if (f.comp === "cup") __srvCtx.advanceCup();
    __srvCtx.saveNow(false, ["fixtures", "cupState2026"]);
    return res.json({ ok: 1, fixture: __srvCtx.pubFx(f) });
  }
  if (req.body.hg !== void 0 && req.body.ag !== void 0) {
    const manualBreakBlk = __srvCtx.getSeasonBreakBlockReason(f);
    if (manualBreakBlk) return __srvCtx.fail(res, manualBreakBlk, 400);
    if (f.status !== "scheduled" && !req.body.force) return __srvCtx.fail(res, "Матч уже сыгран");
    if (__srvCtx.timers[f.id]) {
      clearTimeout(__srvCtx.timers[f.id]);
      delete __srvCtx.timers[f.id];
    }
    for (let qi = __srvCtx.queue.length - 1; qi >= 0; qi--) {
      if (__srvCtx.queue[qi]?.id === f.id) __srvCtx.queue.splice(qi, 1);
    }
    f._genToken = null;
    f._ownerId = null;
    f._ownerAt = 0;
    f.genProgress = null;
    f.tech = null;
    f.note = "";
    f.hg = +req.body.hg;
    f.ag = +req.body.ag;
    f.final = [f.hg, f.ag];
    f.status = "done";
    f.st = null;
    const hadPenManual = !!f.pen;
    const tbManual = __srvCtx.resolveMatchTieBreakerRule(f);
    if (!f.pen && ((f.hg === f.ag && tbManual.hasShootout) || tbManual.alwaysShootout)) {
      f.pen = __srvCtx.shootout(f, __srvCtx.getMatch(f.id), { kicksPerSide: tbManual.shootoutKicks });
    }
    checkPlayoffShootout(f, __srvCtx.getMatch(f.id));
    if (!hadPenManual && f.pen?.kicks?.length) {
      __srvCtx.tgShootout(f);
    }
    const linkedNtDone = __srvCtx.findLinkedNationalMatchByFixture(f);
    if (linkedNtDone) {
      linkedNtDone.m.status = "done";
      linkedNtDone.m.hg = f.hg;
      linkedNtDone.m.ag = f.ag;
      linkedNtDone.m.pen = f.pen || null;
    }
    __srvCtx.settlePredictionsForFixture(__srvCtx.getAdsCtx(), f);
    __srvCtx.invalidateAgg();
    __srvCtx.advanceCup();
    if (String(f.comp || "").startsWith("tournament_")) __srvCtx.advanceSeasonalTournament(__srvCtx.getCampsCtx(), f.comp);
    void __srvCtx.maybeSendRoundAwardsToTg(f);
  }
  const gDate = String(req.body.gameDate || req.body.date || "").trim();
  const rDate = String(req.body.realDate || "").trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(gDate) && gDate !== (f.gameDate || f.date)) {
    const winBlk = __srvCtx.getBreakWindowForDate(gDate);
    if (winBlk && !__srvCtx.isFriendlyFixture(f) && !__srvCtx.isTournamentCompId(f.comp)) {
      const sCfgAfter = Number(__srvCtx.db?.settings?.seasonBreak?.summerConfig?.afterRound || 30);
      const isPostSeasonDecider =
        winBlk.type === "summer" &&
        sCfgAfter >= 30 &&
        (f.comp === "playoff" || f.comp === "playoff_rpl_fnl" || (f.comp === "cup" && (f.cupStage === "superfinal" || f.cupPath === "superfinal")));
      if (!isPostSeasonDecider) {
        return __srvCtx.fail(res, `Нельзя назначить официальный матч на ${gDate}: это даты паузы («${winBlk.name}»), в которую играются только товарищеские матчи и зимние/летние турниры.`, 400);
      }
    }
  }
  const isThisRpl = f.comp === "rpl";
  const isThisCupRpl = __srvCtx.isCupRplPath(f);
  if (isThisRpl || isThisCupRpl) {
    const sameSeasonFx = (__srvCtx.db.fixtures || []).filter((x) => x.id !== f.id && x.season === f.season);
    if (/^\d{4}-\d{2}-\d{2}$/.test(gDate) && gDate !== (f.gameDate || f.date)) {
      const gameConflict = sameSeasonFx.some((x) => (isThisRpl ? __srvCtx.isCupRplPath(x) : x.comp === "rpl") && (x.gameDate || x.date) === gDate);
      if (gameConflict) {
        return __srvCtx.fail(res, isThisRpl ? "\u0412 \u044D\u0442\u0443 \u0438\u0433\u0440\u043E\u0432\u0443\u044E \u0434\u0430\u0442\u0443 \u0443\u0436\u0435 \u0438\u0434\u0451\u0442 \u041A\u0443\u0431\u043E\u043A \u0420\u043E\u0441\u0441\u0438\u0438 (\u041F\u0443\u0442\u044C \u0420\u041F\u041B). \u0412 \u043E\u0434\u0438\u043D \u0434\u0435\u043D\u044C \u043C\u043E\u0436\u0435\u0442 \u0431\u044B\u0442\u044C \u043B\u0438\u0431\u043E \u0420\u041F\u041B, \u043B\u0438\u0431\u043E \u041F\u0443\u0442\u044C \u0420\u041F\u041B." : "\u0412 \u044D\u0442\u0443 \u0438\u0433\u0440\u043E\u0432\u0443\u044E \u0434\u0430\u0442\u0443 \u0443\u0436\u0435 \u0437\u0430\u043F\u043B\u0430\u043D\u0438\u0440\u043E\u0432\u0430\u043D\u044B \u043C\u0430\u0442\u0447\u0438 \u0420\u041F\u041B. \u0412 \u043E\u0434\u0438\u043D \u0434\u0435\u043D\u044C \u043C\u043E\u0436\u0435\u0442 \u0431\u044B\u0442\u044C \u043B\u0438\u0431\u043E \u0420\u041F\u041B, \u043B\u0438\u0431\u043E \u041F\u0443\u0442\u044C \u0420\u041F\u041B.");
      }
    }
    if (/^\d{4}-\d{2}-\d{2}$/.test(rDate) && rDate !== f.realDate) {
      const realConflict = sameSeasonFx.some((x) => (isThisRpl ? __srvCtx.isCupRplPath(x) : x.comp === "rpl") && x.realDate === rDate);
      if (realConflict) {
        return __srvCtx.fail(res, isThisRpl ? "\u0412 \u044D\u0442\u043E\u0442 \u0434\u0435\u043D\u044C (\u041C\u0421\u041A) \u0443\u0436\u0435 \u0438\u0434\u0451\u0442 \u041A\u0443\u0431\u043E\u043A \u0420\u043E\u0441\u0441\u0438\u0438 (\u041F\u0443\u0442\u044C \u0420\u041F\u041B). \u0412 \u043E\u0434\u0438\u043D \u0434\u0435\u043D\u044C \u043C\u043E\u0436\u0435\u0442 \u0431\u044B\u0442\u044C \u043B\u0438\u0431\u043E \u0420\u041F\u041B, \u043B\u0438\u0431\u043E \u041F\u0443\u0442\u044C \u0420\u041F\u041B." : "\u0412 \u044D\u0442\u043E\u0442 \u0434\u0435\u043D\u044C (\u041C\u0421\u041A) \u0443\u0436\u0435 \u0437\u0430\u043F\u043B\u0430\u043D\u0438\u0440\u043E\u0432\u0430\u043D\u044B \u043C\u0430\u0442\u0447\u0438 \u0420\u041F\u041B. \u0412 \u043E\u0434\u0438\u043D \u0434\u0435\u043D\u044C \u043C\u043E\u0436\u0435\u0442 \u0431\u044B\u0442\u044C \u043B\u0438\u0431\u043E \u0420\u041F\u041B, \u043B\u0438\u0431\u043E \u041F\u0443\u0442\u044C \u0420\u041F\u041B.");
      }
    }
  }
  const prevGameDate = String(f.gameDate || f.date || "").trim();
  const prevEffectiveRealDate = String(f.realDate || f.date || "").trim();
  const prevEffectiveRealTime = String(f.realTime || f.time || "").trim();
  let gameDateChanged = false;
  if (/^\d{4}-\d{2}-\d{2}$/.test(gDate)) {
    if (prevGameDate && prevGameDate !== gDate) gameDateChanged = true;
    f.gameDate = gDate;
    f.date = gDate;
    f.manualSchedule = true;
  }
  let gTime = String(req.body.gameTime || req.body.time || "").trim();
  if (/^\d{1,2}:\d{2}$/.test(gTime)) {
    if (gTime.length === 4) gTime = "0" + gTime;
    f.gameTime = gTime;
    f.time = gTime;
    f.manualSchedule = true;
  }
  let realSchedChanged = false;
  let realScheduleMoved = false;
  if (/^\d{4}-\d{2}-\d{2}$/.test(rDate)) {
    if (f.realDate !== rDate) realSchedChanged = true;
    if (prevEffectiveRealDate && prevEffectiveRealDate !== rDate) realScheduleMoved = true;
    f.realDate = rDate;
    f.manualSchedule = true;
  }
  let rTime = String(req.body.realTime || "").trim();
  if (/^\d{1,2}:\d{2}(?::\d{2})?$/.test(rTime)) {
    if (/^\d:/.test(rTime)) rTime = "0" + rTime;
    if (f.realTime !== rTime) realSchedChanged = true;
    if (prevEffectiveRealTime && prevEffectiveRealTime.slice(0, 5) !== rTime.slice(0, 5)) realScheduleMoved = true;
    f.realTime = rTime;
    f.manualSchedule = true;
  }
  if (req.body.postponed !== void 0) {
    f.postponed = !!req.body.postponed;
    f.manualSchedule = true;
    if (f.postponed && f.status !== "done") {
      f.postponedAt = Date.now();
      if (!f.origRealDate) f.origRealDate = prevEffectiveRealDate;
      if (!f.origRealTime) f.origRealTime = prevEffectiveRealTime;
      if (!f.origGameDate) f.origGameDate = prevGameDate;
    } else if (!f.postponed) {
      delete f.postponedAt;
    }
  }
  if (typeof req.body.aiNote === "string") {
    f.aiNote = req.body.aiNote.trim().slice(0, 1500);
    __srvCtx.invalidateAgg();
  }
  if (realSchedChanged) {
    f.noAuto = false;
    f.err = "";
    f.autoRetries = 0;
    f.autoRetryAt = 0;
    if (f.status === "generating" && f.hold) {
      clearTimeout(__srvCtx.timers[f.id]);
      delete __srvCtx.timers[f.id];
      const newStart = __srvCtx.realAt(f).getTime();
      const waitMs = newStart - Date.now();
      const leadMs = (__srvCtx.db.settings.aiLeadSec !== void 0 ? +__srvCtx.db.settings.aiLeadSec : 240) * 1e3;
      if (waitMs <= 1e3) {
        __srvCtx.beginLive(f.id);
      } else if (waitMs <= leadMs + 6e4 && waitMs <= 2147483647) {
        f.hold = newStart;
        __srvCtx.timers[f.id] = setTimeout(() => __srvCtx.beginLive(f.id), waitMs);
      } else {
        f.hold = null;
        f.status = "scheduled";
      }
    }
  }
  if (req.body.stadium !== void 0 && typeof req.body.stadium === "string") {
    f.stadium = req.body.stadium.trim();
  }
  if (req.body.neutralField !== void 0) {
    f.neutralField = !!req.body.neutralField;
  }
  if (req.body.noRestrictions !== void 0) {
    f.noRestrictions = !!req.body.noRestrictions;
    if (f.noRestrictions) {
      f.noAuto = false;
      if (f.status === "scheduled" && f.err) f.err = "";
    }
  }
  if (req.body.varEnabled !== void 0 && f.status === "scheduled") {
    if (req.body.varEnabled === null || req.body.varEnabled === "auto") {
      delete f.varEnabled;
      delete f.friendlyVarMode;
    } else {
      f.varEnabled = !!req.body.varEnabled;
      if (f.comp === __srvCtx.FRIENDLY_COMP || __srvCtx.isIntraSquad(f)) {
        f.friendlyVarMode = f.varEnabled ? "on" : "off";
      }
      if (!f.varEnabled) {
        delete f.varReferee;
        delete f.avarReferee;
      }
    }
  }
  const linkedNtSched = __srvCtx.findLinkedNationalMatchByFixture(f);
  if (linkedNtSched) {
    linkedNtSched.m.date = f.gameDate || f.date;
    linkedNtSched.m.gameDate = f.gameDate || f.date;
    linkedNtSched.m.time = f.gameTime || f.time;
    linkedNtSched.m.gameTime = f.gameTime || f.time;
    linkedNtSched.m.realDate = f.realDate || linkedNtSched.m.realDate;
    linkedNtSched.m.realTime = f.realTime || linkedNtSched.m.realTime;
    if (f.stadium) linkedNtSched.m.stadium = f.stadium;
  }
  __srvCtx.invalidateAgg();
  __srvCtx.saveNow(false, ["fixtures", "referees", "nationalTeam", "nationalTeamU21"]);
  if (realSchedChanged) setTimeout(__srvCtx.runAutoStartTick, 50);
  res.json({ ok: 1, fixture: __srvCtx.pubFx(f) });
});
__srvCtx.app.post("/api/admin/match-of-the-tour", __srvCtx.admin, (req, res) => {
  const id = String(req.body?.id || "").trim();
  const f = __srvCtx.fx(id);
  if (!f) return __srvCtx.fail(res, "Матч не найден");
  if (!__srvCtx.isMatchOfTheTourEligibleComp(f)) {
    return __srvCtx.fail(res, "Для этого типа матча выбор «Матча тура» недоступен");
  }
  const modeRaw = req.body?.mode != null ? String(req.body.mode).trim().toLowerCase() : "";
  let nextVal: boolean | null = null;
  if (modeRaw === "pin" || req.body?.matchOfTheTour === true) nextVal = true;
  else if (modeRaw === "exclude" || req.body?.matchOfTheTour === false) nextVal = false;
  else nextVal = null;

  const targetKey = __srvCtx.getMatchTourGroupKey(f);
  const roundFx = (__srvCtx.db.fixtures || []).filter((x: any) => __srvCtx.isMatchOfTheTourEligibleComp(x) && __srvCtx.getMatchTourGroupKey(x) === targetKey);
  if (nextVal === true) {
    for (const item of roundFx) {
      if (item.id !== f.id && item.matchOfTheTour === true) {
        delete item.matchOfTheTour;
      }
    }
    f.matchOfTheTour = true;
  } else if (nextVal === false) {
    f.matchOfTheTour = false;
  } else {
    delete f.matchOfTheTour;
  }

  __srvCtx._motRoundMemo = null;
  __srvCtx.invalidateAgg();
  __srvCtx.saveNow(false, "fixtures");
  res.json({
    ok: 1,
    fixture: __srvCtx.pubFx(f),
    roundFixtures: roundFx.map((x: any) => __srvCtx.pubFx(x, true))
  });
});
__srvCtx.app.post("/api/admin/fixture/tech-defeat", __srvCtx.admin, (req, res) => {
  const id = String(req.body?.id || "").trim();
  const side = String(req.body?.side || "").trim();
  const reasonRaw = String(req.body?.reason || "").replace(/\s+/g, " ").trim().slice(0, 200);
  const f = __srvCtx.fx(id);
  if (!f) return __srvCtx.fail(res, "Матч не найден");
  if (!["home", "away", "both"].includes(side)) {
    return __srvCtx.fail(res, "Укажите, какой команде засчитать техническое поражение");
  }
  const isSingleElim = __srvCtx.KNOCKOUT_COMPS.includes(f.comp) || f.comp === "playoff_rpl_fnl" || (f.comp === "cup" && f.cupPath !== "rpl_group");
  if (side === "both" && isSingleElim && f.playoffLeg !== 1) {
    return __srvCtx.fail(res, "В матче на вылет обоюдное техническое поражение невозможно — должен определиться победитель");
  }
  if (f.status === "done" && !req.body?.force) {
    return __srvCtx.fail(res, "Матч уже завершён — подтвердите замену результата на техническое поражение");
  }
  const wasLive = f.status === "live";
  if (__srvCtx.timers[f.id]) {
    clearTimeout(__srvCtx.timers[f.id]);
    delete __srvCtx.timers[f.id];
  }
  for (let qi = __srvCtx.queue.length - 1; qi >= 0; qi--) {
    if (__srvCtx.queue[qi]?.id === f.id) __srvCtx.queue.splice(qi, 1);
  }
  if (__srvCtx.live[f.id]) delete __srvCtx.live[f.id];
  try {
    __srvCtx.fs3.unlinkSync(__srvCtx.path3.join(__srvCtx.MDIR, f.id + ".json"));
  } catch {
  }
  __srvCtx.pgDeleteMatch(f.id);
  __srvCtx.mcache.delete(f.id);

  const reasonText = reasonRaw || "решение администратора";
  const homeLose = side === "home" || side === "both";
  const awayLose = side === "away" || side === "both";
  const both = side === "both";
  const techWinner = both ? null : (homeLose ? "away" : "home");

  f._genToken = null;
  f._ownerId = null;
  f._ownerAt = 0;
  f.hold = null;
  f.genProgress = null;
  f.err = "";
  f.aiCalls = 0;
  f.noAuto = false;
  f.autoRetries = 0;
  f.autoRetryAt = 0;
  f.pos = 0;
  f.final = null;
  f.pen = null;
  f.st = null;
  f.motm = null;
  f.ht = null;
  f.lateGoal75 = false;
  f.refereeReport = null;
  f.varReport = null;
  f.assistantsReport = null;

  f.tech = {
    home: homeLose ? [reasonText] : [],
    away: awayLose ? [reasonText] : [],
    both,
    winner: techWinner,
    byAdmin: true,
    reason: reasonText,
    at: Date.now()
  };
  f.hg = both ? 0 : (homeLose ? 0 : 3);
  f.ag = both ? 0 : (awayLose ? 0 : 3);
  f.status = "done";

  const homeName = __srvCtx.tn(f.home);
  const awayName = __srvCtx.tn(f.away);
  if (both) {
    f.note = `Обоюдное техническое поражение (0:0) по решению администратора: ${reasonText}.`;
  } else {
    const loserName = homeLose ? homeName : awayName;
    f.note = `Техническое поражение команде «${loserName}» (${f.hg}:${f.ag}): ${reasonText}.`;
  }

  if (!both) checkPlayoffShootout(f);
  __srvCtx.settlePredictionsForFixture(__srvCtx.getAdsCtx(), f);
  __srvCtx.reconcileRefereeStats();
  __srvCtx.invalidateAgg();
  if (f.comp === "cup") __srvCtx.advanceCup();
  if (String(f.comp || "").startsWith("tournament_")) __srvCtx.advanceSeasonalTournament(__srvCtx.getCampsCtx(), f.comp);
  __srvCtx.saveNow(false, ["fixtures", "cupState2026", "tournaments", "referees", "predictions", "settings"]);
  if (wasLive) {
    try { __srvCtx.pushLive(f.id, { type: "end" }); } catch {}
  }
  void __srvCtx.maybeSendRoundAwardsToTg(f);
  try {
    const siteLink = __srvCtx.db?.settings?.siteUrl ? `\n${__srvCtx.esc(__srvCtx.db.settings.siteUrl)}/#/match/${f.id}` : "";
    const closedLine = __srvCtx.isClosedFriendly(f) ? "🔒 <i>Закрытый формат (только в боте команд)</i>\n" : "";
    __srvCtx.tgMatchBroadcast(f, f?.comp || "rpl", `${closedLine}⚠️ <b>Техническое поражение (${f.hg}:${f.ag})</b>\n${__srvCtx.esc(homeName)} — ${__srvCtx.esc(awayName)}\n${__srvCtx.esc(f.note)}${siteLink}`, { ruleKey: "liveMatchEvents", kind: "tech_defeat" });
  } catch {
  }
  res.json({ ok: 1, fixture: __srvCtx.pubFx(f) });
});
__srvCtx.app.post("/api/admin/round/real-date", __srvCtx.admin, (req, res) => {
  const rDate = String(req.body?.realDate || "").trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(rDate)) {
    return __srvCtx.fail(res, "\u0423\u043A\u0430\u0436\u0438\u0442\u0435 \u043A\u043E\u0440\u0440\u0435\u043A\u0442\u043D\u0443\u044E \u0434\u0430\u0442\u0443 (\u0413\u0413\u0413\u0413-\u041C\u041C-\u0414\u0414)");
  }
  const comp = String(req.body?.comp || "").trim();
  const label = String(req.body?.label || "").trim();
  const ids = Array.isArray(req.body?.ids) ? req.body.ids.map(String) : null;
  const roundNum = req.body?.round !== void 0 && req.body?.round !== null && req.body?.round !== "" ? Number(req.body.round) : null;
  const includeDone = !!req.body?.includeDone;
  let targets = [];
  if (ids && ids.length) {
    const idSet = new Set(ids);
    targets = __srvCtx.seasonFx().filter((f) => idSet.has(f.id));
  } else if (comp && label) {
    targets = __srvCtx.seasonFx().filter((f) => f.comp === comp && (__srvCtx.roundLabel(f) === label || f.label === label));
  } else if (comp && roundNum !== null && Number.isFinite(roundNum)) {
    targets = __srvCtx.seasonFx().filter((f) => f.comp === comp && Number(f.round) === roundNum);
  } else {
    return __srvCtx.fail(res, "\u041D\u0435 \u0443\u043A\u0430\u0437\u0430\u043D \u0442\u0443\u0440 \u0434\u043B\u044F \u043F\u0435\u0440\u0435\u043D\u043E\u0441\u0430");
  }
  if (!targets.length) return __srvCtx.fail(res, "\u041C\u0430\u0442\u0447\u0438 \u044D\u0442\u043E\u0433\u043E \u0442\u0443\u0440\u0430 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u044B");
  const editable = includeDone ? targets : targets.filter((f) => f.status !== "done");
  if (!editable.length) {
    return __srvCtx.fail(res, "\u0412\u0441\u0435 \u043C\u0430\u0442\u0447\u0438 \u044D\u0442\u043E\u0433\u043E \u0442\u0443\u0440\u0430 \u0443\u0436\u0435 \u0441\u044B\u0433\u0440\u0430\u043D\u044B");
  }
  const targetIdSet = new Set(editable.map((f) => f.id));
  const hasRpl = editable.some((f) => f.comp === "rpl");
  const hasCup = editable.some((f) => f.comp === "cup");
  const hasSupercup = editable.some((f) => f.comp === "supercup");
  if (hasRpl || hasCup || hasSupercup) {
    const sameSeasonOther = __srvCtx.seasonFx().filter((x) => !targetIdSet.has(x.id));
    if (hasRpl && sameSeasonOther.some((x) => x.comp === "cup" && (x.realDate || x.date) === rDate)) {
      return __srvCtx.fail(res, "\u0412 \u044D\u0442\u043E\u0442 \u0434\u0435\u043D\u044C (\u041C\u0421\u041A) \u0443\u0436\u0435 \u0438\u0434\u0451\u0442 \u041A\u0443\u0431\u043E\u043A \u0420\u043E\u0441\u0441\u0438\u0438. \u0420\u041F\u041B \u0438 \u041A\u0443\u0431\u043E\u043A \u0434\u043E\u043B\u0436\u043D\u044B \u0438\u0434\u0442\u0438 \u0432 \u0440\u0430\u0437\u043D\u044B\u0435 \u0434\u043D\u0438.");
    }
    if (hasCup && sameSeasonOther.some((x) => x.comp === "rpl" && (x.realDate || x.date) === rDate)) {
      return __srvCtx.fail(res, "\u0412 \u044D\u0442\u043E\u0442 \u0434\u0435\u043D\u044C (\u041C\u0421\u041A) \u0443\u0436\u0435 \u0437\u0430\u043F\u043B\u0430\u043D\u0438\u0440\u043E\u0432\u0430\u043D\u044B \u043C\u0430\u0442\u0447\u0438 \u0420\u041F\u041B. \u0420\u041F\u041B \u0438 \u041A\u0443\u0431\u043E\u043A \u0434\u043E\u043B\u0436\u043D\u044B \u0438\u0434\u0442\u0438 \u0432 \u0440\u0430\u0437\u043D\u044B\u0435 \u0434\u043D\u0438.");
    }
    if ((hasRpl || hasCup) && sameSeasonOther.some((x) => x.comp === "supercup" && (x.realDate || x.date) === rDate)) {
      return __srvCtx.fail(res, "\u0412 \u044D\u0442\u043E\u0442 \u0434\u0435\u043D\u044C (\u041C\u0421\u041A) \u043F\u0440\u043E\u0445\u043E\u0434\u0438\u0442 \u0421\u0443\u043F\u0435\u0440\u043A\u0443\u0431\u043E\u043A \u2014 \u043F\u0435\u0440\u0432\u044B\u0439 \u043C\u0430\u0442\u0447 \u0441\u0435\u0437\u043E\u043D\u0430.");
    }
  }
  const hasExplicitPostponed = req.body?.postponed !== void 0;
  const explicitPostponed = !!req.body?.postponed;
  let changed = 0;
  for (const f of editable) {
    const prevDate = f.realDate || f.date;
    if (!f.realTime && f.time) f.realTime = f.time;
    f.realDate = rDate;
    f.manualSchedule = true;
    if (prevDate !== rDate) {
      changed++;
    }
    const linkedNtRd = __srvCtx.findLinkedNationalMatchByFixture(f);
    if (linkedNtRd) {
      linkedNtRd.m.realDate = f.realDate;
    }
    if (hasExplicitPostponed && f.status !== "done") {
      f.postponed = explicitPostponed;
      if (f.postponed) {
        f.postponedAt = Date.now();
        if (!f.origRealDate) f.origRealDate = prevDate;
      } else {
        delete f.postponedAt;
      }
    }
    f.noAuto = false;
    f.err = "";
    f.autoRetries = 0;
    f.autoRetryAt = 0;
    if (f.status === "generating" && f.hold) {
      clearTimeout(__srvCtx.timers[f.id]);
      delete __srvCtx.timers[f.id];
      const newStart = __srvCtx.realAt(f).getTime();
      const waitMs = newStart - Date.now();
      const leadMs = (__srvCtx.db.settings.aiLeadSec !== void 0 ? +__srvCtx.db.settings.aiLeadSec : 240) * 1e3;
      if (waitMs <= 1e3) {
        __srvCtx.beginLive(f.id);
      } else if (waitMs <= leadMs + 6e4 && waitMs <= 2147483647) {
        f.hold = newStart;
        __srvCtx.timers[f.id] = setTimeout(() => __srvCtx.beginLive(f.id), waitMs);
      } else {
        f.hold = null;
        f.status = "scheduled";
      }
    }
  }
  __srvCtx.invalidateAgg();
  __srvCtx.saveNow(false, ["settings", "fixtures"]);
  setTimeout(__srvCtx.runAutoStartTick, 50);
  res.json({ ok: 1, realDate: rDate, updated: editable.length, changed, fixtures: editable.map(__srvCtx.pubFx) });
});
__srvCtx.app.post("/api/admin/round/real-time", __srvCtx.admin, (req, res) => {
  const slotRaw = String(req.body?.slot || "").trim().toLowerCase();
  const exactTimeRaw = String(req.body?.realTime || "").trim();
  const slotPresets: Record<string, { label: string; startMin: number; endMin: number; single: string }> = {
    morning: { label: "\u0423\u0442\u0440\u043E (09:00\u201311:45)", startMin: 9 * 60, endMin: 11 * 60 + 45, single: "10:00" },
    afternoon: { label: "\u041E\u0431\u0435\u0434 (12:30\u201315:30)", startMin: 12 * 60 + 30, endMin: 15 * 60 + 30, single: "14:00" },
    lunch: { label: "\u041E\u0431\u0435\u0434 (12:30\u201315:30)", startMin: 12 * 60 + 30, endMin: 15 * 60 + 30, single: "14:00" },
    day: { label: "\u041E\u0431\u0435\u0434 (12:30\u201315:30)", startMin: 12 * 60 + 30, endMin: 15 * 60 + 30, single: "14:00" },
    evening: { label: "\u0412\u0435\u0447\u0435\u0440 (17:30\u201321:00)", startMin: 17 * 60 + 30, endMin: 21 * 60, single: "19:30" },
    night: { label: "\u041D\u043E\u0447\u044C (22:00\u201323:45)", startMin: 22 * 60, endMin: 23 * 60 + 45, single: "22:45" },
    late_night: { label: "\u041D\u043E\u0447\u044C (00:20\u201305:30)", startMin: 20, endMin: 5 * 60 + 30, single: "02:00" },
  };
  const preset = slotPresets[slotRaw] || null;
  const exactValid = /^([01]?\d|2[0-3]):[0-5]\d$/.test(exactTimeRaw);
  const normalizedExact = exactValid
    ? `${exactTimeRaw.split(":")[0].padStart(2, "0")}:${exactTimeRaw.split(":")[1]}`
    : "";
  if (!preset && !exactValid) {
    return __srvCtx.fail(res, "\u0423\u043A\u0430\u0436\u0438\u0442\u0435 \u043F\u0435\u0440\u0438\u043E\u0434 (\u0443\u0442\u0440\u043E/\u043E\u0431\u0435\u0434/\u0432\u0435\u0447\u0435\u0440/\u043D\u043E\u0447\u044C) \u0438\u043B\u0438 \u0432\u0440\u0435\u043C\u044F \u0427\u0427:\u041C\u041C");
  }
  const comp = String(req.body?.comp || "").trim();
  const label = String(req.body?.label || "").trim();
  const ids = Array.isArray(req.body?.ids) ? req.body.ids.map(String) : null;
  const roundNum = req.body?.round !== void 0 && req.body?.round !== null && req.body?.round !== "" ? Number(req.body.round) : null;
  const includeDone = !!req.body?.includeDone;
  let targets = [];
  if (ids && ids.length) {
    const idSet = new Set(ids);
    targets = __srvCtx.seasonFx().filter((f) => idSet.has(f.id));
  } else if (comp && label) {
    targets = __srvCtx.seasonFx().filter((f) => f.comp === comp && (__srvCtx.roundLabel(f) === label || f.label === label));
  } else if (comp && roundNum !== null && Number.isFinite(roundNum)) {
    targets = __srvCtx.seasonFx().filter((f) => f.comp === comp && Number(f.round) === roundNum);
  } else {
    return __srvCtx.fail(res, "\u041D\u0435 \u0443\u043A\u0430\u0437\u0430\u043D \u0442\u0443\u0440 \u0434\u043B\u044F \u0438\u0437\u043C\u0435\u043D\u0435\u043D\u0438\u044F \u0432\u0440\u0435\u043C\u0435\u043D\u0438");
  }
  if (!targets.length) return __srvCtx.fail(res, "\u041C\u0430\u0442\u0447\u0438 \u044D\u0442\u043E\u0433\u043E \u0442\u0443\u0440\u0430 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u044B");
  const editable = includeDone ? targets : targets.filter((f) => f.status !== "done" && f.status !== "live");
  if (!editable.length) {
    return __srvCtx.fail(res, "\u0412 \u044D\u0442\u043E\u043C \u0442\u0443\u0440\u0435 \u043D\u0435\u0442 \u0437\u0430\u043F\u043B\u0430\u043D\u0438\u0440\u043E\u0432\u0430\u043D\u043D\u044B\u0445 \u043C\u0430\u0442\u0447\u0435\u0439 (\u0432\u0441\u0435 \u0443\u0436\u0435 \u0438\u0434\u0443\u0442 \u0438\u043B\u0438 \u0441\u044B\u0433\u0440\u0430\u043D\u044B)");
  }
  const ordered = [...editable].sort((a, b) => String(a.realTime || a.time || "").localeCompare(String(b.realTime || b.time || "")) || String(a.id).localeCompare(String(b.id)));
  const N = ordered.length;
  const slots: string[] = [];
  if (preset) {
    if (N === 1) {
      slots.push(preset.single);
    } else {
      const span = preset.endMin - preset.startMin;
      for (let i = 0; i < N; i++) {
        const rawMin = preset.startMin + (span * i) / (N - 1);
        const snapped = Math.max(preset.startMin, Math.min(preset.endMin, Math.round(rawMin / 5) * 5));
        const hh = String(Math.floor(snapped / 60)).padStart(2, "0");
        const mm = String(snapped % 60).padStart(2, "0");
        slots.push(`${hh}:${mm}`);
      }
    }
  } else {
    for (let i = 0; i < N; i++) slots.push(normalizedExact);
  }
  let changed = 0;
  ordered.forEach((f, idx) => {
    const nextRt = slots[idx] || normalizedExact || "14:00";
    if (!f.realDate && f.date) f.realDate = f.date;
    if (f.realTime !== nextRt) {
      f.realTime = nextRt;
      changed++;
    }
    f.manualSchedule = true;
    const linkedNtRt = __srvCtx.findLinkedNationalMatchByFixture(f);
    if (linkedNtRt) {
      linkedNtRt.m.realTime = f.realTime;
    }
    f.noAuto = false;
    f.err = "";
    f.autoRetries = 0;
    f.autoRetryAt = 0;
    if (f.status === "generating" && f.hold) {
      clearTimeout(__srvCtx.timers[f.id]);
      delete __srvCtx.timers[f.id];
      const newStart = __srvCtx.realAt(f).getTime();
      const waitMs = newStart - Date.now();
      const leadMs = (__srvCtx.db.settings.aiLeadSec !== void 0 ? +__srvCtx.db.settings.aiLeadSec : 240) * 1e3;
      if (waitMs <= 1e3) {
        __srvCtx.beginLive(f.id);
      } else if (waitMs <= leadMs + 6e4 && waitMs <= 2147483647) {
        f.hold = newStart;
        __srvCtx.timers[f.id] = setTimeout(() => __srvCtx.beginLive(f.id), waitMs);
      } else {
        f.hold = null;
        f.status = "scheduled";
      }
    }
  });
  __srvCtx.invalidateAgg();
  __srvCtx.saveNow(false, ["settings", "fixtures"]);
  setTimeout(__srvCtx.runAutoStartTick, 50);
  res.json({
    ok: 1,
    slot: preset ? slotRaw : "custom",
    slotLabel: preset ? preset.label : normalizedExact,
    updated: ordered.length,
    changed,
    fixtures: ordered.map(__srvCtx.pubFx),
  });
});
__srvCtx.app.get("/api/admin/lineups/:fid", __srvCtx.admin, (req, res) => {
  const f = __srvCtx.fx(req.params.fid);
  if (!f) return __srvCtx.fail(res, "\u041D\u0435\u0442 \u043C\u0430\u0442\u0447\u0430");
  const o: any = {};
  const intra = __srvCtx.isIntraSquad(f);
  const usedHome = new Set<string>();
  for (const s of ["home", "away"] as const) {
    let L = __srvCtx.getLineup(f, f[s], s, (intra && s === "away") ? usedHome : undefined);
    if (intra && s === "away" && (L.starters || []).length < 11) {
      const hSt = new Set<string>(o.home?.startersRaw || []);
      L = __srvCtx.getLineup(f, f[s], s, hSt);
    }
    if (intra && s === "home") {
      for (const pid of [...(L.starters || []), ...(L.bench || [])]) usedHome.add(pid);
    }
    const slotRes = __srvCtx.assignFormationSlots(L.formation || "4-3-3", L.starters || [], L.slots);
    const rolesObj = __srvCtx.normalizeRoles(L.roles || (intra && s === "away" ? undefined : __srvCtx.db.tactics[f[s]]?.roles));
    const roleLabelsList = __srvCtx.ROLE_KEYS.filter((k) => rolesObj[k]).map((k) => `${__srvCtx.ROLE_LABELS[k]}: ${__srvCtx.player(rolesObj[k])?.name || rolesObj[k]}`);
    const plannedSubsSummary = (L.plannedSubs || []).map((ps: any) =>
      `${ps.minute}' ${__srvCtx.player(ps.inPid)?.name || ps.inPid} ← ${__srvCtx.player(ps.outPid)?.name || ps.outPid} (${__srvCtx.SUB_COND_LABELS[ps.condition] || "при любом счёте"})`
    );
    o[s] = {
      team: __srvCtx.sideDisplayName(f, s),
      logo: __srvCtx.teamLogo(f[s]),
      hasOwner: __srvCtx.isClubOwned(f[s]),
      ...L,
      pendingAiLineup: Boolean(L.pendingAiLineup),
      startersRaw: L.starters,
      roleSummary: roleLabelsList,
      plannedSubsSummary,
      slotMismatches: slotRes.entries.filter((e) => e.fit.severity === "forced" || e.fit.severity === "critical").map((e) => `${__srvCtx.player(e.pid)?.name || e.pid}: ${e.naturalPos} -> ${e.slotPos}`),
      starters: L.starters.map((id) => __srvCtx.player(id)?.name + (__srvCtx.loanFromName(f[s], id) ? ` (\u0438\u0437 \xAB${__srvCtx.loanFromName(f[s], id)}\xBB)` : "")),
      bench: L.bench.map((id) => __srvCtx.player(id)?.name + (__srvCtx.loanFromName(f[s], id) ? ` (\u0438\u0437 \xAB${__srvCtx.loanFromName(f[s], id)}\xBB)` : ""))
    };
  }
  res.json(o);
});
__srvCtx.app.post("/api/admin/derby", __srvCtx.admin, (req, res) => {
  const b = req.body;
  const pairKey = (a, b2) => [String(a || ""), String(b2 || "")].sort().join("|");
  if (b.delete) {
    const existing = __srvCtx.db.derbies.find((d) => d.id === b.id);
    __srvCtx.db.derbies = __srvCtx.db.derbies.filter((d) => d.id !== b.id);
    if (existing) {
      if (!Array.isArray(__srvCtx.db.settings.deletedDerbies)) __srvCtx.db.settings.deletedDerbies = [];
      const pk = pairKey(existing.a, existing.b);
      if (!__srvCtx.db.settings.deletedDerbies.includes(pk)) __srvCtx.db.settings.deletedDerbies.push(pk);
    }
    __srvCtx.save(["derbies", "settings"]);
    return res.json({ ok: 1 });
  }
  if (b.edit || b.id) {
    const item = __srvCtx.db.derbies.find((d) => d.id === b.id);
    if (!item) return __srvCtx.fail(res, "Пара не найдена", 404);
    if (b.a && b.b && b.a !== b.b && __srvCtx.team(b.a) && __srvCtx.team(b.b)) {
      item.a = b.a;
      item.b = b.b;
    }
    if (typeof b.name === "string") item.name = b.name.trim() || item.name;
    if (typeof b.note === "string") item.note = b.note.trim();
    if (b.principled !== void 0) item.principled = !!b.principled;
    item.custom = true;
    if (Array.isArray(__srvCtx.db.settings.deletedDerbies)) {
      const pk = pairKey(item.a, item.b);
      __srvCtx.db.settings.deletedDerbies = __srvCtx.db.settings.deletedDerbies.filter((x) => x !== pk);
    }
    __srvCtx.save(["derbies", "settings"]);
    return res.json({ ok: 1, derby: item });
  }
  if (!__srvCtx.team(b.a) || !__srvCtx.team(b.b) || b.a === b.b) return __srvCtx.fail(res, "\u0412\u044B\u0431\u0435\u0440\u0438\u0442\u0435 \u0434\u0432\u0435 \u0440\u0430\u0437\u043D\u044B\u0435 \u043A\u043E\u043C\u0430\u043D\u0434\u044B");
  if (Array.isArray(__srvCtx.db.settings.deletedDerbies)) {
    const pk = pairKey(b.a, b.b);
    __srvCtx.db.settings.deletedDerbies = __srvCtx.db.settings.deletedDerbies.filter((x) => x !== pk);
  }
  __srvCtx.db.derbies.push({ id: __srvCtx.uid(), a: b.a, b: b.b, name: b.name || "\u041F\u0440\u0438\u043D\u0446\u0438\u043F\u0438\u0430\u043B\u044C\u043D\u043E\u0435 \u043F\u0440\u043E\u0442\u0438\u0432\u043E\u0441\u0442\u043E\u044F\u043D\u0438\u0435", note: b.note || "", principled: !!b.principled, custom: true });
  __srvCtx.save(["settings", "derbies"]);
  res.json({ ok: 1 });
});
__srvCtx.app.post("/api/admin/foreign-offer/respond", __srvCtx.admin, (req, res) => {
  const { offerId, action, comment } = req.body || {};
  try {
    const result = __srvCtx.respondToForeignOffer(__srvCtx.db, offerId, action, undefined, comment);
    __srvCtx.save(["foreignOffers", "transfers", "players", "squads", "teams", "budgetHistory", "lineups"]);
    res.json({ ok: 1, ...result });
  } catch (err: any) {
    __srvCtx.fail(res, err?.message || "Ошибка обработки зарубежного предложения");
  }
});
__srvCtx.app.get("/api/admin/budgets", __srvCtx.admin, (req, res) => {
  try {
    __srvCtx.ensureInitialBudgets();
    const compPriority = (c: string) => c === "rpl" ? 0 : c === "fnl" ? 1 : 2;
    const teams = __srvCtx.db.teams.map((t) => ({
      id: t.id,
      name: t.name,
      comp: t.comp,
      city: t.city,
      stadium: t.stadium,
      logo: __srvCtx.teamLogo(t.id),
      budget: t.budget || 0,
      formattedBudget: (t.budget || 0) < 0 ? "-\u20AC" + Math.abs(Math.round(t.budget || 0)).toLocaleString("ru-RU") : "\u20AC" + Math.round(t.budget || 0).toLocaleString("ru-RU")
    })).sort((a, b) => {
      const pa = compPriority(a.comp);
      const pb = compPriority(b.comp);
      if (pa !== pb) return pa - pb;
      return (b.budget || 0) - (a.budget || 0);
    });
    const rplStandings = __srvCtx.table("rpl").map((row, idx) => ({
      place: idx + 1,
      teamId: row.id,
      teamName: row.name,
      logo: __srvCtx.teamLogo(row.id),
      points: row.pts || 0,
      played: row.p || 0,
      defaultPrize: __srvCtx.RPL_PRIZE_SCALE[idx]?.prize || 34e5,
      label: __srvCtx.RPL_PRIZE_SCALE[idx]?.label || `${idx + 1} \u043C\u0435\u0441\u0442\u043E`
    }));
    const fnlStandings = __srvCtx.table("fnl").map((row, idx) => ({
      place: idx + 1,
      teamId: row.id,
      teamName: row.name,
      logo: __srvCtx.teamLogo(row.id),
      points: row.pts || 0,
      played: row.p || 0,
      defaultPrize: __srvCtx.FNL_PRIZE_SCALE[idx]?.prize || 5e5,
      label: __srvCtx.FNL_PRIZE_SCALE[idx]?.label || `${idx + 1} \u043C\u0435\u0441\u0442\u043E`
    }));
    const cupSuggestions = __srvCtx.calculateCupPrizeSuggestions();
    const teamCompById = new Map(__srvCtx.db.teams.map((t) => [t.id, t.comp]));
    const history = (Array.isArray(__srvCtx.db.budgetHistory) ? __srvCtx.db.budgetHistory : []).slice(-200).reverse().map((h) => ({
      ...h,
      comp: h.comp || teamCompById.get(h.teamId) || ""
    }));
    res.json({
      teams,
      history,
      rplScale: __srvCtx.RPL_PRIZE_SCALE,
      fnlScale: __srvCtx.FNL_PRIZE_SCALE,
      cupScale: __srvCtx.CUP_PRIZE_SCALE,
      rplStandings,
      fnlStandings,
      cupSuggestions,
      totalLeagueBudget: teams.reduce((acc, t) => acc + (t.budget || 0), 0)
    });
  } catch (e) {
    __srvCtx.fail(res, e.message);
  }
});
__srvCtx.app.post("/api/admin/budget/adjust", __srvCtx.admin, (req, res) => {
  __srvCtx.ensureInitialBudgets();
  const { teamId, amount, mode, reason, unit } = req.body;
  const t = __srvCtx.team(teamId);
  if (!t) return __srvCtx.fail(res, "\u041A\u043B\u0443\u0431 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D");
  const rawAmt = Number(String(amount ?? "").replace(/\s+/g, "").replace(",", "."));
  const numAmt = unit === "mln" ? rawAmt * 1e6 : rawAmt;
  if (!Number.isFinite(numAmt)) return __srvCtx.fail(res, "\u041D\u0435\u043A\u043E\u0440\u0440\u0435\u043A\u0442\u043D\u0430\u044F \u0441\u0443\u043C\u043C\u0430");
  const prevBudget = t.budget || 0;
  let newBudget = prevBudget;
  let diff = 0;
  if (mode === "set") {
    newBudget = Math.max(0, Math.round(numAmt));
    diff = newBudget - prevBudget;
  } else if (mode === "subtract") {
    diff = -Math.abs(Math.round(numAmt));
    newBudget = Math.max(0, prevBudget + diff);
  } else {
    diff = Math.abs(Math.round(numAmt));
    newBudget = prevBudget + diff;
  }
  t.budget = newBudget;
  const entry = {
    id: __srvCtx.uid(),
    teamId: t.id,
    teamName: t.name,
    amount: diff,
    prevBudget,
    newBudget,
    type: "admin_adjustment",
    typeLabel: "\u0420\u0443\u0447\u043D\u0430\u044F \u043A\u043E\u0440\u0440\u0435\u043A\u0442\u0438\u0440\u043E\u0432\u043A\u0430 \u0430\u0434\u043C\u0438\u043D\u0430",
    description: reason || (diff >= 0 ? `\u041F\u043E\u043F\u043E\u043B\u043D\u0435\u043D\u0438\u0435 \u0431\u044E\u0434\u0436\u0435\u0442\u0430: +\u20AC${Math.abs(diff).toLocaleString("ru-RU")}` : `\u0421\u043F\u0438\u0441\u0430\u043D\u0438\u0435 \u0438\u0437 \u0431\u044E\u0434\u0436\u0435\u0442\u0430: -\u20AC${Math.abs(diff).toLocaleString("ru-RU")}`),
    date: (/* @__PURE__ */ new Date()).toISOString(),
    byAdmin: true
  };
  if (!Array.isArray(__srvCtx.db.budgetHistory)) __srvCtx.db.budgetHistory = [];
  __srvCtx.db.budgetHistory.push(entry);
  __srvCtx.save(["teams", "budgetHistory"]);
  res.json({ ok: 1, newBudget, entry, formattedBudget: "\u20AC" + newBudget.toLocaleString("ru-RU") });
});
__srvCtx.app.post("/api/admin/budget/award-prizes", __srvCtx.admin, (req, res) => {
  __srvCtx.ensureInitialBudgets();
  const { rplAwards, fnlAwards, cupAwards, seasonName } = req.body;
  const curSeason = seasonName || __srvCtx.db.settings.season || "2026/27";
  let count = 0;
  let totalAwarded = 0;
  const now = (/* @__PURE__ */ new Date()).toISOString();
  if (Array.isArray(rplAwards)) {
    for (const aw of rplAwards) {
      if (!aw.teamId) continue;
      const t = __srvCtx.team(aw.teamId);
      const prize = Number(aw.prize);
      if (!t || isNaN(prize) || prize <= 0) continue;
      const prevBudget = t.budget || 0;
      t.budget = prevBudget + prize;
      const placeText = aw.place ? `${aw.place} \u043C\u0435\u0441\u0442\u043E \u0432 \u0420\u041F\u041B` : "\u041F\u0440\u0438\u0437\u043E\u0432\u044B\u0435 \u0420\u041F\u041B";
      if (!Array.isArray(__srvCtx.db.budgetHistory)) __srvCtx.db.budgetHistory = [];
      __srvCtx.db.budgetHistory.push({
        id: __srvCtx.uid(),
        teamId: t.id,
        teamName: t.name,
        amount: prize,
        prevBudget,
        newBudget: t.budget,
        type: "rpl_prize",
        typeLabel: "\u041F\u0440\u0438\u0437\u043E\u0432\u044B\u0435 \u0420\u041F\u041B",
        description: `\u041D\u0430\u0447\u0438\u0441\u043B\u0435\u043D\u044B \u043F\u0440\u0438\u0437\u043E\u0432\u044B\u0435 \u0437\u0430 ${placeText} (\u0421\u0435\u0437\u043E\u043D ${curSeason}): +\u20AC${prize.toLocaleString("ru-RU")}`,
        date: now,
        byAdmin: true
      });
      count++;
      totalAwarded += prize;
    }
  }
  if (Array.isArray(fnlAwards)) {
    for (const aw of fnlAwards) {
      if (!aw.teamId) continue;
      const t = __srvCtx.team(aw.teamId);
      const prize = Number(aw.prize);
      if (!t || isNaN(prize) || prize <= 0) continue;
      const prevBudget = t.budget || 0;
      t.budget = prevBudget + prize;
      const placeText = aw.place ? `${aw.place} \u043C\u0435\u0441\u0442\u043E \u0432 \u0424\u041D\u041B` : "\u041F\u0440\u0438\u0437\u043E\u0432\u044B\u0435 \u0424\u041D\u041B";
      if (!Array.isArray(__srvCtx.db.budgetHistory)) __srvCtx.db.budgetHistory = [];
      __srvCtx.db.budgetHistory.push({
        id: __srvCtx.uid(),
        teamId: t.id,
        teamName: t.name,
        amount: prize,
        prevBudget,
        newBudget: t.budget,
        type: "fnl_prize",
        typeLabel: "\u041F\u0440\u0438\u0437\u043E\u0432\u044B\u0435 \u0424\u041D\u041B",
        description: `\u041D\u0430\u0447\u0438\u0441\u043B\u0435\u043D\u044B \u043F\u0440\u0438\u0437\u043E\u0432\u044B\u0435 \u0437\u0430 ${placeText} (\u0421\u0435\u0437\u043E\u043D ${curSeason}): +\u20AC${prize.toLocaleString("ru-RU")}`,
        date: now,
        byAdmin: true
      });
      count++;
      totalAwarded += prize;
    }
  }
  if (Array.isArray(cupAwards)) {
    for (const aw of cupAwards) {
      if (!aw.teamId) continue;
      const t = __srvCtx.team(aw.teamId);
      const prize = Number(aw.prize);
      if (!t || isNaN(prize) || prize <= 0) continue;
      const prevBudget = t.budget || 0;
      t.budget = prevBudget + prize;
      const stageText = aw.stageLabel || "\u0423\u0447\u0430\u0441\u0442\u0438\u0435 \u0432 \u041A\u0443\u0431\u043A\u0435 \u0420\u043E\u0441\u0441\u0438\u0438";
      const winsNote = aw.wins ? ` (${aw.wins} \u043F\u043E\u0431\u0435\u0434)` : "";
      if (!Array.isArray(__srvCtx.db.budgetHistory)) __srvCtx.db.budgetHistory = [];
      __srvCtx.db.budgetHistory.push({
        id: __srvCtx.uid(),
        teamId: t.id,
        teamName: t.name,
        amount: prize,
        prevBudget,
        newBudget: t.budget,
        type: "cup_prize",
        typeLabel: "\u041F\u0440\u0438\u0437\u043E\u0432\u044B\u0435 \u041A\u0443\u0431\u043A\u0430 \u0420\u043E\u0441\u0441\u0438\u0438",
        description: `\u041F\u0440\u0438\u0437\u043E\u0432\u044B\u0435 \u041A\u0443\u0431\u043A\u0430 \u0420\u043E\u0441\u0441\u0438\u0438: ${stageText}${winsNote} (\u0421\u0435\u0437\u043E\u043D ${curSeason}): +\u20AC${prize.toLocaleString("ru-RU")}`,
        date: now,
        byAdmin: true
      });
      count++;
      totalAwarded += prize;
    }
  }
  __srvCtx.save(["teams", "budgetHistory"]);
  res.json({
    ok: 1,
    awardedCount: count,
    totalAwarded,
    formattedTotal: "\u20AC" + totalAwarded.toLocaleString("ru-RU"),
    message: `\u0423\u0441\u043F\u0435\u0448\u043D\u043E \u043D\u0430\u0447\u0438\u0441\u043B\u0435\u043D\u044B \u043F\u0440\u0438\u0437\u043E\u0432\u044B\u0435 \u0434\u043B\u044F ${count} \u043A\u043B\u0443\u0431\u043E\u0432 \u043D\u0430 \u0441\u0443\u043C\u043C\u0443 \u20AC${totalAwarded.toLocaleString("ru-RU")}!`
  });
});
function getMediaCupGroups() {
  const mFx = __srvCtx.seasonFx().filter((f) => f.comp === "media_cup" && !f.cupStage);
  const groups = { A: [], B: [], C: [], D: [] };
  for (const gid of ["A", "B", "C", "D"]) {
    const gFx = mFx.filter((f) => f.group === gid);
    const ids = [...new Set(gFx.flatMap((f) => [f.home, f.away]).filter(Boolean))];
    const R = {};
    ids.forEach((id) => {
      const tm = __srvCtx.team(id);
      R[id] = { id, name: __srvCtx.tn(id), logo: __srvCtx.teamLogo(id), colors: __srvCtx.getTeamColors(tm?.name || ""), p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0, form: [] };
    });
    for (const f of gFx.filter((x) => x.status === "done")) {
      for (const [tid, gf, ga] of [[f.home, f.hg, f.ag], [f.away, f.ag, f.hg]]) {
        const r = R[tid];
        if (!r) continue;
        r.p++;
        r.gf += gf;
        r.ga += ga;
        if (gf > ga) {
          r.w++;
          r.pts += 3;
          r.form.push("\u0412");
        } else if (gf === ga) {
          r.d++;
          r.pts++;
          r.form.push("\u041D");
        } else {
          r.l++;
          r.form.push("\u041F");
        }
      }
    }
    const rows = Object.values(R).sort((a, b) => b.pts - a.pts || b.w - a.w || b.gf - b.ga - (a.gf - a.ga) || b.gf - a.gf || a.name.localeCompare(b.name));
    rows.forEach((r, i) => {
      r.pos = i + 1;
      r.gd = r.gf - r.ga;
      r.form = r.form.slice(-5).join("");
      if (r.pos === 1) {
        r.zone = "zone-cl";
        r.zoneLabel = "\u041F\u043B\u0435\u0439-\u043E\u0444\u0444 (1/4)";
      } else if (r.pos === 2 || r.pos === 3) {
        r.zone = "zone-el";
        r.zoneLabel = "\u0421\u0442\u044B\u043A\u0438";
      }
    });
    groups[gid] = rows;
  }
  return groups;
}
function advanceMediaCupPlayoffs() {
  const allMc = __srvCtx.seasonFx().filter((f) => f.comp === "media_cup");
  if (!allMc.length) return;
  const groupFx = allMc.filter((f) => !f.cupStage);
  if (!groupFx.length || groupFx.some((f) => f.status !== "done")) return;
  const season = __srvCtx.S();
  const winnerOf2 = (f) => {
    if (!f || f.status !== "done") return null;
    if (f.hg > f.ag) return f.home;
    if (f.ag > f.hg) return f.away;
    if (f.penHome != null && f.penAway != null) return f.penHome > f.penAway ? f.home : f.away;
    return f.home;
  };
  let playIn = allMc.filter((f) => f.cupStage === "playin");
  if (!playIn.length) {
    const g = getMediaCupGroups();
    if (g.A.length >= 3 && g.B.length >= 3 && g.C.length >= 3 && g.D.length >= 3) {
      const pairs = [
        { home: g.B[1].id, away: g.C[2].id, label: "\u0421\u0442\u044B\u043A\u0438 \u0437\u0430 \u043F\u043B\u0435\u0439-\u043E\u0444\u0444 \xB7 \u041C\u0430\u0442\u0447 1 (2B \u2014 3C)" },
        { home: g.C[1].id, away: g.D[2].id, label: "\u0421\u0442\u044B\u043A\u0438 \u0437\u0430 \u043F\u043B\u0435\u0439-\u043E\u0444\u0444 \xB7 \u041C\u0430\u0442\u0447 2 (2C \u2014 3D)" },
        { home: g.D[1].id, away: g.A[2].id, label: "\u0421\u0442\u044B\u043A\u0438 \u0437\u0430 \u043F\u043B\u0435\u0439-\u043E\u0444\u0444 \xB7 \u041C\u0430\u0442\u0447 3 (2D \u2014 3A)" },
        { home: g.A[1].id, away: g.B[2].id, label: "\u0421\u0442\u044B\u043A\u0438 \u0437\u0430 \u043F\u043B\u0435\u0439-\u043E\u0444\u0444 \xB7 \u041C\u0430\u0442\u0447 4 (2A \u2014 3B)" }
      ];
      const lastDate = groupFx.map((f) => f.date).sort().pop() || "2026-10-01";
      pairs.forEach((p, idx) => {
        __srvCtx.db.fixtures.push({
          id: __srvCtx.uid(),
          season,
          comp: "media_cup",
          round: 11,
          cupStage: "playin",
          label: p.label,
          date: __srvCtx.addDays(lastDate, 7),
          time: "19:00",
          home: p.home,
          away: p.away,
          status: "scheduled",
          hg: null,
          ag: null,
          pos: idx + 1
        });
      });
      __srvCtx.save("fixtures");
      playIn = __srvCtx.seasonFx().filter((f) => f.comp === "media_cup" && f.cupStage === "playin");
    }
  }
  if (!playIn.length || playIn.some((f) => f.status !== "done")) return;
  let qf = __srvCtx.seasonFx().filter((f) => f.comp === "media_cup" && f.cupStage === "qf");
  if (!qf.length) {
    const g = getMediaCupGroups();
    const w1 = winnerOf2(playIn[0]), w2 = winnerOf2(playIn[1]), w3 = winnerOf2(playIn[2]), w4 = winnerOf2(playIn[3]);
    if (w1 && w2 && w3 && w4) {
      const pairs = [
        { home: g.A[0].id, away: w1, label: "1/4 \u0444\u0438\u043D\u0430\u043B\u0430 \xB7 \u041C\u0430\u0442\u0447 1 (1A \u2014 \u041F\u043E\u0431. 2B/3C)" },
        { home: g.B[0].id, away: w2, label: "1/4 \u0444\u0438\u043D\u0430\u043B\u0430 \xB7 \u041C\u0430\u0442\u0447 2 (1B \u2014 \u041F\u043E\u0431. 2C/3D)" },
        { home: g.C[0].id, away: w3, label: "1/4 \u0444\u0438\u043D\u0430\u043B\u0430 \xB7 \u041C\u0430\u0442\u0447 3 (1C \u2014 \u041F\u043E\u0431. 2D/3A)" },
        { home: g.D[0].id, away: w4, label: "1/4 \u0444\u0438\u043D\u0430\u043B\u0430 \xB7 \u041C\u0430\u0442\u0447 4 (1D \u2014 \u041F\u043E\u0431. 2A/3B)" }
      ];
      const lastDate = playIn.map((f) => f.date).sort().pop() || "2026-10-08";
      pairs.forEach((p, idx) => {
        __srvCtx.db.fixtures.push({
          id: __srvCtx.uid(),
          season,
          comp: "media_cup",
          round: 12,
          cupStage: "qf",
          label: p.label,
          date: __srvCtx.addDays(lastDate, 7),
          time: "19:00",
          home: p.home,
          away: p.away,
          status: "scheduled",
          hg: null,
          ag: null,
          pos: idx + 1
        });
      });
      __srvCtx.save("fixtures");
      qf = __srvCtx.seasonFx().filter((f) => f.comp === "media_cup" && f.cupStage === "qf");
    }
  }
  if (!qf.length || qf.some((f) => f.status !== "done")) return;
  let sf = __srvCtx.seasonFx().filter((f) => f.comp === "media_cup" && f.cupStage === "sf");
  if (!sf.length) {
    const w1 = winnerOf2(qf[0]), w2 = winnerOf2(qf[1]), w3 = winnerOf2(qf[2]), w4 = winnerOf2(qf[3]);
    if (w1 && w2 && w3 && w4) {
      const lastDate = qf.map((f) => f.date).sort().pop() || "2026-10-15";
      [
        { home: w1, away: w2, label: "1/2 \u0444\u0438\u043D\u0430\u043B\u0430 \xB7 \u041C\u0430\u0442\u0447 1" },
        { home: w3, away: w4, label: "1/2 \u0444\u0438\u043D\u0430\u043B\u0430 \xB7 \u041C\u0430\u0442\u0447 2" }
      ].forEach((p, idx) => {
        __srvCtx.db.fixtures.push({
          id: __srvCtx.uid(),
          season,
          comp: "media_cup",
          round: 13,
          cupStage: "sf",
          label: p.label,
          date: __srvCtx.addDays(lastDate, 7),
          time: "19:00",
          home: p.home,
          away: p.away,
          status: "scheduled",
          hg: null,
          ag: null,
          pos: idx + 1
        });
      });
      __srvCtx.save("fixtures");
      sf = __srvCtx.seasonFx().filter((f) => f.comp === "media_cup" && f.cupStage === "sf");
    }
  }
  if (!sf.length || sf.some((f) => f.status !== "done")) return;
  const fin = __srvCtx.seasonFx().filter((f) => f.comp === "media_cup" && f.cupStage === "final");
  if (!fin.length) {
    const w1 = winnerOf2(sf[0]), w2 = winnerOf2(sf[1]);
    if (w1 && w2) {
      const lastDate = sf.map((f) => f.date).sort().pop() || "2026-10-22";
      __srvCtx.db.fixtures.push({
        id: __srvCtx.uid(),
        season,
        comp: "media_cup",
        round: 14,
        cupStage: "final",
        label: "\u0424\u0438\u043D\u0430\u043B Winline \u041A\u0443\u0431\u043A\u0430 \u041B\u0438\u0433\u0438",
        date: __srvCtx.addDays(lastDate, 7),
        time: "20:00",
        home: w1,
        away: w2,
        status: "scheduled",
        hg: null,
        ag: null,
        pos: 1
      });
      __srvCtx.save("fixtures");
    }
  }
}
__srvCtx.app.get("/api/media_cup/structure", (req, res) => {
  advanceMediaCupPlayoffs();
  const groups = getMediaCupGroups();
  const allMc = __srvCtx.seasonFx().filter((f) => f.comp === "media_cup");
  const enrich = (f) => ({
    ...f,
    homeName: __srvCtx.tn(f.home),
    awayName: __srvCtx.tn(f.away),
    homeLogo: __srvCtx.teamLogo(f.home),
    awayLogo: __srvCtx.teamLogo(f.away)
  });
  res.json({
    groups,
    playIn: allMc.filter((f) => f.cupStage === "playin").map(enrich),
    quarterfinals: allMc.filter((f) => f.cupStage === "qf").map(enrich),
    semifinals: allMc.filter((f) => f.cupStage === "sf").map(enrich),
    final: allMc.filter((f) => f.cupStage === "final").map(enrich)
  });
});
__srvCtx.app.get("/api/admin/coaches", __srvCtx.admin, (req, res) => {
  res.json({
    coaches: (__srvCtx.db.staff || []).filter((s) => s.role === "head"),
    staff: __srvCtx.db.staff || [],
    roles: __srvCtx.STAFF_ROLES
  });
});
__srvCtx.app.get("/api/admin/coach-requests", __srvCtx.admin, (req, res) => {
  const all = (__srvCtx.db.coachRequests || []).map(__srvCtx.coachRequestView);
  res.json({
    pending: all.filter((r) => r.status === "pending"),
    history: all.filter((r) => r.status !== "pending").slice(0, 30)
  });
});
__srvCtx.app.post("/api/admin/coach-request/respond", __srvCtx.admin, (req, res) => {
  const { requestId, action, reason } = req.body;
  const r = (__srvCtx.db.coachRequests || []).find((x) => x.id === requestId);
  if (!r || r.status !== "pending") return __srvCtx.fail(res, "\u0417\u0430\u044F\u0432\u043A\u0430 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u0430 \u0438\u043B\u0438 \u0443\u0436\u0435 \u0440\u0430\u0441\u0441\u043C\u043E\u0442\u0440\u0435\u043D\u0430");
  const tm = __srvCtx.team(r.clubId);
  if (!tm) return __srvCtx.fail(res, "\u041A\u043B\u0443\u0431 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D");
  const role = r.role || "head";
  const meta = __srvCtx.roleMetaFor(r.clubId, role) || __srvCtx.STAFF_ROLES[role] || __srvCtx.STAFF_ROLES.head;
  const roleTitle = meta?.title || r.roleTitle || "\u0413\u043B\u0430\u0432\u043D\u044B\u0439 \u0442\u0440\u0435\u043D\u0435\u0440";
  if (action === "approve") {
    if (!Array.isArray(__srvCtx.db.staff)) __srvCtx.db.staff = [];
    const prevList = __srvCtx.db.staff.filter((x) => x.teamId === r.clubId && x.role === role);
    if (role === "head") {
      for (const oldM of prevList) {
        oldM.teamId = null;
        oldM.teamName = "";
        oldM.freeAgent = true;
        oldM.formerTeamId = r.clubId;
        oldM.formerClub = tm.name || r.clubName || "";
        oldM.dismissedAt = __srvCtx.todayMsk();
        oldM.dismissedAtTs = Date.now();
        oldM.dismissedReason = "Покинул пост при назначении нового главного тренера";
        __srvCtx.cancelStaffOffersFor(oldM.id, "Тренер покинул клуб и стал свободным агентом");
      }
    } else {
      __srvCtx.db.staff = __srvCtx.db.staff.filter((x) => !(x.teamId === r.clubId && x.role === role));
      prevList.forEach((p) => __srvCtx.cancelStaffOffersFor(p.id, "\u0421\u043F\u0435\u0446\u0438\u0430\u043B\u0438\u0441\u0442 \u0431\u043E\u043B\u044C\u0448\u0435 \u043D\u0435 \u0440\u0430\u0431\u043E\u0442\u0430\u0435\u0442 \u0432 \u043A\u043B\u0443\u0431\u0435"));
    }
    if (role === "head") {
      delete tm.coachVacant;
      if (__srvCtx.db.coaches && !Array.isArray(__srvCtx.db.coaches) && __srvCtx.db.coaches[r.clubId]) {
        delete __srvCtx.db.coaches[r.clubId];
      }
    }
    const now = (/* @__PURE__ */ new Date()).toISOString();
    const member = {
      id: "staff_" + __srvCtx.uid(),
      name: r.name,
      role,
      roleTitle,
      teamId: r.clubId,
      teamName: tm.name || r.clubName || "",
      age: r.age,
      nationality: r.nationality || "",
      specialty: "",
      bio: "",
      brief: r.brief || "",
      pending: true,
      verified: false,
      favoriteFormation: role === "head" ? "4-3-3" : void 0,
      style: role === "head" ? "possession" : void 0,
      styleTitle: role === "head" ? "" : void 0,
      appointedAt: now,
      updatedAt: now
    };
    __srvCtx.db.staff.push(member);
    if (role === "head") {
      __srvCtx.resetCoachDramaOnChange(__srvCtx.getDramaCtx(), r.clubId, member);
    }
    r.status = "approved";
    r.resolvedAt = now;
    r.resolvedBy = "admin";
    r.appliedStaffId = member.id;
    __srvCtx.save(["staff", "coaches"]);
    try {
      __srvCtx.tg(`\u2705 \u0410\u0434\u043C\u0438\u043D\u0438\u0441\u0442\u0440\u0430\u0442\u043E\u0440 \u043E\u0434\u043E\u0431\u0440\u0438\u043B \u0437\u0430\u043C\u0435\u043D\u0443 (${__srvCtx.esc(roleTitle)}) \u0432 <b>${__srvCtx.esc(tm.name)}</b>: <b>${__srvCtx.esc(member.name)}</b>${r.prevName ? ` (\u0432\u043C\u0435\u0441\u0442\u043E ${__srvCtx.esc(r.prevName)})` : ""}.`);
    } catch {
    }
    return res.json({ ok: 1, approved: true, member, request: __srvCtx.coachRequestView(r), message: `\u0417\u0430\u043C\u0435\u043D\u0430 \u043E\u0434\u043E\u0431\u0440\u0435\u043D\u0430 (${roleTitle}): ${member.name}` });
  }
  r.status = "rejected";
  r.resolvedAt = (/* @__PURE__ */ new Date()).toISOString();
  r.resolvedBy = "admin";
  r.rejectReason = __srvCtx.cleanStr(reason, 300) || "\u041E\u0442\u043A\u043B\u043E\u043D\u0435\u043D\u043E \u0430\u0434\u043C\u0438\u043D\u0438\u0441\u0442\u0440\u0430\u0442\u043E\u0440\u043E\u043C";
  __srvCtx.save(["staff", "coaches"]);
  try {
    __srvCtx.tg(`\u274C \u0410\u0434\u043C\u0438\u043D\u0438\u0441\u0442\u0440\u0430\u0442\u043E\u0440 \u043E\u0442\u043A\u043B\u043E\u043D\u0438\u043B \u0437\u0430\u043C\u0435\u043D\u0443 (${__srvCtx.esc(roleTitle)}) \u0432 <b>${__srvCtx.esc(tm.name)}</b> (${__srvCtx.esc(r.name)}). \u041F\u0440\u0435\u0436\u043D\u0438\u0439 \u0441\u043F\u0435\u0446\u0438\u0430\u043B\u0438\u0441\u0442 \u0441\u043E\u0445\u0440\u0430\u043D\u0451\u043D.`);
  } catch {
  }
  res.json({ ok: 1, rejected: true, request: __srvCtx.coachRequestView(r), message: "\u0417\u0430\u044F\u0432\u043A\u0430 \u043E\u0442\u043A\u043B\u043E\u043D\u0435\u043D\u0430 \u2014 \u043F\u0440\u0435\u0436\u043D\u0438\u0439 \u0441\u043F\u0435\u0446\u0438\u0430\u043B\u0438\u0441\u0442 \u043E\u0441\u0442\u0430\u0451\u0442\u0441\u044F" });
});
__srvCtx.app.get("/api/admin/squad-edit-requests", __srvCtx.admin, (req, res) => {
  const all = (__srvCtx.db.squadEditRequests || []).map(__srvCtx.squadEditRequestView);
  res.json({
    pending: all.filter((r) => r.status === "pending"),
    history: all.filter((r) => r.status !== "pending").slice(0, 40)
  });
});
__srvCtx.app.post("/api/admin/squad-edit-request/respond", __srvCtx.admin, (req, res) => {
  const { requestId, action, reason, force } = req.body || {};
  const r = (__srvCtx.db.squadEditRequests || []).find((x) => x && x.id === requestId);
  if (!r || r.status !== "pending") return __srvCtx.fail(res, "Запрос не найден или уже рассмотрен");
  const tm = __srvCtx.team(r.clubId);
  if (!tm) return __srvCtx.fail(res, "Клуб не найден");
  const p = __srvCtx.player(r.playerId);
  const nowIso = (/* @__PURE__ */ new Date()).toISOString();
  if (!Array.isArray(__srvCtx.db.clubNotifications)) __srvCtx.db.clubNotifications = [];

  if (action === "approve") {
    if (!p) return __srvCtx.fail(res, "Игрок не найден в базе");
    const inRoster = p.teamId === r.clubId;
    const inSquad = __srvCtx.squadOf(r.clubId).some((x) => x.id === p.id);
    if (!inRoster && !inSquad) {
      return __srvCtx.fail(res, "Игрок больше не числится в составе этого клуба");
    }
    if (r.kind === "nation") {
      const prevNation = p.nation || "";
      const wasLeg = __srvCtx.isLegionnaire(p);
      p.nation = r.nextNation;
      if (tm && (tm.comp === "rpl" || tm.comp === "fnl") && inSquad && !wasLeg && __srvCtx.isLegionnaire(p) && !force) {
        const limit = __srvCtx.getRplLegionLimit(__srvCtx.S());
        const legions = __srvCtx.squadOf(r.clubId).filter(__srvCtx.isLegionnaire).length;
        if (legions > limit.inSquad) {
          p.nation = prevNation;
          return __srvCtx.fail(res, `С этой страной игрок станет легионером, а лимит легионеров в заявке ${tm.comp === "fnl" ? "Первой лиги" : "РПЛ"} — ${limit.inSquad} (лимит ${limit.label}).`);
        }
      }
      p.updatedAt = nowIso;
    } else if (r.kind === "positions") {
      if (r.nextPos && __srvCtx.CANON_POSES.includes(r.nextPos)) {
        p.pos = r.nextPos;
      }
      p.altPositions = __srvCtx.normalizeAltPositions(Array.isArray(r.nextAltPositions) ? r.nextAltPositions : p.altPositions, p.pos);
      p.updatedAt = nowIso;
    } else {
      return __srvCtx.fail(res, "Неизвестный тип запроса");
    }
    r.status = "approved";
    r.resolvedAt = nowIso;
    r.resolvedBy = "admin";
    const summaryLabel = r.kind === "nation"
      ? `гражданство ${r.prevNation || "—"} → ${r.nextNation}`
      : `позиции ${[r.nextPos, ...(r.nextAltPositions || [])].join("/")}`;
    __srvCtx.db.clubNotifications.unshift({
      id: "notif_" + __srvCtx.uid(),
      teamId: r.clubId,
      type: "squad_edit_request",
      subtype: "approved",
      title: `Одобрен запрос по игроку ${p.name}`,
      message: `Администратор одобрил изменение (${summaryLabel}) для игрока ${p.name}.`,
      read: false,
      createdAt: nowIso
    });
    if (__srvCtx.db.clubNotifications.length > 500) __srvCtx.db.clubNotifications.length = 500;
    __srvCtx.save(["clubNotifications", "staff", "coaches"]);
    try {
      __srvCtx.tg(`✅ Администратор одобрил запрос клуба <b>${__srvCtx.esc(tm.name)}</b> по игроку <b>${__srvCtx.esc(p.name)}</b> (${__srvCtx.esc(summaryLabel)}).`);
    } catch {
    }
    return res.json({
      ok: 1,
      approved: true,
      request: __srvCtx.squadEditRequestView(r),
      player: { id: p.id, name: p.name, nation: p.nation, pos: p.pos, altPositions: p.altPositions },
      message: `Запрос одобрен: ${p.name} (${summaryLabel})`
    });
  }

  r.status = "rejected";
  r.resolvedAt = nowIso;
  r.resolvedBy = "admin";
  r.rejectReason = __srvCtx.cleanStr(reason, 300) || "Отклонено администратором";
  const rejLabel = r.kind === "nation"
    ? `гражданство ${r.prevNation || "—"} → ${r.nextNation}`
    : `позиции ${[r.nextPos, ...(r.nextAltPositions || [])].join("/")}`;
  __srvCtx.db.clubNotifications.unshift({
    id: "notif_" + __srvCtx.uid(),
    teamId: r.clubId,
    type: "squad_edit_request",
    subtype: "rejected",
    title: `Отклонён запрос по игроку ${p?.name || r.playerName}`,
    message: `Администратор отклонил запрос (${rejLabel}) для игрока ${p?.name || r.playerName}. Причина: ${r.rejectReason}`,
    read: false,
    createdAt: nowIso
  });
  if (__srvCtx.db.clubNotifications.length > 500) __srvCtx.db.clubNotifications.length = 500;
  __srvCtx.save(["clubNotifications", "staff", "coaches"]);
  try {
    __srvCtx.tg(`❌ Администратор отклонил запрос клуба <b>${__srvCtx.esc(tm.name)}</b> по игроку <b>${__srvCtx.esc(p?.name || r.playerName)}</b> (${__srvCtx.esc(rejLabel)}). Причина: ${__srvCtx.esc(r.rejectReason)}.`);
  } catch {
  }
  res.json({ ok: 1, rejected: true, request: __srvCtx.squadEditRequestView(r), message: "Запрос отклонён — данные игрока остались без изменений" });
});
__srvCtx.app.get("/api/admin/staff-offers", __srvCtx.admin, (req, res) => {
  const all = (__srvCtx.db.staffOffers || []).map(__srvCtx.staffOfferView);
  res.json({ pending: all.filter((o) => o.status === "pending"), history: all.filter((o) => o.status !== "pending").slice(0, 30) });
});
__srvCtx.app.post("/api/admin/staff-offer/respond", __srvCtx.admin, (req, res) => {
  const { offerId, action, force } = req.body;
  const o = (__srvCtx.db.staffOffers || []).find((x) => x.id === offerId);
  if (!o || o.status !== "pending") return __srvCtx.fail(res, "\u0417\u0430\u044F\u0432\u043A\u0430 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u0430 \u0438\u043B\u0438 \u0443\u0436\u0435 \u0437\u0430\u043A\u0440\u044B\u0442\u0430");
  if (action === "approve") {
    o.adminApproval = "approved";
    if (force) o.clubApproval = "approved";
    const r = __srvCtx.executeStaffOfferIfApproved(o);
    __srvCtx.save(["clubNotifications", "staffOffers", "staff"]);
    return res.json({ ok: 1, approved: true, executed: r.executed, offer: __srvCtx.staffOfferView(o), message: r.executed ? "\u0421\u0434\u0435\u043B\u043A\u0430 \u0437\u0430\u0432\u0435\u0440\u0448\u0435\u043D\u0430" : r.error ? `\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u0437\u0430\u0432\u0435\u0440\u0448\u0438\u0442\u044C: ${r.error}` : "\u041E\u0434\u043E\u0431\u0440\u0435\u043D\u043E. \u0416\u0434\u0451\u043C \u0441\u043E\u0433\u043B\u0430\u0441\u0438\u044F \u043A\u043B\u0443\u0431\u0430-\u043F\u0440\u043E\u0434\u0430\u0432\u0446\u0430." });
  }
  o.adminApproval = "rejected";
  o.status = "rejected";
  o.rejectReason = "\u041E\u0442\u043A\u043B\u043E\u043D\u0435\u043D\u043E \u0430\u0434\u043C\u0438\u043D\u0438\u0441\u0442\u0440\u0430\u0442\u043E\u0440\u043E\u043C";
  __srvCtx.save(["clubNotifications", "staffOffers", "staff"]);
  res.json({ ok: 1, rejected: true, message: "\u0417\u0430\u044F\u0432\u043A\u0430 \u043E\u0442\u043A\u043B\u043E\u043D\u0435\u043D\u0430" });
});
__srvCtx.app.post("/api/admin/coach", __srvCtx.admin, async (req, res) => {
  const { name, role = "head", teamId = "", age: reqAge, nationality: reqNat, specialty: reqSpec, favoriteFormation = "", bio: reqBio, style: reqStyle, mode } = req.body;
  if (!name) return __srvCtx.fail(res, "\u0423\u043A\u0430\u0436\u0438\u0442\u0435 \u0424\u0418\u041E \u0441\u043F\u0435\u0446\u0438\u0430\u043B\u0438\u0441\u0442\u0430");
  if (!__srvCtx.db.staff) __srvCtx.db.staff = [];
  const validRole = __srvCtx.STAFF_ROLE_LIST.includes(role) ? role : "head";
  const roleMeta = __srvCtx.STAFF_ROLES[validRole] || __srvCtx.STAFF_ROLES.head;
  const tm = __srvCtx.team(teamId);
  const reqBioClean = __srvCtx.cleanStr(reqBio, 1200);
  const useAI = mode === "ai" || (mode !== "manual" && !reqBioClean);
  const member: any = {
    id: "staff_" + __srvCtx.uid(),
    name: String(name).trim(),
    role: validRole,
    roleTitle: roleMeta.title,
    teamId: teamId || "",
    teamName: tm ? tm.name : "",
    freeAgent: !tm,
    appointedAt: tm ? (/* @__PURE__ */ new Date()).toISOString() : void 0,
    age: Number(reqAge) >= 25 && Number(reqAge) <= 85 ? Math.round(Number(reqAge)) : void 0,
    nationality: reqNat ? String(reqNat).trim() : "",
    specialty: reqSpec ? __srvCtx.cleanStr(reqSpec, 300) : "",
    favoriteFormation: validRole === "head" ? (favoriteFormation || "") : void 0,
    style: validRole === "head" ? (reqStyle || "") : void 0,
    styleTitle: validRole === "head" ? "" : void 0,
    bio: reqBioClean || "",
    pending: false,
    verified: false
  };
  if (useAI) {
    if (!__srvCtx.hasLLM()) {
      return __srvCtx.fail(res, "\u041D\u0435 \u043D\u0430\u0441\u0442\u0440\u043E\u0435\u043D \u043A\u043B\u044E\u0447 \u043D\u0435\u0439\u0440\u043E\u0441\u0435\u0442\u0438 \u2014 \u0440\u0435\u0430\u043B\u044C\u043D\u044B\u0439 \u043F\u0440\u043E\u0444\u0438\u043B\u044C \u043D\u0435 \u043C\u043E\u0436\u0435\u0442 \u0431\u044B\u0442\u044C \u0441\u043E\u0437\u0434\u0430\u043D");
    }
    try {
      const r = await __srvCtx.staffPortrait(member);
      if (!r.ok) {
        return __srvCtx.fail(res, "\u0421\u043F\u0435\u0446\u0438\u0430\u043B\u0438\u0441\u0442 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D \u0432 \u0440\u0435\u0430\u043B\u044C\u043D\u044B\u0445 \u0434\u0430\u043D\u043D\u044B\u0445 \u2014 \u0437\u0430\u0433\u043B\u0443\u0448\u043A\u0430 \u043D\u0435 \u0441\u043E\u0437\u0434\u0430\u0432\u0430\u043B\u0430\u0441\u044C, \u0434\u043E\u0431\u0430\u0432\u044C\u0442\u0435 \u0432\u0440\u0443\u0447\u043D\u0443\u044E", 404);
      }
    } catch (e) {
      return __srvCtx.fail(res, "\u041E\u0448\u0438\u0431\u043A\u0430 \u0418\u0418 \u043F\u0440\u0438 \u043F\u043E\u0438\u0441\u043A\u0435 \u0441\u043F\u0435\u0446\u0438\u0430\u043B\u0438\u0441\u0442\u0430: " + (e?.message || e));
    }
  }
  if (tm && validRole === "head") delete tm.coachVacant;
  __srvCtx.db.staff.push(member);
  __srvCtx.save(["staff", "coaches"]);
  res.json({ ok: 1, coach: member, member });
});
__srvCtx.app.post("/api/admin/coach/assign", __srvCtx.admin, (req, res) => {
  const { coachId, teamId, role } = req.body;
  const c = (__srvCtx.db.staff || []).find((x) => x.id === coachId);
  if (!c) return __srvCtx.fail(res, "\u0421\u043F\u0435\u0446\u0438\u0430\u043B\u0438\u0441\u0442 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D");
  c.teamId = teamId || "";
  const tm = __srvCtx.team(teamId);
  c.teamName = tm ? tm.name : "";
  if (role && __srvCtx.STAFF_ROLE_LIST.includes(role)) {
    c.role = role;
    c.roleTitle = __srvCtx.STAFF_ROLES[role]?.title || c.roleTitle;
  }
  if (tm) {
    delete c.freeAgent;
    c.appointedAt = (/* @__PURE__ */ new Date()).toISOString();
    if (c.role === "head") delete tm.coachVacant;
  } else {
    c.freeAgent = true;
  }
  __srvCtx.save(["staff", "coaches"]);
  res.json({ ok: 1, coach: c, member: c });
});
__srvCtx.app.post("/api/admin/coach/update", __srvCtx.admin, (req, res) => {
  const { id, name, role, teamId, age: age2, nationality, specialty, favoriteFormation, bio } = req.body;
  const c = (__srvCtx.db.staff || []).find((x) => x.id === id);
  if (!c) return __srvCtx.fail(res, "\u0421\u043F\u0435\u0446\u0438\u0430\u043B\u0438\u0441\u0442 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D");
  if (name) c.name = String(name).trim();
  if (role && __srvCtx.STAFF_ROLE_LIST.includes(role)) {
    c.role = role;
    c.roleTitle = __srvCtx.STAFF_ROLES[role]?.title || c.roleTitle;
  }
  if (teamId !== void 0) {
    c.teamId = teamId || "";
    const tm = __srvCtx.team(teamId);
    c.teamName = tm ? tm.name : "";
    if (tm) {
      delete c.freeAgent;
      if (c.role === "head") delete tm.coachVacant;
    } else {
      c.freeAgent = true;
    }
  }
  if (age2) c.age = Number(age2) || c.age;
  if (nationality) c.nationality = String(nationality).trim();
  if (specialty) c.specialty = String(specialty).trim();
  if (favoriteFormation && c.role === "head") c.favoriteFormation = String(favoriteFormation).trim();
  if (bio) c.bio = String(bio).trim();
  if (bio || specialty) c.pending = false;
  __srvCtx.save("staff");
  res.json({ ok: 1, coach: c, member: c });
});
__srvCtx.app.post("/api/admin/coach/delete", __srvCtx.admin, (req, res) => {
  const { id } = req.body;
  const idx = (__srvCtx.db.staff || []).findIndex((x) => x.id === id);
  if (idx < 0) return __srvCtx.fail(res, "\u0421\u043F\u0435\u0446\u0438\u0430\u043B\u0438\u0441\u0442 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D");
  __srvCtx.db.staff.splice(idx, 1);
  __srvCtx.save("staff");
  res.json({ ok: 1 });
});
__srvCtx.app.post("/api/admin/club/custom", __srvCtx.admin, (req, res) => {
  const { name, city, country } = req.body;
  if (!name) return __srvCtx.fail(res, "\u0423\u043A\u0430\u0436\u0438\u0442\u0435 \u043D\u0430\u0437\u0432\u0430\u043D\u0438\u0435 \u043A\u043B\u0443\u0431\u0430");
  const nm = String(name).trim();
  const existing = __srvCtx.db.teams.find((t) => t.name.toLowerCase() === nm.toLowerCase());
  if (existing) return res.json({ ok: 1, team: existing });
  const newTeam = {
    id: "tm_" + __srvCtx.uid(),
    name: nm,
    comp: "friendly",
    city: String(city || "").trim(),
    country: String(country || "").trim(),
    lat: null,
    lon: null,
    stadium: "",
    logo: __srvCtx.getTeamLogo(nm, "", "friendly"),
    code: Math.random().toString(36).slice(2, 6).toUpperCase() + "-" + Math.random().toString(36).slice(2, 6).toUpperCase()
  };
  __srvCtx.db.teams.push(newTeam);
  __srvCtx.save(["staff", "teams", "coaches"]);
  res.json({ ok: 1, team: newTeam });
});
function syncRplFridaySchedules() {
  const rplCupDates = new Set(
    (__srvCtx.db.fixtures || []).filter((f) => __srvCtx.isCupRplPath(f)).map((f) => f.gameDate || f.date).filter(Boolean)
  );
  const rplFx = (__srvCtx.db.fixtures || []).filter((f) => f.comp === "rpl");
  const byRound: Record<string, any[]> = {};
  rplFx.forEach((f) => {
    byRound[f.round] = byRound[f.round] || [];
    byRound[f.round].push(f);
  });
  let changed = false;
  const avoidCupDay = (d) => {
    if (!rplCupDates.has(d)) return d;
    for (let delta = 1; delta <= 7; delta++) {
      const p = __srvCtx.addDays(d, delta);
      if (!rplCupDates.has(p)) return p;
      const m = __srvCtx.addDays(d, -delta);
      if (!rplCupDates.has(m)) return m;
    }
    return d;
  };
  for (const [rStr, list] of Object.entries(byRound)) {
    const ri = Number(rStr) - 1;
    if (!list || list.length < 8) continue;
    if (list.some((f) => f.status !== "scheduled" || f.manualSchedule || f.postponed || f.origGameDate)) {
      continue;
    }
    let sat = list.map((f) => f.date).find((d) => (/* @__PURE__ */ new Date(d + "T12:00:00Z")).getUTCDay() === 6);
    if (!sat) {
      const d0 = list[0].date;
      const day = (/* @__PURE__ */ new Date(d0 + "T12:00:00Z")).getUTCDay();
      sat = __srvCtx.addDays(d0, (6 - day + 7) % 7);
    }
    const tue = __srvCtx.addDays(sat, -4), wed = __srvCtx.addDays(sat, -3), thu = __srvCtx.addDays(sat, -2);
    const hasRplCup = rplCupDates.has(tue) || rplCupDates.has(wed) || rplCupDates.has(thu);
    if (!hasRplCup) {
      const satCount = ri % 2 === 0 ? 3 : 4;
      list.forEach((f, mi) => {
        let newDate = sat, newTime = "16:30";
        if (mi === 0) {
          newDate = __srvCtx.addDays(sat, -1);
          newTime = "19:00";
        } else if (mi <= satCount) {
          newDate = sat;
          const times = satCount === 3 ? ["14:00", "16:30", "19:00"] : ["13:00", "15:15", "17:30", "20:00"];
          newTime = times[(mi - 1) % times.length];
        } else {
          newDate = __srvCtx.addDays(sat, 1);
          const sunTimes = satCount === 3 ? ["14:00", "16:30", "19:00", "21:00"] : ["14:00", "16:30", "19:00"];
          newTime = sunTimes[(mi - 1 - satCount) % sunTimes.length];
        }
        newDate = avoidCupDay(newDate);
        if (f.date !== newDate || f.time !== newTime || f.gameDate !== newDate || f.gameTime !== newTime) {
          f.date = newDate;
          f.gameDate = newDate;
          f.time = newTime;
          f.gameTime = newTime;
          changed = true;
        }
      });
    } else {
      list.forEach((f, mi) => {
        let newDate = sat, newTime = "16:30";
        if (mi < 3) {
          newDate = sat;
          newTime = ["14:00", "16:30", "19:00"][mi];
        } else if (mi < 7) {
          newDate = __srvCtx.addDays(sat, 1);
          newTime = ["14:00", "16:30", "19:00", "21:00"][mi - 3];
        } else {
          newDate = __srvCtx.addDays(sat, 2);
          newTime = "19:30";
        }
        newDate = avoidCupDay(newDate);
        if (f.date !== newDate || f.time !== newTime || f.gameDate !== newDate || f.gameTime !== newTime) {
          f.date = newDate;
          f.gameDate = newDate;
          f.time = newTime;
          f.gameTime = newTime;
          changed = true;
        }
      });
    }
  }
  if (changed) __srvCtx.save("fixtures");
}
}
