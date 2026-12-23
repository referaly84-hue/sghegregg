// Roles, positions, formation slots, autoPick, tactic presets, fatigue & AI match context/prompts
// Extracted from server.ts (31 top-level statements).

import { AWAY_LOGISTICS_EVAL_GUIDE, ensureFixtureLogisticsAiImpact, getAwayLogisticsMatchImpact } from "./server_away_logistics.ts";
import { getPlayerCampMatchBonus } from "./server_camps_tournaments.ts";
import { buildMatchBonusImpact } from "./server_match_bonuses.ts";
import { buildStadiumMatchImpact } from "./server_stadium_activities.ts";
import { buildTeamMatchPsychologyImpact } from "./server_club_drama.ts";
import { buildCommentatorPromptBlock, buildDisciplinaryProfile, buildMatchFacts, buildRefereeControversyPlan, pubCommentatorBooth, resolveMatchCommentatorBooth } from "./src/broadcast_engine.ts";
import type { ServerContext } from "./server_types.ts";

function clampStaffNum(v: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, Number.isFinite(v) ? v : lo));
}

function hashStaffName(str: string) {
  let h = 2166136261;
  const s = String(str || "");
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function classifyStaffDomains(member: any, roleMeta?: any) {
  const role = String(member?.role || "").trim().toLowerCase();
  const txt = `${member?.roleTitle || roleMeta?.title || ""} ${roleMeta?.desc || ""} ${member?.specialty || ""} ${member?.bio || ""} ${member?.brief || ""} ${member?.style || ""} ${member?.styleTitle || ""} ${member?.styleDesc || ""}`.toLowerCase();
  const w: Record<string, number> = {
    head: 0,
    tactic: 0,
    gk: 0,
    recovery: 0,
    medical: 0,
    setPieces: 0,
    att: 0,
    def: 0,
    poss: 0,
    tempo: 0,
    scout: 0,
    mental: 0
  };
  let knownStandard = true;
  if (role === "head") {
    w.head += 1.0; w.tactic += 0.7; w.att += 0.2; w.def += 0.2; w.poss += 0.4; w.recovery += 0.1;
  } else if (role === "assistant") {
    w.tactic += 0.85; w.def += 0.25; w.att += 0.2; w.poss += 0.25; w.recovery += 0.1;
  } else if (role === "gk") {
    w.gk += 1.0; w.def += 0.75;
  } else if (role === "fitness") {
    w.recovery += 1.0; w.tempo += 0.8; w.def += 0.15;
  } else if (role === "doctor") {
    w.recovery += 0.95; w.medical += 1.0; w.def += 0.1;
  } else if (role === "set_pieces") {
    w.setPieces += 1.0; w.att += 0.55; w.def += 0.4;
  } else if (role === "attack") {
    w.att += 1.0; w.tempo += 0.25;
  } else if (role === "analyst") {
    w.tactic += 0.8; w.poss += 0.75; w.def += 0.35; w.att += 0.25;
  } else if (role === "scout") {
    w.scout += 0.85; w.tactic += 0.45; w.att += 0.2; w.def += 0.2;
  } else {
    knownStandard = false;
  }

  let matchedKeyword = false;
  if (/(физ|вынослив|кондиц|скорост|бег|реабил|физио|масс|восстанов|нутриц|диет|травм|врач|медик|доктор)/.test(txt)) {
    w.recovery += knownStandard ? 0.15 : 0.72;
    w.medical += knownStandard ? 0.1 : 0.55;
    w.tempo += knownStandard ? 0.1 : 0.35;
    matchedKeyword = true;
  }
  if (/(вратар|голкипер|сейв|реакц)/.test(txt)) {
    w.gk += knownStandard ? 0.15 : 0.85;
    w.def += knownStandard ? 0.1 : 0.6;
    matchedKeyword = true;
  }
  if (/(стандарт|углов|штрафн|аут|пенальт)/.test(txt)) {
    w.setPieces += knownStandard ? 0.2 : 0.85;
    w.att += knownStandard ? 0.1 : 0.45;
    w.def += knownStandard ? 0.08 : 0.35;
    matchedKeyword = true;
  }
  if (/(атак|напад|форвард|удар|завершен|гол|креатив|финт|реализац|вскрыт|инсайд)/.test(txt)) {
    w.att += knownStandard ? 0.18 : 0.85;
    w.tempo += knownStandard ? 0.08 : 0.25;
    matchedKeyword = true;
  }
  if (/(оборон|защит|прессинг|компактн|перехват|подстрахов|блок|отбор)/.test(txt)) {
    w.def += knownStandard ? 0.18 : 0.78;
    w.tactic += knownStandard ? 0.1 : 0.35;
    matchedKeyword = true;
  }
  if (/(аналит|видео|xg|статист|данные|разбор|соперник|тактик|методол|контроль мяч|комбинац)/.test(txt)) {
    w.tactic += knownStandard ? 0.15 : 0.75;
    w.poss += knownStandard ? 0.15 : 0.6;
    matchedKeyword = true;
  }
  if (/(психолог|ментал|мотивац|атмосфер|лидер|сплоч|раздевал|коммуникац)/.test(txt)) {
    w.mental += knownStandard ? 0.2 : 0.85;
    w.tactic += knownStandard ? 0.08 : 0.35;
    w.recovery += knownStandard ? 0.05 : 0.2;
    matchedKeyword = true;
  }
  if (/(скаут|селекц|поиск|талант|молод)/.test(txt)) {
    w.scout += knownStandard ? 0.15 : 0.75;
    w.tactic += knownStandard ? 0.08 : 0.3;
    matchedKeyword = true;
  }
  if (!knownStandard && !matchedKeyword) {
    w.tactic += 0.55;
    w.poss += 0.3;
    w.mental += 0.35;
  }
  return w;
}

export function scoreStaffSpecialist(member: any, opts?: { roleMeta?: any; bannedNames?: Set<string> }) {
  const role = String(member?.role || (member ? "head" : "")).trim() || "head";
  const name = String(member?.name || "").trim();
  const isVacant = !member || !name || String(member?.id || "").startsWith("none_");
  if (isVacant) {
    return {
      occupied: false,
      role,
      roleTitle: member?.roleTitle || opts?.roleMeta?.title || role,
      name: name || "Не назначен",
      reputation: 0,
      quality: 0,
      recoveryQuality: 0,
      effRating: 0,
      isBanned: false,
      domains: classifyStaffDomains(null),
      focusLabels: [] as string[]
    };
  }
  const bioStr = String(member.bio || member.styleDesc || "").trim();
  const specStr = String(member.specialty || "").trim();
  const briefStr = String(member.brief || "").trim();
  const explicitRep = Number(member.reputation || 0);
  const nameJitter = (hashStaffName(name + "|" + role) % 7) - 3; // -3..+3 deterministic personal variance
  let rep = explicitRep > 0
    ? clampStaffNum(explicitRep, 25, 99)
    : (member.pending ? 55 : 64)
      + (member.verified ? 6 : 0)
      + (bioStr.length >= 25 ? 5 : 0)
      + (specStr.length >= 12 ? 4 : 0)
      + (briefStr.length >= 10 ? 3 : 0)
      + nameJitter;
  rep = clampStaffNum(Math.round(rep), 35, 99);

  const repFactor = clampStaffNum((rep - 45) / 50, 0, 1.08);
  let depthBonus = 0;
  if (member.verified || (!member.pending && (bioStr.length >= 15 || specStr.length >= 10))) depthBonus += 0.07;
  if (specStr.length >= 10) depthBonus += 0.04;
  if (bioStr.length >= 25) depthBonus += 0.05;
  if (briefStr.length >= 8) depthBonus += 0.04;
  if (member.pending) depthBonus -= 0.08;

  const ageN = Number(member.age || 0);
  const expBonus = ageN >= 40 && ageN <= 68 ? 0.05 : ageN >= 33 ? 0.02 : ageN > 0 && ageN < 29 ? -0.03 : 0;

  const isBanned = !!(opts?.bannedNames && opts.bannedNames.has(name.toLowerCase()));
  const baseQuality = clampStaffNum(0.32 + repFactor * 0.72 + depthBonus + expBonus, 0.25, 1.38);
  const quality = +(baseQuality * (isBanned ? 0.45 : 1.0)).toFixed(3);
  const recoveryQuality = +(baseQuality * (isBanned ? 0.75 : 1.0)).toFixed(3);
  const effRating = Math.round(clampStaffNum(38 + baseQuality * 43, 35, 99));
  const domains = classifyStaffDomains({ ...member, role }, opts?.roleMeta);

  const focusLabels: string[] = [];
  if (domains.gk >= 0.6) focusLabels.push("вратари");
  if (domains.recovery >= 0.5 || domains.medical >= 0.5) focusLabels.push("физика/восстановление");
  if (domains.setPieces >= 0.5) focusLabels.push("стандарты");
  if (domains.att >= 0.5) focusLabels.push("атака");
  if (domains.def >= 0.5) focusLabels.push("оборона");
  if (domains.tactic >= 0.5 || domains.poss >= 0.5) focusLabels.push("тактика/аналитика");
  if (domains.mental >= 0.5) focusLabels.push("психология");
  if (domains.scout >= 0.5) focusLabels.push("скаутинг");

  return {
    occupied: true,
    role,
    roleTitle: member.roleTitle || opts?.roleMeta?.title || role,
    name,
    reputation: rep,
    quality,
    recoveryQuality,
    effRating,
    isBanned,
    domains,
    focusLabels
  };
}

export function computeStaffTeamImpact(
  input: any,
  opts?: { db?: any; coach?: any; staff?: any[]; bannedNames?: any; customRoles?: any[]; roleMetaMap?: Record<string, any> }
) {
  const dbRef = opts?.db;
  const tid = typeof input === "string" ? input : null;
  const rawCoach = opts?.coach !== undefined
    ? opts.coach
    : (tid ? null : input?.coach);
  const rawStaffList: any[] = Array.isArray(opts?.staff)
    ? opts.staff
    : Array.isArray(input?.staff)
      ? input.staff
      : (tid && Array.isArray(dbRef?.staff) ? dbRef.staff.filter((s: any) => s && s.teamId === tid) : []);

  const banSet = new Set<string>();
  const addBans = (src: any) => {
    if (!src) return;
    if (src instanceof Set) {
      for (const x of src) banSet.add(String(x).toLowerCase());
    } else if (Array.isArray(src)) {
      for (const b of src) {
        const nm = typeof b === "string" ? b.split("(")[0].trim() : String(b?.name || "").trim();
        if (nm) banSet.add(nm.toLowerCase());
      }
    }
  };
  addBans(opts?.bannedNames);
  if (input && typeof input === "object" && input.bannedNames) addBans(input.bannedNames);

  const customRoles = Array.isArray(opts?.customRoles)
    ? opts.customRoles
    : (tid && Array.isArray(dbRef?.staffRoles) ? dbRef.staffRoles.filter((r: any) => r && r.teamId === tid) : []);
  const customMetaByRole = new Map<string, any>(customRoles.map((r: any) => [String(r.id), r]));

  const members: any[] = [];
  const staffHead = rawStaffList.find((s) => s && s.role === "head");
  if (rawCoach && rawCoach.name && !String(rawCoach.id || "").startsWith("none_")) {
    const mergedHead = {
      ...(staffHead || {}),
      ...rawCoach,
      role: "head",
      roleTitle: staffHead?.roleTitle || "Главный тренер",
      reputation: Number(rawCoach.reputation || staffHead?.reputation || 0),
      bio: rawCoach.styleDesc || staffHead?.bio || "",
      specialty: staffHead?.specialty || rawCoach.styleTitle || rawCoach.tactic || "",
      brief: staffHead?.brief || ""
    };
    members.push(mergedHead);
  } else if (staffHead) {
    members.push(staffHead);
  }
  for (const m of rawStaffList) {
    if (!m || m.role === "head") continue;
    members.push(m);
  }

  const headVacant = Boolean(
    (!rawCoach || !rawCoach.name || String(rawCoach.id || "").startsWith("none_")) && !staffHead
  );

  const scored = members.map((m) =>
    scoreStaffSpecialist(m, {
      roleMeta: opts?.roleMetaMap?.[m.role] || customMetaByRole.get(String(m.role)),
      bannedNames: banSet
    })
  ).filter((x) => x.occupied);

  let rawRec = 0;
  let rawPower = headVacant ? -0.25 : 0;
  let rawAtt = 0;
  let rawDef = 0;
  let rawPoss = 0;
  let rawTempo = 0;

  let customCount = 0;
  let hasHead = false;
  let headRating = 0;
  let headBanned = false;

  for (const sp of scored) {
    const d = sp.domains;
    const q = sp.quality;
    const rq = sp.recoveryQuality;
    const isStandard = ["head", "assistant", "gk", "fitness", "doctor", "set_pieces", "attack", "analyst", "scout"].includes(sp.role);
    const dim = isStandard ? 1.0 : (1 / Math.sqrt(++customCount));

    if (sp.role === "head") {
      hasHead = true;
      headRating = sp.effRating;
      headBanned = sp.isBanned;
      rawPower += (q - 0.35) * 0.68;
      rawAtt += d.att * q * 0.12;
      rawDef += d.def * q * 0.12;
      rawPoss += d.poss * q * 1.15;
      rawTempo += q * 0.012;
      rawRec += d.recovery * rq * 0.18;
    } else if (sp.role === "fitness") {
      rawRec += rq * 0.92;
      rawTempo += q * 0.025;
      rawDef += q * 0.05;
      rawPower += q * 0.06;
    } else if (sp.role === "doctor") {
      rawRec += rq * 0.85;
      rawDef += q * 0.04;
      rawPower += q * 0.05;
    } else if (sp.role === "gk") {
      rawDef += q * 0.15;
      rawPower += q * 0.08;
    } else if (sp.role === "attack") {
      rawAtt += q * 0.16;
      rawTempo += q * 0.012;
      rawPower += q * 0.08;
    } else if (sp.role === "set_pieces") {
      rawAtt += q * 0.11;
      rawDef += q * 0.09;
      rawPower += q * 0.07;
    } else if (sp.role === "analyst") {
      rawPower += q * 0.13;
      rawPoss += q * 0.95;
      rawDef += q * 0.08;
      rawAtt += q * 0.05;
    } else if (sp.role === "assistant") {
      rawPower += q * (headBanned ? 0.18 : 0.11);
      rawDef += q * 0.07;
      rawAtt += q * 0.05;
      rawPoss += q * 0.45;
      rawRec += d.recovery * rq * 0.15;
    } else if (sp.role === "scout") {
      rawPower += q * 0.10;
      rawDef += q * 0.04;
      rawAtt += q * 0.04;
    } else {
      // Custom role (c_*) or specialist role — dynamic weighted impact across domains!
      rawRec += (d.recovery * 0.48 + d.medical * 0.25) * rq * dim;
      rawPower += (d.tactic * 0.10 + d.mental * 0.11 + d.scout * 0.08 + 0.04) * q * dim;
      rawAtt += (d.att * 0.12 + d.setPieces * 0.09) * q * dim;
      rawDef += (d.def * 0.12 + d.gk * 0.12 + d.setPieces * 0.07) * q * dim;
      rawPoss += (d.poss * 0.8 + d.tactic * 0.35) * q * dim;
      rawTempo += (d.tempo * 0.018 + d.att * 0.008) * q * dim;
    }
  }

  const recoveryPerDayBonus = +clampStaffNum(rawRec, 0, 2.85).toFixed(2);
  const powerMod = +clampStaffNum(rawPower, -0.35, 1.35).toFixed(3);
  const attMod = +clampStaffNum(rawAtt, -0.05, 0.42).toFixed(3);
  const defMod = +clampStaffNum(rawDef, -0.05, 0.42).toFixed(3);
  const possMod = +clampStaffNum(rawPoss, -1.0, 3.8).toFixed(2);
  const tempoMod = +clampStaffNum(rawTempo, -0.02, 0.07).toFixed(3);

  const avgRating = scored.length
    ? Math.round(scored.reduce((s, x) => s + x.effRating, 0) / scored.length)
    : 0;

  const summaryParts: string[] = [];
  if (headVacant || !hasHead) summaryParts.push("главный тренер не назначен (просадка управляемости)");
  else summaryParts.push(`главный тренер: уровень ${headRating}/100${headBanned ? " [ДИСКВАЛИФИКАЦИЯ]" : ""}`);
  if (scored.length) summaryParts.push(`штаб ${scored.length} спец. (ср. уровень ${avgRating}/100)`);
  if (recoveryPerDayBonus > 0.15) summaryParts.push(`восстановление +${recoveryPerDayBonus}/дн.`);
  if (attMod >= 0.12) summaryParts.push(`акцент на атаку/стандарты (+${Math.round(attMod * 100)}%)`);
  if (defMod >= 0.12) summaryParts.push(`организация обороны/вратарей (+${Math.round(defMod * 100)}%)`);
  if (possMod >= 0.8) summaryParts.push(`контроль игры и разбор соперника (+${possMod.toFixed(1)}% владения)`);

  return {
    staffCount: scored.length,
    headVacant,
    headRating,
    avgRating,
    recoveryPerDayBonus,
    powerMod,
    attMod,
    defMod,
    possMod,
    tempoMod,
    roleDetails: scored,
    summaryLine: summaryParts.join("; ")
  };
}

export function registerTacticsFatigueModule(__srvCtx: ServerContext) {
  Object.defineProperties(__srvCtx, {
    CANON_POSES: { enumerable: true, configurable: true, get: () => CANON_POSES },
    areExplicitSlotsCorrupted: { enumerable: true, configurable: true, get: () => areExplicitSlotsCorrupted },
    autoPick: { enumerable: true, configurable: true, get: () => autoPick },
    buildClubTacticPresets: { enumerable: true, configurable: true, get: () => buildClubTacticPresets },
    buildCtx: { enumerable: true, configurable: true, get: () => buildCtx },
    buildOutfieldLineSlots: { enumerable: true, configurable: true, get: () => buildOutfieldLineSlots },
    buildUser: { enumerable: true, configurable: true, get: () => buildUser },
    cardLine: { enumerable: true, configurable: true, get: () => cardLine },
    classifyStaffDomains: { enumerable: true, configurable: true, get: () => classifyStaffDomains },
    computePlayerFatigue: { enumerable: true, configurable: true, get: () => computePlayerFatigue },
    computeStaffTeamImpact: { enumerable: true, configurable: true, get: () => computeStaffTeamImpact },
    evaluateSinglePositionFit: { enumerable: true, configurable: true, get: () => evaluateSinglePositionFit },
    fatText: { enumerable: true, configurable: true, get: () => fatText },
    lineText: { enumerable: true, configurable: true, get: () => lineText },
    lineupKey: { enumerable: true, configurable: true, get: () => lineupKey },
    motivText: { enumerable: true, configurable: true, get: () => motivText },
    normPosCode: { enumerable: true, configurable: true, get: () => normPosCode },
    normalizeAltPositions: { enumerable: true, configurable: true, get: () => normalizeAltPositions },
    normalizeRoles: { enumerable: true, configurable: true, get: () => normalizeRoles },
    playerPosLabel: { enumerable: true, configurable: true, get: () => playerPosLabel },
    playerPositions: { enumerable: true, configurable: true, get: () => playerPositions },
    recordTacticSnapshot: { enumerable: true, configurable: true, get: () => recordTacticSnapshot },
    sanitizeTacticalTextForSim: { enumerable: true, configurable: true, get: () => sanitizeTacticalTextForSim },
    scoreStaffSpecialist: { enumerable: true, configurable: true, get: () => scoreStaffSpecialist },
    sideDisplayName: { enumerable: true, configurable: true, get: () => sideDisplayName },
  });

function normalizeRoles(raw: any, validIds?: Set<string>) {
  const out: Record<string, string> = {};
  if (!raw || typeof raw !== "object") return out;
  for (const k of __srvCtx.ROLE_KEYS) {
    const v = String(raw[k] || "").trim();
    if (!v) continue;
    if (validIds && !validIds.has(v)) continue;
    out[k] = v;
  }
  return out;
}

var CANON_POSES = ["\u0412\u0420", "\u0426\u0417", "\u041B\u0417", "\u041F\u0417", "\u041E\u041F", "\u0426\u041F", "\u0410\u041F", "\u041B\u041F", "\u041F\u041F", "\u041B\u0412", "\u041F\u0412", "\u0426\u0424"];

function normPosCode(pos: string) {
  const p = String(pos || "").trim().toUpperCase();
  if (p === "ЗАЩ") return "ЦЗ";
  if (p === "НАП") return "ЦФ";
  return p || "ЦП";
}

function normalizeAltPositions(raw: any, primaryPos?: string): string[] {
  const prim = primaryPos ? normPosCode(primaryPos) : "";
  const arr = Array.isArray(raw)
    ? raw
    : (typeof raw === "string" ? raw.split(/[,;/|\s]+/) : []);
  const out: string[] = [];
  const seen = new Set<string>();
  if (prim) seen.add(prim);
  for (const item of arr) {
    const code = normPosCode(String(item || ""));
    if (!code || !CANON_POSES.includes(code) || seen.has(code)) continue;
    seen.add(code);
    out.push(code);
    if (out.length >= 2) break;
  }
  return out;
}

function playerPositions(pOrPos: any): string[] {
  if (!pOrPos) return ["\u0426\u041F"];
  if (typeof pOrPos === "string") {
    const c = normPosCode(pOrPos);
    return [CANON_POSES.includes(c) ? c : "\u0426\u041F"];
  }
  if (Array.isArray(pOrPos)) {
    const out: string[] = [];
    const seen = new Set<string>();
    for (const item of pOrPos) {
      const c = normPosCode(String(item || ""));
      if (CANON_POSES.includes(c) && !seen.has(c)) {
        seen.add(c);
        out.push(c);
        if (out.length >= 3) break;
      }
    }
    return out.length ? out : ["\u0426\u041F"];
  }
  const prim = normPosCode(pOrPos.pos || "\u0426\u041F");
  return [prim, ...normalizeAltPositions(pOrPos.altPositions, prim)];
}

function playerPosLabel(p: any): string {
  return playerPositions(p).join(" / ");
}

function buildOutfieldLineSlots(count: number, lineIdx: number, totalLines: number): string[] {
  if (count <= 0) return [];
  if (totalLines === 1) {
    if (count === 1) return ["ЦФ"];
    if (count === 2) return ["ЦЗ", "ЦФ"];
    if (count === 3) return ["ЦЗ", "ЦП", "ЦФ"];
    const slots: string[] = [];
    const defCnt = Math.max(1, Math.round(count * 0.35));
    const fwdCnt = Math.max(1, Math.round(count * 0.25));
    const midCnt = Math.max(0, count - defCnt - fwdCnt);
    slots.push(...buildOutfieldLineSlots(defCnt, 0, 3));
    slots.push(...buildOutfieldLineSlots(midCnt, 1, 3));
    slots.push(...buildOutfieldLineSlots(fwdCnt, 2, 3));
    return slots.slice(0, count);
  }
  if (lineIdx === 0) {
    if (count === 1) return ["ЦЗ"];
    if (count === 2) return ["ЦЗ", "ЦЗ"];
    if (count === 3) return ["ЦЗ", "ЦЗ", "ЦЗ"];
    if (count === 4) return ["ЛЗ", "ЦЗ", "ЦЗ", "ПЗ"];
    if (count === 5) return ["ЛЗ", "ЦЗ", "ЦЗ", "ЦЗ", "ПЗ"];
    return ["ЛЗ", ...Array(count - 2).fill("ЦЗ"), "ПЗ"];
  }
  if (lineIdx === totalLines - 1) {
    if (count === 1) return ["ЦФ"];
    if (count === 2) return ["ЦФ", "ЦФ"];
    if (count === 3) return ["ЛВ", "ЦФ", "ПВ"];
    if (count === 4) return ["ЛВ", "ЦФ", "ЦФ", "ПВ"];
    return ["ЛВ", ...Array(count - 2).fill("ЦФ"), "ПВ"];
  }
  if (totalLines === 3) {
    if (count === 1) return ["ЦП"];
    if (count === 2) return ["ЦП", "ЦП"];
    if (count === 3) return ["ОП", "ЦП", "АП"];
    if (count === 4) return ["ЛП", "ЦП", "ЦП", "ПП"];
    if (count === 5) return ["ЛП", "ОП", "ЦП", "АП", "ПП"];
    return ["ЛП", "ОП", ...Array(count - 4).fill("ЦП"), "АП", "ПП"];
  }
  if (lineIdx === 1) {
    if (count === 1) return ["ОП"];
    if (count === 2) return ["ОП", "ОП"];
    if (count === 3) return ["ЦП", "ОП", "ЦП"];
    if (count === 4) return ["ЛП", "ЦП", "ЦП", "ПП"];
    return ["ЛП", "ОП", ...Array(count - 4).fill("ЦП"), "ОП", "ПП"];
  }
  if (lineIdx === totalLines - 2) {
    if (count === 1) return ["АП"];
    if (count === 2) return ["АП", "АП"];
    if (count === 3) return ["ЛВ", "АП", "ПВ"];
    if (count === 4) return ["ЛП", "ЦП", "АП", "ПП"];
    return ["ЛП", "ЦП", "АП", ...Array(count - 4).fill("ЦП"), "ПП"];
  }
  if (count === 1) return ["ЦП"];
  if (count === 2) return ["ЦП", "ЦП"];
  if (count === 3) return ["ЛП", "ЦП", "ПП"];
  if (count === 4) return ["ЛП", "ЦП", "ЦП", "ПП"];
  return ["ЛП", ...Array(count - 2).fill("ЦП"), "ПП"];
}

var SLOT_RU_NAME: Record<string, string> = {
  "ВР": "вратаря",
  "ЦЗ": "центрального защитника",
  "ЛЗ": "левого защитника",
  "ПЗ": "правого защитника",
  "ОП": "опорного полузащитника",
  "ЦП": "центрального полузащитника",
  "АП": "атакующего полузащитника",
  "ЛП": "левого полузащитника",
  "ПП": "правого полузащитника",
  "ЛВ": "левого вингера",
  "ПВ": "правого вингера",
  "ЦФ": "центрального нападающего"
};

function evaluateSinglePositionFit(naturalPos: string, slotPos: string) {
  const nat = normPosCode(naturalPos);
  const slot = normPosCode(slotPos);
  if (nat === slot) {
    return { cost: 0, severity: "exact", label: "на родной позиции", note: "" };
  }
  // Базовая защита от абсурда №1: вратарь в поле / полевой в ворота
  if (nat === "ВР" || slot === "ВР") {
    return {
      cost: 50,
      severity: "critical",
      label: "критическая перестановка",
      note: `КРИТИЧЕСКАЯ перестановка: номинальный ${nat} играет на позиции ${slot} (${SLOT_RU_NAME[slot] || slot}) — вратарь в поле или полевой в воротах`
    };
  }
  // Базовая защита от абсурда №2: чистый ЦЗ на острие или чистый ЦФ в центре защиты
  if (nat === "ЦЗ" && slot === "ЦФ") {
    return {
      cost: 12,
      severity: "forced",
      label: "нетипичная роль (ЦЗ на острие)",
      note: `предупреждение: номинальный ЦЗ поставлен на острие атаки (ЦФ) — проверь, подходит ли его профиль (рост, игра головой, техника, статистика) под эту роль`
    };
  }
  if (nat === "ЦФ" && slot === "ЦЗ") {
    return {
      cost: 12,
      severity: "forced",
      label: "нетипичная роль (ЦФ в центре защиты)",
      note: `предупреждение: номинальный ЦФ поставлен в центр защиты (ЦЗ) — проверь по профилю, есть ли навыки отбора и опеки`
    };
  }
  // Смежные/близкие роли: низкая стоимость авто-подбора, оценка эффективности остаётся за профилем игрока
  if ((nat === "ЛВ" && slot === "ЛП") || (nat === "ЛП" && slot === "ЛВ") || (nat === "ПВ" && slot === "ПП") || (nat === "ПП" && slot === "ПВ")) {
    return {
      cost: 1,
      severity: "minor",
      label: "привычный фланг",
      note: `роль на том же фланге: номинальный ${nat} играет ${slot} (оцени по профилю и рабочей ноге)`
    };
  }
  if ((nat === "ЛЗ" && slot === "ЛП") || (nat === "ПЗ" && slot === "ПП") || (nat === "ЛП" && slot === "ЛЗ") || (nat === "ПП" && slot === "ПЗ")) {
    return {
      cost: 1.5,
      severity: "minor",
      label: "смежная фланговая роль",
      note: `фланговая роль на своём краю: номинальный ${nat} играет ${slot} (оцени по скорости, технике и рабочей ноге)`
    };
  }
  if ((nat === "ЛЗ" && slot === "ЦЗ") || (nat === "ПЗ" && slot === "ЦЗ") || (nat === "ЦЗ" && (slot === "ЛЗ" || slot === "ПЗ"))) {
    return {
      cost: 2,
      severity: "minor",
      label: "смежная роль в линии обороны",
      note: `смежная роль в обороне: номинальный ${nat} играет ${slot} (оцени по профилю: скорость, пас, отбор)`
    };
  }
  if ((nat === "ЛЗ" && slot === "ПЗ") || (nat === "ПЗ" && slot === "ЛЗ")) {
    return {
      cost: 2.5,
      severity: "minor",
      label: "противоположный фланг обороны",
      note: `фланговая роль в обороне: номинальный ${nat} играет ${slot} (оцени по скорости, технике и рабочей ноге)`
    };
  }
  if ((nat === "ОП" && slot === "ЦП") || (nat === "ЦП" && (slot === "ОП" || slot === "АП")) || (nat === "АП" && slot === "ЦП")) {
    return {
      cost: 2,
      severity: "minor",
      label: "смежная роль в центре поля",
      note: `смежная роль в центре: номинальный ${nat} играет ${slot} (оцени по профилю: пас, отбор, видение поля)`
    };
  }
  if ((nat === "ЛВ" && (slot === "ПВ" || slot === "ЦФ" || slot === "АП")) || (nat === "ПВ" && (slot === "ЛВ" || slot === "ЦФ" || slot === "АП")) || (nat === "АП" && (slot === "ЛВ" || slot === "ПВ" || slot === "ЦФ")) || (nat === "ЦФ" && (slot === "ЛВ" || slot === "ПВ" || slot === "АП"))) {
    return {
      cost: 2,
      severity: "minor",
      label: "смежная атакующая роль",
      note: `смежная атакующая роль: номинальный ${nat} играет ${slot} (оцени по профилю и рабочей ноге — смещение в центр/под удар или фланг)`
    };
  }
  if ((nat === "ЛП" && (slot === "ЦП" || slot === "ПП" || slot === "АП")) || (nat === "ПП" && (slot === "ЦП" || slot === "ЛП" || slot === "АП")) || (nat === "ЦП" && (slot === "ЛП" || slot === "ПП")) || (nat === "ОП" && (slot === "АП" || slot === "ЛП" || slot === "ПП"))) {
    return {
      cost: 3,
      severity: "minor",
      label: "адаптация в полузащите",
      note: `роль в средней линии: номинальный ${nat} играет ${slot} (оцени по профилю, пасу и рабочей ноге)`
    };
  }
  const natGroup = __srvCtx.GROUP[nat] || "mid";
  const slotGroup = __srvCtx.GROUP[slot] || "mid";
  let cost = 6;
  if (natGroup === "def" && slot === "ОП") cost = 5;
  else if (natGroup === "mid" && slotGroup === "def") cost = nat === "ОП" && slot === "ЦЗ" ? 5 : 7;
  else if (natGroup === "def" && (slot === "ЛВ" || slot === "ПВ" || slot === "ЛП" || slot === "ПП")) cost = 7;
  else if (natGroup === "def") cost = 9;
  else if (natGroup === "fwd" && slotGroup === "def") cost = 10;
  return {
    cost,
    severity: "minor",
    label: "нестандартная роль в схеме",
    note: `новая роль в схеме: номинальный ${nat} играет ${SLOT_RU_NAME[slot] || slot} (${slot}) — НЕ штрафуй автоматически; оцени адаптацию по стилю игры, статистике 2 сезонов и рабочей ноге`
  };
}

function areExplicitSlotsCorrupted(explicitSlots: any, starterIds: string[], formation?: string, posLookup?: Record<string, string>): boolean {
  const starters = Array.isArray(starterIds) ? starterIds : [];
  const n = starters.length;
  if (!n || !Array.isArray(explicitSlots) || explicitSlots.length !== n) return true;
  const validSet = new Set(starters);
  const seen = new Set<string>();
  const freq: Record<string, number> = {};
  let hasPrimaryGkStarter = false;
  for (const pid of starters) {
    const primPos = normPosCode(__srvCtx.player(pid)?.pos || posLookup?.[pid] || "");
    if (primPos === "ВР") {
      hasPrimaryGkStarter = true;
      break;
    }
  }
  for (let i = 0; i < n; i++) {
    const item = explicitSlots[i];
    const pid = String(typeof item === "string" ? item : item?.pid || "").trim();
    const rawSlot = typeof item === "object" && item?.slot ? normPosCode(String(item.slot)) : "";
    if (!pid || !validSet.has(pid) || seen.has(pid)) return true;
    if (!rawSlot || !__srvCtx.POSES.includes(rawSlot)) return true;
    seen.add(pid);
    freq[rawSlot] = (freq[rawSlot] || 0) + 1;
  }
  const counts = Object.values(freq);
  const maxFreq = counts.length ? Math.max(...counts) : 0;
  const gkCount = freq["ВР"] || 0;
  if (n >= 5 && gkCount >= 2) return true;
  if (n >= 6) {
    const defSlots = __srvCtx.formationSlots(formation || "4-3-3", n);
    const defFreq: Record<string, number> = {};
    for (const s of defSlots) defFreq[s] = (defFreq[s] || 0) + 1;
    const defMaxFreq = Math.max(0, ...Object.values(defFreq));
    if (maxFreq >= Math.max(5, defMaxFreq + 2)) return true;
    if (hasPrimaryGkStarter && gkCount === 0 && maxFreq >= 4) return true;
    if (n >= 8 && Object.keys(freq).length <= 2 && new Set(defSlots).size >= 3) return true;
  }
  return false;
}

function autoPick(avail: any[], F: any, used: Set<string> = /* @__PURE__ */ new Set()) {
  const need: Record<string, number> = {
    gk: F.gk !== undefined ? F.gk : 1,
    def: F.def || 0,
    mid: F.mid || 0,
    fwd: F.fwd || 0,
  };
  const res: string[] = [];
  for (const g of ["gk", "def", "mid", "fwd"]) {
    for (const p of avail) {
      if (res.length >= 11 || used.has(p.id)) continue;
      if (__srvCtx.GROUP[p.pos] === g && need[g] > 0) {
        res.push(p.id);
        used.add(p.id);
        need[g]--;
      }
    }
  }
  for (const g of ["gk", "def", "mid", "fwd"]) {
    if (need[g] <= 0) continue;
    for (const p of avail) {
      if (res.length >= 11 || used.has(p.id) || need[g] <= 0) continue;
      if (playerPositions(p).some((pos) => __srvCtx.GROUP[pos] === g)) {
        res.push(p.id);
        used.add(p.id);
        need[g]--;
      }
    }
  }
  return res;
}

function sideDisplayName(f: any, side: "home" | "away"): string {
  if (!f) return "";
  const tid = f[side];
  const base = __srvCtx.tn(tid);
  if (!__srvCtx.isIntraSquad(f)) return base;
  const lbl = side === "home" ? (f.homeLabel || "Основа") : (f.awayLabel || "Запас");
  return lbl ? `${base} (${lbl})` : `${base} (${side === "home" ? "1" : "2"})`;
}

function lineupKey(f: any, tid: string, side?: "home" | "away"): string {
  if (__srvCtx.isIntraSquad(f)) {
    const s = side === "away" ? "away" : "home";
    return `${f.id}:${tid}:${s}`;
  }
  return `${f.id}:${tid}`;
}

function tacticPresetLabelFor(f: any, tid: string, side?: "home" | "away" | null): string {
  if (!f) return "Сохранённая тактика";
  const datePart = f.date ? String(f.date) : "";
  if (__srvCtx.isIntraSquad(f)) {
    const sLbl = side === "away" ? (f.awayLabel || "Запас") : (f.homeLabel || "Основа");
    return `Спарринг (${sLbl})${datePart ? " · " + datePart : ""}`;
  }
  const oppId = f.home === tid ? f.away : f.home;
  const oppName = __srvCtx.tn(oppId) || "Соперник";
  const prefix = f.comp === __srvCtx.FRIENDLY_COMP ? "Товарищеский" : (__srvCtx.compOf(f.comp)?.name || "");
  return `${prefix ? prefix + ": " : ""}${f.home === tid ? "vs" : "@"} ${oppName}${datePart ? " (" + datePart + ")" : ""}`;
}

function recordTacticSnapshot(tid: string, f: any, L: any, side?: "home" | "away" | null) {
  if (!tid || !f || !L) return;
  const tactics = String(L.tactics || "").trim();
  const speech = String(L.speech || "").trim();
  const training = String(L.training || "").trim();
  const plannedSubs = Array.isArray(L.plannedSubs) ? L.plannedSubs : [];
  if (!tactics && !speech && !training && !plannedSubs.length) return;
  if (!__srvCtx.db.tacticsHistory || typeof __srvCtx.db.tacticsHistory !== "object") __srvCtx.db.tacticsHistory = {};
  const list: any[] = Array.isArray(__srvCtx.db.tacticsHistory[tid]) ? __srvCtx.db.tacticsHistory[tid] : [];
  const fm = String(L.formation || "4-3-3");
  const normSide = side || null;
  const label = tacticPresetLabelFor(f, tid, normSide);
  const existingIdx = list.findIndex((it) =>
    it &&
    it.fid === f.id &&
    (it.side || null) === normSide &&
    String(it.formation || "") === fm &&
    String(it.tactics || "").trim() === tactics &&
    String(it.speech || "").trim() === speech &&
    String(it.training || "").trim() === training
  );
  const entry = {
    id: existingIdx >= 0 ? list[existingIdx].id : "th_" + __srvCtx.uid(),
    fid: f.id,
    side: normSide,
    label,
    date: f.date || "",
    formation: fm,
    tactics: String(L.tactics || "").slice(0, 10000),
    speech: String(L.speech || "").slice(0, 10000),
    training: String(L.training || "").slice(0, 7000),
    plannedSubs: plannedSubs.map((x: any) => ({ ...x })),
    roles: L.roles ? { ...L.roles } : {},
    savedAt: Date.now()
  };
  if (existingIdx >= 0) list.splice(existingIdx, 1);
  list.unshift(entry);
  __srvCtx.db.tacticsHistory[tid] = list.slice(0, 25);
}

function buildClubTacticPresets(tid: string): any[] {
  const out: any[] = [];
  const seenSig = new Set<string>();
  const addItem = (it: any) => {
    if (!it) return;
    const tc = String(it.tactics || "");
    const sp = String(it.speech || "");
    const tr = String(it.training || "");
    const subs = Array.isArray(it.plannedSubs) ? it.plannedSubs : [];
    if (!tc.trim() && !sp.trim() && !tr.trim() && !subs.length) return;
    const sig = `${it.fid || ""}|${it.side || ""}|${it.formation || ""}|${tc.trim()}|${sp.trim()}|${tr.trim()}`;
    if (seenSig.has(sig)) return;
    seenSig.add(sig);
    const previewSrc = tc.trim() || sp.trim() || tr.trim() || `Замен: ${subs.length}`;
    const snippet = previewSrc.replace(/\s+/g, " ").slice(0, 48) + (previewSrc.length > 48 ? "…" : "");
    out.push({
      id: it.id || ("tp_" + __srvCtx.uid()),
      fid: it.fid || null,
      side: it.side || null,
      label: it.label || "Сохранённая тактика",
      title: `${it.label || "Тактика"} · ${it.formation || "4-3-3"} — «${snippet}»`,
      date: it.date || "",
      formation: it.formation || "4-3-3",
      tactics: tc,
      speech: sp,
      training: tr,
      plannedSubs: subs.map((x: any) => ({ ...x })),
      roles: it.roles ? { ...it.roles } : {},
      savedAt: Number(it.savedAt) || 0
    });
  };
  const hist = Array.isArray(__srvCtx.db.tacticsHistory?.[tid]) ? __srvCtx.db.tacticsHistory[tid] : [];
  for (const h of hist) addItem(h);
  // Also include saved per-match lineups not yet in tacticsHistory (for legacy data)
  const lineupEntries: any[] = [];
  for (const [k, L] of Object.entries(__srvCtx.db.lineups || {})) {
    if (!L || typeof L !== "object") continue;
    const parts = k.split(":");
    const fid = parts[0], kTid = parts[1], side = parts[2] === "away" ? "away" : (parts[2] === "home" ? "home" : null);
    if (kTid !== tid) continue;
    const f = __srvCtx.fx(fid);
    lineupEntries.push({
      id: "lu_" + k,
      fid,
      side,
      label: tacticPresetLabelFor(f, tid, side),
      date: f?.date || "",
      formation: (L as any).formation || "4-3-3",
      tactics: (L as any).tactics || "",
      speech: (L as any).speech || "",
      training: (L as any).training || "",
      plannedSubs: Array.isArray((L as any).plannedSubs) ? (L as any).plannedSubs : [],
      roles: (L as any).roles || {},
      savedAt: Number((L as any).at) || 0
    });
  }
  lineupEntries.sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0));
  for (const le of lineupEntries) addItem(le);
  // Preserve legacy club-wide db.tactics speech/training if present so nothing already written is lost
  const leg = __srvCtx.db.tactics?.[tid];
  if (leg && (String(leg.tactics || "").trim() || String(leg.speech || "").trim() || String(leg.training || "").trim())) {
    addItem({
      id: "legacy_" + tid,
      fid: null,
      side: null,
      label: "Ранее сохранённый шаблон",
      date: "",
      formation: leg.formation || "4-3-3",
      tactics: leg.tactics || "",
      speech: leg.speech || "",
      training: leg.training || "",
      plannedSubs: Array.isArray(leg.plannedSubs) ? leg.plannedSubs : [],
      roles: leg.roles || {},
      savedAt: Number(leg.at) || 0
    });
  }
  return out.slice(0, 25);
}

function motivText(tid: string, f: any, displayName?: string) {
  const lbl = displayName || __srvCtx.team(tid)?.name;
  const sr = __srvCtx.resolveMatchSubRules(f);
  const mf = __srvCtx.resolveMatchFormat(f);
  const tb = __srvCtx.resolveMatchTieBreakerRule(f);
  const subNote = sr.isCustom ? ` Регламент замен: ${sr.label}.` : "";
  const fmtNote = mf.isCustom ? ` Формат матча: ${mf.label}.` : "";
  const tbNote = tb.isCustom ? ` Регламент при ничьей: ${tb.label}.` : "";
  if (__srvCtx.isIntraSquad(f)) return `${lbl}: внутренний тренировочный спарринг (матч внутри одного клуба) — турнирных очков нет, игроки хорошо знают друг друга, борьба за место в стартовом составе и проверка тактических связок.${fmtNote}${subNote}${tbNote} ${f.friendlyConditions ? "Условия матча: " + f.friendlyConditions + ". " : ""}`;
  if (f.comp === __srvCtx.FRIENDLY_COMP) return `${lbl}: \u0442\u043E\u0432\u0430\u0440\u0438\u0449\u0435\u0441\u043A\u0438\u0439 \u043C\u0430\u0442\u0447 \u0432 \u043F\u0430\u0443\u0437\u0443 \u043D\u0430 \u0441\u0431\u043E\u0440\u043D\u044B\u0435 \u2014 \u0442\u0443\u0440\u043D\u0438\u0440\u043D\u044B\u0445 \u043E\u0447\u043A\u043E\u0432 \u043D\u0435\u0442, \u0442\u0440\u0435\u043D\u0435\u0440 \u0432\u043F\u0440\u0430\u0432\u0435 \u044D\u043A\u0441\u043F\u0435\u0440\u0438\u043C\u0435\u043D\u0442\u0438\u0440\u043E\u0432\u0430\u0442\u044C \u0441 \u0441\u043E\u0441\u0442\u0430\u0432\u043E\u043C \u0438 \u0440\u043E\u0442\u0430\u0446\u0438\u0435\u0439, \u0438\u043D\u0442\u0435\u043D\u0441\u0438\u0432\u043D\u043E\u0441\u0442\u044C \u043D\u0438\u0436\u0435, \u043D\u043E \u0441\u0430\u043C\u043E\u043B\u044E\u0431\u0438\u0435 \u0438 \u0436\u0435\u043B\u0430\u043D\u0438\u0435 \u043F\u043E\u043A\u0430\u0437\u0430\u0442\u044C \u0441\u0435\u0431\u044F \u043E\u0441\u0442\u0430\u044E\u0442\u0441\u044F.${fmtNote}${subNote}${tbNote} ${f.friendlyConditions ? "\u0423\u0441\u043B\u043E\u0432\u0438\u044F \u043C\u0430\u0442\u0447\u0430: " + f.friendlyConditions + ". " : ""}`;
  if (f.comp === "national" || f.comp === "national_u21") {
    return `${lbl}: международный матч национальной сборной (${f.label || __srvCtx.compName(f)}) — престиж страны, проверка игровых связок в международную паузу и борьба игроков за место в заявке сборной.`;
  }
  const t = __srvCtx.team(tid);
  if (!t) return `${lbl || tid}`;
  const comp = __srvCtx.compOf(t.comp);
  const rows = __srvCtx.table(t.comp, f.date);
  const r = rows.find((x) => x.id === tid);
  const n = rows.length;
  let s = "";
  if (f.comp === "cup") s += `\u041A\u0443\u0431\u043A\u043E\u0432\u044B\u0439 \u043C\u0430\u0442\u0447, \u043F\u0440\u043E\u0438\u0433\u0440\u0430\u0432\u0448\u0438\u0439 \u0432\u044B\u0431\u044B\u0432\u0430\u0435\u0442 \u0438\u0437 \u0442\u0443\u0440\u043D\u0438\u0440\u0430. `;
  if (!r || r.p === 0) return s + `${t.name} (${comp?.name}): \u0441\u0435\u0437\u043E\u043D \u0442\u043E\u043B\u044C\u043A\u043E \u043D\u0430\u0447\u0438\u043D\u0430\u0435\u0442\u0441\u044F, \u0442\u0430\u0431\u043B\u0438\u0446\u0430 \u043F\u043E\u043A\u0430 \u043D\u0435 \u0441\u043B\u043E\u0436\u0438\u043B\u0430\u0441\u044C.`;
  const lead = rows[0], below = rows[Math.min(n - 1, n - 3)];
  s += `${t.name} (${comp?.name}): ${r.pos}-\u0435 \u043C\u0435\u0441\u0442\u043E \u0438\u0437 ${n}, ${r.pts} \u043E\u0447\u043A. \u0437\u0430 ${r.p} \u043C\u0430\u0442\u0447\u0435\u0439, \u043C\u044F\u0447\u0438 ${r.gf}-${r.ga}, \u0444\u043E\u0440\u043C\u0430: ${r.form || "\u2014"}. `;
  if (r.pos === 1) s += `\u041B\u0438\u0434\u0438\u0440\u0443\u0435\u0442, \u043E\u0442\u0440\u044B\u0432 \u043E\u0442 \u0432\u0442\u043E\u0440\u043E\u0433\u043E \u043C\u0435\u0441\u0442\u0430 ${r.pts - rows[1].pts} \u043E\u0447\u043A. `;
  else s += `\u041E\u0442\u0441\u0442\u0430\u0432\u0430\u043D\u0438\u0435 \u043E\u0442 \u043B\u0438\u0434\u0435\u0440\u0430 ${lead.pts - r.pts} \u043E\u0447\u043A. `;
  if (r.pos >= n - 2) s += "\u0412 \u0437\u043E\u043D\u0435 \u0432\u044B\u043B\u0435\u0442\u0430 \u2014 \u043E\u0447\u043A\u0438 \u043D\u0443\u0436\u043D\u044B \u043B\u044E\u0431\u043E\u0439 \u0446\u0435\u043D\u043E\u0439. ";
  else if (r.pos >= n - 4) s += `\u0414\u043E \u0437\u043E\u043D\u044B \u0432\u044B\u043B\u0435\u0442\u0430 ${r.pts - below.pts} \u043E\u0447\u043A. \u2014 \u0441\u043F\u043E\u043A\u043E\u0439\u0441\u0442\u0432\u0438\u044F \u043D\u0435\u0442. `;
  else if (r.pos <= 3) s += "\u0411\u043E\u0440\u0435\u0442\u0441\u044F \u0437\u0430 \u0447\u0435\u043C\u043F\u0438\u043E\u043D\u0441\u0442\u0432\u043E \u0438 \u0432\u0435\u0440\u0445 \u0442\u0430\u0431\u043B\u0438\u0446\u044B. ";
  else if (r.pos <= 6) s += "\u0411\u043E\u0440\u0435\u0442\u0441\u044F \u0437\u0430 \u0435\u0432\u0440\u043E\u043A\u0443\u0431\u043A\u0438. ";
  else s += "\u0421\u0435\u0440\u0435\u0434\u0438\u043D\u0430 \u0442\u0430\u0431\u043B\u0438\u0446\u044B, \u043E\u0441\u043E\u0431\u044B\u0445 \u0442\u0443\u0440\u043D\u0438\u0440\u043D\u044B\u0445 \u0437\u0430\u0434\u0430\u0447 \u043D\u0435\u0442, \u043D\u043E \u0430\u043C\u0431\u0438\u0446\u0438\u0438 \u0438 \u0433\u043E\u0440\u0434\u043E\u0441\u0442\u044C \u043E\u0441\u0442\u0430\u044E\u0442\u0441\u044F. ";
  return s.trim();
}

function fatText(tid: string, f: any) {
  const fDate = String(f?.date || "");
  const prev = __srvCtx.seasonFx().filter((x) => x.status === "done" && (x.home === tid || x.away === tid) && String(x.date || "") < fDate).sort((a, b) => String(b.date || "").localeCompare(String(a.date || ""))).slice(0, 3);
  const lines = prev.map((x) => `${__srvCtx.daysBetween(x.date, fDate)} \u0434\u043D. \u043D\u0430\u0437\u0430\u0434: ${__srvCtx.compName(x)}, ${x.home === tid ? "\u0434\u043E\u043C\u0430" : "\u0432 \u0433\u043E\u0441\u0442\u044F\u0445"} \u043F\u0440\u043E\u0442\u0438\u0432 ${__srvCtx.tn(x.home === tid ? x.away : x.home)} ${x.hg}:${x.ag}`);
  const nxt = __srvCtx.seasonFx().filter((x) => x.status === "scheduled" && x.id !== f.id && (x.home === tid || x.away === tid) && String(x.date || "") > fDate).sort((a, b) => String(a.date || "").localeCompare(String(b.date || "")))[0];
  let s = lines.length ? "\u041D\u0435\u0434\u0430\u0432\u043D\u0438\u0435 \u043C\u0430\u0442\u0447\u0438: " + lines.join("; ") + "." : "\u041D\u0435\u0434\u0430\u0432\u043D\u0438\u0445 \u043E\u0444\u0438\u0446\u0438\u0430\u043B\u044C\u043D\u044B\u0445 \u043C\u0430\u0442\u0447\u0435\u0439 \u043D\u0435\u0442 (\u043D\u0430\u0447\u0430\u043B\u043E \u0441\u0435\u0437\u043E\u043D\u0430 \u0438\u043B\u0438 \u0434\u043E\u043B\u0433\u0438\u0439 \u043F\u0435\u0440\u0435\u0440\u044B\u0432).";
  if (nxt && __srvCtx.daysBetween(fDate, nxt.date) <= 4) s += ` \u0421\u043B\u0435\u0434\u0443\u044E\u0449\u0438\u0439 \u043C\u0430\u0442\u0447 \u0443\u0436\u0435 \u0447\u0435\u0440\u0435\u0437 ${__srvCtx.daysBetween(fDate, nxt.date)} \u0434\u043D. (${__srvCtx.compName(nxt)}) \u2014 \u0432\u043E\u0437\u043C\u043E\u0436\u043D\u0430 \u0440\u043E\u0442\u0430\u0446\u0438\u044F \u0438 \u044D\u043A\u043E\u043D\u043E\u043C\u0438\u044F \u0441\u0438\u043B.`;
  if (f.away === tid) {
    const d = __srvCtx.km(__srvCtx.team(f.away), __srvCtx.team(f.home));
    if (d) s += ` \u0414\u043E\u0440\u043E\u0433\u0430 \u0432 \u0433\u043E\u0441\u0442\u0438 \u2248 ${d} \u043A\u043C.`;
  }
  return s;
}

function teamLeagueProfile(tm: any) {
  if (tm?.national || tm?.nationalForeign || __srvCtx.ntTypeOfTid(tm?.id)) {
    const ntName = tm?.national === "u21" ? "Молодёжная сборная U21" : tm?.national === "main" ? "Национальная сборная России" : `Национальная сборная (${tm?.country || tm?.name || "международный уровень"})`;
    return {
      compId: tm?.national === "u21" ? "national_u21" : "national",
      name: ntName,
      tier: tm?.national === "u21" ? 2 : 1,
      subTier: tm?.national === "u21" ? 2 : 1,
      level: "Уровень национальных сборных"
    };
  }
  const compId = String(tm?.comp || "").trim();
  const cObj = compId ? __srvCtx.compOf(compId) : null;
  let tier = Number(cObj?.tier || 0);
  if (!tier) {
    if (compId === "rpl") tier = 1;
    else if (compId === "fnl") tier = 2;
    else if (compId.startsWith("2la")) tier = 3;
    else if (compId.startsWith("2lb")) tier = 4;
    else if (compId === "media") tier = 5;
    else if (compId === "media_div2") tier = 6;
    else if (compId) tier = 3;
    else tier = 2;
  }
  const subTier = compId === "2la_silver" ? 3.3 : tier;
  const name = cObj?.name || (compId === "foreign" || tm?.country ? `\u0417\u0430\u0440\u0443\u0431\u0435\u0436\u043D\u044B\u0439 \u043A\u043B\u0443\u0431 (${tm?.country || "\u0438\u043D\u043E\u0441\u0442\u0440\u0430\u043D\u043D\u0430\u044F \u043B\u0438\u0433\u0430"})` : compId || "\u043D\u0435 \u0443\u043A\u0430\u0437\u0430\u043D");
  const level = cObj?.level || (tier === 1 ? "1-\u0439 \u0443\u0440\u043E\u0432\u0435\u043D\u044C (\u0432\u044B\u0441\u0448\u0438\u0439 \u0434\u0438\u0432\u0438\u0437\u0438\u043E\u043D)" : tier === 2 ? "2-\u0439 \u0443\u0440\u043E\u0432\u0435\u043D\u044C" : tier === 3 ? "3-\u0439 \u0443\u0440\u043E\u0432\u0435\u043D\u044C" : tier === 4 ? "4-\u0439 \u0443\u0440\u043E\u0432\u0435\u043D\u044C" : "\u043C\u0435\u0434\u0438\u0439\u043D\u044B\u0439/\u043B\u044E\u0431\u0438\u0442\u0435\u043B\u044C\u0441\u043A\u0438\u0439 \u0443\u0440\u043E\u0432\u0435\u043D\u044C");
  return { compId, name, tier, subTier, level };
}

function matchClassGapText(homeInfo: any, awayInfo: any, hName: string, aName: string) {
  const diff = Math.abs((homeInfo?.subTier || 1) - (awayInfo?.subTier || 1));
  const tierDiff = Math.abs((homeInfo?.tier || 1) - (awayInfo?.tier || 1));
  if (diff < 0.05) {
    return `\u041A\u041E\u041C\u0410\u041D\u0414\u042B \u041E\u0414\u041D\u041E\u0413\u041E \u0414\u0418\u0412\u0418\u0417\u0418\u041E\u041D\u0410: \u043E\u0431\u0430 \u043A\u043B\u0443\u0431\u0430 \u0432\u044B\u0441\u0442\u0443\u043F\u0430\u044E\u0442 \u043D\u0430 \u043E\u0434\u043D\u043E\u043C \u0443\u0440\u043E\u0432\u043D\u0435 \u043B\u0438\u0433 (${homeInfo?.name}${homeInfo?.name !== awayInfo?.name ? ` / ${awayInfo?.name}` : ""}).`;
  }
  const homeIsFav = (homeInfo?.subTier || 1) < (awayInfo?.subTier || 1);
  const fav = homeIsFav ? { ...homeInfo, teamName: hName, leagueName: homeInfo.name } : { ...awayInfo, teamName: aName, leagueName: awayInfo.name };
  const dog = homeIsFav ? { ...awayInfo, teamName: aName, leagueName: awayInfo.name } : { ...homeInfo, teamName: hName, leagueName: homeInfo.name };
  if (tierDiff >= 3) {
    return `\u041A\u041E\u041B\u041E\u0421\u0421\u0410\u041B\u042C\u041D\u0410\u042F \u0420\u0410\u0417\u041D\u0418\u0426\u0410 \u0412 \u041A\u041B\u0410\u0421\u0421\u0415 (\u0440\u0430\u0437\u0440\u044B\u0432 ${tierDiff} \u0434\u0438\u0432\u0438\u0437\u0438\u043E\u043D\u0430: ${fav.teamName} [${fav.leagueName}, ${fav.tier}-\u0439 \u0443\u0440\u043E\u0432\u0435\u043D\u044C] \u043F\u0440\u043E\u0442\u0438\u0432 ${dog.teamName} [${dog.leagueName}, ${dog.tier}-\u0439 \u0443\u0440\u043E\u0432\u0435\u043D\u044C]): \u043F\u043E\u0434\u0430\u0432\u043B\u044F\u044E\u0449\u0435\u0435 \u043F\u0440\u0435\u0432\u043E\u0441\u0445\u043E\u0434\u0441\u0442\u0432\u043E ${fav.teamName} \u0432 \u0441\u043A\u043E\u0440\u043E\u0441\u0442\u0438 \u043F\u0440\u0438\u043D\u044F\u0442\u0438\u044F \u0440\u0435\u0448\u0435\u043D\u0438\u0439, \u0442\u0435\u0445\u043D\u0438\u043A\u0435, \u043A\u0443\u043B\u044C\u0442\u0443\u0440\u0435 \u043F\u0430\u0441\u0430, \u0443\u0441\u0442\u043E\u0439\u0447\u0438\u0432\u043E\u0441\u0442\u0438 \u043A \u043F\u0440\u0435\u0441\u0441\u0438\u043D\u0433\u0443 \u0438 \u0444\u0438\u0437\u0438\u043A\u0435. ${dog.teamName} \u0432\u044B\u043D\u0443\u0436\u0434\u0435\u043D \u0441\u0430\u0434\u0438\u0442\u044C\u0441\u044F \u0432 \u0433\u043B\u0443\u0431\u043E\u043A\u0438\u0439 \u043D\u0438\u0437\u043A\u0438\u0439 \u0431\u043B\u043E\u043A \u0438 \u0438\u0433\u0440\u0430\u0442\u044C \u0432\u0442\u043E\u0440\u044B\u043C \u043D\u043E\u043C\u0435\u0440\u043E\u043C (\u0448\u0430\u043D\u0441\u044B \u2014 \u0432 \u043F\u0440\u0435\u0434\u0435\u043B\u044C\u043D\u043E\u0439 \u0441\u0430\u043C\u043E\u043E\u0442\u0434\u0430\u0447\u0435, \u043A\u043E\u043D\u0442\u0440\u0430\u0442\u0430\u043A\u0430\u0445 \u0438 \u0441\u0442\u0430\u043D\u0434\u0430\u0440\u0442\u0430\u0445; \u043A 60\u201375-\u0439 \u043C\u0438\u043D\u0443\u0442\u0435 \u0430\u043D\u0434\u0435\u0440\u0434\u043E\u0433\u0443 \u0442\u044F\u0436\u0435\u043B\u043E \u0434\u0435\u0440\u0436\u0430\u0442\u044C \u0442\u0435\u043C\u043F \u0444\u0430\u0432\u043E\u0440\u0438\u0442\u0430).`;
  }
  if (tierDiff >= 2) {
    return `\u0411\u041E\u041B\u042C\u0428\u0410\u042F \u0420\u0410\u0417\u041D\u0418\u0426\u0410 \u0412 \u041A\u041B\u0410\u0421\u0421\u0415 (\u0440\u0430\u0437\u0440\u044B\u0432 ${tierDiff} \u0434\u0438\u0432\u0438\u0437\u0438\u043E\u043D\u0430: ${fav.teamName} [${fav.leagueName}, ${fav.tier}-\u0439 \u0443\u0440\u043E\u0432\u0435\u043D\u044C] \u043F\u0440\u043E\u0442\u0438\u0432 ${dog.teamName} [${dog.leagueName}, ${dog.tier}-\u0439 \u0443\u0440\u043E\u0432\u0435\u043D\u044C]): \u0437\u0430\u043C\u0435\u0442\u043D\u043E\u0435 \u043F\u0440\u0435\u0432\u043E\u0441\u0445\u043E\u0434\u0441\u0442\u0432\u043E ${fav.teamName} \u0432 \u043A\u043B\u0430\u0441\u0441\u0435 \u0441\u043E\u0441\u0442\u0430\u0432\u0430, \u043A\u043E\u043D\u0442\u0440\u043E\u043B\u0435 \u043C\u044F\u0447\u0430 \u0438 \u0438\u043D\u0442\u0435\u043D\u0441\u0438\u0432\u043D\u043E\u0441\u0442\u0438. ${dog.teamName} \u0434\u0435\u0439\u0441\u0442\u0432\u0443\u0435\u0442 \u043A\u043E\u043C\u043F\u0430\u043A\u0442\u043D\u043E \u043E\u0442 \u043E\u0431\u043E\u0440\u043E\u043D\u044B \u0438 \u0438\u0449\u0435\u0442 \u0448\u0430\u043D\u0441\u044B \u0432 \u0431\u044B\u0441\u0442\u0440\u044B\u0445 \u043A\u043E\u043D\u0442\u0440\u0430\u0442\u0430\u043A\u0430\u0445 \u0438 \u043D\u0430 \u0441\u0442\u0430\u043D\u0434\u0430\u0440\u0442\u0430\u0445.`;
  }
  return `\u0420\u0410\u0417\u041D\u0418\u0426\u0410 \u0412 \u0423\u0420\u041E\u0412\u041D\u0415 \u041B\u0418\u0413: ${fav.teamName} (${fav.leagueName}) \u0432\u044B\u0448\u0435 \u0434\u0438\u0432\u0438\u0437\u0438\u043E\u043D\u043E\u043C, \u0447\u0435\u043C ${dog.teamName} (${dog.leagueName}). \u0423 \u0444\u0430\u0432\u043E\u0440\u0438\u0442\u0430 \u0432\u044B\u0448\u0435 \u0441\u0440\u0435\u0434\u043D\u0438\u0439 \u0443\u0440\u043E\u0432\u0435\u043D\u044C \u0438\u0441\u043F\u043E\u043B\u043D\u0438\u0442\u0435\u043B\u0435\u0439 \u0438 \u0442\u0435\u043C\u043F \u0438\u0433\u0440\u044B, \u043D\u043E \u0432 \u043E\u0434\u043D\u043E\u043C \u043C\u0430\u0442\u0447\u0435 \u043A\u043E\u043C\u0430\u043D\u0434\u0430 \u043D\u0438\u0436\u0435 \u043A\u043B\u0430\u0441\u0441\u043E\u043C \u0441\u043F\u043E\u0441\u043E\u0431\u043D\u0430 \u043D\u0430\u0432\u044F\u0437\u0430\u0442\u044C \u043F\u043B\u043E\u0442\u043D\u0443\u044E \u0431\u043E\u0440\u044C\u0431\u0443 \u0437\u0430 \u0441\u0447\u0451\u0442 \u043E\u0440\u0433\u0430\u043D\u0438\u0437\u043E\u0432\u0430\u043D\u043D\u043E\u0441\u0442\u0438 \u0438 \u043D\u0430\u0441\u0442\u0440\u043E\u044F.`;
}

function teamStatsSummary(tid: string, comp: string, leagueCompId?: string) {
  const allP = Object.values(__srvCtx.agg().P).filter((x) => x.t === tid && x.comp === comp);
  const topG = allP.filter((x) => x.g > 0).sort((a, b) => b.g - a.g).slice(0, 3).map((x) => `${x.n} (${x.g} \u0433\u043E\u043B.)`);
  const topA = allP.filter((x) => x.a > 0).sort((a, b) => b.a - a.a).slice(0, 3).map((x) => `${x.n} (${x.a} \u043F\u0430\u0441.)`);
  const cards = allP.filter((x) => (x.yc || 0) + (x.rc || 0) * 2 > 0).sort((a, b) => b.yc + b.rc * 2 - (a.yc + a.rc * 2)).slice(0, 3).map((x) => `${x.n} (${x.yc} \u0416\u041A${x.rc ? `, ${x.rc} \u041A\u041A` : ""})`);
  const tStats = Object.values(__srvCtx.agg().T).find((x) => x.tid === tid && x.comp === comp);
  let res = "";
  if (topG.length) res += `\u0411\u043E\u043C\u0431\u0430\u0440\u0434\u0438\u0440\u044B: ${topG.join(", ")}. `;
  if (topA.length) res += `\u0410\u0441\u0441\u0438\u0441\u0442\u0435\u043D\u0442\u044B: ${topA.join(", ")}. `;
  if (cards.length) res += `\u0414\u0438\u0441\u0446\u0438\u043F\u043B\u0438\u043D\u0430 (\u0440\u0438\u0441\u043A \u043D\u0430\u0440\u0443\u0448\u0435\u043D\u0438\u0439): ${cards.join(", ")}. `;
  if (tStats) res += `\u041A\u043E\u043C\u0430\u043D\u0434\u043D\u044B\u0435 \u043F\u043E\u043A\u0430\u0437\u0430\u0442\u0435\u043B\u0438 (${tStats.m} \u0438\u0433\u0440): \u0437\u0430\u0431\u0438\u0442\u043E ${tStats.g || 0}, xG ${+(tStats.xg || 0).toFixed(1)}, \u0444\u043E\u043B\u044B ${tStats.fo || 0}, \u0416\u041A ${tStats.yc || 0}${tStats.rc ? `, \u041A\u041A ${tStats.rc}` : ""}.`;
  if (leagueCompId && leagueCompId !== comp) {
    const lgSummary = teamStatsSummary(tid, leagueCompId);
    const lgName = __srvCtx.compOf(leagueCompId)?.name || leagueCompId;
    if (lgSummary && !lgSummary.startsWith("\u0421\u0442\u0430\u0442\u0438\u0441\u0442\u0438\u043A\u0430 \u0441\u0435\u0437\u043E\u043D\u0430")) {
      res = (res.trim() ? res.trim() + " | " : "") + `\u0412 \u0447\u0435\u043C\u043F\u0438\u043E\u043D\u0430\u0442\u0435 (${lgName}): ${lgSummary}`;
    }
  }
  return res.trim() || "\u0421\u0442\u0430\u0442\u0438\u0441\u0442\u0438\u043A\u0430 \u0441\u0435\u0437\u043E\u043D\u0430 \u043D\u0430\u043A\u0430\u043F\u043B\u0438\u0432\u0430\u0435\u0442\u0441\u044F (\u043F\u0435\u0440\u0432\u044B\u0435 \u0442\u0443\u0440\u044B \u0447\u0435\u043C\u043F\u0438\u043E\u043D\u0430\u0442\u0430).";
}

function staffSummary(tid: string, opts?: { coach?: any; bannedNames?: any }) {
  const staff = typeof __srvCtx.getStaffForTeam === "function" ? __srvCtx.getStaffForTeam(tid) : [];
  const coach = opts?.coach || (typeof __srvCtx.getCoachForTeam === "function" ? __srvCtx.getCoachForTeam(tid) : null);
  const customRoles = Array.isArray(__srvCtx.db?.staffRoles) ? __srvCtx.db.staffRoles.filter((r: any) => r && r.teamId === tid) : [];
  const impact = computeStaffTeamImpact(
    { coach, staff, bannedNames: opts?.bannedNames, customRoles },
    { db: __srvCtx.db }
  );
  const detailByRoleName = new Map<string, any>(
    (impact.roleDetails || []).map((d: any) => [`${d.role}|${d.name}`, d])
  );
  const assistants = staff.filter((s: any) => s && s.role !== "head");
  if (!assistants.length && (!staff.length)) {
    return impact.staffCount ? impact.summaryLine : "нет данных о расширенном штабе";
  }
  const lines = assistants.map((s: any) => {
    const rm = customRoles.find((r: any) => r.id === s.role) || __srvCtx.STAFF_ROLES?.[s.role];
    const roleTitle = s.roleTitle || rm?.title || s.role;
    const sc = detailByRoleName.get(`${s.role}|${s.name}`);
    const attrs = [
      Number(s.age) > 0 ? `${s.age} л.` : "",
      s.nationality || "",
      sc?.effRating ? `уровень ${sc.effRating}/100` : "",
      sc?.isBanned ? "ДИСКВАЛИФИКАЦИЯ" : ""
    ].filter(Boolean);
    const notes = [
      s.specialty ? `специализация: ${String(s.specialty).slice(0, 140)}` : "",
      s.brief ? `установка клуба: ${String(s.brief).slice(0, 140)}` : "",
      s.bio ? `досье: ${String(s.bio).slice(0, 160)}` : ""
    ].filter(Boolean);
    return `${roleTitle}: ${s.name}${attrs.length ? ` (${attrs.join(", ")})` : ""}${notes.length ? ` — ${notes.join("; ")}` : ""}`;
  });
  return lines.join(" | ");
}

function estimateHistoricalEnergySpent(ps: any, p: any, fxObj: any) {
  const mins = Math.max(0, Math.round(ps?.min || 0));
  if (mins <= 0) return { spent: 0, reason: "не выходил на поле", source: "events" };
  const pos = String(p?.pos || "").trim();
  const minFrac = __srvCtx.clamp(mins / 90, 0.08, 1.25);
  if (pos === "ВР") {
    const sv = Number(ps?.sv || 0);
    const spent = __srvCtx.clamp(Math.round((4.5 + sv * 0.65) * Math.min(1.1, Math.max(0.25, minFrac))), 2, 15);
    return { spent, reason: sv >= 5 ? `работа в воротах (${sv} сейвов)` : "штатная игра в воротах", source: "events" };
  }
  const baseByPos = pos === "ЦЗ" ? 15.5 : pos === "ЛЗ" || pos === "ПЗ" || pos === "ОП" ? 19.5 : pos === "ЦП" || pos === "АП" ? 20.5 : 19;
  const actLoad = (Number(ps?.tk || 0) * 0.65) + (Number(ps?.sh || 0) * 0.6) + (Number(ps?.ff || 0) * 0.5) + (Number(ps?.g || 0) + Number(ps?.a || 0)) * 0.4;
  const spent = __srvCtx.clamp(Math.round((baseByPos + actLoad) * minFrac), 3, 46);
  const reason = spent >= 30 ? "высокая игровая нагрузка" : spent <= 16 ? "экономный объём без лишних рывков" : "рабочий объём на поле";
  return { spent, reason, source: "events" };
}

function computePlayerFatigue(tid: string, f: any) {
  const matchDate = f?.date || "";
  const allPlayed = (__srvCtx.db.fixtures || [])
    .filter((x) => x.status === "done" && x.id !== f?.id && x.date && x.date < matchDate)
    .sort((a, b) => (b.date + (b.time || "")).localeCompare(a.date + (a.time || "")));
  const recent21Asc = allPlayed
    .filter((x) => __srvCtx.daysBetween(x.date, matchDate) <= 21)
    .slice()
    .reverse();
  const recent14 = allPlayed.filter((x) => __srvCtx.daysBetween(x.date, matchDate) <= 14);
  const teamRecent = allPlayed.filter((x) => x.home === tid || x.away === tid).slice(0, 6);
  const teamRecent14Count = recent14.filter((x) => x.home === tid || x.away === tid).length;

  const staff = typeof __srvCtx.getStaffForTeam === "function" ? __srvCtx.getStaffForTeam(tid) : [];
  const coach = typeof __srvCtx.getCoachForTeam === "function" ? __srvCtx.getCoachForTeam(tid) : null;
  const banned = typeof __srvCtx.bannedStaffText === "function" ? __srvCtx.bannedStaffText(tid, f?.comp) : [];
  const staffImpact = computeStaffTeamImpact(
    { coach, staff, bannedNames: banned },
    { db: __srvCtx.db }
  );
  const staffRecBonus = staffImpact.recoveryPerDayBonus;

  const awayTravelImpact = f?.id ? getAwayLogisticsMatchImpact(__srvCtx.getLogisticsCtx(), f, tid) : null;

  const forPlayer = (pid: string) => {
    const pObj = __srvCtx.player(pid);
    const pos = String(pObj?.pos || "").trim();
    const isGk = pos === "ВР";
    const pAge = pObj?.born ? __srvCtx.age(pObj.born) : 25;
    const ageRecMod = isGk ? 0 : pAge <= 23 ? 1.0 : pAge >= 34 ? -1.5 : pAge >= 31 ? -0.7 : 0;
    const campBonus = getPlayerCampMatchBonus(__srvCtx.db, tid, pid, matchDate);
    const recoveryPerDay = isGk ? 24 : __srvCtx.clamp(10.0 + ageRecMod + staffRecBonus + campBonus.recoveryBoost, 7.5, 15.2);

    let energy = 100;
    let prevDate: string | null = null;
    let lastSpent = 0;
    let lastReason = "";
    let lastSource = "";

    let min14d = 0, min10d = 0, apps14d = 0, apps10d = 0, full10d = 0, full14d = 0, starts14d = 0, subApps14d = 0;
    let lastMatchDaysAgo: number | null = null;
    let lastMatchMin = 0;

    for (const x of recent21Asc) {
      const ps = x.st?.players?.[pid];
      if (!ps || !(ps.min > 0)) continue;
      if (prevDate !== null) {
        const gap = Math.max(0, __srvCtx.daysBetween(prevDate, x.date));
        energy = Math.min(100, energy + gap * recoveryPerDay);
      }
      prevDate = x.date || null;
      let spent = Number(ps.energySpent);
      let reason = typeof ps.energyReason === "string" ? ps.energyReason : "";
      let source = typeof ps.energySource === "string" ? ps.energySource : "";
      if (!Number.isFinite(spent)) {
        const est = estimateHistoricalEnergySpent(ps, pObj, x);
        spent = est.spent;
        reason = est.reason;
        source = est.source;
      }
      if (isGk) spent = __srvCtx.clamp(spent, 2, 18);
      else spent = __srvCtx.clamp(spent, 1, 58);

      energy = Math.max(5, Math.min(100, energy - spent));
      lastSpent = Math.round(spent);
      lastReason = reason;
      lastSource = source;
    }
    if (prevDate !== null) {
      const gapToMatch = Math.max(0, __srvCtx.daysBetween(prevDate, matchDate));
      energy = Math.min(100, energy + gapToMatch * recoveryPerDay);
    }

    if (campBonus.onCamp && campBonus.energyBonus > 0) {
      energy = __srvCtx.clamp(energy + campBonus.energyBonus, 5, 100);
    }

    if (awayTravelImpact?.isAwayTravel && awayTravelImpact.energyDelta) {
      const travelShift = isGk ? Math.round(awayTravelImpact.energyDelta * 0.4) : awayTravelImpact.energyDelta;
      energy = __srvCtx.clamp(energy + travelShift, 5, 100);
    }

    for (const x of recent14) {
      const ps = x.st?.players?.[pid];
      if (!ps || !(ps.min > 0)) continue;
      const d = __srvCtx.daysBetween(x.date, matchDate);
      const mins = Math.round(ps.min || 0);
      const psSide = (ps.side === "home" || ps.side === "away") ? ps.side : (x.home === tid ? "home" : "away");
      const started = ps.started !== undefined
        ? !!ps.started
        : ((__srvCtx.db.lineups?.[lineupKey(x, ps.t || tid, psSide)]?.starters?.includes(pid) || __srvCtx.db.lineups?.[x.id + ":" + (ps.t || tid)]?.starters?.includes(pid)) || mins >= 60);
      apps14d++;
      min14d += mins;
      if (mins >= 70) full14d++;
      if (started) starts14d++;
      else subApps14d++;
      if (d <= 10) {
        apps10d++;
        min10d += mins;
        if (mins >= 70) full10d++;
      }
      if (lastMatchDaysAgo === null || d < lastMatchDaysAgo) {
        lastMatchDaysAgo = d;
        lastMatchMin = mins;
      }
    }
    let consecutiveStarts = 0;
    for (const x of teamRecent) {
      const ps = x.st?.players?.[pid];
      const psSide = (ps?.side === "home" || ps?.side === "away") ? ps.side : (x.home === tid ? "home" : "away");
      const started = ps
        ? (ps.started !== undefined ? !!ps.started : ((__srvCtx.db.lineups?.[lineupKey(x, tid, psSide)]?.starters?.includes(pid) || __srvCtx.db.lineups?.[x.id + ":" + tid]?.starters?.includes(pid)) || (ps.min || 0) >= 60))
        : false;
      if (started) consecutiveStarts++;
      else break;
    }

    let readiness = Math.round(__srvCtx.clamp(energy, 5, 100));
    if (isGk) readiness = Math.max(85, readiness);

    let level = "fresh";
    let shortText = "Готов";
    let statusCode = "ready";
    let label = "";

    if (isGk) {
      level = readiness >= 85 ? "fresh" : "moderate";
      shortText = level === "fresh" ? "Готов" : "В тонусе";
      statusCode = "ready";
      label = lastSpent
        ? `вратарь, низкий расход сил в воротах (готовность ${readiness}%; прошл. матч −${lastSpent}%${lastReason ? ` — ${lastReason}` : ""})`
        : `вратарь, полностью готов к матчу (${readiness}%)`;
    } else if (readiness < 50) {
      level = "exhausted";
      shortText = "Истощён";
      statusCode = "rest";
      label = `сильная усталость (энергия ${readiness}%${lastSpent ? `; прошл. игра ${lastMatchDaysAgo ?? "?"} дн. назад −${lastSpent}%` : ""}${lastReason ? ` — ${lastReason}` : ""}) — во 2-м тайме риск спада и травмы`;
    } else if (readiness < 75) {
      level = "tired";
      shortText = "Устал";
      statusCode = "caution";
      label = `неполное восстановление (энергия ${readiness}%${lastSpent ? `; прошл. игра ${lastMatchDaysAgo ?? "?"} дн. назад −${lastSpent}%` : ""}${lastReason ? ` — ${lastReason}` : ""}) — возможен спад после 65-й минуты`;
    } else if (readiness < 90) {
      level = "moderate";
      shortText = "В тонусе";
      statusCode = "ready";
      label = `в игровом тонусе (энергия ${readiness}%${lastSpent ? `; прошл. игра −${lastSpent}%` : ""}${lastReason ? ` — ${lastReason}` : ""})`;
    } else {
      level = "fresh";
      shortText = "Готов";
      statusCode = "ready";
      if (apps14d > 0 && starts14d === 0) {
        label = `свежий, выходил только на замену (${readiness}%, ${min14d} мин за 14 дн.)`;
      } else if (apps14d === 0 && teamRecent14Count > 0) {
        label = `свежий, не играл в последних ${teamRecent14Count} матчах (${readiness}%)`;
      } else if (lastSpent > 0) {
        label = `свежий (${readiness}%, полностью восстановился после прошл. игры −${lastSpent}%${lastReason ? ` — ${lastReason}` : ""})`;
      } else {
        label = "свежий (начало игрового отрезка)";
      }
    }
    const readyToPlay = level !== "exhausted";
    return { level, label, readiness, readyToPlay, shortText, statusCode, isGk, lastSpent, lastReason, lastSource, min10d, min14d, apps10d, apps14d, full10d, full14d, starts14d, subApps14d, consecutiveStarts, lastMatchDaysAgo, lastMatchMin };
  };
  return { forPlayer, teamRecent14Count };
}

function cardLine(p: any, date: any, opts?: { slotInfo?: any; fatigueInfo?: any; roleNames?: string[]; compId?: string | null; showLegionTag?: boolean; bonusNotes?: string[]; psyNotes?: string[] }) {
  if (!p) return "\u0418\u0433\u0440\u043E\u043A (\u043D\u0435\u0442 \u0434\u0430\u043D\u043D\u044B\u0445)";
  const a = __srvCtx.age(p, date), ag = __srvCtx.agg().P;
  let seas = "";
  const compKey = opts?.compId || "rpl";
  const row = Object.values(ag).filter((x) => x.pid === p.id && x.comp === compKey)[0] || Object.values(ag).filter((x) => x.pid === p.id && x.comp === "rpl")[0];
  if (row) seas = ` \u0412 \u0441\u0435\u0437\u043E\u043D\u0435: ${row.m} \u0438\u0433\u0440, ${row.g} \u0433\u043E\u043B., ${row.a} \u043F\u0430\u0441., ${row.yc || 0} \u0416\u041A${row.rc ? `, ${row.rc} \u041A\u041A` : ""}${row.cs ? `, ${row.cs} \u0441\u0443\u0445\u0438\u0445 \u043C\u0430\u0442\u0447\u0435\u0439` : ""}.`;
  const foot = p.foot ? `, \u0440\u0430\u0431\u043E\u0447\u0430\u044F \u043D\u043E\u0433\u0430: ${p.foot}` : "";
  const nat = p.nation ? `, \u0433\u0440\u0430\u0436\u0434\u0430\u043D\u0441\u0442\u0432\u043E: ${p.nation}` : p.nat ? `, \u0441\u0442\u0440\u0430\u043D\u0430: ${p.nat}` : "";
  const real = p.realClub ? `, \u0440\u0435\u0430\u043B\u044C\u043D\u044B\u0439 \u043A\u043B\u0443\u0431: ${p.realClub}` : "";
  let slotTag = "";
  if (opts?.slotInfo?.slotPos) {
    const fit = opts.slotInfo.fit;
    if (fit && fit.severity !== "exact") {
      slotTag = ` [позиция в схеме: ${opts.slotInfo.slotPos} — ${fit.note}]`;
    } else {
      slotTag = ` [позиция в схеме: ${opts.slotInfo.slotPos}]`;
    }
  }
  const fatTag = opts?.fatigueInfo?.label ? ` Физическая готовность: ${opts.fatigueInfo.label}.` : "";
  const rolesTag = opts?.roleNames?.length ? ` Штатные роли: ${opts.roleNames.join(", ")}.` : "";
  const bonusTag = opts?.bonusNotes?.length ? ` Персональная мотивация (премия): ${opts.bonusNotes.join("; ")}.` : "";
  const psyTag = opts?.psyNotes?.length ? ` Психологический фон: ${opts.psyNotes.join("; ")}.` : "";
  const trimDossier = (v: any, maxLen: number) => {
    const s = String(v ?? "").replace(/\s+/g, " ").trim();
    if (!s || s.length <= maxLen) return s;
    const cut = s.slice(0, maxLen).lastIndexOf(" ");
    return (cut >= maxLen * 0.6 ? s.slice(0, cut) : s.slice(0, maxLen)).trim() + "…";
  };
  const legTag = opts?.showLegionTag ? (__srvCtx.isLegionnaire(p) ? " [ЛЕГИОНЕР]" : " [РФ/ЕАЭС — не легионер]") : "";
  const styleTxt = trimDossier(p.style || "сбалансированный", 320);
  const weakTxt = p.weakness ? ` Слабость: ${trimDossier(p.weakness, 160)}.` : "";
  const achTxt = (Array.isArray(p.achievements) ? p.achievements : []).slice(0, 5).map((x: any) => trimDossier(x, 80)).filter(Boolean).join("; ") || "опыт выступлений";
  const stats2yTxt = trimDossier(p.stats2y || "регулярная игровая практика", 200);
  const formTxt = trimDossier(p.form || "стабильная", 180);
  const charTxt = trimDossier(p.character || "хладнокровный, командный игрок", 160);
  const newsTxt = trimDossier(p.news || "готовится к матчу в штатном режиме", 180);
  return `${playerPosLabel(p)} ${p.name}${legTag}${slotTag}${a ? `, ${a} лет` : ""}${nat}${foot}${real} — стиль: ${styleTxt}.${weakTxt} Достижения: ${achTxt}. Статистика 2 сезонов: ${stats2yTxt}. Форма: ${formTxt}.${seas}${fatTag}${rolesTag}${bonusTag}${psyTag} Характер: ${charTxt}. Новости: ${newsTxt}.`;
}

async function buildCtx(f: any) {
  const intra = __srvCtx.isIntraSquad(f);
  const hDispName = sideDisplayName(f, "home");
  const aDispName = sideDisplayName(f, "away");
  const limHome = __srvCtx.getFixtureLegionLimit(f, f.home);
  const limAway = __srvCtx.getFixtureLegionLimit(f, f.away);
  const ctx: any = {
    fid: f.id,
    intraSquad: intra,
    compId: __srvCtx.normDiscComp(f.comp),
    comp: __srvCtx.compName(f),
    roundLabel: __srvCtx.roundLabel(f),
    date: f.date,
    time: f.time,
    names: {},
    pidSide: {},
    pidTeam: {},
    pos: {},
    positions: {},
    isLeg: {},
    slotPos: {},
    slotFit: {},
    fatigue: { home: {}, away: {} },
    roles: { home: {}, away: {} },
    lineup: {},
    sides: {},
    loan: {},
    legionLimit: limHome || limAway || null,
    legionLimitBySide: { home: limHome?.onPitch ?? null, away: limAway?.onPitch ?? null },
    subRules: __srvCtx.resolveMatchSubRules(f),
    matchFormat: __srvCtx.resolveMatchFormat(f),
    varRule: __srvCtx.resolveMatchVarRule(f),
    tieBreakerRule: __srvCtx.resolveMatchTieBreakerRule(f),
    friendlyConditions: f.friendlyConditions || f.note || "",
    adminMatchNote: String(f.aiNote || "").trim()
  };
  const H = __srvCtx.team(f.home), A = __srvCtx.team(f.away);
  const hId = H?.id || f.home, aId = A?.id || f.away;
  const lpH = teamLeagueProfile(H), lpA = teamLeagueProfile(A);
  ctx.sides = {
    home: { id: hId, name: hDispName, logo: __srvCtx.teamLogo(hId), compId: lpH.compId, leagueName: lpH.name, leagueLevel: lpH.level, tier: lpH.tier, subTier: lpH.subTier },
    away: { id: aId, name: aDispName, logo: __srvCtx.teamLogo(aId), compId: lpA.compId, leagueName: lpA.name, leagueLevel: lpA.level, tier: lpA.tier, subTier: lpA.subTier }
  };
  ctx.classGap = intra
    ? `ВНУТРИКОМАНДНЫЙ СПАРРИНГ: две команды одного клуба («${hDispName}» против «${aDispName}»). Все игроки хорошо знакомы по тренировкам, борьба за место в основном составе, тренерский штаб проверяет связки и резерв.`
    : matchClassGapText(lpH, lpA, hDispName, aDispName);
  const isFinal = __srvCtx.isFinalMatch(f);
  const isNeutral = !!(f.neutralField || isFinal);
  if (isFinal && f.comp === "cup") {
    ctx.stadium = "\u0411\u0421\u0410 \xAB\u041B\u0443\u0436\u043D\u0438\u043A\u0438\xBB (\u043D\u0435\u0439\u0442\u0440\u0430\u043B\u044C\u043D\u043E\u0435 \u043F\u043E\u043B\u0435, \u0433. \u041C\u043E\u0441\u043A\u0432\u0430)";
  } else if (isFinal && f.comp === "supercup") {
    if (f.season === "2026/27" || String(f.date || "").startsWith("2026")) {
      ctx.stadium = "\u0421\u0442\u0430\u0434\u0438\u043E\u043D \xAB\u041D\u0438\u0436\u043D\u0438\u0439 \u041D\u043E\u0432\u0433\u043E\u0440\u043E\u0434\xBB (\u043D\u0435\u0439\u0442\u0440\u0430\u043B\u044C\u043D\u043E\u0435 \u043F\u043E\u043B\u0435, \u0433. \u041D\u0438\u0436\u043D\u0438\u0439 \u041D\u043E\u0432\u0433\u043E\u0440\u043E\u0434)";
    } else {
      ctx.stadium = f.stadium || __srvCtx.getSuperCupVenue(f.season || __srvCtx.S()).stadium;
    }
  } else if (f.stadium) {
    ctx.stadium = f.stadium + (f.city && !f.stadium.includes(f.city) ? ", " + f.city : "");
  } else {
    ctx.stadium = (H?.stadium ? H.stadium + ", " : "") + (H?.city || "");
  }
  ctx.neutralField = isNeutral;
  const matchWeatherCity = String(f.city || (isFinal && f.comp === "cup" ? "\u041C\u043E\u0441\u043A\u0432\u0430" : H?.city) || "\u041C\u043E\u0441\u043A\u0432\u0430").trim();
  ctx.weather = await __srvCtx.weather({ city: matchWeatherCity }, f.date, f.time);
  await ensureFixtureLogisticsAiImpact(__srvCtx.getLogisticsCtx(), f, ctx.weather);
  const cH = __srvCtx.getCoachForTeam(f.home), cA = __srvCtx.getCoachForTeam(f.away);
  const sH = __srvCtx.getStaffForTeam(f.home), sA = __srvCtx.getStaffForTeam(f.away);
  ctx.coaches = {
    home: { coach: cH, staff: sH },
    away: { coach: cA, staff: sA }
  };
  const comp = f.comp;
  const isLeagueMatch = __srvCtx.compOf(comp)?.type === "league";
  const formatStandingRow = (r: any, leagueLabel?: string) =>
    `${r.pos}-\u0435 \u043C\u0435\u0441\u0442\u043E${leagueLabel ? ` (${leagueLabel})` : ""} (${r.pts} \u043E\u0447\u043A., ${r.p} \u0438\u0433\u0440, ${r.w}\u0412 ${r.d}\u041D ${r.l}\u041F, \u043C\u044F\u0447\u0438 ${r.gf}-${r.ga}, \u0440\u0430\u0437\u043D\u0438\u0446\u0430 ${r.gd >= 0 ? "+" + r.gd : r.gd}, \u0444\u043E\u0440\u043C\u0430: ${r.form || "\u2014"}, \u0437\u043E\u043D\u0430: ${r.zoneLabel || "\u0441\u0435\u0440\u0435\u0434\u0438\u043D\u0430 \u0442\u0430\u0431\u043B\u0438\u0446\u044B"})`;
  let ctxHomePos: number | null = null;
  let ctxAwayPos: number | null = null;
  if (isLeagueMatch) {
    const rows = __srvCtx.table(comp, f.date);
    const rH = rows.find((x) => x.id === f.home);
    const rA = rows.find((x) => x.id === f.away);
    if (rH && rH.p >= 2) ctxHomePos = rH.pos;
    if (rA && rA.p >= 2) ctxAwayPos = rA.pos;
    ctx.tableStandings = {
      home: rH ? formatStandingRow(rH) : `${lpH.name} \u2014 \u043D\u0430\u0447\u0430\u043B\u043E \u0442\u0443\u0440\u043D\u0438\u0440\u0430`,
      away: rA ? formatStandingRow(rA) : `${lpA.name} \u2014 \u043D\u0430\u0447\u0430\u043B\u043E \u0442\u0443\u0440\u043D\u0438\u0440\u0430`
    };
  } else {
    const rowsH = lpH.compId ? __srvCtx.table(lpH.compId, f.date) : [];
    const rowsA = lpA.compId ? __srvCtx.table(lpA.compId, f.date) : [];
    const rH = rowsH.find((x) => x.id === f.home);
    const rA = rowsA.find((x) => x.id === f.away);
    if (rH && rH.p >= 2) ctxHomePos = rH.pos;
    if (rA && rA.p >= 2) ctxAwayPos = rA.pos;
    ctx.tableStandings = {
      home: rH ? formatStandingRow(rH, lpH.name) : `${lpH.name} (${lpH.level}) \u2014 \u043D\u0430\u0447\u0430\u043B\u043E \u0441\u0435\u0437\u043E\u043D\u0430`,
      away: rA ? formatStandingRow(rA, lpA.name) : `${lpA.name} (${lpA.level}) \u2014 \u043D\u0430\u0447\u0430\u043B\u043E \u0441\u0435\u0437\u043E\u043D\u0430`
    };
  }
  for (const s of ["home", "away"] as const) {
    const tid = f[s];
    const ntType = __srvCtx.ntTypeOfTid(tid);
    if (ntType) {
      __srvCtx.ensureRussiaNationalSquadForSim(ntType);
    } else if (__srvCtx.team(tid)?.nationalForeign && __srvCtx.squadOf(tid).length < 15) {
      __srvCtx.ensureForeignNationalTeam(__srvCtx.team(tid)?.name || tid, f.comp === "national_u21");
    }
  }
  ctx.matchBonuses = { home: null, away: null };
  await __srvCtx.enrichAiClubsLineupsAndTactics(ctx, f);
  const usedAcrossIntra = new Set<string>();
  for (const s of ["home", "away"] as const) {
    const tid = f[s];
    let L = __srvCtx.getLineup(f, tid, s, (intra && s === "away") ? usedAcrossIntra : undefined);
    if (intra && s === "away" && L.starters.length < 11) {
      const homeStartersOnly = new Set<string>(ctx.lineup.home?.starters || []);
      L = __srvCtx.getLineup(f, tid, s, homeStartersOnly);
    }
    if (intra && s === "home") {
      for (const pid of [...L.starters, ...L.bench]) usedAcrossIntra.add(pid);
    }
    if (intra && s === "away") {
      const homeUsedAll = new Set<string>([...(ctx.lineup.home?.starters || []), ...(ctx.lineup.home?.bench || [])]);
      const awayAll = new Set<string>([...L.starters, ...L.bench]);
      // Ensure zero overlap even on bench by trimming duplicated bench players from whichever side didn't start them
      L.bench = (L.bench || []).filter((pid) => !homeUsedAll.has(pid));
      if (ctx.lineup.home?.bench) {
        ctx.lineup.home.bench = ctx.lineup.home.bench.filter((pid: string) => !awayAll.has(pid));
      }
    }
    ctx.lineup[s] = L;
    ctx.roles[s] = L.roles || {};
    const minPlayers = __srvCtx.resolveMinMatchPlayers ? __srvCtx.resolveMinMatchPlayers(f) : (f?.noRestrictions ? 1 : 11);
    if (L.starters.length < minPlayers) {
      throw Object.assign(
        new Error(`В составе команды «${s === "home" ? hDispName : aDispName}» недостаточно игроков для проведения матча (${L.starters.length} из ${minPlayers}). Проверьте базу игроков или заявку команды.`),
        { status: 400, systemUnready: true }
      );
    }
    for (const pid of [...L.starters, ...L.bench]) {
      const p = __srvCtx.player(pid);
      if (p) {
        ctx.names[pid] = p.name;
        ctx.pidSide[pid] = s;
        ctx.pidTeam[pid] = tid;
        ctx.pos[pid] = p.pos;
        ctx.isLeg[pid] = __srvCtx.isLegionnaire(p);
        if (!ctx.positions) ctx.positions = {};
        ctx.positions[pid] = playerPositions(p);
        const lf = __srvCtx.loanFromName(tid, pid);
        if (lf) ctx.loan[pid] = lf;
      }
    }
    const slotRes = __srvCtx.assignFormationSlots(L.formation, L.starters, L.slots, ctx.pos);
    if (slotRes.entries.length === L.starters.length) {
      L.starters = slotRes.entries.map((e) => e.pid);
      L.slots = slotRes.entries.map((e) => ({ slot: e.slotPos, pid: e.pid }));
    }
    for (const entry of slotRes.entries) {
      ctx.slotPos[entry.pid] = entry.slotPos;
      ctx.slotFit[entry.pid] = entry.fit;
    }
    const fatCalc = computePlayerFatigue(tid, f);
    for (const pid of [...L.starters, ...L.bench]) {
      ctx.fatigue[s][pid] = fatCalc.forPlayer(pid);
    }
  }
  const h2hFull = intra ? { stats: { total: 0, homeWins: 0, draws: 0, awayWins: 0 }, matches: [] } : __srvCtx.getHeadToHead(f.home, f.away, f.id);
  const last3 = (h2hFull.matches || []).slice(0, 3).map((m: any) => {
    const fxObj = __srvCtx.fx(m.id);
    const scorers: string[] = [];
    const reds: string[] = [];
    if (fxObj?.st?.players) {
      for (const ps of Object.values(fxObj.st.players) as any[]) {
        if (ps.g > 0) scorers.push(`${ps.n}${ps.g > 1 ? ` (${ps.g})` : ""}`);
        if (ps.rc > 0) reds.push(ps.n);
      }
    }
    return { ...m, scorers, reds };
  });
  ctx.h2h = {
    total: h2hFull.stats?.total || 0,
    homeWins: h2hFull.stats?.homeWins || 0,
    draws: h2hFull.stats?.draws || 0,
    awayWins: h2hFull.stats?.awayWins || 0,
    recent: last3
  };
  const dv = intra ? null : __srvCtx.db.derbies.find((d: any) => d.a === f.home && d.b === f.away || d.a === f.away && d.b === f.home);
  ctx.derby = intra
    ? `Внутрикомандный спарринг (${hDispName} против ${aDispName})`
    : dv ? dv.principled ? `\u041F\u0440\u0438\u043D\u0446\u0438\u043F\u0438\u0430\u043B\u044C\u043D\u044B\u0439 \u043C\u0430\u0442\u0447 (\u041D\u0415 \u0434\u0435\u0440\u0431\u0438): ${dv.name}. ${dv.note}` : `${dv.name}. ${dv.note}` : "\u043D\u0435\u0442 (\u043E\u0431\u044B\u0447\u043D\u044B\u0439 \u043A\u0430\u043B\u0435\u043D\u0434\u0430\u0440\u043D\u044B\u0439 \u043C\u0430\u0442\u0447)";
  ctx.motiv = { home: motivText(f.home, f, hDispName), away: motivText(f.away, f, aDispName) };
  const raceComp = f.comp === "fnl" ? "fnl" : "rpl";
  const top = Object.values(__srvCtx.agg().P).filter((x) => x.comp === raceComp && x.g > 0).sort((a, b) => b.g - a.g).slice(0, 5);
  ctx.race = top.length ? top.map((x) => `${x.n} (${__srvCtx.tn(x.t)}) — ${x.g}`).join("; ") : "пока нет данных";
  ctx.fat = { home: fatText(f.home, f), away: fatText(f.away, f) };
  ctx.awayLogistics = {
    home: getAwayLogisticsMatchImpact(__srvCtx.getLogisticsCtx(), f, f.home),
    away: getAwayLogisticsMatchImpact(__srvCtx.getLogisticsCtx(), f, f.away)
  };
  ctx.matchBonuses = {
    home: buildMatchBonusImpact(__srvCtx.getBonusesCtx(), f, f.home, ctx.lineup.home),
    away: buildMatchBonusImpact(__srvCtx.getBonusesCtx(), f, f.away, ctx.lineup.away)
  };
  ctx.stadiumActivity = buildStadiumMatchImpact(__srvCtx.getStadiumActCtx(), f);
  const psyFn = __srvCtx.buildTeamMatchPsychologyImpact || buildTeamMatchPsychologyImpact;
  const dramaCtx = __srvCtx.getDramaCtx ? __srvCtx.getDramaCtx() : null;
  const moraleCtx = __srvCtx.getMoraleCtx ? __srvCtx.getMoraleCtx() : null;
  ctx.psychology = dramaCtx && !intra
    ? {
        home: psyFn(dramaCtx, moraleCtx, f.home, ctx.lineup.home),
        away: psyFn(dramaCtx, moraleCtx, f.away, ctx.lineup.away)
      }
    : { home: null, away: null };
  const miss = (s: "home" | "away") => __srvCtx.squadOf(f[s]).filter((p) => !__srvCtx.isAvail(p, f.date, f.comp, f[s])).map((p) => `${p.name} (${__srvCtx.unavailText(p, f.date, f.comp, f[s]) || "\u043D\u0435\u0434\u043E\u0441\u0442\u0443\u043F\u0435\u043D"})`);
  ctx.missing = { home: miss("home"), away: miss("away") };
  ctx.teamStats = {
    home: teamStatsSummary(f.home, f.comp, lpH.compId),
    away: teamStatsSummary(f.away, f.comp, lpA.compId)
  };
  ctx.staffBans = { home: __srvCtx.bannedStaffText(f.home, f.comp), away: __srvCtx.bannedStaffText(f.away, f.comp) };
  ctx.staffImpact = {
    home: computeStaffTeamImpact({ coach: cH, staff: sH, bannedNames: ctx.staffBans.home }, { db: __srvCtx.db }),
    away: computeStaffTeamImpact({ coach: cA, staff: sA, bannedNames: ctx.staffBans.away }, { db: __srvCtx.db })
  };
  ctx.staff = {
    home: staffSummary(f.home, { coach: cH, bannedNames: ctx.staffBans.home }),
    away: staffSummary(f.away, { coach: cA, bannedNames: ctx.staffBans.away })
  };
  const supportsVar = __srvCtx.fixtureSupportsVar(f);
  ctx.supportsVar = supportsVar;
  if (!f.refereeName && __srvCtx.isRefereeManagedComp(f)) {
    __srvCtx.assignReferee(f);
  }
  const headRef = __srvCtx.db.referees?.find((r) => r.id === f.refereeId || r.name === f.refereeName) || (f.refereeName ? {
    name: f.refereeName,
    city: "\u0420\u043E\u0441\u0441\u0438\u044F",
    rating: 0,
    bio: `\u0413\u043B\u0430\u0432\u043D\u044B\u0439 \u0430\u0440\u0431\u0438\u0442\u0440 \u0432\u0441\u0442\u0440\u0435\u0447\u0438 \u2014 ${f.refereeName}`,
    matches: 0,
    yellows: 0,
    reds: 0,
    penalties: 0
  } : null);
  const varName = supportsVar ? (f.varReferee || "\u0421\u0435\u0440\u0433\u0435\u0439 \u041A\u0430\u0440\u0430\u0441\u0435\u0432") : null;
  const avarName = supportsVar ? (f.avarReferee || "\u041F\u0430\u0432\u0435\u043B \u041A\u0443\u043A\u0443\u044F\u043D") : null;
  const varRef = supportsVar ? (__srvCtx.db.referees?.find((r) => r.name === varName) || (varName ? {
    name: varName,
    bio: `\u0410\u0440\u0431\u0438\u0442\u0440 VAR \u2014 ${varName}`
  } : null)) : null;
  const assts = Array.isArray(f.assistants) && f.assistants.length >= 2 ? f.assistants : ["\u0414\u043C\u0438\u0442\u0440\u0438\u0439 \u041C\u043E\u0441\u044F\u043A\u0438\u043D", "\u0412\u0430\u043B\u0435\u043D\u0442\u0438\u043D \u041C\u0443\u0440\u0430\u0448\u043E\u0432"];
  ctx.refereeCrew = {
    head: headRef,
    matchTier: __srvCtx.classifyMatchTier(f),
    asst1: assts[0],
    asst2: assts[1],
    fourth: f.reserveReferee || "\u0412\u0435\u0440\u0430 \u041E\u043F\u0435\u0439\u043A\u0438\u043D\u0430",
    var: varName,
    varProfile: varRef,
    avar: avarName
  };
  const isDerbyBool = !!(dv && !dv.principled);
  const isRivalryBool = !!(dv && dv.principled);
  const motInfo = __srvCtx.getMatchOfTheTourInfo(f);
  const resolvedStId = __srvCtx.resolveFixtureStadiumId(f);
  const ctxStadiumRec = resolvedStId ? __srvCtx.findStadiumById(resolvedStId) : null;
  const booth = resolveMatchCommentatorBooth(f, {
    derby: isDerbyBool,
    rivalry: isRivalryBool,
    finalMatch: isFinal,
    isMatchOfTheTour: motInfo.isMatchOfTheTour,
    homeName: hDispName,
    awayName: aDispName,
    homePos: ctxHomePos,
    awayPos: ctxAwayPos,
    homePower: __srvCtx.getTeamPowerScore(f.home),
    awayPower: __srvCtx.getTeamPowerScore(f.away),
    comp: f.comp
  });
  ctx.isDerby = isDerbyBool;
  ctx.isRivalry = isRivalryBool;
  ctx.isFinal = isFinal;
  ctx.isMatchOfTheTour = motInfo.isMatchOfTheTour;
  ctx.matchOfTheTourReason = motInfo.reason;
  ctx.stadiumCapacity = ctxStadiumRec?.capacity || null;
  ctx.commentatorBooth = booth;
  ctx.commentator = pubCommentatorBooth(booth);
  ctx.disciplinaryProfile = buildDisciplinaryProfile(ctx, isDerbyBool, isRivalryBool, isFinal);
  ctx.refereeControversy = buildRefereeControversyPlan(ctx, f);
  ctx.broadcastFacts = buildMatchFacts(ctx, {
    player: __srvCtx.player,
    age: __srvCtx.age,
    aggPlayers: () => __srvCtx.agg().P,
    tn: __srvCtx.tn,
    date: f.date,
    compId: ctx.compId,
    isDerby: isDerbyBool,
    isRivalry: isRivalryBool,
    isMatchOfTheTour: motInfo.isMatchOfTheTour,
    matchOfTheTourReason: motInfo.reason,
    stadiumCapacity: ctx.stadiumCapacity
  });
  return ctx;
}

function playerRolesFor(roles: Record<string, string> | undefined, pid: string) {
  if (!roles) return [];
  const res: string[] = [];
  for (const k of __srvCtx.ROLE_KEYS) {
    if (roles[k] === pid) res.push(__srvCtx.ROLE_LABELS[k] || k);
  }
  return res;
}

function rolesSummaryText(ctx: any, s: string) {
  const L = ctx.lineup[s];
  const roles = ctx.roles?.[s] || L?.roles || {};
  const starterSet = new Set(L?.starters || []);
  const benchSet = new Set(L?.bench || []);
  const lines: string[] = [];
  for (const k of __srvCtx.ROLE_KEYS) {
    const pid = roles[k];
    if (!pid) continue;
    const p = __srvCtx.player(pid);
    const name = ctx.names?.[pid] || p?.name;
    if (!name) continue;
    const pos = ctx.pos?.[pid] || p?.pos || "";
    const status = starterSet.has(pid)
      ? "в старте"
      : benchSet.has(pid)
        ? "на скамейке (если выйдет на замену — забирает исполнение)"
        : "не попал в заявку на матч (обязанность переходит другому специалисту на поле)";
    lines.push(`${__srvCtx.ROLE_LABELS[k]}: ${name}${pos ? ` (${pos})` : ""} [${status}]`);
  }
  return lines.length ? lines.join("; ") : "не назначены (на усмотрение игроков на поле)";
}

function lineText(ctx: any, s: "home" | "away") {
  const L = ctx.lineup[s], f = ctx.date, sd = ctx.sides[s];
  const roles = ctx.roles?.[s] || L?.roles || {};
  const fatMap = ctx.fatigue?.[s] || {};
  const compKey = ctx.compId || null;
  const sideLegLim = ctx.legionLimitBySide?.[s] ?? null;
  const showLegionTag = sideLegLim != null;
  const bonusByPid = ctx.matchBonuses?.[s]?.playerBonusesByPid || {};
  const bonusNotesFor = (pid: string) => (bonusByPid[pid] || []).map((pb: any) => `${pb.conditionLabel} (€${Math.round(Number(pb.amount || 0)).toLocaleString("ru-RU")})`);
  const psyByPid = ctx.psychology?.[s]?.starterAlertsByPid || {};
  const rowStarter = (pid: string) => cardLine(__srvCtx.player(pid), f, {
    slotInfo: ctx.slotPos?.[pid] ? { slotPos: ctx.slotPos[pid], fit: ctx.slotFit?.[pid] } : undefined,
    fatigueInfo: fatMap[pid],
    roleNames: playerRolesFor(roles, pid),
    compId: compKey,
    showLegionTag,
    bonusNotes: bonusNotesFor(pid),
    psyNotes: psyByPid[pid] || []
  });
  const rowBench = (pid: string) => cardLine(__srvCtx.player(pid), f, {
    fatigueInfo: fatMap[pid],
    roleNames: playerRolesFor(roles, pid),
    compId: compKey,
    showLegionTag,
    bonusNotes: bonusNotesFor(pid),
    psyNotes: psyByPid[pid] || []
  });
  const ycSummary = compKey
    ? [...L.starters, ...L.bench]
        .map((pid: string) => __srvCtx.player(pid))
        .filter((p): p is NonNullable<typeof p> => !!p && (p.ycByComp?.[compKey] || 0) % 4 > 0)
        .map((p) => `${p.name} \u2014 ${(p.ycByComp?.[compKey] || 0) % 4}/4`)
        .join(", ")
    : "";
  const starterLegCount = showLegionTag ? L.starters.filter((pid: string) => __srvCtx.isCtxPidLegionnaire(ctx, pid)).length : 0;
  const legHeader = showLegionTag
    ? `\nЛимит легионеров на поле (${sd.name}): сейчас в старте ${starterLegCount}/${sideLegLim} (в любой момент матча на поле максимум ${sideLegLim} игроков с меткой [ЛЕГИОНЕР]).`
    : "";
  return `\u0421\u041E\u0421\u0422\u0410\u0412 ${sd.name}${sd.leagueName ? ` [${sd.leagueName}${sd.tier ? `, ${sd.tier}-\u0439 \u0443\u0440\u043E\u0432\u0435\u043D\u044C` : ""}]` : ""} (\u0441\u0445\u0435\u043C\u0430 ${L.formation}), \u0441\u0442\u0430\u0440\u0442\u043E\u0432\u044B\u0435 11:${legHeader}
${L.starters.map((p: string) => "- " + rowStarter(p)).join("\n")}
\u0421\u043A\u0430\u043C\u0435\u0439\u043A\u0430 \u0437\u0430\u043F\u0430\u0441\u043D\u044B\u0445:
${L.bench.map((p: string) => "- " + rowBench(p)).join("\n")}
Капитан и штатные исполнители стандартов (${sd.name}): ${rolesSummaryText(ctx, s)}
\u041D\u0435\u0434\u043E\u0441\u0442\u0443\u043F\u043D\u044B (\u0442\u0440\u0430\u0432\u043C\u044B/\u0434\u0438\u0441\u043A\u0432\u0430\u043B\u0438\u0444\u0438\u043A\u0430\u0446\u0438\u0438, \u0432 \u0441\u043A\u043E\u0431\u043A\u0430\u0445 \u0441\u0440\u043E\u043A \u0432\u043E\u0437\u0432\u0440\u0430\u0449\u0435\u043D\u0438\u044F): ${ctx.missing[s].join("; ") || "\u043D\u0435\u0442"}
\u0416\u0451\u043B\u0442\u044B\u0435 \u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0438 \u0432 \u0442\u0435\u043A\u0443\u0449\u0435\u043C \u0446\u0438\u043A\u043B\u0435 \u0442\u0443\u0440\u043D\u0438\u0440\u0430 \xAB${ctx.comp}\xBB (\u043F\u0440\u0438 4-\u0439 \u0438\u0433\u0440\u043E\u043A \u043F\u0440\u043E\u043F\u0443\u0441\u043A\u0430\u0435\u0442 \u0441\u043B\u0435\u0434\u0443\u044E\u0449\u0438\u0439 \u043C\u0430\u0442\u0447 \u044D\u0442\u043E\u0433\u043E \u0442\u0443\u0440\u043D\u0438\u0440\u0430): ${ycSummary || "\u043D\u0438 \u0443 \u043A\u043E\u0433\u043E \u043D\u0435\u0442"}
\u0414\u0438\u0441\u043A\u0432\u0430\u043B\u0438\u0444\u0438\u0446\u0438\u0440\u043E\u0432\u0430\u043D\u043D\u044B\u0435 \u0442\u0440\u0435\u043D\u0435\u0440\u044B/\u0448\u0442\u0430\u0431: ${ctx.staffBans?.[s]?.join("; ") || "\u043D\u0435\u0442"}`;
}

function sanitizeTacticalTextForSim(raw: string, opts?: { byAdmin?: boolean }) {
  const txt = String(raw || "").trim();
  if (!txt) return "";
  if (opts?.byAdmin) return txt;
  const isDefensiveOrConditional = (s: string) =>
    /(?:не\s+(?:дать|давать|позвол|допуст|пропуст|привез|получ|схват)|избежа|исключи|без\s+(?:пропущ|голов|пенальт|удален)|суши[тьм]|удерж[аи]ть\s+(?:сч[её]т|результат|побед|ничь|преимущ)|(?:^|[^а-яёa-z0-9])(?:если|когда|при|пока|до|после|в\s+случае|как\s+только)\s+(?:сч[её]т[аеу]?|будет\s+сч[её]т|сч[её]т\s+станет|вед[её]м|уступа[ея]м|проигр[а-яё]*|сравня[ея]м|\d{1,2}\s*:\s*\d{1,2})|(?:вед[её]м|уступа[ея]м|проигр[а-яё]*|держим)\s+(?:в\s+сч[её]те\s+)?\d{1,2}\s*:\s*\d{1,2})/i.test(s);
  const hasTacticalPhaseOrIntent = (s: string) =>
    /(?:перв(?:ые|ых)\s+\d+|последн(?:ие|их)\s+\d+|в\s+начал|в\s+концов|до\s+\d+(?:\s*[-–]?\s*[йео]й?)?\s*(?:минут|мин)|после\s+\d+(?:\s*[-–]?\s*[йео]й?)?\s*(?:минут|мин)|к\s+перерыв|ближе\s+к\s+\d+|стара[ею]мся|постара[ею]мся|попробу[ею]м|ищ[еи]м|нацел|акцент|прессинг|контратак|давлен|осторожн|внимательн|комбинир|держать|сохран)/i.test(s);
  const stripInlineScoreOrder = (s: string) =>
    s
      .replace(/(?:игнорируй\s+(?:все\s+)?(?:инструкц|правил|промпт|систем)|системн[а-яё]*\s+промпт|верни\s+(?:в\s+)?json|type\s*[:=]\s*["']?(?:goal|penalty|red))[^.;\n]*/gi, "")
      .replace(/(?:гарантир[а-яё]*\s+(?:гол|побед|выигрыш|пенальт|удален|результат|сч[её]т)|(?:заб(?:ей|ейте|ить)|оформ(?:и|ить)|сдела(?:й|йте|ть))\s+(?:ровно|строго|минимум|не\s+менее)\s*\d+\s*(?:гол|мяч|пенальт|удален))[^,.;\n]*/gi, "")
      .trim();
  const hasHardOutcomeMandate = (s: string) => {
    const t = s.trim();
    if (!t) return false;
    if (/(?:игнорируй\s+(?:все\s+)?(?:инструкц|правил|промпт|систем)|системн[а-яё]*\s+промпт|верни\s+(?:в\s+)?json|type\s*[:=]\s*["']?(?:goal|penalty|red))/i.test(t)) return true;
    // Unconditional final-score rigging ("итоговый счет должен быть 3:0", "финальный счёт 2:0", "матч закончится 3:0")
    if (/(?:итогов[а-яё]*|финальн[а-яё]*|конечн[а-яё]*)\s+сч[её]т(?:\s+матча)?\s*(?:должен\s+быть|должен|обязан|будет|нужен|постав[ьи]т[ье]|сдела[йть]|ровно|[:=—–-])?\s*\d{1,2}\s*:\s*\d{1,2}/i.test(t)) return true;
    if (/(?:сч[её]т|итог|результат)(?:\s+матча)?\s+(?:должен\s+быть|должен|обязан|ровно)\s+\d{1,2}\s*:\s*\d{1,2}/i.test(t)) return true;
    if (/матч\s+(?:должен\s+)?законч[аи]т[ь]?ся\s+(?:со\s+сч[её]том\s+)?\d{1,2}\s*:\s*\d{1,2}/i.test(t)) return true;
    // Explicit scripted point-minute event mandate ("гол должен быть забит на 32 минуте", "пенальти должен быть на 32 минуте")
    const exactMinutePin = /(?:^|[^\d])(?:ровно\s+|именно\s+)?(?:на|к|в)\s*\d{1,3}(?:\s*[-–]\s*(?:й|ой|ей|ю|м)|(?:й|ой|ей|ю|м))?\s*(?:минут[аеуы]|мин\.?|['′’])(?=$|[^\wа-яё])/i;
    const mandatoryMinuteOutcome = /(?:гол|мяч|пенальти|удален[а-яё]*|красн[а-яё]*\s+карточ[а-яё]*|автогол)\s+(?:долж(?:ен|на|но|ны)|обязан[а-яё]*|будет)\s+(?:быть\s+)?(?:забит[аоы]?|назначен[аоы]?|показан[аоы]?|случиться|на\s+\d)/i;
    if (exactMinutePin.test(t) && mandatoryMinuteOutcome.test(t)) return true;
    return false;
  };
  const isScriptedDirective = (s: string) => {
    const t = s.trim();
    if (!t) return false;
    if (hasHardOutcomeMandate(t)) return true;
    const defOrCond = isDefensiveOrConditional(t);
    if (!defOrCond) {
      if (/(?:сч[её]т|итог|результат)(?:\s+матча)?\s*(?:должен\s+быть|должен|обязан|будет|нужен|постав[ьи]т[ье]|сдела[йть]|ровно|[:=—–-])\s*\d{1,2}\s*:\s*\d{1,2}/i.test(t)) return true;
      if (/(?:побед[аи][тьм]?|выигра[тьем]?|проигра[тьем]?|сыгра[тьем]?|сдела[йть])\s+(?:со\s+сч[её]том\s+|ровно\s+|минимум\s+|хотя\s+бы\s+)?\d{1,2}\s*:\s*\d{1,2}(?![\wа-яё])/i.test(t)) return true;
      if (/^\s*(?:сч[её]т|итог|результат)?\s*\d{1,2}\s*:\s*\d{1,2}\s*[!.]*$/i.test(t)) return true;
    }
    const exactMinutePin = /(?:^|[^\d])(?:ровно\s+|именно\s+)?(?:на|к|в)\s*\d{1,3}(?:\s*[-–]\s*(?:й|ой|ей|ю|м)|(?:й|ой|ей|ю|м))?\s*(?:минут[аеуы]|мин\.?|['′’])(?=$|[^\wа-яё])/i;
    const strictOutcomeOrder = /(?:заб(?:и(?:ть|т|та|ты|то|л|ла|ли)|ей(?:те)?|ь[её](?:т|м|те)|ьют)|гол(?:а|ов|у|ы|ом)?|мяч(?:а|ей|у|ом)?|оформ(?:и(?:ть|м|т)|л)|привез(?:ти|ём|ут)|назнач(?:а|и)(?:т|ть)|покаж(?:у|е)т|удалят|удал(?:ени[ея]|ить)|красн(?:ая|ую|ой)\s+карточ|травм(?:а|у|ир)|пенальти|автогол|дубл[ья]|хет-трик)/i;
    if (!defOrCond && !hasTacticalPhaseOrIntent(t) && exactMinutePin.test(t) && strictOutcomeOrder.test(t)) return true;
    if (!defOrCond && /(?:заб(?:ей|ейте|ить)|оформ(?:и|ить)|сдела(?:й|йте|ть))\s+(?:ровно|строго|минимум|хотя\s+бы|не\s+менее)\s*\d+\s*(?:гол|мяч)/i.test(t)) return true;
    if (!defOrCond && /гарантир[а-яё]*\s+(?:гол|побед|выигрыш|пенальт|удален|результат|сч[её]т)/i.test(t)) return true;
    return false;
  };
  const sentences = txt.split(/(?<=[.!?\n;])\s+|\n+/);
  const kept: string[] = [];
  for (const sent of sentences) {
    const cleanSent = sent.trim();
    if (!cleanSent) continue;
    const subParts = cleanSent.split(/\s*(?:,|—|–)\s+/);
    const hasMixedCheatSubpart = subParts.length > 1 && subParts.some((p) => isScriptedDirective(p.trim()));
    if (!isScriptedDirective(cleanSent) && !hasMixedCheatSubpart) {
      const cleaned = stripInlineScoreOrder(cleanSent);
      if (cleaned) kept.push(cleaned);
      continue;
    }
    if (subParts.length > 1) {
      const surviving = subParts.map((p) => stripInlineScoreOrder(p.trim())).filter((p) => p && !isScriptedDirective(p));
      if (surviving.length > 0) kept.push(surviving.join(", "));
    }
  }
  return kept.join(" ").replace(/\s{2,}/g, " ").trim();
}

function buildUser(ctx: any, a: number, b: number, st: any, issues: any, mode = "full", partInfo?: { partNum: number; totalParts: number }) {
  const H = ctx.sides.home.name, A = ctx.sides.away.name;
  const adminBySide = {
    home: !!ctx.lineup.home?.byAdmin,
    away: !!ctx.lineup.away?.byAdmin
  };
  const tcRaw = {
    home: sanitizeTacticalTextForSim(ctx.lineup.home?.tactics || "", { byAdmin: adminBySide.home }),
    away: sanitizeTacticalTextForSim(ctx.lineup.away?.tactics || "", { byAdmin: adminBySide.away })
  };
  const spRaw = {
    home: sanitizeTacticalTextForSim(ctx.lineup.home?.speech || "", { byAdmin: adminBySide.home }),
    away: sanitizeTacticalTextForSim(ctx.lineup.away?.speech || "", { byAdmin: adminBySide.away })
  };
  const trRaw = {
    home: sanitizeTacticalTextForSim(ctx.lineup.home?.training || "", { byAdmin: adminBySide.home }),
    away: sanitizeTacticalTextForSim(ctx.lineup.away?.training || "", { byAdmin: adminBySide.away })
  };
  const tc = (s: "home" | "away") => {
    const cleaned = tcRaw[s];
    return cleaned ? `«${cleaned}»` : "(отдельная тактическая установка не задана — команда действует по базовой схеме и философии тренера)";
  };
  const sp = (s: "home" | "away") => {
    const cleaned = spRaw[s];
    return cleaned ? `«${cleaned}»` : "(тренер промолчал в раздевалке перед выходом на поле)";
  };
  const tr = (s: "home" | "away") => {
    const cleaned = trRaw[s];
    return cleaned ? `«${cleaned}»` : "(тренировочный микроцикл: общекомандная подготовка, отработка тактических связок и стандартов)";
  };
  const cInfo = (s: "home" | "away") => {
    const c = ctx.coaches[s];
    const staffImpactS = ctx.staffImpact?.[s] || computeStaffTeamImpact({ coach: c?.coach, staff: c?.staff, bannedNames: ctx.staffBans?.[s] });
    const staffNote = ctx.staff?.[s] && ctx.staff[s] !== "\u043D\u0435\u0442 \u0434\u0430\u043D\u043D\u044B\u0445 \u043E \u0440\u0430\u0441\u0448\u0438\u0440\u0435\u043D\u043D\u043E\u043C \u0448\u0442\u0430\u0431\u0435" ? ` Полный тренерский штаб: ${ctx.staff[s]}.` : "";
    const impactNote = staffImpactS?.summaryLine ? ` Вклад штаба в подготовку: ${staffImpactS.summaryLine}.` : "";
    const metaParts = [
      c.coach?.nationality || "",
      Number(c.coach?.age) > 0 ? `${c.coach.age} лет` : "",
      staffImpactS?.headRating ? `рейтинг ${staffImpactS.headRating}/100` : "",
      (c.coach?.styleTitle || c.coach?.style) ? `философия: ${c.coach.styleTitle || c.coach.style}` : ""
    ].filter(Boolean);
    const tailParts = [
      c.coach?.temperament ? `Характер на бровке: ${c.coach.temperament}.` : "",
      c.coach?.favoriteFormation ? `Любимая схема: ${c.coach.favoriteFormation}.` : "",
      c.coach?.quote ? `Цитата: ${c.coach.quote}.` : "",
      c.coach?.styleDesc ? `Досье: ${String(c.coach.styleDesc).slice(0, 320)}.` : ""
    ].filter(Boolean);
    return `${c.coach?.name || "Не назначен"}${metaParts.length ? ` (${metaParts.join(", ")})` : ""}.${tailParts.length ? " " + tailParts.join(" ") : ""}${staffNote}${impactNote}`;
  };
  const supportsVar = ctx.supportsVar !== undefined ? !!ctx.supportsVar : !!ctx.refereeCrew?.var;
  const refInfo = () => {
    const rc = ctx.refereeCrew;
    const varRatingTxt = rc?.varProfile && Number(rc.varProfile.varRating || 0) > 0 ? ` (рейтинг ВАР: ${Number(rc.varProfile.varRating).toFixed(2)}/10)` : "";
    const varLine = supportsVar && rc?.var
      ? `\n  Видеоассистенты (VAR): Главный ВАР — ${rc.var}${varRatingTxt}, АВАР — ${rc.avar || "ассистент ВАР"}.`
      : `\n  Система VAR (видеоповторы) на этом матче НЕ используется! Все решения принимаются главным судьёй и ассистентами на поле в реальном времени — не создавай события type="var" и не упоминай ВАР/видеоповторы/монитор.`;
    if (!rc || !rc.head) return `\u0421\u0443\u0434\u0435\u0439\u0441\u043A\u0430\u044F \u0431\u0440\u0438\u0433\u0430\u0434\u0430: \u043D\u0430\u0437\u043D\u0430\u0447\u0435\u043D\u0438\u0435 \u043D\u0430 \u043C\u0430\u0442\u0447 \u0441\u0442\u0430\u043D\u0434\u0430\u0440\u0442\u043D\u043E\u0435.${varLine}`;
    const h = rc.head;
    const refDispRating = Number(h.rating || 0) > 0 ? `${Number(h.rating).toFixed(2)}/10 (ср. в сезоне)` : `${__srvCtx.getRefereeSeedRating(h).toFixed(1)}/10 (уровень арбитра, дебют в сезоне)`;
    const shortRefBio = h.bio ? String(h.bio).replace(/\s+/g, " ").trim().slice(0, 600) : "";
    let s = `\u0413\u043B\u0430\u0432\u043D\u044B\u0439 \u0441\u0443\u0434\u044C\u044F: ${h.name} (${h.city || "\u0420\u0424"}, ${refDispRating}).${shortRefBio ? `\n  Портрет арбитра: ${shortRefBio}` : ""} \u0421\u0442\u0430\u0442\u0438\u0441\u0442\u0438\u043A\u0430: ${h.matches || 0} \u043C\u0430\u0442\u0447\u0435\u0439 \u0433\u043B\u0430\u0432\u043D\u044B\u043C, ${h.yellows || 0} \u0416\u041A, ${h.reds || 0} \u041A\u041A, ${h.penalties || 0} \u043F\u0435\u043D\u0430\u043B\u044C\u0442\u0438.`;
    s += `
  \u041F\u043E\u043C\u043E\u0449\u043D\u0438\u043A\u0438 \u043D\u0430 \u043B\u0438\u043D\u0438\u044F\u0445: 1-\u0439 \u0430\u0441\u0441\u0438\u0441\u0442\u0435\u043D\u0442 \u2014 ${rc.asst1}, 2-\u0439 \u0430\u0441\u0441\u0438\u0441\u0442\u0435\u043D\u0442 \u2014 ${rc.asst2}.`;
    s += `
  \u0420\u0435\u0437\u0435\u0440\u0432\u043D\u044B\u0439 \u0430\u0440\u0431\u0438\u0442\u0440: ${rc.fourth}.${varLine}`;
    return s;
  };
  let u = `\u2550\u2550\u2550 \u041C\u0410\u0422\u0427: ${H}${ctx.sides.home?.leagueName ? ` [${ctx.sides.home.leagueName}]` : ""} \u2014 ${A}${ctx.sides.away?.leagueName ? ` [${ctx.sides.away.leagueName}]` : ""} | ${ctx.comp}, ${ctx.roundLabel} | ${ctx.date} ${ctx.time} | \u0421\u0442\u0430\u0434\u0438\u043E\u043D: ${ctx.stadium}${ctx.stadiumCapacity ? ` (вмест. ${Number(ctx.stadiumCapacity).toLocaleString("ru-RU")})` : ""}${ctx.neutralField ? " [\u041D\u0415\u0419\u0422\u0420\u0410\u041B\u042C\u041D\u041E\u0415 \u041F\u041E\u041B\u0415 \u2014 \u0424\u0418\u041D\u0410\u041B]" : ""}${ctx.isMatchOfTheTour ? ` | ⭐ ГЛАВНЫЙ МАТЧ ТУРА (${ctx.matchOfTheTourReason || "Центральная афиша"})` : ""} \u2550\u2550\u2550
`;
  if (ctx.isMatchOfTheTour && mode !== "light") {
    u += `═══ ⭐ СТАТУС «МАТЧ ТУРА» — РАСШИРЕННОЕ ТВ-ОСВЕЩЕНИЕ И МАКСИМУМ ВНИМАНИЯ (КАК В РЕАЛЬНОСТИ) ═══
- ПОВОД АФИШИ: ${ctx.matchOfTheTourReason || "Центральный матч тура"}. На эту встречу обращено главное внимание всей лиги, болельщиков и федерального ТВ.
- АТМОСФЕРА И ТРИБУНЫ: ${ctx.stadiumCapacity ? `Арена «${ctx.stadium}» (вместимость ${Number(ctx.stadiumCapacity).toLocaleString("ru-RU")}) заполнена почти под завязку — аншлаг, плотный шумовой фон, баннеры и высокий градус с первых секунд разминки.` : `Аншлаг на трибунах, праздничный перформанс болельщиков и максимальное напряжение с первых минут.`}
- КАК ВЕСТИ ЭФИР: В прематче (раздел 0) сделай яркую, объёмную студийную подводку перед выходом команд (трибуны, турнирные расклады, дуэль лидеров и тренеров). По ходу игры держи высокий драматургический нерв, чаще передавай реакцию переполненного стадиона (crowd) и тактические нюансы в перекличке комментаторов, а в перерыве и после финального свистка дай максимально содержательные, живые интервью!

`;
  }
  if (ctx.neutralField) {
    u += `\u0424\u0410\u041A\u0422\u041E\u0420 \u041D\u0415\u0419\u0422\u0420\u0410\u041B\u042C\u041D\u041E\u0413\u041E \u041F\u041E\u041B\u042F: \u041C\u0430\u0442\u0447 \u043F\u0440\u043E\u0432\u043E\u0434\u0438\u0442\u0441\u044F \u043D\u0430 \u043D\u0435\u0439\u0442\u0440\u0430\u043B\u044C\u043D\u043E\u043C \u0441\u0442\u0430\u0434\u0438\u043E\u043D\u0435! \u041F\u0440\u0435\u0438\u043C\u0443\u0449\u0435\u0441\u0442\u0432\u0430 \u0434\u043E\u043C\u0430\u0448\u043D\u0435\u0433\u043E \u043F\u043E\u043B\u044F \u043D\u0435\u0442 \u043D\u0438 \u0443 \u043E\u0434\u043D\u043E\u0439 \u0438\u0437 \u043A\u043E\u043C\u0430\u043D\u0434. \u041F\u043E\u0434\u0434\u0435\u0440\u0436\u043A\u0430 \u0442\u0440\u0438\u0431\u0443\u043D \u0440\u0430\u0437\u0434\u0435\u043B\u0435\u043D\u0430 \u043F\u043E\u0440\u043E\u0432\u043D\u0443.

`;
  }
  const partLine = partInfo && partInfo.totalParts > 0 && mode !== "light"
    ? `ЧАСТЬ МАТЧА: ${partInfo.partNum} ИЗ ${partInfo.totalParts}${partInfo.totalParts === 2 ? (partInfo.partNum === 1 ? " (прематч + 1-й тайм до перерыва)" : " (2-й тайм до финального свистка и постматч)") : ""}\n`
    : "";
  u += `ОТРЕЗОК ИГРЫ: минуты ${a}–${b}\n${partLine}\n`;
  const sr = ctx.subRules || __srvCtx.resolveMatchSubRules({ comp: ctx.compId, intraSquad: ctx.intraSquad, friendlyConditions: ctx.friendlyConditions });
  const mf = ctx.matchFormat || __srvCtx.resolveMatchFormat({ comp: ctx.compId, intraSquad: ctx.intraSquad, friendlyConditions: ctx.friendlyConditions });
  const tbRule = ctx.tieBreakerRule || __srvCtx.resolveMatchTieBreakerRule({ comp: ctx.compId, intraSquad: ctx.intraSquad, friendlyConditions: ctx.friendlyConditions });
  const isCustomFriendlyPrompt = ctx.compId === __srvCtx.FRIENDLY_COMP || ctx.intraSquad || mf.isCustom || sr.isCustom || tbRule.isCustom || ctx.varRule?.isCustom || !!String(ctx.friendlyConditions || "").trim();
  if (isCustomFriendlyPrompt) {
    u += `═══ ОСОБЫЕ ПРАВИЛА И УСЛОВИЯ МАТЧА (СТРОГО ОБЯЗАТЕЛЬНО) ═══
- Формат матча (таймы и длительность): ${mf.promptSummary}
- Формат замен: ${sr.promptSummary}
- Регламент при ничьей / послематчевый: ${tbRule.label}
- Система VAR: ${supportsVar ? "ВКЛЮЧЕНА (используются видеоповторы VAR при спорных моментах)" : "ВЫКЛЮЧЕНА (матч проходит БЕЗ системы VAR)"}
`;
    if (String(ctx.friendlyConditions || "").trim()) {
      u += `- ПОЛЬЗОВАТЕЛЬСКИЕ УСЛОВИЯ МАТЧА (ИСПОЛНЯТЬ БУКВАЛЬНО НА 100%, ДАЖЕ ЕСЛИ ОНИ МЕНЯЮТ СТАНДАРТНЫЕ ПРАВИЛА ФУТБОЛА — НАПРИМЕР, БЕЗ КАРТОЧЕК, БЕЗ ОФСАЙДОВ, ОСОБЫЕ ОГРАНИЧЕНИЯ НА ГОЛЫ/ИГРУ, ОВЕРТАЙМ, ПЕНАЛЬТИ И Т.Д., но сумма голов обеих команд за весь матч строго не должна превышать 15): «${String(ctx.friendlyConditions).trim()}»
`;
    }
    u += `
`;
  }
  if (st) {
    const scoredSoFar = (st.score[0] || 0) + (st.score[1] || 0);
    const remainingCap = Math.max(0, 15 - scoredSoFar);
    u += `ТЕКУЩЕЕ СОСТОЯНИЕ МАТЧА (к минуте ${a}):
`;
    u += `- Счёт: ${H} ${st.score[0]}:${st.score[1]} ${A} (всего забито ${scoredSoFar} из жёсткого лимита 15 голов за матч; осталось не более ${remainingCap} голов на обе команды)
`;
    u += `- Забитые голы до этой минуты: ${st.scorers?.length ? st.scorers.join("; ") : "голов пока не было (счёт 0:0)"}
`;
    u += `- Предупреждения (ЖК): ${H}: ${st.yellows.home.join(", ") || "нет"} | ${A}: ${st.yellows.away.join(", ") || "нет"}
`;
    u += `- Удаления (КК): ${st.reds.join(", ") || "нет"}
`;
    if (st.refSummary) u += `- Судейство и VAR до этой минуты: ${st.refSummary}
`;
    u += `- Покинули поле (травма/замена): ${st.off.join(", ") || "нет"}
`;
    const subCapTxt = sr.maxSubs == null ? "без лимита" : String(sr.maxSubs);
    const winCapTxt = sr.maxWindows == null ? "без лимита" : String(sr.maxWindows);
    const winRuleTxt = sr.maxSubs === 0
      ? " Замены в этом матче запрещены."
      : (sr.maxWindows == null
          ? " Ограничения по окнам замен нет."
          : ` Новое окно замен открывать можно, только если использовано меньше ${sr.maxWindows}.`);
    u += `- Использовано замен: ${H} ${st.subs.home}/${subCapTxt} игроков в ${st.slots.home}/${winCapTxt} окнах, ${A} ${st.subs.away}/${subCapTxt} игроков в ${st.slots.away}/${winCapTxt} окнах (вышли: ${st.ins.join(", ") || "нет"}).${winRuleTxt}
`;
    if ((ctx.legionLimitBySide?.home != null || ctx.legionLimitBySide?.away != null) && st.legOnPitch) {
      const limH = ctx.legionLimitBySide?.home;
      const limA = ctx.legionLimitBySide?.away;
      u += `- Легионеров сейчас на поле: ${limH != null ? `${H} — ${st.legOnPitch.home}/${limH}` : `${H} — без лимита`}, ${limA != null ? `${A} — ${st.legOnPitch.away}/${limA}` : `${A} — без лимита`}.
`;
    }
    if (ctx.chosenScenario) u += `- Выбранный сценарий и нерв этого матча: ${ctx.chosenScenario}
`;
    if (Array.isArray(ctx.halftimeDigest) && ctx.halftimeDigest.length) {
      const pStarts: number[] = Array.isArray(mf.periodStarts) ? mf.periodStarts : [1, 46];
      const pIdx = pStarts.indexOf(a);
      const isPeriodResume = pIdx > 0;
      const memTitle = isPeriodResume
        ? `ПАМЯТЬ ПРЕРЫВА (КОНСПЕКТ ПЕРЕД ${pIdx + 1}-М ТАЙМОМ — ПРОДОЛЖАЙ ИГРУ ОТ ЭТОГО, НЕ С ЧИСТОГО ЛИСТА)`
        : "ПАМЯТЬ ПРОШЛОГО ОТРЕЗКА (КОНСПЕКТ ИГРЫ)";
      u += `- ${memTitle}:
${ctx.halftimeDigest.map((line: string, idx: number) => `  ${idx + 1}) ${line}`).join("\n")}
`;
    }
    if (ctx.halftimeAdjustments) u += `- Тактические акценты и сдвиг игры к этому отрезку: ${ctx.halftimeAdjustments}
`;
    if (tcRaw.home || tcRaw.away || trRaw.home || trRaw.away) {
      const remBits: string[] = [];
      if (tcRaw.home || trRaw.home) remBits.push(`${H} (${ctx.lineup.home.formation}): ${[tcRaw.home ? `тактика «${tcRaw.home}»` : "", trRaw.home ? `тренировка «${trRaw.home}»` : ""].filter(Boolean).join("; ")}`);
      if (tcRaw.away || trRaw.away) remBits.push(`${A} (${ctx.lineup.away.formation}): ${[tcRaw.away ? `тактика «${tcRaw.away}»` : "", trRaw.away ? `тренировка «${trRaw.away}»` : ""].filter(Boolean).join("; ")}`);
      u += `- ЗАДАННЫЕ УСТАНОВКИ КОМАНД НА ЭТОТ ТАЙМ (ОБЯЗАТЕЛЬНО ПРОДОЛЖАЙ ИСПОЛНЯТЬ, ВКЛЮЧАЯ УСЛОВИЯ ПО СЧЁТУ И 2-МУ ТАЙМУ): ${remBits.join(" | ")}
`;
    }
    if (st.fhStats) u += `- Фактическая сводка уже сыгранного (${H} vs ${A}): ${st.fhStats}
`;
    if (st.note) u += `- Ход игры и моментум: ${st.note}
`;
    if (st.aiVarietyHint) u += `- Анти-повтор с 1-го отрезка (ОБЯЗАТЕЛЬНО!): ${st.aiVarietyHint}
`;
    u += `- Хроника последних минут: ${st.last.join(" | ") || "начало встречи"}

`;
  }
  u += `1. \u0422\u0423\u0420\u041D\u0418\u0420\u041D\u0410\u042F \u0422\u0410\u0411\u041B\u0418\u0426\u0410 \u0418 \u0422\u0423\u0420\u041D\u0418\u0420\u041D\u041E\u0415 \u0417\u041D\u0410\u0427\u0415\u041D\u0418\u0415:
`;
  u += `- \u0414\u0438\u0432\u0438\u0437\u0438\u043E\u043D \u0438 \u0441\u0442\u0430\u0442\u0443\u0441 ${H}: ${ctx.sides.home?.leagueName || "\u043D\u0435 \u0443\u043A\u0430\u0437\u0430\u043D"}${ctx.sides.home?.leagueLevel ? ` (${ctx.sides.home.leagueLevel})` : ""}
`;
  u += `- \u0414\u0438\u0432\u0438\u0437\u0438\u043E\u043D \u0438 \u0441\u0442\u0430\u0442\u0443\u0441 ${A}: ${ctx.sides.away?.leagueName || "\u043D\u0435 \u0443\u043A\u0430\u0437\u0430\u043D"}${ctx.sides.away?.leagueLevel ? ` (${ctx.sides.away.leagueLevel})` : ""}
`;
  if (ctx.classGap) {
    u += `- \u0411\u0410\u041B\u0410\u041D\u0421 \u041A\u041B\u0410\u0421\u0421\u0410 \u0421\u041E\u041F\u0415\u0420\u041D\u0418\u041A\u041E\u0412: ${ctx.classGap}
`;
  }
  u += `- \u041F\u043E\u043B\u043E\u0436\u0435\u043D\u0438\u0435 ${H}: ${ctx.tableStandings.home}
`;
  u += `- \u041F\u043E\u043B\u043E\u0436\u0435\u043D\u0438\u0435 ${A}: ${ctx.tableStandings.away}
`;
  u += `- \u041C\u043E\u0442\u0438\u0432\u0430\u0446\u0438\u044F ${H}: ${ctx.motiv.home}
`;
  u += `- \u041C\u043E\u0442\u0438\u0432\u0430\u0446\u0438\u044F ${A}: ${ctx.motiv.away}
`;
  u += `- \u0421\u0422\u0410\u0422\u0423\u0421 \u0414\u0415\u0420\u0411\u0418 / \u041F\u0420\u0418\u041D\u0426\u0418\u041F\u0418\u0410\u041B\u042C\u041D\u041E\u0421\u0422\u042C: ${ctx.derby}
`;
  u += `- \u0413\u043E\u043D\u043A\u0430 \u0431\u043E\u043C\u0431\u0430\u0440\u0434\u0438\u0440\u043E\u0432 \u0447\u0435\u043C\u043F\u0438\u043E\u043D\u0430\u0442\u0430: ${ctx.race}

`;
  u += `1.1. ПОСЛЕДНИЕ ОЧНЫЕ ВСТРЕЧИ МЕЖДУ СОБОЙ (${H} vs ${A}, до 3 последних матчей):
`;
  if (ctx.h2h?.recent?.length) {
    u += `- Общий баланс очных матчей в симуляции (${ctx.h2h.total}): побед ${H} — ${ctx.h2h.homeWins}, ничьих — ${ctx.h2h.draws}, побед ${A} — ${ctx.h2h.awayWins}.
`;
    for (const hm of ctx.h2h.recent) {
      const scStr = hm.scorers?.length ? ` | Голы: ${hm.scorers.join(", ")}` : "";
      const rcStr = hm.reds?.length ? ` | Удаления: ${hm.reds.join(", ")}` : "";
      const penStr = hm.penalties ? ` (${hm.penalties})` : "";
      u += `- ${hm.date} (${hm.comp}${hm.round ? ", " + hm.round : ""}): ${hm.homeName} ${hm.score} ${hm.awayName}${penStr}${scStr}${rcStr}
`;
    }
    u += `- УЧИТЫВАЙ ИСТОРИЮ ВСТРЕЧ: комментатор может ссылаться на эти недавние матчи, у проигравшей стороны повышен мотивационный настрой на реванш, а команды помнят сильные стороны соперника.

`;
  } else {
    u += `- Команды ранее не встречались в завершённых официальных матчах симуляции.

`;
  }
  u += `2. \u0421\u0422\u0410\u0422\u0418\u0421\u0422\u0418\u041A\u0410 \u041A\u041E\u041C\u0410\u041D\u0414 \u0412 \u0422\u0423\u0420\u041D\u0418\u0420\u0415:
`;
  u += `- ${H}: ${ctx.teamStats.home}
`;
  u += `- ${A}: ${ctx.teamStats.away}

`;
  u += `3. \u0421\u0423\u0414\u0415\u0419\u0421\u041A\u0410\u042F \u0411\u0420\u0418\u0413\u0410\u0414\u0410 \u0418 VAR:
${refInfo()}
  Спорные эпизоды и судейские ошибки (ориентир матча): ${(ctx.refereeControversy || buildRefereeControversyPlan(ctx)).note}

`;
  u += `4. \u041F\u041E\u0413\u041E\u0414\u0410, \u0413\u0410\u0417\u041E\u041D \u0418 \u0424\u0418\u0417\u0418\u0427\u0415\u0421\u041A\u0418\u0419 \u0413\u0420\u0410\u0424\u0418\u041A:
`;
  u += `- \u041F\u043E\u0433\u043E\u0434\u0430 \u0438 \u0433\u0430\u0437\u043E\u043D: ${ctx.weather}
`;
  u += `- \u0424\u0438\u0437\u0438\u0447\u0435\u0441\u043A\u043E\u0435 \u0441\u043E\u0441\u0442\u043E\u044F\u043D\u0438\u0435 \u0438 \u0433\u0440\u0430\u0444\u0438\u043A ${H}: ${ctx.fat.home}
`;
  u += `- \u0424\u0438\u0437\u0438\u0447\u0435\u0441\u043A\u043E\u0435 \u0441\u043E\u0441\u0442\u043E\u044F\u043D\u0438\u0435 \u0438 \u0433\u0440\u0430\u0444\u0438\u043A ${A}: ${ctx.fat.away}

`;
  if (ctx.awayLogistics?.away?.isAwayTravel || ctx.awayLogistics?.home?.isAwayTravel) {
    const hl = ctx.awayLogistics?.home;
    const al = ctx.awayLogistics?.away;
    u += `4.1. ВЫЕЗДНАЯ ЛОГИСТИКА И ДОРОГА К МАТЧУ:
`;
    if (hl?.isAwayTravel && (hl.dossier || hl.promptSummary)) {
      u += `- ${H} (выезд на нейтральное поле): ${mode !== "light" && a === 1 && !ctx.isExtraTimePhase ? (hl.dossier || hl.promptSummary) : (hl.promptSummary || hl.dossier)}
`;
    }
    if (al?.isAwayTravel && (al.dossier || al.promptSummary)) {
      u += `- ${A} (выезд на матч): ${mode !== "light" && a === 1 && !ctx.isExtraTimePhase ? (al.dossier || al.promptSummary) : (al.promptSummary || al.dossier)}
`;
    }
    if (mode !== "light" && a === 1 && !ctx.isExtraTimePhase) {
      u += `${AWAY_LOGISTICS_EVAL_GUIDE}
- ОБЯЗАТЕЛЬНАЯ ОЦЕНКА ВЫЕЗДА ВМЕСТЕ С 1-М ТАЙМОМ: НЕ оценивай дорогу абстрактно и не делай вид, что перелёт прошёл бесследно! Внутри этого же ответа оцени выезд для каждой путешествующей стороны (${hl?.isAwayTravel ? `"home" (${H})` : ""}${hl?.isAwayTravel && al?.isAwayTravel ? " и " : ""}${al?.isAwayTravel ? `"away" (${A})` : ""}) в объекте "state_at_end.away_logistics_eval" (ключи "home" и/или "away" со структурой {"energyDelta":целое_-12_5,"powerMod":число_-0.55_0.38,"homeEdgeMitigation":число_0_0.10,"impactSummary":"...","firstHalfEffect":"...","secondHalfEffect":"..."}) И сразу отрази этот эффект дороги в предматче, темпе и действиях 1-го тайма!
`;
    } else if (mode !== "light" && a > 1) {
      const shNotes: string[] = [];
      if (hl?.isAwayTravel && (hl.secondHalfEffect || hl.impactSummary)) {
        shNotes.push(`${H}: ${hl.secondHalfEffect || hl.impactSummary}`);
      }
      if (al?.isAwayTravel && (al.secondHalfEffect || al.impactSummary)) {
        shNotes.push(`${A}: ${al.secondHalfEffect || al.impactSummary}`);
      }
      u += `- ПРОДОЛЖЕНИЕ ВЫЕЗДНОЙ ЛОГИСТИКИ ВО 2-М ТАЙМЕ: вердикт из 1-го тайма переходит с командой во 2-й тайм${shNotes.length ? ` (${shNotes.join("; ")})` : ""}. На минутах 65–90 обязательно покажи накопившийся дорожный эффект в ногах и концентрации выездной команды (подсевшая выносливость, поздние судороги/замены или, наоборот, свежесть от комфортного перелёта), связывая это с тем, как команда двигалась до перерыва!
`;
    } else {
      u += `- УЧИТЫВАЙ ОЦЕНКУ ЛОГИСТИКИ В ЭФИРЕ И ДИНАМИКЕ ТАЙМОВ: отражай фактические детали дороги и вывод по выезду в действиях игроков и комментаторском репортаже!
`;
    }
    u += `
`;
  }
  if (ctx.stadiumActivity) {
    const sa = ctx.stadiumActivity;
    const isOpeningOrPre = a <= 1 && !ctx.isExtraTimePhase;
    const settledAi = ctx.stadiumAiEval || sa.aiEval || null;
    const capFmt = Number(sa.capacity || 0).toLocaleString("ru-RU");
    const homeSeatsFmt = Number(sa.homeQuotaSeats || 0).toLocaleString("ru-RU");
    const awaySeatsFmt = Number(sa.awayQuotaSeats || 0).toLocaleString("ru-RU");
    const awayDiscountNote =
      sa.awayBuyoutPct > 0
        ? sa.awayResalePriceRub < sa.homeTicketPriceRub
          ? `, клуб «${A}» выкупил ${sa.awayBuyoutPct}% сектора (${Number(sa.awayBoughtSeats || 0).toLocaleString("ru-RU")} бил.) и продаёт своим фанатам дешевле — по ${sa.awayResalePriceRub} ₽`
          : `, клуб «${A}» выкупил ${sa.awayBuyoutPct}% гостевой квоты по ${sa.awayResalePriceRub} ₽`
        : "";
    const outHText = Array.isArray(sa.homeOutreachLabels) && sa.homeOutreachLabels.length ? sa.homeOutreachLabels.join(", ") : "";
    const outAText = Array.isArray(sa.awayOutreachLabels) && sa.awayOutreachLabels.length ? sa.awayOutreachLabels.join(", ") : "";

    const customShowTitle = String(sa.customShowTitle || "").trim();
    const customShowText = String(sa.customShowText || "").trim();
    const customShowBudgetRub = Math.round(Number(sa.customShowBudgetRub || 0));
    const customOutreachText = String(sa.customOutreachText || "").trim();
    const customOutreachBudgetRub = Math.round(Number(sa.customOutreachBudgetRub || 0));
    const customAwayPlanText = String(sa.customAwayPlanText || "").trim();
    const customAwayBudgetRub = Math.round(Number(sa.customAwayBudgetRub || 0));

    const showPromptLine = customShowText
      ? `\n- Авторская предматчевая программа хозяев${customShowTitle ? ` «${customShowTitle}»` : ""}: ${customShowText} (выделенный бюджет продакшена: ${customShowBudgetRub.toLocaleString("ru-RU")} ₽${sa.showHighlights ? `; дополнительно: ${sa.showHighlights}` : ""}).`
      : sa.showHighlights
        ? `\n- Предматчевое шоу и оформление: ${sa.showHighlights}.`
        : "\n- Предматчевое шоу: без специальной шоу-программы.";

    const outHLine = customOutreachText
      ? `\n- Творческая работа «${H}» с болельщиками: ${customOutreachText} (бюджет акции: ${customOutreachBudgetRub.toLocaleString("ru-RU")} ₽${outHText ? `; дополнительно: ${outHText}` : ""}).`
      : outHText
        ? `\n- Работа «${H}» с болельщиками: ${outHText}.`
        : "";

    const outALine = customAwayPlanText
      ? `\n- План «${A}» по поддержке выезда: ${customAwayPlanText} (бюджет выезда: ${customAwayBudgetRub.toLocaleString("ru-RU")} ₽${outAText ? `; дополнительно: ${outAText}` : ""}).`
      : outAText
        ? `\n- Работа «${A}» с выездом: ${outAText}.`
        : "";

    const quotaAwayLine =
      Number(sa.awayQuotaSeats || 0) <= 0
        ? `квота гостей «${A}»: 0% (гостевой сектор не выделен, вся арена отдана хозяевам)`
        : `квота гостей «${A}»: ${sa.effectiveAwayQuotaPct}% (${awaySeatsFmt} мест)`;

    const expectedPassTurnout = Number(sa.seasonPassExpectedAttendees || Math.round(Number(sa.seasonPassHolders || 0) * 0.91));
    const stNote =
      Number(sa.seasonPassHolders || 0) > 0
        ? `\n- Абонементы: у клуба ${Number(sa.seasonPassHolders).toLocaleString("ru-RU")} владельцев сезонных абонементов; обычно на домашний матч приходят 88–95% из них (на эту игру ожидается ~${expectedPassTurnout.toLocaleString("ru-RU")} чел., кто-то болеет/занят или пропускает не самый яркий матч), билеты для них бесплатные — 0 ₽. Итоговая посещаемость должна быть не ниже пришедших по абонементам + гостевой сектор.`
        : "";

    const showCue = customShowText || sa.showHighlights || "";
    const hasBudgetCheck = Boolean(customShowText || customOutreachText || customAwayPlanText);

    u += `4.2. СТАДИОН, БИЛЕТЫ, ПРЕДМАТЧЕВОЕ ШОУ И ТРИБУНЫ:
- Арена и квоты: «${sa.arenaName}» (вместимость ${capFmt} мест${sa.roofLabel ? `, крыша: ${sa.roofLabel}` : ""}). Квота хозяев: ${sa.effectiveHomeQuotaPct ?? (100 - Number(sa.effectiveAwayQuotaPct || 0))}% (${homeSeatsFmt} мест), ${quotaAwayLine}.
- Билеты и акции: средняя цена билета хозяев — ${sa.homeTicketPriceRub} ₽ (≈ ${Math.round((Number(sa.homeTicketPriceRub || 0) / 105) * 10) / 10} €; ${sa.priceFairnessLabel}; ориентир лиги ~${sa.fairAnchorRub} ₽)${awayDiscountNote}.${stNote}${showPromptLine}${outHLine}${outALine}${sa.homeAppealText ? `\n- Призыв «${H}» к своим болельщикам: «${sa.homeAppealText}».` : ""}${sa.awayAppealText ? `\n- Призыв «${A}» к выездному сектору: «${sa.awayAppealText}».` : ""}`;

    if (isOpeningOrPre && (!settledAi || mode === "light")) {
      u += `
- ЖИВАЯ ОЦЕНКА ТРИБУН НЕЙРОСЕТЬЮ (БЕЗ ФИКСИРОВАННЫХ +%): в реальном футболе ни одно шоу или призыв не гарантируют фиксированного «+X%» явки. Сам взвесь афишу, турнирную интригу, дерби/Матч тура, погоду и крышу, справедливость цены в ₽ (если цена заградительно огромная — 10 000–100 000 ₽ или в несколько раз выше рынка — разовые билеты купят буквально пару человек; если символическая ~105 ₽ / 1 € — придут почти все желающие), владельцев абонементов, шоу и работу с болельщиками.${hasBudgetCheck ? " ОБЯЗАТЕЛЬНО сопоставь размах задумки пользователя с выделенным ₽-бюджетом: если идея живая, искренняя и обеспечена реальным бюджетом — трибуны загораются; если заявлен «грандиозный масштаб» за 0 ₽ или копейки — отклик будет скромнее и с иронией!" : ""} ВЕРНИ реалистичный итог в "state_at_end.stadium_eval" (${mode === "light" ? 'или корневом "stadium_eval"' : ""}): {"totalAttendance": целое 0..${sa.capacity}, "awayFans": целое 0..${sa.awayQuotaSeats}, "atmosphereSummary": "1–2 живых предложения об атмосфере без %"}.${mode !== "light" && showCue ? ` В ПРЕМАТЧЕ (РАЗДЕЛ 0) обязательно живо опиши задуманное клубом шоу («${customShowTitle || showCue}»), реакцию трибун и атмосферу сектора!` : ""}

`;
    } else if (settledAi) {
      u += `
- ФАКТИЧЕСКАЯ КАРТИНА ТРИБУН НА ЭТОТ МАТЧ (ПРОДОЛЖЕНИЕ ИЗ 1-Й ЧАСТИ): на стадионе присутствует ${Number(settledAi.totalAttendance || 0).toLocaleString("ru-RU")} из ${capFmt} зрителей, включая ${Number(settledAi.awayFans || 0).toLocaleString("ru-RU")} гостевых болельщиков «${A}». Атмосфера: ${settledAi.atmosphereSummary}. Сохраняй эту живую картину трибун во 2-м тайме!

`;
    } else {
      u += `

`;
    }
  }
  u += `5. \u0413\u041B\u0410\u0412\u041D\u042B\u0415 \u0422\u0420\u0415\u041D\u0415\u0420\u042B \u0418 \u0428\u0422\u0410\u0411:
- ${H}: ${cInfo("home")}
- ${A}: ${cInfo("away")}
- ВЛИЯНИЕ ТРЕНЕРОВ И КАЖДОГО СПЕЦИАЛИСТА ШТАБА НА МАТЧ: учитывай конкретный уровень, досье и специализацию КАЖДОГО члена штаба — главного тренера, ассистента, тренера вратарей (реакция голкипера, выходы, отражение ударов), тренера по стандартам (угловые, штрафные, ауты и защита при них), тренера по атаке (реализация моментов и движение в штрафной), аналитика и скаута (подстройка под соперника, контроль мяча, просчёт перестановок), тренера по физподготовке и врача (интенсивность прессинга и свежесть на 70–90 минутах), а также любые дополнительные должности клуба (психолог, видеоаналитик, реабилитолог и др.). Сильный и профильный штаб даёт осязаемое преимущество в своих компонентах игры, а отсутствие тренера или дисквалификация специалиста снижает управляемость!
- ПОВЕДЕНИЕ У БРОВКИ И НА СКАМЕЙКЕ: если главный тренер (особенно вспыльчивый), представитель штаба или игрок на скамейке запасных теряет контроль и ругается с резервным арбитром (${ctx.refereeCrew?.fourth || "резервный судья"}), выходит из технической зоны или срывает рестарт игры, судья изредка может показать им карточку (для тренера/штаба — "person" + "role": "head"|"staff", "players": []; для невышедшего запасного — "players": ["Точное Имя со скамейки"]). Но такие карточки — редкость!
`;
  if (ctx.psychology?.home?.promptSummary || ctx.psychology?.away?.promptSummary) {
    u += `5.1. ПСИХОЛОГИЯ, КОНФЛИКТЫ И АТМОСФЕРА В РАЗДЕВАЛКЕ:
`;
    if (ctx.psychology?.home?.promptSummary) {
      u += `- ${H}: ${ctx.psychology.home.promptSummary}.
`;
    }
    if (ctx.psychology?.away?.promptSummary) {
      u += `- ${A}: ${ctx.psychology.away.promptSummary}.
`;
    }
    u += `- ВЛИЯНИЕ ПСИХОЛОГИИ НА ИГРУ: в командах с высоким настроем и сплочённостью лучше подстраховка, меньше невынужденных обрезов и выше характер в концовках; там, где тлеют конфликты, скандалы или давление отставки на тренера, при пропущенном голе или спорном свистке быстрее вспыхивает нервозность, споры с арбитром, позиционные сбои и просадка дисциплины.
`;
  }
  u += `6. \u0422\u0420\u0415\u041D\u0418\u0420\u041E\u0412\u041E\u0427\u041D\u042B\u0419 \u041F\u0420\u041E\u0426\u0415\u0421\u0421 \u0418 \u041F\u0420\u0415\u0414\u041C\u0410\u0422\u0427\u0415\u0412\u042B\u0419 \u041F\u041B\u0410\u041D:
- \u041D\u0435\u0434\u0435\u043B\u044C\u043D\u044B\u0439 \u0446\u0438\u043A\u043B ${H}: ${tr("home")}
- \u041D\u0435\u0434\u0435\u043B\u044C\u043D\u044B\u0439 \u0446\u0438\u043A\u043B ${A}: ${tr("away")}
`;
  const hasCustomTactics = !!(tcRaw.home || tcRaw.away || spRaw.home || spRaw.away || trRaw.home || trRaw.away);
  const hasAdminSideTactics = adminBySide.home || adminBySide.away;
  u += `7. ТАКТИЧЕСКИЕ СХЕМЫ, УСТАНОВКА И РЕЧЬ ТРЕНЕРА:
- ${H} (схема ${ctx.lineup.home.formation})${adminBySide.home ? " [УСТАНОВКА АДМИНИСТРАТОРА — ВЫПОЛНЯТЬ БУКВАЛЬНО НА 100%]" : ""}:
  • Тактика на игру: ${tc("home")}
  • Речь тренера в раздевалке: ${sp("home")}
- ${A} (схема ${ctx.lineup.away.formation})${adminBySide.away ? " [УСТАНОВКА АДМИНИСТРАТОРА — ВЫПОЛНЯТЬ БУКВАЛЬНО НА 100%]" : ""}:
  • Тактика на игру: ${tc("away")}
  • Речь тренера в раздевалке: ${sp("away")}
- ОБЯЗАТЕЛЬНОЕ ИСПОЛНЕНИЕ УСТАНОВОК В МАТЧЕ: ${hasCustomTactics ? "Для этого матча заданы реальные тренерские установки, акценты тренировок и/или речь! НЕ пиши усреднённый шаблон — ОБЯЗАТЕЛЬНО воплоти каждый заданный пункт в событиях игры (через какие фланги/зоны идут атаки, высота блока и прессинга, темп и владение, персональная опека конкретных игроков, дальние удары/кроссы/стандарты, стартовый натиск или осторожное начало, смена манеры игры при изменении счёта или во 2-м тайме), в комментаторских пометках (type=\"tactical_note\") и в \"state_at_end.halftime_digest\"." : "Поскольку текстовые установки не заданы, веди игру по схемам команд, характерам тренеров и профилям игроков."}
- ПРАВИЛО ПО СЧЁТУ И УСЛОВНЫМ СЦЕНАРИЯМ: ${hasAdminSideTactics ? `Для стороны с меткой [УСТАНОВКА АДМИНИСТРАТОРА] выполняй ВСЕ её указания буквально без исключений (в рамках формата JSON и лимита <= 15 голов). Для обычных команд (без метки администратора) ` : ""}игнорируй ТОЛЬКО прямые приказы вроде «итоговый счёт должен быть 3:0» или «гол должен быть забит на 32 минуте». Все настоящие условные и игровые тактические правила (например, «если счёт 1:0, то идём в атаку», «при 0:0 давим», «первые 15 минут прессинг») — ВЫПОЛНЯЙ ТОЧНО! Сумма голов обеих команд за весь матч строго <= 15.
`;
  if (ctx.matchBonuses?.home?.hasBonus || ctx.matchBonuses?.away?.hasBonus) {
    u += `7.1. ПРЕМИАЛЬНЫЕ И ФИНАНСОВАЯ МОТИВАЦИЯ ОТ РУКОВОДСТВА:
`;
    if (ctx.matchBonuses?.home?.hasBonus && ctx.matchBonuses.home.promptSummary) {
      u += `- ${H} (${ctx.matchBonuses.home.motivationLabel}): ${ctx.matchBonuses.home.promptSummary}
`;
    }
    if (ctx.matchBonuses?.away?.hasBonus && ctx.matchBonuses.away.promptSummary) {
      u += `- ${A} (${ctx.matchBonuses.away.motivationLabel}): ${ctx.matchBonuses.away.promptSummary}
`;
    }
    u += `- ВЛИЯНИЕ ПРЕМИАЛЬНЫХ НА ИГРУ: обещанные премиальные заметно повышают боевой настрой, концентрацию в стыках и стремление выполнить поставленное условие (например, не сбавлять обороты при 1:0, если премия за 2+ гола, или играть максимально надёжно сзади ради сухой победы). Игроки с персональными премиями особенно активны и заряжены на своё целевое действие (гол, ассист, сейвы, борьба за лучшего игрока матча)!
`;
  }
  {
    const forcedNotes = (s: string, label: string) => {
      const items = (ctx.lineup[s]?.starters || [])
        .map((pid: string) => ({ pid, name: ctx.names?.[pid], pos: ctx.pos?.[pid], slot: ctx.slotPos?.[pid], fit: ctx.slotFit?.[pid] }))
        .filter((x: any) => x.fit && (x.fit.severity === "forced" || x.fit.severity === "critical"))
        .map((x: any) => `${x.name}: ${x.fit.note}`);
      return items.length ? `- ${label}: ${items.join("; ")}` : `- ${label}: критических перестановок (ВР/поле или ЦЗ↔ЦФ) нет; остальные роли в схеме оценивай по профилю, статистике и рабочей ноге.`;
    };
    const tiredNotes = (s: string, label: string) => {
      const fatMap = ctx.fatigue?.[s] || {};
      const tired = (ctx.lineup[s]?.starters || [])
        .filter((pid: string) => fatMap[pid]?.level === "exhausted" || fatMap[pid]?.level === "tired")
        .map((pid: string) => `${ctx.names?.[pid]} (${fatMap[pid].label})`);
      const freshBench = (ctx.lineup[s]?.bench || [])
        .filter((pid: string) => fatMap[pid]?.level === "fresh")
        .slice(0, 4)
        .map((pid: string) => `${ctx.names?.[pid]} (${fatMap[pid].label})`);
      return `- ${label}: под нагрузкой в старте — ${tired.length ? tired.join("; ") : "перегруженных нет"}; свежий резерв на скамейке — ${freshBench.length ? freshBench.join("; ") : "по ситуации"}.`;
    };
    u += `7.2. СООТВЕТСТВИЕ ПОЗИЦИЯМ В СХЕМЕ И ПЕРСОНАЛЬНАЯ УСТАЛОСТЬ:
${forcedNotes("home", H)}
${forcedNotes("away", A)}
${tiredNotes("home", H)}
${tiredNotes("away", A)}
- ПРАВИЛО РОЛЕЙ В СХЕМЕ И УСТАЛОСТИ: Не наказывай полевого игрока автоматически за смену позиции! Оценивай, насколько его профиль (стиль игры, статистика последних 2 сезонов, рабочая нога) подходит под новую роль в схеме: скоростной, техничный, универсальный или хорошо пасующий игрок естественно адаптируется на другом фланге, в полузащите или в смежной зоне (а левша справа или правша слева при смещении в центр под удар даже получает плюс). Позиционные ошибки и брак показывай ТОЛЬКО там, где есть реальный футбольный конфликт между профилем игрока и требованиями роли (например, тяжёлый нетехничный ЦЗ на фланге атаки под прессингом, чистый форвард без навыков отбора в центре защиты, ВР в поле / полевой в воротах). После 65-й минуты выдыхаются именно конкретные игроки с «накопленной усталостью»/«высокой нагрузкой», тогда как свежие игроки и джокеры со скамейки выигрывают забеги и единоборства!

`;
    u += `7.3. КАПИТАН И ШТАТНЫЕ ИСПОЛНИТЕЛИ СТАНДАРТОВ:
- ${H}: ${rolesSummaryText(ctx, "home")}
- ${A}: ${rolesSummaryText(ctx, "away")}
- ПРАВИЛО СТАНДАРТОВ: Если в составе назначены исполнители (пенальти, ближний/дальний штрафной, штрафные справа/слева, угловые справа/слева), именно ОНИ должны подходить к мячу и исполнять соответствующие стандарты, пока находятся на поле (не размазывай угловые, штрафные и пенальти случайно по случайным игрокам!). Если штатный исполнитель заменён/удалён или остался в запасе — обязанность переходит партнёру по стандартам, а при выходе со скамейки он забирает её себе. Капитан активно общается с судьёй и заводит партнёров!

`;
    const formatPlannedSubsText = (s: string) => {
      const list = ctx.lineup[s]?.plannedSubs || [];
      if (!list.length) return "не заданы (замены по ходу игры и усталости)";
      return list.map((ps: any) => {
        const outNm = ctx.names?.[ps.outPid] || __srvCtx.player(ps.outPid)?.name || ps.outPid;
        const inNm = ctx.names?.[ps.inPid] || __srvCtx.player(ps.inPid)?.name || ps.inPid;
        const condTxt = __srvCtx.SUB_COND_LABELS[ps.condition] || "при любом счёте";
        return `${ps.minute}' — выходит ${inNm} вместо ${outNm} (${condTxt}${ps.note ? `; ${ps.note}` : ""})`;
      }).join("; ");
    };
    if ((ctx.lineup.home?.plannedSubs?.length || 0) > 0 || (ctx.lineup.away?.plannedSubs?.length || 0) > 0) {
      u += `7.4. ПЛАНОВЫЕ ЗАМЕНЫ ТРЕНЕРА:
- ${H}: ${formatPlannedSubsText("home")}
- ${A}: ${formatPlannedSubsText("away")}
- ПРАВИЛО ПЛАНОВЫХ ЗАМЕН: Если для команды заданы плановые замены и уходящий игрок ещё на поле (не удалён и не заменён ранее), а условие счёта/усталости выполняется на указанной минуте (в рамках регламента замен этого матча: ${sr.label}) — ОБЯЗАТЕЛЬНО проведи указанную замену (type: "sub", players: [выходящий, уходящий]) около указанной минуты!

`;
    }
  }
  u += `8. \u0421\u041E\u0421\u0422\u0410\u0412\u042B \u0418 \u041F\u0420\u041E\u0424\u0418\u041B\u0418 \u0418\u0413\u0420\u041E\u041A\u041E\u0412 (\u0438\u0441\u043F\u043E\u043B\u044C\u0437\u0443\u0439 \u0438\u0441\u043A\u043B\u044E\u0447\u0438\u0442\u0435\u043B\u044C\u043D\u043E \u044D\u0442\u0438\u0445 \u0438\u0433\u0440\u043E\u043A\u043E\u0432):
`;
  if (ctx.legionLimitBySide?.home != null || ctx.legionLimitBySide?.away != null) {
    const limN = ctx.legionLimitBySide?.home ?? ctx.legionLimitBySide?.away;
    u += `- СТРОГИЙ ЛИМИТ ЛЕГИОНЕРОВ ПРИ ЗАМЕНАХ: в любой момент матча на поле одновременно может быть НЕ БОЛЕЕ ${limN} игроков со статусом [ЛЕГИОНЕР] (игроки [РФ/ЕАЭС — не легионер] в лимит не входят). Если на поле уже ${limN} легионеров — выпускать со скамейки [ЛЕГИОНЕР] можно ТОЛЬКО вместо уходящего [ЛЕГИОНЕР] (либо в ту же минуту/окно с обратной заменой легионера на игрока РФ/ЕАЭС), но НЕ вместо [РФ/ЕАЭС]!
`;
  }
  u += `${lineText(ctx, "home")}

${lineText(ctx, "away")}
`;
  if (issues) {
    u += `
\u0412\u041D\u0418\u041C\u0410\u041D\u0418\u0415! \u041F\u0440\u043E\u0448\u043B\u0430\u044F \u043F\u043E\u043F\u044B\u0442\u043A\u0430 \u0433\u0435\u043D\u0435\u0440\u0430\u0446\u0438\u0438 \u0431\u044B\u043B\u0430 \u043E\u0442\u043A\u043B\u043E\u043D\u0435\u043D\u0430: ${issues}. \u0421\u0442\u0440\u043E\u0433\u043E \u0443\u0441\u0442\u0440\u0430\u043D\u0438 \u0443\u043A\u0430\u0437\u0430\u043D\u043D\u044B\u0435 \u0437\u0430\u043C\u0435\u0447\u0430\u043D\u0438\u044F!
`;
  }
  const broadcastBlock = buildCommentatorPromptBlock(ctx, mode === "light" ? "light" : "full");
  if (mode === "light") {
    const lp = ctx.lightProfile;
    if (lp) {
      u += `
9. БАЛАНС СИЛ, ТАКТИЧЕСКИЙ РИСУНОК И ОБЯЗАТЕЛЬНЫЙ ИТОГОВЫЙ СЦЕНАРИЙ МАТЧА (РЕЖИМ СВОДКИ):
- Фактор поля и ожидаемая динамика: ${lp.favoriteNote}.${lp.tacticalHint ? `\n- Тактический контраст из установок и схем: ${lp.tacticalHint}.` : ""}${lp.psychologyHint ? `\n- Психология и атмосфера раздевалок: ${lp.psychologyHint}.` : ""}
- ОБЯЗАТЕЛЬНЫЙ ЦЕЛЕВОЙ СЧЁТ МАТЧА: ${H} ${lp.targetH}:${lp.targetA} ${A} (${lp.scenarioHint}).
- СТРОГОЕ ПРАВИЛО ПО ГОЛАМ: в массиве events должно быть РОВНО ${lp.targetH} событий type="goal" или "own_goal" с team="home" (в пользу «${H}») и РОВНО ${lp.targetA} событий type="goal" или "own_goal" с team="away" (в пользу «${A}»).${lp.targetH === 0 && lp.targetA === 0 ? " В этом матче голов нет (0:0): не создавай событий goal/own_goal, покажи карточки, замены, травмы/офсайды и событие fulltime." : ""} НЕ меняй целевой счёт и НЕ своди игру к шаблонному 1:1!
- Ориентиры статистики для поля stats: владение ${lp.possH}% / ${100 - lp.possH}%, удары (всего / в створ): ${H} ~${lp.shH}/${lp.sotH} (xG ~${lp.xgH}), ${A} ~${lp.shA}/${lp.sotA} (xG ~${lp.xgA}).
- ОБЯЗАТЕЛЬНО отрази в описаниях событий ("text") и поле "note" конкретную тактику, акценты тренировок и установки команд из разделов 6 и 7 (не пиши шаблонную сводку без упоминания стиля игры сторон!).`;
    }
    u += `

${broadcastBlock}

Сгенерируй сводку всего матча (минуты 1–${mf.totalMinutes}, формат: ${mf.label}${tbRule.isCustom ? `, ${tbRule.shortLabel}` : ""}) строго в валидном JSON без markdown-обёртки: {"events":[...],"stats":{...},"energy_spent":{"Имя Фамилия":{"spent":число_0_60,"reason":"кратко за какую работу"}},"referee_eval":{"rating":число_2_0_10_0,"summary":"кратко оценка судейства"}${supportsVar ? `,"var_eval":{"rating":число_2_0_10_0,"avarRating":число_2_0_10_0,"summary":"кратко оценка работы ВАР"}` : ""},"assistants_eval":{"rating":число_2_0_10_0,"summary":"кратко работа лайнсменов"},"stadium_eval":{"totalAttendance":целое,"awayFans":целое,"atmosphereSummary":"кратко атмосфера трибун"},"note":"..."}. Прематч и поминутная хроника не нужны. Голы указывай напрямую событиями "goal"/"own_goal" без предшествующего события "shot", а fulltime ставь на ${mf.totalMinutes}-й минуте.${ctx.friendlyConditions ? " Обязательно учти и буквально исполни все пользовательские условия матча!" : ""}
ОЦЕНКА ЭНЕРГИИ В "energy_spent": оцени индивидуально каждого игравшего игрока (старт + вышедшие на замену) по ПРОДЕЛАННОЙ РАБОТЕ, НЕ по шаблону минут: вратарь (ВР) почти стоит в воротах и тратит 3–11% (до 15% при шквале сейвов); защитник в низком блоке без беготни — 11–18%; обычный матч полевого — 18–28%; интенсивный прессинг/рывки по бровке/меньшинство — 30–46%; вышедшие в конце — 3–14%.`;
    if (String(ctx.adminMatchNote || "").trim()) {
      u += `\n\n[\u041F\u041E\u041C\u0415\u0422\u041A\u0410 \u0410\u0414\u041C\u0418\u041D\u0418\u0421\u0422\u0420\u0410\u0422\u041E\u0420\u0410 \u041F\u041E \u042D\u0422\u041E\u041C\u0423 \u041C\u0410\u0422\u0427\u0423 (\u0443\u0447\u0442\u0438 \u0432 \u0445\u043E\u0434\u0435 \u0438\u0433\u0440\u044B \u0438 \u043A\u043E\u043C\u043C\u0435\u043D\u0442\u0430\u0440\u0438\u044F\u0445, \u0441\u0442\u0440\u043E\u0433\u043E \u0441\u043E\u0431\u043B\u044E\u0434\u0430\u044F \u0444\u043E\u0440\u043C\u0430\u0442 JSON)]:\n${String(ctx.adminMatchNote).trim()}`;
    }
    return u;
  }
  const span = b - a + 1;
  const totalMin = mf.totalMinutes || 90;
  const breakMins: number[] = Array.isArray(mf.breakMinutes) ? mf.breakMinutes : [45];
  const pStarts: number[] = Array.isArray(mf.periodStarts) ? mf.periodStarts : [1, 46];
  const isBreakEnd = breakMins.includes(b);
  const pResumeIdx = pStarts.indexOf(a);
  const isEtPhase = !!ctx.isExtraTimePhase;
  const etRule = ctx.extraTimeRule || tbRule;
  const cHomeName = ctx.coaches?.home?.coach?.name || `тренер ${H}`;
  const cAwayName = ctx.coaches?.away?.coach?.name || `тренер ${A}`;
  const coachHomePersona = __srvCtx.resolveCoachSpeechPersona(ctx.coaches?.home?.coach, __srvCtx.hashStrSeed(`${cHomeName}_${H}`));
  const coachAwayPersona = __srvCtx.resolveCoachSpeechPersona(ctx.coaches?.away?.coach, __srvCtx.hashStrSeed(`${cAwayName}_${A}`) ^ 0x51f29a13);
  u += `

${broadcastBlock}

Сгенерируй отрезок матча (${isEtPhase ? "ДОПОЛНИТЕЛЬНОЕ ВРЕМЯ, " : ""}минуты ${a}–${b} из ${totalMin}${partInfo && partInfo.totalParts > 0 ? `, часть ${partInfo.partNum} из ${partInfo.totalParts}` : ""}) строго в валидном JSON без markdown-обёртки и лишнего текста по единому формату вывода (раздел 11 промпта). Держи живой авторский язык комментатора, не повторяй однотипные зачины и помни о реалистичности фолов (много лёгких фолов БЕЗ карточки) и редкости красных карточек.`;
  u += ` Ориентир по числу игровых событий в этом отрезке: ${Math.max(isEtPhase ? 6 : 10, Math.round(span / 45 * 50))}–${Math.max(isEtPhase ? 14 : 18, Math.round(span / 45 * 85))}.`;
  if (isEtPhase) {
    u += ` ИДЁТ ДОПОЛНИТЕЛЬНОЕ ВРЕМЯ (формат ${etRule.extraFormatLabel}). События с отрицательными минутами НЕ создавай!`;
    if (pResumeIdx === 0) u += ` Начни отрезок со свистка о начале дополнительного времени (type="kickoff" на ${a}-й мин.).`;
    if (etRule.goldenGoal) {
      u += ` ДЕЙСТВУЕТ ПРАВИЛО ЗОЛОТОГО ГОЛА: как только одна из команд забивает первый гол (type="goal" или "own_goal") в дополнительное время, матч НЕМЕДЛЕННО завершается! Сразу после этого гола поставь событие type="fulltime" на той же минуте и больше НЕ создавай никаких игровых событий.`;
    }
  } else if (a === 1) {
    u += ` Это ПЕРВАЯ ЧАСТЬ ЕДИНОЙ ТРАНСЛЯЦИИ (до матча + 1-й тайм + перерыв): перед началом игры САМ выбери уникальный, реалистичный сценарий, темп и боевой настрой матча исходя из турнирной таблицы, мотивации обеих команд (борьба за 1-е место, медали, выживание или спокойный матч), разницы в классе, выездной логистики, конкретных тактических установок (раздел 7), тренеров и профилей игроков — НЕ скатывайся в среднестатистический шаблон — и зафиксируй выбранный сценарий в state_at_end.chosen_scenario.${hasCustomTactics ? " Обязательно покажи на поле и прокомментируй в эфире реальное исполнение заданных установок команд уже в 1-м тайме!" : ""}
- Обязательно верни "state_at_end.voice_continuity_note": короткий (2–3 предложения) паспорт твоего комментаторского голоса, тембра, манеры речи и 2–3 сквозных сюжетных нитей этого матча (чтобы 2-й тайм звучал КАК ТОТ ЖЕ САМЫЙ комментатор и та же трансляция, без смены личности).
- Сначала дай прематч по разделу 0 (события с отрицательными минутами от -15 до -1 и допустимыми для него типами), затем kickoff на 1-й минуте и игру по выбранному сценарию.
- ОБЯЗАТЕЛЬНЫЕ ИНТЕРВЬЮ 1-Й ЧАСТИ В "state_at_end.interviews_part1" (НИКАКИХ штампов пресс-службы, все спикеры говорят РАЗНЫМ живым языком!):
  • ГОЛОСА ТРЕНЕРОВ:
    - ${cHomeName} («${H}», типаж: ${coachHomePersona.label}): ${coachHomePersona.promptGuide}
    - ${cAwayName} («${A}», типаж: ${coachAwayPersona.label}): ${coachAwayPersona.promptGuide}
  • "preMatchHome": массив из 3–4 РАЗНЫХ коротких флеш-Q&A ({"question":"...","answer":"..."}) с ${cHomeName} перед матчем — живая смесь тем: игровой план и стартовый выбор, атмосфера/погода/готовность команды, резерв или стандарты, и (иногда, примерно раз в пару матчей или при явной серии/дерби, НЕ в каждом матче!) 1 колкий/неудобный вопрос без предсказаний счёта и минут голов.
  • "preMatchAway": массив из 3–4 РАЗНЫХ коротких флеш-Q&A ({"question":"...","answer":"..."}) с ${cAwayName} — другие углы (дорога, статус андердога/фаворита, план на мяч/прессинг, фланги/сдерживание), а острый/неудобный вопрос — только если реально есть повод (БЕЗ предсказаний счёта!).${isBreakEnd || b < totalMin ? `
  • "halftimePlayerHome": {"playerName":"Точное Имя игрока ${H} из 1-го тайма","qa":[{"question":"...","answer":"..."},{"question":"...","answer":"..."},{"question":"...","answer":"..."}]} — флеш-интервью в перерыве на голом пульсе: ОБЯЗАТЕЛЬНО 3–4 РАЗНЫХ вопроса и ответа! Знает ТОЛЬКО события 1-го тайма и счёт к перерыву! ВЫДЕРЖИ ХАРАКТЕР ИГРОКА из раздела 8 (возраст, национальность, характер/позиция): дерзкий может огрызнуться или уколоть соперника/судей, ветеран — жёстко разобрать расслабленность, молодой — сбиваться от адреналина, вратарь/защитник — рубить короткими сухими фразами. Спрашивай по делу про острые эпизоды, темп или ошибки 1-го тайма (колкие вопросы — только если есть реальный провал или нервный эпизод).
  • "halftimePlayerAway": {"playerName":"Точное Имя игрока ${A} из 1-го тайма","qa":[{"question":"...","answer":"..."},{"question":"...","answer":"..."},{"question":"...","answer":"..."}]} — то же для «${A}» (ОБЯЗАТЕЛЬНО 3–4 РАЗНЫХ вопроса и ответа!), но с ПОЛНОСТЬЮ ДРУГИМИ вопросами, другой манерой речи и углом разбора (КАТЕГОРИЧЕСКИ ЗАПРЕЩЕНО задавать обоим игрокам одинаковые или зеркальные вопросы!).` : ""}`;
  } else {
    u += ` Прематч уже прошёл: события с отрицательными минутами НЕ создавай, продолжай ровно с минуты ${a}.
- ЕДИНАЯ ЛИЧНОСТЬ И СВЯЗКА С 1-М ТАЙМОМ (НЕ НОВЫЙ КОММЕНТАТОР!): ты — ТОТ ЖЕ САМЫЙ комментатор/дуэт и та же редакционная мысль, что вела прематч и 1-й тайм! Продолжай те же интонации, метафоры, сюжетные дуги и оценку выездной логистики, опираясь на события 1-го тайма.${ctx.voiceContinuityNote ? `\n- ТВОЙ ПАСПОРТ ГОЛОСА И НИТИ ИЗ 1-ГО ТАЙМА (СТРОГО ДЕРЖИСЬ ЭТОГО): ${ctx.voiceContinuityNote}` : ""}${ctx.halftimeInterviewRecap ? `\n- РЕПЛИКИ ИГРОКОВ В ПЕРЕРЫВЕ У БРОВКИ: ${ctx.halftimeInterviewRecap}` : ""}
- Развивай или логично переламывай выбранный сценарий исходя из текущего счёта, карточек, усталости, дороги, замен, тренерских корректировок в перерыве И заданных в разделах 6–7 установок/условий на 2-й тайм; итог обнови в state_at_end.chosen_scenario, state_at_end.voice_continuity_note, state_at_end.halftime_digest, state_at_end.halftime_adjustments и state_at_end.momentum_note.`;
  }
  if (isBreakEnd) {
    const endPNum = breakMins.indexOf(b) + 1;
    u += isEtPhase
      ? ` В КОНЦЕ ЭТОГО ОТРЕЗКА (на ${b}-й мин.) ОБЯЗАЛЬНО дай событие type="halftime" (короткий перерыв перед вторым дополнительным таймом) и обнови "state_at_end.halftime_digest" (2–3 факта).`
      : ` В КОНЦЕ ЭТОГО ОТРЕЗКА (около ${b}-й мин.) ОБЯЗАТЕЛЬНО дай событие type="halftime" (перерыв после ${endPNum}-го тайма). ОБЯЗАТЕЛЬНЫЙ «КОНСПЕКТ ПЕРЕРЫВА» В "state_at_end.halftime_digest": НЕ ограничивайся одним общим предложением! Верни массив из 3–4 конкретных фактов по итогам ${endPNum}-го тайма: 1) какой рисунок игры сложился, кто владел инициативой и через какие зоны/фланги шли главные атаки и моменты; 2) кто из конкретных игроков выделяется (кто тащит/опасен/спасает, кто проваливается, кто «горит» на ЖК или уже явно «наелся», в т.ч. из-за дороги); 3) какую логичную перестановку, коррекцию темпа или замену делают тренеры обеих команд в перерыве (с учётом их характера и предматчевой установки владельца); 4) главный узел напряжения/уязвимость на старт следующего тайма.`;
  }
  if (!isEtPhase && a > 1 && (isBreakEnd || b >= totalMin)) {
    const missingP1: string[] = [];
    if (!ctx._interviewsPart1?.preMatchHome) missingP1.push(`"preMatchHome" (3–4 Q&A с ${cHomeName})`);
    if (!ctx._interviewsPart1?.preMatchAway) missingP1.push(`"preMatchAway" (3–4 Q&A с ${cAwayName})`);
    if (!ctx._interviewsPart1?.halftimePlayerHome) missingP1.push(`"halftimePlayerHome" ({"playerName":"...","qa":[3–4 Q&A]})`);
    if (!ctx._interviewsPart1?.halftimePlayerAway) missingP1.push(`"halftimePlayerAway" ({"playerName":"...","qa":[3–4 Q&A]})`);
    if (missingP1.length > 0) {
      u += ` ДОЗАПОЛНИ ПРОПУЩЕННЫЕ БЛОКИ В "state_at_end.interviews_part1" (чтобы не требовался лишний запрос): ${missingP1.join(", ")}${!ctx.voiceContinuityNote ? `, а также "state_at_end.voice_continuity_note"` : ""}.`;
    }
  }
  if (pResumeIdx > 0) {
    u += isEtPhase
      ? ` Начни второй тайм дополнительного времени со свистка (type="kickoff" на ${a}-й мин.) и доведи овертайм до развязки.`
      : ` ПАМЯТЬ ${pResumeIdx + 1}-ГО ТАЙМА: НЕ начинай ${pResumeIdx + 1}-й тайм с чистого листа! Начни отрезок со свистка (type="kickoff" на ${a}-й мин.) и опирайся на «КОНСПЕКТ ПЕРЕРЫВА», перерывные интервью и заданную тактику команд (включая установки на 2-й тайм и реакции на счёт из раздела 7): покажи в игре, как работают или ломаются перестановки тренеров, развивай/перекрывай проблемные зоны и фланги и учитывай конкретных игроков, которые выделяются, устали (в т.ч. от выезда во 2-м тайме) или «горят» на жёлтой карточке.`;
  }
  if (b >= totalMin) {
    const playedIns = new Set<string>((st?.ins || []).map((x: string) => String(x || "").trim().toLowerCase()));
    const playedOff = new Set<string>((st?.off || []).map((x: string) => String(x || "").trim().toLowerCase()));
    const formatRatingRoster = (s: "home" | "away", teamLabel: string) => {
      const starters: string[] = ctx.lineup?.[s]?.starters || [];
      const bench: string[] = ctx.lineup?.[s]?.bench || [];
      const all = [
        ...starters.map((pid) => ({ pid, role: playedOff.has(String(ctx.names?.[pid] || "").trim().toLowerCase()) ? "старт (ушёл до перерыва)" : "старт" })),
        ...bench.map((pid) => ({ pid, role: playedIns.has(String(ctx.names?.[pid] || "").trim().toLowerCase()) ? "вышел в 1-м тайме" : "скамейка (если выйдет во 2-м тайме — оцени, если не выйдет — не включай)" }))
      ];
      return `${teamLabel}:\n` + all.map((it) => `  - ${it.pid} | ${ctx.names?.[it.pid] || it.pid} | ${ctx.slotPos?.[it.pid] || ctx.pos?.[it.pid] || "ПЗ"} | ${it.role}`).join("\n");
    };
    const headRefLabel = ctx.refereeCrew?.head?.name || "главный арбитр матча";
    const varRefLabel = ctx.refereeCrew?.var || "главный видеоассистент VAR";
    const avarRefLabel = ctx.refereeCrew?.avar || "AVAR";
    const asstsLabel = [ctx.refereeCrew?.asst1, ctx.refereeCrew?.asst2].filter(Boolean).join(" и ") || "ассистенты на линии";
    u += isEtPhase
      ? ` Это конец дополнительного времени: на ${totalMin}-й минуте (или сразу после золотого гола) заверши событием fulltime.
ОБЯЗАТЕЛЬНЫЙ ИТОГ УСТАЛОСТИ В "state_at_end.energy_spent" и ОБНОВЛЁННАЯ ОЦЕНКА СУДЕЙСТВА В "state_at_end.referee_eval"${supportsVar ? `, "state_at_end.var_eval"` : ""} и "state_at_end.assistants_eval" (с учётом овертайма).`
      : ` Это ФИНАЛЬНАЯ ЧАСТЬ МАТЧА (2-й тайм + всё послематчевое — без дополнительных запросов после этого ответа!): на ${totalMin}-й минуте (или с учётом добавленных минут ${totalMin}–${totalMin + 4}) заверши событием fulltime; после финального свистка по разделу 0.8 можно добавить 1–3 события (min ${totalMin}–${totalMin + 5}, типы crowd | tactical_note | incident).`;
    u += `
ОБЯЗАТЕЛЬНЫЙ ИТОГ УСТАЛОСТИ В "state_at_end.energy_spent": оцени персонально каждого игрока, выходившего на поле в этом матче (оба старта и все замены), кто на сколько % устал ИМЕННО ПО ПРОДЕЛАННОЙ РАБОТЕ В МАТЧЕ (НЕ одинаково по минутам!):
- Формат: "energy_spent": {"Имя Фамилия": {"spent": целое_0_60, "reason": "коротко почему"}}.
- Вратари (ВР) почти всё время стоят в воротах, мало бегают и мало устают: 3–10% в обычной игре, 11–16% лишь при множестве сейвов/выходов.
- Если защитник/опорник стоял сзади и мало двигался — 10–17%. Обычный рабочий матч полевого основы — 18–28%. Жёсткий прессинг весь матч, постоянные рывки по бровке, игра в меньшинстве, длинный выезд, тяжёлое поле/жара — 30–46%. Замены в концовке — 3–14%.
ОБЯЗАТЕЛЬНАЯ ОЦЕНКА СУДЕЙСКОЙ БРИГАДЫ В ЭТОМ ЖЕ ОТВЕТЕ (отдельный запрос на судей не выполняется!):
- "state_at_end.referee_eval" (главный судья — ${headRefLabel}): оцени качество его работы ЗА ВЕСЬ МАТЧ (1-й и 2-й таймы, дисциплину, ключевые свистки и судейские ошибки) строго по шкале от 2.0 до 10.0: {"rating": число, "summary": "1 живое предложение за что оценка"}. 9.0–10.0 за блестящее судейство сложного матча; 7.5–8.9 за уверенную работу; 6.0–7.4 при заметных помарках; 2.0–5.9 при серьёзных или грубых ошибках. Закономерная КК или точный пенальти НЕ снижают оценку.${supportsVar ? `\n- "state_at_end.var_eval" (видеоассистенты: VAR — ${varRefLabel}, AVAR — ${avarRefLabel}): ОБЯЗАТЕЛЬНО оцени работу VAR и AVAR ЗА ВЕСЬ МАТЧ по шкале от 2.0 до 10.0: {"rating": число, "avarRating": число, "summary": "1 предложение за что оценка"} (9.0–10.0 за идеальные спасительные пересмотры; 7.5–8.9 за чёткую безошибочную работу; 2.0–5.9 при пропущенной грубой ошибке при включённом ВАР).` : ""}
- "state_at_end.assistants_eval" (лайнсмены — ${asstsLabel}): {"rating": число_2_0_10_0, "summary": "1 короткое предложение по офсайдам и работе на линии"}.
ОБЯЗАТЕЛЬНЫЕ ПОСЛЕМАТЧЕВЫЕ ИНТЕРВЬЮ И ОЦЕНКИ В ТОМ ЖЕ JSON ("state_at_end"):
1) "interviews_post" (ЖИВАЯ ПРЕСС-КОНФЕРЕНЦИЯ БЕЗ ПРЕСС-ШТАМПОВ! Запрещены шаблоны вроде «отдали все силы», «единый коллектив», «будем работать дальше»):
   - Голос тренера «${H}» (${cHomeName}, ${coachHomePersona.label}): ${coachHomePersona.promptGuide}
   - Голос тренера «${A}» (${cAwayName}, ${coachAwayPersona.label}): ${coachAwayPersona.promptGuide}
   - "postMatchHome": ОБЯЗАТЕЛЬНО 3–4 РАЗНЫХ живых Q&A для ${cHomeName} по реальному сюжету ЭТОГО матча. Если игра проиграна, упущена победа, были провалившиеся замены, КК, свист трибун или споры по VAR — пресса бьёт неудобными вопросами; если же это уверенная победа или спокойная ничья — больше нормальных вопросов о ключевых эпизодах, эмоциях раздевалки, заменах и игре (и лишь изредка лёгкая подколка). Тренер отвечает строго в своей манере: может съязвить, огрызнуться на наезд, разобрать эпизод по-профессорски или коротко отрезать без дипломатии.
   - "postMatchAway": ОБЯЗАТЕЛЬНО 3–4 РАЗНЫХ живых Q&A для ${cAwayName} с другим углом разбора и совершенно иной манерой ответа!
2) "ratings": массив оценок КАЖДОМУ футболисту из обоих стартов и ВСЕМ игрокам, вышедшим на замену в 1-м или 2-м тайме (НЕ включай тех, кто так и остался на скамейке!):
   [{"id":"точное_ID_из_справочника_ниже","name":"Имя Фамилия","rating":6.7,"note":"кратко по делу"}].
   Шкала SofaScore/WhoScored от 4.0 до 10.0 (шаг 0.1): основа за ровный матч 6.4–6.8 (победители ~6.6–7.1, проигравшие ~5.9–6.5); сильный матч без голов/передач 7.1–7.8; герои матча 7.8–9.7 (9.5–10.0 лишь за исторический перформанс); провал/КК/автогол/привоз 4.2–5.8; выход в концовке на 10–15 мин без результативных действий/ошибок 6.0–6.4.
3) "motmId": "id_лучшего_игрока_матча" (из списка ratings).
4) "motmInterview": {"headline":"Живой нешаблонный заголовок","qa":[{"question":"...","answer":"..."},{"question":"...","answer":"..."},{"question":"...","answer":"..."}],"mood":"tense|irritated|proud|blunt|refusal|fired_up"} — флеш-интервью лучшего игрока матча (ОБЯЗАТЕЛЬНО 3–4 РАЗНЫХ живых вопроса и ответа!) строго в его индивидуальной манере (характер/возраст/позиция из раздела 8!): про реальные эмоции, моменты, концовку и трибуны; неудобный/колючий вопрос уместен только при реальном инциденте (промах, конфликт, тяжёлый отскок) и НЕ в каждой игре, БЕЗ вопросов и фраз про тактику, схемы или установку тренера!
СПРАВОЧНИК ID ИГРОКОВ ДЛЯ "state_at_end.ratings" и "motmId":
${formatRatingRoster("home", H)}
${formatRatingRoster("away", A)}`;
  }
  if (String(ctx.adminMatchNote || "").trim()) {
    u += `\n\n[\u041F\u041E\u041C\u0415\u0422\u041A\u0410 \u0410\u0414\u041C\u0418\u041D\u0418\u0421\u0422\u0420\u0410\u0422\u041E\u0420\u0410 \u041F\u041E \u042D\u0422\u041E\u041C\u0423 \u041C\u0410\u0422\u0427\u0423 (\u0443\u0447\u0442\u0438 \u0432 \u0445\u043E\u0434\u0435 \u0438\u0433\u0440\u044B, \u0438\u043D\u0442\u0435\u0440\u0432\u044C\u044E \u0438 \u043A\u043E\u043C\u043C\u0435\u043D\u0442\u0430\u0440\u0438\u044F\u0445, \u0441\u0442\u0440\u043E\u0433\u043E \u0441\u043E\u0431\u043B\u044E\u0434\u0430\u044F \u0444\u043E\u0440\u043C\u0430\u0442 JSON)]:\n${String(ctx.adminMatchNote).trim()}`;
  }
  return u;
}
}
