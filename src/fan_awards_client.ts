/* Клиентский модуль: Номинация зрительских симпатий (месяц / полгода / год), Adsgram int-65712 и рейтинг прогнозистов среди друзей */
export {};

export interface FanAwardsHelpers {
  api: (path: string, body?: any) => Promise<any>;
  e: (s: any) => string;
  toast: (msg: string, err?: boolean) => void;
  teamLogo?: (id: string) => string;
  isAdmin?: () => boolean;
}

declare global {
  interface Window {
    __RPL_FAN_AWARDS__?: {
      renderFanAwardsPage: (host: HTMLElement, helpers: FanAwardsHelpers) => Promise<void>;
      renderAdminFanAwardsTab: (host: HTMLElement, helpers: FanAwardsHelpers) => Promise<void>;
    };
  }
}

type PeriodType = "month" | "halfyear" | "year";
type TabKey = "best_player" | "clown_coach" | "absurd_var" | "friends";

const PERIOD_LABELS: Record<PeriodType, string> = {
  month: "Месяц",
  halfyear: "Полгода",
  year: "Год",
};

const PERIOD_GEN: Record<PeriodType, string> = {
  month: "месяца",
  halfyear: "полугодия",
  year: "года",
};

const CAT_INFO: Record<Exclude<TabKey, "friends">, { icon: string; name: string; desc: (pt: PeriodType) => string; accent: string }> = {
  best_player: {
    icon: "⭐",
    name: "Игрок",
    desc: (pt) => `Лучший футболист ${PERIOD_GEN[pt]} по оценкам, голам, ассистам и наградам MOTM.`,
    accent: "#16a34a",
  },
  clown_coach: {
    icon: "🤡",
    name: "Тренер-клоун",
    desc: (pt) => `Самые запоминающиеся провалы ${PERIOD_GEN[pt]}: разгромы, серии поражений, удаления и штрафы КДК.`,
    accent: "#dc2626",
  },
  absurd_var: {
    icon: "📺",
    name: "Абсурдный VAR",
    desc: (pt) => `Самые спорные видеопросмотры, отмены голов и драматичные концовки ${PERIOD_GEN[pt]}.`,
    accent: "#d97706",
  },
};

let UI_PERIOD_TYPE: PeriodType = "month";
let UI_PERIOD_KEY = "";
let UI_TAB: TabKey = "best_player";
let UI_LB_SCOPE: "all" | "friends" = "all";
let UI_ADM_PERIOD_TYPE: PeriodType = "month";
let UI_ADM_PERIOD_KEY = "";
let UI_ADM_CAT: Exclude<TabKey, "friends"> = "best_player";

function ensureStyles() {
  if (typeof document === "undefined") return;
  if (document.getElementById("rpl_fan_awards_css")) return;
  const st = document.createElement("style");
  st.id = "rpl_fan_awards_css";
  st.textContent = `
    .fa-wrap{display:flex;flex-direction:column;gap:14px;min-width:0;max-width:100%;font-variant-numeric:tabular-nums}
    .fa-hero{
      background:linear-gradient(135deg,#0b1e16 0%,#123828 55%,#1f2937 100%);
      color:#fff;border-radius:16px;padding:18px 20px;border:1px solid rgba(255,255,255,0.14);
      display:flex;flex-direction:column;gap:14px;box-shadow:0 12px 26px -14px rgba(11,30,22,0.55)
    }
    .fa-hero-top{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap}
    .fa-eyebrow{display:inline-flex;align-items:center;gap:6px;background:rgba(240,196,25,0.16);color:#fde047;border:1px solid rgba(240,196,25,0.45);border-radius:6px;padding:3px 9px;font-size:11px;font-weight:800;margin-bottom:6px}
    .fa-title{font:800 clamp(18px,2.8vw,24px)/1.2 Unbounded,sans-serif;margin:0;color:#fff}
    .fa-sub{font-size:13px;color:#cde2d4;margin-top:5px;line-height:1.45;max-width:680px}
    .fa-ad-note{
      background:rgba(255,255,255,0.08);border:1px solid rgba(255,255,255,0.18);border-radius:12px;
      padding:10px 13px;font-size:12px;color:#e5f2ea;line-height:1.4;min-width:210px;max-width:290px
    }
    .fa-ad-note b{color:#fde047}

    .fa-controls{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
    .fa-seg{display:inline-flex;gap:5px;background:rgba(255,255,255,0.08);padding:4px;border-radius:10px;border:1px solid rgba(255,255,255,0.12)}
    .fa-seg button{border:0;background:transparent;color:#d6ebe0;padding:7px 13px;border-radius:7px;font-weight:700;font-size:13px;cursor:pointer;white-space:nowrap}
    .fa-seg button.on{background:#f0c419;color:#0b1e16}
    .fa-select{background:#fff;color:#0f172a;border:1px solid rgba(255,255,255,0.3);border-radius:9px;padding:7px 11px;font-size:13px;font-weight:600;min-height:36px}

    .fa-tabs{display:flex;gap:6px;flex-wrap:wrap;border-bottom:2px solid var(--line);padding-bottom:8px}
    .fa-tabs button{border:1px solid transparent;background:transparent;color:var(--muted);padding:8px 13px;border-radius:8px;font-size:13.5px;font-weight:700;cursor:pointer;white-space:nowrap;min-height:38px}
    .fa-tabs button:hover{color:var(--ink);background:#eef4f0}
    .fa-tabs button.on{background:#0d2f21;color:#fff}

    .fa-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
    @media(max-width:780px){.fa-grid{grid-template-columns:minmax(0,1fr)}}

    .fa-card{
      background:var(--panel,#fff);border:1.5px solid var(--line);border-radius:14px;padding:15px 16px;
      display:flex;flex-direction:column;gap:10px;min-width:0;position:relative
    }
    .fa-card.voted{border-color:#16a34a;background:linear-gradient(180deg,#f0fdf4 0%,#ffffff 40%)}
    .fa-card.winner{border-color:#eab308;background:linear-gradient(180deg,#fefce8 0%,#ffffff 45%)}
    .fa-card-top{display:flex;align-items:flex-start;justify-content:space-between;gap:10px}
    .fa-nom-head{display:flex;align-items:center;gap:10px;min-width:0}
    .fa-rank{width:28px;height:28px;border-radius:8px;background:#f1f5f9;color:#334155;font:800 13px Unbounded,sans-serif;display:flex;align-items:center;justify-content:center;flex-shrink:0}
    .fa-rank.r1{background:#fef3c7;color:#92400e;border:1px solid #fcd34d}
    .fa-rank.r2{background:#e2e8f0;color:#334155}
    .fa-rank.r3{background:#ffedd5;color:#9a3412}
    .fa-logo{width:34px;height:34px;object-fit:contain;flex-shrink:0}
    .fa-nom-title{font:800 15px/1.25 Onest,sans-serif;color:var(--ink);margin:0;word-break:break-word}
    .fa-nom-sub{font-size:12px;color:var(--muted);margin-top:2px}
    .fa-badge{font-size:11.5px;font-weight:800;padding:3px 8px;border-radius:6px;background:#f1f5f9;color:#334155;border:1px solid var(--line);white-space:nowrap}

    .fa-stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}
    @media(max-width:460px){.fa-stats{grid-template-columns:repeat(2,minmax(0,1fr))}}
    .fa-stat{background:#f8fafc;border:1px solid var(--line);border-radius:8px;padding:6px 8px;text-align:center}
    .fa-stat .k{font-size:10.5px;color:var(--muted)}
    .fa-stat .v{font:800 13px Onest,sans-serif;color:var(--ink);margin-top:1px}
    .fa-reason{font-size:12.5px;color:#334155;line-height:1.4}
    .fa-excerpt{font-size:12px;color:#475569;background:#f8fafc;border-left:3px solid #d97706;padding:7px 10px;border-radius:0 8px 8px 0;line-height:1.4;font-style:italic}

    .fa-vote-bar{height:8px;border-radius:99px;background:#e2e8f0;overflow:hidden}
    .fa-vote-fill{height:100%;border-radius:99px;transition:width .25s ease}
    .fa-card-foot{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;padding-top:6px;border-top:1px dashed var(--line)}
    .fa-vote-btn{background:#0d2f21;color:#fff;border:0;border-radius:9px;padding:8px 13px;font-size:12.5px;font-weight:700;cursor:pointer;display:inline-flex;align-items:center;gap:6px}
    .fa-vote-btn:hover:not(:disabled){background:#144530}
    .fa-vote-btn:disabled{opacity:.55;cursor:not-allowed}

    /* Friends leaderboard */
    .fa-fr-bar{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;background:#f8fafc;border:1px solid var(--line);border-radius:12px;padding:12px 14px}
    .fa-code-box{display:inline-flex;align-items:center;gap:8px;background:#fff;border:1.5px solid #cbd5e1;border-radius:9px;padding:6px 10px;font-weight:800;font-family:monospace;font-size:14px;color:#0d2f21}
    .fa-fr-tbl{width:100%;border-collapse:collapse;font-size:13px}
    .fa-fr-tbl th{text-align:left;padding:9px 10px;background:#f8fafc;border-bottom:1.5px solid var(--line);font-size:11px;color:var(--muted);text-transform:uppercase;white-space:nowrap}
    .fa-fr-tbl td{padding:9px 10px;border-bottom:1px solid var(--line);vertical-align:middle}
    .fa-fr-tbl tr.me{background:#f0fdf4}
    .fa-ava{width:28px;height:28px;border-radius:50%;object-fit:cover;flex-shrink:0}

    .fa-modal-back{position:fixed;inset:0;background:rgba(15,23,42,0.55);z-index:9999;display:flex;align-items:center;justify-content:center;padding:14px}
    .fa-modal{background:#fff;border-radius:16px;width:100%;max-width:480px;max-height:90vh;overflow-y:auto;padding:18px 20px;box-shadow:0 24px 60px rgba(0,0,0,0.3);display:flex;flex-direction:column;gap:12px}
    .fa-modal input,.fa-modal textarea,.fa-modal select{width:100%;box-sizing:border-box;border:1px solid var(--line);border-radius:8px;padding:8px 10px;font-size:13px}
  `;
  document.head.appendChild(st);
}

function getTgUserSafe(): any {
  try {
    const u = (window as any).Telegram?.WebApp?.initDataUnsafe?.user;
    if (u?.id) return u;
    if ((window as any).__TG_USER__?.tgId) {
      return {
        id: (window as any).__TG_USER__.tgId,
        first_name: (window as any).__TG_USER__.displayName,
        username: (window as any).__TG_USER__.username,
      };
    }
  } catch {}
  return null;
}

function openConfirm(title: string, bodyHtml: string, okText: string): Promise<boolean> {
  return new Promise((resolve) => {
    const back = document.createElement("div");
    back.className = "fa-modal-back";
    back.innerHTML = `
      <div class="fa-modal">
        <h3 style="margin:0;font:800 16px Unbounded,sans-serif">${title}</h3>
        <div style="font-size:13px;color:#334155;line-height:1.45">${bodyHtml}</div>
        <div class="row" style="justify-content:flex-end;gap:8px">
          <button type="button" class="btn alt" data-no>Отмена</button>
          <button type="button" class="btn" data-yes>${okText}</button>
        </div>
      </div>`;
    document.body.appendChild(back);
    const done = (v: boolean) => { back.remove(); resolve(v); };
    back.querySelector("[data-no]")?.addEventListener("click", () => done(false));
    back.querySelector("[data-yes]")?.addEventListener("click", () => done(true));
    back.addEventListener("click", (ev) => { if (ev.target === back) done(false); });
  });
}

function openAddNomineeModal(
  periodType: PeriodType,
  periodKey: string,
  category: Exclude<TabKey, "friends">,
  helpers: FanAwardsHelpers,
  onDone: () => void
) {
  const { e, api, toast } = helpers;
  const back = document.createElement("div");
  back.className = "fa-modal-back";
  back.innerHTML = `
    <div class="fa-modal">
      <div class="row sp" style="align-items:center">
        <h3 style="margin:0;font:800 16px Unbounded,sans-serif">➕ Добавить номинанта</h3>
        <button type="button" class="btn alt sm" data-close>✕</button>
      </div>
      <div class="small muted">${CAT_INFO[category].icon} ${CAT_INFO[category].name} ${PERIOD_GEN[periodType]} · ${e(periodKey)}</div>
      <div><label class="small muted">Имя / заголовок *</label><input id="fa_an_title" placeholder="Например: Спорная отмена гола на 90+3'"></div>
      <div><label class="small muted">Подзаголовок (клуб / матч)</label><input id="fa_an_sub" placeholder="Например: Спартак — Зенит · РПЛ"></div>
      <div><label class="small muted">Причина номинации</label><input id="fa_an_reason" placeholder="Кратко почему в списке"></div>
      <div><label class="small muted">Цитата / описание эпизода (необязательно)</label><textarea id="fa_an_exc" rows="3" placeholder="Текст разбора или эпизода…"></textarea></div>
      <div class="row" style="justify-content:flex-end;gap:8px">
        <button type="button" class="btn alt" data-close>Отмена</button>
        <button type="button" class="btn" id="fa_an_save">Добавить</button>
      </div>
    </div>`;
  document.body.appendChild(back);
  const close = () => back.remove();
  back.querySelectorAll("[data-close]").forEach((b) => b.addEventListener("click", close));
  back.addEventListener("click", (ev) => { if (ev.target === back) close(); });
  back.querySelector("#fa_an_save")?.addEventListener("click", async () => {
    const title = (back.querySelector("#fa_an_title") as HTMLInputElement).value.trim();
    const subtitle = (back.querySelector("#fa_an_sub") as HTMLInputElement).value.trim();
    const reason = (back.querySelector("#fa_an_reason") as HTMLInputElement).value.trim();
    const excerpt = (back.querySelector("#fa_an_exc") as HTMLTextAreaElement).value.trim();
    if (!title) return toast("Введите название номинанта", true);
    const r = await api("/admin/fan-awards/add-nominee", { periodType, periodKey, category, title, subtitle, reason, excerpt });
    if (r?.error) return toast(r.error, true);
    toast("Номинант добавлен");
    close();
    onDone();
  });
}

async function renderFanAwardsPage(host: HTMLElement, helpers: FanAwardsHelpers) {
  ensureStyles();
  const { api, e, toast } = helpers;

  const load = async () => {
    host.innerHTML = `<div class="panel">Загрузка номинаций зрительских симпатий…</div>`;
    const qs = `?periodType=${encodeURIComponent(UI_PERIOD_TYPE)}${UI_PERIOD_KEY ? `&periodKey=${encodeURIComponent(UI_PERIOD_KEY)}` : ""}`;
    const data = await api(`/fan-awards${qs}`);
    if (!data || data.error) {
      host.innerHTML = `<div class="panel"><div class="empty">${e(data?.error || "Ошибка загрузки")}</div></div>`;
      return;
    }
    UI_PERIOD_TYPE = data.periodType;
    UI_PERIOD_KEY = data.periodKey;

    let lbData: any = null;
    if (UI_TAB === "friends") {
      lbData = await api(`/fan-awards/leaderboard?scope=${encodeURIComponent(UI_LB_SCOPE)}`);
    }

    const catInfo = UI_TAB !== "friends" ? CAT_INFO[UI_TAB] : null;
    const catData = UI_TAB !== "friends" ? (data.categories?.[UI_TAB] || { nominees: [], totalVotes: 0, myVoteNomineeId: null }) : null;
    const winners: any[] = data.winners || [];

    host.innerHTML = `
      <div class="fa-wrap">
        <div class="fa-hero">
          <div class="fa-hero-top">
            <div>
              <div class="fa-eyebrow">🏅 Номинация зрительских симпатий</div>
              <h1 class="fa-title">Выбор болельщиков · ${e(data.periodLabel)}</h1>
              <div class="fa-sub">
                Итоги не по туру, а за <b>месяц, полгода или год</b> — на основе реальных матчей (${data.matchCount}), статистики тренеров и разборов VAR.
                Плюс общий рейтинг прогнозистов и таблица среди друзей.
              </div>
            </div>
            <div class="fa-ad-note">
              🎬 <b>Правило голосования:</b><br/>
              Чтобы отдать голос в номинации, нужно посмотреть короткую рекламу <b>Adsgram</b> (блок <code>${e(data.adBlockId || "int-65712")}</code>).
              1 голос на категорию за период.
            </div>
          </div>

          <div class="fa-controls">
            <div class="fa-seg">
              ${(["month", "halfyear", "year"] as PeriodType[]).map((pt) =>
                `<button type="button" class="${UI_PERIOD_TYPE === pt ? "on" : ""}" data-fa-pt="${pt}">${PERIOD_LABELS[pt]}</button>`
              ).join("")}
            </div>
            <select class="fa-select" id="fa_period_sel">
              ${(data.periods || []).map((p: any) =>
                `<option value="${e(p.key)}" ${p.key === data.periodKey ? "selected" : ""}>${e(p.label)} (${p.matchCount} м.)</option>`
              ).join("")}
            </select>
          </div>
        </div>

        <div class="fa-tabs">
          <button type="button" class="${UI_TAB === "best_player" ? "on" : ""}" data-fa-tab="best_player">⭐ Игрок ${PERIOD_GEN[UI_PERIOD_TYPE]}</button>
          <button type="button" class="${UI_TAB === "clown_coach" ? "on" : ""}" data-fa-tab="clown_coach">🤡 Тренер-клоун</button>
          <button type="button" class="${UI_TAB === "absurd_var" ? "on" : ""}" data-fa-tab="absurd_var">📺 Абсурдный VAR</button>
          <button type="button" class="${UI_TAB === "friends" ? "on" : ""}" data-fa-tab="friends">👥 Прогнозисты и друзья</button>
        </div>

        ${UI_TAB !== "friends" && catData && catInfo ? `
          <div class="panel" style="padding:12px 15px;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">
            <div>
              <b style="font-size:14.5px">${catInfo.icon} ${catInfo.name} ${PERIOD_GEN[UI_PERIOD_TYPE]}</b>
              <div class="small muted" style="margin-top:2px">${catInfo.desc(UI_PERIOD_TYPE)}</div>
            </div>
            <div class="row" style="gap:8px;flex-wrap:wrap">
              <span class="tag" style="font-weight:700">Голосов: ${catData.totalVotes}</span>
              ${data.closed ? `<span class="tag" style="background:#fee2e2;color:#991b1b;font-weight:700">🔒 Приём голосов закрыт</span>` : `<span class="tag" style="background:#dcfce7;color:#166534;font-weight:700">🟢 Открыто</span>`}
              ${catData.myVoteNomineeId ? `<span class="tag" style="background:#eff6ff;color:#1d4ed8;font-weight:700">✅ Вы проголосовали</span>` : ""}
            </div>
          </div>

          ${!catData.nominees.length ? `
            <div class="panel"><div class="empty">За выбранный период (${e(data.periodLabel)}) пока недостаточно сыгранных матчей для формирования списка номинантов.</div></div>
          ` : `
            <div class="fa-grid">
              ${catData.nominees.map((n: any, idx: number) => {
                const isMine = catData.myVoteNomineeId === n.id;
                const rkCls = idx === 0 ? "r1" : idx === 1 ? "r2" : idx === 2 ? "r3" : "";
                return `
                  <div class="fa-card ${isMine ? "voted" : ""} ${n.isWinner ? "winner" : ""}">
                    <div class="fa-card-top">
                      <div class="fa-nom-head">
                        <span class="fa-rank ${rkCls}">${idx + 1}</span>
                        ${n.teamLogo ? `<img class="fa-logo" src="${e(n.teamLogo)}" alt=""/>` : ""}
                        <div style="min-width:0">
                          <h3 class="fa-nom-title">${n.isWinner ? "👑 " : ""}${e(n.title)}</h3>
                          <div class="fa-nom-sub">${e(n.subtitle)}</div>
                        </div>
                      </div>
                      ${n.badge ? `<span class="fa-badge">${e(n.badge)}</span>` : ""}
                    </div>

                    ${n.stats?.length ? `
                      <div class="fa-stats">
                        ${n.stats.map((s: any) => `<div class="fa-stat"><div class="k">${e(s.label)}</div><div class="v">${e(s.value)}</div></div>`).join("")}
                      </div>` : ""}

                    <div class="fa-reason">${e(n.reason)}</div>
                    ${n.excerpt ? `<div class="fa-excerpt">«${e(n.excerpt)}»</div>` : ""}

                    <div>
                      <div class="row sp" style="font-size:12px;font-weight:700;margin-bottom:4px">
                        <span>${n.votes} ${n.votes === 1 ? "голос" : n.votes >= 2 && n.votes <= 4 ? "голоса" : "голосов"}</span>
                        <span style="color:${catInfo.accent}">${n.pct}%</span>
                      </div>
                      <div class="fa-vote-bar"><div class="fa-vote-fill" style="width:${n.pct}%;background:${isMine ? "#16a34a" : catInfo.accent}"></div></div>
                    </div>

                    <div class="fa-card-foot">
                      ${n.matchId ? `<a class="small" href="#/match/${encodeURIComponent(n.matchId)}" style="color:#1d4ed8;font-weight:700">Открыть матч →</a>` : `<span class="small muted">${n.isWinner ? "Официальный победитель" : ""}</span>`}
                      ${isMine
                        ? `<span class="tag" style="background:#dcfce7;color:#166534;font-weight:800">✅ Ваш голос</span>`
                        : catData.myVoteNomineeId
                          ? `<span class="small muted">Голос уже отдан</span>`
                          : data.closed
                            ? `<span class="small muted">Закрыто</span>`
                            : `<button type="button" class="fa-vote-btn" data-fa-vote="${e(n.id)}" data-fa-title="${e(n.title)}">🎬 Голосовать (Adsgram)</button>`}
                    </div>
                  </div>`;
              }).join("")}
            </div>
          `}
        ` : `
          ${lbData && !lbData.error ? `
            <div class="fa-fr-bar">
              <div>
                <div class="small muted" style="font-weight:700;margin-bottom:4px">Ваш код для друзей (поделитесь в чате):</div>
                <div class="row" style="gap:8px;flex-wrap:wrap;align-items:center">
                  <span class="fa-code-box" id="fa_my_code">${e(lbData.myCode || "—")}</span>
                  <button type="button" class="btn alt sm" id="fa_copy_code">📋 Копировать</button>
                  <span class="small muted">Друзей: <b>${lbData.friendsCount || 0}</b> · Ваших голосов: <b>${lbData.myVotesCast || 0}</b></span>
                </div>
              </div>
              <div class="row" style="gap:6px;flex-wrap:wrap">
                <input type="text" id="fa_add_code" placeholder="Код друга (VRPL-…)" style="border:1px solid var(--line);border-radius:8px;padding:6px 10px;font-size:13px;width:185px">
                <button type="button" class="btn sm" id="fa_add_btn">+ Добавить друга</button>
              </div>
            </div>

            <div class="panel" style="padding:12px 15px;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">
              <div class="row" style="gap:6px">
                <button type="button" class="btn sm ${UI_LB_SCOPE === "all" ? "" : "alt"}" data-fa-scope="all">🌐 Все прогнозисты (${lbData.totalCount || 0})</button>
                <button type="button" class="btn sm ${UI_LB_SCOPE === "friends" ? "" : "alt"}" data-fa-scope="friends">👥 Только друзья (${(lbData.friendsCount || 0) + 1})</button>
              </div>
              <span class="small muted">Сезон: <b>${e(lbData.season || "—")}</b></span>
            </div>

            <div class="panel" style="padding:0;overflow:hidden">
              <div class="wrap" style="overflow-x:auto">
                ${!(lbData.rows || []).length ? `
                  <div class="empty" style="padding:24px">${UI_LB_SCOPE === "friends" ? "У вас пока нет добавленных друзей. Скопируйте код или нажмите «+ В друзья» в общем рейтинге!" : "Пока нет прогнозов в этом сезоне."}</div>
                ` : `
                  <table class="fa-fr-tbl">
                    <thead>
                      <tr>
                        <th>#</th>
                        <th>Участник</th>
                        <th>Очки</th>
                        <th>Угадано</th>
                        <th>КПД</th>
                        <th>Точн.</th>
                        <th>Голоса</th>
                        <th></th>
                      </tr>
                    </thead>
                    <tbody>
                      ${lbData.rows.map((r: any) => `
                        <tr class="${r.isMe ? "me" : ""}">
                          <td><b>${r.displayRank}</b></td>
                          <td>
                            <div style="display:flex;align-items:center;gap:8px;white-space:nowrap">
                              ${r.photoUrl ? `<img class="fa-ava" src="${e(r.photoUrl)}" alt=""/>` : r.teamLogo ? `<img class="fa-logo" style="width:24px;height:24px" src="${e(r.teamLogo)}" alt=""/>` : ""}
                              <div>
                                <div style="font-weight:700">${e(r.displayName)}${r.isMe ? " <span class='tag sm'>Вы</span>" : ""}</div>
                                <div class="small muted">${e(r.teamName || (r.username ? `@${r.username}` : r.friendCode))}</div>
                              </div>
                            </div>
                          </td>
                          <td><b style="color:#0d2f21;font-size:14px">${r.points}</b></td>
                          <td>${r.correct}/${r.total}</td>
                          <td><b>${r.kpd}%</b></td>
                          <td>${r.exactHits}</td>
                          <td>${r.votesCast || 0}</td>
                          <td style="white-space:nowrap;text-align:right">
                            ${r.isMe ? "" : r.isFriend
                              ? `<button type="button" class="btn alt sm" data-fa-rm-fr="${e(r.actorKey)}" title="Удалить из друзей">✕ Друг</button>`
                              : `<button type="button" class="btn alt sm" data-fa-add-fr="${e(r.actorKey)}">+ В друзья</button>`}
                          </td>
                        </tr>`).join("")}
                    </tbody>
                  </table>
                `}
              </div>
            </div>
          ` : `<div class="panel"><div class="empty">Не удалось загрузить рейтинг прогнозистов.</div></div>`}
        `}

        ${winners.length ? `
          <div class="panel">
            <h3 style="margin:0 0 10px;font-size:15px">🏆 Зал славы зрительских симпатий</h3>
            <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:8px">
              ${winners.map((w: any) => `
                <div style="display:flex;align-items:center;gap:10px;padding:10px 12px;background:#fefce8;border:1px solid #fde68a;border-radius:10px">
                  ${w.teamLogo ? `<img src="${e(w.teamLogo)}" style="width:28px;height:28px;object-fit:contain;flex-shrink:0" alt=""/>` : `<span style="font-size:20px">${CAT_INFO[w.category as Exclude<TabKey, "friends">]?.icon || "🏆"}</span>`}
                  <div style="min-width:0">
                    <div class="small" style="color:#92400e;font-weight:700">${CAT_INFO[w.category as Exclude<TabKey, "friends">]?.name || ""} · ${e(w.periodLabel)}</div>
                    <div style="font-weight:800;font-size:13.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${e(w.title)}</div>
                    <div class="small muted">${w.votes}/${w.totalVotes} голосов (${w.pct}%)</div>
                  </div>
                </div>`).join("")}
            </div>
          </div>` : ""}
      </div>
    `;

    // Bindings
    host.querySelectorAll("[data-fa-pt]").forEach((btn) => {
      btn.addEventListener("click", () => {
        UI_PERIOD_TYPE = (btn as HTMLElement).dataset.faPt as PeriodType;
        UI_PERIOD_KEY = "";
        load();
      });
    });
    host.querySelector("#fa_period_sel")?.addEventListener("change", (ev) => {
      UI_PERIOD_KEY = (ev.target as HTMLSelectElement).value;
      load();
    });
    host.querySelectorAll("[data-fa-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        UI_TAB = (btn as HTMLElement).dataset.faTab as TabKey;
        load();
      });
    });

    // Vote via Adsgram int-65712
    host.querySelectorAll("[data-fa-vote]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const nomId = (btn as HTMLElement).dataset.faVote || "";
        const nomTitle = (btn as HTMLElement).dataset.faTitle || "номинанта";
        const ext = (window as any).__RPL_EXT__;
        if (!ext?.runAdsgramBlock) {
          return toast("Модуль рекламы Adsgram ещё не загружен. Обновите страницу.", true);
        }
        (btn as HTMLButtonElement).disabled = true;
        try {
          const adRes = await ext.runAdsgramBlock(
            "fan_awards_vote",
            `Голос: ${nomTitle}`,
            `Просмотр Adsgram (${data.adBlockId || "int-65712"}) для подтверждения голоса в «Зрительских симпатиях»`
          );
          if (!adRes?.adProof) {
            return;
          }
          const tgUser = getTgUserSafe();
          const r = await api("/fan-awards/vote", {
            periodType: UI_PERIOD_TYPE,
            periodKey: UI_PERIOD_KEY,
            category: UI_TAB,
            nomineeId: nomId,
            adProof: adRes.adProof,
            tgUser,
          });
          if (r?.error) return toast(r.error, true);
          toast(`✅ Голос за «${nomTitle}» учтён!`);
          load();
        } finally {
          (btn as HTMLButtonElement).disabled = false;
        }
      });
    });

    // Friends / Leaderboard actions
    host.querySelector("#fa_copy_code")?.addEventListener("click", async () => {
      const code = lbData?.myCode || "";
      if (!code) return;
      try {
        await navigator.clipboard.writeText(code);
        toast(`Код ${code} скопирован`);
      } catch {
        toast(`Ваш код: ${code}`);
      }
    });
    host.querySelector("#fa_add_btn")?.addEventListener("click", async () => {
      const code = (host.querySelector("#fa_add_code") as HTMLInputElement)?.value.trim();
      if (!code) return toast("Введите код друга", true);
      const r = await api("/fan-awards/friends/add", { code, tgUser: getTgUserSafe() });
      if (r?.error) return toast(r.error, true);
      toast(r.message || "Друг добавлен!");
      load();
    });
    host.querySelectorAll("[data-fa-scope]").forEach((btn) => {
      btn.addEventListener("click", () => {
        UI_LB_SCOPE = (btn as HTMLElement).dataset.faScope === "friends" ? "friends" : "all";
        load();
      });
    });
    host.querySelectorAll("[data-fa-add-fr]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const targetKey = (btn as HTMLElement).dataset.faAddFr || "";
        const r = await api("/fan-awards/friends/add", { targetKey, tgUser: getTgUserSafe() });
        if (r?.error) return toast(r.error, true);
        toast("Добавлено в друзья!");
        load();
      });
    });
    host.querySelectorAll("[data-fa-rm-fr]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const targetKey = (btn as HTMLElement).dataset.faRmFr || "";
        const r = await api("/fan-awards/friends/remove", { targetKey, tgUser: getTgUserSafe() });
        if (r?.error) return toast(r.error, true);
        toast("Удалено из друзей");
        load();
      });
    });
  };

  await load();
}

async function renderAdminFanAwardsTab(host: HTMLElement, helpers: FanAwardsHelpers) {
  ensureStyles();
  const { api, e, toast } = helpers;

  const load = async () => {
    host.innerHTML = `<div class="panel">Загрузка управления «Зрительскими симпатиями»…</div>`;
    const qs = `?periodType=${encodeURIComponent(UI_ADM_PERIOD_TYPE)}${UI_ADM_PERIOD_KEY ? `&periodKey=${encodeURIComponent(UI_ADM_PERIOD_KEY)}` : ""}`;
    const data = await api(`/fan-awards${qs}`);
    if (!data || data.error) {
      host.innerHTML = `<div class="panel"><div class="empty">${e(data?.error || "Ошибка загрузки")}</div></div>`;
      return;
    }
    UI_ADM_PERIOD_TYPE = data.periodType;
    UI_ADM_PERIOD_KEY = data.periodKey;
    const cat = data.categories?.[UI_ADM_CAT] || { nominees: [], totalVotes: 0 };

    host.innerHTML = `
      <div class="fa-wrap">
        <div class="panel" style="display:flex;flex-direction:column;gap:12px">
          <div class="row sp" style="flex-wrap:wrap;gap:10px;align-items:center">
            <div>
              <h2 style="margin:0;font-size:18px">🏅 Управление «Зрительскими симпатиями»</h2>
              <div class="small muted">Блок Adsgram для голосования: <code>${e(data.adBlockId || "int-65712")}</code> · Период: <b>${e(data.periodLabel)}</b> (${data.closed ? "🔒 закрыт" : "🟢 открыт"})</div>
            </div>
            <div class="row" style="gap:6px;flex-wrap:wrap">
              <button type="button" class="btn alt sm" id="fa_adm_toggle">${data.closed ? "🔓 Открыть голосование" : "🔒 Закрыть голосование"}</button>
              <button type="button" class="btn sm" id="fa_adm_add">➕ Добавить номинанта</button>
              <button type="button" class="btn sm" id="fa_adm_pub" style="background:#ca8a04;color:#fff">👑 Опубликовать победителя</button>
              <button type="button" class="btn alt sm" id="fa_adm_reset" style="color:#b91c1c">♻️ Сбросить голоса</button>
            </div>
          </div>

          <div class="row sp" style="flex-wrap:wrap;gap:8px">
            <div class="row" style="gap:6px;flex-wrap:wrap">
              ${(["month", "halfyear", "year"] as PeriodType[]).map((pt) =>
                `<button type="button" class="btn sm ${UI_ADM_PERIOD_TYPE === pt ? "" : "alt"}" data-adm-pt="${pt}">${PERIOD_LABELS[pt]}</button>`
              ).join("")}
              <select class="fa-select" id="fa_adm_psel" style="border-color:var(--line)">
                ${(data.periods || []).map((p: any) =>
                  `<option value="${e(p.key)}" ${p.key === data.periodKey ? "selected" : ""}>${e(p.label)} (${p.matchCount} м.)</option>`
                ).join("")}
              </select>
            </div>
            <div class="row" style="gap:6px;flex-wrap:wrap">
              ${(["best_player", "clown_coach", "absurd_var"] as Array<Exclude<TabKey, "friends">>).map((c) =>
                `<button type="button" class="btn sm ${UI_ADM_CAT === c ? "" : "alt"}" data-adm-cat="${c}">${CAT_INFO[c].icon} ${CAT_INFO[c].name}</button>`
              ).join("")}
            </div>
          </div>
        </div>

        <div class="panel" style="padding:0;overflow:hidden">
          <div class="wrap" style="overflow-x:auto">
            <table class="fa-fr-tbl">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Номинант</th>
                  <th>Причина / описание</th>
                  <th>Голоса</th>
                  <th>Доля</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                ${!cat.nominees.length ? `<tr><td colspan="6" style="text-align:center;padding:20px" class="muted">Нет номинантов</td></tr>` :
                  cat.nominees.map((n: any, idx: number) => `
                    <tr>
                      <td><b>${idx + 1}</b></td>
                      <td>
                        <div style="font-weight:700">${n.isWinner ? "👑 " : ""}${e(n.title)}</div>
                        <div class="small muted">${e(n.subtitle)}</div>
                      </td>
                      <td style="max-width:320px"><div class="small">${e(n.reason)}</div></td>
                      <td><b>${n.votes}</b></td>
                      <td>${n.pct}%</td>
                      <td style="text-align:right;white-space:nowrap">
                        <button type="button" class="btn alt sm" data-adm-hide="${e(n.id)}" style="color:#b91c1c">Скрыть</button>
                      </td>
                    </tr>`).join("")}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    host.querySelectorAll("[data-adm-pt]").forEach((b) => {
      b.addEventListener("click", () => {
        UI_ADM_PERIOD_TYPE = (b as HTMLElement).dataset.admPt as PeriodType;
        UI_ADM_PERIOD_KEY = "";
        load();
      });
    });
    host.querySelector("#fa_adm_psel")?.addEventListener("change", (ev) => {
      UI_ADM_PERIOD_KEY = (ev.target as HTMLSelectElement).value;
      load();
    });
    host.querySelectorAll("[data-adm-cat]").forEach((b) => {
      b.addEventListener("click", () => {
        UI_ADM_CAT = (b as HTMLElement).dataset.admCat as Exclude<TabKey, "friends">;
        load();
      });
    });
    host.querySelector("#fa_adm_toggle")?.addEventListener("click", async () => {
      const r = await api("/admin/fan-awards/toggle-period", {
        periodType: UI_ADM_PERIOD_TYPE,
        periodKey: UI_ADM_PERIOD_KEY,
        closed: !data.closed,
      });
      if (r?.error) return toast(r.error, true);
      toast(r.message || "Готово");
      load();
    });
    host.querySelector("#fa_adm_add")?.addEventListener("click", () => {
      openAddNomineeModal(UI_ADM_PERIOD_TYPE, UI_ADM_PERIOD_KEY, UI_ADM_CAT, helpers, load);
    });
    host.querySelector("#fa_adm_pub")?.addEventListener("click", async () => {
      const ok = await openConfirm(
        "Опубликовать победителя?",
        `Зафиксировать лидера номинации <b>${CAT_INFO[UI_ADM_CAT].name}</b> за <b>${e(data.periodLabel)}</b> в зале славы?`,
        "Опубликовать"
      );
      if (!ok) return;
      const r = await api("/admin/fan-awards/publish-winner", {
        periodType: UI_ADM_PERIOD_TYPE,
        periodKey: UI_ADM_PERIOD_KEY,
        category: UI_ADM_CAT,
      });
      if (r?.error) return toast(r.error, true);
      toast(r.message || "Победитель опубликован!");
      load();
    });
    host.querySelector("#fa_adm_reset")?.addEventListener("click", async () => {
      const ok = await openConfirm(
        "Сбросить голоса?",
        `Удалить все голоса в номинации <b>${CAT_INFO[UI_ADM_CAT].name}</b> за <b>${e(data.periodLabel)}</b>?`,
        "Сбросить"
      );
      if (!ok) return;
      const r = await api("/admin/fan-awards/reset-votes", {
        periodType: UI_ADM_PERIOD_TYPE,
        periodKey: UI_ADM_PERIOD_KEY,
        category: UI_ADM_CAT,
      });
      if (r?.error) return toast(r.error, true);
      toast("Голоса сброшены");
      load();
    });
    host.querySelectorAll("[data-adm-hide]").forEach((b) => {
      b.addEventListener("click", async () => {
        const nomineeId = (b as HTMLElement).dataset.admHide || "";
        const r = await api("/admin/fan-awards/hide-nominee", {
          periodType: UI_ADM_PERIOD_TYPE,
          periodKey: UI_ADM_PERIOD_KEY,
          category: UI_ADM_CAT,
          nomineeId,
        });
        if (r?.error) return toast(r.error, true);
        toast("Номинант скрыт");
        load();
      });
    });
  };

  await load();
}

window.__RPL_FAN_AWARDS__ = {
  renderFanAwardsPage,
  renderAdminFanAwardsTab,
};
