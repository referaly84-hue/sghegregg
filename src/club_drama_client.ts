export interface DramaClientHelpers {
  api: (path: string, body?: any) => Promise<any>;
  act: (fn: () => Promise<any>, okMsg?: any) => Promise<any>;
  e: (s: any) => string;
  toast: (msg: string, isErr?: boolean) => void;
  withT: (obj: any) => any;
  onNavigateTab: (tab: string) => void;
}

let DRAMA_AXIS_FILTER: 'all' | 'player_coach' | 'coach_director' | 'player_director' = 'all';

function axisLabel(axis: string): { label: string; bg: string; fg: string; bd: string } {
  if (axis === 'coach_director') {
    return { label: 'Тренер ↔ Гендиректор', bg: '#eff6ff', fg: '#1e40af', bd: '#bfdbfe' };
  }
  if (axis === 'player_director') {
    return { label: 'Игрок ↔ Гендиректор', bg: '#fefce8', fg: '#854d0e', bd: '#fde047' };
  }
  return { label: 'Игрок ↔ Тренер', bg: '#fef2f2', fg: '#991b1b', bd: '#fecaca' };
}

function severityMeta(sev: string): { label: string; bg: string; fg: string; bd: string } {
  if (sev === 'critical' || sev === 'explosive') {
    return { label: sev === 'explosive' ? 'Взрывной' : 'Критический', bg: '#fee2e2', fg: '#991b1b', bd: '#fca5a5' };
  }
  if (sev === 'open' || sev === 'major') {
    return { label: sev === 'major' ? 'Серьёзный' : 'Открытый', bg: '#ffedd5', fg: '#9a3412', bd: '#fdba74' };
  }
  return { label: sev === 'moderate' ? 'Умеренный' : 'Нарастает', bg: '#fef9c3', fg: '#854d0e', bd: '#fde047' };
}

function pressureStatusMeta(status: string): { label: string; color: string; bg: string; bd: string; bar: string } {
  if (status === 'brink') {
    return {
      label: 'На грани отставки',
      color: '#991b1b',
      bg: '#fef2f2',
      bd: '#fca5a5',
      bar: '#dc2626',
    };
  }
  if (status === 'shaken') {
    return {
      label: 'Под давлением',
      color: '#92400e',
      bg: '#fffbeb',
      bd: '#fcd34d',
      bar: '#d97706',
    };
  }
  return {
    label: 'Рабочая обстановка',
    color: '#166534',
    bg: '#f0fdf4',
    bd: '#86efac',
    bar: '#16a34a',
  };
}

export function renderTopCoachDramaWidgets(c: any, e: (s: any) => string): string {
  const d = c?.drama;
  if (!d) return '';
  const pr = d.coachPressure;
  const cd = d.coachDirectorRelation;
  const parts: string[] = [];

  if (pr) {
    const meta = pressureStatusMeta(pr.status);
    parts.push(`
      <div class="drama-top-strip">
        <div class="drama-top-metrics">
          <div class="drama-mini-meter">
            <span class="muted small">Устойчивость тренера:</span>
            <span class="tag sm" style="background:${meta.bg};color:${meta.color};border-color:${meta.bd};font-weight:700">
              ${e(meta.label)} · ${Number(pr.shameScore || 0)}/100
            </span>
            ${pr.lossStreak >= 2 ? `<span class="tag sm" style="background:#fef2f2;color:#991b1b;border-color:#fca5a5;font-weight:700">Серия поражений: ${pr.lossStreak}</span>` : ''}
          </div>
          ${cd ? `
            <div class="drama-mini-meter">
              <span class="muted small">Доверие гендира:</span>
              <span class="tag sm" style="background:${cd.trust < 40 ? '#fef2f2' : (cd.trust < 55 ? '#fffbeb' : '#eff6ff')};color:${cd.trust < 40 ? '#991b1b' : (cd.trust < 55 ? '#92400e' : '#1e40af')};border-color:${cd.trust < 40 ? '#fca5a5' : (cd.trust < 55 ? '#fcd34d' : '#bfdbfe')};font-weight:700">
                ${Number(cd.trust ?? 66)}/100
              </span>
            </div>` : ''}
          ${d.attentionCount > 0 ? `<button type="button" class="btn sm ${pr.status === 'brink' ? 'red' : 'alt'}" id="btn_jump_drama" style="white-space:nowrap">${pr.status === 'brink' ? '⚠️ Тренер хочет уйти — решить' : `🔥 Инциденты (${d.attentionCount})`}</button>` : ''}
        </div>
        ${pr.status === 'brink' ? `
          <div class="drama-brink-inline">
            <div>
              <b>Тренер ${e(pr.coachName)} на грани добровольной отставки${pr.goodDirectorRelation ? ' (отношения с гендиром отличные)' : ''}.</b>
              <div class="small muted">${e((pr.factors || [])[0] || 'Откройте вкладку «Атмосфера», чтобы поддержать тренера или обсудить будущее.')}</div>
            </div>
            <button type="button" class="btn sm red" id="btn_jump_drama_inline" style="white-space:nowrap">Переговоры с тренером</button>
          </div>` : ''}
      </div>
    `);
  } else if (d.coachVacant) {
    const lastResig = (d.recentResignations || [])[0];
    parts.push(`
      <div class="drama-top-strip">
        <div class="drama-vacant-inline">
          <div>
            <b>${lastResig ? `🚪 Главный тренер ${e(lastResig.coachName)} сам подал в отставку (€0)` : '⚠️ Пост главного тренера сейчас вакантен'}</b>
            <div class="small muted">${lastResig ? e(lastResig.reason) : 'Пригласите нового тренера на рынке или временно назначьте ассистента и.о., чтобы избежать ТП 0:3.'}</div>
          </div>
          <div class="row" style="gap:6px;flex-wrap:nowrap">
            ${d.hasAssistantForInterim ? `<button type="button" class="btn sm" id="btn_promote_interim_top" style="white-space:nowrap">📋 Назначить ассистента и.о. (€0)</button>` : ''}
            <button type="button" class="btn sm alt" id="btn_go_staffmarket_vacant" style="white-space:nowrap">🔄 Рынок тренеров</button>
          </div>
        </div>
      </div>
    `);
  }

  return parts.join('');
}

export function renderPlayerConflictBadgesHtml(p: any, e: (s: any) => string): string {
  const list = Array.isArray(p?.dramaConflicts) ? p.dramaConflicts : [];
  if (!list.length) return '';
  return list
    .slice(0, 2)
    .map((cf: any) => {
      const lbl = cf.axis === 'player_director' ? '⚡ Конфликт с гендиром' : '⚡ Конфликт с тренером';
      return `<span class="tag sm" style="background:#fef2f2;color:#991b1b;border-color:#fca5a5;font-weight:700" title="${e(cf.summary || cf.title)} (${Number(cf.tension || 0)}/100)">${lbl}</span>`;
    })
    .join('');
}

export function renderClubDramaTab(
  container: HTMLElement,
  c: any,
  reload: () => void,
  h: DramaClientHelpers
) {
  const { api, act, e, withT, onNavigateTab } = h;
  const d = c?.drama || {
    coachVacant: Boolean(c?.team?.coachVacant),
    hasAssistantForInterim: false,
    atmosphereScore: 100,
    attentionCount: 0,
    coachPressure: null,
    coachDirectorRelation: null,
    activeConflicts: [],
    resolvedConflicts: [],
    activeScandals: [],
    resolvedScandals: [],
    recentResignations: [],
  };

  const pr = d.coachPressure;
  const cd = d.coachDirectorRelation;
  const pMeta = pr ? pressureStatusMeta(pr.status) : null;
  const atmScore = Number(d.atmosphereScore ?? 100);
  const atmColor = atmScore >= 70 ? '#16a34a' : atmScore >= 45 ? '#d97706' : '#dc2626';

  const activeConflicts = Array.isArray(d.activeConflicts) ? d.activeConflicts : [];
  const filteredConflicts = DRAMA_AXIS_FILTER === 'all'
    ? activeConflicts
    : activeConflicts.filter((x: any) => x.axis === DRAMA_AXIS_FILTER);
  const activeScandals = Array.isArray(d.activeScandals) ? d.activeScandals : [];
  const recentResignations = Array.isArray(d.recentResignations) ? d.recentResignations : [];
  const resolvedHistory = [
    ...(Array.isArray(d.resolvedScandals) ? d.resolvedScandals.map((s: any) => ({ ...s, _kind: 'scandal' })) : []),
    ...(Array.isArray(d.resolvedConflicts) ? d.resolvedConflicts.map((x: any) => ({ ...x, _kind: 'conflict' })) : []),
  ]
    .sort((a: any, b: any) => String(b.resolvedAt || '').localeCompare(String(a.resolvedAt || '')))
    .slice(0, 12);

  const bd = pr?.breakdown || null;
  const breakdownItems = bd
    ? [
        bd.lossStreakPts ? { k: 'Серия поражений', v: `+${bd.lossStreakPts}`, bad: true } : null,
        bd.winlessPts ? { k: 'Без побед', v: `+${bd.winlessPts}`, bad: true } : null,
        bd.heavyLossPts ? { k: 'Крупные поражения', v: `+${bd.heavyLossPts}`, bad: true } : null,
        bd.expectationPts ? { k: 'Ожидания таблицы', v: `${bd.expectationPts > 0 ? '+' : ''}${bd.expectationPts}`, bad: bd.expectationPts > 0 } : null,
        bd.dressingRoomPts ? { k: 'Раздевалка и скандалы', v: `+${bd.dressingRoomPts}`, bad: true } : null,
        bd.directorTensionPts ? { k: 'Напряжение с гендиром', v: `+${bd.directorTensionPts}`, bad: true } : null,
        bd.sellOffPts ? { k: 'Уход ключевых игроков', v: `+${bd.sellOffPts}`, bad: true } : null,
        bd.burnoutPts ? { k: 'Усталость и выгорание', v: `+${bd.burnoutPts}`, bad: true } : null,
        bd.pleaReliefPts ? { k: 'Поддержка руководства', v: `-${bd.pleaReliefPts}`, bad: false } : null,
        { k: 'Множитель характера', v: `×${Number(bd.temperamentMult || 1).toFixed(2)}`, bad: Number(bd.temperamentMult || 1) > 1.02 },
      ].filter(Boolean)
    : [];

  container.innerHTML = `
    <div class="panel">
      <div class="row sp" style="gap:12px;flex-wrap:wrap;align-items:center">
        <div>
          <h3 style="margin:0">🔥 Атмосфера клуба, конфликты и устойчивость тренера</h3>
          <div class="small muted" style="margin-top:3px">Грань добровольной отставки зависит не только от поражений, но и от бунта в раздевалке, распродажи лидеров, выгорания или разлада с гендиректором — уйти тренер может и при отличных отношениях с руководством.</div>
        </div>
        <div class="drama-kpis-inline">
          <div class="drama-kpi-pill">
            <span class="muted small">Атмосфера</span>
            <b class="tnum" style="color:${atmColor}">${atmScore}/100</b>
          </div>
          <div class="drama-kpi-pill">
            <span class="muted small">Конфликты</span>
            <b class="tnum" style="color:${activeConflicts.length ? '#b91c1c' : '#15803d'}">${activeConflicts.length}</b>
          </div>
          <div class="drama-kpi-pill">
            <span class="muted small">Скандалы</span>
            <b class="tnum" style="color:${activeScandals.length ? '#b91c1c' : '#15803d'}">${activeScandals.length}</b>
          </div>
        </div>
      </div>
    </div>

    <div class="drama-grid-2">
      <div class="panel" style="margin-bottom:0">
        <div class="row sp" style="gap:8px;align-items:center;margin-bottom:8px">
          <h3 style="margin:0">🎯 Грань добровольной отставки тренера</h3>
          ${pMeta ? `<span class="tag sm" style="background:${pMeta.bg};color:${pMeta.color};border-color:${pMeta.bd};font-weight:700">${e(pMeta.label)}</span>` : `<span class="tag sm" style="background:#fee2e2;color:#991b1b;border-color:#fca5a5;font-weight:700">Пост вакантен</span>`}
        </div>
        ${pr ? `
          <div class="row sp" style="gap:8px;margin-bottom:6px;align-items:baseline">
            <div>
              <b style="font-size:15px">${e(pr.coachName)}</b>
              ${pr.isInterim ? `<span class="tag sm" style="background:#e0f2fe;color:#0369a1;margin-left:6px">И.о.</span>` : ''}
              <div class="small muted">${e(bd?.temperamentLabel || '')}</div>
            </div>
            <div style="font-size:20px;font-weight:800;color:${pMeta?.color || '#0f172a'}" class="tnum">${Number(pr.shameScore || 0)}<span class="small muted" style="font-weight:600">/100</span></div>
          </div>
          <div class="drama-meter-track">
            <div class="drama-meter-fill" style="width:${Math.min(100, Math.max(2, Number(pr.shameScore || 0)))}%;background:${pMeta?.bar || '#16a34a'}"></div>
            <div class="drama-meter-tick" style="left:70%" title="Порог 70: тренер на грани отставки"></div>
            <div class="drama-meter-tick critical" style="left:94%" title="Порог 94: критическая точка ухода"></div>
          </div>
          <div class="row sp muted" style="font-size:11px;margin-top:4px">
            <span>0 · Спокойно</span>
            <span>45 · Давление</span>
            <span>70 · На грани</span>
            <span>94+ · Уходит сам</span>
          </div>

          <div class="row" style="gap:6px;flex-wrap:wrap;margin-top:10px">
            <span class="tag sm">Поражений подряд: <b class="tnum">${pr.lossStreak}</b></span>
            <span class="tag sm">Без побед: <b class="tnum">${pr.winlessStreak}</b></span>
            ${pr.tablePos ? `<span class="tag sm">Место: <b class="tnum">${pr.tablePos}-е</b>${pr.expectationPos ? ` (ожид. ~${pr.expectationPos}-е)` : ''}</span>` : ''}
            ${pr.goodDirectorRelation && cd ? `<span class="tag sm" style="background:#f0fdf4;color:#166534;border-color:#86efac;font-weight:700">🤝 Отличные отношения с гендиром (${cd.trust}/100)</span>` : ''}
          </div>

          ${breakdownItems.length ? `
            <div class="drama-breakdown">
              ${breakdownItems.map((it: any) => `<span class="drama-bd-item ${it.bad ? 'bad' : 'good'}">${e(it.k)}: <b class="tnum">${e(it.v)}</b></span>`).join('')}
            </div>` : ''}

          ${pr.ultimatum?.active ? `
            <div class="drama-alert amber" style="margin-top:10px">
              <b>⏱ Активный ультиматум руководства</b>
              <div class="small" style="margin-top:2px">${e(pr.ultimatum.note)} · Набрано <b>${pr.ultimatum.pointsEarned}/${pr.ultimatum.targetPoints}</b> очк. (осталось матчей: <b>${pr.ultimatum.matchesLeft}</b>)</div>
            </div>` : ''}

          ${Array.isArray(pr.factors) && pr.factors.length ? `
            <ul class="drama-factors-list">
              ${pr.factors.map((ft: string) => `<li>${e(ft)}</li>`).join('')}
            </ul>` : `<div class="small muted" style="margin-top:10px">Критических предпосылок к добровольной отставке сейчас нет.</div>`}

          <div class="drama-actions-row">
            <button type="button" class="btn sm" id="btn_drama_support_stay" ${pr.pleaUsedForStreak ? 'disabled title="Вы уже убедили тренера остаться в текущем кризисе"' : ''} style="white-space:nowrap">🤝 Уговорить остаться</button>
            <button type="button" class="btn sm alt" id="btn_drama_ultimatum" ${pr.ultimatum?.active ? 'disabled' : ''} style="white-space:nowrap">⏱ Ультиматум (2 матча)</button>
            <button type="button" class="btn sm warn" id="btn_drama_accept_resig" style="white-space:nowrap">🚪 Отпустить по согласию (€0)</button>
          </div>
        ` : `
          <div class="small muted" style="margin:6px 0 12px">В клубе сейчас нет главного тренера. При добровольной отставке компенсация не списывается (€0), а на должность можно временно поднять ассистента или выйти на рынок тренеров.</div>
          <div class="row" style="gap:8px;flex-wrap:wrap">
            ${d.hasAssistantForInterim ? `<button type="button" class="btn sm" id="btn_drama_promote_interim" style="white-space:nowrap">📋 Назначить ассистента и.о. (€0)</button>` : ''}
            <button type="button" class="btn sm alt" id="btn_drama_go_market" style="white-space:nowrap">🔄 Рынок тренеров</button>
            <button type="button" class="btn sm alt" id="btn_drama_go_staff" style="white-space:nowrap">🧑‍🏫 Вкладка «Штаб»</button>
          </div>
        `}
      </div>

      <div class="panel" style="margin-bottom:0">
        <div class="row sp" style="gap:8px;align-items:center;margin-bottom:8px">
          <h3 style="margin:0">👔 Тренер ↔ Гендиректор</h3>
          ${cd ? `<span class="tag sm" style="background:${cd.trust < 40 ? '#fef2f2' : (cd.trust < 55 ? '#fffbeb' : '#eff6ff')};color:${cd.trust < 40 ? '#991b1b' : (cd.trust < 55 ? '#92400e' : '#1e40af')};border-color:${cd.trust < 40 ? '#fca5a5' : (cd.trust < 55 ? '#fcd34d' : '#bfdbfe')};font-weight:700">Доверие: ${Number(cd.trust ?? 66)}/100</span>` : ''}
        </div>
        ${cd ? `
          <div class="small" style="margin-bottom:8px">
            <b>${e(cd.coachName || 'Тренер')}</b> ↔ <b>${e(cd.directorName || 'Гендиректор')}</b>
          </div>
          <div class="drama-dual-meters">
            <div>
              <div class="row sp small"><span>Взаимное доверие</span><b class="tnum">${cd.trust}/100</b></div>
              <div class="drama-meter-track thin"><div class="drama-meter-fill" style="width:${cd.trust}%;background:${cd.trust >= 55 ? '#16a34a' : cd.trust >= 38 ? '#d97706' : '#dc2626'}"></div></div>
            </div>
            <div>
              <div class="row sp small"><span>Внутреннее напряжение</span><b class="tnum">${cd.tension}/100</b></div>
              <div class="drama-meter-track thin"><div class="drama-meter-fill" style="width:${cd.tension}%;background:${cd.tension >= 62 ? '#dc2626' : cd.tension >= 40 ? '#d97706' : '#64748b'}"></div></div>
            </div>
          </div>
          ${Array.isArray(cd.reasons) && cd.reasons.length ? `
            <ul class="drama-factors-list">
              ${cd.reasons.map((r: string) => `<li>${e(r)}</li>`).join('')}
            </ul>` : ''}
          ${pr ? `
            <div class="drama-actions-row">
              <button type="button" class="btn sm alt" id="btn_drama_coach_compromise" style="white-space:nowrap">💬 Рабочий компромисс с тренером</button>
            </div>` : ''}
        ` : `<div class="small muted">Данные появятся после назначения главного тренера.</div>`}
      </div>
    </div>

    <div class="panel" style="margin-top:16px">
      <div class="row sp" style="gap:10px;flex-wrap:wrap;margin-bottom:10px">
        <div>
          <h3 style="margin:0">⚡ Активные конфликты в клубе (${activeConflicts.length})</h3>
          <div class="small muted">Возникают из-за вмешательства в состав, нехватки практики на заменах, продаж лидеров, удалений, поражений и жёстких бесед.</div>
        </div>
        <div class="row" style="gap:5px;flex-wrap:wrap">
          <button type="button" class="btn sm ${DRAMA_AXIS_FILTER === 'all' ? '' : 'alt'}" data-cfl-filter="all" style="white-space:nowrap">Все (${activeConflicts.length})</button>
          <button type="button" class="btn sm ${DRAMA_AXIS_FILTER === 'player_coach' ? '' : 'alt'}" data-cfl-filter="player_coach" style="white-space:nowrap">Игрок ↔ Тренер (${activeConflicts.filter((x: any) => x.axis === 'player_coach').length})</button>
          <button type="button" class="btn sm ${DRAMA_AXIS_FILTER === 'coach_director' ? '' : 'alt'}" data-cfl-filter="coach_director" style="white-space:nowrap">Тренер ↔ Гендир (${activeConflicts.filter((x: any) => x.axis === 'coach_director').length})</button>
          <button type="button" class="btn sm ${DRAMA_AXIS_FILTER === 'player_director' ? '' : 'alt'}" data-cfl-filter="player_director" style="white-space:nowrap">Игрок ↔ Гендир (${activeConflicts.filter((x: any) => x.axis === 'player_director').length})</button>
        </div>
      </div>

      ${filteredConflicts.length ? `
        <div class="drama-list">
          ${filteredConflicts.map((cf: any) => {
            const ax = axisLabel(cf.axis);
            const sv = severityMeta(cf.severity);
            return `
              <div class="drama-item-card">
                <div class="row sp" style="gap:8px;flex-wrap:wrap;margin-bottom:6px">
                  <div class="row" style="gap:6px;flex-wrap:wrap">
                    <span class="tag sm" style="background:${ax.bg};color:${ax.fg};border-color:${ax.bd};font-weight:700">${e(ax.label)}</span>
                    <span class="tag sm" style="background:${sv.bg};color:${sv.fg};border-color:${sv.bd};font-weight:700">${e(sv.label)} · ${Number(cf.tension || 0)}/100</span>
                    ${cf.playerId ? `<button type="button" class="btn alt sm" data-player-stats="${e(cf.playerId)}" style="padding:2px 8px;min-height:0;font-size:11.5px">${e(cf.playerName || 'Игрок')}</button>` : ''}
                  </div>
                  <div class="small muted">${e((cf.reasonTags || [])[0] || '')}</div>
                </div>
                <div style="font-weight:700;font-size:14.5px;margin-bottom:4px">${e(cf.title)}</div>
                <div class="small" style="color:#334155;line-height:1.45">${e(cf.summary)}</div>
                <div class="drama-actions-row">
                  ${cf.axis === 'player_coach' ? `
                    <button type="button" class="btn sm alt" data-resolve-type="conflict" data-resolve-id="${e(cf.id)}" data-resolve-act="support_coach" style="white-space:nowrap">👔 Поддержать тренера</button>
                    <button type="button" class="btn sm alt" data-resolve-type="conflict" data-resolve-id="${e(cf.id)}" data-resolve-act="support_player" style="white-space:nowrap">⚽ Встать на сторону игрока</button>
                    <button type="button" class="btn sm" data-resolve-type="conflict" data-resolve-id="${e(cf.id)}" data-resolve-act="mediate" style="white-space:nowrap">🤝 Примирить на встрече</button>
                    <button type="button" class="btn sm warn" data-resolve-type="conflict" data-resolve-id="${e(cf.id)}" data-resolve-act="fine_discipline" style="white-space:nowrap">⚖️ Жёсткая дисциплина</button>
                  ` : cf.axis === 'player_director' ? `
                    <button type="button" class="btn sm" data-resolve-type="conflict" data-resolve-id="${e(cf.id)}" data-resolve-act="mediate" style="white-space:nowrap">🤝 Уладить в личной беседе</button>
                    <button type="button" class="btn sm alt" data-resolve-type="conflict" data-resolve-id="${e(cf.id)}" data-resolve-act="support_player" style="white-space:nowrap">🗣️ Пойти навстречу игроку</button>
                    <button type="button" class="btn sm warn" data-resolve-type="conflict" data-resolve-id="${e(cf.id)}" data-resolve-act="fine_discipline" style="white-space:nowrap">⚖️ Потребовать субординации</button>
                  ` : `
                    <button type="button" class="btn sm" data-resolve-type="conflict" data-resolve-id="${e(cf.id)}" data-resolve-act="tactical_compromise" style="white-space:nowrap">💬 Найти компромисс</button>
                    <button type="button" class="btn sm alt" data-resolve-type="conflict" data-resolve-id="${e(cf.id)}" data-resolve-act="support_coach" style="white-space:nowrap">👔 Выразить доверие тренеру</button>
                  `}
                </div>
              </div>
            `;
          }).join('')}
        </div>
      ` : `<div class="empty">Активных конфликтов в выбранной категории нет.</div>`}
    </div>

    <div class="panel">
      <div class="row sp" style="gap:8px;flex-wrap:wrap;margin-bottom:10px">
        <div>
          <h3 style="margin:0">🔥 Скандалы в раздевалке (${activeScandals.length})</h3>
          <div class="small muted">Разгораются после тяжёлых поражений, красных карточек и накопившихся конфликтов. Требуют реакции руководства.</div>
        </div>
      </div>
      ${activeScandals.length ? `
        <div class="drama-list">
          ${activeScandals.map((sc: any) => {
            const sv = severityMeta(sc.severity);
            return `
              <div class="drama-item-card scandal">
                <div class="row sp" style="gap:8px;flex-wrap:wrap;margin-bottom:6px">
                  <div class="row" style="gap:6px;flex-wrap:wrap">
                    <span class="tag sm" style="background:${sv.bg};color:${sv.fg};border-color:${sv.bd};font-weight:700">${e(sv.label)} скандал</span>
                    ${sc.matchLabel ? `<span class="tag sm">${e(sc.matchLabel)}</span>` : ''}
                    ${(sc.tags || []).map((tg: string) => `<span class="tag sm">${e(tg)}</span>`).join('')}
                  </div>
                </div>
                <div style="font-weight:800;font-size:15px;color:#0f172a;margin-bottom:4px">${e(sc.title)}</div>
                <div class="small" style="color:#334155;line-height:1.45">${e(sc.summary)}</div>
                ${Array.isArray(sc.involvedPlayerIds) && sc.involvedPlayerIds.length ? `
                  <div class="row" style="gap:6px;flex-wrap:wrap;margin-top:8px">
                    <span class="small muted">Участники:</span>
                    ${sc.involvedPlayerIds.map((pid: string, idx: number) => `<button type="button" class="btn alt sm" data-player-stats="${e(pid)}" style="padding:2px 8px;min-height:0;font-size:11.5px">${e(sc.involvedPlayerNames?.[idx] || 'Игрок')}</button>`).join('')}
                  </div>` : ''}
                <div class="drama-actions-row">
                  <button type="button" class="btn sm" data-resolve-type="scandal" data-resolve-id="${e(sc.id)}" data-resolve-act="mediate" style="white-space:nowrap">🤝 Закрытая встреча (погасить)</button>
                  <button type="button" class="btn sm alt" data-resolve-type="scandal" data-resolve-id="${e(sc.id)}" data-resolve-act="support_coach" style="white-space:nowrap">👔 Поддержать тренера</button>
                  <button type="button" class="btn sm alt" data-resolve-type="scandal" data-resolve-id="${e(sc.id)}" data-resolve-act="support_player" style="white-space:nowrap">⚽ Поддержать игроков</button>
                  <button type="button" class="btn sm warn" data-resolve-type="scandal" data-resolve-id="${e(sc.id)}" data-resolve-act="fine_discipline" style="white-space:nowrap">⚖️ Штраф и дисциплина</button>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      ` : `<div class="empty">В раздевалке сейчас спокойно — активных скандалов нет.</div>`}
    </div>

    ${(recentResignations.length || resolvedHistory.length) ? `
      <div class="panel">
        <h3 style="margin:0 0 10px">📜 Хроника отставок и урегулированных инцидентов</h3>
        <div class="drama-history-list">
          ${recentResignations.map((rs: any) => `
            <div class="drama-history-row">
              <div>
                <span class="tag sm" style="background:#fee2e2;color:#991b1b;border-color:#fca5a5;font-weight:700">Добровольная отставка · €0</span>
                ${rs.goodDirectorRelation ? `<span class="tag sm" style="background:#f0fdf4;color:#166534;border-color:#86efac;margin-left:4px">Отличные отн. с гендиром (${Number(rs.directorTrustAtExit ?? 66)}/100)</span>` : ''}
                <b style="margin-left:6px">${e(rs.coachName)}</b>
                <span class="muted small"> · ${e(rs.date || '')} · Индекс ${Number(rs.shameScore || 0)}/100</span>
              </div>
              <div class="small muted" style="margin-top:3px">${e(rs.reason)}</div>
            </div>
          `).join('')}
          ${resolvedHistory.map((item: any) => `
            <div class="drama-history-row">
              <div>
                <span class="tag sm" style="background:#f0fdf4;color:#166534;border-color:#86efac;font-weight:700">${item._kind === 'scandal' ? 'Скандал закрыт' : 'Конфликт решён'}</span>
                <b style="margin-left:6px">${e(item.title)}</b>
              </div>
              <div class="small muted" style="margin-top:3px">${e(item.resolutionLabel || 'Урегулировано')}</div>
            </div>
          `).join('')}
        </div>
      </div>
    ` : ''}
  `;

  container.querySelectorAll('[data-cfl-filter]').forEach((btn: any) => {
    btn.addEventListener('click', () => {
      DRAMA_AXIS_FILTER = btn.dataset.cflFilter || 'all';
      renderClubDramaTab(container, c, reload, h);
    });
  });

  const bindCoachResp = (id: string, action: string) => {
    const el = container.querySelector('#' + id);
    if (!el) return;
    el.addEventListener('click', async () => {
      const r = await act(() => api('/club/drama/coach-response', withT({ action })), (res: any) => res.message || 'Выполнено');
      if (r) reload();
    });
  };
  bindCoachResp('btn_drama_support_stay', 'support_stay');
  bindCoachResp('btn_drama_ultimatum', 'ultimatum');
  bindCoachResp('btn_drama_accept_resig', 'accept_resignation');
  bindCoachResp('btn_drama_coach_compromise', 'tactical_compromise');

  const promBtn = container.querySelector('#btn_drama_promote_interim');
  if (promBtn) {
    promBtn.addEventListener('click', async () => {
      const r = await act(() => api('/club/drama/promote-interim', withT({})), (res: any) => res.message || 'Назначен и.о.');
      if (r) reload();
    });
  }
  const mktBtn = container.querySelector('#btn_drama_go_market');
  if (mktBtn) mktBtn.addEventListener('click', () => onNavigateTab('staffmarket'));
  const stfBtn = container.querySelector('#btn_drama_go_staff');
  if (stfBtn) stfBtn.addEventListener('click', () => onNavigateTab('staff'));

  container.querySelectorAll('[data-resolve-id]').forEach((btn: any) => {
    btn.addEventListener('click', async () => {
      const targetType = btn.dataset.resolveType;
      const targetId = btn.dataset.resolveId;
      const action = btn.dataset.resolveAct;
      const r = await act(
        () => api('/club/drama/resolve', withT({ targetType, targetId, action })),
        (res: any) => res.message || 'Инцидент урегулирован'
      );
      if (r) reload();
    });
  });
}
