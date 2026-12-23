// Club management page (pgClub)
// Extracted from src/app_client.js and migrated to TypeScript.
import {
  renderClubDramaTab,
  renderPlayerConflictBadgesHtml,
  renderTopCoachDramaWidgets,
} from './club_drama_client.ts';

export function registerClientClub(__cliCtx: any) {
  Object.defineProperties(__cliCtx, {
    pgClub: { enumerable: true, configurable: true, get: () => pgClub }
  });

async function pgClub(app: any) {
  if (!__cliCtx.S.me) return location.hash = '#/login';
  const rSeq = __cliCtx.ROUTE_SEQ;
  const clubSeq = ++__cliCtx.CLUB_RENDER_SEQ;
  if (__cliCtx.S.me.role === 'club') {
    if (!__cliCtx.CLUB_TID) {
      let savedTid = '';
      try { savedTid = localStorage.getItem('rpl_club_tid') || ''; } catch (e: any) {}
      __cliCtx.CLUB_TID = savedTid || __cliCtx.S.me.teamId || '';
    }
    if (__cliCtx.CLUB_TID) {
      try { localStorage.setItem('rpl_club_tid', __cliCtx.CLUB_TID); } catch (e: any) {}
    }
  } else if (__cliCtx.S.me.role === 'admin') {
    const teamsAll = __cliCtx.S.st?.teams || [];
    if (!__cliCtx.CLUB_TID || (teamsAll.length && !teamsAll.some((t: any) => t.id === __cliCtx.CLUB_TID))) {
      const t = teamsAll.filter((t: any) => t.comp === 'rpl');
      __cliCtx.CLUB_TID = t[0]?.id || teamsAll[0]?.id || '';
    }
  }
  let q = __cliCtx.CLUB_TID ? '?teamId=' + encodeURIComponent(__cliCtx.CLUB_TID) : '';
  let c: any;
  try {
    c = await __cliCtx.api('/club' + q);
    if (rSeq !== __cliCtx.ROUTE_SEQ || clubSeq !== __cliCtx.CLUB_RENDER_SEQ || !app.isConnected) return;
  } catch (x: any) {
    if (rSeq !== __cliCtx.ROUTE_SEQ || clubSeq !== __cliCtx.CLUB_RENDER_SEQ || !app.isConnected) return;
    if (__cliCtx.S.me.role === 'club' && __cliCtx.S.me.teamId && __cliCtx.CLUB_TID && __cliCtx.CLUB_TID !== __cliCtx.S.me.teamId) {
      __cliCtx.CLUB_TID = __cliCtx.S.me.teamId;
      try { localStorage.setItem('rpl_club_tid', __cliCtx.CLUB_TID); } catch (e: any) {}
      q = '?teamId=' + encodeURIComponent(__cliCtx.CLUB_TID);
      try {
        c = await __cliCtx.api('/club' + q);
        if (rSeq !== __cliCtx.ROUTE_SEQ || clubSeq !== __cliCtx.CLUB_RENDER_SEQ || !app.isConnected) return;
      } catch (x2: any) {
        if (rSeq !== __cliCtx.ROUTE_SEQ || clubSeq !== __cliCtx.CLUB_RENDER_SEQ || !app.isConnected) return;
        app.innerHTML = `<div class="panel warn">${__cliCtx.e(x2.message)}</div>`;
        return;
      }
    } else if (__cliCtx.S.me.role === 'admin') {
      try {
        const freshState = await __cliCtx.api(__cliCtx.getStateApiUrl());
        if (rSeq !== __cliCtx.ROUTE_SEQ || clubSeq !== __cliCtx.CLUB_RENDER_SEQ || !app.isConnected) return;
        if (freshState) __cliCtx.S.st = freshState;
      } catch (e: any) {}
      const teamsAll = __cliCtx.S.st?.teams || [];
      const fallbackTid = teamsAll.find((t: any) => t.comp === 'rpl')?.id || teamsAll[0]?.id || '';
      if (fallbackTid && fallbackTid !== __cliCtx.CLUB_TID) {
        __cliCtx.CLUB_TID = fallbackTid;
        q = '?teamId=' + encodeURIComponent(__cliCtx.CLUB_TID);
        try {
          c = await __cliCtx.api('/club' + q);
          if (rSeq !== __cliCtx.ROUTE_SEQ || clubSeq !== __cliCtx.CLUB_RENDER_SEQ || !app.isConnected) return;
        } catch (x2: any) {
          if (rSeq !== __cliCtx.ROUTE_SEQ || clubSeq !== __cliCtx.CLUB_RENDER_SEQ || !app.isConnected) return;
          app.innerHTML = `<div class="panel warn">${__cliCtx.e(x2.message)}</div>`;
          return;
        }
      } else {
        app.innerHTML = `<div class="panel warn">${__cliCtx.e(teamsAll.length ? x.message : 'В базе данных пока нет клубов. Проверьте раздел «Админка».')}</div>`;
        return;
      }
    } else {
      app.innerHTML = `<div class="panel warn">${__cliCtx.e(x.message)}</div>`;
      return;
    }
  }
  if (__cliCtx.S.me.role === 'club' && c?.team?.id) {
    __cliCtx.CLUB_TID = c.team.id;
    try { localStorage.setItem('rpl_club_tid', c.team.id); } catch (e: any) {}
    if (c.team.id === __cliCtx.S.me.teamId && __cliCtx.S.st) {
      __cliCtx.S.st.clubNotifications = c.notifications || [];
      __cliCtx.S.st.unreadNotificationsCount = Number(c.unreadNotificationsCount || 0);
      __cliCtx.drawChrome();
    }
  }
  const withT = (o: any) => __cliCtx.CLUB_TID ? { ...o, teamId: __cliCtx.CLUB_TID } : o;
  __cliCtx.setTransferCooldown(c.team.id, c.transferCooldown);
  const isAdmin = __cliCtx.S.me?.role === 'admin';
  const logo = c.team.logo || __cliCtx.teamLogo(c.team.id);
  const famTeams = Array.isArray(c.familyTeams) && c.familyTeams.length > 1 ? c.familyTeams : [];
  if (!famTeams.length && __cliCtx.CT === 'family') __cliCtx.CT = 'squad';
  const familyBarHtml = famTeams.length ? `
    <div class="family-bar">
      <div style="font-size:12.5px;font-weight:700;color:var(--deep);white-space:nowrap">🏛 Команды клуба:</div>
      <div class="family-bar-list">
        ${famTeams.map((ft: any) => `
          <button type="button" class="family-chip ${ft.isCurrent ? 'on' : ''}" data-fam-jump="${__cliCtx.e(ft.id)}" title="${__cliCtx.e(ft.name)} · ${__cliCtx.e(ft.compName || '')}">
            ${ft.logo ? `<img src="${__cliCtx.e(ft.logo)}" alt="" onerror="this.style.display='none'">` : ''}
            <span>${__cliCtx.e(ft.name)}</span>
            <span class="family-chip-meta">${ft.squadCount}/${ft.squadMax} · ${ft.rosterCount}</span>
          </button>
        `).join('')}
      </div>
      <button type="button" class="btn sm ${__cliCtx.CT === 'family' ? 'on' : ''}" id="btn_fam_quick_open" style="white-space:nowrap">🔄 Перевод игроков</button>
    </div>` : '';
  const topRelSnap = c.relationships || null;
  const topDir = topRelSnap?.director || null;
  const topFavItems = Array.isArray(topRelSnap?.items) ? topRelSnap.items : (topRelSnap?.current ? [topRelSnap.current] : []);
  const topMaxFav = Number(topRelSnap?.maxFavorites || 2);
  const topDirKey = topDir?.directorKey || ('club_' + c.team.id);
  app.innerHTML = `
  <div class="panel club-hero">
    ${logo ? `<img class="t-logo xl" src="${logo}" alt="${__cliCtx.e(c.team.name)}"/>` : ''}
    <div style="flex:1">
      <div class="row" style="margin-bottom:6px;flex-wrap:wrap;gap:6px">
        <span class="tag">${__cliCtx.e(__cliCtx.compName(c.team.comp))}</span>
        ${c.team.hasOwner === false
          ? `<span class="tag" style="background:#eff6ff;color:#1d4ed8;border-color:#bfdbfe;font-weight:700" title="У клуба нет владельца: состав и тактику выбирает ИИ, техническое поражение не назначается">🤖 Без владельца (ИИ · без ТП)</span>`
          : `<span class="tag" style="background:#f0fdf4;color:#166534;border-color:#86efac;font-weight:700" title="Клуб с владельцем: обязательны заявка, штаб, состав и выезд (иначе ТП 0:3)">👤 С владельцем (контроль обязательств)</span>`}
        ${c.team.city ? `<span class="tag">${__cliCtx.e(c.team.city)}</span>` : ''}
        ${c.team.stadium ? `<button type="button" class="tag" data-open-stadium="${__cliCtx.e(c.team.stadiumId || c.team.id)}" title="Открыть паспорт стадиона" style="cursor:pointer">🏟 ${__cliCtx.e(c.team.stadium)}${c.team.stadiumInfo?.capacity ? ` · ${Number(c.team.stadiumInfo.capacity).toLocaleString('ru-RU')} м.` : ''}</button>` : ''}
        ${c.fanRating ? (() => { const fr = c.fanRating; const bad = fr.trend === 'falling' || fr.trend === 'decaying'; const up = fr.trend === 'rising'; return `<a href="#/leaders/peoples" class="tag" style="background:${bad ? '#fef2f2' : '#f0fdf4'};color:${bad ? '#991b1b' : '#166534'};border-color:${bad ? '#fca5a5' : '#86efac'};font-weight:700;text-decoration:none" title="Народный рейтинг клуба (${__cliCtx.e(fr.trendLabel || 'ровно')})">🔥 Народный рейтинг: ${Number(fr.score ?? 35)}/100${bad ? ' ↓' : up ? ' ↑' : ''}</a>`; })() : ''}
        ${isAdmin
          ? `<button type="button" id="btn_edit_club_rep" class="tag" style="background:#fef9c3;color:#854d0e;border-color:#fde047;font-weight:700;cursor:pointer" title="Изменить репутацию и народный рейтинг клуба">⭐ Репутация: ${Number(c.team.reputation ?? 60)}/100 ✏️</button>`
          : `<span class="tag" style="background:#fef9c3;color:#854d0e;border-color:#fde047;font-weight:700">⭐ Репутация: ${Number(c.team.reputation ?? 60)}/100</span>`}
        <span class="tag" style="background:${(c.budget || 0) < 0 ? '#fee2e2' : '#fef3c7'};color:${(c.budget || 0) < 0 ? '#991b1b' : '#92400e'};font-weight:800">💰 Бюджет: ${__cliCtx.e(c.formattedBudget || ((c.budget || 0) < 0 ? '-€' + Math.abs(Math.round(c.budget || 0)).toLocaleString('ru-RU') : '€' + Math.round(c.budget || 0).toLocaleString('ru-RU')))}</span>
      </div>
      <h1 style="margin:0">${__cliCtx.e(c.team.name)}</h1>
      <div class="row" style="gap:8px;align-items:center;flex-wrap:wrap;margin-top:8px">
        <span class="tag sm" style="background:#eff6ff;color:#1e40af;border-color:#bfdbfe;font-weight:700">👔 Генеральный директор</span>
        ${topDir?.isHuman ? `
          <button type="button" data-director-stats="${__cliCtx.e(topDirKey)}" style="background:none;border:0;padding:0;margin:0;cursor:pointer;font:inherit;font-size:15px;font-weight:800;color:#1d4ed8;text-decoration:underline;text-decoration-style:dotted;text-underline-offset:3px" title="Открыть статистику и сменить имя гендиректора">${__cliCtx.e(topDir.displayName || 'Руководитель клуба')}</button>
          ${topDir.telegramUsername ? `<span class="muted small">@${__cliCtx.e(String(topDir.telegramUsername).replace(/^@/, ''))}</span>` : ''}
        ` : `<span class="muted small" style="font-weight:600">ИИ-управление (владелец не назначен)</span>`}
        ${topFavItems.length ? `
          <span class="muted small">·</span>
          <span class="small" style="display:inline-flex;align-items:center;gap:5px;flex-wrap:wrap">
            <span class="muted">Любимчики (${topFavItems.length}/${topMaxFav}):</span>
            ${topFavItems.map((fv: any) => `<button type="button" data-player-stats="${__cliCtx.e(fv.playerId)}" class="tag sm" style="cursor:pointer;background:#fef3c7;color:#92400e;border-color:#fcd34d;font-weight:700">⭐ ${__cliCtx.e(fv.playerName)}</button>`).join('')}
          </span>
        ` : ''}
      </div>
    </div>
    ${__cliCtx.S.me.role === 'admin' ? `<select id="tsel" style="max-width:240px">${(__cliCtx.S.st?.teams || []).map((t: any) => `<option value="${t.id}" ${t.id === __cliCtx.CLUB_TID ? 'selected' : ''}>${__cliCtx.e(t.name)} (${__cliCtx.e(__cliCtx.compName(t.comp))})</option>`).join('')}</select>` : ''}
  </div>
  ${familyBarHtml}

  ${c.team.coach ? `
  <div class="panel coach-card" style="margin-bottom:16px">
    <div class="coach-header">
      <div class="coach-avatar">${__cliCtx.e((c.team.coach.name || 'Т').slice(0, 1))}</div>
      <div style="flex:1">
        <div class="row" style="gap:8px;margin-bottom:4px;flex-wrap:wrap">
          <span class="tag">Главный тренер</span>
          ${c.team.coach.age ? `<span class="tag">${__cliCtx.e(c.team.coach.nationality)}, ${c.team.coach.age} лет</span>` : `<span class="tag" style="background:#fee2e2;color:#991b1b;border-color:#fca5a5">Пост вакантен</span>`}
          ${isAdmin && c.team.coach.favoriteFormation ? `<span class="tag" style="background:#e0f2fe;color:#0369a1;border-color:#bae6fd">Любимая схема: ${__cliCtx.e(c.team.coach.favoriteFormation)}</span>` : ''}
          ${isAdmin && c.team.coach.styleTitle ? `<span class="tag" style="background:#fef3c7;color:#92400e;border-color:#fde68a">Стиль: ${__cliCtx.e(c.team.coach.styleTitle)}</span>` : ''}
        </div>
        <h2 style="margin:0">${!String(c.team.coach.id || '').startsWith('none_')
          ? `<button type="button" data-coach-stats="${__cliCtx.e(String(c.team.coach.id || '').startsWith('staff_') ? c.team.coach.id : 'coach_team_' + c.team.id)}" title="Открыть досье и статистику тренера" style="background:none;border:0;padding:0;margin:0;text-align:left;cursor:pointer;font:inherit;font-weight:800;color:inherit;text-decoration:underline;text-decoration-style:dotted;text-underline-offset:4px">${__cliCtx.e(c.team.coach.name)}</button>`
          : __cliCtx.e(c.team.coach.name)}</h2>
        ${isAdmin && (c.team.coach.styleDesc || c.team.coach.quote) ? `
          <div class="small muted" style="margin-top:6px;padding:6px 10px;background:var(--soft);border-radius:6px;border:1px dashed var(--line);line-height:1.4">
            <b>🔒 Особенности и манера тренера (видно только админу):</b> ${__cliCtx.e(c.team.coach.styleDesc || c.team.coach.quote)}
          </div>` : ''}
        ${renderTopCoachDramaWidgets(c, __cliCtx.e)}
      </div>
    </div>
  </div>` : ''}

  ${(c.team.staff && c.team.staff.filter((s: any) => s.role !== 'head').length) ? `
  <div class="panel" id="club_staff_panel" style="margin-bottom:16px">
    <div class="row sp" id="club_staff_hdr" style="margin-bottom:${__cliCtx.CLUB_STAFF_OPEN ? 10 : 0}px;cursor:pointer;gap:10px;align-items:center">
      <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
        <h3 style="margin:0">Тренерский и медицинский штаб (${c.team.staff.filter((s: any) => s.role !== 'head').length})</h3>
        <span class="muted small">${isAdmin ? 'Полные данные специалистов (режим администратора)' : 'Ассистенты, тренеры вратарей, физподготовка и врачи'}</span>
      </div>
      <button type="button" class="btn alt sm" id="btn_toggle_club_staff" style="white-space:nowrap">${__cliCtx.CLUB_STAFF_OPEN ? '▲ Свернуть' : '▼ Развернуть'}</button>
    </div>
    <div class="staff-grid" id="club_staff_grid" style="${__cliCtx.CLUB_STAFF_OPEN ? '' : 'display:none'}">
      ${c.team.staff.filter((s: any) => s.role !== 'head').map((s: any) => `
        <div class="staff-card">
          <div class="staff-avatar">${s.role === 'assistant' ? '📋' : s.role === 'gk' ? '🧤' : s.role === 'fitness' ? '⚡' : s.role === 'attack' ? '🎯' : s.role === 'set_pieces' ? '📐' : s.role === 'analyst' ? '📊' : s.role === 'doctor' ? '🩺' : '👔'}</div>
          <div style="flex:1;min-width:0">
            <div class="row" style="gap:6px;margin-bottom:4px">
              <span class="staff-role-badge ${s.role}">${__cliCtx.e(s.roleTitle || s.role)}</span>
              <span class="muted small">${s.age ? s.age + ' лет' : ''}${s.nationality ? ' · ' + __cliCtx.e(s.nationality) : ''}</span>
            </div>
            <div style="font-weight:700;font-size:14.5px;color:var(--ink)">
              <button type="button" data-coach-stats="${__cliCtx.e(s.id)}" title="Открыть профиль специалиста" style="background:none;border:0;padding:0;margin:0;text-align:left;cursor:pointer;font:inherit;font-weight:700;color:var(--deep);text-decoration:underline;text-decoration-style:dotted;text-underline-offset:3px">${__cliCtx.e(s.name)}</button>
            </div>
            ${isAdmin && s.specialty ? `<div class="small" style="color:var(--deep);margin-top:3px;font-weight:600">🔒 <b>Специализация:</b> ${__cliCtx.e(s.specialty)}</div>` : ''}
            ${isAdmin && s.bio ? `<div class="small muted" style="margin-top:3px;line-height:1.35;border-top:1px dashed var(--line);padding-top:3px">🔒 ${__cliCtx.e(s.bio)}</div>` : ''}
          </div>
        </div>
      `).join('')}
    </div>
  </div>` : ''}

  ${(c.campsSummary?.pendingInvitesCount || 0) > 0 && __cliCtx.CT !== 'camps' ? `
    <div class="panel" style="background:#fffbeb;border:1.5px solid #f59e0b;margin-bottom:14px;padding:12px 16px;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap">
      <div>
        <b style="color:#92400e">🏆 У клуба есть новые приглашения на зимний/летний турнир (${c.campsSummary.pendingInvitesCount})</b>
        <div class="small muted">Перейдите в раздел сборов и турниров, чтобы принять приглашение (с оплатой дороги) или отказаться.</div>
      </div>
      <button type="button" class="btn sm" id="btn_jump_camps">Открыть приглашения</button>
    </div>
  ` : ''}
  <div class="tabs">
    <button data-t="matches" class="${__cliCtx.CT === 'matches' ? 'on' : ''}">Матчи и тактика</button>
    <button data-t="stadium" class="${__cliCtx.CT === 'stadium' ? 'on' : ''}" style="${(c.stadiumMatchday?.motNeedActionCount || 0) > 0 && __cliCtx.CT !== 'stadium' ? 'background:#fefce8;color:#854d0e;font-weight:700;border-color:#f59e0b' : ''}">Стадион${(c.stadiumMatchday?.motNeedActionCount || 0) > 0 ? ` (${c.stadiumMatchday.motNeedActionCount})` : ''}</button>
    <button data-t="logistics" class="${__cliCtx.CT === 'logistics' ? 'on' : ''}" style="${(c.awayLogistics?.unplannedCount || 0) > 0 && __cliCtx.CT !== 'logistics' ? 'background:#fffbeb;color:#92400e;font-weight:700' : ''}">✈️ Выезд ${(c.awayLogistics?.unplannedCount || 0) ? `(${c.awayLogistics.unplannedCount})` : ''}</button>
    <button data-t="squad" class="${__cliCtx.CT === 'squad' ? 'on' : ''}">Состав и заявка (${c.squad.length}/${c.squadMax} · ${(c.roster || c.squad).length})</button>
    <button data-t="staff" class="${__cliCtx.CT === 'staff' ? 'on' : ''}" style="${(c.staffSlots || []).some((x: any) => x.required && !x.member) ? 'background:#fee2e2;color:#991b1b;font-weight:700' : (c.coachRequests?.pending?.length ? 'background:#fef3c7;color:#92400e;font-weight:700' : '')}">🧑‍🏫 Штаб ${(c.staffSlots || []).filter((x: any) => x.required && !x.member).length ? `(не хватает: ${(c.staffSlots || []).filter((x: any) => x.required && !x.member).length})` : (c.coachRequests?.pending?.length ? '(⏳ замена в штабе)' : '')}</button>
    <button data-t="stats" class="${__cliCtx.CT === 'stats' ? 'on' : ''}">📊 Статистика</button>
    ${famTeams.length ? `<button data-t="family" class="${__cliCtx.CT === 'family' ? 'on' : ''}">🔄 Перевод</button>` : ''}
    <button data-t="transfers" class="${__cliCtx.CT === 'transfers' ? 'on' : ''}">Трансферы ${((c.incomingTransfers?.length || 0) + (c.outgoingTransfers?.length || 0) + (c.scheduledTransfers?.length || 0)) ? `(${(c.incomingTransfers?.length || 0) + (c.outgoingTransfers?.length || 0) + (c.scheduledTransfers?.length || 0)})` : ''}</button>
    <button data-t="foreign" class="${__cliCtx.CT === 'foreign' ? 'on' : ''}" style="${c.foreignOffers?.length ? 'background:#dcfce7;color:#166534;font-weight:700' : ''}">🌍 Зарубежные предложения ${(c.foreignOffers?.length || c.scheduledForeignOffers?.length) ? `<span style="background:${c.foreignOffers?.length ? '#dc2626' : '#0284c7'};color:#fff;border-radius:10px;padding:2px 7px;font-size:11px;margin-left:4px">${(c.foreignOffers?.length || 0) + (c.scheduledForeignOffers?.length || 0)}</span>` : ''}</button>
    <button data-t="staffmarket" class="${__cliCtx.CT === 'staffmarket' ? 'on' : ''}" style="${(c.staffOffers?.incoming?.length) ? 'background:#dcfce7;color:#166534;font-weight:700' : ''}">🔄 Рынок тренеров ${((c.staffOffers?.incoming?.length || 0) + (c.staffOffers?.outgoing?.length || 0) + (c.coachWatchlist?.length || 0)) ? `(${((c.staffOffers?.incoming?.length || 0) + (c.staffOffers?.outgoing?.length || 0)) || ('✏️' + (c.coachWatchlist?.length || 0))})` : ''}</button>
    <button data-t="friendly" class="${__cliCtx.CT === 'friendly' ? 'on' : ''}">Товарищеские ${(c.friendly?.incoming?.length || 0) ? `(${c.friendly.incoming.length})` : ''}</button>
    <button data-t="camps" class="${__cliCtx.CT === 'camps' ? 'on' : ''}" style="${(c.campsSummary?.pendingInvitesCount || 0) > 0 && __cliCtx.CT !== 'camps' ? 'background:#fef3c7;color:#92400e;font-weight:700;border-color:#f59e0b' : ''}">🏕 Сборы и турниры ${(c.campsSummary?.pendingInvitesCount || 0) ? `(${c.campsSummary.pendingInvitesCount})` : (c.campsSummary?.campsCount ? `(${c.campsSummary.campsCount})` : '')}</button>
    <button data-t="sponsors" class="${__cliCtx.CT === 'sponsors' ? 'on' : ''}">💰 Спонсоры</button>
    <button data-t="finances" class="${__cliCtx.CT === 'finances' ? 'on' : ''}">🏦 VLF Банк</button>
    <button data-t="board_goals" class="${__cliCtx.CT === 'board_goals' ? 'on' : ''}" style="${!c.boardGoals?.record?.settled && (c.boardGoals?.summary?.leaguePlayed || 0) > 0 && (((c.boardGoals?.summary?.completedCount || 0) + (c.boardGoals?.summary?.onTrackCount || 0)) === 0 || ((c.boardGoals?.summary?.bonusTotalGoals || 0) > 0 && ((c.boardGoals?.summary?.bonusCompletedCount || 0) + (c.boardGoals?.summary?.bonusOnTrackCount || 0)) === 0)) && __cliCtx.CT !== 'board_goals' ? 'background:#fee2e2;color:#991b1b;font-weight:700;border-color:#fca5a5' : ''}">💼 Цели совета${c.boardGoals?.summary ? ` (${c.boardGoals.summary.completedCount}/${c.boardGoals.summary.totalGoals}${c.boardGoals.summary.bonusTotalGoals ? ` · +${c.boardGoals.summary.bonusCompletedCount}/${c.boardGoals.summary.bonusTotalGoals}` : ''})` : ''}</button>
    <button data-t="fines" class="${__cliCtx.CT === 'fines' ? 'on' : ''}">⚖️ КДК и Фэйр-плэй${(c.finesSummary?.finesCount || 0) > 0 ? ` (${c.finesSummary.finesCount})` : ''}</button>
    <button data-t="drama" class="${__cliCtx.CT === 'drama' ? 'on' : ''}" style="${(c.drama?.coachPressure?.status === 'brink' || (c.drama?.activeScandals?.length || 0) > 0) && __cliCtx.CT !== 'drama' ? 'background:#fee2e2;color:#991b1b;font-weight:700;border-color:#fca5a5' : ((c.drama?.attentionCount || 0) > 0 && __cliCtx.CT !== 'drama' ? 'background:#fffbeb;color:#92400e;font-weight:700' : '')}">🔥 Атмосфера${(c.drama?.attentionCount || 0) > 0 ? ` (${c.drama.attentionCount})` : ''}</button>
    <button data-t="community" class="${__cliCtx.CT === 'community' ? 'on' : ''}">🤝 Общество${(c.fanRating?.stats?.totalActions || 0) > 0 ? ` (${c.fanRating.stats.totalActions})` : ''}</button>
  </div>
  <div id="cb"></div>`;

  __cliCtx.$('#tsel') && (__cliCtx.$('#tsel').onchange = (ev: any) => { __cliCtx.CLUB_TID = ev.target.value; __cliCtx.refreshCornerLocksState(); pgClub(app); });
  __cliCtx.$('#btn_edit_club_rep') && (__cliCtx.$('#btn_edit_club_rep').onclick = () => __cliCtx.openClubReputationModal({
    team: c.team,
    fanPoints: c.fanRating?.score ?? c.team.fanPoints ?? 35,
    onSaved: () => pgClub(app)
  }));
  const staffHdrEl = __cliCtx.$('#club_staff_hdr');
  if (staffHdrEl) {
    staffHdrEl.onclick = () => {
      __cliCtx.CLUB_STAFF_OPEN = !__cliCtx.CLUB_STAFF_OPEN;
      const grid = __cliCtx.$('#club_staff_grid');
      const hdr = __cliCtx.$('#club_staff_hdr');
      const btn = __cliCtx.$('#btn_toggle_club_staff');
      if (grid) grid.style.display = __cliCtx.CLUB_STAFF_OPEN ? '' : 'none';
      if (hdr) hdr.style.marginBottom = __cliCtx.CLUB_STAFF_OPEN ? '10px' : '0';
      if (btn) btn.textContent = __cliCtx.CLUB_STAFF_OPEN ? '▲ Свернуть' : '▼ Развернуть';
    };
  }
  app.querySelectorAll('[data-t]').forEach((b: any) => b.onclick = () => { __cliCtx.CT = b.dataset.t; pgClub(app); });
  app.querySelectorAll('[data-fam-jump]').forEach((b: any) => b.onclick = () => {
    const tid = b.dataset.famJump;
    if (!tid) return;
    if (isAdmin || c.canSwitchFamily) {
      if (tid !== (__cliCtx.CLUB_TID || c.team.id)) {
        __cliCtx.CLUB_TID = tid;
        if (__cliCtx.S.me?.role === 'club') {
          try { localStorage.setItem('rpl_club_tid', __cliCtx.CLUB_TID); } catch (e: any) {}
        }
        __cliCtx.refreshCornerLocksState();
        pgClub(app);
      } else {
        __cliCtx.CT = 'family';
        pgClub(app);
      }
      return;
    }
    if (tid !== c.team.id) {
      __cliCtx.FAMILY_WB.leftId = c.team.id;
      __cliCtx.FAMILY_WB.rightId = tid;
    }
    __cliCtx.CT = 'family';
    pgClub(app);
  });
  __cliCtx.$('#btn_fam_quick_open') && (__cliCtx.$('#btn_fam_quick_open').onclick = () => {
    __cliCtx.CT = 'family';
    pgClub(app);
  });
  __cliCtx.$('#btn_jump_camps') && (__cliCtx.$('#btn_jump_camps').onclick = () => {
    __cliCtx.CT = 'camps';
    pgClub(app);
  });
  __cliCtx.$('#btn_jump_drama') && (__cliCtx.$('#btn_jump_drama').onclick = () => {
    __cliCtx.CT = 'drama';
    pgClub(app);
  });
  __cliCtx.$('#btn_jump_drama_inline') && (__cliCtx.$('#btn_jump_drama_inline').onclick = () => {
    __cliCtx.CT = 'drama';
    pgClub(app);
  });
  __cliCtx.$('#btn_go_staffmarket_vacant') && (__cliCtx.$('#btn_go_staffmarket_vacant').onclick = () => {
    __cliCtx.CT = 'staffmarket';
    __cliCtx.CT_STAFF = 'free';
    pgClub(app);
  });
  __cliCtx.$('#btn_promote_interim_top') && (__cliCtx.$('#btn_promote_interim_top').onclick = async () => {
    const r = await __cliCtx.act(() => __cliCtx.api('/club/drama/promote-interim', withT({})), (res: any) => res.message || 'Назначен и.о.');
    if (r) pgClub(app);
  });
  const cb = __cliCtx.$('#cb');

  if (__cliCtx.CT === 'squad') {
    const moraleMod = window.__RPL_MORALE__ || await __cliCtx.ensureMorale().catch(() => null);
    if (rSeq !== __cliCtx.ROUTE_SEQ || clubSeq !== __cliCtx.CLUB_RENDER_SEQ || !cb.isConnected) return;
    if (moraleMod?.syncGlobalCooldown) moraleMod.syncGlobalCooldown(c.playerTalkCooldown);
    if (window.__RPL_MORALE_CD_STOP__) { try { window.__RPL_MORALE_CD_STOP__(); } catch {} }
    const gp: Record<string, any> = { ВР: 0, ЛЗ: 1, ЦЗ: 2, ПЗ: 3, ЛП: 4, ОП: 5, ЦП: 6, АП: 7, ПП: 8, ЛВ: 9, ЦФ: 10, ПВ: 11 };
    const isRpl = c.team.comp === 'rpl' || c.team.comp === 'fnl';
    const limit = c.legionLimit || { inSquad: 12, onPitch: 7, label: '12+7' };
    const rosterList = [...(c.roster || c.squad || [])];
    const regList = [...(c.squad || [])];
    const curLegions = regList.filter((p: any) => p.isLegionnaire).length;
    const rw = c.registrationWindow || { isOpen: true, canEdit: true, inGracePeriod: false, label: 'Трансферное окно открыто', reason: 'Заявку на сезон можно свободно редактировать.' };
    const clubRoles = c.tactic?.roles || {};
    const roleShort: Record<string, any> = { captain: 'К', penalty: 'Пен.', freekickNear: 'Штр.(б)', freekickFar: 'Штр.(д)', freekickRight: 'Штр.(пр)', freekickLeft: 'Штр.(л)', cornerRight: 'Угл.(пр)', cornerLeft: 'Угл.(л)' };

    const winBg = rw.isOpen ? '#f0fdf4' : (rw.inGracePeriod ? '#fffbeb' : '#fef2f2');
    const winBorder = rw.isOpen ? '#86efac' : (rw.inGracePeriod ? '#fcd34d' : '#fca5a5');
    const winBadgeBg = rw.isOpen ? '#15803d' : (rw.inGracePeriod ? '#d97706' : '#b91c1c');
    const windowBanner = `
      <div class="panel" style="background:${winBg};border:1.5px solid ${winBorder};margin-bottom:12px">
        <div class="row sp" style="flex-wrap:wrap;gap:8px;align-items:center">
          <div>
            <b style="font-size:15px">📋 Окно заявки на сезон (максимум ${c.squadMax} игроков)</b>
            <div class="small muted" style="margin-top:4px;line-height:1.4">
              ${__cliCtx.e(rw.reason || 'Менять заявку на сезон можно во время трансферного окна и в течение 2 туров после его закрытия. Общий состав клуба не ограничен.')}
            </div>
          </div>
          <span class="tag" style="font-weight:700;background:${winBadgeBg};color:#fff">
            ${__cliCtx.e(rw.label)}
          </span>
        </div>
      </div>`;

    const legionBanner = isRpl ? `
      <div class="panel" style="background:${curLegions > limit.inSquad ? '#fef2f2' : '#f0fdf4'};border:1.5px solid ${curLegions > limit.inSquad ? '#f87171' : '#86efac'};margin-bottom:12px">
        <div class="row sp" style="flex-wrap:wrap;gap:8px">
          <div>
            <b style="font-size:15px">Лимит на легионеров (${c.team.comp === 'fnl' ? 'Первая лига' : 'РПЛ'}): ${limit.label}</b>
            <span class="muted small" style="margin-left:8px">(в заявке на сезон до ${limit.inSquad}, на поле до ${limit.onPitch}; общий состав клуба — без лимита)</span>
          </div>
          <span class="tag" style="font-weight:700;background:${curLegions > limit.inSquad ? '#b91c1c' : '#15803d'};color:#fff">
            Легионеров в заявке: ${curLegions} / ${limit.inSquad}
          </span>
        </div>
        <div class="small muted" style="margin-top:6px;line-height:1.4">
          ℹ️ Граждане стран <b>ЕАЭС и Белоруссии</b> (Белоруссия, Казахстан, Армения, Киргизия) под лимит не подпадают. Российский паспорт не спасает, если игрок уже сыграл за другую национальную сборную (он остаётся легионером).
        </div>
      </div>` : '';

    const squadSummary = isAdmin ? regList.reduce((acc: any, p: any) => {
      if (!p.available) acc.unavail++;
      else if (p.fatigue?.level === 'exhausted') acc.exhausted++;
      else if (p.fatigue?.level === 'tired') acc.tired++;
      else if (p.fatigue?.level === 'moderate') acc.moderate++;
      else acc.fresh++;
      return acc;
    }, { fresh: 0, moderate: 0, tired: 0, exhausted: 0, unavail: 0 }) : null;
    const readinessBanner = isAdmin && squadSummary ? `
      <div class="panel" style="margin-bottom:12px;padding:12px 14px">
        <div class="row sp" style="flex-wrap:wrap;gap:8px;align-items:center">
          <div>
            <b style="font-size:14px">🔒 🔋 Физическая готовность заявки на сезон (только админ)</b>
            ${c.fatigueRefDate ? `<span class="muted small" style="margin-left:6px">(на ближайший матч ${__cliCtx.fmtD(c.fatigueRefDate)})</span>` : ''}
          </div>
          <div class="row" style="gap:6px;flex-wrap:wrap">
            <span class="tag" style="background:#f0fdf4;color:#15803d;border-color:#86efac;font-weight:700">🔋 Готовы: ${squadSummary.fresh + squadSummary.moderate}</span>
            ${squadSummary.tired ? `<span class="tag" style="background:#fffbeb;color:#b45309;border-color:#fcd34d;font-weight:700">😓 Устали: ${squadSummary.tired}</span>` : ''}
            ${squadSummary.exhausted ? `<span class="tag" style="background:#fef2f2;color:#b91c1c;border-color:#fca5a5;font-weight:700">🔥 Истощены (нужен отдых): ${squadSummary.exhausted}</span>` : ''}
            ${squadSummary.unavail ? `<span class="tag" style="background:#fde8e6;color:#991b1b;border-color:#fca5a5;font-weight:700">🚫 Недоступны: ${squadSummary.unavail}</span>` : ''}
          </div>
        </div>
      </div>` : '';

    const moraleBanner = moraleMod ? moraleMod.renderClubMoraleBannerHtml(c) : '';
    const relSnap = c.relationships || null;
    const relCanPickFav = Boolean(relSnap && (relSnap.canChange || isAdmin));
    const relFavItems = Array.isArray(relSnap?.items) ? relSnap.items : (relSnap?.current ? [relSnap.current] : []);
    const relMaxFav = Number(relSnap?.maxFavorites || 2);
    const relHasFreeSlot = relFavItems.length < relMaxFav;
    const relationshipsBanner = relSnap ? `
      <div class="panel" style="margin-bottom:14px;padding:12px 16px;background:linear-gradient(180deg,#fffdf7,#ffffff);border:1px solid #fde68a">
        <div class="row sp" style="gap:12px;flex-wrap:wrap;align-items:center">
          <div style="flex:1;min-width:250px">
            <div class="row" style="gap:8px;align-items:center;flex-wrap:wrap">
              <b style="font-size:14.5px;color:#0f172a">🤝 Гендиректор и любимчики клуба (${relFavItems.length}/${relMaxFav})</b>
              <button type="button" data-director-stats="${__cliCtx.e(relSnap.director?.directorKey || ('club_' + c.id))}" class="tag sm" style="cursor:pointer;background:#eff6ff;color:#1e40af;border-color:#bfdbfe;font-weight:700" title="Открыть статистику, досье и редактирование имени гендиректора">
                👔 ${__cliCtx.e(relSnap.director?.displayName || 'Руководитель клуба')}${relSnap.director?.telegramUsername ? ` (@${__cliCtx.e(String(relSnap.director.telegramUsername).replace(/^@/, ''))})` : ''}
              </button>
            </div>
            <div class="small" style="margin-top:6px;color:#334155;line-height:1.45">
              ${relFavItems.length ? `
                <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center">
                  ${relFavItems.map((fv: any) => `
                    <span class="tag sm" style="background:#fef3c7;color:#92400e;border-color:#fcd34d;padding:4px 8px;display:inline-flex;align-items:center;gap:5px;flex-wrap:wrap">
                      <span>⭐</span>
                      <a href="javascript:void(0)" data-player-stats="${__cliCtx.e(fv.playerId)}" style="font-weight:800;color:#92400e">${__cliCtx.e(fv.playerName)}</a>
                      ${fv.pos ? `<span class="muted">(${__cliCtx.e(fv.pos)})</span>` : ''}
                      ${fv.isUnlocked
                        ? `<span style="color:#15803d;font-weight:700">· ✅ можно сменить</span>`
                        : (fv.unlockDateRu ? `<span class="muted" title="Менять любимчика можно только спустя 1,5 игрового года">· 🔒 с ${__cliCtx.e(fv.unlockDateRu)}</span>` : '')}
                      ${Number(fv.benchStreak || 0) >= 3 ? `<span style="color:#b91c1c;font-weight:700">· ⚠ ${fv.benchStreak} м. на скамейке</span>` : ''}
                    </span>
                  `).join('')}
                </div>
                <div class="muted" style="font-size:11px;margin-top:4px">Максимум ${relMaxFav} любимчика на клуб. Сменить выбранного любимчика можно только спустя 1,5 игрового года.</div>
              ` : `<span class="muted">Любимые игроки клуба пока не выбраны — можно выбрать до ${relMaxFav} футболистов (смена каждого возможна через 1,5 игрового года).</span>`}
            </div>
            ${!relSnap.canChange && relSnap.cooldownReason ? `<div class="muted" style="font-size:11px;margin-top:4px">${__cliCtx.e(relSnap.cooldownReason)}</div>` : ''}
          </div>
          <div class="row" style="gap:6px;flex-wrap:wrap;align-items:center">
            <span class="tag sm" style="background:#f0fdf4;color:#15803d;border-color:#86efac" title="Игроки состава, для которых текущий главный тренер — любимый">❤️ За тренера: <b>${Number(relSnap.playersLovingCurrentCoachCount || 0)}</b></span>
            <span class="tag sm" style="background:#eff6ff;color:#1d4ed8;border-color:#bfdbfe" title="Игроки состава, для которых вы — любимый гендиректор">🤝 За гендира: <b>${Number(relSnap.playersLovingCurrentDirectorCount || 0)}</b></span>
            <button type="button" class="btn sm" id="btn_pick_fav_player" ${!relCanPickFav ? `disabled title="${__cliCtx.e(relSnap.cooldownReason || 'Выбор недоступен')}"` : ''} style="background:#f59e0b;color:#fff;font-weight:700">
              ${relHasFreeSlot ? `⭐ Выбрать любимчика (${relFavItems.length}/${relMaxFav})` : `⭐ Сменить любимчика (${relFavItems.length}/${relMaxFav})`}
            </button>
          </div>
        </div>
      </div>` : '';

    const renderLoanLine = (p: any) => {
      const hasLoan = !!(p.loanFrom || p.loanUntil || p.loanUntilText || (p.loanTerm && /аренд/i.test(p.loanTerm)));
      if (!hasLoan) return '';
      const untilFormatted = p.loanUntil ? __cliCtx.fmtRuDate(p.loanUntil) : (p.loanUntilText || '');
      const gd = __cliCtx.getGameDate();
      const isExpired = !!(p.loanUntil && gd && p.loanUntil < gd);
      const cleanTerm = p.loanTerm && !/^аренда$/i.test(p.loanTerm.trim()) && !/обязательным выкупом/i.test(p.loanTerm) && (!untilFormatted || !p.loanTerm.includes(untilFormatted))
        ? p.loanTerm
        : '';
      return `<div class="small" style="color:#0369a1;font-weight:600;margin-top:3px;display:flex;align-items:center;gap:5px;flex-wrap:wrap">
        <span>🔄 В аренде${p.loanFrom ? ` из <b>${__cliCtx.e(p.loanFrom)}</b>` : ''}</span>
        ${untilFormatted
          ? `<span class="tag sm" style="${isExpired ? 'background:#fef2f2;color:#b91c1c;border-color:#fca5a5' : 'background:#e0f2fe;color:#0369a1;border-color:#7dd3fc'};font-weight:700">до ${__cliCtx.e(untilFormatted)}${isExpired ? ' (истекла)' : ''}</span>`
          : `<span class="tag sm" style="background:#f1f5f9;color:#475569;border-color:#cbd5e1">срок не указан</span>`}
        ${cleanTerm ? `<span class="muted">(${__cliCtx.e(cleanTerm)})</span>` : ''}
        ${isAdmin ? `<button type="button" class="btn alt sm" data-edit-loan="${p.id}" style="padding:1px 7px;font-size:11px;min-height:0;border-color:#7dd3fc;color:#0369a1;background:#fff" title="Изменить срок или условия аренды">✏️ Срок</button>` : ''}
      </div>${__cliCtx.formatClientLoanStatsHtml(p)}`;
    };

    const pendingSreqList = Array.isArray(c.squadEditRequests?.pending) ? c.squadEditRequests.pending : [];
    const pendingSreqByKey = new Map<string, any>(pendingSreqList.map((r: any) => [`${r.playerId}:${r.kind}`, r]));
    const renderPlayerRow = (p: any, mode: any) => {
      const pendingPosReq = pendingSreqByKey.get(`${p.id}:positions`);
      const pendingNatReq = pendingSreqByKey.get(`${p.id}:nation`);
      const leg = __cliCtx.resolveLegionBadge(p);
      const legTag = `<span class="tag" style="${leg.tagClass === 'legion' ? 'background:#fee2e2;color:#991b1b;border-color:#fca5a5' : (leg.tagClass === 'eaeu' ? 'background:#f0fdf4;color:#166534;border-color:#bbf7d0' : 'background:#eff6ff;color:#1e40af;border-color:#bfdbfe')}" title="${__cliCtx.e(leg.details || '')}">${__cliCtx.e(leg.label)}</span>`;
      const pRoleTags = Object.keys(roleShort).filter((k: any) => clubRoles[k] === p.id).map((k: any) => `<span class="tag" style="font-size:10px;background:#fef3c7;color:#92400e;border-color:#fcd34d;margin-left:4px">${roleShort[k]}</span>`).join('');
      const pRel = p.relationships || null;
      const isFavPlayer = Boolean(pRel?.isClubFavoritePlayer);
      const favPlayerTag = isFavPlayer ? `<span class="tag" style="font-size:10px;background:#fef3c7;color:#92400e;border-color:#f59e0b;margin-left:4px;font-weight:700" title="Любимый игрок гендиректора">⭐ Любимчик</span>` : '';
      const relMiniTags = pRel ? [
        pRel.favoriteCoach?.isCurrentClubCoach
          ? `<span class="tag" style="font-size:10px;background:#f0fdf4;color:#15803d;border-color:#86efac" title="Любимый тренер в вашем штабе: ${__cliCtx.e(pRel.favoriteCoach.name)}">❤️ ${__cliCtx.e(pRel.favoriteCoach.name)}</span>`
          : (pRel.favoriteCoach?.name ? `<span class="tag" style="font-size:10px;background:#f8fafc;color:#64748b;border-color:#e2e8f0" title="Любимый тренер игрока">❤️ ${__cliCtx.e(pRel.favoriteCoach.name)}</span>` : ''),
        pRel.favoriteDirector?.isCurrentClubDirector
          ? `<span class="tag" style="font-size:10px;background:#eff6ff;color:#1d4ed8;border-color:#bfdbfe" title="Считает вас любимым гендиректором (${Number(pRel.favoriteDirector.score || 0)}/100)">🤝 Гендир</span>`
          : ''
      ].filter(Boolean).join('') : '';
      const unavailWhy = p.unavailText || (p.banLeft > 0 ? 'дисквалификация' : 'травма');
      const ykStr = p.yellowText ? `ЖК: ${__cliCtx.e(p.yellowText)}` : (p.yellowCycle ? `ЖК: ${p.yellowCycle}/4` : '');
      const otherBanLine = (p.available && p.anyBanText) ? `<div class="small" style="color:#b91c1c;margin-top:2px">🟥 Дискв.: ${__cliCtx.e(p.anyBanText)}</div>` : '';
      const ykLine = ykStr ? `<div class="muted small" style="margin-top:2px">${ykStr}</div>` : '';
      const statusCell = isAdmin
        ? `${__cliCtx.renderFatigueBadge(p.fatigue, p.available, unavailWhy, { showDetail: true })}${otherBanLine}${ykLine}`
        : `${p.available ? '<span class="tag">готов</span>' : `<span class="tag" style="background:#fde8e6">${__cliCtx.e(unavailWhy)}</span>`}${otherBanLine}${ykLine}`;
      const moodBase = moraleMod
        ? moraleMod.renderMoodBadgeHtml(p.mood, { compact: false, showSummary: false })
        : (p.mood?.shortLabel ? `<span class="tag">${__cliCtx.e(p.mood.shortLabel)}</span>` : '<span class="tag">Спокоен</span>');
      const conflictTagsHtml = renderPlayerConflictBadgesHtml(p, __cliCtx.e);
      const moodCell = `${moodBase}${(relMiniTags || conflictTagsHtml) ? `<div style="display:flex;gap:4px;flex-wrap:wrap;margin-top:4px">${relMiniTags}${conflictTagsHtml}</div>` : ''}`;
      const talkBtnHtml = moraleMod ? moraleMod.renderTalkButtonHtml(p, c, { compact: true }) : '';
      const favBtnDisabled = !isFavPlayer && !relCanPickFav;
      const favBtnHtml = `<button type="button" class="btn alt sm" data-fav-player="${p.id}" ${favBtnDisabled ? `disabled title="${__cliCtx.e(relSnap?.cooldownReason || 'Выбор недоступен')}"` : `title="${isFavPlayer ? 'Текущий любимый игрок гендиректора' : 'Выбрать любимым игроком клуба'}"`} style="${isFavPlayer ? 'background:#fef3c7;border-color:#f59e0b;color:#92400e;font-weight:700' : 'border-color:#fde68a;color:#92400e'}">⭐</button>`;
      const regBadge = p.inRegistration
        ? '<span class="tag" style="background:#dcfce7;color:#166534;border-color:#86efac;font-weight:700">В заявке</span>'
        : '<span class="tag" style="background:#f1f5f9;color:#475569;border-color:#cbd5e1">В резерве</span>';
      const isLoaned = !!(p.loanFrom || p.loanUntil || p.loanUntilText || (p.loanTerm && /аренд/i.test(p.loanTerm)));
      const actionBtns = mode === 'reg'
        ? `<div class="row" style="gap:4px;flex-wrap:nowrap">
            ${talkBtnHtml}
            ${favBtnHtml}
            <button class="btn alt sm" data-reg-out="${p.id}" ${!rw.canEdit ? 'disabled title="Заявка закрыта"' : ''}>Снять с заявки</button>
          </div>`
        : `<div class="row" style="gap:4px;flex-wrap:nowrap">
            ${talkBtnHtml}
            ${favBtnHtml}
            ${p.inRegistration
              ? `<button class="btn alt sm" data-reg-out="${p.id}" ${!rw.canEdit ? 'disabled title="Заявка закрыта"' : ''}>Из заявки</button>`
              : `<button class="btn sm" data-reg-in="${p.id}" ${!rw.canEdit ? 'disabled title="Заявка закрыта"' : ''}>В заявку</button>`}
            ${isAdmin && !isLoaned ? `<button type="button" class="btn alt sm" data-edit-loan="${p.id}" style="border-color:#bae6fd;color:#0369a1" title="Настроить аренду и дату окончания">🔄 Аренда</button>` : ''}
            <button class="btn sm" data-terminate="${p.id}" data-pname="${__cliCtx.e(p.name)}" style="background:#fee2e2;color:#991b1b;border:1px solid #fca5a5" title="Разорвать контракт — игрок станет свободным агентом, со счёта клуба будет списано €100 000 (€0,1 млн)">Разорвать контракт</button>
          </div>`;
      return `<tr>
        <td class="l">
          <a href="javascript:void(0)" data-player-stats="${__cliCtx.e(p.id)}" style="color:inherit;font-weight:700">${__cliCtx.e(p.name)}</a>${pRoleTags}${favPlayerTag}
          ${mode === 'roster' ? `<div style="margin-top:3px">${regBadge}</div>` : ''}
          ${renderLoanLine(p)}
          ${(p.mandatoryBuyoutOnRplRetention || p.mandatoryBuyout) ? `<div class="small" style="color:#b45309;font-weight:600">🛡️ Обязат. выкуп: ${__cliCtx.e(p.buyoutFee || '€8.0M')} (${__cliCtx.e(p.loanCondition || 'при сохранении прописки в РПЛ')})</div>` : ''}
          ${p.sellOnPercent ? `<div class="small" style="color:#7c3aed;font-weight:600">🏷️ Sell-on clause ${p.sellOnPercent}% (${__cliCtx.e(p.sellOnClubName || 'бывшему клубу')})</div>` : ''}
        </td>
        <td><div class="row" style="gap:4px;align-items:center;justify-content:center;flex-wrap:nowrap">${__cliCtx.clientPosBadgeHtml(p)}<button type="button" class="btn alt sm" data-edit-pos="${p.id}" title="${isAdmin ? 'Настроить до 3 позиций игрока' : 'Отправить запрос администратору на смену позиций'}" style="padding:2px 6px;min-height:0;font-size:11px">✏️</button></div>${pendingPosReq ? `<div style="margin-top:3px"><span class="tag sm" style="background:#fffbeb;color:#92400e;border-color:#fcd34d;font-size:10.5px">⏳ Запрос: ${__cliCtx.e([pendingPosReq.nextPos, ...(pendingPosReq.nextAltPositions || [])].join('/'))} <button type="button" data-sreq-cancel="${__cliCtx.e(pendingPosReq.id)}" title="Отозвать запрос" style="border:0;background:transparent;color:#b45309;cursor:pointer;font-weight:800;padding:0 2px">✕</button></span></div>` : ''}</td>
        <td>${__cliCtx.age(p.born)}${__cliCtx.isBday(p.born) ? ' 🎂' : ''}</td>
        <td class="l">${legTag}<div style="margin-top:4px"><input class="nat-edit" list="nat_list" data-pid="${p.id}" value="${__cliCtx.e(p.nation || 'Россия')}" title="${isAdmin ? 'Страна (гражданство) — можно изменить' : 'Запросить смену гражданства через одобрение администратора'}" style="width:145px;padding:3px 6px;font-size:12.5px;min-height:0"></div>${pendingNatReq ? `<div style="margin-top:3px"><span class="tag sm" style="background:#fffbeb;color:#92400e;border-color:#fcd34d;font-size:10.5px">⏳ Запрос: ${__cliCtx.e(pendingNatReq.nextNation)} <button type="button" data-sreq-cancel="${__cliCtx.e(pendingNatReq.id)}" title="Отозвать запрос" style="border:0;background:transparent;color:#b45309;cursor:pointer;font-weight:800;padding:0 2px">✕</button></span></div>` : ''}</td>
        <td class="l">${moodCell}</td>
        ${isAdmin ? `<td class="l muted small" style="white-space:normal;max-width:260px">${__cliCtx.e(p.style)}</td>` : ''}
        <td class="l" ${isAdmin ? 'style="white-space:normal;min-width:165px"' : ''}>${statusCell}</td>
        <td>${actionBtns}</td>
      </tr>`;
    };
    const tooManyInReg = regList.length > c.squadMax;
    const tooManyLegions = isRpl && curLegions > limit.inSquad;
    const isLoanedPlayer = (p: any) => !!(p.loanFrom || p.loanUntil || p.loanUntilText || (p.loanTerm && /аренд/i.test(p.loanTerm)));
    const loanedInList = rosterList.filter(isLoanedPlayer);
    const ownedList = rosterList.filter((p: any) => !isLoanedPlayer(p));
    const loanedOutList = [...(c.loanedOut || [])];
    const filteredRoster = __cliCtx.ROSTER_LOAN_FILTER === 'loaned'
      ? loanedInList
      : __cliCtx.ROSTER_LOAN_FILTER === 'owned'
      ? ownedList
      : rosterList;
    const rosterEmptyMsg = __cliCtx.ROSTER_LOAN_FILTER === 'loaned'
      ? 'В составе нет игроков, взятых в аренду.'
      : __cliCtx.ROSTER_LOAN_FILTER === 'owned'
      ? 'В составе нет игроков на постоянном контракте.'
      : 'Общий состав клуба пуст.';
    cb.innerHTML = `
    ${windowBanner}
    ${legionBanner}
    ${readinessBanner}
    ${moraleBanner}
    ${relationshipsBanner}

    <div class="panel wrap">
      <div class="row sp" style="flex-wrap:wrap;gap:8px;margin-bottom:10px;align-items:center">
        <div>
          <h3 style="margin:0">📝 Заявка на сезон (${regList.length} / ${c.squadMax})</h3>
          <div class="muted small" style="margin-top:3px">В матчах могут участвовать только игроки из заявки на сезон (до ${c.squadMax} игроков). Остальные остаются в общем составе клуба.</div>
        </div>
        <span class="tag" style="font-weight:700;background:${c.squadSubmitted ? '#dcfce7;color:#166534' : '#fef3c7;color:#92400e'}">
          ${c.squadSubmitted ? '✅ Заявка подана' : '⏳ Черновик заявки'}
        </span>
      </div>
      ${tooManyInReg ? `<div style="margin-bottom:10px;padding:8px 12px;border-radius:6px;background:#fef2f2;border:1px solid #fca5a5;color:#991b1b;font-size:13px">⚠ В текущей заявке ${regList.length} игроков при максимуме ${c.squadMax}. Снимите лишних игроков с заявки перед подачей.</div>` : ''}
      <table><thead><tr><th class="l">Игрок</th><th>Поз.</th><th>Возраст</th><th class="l">Гражданство / Статус</th><th class="l">Настроение</th>${isAdmin ? '<th class="l">Стиль</th>' : ''}<th class="l">${isAdmin ? 'Готовность / Усталость' : 'Статус'}</th><th></th></tr></thead>
      <tbody>${regList.sort((a: any, b: any) => (gp[a.pos] ?? 9) - (gp[b.pos] ?? 9)).map((p: any) => renderPlayerRow(p, 'reg')).join('') || `<tr><td colspan="${isAdmin ? 8 : 7}" class="empty">Заявка на сезон пуста. Включите игроков из общего состава ниже.</td></tr>`}</tbody></table>
      <div class="row sp" style="margin-top:12px;flex-wrap:wrap;gap:8px;align-items:center">
        <button class="btn" id="subm" ${(!rw.canEdit || tooManyInReg || tooManyLegions) ? 'disabled' : ''}>Подать заявку на сезон (${regList.length}/${c.squadMax})</button>
        <span class="muted small">
          ${!rw.canEdit
            ? 'Редактирование и переподача заявки закрыты до следующего трансферного окна.'
            : (c.squadSubmitted ? 'Заявка подана. При изменении состава в рамках окна обновите и подтвердите заявку.' : 'Сформируйте список до 28 игроков и нажмите «Подать заявку на сезон».')}
        </span>
      </div>
    </div>

    <div class="panel">
      <div class="row sp" style="align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:8px">
        <div>
          <h3 style="margin:0">${isAdmin ? 'Добавить игроков в общий состав клуба' : 'Найти существующего игрока для состава / трансфера'}</h3>
          <p class="muted small" style="margin:4px 0 0">В общем составе клуба нет ограничения по числу игроков и легионеров.</p>
        </div>
        ${isAdmin ? `
        <div class="row" style="gap:4px">
          <button type="button" class="btn sm on" id="squad_tab_single" style="font-size:12px;padding:4px 10px">👤 По одному</button>
          <button type="button" class="btn sm alt" id="squad_tab_batch" style="font-size:12px;padding:4px 10px">📋 Добавить списком</button>
        </div>` : ''}
      </div>

      <div id="squad_single_wrap">
        <p class="muted small" style="margin:0 0 8px">
          ${isAdmin
            ? 'Начните вводить фамилию. Если игрока нет в базе, нажмите «Создать и добавить». Игрок из чужого клуба уйдёт на трансферное согласование.'
            : 'Начните вводить фамилию и выберите существующего игрока из базы. Игрок из чужого клуба уйдёт на трансферное согласование. Создавать новых игроков может только администратор.'}
        </p>
        <div class="row">
          <div class="sug" style="flex:1;min-width:240px">
            <input id="pn" placeholder="Начните вводить фамилию игрока из базы…" autocomplete="off">
            <div class="list" id="pl" hidden></div>
          </div>
          ${isAdmin ? `
          <select id="pp" style="width:90px">
            <option value="">поз.</option>
            ${Object.keys(gp).map((p: any) => `<option>${p}</option>`).join('')}
          </select>
          <input id="pnat" list="nat_list" placeholder="Страна (по умолчанию Россия)" autocomplete="off" style="width:190px;flex:1 1 150px">
          <button class="btn" id="padd">Создать и добавить</button>
          ` : ''}
        </div>
      </div>

      ${isAdmin ? `
      <div id="squad_batch_wrap" style="display:none;margin-top:10px">
        <p class="muted small" style="margin:0 0 6px">
          Вставьте список игроков — каждого с новой строки. Можно указать позицию через запятую (например: <code>Александр Соболев, ЦФ</code>) и страну (<code>Лукас Пакета, ЦП, Бразилия</code>). Все игроки попадут в общий состав клуба.
        </p>
        <textarea id="squad_batch_text" rows="5" style="width:100%;font-family:monospace;font-size:13px;padding:8px 10px;border-radius:6px;border:1px solid #cbd5e1;box-sizing:border-box" placeholder="Александр Соболев, ЦФ&#10;Матвей Сафонов, ВР&#10;Георгий Джикия, ЦЗ&#10;Квинси Промес, ЛВ&#10;Эдуард Сперцян, АП"></textarea>
        <div class="row sp" style="margin-top:8px;align-items:center;flex-wrap:wrap;gap:8px">
          <span class="muted small">💡 Каждый игрок с новой строки</span>
          <button class="btn" id="squad_batch_send" style="background:#2563eb;color:#fff">Добавить весь список в состав 🚀</button>
        </div>
      </div>` : ''}
      <div style="margin-top:8px">
        <label style="display:inline-flex;align-items:center;gap:6px;font-size:12.5px;cursor:pointer;margin:0">
          <input type="checkbox" id="padd_auto_reg" style="width:auto" ${rw.canEdit ? 'checked' : 'disabled'}>
          <span>Сразу включить в заявку на сезон (если окно открыто и есть место до ${c.squadMax})</span>
        </label>
      </div>
    </div>

    <div class="panel wrap">
      <div class="row sp" style="flex-wrap:wrap;gap:8px;margin-bottom:10px;align-items:center">
        <div>
          <h3 style="margin:0">👥 Общий состав клуба (${rosterList.length} игроков · без лимита)</h3>
          <div class="muted small" style="margin-top:3px">Все игроки клуба, включая арендованных (с указанием клуба и даты окончания аренды). 🎮 Игровое время: <b>${__cliCtx.e(__cliCtx.fmtRuDate(__cliCtx.getGameDate()))}</b>.</div>
        </div>
        <div class="row" style="gap:6px;flex-wrap:wrap;align-items:center">
          <button type="button" class="btn sm ${__cliCtx.ROSTER_LOAN_FILTER === 'all' ? 'on' : 'alt'}" data-roster-filter="all">Все (${rosterList.length})</button>
          <button type="button" class="btn sm ${__cliCtx.ROSTER_LOAN_FILTER === 'owned' ? 'on' : 'alt'}" data-roster-filter="owned">На контракте (${ownedList.length})</button>
          <button type="button" class="btn sm ${__cliCtx.ROSTER_LOAN_FILTER === 'loaned' ? 'on' : 'alt'}" data-roster-filter="loaned" style="${loanedInList.length ? 'border-color:#7dd3fc;color:#0369a1' : ''}">🔄 В аренде (${loanedInList.length})</button>
        </div>
      </div>
      <table><thead><tr><th class="l">Игрок</th><th>Поз.</th><th>Возраст</th><th class="l">Гражданство / Статус</th><th class="l">Настроение</th>${isAdmin ? '<th class="l">Стиль</th>' : ''}<th class="l">${isAdmin ? 'Готовность / Усталость' : 'Статус'}</th><th></th></tr></thead>
      <tbody>${filteredRoster.sort((a: any, b: any) => (gp[a.pos] ?? 9) - (gp[b.pos] ?? 9)).map((p: any) => renderPlayerRow(p, 'roster')).join('') || `<tr><td colspan="${isAdmin ? 8 : 7}" class="empty">${rosterEmptyMsg}</td></tr>`}</tbody></table>
      ${loanedOutList.length ? `
        <div style="margin-top:16px;padding-top:12px;border-top:1px dashed var(--line)">
          <div style="font-weight:700;font-size:14px;color:#0f172a;margin-bottom:8px">📤 Отданы в аренду в другие клубы (${loanedOutList.length})</div>
          <div style="display:flex;flex-direction:column;gap:6px">
            ${loanedOutList.sort((a: any, b: any) => (gp[a.pos] ?? 9) - (gp[b.pos] ?? 9)).map((p: any) => {
              const untilTxt = p.loanUntil ? __cliCtx.fmtRuDate(p.loanUntil) : (p.loanUntilText || '');
              const gd = __cliCtx.getGameDate();
              const isExp = !!(p.loanUntil && gd && p.loanUntil < gd);
              const loanBadgeLabel = untilTxt
                ? (p.loanTerm && /полсезона|сезон|года|лет/i.test(p.loanTerm)
                    ? (p.loanTerm.includes(untilTxt) ? p.loanTerm : `${p.loanTerm} (до ${untilTxt})`)
                    : `Аренда до ${untilTxt}`)
                : (p.loanTerm || 'В аренде');
              return `<div style="padding:8px 10px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px">
                <div class="row sp" style="flex-wrap:wrap;gap:6px">
                  <div class="row" style="gap:6px;align-items:center;flex-wrap:wrap">
                    ${__cliCtx.clientPosBadgeHtml(p)}
                    <a href="javascript:void(0)" data-player-stats="${__cliCtx.e(p.id)}" style="color:inherit;font-weight:700">${__cliCtx.e(p.name)}</a>
                    <span class="muted small">→ в клубе <b>${__cliCtx.e(p.loanedTo || 'Другой клуб')}</b></span>
                  </div>
                  <div class="row" style="gap:6px;align-items:center;flex-wrap:wrap">
                    <span class="tag sm" style="${untilTxt ? (isExp ? 'background:#fef2f2;color:#b91c1c;border-color:#fca5a5' : 'background:#e0f2fe;color:#0369a1;border-color:#7dd3fc') : 'background:#f1f5f9;color:#475569'};font-weight:700">🔄 ${__cliCtx.e(loanBadgeLabel)}${isExp ? ' (истекла)' : ''}</span>
                    ${(p.mandatoryBuyoutOnRplRetention || p.mandatoryBuyout) ? `<span class="tag sm" style="background:#fef3c7;color:#92400e">🛡️ Выкуп ${__cliCtx.e(p.buyoutFee || '€8.0M')}</span>` : ''}
                    <button type="button" class="btn alt sm" data-player-stats="${__cliCtx.e(p.id)}" style="padding:2px 7px;font-size:11px;min-height:0">📊 Статистика</button>
                    ${isAdmin ? `<button type="button" class="btn alt sm" data-edit-loan="${p.id}" style="padding:2px 7px;font-size:11px;min-height:0;border-color:#7dd3fc;color:#0369a1;background:#fff">✏️ Срок</button>` : ''}
                  </div>
                </div>
                ${__cliCtx.formatClientLoanStatsHtml(p, { scopeLabel: p.loanClubStats && p.loanClubStats.games > 0 ? `В ${p.loanedTo || 'аренде'}` : 'За сезон' })}
              </div>`;
            }).join('')}
          </div>
        </div>
      ` : ''}
    </div>

    <div class="panel" id="club_roles_panel">
      <h3 style="margin:0 0 6px">⭐ Капитан и штатные исполнители стандартов</h3>
      <p class="muted small" style="margin:0 0 12px">Назначенные игроки автоматически подставляются в тактику на матчи и получают соответствующие эпизоды в симуляции.</p>
      <div class="grid g2" style="gap:10px">
        ${[
          ['captain', '© Капитан команды'],
          ['penalty', '⚽ Пенальти'],
          ['freekickNear', '🎯 Ближний штрафной'],
          ['freekickFar', '🚀 Дальний штрафной'],
          ['freekickRight', '➡️ Штрафной справа'],
          ['freekickLeft', '⬅️ Штрафной слева'],
          ['cornerRight', '🚩 Угловой справа'],
          ['cornerLeft', '🏳️ Угловой слева']
        ].map(([rk, rlabel]: any) => {
          const curVal = (c.tactic?.roles && c.tactic.roles[rk]) || '';
          const opts = [...regList].sort((a: any, b: any) => (gp[a.pos] ?? 9) - (gp[b.pos] ?? 9)).map((p: any) =>
            `<option value="${__cliCtx.e(p.id)}" ${curVal === p.id ? 'selected' : ''}>${__cliCtx.e(__cliCtx.clientPosLabel(p))} · ${__cliCtx.e(p.name)}</option>`
          ).join('');
          return `<div>
            <label style="display:block;font-size:12.5px;font-weight:600;margin-bottom:4px">${rlabel}</label>
            <select class="club-role-pick" data-role="${rk}" style="width:100%"><option value="">— не назначен —</option>${opts}</select>
          </div>`;
        }).join('')}
      </div>
      <div class="row" style="margin-top:12px"><button class="btn" id="save_club_roles">Сохранить исполнителей</button></div>
    </div>
    `;

    cb.querySelectorAll('[data-roster-filter]').forEach((b: any) => b.onclick = () => {
      __cliCtx.ROSTER_LOAN_FILTER = b.dataset.rosterFilter || 'all';
      pgClub(app);
    });

    cb.querySelectorAll('[data-edit-loan]').forEach((b: any) => b.onclick = () => {
      const pid = b.dataset.editLoan;
      const pl = [...rosterList, ...regList, ...loanedOutList].find((x: any) => x.id === pid);
      if (pl) __cliCtx.openAdminLoanModal(pl, () => pgClub(app));
    });

    const sqTabSingle = __cliCtx.$('#squad_tab_single');
    if (sqTabSingle) {
      sqTabSingle.onclick = () => {
        sqTabSingle.className = 'btn sm on';
        if (__cliCtx.$('#squad_tab_batch')) __cliCtx.$('#squad_tab_batch').className = 'btn sm alt';
        if (__cliCtx.$('#squad_single_wrap')) __cliCtx.$('#squad_single_wrap').style.display = 'block';
        if (__cliCtx.$('#squad_batch_wrap')) __cliCtx.$('#squad_batch_wrap').style.display = 'none';
      };
    }
    const sqTabBatch = __cliCtx.$('#squad_tab_batch');
    if (sqTabBatch) {
      sqTabBatch.onclick = () => {
        sqTabBatch.className = 'btn sm on';
        if (__cliCtx.$('#squad_tab_single')) __cliCtx.$('#squad_tab_single').className = 'btn sm alt';
        if (__cliCtx.$('#squad_single_wrap')) __cliCtx.$('#squad_single_wrap').style.display = 'none';
        if (__cliCtx.$('#squad_batch_wrap')) __cliCtx.$('#squad_batch_wrap').style.display = 'block';
        __cliCtx.$('#squad_batch_text')?.focus();
      };
    }
    const sqBatchSend = __cliCtx.$('#squad_batch_send');
    if (sqBatchSend) {
      sqBatchSend.onclick = async () => {
        const text = (__cliCtx.$('#squad_batch_text')?.value || '').trim();
        if (!text) return __cliCtx.toast('Введите хотя бы одного игрока');
        sqBatchSend.disabled = true;
        sqBatchSend.textContent = 'Обрабатываю список игроков… ⏳';
        const r = await __cliCtx.act(() => __cliCtx.api('/club/squad/add-batch', withT({ rawText: text, register: !!__cliCtx.$('#padd_auto_reg')?.checked })));
        if (sqBatchSend.isConnected) {
          sqBatchSend.disabled = false;
          sqBatchSend.textContent = 'Добавить весь список в состав 🚀';
        }
        if (r && r.ok) {
          __cliCtx.toast(r.message);
          pgClub(app);
        }
      };
    }

    let t: any;
    const pnInp = __cliCtx.$('#pn');
    const plList = __cliCtx.$('#pl');
    if (pnInp && plList) {
      pnInp.oninput = () => {
        clearTimeout(t);
        t = setTimeout(async () => {
          if (!pnInp.isConnected || !plList.isConnected) return;
          const v = pnInp.value.trim();
          if (v.length < 2) { plList.hidden = true; return; }
          const r = await __cliCtx.api('/players/search?q=' + encodeURIComponent(v));
          if (!pnInp.isConnected || !plList.isConnected) return;
          plList.hidden = !r.length;
          plList.innerHTML = r.map((p: any) => `<div data-id="${p.id}" data-tid="${__cliCtx.e(p.teamId || '')}">${__cliCtx.e(p.name)} <span class="muted small">${p.pos} · ${__cliCtx.e(p.team)}</span></div>`).join('');
        }, 220);
      };

      plList.onclick = async (ev: any) => {
        const row = ev.target.closest('[data-id]');
        const id = row?.dataset.id;
        if (!id) return;
        plList.hidden = true;
        let adProof: any;
        const pTid = row.dataset.tid || '';
        const famIds = new Set([c.team.id, ...(famTeams || []).map((x: any) => x.id)]);
        if (__cliCtx.S.me?.role !== 'admin' && pTid && !famIds.has(pTid)) {
          adProof = await __cliCtx.ensureTransferAdProof('Заявка на трансфер игрока');
          if (!adProof) return;
        }
        const r = await __cliCtx.act(() => __cliCtx.api('/club/squad/add', withT({ playerId: id, register: !!__cliCtx.$('#padd_auto_reg')?.checked, ...(adProof ? { adProof } : {}) })));
        if (r) {
          if (r.transferCooldown) __cliCtx.setTransferCooldown(c.team.id, r.transferCooldown);
          else if (adProof) __cliCtx.applyLastTransferAdCooldown(c.team.id);
          __cliCtx.toast(r.message || (r.registered ? 'Игрок добавлен в состав и включён в заявку' : 'Игрок добавлен в общий состав'));
          pgClub(app);
        } else if (adProof) {
          __cliCtx.applyLastTransferAdCooldown(c.team.id);
        }
      };
    }
    const paddBtn = __cliCtx.$('#padd');
    if (paddBtn) {
      paddBtn.onclick = async () => {
        const n = (__cliCtx.$('#pn')?.value || '').trim();
        if (!n) return;
        paddBtn.disabled = true;
        paddBtn.textContent = 'Создаю карточку…';
        const r = await __cliCtx.act(() => __cliCtx.api('/club/squad/add', withT({ name: n, pos: __cliCtx.$('#pp')?.value || 'ЦП', nation: (__cliCtx.$('#pnat')?.value || '').trim(), register: !!__cliCtx.$('#padd_auto_reg')?.checked })));
        if (r) { __cliCtx.toast(r.message || (r.registered ? 'Игрок добавлен в состав и включён в заявку' : 'Игрок добавлен в общий состав')); pgClub(app); }
        else if (paddBtn.isConnected) { paddBtn.disabled = false; paddBtn.textContent = 'Создать и добавить'; }
      };
    }

    cb.querySelectorAll('[data-reg-in]').forEach((b: any) => b.onclick = async () => {
      const r = await __cliCtx.act(() => __cliCtx.api('/club/registration/toggle', withT({ playerId: b.dataset.regIn, inRegistration: true })));
      if (r) { __cliCtx.toast(r.message || 'Игрок включён в заявку на сезон'); pgClub(app); }
    });

    cb.querySelectorAll('[data-reg-out]').forEach((b: any) => b.onclick = async () => {
      const r = await __cliCtx.act(() => __cliCtx.api('/club/registration/toggle', withT({ playerId: b.dataset.regOut, inRegistration: false })));
      if (r) { __cliCtx.toast(r.message || 'Игрок снят с заявки на сезон'); pgClub(app); }
    });

    cb.querySelectorAll('[data-terminate]').forEach((b: any) => b.onclick = () => {
      const pname = b.dataset.pname || 'игроком';
      __cliCtx.confirmModal({
        title: 'Разорвать контракт с игроком',
        msg: `Разорвать контракт с ${pname}? Игрок покинет состав, будет снят с заявки на сезон и станет свободным агентом. Со счёта клуба будет автоматически списано €100 000 (0,1 млн €).`,
        okText: 'Разорвать (-€100 000)',
        onOk: async () => {
          const r = await __cliCtx.api('/club/contract/terminate', withT({ playerId: b.dataset.terminate }));
          if (r?.notification?.id) {
            __cliCtx.markClubNotifSeen(r.notification.id);
          }
          if (r?.notification && __cliCtx.S.me?.role === 'club' && (!__cliCtx.CLUB_TID || __cliCtx.CLUB_TID === __cliCtx.S.me.teamId) && __cliCtx.S.st) {
            __cliCtx.S.st.clubNotifications = [r.notification, ...(__cliCtx.S.st.clubNotifications || [])].slice(0, 15);
            __cliCtx.S.st.unreadNotificationsCount = Number(__cliCtx.S.st.unreadNotificationsCount || 0) + 1;
            __cliCtx.drawChrome();
          }
          __cliCtx.toast('💸 ' + (r?.notification?.message || r?.message || 'Контракт расторгнут. Списано €100 000 (0,1 млн €)'), 'deduct');
          pgClub(app);
        }
      });
    });

    cb.querySelectorAll('.nat-edit').forEach((inp: any) => {
      const orig = inp.value;
      inp.addEventListener('change', async () => {
        const v = inp.value.trim();
        if (!v || v === orig) { inp.value = orig; return; }
        const r = await __cliCtx.act(() => __cliCtx.api('/club/squad/nation', withT({ playerId: inp.dataset.pid, nation: v })));
        if (r) {
          __cliCtx.toast(r.message || (r.pendingApproval ? 'Запрос на смену гражданства отправлен администратору' : ('Страна изменена: ' + r.nation)));
        } else {
          inp.value = orig;
        }
        pgClub(app);
      });
    });
    cb.querySelectorAll('[data-sreq-cancel]').forEach((b: any) => {
      b.onclick = async (ev: any) => {
        ev.stopPropagation();
        const r = await __cliCtx.act(() => __cliCtx.api('/club/squad/edit-cancel', withT({ requestId: b.dataset.sreqCancel })), (x: any) => x.message || 'Запрос отозван');
        if (r) pgClub(app);
      };
    });

    const allClubPlayersMap = Object.fromEntries([...(c.roster || []), ...(c.squad || [])].map((pl: any) => [pl.id, pl]));
    cb.querySelectorAll('[data-player-talk]').forEach((btn: any) => {
      btn.onclick = () => {
        const pl = allClubPlayersMap[btn.dataset.playerTalk];
        if (!pl || !moraleMod) return;
        moraleMod.openPlayerTalkModal({
          player: pl,
          teamId: c.team.id,
          cooldown: c.playerTalkCooldown,
          onDone: () => pgClub(app)
        });
      };
    });
    if (moraleMod?.bindCooldownTimers) {
      window.__RPL_MORALE_CD_STOP__ = moraleMod.bindCooldownTimers(cb, c.playerTalkCooldown);
    }
    const pickFavoritePlayer = async (pid: string, replacePid?: string) => {
      if (!pid) return;
      const payload: any = { playerId: pid };
      if (replacePid) payload.replacePlayerId = replacePid;
      const r = await __cliCtx.act(() => __cliCtx.api('/club/favorite-player', withT(payload)));
      if (!r) return;
      __cliCtx.toast(r.message || 'Любимый игрок клуба выбран');
      pgClub(app);
    };
    const openFavPickerModal = (preselectPid?: string) => {
      const favIds = new Set(relFavItems.map((x: any) => x.playerId));
      const sorted = [...rosterList]
        .filter((pl: any) => !favIds.has(pl.id))
        .sort((a: any, b: any) => (gp[a.pos] ?? 9) - (gp[b.pos] ?? 9) || String(a.name).localeCompare(String(b.name), 'ru'));
      if (!sorted.length) return __cliCtx.toast('Нет доступных игроков в составе для добавления', true);
      const opts = sorted.map((pl: any) => `<option value="${__cliCtx.e(pl.id)}" ${preselectPid && pl.id === preselectPid ? 'selected' : ''}>${__cliCtx.e(pl.name)} (${__cliCtx.e(pl.pos || '—')}${pl.age ? `, ${pl.age} л.` : ''})</option>`).join('');
      const replaceBlock = !relHasFreeSlot ? `
        <div style="margin-top:10px">
          <label>Кого из текущих любимчиков заменить (${relFavItems.length}/${relMaxFav})</label>
          <select id="fav_pl_replace">
            ${relFavItems.map((fv: any) => {
              const disabledOpt = !fv.isUnlocked && !isAdmin;
              const label = `${fv.playerName} (${fv.pos || '—'}) — ${fv.isUnlocked ? 'можно сменить' : (isAdmin ? `админ · срок ${fv.unlockDateRu}` : `заблокирован до ${fv.unlockDateRu}`)}`;
              return `<option value="${__cliCtx.e(fv.playerId)}" ${disabledOpt ? 'disabled' : ''}>${__cliCtx.e(label)}</option>`;
            }).join('')}
          </select>
        </div>` : '';
      __cliCtx.modal(`<h3>⭐ Любимчики гендиректора (${relFavItems.length}/${relMaxFav})</h3>
        <p class="small muted" style="margin:0 0 10px">Всего можно иметь до <b>${relMaxFav}</b> любимых игроков. Каждый выбор закрепляется на <b>1,5 игрового года</b> — менять игрока чаще пользователь не может.</p>
        <label>Новый любимый игрок</label>
        <select id="fav_pl_sel">${opts}</select>
        ${replaceBlock}
        <div class="row sp" style="gap:8px;margin-top:14px">
          <button type="button" class="btn" id="fav_pl_save" style="background:#f59e0b;color:#fff">Назначить любимчиком</button>
          <button type="button" class="btn alt" id="fav_pl_cancel">Отмена</button>
        </div>`, (m: any, close: any) => {
        m.querySelector('#fav_pl_cancel').onclick = close;
        m.querySelector('#fav_pl_save').onclick = async () => {
          const pid = m.querySelector('#fav_pl_sel').value;
          const rpid = m.querySelector('#fav_pl_replace')?.value || '';
          if (!pid) return;
          close();
          await pickFavoritePlayer(pid, rpid || undefined);
        };
      });
    };
    cb.querySelectorAll('[data-fav-player]').forEach((btn: any) => {
      btn.onclick = () => {
        const pid = btn.dataset.favPlayer;
        if (!pid) return;
        if (relFavItems.some((x: any) => x.playerId === pid)) {
          return __cliCtx.toast('Этот игрок уже является вашим любимчиком');
        }
        if (relHasFreeSlot) {
          pickFavoritePlayer(pid);
        } else {
          openFavPickerModal(pid);
        }
      };
    });
    const pickFavBtn = cb.querySelector('#btn_pick_fav_player');
    if (pickFavBtn) {
      pickFavBtn.onclick = () => openFavPickerModal();
    }
    cb.querySelectorAll('[data-edit-pos]').forEach((btn: any) => {
      btn.onclick = () => {
        const pl = allClubPlayersMap[btn.dataset.editPos];
        if (!pl) return;
        const canEditGk = isAdmin;
        const allowedPrim = canEditGk || pl.pos === 'ВР' ? __cliCtx.CLIENT_POSES : __cliCtx.CLIENT_POSES.filter((x: any) => x !== 'ВР');
        const primOpts = (allowedPrim.includes(__cliCtx.clientNormPos(pl.pos)) ? allowedPrim : [__cliCtx.clientNormPos(pl.pos), ...allowedPrim])
          .map((pos: any) => `<option value="${pos}" ${__cliCtx.clientNormPos(pl.pos) === pos ? 'selected' : ''}>${pos}</option>`).join('');
        let selectedAlts = new Set(__cliCtx.clientPlayerPositions(pl).slice(1));
        __cliCtx.modal(`<h3>🧭 Позиции игрока: ${__cliCtx.e(pl.name)}</h3>
          <p class="small muted" style="margin:0 0 10px">Укажите основную позицию и до 2 дополнительных (всего до 3 позиций). На всех выбранных позициях игрок выступает в схеме без штрафа.</p>
          ${!isAdmin ? '<div class="small" style="margin:0 0 10px;padding:8px 10px;border-radius:8px;background:#fffbeb;border:1px solid #fcd34d;color:#92400e">⏳ Запрос на изменение позиций отправляется администратору и вступит в силу после одобрения.</div>' : ''}
          <label>Основная позиция</label>
          <select id="cp_pos">${primOpts}</select>
          <label style="margin-top:10px">Дополнительные позиции (до 2)</label>
          <div id="cp_alts" style="display:flex;flex-wrap:wrap;gap:6px;margin:6px 0 12px"></div>
          <div class="row sp" style="gap:8px;margin-top:12px">
            <button type="button" class="btn" id="cp_save">${isAdmin ? 'Сохранить' : 'Отправить запрос админу'}</button>
            <button type="button" class="btn alt" id="cp_cancel">Отмена</button>
          </div>`, (m: any) => {
          const posSel = m.querySelector('#cp_pos');
          const altsWrap = m.querySelector('#cp_alts');
          const renderAlts = () => {
            const prim = posSel.value;
            selectedAlts.delete(prim);
            const altPool = canEditGk || prim === 'ВР' ? __cliCtx.CLIENT_POSES : __cliCtx.CLIENT_POSES.filter((x: any) => x !== 'ВР');
            altsWrap.innerHTML = altPool.filter((x: any) => x !== prim).map((pos: any) => {
              const on = selectedAlts.has(pos);
              return `<button type="button" class="btn sm ${on ? '' : 'alt'}" data-alt-pos="${pos}" style="${on ? '' : 'opacity:.8'}">${on ? '✓ ' : ''}${pos}</button>`;
            }).join('');
            altsWrap.querySelectorAll('[data-alt-pos]').forEach((b: any) => {
              b.onclick = () => {
                const pos = b.dataset.altPos;
                if (selectedAlts.has(pos)) selectedAlts.delete(pos);
                else {
                  if (selectedAlts.size >= 2) return __cliCtx.toast('Можно выбрать до 2 дополнительных позиций (всего 3)', true);
                  selectedAlts.add(pos);
                }
                renderAlts();
              };
            });
          };
          renderAlts();
          posSel.onchange = renderAlts;
          m.querySelector('#cp_cancel').onclick = () => m.remove();
          m.querySelector('#cp_save').onclick = async () => {
            const r = await __cliCtx.act(
              () => __cliCtx.api('/club/squad/positions', withT({ playerId: pl.id, pos: posSel.value, altPositions: [...selectedAlts] })),
              (x: any) => x.message || (x.pendingApproval ? 'Запрос на изменение позиций отправлен администратору' : 'Позиции обновлены')
            );
            if (r) { m.remove(); pgClub(app); }
          };
        });
      };
    });

    __cliCtx.$('#subm') && (__cliCtx.$('#subm').onclick = async () => {
      const r = await __cliCtx.act(() => __cliCtx.api('/club/squad/submit', withT({})), (x: any) => x.message || 'Заявка на сезон подана');
      if (r) pgClub(app);
    });
    __cliCtx.$('#save_club_roles') && (__cliCtx.$('#save_club_roles').onclick = async () => {
      const roles: any = {};
      cb.querySelectorAll('.club-role-pick').forEach((sel: any) => {
        if (sel.value) roles[sel.dataset.role] = sel.value;
      });
      const r = await __cliCtx.act(() => __cliCtx.api('/club/roles', withT({ roles })), 'Капитан и исполнители стандартов сохранены');
      if (r) pgClub(app);
    });
    return;
  }

  if (__cliCtx.CT === 'family') {
    if (!famTeams.length) {
      cb.innerHTML = `<div class="panel"><div class="empty">У этого клуба нет связанных дублей или молодёжных команд.</div></div>`;
      return;
    }
    const rw = c.registrationWindow || { isOpen: true, canEdit: true, inGracePeriod: false, label: 'Трансферное окно открыто' };
    const fwPosGroup = (pos: any) => {
      if (pos === 'ВР') return 'GK';
      if (['ЦЗ', 'ЛЗ', 'ПЗ'].includes(pos)) return 'DEF';
      if (['ОП', 'ЦП', 'АП', 'ЛП', 'ПП'].includes(pos)) return 'MID';
      if (['ЛВ', 'ПВ', 'ЦФ'].includes(pos)) return 'ATT';
      return 'OTHER';
    };
    const famIdsSet = new Set(famTeams.map((x: any) => x.id));
    if (!famIdsSet.has(__cliCtx.FAMILY_WB.leftId)) __cliCtx.FAMILY_WB.leftId = c.team.id;
    if (!famIdsSet.has(__cliCtx.FAMILY_WB.rightId) || __cliCtx.FAMILY_WB.rightId === __cliCtx.FAMILY_WB.leftId) {
      __cliCtx.FAMILY_WB.rightId = (famTeams.find((x: any) => x.id !== __cliCtx.FAMILY_WB.leftId) || famTeams[0]).id;
    }
    const fwLeftTeam = famTeams.find((x: any) => x.id === __cliCtx.FAMILY_WB.leftId) || famTeams[0];
    const fwRightTeam = famTeams.find((x: any) => x.id === __cliCtx.FAMILY_WB.rightId) || famTeams[1] || famTeams[0];
    const renderFwColumn = (side: any, teamObj: any, otherTeamObj: any) => {
      if (!teamObj || !otherTeamObj) return '';
      const qStr = (side === 'left' ? __cliCtx.FAMILY_WB.leftQ : __cliCtx.FAMILY_WB.rightQ).trim().toLowerCase();
      const posF = side === 'left' ? __cliCtx.FAMILY_WB.leftPos : __cliCtx.FAMILY_WB.rightPos;
      const selSet = side === 'left' ? __cliCtx.FAMILY_WB.leftSel : __cliCtx.FAMILY_WB.rightSel;
      const validIds = new Set((teamObj.roster || []).map((p: any) => p.id));
      for (const id of [...selSet]) if (!validIds.has(id)) selSet.delete(id);
      const list = (teamObj.roster || []).filter((p: any) => {
        if (posF !== 'ALL' && fwPosGroup(p.pos) !== posF) return false;
        if (qStr && !String(p.name || '').toLowerCase().includes(qStr)) return false;
        return true;
      });
      const selectedCount = [...selSet].filter((id: any) => validIds.has(id)).length;
      const arrow = side === 'left' ? '→' : '←';
      const moveLabel = `${arrow} ${otherTeamObj.name}`;
      return `
        <div class="fw-col" data-fw-side="${side}">
          <div class="fw-col-head">
            <div class="row sp" style="gap:6px;align-items:center;flex-wrap:wrap">
              <div class="fw-tabs">
                ${famTeams.map((ft: any) => {
                  const isActive = ft.id === teamObj.id;
                  const isOther = ft.id === otherTeamObj.id;
                  return `<button type="button" class="fw-tab ${isActive ? 'on' : ''} ${isOther ? 'disabled-tab' : ''}" data-fw-pick="${side}:${__cliCtx.e(ft.id)}" ${isOther ? 'disabled title="Выбрана в соседней колонке"' : ''}>
                    <span>${__cliCtx.e(ft.name)}</span>
                    <span style="font-size:11px;opacity:.8">${ft.rosterCount}</span>
                  </button>`;
                }).join('')}
              </div>
              <span class="small muted" style="font-variant-numeric:tabular-nums">Заявка: <b>${teamObj.squadCount}/${teamObj.squadMax}</b>${teamObj.legionLimit ? ` · Лег. ${teamObj.legionCount}/${teamObj.legionLimit}` : ''}</span>
            </div>
            <div class="fw-filters">
              <input type="text" id="fw_q_${side}" value="${__cliCtx.e(side === 'left' ? __cliCtx.FAMILY_WB.leftQ : __cliCtx.FAMILY_WB.rightQ)}" placeholder="Поиск по фамилии…" autocomplete="off">
              <select id="fw_pos_${side}">
                <option value="ALL" ${posF === 'ALL' ? 'selected' : ''}>Все поз.</option>
                <option value="GK" ${posF === 'GK' ? 'selected' : ''}>Вратари</option>
                <option value="DEF" ${posF === 'DEF' ? 'selected' : ''}>Защитники</option>
                <option value="MID" ${posF === 'MID' ? 'selected' : ''}>Полузащита</option>
                <option value="ATT" ${posF === 'ATT' ? 'selected' : ''}>Нападающие</option>
              </select>
              <button type="button" class="btn alt sm" data-fw-selall="${side}" style="padding:4px 8px;font-size:11.5px;min-height:0">${selectedCount === list.length && list.length ? 'Снять' : 'Выбрать все'}</button>
            </div>
          </div>
          <div class="fw-list" id="fw_list_${side}">
            ${list.length ? list.map((p: any) => {
              const isChecked = selSet.has(p.id);
              const leg = __cliCtx.resolveLegionBadge(p);
              const legTxt = leg.tagClass === 'legion' ? 'Легионер' : (leg.tagClass === 'eaeu' ? 'ЕАЭС' : '');
              const shortDest = otherTeamObj.isMain ? 'В основу' : otherTeamObj.name;
              const btnTxt = side === 'left' ? `${shortDest} →` : `← ${shortDest}`;
              return `
                <div class="fw-item ${isChecked ? 'sel' : ''}">
                  <input type="checkbox" data-fw-chk="${side}:${p.id}" ${isChecked ? 'checked' : ''}>
                  ${__cliCtx.clientPosBadgeHtml(p)}
                  <div class="fw-info">
                    <div class="fw-name-line">
                      <span class="fw-name" title="${__cliCtx.e(p.name)}">${__cliCtx.e(p.name)}</span>
                      <span class="muted" style="font-size:11.5px">${__cliCtx.age(p.born)} л.</span>
                    </div>
                    <div class="fw-sub">
                      <span>${p.inRegistration ? 'в заявке' : 'в резерве'}</span>
                      ${legTxt ? `<span>· ${__cliCtx.e(legTxt)}</span>` : ''}
                      ${!p.available ? `<span style="color:#b91c1c">· ${__cliCtx.e(p.unavailText || 'недоступен')}</span>` : ''}
                    </div>
                  </div>
                  <button type="button" class="fw-move-btn" data-fw-one="${p.id}" data-fw-to="${__cliCtx.e(otherTeamObj.id)}" title="Перевести в «${__cliCtx.e(otherTeamObj.name)}» в 1 клик">${__cliCtx.e(btnTxt)}</button>
                </div>`;
            }).join('') : `<div class="muted small" style="padding:18px;text-align:center">Игроки не найдены</div>`}
          </div>
          <div class="fw-foot">
            <span class="small muted">Показано: <b>${list.length}</b> · Выбрано: <b>${selectedCount}</b></span>
            <button type="button" class="btn sm" data-fw-batch="${side}" data-fw-to="${__cliCtx.e(otherTeamObj.id)}" ${!selectedCount ? 'disabled' : ''}>${selectedCount ? `Перевести (${selectedCount}) ${moveLabel}` : `Отметьте игроков`}</button>
          </div>
        </div>`;
    };
    const winBadgeBg = rw.isOpen ? '#15803d' : (rw.inGracePeriod ? '#d97706' : '#b91c1c');
    cb.innerHTML = `
      <div class="family-wb" id="family_transfer_workbench" style="margin-top:0">
        <div class="row sp" style="gap:10px;flex-wrap:wrap;align-items:center">
          <div>
            <h3 style="margin:0">🔄 Перевод игроков: основа ↔ дубль / молодёжка</h3>
            <div class="muted small" style="margin-top:3px">Мгновенное перемещение игроков между командами клуба в 1 клик или списком, без заявок и комиссий.</div>
          </div>
          <div class="row" style="gap:8px;align-items:center;flex-wrap:wrap">
            <span class="tag" style="font-weight:700;background:${winBadgeBg};color:#fff">${__cliCtx.e(rw.label)}</span>
            <button type="button" class="btn alt sm" id="fw_swap_btn" title="Поменять колонки местами">⇄ Поменять местами</button>
          </div>
        </div>
        <div style="margin-top:10px">
          <label style="display:inline-flex;align-items:center;gap:6px;font-size:12.5px;cursor:pointer;margin:0">
            <input type="checkbox" id="fw_autoreg" style="width:auto" ${(__cliCtx.FAMILY_WB.autoReg && (rw.canEdit || isAdmin)) ? 'checked' : ''} ${(!rw.canEdit && !isAdmin) ? 'disabled' : ''}>
            <span>Сразу включать переведённых игроков в заявку на сезон принимающей команды (если есть место и лимит)</span>
          </label>
        </div>
        <div class="family-wb-grid">
          ${renderFwColumn('left', fwLeftTeam, fwRightTeam)}
          ${renderFwColumn('right', fwRightTeam, fwLeftTeam)}
        </div>
      </div>`;

    const runFamilyTransfer = async (playerIds: any, toTeamId: any, triggerBtn: any = null) => {
      if (!playerIds?.length || !toTeamId) return;
      __cliCtx.FAMILY_WB.leftScroll = __cliCtx.$('#fw_list_left')?.scrollTop || 0;
      __cliCtx.FAMILY_WB.rightScroll = __cliCtx.$('#fw_list_right')?.scrollTop || 0;
      if (triggerBtn) triggerBtn.disabled = true;
      const autoRegEl = __cliCtx.$('#fw_autoreg');
      const register = autoRegEl ? !!autoRegEl.checked : !!__cliCtx.FAMILY_WB.autoReg;
      const r = await __cliCtx.act(() => __cliCtx.api('/club/family/transfer', withT({ playerIds, toTeamId, register })), (res: any) => res.message || 'Перевод выполнен');
      if (r) {
        for (const id of playerIds) {
          __cliCtx.FAMILY_WB.leftSel.delete(id);
          __cliCtx.FAMILY_WB.rightSel.delete(id);
        }
        await pgClub(app);
        if (__cliCtx.$('#fw_list_left')) __cliCtx.$('#fw_list_left').scrollTop = __cliCtx.FAMILY_WB.leftScroll || 0;
        if (__cliCtx.$('#fw_list_right')) __cliCtx.$('#fw_list_right').scrollTop = __cliCtx.FAMILY_WB.rightScroll || 0;
      } else if (triggerBtn) {
        triggerBtn.disabled = false;
      }
    };
    const refreshFwColumnDom = (side: any) => {
      const teamObj = side === 'left' ? fwLeftTeam : fwRightTeam;
      const otherTeamObj = side === 'left' ? fwRightTeam : fwLeftTeam;
      const col = cb.querySelector(`[data-fw-side="${side}"]`);
      if (!teamObj || !otherTeamObj || !col) return;
      const qStr = (side === 'left' ? __cliCtx.FAMILY_WB.leftQ : __cliCtx.FAMILY_WB.rightQ).trim().toLowerCase();
      const posF = side === 'left' ? __cliCtx.FAMILY_WB.leftPos : __cliCtx.FAMILY_WB.rightPos;
      const selSet = side === 'left' ? __cliCtx.FAMILY_WB.leftSel : __cliCtx.FAMILY_WB.rightSel;
      const list = (teamObj.roster || []).filter((p: any) => {
        if (posF !== 'ALL' && fwPosGroup(p.pos) !== posF) return false;
        if (qStr && !String(p.name || '').toLowerCase().includes(qStr)) return false;
        return true;
      });
      const validIds = new Set((teamObj.roster || []).map((p: any) => p.id));
      const selectedCount = [...selSet].filter((id: any) => validIds.has(id)).length;
      const listEl = col.querySelector(`#fw_list_${side}`);
      const footEl = col.querySelector('.fw-foot');
      const selAllBtn = col.querySelector(`[data-fw-selall="${side}"]`);
      if (listEl) {
        listEl.innerHTML = list.length ? list.map((p: any) => {
          const isChecked = selSet.has(p.id);
          const leg = __cliCtx.resolveLegionBadge(p);
          const legTxt = leg.tagClass === 'legion' ? 'Легионер' : (leg.tagClass === 'eaeu' ? 'ЕАЭС' : '');
          const shortDest = otherTeamObj.isMain ? 'В основу' : otherTeamObj.name;
          const btnTxt = side === 'left' ? `${shortDest} →` : `← ${shortDest}`;
          return `
            <div class="fw-item ${isChecked ? 'sel' : ''}">
              <input type="checkbox" data-fw-chk="${side}:${p.id}" ${isChecked ? 'checked' : ''}>
              ${__cliCtx.clientPosBadgeHtml(p)}
              <div class="fw-info">
                <div class="fw-name-line">
                  <span class="fw-name" title="${__cliCtx.e(p.name)}">${__cliCtx.e(p.name)}</span>
                  <span class="muted" style="font-size:11.5px">${__cliCtx.age(p.born)} л.</span>
                </div>
                <div class="fw-sub">
                  <span>${p.inRegistration ? 'в заявке' : 'в резерве'}</span>
                  ${legTxt ? `<span>· ${__cliCtx.e(legTxt)}</span>` : ''}
                  ${!p.available ? `<span style="color:#b91c1c">· ${__cliCtx.e(p.unavailText || 'недоступен')}</span>` : ''}
                </div>
              </div>
              <button type="button" class="fw-move-btn" data-fw-one="${p.id}" data-fw-to="${__cliCtx.e(otherTeamObj.id)}" title="Перевести в «${__cliCtx.e(otherTeamObj.name)}» в 1 клик">${__cliCtx.e(btnTxt)}</button>
            </div>`;
        }).join('') : `<div class="muted small" style="padding:18px;text-align:center">Игроки не найдены</div>`;
        bindFwListEvents(col);
      }
      if (selAllBtn) {
        selAllBtn.textContent = selectedCount === list.length && list.length ? 'Снять' : 'Выбрать все';
      }
      if (footEl) {
        const arrow = side === 'left' ? '→' : '←';
        const moveLabel = `${arrow} ${otherTeamObj.name}`;
        footEl.innerHTML = `
          <span class="small muted">Показано: <b>${list.length}</b> · Выбрано: <b>${selectedCount}</b></span>
          <button type="button" class="btn sm" data-fw-batch="${side}" data-fw-to="${__cliCtx.e(otherTeamObj.id)}" ${!selectedCount ? 'disabled' : ''}>${selectedCount ? `Перевести (${selectedCount}) ${moveLabel}` : `Отметьте игроков`}</button>`;
        const batchBtn = footEl.querySelector('[data-fw-batch]');
        if (batchBtn) batchBtn.onclick = () => {
          const ids = [...selSet].filter((id: any) => validIds.has(id));
          if (ids.length) runFamilyTransfer(ids, batchBtn.dataset.fwTo, batchBtn);
        };
      }
    };
    const bindFwListEvents = (scope: any) => {
      scope.querySelectorAll('[data-fw-chk]').forEach((chk: any) => chk.onchange = () => {
        const [side, pid] = chk.dataset.fwChk.split(':');
        const set = side === 'left' ? __cliCtx.FAMILY_WB.leftSel : __cliCtx.FAMILY_WB.rightSel;
        if (chk.checked) set.add(pid); else set.delete(pid);
        const curScroll = __cliCtx.$(`#fw_list_${side}`)?.scrollTop || 0;
        refreshFwColumnDom(side);
        if (__cliCtx.$(`#fw_list_${side}`)) __cliCtx.$(`#fw_list_${side}`).scrollTop = curScroll;
      });
      scope.querySelectorAll('[data-fw-one]').forEach((b: any) => b.onclick = () => {
        runFamilyTransfer([b.dataset.fwOne], b.dataset.fwTo, b);
      });
    };
    if (__cliCtx.$('#fw_list_left')) __cliCtx.$('#fw_list_left').scrollTop = __cliCtx.FAMILY_WB.leftScroll || 0;
    if (__cliCtx.$('#fw_list_right')) __cliCtx.$('#fw_list_right').scrollTop = __cliCtx.FAMILY_WB.rightScroll || 0;
    __cliCtx.$('#fw_swap_btn') && (__cliCtx.$('#fw_swap_btn').onclick = () => {
      const tmpId = __cliCtx.FAMILY_WB.leftId; __cliCtx.FAMILY_WB.leftId = __cliCtx.FAMILY_WB.rightId; __cliCtx.FAMILY_WB.rightId = tmpId;
      const tmpQ = __cliCtx.FAMILY_WB.leftQ; __cliCtx.FAMILY_WB.leftQ = __cliCtx.FAMILY_WB.rightQ; __cliCtx.FAMILY_WB.rightQ = tmpQ;
      const tmpP = __cliCtx.FAMILY_WB.leftPos; __cliCtx.FAMILY_WB.leftPos = __cliCtx.FAMILY_WB.rightPos; __cliCtx.FAMILY_WB.rightPos = tmpP;
      const tmpS = __cliCtx.FAMILY_WB.leftSel; __cliCtx.FAMILY_WB.leftSel = __cliCtx.FAMILY_WB.rightSel; __cliCtx.FAMILY_WB.rightSel = tmpS;
      pgClub(app);
    });
    __cliCtx.$('#fw_autoreg') && (__cliCtx.$('#fw_autoreg').onchange = (ev: any) => { __cliCtx.FAMILY_WB.autoReg = !!ev.target.checked; });
    cb.querySelectorAll('[data-fw-pick]').forEach((b: any) => b.onclick = () => {
      const [side, tid] = b.dataset.fwPick.split(':');
      if (side === 'left') { __cliCtx.FAMILY_WB.leftId = tid; __cliCtx.FAMILY_WB.leftSel.clear(); }
      else { __cliCtx.FAMILY_WB.rightId = tid; __cliCtx.FAMILY_WB.rightSel.clear(); }
      pgClub(app);
    });
    const bindFwFilter = (side: any) => {
      const qInp = __cliCtx.$(`#fw_q_${side}`);
      const pSel = __cliCtx.$(`#fw_pos_${side}`);
      if (qInp) qInp.oninput = () => {
        if (side === 'left') __cliCtx.FAMILY_WB.leftQ = qInp.value;
        else __cliCtx.FAMILY_WB.rightQ = qInp.value;
        refreshFwColumnDom(side);
      };
      if (pSel) pSel.onchange = () => {
        if (side === 'left') __cliCtx.FAMILY_WB.leftPos = pSel.value;
        else __cliCtx.FAMILY_WB.rightPos = pSel.value;
        refreshFwColumnDom(side);
      };
    };
    bindFwFilter('left');
    bindFwFilter('right');
    bindFwListEvents(cb);
    cb.querySelectorAll('[data-fw-selall]').forEach((b: any) => b.onclick = () => {
      const side = b.dataset.fwSelall;
      const teamObj = side === 'left' ? fwLeftTeam : fwRightTeam;
      if (!teamObj) return;
      const qStr = (side === 'left' ? __cliCtx.FAMILY_WB.leftQ : __cliCtx.FAMILY_WB.rightQ).trim().toLowerCase();
      const posF = side === 'left' ? __cliCtx.FAMILY_WB.leftPos : __cliCtx.FAMILY_WB.rightPos;
      const set = side === 'left' ? __cliCtx.FAMILY_WB.leftSel : __cliCtx.FAMILY_WB.rightSel;
      const visible = (teamObj.roster || []).filter((p: any) => (posF === 'ALL' || fwPosGroup(p.pos) === posF) && (!qStr || String(p.name || '').toLowerCase().includes(qStr)));
      const allSelected = visible.length > 0 && visible.every((p: any) => set.has(p.id));
      if (allSelected) visible.forEach((p: any) => set.delete(p.id));
      else visible.forEach((p: any) => set.add(p.id));
      const curScroll = __cliCtx.$(`#fw_list_${side}`)?.scrollTop || 0;
      refreshFwColumnDom(side);
      if (__cliCtx.$(`#fw_list_${side}`)) __cliCtx.$(`#fw_list_${side}`).scrollTop = curScroll;
    });
    cb.querySelectorAll('[data-fw-batch]').forEach((b: any) => b.onclick = () => {
      const side = b.dataset.fwBatch;
      const set = side === 'left' ? __cliCtx.FAMILY_WB.leftSel : __cliCtx.FAMILY_WB.rightSel;
      const ids = [...set];
      if (!ids.length) return;
      runFamilyTransfer(ids, b.dataset.fwTo, b);
    });
    return;
  }

  if (__cliCtx.CT === 'staff') {
    const slots = c.staffSlots || [];
    const miss = slots.filter((x: any) => x.required && !x.member);
    const lastRejectedByRole: any = {};
    const seenRejRoles = new Set();
    for (const r of (c.coachRequests?.history || [])) {
      const rr = r?.role || 'head';
      if (seenRejRoles.has(rr)) continue;
      seenRejRoles.add(rr);
      if (r.status === 'rejected') lastRejectedByRole[rr] = r;
    }
    cb.innerHTML = `
    <div class="panel">
      <div class="row sp" style="flex-wrap:wrap;gap:8px;margin-bottom:6px">
        <h3 style="margin:0">Главный тренер и тренерский штаб</h3>
        <div class="row" style="gap:6px;flex-wrap:wrap">
          <button type="button" class="btn sm alt" id="btn_go_staffmarket_wl">✏️ На карандаше тренеров (${(c.coachWatchlist || []).length})</button>
          <button type="button" class="btn sm alt" id="btn_go_staffmarket_free">🆓 Свободные тренеры (${c.freeCoachesCount || 0})</button>
        </div>
      </div>
      <p class="muted small" style="margin:0 0 10px">Для назначения специалиста укажите его ФИО или пригласите тренера через «Рынок тренеров» (включая список «На карандаше» и свободных специалистов). Если специалист не справляется — его можно <b>отправить в отставку</b> (компенсация €100 000 / 0,1 млн €, специалист выйдет на рынок свободных тренеров).</p>
      ${miss.length
        ? `<div style="font-size:13px;color:#991b1b;background:#fef2f2;border:1px solid #fecaca;border-radius:6px;padding:8px 12px;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">
            <span>⚠ Штаб не укомплектован — перед матчем команде будет засчитано техническое поражение 0:3. Не хватает: <b>${miss.map((x: any) => __cliCtx.e(x.title)).join(', ')}</b>.</span>
            ${miss.some((x: any) => x.role === 'head') && c.drama?.hasAssistantForInterim ? `<button type="button" class="btn sm" id="btn_staff_promote_interim" style="white-space:nowrap">📋 Назначить ассистента и.о. (€0)</button>` : ''}
          </div>`
        : `<div style="font-size:13px;color:#166534;background:#f0fdf4;border:1px solid #bbf7d0;border-radius:6px;padding:8px 12px">✓ Обязательные должности заполнены.</div>`}
    </div>
    <div class="panel">
      <details>
        <summary style="cursor:pointer;font-weight:700">➕ Создать свою должность в штабе</summary>
        <p class="muted small" style="margin:6px 0">Например: скаут, психолог, видеоаналитик, реабилитолог. Профильный специалист на любой должности влияет на командное восстановление, подготовку к сопернику, расчёты движка и отображается в трансляциях.</p>
        <div class="row" style="gap:8px;flex-wrap:wrap">
          <div style="flex:0.4;min-width:60px"><label class="small muted">Значок</label><input id="nr_icon" maxlength="4" placeholder="🔍" style="width:100%"></div>
          <div style="flex:2;min-width:200px"><label class="small muted">Название должности</label><input id="nr_title" maxlength="50" placeholder="Напр. Главный скаут" style="width:100%"></div>
        </div>
        <label class="small muted" style="margin-top:6px">Чем занимается (необязательно)</label>
        <input id="nr_desc" maxlength="200" placeholder="Поиск игроков, анализ соперников…" style="width:100%">
        <div class="row" style="margin-top:8px"><button class="btn sm" id="nr_go">Создать должность</button></div>
      </details>
    </div>
    ${slots.map((x: any) => `
    <div class="panel" data-slot="${x.role}">
      <div class="row sp" style="flex-wrap:wrap;gap:8px">
        <div class="row" style="gap:8px"><span class="staff-role-badge ${x.role}">${x.icon} ${__cliCtx.e(x.title)}</span>${x.required ? '<span class="tag" style="background:#fee2e2;color:#991b1b;border-color:#fca5a5">обязательно</span>' : `<span class="tag">${x.custom ? 'своя должность' : 'по желанию'}</span>`}${x.requiresApproval ? '<span class="tag" style="background:#e0f2fe;color:#0369a1;border-color:#bae6fd">замена через одобрение админа</span>' : '<span class="tag" style="background:#f0fdf4;color:#15803d;border-color:#bbf7d0">вакантно — можно добавить</span>'}</div>
        <div class="small muted">${__cliCtx.e(x.desc)}</div>
      </div>
      ${x.member ? `<div class="row sp" style="margin-top:8px;gap:10px;flex-wrap:wrap;align-items:center">
        <div style="flex:1;min-width:220px">
          <button type="button" data-coach-stats="${__cliCtx.e(x.member.id)}" title="Открыть досье и статистику" style="background:none;border:0;padding:0;margin:0;text-align:left;cursor:pointer;font-size:15px;font-weight:700;color:var(--deep);text-decoration:underline;text-decoration-style:dotted;text-underline-offset:3px">${__cliCtx.e(x.member.name)}</button>
          <span class="muted small"> ${x.member.age ? '· ' + x.member.age + ' лет' : ''}${x.member.nationality ? ' · ' + __cliCtx.e(x.member.nationality) : ''}</span>
          ${x.member.effRating ? `<span class="tag" style="background:#eff6ff;color:#1e40af;border-color:#bfdbfe;margin-left:6px" title="Влияние специалиста на подготовку и матчи">⭐ Уровень ${x.member.effRating}/100</span>` : ''}
          ${x.member.pending ? '<span class="tag" style="background:#fef9c3;color:#854d0e;border-color:#fde047;margin-left:6px">ждёт портрета от администратора</span>' : '<span class="tag" style="background:#dcfce7;color:#166534;border-color:#bbf7d0;margin-left:6px">портрет готов</span>'}
          ${x.member.discipline?.banLeft > 0 ? `<span class="tag" style="background:#fee2e2;color:#991b1b;border-color:#fca5a5;margin-left:6px" title="${__cliCtx.e(x.member.discipline.reason || 'Дисквалификация')}">🟥 Дискв. (${x.member.discipline.banLeft})</span>` : ''}
          ${x.member.discipline?.yc > 0 ? `<span class="tag" style="background:#fef9c3;color:#854d0e;border-color:#fde047;margin-left:6px">🟨 ${x.member.discipline.yc}</span>` : ''}
          ${x.member.specialty ? `<div class="small" style="margin-top:3px;color:#334155">🎯 ${__cliCtx.e(x.member.specialty)}</div>` : ''}
          ${x.member.bio ? `<div class="small muted" style="margin-top:3px">${__cliCtx.e(x.member.bio)}</div>` : (x.member.brief ? `<div class="small muted" style="margin-top:3px">📝 ${__cliCtx.e(x.member.brief)}</div>` : '')}
          ${Array.isArray(x.member.focusLabels) && x.member.focusLabels.length ? `<div class="small muted" style="margin-top:3px">Влияние на матч: ${x.member.focusLabels.map((fl: string) => `<span class="tag sm" style="margin-right:4px">${__cliCtx.e(fl)}</span>`).join('')}</div>` : ''}
        </div>
        <button type="button" class="btn sm warn sdismiss" data-member-name="${__cliCtx.e(x.member.name)}" data-role-title="${__cliCtx.e(x.title)}" title="Отправить в отставку (-€100 000)">🚪 Отправить в отставку</button>
      </div>`
        : `<div class="muted small" style="margin-top:8px">${x.required ? 'Не назначен — пригласите нового через форму ниже или вкладку «Рынок тренеров»' : 'Не назначен (можно не заполнять)'}</div>`}
      ${x.pendingChange ? `
      <div style="margin-top:10px;padding:10px 12px;background:#fffbeb;border:1px solid #fcd34d;border-radius:8px">
        <div class="row sp" style="gap:8px;flex-wrap:wrap;align-items:center">
          <div>
            <div style="font-weight:700;color:#92400e">⏳ Ожидает одобрения администратора</div>
            <div class="small" style="margin-top:3px">Кандидат на должность «${__cliCtx.e(x.pendingChange.roleTitle || x.title)}»: <b>${__cliCtx.e(x.pendingChange.name)}</b>${x.pendingChange.age ? ` · ${x.pendingChange.age} лет` : ''}${x.pendingChange.nationality ? ` · ${__cliCtx.e(x.pendingChange.nationality)}` : ''}</div>
            ${x.pendingChange.brief ? `<div class="small muted" style="margin-top:2px">📝 ${__cliCtx.e(x.pendingChange.brief)}</div>` : ''}
            <div class="small muted" style="margin-top:3px">Пока администратор не одобрит заявку, в команде остаётся текущий специалист${x.member ? ` (<b>${__cliCtx.e(x.member.name)}</b>)` : ''}.</div>
          </div>
          <button class="btn sm warn scancel" data-creq-id="${__cliCtx.e(x.pendingChange.id)}">Отозвать заявку</button>
        </div>
      </div>` : (lastRejectedByRole[x.role] ? `
      <div style="margin-top:10px;padding:8px 12px;background:#fef2f2;border:1px solid #fecaca;border-radius:8px;font-size:12.5px;color:#991b1b">
        ❌ Предыдущая заявка на <b>${__cliCtx.e(lastRejectedByRole[x.role].name)}</b> отклонена администратором${lastRejectedByRole[x.role].rejectReason ? `: ${__cliCtx.e(lastRejectedByRole[x.role].rejectReason)}` : ''}. Прежний специалист сохранён.
      </div>` : '')}
      <details style="margin-top:8px"><summary style="cursor:pointer;font-weight:600">${x.requiresApproval ? 'Подать заявку на замену' : 'Добавить специалиста'}</summary>
        <div class="row" style="gap:8px;flex-wrap:wrap;margin-top:8px">
          <div style="flex:2;min-width:200px"><label class="small muted">ФИО</label><input class="sn" placeholder="Напр. Иван Иванов" style="width:100%"></div>
          <div style="flex:0.6;min-width:80px"><label class="small muted">Возраст</label><input class="sa" type="number" min="25" max="85" placeholder="лет" style="width:100%"></div>
          <div style="flex:1;min-width:120px"><label class="small muted">Гражданство</label><input class="sc" placeholder="Россия" style="width:100%"></div>
        </div>
        ${x.requiresApproval ? `
        <div style="margin-top:6px"><label class="small muted">Комментарий / причина замены (необязательно)</label><input class="sb" maxlength="600" placeholder="Например: смена тактического курса, новый специалист в штаб…" style="width:100%"></div>
        <div class="small muted" style="margin-top:6px;color:#b45309">⏳ В клубе уже есть специалист на этой должности — создать или заменить без одобрения нельзя. Заявка отправится администратору, до её одобрения текущий специалист остаётся в клубе.</div>` : `
        <div class="small muted" style="margin-top:6px;color:#15803d">💡 Должность вакантна — вы можете добавить специалиста сразу. ИИ-портрет сделает администратор.</div>`}
        <div class="row" style="margin-top:8px;gap:8px">
          <button class="btn sm sset" data-req-approval="${x.requiresApproval ? '1' : '0'}">${x.requiresApproval ? 'Отправить на одобрение' : 'Добавить специалиста'}</button>
          ${x.member && !x.required ? '<button class="btn sm warn srm">Убрать с должности</button>' : ''}
          ${x.custom ? '<button class="btn sm warn srdel">Удалить должность</button>' : ''}
        </div>
      </details>
    </div>`).join('')}`;
    __cliCtx.$('#btn_go_staffmarket_wl') && (__cliCtx.$('#btn_go_staffmarket_wl').onclick = () => { __cliCtx.CT = 'staffmarket'; __cliCtx.CT_STAFF = 'watchlist'; pgClub(app); });
    __cliCtx.$('#btn_go_staffmarket_free') && (__cliCtx.$('#btn_go_staffmarket_free').onclick = () => { __cliCtx.CT = 'staffmarket'; __cliCtx.CT_STAFF = 'free'; pgClub(app); });
    __cliCtx.$('#btn_staff_promote_interim') && (__cliCtx.$('#btn_staff_promote_interim').onclick = async () => {
      const r = await __cliCtx.act(() => __cliCtx.api('/club/drama/promote-interim', withT({})), (res: any) => res.message || 'Назначен и.о.');
      if (r) pgClub(app);
    });
    const nrGoBtn = __cliCtx.$('#nr_go');
    if (nrGoBtn) nrGoBtn.onclick = async () => {
      const title = (__cliCtx.$('#nr_title')?.value || '').trim();
      if (title.length < 3) return __cliCtx.toast('Название должности — от 3 знаков', true);
      const r = await __cliCtx.act(() => __cliCtx.api('/club/staff/role/create', withT({ title, desc: (__cliCtx.$('#nr_desc')?.value || '').trim(), icon: (__cliCtx.$('#nr_icon')?.value || '').trim() })), 'Должность создана — назначьте специалиста');
      if (r) pgClub(app);
    };
    cb.querySelectorAll('[data-slot]').forEach((box: any) => {
      const role = box.dataset.slot;
      box.querySelector('.sset').onclick = async () => {
        const name = box.querySelector('.sn').value.trim();
        if (name.length < 3) return __cliCtx.toast('Укажите ФИО специалиста', true);
        const brief = box.querySelector('.sb')?.value.trim() || '';
        const reqApproval = box.querySelector('.sset')?.dataset.reqApproval === '1';
        const defaultMsg = reqApproval
          ? 'Заявка на замену отправлена администратору — до одобрения текущий специалист остаётся в клубе'
          : 'Специалист добавлен — портрет сделает администратор';
        const r = await __cliCtx.act(() => __cliCtx.api('/club/staff/set', withT({ role, name, age: box.querySelector('.sa').value, nationality: box.querySelector('.sc').value.trim(), brief })), (res: any) => res.message || defaultMsg);
        if (r) pgClub(app);
      };
      const sd = box.querySelector('.sdismiss');
      if (sd) sd.onclick = () => {
        const mName = sd.dataset.memberName || 'специалиста';
        const rTitle = sd.dataset.roleTitle || 'Должность';
        const isReq = role === 'head' || ['assistant', 'gk', 'fitness', 'doctor'].includes(role);
        __cliCtx.confirmModal({
          title: 'Отставка специалиста',
          msg: `Отправить ${mName} (${rTitle}) в отставку? Со счёта клуба будет автоматически списана компенсация €100 000 (0,1 млн €), специалист перейдёт на рынок свободных тренеров.${isReq ? ' Внимание: обязательная должность станет вакантной — до матча нужно назначить замену, иначе засчитают техпоражение 0:3!' : ''}`,
          okText: 'Отправить в отставку (-€0.1M)',
          onOk: async () => {
            const r = await __cliCtx.act(() => __cliCtx.api('/club/coach/dismiss', withT({ role })), (res: any) => res.message || 'Отправлен в отставку');
            if (r) pgClub(app);
          }
        });
      };
      const sc = box.querySelector('.scancel');
      if (sc) sc.onclick = async () => {
        const r = await __cliCtx.act(() => __cliCtx.api('/club/staff/change-cancel', withT({ requestId: sc.dataset.creqId })), (res: any) => res.message || 'Заявка отозвана');
        if (r) pgClub(app);
      };
      const rd = box.querySelector('.srdel');
      if (rd) rd.onclick = async () => {
        if (!confirm('Удалить должность вместе со специалистом, который на ней работает?')) return;
        const r = await __cliCtx.act(() => __cliCtx.api('/club/staff/role/delete', withT({ role })), 'Должность удалена');
        if (r) pgClub(app);
      };
      const rm = box.querySelector('.srm');
      if (rm) rm.onclick = async () => {
        if (!confirm('Убрать специалиста с должности?')) return;
        const r = await __cliCtx.act(() => __cliCtx.api('/club/staff/remove', withT({ role })), 'Убрано');
        if (r) pgClub(app);
      };
    });
    return;
  }

  if (__cliCtx.CT === 'staffmarket') {
    const so = c.staffOffers || { incoming: [], outgoing: [], history: [] };
    const cwlList = Array.isArray(c.coachWatchlist) ? c.coachWatchlist : [];
    const cwlStaffSet = new Set(cwlList.map((w: any) => w.staffId).filter(Boolean));
    const ap = (v: any) => v === 'approved' ? '✅' : v === 'rejected' ? '❌' : v === 'not_required' ? '—' : '⏳';
    const stH: Record<string, any> = { approved: ['✅ Сделка завершена', '#dcfce7;color:#166534'], rejected: ['❌ Отклонена', '#fee2e2;color:#991b1b'], cancelled: ['↩ Отозвана', '#e2e8f0;color:#334155'] };
    const logo = (u: any) => u ? `<img class="t-logo sm" src="${u}" alt="" style="width:18px;height:18px;vertical-align:middle"> ` : '';
    const appr = (o: any) => `<div class="small muted" style="margin-top:4px">${o.isFreeAgent ? 'Свободный агент · ' : `Клуб-продавец: ${ap(o.clubApproval)} · `}Администратор лиги: ${ap(o.adminApproval)}</div>`;
    const inHtml = so.incoming.map((o: any) => `
      <div class="panel" style="margin-top:8px" data-in="${__cliCtx.e(o.id)}">
        <div>${logo(o.toLogo)}<b>${__cliCtx.e(o.toName)}</b> хочет пригласить вашего специалиста <b>${__cliCtx.e(o.staffName)}</b> <span class="muted small">(${__cliCtx.e(o.roleTitle)})</span></div>
        <div class="small" style="margin-top:3px">Компенсация вашему клубу: <b>${__cliCtx.e(o.fee)}</b>${o.note ? ' · ' + __cliCtx.e(o.note) : ''}</div>
        ${o.leavesVacancy ? `<div style="font-size:13px;color:#991b1b;background:#fef2f2;border:1px solid #fecaca;border-radius:6px;padding:6px 10px;margin-top:6px">⚠ После ухода должность «${__cliCtx.e(o.roleTitle)}» останется пустой — до матча нужно назначить замену, иначе команде засчитают техническое поражение.</div>` : ''}
        ${appr(o)}
        <div class="row" style="gap:8px;margin-top:8px"><button class="btn sm so-ok">Согласиться</button><button class="btn sm warn so-no">Отклонить</button></div>
      </div>`).join('');
    const outHtml = so.outgoing.map((o: any) => `
      <div class="panel" style="margin-top:8px" data-out="${__cliCtx.e(o.id)}">
        <div>Предложение специалисту <b>${__cliCtx.e(o.staffName)}</b> <span class="muted small">(${__cliCtx.e(o.roleTitle)})</span> · ${o.fromLogo ? logo(o.fromLogo) : ''}<b>${__cliCtx.e(o.fromName)}</b></div>
        <div class="small" style="margin-top:3px">Условия: <b>${__cliCtx.e(o.fee)}</b>${o.replaces?.length ? ` · <span style="color:#991b1b">освободит должность: ${__cliCtx.e(o.replaces.join(', '))}</span>` : ''}</div>
        ${appr(o)}
        <div class="row" style="margin-top:8px"><button class="btn sm warn so-cancel">Отозвать предложение</button></div>
      </div>`).join('');
    const hiHtml = so.history.map((o: any) => { const st = stH[o.status] || [o.status, '#e2e8f0;color:#334155'];
      return `<div class="small" style="padding:6px 0;border-top:1px dashed var(--line)"><span class="tag" style="background:${st[1]}">${st[0]}</span> <b>${__cliCtx.e(o.staffName)}</b> · ${__cliCtx.e(o.fromName)} → ${__cliCtx.e(o.toName)} · ${__cliCtx.e(o.fee)}${o.rejectReason ? ` <span class="muted">— ${__cliCtx.e(o.rejectReason)}</span>` : ''}</div>`; }).join('');
    const stdRoles = (c.staffSlots || []).filter((x: any) => !x.custom);
    const myRolesList = (c.staffSlots || []).map((s: any) => ({ role: s.role, title: s.title, custom: s.custom }));

    const holderOf = (r: any) => (c.staffSlots || []).find((x: any) => x.role === r)?.member?.name || '';
    const openOffer = (m: any, myRoles: any, prefill: any = {}) => {
      const rolesArg = Array.isArray(myRoles) && myRoles.length ? myRoles : myRolesList;
      const isFree = !!m.isFreeAgent || !m.teamId;
      const opts = [...(m.custom ? [['', `Создать у нас такую же должность («${m.roleTitle}»)`]] : []), ...rolesArg.map((x: any) => [x.role, x.title])];
      const def = prefill.plannedRole || (m.custom ? '' : (m.role || 'head'));
      const defFee = prefill.fee != null ? String(prefill.fee) : (isFree ? '0' : '1');
      __cliCtx.modal(`<div style="max-width:470px;padding:4px">
        <h3 style="margin:0 0 4px">${isFree ? 'Предложение контракта свободному тренеру' : 'Предложение специалисту'}</h3>
        <div style="margin-bottom:8px"><b>${__cliCtx.e(m.name)}</b> <span class="muted small">· ${__cliCtx.e(m.roleTitle || 'Главный тренер')} · ${__cliCtx.e(m.teamName || m.currentTeamName || 'Свободный тренер')}</span></div>
        <label class="small muted">${isFree ? 'Подъёмные / компенсация (млн € — обычно 0)' : 'Компенсация клубу-продавцу (млн €)'}</label>
        <input id="of_fee" value="${__cliCtx.e(defFee)}" inputmode="decimal" style="width:100%" placeholder="Напр. 1 (= 1 млн €)">
        <div id="of_fee_hint" class="fee-hint"></div>
        ${__cliCtx.feeQuickChipsHtml('of_fee', [['0', '€0'], ['0.3', '300K'], ['0.5', '500K'], ['1', '1M'], ['2', '2M'], ['5', '5M']])}
        <label class="small muted" style="margin-top:8px">Должность в вашем клубе</label>
        <select id="of_role" style="width:100%">${opts.map(([v, t]: any) => `<option value="${__cliCtx.e(v)}" ${v === def ? 'selected' : ''}>${__cliCtx.e(t)}</option>`).join('')}</select>
        <div id="of_warn" class="small" style="margin-top:6px"></div>
        <label class="small muted" style="margin-top:6px">Комментарий / условия (необязательно)</label>
        <input id="of_note" maxlength="300" value="${__cliCtx.e(prefill.note || '')}" placeholder="Напр. Контракт до 2028 года, задача — топ-5" style="width:100%">
        <div class="row" style="gap:8px;margin-top:10px"><button class="btn" id="of_go">Отправить предложение</button><button class="btn sm warn" id="of_x">Отмена</button></div>
      </div>`, (mm: any) => {
        __cliCtx.bindFeeWidget(mm, '#of_fee', '#of_fee_hint');
        const warn = () => { const h = holderOf(mm.querySelector('#of_role').value); mm.querySelector('#of_warn').innerHTML = h ? `<span style="color:#991b1b">⚠ Сейчас на этой должности работает ${__cliCtx.e(h)} — после назначения он освободит пост и выйдет на рынок свободных тренеров.</span>` : ''; };
        mm.querySelector('#of_role').onchange = warn; warn();
        mm.querySelector('#of_x').onclick = () => mm.remove();
        mm.querySelector('#of_go').onclick = async () => {
          const feeRaw = mm.querySelector('#of_fee').value.trim();
          const feeMln = __cliCtx.parseFeeToMillions(feeRaw);
          if (!feeRaw || !Number.isFinite(feeMln)) return __cliCtx.toast('Укажите сумму компенсации (например: 1 = €1 000 000, или 0)', true);
          const fee = __cliCtx.formatFeeMillions(feeMln);
          const r = await __cliCtx.act(() => __cliCtx.api('/club/staff/offer', withT({ staffId: m.staffId || m.id, fee, targetRole: mm.querySelector('#of_role').value, note: mm.querySelector('#of_note').value.trim() })), (x: any) => x.message || 'Предложение отправлено');
          if (r) { mm.remove(); pgClub(app); }
        };
      });
    };

    const staffSubTabs = `
      <div class="tabs" style="margin-bottom:14px">
        <button type="button" data-cts="catalog" class="${__cliCtx.CT_STAFF === 'catalog' ? 'on' : ''}">🔍 Каталог специалистов</button>
        <button type="button" data-cts="free" class="${__cliCtx.CT_STAFF === 'free' ? 'on' : ''}">🆓 Свободные тренеры (${c.freeCoachesCount || 0})</button>
        <button type="button" data-cts="watchlist" class="${__cliCtx.CT_STAFF === 'watchlist' ? 'on' : ''}">✏️ На карандаше${cwlList.length ? ` (${cwlList.length})` : ''}</button>
      </div>`;

    const offersSummaryHtml = `
      <div class="panel">
        <h3 style="margin:0 0 6px">🔄 Рынок тренеров и скаутинг штаба</h3>
        <p class="muted small" style="margin:0">Отслеживайте интересных тренеров других клубов и свободных специалистов на вкладке <b>«✏️ На карандаше»</b>, изучайте их тренерскую статистику по клику на имя и отправляйте предложения о контракте. Бюджет клуба: <b>${__cliCtx.e(c.formattedBudget)}</b>.</p>
      </div>
      ${so.incoming.length ? `<h3 style="margin:14px 0 0">Вам поступили предложения (${so.incoming.length})</h3>${inHtml}` : ''}
      ${so.outgoing.length ? `<h3 style="margin:14px 0 0">Ваши предложения (${so.outgoing.length})</h3>${outHtml}` : ''}`;

    if (__cliCtx.CT_STAFF === 'watchlist') {
      const prioMeta : Record<string, any> = {
        high: { label: '🔥 Главная цель', bg: '#fee2e2', col: '#991b1b', br: '#fca5a5' },
        medium: { label: '⭐ План на приглашение', bg: '#fef3c7', col: '#92400e', br: '#fcd34d' },
        low: { label: '👀 Наблюдение', bg: '#e0f2fe', col: '#0369a1', br: '#7dd3fc' }
      };
      const cntHigh = cwlList.filter((w: any) => w.priority === 'high').length;
      const cntMed = cwlList.filter((w: any) => w.priority === 'medium').length;
      const cntLow = cwlList.filter((w: any) => w.priority === 'low').length;
      const qNorm = __cliCtx.COACH_WL_SEARCH.trim().toLowerCase();
      const filteredCwl = cwlList.filter((w: any) => {
        if (__cliCtx.COACH_WL_FILTER !== 'all' && w.priority !== __cliCtx.COACH_WL_FILTER) return false;
        if (qNorm) {
          const hay = [w.name, w.currentTeamName, w.roleTitle, w.styleTitle, w.note, w.targetFee].filter(Boolean).join(' ').toLowerCase();
          if (!hay.includes(qNorm)) return false;
        }
        return true;
      });

      cb.innerHTML = `
        ${offersSummaryHtml}
        <div style="margin-top:14px">${staffSubTabs}</div>
        <div class="panel" style="margin-bottom:14px">
          <div class="row sp" style="flex-wrap:wrap;gap:10px;margin-bottom:10px">
            <div>
              <h3 style="margin:0">✏️ Поставить тренера на карандаш</h3>
              <p class="muted small" style="margin:4px 0 0">Следите за результатами, тактикой и статусом тренеров других клубов или свободных специалистов. Если нужный тренер уйдёт в отставку — вы сразу увидите это в списке.</p>
            </div>
            <div class="row" style="gap:6px">
              <button type="button" class="btn sm on" id="cwl_mode_db">🔍 Из базы тренеров</button>
              <button type="button" class="btn sm alt" id="cwl_mode_custom">🌍 Внешний тренер</button>
            </div>
          </div>

          <div id="cwl_db_wrap" class="row" style="gap:10px;flex-wrap:wrap;align-items:flex-start;margin-bottom:10px">
            <div class="sug" style="flex:2;min-width:240px">
              <label class="small muted">Поиск тренера или специалиста (клубы лиги и свободные тренеры)</label>
              <input id="cwl_search" placeholder="Начните вводить ФИО тренера или название клуба..." autocomplete="off">
              <div class="list" id="cwl_list" hidden></div>
            </div>
            <div id="cwl_db_sel" style="padding-top:24px"></div>
          </div>

          <div id="cwl_custom_wrap" style="display:none;margin-bottom:10px">
            <div class="row" style="gap:10px;flex-wrap:wrap">
              <div style="flex:2;min-width:190px">
                <label class="small muted">ФИО тренера / специалиста</label>
                <input id="cwl_cname" placeholder="Напр. Юрий Сёмин">
              </div>
              <div style="min-width:150px">
                <label class="small muted">Должность</label>
                <select id="cwl_crole">
                  ${stdRoles.map((r: any) => `<option value="${__cliCtx.e(r.role)}" ${r.role === 'head' ? 'selected' : ''}>${__cliCtx.e(r.title)}</option>`).join('')}
                </select>
              </div>
              <div style="flex:1.4;min-width:150px">
                <label class="small muted">Текущий клуб / статус</label>
                <input id="cwl_cclub" placeholder="Напр. Свободный / Брюгге">
              </div>
              <div style="width:90px">
                <label class="small muted">Возраст</label>
                <input type="number" id="cwl_cage" min="22" max="85" placeholder="45">
              </div>
              <div style="flex:1;min-width:120px">
                <label class="small muted">Страна</label>
                <input id="cwl_ccountry" placeholder="Россия">
              </div>
            </div>
          </div>

          <div class="row" style="gap:10px;flex-wrap:wrap;align-items:flex-end">
            <div style="min-width:180px">
              <label class="small muted">Приоритет</label>
              <select id="cwl_priority">
                <option value="high">🔥 Главная цель</option>
                <option value="medium" selected>⭐ План на приглашение</option>
                <option value="low">👀 Наблюдение</option>
              </select>
            </div>
            <div style="min-width:170px">
              <label class="small muted">На какую должность</label>
              <select id="cwl_prole">
                ${myRolesList.map((r: any) => `<option value="${__cliCtx.e(r.role)}" ${r.role === 'head' ? 'selected' : ''}>${__cliCtx.e(r.title)}</option>`).join('')}
              </select>
            </div>
            <div style="min-width:150px;flex:1">
              <label class="small muted">Бюджет / отступные</label>
              <input id="cwl_fee" placeholder="Напр. €1.5M или бесплатно">
            </div>
            <div style="min-width:220px;flex:2">
              <label class="small muted">Заметка руководства</label>
              <input id="cwl_note" placeholder="Напр. Отличный прессинг, кандидат на межсезонье">
            </div>
            <div>
              <button type="button" class="btn" id="btn_cwl_add">✏️ Поставить на карандаш</button>
            </div>
          </div>
        </div>

        <div class="panel">
          <div class="row sp" style="flex-wrap:wrap;gap:10px;margin-bottom:12px">
            <h3 style="margin:0">📋 Шорт-лист тренеров (${cwlList.length})</h3>
            <input id="cwl_filter_q" value="${__cliCtx.e(__cliCtx.COACH_WL_SEARCH)}" placeholder="Фильтр по ФИО, клубу или заметке..." style="max-width:280px">
          </div>
          <div class="row" style="gap:6px;flex-wrap:wrap;margin-bottom:12px">
            <button type="button" class="btn sm ${__cliCtx.COACH_WL_FILTER === 'all' ? 'on' : 'alt'}" data-cwl-f="all">Все (${cwlList.length})</button>
            <button type="button" class="btn sm ${__cliCtx.COACH_WL_FILTER === 'high' ? 'on' : 'alt'}" data-cwl-f="high">🔥 Главные цели (${cntHigh})</button>
            <button type="button" class="btn sm ${__cliCtx.COACH_WL_FILTER === 'medium' ? 'on' : 'alt'}" data-cwl-f="medium">⭐ В планах (${cntMed})</button>
            <button type="button" class="btn sm ${__cliCtx.COACH_WL_FILTER === 'low' ? 'on' : 'alt'}" data-cwl-f="low">👀 Наблюдение (${cntLow})</button>
          </div>

          ${filteredCwl.length ? `
            <div class="wrap">
              <table>
                <thead>
                  <tr>
                    <th class="l">Тренер / специалист</th>
                    <th class="l">Профиль и стиль</th>
                    <th class="l">Клуб и статус</th>
                    <th class="l">Статистика сезона</th>
                    <th class="l">План и заметка</th>
                    <th>Действия</th>
                  </tr>
                </thead>
                <tbody>
                  ${filteredCwl.map((w: any) => {
                    const pr = prioMeta[w.priority] || prioMeta.medium;
                    const alerts = [
                      w.isOwnCoach ? '<span class="tag sm" style="background:#dcfce7;color:#166534;font-weight:700">✅ Уже в штабе</span>' : '',
                      w.hasPendingOffer ? '<span class="tag sm" style="background:#fef3c7;color:#92400e;font-weight:700">⏳ Предложение отправлено</span>' : '',
                      w.becameFreeAgent ? '<span class="tag sm" style="background:#dcfce7;color:#15803d;font-weight:700">🚪 Отправлен в отставку — свободен!</span>' : (w.isFreeAgent ? '<span class="tag sm" style="background:#dcfce7;color:#15803d;font-weight:700">🆓 Свободный тренер</span>' : (w.clubChanged ? `<span class="tag sm" style="background:#e0f2fe;color:#0369a1">🔄 Сменил клуб (ранее: ${__cliCtx.e(w.addedTeamName)})</span>` : ''))
                    ].filter(Boolean).join(' ');
                    const nameBtnHtml = w.isCustom || !w.staffId
                      ? `<button type="button" data-cwl-custom-info="${__cliCtx.e(w.id)}" title="Открыть карточку специалиста" style="background:none;border:0;padding:0;margin:0;text-align:left;cursor:pointer;font:inherit;font-weight:700;color:var(--deep);text-decoration:underline;text-decoration-style:dotted;text-underline-offset:3px">${__cliCtx.e(w.name)}</button>`
                      : `<button type="button" data-coach-stats="${__cliCtx.e(w.staffId)}" title="Открыть досье и статистику тренера" style="background:none;border:0;padding:0;margin:0;text-align:left;cursor:pointer;font:inherit;font-weight:700;color:var(--deep);text-decoration:underline;text-decoration-style:dotted;text-underline-offset:3px">${__cliCtx.e(w.name)}</button>`;
                    return `<tr>
                      <td class="l" style="white-space:normal;min-width:170px">
                        <div>${nameBtnHtml}</div>
                        <div class="muted small" style="margin-top:2px">${w.age ? w.age + ' лет' : ''}${w.nationality ? (w.age ? ' · ' : '') + __cliCtx.e(w.nationality) : ''}</div>
                      </td>
                      <td class="l" style="white-space:normal;min-width:160px">
                        <div><span class="staff-role-badge ${__cliCtx.e(w.role || 'head')}">${__cliCtx.e(w.roleTitle || 'Главный тренер')}</span></div>
                        <div class="small muted" style="margin-top:3px">
                          ${isAdmin && w.styleTitle ? __cliCtx.e(w.styleTitle) : ''}${isAdmin && w.favoriteFormation ? `${w.styleTitle ? ' · ' : ''}${__cliCtx.e(w.favoriteFormation)}` : ''}${w.reputation ? `${isAdmin && (w.styleTitle || w.favoriteFormation) ? ' · ' : ''}★ ${__cliCtx.e(String(w.reputation))}` : ''}
                        </div>
                      </td>
                      <td class="l" style="white-space:normal;min-width:185px">
                        <div class="row" style="gap:6px;align-items:center">
                          ${w.currentTeamLogo ? logo(w.currentTeamLogo) : ''}
                          <b>${__cliCtx.e(w.currentTeamName)}</b>
                        </div>
                        <div class="muted small">${__cliCtx.e(w.currentCompName || '')}${w.dismissedAt ? ` · уволен ${__cliCtx.e(w.dismissedAt)}` : ''}</div>
                        ${alerts ? `<div style="margin-top:4px;display:flex;gap:4px;flex-wrap:wrap">${alerts}</div>` : ''}
                      </td>
                      <td class="l">${__cliCtx.formatCoachSeasonStats(w)}</td>
                      <td class="l" style="white-space:normal;min-width:200px">
                        <div class="row" style="gap:4px;flex-wrap:wrap;margin-bottom:4px">
                          <span class="tag sm" style="background:${pr.bg};color:${pr.col};border-color:${pr.br};font-weight:700">${pr.label}</span>
                          ${w.targetFee ? `<span class="tag sm" style="background:#fef08a;color:#713f12;font-weight:700">💶 ${__cliCtx.e(w.targetFee)}</span>` : ''}
                        </div>
                        ${w.note ? `<div class="small" style="color:#334155;line-height:1.4">${__cliCtx.e(w.note)}</div>` : '<div class="muted small">Без заметки</div>'}
                      </td>
                      <td>
                        <div class="row" style="gap:5px;flex-wrap:nowrap;justify-content:center">
                          ${(!w.isOwnCoach && !w.hasPendingOffer && !w.isCustom && w.staffId) ? `<button type="button" class="btn sm" data-cwl-offer="${__cliCtx.e(w.id)}" title="Отправить предложение специалисту">💼 Предложить</button>` : ''}
                          <button type="button" class="btn alt sm" data-cwl-edit="${__cliCtx.e(w.id)}" title="Редактировать план и заметку">✏️</button>
                          <button type="button" class="btn alt sm" data-cwl-del="${__cliCtx.e(w.id)}" style="color:#b91c1c;border-color:#fca5a5" title="Убрать с карандаша">🗑️</button>
                        </div>
                      </td>
                    </tr>`;
                  }).join('')}
                </tbody>
              </table>
            </div>
          ` : `<div class="empty">${cwlList.length ? 'По выбранному фильтру тренеров на карандаше нет.' : 'Список «На карандаше» пока пуст. Найдите любого тренера выше и добавьте в планы клуба.'}</div>`}
        </div>
        ${so.history.length ? `<div class="panel" style="margin-top:14px"><h3 style="margin:0 0 6px">История предложений</h3>${hiHtml}</div>` : ''}
      `;
    } else {
      cb.innerHTML = `
        ${offersSummaryHtml}
        <div style="margin-top:14px">${staffSubTabs}</div>
        <div class="panel">
          <h3 style="margin:0 0 8px">${__cliCtx.CT_STAFF === 'free' ? '🆓 Свободные тренеры (в отставке / без клуба)' : 'Каталог специалистов'}</h3>
          <div class="row" style="gap:8px;flex-wrap:wrap">
            <select id="mk_role"><option value="">Все должности</option>${stdRoles.map((x: any) => `<option value="${__cliCtx.e(x.role)}">${__cliCtx.e(x.title)}</option>`).join('')}</select>
            <input id="mk_q" placeholder="ФИО или клуб" style="flex:1;min-width:160px">
            <button class="btn sm" id="mk_go">Найти</button>
          </div>
          <div id="mk_list" style="margin-top:8px"></div>
        </div>
        ${so.history.length ? `<div class="panel" style="margin-top:14px"><h3 style="margin:0 0 6px">История предложений</h3>${hiHtml}</div>` : ''}`;
    }

    cb.querySelectorAll('[data-cts]').forEach((b: any) => b.onclick = () => { __cliCtx.CT_STAFF = b.dataset.cts; pgClub(app); });

    const respond = (id: any, action: any, okMsg?: any) => async () => {
      const r = await __cliCtx.act(() => __cliCtx.api('/club/staff/offer/respond', withT({ offerId: id, action })), (x: any) => x.message || okMsg);
      if (r) pgClub(app);
    };
    cb.querySelectorAll('[data-in]').forEach((box: any) => {
      const id = box.dataset.in;
      box.querySelector('.so-ok').onclick = () => { if (confirm('Отпустить специалиста? После решения администратора он перейдёт в другой клуб.')) respond(id, 'approve')(); };
      box.querySelector('.so-no').onclick = respond(id, 'reject');
    });
    cb.querySelectorAll('[data-out]').forEach((box: any) => { box.querySelector('.so-cancel').onclick = respond(box.dataset.out, 'cancel'); });

    if (__cliCtx.CT_STAFF === 'watchlist') {
      cb.querySelectorAll('[data-cwl-f]').forEach((b: any) => b.onclick = () => { __cliCtx.COACH_WL_FILTER = b.dataset.cwlF; pgClub(app); });
      const filterInp = __cliCtx.$('#cwl_filter_q');
      if (filterInp) {
        let cwlFTimer: any;
        filterInp.oninput = () => {
          __cliCtx.COACH_WL_SEARCH = filterInp.value;
          clearTimeout(cwlFTimer);
          cwlFTimer = setTimeout(() => {
            const pos = filterInp.selectionStart || __cliCtx.COACH_WL_SEARCH.length;
            pgClub(app).then(() => {
              const nextInp = __cliCtx.$('#cwl_filter_q');
              if (nextInp) { nextInp.focus(); nextInp.setSelectionRange(pos, pos); }
            });
          }, 220);
        };
      }

      let cwlMode = 'db';
      let cwlSelected: any = null;
      const btnModeDb = __cliCtx.$('#cwl_mode_db');
      const btnModeCustom = __cliCtx.$('#cwl_mode_custom');
      const wrapDb = __cliCtx.$('#cwl_db_wrap');
      const wrapCustom = __cliCtx.$('#cwl_custom_wrap');
      if (btnModeDb && btnModeCustom) {
        btnModeDb.onclick = () => {
          cwlMode = 'db';
          btnModeDb.className = 'btn sm on';
          btnModeCustom.className = 'btn sm alt';
          if (wrapDb) wrapDb.style.display = 'flex';
          if (wrapCustom) wrapCustom.style.display = 'none';
        };
        btnModeCustom.onclick = () => {
          cwlMode = 'custom';
          btnModeCustom.className = 'btn sm on';
          btnModeDb.className = 'btn sm alt';
          if (wrapDb) wrapDb.style.display = 'none';
          if (wrapCustom) wrapCustom.style.display = 'block';
        };
      }

      const cwlInp = __cliCtx.$('#cwl_search');
      const cwlBox = __cliCtx.$('#cwl_list');
      const cwlSel = __cliCtx.$('#cwl_db_sel');
      let cwlSearchCache: any = [];
      let cwlTimer: any;
      if (cwlInp && cwlBox) {
        cwlInp.oninput = () => {
          cwlSelected = null;
          if (cwlSel) cwlSel.innerHTML = '';
          clearTimeout(cwlTimer);
          cwlTimer = setTimeout(async () => {
            const v = cwlInp.value.trim();
            if (v.length < 2) { cwlBox.hidden = true; return; }
            const r = await __cliCtx.api('/coaches/search?limit=30&q=' + encodeURIComponent(v));
            cwlSearchCache = Array.isArray(r) ? r : [];
            cwlBox.hidden = !cwlSearchCache.length;
            cwlBox.innerHTML = cwlSearchCache.map((m: any) => `<div data-cwl-sid="${__cliCtx.e(m.id)}"><b>${__cliCtx.e(m.name)}</b> <span class="muted small">${__cliCtx.e(m.roleTitle)} · ${__cliCtx.e(m.teamName)}${isAdmin && m.styleTitle ? ' · ' + __cliCtx.e(m.styleTitle) : ''}</span></div>`).join('');
          }, 200);
        };
        cwlBox.onclick = (ev: any) => {
          const row = ev.target.closest('[data-cwl-sid]');
          if (!row) return;
          const sid = row.dataset.cwlSid;
          const m = cwlSearchCache.find((x: any) => x.id === sid);
          cwlSelected = m || { id: sid, name: row.textContent.trim() };
          cwlInp.value = cwlSelected.name + (cwlSelected.teamName ? ' (' + cwlSelected.teamName + ')' : '');
          cwlBox.hidden = true;
          if (cwlSel) cwlSel.innerHTML = `<span class="tag" style="background:#dcfce7;color:#166534;font-weight:700">✓ Выбран: ${__cliCtx.e(cwlSelected.name)}</span>`;
          if (__cliCtx.$('#cwl_prole') && cwlSelected.role && myRolesList.some((r: any) => r.role === cwlSelected.role)) {
            __cliCtx.$('#cwl_prole').value = cwlSelected.role;
          }
        };
      }

      const btnCwlAdd = __cliCtx.$('#btn_cwl_add');
      if (btnCwlAdd) {
        btnCwlAdd.onclick = async () => {
          const priority = __cliCtx.$('#cwl_priority')?.value || 'medium';
          const plannedRole = __cliCtx.$('#cwl_prole')?.value || 'head';
          const targetFee = __cliCtx.$('#cwl_fee')?.value?.trim() || '';
          const note = __cliCtx.$('#cwl_note')?.value?.trim() || '';
          const payload = cwlMode === 'db'
            ? { staffId: cwlSelected?.id || '', priority, plannedRole, targetFee, note }
            : {
                customName: __cliCtx.$('#cwl_cname')?.value?.trim() || '',
                customRole: __cliCtx.$('#cwl_crole')?.value || 'head',
                customTeam: __cliCtx.$('#cwl_cclub')?.value?.trim() || '',
                customAge: __cliCtx.$('#cwl_cage')?.value || '',
                customCountry: __cliCtx.$('#cwl_ccountry')?.value?.trim() || '',
                priority,
                plannedRole,
                targetFee,
                note
              };
          if (cwlMode === 'db' && !payload.staffId) return __cliCtx.toast('Сначала выберите тренера из выпадающего списка или переключитесь на «Внешний тренер»', true);
          if (cwlMode === 'custom' && !payload.customName) return __cliCtx.toast('Укажите ФИО специалиста', true);
          btnCwlAdd.disabled = true;
          const r = await __cliCtx.act(() => __cliCtx.api('/club/coach-watchlist/add', withT(payload)));
          if (r) {
            __cliCtx.toast(r.message || 'Тренер поставлен на карандаш');
            pgClub(app);
          } else {
            btnCwlAdd.disabled = false;
          }
        };
      }

      cb.querySelectorAll('[data-cwl-custom-info]').forEach((b: any) => b.onclick = () => {
        const item = cwlList.find((x: any) => x.id === b.dataset.cwlCustomInfo);
        if (!item) return;
        const prioMeta: Record<string, any> = {
          high: { label: '🔥 Главная цель', bg: '#fee2e2', col: '#991b1b', br: '#fca5a5' },
          medium: { label: '⭐ План на приглашение', bg: '#fef3c7', col: '#92400e', br: '#fcd34d' },
          low: { label: '👀 Наблюдение', bg: '#e0f2fe', col: '#0369a1', br: '#7dd3fc' }
        };
        const pr = prioMeta[item.priority] || prioMeta.medium;
        __cliCtx.modal(`
          <div class="row sp" style="margin-bottom:10px">
            <div class="row" style="gap:8px;align-items:center">
              <span class="staff-role-badge ${__cliCtx.e(item.role || 'head')}">${__cliCtx.e(item.roleTitle || 'Главный тренер')}</span>
              <h3 style="margin:0">${__cliCtx.e(item.name)}</h3>
            </div>
            <button type="button" class="btn alt sm" id="cwlc_x">✕</button>
          </div>
          <div class="small" style="line-height:1.65;color:#334155">
            <div><b>Статус:</b> Внешний специалист</div>
            <div><b>Клуб:</b> ${__cliCtx.e(item.currentTeamName || 'Не указан')}</div>
            <div><b>Страна:</b> ${__cliCtx.e(item.nationality || 'Не указана')}${item.age ? ` · <b>Возраст:</b> ${item.age} лет` : ''}</div>
            <div style="margin-top:8px;display:flex;gap:6px;flex-wrap:wrap">
              <span class="tag sm" style="background:${pr.bg};color:${pr.col};border-color:${pr.br};font-weight:700">${pr.label}</span>
              ${item.targetFee ? `<span class="tag sm" style="background:#fef08a;color:#713f12;font-weight:700">💶 ${__cliCtx.e(item.targetFee)}</span>` : ''}
            </div>
            ${item.note ? `<div style="margin-top:10px;padding:8px 10px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px"><b>Заметка:</b> ${__cliCtx.e(item.note)}</div>` : ''}
          </div>
          <div class="row" style="margin-top:14px;justify-content:flex-end">
            <button type="button" class="btn" id="cwlc_close">Закрыть</button>
          </div>
        `, (mEl: any, close: any) => {
          mEl.querySelector('#cwlc_x')?.addEventListener('click', close);
          mEl.querySelector('#cwlc_close')?.addEventListener('click', close);
        });
      });

      cb.querySelectorAll('[data-cwl-del]').forEach((b: any) => b.onclick = async () => {
        const r = await __cliCtx.act(() => __cliCtx.api('/club/coach-watchlist/remove', withT({ id: b.dataset.cwlDel })));
        if (r) { __cliCtx.toast(r.message || 'Тренер убран с карандаша'); pgClub(app); }
      });

      cb.querySelectorAll('[data-cwl-edit]').forEach((b: any) => b.onclick = () => {
        const item = cwlList.find((x: any) => x.id === b.dataset.cwlEdit);
        if (!item) return;
        __cliCtx.modal(`
          <h3 style="margin:0 0 10px">✏️ План по тренеру: ${__cliCtx.e(item.name)}</h3>
          <div class="muted small" style="margin-bottom:12px">${__cliCtx.e(item.roleTitle)} · ${__cliCtx.e(item.currentTeamName)}</div>
          <label>Приоритет</label>
          <select id="cwle_prio">
            <option value="high" ${item.priority === 'high' ? 'selected' : ''}>🔥 Главная цель</option>
            <option value="medium" ${item.priority === 'medium' ? 'selected' : ''}>⭐ План на приглашение</option>
            <option value="low" ${item.priority === 'low' ? 'selected' : ''}>👀 Наблюдение</option>
          </select>
          <label>Должность в клубе</label>
          <select id="cwle_role">
            ${myRolesList.map((r: any) => `<option value="${__cliCtx.e(r.role)}" ${(item.plannedRole || item.role) === r.role ? 'selected' : ''}>${__cliCtx.e(r.title)}</option>`).join('')}
          </select>
          <label>Планируемая компенсация / отступные</label>
          <input id="cwle_fee" value="${__cliCtx.e(item.targetFee || '')}" placeholder="Напр. €1.5M или бесплатно">
          <label>Заметка</label>
          <textarea id="cwle_note" rows="3" placeholder="Почему интересен, когда звать...">${__cliCtx.e(item.note || '')}</textarea>
          <div class="row" style="margin-top:14px;justify-content:flex-end;gap:8px">
            <button type="button" class="btn alt" id="cwle_cancel">Отмена</button>
            <button type="button" class="btn" id="cwle_save">Сохранить</button>
          </div>
        `, (mEl: any, close: any) => {
          mEl.querySelector('#cwle_cancel').onclick = close;
          mEl.querySelector('#cwle_save').onclick = async () => {
            const r = await __cliCtx.act(() => __cliCtx.api('/club/coach-watchlist/update', withT({
              id: item.id,
              priority: mEl.querySelector('#cwle_prio').value,
              plannedRole: mEl.querySelector('#cwle_role').value,
              targetFee: mEl.querySelector('#cwle_fee').value.trim(),
              note: mEl.querySelector('#cwle_note').value.trim()
            })));
            if (r) {
              close();
              __cliCtx.toast('План обновлён');
              pgClub(app);
            }
          };
        });
      });

      cb.querySelectorAll('[data-cwl-offer]').forEach((b: any) => b.onclick = () => {
        const item = cwlList.find((x: any) => x.id === b.dataset.cwlOffer);
        if (!item) return;
        const parsedFee = item.targetFee ? __cliCtx.parseFeeToMillions(item.targetFee) : NaN;
        openOffer(item, myRolesList, {
          plannedRole: item.plannedRole || item.role,
          fee: item.isFreeAgent ? '0' : (Number.isFinite(parsedFee) ? String(parsedFee) : '1'),
          note: item.note || ''
        });
      });
      return;
    }

    const loadMarket = async () => {
      const box = __cliCtx.$('#mk_list');
      box.innerHTML = '<div class="muted small">Загрузка…</div>';
      let r: any;
      try {
        const statusParam = __cliCtx.CT_STAFF === 'free' ? 'free' : 'all';
        r = await __cliCtx.api('/club/staff/market' + (q ? q + '&' : '?') + 'status=' + statusParam + '&role=' + encodeURIComponent(__cliCtx.$('#mk_role').value) + '&q=' + encodeURIComponent(__cliCtx.$('#mk_q').value.trim()));
      }
      catch (x: any) { box.innerHTML = `<div class="warn">${__cliCtx.e(x.message)}</div>`; return; }
      if (!r.members.length) {
        box.innerHTML = `<div class="muted small">${__cliCtx.CT_STAFF === 'free' ? 'Свободных тренеров и специалистов пока нет. Когда кто-либо из клубов отправит тренера в отставку, он появится здесь.' : 'Никого не найдено'}</div>`;
        return;
      }
      box.innerHTML = (r.total > r.members.length ? `<div class="muted small" style="margin-bottom:4px">Показано ${r.members.length} из ${r.total} — уточните поиск</div>` : '') +
        r.members.map((m: any, i: any) => {
          const st = m.seasonStats;
          const statsBadge = st && st.games > 0
            ? `<span class="tag sm" style="background:#f8fafc">${st.games} и · ${st.wins}В-${st.draws}Н-${st.losses}П · ${st.ppg} о/и</span>`
            : '';
          const onWl = cwlStaffSet.has(m.id) || m.onWatchlist;
          return `
        <div class="row sp" style="gap:8px;padding:8px 0;border-top:1px dashed var(--line);flex-wrap:wrap">
          <div style="min-width:220px;flex:1">
            <div class="row" style="gap:6px;flex-wrap:wrap;align-items:center">
              <button type="button" data-coach-stats="${__cliCtx.e(m.id)}" title="Открыть досье и статистику тренера" style="background:none;border:0;padding:0;margin:0;text-align:left;cursor:pointer;font:inherit;font-weight:700;color:var(--deep);text-decoration:underline;text-decoration-style:dotted;text-underline-offset:3px">${__cliCtx.e(m.name)}</button>
              <span class="muted small">${m.age ? m.age + ' лет' : ''}${m.nationality ? ' · ' + __cliCtx.e(m.nationality) : ''}</span>
              ${m.isFreeAgent ? '<span class="tag sm" style="background:#dcfce7;color:#15803d;font-weight:700">🆓 Свободен</span>' : ''}
              ${statsBadge}
            </div>
            <div class="small" style="margin-top:2px">${__cliCtx.e(m.roleTitle)} · ${m.teamLogo ? logo(m.teamLogo) : ''}<b>${__cliCtx.e(m.teamName)}</b>${m.dismissedAt ? ` <span class="muted">(в отставке с ${__cliCtx.e(m.dismissedAt)})</span>` : ''}${isAdmin && m.styleTitle ? ` · ${__cliCtx.e(m.styleTitle)}` : ''}${m.reputation ? ` · ★ ${__cliCtx.e(String(m.reputation))}` : ''}</div>
            ${isAdmin && m.specialty ? `<div class="small muted">${__cliCtx.e(m.specialty)}</div>` : ''}
          </div>
          <div class="row" style="gap:6px;flex-wrap:nowrap;align-items:center">
            ${onWl
              ? '<span class="tag sm" style="background:#fef3c7;color:#92400e">✏️ На карандаше</span>'
              : `<button type="button" class="btn alt sm mk-wl" data-i="${i}" title="Поставить тренера на карандаш">✏️</button>`}
            ${m.offered ? '<span class="tag">предложение отправлено</span>' : `<button type="button" class="btn sm mk-buy" data-i="${i}">💼 Предложить контракт</button>`}
          </div>
        </div>`;
        }).join('');
      box.querySelectorAll('.mk-buy').forEach((b: any) => b.onclick = () => openOffer(r.members[+b.dataset.i], r.myRoles));
      box.querySelectorAll('.mk-wl').forEach((b: any) => b.onclick = async () => {
        const mem = r.members[+b.dataset.i];
        if (!mem) return;
        const res = await __cliCtx.act(() => __cliCtx.api('/club/coach-watchlist/add', withT({ staffId: mem.id, plannedRole: mem.role })));
        if (res) { __cliCtx.toast(res.message || 'Тренер поставлен на карандаш'); pgClub(app); }
      });
    };
    __cliCtx.$('#mk_go') && (__cliCtx.$('#mk_go').onclick = loadMarket);
    __cliCtx.$('#mk_role') && (__cliCtx.$('#mk_role').onchange = loadMarket);
    __cliCtx.$('#mk_q') && (__cliCtx.$('#mk_q').onkeydown = (ev: any) => { if (ev.key === 'Enter') loadMarket(); });
    loadMarket();
    return;
  }

  if (__cliCtx.CT === 'friendly') {
    const fr = c.friendly || { incoming: [], outgoing: [], history: [], breaks: [] };
    const stT: Record<string, any> = { pending: ['⏳ Ждёт решения', '#fef9c3;color:#854d0e'], approved: ['✅ Матч назначен', '#dcfce7;color:#166534'], rejected: ['❌ Отклонена', '#fee2e2;color:#991b1b'], cancelled: ['↩ Отозвана', '#e2e8f0;color:#334155'], expired: ['⌛ Истекла', '#e2e8f0;color:#334155'] };
    const appr = (v: any) => v === 'approved' ? '✅' : v === 'rejected' ? '❌' : v === 'not_required' ? '—' : '⏳';
    const allTeams = (__cliCtx.S.st?.teams || []).filter((t: any) => t.id !== __cliCtx.CLUB_TID && !t.national && !t.nationalForeign && !String(t.id).startsWith('tm_nt'));
    const compName = (id: any) => (__cliCtx.S.st?.comps || []).find((x: any) => x.id === id)?.name;
    const groups: any = {};
    allTeams.forEach((t: any) => { const g = compName(t.comp) && t.comp !== 'friendly_match' ? compName(t.comp) : 'Зарубежные и прочие клубы'; (groups[g] ||= []).push(t); });
    const card = (r: any, mine: any) => `
      <div class="panel" style="margin-top:10px">
        <div class="row sp" style="flex-wrap:wrap;gap:8px">
          <b>${__cliCtx.e(r.clubName)} — ${__cliCtx.e(r.opponentName)}</b>
          <div class="row" style="gap:6px;flex-wrap:wrap">
            ${(r.isClosedFriendly || r.friendlyPrivacy === 'closed')
              ? '<span class="tag sm" style="background:#1e293b;color:#f8fafc;border-color:#334155;font-weight:700">🔒 Закрытый (только в боте)</span>'
              : '<span class="tag sm" style="background:#ecfdf5;color:#065f46;border-color:#a7f3d0">🔓 Открытый (в канал)</span>'}
            <span class="tag" style="background:${(stT[r.status] || stT.pending)[1]};font-weight:700">${(stT[r.status] || stT.pending)[0]}</span>
          </div>
        </div>
        <div class="muted small" style="margin:4px 0">
          🎮 <b>Игровое:</b> ${__cliCtx.e(r.gameDate || r.date)} ${__cliCtx.e(r.gameTime || r.time)} · 
          ⏰ <b>Настоящее:</b> ${__cliCtx.e(r.realDate || r.date)} ${__cliCtx.e(r.realTime || r.time || '19:00')} МСК · 
          ${__cliCtx.e(r.venueText)}${r.venue === 'neutral' ? ` (${__cliCtx.e(r.stadium)}${r.city ? ', ' + __cliCtx.e(r.city) : ''})` : ''} · ${r.nationalType ? '📺 <b>100 просмотров рекламы</b>' : '💶 <b>' + __cliCtx.e(r.formattedBudget) + '</b>'}
        </div>
        <div class="small">Условия: ${__cliCtx.e(r.conditions)}</div>
        ${(r.matchFormatInfo || r.subRules || r.varInfo || r.tieBreakerInfo) ? `<div class="small" style="margin-top:3px">⏱ Формат: <b>${__cliCtx.e((r.matchFormatInfo || __cliCtx.resolveClientMatchFormat(r)).label)}</b> · 🔄 Замены: <b>${__cliCtx.e((r.subRules || __cliCtx.resolveClientMatchSubRules(r)).label)}</b> · ⚖️ При ничьей: <b>${__cliCtx.e((r.tieBreakerInfo || __cliCtx.resolveClientTieBreakerRule(r)).shortLabel)}</b> · 📺 VAR: <b>${__cliCtx.e((r.varInfo || __cliCtx.resolveClientVarRule(r)).shortLabel)}</b></div>` : ''}
        <div class="muted small" style="margin-top:4px">${r.intraSquad ? `Внутрикомандный спарринг · Админ: ${appr(r.adminApproval)} · клуб-соперник не требуется` : `Админ: ${appr(r.adminApproval)}${r.needOpponentApproval ? ` · «${__cliCtx.e(r.opponentName)}»: ${appr(r.opponentApproval)}` : ` · ${__cliCtx.e(r.opponentCompName)}: решает только админ`}`}</div>
        ${r.rejectReason && r.status !== 'approved' ? `<div class="small" style="color:#991b1b;margin-top:4px">${__cliCtx.e(r.rejectReason)}</div>` : ''}
        <div class="row" style="gap:8px;flex-wrap:wrap;margin-top:6px">
          ${r.intraSquad && r.status === 'approved' && r.fixtureId ? `<button type="button" class="btn sm" data-intra-go-matches="1">⚙️ Настроить составы (11 на 11)</button><a class="btn sm alt" href="#/match/${__cliCtx.e(r.fixtureId)}">📅 Матч</a>` : ''}
          ${mine && r.status === 'pending' ? `<button class="btn sm" data-fr-cancel="${r.id}">Отозвать заявку</button>` : ''}
        </div>
      </div>`;
    const nowFr = Date.now();
    const ntInfo = fr.national || { teams: [], ads: null };
    const ntAds = ntInfo.ads || { required: 100, refundAds: 80, points: 0, ready: false, dailyLimit: 30, dailyUsed: 0, limitReached: false, cooldownMs: 180000, cooldownRemainingMs: 0, nextAvailableAt: null, blocks: {}, blockKeys: ['nt_friendly_a', 'nt_friendly_b'] };
    const ntTeams = ntInfo.teams || [];
    const ntBlocks = ntAds.blocks || {};
    const getNtBlock = (bk: any) => {
      const b = ntBlocks[bk] || {};
      const dailyLimit = Number(b.dailyLimit || ntAds.dailyLimit || 30);
      const dailyUsed = Number(b.dailyUsed || 0);
      const limitReached = !!b.limitReached || dailyUsed >= dailyLimit;
      const cdTarget = limitReached ? 0 : (Number(b.nextAvailableAt || 0) || (Number(b.cooldownRemainingMs || 0) > 0 ? nowFr + Number(b.cooldownRemainingMs) : 0));
      const inCd = cdTarget > nowFr;
      const disabled = limitReached || inCd;
      return { dailyLimit, dailyUsed, limitReached, cdTarget, inCd, disabled };
    };
    const ntBlkA = getNtBlock('nt_friendly_a');
    const ntBlkB = getNtBlock('nt_friendly_b');
    const ntAnyCd = ntBlkA.inCd || ntBlkB.inCd;
    const ntAllLimited = ntBlkA.limitReached && ntBlkB.limitReached;
    const ntOneLimited = !ntAllLimited && (ntBlkA.limitReached || ntBlkB.limitReached);
    const ntRefund = Number(ntAds.refundAds || ntInfo.refundAds || 80);
    const ntPct = Math.min(100, Math.round((ntAds.points / ntAds.required) * 100));
    const ntFmtCd = (ms: any) => { const sec = Math.max(1, Math.ceil(ms / 1000)); return String(Math.floor(sec / 60)).padStart(2, '0') + ':' + String(sec % 60).padStart(2, '0'); };
    const ntPanel = `
      <div class="panel" id="nt_panel" style="margin-top:12px;border:1.5px solid #bfdbfe">
        <h3 style="margin:0 0 4px">🇷🇺 Товарищеский матч со сборной России / U21</h3>
        <p class="muted small" style="margin:0 0 8px">Заявка стоит <b>${ntAds.required} просмотров рекламы</b>. Просмотры накапливаются на счёте клуба и списываются только при подаче заявки — после набора ${ntAds.required} можно дальше смотреть и копить просмотры. Лимит — <b>${ntAds.dailyLimit || 30} просмотров в сутки на каждый блок отдельно</b>, перерыв между просмотрами блока — <b>3 минуты</b>. Решает администратор; при отказе или отклонении заявки возвращается <b>${ntRefund} просмотров</b> (а не ${ntAds.required}). Пока игрок вызван в сборную, он не играет за клуб ни в одном матче паузы (в том числе в товарищеских).</p>
        <div style="background:var(--soft);border:1px solid var(--border);border-radius:8px;padding:10px">
          <div class="row sp" style="gap:8px;flex-wrap:wrap">
            <b>На счёте клуба: ${ntAds.points} просм. <span class="muted small" style="font-weight:400">(на заявку: ${ntAds.required})</span></b>
            <span class="muted small">Блок 1: ${ntBlkA.dailyUsed}/${ntBlkA.dailyLimit} · Блок 2: ${ntBlkB.dailyUsed}/${ntBlkB.dailyLimit}</span>
          </div>
          <div style="height:10px;background:#e2e8f0;border-radius:6px;margin:6px 0;overflow:hidden"><div style="height:100%;width:${ntPct}%;background:${ntAds.ready ? '#16a34a' : '#2563eb'}"></div></div>
          <div class="row" style="gap:8px;flex-wrap:wrap">
            <button type="button" class="btn sm" data-nt-watch="nt_friendly_a" ${ntBlkA.disabled ? 'disabled' : ''} style="font-variant-numeric:tabular-nums">▶ Смотреть рекламу (1) · ${ntBlkA.dailyUsed}/${ntBlkA.dailyLimit}${ntBlkA.inCd ? ` (<span data-nt-cd="${ntBlkA.cdTarget}">${ntFmtCd(ntBlkA.cdTarget - nowFr)}</span>)` : ntBlkA.limitReached ? ' (лимит)' : ''}</button>
            <button type="button" class="btn sm mgram-btn" data-nt-mgram="nt_friendly_a" data-mgram-btn="1" style="font-variant-numeric:tabular-nums">⚡ MGRAM (1)</button>
            <button type="button" class="btn sm alt" data-nt-watch="nt_friendly_b" ${ntBlkB.disabled ? 'disabled' : ''} style="font-variant-numeric:tabular-nums">▶ Смотреть рекламу (2) · ${ntBlkB.dailyUsed}/${ntBlkB.dailyLimit}${ntBlkB.inCd ? ` (<span data-nt-cd="${ntBlkB.cdTarget}">${ntFmtCd(ntBlkB.cdTarget - nowFr)}</span>)` : ntBlkB.limitReached ? ' (лимит)' : ''}</button>
            <button type="button" class="btn sm mgram-btn" data-nt-mgram="nt_friendly_b" data-mgram-btn="1" style="font-variant-numeric:tabular-nums">⚡ MGRAM (2)</button>
          </div>
          ${ntAllLimited ? '<div class="small" style="margin-top:6px;color:#991b1b">Дневной лимит обоих блоков исчерпан (30/30 на каждый) — продолжите позже.</div>' : ''}
          ${ntOneLimited ? '<div class="small" style="margin-top:6px;color:#92400e">Лимит одного из блоков на сегодня исчерпан — можно продолжать смотреть второй блок.</div>' : ''}
          ${ntAds.ready ? `<div class="small" style="margin-top:6px;color:#166534">Достаточно просмотров для заявки (${ntAds.points} на счёте) — можно подавать заявку ниже и продолжать копить просмотры.</div>` : ''}
        </div>
        ${ntTeams.length ? `
        <div class="row" style="gap:10px;flex-wrap:wrap;align-items:flex-end;margin-top:10px">
          <label class="small" style="flex:2;min-width:200px">Сборная<br><select id="nt_team" style="width:100%">${ntTeams.map((t: any) => `<option value="${__cliCtx.e(t.type)}">${__cliCtx.e(t.name)} · вызвано игроков: ${t.squadSize}</option>`).join('')}</select></label>
          <label class="small" style="flex:1;min-width:150px">Место проведения<br><select id="nt_venue" style="width:100%"><option value="home">У нас дома</option><option value="away">В гостях</option><option value="neutral">Нейтральное поле</option></select></label>
        </div>
        <div id="nt_neutral" class="row" style="gap:10px;margin-top:8px;display:none">
          <label class="small" style="flex:1">Стадион<br><input id="nt_nst" maxlength="80" placeholder="Название стадиона"></label>
          <label class="small" style="flex:1">Город<br><input id="nt_nct" maxlength="60" placeholder="Город"></label>
        </div>
        <div class="row" style="gap:10px;flex-wrap:wrap;align-items:flex-end;margin-top:10px">
          <label class="small" style="flex:2;min-width:200px">Пауза, где сборная собирается<br><select id="nt_break" style="width:100%"></select></label>
          <label class="small" style="flex:1;min-width:140px">Игровая дата<br><input type="date" id="nt_date" style="width:100%"></label>
          <label class="small" style="width:110px">Игровое время<br><input type="time" id="nt_time" value="15:00" style="width:100%"></label>
        </div>
        <div class="row" style="gap:10px;flex-wrap:wrap;align-items:flex-end;margin-top:10px">
          <label class="small" style="flex:1;min-width:160px">Реальная дата (МСК)<br><input type="date" id="nt_real_date" style="width:100%"></label>
          <label class="small" style="width:120px">Реальное время (МСК)<br><input type="time" id="nt_real_time" value="19:00" style="width:100%"></label>
        </div>
        ${__cliCtx.renderFriendlyRulesControlsHtml('nt', { formatLabel: 'Формат матча (таймы и длительность)', subsAutoLabel: 'По тексту условий (по умолчанию 5 / 3 окна)' })}
        <label class="small" style="display:block;margin-top:10px">Условия матча (необязательно)<br><textarea id="nt_cond" rows="2" maxlength="500" style="width:100%;max-width:560px" placeholder="Например: 2 тайма по 45 минут, неограниченное количество замен"></textarea></label>
        <div id="nt_hint" class="muted small" style="margin-top:6px"></div>
        <button type="button" class="btn" id="nt_send" style="margin-top:8px" ${ntAds.ready ? '' : 'disabled'}>Подать заявку (спишется ${ntAds.required} просмотров)</button>
        ` : '<div class="muted small" style="margin-top:8px">Сборные пока недоступны.</div>'}
      </div>`;
    const frCdTarget = Number(fr.adNextAvailableAt || 0) ||
      (Number(fr.adCooldownRemainingMs || 0) > 0 ? nowFr + Number(fr.adCooldownRemainingMs) : 0);
    const frInCd = frCdTarget > nowFr;
    const fmtFrCd = (ms: any) => {
      const s = Math.max(1, Math.ceil(ms / 1000));
      const m = Math.floor(s / 60);
      const r = s % 60;
      return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
    };
    const ip = c.intraPoolInfo || { total: (c.roster || c.squad || []).length, available: (c.roster || c.squad || []).length, gkTotal: 0, gkAvailable: 0 };
    const intraReady = ip.total >= 22;
    const intraPanel = `
      <div class="panel" id="intra_panel" style="margin-top:12px;border:1.5px solid #86efac;background:#f8fffb">
        <div class="row sp" style="gap:8px;flex-wrap:wrap">
          <h3 style="margin:0">⚽ Внутрикомандный спарринг (11 на 11 внутри клуба)</h3>
          <span class="tag" style="background:${intraReady ? '#dcfce7;color:#166534;border-color:#86efac' : '#fee2e2;color:#991b1b;border-color:#fca5a5'}">Игроков в команде: ${ip.total} (готов к игре: ${ip.available}, ВР: ${ip.gkAvailable}/${ip.gkTotal})</span>
        </div>
        <p class="muted small" style="margin:4px 0 10px">Организуйте тренировочную двусторонку внутри команды — например, <b>Основа против Запаса</b> (привлекаются игроки заявки и резерва этой команды, без дубля). Бесплатно (без траты бюджета клуба) и без согласования с другими клубами — проводится во время официальных пауз на сборные после просмотра большой рекламы и одобрения администратором.</p>
        ${!intraReady ? `<div class="small" style="color:#991b1b;background:#fef2f2;border:1px solid #fecaca;border-radius:6px;padding:8px 10px;margin-bottom:10px">⚠ Для спарринга 11 на 11 нужно минимум 22 игрока в этой команде (без учёта дубля — сейчас ${ip.total}).</div>` : ''}
        ${fr.breaks?.length ? `
        <div class="row" style="gap:10px;flex-wrap:wrap;align-items:flex-end">
          <label class="small" style="flex:1;min-width:170px">Команда 1 (хозяева)<br><input id="intra_home_lbl" maxlength="28" value="Основа" placeholder="Основа" style="width:100%"></label>
          <label class="small" style="flex:1;min-width:170px">Команда 2 (гости)<br><input id="intra_away_lbl" maxlength="28" value="Запас" placeholder="Запас" style="width:100%"></label>
          <div class="row" style="gap:4px;flex-wrap:wrap">
            <button type="button" class="btn sm alt" data-intra-preset="Основа|Запас">Основа / Запас</button>
            <button type="button" class="btn sm alt" data-intra-preset="Синие|Белые">Синие / Белые</button>
            <button type="button" class="btn sm alt" data-intra-preset="Первый состав|Второй состав">1-й / 2-й</button>
          </div>
        </div>
        <div class="row" style="gap:10px;flex-wrap:wrap;align-items:flex-end;margin-top:8px">
          <label class="small" style="flex:1;min-width:190px">Место проведения<br><select id="intra_venue" style="width:100%"><option value="home">На своей базе / стадионе</option><option value="neutral">Нейтральное поле (сборы)</option></select></label>
          <label class="small" style="flex:2;min-width:200px">Официальная пауза на сборные<br><select id="intra_break" style="width:100%">${fr.breaks.map((b: any) => `<option value="${__cliCtx.e(b.start)}|${__cliCtx.e(b.end)}" data-bid="${__cliCtx.e(b.id)}">${__cliCtx.e(b.name)} (${__cliCtx.e(b.start)} — ${__cliCtx.e(b.end)})</option>`).join('')}</select></label>
          <label class="small" style="flex:1;min-width:140px">Игровая дата (внутри паузы)<br><input type="date" id="intra_date" style="width:100%"></label>
          <label class="small" style="width:110px">Игровое время<br><input type="time" id="intra_time" value="11:30" style="width:100%"></label>
        </div>
        <div id="intra_neutral" class="row" style="gap:10px;margin-top:8px;display:none">
          <label class="small" style="flex:1">Стадион / база сборов<br><input id="intra_nst" maxlength="80" placeholder="Например: Тренировочное поле на сборах"></label>
          <label class="small" style="flex:1">Город<br><input id="intra_nct" maxlength="60" placeholder="Например: Анталья / Сочи"></label>
        </div>
        <div class="row" style="gap:10px;flex-wrap:wrap;align-items:flex-end;margin-top:8px">
          <label class="small" style="flex:1;min-width:150px">Реальная дата (МСК)<br><input type="date" id="intra_real_date" style="width:100%"></label>
          <label class="small" style="width:120px">Реальное время (МСК)<br><input type="time" id="intra_real_time" value="19:00" style="width:100%"></label>
          <div class="row" style="gap:4px;flex-wrap:wrap">
            <button type="button" class="btn sm alt" data-intra-rt="13:00">13:00</button>
            <button type="button" class="btn sm alt" data-intra-rt="15:00">15:00</button>
            <button type="button" class="btn sm alt" data-intra-rt="17:00">17:00</button>
            <button type="button" class="btn sm alt" data-intra-rt="19:00">19:00</button>
            <button type="button" class="btn sm alt" data-intra-rt="21:00">21:00</button>
          </div>
        </div>
        ${__cliCtx.renderFriendlyRulesControlsHtml('intra', { formatLabel: 'Формат спарринга (таймы и длительность)', subsAutoLabel: 'По тексту заметки (по умолчанию 5 / 3 окна)' })}
        <label class="small" style="display:block;margin-top:8px">Заметка к спаррингу (необязательно)<br><textarea id="intra_cond" rows="2" maxlength="500" style="width:100%;max-width:560px" placeholder="Например: Двусторонка 11 на 11: проверка резерва, неограниченное количество замен"></textarea></label>
        <div id="intra_ad_quota" class="small" style="margin-top:6px;color:var(--deep);font-weight:600"></div>
        <div class="row" style="gap:8px;flex-wrap:wrap;margin-top:8px">
          <button type="button" class="btn" id="intra_send" ${(intraReady && !frInCd) ? '' : 'disabled'} style="font-variant-numeric:tabular-nums">${frInCd ? `<span data-fr-cd="${frCdTarget}">Перерыв ${fmtFrCd(frCdTarget - nowFr)}</span>` : '⚽ Подать заявку на спарринг (большая реклама + клик)'}</button>
          <button type="button" class="btn mgram-btn" id="intra_send_mgram" ${intraReady ? 'data-mgram-btn="1"' : 'disabled data-mgram-locked="1"'}>⚡ MGRAM (без лимитов)</button>
        </div>` : '<div class="muted small">Ближайших пауз на сборные в календаре нет — назначить спарринг можно только во время паузы на сборные.</div>'}
      </div>`;
    cb.innerHTML = `
      ${intraPanel}
      <div class="panel" style="margin-top:12px">
        <h3 style="margin:0">Приглашения на товарищеские матчи (${fr.incoming.length})</h3>
        <p class="muted small" style="margin:4px 0 0">Клубы РПЛ приглашают вас сыграть в паузу на сборные. Матч состоится, если согласятся и вы, и администратор. Перерыв между показами рекламы — 2 мин.</p>
        ${fr.incoming.length ? fr.incoming.map((r: any) => `
          <div class="panel" style="margin-top:10px;border:1.5px solid #bbf7d0;background:#fafdfb">
            <div class="row sp" style="gap:8px;flex-wrap:wrap">
              <span><b>${__cliCtx.e(r.clubName)}</b> зовёт вас на товарищеский матч</span>
              ${(r.isClosedFriendly || r.friendlyPrivacy === 'closed')
                ? '<span class="tag sm" style="background:#1e293b;color:#f8fafc;border-color:#334155;font-weight:700">🔒 Закрытый (только в боте)</span>'
                : '<span class="tag sm" style="background:#ecfdf5;color:#065f46;border-color:#a7f3d0">🔓 Открытый (в канал)</span>'}
            </div>
            <div class="small" style="margin:4px 0">
              🎮 <b>Игровое время:</b> ${__cliCtx.e(r.gameDate || r.date)} ${__cliCtx.e(r.gameTime || r.time)} · 
              ⏰ <b>Настоящее время:</b> ${__cliCtx.e(r.realDate || r.date)} ${__cliCtx.e(r.realTime || r.time || '19:00')} МСК · 
              ${__cliCtx.e(r.venueText)}${r.venue === 'neutral' ? ` (${__cliCtx.e(r.stadium)}${r.city ? ', ' + __cliCtx.e(r.city) : ''})` : ''}
            </div>
            <div class="small" style="margin:4px 0">💶 Бюджет матча: <b>${__cliCtx.e(r.formattedBudget)}</b> (получит ваш клуб)</div>
            <div class="small">Условия: ${__cliCtx.e(r.conditions)}</div>
            ${(r.matchFormatInfo || r.subRules || r.varInfo || r.tieBreakerInfo) ? `<div class="small" style="margin-top:3px">⏱ Формат: <b>${__cliCtx.e((r.matchFormatInfo || __cliCtx.resolveClientMatchFormat(r)).label)}</b> · 🔄 Замены: <b>${__cliCtx.e((r.subRules || __cliCtx.resolveClientMatchSubRules(r)).label)}</b> · ⚖️ При ничьей: <b>${__cliCtx.e((r.tieBreakerInfo || __cliCtx.resolveClientTieBreakerRule(r)).shortLabel)}</b> · 📺 VAR: <b>${__cliCtx.e((r.varInfo || __cliCtx.resolveClientVarRule(r)).shortLabel)}</b></div>` : ''}
            <div class="row" style="gap:8px;margin-top:8px;flex-wrap:wrap">
              <button class="btn" data-fr-ok="${r.id}" ${frInCd ? 'disabled' : ''} style="font-variant-numeric:tabular-nums">${frInCd ? `<span data-fr-cd="${frCdTarget}">Перерыв ${fmtFrCd(frCdTarget - nowFr)}</span>` : 'Принять'}</button>
              <button type="button" class="btn mgram-btn" data-fr-ok-mgram="${r.id}" data-mgram-btn="1">⚡ MGRAM (принять)</button>
              <button class="btn sm" data-fr-no="${r.id}">Отклонить</button>
            </div>
          </div>`).join('') : '<div class="muted small" style="margin-top:8px">Входящих приглашений нет.</div>'}
      </div>
      ${ntPanel}
      <div class="panel" style="margin-top:12px">
        <h3 style="margin:0 0 6px">Предложить товарищеский матч</h3>
        ${fr.breaks.length ? `
        <div class="muted small" style="margin-bottom:10px">Бюджет клуба: <b>${__cliCtx.e(c.formattedBudget)}</b>. Бюджет матча спишется после всех согласий. Выберите соперника, место, игровое время в сетке сезона и настоящее время трансляции.</div>
        
        <div class="row" style="gap:10px;flex-wrap:wrap;align-items:flex-end">
          <label class="small" style="flex:2;min-width:220px">Соперник<br><select id="fr_opp" style="width:100%"><option value="">— выберите команду —</option>
            ${Object.keys(groups).map((g: any) => `<optgroup label="${__cliCtx.e(g)}">${groups[g].map((t: any) => `<option value="${t.id}" data-comp="${__cliCtx.e(t.comp)}">${__cliCtx.e(t.name)}</option>`).join('')}</optgroup>`).join('')}
          </select></label>
          <label class="small" style="flex:1;min-width:160px">Место проведения<br><select id="fr_venue" style="width:100%"><option value="home">У нас дома</option><option value="away">В гостях</option><option value="neutral">Нейтральное поле</option></select></label>
        </div>

        <div id="fr_neutral" class="row" style="gap:10px;margin-top:8px;display:none">
          <label class="small" style="flex:1">Стадион<br><input id="fr_nst" maxlength="80" placeholder="Название стадиона"></label>
          <label class="small" style="flex:1">Город<br><input id="fr_nct" maxlength="60" placeholder="Город"></label>
        </div>

        <div style="background:var(--soft);border:1px solid var(--border);border-radius:8px;padding:12px;margin-top:10px">
          <div style="font-weight:700;font-size:13px;margin-bottom:8px;display:flex;align-items:center;gap:6px">🎮 1. Игровое время матча (в календаре сезона)</div>
          <div class="row" style="gap:10px;flex-wrap:wrap;align-items:flex-end">
            <label class="small" style="flex:2;min-width:200px">Официальная пауза<br><select id="fr_break" style="width:100%">${fr.breaks.map((b: any) => `<option value="${b.start}|${b.end}" data-bid="${__cliCtx.e(b.id)}">${__cliCtx.e(b.name)} (${__cliCtx.e(b.start)} — ${__cliCtx.e(b.end)})</option>`).join('')}</select></label>
            <label class="small" style="flex:1;min-width:140px">Игровая дата<br><input type="date" id="fr_date" style="width:100%"></label>
            <label class="small" style="width:110px">Игровое время<br><input type="time" id="fr_time" value="15:00" style="width:100%"></label>
          </div>
          <div class="muted small" style="margin-top:4px">Виртуальная дата матча в календаре, когда игра происходит по сюжету сезона.</div>
        </div>

        <div style="background:var(--soft);border:1px solid var(--border);border-radius:8px;padding:12px;margin-top:10px">
          <div style="font-weight:700;font-size:13px;margin-bottom:8px;display:flex;align-items:center;gap:6px">⏰ 2. Настоящее время матча (по МСК)</div>
          <div class="row" style="gap:10px;flex-wrap:wrap;align-items:flex-end">
            <label class="small" style="flex:1;min-width:160px">Реальная дата (МСК)<br><input type="date" id="fr_real_date" style="width:100%"></label>
            <label class="small" style="width:120px">Реальное время (МСК)<br><input type="time" id="fr_real_time" value="19:00" style="width:100%"></label>
            <div class="row" style="gap:4px;flex-wrap:wrap">
              <button type="button" class="btn sm alt" data-fr-rt="13:00">13:00</button>
              <button type="button" class="btn sm alt" data-fr-rt="15:00">15:00</button>
              <button type="button" class="btn sm alt" data-fr-rt="17:00">17:00</button>
              <button type="button" class="btn sm alt" data-fr-rt="19:00">19:00</button>
              <button type="button" class="btn sm alt" data-fr-rt="21:00">21:00</button>
            </div>
          </div>
          <div class="muted small" style="margin-top:4px">Реальное московское время проведения матча или стрима трансляции.</div>
        </div>

        ${__cliCtx.renderFriendlyRulesControlsHtml('fr', { formatLabel: 'Формат спарринга / матча (таймы и длительность)', subsAutoLabel: 'По тексту условий (по умолчанию 5 / 3 окна)' })}
        <label class="small" style="display:block;margin-top:10px">Условия матча<br><textarea id="fr_cond" rows="2" maxlength="500" style="width:100%;max-width:560px" placeholder="Например: 2 тайма по 45 минут, неограниченное количество замен, смешанный состав"></textarea></label>
        <div class="row" style="gap:8px;margin-top:8px;align-items:flex-end;flex-wrap:wrap">
          <label class="small">Бюджет матча, €<br><input type="number" id="fr_budget" min="1" step="10000" placeholder="500000"></label>
          <button type="button" class="btn sm" data-fr-b="250000">250 тыс.</button><button type="button" class="btn sm" data-fr-b="500000">500 тыс.</button><button type="button" class="btn sm" data-fr-b="1000000">1 млн</button>
        </div>
        <div id="fr_route" class="muted small" style="margin-top:8px">Выберите соперника — покажу, кто должен согласовать матч.</div>
        <div id="fr_ad_quota" class="small" style="margin-top:6px;color:var(--deep);font-weight:600"></div>
        <div class="row" style="gap:8px;flex-wrap:wrap;margin-top:10px">
          <button class="btn" id="fr_send" ${frInCd ? 'disabled' : ''} style="font-variant-numeric:tabular-nums">${frInCd ? `<span data-fr-cd="${frCdTarget}">Перерыв ${fmtFrCd(frCdTarget - Date.now())}</span>` : 'Подать заявку (большая реклама + клик)'}</button>
          <button type="button" class="btn mgram-btn" id="fr_send_mgram" data-mgram-btn="1">⚡ MGRAM (без лимитов)</button>
        </div>` : '<div class="muted small">Ближайших пауз на сборные в календаре нет.</div>'}
      </div>
      <div class="panel" style="margin-top:12px">
        <h3 style="margin:0">Мои заявки</h3>
        ${fr.outgoing.length ? fr.outgoing.map((r: any) => card(r, true)).join('') : '<div class="muted small" style="margin-top:8px">Вы ещё не подавали заявок.</div>'}
        ${fr.history.length ? `<h3 style="margin:16px 0 0">История приглашений вам</h3>${fr.history.map((r: any) => card(r, false)).join('')}` : ''}
      </div>`;
    if (window.__frCdTimer) { clearInterval(window.__frCdTimer); window.__frCdTimer = null; }
    if (frInCd) {
      window.__frCdTimer = setInterval(() => {
        if (!document.body.contains(cb) || !cb.querySelector('[data-fr-cd]')) {
          clearInterval(window.__frCdTimer);
          window.__frCdTimer = null;
          return;
        }
        const nowTick = Date.now();
        let needReload = false;
        cb.querySelectorAll('[data-fr-cd]').forEach((cdEl: any) => {
          const target = Number(cdEl.dataset.frCd || 0);
          const rem = target - nowTick;
          if (rem > 0) cdEl.textContent = `Перерыв ${fmtFrCd(rem)}`;
          else needReload = true;
        });
        if (needReload) {
          clearInterval(window.__frCdTimer);
          window.__frCdTimer = null;
          setTimeout(() => pgClub(app), 400);
        }
      }, 1000);
    }
    if (window.__ntCdTimer) { clearInterval(window.__ntCdTimer); window.__ntCdTimer = null; }
    const ntBox = cb.querySelector('#nt_panel');
    if (ntBox) {
      const q = (sel: any) => ntBox.querySelector(sel);
      if (ntAnyCd) {
        window.__ntCdTimer = setInterval(() => {
          const els = ntBox.querySelectorAll('[data-nt-cd]');
          if (!document.body.contains(ntBox) || !els.length) { clearInterval(window.__ntCdTimer); window.__ntCdTimer = null; return; }
          const nowTick = Date.now();
          let needReload = false;
          els.forEach((el: any) => {
            const rem = Number(el.dataset.ntCd) - nowTick;
            if (rem > 0) el.textContent = ntFmtCd(rem);
            else needReload = true;
          });
          if (needReload) { clearInterval(window.__ntCdTimer); window.__ntCdTimer = null; setTimeout(() => pgClub(app), 300); }
        }, 1000);
      }
      ntBox.querySelectorAll('[data-nt-watch]').forEach((b: any) => b.onclick = async () => {
        if (b.disabled) return;
        b.disabled = true;
        try {
          const blockKey = b.dataset.ntWatch;
          const ext = await __cliCtx.ensureExt();
          const adRes = await ext.runAdsgramBlock(
            blockKey,
            'Матч со сборной России',
            'Досмотрите рекламу до конца — просмотр зачислится на счёт клуба.',
            { teamId: __cliCtx.CLUB_TID }
          );
          if (!adRes) return;
          const r = await __cliCtx.act(() => __cliCtx.api('/club/friendly/national/ad-credit', withT({ blockKey, adProof: adRes.adProof })), 'Просмотр засчитан');
          pgClub(app);
        } finally {
          if (document.body.contains(b)) b.disabled = false;
        }
      });
      ntBox.querySelectorAll('[data-nt-mgram]').forEach((b: any) => b.onclick = async () => {
        if (b.disabled) return;
        b.disabled = true;
        b.dataset.busy = '1';
        try {
          const blockKey = b.dataset.ntMgram;
          const ext = await __cliCtx.ensureExt();
          const adRes = await ext.runMgramBlock(
            blockKey,
            'MGRAM · Матч со сборной России',
            'Выполните задание MGRAM (без лимитов, пауза 2 сек) — просмотр сразу зачислится на счёт клуба.',
            { teamId: __cliCtx.CLUB_TID }
          );
          if (!adRes) return;
          const r = await __cliCtx.act(() => __cliCtx.api('/club/friendly/national/ad-credit', withT({ blockKey, adProof: adRes.adProof })), 'Просмотр засчитан (MGRAM)');
          pgClub(app);
        } finally {
          delete b.dataset.busy;
          if (document.body.contains(b)) {
            b.disabled = false;
            window.__RPL_EXT__?.startMgramCooldownTick?.();
          }
        }
      });
      if (q('#nt_team')) {
        const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Moscow' });
        q('#nt_real_date').value = today;
        q('#nt_real_date').min = today;
        const curTeam = () => ntTeams.find((t: any) => t.type === q('#nt_team').value);
        const syncDate = () => {
          const v = q('#nt_break').value;
          if (!v) return;
          const [a, z] = v.split('|');
          q('#nt_date').min = a;
          q('#nt_date').max = z;
          if (!q('#nt_date').value || q('#nt_date').value < a || q('#nt_date').value > z) q('#nt_date').value = a;
        };
        const fillBreaks = () => {
          const t = curTeam();
          const bs = t?.breaks || [];
          q('#nt_break').innerHTML = bs.length
            ? bs.map((b: any) => `<option value="${__cliCtx.e(b.start)}|${__cliCtx.e(b.end)}">${__cliCtx.e(b.name)} (${__cliCtx.e(b.start)} — ${__cliCtx.e(b.end)})</option>`).join('')
            : '<option value="">нет пауз, где эта сборная собирается</option>';
          q('#nt_hint').textContent = !bs.length ? 'У этой сборной пока нет назначенных матчей в паузах — заявку подать нельзя.'
            : (t.squadSize < 14 ? 'Сборная ещё не сформирована — администратор не вызвал достаточно игроков.' : '');
          syncDate();
        };
        q('#nt_team').onchange = fillBreaks;
        q('#nt_break').onchange = syncDate;
        q('#nt_venue').onchange = () => { q('#nt_neutral').style.display = q('#nt_venue').value === 'neutral' ? 'flex' : 'none'; };
        fillBreaks();
        __cliCtx.bindFriendlyRulesControls(ntBox, 'nt', '#nt_cond');
        q('#nt_send').onclick = async () => {
          if (q('#nt_send').disabled) return;
          const r = await __cliCtx.act(() => __cliCtx.api('/club/friendly/national/request', withT({
            opponentType: q('#nt_team').value,
            venue: q('#nt_venue').value,
            neutralStadium: q('#nt_nst').value,
            neutralCity: q('#nt_nct').value,
            gameDate: q('#nt_date').value,
            gameTime: q('#nt_time').value,
            realDate: q('#nt_real_date').value,
            realTime: q('#nt_real_time').value,
            ...__cliCtx.readFriendlyRulesPayload(ntBox, 'nt'),
            conditions: q('#nt_cond').value
          })), 'Заявка на матч со сборной отправлена');
          if (r) pgClub(app);
        };
      }
    }
    cb.querySelectorAll('[data-fr-ok]').forEach((b: any) => b.onclick = async () => {
      if (b.disabled) return;
      b.disabled = true;
      try {
        const ext = await __cliCtx.ensureExt();
        const adRes = await ext.runAdsgramBlock(
          'friendly_accept',
          'Принятие приглашения на товарищеский матч',
          'Для подтверждения участия клубу РПЛ необходимо просмотреть рекламу.',
          { teamId: __cliCtx.CLUB_TID }
        );
        if (!adRes) return;
        const r = await __cliCtx.act(() => __cliCtx.api('/club/friendly/respond', withT({ requestId: b.dataset.frOk, action: 'approve', adProof: adRes.adProof })), 'Приглашение принято');
        if (r) pgClub(app);
      } finally {
        if (document.body.contains(b)) b.disabled = false;
      }
    });
    cb.querySelectorAll('[data-fr-ok-mgram]').forEach((b: any) => b.onclick = async () => {
      if (b.disabled) return;
      b.disabled = true;
      b.dataset.busy = '1';
      try {
        const ext = await __cliCtx.ensureExt();
        const adRes = await ext.runMgramBlock(
          'friendly_accept',
          'MGRAM · Принятие товарищеского матча',
          'Выполните задание MGRAM (без перерывов и ограничений, пауза 2 сек) для подтверждения участия.',
          { teamId: __cliCtx.CLUB_TID }
        );
        if (!adRes) return;
        const r = await __cliCtx.act(() => __cliCtx.api('/club/friendly/respond', withT({ requestId: b.dataset.frOkMgram, action: 'approve', adProof: adRes.adProof })), 'Приглашение принято (MGRAM)');
        if (r) pgClub(app);
      } finally {
        delete b.dataset.busy;
        if (document.body.contains(b)) {
          b.disabled = false;
          window.__RPL_EXT__?.startMgramCooldownTick?.();
        }
      }
    });
    cb.querySelectorAll('[data-fr-no]').forEach((b: any) => b.onclick = async () => { const r = await __cliCtx.act(() => __cliCtx.api('/club/friendly/respond', withT({ requestId: b.dataset.frNo, action: 'reject' })), 'Приглашение отклонено'); if (r) pgClub(app); });
    cb.querySelectorAll('[data-fr-cancel]').forEach((b: any) => b.onclick = async () => { const r = await __cliCtx.act(() => __cliCtx.api('/club/friendly/respond', withT({ requestId: b.dataset.frCancel, action: 'cancel' })), (d: any) => d?.message || 'Заявка отозвана'); if (r) pgClub(app); });
    cb.querySelectorAll('[data-intra-go-matches]').forEach((b: any) => b.onclick = () => { __cliCtx.CT = 'matches'; pgClub(app); });
    const intraBox = cb.querySelector('#intra_panel');
    if (intraBox) {
      const iq = (sel: any) => intraBox.querySelector(sel);
      const todayMskStr = new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Moscow' });
      const mskHour = Number(new Date().toLocaleString('en-GB', { timeZone: 'Europe/Moscow', hour: '2-digit', hour12: false }));
      const tomorrowMskStr = new Date(Date.now() + 86400000).toLocaleDateString('en-CA', { timeZone: 'Europe/Moscow' });
      const defIntraRealDate = mskHour >= 18 ? tomorrowMskStr : todayMskStr;
      const syncIntraBreak = () => {
        const brkEl = iq('#intra_break');
        const dtEl = iq('#intra_date');
        if (!brkEl || !dtEl || !brkEl.value) return;
        const [a, z] = brkEl.value.split('|');
        dtEl.min = a;
        dtEl.max = z;
        if (!dtEl.value || dtEl.value < a || dtEl.value > z) dtEl.value = a;
        const bid = brkEl.selectedOptions[0]?.dataset?.bid || '';
        const used = (fr.breakUsage && bid) ? (fr.breakUsage[bid] || 0) : 0;
        const lim = fr.breakLimit || 9;
        if (iq('#intra_ad_quota')) {
          iq('#intra_ad_quota').textContent = `Заявок в выбранный перерыв на сборные: ${used} / ${lim} (требуется просмотр и клик по большой рекламе · перерыв 2 мин)`;
        }
        if (iq('#intra_send')) iq('#intra_send').disabled = !intraReady || used >= lim || frCdTarget > Date.now();
      };
      if (iq('#intra_break')) {
        iq('#intra_break').onchange = syncIntraBreak;
        syncIntraBreak();
      }
      if (iq('#intra_date')) {
        iq('#intra_date').onchange = syncIntraBreak;
      }
      if (iq('#intra_real_date')) { iq('#intra_real_date').value = defIntraRealDate; iq('#intra_real_date').min = todayMskStr; }
      if (iq('#intra_venue')) iq('#intra_venue').onchange = () => {
        if (iq('#intra_neutral')) iq('#intra_neutral').style.display = iq('#intra_venue').value === 'neutral' ? 'flex' : 'none';
      };
      intraBox.querySelectorAll('[data-intra-preset]').forEach((btn: any) => btn.onclick = () => {
        const [h, a] = String(btn.dataset.intraPreset || '').split('|');
        if (iq('#intra_home_lbl') && h) iq('#intra_home_lbl').value = h;
        if (iq('#intra_away_lbl') && a) iq('#intra_away_lbl').value = a;
      });
      intraBox.querySelectorAll('[data-intra-rt]').forEach((btn: any) => btn.onclick = () => {
        if (iq('#intra_real_time')) iq('#intra_real_time').value = btn.dataset.intraRt;
      });
      __cliCtx.bindFriendlyRulesControls(intraBox, 'intra', '#intra_cond');
      if (iq('#intra_send')) iq('#intra_send').onclick = async () => {
        const intraBtn = iq('#intra_send');
        if (!intraBtn || intraBtn.disabled) return;
        intraBtn.disabled = true;
        try {
          const ext = await __cliCtx.ensureExt();
          const adRes = await ext.runAdsgramBlock(
            'friendly_request',
            'Заявка на внутрикомандный спарринг',
            'Посмотрите большую рекламу и обязательно нажмите на рекламное предложение.',
            { teamId: __cliCtx.CLUB_TID }
          );
          if (!adRes) return;
          const r = await __cliCtx.act(() => __cliCtx.api('/club/friendly/intra/request', withT({
            homeLabel: iq('#intra_home_lbl')?.value,
            awayLabel: iq('#intra_away_lbl')?.value,
            venue: iq('#intra_venue')?.value || 'home',
            neutralStadium: iq('#intra_nst')?.value,
            neutralCity: iq('#intra_nct')?.value,
            gameDate: iq('#intra_date')?.value,
            gameTime: iq('#intra_time')?.value,
            realDate: iq('#intra_real_date')?.value,
            realTime: iq('#intra_real_time')?.value,
            ...__cliCtx.readFriendlyRulesPayload(intraBox, 'intra'),
            conditions: iq('#intra_cond')?.value,
            adProof: adRes.adProof
          })), (d: any) => d?.message || 'Заявка на спарринг отправлена администратору');
          if (r) pgClub(app);
        } finally {
          if (document.body.contains(intraBtn)) intraBtn.disabled = false;
        }
      };
      if (iq('#intra_send_mgram')) iq('#intra_send_mgram').onclick = async () => {
        const intraMgBtn = iq('#intra_send_mgram');
        if (!intraMgBtn || intraMgBtn.disabled) return;
        intraMgBtn.disabled = true;
        intraMgBtn.dataset.busy = '1';
        try {
          const ext = await __cliCtx.ensureExt();
          const adRes = await ext.runMgramBlock(
            'friendly_request',
            'MGRAM · Заявка на внутрикомандный спарринг',
            'Выполните задание MGRAM (без лимитов по заявкам и без 2-минутного перерыва, пауза 2 сек).',
            { teamId: __cliCtx.CLUB_TID }
          );
          if (!adRes) return;
          const r = await __cliCtx.act(() => __cliCtx.api('/club/friendly/intra/request', withT({
            homeLabel: iq('#intra_home_lbl')?.value,
            awayLabel: iq('#intra_away_lbl')?.value,
            venue: iq('#intra_venue')?.value || 'home',
            neutralStadium: iq('#intra_nst')?.value,
            neutralCity: iq('#intra_nct')?.value,
            gameDate: iq('#intra_date')?.value,
            gameTime: iq('#intra_time')?.value,
            realDate: iq('#intra_real_date')?.value,
            realTime: iq('#intra_real_time')?.value,
            ...__cliCtx.readFriendlyRulesPayload(intraBox, 'intra'),
            conditions: iq('#intra_cond')?.value,
            adProof: adRes.adProof
          })), (d: any) => d?.message || 'Заявка на спарринг отправлена администратору (MGRAM)');
          if (r) pgClub(app);
        } finally {
          delete intraMgBtn.dataset.busy;
          if (document.body.contains(intraMgBtn)) {
            intraMgBtn.disabled = !intraReady;
            window.__RPL_EXT__?.startMgramCooldownTick?.();
          }
        }
      };
    }
    if (__cliCtx.$('#fr_send')) {
      const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Moscow' });
      if (__cliCtx.$('#fr_real_date') && !__cliCtx.$('#fr_real_date').value) {
        __cliCtx.$('#fr_real_date').value = today;
        __cliCtx.$('#fr_real_date').min = today;
      }
      cb.querySelectorAll('[data-fr-rt]').forEach((b: any) => b.onclick = () => { __cliCtx.$('#fr_real_time').value = b.dataset.frRt; });
      const syncBreak = () => {
        const [a, z] = __cliCtx.$('#fr_break').value.split('|');
        __cliCtx.$('#fr_date').min = a;
        __cliCtx.$('#fr_date').max = z;
        if (!__cliCtx.$('#fr_date').value || __cliCtx.$('#fr_date').value < a || __cliCtx.$('#fr_date').value > z) __cliCtx.$('#fr_date').value = a;
        const bid = __cliCtx.$('#fr_break').selectedOptions[0]?.dataset?.bid || '';
        const used = (fr.breakUsage && bid) ? (fr.breakUsage[bid] || 0) : 0;
        const lim = fr.breakLimit || 9;
        if (__cliCtx.$('#fr_ad_quota')) {
          __cliCtx.$('#fr_ad_quota').textContent = `Заявок в выбранный перерыв на сборные: ${used} / ${lim} (требуется просмотр и клик по большой рекламе · перерыв 2 мин)`;
        }
        __cliCtx.$('#fr_send').disabled = used >= lim || frCdTarget > Date.now();
      };
      const frBreakEl = __cliCtx.$('#fr_break');
      if (frBreakEl) { frBreakEl.onchange = syncBreak; syncBreak(); }
      const frVenueEl = __cliCtx.$('#fr_venue');
      if (frVenueEl) frVenueEl.onchange = () => { if (__cliCtx.$('#fr_neutral')) __cliCtx.$('#fr_neutral').style.display = frVenueEl.value === 'neutral' ? 'flex' : 'none'; };
      const frOppEl = __cliCtx.$('#fr_opp');
      if (frOppEl) frOppEl.onchange = () => {
        const o = frOppEl.selectedOptions[0];
        if (__cliCtx.$('#fr_route')) __cliCtx.$('#fr_route').innerHTML = !o || !o.value ? 'Выберите соперника — покажу, кто должен согласовать матч.' : (o.dataset.comp === 'rpl' || o.dataset.comp === 'fnl') ? '👥 Соперник из РПЛ / Первой лиги: нужны согласие его клуба <b>и</b> администратора.' : '🛡 Соперник из низших лиг: заявку рассмотрит только администратор.';
      };
      cb.querySelectorAll('[data-fr-b]').forEach((b: any) => b.onclick = () => { if (__cliCtx.$('#fr_budget')) __cliCtx.$('#fr_budget').value = b.dataset.frB; });
      __cliCtx.bindFriendlyRulesControls(cb, 'fr', '#fr_cond');
      const frSendBtn = __cliCtx.$('#fr_send');
      if (frSendBtn) frSendBtn.onclick = async () => {
        if (frSendBtn.disabled) return;
        frSendBtn.disabled = true;
        try {
          const ext = await __cliCtx.ensureExt();
          const adRes = await ext.runAdsgramBlock(
            'friendly_request',
            'Заявка на товарищеский матч',
            'Посмотрите большую рекламу и обязательно нажмите на рекламное предложение.',
            { teamId: __cliCtx.CLUB_TID }
          );
          if (!adRes) return;
          const r = await __cliCtx.act(() => __cliCtx.api('/club/friendly/request', withT({
            opponentId: __cliCtx.$('#fr_opp').value,
            venue: __cliCtx.$('#fr_venue').value,
            neutralStadium: __cliCtx.$('#fr_nst').value,
            neutralCity: __cliCtx.$('#fr_nct').value,
            gameDate: __cliCtx.$('#fr_date').value,
            gameTime: __cliCtx.$('#fr_time').value,
            realDate: __cliCtx.$('#fr_real_date').value,
            realTime: __cliCtx.$('#fr_real_time').value,
            date: __cliCtx.$('#fr_date').value,
            time: __cliCtx.$('#fr_time').value,
            ...__cliCtx.readFriendlyRulesPayload(cb, 'fr'),
            conditions: __cliCtx.$('#fr_cond').value,
            budget: +__cliCtx.$('#fr_budget').value,
            adProof: adRes.adProof
          })), 'Заявка отправлена');
          if (r) pgClub(app);
        } finally {
          if (document.body.contains(frSendBtn)) frSendBtn.disabled = false;
        }
      };
      const frSendMgramBtn = __cliCtx.$('#fr_send_mgram');
      if (frSendMgramBtn) frSendMgramBtn.onclick = async () => {
        if (frSendMgramBtn.disabled) return;
        frSendMgramBtn.disabled = true;
        frSendMgramBtn.dataset.busy = '1';
        try {
          const ext = await __cliCtx.ensureExt();
          const adRes = await ext.runMgramBlock(
            'friendly_request',
            'MGRAM · Заявка на товарищеский матч',
            'Выполните задание MGRAM (без лимита за паузу и без 2-минутного перерыва, пауза 2 сек).',
            { teamId: __cliCtx.CLUB_TID }
          );
          if (!adRes) return;
          const r = await __cliCtx.act(() => __cliCtx.api('/club/friendly/request', withT({
            opponentId: __cliCtx.$('#fr_opp').value,
            venue: __cliCtx.$('#fr_venue').value,
            neutralStadium: __cliCtx.$('#fr_nst').value,
            neutralCity: __cliCtx.$('#fr_nct').value,
            gameDate: __cliCtx.$('#fr_date').value,
            gameTime: __cliCtx.$('#fr_time').value,
            realDate: __cliCtx.$('#fr_real_date').value,
            realTime: __cliCtx.$('#fr_real_time').value,
            date: __cliCtx.$('#fr_date').value,
            time: __cliCtx.$('#fr_time').value,
            ...__cliCtx.readFriendlyRulesPayload(cb, 'fr'),
            conditions: __cliCtx.$('#fr_cond').value,
            budget: +__cliCtx.$('#fr_budget').value,
            adProof: adRes.adProof
          })), 'Заявка отправлена (MGRAM)');
          if (r) pgClub(app);
        } finally {
          delete frSendMgramBtn.dataset.busy;
          if (document.body.contains(frSendMgramBtn)) {
            frSendMgramBtn.disabled = false;
            window.__RPL_EXT__?.startMgramCooldownTick?.();
          }
        }
      };
    }
    window.__RPL_EXT__?.startMgramCooldownTick?.();
    return;
  }

  if (__cliCtx.CT === 'transfers') {
    const inc = c.incomingTransfers || [];
    const outg = c.outgoingTransfers || [];
    const rwTr = c.registrationWindow || { canEdit: true };
    const rosterSwapList = c.roster || c.squad || [];
    const wlList = Array.isArray(c.watchlist) ? c.watchlist : [];
    const wlPidSet = new Set(wlList.map((w: any) => w.playerId).filter(Boolean));

    const trSubTabs = `
      <div class="tabs" style="margin-bottom:14px">
        <button type="button" data-ctt="rpl" class="${__cliCtx.CTT === 'rpl' ? 'on' : ''}">🔄 Трансферы лиги ${(inc.length + outg.length) ? `(${inc.length + outg.length})` : ''}</button>
        <button type="button" data-ctt="euro" class="${__cliCtx.CTT === 'euro' ? 'on' : ''}">🌍 Из Европы</button>
        <button type="button" data-ctt="free" class="${__cliCtx.CTT === 'free' ? 'on' : ''}">🆓 Свободные агенты (${c.freeAgentsCount || 0})</button>
        <button type="button" data-ctt="watchlist" class="${__cliCtx.CTT === 'watchlist' ? 'on' : ''}">✏️ На карандаш${wlList.length ? ` (${wlList.length})` : ''}</button>
      </div>`;

    if (__cliCtx.CTT === 'watchlist') {
      const prioMeta : Record<string, any> = {
        high: { label: '🔥 Главная цель', bg: '#fee2e2', col: '#991b1b', br: '#fca5a5' },
        medium: { label: '⭐ План на покупку', bg: '#fef3c7', col: '#92400e', br: '#fcd34d' },
        low: { label: '👀 Наблюдение', bg: '#e0f2fe', col: '#0369a1', br: '#7dd3fc' }
      };
      const planTypeLabel : Record<string, any> = { transfer: 'Трансфер', loan: 'Аренда', free_agent: 'Свободный агент' };
      const cntHigh = wlList.filter((w: any) => w.priority === 'high').length;
      const cntMed = wlList.filter((w: any) => w.priority === 'medium').length;
      const cntLow = wlList.filter((w: any) => w.priority === 'low').length;

      const qNorm = __cliCtx.WATCHLIST_SEARCH.trim().toLowerCase();
      const filteredWl = wlList.filter((w: any) => {
        if (__cliCtx.WATCHLIST_FILTER !== 'all' && w.priority !== __cliCtx.WATCHLIST_FILTER) return false;
        if (qNorm) {
          const hay = [w.name, w.currentTeamName, w.pos, w.nation, w.note, w.targetFee].filter(Boolean).join(' ').toLowerCase();
          if (!hay.includes(qNorm)) return false;
        }
        return true;
      });

      cb.innerHTML = `
        ${trSubTabs}
        <div class="panel" style="margin-bottom:14px">
          <div class="row sp" style="flex-wrap:wrap;gap:10px;margin-bottom:10px">
            <div>
              <h3 style="margin:0">✏️ Поставить игрока на карандаш</h3>
              <p class="muted small" style="margin:4px 0 0">Добавляйте любых интересующих футболистов в шорт-лист клуба: следите за их клубом, статистикой, статусом и планируйте будущие покупки.</p>
            </div>
            <div class="row" style="gap:6px">
              <button type="button" class="btn sm on" id="wl_mode_db">🔍 Из базы игроков</button>
              <button type="button" class="btn sm alt" id="wl_mode_custom">🌍 Внешний игрок</button>
            </div>
          </div>

          <div id="wl_db_wrap" class="row" style="gap:10px;flex-wrap:wrap;align-items:flex-start;margin-bottom:10px">
            <div class="sug" style="flex:2;min-width:240px">
              <label class="small muted">Поиск любого игрока (РПЛ, ФНЛ, Медиалига, свободные агенты)</label>
              <input id="wl_psearch" placeholder="Начните вводить имя или фамилию игрока..." autocomplete="off">
              <div class="list" id="wl_plist" hidden></div>
            </div>
            <div id="wl_db_sel" style="padding-top:24px"></div>
          </div>

          <div id="wl_custom_wrap" style="display:none;margin-bottom:10px">
            <div class="row" style="gap:10px;flex-wrap:wrap">
              <div style="flex:2;min-width:190px">
                <label class="small muted">Имя и фамилия игрока</label>
                <input id="wl_cname" placeholder="Напр. Жоао Невеш">
              </div>
              <div style="min-width:120px">
                <label class="small muted">Позиция</label>
                <select id="wl_cpos">
                  ${__cliCtx.CLIENT_POSES.map((pos: any) => `<option value="${pos}" ${pos === 'ЦП' ? 'selected' : ''}>${pos}</option>`).join('')}
                </select>
              </div>
              <div style="flex:1.4;min-width:160px">
                <label class="small muted">Текущий клуб</label>
                <input id="wl_cclub" placeholder="Напр. ПСЖ / Бенфика">
              </div>
              <div style="width:95px">
                <label class="small muted">Возраст</label>
                <input type="number" id="wl_cage" min="14" max="48" placeholder="22">
              </div>
              <div style="flex:1;min-width:130px">
                <label class="small muted">Страна</label>
                <input id="wl_ccountry" placeholder="Португалия">
              </div>
            </div>
          </div>

          <div class="row" style="gap:10px;flex-wrap:wrap;align-items:flex-end">
            <div style="min-width:170px">
              <label class="small muted">Приоритет</label>
              <select id="wl_priority">
                <option value="high">🔥 Главная цель</option>
                <option value="medium" selected>⭐ План на покупку</option>
                <option value="low">👀 Наблюдение</option>
              </select>
            </div>
            <div style="min-width:160px">
              <label class="small muted">Планируемый формат</label>
              <select id="wl_type">
                <option value="transfer">Полноценный трансфер</option>
                <option value="loan">Аренда</option>
                <option value="free_agent">Свободный агент</option>
              </select>
            </div>
            <div style="min-width:160px;flex:1">
              <label class="small muted">Планируемый бюджет</label>
              <input id="wl_fee" placeholder="Напр. €2.5M или бесплатно">
            </div>
            <div style="min-width:220px;flex:2">
              <label class="small muted">Заметка скаута / цель покупки</label>
              <input id="wl_note" placeholder="Напр. Усиление центра поля в зимнее окно">
            </div>
            <div>
              <button type="button" class="btn" id="btn_wl_add">✏️ Поставить на карандаш</button>
            </div>
          </div>
        </div>

        <div class="panel">
          <div class="row sp" style="flex-wrap:wrap;gap:10px;margin-bottom:12px">
            <h3 style="margin:0">📋 Шорт-лист клуба (${wlList.length})</h3>
            <input id="wl_filter_q" value="${__cliCtx.e(__cliCtx.WATCHLIST_SEARCH)}" placeholder="Фильтр по игроку, клубу или заметке..." style="max-width:280px">
          </div>
          <div class="row" style="gap:6px;flex-wrap:wrap;margin-bottom:12px">
            <button type="button" class="btn sm ${__cliCtx.WATCHLIST_FILTER === 'all' ? 'on' : 'alt'}" data-wl-f="all">Все (${wlList.length})</button>
            <button type="button" class="btn sm ${__cliCtx.WATCHLIST_FILTER === 'high' ? 'on' : 'alt'}" data-wl-f="high">🔥 Главные цели (${cntHigh})</button>
            <button type="button" class="btn sm ${__cliCtx.WATCHLIST_FILTER === 'medium' ? 'on' : 'alt'}" data-wl-f="medium">⭐ В планах (${cntMed})</button>
            <button type="button" class="btn sm ${__cliCtx.WATCHLIST_FILTER === 'low' ? 'on' : 'alt'}" data-wl-f="low">👀 Наблюдение (${cntLow})</button>
          </div>

          ${filteredWl.length ? `
            <div class="wrap">
              <table>
                <thead>
                  <tr>
                    <th class="l">Игрок</th>
                    <th>Поз.</th>
                    <th>Возр.</th>
                    <th class="l">Текущий клуб и статус</th>
                    <th class="l">Статистика сезона</th>
                    <th class="l">План покупки и заметка</th>
                    <th>Действия</th>
                  </tr>
                </thead>
                <tbody>
                  ${filteredWl.map((w: any) => {
                    const pr = prioMeta[w.priority] || prioMeta.medium;
                    const leg = __cliCtx.resolveLegionBadge(w);
                    const legTag = w.isCustom ? '' : `<span class="tag sm" style="${leg.tagClass === 'legion' ? 'background:#fee2e2;color:#991b1b;border-color:#fca5a5' : (leg.tagClass === 'eaeu' ? 'background:#f0fdf4;color:#166534;border-color:#bbf7d0' : 'background:#eff6ff;color:#1e40af;border-color:#bfdbfe')}">${__cliCtx.e(leg.label)}</span>`;
                    const statsHtml = __cliCtx.formatWatchlistSeasonStats(w);
                    const statusAlerts = [
                      w.isOwnPlayer ? '<span class="tag sm" style="background:#dcfce7;color:#166534;font-weight:700">✅ Уже в составе</span>' : '',
                      w.hasPendingOffer ? '<span class="tag sm" style="background:#fef3c7;color:#92400e;font-weight:700">⏳ Заявка подана</span>' : '',
                      w.becameFreeAgent ? '<span class="tag sm" style="background:#dcfce7;color:#15803d;font-weight:700">🆓 Стал свободным агентом!</span>' : (w.clubChanged ? `<span class="tag sm" style="background:#e0f2fe;color:#0369a1">🔄 Сменил клуб (ранее: ${__cliCtx.e(w.addedTeamName)})</span>` : ''),
                      !w.available && w.unavailText ? `<span class="tag sm" style="background:#fde8e6;color:#991b1b">${__cliCtx.e(w.unavailText)}</span>` : ''
                    ].filter(Boolean).join(' ');
                    const nameBtnHtml = w.isCustom || !w.playerId
                      ? `<button type="button" data-wl-custom-info="${__cliCtx.e(w.id)}" title="Открыть карточку внешнего игрока" style="background:none;border:0;padding:0;margin:0;text-align:left;cursor:pointer;font:inherit;font-weight:700;color:var(--deep);text-decoration:underline;text-decoration-style:dotted;text-underline-offset:3px">${__cliCtx.e(w.name)}</button>`
                      : `<button type="button" data-player-stats="${__cliCtx.e(w.playerId)}" title="Открыть подробную статистику игрока" style="background:none;border:0;padding:0;margin:0;text-align:left;cursor:pointer;font:inherit;font-weight:700;color:var(--deep);text-decoration:underline;text-decoration-style:dotted;text-underline-offset:3px">${__cliCtx.e(w.name)}</button>`;
                    return `<tr>
                      <td class="l" style="white-space:normal;min-width:170px">
                        <div>${nameBtnHtml}</div>
                        <div style="margin-top:3px;display:flex;gap:4px;flex-wrap:wrap;align-items:center">
                          ${legTag}
                          <span class="muted small">${__cliCtx.e(w.nation || '')}</span>
                        </div>
                      </td>
                      <td>${__cliCtx.clientPosBadgeHtml({ pos: w.pos, altPositions: w.altPositions })}</td>
                      <td>${w.age ? w.age : '—'}</td>
                      <td class="l" style="white-space:normal;min-width:185px">
                        <div class="row" style="gap:6px;align-items:center">
                          ${w.currentTeamLogo ? `<img class="t-logo sm" src="${w.currentTeamLogo}" alt="" style="width:18px;height:18px">` : ''}
                          <b>${__cliCtx.e(w.currentTeamName)}</b>
                        </div>
                        <div class="muted small">${__cliCtx.e(w.currentCompName || '')}${w.loanFrom ? ` · аренда из ${__cliCtx.e(w.loanFrom)}` : ''}</div>
                        ${statusAlerts ? `<div style="margin-top:4px;display:flex;gap:4px;flex-wrap:wrap">${statusAlerts}</div>` : ''}
                      </td>
                      <td class="l">${statsHtml}</td>
                      <td class="l" style="white-space:normal;min-width:210px">
                        <div class="row" style="gap:4px;flex-wrap:wrap;margin-bottom:4px">
                          <span class="tag sm" style="background:${pr.bg};color:${pr.col};border-color:${pr.br};font-weight:700">${pr.label}</span>
                          <span class="tag sm">${__cliCtx.e(planTypeLabel[w.plannedType] || w.plannedType)}</span>
                          ${w.targetFee ? `<span class="tag sm" style="background:#fef08a;color:#713f12;font-weight:700">💶 ${__cliCtx.e(w.targetFee)}</span>` : ''}
                        </div>
                        ${w.note ? `<div class="small" style="color:#334155;line-height:1.4">${__cliCtx.e(w.note)}</div>` : '<div class="muted small">Без заметки</div>'}
                      </td>
                      <td>
                        <div class="row" style="gap:5px;flex-wrap:nowrap;justify-content:center">
                          ${(!w.isOwnPlayer && !w.hasPendingOffer) ? `<button type="button" class="btn sm" data-wl-buy="${__cliCtx.e(w.id)}" title="Перейти к оформлению перехода">💼 Купить</button>` : ''}
                          <button type="button" class="btn alt sm" data-wl-edit="${__cliCtx.e(w.id)}" title="Редактировать план и заметку">✏️</button>
                          <button type="button" class="btn alt sm" data-wl-del="${__cliCtx.e(w.id)}" style="color:#b91c1c;border-color:#fca5a5" title="Убрать с карандаша">🗑️</button>
                        </div>
                      </td>
                    </tr>`;
                  }).join('')}
                </tbody>
              </table>
            </div>
          ` : `<div class="empty">${wlList.length ? 'По выбранному фильтру игроков на карандаше нет.' : 'Список «На карандаше» пока пуст. Найдите любого игрока выше и добавьте в планы на покупку.'}</div>`}
        </div>
      `;

      cb.querySelectorAll('[data-ctt]').forEach((b: any) => b.onclick = () => { __cliCtx.CTT = b.dataset.ctt; pgClub(app); });
      cb.querySelectorAll('[data-wl-f]').forEach((b: any) => b.onclick = () => { __cliCtx.WATCHLIST_FILTER = b.dataset.wlF; pgClub(app); });
      const filterInp = __cliCtx.$('#wl_filter_q');
      if (filterInp) {
        let wlFTimer: any;
        filterInp.oninput = () => {
          __cliCtx.WATCHLIST_SEARCH = filterInp.value;
          clearTimeout(wlFTimer);
          wlFTimer = setTimeout(() => {
            const pos = filterInp.selectionStart || __cliCtx.WATCHLIST_SEARCH.length;
            pgClub(app).then(() => {
              const nextInp = __cliCtx.$('#wl_filter_q');
              if (nextInp) { nextInp.focus(); nextInp.setSelectionRange(pos, pos); }
            });
          }, 220);
        };
      }

      let wlMode = 'db';
      let wlSelectedPlayer: any = null;
      const btnModeDb = __cliCtx.$('#wl_mode_db');
      const btnModeCustom = __cliCtx.$('#wl_mode_custom');
      const wrapDb = __cliCtx.$('#wl_db_wrap');
      const wrapCustom = __cliCtx.$('#wl_custom_wrap');
      if (btnModeDb && btnModeCustom) {
        btnModeDb.onclick = () => {
          wlMode = 'db';
          btnModeDb.className = 'btn sm on';
          btnModeCustom.className = 'btn sm alt';
          if (wrapDb) wrapDb.style.display = 'flex';
          if (wrapCustom) wrapCustom.style.display = 'none';
        };
        btnModeCustom.onclick = () => {
          wlMode = 'custom';
          btnModeCustom.className = 'btn sm on';
          btnModeDb.className = 'btn sm alt';
          if (wrapDb) wrapDb.style.display = 'none';
          if (wrapCustom) wrapCustom.style.display = 'block';
        };
      }

      const wlInp = __cliCtx.$('#wl_psearch');
      const wlBox = __cliCtx.$('#wl_plist');
      const wlSel = __cliCtx.$('#wl_db_sel');
      let wlSearchCache: any = [];
      let wlTimer: any;
      if (wlInp && wlBox) {
        wlInp.oninput = () => {
          wlSelectedPlayer = null;
          if (wlSel) wlSel.innerHTML = '';
          clearTimeout(wlTimer);
          wlTimer = setTimeout(async () => {
            const v = wlInp.value.trim();
            if (v.length < 2) { wlBox.hidden = true; return; }
            const r = await __cliCtx.api('/players/search?limit=25&q=' + encodeURIComponent(v));
            wlSearchCache = Array.isArray(r) ? r : [];
            wlBox.hidden = !wlSearchCache.length;
            wlBox.innerHTML = wlSearchCache.map((p: any) => `<div data-wl-pid="${p.id}"><b>${__cliCtx.e(p.name)}</b> <span class="muted small">${__cliCtx.e(p.pos)} · ${p.age ? p.age + ' л. · ' : ''}${__cliCtx.e(p.team || 'Свободный агент')}</span></div>`).join('');
          }, 200);
        };
        wlBox.onclick = (ev: any) => {
          const row = ev.target.closest('[data-wl-pid]');
          if (!row) return;
          const pid = row.dataset.wlPid;
          const p = wlSearchCache.find((x: any) => x.id === pid);
          wlSelectedPlayer = p || { id: pid, name: row.textContent.trim() };
          wlInp.value = wlSelectedPlayer.name + (wlSelectedPlayer.team ? ' (' + wlSelectedPlayer.team + ')' : '');
          wlBox.hidden = true;
          if (wlSel) wlSel.innerHTML = `<span class="tag" style="background:#dcfce7;color:#166534;font-weight:700">✓ Выбран: ${__cliCtx.e(wlSelectedPlayer.name)}</span>`;
          if (__cliCtx.$('#wl_type') && (!wlSelectedPlayer.teamId)) {
            __cliCtx.$('#wl_type').value = 'free_agent';
          }
        };
      }

      const btnWlAdd = __cliCtx.$('#btn_wl_add');
      if (btnWlAdd) {
        btnWlAdd.onclick = async () => {
          const priority = __cliCtx.$('#wl_priority')?.value || 'medium';
          const plannedType = __cliCtx.$('#wl_type')?.value || 'transfer';
          const targetFee = __cliCtx.$('#wl_fee')?.value?.trim() || '';
          const note = __cliCtx.$('#wl_note')?.value?.trim() || '';
          const payload = wlMode === 'db'
            ? { playerId: wlSelectedPlayer?.id || '', priority, plannedType, targetFee, note }
            : {
                customName: __cliCtx.$('#wl_cname')?.value?.trim() || '',
                customPos: __cliCtx.$('#wl_cpos')?.value || 'ЦП',
                customTeam: __cliCtx.$('#wl_cclub')?.value?.trim() || '',
                customAge: __cliCtx.$('#wl_cage')?.value || '',
                customCountry: __cliCtx.$('#wl_ccountry')?.value?.trim() || '',
                priority,
                plannedType,
                targetFee,
                note
              };
          if (wlMode === 'db' && !payload.playerId) return __cliCtx.toast('Сначала выберите игрока из выпадающего списка или переключитесь на «Внешний игрок»', true);
          if (wlMode === 'custom' && !payload.customName) return __cliCtx.toast('Укажите имя и фамилию игрока', true);
          btnWlAdd.disabled = true;
          const r = await __cliCtx.act(() => __cliCtx.api('/club/watchlist/add', withT(payload)));
          if (r) {
            __cliCtx.toast(r.message || 'Игрок поставлен на карандаш');
            pgClub(app);
          } else {
            btnWlAdd.disabled = false;
          }
        };
      }

      cb.querySelectorAll('[data-wl-custom-info]').forEach((b: any) => b.onclick = () => {
        const item = wlList.find((x: any) => x.id === b.dataset.wlCustomInfo);
        if (!item) return;
        const pr = prioMeta[item.priority] || prioMeta.medium;
        __cliCtx.modal(`
          <div class="row sp" style="margin-bottom:10px">
            <div class="row" style="gap:8px;align-items:center">
              ${__cliCtx.clientPosBadgeHtml({ pos: item.pos, altPositions: item.altPositions || [] })}
              <h3 style="margin:0">${__cliCtx.e(item.name)}</h3>
            </div>
            <button type="button" class="btn alt sm" id="wlc_x">✕</button>
          </div>
          <div class="small" style="line-height:1.65;color:#334155">
            <div><b>Статус:</b> Внешний игрок (вне базы лиги)</div>
            <div><b>Клуб:</b> ${__cliCtx.e(item.currentTeamName || 'Не указан')}</div>
            <div><b>Страна:</b> ${__cliCtx.e(item.nation || 'Не указана')}${item.age ? ` · <b>Возраст:</b> ${item.age} лет` : ''}</div>
            <div style="margin-top:8px;display:flex;gap:6px;flex-wrap:wrap">
              <span class="tag sm" style="background:${pr.bg};color:${pr.col};border-color:${pr.br};font-weight:700">${pr.label}</span>
              <span class="tag sm">${__cliCtx.e(planTypeLabel[item.plannedType] || item.plannedType)}</span>
              ${item.targetFee ? `<span class="tag sm" style="background:#fef08a;color:#713f12;font-weight:700">💶 ${__cliCtx.e(item.targetFee)}</span>` : ''}
            </div>
            ${item.note ? `<div style="margin-top:10px;padding:8px 10px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px"><b>Заметка:</b> ${__cliCtx.e(item.note)}</div>` : ''}
          </div>
          <div class="row" style="margin-top:14px;justify-content:flex-end">
            <button type="button" class="btn" id="wlc_close">Закрыть</button>
          </div>
        `, (mEl: any, close: any) => {
          mEl.querySelector('#wlc_x')?.addEventListener('click', close);
          mEl.querySelector('#wlc_close')?.addEventListener('click', close);
        });
      });

      cb.querySelectorAll('[data-wl-del]').forEach((b: any) => b.onclick = async () => {
        const r = await __cliCtx.act(() => __cliCtx.api('/club/watchlist/remove', withT({ id: b.dataset.wlDel })));
        if (r) { __cliCtx.toast(r.message || 'Игрок убран с карандаша'); pgClub(app); }
      });

      cb.querySelectorAll('[data-wl-edit]').forEach((b: any) => b.onclick = () => {
        const item = wlList.find((x: any) => x.id === b.dataset.wlEdit);
        if (!item) return;
        __cliCtx.modal(`
          <h3 style="margin:0 0 10px">✏️ План по игроку: ${__cliCtx.e(item.name)}</h3>
          <div class="muted small" style="margin-bottom:12px">${__cliCtx.e(item.pos)} · ${__cliCtx.e(item.currentTeamName)}</div>
          <label>Приоритет</label>
          <select id="wle_prio">
            <option value="high" ${item.priority === 'high' ? 'selected' : ''}>🔥 Главная цель</option>
            <option value="medium" ${item.priority === 'medium' ? 'selected' : ''}>⭐ План на покупку</option>
            <option value="low" ${item.priority === 'low' ? 'selected' : ''}>👀 Наблюдение</option>
          </select>
          <label>Планируемый формат сделки</label>
          <select id="wle_type">
            <option value="transfer" ${item.plannedType === 'transfer' ? 'selected' : ''}>Полноценный трансфер</option>
            <option value="loan" ${item.plannedType === 'loan' ? 'selected' : ''}>Аренда</option>
            <option value="free_agent" ${item.plannedType === 'free_agent' ? 'selected' : ''}>Свободный агент</option>
          </select>
          <label>Планируемый бюджет</label>
          <input id="wle_fee" value="${__cliCtx.e(item.targetFee || '')}" placeholder="Напр. €2.5M или 2.5">
          <label>Заметка скаута</label>
          <textarea id="wle_note" rows="3" placeholder="Комментарий, когда и зачем покупать...">${__cliCtx.e(item.note || '')}</textarea>
          <div class="row" style="margin-top:14px;justify-content:flex-end;gap:8px">
            <button type="button" class="btn alt" id="wle_cancel">Отмена</button>
            <button type="button" class="btn" id="wle_save">Сохранить</button>
          </div>
        `, (mEl: any, close: any) => {
          mEl.querySelector('#wle_cancel').onclick = close;
          mEl.querySelector('#wle_save').onclick = async () => {
            const r = await __cliCtx.act(() => __cliCtx.api('/club/watchlist/update', withT({
              id: item.id,
              priority: mEl.querySelector('#wle_prio').value,
              plannedType: mEl.querySelector('#wle_type').value,
              targetFee: mEl.querySelector('#wle_fee').value.trim(),
              note: mEl.querySelector('#wle_note').value.trim()
            })));
            if (r) {
              close();
              __cliCtx.toast('План обновлён');
              pgClub(app);
            }
          };
        });
      });

      cb.querySelectorAll('[data-wl-buy]').forEach((b: any) => b.onclick = () => {
        const item = wlList.find((x: any) => x.id === b.dataset.wlBuy);
        if (!item) return;
        if (item.isFreeAgent) {
          __cliCtx.WATCHLIST_PREFILL = { tab: 'free', q: item.name };
          __cliCtx.CTT = 'free';
          pgClub(app);
        } else if (item.isAbroad || item.isCustom) {
          __cliCtx.WATCHLIST_PREFILL = {
            tab: 'euro',
            name: item.name,
            pos: item.pos,
            age: item.age || '',
            country: item.nation || '',
            club: (item.currentTeamName || '').replace(/\s*\([^)]*\)$/, ''),
            fee: item.targetFee || '',
            plannedType: item.plannedType || 'transfer'
          };
          __cliCtx.CTT = 'euro';
          pgClub(app);
        } else {
          __cliCtx.WATCHLIST_PREFILL = {
            tab: 'rpl',
            playerId: item.playerId,
            displayName: `${item.name} (${item.pos} · ${item.currentTeamName})`,
            fee: item.targetFee || '',
            plannedType: item.plannedType || 'transfer'
          };
          __cliCtx.CTT = 'rpl';
          pgClub(app);
        }
      });

      return;
    }

    if (__cliCtx.CTT === 'free') {
      const pendingFa = [...(outg || []), ...(c.scheduledTransfers || [])].filter((t: any) => t.type === 'free_agent' && (t.status === 'pending' || t.status === 'scheduled'));
      const pendingFaIds = new Set(pendingFa.map((t: any) => t.pid));
      cb.innerHTML = `
        ${trSubTabs}
        <div class="panel">
          <div class="row sp" style="flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:10px">
            <div>
              <h3 style="margin:0">🆓 Рынок свободных агентов</h3>
              <p class="muted small" style="margin:4px 0 0">Футболисты без контракта с клубом. Заявка на подписание отправляется администратору лиги — после его одобрения игрок переходит в общий состав клуба.</p>
            </div>
            <label style="display:inline-flex;align-items:center;gap:6px;font-size:12.5px;cursor:pointer;margin:0">
              <input type="checkbox" id="fa_auto_reg" style="width:auto" ${rwTr.canEdit ? 'checked' : 'disabled'}>
              <span>После одобрения включить в заявку на сезон (если окно открыто и есть место до ${c.squadMax})</span>
            </label>
          </div>
          ${pendingFa.length ? `
            <div style="background:#fffbeb;border:1px solid #fcd34d;border-radius:8px;padding:8px 12px;margin-bottom:12px">
              <div style="font-weight:700;font-size:13px;color:#92400e">⏳ Заявки на подписание свободных агентов, ожидающие одобрения админа (${pendingFa.length}):</div>
              <div class="row" style="gap:6px;flex-wrap:wrap;margin-top:5px">
                ${pendingFa.map((t: any) => `<span class="tag sm" style="background:#fff;border-color:#fde68a"><b>${__cliCtx.e(t.pName || t.playerName)}</b> (${__cliCtx.e(t.pos)})</span>`).join('')}
              </div>
            </div>
          ` : ''}
          <div class="row" style="gap:8px;flex-wrap:wrap;margin-bottom:12px">
            <input id="fa_q" placeholder="Поиск по имени, стране или бывшему клубу..." style="flex:2;min-width:220px">
            <select id="fa_pos" style="flex:1;min-width:160px;max-width:240px">
              <option value="ALL">Все позиции</option>
              <option value="ВР">Вратари (ВР)</option>
              <option value="DEF">Защитники (ЦЗ / ЛЗ / ПЗ)</option>
              <option value="MID">Полузащитники (ОП / ЦП / АП)</option>
              <option value="ATT">Нападающие (ЛВ / ПВ / ЦФ)</option>
            </select>
          </div>
          <div data-tr-cd-banner class="warn" style="display:none;margin-bottom:10px"></div>
          <div id="fa_list" class="wrap"><div class="muted small">Загрузка списка свободных агентов…</div></div>
        </div>`;

      cb.querySelectorAll('[data-ctt]').forEach((b: any) => b.onclick = () => { __cliCtx.CTT = b.dataset.ctt; pgClub(app); });
      __cliCtx.syncTransferCooldownUi(c.team.id);
      if (__cliCtx.WATCHLIST_PREFILL?.tab === 'free') {
        if (__cliCtx.$('#fa_q') && __cliCtx.WATCHLIST_PREFILL.q) __cliCtx.$('#fa_q').value = __cliCtx.WATCHLIST_PREFILL.q;
        __cliCtx.WATCHLIST_PREFILL = null;
      }

      const loadFreeAgents = async () => {
        const q = __cliCtx.$('#fa_q')?.value.trim() || '';
        const pos = __cliCtx.$('#fa_pos')?.value || 'ALL';
        const box = __cliCtx.$('#fa_list');
        if (!box) return;
        try {
          const data = await __cliCtx.api('/free-agents?q=' + encodeURIComponent(q) + '&pos=' + encodeURIComponent(pos));
          const list = data.players || [];
          if (!list.length) {
            box.innerHTML = `<div class="empty">${q || pos !== 'ALL'
              ? 'По выбранному фильтру свободные агенты не найдены.'
              : 'Свободных агентов пока нет. Игроки попадают сюда после расторжения контракта или добавления в базу.'}</div>`;
            return;
          }
          box.innerHTML = `<table><thead><tr><th class="l">Игрок</th><th>Поз.</th><th>Возраст</th><th class="l">Гражданство</th><th class="l">Бывший клуб</th>${isAdmin ? '<th class="l">Стиль</th>' : ''}<th></th></tr></thead><tbody>
            ${list.map((p: any) => {
              const leg = __cliCtx.resolveLegionBadge(p);
              const legTag = `<span class="tag" style="${leg.tagClass === 'legion' ? 'background:#fee2e2;color:#991b1b;border-color:#fca5a5' : (leg.tagClass === 'eaeu' ? 'background:#f0fdf4;color:#166534;border-color:#bbf7d0' : 'background:#eff6ff;color:#1e40af;border-color:#bfdbfe')}">${__cliCtx.e(leg.label)}</span>`;
              const isPendingFa = pendingFaIds.has(p.id);
              const onWl = wlPidSet.has(p.id);
              const wlBtn = onWl
                ? '<span class="tag sm" style="background:#fef3c7;color:#92400e">✏️ На карандаше</span>'
                : `<button type="button" class="btn alt sm" data-wl-fa="${p.id}" title="Поставить игрока на карандаш">✏️ На карандаш</button>`;
              return `<tr>
                <td class="l"><button type="button" data-player-stats="${__cliCtx.e(p.id)}" title="Открыть подробную статистику игрока" style="background:none;border:0;padding:0;margin:0;text-align:left;cursor:pointer;font:inherit;font-weight:700;color:var(--deep);text-decoration:underline;text-decoration-style:dotted;text-underline-offset:3px">${__cliCtx.e(p.name)}</button></td>
                <td>${__cliCtx.clientPosBadgeHtml(p)}</td>
                <td>${__cliCtx.age(p.born)}${__cliCtx.isBday(p.born) ? ' 🎂' : ''}</td>
                <td class="l">${legTag} <span class="small muted">${__cliCtx.e(p.nation || 'Россия')}</span></td>
                <td class="l small">${p.formerClub ? `<span class="tag">${__cliCtx.e(p.formerClub)}</span>` : '<span class="muted">Свободный агент</span>'}${p.releasedAt ? `<div class="muted" style="font-size:11px">с ${__cliCtx.e(p.releasedAt)}</div>` : ''}</td>
                ${isAdmin ? `<td class="l muted small" style="white-space:normal;max-width:280px">${__cliCtx.e(p.style || '')}</td>` : ''}
                <td><div class="row" style="gap:5px;flex-wrap:nowrap">${wlBtn}${isPendingFa
                  ? '<span class="tag" style="background:#fef3c7;color:#92400e;font-weight:700">⏳ На одобрении у админа</span>'
                  : `<button class="btn sm" data-fa-sign="${p.id}">Подписать в состав</button><button type="button" class="btn sm mgram-btn" data-fa-sign-mgram="${p.id}" data-mgram-btn="1">⚡ MGRAM</button>`}</div></td>
              </tr>`;
            }).join('')}
          </tbody></table>`;
          box.querySelectorAll('[data-wl-fa]').forEach((btn: any) => btn.onclick = async () => {
            btn.disabled = true;
            const r = await __cliCtx.act(() => __cliCtx.api('/club/watchlist/add', withT({ playerId: btn.dataset.wlFa, plannedType: 'free_agent' })));
            if (r) { __cliCtx.toast(r.message || 'Игрок поставлен на карандаш'); pgClub(app); }
            else btn.disabled = false;
          });
          box.querySelectorAll('[data-fa-sign]').forEach((btn: any) => btn.onclick = async () => {
            btn.disabled = true;
            const adProof = await __cliCtx.ensureTransferAdProof('Заявка на подписание свободного агента');
            if (!adProof) {
              if (__cliCtx.getTransferCooldownLeftMs(c.team.id) > 0) __cliCtx.syncTransferCooldownUi(c.team.id);
              else btn.disabled = false;
              return;
            }
            const resSign = await __cliCtx.act(() => __cliCtx.api('/club/free-agent/sign', withT({ playerId: btn.dataset.faSign, register: !!__cliCtx.$('#fa_auto_reg')?.checked, adProof })));
            if (resSign) {
              if (resSign.transferCooldown) __cliCtx.setTransferCooldown(c.team.id, resSign.transferCooldown);
              else __cliCtx.applyLastTransferAdCooldown(c.team.id);
              __cliCtx.toast(resSign.message || 'Заявка отправлена админу на одобрение');
              pgClub(app);
            }
            else {
              btn.disabled = false;
              __cliCtx.applyLastTransferAdCooldown(c.team.id);
            }
          });
          box.querySelectorAll('[data-fa-sign-mgram]').forEach((btn: any) => btn.onclick = async () => {
            btn.disabled = true;
            btn.dataset.busy = '1';
            const adProof = await __cliCtx.ensureTransferAdProof('Заявка на подписание свободного агента', undefined, true);
            if (!adProof) {
              delete btn.dataset.busy;
              btn.disabled = false;
              window.__RPL_EXT__?.startMgramCooldownTick?.();
              return;
            }
            const resSign = await __cliCtx.act(() => __cliCtx.api('/club/free-agent/sign', withT({ playerId: btn.dataset.faSignMgram, register: !!__cliCtx.$('#fa_auto_reg')?.checked, adProof })));
            delete btn.dataset.busy;
            if (resSign) {
              __cliCtx.toast(resSign.message || 'Заявка отправлена админу на одобрение (MGRAM)');
              pgClub(app);
            } else {
              btn.disabled = false;
              window.__RPL_EXT__?.startMgramCooldownTick?.();
            }
          });
          __cliCtx.syncTransferCooldownUi(c.team.id);
          window.__RPL_EXT__?.startMgramCooldownTick?.();
        } catch (err: any) {
          box.innerHTML = `<div class="warn">${__cliCtx.e(err.message || 'Ошибка загрузки')}</div>`;
        }
      };

      let faTimer: any;
      __cliCtx.$('#fa_q') && (__cliCtx.$('#fa_q').oninput = () => { clearTimeout(faTimer); faTimer = setTimeout(loadFreeAgents, 200); });
      __cliCtx.$('#fa_pos') && (__cliCtx.$('#fa_pos').onchange = loadFreeAgents);
      loadFreeAgents();
      return;
    }

    if (__cliCtx.CTT === 'euro') {
      cb.innerHTML = `${trSubTabs}${__cliCtx.renderEuropeanTransferPanelHtml()}`;
      cb.querySelectorAll('[data-ctt]').forEach((b: any) => b.onclick = () => { __cliCtx.CTT = b.dataset.ctt; pgClub(app); });
      __cliCtx.setupEuropeanTransferHandlers(app, () => pgClub(app));
      if (__cliCtx.WATCHLIST_PREFILL?.tab === 'euro') {
        const pf = __cliCtx.WATCHLIST_PREFILL;
        __cliCtx.WATCHLIST_PREFILL = null;
        if (__cliCtx.$('#tr_name') && pf.name) __cliCtx.$('#tr_name').value = pf.name;
        if (__cliCtx.$('#tr_pos') && pf.pos) __cliCtx.$('#tr_pos').value = pf.pos;
        if (__cliCtx.$('#tr_age') && pf.age) __cliCtx.$('#tr_age').value = pf.age;
        if (__cliCtx.$('#tr_country') && pf.country) __cliCtx.$('#tr_country').value = pf.country;
        if (__cliCtx.$('#tr_club') && pf.club) __cliCtx.$('#tr_club').value = pf.club;
        if (__cliCtx.$('#tr_fee') && pf.fee) {
          const num = __cliCtx.parseFeeToMillions(pf.fee);
          if (Number.isFinite(num)) {
            __cliCtx.$('#tr_fee').value = String(num);
            __cliCtx.$('#tr_fee').dispatchEvent(new Event('input'));
          }
        }
        if (__cliCtx.$('#tr_type') && pf.plannedType === 'loan') {
          __cliCtx.$('#tr_type').value = 'loan';
          __cliCtx.$('#tr_type').dispatchEvent(new Event('change'));
        }
      }
      return;
    }

    const sched = c.scheduledTransfers || [];
    cb.innerHTML = `
      ${trSubTabs}
      ${sched.length ? `
        <div class="panel" style="background:#f0f9ff;border:1.5px solid #7dd3fc">
          <h3 style="margin:0 0 6px;color:#0369a1">🗓️ Согласовано — ждут открытия ТО (${sched.length})</h3>
          <p class="muted small" style="margin:0 0 10px">Трансферное окно сейчас закрыто. Эти сделки уже одобрены и завершатся автоматически (игроки перейдут и бюджеты пересчитаются) сразу при следующем открытии ТО.</p>
          <div style="display:flex;flex-direction:column;gap:8px">
            ${sched.map((t: any) => {
              const isIncoming = t.to === c.team.id;
              return `
                <div class="row sp" style="padding:9px 12px;background:#fff;border:1px solid #bae6fd;border-radius:8px;flex-wrap:wrap;gap:8px;align-items:center">
                  <div class="row" style="gap:6px;flex-wrap:wrap;align-items:center">
                    <span class="tag sm" style="background:${isIncoming ? '#dcfce7;color:#166534' : '#fee2e2;color:#991b1b'};font-weight:700">${isIncoming ? '⬇️ Придёт в клуб' : '⬆️ Уйдёт из клуба'}</span>
                    <b>${__cliCtx.e(t.pName || t.playerName)}</b>
                    <span class="tag sm">${__cliCtx.e(t.pos || 'Игрок')}</span>
                    <span class="muted small">${__cliCtx.e(t.fromName || 'Свободный агент')} → ${__cliCtx.e(t.toName || 'Клуб')}</span>
                    ${t.fee ? `<span class="tag sm" style="background:#fef3c7;color:#92400e;font-weight:700">${__cliCtx.e(t.fee)}</span>` : ''}
                  </div>
                  <span class="tag sm" style="background:#0284c7;color:#fff;font-weight:700">🗓️ Придёт при открытии ТО</span>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      ` : ''}
      <div class="panel">
        <div class="row sp" style="margin-bottom:8px">
          <div>
            <h3 style="margin:0">Входящие предложения по вашим игрокам (${inc.length})</h3>
            <p class="muted small" style="margin:4px 0 0">Запросы на покупку, аренду или обмен игроков вашего клуба. По регламенту лиги сделка состоится только при согласии владельца клуба и администратора.</p>
          </div>
        </div>
        ${inc.length ? inc.map((t: any) => {
          const isExchange = t.type === 'exchange';
          return `
            <div class="panel" style="margin-top:10px;border:1.5px solid ${isExchange ? '#c4b5fd' : 'var(--line)'};background:${isExchange ? '#faf5ff' : '#fafdfb'}">
              <div class="row sp" style="flex-wrap:wrap;gap:8px;margin-bottom:6px">
                <div class="row" style="gap:8px;align-items:center">
                  <span class="tag" style="background:#e2e8f0;font-weight:700">${__cliCtx.e(t.pos)}</span>
                  <b style="font-size:16px">${__cliCtx.e(t.pName || t.playerName)}</b>
                  <span class="tag" style="background:${isExchange ? '#7c3aed;color:#fff' : (t.type === 'loan' || t.type === 'loan_mandatory_rpl') ? '#eff6ff;color:#1e40af' : '#f0fdf4;color:#166534'};font-weight:700">
                    ${isExchange ? '🔄 Обмен игроками' : (t.type === 'loan' || t.type === 'loan_mandatory_rpl') ? `🔄 Аренда${t.loanUntil ? ' до ' + __cliCtx.fmtRuDate(t.loanUntil) : ''}` : 'Трансфер'}
                  </span>
                </div>
                <div style="font-size:16px;font-weight:800;color:#0d2f21;background:#fef08a;padding:3px 10px;border-radius:6px;border:1px solid #fde047">
                  ${isExchange && (!t.fee || t.fee === '€0') ? 'Чистый обмен' : __cliCtx.e(t.fee)}
                </div>
              </div>

              ${isExchange ? `
                <div style="background:#fff;border:1px solid #ddd6fe;padding:8px 12px;border-radius:6px;margin:6px 0;font-size:13.5px;color:#5b21b6">
                  🔄 <b>Клуб «${__cliCtx.e(t.toName)}» предлагает обменять вашего игрока на:</b>
                  <span style="font-weight:700;color:#4c1d95;margin-left:4px">${__cliCtx.e(t.exchangePName || 'Игрок состава')}</span>
                  <span class="tag sm" style="margin-left:4px">${__cliCtx.e(t.exchangePos || 'Игрок')}</span>
                  ${t.fee && t.fee !== '€0' ? ` <span class="tag sm" style="background:#fef08a;color:#713f12;font-weight:700">+ доплата вам: ${__cliCtx.e(t.fee)}</span>` : ''}
                </div>
              ` : ''}

              <div class="row" style="gap:8px;font-size:13.5px;margin-bottom:8px;align-items:center;flex-wrap:wrap">
                <span class="muted">Покупатель:</span>
                ${t.toLogo ? `<img class="t-logo sm" src="${t.toLogo}" alt="" style="width:20px;height:20px">` : ''}
                <b>${__cliCtx.e(t.toName)}</b>
                <span class="muted small">· Условия: ${__cliCtx.e(t.note || 'Стандартные')}</span>
                ${(t.mandatoryBuyoutOnRplRetention || t.mandatoryBuyout) ? `<span class="tag sm" style="background:#fef3c7;color:#92400e;font-weight:700">🛡️ Обязат. выкуп (${__cliCtx.e(t.buyoutFee || '€8.0M')}${t.loanCondition ? `, условие: ${__cliCtx.e(t.loanCondition)}` : ''})</span>` : ''}
                ${t.sellOnPercent ? `<span class="tag sm" style="background:#f3e8ff;color:#6b21a8;font-weight:700">🏷️ Sell-on clause ${t.sellOnPercent}%</span>` : ''}
              </div>
              <div class="row sp" style="padding-top:8px;border-top:1px dashed var(--line);align-items:center;flex-wrap:wrap;gap:8px">
                <div class="row" style="gap:6px;align-items:center">
                  ${t.adminApproval === 'approved'
                    ? `<span class="tag" style="background:#dcfce7;color:#166534">✅ Администратор одобрил</span>`
                    : `<span class="tag" style="background:#fef3c7;color:#92400e">⏳ Ожидает решения администратора</span>`}
                  <span class="muted small">Требуется ваше решение</span>
                </div>
                <div class="row" style="gap:8px">
                  <button class="btn sm" data-cl-accept="${t.id}" style="background:#166534;color:#fff">${isExchange ? 'Согласиться на обмен ✅' : `Согласиться на сделку (${__cliCtx.e(t.fee)}) ✅`}</button>
                  <button class="btn alt sm" data-cl-reject="${t.id}">Отклонить ❌</button>
                </div>
              </div>
            </div>
          `;
        }).join('') : '<div class="empty">Входящих запросов на трансфер ваших игроков сейчас нет.</div>'}
      </div>

      <div class="panel">
        <h3 style="margin:0 0 6px">Исходящие предложения вашего клуба (${outg.length})</h3>
        <p class="muted small" style="margin-bottom:10px">Игроки, которых ваш клуб хочет приобрести, взять в аренду или выменять у других клубов.</p>
        ${outg.length ? outg.map((t: any) => {
          const isExchange = t.type === 'exchange';
          const isFreeAgent = t.type === 'free_agent';
          const canCancel = t.status === 'pending'
            && (t.adminApproval || 'pending') === 'pending'
            && (isFreeAgent ? true : (t.clubApproval || 'pending') === 'pending');
          return `
            <div class="row sp" style="padding:10px 0;border-bottom:1px solid var(--line);flex-wrap:wrap;gap:8px">
              <div>
                <div class="row" style="gap:6px;align-items:center;flex-wrap:wrap">
                  <b>${__cliCtx.e(t.pName || t.playerName)}</b> <span class="tag">${__cliCtx.e(t.pos)}</span>
                  ${(t.type === 'loan' || t.type === 'loan_mandatory_rpl') ? `<span class="tag" style="background:#eff6ff;color:#1e40af;font-weight:700">🔄 Аренда${t.loanUntil ? ' до ' + __cliCtx.fmtRuDate(t.loanUntil) : ''}</span>` : ''}
                  ${isFreeAgent
                    ? `<span class="tag" style="background:#f0fdf4;color:#166534;font-weight:700">🆓 Свободный агент</span><span class="muted small">${__cliCtx.e(t.fromName || 'Свободный агент')}</span>`
                    : `<span class="muted">из</span> ${t.fromLogo ? `<img class="t-logo sm" src="${t.fromLogo}" alt="" style="width:18px;height:18px">` : ''} <b>${__cliCtx.e(t.fromName)}</b> <span class="tag" style="font-weight:700">${__cliCtx.e(t.fee)}</span>`}
                  ${isExchange ? `<span class="tag" style="background:#7c3aed;color:#fff;font-weight:700">🔄 Обмен на: ${__cliCtx.e(t.exchangePName || 'вашего игрока')}</span>` : ''}
                  ${(t.mandatoryBuyoutOnRplRetention || t.mandatoryBuyout) ? `<span class="tag sm" style="background:#fef3c7;color:#92400e;font-weight:700">🛡️ Выкуп (${__cliCtx.e(t.buyoutFee || '€8.0M')}${t.loanCondition ? `, ${__cliCtx.e(t.loanCondition)}` : ''})</span>` : ''}
                  ${t.sellOnPercent ? `<span class="tag sm" style="background:#f3e8ff;color:#6b21a8;font-weight:700">🏷️ Sell-on ${t.sellOnPercent}%</span>` : ''}
                </div>
                <div class="muted small" style="margin-top:3px">${__cliCtx.e(t.note || '')} · Запрос подан: ${__cliCtx.e(t.date || '')}</div>
              </div>
              <div class="row" style="gap:6px;flex-wrap:wrap;align-items:center">
                ${isFreeAgent ? '' : (t.clubApproval === 'approved'
                  ? `<span class="tag" style="background:#dcfce7;color:#166534">✅ Клуб согласился</span>`
                  : t.clubApproval === 'rejected'
                  ? `<span class="tag" style="background:#fee2e2;color:#991b1b">❌ Клуб отказал</span>`
                  : `<span class="tag" style="background:#fef3c7;color:#92400e">⏳ Ожидает ответа клуба</span>`)}
                ${t.adminApproval === 'approved'
                  ? `<span class="tag" style="background:#dcfce7;color:#166534">✅ Админ одобрил</span>`
                  : `<span class="tag" style="background:#fef3c7;color:#92400e">⏳ Ожидает админа</span>`}
                ${canCancel ? `<button type="button" class="btn alt sm" data-cl-cancel="${t.id}" style="color:#b91c1c;border-color:#fca5a5;background:#fff">Отменить</button>` : ''}
              </div>
            </div>
          `;
        }).join('') : '<div class="empty">Исходящих активных запросов нет.</div>'}
      </div>

      <div class="panel">
        <h3>Сделать предложение по игроку</h3>
        <p class="muted small">Найдите футболиста в чемпионате России и направьте предложение клубу-владельцу и администратору лиги с указанием предложенной суммы или условий обмена. Перерыв между подачей заявок — 1 мин.</p>
        <div data-tr-cd-banner class="warn" style="display:none;margin:8px 0"></div>
        <div class="row" style="gap:10px;flex-wrap:wrap;align-items:flex-start">
          <div class="sug" style="flex:2;min-width:220px">
            <label class="small muted">Поиск игрока (РПЛ / Первая лига)</label>
            <input id="cl_tr_psearch" placeholder="Начните вводить фамилию игрока..." autocomplete="off">
            <div class="list" id="cl_tr_plist" hidden></div>
          </div>
          <div style="flex:1.4;min-width:200px">
            <label class="small muted">Сумма / Доплата (млн €)</label>
            <input id="cl_tr_fee" inputmode="decimal" placeholder="Напр. 1 (= 1 млн €) или 0" value="1" style="width:100%">
            <div id="cl_tr_fee_hint" class="fee-hint"></div>
            ${__cliCtx.feeQuickChipsHtml('cl_tr_fee')}
          </div>
          <div style="width:auto;min-width:180px">
            <label class="small muted">Тип сделки</label>
            <select id="cl_tr_type" style="width:100%">
              <option value="transfer">Полноценный трансфер</option>
              <option value="loan_0.5">Аренда (0.5 года)</option>
              <option value="loan_1">Аренда (1 год)</option>
              <option value="loan_mandatory_rpl">🛡️ Аренда с обязательным выкупом</option>
              <option value="exchange">🔄 Обмен игроками (с доплатой или без)</option>
            </select>
          </div>
          <div id="cl_tr_loan_until_wrap" style="display:none;width:auto;min-width:170px">
            <label class="small muted" title="Расчёт по игровому времени">Аренда до (игр. время)</label>
            <input type="date" id="cl_tr_loan_until" value="${__cliCtx.defaultLoanUntil('loan_1')}" style="width:100%">
          </div>
          <div style="width:auto;min-width:190px">
            <label class="small muted">Sell-on clause (0–90%)</label>
            <div style="display:flex;align-items:center;gap:6px">
              <input type="number" id="cl_tr_sell_on" min="0" max="90" step="1" value="0" placeholder="0-90%" style="width:75px">
              <span class="small muted" style="font-weight:700">%</span>
              <div class="row" style="gap:3px">
                <button type="button" class="btn alt sm" style="padding:2px 6px;font-size:11px" onclick="$('#cl_tr_sell_on').value=15">15%</button>
                <button type="button" class="btn alt sm" style="padding:2px 6px;font-size:11px" onclick="$('#cl_tr_sell_on').value=20">20%</button>
                <button type="button" class="btn alt sm" style="padding:2px 6px;font-size:11px" onclick="$('#cl_tr_sell_on').value=30">30%</button>
              </div>
            </div>
          </div>
          <div style="padding-top:19px;display:flex;gap:8px;flex-wrap:wrap">
            <button class="btn" id="cl_tr_submit">Направить предложение</button>
            <button type="button" class="btn mgram-btn" id="cl_tr_submit_mgram" data-mgram-btn="1">⚡ MGRAM</button>
          </div>
        </div>

        <div id="cl_tr_complex_wrap" style="display:none;margin-top:10px;padding:12px 14px;background:#fffbeb;border:1px solid #fde68a;border-radius:8px">
          <div class="row sp" style="flex-wrap:wrap;gap:8px;align-items:flex-start">
            <label style="cursor:pointer;display:flex;align-items:center;gap:6px;font-size:13.5px;font-weight:700;color:#92400e;margin:0;padding-top:4px">
              <input type="checkbox" id="cl_tr_mandatory_rpl" style="width:auto"> 🛡️ Аренда с обязательным правом выкупа
            </label>
            <div id="cl_tr_buyout_wrap" style="display:flex;flex-direction:column;gap:2px;min-width:170px">
              <div style="display:flex;align-items:center;gap:6px">
                <span class="small muted" style="font-weight:600">Выкуп (млн €):</span>
                <input id="cl_tr_buyout_fee" inputmode="decimal" placeholder="Напр. 1" value="1" style="width:110px;padding:4px 8px;font-size:13px">
              </div>
              <div id="cl_tr_buyout_hint" class="fee-hint"></div>
            </div>
          </div>
          <div style="margin-top:8px">
            <label class="small muted" style="display:block;margin-bottom:4px;font-weight:600;color:#78350f">
              Условие обязательного выкупа (любое условие клуба):
            </label>
            <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
              <input id="cl_tr_condition" list="cl_tr_cond_presets" placeholder="Введите условие (напр. Сохранение прописки в РПЛ, выход в еврокубки, от 15 матчей...)" value="Сохранение прописки в РПЛ" style="flex:1;min-width:260px;padding:5px 8px;font-size:13px">
              <datalist id="cl_tr_cond_presets">
                <option value="Сохранение прописки в РПЛ">
                <option value="Выход в еврокубки / топ-4">
                <option value="Сыграно от 15 матчей в сезоне">
                <option value="Забито не менее 10 мячей">
                <option value="Безусловный обязательный выкуп по окончании сезона">
              </datalist>
            </div>
            <div class="row" style="gap:4px;margin-top:5px;flex-wrap:wrap">
              <span class="small muted" style="font-size:11px">Быстрые пресеты:</span>
              <button type="button" class="btn alt sm" style="padding:1px 6px;font-size:11px" onclick="$('#cl_tr_condition').value='Сохранение прописки в РПЛ'">В РПЛ</button>
              <button type="button" class="btn alt sm" style="padding:1px 6px;font-size:11px" onclick="$('#cl_tr_condition').value='Выход в топ-4'">Топ-4</button>
              <button type="button" class="btn alt sm" style="padding:1px 6px;font-size:11px" onclick="$('#cl_tr_condition').value='Сыграно от 15 матчей'">От 15 матчей</button>
              <button type="button" class="btn alt sm" style="padding:1px 6px;font-size:11px" onclick="$('#cl_tr_condition').value='Безусловный выкуп'">Безусловный</button>
            </div>
          </div>
        </div>

        <div id="cl_tr_swap_wrap" style="display:none;margin-top:10px;padding:10px 14px;background:#f5f3ff;border:1px solid #ddd6fe;border-radius:8px">
          <div class="small" style="font-weight:700;color:#6b21a8;margin-bottom:4px">
            🔄 Кого из своего состава вы отдаёте в обмен:
          </div>
          <select id="cl_tr_swap_pid" style="width:100%;max-width:380px">
            ${rosterSwapList.map((p: any) => `<option value="${p.id}">${__cliCtx.e(p.name)} (${p.pos}, ${__cliCtx.age(p.born)} л.)</option>`).join('')}
          </select>
          <div class="muted small" style="margin-top:6px">
            В поле «Сумма / Доплата (млн €)» укажите доплату со стороны вашего клуба (например <b>1</b> = €1 000 000) или введите <b>0</b>, если чистый обмен без доплат.
          </div>
        </div>

        <div id="cl_tr_selected" style="margin-top:8px"></div>
      </div>

      ${Array.isArray(c.transfers) && c.transfers.length ? `
        <div class="panel">
          <h3 style="margin:0 0 6px">📜 Завершённые трансферы клуба (${c.transfers.length})</h3>
          <p class="muted small" style="margin-bottom:10px">Последние оформленные переходы, аренды, подписания и расторжения контрактов с участием вашего клуба.</p>
          <div style="display:flex;flex-direction:column;gap:8px">
            ${c.transfers.map((t: any) => {
              const isIncomingToClub = t.to === c.team.id;
              return `
                <div style="padding:9px 12px;border:1px solid var(--line);border-radius:8px;background:#fafcfb">
                  <div class="row sp" style="flex-wrap:wrap;gap:8px;align-items:center">
                    <div class="row" style="gap:6px;flex-wrap:wrap;align-items:center">
                      <span class="tag sm" style="background:${isIncomingToClub ? '#dcfce7;color:#166534' : '#fee2e2;color:#991b1b'};font-weight:700">${isIncomingToClub ? '⬇️ В клуб' : '⬆️ Из клуба'}</span>
                      <b>${__cliCtx.e(t.pName || t.playerName)}</b>
                      <span class="tag sm">${__cliCtx.e(t.pos || 'Игрок')}</span>
                      <span class="muted small">${__cliCtx.e(t.fromName || 'Свободный агент')} → ${__cliCtx.e(t.toName || 'Клуб')}</span>
                      ${t.fee ? `<span class="tag sm" style="background:#fef3c7;color:#92400e;font-weight:700">${__cliCtx.e(t.fee)}</span>` : ''}
                    </div>
                    <div class="small muted">${t.date ? __cliCtx.fmtD(t.date) : ''}</div>
                  </div>
                  ${t.comment ? `<div class="small" style="margin-top:6px;background:#eff6ff;color:#1e3a8a;border:1px solid #bfdbfe;border-radius:6px;padding:5px 10px;line-height:1.4">💬 ${__cliCtx.e(t.comment)}</div>` : ''}
                </div>
              `;
            }).join('')}
          </div>
        </div>
      ` : ''}
    `;

    cb.querySelectorAll('[data-ctt]').forEach((b: any) => b.onclick = () => { __cliCtx.CTT = b.dataset.ctt; pgClub(app); });

    cb.querySelectorAll('[data-cl-accept]').forEach((b: any) => b.onclick = async () => {
      const r = await __cliCtx.act(() => __cliCtx.api('/club/transfer/respond', withT({ transferId: b.dataset.clAccept, action: 'approve' })), (res: any) => res?.message || 'Согласие зафиксировано');
      if (r) pgClub(app);
    });

    cb.querySelectorAll('[data-cl-reject]').forEach((b: any) => b.onclick = async () => {
      const r = await __cliCtx.act(() => __cliCtx.api('/club/transfer/respond', withT({ transferId: b.dataset.clReject, action: 'reject' })), 'Предложение отклонено');
      if (r) pgClub(app);
    });

    cb.querySelectorAll('[data-cl-cancel]').forEach((b: any) => b.onclick = async () => {
      b.disabled = true;
      const r = await __cliCtx.act(() => __cliCtx.api('/club/transfer/cancel', withT({ transferId: b.dataset.clCancel })), 'Предложение отменено');
      if (r) pgClub(app);
      else b.disabled = false;
    });

    const typeSelect = __cliCtx.$('#cl_tr_type');
    const swapWrap = __cliCtx.$('#cl_tr_swap_wrap');
    const complexWrap = __cliCtx.$('#cl_tr_complex_wrap');
    const chkMandatory = __cliCtx.$('#cl_tr_mandatory_rpl');
    const clLoanWrap = __cliCtx.$('#cl_tr_loan_until_wrap');
    const clLoanInp = __cliCtx.$('#cl_tr_loan_until');
    const syncClLoanVisibility = () => {
      const v = typeSelect?.value || 'transfer';
      const isLn = v.includes('loan') || !!chkMandatory?.checked;
      if (clLoanWrap) clLoanWrap.style.display = isLn ? 'block' : 'none';
      if (isLn && clLoanInp) clLoanInp.value = __cliCtx.defaultLoanUntil(v);
    };

    __cliCtx.bindFeeWidget(cb, '#cl_tr_fee', '#cl_tr_fee_hint');
    __cliCtx.bindFeeWidget(cb, '#cl_tr_buyout_fee', '#cl_tr_buyout_hint');

    if (typeSelect) {
      typeSelect.onchange = () => {
        if (typeSelect.value === 'exchange') {
          if (swapWrap) swapWrap.style.display = 'block';
          if (complexWrap) complexWrap.style.display = 'none';
          if (__cliCtx.$('#cl_tr_fee')) __cliCtx.$('#cl_tr_fee').placeholder = 'Доплата в млн € (напр. 2 или 0)';
        } else if (typeSelect.value === 'loan_mandatory_rpl') {
          if (swapWrap) swapWrap.style.display = 'none';
          if (complexWrap) complexWrap.style.display = 'block';
          if (chkMandatory) chkMandatory.checked = true;
          if (__cliCtx.$('#cl_tr_fee')) __cliCtx.$('#cl_tr_fee').placeholder = 'Плата за аренду в млн € (напр. 1 или 0)';
        } else {
          if (swapWrap) swapWrap.style.display = 'none';
          if (complexWrap) complexWrap.style.display = chkMandatory?.checked ? 'block' : 'none';
          if (__cliCtx.$('#cl_tr_fee')) __cliCtx.$('#cl_tr_fee').placeholder = 'Напр. 1 (= 1 млн €) или 0';
        }
        syncClLoanVisibility();
      };
    }
    if (chkMandatory && complexWrap) {
      chkMandatory.onchange = () => {
        complexWrap.style.display = chkMandatory.checked ? 'block' : 'none';
        if (chkMandatory.checked && typeSelect && typeSelect.value !== 'loan_mandatory_rpl' && typeSelect.value !== 'exchange') {
          typeSelect.value = 'loan_mandatory_rpl';
        }
        syncClLoanVisibility();
      };
    }
    syncClLoanVisibility();

    let trSelectedPid = '';
    let trTimer: any;
    const inpSearch = __cliCtx.$('#cl_tr_psearch');
    const boxList = __cliCtx.$('#cl_tr_plist');
    const boxSel = __cliCtx.$('#cl_tr_selected');

    const renderTrSelectedBar = () => {
      if (!boxSel) return;
      if (!trSelectedPid) { boxSel.innerHTML = ''; return; }
      const onWl = wlPidSet.has(trSelectedPid);
      boxSel.innerHTML = `<div class="row" style="gap:8px;align-items:center;flex-wrap:wrap">
        <span class="tag" style="background:#e0f2fe;color:#0369a1">Выбран игрок для предложения</span>
        ${onWl
          ? '<span class="tag sm" style="background:#fef3c7;color:#92400e">✏️ Уже на карандаше</span>'
          : '<button type="button" class="btn alt sm" id="btn_tr_sel_watchlist">✏️ Поставить на карандаш</button>'}
      </div>`;
      const wlSelBtn = __cliCtx.$('#btn_tr_sel_watchlist');
      if (wlSelBtn) {
        wlSelBtn.onclick = async () => {
          wlSelBtn.disabled = true;
          const r = await __cliCtx.act(() => __cliCtx.api('/club/watchlist/add', withT({ playerId: trSelectedPid })));
          if (r) { __cliCtx.toast(r.message || 'Игрок поставлен на карандаш'); pgClub(app); }
          else wlSelBtn.disabled = false;
        };
      }
    };

    if (__cliCtx.WATCHLIST_PREFILL?.tab === 'rpl') {
      const pf = __cliCtx.WATCHLIST_PREFILL;
      __cliCtx.WATCHLIST_PREFILL = null;
      if (pf.playerId) {
        trSelectedPid = pf.playerId;
        if (inpSearch && pf.displayName) inpSearch.value = pf.displayName;
        renderTrSelectedBar();
      }
      if (pf.fee && __cliCtx.$('#cl_tr_fee')) {
        const num = __cliCtx.parseFeeToMillions(pf.fee);
        if (Number.isFinite(num)) {
          __cliCtx.$('#cl_tr_fee').value = String(num);
          __cliCtx.$('#cl_tr_fee').dispatchEvent(new Event('input'));
        }
      }
      if (pf.plannedType === 'loan' && typeSelect) {
        typeSelect.value = 'loan_1';
        typeSelect.dispatchEvent(new Event('change'));
      }
    }

    if (inpSearch && boxList) {
      inpSearch.oninput = () => {
        clearTimeout(trTimer);
        trTimer = setTimeout(async () => {
          const v = inpSearch.value.trim();
          if (v.length < 2) return boxList.hidden = true;
          const r = await __cliCtx.api('/players/search?q=' + encodeURIComponent(v));
          boxList.hidden = !r.length;
          boxList.innerHTML = r.map((p: any) => `<div data-id="${p.id}">${__cliCtx.e(p.name)} <span class="muted small">${p.pos} · ${__cliCtx.e(p.team)}</span></div>`).join('');
        }, 220);
      };

      boxList.onclick = (ev: any) => {
        const row = ev.target.closest('[data-id]');
        if (!row) return;
        trSelectedPid = row.dataset.id;
        inpSearch.value = row.textContent.trim();
        boxList.hidden = true;
        renderTrSelectedBar();
      };
    }

    const submitRplTransfer = async (btnEl: any, useMgram: any) => {
      if (!trSelectedPid) return __cliCtx.toast('Сначала выберите игрока из списка подсказок');
      const feeRaw = __cliCtx.$('#cl_tr_fee')?.value?.trim() || '';
      const feeMln = __cliCtx.parseFeeToMillions(feeRaw);
      if (!feeRaw || !Number.isFinite(feeMln)) return __cliCtx.toast('Укажите сумму сделки (например: 1 = €1 000 000, или 0)');
      const feeVal = __cliCtx.formatFeeMillions(feeMln);
      const typeVal = __cliCtx.$('#cl_tr_type')?.value || 'transfer';
      const swapPid = typeVal === 'exchange' ? __cliCtx.$('#cl_tr_swap_pid')?.value : undefined;
      const mandatoryBuyout = !!(__cliCtx.$('#cl_tr_mandatory_rpl')?.checked || typeVal === 'loan_mandatory_rpl');
      let buyoutFee = feeVal;
      if (mandatoryBuyout) {
        const bRaw = __cliCtx.$('#cl_tr_buyout_fee')?.value?.trim() || '';
        const bMln = bRaw ? __cliCtx.parseFeeToMillions(bRaw) : feeMln;
        if (bRaw && !Number.isFinite(bMln)) return __cliCtx.toast('Укажите корректную сумму выкупа (например: 1 = €1 000 000)');
        buyoutFee = __cliCtx.formatFeeMillions(bMln);
      }
      const loanCondition = __cliCtx.$('#cl_tr_condition')?.value || 'Сохранение прописки в РПЛ';
      let sellOnPercent = Number(__cliCtx.$('#cl_tr_sell_on')?.value || 0);
      if (sellOnPercent > 90) {
        __cliCtx.toast('Максимальный процент перепродажи — 90%');
        sellOnPercent = 90;
        __cliCtx.$('#cl_tr_sell_on').value = 90;
      }
      if (sellOnPercent < 0) sellOnPercent = 0;

      const isClLoan = typeVal.includes('loan') || mandatoryBuyout;
      const clLoanUntil = isClLoan ? (__cliCtx.$('#cl_tr_loan_until')?.value?.trim() || __cliCtx.defaultLoanUntil(typeVal)) : undefined;
      btnEl.disabled = true;
      if (useMgram) btnEl.dataset.busy = '1';
      const adProof = await __cliCtx.ensureTransferAdProof('Заявка на трансфер', undefined, useMgram);
      if (!adProof) {
        if (useMgram) {
          delete btnEl.dataset.busy;
          btnEl.disabled = false;
          window.__RPL_EXT__?.startMgramCooldownTick?.();
        } else {
          if (__cliCtx.getTransferCooldownLeftMs(c.team.id) > 0) __cliCtx.syncTransferCooldownUi(c.team.id);
          else btnEl.disabled = false;
        }
        return;
      }
      const r = await __cliCtx.act(() => __cliCtx.api('/club/squad/add', withT({
        playerId: trSelectedPid,
        fee: feeVal,
        transferType: typeVal,
        loanUntil: clLoanUntil,
        exchangePid: swapPid,
        mandatoryBuyout,
        buyoutFee,
        loanCondition,
        sellOnPercent,
        adProof
      })));
      if (useMgram) delete btnEl.dataset.busy;
      if (r) {
        if (!useMgram) {
          if (r.transferCooldown) __cliCtx.setTransferCooldown(c.team.id, r.transferCooldown);
          else __cliCtx.applyLastTransferAdCooldown(c.team.id);
        }
        __cliCtx.toast(r.message || 'Предложение направлено');
        pgClub(app);
      } else {
        btnEl.disabled = false;
        if (useMgram) window.__RPL_EXT__?.startMgramCooldownTick?.();
        else __cliCtx.applyLastTransferAdCooldown(c.team.id);
      }
    };

    const btnSubmitOffer = __cliCtx.$('#cl_tr_submit');
    if (btnSubmitOffer) btnSubmitOffer.onclick = () => submitRplTransfer(btnSubmitOffer, false);
    const btnSubmitOfferMgram = __cliCtx.$('#cl_tr_submit_mgram');
    if (btnSubmitOfferMgram) btnSubmitOfferMgram.onclick = () => submitRplTransfer(btnSubmitOfferMgram, true);

    __cliCtx.syncTransferCooldownUi(c.team.id);
    window.__RPL_EXT__?.startMgramCooldownTick?.();
    return;
  }

  if (__cliCtx.CT === 'foreign') {
    const offers = c.foreignOffers || [];
    const schedFo = c.scheduledForeignOffers || [];
    const hist = c.foreignHistory || [];
    const scoutDecisions = c.foreignScoutDecisions || [];
    const twInfo = c.transferWindow || __cliCtx.S.st?.transferWindow || null;
    const twOpen = twInfo ? !!twInfo.isOpen : true;
    cb.innerHTML = `
      <div class="panel" style="background:linear-gradient(135deg, #064e3b, #047857);color:#fff;border-radius:10px;margin-bottom:16px;box-shadow:0 4px 12px rgba(4,120,87,0.15)">
        <div class="row sp" style="flex-wrap:wrap;gap:12px;align-items:center">
          <div style="flex:1;min-width:260px">
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:18px;font-weight:800;letter-spacing:-0.01em">
              <span>🌍 Международный скаутинг и трансферы за рубеж</span>
              <span style="font-size:11.5px;font-weight:800;padding:3px 9px;border-radius:6px;background:${twOpen ? 'rgba(220,252,231,0.2)' : 'rgba(254,226,226,0.22)'};border:1px solid ${twOpen ? 'rgba(167,243,208,0.55)' : 'rgba(252,165,165,0.6)'};color:#fff">
                ${twOpen ? '🟢 ТО открыто · офферы приходят' : '🔒 ТО закрыто · только слежка'}
              </span>
            </div>
            <p style="margin:6px 0 0;font-size:13.5px;color:#d1fae5;line-height:1.45">
              ${!twOpen
                ? 'Сейчас трансферное окно закрыто: зарубежные клубы только наблюдают за игроками («На карандаше»), а официальные предложения (полноценный выкуп или аренда) начнут приходить только после открытия ТО.'
                : (String(c.team?.comp || '').toLowerCase() === 'fnl'
                  ? 'Зарубежные предложения в ФНЛ приходят редко и только от скромных команд или клубов из слабых лиг после длительного наблюдения по сезону.'
                  : 'Зарубежные скауты оценивают игроков на дистанции (от 4–10 матчей), учитывая стабильную статистику (голы+ассисты, оценки), трансферную стоимость игрока и место клуба в таблице. Возможны как полноценные трансферы, так и аренды.')}
            </p>
          </div>
          ${__cliCtx.S.me?.role === 'admin' ? `
          <div>
            <button class="btn" id="btn_req_foreign_scouts" ${!twOpen ? 'disabled' : ''} style="background:${twOpen ? '#facc15;color:#0d2f21;cursor:pointer' : '#64748b;color:#e2e8f0;cursor:not-allowed;opacity:0.75'};font-weight:800;border:0;box-shadow:0 2px 8px rgba(0,0,0,0.2);padding:10px 18px" title="${twOpen ? 'Запрос оценки скаутов (доступно администратору)' : 'Доступно только при открытом трансферном окне'}">
              ⚡ Запросить оценку скаутов (ИИ)
            </button>
          </div>` : ''}
        </div>
      </div>

      ${!twOpen ? `
        <div class="panel" style="background:#fffbeb;border:1px solid #fde68a;color:#92400e;margin-bottom:16px;padding:12px 16px">
          <b>🔒 Трансферное окно закрыто:</b> зарубежные скауты продолжают отслеживать выступления ваших игроков в матчах, но новые официальные предложения не формируются до открытия следующего трансферного окна.
        </div>
      ` : ''}

      ${schedFo.length ? `
        <div class="panel" style="background:#f0f9ff;border:1.5px solid #7dd3fc;margin-bottom:16px">
          <div class="row sp" style="margin-bottom:8px;align-items:center">
            <h3 style="margin:0;font-size:16px;color:#0369a1">🗓️ Согласовано за рубеж — ждут открытия ТО (${schedFo.length})</h3>
            <span class="muted small">Уход игрока и зачисление средств произойдут при открытии ТО</span>
          </div>
          <div style="display:flex;flex-direction:column;gap:8px">
            ${schedFo.map((o: any) => `
              <div class="row sp" style="padding:10px 12px;background:#fff;border:1px solid #bae6fd;border-radius:8px;flex-wrap:wrap;gap:8px;align-items:center">
                <div>
                  <b>${__cliCtx.e(o.playerName)}</b> <span class="tag sm">${__cliCtx.e(o.pos)}</span>
                  <span class="muted small">→</span> <b>${__cliCtx.e(o.buyerClub)}</b> ${o.buyerFlag || ''}
                  <span class="tag sm" style="background:#fef3c7;color:#92400e;font-weight:700">${__cliCtx.e(o.fee)}</span>
                  <span class="tag sm" style="background:#e0f2fe;color:#0369a1">${o.type === 'loan' ? 'Аренда' : 'Продажа'}</span>
                </div>
                <span class="tag sm" style="background:#0284c7;color:#fff;font-weight:700">🗓️ Уедет при открытии ТО</span>
              </div>
            `).join('')}
          </div>
        </div>
      ` : ''}

      <div class="panel">
        <div class="row sp" style="margin-bottom:12px;align-items:center">
          <h3 style="margin:0;font-size:17px">Входящие предложения зарубежных клубов (${offers.length})</h3>
          <span class="muted small">Решение принимает генеральный директор клуба</span>
        </div>

        ${offers.length ? `
          <div style="display:flex;flex-direction:column;gap:14px">
            ${offers.map((o: any) => `
              <div style="background:#f8fafc;border:2px solid #e2e8f0;border-radius:10px;padding:16px;transition:border-color .2s">
                <div class="row sp" style="flex-wrap:wrap;gap:10px;border-bottom:1px solid #e2e8f0;padding-bottom:12px;margin-bottom:12px">
                  <div style="display:flex;align-items:center;gap:12px">
                    ${o.buyerLogo ? `<img src="${o.buyerLogo}" alt="${__cliCtx.e(o.buyerClub || '')}" style="width:42px;height:42px;border-radius:6px;background:#fff;padding:2px;box-shadow:0 1px 3px rgba(0,0,0,0.1)"/>` : ''}
                    <div>
                      <div style="font-weight:800;font-size:16px;color:#0f172a">
                        ${__cliCtx.e(o.buyerClub)} ${o.buyerFlag || ''}
                      </div>
                      <div class="muted small" style="color:#64748b">
                        ${__cliCtx.e(o.buyerCountry)} · ${__cliCtx.e(o.buyerLeague || 'Зарубежная лига')}
                      </div>
                    </div>
                  </div>
                  <div style="text-align:right">
                    <span class="tag" style="background:${o.type === 'loan' ? '#eff6ff' : '#f0fdf4'};color:${o.type === 'loan' ? '#1d4ed8' : '#15803d'};font-weight:800;font-size:13px;padding:5px 10px;border-radius:6px">
                      ${o.type === 'loan' ? `🔄 Аренда · ${__cliCtx.e(o.loanDurationLabel || (o.loanUntilText ? `до ${o.loanUntilText}` : 'на 1 сезон'))}` : '💎 Полноценный выкуп'}
                    </span>
                    ${o.type === 'loan' && (o.loanDurationLabel || o.loanUntilText) ? `<div style="font-size:11.5px;font-weight:700;color:#1e40af;margin-top:4px">⏳ Срок: ${__cliCtx.e(o.loanDurationLabel || 'на 1 сезон')}${o.loanUntilText ? ` (до ${__cliCtx.e(o.loanUntilText)})` : ''}</div>` : ''}
                    <div style="font-size:11px;color:#94a3b8;margin-top:4px">Поступило: ${new Date(o.date).toLocaleDateString('ru-RU')}</div>
                  </div>
                </div>

                <div class="row sp" style="flex-wrap:wrap;gap:12px;align-items:center;margin-bottom:14px">
                  <div>
                    <div style="font-size:12px;font-weight:700;color:#64748b;text-transform:uppercase;letter-spacing:0.04em">Игрок вашего клуба</div>
                    <div style="font-size:18px;font-weight:800;color:#0f172a;margin-top:2px">
                      ${__cliCtx.e(o.playerName)} <span class="tag" style="font-size:12px">${__cliCtx.e(o.pos)}</span>
                    </div>
                    ${o.type === 'loan' ? `<div class="small" style="margin-top:4px;color:#1d4ed8;font-weight:700">⏳ Срок аренды: ${__cliCtx.e(o.loanDurationLabel || 'на 1 сезон')}${o.loanUntilText ? ` · до ${__cliCtx.e(o.loanUntilText)} (по игровому времени)` : ''}</div>` : ''}
                    ${o.triggerReason ? `<div class="small muted" style="margin-top:3px;color:#475569">💡 <b>Повод для интереса:</b> ${__cliCtx.e(o.triggerReason)}</div>` : ''}
                  </div>

                  <div style="background:#ecfdf5;border:1.5px solid #a7f3d0;border-radius:8px;padding:8px 16px;text-align:right">
                    <div style="font-size:11.5px;font-weight:700;color:#047857;text-transform:uppercase">Сумма в бюджет клуба</div>
                    <div style="font-size:22px;font-weight:900;color:#065f46">${__cliCtx.e(o.fee)}</div>
                    <div style="font-size:11px;color:#059669">Зарплата игрока: ${__cliCtx.e(o.wage || 'по согласованию')}</div>
                  </div>
                </div>

                ${o.scoutReport ? `
                  <div style="background:#ffffff;border:1px dashed #cbd5e1;border-radius:8px;padding:10px 14px;margin-bottom:14px;font-size:13.5px;color:#334155;line-height:1.5">
                    <b>📋 Отчёт зарубежных скаутов (ИИ):</b> «${__cliCtx.e(o.scoutReport)}»
                  </div>
                ` : ''}

                <div class="row sp" style="flex-wrap:wrap;gap:10px;align-items:center;background:#fff;padding:10px 14px;border-radius:8px;border:1px solid #e2e8f0">
                  <div class="small muted" style="color:#64748b">
                    ${o.type === 'loan'
                      ? `При согласии футболист отправится в аренду (${__cliCtx.e(o.loanDurationLabel || 'на 1 сезон')}${o.loanUntilText ? `, до ${__cliCtx.e(o.loanUntilText)}` : ''}), а сумма <b>${__cliCtx.e(o.fee)}</b> немедленно поступит в ваш трансферный бюджет.`
                      : `При согласии футболист покинет состав клуба, а сумма <b>${__cliCtx.e(o.fee)}</b> немедленно поступит в ваш трансферный бюджет.`}
                  </div>
                  <div class="row" style="gap:8px">
                    <button class="btn" data-fo-accept="${o.id}" style="background:#166534;color:#fff;font-weight:700;padding:8px 16px">
                      ✅ Принять предложение (${__cliCtx.e(o.fee)})
                    </button>
                    <button class="btn alt" data-fo-reject="${o.id}" style="color:#b91c1c;border-color:#fca5a5;padding:8px 16px">
                      ❌ Отклонить
                    </button>
                  </div>
                </div>
              </div>
            `).join('')}
          </div>
        ` : `
          <div class="empty" style="padding:28px 16px;text-align:center">
            <div style="font-size:36px;margin-bottom:8px">${twOpen ? '🔭' : '🔒'}</div>
            <div style="font-weight:700;font-size:15px;color:#1e293b">${twOpen ? 'Активных зарубежных предложений сейчас нет' : 'Трансферное окно закрыто — предложений нет'}</div>
            <p class="muted small" style="max-width:560px;margin:6px auto 14px">
              ${!twOpen
                ? 'Зарубежные клубы сейчас только следят за игроками по ходу матчей. Когда трансферное окно откроется, самые активные скауты смогут направить официальные предложения.'
                : (String(c.team?.comp || '').toLowerCase() === 'fnl'
                  ? 'В ФНЛ зарубежных предложений очень мало: скауты слабых команд и очень слабых зарубежных лиг долго присматриваются к игрокам и выходят с оффером лишь в редких случаях.'
                  : 'Зарубежные скауты не спешат с офферами: сначала они наблюдают за игроком от 5–10 матчей, оценивают стабильность и могут как направить предложение, так и отказаться от игрока.')}${(twOpen && __cliCtx.S.me?.role === 'admin') ? ' Вы также можете запросить оценку скаутов прямо сейчас по кнопке выше.' : ''}
            </p>
          </div>
        `}
      </div>

      ${(c.foreignWatchlist && c.foreignWatchlist.length) ? `
        <div class="panel" style="margin-top:16px">
          <div class="row sp" style="margin-bottom:10px;align-items:center">
            <h3 style="margin:0;font-size:15px">📡 На карандаше у зарубежных скаутов (${c.foreignWatchlist.length})</h3>
            <span class="muted small">Живое наблюдение по матчам сезона</span>
          </div>
          <div style="display:flex;flex-direction:column;gap:8px">
            ${c.foreignWatchlist.map((w: any) => {
              const clubs = (Array.isArray(w.watchedClubs) && w.watchedClubs.length)
                ? w.watchedClubs
                : (w.watchedBy ? [{ ...w.watchedBy, heat: w.heat, watchedMatches: w.watchedMatches }] : []);
              return `
              <div class="row sp" style="padding:10px 12px;background:var(--soft);border-radius:8px;border:1px solid var(--line);flex-wrap:wrap;gap:8px;align-items:flex-start">
                <div style="flex:1;min-width:240px">
                  <div>
                    <b>${__cliCtx.e(w.playerName)}</b> <span class="tag sm">${__cliCtx.e(w.pos)}</span>
                    ${clubs.length > 1 ? `<span class="tag sm" style="background:#ede9fe;color:#5b21b6;border-color:#c4b5fd">👀 Следят ${clubs.length} клуба</span>` : ''}
                  </div>
                  <div class="muted small" style="margin-top:3px">
                    ${w.games} игр · ср. оценка <b>${w.avgRating}</b>${w.pos === 'ВР' ? (w.cleanSheets ? ` · ${w.cleanSheets} на ноль` : '') : ((w.goals || w.assists) ? ` · ${w.goals}Г + ${w.assists}П` : '')}
                  </div>
                  ${clubs.length ? `<div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:6px">
                    ${clubs.map((cl: any) => `<span class="tag" style="background:#fff;border-color:#cbd5e1;font-size:11.5px;padding:3px 8px;white-space:normal;max-width:100%;line-height:1.3">
                      ${cl.flag || '🌍'} <b>${__cliCtx.e(cl.name)}</b>${cl.league ? ` <span class="muted">(${__cliCtx.e(cl.league)})</span>` : ''} · ${cl.heat ?? w.heat}%${cl.focus === 'bench_depth' ? ' · 🔄 Аренда / скамейка' : ''}
                    </span>`).join('')}
                  </div>` : ''}
                </div>
                <div style="text-align:right;display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                  ${w.consecutivePoor > 0 ? `<span class="tag" style="background:#fee2e2;color:#991b1b;font-weight:700">Сомнения после спада</span>` : ''}
                  <span class="tag" style="background:${w.heat >= 75 ? '#fef3c7;color:#92400e' : '#e0f2fe;color:#075985'};font-weight:700">
                    Макс. интерес: ${w.heat}%
                  </span>
                </div>
              </div>`;
            }).join('')}
          </div>
        </div>
      ` : ''}

      ${scoutDecisions.length ? `
        <div class="panel" style="margin-top:16px">
          <div class="row sp" style="margin-bottom:10px;align-items:center">
            <h3 style="margin:0;font-size:15px">🚫 Отказы и решения зарубежных скаутов (${scoutDecisions.length})</h3>
            <span class="muted small">Клубы, прекратившие слежку или отозвавшие интерес</span>
          </div>
          <div style="display:flex;flex-direction:column;gap:8px">
            ${scoutDecisions.map((d: any) => `
              <div style="padding:10px 12px;background:#fff7ed;border-radius:8px;border:1px solid #fed7aa">
                <div class="row sp" style="flex-wrap:wrap;gap:6px">
                  <div>
                    <b>${__cliCtx.e(d.foreignClubName)}</b> ${d.foreignFlag || ''} <span class="muted small">(${__cliCtx.e(d.foreignCountry || '')})</span> → <b>${__cliCtx.e(d.playerName)}</b> <span class="tag sm">${__cliCtx.e(d.pos)}</span>
                  </div>
                  <span class="tag" style="background:#ffedd5;color:#9a3412;font-weight:700">
                    ${d.decision === 'withdrawn_offer' ? 'Отозвали предложение' : 'Отказались от игрока'}
                  </span>
                </div>
                <div class="small" style="margin-top:4px;color:#7c2d12;line-height:1.4">
                  ${__cliCtx.e(d.reason)}
                </div>
                <div class="muted small" style="margin-top:4px;font-size:11px">
                  ${d.watchedMatches ? `Матчей под наблюдением: ${d.watchedMatches} · ` : ''}${d.avgRating ? `Ср. оценка: ${d.avgRating} · ` : ''}${new Date(d.date).toLocaleDateString('ru-RU')}
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      ` : ''}

      ${hist.length ? `
        <div class="panel" style="margin-top:16px">
          <h3 style="margin:0 0 10px;font-size:15px">История зарубежных предложений (${hist.length})</h3>
          <div style="display:flex;flex-direction:column;gap:8px">
            ${hist.map((h: any) => `
              <div class="row sp" style="padding:8px 12px;background:var(--soft);border-radius:6px;border:1px solid var(--line);flex-wrap:wrap;gap:8px">
                <div style="display:flex;align-items:center;gap:10px">
                  <span style="font-size:18px">${h.status === 'accepted' ? '✅' : h.status === 'withdrawn' ? '🚫' : '❌'}</span>
                  <div>
                    <b>${__cliCtx.e(h.playerName)}</b> <span class="tag sm">${__cliCtx.e(h.pos)}</span> → <b>${__cliCtx.e(h.buyerClub)}</b> (${__cliCtx.e(h.buyerCountry)} ${h.buyerFlag || ''})
                    <div class="muted small">${h.type === 'loan' ? `Аренда${h.loanDurationLabel ? ` (${__cliCtx.e(h.loanDurationLabel)})` : ''}${h.loanUntilText ? ` до ${__cliCtx.e(h.loanUntilText)}` : ''}` : 'Продажа'} за ${__cliCtx.e(h.fee)} · ${new Date(h.date).toLocaleDateString('ru-RU')}${h.withdrawReason ? ` · ${__cliCtx.e(h.withdrawReason)}` : ''}</div>
                  </div>
                </div>
                <div>
                  <span class="tag" style="background:${h.status === 'accepted' ? '#dcfce7;color:#166534' : h.status === 'withdrawn' ? '#ffedd5;color:#9a3412' : '#fee2e2;color:#991b1b'};font-weight:700">
                    ${h.status === 'accepted' ? 'Принято (+€' + (h.feeAmount || 0) + ' млн)' : h.status === 'withdrawn' ? 'Отозвано клубом' : 'Отклонено'}
                  </span>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      ` : ''}
    `;

    const btnReqForeignScouts = __cliCtx.$('#btn_req_foreign_scouts');
    if (btnReqForeignScouts) {
      btnReqForeignScouts.onclick = async () => {
        const r = await __cliCtx.act(() => __cliCtx.api('/club/scout-request', withT({})), 'Зарубежные скауты прислали предложение!');
        if (r) pgClub(app);
      };
    }

    cb.querySelectorAll('[data-fo-accept]').forEach((b: any) => b.onclick = async () => {
      const r = await __cliCtx.act(() => __cliCtx.api('/club/foreign-offer/respond', withT({ offerId: b.dataset.foAccept, action: 'accept' })), (res: any) => res?.message || 'Трансфер за рубеж успешно согласован!');
      if (r) pgClub(app);
    });

    cb.querySelectorAll('[data-fo-reject]').forEach((b: any) => b.onclick = async () => {
      const r = await __cliCtx.act(() => __cliCtx.api('/club/foreign-offer/respond', withT({ offerId: b.dataset.foReject, action: 'reject' })), 'Предложение отклонено');
      if (r) pgClub(app);
    });

    return;
  }

  if (__cliCtx.CT === 'stats') {
    __cliCtx.renderTeamStatsView(cb, c.team.id);
    return;
  }

  if (__cliCtx.CT === 'stadium') {
    const saExt = await __cliCtx.ensureStadiumAct();
    const fid = __cliCtx.STADIUM_PRESELECT_FID;
    __cliCtx.STADIUM_PRESELECT_FID = '';
    await saExt.renderClubStadiumTab(cb, c, () => pgClub(app), fid);
    return;
  }

  if (__cliCtx.CT === 'community') {
    const saExt = await __cliCtx.ensureStadiumAct();
    await saExt.renderClubCommunityTab(cb, c, () => pgClub(app));
    return;
  }

  if (__cliCtx.CT === 'logistics') {
    const logExt = await __cliCtx.ensureLogistics();
    const fid = __cliCtx.LOGISTICS_PRESELECT_FID;
    __cliCtx.LOGISTICS_PRESELECT_FID = '';
    await logExt.renderClubLogisticsTab(cb, c, () => pgClub(app), fid);
    return;
  }

  if (__cliCtx.CT === 'camps') {
    const campsExt = await __cliCtx.ensureCamps();
    await campsExt.renderClubCampsTab(cb, c, () => pgClub(app), {
      api: __cliCtx.api,
      act: __cliCtx.act,
      e: __cliCtx.e,
      fmtD: __cliCtx.fmtD,
      teamLogo: __cliCtx.teamLogo,
      teamName: __cliCtx.teamName,
      toast: __cliCtx.toast,
      getTeams: () => __cliCtx.S.st?.teams || []
    });
    return;
  }

  if (__cliCtx.CT === 'sponsors') {
    const ext = await __cliCtx.ensureExt();
    ext.renderClubSponsorsTab(cb, c, () => pgClub(app));
    return;
  }

  if (__cliCtx.CT === 'fines') {
    const fnExt = await __cliCtx.ensureFines();
    await fnExt.renderClubFinesTab(cb, c, () => pgClub(app));
    return;
  }

  if (__cliCtx.CT === 'finances') {
    const bankExt = await __cliCtx.ensureBank();
    await bankExt.renderClubBalanceTab(cb, c, () => pgClub(app), (tab: any) => {
      __cliCtx.CT = tab;
      pgClub(app);
    });
    return;
  }

  if (__cliCtx.CT === 'board_goals') {
    const bgExt = await __cliCtx.ensureBoardGoals();
    if (rSeq !== __cliCtx.ROUTE_SEQ || clubSeq !== __cliCtx.CLUB_RENDER_SEQ || !cb.isConnected) return;
    await bgExt.renderClubBoardGoalsTab(cb, c, () => pgClub(app), { api: __cliCtx.api, e: __cliCtx.e, toast: __cliCtx.toast, teamLogo: __cliCtx.teamLogo });
    return;
  }

  if (__cliCtx.CT === 'drama') {
    renderClubDramaTab(cb, c, () => pgClub(app), {
      api: __cliCtx.api,
      act: __cliCtx.act,
      e: __cliCtx.e,
      toast: __cliCtx.toast,
      withT,
      onNavigateTab: (tab: string) => {
        __cliCtx.CT = tab;
        pgClub(app);
      },
    });
    return;
  }

  const upcomingSorted = [...(c.upcoming || [])].sort((a: any, b: any) => (a.realStartAt || 0) - (b.realStartAt || 0) || `${a.realDate || a.date || ''} ${a.realTime || a.time || ''}`.localeCompare(`${b.realDate || b.date || ''} ${b.realTime || b.time || ''}`));
  const mountSettledBonuses = () => {
    const wrap = cb.querySelector('#settled_bonuses_wrap');
    if (!wrap) return;
    if (window.__RPL_BONUSES__) {
      wrap.innerHTML = window.__RPL_BONUSES__.renderSettledBonusesHtml(c, __cliCtx.e);
    } else if (c.matchBonuses?.recentSettled?.length) {
      __cliCtx.ensureBonuses().then((m: any) => {
        const w = cb.querySelector('#settled_bonuses_wrap');
        if (w) w.innerHTML = m.renderSettledBonusesHtml(c, __cliCtx.e);
      }).catch(() => {});
    }
  };
  if (!upcomingSorted.length) {
    cb.innerHTML = '<div class="empty panel">Ближайших матчей нет. Расписание создаёт админ.</div><div id="settled_bonuses_wrap"></div>';
    mountSettledBonuses();
    return;
  }
  const formatFxTimes = (f: any) => {
    const rd = f.realDate || f.date;
    const rt = f.realTime || f.time || '';
    const gd = f.gameDate || f.date;
    const gt = f.gameTime || f.time || '';
    return `<span class="small muted" style="display:inline-flex;gap:8px;flex-wrap:wrap;align-items:center">
      <span>⏰ Реальное: <b>${__cliCtx.fmtD(rd)}${rt ? ' ' + rt + ' МСК' : ''}</b></span>
      <span>·</span>
      <span>🎮 Игровое: <b>${__cliCtx.fmtD(gd)}${gt ? ' ' + gt : ''}</b></span>
    </span>`;
  };
  const buildCardCornerLockState = (f: any, logInfo: any, nowMs: any = Date.now()) => {
    const li = __cliCtx.getClientLineupLockInfo(f, nowMs);
    const logLi = logInfo ? __cliCtx.getClientLogisticsLockInfo({ ...f, logisticsLockAt: logInfo.logisticsLockAt, logisticsLocked: logInfo.logisticsLocked, logisticsLockExempt: !!(logInfo.logisticsLockExempt ?? f.logisticsLockExempt) }, nowMs) : null;
    let badgeText = '';
    let badgeStyle = 'display:none';
    let badgeTitle = '';
    if (li.locked) {
      if (li.reason === 'postponed_submitted') {
        badgeText = '🔒 Перенесён · состав подан';
        badgeStyle = 'background:#fef2f2;color:#991b1b;border-color:#fca5a5';
        badgeTitle = 'Матч перенесён: состав уже был подан, менять его больше нельзя';
      } else {
        badgeText = logInfo ? '🔒 Все правки закрыты' : '🔒 Правки закрыты';
        badgeStyle = 'background:#fef2f2;color:#991b1b;border-color:#fca5a5';
        badgeTitle = 'Менее чем за 10 минут до матча редактирование закрыто';
      }
    } else if (logLi?.locked) {
      const rem = li.remainingToLockMs;
      badgeText = (Number.isFinite(rem) && rem > 0 && rem <= 60 * 60 * 1000)
        ? `🔒 Выезд закрыт · ⏳ ${__cliCtx.formatLineupLockRemaining(rem)}`
        : '🔒 Выезд закрыт';
      badgeStyle = 'background:#fef2f2;color:#991b1b;border-color:#fca5a5';
      badgeTitle = 'Выездная логистика закрыта (<1 ч до матча)';
    } else if (logLi && Number.isFinite(logLi.remainingToLockMs) && logLi.remainingToLockMs > 0 && logLi.remainingToLockMs <= 60 * 60 * 1000) {
      badgeText = `⏳ Выезд: ${__cliCtx.formatLineupLockRemaining(logLi.remainingToLockMs)}`;
      badgeStyle = 'background:#fffbeb;color:#b45309;border-color:#fcd34d';
      badgeTitle = 'До закрытия выездной логистики (за 1 ч до матча)';
    } else if (Number.isFinite(li.remainingToLockMs) && li.remainingToLockMs > 0 && li.remainingToLockMs <= 60 * 60 * 1000) {
      badgeText = `⏳ Правки: ${__cliCtx.formatLineupLockRemaining(li.remainingToLockMs)}`;
      badgeStyle = 'background:#fffbeb;color:#b45309;border-color:#fcd34d';
      badgeTitle = 'До закрытия правок (за 10 мин до матча)';
    }
    return { li, logLi, badgeText, badgeStyle, badgeTitle };
  };

  cb.innerHTML = upcomingSorted.map((f: any) => {
    const isIntra = !!f.intraSquad;
    const logInfo = c.awayLogistics?.byFixtureId?.[f.id] || null;
    const { li: lockInfo, logLi: logLockInfo, badgeText, badgeStyle, badgeTitle } = buildCardCornerLockState(f, logInfo);
    const oppLogo = isIntra ? (c.team?.logo || f.homeLogo || '') : (f.oppLogo || __cliCtx.teamLogo(f.home === c.team.id ? f.away : f.home));
    const clubOwned = c.team?.hasOwner !== false;
    const statusBadge = isIntra
      ? ((f.homeLineup && f.awayLineup)
          ? '<span class="tag" style="background:#dcfce7;color:#166534;border-color:#86efac">оба состава поданы</span>'
          : ((f.homeLineup || f.awayLineup)
              ? '<span class="tag" style="background:#fef9c3;color:#854d0e;border-color:#fde047">подан 1 из 2 составов</span>'
              : '<span class="tag" style="background:#e0f2fe;color:#075985;border-color:#bae6fd">выберите оба состава (11 на 11)</span>'))
      : (f.lineup
          ? '<span class="tag">состав подан</span>'
          : (clubOwned
              ? '<span class="tag" style="background:#fee2e2;color:#991b1b;border-color:#fca5a5">состав не подан</span>'
              : '<span class="tag" style="background:#eff6ff;color:#1d4ed8;border-color:#bfdbfe">🤖 состав и тактика ИИ</span>'));
    const lockBadgeHtml = ` <span class="tag" data-lock-badge="1" style="${badgeStyle}" title="${__cliCtx.e(badgeTitle)}">${__cliCtx.e(badgeText)}</span>`;
    const titleHtml = isIntra
      ? `${__cliCtx.e(f.label)} · ${__cliCtx.e(f.homeName)} — ${__cliCtx.e(f.awayName)}`
      : `${__cliCtx.e(f.label)} · ${f.home === c.team.id ? 'дома' : 'в гостях'} против ${__cliCtx.e(f.opp)}`;
    const logBtnLabel = logLockInfo?.locked
      ? '👁️ Выезд'
      : (logInfo?.organized ? '✈️ Выезд' : '✈️ Организовать выезд');
    const logStatusBadge = logInfo
      ? (logInfo.organized
          ? ' <span class="tag">выезд подан</span>'
          : (clubOwned
              ? ' <span class="tag" style="background:#fee2e2;color:#991b1b;border-color:#fca5a5">выезд не подан</span>'
              : ' <span class="tag" style="background:#eff6ff;color:#1d4ed8;border-color:#bfdbfe">🤖 выезд ИИ</span>'))
      : '';
    const bonusInfo = !isIntra ? (c.matchBonuses?.byFixtureId?.[f.id] || null) : null;
    const hasActiveBonus = !!(bonusInfo && (bonusInfo.teamBonus?.enabled || (bonusInfo.playerBonuses || []).length));
    const timeLocked = lockInfo.locked && lockInfo.reason !== 'postponed_submitted';
    const bonusBtnStripLabel = timeLocked ? '👁️ Посмотреть премиальные' : 'Изменить премиальные';
    const bonusStripHtml = hasActiveBonus ? `
      <div style="margin-top:8px;font-size:12.5px;padding:7px 12px;border-radius:7px;border:1px solid #86efac;background:#f0fdf4;color:#166534;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">
        <span><b>💰 Премиальные на матч:</b> ${__cliCtx.e(bonusInfo.shortSummary)}${bonusInfo.motivationLabel ? ` · ${__cliCtx.e(bonusInfo.motivationLabel)}` : ''}</span>
        <button type="button" class="btn alt sm open-bonuses" data-bonus-fid="${__cliCtx.e(f.id)}" data-has-bonus="1" style="white-space:nowrap">${bonusBtnStripLabel}</button>
      </div>` : '';
    const openBtnLabel = lockInfo.locked
      ? (isIntra ? '👁️ Посмотреть составы и тактику' : '👁️ Посмотреть состав и тактику')
      : (isIntra ? 'Настроить оба состава (11 на 11), схемы и тактику' : 'Настроить состав, тактику и тренировки');
    const subRulesCard = __cliCtx.resolveClientMatchSubRules(f);
    const matchFmtCard = __cliCtx.resolveClientMatchFormat(f);
    const varRuleCard = __cliCtx.resolveClientVarRule(f);
    const tbRuleCard = __cliCtx.resolveClientTieBreakerRule(f);
    const isFriendlyCard = f.comp === 'friendly_match' || f.comp === 'friendly' || f.comp === 'intra_squad' || isIntra;
    const subFormatLine = isFriendlyCard
      ? `<div class="muted small" style="margin-top:6px">⏱ <b>Формат:</b> ${__cliCtx.e(matchFmtCard.label)} · 🔄 <b>Замены:</b> ${__cliCtx.e(subRulesCard.label)} · ⚖️ <b>При ничьей:</b> ${__cliCtx.e(tbRuleCard.shortLabel)} · 📺 <b>VAR:</b> ${__cliCtx.e(varRuleCard.shortLabel)}${(f.friendlyConditions || f.note) ? ` · <i>${__cliCtx.e(f.friendlyConditions || f.note)}</i>` : ''}</div>`
      : '';
    const stadItem = !isIntra ? (c.stadiumMatchday?.upcoming || []).find((sx: any) => sx.fixtureId === f.id) : null;
    const stadHomeRole = stadItem ? stadItem.role === 'home' : f.home === c.team.id;
    const stadShowCnt = (stadItem?.plan?.showActivities || []).length;
    const stadMotRemaining = stadItem && stadHomeRole && stadItem.isMatchOfTheTour && !stadItem.forecast?.motCompliant
      ? Math.max(1, 2 - stadShowCnt)
      : 0;
    const stadMotAlert = stadMotRemaining > 0 && !stadItem?.locked;
    const stadBtnLabel = stadItem
      ? (stadHomeRole
          ? (stadMotAlert ? `⭐ Шоу Матча тура (${stadItem.forecast?.price || 800} ₽)` : `🎭 Билеты (${stadItem.forecast?.price || 800} ₽) и шоу`)
          : `🎟️ Гостевой сектор (${stadItem.forecast?.effectiveAwayQuotaPct || 10}%)`)
      : '';
    return `<div class="panel" data-f="${f.id}">
      <div class="row sp">
        <div class="t-cell" style="align-items:flex-start">
          ${oppLogo ? `<img class="t-logo md" src="${oppLogo}" alt=""/>` : ''}
          <div>
            <h3 style="margin:0"><a href="#/match/${f.id}" style="color:inherit;text-decoration:none" title="Открыть подробности матча">${titleHtml}</a></h3>
            <div style="margin-top:3px">${formatFxTimes(f)}</div>
          </div>
        </div>
        <span>${f.isMatchOfTheTour ? '<span class="tag mot" style="font-weight:700">⭐ Матч тура</span> ' : ''}${f.noRestrictions ? '<span class="tag" style="background:#ecfeff;color:#0e7490;border-color:#67e8f9;font-weight:700">🔓 Без ограничений</span> ' : ''}${f.postponed ? '<span class="tag" style="background:#fef3c7;color:#92400e;border-color:#fde68a;font-weight:700" title="Матч перенесён">📅 Перенесён</span> ' : ''}${isIntra ? '<span class="tag" style="background:#f0fdf4;color:#15803d;border-color:#86efac">спарринг</span> ' : ''}${f.derby ? '<span class="tag derby">дерби</span> ' : ''}${f.rivalry ? '<span class="tag" style="background:#ede9fe;color:#5b21b6;border-color:#c4b5fd">принципиальный</span> ' : ''}${statusBadge}${logStatusBadge}${lockBadgeHtml}</span>
      </div>
      ${subFormatLine}
      ${stadMotAlert ? `<div style="margin-top:8px;font-size:12.5px;padding:7px 12px;border-radius:7px;border:1px solid #f59e0b;background:#fefce8;color:#854d0e;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap"><span><b>⭐ Матч тура:</b> нужно выбрать минимум 2 предматчевые активности на стадионе (звёзды, плакаты, огни) — осталось ${stadMotRemaining}.</span></div>` : ''}
      ${bonusStripHtml}
      ${(f.techRisk || []).length ? `<div style="margin-top:8px;font-size:12.5px;color:#991b1b;background:#fef2f2;border:1px solid #fecaca;border-radius:6px;padding:6px 12px">⚠ Недостаточно доступных игроков в заявке: ${f.techRisk.map(__cliCtx.e).join('; ')}.</div>` : ''}
      <div class="row" style="gap:8px;flex-wrap:wrap;margin-top:10px">
        <button class="btn alt sm open">${openBtnLabel}</button>
        ${stadItem ? `<button type="button" class="btn alt sm open-stadium-plan" data-stad-fid="${__cliCtx.e(f.id)}" style="${stadMotAlert ? 'background:#fefce8;border-color:#d97706;color:#854d0e;font-weight:700;' : ''}white-space:nowrap">${stadBtnLabel}</button>` : ''}
        ${logInfo ? `<button type="button" class="btn alt sm open-logistics" data-log-fid="${__cliCtx.e(f.id)}" style="white-space:nowrap">${logBtnLabel}</button>` : ''}
        ${!isIntra && !hasActiveBonus ? `<button type="button" class="btn alt sm open-bonuses" data-bonus-fid="${__cliCtx.e(f.id)}" data-has-bonus="0" ${timeLocked ? 'disabled title="До начала матча осталось менее 10 минут"' : ''}>💰 Премиальные на матч</button>` : ''}
        ${isIntra ? `<button type="button" class="btn sm intra-cancel" data-intra-cancel="${__cliCtx.e(f.id)}" style="background:#fee2e2;color:#991b1b;border:1px solid #fca5a5" ${timeLocked ? 'disabled title="Отмена спарринга закрыта менее чем за 10 минут до матча"' : ''}>Отменить спарринг</button>` : ''}
      </div>
      <div class="form"></div>
    </div>`;
  }).join('') + '<div id="settled_bonuses_wrap"></div>';
  mountSettledBonuses();

  const updateCardLockBadges = () => {
    if (!cb.isConnected) return false;
    const nowMs = Date.now();
    cb.querySelectorAll('.panel[data-f]').forEach((p: any) => {
      const f = upcomingSorted.find((x: any) => x.id === p.dataset.f);
      if (!f) return;
      const logInfo = c.awayLogistics?.byFixtureId?.[f.id] || null;
      const { li, logLi, badgeText, badgeStyle, badgeTitle } = buildCardCornerLockState(f, logInfo, nowMs);
      const badge = p.querySelector('[data-lock-badge]');
      if (badge) {
        badge.setAttribute('style', badgeStyle);
        badge.title = badgeTitle;
        badge.textContent = badgeText;
      }
      const openBtn = p.querySelector('.open');
      const bonusBtn = p.querySelector('.open-bonuses');
      const intraCancelBtn = p.querySelector('.intra-cancel');
      if (li.locked && openBtn) {
        openBtn.textContent = f.intraSquad
          ? '👁️ Посмотреть составы и тактику'
          : '👁️ Посмотреть состав и тактику';
      }
      if (li.locked && li.reason !== 'postponed_submitted') {
        if (bonusBtn) {
          if (bonusBtn.dataset.hasBonus === '1') {
            bonusBtn.textContent = '👁️ Посмотреть премиальные';
          } else {
            bonusBtn.disabled = true;
            bonusBtn.title = 'До начала матча осталось менее 10 минут';
          }
        }
        if (intraCancelBtn) {
          intraCancelBtn.disabled = true;
          intraCancelBtn.title = 'Отмена спарринга закрыта менее чем за 10 минут до матча';
        }
      }
      if (logInfo) {
        const logBtn = p.querySelector('.open-logistics');
        if (logLi?.locked && logBtn) logBtn.textContent = '👁️ Выезд';
      }
    });
    return true;
  };
  if (upcomingSorted.some((f: any) => {
    const li = __cliCtx.getClientLineupLockInfo(f);
    if (!li.locked && Number.isFinite(li.remainingToLockMs) && li.remainingToLockMs <= 24 * 60 * 60 * 1000) return true;
    const logInfo = c.awayLogistics?.byFixtureId?.[f.id] || null;
    if (logInfo) {
      const logLi = __cliCtx.getClientLogisticsLockInfo({ ...f, logisticsLockAt: logInfo.logisticsLockAt, logisticsLocked: logInfo.logisticsLocked, logisticsLockExempt: !!(logInfo.logisticsLockExempt ?? f.logisticsLockExempt) });
      if (!logLi.locked && Number.isFinite(logLi.remainingToLockMs) && logLi.remainingToLockMs <= 24 * 60 * 60 * 1000) return true;
    }
    return false;
  })) {
    const lockTick = setInterval(() => {
      if (!updateCardLockBadges()) clearInterval(lockTick);
    }, 1000);
  }

  cb.querySelectorAll('.panel[data-f]').forEach((p: any) => {
    const f = upcomingSorted.find((x: any) => x.id === p.dataset.f);
    p.querySelector('.open')?.addEventListener('click', () => {
      p.querySelector('.open')?.remove();
      if (f?.intraSquad) __cliCtx.intraLineupForm(p.querySelector('.form'), f, c, withT, app);
      else __cliCtx.lineupForm(p.querySelector('.form'), f, c, withT, app);
    });
    p.querySelector('.open-stadium-plan')?.addEventListener('click', () => {
      __cliCtx.STADIUM_PRESELECT_FID = p.querySelector('.open-stadium-plan')?.dataset.stadFid || f?.id || '';
      __cliCtx.CT = 'stadium';
      pgClub(app);
    });
    p.querySelector('.open-logistics')?.addEventListener('click', () => {
      __cliCtx.LOGISTICS_PRESELECT_FID = p.querySelector('.open-logistics')?.dataset.logFid || f?.id || '';
      __cliCtx.CT = 'logistics';
      pgClub(app);
    });
    p.querySelector('.open-bonuses')?.addEventListener('click', async () => {
      if (!f) return;
      const bonusBtn = p.querySelector('.open-bonuses');
      const curBonusLock = __cliCtx.getClientLineupLockInfo(f);
      if (curBonusLock.locked && curBonusLock.reason !== 'postponed_submitted' && bonusBtn?.dataset.hasBonus !== '1') {
        updateCardLockBadges();
        return __cliCtx.toast('До начала матча осталось менее 10 минут — назначить премиальные уже нельзя', 1);
      }
      try {
        const mod = await __cliCtx.ensureBonuses();
        mod.openBonusModal({
          fixture: f,
          clubData: c,
          withT,
          api: __cliCtx.api,
          act: __cliCtx.act,
          toast: __cliCtx.toast,
          onSaved: () => pgClub(app)
        });
      } catch (err: any) {
        __cliCtx.toast(err?.message || 'Ошибка загрузки модуля премиальных', 1);
      }
    });
    p.querySelector('.intra-cancel')?.addEventListener('click', () => {
      const curCancelLock = __cliCtx.getClientLineupLockInfo(f);
      if (curCancelLock.locked && curCancelLock.reason !== 'postponed_submitted') {
        updateCardLockBadges();
        return __cliCtx.toast('До начала матча осталось менее 10 минут — отменить спарринг уже нельзя', 1);
      }
      __cliCtx.confirmModal({
        title: 'Отмена спарринга',
        msg: `Отменить внутрикомандный спарринг «${f.homeName} — ${f.awayName}» (${__cliCtx.fmtD(f.gameDate || f.date)})?`,
        okText: 'Отменить матч',
        okStyle: 'background:#dc2626;color:#fff;font-weight:700',
        onOk: async () => {
          const r = await __cliCtx.act(() => __cliCtx.api('/club/friendly/intra/cancel', withT({ fixtureId: f.id })), (d: any) => d?.message || 'Спарринг отменён');
          if (r) pgClub(app);
        }
      });
    });
  });
}
}
