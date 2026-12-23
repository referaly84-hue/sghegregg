// @ts-nocheck
// Admin national teams, friendly requests & seasonal tournaments
import type { Express } from "express";
import type { ServerContext } from "../server_types.ts";

export function registerAdminNationalFriendliesModule(_app: Express, __srvCtx: ServerContext) {
  Object.defineProperties(__srvCtx, {
    ensureForeignNationalTeam: { enumerable: true, configurable: true, get: () => ensureForeignNationalTeam },
    ensureNationalTeam: { enumerable: true, configurable: true, get: () => ensureNationalTeam },
    normalizeNationalTeamType: { enumerable: true, configurable: true, get: () => normalizeNationalTeamType },
    notifyTournamentInviteTg: { enumerable: true, configurable: true, get: () => notifyTournamentInviteTg },
    syncNationalTeamFixtures: { enumerable: true, configurable: true, get: () => syncNationalTeamFixtures },
  });

function ensureForeignNationalTeam(rawOppName: string, defaultU21: boolean) {
  __srvCtx.ensureNtTeams();
  const s = String(rawOppName || "").trim();
  const low = s.toLowerCase();
  if (/^(?:сборная\s+)?(?:росси[ия]|рф)(?:\s|$)/i.test(low)) {
    const oppIsU21 = /\bu21\b|u-21|молод[её]ж/i.test(low);
    return __srvCtx.team(oppIsU21 ? __srvCtx.NT_TID.u21 : __srvCtx.NT_TID.main);
  }
  const { country: parsedCountry, isU21: parsedU21 } = __srvCtx.stripNationalOpponentCountry(s);
  const isU21 = parsedU21 || defaultU21;
  const preset = __srvCtx.resolvePresetForeignNational(parsedCountry || s);
  const country = preset ? preset.country : parsedCountry;
  const key = String(country || "").trim().toLowerCase();
  const bank = __srvCtx.FOREIGN_NT_NAME_BANKS[key];
  const displayName = preset
    ? (isU21 ? `${preset.name} U21` : preset.name)
    : (s.startsWith("Сборная") ? s : (isU21 && !/\bu21\b/i.test(s) ? `${country} U21` : s));
  const tid = (preset && !isU21) ? preset.tid : `tm_ntf_${__srvCtx.slugifyNtId(displayName)}`;
  let t = __srvCtx.db.teams.find((x) => x.id === tid);
  const compId = isU21 ? "national_u21" : "national";
  if (!t) {
    const existingByName = __srvCtx.db.teams.find((x) => String(x.name || "").trim().toLowerCase() === displayName.toLowerCase() && (x.national || x.nationalForeign));
    const resolvedNtLogo = __srvCtx.getTeamLogo(displayName) || __srvCtx.getTeamLogo(country) || "/logos/leagues/cup.svg";
    if (existingByName) {
      t = existingByName;
      if (resolvedNtLogo.startsWith("/assets/") && (!t.logo || t.logo === "/logos/leagues/cup.svg")) t.logo = resolvedNtLogo;
    } else {
      t = {
        id: tid,
        name: displayName,
        comp: compId,
        city: preset?.city || bank?.capital || country || "",
        country: country || displayName,
        stadium: preset?.stadium || bank?.stadium || `Национальный стадион (${country || displayName})`,
        logo: resolvedNtLogo,
        national: "foreign",
        nationalForeign: true
      };
      __srvCtx.db.teams.push(t);
    }
  } else {
    const resolvedNtLogo = __srvCtx.getTeamLogo(displayName) || __srvCtx.getTeamLogo(country) || "";
    if (resolvedNtLogo.startsWith("/assets/") && (!t.logo || t.logo === "/logos/leagues/cup.svg")) t.logo = resolvedNtLogo;
    if (preset) {
      if (!t.city) t.city = preset.city;
      if (!t.stadium) t.stadium = preset.stadium;
      if (!t.country) t.country = preset.country;
    }
  }
  const coachSpec = preset
    ? preset.coach
    : {
        name: bank?.coach || `Главный тренер ${t.name}`,
        nationality: country || displayName,
        age: 49,
        style: "possession",
        styleTitle: "Сбалансированный международный стиль",
        favoriteFormation: "4-3-3",
        reputation: 78,
        temperament: "Уравновешенный",
        quote: "Мы уважаем соперника, но выходим играть на победу."
      };
  __srvCtx.upsertNtHeadCoach(t.id, t.name, coachSpec);
  const curSquadForTm = __srvCtx.squadOf(t.id);
  if (t.tmImported || curSquadForTm.some((p: any) => p?.__tm)) {
    if (curSquadForTm.length >= 11) return t;
  }
  if (preset) {
    const curSquad = curSquadForTm;
    const hasAllPreset = curSquad.length >= (isU21 ? 15 : preset.players.length) && curSquad.every((p) => p?.presetNationalKey === preset.key);
    if (!hasAllPreset) {
      __srvCtx.generateForeignNationalSquad(t, country || displayName, isU21);
    }
  } else if (curSquadForTm.length < 15) {
    __srvCtx.generateForeignNationalSquad(t, country || displayName, isU21);
  }
  return t;
}
function ensurePresetForeignNationalTeams() {
  let ch = __srvCtx.ensureNtTeams();
  for (const def of Object.values(__srvCtx.PRESET_FOREIGN_NATIONAL_TEAMS)) {
    const beforeTeams = (__srvCtx.db.teams || []).length;
    const beforePlayers = (__srvCtx.db.players || []).length;
    const beforeCoach = __srvCtx.db.coaches?.[def.tid]?.name || "";
    const beforeSquadLen = Array.isArray(__srvCtx.db.squads?.[def.tid]) ? __srvCtx.db.squads[def.tid].length : 0;
    const t = ensureForeignNationalTeam(def.name, false);
    const afterCoach = __srvCtx.db.coaches?.[t.id]?.name || "";
    const afterSquadLen = Array.isArray(__srvCtx.db.squads?.[t.id]) ? __srvCtx.db.squads[t.id].length : 0;
    if ((__srvCtx.db.teams || []).length !== beforeTeams || (__srvCtx.db.players || []).length !== beforePlayers || beforeCoach !== afterCoach || beforeSquadLen !== afterSquadLen) {
      ch = true;
    }
  }
  return ch;
}
function syncNationalTeamFixtures() {
  if (!__srvCtx.db || __srvCtx.db._wipedEmpty || !Array.isArray(__srvCtx.db.teams) || !__srvCtx.db.teams.length) return false;
  let ch = ensurePresetForeignNationalTeams();
  const activeNtIds = new Set<string>();
  const curSeason = __srvCtx.S();
  for (const tt of ["main", "u21"] as const) {
    const nt = ensureNationalTeam(tt);
    const compId = tt === "u21" ? "national_u21" : "national";
    const ruTid = __srvCtx.NT_TID[tt];
    const matches = Array.isArray(nt?.current?.matches) ? nt.current.matches : [];
    for (const m of matches) {
      if (!m || !m.opponent) continue;
      if (!m.id) { m.id = __srvCtx.uid(); ch = true; }
      const oppTeam = ensureForeignNationalTeam(m.opponent, tt === "u21");
      const isHome = m.home !== false;
      const homeTid = isHome ? ruTid : oppTeam.id;
      const awayTid = isHome ? oppTeam.id : ruTid;
      const gDate = String(m.gameDate || m.date || "").trim();
      const gTime = String(m.gameTime || m.time || "19:00").trim();
      const rDate = String(m.realDate || m.date || gDate || __srvCtx.todayMsk()).trim();
      const rTime = String(m.realTime || m.time || gTime || "19:00").trim();
      const fid = m.fixtureId || `ntfix_${tt}_${m.id}`;
      activeNtIds.add(fid);
      let f = __srvCtx.fx(fid);
      const label = nt.current?.title || (tt === "u21" ? "Сборная России U21 · Товарищеский матч" : "Сборная России · Товарищеский матч");
      const stadium = String(m.stadium || (isHome ? (tt === "u21" ? "«Арена Химки» (г. Химки)" : "БСА «Лужники» (г. Москва)") : (oppTeam.stadium || `Национальный стадион (${oppTeam.country || oppTeam.name})`)) || "").trim();
      const city = String(m.city || (isHome ? "Москва" : oppTeam.city || "") || "").trim();
      if (!f) {
        f = {
          id: fid,
          season: curSeason,
          comp: compId,
          round: 1,
          label,
          date: gDate || rDate,
          time: gTime,
          gameDate: gDate || rDate,
          gameTime: gTime,
          realDate: rDate,
          realTime: rTime,
          home: homeTid,
          away: awayTid,
          status: m.status === "done" ? "done" : "scheduled",
          hg: m.hg ?? null,
          ag: m.ag ?? null,
          pen: m.pen || null,
          pos: 0,
          ntTeamType: tt,
          ntMatchId: m.id,
          stadium,
          city
        };
        try { __srvCtx.assignFixtureWeather(f); } catch {}
        __srvCtx.db.fixtures.push(f);
        ch = true;
      } else {
        if (f.comp !== compId) { f.comp = compId; ch = true; }
        if (f.ntTeamType !== tt) { f.ntTeamType = tt; ch = true; }
        if (f.ntMatchId !== m.id) { f.ntMatchId = m.id; ch = true; }
        if (f.status === "scheduled") {
          if (f.manualSchedule) {
            if (f.date && m.date !== f.date) { m.date = f.date; m.gameDate = f.gameDate || f.date; ch = true; }
            if (f.time && m.time !== f.time) { m.time = f.time; m.gameTime = f.gameTime || f.time; ch = true; }
            if (f.realDate && m.realDate !== f.realDate) { m.realDate = f.realDate; ch = true; }
            if (f.realTime && m.realTime !== f.realTime) { m.realTime = f.realTime; ch = true; }
          } else {
            const nextDate = gDate || rDate;
            if (f.home !== homeTid) { f.home = homeTid; ch = true; }
            if (f.away !== awayTid) { f.away = awayTid; ch = true; }
            if (nextDate && f.date !== nextDate) { f.date = nextDate; f.gameDate = nextDate; ch = true; }
            if (f.time !== gTime) { f.time = gTime; f.gameTime = gTime; ch = true; }
            if (rDate && f.realDate !== rDate) { f.realDate = rDate; ch = true; }
            if (rTime && f.realTime !== rTime) { f.realTime = rTime; ch = true; }
            if (stadium && f.stadium !== stadium) { f.stadium = stadium; ch = true; }
            if (city && f.city !== city) { f.city = city; ch = true; }
            if (f.label !== label) { f.label = label; ch = true; }
          }
        } else {
          if (m.status !== f.status) { m.status = f.status; ch = true; }
          if (m.hg !== f.hg) { m.hg = f.hg; ch = true; }
          if (m.ag !== f.ag) { m.ag = f.ag; ch = true; }
          if (f.pen && m.pen !== f.pen) { m.pen = f.pen; ch = true; }
        }
      }
      if (m.fixtureId !== f.id) { m.fixtureId = f.id; ch = true; }
      if (!m.realDate && f.realDate) { m.realDate = f.realDate; ch = true; }
      if (!m.realTime && f.realTime) { m.realTime = f.realTime; ch = true; }
    }
  }
  const beforeLen = (__srvCtx.db.fixtures || []).length;
  __srvCtx.db.fixtures = (__srvCtx.db.fixtures || []).filter((f) => {
    if (!f) return false;
    if ((f.comp === "national" || f.comp === "national_u21") && String(f.id || "").startsWith("ntfix_") && f.status === "scheduled" && !activeNtIds.has(f.id)) {
      return false;
    }
    return true;
  });
  if (__srvCtx.db.fixtures.length !== beforeLen) ch = true;
  if (ch) __srvCtx.invalidateAgg();
  return ch;
}
function notifyTournamentInviteTg(trn: any, teamIds: Array<string | null | undefined>): number {
  if (!trn || !Array.isArray(teamIds) || !teamIds.length) return 0;
  const uniqueTids = [...new Set(teamIds.map((x) => String(x || "").trim()).filter(Boolean))];
  if (!uniqueTids.length) return 0;
  const siteUrl = String(__srvCtx.db?.settings?.siteUrl || process.env.APP_URL || "").trim().replace(/\/+$/, "");
  const isHttpsUrl = /^https:\/\//i.test(siteUrl);
  const seasonEmoji = trn.pauseType === "winter" ? "❄️" : "☀️";
  const seasonLabel = trn.pauseType === "winter" ? "зимний турнир" : "летний турнир";
  const stadiumStr = trn.stadium ? ` (${__srvCtx.esc(trn.stadium)})` : "";
  const datesStr = `${__srvCtx.esc(__srvCtx.ruDateStr(trn.startDate))}${trn.endDate ? ` — ${__srvCtx.esc(__srvCtx.ruDateStr(trn.endDate))}` : ""}`;
  const prizeLine = Number(trn.prizePool || 0) > 0
    ? `\n💰 Призовой фонд: <b>€${Number(trn.prizePool).toLocaleString("ru-RU")}</b>`
    : "";
  const closeStr = trn.invitesCloseAtMsk
    ? `\n⏰ Приём заявок: <b>до ${__srvCtx.esc(__srvCtx.ruDateStr(String(trn.invitesCloseAtMsk).slice(0, 10)))} ${__srvCtx.esc(String(trn.invitesCloseAtMsk).slice(11, 16))} МСК</b>`
    : "";
  const descLine = trn.description ? `\n\n📝 <i>${__srvCtx.esc(trn.description)}</i>` : "";
  const linkLine = siteUrl ? `\n🔗 <a href="${__srvCtx.esc(siteUrl)}/#/tournaments">Открыть «Сборы и турниры»</a>` : "";
  const replyMarkup = isHttpsUrl
    ? { inline_keyboard: [[{ text: "🏆 Открыть «Сборы и турниры»", web_app: { url: `${siteUrl}/#/tournaments` } }]] }
    : undefined;

  let queuedClubs = 0;
  for (const tid of uniqueTids) {
    const t = __srvCtx.team(tid);
    if (!t) continue;
    const chatIds = __srvCtx.resolveClubTgChatIds([tid]);
    if (!chatIds.length) continue;
    const msg =
      `🏆 <b>Приглашение на турнир!</b>\n\n` +
      `Клуб «<b>${__srvCtx.esc(t.name)}</b>» приглашён на ${seasonEmoji} <b>${seasonLabel} «${__srvCtx.esc(trn.name)}»</b>\n` +
      `📍 Место: <b>${__srvCtx.esc(trn.city)}, ${__srvCtx.esc(trn.country)}</b>${stadiumStr}\n` +
      `📅 Даты: <b>${datesStr}</b>\n` +
      `🎯 Формат: <b>${__srvCtx.esc(trn.formatTitle || "")}</b>` +
      `${prizeLine}${closeStr}${descLine}\n\n` +
      `Вы можете подтвердить участие (с выбором маршрута и отеля) или отказаться в разделе «Сборы и турниры».${linkLine}`;
    __srvCtx.enqueueClubTgMessage([tid], msg, replyMarkup ? { replyMarkup } : undefined);
    queuedClubs++;
  }
  return queuedClubs;
}
__srvCtx.app.get("/api/admin/friendly-requests", __srvCtx.admin, (req, res) => {
  __srvCtx.expireFriendlies();
  const list = __srvCtx.db.friendlyRequests || [];
  res.json({
    pending: list.filter((r) => r.status === "pending").sort((a, b) => a.date.localeCompare(b.date)).map(__srvCtx.pubFriendly),
    closed: list.filter((r) => r.status !== "pending").sort((a, b) => String(b.resolvedAt || b.createdAt).localeCompare(String(a.resolvedAt || a.createdAt))).slice(0, 40).map(__srvCtx.pubFriendly),
    breaks: __srvCtx.upcomingFriendlyBreaks()
  });
});
__srvCtx.app.post("/api/admin/friendly/resolve", __srvCtx.admin, (req, res) => {
  __srvCtx.expireFriendlies();
  const { id, action, comment } = req.body || {};
  const r = (__srvCtx.db.friendlyRequests || []).find((x) => x.id === id);
  if (!r) return __srvCtx.fail(res, "\u0417\u0430\u044F\u0432\u043A\u0430 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u0430");
  if (r.status !== "pending") return __srvCtx.fail(res, "\u0417\u0430\u044F\u0432\u043A\u0430 \u0443\u0436\u0435 \u0437\u0430\u043A\u0440\u044B\u0442\u0430");
  if (action === "approve") {
    r.adminApproval = "approved";
    if (comment) r.adminComment = __srvCtx.cleanTxt(comment, 200);
    const out = __srvCtx.tryFinalizeFriendly(r);
    __srvCtx.save("friendlyRequests");
    return res.json({
      ok: 1,
      executed: out.executed,
      error: out.error,
      message: out.executed ? (r.intraSquad ? "Внутрикомандный спарринг одобрен и добавлен в календарь." : "\u041C\u0430\u0442\u0447 \u0434\u043E\u0431\u0430\u0432\u043B\u0435\u043D \u0432 \u043A\u0430\u043B\u0435\u043D\u0434\u0430\u0440\u044C, \u0431\u044E\u0434\u0436\u0435\u0442 \u0441\u043F\u0438\u0441\u0430\u043D.") : out.error ? `\u0417\u0430\u044F\u0432\u043A\u0430 \u0437\u0430\u043A\u0440\u044B\u0442\u0430: ${out.error}` : `\u041E\u0434\u043E\u0431\u0440\u0435\u043D\u043E. \u0416\u0434\u0451\u043C \u043E\u0442\u0432\u0435\u0442\u0430 \u043A\u043B\u0443\u0431\u0430 \xAB${__srvCtx.tn(r.opponentId)}\xBB.`
    });
  }
  if (action === "reject") {
    r.adminApproval = "rejected";
    r.status = "rejected";
    __srvCtx.refundNtFriendlyIfNeeded(r);
    r.rejectReason = __srvCtx.cleanTxt(comment, 200) || "\u041E\u0442\u043A\u043B\u043E\u043D\u0435\u043D\u043E \u0430\u0434\u043C\u0438\u043D\u0438\u0441\u0442\u0440\u0430\u0442\u043E\u0440\u043E\u043C";
    r.resolvedAt = (/* @__PURE__ */ new Date()).toISOString();
    __srvCtx.save("friendlyRequests");
    return res.json({ ok: 1, rejected: true, message: r.nationalType ? `Заявка отклонена, клубу возвращено ${__srvCtx.NT_FRIENDLY_REFUND_ADS} просмотров` : "\u0417\u0430\u044F\u0432\u043A\u0430 \u043E\u0442\u043A\u043B\u043E\u043D\u0435\u043D\u0430" });
  }
  return __srvCtx.fail(res, "\u041D\u0435\u0438\u0437\u0432\u0435\u0441\u0442\u043D\u043E\u0435 \u0434\u0435\u0439\u0441\u0442\u0432\u0438\u0435");
});
__srvCtx.app.get("/api/tournaments", (req, res) => {
  __srvCtx.ensureCampsDb(__srvCtx.db);
  const ctx = __srvCtx.getCampsCtx();
  __srvCtx.processExpiredTournamentInvites(ctx);
  const A = __srvCtx.agg();
  const tournaments = (__srvCtx.db.tournaments || []).map((trn: any) => {
    const invList = Object.values(trn.invitations || {}).map((inv: any) => ({
      ...inv,
      teamName: __srvCtx.tn(inv.teamId),
      teamLogo: __srvCtx.teamLogo(inv.teamId),
      isOwned: __srvCtx.isClubOwned(inv.teamId),
    }));
    const normFmt = __srvCtx.normalizeTournamentFormatConfig(trn.formatType, trn.formatConfig, (trn.teamIds || []).length || 2);
    const trnFx = (__srvCtx.db.fixtures || []).filter((f: any) => f && f.comp === trn.compId && f.season === __srvCtx.S());
    const fixturesCount = trnFx.length;
    const doneFx = trnFx.filter((f: any) => f.status === "done");
    const doneCount = doneFx.length;
    const expectedTotalMatches = __srvCtx.getTournamentExpectedTotalMatches(trn);
    const scheduleRounds = __srvCtx.buildTournamentSchedulePlan(ctx, trn, trnFx);
    const groupTables = __srvCtx.computeTournamentGroupTables(ctx, trn);
    const standings = normFmt.formatType === "groups_playoff" ? [] : __srvCtx.computeTournamentStandings(ctx, trn);

    const compKey = String(trn.compId || `tournament_${trn.id}`);
    const trnPlayersRaw = Object.values(A.P)
      .filter((x: any) => x && x.comp === compKey)
      .map((x: any) => {
        const dbP = __srvCtx.player(x.pid);
        const pos = dbP?.pos || x.pos || "";
        const g = Number(x.g || 0);
        const a = Number(x.a || 0);
        const sv = pos === "ВР" ? Number(x.sv || 0) : 0;
        const cs = pos === "ВР" ? Number(x.cs || 0) : 0;
        return {
          pid: x.pid,
          name: dbP?.name || x.n || "Игрок",
          pos,
          teamId: x.t,
          teamName: __srvCtx.tn(x.t),
          teamLogo: __srvCtx.teamLogo(x.t),
          m: Number(x.m || 0),
          min: Number(x.min || 0),
          g,
          a,
          ga: g + a,
          xg: +Number(x.xg || 0).toFixed(2),
          sh: Number(x.sh || 0),
          tk: Number(x.tk || 0),
          sv,
          cs,
          yc: Number(x.yc || 0),
          rc: Number(x.rc || 0),
        };
      });
    const scorers = [...trnPlayersRaw].filter((x) => x.g > 0).sort((a, b) => b.g - a.g || b.xg - a.xg || a.min - b.min).slice(0, 15);
    const assisters = [...trnPlayersRaw].filter((x) => x.a > 0).sort((a, b) => b.a - a.a || b.g - a.g || a.min - b.min).slice(0, 15);
    const goalPlusAssist = [...trnPlayersRaw].filter((x) => x.ga > 0).sort((a, b) => b.ga - a.ga || b.g - a.g || a.min - b.min).slice(0, 15);
    const goalkeepers = [...trnPlayersRaw].filter((x) => x.pos === "ВР" && x.m > 0).sort((a, b) => b.cs - a.cs || b.sv - a.sv || b.min - a.min).slice(0, 12);
    const cardsLeaders = [...trnPlayersRaw].filter((x) => x.yc > 0 || x.rc > 0).sort((a, b) => b.rc - a.rc || b.yc - a.yc || b.m - a.m).slice(0, 15);

    const teamIdsSet = new Set<string>(Array.isArray(trn.teamIds) ? trn.teamIds : []);
    for (const f of trnFx) {
      if (f.home) teamIdsSet.add(f.home);
      if (f.away) teamIdsSet.add(f.away);
    }
    const trnTeamMap = new Map<string, any>();
    for (const x of Object.values(A.T) as any[]) {
      if (x && x.comp === compKey) trnTeamMap.set(String(x.tid), x);
    }
    const teamsStats = [...teamIdsSet].map((tid) => {
      const s = trnTeamMap.get(tid) || {};
      return {
        tid,
        teamName: __srvCtx.tn(tid),
        teamLogo: __srvCtx.teamLogo(tid),
        m: Number(s.m || 0),
        g: Number(s.g || 0),
        ga: Number(s.ga || 0),
        xg: +Number(s.xg || 0).toFixed(2),
        xga: +Number(s.xga || 0).toFixed(2),
        sh: Number(s.sh || 0),
        sot: Number(s.sot || 0),
        yc: Number(s.yc || 0),
        rc: Number(s.rc || 0),
        fo: Number(s.fo || 0),
        co: Number(s.co || 0),
        cs: Number(s.cs || 0),
      };
    }).sort((a, b) => b.g - a.g || (b.g - b.ga) - (a.g - a.ga) || a.teamName.localeCompare(b.teamName, "ru"));

    const totalGoals = doneFx.filter((f: any) => !f.tech?.both).reduce((sum: number, f: any) => sum + Number(f.hg || 0) + Number(f.ag || 0), 0);
    const nonTechDone = doneFx.filter((f: any) => !f.tech?.both).length;
    const totalYellows = trnPlayersRaw.reduce((sum, x) => sum + x.yc, 0);
    const totalReds = trnPlayersRaw.reduce((sum, x) => sum + x.rc, 0);

    const activePlayerBans: any[] = [];
    const yellowCautions: any[] = [];
    for (const p of __srvCtx.db.players || []) {
      if (!p) continue;
      const tb = p.banByComp?.[compKey];
      if ((tb?.left || 0) > 0) {
        activePlayerBans.push({
          pid: p.id,
          name: p.name,
          pos: p.pos,
          teamId: p.teamId || "",
          teamName: p.teamId ? __srvCtx.tn(p.teamId) : "Свободный агент",
          teamLogo: p.teamId ? __srvCtx.teamLogo(p.teamId) : "",
          left: tb.left,
          reason: tb.reason || "дисквалификация",
          label: tb.label || `${tb.left} ${__srvCtx.ruPlural(tb.left, "матч", "матча", "матчей")}`,
        });
      }
      const ycTotal = Number(p.ycByComp?.[compKey] || 0);
      if (ycTotal > 0) {
        yellowCautions.push({
          pid: p.id,
          name: p.name,
          pos: p.pos,
          teamId: p.teamId || "",
          teamName: p.teamId ? __srvCtx.tn(p.teamId) : "Свободный агент",
          teamLogo: p.teamId ? __srvCtx.teamLogo(p.teamId) : "",
          totalYc: ycTotal,
          cycleYc: ycTotal % 4,
        });
      }
    }
    activePlayerBans.sort((a, b) => b.left - a.left || a.name.localeCompare(b.name, "ru"));
    yellowCautions.sort((a, b) => b.cycleYc - a.cycleYc || b.totalYc - a.totalYc || a.name.localeCompare(b.name, "ru"));

    const activeStaffBans: any[] = [];
    for (const d of Object.values(__srvCtx.db.staffDiscipline || {}) as any[]) {
      if (!d) continue;
      const sb = d.byComp?.[compKey];
      if ((sb?.banLeft || 0) > 0) {
        activeStaffBans.push({
          tid: d.tid,
          teamName: __srvCtx.tn(d.tid),
          teamLogo: __srvCtx.teamLogo(d.tid),
          name: d.name,
          banLeft: sb.banLeft,
          reason: sb.reason || "дисквалификация",
        });
      }
    }
    activeStaffBans.sort((a, b) => b.banLeft - a.banLeft || a.name.localeCompare(b.name, "ru"));

    return {
      ...trn,
      formatType: normFmt.formatType,
      formatTitle: normFmt.formatTitle,
      formatConfig: normFmt.formatConfig,
      roundRealDates: trn.roundRealDates || {},
      invitesCloseAtMsk: trn.invitesCloseAtMsk || null,
      invitesCloseAtMs: trn.invitesCloseAtMs || null,
      invitesClosedProcessed: !!trn.invitesClosedProcessed,
      scheduleRounds,
      expectedTotalMatches,
      groupTables,
      standings,
      stats: {
        totalMatchesDone: doneCount,
        totalGoals,
        avgGoalsPerMatch: nonTechDone > 0 ? +(totalGoals / nonTechDone).toFixed(2) : 0,
        totalYellows,
        totalReds,
        scorers,
        assisters,
        goalPlusAssist,
        goalkeepers,
        cardsLeaders,
        teams: teamsStats,
      },
      discipline: {
        isolated: true,
        activePlayerBans,
        yellowCautions,
        activeStaffBans,
      },
      championName: trn.championId ? __srvCtx.tn(trn.championId) : null,
      championLogo: trn.championId ? __srvCtx.teamLogo(trn.championId) : null,
      runnerUpName: trn.runnerUpId ? __srvCtx.tn(trn.runnerUpId) : null,
      thirdPlaceName: trn.thirdPlaceId ? __srvCtx.tn(trn.thirdPlaceId) : null,
      invitationsList: invList,
      acceptedCount: invList.filter((x: any) => x.status === "accepted").length,
      pendingCount: invList.filter((x: any) => x.status === "pending").length,
      declinedCount: invList.filter((x: any) => x.status === "declined").length,
      fixturesCount,
      doneCount,
    };
  });
  res.json({ tournaments, formats: __srvCtx.TOURNAMENT_FORMATS });
});
__srvCtx.app.post("/api/admin/tournament", __srvCtx.admin, (req, res) => {
  __srvCtx.ensureCampsDb(__srvCtx.db);
  const { name, pauseType, formatType, formatConfig, country, city, stadium, startDate, endDate, matchIntervalDays, prizePool, description, teamIds, autoAcceptUnowned, generateNow, invitesCloseAtMsk } = req.body;
  if (!name || !country || !city || !startDate) return __srvCtx.fail(res, "Заполните название, страну, город и дату начала");
  const rawCloseMsk = String(invitesCloseAtMsk || "").trim();
  let closeAtMsk: string | null = null;
  let closeAtMs: number | null = null;
  if (rawCloseMsk) {
    const parsedMs = __srvCtx.parseMskDateTimeToMs(rawCloseMsk);
    if (!parsedMs) {
      return __srvCtx.fail(res, "Укажите корректную дату и время закрытия заявок по МСК");
    }
    closeAtMsk = rawCloseMsk.replace(" ", "T").slice(0, 16);
    closeAtMs = parsedMs;
  }
  const teams = Array.isArray(teamIds) ? [...new Set(teamIds.map((id: any) => String(id)).filter((id: string) => __srvCtx.team(id)))] : [];
  const normFmt = __srvCtx.normalizeTournamentFormatConfig(formatType, formatConfig, teams.length);
  const fmtMeta = __srvCtx.TOURNAMENT_FORMATS.find((f) => f.id === normFmt.formatType)!;
  if (teams.length < fmtMeta.minTeams) {
    return __srvCtx.fail(res, `Для формата «${fmtMeta.title}» пригласите минимум ${fmtMeta.minTeams} команды`);
  }
  const tid = "trn_" + __srvCtx.uid();
  const compId = "tournament_" + tid;
  const loc = __srvCtx.resolveWorldLocation({ country: String(country).trim(), city: String(city).trim() });
  const interval = Math.min(7, Math.max(1, Number(matchIntervalDays || 3)));
  const autoUnowned = autoAcceptUnowned !== false;
  const nowIso = (/* @__PURE__ */ new Date()).toISOString();
  const invitations: Record<string, any> = {};
  const acceptedInit: string[] = [];
  const pendingNotifyTeamIds: string[] = [];

  for (const teamId of teams) {
    const owned = __srvCtx.isClubOwned(teamId);
    const auto = autoUnowned && !owned;
    invitations[teamId] = {
      teamId,
      status: auto ? "accepted" : "pending",
      invitedAt: nowIso,
      respondedAt: auto ? nowIso : null,
      autoAccepted: auto,
      travelPlan: null,
    };
    if (auto) {
      acceptedInit.push(teamId);
    } else {
      pendingNotifyTeamIds.push(teamId);
      if (!Array.isArray(__srvCtx.db.clubNotifications)) __srvCtx.db.clubNotifications = [];
      __srvCtx.db.clubNotifications.unshift({
        id: __srvCtx.uid(),
        teamId,
        type: "tournament_invite",
        subtype: "invited",
        title: `Приглашение на ${pauseType === "winter" ? "зимний" : "летний"} турнир «${String(name).trim()}»`,
        message: `Администрация пригласила ваш клуб на турнир (${normFmt.formatTitle}) в г. ${loc.city} (${loc.country}), старт ${startDate}.${closeAtMsk ? ` Заявки принимаются до ${closeAtMsk.replace("T", " ")} МСК.` : ""} Вы можете согласиться (с оплатой дороги) или отказаться в разделе «Сборы и турниры».`,
        amount: 0,
        formattedAmount: "",
        createdAt: Date.now(),
        date: nowIso,
        read: false,
      });
      if (__srvCtx.db.clubNotifications.length > 500) __srvCtx.db.clubNotifications.length = 500;
    }
  }

  const roundsEst = __srvCtx.estimateTournamentTotalRounds(normFmt.formatType, normFmt.formatConfig, teams.length);
  const computedEndDate = endDate && /^\d{4}-\d{2}-\d{2}$/.test(String(endDate)) && String(endDate) >= startDate
    ? String(endDate)
    : __srvCtx.addDays(startDate, roundsEst * interval);

  const trn: any = {
    id: tid,
    compId,
    name: String(name).trim(),
    pauseType: pauseType === "winter" ? "winter" : "summer",
    formatType: normFmt.formatType,
    formatTitle: normFmt.formatTitle,
    formatConfig: normFmt.formatConfig,
    country: loc.country,
    city: loc.city,
    stadium: __srvCtx.cleanTxt(stadium || `${loc.city} Арена`, 80),
    startDate,
    endDate: computedEndDate,
    matchIntervalDays: interval,
    prizePool: Math.max(0, Number(prizePool || 0)),
    description: __srvCtx.cleanTxt(description || "", 260),
    status: "inviting",
    invitesCloseAtMsk: closeAtMsk,
    invitesCloseAtMs: closeAtMs,
    invitesClosedProcessed: false,
    roundRealDates: {},
    invitations,
    teamIds: acceptedInit,
    createdAt: nowIso
  };
  __srvCtx.db.tournaments.push(trn);

  let matchesCreated = 0;
  if (generateNow && acceptedInit.length >= fmtMeta.minTeams) {
    matchesCreated = __srvCtx.generateTournamentSchedule(__srvCtx.getCampsCtx(), trn);
  }
  __srvCtx.processExpiredTournamentInvites(__srvCtx.getCampsCtx());
  const tgInvitedCount = notifyTournamentInviteTg(trn, pendingNotifyTeamIds);
  __srvCtx.save("tournaments");
  res.json({ ok: 1, tournament: trn, matchesCreated, tgInvitedCount });
});
__srvCtx.app.delete("/api/admin/tournament/:id", __srvCtx.admin, (req, res) => {
  const trn = __srvCtx.db.tournaments.find((x) => x.id === req.params.id);
  if (!trn) return __srvCtx.fail(res, "\u0422\u0443\u0440\u043D\u0438\u0440 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D");
  __srvCtx.db.tournaments = __srvCtx.db.tournaments.filter((x) => x.id !== req.params.id);
  __srvCtx.db.fixtures = __srvCtx.db.fixtures.filter((f) => f.comp !== trn.compId);
  __srvCtx.save(["tournaments", "fixtures"]);
  res.json({ ok: 1 });
});
function normalizeNationalTeamType(raw?: any): "main" | "u21" {
  const s = String(raw || "").trim().toLowerCase();
  return s === "u21" || s === "u-21" || s === "youth" ? "u21" : "main";
}
function ensureNationalTeam(teamType: "main" | "u21" = "main") {
  const tt = normalizeNationalTeamType(teamType);
  if (tt === "u21") {
    __srvCtx.db.nationalTeamU21 ||= {
      current: {
        title: "Ближайшая пауза молодёжной сборной U21",
        stage: "extended",
        extended: [],
        final: [],
        finalReasons: {},
        matches: []
      },
      archive: []
    };
    return __srvCtx.db.nationalTeamU21;
  }
  __srvCtx.db.nationalTeam ||= {
    current: {
      title: "\u0411\u043B\u0438\u0436\u0430\u0439\u0448\u0430\u044F \u043F\u0430\u0443\u0437\u0430 \u043D\u0430 \u043C\u0430\u0442\u0447\u0438 \u0441\u0431\u043E\u0440\u043D\u044B\u0445",
      stage: "extended",
      extended: [],
      final: [],
      finalReasons: {},
      matches: []
    },
    archive: []
  };
  return __srvCtx.db.nationalTeam;
}
__srvCtx.app.get("/api/national", (req, res) => {
  const isAdmin = req.me?.role === "admin";
  const teamType = normalizeNationalTeamType(req.query.team);
  const nt = ensureNationalTeam(teamType);
  const actor = __srvCtx.resolveActor(req);
  const nationalBreaks = (__srvCtx.db.internationalBreaks || __srvCtx.DEFAULT_INTERNATIONAL_BREAKS).filter((b) => b.id.startsWith("ib_"));
  const rawCoach = __srvCtx.getCoachForTeam(__srvCtx.NT_TID[teamType]);
  res.json({
    team: teamType,
    coach: isAdmin ? rawCoach : __srvCtx.sanitizeCoachForPublic(rawCoach),
    current: __srvCtx.enrichNationalBreak(nt.current, teamType, req.me),
    archive: (nt.archive || []).map((b) => __srvCtx.enrichNationalBreak(b, teamType, req.me)),
    breaks: nationalBreaks,
    adQuota: __srvCtx.buildNationalAdSummary(__srvCtx.db, actor.actorKey)
  });
});
__srvCtx.app.post("/api/admin/national/generate", __srvCtx.admin, async (req, res) => {
  const teamType = normalizeNationalTeamType(req.body.team);
  const nt = ensureNationalTeam(teamType);
  const stage: "extended" | "final" = req.body.stage === "final" ? "final" : "extended";
  const posTargets = __srvCtx.sanitizeNationalPosConfig(req.body.posCounts ?? nt.current?.posConfig?.[stage], stage);
  nt.current.posConfig ||= {};
  nt.current.posConfig[stage] = posTargets;
  const count = Object.values(posTargets).reduce((s, n) => s + Number(n || 0), 0);
  if (req.body.title) nt.current.title = String(req.body.title).trim();
  let pool2 = __srvCtx.db.players.filter((p) => __srvCtx.isRussianNationalEligible(p, teamType));
  if (teamType === "u21") {
    const seniorSet = __srvCtx.getSeniorNationalCalledIds();
    if (seniorSet.size) {
      pool2 = pool2.filter((p) => !seniorSet.has(p.id));
    }
  }
  if (stage === "final") {
    const extIds = Array.isArray(nt.current.extended) ? nt.current.extended : [];
    if (!extIds.length) {
      return __srvCtx.fail(res, "Сначала сформируйте расширенный состав — в основной состав попадают только игроки из расширенного состава.");
    }
    const extSet = new Set(extIds);
    pool2 = pool2.filter((p) => extSet.has(p.id));
    if (!pool2.length) {
      return __srvCtx.fail(res, "В расширенном составе нет подходящих игроков для формирования основного состава.");
    }
  }
  const { votesMap, notesByPid, aiInstructionSuffix } = __srvCtx.buildNationalProposalAiLines(nt.current);
  const statsByPid = new Map<string, ReturnType<typeof getPlayerNationalStats>>();
  const scoreByPid = new Map<string, number>();
  for (const p of pool2) {
    const st = __srvCtx.getPlayerNationalStats(p);
    statsByPid.set(p.id, st);
    scoreByPid.set(p.id, __srvCtx.scoreNationalCandidateWithVotes(p, votesMap, st));
  }
  const sortedPool = [...pool2].sort((a, b) => (scoreByPid.get(b.id) || 0) - (scoreByPid.get(a.id) || 0));
  const byId = new Map(sortedPool.map((p) => [p.id, p]));
  let llmSuggestedIds: string[] = [];

  if (sortedPool.length > 0 && !__srvCtx.hasLLM()) {
    return __srvCtx.fail(res, "ИИ сейчас недоступен: не настроены ключи нейросети, генерация состава сборной невозможна.", 503);
  }

  if (sortedPool.length > 0) {
    try {
      const candidateSet = new Map<string, any>();
      // Всегда включаем легионеров за рубежом и предложенных игроками/болельщиками
      for (const p of sortedPool) {
        if (statsByPid.get(p.id)?.isAbroad || (votesMap.get(p.id) || 0) > 0) {
          candidateSet.set(p.id, p);
        }
      }
      // Гарантируем достаточное число кандидатов по КАЖДОЙ точной позиции (учитывая запрос пользователя)
      for (const qPos of __srvCtx.NATIONAL_QUOTA_POSES) {
        const need = Math.max(4, (posTargets[qPos] || 0) * 2 + 2);
        let taken = 0;
        for (const p of sortedPool) {
          if (taken >= need) break;
          if (__srvCtx.normNationalQuotaPos(p.pos) === qPos) {
            candidateSet.set(p.id, p);
            taken += 1;
          }
        }
      }
      const poolMax = Math.max(110, count * 3);
      for (const p of sortedPool) {
        if (candidateSet.size >= poolMax) break;
        candidateSet.set(p.id, p);
      }
      const BOILERPLATE_FORM = "в хорошей спортивной форме, тренируется с полной отдачей";
      const candidates = Array.from(candidateSet.values()).slice(0, 130).map(
        (p) => {
          const st = statsByPid.get(p.id) || __srvCtx.getPlayerNationalStats(p);
          const votes = votesMap.get(p.id) || 0;
          const pNote = notesByPid.get(p.id);
          const pAge = __srvCtx.ageOfPlayer(p);
          const abroadTag = st.isAbroad ? `|ЛЕГИОНЕР:${st.clubLabel}` : "";
          const vTag = votes > 0 ? `|ПРЕДЛОЖЕН:${votes} гол.${pNote ? ` (${pNote})` : ""}` : "";
          let statPart = "Сезон:0м";
          if (st.matches > 0) {
            const avgMin = Math.round(st.minutes / Math.max(1, st.matches));
            const workHighlights: string[] = [];
            if (st.matches >= 4 && avgMin >= 70) workHighlights.push("основной по минутам");
            if (p.pos === "ВР") {
              if (st.saves >= st.matches * 2.8) workHighlights.push("высокая нагрузка в воротах");
              if (st.cleanSheets >= 2) workHighlights.push("надёжен на ноль");
              statPart = `Сезон:${st.matches}м(${st.starts}старт)/${st.minutes}мин Поб:${st.teamWins} Сейв:${st.saves} Сух:${st.cleanSheets} Проп:${st.teamGA}${st.avgRating > 0 ? ` СрОц:${st.avgRating.toFixed(2)}` : ""}`;
            } else {
              if (st.tackles >= st.matches * 1.4) workHighlights.push("много отборов/черновой работы");
              if (st.foulsEarned >= st.matches * 1.1) workHighlights.push("часто собирает фолы/давление");
              if (st.shots >= st.matches * 1.4 || st.xg >= 1.5) workHighlights.push("активно угрожает воротам");
              statPart = `Сезон:${st.matches}м(${st.starts}старт)/${st.minutes}мин Поб:${st.teamWins} Г:${st.goals} П:${st.assists} Уд:${st.shots} xG:${st.xg} Отб:${st.tackles} ФолНаНём:${st.foulsEarned}${st.avgRating > 0 ? ` СрОц:${st.avgRating.toFixed(2)}` : ""}`;
            }
            if (workHighlights.length) statPart += `|Работа:${workHighlights.join(", ")}`;
          }
          const stats2yTag = p.stats2y ? `|Прошл:${String(p.stats2y).slice(0, 55)}` : "";
          const rawForm = String(p.form || "").trim();
          const formTag = (rawForm && rawForm.toLowerCase() !== BOILERPLATE_FORM) ? `|Форма:${rawForm.slice(0, 60)}` : "";
          const outTag = p.out ? `|ТРАВМА/ДИСКВ:${__srvCtx.outText(p) || p.out}` : "";
          return `${p.id}|${p.name}|${__srvCtx.normNationalQuotaPos(p.pos)}(${p.pos})|Возр:${pAge ?? "?"}|${st.clubLabel}|Лига:${st.leagueName}|${statPart}${stats2yTag}${formTag}${outTag}${abroadTag}${vTag}`;
        }
      ).join("\n");
      const posQuotaText = __srvCtx.NATIONAL_QUOTA_POSES.map((pos) => `${pos}: ${posTargets[pos]}`).join(", ");
      const teamLabelSys = teamType === "u21"
        ? "молодёжной сборной России U21 (игроки до 21 года включительно)"
        : "сборной России";
      const teamLabelPrompt = teamType === "u21"
        ? "молодёжной сборной России U21 (до 21 года)"
        : "сборной России";
      const sys = `Ты — главный тренер ${teamLabelSys} по футболу. Формируй состав строго по заданным квотам позиций (итого ровно ${count} игроков: ${posQuotaText}; позиции со значением 0 НЕ бери).
ГЛАВНОЕ ПРАВИЛО ОТБОРА — СМОТРИ ПО РЕАЛЬНОЙ ИГРЕ И ОБЪЁМУ РАБОТЫ, А НЕ ТОЛЬКО НА СрОц (оценку):
1. Оценка (СрОц) часто бывает завышена за 1–3 случайных матча или короткие выходы. Стабильный игрок основы с 8–12+ стартами и большим количеством минут важнее «пассажира» с 1–2 матчами.
2. Оценивай объём черновой и полезной работы по позиции: для защитников и опорников — минуты в старте, отборы (Отб), сухие матчи, надёжность и победы команды; для полузащитников — отборы, фолы на нём, удары, xG, ассисты, объем движения; для нападающих — голы, ассисты, xG, удары, прессинг и давление; для вратарей — сейвы, сухие матчи и минимум пропущенных.
3. Учитывай уровень лиги (РПЛ и зарубежные лиги выше ФНЛ/2-й лиги/Медиалиги), травмы/дисквалификации и российский статус.` + aiInstructionSuffix;
      const prompt = `Сформируй ${stage === "final" ? `ИТОГОВЫЙ (основной) состав (ровно ${count} игроков)` : `РАСШИРЕННЫЙ состав (ровно ${count} игроков)`} ${teamLabelPrompt} строго по позициям (${posQuotaText}) из списка кандидатов:\n${candidates}\n\nВерни JSON: {"ids": ["id1", "id2", ...]}`;
      const raw = await __srvCtx.llm(sys, prompt, { json: true, task: teamType === "u21" ? "national_u21_squad" : "national_squad", temp: 0.3, max: 2200 });
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed.ids)) {
        const validSet = new Set(sortedPool.map((p) => p.id));
        const seenIds = new Set<string>();
        for (const id of parsed.ids) {
          if (typeof id === "string" && validSet.has(id) && !seenIds.has(id)) {
            seenIds.add(id);
            llmSuggestedIds.push(id);
          }
        }
      }
    } catch (e: any) {
      return __srvCtx.fail(res, `ИИ не смог сформировать состав сборной: ${e?.message || "ошибка нейросети"}`, Number(e?.status) || 503);
    }
    if (llmSuggestedIds.length < Math.min(11, sortedPool.length, count)) {
      return __srvCtx.fail(res, "ИИ вернул неполный список игроков для сборной — повторите попытку.", 503);
    }
  }

  // Строго приводим итоговый список к точным квотам по каждой позиции
  const targetMax = Math.min(count, sortedPool.length);
  const chosenIds: string[] = [];
  const have = new Set<string>();
  const posFilled: Record<string, number> = {};
  for (const pos of __srvCtx.NATIONAL_QUOTA_POSES) posFilled[pos] = 0;

  // 1) Принимаем выборы ИИ, но не превышая квоту каждой позиции
  for (const id of llmSuggestedIds) {
    if (chosenIds.length >= targetMax) break;
    const pObj = byId.get(id);
    if (!pObj) continue;
    const nPos = __srvCtx.normNationalQuotaPos(pObj.pos);
    if ((posFilled[nPos] || 0) < (posTargets[nPos] || 0)) {
      chosenIds.push(id);
      have.add(id);
      posFilled[nPos] = (posFilled[nPos] || 0) + 1;
    }
  }

  // 2) Добираем недостающие квоты по точным позициям из отсортированного пула (по игре и объёму работы)
  for (const qPos of __srvCtx.NATIONAL_QUOTA_POSES) {
    const need = posTargets[qPos] || 0;
    for (const p of sortedPool) {
      if (chosenIds.length >= targetMax || (posFilled[qPos] || 0) >= need) break;
      if (!have.has(p.id) && __srvCtx.normNationalQuotaPos(p.pos) === qPos) {
        chosenIds.push(p.id);
        have.add(p.id);
        posFilled[qPos] = (posFilled[qPos] || 0) + 1;
      }
    }
  }

  // 3) Если в ограниченном пуле (например, на основном этапе из расширенного) не хватило игроков редкой позиции — берём по доп. позиции, затем по линии
  for (const qPos of __srvCtx.NATIONAL_QUOTA_POSES) {
    const need = posTargets[qPos] || 0;
    if ((posFilled[qPos] || 0) >= need || chosenIds.length >= targetMax) continue;
    for (const p of sortedPool) {
      if (chosenIds.length >= targetMax || (posFilled[qPos] || 0) >= need) break;
      if (have.has(p.id)) continue;
      const alts = typeof __srvCtx.playerPositions === "function" ? __srvCtx.playerPositions(p).map(__srvCtx.normNationalQuotaPos) : [];
      if (alts.includes(qPos)) {
        chosenIds.push(p.id);
        have.add(p.id);
        posFilled[qPos] = (posFilled[qPos] || 0) + 1;
      }
    }
    const lineGrp = __srvCtx.nationalPosLineGroup(qPos);
    for (const p of sortedPool) {
      if (chosenIds.length >= targetMax || (posFilled[qPos] || 0) >= need) break;
      if (have.has(p.id)) continue;
      if (__srvCtx.nationalPosLineGroup(p.pos) === lineGrp) {
        chosenIds.push(p.id);
        have.add(p.id);
        posFilled[qPos] = (posFilled[qPos] || 0) + 1;
      }
    }
  }

  // 4) Финальный добор до целевого количества, если какая-то линия в пуле оказалась меньше квоты
  for (const p of sortedPool) {
    if (chosenIds.length >= targetMax) break;
    if (!have.has(p.id)) {
      chosenIds.push(p.id);
      have.add(p.id);
    }
  }

  nt.current.stage = stage;
  nt.current[stage] = chosenIds;
  if (stage === "extended" && Array.isArray(nt.current.final)) {
    const chosenSet = new Set(chosenIds);
    nt.current.final = nt.current.final.filter((id) => chosenSet.has(id));
  }
  if (stage === "final") {
    nt.current.finalReasons = {};
  }
  if (teamType === "main") {
    __srvCtx.removeSeniorCalledFromU21();
  }
  __srvCtx.save(["nationalTeam", "nationalTeamU21"]);
  res.json({ ok: 1, team: teamType, current: __srvCtx.enrichNationalBreak(nt.current, teamType) });
});
__srvCtx.app.post("/api/admin/national/squad", __srvCtx.admin, (req, res) => {
  const teamType = normalizeNationalTeamType(req.body.team);
  const nt = ensureNationalTeam(teamType);
  const { action, pid, stage } = req.body;
  const st = stage || nt.current.stage || "extended";
  nt.current[st] ||= [];
  if (action === "add" && pid) {
    const p = __srvCtx.player(pid);
    if (!p) return __srvCtx.fail(res, "Игрок не найден");
    if (!__srvCtx.isRussianNationalEligible(p, teamType)) {
      if (teamType === "u21") {
        const pAge = __srvCtx.ageOfPlayer(p);
        return __srvCtx.fail(res, `В сборную U21 можно вызвать только российского игрока до 21 года включительно (${p.name}: ${p.nation || "Россия"}, ${pAge ?? "?"} л.).`);
      }
      return __srvCtx.fail(res, `Игрок ${p.name} не имеет права выступать за сборную России.`);
    }
    if (teamType === "u21" && __srvCtx.isCalledToSeniorNational(pid)) {
      return __srvCtx.fail(res, `Игрок ${p.name} вызван в основную сборную России — в сборную U21 его брать нельзя.`);
    }
    if (st === "final") {
      const extList = Array.isArray(nt.current.extended) ? nt.current.extended : [];
      if (!extList.includes(pid)) {
        return __srvCtx.fail(res, `Игрок ${p.name} не входит в расширенный состав. В основной состав попадают только игроки из расширенного состава.`);
      }
    }
    if (!nt.current[st].includes(pid)) nt.current[st].push(pid);
    if (teamType === "main" && st === "final") {
      __srvCtx.removeSeniorCalledFromU21();
    }
  } else if (action === "remove" && pid) {
    nt.current[st] = nt.current[st].filter((id) => id !== pid);
    if (st === "extended" && Array.isArray(nt.current.final)) {
      nt.current.final = nt.current.final.filter((id) => id !== pid);
      if (nt.current.finalReasons) {
        delete nt.current.finalReasons[pid];
      }
    }
    if (st === "final" && nt.current.finalReasons) {
      delete nt.current.finalReasons[pid];
    }
  } else if (action === "stage" && (stage === "extended" || stage === "final")) {
    nt.current.stage = stage;
  }
  __srvCtx.save(["nationalTeam", "nationalTeamU21"]);
  res.json({ ok: 1, team: teamType, current: __srvCtx.enrichNationalBreak(nt.current, teamType) });
});
__srvCtx.app.post("/api/admin/national/match", __srvCtx.admin, (req, res) => {
  const teamType = normalizeNationalTeamType(req.body.team);
  const nt = ensureNationalTeam(teamType);
  const { opponent, date, time, gameDate, gameTime, realDate, realTime, home } = req.body;
  const oppName = String(opponent || "").trim();
  if (!oppName) return __srvCtx.fail(res, "Укажите соперника");
  const oppLow = oppName.toLowerCase();
  const isU21Opp = /\bu21\b|u-21|молод[её]ж/i.test(oppLow);
  const isRussiaBase = /^(?:сборная\s+)?(?:основная\s+сборная\s+)?(?:росси[ия]|рф)(?:\s+(?:основн\S*|взросл\S*))?$/i.test(oppLow);
  if (teamType === "main" && isRussiaBase && !isU21Opp) {
    return __srvCtx.fail(res, "Основная сборная не может сыграть сама с собой — выберите другую страну или «Россия U21».");
  }
  if (teamType === "u21" && isU21Opp && /росси|рф/i.test(oppLow)) {
    return __srvCtx.fail(res, "Сборная U21 не может сыграть сама с собой — выберите другую сборную или «Россия» (основную).");
  }
  const gDate = String(gameDate || date || "").trim();
  if (!gDate) return __srvCtx.fail(res, "Укажите игровую дату матча");
  const nationalBreaks = (__srvCtx.db.internationalBreaks || __srvCtx.DEFAULT_INTERNATIONAL_BREAKS).filter((b) => b.id.startsWith("ib_"));
  const isValidDate = nationalBreaks.some((b) => gDate >= b.start && gDate <= b.end);
  if (!isValidDate) return __srvCtx.fail(res, "Матч сборной может проводиться только в даты официальных пауз на сборные!");
  const gTime = String(gameTime || time || "19:00").trim();
  const rDate = String(realDate || __srvCtx.todayMsk()).trim();
  const rTime = String(realTime || "19:00").trim();
  nt.current.matches ||= [];
  nt.current.matches.push({
    id: __srvCtx.uid(),
    opponent: String(opponent).trim(),
    date: gDate,
    time: gTime,
    gameDate: gDate,
    gameTime: gTime,
    realDate: rDate,
    realTime: rTime,
    home: home !== false
  });
  syncNationalTeamFixtures();
  __srvCtx.save("internationalBreaks");
  setTimeout(__srvCtx.runAutoStartTick, 50);
  res.json({ ok: 1, team: teamType, current: __srvCtx.enrichNationalBreak(nt.current, teamType) });
});
__srvCtx.app.post("/api/admin/national/match/delete", __srvCtx.admin, (req, res) => {
  const teamType = normalizeNationalTeamType(req.body.team);
  const nt = ensureNationalTeam(teamType);
  const matchId = req.body.matchId || req.body.id;
  if (matchId) {
    nt.current.matches = (nt.current.matches || []).filter((m) => m.id !== matchId);
    syncNationalTeamFixtures();
    __srvCtx.save("internationalBreaks");
  }
  res.json({ ok: 1, team: teamType, current: __srvCtx.enrichNationalBreak(nt.current, teamType) });
});
__srvCtx.app.post("/api/admin/national/archive", __srvCtx.admin, (req, res) => {
  const teamType = normalizeNationalTeamType(req.body.team);
  const nt = ensureNationalTeam(teamType);
  nt.archive ||= [];
  nt.archive.unshift({
    ...nt.current,
    archivedAt: (/* @__PURE__ */ new Date()).toISOString().slice(0, 10)
  });
  nt.current = {
    title: teamType === "u21" ? "Следующая пауза молодёжной сборной U21" : "Следующая пауза на матчи сборных",
    stage: "extended",
    extended: [],
    final: [],
    finalReasons: {},
    matches: []
  };
  syncNationalTeamFixtures();
  __srvCtx.save(["nationalTeam", "nationalTeamU21", "fixtures"]);
  res.json({ ok: 1, team: teamType });
});
__srvCtx.app.post("/api/admin/national/publish-telegram", __srvCtx.admin, async (req, res) => {
  const teamType = normalizeNationalTeamType(req.body?.team);
  const rawMode = String(req.body?.mode || "extended").trim().toLowerCase();
  const mode: "extended" | "final" | "both" = rawMode === "final" ? "final" : rawMode === "both" ? "both" : "extended";
  const rawTarget = String(req.body?.target || "channel").trim().toLowerCase();
  const target: "channel" | "bot_all" | "channel_and_bot" =
    rawTarget === "bot_all" ? "bot_all" : rawTarget === "channel_and_bot" ? "channel_and_bot" : "channel";

  const nt = ensureNationalTeam(teamType);
  if (typeof req.body?.title === "string" && req.body.title.trim()) {
    nt.current.title = req.body.title.trim().slice(0, 160);
  }

  if (__srvCtx.channelsCtrl) {
    const pub = await __srvCtx.channelsCtrl.publishNationalCallup(teamType, mode, {
      includePersonalBot: target === "channel_and_bot",
      onlyPersonalBot: target === "bot_all",
    });
    if (!pub.ok) {
      return __srvCtx.fail(res, pub.error || "Ошибка публикации в Telegram");
    }
    nt.current.lastPublishedTelegram = { at: Date.now(), mode, target };
    __srvCtx.save(["nationalTeam", "nationalTeamU21"]);
    const sentChannels = pub.results.filter((r) => r.ok && r.channelId !== "personal_bot").map((r) => r.channelName);
    const modeLabel = mode === "both" ? "Расширенный и итоговый составы" : mode === "final" ? "Итоговый состав (кого вызвали)" : "Расширенный состав";
    const partsDesc: string[] = [];
    if (sentChannels.length) partsDesc.push(`каналы: ${sentChannels.join(", ")}`);
    if (target !== "channel") partsDesc.push(`бот: ${pub.botSent} чел.`);
    return res.json({
      ok: 1,
      team: teamType,
      mode,
      target,
      channelSent: sentChannels.length > 0,
      botSent: pub.botSent,
      botFailed: 0,
      results: pub.results,
      current: __srvCtx.enrichNationalBreak(nt.current, teamType),
      message: `${modeLabel} опубликованы в Telegram (${partsDesc.join(" · ")})!`,
    });
  }

  return __srvCtx.fail(res, "Модуль каналов не инициализирован");
});
__srvCtx.app.post("/api/admin/friendlies/generate", __srvCtx.admin, (req, res) => {
  const yCur = parseInt(String(__srvCtx.db.settings?.season || __srvCtx.S()).slice(0, 4), 10) || 2026;
  __srvCtx.db.internationalBreaks = __srvCtx.getSeasonBreaks(yCur, __srvCtx.ensureSeasonBreakSettings());
  __srvCtx.syncInternationalBreaksFromSeasonConfig(__srvCtx.S());
  __srvCtx.ensureSeasonFriendlies(yCur);
  syncNationalTeamFixtures();
  __srvCtx.ensureApprovedFriendlyFixtures();
  __srvCtx.invalidateAgg();
  __srvCtx.save(["settings", "internationalBreaks"]);
  setTimeout(__srvCtx.runAutoStartTick, 50);
  const natCount = (__srvCtx.db.nationalTeam?.current?.matches || []).length;
  const natU21Count = (__srvCtx.db.nationalTeamU21?.current?.matches || []).length;
  const clubCount = (__srvCtx.db.fixtures || []).filter((f) => f.comp === __srvCtx.FRIENDLY_COMP).length;
  res.json({ ok: 1, breaks: __srvCtx.db.internationalBreaks, nationalMatches: natCount, nationalU21Matches: natU21Count, clubMatches: clubCount });
});
__srvCtx.app.post("/api/admin/friendlies/clear", __srvCtx.admin, (req, res) => {
  const deletedCount = __srvCtx.purgeAllClubFriendlies();
  __srvCtx.db.settings.clubFriendliesPurgedV1 = true;
  __srvCtx.saveNow(false, ["settings", "internationalBreaks", "nationalTeam", "nationalTeamU21", "fixtures"]);
  res.json({ ok: 1, deletedCount });
});
__srvCtx.app.post("/api/admin/check-squad", __srvCtx.admin, async (req, res) => {
  const t = __srvCtx.team(req.body.teamId);
  if (!t) return __srvCtx.fail(res, "\u041A\u043B\u0443\u0431 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D");
  const sq = __srvCtx.squadOf(t.id);
  if (!sq.length) return res.json({ realistic: true, summary: "\u0421\u043E\u0441\u0442\u0430\u0432 \u043F\u0443\u0441\u0442.", flaggedPlayers: [] });
  const squadText = sq.map((p) => `${p.name} (${p.pos}, ${__srvCtx.ageOfPlayer(p) ?? 25} \u043B\u0435\u0442, ${p.nat || "RUS"}${p.realClub ? `, ${p.realClub}` : ""})`).join("\n");
  if (!__srvCtx.hasLLM()) {
    return __srvCtx.fail(res, "ИИ сейчас недоступен: не настроены ключи нейросети, проверка состава невозможна.", 503);
  }
  try {
    const prompt = `\u0422\u044B \u2014 \u0444\u0443\u0442\u0431\u043E\u043B\u044C\u043D\u044B\u0439 \u0441\u043A\u0430\u0443\u0442 \u0438 \u044D\u043A\u0441\u043F\u0435\u0440\u0442 \u043F\u043E \u0440\u043E\u0441\u0441\u0438\u0439\u0441\u043A\u043E\u043C\u0443 \u0444\u0443\u0442\u0431\u043E\u043B\u0443. \u041F\u0440\u043E\u0432\u0435\u0440\u044C \u0441\u043E\u0441\u0442\u0430\u0432 \u043A\u043B\u0443\u0431\u0430 "${t.name}" (\u043B\u0438\u0433\u0430: ${t.comp.toUpperCase()}) \u043D\u0430 \u0440\u0435\u0430\u043B\u0438\u0437\u043C.
\u0412\u044B\u044F\u0432\u0438 \u043D\u0435\u0440\u0435\u0430\u043B\u0438\u0441\u0442\u0438\u0447\u043D\u044B\u0445 \u0438\u0433\u0440\u043E\u043A\u043E\u0432 (\u043D\u0430\u043F\u0440\u0438\u043C\u0435\u0440, \u043C\u0438\u0440\u043E\u0432\u044B\u0445 \u0441\u0443\u043F\u0435\u0440\u0437\u0432\u0451\u0437\u0434 \u0443\u0440\u043E\u0432\u043D\u044F \u041C\u0435\u0441\u0441\u0438, \u0420\u043E\u043D\u0430\u043B\u0434\u0443, \u041C\u0431\u0430\u043F\u043F\u0435 \u0432 \u0441\u0435\u0440\u0435\u0434\u043D\u044F\u043A\u0430\u0445/\u0430\u0443\u0442\u0441\u0430\u0439\u0434\u0435\u0440\u0430\u0445 \u0420\u041F\u041B \u0438\u043B\u0438 \u0424\u041D\u041B, \u043D\u0435\u0441\u043E\u043E\u0442\u0432\u0435\u0442\u0441\u0442\u0432\u0438\u0435 \u0443\u0440\u043E\u0432\u043D\u044F \u043B\u0438\u0433\u0438, \u0441\u0442\u0440\u0430\u043D\u043D\u044B\u0435 \u0438\u043C\u0435\u043D\u0430).
\u0421\u043E\u0441\u0442\u0430\u0432:
${squadText}

\u041E\u0442\u0432\u0435\u0442\u044C \u0441\u0442\u0440\u043E\u0433\u043E \u0432 JSON:
{
  "realistic": true/false,
  "summary": "\u043A\u0440\u0430\u0442\u043A\u0438\u0439 \u0432\u044B\u0432\u043E\u0434 \u043F\u043E \u0441\u043E\u0441\u0442\u0430\u0432\u0443 \u043D\u0430 \u0440\u0443\u0441\u0441\u043A\u043E\u043C (2-3 \u043F\u0440\u0435\u0434\u043B\u043E\u0436\u0435\u043D\u0438\u044F)",
  "flaggedPlayers": [
    { "name": "\u0418\u043C\u044F \u0438\u0433\u0440\u043E\u043A\u0430", "reason": "\u043F\u043E\u0447\u0435\u043C\u0443 \u043D\u0435\u0440\u0435\u0430\u043B\u0438\u0441\u0442\u0438\u0447\u043D\u043E", "suggestion": "\u043A\u0435\u043C \u0437\u0430\u043C\u0435\u043D\u0438\u0442\u044C \u0438\u043B\u0438 \u0447\u0442\u043E \u0438\u0441\u043F\u0440\u0430\u0432\u0438\u0442\u044C" }
  ]
}`;
    const r = await __srvCtx.llmJSON("\u0422\u044B \u2014 \u0441\u0442\u0440\u043E\u0433\u0438\u0439 \u0444\u0443\u0442\u0431\u043E\u043B\u044C\u043D\u044B\u0439 \u044D\u043A\u0441\u043F\u0435\u0440\u0442 \u043F\u043E \u0440\u0435\u0430\u043B\u0438\u0437\u043C\u0443 \u0441\u043E\u0441\u0442\u0430\u0432\u043E\u0432.", prompt, { temp: 0.3, max: 2e3 });
    if (!r || typeof r.summary !== "string") {
      return __srvCtx.fail(res, "ИИ вернул неполный результат проверки состава — повторите попытку.", 503);
    }
    return res.json({
      realistic: !!r.realistic,
      summary: r.summary,
      flaggedPlayers: Array.isArray(r.flaggedPlayers) ? r.flaggedPlayers : []
    });
  } catch (e: any) {
    return __srvCtx.fail(res, `ИИ не смог проверить состав: ${e?.message || "ошибка нейросети"}`, Number(e?.status) || 503);
  }
});
}
