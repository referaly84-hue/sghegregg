/* Студийная программа «ТВ»: главная страница с 3 последними выпусками и экспертами, а при нажатии — удобный журнальный репортаж */

declare global {
  interface Window {
    __RPL_MATCHTV__?: {
      renderMatchTvPage: (app: HTMLElement) => Promise<void>;
      renderAdminTvTab: (ab: HTMLElement, ov: any, re: () => void) => Promise<void>;
    };
  }
}

const EXPERT_AVATAR_FALLBACK: Record<string, string> = {
  cherdantsev: "/assets/aistudio/Georgiy_Cherdantsev_9f2150de.jpg",
  shnyakin: "/assets/aistudio/2e8ebf1efb61bb6b68f0347d1d691dfe65fe9d61c5cb7404726367_7dd85998.jpg",
  pisarev: "/assets/aistudio/otmazatsya-prosche-pisarev-s_318758e4.jpg",
  shirokov: "/assets/aistudio/roman-shirokov-ne-skazal-by-_8b98b888.jpg",
  lovchev: "/assets/aistudio/22f97f_no_logo_no_text_d0e2cf67.jpg",
  bubnov: "/assets/aistudio/Alexander_Bubnov_in_Moscow_Feb2015__cropped__31082582.jpg",
  lapochkin: "/assets/aistudio/ef5e1606644a9fdce96a8f656365c661660860af8b29c337858698_a856ad03.jpg",
};

function ensureMatchTvStyles() {
  if (typeof document === "undefined") return;
  let st = document.getElementById("rpl_matchtv_styles") as HTMLStyleElement | null;
  if (!st) {
    st = document.createElement("style");
    st.id = "rpl_matchtv_styles";
    document.head.appendChild(st);
  }
  st.textContent = `
    .tv-page {
      display: flex;
      flex-direction: column;
      gap: 24px;
    }

    /* ─── Hub Header ─── */
    .tv-hub-head {
      display: flex;
      align-items: flex-end;
      justify-content: space-between;
      gap: 16px;
      flex-wrap: wrap;
      padding-bottom: 14px;
      border-bottom: 1px solid var(--line);
    }
    .tv-hub-title {
      font: 800 clamp(24px, 2.8vw, 32px)/1.15 Unbounded, sans-serif;
      color: var(--deep);
      margin: 0 0 6px;
      text-wrap: balance;
    }
    .tv-hub-sub {
      font-size: 15px;
      color: var(--muted);
      line-height: 1.5;
      max-width: 64ch;
      margin: 0;
    }
    .tv-hub-actions {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }
    .tv-text-btn {
      background: var(--panel);
      border: 1px solid var(--line);
      border-radius: 7px;
      padding: 7px 12px;
      font-size: 13px;
      font-weight: 600;
      color: var(--deep);
      cursor: pointer;
      white-space: nowrap;
      text-decoration: none;
      transition: background 0.15s, border-color 0.15s;
    }
    .tv-text-btn:hover {
      background: var(--soft);
      border-color: var(--green);
      text-decoration: none;
    }
    .tv-text-btn.primary {
      background: var(--deep);
      color: #ffffff;
      border-color: var(--deep);
    }
    .tv-text-btn.primary:hover {
      background: var(--green);
      border-color: var(--green);
    }

    /* ─── Hub: 3 Latest Episode Cards ─── */
    .tv-section-heading {
      font: 700 17px/1.3 Unbounded, sans-serif;
      color: var(--deep);
      margin: 0 0 12px;
      text-wrap: balance;
    }
    .tv-episodes-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 16px;
    }
    @media (max-width: 1024px) {
      .tv-episodes-grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
    }
    @media (max-width: 680px) {
      .tv-episodes-grid {
        grid-template-columns: minmax(0, 1fr);
      }
    }
    .tv-issue-card {
      text-align: left;
      background: var(--panel);
      border: 1px solid var(--line);
      border-radius: 12px;
      padding: 20px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 16px;
      cursor: pointer;
      transition: border-color 0.16s, transform 0.16s, box-shadow 0.16s;
    }
    .tv-issue-card:hover {
      border-color: var(--green);
      transform: translateY(-2px);
      box-shadow: 0 8px 22px rgba(13, 47, 33, 0.08);
    }
    .tv-issue-meta {
      font-size: 12.5px;
      color: var(--muted);
      font-variant-numeric: tabular-nums;
      margin-bottom: 8px;
    }
    .tv-issue-meta strong {
      color: var(--green);
      font-weight: 700;
    }
    .tv-issue-title {
      font: 700 17px/1.32 Unbounded, sans-serif;
      color: var(--deep);
      margin: 0 0 8px;
      text-wrap: balance;
    }
    .tv-issue-desc {
      font-size: 14px;
      line-height: 1.55;
      color: var(--ink);
      margin: 0;
      display: -webkit-box;
      -webkit-line-clamp: 3;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }
    .tv-issue-foot {
      display: flex;
      flex-direction: column;
      gap: 12px;
      padding-top: 12px;
      border-top: 1px solid var(--line);
    }
    .tv-issue-avatars {
      display: flex;
      align-items: center;
      gap: 6px;
      flex-wrap: wrap;
    }
    .tv-issue-open-link {
      font-weight: 700;
      font-size: 13.5px;
      color: var(--green);
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }

    /* ─── Portraits ─── */
    .tv-portrait-wrap {
      position: relative;
      width: 48px;
      height: 54px;
      border-radius: 8px;
      overflow: hidden;
      flex-shrink: 0;
      background: var(--deep);
      border: 1px solid rgba(15, 23, 42, 0.12);
    }
    .tv-portrait-wrap.xs {
      width: 30px;
      height: 32px;
      border-radius: 6px;
    }
    .tv-portrait-wrap.sm {
      width: 44px;
      height: 50px;
      border-radius: 8px;
    }
    .tv-portrait-wrap.lg {
      width: 70px;
      height: 84px;
      border-radius: 10px;
    }
    .tv-portrait-img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      object-position: center 20%;
      display: block;
    }
    .tv-portrait-fallback {
      width: 100%;
      height: 100%;
      display: flex;
      align-items: center;
      justify-content: center;
      color: #fff;
      font: 700 12px Unbounded, sans-serif;
    }

    /* ─── Hub: Studio Experts Roster ─── */
    .tv-roster-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 14px;
    }
    @media (max-width: 780px) {
      .tv-roster-grid {
        grid-template-columns: minmax(0, 1fr);
      }
    }
    .tv-roster-card {
      background: var(--panel);
      border: 1px solid var(--line);
      border-radius: 12px;
      padding: 16px;
      display: flex;
      align-items: flex-start;
      gap: 14px;
    }
    .tv-roster-name {
      font: 700 15px/1.25 Unbounded, sans-serif;
      color: var(--deep);
      margin: 0 0 3px;
    }
    .tv-roster-pool {
      font-size: 12.5px;
      font-weight: 600;
      color: var(--green);
      margin-bottom: 6px;
    }
    .tv-roster-style {
      font-size: 13.5px;
      line-height: 1.55;
      color: var(--ink);
      margin: 0;
    }
    .tv-roster-stats {
      margin-top: 8px;
      font-size: 12.5px;
      color: var(--muted);
      font-variant-numeric: tabular-nums;
    }

    /* ─── Report Reader View (Opened Only on Click) ─── */
    .tv-report-nav {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: wrap;
    }
    .tv-report-masthead {
      background: var(--panel);
      border: 1px solid var(--line);
      border-radius: 12px;
      padding: 24px 28px;
    }
    .tv-report-meta {
      font-size: 13px;
      color: var(--muted);
      margin-bottom: 8px;
    }
    .tv-report-title {
      font: 800 clamp(21px, 2.5vw, 29px)/1.22 Unbounded, sans-serif;
      color: var(--deep);
      margin: 0 0 10px;
      text-wrap: balance;
    }
    .tv-report-lead {
      font-size: 15.5px;
      line-height: 1.6;
      color: var(--ink);
      max-width: 70ch;
      margin: 0;
    }
    .tv-report-cast-strip {
      margin-top: 18px;
      padding-top: 16px;
      border-top: 1px solid var(--line);
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(168px, 1fr));
      gap: 8px;
    }
    .tv-speaker-chip {
      text-align: left;
      background: var(--soft);
      border: 1px solid var(--line);
      border-radius: 9px;
      padding: 7px 9px;
      display: flex;
      align-items: center;
      gap: 9px;
      cursor: pointer;
      transition: background 0.15s, border-color 0.15s;
    }
    .tv-speaker-chip:hover {
      background: #ffffff;
      border-color: var(--green);
    }
    .tv-speaker-chip.on {
      background: #ecfdf5;
      border-color: var(--green);
    }

    .tv-report-tabs {
      display: flex;
      align-items: center;
      gap: 20px;
      flex-wrap: wrap;
      border-bottom: 1px solid var(--line);
      padding-bottom: 2px;
    }
    .tv-rtab {
      background: none;
      border: 0;
      padding: 8px 2px 10px;
      font: 600 14.5px Onest, sans-serif;
      color: var(--muted);
      cursor: pointer;
      border-bottom: 2px solid transparent;
      margin-bottom: -1px;
      white-space: nowrap;
      transition: color 0.15s, border-color 0.15s;
    }
    .tv-rtab:hover {
      color: var(--deep);
    }
    .tv-rtab.on {
      color: var(--deep);
      border-bottom-color: var(--green);
      font-weight: 700;
    }

    /* ─── Spacious Broadsheet Reading Canvas ─── */
    .tv-broadsheet {
      max-width: 840px;
      width: 100%;
      margin: 0 auto;
      background: #ffffff;
      border: 1px solid var(--line);
      border-radius: 14px;
      padding: 28px 38px 34px;
    }
    .tv-chapter-tabs {
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
      padding-bottom: 16px;
      margin-bottom: 8px;
      border-bottom: 1px solid var(--line);
    }
    .tv-ch-btn {
      background: var(--soft);
      border: 1px solid var(--line);
      border-radius: 7px;
      padding: 6px 12px;
      font-size: 13px;
      font-weight: 600;
      color: var(--ink);
      cursor: pointer;
      white-space: nowrap;
      transition: background 0.15s, color 0.15s, border-color 0.15s;
    }
    .tv-ch-btn:hover {
      background: var(--chalk);
    }
    .tv-ch-btn.on {
      background: var(--deep);
      color: #ffffff;
      border-color: var(--deep);
    }

    .tv-chapter-head {
      padding: 26px 0 12px;
      border-bottom: 2px solid var(--deep);
      margin-bottom: 4px;
    }
    .tv-chapter-head:first-child {
      padding-top: 8px;
    }
    .tv-chapter-num {
      font-size: 12px;
      font-weight: 700;
      color: var(--green);
      margin-bottom: 4px;
      letter-spacing: 0.03em;
    }
    .tv-chapter-title {
      font: 700 18px/1.3 Unbounded, sans-serif;
      color: var(--deep);
      margin: 0 0 4px;
    }
    .tv-chapter-sub {
      font-size: 13.5px;
      color: var(--muted);
      margin: 0;
    }

    .tv-turn {
      display: flex;
      align-items: flex-start;
      gap: 16px;
      padding: 18px 0;
      border-bottom: 1px solid var(--line);
    }
    .tv-turn.tv-turn-cont {
      padding-top: 10px;
      margin-top: -8px;
      border-top: 0;
    }
    .tv-turn.tv-turn-cont .tv-portrait-wrap {
      opacity: 0.35;
      transform: scale(0.86);
      transform-origin: top center;
    }
    .tv-turn:last-child {
      border-bottom: 0;
      padding-bottom: 4px;
    }
    .tv-turn-body-col {
      min-width: 0;
      flex: 1;
      max-width: 66ch;
    }
    .tv-turn-header {
      display: flex;
      align-items: baseline;
      gap: 10px;
      flex-wrap: wrap;
      margin-bottom: 6px;
    }
    .tv-turn-author {
      font-weight: 700;
      font-size: 15px;
      color: var(--deep);
    }
    .tv-turn-cue {
      font-size: 12.5px;
      font-weight: 600;
      color: var(--muted);
    }
    .tv-turn-prose {
      font-size: 16px;
      line-height: 1.72;
      color: var(--ink);
      margin: 0;
    }
    .tv-turn-prose p {
      margin: 0 0 10px;
    }
    .tv-turn-prose p:last-child {
      margin-bottom: 0;
    }
    .tv-pred-inline {
      margin-top: 12px;
      padding: 10px 14px;
      border-radius: 8px;
      background: var(--soft);
      border: 1px solid var(--line);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: wrap;
    }
    .tv-score-box {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font: 800 13.5px/1 Unbounded, sans-serif;
      font-variant-numeric: tabular-nums;
      padding: 6px 10px;
      border-radius: 6px;
      background: var(--deep);
      color: #f0c419;
      letter-spacing: 0.04em;
      white-space: nowrap;
      flex-shrink: 0;
    }

    .tv-broadsheet-footer {
      margin-top: 26px;
      padding-top: 18px;
      border-top: 1px solid var(--line);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: wrap;
    }

    /* ─── Predictions & Round Summary Panels ─── */
    .tv-cards-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 14px;
    }
    @media (max-width: 780px) {
      .tv-cards-grid {
        grid-template-columns: minmax(0, 1fr);
      }
    }
    .tv-detail-card {
      background: var(--panel);
      border: 1px solid var(--line);
      border-radius: 12px;
      padding: 18px 20px;
    }

    /* ─── Lightbox Poster Modal ─── */
    .tv-lightbox {
      position: fixed;
      inset: 0;
      z-index: 9999;
      background: rgba(5, 10, 16, 0.88);
      backdrop-filter: blur(6px);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
    }
    .tv-lightbox-inner {
      max-width: 1080px;
      width: 100%;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .tv-lightbox-img {
      width: 100%;
      height: auto;
      max-height: 82vh;
      object-fit: contain;
      border-radius: 10px;
      border: 1px solid rgba(255, 255, 255, 0.2);
    }

    /* ─── Admin TV Studio Tab ─── */
    .tv-admin-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(min(100%, 285px), 1fr));
      gap: 12px;
    }
    .tv-admin-expert-card {
      background: var(--panel);
      border: 1px solid var(--line);
      border-radius: 10px;
      padding: 14px;
      display: flex;
      gap: 12px;
      align-items: flex-start;
    }

    /* ─── Expert Portrait Edit Modal ─── */
    .tv-expert-modal-bg {
      position: fixed;
      inset: 0;
      z-index: 9999;
      background: rgba(15, 23, 42, 0.72);
      backdrop-filter: blur(4px);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 16px;
      overflow-y: auto;
    }
    .tv-expert-modal {
      background: var(--panel);
      color: var(--ink);
      border: 1px solid var(--line);
      border-radius: 12px;
      max-width: 680px;
      width: 100%;
      max-height: 92vh;
      overflow-y: auto;
      padding: 18px 20px;
      box-shadow: 0 20px 50px rgba(0, 0, 0, 0.35);
    }
    .tv-form-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 10px;
    }
    .tv-form-field {
      display: flex;
      flex-direction: column;
      gap: 4px;
      font-size: 12.5px;
    }
    .tv-form-field label {
      font-weight: 600;
      color: var(--deep);
    }
    .tv-form-field.full {
      grid-column: 1 / -1;
    }

    @media (max-width: 680px) {
      .tv-report-masthead {
        padding: 16px 14px;
      }
      .tv-report-cast-strip {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
      .tv-report-tabs, .tv-chapter-tabs {
        flex-wrap: nowrap;
        overflow-x: auto;
        scrollbar-width: none;
        -webkit-overflow-scrolling: touch;
        gap: 8px;
      }
      .tv-report-tabs::-webkit-scrollbar, .tv-chapter-tabs::-webkit-scrollbar {
        display: none;
      }
      .tv-rtab, .tv-ch-btn {
        flex: 0 0 auto;
      }
      .tv-broadsheet {
        padding: 16px 14px 22px;
      }
      .tv-turn {
        gap: 12px;
      }
      .tv-turn-prose {
        font-size: 15.5px;
        line-height: 1.68;
      }
      .tv-form-grid {
        grid-template-columns: 1fr;
      }
      .tv-expert-modal-bg {
        align-items: flex-end;
        padding: 0;
      }
      .tv-expert-modal {
        border-radius: 16px 16px 0 0;
        max-height: 92dvh;
        padding: 16px 14px calc(18px + var(--mob-nav-h, env(safe-area-inset-bottom, 0px)));
      }
    }
  `;
}

function isSafeClientImgUrl(raw: string): boolean {
  const s = String(raw || "").trim();
  if (!s) return false;
  if (/^\/(?!\/)[^\s<>"'`\\]+$/i.test(s) && !s.includes("..")) return true;
  if (/^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=\r\n]+$/i.test(s)) return true;
  try {
    const u = new URL(s);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

function renderPortraitHtml(
  e: (s: any) => string,
  person: { id?: string; speakerId?: string; name?: string; speakerName?: string; avatarUrl?: string; accent?: string; initials?: string },
  size: "xs" | "sm" | "md" | "lg" = "md",
  allowFallback = false
): string {
  const pid = person.id || person.speakerId || "";
  const fullName = person.name || person.speakerName || "Эксперт";
  const rawCandidate =
    person.avatarUrl !== undefined
      ? String(person.avatarUrl || "")
      : allowFallback
        ? (EXPERT_AVATAR_FALLBACK[pid] || "")
        : "";
  const src = isSafeClientImgUrl(rawCandidate) ? rawCandidate.trim() : "";
  const initials =
    person.initials ||
    fullName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() || "")
      .join("") ||
    "ТВ";
  const accent = person.accent || "#1b5c3f";
  const sizeClass = size === "md" ? "" : ` ${size}`;
  if (!src) {
    return `
      <div class="tv-portrait-wrap${sizeClass}">
        <div class="tv-portrait-fallback" style="background:${e(accent)}">${e(initials)}</div>
      </div>
    `;
  }
  return `
    <div class="tv-portrait-wrap${sizeClass}">
      <img
        class="tv-portrait-img"
        src="${e(src)}"
        alt="${e(fullName)}"
        loading="lazy"
        referrerPolicy="no-referrer"
        onerror="this.style.display='none';if(this.nextElementSibling)this.nextElementSibling.style.display='flex';"
      />
      <div class="tv-portrait-fallback" style="display:none;background:${e(accent)}">${e(initials)}</div>
    </div>
  `;
}

function slotDisplayLabel(ep: any): string {
  return String(
    ep?.showBrand ||
      (ep?.slotType === "night_forecast"
        ? "Ночной прогноз"
        : ep?.slotType === "daytime"
          ? "Дневной разбор"
          : "Ночной разбор")
  );
}

function expertRoleHint(ex: any): string {
  if (ex?.id === "lapochkin" || ex?.poolKind === "referee") {
    return "Судейство · экс-арбитр ФИФА";
  }
  if (ex?.poolKind === "veteran_random") {
    return ex?.id === "bubnov" ? "Случайный гость · ТТД и дисциплина" : "Случайный гость · характер и школа";
  }
  return "Основной состав студии";
}

function formatProseHtml(e: (s: any) => string, text: string): string {
  const clean = String(text || "").trim();
  if (!clean) return "";
  const explicitParts = clean.split(/\n+/).map((p) => p.trim()).filter(Boolean);
  if (explicitParts.length > 1) {
    return explicitParts.map((p) => `<p>${e(p)}</p>`).join("");
  }
  // Для длинных развёрнутых реплик разбиваем текст на удобные абзацы по 2–3 предложения
  const sentences = clean.match(/[^.!?]+[.!?]+(?:\s|$)/g);
  if (sentences && sentences.length >= 4 && clean.length >= 220) {
    const chunkSize = sentences.length >= 7 ? 3 : 2;
    const paras: string[] = [];
    for (let i = 0; i < sentences.length; i += chunkSize) {
      const part = sentences.slice(i, i + chunkSize).join("").trim();
      if (part) paras.push(part);
    }
    if (paras.length >= 2 && paras[paras.length - 1].length < 45) {
      const tail = paras.pop()!;
      paras[paras.length - 1] = `${paras[paras.length - 1]} ${tail}`.trim();
    }
    if (paras.length > 1) {
      return paras.map((p) => `<p>${e(p)}</p>`).join("");
    }
  }
  return `<p>${e(clean)}</p>`;
}

const GENERIC_TAGS = new Set([
  "Разбор эпизода",
  "Итог матча",
  "Реакция студии",
  "Оценка судейства",
  "Судейский разбор",
  "Спор с арбитром",
  "Ответ арбитра",
  "Прогноз эксперта",
  "Открытие студии",
  "Повестка тура",
  "Спор по прогнозу",
  "Обсуждение прогнозов",
  "Финал",
  "Финал выпуска",
  "Общий анализ тура",
  "Переход к матчам",
  "Переход к судейству",
  "Переход к таблицам",
  "Переход к прогнозам",
]);

async function renderMatchTvPage(appEl: HTMLElement) {
  const APP = (window as any).__RPL_APP__;
  if (!APP) return;
  const { api, e, toast, S } = APP;
  ensureMatchTvStyles();
  (S as any).matchCleanup = null;

  let data = await api("/tv/current").catch((err: any) => ({ ok: 0, error: err?.message || "Ошибка загрузки" }));
  if (!appEl.isConnected) return;

  // На главной вкладке «ТВ» сначала открыт список из 3 последних выпусков и экспертов;
  // сам репортаж открывается только при нажатии на выпуск.
  let openedEp: any = null;
  let reportTab: "text" | "predictions" = "text";
  let actFilter: number | "all" = "all";
  let speakerFilter = "";
  let selectedRoundKey = data?.episode?.focusedRound?.roundKey || data?.availablePlayedRounds?.[0]?.roundKey || "";
  let selectedSlotType: "midnight" | "daytime" | "night_forecast" =
    data?.doubleRoundInfo?.isDoubleRoundDay && data?.scheduleConfig?.secondSlotMode !== "disabled" ? "daytime" : "midnight";
  let adminOpen = false;
  let genErrorMsg = "";
  const isAdmin = S.me?.role === "admin";

  const getCatalogMap = () =>
    new Map<string, any>((Array.isArray(data?.expertsCatalog) ? data.expertsCatalog : []).map((x: any) => [x.id, x]));

  const openPosterZoom = (ep: any) => {
    if (!ep) return;
    const existing = document.getElementById("tv_poster_modal");
    if (existing) existing.remove();
    const src = `/api/tv/poster/${encodeURIComponent(ep.id)}.png?v=${encodeURIComponent(String(ep.posterPublishedAt || ep.createdAt || 1))}&r=5`;
    const modal = document.createElement("div");
    modal.id = "tv_poster_modal";
    modal.className = "tv-lightbox";
    modal.innerHTML = `
      <div class="tv-lightbox-inner">
        <div class="row sp" style="color:#f8fafc;gap:10px;flex-wrap:wrap">
          <span style="font-weight:700;font-size:14px">${e(ep.title || "Афиша программы ТВ")}</span>
          <div class="row" style="gap:8px">
            <a class="btn sm alt" href="${src}" download="afisha-tv-${ep.episodeNumber}.png" style="text-decoration:none;white-space:nowrap">Скачать PNG</a>
            <button type="button" class="btn sm" id="tv_poster_modal_close" style="white-space:nowrap">Закрыть ✕</button>
          </div>
        </div>
        <img class="tv-lightbox-img" src="${src}" alt="Афиша выпуска ТВ" referrerPolicy="no-referrer" />
      </div>
    `;
    document.body.appendChild(modal);
    const closeModal = () => modal.remove();
    document.getElementById("tv_poster_modal_close")?.addEventListener("click", closeModal);
    modal.addEventListener("click", (ev) => {
      if (ev.target === modal) closeModal();
    });
  };

  const openEpisodeById = async (epId: string) => {
    try {
      const r = await api(`/tv/episodes/${encodeURIComponent(epId)}`);
      if (r?.episode) {
        openedEp = r.episode;
        reportTab = "text";
        actFilter = "all";
        speakerFilter = "";
        renderAll();
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    } catch (err: any) {
      toast(err?.message || "Не удалось открыть выпуск", true);
    }
  };

  const renderHubView = () => {
    const archiveMeta: any[] = (Array.isArray(data?.archiveMeta) ? data.archiveMeta : []).slice(0, 6);
    const expertsCatalog: any[] = Array.isArray(data?.expertsCatalog) ? data.expertsCatalog : [];
    const leaderboard: any[] = Array.isArray(data?.expertLeaderboard) ? data.expertLeaderboard : [];
    const statsById = new Map<string, any>(leaderboard.map((r: any) => [r.expertId, r]));
    const availableRounds: any[] = Array.isArray(data?.availablePlayedRounds) ? data.availablePlayedRounds : [];
    const catalogById = getCatalogMap();
    const sc = data?.scheduleConfig || { secondSlotMode: "disabled" };
    const doubleInfo = data?.doubleRoundInfo || { isDoubleRoundDay: false };
    const programsObj = data?.programs || {};
    const activeProgList = ["midnight", "night_forecast", "daytime"]
      .map((pid) => programsObj[pid])
      .filter((p: any) => p && p.enabled && p.triggerMode !== "disabled");

    if (availableRounds.length && !availableRounds.some((r) => r.roundKey === selectedRoundKey)) {
      selectedRoundKey = availableRounds[0].roundKey;
    }

    appEl.innerHTML = `
      <div class="tv-page">
        <header class="tv-hub-head">
          <div>
            <h1 class="tv-hub-title">Студия «ТВ»</h1>
            <p class="tv-hub-sub">
              Аналитические программы «Ночной разбор», предматчевый «Ночной прогноз» и дополнительные выпуски: разбор туров РПЛ, Кубка России (Путь РПЛ), Суперкубка и матчей сборной, судейские оценки и точные прогнозы экспертов. Нажмите на любой выпуск, чтобы открыть полный текст.
              ${activeProgList.length ? `<br><span style="color:var(--deep);font-weight:600">Расписание (МСК): ${e(activeProgList.map((p: any) => `${p.title} — ${p.scheduleTime}`).join(" · "))}</span>` : ""}
              ${sc.secondSlotMode !== "disabled" && doubleInfo.isDoubleRoundDay ? " Сегодня игровой день с 2 турами." : ""}
            </p>
          </div>
          ${isAdmin ? `
            <div class="tv-hub-actions">
              <button type="button" class="tv-text-btn" id="tv_toggle_admin">${adminOpen ? "Скрыть генератор" : "Новый выпуск"}</button>
              <button type="button" class="tv-text-btn primary" id="tv_open_admin_panel">Настройки ТВ</button>
            </div>
          ` : ""}
        </header>

        ${isAdmin && adminOpen ? `
          <div class="tv-detail-card">
            <h3 style="margin:0 0 10px">Выпустить новую программу «ТВ» (ИИ)</h3>
            <div class="row" style="gap:8px;flex-wrap:wrap;align-items:center">
              <select id="tv_quick_round" style="width:auto;min-width:240px">
                ${availableRounds.length
                  ? availableRounds.map((r: any) => `<option value="${e(r.roundKey)}" ${r.roundKey === selectedRoundKey ? "selected" : ""}>${e(r.displayTitle)} (${r.playedCount}/${r.totalInRound})</option>`).join("")
                  : `<option value="">Нет сыгранных туров</option>`}
              </select>
              <select id="tv_quick_slot" style="width:auto">
                <option value="midnight" ${selectedSlotType === "midnight" ? "selected" : ""}>${e(programsObj.midnight?.title || "Ночной разбор")} (итоги тура)</option>
                <option value="night_forecast" ${selectedSlotType === "night_forecast" ? "selected" : ""}>${e(programsObj.night_forecast?.title || "Ночной прогноз")} (предматчевые прогнозы)</option>
                <option value="daytime" ${selectedSlotType === "daytime" ? "selected" : ""}>${e(programsObj.daytime?.title || "Дневной разбор")} (второй слот)</option>
              </select>
              <label style="display:inline-flex;align-items:center;gap:6px;margin:0;font-size:13px;width:auto">
                <input type="checkbox" id="tv_quick_tg" style="width:auto" checked> Отправить в Telegram «ТВ»
              </label>
              <button type="button" class="btn sm red" id="tv_quick_gen">Сгенерировать выпуск</button>
            </div>
            ${genErrorMsg ? `<div class="small" style="color:#b91c1c;margin-top:8px">${e(genErrorMsg)}</div>` : ""}
          </div>
        ` : ""}

        <section>
          <h2 class="tv-section-heading">Последние выпуски</h2>
          ${archiveMeta.length ? `
            <div class="tv-episodes-grid">
              ${archiveMeta.map((ep: any, idx: number) => {
                const slotName = slotDisplayLabel(ep);
                const castProfiles: any[] = Array.isArray(ep.castProfiles) && ep.castProfiles.length
                  ? ep.castProfiles
                  : [];
                const vetObj = castProfiles.find((c) => c.poolKind === "veteran_random");
                const vetNote = vetObj ? `В студии: ${vetObj.shortName}` : "";
                return `
                  <button type="button" class="tv-issue-card" data-open-ep="${e(ep.id)}">
                    <div>
                      <div class="tv-issue-meta">
                        <strong>Выпуск №${ep.episodeNumber}</strong> · ${e(ep.dateLabelRu)} · ${e(slotName)}${ep.replicaCount ? ` · ${ep.replicaCount} реплик` : ""}${idx === 0 ? " · Свежий" : ""}
                      </div>
                      <h3 class="tv-issue-title">${e(ep.focusedRoundTitle || ep.dedicationTitle || ep.title)}</h3>
                      <p class="tv-issue-desc">${e(ep.posterPreviewText || ep.dedicationSubtitle || ep.dedicationTitle || "")}</p>
                    </div>
                    <div class="tv-issue-foot">
                      ${castProfiles.length ? `
                        <div class="tv-issue-avatars" title="${e(castProfiles.map((c) => c.name).join(", "))}">
                          ${castProfiles.map((cp: any) => renderPortraitHtml(e, cp, "xs")).join("")}
                          ${vetNote ? `<span class="small muted" style="margin-left:4px">${e(vetNote)}</span>` : ""}
                        </div>
                      ` : ""}
                      <span class="tv-issue-open-link">Читать репортаж →</span>
                    </div>
                  </button>
                `;
              }).join("")}
            </div>
          ` : `<div class="empty">Выпусков пока нет — первый разбор появится после ближайшего тура.</div>`}
        </section>

        <section>
          <h2 class="tv-section-heading">Эксперты программы «Ночной разбор»</h2>
          <p class="small muted" style="margin:-4px 0 14px;max-width:74ch;line-height:1.5">
            В каждом выпуске участвуют Георгий Черданцев, Дмитрий Шнякин, Николай Писарев и Роман Широков, случайным выбором присоединяется Евгений Ловчев или Александр Бубнов, а спорные судейские эпизоды разбирает бывший арбитр ФИФА Сергей Лапочкин.
          </p>
          <div class="tv-roster-grid">
            ${expertsCatalog.map((ex: any) => {
              const st = statsById.get(ex.id);
              const poolNote =
                ex.poolKind === "referee"
                  ? "Включение на судейство · бывший арбитр ФИФА"
                  : ex.poolKind === "veteran_random"
                    ? "Случайный выбор в выпуск (в паре с Ловчевым / Бубновым)"
                    : "Постоянный участник студии";
              return `
                <article class="tv-roster-card">
                  ${renderPortraitHtml(e, ex, "lg")}
                  <div style="min-width:0;flex:1">
                    <h3 class="tv-roster-name">${e(ex.name)}</h3>
                    <div class="tv-roster-pool">${e(poolNote)}</div>
                    ${isAdmin && (ex.speechStyle || ex.bio) ? `<p class="tv-roster-style">${e(ex.speechStyle || ex.bio || "")}</p>` : ""}
                    ${st && st.totalPredictions > 0 ? `
                      <div class="tv-roster-stats">
                        Прогнозы: ${st.totalPredictions} · Точных: ${st.exactHits} · Исходов: ${st.outcomeHits} · Очки: <b>${st.points}</b> (${st.accuracyPct}%)
                      </div>
                    ` : ""}
                  </div>
                </article>
              `;
            }).join("")}
          </div>
        </section>

        ${leaderboard.some((r: any) => r.totalPredictions > 0) ? `
          <section class="tv-detail-card">
            <h2 class="tv-section-heading" style="margin-bottom:10px">Точность прогнозов экспертов</h2>
            <div class="wrap">
              <table style="font-variant-numeric:tabular-nums">
                <thead><tr><th>Эксперт</th><th>Прогнозов</th><th>Точно / Исход</th><th>Точность</th><th>Очки</th></tr></thead>
                <tbody>
                  ${leaderboard.map((row: any) => {
                    const prof = catalogById.get(row.expertId) || {};
                    return `
                      <tr>
                        <td>
                          <div class="row" style="gap:8px;align-items:center">
                            ${renderPortraitHtml(e, {
                              id: row.expertId,
                              name: row.expertName,
                              avatarUrl: prof.avatarUrl !== undefined ? prof.avatarUrl : row.avatarUrl,
                              accent: row.accent || prof.accent,
                            }, "xs")}
                            <b>${e(row.expertName)}</b>
                          </div>
                        </td>
                        <td>${row.totalPredictions}</td>
                        <td>${row.exactHits} / ${row.outcomeHits}</td>
                        <td>${row.accuracyPct}%</td>
                        <td style="font-weight:700;color:var(--green)">${row.points}</td>
                      </tr>
                    `;
                  }).join("")}
                </tbody>
              </table>
            </div>
          </section>
        ` : ""}
      </div>
    `;
  };

  const renderReportView = () => {
    const ep = openedEp;
    const archiveMeta: any[] = (Array.isArray(data?.archiveMeta) ? data.archiveMeta : []).slice(0, 6);
    const catalogById = getCatalogMap();
    const epBrand = slotDisplayLabel(ep);
    const th = ep.theme || {};
    const focusedRound = ep.focusedRound || null;
    const roundTitle = ep.slotType === "night_forecast"
      ? (ep.upcomingRoundTitle || "Ближайший тур")
      : (focusedRound?.displayTitle || ep.snapshotMeta?.focusedRoundTitle || "Сыгранный тур");

    const castList: any[] = (ep.cast || []).map((c: any) => {
      const cat = catalogById.get(c.id);
      return cat
        ? {
            ...cat,
            ...c,
            avatarUrl: cat.avatarUrl !== undefined ? cat.avatarUrl : c.avatarUrl,
          }
        : c;
    });
    const castById = new Map<string, any>(castList.map((c: any) => [c.id, c]));
    const actsByIndex = new Map<number, any>((ep.acts || []).map((a: any) => [a.actIndex, a]));
    const predMap = new Map<string, any>((ep.predictions || []).map((p: any) => [p.id, p]));

    const allLines: any[] = Array.isArray(ep.lines) ? ep.lines : [];
    const filteredLines = allLines.filter((ln) => {
      if (actFilter !== "all" && ln.actIndex !== actFilter) return false;
      if (speakerFilter && ln.speakerId !== speakerFilter) return false;
      return true;
    });

    let lastAct = -1;
    let lastCue = "";
    let lastSpeakerId = "";
    const dialogueHtml = filteredLines.map((ln: any) => {
      const spProf = castById.get(ln.speakerId) || catalogById.get(ln.speakerId) || {};
      const predObj = ln.predictionId ? predMap.get(ln.predictionId) : null;

      let chapterHead = "";
      if (actFilter === "all" && ln.actIndex !== lastAct) {
        lastAct = ln.actIndex;
        lastCue = "";
        lastSpeakerId = "";
        const actMeta = actsByIndex.get(ln.actIndex);
        chapterHead = `
          <div class="tv-chapter-head">
            <div class="tv-chapter-num">Раздел ${ln.actIndex + 1}</div>
            <h2 class="tv-chapter-title">${e(actMeta?.title || ln.actTitle)}</h2>
            ${actMeta?.subtitle ? `<p class="tv-chapter-sub">${e(actMeta.subtitle)}</p>` : ""}
          </div>
        `;
      } else if (actFilter !== "all" && lastAct === -1) {
        lastAct = ln.actIndex;
        lastSpeakerId = "";
        const actMeta = actsByIndex.get(ln.actIndex);
        chapterHead = `
          <div class="tv-chapter-head">
            <div class="tv-chapter-num">Раздел ${ln.actIndex + 1}</div>
            <h2 class="tv-chapter-title">${e(actMeta?.title || ln.actTitle)}</h2>
            ${actMeta?.subtitle ? `<p class="tv-chapter-sub">${e(actMeta.subtitle)}</p>` : ""}
          </div>
        `;
      }

      const isContinuation = Boolean(lastSpeakerId && lastSpeakerId === ln.speakerId);
      lastSpeakerId = String(ln.speakerId || "");

      const rawTag = String(ln.topicTag || "").trim();
      const showCue = Boolean(rawTag && !GENERIC_TAGS.has(rawTag) && rawTag !== lastCue);
      if (rawTag) lastCue = rawTag;

      return `
        ${chapterHead}
        <article class="tv-turn${isContinuation ? " tv-turn-cont" : ""}">
          ${renderPortraitHtml(e, {
            id: ln.speakerId,
            name: ln.speakerName,
            avatarUrl: spProf.avatarUrl,
            accent: ln.accent || spProf.accent,
            initials: spProf.initials,
          }, "sm")}
          <div class="tv-turn-body-col">
            <div class="tv-turn-header">
              <span class="tv-turn-author">${e(ln.speakerName)}</span>
              ${showCue ? `<span class="tv-turn-cue">— ${e(rawTag)}</span>` : isContinuation ? `<span class="tv-turn-cue">· продолжает мысль</span>` : ""}
            </div>
            <div class="tv-turn-prose">${formatProseHtml(e, ln.text)}</div>
            ${predObj ? `
              <div class="tv-pred-inline">
                <div style="font-size:13.5px">
                  <b>Прогноз:</b> <a href="#/match/${e(predObj.fixtureId)}" style="font-weight:600">${e(predObj.homeName)} — ${e(predObj.awayName)}</a>
                  <span class="muted"> · ${e(predObj.scenarioTitle)}</span>
                </div>
                <span class="tv-score-box">${e(predObj.predictedScore)}</span>
              </div>
            ` : ""}
          </div>
        </article>
      `;
    }).join("");

    let bodyContent = "";
    if (reportTab === "text") {
      bodyContent = `
        <div class="tv-broadsheet">
          <div class="tv-chapter-tabs">
            <button type="button" class="tv-ch-btn ${actFilter === "all" ? "on" : ""}" data-act="all">Весь выпуск</button>
            ${(ep.acts || []).map((a: any) => {
              const rawTitle = String(a.title || `Раздел ${a.actIndex + 1}`).trim();
              const shortTitle = rawTitle.length > 28 ? `${rawTitle.slice(0, 27).trimEnd()}…` : rawTitle;
              const shortLabel = `${a.actIndex + 1}. ${shortTitle}`;
              return `<button type="button" class="tv-ch-btn ${actFilter === a.actIndex ? "on" : ""}" data-act="${a.actIndex}">${e(shortLabel)}</button>`;
            }).join("")}
            ${speakerFilter ? `<button type="button" class="tv-ch-btn on" id="tv_clear_sp">Сбросить фильтр спикера ✕</button>` : ""}
          </div>

          <div>
            ${dialogueHtml || `<div class="empty">По выбранному фильтру записей пока нет.</div>`}
          </div>

          <div class="tv-broadsheet-footer">
            <button type="button" class="tv-text-btn" id="tv_back_bottom">← Назад ко всем выпускам</button>
            <div class="row" style="gap:8px">
              <button type="button" class="tv-text-btn" id="tv_jump_preds">Прогнозы экспертов →</button>
              <button type="button" class="tv-text-btn" id="tv_scroll_top">Наверх ↑</button>
            </div>
          </div>
        </div>
      `;
    } else {
      const preds: any[] = Array.isArray(ep.predictions) ? ep.predictions : [];
      const settledPrev: any[] = Array.isArray(ep.settledPrevSummary) ? ep.settledPrevSummary : [];
      const predsByFixture = new Map<string, any[]>();
      for (const p of preds) {
        const fid = String(p.fixtureId || `${p.homeName}_${p.awayName}`);
        if (!predsByFixture.has(fid)) predsByFixture.set(fid, []);
        predsByFixture.get(fid)!.push(p);
      }
      const fixtureGroups = Array.from(predsByFixture.values());
      bodyContent = `
        <div class="tv-page" style="gap:18px">
          <div class="tv-detail-card">
            <h2 class="tv-section-heading">Прогнозы экспертов на ${e(ep.upcomingRoundTitle || "следующий тур")}</h2>
            ${fixtureGroups.length ? `
              <div style="display:flex;flex-direction:column;gap:16px">
                ${fixtureGroups.map((fxPreds: any[]) => {
                  const head = fxPreds[0] || {};
                  const settledSample = fxPreds.find((x: any) => x.resultScore);
                  return `
                    <div style="padding:16px;background:var(--soft);border:1px solid var(--line);border-radius:12px">
                      <div class="row sp" style="gap:10px;margin-bottom:12px;padding-bottom:10px;border-bottom:1px solid var(--line)">
                        <div>
                          <div style="font-weight:700;font-size:15.5px"><a href="#/match/${e(head.fixtureId)}">${e(head.homeName)} — ${e(head.awayName)}</a></div>
                          <div class="small muted">${e(head.compLabel)} · ${e(head.matchDate)}${head.matchTime ? ` ${e(head.matchTime)}` : ""}</div>
                        </div>
                        ${settledSample ? `<span class="tv-score-box" style="background:var(--ink);color:#fff">Итог: ${e(settledSample.resultScore)}</span>` : `<span class="small muted">${fxPreds.length} эксперт(ов)</span>`}
                      </div>
                      <div class="tv-cards-grid">
                        ${fxPreds.map((p: any) => {
                          const prof = catalogById.get(p.expertId) || castById.get(p.expertId) || {};
                          const statusLabel =
                            p.status === "exact"
                              ? `Точный счёт +3`
                              : p.status === "outcome"
                                ? `Исход +1`
                                : p.status === "missed"
                                  ? `Мимо`
                                  : p.status === "void"
                                    ? "Отменён"
                                    : "Ожидает";
                          const statusColor =
                            p.status === "exact" ? "#15803d" : p.status === "outcome" ? "#1d4ed8" : p.status === "missed" ? "#b91c1c" : "var(--muted)";
                          return `
                            <div style="padding:12px;background:var(--panel);border:1px solid var(--line);border-radius:10px">
                              <div class="row sp" style="gap:8px;margin-bottom:8px">
                                <div class="row" style="gap:8px;align-items:center">
                                  ${renderPortraitHtml(e, {
                                    id: p.expertId,
                                    name: p.expertName,
                                    avatarUrl: prof.avatarUrl,
                                    accent: p.expertAccent || prof.accent,
                                  }, "xs")}
                                  <div>
                                    <b>${e(p.expertName)}</b>
                                    <div class="small" style="font-weight:600;color:${statusColor}">${statusLabel}</div>
                                  </div>
                                </div>
                                <span class="tv-score-box">${e(p.predictedScore)}</span>
                              </div>
                              <div style="font-weight:600;font-size:13.5px;color:var(--deep)">${e(p.scenarioTitle)}</div>
                              <p class="small muted" style="margin:4px 0 0;line-height:1.45">${e(p.scenarioText)}</p>
                            </div>
                          `;
                        }).join("")}
                      </div>
                    </div>
                  `;
                }).join("")}
              </div>
            ` : `<div class="empty">Для ближайшего тура прогнозов в этом выпуске нет.</div>`}
          </div>

          ${settledPrev.length ? `
            <div class="tv-detail-card">
              <h2 class="tv-section-heading">Проверка прошлых прогнозов</h2>
              ${settledPrev.map((s: any) => `
                <div class="row sp" style="padding:10px 0;border-bottom:1px solid var(--line);gap:10px">
                  <div>
                    <b>${e(s.expertName)}</b> · ${e(s.matchTitle)}
                    <div class="small muted" style="font-variant-numeric:tabular-nums">Прогноз: <b>${e(s.predictedScore)}</b> · Итог: <b>${e(s.resultScore)}</b></div>
                  </div>
                  <span style="font-weight:700;color:${s.status === "exact" ? "#15803d" : s.status === "outcome" ? "#1d4ed8" : "#b91c1c"}">
                    ${s.status === "exact" ? "+3 (точно)" : s.status === "outcome" ? "+1 (исход)" : "0"}
                  </span>
                </div>
              `).join("")}
            </div>
          ` : ""}
        </div>
      `;
    }

    appEl.innerHTML = `
      <div class="tv-page" style="gap:18px">
        <div class="tv-report-nav">
          <button type="button" class="tv-text-btn primary" id="tv_back_hub">← Все выпуски ТВ</button>
          <div class="row" style="gap:8px;flex-wrap:wrap">
            ${archiveMeta.filter((x) => x.id !== ep.id).map((other: any) => `
              <button type="button" class="tv-text-btn" data-open-ep="${e(other.id)}">Выпуск №${other.episodeNumber}</button>
            `).join("")}
            <button type="button" class="tv-text-btn" id="tv_zoom_poster">Афиша выпуска</button>
          </div>
        </div>

        <header class="tv-report-masthead">
          <div class="tv-report-meta">
            <b>ТВ · ${e(epBrand)}</b> · Выпуск №${ep.episodeNumber} · ${e(ep.dateLabelRu)} · ${e(roundTitle)}${ep.replicaCount ? ` · ${ep.replicaCount} реплик` : ""}
          </div>
          <h1 class="tv-report-title">${e(ep.title)}</h1>
          <p class="tv-report-lead">
            ${e(th.dedicationTitle || ep.subtitle || "")}${th.dedicationSubtitle ? ` — ${e(th.dedicationSubtitle)}` : ""}
          </p>

          <div class="tv-report-cast-strip">
            ${castList.map((ex: any) => {
              const on = speakerFilter === ex.id;
              return `
                <button type="button" class="tv-speaker-chip ${on ? "on" : ""}" data-speaker="${e(ex.id)}" title="Показать слова эксперта: ${e(ex.name)}">
                  ${renderPortraitHtml(e, ex, "xs")}
                  <div style="min-width:0">
                    <div style="font-weight:700;font-size:12.5px;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${e(ex.name)}</div>
                    <div style="font-size:11px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${e(expertRoleHint(ex))}</div>
                  </div>
                </button>
              `;
            }).join("")}
          </div>
        </header>

        <nav class="tv-report-tabs" aria-label="Разделы открытого выпуска">
          <button type="button" class="tv-rtab ${reportTab === "text" ? "on" : ""}" data-rtab="text">Текст программы</button>
          <button type="button" class="tv-rtab ${reportTab === "predictions" ? "on" : ""}" data-rtab="predictions">Прогнозы экспертов</button>
        </nav>

        ${bodyContent}
      </div>
    `;
  };

  const renderAll = () => {
    if (!appEl.isConnected) return;
    if (!openedEp) {
      renderHubView();
    } else {
      renderReportView();
    }
    bindEvents();
  };

  const bindEvents = () => {
    appEl.querySelectorAll<HTMLElement>("[data-open-ep]").forEach((el) => {
      el.onclick = () => {
        const id = el.dataset.openEp;
        if (id) openEpisodeById(id);
      };
    });

    const backHub = document.getElementById("tv_back_hub");
    if (backHub) {
      backHub.onclick = () => {
        openedEp = null;
        renderAll();
        window.scrollTo({ top: 0, behavior: "smooth" });
      };
    }

    const backBottom = document.getElementById("tv_back_bottom");
    if (backBottom) {
      backBottom.onclick = () => {
        openedEp = null;
        renderAll();
        window.scrollTo({ top: 0, behavior: "smooth" });
      };
    }

    const scrollTopBtn = document.getElementById("tv_scroll_top");
    if (scrollTopBtn) {
      scrollTopBtn.onclick = () => window.scrollTo({ top: 0, behavior: "smooth" });
    }

    const jumpPreds = document.getElementById("tv_jump_preds");
    if (jumpPreds) {
      jumpPreds.onclick = () => {
        reportTab = "predictions";
        renderAll();
        window.scrollTo({ top: 0, behavior: "smooth" });
      };
    }

    appEl.querySelectorAll<HTMLElement>("[data-rtab]").forEach((el) => {
      el.onclick = () => {
        const t = el.dataset.rtab as "text" | "predictions";
        if (t) {
          reportTab = t;
          renderAll();
        }
      };
    });

    appEl.querySelectorAll<HTMLElement>("[data-act]").forEach((el) => {
      el.onclick = () => {
        const raw = el.dataset.act || "all";
        actFilter = raw === "all" ? "all" : Number(raw);
        renderAll();
      };
    });

    appEl.querySelectorAll<HTMLElement>("[data-speaker]").forEach((el) => {
      el.onclick = () => {
        const sid = el.dataset.speaker || "";
        speakerFilter = speakerFilter === sid ? "" : sid;
        reportTab = "text";
        renderAll();
      };
    });

    const clearSp = document.getElementById("tv_clear_sp");
    if (clearSp) {
      clearSp.onclick = () => {
        speakerFilter = "";
        renderAll();
      };
    }

    const zoomBtn = document.getElementById("tv_zoom_poster");
    if (zoomBtn && openedEp) {
      zoomBtn.onclick = () => openPosterZoom(openedEp);
    }

    const toggleAdm = document.getElementById("tv_toggle_admin");
    if (toggleAdm) {
      toggleAdm.onclick = () => {
        adminOpen = !adminOpen;
        renderAll();
      };
    }

    const openAdmPanel = document.getElementById("tv_open_admin_panel");
    if (openAdmPanel) {
      openAdmPanel.onclick = () => {
        if (typeof APP.openAdminTab === "function") {
          APP.openAdminTab("tv");
        } else {
          location.hash = "#/admin";
        }
      };
    }

    const quickGen = document.getElementById("tv_quick_gen") as HTMLButtonElement | null;
    if (quickGen) {
      quickGen.onclick = async () => {
        const rk = (document.getElementById("tv_quick_round") as HTMLSelectElement | null)?.value || selectedRoundKey;
        const rawSlot = (document.getElementById("tv_quick_slot") as HTMLSelectElement | null)?.value || "midnight";
        const st: "midnight" | "daytime" | "night_forecast" =
          rawSlot === "daytime" ? "daytime" : rawSlot === "night_forecast" ? "night_forecast" : "midnight";
        const pubTg = Boolean((document.getElementById("tv_quick_tg") as HTMLInputElement | null)?.checked);
        selectedRoundKey = rk;
        selectedSlotType = st;
        genErrorMsg = "";
        quickGen.disabled = true;
        quickGen.textContent = "ИИ готовит выпуск…";
        try {
          const res = await api("/admin/tv/generate", {
            mode: "launch",
            useAi: true,
            airLive: true,
            slotType: st,
            roundKey: st === "night_forecast" ? undefined : (rk || undefined),
            publishTelegram: pubTg,
          });
          toast(res?.message || "Выпуск «ТВ» сформирован!");
          data = await api("/tv/current");
          adminOpen = false;
          renderAll();
        } catch (err: any) {
          genErrorMsg = err?.message || "Не удалось сгенерировать выпуск";
          toast(genErrorMsg, true);
          renderAll();
        }
      };
    }
  };

  renderAll();
}

async function renderAdminTvTab(ab: HTMLElement, _ov: any, _re: () => void) {
  const APP = (window as any).__RPL_APP__;
  if (!APP) return;
  const { api, e, toast } = APP;
  ensureMatchTvStyles();

  ab.innerHTML = `<div class="card">Загрузка настроек «ТВ»…</div>`;

  let data = await api("/tv/current").catch((err: any) => ({ ok: 0, error: err?.message || "Ошибка загрузки" }));
  if (!ab.isConnected) return;

  if (!data?.ok) {
    ab.innerHTML = `<div class="card"><div class="empty">${e(data?.error || "Не удалось загрузить раздел ТВ")}</div></div>`;
    return;
  }

  let genErrorMsg = "";

  const drawAdmin = () => {
    if (!ab.isConnected) return;
    const sc = data?.scheduleConfig || { secondSlotMode: "disabled", secondSlotTime: "18:00", posterLeadMinutes: 4 };
    const programsObj = data?.programs || {
      midnight: { id: "midnight", enabled: true, title: "Ночной разбор", triggerMode: "daily_time", scheduleTime: "00:01", posterLeadMinutes: 4, publishTelegram: true, aiNote: "" },
      night_forecast: { id: "night_forecast", enabled: true, title: "Ночной прогноз", triggerMode: "daily_time", scheduleTime: "23:30", posterLeadMinutes: 4, publishTelegram: true, aiNote: "" },
      daytime: { id: "daytime", enabled: sc.secondSlotMode !== "disabled", title: "Дневной разбор", triggerMode: sc.secondSlotMode || "disabled", scheduleTime: sc.secondSlotTime || "18:00", posterLeadMinutes: sc.posterLeadMinutes || 4, publishTelegram: true, aiNote: "" },
    };
    const lastDates = data?.lastProgramDates || {};
    const programMetaDefs: Array<{ id: "midnight" | "night_forecast" | "daytime"; roleDesc: string; modes: Array<{ val: string; label: string }> }> = [
      {
        id: "midnight",
        roleDesc: "Основной ночной разбор сыгранных матчей тура, судейства с Лапочкиным, таблиц и прогнозов",
        modes: [
          { val: "daily_time", label: "Ежедневно по времени МСК" },
          { val: "disabled", label: "Отключено" },
        ],
      },
      {
        id: "night_forecast",
        roleDesc: "Отдельная предматчевая программа: глубокий разбор предстоящих игр, схем, интриги и прогнозы экспертов",
        modes: [
          { val: "daily_time", label: "Ежедневно по времени МСК (если есть ближайшие матчи)" },
          { val: "disabled", label: "Отключено" },
        ],
      },
      {
        id: "daytime",
        roleDesc: "Дополнительный дневной/вечерний разбор тура (при 2 турах в день или по фиксированному времени)",
        modes: [
          { val: "auto_on_round_or_time", label: "Авто при 2 турах в день (после 1-го тура или по времени)" },
          { val: "fixed_time", label: "Ежедневно строго по указанному времени МСК" },
          { val: "disabled", label: "Отключено" },
        ],
      },
    ];
    const doubleInfo = data?.doubleRoundInfo || { isDoubleRoundDay: false };
    const expertsCatalog: any[] = Array.isArray(data?.expertsCatalog) ? data.expertsCatalog : [];
    const leaderboard: any[] = Array.isArray(data?.expertLeaderboard) ? data.expertLeaderboard : [];
    const statsById = new Map<string, any>(leaderboard.map((r: any) => [r.expertId, r]));
    const availableRounds: any[] = Array.isArray(data?.availablePlayedRounds) ? data.availablePlayedRounds : [];
    const archiveMeta: any[] = (Array.isArray(data?.archiveMeta) ? data.archiveMeta : []).slice(0, 6);
    const defaultRoundKey = availableRounds[0]?.roundKey || "";

    ab.innerHTML = `
      <div class="card" style="margin-bottom:14px">
        <div class="row sp" style="gap:10px;flex-wrap:wrap;margin-bottom:10px">
          <div>
            <h2 style="margin:0">📺 Студия «ТВ» — программы, расписание и выпуски</h2>
            <div class="small muted" style="margin-top:3px">
              Каждую программу можно настраивать отдельно: время афиши (МСК), задержку перед эфиром, автоотправку в Telegram и индивидуальную заметку к промпту ИИ.
              ${doubleInfo.isDoubleRoundDay ? `<b style="color:#b45309"> Сегодня двойной игровой день.</b>` : ""}
            </div>
          </div>
          <a class="btn sm alt" href="#/tv" style="text-decoration:none">Открыть страницу «ТВ»</a>
        </div>

        <div style="display:flex;flex-direction:column;gap:12px;margin-bottom:14px">
          ${programMetaDefs.map((pm) => {
            const cfg = programsObj[pm.id] || {};
            const ld = lastDates[pm.id] || {};
            const isOn = cfg.enabled !== false && cfg.triggerMode !== "disabled";
            return `
              <div data-prog-card="${pm.id}" style="padding:12px 14px;background:var(--soft);border:1px solid var(--line);border-radius:10px">
                <div class="row sp" style="gap:8px;flex-wrap:wrap;margin-bottom:6px">
                  <div class="row" style="gap:8px;align-items:center;flex-wrap:wrap">
                    <span class="tag sm" style="background:${isOn ? "#dcfce7" : "#f1f5f9"};color:${isOn ? "#166534" : "#475569"};border-color:${isOn ? "#bbf7d0" : "#cbd5e1"}">
                      ${isOn ? "Активна" : "Отключена"}
                    </span>
                    <b style="font-size:14.5px;color:var(--deep)">${e(cfg.title || pm.id)}</b>
                    <span class="small muted">(${pm.id === "night_forecast" ? "Предматчевый прогноз" : pm.id === "daytime" ? "Доп. слот" : "Основной эфир"})</span>
                  </div>
                  <div class="small muted">
                    ${ld.posterDate ? `Последняя афиша: <b>${e(ld.posterDate)}</b>` : "Ещё не выходила по расписанию"}
                    ${ld.airDate ? ` · Эфир: <b>${e(ld.airDate)}</b>` : ""}
                  </div>
                </div>
                <div class="small muted" style="margin-bottom:10px">${e(pm.roleDesc)}</div>

                <div class="row" style="gap:10px;flex-wrap:wrap;align-items:flex-end;margin-bottom:8px">
                  <label style="display:inline-flex;align-items:center;gap:6px;margin:0;width:auto;font-size:12.5px;padding-bottom:6px">
                    <input type="checkbox" data-prog-enabled="${pm.id}" style="width:auto" ${isOn ? "checked" : ""}> Включена
                  </label>
                  <label style="display:flex;flex-direction:column;gap:4px;margin:0;min-width:170px;flex:1;font-size:12px">
                    Название в эфире и Telegram
                    <input type="text" data-prog-title="${pm.id}" value="${e(cfg.title || "")}" maxlength="60" />
                  </label>
                  <label style="display:flex;flex-direction:column;gap:4px;margin:0;min-width:220px;flex:1;font-size:12px">
                    Режим запуска
                    <select data-prog-mode="${pm.id}">
                      ${pm.modes.map((m) => `<option value="${m.val}" ${cfg.triggerMode === m.val ? "selected" : ""}>${e(m.label)}</option>`).join("")}
                    </select>
                  </label>
                  <label style="display:flex;flex-direction:column;gap:4px;margin:0;width:120px;font-size:12px">
                    Афиша (МСК)
                    <input type="time" data-prog-time="${pm.id}" value="${e(cfg.scheduleTime || "00:01")}" />
                  </label>
                  <label style="display:flex;flex-direction:column;gap:4px;margin:0;width:120px;font-size:12px">
                    Эфир через, мин
                    <input type="number" min="1" max="30" data-prog-lead="${pm.id}" value="${Number(cfg.posterLeadMinutes || 4)}" />
                  </label>
                </div>

                <div style="margin-bottom:8px">
                  <label style="display:flex;flex-direction:column;gap:4px;margin:0;font-size:12px">
                    Пометка / добавление к промпту ИИ для программы «${e(cfg.title || pm.id)}»
                    <textarea data-prog-ainote="${pm.id}" rows="2" placeholder="Например: акцентировать внимание на молодых игроках, дерби, или задать особый тон дискуссии…">${e(cfg.aiNote || "")}</textarea>
                  </label>
                </div>

                <div class="row sp" style="gap:8px;flex-wrap:wrap;align-items:center">
                  <label style="display:inline-flex;align-items:center;gap:6px;margin:0;width:auto;font-size:12.5px">
                    <input type="checkbox" data-prog-tg="${pm.id}" style="width:auto" ${cfg.publishTelegram !== false ? "checked" : ""}> Публиковать афишу и эфир в Telegram «ТВ»
                  </label>
                  <div class="row" style="gap:6px;flex-wrap:wrap">
                    <button type="button" class="btn sm" data-save-tv-prog="${pm.id}">💾 Сохранить</button>
                    <button type="button" class="btn sm alt" data-reset-tv-prog="${pm.id}">↺ По умолчанию</button>
                    <button type="button" class="btn sm red" data-run-tv-prog="${pm.id}">▶ Выпустить сейчас</button>
                  </div>
                </div>
              </div>
            `;
          }).join("")}
        </div>

        <div style="padding:12px 14px;background:var(--soft);border:1px solid var(--line);border-radius:10px">
          <div style="font-weight:700;font-size:13.5px;color:var(--deep);margin-bottom:8px">Быстрая ручная генерация выпуска (ИИ)</div>
          <div class="row" style="gap:8px;flex-wrap:wrap;align-items:center">
            <select id="adm_tv_round" style="width:auto;min-width:240px">
              ${availableRounds.length
                ? availableRounds.map((r: any) => `<option value="${e(r.roundKey)}" ${r.roundKey === defaultRoundKey ? "selected" : ""}>${e(r.displayTitle)} (${r.playedCount}/${r.totalInRound} матчей)</option>`).join("")
                : `<option value="">Нет сыгранных туров</option>`}
            </select>
            <select id="adm_tv_slot" style="width:auto">
              <option value="midnight">${e(programsObj.midnight?.title || "Ночной разбор")}</option>
              <option value="night_forecast">${e(programsObj.night_forecast?.title || "Ночной прогноз")} (предматчевые прогнозы)</option>
              <option value="daytime" ${doubleInfo.isDoubleRoundDay ? "selected" : ""}>${e(programsObj.daytime?.title || "Дневной разбор")}</option>
            </select>
            <label style="display:inline-flex;align-items:center;gap:6px;margin:0;width:auto;font-size:12.5px">
              <input type="checkbox" id="adm_tv_tg" style="width:auto" checked> Отправить в Telegram «ТВ»
            </label>
            <button type="button" class="btn sm red" id="adm_tv_gen">Сгенерировать выпуск</button>
          </div>
          ${genErrorMsg ? `<div class="small" style="color:#b91c1c;margin-top:8px">${e(genErrorMsg)}</div>` : ""}
        </div>

        ${archiveMeta.length ? `
          <div style="margin-top:14px">
            <div style="font-weight:700;font-size:13.5px;color:var(--deep);margin-bottom:8px">Последние сохранённые выпуски (макс. 6)</div>
            ${archiveMeta.map((ep: any) => `
              <div class="row sp" style="padding:8px 0;border-bottom:1px solid var(--line);gap:10px">
                <div>
                  <b>Выпуск №${ep.episodeNumber}</b> · ${e(ep.dateLabelRu)} · ${e(slotDisplayLabel(ep))}
                  ${ep.focusedRoundTitle ? ` · <b>${e(ep.focusedRoundTitle)}</b>` : ""}
                  <div class="small muted">${e(ep.dedicationTitle || "")}${Array.isArray(ep.castNames) && ep.castNames.length ? ` · В студии: ${e(ep.castNames.join(", "))}` : ""}</div>
                </div>
                <a class="btn sm alt" href="#/tv" style="text-decoration:none;white-space:nowrap">К выпускам</a>
              </div>
            `).join("")}
          </div>
        ` : ""}
      </div>

      <div class="card">
        <h3 style="margin:0 0 6px">Состав экспертов «ТВ» и портреты</h3>
        <div class="small muted" style="margin-bottom:12px">
          Основная четвёрка участвует в каждом выпуске, Евгений Ловчев или Александр Бубнов выбираются случайно, а Сергей Лапочкин включается на разбор судейских эпизодов. Портреты (фото, манера речи, характер и стиль прогнозов) видны только администратору и учитываются при генерации выпусков.
        </div>
        <div class="tv-admin-grid">
          ${expertsCatalog.map((ex: any) => {
            const st = statsById.get(ex.id);
            const poolLabel =
              ex.poolKind === "referee"
                ? "Включение: судейский разбор (экс-арбитр ФИФА)"
                : ex.poolKind === "veteran_random"
                  ? "Случайный выбор в выпуск (Ловчев или Бубнов)"
                  : "Постоянный участник студии";
            return `
              <div class="tv-admin-expert-card">
                ${renderPortraitHtml(e, ex, "lg")}
                <div style="min-width:0;flex:1">
                  <div class="row" style="gap:6px;align-items:center;flex-wrap:wrap">
                    <div style="font-weight:700;font-size:14.5px;color:var(--deep)">${e(ex.name)}</div>
                    ${ex._customized ? `<span class="tag sm" style="background:#fef3c7;color:#92400e;border-color:#fde68a">Изм.</span>` : ""}
                  </div>
                  <div class="small" style="color:${e(ex.accent || "var(--green)")};font-weight:600;margin-top:2px">${e(ex.roleTitle || poolLabel)}</div>
                  ${ex.specialty ? `<div class="small" style="margin-top:4px;color:var(--ink)"><b>Специализация:</b> ${e(ex.specialty)}</div>` : ""}
                  <div class="small muted" style="margin-top:4px;line-height:1.45">${e(ex.speechStyle || ex.bio || "")}</div>
                  ${ex.forecastStyle ? `<div class="small muted" style="margin-top:4px"><b>Прогнозы:</b> ${e(ex.forecastStyle)}</div>` : ""}
                  ${st ? `<div class="small" style="margin-top:6px;font-weight:600;color:var(--ink)">Прогнозы: ${st.totalPredictions} · Очки: ${st.points} (${st.accuracyPct}%)</div>` : ""}
                  <div style="margin-top:8px">
                    <button type="button" class="btn sm alt" data-edit-tv-expert="${e(ex.id)}">✏️ Править портрет</button>
                  </div>
                </div>
              </div>
            `;
          }).join("")}
        </div>
      </div>
    `;

    const openEditExpertModal = (ex: any) => {
      if (!ex) return;
      document.getElementById("tv_expert_edit_modal")?.remove();
      const overlay = document.createElement("div");
      overlay.id = "tv_expert_edit_modal";
      overlay.className = "tv-expert-modal-bg";
      let pendingDataUrl = "";

      const renderPreview = (overrideUrl?: string) => {
        const box = overlay.querySelector("#tv_ex_preview");
        if (!box) return;
        const clearChk = (overlay.querySelector("#tv_ex_clear") as HTMLInputElement | null)?.checked;
        const urlVal = clearChk
          ? ""
          : overrideUrl !== undefined
            ? overrideUrl
            : pendingDataUrl || (overlay.querySelector("#tv_ex_avatar") as HTMLInputElement | null)?.value.trim() || "";
        const nmVal = (overlay.querySelector("#tv_ex_name") as HTMLInputElement | null)?.value.trim() || ex.name;
        const iniVal = (overlay.querySelector("#tv_ex_initials") as HTMLInputElement | null)?.value.trim() || ex.initials;
        const accVal = (overlay.querySelector("#tv_ex_accent") as HTMLInputElement | null)?.value.trim() || ex.accent;
        box.innerHTML = renderPortraitHtml(e, {
          id: ex.id,
          name: nmVal,
          avatarUrl: urlVal,
          accent: accVal,
          initials: iniVal,
        }, "lg");
      };

      overlay.innerHTML = `
        <div class="tv-expert-modal">
          <div class="row sp" style="gap:10px;margin-bottom:12px;align-items:center">
            <h3 style="margin:0">✏️ Портрет эксперта «ТВ» — ${e(ex.name)}</h3>
            <button type="button" class="btn alt sm" id="tv_ex_close_x">✕</button>
          </div>

          <div class="row" style="gap:14px;align-items:center;padding:10px 12px;background:var(--soft);border:1px solid var(--line);border-radius:10px;margin-bottom:12px;flex-wrap:wrap">
            <div id="tv_ex_preview">${renderPortraitHtml(e, ex, "lg")}</div>
            <div style="flex:1;min-width:220px;display:flex;flex-direction:column;gap:6px">
              <div class="tv-form-field">
                <label for="tv_ex_avatar">Фото (URL или путь)</label>
                <input id="tv_ex_avatar" value="${e(ex.avatarUrl || "")}" placeholder="/assets/... или https://..." />
              </div>
              <div class="row" style="gap:10px;flex-wrap:wrap;align-items:center">
                <label class="btn sm alt" style="margin:0;cursor:pointer">
                  📁 Загрузить файл
                  <input type="file" id="tv_ex_file" accept="image/png,image/jpeg,image/webp" style="display:none" />
                </label>
                <label style="display:inline-flex;align-items:center;gap:6px;margin:0;font-size:12.5px;width:auto;cursor:pointer">
                  <input type="checkbox" id="tv_ex_clear" style="width:auto" ${!ex.avatarUrl ? "checked" : ""} /> Убрать фото (инициалы)
                </label>
              </div>
              <div id="tv_ex_file_note" class="small muted"></div>
            </div>
          </div>

          <div class="tv-form-grid">
            <div class="tv-form-field">
              <label for="tv_ex_name">Полное имя</label>
              <input id="tv_ex_name" value="${e(ex.name || "")}" />
            </div>
            <div class="tv-form-field">
              <label for="tv_ex_short">Короткое имя</label>
              <input id="tv_ex_short" value="${e(ex.shortName || "")}" />
            </div>
            <div class="tv-form-field">
              <label for="tv_ex_role">Роль в студии</label>
              <input id="tv_ex_role" value="${e(ex.roleTitle || "")}" />
            </div>
            <div class="tv-form-field">
              <label for="tv_ex_badge">Бейдж</label>
              <input id="tv_ex_badge" value="${e(ex.badge || "")}" />
            </div>
            <div class="tv-form-field">
              <label for="tv_ex_initials">Инициалы (при отсутствии фото)</label>
              <input id="tv_ex_initials" value="${e(ex.initials || "")}" maxlength="3" />
            </div>
            <div class="tv-form-field">
              <label for="tv_ex_accent">Цвет акцента</label>
              <input id="tv_ex_accent" type="color" value="${e(ex.accent || "#1b5c3f")}" style="height:36px;padding:2px" />
            </div>
            <div class="tv-form-field full">
              <label for="tv_ex_spec">Специализация (для эфиров и ИИ)</label>
              <input id="tv_ex_spec" value="${e(ex.specialty || "")}" />
            </div>
            <div class="tv-form-field full">
              <label for="tv_ex_speech">Текстовый портрет (манера речи и характер)</label>
              <textarea id="tv_ex_speech" rows="3">${e(ex.speechStyle || "")}</textarea>
            </div>
            <div class="tv-form-field full">
              <label for="tv_ex_forecast">Стиль прогнозов</label>
              <textarea id="tv_ex_forecast" rows="2">${e(ex.forecastStyle || "")}</textarea>
            </div>
            <div class="tv-form-field full">
              <label for="tv_ex_bio">Краткое описание (био)</label>
              <textarea id="tv_ex_bio" rows="2">${e(ex.bio || "")}</textarea>
            </div>
          </div>

          <div class="row sp" style="margin-top:14px;gap:8px;flex-wrap:wrap">
            <button type="button" class="btn alt sm" id="tv_ex_reset" ${!ex._customized ? "disabled" : ""}>↩ Сбросить по умолчанию</button>
            <div class="row" style="gap:8px">
              <button type="button" class="btn alt" id="tv_ex_cancel">Отмена</button>
              <button type="button" class="btn" id="tv_ex_save">💾 Сохранить портрет</button>
            </div>
          </div>
        </div>
      `;

      document.body.appendChild(overlay);
      const closeModal = () => overlay.remove();

      overlay.querySelector("#tv_ex_close_x")?.addEventListener("click", closeModal);
      overlay.querySelector("#tv_ex_cancel")?.addEventListener("click", closeModal);
      overlay.addEventListener("mousedown", (ev) => {
        if (ev.target === overlay) closeModal();
      });

      const avatarInp = overlay.querySelector("#tv_ex_avatar") as HTMLInputElement | null;
      const clearInp = overlay.querySelector("#tv_ex_clear") as HTMLInputElement | null;
      const fileInp = overlay.querySelector("#tv_ex_file") as HTMLInputElement | null;
      const fileNote = overlay.querySelector("#tv_ex_file_note");

      avatarInp?.addEventListener("input", () => {
        pendingDataUrl = "";
        if (fileNote) fileNote.textContent = "";
        if (avatarInp.value.trim() && clearInp) clearInp.checked = false;
        renderPreview();
      });
      clearInp?.addEventListener("change", () => {
        if (clearInp.checked) {
          pendingDataUrl = "";
          if (fileNote) fileNote.textContent = "";
        }
        renderPreview();
      });
      overlay.querySelector("#tv_ex_name")?.addEventListener("input", () => renderPreview());
      overlay.querySelector("#tv_ex_initials")?.addEventListener("input", () => renderPreview());
      overlay.querySelector("#tv_ex_accent")?.addEventListener("input", () => renderPreview());

      fileInp?.addEventListener("change", () => {
        const f = fileInp.files?.[0];
        if (!f) return;
        if (f.size > 2.4 * 1024 * 1024) {
          toast("Файл слишком большой (максимум 2.4 МБ)", true);
          fileInp.value = "";
          return;
        }
        const reader = new FileReader();
        reader.onload = () => {
          const res = typeof reader.result === "string" ? reader.result : "";
          if (!/^data:image\/(png|jpeg|jpg|webp);base64,/i.test(res)) {
            toast("Допустимы только PNG, JPG или WEBP", true);
            return;
          }
          pendingDataUrl = res;
          if (clearInp) clearInp.checked = false;
          if (fileNote) fileNote.textContent = `Выбран файл: ${f.name}`;
          renderPreview(res);
        };
        reader.readAsDataURL(f);
      });

      const saveExpertBtn = overlay.querySelector("#tv_ex_save") as HTMLButtonElement | null;
      saveExpertBtn?.addEventListener("click", async () => {
        const name = (overlay.querySelector("#tv_ex_name") as HTMLInputElement | null)?.value.trim() || "";
        const shortName = (overlay.querySelector("#tv_ex_short") as HTMLInputElement | null)?.value.trim() || "";
        if (!name || !shortName) {
          toast("Укажите имя и короткое имя эксперта", true);
          return;
        }
        const clearAvatar = Boolean(clearInp?.checked);
        const payload: any = {
          id: ex.id,
          name,
          shortName,
          roleTitle: (overlay.querySelector("#tv_ex_role") as HTMLInputElement | null)?.value.trim() || "",
          badge: (overlay.querySelector("#tv_ex_badge") as HTMLInputElement | null)?.value.trim() || "",
          initials: (overlay.querySelector("#tv_ex_initials") as HTMLInputElement | null)?.value.trim() || "",
          accent: (overlay.querySelector("#tv_ex_accent") as HTMLInputElement | null)?.value.trim() || "#1b5c3f",
          specialty: (overlay.querySelector("#tv_ex_spec") as HTMLInputElement | null)?.value.trim() || "",
          speechStyle: (overlay.querySelector("#tv_ex_speech") as HTMLTextAreaElement | null)?.value.trim() || "",
          forecastStyle: (overlay.querySelector("#tv_ex_forecast") as HTMLTextAreaElement | null)?.value.trim() || "",
          bio: (overlay.querySelector("#tv_ex_bio") as HTMLTextAreaElement | null)?.value.trim() || "",
          clearAvatar,
        };
        if (!clearAvatar) {
          if (pendingDataUrl) payload.avatarDataUrl = pendingDataUrl;
          else payload.avatarUrl = avatarInp?.value.trim() || "";
        }
        saveExpertBtn.disabled = true;
        try {
          const res = await api("/admin/tv/expert", payload);
          toast(res?.message || "Портрет эксперта сохранён");
          closeModal();
          data = await api("/tv/current");
          drawAdmin();
        } catch (err: any) {
          toast(err?.message || "Ошибка сохранения портрета", true);
          saveExpertBtn.disabled = false;
        }
      });

      const resetExpertBtn = overlay.querySelector("#tv_ex_reset") as HTMLButtonElement | null;
      resetExpertBtn?.addEventListener("click", async () => {
        resetExpertBtn.disabled = true;
        try {
          const res = await api("/admin/tv/expert", { id: ex.id, reset: true });
          toast(res?.message || "Портрет сброшен");
          closeModal();
          data = await api("/tv/current");
          drawAdmin();
        } catch (err: any) {
          toast(err?.message || "Ошибка сброса", true);
          resetExpertBtn.disabled = false;
        }
      });
    };

    ab.querySelectorAll<HTMLElement>("[data-edit-tv-expert]").forEach((btn) => {
      btn.onclick = () => {
        const id = btn.dataset.editTvExpert || "";
        const ex = expertsCatalog.find((x: any) => x.id === id);
        if (ex) openEditExpertModal(ex);
      };
    });

    ab.querySelectorAll<HTMLButtonElement>("[data-save-tv-prog]").forEach((btn) => {
      btn.onclick = async () => {
        const pid = btn.dataset.saveTvProg as "midnight" | "daytime" | "night_forecast";
        const enEl = ab.querySelector<HTMLInputElement>(`[data-prog-enabled="${pid}"]`);
        const titleEl = ab.querySelector<HTMLInputElement>(`[data-prog-title="${pid}"]`);
        const modeEl = ab.querySelector<HTMLSelectElement>(`[data-prog-mode="${pid}"]`);
        const timeEl = ab.querySelector<HTMLInputElement>(`[data-prog-time="${pid}"]`);
        const leadEl = ab.querySelector<HTMLInputElement>(`[data-prog-lead="${pid}"]`);
        const tgEl = ab.querySelector<HTMLInputElement>(`[data-prog-tg="${pid}"]`);
        const noteEl = ab.querySelector<HTMLTextAreaElement>(`[data-prog-ainote="${pid}"]`);
        btn.disabled = true;
        try {
          const res = await api("/admin/tv/programs", {
            id: pid,
            enabled: Boolean(enEl?.checked),
            title: titleEl?.value.trim() || "",
            triggerMode: modeEl?.value || undefined,
            scheduleTime: timeEl?.value || undefined,
            posterLeadMinutes: Number(leadEl?.value || 4),
            publishTelegram: Boolean(tgEl?.checked),
            aiNote: noteEl?.value || "",
          });
          toast(res?.message || "Настройки программы сохранены!");
          data = await api("/tv/current");
          drawAdmin();
        } catch (err: any) {
          toast(err?.message || "Ошибка сохранения настроек программы", true);
          btn.disabled = false;
        }
      };
    });

    ab.querySelectorAll<HTMLButtonElement>("[data-reset-tv-prog]").forEach((btn) => {
      btn.onclick = async () => {
        const pid = btn.dataset.resetTvProg as "midnight" | "daytime" | "night_forecast";
        btn.disabled = true;
        try {
          const res = await api("/admin/tv/programs", { id: pid, reset: true });
          toast(res?.message || "Настройки сброшены по умолчанию");
          data = await api("/tv/current");
          drawAdmin();
        } catch (err: any) {
          toast(err?.message || "Ошибка сброса", true);
          btn.disabled = false;
        }
      };
    });

    ab.querySelectorAll<HTMLButtonElement>("[data-run-tv-prog]").forEach((btn) => {
      btn.onclick = async () => {
        const pid = btn.dataset.runTvProg as "midnight" | "daytime" | "night_forecast";
        const rk = (document.getElementById("adm_tv_round") as HTMLSelectElement | null)?.value || "";
        const timeEl = ab.querySelector<HTMLInputElement>(`[data-prog-time="${pid}"]`);
        const tgEl = ab.querySelector<HTMLInputElement>(`[data-prog-tg="${pid}"]`);
        btn.disabled = true;
        btn.textContent = "ИИ готовит…";
        genErrorMsg = "";
        try {
          const res = await api("/admin/tv/generate", {
            mode: "launch",
            useAi: true,
            airLive: true,
            slotType: pid,
            posterTime: timeEl?.value || undefined,
            roundKey: pid === "night_forecast" ? undefined : (rk || undefined),
            publishTelegram: tgEl ? Boolean(tgEl.checked) : true,
          });
          toast(res?.message || "Выпуск программы сформирован!");
          data = await api("/tv/current");
          drawAdmin();
        } catch (err: any) {
          genErrorMsg = err?.message || "Ошибка генерации выпуска";
          toast(genErrorMsg, true);
          drawAdmin();
        }
      };
    });

    const genBtn = document.getElementById("adm_tv_gen") as HTMLButtonElement | null;
    if (genBtn) {
      genBtn.onclick = async () => {
        const rk = (document.getElementById("adm_tv_round") as HTMLSelectElement | null)?.value || "";
        const rawSlot = (document.getElementById("adm_tv_slot") as HTMLSelectElement | null)?.value || "midnight";
        const st = (rawSlot === "daytime" ? "daytime" : rawSlot === "night_forecast" ? "night_forecast" : "midnight") as "midnight" | "daytime" | "night_forecast";
        const pubTg = Boolean((document.getElementById("adm_tv_tg") as HTMLInputElement | null)?.checked);
        const slotTimeVal = ab.querySelector<HTMLInputElement>(`[data-prog-time="${st}"]`)?.value;
        genErrorMsg = "";
        genBtn.disabled = true;
        genBtn.textContent = "ИИ генерирует…";
        try {
          const res = await api("/admin/tv/generate", {
            mode: "launch",
            useAi: true,
            airLive: true,
            slotType: st,
            posterTime: st === "daytime" || st === "night_forecast" ? (slotTimeVal || undefined) : undefined,
            roundKey: st === "night_forecast" ? undefined : (rk || undefined),
            publishTelegram: pubTg,
          });
          toast(res?.message || "Новый выпуск «ТВ» сформирован!");
          data = await api("/tv/current");
          drawAdmin();
        } catch (err: any) {
          genErrorMsg = err?.message || "Ошибка генерации выпуска";
          toast(genErrorMsg, true);
          drawAdmin();
        }
      };
    }
  };

  drawAdmin();
}

window.__RPL_MATCHTV__ = { renderMatchTvPage, renderAdminTvTab };
export { renderMatchTvPage, renderAdminTvTab };
