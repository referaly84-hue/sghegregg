/* База стадионов, паспорта арен, каталог стадионов и администрирование (#/stadiums) */

export {};

declare global {
  interface Window {
    __RPL_STADIUMS__?: {
      openStadiumModal: (idOrTeamOrName: string, fallbackTeam?: any) => Promise<void>;
      renderStadiumsPage: (appEl: HTMLElement, stadiumIdParam?: string) => Promise<void>;
      renderAdminStadiumsTab: (ab: HTMLElement, ov: any, onRefreshAdmin: () => void) => Promise<void>;
      openAdminStadiumEditorModal: (stadiumOrNull: any, allTeams: any[], onSaved?: () => void, prefillTeam?: any) => void;
      openStadiumPhotoPickerModal: (opts: {
        overwrite?: boolean;
        stadiumIds?: string[];
        onSaved?: () => void;
      }) => Promise<void>;
    };
  }
}

const PITCH_TYPES = ["Гибридный", "Натуральный", "Искусственный"];
const ROOF_TYPES = ["Раздвижная крыша", "Козырёк над трибунами", "Частичный навес", "Открытый"];
const STADIUM_CATEGORIES = [
  "УЕФА 4* / Категория 1",
  "Категория 1",
  "Категория 2",
  "Категория 3",
  "Медиа-арена",
];

interface StadiumCatalogState {
  q: string;
  comp: string;
  pitch: string;
  roof: string;
  sort: "cap_desc" | "cap_asc" | "name" | "city" | "clubs";
  view: "cards" | "table";
}

const STAD_UI: StadiumCatalogState = {
  q: "",
  comp: "",
  pitch: "",
  roof: "",
  sort: "cap_desc",
  view: "cards",
};

interface AdminStadiumState {
  q: string;
  comp: string;
  pitch: string;
}

const ADM_STAD_UI: AdminStadiumState = {
  q: "",
  comp: "",
  pitch: "",
};

function getApp() {
  return (window as any).__RPL_APP__;
}

function esc(v: any): string {
  return String(v ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function fmtNum(n: any): string {
  const num = Number(n);
  if (!Number.isFinite(num) || num <= 0) return "—";
  return Math.round(num).toLocaleString("ru-RU");
}

function pitchBadgeStyle(pitch: string): string {
  if (pitch === "Гибридный") return "background:#ecfdf5;color:#065f46;border-color:#6ee7b7";
  if (pitch === "Натуральный") return "background:#f0fdf4;color:#166534;border-color:#86efac";
  return "background:#eff6ff;color:#1d4ed8;border-color:#93c5fd";
}

function roofShortIcon(roof: string): string {
  if (roof === "Раздвижная крыша") return "🏛️ Раздвижная крыша";
  if (roof === "Козырёк над трибунами") return "⛱️ Козырёк";
  if (roof === "Частичный навес") return "⛺ Част. навес";
  return "☀️ Открытый";
}

function ensureStadiumsStyles() {
  if (typeof document === "undefined") return;
  let st = document.getElementById("rpl_stadiums_styles") as HTMLStyleElement | null;
  if (!st) {
    st = document.createElement("style");
    st.id = "rpl_stadiums_styles";
    document.head.appendChild(st);
  }
  st.textContent = `
    .stad-wrap{display:flex;flex-direction:column;gap:16px;font-variant-numeric:tabular-nums}
    .stad-hero{
      background:linear-gradient(135deg,#0d2f21 0%,#144530 60%,#103827 100%);
      color:#fff;
      border-radius:14px;
      padding:20px 22px;
      border:1px solid #1e5b40;
      display:flex;
      flex-wrap:wrap;
      align-items:center;
      justify-content:space-between;
      gap:16px;
      box-shadow:0 8px 24px rgba(13,47,33,0.12);
    }
    .stad-eyebrow{font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#a7d7b8;margin-bottom:4px}
    .stad-title{font:800 clamp(18px,2.2vw,23px)/1.2 Unbounded,sans-serif;margin:0 0 6px;color:#fff}
    .stad-sub{font-size:13px;color:#d6e8dc;max-width:60ch;line-height:1.45}
    .stad-kpis{display:flex;gap:10px;flex-wrap:wrap}
    .stad-kpi{
      background:rgba(255,255,255,0.08);
      border:1px solid rgba(255,255,255,0.16);
      border-radius:10px;
      padding:10px 14px;
      min-width:118px;
    }
    .stad-kpi-lbl{font-size:11px;color:#bdd8c6}
    .stad-kpi-val{font:800 16px/1.2 Unbounded,sans-serif;color:#f0c419;margin-top:3px}

    .stad-filters{
      display:grid;
      grid-template-columns:2fr repeat(4,minmax(130px,1fr)) auto;
      gap:8px;
      align-items:center;
    }
    @media(max-width:960px){.stad-filters{grid-template-columns:repeat(2,minmax(0,1fr))}}
    @media(max-width:520px){.stad-filters{grid-template-columns:1fr}}

    .stad-cards{
      display:grid;
      grid-template-columns:repeat(auto-fill,minmax(min(100%,285px),1fr));
      gap:12px;
    }
    .stad-card{
      background:var(--panel);
      border:1px solid var(--line);
      border-radius:12px;
      padding:0;
      overflow:hidden;
      display:flex;
      flex-direction:column;
      cursor:pointer;
      transition:border-color .15s,box-shadow .15s,transform .12s;
      text-align:left;
    }
    .stad-card:hover{
      border-color:var(--green);
      box-shadow:0 6px 18px rgba(13,47,33,0.09);
      transform:translateY(-1px);
    }
    .stad-card-media{
      position:relative;
      width:100%;
      aspect-ratio:16 / 9;
      background:linear-gradient(135deg,#0d2f21 0%,#154731 60%,#0f3625 100%);
      overflow:hidden;
      border-bottom:1px solid var(--line);
      flex-shrink:0;
    }
    .stad-card-media img{
      width:100%;
      height:100%;
      object-fit:cover;
      display:block;
      transition:transform .28s ease;
    }
    .stad-card:hover .stad-card-media img{transform:scale(1.03)}
    .stad-card-media-empty{
      width:100%;
      height:100%;
      display:flex;
      flex-direction:column;
      align-items:center;
      justify-content:center;
      gap:4px;
      color:rgba(255,255,255,0.58);
      font-size:12px;
      font-weight:600;
      letter-spacing:.02em;
      background:
        radial-gradient(ellipse at center,rgba(255,255,255,0.07) 0%,transparent 65%),
        linear-gradient(135deg,#0d2f21 0%,#164630 100%);
    }
    .stad-card-body{
      padding:13px 15px 14px;
      display:flex;
      flex-direction:column;
      gap:10px;
      flex:1;
    }
    .stad-card-head{display:flex;align-items:flex-start;justify-content:space-between;gap:10px}
    .stad-card-name{font:700 15px/1.25 Onest,sans-serif;color:var(--deep);margin:0}
    .stad-card-city{font-size:12.5px;color:var(--muted);margin-top:2px}
    .stad-cap-pill{
      background:#0d2f21;
      color:#f0c419;
      font:800 13px/1 Unbounded,sans-serif;
      padding:6px 9px;
      border-radius:8px;
      white-space:nowrap;
      flex-shrink:0;
    }
    .stad-card-specs{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
    .stad-clubs-row{
      display:flex;
      flex-wrap:wrap;
      gap:6px;
      align-items:center;
      padding-top:8px;
      margin-top:auto;
      border-top:1px dashed var(--line);
    }
    .stad-club-chip{
      display:inline-flex;
      align-items:center;
      gap:5px;
      padding:3px 7px;
      background:var(--soft);
      border:1px solid var(--line);
      border-radius:6px;
      font-size:12px;
      font-weight:600;
      color:var(--ink);
    }
    .stad-club-chip img{width:16px;height:16px;object-fit:contain;flex-shrink:0}
    .stad-tbl-thumb{
      width:52px;height:34px;border-radius:6px;object-fit:cover;flex-shrink:0;
      border:1px solid var(--line);background:#0d2f21;display:block;
    }
    .stad-tbl-thumb-empty{
      width:52px;height:34px;border-radius:6px;flex-shrink:0;
      border:1px solid var(--line);background:#eef4f0;color:#64748b;
      display:flex;align-items:center;justify-content:center;font-size:14px;
    }

    .stad-pass-banner{
      background:linear-gradient(135deg,#0d2f21 0%,#184a34 65%,#113a28 100%);
      color:#fff;
      border-radius:12px;
      padding:18px 20px;
      margin-bottom:14px;
      display:flex;
      flex-wrap:wrap;
      justify-content:space-between;
      align-items:flex-start;
      gap:12px;
    }
    .stad-pass-photo{
      width:100%;
      aspect-ratio:16 / 8;
      max-height:290px;
      border-radius:12px;
      overflow:hidden;
      border:1px solid var(--line);
      background:#0d2f21;
      margin-bottom:14px;
    }
    .stad-pass-photo img{
      width:100%;
      height:100%;
      object-fit:cover;
      display:block;
    }
    .stad-pass-title{font:800 clamp(17px,2.2vw,21px)/1.2 Unbounded,sans-serif;color:#fff;margin:4px 0}
    .stad-pass-grid{
      display:grid;
      grid-template-columns:repeat(auto-fill,minmax(min(100%,140px),1fr));
      gap:8px;
      margin-bottom:14px;
    }
    .stad-pass-stat{
      background:var(--soft);
      border:1px solid var(--line);
      border-radius:9px;
      padding:9px 11px;
    }
    .stad-pass-stat-lbl{font-size:11px;color:var(--muted);font-weight:600}
    .stad-pass-stat-val{font:700 14px/1.3 Onest,sans-serif;color:var(--deep);margin-top:2px}
    .stad-team-pick-list{
      max-height:210px;
      overflow:auto;
      border:1px solid var(--line);
      border-radius:8px;
      padding:6px;
      background:#fff;
      display:grid;
      grid-template-columns:repeat(auto-fill,minmax(min(100%,210px),1fr));
      gap:4px;
    }
    .stad-team-pick-item{
      display:flex;
      align-items:center;
      gap:6px;
      padding:4px 6px;
      border-radius:6px;
      font-size:12.5px;
      cursor:pointer;
      margin:0;
      font-weight:500;
    }
    .stad-team-pick-item:hover{background:var(--soft)}
    .stad-team-pick-item input{width:auto;margin:0;flex-shrink:0}
    .stad-link-chip{
      cursor:pointer !important;
      transition:border-color .15s,background .15s;
    }
    .stad-link-chip:hover{
      border-color:var(--green) !important;
      background:#e5f2ea !important;
    }
    @media(max-width:768px){
      .stad-hero{padding:14px 14px;gap:12px}
      .stad-kpis{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));width:100%}
      .stad-kpi{min-width:0;padding:9px 11px}
      .stad-pass-banner{padding:14px 14px}
      .stad-pass-photo{max-height:220px}
    }
  `;
}

function renderTeamChipHtml(t: any): string {
  return `<span class="stad-club-chip">
    ${t.logo ? `<img src="${esc(t.logo)}" alt="" onerror="this.style.display='none'">` : ""}
    <span>${esc(t.name)}</span>
  </span>`;
}

function formatFxDateShort(f: any): string {
  const d = String(f?.gameDate || f?.date || "").trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return d || "—";
  const [y, m, day] = d.split("-");
  return `${day}.${m}.${y.slice(2)}`;
}

async function openStadiumModal(idOrTeamOrName: string, fallbackTeam?: any) {
  ensureStadiumsStyles();
  const app = getApp();
  if (!app) return;
  const { api, modal, toast, S } = app;
  const key = String(idOrTeamOrName || "").trim();
  if (!key) return;

  const stInfoFb = fallbackTeam?.stadiumInfo || null;
  const isAdmin = S?.me?.role === "admin";

  const m = modal(
    `<div style="max-width:780px">
      <div class="row sp" style="margin-bottom:10px">
        <span class="muted small">🏟️ Паспорт стадиона</span>
        <button type="button" class="btn alt sm" id="stad_m_close">✕ Закрыть</button>
      </div>
      <div id="stad_m_body">
        ${stInfoFb ? `
          <div class="stad-pass-banner">
            <div>
              <div style="font-size:12px;color:#bdd8c6">${esc(stInfoFb.city || fallbackTeam?.city || "")}</div>
              <h2 class="stad-pass-title">${esc(stInfoFb.name || fallbackTeam?.stadium || "Стадион")}</h2>
            </div>
            <div class="stad-cap-pill">${stInfoFb.capacity ? fmtNum(stInfoFb.capacity) + " мест" : "—"}</div>
          </div>
          <div class="empty">Загрузка полного паспорта и матчей арены…</div>
        ` : `<div class="empty">Загрузка паспорта стадиона…</div>`}
      </div>
    </div>`,
    (mEl: HTMLElement) => {
      const btn = mEl.querySelector("#stad_m_close") as HTMLElement | null;
      if (btn) btn.onclick = () => mEl.remove();
    }
  );

  try {
    const data = await api(`/stadiums/${encodeURIComponent(key)}`);
    if (!m.isConnected) return;
    const st = data.stadium;
    const teams: any[] = data.teams || [];
    const upcoming: any[] = data.upcomingMatches || [];
    const recent: any[] = data.recentMatches || [];
    const stats = data.stats || { totalMatches: 0, avgGoals: 0, homeWins: 0, draws: 0, awayWins: 0 };
    const climate = data.climate;

    const body = m.querySelector("#stad_m_body") as HTMLElement | null;
    if (!body) return;

    const yearText = st.opened
      ? `${st.opened}${st.renovated ? ` (рек. ${st.renovated})` : ""}`
      : (st.renovated ? `рек. ${st.renovated}` : "—");

    body.innerHTML = `
      <div class="stad-pass-banner">
        <div style="flex:1;min-width:220px">
          <div class="row" style="gap:6px;margin-bottom:4px;flex-wrap:wrap">
            <span class="tag sm" style="background:rgba(255,255,255,0.14);color:#fff;border-color:rgba(255,255,255,0.25)">📍 ${esc(st.city)}${st.country && st.country !== "Россия" ? `, ${esc(st.country)}` : ""}</span>
            <span class="tag sm" style="background:rgba(240,196,25,0.2);color:#fde68a;border-color:rgba(240,196,25,0.4)">${esc(st.category || "Категория 2")}</span>
          </div>
          <h2 class="stad-pass-title">${esc(st.name)}</h2>
          ${st.address ? `<div style="font-size:12.5px;color:#d6e8dc;margin-top:4px">🏛️ ${esc(st.address)}</div>` : ""}
        </div>
        <div style="display:flex;flex-direction:column;align-items:flex-end;gap:8px">
          <div class="stad-cap-pill">${st.capacity ? `${fmtNum(st.capacity)} мест` : "Вместимость не указана"}</div>
          ${isAdmin ? `<button type="button" class="btn sm" id="stad_pass_edit" style="background:#f0c419;color:#0d2f21;font-weight:700">✏️ Редактировать арену</button>` : ""}
        </div>
      </div>

      ${st.photo ? `
        <div class="stad-pass-photo">
          <img src="${esc(st.photo)}" alt="${esc(st.name)}" referrerpolicy="no-referrer" onerror="if(this.parentElement)this.parentElement.remove()">
        </div>
      ` : ""}

      <div class="stad-pass-grid">
        <div class="stad-pass-stat">
          <div class="stad-pass-stat-lbl">Вместимость</div>
          <div class="stad-pass-stat-val">${st.capacity ? `${fmtNum(st.capacity)} зрит.` : "—"}</div>
        </div>
        <div class="stad-pass-stat">
          <div class="stad-pass-stat-lbl">Открытие / рек.</div>
          <div class="stad-pass-stat-val">${esc(yearText)}</div>
        </div>
        <div class="stad-pass-stat">
          <div class="stad-pass-stat-lbl">Газон</div>
          <div class="stad-pass-stat-val"><span class="tag sm" style="${pitchBadgeStyle(st.pitchType)}">${esc(st.pitchType)}</span></div>
        </div>
        <div class="stad-pass-stat">
          <div class="stad-pass-stat-lbl">Подогрев поля</div>
          <div class="stad-pass-stat-val">${st.heating ? "✅ Есть" : "❌ Нет"}</div>
        </div>
        <div class="stad-pass-stat">
          <div class="stad-pass-stat-lbl">Крыша / трибуны</div>
          <div class="stad-pass-stat-val">${esc(roofShortIcon(st.roof || ""))}</div>
        </div>
        <div class="stad-pass-stat">
          <div class="stad-pass-stat-lbl">Освещение</div>
          <div class="stad-pass-stat-val">${st.lightsLux ? `${fmtNum(st.lightsLux)} лк` : "—"}</div>
        </div>
        <div class="stad-pass-stat">
          <div class="stad-pass-stat-lbl">Рекорд посещаемости</div>
          <div class="stad-pass-stat-val">${st.recordAttendance ? `${fmtNum(st.recordAttendance)}` : "—"}</div>
        </div>
        <div class="stad-pass-stat">
          <div class="stad-pass-stat-lbl">Координаты</div>
          <div class="stad-pass-stat-val">${st.lat != null && st.lon != null ? `${Number(st.lat).toFixed(2)}, ${Number(st.lon).toFixed(2)}` : "—"}</div>
        </div>
      </div>

      ${st.description ? `
        <div style="background:#f8faf9;border:1px solid var(--line);border-radius:10px;padding:11px 14px;margin-bottom:14px;font-size:13.5px;line-height:1.5;color:var(--ink)">
          ${esc(st.description)}
          ${climate?.region ? `<div class="small muted" style="margin-top:6px">🌤️ Климатическая зона: <b>${esc(climate.region)}</b>${climate.elevationM ? ` · Высота над уровнем моря ~${climate.elevationM} м` : ""}</div>` : ""}
        </div>
      ` : ""}

      <div style="margin-bottom:14px">
        <h3 style="margin:0 0 8px">🏠 Домашние клубы (${teams.length})</h3>
        ${teams.length ? `
          <div class="row" style="gap:8px;flex-wrap:wrap">
            ${teams.map((t: any) => `
              <a href="#/team/${esc(t.id)}" data-stad-nav class="stad-club-chip stad-link-chip" style="padding:6px 10px;text-decoration:none">
                ${t.logo ? `<img src="${esc(t.logo)}" alt="" style="width:20px;height:20px" onerror="this.style.display='none'">` : ""}
                <span><b>${esc(t.name)}</b> <span class="muted">(${esc(t.compName || t.comp)})</span></span>
              </a>
            `).join("")}
          </div>
        ` : `<div class="muted small">За ареной пока не закреплены клубы (нейтральная / резервная площадка).</div>`}
      </div>

      ${stats.totalMatches > 0 ? `
        <div style="background:var(--soft);border:1px solid var(--line);border-radius:10px;padding:10px 14px;margin-bottom:14px;display:flex;flex-wrap:wrap;gap:14px;align-items:center;font-size:13px">
          <span>📊 <b>Статистика матчей на арене:</b></span>
          <span>Игр: <b>${stats.totalMatches}</b></span>
          <span>Сред. голов: <b>${stats.avgGoals}</b></span>
          <span>Победы хозяев: <b style="color:#15803d">${stats.homeWins}</b> · Ничьи: <b>${stats.draws}</b> · Победы гостей: <b style="color:#b91c1c">${stats.awayWins}</b></span>
        </div>
      ` : ""}

      ${upcoming.length ? `
        <div style="margin-bottom:14px">
          <h3 style="margin:0 0 6px">📅 Ближайшие матчи на арене (${upcoming.length})</h3>
          <div class="wrap">
            <table style="font-size:12.5px">
              <thead><tr><th class="l">Дата</th><th class="l">Турнир</th><th class="l">Матч</th><th class="l">Время</th></tr></thead>
              <tbody>
                ${upcoming.map((f: any) => `
                  <tr>
                    <td class="l">${esc(formatFxDateShort(f))}</td>
                    <td class="l"><span class="tag sm">${esc(app.compName ? app.compName(f.comp) : f.comp)}</span></td>
                    <td class="l"><a href="#/match/${esc(f.id)}" data-stad-nav><b>${esc(f.homeName)}</b> — <b>${esc(f.awayName)}</b></a></td>
                    <td class="l">${esc(f.gameTime || f.time || "—")}${f.status === "live" ? ` <span class="tag live sm">LIVE ${f.hg ?? 0}:${f.ag ?? 0}</span>` : ""}</td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        </div>
      ` : ""}

      ${recent.length ? `
        <div>
          <h3 style="margin:0 0 6px">🏁 Последние сыгранные матчи (${recent.length})</h3>
          <div class="wrap">
            <table style="font-size:12.5px">
              <thead><tr><th class="l">Дата</th><th class="l">Турнир</th><th class="l">Матч</th><th>Счёт</th><th>Зрители</th></tr></thead>
              <tbody>
                ${recent.map((f: any) => {
                  const att = f.attendance;
                  const attStr = att && Number(att.total || 0) > 0
                    ? `<b>${fmtNum(att.total)}</b>${att.fillPct ? ` <span class="muted">(${att.fillPct}%)</span>` : ""}${Number(att.awayFans || 0) > 0 ? `<div class="muted" style="font-size:11px">гост.: ${fmtNum(att.awayFans)}</div>` : ""}`
                    : `<span class="muted">—</span>`;
                  return `
                  <tr>
                    <td class="l">${esc(formatFxDateShort(f))}</td>
                    <td class="l"><span class="tag sm">${esc(app.compName ? app.compName(f.comp) : f.comp)}</span></td>
                    <td class="l"><a href="#/match/${esc(f.id)}" data-stad-nav>${esc(f.homeName)} — ${esc(f.awayName)}</a></td>
                    <td><b><a href="#/match/${esc(f.id)}" data-stad-nav>${f.hg ?? 0}:${f.ag ?? 0}</a></b></td>
                    <td style="white-space:nowrap">${attStr}</td>
                  </tr>`;
                }).join("")}
              </tbody>
            </table>
          </div>
        </div>
      ` : ""}
    `;

    body.querySelectorAll("[data-stad-nav]").forEach((el) => {
      el.addEventListener("click", () => m.remove());
    });

    const editBtn = body.querySelector("#stad_pass_edit") as HTMLElement | null;
    if (editBtn) {
      editBtn.onclick = () => {
        const allTeams = (S?.st?.teams || []).length ? S.st.teams : teams;
        openAdminStadiumEditorModal(st, allTeams, () => {
          m.remove();
          openStadiumModal(st.id);
        });
      };
    }
  } catch (err: any) {
    toast(err?.message || "Не удалось загрузить паспорт стадиона", true);
    const body = m.querySelector("#stad_m_body") as HTMLElement | null;
    if (body) body.innerHTML = `<div class="warn">${esc(err?.message || "Стадион не найден")}</div>`;
  }
}

function openAdminStadiumEditorModal(stadiumOrNull: any, allTeams: any[], onSaved?: () => void, prefillTeam?: any) {
  ensureStadiumsStyles();
  const app = getApp();
  if (!app) return;
  const { api, act, toast, modal, compName } = app;
  const st = stadiumOrNull;
  const isNew = !st;

  const initialTeams = new Set<string>(
    Array.isArray(st?.teamIds)
      ? st.teamIds
      : (prefillTeam?.id ? [prefillTeam.id] : [])
  );
  let teamFilterQ = "";

  const sortedTeams = [...(allTeams || [])].sort((a, b) => {
    const aSel = initialTeams.has(a.id) ? 0 : 1;
    const bSel = initialTeams.has(b.id) ? 0 : 1;
    if (aSel !== bSel) return aSel - bSel;
    return String(a.name || "").localeCompare(String(b.name || ""), "ru");
  });

  modal(
    `<div style="max-width:740px">
      <div class="row sp" style="margin-bottom:10px">
        <h3 style="margin:0">${isNew ? "🏟️ Новый стадион" : `🏟️ Стадион: ${esc(st.name)}`}</h3>
        <button type="button" class="btn alt sm" id="se_close">✕ Закрыть</button>
      </div>
      <div class="row" style="gap:10px;flex-wrap:wrap">
        <div style="flex:2;min-width:210px">
          <label>Название стадиона *</label>
          <input id="se_name" value="${esc(st?.name || prefillTeam?.stadium || "")}" placeholder="Например: Газпром Арена">
        </div>
        <div style="flex:1.2;min-width:160px">
          <label>Город *</label>
          <input id="se_city" value="${esc(st?.city || prefillTeam?.city || "")}" placeholder="Санкт-Петербург">
        </div>
        <div style="flex:1;min-width:130px">
          <label>Страна</label>
          <input id="se_country" value="${esc(st?.country || prefillTeam?.country || "Россия")}" placeholder="Россия">
        </div>
      </div>

      <div class="row" style="gap:10px;flex-wrap:wrap">
        <div style="flex:1;min-width:130px">
          <label>Вместимость</label>
          <input id="se_cap" type="number" min="0" value="${esc(st?.capacity ?? "")}" placeholder="25000">
        </div>
        <div style="flex:1;min-width:130px">
          <label>Рекорд посещаемости</label>
          <input id="se_rec" type="number" min="0" value="${esc(st?.recordAttendance ?? "")}" placeholder="—">
        </div>
        <div style="flex:1;min-width:110px">
          <label>Год открытия</label>
          <input id="se_opened" type="number" min="1850" max="2040" value="${esc(st?.opened ?? "")}" placeholder="2018">
        </div>
        <div style="flex:1;min-width:110px">
          <label>Реконструкция</label>
          <input id="se_reno" type="number" min="1900" max="2040" value="${esc(st?.renovated ?? "")}" placeholder="—">
        </div>
      </div>

      <div class="row" style="gap:10px;flex-wrap:wrap">
        <div style="flex:1;min-width:150px">
          <label>Тип газона</label>
          <select id="se_pitch">
            ${PITCH_TYPES.map((p) => `<option value="${esc(p)}" ${(st?.pitchType || "Гибридный") === p ? "selected" : ""}>${esc(p)}</option>`).join("")}
          </select>
        </div>
        <div style="flex:1.2;min-width:170px">
          <label>Крыша / трибуны</label>
          <select id="se_roof">
            ${ROOF_TYPES.map((r) => `<option value="${esc(r)}" ${(st?.roof || "Козырёк над трибунами") === r ? "selected" : ""}>${esc(r)}</option>`).join("")}
          </select>
        </div>
        <div style="flex:1.2;min-width:170px">
          <label>Категория арены</label>
          <select id="se_cat">
            ${STADIUM_CATEGORIES.map((c) => `<option value="${esc(c)}" ${(st?.category || "Категория 2") === c ? "selected" : ""}>${esc(c)}</option>`).join("")}
          </select>
        </div>
        <div style="flex:0.8;min-width:110px">
          <label>Освещение (лк)</label>
          <input id="se_lux" type="number" min="0" value="${esc(st?.lightsLux ?? "")}" placeholder="1600">
        </div>
      </div>

      <div class="row" style="gap:10px;flex-wrap:wrap">
        <div style="flex:2;min-width:220px">
          <label>Адрес</label>
          <input id="se_addr" value="${esc(st?.address || "")}" placeholder="ул. ..., д. ...">
        </div>
        <div style="flex:0.8;min-width:105px">
          <label>Широта</label>
          <input id="se_lat" type="number" step="0.0001" value="${esc(st?.lat ?? prefillTeam?.lat ?? "")}" placeholder="55.75">
        </div>
        <div style="flex:0.8;min-width:105px">
          <label>Долгота</label>
          <input id="se_lon" type="number" step="0.0001" value="${esc(st?.lon ?? prefillTeam?.lon ?? "")}" placeholder="37.62">
        </div>
      </div>

      <label style="display:inline-flex;align-items:center;gap:8px;margin-top:10px;cursor:pointer">
        <input id="se_heat" type="checkbox" ${(st?.heating !== false) ? "checked" : ""} style="width:auto">
        <span>🔥 Подогрев поля есть</span>
      </label>

      <label>Описание стадиона</label>
      <textarea id="se_desc" rows="3" placeholder="Краткая справка об архитектуре, истории и особенностях арены...">${esc(st?.description || "")}</textarea>

      <div class="row" style="gap:12px;align-items:flex-end;margin-top:10px;flex-wrap:wrap">
        <div style="flex:1;min-width:240px">
          <label>Фотография арены (путь /assets/..., /uploads/... или URL)</label>
          <div class="row" style="gap:6px">
            <input id="se_photo" value="${esc(st?.photo || "")}" placeholder="/assets/aistudio/... или https://..." style="flex:1">
            <button type="button" class="btn alt sm" id="se_find_photo" style="white-space:nowrap">🔍 Найти фото</button>
          </div>
          <div id="se_photo_cands" class="row" style="gap:6px;flex-wrap:wrap;margin-top:6px"></div>
        </div>
        <div id="se_photo_prev" style="width:128px;height:72px;border-radius:8px;border:1px solid var(--line);overflow:hidden;background:#f8faf9;display:${st?.photo ? "block" : "none"};flex-shrink:0">
          ${st?.photo ? `<img src="${esc(st.photo)}" alt="" referrerpolicy="no-referrer" style="width:100%;height:100%;object-fit:cover;display:block" onerror="if(this.parentElement)this.parentElement.style.display='none'">` : ""}
        </div>
      </div>

      <div style="margin-top:12px">
        <div class="row sp" style="gap:8px;margin-bottom:6px;flex-wrap:wrap">
          <label style="margin:0">Привязанные клубы (<span id="se_team_cnt">${initialTeams.size}</span>)</label>
          <input id="se_team_q" placeholder="Поиск клуба..." style="max-width:210px;padding:4px 8px;font-size:12.5px">
        </div>
        <div id="se_team_list" class="stad-team-pick-list"></div>
        <label class="small" style="display:inline-flex;align-items:center;gap:7px;margin-top:8px;cursor:pointer">
          <input id="se_sync" type="checkbox" checked style="width:auto">
          <span>Синхронизировать название, город и координаты для привязанных клубов и предстоящих домашних матчей</span>
        </label>
      </div>

      <div class="row sp" style="margin-top:16px;gap:8px">
        <div>
          ${!isNew ? `<button type="button" class="btn red" id="se_del">Удалить стадион</button>` : ""}
        </div>
        <div class="row" style="gap:8px">
          <button type="button" class="btn alt" id="se_cancel">Отмена</button>
          <button type="button" class="btn" id="se_save">💾 Сохранить стадион</button>
        </div>
      </div>
    </div>`,
    (mEl: HTMLElement) => {
      const renderTeamCheckboxes = () => {
        const box = mEl.querySelector("#se_team_list") as HTMLElement | null;
        const cntEl = mEl.querySelector("#se_team_cnt") as HTMLElement | null;
        if (cntEl) cntEl.textContent = String(initialTeams.size);
        if (!box) return;
        const q = teamFilterQ.trim().toLowerCase();
        const visible = q
          ? sortedTeams.filter((t) => String(t.name || "").toLowerCase().includes(q) || String(t.city || "").toLowerCase().includes(q))
          : sortedTeams;
        box.innerHTML = visible.map((t) => `
          <label class="stad-team-pick-item">
            <input type="checkbox" data-se-tid="${esc(t.id)}" ${initialTeams.has(t.id) ? "checked" : ""}>
            <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(t.name)} <span class="muted">(${esc(compName ? compName(t.comp) : t.comp)})</span></span>
          </label>
        `).join("") || `<div class="muted small" style="padding:8px">Клубы не найдены</div>`;
        box.querySelectorAll("[data-se-tid]").forEach((cbEl) => {
          cbEl.addEventListener("change", (ev: any) => {
            const tid = ev.target.dataset.seTid;
            if (!tid) return;
            if (ev.target.checked) initialTeams.add(tid);
            else initialTeams.delete(tid);
            const cEl = mEl.querySelector("#se_team_cnt") as HTMLElement | null;
            if (cEl) cEl.textContent = String(initialTeams.size);
          });
        });
      };
      renderTeamCheckboxes();

      const tqInp = mEl.querySelector("#se_team_q") as HTMLInputElement | null;
      if (tqInp) {
        tqInp.oninput = () => {
          teamFilterQ = tqInp.value;
          renderTeamCheckboxes();
        };
      }

      const photoInp = mEl.querySelector("#se_photo") as HTMLInputElement | null;
      const photoPrev = mEl.querySelector("#se_photo_prev") as HTMLElement | null;
      const syncPhotoPrev = (val: string) => {
        if (!photoPrev) return;
        const clean = val.trim();
        if (!clean) {
          photoPrev.style.display = "none";
          photoPrev.innerHTML = "";
        } else {
          photoPrev.style.display = "block";
          photoPrev.innerHTML = `<img src="${esc(clean)}" alt="" referrerpolicy="no-referrer" style="width:100%;height:100%;object-fit:cover;display:block" onerror="if(this.parentElement)this.parentElement.style.display='none'">`;
        }
      };
      if (photoInp && photoPrev) {
        photoInp.oninput = () => syncPhotoPrev(photoInp.value);
      }
      const findPhotoBtn = mEl.querySelector("#se_find_photo") as HTMLButtonElement | null;
      const candsBox = mEl.querySelector("#se_photo_cands") as HTMLElement | null;
      let selectedFoundUrl = "";
      if (findPhotoBtn) {
        findPhotoBtn.onclick = async () => {
          const nameVal = (mEl.querySelector("#se_name") as HTMLInputElement)?.value || "";
          const cityVal = (mEl.querySelector("#se_city") as HTMLInputElement)?.value || "";
          const countryVal = (mEl.querySelector("#se_country") as HTMLInputElement)?.value || "";
          findPhotoBtn.disabled = true;
          findPhotoBtn.textContent = "⏳ Ищу…";
          try {
            const res = await api("/admin/stadium/find-photo", {
              stadiumId: st?.id || undefined,
              name: nameVal,
              city: cityVal,
              country: countryVal,
              teamName: prefillTeam?.name || undefined
            });
            const cands: any[] = Array.isArray(res?.candidates) ? res.candidates : [];
            if (!cands.length) {
              toast(res?.message || "Фото не найдено", true);
              if (candsBox) candsBox.innerHTML = "";
            } else if (candsBox) {
              selectedFoundUrl = "";
              candsBox.innerHTML = `
                <div style="width:100%">
                  <div class="small muted" style="margin-bottom:6px">Найдено вариантов: <b>${cands.length}</b>. Выберите нужную фотографию стадиона и сохраните её:</div>
                  <div class="row" style="gap:8px;flex-wrap:wrap">
                    ${cands.slice(0, 8).map((c) => `
                      <button type="button" data-pick-photo="${esc(c.url)}" title="${esc(c.title || c.source)}" style="padding:0;border:2px solid var(--line);border-radius:8px;overflow:hidden;width:132px;cursor:pointer;background:#f8faf9;text-align:left;display:flex;flex-direction:column">
                        <img src="${esc(c.thumbUrl || c.url)}" alt="${esc(c.title || "")}" referrerpolicy="no-referrer" style="width:100%;height:78px;object-fit:cover;display:block">
                        <div style="padding:4px 6px;font-size:10.5px;line-height:1.2;color:#334155;width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(c.title || c.source || "Фото")}</div>
                      </button>
                    `).join("")}
                  </div>
                  ${!isNew && st?.id ? `<div class="row" style="gap:8px;margin-top:8px;align-items:center">
                    <button type="button" class="btn sm" id="se_save_picked_photo" disabled style="background:#0f766e;color:#fff">💾 Сохранить выбранное фото</button>
                    <span class="small muted" id="se_picked_photo_hint">Сначала кликните по нужной фотографии стадиона</span>
                  </div>` : ""}
                </div>
              `;
              const savePickedBtn = candsBox.querySelector("#se_save_picked_photo") as HTMLButtonElement | null;
              const pickedHint = candsBox.querySelector("#se_picked_photo_hint") as HTMLElement | null;
              candsBox.querySelectorAll("[data-pick-photo]").forEach((btnEl) => {
                btnEl.addEventListener("click", () => {
                  const u = (btnEl as HTMLElement).dataset.pickPhoto || "";
                  selectedFoundUrl = u;
                  if (photoInp) photoInp.value = u;
                  syncPhotoPrev(u);
                  candsBox.querySelectorAll("[data-pick-photo]").forEach((b) => {
                    const active = (b as HTMLElement).dataset.pickPhoto === u;
                    (b as HTMLElement).style.borderColor = active ? "var(--green)" : "var(--line)";
                    (b as HTMLElement).style.boxShadow = active ? "0 0 0 2px rgba(22,163,74,.2)" : "none";
                  });
                  if (savePickedBtn) savePickedBtn.disabled = !u;
                  if (pickedHint) pickedHint.textContent = u ? "Фото выбрано — нажмите «Сохранить выбранное фото» или «Сохранить стадион»" : "";
                });
              });
              if (savePickedBtn && st?.id) {
                savePickedBtn.addEventListener("click", async () => {
                  if (!selectedFoundUrl) return;
                  savePickedBtn.disabled = true;
                  const prevTxt = savePickedBtn.textContent || "";
                  savePickedBtn.textContent = "⏳ Сохраняю…";
                  try {
                    const saved = await api("/admin/stadium/save-photo", {
                      stadiumId: st.id,
                      photoUrl: selectedFoundUrl
                    });
                    const newPhoto = saved?.savedItems?.[0]?.photo || selectedFoundUrl;
                    st.photo = newPhoto;
                    if (photoInp) photoInp.value = newPhoto;
                    syncPhotoPrev(newPhoto);
                    toast("Фотография стадиона сохранена");
                    if (typeof onSaved === "function") onSaved();
                  } catch (err: any) {
                    toast(err?.message || "Ошибка сохранения фото", true);
                  } finally {
                    savePickedBtn.disabled = false;
                    savePickedBtn.textContent = prevTxt;
                  }
                });
              }
            }
          } catch (err: any) {
            toast(err?.message || "Ошибка поиска фото", true);
          } finally {
            findPhotoBtn.disabled = false;
            findPhotoBtn.textContent = "🔍 Найти фото";
          }
        };
      }

      const close = () => mEl.remove();
      mEl.querySelector("#se_close")?.addEventListener("click", close);
      mEl.querySelector("#se_cancel")?.addEventListener("click", close);

      mEl.querySelector("#se_save")?.addEventListener("click", async () => {
        const payload = {
          id: st?.id || undefined,
          name: (mEl.querySelector("#se_name") as HTMLInputElement)?.value || "",
          city: (mEl.querySelector("#se_city") as HTMLInputElement)?.value || "",
          country: (mEl.querySelector("#se_country") as HTMLInputElement)?.value || "Россия",
          capacity: (mEl.querySelector("#se_cap") as HTMLInputElement)?.value || 0,
          recordAttendance: (mEl.querySelector("#se_rec") as HTMLInputElement)?.value || null,
          opened: (mEl.querySelector("#se_opened") as HTMLInputElement)?.value || null,
          renovated: (mEl.querySelector("#se_reno") as HTMLInputElement)?.value || null,
          pitchType: (mEl.querySelector("#se_pitch") as HTMLSelectElement)?.value || "Гибридный",
          roof: (mEl.querySelector("#se_roof") as HTMLSelectElement)?.value || "Козырёк над трибунами",
          category: (mEl.querySelector("#se_cat") as HTMLSelectElement)?.value || "Категория 2",
          lightsLux: (mEl.querySelector("#se_lux") as HTMLInputElement)?.value || null,
          address: (mEl.querySelector("#se_addr") as HTMLInputElement)?.value || "",
          lat: (mEl.querySelector("#se_lat") as HTMLInputElement)?.value || null,
          lon: (mEl.querySelector("#se_lon") as HTMLInputElement)?.value || null,
          heating: !!(mEl.querySelector("#se_heat") as HTMLInputElement)?.checked,
          photo: (mEl.querySelector("#se_photo") as HTMLInputElement)?.value || "",
          description: (mEl.querySelector("#se_desc") as HTMLTextAreaElement)?.value || "",
          teamIds: [...initialTeams],
          syncTeams: !!(mEl.querySelector("#se_sync") as HTMLInputElement)?.checked,
        };
        const r = await act(() => api("/admin/stadium", payload), isNew ? "Стадион добавлен" : "Паспорт стадиона обновлён");
        if (r) {
          mEl.remove();
          if (typeof onSaved === "function") onSaved();
        }
      });

      const delBtn = mEl.querySelector("#se_del") as HTMLElement | null;
      if (delBtn && !isNew) {
        delBtn.onclick = async () => {
          if (!confirm(`Удалить стадион «${st.name}» из базы?`)) return;
          const r = await act(() => api("/admin/stadium", { id: st.id, delete: 1 }), "Стадион удалён");
          if (r) {
            mEl.remove();
            if (typeof onSaved === "function") onSaved();
          }
        };
      }
    }
  );
}

async function renderStadiumsPage(appEl: HTMLElement, stadiumIdParam?: string) {
  ensureStadiumsStyles();
  const app = getApp();
  if (!app) {
    appEl.innerHTML = `<div class="panel"><div class="empty">Инициализация…</div></div>`;
    return;
  }
  const { api, S } = app;

  if (stadiumIdParam === "peoples") {
    location.hash = "#/leaders/peoples";
    return;
  }

  appEl.innerHTML = `<div class="panel"><div class="empty">Загрузка базы стадионов…</div></div>`;

  let data: any;
  try {
    data = await api("/stadiums");
  } catch (err: any) {
    appEl.innerHTML = `<div class="panel warn">Ошибка загрузки стадионов: ${esc(err?.message || err)}</div>`;
    return;
  }
  if (!appEl.isConnected) return;

  const allStadiums: any[] = data.stadiums || [];
  const comps: any[] = data.comps || [];
  const totalSeats = allStadiums.reduce((acc, s) => acc + Number(s.capacity || 0), 0);
  const maxStad = allStadiums.reduce((best, s) => (!best || (s.capacity || 0) > (best.capacity || 0) ? s : best), null as any);
  const citiesCount = new Set(allStadiums.map((s) => String(s.city || "").trim()).filter(Boolean)).size;
  const isAdmin = S?.me?.role === "admin";

  const drawCatalog = () => {
    const q = STAD_UI.q.trim().toLowerCase();
    let list = allStadiums.filter((s) => {
      if (q) {
        const hit =
          String(s.name || "").toLowerCase().includes(q) ||
          String(s.city || "").toLowerCase().includes(q) ||
          String(s.address || "").toLowerCase().includes(q) ||
          (s.teams || []).some((t: any) => String(t.name || "").toLowerCase().includes(q));
        if (!hit) return false;
      }
      if (STAD_UI.comp && !(s.teams || []).some((t: any) => t.comp === STAD_UI.comp)) return false;
      if (STAD_UI.pitch && s.pitchType !== STAD_UI.pitch) return false;
      if (STAD_UI.roof && s.roof !== STAD_UI.roof) return false;
      return true;
    });

    list.sort((a, b) => {
      if (STAD_UI.sort === "cap_asc") return (a.capacity || 0) - (b.capacity || 0);
      if (STAD_UI.sort === "name") return String(a.name || "").localeCompare(String(b.name || ""), "ru");
      if (STAD_UI.sort === "city") return String(a.city || "").localeCompare(String(b.city || ""), "ru");
      if (STAD_UI.sort === "clubs") return (b.teams?.length || 0) - (a.teams?.length || 0) || (b.capacity || 0) - (a.capacity || 0);
      return (b.capacity || 0) - (a.capacity || 0) || String(a.name || "").localeCompare(String(b.name || ""), "ru");
    });

    const listBox = appEl.querySelector("#stad_list_box") as HTMLElement | null;
    const cntEl = appEl.querySelector("#stad_shown_cnt") as HTMLElement | null;
    if (cntEl) cntEl.textContent = `Показано: ${list.length} из ${allStadiums.length}`;
    if (!listBox) return;

    if (!list.length) {
      listBox.innerHTML = `<div class="panel"><div class="empty">По выбранным фильтрам стадионы не найдены.</div></div>`;
      return;
    }

    if (STAD_UI.view === "table") {
      listBox.innerHTML = `
        <div class="panel">
          <div class="wrap">
            <table>
              <thead>
                <tr>
                  <th class="l">Стадион</th>
                  <th class="l">Город</th>
                  <th class="l">Домашние клубы</th>
                  <th>Вместимость</th>
                  <th class="l">Газон / Подогрев</th>
                  <th class="l">Крыша</th>
                  <th>Год</th>
                </tr>
              </thead>
              <tbody>
                ${list.map((s) => `
                  <tr data-open-stad-row="${esc(s.id)}" style="cursor:pointer">
                    <td class="l">
                      <div class="row" style="gap:10px;align-items:center">
                        ${s.photo
                          ? `<img class="stad-tbl-thumb" src="${esc(s.photo)}" alt="" loading="lazy" onerror="this.style.display='none';if(this.nextElementSibling)this.nextElementSibling.style.display='flex'"><div class="stad-tbl-thumb-empty" style="display:none">🏟️</div>`
                          : `<div class="stad-tbl-thumb-empty">🏟️</div>`}
                        <div>
                          <b>${esc(s.name)}</b>
                          <div class="small muted">${esc(s.category || "")}</div>
                        </div>
                      </div>
                    </td>
                    <td class="l">${esc(s.city)}</td>
                    <td class="l" style="white-space:normal;min-width:210px">
                      <div class="row" style="gap:4px;flex-wrap:wrap">${(s.teams || []).map(renderTeamChipHtml).join("") || `<span class="muted small">—</span>`}</div>
                    </td>
                    <td><b>${fmtNum(s.capacity)}</b></td>
                    <td class="l"><span class="tag sm" style="${pitchBadgeStyle(s.pitchType)}">${esc(s.pitchType)}</span>${s.heating ? " 🔥" : ""}</td>
                    <td class="l">${esc(roofShortIcon(s.roof || ""))}</td>
                    <td>${s.opened ? esc(s.opened) : "—"}</td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        </div>
      `;
    } else {
      listBox.innerHTML = `
        <div class="stad-cards">
          ${list.map((s) => `
            <button type="button" class="stad-card" data-open-stad-row="${esc(s.id)}">
              <div class="stad-card-media">
                ${s.photo
                  ? `<img src="${esc(s.photo)}" alt="${esc(s.name)}" loading="lazy" referrerpolicy="no-referrer" onerror="this.style.display='none';if(this.nextElementSibling)this.nextElementSibling.style.display='flex'"><div class="stad-card-media-empty" style="display:none"><span>🏟️</span><span>${esc(s.city || s.name)}</span></div>`
                  : `<div class="stad-card-media-empty"><span>🏟️</span><span>${esc(s.city || s.name)}</span></div>`}
              </div>
              <div class="stad-card-body">
                <div class="stad-card-head">
                  <div style="min-width:0">
                    <h3 class="stad-card-name">${esc(s.name)}</h3>
                    <div class="stad-card-city">📍 ${esc(s.city)}${s.country && s.country !== "Россия" ? `, ${esc(s.country)}` : ""}${s.opened ? ` · с ${s.opened} г.` : ""}</div>
                  </div>
                  <div class="stad-cap-pill">${s.capacity ? fmtNum(s.capacity) : "—"}</div>
                </div>
                <div class="stad-card-specs">
                  <span class="tag sm" style="${pitchBadgeStyle(s.pitchType)}">${esc(s.pitchType)}</span>
                  <span class="tag sm">${esc(roofShortIcon(s.roof || ""))}</span>
                  ${s.heating ? `<span class="tag sm" title="Подогрев поля">🔥 Подогрев</span>` : ""}
                  ${s.category ? `<span class="tag sm">${esc(s.category)}</span>` : ""}
                </div>
                <div class="stad-clubs-row">
                  ${(s.teams || []).slice(0, 4).map(renderTeamChipHtml).join("")}
                  ${(s.teams || []).length > 4 ? `<span class="muted small">+ ещё ${s.teams.length - 4}</span>` : ""}
                  ${!(s.teams || []).length ? `<span class="muted small">Резервная / нейтральная арена</span>` : ""}
                </div>
              </div>
            </button>
          `).join("")}
        </div>
      `;
    }

    listBox.querySelectorAll("[data-open-stad-row]").forEach((el) => {
      el.addEventListener("click", () => {
        const sid = (el as HTMLElement).dataset.openStadRow;
        if (sid) openStadiumModal(sid);
      });
    });
  };

  appEl.innerHTML = `
    <div class="stad-wrap">
      <div class="stad-hero">
        <div>
          <div class="stad-eyebrow">Инфраструктура и арены клубов</div>
          <h1 class="stad-title">Стадионы лиг и сборной</h1>
          <div class="stad-sub">Единый реестр арен: вместимость, тип газона, подогрев, крыша, домашние клубы и статистика матчей. Нажмите на любую арену, чтобы открыть её паспорт.</div>
        </div>
        <div class="stad-kpis">
          <div class="stad-kpi">
            <div class="stad-kpi-lbl">Арен в базе</div>
            <div class="stad-kpi-val">${allStadiums.length}</div>
          </div>
          <div class="stad-kpi">
            <div class="stad-kpi-lbl">Городов</div>
            <div class="stad-kpi-val">${citiesCount}</div>
          </div>
          <div class="stad-kpi">
            <div class="stad-kpi-lbl">Суммарно мест</div>
            <div class="stad-kpi-val">${fmtNum(totalSeats)}</div>
          </div>
          ${maxStad ? `
            <div class="stad-kpi">
              <div class="stad-kpi-lbl">Крупнейшая</div>
              <div class="stad-kpi-val" style="font-size:13px">${esc(maxStad.name)}</div>
            </div>
          ` : ""}
        </div>
      </div>

      <div class="panel" style="margin-bottom:0">
        <div class="stad-filters">
          <input id="sf_q" value="${esc(STAD_UI.q)}" placeholder="🔍 Поиск по стадиону, городу или клубу…">
          <select id="sf_comp">
            <option value="">Все турниры</option>
            ${comps.map((c) => `<option value="${esc(c.id)}" ${STAD_UI.comp === c.id ? "selected" : ""}>${esc(c.name)}</option>`).join("")}
          </select>
          <select id="sf_pitch">
            <option value="">Любой газон</option>
            ${PITCH_TYPES.map((p) => `<option value="${esc(p)}" ${STAD_UI.pitch === p ? "selected" : ""}>${esc(p)}</option>`).join("")}
          </select>
          <select id="sf_roof">
            <option value="">Любая крыша</option>
            ${ROOF_TYPES.map((r) => `<option value="${esc(r)}" ${STAD_UI.roof === r ? "selected" : ""}>${esc(r)}</option>`).join("")}
          </select>
          <select id="sf_sort">
            <option value="cap_desc" ${STAD_UI.sort === "cap_desc" ? "selected" : ""}>Сначала вместительные</option>
            <option value="cap_asc" ${STAD_UI.sort === "cap_asc" ? "selected" : ""}>По возрастанию мест</option>
            <option value="name" ${STAD_UI.sort === "name" ? "selected" : ""}>По названию (А–Я)</option>
            <option value="city" ${STAD_UI.sort === "city" ? "selected" : ""}>По городу (А–Я)</option>
            <option value="clubs" ${STAD_UI.sort === "clubs" ? "selected" : ""}>По числу клубов</option>
          </select>
          <div class="row" style="gap:6px">
            <button type="button" class="btn sm ${STAD_UI.view === "cards" ? "" : "alt"}" id="sf_view_cards">🗂️ Карточки</button>
            <button type="button" class="btn sm ${STAD_UI.view === "table" ? "" : "alt"}" id="sf_view_table">📋 Таблица</button>
            ${isAdmin && allStadiums.some((s: any) => !s.photo) ? `<button type="button" class="btn sm" id="sf_admin_autophoto" style="background:#0f766e;color:#fff">📸 Авто-фото (${allStadiums.filter((s: any) => !s.photo).length})</button>` : ""}
            ${isAdmin ? `<button type="button" class="btn sm" id="sf_admin_add" style="background:#0d2f21;color:#f0c419">+ Добавить</button>` : ""}
          </div>
        </div>
        <div class="small muted" id="stad_shown_cnt" style="margin-top:8px"></div>
      </div>

      <div id="stad_list_box"></div>
    </div>
  `;

  drawCatalog();

  appEl.querySelector("#sf_q")?.addEventListener("input", (ev: any) => {
    STAD_UI.q = ev.target.value;
    drawCatalog();
  });
  appEl.querySelector("#sf_comp")?.addEventListener("change", (ev: any) => {
    STAD_UI.comp = ev.target.value;
    drawCatalog();
  });
  appEl.querySelector("#sf_pitch")?.addEventListener("change", (ev: any) => {
    STAD_UI.pitch = ev.target.value;
    drawCatalog();
  });
  appEl.querySelector("#sf_roof")?.addEventListener("change", (ev: any) => {
    STAD_UI.roof = ev.target.value;
    drawCatalog();
  });
  appEl.querySelector("#sf_sort")?.addEventListener("change", (ev: any) => {
    STAD_UI.sort = ev.target.value;
    drawCatalog();
  });
  appEl.querySelector("#sf_view_cards")?.addEventListener("click", () => {
    STAD_UI.view = "cards";
    renderStadiumsPage(appEl);
  });
  appEl.querySelector("#sf_view_table")?.addEventListener("click", () => {
    STAD_UI.view = "table";
    renderStadiumsPage(appEl);
  });
  appEl.querySelector("#sf_admin_add")?.addEventListener("click", () => {
    openAdminStadiumEditorModal(null, S?.st?.teams || [], () => renderStadiumsPage(appEl));
  });
  appEl.querySelector("#sf_admin_autophoto")?.addEventListener("click", () => {
    openStadiumPhotoPickerModal({
      overwrite: false,
      onSaved: () => renderStadiumsPage(appEl)
    });
  });

  if (stadiumIdParam && stadiumIdParam !== "peoples") {
    openStadiumModal(decodeURIComponent(stadiumIdParam));
  }
}

async function renderAdminStadiumsTab(ab: HTMLElement, ov: any, onRefreshAdmin: () => void) {
  ensureStadiumsStyles();
  const app = getApp();
  if (!app) return;
  const { api, toast } = app;
  ab.innerHTML = `<div class="panel"><div class="empty">Загрузка реестра стадионов…</div></div>`;

  let data: any;
  try {
    data = await api("/stadiums");
  } catch (err: any) {
    ab.innerHTML = `<div class="panel warn">Ошибка загрузки стадионов: ${esc(err?.message || err)}</div>`;
    return;
  }
  if (!ab.isConnected) return;

  const allStadiums: any[] = data.stadiums || [];
  const comps: any[] = data.comps || [];
  const allTeams: any[] = ov?.teams || app.S?.st?.teams || [];

  const drawAdminTable = () => {
    const q = ADM_STAD_UI.q.trim().toLowerCase();
    const list = allStadiums.filter((s) => {
      if (q) {
        const hit =
          String(s.name || "").toLowerCase().includes(q) ||
          String(s.city || "").toLowerCase().includes(q) ||
          (s.teams || []).some((t: any) => String(t.name || "").toLowerCase().includes(q));
        if (!hit) return false;
      }
      if (ADM_STAD_UI.comp && !(s.teams || []).some((t: any) => t.comp === ADM_STAD_UI.comp)) return false;
      if (ADM_STAD_UI.pitch && s.pitchType !== ADM_STAD_UI.pitch) return false;
      return true;
    });

    const box = ab.querySelector("#adm_stad_tbl") as HTMLElement | null;
    if (!box) return;
    box.innerHTML = `
      <div class="wrap">
        <table>
          <thead>
            <tr>
              <th class="l">Стадион</th>
              <th class="l">Город</th>
              <th class="l">Клубы (${list.reduce((a, x) => a + (x.teams?.length || 0), 0)})</th>
              <th>Вместимость</th>
              <th class="l">Газон / Подогрев</th>
              <th class="l">Крыша / Категория</th>
              <th>Год</th>
              <th class="l">Действия</th>
            </tr>
          </thead>
          <tbody>
            ${list.map((s) => `
              <tr>
                <td class="l">
                  <div class="row" style="gap:9px;align-items:center">
                    ${s.photo
                      ? `<img class="stad-tbl-thumb" src="${esc(s.photo)}" alt="" loading="lazy" onerror="this.style.display='none';if(this.nextElementSibling)this.nextElementSibling.style.display='flex'"><div class="stad-tbl-thumb-empty" style="display:none">🏟️</div>`
                      : `<div class="stad-tbl-thumb-empty">🏟️</div>`}
                    <div>
                      <b>${esc(s.name)}</b>
                      ${s.address ? `<div class="small muted">${esc(s.address)}</div>` : ""}
                    </div>
                  </div>
                </td>
                <td class="l">${esc(s.city)}</td>
                <td class="l" style="white-space:normal;min-width:200px">
                  <div class="row" style="gap:4px;flex-wrap:wrap">${(s.teams || []).map(renderTeamChipHtml).join("") || `<span class="muted small">—</span>`}</div>
                </td>
                <td><b>${fmtNum(s.capacity)}</b></td>
                <td class="l"><span class="tag sm" style="${pitchBadgeStyle(s.pitchType)}">${esc(s.pitchType)}</span>${s.heating ? " 🔥" : " ❌"}</td>
                <td class="l">
                  <div>${esc(roofShortIcon(s.roof || ""))}</div>
                  <div class="small muted">${esc(s.category || "")}</div>
                </td>
                <td>${s.opened ? esc(s.opened) : "—"}</td>
                <td class="l" style="white-space:nowrap">
                  <button type="button" class="btn alt sm" data-adm-stad-view="${esc(s.id)}">👁️ Паспорт</button>
                  <button type="button" class="btn sm" data-adm-stad-edit="${esc(s.id)}">✏️ Изменить</button>
                </td>
              </tr>
            `).join("") || `<tr><td colspan="8" class="empty">Стадионы не найдены</td></tr>`}
          </tbody>
        </table>
      </div>
    `;

    box.querySelectorAll("[data-adm-stad-view]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const sid = (btn as HTMLElement).dataset.admStadView;
        if (sid) openStadiumModal(sid);
      });
    });
    box.querySelectorAll("[data-adm-stad-edit]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const sid = (btn as HTMLElement).dataset.admStadEdit;
        const found = allStadiums.find((x) => x.id === sid);
        if (found) {
          openAdminStadiumEditorModal(found, allTeams, () => onRefreshAdmin());
        }
      });
    });
  };

  const missingPhotoCount = allStadiums.filter((s) => !s.photo).length;

  ab.innerHTML = `
    <div id="adm_stadiums_season_tickets_host" style="margin-bottom:14px"></div>
    <div class="panel">
      <div class="row sp" style="flex-wrap:wrap;gap:10px;margin-bottom:12px">
        <div>
          <h3 style="margin:0">🏟️ Стадионы и домашние арены (${allStadiums.length})</h3>
          <div class="small muted">Полный справочник стадионов с привязкой к клубам, вместимостью, типом газона и характеристиками для паспортов и погоды.</div>
        </div>
        <div class="row" style="gap:8px;flex-wrap:wrap;align-items:center">
          <label class="small" style="display:inline-flex;align-items:center;gap:5px;cursor:pointer;margin:0" title="Перезаписать даже у тех стадионов, где фото уже есть">
            <input type="checkbox" id="adm_stad_photo_over" style="width:auto"> Обновить все
          </label>
          <button type="button" class="btn alt" id="adm_stad_auto_photos" style="background:#0f766e;color:#fff;border-color:#0f766e">📸 Авто-фото (${missingPhotoCount > 0 ? `без фото: ${missingPhotoCount}` : `все: ${allStadiums.length}`})</button>
          <button type="button" class="btn" id="adm_stad_add">+ Добавить стадион</button>
        </div>
      </div>
      <div class="row" style="gap:8px;flex-wrap:wrap;margin-bottom:12px">
        <input id="adm_stad_q" value="${esc(ADM_STAD_UI.q)}" placeholder="🔍 Поиск по арене, городу или клубу…" style="flex:2;min-width:210px">
        <select id="adm_stad_comp" style="flex:1;min-width:150px">
          <option value="">Все турниры</option>
          ${comps.map((c) => `<option value="${esc(c.id)}" ${ADM_STAD_UI.comp === c.id ? "selected" : ""}>${esc(c.name)}</option>`).join("")}
        </select>
        <select id="adm_stad_pitch" style="flex:1;min-width:140px">
          <option value="">Любой газон</option>
          ${PITCH_TYPES.map((p) => `<option value="${esc(p)}" ${ADM_STAD_UI.pitch === p ? "selected" : ""}>${esc(p)}</option>`).join("")}
        </select>
      </div>
      <div id="adm_stad_tbl"></div>
    </div>
  `;

  drawAdminTable();

  const stAdmHost = ab.querySelector("#adm_stadiums_season_tickets_host") as HTMLElement | null;
  if (stAdmHost) {
    (async () => {
      for (let i = 0; i < 60; i++) {
        if ((window as any).__RPL_STADIUM_ACT__?.renderAdminSeasonTicketsPanel) {
          if (stAdmHost.isConnected) {
            (window as any).__RPL_STADIUM_ACT__.renderAdminSeasonTicketsPanel(stAdmHost, {
              onEvaluated: () => onRefreshAdmin(),
            });
          }
          return;
        }
        await new Promise((r) => setTimeout(r, 50));
      }
    })();
  }

  ab.querySelector("#adm_stad_add")?.addEventListener("click", () => {
    openAdminStadiumEditorModal(null, allTeams, () => onRefreshAdmin());
  });
  ab.querySelector("#adm_stad_auto_photos")?.addEventListener("click", () => {
    const overwrite = !!(ab.querySelector("#adm_stad_photo_over") as HTMLInputElement)?.checked;
    openStadiumPhotoPickerModal({
      overwrite,
      onSaved: () => onRefreshAdmin()
    });
  });
  ab.querySelector("#adm_stad_q")?.addEventListener("input", (ev: any) => {
    ADM_STAD_UI.q = ev.target.value;
    drawAdminTable();
  });
  ab.querySelector("#adm_stad_comp")?.addEventListener("change", (ev: any) => {
    ADM_STAD_UI.comp = ev.target.value;
    drawAdminTable();
  });
  ab.querySelector("#adm_stad_pitch")?.addEventListener("change", (ev: any) => {
    ADM_STAD_UI.pitch = ev.target.value;
    drawAdminTable();
  });
}

async function openStadiumPhotoPickerModal(opts: {
  overwrite?: boolean;
  stadiumIds?: string[];
  onSaved?: () => void;
}) {
  ensureStadiumsStyles();
  const app = getApp();
  if (!app) return;
  const { api, modal, toast } = app;

  modal(
    `<div style="max-width:940px;width:100%">
      <div class="row sp" style="margin-bottom:10px;gap:10px;flex-wrap:wrap">
        <div>
          <h3 style="margin:0">📸 Автоподбор фотографий стадионов</h3>
          <div class="small muted">Выберите именно нужную фотографию для каждого стадиона (среди найденных одна — фото арены) и нажмите «Сохранить».</div>
        </div>
        <button type="button" class="btn alt sm" id="sp_close">✕ Закрыть</button>
      </div>
      <div id="sp_body" style="max-height:70vh;overflow-y:auto;padding-right:4px">
        <div class="empty">Ищу варианты фотографий стадионов…</div>
      </div>
      <div class="row sp" style="margin-top:14px;padding-top:10px;border-top:1px solid var(--line);gap:8px;flex-wrap:wrap">
        <div class="small muted" id="sp_summary">Подготовка списка…</div>
        <div class="row" style="gap:8px">
          <button type="button" class="btn alt" id="sp_cancel">Закрыть</button>
          <button type="button" class="btn" id="sp_save_all" disabled style="background:#0f766e;color:#fff">💾 Сохранить выбранные (0)</button>
        </div>
      </div>
    </div>`,
    async (mEl: HTMLElement) => {
      const bodyEl = mEl.querySelector("#sp_body") as HTMLElement;
      const summaryEl = mEl.querySelector("#sp_summary") as HTMLElement;
      const saveAllBtn = mEl.querySelector("#sp_save_all") as HTMLButtonElement;
      const close = () => mEl.remove();
      mEl.querySelector("#sp_close")?.addEventListener("click", close);
      mEl.querySelector("#sp_cancel")?.addEventListener("click", close);

      let items: any[] = [];
      const selectedByStadium = new Map<string, string>();
      const savedByStadium = new Map<string, string>();

      const updateFooter = () => {
        const pendingCount = [...selectedByStadium.entries()].filter(([sid, url]) => url && savedByStadium.get(sid) !== url).length;
        if (saveAllBtn) {
          saveAllBtn.disabled = pendingCount === 0;
          saveAllBtn.textContent = `💾 Сохранить выбранные (${pendingCount})`;
        }
        if (summaryEl) {
          summaryEl.textContent = items.length
            ? `Стадионов в подборке: ${items.length} · Выбрано к сохранению: ${pendingCount} · Сохранено: ${savedByStadium.size}`
            : "Нет стадионов, требующих подбора фото";
        }
      };

      const renderItems = () => {
        if (!items.length) {
          bodyEl.innerHTML = `<div class="empty">Все стадионы уже имеют фотографии (или ничего не найдено по фильтру).</div>`;
          updateFooter();
          return;
        }
        bodyEl.innerHTML = items.map((it) => {
          const sid = String(it.stadiumId);
          const selUrl = selectedByStadium.get(sid) || "";
          const savedUrl = savedByStadium.get(sid) || "";
          const cands: any[] = Array.isArray(it.candidates) ? it.candidates : [];
          return `
            <div data-sp-card="${esc(sid)}" style="border:1px solid ${savedUrl ? "#86efac" : "var(--line)"};border-radius:10px;padding:12px;margin-bottom:12px;background:${savedUrl ? "#f0fdf4" : "#fff"}">
              <div class="row sp" style="gap:8px;flex-wrap:wrap;margin-bottom:8px">
                <div>
                  <div style="font-weight:700;font-size:14.5px">${esc(it.name)} <span class="muted" style="font-weight:400;font-size:12.5px">(${esc(it.city || it.country || "")})</span></div>
                  ${it.teams?.length ? `<div class="small muted">Клубы: ${esc(it.teams.join(", "))}</div>` : ""}
                </div>
                <div class="row" style="gap:6px;align-items:center">
                  ${savedUrl ? `<span class="tag sm" style="background:#dcfce7;color:#166534;border-color:#86efac">✓ Сохранено</span>` : ""}
                  ${it.currentPhoto && !savedUrl ? `<span class="small muted">Текущее фото есть</span>` : ""}
                  <button type="button" class="btn sm" data-sp-save-one="${esc(sid)}" ${!selUrl || savedUrl === selUrl ? "disabled" : ""} style="background:#0f766e;color:#fff">💾 Сохранить</button>
                </div>
              </div>
              <div class="row" style="gap:6px;margin-bottom:8px;flex-wrap:wrap">
                <input data-sp-q="${esc(sid)}" value="${esc(it._query ?? it.name)}" placeholder="Уточнить название стадиона для поиска…" style="flex:1;min-width:200px;padding:5px 9px;font-size:12.5px">
                <button type="button" class="btn alt sm" data-sp-retry="${esc(sid)}">🔍 Искать точнее</button>
                ${selUrl ? `<button type="button" class="btn alt sm" data-sp-clear="${esc(sid)}">✕ Снять выбор</button>` : ""}
              </div>
              ${cands.length ? `
                <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(168px,1fr));gap:8px">
                  ${cands.map((c: any) => {
                    const isPicked = selUrl === c.url;
                    return `
                      <button type="button" data-sp-pick="${esc(sid)}" data-sp-url="${esc(c.url)}" style="padding:0;border:2px solid ${isPicked ? "var(--green)" : "var(--line)"};border-radius:8px;overflow:hidden;cursor:pointer;background:#f8faf9;text-align:left;display:flex;flex-direction:column;box-shadow:${isPicked ? "0 0 0 2px rgba(22,163,74,.22)" : "none"}">
                        <div style="position:relative;width:100%;height:102px;background:#e2e8f0">
                          <img src="${esc(c.thumbUrl || c.url)}" alt="${esc(c.title || it.name)}" referrerpolicy="no-referrer" style="width:100%;height:100%;object-fit:cover;display:block">
                          ${isPicked ? `<div style="position:absolute;top:5px;right:5px;background:#16a34a;color:#fff;font-size:10.5px;font-weight:700;padding:2px 6px;border-radius:4px">Выбрано</div>` : ""}
                        </div>
                        <div style="padding:5px 7px;width:100%">
                          <div style="font-size:11px;font-weight:600;color:#0f172a;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(c.title || "Фото")}</div>
                          <div style="font-size:10px;color:#64748b">${esc(c.source || "")}${c.width && c.height ? ` · ${c.width}×${c.height}` : ""}</div>
                        </div>
                      </button>
                    `;
                  }).join("")}
                </div>
              ` : `<div class="small muted">Варианты не найдены — уточните название арены выше и нажмите «🔍 Искать точнее».</div>`}
            </div>
          `;
        }).join("");

        bodyEl.querySelectorAll("[data-sp-pick]").forEach((btnEl) => {
          btnEl.addEventListener("click", () => {
            const sid = (btnEl as HTMLElement).dataset.spPick || "";
            const url = (btnEl as HTMLElement).dataset.spUrl || "";
            if (!sid || !url) return;
            selectedByStadium.set(sid, url);
            renderItems();
          });
        });

        bodyEl.querySelectorAll("[data-sp-clear]").forEach((btnEl) => {
          btnEl.addEventListener("click", () => {
            const sid = (btnEl as HTMLElement).dataset.spClear || "";
            if (!sid) return;
            selectedByStadium.delete(sid);
            renderItems();
          });
        });

        bodyEl.querySelectorAll("[data-sp-retry]").forEach((btnEl) => {
          btnEl.addEventListener("click", async () => {
            const sid = (btnEl as HTMLElement).dataset.spRetry || "";
            const it = items.find((x) => String(x.stadiumId) === sid);
            if (!it) return;
            const qInp = bodyEl.querySelector(`[data-sp-q="${CSS.escape(sid)}"]`) as HTMLInputElement | null;
            const queryName = (qInp?.value || it.name || "").trim();
            it._query = queryName;
            const b = btnEl as HTMLButtonElement;
            b.disabled = true;
            b.textContent = "⏳…";
            try {
              const res = await api("/admin/stadium/find-photo", {
                stadiumId: sid,
                name: queryName,
                city: it.city || "",
                country: it.country || "",
                teamName: it.teams?.[0] || ""
              });
              it.candidates = Array.isArray(res?.candidates) ? res.candidates : [];
              renderItems();
            } catch (err: any) {
              toast(err?.message || "Ошибка поиска фото", true);
              b.disabled = false;
              b.textContent = "🔍 Искать точнее";
            }
          });
        });

        bodyEl.querySelectorAll("[data-sp-save-one]").forEach((btnEl) => {
          btnEl.addEventListener("click", async () => {
            const sid = (btnEl as HTMLElement).dataset.spSaveOne || "";
            const url = selectedByStadium.get(sid) || "";
            if (!sid || !url) return;
            const b = btnEl as HTMLButtonElement;
            b.disabled = true;
            b.textContent = "⏳…";
            try {
              const res = await api("/admin/stadium/save-photo", { stadiumId: sid, photoUrl: url });
              const savedUrl = res?.savedItems?.[0]?.photo || url;
              savedByStadium.set(sid, savedUrl);
              selectedByStadium.set(sid, savedUrl);
              toast("Фотография стадиона сохранена");
              renderItems();
              if (typeof opts.onSaved === "function") opts.onSaved();
            } catch (err: any) {
              toast(err?.message || "Ошибка сохранения фото", true);
              b.disabled = false;
              b.textContent = "💾 Сохранить";
            }
          });
        });

        updateFooter();
      };

      try {
        const res = await api("/admin/stadiums/auto-photos", {
          overwrite: !!opts.overwrite,
          stadiumIds: opts.stadiumIds,
          previewOnly: true,
          limit: 40
        });
        if (!mEl.isConnected) return;
        items = Array.isArray(res?.items) ? res.items : [];
        renderItems();
      } catch (err: any) {
        if (!mEl.isConnected) return;
        bodyEl.innerHTML = `<div class="warn">${esc(err?.message || "Ошибка автоподбора фото стадионов")}</div>`;
        updateFooter();
      }

      saveAllBtn?.addEventListener("click", async () => {
        const selections = [...selectedByStadium.entries()]
          .filter(([sid, url]) => url && savedByStadium.get(sid) !== url)
          .map(([stadiumId, photoUrl]) => ({ stadiumId, photoUrl }));
        if (!selections.length) return;
        saveAllBtn.disabled = true;
        saveAllBtn.textContent = "⏳ Сохраняю…";
        try {
          const res = await api("/admin/stadium/save-photo", { selections });
          for (const sItem of (res?.savedItems || [])) {
            savedByStadium.set(sItem.stadiumId, sItem.photo);
            selectedByStadium.set(sItem.stadiumId, sItem.photo);
          }
          toast(`Сохранено фотографий стадионов: ${res?.updatedCount || selections.length}`);
          renderItems();
          if (typeof opts.onSaved === "function") opts.onSaved();
        } catch (err: any) {
          toast(err?.message || "Ошибка сохранения фотографий", true);
          updateFooter();
        }
      });
    }
  );
}

window.__RPL_STADIUMS__ = {
  openStadiumModal,
  renderStadiumsPage,
  renderAdminStadiumsTab,
  openAdminStadiumEditorModal,
  openStadiumPhotoPickerModal,
};
