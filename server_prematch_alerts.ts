import {
  AWAY_LOGISTICS_LOCK_BEFORE_MS,
  getAwayLogisticsLockInfo,
  isAwayOrTravelFixture,
  type AwayLogisticsServerContext,
} from "./server_away_logistics.ts";

export interface PreMatchRiskIssue {
  code: "missing_lineup" | "missing_logistics" | "unresolved_incident" | "missing_squad" | "missing_staff";
  title: string;
  detail: string;
  urgent: boolean;
}

export interface PreMatchRiskEvaluation {
  teamId: string;
  teamName: string;
  fixtureId: string;
  techDefeatEnabled: boolean;
  needsTravel: boolean;
  travelOrganized: boolean;
  destCity: string;
  distKm: number;
  exemptSecondTeam: boolean;
  logisticsLockAt: number | null;
  lineupLockAt: number | null;
  issues: PreMatchRiskIssue[];
}

export interface PreMatchAlertsContext {
  getDb: () => any;
  save: (dirtyKeys?: string | string[] | Set<string>) => void;
  S: () => string;
  team: (id: string) => any;
  tn: (id: string) => string;
  compName: (id: string) => string;
  roundLabel: (f: any) => string;
  sideDisplayName: (f: any, side: "home" | "away") => string;
  esc: (s: any) => string;
  realAt: (f: any) => Date;
  isClubOwned: (tid: string) => boolean;
  isSecondOrReserveTeam?: (tid: string) => boolean;
  isIntraSquad: (f: any) => boolean;
  intraSquadClubPlayers: (tid: string) => any[];
  ntTypeOfTid: (tid: string) => any;
  squadOf: (tid: string) => any[];
  hasStaffRole: (tid: string, role: string) => boolean;
  REQUIRED_STAFF_ROLES: string[];
  STAFF_ROLES: Record<string, { title?: string }>;
  lineupKey: (f: any, tid: string, side?: "home" | "away") => string;
  isTechDefeatEnabledForFixture: (f: any) => boolean;
  getSeasonBreakBlockReason: (f: any) => string | null;
  isOwnedByOtherInstance: (f: any) => boolean;
  getLogisticsCtx: () => AwayLogisticsServerContext;
  resolveClubTgChatIds: (teamIds: Array<string | null | undefined>) => string[];
  enqueueClubTgMessage: (teamIds: Array<string | null | undefined>, text: string, opts?: { replyMarkup?: any }) => void;
  hasBotTokenConfigured?: () => boolean;
  isPersonalBotAlertsEnabled?: () => boolean;
  FRIENDLY_COMP?: string;
  LINEUP_LOCK_BEFORE_MS?: number;
}

export const DEFAULT_PREMATCH_ALERT_LEAD_HOURS = 2;
export const PREMATCH_ALERT_CHECK_INTERVAL_MS = 45 * 60 * 1000;
const MIN_REMAINING_BEFORE_KICKOFF_MS = 5 * 60 * 1000;
const ALERT_RESCHEDULE_DELTA_MS = 10 * 60 * 1000;
const ALERT_RETENTION_MS = 7 * 24 * 60 * 60 * 1000;

export function normalizePreMatchLeadHours(raw: any): number {
  const n = Number(raw);
  if (!Number.isFinite(n) || n <= 0) return DEFAULT_PREMATCH_ALERT_LEAD_HOURS;
  return Math.max(1, Math.min(6, Math.round(n)));
}

function formatMskClock(ts: number): string {
  try {
    return new Date(ts).toLocaleTimeString("ru-RU", {
      timeZone: "Europe/Moscow",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

function pluralRu(n: number, one: string, few: string, many: string): string {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return one;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few;
  return many;
}

function formatDurationRu(ms: number): string {
  const totalMin = Math.max(1, Math.round(ms / 60_000));
  const hrs = Math.floor(totalMin / 60);
  const mins = totalMin % 60;
  const hrWord = pluralRu(hrs, "час", "часа", "часов");
  const minWord = pluralRu(mins, "минута", "минуты", "минут");
  if (hrs > 0 && mins > 0) return `${hrs} ${hrWord} ${mins} ${minWord}`;
  if (hrs > 0) return `${hrs} ${hrWord}`;
  return `${mins} ${minWord}`;
}

function formatLeftPhraseRu(ms: number): string {
  const totalMin = Math.max(1, Math.round(ms / 60_000));
  const hrs = Math.floor(totalMin / 60);
  const mins = totalMin % 60;
  const dur = formatDurationRu(ms);
  if (hrs === 1 && mins === 0) return `остался ${dur}`;
  if (hrs === 0 && mins % 10 === 1 && mins % 100 !== 11) return `осталась ${dur}`;
  return `осталось ${dur}`;
}

export function evaluateClubPreMatchRisks(
  ctx: PreMatchAlertsContext,
  f: any,
  tid: string,
  nowMs = Date.now()
): PreMatchRiskEvaluation | null {
  if (!f || !tid || f.status !== "scheduled" || f.noRestrictions) return null;
  const t = ctx.team(tid);
  if (!t || !ctx.isClubOwned(tid)) return null;
  if (ctx.ntTypeOfTid(tid) || t.national || t.nationalForeign) return null;

  const db = ctx.getDb();
  const techEnabled = Boolean(ctx.isTechDefeatEnabledForFixture(f));
  const intra = ctx.isIntraSquad(f);
  const exemptSecondTeam = Boolean(ctx.isSecondOrReserveTeam?.(tid));
  const lineupLockBeforeMs = Number(ctx.LINEUP_LOCK_BEFORE_MS || 10 * 60 * 1000);
  const kickoffMs = ctx.realAt(f).getTime();
  const hasRealKickoff = /^\d{4}-\d{2}-\d{2}$/.test(String(f.realDate || "").trim()) && Number.isFinite(kickoffMs);
  const lineupLockAt = hasRealKickoff && !exemptSecondTeam ? kickoffMs - lineupLockBeforeMs : null;

  const issues: PreMatchRiskIssue[] = [];

  if (techEnabled) {
    const kickoffHint = hasRealKickoff
      ? `${formatLeftPhraseRu(Math.max(0, kickoffMs - nowMs))}, до ${formatMskClock(kickoffMs)} МСК`
      : "до начала матча";

    if (intra) {
      const uniqCount = new Set(ctx.intraSquadClubPlayers(tid).map((p: any) => p?.id).filter(Boolean)).size;
      if (uniqCount < 22) {
        issues.push({
          code: "missing_squad",
          title: "Недостаточно игроков для спарринга",
          detail: `в клубе ${uniqCount} из 22 минимально необходимых игроков — доберите игроков в кабинете клуба (${kickoffHint}), иначе будет тех. поражение`,
          urgent: true,
        });
      }
    } else if ((!ctx.ntTypeOfTid(tid) && !db.squads?.[tid]) || ctx.squadOf(tid).length < 11) {
      const curLen = ctx.squadOf(tid).length;
      issues.push({
        code: "missing_squad",
        title: "Не подана полная заявка команды",
        detail: `${curLen > 0 ? `в заявке ${curLen} из 11 минимально необходимых игроков` : "заявка на сезон не сформирована"} — подайте заявку (минимум 11 игроков) в кабинете клуба (${kickoffHint}), иначе будет тех. поражение`,
        urgent: true,
      });
    }

    const missRoles = (ctx.REQUIRED_STAFF_ROLES || []).filter((r) => !ctx.hasStaffRole(tid, r));
    if (missRoles.length > 0) {
      const roleTitles = missRoles.map((r) => ctx.STAFF_ROLES?.[r]?.title || r).join(", ");
      issues.push({
        code: "missing_staff",
        title: "Не укомплектован обязательный тренерский штаб",
        detail: `отсутствуют: ${roleTitles} — назначьте недостающих специалистов в разделе «Штаб» (${kickoffHint}), иначе будет тех. поражение`,
        urgent: true,
      });
    }
  }

  if (intra) {
    const missHome = !db.lineups?.[ctx.lineupKey(f, tid, "home")];
    const missAway = !db.lineups?.[ctx.lineupKey(f, tid, "away")];
    if (missHome || missAway) {
      const sidesText = missHome && missAway
        ? "не поданы оба состава спарринга"
        : missHome
          ? `не подан состав команды «${f.homeLabel || "Основа"}»`
          : `не подан состав команды «${f.awayLabel || "Запас"}»`;
      const lockHint = lineupLockAt
        ? (nowMs >= lineupLockAt
            ? `окно подачи состава уже закрывается (${formatMskClock(lineupLockAt)} МСК) — срочно отправьте заявку в кабинете клуба`
            : `отправьте в кабинете клуба: до закрытия подачи состава ${formatLeftPhraseRu(lineupLockAt - nowMs)} (до ${formatMskClock(lineupLockAt)} МСК)${techEnabled ? " — успей подать, иначе будет тех. поражение" : ""}`)
        : "успейте отправить в кабинете клуба до начала матча";
      issues.push({
        code: "missing_lineup",
        title: "Не подан состав на матч",
        detail: `${sidesText} — ${lockHint}`,
        urgent: true,
      });
    }
  } else {
    const side: "home" | "away" = f.home === tid ? "home" : "away";
    if (!db.lineups?.[ctx.lineupKey(f, tid, side)]) {
      const lockHint = lineupLockAt
        ? (nowMs >= lineupLockAt
            ? `окно подачи состава уже закрывается (${formatMskClock(lineupLockAt)} МСК) — срочно отправьте заявку в кабинете клуба`
            : `отправьте заявку в кабинете клуба: до закрытия подачи состава ${formatLeftPhraseRu(lineupLockAt - nowMs)} (до ${formatMskClock(lineupLockAt)} МСК)${techEnabled ? " — успей подать, иначе будет тех. поражение" : " — успей отправить до закрытия окна"}`)
        : "необходимо подать состав в кабинете клуба до начала матча";
      issues.push({
        code: "missing_lineup",
        title: "Не подан стартовый состав на матч",
        detail: lockHint,
        urgent: true,
      });
    }
  }

  const logisticsCtx = ctx.getLogisticsCtx();
  const travelCheck = isAwayOrTravelFixture(logisticsCtx, f, tid);
  const logKey = `${f.id}:${tid}`;
  const logRec = db.awayLogistics?.[logKey] || null;
  const travelOrganized = Boolean(travelCheck.needsTravel && logRec?.confirmedAt);
  const lockInfo = travelCheck.needsTravel ? getAwayLogisticsLockInfo(logisticsCtx, f, nowMs, tid) : null;

  if (travelCheck.needsTravel) {
    if (!logRec?.confirmedAt) {
      const lockAtMs = lockInfo?.lockAt || (hasRealKickoff && !exemptSecondTeam ? kickoffMs - AWAY_LOGISTICS_LOCK_BEFORE_MS : null);
      const lockHint = exemptSecondTeam
        ? "оформите выезд в разделе «Выезд на матч» до старта (для дубля без тайм-лока, но без выезда грозит ТП)"
        : lockAtMs
          ? (nowMs >= lockAtMs
              ? `окно подачи выезда за 1 час до матча уже закрылось (${formatMskClock(lockAtMs)} МСК) — срочно проверьте статус в разделе «Выезд на матч» или свяжитесь с админом`
              : `оформите маршрут и отель в разделе «Выезд на матч»: до закрытия возможности подать выезд ${formatLeftPhraseRu(lockAtMs - nowMs)} (до ${formatMskClock(lockAtMs)} МСК)${techEnabled ? " — успей подать, иначе будет тех. поражение" : " — успей оформить до закрытия окна"}`)
          : "необходимо подтвердить маршрут и отель в разделе «Выезд на матч» до матча";
      issues.push({
        code: "missing_logistics",
        title: `Предстоит выезд в г. ${travelCheck.destCity} (${travelCheck.distKm} км) — выезд не оформлен`,
        detail: lockHint,
        urgent: true,
      });
    } else if (logRec.incident && !logRec.incident.resolved) {
      const fixCost = Number(logRec.incident.fixCost || 0);
      const costHint = fixCost > 0 ? `решение: €${fixCost.toLocaleString("ru-RU")}` : "устраните в разделе «Выезд на матч»";
      const incWindowHint = lockInfo?.lockAt && nowMs < lockInfo.lockAt
        ? `, до закрытия окна ${formatLeftPhraseRu(lockInfo.lockAt - nowMs)}`
        : "";
      issues.push({
        code: "unresolved_incident",
        title: `Дорожная накладка по выезду: ${logRec.incident.title}`,
        detail: `маршрут в г. ${travelCheck.destCity} требует внимания — устраните накладку в разделе «Выезд на матч» (${costHint}${incWindowHint})`,
        urgent: true,
      });
    }
  }

  return {
    teamId: tid,
    teamName: ctx.tn(tid) || t.name || tid,
    fixtureId: f.id,
    techDefeatEnabled: techEnabled,
    needsTravel: Boolean(travelCheck.needsTravel),
    travelOrganized,
    destCity: travelCheck.destCity || "",
    distKm: Number(travelCheck.distKm || 0),
    exemptSecondTeam,
    logisticsLockAt: lockInfo?.lockAt || null,
    lineupLockAt,
    issues,
  };
}

export function buildPreMatchTgAlertMessage(
  ctx: PreMatchAlertsContext,
  f: any,
  evalRes: PreMatchRiskEvaluation,
  nowMs = Date.now()
): { text: string; replyMarkup?: any } {
  const db = ctx.getDb();
  const kickoffMs = ctx.realAt(f).getTime();
  const remainingMs = Math.max(0, kickoffMs - nowMs);
  const remainStr = formatDurationRu(remainingMs);
  const kickoffClock = formatMskClock(kickoffMs);
  const hName = ctx.sideDisplayName(f, "home");
  const aName = ctx.sideDisplayName(f, "away");
  const compTitle = ctx.compName(f.comp) || String(f.comp || "");
  const rLbl = ctx.roundLabel(f);
  const stageStr = rLbl ? `${compTitle} · ${rLbl}` : compTitle;

  const hasUrgentTechRisk = evalRes.techDefeatEnabled && evalRes.issues.some(
    (i) => i.code === "missing_lineup" || i.code === "missing_logistics" || i.code === "missing_squad" || i.code === "missing_staff"
  );

  const headerLine = hasUrgentTechRisk
    ? `🚨 <b>СРОЧНО! До матча ${ctx.esc(remainStr)} — грозит техническое поражение (0:3)</b>`
    : `⏰ <b>Срочное напоминание перед матчем (осталось ${ctx.esc(remainStr)})</b>`;

  const issueLines = evalRes.issues.map((iss) => {
    const icon = iss.code === "missing_logistics"
      ? "✈️"
      : iss.code === "unresolved_incident"
        ? "⚠️"
        : "❌";
    return `• ${icon} <b>${ctx.esc(iss.title)}</b>\n   <i>${ctx.esc(iss.detail)}</i>`;
  });

  const footerLine = hasUrgentTechRisk
    ? `\n\n⛔️ <b>Если не устранить проблемы до начала матча, клубу будет засчитано техническое поражение 0:3 и начислен штраф КДК.</b>`
    : `\n\n📌 Пожалуйста, проверьте подготовку команды в кабинете клуба до стартового свистка.`;

  const siteUrl = String(db?.settings?.siteUrl || process.env.APP_URL || "").trim().replace(/\/+$/, "");
  const isHttpsUrl = /^https:\/\//i.test(siteUrl);
  const linkLine = siteUrl ? `\n\n🔗 <a href="${ctx.esc(siteUrl)}/#/club">Открыть кабинет клуба</a>` : "";
  const replyMarkup = isHttpsUrl
    ? { inline_keyboard: [[{ text: "⚽ Открыть кабинет клуба", web_app: { url: `${siteUrl}/#/club` } }]] }
    : undefined;

  const text =
    `${headerLine}\n\n` +
    `🏟 Клуб: <b>«${ctx.esc(evalRes.teamName)}»</b>\n` +
    `⚽ Матч: <b>${ctx.esc(hName)} — ${ctx.esc(aName)}</b>\n` +
    `🏆 Турнир: <b>${ctx.esc(stageStr)}</b>\n` +
    `🕒 Начало: <b>${ctx.esc(kickoffClock)} МСК</b>\n\n` +
    `<b>Что нужно срочно сделать:</b>\n` +
    issueLines.join("\n") +
    footerLine +
    linkLine;

  return { text, ...(replyMarkup ? { replyMarkup } : {}) };
}

export interface PreMatchAlertSentItem {
  fixtureId: string;
  teamId: string;
  kickoffMs: number;
  issueCodes: string[];
  chatIdsCount: number;
}

export function scanPreMatchTgAlerts(
  ctx: PreMatchAlertsContext,
  opts?: {
    nowMs?: number;
    leadHours?: number;
    respectChannelRules?: boolean;
    dispatch?: (teamIds: string[], text: string, opts?: { replyMarkup?: any }) => void;
  }
): { checkedFixtures: number; alertsQueued: number; items: PreMatchAlertSentItem[] } {
  const db = ctx.getDb();
  if (!db || db._wipedEmpty || !Array.isArray(db.teams) || !db.teams.length) {
    return { checkedFixtures: 0, alertsQueued: 0, items: [] };
  }

  const respectRules = opts?.respectChannelRules !== false;
  if (respectRules) {
    if (typeof ctx.isPersonalBotAlertsEnabled === "function" && !ctx.isPersonalBotAlertsEnabled()) {
      return { checkedFixtures: 0, alertsQueued: 0, items: [] };
    }
    if (typeof ctx.hasBotTokenConfigured === "function" && !ctx.hasBotTokenConfigured()) {
      return { checkedFixtures: 0, alertsQueued: 0, items: [] };
    }
  }

  const nowMs = Number.isFinite(opts?.nowMs) ? Number(opts!.nowMs) : Date.now();
  const leadHours = normalizePreMatchLeadHours(opts?.leadHours ?? db.settings?.preMatchTgLeadHours);
  const leadWindowMs = leadHours * 60 * 60 * 1000;
  const curSeason = ctx.S();

  if (!db.preMatchTgAlerts || typeof db.preMatchTgAlerts !== "object" || Array.isArray(db.preMatchTgAlerts)) {
    db.preMatchTgAlerts = {};
  }

  let dirty = false;
  for (const [k, rec] of Object.entries(db.preMatchTgAlerts) as [string, any][]) {
    if (!rec || typeof rec !== "object" || nowMs - Number(rec.sentAt || 0) > ALERT_RETENTION_MS) {
      delete db.preMatchTgAlerts[k];
      dirty = true;
    }
  }

  const friendlyComp = ctx.FRIENDLY_COMP || "friendly_match";
  const dispatchFn = opts?.dispatch || ctx.enqueueClubTgMessage;
  const sentItems: PreMatchAlertSentItem[] = [];
  let checkedFixtures = 0;

  for (const f of db.fixtures || []) {
    if (!f || f.status !== "scheduled" || f.noRestrictions) continue;
    if (f.season && f.season !== curSeason) continue;
    if (ctx.isOwnedByOtherInstance(f)) continue;
    if (ctx.getSeasonBreakBlockReason(f)) continue;
    if (f.comp === friendlyComp && f.friendlyId) {
      const fr = (db.friendlyRequests || []).find((x: any) => x.id === f.friendlyId);
      if (!fr || fr.status !== "approved" || fr.adminApproval !== "approved") continue;
    }

    const hasExplicitDate = /^\d{4}-\d{2}-\d{2}$/.test(String(f.realDate || "").trim());
    if (!hasExplicitDate) continue;
    const kickoffMs = ctx.realAt(f).getTime();
    if (!Number.isFinite(kickoffMs)) continue;

    const remainingMs = kickoffMs - nowMs;
    if (remainingMs <= MIN_REMAINING_BEFORE_KICKOFF_MS || remainingMs > leadWindowMs) continue;

    checkedFixtures++;
    const teamIds = ctx.isIntraSquad(f)
      ? [f.home].filter(Boolean)
      : [...new Set([f.home, f.away].filter(Boolean))];

    for (const tid of teamIds) {
      const alertKey = `${f.id}:${tid}`;
      const prevAlert = db.preMatchTgAlerts[alertKey];
      if (prevAlert && Math.abs(Number(prevAlert.kickoffMs || 0) - kickoffMs) < ALERT_RESCHEDULE_DELTA_MS) {
        continue;
      }

      const evalRes = evaluateClubPreMatchRisks(ctx, f, tid, nowMs);
      if (!evalRes || !evalRes.issues.length) continue;

      const chatIds = ctx.resolveClubTgChatIds([tid]);
      if (!chatIds.length) continue;

      const msg = buildPreMatchTgAlertMessage(ctx, f, evalRes, nowMs);
      dispatchFn([tid], msg.text, msg.replyMarkup ? { replyMarkup: msg.replyMarkup } : undefined);

      db.preMatchTgAlerts[alertKey] = {
        fixtureId: f.id,
        teamId: tid,
        kickoffMs,
        sentAt: nowMs,
        issues: evalRes.issues.map((i) => i.code),
        chatIdsCount: chatIds.length,
      };
      dirty = true;
      sentItems.push({
        fixtureId: f.id,
        teamId: tid,
        kickoffMs,
        issueCodes: evalRes.issues.map((i) => i.code),
        chatIdsCount: chatIds.length,
      });
    }
  }

  if (dirty) ctx.save("preMatchTgAlerts");
  return { checkedFixtures, alertsQueued: sentItems.length, items: sentItems };
}
