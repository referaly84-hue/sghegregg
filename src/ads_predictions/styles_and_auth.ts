/* Adsgram monetization, Sponsors + RFS Bonus, Friendly Ad Gates, Telegram Leaderboard Identity, Multi-Market Matchday Predictions League, and National Team Proposals */

export interface AppBridge {
  api: (path: string, body?: any) => Promise<any>;
  act: (fn: () => Promise<any>, okMsg?: string | ((d: any) => string)) => Promise<any>;
  e: (s: any) => string;
  toast: (msg: string, isErr?: boolean) => void;
  modal: (html: string, mount?: (el: HTMLElement, close: () => void) => void) => void;
  S: { tok: string; code: string; me: any; st: any };
  teamName: (id: string) => string;
  teamLogo: (id: string) => string;
  compName: (id: string) => string;
  pgClub: (app: HTMLElement) => Promise<void>;
  pgNational: (app: HTMLElement) => Promise<void>;
  pgAdmin: (app: HTMLElement) => Promise<void>;
  getClubTid: () => string;
}

declare global {
  interface Window {
    __RPL_APP__?: AppBridge;
    __TG_USER__?: {
      tgId?: string;
      displayName?: string;
      username?: string;
      photoUrl?: string;
      verified?: boolean;
      linkedTeamId?: string | null;
    } | null;
    Adsgram?: {
      init: (opts: { blockId: string; debug?: boolean; debugConsole?: boolean }) => {
        show: () => Promise<{ done?: boolean; error?: boolean; state?: string; description?: string }>;
        addEventListener?: (event: string, cb: (e?: any) => void) => void;
        removeEventListener?: (event: string, cb: (e?: any) => void) => void;
        destroy?: () => void;
      };
    };
    Telegram?: any;
    __RPL_EXT__?: any;
    __ADSGRAM_SDK_STATE__?: string;
    __ADSGRAM_SDK_SRC__?: string;
    __ADSGRAM_FALLBACK_STARTED__?: boolean;
    __loadAdsgramFallback?: () => void;
  }
}

export function ensureExtStyles() {
  if (typeof document === 'undefined') return;
  let st = document.getElementById('rpl_ext_styles') as HTMLStyleElement | null;
  if (!st) {
    st = document.createElement('style');
    st.id = 'rpl_ext_styles';
    document.head.appendChild(st);
  }
  st.textContent = `
    .pred-hero{
      background:linear-gradient(135deg,#0b281c 0%,#123d2b 100%);
      color:#ffffff;
      border-radius:14px;
      padding:18px 20px;
      margin-bottom:14px;
      display:flex;
      flex-wrap:wrap;
      align-items:center;
      justify-content:space-between;
      gap:16px;
      border:1px solid #1d583e;
    }
    .pred-hero-title{
      font:700 22px Unbounded,sans-serif;
      margin:0 0 4px;
      color:#ffffff;
      letter-spacing:-0.01em;
    }
    .pred-hero-sub{
      font-size:13px;
      color:#cde2d4;
      line-height:1.4;
    }
    .pred-hero-right{
      display:flex;
      align-items:center;
      gap:14px;
      flex-wrap:wrap;
    }
    .pred-wallet{
      background:rgba(255,255,255,0.08);
      border:1px solid rgba(255,255,255,0.16);
      border-radius:10px;
      padding:8px 14px;
      text-align:right;
      font-variant-numeric:tabular-nums;
    }
    .pred-wallet-lbl{
      font-size:11px;
      color:#b8d4c2;
    }
    .pred-wallet-val{
      font:700 18px Unbounded,sans-serif;
      color:#f0c419;
      margin-top:1px;
    }
    .pred-tg-user{
      display:flex;
      align-items:center;
      gap:9px;
      font-size:13px;
      color:#e8f2ec;
    }
    .pred-tg-ava{
      width:32px;
      height:32px;
      border-radius:50%;
      object-fit:cover;
      border:1.5px solid rgba(255,255,255,0.35);
      flex-shrink:0;
    }
    .pred-ads-panel{
      position:relative;
      overflow:hidden;
      background:linear-gradient(180deg,#ffffff 0%,#f2f8f4 100%);
      border:1px solid #c3d8cb;
      border-top:3px solid #166534;
      border-radius:14px;
      padding:14px 16px;
      margin-bottom:14px;
      box-shadow:0 4px 16px rgba(13,47,33,0.05);
    }
    .pred-ads-head{
      display:flex;
      align-items:center;
      justify-content:space-between;
      gap:10px;
      flex-wrap:wrap;
      margin-bottom:12px;
    }
    .pred-ads-title-wrap{
      display:flex;
      align-items:center;
      gap:10px;
    }
    .pred-ads-title-ico{
      width:30px;
      height:30px;
      border-radius:8px;
      background:#0d2f21;
      color:#f0c419;
      display:flex;
      align-items:center;
      justify-content:center;
      flex-shrink:0;
      border:1px solid #1f5c3f;
    }
    .pred-ads-title{
      font:700 14.5px Unbounded,Onest,sans-serif;
      color:#0d2f21;
      letter-spacing:-0.01em;
    }
    .pred-ads-sub{
      font-size:12px;
      color:#536b5d;
      margin-top:1px;
    }
    .pred-ads-grid{
      display:grid;
      grid-template-columns:repeat(auto-fit,minmax(min(100%,205px),1fr));
      gap:10px;
    }
    .sp-cards-grid{
      display:grid;
      grid-template-columns:repeat(3,minmax(0,1fr));
      gap:12px;
    }
    .coin-offer-btn{
      appearance:none;
      -webkit-appearance:none;
      position:relative;
      overflow:hidden;
      display:flex;
      flex-direction:column;
      justify-content:space-between;
      gap:10px;
      width:100%;
      min-height:88px;
      text-align:left;
      background:linear-gradient(160deg,#ffffff 0%,#f3f9f5 100%);
      color:#10261c;
      border:1.5px solid #c6dacd;
      border-radius:12px;
      padding:12px 13px 11px;
      cursor:pointer;
      transition:border-color .16s ease,background .16s ease,transform .14s ease,box-shadow .16s ease;
    }
    .coin-offer-btn::after{
      content:'';
      position:absolute;
      right:-22px;
      bottom:-22px;
      width:74px;
      height:74px;
      border-radius:50%;
      border:2px solid rgba(22,101,52,0.08);
      pointer-events:none;
    }
    .coin-offer-btn.featured{
      background:linear-gradient(155deg,#0d2f21 0%,#144530 100%);
      border-color:#1e5f43;
      color:#ffffff;
    }
    .coin-offer-btn.featured::after{
      border-color:rgba(240,196,25,0.14);
    }
    .coin-offer-btn:hover:not(:disabled){
      border-color:#15803d;
      background:linear-gradient(160deg,#ffffff 0%,#e9f6ee 100%);
      transform:translateY(-2px);
      box-shadow:0 6px 16px rgba(13,47,33,0.09);
    }
    .coin-offer-btn.featured:hover:not(:disabled){
      border-color:#f0c419;
      background:linear-gradient(155deg,#103828 0%,#195239 100%);
      box-shadow:0 8px 18px rgba(13,47,33,0.18);
    }
    .coin-offer-btn:disabled{
      opacity:.56;
      cursor:not-allowed;
    }
    .coin-offer-top{
      position:relative;
      z-index:1;
      display:flex;
      align-items:center;
      justify-content:space-between;
      gap:10px;
      width:100%;
    }
    .coin-offer-left{
      display:flex;
      align-items:center;
      gap:10px;
      min-width:0;
      flex:1;
    }
    .coin-offer-ico{
      width:38px;
      height:38px;
      border-radius:10px;
      background:#0d2f21;
      color:#f0c419;
      border:1px solid #1e5b3f;
      display:flex;
      align-items:center;
      justify-content:center;
      flex-shrink:0;
    }
    .coin-offer-btn.featured .coin-offer-ico{
      background:rgba(240,196,25,0.15);
      border-color:rgba(240,196,25,0.38);
      color:#f0c419;
    }
    .coin-offer-name{
      font:700 13.5px Onest,system-ui,sans-serif;
      color:#0d2f21;
      line-height:1.25;
      white-space:nowrap;
      overflow:hidden;
      text-overflow:ellipsis;
    }
    .coin-offer-btn.featured .coin-offer-name{
      color:#ffffff;
    }
    .coin-offer-meta{
      font-size:11.5px;
      color:#556e60;
      margin-top:2px;
      font-variant-numeric:tabular-nums;
    }
    .coin-offer-btn.featured .coin-offer-meta{
      color:#c3ddd0;
    }
    .coin-offer-reward{
      display:inline-flex;
      align-items:center;
      gap:5px;
      padding:6px 10px;
      border-radius:9px;
      background:#0d2f21;
      color:#f0c419;
      font:700 13px Unbounded,sans-serif;
      white-space:nowrap;
      flex-shrink:0;
      font-variant-numeric:tabular-nums;
      border:1px solid #1c553b;
    }
    .coin-offer-btn.featured .coin-offer-reward{
      background:#f0c419;
      color:#0d2f21;
      border-color:#ffd747;
    }
    .coin-offer-foot{
      position:relative;
      z-index:1;
      display:flex;
      align-items:center;
      gap:10px;
      width:100%;
    }
    .coin-offer-track{
      flex:1;
      height:6px;
      border-radius:99px;
      background:#dfebe3;
      overflow:hidden;
    }
    .coin-offer-btn.featured .coin-offer-track{
      background:rgba(255,255,255,0.16);
    }
    .coin-offer-fill{
      height:100%;
      border-radius:99px;
      background:linear-gradient(90deg,#166534 0%,#22c55e 100%);
      transition:width .25s ease;
    }
    .coin-offer-btn.featured .coin-offer-fill{
      background:linear-gradient(90deg,#eab308 0%,#fde047 100%);
    }
    .coin-offer-count{
      font-size:11px;
      font-weight:700;
      color:#4b6456;
      white-space:nowrap;
      font-variant-numeric:tabular-nums;
    }
    .coin-offer-btn.featured .coin-offer-count{
      color:#d5eae0;
    }
    .pred-toolbar{
      display:flex;
      align-items:center;
      justify-content:space-between;
      gap:12px;
      flex-wrap:wrap;
      margin-bottom:14px;
      border-bottom:2px solid var(--line);
      padding-bottom:8px;
    }
    .pred-tabs{
      display:flex;
      gap:6px;
      flex-wrap:wrap;
    }
    .pred-tabs button{
      background:transparent;
      border:0;
      padding:8px 13px;
      min-height:40px;
      border-radius:8px;
      cursor:pointer;
      font-weight:600;
      font-size:13.5px;
      color:var(--muted);
      transition:background .12s,color .12s;
      white-space:nowrap;
    }
    .pred-tabs button:hover{
      color:var(--ink);
      background:#eef4f0;
    }
    .pred-tabs button.on{
      background:#0d2f21;
      color:#ffffff;
    }
    .pred-stake-bar{
      display:flex;
      align-items:center;
      gap:6px;
      flex-wrap:wrap;
    }
    .pred-stake-lbl{
      font-size:12.5px;
      font-weight:600;
      color:#5b7064;
      margin-right:2px;
    }
    .pred-stake-btn{
      min-width:38px;
      min-height:36px;
      padding:4px 10px;
      border-radius:7px;
      border:1px solid #c7d6cc;
      background:#ffffff;
      color:#10261c;
      font-weight:700;
      font-size:13px;
      font-variant-numeric:tabular-nums;
      cursor:pointer;
      transition:all .12s;
    }
    .pred-stake-btn:hover{
      border-color:#1b5c3f;
    }
    .pred-stake-btn.on{
      background:#1b5c3f;
      border-color:#1b5c3f;
      color:#ffffff;
    }
    .pred-grid{
      display:grid;
      grid-template-columns:repeat(2,minmax(0,1fr));
      gap:14px;
    }
    .pred-card{
      background:#ffffff;
      border:1px solid #d1ded5;
      border-radius:12px;
      padding:15px 16px;
      display:flex;
      flex-direction:column;
      gap:12px;
    }
    .pred-card.pred-card-mot{
      border-color:rgba(217,119,6,0.55);
      background:linear-gradient(180deg,#fffdf4 0%,#ffffff 120px);
    }
    .pred-mot-bar{
      display:flex;
      align-items:center;
      justify-content:space-between;
      gap:8px;
      flex-wrap:wrap;
      padding:6px 10px;
      border-radius:8px;
      background:#fefce8;
      border:1px solid rgba(217,119,6,0.38);
      font-size:11.5px;
      font-weight:700;
      color:#854d0e;
    }
    .pred-card-head{
      display:flex;
      align-items:center;
      justify-content:space-between;
      gap:8px;
      font-size:12px;
      color:#5b7064;
      font-variant-numeric:tabular-nums;
    }
    .pred-teams{
      display:grid;
      grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);
      align-items:center;
      gap:10px;
    }
    .pred-team{
      display:flex;
      align-items:center;
      gap:8px;
      min-width:0;
    }
    .pred-team.away{
      justify-content:flex-end;
      text-align:right;
    }
    .pred-team-logo{
      width:28px;
      height:28px;
      object-fit:contain;
      flex-shrink:0;
    }
    .pred-team-name{
      font:700 14.5px Onest,system-ui,sans-serif;
      color:#0d2f21;
      overflow:hidden;
      text-overflow:ellipsis;
      white-space:nowrap;
    }
    .pred-vs{
      font-size:12px;
      font-weight:700;
      color:#85998d;
    }
    .pred-sec-lbl{
      font-size:11.5px;
      font-weight:600;
      color:#5b7064;
      margin-bottom:5px;
      display:flex;
      justify-content:space-between;
      align-items:center;
    }
    .pred-line-3{
      display:grid;
      grid-template-columns:repeat(3,minmax(0,1fr));
      gap:6px;
    }
    .pred-line-2{
      display:grid;
      grid-template-columns:repeat(2,minmax(0,1fr));
      gap:6px;
    }
    .pred-quick-split{
      display:grid;
      grid-template-columns:repeat(2,minmax(0,1fr));
      gap:10px;
      padding-top:10px;
      border-top:1px solid #ebf1ed;
    }
    .pred-odd-btn{
      appearance:none;
      -webkit-appearance:none;
      display:flex;
      align-items:center;
      justify-content:space-between;
      gap:6px;
      width:100%;
      min-height:42px;
      padding:7px 10px;
      border-radius:8px;
      border:1px solid #d0ddd4;
      background:#f7faf8;
      color:#10261c;
      font-size:13px;
      font-weight:500;
      cursor:pointer;
      transition:border-color .12s,background .12s,color .12s;
      text-align:left;
    }
    .pred-odd-btn:hover:not(:disabled){
      border-color:#1b5c3f;
      background:#edf6f0;
    }
    .pred-odd-btn.on{
      background:#0d2f21;
      border-color:#0d2f21;
      color:#ffffff;
    }
    .pred-odd-btn.betted{
      background:#f0fdf4;
      border-color:#86efac;
      color:#166534;
      cursor:default;
    }
    .pred-odd-k{
      overflow:hidden;
      text-overflow:ellipsis;
      white-space:nowrap;
    }
    .pred-odd-v{
      font-variant-numeric:tabular-nums;
      font-weight:700;
      font-size:13px;
      color:#0d2f21;
      flex-shrink:0;
    }
    .pred-odd-btn.on .pred-odd-v{
      color:#f0c419;
    }
    .pred-odd-btn.betted .pred-odd-v{
      color:#15803d;
    }
    .pred-more-btn{
      appearance:none;
      -webkit-appearance:none;
      width:100%;
      min-height:40px;
      padding:8px 12px;
      border-radius:8px;
      border:1px dashed #c2d3c8;
      background:#fbfdfb;
      color:#1b5c3f;
      font-size:12.5px;
      font-weight:600;
      display:flex;
      align-items:center;
      justify-content:space-between;
      cursor:pointer;
      transition:background .12s,border-color .12s;
    }
    .pred-more-btn:hover{
      background:#f1f7f3;
      border-color:#1b5c3f;
    }
    .pred-more-panel{
      padding-top:10px;
      border-top:1px solid #e5eee8;
      display:flex;
      flex-direction:column;
      gap:10px;
    }
    .pred-es-grid{
      display:grid;
      grid-template-columns:repeat(4,minmax(0,1fr));
      gap:6px;
    }
    .pred-es-custom{
      display:flex;
      align-items:center;
      gap:6px;
      margin-top:6px;
      flex-wrap:wrap;
    }
    .pred-inline-input{
      width:48px !important;
      padding:5px 6px !important;
      text-align:center;
      font-variant-numeric:tabular-nums;
    }
    .pred-slip{
      background:#0d2f21;
      color:#ffffff;
      border-radius:10px;
      padding:11px 13px;
      display:flex;
      flex-direction:column;
      gap:9px;
    }
    .pred-slip-top{
      display:flex;
      align-items:center;
      justify-content:space-between;
      gap:10px;
      flex-wrap:wrap;
    }
    .toast{
      z-index:2500 !important;
    }
    .pred-slip-cta{
      background:#f0c419;
      color:#0d2f21;
      border:0;
      border-radius:7px;
      padding:8px 15px;
      min-height:38px;
      font-weight:700;
      font-size:13px;
      cursor:pointer;
      white-space:nowrap;
    }
    .pred-slip-cta:hover:not(:disabled){
      background:#ffd43b;
    }
    .pred-slip-cta:disabled{
      opacity:0.65;
      cursor:not-allowed;
    }
    .pred-active-bets{
      border-top:1px solid #e5eee8;
      padding-top:8px;
      display:flex;
      flex-direction:column;
      gap:4px;
      font-size:12.5px;
      font-variant-numeric:tabular-nums;
    }
    .pred-active-row{
      display:flex;
      align-items:center;
      justify-content:space-between;
      gap:8px;
      color:#166534;
    }
    .pred-prob-wrap{
      display:flex;
      flex-direction:column;
      gap:4px;
    }
    .pred-prob-bar{
      height:5px;
      border-radius:999px;
      overflow:hidden;
      display:flex;
      background:#e7efea;
    }
    .pred-prob-1{ background:#1b5c3f; }
    .pred-prob-x{ background:#9fb3a7; }
    .pred-prob-2{ background:#2b6cb0; }
    .pred-prob-meta{
      display:flex;
      align-items:center;
      justify-content:space-between;
      gap:8px;
      font-size:11px;
      color:#5b7064;
      font-variant-numeric:tabular-nums;
      flex-wrap:wrap;
    }
    .pred-mkt-tabs{
      display:flex;
      gap:5px;
      flex-wrap:wrap;
      padding-bottom:6px;
      border-bottom:1px solid #e5eee8;
    }
    .pred-mkt-tab{
      appearance:none;
      -webkit-appearance:none;
      background:#f2f6f3;
      border:1px solid #d5e1d9;
      border-radius:7px;
      padding:5px 10px;
      font-size:12px;
      font-weight:600;
      color:#3d5347;
      cursor:pointer;
      transition:all .12s;
    }
    .pred-mkt-tab:hover{
      border-color:#1b5c3f;
      color:#0d2f21;
    }
    .pred-mkt-tab.on{
      background:#0d2f21;
      border-color:#0d2f21;
      color:#ffffff;
    }
    .pred-filter-row{
      display:flex;
      align-items:center;
      justify-content:space-between;
      gap:10px;
      flex-wrap:wrap;
      margin-bottom:14px;
    }
    .pred-comp-pills{
      display:flex;
      gap:6px;
      flex-wrap:wrap;
    }
    .pred-comp-pill{
      appearance:none;
      background:#ffffff;
      border:1px solid #cddad1;
      border-radius:8px;
      padding:6px 11px;
      font-size:12.5px;
      font-weight:600;
      color:#3d5347;
      cursor:pointer;
    }
    .pred-comp-pill.on{
      background:#1b5c3f;
      border-color:#1b5c3f;
      color:#ffffff;
    }
    .pred-search-input{
      min-width:200px;
      max-width:260px;
      padding:7px 11px !important;
      font-size:13px !important;
    }
    .pred-coupon-dock{
      position:fixed;
      right:18px;
      bottom:16px;
      width:min(430px, calc(100vw - 24px));
      background:#0d2f21;
      color:#ffffff;
      border-radius:14px;
      box-shadow:0 14px 36px rgba(9,32,22,0.38);
      border:1px solid rgba(255,255,255,0.14);
      z-index:1200;
      overflow:hidden;
    }
    .pred-coupon-head{
      display:flex;
      align-items:center;
      justify-content:space-between;
      gap:10px;
      padding:11px 14px;
      background:#092419;
      cursor:pointer;
    }
    .pred-coupon-body{
      max-height:54vh;
      overflow-y:auto;
      padding:10px 12px;
      display:flex;
      flex-direction:column;
      gap:8px;
    }
    .pred-coupon-item{
      background:rgba(255,255,255,0.08);
      border:1px solid rgba(255,255,255,0.12);
      border-radius:10px;
      padding:9px 10px;
      display:flex;
      flex-direction:column;
      gap:7px;
    }
    .pred-coupon-item-top{
      display:flex;
      align-items:flex-start;
      justify-content:space-between;
      gap:8px;
    }
    .pred-coupon-stake-row{
      display:flex;
      align-items:center;
      justify-content:space-between;
      gap:8px;
      flex-wrap:wrap;
      font-variant-numeric:tabular-nums;
    }
    .pred-coupon-qty{
      display:flex;
      align-items:center;
      gap:4px;
    }
    .pred-coupon-qty button{
      min-width:28px;
      height:28px;
      border-radius:6px;
      border:1px solid rgba(255,255,255,0.22);
      background:rgba(255,255,255,0.12);
      color:#ffffff;
      font-weight:700;
      font-size:12.5px;
      cursor:pointer;
      padding:0 6px;
    }
    .pred-coupon-qty button:hover{
      background:rgba(255,255,255,0.22);
    }
    .pred-coupon-qty input{
      width:52px !important;
      height:28px !important;
      padding:2px 5px !important;
      border-radius:6px !important;
      border:1px solid rgba(255,255,255,0.28) !important;
      background:#ffffff !important;
      color:#0d2f21 !important;
      font-weight:700 !important;
      text-align:center !important;
      font-size:13px !important;
    }
    .pred-coupon-foot{
      padding:10px 14px 12px;
      background:#092419;
      border-top:1px solid rgba(255,255,255,0.12);
      display:flex;
      flex-direction:column;
      gap:8px;
    }
    .pred-coupon-presets{
      display:flex;
      align-items:center;
      gap:5px;
      flex-wrap:wrap;
      font-size:11.5px;
      color:#b9d4c4;
    }
    .pred-coupon-presets button{
      border:1px solid rgba(255,255,255,0.24);
      background:rgba(255,255,255,0.10);
      color:#ffffff;
      border-radius:6px;
      padding:3px 8px;
      font-size:11.5px;
      font-weight:700;
      cursor:pointer;
    }
    .pred-coupon-presets button:hover{
      background:rgba(255,255,255,0.22);
    }
    .pred-line-4{
      display:grid;
      grid-template-columns:repeat(3,minmax(0,1fr));
      gap:6px;
    }
    @media (max-width:1024px){
      .sp-cards-grid{ grid-template-columns:repeat(2,minmax(0,1fr)); }
      .pred-ads-grid{ grid-template-columns:repeat(2,minmax(0,1fr)); }
    }
    @media (max-width:860px){
      .pred-grid{ grid-template-columns:1fr; }
      .pred-ads-grid{ grid-template-columns:1fr; }
      .sp-cards-grid{ grid-template-columns:1fr; }
    }
    @media (max-width:680px){
      .pred-coupon-dock{
        right:8px; left:8px;
        bottom:calc(8px + var(--mob-nav-h, env(safe-area-inset-bottom, 0px)));
        width:auto;
      }
      .pred-coupon-body{ max-height:44dvh; }
      .pred-coupon-qty input{ width:50px !important; height:32px !important; min-height:32px !important; font-size:14px !important; }
      .mgram-task-row{ flex-wrap:wrap; }
      .adcab-subtabs{ flex-wrap:nowrap; overflow-x:auto; scrollbar-width:none; -webkit-overflow-scrolling:touch; }
      .adcab-subtabs::-webkit-scrollbar{ display:none; }
      .adcab-subtabs button{ flex:0 0 auto; white-space:nowrap; }
    }
    @media (max-width:560px){
      .pred-hero{ padding:14px 15px; }
      .pred-hero-title{ font-size:18px; }
      .pred-quick-split{ grid-template-columns:1fr; gap:8px; }
      .pred-es-grid{ grid-template-columns:repeat(2,minmax(0,1fr)); }
      .pred-line-4{ grid-template-columns:repeat(2,minmax(0,1fr)); }
      .pred-search-input{ min-width:0; max-width:100%; width:100%; }
      .pred-comp-pills{ width:100%; flex-wrap:nowrap; overflow-x:auto; -webkit-overflow-scrolling:touch; padding-bottom:2px; scrollbar-width:none; }
      .pred-comp-pills::-webkit-scrollbar{ display:none; }
      .pred-comp-pill{ flex-shrink:0; min-height:38px; }
      .pred-odd-btn{ padding:7px 7px; font-size:12.5px; }
    }
    .rpl-adsgram-task{
      --adsgram-task-font-size:15px;
      --adsgram-task-icon-size:44px;
      --adsgram-task-icon-title-gap:12px;
      --adsgram-task-icon-border-radius:10px;
      --adsgram-task-button-width:96px;
      display:block;
      width:100%;
      box-sizing:border-box;
      background:linear-gradient(155deg,#0d2f21 0%,#144530 100%);
      color:#fff;
      padding:14px 16px;
      border-radius:12px;
      border:1px solid #1e5f43;
      margin:8px 0 12px;
    }
    .rpl-task-reward{
      font-weight:700;
      color:#f0c419;
      margin:0;
    }
    .rpl-task-btn{
      background:#f0c419;
      color:#0b261b;
      padding:8px 14px;
      border-radius:8px;
      text-align:center;
      cursor:pointer;
      font-weight:700;
      font-size:12.5px;
    }
    .rpl-task-btn.claim{
      background:#22c55e;
      color:#fff;
    }
    .rpl-task-btn.done{
      background:#166534;
      color:#bbf7d0;
      cursor:default;
      opacity:.85;
    }
    .adcab-hero{
      background:linear-gradient(135deg,#0b281c 0%,#144530 100%);
      color:#ffffff;
      border-radius:14px;
      padding:18px 20px;
      margin-bottom:14px;
      border:1px solid #1d583e;
      display:flex;
      flex-wrap:wrap;
      align-items:center;
      justify-content:space-between;
      gap:14px;
    }
    .adcab-hero h2{margin:0 0 4px;font:700 20px Unbounded,sans-serif;color:#fff}
    .adcab-hero-sub{font-size:13px;color:#cde2d4;line-height:1.45;max-width:680px}
    .adcab-kpis{
      display:grid;
      grid-template-columns:repeat(6,minmax(0,1fr));
      gap:10px;
      margin-bottom:14px;
    }
    .adcab-kpi{
      background:#ffffff;
      border:1px solid var(--line);
      border-radius:12px;
      padding:12px 13px;
      display:flex;
      flex-direction:column;
      gap:4px;
      font-variant-numeric:tabular-nums;
    }
    .adcab-kpi-lbl{font-size:11.5px;color:var(--muted);font-weight:600}
    .adcab-kpi-val{font:700 19px Unbounded,sans-serif;color:#0d2f21;line-height:1.15}
    .adcab-kpi-sub{font-size:11.5px;color:#4b6456}
    .adcab-fmt-grid{
      display:grid;
      grid-template-columns:repeat(3,minmax(0,1fr));
      gap:12px;
      margin-bottom:14px;
    }
    .adcab-subtabs{
      display:flex;
      gap:6px;
      flex-wrap:wrap;
      margin-bottom:14px;
      padding-bottom:8px;
      border-bottom:2px solid var(--line);
    }
    .adcab-subtabs button{
      background:#f4f8f5;
      border:1px solid #d4e0d8;
      padding:7px 13px;
      border-radius:8px;
      cursor:pointer;
      font-weight:600;
      font-size:13px;
      color:#3d5347;
      transition:all .12s;
    }
    .adcab-subtabs button:hover{border-color:#15803d;color:#0d2f21}
    .adcab-subtabs button.on{background:#0d2f21;border-color:#0d2f21;color:#fff}
    .adcab-badge{
      display:inline-flex;
      align-items:center;
      gap:4px;
      padding:2px 8px;
      border-radius:6px;
      font-size:11.5px;
      font-weight:700;
      white-space:nowrap;
    }
    .adcab-badge.ok{background:#dcfce7;color:#166534;border:1px solid #86efac}
    .adcab-badge.warn{background:#fef3c7;color:#92400e;border:1px solid #fde68a}
    .adcab-badge.err{background:#fee2e2;color:#991b1b;border:1px solid #fca5a5}
    .adcab-badge.info{background:#e0f2fe;color:#075985;border:1px solid #bae6fd}
    .adcab-badge.muted{background:#f1f5f9;color:#475569;border:1px solid #cbd5e1}
    @media (max-width:1100px){
      .adcab-kpis{grid-template-columns:repeat(3,minmax(0,1fr))}
    }
    @media (max-width:760px){
      .adcab-kpis{grid-template-columns:repeat(2,minmax(0,1fr))}
      .adcab-fmt-grid{grid-template-columns:1fr}
    }
    .aderr-hero{
      background:linear-gradient(135deg,#3b0d14 0%,#681421 100%);
      color:#ffffff;
      border-radius:14px;
      padding:18px 20px;
      margin-bottom:14px;
      border:1px solid #881d2e;
      display:flex;
      flex-wrap:wrap;
      align-items:center;
      justify-content:space-between;
      gap:14px;
    }
    .aderr-hero h2{margin:0 0 4px;font:700 20px Unbounded,sans-serif;color:#fff}
    .aderr-hero-sub{font-size:13px;color:#fecdd3;line-height:1.45;max-width:700px}
    .aderr-topgrid{
      display:grid;
      grid-template-columns:repeat(auto-fit,minmax(min(100%,230px),1fr));
      gap:10px;
      margin-bottom:14px;
    }
    .aderr-topcard{
      background:#fff;
      border:1px solid #fecaca;
      border-left:4px solid #dc2626;
      border-radius:10px;
      padding:10px 12px;
      cursor:pointer;
      transition:border-color .12s,box-shadow .12s;
    }
    .aderr-topcard:hover{border-color:#b91c1c;box-shadow:0 2px 8px rgba(185,28,28,.12)}
    .aderr-mistake{
      font-weight:700;
      color:#7f1d1d;
      line-height:1.4;
      margin-top:4px;
    }
    .aderr-fix{
      font-size:12px;
      color:#166534;
      background:#f0fdf4;
      border:1px solid #bbf7d0;
      border-radius:6px;
      padding:4px 8px;
      margin-top:5px;
      line-height:1.4;
    }
    .aderr-tech{
      font-size:11.5px;
      color:#64748b;
      margin-top:4px;
      line-height:1.35;
      word-break:break-word;
    }
    .coin-offer-btn.linkni-card{
      background:linear-gradient(155deg,#172554 0%,#1e3a8a 100%);
      border-color:#2563eb;
      color:#ffffff;
    }
    .coin-offer-btn.linkni-card::after{
      border-color:rgba(147,197,253,0.18);
    }
    .coin-offer-btn.linkni-card:hover:not(:disabled){
      border-color:#60a5fa;
      background:linear-gradient(155deg,#1e3a8a 0%,#1d4ed8 100%);
      box-shadow:0 8px 18px rgba(30,58,138,0.22);
    }
    .coin-offer-btn.linkni-card .coin-offer-ico{
      background:rgba(255,255,255,0.12);
      border-color:rgba(191,219,254,0.3);
      color:#bfdbfe;
    }
    .coin-offer-btn.linkni-card .coin-offer-name{color:#ffffff}
    .coin-offer-btn.linkni-card .coin-offer-meta{color:#bfdbfe}
    .coin-offer-btn.linkni-card .coin-offer-track{background:rgba(255,255,255,0.18)}
    .coin-offer-btn.linkni-card .coin-offer-fill{background:#60a5fa}
    .coin-offer-btn.linkni-card .coin-offer-count{color:#dbeafe}
    .coin-offer-btn.mgram-card{
      background:linear-gradient(155deg,#3b0764 0%,#5b21b6 100%);
      border-color:#7c3aed;
      color:#ffffff;
    }
    .coin-offer-btn.mgram-card::after{
      border-color:rgba(221,214,254,0.2);
    }
    .coin-offer-btn.mgram-card:hover:not(:disabled){
      border-color:#a78bfa;
      background:linear-gradient(155deg,#4c1d95 0%,#6d28d9 100%);
      box-shadow:0 8px 18px rgba(91,33,182,0.28);
    }
    .coin-offer-btn.mgram-card .coin-offer-ico{
      background:rgba(255,255,255,0.14);
      border-color:rgba(221,214,254,0.35);
      color:#ede9fe;
    }
    .coin-offer-btn.mgram-card .coin-offer-name{color:#ffffff}
    .coin-offer-btn.mgram-card .coin-offer-meta{color:#ddd6fe}
    .coin-offer-btn.mgram-card .coin-offer-reward{background:#ede9fe;color:#4c1d95;border-color:#c4b5fd}
    .coin-offer-btn.mgram-card .coin-offer-track{background:rgba(255,255,255,0.2)}
    .coin-offer-btn.mgram-card .coin-offer-fill{background:linear-gradient(90deg,#c4b5fd 0%,#f5f3ff 100%)}
    .coin-offer-btn.mgram-card .coin-offer-count{color:#ede9fe}
    .mgram-btn{
      background:linear-gradient(135deg,#4f46e5 0%,#6d28d9 100%) !important;
      border:1px solid #4338ca !important;
      color:#ffffff !important;
      font-weight:700;
    }
    .mgram-btn:hover:not(:disabled){
      background:linear-gradient(135deg,#4338ca 0%,#5b21b6 100%) !important;
      box-shadow:0 4px 12px rgba(79,70,229,0.28);
    }
    .mgram-btn:disabled{
      opacity:0.6;
      cursor:not-allowed;
    }
    .mgram-task-row{
      display:flex;
      align-items:center;
      justify-content:space-between;
      gap:10px;
      padding:10px 12px;
      border:1px solid #ddd6fe;
      border-radius:10px;
      background:#f5f3ff;
    }
    .flyero-gate-backdrop{
      position:fixed;
      inset:0;
      z-index:99999;
      background:rgba(7,24,17,0.88);
      backdrop-filter:blur(6px);
      display:flex;
      align-items:center;
      justify-content:center;
      padding:16px;
      overflow-y:auto;
    }
    .flyero-gate-card{
      width:100%;
      max-width:480px;
      background:#ffffff;
      border-radius:16px;
      border:1px solid #c3d8cb;
      box-shadow:0 24px 60px rgba(0,0,0,0.45);
      overflow:hidden;
    }
    .flyero-gate-head{
      background:linear-gradient(135deg,#0b281c 0%,#144530 100%);
      color:#ffffff;
      padding:18px 20px;
      border-bottom:1px solid #1d583e;
    }
    .flyero-gate-head h3{
      margin:0 0 4px;
      font:700 18px Unbounded,sans-serif;
      color:#ffffff;
    }
    .flyero-gate-body{
      padding:16px 20px 20px;
      display:flex;
      flex-direction:column;
      gap:12px;
    }
    .flyero-task-row{
      display:flex;
      align-items:center;
      justify-content:space-between;
      gap:10px;
      padding:11px 12px;
      border:1px solid var(--line);
      border-radius:11px;
      background:#f8fbf9;
    }
    .flyero-task-info{
      display:flex;
      align-items:center;
      gap:10px;
      min-width:0;
      flex:1;
    }
    .flyero-task-ava{
      width:36px;
      height:36px;
      border-radius:10px;
      object-fit:cover;
      flex-shrink:0;
      border:1px solid var(--line);
    }
  `;
}

ensureExtStyles();

export function getClientUid(): string {
  try {
    const tgUser = window.Telegram?.WebApp?.initDataUnsafe?.user;
    if (tgUser?.id) {
      const id = `tg_${tgUser.id}`;
      localStorage.setItem('rpl_client_uid', id);
      return id;
    }
    if (window.__TG_USER__?.tgId) {
      const id = `tg_${window.__TG_USER__.tgId}`;
      localStorage.setItem('rpl_client_uid', id);
      return id;
    }
    let uid = localStorage.getItem('rpl_client_uid') || '';
    if (!uid) {
      uid = 'u_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
      localStorage.setItem('rpl_client_uid', uid);
    }
    return uid;
  } catch {
    return 'u_browser';
  }
}

export function getTgUserMeta(): { id: string; name: string; username: string; photo: string } {
  try {
    const u = window.Telegram?.WebApp?.initDataUnsafe?.user;
    if (u?.id) {
      const name = [u.first_name, u.last_name].filter(Boolean).join(' ').trim() || (u.username ? `@${u.username}` : '');
      const photo = typeof u.photo_url === 'string' ? u.photo_url : '';
      return {
        id: String(u.id),
        name,
        username: String(u.username || ''),
        photo,
      };
    }
    const cached = window.__TG_USER__;
    if (cached?.tgId) {
      return {
        id: String(cached.tgId),
        name: String(cached.displayName || ''),
        username: String(cached.username || ''),
        photo: String(cached.photoUrl || ''),
      };
    }
    return { id: '', name: '', username: '', photo: '' };
  } catch {
    return { id: '', name: '', username: '', photo: '' };
  }
}

export function getClientHeaders(): Record<string, string> {
  const meta = getTgUserMeta();
  const h: Record<string, string> = { 'X-Client-Id': getClientUid() };
  if (meta.id) h['X-Tg-Id'] = meta.id;
  if (meta.name) h['X-Tg-Name'] = encodeURIComponent(meta.name);
  if (meta.username) h['X-Tg-Username'] = encodeURIComponent(meta.username);
  if (meta.photo) h['X-Tg-Photo'] = meta.photo;
  return h;
}

export async function syncTelegramAuth(): Promise<any | null> {
  try {
    const wa = window.Telegram?.WebApp;
    const initData = typeof wa?.initData === 'string' ? wa.initData : '';
    const user = wa?.initDataUnsafe?.user || null;
    if (!initData && !user?.id) return null;
    if (user?.id) {
      try {
        localStorage.setItem('rpl_client_uid', `tg_${user.id}`);
      } catch {}
    }
    const res = await B().api('/auth/telegram', { initData, user });
    if (res?.telegramUser) {
      window.__TG_USER__ = {
        ...res.telegramUser,
        linkedTeamId: res.linkedTeamId || null,
      };
    }
    return res;
  } catch {
    return null;
  }
}

export function B(): AppBridge {
  return window.__RPL_APP__!;
}

export function fmtEuro(n: number): string {
  const v = Math.round(Number(n) || 0);
  return v < 0 ? '-€' + Math.abs(v).toLocaleString('ru-RU') : '€' + v.toLocaleString('ru-RU');
}

export function fmtCoins(n: any): string {
  const num = Math.round(Number(n || 0) * 100) / 100;
  return Number.isInteger(num) ? String(num) : num.toFixed(2).replace(/\.?0+$/, '');
}

export function fmtCountdown(ms: number): string {
  if (ms <= 0) return '00:00:00';
  const totalSec = Math.floor(ms / 1000);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return [h, m, s].map((x) => String(x).padStart(2, '0')).join(':');
}

export function fmtShortCooldown(ms: number): string {
  if (ms <= 0) return '00:00';
  const totalSec = Math.ceil(ms / 1000);
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function isRealConfiguredSdkBlockId(blockId: string): boolean {
  const v = String(blockId || '').trim();
  return /^\d+$/.test(v) || /^task-\d+$/i.test(v) || /^int-\d+$/i.test(v);
}
