/**
 * Общая чистая логика нормализации тренерского штаба (staff) и судейского корпуса (referees, assistants).
 * Используется и в CLI-скрипте scripts/cleanup_staff_officials.mjs,
 * и в серверном коде / админском API POST /api/admin/database/cleanup-staff-officials.
 */

export const LEAGUE_DEFAULT_COACH_REP = {
  rpl: 72,
  national: 78,
  fnl: 60,
  "2la_gold": 54,
  "2la_silver": 50,
  "2lb_1": 46,
  "2lb_2": 46,
  "2lb_3": 46,
  "2lb_4": 46,
  media: 45,
  media_div2: 45
};

export const VALID_COACH_STYLES = new Set(["possession", "press", "counter", "attack", "bus"]);

export const STAFF_OFFICIALS_REASON_LABELS = {
  "staff:reputation": "Репутация гл. тренера → число",
  "staff:style": "Стиль гл. тренера (style)",
  "staff:missing_head": "Команды без гл. тренера",
  "referees:bio_trim": "Длинное досье судьи (>700)",
  "referees:bio_placeholder": "Заглушка ИИ у судьи",
  "assistants:bio_placeholder": "Заглушка ИИ у ассистента",
  "assistants:bio_trim": "Длинное досье ассистента (>450)",
  "assistants:city_missing": "Пустой город ассистента → «Не указан»"
};

export const BASE_STAFF_OFFICIALS_REASONS = [
  "staff:reputation",
  "staff:style",
  "staff:missing_head",
  "referees:bio_trim",
  "referees:bio_placeholder",
  "assistants:bio_placeholder",
  "assistants:bio_trim"
];

export const ALLOWED_STAFF_OFFICIALS_REASONS = new Set([
  ...BASE_STAFF_OFFICIALS_REASONS,
  "assistants:city_missing"
]);

export const STAFF_OFFICIALS_TABLES = new Set(["staff", "referees", "assistants"]);

const PLACEHOLDER_BIO_RE = /нажмите\s*[«"'„“]?\s*сделать\s+портрет/i;

export function isPlaceholderOfficialBio(bio) {
  const s = String(bio || "").trim();
  if (!s) return false;
  return PLACEHOLDER_BIO_RE.test(s);
}

export function leagueDefaultCoachReputation(comp) {
  const key = String(comp || "").trim().toLowerCase();
  if (LEAGUE_DEFAULT_COACH_REP[key]) return LEAGUE_DEFAULT_COACH_REP[key];
  if (key.startsWith("2lb_")) return 46;
  if (key.startsWith("2la_")) return 52;
  if (key.startsWith("media")) return 45;
  return 62;
}

/**
 * @param {unknown} raw
 * @param {number | string} [compOrFallback=65]
 * @returns {number}
 */
export function normalizeCoachReputation(raw, compOrFallback = 65) {
  const fallbackNum =
    typeof compOrFallback === "number" && Number.isFinite(compOrFallback) && compOrFallback > 0
      ? Math.max(35, Math.min(95, Math.round(compOrFallback)))
      : leagueDefaultCoachReputation(compOrFallback);

  if (typeof raw === "number" && Number.isFinite(raw) && raw > 0) {
    return Math.max(35, Math.min(95, Math.round(raw)));
  }

  const s = String(raw ?? "").trim();
  if (!s) return fallbackNum;

  const parsed = Number(s.replace(",", "."));
  if (Number.isFinite(parsed) && parsed > 0) {
    return Math.max(35, Math.min(95, Math.round(parsed)));
  }

  const low = s.toLowerCase().replace(/ё/g, "е");
  if (/международ|миров|уефа|фифа/.test(low)) return 84;
  if (/топ|элит|легенд/.test(low)) return 82;
  if (/высок|высш|премьер/.test(low)) return 78;
  if (/националь|федераль|сборн/.test(low)) return 72;
  if (/стабиль|средн|крепк|хорош|рабоч|перв/.test(low)) return 65;
  if (/региональ|местн|второ/.test(low)) return 55;
  if (/низк|начинающ|дебют|молод/.test(low)) return 48;

  return fallbackNum;
}

export function normalizeCoachStyle(rawStyle, styleTitle = "", comp = "") {
  const direct = String(rawStyle || "").trim().toLowerCase();
  if (VALID_COACH_STYLES.has(direct)) return direct;

  const hay = `${direct} ${String(styleTitle || "").toLowerCase()}`.replace(/ё/g, "е");
  if (/прессинг|интенсив/.test(hay)) return "press";
  if (/контр|переход|быстр|фланг/.test(hay)) return "counter";
  if (/автобус|оборон|плотно|компакт|низк\S*\s+блок|прагмат/.test(hay)) return "bus";
  if (/атак|тотальн|открыт/.test(hay)) return "attack";
  if (/владен|контрол|комбинац|системн|пас/.test(hay)) return "possession";

  const key = String(comp || "").trim().toLowerCase();
  if (key.startsWith("2lb_") || key.startsWith("media")) return "counter";
  return "possession";
}

export function smartTrimText(text, maxLen) {
  const clean = String(text || "").replace(/\s+/g, " ").trim();
  const limit = Math.max(80, Number(maxLen) || 700);
  if (clean.length <= limit) return clean;

  const slice = clean.slice(0, limit);
  const minCut = Math.floor(limit * 0.5);
  let cut = -1;
  for (const sep of [". ", "! ", "? "]) {
    const idx = slice.lastIndexOf(sep);
    if (idx > cut) cut = idx;
  }
  if (cut >= minCut) {
    return slice.slice(0, cut + 1).trim();
  }
  const spaceIdx = slice.lastIndexOf(" ");
  if (spaceIdx >= minCut) {
    return slice.slice(0, spaceIdx).replace(/[,;:\-–—]+$/, "").trim() + "…";
  }
  return slice.replace(/[,;:\-–—]+$/, "").trim() + "…";
}

function formatLeaguesList(leagues) {
  const arr = Array.isArray(leagues)
    ? leagues.map((x) => String(x || "").trim().toUpperCase()).filter(Boolean)
    : [];
  return arr.length ? arr.join(", ") : "РПЛ, Кубок России";
}

export function neutralOfficialBio(official, role = "assistant") {
  const name = String(official?.name || "Арбитр").trim();
  const cityRaw = String(official?.city || "").trim();
  const cityPart = cityRaw && cityRaw.toLowerCase() !== "не указан" ? ` (${cityRaw})` : "";
  const leaguesText = formatLeaguesList(official?.leagues);
  const roleTitle = role === "referee" ? "Главный арбитр" : "Ассистент арбитра";
  return `${roleTitle} ${name}${cityPart}. Назначается на турниры: ${leaguesText}. Подробное досье пока не заполнено.`;
}

export function capOfficialBio(rawBio, official, role = "referee", maxLen) {
  const limit = maxLen || (role === "referee" ? 900 : 600);
  const clean = String(rawBio || "").trim();
  if (!clean || isPlaceholderOfficialBio(clean)) {
    return neutralOfficialBio(official, role);
  }
  return smartTrimText(clean, limit);
}

export function buildStaffOfficialsBackupTableName(table, now = new Date()) {
  if (!STAFF_OFFICIALS_TABLES.has(table)) {
    throw new Error(`Unsupported backup table: ${table}`);
  }
  const pad = (n) => String(n).padStart(2, "0");
  const stamp =
    `${now.getUTCFullYear()}${pad(now.getUTCMonth() + 1)}${pad(now.getUTCDate())}` +
    `${pad(now.getUTCHours())}${pad(now.getUTCMinutes())}${pad(now.getUTCSeconds())}`;
  const name = `${table}_backup_fix_${stamp}`;
  if (!/^(staff|referees|assistants)_backup_fix_\d{14}$/.test(name)) {
    throw new Error(`Invalid backup table name generated: ${name}`);
  }
  return name;
}

function previewStr(val, max = 140) {
  if (val === undefined || val === null) return "—";
  const s = String(val).replace(/\s+/g, " ").trim();
  if (!s) return "—";
  return s.length > max ? s.slice(0, max - 1) + "…" : s;
}

function pushDiff(diffs, field, before, after) {
  const bStr = before === undefined || before === null ? "" : String(before);
  const aStr = after === undefined || after === null ? "" : String(after);
  diffs.push({
    field,
    before: previewStr(before),
    after: previewStr(after),
    beforeLen: bStr.length,
    afterLen: aStr.length
  });
}

function isHeadCoachRecord(m) {
  return Boolean(m && m.role === "head");
}

function isNumericRepValid(raw) {
  return typeof raw === "number" && Number.isFinite(raw) && raw >= 35 && raw <= 95;
}

export function buildStaffOfficialsCleanupPlan({
  teams = [],
  staff = [],
  referees = [],
  assistants = [],
  getTeamCoach = null,
  trimRefBioMax = 700,
  trimAsstBioMax = 450,
  reasons = null,
  includeItems = true,
  maxItems = 500
} = {}) {
  const activeReasons = new Set(
    Array.isArray(reasons) && reasons.length
      ? reasons.filter((r) => ALLOWED_STAFF_OFFICIALS_REASONS.has(r))
      : BASE_STAFF_OFFICIALS_REASONS
  );

  const teamById = new Map();
  for (const row of teams) {
    const t = row?.data ? row.data : row;
    if (t?.id) teamById.set(t.id, t);
  }

  const toUpdate = [];
  const items = [];
  const countsByTable = { staff: 0, referees: 0, assistants: 0 };
  const reasonCounts = {};

  const recordEntry = (entry) => {
    toUpdate.push(entry);
    countsByTable[entry.table] = (countsByTable[entry.table] || 0) + 1;
    for (const ch of entry.changes) {
      reasonCounts[ch] = (reasonCounts[ch] || 0) + 1;
    }
    if (includeItems && items.length < maxItems) {
      items.push({
        table: entry.table,
        key: entry.key,
        id: entry.id,
        action: entry.action,
        name: entry.name,
        subtitle: entry.subtitle,
        comp: entry.comp || "",
        changes: entry.changes,
        diffs: entry.diffs
      });
    }
  };

  // 1. staff (head coaches: reputation + style)
  const headByTeamId = new Map();
  let maxStaffPos = -1;
  for (let i = 0; i < staff.length; i++) {
    const row = staff[i];
    const m = row?.data ? row.data : row;
    const pos = Number.isInteger(row?.pos) ? row.pos : i;
    if (pos > maxStaffPos) maxStaffPos = pos;
    if (!m || !m.id) continue;
    if (isHeadCoachRecord(m) && m.teamId) {
      headByTeamId.set(m.teamId, m);
    }
    if (!isHeadCoachRecord(m)) continue;

    const tm = m.teamId ? teamById.get(m.teamId) : null;
    const comp = tm?.comp || "";
    const defCoach = typeof getTeamCoach === "function" && tm ? getTeamCoach(tm.name, tm.comp) : null;
    const matchesDef =
      defCoach &&
      defCoach.name &&
      String(defCoach.name).trim().toLowerCase() === String(m.name || "").trim().toLowerCase();

    const next = { ...m };
    const changes = [];
    const diffs = [];

    if (activeReasons.has("staff:reputation") && !isNumericRepValid(m.reputation)) {
      const targetRep = normalizeCoachReputation(
        m.reputation,
        matchesDef && Number(defCoach.reputation) > 0 ? Number(defCoach.reputation) : comp
      );
      if (targetRep !== m.reputation) {
        next.reputation = targetRep;
        changes.push("staff:reputation");
        pushDiff(diffs, "reputation", m.reputation, targetRep);
      }
    }

    if (activeReasons.has("staff:style")) {
      const curStyle = String(m.style || "").trim().toLowerCase();
      if (!VALID_COACH_STYLES.has(curStyle)) {
        const nextStyle = normalizeCoachStyle(
          m.style || (matchesDef ? defCoach.tactic : ""),
          m.styleTitle || (matchesDef ? defCoach.styleTitle : ""),
          comp
        );
        if (nextStyle !== m.style) {
          next.style = nextStyle;
          changes.push("staff:style");
          pushDiff(diffs, "style", m.style, nextStyle);
        }
      }
    }

    if (changes.length) {
      recordEntry({
        table: "staff",
        key: `staff:${m.id}`,
        id: m.id,
        pos,
        action: "update",
        name: m.name || m.id,
        subtitle: tm ? `${tm.name}${comp ? ` · ${comp}` : ""}` : (m.formerClub ? `Свободный (экс-${m.formerClub})` : "Свободный тренер"),
        comp,
        changes,
        diffs,
        next
      });
    }
  }

  // 2. staff:missing_head (teams without a head coach)
  if (activeReasons.has("staff:missing_head")) {
    const existingStaffIds = new Set(staff.map((row) => (row?.data ? row.data.id : row?.id)).filter(Boolean));
    for (const row of teams) {
      const tm = row?.data ? row.data : row;
      if (!tm || !tm.id || tm.coachVacant) continue;
      if (headByTeamId.has(tm.id)) continue;

      const comp = tm.comp || "";
      const defCoach = typeof getTeamCoach === "function" ? getTeamCoach(tm.name, comp) : null;
      const hasKnownName = defCoach && defCoach.name && defCoach.name !== "Главный тренер";
      let newId = `staff_${tm.id}_head`;
      if (existingStaffIds.has(newId)) {
        let idx = 2;
        while (existingStaffIds.has(`${newId}_${idx}`)) idx++;
        newId = `${newId}_${idx}`;
      }
      existingStaffIds.add(newId);
      maxStaffPos += 1;

      const coachName = hasKnownName ? defCoach.name : `Главный тренер (${tm.name})`;
      const nextRep = normalizeCoachReputation(
        hasKnownName ? defCoach.reputation : null,
        comp
      );
      const nextStyle = normalizeCoachStyle(
        hasKnownName ? defCoach.tactic : "",
        hasKnownName ? defCoach.styleTitle : "",
        comp
      );
      const next = {
        id: newId,
        teamId: tm.id,
        teamName: tm.name,
        name: coachName,
        role: "head",
        roleTitle: "Главный тренер",
        specialty: "Определяет тактику, состав и управляет командой во время матча",
        bio: hasKnownName
          ? `Главный тренер команды ${tm.name}. Подробное досье пока не заполнено.`
          : `Должность главного тренера команды ${tm.name} требует уточнения имени и досье.`,
        salary: comp === "rpl" ? 8e6 : comp === "fnl" ? 3e6 : 15e5,
        reputation: nextRep,
        age: hasKnownName && Number(defCoach.age) > 0 ? Number(defCoach.age) : undefined,
        nationality: hasKnownName && defCoach.nationality ? defCoach.nationality : "Россия",
        style: nextStyle,
        styleTitle: hasKnownName && (defCoach.styleTitle || defCoach.tactic) ? (defCoach.styleTitle || defCoach.tactic) : "",
        favoriteFormation: hasKnownName && (defCoach.favoriteFormation || defCoach.formation) ? (defCoach.favoriteFormation || defCoach.formation) : "4-4-2",
        temperament: hasKnownName && defCoach.temperament ? defCoach.temperament : "",
        quote: hasKnownName && defCoach.quote ? defCoach.quote : "",
        pending: !hasKnownName
      };
      if (next.age === undefined) delete next.age;

      const diffs = [];
      pushDiff(diffs, "head coach", "Отсутствует", `${coachName} (rep: ${nextRep}, style: ${nextStyle})`);
      recordEntry({
        table: "staff",
        key: `staff:${newId}`,
        id: newId,
        pos: maxStaffPos,
        action: "insert",
        name: coachName,
        subtitle: `Новый гл. тренер · ${tm.name}${comp ? ` · ${comp}` : ""}`,
        comp,
        changes: ["staff:missing_head"],
        diffs,
        next
      });
    }
  }

  // 3. referees
  for (let i = 0; i < referees.length; i++) {
    const row = referees[i];
    const r = row?.data ? row.data : row;
    const pos = Number.isInteger(row?.pos) ? row.pos : i;
    if (!r || !r.id) continue;

    const rawBio = String(r.bio || "").trim();
    const next = { ...r };
    const changes = [];
    const diffs = [];

    if (activeReasons.has("referees:bio_placeholder") && isPlaceholderOfficialBio(rawBio)) {
      const replacement = neutralOfficialBio(r, "referee");
      next.bio = replacement;
      changes.push("referees:bio_placeholder");
      pushDiff(diffs, "bio", rawBio, replacement);
    } else if (activeReasons.has("referees:bio_trim") && rawBio.length > trimRefBioMax) {
      const trimmed = smartTrimText(rawBio, trimRefBioMax);
      if (trimmed !== rawBio) {
        next.bio = trimmed;
        changes.push("referees:bio_trim");
        pushDiff(diffs, "bio", rawBio, trimmed);
      }
    }

    if (changes.length) {
      recordEntry({
        table: "referees",
        key: `referees:${r.id}`,
        id: r.id,
        pos,
        action: "update",
        name: r.name || r.id,
        subtitle: `Судья${r.city ? ` · ${r.city}` : ""}${Array.isArray(r.leagues) && r.leagues.length ? ` · ${r.leagues.join(", ").toUpperCase()}` : ""}`,
        comp: "referee",
        changes,
        diffs,
        next
      });
    }
  }

  // 4. assistants
  for (let i = 0; i < assistants.length; i++) {
    const row = assistants[i];
    const a = row?.data ? row.data : row;
    const pos = Number.isInteger(row?.pos) ? row.pos : i;
    if (!a || !a.id) continue;

    const rawBio = String(a.bio || "").trim();
    const rawCity = String(a.city || "").trim();
    const next = { ...a };
    const changes = [];
    const diffs = [];

    if (activeReasons.has("assistants:bio_placeholder") && isPlaceholderOfficialBio(rawBio)) {
      const replacement = neutralOfficialBio(a, "assistant");
      next.bio = replacement;
      changes.push("assistants:bio_placeholder");
      pushDiff(diffs, "bio", rawBio, replacement);
    } else if (activeReasons.has("assistants:bio_trim") && rawBio.length > trimAsstBioMax) {
      const trimmed = smartTrimText(rawBio, trimAsstBioMax);
      if (trimmed !== rawBio) {
        next.bio = trimmed;
        changes.push("assistants:bio_trim");
        pushDiff(diffs, "bio", rawBio, trimmed);
      }
    }

    if (activeReasons.has("assistants:city_missing") && !rawCity) {
      next.city = "Не указан";
      changes.push("assistants:city_missing");
      pushDiff(diffs, "city", "", "Не указан");
    }

    if (changes.length) {
      recordEntry({
        table: "assistants",
        key: `assistants:${a.id}`,
        id: a.id,
        pos,
        action: "update",
        name: a.name || a.id,
        subtitle: `Ассистент${rawCity ? ` · ${rawCity}` : " · город не указан"}${Array.isArray(a.leagues) && a.leagues.length ? ` · ${a.leagues.join(", ").toUpperCase()}` : ""}`,
        comp: "assistant",
        changes,
        diffs,
        next
      });
    }
  }

  return {
    totalScanned: teams.length + staff.length + referees.length + assistants.length,
    updateCount: toUpdate.length,
    countsByTable,
    reasonCounts,
    toUpdate,
    items,
    itemsTruncated: includeItems && toUpdate.length > items.length
  };
}
