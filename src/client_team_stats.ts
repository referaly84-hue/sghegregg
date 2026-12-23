// Team stats view & page (renderTeamStatsView, pgTeamStats)
// Extracted from src/app_client.js and migrated to TypeScript.
export function registerClientTeamStats(__cliCtx: any) {
  Object.defineProperties(__cliCtx, {
    CLUB_STAFF_OPEN: { enumerable: true, configurable: true, get: () => CLUB_STAFF_OPEN, set: (v: any) => { CLUB_STAFF_OPEN = v; } },
    CLUB_TID: { enumerable: true, configurable: true, get: () => CLUB_TID, set: (v: any) => { CLUB_TID = v; } },
    CLUB_TRQ_TAB: { enumerable: true, configurable: true, get: () => CLUB_TRQ_TAB, set: (v: any) => { CLUB_TRQ_TAB = v; } },
    COACH_WL_FILTER: { enumerable: true, configurable: true, get: () => COACH_WL_FILTER, set: (v: any) => { COACH_WL_FILTER = v; } },
    COACH_WL_SEARCH: { enumerable: true, configurable: true, get: () => COACH_WL_SEARCH, set: (v: any) => { COACH_WL_SEARCH = v; } },
    CT: { enumerable: true, configurable: true, get: () => CT, set: (v: any) => { CT = v; } },
    CTT: { enumerable: true, configurable: true, get: () => CTT, set: (v: any) => { CTT = v; } },
    CT_STAFF: { enumerable: true, configurable: true, get: () => CT_STAFF, set: (v: any) => { CT_STAFF = v; } },
    FAMILY_WB: { enumerable: true, configurable: true, get: () => FAMILY_WB },
    LOGISTICS_PRESELECT_FID: { enumerable: true, configurable: true, get: () => LOGISTICS_PRESELECT_FID, set: (v: any) => { LOGISTICS_PRESELECT_FID = v; } },
    ROSTER_LOAN_FILTER: { enumerable: true, configurable: true, get: () => ROSTER_LOAN_FILTER, set: (v: any) => { ROSTER_LOAN_FILTER = v; } },
    STADIUM_PRESELECT_FID: { enumerable: true, configurable: true, get: () => STADIUM_PRESELECT_FID, set: (v: any) => { STADIUM_PRESELECT_FID = v; } },
    WATCHLIST_FILTER: { enumerable: true, configurable: true, get: () => WATCHLIST_FILTER, set: (v: any) => { WATCHLIST_FILTER = v; } },
    WATCHLIST_PREFILL: { enumerable: true, configurable: true, get: () => WATCHLIST_PREFILL, set: (v: any) => { WATCHLIST_PREFILL = v; } },
    WATCHLIST_SEARCH: { enumerable: true, configurable: true, get: () => WATCHLIST_SEARCH, set: (v: any) => { WATCHLIST_SEARCH = v; } },
    formatMonthNameRu: { enumerable: true, configurable: true, get: () => formatMonthNameRu },
    pgTeamStats: { enumerable: true, configurable: true, get: () => pgTeamStats },
    renderTeamStatsView: { enumerable: true, configurable: true, get: () => renderTeamStatsView }
  });

function formatMonthNameRu(mStr: any) {
  if (!mStr || mStr.length < 7) return mStr || '';
  const [y, m] = mStr.split('-');
  const months = ['', 'Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];
  const num = parseInt(m, 10);
  return `${months[num] || m} ${y}`;
}
async function renderTeamStatsView(container: any, teamId: any, opts: any = {}) {
  const isModal = !!opts.isModal;
  const onClose = opts.onClose;

  container.innerHTML = '<div class="panel" style="text-align:center;padding:36px"><div class="muted">Загрузка статистики команды...</div></div>';

  let data: any;
  try {
    const q = new URLSearchParams({
      period: __cliCtx.TEAM_STATS_STATE.period,
      month: __cliCtx.TEAM_STATS_STATE.month,
      season: __cliCtx.TEAM_STATS_STATE.season,
      comp: __cliCtx.TEAM_STATS_STATE.comp
    });
    data = await __cliCtx.api(`/team/${encodeURIComponent(teamId)}/stats?${q.toString()}`);
  } catch (err: any) {
    container.innerHTML = `<div class="panel warn">Ошибка загрузки статистики: ${__cliCtx.e(err.message)}</div>`;
    return;
  }

  const { team, period, activeMonth, activeSeason, activeComp, availableMonths, availableSeasons, availableComps, overview: ov, players, leaders } = data;
  const periodMatches = Array.isArray(data.recentMatches) ? data.recentMatches : [];
  const allLatestMatches = Array.isArray(data.latestTeamMatches) ? data.latestTeamMatches : [];
  const displayMatches = periodMatches.length ? periodMatches : allLatestMatches;
  const isFallbackMatches = !periodMatches.length && allLatestMatches.length > 0;
  const tLogo = team.logo || __cliCtx.teamLogo(team.id);

  // Filter players
  let filteredPlayers = (players || []).filter((p: any) => {
    if (__cliCtx.TEAM_STATS_STATE.searchQuery) {
      const q = __cliCtx.TEAM_STATS_STATE.searchQuery.toLowerCase();
      if (!p.name.toLowerCase().includes(q) && !(p.number && String(p.number).includes(q))) return false;
    }
    if (__cliCtx.TEAM_STATS_STATE.playerPos !== 'all') {
      const pos = p.pos;
      if (__cliCtx.TEAM_STATS_STATE.playerPos === 'gk' && pos !== 'ВР') return false;
      if (__cliCtx.TEAM_STATS_STATE.playerPos === 'def' && !['ЦЗ', 'ЛЗ', 'ПЗ'].includes(pos)) return false;
      if (__cliCtx.TEAM_STATS_STATE.playerPos === 'mid' && !['ОП', 'ЦП', 'АП'].includes(pos)) return false;
      if (__cliCtx.TEAM_STATS_STATE.playerPos === 'fwd' && !['ЛВ', 'ПВ', 'ЦФ', 'НАП'].includes(pos)) return false;
    }
    return true;
  });

  // Sort players
  if (__cliCtx.TEAM_STATS_STATE.playerSort === 'km' || __cliCtx.TEAM_STATS_STATE.playerSort === 'maxSpeed') __cliCtx.TEAM_STATS_STATE.playerSort = 'g';
  const sKey = __cliCtx.TEAM_STATS_STATE.playerSort || 'g';
  const sDir = __cliCtx.TEAM_STATS_STATE.playerSortDir === 'asc' ? 1 : -1;
  filteredPlayers.sort((a: any, b: any) => {
    const rawA = a[sKey], rawB = b[sKey];
    if (sKey === 'name') return sDir * String(rawA || '').localeCompare(String(rawB || ''));
    if (rawA == null && rawB == null) return (b.min || 0) - (a.min || 0);
    if (rawA == null) return 1;
    if (rawB == null) return -1;
    const va = Number(rawA), vb = Number(rawB);
    if (va === vb) return (b.min || 0) - (a.min || 0);
    return sDir * (va - vb);
  });

  const periodLabel = period === 'month'
    ? `За месяц: ${formatMonthNameRu(activeMonth)}`
    : period === 'season'
    ? `За сезон: ${activeSeason}`
    : 'За всё время (вся история)';

  container.innerHTML = `
    <div class="team-stats-wrapper">
      <div class="ts-hero-bar">
        <div class="ts-hero-title">
          ${tLogo ? `<img class="ts-hero-logo" src="${tLogo}" alt="${__cliCtx.e(team.name)}"/>` : ''}
          <div>
            <div class="row" style="gap:6px;margin-bottom:3px;align-items:center;flex-wrap:wrap">
              <span class="tag" style="font-weight:700">${__cliCtx.e(__cliCtx.compName(team.comp))}</span>
              ${team.city ? `<span class="tag sm">${__cliCtx.e(team.city)}</span>` : ''}
              ${team.stadium ? `<button type="button" class="tag sm" data-open-stadium="${__cliCtx.e(team.stadiumId || team.id)}" title="Открыть паспорт стадиона" style="cursor:pointer">🏟 ${__cliCtx.e(team.stadium)}${team.stadiumInfo?.capacity ? ` · ${Number(team.stadiumInfo.capacity).toLocaleString('ru-RU')} м.` : ''}</button>` : ''}
              <span class="tag sm" style="background:#f0fdf4;color:#166534;font-weight:700">${periodLabel}</span>
            </div>
            <h2 style="margin:0;font-size:22px">${__cliCtx.e(team.name)} · Статистика</h2>
            <div class="muted small" style="margin-top:2px">
              Главный тренер: <b>${__cliCtx.e(team.coach?.name || 'Не назначен')}</b>
              ${team.budget ? ` · Бюджет: <b>€${(team.budget).toLocaleString('ru-RU')}</b>` : ''}
            </div>
          </div>
        </div>

        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
          <div class="ts-period-group">
            <button class="ts-period-btn ${period === 'month' ? 'on' : ''}" data-ts-set-period="month">📅 Месяц</button>
            <button class="ts-period-btn ${period === 'season' ? 'on' : ''}" data-ts-set-period="season">🏆 Сезон</button>
            <button class="ts-period-btn ${period === 'all' ? 'on' : ''}" data-ts-set-period="all">♾️ Всё время</button>
          </div>
          ${displayMatches.length ? `<button type="button" class="btn alt sm" id="ts_toggle_recent_matches_btn" style="padding:6px 11px;font-size:13px">📋 Последние матчи (${displayMatches.length})</button>` : ''}
          ${isModal ? `<button class="btn alt sm" id="ts_close_modal_btn" style="padding:6px 12px;font-size:14px">✕ Закрыть</button>` : ''}
        </div>
      </div>

      <!-- Фильтры периода и турнира -->
      <div class="panel" style="padding:10px 16px;margin-bottom:14px">
        <div class="row sp" style="gap:12px;flex-wrap:wrap;align-items:center">
          <div class="row" style="gap:10px;align-items:center;flex-wrap:wrap">
            <span style="font-size:13px;font-weight:700;color:var(--muted)">Параметры выборки:</span>

            ${period === 'month' ? `
              <div class="row" style="gap:6px;align-items:center">
                <label class="small muted">Месяц:</label>
                <select id="ts_month_select" style="padding:4px 8px;font-size:13px;border-radius:6px;background:var(--soft)">
                  ${availableMonths.map((m: any) => `<option value="${m}" ${m === activeMonth ? 'selected' : ''}>${formatMonthNameRu(m)}</option>`).join('')}
                </select>
              </div>
            ` : ''}

            ${period === 'season' ? `
              <div class="row" style="gap:6px;align-items:center">
                <label class="small muted">Сезон:</label>
                <select id="ts_season_select" style="padding:4px 8px;font-size:13px;border-radius:6px;background:var(--soft)">
                  ${availableSeasons.map((s: any) => `<option value="${s}" ${s === activeSeason ? 'selected' : ''}>${s}</option>`).join('')}
                </select>
              </div>
            ` : ''}

            <div class="row" style="gap:6px;align-items:center">
              <label class="small muted">Турнир:</label>
              <select id="ts_comp_select" style="padding:4px 8px;font-size:13px;border-radius:6px;background:var(--soft)">
                <option value="all" ${activeComp === 'all' ? 'selected' : ''}>Все турниры</option>
                ${availableComps.map((c: any) => `<option value="${c}" ${c === activeComp ? 'selected' : ''}>${__cliCtx.e(__cliCtx.compName(c))}</option>`).join('')}
              </select>
            </div>
          </div>

          <div class="small muted">
            Всего сыграно за период: <b>${ov.matches}</b> матчей
          </div>
        </div>
      </div>

      <!-- Сводка команды (KPI Cards) -->
      ${ov.matches === 0 ? `
        <div class="panel" style="text-align:center;padding:32px 20px;margin-bottom:16px;background:#f8fafc;border:1px dashed var(--line)">
          <div style="font-size:32px;margin-bottom:8px">📊</div>
          <h3 style="margin:0 0 6px">Матчи в данном периоде ещё не завершены</h3>
          <p class="muted small" style="max-width:560px;margin:0 auto 14px;line-height:1.5">
            За период <b>${periodLabel}</b> у команды «${__cliCtx.e(team.name)}» пока нет сыгранных матчей. Как только матчи будут запущены и завершены, здесь сразу появится полная статистика команды, лидеров и игроков.
          </p>
          <div class="muted small">Ниже представлен текущий состав команды.</div>
        </div>
      ` : `
        <div class="ts-kpi-grid">
          <!-- Карточка 1: Результаты и очки -->
          <div class="ts-kpi-card" style="border-top:4px solid #16a34a">
            <div class="ts-kpi-head">
              <span class="ts-kpi-label">Матчи и результат</span>
              <span class="ts-kpi-icon">🏆</span>
            </div>
            <div>
              <div class="ts-kpi-val" style="color:#15803d">
                ${ov.wins}В <span style="color:#b45309">${ov.draws}Н</span> <span style="color:#b91c1c">${ov.losses}П</span>
              </div>
              <div class="ts-kpi-sub">
                Сыграно матчей: <b>${ov.matches}</b> · Очки: <b>${ov.points}</b> (<b>${ov.matches ? (ov.points/ov.matches).toFixed(2) : '0.00'}</b> PPG)
              </div>
            </div>
            <div style="margin-top:12px;padding-top:10px;border-top:1px dashed var(--line)">
              <div class="row sp" style="font-size:12px;margin-bottom:4px">
                <span class="muted">Процент побед:</span>
                <b>${ov.winRate}%</b>
              </div>
              <div style="height:6px;background:var(--line);border-radius:3px;overflow:hidden">
                <div style="width:${ov.winRate}%;height:100%;background:${ov.winRate >= 50 ? '#16a34a' : ov.winRate >= 30 ? '#d97706' : '#dc2626'}"></div>
              </div>
              ${(ov.recentForm || []).length ? `
                <div class="row sp" style="margin-top:10px;align-items:center">
                  <span class="muted small">Форма:</span>
                  <div class="ts-form-pills">
                    ${ov.recentForm.map((f: any) => `<a href="#/match/${__cliCtx.e(f.id)}" data-ts-match-link class="ts-form-pill ${f.result}" style="text-decoration:none;cursor:pointer" title="Открыть матч: ${f.isHome ? 'Дома' : 'В гостях'} против ${__cliCtx.e(f.opponentName)} (${f.score}), xG ${f.xg}:${f.xga}">${f.result}</a>`).join('')}
                  </div>
                </div>
              ` : ''}
            </div>
          </div>

          <!-- Карточка 2: Атака и голы -->
          <div class="ts-kpi-card" style="border-top:4px solid #0284c7">
            <div class="ts-kpi-head">
              <span class="ts-kpi-label">Атака и голы</span>
              <span class="ts-kpi-icon">⚽</span>
            </div>
            <div>
              <div class="ts-kpi-val" style="color:#0369a1">
                ${ov.goalsFor} <span style="font-size:16px;font-weight:600;color:var(--muted)">голов</span>
              </div>
              <div class="ts-kpi-sub">
                В среднем: <b>${ov.avgGoalsFor}</b> гола за матч
              </div>
            </div>
            <div style="margin-top:12px;padding-top:10px;border-top:1px dashed var(--line);font-size:12.5px;display:flex;flex-direction:column;gap:4px">
              <div class="row sp">
                <span class="muted">Ожидаемые голы (xG):</span>
                <b>${ov.xg.toFixed(2)}</b>
              </div>
              <div class="row sp">
                <span class="muted">Разница xG (xG Diff):</span>
                <b style="color:${ov.xgDiff >= 0 ? '#16a34a' : '#dc2626'}">${ov.xgDiff > 0 ? '+' : ''}${ov.xgDiff.toFixed(2)}</b>
              </div>
              <div class="row sp">
                <span class="muted">Удары (всего / в створ):</span>
                <b>${ov.shots} / ${ov.shotsOnTarget} (${ov.shotAccuracy}%)</b>
              </div>
              <div class="row sp">
                <span class="muted">Угловые / Пенальти:</span>
                <b>${ov.corners} / ${ov.penaltiesScored}</b>
              </div>
            </div>
          </div>

          <!-- Карточка 3: Оборона и надежность -->
          <div class="ts-kpi-card" style="border-top:4px solid #ea580c">
            <div class="ts-kpi-head">
              <span class="ts-kpi-label">Оборона и надежность</span>
              <span class="ts-kpi-icon">🛡️</span>
            </div>
            <div>
              <div class="ts-kpi-val" style="color:#c2410c">
                ${ov.goalsAgainst} <span style="font-size:16px;font-weight:600;color:var(--muted)">пропущено</span>
              </div>
              <div class="ts-kpi-sub">
                В среднем: <b>${ov.avgGoalsAgainst}</b> за матч · Разница: <b>${ov.goalDiff > 0 ? '+' : ''}${ov.goalDiff}</b>
              </div>
            </div>
            <div style="margin-top:12px;padding-top:10px;border-top:1px dashed var(--line);font-size:12.5px;display:flex;flex-direction:column;gap:4px">
              <div class="row sp">
                <span class="muted">Допущенный xGA:</span>
                <b>${ov.xga.toFixed(2)}</b>
              </div>
              <div class="row sp">
                <span class="muted">«Сухие» матчи:</span>
                <b>${ov.cleanSheets} (${ov.matches ? Math.round(ov.cleanSheets / ov.matches * 100) : 0}%)</b>
              </div>
              <div class="row sp">
                <span class="muted">Сейвы вратарей:</span>
                <b>${ov.saves}</b>
              </div>
              <div class="row sp">
                <span class="muted">Успешные отборы:</span>
                <b>${ov.tackles}</b>
              </div>
            </div>
          </div>

          <!-- Карточка 4: Дисциплина и владение -->
          <div class="ts-kpi-card" style="border-top:4px solid #7c3aed">
            <div class="ts-kpi-head">
              <span class="ts-kpi-label">Дисциплина и владение</span>
              <span class="ts-kpi-icon">⚖️</span>
            </div>
            <div>
              <div class="ts-kpi-val" style="color:#6d28d9">
                ${ov.avgPoss}% <span style="font-size:15px;font-weight:600;color:var(--muted)">владение</span>
              </div>
              <div class="ts-kpi-sub">
                Карточки: <b style="color:#d97706">${ov.yellowCards} ЖК</b> · <b style="color:#dc2626">${ov.redCards} КК</b>
              </div>
            </div>
            <div style="margin-top:12px;padding-top:10px;border-top:1px dashed var(--line);font-size:12.5px;display:flex;flex-direction:column;gap:4px">
              <div class="row sp">
                <span class="muted">Фолы (совершено / на команде):</span>
                <b>${ov.fouls} / ${ov.foulsDrawn}</b>
              </div>
              <div class="row sp">
                <span class="muted">Судейские решения (Суд+ / Суд−):</span>
                <b>${ov.refDecisionsFavor} / ${ov.refDecisionsAgainst}</b>
              </div>
              <div class="row sp">
                <span class="muted">Пенальти против команды:</span>
                <b>${ov.penaltiesAgainst}</b>
              </div>
              <div class="row sp">
                <span class="muted">Матчи без забитых мячей:</span>
                <b>${ov.failedToScore}</b>
              </div>
            </div>
          </div>
        </div>

        <!-- Дома vs В гостях -->
        <div class="ts-split-row">
          <div class="ts-loc-card">
            <div class="ts-loc-title">
              <span>🏠 На своем поле (Дома)</span>
              <span class="tag sm" style="margin-left:auto">${ov.home.m} матчей</span>
            </div>
            <div class="row sp" style="font-size:13px;padding:6px 0;border-bottom:1px dashed var(--line)">
              <span>Результаты:</span>
              <b>${ov.home.w}В · ${ov.home.d}Н · ${ov.home.l}П (${ov.home.pts} очков)</b>
            </div>
            <div class="row sp" style="font-size:13px;padding:6px 0;border-bottom:1px dashed var(--line)">
              <span>Мячи (Забито : Пропущено):</span>
              <b>${ov.home.gf} : ${ov.home.ga} (Разница: ${ov.home.gf - ov.home.ga > 0 ? '+' : ''}${ov.home.gf - ov.home.ga})</b>
            </div>
            <div class="row sp" style="font-size:13px;padding:6px 0">
              <span>Ожидаемые голы (xG : xGA):</span>
              <b>${ov.home.xg.toFixed(2)} : ${ov.home.xga.toFixed(2)}</b>
            </div>
          </div>

          <div class="ts-loc-card">
            <div class="ts-loc-title">
              <span>✈️ На выезде (В гостях)</span>
              <span class="tag sm" style="margin-left:auto">${ov.away.m} матчей</span>
            </div>
            <div class="row sp" style="font-size:13px;padding:6px 0;border-bottom:1px dashed var(--line)">
              <span>Результаты:</span>
              <b>${ov.away.w}В · ${ov.away.d}Н · ${ov.away.l}П (${ov.away.pts} очков)</b>
            </div>
            <div class="row sp" style="font-size:13px;padding:6px 0;border-bottom:1px dashed var(--line)">
              <span>Мячи (Забито : Пропущено):</span>
              <b>${ov.away.gf} : ${ov.away.ga} (Разница: ${ov.away.gf - ov.away.ga > 0 ? '+' : ''}${ov.away.gf - ov.away.ga})</b>
            </div>
            <div class="row sp" style="font-size:13px;padding:6px 0">
              <span>Ожидаемые голы (xG : xGA):</span>
              <b>${ov.away.xg.toFixed(2)} : ${ov.away.xga.toFixed(2)}</b>
            </div>
          </div>
        </div>

        <!-- Лидеры команды -->
        <div class="panel" style="margin-bottom:16px">
          <h3 style="margin:0 0 10px;font-size:15px;display:flex;align-items:center;gap:6px">
            <span>⭐</span>
            <span>Лидеры команды в выбранном периоде</span>
          </h3>
          <div class="ts-leaders-grid">
            <div class="ts-leader-card">
              <span class="ts-leader-tag">🥇 Лучший бомбардир</span>
              <div class="ts-leader-name">${leaders.topScorer ? __cliCtx.e(leaders.topScorer.name) : '—'}</div>
              <div class="ts-leader-val" style="color:#16a34a">${leaders.topScorer ? leaders.topScorer.g : 0} <span style="font-size:13px;font-weight:600;color:var(--muted)">голов</span></div>
              <div class="ts-leader-sub">${leaders.topScorer ? `${leaders.topScorer.pos} · xG ${leaders.topScorer.xg}` : 'Нет голов'}</div>
            </div>

            <div class="ts-leader-card" style="border-top-color:#0284c7">
              <span class="ts-leader-tag" style="color:#0284c7">🎯 Лучший ассистент</span>
              <div class="ts-leader-name">${leaders.topAssister ? __cliCtx.e(leaders.topAssister.name) : '—'}</div>
              <div class="ts-leader-val" style="color:#0284c7">${leaders.topAssister ? leaders.topAssister.a : 0} <span style="font-size:13px;font-weight:600;color:var(--muted)">пас.</span></div>
              <div class="ts-leader-sub">${leaders.topAssister ? `${leaders.topAssister.pos} · ${leaders.topAssister.m} матчей` : 'Нет передач'}</div>
            </div>

            <div class="ts-leader-card" style="border-top-color:#7c3aed">
              <span class="ts-leader-tag" style="color:#7c3aed">🌟 Гол + Пас</span>
              <div class="ts-leader-name">${leaders.topGA ? __cliCtx.e(leaders.topGA.name) : '—'}</div>
              <div class="ts-leader-val" style="color:#7c3aed">${leaders.topGA ? leaders.topGA.ga : 0} <span style="font-size:13px;font-weight:600;color:var(--muted)">очков</span></div>
              <div class="ts-leader-sub">${leaders.topGA ? `${leaders.topGA.g} голов + ${leaders.topGA.a} пасов` : 'Нет очков'}</div>
            </div>

            <div class="ts-leader-card" style="border-top-color:#ec4899">
              <span class="ts-leader-tag" style="color:#db2777">🤝 Лучший дуэт</span>
              <div class="ts-leader-name" style="font-size:13.5px">${leaders.bestDuo ? `${__cliCtx.e(leaders.bestDuo.primaryName)} + ${__cliCtx.e(leaders.bestDuo.secondaryName)}` : '—'}</div>
              <div class="ts-leader-val" style="color:#db2777">${leaders.bestDuo ? leaders.bestDuo.totalGoals : 0} <span style="font-size:13px;font-weight:600;color:var(--muted)">гол.</span></div>
              <div class="ts-leader-sub">${leaders.bestDuo ? `Связка ${leaders.bestDuo.primaryScored}:${leaders.bestDuo.secondaryScored}` : 'Нет совместных голов'}</div>
            </div>

            <div class="ts-leader-card" style="border-top-color:#d97706">
              <span class="ts-leader-tag" style="color:#d97706">⏱️ Лидер по минутам</span>
              <div class="ts-leader-name">${leaders.topMinutes ? __cliCtx.e(leaders.topMinutes.name) : '—'}</div>
              <div class="ts-leader-val" style="color:#d97706">${leaders.topMinutes ? leaders.topMinutes.min : 0} <span style="font-size:13px;font-weight:600;color:var(--muted)">мин</span></div>
              <div class="ts-leader-sub">${leaders.topMinutes ? `${leaders.topMinutes.m} матчей (${leaders.topMinutes.starts} в старте)` : '—'}</div>
            </div>

            <div class="ts-leader-card" style="border-top-color:#059669">
              <span class="ts-leader-tag" style="color:#059669">🧤 Вратарь</span>
              <div class="ts-leader-name">${leaders.bestGk ? __cliCtx.e(leaders.bestGk.name) : '—'}</div>
              <div class="ts-leader-val" style="color:#059669">${leaders.bestGk ? leaders.bestGk.sv : 0} <span style="font-size:13px;font-weight:600;color:var(--muted)">сейвов</span></div>
              <div class="ts-leader-sub">${leaders.bestGk ? `Сухих матчей: ${leaders.bestGk.cs}` : '—'}</div>
            </div>
          </div>
        </div>
      `}

      <!-- Последние матчи команды -->
      <div class="panel" id="ts_recent_matches_panel" style="margin-bottom:16px">
        <div class="row sp" style="margin-bottom:${__cliCtx.TEAM_STATS_STATE.recentMatchesOpen ? '10px' : '0'};flex-wrap:wrap;gap:8px;align-items:center">
          <div>
            <h3 style="margin:0;font-size:15.5px;display:flex;align-items:center;gap:6px">
              <span>📋</span>
              <span>Последние матчи команды${isFallbackMatches ? ' (все турниры)' : ''} (${displayMatches.length})</span>
            </h3>
            ${displayMatches.length ? `<div class="muted small">Нажмите на любой матч, чтобы открыть протокол, статистику и оценки игроков</div>` : ''}
          </div>
          ${displayMatches.length ? `
            <div class="row" style="gap:6px;flex-wrap:wrap">
              ${displayMatches.length > 6 && __cliCtx.TEAM_STATS_STATE.recentMatchesOpen ? `<button type="button" class="btn alt sm" id="ts_recent_show_all">${__cliCtx.TEAM_STATS_STATE.recentMatchesAll ? 'Показать последние 6' : `Показать все (${displayMatches.length})`}</button>` : ''}
              <button type="button" class="btn alt sm" id="ts_recent_collapse_btn">${__cliCtx.TEAM_STATS_STATE.recentMatchesOpen ? 'Свернуть' : 'Открыть список'}</button>
            </div>
          ` : ''}
        </div>
        ${__cliCtx.TEAM_STATS_STATE.recentMatchesOpen ? (displayMatches.length ? `
          <div class="wrap" style="border:1px solid var(--line);border-radius:8px;max-height:360px;overflow:auto">
            <table style="font-size:12.5px;width:100%">
              <thead>
                <tr>
                  <th class="l">Дата / Турнир</th>
                  <th class="l">Матч</th>
                  <th>xG</th>
                  <th>Исход</th>
                  <th style="width:120px"></th>
                </tr>
              </thead>
              <tbody>
                ${(__cliCtx.TEAM_STATS_STATE.recentMatchesAll ? displayMatches : displayMatches.slice(0, 6)).map((m: any) => {
                  const resBadge = m.result === 'W'
                    ? '<span class="tag sm" style="background:#dcfce7;color:#15803d;font-weight:700">Победа</span>'
                    : (m.result === 'D'
                      ? '<span class="tag sm" style="background:#fef3c7;color:#92400e;font-weight:700">Ничья</span>'
                      : '<span class="tag sm" style="background:#fee2e2;color:#b91c1c;font-weight:700">Поражение</span>');
                  const scoreCol = m.result === 'W' ? '#15803d' : (m.result === 'D' ? '#92400e' : '#b91c1c');
                  const hName = m.homeName || (m.isHome ? team.name : m.opponentName) || 'Хозяева';
                  const aName = m.awayName || (!m.isHome ? team.name : m.opponentName) || 'Гости';
                  const hLogo = m.homeLogo || (m.isHome ? tLogo : m.opponentLogo) || '';
                  const aLogo = m.awayLogo || (!m.isHome ? tLogo : m.opponentLogo) || '';
                  const hgVal = m.hg != null ? m.hg : (m.isHome ? m.gf : m.ga);
                  const agVal = m.ag != null ? m.ag : (!m.isHome ? m.gf : m.ga);
                  const xgDisplay = (m.homeXg != null && m.awayXg != null) ? `${Number(m.homeXg).toFixed(2)} : ${Number(m.awayXg).toFixed(2)}` : `${m.xg} : ${m.xga}`;
                  return `<tr>
                    <td class="l" style="white-space:nowrap">
                      <div style="font-weight:600">${__cliCtx.e(m.date ? __cliCtx.fmtD(m.date) : '—')}${m.time ? ` <span class="muted small">${__cliCtx.e(m.time)}</span>` : ''}</div>
                      <div class="muted" style="font-size:11px">${__cliCtx.e(m.compName || __cliCtx.compName(m.comp))}${m.label ? ` · ${__cliCtx.e(m.label)}` : ''}</div>
                    </td>
                    <td class="l" style="white-space:normal;min-width:230px">
                      <a href="#/match/${__cliCtx.e(m.id)}" data-ts-match-link style="color:inherit;text-decoration:none;display:inline-flex;align-items:center;gap:6px;flex-wrap:wrap">
                        <span style="display:inline-flex;align-items:center;gap:4px;${m.isHome && !m.intraSquad ? 'font-weight:700' : ''}">
                          ${hLogo ? `<img class="t-logo" src="${hLogo}" alt="" style="width:18px;height:18px"/>` : ''}
                          <span>${__cliCtx.e(hName)}</span>
                        </span>
                        <span class="tag sm" style="background:#f8fafc;color:${scoreCol};font-weight:800">${hgVal} : ${agVal}</span>
                        <span style="display:inline-flex;align-items:center;gap:4px;${!m.isHome && !m.intraSquad ? 'font-weight:700' : ''}">
                          ${aLogo ? `<img class="t-logo" src="${aLogo}" alt="" style="width:18px;height:18px"/>` : ''}
                          <span>${__cliCtx.e(aName)}</span>
                        </span>
                      </a>
                    </td>
                    <td class="muted small" style="white-space:nowrap">${xgDisplay}</td>
                    <td>${resBadge}</td>
                    <td style="text-align:right;white-space:nowrap">
                      <a href="#/match/${__cliCtx.e(m.id)}" data-ts-match-link class="btn alt sm" style="text-decoration:none">Открыть →</a>
                    </td>
                  </tr>`;
                }).join('')}
              </tbody>
            </table>
          </div>
        ` : '<div class="empty">Завершённых матчей у команды пока нет.</div>') : ''}
      </div>

      <!-- Подробная таблица статистики игроков -->
      <div class="panel">
        <div class="row sp" style="margin-bottom:12px;flex-wrap:wrap;gap:10px;align-items:center">
          <div>
            <h3 style="margin:0;font-size:16px">Статистика игроков команды (${filteredPlayers.length})</h3>
            <span class="muted small">Нажимайте на заголовки столбцов для быстрой сортировки</span>
          </div>

          <div class="row" style="gap:8px;align-items:center;flex-wrap:wrap">
            <input type="text" id="ts_p_search" placeholder="Поиск по имени..." value="${__cliCtx.e(__cliCtx.TEAM_STATS_STATE.searchQuery)}" style="padding:5px 10px;font-size:13px;border-radius:6px;width:160px;border:1px solid var(--line)"/>
            <div class="row" style="gap:4px">
              <button type="button" class="btn sm ${!__cliCtx.TEAM_STATS_STATE.per90Mode ? '' : 'alt'}" data-ts-per90="0" title="Обычная статистика (всего)">Обычная</button>
              <button type="button" id="ts_per90_toggle" class="btn sm ${__cliCtx.TEAM_STATS_STATE.per90Mode ? '' : 'alt'}" data-ts-per90="1" title="Переключить показатели Г, А, Г+П, xG на расчёт за 90 минут">⏱ На 90 мин</button>
            </div>
            <div class="row" style="gap:4px">
              ${[
                ['all', 'Все'],
                ['gk', 'ВР'],
                ['def', 'Защита'],
                ['mid', 'Полузащита'],
                ['fwd', 'Атака']
              ].map(([k, t]: any) => `<button class="btn sm ${__cliCtx.TEAM_STATS_STATE.playerPos === k ? '' : 'alt'}" data-ts-pos="${k}">${t}</button>`).join('')}
            </div>
          </div>
        </div>

        <div class="scroll-hint"><span>👉 Прокручивайте таблицу вправо (19 показателей)</span></div>

        <div class="wrap" style="overflow-x:auto">
          <table class="ts-table" style="width:100%;font-size:13.5px">
            <thead>
              <tr>
                <th style="width:36px">#</th>
                <th class="l sortable ${sKey === 'name' ? 'active' : ''}" data-ts-sort="name">Игрок ${sKey === 'name' ? (sDir > 0 ? '▲' : '▼') : ''}</th>
                <th style="width:50px">Поз</th>
                <th class="sortable ${sKey === 'm' ? 'active' : ''}" data-ts-sort="m" title="Сыграно матчей">И ${sKey === 'm' ? (sDir > 0 ? '▲' : '▼') : ''}</th>
                <th title="В стартовом составе / Выход на замену">Старт/Зам</th>
                <th class="sortable ${sKey === 'min' ? 'active' : ''}" data-ts-sort="min" title="Сыграно минут">Мин ${sKey === 'min' ? (sDir > 0 ? '▲' : '▼') : ''}</th>
                <th class="sortable ${sKey === 'avgRating' ? 'active' : ''}" data-ts-sort="avgRating" title="Средний рейтинг за период">Ср. рейт ${sKey === 'avgRating' ? (sDir > 0 ? '▲' : '▼') : ''}</th>
                <th class="sortable ${sKey === (__cliCtx.TEAM_STATS_STATE.per90Mode ? 'g90' : 'g') ? 'active' : ''}" data-ts-sort="${__cliCtx.TEAM_STATS_STATE.per90Mode ? 'g90' : 'g'}" title="Забито голов" style="color:#16a34a">${__cliCtx.TEAM_STATS_STATE.per90Mode ? 'Г/90' : 'Г'} ${sKey === (__cliCtx.TEAM_STATS_STATE.per90Mode ? 'g90' : 'g') ? (sDir > 0 ? '▲' : '▼') : ''}</th>
                <th class="sortable ${sKey === (__cliCtx.TEAM_STATS_STATE.per90Mode ? 'a90' : 'a') ? 'active' : ''}" data-ts-sort="${__cliCtx.TEAM_STATS_STATE.per90Mode ? 'a90' : 'a'}" title="Голевые передачи" style="color:#0284c7">${__cliCtx.TEAM_STATS_STATE.per90Mode ? 'А/90' : 'А'} ${sKey === (__cliCtx.TEAM_STATS_STATE.per90Mode ? 'a90' : 'a') ? (sDir > 0 ? '▲' : '▼') : ''}</th>
                <th class="sortable ${sKey === (__cliCtx.TEAM_STATS_STATE.per90Mode ? 'ga90' : 'ga') ? 'active' : ''}" data-ts-sort="${__cliCtx.TEAM_STATS_STATE.per90Mode ? 'ga90' : 'ga'}" title="Гол + Пас" style="color:#7c3aed;font-weight:800">${__cliCtx.TEAM_STATS_STATE.per90Mode ? 'Г+П/90' : 'Г+П'} ${sKey === (__cliCtx.TEAM_STATS_STATE.per90Mode ? 'ga90' : 'ga') ? (sDir > 0 ? '▲' : '▼') : ''}</th>
                <th class="sortable ${sKey === (__cliCtx.TEAM_STATS_STATE.per90Mode ? 'xg90' : 'xg') ? 'active' : ''}" data-ts-sort="${__cliCtx.TEAM_STATS_STATE.per90Mode ? 'xg90' : 'xg'}" title="Ожидаемые голы (xG)">${__cliCtx.TEAM_STATS_STATE.per90Mode ? 'xG/90' : 'xG'} ${sKey === (__cliCtx.TEAM_STATS_STATE.per90Mode ? 'xg90' : 'xg') ? (sDir > 0 ? '▲' : '▼') : ''}</th>
                <th class="sortable ${sKey === 'sh' ? 'active' : ''}" data-ts-sort="sh" title="Удары всего (в створ)">Уд (Ств)</th>
                <th class="sortable ${sKey === 'tk' ? 'active' : ''}" data-ts-sort="tk" title="Успешные отборы">Отб ${sKey === 'tk' ? (sDir > 0 ? '▲' : '▼') : ''}</th>
                <th class="sortable ${sKey === 'sv' ? 'active' : ''}" data-ts-sort="sv" title="Вратарские сейвы">Сейвы ${sKey === 'sv' ? (sDir > 0 ? '▲' : '▼') : ''}</th>
                <th class="sortable ${sKey === 'savePct' ? 'active' : ''}" data-ts-sort="savePct" title="Процент отбитых ударов (для вратарей)">Save % ${sKey === 'savePct' ? (sDir > 0 ? '▲' : '▼') : ''}</th>
                <th class="sortable ${sKey === 'cs' ? 'active' : ''}" data-ts-sort="cs" title="Сухие матчи">СМ ${sKey === 'cs' ? (sDir > 0 ? '▲' : '▼') : ''}</th>
                <th title="Фолы (совершил / на нём)">Фолы</th>
                <th class="sortable ${sKey === 'yc' ? 'active' : ''}" data-ts-sort="yc" title="Жёлтые карточки" style="color:#d97706">ЖК ${sKey === 'yc' ? (sDir > 0 ? '▲' : '▼') : ''}</th>
                <th class="sortable ${sKey === 'rc' ? 'active' : ''}" data-ts-sort="rc" title="Красные карточки" style="color:#dc2626">КК ${sKey === 'rc' ? (sDir > 0 ? '▲' : '▼') : ''}</th>
              </tr>
            </thead>
            <tbody>
              ${filteredPlayers.length ? filteredPlayers.map((p: any, idx: any) => {
                const ar = p.avgRating != null && Number.isFinite(Number(p.avgRating)) ? Number(p.avgRating) : null;
                const arStyle = ar !== null ? (ar >= 8.0 ? 'background:#ffd700;color:#3f2e00' : (ar >= 7.0 ? 'background:#e3f4e8;color:#0d5929' : (ar < 6.0 ? 'background:#ffebee;color:#b71c1c' : 'background:var(--soft)'))) : 'background:var(--soft);color:var(--muted)';
                const p90On = !!__cliCtx.TEAM_STATS_STATE.per90Mode;
                return `
                <tr style="${p.m > 0 ? '' : 'opacity:0.65'}">
                  <td class="pos">${idx + 1}</td>
                  <td class="l">
                    <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
                      ${p.number ? `<span class="muted small" style="min-width:18px;font-weight:700">#${p.number}</span>` : ''}
                      <a href="javascript:void(0)" data-player-stats="${__cliCtx.e(p.pid)}" style="color:var(--ink);font-weight:700">${__cliCtx.e(p.name)}</a>
                      ${p.loanFrom ? `<span class="tag sm" style="background:#e0f2fe;color:#0369a1;font-size:10px" title="Аренда из ${__cliCtx.e(p.loanFrom)}">🔄 аренда</span>` : ''}
                      ${!p.inSquad ? `<span class="tag sm" style="background:#fee2e2;color:#991b1b;font-size:10px">ушел из клуба</span>` : ''}
                    </div>
                  </td>
                  <td>${__cliCtx.clientPosBadgeHtml(p)}</td>
                  <td><b>${p.m}</b></td>
                  <td class="muted small">${p.starts}/${p.subIns}</td>
                  <td><b>${p.min}</b></td>
                  <td><span class="tag sm" style="font-weight:700;${arStyle}">${ar !== null ? ar.toFixed(2) : '—'}</span></td>
                  <td style="font-weight:700;color:#16a34a">${p90On ? Number(p.g90 || 0).toFixed(2) : p.g}</td>
                  <td style="font-weight:700;color:#0284c7">${p90On ? Number(p.a90 || 0).toFixed(2) : p.a}</td>
                  <td style="font-weight:800;color:#7c3aed;background:rgba(124,58,237,0.06)">${p90On ? Number(p.ga90 || 0).toFixed(2) : p.ga}</td>
                  <td>${p90On ? Number(p.xg90 || 0).toFixed(2) : (p.xg ? (+p.xg).toFixed(2) : '0.00')}</td>
                  <td>${p.sh} <span class="muted small">(${p.sot})</span></td>
                  <td>${p.tk}</td>
                  <td>${p.pos === 'ВР' ? `<b>${p.sv}</b>` : '—'}</td>
                  <td>${p.pos === 'ВР' && p.savePct != null ? `<b>${Number(p.savePct).toFixed(1)}%</b>` : '—'}</td>
                  <td>${p.pos === 'ВР' || ['ЦЗ','ЛЗ','ПЗ'].includes(p.pos) ? p.cs : '—'}</td>
                  <td class="muted small">${p.fo}/${p.fa}</td>
                  <td style="color:#d97706;font-weight:600">${p.yc}</td>
                  <td style="color:#dc2626;font-weight:700">${p.rc}</td>
                </tr>`;
              }).join('') : `
                <tr><td colspan="19" class="empty">Игроки по заданным критериям не найдены.</td></tr>
              `}
            </tbody>
          </table>
        </div>
      </div>

      ${Array.isArray(data.loanedOutPlayers) && data.loanedOutPlayers.length ? `
        <div class="panel" style="margin-top:16px">
          <div class="row sp" style="margin-bottom:10px;flex-wrap:wrap;gap:8px">
            <div>
              <h3 style="margin:0;font-size:16px">📤 Игроки в аренде в других клубах (${data.loanedOutPlayers.length})</h3>
              <span class="muted small">Статистика игроков клуба, выступающих в аренде в сезоне ${__cliCtx.e(data.activeSeason || '')}</span>
            </div>
          </div>
          <div class="wrap" style="overflow-x:auto">
            <table class="ts-table" style="width:100%;font-size:13px">
              <thead>
                <tr>
                  <th class="l">Игрок</th>
                  <th>Поз</th>
                  <th class="l">Клуб аренды</th>
                  <th>И (Ст/З)</th>
                  <th>Мин</th>
                  <th>Ср. рейт</th>
                  <th style="color:#16a34a">Г</th>
                  <th style="color:#0284c7">А</th>
                  <th style="color:#7c3aed">Г+П</th>
                  <th>Сейвы</th>
                  <th>СМ</th>
                  <th>ЖК/КК</th>
                </tr>
              </thead>
              <tbody>
                ${data.loanedOutPlayers.map((lp: any) => {
                  const st = (lp.loanClubStats && lp.loanClubStats.games > 0) ? lp.loanClubStats : (lp.seasonStats || {});
                  const ss = lp.seasonStats || {};
                  const ar = st.avgRating != null && Number.isFinite(Number(st.avgRating)) ? Number(st.avgRating) : null;
                  const arStyle = ar !== null ? (ar >= 8.0 ? 'background:#ffd700;color:#3f2e00' : (ar >= 7.0 ? 'background:#e3f4e8;color:#0d5929' : (ar < 6.0 ? 'background:#ffebee;color:#b71c1c' : 'background:var(--soft)'))) : 'background:var(--soft);color:var(--muted)';
                  const hasSeasonExtra = lp.loanClubStats && ss.games > (lp.loanClubStats.games || 0);
                  return `<tr>
                    <td class="l">
                      <a href="javascript:void(0)" data-player-stats="${__cliCtx.e(lp.pid || lp.id)}" style="color:var(--ink);font-weight:700">${__cliCtx.e(lp.name)}</a>
                      ${hasSeasonExtra ? `<div class="muted" style="font-size:11px">Всего за сезон: ${ss.games} игр</div>` : ''}
                    </td>
                    <td>${__cliCtx.clientPosBadgeHtml(lp)}</td>
                    <td class="l">
                      <b>${__cliCtx.e(lp.loanedTo || 'Другой клуб')}</b>
                      ${lp.loanUntilText ? `<div class="muted" style="font-size:11px">до ${__cliCtx.e(lp.loanUntilText)}</div>` : ''}
                    </td>
                    <td><b>${st.games || 0}</b> <span class="muted small">(${st.starts || 0}/${st.subIns || 0})</span></td>
                    <td><b>${st.minutes || 0}</b></td>
                    <td><span class="tag sm" style="font-weight:700;${arStyle}">${ar !== null ? ar.toFixed(2) : '—'}</span></td>
                    <td style="font-weight:700;color:#16a34a">${st.goals || 0}</td>
                    <td style="font-weight:700;color:#0284c7">${st.assists || 0}</td>
                    <td style="font-weight:800;color:#7c3aed">${st.ga || 0}</td>
                    <td>${lp.pos === 'ВР' ? `<b>${st.saves || 0}</b>` : '—'}</td>
                    <td>${(lp.pos === 'ВР' || ['ЦЗ','ЛЗ','ПЗ'].includes(lp.pos)) ? (st.cleanSheets || 0) : '—'}</td>
                    <td class="small">${st.yc || 0}${st.rc ? ` / <span style="color:#dc2626">${st.rc}</span>` : ''}</td>
                  </tr>`;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      ` : ''}
    </div>
  `;

  // Attach handlers
  container.querySelectorAll('[data-ts-set-period]').forEach((btn: any) => {
    btn.onclick = () => {
      __cliCtx.TEAM_STATS_STATE.period = btn.dataset.tsSetPeriod;
      renderTeamStatsView(container, teamId, opts);
    };
  });

  const monthSel = container.querySelector('#ts_month_select');
  if (monthSel) {
    monthSel.onchange = (e: any) => {
      __cliCtx.TEAM_STATS_STATE.month = e.target.value;
      renderTeamStatsView(container, teamId, opts);
    };
  }

  const seasonSel = container.querySelector('#ts_season_select');
  if (seasonSel) {
    seasonSel.onchange = (e: any) => {
      __cliCtx.TEAM_STATS_STATE.season = e.target.value;
      renderTeamStatsView(container, teamId, opts);
    };
  }

  const compSel = container.querySelector('#ts_comp_select');
  if (compSel) {
    compSel.onchange = (e: any) => {
      __cliCtx.TEAM_STATS_STATE.comp = e.target.value;
      renderTeamStatsView(container, teamId, opts);
    };
  }

  container.querySelectorAll('[data-ts-pos]').forEach((btn: any) => {
    btn.onclick = () => {
      __cliCtx.TEAM_STATS_STATE.playerPos = btn.dataset.tsPos;
      renderTeamStatsView(container, teamId, opts);
    };
  });

  const searchInp = container.querySelector('#ts_p_search');
  if (searchInp) {
    searchInp.oninput = (e: any) => {
      __cliCtx.TEAM_STATS_STATE.searchQuery = e.target.value.trim();
      renderTeamStatsView(container, teamId, opts);
    };
  }

  container.querySelectorAll('[data-ts-per90]').forEach((btn: any) => {
    btn.onclick = () => {
      const next = btn.dataset.tsPer90 === '1';
      if (next === !!__cliCtx.TEAM_STATS_STATE.per90Mode) return;
      __cliCtx.TEAM_STATS_STATE.per90Mode = next;
      const swap: Record<string, string> = __cliCtx.TEAM_STATS_STATE.per90Mode
        ? { g: 'g90', a: 'a90', ga: 'ga90', xg: 'xg90' }
        : { g90: 'g', a90: 'a', ga90: 'ga', xg90: 'xg' };
      if (swap[__cliCtx.TEAM_STATS_STATE.playerSort]) {
        __cliCtx.TEAM_STATS_STATE.playerSort = swap[__cliCtx.TEAM_STATS_STATE.playerSort];
      }
      renderTeamStatsView(container, teamId, opts);
    };
  });

  container.querySelectorAll('[data-ts-sort]').forEach((th: any) => {
    th.onclick = () => {
      const col = th.dataset.tsSort;
      if (__cliCtx.TEAM_STATS_STATE.playerSort === col) {
        __cliCtx.TEAM_STATS_STATE.playerSortDir = __cliCtx.TEAM_STATS_STATE.playerSortDir === 'desc' ? 'asc' : 'desc';
      } else {
        __cliCtx.TEAM_STATS_STATE.playerSort = col;
        __cliCtx.TEAM_STATS_STATE.playerSortDir = 'desc';
      }
      renderTeamStatsView(container, teamId, opts);
    };
  });

  const closeBtn = container.querySelector('#ts_close_modal_btn');
  if (closeBtn && onClose) {
    closeBtn.onclick = onClose;
  }

  container.querySelectorAll('[data-ts-match-link]').forEach((a: any) => {
    a.addEventListener('click', () => {
      if (isModal && onClose) onClose();
    });
  });

  const toggleRecentBtn = container.querySelector('#ts_toggle_recent_matches_btn');
  if (toggleRecentBtn) {
    toggleRecentBtn.onclick = () => {
      if (!__cliCtx.TEAM_STATS_STATE.recentMatchesOpen) {
        __cliCtx.TEAM_STATS_STATE.recentMatchesOpen = true;
        renderTeamStatsView(container, teamId, opts).then(() => {
          container.querySelector('#ts_recent_matches_panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
      } else {
        container.querySelector('#ts_recent_matches_panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    };
  }

  const recentCollapseBtn = container.querySelector('#ts_recent_collapse_btn');
  if (recentCollapseBtn) {
    recentCollapseBtn.onclick = () => {
      __cliCtx.TEAM_STATS_STATE.recentMatchesOpen = !__cliCtx.TEAM_STATS_STATE.recentMatchesOpen;
      renderTeamStatsView(container, teamId, opts);
    };
  }

  const recentShowAllBtn = container.querySelector('#ts_recent_show_all');
  if (recentShowAllBtn) {
    recentShowAllBtn.onclick = () => {
      __cliCtx.TEAM_STATS_STATE.recentMatchesAll = !__cliCtx.TEAM_STATS_STATE.recentMatchesAll;
      renderTeamStatsView(container, teamId, opts);
    };
  }
}
async function pgTeamStats(app: any, teamId: any) {
  if (!teamId) {
    const defaultTeam = (__cliCtx.S.st?.teams || []).find((t: any) => t.comp === 'rpl') || (__cliCtx.S.st?.teams || [])[0];
    teamId = defaultTeam?.id || '';
  }
  if (!teamId) {
    app.innerHTML = '<div class="panel warn">Команда не выбрана</div>';
    return;
  }
  app.innerHTML = '<div id="ts_page_root"></div>';
  renderTeamStatsView(__cliCtx.$('#ts_page_root'), teamId, { isModal: false });
}
let CT = 'matches', CTT = 'rpl', CT_STAFF = 'catalog', CLUB_TID = '', CLUB_TRQ_TAB = 'pending', ROSTER_LOAN_FILTER = 'all', LOGISTICS_PRESELECT_FID = '', STADIUM_PRESELECT_FID = '', CLUB_STAFF_OPEN = false;
let WATCHLIST_FILTER = 'all', WATCHLIST_SEARCH = '', WATCHLIST_PREFILL: any = null;
let COACH_WL_FILTER = 'all', COACH_WL_SEARCH = '';
let FAMILY_WB = { leftId: '', rightId: '', leftQ: '', rightQ: '', leftPos: 'ALL', rightPos: 'ALL', leftSel: new Set(), rightSel: new Set(), autoReg: true, leftScroll: 0, rightScroll: 0 };
}
