/**
 * Общая чистая логика очистки шаблонных и завышенных описаний игроков.
 * Используется и в CLI-скрипте scripts/cleanup_player_templates.mjs,
 * и в админском API POST /api/admin/database/cleanup-player-templates.
 */

export const COMP_LABEL = {
  rpl: "РПЛ (игрок без статуса звезды)",
  fnl: "Первой лиги",
  "2la_gold": "Второй лиги А (Золото)",
  "2la_silver": "Второй лиги А (Серебро)",
  "2lb_1": "Второй лиги Б",
  "2lb_2": "Второй лиги Б",
  "2lb_3": "Второй лиги Б",
  "2lb_4": "Второй лиги Б",
  media: "Медиалиги",
  media_div2: "Медиалиги (Дивизион 2)",
  national: "сборной",
  FREE: "свободных агентов / резерва"
};

export const CLEANUP_REASON_LABELS = {
  "style:template": "Шаблонный style",
  "style:star_comparison": "Сравнения со звёздами мира",
  "form:broken_object": "Битый form ([object Object])",
  "form:template": "Шаблонный form",
  "form:national_template": "Шаблонный form (сборные)",
  "character:template": "Шаблонный character",
  "news:template": "Шумовой news",
  "style:trim": "Длинный style (>360)",
  "form:trim": "Длинный form (>240)",
  "stats2y:trim": "Длинный stats2y (>300)",
  "news:trim": "Длинный news (>260)"
};

export const BASE_CLEANUP_REASONS = [
  "style:template",
  "style:star_comparison",
  "form:broken_object",
  "form:template",
  "form:national_template",
  "character:template",
  "news:template"
];

export const ALLOWED_CLEANUP_REASONS = new Set([
  ...BASE_CLEANUP_REASONS,
  "style:trim",
  "form:trim",
  "stats2y:trim",
  "news:trim"
]);

export function leagueLabel(comp) {
  return COMP_LABEL[comp] || "нижних дивизионов / ротации";
}

export function isTopLeague(comp) {
  return comp === "rpl" || comp === "national";
}

// Точные массовые хвалебные шаблоны style, найденные в базе
export const TEMPLATE_STYLES = new Set([
  "Диспетчер центра поля с идеальным видением игры и разрезающими передачами",
  "Жесткий опорник-разрушитель, выигрывает подборы и перекрывает зоны контратак",
  "Динамичный полузащитник box-to-box, пашет от штрафной до штрафной без устали",
  "Техничный плеймейкер с дриблингом на носовом платке и поставленным кручёным ударом",
  "Умный позиционный защитник с отличным таймингом перехватов и диагональной передачей",
  "Мощный центральный защитник, доминирует в верховых единоборствах и чистит штрафную",
  "Креативный мотор полузащиты, владеет культурой первого паса, видит свободные зоны и способен нанести плотный дальний удар.",
  "Скоростной латераль с неиссякаемой выносливостью и прицельными навесами в штрафную",
  "Цепкий защитник-волнорез, силён в персональной опеке и отборе в подкате",
  "Неуступчивый в единоборствах защитник, отлично читает траектории передач, силён на втором этаже и надёжен при подстраховке.",
  "Прыгучий голкипер с молниеносной реакцией на линии ворот и смелыми выходами",
  "Хладнокровный страж ворот, уверенно руководит обороной и командует на выходах",
  "Хитрый наконечник атак с голевым чутьём на добиваниях и рикошетах",
  "Классический таранный форвард, продавливает защитников и безупречно играет головой",
  "Юркий второй нападающий, стягивает на себя опекунов и создаёт свободные зоны",
  "Взрывной дрибблер на фланге, разрывает оборону на скорости и смещается под удар",
  "Вратарь современной школы с превосходным первым пасом обеими ногами",
  "Опытный голкипер, силён в отражении пенальти и чтении траекторий дальних ударов",
  "Мобильный центральный полузащитник, связывающий оборону и атаку через контроль мяча.",
  "Жёсткий и неуступчивый центральный защитник, уверенно играющий на втором этаже и при стандартах.",
  "Прыгучий и надёжный вратарь на ленточке, уверенно командует обороной, играет на выходах и точно начинает атаки длинным вводом мяча.",
  "Острый нападающий штрафной площади с голевым чутьём, хорошей дистанционной скоростью и поставленным ударом с обеих ног.",
  "Результативный центральный нападающий с хорошим голевым чутьём и умением открываться за спины защитникам.",
  "Цепкий опорный полузащитник с высоким объёмом черновой работы и качественным первым пасом.",
  "Динамичный правый защитник, цепкий в единоборствах и полезный при кроссах в штрафную.",
  "Быстрый и техничный левый вингер, нацеленный на обыгрыш 1-в-1 и смещения в центр под удар.",
  "Выносливый крайний защитник, надёжный в отборе и активно подключающийся к фланговым атакам.",
  "Острый правый вингер с резким дриблингом и опасными передачами в штрафную площадь.",
  "Творческий атакующий полузащитник с тонким последним пасом и поставленным ударом из-за штрафной.",
  "Уверенный голкипер с хорошей реакцией на линии ворот и грамотным выбором позиции.",
  "сбалансированный, дисциплинированный",
  "надёжный на линии и при выходах"
]);

export function neutralStyleByPos(pos, comp) {
  const lg = leagueLabel(comp);
  const weakTail = isTopLeague(comp)
    ? "без подтверждённого статуса лидера, нестабилен под плотным прессингом и в сложных решениях"
    : "медленнее принимает решения под давлением, чаще выбирает простой пас и допускает технический брак против соперников выше классом";

  switch (String(pos || "").toUpperCase()) {
    case "ВР":
      return `Базовый вратарь уровня ${lg}: справляется с рабочими ударами по позиции, но ${isTopLeague(comp) ? "уступает топам на выходах и в игре ногами под прессингом" : "ошибается на выходах, в дальнем вводе мяча и при серии плотных ударов"}.`;
    case "ЦЗ":
      return `Рабочий центральный защитник уровня ${lg}: старается играть просто и через ближнего; ${weakTail}.`;
    case "ЛЗ":
    case "ПЗ":
    case "ЛФЗ":
    case "ПФЗ":
      return `Крайний защитник уровня ${lg}: держит фланг по позиции и редко рискует в обыгрыше; ${weakTail}.`;
    case "ОП":
      return `Опорник черновой работы уровня ${lg}: страхует центр простым пасом; ${weakTail}.`;
    case "ЦП":
      return `Обычный центральный полузащитник уровня ${lg}: играет через короткий безопасный пас; ${weakTail}.`;
    case "АП":
      return `Атакующий полузащитник уровня ${lg}: ищет простые комбинации, но редко вскрывает плотную оборону в одиночку; ${weakTail}.`;
    case "ЛВ":
    case "ПВ":
    case "ЛП":
    case "ПП":
      return `Фланговый игрок уровня ${lg}: делает ставку на беговую работу и простые подачи; в дриблинге 1-в-1 и завершении нестабилен, ${weakTail}.`;
    case "ЦФ":
    case "ЛН":
    case "ПН":
      return `Форвард уровня ${lg}: борется за простые мячи и ждёт передач партнёров; реализация моментов и игра спиной к воротам ограничены, ${weakTail}.`;
    default:
      return `Игрок ротации уровня ${lg}: действует просто и старательно; ${weakTail}.`;
  }
}

export function smartTrim(text, maxLen) {
  const s = String(text || "").replace(/\s+/g, " ").trim();
  if (s.length <= maxLen) return s;
  const cut = s.slice(0, maxLen);
  const lastDot = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("! "), cut.lastIndexOf("? "));
  if (lastDot >= Math.floor(maxLen * 0.55)) return cut.slice(0, lastDot + 1).trim();
  const lastSpace = cut.lastIndexOf(" ");
  return (lastSpace > 40 ? cut.slice(0, lastSpace) : cut).trim() + "…";
}

export function cleanWorldStarComparisons(style) {
  const raw = String(style || "");
  const rx = /[^.!?\n]*(?<![а-яёa-z])(ориентир\s*[—–-]\s*|напоминает\s+|сравнивают\s+с\s+|второй\s+|новый\s+)(кевин|де\s+брюйн|месси|роналду|холанд|мбаппе|неймар|модрич|салах|беллингем|винисиус|левандовск|бензем|ван\s+дейк)[^.!?\n]*[.!?]?/gi;
  if (!rx.test(raw)) return raw;
  rx.lastIndex = 0;
  return raw.replace(rx, " ").replace(/[ \t]{2,}/g, " ").replace(/\n{3,}/g, "\n\n").trim();
}

export function computePlayerTemplateUpdates(row, opts = {}) {
  const trimLong = Boolean(opts.trimLong);
  const reasonFilter = opts.reasons instanceof Set
    ? opts.reasons
    : (Array.isArray(opts.reasons) ? new Set(opts.reasons.filter((x) => ALLOWED_CLEANUP_REASONS.has(x))) : null);
  const allow = (key) => (!reasonFilter ? true : reasonFilter.has(key));

  const d = row?.data || {};
  const comp = row?.comp || "FREE";
  const next = { ...d };
  const changes = [];

  const curStyle = String(d.style || "").trim();
  if (curStyle && TEMPLATE_STYLES.has(curStyle)) {
    if (allow("style:template")) {
      next.style = neutralStyleByPos(d.pos, comp);
      changes.push("style:template");
    }
  } else if (curStyle && allow("style:star_comparison")) {
    const cleaned = cleanWorldStarComparisons(curStyle);
    if (cleaned !== curStyle && cleaned.length >= 25) {
      next.style = cleaned;
      changes.push("style:star_comparison");
    }
  }

  const curForm = String(d.form || "").trim();
  if (curForm === "[object Object]") {
    if (allow("form:broken_object")) {
      next.form = "Обычный рабочий тонус (статус обновляется по матчам сезона).";
      changes.push("form:broken_object");
    }
  } else if (curForm === "В хорошей спортивной форме, тренируется с полной отдачей") {
    if (allow("form:template")) {
      next.form = `Обычная готовность уровня ${leagueLabel(comp)}, без подтверждённой серии результативных матчей.`;
      changes.push("form:template");
    }
  } else if (curForm === "готовится к матчу сборной в отличном тонусе") {
    if (allow("form:national_template")) {
      next.form = "В расположении сборной; готовность оценивается по клубной практике.";
      changes.push("form:national_template");
    }
  }

  const curChar = String(d.character || "").trim();
  if (curChar === "Дисциплинированный командный игрок, мотивирован на победу" && allow("character:template")) {
    next.character = "Рабочий, без ярко выраженного статуса лидера.";
    changes.push("character:template");
  }

  const curNews = String(d.news || "").trim();
  if (/^Готовится к предстоящему туру в составе/i.test(curNews) && allow("news:template")) {
    next.news = "";
    changes.push("news:template");
  }

  if (trimLong) {
    const limits = { style: 360, form: 240, stats2y: 300, news: 260 };
    for (const [k, maxLen] of Object.entries(limits)) {
      const reasonKey = `${k}:trim`;
      if (!allow(reasonKey)) continue;
      const val = String(next[k] || "").trim();
      if (val.length > maxLen) {
        next[k] = smartTrim(val, maxLen);
        changes.push(reasonKey);
      }
    }
  }

  return { next, changes };
}

function buildFieldDiffs(prev, next) {
  const fields = ["style", "form", "character", "stats2y", "news"];
  const diffs = [];
  for (const field of fields) {
    const before = String(prev?.[field] ?? "");
    const after = String(next?.[field] ?? "");
    if (before === after) continue;
    diffs.push({
      field,
      beforeLen: before.length,
      afterLen: after.length,
      before: before.length > 420 ? before.slice(0, 420) + "…" : before,
      after: after.length > 420 ? after.slice(0, 420) + "…" : after
    });
  }
  return diffs;
}

export function buildCleanupPlan(rows, opts = {}) {
  const toUpdate = [];
  const reasonCounts = {};
  const byComp = {};
  const previewLimit = Number.isFinite(Number(opts.previewLimit)) ? Number(opts.previewLimit) : 4000;

  for (const row of rows || []) {
    const { next, changes } = computePlayerTemplateUpdates(row, opts);
    if (!changes.length) continue;
    toUpdate.push({
      id: row.id,
      pos: Number.isInteger(row.pos) ? row.pos : 0,
      playerPos: String(row.data?.pos || ""),
      name: row.data?.name || row.id,
      team: row.team_name || "Без клуба",
      comp: row.comp || "FREE",
      prev: row.data || {},
      next,
      changes
    });
    const compKey = row.comp || "FREE";
    byComp[compKey] = (byComp[compKey] || 0) + 1;
    for (const ch of changes) reasonCounts[ch] = (reasonCounts[ch] || 0) + 1;
  }

  const sampleRpl = toUpdate.filter((x) => x.comp === "rpl").slice(0, 4);
  const sampleOther = toUpdate.filter((x) => x.comp !== "rpl").slice(0, 4);
  const samples = [...sampleRpl, ...sampleOther].map((item) => ({
    id: item.id,
    name: item.name,
    team: item.team,
    comp: item.comp,
    changes: item.changes,
    styleBefore: item.prev.style !== item.next.style ? String(item.prev.style || "").slice(0, 160) : null,
    styleAfter: item.prev.style !== item.next.style ? String(item.next.style || "").slice(0, 160) : null,
    formBefore: item.prev.form !== item.next.form ? String(item.prev.form || "").slice(0, 140) : null,
    formAfter: item.prev.form !== item.next.form ? String(item.next.form || "").slice(0, 140) : null
  }));

  const items = opts.includeItems
    ? toUpdate.slice(0, previewLimit).map((item) => ({
        id: item.id,
        name: item.name,
        team: item.team,
        comp: item.comp,
        pos: item.playerPos,
        changes: item.changes,
        diffs: buildFieldDiffs(item.prev, item.next)
      }))
    : undefined;

  return {
    totalPlayers: Array.isArray(rows) ? rows.length : 0,
    toUpdate,
    updateCount: toUpdate.length,
    reasonCounts,
    byComp,
    samples,
    ...(items ? { items, itemsTruncated: toUpdate.length > items.length } : {})
  };
}

export function buildCleanupBackupTableName(now = new Date()) {
  const stamp = now.toISOString().replace(/[-:T.Z]/g, "").slice(0, 14);
  return `players_backup_tpl_${stamp}`;
}
