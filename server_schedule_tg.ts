// @ts-nocheck
// Telegram match/award notifications, season/cup generator & dual-time / RPL-Cup date separation
// Extracted from server.ts (27 top-level statements).

import crypto2 from "crypto";

export function registerScheduleTgModule(__srvCtx: any) {
  Object.defineProperties(__srvCtx, {
    LINEUP_LOCK_BEFORE_MS: { enumerable: true, configurable: true, get: () => LINEUP_LOCK_BEFORE_MS },
    TGI: { enumerable: true, configurable: true, get: () => TGI },
    advanceCup: { enumerable: true, configurable: true, get: () => advanceCup },
    buildTodayMatchesTgMessage: { enumerable: true, configurable: true, get: () => buildTodayMatchesTgMessage },
    enqueueClubTgMessage: { enumerable: true, configurable: true, get: () => enqueueClubTgMessage },
    ensureDualTimes: { enumerable: true, configurable: true, get: () => ensureDualTimes },
    ensureSeasonFriendlies: { enumerable: true, configurable: true, get: () => ensureSeasonFriendlies },
    extractRuOpeningKey: { enumerable: true, configurable: true, get: () => extractRuOpeningKey },
    extractRuStems: { enumerable: true, configurable: true, get: () => extractRuStems },
    genSeason: { enumerable: true, configurable: true, get: () => genSeason },
    getClubDescriptorGen: { enumerable: true, configurable: true, get: () => getClubDescriptorGen },
    getPosRoleRuObj: { enumerable: true, configurable: true, get: () => getPosRoleRuObj },
    hashCommentSeed: { enumerable: true, configurable: true, get: () => hashCommentSeed },
    isCupRplPath: { enumerable: true, configurable: true, get: () => isCupRplPath },
    maybeSendRoundAwardsToTg: { enumerable: true, configurable: true, get: () => maybeSendRoundAwardsToTg },
    nowMskParts: { enumerable: true, configurable: true, get: () => nowMskParts },
    pickNonRplGameDate: { enumerable: true, configurable: true, get: () => pickNonRplGameDate },
    poisson: { enumerable: true, configurable: true, get: () => poisson },
    realAt: { enumerable: true, configurable: true, get: () => realAt },
    runBatch: { enumerable: true, configurable: true, get: () => runBatch },
    splitTgText: { enumerable: true, configurable: true, get: () => splitTgText },
    stemJaccard: { enumerable: true, configurable: true, get: () => stemJaccard },
  });

function splitTgText(raw: string, maxLen = 3900): string[] {
  const s = String(raw || "").trim();
  if (!s) return [];
  if (s.length <= maxLen) return [s];
  const chunks: string[] = [];
  let rest = s;
  while (rest.length > maxLen) {
    let cut = rest.lastIndexOf("\n", maxLen);
    if (cut < maxLen * 0.4) cut = rest.lastIndexOf(" ", maxLen);
    if (cut < maxLen * 0.4) cut = maxLen;
    chunks.push(rest.slice(0, cut).trim());
    rest = rest.slice(cut).trim();
  }
  if (rest) chunks.push(rest);
  return chunks.filter(Boolean);
}

function enqueueClubTgMessage(teamIds: Array<string | null | undefined>, text: string, opts?: { replyMarkup?: any }) {
  if (process.env.NODE_ENV === "test" || !text) return;
  const chatIds = __srvCtx.resolveClubTgChatIds(teamIds);
  if (!chatIds.length) return;
  if (__srvCtx.tgClubQ.length >= 1500) __srvCtx.tgClubQ.shift();
  __srvCtx.tgClubQ.push({ chatIds, text, ...(opts?.replyMarkup ? { replyMarkup: opts.replyMarkup } : {}) });
  void __srvCtx.tgClubPump();
}

var TGI = {
  goal: "\u26BD",
  own_goal: "\u26BD",
  yellow: "\u{1F7E8}",
  red: "\u{1F7E5}",
  second_yellow: "\u{1F7E8}\u{1F7E5}",
  injury: "\u{1F691}",
  penalty: "\u{1F3AF}",
  penalty_miss: "\u274C",
  pen_shootout_start: "\u{1F945}",
  pen_shootout_goal: "\u2705",
  pen_shootout_save: "\u{1F9E4}",
  pen_shootout_miss: "\u274C",
  var: "\u{1F4FA}",
  ref_error: "\u{1F9D1}\u200D\u2696\uFE0F",
  halftime: "\u23F8",
  fulltime: "\u{1F3C1}",
  highlight: "\u{1F525}",
  incident: "\u2757",
  save: "\u{1F9E4}",
  post: "\u{1F945}",
  crossbar: "\u{1F945}",
  sub: "\u{1F501}",
  kickoff: "\u25B6\uFE0F",
  corner: "\u{1F6A9}",
  foul: "\u26A0\uFE0F",
  offside: "\u{1F6AB}",
  shot: "\u26A1",
  miss: "\u2197\uFE0F",
  freekick: "\u{1F3AF}",
  tackle: "\u{1F6E1}",
  duel: "\u2694\uFE0F",
  pass: "\u{1F504}",
  dribble: "\u{1F4A8}",
  possession: "\u26BD",
  danger: "\u{1F525}",
  commentator_intro: "\u{1F399}",
  tactical_note: "\u{1F4CB}",
  stat_display: "\u{1F4CA}",
  crowd: "\u{1F4E3}",
  lineup: "\u{1F4C3}",
  walkout: "\u{1F6B6}",
  anthem: "\u{1F3B6}",
  coin_toss: "\u{1FA99}",
  photo: "\u{1F4F8}",
  warmup: "\u{1F3C3}",
  kickoff_buildup: "\u23F3",
  kit_issue: "\u{1F455}",
  verbal_warning: "\u261D\uFE0F",
  cooling_break: "\u{1F4A7}",
  fact: "\u{1F4D6}"
};

function hashCommentSeed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

interface RuRoleForms {
  nom: string;
  gen: string;
  dat: string;
  acc: string;
  inst: string;
}

function getPosRoleRuObj(pos?: string, rawVariant = 0): RuRoleForms {
  const variant = Math.abs(Math.trunc(rawVariant) || 0);
  const p = String(pos || "").toUpperCase();
  if (p === "ВР") {
    const list: RuRoleForms[] = [
      { nom: "вратарь", gen: "вратаря", dat: "вратарю", acc: "вратаря", inst: "вратарём" },
      { nom: "голкипер", gen: "голкипера", dat: "голкиперу", acc: "голкипера", inst: "голкипером" },
      { nom: "страж ворот", gen: "стража ворот", dat: "стражу ворот", acc: "стража ворот", inst: "стражем ворот" },
      { nom: "первый номер", gen: "первого номера", dat: "первому номеру", acc: "первого номера", inst: "первым номером" }
    ];
    return list[variant % list.length];
  }
  if (["ЦЗ", "ЛЗ", "ПЗ"].includes(p)) {
    const list: RuRoleForms[] = [
      { nom: "защитник", gen: "защитника", dat: "защитнику", acc: "защитника", inst: "защитником" },
      { nom: "игрок обороны", gen: "игрока обороны", dat: "игроку обороны", acc: "игрока обороны", inst: "игроком обороны" },
      { nom: "футболист линии защиты", gen: "футболиста линии защиты", dat: "футболисту линии защиты", acc: "футболиста линии защиты", inst: "футболистом линии защиты" }
    ];
    return list[variant % list.length];
  }
  if (["ЦФ", "ЛВ", "ПВ"].includes(p)) {
    const list: RuRoleForms[] = [
      { nom: "нападающий", gen: "нападающего", dat: "нападающему", acc: "нападающего", inst: "нападающим" },
      { nom: "форвард", gen: "форварда", dat: "форварду", acc: "форварда", inst: "форвардом" },
      { nom: "игрок атаки", gen: "игрока атаки", dat: "игроку атаки", acc: "игрока атаки", inst: "игроком атаки" },
      { nom: "бомбардир", gen: "бомбардира", dat: "бомбардиру", acc: "бомбардира", inst: "бомбардиром" }
    ];
    return list[variant % list.length];
  }
  if (["ОП", "ЦП", "АП", "ЛП", "ПП"].includes(p)) {
    const list: RuRoleForms[] = [
      { nom: "полузащитник", gen: "полузащитника", dat: "полузащитнику", acc: "полузащитника", inst: "полузащитником" },
      { nom: "хавбек", gen: "хавбека", dat: "хавбеку", acc: "хавбека", inst: "хавбеком" },
      { nom: "игрок средней линии", gen: "игрока средней линии", dat: "игроку средней линии", acc: "игрока средней линии", inst: "игроком средней линии" }
    ];
    return list[variant % list.length];
  }
  const list: RuRoleForms[] = [
    { nom: "игрок", gen: "игрока", dat: "игроку", acc: "игрока", inst: "игроком" },
    { nom: "футболист", gen: "футболиста", dat: "футболисту", acc: "футболиста", inst: "футболистом" },
    { nom: "новичок", gen: "новичка", dat: "новичку", acc: "новичка", inst: "новичком" }
  ];
  return list[variant % list.length];
}

function extractRuStems(text: string): Set<string> {
  const stop = new Set(["и", "в", "во", "на", "за", "из", "к", "по", "с", "со", "от", "для", "что", "как", "при", "но", "не", "у", "о", "об", "от", "без", "под", "над", "уже", "еще", "ещё", "тут", "где", "это", "все", "всё", "свой", "свою", "своего", "теперь", "сразу", "клуб", "клуба", "клубе", "клубу", "команды", "команде", "команду", "игрок", "игрока", "футболист", "новичок"]);
  const words = String(text || "")
    .toLowerCase()
    .replace(/ё/g, "е")
    .replace(/[^a-zа-я0-9]+/gi, " ")
    .trim()
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !stop.has(w));
  return new Set(words.map((w) => w.slice(0, 5)));
}

function extractRuOpeningKey(text: string): string {
  const words = String(text || "")
    .toLowerCase()
    .replace(/ё/g, "е")
    .replace(/[^a-zа-я0-9]+/gi, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  return words.slice(0, 3).join(" ");
}

function stemJaccard(a: Set<string>, b: Set<string>): number {
  if (!a.size || !b.size) return 0;
  let inter = 0;
  for (const w of a) if (b.has(w)) inter++;
  const union = a.size + b.size - inter;
  return union ? inter / union : 0;
}

function getClubDescriptorGen(info: any, rawVariant: number): string {
  const variant = Math.abs(Math.trunc(rawVariant) || 0);
  const name = info?.name ? `«${info.name}»` : "нового клуба";
  if (!info?.found) return `клуба ${name}`;
  if (info.comp === "fnl" || info.comp === "1l") {
    return ["представителя Первой лиги", "коллектива из ФНЛ", `клуба ФНЛ ${name}`, `скромного клуба ${name}`][variant % 4];
  }
  if (info.statusTier <= 1) {
    return ["команды низшего дивизиона", "скромного коллектива", `клуба ${name}`][variant % 3];
  }
  if (info.statusTier >= 6) {
    return [`топ-клуба ${name}`, "претендента на медали", "одного из фаворитов лиги", `лидирующего клуба ${name}`, "гранда чемпионата"][variant % 5];
  }
  if (info.statusTier === 5) {
    return [`амбициозного клуба ${name}`, "команды из верхней части таблицы", `претендента на топ-6 ${name}`][variant % 3];
  }
  if (info.statusTier === 3) {
    return [`борющегося за очки клуба ${name}`, "команды из нижней части таблицы", `небогатого клуба ${name}`][variant % 3];
  }
  return [`крепкого середняка ${name}`, `клуба ${name}`, `боевитого коллектива ${name}`][variant % 3];
}

function nowMskParts() {
  try {
    const d = new Date();
    const fmt = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Europe/Moscow",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false
    });
    const parts = Object.fromEntries(fmt.formatToParts(d).map((p) => [p.type, p.value]));
    return {
      dateStr: `${parts.year}-${parts.month}-${parts.day}`,
      hour: Number(parts.hour) % 24,
      minute: Number(parts.minute)
    };
  } catch {
    const iso = new Date(Date.now() + 3 * 36e5).toISOString();
    return {
      dateStr: iso.slice(0, 10),
      hour: Number(iso.slice(11, 13)),
      minute: Number(iso.slice(14, 16))
    };
  }
}

const TG_DAILY_ALLOWED_COMPS = new Set(["rpl", "fnl", "cup"]);

function buildTodayMatchesTgMessage(dateStr: string) {
  const list = (__srvCtx.db?.fixtures || [])
    .filter((f) => f && TG_DAILY_ALLOWED_COMPS.has(String(f.comp || "")) && (f.realDate || f.date) === dateStr && f.status !== "cancelled")
    .sort((a, b) => String(a.realTime || a.time || "12:00").localeCompare(String(b.realTime || b.time || "12:00")) || String(a.comp || "").localeCompare(String(b.comp || "")));
  if (!list.length) return { count: 0, text: "" };
  const byGroup = new Map<string, any[]>();
  for (const f of list) {
    const gKey = `${__srvCtx.compName(f)} · ${__srvCtx.roundLabel(f)}`;
    if (!byGroup.has(gKey)) byGroup.set(gKey, []);
    byGroup.get(gKey)!.push(f);
  }
  const lines: string[] = [
    `📅 <b>Матчи на сегодня (${__srvCtx.esc(__srvCtx.ruDateStr(dateStr))}, время МСК)</b>`,
    ""
  ];
  for (const [gTitle, arr] of byGroup.entries()) {
    lines.push(`🏆 <b>${__srvCtx.esc(gTitle)}</b>`);
    for (const f of arr) {
      const tm = __srvCtx.esc(String(f.realTime || f.time || "12:00").slice(0, 5));
      const hName = __srvCtx.esc(__srvCtx.tn(f.home));
      const aName = __srvCtx.esc(__srvCtx.tn(f.away));
      const statusSuffix = f.status === "done" ? ` — итоговый ${f.hg}:${f.ag}${f.pen ? ` (пен. ${f.pen.hg}:${f.pen.ag})` : ""}` : f.status === "live" ? " — 🔴 LIVE" : "";
      lines.push(`⏰ <b>${tm}</b> · ${hName} — ${aName}${statusSuffix}`);
    }
    lines.push("");
  }
  if (__srvCtx.db?.settings?.siteUrl) {
    lines.push(`🌐 Трансляции: ${__srvCtx.esc(__srvCtx.db.settings.siteUrl)}`);
  }
  return { count: list.length, text: lines.join("\n").trim() };
}

async function maybeSendRoundAwardsToTg(finishedFixture: any) {
  try {
    if (__srvCtx.channelsCtrl) {
      return await __srvCtx.channelsCtrl.handleRoundCompleted(finishedFixture);
    }
    if (!finishedFixture || !__srvCtx.db?.settings) return;
    if (finishedFixture.comp === __srvCtx.FRIENDLY_COMP || finishedFixture.comp === "national" || finishedFixture.comp === "national_u21") return;
    const season = finishedFixture.season || __srvCtx.S();
    const comp = finishedFixture.comp;
    const rLabel = __srvCtx.roundLabel(finishedFixture);
    if (!comp || !rLabel) return;
    const roundAllFx = (__srvCtx.db.fixtures || []).filter((x) =>
      (x.season || __srvCtx.S()) === season && x.comp === comp && __srvCtx.roundLabel(x) === rLabel
    );
    if (roundAllFx.length < 2) return;
    if (!roundAllFx.every((x) => x.status === "done" || x.status === "cancelled")) return;
    const doneFx = roundAllFx.filter((x) => x.status === "done" && !x.tech);
    if (!doneFx.length) return;
    __srvCtx.db.settings.tgRoundAwardsSent ||= {};
    const sentKey = `${season}::${comp}::${rLabel}`;
    if (__srvCtx.db.settings.tgRoundAwardsSent[sentKey]) return;
    if (!getTgToken() || !getTgChat()) return;
    await __srvCtx.ensureMatches(doneFx.map((x) => x.id));
    const matchesMap: Record<string, any> = {};
    for (const fxItem of doneFx) {
      const mo = __srvCtx.getMatch(fxItem.id);
      if (mo) matchesMap[fxItem.id] = mo;
    }
    const teamsMap = Object.fromEntries((__srvCtx.db.teams || []).map((t) => [t.id, __srvCtx.pubTeam(t)]));
    const awards = await __srvCtx.ensureRoundAwardsWithAI(rLabel, comp, doneFx, matchesMap, teamsMap);
    if (!awards || (!awards.starters?.length && !awards.bestPlayer && !awards.coachOfRound)) {
      return;
    }
    const lines: string[] = [
      `🏆 <b>ИТОГИ ТУРА · ${__srvCtx.esc(__srvCtx.compName(finishedFixture))} · ${__srvCtx.esc(rLabel)}</b>`,
      ""
    ];
    if (awards.bestPlayer) {
      const bp = awards.bestPlayer;
      lines.push(`⭐ <b>Лучший игрок тура:</b> ${__srvCtx.esc(bp.name)} (${__srvCtx.esc(bp.pos)}, «${__srvCtx.esc(bp.team)}») — оценка <b>${bp.rating}</b>${bp.stat ? ` · ${__srvCtx.esc(bp.stat)}` : ""}`);
      if (bp.reason) lines.push(`<i>${__srvCtx.esc(bp.reason)}</i>`);
    }
    if (awards.coachOfRound) {
      const co = awards.coachOfRound;
      lines.push(`👔 <b>Тренер тура:</b> ${__srvCtx.esc(co.coach?.name || "Тренер")} («${__srvCtx.esc(co.teamName)}»)${co.reason ? ` — ${__srvCtx.esc(co.reason)}` : ""}`);
    }
    if (awards.starters?.length) {
      lines.push("");
      lines.push(`📋 <b>Сборная тура (${__srvCtx.esc(awards.formation || "4-3-3")}):</b>`);
      if (awards.teamReason) lines.push(`<i>${__srvCtx.esc(awards.teamReason)}</i>`);
      for (const pl of awards.starters) {
        lines.push(`• <b>${__srvCtx.esc(pl.slotPos || pl.pos)}</b> ${__srvCtx.esc(pl.name)} («${__srvCtx.esc(pl.team)}») — <b>${pl.rating}</b>${pl.stat ? ` (${__srvCtx.esc(pl.stat)})` : ""}`);
      }
    }
    if (__srvCtx.db.settings.siteUrl) {
      lines.push("");
      lines.push(`🌐 Все награды: ${__srvCtx.esc(__srvCtx.db.settings.siteUrl)}/#/awards`);
    }
    __srvCtx.tg(lines.join("\n"));
    __srvCtx.db.settings.tgRoundAwardsSent[sentKey] = new Date().toISOString();
    __srvCtx.save(["teams", "settings"]);
  } catch (err: any) {
    console.warn("[Telegram Round Awards]:", err?.message || err);
  }
}

function poisson(l, r) {
  let L = Math.exp(-l), k = 0, p = 1;
  do {
    k++;
    p *= r();
  } while (p > L);
  return k - 1;
}

async function runBatch(list, force = false) {
  list = list.filter((f) => f.status === "scheduled" && !__srvCtx.getSeasonBreakBlockReason(f));
  if (list.length > 0 && __srvCtx.stabilityCtrl) {
    const sample = list[0];
    const rKey = `${__srvCtx.S()}:${sample.comp || "batch"}:${sample.round || sample.date || "manual"}`;
    const rLabel = `${__srvCtx.compName(sample.comp)} · ${__srvCtx.roundLabel(sample)} (${list.length} матчей)`;
    await __srvCtx.stabilityCtrl.ensurePreTourBackup(rKey, rLabel);
  }
  list.forEach((f) => __srvCtx.enqueue(f.id, force));
  advanceCup();
  __srvCtx.save("settings");
  return { full: list.length, bg: 0 };
}

function ensureSeasonFriendlies(y0) {
  const y = y0 || parseInt(String(__srvCtx.db?.settings?.season || __srvCtx.S()).slice(0, 4), 10) || 2026;
  if (!__srvCtx.db) return;
  const nt = __srvCtx.ensureNationalTeam();
  const natMatches = [
    // Пауза 21 сентября — 6 октября (16 дней): 3 статусных матча сборной
    { id: `nt_${y}_1`, opponent: "\u0418\u0440\u0430\u043D", date: `${y}-09-25`, time: "19:30", home: true, stadium: "\xAB\u0412\u0422\u0411 \u0410\u0440\u0435\u043D\u0430\xBB (\u0433. \u041C\u043E\u0441\u043A\u0432\u0430)", city: "\u041C\u043E\u0441\u043A\u0432\u0430" },
    { id: `nt_${y}_2`, opponent: "\u0421\u0435\u0440\u0431\u0438\u044F", date: `${y}-09-29`, time: "20:00", home: false, stadium: "\u0421\u0442\u0430\u0434\u0438\u043E\u043D \xAB\u0420\u0430\u0439\u043A\u043E \u041C\u0438\u0442\u0438\u0447\xBB (\u0433. \u0411\u0435\u043B\u0433\u0440\u0430\u0434)", city: "\u0411\u0435\u043B\u0433\u0440\u0430\u0434" },
    { id: `nt_${y}_3`, opponent: "\u041A\u0430\u043C\u0435\u0440\u0443\u043D", date: `${y}-10-04`, time: "17:00", home: true, stadium: "\xAB\u0413\u0430\u0437\u043F\u0440\u043E\u043C \u0410\u0440\u0435\u043D\u0430\xBB (\u0433. \u0421\u0430\u043D\u043A\u0442-\u041F\u0435\u0442\u0435\u0440\u0431\u0443\u0440\u0433)", city: "\u0421\u0430\u043D\u043A\u0442-\u041F\u0435\u0442\u0435\u0440\u0431\u0443\u0440\u0433" },
    // Пауза 9–17 ноября (9 дней): 2 матча сборной
    { id: `nt_${y}_4`, opponent: "\u0423\u0437\u0431\u0435\u043A\u0438\u0441\u0442\u0430\u043D", date: `${y}-11-12`, time: "19:30", home: true, stadium: "\u0421\u0442\u0430\u0434\u0438\u043E\u043D \u0424\u041A \xAB\u041A\u0440\u0430\u0441\u043D\u043E\u0434\u0430\u0440\xBB (\u0433. \u041A\u0440\u0430\u0441\u043D\u043E\u0434\u0430\u0440)", city: "\u041A\u0440\u0430\u0441\u043D\u043E\u0434\u0430\u0440" },
    { id: `nt_${y}_5`, opponent: "\u0421\u0438\u0440\u0438\u044F", date: `${y}-11-16`, time: "19:00", home: true, stadium: "\xAB\u0412\u043E\u043B\u0433\u043E\u0433\u0440\u0430\u0434 \u0410\u0440\u0435\u043D\u0430\xBB (\u0433. \u0412\u043E\u043B\u0433\u043E\u0433\u0440\u0430\u0434)", city: "\u0412\u043E\u043B\u0433\u043E\u0433\u0440\u0430\u0434" },
    // Пауза 23–31 марта (9 дней): 2 матча сборной
    { id: `nt_${y}_6`, opponent: "\u0411\u0435\u043B\u0430\u0440\u0443\u0441\u044C", date: `${y + 1}-03-26`, time: "20:00", home: false, stadium: "\u0421\u0442\u0430\u0434\u0438\u043E\u043D \xAB\u0414\u0438\u043D\u0430\u043C\u043E\xBB (\u0433. \u041C\u0438\u043D\u0441\u043A)", city: "\u041C\u0438\u043D\u0441\u043A" },
    { id: `nt_${y}_7`, opponent: "\u041F\u0430\u0440\u0430\u0433\u0432\u0430\u0439", date: `${y + 1}-03-30`, time: "19:30", home: true, stadium: "\u0411\u041A\u041B\u0410 \xAB\u041B\u0443\u0436\u043D\u0438\u043A\u0438\xBB (\u0433. \u041C\u043E\u0441\u043A\u0432\u0430)", city: "\u041C\u043E\u0441\u043A\u0432\u0430" },
    // Пауза 1–9 июня (9 дней): 2 матча сборной
    { id: `nt_${y}_8`, opponent: "\u041D\u0438\u0433\u0435\u0440\u0438\u044F", date: `${y + 1}-06-04`, time: "19:00", home: true, stadium: "\xAB\u0420\u043E\u0441\u0442\u043E\u0432 \u0410\u0440\u0435\u043D\u0430\xBB (\u0433. \u0420\u043E\u0441\u0442\u043E\u0432-\u043D\u0430-\u0414\u043E\u043D\u0443)", city: "\u0420\u043E\u0441\u0442\u043E\u0432-\u043D\u0430-\u0414\u043E\u043D\u0443" },
    { id: `nt_${y}_9`, opponent: "\u042D\u043A\u0432\u0430\u0434\u043E\u0440", date: `${y + 1}-06-08`, time: "20:00", home: false, stadium: "\xAB\u0410\u043B\u044C-\u041C\u0430\u043A\u0442\u0443\u043C\xBB (\u0433. \u0414\u0443\u0431\u0430\u0439, \u043D\u0435\u0439\u0442\u0440\u0430\u043B\u044C\u043D\u043E\u0435 \u043F\u043E\u043B\u0435)", city: "\u0414\u0443\u0431\u0430\u0439" }
  ];
  nt.current.matches ||= [];
  for (const m of natMatches) {
    if (!nt.current.matches.some((x) => x.id === m.id || x.date === m.date && x.opponent === m.opponent)) {
      nt.current.matches.push(m);
    }
  }
  const ntU21 = __srvCtx.ensureNationalTeam("u21");
  const u21Matches = [
    // Пауза 21 сентября — 6 октября (16 дней): матчи молодёжной сборной U21
    { id: `nt_u21_${y}_1`, opponent: "Иран U21", date: `${y}-09-24`, time: "17:00", home: true, stadium: "«Арена Химки» (г. Химки)", city: "Химки" },
    { id: `nt_u21_${y}_2`, opponent: "Сербия U21", date: `${y}-09-28`, time: "18:00", home: false, stadium: "Стадион «Караджордже» (г. Нови-Сад)", city: "Нови-Сад" },
    { id: `nt_u21_${y}_3`, opponent: "Казахстан U21", date: `${y}-10-03`, time: "16:00", home: true, stadium: "«Ак Барс Арена» (г. Казань)", city: "Казань" },
    // Пауза 9–17 ноября (9 дней)
    { id: `nt_u21_${y}_4`, opponent: "Узбекистан U21", date: `${y}-11-11`, time: "17:30", home: true, stadium: "«Солидарность Самара Арена» (г. Самара)", city: "Самара" },
    { id: `nt_u21_${y}_5`, opponent: "Беларусь U21", date: `${y}-11-15`, time: "16:30", home: true, stadium: "Стадион «Арсенал» (г. Тула)", city: "Тула" },
    // Пауза 23–31 марта (9 дней)
    { id: `nt_u21_${y}_6`, opponent: "Беларусь U21", date: `${y + 1}-03-25`, time: "18:00", home: false, stadium: "«Борисов-Арена» (г. Борисов)", city: "Борисов" },
    { id: `nt_u21_${y}_7`, opponent: "Турция U21", date: `${y + 1}-03-29`, time: "17:00", home: true, stadium: "Стадион «Фишт» (г. Сочи)", city: "Сочи" },
    // Пауза 1–9 июня (9 дней)
    { id: `nt_u21_${y}_8`, opponent: "Египет U21", date: `${y + 1}-06-03`, time: "17:30", home: true, stadium: "«Стадион Нижний Новгород» (г. Нижний Новгород)", city: "Нижний Новгород" },
    { id: `nt_u21_${y}_9`, opponent: "Сербия U21", date: `${y + 1}-06-07`, time: "18:00", home: true, stadium: "«Ростех Арена» (г. Калининград)", city: "Калининград" }
  ];
  ntU21.current.matches ||= [];
  for (const m of u21Matches) {
    if (!ntU21.current.matches.some((x) => x.id === m.id || x.date === m.date && x.opponent === m.opponent)) {
      ntU21.current.matches.push(m);
    }
  }
}

function genSeason(start, name, opts) {
  __srvCtx.db.settings.season = name;
  const season = name;
  if (opts?.realStart && /^\d{4}-\d{2}-\d{2}$/.test(opts.realStart)) __srvCtx.db.settings.realStartDate = opts.realStart;
  const dow = (d) => (/* @__PURE__ */ new Date(d + "T12:00:00Z")).getUTCDay();
  let superCupDay = /^\d{4}-\d{2}-\d{2}$/.test(String(start)) ? String(start) : `${(/* @__PURE__ */ new Date()).getUTCFullYear()}-07-18`;
  while (dow(superCupDay) !== 6) superCupDay = __srvCtx.addDays(superCupDay, 1);
  const sat0 = __srvCtx.addDays(superCupDay, 7);
  const y0 = parseInt(superCupDay.slice(0, 4), 10);
  const protectedFrom = superCupDay, protectedTo = __srvCtx.addDays(sat0, 1);
  const sbCfg = __srvCtx.ensureSeasonBreakSettings();
  const baseIb = __srvCtx.getSeasonBreaks(y0, sbCfg)
    .filter((x) => String(x.id).startsWith("ib_") && x.end >= protectedFrom && !(x.start <= protectedTo && x.end >= protectedFrom))
    .sort((p, q2) => p.start.localeCompare(q2.start));
  __srvCtx.db.internationalBreaks = baseIb;
  const customBreaks: Array<{ id: string; afterRound: number; durationDays: number }> = [];
  if (sbCfg.winterConfig.enabled) {
    customBreaks.push({ id: "winter_break", afterRound: sbCfg.winterConfig.afterRound, durationDays: sbCfg.winterConfig.durationDays });
  }
  if (sbCfg.summerConfig.enabled && sbCfg.summerConfig.afterRound < 30) {
    customBreaks.push({ id: "summer_break", afterRound: sbCfg.summerConfig.afterRound, durationDays: sbCfg.summerConfig.durationDays });
  }
  const approxWinterRoundSat = sat0;
  let winterStart = __srvCtx.addDays(sat0, (sbCfg.winterConfig.afterRound || 18) * 7);
  let cur = sat0;
  const weekends = [];
  const regWeeks = [];
  const rplWeeks = [];
  let cupTurn = "regions";
  let weekIdx = 0;
  while (weekends.length < 45) {
    for (const cb of customBreaks) {
      if (weekends.length === cb.afterRound && weekends.length > 0) {
        const lastSat = weekends[weekends.length - 1].sat;
        const brkStart = __srvCtx.addDays(lastSat, 2);
        const brkEnd = __srvCtx.addDays(brkStart, cb.durationDays - 1);
        if (cb.id === "winter_break") winterStart = brkStart;
        while (cur <= brkEnd) {
          cur = __srvCtx.addDays(cur, 7);
        }
      }
    }
    const sat = cur;
    const sun = __srvCtx.addDays(sat, 1);
    const tue = __srvCtx.addDays(sat, -4);
    const wed = __srvCtx.addDays(sat, -3);
    const thu = __srvCtx.addDays(sat, -2);
    if (!__srvCtx.isInInternationalBreak(sat) && !__srvCtx.isInInternationalBreak(sun)) {
      const midBreak = __srvCtx.isInInternationalBreak(tue) || __srvCtx.isInInternationalBreak(wed) || __srvCtx.isInInternationalBreak(thu);
      let hasCup = false;
      let hasRplCup = false;
      let cupStage = "";
      if (!midBreak && weekIdx > 0 && sat < winterStart && weekends.length < (sbCfg.winterConfig.enabled ? sbCfg.winterConfig.afterRound : 18)) {
        if (cupTurn === "regions" && regWeeks.length < 6) {
          regWeeks.push({ tue, wed, thu });
          hasCup = true;
          hasRplCup = false;
          cupStage = `\u041F\u0443\u0442\u044C \u0440\u0435\u0433\u0438\u043E\u043D\u043E\u0432 \xB7 ${regWeeks.length}-\u0439 \u0440\u0430\u0443\u043D\u0434`;
          cupTurn = "rpl";
        } else if (cupTurn === "rpl" && rplWeeks.length < 6) {
          rplWeeks.push({ tue, wed, thu });
          hasCup = true;
          hasRplCup = true;
          cupStage = `\u041F\u0443\u0442\u044C \u0420\u041F\u041B \xB7 ${rplWeeks.length}-\u0439 \u0442\u0443\u0440`;
          cupTurn = "regions";
        }
      }
      weekends.push({ sat, hasCup, hasRplCup, cupStage });
      weekIdx++;
    }
    cur = __srvCtx.addDays(cur, 7);
  }
  const fillWeeks = (arr, parity) => {
    let k = 0;
    for (const wk of weekends) {
      if (arr.length >= 6) break;
      if (wk.sat < winterStart || wk === weekends[0]) continue;
      if (k++ % 2 !== parity) continue;
      const tue = __srvCtx.addDays(wk.sat, -4), wed = __srvCtx.addDays(wk.sat, -3), thu = __srvCtx.addDays(wk.sat, -2);
      if (arr.some((x) => x.tue === tue)) continue;
      arr.push({ tue, wed, thu });
    }
  };
  fillWeeks(regWeeks, 0);
  fillWeeks(rplWeeks, 1);
  __srvCtx.db.fixtures = __srvCtx.db.fixtures.filter((f) => f.season !== season);
  __srvCtx.ensureSuperCupFixture(season, __srvCtx.addDays(sat0, -1));
  const r = __srvCtx.rng("season" + name + "_" + Date.now() + "_" + crypto2.randomBytes(8).toString("hex"));
  for (const comp of __srvCtx.COMPS.filter((x) => x.type === "league")) {
    const c = comp.id;
    let ids = __srvCtx.shuffle(__srvCtx.db.teams.filter((t) => t.comp === c).map((t) => t.id), r);
    if (ids.length < 2) continue;
    if (ids.length % 2) ids.push(null);
    const n = ids.length, arr = [...ids], rounds = [];
    for (let k = 0; k < n - 1; k++) {
      const pairs = [];
      for (let i = 0; i < n / 2; i++) {
        const a = arr[i], b = arr[n - 1 - i];
        if (a && b) {
          const base = k % 2 ? [b, a] : [a, b];
          pairs.push(r() < 0.5 ? [base[1], base[0]] : base);
        }
      }
      rounds.push({ idx: k, pairs });
      arr.splice(1, 0, arr.pop());
    }
    const firstHalf = __srvCtx.shuffle(rounds, r);
    let secondHalf = __srvCtx.shuffle(
      firstHalf.map((x) => ({ idx: x.idx, pairs: x.pairs.map(([a, b]) => [b, a]) })),
      r
    );
    if (firstHalf.length >= 3) {
      for (let tries = 0; tries < 30; tries++) {
        const samePos = secondHalf.some((x, i) => x.idx === firstHalf[i].idx);
        const backToBack = secondHalf[0].idx === firstHalf[firstHalf.length - 1].idx;
        if (!samePos && !backToBack) break;
        secondHalf = __srvCtx.shuffle(secondHalf, r);
      }
      if (secondHalf[0].idx === firstHalf[0].idx || secondHalf[0].idx === firstHalf[firstHalf.length - 1].idx) {
        const swapIdx = secondHalf.findIndex((x) => x.idx !== firstHalf[0].idx && x.idx !== firstHalf[firstHalf.length - 1].idx);
        if (swapIdx > 0) [secondHalf[0], secondHalf[swapIdx]] = [secondHalf[swapIdx], secondHalf[0]];
      }
      for (let i = 1; i < secondHalf.length; i++) {
        if (secondHalf[i].idx === firstHalf[i].idx) {
          const swapIdx = secondHalf.findIndex((x, j) => j !== i && j > 0 && x.idx !== firstHalf[i].idx && secondHalf[i].idx !== firstHalf[j].idx);
          if (swapIdx >= 0) [secondHalf[i], secondHalf[swapIdx]] = [secondHalf[swapIdx], secondHalf[i]];
        }
      }
    }
    const all = firstHalf.concat(secondHalf).map((x) => x.pairs);
    all.forEach((pairs, ri) => {
      const wk = weekends[ri] || { sat: __srvCtx.addDays(sat0, ri * 7), hasCup: false, hasRplCup: false };
      const sat = wk.sat;
      let order = __srvCtx.shuffle(pairs, r);
      const dIdx = order.findIndex(([a, b]) => __srvCtx.db.derbies.some((x) => x.a === a && x.b === b || x.a === b && x.b === a));
      if (dIdx >= 0 && (c === "rpl" || c === "fnl")) {
        const [dm] = order.splice(dIdx, 1);
        order.splice(Math.min(3, order.length), 0, dm);
      }
      order.forEach(([a, b], mi) => {
        let dd = sat, tm = "16:30";
        if (c === "rpl") {
          if (!wk.hasRplCup) {
            if (mi === 0) {
              dd = __srvCtx.addDays(sat, -1);
              tm = "19:00";
            } else {
              const satCount = ri % 2 === 0 ? 3 : 4;
              if (mi <= satCount) {
                dd = sat;
                const times = satCount === 3 ? ["14:00", "16:30", "19:00"] : ["13:00", "15:15", "17:30", "20:00"];
                tm = times[(mi - 1) % times.length];
              } else {
                dd = __srvCtx.addDays(sat, 1);
                const sunTimes = satCount === 3 ? ["14:00", "16:30", "19:00", "21:00"] : ["14:00", "16:30", "19:00"];
                tm = sunTimes[(mi - 1 - satCount) % sunTimes.length];
              }
            }
          } else {
            if (mi < 3) {
              dd = sat;
              tm = ["14:00", "16:30", "19:00"][mi];
            } else if (mi < 7) {
              dd = __srvCtx.addDays(sat, 1);
              tm = ["14:00", "16:30", "19:00", "21:00"][mi - 3];
            } else {
              dd = __srvCtx.addDays(sat, 2);
              tm = "19:30";
            }
          }
        } else {
          dd = __srvCtx.addDays(sat, mi % 2);
          tm = ["12:00", "14:00", "15:00", "16:30"][mi % 4];
        }
        const fxObj = { id: __srvCtx.uid(), season, comp: c, round: ri + 1, date: dd, time: tm, home: a, away: b, status: "scheduled", hg: null, ag: null, pos: 0 };
        __srvCtx.assignReferee(fxObj);
        __srvCtx.db.fixtures.push(fxObj);
      });
    });
  }
  const allMediaTeams = __srvCtx.db.teams.filter((t) => t.comp === "media" || t.comp === "media_div2");
  const shuffledMedia = __srvCtx.shuffle(allMediaTeams.map((t) => t.id), r);
  if (allMediaTeams.length !== 20) console.warn(`[\u041A\u0443\u0431\u043E\u043A \u041B\u0438\u0433\u0438] \u043D\u0443\u0436\u043D\u043E 20 \u043A\u043E\u043C\u0430\u043D\u0434 (12 \u041C\u0435\u0434\u0438\u0430\u043B\u0438\u0433\u0430 + 8 \u0412\u0442\u043E\u0440\u043E\u0439 \u0434\u0438\u0432\u0438\u0437\u0438\u043E\u043D), \u0441\u0435\u0439\u0447\u0430\u0441 ${allMediaTeams.length} \u2014 \u0433\u0440\u0443\u043F\u043F\u044B \u043F\u043E\u043B\u0443\u0447\u0430\u0442\u0441\u044F \u043D\u0435\u043F\u043E\u043B\u043D\u044B\u043C\u0438`);
  const mflCupGroups = ["A", "B", "C", "D"];
  mflCupGroups.forEach((gid, gi) => {
    const gTeams = shuffledMedia.slice(gi * 5, (gi + 1) * 5);
    let roundNum = 1;
    for (let i = 0; i < gTeams.length; i++) {
      for (let j = i + 1; j < gTeams.length; j++) {
        const wk = weekends[(roundNum - 1) % weekends.length] || { sat: __srvCtx.addDays(sat0, roundNum * 7) };
        const fxObj = {
          id: __srvCtx.uid(),
          season,
          comp: "media_cup",
          round: roundNum,
          group: gid,
          date: __srvCtx.addDays(wk.sat, -3),
          time: "19:00",
          home: gTeams[i],
          away: gTeams[j],
          status: "scheduled",
          hg: null,
          ag: null,
          pos: 0
        };
        __srvCtx.assignReferee(fxObj);
        __srvCtx.db.fixtures.push(fxObj);
        roundNum++;
      }
    }
  });
  const rplTeams = __srvCtx.db.teams.filter((t) => t.comp === "rpl");
  const fnlTeams = __srvCtx.db.teams.filter((t) => t.comp === "fnl");
  const secondLeagueTeams = __srvCtx.db.teams.filter((t) => t.comp.startsWith("2la") || t.comp.startsWith("2lb"));
  const mediaTeams = allMediaTeams;
  const { cupState, fixtures: cupFixtures } = __srvCtx.initCup2026(
    season,
    rplTeams,
    fnlTeams,
    secondLeagueTeams,
    mediaTeams,
    __srvCtx.uid,
    { rplWeeks, regWeeks, calBase: sat0 }
  );
  cupFixtures.forEach((f) => __srvCtx.assignReferee(f));
  __srvCtx.db.cupState2026 = cupState;
  __srvCtx.db.fixtures.push(...cupFixtures);
  __srvCtx.db.players.forEach((p) => {
    p.seasonYC = 0;
    p.banLeft = 0;
    p.ycByComp = {};
    p.banByComp = {};
  });
  __srvCtx.db.staffDiscipline = {};
  ensureDualTimes(season, true);
  __srvCtx.syncInternationalBreaksFromSeasonConfig(season);
  __srvCtx.invalidateAgg();
  __srvCtx.save(["fixtures", "teams", "cupState2026", "players", "staffDiscipline"]);
}

function advanceCup() {
  const ko = (off) => __srvCtx.addDays(__srvCtx.db.cupState2026?.calBase || "2026-07-18", off);
  if (!__srvCtx.db.cupState2026) {
    const rplTeams = __srvCtx.db.teams.filter((t) => t.comp === "rpl");
    const fnlTeams = __srvCtx.db.teams.filter((t) => t.comp === "fnl");
    const secondLeagueTeams = __srvCtx.db.teams.filter((t) => t.comp.startsWith("2la") || t.comp.startsWith("2lb"));
    const mediaTeams = __srvCtx.db.teams.filter((t) => t.comp === "media" || t.comp === "media_div2");
    const { cupState, fixtures: cupFixtures } = __srvCtx.initCup2026(__srvCtx.S(), rplTeams, fnlTeams, secondLeagueTeams, mediaTeams, __srvCtx.uid);
    cupFixtures.forEach((f) => __srvCtx.assignReferee(f));
    __srvCtx.db.cupState2026 = cupState;
    __srvCtx.db.fixtures = __srvCtx.db.fixtures.filter((f) => f.comp !== "cup").concat(cupFixtures);
    __srvCtx.save(["cupState2026", "fixtures", "players", "staffDiscipline", "teams"]);
  }
  __srvCtx.recalculateCupGroups(__srvCtx.db.cupState2026, __srvCtx.seasonFx());
  for (let r = 1; r <= 5; r++) {
    const roundFx = __srvCtx.seasonFx().filter((f) => f.comp === "cup" && f.cupPath === "regions_qual" && f.qualRound === r);
    const nextFx = __srvCtx.seasonFx().filter((f) => f.comp === "cup" && f.cupPath === "regions_qual" && f.qualRound === r + 1);
    if (roundFx.length > 0 && roundFx.every((f) => f.status === "done") && nextFx.length === 0) {
      const newFixtures = __srvCtx.drawNextRegionsRound(__srvCtx.db.cupState2026, r, roundFx, __srvCtx.uid, {
        teams: __srvCtx.db.teams,
        seasonFx: __srvCtx.seasonFx(),
        season: __srvCtx.S(),
        pickDate: pickNonRplGameDate
      });
      if (newFixtures.length > 0) {
        newFixtures.forEach((f) => __srvCtx.assignReferee(f));
        __srvCtx.db.fixtures.push(...newFixtures);
        ensureDualTimes(__srvCtx.S(), false);
        __srvCtx.save(["staffDiscipline", "cupState2026", "teams", "fixtures"]);
      }
    }
  }
  const r6Fx = __srvCtx.seasonFx().filter((f) => f.comp === "cup" && f.cupPath === "regions_qual" && f.qualRound === 6);
  if (r6Fx.length > 0 && r6Fx.every((f) => f.status === "done")) {
    const r6Info = __srvCtx.db.cupState2026.regionsQualRounds?.find((qr) => qr.round === 6);
    if (r6Info) r6Info.completed = true;
    const r6Meta = __srvCtx.db.cupState2026.regionsRounds?.find((qr) => qr.round === 6);
    if (r6Meta) r6Meta.completed = true;
  }
  const shuffleCup = <T,>(arr: T[]): T[] => {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  };
  const pickCrossGroupDerangement = (groups = ["A", "B", "C", "D"]): string[] => {
    const perms: string[][] = [];
    const used = new Set<string>();
    const cur: string[] = [];
    const dfs = (idx: number) => {
      if (idx === groups.length) {
        perms.push([...cur]);
        return;
      }
      for (const g of groups) {
        if (g === groups[idx] || used.has(g)) continue;
        used.add(g);
        cur.push(g);
        dfs(idx + 1);
        cur.pop();
        used.delete(g);
      }
    };
    dfs(0);
    return perms[Math.floor(Math.random() * perms.length)] || ["B", "A", "D", "C"];
  };
  const resolveTwoLegCupTie = (leg1: any, leg2: any): { winnerId: string | null; loserId: string | null } => {
    if (!leg1 || !leg2) return { winnerId: null, loserId: null };
    const teamA = leg2.home;
    const teamB = leg2.away;
    if (leg2.tech?.winner === "home") return { winnerId: leg2.home, loserId: leg2.away };
    if (leg2.tech?.winner === "away") return { winnerId: leg2.away, loserId: leg2.home };
    const gA = (leg1.home === teamA ? (leg1.hg || 0) : (leg1.ag || 0)) + (leg2.home === teamA ? (leg2.hg || 0) : (leg2.ag || 0));
    const gB = (leg1.home === teamB ? (leg1.hg || 0) : (leg1.ag || 0)) + (leg2.home === teamB ? (leg2.hg || 0) : (leg2.ag || 0));
    if (gA > gB) return { winnerId: teamA, loserId: teamB };
    if (gB > gA) return { winnerId: teamB, loserId: teamA };
    if (!leg2.pen) leg2.pen = __srvCtx.shootout(leg2, __srvCtx.getMatch(leg2.id));
    const homeWonPen = leg2.pen?.winner === "home" || (leg2.pen?.winner !== "away" && Number(leg2.pen?.hg ?? 0) > Number(leg2.pen?.ag ?? 0));
    return homeWonPen ? { winnerId: teamA, loserId: teamB } : { winnerId: teamB, loserId: teamA };
  };

  const rplGroupFx = __srvCtx.seasonFx().filter((f) => f.comp === "cup" && f.cupPath === "rpl_group");
  const allGroupsDone = rplGroupFx.length >= 48 && rplGroupFx.every((f) => f.status === "done");
  const existingR16 = __srvCtx.seasonFx().filter((f) => f.comp === "cup" && f.cupStage === "rpl_playoff_r16");
  const existingRegR16 = __srvCtx.seasonFx().filter((f) => f.comp === "cup" && f.cupStage === "regions_r16");
  const hasGroupTables = __srvCtx.db.cupState2026.rplGroups?.["A"]?.table?.length >= 3 && __srvCtx.db.cupState2026.rplGroups?.["B"]?.table?.length >= 3 && __srvCtx.db.cupState2026.rplGroups?.["C"]?.table?.length >= 3 && __srvCtx.db.cupState2026.rplGroups?.["D"]?.table?.length >= 3;
  if (allGroupsDone && hasGroupTables) {
    __srvCtx.db.cupState2026.stage = "playoff_spring";
    const groupTables: Record<string, any[]> = {
      A: __srvCtx.db.cupState2026.rplGroups["A"].table,
      B: __srvCtx.db.cupState2026.rplGroups["B"].table,
      C: __srvCtx.db.cupState2026.rplGroups["C"].table,
      D: __srvCtx.db.cupState2026.rplGroups["D"].table,
    };
    if (!existingR16.length) {
      const winGroups = ["A", "B", "C", "D"];
      const runnerGroups = pickCrossGroupDerangement(winGroups);
      const ties = winGroups.map((wg, idx) => {
        const rg = runnerGroups[idx];
        return {
          tieId: `r16_${idx + 1}`,
          winGroup: wg,
          runnerGroup: rg,
          a: groupTables[wg][0].id,
          b: groupTables[rg][1].id,
          name: `1/8 финала Пути РПЛ · Пара ${idx + 1} (1${wg} — 2${rg})`,
        };
      });
      __srvCtx.db.cupState2026.playoffRpl = __srvCtx.db.cupState2026.playoffRpl || {};
      __srvCtx.db.cupState2026.playoffRpl.r16Pairings = ties.map((t) => ({
        tieId: t.tieId,
        winGroup: t.winGroup,
        runnerGroup: t.runnerGroup,
        a: t.a,
        b: t.b,
      }));
      ties.forEach((tie, idx) => {
        const leg1Date = pickNonRplGameDate(ko(228), __srvCtx.S());
        const fx1 = {
          id: __srvCtx.uid(),
          season: __srvCtx.S(),
          comp: "cup",
          cupPath: "rpl_playoff",
          cupStage: "rpl_playoff_r16",
          tieId: tie.tieId,
          tieName: tie.name,
          leg: 1,
          round: 201,
          label: "Путь РПЛ · 1/8 финала (1-е матчи)",
          date: leg1Date,
          time: idx % 2 === 0 ? "18:00" : "20:30",
          home: tie.b,
          away: tie.a,
          status: "scheduled",
          hg: null,
          ag: null,
          pos: 0
        };
        __srvCtx.assignReferee(fx1);
        __srvCtx.db.fixtures.push(fx1);
        const leg2Date = pickNonRplGameDate(ko(242), __srvCtx.S());
        const fx2 = {
          id: __srvCtx.uid(),
          season: __srvCtx.S(),
          comp: "cup",
          cupPath: "rpl_playoff",
          cupStage: "rpl_playoff_r16",
          tieId: tie.tieId,
          tieName: tie.name,
          leg: 2,
          round: 202,
          label: "Путь РПЛ · 1/8 финала (Ответные матчи)",
          date: leg2Date,
          time: idx % 2 === 0 ? "18:00" : "20:30",
          home: tie.a,
          away: tie.b,
          status: "scheduled",
          hg: null,
          ag: null,
          pos: 0
        };
        __srvCtx.assignReferee(fx2);
        __srvCtx.db.fixtures.push(fx2);
      });
      ensureDualTimes(__srvCtx.S(), false);
      __srvCtx.save("fixtures");
    }
    const hasRegionsQualFx = __srvCtx.seasonFx().some((f) => f.comp === "cup" && f.cupPath === "regions_qual");
    const r6FxDone = __srvCtx.seasonFx().filter((f) => f.comp === "cup" && f.qualRound === 6 && f.status === "done");
    const r6Winners = r6FxDone.map(__srvCtx.winnerOf).filter(Boolean);
    const regionsReady = !hasRegionsQualFx || (r6Fx.length > 0 && r6Fx.every((f) => f.status === "done") && r6Winners.length >= 2);
    if (!existingRegR16.length && regionsReady) {
      const thirdPlaces = shuffleCup([groupTables["A"][2].id, groupTables["B"][2].id, groupTables["C"][2].id, groupTables["D"][2].id]);
      const regOpponents = r6Winners.length >= 4
        ? r6Winners.slice(0, 4)
        : r6Winners.length > 0
          ? r6Winners
          : [...__srvCtx.db.teams.filter((t) => t.comp === "fnl" || t.comp === "media")].slice(0, 4).map((t) => t.id);
      thirdPlaces.forEach((rplTid, idx) => {
        const regTid = regOpponents[idx % regOpponents.length];
        const fx2 = {
          id: __srvCtx.uid(),
          season: __srvCtx.S(),
          comp: "cup",
          cupPath: "regions_playoff",
          cupStage: "regions_r16",
          round: 301,
          label: "Путь регионов · 1/8 финала (Этап 1 · на вылет)",
          date: pickNonRplGameDate(ko(235), __srvCtx.S()),
          time: idx % 2 === 0 ? "17:00" : "19:30",
          home: regTid,
          away: rplTid,
          status: "scheduled",
          hg: null,
          ag: null,
          pos: 0
        };
        __srvCtx.assignReferee(fx2);
        __srvCtx.db.fixtures.push(fx2);
      });
      ensureDualTimes(__srvCtx.S(), false);
      __srvCtx.save(["teams", "fixtures"]);
    }
  }

  // Resolve 1/8 RPL winners -> 1/4 Пути РПЛ, and 1/8 RPL losers vs 1/8 Регионов winners -> 1/8 Пути регионов (Этап 2)
  const r16Done = existingR16.length >= 8 && existingR16.every((f) => f.status === "done");
  const regR16 = __srvCtx.seasonFx().filter((f) => f.comp === "cup" && f.cupStage === "regions_r16");
  const regR16Done = regR16.length >= 4 && regR16.every((f) => f.status === "done");
  const existingQF = __srvCtx.seasonFx().filter((f) => f.comp === "cup" && f.cupStage === "rpl_playoff_qf");
  const existingRegR16P2 = __srvCtx.seasonFx().filter((f) => f.comp === "cup" && f.cupStage === "regions_r16_p2");

  const r16Outcomes = r16Done
    ? [1, 2, 3, 4].map((i) => {
        const leg1 = existingR16.find((f) => f.tieId === `r16_${i}` && Number(f.leg) === 1);
        const leg2 = existingR16.find((f) => f.tieId === `r16_${i}` && Number(f.leg) === 2);
        return resolveTwoLegCupTie(leg1, leg2);
      })
    : [];
  const rplR16Winners = r16Outcomes.map((o) => o.winnerId).filter(Boolean) as string[];
  const rplR16Losers = r16Outcomes.map((o) => o.loserId).filter(Boolean) as string[];

  if (r16Done && !existingQF.length && rplR16Winners.length >= 4) {
    const qfPool = shuffleCup(rplR16Winners);
    const qfTies = [
      { a: qfPool[0], b: qfPool[1], name: "1/4 финала Пути РПЛ · Пара 1" },
      { a: qfPool[2], b: qfPool[3], name: "1/4 финала Пути РПЛ · Пара 2" }
    ];
    qfTies.forEach((tie, idx) => {
      const qfLeg1Date = pickNonRplGameDate(ko(263), __srvCtx.S());
      const f1 = {
        id: __srvCtx.uid(),
        season: __srvCtx.S(),
        comp: "cup",
        cupPath: "rpl_playoff",
        cupStage: "rpl_playoff_qf",
        tieId: `qf_${idx + 1}`,
        tieName: tie.name,
        leg: 1,
        round: 211,
        label: "Путь РПЛ · 1/4 финала (1-е матчи)",
        date: qfLeg1Date,
        time: idx === 0 ? "18:00" : "20:30",
        home: tie.b,
        away: tie.a,
        status: "scheduled",
        hg: null,
        ag: null,
        pos: 0
      };
      const qfLeg2Date = pickNonRplGameDate(ko(277), __srvCtx.S());
      const f2 = {
        id: __srvCtx.uid(),
        season: __srvCtx.S(),
        comp: "cup",
        cupPath: "rpl_playoff",
        cupStage: "rpl_playoff_qf",
        tieId: `qf_${idx + 1}`,
        tieName: tie.name,
        leg: 2,
        round: 212,
        label: "Путь РПЛ · 1/4 финала (Ответные матчи)",
        date: qfLeg2Date,
        time: idx === 0 ? "18:00" : "20:30",
        home: tie.a,
        away: tie.b,
        status: "scheduled",
        hg: null,
        ag: null,
        pos: 0
      };
      __srvCtx.assignReferee(f1);
      __srvCtx.assignReferee(f2);
      __srvCtx.db.fixtures.push(f1, f2);
    });
    ensureDualTimes(__srvCtx.S(), false);
    __srvCtx.save("fixtures");
  }

  const existingRegQF = __srvCtx.seasonFx().filter((f) => f.comp === "cup" && f.cupStage === "regions_qf");
  if (r16Done && regR16Done && !existingRegR16P2.length && !existingRegQF.length) {
    const regR16Winners = regR16.map(__srvCtx.winnerOf).filter(Boolean) as string[];
    const droppedFromRpl = shuffleCup(rplR16Losers);
    if (regR16Winners.length >= 4 && droppedFromRpl.length >= 4) {
      regR16Winners.slice(0, 4).forEach((regWinId, idx) => {
        const rplDropId = droppedFromRpl[idx];
        const fx = {
          id: __srvCtx.uid(),
          season: __srvCtx.S(),
          comp: "cup",
          cupPath: "regions_playoff",
          cupStage: "regions_r16_p2",
          round: 305,
          label: "Путь регионов · 1/8 финала (Этап 2 · с выбывшими из 1/8 РПЛ)",
          date: pickNonRplGameDate(ko(252), __srvCtx.S()),
          time: idx % 2 === 0 ? "17:30" : "20:00",
          home: regWinId,
          away: rplDropId,
          status: "scheduled",
          hg: null,
          ag: null,
          pos: 0
        };
        __srvCtx.assignReferee(fx);
        __srvCtx.db.fixtures.push(fx);
      });
      ensureDualTimes(__srvCtx.S(), false);
      __srvCtx.save("fixtures");
    }
  }

  const regR16P2Fx = __srvCtx.seasonFx().filter((f) => f.comp === "cup" && f.cupStage === "regions_r16_p2");
  const regR16P2Done = regR16P2Fx.length >= 4 && regR16P2Fx.every((f) => f.status === "done");
  if (regR16P2Done && !existingRegQF.length) {
    const regP2Winners = regR16P2Fx.map(__srvCtx.winnerOf).filter(Boolean) as string[];
    if (regP2Winners.length >= 4) {
      const f1 = {
        id: __srvCtx.uid(),
        season: __srvCtx.S(),
        comp: "cup",
        cupPath: "regions_playoff",
        cupStage: "regions_qf",
        round: 311,
        label: "Путь регионов · 1/4 финала (на вылет)",
        date: pickNonRplGameDate(ko(270), __srvCtx.S()),
        time: "17:30",
        home: regP2Winners[0],
        away: regP2Winners[1],
        status: "scheduled",
        hg: null,
        ag: null,
        pos: 0
      };
      const f2 = {
        id: __srvCtx.uid(),
        season: __srvCtx.S(),
        comp: "cup",
        cupPath: "regions_playoff",
        cupStage: "regions_qf",
        round: 311,
        label: "Путь регионов · 1/4 финала (на вылет)",
        date: pickNonRplGameDate(ko(270), __srvCtx.S()),
        time: "20:00",
        home: regP2Winners[2],
        away: regP2Winners[3],
        status: "scheduled",
        hg: null,
        ag: null,
        pos: 0
      };
      __srvCtx.assignReferee(f1);
      __srvCtx.assignReferee(f2);
      __srvCtx.db.fixtures.push(f1, f2);
      ensureDualTimes(__srvCtx.S(), false);
      __srvCtx.save("fixtures");
    }
  }

  const existingSF = __srvCtx.seasonFx().filter((f) => f.comp === "cup" && f.cupStage === "rpl_playoff_sf");
  const refreshedQF = __srvCtx.seasonFx().filter((f) => f.comp === "cup" && f.cupStage === "rpl_playoff_qf");
  const qfDone = refreshedQF.length >= 4 && refreshedQF.every((f) => f.status === "done");
  const qfOutcomes = qfDone
    ? [1, 2].map((i) => {
        const leg1 = refreshedQF.find((f) => f.tieId === `qf_${i}` && Number(f.leg) === 1);
        const leg2 = refreshedQF.find((f) => f.tieId === `qf_${i}` && Number(f.leg) === 2);
        return resolveTwoLegCupTie(leg1, leg2);
      })
    : [];
  const qfWinners = qfOutcomes.map((o) => o.winnerId).filter(Boolean) as string[];
  const qfLosers = qfOutcomes.map((o) => o.loserId).filter(Boolean) as string[];

  if (qfDone && !existingSF.length && qfWinners.length >= 2) {
    const w1 = qfWinners[0];
    const w2 = qfWinners[1];
    const sfLeg1Date = pickNonRplGameDate(ko(291), __srvCtx.S());
    const f1 = {
      id: __srvCtx.uid(),
      season: __srvCtx.S(),
      comp: "cup",
      cupPath: "rpl_playoff",
      cupStage: "rpl_playoff_sf",
      tieId: "sf_1",
      leg: 1,
      round: 221,
      label: "Финал Пути РПЛ (1-й матч)",
      date: sfLeg1Date,
      time: "19:30",
      home: w2,
      away: w1,
      status: "scheduled",
      hg: null,
      ag: null,
      pos: 0
    };
    const sfLeg2Date = pickNonRplGameDate(ko(305), __srvCtx.S());
    const f2 = {
      id: __srvCtx.uid(),
      season: __srvCtx.S(),
      comp: "cup",
      cupPath: "rpl_playoff",
      cupStage: "rpl_playoff_sf",
      tieId: "sf_1",
      leg: 2,
      round: 222,
      label: "Финал Пути РПЛ (Ответный матч)",
      date: sfLeg2Date,
      time: "19:30",
      home: w1,
      away: w2,
      status: "scheduled",
      hg: null,
      ag: null,
      pos: 0
    };
    __srvCtx.assignReferee(f1);
    __srvCtx.assignReferee(f2);
    __srvCtx.db.fixtures.push(f1, f2);
    ensureDualTimes(__srvCtx.S(), false);
    __srvCtx.save("fixtures");
  }

  const regQF = __srvCtx.seasonFx().filter((f) => f.comp === "cup" && f.cupStage === "regions_qf");
  const regQFDone = regQF.length >= 2 && regQF.every((f) => f.status === "done");
  const existingRegSF = __srvCtx.seasonFx().filter((f) => f.comp === "cup" && f.cupStage === "regions_sf");
  const existingRegFin = __srvCtx.seasonFx().filter((f) => f.comp === "cup" && f.cupStage === "regions_final");

  if (qfDone && regQFDone && !existingRegSF.length && !existingRegFin.length) {
    const regQfWinners = regQF.map(__srvCtx.winnerOf).filter(Boolean) as string[];
    const rplQfDropped = shuffleCup(qfLosers);
    if (regQfWinners.length >= 2 && rplQfDropped.length >= 2) {
      regQfWinners.slice(0, 2).forEach((rwId, idx) => {
        const fx = {
          id: __srvCtx.uid(),
          season: __srvCtx.S(),
          comp: "cup",
          cupPath: "regions_playoff",
          cupStage: "regions_sf",
          round: 316,
          label: "Путь регионов · 1/2 финала (на вылет · с выбывшими из 1/4 РПЛ)",
          date: pickNonRplGameDate(ko(292), __srvCtx.S()),
          time: idx === 0 ? "17:30" : "20:00",
          home: rwId,
          away: rplQfDropped[idx],
          status: "scheduled",
          hg: null,
          ag: null,
          pos: 0
        };
        __srvCtx.assignReferee(fx);
        __srvCtx.db.fixtures.push(fx);
      });
      ensureDualTimes(__srvCtx.S(), false);
      __srvCtx.save("fixtures");
    }
  }

  const regSFFx = __srvCtx.seasonFx().filter((f) => f.comp === "cup" && f.cupStage === "regions_sf");
  const regSFDone = regSFFx.length >= 2 && regSFFx.every((f) => f.status === "done");
  if (regSFDone && !existingRegFin.length) {
    const regFinTeams = regSFFx.map(__srvCtx.winnerOf).filter(Boolean) as string[];
    if (regFinTeams.length >= 2) {
      const fReg = {
        id: __srvCtx.uid(),
        season: __srvCtx.S(),
        comp: "cup",
        cupPath: "regions_playoff",
        cupStage: "regions_final",
        round: 321,
        label: "Финал Пути регионов (на вылет)",
        date: pickNonRplGameDate(ko(308), __srvCtx.S()),
        time: "19:00",
        home: regFinTeams[0],
        away: regFinTeams[1],
        status: "scheduled",
        hg: null,
        ag: null,
        pos: 0
      };
      __srvCtx.assignReferee(fReg);
      __srvCtx.db.fixtures.push(fReg);
      ensureDualTimes(__srvCtx.S(), false);
      __srvCtx.save("fixtures");
    }
  }

  const refreshedSF = __srvCtx.seasonFx().filter((f) => f.comp === "cup" && f.cupStage === "rpl_playoff_sf");
  const sfDone = refreshedSF.length >= 2 && refreshedSF.every((f) => f.status === "done");
  const regFin = __srvCtx.seasonFx().filter((f) => f.comp === "cup" && f.cupStage === "regions_final");
  const regFinDone = regFin.length >= 1 && regFin.every((f) => f.status === "done");
  const existingSuperFinal = __srvCtx.seasonFx().find((f) => f.comp === "cup" && (f.cupStage === "superfinal" || f.cupPath === "superfinal"));
  if (sfDone && regFinDone && !existingSuperFinal) {
    if (__srvCtx.db.cupState2026) __srvCtx.db.cupState2026.stage = "final";
    const sf1 = refreshedSF.find((f) => Number(f.leg) === 1);
    const sf2 = refreshedSF.find((f) => Number(f.leg) === 2);
    const wRpl = resolveTwoLegCupTie(sf1, sf2).winnerId;
    const wReg = __srvCtx.winnerOf(regFin[0]);
    if (wRpl && wReg) {
      const superfinal = {
        id: __srvCtx.uid(),
        season: __srvCtx.S(),
        comp: "cup",
        cupPath: "superfinal",
        cupStage: "superfinal",
        round: 500,
        label: "\u0421\u0443\u043F\u0435\u0440\u0444\u0438\u043D\u0430\u043B FONBET \u041A\u0443\u0431\u043A\u0430 \u0420\u043E\u0441\u0441\u0438\u0438",
        date: __srvCtx.db.cupState2026?.finalDate || ko(323),
        time: "18:00",
        gameDate: __srvCtx.db.cupState2026?.finalDate || ko(323),
        gameTime: "18:00",
        home: wRpl,
        away: wReg,
        status: "scheduled",
        hg: null,
        ag: null,
        stadium: "\u0411\u0421\u0410 \xAB\u041B\u0443\u0436\u043D\u0438\u043A\u0438\xBB (\u043D\u0435\u0439\u0442\u0440\u0430\u043B\u044C\u043D\u043E\u0435 \u043F\u043E\u043B\u0435, \u0433. \u041C\u043E\u0441\u043A\u0432\u0430)",
        city: "\u041C\u043E\u0441\u043A\u0432\u0430",
        neutralField: true,
        pos: 0
      };
      __srvCtx.assignReferee(superfinal);
      __srvCtx.db.fixtures.push(superfinal);
      if (__srvCtx.db.cupState2026) {
        __srvCtx.db.cupState2026.playoff = __srvCtx.db.cupState2026.playoff || {};
        __srvCtx.db.cupState2026.playoff.superFinal = superfinal;
      }
      __srvCtx.save(["cupState2026", "fixtures"]);
    }
  }
  __srvCtx.db.fixtures.forEach((f) => {
    if (f.comp === "cup" && (f.cupStage === "superfinal" || f.cupPath === "superfinal" || __srvCtx.isFinalMatch(f))) {
      f.stadium = "\u0411\u0421\u0410 \xAB\u041B\u0443\u0436\u043D\u0438\u043A\u0438\xBB (\u043D\u0435\u0439\u0442\u0440\u0430\u043B\u044C\u043D\u043E\u0435 \u043F\u043E\u043B\u0435, \u0433. \u041C\u043E\u0441\u043A\u0432\u0430)";
      f.city = "\u041C\u043E\u0441\u043A\u0432\u0430";
      f.neutralField = true;
    } else if (f.comp === "supercup") {
      f.neutralField = true;
      if (f.season === "2026/27" || String(f.date || "").startsWith("2026")) {
        f.stadium = "\u0421\u0442\u0430\u0434\u0438\u043E\u043D \xAB\u041D\u0438\u0436\u043D\u0438\u0439 \u041D\u043E\u0432\u0433\u043E\u0440\u043E\u0434\xBB (\u043D\u0435\u0439\u0442\u0440\u0430\u043B\u044C\u043D\u043E\u0435 \u043F\u043E\u043B\u0435, \u0433. \u041D\u0438\u0436\u043D\u0438\u0439 \u041D\u043E\u0432\u0433\u043E\u0440\u043E\u0434)";
        f.city = "\u041D\u0438\u0436\u043D\u0438\u0439 \u041D\u043E\u0432\u0433\u043E\u0440\u043E\u0434";
      }
    } else if (__srvCtx.isFinalMatch(f)) {
      f.neutralField = true;
    }
  });
  __srvCtx.save(["fixtures", "cupState2026"]);
}

function realAt(f) {
  const rawD = String(f.realDate || f.date || "2026-11-07").trim();
  const d = /^\d{4}-\d{2}-\d{2}$/.test(rawD) ? rawD : "2026-11-07";
  const rawT = String(f.realTime || f.time || "12:00").trim();
  let t = "12:00:00";
  const m = rawT.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?/);
  if (m) {
    const hh = String(Math.min(23, Math.max(0, Number(m[1])))).padStart(2, "0");
    const mm = String(Math.min(59, Math.max(0, Number(m[2])))).padStart(2, "0");
    const ss = String(Math.min(59, Math.max(0, Number(m[3] || 0)))).padStart(2, "0");
    t = `${hh}:${mm}:${ss}`;
  }
  const dt = /* @__PURE__ */ new Date(`${d}T${t}+03:00`);
  return Number.isFinite(dt.getTime()) ? dt : /* @__PURE__ */ new Date("2026-11-07T12:00:00+03:00");
}

const LINEUP_LOCK_BEFORE_MS = 10 * 60 * 1000;

function isCupRplPath(f) {
  if (!f || f.comp !== "cup") return false;
  if (f.cupPath === "rpl_group" || f.cupPath === "rpl_playoff") return true;
  const stg = String(f.cupStage || "").toLowerCase();
  if (stg.startsWith("rpl_playoff") || stg.startsWith("rpl_")) return true;
  const lbl = String(f.label || "").toLowerCase();
  if (lbl.includes("\u043F\u0443\u0442\u044C \u0440\u043F\u043B") || lbl.includes("\u043F\u0443\u0442\u0438 \u0440\u043F\u043B")) return true;
  if (!f.cupPath && !f.cupStage && Number(f.round) >= 1 && Number(f.round) <= 6) return true;
  return false;
}

function pickNonRplGameDate(preferredDate, targetSeason) {
  const season = targetSeason || __srvCtx.S();
  const rplDates = new Set(
    (__srvCtx.db.fixtures || []).filter((f) => f.season === season && f.comp === "rpl").map((f) => f.gameDate || f.date).filter(Boolean)
  );
  if (!rplDates.has(preferredDate)) return preferredDate;
  for (let delta = 1; delta <= 14; delta++) {
    const plus = __srvCtx.addDays(preferredDate, delta);
    if (!rplDates.has(plus)) return plus;
    const minus = __srvCtx.addDays(preferredDate, -delta);
    if (!rplDates.has(minus)) return minus;
  }
  return preferredDate;
}

function enforceRplCupGameDateSeparation(seasonFixtures) {
  let changed = false;
  const rplDates = new Set(seasonFixtures.filter((f) => f.comp === "rpl").map((f) => f.gameDate || f.date).filter(Boolean));
  const cupRplFx = seasonFixtures.filter((f) => isCupRplPath(f));
  const cupRplDates = new Set(cupRplFx.map((f) => f.gameDate || f.date).filter(Boolean));
  const lockedStatuses = /* @__PURE__ */ new Set(["done", "live", "generating", "queued"]);
  const dateShiftMap = /* @__PURE__ */ new Map();
  for (const f of cupRplFx) {
    const gd = f.gameDate || f.date;
    if (!gd || !rplDates.has(gd)) continue;
    if (lockedStatuses.has(f.status)) continue;
    let target = dateShiftMap.get(gd);
    if (!target) {
      for (let delta = 1; delta <= 14; delta++) {
        const plus = __srvCtx.addDays(gd, delta);
        if (!rplDates.has(plus)) {
          target = plus;
          break;
        }
        const minus = __srvCtx.addDays(gd, -delta);
        if (!rplDates.has(minus)) {
          target = minus;
          break;
        }
      }
      if (target) dateShiftMap.set(gd, target);
    }
    if (target) {
      f.date = target;
      f.gameDate = target;
      changed = true;
    }
  }
  for (const f of seasonFixtures) {
    if (f.comp !== "rpl" || lockedStatuses.has(f.status)) continue;
    const gd = f.gameDate || f.date;
    if (!gd) continue;
    const curCupDates = new Set(seasonFixtures.filter((x) => isCupRplPath(x)).map((x) => x.gameDate || x.date).filter(Boolean));
    if (!curCupDates.has(gd)) continue;
    for (let delta = 1; delta <= 14; delta++) {
      const plus = __srvCtx.addDays(gd, delta);
      if (!curCupDates.has(plus)) {
        f.date = plus;
        f.gameDate = plus;
        changed = true;
        break;
      }
      const minus = __srvCtx.addDays(gd, -delta);
      if (!curCupDates.has(minus)) {
        f.date = minus;
        f.gameDate = minus;
        changed = true;
        break;
      }
    }
  }
  return changed;
}

function mainTourBlockKeyForFx(f) {
  if (!f) return "";
  if (f.comp === "supercup") return "supercup";
  if (f.comp === "rpl") return `rpl_tour_${String(f.round).padStart(2, "0")}`;
  if (f.comp === "fnl") return `fnl_tour_${String(f.round).padStart(2, "0")}`;
  if (isCupRplPath(f)) {
    if (f.cupPath === "rpl_group" || !f.cupPath && Number(f.round) <= 6) {
      return `cup_rpl_grp_r${f.round}`;
    }
    return `cup_rpl_stage_${f.cupStage || "ko"}_r${f.round || f.leg || 1}`;
  }
  if (f.comp === "cup") {
    if (f.cupPath === "regions_qual") {
      return `cup_regions_r${f.qualRound || f.round || "qual"}`;
    }
    return `cup_stage_${f.cupStage || f.round || "other"}`;
  }
  return "";
}

function enforceRplCupRealDateSeparation(seasonFixtures) {
  let changed = false;
  const lockedStatuses = /* @__PURE__ */ new Set(["done", "live", "generating", "queued"]);
  const mainTourComps = /* @__PURE__ */ new Set(["rpl", "cup", "supercup"]);
  const mainFx = seasonFixtures.filter((f) => mainTourComps.has(f.comp));
  const findConflict = () => {
    const byDate = /* @__PURE__ */ new Map();
    for (const f of mainFx) {
      if (!f.realDate) continue;
      const key = mainTourBlockKeyForFx(f);
      if (!key) continue;
      if (!byDate.has(f.realDate)) byDate.set(f.realDate, /* @__PURE__ */ new Map());
      const blkMap = byDate.get(f.realDate);
      if (!blkMap.has(key)) blkMap.set(key, []);
      blkMap.get(key).push(f);
    }
    for (const [d, blkMap] of byDate.entries()) {
      if (blkMap.size < 2) continue;
      const entries = Array.from(blkMap.entries()).map(([key, list]) => ({
        key,
        list,
        locked: list.some((x) => lockedStatuses.has(x.status)),
      }));
      const unlockedEntries = entries.filter((e) => !e.locked);
      if (unlockedEntries.length > 0) {
        return { date: d, entries, unlockedEntries };
      }
    }
    return null;
  };
  let guard = 0;
  let conflict;
  while ((conflict = findConflict()) && guard++ < 400) {
    const occupied = new Set(mainFx.map((f) => f.realDate).filter(Boolean));
    const hasLockedOnDay = conflict.entries.some((e) => e.locked);
    // Keep one block on conflict.date (prefer locked, otherwise Supercup, then RPL, then Cup)
    const priority = (k) => (k === "supercup" ? 0 : k.startsWith("rpl_") ? 1 : 2);
    const ordered = [...conflict.entries].sort((a, b) => (a.locked === b.locked ? priority(a.key) - priority(b.key) : a.locked ? -1 : 1));
    const toMove = hasLockedOnDay ? conflict.unlockedEntries : ordered.slice(1);
    for (const blk of toMove) {
      let nextFree = __srvCtx.addDays(conflict.date, 1);
      while (occupied.has(nextFree)) nextFree = __srvCtx.addDays(nextFree, 1);
      occupied.add(nextFree);
      for (const f of blk.list) {
        if (!lockedStatuses.has(f.status)) {
          f.realDate = nextFree;
          changed = true;
        }
      }
    }
  }
  return changed;
}

function ensureDualTimes(targetSeason, force = false) {
  const season = targetSeason || __srvCtx.S();
  const seasonFixtures = __srvCtx.db.fixtures.filter((f) => f.season === season);
  if (!seasonFixtures.length) return false;
  let changed = false;
  const baseRealStart = __srvCtx.db.settings.realStartDate || (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
  seasonFixtures.forEach((f) => {
    if (!f.gameDate || force) {
      if (f.gameDate !== f.date) changed = true;
      f.gameDate = f.date;
    }
    if (!f.gameTime || force) {
      if (f.gameTime !== f.time) changed = true;
      f.gameTime = f.time;
    }
  });
  if (force && enforceRplCupGameDateSeparation(seasonFixtures)) changed = true;
  const rplCupComps = /* @__PURE__ */ new Set(["rpl", "cup", "supercup"]);
  const hasSupercupInSeason = seasonFixtures.some((f) => f.comp === "supercup");
  const rplAndCupFx = seasonFixtures.filter((f) => rplCupComps.has(f.comp));
  const tourBlocks = /* @__PURE__ */ new Map();
  rplAndCupFx.forEach((f) => {
    const tourKey = mainTourBlockKeyForFx(f);
    if (!tourKey) return;
    if (!tourBlocks.has(tourKey)) {
      tourBlocks.set(tourKey, {
        key: tourKey,
        comp: f.comp,
        isRpl: f.comp === "rpl",
        isCup: f.comp === "cup",
        hasCupRpl: false,
        isLocked: false,
        minGameDate: f.gameDate || f.date,
        fixtures: []
      });
    }
    const b = tourBlocks.get(tourKey);
    b.fixtures.push(f);
    if (isCupRplPath(f)) b.hasCupRpl = true;
    if (f.status === "done" || f.status === "live" || f.status === "generating" || f.status === "queued") {
      b.isLocked = true;
    }
    const gd = f.gameDate || f.date;
    if (gd && gd < b.minGameDate) {
      b.minGameDate = gd;
    }
  });
  const compTieOrder = (k) => (k === "supercup" ? 0 : k.startsWith("rpl_") ? 1 : k.startsWith("cup_") ? 2 : 3);
  const sortedBlocks = Array.from(tourBlocks.values()).sort((a, b) => {
    if (a.comp === "supercup" && b.comp !== "supercup") return -1;
    if (b.comp === "supercup" && a.comp !== "supercup") return 1;
    return a.minGameDate.localeCompare(b.minGameDate) || compTieOrder(a.key) - compTieOrder(b.key) || a.key.localeCompare(b.key);
  });
  const buildTimesForBlock = (block, blockIndex) => {
    const N = block.fixtures.length;
    block.fixtures.sort((a, b) => a.id.localeCompare(b.id));
    const randomTimes = [];
    const nightSlots = ["00:30", "01:00", "01:15", "01:30", "02:00"];
    const rGen = force ? Math.random : __srvCtx.rng(season + "_" + block.key + "_" + blockIndex);
    if (N >= 2) {
      const nightIdx = Math.floor(rGen() * nightSlots.length);
      randomTimes.push(nightSlots[nightIdx]);
    }
    const dayStartMin = 10 * 60;
    const dayEndMin = 22 * 60 + 30;
    const remainingCount = N >= 2 ? N - 1 : N;
    const daySlots = [];
    for (let i = 0; i < remainingCount; i++) {
      const step = (dayEndMin - dayStartMin) / Math.max(1, remainingCount);
      const baseMin = dayStartMin + i * step;
      const jitter = (rGen() - 0.5) * 40;
      let slot = Math.round((baseMin + jitter) / 15) * 15;
      slot = Math.max(dayStartMin, Math.min(dayEndMin, slot));
      daySlots.push(slot);
    }
    daySlots.sort((a, b) => a - b);
    for (let i = 1; i < daySlots.length; i++) {
      if (daySlots[i] <= daySlots[i - 1]) {
        daySlots[i] = daySlots[i - 1] + 30;
      }
    }
    daySlots.forEach((slotMin) => {
      const hh = String(Math.floor(slotMin / 60)).padStart(2, "0");
      const mm = String(slotMin % 60).padStart(2, "0");
      randomTimes.push(`${hh}:${mm}`);
    });
    return randomTimes;
  };
  const validDateRe = /^\d{4}-\d{2}-\d{2}$/;
  const validTimeRe = /^\d{1,2}:\d{2}/;
  const hasMissingReal = rplAndCupFx.some((f) => !validDateRe.test(String(f.realDate || "")) || !validTimeRe.test(String(f.realTime || "")));
  if (force) {
    sortedBlocks.forEach((block, blockIndex) => {
      const realDayDate = __srvCtx.addDays(baseRealStart, blockIndex);
      const randomTimes = buildTimesForBlock(block, blockIndex);
      let motFi = -1;
      if (block.fixtures.length >= 2) {
        motFi = block.fixtures.findIndex((fxItem: any) => __srvCtx.getMatchOfTheTourInfo(fxItem).isMatchOfTheTour);
      }
      if (motFi >= 0 && randomTimes.length >= 2) {
        // Ставим «Матч тура» на прайм-тайм (вечерний слот ~19:00–20:30, не в ночной слот 00:30–02:00)
        const toMin = (hhmm: string) => {
          const [h, m] = String(hhmm || "14:00").split(":").map(Number);
          return (Number.isFinite(h) ? h : 14) * 60 + (Number.isFinite(m) ? m : 0);
        };
        let bestIdx = motFi;
        let bestDist = Infinity;
        randomTimes.forEach((tm, idx) => {
          const min = toMin(tm);
          if (min < 12 * 60) return;
          const dist = Math.abs(min - (19 * 60 + 30));
          if (dist < bestDist) {
            bestDist = dist;
            bestIdx = idx;
          }
        });
        if (bestIdx !== motFi) {
          const tmp = randomTimes[motFi];
          randomTimes[motFi] = randomTimes[bestIdx];
          randomTimes[bestIdx] = tmp;
        }
      }
      block.fixtures.forEach((f, fi) => {
        if (f.realDate !== realDayDate) changed = true;
        f.realDate = realDayDate;
        const rt = randomTimes[fi] || "14:00";
        if (f.realTime !== rt) changed = true;
        f.realTime = rt;
      });
    });
    if (enforceRplCupRealDateSeparation(seasonFixtures)) changed = true;
  } else if (hasMissingReal) {
    let maxExistingDate = "";
    const reservedDates = /* @__PURE__ */ new Set();
    for (const f of rplAndCupFx) {
      if (validDateRe.test(String(f.realDate || ""))) {
        reservedDates.add(f.realDate);
        if (f.realDate > maxExistingDate) maxExistingDate = f.realDate;
      }
    }
    let cursor = baseRealStart;
    if (maxExistingDate) {
      const afterExisting = __srvCtx.addDays(maxExistingDate, 1);
      if (afterExisting > cursor) cursor = afterExisting;
    }
    sortedBlocks.forEach((b, blockIndex) => {
      const missingInBlock = b.fixtures.some((f) => !validDateRe.test(String(f.realDate || "")) || !validTimeRe.test(String(f.realTime || "")));
      if (!missingInBlock) return;
      const randomTimes = buildTimesForBlock(b, blockIndex);
      const existingBlockDate = b.fixtures.find((f) => validDateRe.test(String(f.realDate || "")))?.realDate || "";
      let fallbackDate = existingBlockDate;
      if (!fallbackDate) {
        while (reservedDates.has(cursor)) cursor = __srvCtx.addDays(cursor, 1);
        fallbackDate = cursor;
        reservedDates.add(fallbackDate);
        cursor = __srvCtx.addDays(cursor, 1);
      }
      b.fixtures.forEach((f, fi) => {
        if (!validDateRe.test(String(f.realDate || ""))) {
          f.realDate = fallbackDate;
          changed = true;
        }
        if (!validTimeRe.test(String(f.realTime || ""))) {
          f.realTime = randomTimes[fi] || (b.comp === "supercup" ? "19:00" : "14:00");
          changed = true;
        }
      });
    });
  }

  // FNL track: runs in parallel with RPL/Cup (1 FNL round per day), strictly AFTER Supercup
  const supercupDates = new Set(
    seasonFixtures.filter((f) => f.comp === "supercup" && validDateRe.test(String(f.realDate || ""))).map((f) => f.realDate)
  );
  const maxSupercupDate = Array.from(supercupDates).sort().pop() || "";
  const fnlFx = seasonFixtures.filter((f) => f.comp === "fnl");
  if (fnlFx.length) {
    const fnlBlocksMap = /* @__PURE__ */ new Map();
    fnlFx.forEach((f) => {
      const key = mainTourBlockKeyForFx(f);
      if (!fnlBlocksMap.has(key)) {
        fnlBlocksMap.set(key, {
          key,
          comp: "fnl",
          round: Number(f.round) || 1,
          isLocked: false,
          minGameDate: f.gameDate || f.date,
          fixtures: []
        });
      }
      const b = fnlBlocksMap.get(key);
      b.fixtures.push(f);
      if (f.status === "done" || f.status === "live" || f.status === "generating" || f.status === "queued") {
        b.isLocked = true;
      }
      const gd = f.gameDate || f.date;
      if (gd && gd < b.minGameDate) b.minGameDate = gd;
    });
    const sortedFnlBlocks = Array.from(fnlBlocksMap.values()).sort(
      (a, b) => a.minGameDate.localeCompare(b.minGameDate) || a.round - b.round || a.key.localeCompare(b.key)
    );
    const fnlHasMissing = fnlFx.some((f) => !validDateRe.test(String(f.realDate || "")) || !validTimeRe.test(String(f.realTime || "")));
    const fnlStartDay = hasSupercupInSeason
      ? (maxSupercupDate ? __srvCtx.addDays(maxSupercupDate, 1) : __srvCtx.addDays(baseRealStart, 1))
      : baseRealStart;
    if (force) {
      sortedFnlBlocks.forEach((block, bi) => {
        const rd = __srvCtx.addDays(fnlStartDay, bi);
        const randomTimes = buildTimesForBlock(block, bi);
        block.fixtures.forEach((f, fi) => {
          if (f.realDate !== rd) { f.realDate = rd; changed = true; }
          const rt = randomTimes[fi] || "14:00";
          if (f.realTime !== rt) { f.realTime = rt; changed = true; }
        });
      });
    } else if (fnlHasMissing) {
      const fnlReserved = new Set(supercupDates);
      let maxFnlExisting = maxSupercupDate || "";
      for (const f of fnlFx) {
        if (validDateRe.test(String(f.realDate || ""))) {
          fnlReserved.add(f.realDate);
          if (f.realDate > maxFnlExisting) maxFnlExisting = f.realDate;
        }
      }
      let fnlCursor = fnlStartDay;
      if (maxFnlExisting) {
        const afterExisting = __srvCtx.addDays(maxFnlExisting, 1);
        if (afterExisting > fnlCursor) fnlCursor = afterExisting;
      }
      sortedFnlBlocks.forEach((block, bi) => {
        const missingInBlock = block.fixtures.some((f) => !validDateRe.test(String(f.realDate || "")) || !validTimeRe.test(String(f.realTime || "")));
        if (!missingInBlock) return;
        const randomTimes = buildTimesForBlock(block, bi);
        const existingRd = block.fixtures.find((f) => validDateRe.test(String(f.realDate || "")))?.realDate || "";
        let fallbackRd = existingRd;
        if (!fallbackRd) {
          while (fnlReserved.has(fnlCursor)) fnlCursor = __srvCtx.addDays(fnlCursor, 1);
          fallbackRd = fnlCursor;
          fnlReserved.add(fallbackRd);
          fnlCursor = __srvCtx.addDays(fnlCursor, 1);
        }
        block.fixtures.forEach((f, fi) => {
          if (!validDateRe.test(String(f.realDate || ""))) { f.realDate = fallbackRd; changed = true; }
          if (!validTimeRe.test(String(f.realTime || ""))) { f.realTime = randomTimes[fi] || "14:00"; changed = true; }
        });
      });
    }
  }

  // Other leagues (2LA, 2LB, Media) also start strictly after Supercup when Supercup exists
  const lowerStartBase = hasSupercupInSeason
    ? (maxSupercupDate ? __srvCtx.addDays(maxSupercupDate, 1) : __srvCtx.addDays(baseRealStart, 1))
    : baseRealStart;
  const lowerFx = seasonFixtures.filter((f) => !rplCupComps.has(f.comp) && f.comp !== "fnl" && f.comp !== "national" && f.comp !== "national_u21");
  lowerFx.forEach((f) => {
    const rnd = Number(f.round) || 1;
    if (!validDateRe.test(String(f.realDate || "")) || (force && f.comp !== __srvCtx.FRIENDLY_COMP)) {
      const rd = __srvCtx.addDays(lowerStartBase, rnd - 1);
      if (f.realDate !== rd) changed = true;
      f.realDate = rd;
    }
    if (!validTimeRe.test(String(f.realTime || "")) || (force && f.comp !== __srvCtx.FRIENDLY_COMP)) {
      const rt = f.time || "14:00";
      if (f.realTime !== rt) changed = true;
      f.realTime = rt;
    }
  });
  if (season === __srvCtx.S() && !__srvCtx.db.settings.rplFnlParallelV1) {
    __srvCtx.db.settings.rplFnlParallelV1 = true;
    changed = true;
  }
  return changed;
}
}
