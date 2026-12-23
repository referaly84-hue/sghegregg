/* Стадионные активности (билеты, шоу, выезды) и Народный рейтинг (работа с обществом вне поля в будние дни) */

type PeoplesRatingPanelOpts = {
  embeddedInLeaders?: boolean;
  comp?: string;
  compTitle?: string;
  showAllComps?: boolean;
  canToggleAll?: boolean;
  onToggleAllComps?: () => void;
};

declare global {
  interface Window {
    __RPL_STADIUM_ACT__?: {
      renderClubStadiumTab: (
        container: HTMLElement,
        clubData: any,
        onRefresh: () => void,
        preselectFid?: string
      ) => Promise<void>;
      renderClubCommunityTab: (
        container: HTMLElement,
        clubData: any,
        onRefresh: () => void
      ) => Promise<void>;
      renderMatchdaySummaryStrip: (matchData: any) => string;
      renderPeoplesRatingPage: (container: HTMLElement) => Promise<void>;
      renderPeoplesRatingPanel: (container: HTMLElement, opts?: PeoplesRatingPanelOpts) => Promise<void>;
      renderAdminSeasonTicketsPanel: (
        host: HTMLElement,
        opts?: { compact?: boolean; onEvaluated?: (res: any) => void }
      ) => Promise<void>;
      fetchTeamRatingBadge: (teamId: string) => Promise<any>;
    };
  }
}

function saEsc(s: any): string {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function saNum(n: any): string {
  return Math.round(Number(n || 0)).toLocaleString("ru-RU");
}

function saRub(n: any): string {
  const v = Math.round(Number(n || 0));
  return v < 0 ? `−${Math.abs(v).toLocaleString("ru-RU")} ₽` : `${v.toLocaleString("ru-RU")} ₽`;
}

function saEur(n: any): string {
  const v = Math.round(Number(n || 0));
  return v < 0 ? `−€${Math.abs(v).toLocaleString("ru-RU")}` : `€${v.toLocaleString("ru-RU")}`;
}

function getAppBridge(): any {
  return (window as any).__RPL_APP__ || {};
}

function ensureStadiumActStyles() {
  if (typeof document === "undefined") return;
  let st = document.getElementById("rpl_stad_act_styles") as HTMLStyleElement | null;
  if (!st) {
    st = document.createElement("style");
    st.id = "rpl_stad_act_styles";
    document.head.appendChild(st);
  }
  st.textContent = `
    .sa-wrap{display:flex;flex-direction:column;gap:14px}
    .sa-num{font-variant-numeric:tabular-nums}
    .sa-hero{
      background:linear-gradient(135deg,#0d2f21 0%,#14442f 65%,#195238 100%);
      color:#fff;border-radius:12px;padding:18px 20px;
      display:flex;justify-content:space-between;align-items:flex-start;gap:16px;flex-wrap:wrap;
      border:1px solid rgba(255,255,255,0.08);
    }
    .sa-hero-kpis{display:flex;gap:10px;flex-wrap:wrap}
    .sa-kpi{
      background:rgba(255,255,255,0.09);border:1px solid rgba(255,255,255,0.14);
      border-radius:9px;padding:9px 13px;min-width:125px;
    }
    .sa-kpi-l{font-size:11px;color:#b8d4c3;letter-spacing:.3px}
    .sa-kpi-v{font-size:18px;font-weight:800;margin-top:2px;font-variant-numeric:tabular-nums}
    .sa-mot-alert{
      background:#fefce8;border:1px solid #f59e0b;
      border-radius:10px;padding:12px 14px;display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;
    }
    .sa-fx-strip{display:flex;gap:8px;overflow-x:auto;padding-bottom:4px}
    .sa-fx-btn{
      text-align:left;padding:9px 12px;border-radius:9px;border:1px solid var(--line);
      background:#fff;cursor:pointer;min-width:215px;flex-shrink:0;transition:border-color .15s,background .15s;
    }
    .sa-fx-btn:hover{border-color:#195238;background:#f8fcf9}
    .sa-fx-btn.on{border-color:#0d2f21;background:#eef7f1;box-shadow:inset 0 0 0 1px #0d2f21}
    .sa-grid-2{display:grid;grid-template-columns:1.25fr 0.95fr;gap:14px;align-items:start}
    @media(max-width:860px){.sa-grid-2{grid-template-columns:1fr}}
    .sa-section{background:#fff;border:1px solid var(--line);border-radius:10px;padding:14px 16px}
    .sa-sec-hdr{font-size:14px;font-weight:800;color:var(--deep);margin:0 0 8px;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap}
    .sa-rule-box{
      background:#f8fafc;border:1px solid #cbd5e1;border-radius:8px;padding:9px 11px;font-size:12px;color:#334155;line-height:1.45;margin-top:8px
    }
    .sa-opt-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px}
    @media(max-width:600px){.sa-opt-grid{grid-template-columns:1fr}}
    .sa-cat-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
    @media(max-width:900px){.sa-cat-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
    @media(max-width:560px){.sa-cat-grid{grid-template-columns:1fr}}
    .sa-chk-card{
      display:flex;gap:9px;align-items:flex-start;padding:9px 10px;border:1px solid var(--line);
      border-radius:9px;background:#fcfefd;cursor:pointer;transition:border-color .12s,background .12s;text-align:left;
    }
    .sa-chk-card:hover{border-color:#86efac;background:#f8fcf9}
    .sa-chk-card.on{border-color:#15803d;background:#f0fdf4;box-shadow:inset 0 0 0 1px #15803d}
    .sa-chk-card input[type="checkbox"]{margin-top:3px;accent-color:#0d2f21}
    .sa-summary-box{
      background:#f8fbf9;border:1px solid #cce0d2;border-radius:10px;padding:14px 16px;position:sticky;top:14px;
    }
    .sa-stat-row{
      display:flex;justify-content:space-between;align-items:center;gap:8px;
      padding:6px 0;border-bottom:1px dashed #e2e8f0;font-size:13px;
    }
    .sa-stat-row:last-child{border-bottom:0}
    .sa-bar-track{height:7px;background:#e2e8f0;border-radius:99px;overflow:hidden;margin-top:4px}
    .sa-bar-fill{height:100%;border-radius:99px;background:linear-gradient(90deg,#16a34a,#0d2f21)}
    .sa-match-strip{
      background:#fff;border:1px solid var(--line);border-radius:10px;padding:11px 14px;margin:10px 0 14px;
      display:flex;flex-direction:column;gap:8px;
    }
    .sa-match-strip-top{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap}
    .sa-nr-pill-track{display:inline-flex;align-items:center;gap:6px;min-width:92px}
    .sa-preset-btn{
      border:1px solid var(--line);background:#f8fafc;color:var(--ink);border-radius:6px;
      padding:5px 10px;font-size:12px;font-weight:700;cursor:pointer;font-variant-numeric:tabular-nums;
      white-space:nowrap;flex-shrink:0;transition:border-color .12s,background .12s;
    }
    .sa-preset-btn:hover{border-color:#195238;background:#f0fdf4}
    .sa-preset-btn.on{background:var(--deep);border-color:var(--deep);color:#f0c419}
    .sa-preset-btn:disabled{opacity:.48;cursor:not-allowed}
    .sa-pillar-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}
    @media(max-width:780px){.sa-pillar-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
    .sa-pillar-box{background:#fff;border:1px solid var(--line);border-radius:10px;padding:11px 13px}
    .sa-roster-grid{display:flex;flex-wrap:wrap;gap:6px;max-height:190px;overflow-y:auto;padding:2px 0}
    .sa-player-btn{
      border:1px solid var(--line);background:#fff;color:var(--ink);border-radius:7px;
      padding:5px 10px;font-size:12px;font-weight:600;cursor:pointer;white-space:nowrap;
      transition:border-color .12s,background .12s;
    }
    .sa-player-btn.on{background:#f0fdf4;border-color:#15803d;color:#14532d;font-weight:700}
    .sa-act-item{
      border:1px solid var(--line);border-radius:10px;padding:12px 14px;background:#fff;
      display:flex;flex-direction:column;gap:6px;
    }
    .sa-act-item.highlight{border-color:#16a34a;background:#f7fef9}
    .sa-act-item.bad{border-color:#fca5a5;background:#fef2f2}
    .sa-pr-detail-row td{background:#f8fbf9;padding:12px 14px;border-bottom:1px solid var(--line)}
    .sa-badge-sin{display:inline-flex;align-items:center;gap:4px;font-size:11px;font-weight:700;padding:2px 8px;border-radius:6px;white-space:nowrap}
    .sa-sin-heartfelt{background:#dcfce7;color:#14532d;border:1px solid #86efac}
    .sa-sin-ordinary{background:#f1f5f9;color:#334155;border:1px solid #cbd5e1}
    .sa-sin-formal{background:#fef3c7;color:#92400e;border:1px solid #fcd34d}
    .sa-sin-showoff{background:#fee2e2;color:#991b1b;border:1px solid #fca5a5}
    .sa-scene-box{
      background:#ffffff;border:1px solid #195238;border-radius:12px;padding:18px 20px;
      display:flex;flex-direction:column;gap:14px;
    }
    .sa-promise-row{
      display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;
      padding:9px 12px;border:1px solid var(--line);border-radius:9px;background:#fff;
    }
    .sa-decay-banner{
      border-radius:10px;padding:11px 14px;font-size:13px;line-height:1.45;
      display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;
    }
    .sa-outcome-box{
      border-radius:11px;padding:14px 16px;display:flex;flex-direction:column;gap:8px;
    }
    .sa-field-lbl{font-size:12.5px;font-weight:700;color:var(--deep);display:block;margin-bottom:5px}
    .sa-textarea{
      width:100%;padding:10px 12px;border:1px solid var(--line);border-radius:8px;
      font-family:inherit;font-size:13.5px;line-height:1.45;color:var(--ink);background:#fff;resize:vertical;
    }
    .sa-textarea:focus{outline:none;border-color:#0d2f21;box-shadow:0 0 0 2px rgba(13,47,33,.08)}

    /* Reworked Club Stadium Workspace (.stx-*) */
    .stx-wrap{display:flex;flex-direction:column;gap:14px}
    .stx-num{font-variant-numeric:tabular-nums}
    .stx-arena-hdr{
      background:var(--deep);color:#fff;border-radius:10px;padding:18px 20px;
      display:flex;flex-direction:column;gap:14px;border:1px solid rgba(255,255,255,0.08);
    }
    .stx-arena-top{display:flex;justify-content:space-between;align-items:flex-start;gap:16px;flex-wrap:wrap}
    .stx-arena-id{display:flex;align-items:center;gap:14px;min-width:0;flex:1}
    .stx-arena-thumb{
      width:148px;height:86px;border-radius:8px;overflow:hidden;flex-shrink:0;
      border:1px solid rgba(255,255,255,0.22);background:rgba(255,255,255,0.06);
      padding:0;cursor:pointer;display:block;transition:border-color .15s,transform .15s;
    }
    .stx-arena-thumb:hover{border-color:#f0c419;transform:translateY(-1px)}
    .stx-arena-thumb img{width:100%;height:100%;object-fit:cover;display:block}
    @media(max-width:560px){
      .stx-arena-id{flex-direction:column;align-items:stretch}
      .stx-arena-thumb{width:100%;height:140px}
    }
    .stx-eyebrow{font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#9fc4b0}
    .stx-arena-title{font:700 20px/1.2 Unbounded,sans-serif;color:#fff;margin:4px 0 6px;letter-spacing:-.01em}
    .stx-arena-meta{font-size:13px;color:#cfe3d6;display:flex;flex-wrap:wrap;gap:6px 10px;align-items:center}
    .stx-ghost-btn{
      background:rgba(255,255,255,0.1);border:1px solid rgba(255,255,255,0.22);color:#fff;
      border-radius:6px;padding:6px 12px;font-size:12.5px;font-weight:600;cursor:pointer;
      white-space:nowrap;flex-shrink:0;transition:background .15s,border-color .15s;
    }
    .stx-ghost-btn:hover{background:rgba(255,255,255,0.18);border-color:rgba(255,255,255,0.38)}
    .stx-kpi-strip{
      display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;
      padding-top:12px;border-top:1px solid rgba(255,255,255,0.12);
    }
    @media(max-width:760px){.stx-kpi-strip{grid-template-columns:repeat(2,minmax(0,1fr))}}
    .stx-kpi-cell{min-width:0}
    .stx-kpi-lbl{font-size:11.5px;color:#9fc4b0}
    .stx-kpi-val{font-size:17px;font-weight:700;color:#fff;margin-top:2px;font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .stx-subnav{
      display:flex;gap:4px;background:var(--panel);border:1px solid var(--line);border-radius:9px;
      padding:4px;overflow-x:auto;scrollbar-width:none;
    }
    .stx-subnav::-webkit-scrollbar{display:none}
    .stx-subtab{
      background:transparent;border:0;border-radius:6px;padding:8px 14px;cursor:pointer;
      font-size:13.5px;font-weight:600;color:var(--muted);white-space:nowrap;flex-shrink:0;
      display:inline-flex;align-items:center;gap:7px;transition:background .12s,color .12s;
    }
    .stx-subtab:hover{color:var(--ink);background:var(--soft)}
    .stx-subtab.on{background:var(--deep);color:#fff}
    .stx-subtab-note{font-size:11.5px;font-weight:700;opacity:.85}
    .stx-subtab.on .stx-subtab-note{color:var(--yellow);opacity:1}
    .stx-fx-rail{display:flex;gap:8px;overflow-x:auto;padding-bottom:4px;scrollbar-width:thin}
    .stx-fx-card{
      text-align:left;padding:10px 12px;border-radius:8px;border:1px solid var(--line);
      background:var(--panel);cursor:pointer;min-width:225px;flex-shrink:0;
      display:flex;flex-direction:column;gap:5px;transition:border-color .14s,background .14s;
    }
    .stx-fx-card:hover{border-color:var(--green);background:#f5faf7}
    .stx-fx-card.on{border-color:var(--deep);background:#eef6f0;box-shadow:inset 0 0 0 1px var(--deep)}
    .stx-fx-top{display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:11.5px;font-weight:700}
    .stx-fx-match{display:flex;align-items:center;gap:7px;font-size:13.5px;font-weight:700;color:var(--ink)}
    .stx-fx-match img{width:20px;height:20px;object-fit:contain;flex-shrink:0}
    .stx-fx-match span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .stx-fx-meta{font-size:12px;color:var(--muted);font-variant-numeric:tabular-nums;white-space:nowrap}
    .stx-mot-bar{
      background:#fdfaf0;border:1px solid #e6c665;border-radius:9px;padding:12px 15px;
      display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;
    }
    .stx-layout{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(min(100%,300px),0.85fr);gap:16px;align-items:start}
    @media(max-width:880px){
      .stx-layout{grid-template-columns:minmax(0,1fr)}
      .sa-summary-box,.stx-ledger{position:static}
    }
    .stx-panel{background:var(--panel);border:1px solid var(--line);border-radius:10px;padding:18px}
    .stx-block{padding-bottom:18px;margin-bottom:18px;border-bottom:1px solid var(--line)}
    .stx-block:last-child{padding-bottom:0;margin-bottom:0;border-bottom:0}
    .stx-block-hdr{display:flex;justify-content:space-between;align-items:baseline;gap:10px;flex-wrap:wrap;margin-bottom:10px}
    .stx-block-title{font-size:14.5px;font-weight:700;color:var(--deep);margin:0}
    .stx-block-meta{font-size:12.5px;color:var(--muted);font-variant-numeric:tabular-nums}
    .stx-opt-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
    @media(max-width:600px){.stx-opt-grid{grid-template-columns:1fr}}
    .stx-opt{
      display:flex;align-items:flex-start;gap:9px;padding:10px 11px;border:1px solid var(--line);
      border-radius:8px;background:#fff;cursor:pointer;text-align:left;transition:border-color .12s,background .12s;
    }
    .stx-opt:hover{border-color:var(--green2);background:#f8fcf9}
    .stx-opt.on{border-color:var(--green);background:#eff8f2;box-shadow:inset 0 0 0 1px var(--green)}
    .stx-opt input[type="checkbox"]{width:auto;margin:3px 0 0;flex-shrink:0;accent-color:var(--deep)}
    .stx-opt-head{display:flex;justify-content:space-between;align-items:baseline;gap:8px}
    .stx-opt-title{font-size:13px;font-weight:700;color:var(--ink);line-height:1.25}
    .stx-opt-cost{font-size:12px;font-weight:700;color:var(--deep);font-variant-numeric:tabular-nums;white-space:nowrap;flex-shrink:0}
    .stx-opt-desc{font-size:12px;color:var(--muted);line-height:1.35;margin-top:3px}
    .stx-presets{display:flex;gap:6px;flex-wrap:wrap}
    .stx-preset{
      border:1px solid var(--line);background:#fff;color:var(--ink);border-radius:6px;
      padding:5px 10px;font-size:12px;font-weight:600;cursor:pointer;font-variant-numeric:tabular-nums;
      white-space:nowrap;flex-shrink:0;transition:border-color .12s,background .12s,color .12s;
    }
    .stx-preset:hover{border-color:var(--green);background:var(--soft)}
    .stx-preset.on{background:var(--deep);border-color:var(--deep);color:var(--yellow);font-weight:700}
    .stx-preset:disabled{opacity:.48;cursor:not-allowed}
    .stx-note{
      margin-top:10px;padding:9px 12px;border-radius:7px;font-size:12.5px;line-height:1.45;
      background:var(--soft);border:1px solid var(--line);color:var(--ink);
    }
    .stx-note.warn{background:#fef2f2;border-color:#fca5a5;color:#991b1b}
    .stx-note.caution{background:#fffbeb;border-color:#fcd34d;color:#92400e}
    .stx-note.good{background:#eff8f2;border-color:#a7d7b8;color:#14532d}
    .stx-ledger{background:var(--panel);border:1px solid var(--line);border-radius:10px;padding:16px 18px;position:sticky;top:64px}
    @media(max-width:880px){.stx-ledger{position:static}}
    @media(max-width:680px){
      .sa-hero,.stx-arena-hdr{padding:14px 12px;gap:12px}
      .sa-hero-kpis{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));width:100%}
      .sa-kpi{min-width:0;padding:8px 10px}
      .sa-fx-btn,.stx-fx-card{min-width:190px;max-width:82vw}
      .sa-scene-box,.stx-panel,.stx-ledger{padding:13px 12px}
      .stx-arena-title{font-size:17px}
    }
    .stx-bowl-box{padding-bottom:14px;margin-bottom:14px;border-bottom:1px solid var(--line)}
    .stx-bowl-legend{display:flex;flex-wrap:wrap;gap:6px 14px;font-size:12px;color:var(--muted);margin-top:8px;font-variant-numeric:tabular-nums}
    .stx-bowl-item{display:inline-flex;align-items:center;gap:6px}
    .stx-swatch{width:10px;height:10px;border-radius:2px;display:inline-block;flex-shrink:0}
    .stx-row{
      display:flex;justify-content:space-between;align-items:baseline;gap:10px;
      padding:7px 0;border-bottom:1px solid var(--soft);font-size:13px;
    }
    .stx-row:last-child{border-bottom:0}
    .stx-row.total{border-top:1px solid var(--line);border-bottom:0;margin-top:6px;padding-top:10px;font-size:14px}
    .stx-kv-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;padding:14px 0;border-top:1px solid var(--line);border-bottom:1px solid var(--line);margin:12px 0}
    @media(max-width:740px){.stx-kv-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
    .stx-kv-lbl{font-size:12px;color:var(--muted)}
    .stx-kv-val{font-size:17px;font-weight:700;color:var(--deep);margin-top:2px;font-variant-numeric:tabular-nums}
    .stx-kv-sub{font-size:11.5px;color:var(--muted);margin-top:2px;font-variant-numeric:tabular-nums}
    .stx-fill-wrap{display:inline-flex;align-items:center;gap:8px;justify-content:flex-end}
    .stx-fill-track{width:64px;height:6px;background:var(--soft);border-radius:99px;overflow:hidden;border:1px solid var(--line)}
    .stx-fill-bar{height:100%;background:var(--green);border-radius:99px}
    .stx-sparks{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px}
    .stx-spark{
      border:1px dashed #a9c4b4;background:#fbfdfc;color:var(--deep);border-radius:6px;
      padding:5px 10px;font-size:12px;font-weight:600;cursor:pointer;white-space:nowrap;flex-shrink:0;
      transition:border-color .12s,background .12s;
    }
    .stx-spark:hover{border-style:solid;border-color:var(--green);background:#eef8f2}
    .stx-spark:disabled{opacity:.48;cursor:not-allowed}
    .stx-input-stack{display:flex;flex-direction:column;gap:10px}
    .stx-textarea{
      width:100%;padding:9px 11px;border:1px solid var(--line);border-radius:7px;
      font-family:inherit;font-size:13.5px;line-height:1.45;color:var(--ink);background:#fff;resize:vertical;
    }
    .stx-textarea:focus{outline:none;border-color:var(--deep);box-shadow:0 0 0 2px rgba(13,47,33,.08)}
    .stx-budget-box{
      background:var(--soft);border:1px solid var(--line);border-radius:8px;padding:10px 12px;
      display:flex;flex-direction:column;gap:8px;
    }
    .stx-budget-row{display:flex;gap:10px;align-items:center;flex-wrap:wrap}
    .stx-ai-card{
      background:#f7fbf8;border:1px solid #b7d7c2;border-radius:9px;padding:13px 14px;
      display:flex;flex-direction:column;gap:9px;
    }
    .stx-ai-head{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap}
    .stx-ai-verdict{
      font-size:12px;font-weight:700;padding:2px 8px;border-radius:5px;border:1px solid #86efac;
      background:#dcfce7;color:#14532d;white-space:nowrap;flex-shrink:0;
    }
    .stx-ai-verdict.mid{background:#fef3c7;color:#92400e;border-color:#fcd34d}
    .stx-ai-verdict.low{background:#fee2e2;color:#991b1b;border-color:#fca5a5}
    .stx-fan-quotes{display:flex;flex-direction:column;gap:6px}
    .stx-fan-quote{
      font-size:12.5px;line-height:1.42;color:var(--ink);background:#fff;
      border:1px solid var(--line);border-left:3px solid var(--green);border-radius:6px;padding:7px 10px;
    }
    .stx-legacy-tags{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
    .stx-legacy-tag{
      display:inline-flex;align-items:center;gap:6px;font-size:12px;padding:3px 9px;border-radius:6px;
      background:#eff8f2;border:1px solid #b7d7c2;color:#14532d;font-weight:600;
    }
    .stx-legacy-x{background:transparent;border:0;color:#991b1b;cursor:pointer;font-weight:800;padding:0 2px;line-height:1}
  `;
}

let SELECTED_CLUB_FID = "";
let STADIUM_SUBTAB: "matchday" | "season" | "history" = "matchday";
let PR_FILTER_COMP = "";
let PR_SEARCH_Q = "";
let PR_ONLY_ACTIVE = false;
let PR_EXPANDED_TID = "";

const COMM_DRAFT: {
  teamId: string;
  promiseIdToFulfill: string | null;
  activityDate: string;
  venueName: string;
  description: string;
  playerIds: string[];
  includeCoach: boolean;
  aidRub: number;
  promiseText: string;
  promiseDays: number;
  resolveVisitId: string;
  resolveText: string;
  resolveExtraAidRub: number;
  resolvePromiseText: string;
  resolvePromiseDays: number;
  lastCreatedId: string;
  lastOutcome: { activity: any; promiseCreated?: any; promiseFulfilled?: any } | null;
} = {
  teamId: "",
  promiseIdToFulfill: null,
  activityDate: "",
  venueName: "",
  description: "",
  playerIds: [],
  includeCoach: true,
  aidRub: 0,
  promiseText: "",
  promiseDays: 14,
  resolveVisitId: "",
  resolveText: "",
  resolveExtraAidRub: 0,
  resolvePromiseText: "",
  resolvePromiseDays: 14,
  lastCreatedId: "",
  lastOutcome: null,
};

const ST_DRAFT: {
  teamId: string;
  priceRub: number;
  quotaPct: number;
  includeCup: boolean;
} = {
  teamId: "",
  priceRub: 0,
  quotaPct: 25,
  includeCup: true,
};

function getClientBaseOrgCostRub(comp: string, capacity: number): number {
  const cap = Math.max(500, Math.round(Number(capacity || 15000)));
  const c = String(comp || "rpl").toLowerCase();
  let fixed = 120_000;
  let perSeat = 112;
  if (c === "supercup") {
    fixed = 2_200_000;
    perSeat = 150;
  } else if (c === "rpl") {
    fixed = 1_800_000;
    perSeat = 145;
  } else if (c === "cup") {
    fixed = 900_000;
    perSeat = 125;
  } else if (c === "fnl") {
    fixed = 450_000;
    perSeat = 118;
  }
  return Math.round((fixed + cap * perSeat) / 1000) * 1000;
}

function computeClientKnownParams(hub: any, fxItem: any, draft: any) {
  const f = fxItem.forecast || {};
  const qr = f.quotaRule || {};
  const capacity = Number(f.capacity || 15000);
  const comp = String(fxItem.comp || "rpl").toLowerCase();
  const isNeutral = qr.ruleCode === "neutral_50";
  const isFriendly = comp === "friendly" && !isNeutral;
  const price = Math.max(1, Math.min(100_000, Math.round(Number(draft.homeTicketPriceRub ?? f.homeTicketPriceRub ?? 1400))));
  const rubPerEur = Number(hub?.rubPerEur || 105);

  const effAwayPct = isNeutral
    ? 50
    : isFriendly
      ? Math.max(0, Math.min(50, Math.round(Number(draft.homeQuotaChoicePct ?? qr.effectiveAwayQuotaPct ?? 10))))
      : comp === "rpl"
        ? 7
        : 10;
  const awayQuotaSeats = isNeutral
    ? Math.floor(capacity * 0.5)
    : effAwayPct <= 0
      ? 0
      : Math.max(40, Math.round(capacity * (effAwayPct / 100)));
  const homeQuotaSeats = Math.max(100, capacity - awayQuotaSeats);

  const homeBaseOrgCostRub = Number(f.homeBaseOrgCostRub || getClientBaseOrgCostRub(comp, capacity));
  const seasonPassHolders = Number(f.seasonPassHolders || 0);
  const seasonPassAttendees = Number(f.seasonPassAttendees || 0);

  const shows = hub?.catalog?.shows || [];
  const outreach = hub?.catalog?.outreach || [];
  let legacyShowCostRub = 0;
  for (const id of draft.showActivities || []) {
    const it = shows.find((x: any) => x.id === id);
    if (it) legacyShowCostRub += Number(it.costRub || 0);
  }
  const customShowBudgetRub = Math.max(0, Math.min(25_000_000, Math.round(Number(draft.customShowBudgetRub || 0))));
  const showCostRub = legacyShowCostRub + customShowBudgetRub;

  let legacyHomeOutCost = 0;
  for (const id of draft.homeOutreach || []) {
    const it = outreach.find((x: any) => x.id === id);
    if (it) legacyHomeOutCost += Number(it.costRub || 0);
  }
  const customOutreachBudgetRub = Math.max(0, Math.min(10_000_000, Math.round(Number(draft.customOutreachBudgetRub || 0))));
  const homeOutCost = legacyHomeOutCost + customOutreachBudgetRub;

  let legacyAwayOutCost = 0;
  for (const id of draft.awayOutreach || []) {
    const it = outreach.find((x: any) => x.id === id);
    if (it) legacyAwayOutCost += Number(it.costRub || 0);
  }
  const customAwayBudgetRub = Math.max(0, Math.min(10_000_000, Math.round(Number(draft.customAwayBudgetRub || 0))));
  const awayOutCost = legacyAwayOutCost + customAwayBudgetRub;

  const defAnchor = Number(f.fairAnchorRub || hub?.catalog?.defaultTicketPriceRub || 1000);
  const ratio = price / Math.max(100, defAnchor);
  let priceLabel = "Рыночная цена";
  if (ratio <= 0.16) priceLabel = "Убыточный демпинг (ниже себестоимости)";
  else if (ratio <= 0.65) priceLabel = "Очень доступная цена";
  else if (ratio <= 0.9) priceLabel = "Дружелюбная цена";
  else if (ratio <= 1.2) priceLabel = "Стандартная цена";
  else if (ratio <= 1.75) priceLabel = "Повышенная цена";
  else if (ratio <= 3.5) priceLabel = "Завышенная цена";
  else if (ratio <= 8.0) priceLabel = "Очень высокая (низкий спрос)";
  else priceLabel = "Заградительная цена (придут единицы)";

  const effBuyoutPct = awayQuotaSeats > 0 ? Math.max(0, Math.min(100, Number(draft.awayBuyoutPct || 0))) : 0;
  const awayBoughtSeats = Math.round(awayQuotaSeats * (effBuyoutPct / 100));
  const resalePrice = awayBoughtSeats > 0 ? Math.max(0, Math.min(price, Math.round(Number(draft.awayResalePriceRub ?? price)))) : price;
  const discountRub = awayBoughtSeats > 0 ? Math.max(0, price - resalePrice) : 0;

  const awayBuyoutGrossRub = awayBoughtSeats * price;
  const homeShowAndOutRub = showCostRub + homeOutCost;
  const homeOutlayRub = homeBaseOrgCostRub + homeShowAndOutRub;
  const awayMaxOutlayRub = awayBuyoutGrossRub + awayOutCost;

  const maxWalkUpPaidSeats = Math.max(0, capacity - seasonPassHolders);
  const maxPossibleGateAtSelloutRub = maxWalkUpPaidSeats * price;
  const isGuaranteedDumpingLoss = maxPossibleGateAtSelloutRub < homeOutlayRub;

  const hasCustomShow = String(draft.customShowText || "").trim().length >= 18;
  const hasCustomOut = String(draft.customOutreachText || "").trim().length >= 15;
  const hasCustomAway = String(draft.customAwayPlanText || "").trim().length >= 15;
  const actCount = (draft.showActivities || []).length + (hasCustomShow ? 1 : 0);
  const outHomeCount = (draft.homeOutreach || []).length + (hasCustomOut ? 1 : 0);
  const outAwayCount = (draft.awayOutreach || []).length + (hasCustomAway ? 1 : 0);

  const motReady =
    !fxItem.isMatchOfTheTour ||
    (hasCustomShow && (customShowBudgetRub >= 150_000 || (draft.showActivities || []).length >= 1 || hasCustomOut)) ||
    (draft.showActivities || []).length >= 2 ||
    ((draft.showActivities || []).length >= 1 && outHomeCount >= 1);

  return {
    capacity,
    isFriendly,
    isNeutral,
    effAwayPct,
    awayQuotaSeats,
    homeQuotaSeats,
    price,
    defAnchor,
    ratio,
    priceLabel,
    rubPerEur,
    seasonPassHolders,
    seasonPassAttendees,
    homeBaseOrgCostRub,
    customShowBudgetRub,
    customOutreachBudgetRub,
    customAwayBudgetRub,
    showCostRub,
    homeOutCost,
    homeShowAndOutRub,
    homeOutlayRub,
    homeOutlayEur: Math.round(homeOutlayRub / rubPerEur),
    maxPossibleGateAtSelloutRub,
    isGuaranteedDumpingLoss,
    effBuyoutPct,
    awayBoughtSeats,
    resalePrice,
    discountRub,
    awayBuyoutGrossRub,
    awayOutCost,
    awayMaxOutlayRub,
    awayMaxOutlayEur: Math.round(awayMaxOutlayRub / rubPerEur),
    hasCustomShow,
    hasCustomOut,
    hasCustomAway,
    actCount,
    outHomeCount,
    outAwayCount,
    motReady,
    motNeedActs: fxItem.isMatchOfTheTour && !motReady ? Math.max(1, 2 - actCount) : 0,
  };
}

function formatDateRuShort(iso: string): string {
  const m = String(iso || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return String(iso || "");
  return `${m[3]}.${m[2]}.${m[1]}`;
}

function classifyClientDatePreview(dateStr: string, suggestedDates: any[]) {
  const found = (suggestedDates || []).find((d: any) => d.dateStr === dateStr);
  if (found) return found;
  const m = String(dateStr || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) {
    return {
      dateStr,
      weekdayLabel: "День",
      weekdayShort: "—",
      isWeekday: true,
      isClubMatchday: false,
      dayKind: "ordinary_weekday",
      dayKindLabel: "Обычный будний день вне поля",
      dayMultiplier: 1.35,
      alreadyLogged: false,
    };
  }
  const dt = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  const wi = dt.getUTCDay();
  const names = ["Воскресенье", "Понедельник", "Вторник", "Среда", "Четверг", "Пятница", "Суббота"];
  const shorts = ["Вс", "Пн", "Вт", "Ср", "Чт", "Пт", "Сб"];
  const isWeekday = wi >= 1 && wi <= 5;
  return {
    dateStr,
    weekdayLabel: names[wi],
    weekdayShort: shorts[wi],
    isWeekday,
    isClubMatchday: false,
    dayKind: isWeekday ? "ordinary_weekday" : "weekend_off",
    dayKindLabel: isWeekday ? "Обычный будний день вне поля" : "Выходной день без матча",
    dayMultiplier: isWeekday ? 1.35 : 0.95,
    alreadyLogged: false,
  };
}

async function renderClubCommunityTab(
  container: HTMLElement,
  clubData: any,
  onRefresh: () => void
) {
  ensureStadiumActStyles();
  const { api, act, toast } = getAppBridge();
  const tid = clubData?.team?.id || clubData?.stadiumMatchday?.teamId;
  if (!tid) {
    container.innerHTML = `<div class="panel warn">Клуб не выбран</div>`;
    return;
  }

  container.innerHTML = `<div class="panel"><div class="empty">Загрузка Народного рейтинга и хроники клуба…</div></div>`;
  let hub: any;
  try {
    hub = await api(`/club/community-hub?teamId=${encodeURIComponent(tid)}`);
  } catch (err: any) {
    container.innerHTML = `<div class="panel warn">Ошибка загрузки: ${saEsc(err?.message || err)}</div>`;
    return;
  }
  if (!container.isConnected) return;

  const roster: any[] = hub.roster || [];
  const suggestedDates: any[] = hub.suggestedDates || [];
  const activities: any[] = hub.activities || [];
  const promises: any[] = hub.promises || [];
  const activePromises = promises.filter((p) => p.status === "active");
  const brokenPromises = promises.filter((p) => p.status === "broken");
  let pendingVisit: any = hub.pendingVisit || null;

  const rating = hub.fanRating || { rank: null, totalClubs: 0, score: 35, stats: {} };
  const stats = rating.stats || {};

  if (COMM_DRAFT.teamId !== tid) {
    COMM_DRAFT.teamId = tid;
    COMM_DRAFT.promiseIdToFulfill = null;
    const firstAvailDate =
      suggestedDates.find((d) => !d.alreadyLogged) ||
      suggestedDates[0];
    COMM_DRAFT.activityDate = firstAvailDate?.dateStr || hub.currentGameDate || new Date().toISOString().slice(0, 10);
    COMM_DRAFT.venueName = "";
    COMM_DRAFT.description = "";
    COMM_DRAFT.playerIds = roster.slice(0, 2).map((p) => p.id);
    COMM_DRAFT.includeCoach = !!hub.coachName;
    COMM_DRAFT.aidRub = 0;
    COMM_DRAFT.promiseText = "";
    COMM_DRAFT.promiseDays = 14;
    COMM_DRAFT.resolveVisitId = "";
    COMM_DRAFT.resolveText = "";
    COMM_DRAFT.resolveExtraAidRub = 0;
    COMM_DRAFT.resolvePromiseText = "";
    COMM_DRAFT.resolvePromiseDays = 14;
    COMM_DRAFT.lastOutcome = null;
  }

  const syncPendingVisitDraft = () => {
    if (pendingVisit && COMM_DRAFT.resolveVisitId !== pendingVisit.id) {
      COMM_DRAFT.resolveVisitId = pendingVisit.id;
      COMM_DRAFT.resolveText = "";
      COMM_DRAFT.resolveExtraAidRub = 0;
      COMM_DRAFT.resolvePromiseText = pendingVisit.plannedPromiseText || "";
      COMM_DRAFT.resolvePromiseDays = Number(pendingVisit.plannedPromiseDays || 14);
    } else if (!pendingVisit && COMM_DRAFT.resolveVisitId) {
      COMM_DRAFT.resolveVisitId = "";
      COMM_DRAFT.resolveText = "";
      COMM_DRAFT.resolveExtraAidRub = 0;
      COMM_DRAFT.resolvePromiseText = "";
      COMM_DRAFT.resolvePromiseDays = 14;
    }
  };

  const paintAll = () => {
    syncPendingVisitDraft();
    const matchedPromise =
      (COMM_DRAFT.promiseIdToFulfill && activePromises.find((p) => p.id === COMM_DRAFT.promiseIdToFulfill)) ||
      (COMM_DRAFT.venueName.trim().length >= 3
        ? activePromises.find((p) => {
            const pv = String(p.venueName || "").toLowerCase();
            const cv = COMM_DRAFT.venueName.trim().toLowerCase();
            return pv === cv || pv.includes(cv) || cv.includes(pv);
          })
        : null) ||
      null;

    const dateStatus = classifyClientDatePreview(COMM_DRAFT.activityDate, suggestedDates);
    const aidEur = Math.round(Number(COMM_DRAFT.aidRub || 0) / Number(hub.rubPerEur || 105));
    const weekdayBtns = suggestedDates.slice(0, 8);

    const isFalling = rating.trend === "decaying" || rating.trend === "falling";
    const trendColor = isFalling ? "#fca5a5" : rating.trend === "rising" ? "#86efac" : "#b8d4c3";
    const trendArrow = isFalling ? "↓" : rating.trend === "rising" ? "↑" : "•";

    const statusTone =
      dateStatus.alreadyLogged
        ? { bg: "#fee2e2", border: "#fca5a5", color: "#991b1b", text: `На ${formatDateRuShort(dateStatus.dateStr)} (${dateStatus.weekdayLabel}) уже было событие — выберите другой день.` }
        : dateStatus.dayKind === "matchday"
          ? { bg: "#f8fafc", border: "#cbd5e1", color: "#334155", text: `${dateStatus.weekdayLabel}, ${formatDateRuShort(dateStatus.dateStr)} — день матча (${dateStatus.matchLabel || "игра клуба"}).` }
          : { bg: "#f8fafc", border: "#cbd5e1", color: "#334155", text: `${dateStatus.weekdayLabel}, ${formatDateRuShort(dateStatus.dateStr)} — свободный от матчей день.` };

    const out = COMM_DRAFT.lastOutcome;
    const outAct = out?.activity || null;

    const tq = hub.taskQuota || {
      maxPerDay: 5,
      used: 0,
      remainingTasks: 5,
      limitReached: false,
      resetAt: null,
      remainingMs: 0,
      longDone: false,
      shortDone: false,
      adsWatchedCount: 0,
      adsRequiredPerTask: 2,
      taskUnlocked: false,
    };
    const nowMs = Date.now();
    const resetTargetMs =
      Number(tq.resetAt || 0) ||
      (Number(tq.remainingMs || 0) > 0 ? nowMs + Number(tq.remainingMs) : 0);
    const blkLong = tq.blocks?.community_long || {};
    const blkShort = tq.blocks?.community_short || {};
    const longCdTarget =
      Number(blkLong.nextAvailableAt || 0) ||
      (Number(blkLong.cooldownRemainingMs || 0) > 0 ? nowMs + Number(blkLong.cooldownRemainingMs) : 0);
    const shortCdTarget =
      Number(blkShort.nextAvailableAt || 0) ||
      (Number(blkShort.cooldownRemainingMs || 0) > 0 ? nowMs + Number(blkShort.cooldownRemainingMs) : 0);
    const longInCd = !tq.limitReached && !tq.longDone && longCdTarget > nowMs;
    const shortInCd = !tq.limitReached && !tq.shortDone && shortCdTarget > nowMs;

    const fmtQuotaTimer = (ms: number) => {
      const s = Math.max(0, Math.floor(ms / 1000));
      const hh = String(Math.floor(s / 3600)).padStart(2, "0");
      const mm = String(Math.floor((s % 3600) / 60)).padStart(2, "0");
      const ss = String(s % 60).padStart(2, "0");
      return `${hh}:${mm}:${ss}`;
    };
    const fmtCdShort = (ms: number) => {
      const s = Math.max(0, Math.ceil(ms / 1000));
      const mm = String(Math.floor(s / 60)).padStart(2, "0");
      const ss = String(s % 60).padStart(2, "0");
      return `${mm}:${ss}`;
    };
    const adGateBadge = tq.taskUnlocked
      ? { bg: "#f0fdf4", border: "#86efac", color: "#166534", text: "✓ Задача разблокирована (2/2 рекламы)" }
      : tq.limitReached
        ? { bg: "#fef2f2", border: "#fca5a5", color: "#991b1b", text: `Лимит Adsgram ${tq.used}/${tq.maxPerDay} — доступен ⚡ MGRAM` }
        : { bg: "#fffbeb", border: "#fde68a", color: "#92400e", text: `Просмотрено ${tq.adsWatchedCount}/2 · осталось задач Adsgram: ${tq.remainingTasks}/${tq.maxPerDay}` };

    container.innerHTML = `
      <div class="sa-wrap">
        <div class="sa-hero">
          <div style="flex:1;min-width:260px">
            <div style="font-size:11px;letter-spacing:.4px;color:#f0c419;font-weight:700">Работа с обществом вне поля</div>
            <h2 style="margin:4px 0 6px;color:#fff;font-size:20px;text-wrap:balance">${saEsc(hub.teamName)} · Общество и репутация клуба</h2>
            <div style="margin-top:11px;display:flex;gap:8px;flex-wrap:wrap">
              <a href="#/leaders/peoples" class="btn sm" style="background:#f0c419;color:#0d2f21;font-weight:800;text-decoration:none;white-space:nowrap">Таблица Народного рейтинга</a>
            </div>
          </div>
          <div class="sa-hero-kpis">
            <div class="sa-kpi">
              <div class="sa-kpi-l">Народный рейтинг</div>
              <div class="sa-kpi-v" style="color:${isFalling ? "#fca5a5" : "#f0c419"}">${rating.score}/100</div>
              <div class="small sa-num" style="color:${trendColor};font-weight:700">${trendArrow} ${saEsc(rating.trendLabel || "Ровно")}</div>
              <div class="small" style="color:#b8d4c3">${rating.rank ? `${rating.rank}-е из ${rating.totalClubs} клубов` : "—"}</div>
            </div>
            <div class="sa-kpi">
              <div class="sa-kpi-l">События и дела</div>
              <div class="sa-kpi-v">${stats.totalActions || 0}</div>
              <div class="small sa-num" style="color:#b8d4c3">Обещаний: ${activePromises.length} · пауза: ${stats.daysSinceLastAction || 0} дн.</div>
            </div>
            <div class="sa-kpi">
              <div class="sa-kpi-l">Задачи за 24 часа</div>
              <div class="sa-kpi-v" style="color:${tq.limitReached ? "#fca5a5" : "#fff"}">${tq.used}/${tq.maxPerDay}</div>
              <div class="small sa-num" style="color:#b8d4c3">${resetTargetMs > nowMs ? `Сброс: <span id="comm_kpi_timer">${fmtQuotaTimer(resetTargetMs - nowMs)}</span>` : `Доступно: ${tq.remainingTasks}`}</div>
            </div>
          </div>
        </div>

        <div class="sa-section" style="border-color:${tq.taskUnlocked ? "#86efac" : tq.limitReached ? "#fca5a5" : "#cbd5e1"};background:${tq.taskUnlocked ? "#f7fef9" : tq.limitReached ? "#fffafa" : "#ffffff"}">
          <div class="sa-sec-hdr">
            <span>Допуск на 1 задачу общества (макс. ${tq.maxPerDay} задач за 24 ч)</span>
            <span class="small sa-num" style="padding:3px 9px;border-radius:6px;font-weight:700;background:${adGateBadge.bg};border:1px solid ${adGateBadge.border};color:${adGateBadge.color}">
              ${saEsc(adGateBadge.text)}
            </span>
          </div>
          <div class="small muted" style="line-height:1.45;margin-bottom:10px">
            Для выполнения 1 задачи необходимо подтвердить 2 рекламы (одну длинную и одну короткую): через Adsgram (перерыв 2 мин, макс. 5/сутки) или безлимитно через <b>⚡ MGRAM</b> (пауза 2 сек).
            ${resetTargetMs > nowMs ? ` · Ближайшее обновление слота Adsgram через <b id="comm_quota_timer" class="sa-num">${fmtQuotaTimer(resetTargetMs - nowMs)}</b>.` : ""}
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
            <button type="button" class="btn sm ${tq.longDone || longInCd ? "alt" : ""}" id="comm_ad_long_btn" ${tq.longDone || tq.limitReached || longInCd ? "disabled" : ""} style="font-variant-numeric:tabular-nums;${tq.longDone ? "border-color:#86efac;background:#f0fdf4;color:#166534;font-weight:700" : ""}">
              ${tq.longDone
                ? "✓ 1. Длинная реклама (подтверждено)"
                : tq.limitReached
                  ? "1. Adsgram (лимит 5/5)"
                  : longInCd
                    ? `⏳ 1. Adsgram (<span id="comm_long_cd">${fmtCdShort(longCdTarget - nowMs)}</span>)`
                    : "▶ 1. Длинная Adsgram"}
            </button>
            <button type="button" class="btn sm mgram-btn" id="comm_mgram_long_btn" ${tq.longDone ? 'disabled data-mgram-locked="1"' : 'data-mgram-btn="1"'} style="font-variant-numeric:tabular-nums;${tq.longDone ? "opacity:0.55" : ""}">
              ${tq.longDone ? "✓ 1. MGRAM" : "⚡ 1. MGRAM · безлимит"}
            </button>
            <button type="button" class="btn sm ${tq.shortDone || shortInCd ? "alt" : ""}" id="comm_ad_short_btn" ${tq.shortDone || tq.limitReached || shortInCd ? "disabled" : ""} style="font-variant-numeric:tabular-nums;${tq.shortDone ? "border-color:#86efac;background:#f0fdf4;color:#166534;font-weight:700" : ""}">
              ${tq.shortDone
                ? "✓ 2. Короткая реклама (подтверждено)"
                : tq.limitReached
                  ? "2. Adsgram (лимит 5/5)"
                  : shortInCd
                    ? `⏳ 2. Adsgram (<span id="comm_short_cd">${fmtCdShort(shortCdTarget - nowMs)}</span>)`
                    : "▶ 2. Короткая Adsgram"}
            </button>
            <button type="button" class="btn sm mgram-btn" id="comm_mgram_short_btn" ${tq.shortDone ? 'disabled data-mgram-locked="1"' : 'data-mgram-btn="1"'} style="font-variant-numeric:tabular-nums;${tq.shortDone ? "opacity:0.55" : ""}">
              ${tq.shortDone ? "✓ 2. MGRAM" : "⚡ 2. MGRAM · безлимит"}
            </button>
          </div>
        </div>

        ${outAct ? `
          <div class="sa-outcome-box" style="background:#f8fbf9;border:1px solid #cbd5e1">
            <div class="row sp" style="gap:8px;flex-wrap:wrap">
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
                <b>Итог события: ${saEsc(outAct.venueName)}</b>
                ${out?.promiseFulfilled ? `<span class="sa-badge-sin sa-sin-heartfelt">Обещание выполнено</span>` : ""}
                ${out?.promiseCreated ? `<span class="sa-badge-sin sa-sin-formal">Новое обещание: ${saEsc(out.promiseCreated.title)}</span>` : ""}
              </div>
              <div class="row" style="gap:10px;align-items:center">
                <button type="button" class="btn alt sm" id="comm_close_outcome" style="white-space:nowrap">Закрыть</button>
              </div>
            </div>
            <div style="font-size:13.5px;line-height:1.45;color:var(--ink)">${saEsc(outAct.reactionText)}</div>
          </div>
        ` : ""}

        ${pendingVisit ? `
          <div class="sa-scene-box">
            <div class="row sp" style="gap:8px;flex-wrap:wrap">
              <div>
                <div class="small" style="font-weight:700;color:#15803d">На месте · ${saEsc(pendingVisit.weekdayLabel)}, ${formatDateRuShort(pendingVisit.activityDate)} · ${saEsc(pendingVisit.venueName)}</div>
                <h3 style="margin:3px 0 0;font-size:18px;color:var(--deep)">${saEsc(pendingVisit.sceneTitle)}</h3>
              </div>
              <button type="button" class="btn alt sm" id="comm_cancel_pending" style="white-space:nowrap">Передумать и вернуться к замыслу</button>
            </div>
            <div style="font-size:14px;line-height:1.55;color:var(--ink);background:#f8fbf9;border:1px solid var(--line);border-radius:9px;padding:12px 14px">
              ${saEsc(pendingVisit.sceneText)}
            </div>
            <div class="small muted" style="line-height:1.45">
              <b>Ваш замысел:</b> «${saEsc(pendingVisit.description)}» ·
              <b>От клуба:</b> ${pendingVisit.participants?.length ? saEsc(pendingVisit.participants.map((p: any) => p.name).join(", ")) : "без заявленных игроков"}${pendingVisit.includeCoach && pendingVisit.coachName ? `, гл. тренер ${saEsc(pendingVisit.coachName)}` : ""}${pendingVisit.aidRub > 0 ? ` · Траты: ${saRub(pendingVisit.aidRub)}` : ""}
            </div>
            <div>
              <label class="sa-field-lbl" for="comm_resolve_text">Как ответите людям и что именно сделаете прямо сейчас?</label>
              <textarea id="comm_resolve_text" class="sa-textarea" rows="3" maxlength="420" placeholder="${saEsc(pendingVisit.scenePromptHint || "Опишите своими словами, что именно сделают представители клуба в этой ситуации…")}">${saEsc(COMM_DRAFT.resolveText)}</textarea>
              <div class="small muted" style="margin-top:4px">${saEsc(pendingVisit.scenePromptHint || "От действий и поведения команды зависит живая реакция людей.")}</div>
            </div>
            <div class="sa-opt-grid">
              <div>
                <label class="sa-field-lbl" for="comm_resolve_aid">Дополнительные траты прямо на месте (₽, необязательно)</label>
                <input id="comm_resolve_aid" type="number" min="0" max="1000000" step="1000" value="${Number(COMM_DRAFT.resolveExtraAidRub || 0)}" style="width:100%" class="sa-num">
              </div>
              <div>
                <label class="sa-field-lbl" for="comm_resolve_promise">Если даёте обещание на будущее (необязательно)</label>
                <div style="display:flex;gap:6px">
                  <input id="comm_resolve_promise" type="text" maxlength="140" value="${saEsc(COMM_DRAFT.resolvePromiseText)}" placeholder="Например: вернёмся через 2 недели с мячами" style="flex:1;min-width:0">
                  <select id="comm_resolve_promise_days" style="width:92px" class="sa-num">
                    ${[7, 14, 21, 30].map((d) => `<option value="${d}" ${Number(COMM_DRAFT.resolvePromiseDays) === d ? "selected" : ""}>${d} дн.</option>`).join("")}
                  </select>
                </div>
              </div>
            </div>
            <div class="row sp" style="gap:10px;flex-wrap:wrap">
              <span class="small muted">Опишите поведение клуба на месте — решение полностью за вами.</span>
              <button type="button" class="btn" id="comm_resolve_btn" style="padding:10px 18px;font-weight:700;white-space:nowrap" ${!tq.taskUnlocked ? "disabled" : ""}>
                ${!tq.taskUnlocked
                  ? `Нужны 2 рекламы (${tq.adsWatchedCount}/2)`
                  : "Завершить событие →"}
              </button>
            </div>
          </div>
        ` : `
          ${(activePromises.length > 0 || brokenPromises.length > 0) ? `
            <div class="sa-section">
              <div class="sa-sec-hdr">
                <span>Обещания и шефство клуба</span>
                <span class="small muted">Дал слово — сдержи до срока, иначе потеряешь уважение</span>
              </div>
              <div style="display:flex;flex-direction:column;gap:8px">
                ${activePromises.map((p) => {
                  const isMarked = COMM_DRAFT.promiseIdToFulfill === p.id;
                  return `
                    <div class="sa-promise-row" style="${isMarked ? "border-color:#15803d;background:#f0fdf4" : ""}">
                      <div>
                        <div style="font-weight:800;font-size:13.5px;color:var(--deep)">🤝 ${saEsc(p.title)}</div>
                        <div class="small muted sa-num">Место: ${saEsc(p.venueName)} · Срок до ${formatDateRuShort(p.dueDate)} (${p.daysLeft >= 0 ? `осталось ${p.daysLeft} дн.` : "истекает"})</div>
                      </div>
                      <button type="button" class="btn sm ${isMarked ? "alt" : ""}" data-fulfill-promise="${saEsc(p.id)}" style="white-space:nowrap">${isMarked ? "Выбрано ✓" : "Выполнить это обещание →"}</button>
                    </div>
                  `;
                }).join("")}
                ${brokenPromises.slice(0, 3).map((p) => `
                  <div class="sa-promise-row" style="background:#fef2f2;border-color:#fca5a5">
                    <div>
                      <div style="font-weight:700;font-size:13px;color:#991b1b">Не выполнено обещание: ${saEsc(p.title)}</div>
                      <div class="small sa-num" style="color:#7f1d1d">Срок вышел ${formatDateRuShort(p.dueDate)}</div>
                    </div>
                  </div>
                `).join("")}
              </div>
            </div>
          ` : ""}

          <div class="sa-grid-2">
            <div style="display:flex;flex-direction:column;gap:12px">
              <div class="sa-section">
                <div class="sa-sec-hdr">
                  <span>1. Ваше событие</span>
                  <span class="small muted">Свободный сценарий клуба</span>
                </div>
                ${matchedPromise ? `
                  <div class="sa-rule-box" style="background:#f0fdf4;border-color:#86efac;color:#14532d;margin:0 0 10px;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
                    <span>🤝 Это событие связано с обещанием: <b>${saEsc(matchedPromise.title)}</b></span>
                    ${COMM_DRAFT.promiseIdToFulfill === matchedPromise.id ? `<button type="button" class="btn alt sm" id="comm_unpin_promise" style="white-space:nowrap">Открепить</button>` : ""}
                  </div>
                ` : ""}
                <div style="display:flex;flex-direction:column;gap:11px">
                  <div>
                    <label class="sa-field-lbl" for="comm_venue">Куда отправляется клуб?</label>
                    <input id="comm_venue" value="${saEsc(COMM_DRAFT.venueName)}" placeholder="Например: Школа №12, городской парк, дворовая площадка, больница, ТРЦ…" maxlength="120" style="width:100%">
                  </div>
                  <div>
                    <label class="sa-field-lbl" for="comm_desc">Что и как именно решите сделать?</label>
                    <textarea id="comm_desc" class="sa-textarea" rows="4" maxlength="420" placeholder="Опишите формат, атмосферу и детали события своими словами…">${saEsc(COMM_DRAFT.description)}</textarea>
                  </div>
                </div>
              </div>

              <div class="sa-section">
                <div class="sa-sec-hdr">
                  <span>2. Дата события</span>
                  <span class="small muted sa-num">Игровая дата: ${formatDateRuShort(hub.currentGameDate)}</span>
                </div>
                <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px">
                  ${weekdayBtns.map((d) => {
                    const isSel = d.dateStr === COMM_DRAFT.activityDate;
                    const mark = d.alreadyLogged ? " · занято" : d.isClubMatchday ? " · матч" : "";
                    return `
                      <button type="button" class="sa-preset-btn ${isSel ? "on" : ""}" data-comm-date="${saEsc(d.dateStr)}" ${d.alreadyLogged ? "disabled" : ""}>
                        ${saEsc(d.weekdayShort)} ${formatDateRuShort(d.dateStr).slice(0, 5)}${mark}
                      </button>
                    `;
                  }).join("")}
                </div>
                <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">
                  <div>
                    <label class="small muted" style="display:block;margin-bottom:3px">Любая дата (${formatDateRuShort(hub.minAllowedDate)} — ${formatDateRuShort(hub.maxAllowedDate)}):</label>
                    <input id="comm_date_inp" type="date" min="${saEsc(hub.minAllowedDate)}" max="${saEsc(hub.maxAllowedDate)}" value="${saEsc(COMM_DRAFT.activityDate)}" class="sa-num">
                  </div>
                  <div style="flex:1;min-width:220px;padding:9px 11px;border-radius:8px;font-size:12.5px;background:${statusTone.bg};border:1px solid ${statusTone.border};color:${statusTone.color}">
                    ${saEsc(statusTone.text)}
                  </div>
                </div>
              </div>

              <div class="sa-section">
                <div class="sa-sec-hdr">
                  <span>3. Участники, траты и обещание (по желанию)</span>
                  <span class="small muted sa-num">Игроков: ${COMM_DRAFT.playerIds.length}/5</span>
                </div>
                <div style="display:flex;flex-direction:column;gap:11px">
                  <div>
                    <label class="sa-field-lbl">Кто из игроков примет участие (0–5):</label>
                    <div class="sa-roster-grid">
                      ${roster.length ? roster.map((p) => {
                        const on = COMM_DRAFT.playerIds.includes(p.id);
                        return `<button type="button" class="sa-player-btn ${on ? "on" : ""}" data-comm-pid="${saEsc(p.id)}">${saEsc(p.name)}${p.pos ? ` · ${saEsc(p.pos)}` : ""}</button>`;
                      }).join("") : `<span class="small muted">Именная заявка игроков не загружена — вы можете описать состав участников прямо в тексте.</span>`}
                    </div>
                    ${hub.coachName ? `
                      <label style="display:inline-flex;align-items:center;gap:7px;margin-top:8px;font-size:12.5px;cursor:pointer">
                        <input type="checkbox" id="comm_coach_chk" ${COMM_DRAFT.includeCoach ? "checked" : ""} style="accent-color:#0d2f21">
                        <span>Приедет главный тренер <b>${saEsc(hub.coachName)}</b></span>
                      </label>
                    ` : ""}
                  </div>
                  <div class="sa-opt-grid">
                    <div>
                      <label class="sa-field-lbl" for="comm_aid_inp">Бюджет события (₽)</label>
                      <input id="comm_aid_inp" type="number" min="0" max="1000000" step="1000" value="${Number(COMM_DRAFT.aidRub || 0)}" style="width:100%" class="sa-num">
                      <div class="small muted sa-num" style="margin-top:3px">${COMM_DRAFT.aidRub > 0 ? `${saRub(COMM_DRAFT.aidRub)} (${saEur(-aidEur)})` : "0 ₽ — без финансовых затрат"}</div>
                    </div>
                    <div>
                      <label class="sa-field-lbl" for="comm_promise_inp">Дать обещание людям на срок (необязательно)</label>
                      <div style="display:flex;gap:6px">
                        <input id="comm_promise_inp" type="text" maxlength="140" value="${saEsc(COMM_DRAFT.promiseText)}" placeholder="Например: провести мастер-класс через 2 нед." style="flex:1;min-width:0">
                        <select id="comm_promise_days" style="width:86px" class="sa-num">
                          ${[7, 14, 21, 30].map((d) => `<option value="${d}" ${Number(COMM_DRAFT.promiseDays) === d ? "selected" : ""}>${d} дн.</option>`).join("")}
                        </select>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div class="sa-summary-box">
              <div class="sa-sec-hdr" style="margin-bottom:6px">
                <span>Ваш план события</span>
                <span class="small muted sa-num">${formatDateRuShort(COMM_DRAFT.activityDate)}</span>
              </div>
              <div class="sa-stat-row"><span>Место</span><b id="comm_sum_venue">${saEsc(COMM_DRAFT.venueName.trim() || "Пока не указано")}</b></div>
              <div class="sa-stat-row"><span>День</span><b class="sa-num">${saEsc(dateStatus.weekdayLabel)}${dateStatus.isClubMatchday ? " · день матча" : ""}</b></div>
              <div class="sa-stat-row"><span>От клуба</span><b class="sa-num">${COMM_DRAFT.playerIds.length} игр.${COMM_DRAFT.includeCoach && hub.coachName ? " + тренер" : ""}</b></div>
              ${matchedPromise ? `<div class="sa-stat-row"><span>Обещание</span><b style="color:#15803d">По данному слову</b></div>` : ""}
              ${COMM_DRAFT.promiseText.trim() ? `<div class="sa-stat-row"><span>Новое слово</span><b class="sa-num">На ${COMM_DRAFT.promiseDays} дн.</b></div>` : ""}
              <div class="sa-stat-row"><span>Траты</span><b id="comm_sum_aid" class="sa-num">${COMM_DRAFT.aidRub > 0 ? `${saRub(COMM_DRAFT.aidRub)} (${saEur(-aidEur)})` : "0 ₽"}</b></div>
              <div class="sa-rule-box" style="margin-top:10px">
                На месте возникнет живая ситуация — вы сами решите, как повести себя и отреагировать.
              </div>
              <div style="margin-top:12px">
                <button type="button" class="btn" id="comm_start_btn" style="width:100%;padding:10px 14px;font-weight:700;white-space:nowrap" ${dateStatus.alreadyLogged || !tq.taskUnlocked ? "disabled" : ""}>
                  ${!tq.taskUnlocked
                    ? `Подтвердите 2 рекламы выше (${tq.adsWatchedCount}/2)`
                    : "Перейти к событию →"}
                </button>
              </div>
            </div>
          </div>
        `}

        <div class="panel">
          <div class="row sp" style="margin-bottom:10px;gap:8px;flex-wrap:wrap">
            <h3 style="margin:0">Хроника работы с обществом (${activities.length})</h3>
            <span class="small muted">События клуба и живой отклик горожан</span>
          </div>
          ${activities.length ? `
            <div style="display:flex;flex-direction:column;gap:9px">
              ${activities.map((a) => {
                const isNew = a.id === COMM_DRAFT.lastCreatedId;
                const names = (a.participants || []).map((p: any) => p.name).join(", ");
                const resLine = a.userResolution || a.dilemmaChoiceLabel || "";
                return `
                  <div class="sa-act-item ${isNew ? "highlight" : ""}">
                    <div class="row sp" style="gap:8px;flex-wrap:wrap">
                      <div style="font-weight:800;font-size:14px;color:var(--deep);display:flex;align-items:center;gap:8px;flex-wrap:wrap">
                        <span>${a.icon || "🤝"} ${saEsc(a.venueName)}${a.categoryTitle ? ` · ${saEsc(a.categoryTitle)}` : ""}</span>
                      </div>
                      <div class="small muted sa-num">${saEsc(a.weekdayLabel)}, ${formatDateRuShort(a.activityDate)}${a.aidRub > 0 ? ` · ${saRub(a.aidRub)}` : ""}</div>
                    </div>
                    <div style="font-size:13px;line-height:1.45;color:var(--ink)">${saEsc(a.description)}</div>
                    ${resLine ? `<div class="small" style="color:#334155"><b>На месте:</b> ${saEsc(resLine)}</div>` : ""}
                    ${(names || a.includeCoach) ? `
                      <div class="small" style="color:#334155">
                        <b>От клуба:</b> ${saEsc(names)}${names && a.includeCoach && a.coachName ? ", " : ""}${a.includeCoach && a.coachName ? `гл. тренер ${saEsc(a.coachName)}` : ""}
                      </div>
                    ` : ""}
                    ${a.reactionText ? `
                      <div style="font-size:12.5px;color:#334155;background:#f8fafc;border:1px solid #cbd5e1;border-radius:7px;padding:7px 10px;line-height:1.4">
                        <b>Отклик людей:</b> ${saEsc(a.reactionText)}
                      </div>
                    ` : ""}
                  </div>
                `;
              }).join("")}
            </div>
          ` : `
            <div class="empty">Клуб ещё не проводил городских событий. Опишите первую инициативу выше.</div>
          `}
        </div>
      </div>
    `;

    container.querySelector("#comm_close_outcome")?.addEventListener("click", () => {
      COMM_DRAFT.lastOutcome = null;
      paintAll();
    });

    container.querySelector("#comm_cancel_pending")?.addEventListener("click", async () => {
      const res = await act(() => api("/club/community/cancel", { teamId: tid }), "Возврат к замыслу");
      if (res?.hub) {
        hub = res.hub;
        pendingVisit = null;
        paintAll();
      }
    });

    container.querySelector("#comm_resolve_text")?.addEventListener("input", (ev: any) => {
      COMM_DRAFT.resolveText = ev.target.value;
    });
    container.querySelector("#comm_resolve_aid")?.addEventListener("input", (ev: any) => {
      COMM_DRAFT.resolveExtraAidRub = Math.max(0, Math.min(1_000_000, Math.round(Number(ev.target.value || 0))));
    });
    container.querySelector("#comm_resolve_promise")?.addEventListener("input", (ev: any) => {
      COMM_DRAFT.resolvePromiseText = ev.target.value;
    });
    container.querySelector("#comm_resolve_promise_days")?.addEventListener("change", (ev: any) => {
      COMM_DRAFT.resolvePromiseDays = Math.max(3, Math.min(30, Math.round(Number(ev.target.value || 14))));
    });

    container.querySelector("#comm_resolve_btn")?.addEventListener("click", async () => {
      if (!pendingVisit) return;
      if (COMM_DRAFT.resolveText.trim().length < 8) {
        if (toast) toast("Напишите своими словами, что именно вы сделаете на месте (минимум 8 символов)", "err");
        return;
      }
      const res = await act(
        () =>
          api("/club/community/resolve", {
            teamId: tid,
            visitId: pendingVisit.id,
            userResolution: COMM_DRAFT.resolveText,
            extraAidRub: COMM_DRAFT.resolveExtraAidRub,
            promiseText: COMM_DRAFT.resolvePromiseText,
            promiseDays: COMM_DRAFT.resolvePromiseDays,
          }),
        ""
      );
      if (res?.hub) {
        COMM_DRAFT.lastOutcome = {
          activity: res.activity,
          promiseCreated: res.promiseCreated,
          promiseFulfilled: res.promiseFulfilled,
        };
        COMM_DRAFT.lastCreatedId = res.activity?.id || "";
        COMM_DRAFT.venueName = "";
        COMM_DRAFT.description = "";
        COMM_DRAFT.promiseText = "";
        COMM_DRAFT.aidRub = 0;
        COMM_DRAFT.promiseIdToFulfill = null;
        COMM_DRAFT.resolveVisitId = "";
        COMM_DRAFT.resolveText = "";
        COMM_DRAFT.resolveExtraAidRub = 0;
        COMM_DRAFT.resolvePromiseText = "";
        clubData.fanRating = res.hub.fanRating;
        if (toast && res.activity) {
          toast("Событие завершено — отклик горожан добавлен в хронику", false);
        }
        onRefresh();
      }
    });

    const wireAdBtn = (btnId: string, blockKey: "community_long" | "community_short", adTitle: string, adSub: string) => {
      const btn = container.querySelector(btnId) as HTMLButtonElement | null;
      if (!btn) return;
      btn.addEventListener("click", async () => {
        if (btn.disabled) return;
        const ext = (window as any).__RPL_EXT__;
        if (!ext?.runAdsgramBlock) {
          if (toast) toast("Модуль рекламы Adsgram ещё не загружен", true);
          return;
        }
        const prevHtml = btn.innerHTML;
        btn.disabled = true;
        btn.textContent = "⏳ Показ рекламы (нужен клик)…";
        try {
          const adRes = await ext.runAdsgramBlock(blockKey, adTitle, adSub, { teamId: tid });
          if (!adRes?.adProof || !adRes?.clicked) {
            btn.disabled = false;
            btn.innerHTML = prevHtml;
            return;
          }
          const cred = await act(
            () => api("/club/community/ad-credit", { teamId: tid, blockKey, adProof: adRes.adProof }),
            ""
          );
          if (cred?.hub) {
            hub = cred.hub;
            pendingVisit = hub.pendingVisit || pendingVisit;
            if (toast) {
              const nextQ = cred.taskQuota || hub.taskQuota;
              toast(
                nextQ?.taskUnlocked
                  ? "Обе рекламы с кликом подтверждены — можно выполнить задачу!"
                  : `Реклама засчитана (${nextQ?.adsWatchedCount || 1}/2). Осталось посмотреть ещё одну рекламу с кликом.`,
                false
              );
            }
            paintAll();
            return;
          }
        } catch (err: any) {
          if (toast) toast(err?.message || "Не удалось подтвердить просмотр рекламы", true);
        }
        btn.disabled = false;
        btn.innerHTML = prevHtml;
      });
    };

    wireAdBtn(
      "#comm_ad_long_btn",
      "community_long",
      "Задача общества (1/2) — Длинная реклама",
      "Досмотрите длинную рекламу и обязательно кликните по объявлению"
    );
    wireAdBtn(
      "#comm_ad_short_btn",
      "community_short",
      "Задача общества (2/2) — Короткая реклама",
      "Досмотрите короткую рекламу и обязательно кликните по объявлению"
    );

    const wireMgramBtn = (btnId: string, blockKey: "community_long" | "community_short", adTitle: string, adSub: string) => {
      const btn = container.querySelector(btnId) as HTMLButtonElement | null;
      if (!btn) return;
      btn.addEventListener("click", async () => {
        if (btn.disabled) return;
        const ext = (window as any).__RPL_EXT__;
        if (!ext?.runMgramBlock) {
          if (toast) toast("Модуль MGRAM ещё не загружен", true);
          return;
        }
        const prevHtml = btn.innerHTML;
        btn.disabled = true;
        btn.dataset.busy = "1";
        btn.textContent = "⏳ MGRAM…";
        try {
          const adRes = await ext.runMgramBlock(blockKey, adTitle, adSub, { teamId: tid });
          if (!adRes?.adProof) {
            return;
          }
          const cred = await act(
            () => api("/club/community/ad-credit", { teamId: tid, blockKey, adProof: adRes.adProof }),
            ""
          );
          if (cred?.hub) {
            hub = cred.hub;
            pendingVisit = hub.pendingVisit || pendingVisit;
            if (toast) {
              const nextQ = cred.taskQuota || hub.taskQuota;
              toast(
                nextQ?.taskUnlocked
                  ? "Обе рекламы подтверждены — можно выполнить задачу!"
                  : `MGRAM засчитан (${nextQ?.adsWatchedCount || 1}/2). Осталось подтвердить ещё одну рекламу.`,
                false
              );
            }
            paintAll();
            return;
          }
        } catch (err: any) {
          if (toast) toast(err?.message || "Не удалось подтвердить задание MGRAM", true);
        } finally {
          delete btn.dataset.busy;
          if (document.body.contains(btn)) {
            btn.disabled = false;
            btn.innerHTML = prevHtml;
          }
          ext?.startMgramCooldownTick?.();
        }
      });
    };

    wireMgramBtn(
      "#comm_mgram_long_btn",
      "community_long",
      "MGRAM · Задача общества (1/2)",
      "Безлимитное выполнение через MGRAM (пауза 2 сек)."
    );
    wireMgramBtn(
      "#comm_mgram_short_btn",
      "community_short",
      "MGRAM · Задача общества (2/2)",
      "Безлимитное выполнение через MGRAM (пауза 2 сек)."
    );
    (window as any).__RPL_EXT__?.startMgramCooldownTick?.();

    if ((container as any).__commQuotaTimer) {
      clearInterval((container as any).__commQuotaTimer);
      (container as any).__commQuotaTimer = null;
    }

    if (resetTargetMs > nowMs || longInCd || shortInCd) {
      const qTimer = setInterval(() => {
        if (!container.isConnected) {
          clearInterval(qTimer);
          return;
        }
        const nowTick = Date.now();
        if (resetTargetMs > nowMs) {
          const left = resetTargetMs - nowTick;
          const kEl = container.querySelector("#comm_kpi_timer");
          const qEl = container.querySelector("#comm_quota_timer");
          if (left <= 0) {
            clearInterval(qTimer);
            onRefresh();
            return;
          }
          const formatted = fmtQuotaTimer(left);
          if (kEl) kEl.textContent = formatted;
          if (qEl) qEl.textContent = formatted;
        }
        if (longInCd) {
          const leftL = longCdTarget - nowTick;
          const lEl = container.querySelector("#comm_long_cd");
          if (leftL <= 0) {
            clearInterval(qTimer);
            onRefresh();
            return;
          }
          if (lEl) lEl.textContent = fmtCdShort(leftL);
        }
        if (shortInCd) {
          const leftS = shortCdTarget - nowTick;
          const sEl = container.querySelector("#comm_short_cd");
          if (leftS <= 0) {
            clearInterval(qTimer);
            onRefresh();
            return;
          }
          if (sEl) sEl.textContent = fmtCdShort(leftS);
        }
      }, 1000);
      (container as any).__commQuotaTimer = qTimer;
    }

    container.querySelectorAll("[data-fulfill-promise]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const pid = (btn as HTMLElement).dataset.fulfillPromise || "";
        const pr = activePromises.find((x) => x.id === pid);
        if (!pr) return;
        COMM_DRAFT.promiseIdToFulfill = pr.id;
        COMM_DRAFT.venueName = pr.venueName || "";
        paintAll();
      });
    });

    container.querySelector("#comm_unpin_promise")?.addEventListener("click", () => {
      COMM_DRAFT.promiseIdToFulfill = null;
      paintAll();
    });

    container.querySelectorAll("[data-comm-date]").forEach((btn) => {
      btn.addEventListener("click", () => {
        COMM_DRAFT.activityDate = (btn as HTMLElement).dataset.commDate || COMM_DRAFT.activityDate;
        paintAll();
      });
    });

    container.querySelector("#comm_date_inp")?.addEventListener("change", (ev: any) => {
      const val = String(ev.target.value || "").trim();
      if (/^\d{4}-\d{2}-\d{2}$/.test(val)) {
        COMM_DRAFT.activityDate = val;
        paintAll();
      }
    });

    container.querySelector("#comm_venue")?.addEventListener("input", (ev: any) => {
      COMM_DRAFT.venueName = ev.target.value;
      const el = container.querySelector("#comm_sum_venue");
      if (el) el.textContent = COMM_DRAFT.venueName.trim() || "Пока не указано";
    });

    container.querySelector("#comm_desc")?.addEventListener("input", (ev: any) => {
      COMM_DRAFT.description = ev.target.value;
    });

    container.querySelector("#comm_promise_inp")?.addEventListener("input", (ev: any) => {
      COMM_DRAFT.promiseText = ev.target.value;
    });

    container.querySelector("#comm_promise_days")?.addEventListener("change", (ev: any) => {
      COMM_DRAFT.promiseDays = Math.max(3, Math.min(30, Math.round(Number(ev.target.value || 14))));
      paintAll();
    });

    container.querySelectorAll("[data-comm-pid]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const pid = (btn as HTMLElement).dataset.commPid || "";
        if (!pid) return;
        if (COMM_DRAFT.playerIds.includes(pid)) {
          COMM_DRAFT.playerIds = COMM_DRAFT.playerIds.filter((x) => x !== pid);
        } else {
          if (COMM_DRAFT.playerIds.length >= 5) {
            if (toast) toast("Можно выбрать до 5 игроков для одного выезда", "err");
            return;
          }
          COMM_DRAFT.playerIds.push(pid);
        }
        paintAll();
      });
    });

    container.querySelector("#comm_coach_chk")?.addEventListener("change", (ev: any) => {
      COMM_DRAFT.includeCoach = !!ev.target.checked;
      paintAll();
    });

    container.querySelector("#comm_aid_inp")?.addEventListener("input", (ev: any) => {
      COMM_DRAFT.aidRub = Math.max(0, Math.min(1_000_000, Math.round(Number(ev.target.value || 0))));
      const nextEur = Math.round(Number(COMM_DRAFT.aidRub || 0) / Number(hub.rubPerEur || 105));
      const el = container.querySelector("#comm_sum_aid");
      if (el) el.textContent = COMM_DRAFT.aidRub > 0 ? `${saRub(COMM_DRAFT.aidRub)} (${saEur(-nextEur)})` : "0 ₽";
    });

    container.querySelector("#comm_start_btn")?.addEventListener("click", async () => {
      if (COMM_DRAFT.venueName.trim().length < 2) {
        if (toast) toast("Напишите, куда именно отправляется клуб (например, школа, двор или больница)", "err");
        return;
      }
      if (COMM_DRAFT.description.trim().length < 12) {
        if (toast) toast("Опишите своими словами, что именно и как сделает команда (минимум 12 символов)", "err");
        return;
      }
      const res = await act(
        () =>
          api("/club/community/start", {
            teamId: tid,
            promiseIdToFulfill: COMM_DRAFT.promiseIdToFulfill,
            activityDate: COMM_DRAFT.activityDate,
            venueName: COMM_DRAFT.venueName,
            description: COMM_DRAFT.description,
            playerIds: COMM_DRAFT.playerIds,
            includeCoach: COMM_DRAFT.includeCoach,
            aidRub: COMM_DRAFT.aidRub,
            promiseText: COMM_DRAFT.promiseText,
            promiseDays: COMM_DRAFT.promiseDays,
          }),
        ""
      );
      if (res?.pendingVisit) {
        pendingVisit = res.pendingVisit;
        hub = res.hub || hub;
        paintAll();
      }
    });
  };

  paintAll();
}

function renderStadiumBowlSvg(opts: {
  capacity: number;
  homeQuotaSeats: number;
  awayQuotaSeats: number;
  seasonPassHolders: number;
  awayBoughtSeats: number;
  isAwayRole: boolean;
}): string {
  const cap = Math.max(100, opts.capacity);
  const awaySeats = Math.min(cap, Math.max(0, opts.awayQuotaSeats));
  const passSeats = Math.min(Math.max(0, cap - awaySeats), Math.max(0, opts.seasonPassHolders));
  const homeGenSeats = Math.max(0, cap - awaySeats - passSeats);

  // Total inner perimeter = 1000 linear units around the stadium bowl
  const awayFrac = awaySeats / cap;
  const passFrac = passSeats / cap;
  const awayPctLabel = Math.round(awayFrac * 100);
  const homePctLabel = 100 - awayPctLabel;
  const passOfCapPct = Math.round(passFrac * 100);

  // Visual proportional widths along a top/bottom architectural sector schematic (viewBox 320x136)
  // Top + Bottom + Left tribunes = Home & Season Pass; Right tribune = Away sector (or wider when 50/50 neutral)
  const isZeroAway = awaySeats <= 0;
  const isNeutral = awayFrac >= 0.45;
  const isWideAway = !isNeutral && awayFrac >= 0.2;
  const eastSplitX = isNeutral ? 160 : isWideAway ? 226 : 260;
  const passWidth = passSeats > 0 ? Math.max(18, Math.min(184, Math.round(184 * (passSeats / Math.max(1, cap - awaySeats))))) : 0;
  const awayBoughtRatio = opts.awayBoughtSeats > 0 && awaySeats > 0 ? Math.min(1, opts.awayBoughtSeats / awaySeats) : 0;
  const awayClipId = `stx_away_clip_${awaySeats}_${Math.round(awayBoughtRatio * 100)}`;
  const awayFillH = Math.round(112 * awayBoughtRatio);
  const awayFillY = 122 - awayFillH;

  const pitchX = isZeroAway ? 53 : isNeutral ? 42 : isWideAway ? 36 : 42;
  const pitchMidX = pitchX + 107;

  return `
    <svg viewBox="0 0 320 132" width="100%" height="132" style="display:block;max-width:100%;height:auto" role="img" aria-label="Схема распределения секторов стадиона">
      <defs>
        ${!isZeroAway ? `
          <clipPath id="${awayClipId}">
            <path d="M ${eastSplitX + 2} 10 H 288 A 22 22 0 0 1 310 32 V 100 A 22 22 0 0 1 288 122 H ${eastSplitX + 2} Z"/>
          </clipPath>
        ` : ""}
      </defs>
      <!-- Outer bowl -->
      <rect x="4" y="4" width="312" height="124" rx="28" fill="#eff4f0" stroke="#cdd9d0" stroke-width="1.5"/>

      ${isZeroAway ? `
        <!-- 100% Home Bowl (0% away quota) -->
        <rect x="10" y="10" width="300" height="112" rx="22" fill="#2f7d55"/>
        ${passWidth > 0 ? `<rect x="44" y="10" width="${passWidth}" height="20" rx="4" fill="#f0c419"/>` : ""}
      ` : isNeutral || isWideAway ? `
        <!-- Split Bowl (Neutral 50/50 or Large Friendly Quota) -->
        <path d="M 32 10 H ${eastSplitX - 2} V 122 H 32 A 22 22 0 0 1 10 100 V 32 A 22 22 0 0 1 32 10 Z" fill="#2f7d55"/>
        ${passWidth > 0 ? `<rect x="28" y="10" width="${Math.min(passWidth, eastSplitX - 36)}" height="20" rx="4" fill="#f0c419"/>` : ""}
        <path d="M ${eastSplitX + 2} 10 H 288 A 22 22 0 0 1 310 32 V 100 A 22 22 0 0 1 288 122 H ${eastSplitX + 2} Z" fill="${opts.isAwayRole ? "#93c5fd" : "#94a3b8"}"/>
        ${awayBoughtRatio > 0 ? `<rect x="${eastSplitX + 2}" y="${awayFillY}" width="${310 - eastSplitX - 2}" height="${awayFillH}" fill="#1d4ed8" clip-path="url(#${awayClipId})"/>` : ""}
      ` : `
        <!-- Home Main Bowl + East Visitor Sector -->
        <rect x="10" y="10" width="248" height="112" rx="22" fill="#2f7d55"/>
        ${passWidth > 0 ? `<rect x="34" y="10" width="${passWidth}" height="20" rx="4" fill="#f0c419"/>` : ""}
        <path d="M 262 10 H 288 A 22 22 0 0 1 310 32 V 100 A 22 22 0 0 1 288 122 H 262 Z" fill="${opts.isAwayRole ? "#93c5fd" : "#94a3b8"}"/>
        ${awayBoughtRatio > 0 ? `<rect x="262" y="${awayFillY}" width="48" height="${awayFillH}" fill="#1d4ed8" clip-path="url(#${awayClipId})"/>` : ""}
      `}

      <!-- Pitch -->
      <rect x="${pitchX}" y="32" width="214" height="68" rx="4" fill="#1b5c3f" stroke="#e9f2ea" stroke-width="1.5"/>
      <line x1="${pitchMidX}" y1="32" x2="${pitchMidX}" y2="100" stroke="#e9f2ea" stroke-width="1.2" opacity="0.85"/>
      <circle cx="${pitchMidX}" cy="66" r="14" fill="none" stroke="#e9f2ea" stroke-width="1.2" opacity="0.85"/>
      <circle cx="${pitchMidX}" cy="66" r="2" fill="#e9f2ea"/>
      <rect x="${pitchX}" y="47" width="24" height="38" fill="none" stroke="#e9f2ea" stroke-width="1.2" opacity="0.85"/>
      <rect x="${pitchX + 190}" y="47" width="24" height="38" fill="none" stroke="#e9f2ea" stroke-width="1.2" opacity="0.85"/>
      <text x="${pitchMidX}" y="69" text-anchor="middle" fill="#e9f2ea" font-size="9" font-weight="700" font-family="Onest,sans-serif" opacity="0.9">ПОЛЕ</text>
    </svg>
    <div class="stx-bowl-legend">
      <span class="stx-bowl-item"><span class="stx-swatch" style="background:#2f7d55"></span>Хозяева: <b>${saNum(homeGenSeats)}</b> (${homePctLabel}%)</span>
      ${passSeats > 0 ? `<span class="stx-bowl-item"><span class="stx-swatch" style="background:#f0c419"></span>Абонементы: <b>${saNum(passSeats)}</b> (${passOfCapPct}%)</span>` : ""}
      <span class="stx-bowl-item"><span class="stx-swatch" style="background:${isZeroAway ? "#94a3b8" : opts.isAwayRole ? (awayBoughtRatio > 0 ? "#1d4ed8" : "#60a5fa") : "#64748b"}"></span>Гости: <b>${saNum(awaySeats)}</b> (${awayPctLabel}%)${opts.awayBoughtSeats > 0 ? ` · выкуп ${saNum(opts.awayBoughtSeats)}` : isZeroAway ? " · без сектора" : ""}</span>
    </div>
  `;
}

async function renderClubStadiumTab(
  container: HTMLElement,
  clubData: any,
  onRefresh: () => void,
  preselectFid?: string
) {
  ensureStadiumActStyles();
  const { api, act, fmtD, toast } = getAppBridge();
  const tid = clubData?.team?.id || clubData?.stadiumMatchday?.teamId;
  if (!tid) {
    container.innerHTML = `<div class="panel warn">Клуб не выбран</div>`;
    return;
  }

  let hub = clubData?.stadiumMatchday || null;
  if (!hub && typeof api === "function") {
    container.innerHTML = `<div class="panel"><div class="empty">Загрузка данных арены и билетной программы…</div></div>`;
    try {
      hub = await api(`/club/matchday-hub?teamId=${encodeURIComponent(tid)}`);
    } catch (err: any) {
      container.innerHTML = `<div class="panel warn">Ошибка загрузки: ${saEsc(err?.message || err)}</div>`;
      return;
    }
  }

  const upcoming: any[] = hub?.upcoming || [];
  if (preselectFid && upcoming.some((u) => u.fixtureId === preselectFid)) {
    SELECTED_CLUB_FID = preselectFid;
    STADIUM_SUBTAB = "matchday";
  } else if (!SELECTED_CLUB_FID || !upcoming.some((u) => u.fixtureId === SELECTED_CLUB_FID)) {
    const motPending = upcoming.find((u) => u.role === "home" && u.isMatchOfTheTour && !u.forecast?.motCompliant);
    SELECTED_CLUB_FID = (motPending || upcoming[0])?.fixtureId || "";
  }

  const recentSettled: any[] = hub?.recentSettled || [];
  const motPendingCount = Number(hub?.motNeedActionCount || 0);
  const stState = hub?.seasonTicket || null;
  if (stState && ST_DRAFT.teamId !== tid) {
    ST_DRAFT.teamId = tid;
    ST_DRAFT.priceRub = Number(stState.fairPassAnchorRub || 15000);
    ST_DRAFT.quotaPct = 25;
    ST_DRAFT.includeCup = true;
  }

  // Arena identity & aggregate KPIs
  const team = clubData?.team || {};
  const stadInfo = team.stadiumInfo || {};
  const arenaName = stadInfo.name || team.stadium || hub?.upcoming?.find((u: any) => u.role === "home")?.stadiumName || "Стадион клуба";
  const arenaCity = stadInfo.city || team.city || "";
  const arenaCap = Number(stadInfo.capacity || upcoming.find((u: any) => u.role === "home")?.forecast?.capacity || stState?.capacity || 0);
  const arenaSpecs = [
    arenaCap > 0 ? `${saNum(arenaCap)} мест` : "",
    stadInfo.roof || "",
    stadInfo.pitchType || "",
  ].filter(Boolean);

  const homeSettled = recentSettled.filter((r) => r.isHome && r.attendance);
  const avgAttPool = homeSettled.length ? homeSettled : recentSettled.filter((r) => r.attendance);
  const avgAtt = avgAttPool.length
    ? Math.round(avgAttPool.reduce((s, r) => s + Number(r.attendance?.total || 0), 0) / avgAttPool.length)
    : 0;
  const avgFill = avgAttPool.length
    ? Math.round(avgAttPool.reduce((s, r) => s + Number(r.attendance?.pct || 0), 0) / avgAttPool.length)
    : 0;
  const totalHomeNetRub = homeSettled.reduce((s, r) => s + Number(r.attendance?.homeNetRub || 0), 0);

  let stSummaryKpi = "Не оформлены";
  let stTabTag = "";
  if (stState) {
    if (stState.launched && stState.campaign) {
      const c = stState.campaign;
      const isPending =
        stState.status === "pending" ||
        c.status === "pending" ||
        (!c.evaluatedAt && Number(c.soldCount || 0) <= 0 && c.status !== "evaluated");
      if (isPending) {
        stSummaryKpi = "На проверке";
        stTabTag = "на проверке";
      } else {
        stSummaryKpi = `${saNum(c.soldCount)} / ${saNum(c.maxQuotaSeats)}`;
        stTabTag = `${saNum(c.soldCount)} шт.`;
      }
    } else if (stState.rplWindowClosed) {
      stSummaryKpi = "Окно закрыто";
      stTabTag = "закрыто";
    } else {
      stSummaryKpi = "Приём заявок";
      stTabTag = "открыто";
    }
  }

  const selectedFx = upcoming.find((x) => x.fixtureId === SELECTED_CLUB_FID) || upcoming[0] || null;
  const draft = selectedFx
    ? {
        homeTicketPriceRub: selectedFx.plan.homeTicketPriceRub,
        homeQuotaChoicePct: Number(selectedFx.plan.homeQuotaChoicePct ?? selectedFx.forecast?.quotaRule?.effectiveAwayQuotaPct ?? 10),
        showActivities: [...(selectedFx.plan.showActivities || [])],
        starArtistName: selectedFx.plan.starArtistName || "",
        bannerText: selectedFx.plan.bannerText || "",
        customShowTitle: selectedFx.plan.customShowTitle || "",
        customShowText: selectedFx.plan.customShowText || "",
        customShowBudgetRub: Number(selectedFx.plan.customShowBudgetRub || 0),
        homeOutreach: [...(selectedFx.plan.homeOutreach || [])],
        homeAppealText: selectedFx.plan.homeAppealText || "",
        customOutreachText: selectedFx.plan.customOutreachText || "",
        customOutreachBudgetRub: Number(selectedFx.plan.customOutreachBudgetRub || 0),
        creativePreviewHome: selectedFx.plan.creativePreviewHome || null,
        awayPaymentGuarantee: !!selectedFx.plan.awayPaymentGuarantee,
        awayBuyoutPct: Number(selectedFx.plan.awayBuyoutPct || 0),
        awayResalePriceRub: Number(selectedFx.plan.awayResalePriceRub ?? selectedFx.plan.homeTicketPriceRub),
        awayOutreach: [...(selectedFx.plan.awayOutreach || [])],
        awayAppealText: selectedFx.plan.awayAppealText || "",
        customAwayPlanText: selectedFx.plan.customAwayPlanText || "",
        customAwayBudgetRub: Number(selectedFx.plan.customAwayBudgetRub || 0),
        creativePreviewAway: selectedFx.plan.creativePreviewAway || null,
      }
    : null;

  const HOME_SHOW_SPARKS = [
    {
      label: "Свет и саундтрек трибун",
      title: "Вечернее световое интро",
      text: "Выход команд в темноте при свете фонариков трибун, мощный клубный саундтрек и синхронный световой коридор к полю.",
      budgetRub: 750_000,
    },
    {
      label: "Встреча с легендами клуба",
      title: "Посвящение легендам",
      text: "Торжественный круг почёта ветеранов клуба до свистка, памятная перекличка с фанатским виражом и символический первый удар.",
      budgetRub: 250_000,
    },
    {
      label: "Живой концерт перед игрой",
      title: "Музыкальный разогрев арены",
      text: "Живой мини-сет приглашённого исполнителя прямо у кромки поля за 25 минут до старта и общая распевка гимна с трибунами.",
      budgetRub: 2_000_000,
    },
    {
      label: "Тифо и фанатский перфоманс",
      title: "Голос трибун",
      text: "Клуб помогает болельщикам поднять растяжку на всю центральную трибуну с главным лозунгом матча и флагами в цветах клуба.",
      budgetRub: 350_000,
    },
    {
      label: "Уютный формат силами фанатов",
      title: "Свой голос трибун",
      text: "Акапельное исполнение клубной песни всем стадионом за 5 минут до свистка без лишней мишуры — ставка на живую энергетику болельщиков.",
      budgetRub: 0,
    },
  ];

  const HOME_OUT_SPARKS = [
    {
      label: "Фан-городок и автографы",
      text: "Открываем фан-зону за 2 часа до игры: автограф-сессия игроков резерва и травмированных, мини-ворота для детей и розыгрыш джерси.",
      appeal: "Приходите заранее — автографы, музыка и розыгрыш футболок до стартового свистка!",
      budgetRub: 350_000,
    },
    {
      label: "Фан-проход к стадиону",
      text: "Совместное шествие болельщиков от главной площади до чаши с барабанщиком, баннерами и горячим приёмом клубного автобуса.",
      appeal: "Встречаем команду у арены за час до матча — покажем гостям, чей это город!",
      budgetRub: 100_000,
    },
    {
      label: "Забота о трибунах (чай и пледы)",
      text: "На входах раздаём тёплые пледы и горячий чай для семейных и крайних секторов, а на экранах крутим подборку голосовых приветов от болельщиков.",
      appeal: "Никакая погода не помеха — на арене всех ждёт тёплый приём и футбол!",
      budgetRub: 450_000,
    },
    {
      label: "Молодёжь и студенческий движ",
      text: "Блок недорогих билетов для вузовских команд города и открытый конкурс кричалок с приглашением победителей к бровке.",
      appeal: "Студенты и молодые фанаты — забиваем сектор и гоним команду вперёд!",
      budgetRub: 150_000,
    },
  ];

  const AWAY_FAN_SPARKS = [
    {
      label: "Фан-автобусы и шарфы",
      text: "Организуем клубную колонну выездных автобусов с координатором на месте и раздадим каждому приехавшему болельщику памятный выездной шарф.",
      appeal: "Едем вместе! Клуб везёт вас на выезд — пошумим так, чтобы нас было слышно дома!",
      budgetRub: 300_000,
    },
    {
      label: "Координация сектора и барабаны",
      text: "Заранее согласуем с принимающей стороной пронос барабанов и баннеров, а капитан команды лично подойдёт к гостевому сектору перед разминкой.",
      appeal: "Ваш голос в гостях решает — команда слышит каждый заряд на выезде!",
      budgetRub: 100_000,
    },
    {
      label: "Видеопривет от игроков в дорогу",
      text: "Записываем персональное обращение игроков для выездного чата и организуем горячий ужин болельщикам в точке сбора после финального свистка.",
      appeal: "Мы выходим за вас — поддержите нас на чужой арене с первой минуты!",
      budgetRub: 200_000,
    },
  ];

  const renderAiPreviewCard = (prev: any, isAway: boolean) => {
    if (!prev) {
      return `
        <div class="stx-note" style="margin-top:0">
          Опишите задумку своими словами, выберите бюджет и нажмите кнопку выше — ИИ-продюсер сразу покажет честную реакцию трибун, оценит соответствие масштаба бюджету и подскажет, как усилить эффект до матча.
        </div>
      `;
    }
    const rawVerdict = String(prev.verdictBadge || "").toLowerCase();
    const vCls =
      prev.verdictTone === "low" || rawVerdict.includes("не хват") || rawVerdict.includes("мало") || rawVerdict.includes("пуст")
        ? "low"
        : prev.verdictTone === "mid" || rawVerdict.includes("сыр") || rawVerdict.includes("осторож") || rawVerdict.includes("скром")
          ? "mid"
          : "";
    const quotes = Array.isArray(prev.fanReactions) ? prev.fanReactions : [];
    return `
      <div class="stx-ai-card">
        <div class="stx-ai-head">
          <div style="font-weight:700;font-size:13.5px;color:var(--deep)">${saEsc(prev.headline || "Реакция болельщиков")}</div>
          <span class="stx-ai-verdict ${vCls}">${saEsc(prev.verdictBadge || "Разбор ИИ")}</span>
        </div>
        ${prev.productionFitNote ? `<div class="small" style="color:var(--ink);line-height:1.45">${saEsc(prev.productionFitNote)}</div>` : ""}
        ${quotes.length ? `
          <div class="stx-fan-quotes">
            ${quotes.map((q: string) => `<div class="stx-fan-quote">«${saEsc(q)}»</div>`).join("")}
          </div>
        ` : ""}
        ${prev.producerTip ? `
          <div class="small muted" style="border-top:1px dashed var(--line);padding-top:7px">
            <b>Совет продюсера ${isAway ? "выезда" : "арены"}:</b> ${saEsc(prev.producerTip)}
          </div>
        ` : ""}
      </div>
    `;
  };

  container.innerHTML = `
    <div class="stx-wrap">
      <div class="stx-arena-hdr">
        <div class="stx-arena-top">
          <div class="stx-arena-id">
            ${stadInfo.photo ? `
              <button type="button" class="stx-arena-thumb" data-open-stadium="${saEsc(team.stadiumId || tid)}" title="Открыть паспорт и фото арены">
                <img src="${saEsc(stadInfo.photo)}" alt="${saEsc(arenaName)}" referrerpolicy="no-referrer" onerror="if(this.parentElement)this.parentElement.remove()">
              </button>
            ` : ""}
            <div style="min-width:0;flex:1">
              <div class="stx-eyebrow">Домашняя арена${arenaCity ? ` · ${saEsc(arenaCity)}` : ""}</div>
              <h2 class="stx-arena-title">${saEsc(arenaName)}</h2>
              <div class="stx-arena-meta">
                ${arenaSpecs.length ? arenaSpecs.map((sp) => `<span>${saEsc(sp)}</span>`).join("<span>·</span>") : "<span>Параметры арены</span>"}
              </div>
            </div>
          </div>
          <button type="button" class="stx-ghost-btn" data-open-stadium="${saEsc(team.stadiumId || tid)}">Паспорт арены</button>
        </div>

        <div class="stx-kpi-strip">
          <div class="stx-kpi-cell">
            <div class="stx-kpi-lbl">Вместимость</div>
            <div class="stx-kpi-val">${arenaCap > 0 ? `${saNum(arenaCap)} мест` : "—"}</div>
          </div>
          <div class="stx-kpi-cell">
            <div class="stx-kpi-lbl">Абонементы</div>
            <div class="stx-kpi-val">${saEsc(stSummaryKpi)}</div>
          </div>
          <div class="stx-kpi-cell">
            <div class="stx-kpi-lbl">Средняя явка</div>
            <div class="stx-kpi-val">${avgAtt > 0 ? `${saNum(avgAtt)} (${avgFill}%)` : "—"}</div>
          </div>
          <div class="stx-kpi-cell">
            <div class="stx-kpi-lbl">Домашние сборы (нетто)</div>
            <div class="stx-kpi-val" style="color:${homeSettled.length ? (totalHomeNetRub < 0 ? "#fca5a5" : "#a7f3d0") : "#fff"}">${homeSettled.length ? saRub(totalHomeNetRub) : "—"}</div>
          </div>
        </div>
      </div>

      <div class="stx-subnav" role="tablist">
        <button type="button" class="stx-subtab ${STADIUM_SUBTAB === "matchday" ? "on" : ""}" data-stx-tab="matchday">
          <span>План на матч-день</span>
          ${motPendingCount > 0 ? `<span class="stx-subtab-note">Матч тура: ${motPendingCount}</span>` : upcoming.length ? `<span class="stx-subtab-note">${upcoming.length}</span>` : ""}
        </button>
        ${stState ? `
          <button type="button" class="stx-subtab ${STADIUM_SUBTAB === "season" ? "on" : ""}" data-stx-tab="season">
            <span>Абонементы</span>
            ${stTabTag ? `<span class="stx-subtab-note">${saEsc(stTabTag)}</span>` : ""}
          </button>
        ` : ""}
        <button type="button" class="stx-subtab ${STADIUM_SUBTAB === "history" ? "on" : ""}" data-stx-tab="history">
          <span>Отчёты и явка</span>
          <span class="stx-subtab-note">${recentSettled.length}</span>
        </button>
      </div>

      <div id="stx_workspace_host"></div>
    </div>
  `;

  const syncMatchdayDerived = () => {
    const ws = container.querySelector("#stx_workspace_host") as HTMLElement | null;
    if (!ws || !selectedFx || !draft) return;
    const est = computeClientKnownParams(hub, selectedFx, draft);
    const priceEurText = (est.price / est.rubPerEur).toFixed(est.price < 500 ? 2 : 1).replace(/\.0$/, "");

    if (selectedFx.role === "home") {
      const defAvgRub = Number(est.defAnchor || hub?.catalog?.defaultTicketPriceRub || 1000);
      const tierEl = ws.querySelector("#stx_price_tier");
      if (tierEl) tierEl.textContent = est.priceLabel;
      const showHdr = ws.querySelector("#stx_show_cost_hdr");
      if (showHdr) showHdr.textContent = `Бюджет шоу: ${saRub(est.showCostRub)}`;
      const outHdr = ws.querySelector("#stx_home_out_hdr");
      if (outHdr) outHdr.textContent = `Бюджет акций: ${saRub(est.homeOutCost)}`;

      const qLblEl = ws.querySelector("#stx_friendly_quota_lbl");
      if (qLblEl) {
        qLblEl.textContent = est.awayQuotaSeats > 0
          ? `${est.effAwayPct}% (${saNum(est.awayQuotaSeats)} мест гостям)`
          : "0% (гостевого сектора нет)";
      }
      ws.querySelectorAll("[data-quota-preset]").forEach((b) => {
        const val = Number((b as HTMLElement).dataset.quotaPreset ?? -1);
        b.classList.toggle("on", Number(est.effAwayPct) === val);
      });

      ws.querySelectorAll("[data-price-preset]").forEach((b) => {
        const val = Number((b as HTMLElement).dataset.pricePreset || 0);
        b.classList.toggle("on", Number(est.price) === val);
      });
      ws.querySelectorAll("[data-show-budget-preset]").forEach((b) => {
        const val = Number((b as HTMLElement).dataset.showBudgetPreset ?? -1);
        b.classList.toggle("on", Number(draft.customShowBudgetRub) === val);
      });
      ws.querySelectorAll("[data-out-budget-preset]").forEach((b) => {
        const val = Number((b as HTMLElement).dataset.outBudgetPreset ?? -1);
        b.classList.toggle("on", Number(draft.customOutreachBudgetRub) === val);
      });

      const alertsEl = ws.querySelector("#stx_price_alerts");
      if (alertsEl) {
        alertsEl.innerHTML = `
          ${est.isGuaranteedDumpingLoss ? `
            <div class="stx-note warn">
              <b>Плановый минус:</b> даже при аншлаге максимальная выручка с разовых билетов (${saRub(est.maxPossibleGateAtSelloutRub)}) ниже обязательных расходов на матч и программу (${saRub(est.homeOutlayRub)}).
            </div>
          ` : ""}
          ${est.ratio >= 4.0 ? `
            <div class="stx-note caution">
              <b>Заградительная цена (в ${est.ratio.toFixed(1)}× выше рынка ${saRub(defAvgRub)}):</b> разовые билеты купят единицы${est.seasonPassHolders > 0 ? `, на трибуны придут в основном владельцы абонементов (${saNum(est.seasonPassHolders)} чел.)` : ""}.
            </div>
          ` : ""}
        `;
      }

      const motNoteEl = ws.querySelector("#stx_mot_status_txt");
      if (motNoteEl) {
        motNoteEl.innerHTML = est.motReady
          ? `<span style="color:#166534;font-weight:700">Программа готова</span>`
          : `<span style="color:#991b1b;font-weight:700">Опишите программу (от 18 симв.) и задайте бюджет от 150 000 ₽</span>`;
      }

      const bowlHost = ws.querySelector("#stx_bowl_host");
      if (bowlHost) {
        bowlHost.innerHTML = renderStadiumBowlSvg({
          capacity: est.capacity,
          homeQuotaSeats: est.homeQuotaSeats,
          awayQuotaSeats: est.awayQuotaSeats,
          seasonPassHolders: est.seasonPassHolders,
          awayBoughtSeats: est.awayBoughtSeats,
          isAwayRole: false,
        });
      }

      const ledgerRows = ws.querySelector("#stx_ledger_rows");
      if (ledgerRows) {
        ledgerRows.innerHTML = `
          <div class="stx-row"><span>Домашние трибуны (${100 - est.effAwayPct}%)</span><b class="stx-num">${saNum(est.homeQuotaSeats)} мест</b></div>
          <div class="stx-row"><span>Гостевая квота (${est.effAwayPct}%)</span><b class="stx-num">${est.awayQuotaSeats > 0 ? `${saNum(est.awayQuotaSeats)} мест` : "Без гостевого сектора"}</b></div>
          ${est.seasonPassHolders > 0 ? `<div class="stx-row"><span>Абонементы (билет 0 ₽)</span><b class="stx-num" style="color:#15803d">${est.seasonPassAttendees > 0 ? `~${saNum(est.seasonPassAttendees)} из ` : ""}${saNum(est.seasonPassHolders)} чел.</b></div>` : ""}
          <div class="stx-row"><span>Цена разового билета</span><b class="stx-num">${saRub(est.price)} <span class="muted small">(≈ ${priceEurText} €)</span></b></div>
          <div class="stx-row"><span>Базовая организация арены</span><b class="stx-num" style="color:#b91c1c">−${saRub(est.homeBaseOrgCostRub)}</b></div>
          <div class="stx-row"><span>Предматчевая программа${est.hasCustomShow ? " (авторская)" : ""}</span><b class="stx-num" style="${est.showCostRub > 0 ? "color:#b91c1c" : ""}">${est.showCostRub > 0 ? `−${saRub(est.showCostRub)}` : "0 ₽"}</b></div>
          <div class="stx-row"><span>Работа с аудиторией${est.hasCustomOut ? " (своя)" : ""}</span><b class="stx-num" style="${est.homeOutCost > 0 ? "color:#b91c1c" : ""}">${est.homeOutCost > 0 ? `−${saRub(est.homeOutCost)}` : "0 ₽"}</b></div>
          <div class="stx-row total">
            <b>Обязательные расходы</b>
            <b class="stx-num" style="color:#b91c1c">−${saRub(est.homeOutlayRub)} <span class="muted small">(${saEur(-est.homeOutlayEur)})</span></b>
          </div>
        `;
      }
    } else {
      const hostPrice = Number(selectedFx.plan?.homeTicketPriceRub || est.price);
      const discountRub = est.awayBoughtSeats > 0 ? Math.max(0, hostPrice - est.resalePrice) : 0;

      const awayOutHdr = ws.querySelector("#stx_away_out_hdr");
      if (awayOutHdr) awayOutHdr.textContent = `Бюджет выезда: ${saRub(est.awayOutCost)}`;
      const resaleLbl = ws.querySelector("#stx_away_resale_lbl");
      if (resaleLbl) {
        resaleLbl.textContent = `${saRub(draft.awayResalePriceRub)}${discountRub > 0 ? ` (скидка ${saRub(discountRub)})` : " (по номиналу)"}`;
      }

      ws.querySelectorAll("[data-resale-rub]").forEach((b) => {
        const val = Number((b as HTMLElement).dataset.resaleRub || 0);
        b.classList.toggle("on", Number(draft.awayResalePriceRub) === val);
      });
      ws.querySelectorAll("[data-away-budget-preset]").forEach((b) => {
        const val = Number((b as HTMLElement).dataset.awayBudgetPreset ?? -1);
        b.classList.toggle("on", Number(draft.customAwayBudgetRub) === val);
      });

      const bowlHost = ws.querySelector("#stx_bowl_host");
      if (bowlHost) {
        bowlHost.innerHTML = renderStadiumBowlSvg({
          capacity: est.capacity,
          homeQuotaSeats: est.homeQuotaSeats,
          awayQuotaSeats: est.awayQuotaSeats,
          seasonPassHolders: 0,
          awayBoughtSeats: est.awayBoughtSeats,
          isAwayRole: true,
        });
      }

      const ledgerRows = ws.querySelector("#stx_ledger_rows");
      if (ledgerRows) {
        ledgerRows.innerHTML = `
          <div class="stx-row"><span>Гостевая квота (${est.effAwayPct}%)</span><b class="stx-num">${est.awayQuotaSeats > 0 ? `${saNum(est.awayQuotaSeats)} мест` : "Не выделена (0)"}</b></div>
          <div class="stx-row"><span>Цена билета хозяев</span><b class="stx-num">${saRub(hostPrice)}</b></div>
          <div class="stx-row"><span>Выкуп клубом (${est.effBuyoutPct}%)</span><b class="stx-num">${saNum(est.awayBoughtSeats)} бил. (${saRub(est.awayBuyoutGrossRub)})</b></div>
          <div class="stx-row"><span>Цена своим болельщикам</span><b class="stx-num" style="color:#15803d">${est.awayBoughtSeats > 0 ? `${saRub(est.resalePrice)}${discountRub > 0 ? ` (−${saRub(discountRub)})` : ""}` : "по номиналу"}</b></div>
          <div class="stx-row"><span>Поддержка выезда${est.hasCustomAway ? " (своя)" : ""}</span><b class="stx-num" style="${est.awayOutCost > 0 ? "color:#b91c1c" : ""}">${est.awayOutCost > 0 ? `−${saRub(est.awayOutCost)}` : "0 ₽"}</b></div>
          <div class="stx-row total">
            <b>Макс. вложения до возврата</b>
            <b class="stx-num" style="color:${est.awayMaxOutlayRub > 0 ? "#b91c1c" : "var(--deep)"}">${est.awayMaxOutlayRub > 0 ? `−${saRub(est.awayMaxOutlayRub)}` : "0 ₽"} <span class="muted small">(${saEur(-est.awayMaxOutlayEur)})</span></b>
          </div>
        `;
      }
    }
  };

  const paintMatchdayView = (ws: HTMLElement) => {
    if (!upcoming.length) {
      ws.innerHTML = `<div class="panel"><div class="empty">Ближайших официальных матчей пока нет.</div></div>`;
      return;
    }

    const fxStripHtml = `
      <div class="stx-fx-rail">
        ${upcoming.map((u) => {
          const awayPct = u.forecast?.quotaRule?.effectiveAwayQuotaPct ?? 10;
          return `
            <button type="button" class="stx-fx-card ${u.fixtureId === SELECTED_CLUB_FID ? "on" : ""}" data-select-fx="${saEsc(u.fixtureId)}">
              <div class="stx-fx-top">
                <span style="color:${u.role === "home" ? "#166534" : "#1d4ed8"}">${u.role === "home" ? "ДОМА" : "ВЫЕЗД"} · ${saEsc(u.label)}</span>
                ${u.isMatchOfTheTour ? `<span style="color:#b45309">Матч тура</span>` : u.locked ? `<span class="muted">Закрыто</span>` : ""}
              </div>
              <div class="stx-fx-match">
                ${u.oppLogo ? `<img src="${saEsc(u.oppLogo)}" alt="" loading="lazy">` : ""}
                <span>${u.role === "home" ? `против ${saEsc(u.oppName)}` : `в гостях у ${saEsc(u.oppName)}`}</span>
              </div>
              <div class="stx-fx-meta">
                ${fmtD ? fmtD(u.realDate) : saEsc(u.realDate)} · ${saRub(u.plan.homeTicketPriceRub)} · квота ${awayPct}%
              </div>
            </button>
          `;
        }).join("")}
      </div>
    `;

    if (!selectedFx || !draft) {
      ws.innerHTML = fxStripHtml;
      return;
    }

    const est = computeClientKnownParams(hub, selectedFx, draft);
    const comp = String(selectedFx.comp || "rpl").toLowerCase();
    const lockDisabled = selectedFx.locked ? "disabled" : "";
    const qr = selectedFx.forecast?.quotaRule || {};

    let editorHtml = "";
    if (selectedFx.role === "home") {
      const defAvgRub = Number(est.defAnchor || hub?.catalog?.defaultTicketPriceRub || (comp === "rpl" ? 1400 : comp === "cup" ? 800 : 500));
      const priceEurText = (est.price / est.rubPerEur).toFixed(est.price < 500 ? 2 : 1).replace(/\.0$/, "");
      const presetPrices = [
        { lbl: `1 € (${est.rubPerEur} ₽)`, val: est.rubPerEur },
        { lbl: "500 ₽", val: 500 },
        { lbl: `Рынок (${saRub(defAvgRub)})`, val: defAvgRub },
        { lbl: "10 000 ₽", val: 10000 },
        { lbl: "50 000 ₽", val: 50000 },
      ];
      const quotaPresets = [
        { lbl: "0% Без гостей", val: 0 },
        { lbl: "5%", val: 5 },
        { lbl: "10%", val: 10 },
        { lbl: "15%", val: 15 },
        { lbl: "25%", val: 25 },
        { lbl: "50% Поровну", val: 50 },
      ];
      const showBudgetPresets = [
        { lbl: "0 ₽ (силами трибун)", val: 0 },
        { lbl: "250 000 ₽", val: 250_000 },
        { lbl: "750 000 ₽", val: 750_000 },
        { lbl: "2 000 000 ₽", val: 2_000_000 },
      ];
      const outBudgetPresets = [
        { lbl: "0 ₽ (инициатива)", val: 0 },
        { lbl: "100 000 ₽", val: 100_000 },
        { lbl: "350 000 ₽", val: 350_000 },
        { lbl: "800 000 ₽", val: 800_000 },
      ];
      const legacyShowItems = (draft.showActivities || [])
        .map((id: string) => (hub.catalog?.shows || []).find((x: any) => x.id === id))
        .filter(Boolean);
      const legacyOutItems = (draft.homeOutreach || [])
        .map((id: string) => (hub.catalog?.outreach || []).find((x: any) => x.id === id))
        .filter(Boolean);

      editorHtml = `
        ${selectedFx.isMatchOfTheTour ? `
          <div class="stx-mot-bar" style="margin-bottom:12px">
            <div style="min-width:0;flex:1">
              <div style="font-weight:700;font-size:13.5px;color:#92400e">
                Матч тура: ${saEsc(selectedFx.matchOfTheTourReason || "Центральная игра тура")}
                · <span id="stx_mot_status_txt"></span>
              </div>
              <div class="small" style="color:#78350f;margin-top:2px">
                Опишите собственный сценарий шоу на арене и задайте бюджет от 150 000 ₽ — или возьмите шаблон-подсказку и допишите от себя.
              </div>
            </div>
            ${!selectedFx.locked ? `<button type="button" class="btn sm" id="sa_btn_mot_pack" style="background:var(--deep);color:var(--yellow);white-space:nowrap;flex-shrink:0">Заполнить идею для «Матча тура»</button>` : ""}
          </div>
        ` : ""}

        <div class="stx-layout">
          <div class="stx-panel">
            <div class="stx-block">
              <div class="stx-block-hdr">
                <h3 class="stx-block-title">Билеты и гостевая квота</h3>
                <span class="stx-block-meta" id="stx_price_tier">${saEsc(est.priceLabel)}</span>
              </div>
              <div style="display:flex;gap:10px;align-items:flex-end;flex-wrap:wrap;margin-bottom:10px">
                <div style="flex:1;min-width:185px">
                  <label class="small muted" style="margin:0 0 4px">Быстрый ползунок (1 – 15 000 ₽)</label>
                  <input id="sa_home_price_range" type="range" min="1" max="15000" step="10" value="${Math.min(15000, Math.max(1, draft.homeTicketPriceRub))}" ${lockDisabled} style="padding:0;border:0;accent-color:var(--deep)">
                </div>
                <div style="width:124px">
                  <label class="small muted" style="margin:0 0 4px">Цена (₽)</label>
                  <input id="sa_home_price" type="number" min="1" max="100000" step="1" value="${draft.homeTicketPriceRub}" ${lockDisabled} class="stx-num" style="font-weight:700">
                </div>
                <div style="width:108px">
                  <label class="small muted" style="margin:0 0 4px">В € (${est.rubPerEur})</label>
                  <input id="sa_home_price_eur" type="number" min="0.01" max="952" step="0.5" value="${priceEurText}" ${lockDisabled} class="stx-num" style="font-weight:700">
                </div>
              </div>
              <div class="stx-presets" style="margin-bottom:8px">
                ${presetPrices.map((p) => `<button type="button" class="stx-preset ${Number(est.price) === p.val ? "on" : ""}" data-price-preset="${p.val}" ${lockDisabled}>${saEsc(p.lbl)}</button>`).join("")}
              </div>

              ${est.isFriendly ? `
                <div class="stx-budget-box" style="margin-top:10px">
                  <div class="row sp" style="gap:8px;flex-wrap:wrap">
                    <span style="font-weight:700;font-size:13px;color:var(--deep)">Гостевая квота (товарищеский матч)</span>
                    <b class="stx-num small" id="stx_friendly_quota_lbl" style="color:var(--deep)"></b>
                  </div>
                  <input id="sa_friendly_quota_range" type="range" min="0" max="50" step="1" value="${est.effAwayPct}" ${lockDisabled} style="padding:0;border:0;accent-color:var(--deep)">
                  <div class="stx-presets">
                    ${quotaPresets.map((q) => `<button type="button" class="stx-preset ${Number(est.effAwayPct) === q.val ? "on" : ""}" data-quota-preset="${q.val}" ${lockDisabled}>${saEsc(q.lbl)}</button>`).join("")}
                  </div>
                  <div class="small muted">В товарищеских матчах принимающий клуб сам решает, какую долю трибун выделить гостям — от 0% (только свои) до 50% (пополам).</div>
                </div>
              ` : `
                <div class="small muted">
                  Рыночный ориентир турнира: <b class="stx-num">${saRub(defAvgRub)}</b> · ${saEsc(qr.ruleLabel || (comp === "rpl" ? "РПЛ: квота гостей 7%" : "Кубок / ФНЛ: квота гостей 10%"))}
                </div>
              `}
              <div id="stx_price_alerts"></div>
            </div>

            <div class="stx-block">
              <div class="stx-block-hdr">
                <h3 class="stx-block-title">Предматчевая программа на арене</h3>
                <span class="stx-block-meta" id="stx_show_cost_hdr">Бюджет шоу: ${saRub(est.showCostRub)}</span>
              </div>
              <div class="small muted" style="margin-bottom:8px">
                Придумайте живую сцену до стартового свистка: музыка, свет, перфоманс сектора, гости, выход команды или особая клубная традиция. Если нужна отправная точка — нажмите на любую идею и перепишите её под свой клуб.
              </div>
              <div class="stx-sparks">
                ${HOME_SHOW_SPARKS.map((sp, i) => `<button type="button" class="stx-spark" data-home-show-spark="${i}" ${lockDisabled}>+ ${saEsc(sp.label)}</button>`).join("")}
              </div>
              <div class="stx-input-stack">
                <div>
                  <label class="small" style="margin:0 0 4px;font-weight:700" for="sa_custom_show_title">Тема или название вечера</label>
                  <input id="sa_custom_show_title" value="${saEsc(draft.customShowTitle)}" placeholder="Например: Вечер под огнями города / Дерби поколений" maxlength="90" ${lockDisabled}>
                </div>
                <div>
                  <label class="small" style="margin:0 0 4px;font-weight:700" for="sa_custom_show_text">Что именно будет происходить на чаше стадиона</label>
                  <textarea id="sa_custom_show_text" class="stx-textarea" rows="3" maxlength="450" placeholder="Опишите своими словами: что увидят трибуны и телезрители до свистка, кто выйдет на поле, какая атмосфера и детали…" ${lockDisabled}>${saEsc(draft.customShowText)}</textarea>
                </div>
                <div class="stx-budget-box">
                  <div class="stx-budget-row">
                    <div style="flex:1;min-width:175px">
                      <label class="small muted" style="margin:0 0 4px">Бюджет продакшена (0 – 5 000 000 ₽)</label>
                      <input id="sa_custom_show_budget_range" type="range" min="0" max="5000000" step="50000" value="${Math.min(5_000_000, Number(draft.customShowBudgetRub || 0))}" ${lockDisabled} style="padding:0;border:0;accent-color:var(--deep)">
                    </div>
                    <div style="width:145px">
                      <label class="small muted" style="margin:0 0 4px">Сумма (₽)</label>
                      <input id="sa_custom_show_budget" type="number" min="0" max="25000000" step="10000" value="${Number(draft.customShowBudgetRub || 0)}" ${lockDisabled} class="stx-num" style="font-weight:700">
                    </div>
                  </div>
                  <div class="stx-presets">
                    ${showBudgetPresets.map((p) => `<button type="button" class="stx-preset ${Number(draft.customShowBudgetRub) === p.val ? "on" : ""}" data-show-budget-preset="${p.val}" ${lockDisabled}>${saEsc(p.lbl)}</button>`).join("")}
                  </div>
                </div>
              </div>
              ${legacyShowItems.length ? `
                <div class="stx-legacy-tags">
                  ${legacyShowItems.map((it: any) => `<span class="stx-legacy-tag"><span>${saEsc(it.shortTitle)} (${saRub(it.costRub)})</span>${!selectedFx.locked ? `<button type="button" class="stx-legacy-x" data-rm-legacy-show="${saEsc(it.id)}" title="Убрать">×</button>` : ""}</span>`).join("")}
                </div>
              ` : ""}
            </div>

            <div class="stx-block">
              <div class="stx-block-hdr">
                <h3 class="stx-block-title">Работа с аудиторией на матч</h3>
                <span class="stx-block-meta" id="stx_home_out_hdr">Бюджет акций: ${saRub(est.homeOutCost)}</span>
              </div>
              <div class="small muted" style="margin-bottom:8px">
                Чем зацепите город и своих болельщиков перед этим матчем? Сервис на арене, фан-встреча, проход к трибунам или особый жест клуба.
              </div>
              <div class="stx-sparks">
                ${HOME_OUT_SPARKS.map((sp, i) => `<button type="button" class="stx-spark" data-home-out-spark="${i}" ${lockDisabled}>+ ${saEsc(sp.label)}</button>`).join("")}
              </div>
              <div class="stx-input-stack">
                <div>
                  <label class="small" style="margin:0 0 4px;font-weight:700" for="sa_custom_outreach_text">Ваша акция и подход к болельщикам</label>
                  <textarea id="sa_custom_outreach_text" class="stx-textarea" rows="3" maxlength="400" placeholder="Например: открываем фан-площадку у северной трибуны, игроки дубля раздают автографы, для семейных секторов — тёплый чай и конкурсы…" ${lockDisabled}>${saEsc(draft.customOutreachText)}</textarea>
                </div>
                <div>
                  <label class="small" style="margin:0 0 4px;font-weight:700" for="sa_home_appeal">Слоган / призыв клуба (афиша и эфир)</label>
                  <input id="sa_home_appeal" value="${saEsc(draft.homeAppealText)}" placeholder="Например: «Все на стадион! Нам нужен ваш голос с первой секунды!»" maxlength="160" ${lockDisabled}>
                </div>
                <div class="stx-budget-box">
                  <div class="stx-budget-row">
                    <div style="flex:1;min-width:175px">
                      <label class="small muted" style="margin:0 0 4px">Бюджет на аудиторию (0 – 2 000 000 ₽)</label>
                      <input id="sa_custom_out_budget_range" type="range" min="0" max="2000000" step="25000" value="${Math.min(2_000_000, Number(draft.customOutreachBudgetRub || 0))}" ${lockDisabled} style="padding:0;border:0;accent-color:var(--deep)">
                    </div>
                    <div style="width:145px">
                      <label class="small muted" style="margin:0 0 4px">Сумма (₽)</label>
                      <input id="sa_custom_out_budget" type="number" min="0" max="10000000" step="10000" value="${Number(draft.customOutreachBudgetRub || 0)}" ${lockDisabled} class="stx-num" style="font-weight:700">
                    </div>
                  </div>
                  <div class="stx-presets">
                    ${outBudgetPresets.map((p) => `<button type="button" class="stx-preset ${Number(draft.customOutreachBudgetRub) === p.val ? "on" : ""}" data-out-budget-preset="${p.val}" ${lockDisabled}>${saEsc(p.lbl)}</button>`).join("")}
                  </div>
                </div>
              </div>
              ${legacyOutItems.length ? `
                <div class="stx-legacy-tags">
                  ${legacyOutItems.map((it: any) => `<span class="stx-legacy-tag"><span>${saEsc(it.shortTitle)} (${it.costRub > 0 ? saRub(it.costRub) : "Бесплатно"})</span>${!selectedFx.locked ? `<button type="button" class="stx-legacy-x" data-rm-legacy-home-out="${saEsc(it.id)}" title="Убрать">×</button>` : ""}</span>`).join("")}
                </div>
              ` : ""}
            </div>

            <div class="stx-block">
              <div class="stx-block-hdr">
                <h3 class="stx-block-title">Продюсер арены и отклик трибун (ИИ)</h3>
                <button type="button" class="btn sm alt" id="sa_btn_creative_preview" ${lockDisabled} style="white-space:nowrap;flex-shrink:0">Оценить реакцию трибун (ИИ)</button>
              </div>
              <div id="stx_creative_preview_host">${renderAiPreviewCard(draft.creativePreviewHome, false)}</div>
            </div>
          </div>

          <div class="stx-ledger">
            <div class="stx-block-hdr" style="margin-bottom:6px">
              <h3 class="stx-block-title">Смета и сектора арены</h3>
              <span class="stx-block-meta">${saNum(est.capacity)} мест</span>
            </div>
            <div class="small muted" style="margin-bottom:10px">
              ${saEsc(selectedFx.stadiumName)} · ${saEsc(selectedFx.homeName)} — ${saEsc(selectedFx.awayName)}
            </div>
            <div class="stx-bowl-box" id="stx_bowl_host"></div>
            <div id="stx_ledger_rows"></div>
            ${draft.awayBuyoutPct > 0 && est.awayQuotaSeats > 0 ? `
              <div class="stx-note good" style="margin-top:10px">
                Гости выкупают <b>${draft.awayBuyoutPct}%</b> своей квоты (${saNum(est.awayBoughtSeats)} бил.) с перепродажей по <b>${saRub(draft.awayResalePriceRub)}</b>.
              </div>
            ` : ""}
            <div class="small muted" style="margin-top:10px;line-height:1.4">
              Итоговую явку и чистый сбор определит симуляция матча с учётом вашей программы, бюджета и цен. На Народный рейтинг влияют только будние акции в обществе.
            </div>
            <div style="margin-top:12px">
              ${selectedFx.locked
                ? `<div class="stx-note warn" style="margin-top:0;text-align:center;font-weight:700">${saEsc(selectedFx.lockReason || "Правки закрыты")}</div>`
                : `<button type="button" class="btn" id="sa_save_home" style="width:100%;padding:10px 14px">Сохранить план матча</button>`}
            </div>
          </div>
        </div>
      `;
    } else {
      const hostPrice = Number(selectedFx.plan?.homeTicketPriceRub || est.price);
      const buyoutPcts = [0, 25, 50, 75, 100];
      const awayClosedByHost = est.awayQuotaSeats <= 0;
      const awayBudgetPresets = [
        { lbl: "0 ₽ (силами фанатов)", val: 0 },
        { lbl: "100 000 ₽", val: 100_000 },
        { lbl: "300 000 ₽", val: 300_000 },
        { lbl: "700 000 ₽", val: 700_000 },
      ];
      const legacyAwayOutItems = (draft.awayOutreach || [])
        .map((id: string) => (hub.catalog?.outreach || []).find((x: any) => x.id === id))
        .filter(Boolean);

      editorHtml = `
        <div class="stx-layout">
          <div class="stx-panel">
            <div class="stx-block">
              <div class="stx-block-hdr">
                <h3 class="stx-block-title">Гостевая квота и выкуп билетов</h3>
                <span class="stx-block-meta">Номинал хозяев: ${saRub(hostPrice)}</span>
              </div>
              <div class="stx-note ${awayClosedByHost ? "warn" : ""}" style="margin-top:0;margin-bottom:12px">
                ${awayClosedByHost
                  ? `<b>Гостевой сектор закрыт (0%):</b> хозяева товарищеского матча решили не выделять отдельную выездную квоту. Выкуп гостевых билетов на эту игру недоступен.`
                  : `<b>${saEsc(qr.ruleLabel || "Гостевая квота")}:</b> ${saEsc(qr.ruleExplanation || "")} Вместимость сектора — <b class="stx-num">${saNum(est.awayQuotaSeats)}</b> мест (${est.effAwayPct}%).`}
              </div>
              ${!awayClosedByHost ? `
                <div class="small" style="font-weight:700;margin-bottom:6px">Доля выкупа гостевого сектора клубом</div>
                <div class="stx-presets" style="margin-bottom:12px">
                  ${buyoutPcts.map((pct) => `<button type="button" class="stx-preset ${Number(est.effBuyoutPct) === pct ? "on" : ""}" data-buyout-pct="${pct}" ${lockDisabled}>${pct}% квоты</button>`).join("")}
                </div>

                ${est.awayBoughtSeats > 0 ? `
                  <div class="stx-note good" style="margin-top:0">
                    <div class="row sp" style="margin-bottom:6px">
                      <span style="font-weight:700">Цена перепродажи своим фанатам</span>
                      <b class="stx-num" id="stx_away_resale_lbl"></b>
                    </div>
                    <input id="sa_away_resale" type="range" min="0" max="${hostPrice}" step="${hostPrice <= 200 ? 1 : 50}" value="${Math.min(hostPrice, Number(draft.awayResalePriceRub || 0))}" ${lockDisabled} style="padding:0;border:0;accent-color:var(--deep)">
                    <div class="stx-presets" style="margin-top:8px">
                      <button type="button" class="stx-preset ${draft.awayResalePriceRub === 0 ? "on" : ""}" data-resale-rub="0" ${lockDisabled}>0 ₽ (бесплатный выезд)</button>
                      <button type="button" class="stx-preset ${draft.awayResalePriceRub === Math.round(hostPrice * 0.5) ? "on" : ""}" data-resale-rub="${Math.round(hostPrice * 0.5)}" ${lockDisabled}>Полцены (${saRub(Math.round(hostPrice * 0.5))})</button>
                      <button type="button" class="stx-preset ${draft.awayResalePriceRub === hostPrice ? "on" : ""}" data-resale-rub="${hostPrice}" ${lockDisabled}>По номиналу (${saRub(hostPrice)})</button>
                    </div>
                  </div>
                ` : `<div class="small muted">Выберите долю выкупа выше, чтобы субсидировать билеты для своих выездных болельщиков.</div>`}
              ` : ""}
            </div>

            <div class="stx-block">
              <div class="stx-block-hdr">
                <h3 class="stx-block-title">Организация выезда и работа с сектором</h3>
                <span class="stx-block-meta" id="stx_away_out_hdr">Бюджет выезда: ${saRub(est.awayOutCost)}</span>
              </div>
              <div class="small muted" style="margin-bottom:8px">
                Опишите, как клуб помогает болельщикам в дороге и на гостевой трибуне, чтобы выезд запомнился.
              </div>
              <div class="stx-sparks">
                ${AWAY_FAN_SPARKS.map((sp, i) => `<button type="button" class="stx-spark" data-away-fan-spark="${i}" ${lockDisabled}>+ ${saEsc(sp.label)}</button>`).join("")}
              </div>
              <div class="stx-input-stack">
                <div>
                  <label class="small" style="margin:0 0 4px;font-weight:700" for="sa_custom_away_text">Идея организации выезда</label>
                  <textarea id="sa_custom_away_text" class="stx-textarea" rows="3" maxlength="400" placeholder="Например: организуем фан-автобусы с памятными шарфами и договоримся с хозяевами о барабанах и флагах…" ${lockDisabled}>${saEsc(draft.customAwayPlanText)}</textarea>
                </div>
                <div>
                  <label class="small" style="margin:0 0 4px;font-weight:700" for="sa_away_appeal">Призыв к выездному сектору</label>
                  <input id="sa_away_appeal" value="${saEsc(draft.awayAppealText)}" placeholder="Например: «Едем в гости! Клуб оплачивает половину билета!»" maxlength="160" ${lockDisabled}>
                </div>
                <div class="stx-budget-box">
                  <div class="stx-budget-row">
                    <div style="flex:1;min-width:175px">
                      <label class="small muted" style="margin:0 0 4px">Бюджет поддержки выезда (0 – 2 000 000 ₽)</label>
                      <input id="sa_custom_away_budget_range" type="range" min="0" max="2000000" step="25000" value="${Math.min(2_000_000, Number(draft.customAwayBudgetRub || 0))}" ${lockDisabled} style="padding:0;border:0;accent-color:var(--deep)">
                    </div>
                    <div style="width:145px">
                      <label class="small muted" style="margin:0 0 4px">Сумма (₽)</label>
                      <input id="sa_custom_away_budget" type="number" min="0" max="10000000" step="10000" value="${Number(draft.customAwayBudgetRub || 0)}" ${lockDisabled} class="stx-num" style="font-weight:700">
                    </div>
                  </div>
                  <div class="stx-presets">
                    ${awayBudgetPresets.map((p) => `<button type="button" class="stx-preset ${Number(draft.customAwayBudgetRub) === p.val ? "on" : ""}" data-away-budget-preset="${p.val}" ${lockDisabled}>${saEsc(p.lbl)}</button>`).join("")}
                  </div>
                </div>
              </div>
              ${legacyAwayOutItems.length ? `
                <div class="stx-legacy-tags">
                  ${legacyAwayOutItems.map((it: any) => `<span class="stx-legacy-tag"><span>${saEsc(it.shortTitle)} (${it.costRub > 0 ? saRub(it.costRub) : "Бесплатно"})</span>${!selectedFx.locked ? `<button type="button" class="stx-legacy-x" data-rm-legacy-away-out="${saEsc(it.id)}" title="Убрать">×</button>` : ""}</span>`).join("")}
                </div>
              ` : ""}
            </div>

            <div class="stx-block">
              <div class="stx-block-hdr">
                <h3 class="stx-block-title">Отклик выездного сектора (ИИ)</h3>
                <button type="button" class="btn sm alt" id="sa_btn_creative_preview_away" ${lockDisabled} style="white-space:nowrap;flex-shrink:0">Спросить отклик выезда (ИИ)</button>
              </div>
              <div id="stx_creative_preview_away_host">${renderAiPreviewCard(draft.creativePreviewAway, true)}</div>
            </div>
          </div>

          <div class="stx-ledger">
            <div class="stx-block-hdr" style="margin-bottom:6px">
              <h3 class="stx-block-title">Смета выездного сектора</h3>
              <span class="stx-block-meta">${saNum(est.capacity)} мест</span>
            </div>
            <div class="small muted" style="margin-bottom:10px">
              ${saEsc(selectedFx.stadiumName)} · ${saEsc(selectedFx.homeName)} — ${saEsc(selectedFx.awayName)}
            </div>
            <div class="stx-bowl-box" id="stx_bowl_host"></div>
            <div id="stx_ledger_rows"></div>
            <div class="small muted" style="margin-top:10px;line-height:1.4">
              Итоговое число выездных фанатов определит симуляция матча; выручка от перепродажи вернётся в казну.
            </div>
            <div style="margin-top:12px">
              ${selectedFx.locked
                ? `<div class="stx-note warn" style="margin-top:0;text-align:center;font-weight:700">${saEsc(selectedFx.lockReason || "Правки закрыты")}</div>`
                : `<button type="button" class="btn" id="sa_save_away" style="width:100%;padding:10px 14px">${awayClosedByHost ? "Сохранить план выезда" : "Подтвердить выездную квоту"}</button>`}
            </div>
          </div>
        </div>
      `;
    }

    ws.innerHTML = fxStripHtml + editorHtml;
    syncMatchdayDerived();

    ws.querySelectorAll("[data-select-fx]").forEach((btn) => {
      btn.addEventListener("click", () => {
        SELECTED_CLUB_FID = (btn as HTMLElement).dataset.selectFx || "";
        renderClubStadiumTab(container, clubData, onRefresh, SELECTED_CLUB_FID);
      });
    });

    if (selectedFx.role === "home") {
      const defAvgRub = Number(est.defAnchor || hub?.catalog?.defaultTicketPriceRub || 1000);
      const priceInp = ws.querySelector("#sa_home_price") as HTMLInputElement | null;
      const priceEurInp = ws.querySelector("#sa_home_price_eur") as HTMLInputElement | null;
      const priceRange = ws.querySelector("#sa_home_price_range") as HTMLInputElement | null;

      const setHomePrice = (rubVal: number, src: "rub" | "eur" | "range" | "preset") => {
        const clamped = Math.max(1, Math.min(100_000, Math.round(rubVal || defAvgRub)));
        draft.homeTicketPriceRub = clamped;
        if (priceInp && src !== "rub") priceInp.value = String(clamped);
        if (priceRange && src !== "range") priceRange.value = String(Math.min(15000, Math.max(1, clamped)));
        if (priceEurInp && src !== "eur") {
          priceEurInp.value = (clamped / est.rubPerEur).toFixed(clamped < 500 ? 2 : 1).replace(/\.0$/, "");
        }
        syncMatchdayDerived();
      };

      priceInp?.addEventListener("input", () => {
        const v = Number(priceInp.value);
        if (Number.isFinite(v) && v >= 1) setHomePrice(v, "rub");
      });
      priceInp?.addEventListener("change", () => setHomePrice(Number(priceInp.value || defAvgRub), "preset"));
      priceEurInp?.addEventListener("input", () => {
        const eur = Number(priceEurInp.value);
        if (Number.isFinite(eur) && eur > 0) setHomePrice(eur * est.rubPerEur, "eur");
      });
      priceEurInp?.addEventListener("change", () => {
        const eur = Math.max(0.01, Math.min(952, Number(priceEurInp.value || 1)));
        setHomePrice(eur * est.rubPerEur, "preset");
      });
      priceRange?.addEventListener("input", () => setHomePrice(Number(priceRange.value || defAvgRub), "range"));
      ws.querySelectorAll("[data-price-preset]").forEach((btn) => {
        btn.addEventListener("click", () => {
          setHomePrice(Number((btn as HTMLElement).dataset.pricePreset || defAvgRub), "preset");
        });
      });

      const quotaRange = ws.querySelector("#sa_friendly_quota_range") as HTMLInputElement | null;
      quotaRange?.addEventListener("input", () => {
        draft.homeQuotaChoicePct = Math.max(0, Math.min(50, Math.round(Number(quotaRange.value || 0))));
        syncMatchdayDerived();
      });
      ws.querySelectorAll("[data-quota-preset]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const v = Math.max(0, Math.min(50, Math.round(Number((btn as HTMLElement).dataset.quotaPreset ?? 10))));
          draft.homeQuotaChoicePct = v;
          if (quotaRange) quotaRange.value = String(v);
          syncMatchdayDerived();
        });
      });

      const showTitleInp = ws.querySelector("#sa_custom_show_title") as HTMLInputElement | null;
      const showTextInp = ws.querySelector("#sa_custom_show_text") as HTMLTextAreaElement | null;
      const showBudInp = ws.querySelector("#sa_custom_show_budget") as HTMLInputElement | null;
      const showBudRange = ws.querySelector("#sa_custom_show_budget_range") as HTMLInputElement | null;
      const setShowBudget = (val: number, src: "num" | "range" | "preset") => {
        const c = Math.max(0, Math.min(25_000_000, Math.round(val || 0)));
        draft.customShowBudgetRub = c;
        if (showBudInp && src !== "num") showBudInp.value = String(c);
        if (showBudRange && src !== "range") showBudRange.value = String(Math.min(5_000_000, c));
        syncMatchdayDerived();
      };
      showTitleInp?.addEventListener("input", () => {
        draft.customShowTitle = showTitleInp.value;
      });
      showTextInp?.addEventListener("input", () => {
        draft.customShowText = showTextInp.value;
        syncMatchdayDerived();
      });
      showBudInp?.addEventListener("input", () => {
        const v = Number(showBudInp.value);
        if (Number.isFinite(v) && v >= 0) setShowBudget(v, "num");
      });
      showBudInp?.addEventListener("change", () => setShowBudget(Number(showBudInp.value || 0), "preset"));
      showBudRange?.addEventListener("input", () => setShowBudget(Number(showBudRange.value || 0), "range"));
      ws.querySelectorAll("[data-show-budget-preset]").forEach((btn) => {
        btn.addEventListener("click", () => setShowBudget(Number((btn as HTMLElement).dataset.showBudgetPreset || 0), "preset"));
      });
      ws.querySelectorAll("[data-home-show-spark]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const sp = HOME_SHOW_SPARKS[Number((btn as HTMLElement).dataset.homeShowSpark || 0)];
          if (!sp) return;
          draft.customShowTitle = sp.title;
          draft.customShowText = sp.text;
          if (showTitleInp) showTitleInp.value = sp.title;
          if (showTextInp) showTextInp.value = sp.text;
          setShowBudget(sp.budgetRub, "preset");
        });
      });

      const outTextInp = ws.querySelector("#sa_custom_outreach_text") as HTMLTextAreaElement | null;
      const outAppealInp = ws.querySelector("#sa_home_appeal") as HTMLInputElement | null;
      const outBudInp = ws.querySelector("#sa_custom_out_budget") as HTMLInputElement | null;
      const outBudRange = ws.querySelector("#sa_custom_out_budget_range") as HTMLInputElement | null;
      const setOutBudget = (val: number, src: "num" | "range" | "preset") => {
        const c = Math.max(0, Math.min(10_000_000, Math.round(val || 0)));
        draft.customOutreachBudgetRub = c;
        if (outBudInp && src !== "num") outBudInp.value = String(c);
        if (outBudRange && src !== "range") outBudRange.value = String(Math.min(2_000_000, c));
        syncMatchdayDerived();
      };
      outTextInp?.addEventListener("input", () => {
        draft.customOutreachText = outTextInp.value;
        syncMatchdayDerived();
      });
      outAppealInp?.addEventListener("input", () => {
        draft.homeAppealText = outAppealInp.value;
      });
      outBudInp?.addEventListener("input", () => {
        const v = Number(outBudInp.value);
        if (Number.isFinite(v) && v >= 0) setOutBudget(v, "num");
      });
      outBudInp?.addEventListener("change", () => setOutBudget(Number(outBudInp.value || 0), "preset"));
      outBudRange?.addEventListener("input", () => setOutBudget(Number(outBudRange.value || 0), "range"));
      ws.querySelectorAll("[data-out-budget-preset]").forEach((btn) => {
        btn.addEventListener("click", () => setOutBudget(Number((btn as HTMLElement).dataset.outBudgetPreset || 0), "preset"));
      });
      ws.querySelectorAll("[data-home-out-spark]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const sp = HOME_OUT_SPARKS[Number((btn as HTMLElement).dataset.homeOutSpark || 0)];
          if (!sp) return;
          draft.customOutreachText = sp.text;
          draft.homeAppealText = sp.appeal;
          if (outTextInp) outTextInp.value = sp.text;
          if (outAppealInp) outAppealInp.value = sp.appeal;
          setOutBudget(sp.budgetRub, "preset");
        });
      });

      ws.querySelector("#sa_btn_mot_pack")?.addEventListener("click", () => {
        if (String(draft.customShowText || "").trim().length < 18) {
          draft.customShowTitle = "Главный вечер тура";
          draft.customShowText = "Живое световое и звуковое шоу перед выходом команд, поднятие большого полотна на центральной трибуне и приветствие легенд клуба у бровки.";
          if (showTitleInp) showTitleInp.value = draft.customShowTitle;
          if (showTextInp) showTextInp.value = draft.customShowText;
        }
        if (Number(draft.customShowBudgetRub || 0) < 150_000) {
          setShowBudget(750_000, "preset");
        }
        if (!draft.homeAppealText) {
          draft.homeAppealText = "Центральный матч тура — заполним чашу до отказа!";
          if (outAppealInp) outAppealInp.value = draft.homeAppealText;
        }
        syncMatchdayDerived();
      });

      ws.querySelectorAll("[data-rm-legacy-show]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const id = (btn as HTMLElement).dataset.rmLegacyShow!;
          draft.showActivities = draft.showActivities.filter((x: string) => x !== id);
          paintMatchdayView(ws);
        });
      });
      ws.querySelectorAll("[data-rm-legacy-home-out]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const id = (btn as HTMLElement).dataset.rmLegacyHomeOut!;
          draft.homeOutreach = draft.homeOutreach.filter((x: string) => x !== id);
          paintMatchdayView(ws);
        });
      });

      const aiPrevBtn = ws.querySelector("#sa_btn_creative_preview") as HTMLButtonElement | null;
      aiPrevBtn?.addEventListener("click", async () => {
        const hasShow = String(draft.customShowText || "").trim().length >= 8;
        const hasOut = String(draft.customOutreachText || "").trim().length >= 8;
        const hasAppeal = String(draft.homeAppealText || "").trim().length >= 6;
        if (!hasShow && !hasOut && !hasAppeal && !(draft.showActivities || []).length && !(draft.homeOutreach || []).length) {
          if (toast) toast("Сначала опишите задумку шоу, акцию для болельщиков или призыв клуба", "err");
          return;
        }
        const origText = aiPrevBtn.textContent || "";
        aiPrevBtn.disabled = true;
        aiPrevBtn.textContent = "Трибуны оценивают задумку…";
        try {
          const res = await api("/club/stadium/creative-preview", {
            teamId: tid,
            fixtureId: selectedFx.fixtureId,
            homeTicketPriceRub: draft.homeTicketPriceRub,
            homeQuotaChoicePct: draft.homeQuotaChoicePct,
            customShowTitle: draft.customShowTitle,
            customShowText: draft.customShowText,
            customShowBudgetRub: draft.customShowBudgetRub,
            customOutreachText: draft.customOutreachText,
            customOutreachBudgetRub: draft.customOutreachBudgetRub,
            homeAppealText: draft.homeAppealText,
          });
          if (res?.preview) {
            draft.creativePreviewHome = res.preview;
            selectedFx.plan.creativePreviewHome = res.preview;
            const host = ws.querySelector("#stx_creative_preview_host");
            if (host) host.innerHTML = renderAiPreviewCard(res.preview, false);
          }
        } catch (err: any) {
          if (toast) toast(err?.message || "Не удалось получить оценку ИИ", "err");
        } finally {
          if (aiPrevBtn.isConnected) {
            aiPrevBtn.disabled = !!selectedFx.locked;
            aiPrevBtn.textContent = origText;
          }
        }
      });

      ws.querySelector("#sa_save_home")?.addEventListener("click", async () => {
        const res = await act(
          () =>
            api("/club/stadium/plan", {
              teamId: tid,
              fixtureId: selectedFx.fixtureId,
              homeTicketPriceRub: draft.homeTicketPriceRub,
              homeQuotaChoicePct: draft.homeQuotaChoicePct,
              showActivities: draft.showActivities,
              starArtistName: draft.starArtistName,
              bannerText: draft.bannerText,
              customShowTitle: draft.customShowTitle,
              customShowText: draft.customShowText,
              customShowBudgetRub: draft.customShowBudgetRub,
              homeOutreach: draft.homeOutreach,
              homeAppealText: draft.homeAppealText,
              customOutreachText: draft.customOutreachText,
              customOutreachBudgetRub: draft.customOutreachBudgetRub,
            }),
          "План матча, билеты и программа арены сохранены!"
        );
        if (res?.hub) {
          clubData.stadiumMatchday = res.hub;
          clubData.fanRating = res.hub.fanRating;
          onRefresh();
        }
      });
    } else {
      ws.querySelectorAll("[data-buyout-pct]").forEach((btn) => {
        btn.addEventListener("click", () => {
          draft.awayBuyoutPct = Number((btn as HTMLElement).dataset.buyoutPct || 0);
          paintMatchdayView(ws);
        });
      });
      const resaleSlider = ws.querySelector("#sa_away_resale") as HTMLInputElement | null;
      resaleSlider?.addEventListener("input", (ev: any) => {
        draft.awayResalePriceRub = Number(ev.target.value || 0);
        syncMatchdayDerived();
      });
      ws.querySelectorAll("[data-resale-rub]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const val = Number((btn as HTMLElement).dataset.resaleRub || 0);
          draft.awayResalePriceRub = val;
          if (resaleSlider) resaleSlider.value = String(val);
          syncMatchdayDerived();
        });
      });

      const awayTextInp = ws.querySelector("#sa_custom_away_text") as HTMLTextAreaElement | null;
      const awayAppealInp = ws.querySelector("#sa_away_appeal") as HTMLInputElement | null;
      const awayBudInp = ws.querySelector("#sa_custom_away_budget") as HTMLInputElement | null;
      const awayBudRange = ws.querySelector("#sa_custom_away_budget_range") as HTMLInputElement | null;
      const setAwayBudget = (val: number, src: "num" | "range" | "preset") => {
        const c = Math.max(0, Math.min(10_000_000, Math.round(val || 0)));
        draft.customAwayBudgetRub = c;
        if (awayBudInp && src !== "num") awayBudInp.value = String(c);
        if (awayBudRange && src !== "range") awayBudRange.value = String(Math.min(2_000_000, c));
        syncMatchdayDerived();
      };
      awayTextInp?.addEventListener("input", () => {
        draft.customAwayPlanText = awayTextInp.value;
        syncMatchdayDerived();
      });
      awayAppealInp?.addEventListener("input", () => {
        draft.awayAppealText = awayAppealInp.value;
      });
      awayBudInp?.addEventListener("input", () => {
        const v = Number(awayBudInp.value);
        if (Number.isFinite(v) && v >= 0) setAwayBudget(v, "num");
      });
      awayBudInp?.addEventListener("change", () => setAwayBudget(Number(awayBudInp.value || 0), "preset"));
      awayBudRange?.addEventListener("input", () => setAwayBudget(Number(awayBudRange.value || 0), "range"));
      ws.querySelectorAll("[data-away-budget-preset]").forEach((btn) => {
        btn.addEventListener("click", () => setAwayBudget(Number((btn as HTMLElement).dataset.awayBudgetPreset || 0), "preset"));
      });
      ws.querySelectorAll("[data-away-fan-spark]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const sp = AWAY_FAN_SPARKS[Number((btn as HTMLElement).dataset.awayFanSpark || 0)];
          if (!sp) return;
          draft.customAwayPlanText = sp.text;
          draft.awayAppealText = sp.appeal;
          if (awayTextInp) awayTextInp.value = sp.text;
          if (awayAppealInp) awayAppealInp.value = sp.appeal;
          setAwayBudget(sp.budgetRub, "preset");
        });
      });

      ws.querySelectorAll("[data-rm-legacy-away-out]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const id = (btn as HTMLElement).dataset.rmLegacyAwayOut!;
          draft.awayOutreach = draft.awayOutreach.filter((x: string) => x !== id);
          paintMatchdayView(ws);
        });
      });

      const aiAwayBtn = ws.querySelector("#sa_btn_creative_preview_away") as HTMLButtonElement | null;
      aiAwayBtn?.addEventListener("click", async () => {
        const hasPlan = String(draft.customAwayPlanText || "").trim().length >= 8;
        const hasAppeal = String(draft.awayAppealText || "").trim().length >= 6;
        if (!hasPlan && !hasAppeal && !(draft.awayOutreach || []).length) {
          if (toast) toast("Опишите план выезда или призыв к своим болельщикам", "err");
          return;
        }
        const origText = aiAwayBtn.textContent || "";
        aiAwayBtn.disabled = true;
        aiAwayBtn.textContent = "Сектор оценивает план…";
        try {
          const res = await api("/club/stadium/creative-preview", {
            teamId: tid,
            fixtureId: selectedFx.fixtureId,
            awayBuyoutPct: draft.awayBuyoutPct,
            awayResalePriceRub: draft.awayResalePriceRub,
            customAwayPlanText: draft.customAwayPlanText,
            customAwayBudgetRub: draft.customAwayBudgetRub,
            awayAppealText: draft.awayAppealText,
          });
          if (res?.preview) {
            draft.creativePreviewAway = res.preview;
            selectedFx.plan.creativePreviewAway = res.preview;
            const host = ws.querySelector("#stx_creative_preview_away_host");
            if (host) host.innerHTML = renderAiPreviewCard(res.preview, true);
          }
        } catch (err: any) {
          if (toast) toast(err?.message || "Не удалось получить оценку ИИ", "err");
        } finally {
          if (aiAwayBtn.isConnected) {
            aiAwayBtn.disabled = !!selectedFx.locked;
            aiAwayBtn.textContent = origText;
          }
        }
      });

      ws.querySelector("#sa_save_away")?.addEventListener("click", async () => {
        const res = await act(
          () =>
            api("/club/stadium/away-tickets", {
              teamId: tid,
              fixtureId: selectedFx.fixtureId,
              awayBuyoutPct: draft.awayBuyoutPct,
              awayResalePriceRub: draft.awayResalePriceRub,
              awayOutreach: draft.awayOutreach,
              awayAppealText: draft.awayAppealText,
              customAwayPlanText: draft.customAwayPlanText,
              customAwayBudgetRub: draft.customAwayBudgetRub,
            }),
          est.awayQuotaSeats <= 0 ? "План выезда сохранён!" : "Выкуп гостевых билетов и план выезда сохранены!"
        );
        if (res?.hub) {
          clubData.stadiumMatchday = res.hub;
          clubData.fanRating = res.hub.fanRating;
          onRefresh();
        }
      });
    }
  };

  const paintSeasonView = (ws: HTMLElement) => {
    if (!stState) {
      ws.innerHTML = `<div class="panel"><div class="empty">Абонементная программа для этого клуба недоступна.</div></div>`;
      return;
    }
    const rubPerEurSt = Number(hub?.rubPerEur || 105);

    if (stState.launched && stState.campaign) {
      const c = stState.campaign;
      const isPending =
        stState.status === "pending" ||
        c.status === "pending" ||
        (!c.evaluatedAt && Number(c.soldCount || 0) <= 0 && c.status !== "evaluated");
      const perMatchRub = c.homeLeagueMatchesCount > 0 ? Math.round(c.priceRub / c.homeLeagueMatchesCount) : c.priceRub;

      if (isPending) {
        ws.innerHTML = `
          <div class="stx-panel">
            <div class="stx-block-hdr">
              <h3 class="stx-block-title">Сезонные абонементы · ${saEsc(c.season)}</h3>
              <span class="stx-block-meta" style="color:#92400e;font-weight:700">Заявка на проверке админа · 1 раз за сезон</span>
            </div>
            <div class="stx-kv-grid">
              <div>
                <div class="stx-kv-lbl">Заявленная цена</div>
                <div class="stx-kv-val">${saRub(c.priceRub)}</div>
                <div class="stx-kv-sub">≈ ${saRub(perMatchRub)} / матч</div>
              </div>
              <div>
                <div class="stx-kv-lbl">Выделенная квота</div>
                <div class="stx-kv-val">${c.quotaPct}%</div>
                <div class="stx-kv-sub">${saNum(c.maxQuotaSeats)} мест</div>
              </div>
              <div>
                <div class="stx-kv-lbl">Игры по абонементу</div>
                <div class="stx-kv-val" style="font-size:15px">${c.homeLeagueMatchesCount} игр лиги${c.includeCup ? " + Кубок" : ""}</div>
                <div class="stx-kv-sub">Разовый билет 0 ₽ · явка 88–95%</div>
              </div>
              <div>
                <div class="stx-kv-lbl">Подсчёт продаж</div>
                <div class="stx-kv-val" style="font-size:15px;color:#b45309">Перед 1-м туром</div>
                <div class="stx-kv-sub">ИИ оценит спрос болельщиков</div>
              </div>
            </div>
            <div class="stx-note caution" style="margin-top:0">
              ${saEsc(c.demandSummary || "Заявка принята. Перед 1-м туром администратор проверит абонементы, и система сразу рассчитает число покупателей на весь сезон и зачислит выручку в бюджет клуба.")}
            </div>
          </div>
        `;
        return;
      }

      const fillPct = c.maxQuotaSeats > 0 ? Math.round((c.soldCount / c.maxQuotaSeats) * 100) : 0;
      ws.innerHTML = `
        <div class="stx-panel">
          <div class="stx-block-hdr">
            <h3 class="stx-block-title">Сезонные абонементы · ${saEsc(c.season)}${c.evalSource === "ai" ? " · оценка ИИ" : ""}</h3>
            <span class="stx-block-meta" style="color:#15803d;font-weight:700">+${saRub(c.grossRevenueRub)} (${saEur(c.grossRevenueEur)})</span>
          </div>
          <div class="stx-kv-grid">
            <div>
              <div class="stx-kv-lbl">Купили абонемент</div>
              <div class="stx-kv-val">${saNum(c.soldCount)} <span class="small muted">/ ${saNum(c.maxQuotaSeats)}</span></div>
              <div class="stx-kv-sub">${fillPct}% выделенной квоты</div>
            </div>
            <div>
              <div class="stx-kv-lbl">Цена абонемента</div>
              <div class="stx-kv-val">${saRub(c.priceRub)}</div>
              <div class="stx-kv-sub">≈ ${saRub(perMatchRub)} / матч</div>
            </div>
            <div>
              <div class="stx-kv-lbl">Посещение и вход</div>
              <div class="stx-kv-val" style="font-size:15px;color:#15803d">88–95% · 0 ₽</div>
              <div class="stx-kv-sub">${c.homeLeagueMatchesCount} игр лиги${c.includeCup ? " + Кубок" : ""}</div>
            </div>
            <div>
              <div class="stx-kv-lbl">Квота трибун</div>
              <div class="stx-kv-val">${c.quotaPct}%</div>
              <div class="stx-kv-sub">домашних мест</div>
            </div>
          </div>
          <div class="stx-note good" style="margin-top:0">
            <div>${saEsc(c.demandSummary)}</div>
            ${c.audienceNote ? `<div style="margin-top:4px;font-weight:600">${saEsc(c.audienceNote)}</div>` : ""}
            <div class="small" style="margin-top:4px;opacity:.88">Число владельцев зафиксировано на весь сезон. На домашние матчи приходят 88–95% владельцев карт без покупки разового билета.</div>
          </div>
        </div>
      `;
      return;
    }

    if (stState.rplWindowClosed) {
      ws.innerHTML = `
        <div class="stx-panel">
          <div class="stx-block-hdr">
            <h3 class="stx-block-title" style="color:#991b1b">Сезонные абонементы · ${saEsc(stState.season)}</h3>
            <span class="stx-block-meta" style="color:#991b1b;font-weight:700">Окно настройки закрыто</span>
          </div>
          <div class="stx-note warn" style="margin-top:0">
            ${saEsc(stState.rplWindowReason || "Настройка сезонного абонемента доступна 1 раз за сезон и строго до первого матча РПЛ.")}
            В следующем сезоне продажа абонементов вновь откроется до старта 1-го тура.
          </div>
        </div>
      `;
      return;
    }

    const homeMatchCnt = Math.max(1, Number(stState.remainingHomeLeagueMatches || stState.totalHomeLeagueMatches || 15));
    const fairPassAnchor = Number(stState.fairPassAnchorRub || 15000);
    const firstRplInfo = stState.firstRplMatchLabel
      ? `Первый матч РПЛ: ${saEsc(stState.firstRplMatchLabel)}${stState.firstRplMatchDate ? ` (${formatDateRuShort(stState.firstRplMatchDate)}${stState.firstRplMatchTime ? ` ${saEsc(stState.firstRplMatchTime)}` : ""})` : ""}`
      : "До старта 1-го тура РПЛ";
    const stEurText = (ST_DRAFT.priceRub / rubPerEurSt).toFixed(ST_DRAFT.priceRub < 500 ? 2 : 1).replace(/\.0$/, "");
    const maxQuotaSeats = Math.max(10, Math.round(Number(stState.homeQuotaSeats || 1000) * (ST_DRAFT.quotaPct / 100)));

    ws.innerHTML = `
      <div class="stx-layout">
        <div class="stx-panel">
          <div class="stx-block-hdr">
            <h3 class="stx-block-title">Настройка абонементов на сезон ${saEsc(stState.season)}</h3>
            <span class="stx-block-meta">Ориентир: ${saRub(fairPassAnchor)}</span>
          </div>
          <div class="stx-note" style="margin-top:0;margin-bottom:14px">
            Подать программу можно <b>1 раз за сезон</b> строго до старта РПЛ (${firstRplInfo}). После проверки администратором ИИ сразу рассчитает продажи и зачислит выручку в бюджет клуба.
          </div>

          <div style="display:flex;gap:10px;align-items:flex-end;flex-wrap:wrap;margin-bottom:10px">
            <div style="width:140px">
              <label class="small muted" style="margin:0 0 4px">Цена (₽)</label>
              <input id="st_price_rub" type="number" min="1" max="500000" step="50" value="${ST_DRAFT.priceRub}" class="stx-num" style="font-weight:700">
            </div>
            <div style="width:115px">
              <label class="small muted" style="margin:0 0 4px">В € (${rubPerEurSt})</label>
              <input id="st_price_eur" type="number" min="0.01" max="4760" step="1" value="${stEurText}" class="stx-num" style="font-weight:700">
            </div>
            <div style="flex:1;min-width:170px">
              <div class="row sp small muted" style="margin-bottom:4px">
                <span>Квота трибун</span>
                <b id="st_quota_lbl" class="stx-num">${ST_DRAFT.quotaPct}% (${saNum(maxQuotaSeats)} мест)</b>
              </div>
              <input id="st_quota_pct" type="range" min="5" max="${stState.maxAllowedQuotaPct || 55}" step="1" value="${ST_DRAFT.quotaPct}" style="padding:0;border:0;accent-color:var(--deep)">
            </div>
          </div>

          <div class="stx-presets" style="margin-bottom:12px">
            <button type="button" class="stx-preset" data-st-preset="${rubPerEurSt}">1 € (${rubPerEurSt} ₽)</button>
            <button type="button" class="stx-preset" data-st-preset="${Math.round(fairPassAnchor * 0.7 / 100) * 100}">Скидка 30%</button>
            <button type="button" class="stx-preset" data-st-preset="${fairPassAnchor}">Рыночная (${saRub(fairPassAnchor)})</button>
            <button type="button" class="stx-preset" data-st-preset="${fairPassAnchor * 3}">Премиум ×3</button>
            <button type="button" class="stx-preset" data-st-preset="150000">150 000 ₽</button>
          </div>

          <label style="display:inline-flex;align-items:center;gap:8px;font-size:13px;cursor:pointer;margin:0">
            <input type="checkbox" id="st_include_cup" ${ST_DRAFT.includeCup ? "checked" : ""} style="width:auto;accent-color:var(--deep)">
            <span>Включить в абонемент домашние матчи Кубка России (повышает спрос)</span>
          </label>
        </div>

        <div class="stx-ledger">
          <div class="stx-block-hdr" style="margin-bottom:8px">
            <h3 class="stx-block-title">Сводка по абонементам</h3>
          </div>
          <div id="stx_st_preview"></div>
          <button type="button" class="btn" id="st_launch_btn" style="width:100%;margin-top:12px;padding:10px 14px">Подать заявку на сезон</button>
        </div>
      </div>
    `;

    const syncSeasonDerived = () => {
      const seats = Math.max(10, Math.round(Number(stState.homeQuotaSeats || 1000) * (ST_DRAFT.quotaPct / 100)));
      const qLbl = ws.querySelector("#st_quota_lbl");
      if (qLbl) qLbl.textContent = `${ST_DRAFT.quotaPct}% (${saNum(seats)} мест)`;

      ws.querySelectorAll("[data-st-preset]").forEach((b) => {
        const val = Number((b as HTMLElement).dataset.stPreset || 0);
        b.classList.toggle("on", Number(ST_DRAFT.priceRub) === val);
      });

      const perMatchEqRub = Math.round(ST_DRAFT.priceRub / homeMatchCnt);
      const stRatio = ST_DRAFT.priceRub / Math.max(200, fairPassAnchor);
      const prevEl = ws.querySelector("#stx_st_preview");
      if (prevEl) {
        prevEl.innerHTML = `
          <div class="stx-row"><span>Домашних игр лиги</span><b class="stx-num">${homeMatchCnt}</b></div>
          <div class="stx-row"><span>Кубок России включён</span><b>${ST_DRAFT.includeCup ? "Да" : "Нет"}</b></div>
          <div class="stx-row"><span>Выделено мест (${ST_DRAFT.quotaPct}%)</span><b class="stx-num">${saNum(seats)} мест</b></div>
          <div class="stx-row"><span>Эквивалент 1 матча</span><b class="stx-num">${saRub(perMatchEqRub)}</b></div>
          <div class="stx-row"><span>Билет для владельца на арену</span><b style="color:#15803d">Бесплатно (0 ₽)</b></div>
          <div class="stx-row"><span>Базовая организация 1 игры</span><b class="stx-num" style="color:#b91c1c">−${saRub(stState.baseOrgPerMatchRub)}</b></div>
          ${stRatio <= 0.16
            ? `<div class="stx-note warn">По символической цене квоту раскупят, но выручка не покроет расходы на организацию матчей.</div>`
            : stRatio >= 4.0
              ? `<div class="stx-note caution">Цена существенно выше рынка — спрос будет минимальным.</div>`
              : `<div class="small muted" style="margin-top:8px">После проверки перед 1-м туром система сразу зачислит выручку от проданных карт.</div>`}
        `;
      }
    };
    syncSeasonDerived();

    const pRubInp = ws.querySelector("#st_price_rub") as HTMLInputElement | null;
    const pEurInp = ws.querySelector("#st_price_eur") as HTMLInputElement | null;
    const setStPrice = (rub: number, src: "rub" | "eur" | "preset") => {
      const clamped = Math.max(1, Math.min(500_000, Math.round(rub || fairPassAnchor)));
      ST_DRAFT.priceRub = clamped;
      if (pRubInp && src !== "rub") pRubInp.value = String(clamped);
      if (pEurInp && src !== "eur") pEurInp.value = (clamped / rubPerEurSt).toFixed(clamped < 500 ? 2 : 1).replace(/\.0$/, "");
      syncSeasonDerived();
    };
    pRubInp?.addEventListener("input", () => {
      const v = Number(pRubInp.value);
      if (Number.isFinite(v) && v >= 1) setStPrice(v, "rub");
    });
    pRubInp?.addEventListener("change", () => setStPrice(Number(pRubInp.value || fairPassAnchor), "preset"));
    pEurInp?.addEventListener("input", () => {
      const eur = Number(pEurInp.value);
      if (Number.isFinite(eur) && eur > 0) setStPrice(eur * rubPerEurSt, "eur");
    });
    pEurInp?.addEventListener("change", () => setStPrice(Math.max(0.01, Number(pEurInp.value || 1)) * rubPerEurSt, "preset"));

    ws.querySelector("#st_quota_pct")?.addEventListener("input", (ev: any) => {
      ST_DRAFT.quotaPct = Math.max(5, Math.min(stState.maxAllowedQuotaPct || 55, Math.round(Number(ev.target.value || 25))));
      syncSeasonDerived();
    });
    ws.querySelector("#st_include_cup")?.addEventListener("change", (ev: any) => {
      ST_DRAFT.includeCup = !!ev.target.checked;
      syncSeasonDerived();
    });
    ws.querySelectorAll("[data-st-preset]").forEach((btn) => {
      btn.addEventListener("click", () => {
        setStPrice(Number((btn as HTMLElement).dataset.stPreset || fairPassAnchor), "preset");
      });
    });

    const launchBtn = ws.querySelector("#st_launch_btn") as HTMLButtonElement | null;
    launchBtn?.addEventListener("click", async () => {
      if (launchBtn.disabled) return;
      const origText = launchBtn.textContent || "";
      launchBtn.disabled = true;
      launchBtn.textContent = "Отправка заявки на сезон…";
      try {
        const res = await act(
          () =>
            api("/club/stadium/season-tickets", {
              teamId: tid,
              priceRub: ST_DRAFT.priceRub,
              quotaPct: ST_DRAFT.quotaPct,
              includeCup: ST_DRAFT.includeCup,
            }),
          "Заявка на абонементы подана! Перед 1-м туром админ проверит заявки, и ИИ посчитает продажи."
        );
        if (res?.hub) {
          clubData.stadiumMatchday = res.hub;
          clubData.fanRating = res.hub.fanRating;
          onRefresh();
        }
      } finally {
        if (launchBtn.isConnected) {
          launchBtn.disabled = false;
          launchBtn.textContent = origText;
        }
      }
    });
  };

  const paintHistoryView = (ws: HTMLElement) => {
    if (!recentSettled.length) {
      ws.innerHTML = `<div class="panel"><div class="empty">Завершённых матчей со статистикой посещаемости пока нет.</div></div>`;
      return;
    }

    const totalGateGross = homeSettled.reduce((s, r) => s + Number(r.attendance?.homeGateRevenueRub || 0), 0);
    const maxAttMatch = recentSettled.reduce((best: any, cur: any) => {
      const cTot = Number(cur.attendance?.total || 0);
      const bTot = Number(best?.attendance?.total || 0);
      return cTot > bTot ? cur : best;
    }, null);

    ws.innerHTML = `
      <div class="stx-panel">
        <div class="stx-block-hdr">
          <h3 class="stx-block-title">Отчёты по посещаемости и сборам (${recentSettled.length})</h3>
          <span class="stx-block-meta">${homeSettled.length ? `Домашних игр: ${homeSettled.length}` : "Последние матчи"}</span>
        </div>

        <div class="stx-kv-grid" style="margin-top:4px">
          <div>
            <div class="stx-kv-lbl">Средняя явка</div>
            <div class="stx-kv-val">${avgAtt > 0 ? saNum(avgAtt) : "—"}</div>
            <div class="stx-kv-sub">${avgFill > 0 ? `${avgFill}% заполнения` : "нет данных"}</div>
          </div>
          <div>
            <div class="stx-kv-lbl">Лучшая явка</div>
            <div class="stx-kv-val">${maxAttMatch ? saNum(maxAttMatch.attendance?.total) : "—"}</div>
            <div class="stx-kv-sub">${maxAttMatch ? `${saEsc(maxAttMatch.homeName)} — ${saEsc(maxAttMatch.awayName)}` : ""}</div>
          </div>
          <div>
            <div class="stx-kv-lbl">Валовые сборы дома</div>
            <div class="stx-kv-val">${homeSettled.length ? saRub(totalGateGross) : "—"}</div>
            <div class="stx-kv-sub">разовые билеты</div>
          </div>
          <div>
            <div class="stx-kv-lbl">Чистый баланс дома</div>
            <div class="stx-kv-val" style="color:${homeSettled.length ? (totalHomeNetRub < 0 ? "#b91c1c" : "#15803d") : "var(--deep)"}">${homeSettled.length ? saRub(totalHomeNetRub) : "—"}</div>
            <div class="stx-kv-sub">после орг. и шоу</div>
          </div>
        </div>

        <div class="wrap">
          <table>
            <thead>
              <tr>
                <th class="l">Матч</th>
                <th>Счёт</th>
                <th>Посещаемость</th>
                <th>Билет</th>
                <th>Сборы / Чистыми</th>
                <th class="l">Программа на арене</th>
              </tr>
            </thead>
            <tbody>
              ${recentSettled.map((r) => {
                const att = r.attendance || {};
                const pct = Math.max(0, Math.min(100, Number(att.pct || 0)));
                const netEur = Number(att.homeNetEur ?? 0);
                return `
                  <tr>
                    <td class="l">
                      <a href="#/match/${saEsc(r.fixtureId)}"><b>${saEsc(r.homeName)} — ${saEsc(r.awayName)}</b></a>
                      <div class="small muted">${saEsc(r.compName)}${r.date ? ` · ${fmtD ? fmtD(r.date) : saEsc(r.date)}` : ""}</div>
                    </td>
                    <td class="stx-num"><b>${saEsc(r.score)}</b></td>
                    <td class="stx-num">
                      <div class="stx-fill-wrap">
                        <span><b>${saNum(att.total)}</b> <span class="muted small">/ ${saNum(att.capacity)} (${pct}%)</span></span>
                        <span class="stx-fill-track"><span class="stx-fill-bar" style="width:${pct}%"></span></span>
                      </div>
                      ${Number(att.seasonPassAttendees || 0) > 0 ? `<div class="small muted">абонементы: ${saNum(att.seasonPassAttendees)}</div>` : ""}
                    </td>
                    <td class="stx-num">${saRub(att.ticketPriceRub)}</td>
                    <td class="stx-num">
                      ${r.isHome && att.homeNetRub != null
                        ? `<b style="color:${Number(att.homeNetRub) < 0 ? "#b91c1c" : "#15803d"}">${saRub(att.homeNetRub)}</b><div class="small muted">${saEur(netEur)} · база ${saRub(att.homeBaseOrgCostRub)}</div>`
                        : `<span class="muted small">Выезд (${saNum(att.awayFans || 0)} гост.)</span>`}
                    </td>
                    <td class="l">${att.showHighlights ? saEsc(att.showHighlights) : att.customShowText ? saEsc(att.customShowTitle || att.customShowText) : `<span class="muted small">Без шоу-программы</span>`}</td>
                  </tr>
                `;
              }).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  };

  const paintSubtab = () => {
    const ws = container.querySelector("#stx_workspace_host") as HTMLElement | null;
    if (!ws) return;
    container.querySelectorAll("[data-stx-tab]").forEach((btn) => {
      btn.classList.toggle("on", (btn as HTMLElement).dataset.stxTab === STADIUM_SUBTAB);
    });
    if (STADIUM_SUBTAB === "season" && stState) {
      paintSeasonView(ws);
    } else if (STADIUM_SUBTAB === "history") {
      paintHistoryView(ws);
    } else {
      STADIUM_SUBTAB = "matchday";
      paintMatchdayView(ws);
    }
  };

  container.querySelectorAll("[data-stx-tab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const next = (btn as HTMLElement).dataset.stxTab as "matchday" | "season" | "history";
      if (next === "matchday" || next === "season" || next === "history") {
        STADIUM_SUBTAB = next;
        paintSubtab();
      }
    });
  });

  paintSubtab();
}

function renderMatchdaySummaryStrip(matchData: any): string {
  ensureStadiumActStyles();
  const f = matchData?.fixture;
  if (!f || f.intraSquad) return "";
  const att = matchData?.attendance || f?.attendance || null;
  const sp = matchData?.stadiumPlan || null;
  if (!att && !sp) return "";

  if (att && (att.total != null || att.totalAttendance != null) && (Number(att.total ?? att.totalAttendance) > 0 || att.homeNetRub != null)) {
    const total = att.total ?? att.totalAttendance ?? 0;
    const pct = att.pct ?? att.fillPct ?? 0;
    const stPass = Number(att.seasonPassAttendees || 0);
    const hasFinance = att.homeNetRub != null;
    const netPos = Number(att.homeNetRub || 0) >= 0;
    const showLine = att.showHighlights || (att.customShowText ? `${att.customShowTitle ? `${att.customShowTitle}: ` : ""}${att.customShowText}` : "");
    return `
      <div class="sa-match-strip">
        <div class="sa-match-strip-top">
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
            <span style="font-weight:800;color:var(--deep)">👥 Посещаемость: <span class="sa-num">${saNum(total)} / ${saNum(att.capacity)}</span> (${pct}%)${stPass > 0 ? ` <span class="small muted">(в т.ч. ${saNum(stPass)} по абонементам — билет 0 ₽)</span>` : ""}</span>
            <span>·</span>
            <span>🚌 Гостевых болельщиков: <b class="sa-num">${saNum(att.awayFans)}</b> <span class="muted small">(квота ${att.awayQuotaPct ?? 10}%)</span></span>
            <span>·</span>
            <span>🎟️ Билет: <b class="sa-num">${saRub(att.ticketPriceRub)}</b>${att.awayBuyoutPct > 0 && att.awayResalePriceRub < att.ticketPriceRub ? ` <span class="small" style="color:#15803d">(выездным фанатам по ${saRub(att.awayResalePriceRub)})</span>` : ""}</span>
          </div>
          ${att.recordBroken ? `<span class="small" style="color:#713f12;font-weight:800">🏆 Рекорд арены!</span>` : ""}
        </div>
        ${hasFinance ? `
          <div class="small sa-num" style="color:#334155">
            💰 Разовые сборы: <b>${saRub(att.homeGateRevenueRub)}</b> · Базовая орг. матча: <b style="color:#b91c1c">−${saRub(att.homeBaseOrgCostRub)}</b> · Итог арены: <b style="color:${netPos ? "#15803d" : "#b91c1c"}">${saRub(att.homeNetRub)} (${saEur(att.homeNetEur)})</b>
          </div>
        ` : ""}
        ${showLine ? `<div class="small" style="color:#0d2f21">🎭 <b>Шоу перед матчем:</b> ${saEsc(showLine)}</div>` : ""}
        ${att.atmosphereLabel ? `<div class="small muted">📢 ${saEsc(att.atmosphereLabel)}</div>` : ""}
      </div>
    `;
  }

  if (sp && sp.totalAttendance != null && Number(sp.totalAttendance) > 0) {
    const pct = sp.fillPct ?? 0;
    const showLine = sp.showHighlights || (sp.customShowText ? `${sp.customShowTitle ? `${sp.customShowTitle}: ` : ""}${sp.customShowText}` : "");
    return `
      <div class="sa-match-strip">
        <div class="sa-match-strip-top">
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;font-size:13px">
            <span style="font-weight:800;color:var(--deep)">👥 На трибунах: <span class="sa-num">${saNum(sp.totalAttendance)} / ${saNum(sp.capacity)}</span> (${pct}%)</span>
            <span>·</span>
            <span>🚌 Гостевой сектор: <b class="sa-num">${saNum(sp.awayFans)}</b> <span class="muted small">(квота ${sp.effectiveAwayQuotaPct ?? 10}%)</span></span>
            <span>·</span>
            <span>🎟️ Билет: <b class="sa-num">${saRub(sp.homeTicketPriceRub)}</b></span>
          </div>
          ${sp.isMatchOfTheTour ? `<span class="small" style="color:#92400e;font-weight:700">⭐ Шоу-программа Матча тура</span>` : ""}
        </div>
        ${showLine ? `<div class="small" style="color:#0d2f21">🎭 <b>Программа на арене:</b> ${saEsc(showLine)}</div>` : ""}
        ${sp.atmosphereLabel ? `<div class="small muted">📢 ${saEsc(sp.atmosphereLabel)}</div>` : ""}
      </div>
    `;
  }

  const showLine = sp.showHighlights || (sp.customShowText ? `${sp.customShowTitle ? `${sp.customShowTitle}: ` : ""}${sp.customShowText}` : "");
  return `
    <div class="sa-match-strip">
      <div class="sa-match-strip-top">
        <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;font-size:13px">
          <span>🏟 Вместимость: <b class="sa-num">${saNum(sp.capacity)}</b> мест</span>
          <span>·</span>
          <span>🎟️ Средний билет: <b class="sa-num">${saRub(sp.homeTicketPriceRub)}</b></span>
          ${Number(sp.seasonPassHolders || 0) > 0 ? `<span>·</span><span>🎫 Абонементы: <b class="sa-num">${saNum(sp.seasonPassHolders)}</b> (билет 0 ₽)</span>` : ""}
          <span>·</span>
          <span>🚌 Квота гостей: <b>${sp.effectiveAwayQuotaPct ?? 10}%</b> (${Number(sp.awayQuotaSeats || 0) > 0 ? `до <b class="sa-num">${saNum(sp.awayQuotaSeats)}</b> мест` : "сектор не выделен"})${sp.awayBuyoutPct > 0 && sp.awayResalePriceRub < sp.homeTicketPriceRub ? ` · <span style="color:#15803d">выкуп клуба по ${saRub(sp.awayResalePriceRub)}</span>` : ""}</span>
        </div>
        ${sp.isMatchOfTheTour ? `<span class="small" style="color:#92400e;font-weight:700">⭐ Шоу-программа Матча тура</span>` : ""}
      </div>
      ${showLine ? `<div class="small" style="color:#0d2f21">🎭 <b>Программа на арене:</b> ${saEsc(showLine)}</div>` : ""}
      ${sp.homeAppealText || sp.awayAppealText ? `<div class="small muted">📣 ${sp.homeAppealText ? `Хозяева: «${saEsc(sp.homeAppealText)}»` : ""}${sp.homeAppealText && sp.awayAppealText ? " · " : ""}${sp.awayAppealText ? `Гости: «${saEsc(sp.awayAppealText)}»` : ""}</div>` : ""}
    </div>
  `;
}

async function renderPeoplesRatingPanel(container: HTMLElement, opts?: PeoplesRatingPanelOpts) {
  if (!container || !container.isConnected) return;
  ensureStadiumActStyles();
  const { api, S } = getAppBridge();
  container.innerHTML = `<div class="panel"><div class="empty">Загрузка Народного рейтинга клубов…</div></div>`;

  let data: any;
  try {
    if (typeof api === "function") {
      data = await api("/stadium/peoples-rating");
    } else {
      const resp = await fetch("/api/stadium/peoples-rating");
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      data = await resp.json();
    }
  } catch (err: any) {
    if (container.isConnected) {
      container.innerHTML = `<div class="panel warn">Не удалось загрузить рейтинг: ${saEsc(err?.message || err)}</div>`;
    }
    return;
  }
  if (!container.isConnected) return;

  const isEmbedded = !!opts?.embeddedInLeaders;
  const fullList: any[] = Array.isArray(data?.leaderboard) ? data.leaderboard : [];

  const getActiveComp = () =>
    isEmbedded ? (opts?.showAllComps ? "" : String(opts?.comp || "")) : PR_FILTER_COMP;

  const getScopedList = () => {
    const activeComp = getActiveComp();
    return activeComp ? fullList.filter((r) => r.comp === activeComp) : fullList;
  };

  const syncFilterButtons = () => {
    const activeBtn = container.querySelector("#pr_only_active");
    if (activeBtn) {
      const scoped = getScopedList();
      const cnt = scoped.filter((x) => (x.stats?.totalActions || 0) > 0).length;
      activeBtn.classList.toggle("alt", !PR_ONLY_ACTIVE);
      activeBtn.textContent = `С акциями (${cnt})`;
    }
  };

  const drawTable = () => {
    const q = PR_SEARCH_Q.trim().toLowerCase();
    const filtered = getScopedList().filter((r) => {
      if (PR_ONLY_ACTIVE && !(r.stats?.totalActions > 0)) return false;
      if (
        q &&
        !String(r.teamName || "").toLowerCase().includes(q) &&
        !String(r.city || "").toLowerCase().includes(q) &&
        !String(r.stadiumName || "").toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });

    const box = container.querySelector("#pr_table_host") as HTMLElement | null;
    if (!box) return;
    if (!filtered.length) {
      box.innerHTML = `<div class="panel"><div class="empty">Клубы по фильтру не найдены.</div></div>`;
      return;
    }

    box.innerHTML = `
      <div class="panel wrap">
        <table>
          <thead>
            <tr>
              <th>#</th>
              <th class="l">Клуб</th>
              <th class="l">Лига / Город</th>
              <th>Народный рейтинг</th>
              <th>Событий вне поля</th>
              <th>Участие состава</th>
              <th class="l">Последнее событие</th>
            </tr>
          </thead>
          <tbody>
            ${filtered.map((r, idx) => {
              const st = r.stats || {};
              const last = st.lastActivity || null;
              const isOpen = PR_EXPANDED_TID === r.teamId;
              const logs: any[] = r.recentLogs || [];
              return `
                <tr data-pr-row="${saEsc(r.teamId)}" style="cursor:pointer">
                  <td class="pos sa-num">${idx + 1}</td>
                  <td class="l">
                    <a href="#/team/${saEsc(r.teamId)}" class="t-cell" style="text-decoration:none;color:inherit" onclick="event.stopPropagation()">
                      ${r.logo ? `<img class="t-logo" src="${saEsc(r.logo)}" alt=""/>` : ""}
                      <b>${saEsc(r.teamName)}</b>
                    </a>
                  </td>
                  <td class="l">
                    <div class="small" style="font-weight:700">${saEsc(r.compName)}</div>
                    <div class="small muted">${saEsc(r.city || r.stadiumName || "—")}</div>
                  </td>
                  <td>
                    <div class="sa-nr-pill-track">
                      <b class="sa-num" style="font-size:15px;color:${r.score >= 65 ? "#15803d" : r.score >= 35 ? "#0d2f21" : "#b91c1c"}">${r.score}</b>
                      <span class="small muted">/100</span>
                    </div>
                    <div class="sa-bar-track"><div class="sa-bar-fill" style="width:${r.score}%;${r.trend === "falling" || r.trend === "decaying" ? "background:linear-gradient(90deg,#dc2626,#991b1b)" : ""}"></div></div>
                    <div class="small sa-num" style="color:${r.trend === "falling" || r.trend === "decaying" ? "#b91c1c" : r.trend === "rising" ? "#15803d" : "#64748b"};margin-top:2px;font-weight:700">
                      ${saEsc(r.trendLabel || "Ровно")}
                    </div>
                  </td>
                  <td class="sa-num">
                    <b>${st.totalActions || 0}</b>
                    <div class="small muted">${st.daysSinceLastAction ? `пауза ${st.daysSinceLastAction} дн.` : st.totalActions ? "активно" : "нет дел"}</div>
                  </td>
                  <td class="sa-num">
                    <b>${st.playersParticipatedTotal || 0} игр.</b>
                    <div class="small muted">${st.fulfilledPromisesCount ? `сдержано: ${st.fulfilledPromisesCount}` : st.brokenPromisesCount ? `не выполнено: ${st.brokenPromisesCount}` : "—"}</div>
                  </td>
                  <td class="l">
                    ${last ? `
                      <div class="small" style="font-weight:700;color:var(--deep)">${last.icon || "🤝"} ${saEsc(last.categoryTitle)} · ${saEsc(last.venueName)}</div>
                      <div class="small muted sa-num">${saEsc(last.weekdayShort)}, ${formatDateRuShort(last.activityDate)}</div>
                    ` : `<span class="small muted">Нет событий</span>`}
                  </td>
                </tr>
                ${isOpen ? `
                  <tr class="sa-pr-detail-row">
                    <td colspan="7" class="l">
                      <div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:8px">
                        <div class="small" style="color:#0d2f21;font-weight:700">
                          Последние события клуба вне поля (${logs.length})
                        </div>
                        <a href="#/team/${saEsc(r.teamId)}" class="small" style="font-weight:700;color:#15803d">Открыть профиль клуба →</a>
                      </div>
                      ${logs.length ? `
                        <div style="display:flex;flex-direction:column;gap:6px">
                          ${logs.map((lg) => `
                              <div style="background:#fff;border:1px solid var(--line);border-radius:8px;padding:8px 10px">
                                <div class="row sp" style="gap:8px;flex-wrap:wrap">
                                  <span class="small" style="font-weight:700">${saEsc(lg.label)}</span>
                                </div>
                                ${lg.reactionText ? `<div class="small muted" style="margin-top:3px">${saEsc(lg.reactionText)}</div>` : ""}
                              </div>
                            `).join("")}
                        </div>
                      ` : `<div class="small muted">Клуб ещё не проводил городских событий вне поля.</div>`}
                    </td>
                  </tr>
                ` : ""}
              `;
            }).join("")}
          </tbody>
        </table>
      </div>
    `;

    box.querySelectorAll("[data-pr-row]").forEach((tr) => {
      tr.addEventListener("click", () => {
        const tid = (tr as HTMLElement).dataset.prRow || "";
        PR_EXPANDED_TID = PR_EXPANDED_TID === tid ? "" : tid;
        drawTable();
      });
    });
  };

  const scopedInit = getScopedList();
  const activeCount = scopedInit.filter((x) => (x.stats?.totalActions || 0) > 0).length;
  const leaderRow = scopedInit[0] || null;

  const stateComps: any[] = Array.isArray(S?.st?.comps) ? S.st.comps.filter((c: any) => c && c.type === "league") : [];
  const standaloneComps: [string, string][] = stateComps.length
    ? [["", "Все лиги"], ...stateComps.map((c: any) => [String(c.id), String(c.name)] as [string, string])]
    : [
        ["", "Все лиги"],
        ["rpl", "РПЛ"],
        ["fnl", "Первая лига"],
        ["2la_gold", "Вторая лига А · Золото"],
        ["2la_silver", "Вторая лига А · Серебро"],
        ["2lb_1", "Вторая лига Б · Группа 1 (Юг)"],
        ["2lb_2", "Вторая лига Б · Группа 2 (Запад)"],
        ["2lb_3", "Вторая лига Б · Группа 3 (Центр)"],
        ["2lb_4", "Вторая лига Б · Группа 4 (Урал)"],
        ["media", "Winline Медиалига"],
        ["media_div2", "Второй дивизион (Медиалига)"],
      ];

  container.innerHTML = `
    <div class="sa-wrap">
      <div class="sa-hero">
        <div style="flex:1;min-width:260px">
          <div style="font-size:11px;letter-spacing:.4px;color:#f0c419;font-weight:700">Активность вне поля и работа с обществом</div>
          <h2 style="margin:4px 0 6px;color:#fff;text-wrap:balance">🔥 Народный рейтинг клубов${opts?.compTitle ? ` · ${saEsc(opts.compTitle)}` : ""}</h2>
          <div style="font-size:12.5px;color:#d6e8dc;max-width:700px;line-height:1.5">
            Отражает отношение болельщиков и жителей города к клубу за пределами футбольного поля: реальные дела, социальные инициативы, участие команды и живой отклик людей.
          </div>
        </div>
        ${leaderRow ? `
          <div class="sa-kpi" style="min-width:205px">
            <div class="sa-kpi-l">Лидер Народного рейтинга</div>
            <div class="sa-kpi-v" style="font-size:15px;color:#f0c419">${saEsc(leaderRow.teamName)}</div>
            <div class="small sa-num" style="color:#d6e8dc">${leaderRow.score}/100 · событий: ${leaderRow.stats?.totalActions || 0}</div>
          </div>
        ` : ""}
      </div>

      <div class="panel" style="padding:12px 14px">
        <div class="row sp" style="gap:10px;flex-wrap:wrap">
          <div class="row" style="gap:6px;flex-wrap:wrap;align-items:center">
            ${isEmbedded
              ? (opts?.canToggleAll !== false
                  ? `<button type="button" class="btn sm ${opts?.showAllComps ? "" : "alt"}" id="pr_all_comps" style="white-space:nowrap">${opts?.showAllComps ? "✓ Все лиги" : "Показать все лиги"}</button>`
                  : "")
              : `<select id="pr_comp_select" style="width:auto;min-width:210px">${standaloneComps.map(([id, lbl]) => `<option value="${saEsc(id)}" ${PR_FILTER_COMP === id ? "selected" : ""}>${saEsc(lbl)}</option>`).join("")}</select>`}
            <button type="button" class="btn sm ${PR_ONLY_ACTIVE ? "" : "alt"}" id="pr_only_active" style="white-space:nowrap">С акциями (${activeCount})</button>
          </div>
          <input id="pr_search" value="${saEsc(PR_SEARCH_Q)}" placeholder="🔍 Поиск клуба или города…" style="min-width:210px">
        </div>
      </div>

      <div id="pr_table_host"></div>
    </div>
  `;

  drawTable();
  container.querySelector("#pr_all_comps")?.addEventListener("click", () => {
    opts?.onToggleAllComps?.();
  });
  container.querySelector("#pr_comp_select")?.addEventListener("change", (ev: any) => {
    PR_FILTER_COMP = String(ev.target.value || "");
    syncFilterButtons();
    drawTable();
  });
  container.querySelector("#pr_only_active")?.addEventListener("click", () => {
    PR_ONLY_ACTIVE = !PR_ONLY_ACTIVE;
    syncFilterButtons();
    drawTable();
  });
  container.querySelector("#pr_search")?.addEventListener("input", (ev: any) => {
    PR_SEARCH_Q = ev.target.value;
    drawTable();
  });
}

async function renderPeoplesRatingPage(container: HTMLElement) {
  await renderPeoplesRatingPanel(container);
}

async function fetchTeamRatingBadge(teamId: string) {
  const { api } = getAppBridge();
  if (!api || !teamId) return null;
  try {
    const data = await api("/stadium/peoples-rating");
    const list: any[] = data?.leaderboard || [];
    const idx = list.findIndex((x) => x.teamId === teamId);
    if (idx < 0) return null;
    return { rank: idx + 1, total: list.length, ...list[idx] };
  } catch {
    return null;
  }
}

async function renderAdminSeasonTicketsPanel(
  host: HTMLElement,
  opts?: { compact?: boolean; onEvaluated?: (res: any) => void }
) {
  if (!host || !host.isConnected) return;
  ensureStadiumActStyles();
  const { api, act } = getAppBridge();
  if (!api) return;

  host.innerHTML = `<div class="panel"><div class="small muted">Загрузка заявок на сезонные абонементы…</div></div>`;

  let data: any;
  try {
    data = await api("/admin/stadium/season-tickets");
  } catch (err: any) {
    host.innerHTML = `<div class="panel warn">Не удалось загрузить заявки на абонементы: ${saEsc(err?.message || err)}</div>`;
    return;
  }
  if (!host.isConnected) return;

  const items: any[] = data?.items || [];
  const pendingCount = Number(data?.pendingCount || 0);
  const evaluatedCount = Number(data?.evaluatedCount || 0);
  const totalSubmitted = Number(data?.totalSubmitted || 0);

  if (opts?.compact && totalSubmitted === 0 && data?.rplWindowClosed) {
    host.innerHTML = "";
    return;
  }

  host.innerHTML = `
    <div class="panel" style="border-color:${pendingCount > 0 ? "#f59e0b" : "#cce0d2"};background:${pendingCount > 0 ? "#fffbeb" : "#fff"}">
      <div class="row sp" style="gap:12px;flex-wrap:wrap;align-items:center">
        <div style="flex:1;min-width:240px">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
            <h3 style="margin:0;font-size:16px">🎫 Проверка сезонных абонементов (${saEsc(data?.season || "")})</h3>
            ${pendingCount > 0
              ? `<span class="tag" style="background:#fef3c7;color:#92400e;border-color:#f59e0b;font-weight:700">Ожидают проверки: ${pendingCount}</span>`
              : evaluatedCount > 0
                ? `<span class="tag" style="background:#dcfce7;color:#166534;border-color:#86efac;font-weight:700">Все проверены (${evaluatedCount})</span>`
                : `<span class="tag" style="background:#f1f5f9;color:#475569">Заявок пока нет</span>`}
          </div>
          <div class="small muted" style="margin-top:4px;line-height:1.45">
            Клубы настраивают абонементы 1 раз до старта РПЛ. Нажмите «Проверить абонементы», чтобы ИИ сразу один раз посчитал количество покупателей для всех поданных клубов на весь сезон и зачислил выручку (дальше на матчи ходят 88–95% владельцев с бесплатным билетом 0 ₽).
          </div>
        </div>
        <div class="row" style="gap:8px;flex-wrap:wrap;align-items:center">
          ${pendingCount > 0 ? `
            <button type="button" class="btn" id="adm_st_evaluate_btn" style="background:#0d7b51;color:#fff;font-weight:800;white-space:nowrap">
              🧠 Проверить абонементы (${pendingCount})
            </button>
          ` : `
            <button type="button" class="btn alt sm" id="adm_st_refresh_btn" style="white-space:nowrap">🔄 Обновить</button>
          `}
        </div>
      </div>

      ${items.length ? `
        <div class="wrap" style="margin-top:12px">
          <table>
            <thead>
              <tr>
                <th class="l">Клуб</th>
                <th class="l">Лига / Арена</th>
                <th>Цена</th>
                <th>Квота</th>
                <th class="l">Статус / Продано на сезон</th>
                <th>Выручка</th>
              </tr>
            </thead>
            <tbody>
              ${items.map((it) => `
                <tr>
                  <td class="l">
                    <div class="t-cell">
                      ${it.teamLogo ? `<img class="t-logo" src="${saEsc(it.teamLogo)}" alt=""/>` : ""}
                      <b>${saEsc(it.teamName)}</b>
                    </div>
                  </td>
                  <td class="l">
                    <div class="small" style="font-weight:700">${saEsc(it.compName)}</div>
                    <div class="small muted">${saEsc(it.stadiumName)}</div>
                  </td>
                  <td class="sa-num">
                    <b>${saRub(it.priceRub)}</b>
                    <div class="small muted">${it.includeCup ? "+ Кубок" : "Без Кубка"}</div>
                  </td>
                  <td class="sa-num">${it.quotaPct}% <span class="small muted">(${saNum(it.maxQuotaSeats)})</span></td>
                  <td class="l">
                    ${it.isEvaluated
                      ? `<div class="sa-num" style="font-weight:800;color:#15803d">${it.evalSource === "ai" ? "🧠 ИИ" : "📊 Расчёт"}: ${saNum(it.soldCount)} / ${saNum(it.maxQuotaSeats)} шт.</div>
                         ${it.demandSummary ? `<div class="small muted" style="max-width:340px;white-space:normal;line-height:1.35">${saEsc(it.demandSummary)}</div>` : ""}`
                      : `<span class="tag" style="background:#fef3c7;color:#92400e;border-color:#fcd34d;font-weight:700">⏳ На проверке (не посчитано)</span>`}
                  </td>
                  <td class="sa-num">
                    ${it.isEvaluated
                      ? `<b style="color:#15803d">+${saRub(it.grossRevenueRub)}</b><div class="small muted">+${saEur(it.grossRevenueEur)}</div>`
                      : `<span class="muted small">—</span>`}
                  </td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      ` : ""}
    </div>
  `;

  host.querySelector("#adm_st_refresh_btn")?.addEventListener("click", () => {
    renderAdminSeasonTicketsPanel(host, opts);
  });

  const evalBtn = host.querySelector("#adm_st_evaluate_btn") as HTMLButtonElement | null;
  evalBtn?.addEventListener("click", async () => {
    if (evalBtn.disabled) return;
    const origTxt = evalBtn.textContent || "";
    evalBtn.disabled = true;
    evalBtn.textContent = "🧠 ИИ считает продажи по клубам…";
    try {
      const res = await act(
        () => api("/admin/stadium/season-tickets/evaluate", { season: data?.season }),
        (r: any) =>
          r?.evaluatedNowCount > 0
            ? `Абонементы проверены! ИИ подсчитал продажи у ${r.evaluatedNowCount} кл., средства зачислены.`
            : "Нет заявок в ожидании проверки"
      );
      if (res) {
        await renderAdminSeasonTicketsPanel(host, opts);
        if (typeof opts?.onEvaluated === "function") {
          opts.onEvaluated(res);
        }
      }
    } finally {
      if (evalBtn.isConnected) {
        evalBtn.disabled = false;
        evalBtn.textContent = origTxt;
      }
    }
  });
}

window.__RPL_STADIUM_ACT__ = {
  renderClubStadiumTab,
  renderClubCommunityTab,
  renderMatchdaySummaryStrip,
  renderPeoplesRatingPage,
  renderPeoplesRatingPanel,
  renderAdminSeasonTicketsPanel,
  fetchTeamRatingBadge,
};
