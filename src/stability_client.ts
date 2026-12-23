/* Клиентский модуль мониторинга ошибок/зависаний и управления стабильностью / автобэкапами */
export {};

export interface ClientErrorPayload {
  type: string;
  code?: string;
  status?: number;
  message: string;
  endpoint?: string;
  ms?: number;
  page?: string;
  detail?: string;
  stack?: string;
}

export interface StabilityHelpers {
  api: (path: string, body?: any) => Promise<any>;
  act: (fn: () => Promise<any>, okMsg?: string) => Promise<any>;
  e: (s: any) => string;
  toast: (msg: string, err?: boolean) => void;
  getToken: () => string;
  getCode: () => string;
}

declare global {
  interface Window {
    __RPL_STABILITY__?: {
      reportError: (payload: ClientErrorPayload) => void;
      renderAdminStabilityTab: (host: HTMLElement, ov: any, re: () => void, helpers: StabilityHelpers) => Promise<void>;
    };
    __RPL_BOOTED__?: boolean;
    Telegram?: any;
  }
}

const recentSentMap = new Map<string, number>();
const sentTimestamps: number[] = [];
const MAX_REPORTS_PER_MIN = 8;
let subTab: "incidents" | "backups" | "alerts" = "incidents";
let filterStatus: "active" | "all" | "resolved" = "active";
let filterSource: "all" | "auth" | "frontend" | "generation" | "backend" | "database" | "watchdog" = "all";

function getAppVersion(): string {
  try {
    const el = document.getElementById("app-ver-tag");
    return (el?.getAttribute("title") || el?.textContent || "").trim() || "unknown";
  } catch {
    return "unknown";
  }
}

function getClientMeta() {
  try {
    const tgU = window.Telegram?.WebApp?.initDataUnsafe?.user || (window as any).__TG_USER__;
    const tgId = tgU?.id || tgU?.tgId || "";
    const cid = tgId ? `tg_${tgId}` : (localStorage.getItem("rpl_client_uid") || "");
    const tUser = tgU?.username || "";
    return { cid, tgId: String(tgId || ""), tUser: String(tUser || "") };
  } catch {
    return { cid: "", tgId: "", tUser: "" };
  }
}

function sanitizeClientText(s: any, max = 320): string {
  return String(s ?? "")
    .replace(/\b[A-Z0-9]{4}-[A-Z0-9]{4}\b/g, "[CODE]")
    .replace(/\bBearer\s+[A-Za-z0-9._~+/=-]+/gi, "Bearer [REDACTED]")
    .replace(/\b(token|api[_-]?key|secret|password|code)=[^&\s]+/gi, "$1=[REDACTED]")
    .slice(0, max);
}

function reportError(payload: ClientErrorPayload) {
  try {
    if (!payload || !payload.message) return;
    const rawMsg = String(payload.message || "");
    const rawStack = String(payload.stack || "");
    if (/ResizeObserver loop/i.test(rawMsg)) return;
    if (/chrome-extension:\/\/|moz-extension:\/\/|safari-extension:\/\//i.test(rawStack)) return;
    const now = Date.now();
    while (sentTimestamps.length && now - sentTimestamps[0] > 60_000) sentTimestamps.shift();
    if (sentTimestamps.length >= MAX_REPORTS_PER_MIN) return;
    const fp = `${payload.type}|${payload.code || ""}|${payload.endpoint || ""}|${rawMsg.slice(0, 60)}`;
    const prev = recentSentMap.get(fp) || 0;
    if (now - prev < 45_000) return;
    recentSentMap.set(fp, now);
    sentTimestamps.push(now);
    if (recentSentMap.size > 100) {
      for (const [k, t] of recentSentMap) {
        if (now - t > 120_000) recentSentMap.delete(k);
      }
    }

    const meta = getClientMeta();
    const bodyObj = {
      type: String(payload.type || "js_error").slice(0, 48),
      code: String(payload.code || "").slice(0, 40),
      status: Number(payload.status || 0) || undefined,
      message: sanitizeClientText(payload.message, 320),
      endpoint: String(payload.endpoint || "").slice(0, 80),
      ms: Number.isFinite(Number(payload.ms)) ? Math.round(Number(payload.ms)) : undefined,
      page: String(payload.page || location.hash || "#/").slice(0, 80),
      detail: payload.detail ? sanitizeClientText(payload.detail, 240) : undefined,
      stack: payload.stack ? sanitizeClientText(payload.stack, 360) : undefined,
      version: getAppVersion(),
      online: typeof navigator !== "undefined" ? navigator.onLine !== false : true,
      ...(meta.tgId ? { tgId: meta.tgId } : {}),
      ...(meta.cid ? { clientId: meta.cid } : {}),
    };

    const json = JSON.stringify(bodyObj);
    if (typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function" && !meta.tgId) {
      const ok = navigator.sendBeacon("/api/client-error", new Blob([json], { type: "text/plain;charset=UTF-8" }));
      if (ok) return;
    }

    const headers: Record<string, string> = { "content-type": "application/json" };
    if (meta.cid) headers["X-Client-Id"] = meta.cid;
    if (meta.tgId) headers["X-Tg-Id"] = meta.tgId;
    if (meta.tUser) headers["X-Tg-Username"] = encodeURIComponent(meta.tUser);
    try {
      const tok = localStorage.getItem("tok");
      if (tok) headers["x-token"] = tok;
    } catch {}

    void fetch("/api/client-error", {
      method: "POST",
      headers,
      body: json,
      keepalive: true,
    }).catch(() => {});
  } catch {}
}

// Глобальный перехват ошибок после загрузки приложения
if (typeof window !== "undefined") {
  window.addEventListener("error", (ev) => {
    if (!window.__RPL_BOOTED__) return;
    const tgt = ev?.target as any;
    if (tgt && tgt.tagName === "SCRIPT" && tgt.src) {
      if (tgt.src.includes("adsgram") || tgt.src.includes("telegram-web-app")) return;
      reportError({
        type: "module_load",
        code: "SCRIPT_ERR",
        message: `Не загрузился скрипт: ${String(tgt.src).split("/").pop()?.split("?")[0] || tgt.src}`,
      });
      return;
    }
    if (ev?.message) {
      const fn = String(ev.filename || "");
      if (/@vite\/client/.test(fn) && /WebSocket/i.test(String(ev.message))) return;
      if (/^chrome-extension:|^moz-extension:|^safari-extension:/i.test(fn)) return;
      if (/^Script error\.?$/i.test(String(ev.message).trim()) && !fn) return;
      const srcFile = fn ? fn.split("/").pop()?.split("?")[0] : "";
      reportError({
        type: "js_error",
        code: "RUNTIME_JS",
        message: ev.message,
        detail: srcFile ? `${srcFile}:${ev.lineno || 0}:${ev.colno || 0}` : "",
        stack: ev.error?.stack || "",
      });
    }
  }, true);

  window.addEventListener("unhandledrejection", (ev) => {
    if (!window.__RPL_BOOTED__) return;
    const r = ev?.reason;
    const msg = r ? String(r.message || r) : "Unhandled Promise rejection";
    const stack = String(r?.stack || "");
    if (/AbortError|interrupted|cancelled/i.test(msg)) return;
    if (/WebSocket closed without opened/i.test(msg) || /@vite\/client/.test(stack)) return;
    reportError({
      type: "unhandled_rejection",
      code: r?.code ? String(r.code) : "PROMISE_REJECTION",
      message: msg,
      stack,
    });
  });
}

function fmtTime(ts: number): string {
  if (!ts) return "—";
  try {
    return new Date(ts).toLocaleString("ru-RU", {
      day: "2-digit",
      month: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  } catch {
    return String(ts);
  }
}

function fmtSize(bytes: number): string {
  const n = Number(bytes || 0);
  if (n < 1024) return `${n} Б`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} КБ`;
  return `${(n / (1024 * 1024)).toFixed(2)} МБ`;
}

function fmtDuration(sec: number): string {
  const s = Math.max(0, Math.round(sec || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (h > 0) return `${h} ч ${m} м`;
  if (m > 0) return `${m} м`;
  return `${s} с`;
}

function ensureCss() {
  if (typeof document === "undefined") return;
  if (document.getElementById("rpl_stability_css")) return;
  const st = document.createElement("style");
  st.id = "rpl_stability_css";
  st.textContent = `
    .stb-kpi-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px;margin-bottom:14px}
    .stb-kpi{background:var(--panel,#fff);border:1.5px solid var(--line,#e2e8f0);border-radius:12px;padding:12px 14px}
    .stb-kpi-lbl{font-size:12px;color:var(--muted,#64748b);font-weight:600;margin-bottom:4px}
    .stb-kpi-val{font:800 20px/1.15 Unbounded,Onest,sans-serif;color:var(--ink,#0f172a)}
    .stb-kpi-sub{font-size:11.5px;color:var(--muted,#64748b);margin-top:5px;line-height:1.35}
    .stb-subtabs{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:14px}
    .stb-inc{background:var(--panel,#fff);border:1.5px solid var(--line,#e2e8f0);border-radius:12px;padding:12px 14px;margin-bottom:10px}
    .stb-inc.crit{border-left:5px solid #dc2626;background:#fef2f2}
    .stb-inc.err{border-left:5px solid #d97706}
    .stb-inc.warn{border-left:5px solid #eab308}
    .stb-inc.resolved{opacity:0.72}
    .stb-badge{display:inline-flex;align-items:center;gap:4px;padding:2px 8px;border-radius:6px;font-size:11px;font-weight:700;border:1px solid transparent;white-space:nowrap}
    .stb-b-crit{background:#fee2e2;color:#991b1b;border-color:#fca5a5}
    .stb-b-err{background:#ffedd5;color:#9a3412;border-color:#fdba74}
    .stb-b-warn{background:#fef9c3;color:#854d0e;border-color:#fde047}
    .stb-b-ok{background:#dcfce7;color:#166534;border-color:#86efac}
    .stb-b-src{background:#f1f5f9;color:#334155;border-color:#cbd5e1}
    .stb-pre{margin-top:8px;padding:8px 10px;background:#0f172a;color:#e2e8f0;border-radius:8px;font:11.5px/1.4 ui-monospace,Consolas,monospace;overflow-x:auto;white-space:pre-wrap;word-break:break-word}
  `;
  document.head.appendChild(st);
}

const SOURCE_LABELS: Record<string, string> = {
  auth: "🔐 Вход",
  frontend: "🌐 Фронт",
  generation: "⚽ Генерация",
  backend: "⚙️ Бэкенд",
  database: "🗄 БД",
  watchdog: "⏱ Сторож",
};

const TRIGGER_LABELS: Record<string, { txt: string; cls: string }> = {
  pre_tour: { txt: "Перед туром", cls: "stb-b-ok" },
  pre_update: { txt: "Перед обновлением", cls: "stb-b-warn" },
  pre_restore: { txt: "Перед откатом", cls: "stb-b-err" },
  manual: { txt: "Ручной", cls: "stb-b-src" },
};

async function renderAdminStabilityTab(
  ab: HTMLElement,
  _ov: any,
  re: () => void,
  helpers: StabilityHelpers
) {
  ensureCss();
  const { api, act, e, toast, getToken, getCode } = helpers;
  ab.innerHTML = '<div class="panel">Загрузка данных мониторинга и автобэкапов…</div>';

  let data: any = null;
  try {
    data = await api("/admin/stability/overview");
  } catch (err: any) {
    ab.innerHTML = `<div class="panel" style="color:#b91c1c">Ошибка загрузки модуля стабильности: ${e(err?.message || err)}</div>`;
    return;
  }
  if (!ab.isConnected || !data?.ok) return;

  const m = data.metrics || {};
  const loginM = m.login || {};
  const genM = m.generation || {};
  const apiM = m.api || {};
  const bootM = m.boot || {};
  const counts = data.counts || { open: 0, critical: 0 };
  const st = data.settings || {};
  const deliv = data.alertDelivery || {};
  const allIncidents: any[] = Array.isArray(data.incidents) ? data.incidents : [];
  const allBackups: any[] = Array.isArray(data.backups) ? data.backups : [];
  const tgRecs: any[] = Array.isArray(data.tgRecipients) ? data.tgRecipients : [];

  const filteredIncidents = allIncidents.filter((inc) => {
    if (filterStatus === "active" && inc.status === "resolved") return false;
    if (filterStatus === "resolved" && inc.status !== "resolved") return false;
    if (filterSource !== "all" && inc.source !== filterSource) return false;
    return true;
  });

  const lastBackup = allBackups[0];

  const kpiHtml = `
    <div class="stb-kpi-grid">
      <div class="stb-kpi" style="${counts.critical > 0 ? "border-color:#fca5a5;background:#fef2f2" : ""}">
        <div class="stb-kpi-lbl">Открытые инциденты</div>
        <div class="stb-kpi-val" style="color:${counts.critical > 0 ? "#b91c1c" : counts.open > 0 ? "#b45309" : "#15803d"}">
          ${counts.open}${counts.critical > 0 ? ` <span style="font-size:13px">(🚨 ${counts.critical})</span>` : ""}
        </div>
        <div class="stb-kpi-sub">Аптайм: ${fmtDuration(m.uptimeSec)} · 5xx: ${apiM.errors5xx || 0} · Медл. API: ${apiM.slowRequests || 0}</div>
      </div>
      <div class="stb-kpi" style="${(loginM.hangs || 0) + (loginM.tgAuthHangs || 0) > 0 ? "border-color:#fdba74" : ""}">
        <div class="stb-kpi-lbl">Вход игроков (код + Telegram)</div>
        <div class="stb-kpi-val">${loginM.success || 0} <span style="font-size:13px;font-weight:600;color:var(--muted)">/ ${loginM.attempts || 0}</span></div>
        <div class="stb-kpi-sub">Зависаний: <b>${(loginM.hangs || 0) + (loginM.tgAuthHangs || 0)}</b> · Сбоев: <b>${(loginM.errors || 0) + (loginM.tgAuthErrors || 0)}</b> · Ср. ${loginM.avgMs || 0} мс</div>
      </div>
      <div class="stb-kpi" style="${genM.allKeysBlocked || genM.stuckCount > 0 ? "border-color:#fca5a5;background:#fef2f2" : ""}">
        <div class="stb-kpi-lbl">Генерация матчей</div>
        <div class="stb-kpi-val">${genM.success || 0} <span style="font-size:13px;font-weight:600;color:${genM.failed > 0 ? "#b91c1c" : "var(--muted)"}">(${genM.failed || 0} сбоев)</span></div>
        <div class="stb-kpi-sub">Очередь: ${genM.queued || 0} · В работе: ${genM.running || 0} · Зависло: <b>${genM.stuckCount || 0}</b> · Fallback: ${genM.fallbacks || 0}</div>
      </div>
      <div class="stb-kpi">
        <div class="stb-kpi-lbl">Бэкапы и база (${data.pgActive ? "PostgreSQL" : "локальное хранилище"})</div>
        <div class="stb-kpi-val">${allBackups.length}</div>
        <div class="stb-kpi-sub">Последний: ${lastBackup ? fmtTime(lastBackup.createdAt) : "пока нет"} · Watchdog фронта: ${bootM.watchdogs || 0}</div>
      </div>
    </div>
  `;

  const subtabsHtml = `
    <div class="stb-subtabs">
      <button type="button" class="btn ${subTab === "incidents" ? "" : "alt"} sm" data-stb-tab="incidents">🚨 Ошибки и зависания (${allIncidents.filter((x) => x.status !== "resolved").length})</button>
      <button type="button" class="btn ${subTab === "backups" ? "" : "alt"} sm" data-stb-tab="backups">💾 Автобэкапы и откат (${allBackups.length})</button>
      <button type="button" class="btn ${subTab === "alerts" ? "" : "alt"} sm" data-stb-tab="alerts">🔔 Алерты в Telegram и правила${deliv.targetsCount ? ` (🟢 ${deliv.targetsCount})` : " (⚠️ нет получателя)"}</button>
      <button type="button" class="btn alt sm" id="stb_refresh_btn" style="margin-left:auto">🔄 Обновить</button>
    </div>
  `;

  let bodyHtml = "";

  if (subTab === "incidents") {
    bodyHtml = `
      <div class="panel" style="margin-bottom:12px">
        <div class="row sp" style="gap:8px;flex-wrap:wrap">
          <div class="row" style="gap:8px;flex-wrap:wrap">
            <select id="stb_filt_status" style="width:auto">
              <option value="active" ${filterStatus === "active" ? "selected" : ""}>Открытые и в работе</option>
              <option value="all" ${filterStatus === "all" ? "selected" : ""}>Все инциденты</option>
              <option value="resolved" ${filterStatus === "resolved" ? "selected" : ""}>Только решённые</option>
            </select>
            <select id="stb_filt_source" style="width:auto">
              <option value="all" ${filterSource === "all" ? "selected" : ""}>Все источники</option>
              <option value="auth" ${filterSource === "auth" ? "selected" : ""}>🔐 Вход и Telegram</option>
              <option value="generation" ${filterSource === "generation" ? "selected" : ""}>⚽ Генерация матчей</option>
              <option value="frontend" ${filterSource === "frontend" ? "selected" : ""}>🌐 Фронтенд (браузер)</option>
              <option value="backend" ${filterSource === "backend" ? "selected" : ""}>⚙️ Бэкенд / API</option>
              <option value="database" ${filterSource === "database" ? "selected" : ""}>🗄 База данных</option>
              <option value="watchdog" ${filterSource === "watchdog" ? "selected" : ""}>⏱ Сторож</option>
            </select>
          </div>
          <div class="row" style="gap:8px;flex-wrap:wrap">
            <button type="button" class="btn alt sm" id="stb_clear_resolved">🧹 Удалить решённые</button>
            <button type="button" class="btn alt sm" id="stb_clear_all" style="color:#b91c1c">Очистить весь журнал</button>
          </div>
        </div>
      </div>
      ${filteredIncidents.length ? filteredIncidents.map((inc) => {
        const sevCls = inc.severity === "critical" ? "crit" : inc.severity === "error" ? "err" : "warn";
        const bCls = inc.severity === "critical" ? "stb-b-crit" : inc.severity === "error" ? "stb-b-err" : "stb-b-warn";
        const bTxt = inc.severity === "critical" ? "🚨 Критично" : inc.severity === "error" ? "⚠️ Ошибка" : "🟡 Предупр.";
        const stBadge = inc.status === "resolved"
          ? `<span class="stb-badge stb-b-ok">✅ Решено</span>`
          : inc.status === "ack"
            ? `<span class="stb-badge stb-b-warn">👀 В работе</span>`
            : `<span class="stb-badge stb-b-crit">🔴 Открыт</span>`;
        const det = inc.details || {};
        const metaItems: string[] = [];
        if (det.fixtureLabel) metaItems.push(`Матч: <b>${e(det.fixtureLabel)}</b>`);
        if (det.round) metaItems.push(e(det.round));
        if (det.endpoint) metaItems.push(`API: <code>${e(det.endpoint)}</code>`);
        if (det.ms) metaItems.push(`Задержка: <b>${det.ms} мс</b>`);
        if (det.page) metaItems.push(`Экран: <code>${e(det.page)}</code>`);
        const lastOcc = Array.isArray(inc.occurrences) && inc.occurrences[0] ? inc.occurrences[0] : null;
        if (lastOcc?.actor) metaItems.push(`Кто: <b>${e(lastOcc.actor)}</b>`);
        return `
          <div class="stb-inc ${sevCls} ${inc.status === "resolved" ? "resolved" : ""}">
            <div class="row sp" style="gap:8px;align-items:flex-start;flex-wrap:wrap">
              <div style="flex:1;min-width:240px">
                <div class="row" style="gap:6px;flex-wrap:wrap;margin-bottom:4px">
                  <span class="stb-badge ${bCls}">${bTxt}</span>
                  <span class="stb-badge stb-b-src">${e(SOURCE_LABELS[inc.source] || inc.source)}</span>
                  ${stBadge}
                  ${inc.count > 1 ? `<span class="stb-badge stb-b-src">Повторов: ${inc.count}</span>` : ""}
                  <span class="small muted">${fmtTime(inc.lastAt)}</span>
                </div>
                <div style="font-weight:700;font-size:14.5px;color:#0f172a">${e(inc.title)}</div>
                <div class="small" style="color:#334155;margin-top:2px;overflow-wrap:anywhere">${e(inc.message)}</div>
                ${metaItems.length ? `<div class="small muted" style="margin-top:5px">${metaItems.join(" · ")}</div>` : ""}
                ${(det.stack || det.raw || det.detail) ? `
                  <details style="margin-top:6px">
                    <summary class="small muted" style="cursor:pointer">Технические детали</summary>
                    <div class="stb-pre">${e([det.detail, det.raw, det.stack].filter(Boolean).join("\n"))}</div>
                  </details>
                ` : ""}
              </div>
              <div class="row" style="gap:6px;flex-wrap:wrap">
                ${inc.status !== "ack" && inc.status !== "resolved" ? `<button type="button" class="btn alt sm" data-inc-act="ack" data-inc-id="${e(inc.id)}">👀 В работу</button>` : ""}
                ${inc.status !== "resolved" ? `<button type="button" class="btn sm" data-inc-act="resolved" data-inc-id="${e(inc.id)}">✅ Решено</button>` : `<button type="button" class="btn alt sm" data-inc-act="open" data-inc-id="${e(inc.id)}">↩️ Переоткрыть</button>`}
              </div>
            </div>
          </div>
        `;
      }).join("") : `<div class="panel empty">Инцидентов по выбранному фильтру нет. Симулятор работает штатно.</div>`}
    `;
  } else if (subTab === "backups") {
    bodyHtml = `
      <div class="panel" style="margin-bottom:14px">
        <h3 style="margin:0 0 6px">💾 Автоматические и ручные бэкапы базы данных</h3>
        <p class="small muted" style="margin:0 0 10px">
          Автобэкап срабатывает <b>перед каждым туром</b> (как при ручном запуске, так и при автостарте матчей по расписанию), а также <b>перед крупными обновлениями</b>: смена сезона, жеребьёвка, стыки, импорт составов/Transfermarkt, смена версии и очистка базы.
          Снимки сжимаются в <code>.json.gz</code> и сохраняются ${data.pgActive ? "<b>в PostgreSQL и на диск</b>" : "<b>на диск в data/backups/</b>"}.
        </p>
        <div class="row" style="gap:8px;flex-wrap:wrap;align-items:center">
          <input id="stb_bak_reason" placeholder="Причина ручного бэкапа (например: Перед правками регламента)" style="flex:1;min-width:220px">
          <label class="small" style="display:inline-flex;align-items:center;gap:6px;margin:0;cursor:pointer">
            <input type="checkbox" id="stb_bak_matches" style="width:auto"> Включая протоколы матчей
          </label>
          <button type="button" class="btn" id="stb_create_bak">💾 Создать снимок сейчас</button>
        </div>
      </div>
      <div class="panel">
        <div class="wrap">
          <table>
            <thead>
              <tr>
                <th class="l">Дата и время</th>
                <th class="l">Триггер</th>
                <th class="l">Причина / тур</th>
                <th class="l">Данные в снимке</th>
                <th>Размер</th>
                <th class="l">Хранение</th>
                <th class="l">Действия</th>
              </tr>
            </thead>
            <tbody>
              ${allBackups.length ? allBackups.map((b) => {
                const tr = TRIGGER_LABELS[b.triggerType] || { txt: b.triggerType, cls: "stb-b-src" };
                const cnt = b.counts || {};
                const storeBadge = b.storedInPg && b.storedOnDisk
                  ? "PG + диск"
                  : b.storedInPg
                    ? "PostgreSQL"
                    : "Диск";
                return `
                  <tr>
                    <td class="l" style="white-space:nowrap">${fmtTime(b.createdAt)}<br><span class="small muted">v${e(b.appVersion || "?")} · ${e(b.season || "")}</span></td>
                    <td class="l"><span class="stb-badge ${tr.cls}">${e(tr.txt)}</span></td>
                    <td class="l" style="white-space:normal;min-width:180px">${e(b.reason || b.id)}</td>
                    <td class="l small" style="white-space:nowrap">Клубы: <b>${cnt.teams || 0}</b> · Игроки: <b>${cnt.players || 0}</b><br>Матчи: <b>${cnt.doneFixtures || 0}/${cnt.fixtures || 0}</b>${b.includesMatches ? ` (+${cnt.matchesCount || 0} протоколов)` : ""}</td>
                    <td style="white-space:nowrap"><b>${fmtSize(b.sizeBytes)}</b></td>
                    <td class="l small" style="white-space:nowrap">${storeBadge}</td>
                    <td class="l" style="white-space:nowrap">
                      <div class="row" style="gap:6px">
                        <button type="button" class="btn alt sm" data-bak-dl="${e(b.id)}" title="Скачать архив .json.gz">⬇️</button>
                        <button type="button" class="btn alt sm" data-bak-restore="${e(b.id)}" title="Восстановить базу из этого бэкапа">⏪ Откатить</button>
                        <button type="button" class="btn alt sm" data-bak-del="${e(b.id)}" title="Удалить бэкап" style="color:#b91c1c">🗑</button>
                      </div>
                    </td>
                  </tr>
                `;
              }).join("") : `<tr><td colspan="7" class="empty">Бэкапов пока нет — нажмите «Создать снимок сейчас» или запустите тур.</td></tr>`}
            </tbody>
          </table>
        </div>
      </div>
    `;
  } else {
    bodyHtml = `
      <div class="panel">
        <h3 style="margin:0 0 8px">🔔 Уведомления администратору в Telegram</h3>
        <p class="small muted" style="margin:0 0 12px">
          Как только у кого-то из игроков зависнет вход (по коду или через Telegram), не загрузится интерфейс или упадёт генерация матча — бот мгновенно пришлёт алерт в личку указанным администраторам (с защитой от спама дублями).
        </p>
        <div class="row" style="gap:12px;flex-wrap:wrap;margin-bottom:10px">
          <div style="flex:1;min-width:260px">
            <label>Telegram ID администраторов (через запятую или с новой строки)</label>
            <textarea id="stb_alert_chats" rows="3" placeholder="Например: 123456789 (узнать ID можно в разделе Рассылка или через @userinfobot)">${e(st.alertChatIds || "")}</textarea>
            <div class="small muted" style="margin-top:4px">Отправка идёт через токен бота (${deliv.hasToken ? "🟢 токен задан" : "🔴 токен не настроен в Настройках"}). Не забудьте нажать <code>/start</code> в боте.</div>
          </div>
          <div style="flex:1;min-width:220px">
            <label>Быстро добавить из списка участников</label>
            <div class="row" style="gap:6px">
              <select id="stb_pick_tg" style="flex:1">
                <option value="">Выберите пользователя Telegram…</option>
                ${tgRecs.map((u) => `<option value="${e(u.tgId)}">${e(u.displayName)}${u.username ? ` (@${e(u.username)})` : ""}${u.teamName ? ` · ${e(u.teamName)}` : ""} [${e(u.tgId)}]</option>`).join("")}
              </select>
              <button type="button" class="btn alt sm" id="stb_add_tg_btn">+ Добавить</button>
            </div>
            <label style="margin-top:10px"><input type="checkbox" id="stb_alerts_enabled" ${st.alertsEnabled !== false ? "checked" : ""} style="width:auto"> Отправлять алерты об ошибках в Telegram</label>
            <label style="margin-top:6px"><input type="checkbox" id="stb_fallback_ch" ${st.fallbackToChannel ? "checked" : ""} style="width:auto"> Если ID не задан — слать в основной канал (не рекомендуется для публичного канала)</label>
          </div>
        </div>
        <div class="row" style="gap:12px;flex-wrap:wrap;margin-bottom:14px">
          <div style="flex:1;min-width:180px">
            <label>Минимальный уровень для Telegram</label>
            <select id="stb_min_sev">
              <option value="critical" ${st.minSeverity === "critical" ? "selected" : ""}>🚨 Только критические (вход, генерация, БД)</option>
              <option value="error" ${st.minSeverity === "error" || !st.minSeverity ? "selected" : ""}>⚠️ Ошибки и критические (рекомендуется)</option>
              <option value="warn" ${st.minSeverity === "warn" ? "selected" : ""}>🟡 Все, включая предупреждения</option>
            </select>
          </div>
          <div style="flex:1;min-width:160px">
            <label>Анти-спам кулдаун на дубли (сек)</label>
            <input id="stb_cooldown" type="number" min="30" max="86400" value="${Number(st.cooldownSec || 300)}">
          </div>
          <div style="flex:1;min-width:160px">
            <label>Порог зависания API/входа (мс)</label>
            <input id="stb_hang_ms" type="number" min="3000" max="60000" step="500" value="${Number(st.hangThresholdMs || 8000)}">
          </div>
        </div>
        <hr style="border:0;border-top:1px solid var(--line);margin:14px 0">
        <h3 style="margin:0 0 8px">💾 Политика автобэкапов</h3>
        <div class="row" style="gap:12px;flex-wrap:wrap;align-items:center;margin-bottom:12px">
          <label style="margin:0"><input type="checkbox" id="stb_auto_tour" ${st.autoBackupPreTour !== false ? "checked" : ""} style="width:auto"> Автобэкап перед каждым туром</label>
          <label style="margin:0"><input type="checkbox" id="stb_auto_upd" ${st.autoBackupPreUpdate !== false ? "checked" : ""} style="width:auto"> Автобэкап перед крупными обновлениями и импортом</label>
          <div style="display:inline-flex;align-items:center;gap:6px">
            <span class="small">Хранить автобэкапов:</span>
            <input id="stb_max_bak" type="number" min="5" max="100" value="${Number(st.maxBackupsKeep || 30)}" style="width:84px">
          </div>
        </div>
        <div class="row" style="gap:8px;flex-wrap:wrap">
          <button type="button" class="btn" id="stb_save_cfg">💾 Сохранить настройки стабильности</button>
          <button type="button" class="btn alt" id="stb_test_alert">📨 Отправить тестовый алерт в Telegram</button>
        </div>
      </div>
    `;
  }

  ab.innerHTML = kpiHtml + subtabsHtml + bodyHtml;

  ab.querySelectorAll("[data-stb-tab]").forEach((btn) => {
    (btn as HTMLButtonElement).onclick = () => {
      subTab = (btn as HTMLElement).dataset.stbTab as any;
      void renderAdminStabilityTab(ab, _ov, re, helpers);
    };
  });

  const refreshBtn = ab.querySelector("#stb_refresh_btn") as HTMLButtonElement | null;
  if (refreshBtn) refreshBtn.onclick = () => void renderAdminStabilityTab(ab, _ov, re, helpers);

  if (subTab === "incidents") {
    const fSt = ab.querySelector("#stb_filt_status") as HTMLSelectElement | null;
    const fSrc = ab.querySelector("#stb_filt_source") as HTMLSelectElement | null;
    if (fSt) fSt.onchange = () => { filterStatus = fSt.value as any; void renderAdminStabilityTab(ab, _ov, re, helpers); };
    if (fSrc) fSrc.onchange = () => { filterSource = fSrc.value as any; void renderAdminStabilityTab(ab, _ov, re, helpers); };

    ab.querySelectorAll("[data-inc-act]").forEach((btn) => {
      (btn as HTMLButtonElement).onclick = async () => {
        const id = (btn as HTMLElement).dataset.incId;
        const status = (btn as HTMLElement).dataset.incAct;
        await act(() => api("/admin/stability/incident/status", { id, status }), "Статус обновлён");
        re();
      };
    });

    const clrRes = ab.querySelector("#stb_clear_resolved") as HTMLButtonElement | null;
    if (clrRes) clrRes.onclick = async () => {
      await act(() => api("/admin/stability/incidents/clear", { scope: "resolved" }), "Решённые инциденты удалены");
      re();
    };
    const clrAll = ab.querySelector("#stb_clear_all") as HTMLButtonElement | null;
    if (clrAll) clrAll.onclick = async () => {
      if (!confirm("Очистить весь журнал инцидентов?")) return;
      await act(() => api("/admin/stability/incidents/clear", { scope: "all" }), "Журнал очищен");
      re();
    };
  } else if (subTab === "backups") {
    const createBtn = ab.querySelector("#stb_create_bak") as HTMLButtonElement | null;
    if (createBtn) createBtn.onclick = async () => {
      createBtn.disabled = true;
      const reason = ((ab.querySelector("#stb_bak_reason") as HTMLInputElement)?.value || "").trim() || "Ручной снимок администратора";
      const includeMatches = !!(ab.querySelector("#stb_bak_matches") as HTMLInputElement)?.checked;
      await act(() => api("/admin/stability/backups/create", { reason, includeMatches }), "Бэкап создан");
      void renderAdminStabilityTab(ab, _ov, re, helpers);
    };

    ab.querySelectorAll("[data-bak-dl]").forEach((btn) => {
      (btn as HTMLButtonElement).onclick = async () => {
        const id = (btn as HTMLElement).dataset.bakDl || "";
        try {
          const hdrs: Record<string, string> = {};
          const tok = getToken();
          const code = getCode();
          if (tok) hdrs["x-token"] = tok;
          if (code) hdrs["x-code"] = code;
          const resp = await fetch(`/api/admin/stability/backups/${encodeURIComponent(id)}/download`, { headers: hdrs });
          if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
          const blob = await resp.blob();
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = url;
          a.download = `${id}.json.gz`;
          document.body.appendChild(a);
          a.click();
          a.remove();
          setTimeout(() => URL.revokeObjectURL(url), 5000);
        } catch (err: any) {
          toast(err?.message || "Ошибка скачивания", true);
        }
      };
    });

    ab.querySelectorAll("[data-bak-restore]").forEach((btn) => {
      (btn as HTMLButtonElement).onclick = async () => {
        const id = (btn as HTMLElement).dataset.bakRestore || "";
        if (!confirm(`Восстановить всю базу из снимка ${id}?\nПеред откатом система автоматически сохранит страховочную копию текущего состояния.`)) return;
        const r = await act(() => api(`/admin/stability/backups/${encodeURIComponent(id)}/restore`, {}), "База восстановлена из бэкапа");
        if (r?.ok) re();
      };
    });

    ab.querySelectorAll("[data-bak-del]").forEach((btn) => {
      (btn as HTMLButtonElement).onclick = async () => {
        const id = (btn as HTMLElement).dataset.bakDel || "";
        if (!confirm(`Удалить бэкап ${id}?`)) return;
        const hdrs: Record<string, string> = {};
        const tok = getToken();
        const code = getCode();
        if (tok) hdrs["x-token"] = tok;
        if (code) hdrs["x-code"] = code;
        try {
          const resp = await fetch(`/api/admin/stability/backups/${encodeURIComponent(id)}`, { method: "DELETE", headers: hdrs });
          const j = await resp.json().catch(() => ({}));
          if (!resp.ok || !j.ok) throw new Error(j.error || `HTTP ${resp.status}`);
          toast("Бэкап удалён");
          void renderAdminStabilityTab(ab, _ov, re, helpers);
        } catch (err: any) {
          toast(err?.message || "Ошибка удаления", true);
        }
      };
    });
  } else {
    const addTgBtn = ab.querySelector("#stb_add_tg_btn") as HTMLButtonElement | null;
    if (addTgBtn) addTgBtn.onclick = () => {
      const sel = ab.querySelector("#stb_pick_tg") as HTMLSelectElement | null;
      const ta = ab.querySelector("#stb_alert_chats") as HTMLTextAreaElement | null;
      const val = sel?.value?.trim();
      if (!val || !ta) return;
      const existing = ta.value.split(/[\n,;\s]+/).map((x) => x.trim()).filter(Boolean);
      if (!existing.includes(val)) {
        ta.value = existing.length ? `${ta.value.trim()}\n${val}` : val;
      }
    };

    const saveCfg = ab.querySelector("#stb_save_cfg") as HTMLButtonElement | null;
    if (saveCfg) saveCfg.onclick = async () => {
      await act(() => api("/admin/stability/settings", {
        alertChatIds: (ab.querySelector("#stb_alert_chats") as HTMLTextAreaElement)?.value || "",
        alertsEnabled: !!(ab.querySelector("#stb_alerts_enabled") as HTMLInputElement)?.checked,
        fallbackToChannel: !!(ab.querySelector("#stb_fallback_ch") as HTMLInputElement)?.checked,
        minSeverity: (ab.querySelector("#stb_min_sev") as HTMLSelectElement)?.value || "error",
        cooldownSec: Number((ab.querySelector("#stb_cooldown") as HTMLInputElement)?.value || 300),
        hangThresholdMs: Number((ab.querySelector("#stb_hang_ms") as HTMLInputElement)?.value || 8000),
        autoBackupPreTour: !!(ab.querySelector("#stb_auto_tour") as HTMLInputElement)?.checked,
        autoBackupPreUpdate: !!(ab.querySelector("#stb_auto_upd") as HTMLInputElement)?.checked,
        maxBackupsKeep: Number((ab.querySelector("#stb_max_bak") as HTMLInputElement)?.value || 30),
      }), "Настройки стабильности сохранены");
      void renderAdminStabilityTab(ab, _ov, re, helpers);
    };

    const testAlert = ab.querySelector("#stb_test_alert") as HTMLButtonElement | null;
    if (testAlert) testAlert.onclick = async () => {
      const alertChatIds = (ab.querySelector("#stb_alert_chats") as HTMLTextAreaElement)?.value || "";
      await act(() => api("/admin/stability/test-alert", { alertChatIds }), "Тестовый алерт отправлен в Telegram");
    };
  }
}

if (typeof window !== "undefined") {
  window.__RPL_STABILITY__ = {
    reportError,
    renderAdminStabilityTab,
  };
}
