/* Клиентский модуль: Цели Совета директоров для Генерального директора и управление ими в админке */
export {};

export interface BoardGoalsHelpers {
  api: (path: string, body?: any) => Promise<any>;
  e: (s: any) => string;
  toast: (msg: string, err?: boolean) => void;
  teamLogo?: (id: string) => string;
}

declare global {
  interface Window {
    __RPL_BOARD_GOALS__?: {
      renderClubBoardGoalsTab: (
        host: HTMLElement,
        clubData: any,
        onRefreshClub: () => void,
        helpers: BoardGoalsHelpers
      ) => Promise<void>;
      renderAdminBoardGoalsTab: (
        host: HTMLElement,
        onRefreshAdmin: () => void,
        helpers: BoardGoalsHelpers
      ) => Promise<void>;
    };
  }
}

const CAT_META: Record<string, { icon: string; label: string; color: string }> = {
  league_place: { icon: "🏆", label: "Чемпионат", color: "#0f766e" },
  cup_stage: { icon: "🥇", label: "Кубок России", color: "#b45309" },
  finance_balance: { icon: "💶", label: "Финансы", color: "#1d4ed8" },
  fair_play: { icon: "⚖️", label: "Дисциплина", color: "#6d28d9" },
};

const STATUS_META: Record<string, { label: string; bg: string; fg: string; border: string; bar: string }> = {
  completed: { label: "✅ Выполнена", bg: "#dcfce7", fg: "#166534", border: "#86efac", bar: "#16a34a" },
  on_track: { label: "🟢 По графику", bg: "#ecfdf5", fg: "#065f46", border: "#6ee7b7", bar: "#10b981" },
  at_risk: { label: "🟠 Есть риск", bg: "#fffbeb", fg: "#92400e", border: "#fcd34d", bar: "#f59e0b" },
  failed: { label: "🔴 Провалена", bg: "#fef2f2", fg: "#991b1b", border: "#fca5a5", bar: "#dc2626" },
};

const TIER_META: Record<string, { bg: string; fg: string; border: string }> = {
  top: { bg: "#fef3c7", fg: "#92400e", border: "#fcd34d" },
  mid: { bg: "#e0f2fe", fg: "#075985", border: "#7dd3fc" },
  survival: { bg: "#f1f5f9", fg: "#334155", border: "#cbd5e1" },
};

const CUP_STAGE_OPTIONS: Array<{ val: number; label: string }> = [
  { val: 1, label: "Групповой этап / ранняя стадия" },
  { val: 2, label: "1/8 финала / плей-офф" },
  { val: 3, label: "1/4 финала" },
  { val: 4, label: "Полуфинал" },
  { val: 5, label: "Финал" },
  { val: 6, label: "Победа в Кубке" },
];

function fmtEur(v: number, withPlus = false): string {
  const n = Math.round(Number(v) || 0);
  const abs = Math.abs(n).toLocaleString("ru-RU");
  if (n < 0) return `-€${abs}`;
  if (withPlus && n > 0) return `+€${abs}`;
  return `€${abs}`;
}

function ensureStyles() {
  if (typeof document === "undefined") return;
  if (document.getElementById("rpl_board_goals_css")) return;
  const st = document.createElement("style");
  st.id = "rpl_board_goals_css";
  st.textContent = `
    .bg-wrap{display:flex;flex-direction:column;gap:14px;min-width:0;max-width:100%;font-variant-numeric:tabular-nums}
    .bg-hero{
      background:linear-gradient(135deg,#0b1e16 0%,#123828 58%,#0d281c 100%);
      color:#fff;border-radius:16px;padding:18px 20px;border:1px solid rgba(255,255,255,0.14);
      display:flex;flex-direction:column;gap:14px;box-shadow:0 12px 26px -14px rgba(11,30,22,0.5)
    }
    .bg-hero-top{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
    .bg-hero-left{display:flex;align-items:center;gap:12px;min-width:0}
    .bg-club-logo{width:46px;height:46px;border-radius:12px;background:rgba(255,255,255,0.95);padding:5px;object-fit:contain;flex-shrink:0}
    .bg-role-line{display:flex;align-items:center;gap:7px;flex-wrap:wrap;font-size:12px;color:#c7ddd0;margin-bottom:3px}
    .bg-role-tag{background:rgba(240,196,25,0.18);color:#fde047;border:1px solid rgba(240,196,25,0.45);border-radius:6px;padding:2px 8px;font-weight:800;font-size:11px;white-space:nowrap}
    .bg-hero-title{font:800 clamp(17px,2.4vw,21px)/1.2 Unbounded,sans-serif;margin:0;color:#fff}
    .bg-hero-sub{font-size:12.5px;color:#b7d3c3;margin-top:3px;line-height:1.4}
    .bg-base-note{
      display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;
      background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.12);border-radius:10px;
      padding:8px 12px;font-size:12px;color:#d6ebe0
    }
    .bg-trust-box{min-width:210px;max-width:280px;flex:0 1 250px;background:rgba(255,255,255,0.08);border:1px solid rgba(255,255,255,0.16);border-radius:12px;padding:10px 13px}
    .bg-trust-row{display:flex;align-items:baseline;justify-content:space-between;gap:8px;margin-bottom:6px}
    .bg-trust-lbl{font-size:11.5px;color:#c7ddd0;font-weight:600}
    .bg-trust-val{font:800 18px Unbounded,sans-serif}
    .bg-trust-bar{height:8px;border-radius:99px;background:rgba(255,255,255,0.15);overflow:hidden}
    .bg-trust-fill{height:100%;border-radius:99px;transition:width .25s ease}
    .bg-trust-note{font-size:11.5px;margin-top:5px;color:#e2f2e9;font-weight:600}

    .bg-kpi-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}
    @media(max-width:860px){.bg-kpi-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
    @media(max-width:440px){.bg-kpi-grid{grid-template-columns:minmax(0,1fr)}}
    .bg-kpi{background:rgba(255,255,255,0.07);border:1px solid rgba(255,255,255,0.12);border-radius:10px;padding:10px 12px}
    .bg-kpi-lbl{font-size:11px;color:#b7d3c3}
    .bg-kpi-val{font:800 14.5px Unbounded,sans-serif;color:#fff;margin-top:3px;word-break:break-word}
    .bg-kpi-sub{font-size:11px;color:#b7d3c3;margin-top:3px}
    .bg-kpi-val.pos{color:#6ee7b7}
    .bg-kpi-val.neg{color:#fca5a5}
    .bg-kpi-val.gold{color:#fde047}

    .bg-alert{border-radius:12px;padding:12px 15px;display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap;font-size:13px;line-height:1.45}
    .bg-alert.warn{background:#fef2f2;border:1.5px solid #fca5a5;color:#991b1b}
    .bg-alert.amber{background:#fffbeb;border:1.5px solid #fcd34d;color:#92400e}
    .bg-alert.good{background:#f0fdf4;border:1.5px solid #86efac;color:#166534}
    .bg-alert.info{background:#f8fafc;border:1px solid var(--line);color:#334155}

    .bg-sec-hdr{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-top:2px}
    .bg-sec-title{font:800 15px/1.25 Onest,sans-serif;color:var(--ink);margin:0;display:flex;align-items:center;gap:8px;flex-wrap:wrap}
    .bg-sec-rule{font-size:12px;font-weight:700;padding:4px 10px;border-radius:7px;border:1px solid;white-space:nowrap}
    .bg-sec-rule.main{background:#fef2f2;color:#991b1b;border-color:#fca5a5}
    .bg-sec-rule.bonus{background:#fffbeb;color:#92400e;border-color:#fcd34d}

    .bg-goals-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
    @media(max-width:760px){.bg-goals-grid{grid-template-columns:minmax(0,1fr)}}
    .bg-bonus-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}
    @media(max-width:960px){.bg-bonus-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
    @media(max-width:620px){.bg-bonus-grid{grid-template-columns:minmax(0,1fr)}}

    .bg-card{
      background:var(--panel,#fff);border:1px solid var(--line);border-radius:14px;padding:15px 16px;
      display:flex;flex-direction:column;gap:9px;min-width:0
    }
    .bg-card.bonus-card{background:linear-gradient(180deg,#fdfbf7 0%,#ffffff 40%);border-color:#e5d5b7}
    .bg-card.completed{border-color:#86efac;background:linear-gradient(180deg,#f0fdf4 0%,#ffffff 38%)}
    .bg-card.failed{border-color:#fca5a5;background:linear-gradient(180deg,#fef2f2 0%,#ffffff 38%)}
    .bg-card-top{display:flex;align-items:flex-start;justify-content:space-between;gap:8px;flex-wrap:wrap}
    .bg-cat{display:inline-flex;align-items:center;gap:6px;font-size:11.5px;font-weight:800;color:var(--muted);text-transform:uppercase;letter-spacing:.03em}
    .bg-status{font-size:11px;font-weight:700;padding:3px 8px;border-radius:6px;border:1px solid;white-space:nowrap}
    .bg-card-title{font:800 15px/1.3 Onest,sans-serif;color:var(--ink);margin:0}
    .bg-card-desc{font-size:12.5px;color:var(--muted);line-height:1.4;margin:0}
    .bg-progress-row{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:12.5px;font-weight:700;color:var(--ink)}
    .bg-bar{height:8px;border-radius:99px;background:#e2e8f0;overflow:hidden}
    .bg-bar-fill{height:100%;border-radius:99px;transition:width .25s ease}
    .bg-card-foot{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;padding-top:8px;border-top:1px dashed var(--line)}
    .bg-reward{display:inline-flex;align-items:center;gap:5px;font-size:12px;font-weight:800;color:#065f46;background:#ecfdf5;border:1px solid #a7f3d0;padding:4px 9px;border-radius:7px}
    .bg-reward.sym{color:#92400e;background:#fffbeb;border-color:#fde68a}
    .bg-detail{font-size:12px;color:var(--muted);line-height:1.35}

    /* Admin table & pool */
    .bg-adm-filters{display:flex;align-items:center;gap:8px;flex-wrap:wrap;justify-content:space-between}
    .bg-adm-pills{display:flex;gap:6px;flex-wrap:wrap}
    .bg-adm-pill{border:1px solid var(--line);background:#fff;color:var(--ink);border-radius:8px;padding:6px 11px;font-size:12.5px;font-weight:700;cursor:pointer;min-height:34px}
    .bg-adm-pill.on{background:var(--deep);border-color:var(--deep);color:#f0c419}
    .bg-adm-tbl{width:100%;border-collapse:collapse;font-size:13px}
    .bg-adm-tbl th{text-align:left;padding:9px 10px;background:#f8fafc;border-bottom:1.5px solid var(--line);font-size:11px;color:var(--muted);text-transform:uppercase;white-space:nowrap}
    .bg-adm-tbl td{padding:9px 10px;border-bottom:1px solid var(--line);vertical-align:middle}
    .bg-dot-row{display:flex;gap:4px;align-items:center;flex-wrap:nowrap}
    .bg-dot{display:inline-flex;align-items:center;justify-content:center;width:23px;height:23px;border-radius:6px;font-size:11.5px;border:1px solid}
    .bg-pool-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:8px;margin-top:10px}
    .bg-pool-item{background:#f8fafc;border:1px solid var(--line);border-radius:10px;padding:9px 11px;font-size:12px;display:flex;flex-direction:column;gap:3px}

    /* Modal */
    .bg-modal-back{position:fixed;inset:0;background:rgba(15,23,42,0.55);z-index:9999;display:flex;align-items:center;justify-content:center;padding:14px}
    .bg-modal{background:#fff;border-radius:16px;width:100%;max-width:600px;max-height:90vh;overflow-y:auto;padding:18px 20px;box-shadow:0 24px 60px rgba(0,0,0,0.3);display:flex;flex-direction:column;gap:12px}
    .bg-modal h3{margin:0;font:800 17px Unbounded,sans-serif;color:var(--ink)}
    .bg-field-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px}
    @media(max-width:520px){.bg-field-grid{grid-template-columns:1fr}}
    .bg-field label{display:block;font-size:11.5px;font-weight:700;color:var(--muted);margin-bottom:3px}
    .bg-field input,.bg-field select{width:100%;box-sizing:border-box;border:1px solid var(--line);border-radius:8px;padding:7px 10px;font-size:13px;background:#fff;color:var(--ink)}
  `;
  document.head.appendChild(st);
}

function trustColor(tone: string): string {
  if (tone === "good") return "#4ade80";
  if (tone === "ok") return "#38bdf8";
  if (tone === "warn") return "#fbbf24";
  return "#f87171";
}

function openConfirmModal(title: string, bodyHtml: string, confirmText: string, danger = false): Promise<boolean> {
  return new Promise((resolve) => {
    const back = document.createElement("div");
    back.className = "bg-modal-back";
    back.innerHTML = `
      <div class="bg-modal" style="max-width:440px">
        <h3>${title}</h3>
        <div style="font-size:13.5px;color:#334155;line-height:1.5">${bodyHtml}</div>
        <div class="row" style="justify-content:flex-end;gap:8px;margin-top:6px">
          <button type="button" class="btn alt" data-bg-cancel>Отмена</button>
          <button type="button" class="btn" data-bg-ok style="${danger ? "background:#dc2626;color:#fff" : ""}">${confirmText}</button>
        </div>
      </div>`;
    document.body.appendChild(back);
    const done = (v: boolean) => {
      back.remove();
      resolve(v);
    };
    back.querySelector("[data-bg-cancel]")?.addEventListener("click", () => done(false));
    back.querySelector("[data-bg-ok]")?.addEventListener("click", () => done(true));
    back.addEventListener("click", (ev) => {
      if (ev.target === back) done(false);
    });
  });
}

function openEditGoalsModal(row: any, season: string, helpers: BoardGoalsHelpers, onSaved: () => void) {
  const { e, api, toast } = helpers;
  const back = document.createElement("div");
  back.className = "bg-modal-back";

  const goalFieldsHtml = (row.goals || []).map((g: any) => {
    const cm = CAT_META[g.category] || { icon: "📌", label: g.category };
    let targetInput = "";
    if (g.category === "cup_stage") {
      targetInput = `<select data-g-target="${e(g.id)}">${CUP_STAGE_OPTIONS.map((o) =>
        `<option value="${o.val}" ${Number(g.targetStage ?? g.targetValue) === o.val ? "selected" : ""}>${e(o.label)}</option>`
      ).join("")}</select>`;
    } else if (g.category === "fair_play") {
      targetInput = `
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">
          <div><label>Мин. Фэйр-плэй</label><input type="number" data-g-target="${e(g.id)}" value="${Number(g.targetValue || 86)}" min="0" max="130"></div>
          <div><label>Макс. штрафов</label><input type="number" data-g-extra="${e(g.id)}" value="${Number(g.targetExtra ?? 3)}" min="0" max="30"></div>
        </div>`;
    } else if (g.category === "league_place") {
      targetInput = `<input type="number" data-g-target="${e(g.id)}" value="${Number(g.targetValue || 8)}" min="1" max="30">`;
    } else {
      targetInput = `<input type="number" data-g-target="${e(g.id)}" value="${Math.round(Number(g.targetValue || 0))}" min="0" step="10000">`;
    }
    return `
      <div style="border:1px solid var(--line);border-radius:10px;padding:10px 12px;background:#f8fafc">
        <div style="font-weight:800;font-size:13px;margin-bottom:6px">${cm.icon} ${e(cm.label)}</div>
        <div class="bg-field-grid">
          <div class="bg-field">
            <label>${g.category === "league_place" ? "Цель (место не ниже)" : g.category === "cup_stage" ? "Целевая стадия" : g.category === "finance_balance" ? "Порог бюджета (€)" : "Критерий"}</label>
            ${targetInput}
          </div>
          <div class="bg-field">
            <label>Премия за выполнение (€)</label>
            <input type="number" data-g-reward="${e(g.id)}" value="${Math.round(Number(g.rewardEur || 0))}" min="0" step="5000">
          </div>
        </div>
      </div>`;
  }).join("");

  const bonusFieldsHtml = (row.bonusGoals || []).map((bg: any) => `
    <div style="border:1px solid #e5d5b7;border-radius:10px;padding:10px 12px;background:#fdfbf7">
      <div style="font-weight:800;font-size:13px;margin-bottom:6px">${e(bg.icon || "✨")} ${e(bg.title)} <span class="small muted" style="font-weight:600">(${e(bg.targetLabel)})</span></div>
      <div class="bg-field-grid">
        <div class="bg-field">
          <label>Целевое значение</label>
          <input type="number" data-b-target="${e(bg.id)}" value="${Math.round(Number(bg.targetValue ?? 0))}" min="0" step="1" ${bg.key === "derby_unbeaten" || bg.key === "zero_fines" ? "disabled" : ""}>
        </div>
        <div class="bg-field">
          <label>Символическая премия (€)</label>
          <input type="number" data-b-reward="${e(bg.id)}" value="${Math.round(Number(bg.rewardEur || 0))}" min="0" step="1000">
        </div>
      </div>
    </div>`).join("");

  const mainCutPct = Number(row.zeroGoalsCutPct ?? 50);
  const bonusCutPct = Number(row.zeroBonusCutPct ?? 15);
  const penaltyBase = Number(row.penaltyBaseEur ?? row.budget ?? 0);
  const floorBudget = Number(row.floorBudgetEur ?? 0);

  back.innerHTML = `
    <div class="bg-modal">
      <div class="row sp" style="align-items:center;gap:8px">
        <h3>✏️ Цели Совета: ${e(row.teamName)}</h3>
        <button type="button" class="btn alt sm" data-close>✕</button>
      </div>
      <div class="small muted">
        ${e(row.leagueLabel)} · ${e(row.tierLabel)} · Сезон ${e(season)} · Бюджет: <b>${fmtEur(row.budget)}</b><br/>
        База расчёта штрафов: <b>${fmtEur(penaltyBase)}</b> (минимум клуба: ${fmtEur(floorBudget)})
      </div>

      <div style="font-weight:800;font-size:13px;color:var(--ink);margin-top:2px">🎯 Основные задачи (4 шт.)</div>
      <div style="display:flex;flex-direction:column;gap:8px">${goalFieldsHtml}</div>

      ${bonusFieldsHtml ? `
        <div style="font-weight:800;font-size:13px;color:#92400e;margin-top:4px">✨ Дополнительные вызовы (ротация из БД)</div>
        <div style="display:flex;flex-direction:column;gap:8px">${bonusFieldsHtml}</div>
      ` : ""}

      <div style="border:1.5px solid #fca5a5;background:#fef2f2;border-radius:10px;padding:10px 12px">
        <div class="bg-field-grid">
          <div class="bg-field">
            <label style="color:#991b1b">🔻 Штраф за 0 осн. задач (−${mainCutPct}% от базы, €)</label>
            <input type="number" id="bg_edit_cut" value="${Math.round(Number(row.zeroGoalsCutEur || 0))}" min="0" step="5000">
          </div>
          <div class="bg-field">
            <label style="color:#92400e">⚠️ Штраф за 0 доп. вызовов (−${bonusCutPct}% от базы, €)</label>
            <input type="number" id="bg_edit_bonus_cut" value="${Math.round(Number(row.zeroBonusCutEur || 0))}" min="0" step="5000">
          </div>
        </div>
      </div>

      <div class="row" style="justify-content:flex-end;gap:8px;margin-top:4px">
        <button type="button" class="btn alt" data-close>Отмена</button>
        <button type="button" class="btn" id="bg_edit_save">💾 Сохранить цели</button>
      </div>
    </div>`;

  document.body.appendChild(back);
  const close = () => back.remove();
  back.querySelectorAll("[data-close]").forEach((b) => b.addEventListener("click", close));
  back.addEventListener("click", (ev) => { if (ev.target === back) close(); });

  back.querySelector("#bg_edit_save")?.addEventListener("click", async () => {
    const cutVal = Number((back.querySelector("#bg_edit_cut") as HTMLInputElement)?.value || 0);
    const bonusCutVal = Number((back.querySelector("#bg_edit_bonus_cut") as HTMLInputElement)?.value || 0);
    const goalsPatch = (row.goals || []).map((g: any) => {
      const targetEl = back.querySelector(`[data-g-target="${g.id}"]`) as HTMLInputElement | HTMLSelectElement | null;
      const extraEl = back.querySelector(`[data-g-extra="${g.id}"]`) as HTMLInputElement | null;
      const rewardEl = back.querySelector(`[data-g-reward="${g.id}"]`) as HTMLInputElement | null;
      const out: any = {
        id: g.id,
        targetValue: targetEl ? Number(targetEl.value || 0) : g.targetValue,
        rewardEur: rewardEl ? Number(rewardEl.value || 0) : g.rewardEur,
      };
      if (extraEl) out.targetExtra = Number(extraEl.value || 0);
      return out;
    });
    const bonusPatch = (row.bonusGoals || []).map((bg: any) => {
      const targetEl = back.querySelector(`[data-b-target="${bg.id}"]`) as HTMLInputElement | null;
      const rewardEl = back.querySelector(`[data-b-reward="${bg.id}"]`) as HTMLInputElement | null;
      return {
        id: bg.id,
        targetValue: targetEl && !targetEl.disabled ? Number(targetEl.value || 0) : bg.targetValue,
        rewardEur: rewardEl ? Number(rewardEl.value || 0) : bg.rewardEur,
      };
    });
    const r = await api("/admin/board-goals/update", {
      teamId: row.teamId,
      season,
      zeroGoalsCutEur: cutVal,
      zeroBonusCutEur: bonusCutVal,
      goals: goalsPatch,
      bonusGoals: bonusPatch,
    });
    if (r?.error) return toast(r.error, true);
    toast(`Цели для «${row.teamName}» сохранены`);
    close();
    onSaved();
  });
}

async function renderClubBoardGoalsTab(
  host: HTMLElement,
  clubData: any,
  _onRefreshClub: () => void,
  helpers: BoardGoalsHelpers
) {
  ensureStyles();
  const { e, api } = helpers;
  host.innerHTML = `<div class="panel">Загрузка задач Совета директоров…</div>`;

  let data = clubData?.boardGoals || null;
  if (!data) {
    const tid = clubData?.team?.id || "";
    const qs = tid ? `?teamId=${encodeURIComponent(tid)}` : "";
    const res = await api(`/club/board-goals${qs}`);
    if (res && !res.error && res.record) data = res;
  }
  if (!data?.record) {
    host.innerHTML = `<div class="panel"><div class="empty">Не удалось загрузить цели Совета директоров.</div></div>`;
    return;
  }

  const { record, goals = [], bonusGoals = [], summary, history = [] } = data;
  const tLogo = clubData?.team?.logo || helpers.teamLogo?.(record.teamId) || "";
  const settled = record.settled || null;
  const tColor = trustColor(summary.trustTone);

  const mainCutPct = Number(record.zeroGoalsCutPct ?? 50);
  const bonusCutPct = Number(record.zeroBonusCutPct ?? 15);
  const mainCutEur = Number(record.zeroGoalsCutEur ?? 0);
  const bonusCutEur = Number(record.zeroBonusCutEur ?? 0);
  const penaltyBaseEur = Number(summary.penaltyBaseEur ?? record.penaltyBaseEur ?? record.startBudget ?? 0);
  const floorBudgetEur = Number(summary.floorBudgetEur ?? record.floorBudgetEur ?? 0);

  const mainDoneOrTrack = (summary.completedCount || 0) + (summary.onTrackCount || 0);
  const bonusDoneOrTrack = (summary.bonusCompletedCount || 0) + (summary.bonusOnTrackCount || 0);
  const zeroMainRisk = !settled && mainDoneOrTrack === 0;
  const zeroBonusRisk = !settled && (summary.bonusTotalGoals || 0) > 0 && bonusDoneOrTrack === 0;
  const tierStyle = TIER_META[record.tier] || TIER_META.mid;

  const baseSourceLabel = penaltyBaseEur > floorBudgetEur
    ? "стартовый бюджет сезона (выше минимума клуба)"
    : "минимальный ориентир клуба";

  host.innerHTML = `
    <div class="bg-wrap">
      <div class="bg-hero">
        <div class="bg-hero-top">
          <div class="bg-hero-left">
            ${tLogo ? `<img class="bg-club-logo" src="${e(tLogo)}" alt=""/>` : ""}
            <div style="min-width:0">
              <div class="bg-role-line">
                <span class="bg-role-tag">👔 Генеральный директор</span>
                <span>${e(record.leagueLabel)} · ${e(record.tierLabel)} · Сезон ${e(record.season)}</span>
              </div>
              <h2 class="bg-hero-title">Задачи Совета директоров</h2>
              <div class="bg-hero-sub">
                Основные задачи: если <b>0/${summary.totalGoals}</b> — урезание <b>−${mainCutPct}%</b> (${fmtEur(-mainCutEur)}).
                Доп. вызовы (ротация каждый сезон): если <b>0/${summary.bonusTotalGoals}</b> — урезание <b>−${bonusCutPct}%</b> (${fmtEur(-bonusCutEur)}).
              </div>
            </div>
          </div>
          <div class="bg-trust-box">
            <div class="bg-trust-row">
              <span class="bg-trust-lbl">Доверие Совета</span>
              <span class="bg-trust-val" style="color:${tColor}">${summary.trustScore}%</span>
            </div>
            <div class="bg-trust-bar">
              <div class="bg-trust-fill" style="width:${summary.trustScore}%;background:${tColor}"></div>
            </div>
            <div class="bg-trust-note">${e(summary.trustLabel)}</div>
          </div>
        </div>

        <div class="bg-kpi-grid">
          <div class="bg-kpi">
            <div class="bg-kpi-lbl">Прогресс задач</div>
            <div class="bg-kpi-val">Осн. ${summary.completedCount}/${summary.totalGoals} · Доп. ${summary.bonusCompletedCount}/${summary.bonusTotalGoals}</div>
            <div class="bg-kpi-sub">В плане: ${summary.onTrackCount} осн. · ${summary.bonusOnTrackCount} доп.</div>
          </div>
          <div class="bg-kpi">
            <div class="bg-kpi-lbl">Макс. пакет премий</div>
            <div class="bg-kpi-val gold">${fmtEur(summary.maxBonusEur, true)}</div>
            <div class="bg-kpi-sub">Осн. ${fmtEur(summary.maxMainBonusEur)} + симв. ${fmtEur(summary.maxExtraBonusEur)}</div>
          </div>
          <div class="bg-kpi">
            <div class="bg-kpi-lbl">${settled ? "Итоговое решение" : "Прогноз итога"}</div>
            <div class="bg-kpi-val ${(settled ? settled.deltaEur : summary.projectedDeltaEur) < 0 ? "neg" : "pos"}">${fmtEur(settled ? settled.deltaEur : summary.projectedDeltaEur, true)}</div>
            <div class="bg-kpi-sub">${settled ? `Премии ${fmtEur(settled.bonusEur)} · Штраф ${fmtEur(-settled.cutEur)}` : `Прогноз штрафа: ${fmtEur(-(summary.projectedCutEur || 0))}`}</div>
          </div>
          <div class="bg-kpi">
            <div class="bg-kpi-lbl">Риск урезания (−${mainCutPct}% / −${bonusCutPct}%)</div>
            <div class="bg-kpi-val neg">${fmtEur(-mainCutEur)} / ${fmtEur(-bonusCutEur)}</div>
            <div class="bg-kpi-sub">При 0 осн. и 0 доп.: ${fmtEur(-(mainCutEur + bonusCutEur))}</div>
          </div>
        </div>

        <div class="bg-base-note">
          <span>📐 База расчёта штрафов клуба: <b>${fmtEur(penaltyBaseEur)}</b> (${baseSourceLabel})</span>
          <span>Минимум клуба: <b>${fmtEur(floorBudgetEur)}</b> · Старт сезона: <b>${fmtEur(record.startBudget || 0)}</b></span>
        </div>
      </div>

      ${settled ? `
        <div class="bg-alert ${settled.deltaEur >= 0 ? "good" : "warn"}">
          <div>
            <b>${settled.deltaEur >= 0 ? "✅ Итоги сезона подведены — премии зачислены в банк" : "🔻 Итоги сезона подведены — применены санкции Совета"}</b><br/>
            <span>
              ${e(settled.verdictLabel)}.
              Осн.: <b>${settled.completedCount}/${settled.totalGoals}</b> (${fmtEur(settled.mainBonusEur ?? settled.bonusEur, true)}),
              Доп.: <b>${settled.bonusCompletedCount ?? 0}/${settled.bonusTotalGoals ?? 0}</b> (${fmtEur(settled.extraBonusEur ?? 0, true)}).
              ${settled.cutEur > 0 ? `Урезание: <b>${fmtEur(-settled.cutEur)}</b>.` : ""}
              Итоговое влияние на бюджет: <b>${fmtEur(settled.deltaEur, true)}</b>.
            </span>
          </div>
          <span class="tag" style="font-weight:700">${new Date(settled.settledAt).toLocaleDateString("ru-RU")}</span>
        </div>
      ` : zeroMainRisk && zeroBonusRisk ? `
        <div class="bg-alert warn">
          <div>
            <b>🚨 Критический риск −${mainCutPct + bonusCutPct}% бюджета!</b><br/>
            <span>Сейчас в зачёт не идёт ни одна основная задача (0/${summary.totalGoals} → <b>${fmtEur(-mainCutEur)}</b>) и ни один дополнительный вызов (0/${summary.bonusTotalGoals} → <b>${fmtEur(-bonusCutEur)}</b>). Суммарный штраф при таком финише — <b>${fmtEur(-(mainCutEur + bonusCutEur))}</b> от базы ${fmtEur(penaltyBaseEur)}.</span>
          </div>
        </div>
      ` : zeroMainRisk ? `
        <div class="bg-alert warn">
          <div>
            <b>⚠️ Угроза штрафа −${mainCutPct}% за основные задачи!</b><br/>
            <span>Ни одна основная задача не идёт в зачёт (0/${summary.totalGoals}). Если так завершится сезон, Совет урежет бюджет на <b>${fmtEur(mainCutEur)}</b> от базы ${fmtEur(penaltyBaseEur)}.</span>
          </div>
        </div>
      ` : zeroBonusRisk ? `
        <div class="bg-alert amber">
          <div>
            <b>⚠️ Угроза штрафа −${bonusCutPct}% за дополнительные вызовы!</b><br/>
            <span>Нужно выполнить хотя бы <b>1 дополнительный вызов</b> из ${summary.bonusTotalGoals}. Иначе Совет урежет бюджет на <b>${fmtEur(bonusCutEur)}</b> от базы ${fmtEur(penaltyBaseEur)}.</span>
          </div>
        </div>
      ` : `
        <div class="bg-alert info">
          <div>
            <b>ℹ️ Условия контракта на сезон ${e(record.season)}:</b> награды и урезание калиброваны под дивизион (<b>${e(record.leagueLabel)}</b>) и уровень клуба (<span style="background:${tierStyle.bg};color:${tierStyle.fg};border:1px solid ${tierStyle.border};border-radius:5px;padding:1px 6px;font-size:11.5px;font-weight:700">${e(record.tierLabel)}</span>). Итог фиксируется в <b>VLF Банке</b> после окончания сезона.
          </div>
          <span class="small muted">Сыграно в лиге: <b>${summary.leaguePlayed}/${summary.leagueTotalExpected}</b> (${summary.seasonProgressPct}%)</span>
        </div>
      `}

      <div class="bg-sec-hdr">
        <h3 class="bg-sec-title">🎯 Основные задачи Совета (${goals.length} шт.)</h3>
        <span class="bg-sec-rule main">Если 0/${goals.length}: −${mainCutPct}% (${fmtEur(-mainCutEur)})</span>
      </div>

      <div class="bg-goals-grid">
        ${goals.map((g: any) => {
          const cm = CAT_META[g.category] || { icon: "📌", label: g.category, color: "#0f766e" };
          const sm = STATUS_META[g.status] || STATUS_META.on_track;
          return `
            <div class="bg-card ${g.status === "completed" ? "completed" : g.status === "failed" ? "failed" : ""}">
              <div class="bg-card-top">
                <span class="bg-cat">${cm.icon} ${e(cm.label)}</span>
                <span class="bg-status" style="background:${sm.bg};color:${sm.fg};border-color:${sm.border}">${sm.label}</span>
              </div>
              <h3 class="bg-card-title">${e(g.title)}</h3>
              <p class="bg-card-desc">${e(g.description)}</p>
              <div class="bg-progress-row">
                <span>Сейчас: ${e(g.currentLabel)}</span>
                <span style="color:${sm.fg}">${g.progressPct}%</span>
              </div>
              <div class="bg-bar"><div class="bg-bar-fill" style="width:${g.progressPct}%;background:${sm.bar}"></div></div>
              <div class="bg-card-foot">
                <span class="bg-reward">💶 ${fmtEur(g.rewardEur, true)}</span>
                <span class="bg-detail">Цель: <b>${e(g.targetLabel)}</b></span>
              </div>
              <div class="bg-detail">${e(g.detail)}</div>
            </div>`;
        }).join("")}
      </div>

      ${bonusGoals.length ? `
        <div class="bg-sec-hdr" style="margin-top:6px">
          <h3 class="bg-sec-title">✨ Дополнительные вызовы (${bonusGoals.length} шт., ротация каждый сезон)</h3>
          <span class="bg-sec-rule bonus">Если 0/${bonusGoals.length}: −${bonusCutPct}% (${fmtEur(-bonusCutEur)})</span>
        </div>

        <div class="bg-bonus-grid">
          ${bonusGoals.map((bg: any) => {
            const sm = STATUS_META[bg.status] || STATUS_META.on_track;
            return `
              <div class="bg-card bonus-card ${bg.status === "completed" ? "completed" : bg.status === "failed" ? "failed" : ""}">
                <div class="bg-card-top">
                  <span class="bg-cat">${e(bg.icon || "✨")} Вызов сезона</span>
                  <span class="bg-status" style="background:${sm.bg};color:${sm.fg};border-color:${sm.border}">${sm.label}</span>
                </div>
                <h3 class="bg-card-title">${e(bg.title)}</h3>
                <p class="bg-card-desc">${e(bg.description)}</p>
                <div class="bg-progress-row">
                  <span>${e(bg.currentLabel)}</span>
                  <span style="color:${sm.fg}">${bg.progressPct}%</span>
                </div>
                <div class="bg-bar"><div class="bg-bar-fill" style="width:${bg.progressPct}%;background:${sm.bar}"></div></div>
                <div class="bg-card-foot">
                  <span class="bg-reward sym">🏅 ${fmtEur(bg.rewardEur, true)}</span>
                  <span class="bg-detail"><b>${e(bg.targetLabel)}</b></span>
                </div>
                <div class="bg-detail">${e(bg.detail)}</div>
              </div>`;
          }).join("")}
        </div>
      ` : ""}

      ${history.length ? `
        <div class="panel">
          <h3 style="margin:0 0 10px;font-size:15px">📜 Архив вердиктов Совета директоров</h3>
          <div style="display:flex;flex-direction:column;gap:8px">
            ${history.map((h: any) => `
              <div class="row sp" style="flex-wrap:wrap;gap:8px;padding:9px 12px;background:#f8fafc;border:1px solid var(--line);border-radius:10px">
                <div>
                  <b>Сезон ${e(h.season)}</b> · <span class="muted small">${e(h.leagueLabel)} (${e(h.tierLabel)})</span>
                  <div class="small muted">
                    ${e(h.verdictLabel)} · осн. ${h.completedCount}/${h.totalGoals}${h.bonusTotalGoals ? ` · доп. ${h.bonusCompletedCount ?? 0}/${h.bonusTotalGoals}` : ""}
                    ${(h.bonusEur || h.cutEur) ? ` · Премии: ${fmtEur(h.bonusEur || 0, true)}${h.cutEur ? ` · Урезание: ${fmtEur(-h.cutEur)}` : ""}` : ""}
                  </div>
                </div>
                <span class="tag" style="font-weight:800;background:${h.deltaEur >= 0 ? "#dcfce7" : "#fee2e2"};color:${h.deltaEur >= 0 ? "#166534" : "#991b1b"}">${fmtEur(h.deltaEur, true)}</span>
              </div>`).join("")}
          </div>
        </div>` : ""}
    </div>
  `;
}

let ADMIN_COMP_FILTER = "all";
let ADMIN_SEARCH = "";
let ADMIN_SHOW_POOL = false;

async function renderAdminBoardGoalsTab(
  host: HTMLElement,
  _onRefreshAdmin: () => void,
  helpers: BoardGoalsHelpers
) {
  ensureStyles();
  const { e, api, toast } = helpers;
  host.innerHTML = `<div class="panel">Загрузка целей Совета директоров по всем клубам…</div>`;

  const load = async () => {
    const res = await api(`/admin/board-goals?comp=${encodeURIComponent(ADMIN_COMP_FILTER)}`);
    if (!res || res.error) {
      host.innerHTML = `<div class="panel"><div class="empty">${e(res?.error || "Ошибка загрузки")}</div></div>`;
      return;
    }
    const season = res.season || "—";
    const rowsAll: any[] = res.rows || [];
    const pool: any[] = res.pool || [];
    const rows = ADMIN_SEARCH.trim()
      ? rowsAll.filter((r) => String(r.teamName || "").toLowerCase().includes(ADMIN_SEARCH.trim().toLowerCase()))
      : rowsAll;

    const totalMaxBonus = rows.reduce((s, r) => s + Number(r.summary?.maxBonusEur || 0), 0);
    const totalSettled = rows.filter((r) => !!r.settled).length;
    const totalAtRiskMain = rows.filter((r) => (r.summary?.completedCount + r.summary?.onTrackCount) === 0).length;
    const totalAtRiskBonus = rows.filter((r) => (r.summary?.bonusTotalGoals || 0) > 0 && (r.summary?.bonusCompletedCount + r.summary?.bonusOnTrackCount) === 0).length;

    const filterBtns = [
      ["all", "Все лиги"],
      ["rpl", "РПЛ"],
      ["fnl", "ФНЛ"],
      ["2la", "2Л А"],
      ["other", "2Л Б / Медиа"],
    ];

    host.innerHTML = `
      <div class="bg-wrap">
        <div class="panel" style="display:flex;flex-direction:column;gap:12px">
          <div class="row sp" style="flex-wrap:wrap;gap:10px;align-items:center">
            <div>
              <h2 style="margin:0;font-size:18px">💼 Цели Совета директоров · Сезон ${e(season)}</h2>
              <div class="small muted" style="margin-top:3px">
                4 основные задачи (0 → <b>−50%</b>) и 3 ротируемых доп. вызова из БД (0 → <b>−15%</b>). Расчёт от <code>max(минимум клуба, старт сезона)</code>.
              </div>
            </div>
            <div class="row" style="gap:8px;flex-wrap:wrap">
              <button type="button" class="btn alt sm" id="bg_adm_toggle_pool">🗂 Пул в БД: ${pool.length}</button>
              <button type="button" class="btn alt sm" id="bg_adm_regen">🔄 Пересчитать по лиге</button>
              <button type="button" class="btn sm" id="bg_adm_settle_all">💰 Подвести итоги (${ADMIN_COMP_FILTER === "all" ? "все" : e(ADMIN_COMP_FILTER.toUpperCase())})</button>
            </div>
          </div>

          ${ADMIN_SHOW_POOL && pool.length ? `
            <div style="border-top:1px solid var(--line);padding-top:10px">
              <div class="small muted" style="font-weight:700">Шаблоны дополнительных вызовов в базе данных (${pool.length} шт.) — распределяются по клубам с ротацией каждый сезон:</div>
              <div class="bg-pool-grid">
                ${pool.map((tpl: any) => `
                  <div class="bg-pool-item">
                    <div style="font-weight:800;display:flex;justify-content:space-between;gap:6px">
                      <span>${e(tpl.icon)} ${e(tpl.name)}</span>
                      <span class="tag sm" style="font-size:10.5px">${e(tpl.categoryTag)}</span>
                    </div>
                    <div class="muted" style="line-height:1.35">${e(tpl.descriptionTpl)}</div>
                  </div>`).join("")}
              </div>
            </div>` : ""}

          <div class="bg-adm-filters">
            <div class="bg-adm-pills">
              ${filterBtns.map(([k, lbl]) => `<button type="button" class="bg-adm-pill ${ADMIN_COMP_FILTER === k ? "on" : ""}" data-bg-comp="${k}">${lbl}</button>`).join("")}
            </div>
            <input type="text" id="bg_adm_search" placeholder="Поиск клуба…" value="${e(ADMIN_SEARCH)}" style="border:1px solid var(--line);border-radius:8px;padding:6px 10px;font-size:13px;min-width:190px;max-width:260px">
          </div>

          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:8px">
            <div style="background:#f8fafc;border:1px solid var(--line);border-radius:10px;padding:10px 12px">
              <div class="small muted">Клубов в выборке</div>
              <div style="font:800 18px Unbounded,sans-serif;margin-top:2px">${rows.length}</div>
            </div>
            <div style="background:#f0fdf4;border:1px solid #bbf7d0;border-radius:10px;padding:10px 12px">
              <div class="small muted">Пул макс. премий</div>
              <div style="font:800 15.5px Unbounded,sans-serif;color:#166534;margin-top:2px">${fmtEur(totalMaxBonus)}</div>
            </div>
            <div style="background:#fef2f2;border:1px solid #fecaca;border-radius:10px;padding:10px 12px">
              <div class="small muted">Риск −50% / −15%</div>
              <div style="font:800 16px Unbounded,sans-serif;color:#991b1b;margin-top:2px">${totalAtRiskMain} осн. · ${totalAtRiskBonus} доп.</div>
            </div>
            <div style="background:#eff6ff;border:1px solid #bfdbfe;border-radius:10px;padding:10px 12px">
              <div class="small muted">Итоги подведены</div>
              <div style="font:800 18px Unbounded,sans-serif;color:#1d4ed8;margin-top:2px">${totalSettled}/${rows.length}</div>
            </div>
          </div>
        </div>

        <div class="panel" style="padding:0;overflow:hidden">
          <div class="wrap" style="overflow-x:auto">
            <table class="bg-adm-tbl">
              <thead>
                <tr>
                  <th>Клуб</th>
                  <th>Лига / Уровень</th>
                  <th>Осн. (4 шт.)</th>
                  <th>Доп. (3 шт.)</th>
                  <th>Доверие</th>
                  <th>База штрафа</th>
                  <th>−50% / −15%</th>
                  <th>Статус</th>
                  <th>Действия</th>
                </tr>
              </thead>
              <tbody>
                ${rows.map((r) => {
                  const tm = TIER_META[r.tier] || TIER_META.mid;
                  const mainDots = (r.goals || []).map((g: any) => {
                    const sm = STATUS_META[g.status] || STATUS_META.on_track;
                    const cm = CAT_META[g.category] || { icon: "📌", label: g.category };
                    return `<span class="bg-dot" title="${e(cm.label)}: ${e(g.title)} — ${e(g.currentLabel)}" style="background:${sm.bg};border-color:${sm.border}">${cm.icon}</span>`;
                  }).join("");
                  const bonusDots = (r.bonusGoals || []).map((bg: any) => {
                    const sm = STATUS_META[bg.status] || STATUS_META.on_track;
                    return `<span class="bg-dot" title="${e(bg.title)}: ${e(bg.currentLabel)} (${fmtEur(bg.rewardEur, true)})" style="background:${sm.bg};border-color:${sm.border}">${e(bg.icon || "✨")}</span>`;
                  }).join("");
                  return `
                    <tr>
                      <td>
                        <div style="display:flex;align-items:center;gap:8px;white-space:nowrap">
                          ${r.teamLogo ? `<img src="${e(r.teamLogo)}" style="width:24px;height:24px;object-fit:contain" alt=""/>` : ""}
                          <div>
                            <div style="font-weight:700">${e(r.teamName)}</div>
                            <div class="small muted">Бюджет: ${fmtEur(r.budget)}</div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div style="font-weight:600;white-space:nowrap">${e(r.leagueLabel)}</div>
                        <span style="display:inline-block;margin-top:2px;font-size:11px;font-weight:700;padding:1px 6px;border-radius:5px;background:${tm.bg};color:${tm.fg};border:1px solid ${tm.border}">${e(r.tierLabel)}</span>
                      </td>
                      <td>
                        <div class="bg-dot-row">${mainDots}</div>
                        <div class="small muted" style="margin-top:2px">${r.summary.completedCount} вып. / ${r.summary.onTrackCount} пл.</div>
                      </td>
                      <td>
                        <div class="bg-dot-row">${bonusDots || "—"}</div>
                        <div class="small muted" style="margin-top:2px">${r.summary.bonusCompletedCount} вып. / ${r.summary.bonusOnTrackCount} пл.</div>
                      </td>
                      <td><b style="color:${r.summary.trustScore >= 70 ? "#15803d" : r.summary.trustScore >= 40 ? "#b45309" : "#b91c1c"}">${r.summary.trustScore}%</b></td>
                      <td style="white-space:nowrap">
                        <div style="font-weight:700">${fmtEur(r.penaltyBaseEur ?? r.budget)}</div>
                        <div class="small muted">мин. ${fmtEur(r.floorBudgetEur ?? 0)}</div>
                      </td>
                      <td style="white-space:nowrap">
                        <div style="font-weight:700;color:#991b1b">${fmtEur(-r.zeroGoalsCutEur)}</div>
                        <div class="small" style="font-weight:700;color:#92400e">${fmtEur(-(r.zeroBonusCutEur || 0))}</div>
                      </td>
                      <td>
                        ${r.settled
                          ? `<span class="tag sm" style="background:${r.settled.deltaEur >= 0 ? "#dcfce7;color:#166534" : "#fee2e2;color:#991b1b"};font-weight:700;white-space:nowrap">Итог: ${fmtEur(r.settled.deltaEur, true)}</span>`
                          : `<span class="tag sm" style="white-space:nowrap;color:#065f46">+${fmtEur(r.summary.maxBonusEur)}</span>`}
                      </td>
                      <td>
                        <div style="display:flex;gap:6px;white-space:nowrap">
                          <button type="button" class="btn alt sm" data-bg-edit="${e(r.teamId)}">✏️</button>
                          <button type="button" class="btn sm" data-bg-settle="${e(r.teamId)}" title="${r.settled ? "Пересчитать итог" : "Подвести итог сезона"}">${r.settled ? "♻️" : "💰"}</button>
                        </div>
                      </td>
                    </tr>`;
                }).join("")}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    host.querySelector("#bg_adm_toggle_pool")?.addEventListener("click", () => {
      ADMIN_SHOW_POOL = !ADMIN_SHOW_POOL;
      load();
    });
    host.querySelectorAll("[data-bg-comp]").forEach((btn) => {
      btn.addEventListener("click", () => {
        ADMIN_COMP_FILTER = (btn as HTMLElement).dataset.bgComp || "all";
        load();
      });
    });
    const searchEl = host.querySelector("#bg_adm_search") as HTMLInputElement | null;
    if (searchEl) {
      searchEl.addEventListener("input", () => {
        ADMIN_SEARCH = searchEl.value;
        const pos = searchEl.selectionStart ?? ADMIN_SEARCH.length;
        load().then(() => {
          const next = host.querySelector("#bg_adm_search") as HTMLInputElement | null;
          if (next) {
            next.focus();
            try { next.setSelectionRange(pos, pos); } catch {}
          }
        });
      });
    }
    host.querySelectorAll("[data-bg-edit]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const tid = (btn as HTMLElement).dataset.bgEdit;
        const row = rowsAll.find((x) => x.teamId === tid);
        if (row) openEditGoalsModal(row, season, helpers, load);
      });
    });
    host.querySelectorAll("[data-bg-settle]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const tid = (btn as HTMLElement).dataset.bgSettle;
        const row = rowsAll.find((x) => x.teamId === tid);
        if (!row) return;
        const ok = await openConfirmModal(
          `Подвести итоги: ${e(row.teamName)}`,
          `Выплатить премии за выполненные задачи и вызовы?<br/>При 0/${row.goals.length} осн. — штраф <b>−50% (${fmtEur(-row.zeroGoalsCutEur)})</b>.<br/>При 0/${(row.bonusGoals || []).length} доп. — штраф <b>−15% (${fmtEur(-(row.zeroBonusCutEur || 0))})</b>.<br/><span class="small muted">База расчёта: ${fmtEur(row.penaltyBaseEur ?? row.budget)}. Запись сразу попадёт в VLF Банк.</span>`,
          row.settled ? "Пересчитать" : "Подвести итог",
          false
        );
        if (!ok) return;
        const r = await api("/admin/board-goals/settle", { teamId: row.teamId, season, force: !!row.settled });
        if (r?.error) return toast(r.error, true);
        toast(r.message || "Готово");
        load();
      });
    });
    host.querySelector("#bg_adm_regen")?.addEventListener("click", async () => {
      const ok = await openConfirmModal(
        "Пересчитать цели по лиге?",
        `Пересоздать основные цели, новые доп. вызовы из БД и штрафы −50%/−15% для выборки (<b>${ADMIN_COMP_FILTER === "all" ? "все клубы" : e(ADMIN_COMP_FILTER.toUpperCase())}</b>) в сезоне ${e(season)}? Ручные правки заменятся расчётными.`,
        "Пересчитать",
        false
      );
      if (!ok) return;
      const r = await api("/admin/board-goals/regenerate", { comp: ADMIN_COMP_FILTER, season });
      if (r?.error) return toast(r.error, true);
      toast(`Пересчитаны цели для ${r.count} клубов`);
      load();
    });
    host.querySelector("#bg_adm_settle_all")?.addEventListener("click", async () => {
      const ok = await openConfirmModal(
        "Подвести итоги сезона по выборке?",
        `Начислить премии за выполненные цели и урезать бюджет: <b>−50%</b> при 0 осн. задач и <b>−15%</b> при 0 доп. вызовов. Клубы, где итог уже подведён, будут пропущены.`,
        "Подвести итоги",
        false
      );
      if (!ok) return;
      const r = await api("/admin/board-goals/settle", { comp: ADMIN_COMP_FILTER, season, force: false });
      if (r?.error) return toast(r.error, true);
      toast(r.message || "Итоги подведены");
      load();
    });
  };

  await load();
}

window.__RPL_BOARD_GOALS__ = {
  renderClubBoardGoalsTab,
  renderAdminBoardGoalsTab,
};
