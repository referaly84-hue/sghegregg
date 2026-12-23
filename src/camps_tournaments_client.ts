/* Зимние и летние сборы (любая точка Земли, отели, бюджет, выбор игроков) + турниры межсезонья с приглашениями */

export interface CampsClientHelpers {
  api: (path: string, body?: any, method?: string) => Promise<any>;
  act: (fn: () => Promise<any>, okMsg?: string | ((res: any) => string)) => Promise<any>;
  e: (s: any) => string;
  fmtD: (iso: string) => string;
  teamLogo: (id: string) => string;
  teamName: (id: string) => string;
  toast?: (msg: string, isErr?: boolean) => void;
  getTeams?: () => any[];
  isAdmin?: () => boolean;
}

declare global {
  interface Window {
    __RPL_CAMPS__?: {
      renderClubCampsTab: (
        cb: HTMLElement,
        clubData: any,
        onRefreshClub: () => void,
        helpers: CampsClientHelpers
      ) => Promise<void>;
      renderAdminTournamentsTab: (
        ab: HTMLElement,
        helpers: CampsClientHelpers & { refreshAdmin: () => void; campsTabEnabled?: boolean }
      ) => Promise<void>;
      renderPublicTournamentsPage: (
        app: HTMLElement,
        preselectId: string | undefined,
        helpers: CampsClientHelpers
      ) => Promise<void>;
    };
  }
}

function esc(s: any): string {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function fmtEur(n: any): string {
  const num = Math.round(Number(n || 0));
  return num < 0
    ? `-€${Math.abs(num).toLocaleString("ru-RU")}`
    : `€${num.toLocaleString("ru-RU")}`;
}

function fmtDateRu(iso: string): string {
  const m = String(iso || "").match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${m[3]}.${m[2]}.${m[1]}` : String(iso || "");
}

function addDaysIso(iso: string, delta: number): string {
  const ms = Date.parse(`${iso}T00:00:00Z`);
  if (!Number.isFinite(ms)) return iso;
  return new Date(ms + delta * 86400000).toISOString().slice(0, 10);
}

function ensureCampsStyles() {
  if (typeof document === "undefined") return;
  let st = document.getElementById("rpl_camps_styles") as HTMLStyleElement | null;
  if (!st) {
    st = document.createElement("style");
    st.id = "rpl_camps_styles";
    document.head.appendChild(st);
  }
  st.textContent = `
    .cmp-wrap{display:flex;flex-direction:column;gap:16px;font-variant-numeric:tabular-nums}
    .cmp-hero{
      background:linear-gradient(135deg,#0d2f21 0%,#154732 60%,#0f3827 100%);
      color:#fff;
      border-radius:12px;
      padding:20px 22px;
      border:1px solid #1d6442;
      display:flex;
      flex-wrap:wrap;
      align-items:center;
      justify-content:space-between;
      gap:16px;
    }
    .cmp-hero-eyebrow{font-size:11px;font-weight:700;letter-spacing:.07em;text-transform:uppercase;color:#a7d7b8;margin-bottom:4px}
    .cmp-hero-title{font:700 20px Unbounded,sans-serif;margin:0 0 6px;color:#fff}
    .cmp-hero-sub{font-size:13px;color:#d6e8dc;line-height:1.5;max-width:66ch}
    .cmp-kpis{display:flex;gap:10px;flex-wrap:wrap;align-items:stretch}
    .cmp-kpi{
      background:rgba(255,255,255,0.09);
      border:1px solid rgba(255,255,255,0.18);
      border-radius:10px;
      padding:10px 14px;
      min-width:130px;
    }
    .cmp-kpi-lbl{font-size:11px;color:#bdd8c6;font-weight:500}
    .cmp-kpi-val{font:700 16px Unbounded,sans-serif;color:#f0c419;margin-top:3px}
    .cmp-section{background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:18px}
    .cmp-sec-hdr{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;margin-bottom:14px}
    .cmp-sec-title{font:700 16px Onest,sans-serif;color:var(--deep);margin:0}
    .cmp-grid-2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}
    .cmp-grid-3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
    @media(max-width:860px){.cmp-grid-2,.cmp-grid-3{grid-template-columns:minmax(0,1fr)}}
    .cmp-invite-card{
      border:1px solid #d97706;
      background:#fffdf5;
      border-radius:10px;
      padding:15px 16px;
      display:flex;
      flex-direction:column;
      gap:10px;
    }
    .cmp-invite-card.accepted{border-color:#86efac;background:#f7fdf9}
    .cmp-invite-card.declined{border-color:var(--line);background:#f8faf9;opacity:.85}
    .cmp-camp-card{
      border:1px solid var(--line);
      background:#fff;
      border-radius:10px;
      padding:14px 16px;
      display:flex;
      flex-direction:column;
      gap:10px;
    }
    .cmp-meta-line{font-size:12.5px;color:var(--muted);display:flex;flex-wrap:wrap;gap:6px;align-items:center}
    .cmp-dest-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,215px),1fr));gap:8px;max-height:280px;overflow:auto;padding:2px}
    .cmp-dest-btn{
      text-align:left;
      background:#fff;
      border:1px solid var(--line);
      border-radius:8px;
      padding:10px 11px;
      cursor:pointer;
      transition:border-color .15s,background .15s;
      display:flex;
      flex-direction:column;
      gap:3px;
    }
    .cmp-dest-btn:hover{border-color:var(--green);background:#f7fbf8}
    .cmp-dest-btn.on{border-color:var(--deep);border-width:2px;background:#eef7f1}
    .cmp-opt-list{display:flex;flex-direction:column;gap:7px}
    .cmp-opt-row{
      display:flex;
      align-items:flex-start;
      justify-content:space-between;
      gap:10px;
      padding:10px 12px;
      border:1px solid var(--line);
      border-radius:8px;
      background:#fff;
      cursor:pointer;
      text-align:left;
      width:100%;
    }
    .cmp-opt-row:hover:not(:disabled){border-color:var(--green);background:#f9fcfa}
    .cmp-opt-row.on{border-color:var(--deep);border-width:2px;background:#eef7f1}
    .cmp-opt-row:disabled{opacity:.5;cursor:not-allowed;background:#f4f5f6}
    .cmp-roster-grid{
      display:grid;
      grid-template-columns:repeat(auto-fill,minmax(min(100%,210px),1fr));
      gap:6px;
      max-height:300px;
      overflow:auto;
      padding:8px;
      border:1px solid var(--line);
      border-radius:8px;
      background:#f8fbf9;
    }
    .cmp-player-chk{
      display:flex;
      align-items:center;
      gap:8px;
      padding:7px 9px;
      background:#fff;
      border:1px solid var(--line);
      border-radius:7px;
      cursor:pointer;
      font-size:13px;
    }
    .cmp-player-chk.off{opacity:.68;background:#f4f6f5}
    .cmp-player-chk input{width:auto;margin:0;flex-shrink:0}
    .cmp-ledger{
      background:#f4f8f5;
      border:1px solid var(--line);
      border-radius:10px;
      padding:14px 16px;
      display:flex;
      flex-direction:column;
      gap:8px;
    }
    .cmp-ledger-row{display:flex;justify-content:space-between;gap:12px;font-size:13.5px}
    .cmp-ledger-total{display:flex;justify-content:space-between;gap:12px;font:700 17px Unbounded,sans-serif;color:var(--deep);padding-top:8px;border-top:1px solid var(--line)}
    .cmp-seg{display:inline-flex;gap:4px;background:#edf2ee;padding:4px;border-radius:8px;flex-wrap:wrap}
    .cmp-seg button{border:0;background:transparent;padding:6px 12px;border-radius:6px;font-size:13px;font-weight:600;color:var(--muted);cursor:pointer;white-space:nowrap}
    .cmp-seg button.on{background:#fff;color:var(--deep);box-shadow:0 1px 3px rgba(0,0,0,0.08)}
    .cmp-modal-bg{position:fixed;inset:0;background:rgba(13,47,33,0.56);z-index:80;display:flex;align-items:center;justify-content:center;padding:14px}
    .cmp-modal{background:#fff;border-radius:12px;border:1px solid var(--line);max-width:860px;width:100%;max-height:90vh;overflow:auto;padding:20px;box-shadow:0 20px 50px rgba(0,0,0,0.25)}
    .cmp-fmt-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,215px),1fr));gap:8px;margin-top:6px}
    .cmp-fmt-card{
      text-align:left;
      padding:10px 12px;
      border-radius:9px;
      border:1px solid var(--line);
      background:#fff;
      cursor:pointer;
      transition:border-color .15s,background .15s;
      display:flex;
      flex-direction:column;
      gap:4px;
    }
    .cmp-fmt-card:hover{border-color:var(--green);background:#f7fbf8}
    .cmp-fmt-card.on{border-color:var(--deep);border-width:2px;background:#eef7f1}
    .cmp-subcfg{
      margin-top:10px;
      padding:12px 14px;
      background:#f8fbf9;
      border:1px solid var(--line);
      border-radius:9px;
      display:grid;
      grid-template-columns:repeat(auto-fill,minmax(min(100%,190px),1fr));
      gap:10px;
      align-items:end;
    }
    .cmp-group-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:14px;margin-bottom:14px}
    .cmp-bracket-stages{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:12px;margin-bottom:14px}
    .cmp-bracket-col{background:#f8fbf9;border:1px solid var(--line);border-radius:10px;padding:12px;display:flex;flex-direction:column;gap:8px}
    .cmp-bracket-card{background:#fff;border:1px solid var(--line);border-radius:8px;padding:9px 11px;text-decoration:none;color:inherit;display:block}
    .cmp-bracket-card:hover{border-color:var(--green)}
    .cmp-podium{
      background:linear-gradient(135deg,#0d2f21,#1b5c3f);
      color:#fff;
      border-radius:10px;
      padding:14px 18px;
      display:flex;
      flex-wrap:wrap;
      gap:14px;
      align-items:center;
      justify-content:space-between;
      margin-bottom:14px;
    }
    @media(max-width:1024px){
      .cmp-modal{max-height:92dvh;padding:18px 16px}
    }
    @media(max-width:680px){
      .cmp-hero{padding:14px 14px;gap:12px}
      .cmp-hero-title{font-size:17px;line-height:1.25}
      .cmp-kpis{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));width:100%}
      .cmp-kpi{min-width:0;padding:9px 10px}
      .cmp-section{padding:13px 12px}
      .cmp-ledger{padding:12px}
      .cmp-ledger-row,.cmp-ledger-total{flex-wrap:wrap;gap:6px}
      .cmp-ledger-total{font-size:15px}
      .cmp-seg{display:flex;width:100%;flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;-webkit-overflow-scrolling:touch}
      .cmp-seg::-webkit-scrollbar{display:none}
      .cmp-seg button{flex:0 0 auto;min-height:36px}
      .cmp-modal-bg{align-items:flex-end;padding:0}
      .cmp-modal{border-radius:16px 16px 0 0;max-height:92dvh;padding:16px 12px calc(18px + var(--mob-nav-h, env(safe-area-inset-bottom, 0px)))}
      .cmp-podium{padding:12px 14px;gap:10px}
    }
  `;
}

const FOCUS_LABELS: Record<string, string> = {
  fitness: "Фундамент физики и выносливости",
  tactics: "Тактика, прессинг и игровые связки",
  recovery: "Восстановление и реабилитация",
  acclimatization: "Акклиматизация / среднегорье",
  custom: "Своё направление",
};

const CAMP_STATUS_LABELS: Record<string, { text: string; color: string }> = {
  planned: { text: "Запланирован", color: "#0369a1" },
  active: { text: "Идёт сейчас", color: "#15803d" },
  completed: { text: "Завершён", color: "#475569" },
  cancelled: { text: "Отменён", color: "#b91c1c" },
};

const TOURNAMENT_FORMAT_LIST = [
  {
    id: "round_robin_1",
    title: "Круговой турнир (1 круг)",
    shortTitle: "1 круг",
    minTeams: 2,
    desc: "Каждый с каждым 1 раз. Победитель определяется по набранным очкам.",
  },
  {
    id: "round_robin_2",
    title: "Круговой турнир (2 круга)",
    shortTitle: "2 круга",
    minTeams: 2,
    desc: "Мини-чемпионат в 2 круга со сменой хозяев поля.",
  },
  {
    id: "league_final",
    title: "Гладкий этап + Финал",
    shortTitle: "Лига + Финал",
    minTeams: 3,
    desc: "Общий круг, затем 1-е и 2-е место играют Финал (и опц. за 3-е место).",
  },
  {
    id: "groups_playoff",
    title: "Группы + Плей-офф",
    shortTitle: "Группы + ПО",
    minTeams: 4,
    desc: "2–4 группы по круговой системе и выход лучших в сетку плей-офф.",
  },
  {
    id: "knockout",
    title: "Плей-офф на выбывание",
    shortTitle: "На вылет",
    minTeams: 2,
    desc: "Кубковая сетка на вылет из 1 или 2 матчей на каждой стадии до финала.",
  },
  {
    id: "swiss",
    title: "Швейцарская система",
    shortTitle: "Швейцарка",
    minTeams: 4,
    desc: "Пары подбираются в каждом туре по текущим очкам без повторов.",
  },
];

const TIE_BREAKER_LABELS: Record<string, string> = {
  none: "Обычная ничья в группе (3/1/0), в ПО — пенальти",
  penalties_bonus: "Ничья → пенальти (победа 2 очка, пораж. 1)",
  extra_then_penalties: "Доп. время (2×15) + пенальти",
  penalties: "Сразу серия пенальти при ничьей",
};

const DURATION_LABELS: Record<string, string> = {
  "2x45": "2×45 мин (стандарт)",
  "2x40": "2×40 мин",
  "2x35": "2×35 мин (сборы)",
  "2x30": "2×30 мин (экспресс)",
  "3x30": "3×30 мин (контрольный)",
};

function describeTournamentFormat(trn: any): string {
  const fmtId = String(trn?.formatType || "round_robin_1");
  const cfg = trn?.formatConfig || {};
  const base = TOURNAMENT_FORMAT_LIST.find((f) => f.id === fmtId)?.title || trn?.formatTitle || "Круговой турнир";
  const parts: string[] = [base];
  if (fmtId === "groups_playoff") {
    parts.push(`${cfg.groupCount || 2} гр.${cfg.groupLegs === 2 ? " (2 кр.)" : ""}, выход по ${cfg.advancePerGroup || 2}`);
  } else if (fmtId === "knockout") {
    parts.push(cfg.playoffLegs === 2 ? "по 2 матча" : "1 матч");
  } else if (fmtId === "swiss") {
    parts.push(`${cfg.swissRounds || 4} туров${cfg.swissPlayoffTop ? ` + Топ-${cfg.swissPlayoffTop}` : ""}`);
  }
  if (cfg.matchDuration && cfg.matchDuration !== "2x45") {
    parts.push(DURATION_LABELS[cfg.matchDuration] || cfg.matchDuration);
  }
  if (cfg.tieBreaker && cfg.tieBreaker !== "none") {
    parts.push(cfg.tieBreaker === "penalties_bonus" ? "пенальти 2/1" : cfg.tieBreaker === "extra_then_penalties" ? "ОТ + пен." : "сразу пен.");
  }
  return parts.join(" · ");
}

async function renderClubCampsTab(
  cb: HTMLElement,
  clubData: any,
  onRefreshClub: () => void,
  helpers: CampsClientHelpers
) {
  ensureCampsStyles();
  const tid = clubData?.team?.id;
  const withT = (obj: any = {}) => (tid ? { ...obj, teamId: tid } : obj);
  const queryTid = tid ? `?teamId=${encodeURIComponent(tid)}` : "";

  cb.innerHTML = `<div class="panel">Загружаем сборы и приглашения на турниры...</div>`;
  let data: any;
  try {
    data = await helpers.api("/club/camps" + queryTid);
  } catch (err: any) {
    cb.innerHTML = `<div class="panel warn">${esc(err?.message || "Не удалось загрузить сборы")}</div>`;
    return;
  }

  const roster: any[] = data.roster || [];
  const destinations: any[] = data.destinations || [];
  const camps: any[] = data.camps || [];
  const tournaments: any[] = data.tournaments || [];
  const teamInfo = data.team || {};
  const seasonBreak = data.seasonBreak || null;
  const sbActive = !!seasonBreak?.active;
  const sbType = seasonBreak?.type === "summer" ? "summer" : (seasonBreak?.type === "winter" ? "winter" : null);
  const defaultGameDate = String(data.gameDate || "2026-12-15");
  // Default winter dates (mid-Jan) or summer dates (late Jun)
  const defaultWinterStart = (sbActive && sbType === "winter" && seasonBreak.startDate)
    ? seasonBreak.startDate
    : (defaultGameDate > "2027-01-10" ? defaultGameDate : "2027-01-12");
  const defaultSummerStart = (sbActive && sbType === "summer" && seasonBreak.startDate)
    ? seasonBreak.startDate
    : (seasonBreak?.summerWindow?.start || "2027-06-22");
  const initialCampType: "winter" | "summer" = sbType === "summer" ? "summer" : "winter";
  const initialStartDate = initialCampType === "summer" ? defaultSummerStart : defaultWinterStart;
  const state = {
    campType: initialCampType,
    placeMode: "preset" as "preset" | "custom",
    presetId: destinations[0]?.id || "tr_belek",
    customCountry: "ОАЭ",
    customCity: "Рас-эль-Хайма",
    customRegion: "Ближний Восток",
    regionFilter: "all",
    startDate: initialStartDate,
    endDate: addDaysIso(initialStartDate, 12),
    transport: "flight_regular",
    hotelTier: "business_4",
    hotelName: "",
    pitchTier: "pro_complex",
    cateringTier: "sport_buffet",
    medicalTier: "physio_pro",
    focus: "fitness",
    customFocus: "",
    staffCount: Number(data.staffCount || 8),
    title: "",
    note: "",
    playerSearch: "",
    selectedPlayerIds: new Set<string>(
      roster.filter((p) => p.available).map((p) => p.id)
    ),
    quote: null as any,
    quoteError: "",
  };
  if (!state.selectedPlayerIds.size && roster.length) {
    roster.forEach((p) => state.selectedPlayerIds.add(p.id));
  }

  const pendingInvites = tournaments.filter((t) => t.invitation?.status === "pending");
  const activeCampsCount = camps.filter((c) => c.status !== "cancelled").length;
  const sbBannerHtml = sbActive && sbType ? `
    <div class="panel" style="margin:0;border-left:4px solid ${sbType === "winter" ? "#0284c7" : "#d97706"};background:${sbType === "winter" ? "linear-gradient(90deg,#f0f9ff,#e0f2fe)" : "linear-gradient(90deg,#f0fdf4,#fef3c7)"}">
      <div class="row sp" style="gap:10px;flex-wrap:wrap">
        <div>
          <div style="font-weight:800;font-size:14.5px;color:${sbType === "winter" ? "#0c4a6e" : "#78350f"}">
            ${sbType === "winter" ? "❄️" : "☀️"} ${esc(seasonBreak.title || (sbType === "winter" ? "Официальная зимняя пауза открыта!" : "Официальная летняя пауза открыта!"))}
          </div>
          <div class="small" style="color:${sbType === "winter" ? "#075985" : "#92400e"};margin-top:3px">
            Официальный период паузы: <b>${fmtDateRu(seasonBreak.startDate)} — ${fmtDateRu(seasonBreak.endDate)}</b>${seasonBreak.durationDays ? ` (${seasonBreak.durationDays} дн.)` : ""} · Формируйте сборы, отвечайте на приглашения в турниры и планируйте спарринги.
          </div>
        </div>
        <span class="tag" style="background:#fff;font-weight:700;color:${sbType === "winter" ? "#0369a1" : "#b45309"}">${sbType === "winter" ? "❄️ Зимняя пауза активна" : "☀️ Летняя пауза активна"}</span>
      </div>
    </div>
  ` : (seasonBreak ? `
    <div class="panel" style="margin:0;background:#f8fafc;border:1px solid var(--line)">
      <div class="row sp" style="gap:10px;flex-wrap:wrap">
        <div class="small" style="color:var(--muted)">
          <b>Календарь пауз сезона:</b>
          ${seasonBreak.winterConfig?.enabled !== false
            ? `❄️ Зима (после ${seasonBreak.winterConfig?.afterRound || 18}-го тура, ${seasonBreak.winterConfig?.durationDays || 76} дн.): <b>${fmtDateRu(seasonBreak.winterWindow?.start)} — ${fmtDateRu(seasonBreak.winterWindow?.end)}</b>`
            : `❄️ Зима отключена`} ·
          ${seasonBreak.summerConfig?.enabled !== false
            ? `☀️ Лето (после ${seasonBreak.summerConfig?.afterRound || 30}-го тура, ${seasonBreak.summerConfig?.durationDays || 38} дн.): <b>${fmtDateRu(seasonBreak.summerWindow?.start)} — ${fmtDateRu(seasonBreak.summerWindow?.end)}</b>`
            : `☀️ Лето отключено`}
        </div>
        <span class="tag">Заблаговременное бронирование открыто</span>
      </div>
    </div>
  ` : "");

  cb.innerHTML = `
    <div class="cmp-wrap">
      ${sbBannerHtml}
      <div class="cmp-hero">
        <div>
          <div class="cmp-hero-eyebrow">Межсезонье · Зимние и летние сборы и турниры</div>
          <h2 class="cmp-hero-title">Сборы в любой точке Земли и турниры пауз</h2>
          <div class="cmp-hero-sub">
            Планируйте один или несколько выездов: выбирайте страну, город, даты, отель, перелёт и точный состав игроков.
            Принимайте или отклоняйте приглашения администрации на зимние и летние турниры.
          </div>
        </div>
        <div class="cmp-kpis">
          <div class="cmp-kpi">
            <div class="cmp-kpi-lbl">Баланс клуба</div>
            <div class="cmp-kpi-val">${esc(teamInfo.formattedBudget || fmtEur(teamInfo.budget))}</div>
          </div>
          <div class="cmp-kpi">
            <div class="cmp-kpi-lbl">Сборов оформлено</div>
            <div class="cmp-kpi-val">${activeCampsCount}</div>
          </div>
          <div class="cmp-kpi">
            <div class="cmp-kpi-lbl">Приглашения</div>
            <div class="cmp-kpi-val">${pendingInvites.length}</div>
          </div>
        </div>
      </div>

      ${tournaments.length ? `
      <div class="cmp-section" id="cmp_tournaments_sec">
        <div class="cmp-sec-hdr">
          <h3 class="cmp-sec-title">Приглашения и участие в зимних / летних турнирах (${tournaments.length})</h3>
          <span class="muted small">Клуб самостоятельно решает участвовать или отказаться · перелёт и проживание оплачиваются отдельно</span>
        </div>
        <div style="display:flex;flex-direction:column;gap:10px">
          ${tournaments.map((trn) => {
            const inv = trn.invitation || {};
            const st = inv.status || "pending";
            const stText = st === "accepted" ? "Участие подтверждено" : st === "declined" ? "Вы отказались" : "Ожидает решения клуба";
            const stColor = st === "accepted" ? "#15803d" : st === "declined" ? "#64748b" : "#b45309";
            const cardCls = st === "accepted" ? "accepted" : st === "declined" ? "declined" : "";
            return `
              <div class="cmp-invite-card ${cardCls}">
                <div class="row sp" style="flex-wrap:wrap;gap:10px;align-items:flex-start">
                  <div>
                    <div class="cmp-meta-line" style="margin-bottom:4px">
                      <span>${trn.pauseType === "winter" ? "❄️ Зимний турнир" : "☀️ Летний турнир"}</span>
                      <span aria-hidden="true">·</span>
                      <span>${esc(trn.country)}, г. ${esc(trn.city)}</span>
                      <span aria-hidden="true">·</span>
                      <span>${fmtDateRu(trn.startDate)} — ${fmtDateRu(trn.endDate)}</span>
                      <span aria-hidden="true">·</span>
                      <span style="font-weight:700;color:${stColor}">${stText}</span>
                    </div>
                    <div style="font:700 17px Onest,sans-serif;color:var(--deep)">${esc(trn.name)}</div>
                    <div class="small" style="margin-top:3px;color:var(--green);font-weight:600">
                      Формат: ${esc(describeTournamentFormat(trn))}
                    </div>
                    <div class="muted small" style="margin-top:3px">
                      Арена: ${esc(trn.stadium)} · Выезд: ${esc(trn.previewTravel?.originCity || teamInfo.city)}${trn.previewTravel?.departingCamp ? ` (сборы)` : ""} → ${esc(trn.city)}, ~${Number(trn.previewTravel?.distKm || 0).toLocaleString("ru-RU")} км (${trn.previewTravel?.nights || 3} ноч.)
                      ${trn.prizePool > 0 ? ` · Призовой фонд: <b>${fmtEur(trn.prizePool)}</b>` : ""}
                    </div>
                    ${trn.description ? `<div class="small" style="margin-top:4px;color:var(--ink)">${esc(trn.description)}</div>` : ""}
                    <div class="small muted" style="margin-top:6px">
                      Подтвердили (${trn.confirmedTeams?.length || 0}): ${(trn.confirmedTeams || []).map((tm: any) => esc(tm.name)).join(", ") || "пока нет"}
                      ${trn.pendingTeamsCount ? ` · Ждут ответа: ${trn.pendingTeamsCount}` : ""}
                      ${trn.declinedTeamsCount ? ` · Отказались: ${trn.declinedTeamsCount}` : ""}
                    </div>
                    ${trn.invitesCloseAtMsk ? `
                      <div class="small" style="margin-top:4px;color:${trn.invitesClosedProcessed ? "#b91c1c" : "#0369a1"};font-weight:600">
                        ⏰ ${trn.invitesClosedProcessed
                          ? `Приём заявок закрыт (${fmtDateRu(trn.invitesCloseAtMsk.slice(0, 10))} ${esc(trn.invitesCloseAtMsk.slice(11, 16))} МСК)`
                          : `Заявки принимаются до ${fmtDateRu(trn.invitesCloseAtMsk.slice(0, 10))} ${esc(trn.invitesCloseAtMsk.slice(11, 16))} МСК (после этого ожидающие отклоняются автоматически)`}
                      </div>
                    ` : ""}
                    ${st === "pending" && trn.status === "scheduled" ? `
                      <div class="small" style="margin-top:4px;color:#0f766e;font-weight:600">
                        🔄 Расписание турнира уже создано и автоматически подстроится под ваш клуб при принятии приглашения.
                      </div>
                    ` : ""}
                    ${inv.travelPlan ? `
                      <div class="small" style="margin-top:6px;color:#166534;font-weight:600">
                        Выезд оплачен: ${esc(inv.travelPlan.hotelName)} · ${inv.travelPlan.squadPlayerIds?.length || 0} игр. · ${fmtEur(inv.travelPlan.totalCost)}
                        ${inv.travelPlan.linkedCampId ? " (выезд с базы сборов)" : ""}
                      </div>
                    ` : ""}
                    ${st === "declined" && inv.declineReason ? `<div class="small muted" style="margin-top:4px">Причина отказа: ${esc(inv.declineReason)}</div>` : ""}
                  </div>
                  <div class="row" style="gap:8px;flex-wrap:wrap;flex-shrink:0">
                    ${st === "pending" && !(trn.invitesCloseAtMs && Date.now() >= Number(trn.invitesCloseAtMs)) ? `
                      <button type="button" class="btn" data-trn-accept="${esc(trn.id)}">Принять участие и оформить дорогу</button>
                      <button type="button" class="btn alt" data-trn-decline="${esc(trn.id)}">Отказаться</button>
                    ` : st === "accepted" ? `
                      <button type="button" class="btn alt sm" data-trn-accept="${esc(trn.id)}">Изменить логистику / состав</button>
                      ${(trn.status === "scheduled" || trn.status === "finished") ? `<a href="#/tournaments/${esc(trn.id)}" class="btn sm">Таблица и матчи</a>` : ""}
                    ` : ""}
                  </div>
                </div>
              </div>
            `;
          }).join("")}
        </div>
      </div>` : ""}

      <div class="cmp-section" id="cmp_booked_sec">
        <div class="cmp-sec-hdr">
          <h3 class="cmp-sec-title">Запланированные и проведённые сборы команды (${camps.length})</h3>
          <span class="muted small">Можно организовать несколько сборов за зиму и лето (включая игроков, которые едут и кто остаётся)</span>
        </div>
        ${camps.length ? `
          <div style="display:flex;flex-direction:column;gap:10px">
            ${camps.map((c) => {
              const stMeta = CAMP_STATUS_LABELS[c.status] || CAMP_STATUS_LABELS.planned;
              const takenNames = (c.playerIds || [])
                .map((pid: string) => roster.find((p) => p.id === pid)?.name)
                .filter(Boolean);
              const leftList = c.excludedPlayers || [];
              return `
                <div class="cmp-camp-card" style="${c.status === "cancelled" ? "opacity:.65" : ""}">
                  <div class="row sp" style="flex-wrap:wrap;gap:10px;align-items:flex-start">
                    <div>
                      <div class="cmp-meta-line" style="margin-bottom:4px">
                        <span>${c.campType === "winter" ? "❄️ Зимние сборы" : "☀️ Летние сборы"}</span>
                        <span aria-hidden="true">·</span>
                        <span>${fmtDateRu(c.startDate)} — ${fmtDateRu(c.endDate)} (${c.nights} ноч.)</span>
                        <span aria-hidden="true">·</span>
                        <span style="font-weight:700;color:${stMeta.color}">${stMeta.text}</span>
                      </div>
                      <div style="font:700 16px Onest,sans-serif;color:var(--deep)">${esc(c.title || `${c.city}, ${c.country}`)}</div>
                      <div class="small muted" style="margin-top:3px">
                        📍 ${esc(c.country)}, г. ${esc(c.city)} (~${Number(c.distKm || 0).toLocaleString("ru-RU")} км от г. ${esc(c.originCity)}) · 🏨 ${esc(c.hotelName)}
                      </div>
                      <div class="small" style="margin-top:4px;color:var(--ink)">
                        Направление: <b>${esc(c.focusLabel || c.customFocus || FOCUS_LABELS[c.focus] || c.focus)}</b> · Делегация: <b>${c.playerIds?.length || 0}</b> игроков + <b>${c.staffCount}</b> штаб · Стоимость: <b>${fmtEur(c.totalCost)}</b>
                        ${c.refundedAmount ? ` · Возврат: <b style="color:#15803d">+${fmtEur(c.refundedAmount)}</b>` : ""}
                      </div>
                      <div class="small muted" style="margin-top:6px;line-height:1.45">
                        <b>Едут на сбор (${takenNames.length}):</b> ${takenNames.slice(0, 14).map(esc).join(", ")}${takenNames.length > 14 ? ` и ещё ${takenNames.length - 14}` : ""}
                        ${leftList.length ? `<br><b>Не едут / остаются на базе (${leftList.length}):</b> ${leftList.slice(0, 8).map((x: any) => esc(roster.find((p) => p.id === x.id)?.name || x.id)).join(", ")}${leftList.length > 8 ? ` и ещё ${leftList.length - 8}` : ""}` : ""}
                      </div>
                    </div>
                    <div class="row" style="gap:8px;flex-wrap:wrap;flex-shrink:0">
                      ${c.status === "planned" || c.status === "active" ? `<button type="button" class="btn alt sm" data-camp-edit-squad="${esc(c.id)}">Состав на сбор</button>` : ""}
                      ${c.status === "planned" ? `<button type="button" class="btn alt sm" style="color:#b91c1c;border-color:#fca5a5" data-camp-cancel="${esc(c.id)}">Отменить сбор</button>` : ""}
                    </div>
                  </div>
                </div>
              `;
            }).join("")}
          </div>
        ` : `<div class="empty">Пока не оформлено ни одного сбора. Создайте первый зимний или летний сбор ниже.</div>`}
      </div>

      <div class="cmp-section" id="cmp_builder_sec">
        <div class="cmp-sec-hdr">
          <h3 class="cmp-sec-title">Организовать новый сбор (любое место на Земле)</h3>
          <div class="cmp-seg" id="cmp_season_seg">
            <button type="button" data-camp-season="winter" class="${state.campType === "winter" ? "on" : ""}">❄️ Зимние сборы</button>
            <button type="button" data-camp-season="summer" class="${state.campType === "summer" ? "on" : ""}">☀️ Летние сборы</button>
          </div>
        </div>

        <div class="cmp-grid-2">
          <div style="display:flex;flex-direction:column;gap:14px">
            <div>
              <div class="row sp" style="margin-bottom:8px;gap:8px;flex-wrap:wrap">
                <b style="font-size:14px">1. Место проведения сборов</b>
                <div class="cmp-seg" id="cmp_place_mode_seg">
                  <button type="button" data-place-mode="preset" class="on">Базы мира (${destinations.length})</button>
                  <button type="button" data-place-mode="custom">Своё место / направление</button>
                </div>
              </div>

              <div id="cmp_preset_box">
                <div class="row" style="gap:6px;margin-bottom:8px;flex-wrap:wrap">
                  <select id="cmp_region_filter" style="font-size:13px;padding:6px 10px">
                    <option value="all">Все регионы мира</option>
                    <option value="recommended">Рекомендовано для сезона</option>
                    <option value="Турция">Турция и Кипр</option>
                    <option value="Ближний Восток">ОАЭ и Катар</option>
                    <option value="Европа">Европа и Альпы</option>
                    <option value="Россия">Россия и СНГ</option>
                    <option value="Дальние">Япония, США, Бразилия, ЮАР, Австралия</option>
                  </select>
                </div>
                <div class="cmp-dest-grid" id="cmp_dest_grid"></div>
              </div>

              <div id="cmp_custom_box" style="display:none;background:#f8fbf9;border:1px solid var(--line);border-radius:8px;padding:12px">
                <div class="small muted" style="margin-bottom:8px">Укажите любую страну и город на планете (можно вписать только город или «Страна, город») — перелёт, дистанция и отели рассчитаются автоматически.</div>
                <div class="cmp-grid-2" style="gap:8px">
                  <div>
                    <label class="small muted">Страна</label>
                    <input id="cmp_custom_country" value="${esc(state.customCountry)}" placeholder="Напр. Аргентина, Марокко, Таиланд">
                  </div>
                  <div>
                    <label class="small muted">Город / локация / направление</label>
                    <input id="cmp_custom_city" value="${esc(state.customCity)}" placeholder="Напр. Буэнос-Айрес или Испания, Марбелья">
                  </div>
                </div>
                <div style="margin-top:8px">
                  <label class="small muted">Макрорегион (для тарифов и часового пояса)</label>
                  <select id="cmp_custom_region">
                    <option value="Ближний Восток">Ближний Восток</option>
                    <option value="Европа">Европа</option>
                    <option value="Россия и СНГ">Россия и СНГ</option>
                    <option value="Азия">Азия</option>
                    <option value="Северная Америка">Северная Америка</option>
                    <option value="Южная Америка">Южная Америка</option>
                    <option value="Африка">Африка</option>
                    <option value="Океания">Океания</option>
                  </select>
                </div>
              </div>
            </div>

            <div>
              <b style="font-size:14px;display:block;margin-bottom:8px">2. Даты и программа сбора</b>
              <div class="cmp-grid-2" style="gap:8px">
                <div>
                  <label class="small muted">Дата заезда</label>
                  <input id="cmp_start_date" type="date" value="${esc(state.startDate)}">
                </div>
                <div>
                  <label class="small muted">Дата выезда</label>
                  <input id="cmp_end_date" type="date" value="${esc(state.endDate)}">
                </div>
              </div>
              <div class="row" style="gap:6px;margin-top:8px;flex-wrap:wrap">
                <span class="small muted">Длительность:</span>
                <button type="button" class="btn alt sm" data-dur-days="7">7 ночей</button>
                <button type="button" class="btn alt sm" data-dur-days="10">10 ночей</button>
                <button type="button" class="btn alt sm" data-dur-days="14">14 ночей</button>
                <button type="button" class="btn alt sm" data-dur-days="21">21 ночь</button>
              </div>
              <div class="cmp-grid-2" style="gap:8px;margin-top:8px">
                <div>
                  <label class="small muted">Направление сборов</label>
                  <select id="cmp_focus">
                    <option value="fitness">Фундамент физики и выносливости</option>
                    <option value="tactics">Тактика, прессинг и связки</option>
                    <option value="recovery">Восстановление и реабилитация</option>
                    <option value="acclimatization">Акклиматизация / среднегорье</option>
                    <option value="custom">Своё направление (написать)...</option>
                  </select>
                  <input id="cmp_custom_focus" value="${esc(state.customFocus)}" placeholder="Напр. Стандарты, прессинг и сыгранность новичков" style="display:none;margin-top:6px">
                </div>
                <div>
                  <label class="small muted">Название (необязательно)</label>
                  <input id="cmp_title" placeholder="Напр. 1-й зимний сбор в Белеке">
                </div>
              </div>
            </div>

            <div>
              <div class="row sp" style="margin-bottom:8px;gap:8px;flex-wrap:wrap">
                <b style="font-size:14px">3. Игроки на сбор (<span id="cmp_sel_count">${state.selectedPlayerIds.size}</span> / ${roster.length})</b>
                <div class="row" style="gap:4px;flex-wrap:wrap">
                  <button type="button" class="btn alt sm" id="cmp_pick_reg">Заявка</button>
                  <button type="button" class="btn alt sm" id="cmp_pick_avail">Готовые</button>
                  <button type="button" class="btn alt sm" id="cmp_pick_all">Все</button>
                  <button type="button" class="btn alt sm" id="cmp_pick_none">Снять</button>
                </div>
              </div>
              <input id="cmp_player_search" placeholder="Поиск игрока по имени или позиции..." style="margin-bottom:8px">
              <div class="cmp-roster-grid" id="cmp_roster_grid"></div>
              <div class="small muted" style="margin-top:6px">Неотмеченные игроки остаются на домашней базе клуба (и не расходуют бюджет на перелёт, отель и питание).</div>
            </div>
          </div>

          <div style="display:flex;flex-direction:column;gap:14px">
            <div>
              <b style="font-size:14px;display:block;margin-bottom:8px">4. Перелёт / дорога до места</b>
              <div class="cmp-opt-list" id="cmp_transport_list"></div>
            </div>

            <div>
              <b style="font-size:14px;display:block;margin-bottom:8px">5. Отель и тренировочная база</b>
              <div class="cmp-opt-list" id="cmp_hotel_list"></div>
              <div style="margin-top:8px">
                <input id="cmp_hotel_name" placeholder="Своё название отеля (необязательно — подставится выбранный выше)">
              </div>
            </div>

            <div class="cmp-grid-3">
              <div>
                <label class="small muted">Поля и манеж</label>
                <select id="cmp_pitch_tier">
                  <option value="standard_pitch">1 натуральное поле</option>
                  <option value="pro_complex" selected>2 поля FIFA + видеозал</option>
                  <option value="elite_center">Гибрид + манеж + бассейн</option>
                </select>
              </div>
              <div>
                <label class="small muted">Питание команды</label>
                <select id="cmp_catering_tier">
                  <option value="sport_buffet">Спортивный стол</option>
                  <option value="club_chef">Шеф-повар + нутрициолог</option>
                </select>
              </div>
              <div>
                <label class="small muted">Медицина / персонал</label>
                <select id="cmp_medical_tier">
                  <option value="standard_med">Базовая аптечка (€3.5k)</option>
                  <option value="physio_pro" selected>Мобильное физио (€12k)</option>
                  <option value="cryo_altitude">Криолаборатория (€26k)</option>
                </select>
              </div>
            </div>

            <div class="row sp" style="gap:10px;align-items:center">
              <label class="small muted" style="white-space:nowrap">Штаб в делегации (чел.):</label>
              <input id="cmp_staff_count" type="number" min="6" max="20" value="${state.staffCount}" style="width:90px">
            </div>

            <div class="cmp-ledger" id="cmp_ledger_box">
              <div class="muted small">Расчёт реальной стоимости сборов...</div>
            </div>

            <button type="button" class="btn" id="cmp_book_btn" style="padding:12px 18px;font-size:15px">
              Оплатить и забронировать сборы
            </button>
          </div>
        </div>
      </div>
    </div>
  `;

  const destGrid = cb.querySelector("#cmp_dest_grid") as HTMLElement;
  const rosterGrid = cb.querySelector("#cmp_roster_grid") as HTMLElement;
  const transportList = cb.querySelector("#cmp_transport_list") as HTMLElement;
  const hotelList = cb.querySelector("#cmp_hotel_list") as HTMLElement;
  const ledgerBox = cb.querySelector("#cmp_ledger_box") as HTMLElement;
  const bookBtn = cb.querySelector("#cmp_book_btn") as HTMLButtonElement;

  const renderDestinations = () => {
    const rf = (cb.querySelector("#cmp_region_filter") as HTMLSelectElement)?.value || "all";
    const filtered = destinations.filter((d) => {
      if (rf === "all") return true;
      if (rf === "recommended") return (d.recommendedSeasons || []).includes(state.campType);
      if (rf === "Турция") return d.country === "Турция" || d.country === "Кипр";
      if (rf === "Ближний Восток") return d.country === "ОАЭ" || d.country === "Катар";
      if (rf === "Россия") return d.country === "Россия" || d.country === "Армения" || d.country === "Узбекистан";
      if (rf === "Европа") return ["Испания", "Португалия", "Австрия", "Швейцария", "Италия", "Сербия"].includes(d.country);
      if (rf === "Дальние") return ["Япония", "США", "Бразилия", "ЮАР", "Австралия"].includes(d.country);
      return true;
    });
    destGrid.innerHTML = filtered
      .map(
        (d) => `
      <button type="button" class="cmp-dest-btn ${state.presetId === d.id ? "on" : ""}" data-dest-pick="${esc(d.id)}">
        <div style="font-weight:700;font-size:13.5px;color:var(--deep)">${esc(d.city)}, ${esc(d.country)}</div>
        <div class="small muted">${esc(d.region)}</div>
        <div class="small" style="color:#475569;margin-top:2px;line-height:1.3">${esc(d.climateNote)}</div>
      </button>
    `
      )
      .join("");
    destGrid.querySelectorAll<HTMLButtonElement>("[data-dest-pick]").forEach((btn) => {
      btn.onclick = () => {
        state.presetId = btn.dataset.destPick || "";
        renderDestinations();
        refreshQuote();
      };
    });
  };

  const renderRosterPicker = () => {
    const q = state.playerSearch.trim().toLowerCase();
    const list = roster.filter(
      (p) =>
        !q ||
        String(p.name || "").toLowerCase().includes(q) ||
        String(p.pos || "").toLowerCase().includes(q)
    );
    rosterGrid.innerHTML = list
      .map((p) => {
        const checked = state.selectedPlayerIds.has(p.id);
        return `
        <label class="cmp-player-chk ${checked ? "" : "off"}">
          <input type="checkbox" data-pid="${esc(p.id)}" ${checked ? "checked" : ""}>
          <div style="min-width:0;flex:1">
            <div style="font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(p.name)}</div>
            <div class="small muted">${esc(p.pos)}${p.age ? ` · ${p.age} л.` : ""}${!p.available ? ` · ${esc(p.unavailText || "недоступен")}` : ""}</div>
          </div>
        </label>
      `;
      })
      .join("");
    const cntEl = cb.querySelector("#cmp_sel_count");
    if (cntEl) cntEl.textContent = String(state.selectedPlayerIds.size);
    rosterGrid.querySelectorAll<HTMLInputElement>("input[data-pid]").forEach((chk) => {
      chk.onchange = () => {
        const pid = chk.dataset.pid || "";
        if (chk.checked) state.selectedPlayerIds.add(pid);
        else state.selectedPlayerIds.delete(pid);
        const cntEl2 = cb.querySelector("#cmp_sel_count");
        if (cntEl2) cntEl2.textContent = String(state.selectedPlayerIds.size);
        chk.closest(".cmp-player-chk")?.classList.toggle("off", !chk.checked);
        refreshQuote();
      };
    });
  };

  let quoteTimer: any = null;
  const refreshQuote = () => {
    clearTimeout(quoteTimer);
    quoteTimer = setTimeout(async () => {
      try {
        const payload = {
          campType: state.campType,
          presetId: state.placeMode === "preset" ? state.presetId : "",
          country: state.placeMode === "custom" ? state.customCountry : undefined,
          city: state.placeMode === "custom" ? state.customCity : undefined,
          regionHint: state.placeMode === "custom" ? state.customRegion : undefined,
          startDate: state.startDate,
          endDate: state.endDate,
          transport: state.transport,
          hotelTier: state.hotelTier,
          hotelName: state.hotelName,
          pitchTier: state.pitchTier,
          cateringTier: state.cateringTier,
          medicalTier: state.medicalTier,
          focus: state.focus,
          customFocus: state.focus === "custom" ? state.customFocus : "",
          staffCount: state.staffCount,
          playerIds: [...state.selectedPlayerIds],
        };
        const res = await helpers.api("/club/camps/quote", withT(payload));
        state.quote = res.quote;
        state.quoteError = "";
        state.transport = res.quote.transport;
        state.hotelTier = res.quote.hotelTier;
        renderQuotePanels();
      } catch (err: any) {
        state.quoteError = err?.message || "Проверьте параметры сборов";
        renderQuotePanels();
      }
    }, 120);
  };

  const renderQuotePanels = () => {
    const q = state.quote;
    if (state.quoteError) {
      ledgerBox.innerHTML = `<div style="color:#b91c1c;font-weight:600">${esc(state.quoteError)}</div>`;
      bookBtn.disabled = true;
      return;
    }
    if (!q) return;

    transportList.innerHTML = (q.transportOptions || [])
      .map(
        (opt: any) => `
      <button type="button" class="cmp-opt-row ${q.transport === opt.id ? "on" : ""}" data-tr-pick="${esc(opt.id)}" ${opt.available ? "" : "disabled"}>
        <div>
          <div style="font-weight:700;font-size:13.5px;color:var(--ink)">${esc(opt.title)}</div>
          <div class="small muted">${esc(opt.available ? opt.desc : opt.reason || "Недоступно")}</div>
        </div>
        <div style="font-weight:700;color:var(--deep);white-space:nowrap">${fmtEur(opt.totalCost)}</div>
      </button>
    `
      )
      .join("");
    transportList.querySelectorAll<HTMLButtonElement>("[data-tr-pick]").forEach((b) => {
      b.onclick = () => {
        state.transport = b.dataset.trPick || "flight_regular";
        refreshQuote();
      };
    });

    hotelList.innerHTML = (q.hotelOptions || [])
      .map((h: any) => {
        const subTotal = h.perPersonNight * q.nights * q.totalPeople;
        return `
        <button type="button" class="cmp-opt-row ${q.hotelTier === h.id ? "on" : ""}" data-ht-pick="${esc(h.id)}">
          <div>
            <div style="font-weight:700;font-size:13.5px;color:var(--ink)">${esc(h.title)}</div>
            <div class="small" style="color:var(--deep);font-weight:600">${esc(h.hotelName)} · ${fmtEur(h.perPersonNight)}/чел/ночь</div>
            <div class="small muted">${esc(h.desc)}</div>
          </div>
          <div style="font-weight:700;color:var(--deep);white-space:nowrap">${fmtEur(subTotal)}</div>
        </button>
      `;
      })
      .join("");
    hotelList.querySelectorAll<HTMLButtonElement>("[data-ht-pick]").forEach((b) => {
      b.onclick = () => {
        state.hotelTier = b.dataset.htPick || "business_4";
        refreshQuote();
      };
    });

    const curBudget = Number(teamInfo.budget || 0);
    const afterBudget = curBudget - q.totalCost;
    const enough = afterBudget >= 0;
    const needsCustomFocus = state.focus === "custom" && !state.customFocus.trim();
    bookBtn.disabled = !enough || needsCustomFocus;

    ledgerBox.innerHTML = `
      <div style="font-weight:700;font-size:14px;color:var(--deep)">
        Смета: ${esc(q.city)}, ${esc(q.country)} · ${q.nights} ноч. · ${q.playerIds.length} игр. + ${q.staffCount} штаб (${q.totalPeople} чел.)
      </div>
      <div class="small muted">Дистанция от г. ${esc(q.originCity)}: ~${Number(q.distKm).toLocaleString("ru-RU")} км · Разница во времени: ${q.timezoneShiftH} ч · Направление: <b>${esc(q.focusLabel || FOCUS_LABELS[q.focus] || q.focus)}</b></div>
      <div class="cmp-ledger-row"><span>Дорога / перелёт (туда-обратно)</span><b>${fmtEur(q.breakdown.transportCost)}</b></div>
      <div class="cmp-ledger-row"><span>Отель «${esc(q.hotelName)}»</span><b>${fmtEur(q.breakdown.hotelCost)}</b></div>
      <div class="cmp-ledger-row"><span>Аренда полей и инфраструктуры</span><b>${fmtEur(q.breakdown.pitchCost)}</b></div>
      <div class="cmp-ledger-row"><span>Спортивное питание</span><b>${fmtEur(q.breakdown.cateringCost)}</b></div>
      <div class="cmp-ledger-row"><span>Медицина и восстановление</span><b>${fmtEur(q.breakdown.medicalCost)}</b></div>
      <div class="cmp-ledger-row"><span>Автобусы на месте</span><b>${fmtEur(q.breakdown.localTransferCost)}</b></div>
      <div class="cmp-ledger-total"><span>Итого к оплате</span><span>${fmtEur(q.totalCost)}</span></div>
      ${needsCustomFocus ? `<div class="small" style="color:#b45309;font-weight:600">Введите своё направление сборов в поле слева, чтобы завершить бронирование.</div>` : ""}
      <div class="small" style="color:${enough ? "#15803d" : "#b91c1c"};font-weight:600">
        ${enough ? `Остаток бюджета после оплаты: ${fmtEur(afterBudget)}` : `Недостаточно средств! Не хватает ${fmtEur(Math.abs(afterBudget))}`}
      </div>
    `;
  };

  // Wire controls
  cb.querySelectorAll<HTMLButtonElement>("[data-camp-season]").forEach((btn) => {
    btn.onclick = () => {
      state.campType = btn.dataset.campSeason === "summer" ? "summer" : "winter";
      cb.querySelectorAll("[data-camp-season]").forEach((x) => x.classList.toggle("on", x === btn));
      const newStart = state.campType === "summer" ? defaultSummerStart : defaultWinterStart;
      state.startDate = newStart;
      state.endDate = addDaysIso(newStart, 12);
      const sd = cb.querySelector("#cmp_start_date") as HTMLInputElement;
      const ed = cb.querySelector("#cmp_end_date") as HTMLInputElement;
      if (sd) sd.value = state.startDate;
      if (ed) ed.value = state.endDate;
      refreshQuote();
    };
  });

  cb.querySelectorAll<HTMLButtonElement>("[data-place-mode]").forEach((btn) => {
    btn.onclick = () => {
      state.placeMode = btn.dataset.placeMode === "custom" ? "custom" : "preset";
      cb.querySelectorAll("[data-place-mode]").forEach((x) => x.classList.toggle("on", x === btn));
      (cb.querySelector("#cmp_preset_box") as HTMLElement).style.display = state.placeMode === "preset" ? "" : "none";
      (cb.querySelector("#cmp_custom_box") as HTMLElement).style.display = state.placeMode === "custom" ? "" : "none";
      refreshQuote();
    };
  });

  (cb.querySelector("#cmp_region_filter") as HTMLSelectElement).onchange = renderDestinations;
  (cb.querySelector("#cmp_custom_country") as HTMLInputElement).oninput = (ev) => {
    state.customCountry = (ev.target as HTMLInputElement).value;
    refreshQuote();
  };
  (cb.querySelector("#cmp_custom_city") as HTMLInputElement).oninput = (ev) => {
    state.customCity = (ev.target as HTMLInputElement).value;
    refreshQuote();
  };
  (cb.querySelector("#cmp_custom_region") as HTMLSelectElement).onchange = (ev) => {
    state.customRegion = (ev.target as HTMLSelectElement).value;
    refreshQuote();
  };

  (cb.querySelector("#cmp_start_date") as HTMLInputElement).onchange = (ev) => {
    state.startDate = (ev.target as HTMLInputElement).value;
    if (state.endDate <= state.startDate) {
      state.endDate = addDaysIso(state.startDate, 10);
      (cb.querySelector("#cmp_end_date") as HTMLInputElement).value = state.endDate;
    }
    refreshQuote();
  };
  (cb.querySelector("#cmp_end_date") as HTMLInputElement).onchange = (ev) => {
    state.endDate = (ev.target as HTMLInputElement).value;
    refreshQuote();
  };
  cb.querySelectorAll<HTMLButtonElement>("[data-dur-days]").forEach((btn) => {
    btn.onclick = () => {
      const days = Number(btn.dataset.durDays || 10);
      state.endDate = addDaysIso(state.startDate, days);
      (cb.querySelector("#cmp_end_date") as HTMLInputElement).value = state.endDate;
      refreshQuote();
    };
  });

  const customFocusInp = cb.querySelector("#cmp_custom_focus") as HTMLInputElement;
  (cb.querySelector("#cmp_focus") as HTMLSelectElement).onchange = (ev) => {
    state.focus = (ev.target as HTMLSelectElement).value;
    if (customFocusInp) {
      customFocusInp.style.display = state.focus === "custom" ? "" : "none";
      if (state.focus === "custom") customFocusInp.focus();
    }
    refreshQuote();
  };
  if (customFocusInp) {
    customFocusInp.oninput = (ev) => {
      state.customFocus = (ev.target as HTMLInputElement).value;
      refreshQuote();
    };
  }
  (cb.querySelector("#cmp_title") as HTMLInputElement).oninput = (ev) => {
    state.title = (ev.target as HTMLInputElement).value;
  };
  (cb.querySelector("#cmp_hotel_name") as HTMLInputElement).oninput = (ev) => {
    state.hotelName = (ev.target as HTMLInputElement).value;
    refreshQuote();
  };
  (cb.querySelector("#cmp_pitch_tier") as HTMLSelectElement).onchange = (ev) => {
    state.pitchTier = (ev.target as HTMLSelectElement).value;
    refreshQuote();
  };
  (cb.querySelector("#cmp_catering_tier") as HTMLSelectElement).onchange = (ev) => {
    state.cateringTier = (ev.target as HTMLSelectElement).value;
    refreshQuote();
  };
  (cb.querySelector("#cmp_medical_tier") as HTMLSelectElement).onchange = (ev) => {
    state.medicalTier = (ev.target as HTMLSelectElement).value;
    refreshQuote();
  };
  (cb.querySelector("#cmp_staff_count") as HTMLInputElement).onchange = (ev) => {
    state.staffCount = Math.min(20, Math.max(6, Number((ev.target as HTMLInputElement).value || 8)));
    refreshQuote();
  };
  (cb.querySelector("#cmp_player_search") as HTMLInputElement).oninput = (ev) => {
    state.playerSearch = (ev.target as HTMLInputElement).value;
    renderRosterPicker();
  };

  (cb.querySelector("#cmp_pick_reg") as HTMLButtonElement).onclick = () => {
    state.selectedPlayerIds = new Set(roster.filter((p) => p.inRegistration).map((p) => p.id));
    renderRosterPicker();
    refreshQuote();
  };
  (cb.querySelector("#cmp_pick_avail") as HTMLButtonElement).onclick = () => {
    state.selectedPlayerIds = new Set(roster.filter((p) => p.available).map((p) => p.id));
    renderRosterPicker();
    refreshQuote();
  };
  (cb.querySelector("#cmp_pick_all") as HTMLButtonElement).onclick = () => {
    state.selectedPlayerIds = new Set(roster.map((p) => p.id));
    renderRosterPicker();
    refreshQuote();
  };
  (cb.querySelector("#cmp_pick_none") as HTMLButtonElement).onclick = () => {
    state.selectedPlayerIds = new Set();
    renderRosterPicker();
    refreshQuote();
  };

  bookBtn.onclick = async () => {
    const r = await helpers.act(
      () =>
        helpers.api(
          "/club/camps/book",
          withT({
            campType: state.campType,
            presetId: state.placeMode === "preset" ? state.presetId : "",
            country: state.placeMode === "custom" ? state.customCountry : undefined,
            city: state.placeMode === "custom" ? state.customCity : undefined,
            regionHint: state.placeMode === "custom" ? state.customRegion : undefined,
            startDate: state.startDate,
            endDate: state.endDate,
            transport: state.transport,
            hotelTier: state.hotelTier,
            hotelName: state.hotelName,
            pitchTier: state.pitchTier,
            cateringTier: state.cateringTier,
            medicalTier: state.medicalTier,
            focus: state.focus,
            customFocus: state.focus === "custom" ? state.customFocus : "",
            staffCount: state.staffCount,
            title: state.title,
            playerIds: [...state.selectedPlayerIds],
          })
        ),
      "Сборы успешно забронированы!"
    );
    if (r) onRefreshClub();
  };

  // Cancel camp handler
  cb.querySelectorAll<HTMLButtonElement>("[data-camp-cancel]").forEach((btn) => {
    btn.onclick = async () => {
      const cid = btn.dataset.campCancel || "";
      const r = await helpers.act(
        () => helpers.api(`/club/camps/${encodeURIComponent(cid)}/cancel`, withT({})),
        "Сбор отменён, возврат зачислен на баланс клуба"
      );
      if (r) onRefreshClub();
    };
  });

  // Edit camp squad modal
  cb.querySelectorAll<HTMLButtonElement>("[data-camp-edit-squad]").forEach((btn) => {
    btn.onclick = () => {
      const cid = btn.dataset.campEditSquad || "";
      const camp = camps.find((x) => x.id === cid);
      if (!camp) return;
      const selSet = new Set<string>(camp.playerIds || []);
      const bg = document.createElement("div");
      bg.className = "cmp-modal-bg";
      bg.innerHTML = `
        <div class="cmp-modal">
          <div class="row sp" style="margin-bottom:10px">
            <h3 style="margin:0">Состав игроков на сбор: ${esc(camp.city)} (${fmtDateRu(camp.startDate)}–${fmtDateRu(camp.endDate)})</h3>
            <button type="button" class="btn alt sm" id="cmp_m_close">Закрыть</button>
          </div>
          <div class="small muted" style="margin-bottom:10px">Отметьте футболистов, которые летят на сбор. Изменение числа участников пересчитает стоимость перелёта, отеля и питания.</div>
          <div class="cmp-roster-grid" id="cmp_m_roster">
            ${roster.map((p) => `
              <label class="cmp-player-chk ${selSet.has(p.id) ? "" : "off"}">
                <input type="checkbox" data-mpid="${esc(p.id)}" ${selSet.has(p.id) ? "checked" : ""}>
                <div>
                  <div style="font-weight:600">${esc(p.name)}</div>
                  <div class="small muted">${esc(p.pos)}${!p.available ? ` · ${esc(p.unavailText || "травма/дискв.")}` : ""}</div>
                </div>
              </label>
            `).join("")}
          </div>
          <div id="cmp_m_delta" class="small" style="margin:12px 0;font-weight:600">Выбрано: ${selSet.size} игроков</div>
          <div class="row" style="gap:8px;justify-content:flex-end">
            <button type="button" class="btn alt" id="cmp_m_cancel">Отмена</button>
            <button type="button" class="btn" id="cmp_m_save">Сохранить состав на сбор</button>
          </div>
        </div>
      `;
      document.body.appendChild(bg);
      const updateDelta = async () => {
        const dEl = bg.querySelector("#cmp_m_delta") as HTMLElement;
        try {
          const qr = await helpers.api("/club/camps/quote", withT({ ...camp, playerIds: [...selSet] }));
          const diff = qr.quote.totalCost - Number(camp.paidAmount || camp.totalCost || 0);
          dEl.textContent =
            diff > 0
              ? `Выбрано: ${selSet.size} игр. · Доплата за расширение состава: ${fmtEur(diff)}`
              : diff < 0
                ? `Выбрано: ${selSet.size} игр. · Возврат (85%): +${fmtEur(Math.round(Math.abs(diff) * 0.85))}`
                : `Выбрано: ${selSet.size} игр. · Без доплаты`;
        } catch (err: any) {
          dEl.textContent = err?.message || "Ошибка расчёта";
        }
      };
      bg.querySelectorAll<HTMLInputElement>("input[data-mpid]").forEach((chk) => {
        chk.onchange = () => {
          const pid = chk.dataset.mpid || "";
          if (chk.checked) selSet.add(pid);
          else selSet.delete(pid);
          chk.closest(".cmp-player-chk")?.classList.toggle("off", !chk.checked);
          updateDelta();
        };
      });
      bg.querySelector("#cmp_m_close")?.addEventListener("click", () => bg.remove());
      bg.querySelector("#cmp_m_cancel")?.addEventListener("click", () => bg.remove());
      bg.querySelector("#cmp_m_save")?.addEventListener("click", async () => {
        const r = await helpers.act(
          () => helpers.api(`/club/camps/${encodeURIComponent(cid)}/squad`, withT({ playerIds: [...selSet] })),
          "Состав сборов обновлён"
        );
        if (r) {
          bg.remove();
          onRefreshClub();
        }
      });
    };
  });

  // Decline tournament invite
  cb.querySelectorAll<HTMLButtonElement>("[data-trn-decline]").forEach((btn) => {
    btn.onclick = () => {
      const trnId = btn.dataset.trnDecline || "";
      const trn = tournaments.find((x) => x.id === trnId);
      if (!trn) return;
      const bg = document.createElement("div");
      bg.className = "cmp-modal-bg";
      bg.innerHTML = `
        <div class="cmp-modal" style="max-width:480px">
          <h3 style="margin:0 0 8px">Отказаться от турнира «${esc(trn.name)}»?</h3>
          <div class="small muted" style="margin-bottom:10px">${esc(trn.country)}, г. ${esc(trn.city)} · ${fmtDateRu(trn.startDate)} — ${fmtDateRu(trn.endDate)}</div>
          <label class="small muted">Комментарий / причина отказа (необязательно)</label>
          <input id="cmp_dec_reason" placeholder="Например: другой график сборов или экономия бюджета" style="margin-top:4px">
          <div class="row" style="gap:8px;justify-content:flex-end;margin-top:14px">
            <button type="button" class="btn alt" id="cmp_dec_cancel">Назад</button>
            <button type="button" class="btn" style="background:#b91c1c" id="cmp_dec_confirm">Подтвердить отказ</button>
          </div>
        </div>
      `;
      document.body.appendChild(bg);
      bg.querySelector("#cmp_dec_cancel")?.addEventListener("click", () => bg.remove());
      bg.querySelector("#cmp_dec_confirm")?.addEventListener("click", async () => {
        const reason = (bg.querySelector("#cmp_dec_reason") as HTMLInputElement)?.value || "";
        const r = await helpers.act(
          () => helpers.api(`/club/tournaments/${encodeURIComponent(trnId)}/decline`, withT({ reason })),
          "Приглашение отклонено"
        );
        if (r) {
          bg.remove();
          onRefreshClub();
        }
      });
    };
  });

  // Accept tournament invite & pay for travel
  cb.querySelectorAll<HTMLButtonElement>("[data-trn-accept]").forEach((btn) => {
    btn.onclick = async () => {
      const trnId = btn.dataset.trnAccept || "";
      const trn = tournaments.find((x) => x.id === trnId);
      if (!trn) return;

      const prevPlan = trn.invitation?.travelPlan;
      const trnAvMap: Record<string, { available: boolean; unavailText: string }> = trn.rosterAvail || {};
      const isTrnRosterAvail = (p: any) => (trnAvMap[p.id] ? !!trnAvMap[p.id].available : !!p.available);
      const trnRosterUnavailWhy = (p: any) => (trnAvMap[p.id] ? trnAvMap[p.id].unavailText : p.unavailText) || "недоступен";
      const trState = {
        mode: prevPlan?.mode || (trn.previewTravel?.overlappingCamp ? "from_camp" : "flight_regular"),
        hotelTier: prevPlan?.hotelTier || "business_4",
        hotelName: prevPlan?.hotelName || "",
        squadPlayerIds: new Set<string>(
          prevPlan?.squadPlayerIds?.length
            ? prevPlan.squadPlayerIds
            : roster.filter((p) => isTrnRosterAvail(p)).slice(0, 25).map((p) => p.id)
        ),
        quote: null as any,
      };
      if (!trState.squadPlayerIds.size && roster.length) {
        roster.forEach((p) => trState.squadPlayerIds.add(p.id));
      }

      const bg = document.createElement("div");
      bg.className = "cmp-modal-bg";
      bg.innerHTML = `
        <div class="cmp-modal">
          <div class="row sp" style="margin-bottom:8px">
            <div>
              <h3 style="margin:0">Участие и дорога на турнир «${esc(trn.name)}»</h3>
              <div class="small muted">${esc(trn.country)}, г. ${esc(trn.city)} · ${fmtDateRu(trn.startDate)} — ${fmtDateRu(trn.endDate)}</div>
            </div>
            <button type="button" class="btn alt sm" id="cmp_t_close">Закрыть</button>
          </div>
          <div id="cmp_t_camp_note"></div>
          <div class="cmp-grid-2" style="margin-top:12px">
            <div>
              <b style="font-size:13.5px;display:block;margin-bottom:6px">Способ добраться до турнира</b>
              <div class="cmp-opt-list" id="cmp_t_modes"></div>
              <div id="cmp_t_hotel_wrap" style="margin-top:10px">
                <b style="font-size:13.5px;display:block;margin-bottom:6px">Размещение команды</b>
                <div class="cmp-opt-list" id="cmp_t_hotels"></div>
              </div>
            </div>
            <div>
              <b style="font-size:13.5px;display:block;margin-bottom:6px">Заявка игроков на турнир (<span id="cmp_t_cnt">${trState.squadPlayerIds.size}</span>)</b>
              <div class="cmp-roster-grid" id="cmp_t_roster" style="max-height:260px">
                ${roster.map((p) => {
                  const ok = isTrnRosterAvail(p);
                  return `
                  <label class="cmp-player-chk ${trState.squadPlayerIds.has(p.id) ? "" : "off"}">
                    <input type="checkbox" data-tpid="${esc(p.id)}" ${trState.squadPlayerIds.has(p.id) ? "checked" : ""}>
                    <div>
                      <div style="font-weight:600">${esc(p.name)}</div>
                      <div class="small muted">${esc(p.pos)}${!ok ? ` · ${esc(trnRosterUnavailWhy(p))}` : ""}</div>
                    </div>
                  </label>
                `;
                }).join("")}
              </div>
              <div class="cmp-ledger" id="cmp_t_ledger" style="margin-top:10px">Расчёт выезда...</div>
              <button type="button" class="btn" id="cmp_t_confirm" style="width:100%;margin-top:10px;padding:11px">Подтвердить участие и оплатить</button>
            </div>
          </div>
        </div>
      `;
      document.body.appendChild(bg);

      const refreshTrQuote = async () => {
        try {
          const res = await helpers.api(
            `/club/tournaments/${encodeURIComponent(trnId)}/quote-travel`,
            withT({
              mode: trState.mode,
              hotelTier: trState.hotelTier,
              hotelName: trState.hotelName,
              squadPlayerIds: [...trState.squadPlayerIds],
            })
          );
          const q = res.quote;
          trState.quote = q;
          trState.mode = q.mode;
          trState.hotelTier = q.hotelTier;

          const noteEl = bg.querySelector("#cmp_t_camp_note") as HTMLElement;
          noteEl.innerHTML = q.overlappingCamp
            ? `<div class="panel" style="background:#f0fdf4;border-color:#86efac;padding:10px 12px;margin-bottom:0">
                <b>Команда уже на сборах рядом!</b> В эти даты у вас оформлен сбор в г. ${esc(q.overlappingCamp.city)} («${esc(q.overlappingCamp.hotelName)}»). Можно доехать местным трансфером без повторной оплаты перелёта и отеля.
              </div>`
            : q.departingCamp
              ? `<div class="panel" style="background:#eff6ff;border-color:#93c5fd;padding:10px 12px;margin-bottom:0">
                  <b>Отправление с текущих сборов:</b> в даты турнира команда базируется в г. ${esc(q.departingCamp.city)} (${esc(q.departingCamp.country)}, «${esc(q.departingCamp.hotelName)}»). Маршрут и стоимость дороги рассчитаны от текущего местоположения (${esc(q.originCity)} → ${esc(q.destCity)}, ${q.distKm} км).
                </div>`
              : "";

          const modesEl = bg.querySelector("#cmp_t_modes") as HTMLElement;
          modesEl.innerHTML = (q.transportOptions || [])
            .map(
              (m: any) => `
            <button type="button" class="cmp-opt-row ${q.mode === m.id ? "on" : ""}" data-tm="${esc(m.id)}" ${m.available ? "" : "disabled"}>
              <div>
                <div style="font-weight:700;font-size:13px">${esc(m.title)}</div>
                <div class="small muted">${esc(m.available ? m.desc : m.reason || "Недоступно")}</div>
              </div>
              <div style="font-weight:700;white-space:nowrap">${fmtEur(m.totalCost)}</div>
            </button>
          `
            )
            .join("");
          modesEl.querySelectorAll<HTMLButtonElement>("[data-tm]").forEach((b) => {
            b.onclick = () => {
              trState.mode = b.dataset.tm || "flight_regular";
              refreshTrQuote();
            };
          });

          const hotelWrap = bg.querySelector("#cmp_t_hotel_wrap") as HTMLElement;
          hotelWrap.style.display = q.mode === "from_camp" ? "none" : "";
          const hotelsEl = bg.querySelector("#cmp_t_hotels") as HTMLElement;
          hotelsEl.innerHTML = (q.hotelOptions || [])
            .map((h: any) => {
              const cost = h.perPersonNight * q.nights * q.totalPeople;
              return `
              <button type="button" class="cmp-opt-row ${q.hotelTier === h.id ? "on" : ""}" data-th="${esc(h.id)}">
                <div>
                  <div style="font-weight:700;font-size:13px">${esc(h.title)}</div>
                  <div class="small muted">${esc(h.hotelName)}</div>
                </div>
                <div style="font-weight:700;white-space:nowrap">${fmtEur(cost)}</div>
              </button>
            `;
            })
            .join("");
          hotelsEl.querySelectorAll<HTMLButtonElement>("[data-th]").forEach((b) => {
            b.onclick = () => {
              trState.hotelTier = b.dataset.th || "business_4";
              refreshTrQuote();
            };
          });

          const prevPaid = Number(prevPlan?.paidAmount || 0);
          const delta = q.totalCost - prevPaid;
          const enough = Number(teamInfo.budget || 0) >= delta;
          const confBtn = bg.querySelector("#cmp_t_confirm") as HTMLButtonElement;
          confBtn.disabled = !enough;
          confBtn.textContent =
            delta > 0
              ? `Подтвердить участие и оплатить ${fmtEur(delta)}`
              : delta < 0
                ? `Сохранить изменения (возврат ${fmtEur(Math.abs(delta))})`
                : "Подтвердить участие";

          (bg.querySelector("#cmp_t_ledger") as HTMLElement).innerHTML = `
            <div class="cmp-ledger-row"><span>Дорога (${esc(q.originCity)} → ${esc(q.destCity)}, ${q.distKm} км)</span><b>${fmtEur(q.breakdown.transportCost)}</b></div>
            <div class="cmp-ledger-row"><span>Отель (${q.nights} ноч. × ${q.totalPeople} чел.)</span><b>${fmtEur(q.breakdown.hotelCost)}</b></div>
            <div class="cmp-ledger-row"><span>Турнирная логистика</span><b>${fmtEur(q.breakdown.localLogisticsCost)}</b></div>
            <div class="cmp-ledger-total"><span>Итого выезд</span><span>${fmtEur(q.totalCost)}</span></div>
            ${!enough ? `<div class="small" style="color:#b91c1c;font-weight:600">Недостаточно средств на балансе клуба (${fmtEur(teamInfo.budget)})</div>` : ""}
          `;
        } catch (err: any) {
          (bg.querySelector("#cmp_t_ledger") as HTMLElement).innerHTML = `<span style="color:#b91c1c">${esc(err?.message || "Ошибка")}</span>`;
        }
      };

      bg.querySelectorAll<HTMLInputElement>("input[data-tpid]").forEach((chk) => {
        chk.onchange = () => {
          const pid = chk.dataset.tpid || "";
          if (chk.checked) trState.squadPlayerIds.add(pid);
          else trState.squadPlayerIds.delete(pid);
          chk.closest(".cmp-player-chk")?.classList.toggle("off", !chk.checked);
          const cnt = bg.querySelector("#cmp_t_cnt");
          if (cnt) cnt.textContent = String(trState.squadPlayerIds.size);
          refreshTrQuote();
        };
      });
      bg.querySelector("#cmp_t_close")?.addEventListener("click", () => bg.remove());
      bg.querySelector("#cmp_t_confirm")?.addEventListener("click", async () => {
        const r = await helpers.act(
          () =>
            helpers.api(
              `/club/tournaments/${encodeURIComponent(trnId)}/accept`,
              withT({
                mode: trState.mode,
                hotelTier: trState.hotelTier,
                hotelName: trState.hotelName,
                squadPlayerIds: [...trState.squadPlayerIds],
              })
            ),
          "Участие в турнире подтверждено, дорога оплачена!"
        );
        if (r) {
          bg.remove();
          onRefreshClub();
        }
      });

      refreshTrQuote();
    };
  });

  renderDestinations();
  renderRosterPicker();
  refreshQuote();
}

async function renderAdminTournamentsTab(
  ab: HTMLElement,
  helpers: CampsClientHelpers & {
    refreshAdmin: () => void;
    campsTabEnabled?: boolean;
    seasonBreak?: any;
    onStartSeasonBreak?: (type: "winter" | "summer") => void;
    onEndSeasonBreak?: () => void;
  }
) {
  ensureCampsStyles();
  const campsTabEnabled = !!helpers.campsTabEnabled;
  const sb = helpers.seasonBreak || null;
  ab.innerHTML = `<div class="panel">Загружаем турниры и сборы команд...</div>`;
  const [tData, campsData] = await Promise.all([
    helpers.api("/tournaments").catch(() => ({ tournaments: [] })),
    helpers.api("/admin/camps").catch(() => ({ camps: [] })),
  ]);
  const trns: any[] = tData.tournaments || [];
  const allCamps: any[] = campsData.camps || [];
  const teams = (helpers.getTeams ? helpers.getTeams() : []) || [];

  const quickPlaces = [
    { label: "Белек, Турция", country: "Турция", city: "Белек", stadium: "Gloria Sports Arena" },
    { label: "Абу-Даби, ОАЭ", country: "ОАЭ", city: "Абу-Даби", stadium: "Al Nahyan Stadium" },
    { label: "Дубай, ОАЭ", country: "ОАЭ", city: "Дубай", stadium: "Nad Al Sheba Complex" },
    { label: "Доха, Катар", country: "Катар", city: "Доха", stadium: "Aspire Zone Stadium" },
    { label: "Марбелья, Испания", country: "Испания", city: "Марбелья", stadium: "Marbella Football Center" },
    { label: "Сочи, Россия", country: "Россия", city: "Сочи", stadium: "Фишт / Сириус" },
    { label: "Зеефельд, Австрия", country: "Австрия", city: "Зеефельд", stadium: "Seefeld Arena" },
  ];

  let compFilter = "all";
  let teamSearch = "";
  const selectedIds = new Set<string>();
  let selectedFormat = "round_robin_1";

  const sbCardCls = sb?.active ? (sb.type === "winter" ? "is-winter" : "is-summer") : "";
  const sbControlHtml = `
    <div class="sb-admin-card ${sbCardCls}">
      <div class="row sp" style="gap:12px;flex-wrap:wrap;align-items:flex-start">
        <div style="flex:1;min-width:260px">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:4px">
            <h3 style="margin:0">❄️ Зимняя и ☀️ Летняя пауза в игре</h3>
            ${sb?.active
              ? `<span class="tag" style="background:${sb.type === "winter" ? "#0284c7" : "#d97706"};color:#fff;border-color:transparent;font-weight:700">${sb.type === "winter" ? "❄️ Зимняя пауза активна" : "☀️ Летняя пауза активна"}</span>`
              : `<span class="tag">Сезон идёт в обычном режиме</span>`}
          </div>
          <p class="small muted" style="margin:0;line-height:1.45">
            ${sb?.active
              ? `<b>${esc(sb.title)}</b> · Период: ${fmtDateRu(sb.startDate)} — ${fmtDateRu(sb.endDate)}. Все клубы видят официальный баннер паузы и имеют доступ к сборам, турнирам и трансферам.`
              : `Зима: <b>${fmtDateRu(sb?.winterWindow?.start || "")} — ${fmtDateRu(sb?.winterWindow?.end || "")}</b> · Лето: <b>${fmtDateRu(sb?.summerWindow?.start || "")} — ${fmtDateRu(sb?.summerWindow?.end || "")}</b>. При официальном старте автоматически открываются сборы и турниры, трансферное окно и отправляются уведомления клубам.`}
          </p>
        </div>
        <div class="row" style="gap:8px;flex-wrap:wrap">
          ${sb?.active
            ? `<button type="button" class="btn red" id="btn_trn_sb_end">▶ Завершить паузу</button>`
            : `
              <button type="button" class="btn" style="background:#0284c7;color:#fff;font-weight:700" id="btn_trn_sb_winter">❄️ Начать зимнюю паузу</button>
              <button type="button" class="btn" style="background:#d97706;color:#fff;font-weight:700" id="btn_trn_sb_summer">☀️ Начать летнюю паузу</button>
            `}
        </div>
      </div>
    </div>
  `;

  ab.innerHTML = `
    <div class="cmp-wrap">
      ${sbControlHtml}
      <div class="panel" style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;border-left:4px solid ${campsTabEnabled ? '#16a34a' : '#94a3b8'}">
        <div>
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
            <h3 style="margin:0">Вкладка «Сборы и турниры» в общем верхнем меню</h3>
            <span class="tag" style="background:${campsTabEnabled ? '#dcfce7' : '#f1f5f9'};color:${campsTabEnabled ? '#166534' : '#475569'};border-color:${campsTabEnabled ? '#86efac' : '#cbd5e1'};font-weight:700">
              ${campsTabEnabled ? '🟢 Включена (видна всем сверху)' : '🔒 Выключена (скрыта сверху)'}
            </span>
          </div>
          <p class="muted small" style="margin:4px 0 0">
            Управляет показом вкладки «Сборы и турниры» в верхнем меню для всех пользователей. Внутри раздела <b>Клуб</b> вкладка «🏕 Сборы и турниры» доступна всегда.
          </p>
        </div>
        <button type="button" class="btn ${campsTabEnabled ? 'alt' : ''}" id="btn_toggle_camps_tab">
          ${campsTabEnabled ? '🔒 Скрыть сверху' : '🟢 Показать сверху'}
        </button>
      </div>

      <div class="panel">
        <h3>Создать свой клуб (для турниров)</h3>
        <p class="muted small">Вы можете создать собственный клуб (например, зарубежный или медийный), и он сразу появится в списке участников ниже.</p>
        <div class="row" style="gap:8px;flex-wrap:wrap">
          <input id="cc_name" placeholder="Название клуба" style="flex:2;min-width:180px">
          <input id="cc_city" placeholder="Город" style="flex:1;min-width:120px">
          <input id="cc_country" placeholder="Страна" style="flex:1;min-width:120px">
          <button class="btn" id="cc_add">Создать клуб</button>
        </div>
      </div>

      <div class="panel">
        <h3 style="margin-bottom:6px">Создать зимний / летний турнир и отправить приглашения</h3>
        <p class="muted small" style="margin-top:0">
          Выбирайте любой формат турнира, настраивайте регламент матчей и отправляйте приглашения выбранным клубам.
        </p>

        <div class="row" style="gap:6px;flex-wrap:wrap;margin-bottom:10px">
          <span class="small muted">Быстрый выбор локации:</span>
          ${quickPlaces.map((qp, idx) => `<button type="button" class="btn alt sm" data-qp="${idx}">${esc(qp.label)}</button>`).join("")}
        </div>

        <div class="row" style="gap:8px;flex-wrap:wrap">
          <input id="tn_name" placeholder="Название турнира (напр. Зимний Кубок РПЛ)" style="flex:2;min-width:220px">
          <select id="tn_pause" style="width:165px">
            <option value="winter">❄️ Зимний турнир</option>
            <option value="summer">☀️ Летний турнир</option>
          </select>
          <input id="tn_country" placeholder="Страна (любая)" value="ОАЭ" style="flex:1;min-width:130px">
          <input id="tn_city" placeholder="Город (любой)" value="Абу-Даби" style="flex:1;min-width:130px">
          <input id="tn_stadium" placeholder="Стадион / комплекс" value="Al Nahyan Stadium" style="flex:1;min-width:150px">
        </div>

        <div style="margin-top:12px">
          <b style="font-size:13.5px">Формат турнира</b>
          <div class="cmp-fmt-grid" id="tn_fmt_grid">
            ${TOURNAMENT_FORMAT_LIST.map((f) => `
              <button type="button" class="cmp-fmt-card ${f.id === selectedFormat ? "on" : ""}" data-fmt="${esc(f.id)}">
                <div class="row sp" style="gap:6px">
                  <b style="font-size:13.5px;color:var(--deep)">${esc(f.title)}</b>
                  <span class="small muted">от ${f.minTeams} ком.</span>
                </div>
                <span class="small muted" style="line-height:1.35">${esc(f.desc)}</span>
              </button>
            `).join("")}
          </div>
          <div class="cmp-subcfg" id="tn_format_opts"></div>
        </div>

        <div class="row" style="gap:8px;flex-wrap:wrap;margin-top:10px">
          <div>
            <label class="small muted">Дата начала</label>
            <input id="tn_date" type="date" value="2027-01-22" style="width:155px">
          </div>
          <div>
            <label class="small muted">Дата финала (авто если пусто)</label>
            <input id="tn_end_date" type="date" value="2027-02-05" style="width:155px">
          </div>
          <div>
            <label class="small muted">Интервал туров (дн.)</label>
            <input id="tn_interval" type="number" min="1" max="7" value="3" style="width:95px">
          </div>
          <div>
            <label class="small muted">Закрытие заявок (МСК, опц.)</label>
            <input id="tn_close_msk" type="datetime-local" style="width:185px" title="В указанное время по МСК все ожидающие приглашения автоматически отклонятся">
          </div>
          <div>
            <label class="small muted">Призовой фонд (€)</label>
            <input id="tn_prize" type="number" min="0" step="50000" value="500000" style="width:140px">
          </div>
          <div style="flex:1;min-width:200px">
            <label class="small muted">Описание / регламент</label>
            <input id="tn_desc" placeholder="Например: группы + плей-офф, все матчи в ОАЭ">
          </div>
        </div>

        <div style="margin-top:12px">
          <div class="row sp" style="gap:8px;flex-wrap:wrap;margin-bottom:6px">
            <div class="small muted">Выберите команды для приглашения (<b id="tn_sel_cnt">0</b> выбрано, <span id="tn_min_hint">минимум 2</span>):</div>
            <div class="row" style="gap:6px;flex-wrap:wrap">
              <select id="tn_comp_filter" style="font-size:12.5px;padding:4px 8px">
                <option value="all">Все лиги</option>
                <option value="rpl">РПЛ</option>
                <option value="fnl">Первая лига</option>
                <option value="media">Медиалига</option>
                <option value="other">Остальные</option>
              </select>
              <input id="tn_team_search" placeholder="Поиск команды..." style="font-size:12.5px;padding:4px 8px;width:170px">
            </div>
          </div>
          <div id="tn_team_grid" style="max-height:200px;overflow:auto;border:1px solid var(--line);border-radius:8px;padding:8px;display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:5px"></div>
        </div>

        <div class="row sp" style="margin-top:12px;gap:10px;flex-wrap:wrap">
          <div class="row" style="gap:14px;flex-wrap:wrap">
            <label style="display:flex;align-items:center;gap:6px;font-size:13px;cursor:pointer">
              <input type="checkbox" id="tn_auto_ai" checked style="width:auto"> Авто-подтверждать ИИ-клубы без владельца
            </label>
            <label style="display:flex;align-items:center;gap:6px;font-size:13px;cursor:pointer">
              <input type="checkbox" id="tn_gen_now" style="width:auto"> Сразу сформировать расписание (если достаточно подтверждений)
            </label>
          </div>
          <button class="btn" id="tn_create">Создать турнир и разослать приглашения</button>
        </div>
      </div>

      <div class="panel">
        <h3>Турниры межсезонья (${trns.length})</h3>
        ${trns.length ? trns.map((tr) => {
          const invList: any[] = (tr.invitationsList || []).slice().sort((a: any, b: any) => String(a.teamName || "").localeCompare(String(b.teamName || ""), "ru"));
          const accepted = invList.filter((x) => x.status === "accepted");
          const pending = invList.filter((x) => x.status === "pending");
          const declined = invList.filter((x) => x.status === "declined");
          const fmtInfo = TOURNAMENT_FORMAT_LIST.find((f) => f.id === tr.formatType);
          const minT = fmtInfo?.minTeams || 2;
          const scheduleRounds: any[] = tr.scheduleRounds || [];
          const firstActiveRound = scheduleRounds.find((r: any) => r.status !== "done") || scheduleRounds[0] || null;
          const existingIdSet = new Set(invList.map((x: any) => x.teamId));
          const inviteCandidates = teams.filter((tm: any) => tm && !existingIdSet.has(tm.id));
          return `
          <div class="cmp-camp-card" style="margin-bottom:14px">
            <div class="row sp" style="flex-wrap:wrap;gap:10px;align-items:flex-start">
              <div style="flex:1;min-width:280px">
                <div class="cmp-meta-line" style="margin-bottom:3px">
                  <span>${tr.pauseType === "winter" ? "❄️ Зимний турнир" : "☀️ Летний турнир"}</span>
                  <span aria-hidden="true">·</span>
                  <span>${esc(tr.country)}, г. ${esc(tr.city)} (${esc(tr.stadium || "")})</span>
                  <span aria-hidden="true">·</span>
                  <span>${fmtDateRu(tr.startDate)} — ${fmtDateRu(tr.endDate || tr.startDate)}</span>
                  <span aria-hidden="true">·</span>
                  <span style="font-weight:700;color:${tr.status === "finished" ? "#15803d" : "var(--deep)"}">
                    ${tr.status === "finished" ? `Завершён${tr.championName ? ` · 🏆 ${esc(tr.championName)}` : ""}` : tr.status === "scheduled" ? `Идёт (${tr.doneCount || 0}/${tr.expectedTotalMatches || tr.fixturesCount || 0} матчей)` : "Сбор ответов от клубов"}
                  </span>
                </div>
                <b style="font-size:16px;color:var(--deep)">${esc(tr.name)}</b>
                <div class="small" style="margin-top:3px;color:var(--green);font-weight:600">
                  Формат: ${esc(describeTournamentFormat(tr))} · Туров: ${scheduleRounds.length || "—"}
                </div>
                <div class="small" style="margin-top:4px;color:var(--muted)">
                  <span style="color:#15803d;font-weight:700">✅ Приняли: ${accepted.length}</span> ·
                  <span style="color:#b45309;font-weight:700">⏳ Ждут: ${pending.length}</span> ·
                  <span style="color:#b91c1c;font-weight:700">❌ Отказ: ${declined.length}</span>
                  ${tr.scheduleAdaptedAt ? ` · <span style="color:#0f766e">🔄 Расписание авто-подстроено</span>` : ""}
                </div>
              </div>
              <div class="row" style="gap:6px;flex-wrap:wrap">
                ${accepted.length >= minT ? `<button type="button" class="btn sm" data-tngen="${esc(tr.id)}" data-tndone="${Number(tr.doneCount || 0)}">${tr.status === "scheduled" || tr.status === "finished" ? "Пересобрать расписание" : "Сформировать расписание"}</button>` : ""}
                ${tr.status === "scheduled" ? `<button type="button" class="btn alt sm" data-tnadv="${esc(tr.id)}" title="Проверить завершённость раунда и создать следующий этап">Обновить этап</button>` : ""}
                ${(tr.status === "scheduled" || tr.status === "finished") ? `<a href="#/tournaments/${esc(tr.id)}" class="btn alt sm">Открыть турнир</a>` : ""}
                <button type="button" class="btn alt sm" style="color:#b91c1c" data-tndel="${esc(tr.id)}">Удалить</button>
              </div>
            </div>

            ${scheduleRounds.length ? `
              <div style="margin-top:10px;padding:10px 12px;background:#f8fbf9;border:1px solid var(--line);border-radius:8px">
                <div class="row" style="gap:8px;flex-wrap:wrap;align-items:center">
                  <span class="small" style="font-weight:700;color:var(--deep)">📅 Перенос тура (реальное время МСК):</span>
                  <select class="trn_rs_round" data-trn-rs-round="${esc(tr.id)}" style="font-size:12.5px;padding:4px 8px;min-width:190px">
                    ${scheduleRounds.map((sr: any) => `
                      <option value="${sr.round}" data-rdate="${esc(sr.realDate || sr.gameDate)}" data-rtime="${esc(sr.realTime || "")}" ${firstActiveRound && sr.round === firstActiveRound.round ? "selected" : ""}>
                        ${esc(sr.title)} — ${fmtDateRu(sr.realDate || sr.gameDate)}${sr.isPendingDraw ? " (буд.)" : ` (${sr.doneCount}/${sr.fixturesCount})`}
                      </option>
                    `).join("")}
                  </select>
                  <input type="date" class="trn_rs_date" data-trn-rs-date="${esc(tr.id)}" value="${esc(firstActiveRound?.realDate || firstActiveRound?.gameDate || tr.startDate)}" style="width:145px;font-size:12.5px;padding:4px 8px">
                  <input type="time" class="trn_rs_time" data-trn-rs-time="${esc(tr.id)}" value="${esc(firstActiveRound?.realTime || "")}" style="width:105px;font-size:12.5px;padding:4px 8px" title="Необязательно: единое время МСК для матчей тура">
                  <label style="display:inline-flex;align-items:center;gap:4px;font-size:12px;cursor:pointer;color:#92400e">
                    <input type="checkbox" class="trn_rs_post" data-trn-rs-post="${esc(tr.id)}" style="width:auto"> Перенос
                  </label>
                  <button type="button" class="btn alt sm" data-trn-rs-apply="${esc(tr.id)}">Применить к туру</button>
                  <button type="button" class="btn alt sm" data-trn-rs-shift="${esc(tr.id)}" data-days="1" title="Сдвинуть выбранный тур на +1 день в реальности">+1 день</button>
                  <button type="button" class="btn alt sm" data-trn-rs-shift-all="${esc(tr.id)}" data-days="1" title="Сдвинуть все туры турнира на +1 день">+1 дн. ко всем</button>
                </div>
              </div>
            ` : ""}

            <div style="margin-top:8px;padding:10px 12px;background:#fffbeb;border:1px solid #fde68a;border-radius:8px">
              <div class="row sp" style="gap:8px;flex-wrap:wrap;align-items:center">
                <div class="row" style="gap:8px;flex-wrap:wrap;align-items:center">
                  <span class="small" style="font-weight:700;color:#92400e">⏰ Авто-закрытие ожидающих заявок (МСК):</span>
                  <input type="datetime-local" data-trn-dl-inp="${esc(tr.id)}" value="${esc(tr.invitesCloseAtMsk || "")}" style="font-size:12.5px;padding:4px 8px;width:185px">
                  <button type="button" class="btn alt sm" data-trn-dl-save="${esc(tr.id)}">Сохранить срок МСК</button>
                  ${tr.invitesCloseAtMsk ? `<button type="button" class="btn alt sm" data-trn-dl-clear="${esc(tr.id)}">Сбросить</button>` : ""}
                  <span class="small muted">
                    ${tr.invitesClosedProcessed ? "🔒 Заявки уже закрыты" : tr.invitesCloseAtMsk ? `Активно до ${fmtDateRu(tr.invitesCloseAtMsk.slice(0, 10))} ${esc(tr.invitesCloseAtMsk.slice(11, 16))} МСК` : "Без авто-закрытия"}
                  </span>
                </div>
                ${pending.length ? `
                  <div class="row" style="gap:6px;flex-wrap:wrap">
                    <button type="button" class="btn alt sm" style="color:#0369a1;border-color:#7dd3fc" data-trn-remind="${esc(tr.id)}">📩 Напомнить в ЛС (${pending.length})</button>
                    <button type="button" class="btn alt sm" style="color:#b45309;border-color:#f59e0b" data-trn-close-now="${esc(tr.id)}">Закрыть ожидающие сейчас (${pending.length})</button>
                  </div>
                ` : ""}
              </div>
            </div>

            <details style="margin-top:8px" ${tr.status === "inviting" || pending.length ? "open" : ""}>
              <summary style="cursor:pointer;font-size:13px;font-weight:700;color:var(--deep);user-select:none">
                👥 Управление командами и статусами (${invList.length})
              </summary>
              <div style="margin-top:8px;display:flex;flex-direction:column;gap:5px">
                ${invList.map((x: any) => `
                  <div class="row sp" style="padding:6px 10px;border:1px solid var(--line);border-radius:6px;background:#fff;gap:8px;flex-wrap:wrap">
                    <div class="row" style="gap:6px;align-items:center;min-width:180px">
                      ${x.teamLogo ? `<img src="${esc(x.teamLogo)}" alt="" style="width:18px;height:18px;object-fit:contain">` : ""}
                      <b style="font-size:13px">${esc(x.teamName)}</b>
                      <span class="small muted">
                        ${x.travelPlan ? `· выезд ${fmtEur(x.travelPlan.totalCost)}` : x.autoAccepted ? "· ИИ" : x.autoDeclined ? "· истёк срок МСК" : x.declineReason ? `· ${esc(x.declineReason)}` : ""}
                      </span>
                    </div>
                    <div class="row" style="gap:6px;align-items:center">
                      <select data-trn-mstatus="${esc(tr.id)}" data-tid="${esc(x.teamId)}" style="font-size:12px;padding:3px 8px">
                        <option value="accepted" ${x.status === "accepted" ? "selected" : ""}>✅ Участвует</option>
                        <option value="pending" ${x.status === "pending" ? "selected" : ""}>⏳ Ожидает</option>
                        <option value="declined" ${x.status === "declined" ? "selected" : ""}>❌ Отклонён</option>
                      </select>
                      <button type="button" class="btn alt sm" style="color:#b91c1c;padding:3px 8px" data-trn-mremove="${esc(tr.id)}" data-tid="${esc(x.teamId)}" title="Убрать команду из турнира">Убрать</button>
                    </div>
                  </div>
                `).join("")}
                ${inviteCandidates.length ? `
                  <div class="row" style="gap:6px;flex-wrap:wrap;margin-top:6px;padding-top:6px;border-top:1px dashed var(--line)">
                    <select data-trn-add-sel="${esc(tr.id)}" style="font-size:12.5px;padding:4px 8px;min-width:210px">
                      ${inviteCandidates.map((tm: any) => `<option value="${esc(tm.id)}">${esc(tm.name)}</option>`).join("")}
                    </select>
                    <button type="button" class="btn alt sm" data-trn-add-btn="${esc(tr.id)}">+ Добавить / пригласить клуб</button>
                  </div>
                ` : ""}
              </div>
            </details>
          </div>`;
        }).join("") : '<div class="empty">Турниров межсезонья пока нет.</div>'}
      </div>

      <div class="panel">
        <h3>Все сборы клубов (${allCamps.length})</h3>
        ${allCamps.length ? `
          <div class="wrap">
            <table>
              <thead>
                <tr>
                  <th>Клуб</th>
                  <th>Сезон</th>
                  <th>Место</th>
                  <th>Даты</th>
                  <th>Отель</th>
                  <th>Состав</th>
                  <th>Бюджет</th>
                  <th>Статус</th>
                </tr>
              </thead>
              <tbody>
                ${allCamps.map((c) => `
                  <tr>
                    <td><b>${esc(c.teamName || c.teamId)}</b></td>
                    <td>${c.campType === "winter" ? "❄️ Зима" : "☀️ Лето"}</td>
                    <td>${esc(c.country)}, ${esc(c.city)}</td>
                    <td>${fmtDateRu(c.startDate)} — ${fmtDateRu(c.endDate)} (${c.nights} н.)</td>
                    <td>${esc(c.hotelName)}</td>
                    <td>${c.playerIds?.length || 0} игр. / не едут: ${c.excludedPlayers?.length || 0}</td>
                    <td><b>${fmtEur(c.totalCost)}</b></td>
                    <td>${esc(CAMP_STATUS_LABELS[c.status]?.text || c.status)}</td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        ` : `<div class="empty">Клубы пока не оформляли сборы.</div>`}
      </div>
    </div>
  `;

  const formatOptsHost = ab.querySelector("#tn_format_opts") as HTMLElement;
  const cfgState = {
    groupCount: 2,
    groupLegs: 1,
    advancePerGroup: 2,
    playoffLegs: 1,
    finalSingleLeg: true,
    thirdPlaceMatch: true,
    swissRounds: 4,
    swissPlayoffTop: 4,
    tieBreaker: "none",
    matchDuration: "2x45",
    varMode: "auto",
  };

  const renderFormatOpts = () => {
    const fMeta = TOURNAMENT_FORMAT_LIST.find((f) => f.id === selectedFormat);
    const minHint = ab.querySelector("#tn_min_hint");
    if (minHint && fMeta) minHint.textContent = `минимум ${fMeta.minTeams}`;

    const fields: string[] = [];
    if (selectedFormat === "groups_playoff") {
      fields.push(`
        <div>
          <label class="small muted">Количество групп</label>
          <select id="cfg_groupCount">
            <option value="2" ${cfgState.groupCount === 2 ? "selected" : ""}>2 группы (A, B)</option>
            <option value="3" ${cfgState.groupCount === 3 ? "selected" : ""}>3 группы (A, B, C)</option>
            <option value="4" ${cfgState.groupCount === 4 ? "selected" : ""}>4 группы (A, B, C, D)</option>
          </select>
        </div>
        <div>
          <label class="small muted">Кругов в группе</label>
          <select id="cfg_groupLegs">
            <option value="1" ${cfgState.groupLegs === 1 ? "selected" : ""}>1 круг</option>
            <option value="2" ${cfgState.groupLegs === 2 ? "selected" : ""}>2 круга</option>
          </select>
        </div>
        <div>
          <label class="small muted">Выход в плей-офф</label>
          <select id="cfg_advancePerGroup">
            <option value="1" ${cfgState.advancePerGroup === 1 ? "selected" : ""}>По 1 лучшей из группы</option>
            <option value="2" ${cfgState.advancePerGroup === 2 ? "selected" : ""}>По 2 лучшие из группы</option>
          </select>
        </div>
      `);
    }
    if (selectedFormat === "knockout" || selectedFormat === "groups_playoff" || selectedFormat === "swiss") {
      if (selectedFormat === "swiss") {
        fields.push(`
          <div>
            <label class="small muted">Туров швейцарки</label>
            <select id="cfg_swissRounds">
              ${[3, 4, 5, 6, 7].map((n) => `<option value="${n}" ${cfgState.swissRounds === n ? "selected" : ""}>${n} туров</option>`).join("")}
            </select>
          </div>
          <div>
            <label class="small muted">Плей-офф после швейцарки</label>
            <select id="cfg_swissPlayoffTop">
              <option value="0" ${cfgState.swissPlayoffTop === 0 ? "selected" : ""}>Без плей-офф (по таблице)</option>
              <option value="4" ${cfgState.swissPlayoffTop === 4 ? "selected" : ""}>Топ-4 (1/2 и Финал)</option>
              <option value="8" ${cfgState.swissPlayoffTop === 8 ? "selected" : ""}>Топ-8 (1/4, 1/2 и Финал)</option>
            </select>
          </div>
        `);
      }
      if (selectedFormat !== "swiss" || cfgState.swissPlayoffTop > 0) {
        fields.push(`
          <div>
            <label class="small muted">Раунды плей-офф</label>
            <select id="cfg_playoffLegs">
              <option value="1" ${cfgState.playoffLegs === 1 ? "selected" : ""}>1 матч на вылет</option>
              <option value="2" ${cfgState.playoffLegs === 2 ? "selected" : ""}>2 матча (дома и в гостях)</option>
            </select>
          </div>
        `);
      }
    }
    if (selectedFormat !== "round_robin_1" && selectedFormat !== "round_robin_2") {
      fields.push(`
        <label style="display:flex;align-items:center;gap:6px;font-size:13px;cursor:pointer;padding-bottom:8px">
          <input type="checkbox" id="cfg_thirdPlace" ${cfgState.thirdPlaceMatch ? "checked" : ""} style="width:auto"> Матч за 3-е место
        </label>
      `);
    }
    fields.push(`
      <div>
        <label class="small muted">Регламент ничьей</label>
        <select id="cfg_tieBreaker">
          <option value="none" ${cfgState.tieBreaker === "none" ? "selected" : ""}>Обычная ничья (3/1/0), в ПО — пенальти</option>
          <option value="penalties_bonus" ${cfgState.tieBreaker === "penalties_bonus" ? "selected" : ""}>Пенальти при ничьей в группе (2/1 оч.)</option>
          <option value="extra_then_penalties" ${cfgState.tieBreaker === "extra_then_penalties" ? "selected" : ""}>Доп. время (2×15) + пенальти</option>
          <option value="penalties" ${cfgState.tieBreaker === "penalties" ? "selected" : ""}>Сразу серия пенальти</option>
        </select>
      </div>
      <div>
        <label class="small muted">Длительность матчей</label>
        <select id="cfg_matchDuration">
          <option value="2x45" ${cfgState.matchDuration === "2x45" ? "selected" : ""}>2×45 мин (стандарт)</option>
          <option value="2x40" ${cfgState.matchDuration === "2x40" ? "selected" : ""}>2×40 мин</option>
          <option value="2x35" ${cfgState.matchDuration === "2x35" ? "selected" : ""}>2×35 мин (сборы)</option>
          <option value="2x30" ${cfgState.matchDuration === "2x30" ? "selected" : ""}>2×30 мин (экспресс)</option>
          <option value="3x30" ${cfgState.matchDuration === "3x30" ? "selected" : ""}>3×30 мин (3 тайма)</option>
        </select>
      </div>
      <div>
        <label class="small muted">Система VAR</label>
        <select id="cfg_varMode">
          <option value="auto" ${cfgState.varMode === "auto" ? "selected" : ""}>Авто (VAR включён)</option>
          <option value="on" ${cfgState.varMode === "on" ? "selected" : ""}>VAR включён</option>
          <option value="off" ${cfgState.varMode === "off" ? "selected" : ""}>Без VAR</option>
        </select>
      </div>
    `);

    formatOptsHost.innerHTML = fields.join("");
    const bindSel = (id: string, key: keyof typeof cfgState, num = false, rerender = false) => {
      const el = formatOptsHost.querySelector(id) as HTMLSelectElement | null;
      if (el) el.onchange = () => {
        (cfgState as any)[key] = num ? Number(el.value) : el.value;
        if (rerender) renderFormatOpts();
      };
    };
    bindSel("#cfg_groupCount", "groupCount", true);
    bindSel("#cfg_groupLegs", "groupLegs", true);
    bindSel("#cfg_advancePerGroup", "advancePerGroup", true);
    bindSel("#cfg_playoffLegs", "playoffLegs", true);
    bindSel("#cfg_swissRounds", "swissRounds", true);
    bindSel("#cfg_swissPlayoffTop", "swissPlayoffTop", true, true);
    bindSel("#cfg_tieBreaker", "tieBreaker");
    bindSel("#cfg_matchDuration", "matchDuration");
    bindSel("#cfg_varMode", "varMode");
    const tpEl = formatOptsHost.querySelector("#cfg_thirdPlace") as HTMLInputElement | null;
    if (tpEl) tpEl.onchange = () => { cfgState.thirdPlaceMatch = tpEl.checked; };
  };
  renderFormatOpts();

  ab.querySelectorAll<HTMLButtonElement>("[data-fmt]").forEach((btn) => {
    btn.onclick = () => {
      selectedFormat = btn.dataset.fmt || "round_robin_1";
      ab.querySelectorAll<HTMLButtonElement>("[data-fmt]").forEach((b) => b.classList.toggle("on", b === btn));
      renderFormatOpts();
    };
  });

  const renderTeamGrid = () => {
    const grid = ab.querySelector("#tn_team_grid") as HTMLElement;
    const q = teamSearch.trim().toLowerCase();
    const list = teams.filter((t: any) => {
      if (compFilter === "rpl" && t.comp !== "rpl") return false;
      if (compFilter === "fnl" && t.comp !== "fnl") return false;
      if (compFilter === "media" && !String(t.comp || "").startsWith("media")) return false;
      if (compFilter === "other" && ["rpl", "fnl", "media", "media_div2"].includes(t.comp)) return false;
      if (q && !String(t.name || "").toLowerCase().includes(q)) return false;
      return true;
    });
    grid.innerHTML = list
      .map(
        (t: any) => `
      <label style="display:flex;align-items:center;gap:6px;font-size:13px;cursor:pointer">
        <input type="checkbox" class="tn_tm" value="${esc(t.id)}" ${selectedIds.has(t.id) ? "checked" : ""} style="width:auto">
        <span>${esc(t.name)}</span>
      </label>
    `
      )
      .join("");
    grid.querySelectorAll<HTMLInputElement>(".tn_tm").forEach((chk) => {
      chk.onchange = () => {
        if (chk.checked) selectedIds.add(chk.value);
        else selectedIds.delete(chk.value);
        const cnt = ab.querySelector("#tn_sel_cnt");
        if (cnt) cnt.textContent = String(selectedIds.size);
      };
    });
  };
  renderTeamGrid();

  ab.querySelectorAll<HTMLButtonElement>("[data-qp]").forEach((btn) => {
    btn.onclick = () => {
      const qp = quickPlaces[Number(btn.dataset.qp)];
      if (!qp) return;
      (ab.querySelector("#tn_country") as HTMLInputElement).value = qp.country;
      (ab.querySelector("#tn_city") as HTMLInputElement).value = qp.city;
      (ab.querySelector("#tn_stadium") as HTMLInputElement).value = qp.stadium;
    };
  });
  (ab.querySelector("#tn_comp_filter") as HTMLSelectElement).onchange = (ev) => {
    compFilter = (ev.target as HTMLSelectElement).value;
    renderTeamGrid();
  };
  (ab.querySelector("#tn_team_search") as HTMLInputElement).oninput = (ev) => {
    teamSearch = (ev.target as HTMLInputElement).value;
    renderTeamGrid();
  };
  (ab.querySelector("#tn_pause") as HTMLSelectElement).onchange = (ev) => {
    const v = (ev.target as HTMLSelectElement).value;
    (ab.querySelector("#tn_date") as HTMLInputElement).value = v === "summer" ? "2027-06-25" : "2027-01-22";
    (ab.querySelector("#tn_end_date") as HTMLInputElement).value = v === "summer" ? "2027-07-08" : "2027-02-05";
  };

  ab.querySelector("#btn_trn_sb_winter")?.addEventListener("click", () => {
    if (helpers.onStartSeasonBreak) helpers.onStartSeasonBreak("winter");
  });
  ab.querySelector("#btn_trn_sb_summer")?.addEventListener("click", () => {
    if (helpers.onStartSeasonBreak) helpers.onStartSeasonBreak("summer");
  });
  ab.querySelector("#btn_trn_sb_end")?.addEventListener("click", () => {
    if (helpers.onEndSeasonBreak) helpers.onEndSeasonBreak();
  });

  ab.querySelector("#btn_toggle_camps_tab")?.addEventListener("click", async () => {
    const nextVal = !campsTabEnabled;
    const r = await helpers.act(
      () => helpers.api("/admin/settings", { campsTabEnabled: nextVal }),
      nextVal ? "Вкладка «Сборы и турниры» включена в верхнем меню" : "Вкладка «Сборы и турниры» скрыта из верхнего меню"
    );
    if (r) helpers.refreshAdmin();
  });

  ab.querySelector("#cc_add")?.addEventListener("click", async () => {
    const r = await helpers.act(
      () =>
        helpers.api("/admin/club/custom", {
          name: (ab.querySelector("#cc_name") as HTMLInputElement)?.value || "",
          city: (ab.querySelector("#cc_city") as HTMLInputElement)?.value || "",
          country: (ab.querySelector("#cc_country") as HTMLInputElement)?.value || "",
        }),
      "Клуб создан"
    );
    if (r) helpers.refreshAdmin();
  });

  ab.querySelector("#tn_create")?.addEventListener("click", async () => {
    const r = await helpers.act(
      () =>
        helpers.api("/admin/tournament", {
          name: (ab.querySelector("#tn_name") as HTMLInputElement)?.value || "",
          pauseType: (ab.querySelector("#tn_pause") as HTMLSelectElement)?.value || "winter",
          formatType: selectedFormat,
          formatConfig: { ...cfgState },
          country: (ab.querySelector("#tn_country") as HTMLInputElement)?.value || "",
          city: (ab.querySelector("#tn_city") as HTMLInputElement)?.value || "",
          stadium: (ab.querySelector("#tn_stadium") as HTMLInputElement)?.value || "",
          startDate: (ab.querySelector("#tn_date") as HTMLInputElement)?.value || "",
          endDate: (ab.querySelector("#tn_end_date") as HTMLInputElement)?.value || "",
          matchIntervalDays: Number((ab.querySelector("#tn_interval") as HTMLInputElement)?.value || 3),
          invitesCloseAtMsk: (ab.querySelector("#tn_close_msk") as HTMLInputElement)?.value || "",
          prizePool: Number((ab.querySelector("#tn_prize") as HTMLInputElement)?.value || 0),
          description: (ab.querySelector("#tn_desc") as HTMLInputElement)?.value || "",
          teamIds: [...selectedIds],
          autoAcceptUnowned: (ab.querySelector("#tn_auto_ai") as HTMLInputElement)?.checked !== false,
          generateNow: !!(ab.querySelector("#tn_gen_now") as HTMLInputElement)?.checked,
        }),
      (res: any) =>
        res?.tgInvitedCount
          ? `Турнир создан, приглашения отправлены (в ЛС бота: ${res.tgInvitedCount})`
          : "Турнир создан и приглашения отправлены"
    );
    if (r) helpers.refreshAdmin();
  });

  ab.querySelectorAll<HTMLButtonElement>("[data-tngen]").forEach((btn) => {
    btn.onclick = async () => {
      const id = btn.dataset.tngen || "";
      const doneCnt = Number(btn.dataset.tndone || 0);
      if (doneCnt > 0 && !confirm(`В турнире уже сыграно матчей: ${doneCnt}. Пересобрать расписание заново с нуля (удалить старые матчи и создать новый 1-й тур)?`)) {
        return;
      }
      const r = await helpers.act(
        () => helpers.api(`/admin/tournament/${encodeURIComponent(id)}/generate`, { resetDone: true }),
        "Расписание турнира пересобрано заново!"
      );
      if (r) helpers.refreshAdmin();
    };
  });

  ab.querySelectorAll<HTMLButtonElement>("[data-tnadv]").forEach((btn) => {
    btn.onclick = async () => {
      const id = btn.dataset.tnadv || "";
      const r = await helpers.act(
        () => helpers.api(`/admin/tournament/${encodeURIComponent(id)}/advance`, {}),
        "Состояние этапа обновлено"
      );
      if (r) helpers.refreshAdmin();
    };
  });

  ab.querySelectorAll<HTMLButtonElement>("[data-tndel]").forEach((btn) => {
    btn.onclick = async () => {
      const id = btn.dataset.tndel || "";
      const r = await helpers.act(
        () => helpers.api(`/admin/tournament/${encodeURIComponent(id)}`, {}, "DELETE"),
        "Турнир удалён"
      );
      if (r) helpers.refreshAdmin();
    };
  });

  // Sync round date/time inputs when round dropdown changes
  ab.querySelectorAll<HTMLSelectElement>("[data-trn-rs-round]").forEach((sel) => {
    sel.onchange = () => {
      const id = sel.dataset.trnRsRound || "";
      const opt = sel.options[sel.selectedIndex];
      const dateInp = ab.querySelector(`[data-trn-rs-date="${id}"]`) as HTMLInputElement | null;
      const timeInp = ab.querySelector(`[data-trn-rs-time="${id}"]`) as HTMLInputElement | null;
      if (dateInp && opt?.dataset.rdate) dateInp.value = opt.dataset.rdate;
      if (timeInp) timeInp.value = opt?.dataset.rtime || "";
    };
  });

  ab.querySelectorAll<HTMLButtonElement>("[data-trn-rs-apply]").forEach((btn) => {
    btn.onclick = async () => {
      const id = btn.dataset.trnRsApply || "";
      const roundSel = ab.querySelector(`[data-trn-rs-round="${id}"]`) as HTMLSelectElement | null;
      const dateInp = ab.querySelector(`[data-trn-rs-date="${id}"]`) as HTMLInputElement | null;
      const timeInp = ab.querySelector(`[data-trn-rs-time="${id}"]`) as HTMLInputElement | null;
      const postChk = ab.querySelector(`[data-trn-rs-post="${id}"]`) as HTMLInputElement | null;
      const round = Number(roundSel?.value || 1);
      const realDate = (dateInp?.value || "").trim();
      const realTime = (timeInp?.value || "").trim();
      const r = await helpers.act(
        () =>
          helpers.api(`/admin/tournament/${encodeURIComponent(id)}/round-schedule`, {
            round,
            ...(realDate ? { realDate } : {}),
            ...(realTime ? { realTime } : {}),
            ...(postChk?.checked ? { postponed: true } : {}),
          }),
        (res: any) => `Тур ${round} перенесён (обновлено матчей: ${res?.updatedFixtures ?? 0})`
      );
      if (r) helpers.refreshAdmin();
    };
  });

  ab.querySelectorAll<HTMLButtonElement>("[data-trn-rs-shift]").forEach((btn) => {
    btn.onclick = async () => {
      const id = btn.dataset.trnRsShift || "";
      const shiftDays = Number(btn.dataset.days || 1);
      const roundSel = ab.querySelector(`[data-trn-rs-round="${id}"]`) as HTMLSelectElement | null;
      const round = Number(roundSel?.value || 1);
      const r = await helpers.act(
        () => helpers.api(`/admin/tournament/${encodeURIComponent(id)}/round-schedule`, { round, shiftDays }),
        `Тур ${round} сдвинут на ${shiftDays > 0 ? `+${shiftDays}` : shiftDays} дн.`
      );
      if (r) helpers.refreshAdmin();
    };
  });

  ab.querySelectorAll<HTMLButtonElement>("[data-trn-rs-shift-all]").forEach((btn) => {
    btn.onclick = async () => {
      const id = btn.dataset.trnRsShiftAll || "";
      const shiftDays = Number(btn.dataset.days || 1);
      const r = await helpers.act(
        () => helpers.api(`/admin/tournament/${encodeURIComponent(id)}/round-schedule`, { round: "all", shiftDays }),
        `Все туры турнира сдвинуты на ${shiftDays > 0 ? `+${shiftDays}` : shiftDays} дн.`
      );
      if (r) helpers.refreshAdmin();
    };
  });

  // MSK auto-close deadline controls
  ab.querySelectorAll<HTMLButtonElement>("[data-trn-dl-save]").forEach((btn) => {
    btn.onclick = async () => {
      const id = btn.dataset.trnDlSave || "";
      const inp = ab.querySelector(`[data-trn-dl-inp="${id}"]`) as HTMLInputElement | null;
      const r = await helpers.act(
        () => helpers.api(`/admin/tournament/${encodeURIComponent(id)}/invite-deadline`, { invitesCloseAtMsk: inp?.value || "" }),
        "Время закрытия заявок по МСК сохранено"
      );
      if (r) helpers.refreshAdmin();
    };
  });

  ab.querySelectorAll<HTMLButtonElement>("[data-trn-dl-clear]").forEach((btn) => {
    btn.onclick = async () => {
      const id = btn.dataset.trnDlClear || "";
      const r = await helpers.act(
        () => helpers.api(`/admin/tournament/${encodeURIComponent(id)}/invite-deadline`, { invitesCloseAtMsk: "" }),
        "Авто-закрытие заявок отключено"
      );
      if (r) helpers.refreshAdmin();
    };
  });

  ab.querySelectorAll<HTMLButtonElement>("[data-trn-close-now]").forEach((btn) => {
    btn.onclick = async () => {
      const id = btn.dataset.trnCloseNow || "";
      const r = await helpers.act(
        () => helpers.api(`/admin/tournament/${encodeURIComponent(id)}/invite-deadline`, { closeNow: true }),
        (res: any) => `Закрыто ожидающих приглашений: ${res?.closedCount ?? 0}`
      );
      if (r) helpers.refreshAdmin();
    };
  });

  ab.querySelectorAll<HTMLButtonElement>("[data-trn-remind]").forEach((btn) => {
    btn.onclick = async () => {
      const id = btn.dataset.trnRemind || "";
      await helpers.act(
        () => helpers.api(`/admin/tournament/${encodeURIComponent(id)}/remind-invites`, {}),
        (res: any) =>
          res?.tgInvitedCount
            ? `Приглашения в ЛС бота отправлены (${res.tgInvitedCount} из ${res.pendingCount})`
            : `Не найдено привязанных Telegram-аккаунтов среди ${res?.pendingCount || 0} ожидающих клубов`
      );
    };
  });

  // Admin: member status change & team removal & invite more
  ab.querySelectorAll<HTMLSelectElement>("[data-trn-mstatus]").forEach((sel) => {
    sel.onchange = async () => {
      const id = sel.dataset.trnMstatus || "";
      const teamId = sel.dataset.tid || "";
      const status = sel.value;
      const r = await helpers.act(
        () => helpers.api(`/admin/tournament/${encodeURIComponent(id)}/member-status`, { teamId, status }),
        (res: any) =>
          res?.adaptResult?.adapted
            ? "Статус клуба изменён, расписание автоматически перестроено"
            : "Статус клуба обновлён"
      );
      if (r) helpers.refreshAdmin();
    };
  });

  ab.querySelectorAll<HTMLButtonElement>("[data-trn-mremove]").forEach((btn) => {
    btn.onclick = async () => {
      const id = btn.dataset.trnMremove || "";
      const teamId = btn.dataset.tid || "";
      const r = await helpers.act(
        () => helpers.api(`/admin/tournament/${encodeURIComponent(id)}/member-status`, { teamId, status: "remove" }),
        (res: any) =>
          res?.adaptResult?.adapted
            ? "Команда убрана из турнира, расписание перестроено"
            : "Команда убрана из турнира"
      );
      if (r) helpers.refreshAdmin();
    };
  });

  ab.querySelectorAll<HTMLButtonElement>("[data-trn-add-btn]").forEach((btn) => {
    btn.onclick = async () => {
      const id = btn.dataset.trnAddBtn || "";
      const sel = ab.querySelector(`[data-trn-add-sel="${id}"]`) as HTMLSelectElement | null;
      const teamId = sel?.value || "";
      if (!teamId) return;
      const r = await helpers.act(
        () => helpers.api(`/admin/tournament/${encodeURIComponent(id)}/invite`, { teamIds: [teamId], autoAcceptUnowned: true }),
        (res: any) => {
          const base = res?.adaptResult?.adapted
            ? "Клуб добавлен и расписание автоматически подстроено"
            : "Клуб добавлен в турнир";
          return res?.tgInvitedCount ? `${base} (приглашение отправлено в ЛС бота)` : base;
        }
      );
      if (r) helpers.refreshAdmin();
    };
  });
}

function renderTournamentStandingsTableHtml(rows: any[], hasShootoutPoints: boolean) {
  return `
    <div class="wrap">
      <table>
        <thead>
          <tr>
            <th>#</th>
            <th>Команда</th>
            <th>И</th>
            <th>В</th>
            ${hasShootoutPoints ? `<th title="Победа по пенальти">ВП</th><th title="Поражение по пенальти">ПП</th>` : `<th>Н</th>`}
            <th>П</th>
            <th>Мячи</th>
            <th>О</th>
          </tr>
        </thead>
        <tbody>
          ${rows.map((r: any) => `
            <tr class="${esc(r.zone || "")}" title="${esc(r.zoneTooltip || r.zoneLabel || "")}">
              <td><b>${r.pos}</b></td>
              <td>
                <div class="row" style="gap:6px;align-items:center">
                  ${r.logo ? `<img src="${esc(r.logo)}" alt="" style="width:20px;height:20px;object-fit:contain">` : ""}
                  <a href="#/team/${esc(r.id)}"><b>${esc(r.name)}</b></a>
                  ${r.zoneLabel ? `<span class="tag sm" style="font-size:10.5px">${esc(r.zoneLabel)}</span>` : ""}
                </div>
              </td>
              <td>${r.p}</td>
              <td>${r.w}</td>
              ${hasShootoutPoints ? `<td>${r.wp || 0}</td><td>${r.lp || 0}</td>` : `<td>${r.d}</td>`}
              <td>${r.l}</td>
              <td>${r.gf}:${r.ga}</td>
              <td><b>${r.pts}</b></td>
            </tr>
          `).join("")}
        </tbody>
      </table>
    </div>
  `;
}

function renderPlayoffBracketSectionHtml(fxList: any[], teamNameFn: (id: string) => string) {
  const stageMeta: { key: string; title: string }[] = [
    { key: "r32", title: "1/16 финала" },
    { key: "r16", title: "1/8 финала" },
    { key: "qf", title: "1/4 финала" },
    { key: "sf", title: "Полуфинал" },
    { key: "third_place", title: "Матч за 3-е место" },
    { key: "final", title: "Финал" },
  ];
  const present = stageMeta.filter((s) => fxList.some((f) => f.cupStage === s.key));
  if (!present.length) return "";

  return `
    <div class="panel" style="margin-bottom:14px">
      <h3 style="margin-top:0">Сетка плей-офф</h3>
      <div class="cmp-bracket-stages">
        ${present.map((st) => {
          const stFx = fxList.filter((f) => f.cupStage === st.key);
          const tieIds = [...new Set(stFx.map((f) => f.playoffTieId || f.id))];
          return `
            <div class="cmp-bracket-col">
              <div style="font:700 13.5px Unbounded,sans-serif;color:var(--deep)">${esc(st.title)}</div>
              ${tieIds.map((tieId) => {
                const tieFx = stFx.filter((f) => (f.playoffTieId || f.id) === tieId).sort((a, b) => (a.playoffLeg || 1) - (b.playoffLeg || 1));
                const fFirst = tieFx[0];
                const hName = fFirst.homeName || teamNameFn(fFirst.home);
                const aName = fFirst.awayName || teamNameFn(fFirst.away);
                const summary = tieFx.map((m) =>
                  m.status === "done"
                    ? `${m.hg}:${m.ag}${m.pen ? ` (п. ${m.pen.hg ?? m.pen.home}:${m.pen.ag ?? m.pen.away})` : ""}`
                    : m.status === "live" ? "LIVE" : fmtDateRu(m.gameDate || m.date)
                ).join(" · ");
                return `
                  <a href="#/match/${esc(fFirst.id)}" class="cmp-bracket-card">
                    <div class="row sp" style="font-size:13px;font-weight:700">
                      <span>${esc(hName)} — ${esc(aName)}</span>
                    </div>
                    <div class="small muted" style="margin-top:4px">${esc(summary)}</div>
                  </a>
                `;
              }).join("")}
            </div>
          `;
        }).join("")}
      </div>
    </div>
  `;
}

async function renderPublicTournamentsPage(
  app: HTMLElement,
  preselectId: string | undefined,
  helpers: CampsClientHelpers
) {
  ensureCampsStyles();
  app.innerHTML = `<div class="panel">Загружаем зимние и летние турниры...</div>`;
  const data = await helpers.api("/tournaments").catch(() => ({ tournaments: [] }));
  const trns: any[] = data.tournaments || [];
  if (!trns.length) {
    app.innerHTML = `
      <div class="panel">
        <h1 style="margin-top:0">Зимние и летние турниры</h1>
        <div class="empty">Турниры межсезонья пока не назначены администратором.</div>
      </div>
    `;
    return;
  }

  const activeTrn = trns.find((x) => x.id === preselectId) || trns[0];
  const [tbFallback, fxList] = await Promise.all([
    helpers.api(`/table/${encodeURIComponent(activeTrn.compId)}`).catch(() => []),
    helpers.api(`/fixtures?comp=${encodeURIComponent(activeTrn.compId)}&compact=1`).catch(() => []),
  ]);

  const invList: any[] = activeTrn.invitationsList || [];
  const hasShootoutPts = activeTrn.formatConfig?.tieBreaker === "penalties_bonus";
  const groupTables: any[] = activeTrn.groupTables || [];
  const overallStandings: any[] = Array.isArray(activeTrn.standings) && activeTrn.standings.length ? activeTrn.standings : tbFallback;
  const bracketHtml = renderPlayoffBracketSectionHtml(fxList || [], helpers.teamName);
  const scheduleRounds: any[] = Array.isArray(activeTrn.scheduleRounds) ? activeTrn.scheduleRounds : [];
  const fxById = new Map<string, any>((fxList || []).map((f: any) => [f.id, f]));
  const totalExpected = Number(activeTrn.expectedTotalMatches || (fxList || []).length || 0);
  const isAdmin = !!(helpers.isAdmin && helpers.isAdmin());
  const firstShiftRound = scheduleRounds.find((r: any) => r.status !== "done") || scheduleRounds[0] || null;

  app.innerHTML = `
    <div class="cmp-wrap">
      <div class="cmp-hero">
        <div>
          <div class="cmp-hero-eyebrow">${activeTrn.pauseType === "winter" ? "❄️ Зимний турнир межсезонья" : "☀️ Летний турнир межсезонья"} · ${esc(TOURNAMENT_FORMAT_LIST.find((f) => f.id === activeTrn.formatType)?.shortTitle || "Турнир")}</div>
          <h1 class="cmp-hero-title" style="margin:0 0 6px">${esc(activeTrn.name)}</h1>
          <div class="cmp-hero-sub">
            ${esc(activeTrn.country)}, г. ${esc(activeTrn.city)} · ${esc(activeTrn.stadium || "")} · ${fmtDateRu(activeTrn.startDate)} — ${fmtDateRu(activeTrn.endDate || activeTrn.startDate)}
            ${activeTrn.prizePool > 0 ? ` · Призовой фонд: ${fmtEur(activeTrn.prizePool)}` : ""}
          </div>
          <div class="small" style="margin-top:6px;opacity:.9">
            Регламент: ${esc(describeTournamentFormat(activeTrn))}${scheduleRounds.length ? ` · Туров: ${scheduleRounds.length}` : ""}
            ${activeTrn.invitesCloseAtMsk ? ` · Приём заявок до ${fmtDateRu(activeTrn.invitesCloseAtMsk.slice(0, 10))} ${esc(activeTrn.invitesCloseAtMsk.slice(11, 16))} МСК` : ""}
          </div>
        </div>
        <div class="cmp-kpis">
          <div class="cmp-kpi">
            <div class="cmp-kpi-lbl">Участники</div>
            <div class="cmp-kpi-val">${activeTrn.acceptedCount || 0}</div>
          </div>
          <div class="cmp-kpi">
            <div class="cmp-kpi-lbl">Матчи</div>
            <div class="cmp-kpi-val">${activeTrn.doneCount || 0}/${totalExpected}</div>
          </div>
        </div>
      </div>

      ${trns.length > 1 ? `
        <div class="tabs">
          ${trns.map((t) => `<a href="#/tournaments/${esc(t.id)}" class="btn alt sm ${t.id === activeTrn.id ? "on" : ""}" style="${t.id === activeTrn.id ? "background:var(--deep);color:#fff" : ""}">${t.pauseType === "winter" ? "❄️" : "☀️"} ${esc(t.name)}</a>`).join("")}
        </div>
      ` : ""}

      ${activeTrn.championName ? `
        <div class="cmp-podium">
          <div class="row" style="gap:10px;align-items:center">
            ${activeTrn.championLogo ? `<img src="${esc(activeTrn.championLogo)}" alt="" style="width:40px;height:40px;object-fit:contain">` : ""}
            <div>
              <div class="small" style="opacity:.82">🏆 Победитель турнира</div>
              <div style="font:800 20px Unbounded,sans-serif">${esc(activeTrn.championName)}</div>
            </div>
          </div>
          <div class="small" style="line-height:1.5">
            ${activeTrn.runnerUpName ? `🥈 Финалист / 2-е место: <b>${esc(activeTrn.runnerUpName)}</b>` : ""}
            ${activeTrn.thirdPlaceName ? `<br>🥉 3-е место: <b>${esc(activeTrn.thirdPlaceName)}</b>` : ""}
          </div>
        </div>
      ` : ""}

      ${bracketHtml}

      ${groupTables.length ? `
        <div class="cmp-group-grid">
          ${groupTables.map((g) => `
            <div class="panel" style="margin:0">
              <h3 style="margin-top:0">${esc(g.name)}</h3>
              ${renderTournamentStandingsTableHtml(g.rows || [], hasShootoutPts)}
            </div>
          `).join("")}
        </div>
      ` : ""}

      <div class="cmp-grid-2">
        <div class="panel">
          <h3 style="margin-top:0">${activeTrn.formatType === "knockout" ? "Участники и приглашения" : groupTables.length ? "Статус приглашений" : "Турнирная таблица"}</h3>
          ${!groupTables.length && activeTrn.formatType !== "knockout" ? (
            Array.isArray(overallStandings) && overallStandings.length
              ? renderTournamentStandingsTableHtml(overallStandings, hasShootoutPts)
              : `<div class="empty">Участники ещё формируются.</div>`
          ) : ""}

          ${(!groupTables.length && activeTrn.formatType !== "knockout") ? `<h4 style="margin:14px 0 8px">Статус приглашений</h4>` : ""}
          <div style="display:flex;flex-direction:column;gap:6px">
            ${invList.map((x) => `
              <div class="row sp" style="padding:6px 10px;border:1px solid var(--line);border-radius:6px;font-size:13px">
                <div class="row" style="gap:6px;align-items:center">
                  ${x.teamLogo ? `<img src="${esc(x.teamLogo)}" alt="" style="width:18px;height:18px;object-fit:contain">` : ""}
                  <b>${esc(x.teamName)}</b>
                </div>
                <span style="font-weight:600;color:${x.status === "accepted" ? "#15803d" : x.status === "declined" ? "#b91c1c" : "#b45309"}">
                  ${x.status === "accepted" ? "✅ Участвует" : x.status === "declined" ? (x.autoDeclined ? "❌ Отклонён (срок МСК)" : "❌ Отказался") : "⏳ Приглашён"}
                </span>
              </div>
            `).join("")}
          </div>
        </div>

        <div class="panel">
          <div class="row sp" style="gap:8px;flex-wrap:wrap;margin-bottom:10px">
            <h3 style="margin:0">Календарь матчей</h3>
            ${scheduleRounds.length ? `<span class="small muted">Всего туров: <b>${scheduleRounds.length}</b></span>` : ""}
          </div>
          ${isAdmin && scheduleRounds.length ? `
            <div style="margin-bottom:12px;padding:10px 12px;background:#f8fbf9;border:1px solid var(--line);border-radius:8px">
              <div class="row" style="gap:6px;flex-wrap:wrap;align-items:center">
                <span class="small" style="font-weight:700;color:var(--deep)">📅 Перенос тура (МСК):</span>
                <select id="pub_trn_rs_round" style="font-size:12.5px;padding:4px 8px">
                  ${scheduleRounds.map((sr: any) => `
                    <option value="${sr.round}" data-rdate="${esc(sr.realDate || sr.gameDate)}" data-rtime="${esc(sr.realTime || "")}" ${firstShiftRound && sr.round === firstShiftRound.round ? "selected" : ""}>
                      ${esc(sr.title)} (${fmtDateRu(sr.realDate || sr.gameDate)})
                    </option>
                  `).join("")}
                </select>
                <input type="date" id="pub_trn_rs_date" value="${esc(firstShiftRound?.realDate || firstShiftRound?.gameDate || activeTrn.startDate)}" style="width:140px;font-size:12.5px;padding:4px 8px">
                <input type="time" id="pub_trn_rs_time" value="${esc(firstShiftRound?.realTime || "")}" style="width:100px;font-size:12.5px;padding:4px 8px">
                <label style="display:inline-flex;align-items:center;gap:4px;font-size:12px;cursor:pointer;color:#92400e"><input type="checkbox" id="pub_trn_rs_post" style="width:auto"> Перенос</label>
                <button type="button" class="btn alt sm" id="pub_trn_rs_apply">Применить</button>
              </div>
            </div>
          ` : ""}
          ${scheduleRounds.length ? `
            <div style="display:flex;flex-direction:column;gap:12px">
              ${scheduleRounds.map((sr: any) => {
                const rFx = (sr.fixtureIds || []).map((fid: string) => fxById.get(fid)).filter(Boolean);
                const rRealDate = sr.realDate || sr.gameDate;
                const rGameDate = sr.gameDate || rRealDate;
                const hasDiffGameDate = rRealDate && rGameDate && rRealDate !== rGameDate;
                return `
                  <div style="border:1px solid var(--line);border-radius:10px;padding:10px 12px;background:#fff">
                    <div class="row sp" style="gap:8px;flex-wrap:wrap;margin-bottom:8px;padding-bottom:6px;border-bottom:1px solid var(--line)">
                      <div>
                        <b style="font-size:13.5px;color:var(--deep)">${esc(sr.title)}</b>
                        ${sr.postponed ? ` <span class="tag sm" style="background:#fef3c7;color:#92400e;border-color:#f59e0b">Перенос</span>` : ""}
                      </div>
                      <div class="small muted">
                        ⏰ <b>${fmtDateRu(rRealDate)} МСК</b>${sr.realTime ? ` ${esc(sr.realTime)}` : ""}${hasDiffGameDate ? ` · 🎮 ${fmtDateRu(rGameDate)}` : ""}
                      </div>
                    </div>
                    ${rFx.length ? `
                      <div style="display:flex;flex-direction:column;gap:6px">
                        ${rFx.map((f: any) => {
                          const fRealD = f.realDate || f.gameDate || f.date;
                          const fRealT = f.realTime || f.time || "";
                          return `
                            <a href="#/match/${esc(f.id)}" style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:8px 10px;border:1px solid var(--line);border-radius:8px;background:#fbfdfc;color:inherit;text-decoration:none">
                              <div>
                                <div class="small muted">
                                  ${fmtDateRu(fRealD)} ${esc(fRealT)} МСК${f.postponed ? " · перенос" : ""}
                                  ${f.label && activeTrn.formatType === "groups_playoff" ? ` · ${esc(f.label)}` : ""}
                                </div>
                                <div style="font-weight:700;margin-top:2px">${esc(f.homeName || helpers.teamName(f.home))} — ${esc(f.awayName || helpers.teamName(f.away))}</div>
                              </div>
                              <div style="font:700 15px Unbounded,sans-serif;color:var(--deep);white-space:nowrap">
                                ${f.status === "done" ? `${f.hg}:${f.ag}${f.pen ? ` (п.)` : ""}` : f.status === "live" ? "LIVE" : "—:—"}
                              </div>
                            </a>
                          `;
                        }).join("")}
                      </div>
                    ` : `
                      <div class="small muted" style="padding:6px 2px">
                        📅 Запланировано матчей: <b>${sr.expectedMatchesCount || 0}</b> · ${esc(sr.drawNote || "Пары определятся перед началом этапа")}
                      </div>
                    `}
                  </div>
                `;
              }).join("")}
            </div>
          ` : Array.isArray(fxList) && fxList.length ? `
            <div style="display:flex;flex-direction:column;gap:8px">
              ${fxList.map((f: any) => `
                <a href="#/match/${esc(f.id)}" style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px 12px;border:1px solid var(--line);border-radius:8px;background:#fff;color:inherit;text-decoration:none">
                  <div>
                    <div class="small muted">${esc(f.label || `${f.round}-й тур`)} · ${fmtDateRu(f.realDate || f.gameDate || f.date)} ${esc(f.realTime || f.time || "")} МСК</div>
                    <div style="font-weight:700;margin-top:2px">${esc(f.homeName || helpers.teamName(f.home))} — ${esc(f.awayName || helpers.teamName(f.away))}</div>
                  </div>
                  <div style="font:700 15px Unbounded,sans-serif;color:var(--deep);white-space:nowrap">
                    ${f.status === "done" ? `${f.hg}:${f.ag}${f.pen ? ` (п.)` : ""}` : f.status === "live" ? "LIVE" : "—:—"}
                  </div>
                </a>
              `).join("")}
            </div>
          ` : `<div class="empty">Расписание матчей ещё не сформировано администратором.</div>`}
        </div>
      </div>

      ${(() => {
        const st = activeTrn.stats || {};
        const disc = activeTrn.discipline || {};
        const scorers: any[] = st.scorers || [];
        const assisters: any[] = st.assisters || [];
        const gaList: any[] = st.goalPlusAssist || [];
        const gks: any[] = st.goalkeepers || [];
        const teamStats: any[] = st.teams || [];
        const activeBans: any[] = disc.activePlayerBans || [];
        const staffBans: any[] = disc.activeStaffBans || [];
        const cautions: any[] = disc.yellowCautions || [];

        const renderLeaderBox = (title: string, rows: any[], valFn: (r: any) => string, subFn: (r: any) => string, emptyTxt: string) => `
          <div class="panel" style="margin:0">
            <h4 style="margin:0 0 8px">${esc(title)}</h4>
            ${rows.length ? `
              <div style="display:flex;flex-direction:column;gap:5px">
                ${rows.slice(0, 8).map((r: any, idx: number) => `
                  <div class="row sp" style="padding:6px 8px;border:1px solid var(--line);border-radius:7px;background:#fff;gap:8px;font-size:13px">
                    <div class="row" style="gap:7px;align-items:center;min-width:0">
                      <span class="muted" style="width:16px;text-align:center;font-weight:700">${idx + 1}</span>
                      ${r.teamLogo ? `<img src="${esc(r.teamLogo)}" alt="" style="width:18px;height:18px;object-fit:contain;flex-shrink:0">` : ""}
                      <div style="min-width:0">
                        <div style="font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(r.name)}</div>
                        <div class="small muted">${esc(r.teamName)}${subFn(r) ? ` · ${esc(subFn(r))}` : ""}</div>
                      </div>
                    </div>
                    <b style="color:var(--deep);white-space:nowrap">${esc(valFn(r))}</b>
                  </div>
                `).join("")}
              </div>
            ` : `<div class="muted small">${esc(emptyTxt)}</div>`}
          </div>
        `;

        return `
          <div class="panel">
            <div class="row sp" style="gap:10px;flex-wrap:wrap;margin-bottom:12px">
              <div>
                <h3 style="margin:0">📊 Статистика турнира</h3>
                <div class="small muted" style="margin-top:3px">
                  Матчей сыграно: <b>${st.totalMatchesDone || 0}</b> · Голов: <b>${st.totalGoals || 0}</b> (${st.avgGoalsPerMatch || 0} в среднем) · 🟨 ${st.totalYellows || 0} · 🟥 ${st.totalReds || 0}
                </div>
              </div>
              <a href="#/leaders/ind/${encodeURIComponent(activeTrn.compId)}" class="btn alt sm">📈 Полная статистика и аналитика</a>
            </div>
            <div class="cmp-group-grid">
              ${renderLeaderBox("⚽ Бомбардиры", scorers, (r) => `${r.g} г.`, (r) => `${r.m} м · xG ${r.xg}`, "Голов пока нет")}
              ${renderLeaderBox("🎯 Ассистенты", assisters, (r) => `${r.a} п.`, (r) => `${r.m} м`, "Голевых передач пока нет")}
              ${renderLeaderBox("🔥 Гол + пас", gaList, (r) => `${r.ga} (${r.g}+${r.a})`, (r) => `${r.m} м`, "Результативных действий пока нет")}
              ${renderLeaderBox("🧤 Вратари", gks, (r) => `${r.cs} сух. · ${r.sv} с.`, (r) => `${r.m} м`, "Данных по вратарям пока нет")}
            </div>
            ${teamStats.some((t: any) => t.m > 0) ? `
              <div style="margin-top:14px">
                <h4 style="margin:0 0 8px">Командные показатели</h4>
                <div class="wrap">
                  <table>
                    <thead>
                      <tr>
                        <th class="l">Команда</th>
                        <th>И</th>
                        <th>Г</th>
                        <th>ПР</th>
                        <th>xG</th>
                        <th>xGA</th>
                        <th>Уд</th>
                        <th>Створ</th>
                        <th>Фолы</th>
                        <th>Угл</th>
                        <th>ЖК</th>
                        <th>КК</th>
                        <th>Сухие</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${teamStats.map((t: any) => `
                        <tr>
                          <td class="l">
                            <div class="row" style="gap:6px;align-items:center">
                              ${t.teamLogo ? `<img src="${esc(t.teamLogo)}" alt="" style="width:18px;height:18px;object-fit:contain">` : ""}
                              <a href="#/team/${esc(t.tid)}"><b>${esc(t.teamName)}</b></a>
                            </div>
                          </td>
                          <td>${t.m}</td>
                          <td><b>${t.g}</b></td>
                          <td>${t.ga}</td>
                          <td>${t.xg}</td>
                          <td>${t.xga}</td>
                          <td>${t.sh}</td>
                          <td>${t.sot}</td>
                          <td>${t.fo}</td>
                          <td>${t.co}</td>
                          <td>${t.yc}</td>
                          <td>${t.rc}</td>
                          <td>${t.cs}</td>
                        </tr>
                      `).join("")}
                    </tbody>
                  </table>
                </div>
              </div>
            ` : ""}
          </div>

          <div class="panel">
            <div class="row sp" style="gap:8px;flex-wrap:wrap;margin-bottom:8px">
              <h3 style="margin:0">🟥 Дисциплина и дисквалификации этого турнира</h3>
              <span class="tag sm" style="background:#eff6ff;color:#1e40af;border-color:#bfdbfe">Автономный регламент турнира</span>
            </div>
            <div class="small muted" style="margin-bottom:12px;padding:8px 10px;border-radius:8px;background:#f8fbf9;border:1px solid var(--line)">
              На этот турнир <b>не распространяются</b> дисквалификации из РПЛ, Первой лиги, Кубка России и других турниров. Все жёлтые, красные карточки и дисквалификации учитываются строго внутри «${esc(activeTrn.name)}» и не переносятся в другие соревнования.
            </div>
            <div class="cmp-grid-2">
              <div>
                <h4 style="margin:0 0 8px">Отбывают дисквалификацию (${activeBans.length + staffBans.length})</h4>
                ${(activeBans.length || staffBans.length) ? `
                  <div style="display:flex;flex-direction:column;gap:6px">
                    ${activeBans.map((b: any) => `
                      <div class="row sp" style="padding:7px 10px;border:1px solid #fecaca;background:#fef2f2;border-radius:8px;font-size:13px;gap:8px">
                        <div class="row" style="gap:6px;align-items:center">
                          ${b.teamLogo ? `<img src="${esc(b.teamLogo)}" alt="" style="width:18px;height:18px;object-fit:contain">` : ""}
                          <div>
                            <b>${esc(b.name)}</b> <span class="small muted">(${esc(b.teamName)})</span>
                            <div class="small" style="color:#991b1b">${esc(b.reason)}</div>
                          </div>
                        </div>
                        <span class="tag sm" style="background:#fee2e2;color:#991b1b;border-color:#fca5a5">${esc(b.label)}</span>
                      </div>
                    `).join("")}
                    ${staffBans.map((sb: any) => `
                      <div class="row sp" style="padding:7px 10px;border:1px solid #fecaca;background:#fef2f2;border-radius:8px;font-size:13px;gap:8px">
                        <div class="row" style="gap:6px;align-items:center">
                          ${sb.teamLogo ? `<img src="${esc(sb.teamLogo)}" alt="" style="width:18px;height:18px;object-fit:contain">` : ""}
                          <div>
                            <b>${esc(sb.name)}</b> <span class="small muted">(штаб · ${esc(sb.teamName)})</span>
                            <div class="small" style="color:#991b1b">${esc(sb.reason)}</div>
                          </div>
                        </div>
                        <span class="tag sm" style="background:#fee2e2;color:#991b1b;border-color:#fca5a5">${sb.banLeft} м.</span>
                      </div>
                    `).join("")}
                  </div>
                ` : `<div class="muted small">Активных дисквалификаций в этом турнире нет.</div>`}
              </div>
              <div>
                <h4 style="margin:0 0 8px">Жёлтые карточки в турнире (${cautions.length})</h4>
                ${cautions.length ? `
                  <div style="display:flex;flex-direction:column;gap:5px;max-height:260px;overflow:auto">
                    ${cautions.slice(0, 20).map((c: any) => `
                      <div class="row sp" style="padding:6px 10px;border:1px solid var(--line);background:#fff;border-radius:7px;font-size:13px;gap:8px">
                        <div class="row" style="gap:6px;align-items:center">
                          ${c.teamLogo ? `<img src="${esc(c.teamLogo)}" alt="" style="width:18px;height:18px;object-fit:contain">` : ""}
                          <div>
                            <b>${esc(c.name)}</b> <span class="small muted">(${esc(c.teamName)})</span>
                          </div>
                        </div>
                        <span class="tag sm" style="${c.cycleYc === 3 ? "background:#fef3c7;color:#92400e;border-color:#f59e0b;font-weight:700" : ""}">🟨 ${c.cycleYc}/4 (всего ${c.totalYc})</span>
                      </div>
                    `).join("")}
                  </div>
                ` : `<div class="muted small">Предупреждений в этом турнире пока не вынесено.</div>`}
              </div>
            </div>
          </div>
        `;
      })()}
    </div>
  `;

  if (isAdmin && scheduleRounds.length) {
    const pubSel = app.querySelector("#pub_trn_rs_round") as HTMLSelectElement | null;
    const pubDate = app.querySelector("#pub_trn_rs_date") as HTMLInputElement | null;
    const pubTime = app.querySelector("#pub_trn_rs_time") as HTMLInputElement | null;
    const pubPost = app.querySelector("#pub_trn_rs_post") as HTMLInputElement | null;
    const pubApply = app.querySelector("#pub_trn_rs_apply") as HTMLButtonElement | null;
    if (pubSel) {
      pubSel.onchange = () => {
        const opt = pubSel.options[pubSel.selectedIndex];
        if (pubDate && opt?.dataset.rdate) pubDate.value = opt.dataset.rdate;
        if (pubTime) pubTime.value = opt?.dataset.rtime || "";
      };
    }
    if (pubApply) {
      pubApply.onclick = async () => {
        const round = Number(pubSel?.value || 1);
        const realDate = (pubDate?.value || "").trim();
        const realTime = (pubTime?.value || "").trim();
        const r = await helpers.act(
          () =>
            helpers.api(`/admin/tournament/${encodeURIComponent(activeTrn.id)}/round-schedule`, {
              round,
              ...(realDate ? { realDate } : {}),
              ...(realTime ? { realTime } : {}),
              ...(pubPost?.checked ? { postponed: true } : {}),
            }),
          (res: any) => `Тур ${round} перенесён (матчей обновлено: ${res?.updatedFixtures ?? 0})`
        );
        if (r) renderPublicTournamentsPage(app, activeTrn.id, helpers);
      };
    }
  }
}

if (typeof window !== "undefined") {
  window.__RPL_CAMPS__ = {
    renderClubCampsTab,
    renderAdminTournamentsTab,
    renderPublicTournamentsPage,
  };
}
