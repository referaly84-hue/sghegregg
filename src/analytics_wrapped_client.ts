/* Клиентский модуль: статистика платформы для админа, управление запуском «Итогов» и интерактивные Stories (год / зима / весна / лето / осень) */
export {};

type PeriodId = "year" | "winter" | "spring" | "summer" | "autumn";

declare global {
  interface Window {
    __RPL_ANALYTICS__?: {
      renderAdminPlatformStatsTab: (host: HTMLElement, helpers: AnalyticsHelpers) => Promise<void>;
      renderWrappedPage: (
        app: HTMLElement,
        helpers: AnalyticsHelpers,
        initialParams?: { teamId?: string; tgId?: string; period?: string; year?: string }
      ) => Promise<void>;
    };
  }
}

export interface AnalyticsHelpers {
  api: (path: string, body?: any) => Promise<any>;
  e: (s: any) => string;
  fmtD: (d: string) => string;
  toast: (msg: string, err?: boolean) => void;
  teamLogo?: (id: string) => string;
  isAdmin?: () => boolean;
  onConfigChanged?: (cfg: any) => void;
}

const PERIOD_BG: Record<PeriodId, string> = {
  year: "/src/assets/images/wrapped_bg_year_1797337312939.webp",
  winter: "/src/assets/images/wrapped_bg_winter_1797337312443.webp",
  spring: "/src/assets/images/wrapped_bg_spring_1797337314062.webp",
  summer: "/src/assets/images/wrapped_bg_summer_1797337312896.webp",
  autumn: "/src/assets/images/wrapped_bg_autumn_1797337313044.webp",
};

const PERIOD_FALLBACK_GRAD: Record<PeriodId, string> = {
  year: "linear-gradient(155deg,#071b13 0%,#0f3626 52%,#1c2a12 100%)",
  winter: "linear-gradient(155deg,#091624 0%,#122b3f 54%,#0d2529 100%)",
  spring: "linear-gradient(155deg,#071f17 0%,#134232 52%,#283520 100%)",
  summer: "linear-gradient(155deg,#19160a 0%,#1d3d22 50%,#3a280e 100%)",
  autumn: "linear-gradient(155deg,#1d120c 0%,#152c22 50%,#351c10 100%)",
};

const PERIOD_ACCENT: Record<PeriodId, string> = {
  year: "#f0c419",
  winter: "#7dd3fc",
  spring: "#6ee7b7",
  summer: "#fbbf24",
  autumn: "#fb923c",
};

const PERIOD_LABELS: Array<{ id: PeriodId; title: string; short: string; desc: string }> = [
  { id: "year", title: "Итоги года", short: "Год", desc: "Весь календарный год (янв — дек)" },
  { id: "winter", title: "Итоги зимы", short: "Зима", desc: "Декабрь — февраль" },
  { id: "spring", title: "Итоги весны", short: "Весна", desc: "Март — май" },
  { id: "summer", title: "Итоги лета", short: "Лето", desc: "Июнь — август" },
  { id: "autumn", title: "Итоги осени", short: "Осень", desc: "Сентябрь — ноябрь" },
];

const ADMIN_STATE = {
  subtab: "overview" as "overview" | "users" | "bot" | "economy" | "wrapped_ctrl",
  cache: null as any,
};

let ACTIVE_CLEANUP: (() => void) | null = null;
let STYLES_INJECTED = false;

function ensureStyles() {
  if (STYLES_INJECTED || typeof document === "undefined") return;
  STYLES_INJECTED = true;
  const st = document.createElement("style");
  st.id = "aw_wr_styles_v2";
  st.textContent = `
  /* ───── АДМИН: СТАТИСТИКА ПЛАТФОРМЫ ───── */
  .aw-wrap{display:flex;flex-direction:column;gap:14px;min-width:0;max-width:100%}
  .aw-head{
    display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;
    background:linear-gradient(135deg,#0d2f21 0%,#154631 100%);
    color:#fff;border-radius:14px;padding:18px 20px;border:1px solid rgba(255,255,255,0.14);
  }
  .aw-head-title{font:800 18px Unbounded,sans-serif;margin:0;line-height:1.25;color:#fff;text-wrap:balance}
  .aw-head-sub{font-size:13px;color:#c7ddd0;margin-top:4px}
  .aw-subtabs{display:flex;gap:6px;flex-wrap:nowrap;overflow-x:auto;-webkit-overflow-scrolling:touch;scrollbar-width:none;padding-bottom:2px}
  .aw-subtabs::-webkit-scrollbar{display:none}
  .aw-subtab{
    flex:0 0 auto;border:1px solid var(--line);background:var(--panel);color:var(--muted);
    padding:9px 14px;border-radius:10px;font-weight:700;font-size:13px;cursor:pointer;white-space:nowrap;
    transition:transform .14s ease,border-color .14s ease,background-color .14s ease,color .14s ease;min-height:40px;
  }
  .aw-subtab:hover{border-color:var(--green);color:var(--ink)}
  .aw-subtab.on{background:var(--deep);border-color:var(--deep);color:#f0c419}
  .aw-kpis{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}
  @media(max-width:900px){.aw-kpis{grid-template-columns:repeat(2,minmax(0,1fr))}}
  @media(max-width:440px){.aw-kpis{grid-template-columns:minmax(0,1fr)}}
  .aw-kpi{
    background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:15px 16px;
    display:flex;flex-direction:column;gap:5px;min-width:0;
  }
  .aw-kpi.accent{background:linear-gradient(135deg,#0d2f21,#195339);color:#fff;border-color:#0d2f21}
  .aw-kpi.accent .aw-kpi-lbl,.aw-kpi.accent .aw-kpi-sub{color:#c7ddd0}
  .aw-kpi.accent .aw-kpi-val{color:#f0c419}
  .aw-kpi-lbl{font-size:12px;font-weight:600;color:var(--muted)}
  .aw-kpi-val{font:800 24px Unbounded,sans-serif;color:var(--deep);line-height:1.15;font-variant-numeric:tabular-nums}
  .aw-kpi-sub{font-size:12px;color:var(--muted);line-height:1.4}
  .aw-grid-2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
  @media(max-width:860px){.aw-grid-2{grid-template-columns:minmax(0,1fr)}}
  .aw-card{background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:16px 18px;min-width:0}
  .aw-card h3{margin:0 0 12px;font-size:15px;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
  .aw-ring-row{display:flex;align-items:center;gap:16px;flex-wrap:wrap}
  .aw-ring{
    width:84px;height:84px;border-radius:50%;flex-shrink:0;
    display:flex;align-items:center;justify-content:center;position:relative;
  }
  .aw-ring::after{content:"";position:absolute;inset:9px;border-radius:50%;background:var(--panel)}
  .aw-ring-val{position:relative;z-index:2;font:800 18px Unbounded,sans-serif;color:var(--deep);font-variant-numeric:tabular-nums}
  .aw-bars{display:flex;align-items:flex-end;gap:5px;height:142px;padding:10px 4px 2px;border-bottom:1px solid var(--line)}
  .aw-bar-col{flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%;gap:4px}
  .aw-bar-fill{width:100%;max-width:28px;border-radius:5px 5px 2px 2px;background:linear-gradient(180deg,#2f7d55 0%,#0d2f21 100%);min-height:4px;transition:transform .25s ease}
  .aw-bar-fill.gold{background:linear-gradient(180deg,#facc15 0%,#ca8a04 100%)}
  .aw-bar-num{font-size:10px;font-weight:700;color:var(--deep);font-variant-numeric:tabular-nums;line-height:1}
  .aw-bar-lbl{font-size:9.5px;color:var(--muted);white-space:nowrap;font-variant-numeric:tabular-nums}
  @media(max-width:520px){.aw-bar-lbl{font-size:8.5px;transform:rotate(-35deg);margin-top:4px}.aw-bars{height:126px;gap:3px;padding-bottom:16px}}
  .aw-prog-row{display:flex;flex-direction:column;gap:5px;margin-bottom:11px}
  .aw-prog-row:last-child{margin-bottom:0}
  .aw-prog-top{display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:13px;font-variant-numeric:tabular-nums}
  .aw-prog-track{height:7px;background:var(--soft);border-radius:99px;overflow:hidden}
  .aw-prog-fill{height:100%;background:linear-gradient(90deg,#1b5c3f,#2f7d55);border-radius:99px}
  .aw-prog-fill.gold{background:linear-gradient(90deg,#d97706,#f0c419)}
  .aw-prog-fill.red{background:linear-gradient(90deg,#b91c1c,#ef4444)}
  .aw-meta-line{display:flex;flex-wrap:wrap;gap:6px 12px;font-size:13px;color:var(--ink)}
  .aw-meta-sep{color:var(--muted)}

  /* Админ: управление запуском Итогов */
  .aw-ctrl-banner{
    display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap;
    border-radius:12px;padding:16px 18px;border:1px solid var(--line);background:var(--panel);
  }
  .aw-ctrl-banner.live{background:#0e2e20;border-color:#2f7d55;color:#fff}
  .aw-ctrl-banner.live .muted{color:#c7ddd0}
  .aw-period-grid{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:10px}
  @media(max-width:980px){.aw-period-grid{grid-template-columns:repeat(3,minmax(0,1fr))}}
  @media(max-width:560px){.aw-period-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
  .aw-period-card{
    position:relative;border-radius:12px;overflow:hidden;border:2px solid var(--line);cursor:pointer;
    min-height:132px;display:flex;flex-direction:column;justify-content:flex-end;padding:12px;text-align:left;
    background:#0d2f21;color:#fff;transition:transform .16s ease,border-color .16s ease;
  }
  .aw-period-card:hover{transform:translateY(-2px)}
  .aw-period-card.on{border-color:#f0c419}
  .aw-period-card img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:.75;transition:transform .25s ease}
  .aw-period-card:hover img{transform:scale(1.04)}
  .aw-period-scrim{position:absolute;inset:0;background:linear-gradient(180deg,rgba(7,20,14,0.18) 0%,rgba(7,20,14,0.92) 92%)}
  .aw-period-content{position:relative;z-index:2}
  .aw-period-name{font:700 13.5px Unbounded,sans-serif;color:#fff;line-height:1.25}
  .aw-period-desc{font-size:11.5px;color:#d2e4d9;margin-top:3px;line-height:1.3}
  .aw-switch{
    min-height:44px;padding:10px 20px;border-radius:10px;border:none;font-weight:700;font-size:14px;
    cursor:pointer;white-space:nowrap;transition:transform .14s ease,opacity .14s ease;
  }
  .aw-switch:active{transform:scale(0.98)}
  .aw-switch.off{background:#1b5c3f;color:#fff}
  .aw-switch.on{background:#dc2626;color:#fff}

  /* ───── ПОЛЬЗОВАТЕЛЬ: КИНЕМАТОГРАФИЧЕСКИЕ «ИТОГИ» (WRAPPED STORIES) ───── */
  .wr-page{max-width:1080px;margin:0 auto;display:flex;flex-direction:column;gap:16px;width:100%;min-width:0}
  .wr-topbar{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
  .wr-back{display:inline-flex;align-items:center;gap:6px;min-height:40px;padding:8px 14px;border-radius:10px;border:1px solid var(--line);background:var(--panel);color:var(--ink);text-decoration:none;font-size:13.5px;font-weight:600;white-space:nowrap}
  .wr-back:hover{border-color:var(--green)}
  .wr-top-info{font-size:13px;color:var(--muted)}
  .wr-layout{display:grid;grid-template-columns:minmax(0,440px) minmax(0,1fr);gap:24px;align-items:start}
  @media(max-width:920px){.wr-layout{grid-template-columns:minmax(0,1fr);gap:16px}}

  .wr-stage{
    position:relative;border-radius:24px;overflow:hidden;
    min-height:600px;height:min(680px,calc(100svh - 148px));max-height:720px;
    background:#091a12;color:#fff;padding:18px 22px 20px;
    display:flex;flex-direction:column;justify-content:space-between;
    user-select:none;-webkit-user-select:none;touch-action:pan-y;
    box-shadow:0 22px 54px rgba(7,25,17,0.38);
    border:1px solid rgba(255,255,255,0.14);
  }
  @media(max-width:520px){
    .wr-stage{border-radius:20px;min-height:520px;height:min(620px,calc(100svh - 132px));padding:15px 16px 16px}
  }
  .wr-bg-img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;transform:scale(1.03);transition:transform 7s ease-out,opacity .4s ease;z-index:0}
  .wr-stage.playing .wr-bg-img{transform:scale(1.09)}
  .wr-scrim{
    position:absolute;inset:0;z-index:1;pointer-events:none;
    background:
      linear-gradient(180deg,rgba(5,16,11,0.86) 0%,rgba(5,16,11,0.48) 38%,rgba(5,16,11,0.72) 72%,rgba(5,16,11,0.94) 100%);
  }
  .wr-particles{position:absolute;inset:0;z-index:2;pointer-events:none;overflow:hidden}
  .wr-pt{position:absolute;opacity:0;will-change:transform,opacity}
  .wr-pt.snow{width:4px;height:4px;border-radius:50%;background:rgba(224,242,254,0.85);animation:wrFall linear infinite}
  .wr-pt.spark{width:3px;height:3px;border-radius:50%;background:var(--wr-accent,#f0c419);animation:wrRise linear infinite}
  .wr-pt.rain{width:1.5px;height:18px;background:linear-gradient(180deg,transparent,rgba(251,146,60,0.45));animation:wrRain linear infinite}
  @keyframes wrFall{
    0%{transform:translate3d(0,-16px,0);opacity:0}
    15%{opacity:.8}
    85%{opacity:.55}
    100%{transform:translate3d(26px,680px,0);opacity:0}
  }
  @keyframes wrRise{
    0%{transform:translate3d(0,660px,0) scale(.6);opacity:0}
    20%{opacity:.75}
    80%{opacity:.4}
    100%{transform:translate3d(-18px,-20px,0) scale(1.2);opacity:0}
  }
  @keyframes wrRain{
    0%{transform:translate3d(0,-30px,0) rotate(14deg);opacity:0}
    20%{opacity:.55}
    90%{opacity:.3}
    100%{transform:translate3d(-90px,700px,0) rotate(14deg);opacity:0}
  }
  @media(prefers-reduced-motion:reduce){
    .wr-pt,.wr-bg-img{animation:none !important;transition:none !important}
    .wr-prog-fill.anim{animation:none !important;transform:scaleX(1) !important}
    .wr-body{animation:none !important}
  }

  .wr-head{position:relative;z-index:6}
  .wr-progress{display:flex;gap:4px;margin-bottom:12px}
  .wr-prog-seg{
    flex:1;height:3.5px;border-radius:99px;background:rgba(255,255,255,0.24);
    overflow:hidden;cursor:pointer;position:relative;padding:0;border:none;
  }
  .wr-prog-fill{position:absolute;inset:0;background:var(--wr-accent,#f0c419);transform-origin:left center;transform:scaleX(0)}
  .wr-prog-fill.done{transform:scaleX(1)}
  .wr-prog-fill.anim{animation:wrProgBar 7s linear forwards}
  .wr-stage.paused .wr-prog-fill.anim{animation-play-state:paused}
  @keyframes wrProgBar{from{transform:scaleX(0)}to{transform:scaleX(1)}}

  .wr-meta-row{display:flex;align-items:center;justify-content:space-between;gap:10px}
  .wr-chapter-meta{font-size:12px;font-weight:600;color:rgba(255,255,255,0.82);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .wr-play-btn{
    min-width:36px;min-height:36px;border-radius:99px;border:1px solid rgba(255,255,255,0.24);
    background:rgba(0,0,0,0.28);color:#fff;font-size:12px;font-weight:700;cursor:pointer;
    display:inline-flex;align-items:center;justify-content:center;padding:0 10px;white-space:nowrap;
  }
  .wr-play-btn:hover{background:rgba(255,255,255,0.16)}

  .wr-body{
    position:relative;z-index:5;flex:1;display:flex;flex-direction:column;justify-content:center;gap:16px;
    padding:14px 0;animation:wrEnter .34s cubic-bezier(0.16,1,0.3,1);min-height:0;overflow-y:auto;scrollbar-width:none;
  }
  .wr-body::-webkit-scrollbar{display:none}
  @keyframes wrEnter{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:translateY(0)}}

  .wr-kicker{font-size:12.5px;font-weight:700;color:var(--wr-accent,#f0c419);letter-spacing:0.01em}
  .wr-h1{font:800 clamp(24px,4.5vw,32px) Unbounded,sans-serif;line-height:1.15;margin:0;color:#fff;text-wrap:balance;overflow-wrap:anywhere}
  .wr-h2{font:800 clamp(20px,3.6vw,26px) Unbounded,sans-serif;line-height:1.18;margin:0;color:#fff;text-wrap:balance;overflow-wrap:anywhere}
  .wr-mega{font:900 clamp(40px,8vw,58px) Unbounded,sans-serif;line-height:1;color:var(--wr-accent,#f0c419);font-variant-numeric:tabular-nums;letter-spacing:-0.02em}
  .wr-lead{font-size:14.5px;line-height:1.55;color:rgba(235,245,239,0.92);margin:0;max-width:40ch}
  .wr-cover-crest{width:88px;height:88px;border-radius:20px;background:rgba(255,255,255,0.1);border:1px solid rgba(255,255,255,0.26);padding:12px;object-fit:contain;display:flex;align-items:center;justify-content:center}
  .wr-cover-crest.round{border-radius:50%;padding:0;object-fit:cover}
  .wr-greeting{font-size:13.5px;line-height:1.45;color:rgba(255,255,255,0.88);padding-top:10px;border-top:1px solid rgba(255,255,255,0.16)}

  .wr-metrics{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px 16px}
  .wr-metric{padding-top:10px;border-top:1px solid rgba(255,255,255,0.16);min-width:0}
  .wr-metric .k{font-size:12px;color:rgba(218,234,225,0.78)}
  .wr-metric .v{font:800 24px Unbounded,sans-serif;color:#fff;margin-top:3px;font-variant-numeric:tabular-nums;line-height:1.15}
  .wr-metric .v.acc{color:var(--wr-accent,#f0c419)}

  /* W/D/L Form Strip */
  .wr-form{display:flex;gap:5px;flex-wrap:wrap}
  .wr-form-dot{
    width:28px;height:28px;border-radius:7px;font-size:11.5px;font-weight:800;
    display:flex;align-items:center;justify-content:center;color:#081a12;font-variant-numeric:tabular-nums;
  }
  .wr-form-dot.W{background:#4ade80}
  .wr-form-dot.D{background:#e2e8f0}
  .wr-form-dot.L{background:#f87171;color:#fff}

  /* Home vs Away split bar */
  .wr-split{display:flex;flex-direction:column;gap:7px}
  .wr-split-bar{height:8px;border-radius:99px;background:rgba(255,255,255,0.14);display:flex;overflow:hidden}
  .wr-split-bar>i{display:block;height:100%;background:var(--wr-accent,#f0c419)}
  .wr-split-bar>b{display:block;height:100%;background:rgba(255,255,255,0.42)}

  /* Monthly chart */
  .wr-mbars{display:flex;align-items:flex-end;gap:6px;height:150px;padding:12px 2px 6px;border-bottom:1px solid rgba(255,255,255,0.2)}
  .wr-mcol{flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%;gap:5px}
  .wr-mfill{width:100%;max-width:34px;border-radius:6px 6px 2px 2px;background:rgba(255,255,255,0.34);min-height:3px;transition:transform .4s cubic-bezier(0.16,1,0.3,1)}
  .wr-mfill.peak{background:var(--wr-accent,#f0c419)}
  .wr-mval{font-size:10.5px;font-weight:700;color:#fff;font-variant-numeric:tabular-nums}
  .wr-mlbl{font-size:10px;color:rgba(220,235,226,0.78);white-space:nowrap}

  /* Clean leaderboard rows (zero pills, hairline dividers) */
  .wr-list{display:flex;flex-direction:column}
  .wr-row{
    display:flex;align-items:center;justify-content:space-between;gap:12px;
    padding:10px 0;border-bottom:1px solid rgba(255,255,255,0.14);font-size:14px;
  }
  .wr-row:last-child{border-bottom:none}
  .wr-row-idx{font:800 13px Unbounded,sans-serif;color:var(--wr-accent,#f0c419);width:24px;flex-shrink:0;font-variant-numeric:tabular-nums}
  .wr-row-name{flex:1;min-width:0;font-weight:600;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .wr-row-val{font:700 14px Unbounded,sans-serif;color:#fff;font-variant-numeric:tabular-nums;white-space:nowrap}

  /* Achievements list */
  .wr-medals{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
  .wr-medal{padding:11px 12px;border-radius:12px;background:rgba(255,255,255,0.08);border:1px solid rgba(255,255,255,0.12)}
  .wr-medal-t{font-size:13px;font-weight:700;color:#fff}
  .wr-medal-d{font-size:11.5px;color:rgba(220,235,226,0.8);margin-top:2px}

  /* Ring */
  .wr-ring{
    width:118px;height:118px;border-radius:50%;display:flex;align-items:center;justify-content:center;
    position:relative;flex-shrink:0;
  }
  .wr-ring::after{content:"";position:absolute;inset:12px;border-radius:50%;background:rgba(8,22,16,0.92)}
  .wr-ring span{position:relative;z-index:2;font:800 24px Unbounded,sans-serif;color:var(--wr-accent,#f0c419);font-variant-numeric:tabular-nums}

  /* Interactive Reveal Card */
  .wr-reveal-box{
    position:relative;border-radius:18px;padding:24px 20px;text-align:center;cursor:pointer;
    background:rgba(255,255,255,0.09);border:1.5px dashed rgba(255,255,255,0.38);
    transition:transform .2s ease,background-color .25s ease,border-color .25s ease;
    min-height:170px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;
  }
  .wr-reveal-box:hover{transform:scale(1.015);background:rgba(255,255,255,0.13)}
  .wr-reveal-box.revealed{
    border-style:solid;border-color:var(--wr-accent,#f0c419);
    background:rgba(0,0,0,0.34);cursor:default;
    animation:wrPop .4s cubic-bezier(0.16,1,0.3,1);
  }
  @keyframes wrPop{0%{transform:scale(0.94);opacity:.6}60%{transform:scale(1.02)}100%{transform:scale(1);opacity:1}}

  /* Tap zones & bottom controls */
  .wr-tap{position:absolute;top:64px;bottom:76px;width:24%;z-index:4;cursor:pointer}
  .wr-tap.l{left:0}
  .wr-tap.r{right:0}
  .wr-controls{position:relative;z-index:6;display:flex;align-items:center;justify-content:space-between;gap:10px;padding-top:8px}
  .wr-btn{
    min-height:44px;padding:10px 18px;border-radius:12px;font-size:13.5px;font-weight:700;cursor:pointer;
    border:1px solid rgba(255,255,255,0.24);background:rgba(255,255,255,0.1);color:#fff;white-space:nowrap;
    transition:transform .14s ease,background-color .14s ease;
  }
  .wr-btn:hover:not(:disabled){background:rgba(255,255,255,0.2)}
  .wr-btn:active:not(:disabled){transform:scale(0.98)}
  .wr-btn:disabled{opacity:.35;cursor:default}
  .wr-btn.primary{background:var(--wr-accent,#f0c419);border-color:var(--wr-accent,#f0c419);color:#0b1f16}
  .wr-btn.primary:hover:not(:disabled){filter:brightness(1.08)}
  .wr-share-row{display:flex;gap:8px;flex-wrap:wrap;margin-top:6px}
  .wr-share-row button{flex:1 1 150px}

  /* Desktop right rail (editorial chapters + admin preview controls) */
  .wr-rail{display:flex;flex-direction:column;gap:16px;min-width:0}
  .wr-rail-card{background:var(--panel);border:1px solid var(--line);border-radius:16px;padding:18px 20px}
  .wr-rail-title{font:800 16px Unbounded,sans-serif;color:var(--deep);margin:0 0 12px}
  .wr-chapters{display:flex;flex-direction:column}
  .wr-ch-btn{
    display:flex;align-items:center;gap:12px;padding:11px 10px;border:none;background:transparent;
    border-bottom:1px solid var(--line);cursor:pointer;text-align:left;width:100%;min-height:44px;
    transition:background-color .14s ease;border-radius:8px;color:var(--ink);
  }
  .wr-ch-btn:last-child{border-bottom:none}
  .wr-ch-btn:hover{background:var(--soft)}
  .wr-ch-btn.on{background:var(--deep);color:#fff}
  .wr-ch-num{font:700 12px Unbounded,sans-serif;width:24px;color:var(--muted);font-variant-numeric:tabular-nums;flex-shrink:0}
  .wr-ch-btn.on .wr-ch-num{color:#f0c419}
  .wr-ch-lbl{font-size:14px;font-weight:600;flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .wr-period-pills{display:flex;flex-wrap:wrap;gap:6px}
  .wr-pbtn{
    min-height:38px;padding:7px 12px;border-radius:9px;border:1px solid var(--line);background:var(--soft);
    color:var(--ink);font-size:13px;font-weight:600;cursor:pointer;white-space:nowrap;
  }
  .wr-pbtn.on{background:var(--deep);border-color:var(--deep);color:#f0c419}
  .wr-insights{margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:9px;font-size:13.5px;line-height:1.48;color:var(--ink)}
  .wr-insights li{padding-bottom:9px;border-bottom:1px solid var(--line)}
  .wr-insights li:last-child{border-bottom:none;padding-bottom:0}

  /* Hidden teaser screen */
  .wr-teaser{
    position:relative;max-width:680px;margin:20px auto;border-radius:22px;overflow:hidden;min-height:420px;
    display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;
    padding:36px 24px;color:#fff;background:#091a12;border:1px solid rgba(255,255,255,0.14);
  }
  .wr-teaser img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:.58}
  .wr-teaser-scrim{position:absolute;inset:0;background:radial-gradient(circle at center,rgba(7,22,15,0.55) 0%,rgba(5,16,11,0.92) 85%)}
  .wr-teaser-in{position:relative;z-index:2;max-width:460px;display:flex;flex-direction:column;gap:12px;align-items:center}
  `;
  document.head.appendChild(st);
}

function fmtNum(n: any): string {
  const v = Number(n || 0);
  return Number.isFinite(v) ? v.toLocaleString("ru-RU") : "0";
}

function relTime(ts: any): string {
  const ms = Number(ts || 0);
  if (!ms) return "—";
  const diff = Math.max(0, Date.now() - ms);
  const min = Math.floor(diff / 60000);
  if (min < 2) return "только что";
  if (min < 60) return `${min} мин. назад`;
  const hrs = Math.floor(min / 60);
  if (hrs < 24) return `${hrs} ч. назад`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days} дн. назад`;
  return new Date(ms).toLocaleDateString("ru-RU");
}

function sourceLabel(src: string): string {
  const s = String(src || "").toLowerCase();
  if (s.includes("webapp")) return "Mini App (Telegram)";
  if (s.includes("bot_updates") || s.includes("bot")) return "Бот (/start и сообщения)";
  if (s.includes("club_link")) return "Привязка клуба";
  if (s.includes("unknown") || !s) return "Не указан";
  return src;
}

function blockLabel(key: string): string {
  const k = String(key || "");
  if (k === "community_long") return "Задача общества (длинная)";
  if (k === "community_short") return "Задача общества (короткая)";
  if (k === "interstitial") return "Межстраничная реклама";
  if (k === "rewarded") return "Реклама за награду";
  if (k === "prediction") return "Прогнозы (реклама)";
  return k;
}

function animateCountUps(root: HTMLElement) {
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
  root.querySelectorAll("[data-count-to]").forEach((el) => {
    const target = Number((el as HTMLElement).dataset.countTo || 0);
    const suffix = (el as HTMLElement).dataset.countSuffix || "";
    if (!Number.isFinite(target) || target === 0) return;
    const dur = 520;
    const start = performance.now();
    const tick = (now: number) => {
      if (!el.isConnected) return;
      const p = Math.min(1, (now - start) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      const cur = Math.round(target * eased);
      el.textContent = `${fmtNum(cur)}${suffix}`;
      if (p < 1) requestAnimationFrame(tick);
      else el.textContent = `${fmtNum(target)}${suffix}`;
    };
    requestAnimationFrame(tick);
  });
}

function buildParticlesHtml(periodId: PeriodId): string {
  const parts: string[] = [];
  if (periodId === "winter") {
    for (let i = 0; i < 18; i++) {
      const left = ((i * 37) % 98) + 1;
      const dur = 6 + (i % 5) * 1.4;
      const delay = -(i * 0.7);
      parts.push(`<span class="wr-pt snow" style="left:${left}%;animation-duration:${dur}s;animation-delay:${delay}s"></span>`);
    }
  } else if (periodId === "autumn") {
    for (let i = 0; i < 14; i++) {
      const left = ((i * 41) % 96) + 2;
      const dur = 1.6 + (i % 4) * 0.35;
      const delay = -(i * 0.3);
      parts.push(`<span class="wr-pt rain" style="left:${left}%;animation-duration:${dur}s;animation-delay:${delay}s"></span>`);
    }
  } else {
    for (let i = 0; i < 14; i++) {
      const left = ((i * 43) % 94) + 3;
      const dur = 5 + (i % 4) * 1.6;
      const delay = -(i * 0.8);
      parts.push(`<span class="wr-pt spark" style="left:${left}%;animation-duration:${dur}s;animation-delay:${delay}s"></span>`);
    }
  }
  return parts.join("");
}

/* ───────────────────── 1. АДМИН: ДАШБОРД СТАТИСТИКИ + ЗАПУСК ИТОГОВ ───────────────────── */
async function renderAdminPlatformStatsTab(host: HTMLElement, helpers: AnalyticsHelpers) {
  ensureStyles();
  const { api, e, toast, onConfigChanged } = helpers;

  const paint = (data: any) => {
    if (!host.isConnected) return;
    const hScore = Number(data.healthScore || 0);
    const hColor = hScore >= 75 ? "#22c55e" : hScore >= 45 ? "#f0c419" : "#ef4444";
    const botPct = Number(data.bot?.deliveryPct || 0);
    const botColor = botPct >= 80 ? "#16a34a" : botPct >= 55 ? "#d97706" : "#dc2626";
    const timeline: any[] = Array.isArray(data.timeline) ? data.timeline : [];
    const maxTl = Math.max(1, ...timeline.map((x) => Number(x.total || 0)));
    const wCfg = data.wrappedConfig || { enabled: false, activePeriod: "year", year: new Date().getFullYear(), customMessage: "" };
    const wMeta = PERIOD_LABELS.find((p) => p.id === wCfg.activePeriod) || PERIOD_LABELS[0];

    const subtabs: Array<[typeof ADMIN_STATE.subtab, string]> = [
      ["overview", "Обзор"],
      ["users", "Живые игроки"],
      ["bot", "Бот и рассылки"],
      ["economy", "Матчи и экономика"],
      ["wrapped_ctrl", wCfg.enabled ? "Итоги (открыты)" : "Итоги (скрыты)"],
    ];

    let bodyHtml = "";

    if (ADMIN_STATE.subtab === "wrapped_ctrl") {
      bodyHtml = `
      <div class="aw-ctrl-banner ${wCfg.enabled ? "live" : ""}">
        <div>
          <div style="font:800 17px Unbounded,sans-serif">${wCfg.enabled ? "Итоги открыты для всех" : "Итоги скрыты от пользователей"}</div>
          <div class="small muted" style="margin-top:4px">${wCfg.enabled ? `Активный выпуск: ${e(wMeta.title)} ${e(wCfg.year)} · Кнопка видна в верхнем меню.` : "Вы можете заранее проверить любой период и открыть раздел в нужный момент."}</div>
        </div>
        <button type="button" class="aw-switch ${wCfg.enabled ? "on" : "off"}" id="aw_wr_toggle">
          ${wCfg.enabled ? "Скрыть итоги" : "Запустить для всех"}
        </button>
      </div>

      <div class="aw-card">
        <h3><span>Какой выпуск показать пользователям</span><span class="small muted">выбор сохраняется сразу</span></h3>
        <div class="aw-period-grid">
          ${PERIOD_LABELS.map((p) => `
            <button type="button" class="aw-period-card ${wCfg.activePeriod === p.id ? "on" : ""}" data-aw-pick-period="${p.id}">
              <img src="${PERIOD_BG[p.id]}" alt="${e(p.title)}" referrerpolicy="no-referrer">
              <span class="aw-period-scrim"></span>
              <span class="aw-period-content">
                <div class="aw-period-name">${e(p.short)}</div>
                <div class="aw-period-desc">${e(p.desc)}</div>
              </span>
            </button>
          `).join("")}
        </div>

        <div style="display:grid;grid-template-columns:140px minmax(0,1fr);gap:12px;margin-top:16px;align-items:end">
          <label class="small" style="font-weight:700;display:flex;flex-direction:column;gap:5px">Год выпуска
            <input type="number" id="aw_wr_year" min="2024" max="2035" value="${Number(wCfg.year || new Date().getFullYear())}">
          </label>
          <label class="small" style="font-weight:700;display:flex;flex-direction:column;gap:5px">Подпись на обложке (необязательно)
            <input type="text" id="aw_wr_msg" maxlength="200" placeholder="Например: Спасибо за мощный сезон в VRPL!" value="${e(wCfg.customMessage || "")}">
          </label>
        </div>

        <div class="row" style="gap:8px;margin-top:14px;flex-wrap:wrap">
          <button type="button" class="btn" id="aw_wr_save">Сохранить параметры</button>
          <a class="btn alt" href="#/wrapped/period/${encodeURIComponent(wCfg.activePeriod)}/${encodeURIComponent(String(wCfg.year))}" style="text-decoration:none">Предпросмотр: ${e(wMeta.title)}</a>
        </div>
      </div>

      <div class="aw-card">
        <h3><span>Быстрый предпросмотр любого сезона (только для админа)</span></h3>
        <div class="row" style="gap:8px;flex-wrap:wrap">
          ${PERIOD_LABELS.map((p) => `<a class="btn alt sm" href="#/wrapped/period/${p.id}/${encodeURIComponent(String(wCfg.year))}" style="text-decoration:none">${e(p.title)}</a>`).join("")}
        </div>
      </div>`;
    } else if (ADMIN_STATE.subtab === "overview") {
      bodyHtml = `
      <div class="aw-ctrl-banner ${wCfg.enabled ? "live" : ""}" style="padding:12px 16px">
        <div class="aw-meta-line">
          <b>Персональные итоги:</b>
          <span>${wCfg.enabled ? `Запущены · ${e(wMeta.title)} ${e(wCfg.year)}` : "Скрыты от игроков"}</span>
        </div>
        <div class="row" style="gap:8px">
          <button type="button" class="btn alt sm" id="aw_open_ctrl_btn">Настроить запуск</button>
          <a class="btn sm" href="#/wrapped" style="text-decoration:none;background:#f0c419;color:#0d2f21">Предпросмотр</a>
        </div>
      </div>

      <div class="aw-kpis">
        <div class="aw-kpi accent">
          <div class="aw-kpi-lbl">Онлайн сейчас</div>
          <div class="aw-kpi-val">${fmtNum(data.online?.total)}</div>
          <div class="aw-kpi-sub">Клубы: ${fmtNum(data.online?.clubs)} · Зрители: ${fmtNum(data.online?.guests)}${data.online?.admins ? ` · Админ: ${fmtNum(data.online.admins)}` : ""}</div>
        </div>
        <div class="aw-kpi">
          <div class="aw-kpi-lbl">Пользователей в Telegram</div>
          <div class="aw-kpi-val">${fmtNum(data.users?.tgTotal)}</div>
          <div class="aw-kpi-sub">Владельцев: ${fmtNum(data.users?.tgLinkedClubs)} · Зрителей: ${fmtNum(data.users?.tgViewers)}</div>
        </div>
        <div class="aw-kpi">
          <div class="aw-kpi-lbl">Активные клубы (7 дн.)</div>
          <div class="aw-kpi-val">${fmtNum(data.clubs?.active7d)} <span style="font-size:14px;color:var(--muted);font-weight:700">/ ${fmtNum(data.clubs?.owned)}</span></div>
          <div class="aw-kpi-sub">Занято ${data.clubs?.ownedPct || 0}% лиги · В риске: ${fmtNum(data.clubs?.riskInactive)}</div>
        </div>
        <div class="aw-kpi">
          <div class="aw-kpi-lbl">Доставляемость бота</div>
          <div class="aw-kpi-val">${botPct}%</div>
          <div class="aw-kpi-sub">Доступны: ${fmtNum(data.bot?.active)} · Блок: ${fmtNum(data.bot?.blocked)}</div>
        </div>
      </div>

      <div class="aw-grid-2">
        <div class="aw-card">
          <h3><span>Активность за 14 дней</span><span class="small muted">TG · прогнозы · трансферы · составы</span></h3>
          <div class="aw-bars">
            ${timeline.map((d) => {
              const pct = Math.max(4, Math.round((Number(d.total || 0) / maxTl) * 100));
              const isToday = d === timeline[timeline.length - 1];
              const tip = `${d.label}: ${d.total} (TG: ${d.tgUsers}, прогн.: ${d.predictions}, трансф.: ${d.transfers}, сост.: ${d.lineups})`;
              return `<div class="aw-bar-col" title="${e(tip)}">
                <div class="aw-bar-num">${d.total || ""}</div>
                <div class="aw-bar-fill ${isToday ? "gold" : ""}" style="height:${d.total ? pct : 3}%"></div>
                <div class="aw-bar-lbl">${e(d.label)}</div>
              </div>`;
            }).join("")}
          </div>
        </div>

        <div class="aw-card">
          <h3><span>Индекс здоровья платформы</span><span class="small muted">Сезон ${e(data.season || "")}</span></h3>
          <div class="aw-ring-row">
            <div class="aw-ring" style="background:conic-gradient(${hColor} ${hScore * 3.6}deg, var(--soft) 0)">
              <span class="aw-ring-val">${hScore}</span>
            </div>
            <div style="flex:1;min-width:160px;font-size:13.5px;line-height:1.55;font-variant-numeric:tabular-nums">
              <div><b>Матчей сезона:</b> ${fmtNum(data.league?.seasonDone)} / ${fmtNum(data.league?.seasonTotal)}</div>
              <div><b>Голов забито:</b> ${fmtNum(data.league?.totalGoals)} (средн. ${data.league?.avgGoals || 0}/матч)</div>
              <div><b>Прогнозов:</b> ${fmtNum(data.predictions?.total)} (точность ${data.predictions?.accuracyPct || 0}%)</div>
              <div><b>Просмотров рекламы:</b> ${fmtNum(data.ads?.completed)} (ошибок: ${fmtNum(data.ads?.errorsCount)})</div>
            </div>
          </div>
          ${data.online?.topPages?.length ? `
          <div style="margin-top:12px;padding-top:10px;border-top:1px solid var(--line)">
            <div class="small muted" style="margin-bottom:4px">Сейчас открыто у пользователей:</div>
            <div class="aw-meta-line">
              ${data.online.topPages.map((p: any, i: number) => `${i ? '<span class="aw-meta-sep">·</span>' : ""}<span>${e(p.page)} <b>${p.count}</b></span>`).join("")}
            </div>
          </div>` : ""}
        </div>
      </div>

      <div class="aw-card">
        <h3><span>Заполненность и активность по лигам</span></h3>
        ${(data.clubs?.byLeague || []).map((lg: any) => {
          const ownPct = lg.total ? Math.round((lg.owned / lg.total) * 100) : 0;
          return `<div class="aw-prog-row">
            <div class="aw-prog-top">
              <span><b>${e(lg.label)}</b>${lg.online ? ` <span class="small" style="color:#15803d;font-weight:700">· ${lg.online} онлайн</span>` : ""}</span>
              <span class="small muted">Владельцев: <b>${lg.owned}/${lg.total}</b> (${ownPct}%) · 7 дн.: <b>${lg.active7d}</b></span>
            </div>
            <div class="aw-prog-track"><div class="aw-prog-fill" style="width:${ownPct}%"></div></div>
          </div>`;
        }).join("")}
      </div>`;
    } else if (ADMIN_STATE.subtab === "users") {
      bodyHtml = `
      <div class="aw-kpis">
        <div class="aw-kpi"><div class="aw-kpi-lbl">Активны за 24 ч.</div><div class="aw-kpi-val">${fmtNum(data.users?.active24h)}</div><div class="aw-kpi-sub">Клубов: ${fmtNum(data.clubs?.active24h)}</div></div>
        <div class="aw-kpi"><div class="aw-kpi-lbl">Активны за 7 дн.</div><div class="aw-kpi-val">${fmtNum(data.users?.active7d)}</div><div class="aw-kpi-sub">Клубов: ${fmtNum(data.clubs?.active7d)}</div></div>
        <div class="aw-kpi"><div class="aw-kpi-lbl">Активны за 30 дн.</div><div class="aw-kpi-val">${fmtNum(data.users?.active30d)}</div><div class="aw-kpi-sub">Клубов: ${fmtNum(data.clubs?.active30d)}</div></div>
        <div class="aw-kpi"><div class="aw-kpi-lbl">Активные сессии</div><div class="aw-kpi-val">${fmtNum(data.users?.sessionsTotal)}</div><div class="aw-kpi-sub">Входов за 24 ч.: ${fmtNum(data.users?.sessions24h)}</div></div>
      </div>

      <div class="aw-grid-2">
        <div class="aw-card">
          <h3><span>Топ живых владельцев клубов</span></h3>
          <div class="wrap">
            <table>
              <thead><tr><th>Клуб</th><th>Сост.</th><th>Трансф.</th><th>Прогн.</th><th>Был</th><th></th></tr></thead>
              <tbody>
                ${(data.topOwners || []).length ? data.topOwners.map((r: any) => `<tr>
                  <td class="l"><div class="t-cell">${r.teamLogo ? `<img class="t-logo" src="${e(r.teamLogo)}" alt="">` : ""}<div><div style="font-weight:700">${e(r.teamName)}${r.online ? ` <span class="small" style="color:#15803d">· онлайн</span>` : ""}</div><div class="small muted">${e(r.ownerName)}${r.tgLinked ? " · TG" : ""}</div></div></div></td>
                  <td><b>${r.manualLineups}</b></td>
                  <td>${r.transfers}</td>
                  <td>${r.predictions}</td>
                  <td class="small muted">${relTime(r.lastSeenAt)}</td>
                  <td><button type="button" class="btn alt sm" data-aw-wrap-team="${e(r.teamId)}">Итоги</button></td>
                </tr>`).join("") : `<tr><td colspan="6" class="empty">Пока нет данных об активности владельцев</td></tr>`}
              </tbody>
            </table>
          </div>
        </div>

        <div class="aw-card">
          <h3><span>Топ зрителей и прогнозистов</span></h3>
          <div class="wrap">
            <table>
              <thead><tr><th>Зритель</th><th>Прогн.</th><th>Угадал</th><th>Очки</th><th>Бот</th><th></th></tr></thead>
              <tbody>
                ${(data.topViewers || []).length ? data.topViewers.map((v: any) => `<tr>
                  <td class="l"><b>${e(v.displayName)}</b>${v.username ? `<div class="small muted">@${e(v.username)}</div>` : ""}</td>
                  <td>${v.predictions}</td>
                  <td>${v.predWon}</td>
                  <td><b>${v.predPoints}</b></td>
                  <td class="small" style="font-weight:700;color:${v.blockedBot ? "#991b1b" : "#166534"}">${v.blockedBot ? "Блок" : "Активен"}</td>
                  <td><button type="button" class="btn alt sm" data-aw-wrap-tg="${e(v.tgId)}">Итоги</button></td>
                </tr>`).join("") : `<tr><td colspan="6" class="empty">Пока нет зрителей в базе Telegram</td></tr>`}
              </tbody>
            </table>
          </div>
        </div>
      </div>`;
    } else if (ADMIN_STATE.subtab === "bot") {
      bodyHtml = `
      <div class="aw-kpis">
        <div class="aw-kpi"><div class="aw-kpi-lbl">База Telegram-бота</div><div class="aw-kpi-val">${fmtNum(data.bot?.total)}</div><div class="aw-kpi-sub">Уникальных TG ID</div></div>
        <div class="aw-kpi"><div class="aw-kpi-lbl">Доступны для рассылки</div><div class="aw-kpi-val" style="color:#15803d">${fmtNum(data.bot?.active)}</div><div class="aw-kpi-sub">Доставляемость: ${botPct}%</div></div>
        <div class="aw-kpi"><div class="aw-kpi-lbl">Заблокировали бота</div><div class="aw-kpi-val" style="color:#dc2626">${fmtNum(data.bot?.blocked)}</div><div class="aw-kpi-sub">Не получают сообщения</div></div>
        <div class="aw-kpi"><div class="aw-kpi-lbl">Пропуски Flyero</div><div class="aw-kpi-val">${fmtNum(data.bot?.flyeroActive)}</div><div class="aw-kpi-sub">Всего: ${fmtNum(data.bot?.flyeroTotal)}</div></div>
      </div>

      <div class="aw-grid-2">
        <div class="aw-card">
          <h3><span>Состояние базы бота</span></h3>
          <div class="aw-ring-row">
            <div class="aw-ring" style="background:conic-gradient(${botColor} ${botPct * 3.6}deg, #fee2e2 0)">
              <span class="aw-ring-val">${botPct}%</span>
            </div>
            <div style="flex:1;min-width:150px">
              <div class="aw-prog-row">
                <div class="aw-prog-top"><span>Активные</span><b>${fmtNum(data.bot?.active)}</b></div>
                <div class="aw-prog-track"><div class="aw-prog-fill" style="width:${botPct}%"></div></div>
              </div>
              <div class="aw-prog-row">
                <div class="aw-prog-top"><span>Заблокировали</span><b>${fmtNum(data.bot?.blocked)}</b></div>
                <div class="aw-prog-track"><div class="aw-prog-fill red" style="width:${Math.max(0, 100 - botPct)}%"></div></div>
              </div>
            </div>
          </div>
          <div style="margin-top:14px;padding-top:12px;border-top:1px solid var(--line)">
            <div class="small muted" style="font-weight:700;margin-bottom:6px">Источники пользователей:</div>
            ${(data.bot?.sources || []).length ? (data.bot.sources.map((s: any) => {
              const sp = data.bot.total ? Math.round((s.count / data.bot.total) * 100) : 0;
              return `<div class="aw-prog-row">
                <div class="aw-prog-top"><span>${e(sourceLabel(s.source))}</span><span><b>${s.count}</b> (${sp}%)</span></div>
                <div class="aw-prog-track"><div class="aw-prog-fill gold" style="width:${sp}%"></div></div>
              </div>`;
            }).join("")) : `<div class="small muted">Данных по источникам пока нет</div>`}
          </div>
        </div>

        <div class="aw-card">
          <h3><span>Рассылки и сообщения админа</span></h3>
          <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-bottom:12px">
            <div style="background:var(--soft);border-radius:10px;padding:12px">
              <div class="small muted">Всего рассылок</div>
              <div style="font:800 22px Unbounded,sans-serif;color:var(--deep);font-variant-numeric:tabular-nums">${fmtNum(data.bot?.broadcastsCount)}</div>
            </div>
            <div style="background:var(--soft);border-radius:10px;padding:12px">
              <div class="small muted">Доставлено сообщений</div>
              <div style="font:800 22px Unbounded,sans-serif;color:#15803d;font-variant-numeric:tabular-nums">${fmtNum(data.bot?.messagesSent)}</div>
            </div>
          </div>
          <div style="background:var(--soft);border-radius:10px;padding:12px;font-size:13px">
            ${data.bot?.lastBroadcast
              ? `<div><b>Последняя рассылка:</b> ${relTime(data.bot.lastBroadcast.at)}</div>
                 <div class="small muted" style="margin-top:3px">Успешно: <b>${data.bot.lastBroadcast.sent}</b> · Ошибок: <b>${data.bot.lastBroadcast.failed}</b></div>
                 ${data.bot.lastBroadcast.preview ? `<div style="margin-top:6px;font-style:italic;color:var(--ink);overflow-wrap:anywhere">«${e(data.bot.lastBroadcast.preview)}»</div>` : ""}`
              : `<div class="muted">Рассылки через админку ещё не отправлялись.</div>`}
          </div>
        </div>
      </div>`;
    } else {
      bodyHtml = `
      <div class="aw-kpis">
        <div class="aw-kpi"><div class="aw-kpi-lbl">Матчей в сезоне</div><div class="aw-kpi-val">${fmtNum(data.league?.seasonDone)} <span style="font-size:14px;color:var(--muted)">/ ${fmtNum(data.league?.seasonTotal)}</span></div><div class="aw-kpi-sub">Тех. поражений: ${fmtNum(data.league?.seasonTech)} · Всего: ${fmtNum(data.league?.fixturesAllTime)}</div></div>
        <div class="aw-kpi"><div class="aw-kpi-lbl">Забито голов</div><div class="aw-kpi-val">${fmtNum(data.league?.totalGoals)}</div><div class="aw-kpi-sub">В среднем за матч: ${data.league?.avgGoals || 0}</div></div>
        <div class="aw-kpi"><div class="aw-kpi-lbl">Прогнозы игроков</div><div class="aw-kpi-val">${fmtNum(data.predictions?.total)}</div><div class="aw-kpi-sub">Точность: ${data.predictions?.accuracyPct || 0}% · Игроков: ${fmtNum(data.predictions?.uniquePredictors)}</div></div>
        <div class="aw-kpi"><div class="aw-kpi-lbl">Просмотры рекламы</div><div class="aw-kpi-val">${fmtNum(data.ads?.completed)}</div><div class="aw-kpi-sub">Одобрено: ${fmtNum(data.ads?.approved)} · Ошибок: ${fmtNum(data.ads?.errorsCount)}</div></div>
      </div>

      <div class="aw-grid-2">
        <div class="aw-card">
          <h3><span>База экосистемы</span></h3>
          <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;font-size:13.5px;font-variant-numeric:tabular-nums">
            <div style="background:var(--soft);padding:10px;border-radius:8px"><span class="muted small">Клубов</span><div style="font-weight:800;font-size:18px">${fmtNum(data.clubs?.total)}</div></div>
            <div style="background:var(--soft);padding:10px;border-radius:8px"><span class="muted small">Футболистов</span><div style="font-weight:800;font-size:18px">${fmtNum(data.league?.playersTotal)}</div></div>
            <div style="background:var(--soft);padding:10px;border-radius:8px"><span class="muted small">Трансферов / заявок</span><div style="font-weight:800;font-size:18px">${fmtNum(data.league?.transfersTotal)} / ${fmtNum(data.league?.transferRequests)}</div></div>
            <div style="background:var(--soft);padding:10px;border-radius:8px"><span class="muted small">Товарняков / судей</span><div style="font-weight:800;font-size:18px">${fmtNum(data.league?.friendlyRequests)} / ${fmtNum(data.league?.refereesTotal)}</div></div>
            <div style="background:var(--soft);padding:10px;border-radius:8px"><span class="muted small">Персонал / стадионы</span><div style="font-weight:800;font-size:18px">${fmtNum(data.league?.staffTotal)} / ${fmtNum(data.league?.stadiumsTotal)}</div></div>
            <div style="background:var(--soft);padding:10px;border-radius:8px"><span class="muted small">Очков в прогнозах</span><div style="font-weight:800;font-size:18px">${fmtNum(data.predictions?.pointsAwarded)}</div></div>
          </div>
          ${data.league?.highestScoring ? `<div style="margin-top:10px;padding-top:10px;border-top:1px solid var(--line);font-size:13px">
            <b>Самый результативный матч:</b> <a href="#/match/${e(data.league.highestScoring.id)}">${e(data.league.highestScoring.homeName)} ${e(data.league.highestScoring.score)} ${e(data.league.highestScoring.awayName)}</a> (${data.league.highestScoring.total} голов)
          </div>` : ""}
        </div>

        <div class="aw-card">
          <h3><span>Рекламные блоки</span></h3>
          ${(data.ads?.blocks || []).length ? `<div class="wrap"><table>
            <thead><tr><th>Блок</th><th>Показ.</th><th>Одобр.</th><th>Отказ</th></tr></thead>
            <tbody>
              ${data.ads.blocks.map((b: any) => `<tr>
                <td class="l"><b>${e(blockLabel(b.key))}</b></td>
                <td>${fmtNum(b.completed)}</td>
                <td style="color:#15803d;font-weight:700">${fmtNum(b.approved)}</td>
                <td style="color:#b91c1c">${fmtNum(b.declined)}</td>
              </tr>`).join("")}
            </tbody>
          </table></div>` : `<div class="empty">Статистика по рекламным блокам пока пуста.</div>`}
        </div>
      </div>`;
    }

    host.innerHTML = `
      <div class="aw-wrap">
        <div class="aw-head">
          <div>
            <h2 class="aw-head-title">Статистика платформы и бота</h2>
            <div class="aw-head-sub">Живые игроки · Telegram-бот · Рассылки · Управление выпуском итогов · Сезон ${e(data.season || "")}</div>
          </div>
          <div class="row" style="gap:8px">
            <a class="btn alt sm" href="#/preview-recovery" style="background:rgba(255,255,255,0.12);color:#fff;border-color:rgba(255,255,255,0.28);text-decoration:none">Экран сбоя входа</a>
            <button type="button" class="btn alt sm" id="aw_refresh_btn" style="background:rgba(255,255,255,0.12);color:#fff;border-color:rgba(255,255,255,0.28)">Обновить</button>
          </div>
        </div>
        <div class="aw-subtabs">
          ${subtabs.map(([k, t]) => `<button type="button" class="aw-subtab ${ADMIN_STATE.subtab === k ? "on" : ""}" data-aw-tab="${k}">${t}</button>`).join("")}
        </div>
        ${bodyHtml}
      </div>
    `;

    host.querySelectorAll("[data-aw-tab]").forEach((btn) => {
      (btn as HTMLButtonElement).onclick = () => {
        ADMIN_STATE.subtab = (btn as HTMLButtonElement).dataset.awTab as any;
        paint(data);
      };
    });

    const openCtrl = host.querySelector("#aw_open_ctrl_btn") as HTMLButtonElement | null;
    if (openCtrl) {
      openCtrl.onclick = () => {
        ADMIN_STATE.subtab = "wrapped_ctrl";
        paint(data);
      };
    }

    const saveWrappedCfg = async (patch: any, msg: string) => {
      try {
        const res = await api("/admin/wrapped/config", patch);
        data.wrappedConfig = res.config;
        ADMIN_STATE.cache = data;
        if (onConfigChanged) onConfigChanged(res.config);
        paint(data);
        toast(msg);
      } catch (err: any) {
        toast(err?.message || "Ошибка сохранения настроек", true);
      }
    };

    const toggleBtn = host.querySelector("#aw_wr_toggle") as HTMLButtonElement | null;
    if (toggleBtn) {
      toggleBtn.onclick = () => {
        const next = !wCfg.enabled;
        saveWrappedCfg(
          { enabled: next },
          next ? "Итоги открыты для всех пользователей" : "Итоги скрыты от пользователей"
        );
      };
    }

    host.querySelectorAll("[data-aw-pick-period]").forEach((b) => {
      (b as HTMLButtonElement).onclick = () => {
        const pid = (b as HTMLButtonElement).dataset.awPickPeriod as PeriodId;
        const lbl = PERIOD_LABELS.find((x) => x.id === pid)?.title || pid;
        saveWrappedCfg({ activePeriod: pid }, `Выбран выпуск: ${lbl}`);
      };
    });

    const saveBtn = host.querySelector("#aw_wr_save") as HTMLButtonElement | null;
    if (saveBtn) {
      saveBtn.onclick = () => {
        const yr = Number((host.querySelector("#aw_wr_year") as HTMLInputElement | null)?.value || wCfg.year);
        const msg = (host.querySelector("#aw_wr_msg") as HTMLInputElement | null)?.value || "";
        saveWrappedCfg({ year: yr, customMessage: msg }, "Параметры итогов сохранены");
      };
    }

    const refBtn = host.querySelector("#aw_refresh_btn") as HTMLButtonElement | null;
    if (refBtn) {
      refBtn.onclick = async () => {
        refBtn.disabled = true;
        refBtn.textContent = "Обновление…";
        try {
          const fresh = await api("/admin/platform-stats");
          ADMIN_STATE.cache = fresh;
          paint(fresh);
          toast("Статистика обновлена");
        } catch (err: any) {
          toast(err?.message || "Не удалось обновить", true);
          refBtn.disabled = false;
          refBtn.textContent = "Обновить";
        }
      };
    }
    host.querySelectorAll("[data-aw-wrap-team]").forEach((b) => {
      (b as HTMLButtonElement).onclick = () => {
        const tid = (b as HTMLButtonElement).dataset.awWrapTeam || "";
        window.location.hash = `#/wrapped/team/${encodeURIComponent(tid)}`;
      };
    });
    host.querySelectorAll("[data-aw-wrap-tg]").forEach((b) => {
      (b as HTMLButtonElement).onclick = () => {
        const tg = (b as HTMLButtonElement).dataset.awWrapTg || "";
        window.location.hash = `#/wrapped/tg/${encodeURIComponent(tg)}`;
      };
    });
  };

  host.innerHTML = `<div class="panel"><div class="empty">Собираем статистику платформы и бота…</div></div>`;
  try {
    const data = await api("/admin/platform-stats");
    ADMIN_STATE.cache = data;
    paint(data);
  } catch (err: any) {
    host.innerHTML = `<div class="panel warn">${e(err?.message || "Ошибка загрузки статистики")}</div>`;
  }
}

/* ───────────────────── 2. ГЕНЕРАЦИЯ PNG-ОТКРЫТКИ С СЕЗОННЫМ ФОНОМ ───────────────────── */
function loadImageSafe(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

async function drawWrappedCardPng(data: any): Promise<Blob | null> {
  try {
    const periodId: PeriodId = (data.period?.id || "year") as PeriodId;
    const accent = PERIOD_ACCENT[periodId] || "#f0c419";
    const W = 1080;
    const H = 1350;
    const cv = document.createElement("canvas");
    cv.width = W;
    cv.height = H;
    const c = cv.getContext("2d");
    if (!c) return null;

    // Base gradient
    const bg = c.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, "#061910");
    bg.addColorStop(1, "#123e2a");
    c.fillStyle = bg;
    c.fillRect(0, 0, W, H);

    // Seasonal photo backdrop
    const bgImg = await loadImageSafe(PERIOD_BG[periodId]);
    if (bgImg) {
      const ratio = Math.max(W / bgImg.width, H / bgImg.height);
      const dw = bgImg.width * ratio;
      const dh = bgImg.height * ratio;
      c.drawImage(bgImg, (W - dw) / 2, (H - dh) / 2, dw, dh);
    }

    // Scrim for sharp legibility
    const scrim = c.createLinearGradient(0, 0, 0, H);
    scrim.addColorStop(0, "rgba(5,16,11,0.88)");
    scrim.addColorStop(0.45, "rgba(5,16,11,0.58)");
    scrim.addColorStop(1, "rgba(5,16,11,0.95)");
    c.fillStyle = scrim;
    c.fillRect(0, 0, W, H);

    const roundRect = (x: number, y: number, w: number, h: number, r: number) => {
      c.beginPath();
      c.moveTo(x + r, y);
      c.arcTo(x + w, y, x + w, y + h, r);
      c.arcTo(x + w, y + h, x, y + h, r);
      c.arcTo(x, y + h, x, y, r);
      c.arcTo(x, y, x + w, y, r);
      c.closePath();
    };

    // Thin editorial frame
    c.strokeStyle = "rgba(255,255,255,0.22)";
    c.lineWidth = 3;
    c.strokeRect(48, 48, W - 96, H - 96);

    const pTitle = String(data.period?.title || "Итоги года").toUpperCase();
    c.fillStyle = accent;
    c.font = "800 30px Unbounded, system-ui, sans-serif";
    c.fillText(`ВИРТ РПЛ · ${pTitle}`, 92, 130);

    c.fillStyle = "#cfe3d6";
    c.font = "600 26px Onest, system-ui, sans-serif";
    c.fillText(`${data.period?.dateLabel || data.year} · Сезон ${data.season || ""}`, 92, 178);

    c.fillStyle = "#ffffff";
    c.font = "800 56px Unbounded, system-ui, sans-serif";
    const mainTitle = String(data.club?.name || data.identity?.displayName || "Участник").slice(0, 20);
    c.fillText(mainTitle, 92, 298);

    c.fillStyle = accent;
    c.font = "700 34px Onest, system-ui, sans-serif";
    c.fillText(String(data.archetype?.title || "Голос лиги"), 92, 358);

    const items: Array<[string, string]> = [];
    if (data.club) {
      items.push(["Место в таблице", data.club.position ? `${data.club.position} из ${data.club.totalInLeague || "—"}` : "—"]);
      items.push(["Победы / Ничьи / Пор.", `${data.club.wins} / ${data.club.draws} / ${data.club.losses}`]);
      items.push(["Забито : Пропущено", `${data.club.gf} : ${data.club.ga}`]);
      items.push(["Составов вручную", String(data.activity?.manualLineups || 0)]);
    } else {
      items.push(["Прогнозов сделано", String(data.predictions?.total || 0)]);
      items.push(["Угадано", String(data.predictions?.won || 0)]);
    }
    items.push(["Очки прогнозов", String(data.predictions?.points || 0)]);
    items.push(["Точность прогнозов", `${data.predictions?.accuracyPct || 0}%`]);

    const cardW = 428;
    const cardH = 192;
    items.slice(0, 6).forEach(([k, v], idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const x = 92 + col * (cardW + 40);
      const y = 436 + row * (cardH + 30);
      roundRect(x, y, cardW, cardH, 20);
      c.fillStyle = "rgba(8,22,16,0.68)";
      c.fill();
      c.strokeStyle = "rgba(255,255,255,0.18)";
      c.lineWidth = 2;
      c.stroke();

      c.fillStyle = "#c1d8ca";
      c.font = "600 22px Onest, system-ui, sans-serif";
      c.fillText(k, x + 32, y + 62);

      c.fillStyle = col === 1 && row === 2 ? accent : "#ffffff";
      c.font = "800 48px Unbounded, system-ui, sans-serif";
      c.fillText(v, x + 32, y + 136);
    });

    let footerLine = String(data.archetype?.subtitle || "");
    if (data.club?.bestWin) {
      footerLine = `Лучшая победа: ${data.club.bestWin.score} над «${data.club.bestWin.oppName}»`;
    } else if (data.predictions?.bestOdd) {
      footerLine = `Лучший коэффициент в прогнозах: ${data.predictions.bestOdd.toFixed(2)}`;
    }
    c.fillStyle = accent;
    c.font = "700 28px Onest, system-ui, sans-serif";
    c.fillText(footerLine.slice(0, 48), 92, 1180);

    c.fillStyle = "rgba(220,235,226,0.78)";
    c.font = "600 24px Onest, system-ui, sans-serif";
    c.fillText("VRPL · Персональные итоги", 92, 1246);

    return await new Promise((resolve) => cv.toBlob((blob) => resolve(blob), "image/png"));
  } catch {
    return null;
  }
}

/* ───────────────────── 3. ПОЛЬЗОВАТЕЛЬ: ИНТЕРАКТИВНЫЕ STORIES ───────────────────── */
async function renderWrappedPage(
  app: HTMLElement,
  helpers: AnalyticsHelpers,
  initialParams?: { teamId?: string; tgId?: string; period?: string; year?: string }
) {
  if (ACTIVE_CLEANUP) {
    ACTIVE_CLEANUP();
    ACTIVE_CLEANUP = null;
  }
  ensureStyles();
  const { api, e, toast, isAdmin } = helpers;

  const qs = new URLSearchParams();
  if (initialParams?.teamId) qs.set("teamId", initialParams.teamId);
  if (initialParams?.tgId) qs.set("tgId", initialParams.tgId);
  if (initialParams?.period) qs.set("period", initialParams.period);
  if (initialParams?.year) qs.set("year", initialParams.year);
  const url = "/wrapped/me" + (qs.toString() ? `?${qs.toString()}` : "");

  app.innerHTML = `<div class="panel"><div class="empty">Собираем вашу историю…</div></div>`;

  let data: any;
  try {
    data = await api(url);
  } catch (err: any) {
    app.innerHTML = `<div class="panel warn">${e(err?.message || "Не удалось загрузить итоги")}</div>`;
    return;
  }

  // Hidden teaser screen for regular users
  if (data.hidden) {
    const pid: PeriodId = (data.config?.activePeriod || "year") as PeriodId;
    app.innerHTML = `
      <div class="wr-teaser">
        <img src="${PERIOD_BG[pid]}" alt="VRPL" referrerpolicy="no-referrer">
        <div class="wr-teaser-scrim"></div>
        <div class="wr-teaser-in">
          <div style="font-size:13px;font-weight:700;color:${PERIOD_ACCENT[pid]}">VRPL</div>
          <h1 style="font:800 28px Unbounded,sans-serif;margin:0;text-wrap:balance">${e(data.config?.periodTitle || "Итоги")} скоро откроются</h1>
          <p style="font-size:15px;line-height:1.5;color:rgba(235,245,239,0.9);margin:0">${e(data.message || "Администратор запустит выпуск в нужный момент.")}</p>
          <a href="#/" class="btn" style="background:${PERIOD_ACCENT[pid]};color:#0b1f16;text-decoration:none;margin-top:8px;min-height:44px;display:inline-flex;align-items:center">Вернуться на главную</a>
        </div>
      </div>
    `;
    return;
  }

  const periodId: PeriodId = (data.period?.id || "year") as PeriodId;
  const accent = data.period?.accent || PERIOD_ACCENT[periodId] || "#f0c419";
  const bgUrl = PERIOD_BG[periodId];
  const fallbackGrad = PERIOD_FALLBACK_GRAD[periodId];
  const club = data.club;
  const pred = data.predictions || {};
  const act = data.activity || {};
  const arch = data.archetype || { tag: "Лига", title: "Голос живой лиги", subtitle: "" };
  const achievements: any[] = Array.isArray(data.achievements) ? data.achievements : [];
  const insights: string[] = Array.isArray(data.insights) ? data.insights : [];

  type Slide = { label: string; html: string };
  const slides: Slide[] = [];

  // 1. Cover
  slides.push({
    label: data.period?.title || "Итоги",
    html: `
      <div class="wr-kicker">${e(data.period?.title || "Итоги года")} · ${e(data.period?.dateLabel || data.year)}</div>
      <div>
        ${club?.logo
          ? `<img class="wr-cover-crest" src="${e(club.logo)}" alt="${e(club.name)}" referrerpolicy="no-referrer">`
          : data.identity?.photoUrl
            ? `<img class="wr-cover-crest round" src="${e(data.identity.photoUrl)}" alt="" referrerpolicy="no-referrer">`
            : `<div class="wr-cover-crest" style="font:800 28px Unbounded,sans-serif;color:${accent}">${e(String(data.identity?.displayName || "Р").slice(0, 1).toUpperCase())}</div>`}
      </div>
      <h1 class="wr-h1">${e(club?.name || data.identity?.displayName || "Ваш сезон")}</h1>
      <p class="wr-lead">Сезон ${e(data.season || "")}. Собрали главные цифры, матчи, героев и личные рекорды за этот период.</p>
      ${data.config?.customMessage ? `<div class="wr-greeting">«${e(data.config.customMessage)}»</div>` : ""}
      ${data.period?.isFallbackSeason ? `<div style="font-size:12px;color:rgba(220,235,226,0.72)">По календарю периода матчей пока нет — показаны данные текущего сезона.</div>` : ""}
    `,
  });

  if (club) {
    // 2. Pulse & Form
    const totalRes = Math.max(1, club.homeWins + club.awayWins);
    const homePct = Math.round((club.homeWins / totalRes) * 100);
    const formList: any[] = Array.isArray(club.formRecent) ? club.formRecent : [];
    slides.push({
      label: "Пульс и форма",
      html: `
        <div class="wr-kicker">Динамика результатов</div>
        <div class="wr-mega" data-count-to="${club.points}">0</div>
        <p class="wr-lead">${club.position ? `${club.position}-е место в таблице` : "Набранные очки"} · ${club.played} матчей · ${club.winRate}% побед</p>
        <div class="wr-metrics">
          <div class="wr-metric"><div class="k">Победы / Ничьи / Пор.</div><div class="v">${club.wins} / ${club.draws} / ${club.losses}</div></div>
          <div class="wr-metric"><div class="k">Забито : Пропущено</div><div class="v acc">${club.gf}:${club.ga}</div></div>
        </div>
        ${formList.length ? `
        <div>
          <div style="font-size:12px;color:rgba(220,235,226,0.78);margin-bottom:6px">Последние результаты периода</div>
          <div class="wr-form">
            ${formList.map((f) => `<span class="wr-form-dot ${f.res}" title="${e(`${f.score} против ${f.oppName}`)}">${f.res === "W" ? "В" : f.res === "D" ? "Н" : "П"}</span>`).join("")}
          </div>
        </div>` : ""}
        <div class="wr-split">
          <div style="display:flex;justify-content:space-between;font-size:12px;color:rgba(225,240,231,0.85);font-variant-numeric:tabular-nums">
            <span>Дома побед: <b>${club.homeWins}</b></span>
            <span>В гостях побед: <b>${club.awayWins}</b></span>
          </div>
          <div class="wr-split-bar"><i style="width:${homePct}%"></i><b style="width:${100 - homePct}%"></b></div>
        </div>
      `,
    });

    // 3. Monthly Timeline
    const ms: any[] = Array.isArray(club.monthlySeries) ? club.monthlySeries : [];
    const maxPts = Math.max(1, ...ms.map((m) => Number(m.pts || 0)));
    slides.push({
      label: "Хроника по месяцам",
      html: `
        <div class="wr-kicker">Ритм ${e(data.period?.genitive || "периода")}</div>
        <h2 class="wr-h2">${club.peakMonth ? `Пик — ${e(club.peakMonth.fullLabel)}` : "Календарь очков"}</h2>
        <p class="wr-lead">${club.peakMonth ? `${club.peakMonth.pts} очк. в ${club.peakMonth.played} играх · разница ${club.peakMonth.gf}:${club.peakMonth.ga}` : "Распределение набранных очков по месяцам."}</p>
        <div class="wr-mbars">
          ${ms.map((m) => {
            const h = m.pts ? Math.max(10, Math.round((m.pts / maxPts) * 100)) : 3;
            const isPeak = club.peakMonth && club.peakMonth.key === m.key && m.pts > 0;
            return `<div class="wr-mcol" title="${e(`${m.fullLabel}: ${m.pts} очк., ${m.gf}:${m.ga}`)}">
              <div class="wr-mval">${m.pts || ""}</div>
              <div class="wr-mfill ${isPeak ? "peak" : ""}" style="height:${h}%"></div>
              <div class="wr-mlbl">${e(m.label)}</div>
            </div>`;
          }).join("")}
        </div>
        <div class="wr-metrics">
          <div class="wr-metric"><div class="k">Сухих матчей</div><div class="v" data-count-to="${club.cleanSheets}">0</div></div>
          <div class="wr-metric"><div class="k">Серия побед</div><div class="v acc" data-count-to="${club.bestWinStreak}">0</div></div>
        </div>
      `,
    });

    // 4. Heroes & Top Matches
    const scorers: any[] = Array.isArray(club.topScorers) ? club.topScorers : [];
    const rated: any[] = Array.isArray(club.topRated) ? club.topRated : [];
    slides.push({
      label: "Герои клуба",
      html: `
        <div class="wr-kicker">Главные лица команды</div>
        <h2 class="wr-h2">Кто решал эпизоды</h2>
        ${scorers.length ? `
        <div>
          <div style="font-size:12px;color:var(--wr-accent);font-weight:700;margin-bottom:4px">Бомбардиры</div>
          <div class="wr-list">
            ${scorers.map((p, i) => `<div class="wr-row"><span class="wr-row-idx">0${i + 1}</span><span class="wr-row-name">${e(p.name)}</span><span class="wr-row-val">${p.goals} гол.</span></div>`).join("")}
          </div>
        </div>` : `<p class="wr-lead">Данные по бомбардирам появятся после следующих туров.</p>`}
        ${rated.length ? `
        <div>
          <div style="font-size:12px;color:rgba(220,235,226,0.8);font-weight:700;margin-bottom:4px">Лучшие оценки</div>
          <div class="wr-list">
            ${rated.slice(0, 2).map((p, i) => `<div class="wr-row"><span class="wr-row-idx">0${i + 1}</span><span class="wr-row-name">${e(p.name)}</span><span class="wr-row-val">${p.avg.toFixed(2)}</span></div>`).join("")}
          </div>
        </div>` : ""}
        ${club.bestWin ? `<div style="font-size:13.5px;color:rgba(255,255,255,0.92);padding-top:8px;border-top:1px solid rgba(255,255,255,0.16)">Ярчайшая победа: <b>${e(club.bestWin.score)}</b> против «${e(club.bestWin.oppName)}»</div>` : ""}
      `,
    });

    // 5. Rivalries & Character
    slides.push({
      label: "Соперники и характер",
      html: `
        <div class="wr-kicker">Дуэли периода</div>
        <h2 class="wr-h2">С кем было жарче всего</h2>
        <div class="wr-metrics">
          <div class="wr-metric">
            <div class="k">Любимый соперник</div>
            <div class="v acc" style="font-size:17px">${club.favoriteOpponent ? e(club.favoriteOpponent.oppName) : "—"}</div>
            ${club.favoriteOpponent ? `<div style="font-size:12px;color:rgba(220,235,226,0.8);margin-top:3px">${club.favoriteOpponent.wins} побед · ${club.favoriteOpponent.gf}:${club.favoriteOpponent.ga}</div>` : ""}
          </div>
          <div class="wr-metric">
            <div class="k">Неудобный соперник</div>
            <div class="v" style="font-size:17px">${club.nemesisOpponent ? e(club.nemesisOpponent.oppName) : "—"}</div>
            ${club.nemesisOpponent ? `<div style="font-size:12px;color:rgba(220,235,226,0.8);margin-top:3px">${club.nemesisOpponent.losses} поражений · ${club.nemesisOpponent.gf}:${club.nemesisOpponent.ga}</div>` : ""}
          </div>
        </div>
        ${club.hottestMatch ? `
        <div style="padding-top:12px;border-top:1px solid rgba(255,255,255,0.16)">
          <div style="font-size:12px;color:rgba(220,235,226,0.78)">Самый голевой триллер</div>
          <div style="font:800 22px Unbounded,sans-serif;margin-top:4px;color:#fff">${e(club.hottestMatch.score)} · ${e(club.hottestMatch.oppName)}</div>
          <div style="font-size:13px;color:var(--wr-accent);margin-top:2px">${club.hottestMatch.total} голов за один матч</div>
        </div>` : ""}
        <div class="wr-metrics">
          <div class="wr-metric"><div class="k">Без поражений подряд</div><div class="v">${club.bestUnbeatenStreak}</div></div>
          <div class="wr-metric"><div class="k">Триллеров (5+ голов)</div><div class="v">${club.thrillers}</div></div>
        </div>
      `,
    });
  }

  // 6. Management & Achievements
  slides.push({
    label: "Стиль и награды",
    html: `
      <div class="wr-kicker">За пределами табло</div>
      ${club ? `<div class="wr-mega">Топ-${act.topPercent || 50}%</div>
      <p class="wr-lead">По управленческой активности среди ${act.totalClubs || 0} клубов${act.rank ? ` (место ${act.rank})` : ""}.</p>` : `<h2 class="wr-h2">Ваша активность</h2>`}
      <div class="wr-metrics">
        ${club ? `
          <div class="wr-metric"><div class="k">Составов вручную</div><div class="v acc" data-count-to="${act.manualLineups || 0}">0</div></div>
          <div class="wr-metric"><div class="k">Трансферов и заявок</div><div class="v" data-count-to="${act.transfersCount || 0}">0</div></div>
        ` : `
          <div class="wr-metric"><div class="k">Прогнозов сделано</div><div class="v acc" data-count-to="${pred.total || 0}">0</div></div>
          <div class="wr-metric"><div class="k">Интервью</div><div class="v" data-count-to="${act.interviewsCount || 0}">0</div></div>
        `}
      </div>
      ${achievements.length ? `
      <div class="wr-medals">
        ${achievements.slice(0, 4).map((m) => `<div class="wr-medal"><div class="wr-medal-t">${e(m.title)}</div><div class="wr-medal-d">${e(m.detail)}</div></div>`).join("")}
      </div>` : `<p class="wr-lead">Продолжайте играть — здесь появятся ваши личные достижения за период.</p>`}
    `,
  });

  // 7. Predictions
  slides.push({
    label: "Лига прогнозов",
    html: `
      <div class="wr-kicker">Интуиция на тур</div>
      <div style="display:flex;align-items:center;gap:18px;flex-wrap:wrap">
        <div class="wr-ring" style="background:conic-gradient(${accent} ${(pred.accuracyPct || 0) * 3.6}deg, rgba(255,255,255,0.16) 0)">
          <span data-count-to="${pred.accuracyPct || 0}" data-count-suffix="%">0%</span>
        </div>
        <div style="flex:1;min-width:140px">
          <h2 class="wr-h2">Точность</h2>
          <p class="wr-lead" style="margin-top:6px">${pred.total ? `${pred.won} угадано из ${pred.won + pred.lost}${pred.rank ? ` · место ${pred.rank} из ${pred.totalPlayers}` : ""}` : "Прогнозов в этом периоде пока нет."}</p>
        </div>
      </div>
      <div class="wr-metrics">
        <div class="wr-metric"><div class="k">Очков заработано</div><div class="v acc" data-count-to="${pred.points || 0}">0</div></div>
        <div class="wr-metric"><div class="k">Лучший коэффициент</div><div class="v">${pred.bestOdd ? pred.bestOdd.toFixed(2) : "—"}</div></div>
      </div>
      ${pred.bestMatch ? `<div style="font-size:13px;color:rgba(255,255,255,0.88)">Самый громкий заход: <b>${e(pred.bestMatch)}</b></div>` : ""}
    `,
  });

  // 8. Interactive Reveal (Archetype!)
  slides.push({
    label: "Ваш титул",
    html: `
      <div class="wr-kicker">Итоговое звание</div>
      <h2 class="wr-h2">Какой вы игрок в этом ${e(periodId === "year" ? "году" : "сезоне")}?</h2>
      <div class="wr-reveal-box" id="wr_reveal_card" role="button" tabindex="0">
        <div style="font:800 18px Unbounded,sans-serif;color:${accent}">Нажмите, чтобы открыть</div>
        <div style="font-size:13.5px;color:rgba(220,235,226,0.82)">Персональный титул посчитан по вашим матчам, составам и прогнозам</div>
      </div>
    `,
  });

  // 9. Share Poster
  slides.push({
    label: "Финальная открытка",
    html: `
      <div class="wr-kicker">${e(data.period?.title || "Итоги")} · ${e(data.period?.dateLabel || data.year)}</div>
      <h2 class="wr-h2">${e(club?.name || data.identity?.displayName || "VRPL")}</h2>
      <div style="font:700 16px Onest,sans-serif;color:${accent}">${e(arch.title)}</div>
      <div class="wr-metrics">
        ${club ? `
          <div class="wr-metric"><div class="k">Позиция / Очки</div><div class="v acc">${club.position ? `#${club.position}` : "—"} · ${club.points}</div></div>
          <div class="wr-metric"><div class="k">В / Н / П</div><div class="v">${club.wins}/${club.draws}/${club.losses}</div></div>
          <div class="wr-metric"><div class="k">Составы вручную</div><div class="v">${act.manualLineups || 0}</div></div>
        ` : `
          <div class="wr-metric"><div class="k">Прогнозы</div><div class="v acc">${pred.total || 0}</div></div>
          <div class="wr-metric"><div class="k">Угадано</div><div class="v">${pred.won || 0}</div></div>
          <div class="wr-metric"><div class="k">Интервью</div><div class="v">${act.interviewsCount || 0}</div></div>
        `}
        <div class="wr-metric"><div class="k">Точность прогнозов</div><div class="v acc">${pred.accuracyPct || 0}%</div></div>
      </div>
      <div style="font-size:12.5px;color:rgba(220,235,226,0.78)">Матчей в периоде лиги: ${fmtNum(data.league?.seasonMatchesDone)} · Голов: ${fmtNum(data.league?.seasonTotalGoals)}</div>
      <div class="wr-share-row">
        <button type="button" class="wr-btn primary" id="wr_copy_txt">Скопировать текст</button>
        <button type="button" class="wr-btn" id="wr_save_png">Скачать открытку</button>
      </div>
    `,
  });

  let idx = 0;
  let playing = !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  let isTitleRevealed = false;
  let timerId: ReturnType<typeof setTimeout> | null = null;

  const stopTimer = () => {
    if (timerId) {
      clearTimeout(timerId);
      timerId = null;
    }
  };

  const buildShareText = () => {
    const lines = [
      `Мои «${data.period?.title || "Итоги года"}» (${data.period?.dateLabel || data.year}) в VRPL`,
      `Титул: ${arch.title}`,
    ];
    if (club) {
      lines.push(`Клуб: ${club.name}${club.position ? ` (${club.position}-е место, ${club.points} очк.)` : ""}`);
      lines.push(`Статистика: ${club.wins} В / ${club.draws} Н / ${club.losses} П · Голы ${club.gf}:${club.ga}`);
      if (club.topScorer) lines.push(`Бомбардир: ${club.topScorer.name} (${club.topScorer.goals})`);
      if (club.bestWin) lines.push(`Лучшая победа: ${club.bestWin.score} против «${club.bestWin.oppName}»`);
    }
    if (pred.total) {
      lines.push(`Прогнозы: ${pred.won}/${pred.won + pred.lost} (${pred.accuracyPct}%, ${pred.points} очк.)`);
    }
    return lines.join("\n");
  };

  const scheduleNext = () => {
    stopTimer();
    if (!playing || idx >= slides.length - 1) return;
    // Pause auto-advance on the interactive reveal slide until tapped
    if (slides[idx].label === "Ваш титул" && !isTitleRevealed) return;
    timerId = setTimeout(() => {
      if (!app.isConnected) return;
      idx = Math.min(slides.length - 1, idx + 1);
      paint();
    }, 7000);
  };

  const go = (next: number) => {
    stopTimer();
    idx = Math.max(0, Math.min(slides.length - 1, next));
    paint();
  };

  const onKey = (ev: KeyboardEvent) => {
    if (!app.isConnected || !location.hash.startsWith("#/wrapped")) return;
    if (ev.key === "ArrowRight") go(idx === slides.length - 1 ? 0 : idx + 1);
    else if (ev.key === "ArrowLeft") go(idx - 1);
    else if (ev.key === " ") {
      ev.preventDefault();
      playing = !playing;
      paint();
    }
  };
  document.addEventListener("keydown", onKey);
  ACTIVE_CLEANUP = () => {
    stopTimer();
    document.removeEventListener("keydown", onKey);
  };

  const paint = () => {
    if (!app.isConnected) return;
    const s = slides[idx];
    const isLast = idx === slides.length - 1;
    const isRevealSlide = s.label === "Ваш титул";
    const autoAnim = playing && !isLast && !(isRevealSlide && !isTitleRevealed);

    app.innerHTML = `
      <div class="wr-page" style="--wr-accent:${accent}">
        <div class="wr-topbar">
          <a href="#/" class="wr-back">← На главную</a>
          <div class="wr-top-info">${e(data.period?.title || "Итоги")} · ${e(data.period?.dateLabel || data.year)}${data.isAdminPreview ? " · Предпросмотр админа" : ""}</div>
        </div>

        <div class="wr-layout">
          <div class="wr-stage ${autoAnim ? "playing" : "paused"}" id="wr_stage" style="background:${fallbackGrad}">
            <img class="wr-bg-img" src="${bgUrl}" alt="" referrerpolicy="no-referrer" onerror="this.style.display='none'">
            <div class="wr-scrim"></div>
            <div class="wr-particles" aria-hidden="true">${buildParticlesHtml(periodId)}</div>

            <div class="wr-head">
              <div class="wr-progress">
                ${slides.map((_, i) => {
                  const fillCls = i < idx ? "done" : (i === idx && autoAnim ? "anim" : (i === idx ? "done" : ""));
                  return `<button type="button" class="wr-prog-seg" data-wr-go="${i}" aria-label="Слайд ${i + 1}"><span class="wr-prog-fill ${fillCls}"></span></button>`;
                }).join("")}
              </div>
              <div class="wr-meta-row">
                <div class="wr-chapter-meta">${e(s.label)} · ${idx + 1} / ${slides.length}</div>
                <button type="button" class="wr-play-btn" id="wr_play_toggle" title="Автопрокрутка (Пробел)">${playing ? "Пауза" : "Авто"}</button>
              </div>
            </div>

            <div class="wr-body" id="wr_body">${s.html}</div>

            <div class="wr-tap l" id="wr_tap_l" aria-hidden="true"></div>
            <div class="wr-tap r" id="wr_tap_r" aria-hidden="true"></div>

            <div class="wr-controls">
              <button type="button" class="wr-btn" id="wr_prev" ${idx === 0 ? "disabled" : ""}>Назад</button>
              <button type="button" class="wr-btn primary" id="wr_next">${isLast ? "С начала" : idx === 0 ? "Начать просмотр" : "Далее"}</button>
            </div>
          </div>

          <aside class="wr-rail">
            ${isAdmin?.() ? `
            <div class="wr-rail-card">
              <h3 class="wr-rail-title">Режим админа</h3>
              <div style="font-size:12.5px;color:var(--muted);margin-bottom:8px">
                Для игроков сейчас: <b>${data.config?.enabled ? "Открыто" : "Скрыто"}</b>
              </div>
              <div class="wr-period-pills" style="margin-bottom:12px">
                ${PERIOD_LABELS.map((p) => `<button type="button" class="wr-pbtn ${periodId === p.id ? "on" : ""}" data-wr-period="${p.id}">${e(p.short)}</button>`).join("")}
              </div>
              ${Array.isArray(data.availableClubs) ? `
              <label class="small" style="font-weight:600;display:flex;flex-direction:column;gap:5px">Просмотр итогов клуба
                <select id="wr_admin_club_sel">
                  <option value="">Мои итоги</option>
                  ${data.availableClubs.map((c: any) => `<option value="${e(c.id)}" ${club?.id === c.id ? "selected" : ""}>${e(c.name)} (${e(c.comp)})</option>`).join("")}
                </select>
              </label>` : ""}
            </div>` : ""}

            <div class="wr-rail-card">
              <h3 class="wr-rail-title">Главы истории</h3>
              <div class="wr-chapters">
                ${slides.map((sl, i) => `
                  <button type="button" class="wr-ch-btn ${i === idx ? "on" : ""}" data-wr-go="${i}">
                    <span class="wr-ch-num">0${i + 1}</span>
                    <span class="wr-ch-lbl">${e(sl.label)}</span>
                  </button>
                `).join("")}
              </div>
            </div>

            ${insights.length ? `
            <div class="wr-rail-card">
              <h3 class="wr-rail-title">Короткие факты</h3>
              <ul class="wr-insights">
                ${insights.map((txt) => `<li>${e(txt)}</li>`).join("")}
              </ul>
            </div>` : ""}
          </aside>
        </div>
      </div>
    `;

    // Animate numbers on active slide
    const bodyEl = app.querySelector("#wr_body") as HTMLElement | null;
    if (bodyEl) animateCountUps(bodyEl);

    // Reveal interaction on slide 8
    const revealCard = app.querySelector("#wr_reveal_card") as HTMLElement | null;
    if (revealCard) {
      const doReveal = () => {
        if (isTitleRevealed) return;
        isTitleRevealed = true;
        revealCard.classList.add("revealed");
        revealCard.innerHTML = `
          <div style="font-size:12px;font-weight:700;color:${accent}">${e(arch.tag || "Статус")}</div>
          <div style="font:900 28px Unbounded,sans-serif;color:#fff;line-height:1.15;text-wrap:balance">${e(arch.title)}</div>
          <div style="font-size:14px;line-height:1.5;color:rgba(235,245,239,0.92);max-width:30ch">${e(arch.subtitle)}</div>
        `;
        scheduleNext();
      };
      if (isTitleRevealed) {
        revealCard.classList.add("revealed");
        revealCard.innerHTML = `
          <div style="font-size:12px;font-weight:700;color:${accent}">${e(arch.tag || "Статус")}</div>
          <div style="font:900 28px Unbounded,sans-serif;color:#fff;line-height:1.15;text-wrap:balance">${e(arch.title)}</div>
          <div style="font-size:14px;line-height:1.5;color:rgba(235,245,239,0.92);max-width:30ch">${e(arch.subtitle)}</div>
        `;
      } else {
        revealCard.onclick = doReveal;
        revealCard.onkeydown = (ev) => {
          if (ev.key === "Enter" || ev.key === " ") {
            ev.preventDefault();
            doReveal();
          }
        };
      }
    }

    const prevBtn = app.querySelector("#wr_prev") as HTMLButtonElement | null;
    const nextBtn = app.querySelector("#wr_next") as HTMLButtonElement | null;
    const tapL = app.querySelector("#wr_tap_l") as HTMLElement | null;
    const tapR = app.querySelector("#wr_tap_r") as HTMLElement | null;
    const playBtn = app.querySelector("#wr_play_toggle") as HTMLButtonElement | null;

    if (prevBtn) prevBtn.onclick = () => go(idx - 1);
    if (nextBtn) nextBtn.onclick = () => (isLast ? go(0) : go(idx + 1));
    if (tapL) tapL.onclick = () => go(idx - 1);
    if (tapR) tapR.onclick = () => (isLast ? go(0) : go(idx + 1));
    if (playBtn) {
      playBtn.onclick = () => {
        playing = !playing;
        paint();
      };
    }

    app.querySelectorAll("[data-wr-go]").forEach((el) => {
      (el as HTMLElement).onclick = () => go(Number((el as HTMLElement).dataset.wrGo || 0));
    });

    app.querySelectorAll("[data-wr-period]").forEach((b) => {
      (b as HTMLButtonElement).onclick = () => {
        const pid = (b as HTMLButtonElement).dataset.wrPeriod || "year";
        const suffix = club?.id ? `?team=${encodeURIComponent(club.id)}` : "";
        window.location.hash = `#/wrapped/period/${encodeURIComponent(pid)}/${encodeURIComponent(String(data.year))}${suffix}`;
      };
    });

    const clubSel = app.querySelector("#wr_admin_club_sel") as HTMLSelectElement | null;
    if (clubSel) {
      clubSel.onchange = () => {
        const v = clubSel.value;
        window.location.hash = v
          ? `#/wrapped/team/${encodeURIComponent(v)}`
          : `#/wrapped/period/${encodeURIComponent(periodId)}/${encodeURIComponent(String(data.year))}`;
      };
    }

    // Swipe & hold-to-pause on mobile
    const stage = app.querySelector("#wr_stage") as HTMLElement | null;
    if (stage) {
      let sx = 0;
      let sy = 0;
      stage.addEventListener("touchstart", (ev) => {
        const t = ev.changedTouches?.[0];
        if (!t) return;
        sx = t.clientX;
        sy = t.clientY;
      }, { passive: true });
      stage.addEventListener("touchend", (ev) => {
        const t = ev.changedTouches?.[0];
        if (!t) return;
        const dx = t.clientX - sx;
        const dy = t.clientY - sy;
        if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) {
          if (dx < 0) go(isLast ? 0 : idx + 1);
          else go(idx - 1);
        }
      }, { passive: true });
    }

    const copyBtn = app.querySelector("#wr_copy_txt") as HTMLButtonElement | null;
    if (copyBtn) {
      copyBtn.onclick = async () => {
        const txt = buildShareText();
        try {
          if (navigator.clipboard?.writeText) {
            await navigator.clipboard.writeText(txt);
            toast("Текст итогов скопирован");
          } else {
            toast("Не удалось скопировать автоматически", true);
          }
        } catch {
          toast("Не удалось скопировать автоматически", true);
        }
      };
    }

    const pngBtn = app.querySelector("#wr_save_png") as HTMLButtonElement | null;
    if (pngBtn) {
      pngBtn.onclick = async () => {
        pngBtn.disabled = true;
        pngBtn.textContent = "Готовим открытку…";
        const blob = await drawWrappedCardPng(data);
        pngBtn.disabled = false;
        pngBtn.textContent = "Скачать открытку";
        if (!blob) return toast("Не удалось создать открытку", true);
        const a = document.createElement("a");
        const objUrl = URL.createObjectURL(blob);
        a.href = objUrl;
        a.download = `virt-rpl-${periodId}-${data.year || 2026}.png`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(objUrl), 2500);
        toast("Открытка сохранена");
      };
    }

    scheduleNext();
  };

  paint();
}

window.__RPL_ANALYTICS__ = {
  renderAdminPlatformStatsTab,
  renderWrappedPage,
};
