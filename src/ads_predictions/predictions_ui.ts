import { B, ensureExtStyles, fmtCoins, fmtCountdown, fmtShortCooldown, getTgUserMeta } from './styles_and_auth.ts';
import { runAdsgramBlock, runLinkniFlow, runMgramBlock, startMgramCooldownTick } from './ad_providers_client.ts';

// ─── Predictions Page (#/predictions) ─────────────────────────────────────────
let PRED_SUBTAB: 'matches' | 'leagues' | 'history' = 'matches';
let SELECTED_STAKE = 1;
let PRED_COMP_FILTER = 'all';
let PRED_SEARCH = '';
let COUPON_EXPANDED = true;
const OPEN_MARKETS_FIXTURES = new Set<string>();
const FIXTURE_ACTIVE_GROUP = new Map<string, string>();
let CACHED_PRED_DATA: any = null;
let CACHED_PRED_AT = 0;
let PRED_FETCH_SEQ = 0;

interface CouponItem {
  key: string;
  fixtureId: string;
  matchLabel: string;
  market: string;
  marketTitle: string;
  pick: string;
  label: string;
  odd: number;
  stake: number;
  exactHome?: number;
  exactAway?: number;
}
let COUPON_ITEMS: CouponItem[] = [];

function isFixtureBetLocked(f: any, nowMs = Date.now()): boolean {
  const closeAt = Number(f?.betCloseAt || 0);
  return closeAt > 0 && nowMs >= closeAt;
}

export async function renderPredictionsPage(app: HTMLElement, opts?: { forceReload?: boolean; silent?: boolean }) {
  ensureExtStyles();
  const { api, e } = B();
  const seq = ++PRED_FETCH_SEQ;

  if (CACHED_PRED_DATA && !opts?.forceReload) {
    renderPredictionsContent(app, CACHED_PRED_DATA);
    if (Date.now() - CACHED_PRED_AT > 15_000) {
      api('/predictions').then((fresh) => {
        if (seq !== PRED_FETCH_SEQ || !document.body.contains(app)) return;
        CACHED_PRED_DATA = fresh;
        CACHED_PRED_AT = Date.now();
        if (PRED_SUBTAB !== 'matches' || !COUPON_ITEMS.length) {
          renderPredictionsContent(app, fresh);
        }
      }).catch(() => {});
    }
    return;
  }

  if (!CACHED_PRED_DATA && !opts?.silent) {
    app.innerHTML = '<div class="panel">Загрузка линии прогнозов…</div>';
  }
  try {
    const fresh = await api('/predictions');
    if (seq !== PRED_FETCH_SEQ) return;
    CACHED_PRED_DATA = fresh;
    CACHED_PRED_AT = Date.now();
    renderPredictionsContent(app, fresh);
  } catch (err: any) {
    if (seq !== PRED_FETCH_SEQ) return;
    if (!CACHED_PRED_DATA) {
      app.innerHTML = `<div class="panel warn">${e(err?.message || 'Ошибка загрузки прогнозов')}</div>`;
    }
  }
}

function renderPredictionsContent(app: HTMLElement, data: any) {
  ensureExtStyles();
  const { api, e, toast } = B();

  const wallet = data.wallet;
  const prof = data.profile || {};
  const tgMeta = getTgUserMeta();
  const viewerName = tgMeta.name || prof.displayName || '';
  const viewerPhoto = tgMeta.photo || prof.photoUrl || '';

  // Map fixtureId -> list of placed predictions, and placed key set for O(1) lookup
  const myPredsByFixture = new Map<string, any[]>();
  const placedByKey = new Map<string, any>();
  for (const p of data.myPredictions || []) {
    if (!myPredsByFixture.has(p.fixtureId)) myPredsByFixture.set(p.fixtureId, []);
    myPredsByFixture.get(p.fixtureId)!.push(p);
    const mk = p.market || 'outcome';
    const key = mk === 'exact_score'
      ? `${p.fixtureId}|${mk}|${p.exactHome}:${p.exactAway}`
      : `${p.fixtureId}|${mk}|${p.pick}`;
    placedByKey.set(key, p);
  }

  // Prune coupon items for fixtures no longer open, locked (<=2 min to kickoff), or already placed
  const nowRender = Date.now();
  const openFixSet = new Set<string>(
    (data.fixtures || []).filter((f: any) => !isFixtureBetLocked(f, nowRender)).map((f: any) => f.id)
  );
  COUPON_ITEMS = COUPON_ITEMS.filter((it) => openFixSet.has(it.fixtureId) && !placedByKey.has(it.key));

  const couponKeySet = new Set<string>(COUPON_ITEMS.map((it) => it.key));

  const renderOddBtn = (
    fid: string,
    matchLabel: string,
    marketId: string,
    marketTitle: string,
    shortLbl: string,
    odd: number,
    pick: string,
    fullLabel: string,
    isBetClosed = false
  ) => {
    const itemKey = `${fid}|${marketId}|${pick}`;
    const placed = placedByKey.get(itemKey);
    const inCoupon = couponKeySet.has(itemKey);
    const isDisabled = !!placed || isBetClosed;
    const titleAttr = placed
      ? 'title="Ставка уже принята"'
      : isBetClosed
        ? 'title="Приём ставок завершается за 2 минуты до матча"'
        : '';
    return `
      <button type="button"
        class="pred-odd-btn ${placed ? 'betted' : inCoupon ? 'on' : ''}"
        ${isDisabled ? `disabled ${titleAttr}` : ''}
        data-sel-bet="${e(fid)}"
        data-match-label="${e(matchLabel)}"
        data-market="${e(marketId)}"
        data-market-title="${e(marketTitle)}"
        data-pick="${e(pick)}"
        data-label="${e(fullLabel)}"
        data-odd="${odd}">
        <span class="pred-odd-k">${placed ? `✓ ${fmtCoins(placed.stake)}м · ` : ''}${e(shortLbl)}</span>
        <span class="pred-odd-v">${Number(odd).toFixed(2)}</span>
      </button>`;
  };

  const renderMarketBlock = (f: any, m: any, matchLabel: string, isBetClosed = false) => {
    if (!m || !Array.isArray(m.options) || !m.options.length) return '';
    const colsClass = m.options.length === 2
      ? 'pred-line-2'
      : (m.id === 'combo_w_total' || m.id === 'combo_w_btts' || m.id === 'ht_ft')
        ? 'pred-line-4'
        : 'pred-line-3';
    return `
      <div>
        <div class="pred-sec-lbl">
          <span>${e(m.title)}</span>
          <span style="font-weight:400;font-size:11px;color:#7a9183">${e(m.subtitle || '')}</span>
        </div>
        <div class="${colsClass}">
          ${m.options.map((o: any) =>
            renderOddBtn(f.id, matchLabel, m.id, m.title, o.shortLabel, o.odd, o.pick, o.label, isBetClosed)
          ).join('')}
        </div>
      </div>`;
  };

  const renderMatchesTab = () => {
    const allFx: any[] = data.fixtures || [];
    if (!allFx.length) {
      return '<div class="panel"><div class="empty">На данный момент нет открытых матчей для прогноза. Как только появятся новые туры РПЛ, Кубка или товарищеские матчи — они появятся здесь.</div></div>';
    }

    const q = PRED_SEARCH.trim().toLowerCase();
    const filtered = allFx.filter((f) => {
      if (PRED_COMP_FILTER !== 'all' && f.comp !== PRED_COMP_FILTER) return false;
      if (q) {
        const txt = `${f.homeName} ${f.awayName} ${f.label} ${f.compName}`.toLowerCase();
        if (!txt.includes(q)) return false;
      }
      return true;
    });

    const compCounts: Record<string, number> = { all: allFx.length };
    for (const f of allFx) compCounts[f.comp] = (compCounts[f.comp] || 0) + 1;
    const compPills = [
      { id: 'all', name: 'Все' },
      { id: 'rpl', name: 'РПЛ' },
      { id: 'cup', name: 'Кубок' },
      { id: 'supercup', name: 'Суперкубок' },
      { id: 'friendly_match', name: 'Товарищ.' },
    ].filter((cp) => cp.id === 'all' || (compCounts[cp.id] || 0) > 0);

    return `
      <div class="pred-filter-row">
        <div class="pred-comp-pills">
          ${compPills.map((cp) => `
            <button type="button" class="pred-comp-pill ${PRED_COMP_FILTER === cp.id ? 'on' : ''}" data-pred-comp="${e(cp.id)}">${e(cp.name)} (${compCounts[cp.id] || 0})</button>
          `).join('')}
        </div>
        <input id="pred_search_inp" class="pred-search-input" type="search" placeholder="Поиск команды…" value="${e(PRED_SEARCH)}">
      </div>

      ${!filtered.length
        ? '<div class="panel"><div class="empty">По выбранному фильтру матчей не найдено.</div></div>'
        : `<div class="pred-grid" style="${COUPON_ITEMS.length ? 'padding-bottom:130px' : ''}">
        ${filtered.map((f: any) => {
          const matchLabel = `${f.homeName} — ${f.awayName}`;
          const placedList = myPredsByFixture.get(f.id) || [];
          const fxMarkets: any[] = Array.isArray(f.markets) && f.markets.length ? f.markets : (data.markets || []);
          const byId = new Map<string, any>(fxMarkets.map((m) => [m.id, m]));

          const mOutcome = byId.get('outcome');
          const mDouble = byId.get('double_chance');
          const mHcp0 = byId.get('hcp_0');
          const mTotal25 = byId.get('total_goals');
          const mBtts = byId.get('btts');

          const quickScores: Array<{ h: number; a: number; score: string; odd: number }> = f.quickScores || [];
          const isExtraOpen = OPEN_MARKETS_FIXTURES.has(f.id);
          const activeGroup = FIXTURE_ACTIVE_GROUP.get(f.id) || 'main';
          const probs = f.probs || { p1: 36, pX: 28, p2: 36 };
          const totalOutcomesCount = fxMarkets.reduce((s, m) => s + (m.id === 'exact_score' || m.id === 'specials' ? 0 : (m.options?.length || 0)), 0) + quickScores.length;

          const groupTabs = [
            { id: 'main', label: 'Форы и Тоталы' },
            { id: 'goals', label: 'ИТ и Комбо' },
            { id: 'halves', label: 'Таймы' },
            { id: 'stats', label: 'Статистика и События' },
            { id: 'exact', label: 'Точный счёт' },
          ];

          const groupMarkets = fxMarkets.filter((m) =>
            m.group === activeGroup &&
            m.id !== 'exact_score' &&
            m.id !== 'specials' &&
            !(activeGroup === 'main' && (m.id === 'outcome' || m.id === 'double_chance' || m.id === 'total_goals' || m.id === 'btts'))
          );

          const customH = Math.max(0, Math.min(15, Number((document.getElementById(`es_h_${f.id}`) as HTMLInputElement)?.value ?? 1)));
          const customA = Math.max(0, Math.min(15, Number((document.getElementById(`es_a_${f.id}`) as HTMLInputElement)?.value ?? 1)));
          const customOdd = f.exactMatrix?.[customH]?.[customA] ?? Math.min(3.0, Math.round((1.5 + Math.min(1.5, Math.max(0, customH + customA - 4) * 0.18)) * 100) / 100);
          const betCloseAt = Number(f.betCloseAt || 0);
          const nowFx = Date.now();
          const isBetClosed = betCloseAt > 0 && nowFx >= betCloseAt;
          const remCloseMs = betCloseAt > nowFx ? betCloseAt - nowFx : 0;
          const closeBadgeHtml = isBetClosed
            ? '<span style="color:#b91c1c;font-weight:700">Приём закрыт (за 2 мин)</span>'
            : (remCloseMs > 0 && remCloseMs <= 60 * 60 * 1000)
              ? `<span style="color:#b45309;font-weight:600" data-fx-lock="${betCloseAt}">⏳ Приём ещё ${fmtShortCooldown(remCloseMs)}</span>`
              : `<span>${e(f.date)} · ${e(f.time)}</span>`;

          const isMot = !!f.isMatchOfTheTour;
          return `
          <div class="pred-card${isMot ? ' pred-card-mot' : ''}" data-fx-card="${e(f.id)}" style="${isBetClosed ? 'opacity:0.72' : ''}">
            ${isMot ? `
              <div class="pred-mot-bar">
                <span>⭐ МАТЧ ТУРА${f.matchOfTheTourReason ? ` · ${e(f.matchOfTheTourReason)}` : ''}</span>
                <span>+2 бонус-очка за заход</span>
              </div>
            ` : ''}
            <div class="pred-card-head">
              <span><b>${e(f.compName)}</b> · ${e(f.label)}</span>
              ${closeBadgeHtml}
            </div>

            <div class="pred-teams">
              <div class="pred-team">
                ${f.homeLogo ? `<img src="${e(f.homeLogo)}" alt="" class="pred-team-logo">` : ''}
                <span class="pred-team-name">${e(f.homeName)}</span>
              </div>
              <span class="pred-vs">vs</span>
              <div class="pred-team away">
                <span class="pred-team-name">${e(f.awayName)}</span>
                ${f.awayLogo ? `<img src="${e(f.awayLogo)}" alt="" class="pred-team-logo">` : ''}
              </div>
            </div>

            <div class="pred-prob-wrap">
              <div class="pred-prob-bar" title="Оценка шансов линии">
                <div class="pred-prob-1" style="width:${probs.p1}%"></div>
                <div class="pred-prob-x" style="width:${probs.pX}%"></div>
                <div class="pred-prob-2" style="width:${probs.p2}%"></div>
              </div>
              <div class="pred-prob-meta">
                <span>Шансы: П1 ${Math.round(probs.p1)}% · Х ${Math.round(probs.pX)}% · П2 ${Math.round(probs.p2)}%</span>
                <span>xG: ${Number(f.expectedGoals?.home || 1.2).toFixed(2)} – ${Number(f.expectedGoals?.away || 1.1).toFixed(2)}${f.refereeName ? ` · Судья: ${e(f.refereeName)}` : ''}</span>
              </div>
            </div>

            ${mOutcome ? `
              <div>
                <div class="pred-sec-lbl"><span>Основной исход (1 Х 2)</span></div>
                <div class="pred-line-3">
                  ${mOutcome.options.map((o: any) =>
                    renderOddBtn(f.id, matchLabel, 'outcome', 'Исход матча', o.shortLabel, o.odd, o.pick, o.label, isBetClosed)
                  ).join('')}
                </div>
              </div>` : ''}

            ${mDouble ? `
              <div>
                <div class="pred-sec-lbl"><span>Двойной шанс</span></div>
                <div class="pred-line-3">
                  ${mDouble.options.map((o: any) =>
                    renderOddBtn(f.id, matchLabel, 'double_chance', 'Двойной шанс', o.shortLabel, o.odd, o.pick, o.label, isBetClosed)
                  ).join('')}
                </div>
              </div>` : ''}

            <div class="pred-quick-split">
              ${mTotal25 ? `
                <div>
                  <div class="pred-sec-lbl"><span>Тотал 2.5</span></div>
                  <div class="pred-line-2">
                    ${mTotal25.options.map((o: any) =>
                      renderOddBtn(f.id, matchLabel, 'total_goals', 'Тотал 2.5', o.shortLabel, o.odd, o.pick, o.label, isBetClosed)
                    ).join('')}
                  </div>
                </div>` : ''}
              ${mBtts ? `
                <div>
                  <div class="pred-sec-lbl"><span>Обе забьют</span></div>
                  <div class="pred-line-2">
                    ${mBtts.options.map((o: any) =>
                      renderOddBtn(f.id, matchLabel, 'btts', 'Обе забьют', o.shortLabel === 'ОЗ Да' ? 'Да' : 'Нет', o.odd, o.pick, o.label, isBetClosed)
                    ).join('')}
                  </div>
                </div>` : ''}
            </div>

            ${mHcp0 ? `
              <div>
                <div class="pred-sec-lbl"><span>Фора (0) · возврат при ничьей</span></div>
                <div class="pred-line-2">
                  ${mHcp0.options.map((o: any) =>
                    renderOddBtn(f.id, matchLabel, 'hcp_0', 'Фора (0)', o.shortLabel, o.odd, o.pick, o.label, isBetClosed)
                  ).join('')}
                </div>
              </div>` : ''}

            <button type="button" class="pred-more-btn" data-toggle-mk="${e(f.id)}">
              <span>Вся роспись БК (${totalOutcomesCount} пунктов: Форы, Тоталы, ИТ, Таймы, ЖК, Угловые, Счёт)</span>
              <span>${isExtraOpen ? 'Скрыть ▲' : 'Открыть ▼'}</span>
            </button>

            ${isExtraOpen ? `
              <div class="pred-more-panel">
                <div class="pred-mkt-tabs">
                  ${groupTabs.map((gt) => `
                    <button type="button" class="pred-mkt-tab ${activeGroup === gt.id ? 'on' : ''}" data-fx-group="${e(f.id)}" data-group="${e(gt.id)}">${e(gt.label)}</button>
                  `).join('')}
                </div>

                ${activeGroup !== 'exact'
                  ? groupMarkets.map((m) => renderMarketBlock(f, m, matchLabel, isBetClosed)).join('')
                  : `<div>
                      <div class="pred-sec-lbl">
                        <span>Популярные счета</span>
                        <span style="font-weight:400;font-size:11px;color:#7a9183">Можно выбрать несколько вариантов</span>
                      </div>
                      <div class="pred-es-grid">
                        ${quickScores.map((qs) => {
                          const k = `${f.id}|exact_score|${qs.h}:${qs.a}`;
                          const placed = placedByKey.get(k);
                          const inCoupon = couponKeySet.has(k);
                          return `
                            <button type="button"
                              class="pred-odd-btn ${placed ? 'betted' : inCoupon ? 'on' : ''}"
                              ${(placed || isBetClosed) ? 'disabled' : ''}
                              data-es-pick="${e(f.id)}"
                              data-match-label="${e(matchLabel)}"
                              data-eh="${qs.h}"
                              data-ea="${qs.a}"
                              data-odd="${qs.odd}">
                              <span class="pred-odd-k">${placed ? '✓ ' : ''}${qs.score}</span>
                              <span class="pred-odd-v">${Number(qs.odd).toFixed(2)}</span>
                            </button>`;
                        }).join('')}
                      </div>
                      <div class="pred-es-custom">
                        <span class="small muted">Свой счёт:</span>
                        <input id="es_h_${e(f.id)}" class="pred-inline-input" type="number" min="0" max="15" value="${customH}" data-es-inp="${e(f.id)}" ${isBetClosed ? 'disabled' : ''}>
                        <b>:</b>
                        <input id="es_a_${e(f.id)}" class="pred-inline-input" type="number" min="0" max="15" value="${customA}" data-es-inp="${e(f.id)}" ${isBetClosed ? 'disabled' : ''}>
                        <button type="button" class="btn alt sm" data-es-custom="${e(f.id)}" data-match-label="${e(matchLabel)}" style="min-height:36px" ${isBetClosed ? 'disabled' : ''}>
                          В купон (<span id="es_odd_lbl_${e(f.id)}">×${Number(customOdd).toFixed(2)}</span>)
                        </button>
                      </div>
                    </div>`}
              </div>` : ''}

            ${placedList.length ? `
              <div class="pred-active-bets">
                <div class="small muted" style="font-weight:600;margin-bottom:2px">Ваши ставки на матч (${placedList.length}):</div>
                ${placedList.map((pr: any) => `
                  <div class="pred-active-row">
                    <span>✓ ${e(pr.pickLabel)}${pr.market === 'outcome' && pr.exactHome !== null && pr.exactAway !== null ? ` (бонус ${pr.exactHome}:${pr.exactAway})` : ''}</span>
                    <span><b>×${Number(pr.odd || 1.35).toFixed(2)}</b> · ${fmtCoins(pr.stake)} мон.</span>
                  </div>
                `).join('')}
              </div>` : ''}
          </div>`;
        }).join('')}
      </div>`}
    `;
  };

  const renderLeaguesTab = () => {
    const baseBoard: any[] = Array.isArray(data.leaderboard) ? data.leaderboard : [];

    const byCorrect = [...baseBoard].sort(
      (a, b) =>
        b.correct - a.correct ||
        b.points - a.points ||
        b.kpd - a.kpd ||
        a.wrong - b.wrong ||
        String(a.displayName || '').localeCompare(String(b.displayName || ''), 'ru')
    );

    const byWrong = [...baseBoard].sort(
      (a, b) =>
        b.wrong - a.wrong ||
        b.total - a.total ||
        a.correct - b.correct ||
        String(a.displayName || '').localeCompare(String(b.displayName || ''), 'ru')
    );

    const byKpd = [...baseBoard].sort(
      (a, b) =>
        b.kpd - a.kpd ||
        b.correct - a.correct ||
        b.total - a.total ||
        b.points - a.points ||
        String(a.displayName || '').localeCompare(String(b.displayName || ''), 'ru')
    );

    const byPoints = [...baseBoard].sort(
      (a, b) =>
        b.points - a.points ||
        b.correct - a.correct ||
        b.kpd - a.kpd ||
        a.wrong - b.wrong ||
        String(a.displayName || '').localeCompare(String(b.displayName || ''), 'ru')
    );

    const renderBoardCard = (
      title: string,
      subtitle: string,
      rows: any[],
      focusCol: 'correct' | 'wrong' | 'kpd' | 'points'
    ) => {
      const colLabel = focusCol === 'correct'
        ? 'Угадал'
        : focusCol === 'wrong'
          ? 'Не угадал'
          : focusCol === 'kpd'
            ? 'КПД'
            : 'Очки';
      return `
      <div class="panel" style="margin-bottom:0">
        <div style="margin-bottom:10px">
          <h3 style="margin:0 0 3px">${e(title)}</h3>
          <div class="small muted">${e(subtitle)}</div>
        </div>
        <div class="wrap">
          <table class="idx-table">
            <thead>
              <tr>
                <th>#</th>
                <th class="l">Участник</th>
                <th>${colLabel}</th>
              </tr>
            </thead>
            <tbody style="font-variant-numeric:tabular-nums">
              ${rows.map((r: any, idx: number) => {
                const rank = idx + 1;
                const isMe = r.actorKey === data.actorKey || (Array.isArray(r.aliasActorKeys) && r.aliasActorKeys.includes(data.actorKey));
                const subBits: string[] = [];
                if (r.teamName) {
                  subBits.push(
                    `<span style="display:inline-flex;align-items:center;gap:4px;vertical-align:middle">${
                      r.teamLogo
                        ? `<img src="${e(r.teamLogo)}" alt="" style="width:14px;height:14px;object-fit:contain;flex-shrink:0;border-radius:2px">`
                        : ''
                    }<span>${e(r.teamName)}</span></span>`
                  );
                }
                if (r.telegramUsername) {
                  subBits.push(`<span>@${e(r.telegramUsername)}</span>`);
                }
                const subHtml = subBits.length
                  ? subBits.join('<span style="opacity:0.55">·</span>')
                  : '<span>Участник</span>';
                const initialChar = e((String(r.displayName || 'У').replace(/^@/, '') || 'У').slice(0, 1).toUpperCase());
                const avatarHtml = r.photoUrl
                  ? `<img src="${e(r.photoUrl)}" alt="" referrerpolicy="no-referrer" style="width:32px;height:32px;border-radius:50%;object-fit:cover;flex-shrink:0;border:1px solid var(--line)" onerror="this.style.display='none';if(this.nextElementSibling)this.nextElementSibling.style.display='flex'"><div style="width:32px;height:32px;border-radius:50%;background:var(--deep);color:#fff;display:none;align-items:center;justify-content:center;font-size:12px;font-weight:700;flex-shrink:0">${initialChar}</div>`
                  : `<div style="width:32px;height:32px;border-radius:50%;background:var(--deep);color:#fff;display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:700;flex-shrink:0">${initialChar}</div>`;
                const valHtml = focusCol === 'correct'
                  ? `<td style="color:#15803d;font-weight:700">${r.correct}</td>`
                  : focusCol === 'wrong'
                    ? `<td style="color:#b91c1c;font-weight:700">${r.wrong}</td>`
                    : focusCol === 'kpd'
                      ? `<td style="color:#0369a1;font-weight:700">${r.kpd}%</td>`
                      : `<td style="color:#0d2f21;font-weight:800">${r.points}</td>`;
                return `
                <tr style="${isMe ? 'background:#f0fdf4;' : ''}">
                  <td><b>${rank <= 3 ? (rank === 1 ? '🥇' : rank === 2 ? '🥈' : '🥉') : rank}</b></td>
                  <td class="l">
                    <div style="display:flex;align-items:center;gap:9px">
                      ${avatarHtml}
                      <div style="min-width:0">
                        <div style="font-weight:600;line-height:1.25">${e(r.displayName)}${isMe ? ' (вы)' : ''}${r.cups > 0 ? ` <span title="Кубок победителя Лиги прогнозов" style="margin-left:4px">🏆${r.cups > 1 ? '×' + r.cups : ''}</span>` : ''}</div>
                        <div class="small muted" style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;margin-top:2px;line-height:1.2">${subHtml}</div>
                      </div>
                    </div>
                  </td>
                  ${valHtml}
                </tr>`;
              }).join('') || '<tr><td colspan="3" class="empty">Участников пока нет</td></tr>'}
            </tbody>
          </table>
        </div>
      </div>`;
    };

    return `
      <div class="grid g2" style="gap:14px">
        ${renderBoardCard('Лучшие по угадыванию', 'Больше всего верных прогнозов', byCorrect, 'correct')}
        ${renderBoardCard('Лучшие по не угадыванию', 'Больше всего неугаданных прогнозов', byWrong, 'wrong')}
        ${renderBoardCard('Лучшие по КПД', 'Наивысший процент точных ставок', byKpd, 'kpd')}
        ${renderBoardCard('Лучшие по очкам', 'Максимум набранных очков в сезоне', byPoints, 'points')}
      </div>
    `;
  };

  const renderHistoryTab = () => `
    <div class="panel">
      <h3 style="margin:0 0 10px">Мои ставки и прогнозы (${(data.myPredictions || []).length})</h3>
      ${(data.myPredictions || []).length
        ? `<div class="wrap"><table><thead><tr><th class="l">Матч</th><th class="l">Событие и выбор</th><th>Коэф.</th><th>Ставка</th><th class="l">Результат</th><th>Начисление</th></tr></thead><tbody style="font-variant-numeric:tabular-nums">
          ${data.myPredictions.map((p: any) => `
            <tr>
              <td class="l"><b>${e(p.homeName)} — ${e(p.awayName)}</b><div class="small muted">${e(p.label)} · ${e(p.date)}</div></td>
              <td class="l">
                <div style="font-weight:600">${e(p.pickLabel || p.pick)}${p.market === 'outcome' && p.exactHome !== null && p.exactAway !== null ? ` (бонус ${p.exactHome}:${p.exactAway})` : ''}</div>
                <div class="small muted">${e(p.marketTitle || 'Исход матча')}</div>
              </td>
              <td><b>×${Number(p.odd || 1.35).toFixed(2)}</b></td>
              <td>${fmtCoins(p.stake)} мон.</td>
              <td class="l">${
                p.status === 'won'
                  ? `<span style="color:#15803d;font-weight:700">Зашёл (${e(p.statSummary || p.actualScore || '')})</span>`
                  : p.status === 'lost'
                    ? `<span style="color:#b91c1c">Не зашёл (${e(p.statSummary || p.actualScore || '')})</span>`
                    : p.status === 'void'
                      ? `<span style="color:#b45309;font-weight:600">Возврат (${e(p.actualScore || 'нет статистики')})</span>`
                      : '<span class="muted">Ожидание матча</span>'
              }</td>
              <td>${
                p.status === 'won'
                  ? `+${p.pointsAwarded} очк.${p.motBonusAwarded > 0 ? ` <span class="small" style="color:#b45309;font-weight:700">(+${p.motBonusAwarded} Матч тура)</span>` : ''} / +${fmtCoins(p.coinsWon)} мон.`
                  : p.status === 'void'
                    ? `+${fmtCoins(p.coinsWon)} мон.`
                    : '—'
              }</td>
            </tr>`).join('')}
        </tbody></table></div>`
        : '<div class="empty">Вы ещё не делали ставок в этом сезоне.</div>'}
    </div>
  `;

  const renderCouponHtml = () => {
    if (!COUPON_ITEMS.length || PRED_SUBTAB !== 'matches') return '';
    const totalStake = COUPON_ITEMS.reduce((s, it) => s + Math.max(1, Number(it.stake || 1)), 0);
    const totalReturn = COUPON_ITEMS.reduce((s, it) => s + Math.max(1, Number(it.stake || 1)) * Number(it.odd || 1), 0);
    const notEnough = totalStake > Number(wallet.coins || 0);

    return `
      <div class="pred-coupon-dock" id="pred_coupon_dock">
        <div class="pred-coupon-head" id="pred_coupon_toggle">
          <div>
            <div style="font-weight:700;font-size:14px">Купон ставок (${COUPON_ITEMS.length} ${COUPON_ITEMS.length === 1 ? 'пункт' : COUPON_ITEMS.length < 5 ? 'пункта' : 'пунктов'})</div>
            <div style="font-size:11.5px;color:#b8d4c2;font-variant-numeric:tabular-nums">
              К оплате: <b>${fmtCoins(totalStake)} мон.</b> · Макс. выплата: <b style="color:#f0c419">${fmtCoins(totalReturn)} мон.</b>
            </div>
          </div>
          <div style="display:flex;align-items:center;gap:8px">
            <span style="font-size:12px;color:#cde2d4">${COUPON_EXPANDED ? 'Свернуть ▼' : 'Открыть ▲'}</span>
          </div>
        </div>
        ${COUPON_EXPANDED ? `
          <div class="pred-coupon-body">
            <div class="pred-coupon-presets">
              <span>На все пункты:</span>
              ${[1, 2, 3, 5, 10].map((v) => `<button type="button" data-cp-all="${v}">${v} м.</button>`).join('')}
              <button type="button" id="pred_cp_clear" style="margin-left:auto;border-color:rgba(255,140,140,0.4);color:#fecaca">Очистить</button>
            </div>
            ${COUPON_ITEMS.map((it, idx) => {
              const winCoins = Math.round(it.stake * it.odd * 100) / 100;
              const pts = Math.max(1, Math.round(it.stake * it.odd * 1.5));
              return `
                <div class="pred-coupon-item">
                  <div class="pred-coupon-item-top">
                    <div style="min-width:0;flex:1">
                      <div style="font-size:11px;color:#b8d4c2">${e(it.matchLabel)} · ${e(it.marketTitle)}</div>
                      <div style="font-weight:700;font-size:13px;margin-top:1px">${e(it.label)} <span style="color:#f0c419">×${Number(it.odd).toFixed(2)}</span></div>
                    </div>
                    <button type="button" data-cp-del="${idx}" title="Убрать пункт" style="background:none;border:0;color:#d1ded5;font-size:17px;line-height:1;cursor:pointer;padding:2px 4px">×</button>
                  </div>
                  <div class="pred-coupon-stake-row">
                    <div class="pred-coupon-qty">
                      <button type="button" data-cp-step="${idx}" data-delta="-1">−</button>
                      <input type="number" min="1" max="500" value="${it.stake}" data-cp-input="${idx}">
                      <button type="button" data-cp-step="${idx}" data-delta="1">+</button>
                      ${[2, 5, 10].map((q) => `<button type="button" data-cp-set="${idx}" data-val="${q}">${q}</button>`).join('')}
                    </div>
                    <div style="font-size:12px;color:#d6e9dd;text-align:right">
                      Выплата: <b style="color:#f0c419">${fmtCoins(winCoins)} м.</b> <span style="opacity:0.75">(+${pts} очк.)</span>
                    </div>
                  </div>
                </div>`;
            }).join('')}
          </div>
          <div class="pred-coupon-foot">
            ${notEnough
              ? `<div style="font-size:12px;color:#fecaca">Не хватает монет: нужно ${fmtCoins(totalStake)}, на балансе ${fmtCoins(wallet.coins)}. Уменьшите ставки или посмотрите рекламу выше.</div>`
              : ''}
            <div id="pred_cp_status" style="display:none;font-size:12px;color:#fecaca;line-height:1.35"></div>
            <button type="button" class="pred-slip-cta" id="pred_cp_submit" style="width:100%;min-height:42px;font-size:13.5px;${notEnough ? 'opacity:0.55;cursor:not-allowed' : ''}" ${notEnough ? 'disabled' : ''}>
              ${COUPON_ITEMS.length === 1
                ? `Поставить за ${fmtCoins(totalStake)} мон.`
                : `Поставить ${COUPON_ITEMS.length} ставок за ${fmtCoins(totalStake)} мон.`}
            </button>
          </div>` : ''}
      </div>`;
  };

  app.innerHTML = `
    <div class="pred-hero">
      <div style="min-width:220px;flex:1">
        <h1 class="pred-hero-title">Прогноз на тур</h1>
        <div class="pred-hero-sub">
          Сезон ${e(data.season)} · Призы Топ-3: 1 место — €1 250 000 + 10 мон. + 🏆 Кубок победителя · 2 место — €500 000 + 5 мон. · 3 место — €250 000 + 3 мон.
        </div>
      </div>
      <div class="pred-hero-right">
        ${viewerName ? `
          <div class="pred-tg-user">
            ${viewerPhoto ? `<img src="${e(viewerPhoto)}" alt="" referrerpolicy="no-referrer" class="pred-tg-ava" onerror="this.style.display='none'">` : ''}
            <div>
              <div style="font-weight:600">${e(viewerName)}</div>
              <div style="font-size:11px;color:#b8d4c2">Отображается в лиге</div>
            </div>
          </div>` : ''}
        <div class="pred-wallet">
          <div class="pred-wallet-lbl">Ваш баланс</div>
          <div class="pred-wallet-val">${fmtCoins(wallet.coins)} мон.</div>
        </div>
      </div>
    </div>

    <div class="pred-ads-panel">
      <div class="pred-ads-head">
        <div class="pred-ads-title-wrap">
          <span class="pred-ads-title-ico" aria-hidden="true">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="12" cy="12" r="9.5"/>
              <polygon points="12,7.5 16,10.4 14.5,15 9.5,15 8,10.4"/>
              <line x1="12" y1="2.5" x2="12" y2="7.5"/>
              <line x1="21" y1="9.2" x2="16" y2="10.4"/>
              <line x1="17.8" y1="19.5" x2="14.5" y2="15"/>
              <line x1="6.2" y1="19.5" x2="9.5" y2="15"/>
              <line x1="3" y1="9.2" x2="8" y2="10.4"/>
            </svg>
          </span>
          <div>
            <div class="pred-ads-title">Игровая касса прогнозов</div>
            <div class="pred-ads-sub">5 монет на старте · Каждая ставка оплачивается монетами · Пополняйте баланс через 3 блока Adsgram, отдельный безлимитный ⚡ MGRAM и Linkni</div>
          </div>
        </div>
        <span class="small muted" style="font-weight:600;font-variant-numeric:tabular-nums">
          Сброс Adsgram (24 ч): <b id="pred_reset_timer">${wallet.resetAt ? fmtCountdown(Math.max(0, wallet.resetAt - Date.now())) : '24:00:00'}</b> · MGRAM: <b>без ограничений</b>
        </span>
      </div>
      <div class="pred-ads-grid">
        ${data.coinOffers.map((o: any) => {
          const maxV = Number(o.maxViews || 30);
          const pct = Math.min(100, Math.round((Number(o.views || 0) / maxV) * 100));
          const maxed = Number(o.views || 0) >= maxV;
          const cdTarget = Number(o.nextAvailableAt || 0);
          const nowPr = Date.now();
          const inCd = !maxed && cdTarget > nowPr;
          const isFeatured = o.blockKey === 'coins_long';
          const footMeta = o.blockKey === 'coins_short'
            ? { title: 'Быстрый пас', sub: 'Короткий ролик · 5 сек' }
            : o.blockKey === 'coins_banner'
              ? { title: 'Щит у поля', sub: 'Баннер матча · бровка' }
              : { title: 'Перерыв матча', sub: 'Полный ролик · 30 сек' };
          const iconSvg = o.blockKey === 'coins_short'
            ? `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5"/><path d="M9 2h6"/><path d="M12 2v3"/></svg>`
            : o.blockKey === 'coins_banner'
              ? `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="5" width="19" height="14" rx="2"/><line x1="12" y1="5" x2="12" y2="19"/><circle cx="12" cy="12" r="2.6"/><path d="M2.5 9.2h2.8v5.6H2.5"/><path d="M21.5 9.2h-2.8v5.6h2.8"/></svg>`
              : `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55-.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg>`;
          return `
          <button type="button" class="coin-offer-btn${isFeatured ? ' featured' : ''}" data-earn-coins="${e(o.blockKey)}" ${(maxed || inCd) ? 'disabled' : ''}>
            <div class="coin-offer-top">
              <div class="coin-offer-left">
                <span class="coin-offer-ico" aria-hidden="true">${iconSvg}</span>
                <div style="min-width:0">
                  <div class="coin-offer-name">${e(footMeta.title)}</div>
                  <div class="coin-offer-meta">${e(footMeta.sub)}</div>
                </div>
              </div>
              <span class="coin-offer-reward" ${inCd ? `data-pred-cd="${cdTarget}" style="background:#fef3c7;color:#92400e"` : ''}>${maxed ? 'Лимит' : inCd ? `⏳ ${fmtShortCooldown(cdTarget - nowPr)}` : `+${o.rewardCoins} мон.`}</span>
            </div>
            <div class="coin-offer-foot">
              <div class="coin-offer-track"><div class="coin-offer-fill" style="width:${pct}%"></div></div>
              <span class="coin-offer-count">${o.views}/${maxV}</span>
            </div>
          </button>`;
        }).join('')}
        ${(() => {
          const mo = data.mgramOffer || {
            blockKey: 'coins_mgram',
            rewardCoins: 4,
            views: 0,
            enabled: data.mgram?.enabled !== false,
          };
          if (mo.enabled === false) return '';
          return `
          <button type="button" class="coin-offer-btn mgram-card" id="pred_mgram_btn" data-mgram-btn="1">
            <div class="coin-offer-top">
              <div class="coin-offer-left">
                <span class="coin-offer-ico" aria-hidden="true">
                  <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>
                </span>
                <div style="min-width:0">
                  <div class="coin-offer-name">⚡ MGRAM</div>
                  <div class="coin-offer-meta">Без ограничений · пауза 2с</div>
                </div>
              </div>
              <span class="coin-offer-reward">+${Number(mo.rewardCoins || 4)} мон.</span>
            </div>
            <div class="coin-offer-foot">
              <div class="coin-offer-track"><div class="coin-offer-fill" style="width:100%"></div></div>
              <span class="coin-offer-count">${Number(mo.views || 0)} · ∞</span>
            </div>
          </button>`;
        })()}
        ${data.linkniOffer && data.linkniOffer.enabled !== false ? (() => {
          const lo = data.linkniOffer;
          const maxV = Number(lo.maxViews || 30);
          const pct = Math.min(100, Math.round((Number(lo.views || 0) / maxV) * 100));
          const maxed = Number(lo.views || 0) >= maxV;
          const cdTarget = Number(lo.nextAvailableAt || 0);
          const nowPr = Date.now();
          const inCd = !maxed && cdTarget > nowPr;
          return `
          <button type="button" class="coin-offer-btn linkni-card" id="pred_linkni_btn" ${(maxed || inCd) ? 'disabled' : ''}>
            <div class="coin-offer-top">
              <div class="coin-offer-left">
                <span class="coin-offer-ico" aria-hidden="true">
                  <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>
                </span>
                <div style="min-width:0">
                  <div class="coin-offer-name">Linkni · Спонсоры</div>
                  <div class="coin-offer-meta">Подписка в Telegram · без 5%</div>
                </div>
              </div>
              <span class="coin-offer-reward" ${inCd ? `data-pred-cd="${cdTarget}" style="background:#fef3c7;color:#92400e"` : ''}>${maxed ? 'Лимит' : inCd ? `⏳ ${fmtShortCooldown(cdTarget - nowPr)}` : `+${lo.rewardCoins} мон.`}</span>
            </div>
            <div class="coin-offer-foot">
              <div class="coin-offer-track"><div class="coin-offer-fill" style="width:${pct}%"></div></div>
              <span class="coin-offer-count">${lo.views}/${maxV}</span>
            </div>
          </button>`;
        })() : ''}
      </div>
    </div>

    <div class="pred-toolbar">
      <div class="pred-tabs">
        <button type="button" data-pred-tab="matches" class="${PRED_SUBTAB === 'matches' ? 'on' : ''}">Линия матчей (${data.fixtures.length})</button>
        <button type="button" data-pred-tab="leagues" class="${PRED_SUBTAB === 'leagues' ? 'on' : ''}">Таблица лидеров (${data.leaderboard.length})</button>
        <button type="button" data-pred-tab="history" class="${PRED_SUBTAB === 'history' ? 'on' : ''}">Мои ставки (${(data.myPredictions || []).length})</button>
      </div>
      ${PRED_SUBTAB === 'matches' ? `
        <div class="pred-stake-bar">
          <span class="pred-stake-lbl">Ставка по умолч.:</span>
          ${[1, 2, 3, 5, 10].map((v) => `
            <button type="button" class="pred-stake-btn ${SELECTED_STAKE === v ? 'on' : ''}" data-stake-val="${v}">${v}</button>
          `).join('')}
        </div>` : ''}
    </div>

    ${PRED_SUBTAB === 'matches' ? renderMatchesTab() : PRED_SUBTAB === 'leagues' ? renderLeaguesTab() : renderHistoryTab()}
    ${renderCouponHtml()}
  `;

  if ((window as any).__predTimerHandle) clearInterval((window as any).__predTimerHandle);
  const hasPredCd = !!app.querySelector('[data-pred-cd]');
  const hasFxLock = !!app.querySelector('[data-fx-lock]');
  if (wallet.resetAt || hasPredCd || hasFxLock) {
    (window as any).__predTimerHandle = setInterval(() => {
      const el = document.getElementById('pred_reset_timer');
      if (!el) {
        clearInterval((window as any).__predTimerHandle);
        return;
      }
      const nowTick = Date.now();
      let needReload = false;
      let needLockRefresh = false;
      if (wallet.resetAt) {
        const left = wallet.resetAt - nowTick;
        if (left > 0) el.textContent = fmtCountdown(left);
        else {
          el.textContent = 'Сброс…';
          needReload = true;
        }
      }
      app.querySelectorAll('[data-pred-cd]').forEach((cdEl) => {
        const target = Number((cdEl as HTMLElement).dataset.predCd || 0);
        const rem = target - nowTick;
        if (rem > 0) {
          cdEl.textContent = `⏳ ${fmtShortCooldown(rem)}`;
        } else {
          needReload = true;
        }
      });
      app.querySelectorAll('[data-fx-lock]').forEach((lockEl) => {
        const target = Number((lockEl as HTMLElement).dataset.fxLock || 0);
        const rem = target - nowTick;
        if (rem > 0) {
          lockEl.textContent = `⏳ Приём ещё ${fmtShortCooldown(rem)}`;
        } else {
          needLockRefresh = true;
        }
      });
      if (needReload) {
        clearInterval((window as any).__predTimerHandle);
        setTimeout(() => renderPredictionsPage(app, { forceReload: true, silent: true }), 500);
      } else if (needLockRefresh) {
        clearInterval((window as any).__predTimerHandle);
        toast('Приём ставок на матч завершён за 2 минуты до начала', true);
        renderPredictionsContent(app, data);
      }
    }, 1000);
  }

  app.querySelectorAll('[data-pred-tab]').forEach((b) => {
    (b as HTMLElement).onclick = () => {
      PRED_SUBTAB = (b as HTMLElement).dataset.predTab as any;
      renderPredictionsContent(app, data);
    };
  });

  app.querySelectorAll('[data-earn-coins]').forEach((b) => {
    (b as HTMLButtonElement).onclick = async () => {
      const btn = b as HTMLButtonElement;
      if (btn.disabled) return;
      btn.disabled = true;
      try {
        const blockKey = btn.dataset.earnCoins!;
        const label = blockKey === 'coins_short'
          ? '+1 монета (5 сек)'
          : blockKey === 'coins_banner'
            ? '+2 монеты (баннер)'
            : '+3 монеты (30 сек)';
        const adRes = await runAdsgramBlock(blockKey, `Пополнение баланса: ${label}`);
        if (!adRes) return;
        const res = await api('/predictions/earn-coins', { blockKey, adProof: adRes.adProof });
        toast(res.message);
        renderPredictionsPage(app, { forceReload: true, silent: true });
      } catch (err: any) {
        toast(err?.message || 'Ошибка начисления монет', true);
      } finally {
        if (document.body.contains(btn)) btn.disabled = false;
      }
    };
  });

  const predMgramBtn = document.getElementById('pred_mgram_btn') as HTMLButtonElement | null;
  if (predMgramBtn) {
    predMgramBtn.onclick = async () => {
      if (predMgramBtn.disabled) return;
      predMgramBtn.disabled = true;
      predMgramBtn.dataset.busy = '1';
      try {
        const coinsReward = Number(data.mgramOffer?.rewardCoins || 4);
        const adRes = await runMgramBlock(
          'coins_mgram',
          `MGRAM · Пополнение (+${coinsReward} мон.)`,
          'Отдельный блок рекламы MGRAM без ограничений по показам (пауза 2 сек).'
        );
        if (!adRes) return;
        const res = await api('/predictions/earn-coins', { blockKey: 'coins_mgram', adProof: adRes.adProof });
        toast(res.message);
        renderPredictionsPage(app, { forceReload: true, silent: true });
      } catch (err: any) {
        toast(err?.message || 'Ошибка начисления монет через MGRAM', true);
      } finally {
        delete predMgramBtn.dataset.busy;
        if (document.body.contains(predMgramBtn)) predMgramBtn.disabled = false;
        startMgramCooldownTick();
      }
    };
  }
  startMgramCooldownTick();

  const predLinkniBtn = document.getElementById('pred_linkni_btn') as HTMLButtonElement | null;
  if (predLinkniBtn && !predLinkniBtn.disabled) {
    predLinkniBtn.onclick = async () => {
      if (predLinkniBtn.disabled) return;
      predLinkniBtn.disabled = true;
      try {
        await runLinkniFlow('predictions', {
          onCredited: () => renderPredictionsPage(app, { forceReload: true, silent: true }),
        });
      } finally {
        if (document.body.contains(predLinkniBtn)) predLinkniBtn.disabled = false;
      }
    };
  }

  // Competition filter & search
  app.querySelectorAll('[data-pred-comp]').forEach((b) => {
    (b as HTMLButtonElement).onclick = () => {
      PRED_COMP_FILTER = (b as HTMLElement).dataset.predComp || 'all';
      renderPredictionsContent(app, data);
    };
  });

  const searchInp = document.getElementById('pred_search_inp') as HTMLInputElement | null;
  if (searchInp) {
    searchInp.oninput = () => {
      PRED_SEARCH = searchInp.value;
      const pos = searchInp.selectionStart ?? PRED_SEARCH.length;
      renderPredictionsContent(app, data);
      const nextInp = document.getElementById('pred_search_inp') as HTMLInputElement | null;
      if (nextInp) {
        nextInp.focus();
        try { nextInp.setSelectionRange(pos, pos); } catch {}
      }
    };
  }

  // Global default stake switcher (applied to newly picked items)
  app.querySelectorAll('[data-stake-val]').forEach((b) => {
    (b as HTMLButtonElement).onclick = () => {
      SELECTED_STAKE = Number((b as HTMLElement).dataset.stakeVal || 1);
      app.querySelectorAll('[data-stake-val]').forEach((btn) => {
        btn.classList.toggle('on', Number((btn as HTMLElement).dataset.stakeVal) === SELECTED_STAKE);
      });
    };
  });

  // Toggle any standard market odd button in/out of the multi-item coupon
  app.querySelectorAll('[data-sel-bet]').forEach((b) => {
    (b as HTMLButtonElement).onclick = () => {
      const ds = (b as HTMLElement).dataset;
      const fid = ds.selBet!;
      const fxObj = (data.fixtures || []).find((x: any) => x.id === fid);
      if (fxObj && isFixtureBetLocked(fxObj)) {
        toast('Приём ставок на этот матч закрыт за 2 минуты до начала.', true);
        renderPredictionsContent(app, data);
        return;
      }
      const matchLabel = ds.matchLabel || '';
      const market = ds.market!;
      const marketTitle = ds.marketTitle || '';
      const pick = ds.pick!;
      const label = ds.label || pick;
      const odd = Number(ds.odd || 1.35);
      const key = `${fid}|${market}|${pick}`;

      const idx = COUPON_ITEMS.findIndex((it) => it.key === key);
      if (idx >= 0) {
        COUPON_ITEMS.splice(idx, 1);
      } else {
        COUPON_ITEMS.push({
          key,
          fixtureId: fid,
          matchLabel,
          market,
          marketTitle,
          pick,
          label,
          odd,
          stake: SELECTED_STAKE,
        });
        COUPON_EXPANDED = true;
      }
      renderPredictionsContent(app, data);
    };
  });

  // Toggle quick exact-score odd button in/out of coupon
  app.querySelectorAll('[data-es-pick]').forEach((b) => {
    (b as HTMLButtonElement).onclick = () => {
      const ds = (b as HTMLElement).dataset;
      const fid = ds.esPick!;
      const fxObj = (data.fixtures || []).find((x: any) => x.id === fid);
      if (fxObj && isFixtureBetLocked(fxObj)) {
        toast('Приём ставок на этот матч закрыт за 2 минуты до начала.', true);
        renderPredictionsContent(app, data);
        return;
      }
      const matchLabel = ds.matchLabel || '';
      const eh = Number(ds.eh);
      const ea = Number(ds.ea);
      const odd = Number(ds.odd || 1.48);
      const key = `${fid}|exact_score|${eh}:${ea}`;

      const idx = COUPON_ITEMS.findIndex((it) => it.key === key);
      if (idx >= 0) {
        COUPON_ITEMS.splice(idx, 1);
      } else {
        COUPON_ITEMS.push({
          key,
          fixtureId: fid,
          matchLabel,
          market: 'exact_score',
          marketTitle: 'Точный счёт',
          pick: 'exact',
          label: `Точный счёт ${eh}:${ea}`,
          odd,
          stake: SELECTED_STAKE,
          exactHome: eh,
          exactAway: ea,
        });
        COUPON_EXPANDED = true;
      }
      renderPredictionsContent(app, data);
    };
  });

  // Live exact-score custom odd preview from server matrix
  app.querySelectorAll('[data-es-inp]').forEach((inp) => {
    (inp as HTMLInputElement).oninput = () => {
      const fid = (inp as HTMLElement).dataset.esInp!;
      const fxObj = (data.fixtures || []).find((x: any) => x.id === fid);
      const eh = Math.max(0, Math.min(15, Math.round(Number((document.getElementById(`es_h_${fid}`) as HTMLInputElement)?.value || 0))));
      const ea = Math.max(0, Math.min(15, Math.round(Number((document.getElementById(`es_a_${fid}`) as HTMLInputElement)?.value || 0))));
      const matOdd = fxObj?.exactMatrix?.[eh]?.[ea];
      const estOdd = matOdd || Math.min(3.0, Math.round((1.5 + Math.min(1.5, Math.max(0, eh + ea - 4) * 0.18)) * 100) / 100);
      const lbl = document.getElementById(`es_odd_lbl_${fid}`);
      if (lbl) lbl.textContent = `×${Number(estOdd).toFixed(2)}`;
    };
  });

  // Add custom exact score into coupon
  app.querySelectorAll('[data-es-custom]').forEach((b) => {
    (b as HTMLButtonElement).onclick = () => {
      const ds = (b as HTMLElement).dataset;
      const fid = ds.esCustom!;
      const fxObj = (data.fixtures || []).find((x: any) => x.id === fid);
      if (fxObj && isFixtureBetLocked(fxObj)) {
        toast('Приём ставок на этот матч закрыт за 2 минуты до начала.', true);
        renderPredictionsContent(app, data);
        return;
      }
      const matchLabel = ds.matchLabel || '';
      const eh = Math.max(0, Math.min(15, Math.round(Number((document.getElementById(`es_h_${fid}`) as HTMLInputElement)?.value || 0))));
      const ea = Math.max(0, Math.min(15, Math.round(Number((document.getElementById(`es_a_${fid}`) as HTMLInputElement)?.value || 0))));
      const matOdd = fxObj?.exactMatrix?.[eh]?.[ea];
      const estOdd = matOdd || Math.min(3.0, Math.round((1.5 + Math.min(1.5, Math.max(0, eh + ea - 4) * 0.18)) * 100) / 100);
      const key = `${fid}|exact_score|${eh}:${ea}`;
      if (placedByKey.has(key)) {
        toast(`Счёт ${eh}:${ea} уже поставлен в этом матче`, true);
        return;
      }
      if (!COUPON_ITEMS.some((it) => it.key === key)) {
        COUPON_ITEMS.push({
          key,
          fixtureId: fid,
          matchLabel,
          market: 'exact_score',
          marketTitle: 'Точный счёт',
          pick: 'exact',
          label: `Точный счёт ${eh}:${ea}`,
          odd: estOdd,
          stake: SELECTED_STAKE,
          exactHome: eh,
          exactAway: ea,
        });
        COUPON_EXPANDED = true;
      }
      renderPredictionsContent(app, data);
    };
  });

  // Coupon interactions
  const cpToggle = document.getElementById('pred_coupon_toggle');
  if (cpToggle) {
    cpToggle.onclick = () => {
      COUPON_EXPANDED = !COUPON_EXPANDED;
      renderPredictionsContent(app, data);
    };
  }
  const cpClear = document.getElementById('pred_cp_clear');
  if (cpClear) {
    cpClear.onclick = () => {
      COUPON_ITEMS = [];
      renderPredictionsContent(app, data);
    };
  }
  app.querySelectorAll('[data-cp-all]').forEach((b) => {
    (b as HTMLButtonElement).onclick = () => {
      const v = Math.max(1, Math.min(500, Number((b as HTMLElement).dataset.cpAll || 1)));
      COUPON_ITEMS.forEach((it) => { it.stake = v; });
      renderPredictionsContent(app, data);
    };
  });
  app.querySelectorAll('[data-cp-del]').forEach((b) => {
    (b as HTMLButtonElement).onclick = () => {
      const idx = Number((b as HTMLElement).dataset.cpDel);
      COUPON_ITEMS.splice(idx, 1);
      renderPredictionsContent(app, data);
    };
  });
  app.querySelectorAll('[data-cp-step]').forEach((b) => {
    (b as HTMLButtonElement).onclick = () => {
      const idx = Number((b as HTMLElement).dataset.cpStep);
      const delta = Number((b as HTMLElement).dataset.delta || 0);
      if (COUPON_ITEMS[idx]) {
        COUPON_ITEMS[idx].stake = Math.max(1, Math.min(500, COUPON_ITEMS[idx].stake + delta));
        renderPredictionsContent(app, data);
      }
    };
  });
  app.querySelectorAll('[data-cp-set]').forEach((b) => {
    (b as HTMLButtonElement).onclick = () => {
      const idx = Number((b as HTMLElement).dataset.cpSet);
      const val = Number((b as HTMLElement).dataset.val || 1);
      if (COUPON_ITEMS[idx]) {
        COUPON_ITEMS[idx].stake = Math.max(1, Math.min(500, val));
        renderPredictionsContent(app, data);
      }
    };
  });
  app.querySelectorAll('[data-cp-input]').forEach((inp) => {
    (inp as HTMLInputElement).onchange = () => {
      const idx = Number((inp as HTMLElement).dataset.cpInput);
      const val = Math.max(1, Math.min(500, Math.round(Number((inp as HTMLInputElement).value || 1))));
      if (COUPON_ITEMS[idx]) {
        COUPON_ITEMS[idx].stake = val;
        renderPredictionsContent(app, data);
      }
    };
  });

  const cpSubmit = document.getElementById('pred_cp_submit') as HTMLButtonElement | null;
  if (cpSubmit) {
    cpSubmit.onclick = async () => {
      if (!COUPON_ITEMS.length || cpSubmit.disabled) return;
      const origLabel = cpSubmit.textContent || '';
      const statusEl = document.getElementById('pred_cp_status');
      if (statusEl) {
        statusEl.style.display = 'none';
        statusEl.textContent = '';
      }
      cpSubmit.disabled = true;
      cpSubmit.textContent = '⏳ Оформляем ставку…';
      let timeoutId: ReturnType<typeof setTimeout> | null = null;
      try {
        const res = await Promise.race([
          api('/predictions/bet-batch', {
            bets: COUPON_ITEMS.map((it) => ({
              fixtureId: it.fixtureId,
              market: it.market,
              pick: it.pick,
              stake: it.stake,
              exactHome: it.exactHome,
              exactAway: it.exactAway,
            })),
          }),
          new Promise<never>((_, reject) => {
            timeoutId = setTimeout(
              () => reject(new Error('Сервер не ответил за 2 секунды. Попробуйте ещё раз.')),
              2000
            );
          }),
        ]);
        if (timeoutId) clearTimeout(timeoutId);
        toast(res.message);
        COUPON_ITEMS = [];
        if (typeof res.coins === 'number') data.wallet.coins = res.coins;
        if (Array.isArray(res.predictions) && res.predictions.length) {
          data.myPredictions = [...res.predictions].reverse().concat(data.myPredictions || []);
        }
        renderPredictionsContent(app, data);
      } catch (err: any) {
        if (timeoutId) clearTimeout(timeoutId);
        const msg = err?.message || 'Ошибка оформления купона';
        toast(msg, true);
        if (statusEl) {
          statusEl.textContent = msg;
          statusEl.style.display = 'block';
        }
        cpSubmit.disabled = false;
        cpSubmit.textContent = origLabel;
      }
    };
  }

  // Expand / Collapse full bookmaker rospis & switch category tabs
  app.querySelectorAll('[data-toggle-mk]').forEach((b) => {
    (b as HTMLButtonElement).onclick = () => {
      const fid = (b as HTMLElement).dataset.toggleMk!;
      if (OPEN_MARKETS_FIXTURES.has(fid)) OPEN_MARKETS_FIXTURES.delete(fid);
      else OPEN_MARKETS_FIXTURES.add(fid);
      renderPredictionsContent(app, data);
    };
  });

  app.querySelectorAll('[data-fx-group]').forEach((b) => {
    (b as HTMLButtonElement).onclick = () => {
      const ds = (b as HTMLElement).dataset;
      FIXTURE_ACTIVE_GROUP.set(ds.fxGroup!, ds.group || 'main');
      renderPredictionsContent(app, data);
    };
  });
}

// ─── National Team Proposals & Voting Enhancement ─────────────────────────────
let nationalTimerHandle: any = null;

export async function renderNationalProposalsSection(
  container: HTMLElement,
  cur: any,
  isAdmin: boolean,
  reloadNational: () => void,
  teamTypeParam?: string
) {
  const { api, e, toast, S } = B();
  const activeTeamType = teamTypeParam === 'u21' || cur?.teamType === 'u21' ? 'u21' : 'main';
  const isU21 = activeTeamType === 'u21';
  const seniorFinalSet = new Set<string>(isU21 && Array.isArray(cur?.seniorFinalIds) ? cur.seniorFinalIds : []);
  const isClub = S.me?.role === 'club';
  let clubRoster: any[] = [];
  if (isClub) {
    try {
      const c = await api('/club');
      if (!document.body.contains(container)) return;
      const posOrd: Record<string, number> = { ВР: 0, ЛЗ: 1, ЛФЗ: 2, ЦЗ: 3, ПЗ: 4, ПФЗ: 5, ОП: 6, ЛП: 7, ЦП: 8, ПП: 9, АП: 10, ЛВ: 11, ЦФ: 12, СТ: 13, ПВ: 14 };
      const ruCollator = new Intl.Collator('ru');
      clubRoster = (c.roster || c.squad || [])
        .filter((p: any) => !p.playedForOtherNationalTeam && (!p.nation || String(p.nation).toLowerCase().includes('росс')) && (!isU21 || ((p.age == null || Number(p.age) <= 21) && !seniorFinalSet.has(p.id))))
        .sort((a: any, b: any) => (posOrd[a.pos] ?? 99) - (posOrd[b.pos] ?? 99) || (a.age ?? 99) - (b.age ?? 99) || ruCollator.compare(String(a.name || ''), String(b.name || '')));
    } catch {
      if (!document.body.contains(container)) return;
      clubRoster = [];
    }
  }

  const playerProps = cur.playerProposals || [];
  const oppProps = cur.opponentProposals || [];
  const adQuota = cur.adQuota || {
    views: 0,
    maxViews: 30,
    remaining: 30,
    resetAt: null,
    remainingMs: 0,
    cooldownMs: 120000,
    cooldownRemainingMs: 0,
    nextAvailableAt: null,
  };

  const nowNt = Date.now();
  const ntViews = Math.max(0, Number(adQuota.views || 0));
  const ntMax = Math.max(1, Number(adQuota.maxViews || 30));
  const ntPct = Math.min(100, Math.round((ntViews / ntMax) * 100));
  const ntMaxed = ntViews >= ntMax;
  const ntCdTarget =
    Number(adQuota.nextAvailableAt || 0) ||
    (Number(adQuota.cooldownRemainingMs || 0) > 0 ? nowNt + Number(adQuota.cooldownRemainingMs) : 0);
  const ntInCd = !ntMaxed && ntCdTarget > nowNt;
  const ntResetTarget =
    Number(adQuota.resetAt || 0) ||
    (Number(adQuota.remainingMs || 0) > 0 ? nowNt + Number(adQuota.remainingMs) : 0);
  const ntBtnDisabled = ntMaxed || ntInCd;

  container.innerHTML = `
    <div class="panel" style="margin-top:16px;margin-bottom:0">
      <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px;margin-bottom:10px">
        <div>
          <h3 style="margin:0 0 4px">Реклама в разделе сборной</h3>
          <div class="small muted">Перерыв Adsgram — 2 мин (лимит ${ntMax}/день) · <b>⚡ MGRAM</b> работает без ограничений и перерывов (пауза 2 сек)</div>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:16px;align-items:center;font-variant-numeric:tabular-nums">
          <div style="text-align:right">
            <div class="small muted">Перерыв (2 мин)</div>
            <div id="nt_cd_status" ${ntInCd ? `data-nt-cd-status="${ntCdTarget}"` : ''} style="font:700 15px Unbounded,sans-serif;color:${ntMaxed ? '#b91c1c' : ntInCd ? '#b45309' : '#15803d'}">
              ${ntMaxed ? 'Лимит исчерпан' : ntInCd ? `⏳ ${fmtShortCooldown(ntCdTarget - nowNt)}` : 'Готово'}
            </div>
          </div>
          <div style="text-align:right">
            <div class="small muted">Сброс (24 часа)</div>
            <div id="nt_reset_timer" style="font:700 15px Unbounded,sans-serif;color:var(--deep)">
              ${ntResetTarget > nowNt ? fmtCountdown(ntResetTarget - nowNt) : 'Цикл не начат'}
            </div>
          </div>
        </div>
      </div>
      <div style="background:var(--soft);border-radius:10px;padding:10px 12px;border:1px solid var(--line)">
        <div style="display:flex;justify-content:space-between;font-size:13px;font-weight:700;margin-bottom:6px;font-variant-numeric:tabular-nums">
          <span>Просмотры рекламы за сутки</span>
          <span>${ntViews} / ${ntMax} (осталось ${Math.max(0, ntMax - ntViews)})</span>
        </div>
        <div style="height:8px;background:#dce6de;border-radius:99px;overflow:hidden">
          <div style="height:100%;width:${ntPct}%;background:${ntMaxed ? '#dc2626' : 'var(--green)'};transition:width 0.3s"></div>
        </div>
      </div>
    </div>

    <div class="grid g2" style="margin-top:12px">
      <div class="panel" style="margin-bottom:0">
        <div class="row sp" style="gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:6px">
          <h3 style="margin:0">${isU21 ? 'Предложить игрока в сборную U21' : 'Предложить игрока в сборную России'}</h3>
          ${isAdmin && playerProps.length ? `<button type="button" class="btn alt sm" id="nt_prop_players_clear_btn" style="color:#b91c1c;border-color:#fca5a5" title="Удалить всех предложенных игроков из списка">🗑 Очистить предложенных (${playerProps.length})</button>` : ''}
        </div>
        <div class="small muted" style="margin-bottom:10px;line-height:1.45">
          За просмотр рекламы можно предложить своего российского игрока и голосовать за кандидатов. Больше голосов даёт приоритет при равной хорошей форме (например, 4 голоса важнее 1), но провально играющий игрок не займёт место сильного кандидата.
        </div>

        ${isClub && clubRoster.length
          ? `<div style="background:var(--soft);padding:10px;border-radius:8px;border:1px solid var(--line);margin-bottom:12px">
              <div class="row" style="gap:8px;flex-wrap:wrap;margin-bottom:8px">
                <select id="nt_prop_pid" style="flex:1;min-width:190px">
                  ${clubRoster.map((p: any) => `<option value="${e(p.id)}">${e(p.name)} (${e(p.pos)}${p.age != null ? ` · ${p.age} л.` : ''})</option>`).join('')}
                </select>
                <div class="row" style="gap:6px;flex-wrap:wrap">
                  <button class="btn sm" id="nt_prop_player_btn" ${ntBtnDisabled ? 'disabled' : ''} style="min-height:42px;font-variant-numeric:tabular-nums;${ntBtnDisabled ? 'opacity:0.6' : ''}">
                    ${ntMaxed
                      ? `Лимит ${ntMax}/${ntMax}`
                      : ntInCd
                        ? `<span data-nt-cd="${ntCdTarget}" data-nt-cd-fmt="long">Перерыв ${fmtShortCooldown(ntCdTarget - nowNt)}</span>`
                        : 'Adsgram'}
                  </button>
                  <button type="button" class="btn sm mgram-btn" id="nt_prop_player_mgram_btn" data-mgram-btn="1" style="min-height:42px;font-variant-numeric:tabular-nums">⚡ MGRAM</button>
                </div>
              </div>
              <input id="nt_prop_note" maxlength="160" placeholder="Почему достоин вызова (необязательно)" style="width:100%">
            </div>`
          : !isClub && !isAdmin
            ? '<div class="small muted" style="margin-bottom:10px">Войдите по коду клуба, чтобы предложить игрока своего клуба. Голосовать за кандидатов могут все!</div>'
            : ''}

        ${playerProps.length
          ? `<div class="wrap"><table><thead><tr><th class="l">Кандидат</th><th>Стат.</th><th>Голоса</th><th></th></tr></thead><tbody style="font-variant-numeric:tabular-nums">
            ${playerProps.map((pr: any) => {
              const pRat = Number(pr.avgRating || pr.rating || 0);
              const statBadge = pRat > 0 ? ` · ★${pRat.toFixed(1)}` : '';
              const blockedSenior = isU21 && (pr.inSeniorFinal || seniorFinalSet.has(pr.pid));
              const voteBtnDisabled = ntBtnDisabled || blockedSenior;
              return `
              <tr>
                <td class="l">
                  <b>${e(pr.playerName)}</b> <span class="small muted">(${e(pr.pos)}, ${e(pr.teamName)})</span>
                  <div class="small muted">
                    ${blockedSenior
                      ? '<span style="color:#b91c1c;font-weight:700">Вызван в основную сборную — недоступен для U21</span>'
                      : pr.inFinal
                        ? '<span style="color:#15803d;font-weight:700">В основном составе сборной</span>'
                        : pr.inExtended
                          ? '<span style="color:#0284c7;font-weight:600">В расширенном списке</span>'
                          : 'Кандидат'}
                    ${pr.note ? ' · ' + e(pr.note) : ''}
                  </div>
                </td>
                <td class="small">М:${pr.matches || 0} Г:${pr.goals || 0}${(pr.assists || 0) > 0 ? ` П:${pr.assists}` : ''}${statBadge}</td>
                <td><b>${pr.votes}</b></td>
                <td>
                  <div class="row" style="gap:4px;justify-content:flex-end;flex-wrap:nowrap">
                    <button class="btn alt sm" data-nt-vote-pl="${e(pr.pid)}" ${voteBtnDisabled ? 'disabled' : ''} style="min-height:38px;font-variant-numeric:tabular-nums;${voteBtnDisabled ? 'opacity:0.6' : ''}" ${blockedSenior ? 'title="Игрок вызван в основную сборную — в U21 брать нельзя"' : ''}>
                      ${blockedSenior
                        ? 'В основе'
                        : ntMaxed
                          ? 'Лимит'
                          : ntInCd
                            ? `<span data-nt-cd="${ntCdTarget}" data-nt-cd-fmt="short">⏳ ${fmtShortCooldown(ntCdTarget - nowNt)}</span>`
                            : '+1 Adsgram'}
                    </button>
                    ${!blockedSenior ? `<button type="button" class="btn sm mgram-btn" data-nt-vote-pl-mgram="${e(pr.pid)}" data-mgram-btn="1" style="min-height:38px;font-variant-numeric:tabular-nums" title="Голосовать через MGRAM (безлимит)">⚡ +1</button>` : ''}
                    ${isAdmin ? `<button type="button" class="btn alt sm" data-nt-del-pl="${e(pr.pid)}" data-nt-del-name="${e(pr.playerName || '')}" style="min-height:38px;color:#b91c1c;border-color:#fca5a5" title="Удалить предложенного игрока">✕</button>` : ''}
                  </div>
                </td>
              </tr>`;
            }).join('')}
          </tbody></table></div>`
          : '<div class="small muted">На этот сбор клубы ещё не предлагали кандидатов.</div>'}
      </div>

      <div class="panel" style="margin-bottom:0">
        <h3 style="margin:0 0 6px">${isU21 ? 'Соперник для товарищеского матча U21' : 'Соперник для товарищеского матча сборной'}</h3>
        <div class="small muted" style="margin-bottom:10px;line-height:1.45">
          Предложите сборную-соперника за рекламу или проголосуйте за уже созданный вариант. Голосование открыто для всех пользователей.
        </div>

        <div style="background:var(--soft);padding:10px;border-radius:8px;border:1px solid var(--line);margin-bottom:12px">
          <div class="row" style="gap:8px;flex-wrap:wrap;margin-bottom:8px">
            <input id="nt_prop_opp_name" list="nat_list" maxlength="60" placeholder="Страна / Сборная (например: Сербия, Египет)" style="flex:1;min-width:190px">
            <div class="row" style="gap:6px;flex-wrap:wrap">
              <button class="btn sm" id="nt_prop_opp_btn" ${ntBtnDisabled ? 'disabled' : ''} style="min-height:42px;font-variant-numeric:tabular-nums;${ntBtnDisabled ? 'opacity:0.6' : ''}">
                ${ntMaxed
                  ? `Лимит ${ntMax}/${ntMax}`
                  : ntInCd
                    ? `<span data-nt-cd="${ntCdTarget}" data-nt-cd-fmt="long">Перерыв ${fmtShortCooldown(ntCdTarget - nowNt)}</span>`
                    : 'Adsgram'}
              </button>
              <button type="button" class="btn sm mgram-btn" id="nt_prop_opp_mgram_btn" data-mgram-btn="1" style="min-height:42px;font-variant-numeric:tabular-nums">⚡ MGRAM</button>
            </div>
          </div>
          <input id="nt_prop_opp_comment" maxlength="140" placeholder="Комментарий (например: матч на ВТБ Арене)" style="width:100%">
        </div>

        ${oppProps.length
          ? `<div class="wrap"><table><thead><tr><th class="l">Сборная</th><th>Голоса</th><th></th></tr></thead><tbody style="font-variant-numeric:tabular-nums">
            ${oppProps.map((op: any) => `
              <tr>
                <td class="l">
                  <b>${e(op.opponent)}</b>
                  <div class="small muted">От: ${e(op.proposedByName)}${op.comment ? ' · ' + e(op.comment) : ''}</div>
                </td>
                <td><b>${op.votes}</b></td>
                <td>
                  <div class="row" style="gap:4px;justify-content:flex-end;flex-wrap:nowrap">
                    <button class="btn alt sm" data-nt-vote-opp="${e(op.id)}" ${ntBtnDisabled ? 'disabled' : ''} style="min-height:38px;font-variant-numeric:tabular-nums;${ntBtnDisabled ? 'opacity:0.6' : ''}">
                      ${ntMaxed
                        ? 'Лимит'
                        : ntInCd
                          ? `<span data-nt-cd="${ntCdTarget}" data-nt-cd-fmt="short">⏳ ${fmtShortCooldown(ntCdTarget - nowNt)}</span>`
                          : 'Adsgram'}
                    </button>
                    <button type="button" class="btn sm mgram-btn" data-nt-vote-opp-mgram="${e(op.id)}" data-mgram-btn="1" style="min-height:38px;font-variant-numeric:tabular-nums" title="Голосовать через MGRAM (безлимит)">⚡ +1</button>
                    ${isAdmin ? `<button class="btn sm" data-nt-pick-opp="${e(op.opponent)}" title="Подставить соперника в форму матча">Выбрать</button>` : ''}
                    ${isAdmin ? `<button type="button" class="btn alt sm" data-nt-del-opp="${e(op.id)}" style="color:#b91c1c;border-color:#fca5a5" title="Удалить вариант соперника">✕</button>` : ''}
                  </div>
                </td>
              </tr>`).join('')}
          </tbody></table></div>`
          : '<div class="small muted">Предложений соперника пока нет — будьте первым!</div>'}
      </div>
    </div>
  `;

  if (nationalTimerHandle) clearInterval(nationalTimerHandle);
  if (ntResetTarget > nowNt || ntInCd) {
    nationalTimerHandle = setInterval(() => {
      if (!document.body.contains(container)) {
        clearInterval(nationalTimerHandle);
        return;
      }
      const nowTick = Date.now();
      let needReload = false;
      const resetEl = document.getElementById('nt_reset_timer');
      if (resetEl && ntResetTarget > 0) {
        const left = ntResetTarget - nowTick;
        if (left > 0) resetEl.textContent = fmtCountdown(left);
        else {
          resetEl.textContent = 'Сброс…';
          needReload = true;
        }
      }
      const statusEl = container.querySelector('[data-nt-cd-status]') as HTMLElement | null;
      if (statusEl) {
        const target = Number(statusEl.dataset.ntCdStatus || 0);
        const rem = target - nowTick;
        if (rem > 0) {
          statusEl.textContent = `⏳ ${fmtShortCooldown(rem)}`;
        } else {
          needReload = true;
        }
      }
      container.querySelectorAll('[data-nt-cd]').forEach((cdEl) => {
        const el = cdEl as HTMLElement;
        const target = Number(el.dataset.ntCd || 0);
        const rem = target - nowTick;
        if (rem > 0) {
          el.textContent = el.dataset.ntCdFmt === 'long'
            ? `Перерыв ${fmtShortCooldown(rem)}`
            : `⏳ ${fmtShortCooldown(rem)}`;
        } else {
          needReload = true;
        }
      });
      if (needReload) {
        clearInterval(nationalTimerHandle);
        setTimeout(() => reloadNational(), 400);
      }
    }, 1000);
  }

  const propPlBtn = document.getElementById('nt_prop_player_btn') as HTMLButtonElement | null;
  if (propPlBtn && !propPlBtn.disabled) {
    propPlBtn.onclick = async () => {
      if (propPlBtn.disabled) return;
      const pid = (document.getElementById('nt_prop_pid') as HTMLSelectElement).value;
      const note = (document.getElementById('nt_prop_note') as HTMLInputElement).value.trim();
      if (!pid) return;
      propPlBtn.disabled = true;
      let reloaded = false;
      try {
        const adRes = await runAdsgramBlock(isU21 ? 'nt_u21_propose_player' : 'nt_propose_player', isU21 ? 'Предложение игрока в сборную U21' : 'Предложение игрока в сборную России');
        if (!adRes) {
          reloadNational();
          reloaded = true;
          return;
        }
        const res = await api('/national/propose-player', { team: activeTeamType, pid, note, adProof: adRes.adProof });
        toast(res.message);
        reloadNational();
        reloaded = true;
      } catch (err: any) {
        toast(err?.message || 'Ошибка предложения игрока', true);
        reloadNational();
        reloaded = true;
      } finally {
        if (!reloaded && document.body.contains(propPlBtn)) propPlBtn.disabled = false;
      }
    };
  }

  const propPlMgBtn = document.getElementById('nt_prop_player_mgram_btn') as HTMLButtonElement | null;
  if (propPlMgBtn && !propPlMgBtn.disabled) {
    propPlMgBtn.onclick = async () => {
      if (propPlMgBtn.disabled) return;
      const pid = (document.getElementById('nt_prop_pid') as HTMLSelectElement).value;
      const note = (document.getElementById('nt_prop_note') as HTMLInputElement).value.trim();
      if (!pid) return;
      propPlMgBtn.disabled = true;
      propPlMgBtn.dataset.busy = '1';
      let reloaded = false;
      try {
        const adRes = await runMgramBlock(isU21 ? 'nt_u21_propose_player' : 'nt_propose_player', isU21 ? 'MGRAM · Предложение в U21' : 'MGRAM · Предложение в сборную');
        if (!adRes) return;
        const res = await api('/national/propose-player', { team: activeTeamType, pid, note, adProof: adRes.adProof });
        toast(res.message);
        reloadNational();
        reloaded = true;
      } catch (err: any) {
        toast(err?.message || 'Ошибка предложения игрока (MGRAM)', true);
      } finally {
        delete propPlMgBtn.dataset.busy;
        if (!reloaded && document.body.contains(propPlMgBtn)) propPlMgBtn.disabled = false;
        startMgramCooldownTick();
      }
    };
  }

  container.querySelectorAll('[data-nt-vote-pl]').forEach((b) => {
    const btn = b as HTMLButtonElement;
    if (btn.disabled) return;
    btn.onclick = async () => {
      if (btn.disabled) return;
      const pid = btn.dataset.ntVotePl!;
      btn.disabled = true;
      let reloaded = false;
      try {
        const adRes = await runAdsgramBlock(isU21 ? 'nt_u21_vote_player' : 'nt_vote_player', isU21 ? 'Голосование за игрока в сборную U21' : 'Голосование за игрока в сборную России');
        if (!adRes) {
          reloadNational();
          reloaded = true;
          return;
        }
        const res = await api('/national/vote-player', { team: activeTeamType, pid, adProof: adRes.adProof });
        toast(res.message);
        reloadNational();
        reloaded = true;
      } catch (err: any) {
        toast(err?.message || 'Ошибка голосования', true);
        reloadNational();
        reloaded = true;
      } finally {
        if (!reloaded && document.body.contains(btn)) btn.disabled = false;
      }
    };
  });

  container.querySelectorAll('[data-nt-vote-pl-mgram]').forEach((b) => {
    const btn = b as HTMLButtonElement;
    if (btn.disabled) return;
    btn.onclick = async () => {
      if (btn.disabled) return;
      const pid = btn.dataset.ntVotePlMgram!;
      btn.disabled = true;
      btn.dataset.busy = '1';
      let reloaded = false;
      try {
        const adRes = await runMgramBlock(isU21 ? 'nt_u21_vote_player' : 'nt_vote_player', isU21 ? 'MGRAM · Голос за игрока U21' : 'MGRAM · Голос за игрока');
        if (!adRes) return;
        const res = await api('/national/vote-player', { team: activeTeamType, pid, adProof: adRes.adProof });
        toast(res.message);
        reloadNational();
        reloaded = true;
      } catch (err: any) {
        toast(err?.message || 'Ошибка голосования (MGRAM)', true);
      } finally {
        delete btn.dataset.busy;
        if (!reloaded && document.body.contains(btn)) btn.disabled = false;
        startMgramCooldownTick();
      }
    };
  });

  container.querySelectorAll('[data-nt-del-pl]').forEach((b) => {
    const btn = b as HTMLButtonElement;
    btn.onclick = async () => {
      const pid = btn.dataset.ntDelPl!;
      if (!pid) return;
      btn.disabled = true;
      try {
        const res = await api('/admin/national/proposal/player/delete', { team: activeTeamType, pid });
        toast(res.message || 'Игрок удалён из списка предложенных');
        reloadNational();
      } catch (err: any) {
        toast(err?.message || 'Не удалось удалить игрока', true);
        if (document.body.contains(btn)) btn.disabled = false;
      }
    };
  });

  const clearPropsBtn = document.getElementById('nt_prop_players_clear_btn') as HTMLButtonElement | null;
  if (clearPropsBtn) {
    clearPropsBtn.onclick = async () => {
      clearPropsBtn.disabled = true;
      try {
        const res = await api('/admin/national/proposal/player/clear', { team: activeTeamType });
        toast(res.message || 'Список предложенных игроков очищен');
        reloadNational();
      } catch (err: any) {
        toast(err?.message || 'Не удалось очистить список', true);
        if (document.body.contains(clearPropsBtn)) clearPropsBtn.disabled = false;
      }
    };
  }

  const propOppBtn = document.getElementById('nt_prop_opp_btn') as HTMLButtonElement | null;
  if (propOppBtn && !propOppBtn.disabled) {
    propOppBtn.onclick = async () => {
      if (propOppBtn.disabled) return;
      const opponent = (document.getElementById('nt_prop_opp_name') as HTMLInputElement).value.trim();
      const comment = (document.getElementById('nt_prop_opp_comment') as HTMLInputElement).value.trim();
      if (opponent.length < 2) {
        toast('Укажите название сборной-соперника', true);
        return;
      }
      propOppBtn.disabled = true;
      let reloaded = false;
      try {
        const adRes = await runAdsgramBlock(isU21 ? 'nt_u21_propose_opp' : 'nt_propose_opp', `Предложить соперника: ${opponent}`);
        if (!adRes) {
          reloadNational();
          reloaded = true;
          return;
        }
        const res = await api('/national/propose-opponent', { team: activeTeamType, opponent, comment, adProof: adRes.adProof });
        toast(res.message);
        reloadNational();
        reloaded = true;
      } catch (err: any) {
        toast(err?.message || 'Ошибка предложения соперника', true);
        reloadNational();
        reloaded = true;
      } finally {
        if (!reloaded && document.body.contains(propOppBtn)) propOppBtn.disabled = false;
      }
    };
  }

  const propOppMgBtn = document.getElementById('nt_prop_opp_mgram_btn') as HTMLButtonElement | null;
  if (propOppMgBtn && !propOppMgBtn.disabled) {
    propOppMgBtn.onclick = async () => {
      if (propOppMgBtn.disabled) return;
      const opponent = (document.getElementById('nt_prop_opp_name') as HTMLInputElement).value.trim();
      const comment = (document.getElementById('nt_prop_opp_comment') as HTMLInputElement).value.trim();
      if (opponent.length < 2) {
        toast('Укажите название сборной-соперника', true);
        return;
      }
      propOppMgBtn.disabled = true;
      propOppMgBtn.dataset.busy = '1';
      let reloaded = false;
      try {
        const adRes = await runMgramBlock(isU21 ? 'nt_u21_propose_opp' : 'nt_propose_opp', `MGRAM · Соперник: ${opponent}`);
        if (!adRes) return;
        const res = await api('/national/propose-opponent', { team: activeTeamType, opponent, comment, adProof: adRes.adProof });
        toast(res.message);
        reloadNational();
        reloaded = true;
      } catch (err: any) {
        toast(err?.message || 'Ошибка предложения соперника (MGRAM)', true);
      } finally {
        delete propOppMgBtn.dataset.busy;
        if (!reloaded && document.body.contains(propOppMgBtn)) propOppMgBtn.disabled = false;
        startMgramCooldownTick();
      }
    };
  }

  container.querySelectorAll('[data-nt-vote-opp]').forEach((b) => {
    const btn = b as HTMLButtonElement;
    if (btn.disabled) return;
    btn.onclick = async () => {
      if (btn.disabled) return;
      const proposalId = btn.dataset.ntVoteOpp!;
      btn.disabled = true;
      let reloaded = false;
      try {
        const adRes = await runAdsgramBlock(isU21 ? 'nt_u21_vote_opp' : 'nt_vote_opp', isU21 ? 'Голосование за соперника сборной U21' : 'Голосование за соперника сборной России');
        if (!adRes) {
          reloadNational();
          reloaded = true;
          return;
        }
        const res = await api('/national/vote-opponent', { team: activeTeamType, proposalId, adProof: adRes.adProof });
        toast(res.message);
        reloadNational();
        reloaded = true;
      } catch (err: any) {
        toast(err?.message || 'Ошибка голосования', true);
        reloadNational();
        reloaded = true;
      } finally {
        if (!reloaded && document.body.contains(btn)) btn.disabled = false;
      }
    };
  });

  container.querySelectorAll('[data-nt-vote-opp-mgram]').forEach((b) => {
    const btn = b as HTMLButtonElement;
    if (btn.disabled) return;
    btn.onclick = async () => {
      if (btn.disabled) return;
      const proposalId = btn.dataset.ntVoteOppMgram!;
      btn.disabled = true;
      btn.dataset.busy = '1';
      let reloaded = false;
      try {
        const adRes = await runMgramBlock(isU21 ? 'nt_u21_vote_opp' : 'nt_vote_opp', isU21 ? 'MGRAM · Голос за соперника U21' : 'MGRAM · Голос за соперника');
        if (!adRes) return;
        const res = await api('/national/vote-opponent', { team: activeTeamType, proposalId, adProof: adRes.adProof });
        toast(res.message);
        reloadNational();
        reloaded = true;
      } catch (err: any) {
        toast(err?.message || 'Ошибка голосования (MGRAM)', true);
      } finally {
        delete btn.dataset.busy;
        if (!reloaded && document.body.contains(btn)) btn.disabled = false;
        startMgramCooldownTick();
      }
    };
  });
  startMgramCooldownTick();

  container.querySelectorAll('[data-nt-del-opp]').forEach((b) => {
    const btn = b as HTMLButtonElement;
    btn.onclick = async () => {
      const proposalId = btn.dataset.ntDelOpp!;
      if (!proposalId) return;
      btn.disabled = true;
      try {
        const res = await api('/admin/national/proposal/opponent/delete', { team: activeTeamType, proposalId });
        toast(res.message || 'Вариант соперника удалён');
        reloadNational();
      } catch (err: any) {
        toast(err?.message || 'Не удалось удалить вариант соперника', true);
        if (document.body.contains(btn)) btn.disabled = false;
      }
    };
  });

  container.querySelectorAll('[data-nt-pick-opp]').forEach((b) => {
    (b as HTMLButtonElement).onclick = () => {
      const inp = document.getElementById('nt_opp') as HTMLInputElement | null;
      if (inp) {
        inp.value = (b as HTMLElement).dataset.ntPickOpp!;
        inp.scrollIntoView({ behavior: 'smooth', block: 'center' });
        toast(`Соперник «${inp.value}» подставлен в форму матча`);
      }
    };
  });
}

