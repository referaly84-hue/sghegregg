/* Клиентский модуль расширенной статистики: xPTS, дуэты, джокеры, вратари (Save% и сухие минуты), ВАР/ЭСК, посещаемость, Книга рекордов */

export {};

declare global {
  interface Window {
    __RPL_ADV_STATS__?: {
      renderAnalyticsTab: (host: HTMLElement, comp: string, helpers: AdvStatsHelpers) => Promise<void>;
      renderVarEskTab: (host: HTMLElement, comp: string, helpers: AdvStatsHelpers) => Promise<void>;
      renderAttendanceTab: (host: HTMLElement, comp: string, helpers: AdvStatsHelpers) => Promise<void>;
      renderRecordsTab: (host: HTMLElement, comp: string, helpers: AdvStatsHelpers) => Promise<void>;
    };
  }
}

export interface AdvStatsHelpers {
  api: (path: string, body?: any) => Promise<any>;
  e: (s: any) => string;
  fmtD: (d: string) => string;
  compName: (id: string) => string;
}

const STATE = {
  attTopMode: "abs" as "abs" | "pct",
  recScope: "season" as "season" | "all",
  xptsViewMode: "xpts" as "xpts" | "real",
  analyticsSort: {
    xpts: { key: "xPos", dir: "asc" as "asc" | "desc" },
    penTakers: { key: "scored", dir: "desc" as "asc" | "desc" },
    penGk: { key: "saved", dir: "desc" as "asc" | "desc" },
    gk: { key: "_rank", dir: "asc" as "asc" | "desc" },
  },
};

function ensureAdvStatsStyles() {
  if (typeof document === "undefined") return;
  let st = document.getElementById("rpl_adv_stats_styles") as HTMLStyleElement | null;
  if (!st) {
    st = document.createElement("style");
    st.id = "rpl_adv_stats_styles";
    document.head.appendChild(st);
  }
  st.textContent = `
    .adv-stack{display:flex;flex-direction:column;gap:16px}
    .adv-hero{
      background:linear-gradient(135deg,#0d2f21 0%,#174c35 100%);
      color:#fff;border-radius:12px;padding:18px 20px;border:1px solid #1e6243;
      display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:14px;
    }
    .adv-hero h2{margin:0 0 4px;font:700 18px Unbounded,sans-serif;color:#fff}
    .adv-hero-sub{font-size:13px;color:#cfe3d6;line-height:1.45;max-width:68ch}
    .adv-kpi-row{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,155px),1fr));gap:12px}
    .adv-kpi{
      background:var(--panel);border:1px solid var(--line);border-radius:10px;padding:13px 15px;
      font-variant-numeric:tabular-nums;
    }
    .adv-kpi-lbl{font-size:12px;color:var(--muted);font-weight:600}
    .adv-kpi-val{font:700 22px Unbounded,sans-serif;color:var(--deep);margin-top:4px;line-height:1.15}
    .adv-kpi-sub{font-size:12px;color:var(--muted);margin-top:4px}
    .adv-sec-head{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:10px}
    .adv-sec-head h3{margin:0;font-size:15.5px;display:flex;align-items:center;gap:7px}
    .adv-delta{display:inline-flex;align-items:center;gap:3px;font-weight:700;font-size:12px;padding:2px 7px;border-radius:5px;font-variant-numeric:tabular-nums}
    .adv-delta.pos{background:#dcfce7;color:#166534;border:1px solid #bbf7d0}
    .adv-delta.neg{background:#fee2e2;color:#991b1b;border:1px solid #fecaca}
    .adv-delta.neu{background:var(--soft);color:var(--muted);border:1px solid var(--line)}
    .adv-bar-track{width:84px;height:7px;background:var(--line);border-radius:4px;overflow:hidden;display:inline-block;vertical-align:middle;margin-right:6px}
    .adv-bar-fill{height:100%;border-radius:4px}
    .adv-grid-2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}
    @media(max-width:860px){.adv-grid-2{grid-template-columns:minmax(0,1fr)}}
    .adv-rec-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,265px),1fr));gap:14px}
    .adv-rec-card{
      background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:15px 16px;
      border-top:4px solid var(--green);display:flex;flex-direction:column;justify-content:space-between;gap:10px;
      transition:box-shadow .15s,border-color .15s;
    }
    .adv-rec-card:hover{box-shadow:0 4px 14px rgba(13,47,33,.08);border-color:var(--green2)}
    .adv-rec-top{display:flex;align-items:center;justify-content:space-between;gap:8px}
    .adv-rec-title{font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:.04em;color:var(--muted)}
    .adv-rec-val{font:800 22px Unbounded,sans-serif;color:var(--deep);font-variant-numeric:tabular-nums}
    .adv-rec-main{font-size:14.5px;font-weight:700;color:var(--ink);display:flex;align-items:center;gap:8px;flex-wrap:wrap}
    .adv-rec-meta{font-size:12.5px;color:var(--muted);display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;padding-top:8px;border-top:1px dashed var(--line)}
    .adv-click{cursor:pointer;font-weight:600;color:var(--ink)}
    .adv-click:hover{color:var(--green);text-decoration:underline}
    .adv-num{font-variant-numeric:tabular-nums}
    .adv-th-sort{cursor:pointer;user-select:none;transition:background .12s,color .12s}
    .adv-th-sort:hover{background:rgba(13,123,81,.08);color:var(--deep)}
    .adv-th-sort.is-active{color:var(--green);font-weight:800}
    .adv-sort-arrow{font-size:10px;margin-left:3px;opacity:.85}
    @media(max-width:680px){
      .adv-hero{padding:14px 13px}
      .adv-kpi{padding:11px 12px}
      .adv-kpi-val,.adv-rec-val{font-size:18px}
      .adv-rec-card{padding:13px 12px}
    }
  `;
}

function fmtNum(n: any): string {
  return Number(n || 0).toLocaleString("ru-RU");
}

function fmtSigned(n: number, decimals = 0): string {
  const v = Number(n || 0);
  const str = decimals > 0 ? Math.abs(v).toFixed(decimals) : String(Math.abs(v));
  if (v > 0) return "+" + str;
  if (v < 0) return "−" + str;
  return decimals > 0 ? (0).toFixed(decimals) : "0";
}

function deltaBadgeHtml(val: number, decimals = 0, suffix = ""): string {
  const cls = val > 0 ? "pos" : val < 0 ? "neg" : "neu";
  return `<span class="adv-delta ${cls}">${fmtSigned(val, decimals)}${suffix}</span>`;
}

function playerCellHtml(e: (s: any) => string, pid: string, name: string): string {
  if (pid && !String(pid).startsWith("match_")) {
    return `<span class="adv-click" data-player-stats="${e(pid)}">${e(name)}</span>`;
  }
  return `<b>${e(name)}</b>`;
}

function teamCellHtml(e: (s: any) => string, tid: string, name: string, logo: string): string {
  return `<div class="t-cell ${tid ? "team-clickable" : ""}" ${tid ? `data-open-team-stats="${e(tid)}"` : ""} title="Открыть статистику команды">${logo ? `<img class="t-logo" src="${e(logo)}" alt=""/>` : ""}<span>${e(name)}</span></div>`;
}

function renderTabError(host: HTMLElement, e: (s: any) => string, err: any, onRetry: () => void) {
  host.innerHTML = `<div class="panel" style="text-align:center;padding:24px"><div class="empty" style="margin-bottom:10px">Не удалось загрузить раздел: ${e(err?.message || "ошибка сети")}</div><button type="button" class="btn sm" data-adv-retry="1">Повторить</button></div>`;
  const btn = host.querySelector("[data-adv-retry]") as HTMLElement | null;
  if (btn) btn.onclick = onRetry;
}

async function renderAnalyticsTab(host: HTMLElement, comp: string, helpers: AdvStatsHelpers) {
  ensureAdvStatsStyles();
  const { api, e } = helpers;
  host.innerHTML = `<div class="panel"><div class="empty">Загрузка аналитики (ожидаемые очки, дуэты, джокеры, вратари)…</div></div>`;

  let d: any;
  try {
    d = await api(`/stats/analytics?comp=${encodeURIComponent(comp)}&scope=comp`);
  } catch (err) {
    renderTabError(host, e, err, () => { void renderAnalyticsTab(host, comp, helpers); });
    return;
  }
  const xptsRaw = (Array.isArray(d.xptsTable) ? d.xptsTable : []).map((r: any, idx: number) => ({ ...r, _rank: idx + 1 }));
  const penaltyTakersRaw = (Array.isArray(d.penaltyTakers) ? d.penaltyTakers : []).map((t: any, idx: number) => ({ ...t, _rank: idx + 1 }));
  const penaltyGoalkeepersRaw = (Array.isArray(d.penaltyGoalkeepers) ? d.penaltyGoalkeepers : []).map((g: any, idx: number) => ({ ...g, _rank: idx + 1 }));
  const goalkeepersRaw = (Array.isArray(d.goalkeepers) ? d.goalkeepers : []).map((g: any, idx: number) => ({ ...g, _rank: idx + 1 }));

  type SortTableKey = keyof typeof STATE.analyticsSort;
  const DEFAULT_ASC_KEYS = new Set(["_rank", "xPos", "actualPos", "team", "name", "conceded", "xl", "l", "ga"]);

  const sortRows = <T extends Record<string, any>>(rows: T[], table: SortTableKey): T[] => {
    const cfg = STATE.analyticsSort[table];
    const key = cfg.key;
    const mul = cfg.dir === "asc" ? 1 : -1;
    return [...rows].sort((a, b) => {
      const va = a[key];
      const vb = b[key];
      if (va == null && vb == null) return (a._rank || 0) - (b._rank || 0);
      if (va == null) return 1;
      if (vb == null) return -1;
      if (typeof va === "string" || typeof vb === "string") {
        const cmp = String(va).localeCompare(String(vb), "ru");
        if (cmp !== 0) return cmp * mul;
      } else {
        const cmp = Number(va) - Number(vb);
        if (cmp !== 0) return cmp * mul;
      }
      return (a._rank || 0) - (b._rank || 0);
    });
  };

  const thSort = (table: SortTableKey, key: string, label: string, opts: { left?: boolean; title?: string } = {}) => {
    const cfg = STATE.analyticsSort[table];
    const active = cfg.key === key;
    const arrow = active ? `<span class="adv-sort-arrow">${cfg.dir === "asc" ? "▴" : "▾"}</span>` : "";
    const cls = ["adv-th-sort", opts.left ? "l" : "", active ? "is-active" : ""].filter(Boolean).join(" ");
    const tip = opts.title ? `${opts.title} (нажмите для сортировки)` : "Нажмите для сортировки по этому столбцу";
    return `<th class="${cls}" data-adv-table="${table}" data-adv-key="${key}" title="${e(tip)}">${label}${arrow}</th>`;
  };

  const draw = () => {
    const xpts = sortRows(xptsRaw, "xpts");
    const penaltyTakers = sortRows(penaltyTakersRaw, "penTakers");
    const penaltyGoalkeepers = sortRows(penaltyGoalkeepersRaw, "penGk");
    const goalkeepers = sortRows(goalkeepersRaw, "gk").slice(0, 30);

    host.innerHTML = `
  <div class="adv-stack">
    <!-- Таблица ожидаемых очков (xPTS) / Обычная таблица -->
    <div class="panel">
      <div class="adv-sec-head">
        <div>
          <h3>${STATE.xptsViewMode === "real" ? "🏆 Обычная таблица по ожидаемым моментам" : "⚖️ Подробная таблица ожидаемых очков (xPTS)"} · ${e(d.compName || comp)}</h3>
          <span class="small muted">${STATE.xptsViewMode === "real" ? "Команды расставлены по ожидаемым очкам (xPTS), справа — реальные очки и место" : "На каком месте должна быть команда, если бы матчи заканчивались строго по голевым моментам"}</span>
        </div>
        <div class="tabs time-mode-tabs" style="margin:0">
          <button type="button" class="${STATE.xptsViewMode === "xpts" ? "on" : ""}" data-xpts-mode="xpts">⚖️ Подробно (xPTS)</button>
          <button type="button" class="${STATE.xptsViewMode === "real" ? "on" : ""}" data-xpts-mode="real">🏆 Обычная таблица</button>
        </div>
      </div>
      ${xpts.length && xpts.some((x: any) => x.m > 0) ? `
      <div class="scroll-hint"><span>👉 Прокручивайте таблицу вправо</span></div>
      <div class="wrap">
        <table class="adv-num">
          <thead>
            ${STATE.xptsViewMode === "real" ? `
            <tr>
              ${thSort("xpts", "xPos", "#", { title: "Место, которое команда должна занимать по ожидаемым очкам (xPTS)" })}
              ${thSort("xpts", "team", "Команда", { left: true })}
              ${thSort("xpts", "m", "И", { title: "Сыгранные матчи" })}
              ${thSort("xpts", "xw", "В", { title: "Ожидаемые победы (перевес по xG ≥ 0.2)" })}
              ${thSort("xpts", "xd", "Н", { title: "Ожидаемые ничьи (разница по xG < 0.2)" })}
              ${thSort("xpts", "xl", "П", { title: "Ожидаемые поражения (уступили по xG ≥ 0.2)" })}
              ${thSort("xpts", "xg", "xG", { title: "Ожидаемые забитые голы" })}
              ${thSort("xpts", "xga", "xGA", { title: "Ожидаемые пропущенные голы" })}
              ${thSort("xpts", "xgd", "±xG", { title: "Разница ожидаемых голов (xG − xGA)" })}
              ${thSort("xpts", "xPts", "Ожид. очки", { title: "Ожидаемые целые очки (3 / 1 / 0 за матч по xG)" })}
              ${thSort("xpts", "pts", "Реал. очки и место", { title: "Сколько у команды реальных очков и какое место она занимает на самом деле" })}
            </tr>` : `
            <tr>
              ${thSort("xpts", "xPos", "#", { title: "Позиция в таблице по качеству созданных моментов" })}
              ${thSort("xpts", "team", "Команда", { left: true })}
              ${thSort("xpts", "m", "И", { title: "Сыгранные матчи" })}
              ${thSort("xpts", "xw", "В", { title: "Ожидаемые победы (перевес по xG ≥ 0.2)" })}
              ${thSort("xpts", "xd", "Н", { title: "Ожидаемые ничьи (разница по xG < 0.2)" })}
              ${thSort("xpts", "xl", "П", { title: "Ожидаемые поражения (уступили по xG ≥ 0.2)" })}
              ${thSort("xpts", "xPts", "Ожид. очки (xPTS)", { title: "Ожидаемые очки — сколько очков команда заслужила по опасности ударов (xG)" })}
              ${thSort("xpts", "pts", "Реал. очки", { title: "Настоящие очки команды в таблице" })}
              ${thSort("xpts", "ptsDiff", "Перебор / Недобор", { title: "Разница между реальными и ожидаемыми очками" })}
              ${thSort("xpts", "actualPos", "Реал. место", { title: "Текущее место в реальной таблице" })}
              ${thSort("xpts", "xPos", "Должна занимать", { title: "Какое место команда должна занимать по качеству игры (xPTS)" })}
              ${thSort("xpts", "xg", "Моменты в атаке (xG)", { title: "Сколько голов команда должна была забить по качеству своих ударов" })}
              ${thSort("xpts", "xga", "Моменты у своих ворот (xGA)", { title: "Сколько голов соперники должны были забить в ворота этой команды" })}
              ${thSort("xpts", "xgd", "Баланс моментов", { title: "Разница моментов: xG минус xGA" })}
            </tr>`}
          </thead>
          <tbody>
            ${xpts.map((r: any, idx: number) => STATE.xptsViewMode === "real" ? `
              <tr>
                <td><span class="pos">${r.xPos || idx + 1}</span></td>
                <td class="l">${teamCellHtml(e, r.tid, r.team, r.teamLogo)}</td>
                <td>${r.m}</td>
                <td>${r.xw ?? 0}</td>
                <td>${r.xd ?? 0}</td>
                <td>${r.xl ?? 0}</td>
                <td>${Number(r.xg).toFixed(2)}</td>
                <td>${Number(r.xga).toFixed(2)}</td>
                <td>${fmtSigned(r.xgd, 2)}</td>
                <td><b style="color:var(--green)">${Math.round(Number(r.xPts || 0))}</b></td>
                <td><b>${r.pts}</b> <span class="muted small">(${r.actualPos}-е место)</span></td>
              </tr>` : `
              <tr>
                <td><span class="pos">${idx + 1}</span></td>
                <td class="l">${teamCellHtml(e, r.tid, r.team, r.teamLogo)}</td>
                <td>${r.m}</td>
                <td>${r.xw ?? 0}</td>
                <td>${r.xd ?? 0}</td>
                <td>${r.xl ?? 0}</td>
                <td><b style="color:var(--green)">${Math.round(Number(r.xPts || 0))}</b></td>
                <td><b>${r.pts}</b></td>
                <td>${deltaBadgeHtml(r.ptsDiff, 0)}</td>
                <td class="muted">${r.actualPos}-е</td>
                <td>${r.m > 0 ? `<b style="color:var(--deep)">${r.xPos}-е место</b>` : "—"}</td>
                <td>${Number(r.xg).toFixed(2)}</td>
                <td>${Number(r.xga).toFixed(2)}</td>
                <td>${fmtSigned(r.xgd, 2)}</td>
              </tr>`).join("")}
          </tbody>
        </table>
      </div>
      <div style="margin-top:12px;padding:10px 12px;border-radius:8px;background:var(--soft);border:1px solid var(--line);font-size:12.5px;color:var(--muted);line-height:1.55">
        <b style="color:var(--ink)">Как читать эту таблицу:</b><br>
        • <b>Ожид. очки (xPTS)</b> — целые очки, которые команда заслуживала набрать по моментам (xG): <b>3</b> — за перевес по xG, <b>1</b> — при равной игре, <b>0</b> — если соперник создал больше моментов.<br>
        ${STATE.xptsViewMode === "real"
          ? `• Команды отсортированы сверху вниз по <b>ожидаемым очкам</b> (где должны находиться по качеству моментов), а в последнем столбце указаны реальные очки и фактическое место в таблице.`
          : `• <b>Перебор / Недобор</b>: <span style="color:#166534;font-weight:700">зелёный «+»</span> значит команда выжала больше очков, чем наиграла (отличная реализация или везение); <span style="color:#991b1b;font-weight:700">красный «−»</span> значит команда теряет очки там, где по игре должна была выигрывать.<br>
        • <b>Должна занимать</b> — конкретное место в таблице, которое команда заслуживает по качеству игры (xPTS).<br>
        • <b>Моменты в атаке (xG)</b> и <b>у своих ворот (xGA)</b> показывают остроту моментов команды и её соперников.`}
      </div>` : `<div class="empty">Нет завершённых матчей для расчёта ожидаемых очков.</div>`}
    </div>

    <!-- Пенальти: игроки и вратари (за сезон в выбранном турнире) -->
    <div class="adv-grid-2">
      <div class="panel" style="margin-bottom:0">
        <div class="adv-sec-head">
          <div>
            <h3>🎯 Пенальти: игроки</h3>
            <span class="small muted">Забитые / всего пенальти и % реализации за сезон</span>
          </div>
        </div>
        ${penaltyTakersRaw.length ? `
        <div class="wrap">
          <table class="adv-num">
            <thead>
              <tr>
                ${thSort("penTakers", "_rank", "#")}
                ${thSort("penTakers", "name", "Игрок", { left: true })}
                ${thSort("penTakers", "team", "Клуб", { left: true })}
                ${thSort("penTakers", "scored", "Заб.", { title: "Реализовано пенальти" })}
                ${thSort("penTakers", "taken", "Всего", { title: "Всего пробито пенальти в турнире" })}
                ${thSort("penTakers", "pct", "% забитых", { title: "Процент реализации пенальти" })}
              </tr>
            </thead>
            <tbody>
              ${penaltyTakers.map((t: any, i: number) => {
                const pctVal = Number(t.pct || 0);
                const barCol = pctVal >= 80 ? "#16a34a" : pctVal >= 50 ? "#d97706" : "#dc2626";
                return `
                <tr>
                  <td class="pos">${i + 1}</td>
                  <td class="l">${playerCellHtml(e, t.pid, t.name)}</td>
                  <td class="l muted">${teamCellHtml(e, t.teamId, t.team, t.teamLogo)}</td>
                  <td><b style="color:var(--green)">${t.scored}</b></td>
                  <td><b>${t.taken}</b></td>
                  <td>
                    <span class="adv-bar-track" style="width:60px"><span class="adv-bar-fill" style="width:${Math.min(100, pctVal)}%;background:${barCol}"></span></span>
                    <b>${pctVal.toFixed(1)}%</b>
                  </td>
                </tr>`;
              }).join("")}
            </tbody>
          </table>
        </div>` : `<div class="empty">В этом турнире в текущем сезоне пенальти пока не пробивались.</div>`}
      </div>

      <div class="panel" style="margin-bottom:0">
        <div class="adv-sec-head">
          <div>
            <h3>🧤 Пенальти: вратари</h3>
            <span class="small muted">Отбитые / всего пенальти и % отражений за сезон</span>
          </div>
        </div>
        ${penaltyGoalkeepersRaw.length ? `
        <div class="wrap">
          <table class="adv-num">
            <thead>
              <tr>
                ${thSort("penGk", "_rank", "#")}
                ${thSort("penGk", "name", "Вратарь", { left: true })}
                ${thSort("penGk", "team", "Клуб", { left: true })}
                ${thSort("penGk", "saved", "Отб.", { title: "Отбито пенальти вратарём" })}
                ${thSort("penGk", "faced", "Всего", { title: "Всего пенальти в ворота" })}
                ${thSort("penGk", "conceded", "Проп.", { title: "Пропущено с пенальти" })}
                ${thSort("penGk", "savePct", "% отбитых", { title: "Процент отбитых пенальти" })}
              </tr>
            </thead>
            <tbody>
              ${penaltyGoalkeepers.map((g: any, i: number) => {
                const sp = Number(g.savePct || 0);
                const barCol = sp >= 40 ? "#16a34a" : sp >= 20 ? "#d97706" : "#dc2626";
                return `
                <tr>
                  <td class="pos">${i + 1}</td>
                  <td class="l">${playerCellHtml(e, g.pid, g.name)}</td>
                  <td class="l muted">${teamCellHtml(e, g.teamId, g.team, g.teamLogo)}</td>
                  <td><b style="color:var(--green)">${g.saved}</b></td>
                  <td><b>${g.faced}</b></td>
                  <td class="muted">${g.conceded}</td>
                  <td>
                    <span class="adv-bar-track" style="width:60px"><span class="adv-bar-fill" style="width:${Math.min(100, sp)}%;background:${barCol}"></span></span>
                    <b>${sp.toFixed(1)}%</b>
                  </td>
                </tr>`;
              }).join("")}
            </tbody>
          </table>
        </div>` : `<div class="empty">В этом турнире в текущем сезоне пенальти в ворота ещё не назначались.</div>`}
      </div>
    </div>

    <!-- Вратари: Save% и сухая серия в минутах -->
    <div class="panel">
      <div class="adv-sec-head">
        <h3>🧤 Надёжность вратарей: % отбитых ударов и минуты без голов</h3>
        <span class="small muted">Какую долю ударов в створ тащит вратарь и сколько минут подряд держит ворота «сухими»</span>
      </div>
      ${goalkeepersRaw.length ? `
      <div class="scroll-hint"><span>👉 Прокручивайте таблицу вправо</span></div>
      <div class="wrap">
        <table class="adv-num">
          <thead>
            <tr>
              ${thSort("gk", "_rank", "#")}
              ${thSort("gk", "name", "Вратарь", { left: true })}
              ${thSort("gk", "team", "Клуб", { left: true })}
              ${thSort("gk", "games", "И")}
              ${thSort("gk", "minutes", "Мин")}
              ${thSort("gk", "saves", "Сейвы")}
              ${thSort("gk", "conceded", "Проп.")}
              ${thSort("gk", "savePct", "% отбитых (Save %)", { title: "Процент отбитых ударов = Сейвы / (Сейвы + Пропущенные)" })}
              ${thSort("gk", "bestCleanStreakMin", "Рекорд без голов", { title: "Самая длинная серия подряд без пропущенных мячей в минутах" })}
              ${thSort("gk", "currentCleanStreakMin", "Сейчас без голов", { title: "Сколько минут вратарь не пропускает прямо сейчас (серия продолжается)" })}
              ${thSort("gk", "cleanSheets", "На ноль", { title: "Матчи, в которых вратарь не пропустил ни одного гола" })}
            </tr>
          </thead>
          <tbody>
            ${goalkeepers.map((g: any, i: number) => {
              const sp = g.savePct;
              const barCol = sp == null ? "#94a3b8" : sp >= 78 ? "#16a34a" : sp >= 65 ? "#d97706" : "#dc2626";
              return `
              <tr>
                <td class="pos">${i + 1}</td>
                <td class="l">${playerCellHtml(e, g.pid, g.name)}</td>
                <td class="l muted">${teamCellHtml(e, g.teamId, g.team, g.teamLogo)}</td>
                <td>${g.games}</td>
                <td class="muted">${g.minutes}'</td>
                <td>${g.saves}</td>
                <td>${g.conceded}</td>
                <td>
                  ${sp != null ? `<span class="adv-bar-track"><span class="adv-bar-fill" style="width:${Math.min(100, sp)}%;background:${barCol}"></span></span><b>${sp.toFixed(1)}%</b>` : "—"}
                </td>
                <td><b style="color:var(--green)">${g.bestCleanStreakMin}'</b></td>
                <td>${g.currentCleanStreakMin > 0 ? `<span class="tag sm" style="background:#f0fdf4;color:#166534;border-color:#86efac;font-weight:700">${g.currentCleanStreakMin}' 🔥</span>` : `<span class="muted">0'</span>`}</td>
                <td>${g.cleanSheets}</td>
              </tr>`;
            }).join("")}
          </tbody>
        </table>
      </div>` : `<div class="empty">Вратарская статистика появится после первых сыгранных матчей.</div>`}
    </div>
  </div>`;

    host.querySelectorAll("[data-xpts-mode]").forEach((btn) => {
      (btn as HTMLElement).onclick = () => {
        const mode = (btn as HTMLElement).getAttribute("data-xpts-mode") === "real" ? "real" : "xpts";
        if (STATE.xptsViewMode === mode) return;
        STATE.xptsViewMode = mode;
        STATE.analyticsSort.xpts = {
          key: "xPos",
          dir: "asc",
        };
        draw();
      };
    });

    host.querySelectorAll("[data-adv-table][data-adv-key]").forEach((th) => {
      (th as HTMLElement).onclick = () => {
        const tbl = (th as HTMLElement).getAttribute("data-adv-table") as SortTableKey;
        const key = (th as HTMLElement).getAttribute("data-adv-key") || "";
        if (!tbl || !key || !STATE.analyticsSort[tbl]) return;
        const cur = STATE.analyticsSort[tbl];
        if (cur.key === key) {
          cur.dir = cur.dir === "asc" ? "desc" : "asc";
        } else {
          cur.key = key;
          cur.dir = DEFAULT_ASC_KEYS.has(key) ? "asc" : "desc";
        }
        draw();
      };
    });
  };

  draw();
}

async function renderVarEskTab(host: HTMLElement, comp: string, helpers: AdvStatsHelpers) {
  ensureAdvStatsStyles();
  const { api, e, fmtD } = helpers;
  host.innerHTML = `<div class="panel"><div class="empty">Загрузка баланса ВАР и ЭСК РФС…</div></div>`;

  let d: any;
  try {
    d = await api(`/stats/var-esk?comp=${encodeURIComponent(comp)}&all=0`);
  } catch (err) {
    renderTabError(host, e, err, () => { void renderVarEskTab(host, comp, helpers); });
    return;
  }
  const clubs = Array.isArray(d.clubs) ? d.clubs : [];
  const episodes = Array.isArray(d.notableVarEpisodes) ? d.notableVarEpisodes : [];
  const eskCases = Array.isArray(d.eskCases) ? d.eskCases : [];
  const tot = d.totals || {};

  host.innerHTML = `
  <div class="adv-stack">
    <div class="adv-kpi-row">
      <div class="adv-kpi">
        <div class="adv-kpi-lbl">📺 Эпизодов ВАР</div>
        <div class="adv-kpi-val">${fmtNum(tot.varEpisodes)}</div>
        <div class="adv-kpi-sub">В ${fmtNum(tot.matches)} сыгранных матчах</div>
      </div>
      <div class="adv-kpi">
        <div class="adv-kpi-lbl">🔄 Изменено решений ВАР</div>
        <div class="adv-kpi-val">${fmtNum(tot.varOverturns)}</div>
        <div class="adv-kpi-sub">Отмены голов, пенальти, карточек</div>
      </div>
      <div class="adv-kpi">
        <div class="adv-kpi-lbl">⚖️ Ошибок арбитров в играх</div>
        <div class="adv-kpi-val">${fmtNum(tot.refErrors)}</div>
        <div class="adv-kpi-sub">Зафиксировано в трансляциях</div>
      </div>
      <div class="adv-kpi">
        <div class="adv-kpi-lbl">🏛️ Разборов ЭСК РФС</div>
        <div class="adv-kpi-val">${fmtNum(tot.eskCases)}</div>
        <div class="adv-kpi-sub">Официальные обращения клубов</div>
      </div>
    </div>

    <div class="panel">
      <div class="adv-sec-head">
        <h3>⚖️ Сводная таблица баланса ВАР и ЭСК · ${e(d.compName || comp)}</h3>
        <span class="small muted">Итоговый баланс = (ВАР+ − ВАР−) + (Суд+ − Суд−)</span>
      </div>
      ${clubs.length ? `
      <div class="scroll-hint"><span>👉 Прокручивайте таблицу вправо</span></div>
      <div class="wrap">
        <table class="adv-num">
          <thead>
            <tr>
              <th>#</th>
              <th class="l">Команда</th>
              <th>И</th>
              <th>ВАР всего</th>
              <th>ВАР+</th>
              <th>ВАР−</th>
              <th>Баланс ВАР</th>
              <th>Суд+ / Суд−</th>
              <th>Пен+ / Пен−</th>
              <th>ЭСК (Ошиб./Всего)</th>
              <th>Общий баланс</th>
            </tr>
          </thead>
          <tbody>
            ${clubs.map((c: any, i: number) => `
              <tr>
                <td class="pos">${i + 1}</td>
                <td class="l">${teamCellHtml(e, c.tid, c.team, c.teamLogo)}</td>
                <td>${c.matches}</td>
                <td>${c.varEpisodes}</td>
                <td style="color:#166534;font-weight:600">${c.varFavor}</td>
                <td style="color:#991b1b;font-weight:600">${c.varAgainst}</td>
                <td>${deltaBadgeHtml(c.netVar)}</td>
                <td>${c.refFavor} / ${c.refAgainst}</td>
                <td>${c.penFavor} / ${c.penAgainst}</td>
                <td>${c.eskTotal ? `${c.eskIncorrect} / ${c.eskTotal}` : "0"}</td>
                <td>${deltaBadgeHtml(c.netBalance)}</td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
      <p class="small muted" style="margin:10px 0 0">
        <b>ВАР+</b> — видеоассистент отменил гол/пенальти соперника или назначил пенальти в пользу клуба. <b>ВАР−</b> — отменил гол клуба или поставил пенальти в его ворота. <b>Суд+ / Суд−</b> — судейские ошибки без вмешательства ВАР.
      </p>` : `<div class="empty">Нет данных по матчам выбранного турнира.</div>`}
    </div>

    <div class="adv-grid-2">
      <div class="panel" style="margin-bottom:0">
        <div class="adv-sec-head">
          <h3>🎬 Последние ключевые эпизоды ВАР</h3>
        </div>
        ${episodes.length ? `
        <div style="display:flex;flex-direction:column;gap:10px">
          ${episodes.slice(0, 10).map((ep: any) => `
            <a href="#/match/${e(ep.matchId)}" style="display:block;padding:10px 12px;border:1px solid var(--line);border-radius:8px;background:var(--soft);color:inherit;text-decoration:none">
              <div class="row sp" style="font-size:12px;margin-bottom:4px">
                <span class="tag sm">${ep.minute}' · ${e(ep.compName)}</span>
                <span class="muted">${ep.date ? fmtD(ep.date) : ""} · <b>${e(ep.homeName)} ${e(ep.score)} ${e(ep.awayName)}</b></span>
              </div>
              <div style="font-size:13px;line-height:1.45">${e(ep.text)}</div>
            </a>
          `).join("")}
        </div>` : `<div class="empty">Пока не зафиксировано ни одной ВАР-паузы в матчах.</div>`}
      </div>

      <div class="panel" style="margin-bottom:0">
        <div class="adv-sec-head">
          <h3>🏛️ Решения ЭСК РФС</h3>
        </div>
        ${eskCases.length ? `
        <div style="display:flex;flex-direction:column;gap:10px">
          ${eskCases.slice(0, 10).map((c: any) => `
            <div style="padding:10px 12px;border:1px solid var(--line);border-radius:8px;background:var(--soft)">
              <div class="row sp" style="font-size:12px;margin-bottom:4px">
                <span><b>${e(c.clubClaimant || "Клуб")}</b> · Арбитр: ${e(c.referee || "—")}</span>
                <span class="tag sm" style="background:${c.verdict === "incorrect" ? "#fee2e2" : c.verdict === "correct" ? "#dcfce7" : "#fef3c7"};color:${c.verdict === "incorrect" ? "#991b1b" : c.verdict === "correct" ? "#166534" : "#92400e"}">
                  ${c.verdict === "incorrect" ? "Ошибка судьи" : c.verdict === "correct" ? "Судья прав" : "На рассмотрении"}
                </span>
              </div>
              <div style="font-size:13px;font-weight:600">${e(c.episode)}</div>
              ${c.officialComment ? `<div class="small muted" style="margin-top:4px">${e(c.officialComment)}</div>` : ""}
            </div>
          `).join("")}
        </div>` : `<div class="empty">Пока нет зарегистрированных кейсов ЭСК РФС.</div>`}
      </div>
    </div>
  </div>`;
}

async function renderAttendanceTab(host: HTMLElement, comp: string, helpers: AdvStatsHelpers) {
  ensureAdvStatsStyles();
  const { api, e, fmtD } = helpers;
  host.innerHTML = `<div class="panel"><div class="empty">Загрузка статистики посещаемости…</div></div>`;

  let d: any;
  try {
    d = await api(`/stats/attendance?comp=${encodeURIComponent(comp)}&all=0`);
  } catch (err) {
    renderTabError(host, e, err, () => { void renderAttendanceTab(host, comp, helpers); });
    return;
  }
  const sum = d.summary || {};
  const clubs = Array.isArray(d.clubs) ? d.clubs : [];
  const topList = STATE.attTopMode === "pct" ? (d.topByFillPct || []) : (d.topByAttendance || []);

  host.innerHTML = `
  <div class="adv-stack">
    <div class="adv-kpi-row">
      <div class="adv-kpi">
        <div class="adv-kpi-lbl">🎟️ Всего зрителей</div>
        <div class="adv-kpi-val">${fmtNum(sum.totalAttendance)}</div>
        <div class="adv-kpi-sub">Учтено матчей: ${fmtNum(sum.matchesCount)}</div>
      </div>
      <div class="adv-kpi">
        <div class="adv-kpi-lbl">👥 Средняя посещаемость</div>
        <div class="adv-kpi-val">${fmtNum(sum.avgAttendance)}</div>
        <div class="adv-kpi-sub">Зрителей на матче</div>
      </div>
      <div class="adv-kpi">
        <div class="adv-kpi-lbl">📊 Заполняемость арен</div>
        <div class="adv-kpi-val">${sum.avgFillPct || 0}%</div>
        <div class="adv-kpi-sub">Средняя по стадиону</div>
      </div>
      <div class="adv-kpi">
        <div class="adv-kpi-lbl">🏆 Рекорд выборки</div>
        <div class="adv-kpi-val" style="font-size:18px">${sum.maxMatch ? fmtNum(sum.maxMatch.totalAttendance) : "—"}</div>
        <div class="adv-kpi-sub">${sum.maxMatch ? `${e(sum.maxMatch.homeName)} — ${e(sum.maxMatch.awayName)} (${sum.maxMatch.fillPct}%)` : "Нет данных"}</div>
      </div>
    </div>

    <div class="panel">
      <div class="adv-sec-head">
        <h3>📊 Рейтинг клубов и стадионов по посещаемости · ${e(d.compName || comp)}</h3>
        <span class="small muted">Нажмите на стадион, чтобы открыть его паспорт</span>
      </div>
      ${clubs.length ? `
      <div class="scroll-hint"><span>👉 Прокручивайте таблицу вправо</span></div>
      <div class="wrap">
        <table class="adv-num">
          <thead>
            <tr>
              <th>#</th>
              <th class="l">Клуб</th>
              <th class="l">Стадион</th>
              <th>Вмест.</th>
              <th>Матчи</th>
              <th>Ср. посещ.</th>
              <th>Заполн. %</th>
              <th>Всего зрителей</th>
              <th>Ср. выезд</th>
              <th>Макс. матч</th>
            </tr>
          </thead>
          <tbody>
            ${clubs.map((c: any, i: number) => {
              const barCol = c.avgFillPct >= 80 ? "#16a34a" : c.avgFillPct >= 50 ? "#0284c7" : "#d97706";
              return `
              <tr>
                <td class="pos">${i + 1}</td>
                <td class="l">${teamCellHtml(e, c.tid, c.team, c.teamLogo)}</td>
                <td class="l">
                  ${c.stadiumId ? `<button type="button" class="tag sm" data-open-stadium="${e(c.stadiumId)}" style="cursor:pointer">🏟 ${e(c.stadiumName)}</button>` : e(c.stadiumName)}
                </td>
                <td class="muted">${c.capacity ? fmtNum(c.capacity) : "—"}</td>
                <td>${c.matches}</td>
                <td><b>${fmtNum(c.avgAttendance)}</b></td>
                <td>
                  <span class="adv-bar-track"><span class="adv-bar-fill" style="width:${Math.min(100, c.avgFillPct)}%;background:${barCol}"></span></span>
                  <b>${c.avgFillPct}%</b>
                </td>
                <td class="muted">${fmtNum(c.totalAttendance)}</td>
                <td class="muted">${fmtNum(c.avgAwayFans)}</td>
                <td>
                  ${c.maxMatchId ? `<a href="#/match/${e(c.maxMatchId)}">${fmtNum(c.maxAttendance)} (${e(c.maxOpponent)})</a>` : fmtNum(c.maxAttendance)}
                </td>
              </tr>`;
            }).join("")}
          </tbody>
        </table>
      </div>` : `<div class="empty">Данные о посещаемости появятся после расчёта матчей в разделе Matchday стадионов.</div>`}
    </div>

    <div class="panel">
      <div class="adv-sec-head">
        <h3>🔥 Самые посещаемые матчи</h3>
        <div class="row" style="gap:6px">
          <button type="button" class="btn sm ${STATE.attTopMode === "abs" ? "" : "alt"}" data-att-top="abs">По зрителям</button>
          <button type="button" class="btn sm ${STATE.attTopMode === "pct" ? "" : "alt"}" data-att-top="pct">По % заполняемости</button>
        </div>
      </div>
      ${topList.length ? `
      <div class="wrap">
        <table class="adv-num">
          <thead>
            <tr>
              <th>#</th>
              <th class="l">Матч</th>
              <th>Счёт</th>
              <th class="l">Стадион</th>
              <th>Дата</th>
              <th>Зрители</th>
              <th>Гости</th>
              <th>Заполн.</th>
            </tr>
          </thead>
          <tbody>
            ${topList.map((m: any, i: number) => `
              <tr>
                <td class="pos">${i + 1}</td>
                <td class="l">
                  <a href="#/match/${e(m.matchId)}" style="font-weight:600">${e(m.homeName)} — ${e(m.awayName)}</a>
                </td>
                <td><b>${e(m.score)}</b></td>
                <td class="l muted">${e(m.stadiumName)}</td>
                <td class="muted">${m.date ? fmtD(m.date) : "—"}</td>
                <td><b>${fmtNum(m.totalAttendance)}</b></td>
                <td class="muted">${fmtNum(m.awayFans)}</td>
                <td><span class="tag sm" style="font-weight:700">${m.fillPct}%</span></td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>` : `<div class="empty">Пока нет матчей с расчётной посещаемостью в выбранном фильтре.</div>`}
    </div>
  </div>`;

  host.querySelectorAll("[data-att-top]").forEach((b) => {
    (b as HTMLElement).onclick = () => {
      STATE.attTopMode = ((b as HTMLElement).getAttribute("data-att-top") as "abs" | "pct") || "abs";
      renderAttendanceTab(host, comp, helpers);
    };
  });
}

function recordCardHtml(opts: {
  icon: string;
  title: string;
  accent: string;
  value: string;
  mainHtml: string;
  subHtml: string;
  footerLeft: string;
  footerRight?: string;
}): string {
  return `
    <div class="adv-rec-card" style="border-top-color:${opts.accent}">
      <div>
        <div class="adv-rec-top">
          <span class="adv-rec-title">${opts.icon} ${opts.title}</span>
          <span class="adv-rec-val" style="color:${opts.accent}">${opts.value}</span>
        </div>
        <div class="adv-rec-main" style="margin-top:8px">${opts.mainHtml}</div>
        <div class="small muted" style="margin-top:4px;line-height:1.4">${opts.subHtml}</div>
      </div>
      <div class="adv-rec-meta">
        <span>${opts.footerLeft}</span>
        ${opts.footerRight ? `<span>${opts.footerRight}</span>` : ""}
      </div>
    </div>
  `;
}

async function renderRecordsTab(host: HTMLElement, comp: string, helpers: AdvStatsHelpers) {
  ensureAdvStatsStyles();
  const { api, e, fmtD } = helpers;
  host.innerHTML = `<div class="panel"><div class="empty">Сканирование всех матчей для Книги рекордов…</div></div>`;

  let d: any;
  try {
    d = await api(`/stats/records?comp=${encodeURIComponent(comp)}&scope=${encodeURIComponent(STATE.recScope)}`);
  } catch (err) {
    renderTabError(host, e, err, () => { void renderRecordsTab(host, comp, helpers); });
    return;
  }
  const rec = d.records || {};
  const lb = d.leaderboards || {};

  const fg = rec.fastestGoal;
  const lg = rec.latestGoal;
  const bw = rec.biggestWin;
  const hs = rec.highestScoringMatch;
  const mgr = rec.mostGoalsRound;
  const lws = rec.longestWinStreak;
  const lus = rec.longestUnbeatenStreak;
  const lgs = rec.longestGoallessStreak;
  const lcs = rec.longestTeamCleanSheetStreak;
  const gks = rec.bestGkCleanStreak;
  const ham = rec.highestAttendanceMatch;
  const mcm = rec.mostCardsMatch;

  const renderStreakCard = (
    icon: string,
    title: string,
    accent: string,
    s: any,
    unit = "матчей"
  ) =>
    recordCardHtml({
      icon,
      title,
      accent,
      value: s ? `${s.length}` : "—",
      mainHtml: s
        ? `${teamCellHtml(e, s.teamId, s.teamName, s.teamLogo)}${s.active ? `<span class="tag sm" style="background:#dcfce7;color:#166534;border-color:#86efac">Идёт сейчас</span>` : ""}`
        : `<span class="muted">Нет данных</span>`,
      subHtml: s
        ? `${s.length} ${unit} подряд${s.fromDate && s.toDate ? ` (${fmtD(s.fromDate)} — ${fmtD(s.toDate)})` : ""}`
        : "Появится после серии матчей",
      footerLeft: s ? e(s.compName || "") : "",
      footerRight: s?.season ? `Сезон ${e(s.season)}` : "",
    });

  const renderStreakTable = (title: string, list: any[]) => `
    <div class="panel" style="margin-bottom:0">
      <div class="adv-sec-head">
        <h3>${title}</h3>
      </div>
      ${list?.length ? `
      <div class="wrap">
        <table class="adv-num">
          <thead>
            <tr><th>#</th><th class="l">Команда</th><th>Серия</th><th>Статус</th><th class="l">Турнир</th></tr>
          </thead>
          <tbody>
            ${list.slice(0, 6).map((x: any, i: number) => `
              <tr>
                <td class="pos">${i + 1}</td>
                <td class="l">${teamCellHtml(e, x.teamId, x.teamName, x.teamLogo)}</td>
                <td><b>${x.length}</b></td>
                <td>${x.active ? `<span class="tag sm" style="background:#dcfce7;color:#166534">Активна</span>` : `<span class="muted small">Завершена</span>`}</td>
                <td class="l muted small">${e(x.compName || "")} ${x.season ? `(${e(x.season)})` : ""}</td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>` : `<div class="empty">Пока нет серий.</div>`}
    </div>`;

  host.innerHTML = `
  <div class="adv-stack">
    <div class="row" style="gap:6px;flex-wrap:wrap;justify-content:flex-end">
      <button type="button" class="btn sm ${STATE.recScope === "season" ? "" : "alt"}" data-rec-scope="season">📅 Текущий сезон</button>
      <button type="button" class="btn sm ${STATE.recScope === "all" ? "" : "alt"}" data-rec-scope="all">♾️ Вся история</button>
    </div>

    <div class="adv-rec-grid">
      ${recordCardHtml({
        icon: "⚡",
        title: "Самый быстрый гол",
        accent: "#d97706",
        value: fg ? `${fg.min}'` : "—",
        mainHtml: fg
          ? `${fg.teamLogo ? `<img class="t-logo" src="${e(fg.teamLogo)}" alt=""/>` : ""}${playerCellHtml(e, fg.playerId, fg.playerName)}`
          : `<span class="muted">Нет голов</span>`,
        subHtml: fg
          ? `<a href="#/match/${e(fg.matchId)}">${e(fg.matchLabel)} (${e(fg.score)})</a>${fg.sec ? ` · ${fg.min}:${String(fg.sec).padStart(2, "0")}` : ""}`
          : "Появится после первых голов",
        footerLeft: fg ? e(fg.compName) : "",
        footerRight: fg ? `${fmtD(fg.date)} · ${e(fg.season)}` : "",
      })}

      ${recordCardHtml({
        icon: "⏱️",
        title: "Самый поздний гол",
        accent: "#dc2626",
        value: lg ? `${lg.min}'` : "—",
        mainHtml: lg
          ? `${lg.teamLogo ? `<img class="t-logo" src="${e(lg.teamLogo)}" alt=""/>` : ""}${playerCellHtml(e, lg.playerId, lg.playerName)}`
          : `<span class="muted">Нет голов</span>`,
        subHtml: lg
          ? `<a href="#/match/${e(lg.matchId)}">${e(lg.matchLabel)} (${e(lg.score)})</a>${lg.sec ? ` · ${lg.min}:${String(lg.sec).padStart(2, "0")}` : ""}`
          : "Появится после первых голов",
        footerLeft: lg ? e(lg.compName) : "",
        footerRight: lg ? `${fmtD(lg.date)} · ${e(lg.season)}` : "",
      })}

      ${recordCardHtml({
        icon: "💥",
        title: "Самая крупная победа",
        accent: "#16a34a",
        value: bw ? `+${bw.diff}` : "—",
        mainHtml: bw
          ? `${teamCellHtml(e, bw.winnerId, bw.winnerName, bw.winnerLogo)}`
          : `<span class="muted">Нет побед</span>`,
        subHtml: bw
          ? `<a href="#/match/${e(bw.matchId)}">Победа <b>${e(bw.score)}</b> над «${e(bw.loserName)}»</a>`
          : "Появится после первых побед",
        footerLeft: bw ? e(bw.compName) : "",
        footerRight: bw ? `${fmtD(bw.date)} · ${e(bw.season)}` : "",
      })}

      ${recordCardHtml({
        icon: "🎆",
        title: "Самый результативный матч",
        accent: "#0284c7",
        value: hs ? `${hs.totalGoals} г.` : "—",
        mainHtml: hs
          ? `<a href="#/match/${e(hs.matchId)}">${e(hs.homeName)} — ${e(hs.awayName)}</a>`
          : `<span class="muted">Нет данных</span>`,
        subHtml: hs ? `Счёт матча: <b>${e(hs.score)}</b>` : "Нет сыгранных матчей",
        footerLeft: hs ? e(hs.compName) : "",
        footerRight: hs ? `${fmtD(hs.date)} · ${e(hs.season)}` : "",
      })}

      ${recordCardHtml({
        icon: "🔥",
        title: "Самый результативный тур",
        accent: "#ea580c",
        value: mgr ? `${mgr.totalGoals} г.` : "—",
        mainHtml: mgr ? `<span>${e(mgr.roundLabel)}</span>` : `<span class="muted">Нет данных</span>`,
        subHtml: mgr
          ? `${mgr.matchesCount} матчей · в среднем <b>${mgr.avgGoals}</b> гола за игру`
          : "Появится после завершения туров",
        footerLeft: mgr ? e(mgr.compName) : "",
        footerRight: mgr ? `Сезон ${e(mgr.season)}` : "",
      })}

      ${renderStreakCard("📈", "Самая длинная победная серия", "#15803d", lws)}
      ${renderStreakCard("🛡️", "Самая длинная беспроигрышная серия", "#0369a1", lus)}
      ${renderStreakCard("🧊", "Самая длинная безголевая серия", "#b91c1c", lgs)}

      ${recordCardHtml({
        icon: "🧤",
        title: "Рекорд «сухой» серии вратаря",
        accent: "#0f766e",
        value: gks ? `${gks.bestCleanStreakMin}'` : "—",
        mainHtml: gks
          ? `${gks.teamLogo ? `<img class="t-logo" src="${e(gks.teamLogo)}" alt=""/>` : ""}${playerCellHtml(e, gks.pid, gks.name)}`
          : `<span class="muted">Нет данных</span>`,
        subHtml: gks
          ? `${e(gks.streakTeamName || gks.team)} · Save %: <b>${gks.savePct != null ? gks.savePct + "%" : "—"}</b>`
          : "Появится после матчей",
        footerLeft: gks ? `Игр: ${gks.games}, Сейвов: ${gks.saves}` : "",
        footerRight: gks?.currentCleanStreakMin > 0 ? `Текущая: ${gks.currentCleanStreakMin}'` : "",
      })}

      ${renderStreakCard("🧱", "Сухая серия команды (матчи)", "#4f46e5", lcs)}

      ${recordCardHtml({
        icon: "🏟️",
        title: "Рекорд посещаемости",
        accent: "#7c3aed",
        value: ham ? fmtNum(ham.totalAttendance) : "—",
        mainHtml: ham
          ? `<a href="#/match/${e(ham.matchId)}">${e(ham.homeName)} — ${e(ham.awayName)}</a>`
          : `<span class="muted">Нет данных</span>`,
        subHtml: ham
          ? `🏟 ${e(ham.stadiumName)} · заполняемость <b>${ham.fillPct}%</b> (${e(ham.score)})`
          : "Нет матчей с учётом посещаемости",
        footerLeft: ham ? e(ham.compName) : "",
        footerRight: ham ? `${fmtD(ham.date)} · ${e(ham.season)}` : "",
      })}

      ${recordCardHtml({
        icon: "🟨",
        title: "Самый грубый матч",
        accent: "#b45309",
        value: mcm ? `${mcm.totalCards}` : "—",
        mainHtml: mcm
          ? `<a href="#/match/${e(mcm.matchId)}">${e(mcm.homeName)} — ${e(mcm.awayName)}</a>`
          : `<span class="muted">Нет данных</span>`,
        subHtml: mcm ? `${mcm.yc} жёлтых и ${mcm.rc} красных карточек (${e(mcm.score)})` : "Нет карточек",
        footerLeft: mcm ? e(mcm.compName) : "",
        footerRight: mcm ? `${fmtD(mcm.date)} · ${e(mcm.season)}` : "",
      })}
    </div>

    <div class="adv-grid-2">
      ${renderStreakTable("📈 Топ победных серий", lb.winStreaks || [])}
      ${renderStreakTable("🛡️ Топ беспроигрышных серий", lb.unbeatenStreaks || [])}
      ${renderStreakTable("🧊 Топ безголевых серий", lb.goallessStreaks || [])}
      ${renderStreakTable("🧱 Топ сухих серий команд (матчи)", lb.cleanStreaks || [])}
    </div>
  </div>`;

  host.querySelectorAll("[data-rec-scope]").forEach((b) => {
    (b as HTMLElement).onclick = () => {
      STATE.recScope = ((b as HTMLElement).getAttribute("data-rec-scope") as "season" | "all") || "season";
      renderRecordsTab(host, comp, helpers);
    };
  });
}

window.__RPL_ADV_STATS__ = {
  renderAnalyticsTab,
  renderVarEskTab,
  renderAttendanceTab,
  renderRecordsTab,
};
