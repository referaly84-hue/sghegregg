/* Выездные матчи и логистика клуба: билеты, ж/д и авиаперелёты, гостиница, питание, медицина, чек-лист и дорожные накладки */

declare global {
  interface Window {
    __RPL_LOGISTICS__?: {
      renderClubLogisticsTab: (
        cb: HTMLElement,
        clubData: any,
        onRefreshClub: () => void,
        preselectFixtureId?: string
      ) => Promise<void>;
      openFixtureLogistics?: (fixtureId: string) => void;
    };
  }
}

function ensureLogisticsStyles() {
  if (typeof document === "undefined") return;
  let st = document.getElementById("rpl_logistics_styles") as HTMLStyleElement | null;
  if (!st) {
    st = document.createElement("style");
    st.id = "rpl_logistics_styles";
    document.head.appendChild(st);
  }
  st.textContent = `
    .log-wrap{display:flex;flex-direction:column;gap:16px}
    .log-hero{
      background:linear-gradient(135deg,#0b3b24 0%,#135235 62%,#0f452c 100%);
      color:#ffffff;
      border-radius:14px;
      padding:20px 22px;
      border:1px solid #1d6442;
      display:flex;
      flex-wrap:wrap;
      align-items:center;
      justify-content:space-between;
      gap:16px;
      box-shadow:0 8px 24px rgba(11,59,36,0.12);
    }
    .log-hero-eyebrow{font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#a7d7b8;margin-bottom:4px}
    .log-hero-title{font:700 20px Unbounded,sans-serif;margin:0 0 6px;color:#fff;letter-spacing:-0.015em}
    .log-hero-sub{font-size:13px;color:#d6e8dc;line-height:1.5;max-width:64ch}
    .log-hero-kpis{display:flex;gap:10px;flex-wrap:wrap;align-items:stretch}
    .log-kpi{
      background:rgba(255,255,255,0.08);
      border:1px solid rgba(255,255,255,0.16);
      border-radius:10px;
      padding:10px 14px;
      font-variant-numeric:tabular-nums;
      min-width:128px;
      display:flex;
      flex-direction:column;
      justify-content:center;
    }
    .log-kpi-lbl{font-size:11px;color:#bdd8c6;font-weight:500}
    .log-kpi-val{font:700 16px Unbounded,sans-serif;color:#f0c419;margin-top:3px}

    .log-trip-strip{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,248px),1fr));gap:10px}
    .log-trip-btn{
      text-align:left;
      background:var(--panel);
      border:1px solid var(--line);
      border-radius:11px;
      padding:12px 14px;
      cursor:pointer;
      transition:border-color .15s,background .15s,box-shadow .15s;
      display:flex;
      flex-direction:column;
      gap:7px;
      font-variant-numeric:tabular-nums;
    }
    .log-trip-btn:hover{border-color:var(--green);background:#f9fcfa}
    .log-trip-btn.on{
      border-color:var(--deep);
      border-width:2px;
      background:#f0f8f2;
      box-shadow:0 4px 14px rgba(11,59,36,0.08);
    }
    .log-trip-top{display:flex;align-items:center;justify-content:space-between;gap:8px}
    .log-trip-opp{display:flex;align-items:center;gap:8px;font-weight:700;font-size:14px;color:var(--ink);min-width:0}
    .log-trip-opp img{width:24px;height:24px;object-fit:contain;flex-shrink:0}
    .log-trip-meta{font-size:12px;color:var(--muted);line-height:1.4}
    .log-trip-foot{display:flex;align-items:center;justify-content:space-between;gap:8px;padding-top:6px;border-top:1px solid rgba(0,0,0,0.06);font-size:12px}
    .log-status-ok{font-weight:700;color:#15803d}
    .log-status-warn{font-weight:700;color:#b91c1c}
    .log-status-inc{font-weight:700;color:#b45309}

    .log-brief{
      background:var(--panel);
      border:1px solid var(--line);
      border-radius:12px;
      padding:16px 18px;
      display:flex;
      flex-direction:column;
      gap:12px;
      font-variant-numeric:tabular-nums;
    }
    .log-brief-top{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-start;gap:12px}
    .log-route-title{font:700 17px Onest,sans-serif;color:var(--deep);letter-spacing:-0.01em}
    .log-route-meta{font-size:13px;color:var(--muted);margin-top:4px;line-height:1.4}
    .log-presets{display:flex;gap:6px;flex-wrap:wrap;align-items:center}
    .log-preset-btn{
      background:#f4f7f5;
      color:var(--deep);
      border:1px solid var(--line);
      border-radius:8px;
      padding:7px 12px;
      font-size:12.5px;
      font-weight:700;
      cursor:pointer;
      transition:background .15s,border-color .15s;
    }
    .log-preset-btn:hover{background:#e5f2ea;border-color:var(--green)}

    .log-sky-banner{
      border-radius:9px;
      padding:11px 14px;
      border:1px solid;
      display:flex;
      flex-wrap:wrap;
      justify-content:space-between;
      align-items:center;
      gap:10px;
      font-size:12.5px;
      line-height:1.45;
    }
    .log-sky-banner.clear{background:#f2faf5;border-color:#bfe3cc;color:#14532d}
    .log-sky-banner.caution{background:#fffbeb;border-color:#fde68a;color:#78350f}
    .log-sky-banner.high{background:#fef2f2;border-color:#fecaca;color:#7f1d1d}
    .log-sky-title{font-weight:800;font-size:13px;margin-bottom:2px}

    .log-sec{
      background:var(--panel);
      border:1px solid var(--line);
      border-radius:12px;
      padding:18px;
    }
    .log-sec-head{display:flex;justify-content:space-between;align-items:baseline;gap:10px;margin-bottom:13px;flex-wrap:wrap;padding-bottom:9px;border-bottom:1px solid var(--line)}
    .log-sec-title{font:700 15px Onest,sans-serif;color:var(--deep);margin:0}
    .log-sec-hint{font-size:12.5px;color:var(--muted)}
    .log-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,255px),1fr));gap:10px}
    .log-grid-2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}
    @media(max-width:780px){.log-grid-2{grid-template-columns:minmax(0,1fr)}}
    @media(max-width:680px){
      .log-hero{padding:14px 13px;gap:12px}
      .log-hero-title{font-size:17px}
      .log-hero-kpis{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));width:100%}
      .log-kpi{min-width:0;padding:9px 11px}
      .log-sec,.log-brief{padding:14px 12px}
    }

    .log-opt{
      text-align:left;
      background:#ffffff;
      border:1px solid var(--line);
      border-radius:10px;
      padding:12px 14px;
      cursor:pointer;
      transition:border-color .15s,background .15s,box-shadow .15s;
      display:flex;
      flex-direction:column;
      justify-content:space-between;
      gap:8px;
      font-variant-numeric:tabular-nums;
      position:relative;
    }
    .log-opt:hover:not(:disabled){border-color:var(--green);background:#f8fcf9}
    .log-opt.on{
      border-color:var(--green);
      border-width:2px;
      background:#eff8f2;
      box-shadow:0 2px 10px rgba(22,122,68,0.08);
    }
    .log-opt:disabled{opacity:.52;cursor:not-allowed;background:#f7f8f7}
    .log-opt-row{display:flex;justify-content:space-between;align-items:flex-start;gap:10px}
    .log-opt-name{font-weight:700;font-size:13.5px;color:var(--ink);line-height:1.35}
    .log-opt-price{font-weight:800;font-size:13.5px;color:var(--deep);white-space:nowrap;flex-shrink:0}
    .log-opt-sub{font-size:12px;color:var(--muted);line-height:1.45}
    .log-opt-stats{
      font-size:11.5px;
      color:var(--ink);
      opacity:.88;
      display:flex;
      gap:8px;
      flex-wrap:wrap;
      padding-top:7px;
      border-top:1px solid rgba(0,0,0,0.06);
      align-items:center;
    }

    .log-checklist{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}
    @media(max-width:680px){.log-checklist{grid-template-columns:minmax(0,1fr)}}
    .log-grid-3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}
    @media(max-width:1020px){.log-grid-3{grid-template-columns:minmax(0,1fr)}}
    .log-chk{
      display:flex;align-items:center;gap:10px;
      padding:10px 13px;border:1px solid var(--line);border-radius:9px;background:#fff;cursor:pointer;font-size:13px;color:var(--ink);
      transition:border-color .15s,background .15s;
    }
    .log-chk:hover{border-color:var(--green);background:#f9fcfa}
    .log-chk input{width:17px;height:17px;accent-color:var(--green);margin:0;flex-shrink:0}
    .log-extra-card{
      display:flex;align-items:flex-start;justify-content:space-between;gap:10px;
      padding:11px 13px;border:1px solid var(--line);border-radius:10px;background:#fff;cursor:pointer;text-align:left;
      transition:border-color .15s,background .15s,box-shadow .15s;
    }
    .log-extra-card:hover:not(:disabled){border-color:var(--green);background:#f8fcf9}
    .log-extra-card.on{border-color:var(--green);border-width:2px;background:#eff8f2}
    .log-extra-card:disabled{opacity:.55;cursor:not-allowed;background:#f7f8f7}
    .log-note-inp{
      width:100%;box-sizing:border-box;padding:10px 12px;border:1px solid var(--line);border-radius:9px;
      font:400 13.5px Onest,sans-serif;color:var(--ink);background:#fff;margin-top:6px;
    }
    .log-note-inp:focus{outline:none;border-color:var(--green)}

    .log-inc-box{
      background:#fffbeb;
      border:1px solid #f59e0b;
      border-radius:11px;
      padding:14px 16px;
      display:flex;
      flex-wrap:wrap;
      align-items:center;
      justify-content:space-between;
      gap:12px;
    }
    .log-inc-box.resolved{background:#f0fdf4;border-color:#86efac}

    .log-footer-bar{
      background:linear-gradient(135deg,#0b3b24 0%,#124e32 100%);
      color:#fff;
      border-radius:12px;
      padding:18px 20px;
      display:flex;
      flex-direction:column;
      gap:14px;
      font-variant-numeric:tabular-nums;
      box-shadow:0 8px 20px rgba(11,59,36,0.14);
    }
    .log-footer-top{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:16px}
    .log-footer-metrics{display:flex;gap:20px;flex-wrap:wrap;align-items:center}
    .log-fm-lbl{font-size:11px;color:#b8d4c2}
    .log-fm-val{font-weight:800;font-size:16px;color:#fff;margin-top:2px}
    .log-meter-row{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;padding-top:10px;border-top:1px solid rgba(255,255,255,0.14)}
    .log-breakdown{font-size:12px;color:#cce3d4}
    .log-ai-note{font-size:12.5px;color:#d9eee1;line-height:1.45}
    .log-lock-banner{
      border-radius:9px;
      padding:10px 14px;
      border:1px solid;
      font-size:12.5px;
      line-height:1.45;
      display:flex;
      flex-wrap:wrap;
      align-items:center;
      justify-content:space-between;
      gap:8px;
    }
    .log-lock-banner.locked{background:#fef2f2;border-color:#fecaca;color:#991b1b;font-weight:600}
    .log-lock-banner.soon{background:#fffbeb;border-color:#fcd34d;color:#92400e;font-weight:600}
    .log-lock-banner.info{background:#f8fafc;border-color:var(--line);color:var(--muted)}
    .log-status-locked{font-weight:700;color:#991b1b}
    .log-preset-btn:disabled{opacity:.5;cursor:not-allowed}
    .log-chk.disabled{opacity:.58;cursor:not-allowed;background:#f7f8f7}
    .log-chk.disabled:hover{border-color:var(--line);background:#f7f8f7}
    #btn_log_save:disabled,#btn_log_resolve_inc:disabled{opacity:.55;cursor:not-allowed}
  `;
}

const AWAY_LOGISTICS_LOCK_BEFORE_MS = 60 * 60 * 1000;

function getClientLogisticsLockInfo(f: any, nowMs = Date.now()) {
  if (!f || (f.status && f.status !== "scheduled")) {
    return {
      locked: true,
      reason: "status" as const,
      lockAt: f?.logisticsLockAt ?? null,
      kickoffAt: f?.realStartAt ?? null,
      remainingToLockMs: 0,
    };
  }
  if (f?.noRestrictions || f?.logisticsLockExempt || f?.hasRealSchedule === false) {
    return {
      locked: false,
      reason: null,
      lockAt: null,
      kickoffAt: Number.isFinite(f?.realStartAt) ? Number(f.realStartAt) : null,
      remainingToLockMs: Infinity,
    };
  }
  const hasExplicitDate = /^\d{4}-\d{2}-\d{2}$/.test(String(f.realDate || "").trim());
  if (!hasExplicitDate && !Number.isFinite(f?.logisticsLockAt)) {
    return {
      locked: !!f?.logisticsLocked,
      reason: f?.logisticsLocked ? ("time" as const) : null,
      lockAt: null,
      kickoffAt: null,
      remainingToLockMs: Infinity,
    };
  }
  let kickoffAt: number | null = null;
  if (hasExplicitDate) {
    const rd = String(f.realDate).trim();
    const rt = String(f?.realTime || f?.time || "12:00").trim();
    const m = rt.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?/);
    const hhmmss = m ? `${m[1].padStart(2, "0")}:${m[2]}:${m[3] || "00"}` : "12:00:00";
    const parsed = Date.parse(`${rd}T${hhmmss}+03:00`);
    if (Number.isFinite(parsed)) kickoffAt = parsed;
  } else if (Number.isFinite(f?.realStartAt)) {
    kickoffAt = Number(f.realStartAt);
  }
  const lockAt = Number.isFinite(f?.logisticsLockAt)
    ? Number(f.logisticsLockAt)
    : kickoffAt !== null
      ? kickoffAt - AWAY_LOGISTICS_LOCK_BEFORE_MS
      : null;
  if (lockAt === null) {
    return {
      locked: !!f?.logisticsLocked,
      reason: f?.logisticsLocked ? ("time" as const) : null,
      lockAt: null,
      kickoffAt,
      remainingToLockMs: Infinity,
    };
  }
  const locked = !!f?.logisticsLocked || nowMs >= lockAt;
  return {
    locked,
    reason: locked ? ("time" as const) : null,
    lockAt,
    kickoffAt,
    remainingToLockMs: Math.max(0, lockAt - nowMs),
  };
}

function formatLogisticsLockRemaining(ms: number): string {
  if (!Number.isFinite(ms) || ms <= 0) return "0 сек";
  const totalSec = Math.ceil(ms / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  if (mins >= 60) {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return m ? `${h} ч ${m} мин` : `${h} ч`;
  }
  if (mins >= 1) return `${mins} мин ${String(secs).padStart(2, "0")} сек`;
  return `${secs} сек`;
}

function fmtEuro(n: number): string {
  const v = Math.round(Number(n || 0));
  return v < 0 ? "-€" + Math.abs(v).toLocaleString("ru-RU") : "€" + v.toLocaleString("ru-RU");
}

function fmtDateRu(d?: string): string {
  if (!d) return "—";
  const m = String(d).match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return d;
  return `${m[3]}.${m[2]}.${m[1]}`;
}

function roundMoneyClient(n: number): number {
  return Math.max(0, Math.round(n / 50) * 50);
}

function fmtRub(eur: number): string {
  const rub = Math.round(Number(eur || 0) * 105);
  return rub.toLocaleString("ru-RU") + " ₽";
}

function computeClientPreview(catalog: any, sel: any) {
  const tr = (catalog.transportOptions || []).find((x: any) => x.id === sel.transport) || catalog.transportOptions[0];
  const del = (catalog.delegationOptions || []).find((x: any) => x.id === sel.delegation) || catalog.delegationOptions[0];
  const hot = (catalog.hotelOptions || []).find((x: any) => x.id === sel.hotel) || catalog.hotelOptions[0];
  const arr = (catalog.arrivalOptions || []).find((x: any) => x.id === sel.arrival) || catalog.arrivalOptions[0];
  const cat = (catalog.cateringOptions || []).find((x: any) => x.id === sel.catering) || catalog.cateringOptions[0];
  const med = (catalog.medicalOptions || []).find((x: any) => x.id === sel.medical) || catalog.medicalOptions[0];
  const atm = (catalog.atmosphereOptions || []).find((x: any) => x.id === sel.atmosphere) || (catalog.atmosphereOptions || [])[0];
  const loc = (catalog.localTransferOptions || []).find((x: any) => x.id === sel.localTransfer) || catalog.localTransferOptions[0];
  const trn = (catalog.trainingPitchOptions || []).find((x: any) => x.id === sel.trainingPitch) || catalog.trainingPitchOptions[0];
  const ins = (catalog.insuranceOptions || []).find((x: any) => x.id === sel.insurance) || catalog.insuranceOptions[0];

  const pickedExtras = (catalog.extraOptions || []).filter((ex: any) => !!sel.extras?.[ex.id]);
  const directExtrasCost = pickedExtras.reduce((acc: number, ex: any) => acc + Number(ex.cost || 0), 0);

  const transportCost = roundMoneyClient(tr?.cost || 0);
  const hotelCost = roundMoneyClient((hot?.baseCost || 0) * (arr?.hotelMultiplier || 1));
  const extrasCost = roundMoneyClient(
    (del?.cost || 0) + (cat?.cost || 0) + (med?.cost || 0) + (atm?.cost || 0) + (loc?.cost || 0) + (trn?.cost || 0) + (ins?.cost || 0) + directExtrasCost
  );
  const totalCost = roundMoneyClient(transportCost + hotelCost + extrasCost);

  return {
    transportCost,
    hotelCost,
    extrasCost,
    totalCost,
    travelHours: tr?.travelHours || 1,
  };
}

function buildPresetSelection(catalog: any, preset: "economy" | "standard" | "camp" | "premium"): any {
  const availTr = (catalog.transportOptions || []).filter((x: any) => x.available !== false);
  const pickTr = (ids: string[]) => {
    for (const id of ids) {
      const f = availTr.find((x: any) => x.id === id);
      if (f) return f.id;
    }
    return availTr[0]?.id || "bus";
  };

  if (preset === "economy") {
    return {
      transport: pickTr(["local_bus", "bus", "train_platzkart", "train_coupe", "flight_regular"]),
      delegation: "base",
      hotel: "economy_3",
      arrival: "matchday",
      catering: "hotel_buffet",
      medical: "standard_kit",
      atmosphere: "strict_regime",
      localTransfer: "rented_bus",
      trainingPitch: "none",
      insurance: "none",
      extras: {},
      kitPrep: { reserveKit: true, weatherGear: true, studsCheck: true, docsVerified: true, videoGear: true, matchBalls: true },
      customNote: "",
    };
  }
  if (preset === "camp") {
    return {
      transport: pickTr(
        catalog.skyStatus?.level === "high"
          ? ["local_camp", "train_sv", "combo_air_rail", "train_coupe", "flight_comfort", "bus"]
          : ["local_camp", "flight_comfort", "train_sv", "combo_air_rail", "flight_regular", "bus"]
      ),
      delegation: "extended",
      hotel: "suburban_sanatorium",
      arrival: catalog.isSameCity ? "minus_1" : (catalog.distKm >= 300 ? "minus_2" : "minus_1"),
      catering: "club_chef",
      medical: "cryo_lab",
      atmosphere: "strict_regime",
      localTransfer: "escort",
      trainingPitch: "rent_pitch",
      insurance: "backup_plan",
      extras: { acoustic_isolation: true, security_guard: true },
      kitPrep: { reserveKit: true, weatherGear: true, studsCheck: true, docsVerified: true, videoGear: true, matchBalls: true },
      customNote: "",
    };
  }
  if (preset === "premium") {
    return {
      transport: pickTr(["local_camp", "flight_charter", "flight_comfort", "train_sv"]),
      delegation: "vip_board",
      hotel: "resort_5",
      arrival: catalog.isSameCity
        ? "minus_1"
        : catalog.timezoneShiftH >= 2 || catalog.distKm >= 1300
          ? "minus_2"
          : "minus_1",
      catering: "molecular_recovery",
      medical: "cryo_lab",
      atmosphere: "team_dinner",
      localTransfer: "escort",
      trainingPitch: "rent_pitch",
      insurance: "standby_charter",
      extras: { barista_coffee: true, acoustic_isolation: true, security_guard: true, post_match_recovery: true },
      kitPrep: { reserveKit: true, weatherGear: true, studsCheck: true, docsVerified: true, videoGear: true, matchBalls: true },
      customNote: "",
    };
  }
  // standard
  return {
    transport: pickTr(
      catalog.skyStatus?.level === "high"
        ? ["local_bus", "train_sv", "train_coupe", "combo_air_rail", "flight_comfort", "flight_regular", "bus"]
        : ["local_bus", "train_sv", "flight_comfort", "train_coupe", "flight_regular", "bus"]
    ),
    delegation: "extended",
    hotel: "business_4",
    arrival: catalog.isSameCity
      ? "matchday"
      : catalog.timezoneShiftH >= 2 || catalog.distKm >= 1500
        ? "minus_2"
        : "minus_1",
    catering: "sport_menu",
    medical: "physio_mobile",
    atmosphere: "team_dinner",
    localTransfer: "branded_coach",
    trainingPitch: "rent_pitch",
    insurance: "backup_plan",
    extras: { post_match_recovery: true },
    kitPrep: { reserveKit: true, weatherGear: true, studsCheck: true, docsVerified: true, videoGear: true, matchBalls: true },
    customNote: "",
  };
}

let activeSelectedFixtureId = "";

async function renderClubLogisticsTab(
  cb: HTMLElement,
  _clubData: any,
  onRefreshClub: () => void,
  preselectFixtureId?: string
) {
  ensureLogisticsStyles();
  const app = window.__RPL_APP__;
  if (!app) {
    cb.innerHTML = '<div class="panel warn">Модуль логистики не подключён к ядру приложения</div>';
    return;
  }
  const { api, act, e, S, toast } = app;
  const notifyErr = (msg: string) => (toast ? toast(msg, true) : void 0);
  const tid = app.getClubTid ? app.getClubTid() : "";
  const q = tid ? `?teamId=${encodeURIComponent(tid)}` : "";
  const withT = (obj: any) => (tid ? { ...obj, teamId: tid } : obj);

  cb.innerHTML = '<div class="panel muted">Загружаем расписание выездов, тарифы билетов и гостиниц…</div>';

  let data: any;
  try {
    data = await api(`/club/logistics${q}`);
  } catch (err: any) {
    cb.innerHTML = `
      <div class="panel">
        <div style="color:#991b1b;font-weight:700;margin-bottom:8px">Не удалось загрузить логистику выездов: ${e(err?.message || "ошибка сети")}</div>
        <button type="button" class="btn sm" id="btn_log_retry">Повторить</button>
      </div>`;
    cb.querySelector("#btn_log_retry")?.addEventListener("click", () =>
      renderClubLogisticsTab(cb, _clubData, onRefreshClub, preselectFixtureId)
    );
    return;
  }

  const trips: any[] = Array.isArray(data?.trips) ? data.trips : [];
  if (!trips.length) {
    cb.innerHTML = `
      <div class="log-wrap">
        <div class="log-hero">
          <div>
            <div class="log-hero-eyebrow">Штаб команды и операционный центр</div>
            <h2 class="log-hero-title">Выездные матчи и логистика</h2>
            <div class="log-hero-sub">Здесь начальник команды организует ж/д и авиабилеты, гостиницы, питание, сопровождение и предматчевую подготовку к гостевым и нейтральным матчам.</div>
          </div>
          <div class="log-kpi">
            <div class="log-kpi-lbl">Баланс клуба</div>
            <div class="log-kpi-val">${e(data?.team?.formattedBudget || fmtEuro(data?.team?.budget || 0))}</div>
          </div>
        </div>
        <div class="panel empty">
          Ближайших выездных матчей в календаре пока нет — ближайшие игры пройдут дома или расписание ещё не сформировано.
        </div>
      </div>`;
    return;
  }

  if (preselectFixtureId && trips.some((t) => t.fixture.id === preselectFixtureId)) {
    activeSelectedFixtureId = preselectFixtureId;
  } else if (!activeSelectedFixtureId || !trips.some((t) => t.fixture.id === activeSelectedFixtureId)) {
    const firstUnplanned = trips.find((t) => !t.organized);
    activeSelectedFixtureId = (firstUnplanned || trips[0]).fixture.id;
  }

  const draftByFixture: Record<string, any> = {};
  for (const t of trips) {
    draftByFixture[t.fixture.id] = JSON.parse(JSON.stringify(t.saved?.selection || t.defaultSelection));
  }

  let logisticsTimer: ReturnType<typeof setInterval> | null = null;
  const stopLogisticsTimer = () => {
    if (logisticsTimer) {
      clearInterval(logisticsTimer);
      logisticsTimer = null;
    }
  };

  const renderUI = () => {
    stopLogisticsTimer();
    const trip = trips.find((t) => t.fixture.id === activeSelectedFixtureId) || trips[0];
    const f = trip.fixture;
    const cat = trip.catalog;
    const sky = cat.skyStatus || { level: "clear", headline: "Небо открыто", detail: "" };
    const sel = draftByFixture[f.id];
    const saved = trip.saved;
    const incident = saved?.incident || null;
    const prevPaid = Number(saved?.paidAmount || 0);
    const ev = computeClientPreview(cat, sel);
    const deltaCost = ev.totalCost - prevPaid;
    const curBudget = Number(data?.team?.budget || 0);
    const cantAfford = deltaCost > 0 && curBudget < deltaCost;
    const lockInfo = getClientLogisticsLockInfo(f);
    const isLocked = lockInfo.locked;
    const prevSavedNote = String(saved?.selection?.customNote || "").trim().slice(0, 140);
    const curDraftNote = String(sel.customNote || "").trim().slice(0, 140);
    const needsAdForNote = Boolean(curDraftNote && curDraftNote !== prevSavedNote);
    const formatSaveBtnText = (needsAd: boolean) => {
      if (isLocked) return "🔒 Логистика закрыта (<1 ч)";
      const base = saved
        ? (deltaCost === 0 ? "Обновить план выезда" : deltaCost > 0 ? `Доплатить ${fmtEuro(deltaCost)} и сохранить` : `Сохранить (возврат ${fmtEuro(Math.abs(deltaCost))})`)
        : `Оплатить ${fmtEuro(ev.totalCost)} и утвердить выезд`;
      return needsAd ? `📺 Реклама (клик) · ${base}` : base;
    };

    const tripStatusLabel = incident && !incident.resolved
      ? "Дорожная накладка"
      : trip.organized
        ? "Выезд оформлен"
        : "Не оформлен";
    const tripStatusColor = incident && !incident.resolved
      ? "#fde047"
      : trip.organized
        ? "#86efac"
        : "#fca5a5";

    const renderTripCard = (item: any) => {
      const fx = item.fixture;
      const isOn = fx.id === f.id;
      const tripLock = getClientLogisticsLockInfo(fx);
      const hasInc = !!(item.saved?.incident && !item.saved.incident.resolved);
      const skyLvl = item.catalog?.skyStatus?.level;
      const statusHtml = tripLock.locked
        ? `<span class="log-status-locked">🔒 Закрыто (&lt;1 ч)${item.organized ? " · Оформлен" : ""}</span>`
        : hasInc
          ? `<span class="log-status-inc">Дорожная накладка</span>`
          : item.organized
            ? `<span class="log-status-ok">Выезд оформлен</span>`
            : `<span class="log-status-warn">Не оформлен · риск ТН 0:3 и штрафа</span>`;
      const corridorNote = !tripLock.locked && Number.isFinite(tripLock.remainingToLockMs) && tripLock.remainingToLockMs <= 3 * 60 * 60 * 1000
        ? `<span data-trip-lock-cd="${e(fx.id)}" style="color:#b45309;font-weight:700">⏳ ещё ${formatLogisticsLockRemaining(tripLock.remainingToLockMs)}</span>`
        : !item.catalog?.destAirport
          ? "Аэропорт закрыт"
          : skyLvl === "high"
            ? "Ограничения неба / погода"
            : skyLvl === "caution"
              ? "Возможен «Ковёр» / погода"
              : "Дорога открыта";
      return `
        <button type="button" class="log-trip-btn ${isOn ? "on" : ""}" data-log-pick="${e(fx.id)}">
          <div class="log-trip-top">
            <div class="log-trip-opp">
              ${fx.oppLogo ? `<img src="${e(fx.oppLogo)}" alt=""/>` : ""}
              <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${e(fx.oppName)}</span>
            </div>
            <span class="small muted">${e(fmtDateRu(fx.gameDate || fx.date))}</span>
          </div>
          <div class="log-trip-meta">
            ${e(item.catalog.destCity)} · ${item.catalog.distKm} км${item.catalog.timezoneShiftH ? ` · разница поясов ${item.catalog.timezoneShiftH} ч` : ""} · ${e(fx.compName || fx.comp)}
          </div>
          <div class="log-trip-foot">
            ${statusHtml}
            <span class="small muted">${corridorNote}</span>
          </div>
        </button>`;
    };

    cb.innerHTML = `
      <div class="log-wrap">
        <div class="log-hero">
          <div>
            <div class="log-hero-eyebrow">Логистика выездов · ${e(data.team.name)}</div>
            <h2 class="log-hero-title">Выездные матчи и командировки</h2>
            <div class="log-hero-sub">Выбирайте поезда или авиарейсы с учётом реальной воздушной обстановки (план «Ковёр», погода), бронируйте гостиницу, время заезда, питание и эскорт до арены.</div>
          </div>
          <div class="log-hero-kpis">
            <div class="log-kpi">
              <div class="log-kpi-lbl">База клуба</div>
              <div class="log-kpi-val" style="color:#fff">${e(data.team.city)}</div>
            </div>
            <div class="log-kpi">
              <div class="log-kpi-lbl">Открытые выезды</div>
              <div class="log-kpi-val" style="color:${data.unplannedCount > 0 ? "#fca5a5" : "#86efac"}">${data.unplannedCount} из ${trips.length}</div>
            </div>
            <div class="log-kpi">
              <div class="log-kpi-lbl">Баланс клуба</div>
              <div class="log-kpi-val">${e(data.team.formattedBudget)}</div>
            </div>
          </div>
        </div>

        <div class="log-trip-strip">
          ${trips.map(renderTripCard).join("")}
        </div>

        <div class="log-brief">
          <div class="log-brief-top">
            <div style="min-width:240px">
              <div class="log-route-title">
                ${e(cat.originCity)} → ${e(cat.destCity)} · ${trip.role === "neutral" ? "Нейтральное поле" : "Выезд"} против «${e(f.oppName)}»
              </div>
              <div class="log-route-meta">
                ${e(cat.destStadium)} · ${cat.distKm} км${cat.timezoneShiftH ? ` · разница поясов ${cat.timezoneShiftH} ч` : ""} · Матч: ${e(fmtDateRu(f.gameDate || f.date))} ${e(f.gameTime || f.time || "")}
              </div>
              ${cat.originFromCamp ? `<div class="small" style="margin-top:4px;color:#1d4ed8;font-weight:600">Выезд с текущих сборов: г. ${e(cat.originFromCamp.city)} (${e(cat.originFromCamp.hotelName)})</div>` : ""}
              ${f.weatherShort ? `<div class="small" style="margin-top:4px;color:var(--ink)">Погода в городе матча: <b>${e(f.weather || f.weatherShort)}</b></div>` : ""}
            </div>
            <div class="log-presets">
              <span class="small muted" style="font-weight:600;margin-right:2px">Быстрая смета:</span>
              <button type="button" class="log-preset-btn" data-log-preset="economy" ${isLocked ? "disabled" : ""}>Эконом</button>
              <button type="button" class="log-preset-btn" data-log-preset="standard" ${isLocked ? "disabled" : ""}>Стандарт</button>
              <button type="button" class="log-preset-btn" data-log-preset="camp" ${isLocked ? "disabled" : ""}>Закрытый сбор</button>
              <button type="button" class="log-preset-btn" data-log-preset="premium" ${isLocked ? "disabled" : ""}>Премиум / Чартер</button>
            </div>
          </div>

          ${isLocked
            ? `<div class="log-lock-banner locked"><span>🔒 До начала матча осталось менее 1 часа — оформление, изменение выездной логистики и устранение накладок уже закрыты.</span></div>`
            : f?.logisticsLockExempt
              ? `<div class="log-lock-banner info"><span>🔓 Для вторых команд блокировка за 1 час до матча снята — выездную логистику можно оформлять и менять вплоть до старта игры (расчёт цен: 1 € = 105 ₽).</span></div>`
              : Number.isFinite(lockInfo.remainingToLockMs) && lockInfo.remainingToLockMs <= 3 * 60 * 60 * 1000
                ? `<div class="log-lock-banner soon" id="log_lock_banner"><span>⏳ Выездная логистика закрывается за 1 час до матча — осталось: <b id="log_lock_cd">${formatLogisticsLockRemaining(lockInfo.remainingToLockMs)}</b></span></div>`
                : `<div class="log-lock-banner info"><span>ℹ️ Выездную логистику можно оформить или изменить не позднее чем за 1 час до начала матча. Влияние поездки на игру команды определяет нейросеть (расчёт цен: 1 € = 105 ₽).</span></div>`}

          <div class="log-sky-banner ${e(sky.level || "clear")}">
            <div style="flex:1;min-width:240px">
              <div class="log-sky-title">${e(sky.headline)}</div>
              <div>${e(sky.detail)}</div>
            </div>
            <div style="font-weight:700;white-space:nowrap">
              ${cat.canUseRail ? "Ж/д пути открыты" : "Только авиаперелёт"}
            </div>
          </div>
        </div>

        ${incident ? `
          <div class="log-inc-box ${incident.resolved ? "resolved" : ""}">
            <div style="flex:1;min-width:240px">
              <div style="font-weight:800;font-size:14px;color:${incident.resolved ? "#166534" : "#9a3412"}">
                ${incident.resolved ? "✅ Дорожная накладка устранена: " : "⚠ Дорожная накладка: "}${e(incident.title)}
              </div>
              <div class="small" style="margin-top:3px;color:var(--ink);line-height:1.45">
                ${e(incident.description)}
              </div>
            </div>
            ${!incident.resolved ? `
              <button type="button" class="btn sm" id="btn_log_resolve_inc" style="background:#b45309;color:#fff;white-space:nowrap" ${isLocked ? `disabled title="Редактирование закрыто менее чем за 1 час до матча"` : ""}>
                ${isLocked ? "Закрыто (<1 ч)" : `${e(incident.fixLabel)} (${fmtEuro(incident.fixCost)})`}
              </button>` : ""}
          </div>
        ` : ""}

        <div class="log-sec">
          <div class="log-sec-head">
            <h3 class="log-sec-title">01. Билеты, транспорт и делегация</h3>
            <span class="log-sec-hint">Дистанция ${cat.distKm} км · выберите способ передвижения и состав делегации</span>
          </div>
          <div class="log-grid">
            ${cat.transportOptions.map((o: any) => {
              const modeLabel =
                o.modeKind === "rail"
                  ? "Железная дорога"
                  : o.modeKind === "air"
                    ? "Авиаперелёт"
                    : o.modeKind === "combo"
                      ? "Комбо (Авиа + Ж/Д)"
                      : "Наземный транспорт";
              return `
              <button type="button" class="log-opt ${sel.transport === o.id ? "on" : ""}" data-opt-group="transport" data-opt-val="${e(o.id)}" ${isLocked || o.available === false ? "disabled" : ""}>
                <div>
                  <div class="log-opt-row">
                    <div class="log-opt-name">${e(o.label)}</div>
                    <span class="log-opt-price">${fmtEuro(o.cost)}</span>
                  </div>
                  <div class="log-opt-sub" style="margin-top:5px">${e(o.available === false && o.disabledReason ? o.disabledReason : o.subtitle)}</div>
                </div>
                <div class="log-opt-stats">
                  <span>~${o.travelHours} ч в пути</span>
                  <span>·</span>
                  <span>${modeLabel}</span>
                </div>
              </button>`;
            }).join("")}
          </div>

          <div style="margin-top:14px;padding-top:12px;border-top:1px solid var(--line)">
            <div class="small" style="font-weight:700;margin-bottom:8px;color:var(--deep)">Квота билетов делегации и гостевой сектор</div>
            <div class="log-grid">
              ${cat.delegationOptions.map((o: any) => `
                <button type="button" class="log-opt ${sel.delegation === o.id ? "on" : ""}" data-opt-group="delegation" data-opt-val="${e(o.id)}" ${isLocked ? "disabled" : ""}>
                  <div>
                    <div class="log-opt-row">
                      <span class="log-opt-name">${e(o.label)}</span>
                      <span class="log-opt-price">${o.cost > 0 ? fmtEuro(o.cost) : "Включено"}</span>
                    </div>
                    <div class="log-opt-sub" style="margin-top:4px">${e(o.subtitle)}</div>
                  </div>
                </button>
              `).join("")}
            </div>
          </div>
        </div>

        <div class="log-sec">
          <div class="log-sec-head">
            <h3 class="log-sec-title">02. Гостиница и окно заезда</h3>
            <span class="log-sec-hint">Размещение в г. ${e(cat.destCity)} и время на акклиматизацию</span>
          </div>
          <div class="log-grid">
            ${cat.hotelOptions.map((o: any) => {
              const arrObj = cat.arrivalOptions.find((a: any) => a.id === sel.arrival) || cat.arrivalOptions[0];
              const calcCost = roundMoneyClient(o.baseCost * (arrObj?.hotelMultiplier || 1));
              return `
                <button type="button" class="log-opt ${sel.hotel === o.id ? "on" : ""}" data-opt-group="hotel" data-opt-val="${e(o.id)}" ${isLocked ? "disabled" : ""}>
                  <div>
                    <div class="log-opt-row">
                      <span class="log-opt-name">${e(o.label)}</span>
                      <span class="log-opt-price">${fmtEuro(calcCost)}</span>
                    </div>
                    <div class="log-opt-sub" style="margin-top:4px">${e(o.subtitle)}</div>
                  </div>
                </button>`;
            }).join("")}
          </div>

          <div style="margin-top:14px;padding-top:12px;border-top:1px solid var(--line)">
            <div class="small" style="font-weight:700;margin-bottom:8px;color:var(--deep)">График заезда команды</div>
            <div class="log-grid">
              ${cat.arrivalOptions.map((o: any) => `
                <button type="button" class="log-opt ${sel.arrival === o.id ? "on" : ""}" data-opt-group="arrival" data-opt-val="${e(o.id)}" ${isLocked || o.available === false ? "disabled" : ""}>
                  <div>
                    <div class="log-opt-row">
                      <span class="log-opt-name">${e(o.label)}</span>
                      <span class="log-opt-price">×${o.hotelMultiplier} к отелю</span>
                    </div>
                    <div class="log-opt-sub" style="margin-top:4px">${e(o.available === false ? "Доступно на дальних выездах от 300 км" : o.subtitle)}</div>
                  </div>
                </button>
              `).join("")}
            </div>
          </div>
        </div>

        <div class="log-grid-3">
          <div class="log-sec">
            <div class="log-sec-head">
              <h3 class="log-sec-title">03. Питание команды</h3>
              <span class="log-sec-hint">Рацион делегации</span>
            </div>
            <div style="display:flex;flex-direction:column;gap:8px">
              ${cat.cateringOptions.map((o: any) => `
                <button type="button" class="log-opt ${sel.catering === o.id ? "on" : ""}" data-opt-group="catering" data-opt-val="${e(o.id)}" ${isLocked ? "disabled" : ""}>
                  <div class="log-opt-row">
                    <span class="log-opt-name">${e(o.label)}</span>
                    <span class="log-opt-price">${o.cost > 0 ? fmtEuro(o.cost) : "€0"}</span>
                  </div>
                  <div class="log-opt-sub">${e(o.subtitle)}</div>
                </button>
              `).join("")}
            </div>
          </div>

          <div class="log-sec">
            <div class="log-sec-head">
              <h3 class="log-sec-title">04. Медицина и восстановление</h3>
              <span class="log-sec-hint">Физиология на выезде</span>
            </div>
            <div style="display:flex;flex-direction:column;gap:8px">
              ${cat.medicalOptions.map((o: any) => `
                <button type="button" class="log-opt ${sel.medical === o.id ? "on" : ""}" data-opt-group="medical" data-opt-val="${e(o.id)}" ${isLocked ? "disabled" : ""}>
                  <div class="log-opt-row">
                    <span class="log-opt-name">${e(o.label)}</span>
                    <span class="log-opt-price">${o.cost > 0 ? fmtEuro(o.cost) : "€0"}</span>
                  </div>
                  <div class="log-opt-sub">${e(o.subtitle)}</div>
                </button>
              `).join("")}
            </div>
          </div>

          <div class="log-sec">
            <div class="log-sec-head">
              <h3 class="log-sec-title">05. Режим и атмосфера</h3>
              <span class="log-sec-hint">Быт делегации</span>
            </div>
            <div style="display:flex;flex-direction:column;gap:8px">
              ${(cat.atmosphereOptions || []).map((o: any) => `
                <button type="button" class="log-opt ${sel.atmosphere === o.id ? "on" : ""}" data-opt-group="atmosphere" data-opt-val="${e(o.id)}" ${isLocked ? "disabled" : ""}>
                  <div class="log-opt-row">
                    <span class="log-opt-name">${e(o.label)}</span>
                    <span class="log-opt-price">${o.cost > 0 ? fmtEuro(o.cost) : "€0"}</span>
                  </div>
                  <div class="log-opt-sub">${e(o.subtitle)}</div>
                </button>
              `).join("")}
            </div>
          </div>
        </div>

        <div class="log-grid-3">
          <div class="log-sec">
            <div class="log-sec-head">
              <h3 class="log-sec-title">06. Трансфер по городу</h3>
              <span class="log-sec-hint">От отеля до арены</span>
            </div>
            <div style="display:flex;flex-direction:column;gap:8px">
              ${cat.localTransferOptions.map((o: any) => `
                <button type="button" class="log-opt ${sel.localTransfer === o.id ? "on" : ""}" data-opt-group="localTransfer" data-opt-val="${e(o.id)}" ${isLocked ? "disabled" : ""}>
                  <div class="log-opt-row">
                    <span class="log-opt-name">${e(o.label)}</span>
                    <span class="log-opt-price">${fmtEuro(o.cost)}</span>
                  </div>
                  <div class="log-opt-sub">${e(o.subtitle)}</div>
                </button>
              `).join("")}
            </div>
          </div>

          <div class="log-sec">
            <div class="log-sec-head">
              <h3 class="log-sec-title">07. Поле и разведка арены</h3>
              <span class="log-sec-hint">Подготовка накануне</span>
            </div>
            <div style="display:flex;flex-direction:column;gap:8px">
              ${cat.trainingPitchOptions.map((o: any) => `
                <button type="button" class="log-opt ${sel.trainingPitch === o.id ? "on" : ""}" data-opt-group="trainingPitch" data-opt-val="${e(o.id)}" ${isLocked ? "disabled" : ""}>
                  <div class="log-opt-row">
                    <span class="log-opt-name">${e(o.label)}</span>
                    <span class="log-opt-price">${o.cost > 0 ? fmtEuro(o.cost) : "€0"}</span>
                  </div>
                  <div class="log-opt-sub">${e(o.subtitle)}</div>
                </button>
              `).join("")}
            </div>
          </div>

          <div class="log-sec">
            <div class="log-sec-head">
              <h3 class="log-sec-title">08. Резервный маршрут</h3>
              <span class="log-sec-hint">Подстраховка поездки</span>
            </div>
            <div style="display:flex;flex-direction:column;gap:8px">
              ${cat.insuranceOptions.map((o: any) => `
                <button type="button" class="log-opt ${sel.insurance === o.id ? "on" : ""}" data-opt-group="insurance" data-opt-val="${e(o.id)}" ${isLocked ? "disabled" : ""}>
                  <div class="log-opt-row">
                    <span class="log-opt-name">${e(o.label)}</span>
                    <span class="log-opt-price">${o.cost > 0 ? fmtEuro(o.cost) : "€0"}</span>
                  </div>
                  <div class="log-opt-sub">${e(o.subtitle)}</div>
                </button>
              `).join("")}
            </div>
          </div>
        </div>

        <div class="log-sec">
          <div class="log-sec-head">
            <h3 class="log-sec-title">09. Особые опции выезда и детали сервиса</h3>
            <span class="log-sec-hint">Можно добавить любые дополнительные опции к поездке</span>
          </div>
          <div class="log-grid">
            ${(cat.extraOptions || []).map((ex: any) => {
              const isOn = !!sel.extras?.[ex.id];
              return `
                <button type="button" class="log-extra-card ${isOn ? "on" : ""}" data-log-extra="${e(ex.id)}" ${isLocked ? "disabled" : ""}>
                  <div>
                    <div class="log-opt-name">${isOn ? "✓ " : ""}${e(ex.label)}</div>
                    <div class="log-opt-sub" style="margin-top:4px">${e(ex.subtitle)}</div>
                  </div>
                  <span class="log-opt-price">${fmtEuro(ex.cost)}</span>
                </button>`;
            }).join("")}
          </div>

          <div style="margin-top:14px;padding-top:12px;border-top:1px solid var(--line)">
            <label class="small" style="font-weight:700;color:var(--deep);display:flex;flex-wrap:wrap;align-items:center;gap:6px" for="log_custom_note">
              <span>Особое поручение начальнику команды (необязательно, до 140 символов)</span>
              <span style="padding:2px 7px;border-radius:6px;background:#fef3c7;color:#92400e;font-size:11px;font-weight:700">📺 Только за рекламу с кликом</span>
              ${prevSavedNote && curDraftNote === prevSavedNote ? `<span id="log_note_status" style="color:#15803d;font-size:11.5px;font-weight:700">✓ Подтверждено</span>` : `<span id="log_note_status" style="color:#b45309;font-size:11.5px;font-weight:600;display:${needsAdForNote ? "inline" : "none"}">При сохранении откроется реклама с обязательным кликом</span>`}
            </label>
            <input
              type="text"
              id="log_custom_note"
              class="log-note-inp"
              maxlength="140"
              placeholder="Например: попросить тихий этаж без посторонних, организовать просмотр соперника вечером…"
              value="${e(sel.customNote || "")}"
              ${isLocked ? "disabled" : ""}
            />
          </div>
        </div>

        <div class="log-sec">
          <div class="log-sec-head">
            <h3 class="log-sec-title">10. Чек-лист начальника команды и инвентарь</h3>
            <span class="log-sec-hint">Отметьте комплектность формы, оборудования и документов перед выездом</span>
          </div>
          <div class="log-checklist">
            <label class="log-chk ${isLocked ? "disabled" : ""}">
              <input type="checkbox" data-log-chk="reserveKit" ${sel.kitPrep?.reserveKit !== false ? "checked" : ""} ${isLocked ? "disabled" : ""}/>
              <span>Два комплекта формы (основа и резерв под цвета хозяев)</span>
            </label>
            <label class="log-chk ${isLocked ? "disabled" : ""}">
              <input type="checkbox" data-log-chk="weatherGear" ${sel.kitPrep?.weatherGear !== false ? "checked" : ""} ${isLocked ? "disabled" : ""}/>
              <span>Термобельё, накидки и дождевики под прогноз погоды</span>
            </label>
            <label class="log-chk ${isLocked ? "disabled" : ""}">
              <input type="checkbox" data-log-chk="studsCheck" ${sel.kitPrep?.studsCheck !== false ? "checked" : ""} ${isLocked ? "disabled" : ""}/>
              <span>Сменные шипы SG/FG/AG под состояние газона арены</span>
            </label>
            <label class="log-chk ${isLocked ? "disabled" : ""}">
              <input type="checkbox" data-log-chk="docsVerified" ${sel.kitPrep?.docsVerified !== false ? "checked" : ""} ${isLocked ? "disabled" : ""}/>
              <span>Паспорта делегации, заявочные листы и допуски РФС</span>
            </label>
            <label class="log-chk ${isLocked ? "disabled" : ""}">
              <input type="checkbox" data-log-chk="videoGear" ${sel.kitPrep?.videoGear !== false ? "checked" : ""} ${isLocked ? "disabled" : ""}/>
              <span>Тактические камеры, мониторы и гарнитуры связи штаба</span>
            </label>
            <label class="log-chk ${isLocked ? "disabled" : ""}">
              <input type="checkbox" data-log-chk="matchBalls" ${sel.kitPrep?.matchBalls !== false ? "checked" : ""} ${isLocked ? "disabled" : ""}/>
              <span>Официальные мячи лиги для разминки и тренировочный инвентарь</span>
            </label>
          </div>
        </div>

        <div class="log-footer-bar">
          <div class="log-footer-top">
            <div class="log-footer-metrics">
              <div>
                <div class="log-fm-lbl">Статус выезда</div>
                <div class="log-fm-val" style="color:${tripStatusColor}">${e(tripStatusLabel)}</div>
              </div>
              <div>
                <div class="log-fm-lbl">В дороге</div>
                <div class="log-fm-val">~${ev.travelHours} ч</div>
              </div>
              <div>
                <div class="log-fm-lbl">${saved ? "Новая смета / Разница" : "Итоговая смета"}</div>
                <div class="log-fm-val" style="color:#f0c419">
                  ${fmtEuro(ev.totalCost)} <span style="font-size:12px;font-weight:600;color:#d6e8dc">(≈ ${fmtRub(ev.totalCost)})</span>${saved && deltaCost !== 0 ? ` · ${deltaCost > 0 ? "доплата " : "возврат "}${fmtEuro(Math.abs(deltaCost))}` : ""}
                </div>
              </div>
            </div>
            <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
              ${!isLocked && cantAfford ? `<span class="small" style="color:#fca5a5;font-weight:700">Не хватает ${fmtEuro(deltaCost - curBudget)}</span>` : ""}
              <button type="button" class="btn" id="btn_log_save" style="background:var(--yellow);color:var(--deep);font-weight:800;padding:11px 20px;border-radius:9px" ${isLocked || cantAfford ? "disabled" : ""} ${isLocked ? `title="Оформление и изменение логистики закрывается за 1 час до матча"` : ""}>
                ${formatSaveBtnText(needsAdForNote)}
              </button>
              <button type="button" class="btn mgram-btn" id="btn_log_save_mgram" data-mgram-btn="1" style="padding:11px 16px;border-radius:9px;${needsAdForNote ? "" : "display:none"}" ${isLocked || cantAfford ? 'disabled data-mgram-locked="1"' : ""} ${isLocked ? `title="Оформление и изменение логистики закрывается за 1 час до матча"` : ""}>
                ⚡ MGRAM и сохранить
              </button>
            </div>
          </div>
          <div class="log-meter-row">
            <div class="log-breakdown">
              Билеты и дорога: <b>${fmtEuro(ev.transportCost)}</b> · Отель: <b>${fmtEuro(ev.hotelCost)}</b> · Штаб, питание и опции: <b>${fmtEuro(ev.extrasCost)}</b>
            </div>
            ${saved?.aiEvaluation?.impactSummary ? `<div class="log-ai-note"><b>Влияние на игру (нейросеть):</b> ${e(saved.aiEvaluation.impactSummary)}</div>` : ""}
          </div>
        </div>

        ${Array.isArray(data.recentLogs) && data.recentLogs.length ? `
          <div class="panel" style="margin-top:2px">
            <h3 style="margin:0 0 10px">Журнал оформленных выездов (${data.recentLogs.length})</h3>
            <div class="wrap">
              <table>
                <thead>
                  <tr>
                    <th class="l">Маршрут</th>
                    <th>Дистанция</th>
                    <th>Бюджет</th>
                    <th class="l">План логистики</th>
                    <th class="l">Влияние на игру (ИИ)</th>
                  </tr>
                </thead>
                <tbody>
                  ${data.recentLogs.map((r: any) => `
                    <tr>
                      <td class="l"><b>${e(r.originCity)} → ${e(r.destCity)}</b></td>
                      <td>${r.distKm} км</td>
                      <td style="font-weight:700">${fmtEuro(r.paidAmount)}</td>
                      <td class="l small">${e(r.summaryLine)}</td>
                      <td class="l small">${e(r.aiEvaluation?.impactSummary || "Оценит нейросеть к матчу")}</td>
                    </tr>
                  `).join("")}
                </tbody>
              </table>
            </div>
          </div>
        ` : ""}
      </div>`;

    cb.querySelectorAll("[data-log-pick]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeSelectedFixtureId = (btn as HTMLElement).dataset.logPick || "";
        renderUI();
      });
    });

    cb.querySelectorAll("[data-log-preset]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (getClientLogisticsLockInfo(f).locked) {
          notifyErr("До начала матча осталось менее 1 часа — изменить выездную логистику уже нельзя");
          renderUI();
          return;
        }
        const preset = (btn as HTMLElement).dataset.logPreset as "economy" | "standard" | "camp" | "premium";
        draftByFixture[f.id] = buildPresetSelection(cat, preset);
        renderUI();
      });
    });

    cb.querySelectorAll("[data-opt-group]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (getClientLogisticsLockInfo(f).locked) {
          notifyErr("До начала матча осталось менее 1 часа — изменить выездную логистику уже нельзя");
          renderUI();
          return;
        }
        const el = btn as HTMLElement;
        const grp = el.dataset.optGroup;
        const val = el.dataset.optVal;
        if (!grp || !val) return;
        draftByFixture[f.id][grp] = val;
        renderUI();
      });
    });

    cb.querySelectorAll("[data-log-extra]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (getClientLogisticsLockInfo(f).locked) {
          notifyErr("До начала матча осталось менее 1 часа — изменить выездную логистику уже нельзя");
          renderUI();
          return;
        }
        const k = (btn as HTMLElement).dataset.logExtra;
        if (!k) return;
        if (!draftByFixture[f.id].extras || typeof draftByFixture[f.id].extras !== "object") {
          draftByFixture[f.id].extras = {};
        }
        draftByFixture[f.id].extras[k] = !draftByFixture[f.id].extras[k];
        renderUI();
      });
    });

    const noteInp = cb.querySelector("#log_custom_note") as HTMLInputElement | null;
    if (noteInp) {
      noteInp.addEventListener("input", () => {
        draftByFixture[f.id].customNote = noteInp.value.slice(0, 140);
        const trimmed = noteInp.value.trim().slice(0, 140);
        const nowNeedsAd = Boolean(trimmed && trimmed !== prevSavedNote);
        const saveBtn = cb.querySelector("#btn_log_save") as HTMLButtonElement | null;
        if (saveBtn && !saveBtn.dataset.busy) {
          saveBtn.textContent = formatSaveBtnText(nowNeedsAd);
        }
        const saveMgramBtn = cb.querySelector("#btn_log_save_mgram") as HTMLButtonElement | null;
        if (saveMgramBtn && !saveMgramBtn.dataset.busy) {
          saveMgramBtn.style.display = nowNeedsAd ? "inline-flex" : "none";
        }
        const statusEl = cb.querySelector("#log_note_status") as HTMLElement | null;
        if (statusEl) {
          if (prevSavedNote && trimmed === prevSavedNote) {
            statusEl.style.display = "inline";
            statusEl.style.color = "#15803d";
            statusEl.textContent = "✓ Подтверждено";
          } else if (nowNeedsAd) {
            statusEl.style.display = "inline";
            statusEl.style.color = "#b45309";
            statusEl.textContent = "При сохранении откроется реклама с обязательным кликом";
          } else {
            statusEl.style.display = "none";
          }
        }
      });
    }

    cb.querySelectorAll("[data-log-chk]").forEach((inp) => {
      inp.addEventListener("change", () => {
        if (getClientLogisticsLockInfo(f).locked) {
          notifyErr("До начала матча осталось менее 1 часа — изменить выездную логистику уже нельзя");
          renderUI();
          return;
        }
        const el = inp as HTMLInputElement;
        const k = el.dataset.logChk;
        if (!k) return;
        if (!draftByFixture[f.id].kitPrep) draftByFixture[f.id].kitPrep = {};
        draftByFixture[f.id].kitPrep[k] = el.checked;
        renderUI();
      });
    });

    cb.querySelector("#btn_log_save")?.addEventListener("click", async () => {
      if (getClientLogisticsLockInfo(f).locked) {
        notifyErr("До начала матча осталось менее 1 часа — оформить или изменить выездную логистику уже нельзя");
        renderUI();
        return;
      }
      const noteTrimmed = String(draftByFixture[f.id].customNote || "").trim().slice(0, 140);
      const requiresAd = Boolean(noteTrimmed && noteTrimmed !== prevSavedNote);
      let adProof: string | undefined;
      if (requiresAd) {
        const ext = (window as any).__RPL_EXT__;
        if (!ext?.runAdsgramBlock) {
          notifyErr("Модуль рекламы Adsgram ещё не загружен");
          return;
        }
        const saveBtn = cb.querySelector("#btn_log_save") as HTMLButtonElement | null;
        if (saveBtn) {
          saveBtn.disabled = true;
          saveBtn.dataset.busy = "1";
          saveBtn.textContent = "⏳ Показ рекламы (нужен клик)…";
        }
        const adRes = await ext.runAdsgramBlock(
          "logistics_note",
          "Особое поручение начальнику команды",
          "Для передачи особого поручения на выезд посмотрите рекламу и обязательно кликните по объявлению",
          { teamId: tid }
        );
        if (saveBtn) {
          delete saveBtn.dataset.busy;
        }
        if (!adRes || !adRes.adProof || !adRes.clicked) {
          renderUI();
          return;
        }
        adProof = adRes.adProof;
      }
      const r = await act(
        () => api("/club/logistics/save", withT({ fixtureId: f.id, selection: draftByFixture[f.id], ...(adProof ? { adProof } : {}) })),
        (d: any) => d?.message || "Выездная логистика сохранена!"
      );
      if (r) {
        await renderClubLogisticsTab(cb, _clubData, onRefreshClub, f.id);
        onRefreshClub();
      } else {
        renderUI();
      }
    });

    cb.querySelector("#btn_log_save_mgram")?.addEventListener("click", async () => {
      if (getClientLogisticsLockInfo(f).locked) {
        notifyErr("До начала матча осталось менее 1 часа — оформить или изменить выездную логистику уже нельзя");
        renderUI();
        return;
      }
      const noteTrimmed = String(draftByFixture[f.id].customNote || "").trim().slice(0, 140);
      const requiresAd = Boolean(noteTrimmed && noteTrimmed !== prevSavedNote);
      let adProof: string | undefined;
      if (requiresAd) {
        const ext = (window as any).__RPL_EXT__;
        if (!ext?.runMgramBlock) {
          notifyErr("Модуль MGRAM ещё не загружен");
          return;
        }
        const mBtn = cb.querySelector("#btn_log_save_mgram") as HTMLButtonElement | null;
        if (mBtn) {
          mBtn.disabled = true;
          mBtn.dataset.busy = "1";
          mBtn.textContent = "⏳ MGRAM…";
        }
        const adRes = await ext.runMgramBlock(
          "logistics_note",
          "MGRAM · Особое поручение",
          "Подтверждение особого поручения на выезд через MGRAM (безлимит, пауза 2с).",
          { teamId: tid }
        );
        if (mBtn) {
          delete mBtn.dataset.busy;
        }
        ext?.startMgramCooldownTick?.();
        if (!adRes || !adRes.adProof) {
          renderUI();
          return;
        }
        adProof = adRes.adProof;
      }
      const r = await act(
        () => api("/club/logistics/save", withT({ fixtureId: f.id, selection: draftByFixture[f.id], ...(adProof ? { adProof } : {}) })),
        (d: any) => d?.message || "Выездная логистика сохранена!"
      );
      if (r) {
        await renderClubLogisticsTab(cb, _clubData, onRefreshClub, f.id);
        onRefreshClub();
      } else {
        renderUI();
      }
    });
    (window as any).__RPL_EXT__?.startMgramCooldownTick?.();

    cb.querySelector("#btn_log_resolve_inc")?.addEventListener("click", async () => {
      if (getClientLogisticsLockInfo(f).locked) {
        notifyErr("До начала матча осталось менее 1 часа — устранить дорожную накладку уже нельзя");
        renderUI();
        return;
      }
      const r = await act(
        () => api("/club/logistics/resolve-incident", withT({ fixtureId: f.id })),
        (d: any) => d?.message || "Накладка устранена!"
      );
      if (r) {
        await renderClubLogisticsTab(cb, _clubData, onRefreshClub, f.id);
        onRefreshClub();
      }
    });

    const needsTicker = trips.some((t) => {
      const li = getClientLogisticsLockInfo(t.fixture);
      return !li.locked && Number.isFinite(li.remainingToLockMs) && li.remainingToLockMs <= 24 * 60 * 60 * 1000;
    });
    if (needsTicker) {
      logisticsTimer = setInterval(() => {
        if (!cb.isConnected) {
          stopLogisticsTimer();
          return;
        }
        const nowMs = Date.now();
        const curInfo = getClientLogisticsLockInfo(f, nowMs);
        if (curInfo.locked && !isLocked) {
          renderUI();
          return;
        }
        const cdEl = cb.querySelector("#log_lock_cd");
        if (cdEl && !curInfo.locked && Number.isFinite(curInfo.remainingToLockMs)) {
          cdEl.textContent = formatLogisticsLockRemaining(curInfo.remainingToLockMs);
        } else if (!cdEl && !curInfo.locked && curInfo.remainingToLockMs <= 3 * 60 * 60 * 1000) {
          renderUI();
          return;
        }
        for (const item of trips) {
          const ti = getClientLogisticsLockInfo(item.fixture, nowMs);
          const tripCdEl = cb.querySelector(`[data-trip-lock-cd="${item.fixture.id}"]`);
          if (ti.locked && tripCdEl) {
            renderUI();
            return;
          }
          if (tripCdEl && !ti.locked) {
            tripCdEl.textContent = `⏳ ещё ${formatLogisticsLockRemaining(ti.remainingToLockMs)}`;
          } else if (!tripCdEl && !ti.locked && ti.remainingToLockMs <= 3 * 60 * 60 * 1000) {
            renderUI();
            return;
          }
        }
      }, 1000);
    }
  };

  renderUI();
}

window.__RPL_LOGISTICS__ = {
  renderClubLogisticsTab,
};
