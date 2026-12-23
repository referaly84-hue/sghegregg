// Modals & editors (player, coach, confirm, schedule, tech defeat, referee, commentator, season break, reputation)
// Extracted from src/app_client.js and migrated to TypeScript.
export function registerClientModals(__cliCtx: any) {
  Object.defineProperties(__cliCtx, {
    addDaysStr: { enumerable: true, configurable: true, get: () => addDaysStr },
    bindRefereeCrewEditor: { enumerable: true, configurable: true, get: () => bindRefereeCrewEditor },
    bindSeasonBreakAdminCard: { enumerable: true, configurable: true, get: () => bindSeasonBreakAdminCard },
    buildRefereeCrewEditorHtml: { enumerable: true, configurable: true, get: () => buildRefereeCrewEditorHtml },
    clientFixtureSupportsVar: { enumerable: true, configurable: true, get: () => clientFixtureSupportsVar },
    confirmModal: { enumerable: true, configurable: true, get: () => confirmModal },
    defaultLoanUntil: { enumerable: true, configurable: true, get: () => defaultLoanUntil },
    fmtD: { enumerable: true, configurable: true, get: () => fmtD },
    fmtDayOfWeek: { enumerable: true, configurable: true, get: () => fmtDayOfWeek },
    fmtRuDate: { enumerable: true, configurable: true, get: () => fmtRuDate },
    formatCoachSeasonStats: { enumerable: true, configurable: true, get: () => formatCoachSeasonStats },
    getGameDate: { enumerable: true, configurable: true, get: () => getGameDate },
    maybeShowSeasonBreakModal: { enumerable: true, configurable: true, get: () => maybeShowSeasonBreakModal },
    openAdminLoanModal: { enumerable: true, configurable: true, get: () => openAdminLoanModal },
    openClubReputationModal: { enumerable: true, configurable: true, get: () => openClubReputationModal },
    openEndSeasonBreakModal: { enumerable: true, configurable: true, get: () => openEndSeasonBreakModal },
    openStartSeasonBreakModal: { enumerable: true, configurable: true, get: () => openStartSeasonBreakModal },
    renderSeasonBreakAdminCardHtml: { enumerable: true, configurable: true, get: () => renderSeasonBreakAdminCardHtml },
    teamName: { enumerable: true, configurable: true, get: () => teamName }
  });

function openPlayerDetailsModal(playerId: any) {
  if (!playerId) return;
  __cliCtx.modal('<div class="muted" style="padding:18px 8px;text-align:center">⏳ Загрузка подробной статистики игрока…</div>', async (mEl: any, close: any) => {
    const card = mEl.firstElementChild;
    if (card) card.style.maxWidth = '780px';
    try {
      const data = await __cliCtx.api('/player/' + encodeURIComponent(playerId) + '/stats');
      if (!mEl.isConnected) return;
      const p = data.player || {};
      const t = data.totals || {};
      const allT = data.allTimeTotals || {};
      const byComp = Array.isArray(data.byComp) ? data.byComp : [];
      const matches = Array.isArray(data.recentMatches) ? data.recentMatches : [];
      const grp = p.posGroup || __cliCtx.posGroupOf(p.pos);
      const leg = __cliCtx.resolveLegionBadge(p);
      const legTag = `<span class="tag sm" style="${leg.tagClass === 'legion' ? 'background:#fee2e2;color:#991b1b;border-color:#fca5a5' : (leg.tagClass === 'eaeu' ? 'background:#f0fdf4;color:#166534;border-color:#bbf7d0' : 'background:#eff6ff;color:#1e40af;border-color:#bfdbfe')}">${__cliCtx.e(leg.label)}</span>`;

      const mkStatBox = (lbl: any, val: any, sub: any = '', hi: any = false) => `
        <div style="background:${hi ? '#f0fdf4' : '#f8fafc'};border:1px solid ${hi ? '#86efac' : '#e2e8f0'};border-radius:8px;padding:9px 10px;text-align:center">
          <div style="font-size:18px;font-weight:800;color:${hi ? '#15803d' : '#0f172a'};line-height:1.2">${val}</div>
          <div style="font-size:11px;color:#64748b;margin-top:3px;font-weight:600">${__cliCtx.e(lbl)}</div>
          ${sub ? `<div style="font-size:10.5px;color:#94a3b8;margin-top:1px">${__cliCtx.e(sub)}</div>` : ''}
        </div>`;

      let kpiHtml = '';
      const avgRatStr = t.avgRating ? `★ ${Number(t.avgRating).toFixed(2)}` : '—';
      const gamesSub = t.games ? `старт: ${t.starts || 0}, зам: ${t.subIns || 0}` : '';
      if (grp === 'gk') {
        const gaPerMatch = t.games > 0 ? `${(Number(t.conceded || 0) / t.games).toFixed(2)} за игру` : '';
        kpiHtml = [
          mkStatBox('Матчи', t.games || 0, gamesSub),
          mkStatBox('Минуты', `${t.minutes || 0}'`),
          mkStatBox('Сухие матчи', t.cleanSheets || 0, t.games > 0 ? `${Math.round(((t.cleanSheets || 0) / t.games) * 100)}% игр` : '', true),
          mkStatBox('Сейвы', t.saves || 0, t.games > 0 ? `${(Number(t.saves || 0) / t.games).toFixed(1)} за игру` : ''),
          mkStatBox('Пропущено', t.conceded || 0, gaPerMatch),
          mkStatBox('Ср. оценка', avgRatStr, '', !!t.avgRating),
          mkStatBox('Сборная тура', t.torCount || 0, (t.torCount || 0) > 0 ? 'попаданий в сезоне' : '', (t.torCount || 0) > 0),
          mkStatBox('ЖК / КК', `${t.yc || 0} / ${t.rc || 0}`)
        ].join('');
      } else if (grp === 'def') {
        kpiHtml = [
          mkStatBox('Матчи', t.games || 0, gamesSub),
          mkStatBox('Минуты', `${t.minutes || 0}'`),
          mkStatBox('Отборы', t.tackles || 0, t.games > 0 ? `${(Number(t.tackles || 0) / t.games).toFixed(1)} за игру` : '', true),
          mkStatBox('Сухие матчи', t.cleanSheets || 0, 'при 45+ мин'),
          mkStatBox('Голы / Пас', `${t.goals || 0} / ${t.assists || 0}`, `Г+П: ${t.ga || 0}`),
          mkStatBox('Фолы (с/н)', `${t.foulsCommitted || 0} / ${t.foulsDrawn || 0}`, 'соверш. / на нём'),
          mkStatBox('Ср. оценка', avgRatStr, '', !!t.avgRating),
          mkStatBox('Сборная тура', t.torCount || 0, (t.torCount || 0) > 0 ? 'попаданий в сезоне' : '', (t.torCount || 0) > 0),
          mkStatBox('ЖК / КК', `${t.yc || 0} / ${t.rc || 0}`)
        ].join('');
      } else if (grp === 'fwd') {
        kpiHtml = [
          mkStatBox('Матчи', t.games || 0, gamesSub),
          mkStatBox('Минуты', `${t.minutes || 0}'`),
          mkStatBox('Голы', t.goals || 0, t.minutes > 0 && t.goals > 0 ? `${Math.round(t.minutes / t.goals)}' на гол` : '', true),
          mkStatBox('Передачи', t.assists || 0),
          mkStatBox('Гол + Пас', t.ga || 0),
          mkStatBox('Удары', t.shots || 0, `xG: ${Number(t.xg || 0).toFixed(2)}`),
          mkStatBox('Отборы', t.tackles || 0),
          mkStatBox('Ср. оценка', avgRatStr, '', !!t.avgRating),
          mkStatBox('Сборная тура', t.torCount || 0, (t.torCount || 0) > 0 ? 'попаданий в сезоне' : '', (t.torCount || 0) > 0),
          mkStatBox('ЖК / КК', `${t.yc || 0} / ${t.rc || 0}`)
        ].join('');
      } else {
        kpiHtml = [
          mkStatBox('Матчи', t.games || 0, gamesSub),
          mkStatBox('Минуты', `${t.minutes || 0}'`),
          mkStatBox('Голы', t.goals || 0, '', t.goals > 0),
          mkStatBox('Передачи', t.assists || 0, '', t.assists > 0),
          mkStatBox('Гол + Пас', t.ga || 0),
          mkStatBox('Отборы', t.tackles || 0),
          mkStatBox('Удары / xG', `${t.shots || 0} / ${Number(t.xg || 0).toFixed(2)}`),
          mkStatBox('Ср. оценка', avgRatStr, '', !!t.avgRating),
          mkStatBox('Сборная тура', t.torCount || 0, (t.torCount || 0) > 0 ? 'попаданий в сезоне' : '', (t.torCount || 0) > 0),
          mkStatBox('ЖК / КК', `${t.yc || 0} / ${t.rc || 0}`)
        ].join('');
      }

      const gm = data.goalMinutes || { counts: {}, extraExact: [], scoredMins: [], unscoredMins: [], scoredCount: 0, unscoredCount: 90, totalGoalsWithMinute: 0 };
      const gmCounts = gm.counts || {};
      const gmExtra = Array.isArray(gm.extraExact) ? gm.extraExact : [];
      const gmScoredCnt = Number(gm.scoredCount || 0);
      const gmUnscoredCnt = Number(gm.unscoredCount ?? (90 - gmScoredCnt));
      const gmExtraCnt = Number(gmCounts['90+'] || 0);
      let gmFilterMode = 'all';

      const renderGoalMinutesInner = () => {
        const btns = `
          <div class="row" style="gap:6px;flex-wrap:wrap;margin-bottom:8px">
            <button type="button" class="btn sm ${gmFilterMode === 'all' ? '' : 'alt'}" data-gm-mode="all">Все (1'–90')</button>
            <button type="button" class="btn sm ${gmFilterMode === 'scored' ? '' : 'alt'}" data-gm-mode="scored">✅ Забивал (${gmScoredCnt}${gmExtraCnt > 0 ? '+1' : ''})</button>
            <button type="button" class="btn sm ${gmFilterMode === 'unscored' ? '' : 'alt'}" data-gm-mode="unscored">⬜ Не забивал (${gmUnscoredCnt})</button>
          </div>`;

        if (gmFilterMode === 'scored' && gmScoredCnt === 0 && gmExtraCnt === 0) {
          return `${btns}<div class="empty" style="padding:10px 8px;font-size:12.5px">За карьеру у игрока пока нет голов.</div>`;
        }

        const cells: any = [];
        for (let m = 1; m <= 90; m++) {
          const cnt = Number(gmCounts[String(m)] || 0);
          const isScored = cnt > 0;
          if (gmFilterMode === 'scored' && !isScored) continue;
          if (gmFilterMode === 'unscored' && isScored) continue;
          cells.push(`
            <div title="${isScored ? `${m}-я минута: голов — ${cnt}` : `${m}-я минута: голов за карьеру не было`}" style="
              display:flex;flex-direction:column;align-items:center;justify-content:center;
              padding:4px 2px;border-radius:6px;font-variant-numeric:tabular-nums;line-height:1.15;min-height:32px;
              background:${isScored ? '#dcfce7' : '#f8fafc'};
              border:1px solid ${isScored ? '#16a34a' : '#e2e8f0'};
              color:${isScored ? '#14532d' : '#94a3b8'};
              font-weight:${isScored ? '800' : '500'};
            ">
              <span style="font-size:11.5px">${m}'</span>
              ${isScored && cnt > 1 ? `<span style="font-size:9.5px;color:#15803d;font-weight:800">×${cnt}</span>` : ''}
            </div>
          `);
        }
        if (gmFilterMode !== 'unscored' && gmExtraCnt > 0) {
          const exactTip = gmExtra.map((x: any) => `${x.min}'${x.count > 1 ? ` ×${x.count}` : ''}`).join(', ');
          cells.push(`
            <div title="Компенсированное / доп. время (90+): ${__cliCtx.e(exactTip || String(gmExtraCnt))}" style="
              display:flex;flex-direction:column;align-items:center;justify-content:center;
              padding:4px 2px;border-radius:6px;font-variant-numeric:tabular-nums;line-height:1.15;min-height:32px;
              background:#dcfce7;border:1px solid #16a34a;color:#14532d;font-weight:800;
            ">
              <span style="font-size:11px">90+'</span>
              ${gmExtraCnt > 1 ? `<span style="font-size:9.5px;color:#15803d;font-weight:800">×${gmExtraCnt}</span>` : ''}
            </div>
          `);
        }

        const extraDetailHtml = gmExtra.length
          ? `<div style="margin-top:6px;font-size:11.5px;color:#15803d">⏱️ <b>После 90-й минуты:</b> ${gmExtra.map((x: any) => `${x.min}'${x.count > 1 ? ` (×${x.count})` : ''}`).join(', ')}</div>`
          : '';

        return `${btns}
          <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(42px,1fr));gap:4px">${cells.join('')}</div>
          ${extraDetailHtml}`;
      };

      const pen = data.penalties || {};
      const penTaken = Number(pen.taken || 0);
      const penScored = Number(pen.scored || 0);
      const penSavedByGk = Number(pen.savedByGk || 0);
      const penMissed = Number(pen.missed || 0);
      const gkPenFaced = Number(pen.gkFaced || 0);
      const gkPenSaved = Number(pen.gkSaved || 0);
      const gkPenConceded = Number(pen.gkConceded || 0);
      const gkPenMissed = Number(pen.gkMissed || 0);

      const penaltiesHtml = `
        <div style="margin-top:16px;padding:12px 13px;border-radius:10px;background:#ffffff;border:1px solid var(--line)">
          <div class="row sp" style="gap:8px;flex-wrap:wrap;margin-bottom:8px">
            <h4 style="margin:0;font-size:13.5px;color:#0f172a">🎯 Пенальти (вся карьера)</h4>
            <span class="small muted">${grp === 'gk' ? 'Статистика отражения 11-метровых' : 'Реализация 11-метровых ударов'}</span>
          </div>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:8px">
            ${grp === 'gk'
              ? [
                  mkStatBox('Отбито / всего', `${gkPenSaved} / ${gkPenFaced}`, gkPenFaced > 0 ? 'пенальти в ворота' : 'пенальти не было', gkPenSaved > 0),
                  mkStatBox('% отбитых', pen.gkSavePct != null ? `${Number(pen.gkSavePct).toFixed(1)}%` : '—', gkPenFaced > 0 ? `${gkPenSaved} из ${gkPenFaced}` : '', (pen.gkSavePct || 0) >= 25),
                  mkStatBox('Пропущено', gkPenConceded),
                  mkStatBox('Мимо / штанга', gkPenMissed)
                ].join('')
              : [
                  mkStatBox('Забито / всего', `${penScored} / ${penTaken}`, penTaken > 0 ? 'реализовано за карьеру' : 'пенальти не бил', penScored > 0),
                  mkStatBox('% реализации', pen.pct != null ? `${Number(pen.pct).toFixed(1)}%` : '—', penTaken > 0 ? `${penScored} из ${penTaken}` : '', (pen.pct || 0) >= 75),
                  mkStatBox('Отбито вратарём', penSavedByGk),
                  mkStatBox('Мимо / штанга', penMissed)
                ].join('')}
          </div>
          ${grp === 'gk' && penTaken > 0 ? `<div class="small muted" style="margin-top:8px">Исполненные пенальти: <b>${penScored} / ${penTaken}</b> (${pen.pct != null ? `${Number(pen.pct).toFixed(1)}%` : '—'})</div>` : ''}
        </div>`;

      const goalMinutesHtml = `
        <div style="margin-top:16px;padding:12px 13px;border-radius:10px;background:#ffffff;border:1px solid var(--line)">
          <div class="row sp" style="gap:8px;flex-wrap:wrap;margin-bottom:8px">
            <h4 style="margin:0;font-size:13.5px;color:#0f172a">⏱️ На каких минутах забивал (вся карьера)</h4>
            <div style="display:flex;gap:6px;flex-wrap:wrap;font-size:11.5px">
              <span class="tag sm" style="background:#dcfce7;color:#166534;border-color:#86efac;font-weight:700">Забивал: ${gmScoredCnt} из 90 мин${gmExtraCnt > 0 ? ` (+90+')` : ''}</span>
              <span class="tag sm" style="background:#f8fafc;color:#64748b;border-color:#cbd5e1">Не забивал: ${gmUnscoredCnt} мин</span>
              ${gm.totalGoalsWithMinute > 0 ? `<span class="tag sm" style="background:#eff6ff;color:#1e40af;border-color:#bfdbfe">Голов с минутой: ${gm.totalGoalsWithMinute}</span>` : ''}
            </div>
          </div>
          <div id="pm_goal_minutes_body">${renderGoalMinutesInner()}</div>
        </div>`;

      const compTableHtml = byComp.length ? `
        <div style="margin-top:16px">
          <h4 style="margin:0 0 8px;font-size:13.5px;color:#0f172a">🏆 По турнирам (${__cliCtx.e(data.season || '')})</h4>
          <div class="wrap">
            <table style="font-size:12.5px">
              <thead>
                <tr>
                  <th class="l">Турнир</th>
                  <th>И (Ст)</th>
                  <th>Мин</th>
                  ${grp === 'gk'
                    ? '<th>Сух.</th><th>Сейвы</th><th>Проп.</th>'
                    : (grp === 'def'
                      ? '<th>Отб.</th><th>Сух.</th><th>Г</th><th>П</th>'
                      : '<th>Г</th><th>П</th><th>Уд.</th><th>xG</th><th>Отб.</th>')}
                  <th>Сб.т.</th>
                  <th>ЖК/КК</th>
                  <th>Оц.</th>
                </tr>
              </thead>
              <tbody>
                ${byComp.map((c: any) => `<tr>
                  <td class="l"><b>${__cliCtx.e(c.compName)}</b></td>
                  <td>${c.games} (${c.starts || 0})</td>
                  <td>${c.minutes}'</td>
                  ${grp === 'gk'
                    ? `<td><b>${c.cleanSheets || 0}</b></td><td><b>${c.saves || 0}</b></td><td>${c.conceded || 0}</td>`
                    : (grp === 'def'
                      ? `<td><b>${c.tackles || 0}</b></td><td>${c.cleanSheets || 0}</td><td>${c.goals || 0}</td><td>${c.assists || 0}</td>`
                      : `<td><b>${c.goals || 0}</b></td><td><b>${c.assists || 0}</b></td><td>${c.shots || 0}</td><td>${Number(c.xg || 0).toFixed(2)}</td><td>${c.tackles || 0}</td>`)}
                  <td>${c.torCount ? `<b>⭐ ${c.torCount}</b>` : '0'}</td>
                  <td>${c.yc || 0}${c.rc ? ' / ' + c.rc : ''}</td>
                  <td>${c.avgRating ? `<span class="tag sm" style="background:#f0fdf4;color:#15803d;border-color:#86efac">★ ${Number(c.avgRating).toFixed(2)}</span>` : '—'}</td>
                </tr>`).join('')}
              </tbody>
            </table>
          </div>
        </div>` : '';

      const matchesTableHtml = matches.length ? `
        <div style="margin-top:16px">
          <h4 style="margin:0 0 8px;font-size:13.5px;color:#0f172a">📋 Матчи в сезоне ${__cliCtx.e(data.season || '')} (${matches.length})</h4>
          <div class="wrap" style="max-height:290px;overflow:auto;border:1px solid var(--line);border-radius:8px">
            <table style="font-size:12px">
              <thead>
                <tr>
                  <th class="l">Дата / Турнир</th>
                  <th class="l">Матч</th>
                  <th>Мин</th>
                  ${grp === 'gk'
                    ? '<th>Сейвы</th><th>Проп.</th><th>На 0</th>'
                    : (grp === 'def'
                      ? '<th>Отб.</th><th>Г</th><th>П</th>'
                      : '<th>Г</th><th>П</th><th>Уд.</th><th>Отб.</th>')}
                  <th>ЖК/КК</th>
                  <th>Оц.</th>
                </tr>
              </thead>
              <tbody>
                ${matches.map((m: any) => {
                  const resCol = (m.side === 'home' ? m.hg > m.ag : m.ag > m.hg) ? '#15803d' : ((m.hg === m.ag) ? '#b45309' : '#b91c1c');
                  return `<tr>
                    <td class="l" style="white-space:nowrap">
                      <div style="font-weight:600">${__cliCtx.e(m.date || '—')}</div>
                      <div class="muted" style="font-size:11px">${__cliCtx.e(m.compName)}${m.label ? ` · ${__cliCtx.e(m.label)}` : ''}</div>
                    </td>
                    <td class="l" style="white-space:normal;min-width:190px">
                      <a href="#/match/${__cliCtx.e(m.fid)}" data-pm-link style="color:inherit;text-decoration:none;display:inline-flex;align-items:center;gap:5px;flex-wrap:wrap">
                        <span style="${m.side === 'home' ? 'font-weight:700' : ''}">${__cliCtx.e(m.homeName)}</span>
                        <span class="tag sm" style="background:#f8fafc;color:${resCol};font-weight:800">${m.hg}:${m.ag}</span>
                        <span style="${m.side === 'away' ? 'font-weight:700' : ''}">${__cliCtx.e(m.awayName)}</span>
                      </a>
                    </td>
                    <td>${m.minutes}'${!m.started ? ' <span class="muted">(з)</span>' : ''}</td>
                    ${grp === 'gk'
                      ? `<td><b>${m.saves || 0}</b></td><td>${m.conceded || 0}</td><td>${m.cleanSheets ? '✅' : '—'}</td>`
                      : (grp === 'def'
                        ? `<td><b>${m.tackles || 0}</b></td><td>${m.goals || 0}</td><td>${m.assists || 0}</td>`
                        : `<td><b>${m.goals || 0}</b></td><td><b>${m.assists || 0}</b></td><td>${m.shots || 0}</td><td>${m.tackles || 0}</td>`)}
                    <td>${m.yc || 0}${m.rc ? ' / ' + m.rc : ''}</td>
                    <td>${m.rating ? `<span class="tag sm" style="background:#f0fdf4;color:#15803d;border-color:#86efac">★ ${Number(m.rating).toFixed(2)}</span>` : '—'}</td>
                  </tr>`;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>` : `<div class="empty" style="margin-top:14px">В текущем сезоне (${__cliCtx.e(data.season || '')}) игрок пока не провёл официальных матчей.${allT.games > 0 ? ` Всего в базе за прошлые сезоны: <b>${allT.games}</b> игр.` : ''}</div>`;

      const canTalkToPlayer = Boolean(
        p.teamId &&
        __cliCtx.S.me &&
        (__cliCtx.S.me.role === 'admin' || (__cliCtx.S.me.role === 'club' && __cliCtx.S.me.teamId === p.teamId))
      );
      const moraleMod = window.__RPL_MORALE__ || await __cliCtx.ensureMorale().catch(() => null);
      const moodHtml = p.mood && p.teamId ? `
        <div style="margin:0 0 14px;padding:11px 13px;border-radius:10px;background:#f8fafc;border:1px solid var(--line)">
          <div class="row sp" style="gap:8px;align-items:center;flex-wrap:wrap">
            <div class="row" style="gap:8px;align-items:center;flex-wrap:wrap">
              <span style="font-size:12px;font-weight:700;color:#475569;text-transform:uppercase;letter-spacing:.03em">Настроение</span>
              ${moraleMod ? moraleMod.renderMoodBadgeHtml(p.mood, { compact: false }) : `<span class="tag">${__cliCtx.e(p.mood.label || '')}</span>`}
            </div>
            ${canTalkToPlayer && moraleMod ? moraleMod.renderTalkButtonHtml(p, { playerTalkCooldown: data.playerTalkCooldown || null }, { compact: true }) : ''}
          </div>
          ${p.mood.summary ? `<div style="font-size:13px;color:var(--ink);margin-top:6px;line-height:1.45">${__cliCtx.e(p.mood.summary)}</div>` : ''}
          ${Array.isArray(p.mood.factors) && p.mood.factors.length ? `<ul style="margin:6px 0 0;padding-left:18px;font-size:12px;color:var(--muted);line-height:1.4">${p.mood.factors.map((fTxt: any) => `<li>${__cliCtx.e(fTxt)}</li>`).join('')}</ul>` : ''}
        </div>` : '';

      const rel = p.relationships || null;
      const favCoach = rel?.favoriteCoach || null;
      const favDir = rel?.favoriteDirector || null;
      const curDirBond = rel?.currentDirectorBond || null;
      const isClubFav = rel?.isClubFavoritePlayer || null;
      const relHtml = (rel && (p.teamId || favCoach || favDir)) ? `
        <div style="margin:0 0 14px;padding:11px 13px;border-radius:10px;background:#ffffff;border:1px solid #e2e8f0">
          <div class="row sp" style="gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:8px">
            <span style="font-size:12px;font-weight:700;color:#475569;text-transform:uppercase;letter-spacing:.03em">🤝 Личные симпатии и связи</span>
            <div class="row" style="gap:6px;align-items:center;flex-wrap:wrap">
              ${isClubFav
                ? `<span class="tag sm" style="background:#fef3c7;color:#92400e;border-color:#fcd34d;font-weight:700">⭐ Любимый игрок гендиректора (${
                    (isClubFav.directorKey || p.teamId)
                      ? `<button type="button" data-director-stats="${__cliCtx.e(isClubFav.directorKey || ('club_' + p.teamId))}" data-pm-link style="background:none;border:0;padding:0;margin:0;cursor:pointer;font:inherit;font-weight:800;color:#92400e;text-decoration:underline;text-decoration-style:dotted;text-underline-offset:2px">${__cliCtx.e(isClubFav.directorName || 'Клуб')}</button>`
                      : __cliCtx.e(isClubFav.directorName || 'Клуб')
                  })</span>`
                : (canTalkToPlayer ? `<button type="button" class="btn alt sm" id="pm_set_fav_player" style="border-color:#fcd34d;color:#92400e;background:#fffbeb;font-weight:700">⭐ Сделать любимым игроком</button>` : '')}
            </div>
          </div>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px">
            <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:9px 11px">
              <div style="font-size:11px;font-weight:700;color:#64748b;text-transform:uppercase">Любимый тренер</div>
              ${favCoach ? `
                <div style="margin-top:4px;font-size:13.5px;font-weight:700;color:#0f172a;display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                  ${favCoach.id && !String(favCoach.id).startsWith('none_')
                    ? `<button type="button" data-coach-stats="${__cliCtx.e(favCoach.id)}" data-pm-link style="background:none;border:0;padding:0;margin:0;cursor:pointer;font:inherit;font-weight:700;color:#1d4ed8;text-decoration:underline;text-decoration-style:dotted;text-underline-offset:3px">${__cliCtx.e(favCoach.name)}</button>`
                    : `<span>${__cliCtx.e(favCoach.name)}</span>`}
                  ${favCoach.isCurrentClubCoach ? `<span class="tag sm" style="background:#dcfce7;color:#15803d;border-color:#86efac;font-weight:700">В вашем штабе</span>` : ''}
                </div>
                <div class="muted" style="font-size:11.5px;margin-top:3px">
                  ${favCoach.teamName ? `${__cliCtx.e(favCoach.teamName)} · ` : ''}Связь: <b>${Number(favCoach.score || 0)}/100</b>
                </div>
                ${favCoach.source ? `<div class="muted" style="font-size:11px;margin-top:2px">${__cliCtx.e(favCoach.source)}</div>` : ''}
              ` : `<div class="muted" style="font-size:12px;margin-top:4px">Пока не сформирован — доверие растёт в победных матчах и при работе без конфликтов.</div>`}
            </div>
            <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:9px 11px">
              <div style="font-size:11px;font-weight:700;color:#64748b;text-transform:uppercase">Любимый гендиректор</div>
              ${favDir ? `
                <div style="margin-top:4px;font-size:13.5px;font-weight:700;color:#0f172a;display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                  ${favDir.directorKey
                    ? `<button type="button" data-director-stats="${__cliCtx.e(favDir.directorKey)}" data-pm-link style="background:none;border:0;padding:0;margin:0;cursor:pointer;font:inherit;font-weight:700;color:#1d4ed8;text-decoration:underline;text-decoration-style:dotted;text-underline-offset:3px">${__cliCtx.e(favDir.name)}</button>`
                    : `<span>${__cliCtx.e(favDir.name)}</span>`}
                  ${favDir.telegramUsername ? `<span class="muted" style="font-size:11.5px;font-weight:500">@${__cliCtx.e(String(favDir.telegramUsername).replace(/^@/, ''))}</span>` : ''}
                  ${favDir.isCurrentClubDirector ? `<span class="tag sm" style="background:#dcfce7;color:#15803d;border-color:#86efac;font-weight:700">Текущий гендир</span>` : ''}
                </div>
                <div class="muted" style="font-size:11.5px;margin-top:3px">
                  ${favDir.teamName ? `${__cliCtx.e(favDir.teamName)} · ` : ''}Доверие: <b>${Number(favDir.score || 0)}/100</b>
                </div>
                ${Array.isArray(favDir.reasons) && favDir.reasons.length ? `<div class="muted" style="font-size:11px;margin-top:2px">${__cliCtx.e(favDir.reasons[0])}</div>` : ''}
              ` : (curDirBond ? `
                <div style="margin-top:4px;font-size:12.5px;color:#334155">
                  Отношения с ${curDirBond.directorKey
                    ? `<button type="button" data-director-stats="${__cliCtx.e(curDirBond.directorKey)}" data-pm-link style="background:none;border:0;padding:0;margin:0;cursor:pointer;font:inherit;font-weight:700;color:#1d4ed8;text-decoration:underline;text-decoration-style:dotted;text-underline-offset:3px">${__cliCtx.e(curDirBond.name)}</button>`
                    : `<b>${__cliCtx.e(curDirBond.name)}</b>`}: <b>${Number(curDirBond.score || 50)}/100</b>
                </div>
                <div class="muted" style="font-size:11px;margin-top:3px">Чтобы стать любимым гендиректором (от 60), проводите личные беседы, поощряйте премиями и побеждайте вместе.</div>
              ` : `<div class="muted" style="font-size:12px;margin-top:4px">Пока не сформирован (требуется реальный руководитель клуба).</div>`)}
            </div>
          </div>
          ${isClubFav && Number(isClubFav.benchStreak || 0) >= 3 ? `
            <div style="margin-top:8px;padding:6px 9px;border-radius:6px;background:#fef2f2;border:1px solid #fecaca;color:#991b1b;font-size:12px">
              ⚠️ Игрок в статусе любимчика уже ${isClubFav.benchStreak} матчей подряд остаётся на скамейке будучи здоровым — доверие снижается.
            </div>` : ''}
        </div>` : '';

      card.innerHTML = `
        <div class="row sp" style="align-items:flex-start;gap:12px;margin-bottom:14px">
          <div>
            <div class="row" style="gap:8px;align-items:center;flex-wrap:wrap">
              ${__cliCtx.clientPosBadgeHtml({ pos: p.pos, altPositions: p.altPositions })}
              <h3 style="margin:0;font-size:19px">${__cliCtx.e(p.name || 'Игрок')}${p.number ? ` <span class="muted" style="font-size:14px">#${__cliCtx.e(String(p.number))}</span>` : ''}</h3>
              ${legTag}
              ${!p.available && p.unavailText ? `<span class="tag sm" style="background:#fde8e6;color:#991b1b">${__cliCtx.e(p.unavailText)}</span>` : ''}
            </div>
            <div class="row" style="gap:8px;align-items:center;flex-wrap:wrap;margin-top:6px;font-size:13px;color:#475569">
              ${p.teamLogo ? `<img class="t-logo sm" src="${p.teamLogo}" alt="" style="width:20px;height:20px">` : ''}
              <b>${__cliCtx.e(p.currentTeamName || p.team || 'Свободный агент')}</b>
              ${p.currentCompName ? `<span class="muted">(${__cliCtx.e(p.currentCompName)})</span>` : ''}
              ${p.loanFrom ? `<span class="tag sm" style="background:#e0f2fe;color:#0369a1">Аренда из ${__cliCtx.e(p.loanFrom)}${p.loanUntilText || p.loanUntil ? ` до ${__cliCtx.e(p.loanUntilText || p.loanUntil)}` : ''}</span>` : ''}
              <span>·</span>
              <span>${p.age ? `${p.age} лет` : 'Возраст не указан'}${p.born ? ` (${__cliCtx.e(p.born)})` : ''}</span>
              <span>·</span>
              <span>${__cliCtx.e(p.nation || 'Россия')}</span>
            </div>
          </div>
          <button type="button" class="btn alt sm" id="pm_close_top">✕</button>
        </div>

        ${moodHtml}
        ${relHtml}
        ${Array.isArray(p.dramaConflicts) && p.dramaConflicts.length ? `
          <div style="margin:0 0 14px;padding:10px 13px;border-radius:10px;background:#fef2f2;border:1px solid #fecaca">
            <div style="font-size:12px;font-weight:700;color:#991b1b;text-transform:uppercase;letter-spacing:.03em;margin-bottom:6px">⚡ Активные конфликты в клубе</div>
            ${p.dramaConflicts.map((cf: any) => `
              <div style="font-size:12.5px;color:#7f1d1d;margin-top:4px;line-height:1.4">
                <b>${__cliCtx.e(cf.title)}</b> (${cf.axis === 'player_director' ? 'Игрок ↔ Гендиректор' : 'Игрок ↔ Тренер'}, накал ${Number(cf.tension || 0)}/100): ${__cliCtx.e(cf.summary)}
              </div>
            `).join('')}
          </div>` : ''}

        ${(p.loanFrom && data.loanClubTotals) ? `
          <div style="margin:0 0 12px;padding:9px 12px;border-radius:8px;background:#f0f9ff;border:1px solid #bae6fd;color:#0c4a6e;font-size:12.5px">
            🔄 <b>Статистика в аренде (${__cliCtx.e(data.loanClubName || p.currentTeamName || 'клуб аренды')}):</b>
            ${grp === 'gk'
              ? `И: <b>${data.loanClubTotals.games || 0}</b> (${data.loanClubTotals.minutes || 0}') · Сейвы: <b>${data.loanClubTotals.saves || 0}</b> · Сух: <b>${data.loanClubTotals.cleanSheets || 0}</b> · Проп: <b>${data.loanClubTotals.conceded || 0}</b>`
              : `И: <b>${data.loanClubTotals.games || 0}</b> (${data.loanClubTotals.minutes || 0}') · Голы: <b>${data.loanClubTotals.goals || 0}</b> · Пас: <b>${data.loanClubTotals.assists || 0}</b> · Г+П: <b>${data.loanClubTotals.ga || 0}</b>`}
            ${data.loanClubTotals.avgRating != null ? ` · Ср. оценка: <b>★ ${Number(data.loanClubTotals.avgRating).toFixed(2)}</b>` : ''}
          </div>
        ` : ''}

        <div style="margin-bottom:6px;font-size:12.5px;font-weight:700;color:#475569;text-transform:uppercase;letter-spacing:.03em">
          Статистика сезона ${__cliCtx.e(data.season || '')} · ${grp === 'gk' ? 'Вратарь' : (grp === 'def' ? 'Защитник' : (grp === 'fwd' ? 'Нападающий' : 'Полузащитник'))}
        </div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(108px,1fr));gap:8px">
          ${kpiHtml}
        </div>

        ${penaltiesHtml}
        ${goalMinutesHtml}
        ${compTableHtml}
        ${matchesTableHtml}

        <div class="row" style="margin-top:16px;justify-content:flex-end">
          <button type="button" class="btn" id="pm_close_btn">Закрыть</button>
        </div>
      `;

      const bindGmMode = () => {
        const gmHost = mEl.querySelector('#pm_goal_minutes_body');
        if (!gmHost) return;
        gmHost.querySelectorAll('[data-gm-mode]').forEach((btn: any) => {
          btn.addEventListener('click', () => {
            gmFilterMode = btn.getAttribute('data-gm-mode') || 'all';
            gmHost.innerHTML = renderGoalMinutesInner();
            bindGmMode();
          });
        });
      };
      bindGmMode();

      const stopModalCd = moraleMod?.bindCooldownTimers ? moraleMod.bindCooldownTimers(mEl, data.playerTalkCooldown || null) : () => {};
      const closeAll = () => {
        stopModalCd();
        close();
      };
      mEl.querySelector('#pm_close_top')?.addEventListener('click', closeAll);
      mEl.querySelector('#pm_close_btn')?.addEventListener('click', closeAll);
      mEl.querySelectorAll('[data-pm-link]').forEach((a: any) => a.addEventListener('click', closeAll));
      mEl.querySelector('#pm_set_fav_player')?.addEventListener('click', async () => {
        if (!p.teamId) return;
        const r = await __cliCtx.act(() => __cliCtx.api('/club/favorite-player', { teamId: p.teamId, playerId: p.id }));
        if (!r) return;
        __cliCtx.toast(r.message || `⭐ ${p.name} выбран любимым игроком клуба`);
        closeAll();
        openPlayerDetailsModal(playerId);
        const appEl = document.getElementById('app');
        if (appEl && location.hash.startsWith('#/club')) __cliCtx.pgClub(appEl);
      });
      mEl.querySelector('[data-player-talk]')?.addEventListener('click', () => {
        if (!moraleMod) return;
        stopModalCd();
        moraleMod.openPlayerTalkModal({
          player: p,
          teamId: p.teamId,
          cooldown: data.playerTalkCooldown || null,
          onDone: () => {
            openPlayerDetailsModal(playerId);
            const appEl = document.getElementById('app');
            if (appEl && location.hash.startsWith('#/club')) __cliCtx.pgClub(appEl);
          }
        });
      });
    } catch (err: any) {
      if (!mEl.isConnected) return;
      card.innerHTML = `
        <div class="warn">${__cliCtx.e(err.message || 'Не удалось загрузить статистику игрока')}</div>
        <div class="row" style="margin-top:12px;justify-content:flex-end">
          <button type="button" class="btn alt" id="pm_err_close">Закрыть</button>
        </div>`;
      mEl.querySelector('#pm_err_close')?.addEventListener('click', close);
    }
  });
}
document.addEventListener('click', (ev: any) => {
  const trg = ev.target.closest('[data-player-stats]');
  if (!trg) return;
  ev.preventDefault();
  const pid = trg.getAttribute('data-player-stats');
  if (pid) openPlayerDetailsModal(pid);
});
function formatCoachSeasonStats(w: any) {
  if (!w || w.isCustom) return '<span class="muted small">Внешний специалист</span>';
  const st = w.seasonStats;
  const al = w.allTimeStats;
  const stRow = st && st.games > 0
    ? `<div><b>${st.games}</b> и · <b style="color:#15803d">${st.wins}В</b>-${st.draws}Н-<b style="color:#b91c1c">${st.losses}П</b> · <b>${st.ppg}</b> о/и</div>
       <div class="muted" style="font-size:11px">Мячи ${st.gf}:${st.ga} · Сух: ${st.cleanSheets || 0} · Победы: ${st.winRate}%</div>`
    : `<div class="muted">${w.role === 'head' ? 'Матчей в сезоне пока нет' : __cliCtx.e(w.roleTitle || 'Штаб')}</div>${al && al.games > 0 ? `<div class="muted" style="font-size:11px">Всего: ${al.games} и (${al.wins}В-${al.draws}Н-${al.losses}П)</div>` : ''}`;
  const standTag = w.leagueStanding
    ? `<span class="tag sm" style="background:#eff6ff;color:#1e40af;border-color:#bfdbfe;margin-top:3px">${w.leagueStanding.pos}-е место (${w.leagueStanding.pts} очк.)</span>`
    : '';
  return `<div class="small" style="line-height:1.35">${stRow}${standTag ? `<div>${standTag}</div>` : ''}</div>`;
}
function openCoachDetailsModal(coachId: any) {
  if (!coachId || String(coachId).startsWith('none_')) return;
  __cliCtx.modal('<div class="muted" style="padding:18px 8px;text-align:center">⏳ Загрузка досье и статистики тренера…</div>', async (mEl: any, close: any) => {
    const card = mEl.firstElementChild;
    if (card) card.style.maxWidth = '780px';
    try {
      const data = await __cliCtx.api('/coach-profile/' + encodeURIComponent(coachId) + '/stats');
      if (!mEl.isConnected) return;
      const c = data.coach || {};
      const t = data.totals || {};
      const allT = data.allTimeTotals || {};
      const ls = data.leagueStanding || null;
      const byComp = Array.isArray(data.byComp) ? data.byComp : [];
      const matches = Array.isArray(data.recentMatches) ? data.recentMatches : [];

      const mkStatBox = (lbl: any, val: any, sub: any = '', hi: any = false) => `
        <div style="background:${hi ? '#f0fdf4' : '#f8fafc'};border:1px solid ${hi ? '#86efac' : '#e2e8f0'};border-radius:8px;padding:9px 10px;text-align:center">
          <div style="font-size:18px;font-weight:800;color:${hi ? '#15803d' : '#0f172a'};line-height:1.2">${val}</div>
          <div style="font-size:11px;color:#64748b;margin-top:3px;font-weight:600">${__cliCtx.e(lbl)}</div>
          ${sub ? `<div style="font-size:10.5px;color:#94a3b8;margin-top:1px">${__cliCtx.e(sub)}</div>` : ''}
        </div>`;

      const kpiHtml = [
        mkStatBox('Матчи', t.games || 0, allT.games > t.games ? `всего: ${allT.games}` : ''),
        mkStatBox('Победы', t.wins || 0, t.games > 0 ? `${t.winRate || 0}% игр` : '', (t.wins || 0) > 0),
        mkStatBox('Ничьи / Пораж.', `${t.draws || 0} / ${t.losses || 0}`),
        mkStatBox('Очки за игру', t.games > 0 ? Number(t.ppg || 0).toFixed(2) : '—', `${t.points || 0} очк.`, (t.ppg || 0) >= 1.7),
        mkStatBox('Мячи (З : П)', `${t.gf || 0} : ${t.ga || 0}`, `разн. ${t.gd > 0 ? '+' + t.gd : (t.gd || 0)}`),
        mkStatBox('Сухие матчи', t.cleanSheets || 0, t.games > 0 ? `${Math.round(((t.cleanSheets || 0) / t.games) * 100)}% игр` : '')
      ].join('');

      const compTableHtml = byComp.length ? `
        <div style="margin-top:16px">
          <h4 style="margin:0 0 8px;font-size:13.5px;color:#0f172a">🏆 По турнирам (${__cliCtx.e(data.season || '')})</h4>
          <div class="wrap">
            <table style="font-size:12.5px">
              <thead>
                <tr>
                  <th class="l">Турнир</th>
                  <th>И</th>
                  <th>В</th>
                  <th>Н</th>
                  <th>П</th>
                  <th>Мячи</th>
                  <th>Сух.</th>
                  <th>Очки</th>
                  <th>О/и</th>
                </tr>
              </thead>
              <tbody>
                ${byComp.map((x: any) => `<tr>
                  <td class="l"><b>${__cliCtx.e(x.compName)}</b></td>
                  <td>${x.games}</td>
                  <td style="color:#15803d;font-weight:700">${x.wins}</td>
                  <td>${x.draws}</td>
                  <td style="color:#b91c1c">${x.losses}</td>
                  <td>${x.gf}:${x.ga}</td>
                  <td>${x.cleanSheets}</td>
                  <td><b>${x.points}</b></td>
                  <td>${Number(x.ppg || 0).toFixed(2)}</td>
                </tr>`).join('')}
              </tbody>
            </table>
          </div>
        </div>` : '';

      const matchesTableHtml = matches.length ? `
        <div style="margin-top:16px">
          <h4 style="margin:0 0 8px;font-size:13.5px;color:#0f172a">📋 Матчи в сезоне ${__cliCtx.e(data.season || '')} (${matches.length})</h4>
          <div class="wrap" style="max-height:270px;overflow:auto;border:1px solid var(--line);border-radius:8px">
            <table style="font-size:12px">
              <thead>
                <tr>
                  <th class="l">Дата / Турнир</th>
                  <th class="l">Матч</th>
                  <th>Исход</th>
                </tr>
              </thead>
              <tbody>
                ${matches.map((m: any) => {
                  const badge = m.result === 'W'
                    ? '<span class="tag sm" style="background:#dcfce7;color:#15803d;font-weight:700">Победа</span>'
                    : (m.result === 'D'
                      ? '<span class="tag sm" style="background:#fef3c7;color:#92400e;font-weight:700">Ничья</span>'
                      : '<span class="tag sm" style="background:#fee2e2;color:#b91c1c;font-weight:700">Поражение</span>');
                  return `<tr>
                    <td class="l" style="white-space:nowrap">
                      <div style="font-weight:600">${__cliCtx.e(m.date || '—')}</div>
                      <div class="muted" style="font-size:11px">${__cliCtx.e(m.compName)}${m.label ? ` · ${__cliCtx.e(m.label)}` : ''}</div>
                    </td>
                    <td class="l" style="white-space:normal;min-width:210px">
                      <a href="#/match/${__cliCtx.e(m.fid)}" data-cm-link style="color:inherit;text-decoration:none;display:inline-flex;align-items:center;gap:5px;flex-wrap:wrap">
                        <span style="${m.side === 'home' ? 'font-weight:700' : ''}">${__cliCtx.e(m.homeName)}</span>
                        <span class="tag sm" style="background:#f8fafc;font-weight:800">${m.hg}:${m.ag}</span>
                        <span style="${m.side === 'away' ? 'font-weight:700' : ''}">${__cliCtx.e(m.awayName)}</span>
                      </a>
                    </td>
                    <td>${badge}</td>
                  </tr>`;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>` : `<div class="empty" style="margin-top:14px">В текущем сезоне (${__cliCtx.e(data.season || '')}) у специалиста пока нет проведённых официальных матчей.${allT.games > 0 ? ` Всего за прошлые сезоны: <b>${allT.games}</b> матчей (${allT.wins}В-${allT.draws}Н-${allT.losses}П).` : ''}</div>`;

      const admirers = Array.isArray(data.admirers) ? data.admirers : [];
      const admirersHtml = admirers.length ? `
        <div style="margin-top:16px;padding:11px 13px;border-radius:10px;background:#f8fafc;border:1px solid #e2e8f0">
          <div style="font-size:12.5px;font-weight:700;color:#0f172a;margin-bottom:8px">⭐ Любимчики тренера (${admirers.length}/2)</div>
          <div class="row" style="gap:6px;flex-wrap:wrap">
            ${admirers.map((a: any) => `
              <button type="button" data-player-stats="${__cliCtx.e(a.id)}" data-cm-link class="tag sm" style="cursor:pointer;background:${a.isCurrentClub ? '#f0fdf4' : '#ffffff'};border-color:${a.isCurrentClub ? '#86efac' : '#cbd5e1'};color:#0f172a;padding:4px 8px;display:inline-flex;align-items:center;gap:5px">
                <span class="muted" style="font-weight:700">${__cliCtx.e(a.pos || '')}</span>
                <b>${__cliCtx.e(a.name)}</b>
                <span class="muted">(${__cliCtx.e(a.teamName || 'Св. агент')})</span>
                <span style="color:#15803d;font-weight:700">${Number(a.score || 0)}</span>
              </button>
            `).join('')}
          </div>
        </div>` : '';

      card.innerHTML = `
        <div class="row sp" style="align-items:flex-start;gap:12px;margin-bottom:14px">
          <div>
            <div class="row" style="gap:8px;align-items:center;flex-wrap:wrap">
              <span class="staff-role-badge ${__cliCtx.e(c.role || 'head')}">${__cliCtx.e(c.roleTitle || 'Главный тренер')}</span>
              <h3 style="margin:0;font-size:19px">${__cliCtx.e(c.name || 'Тренер')}</h3>
              ${c.isFreeAgent ? '<span class="tag sm" style="background:#dcfce7;color:#15803d;font-weight:700">🆓 Свободный тренер</span>' : ''}
              ${c.resignedVoluntarily ? '<span class="tag sm" style="background:#fef2f2;color:#991b1b;border-color:#fca5a5;font-weight:700">🚪 Ушёл в отставку сам</span>' : ''}
              ${c.isInterim ? '<span class="tag sm" style="background:#e0f2fe;color:#0369a1;font-weight:700">И.о.</span>' : ''}
              ${c.reputation ? `<span class="tag sm" style="background:#fef3c7;color:#92400e">★ Репутация ${__cliCtx.e(String(c.reputation))}</span>` : ''}
            </div>
            <div class="row" style="gap:8px;align-items:center;flex-wrap:wrap;margin-top:6px;font-size:13px;color:#475569">
              ${c.currentTeamLogo ? `<img class="t-logo sm" src="${c.currentTeamLogo}" alt="" style="width:20px;height:20px">` : ''}
              <b>${__cliCtx.e(c.currentTeamName || 'Свободный тренер')}</b>
              ${c.currentCompName ? `<span class="muted">(${__cliCtx.e(c.currentCompName)})</span>` : ''}
              ${ls ? `<span class="tag sm" style="background:#eff6ff;color:#1e40af;border-color:#bfdbfe">${ls.pos}-е место · ${ls.pts} очк.</span>` : ''}
              <span>·</span>
              <span>${c.age ? `${c.age} лет` : 'Возраст не указан'}</span>
              <span>·</span>
              <span>${__cliCtx.e(c.nationality || 'Россия')}</span>
            </div>
            ${__cliCtx.S.me?.role === 'admin' && (c.styleTitle || c.favoriteFormation || c.temperament) ? `
            <div class="row" style="gap:6px;flex-wrap:wrap;margin-top:6px">
              ${c.styleTitle ? `<span class="tag sm" style="background:#f1f5f9">Стиль: ${__cliCtx.e(c.styleTitle)}</span>` : ''}
              ${c.favoriteFormation ? `<span class="tag sm" style="background:#e0f2fe;color:#0369a1">Схема: ${__cliCtx.e(c.favoriteFormation)}</span>` : ''}
              ${c.temperament ? `<span class="tag sm">${__cliCtx.e(c.temperament)}</span>` : ''}
            </div>` : ''}
          </div>
          <button type="button" class="btn alt sm" id="cm_close_top">✕</button>
        </div>

        ${((__cliCtx.S.me?.role === 'admin' && (c.specialty || c.bio)) || (c.isFreeAgent && c.dismissedAt) || (c.pressure && c.pressure.shameScore >= 45)) ? `
        <div style="margin-bottom:12px;padding:10px 12px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;font-size:12.5px;line-height:1.45;color:#334155">
          ${__cliCtx.S.me?.role === 'admin' && c.specialty ? `<div><b>Специализация:</b> ${__cliCtx.e(c.specialty)}</div>` : ''}
          ${__cliCtx.S.me?.role === 'admin' && c.bio ? `<div style="margin-top:3px">${__cliCtx.e(c.bio)}</div>` : ''}
          ${c.isFreeAgent && c.dismissedAt ? `<div style="margin-top:4px;color:${c.resignedVoluntarily ? '#991b1b' : '#92400e'}"><b>${c.resignedVoluntarily ? 'Добровольная отставка' : 'Отставка'}:</b> ${__cliCtx.e(c.dismissedAt)}${c.dismissedReason ? ` — ${__cliCtx.e(c.dismissedReason)}` : ''}</div>` : ''}
          ${c.pressure && c.pressure.shameScore >= 45 && !c.isFreeAgent ? `<div style="margin-top:4px;color:${c.pressure.status === 'brink' ? '#991b1b' : '#92400e'}"><b>Давление отставки:</b> ${Number(c.pressure.shameScore)}/100${c.pressure.lossStreak >= 2 ? ` · серия поражений: ${c.pressure.lossStreak}` : ''}</div>` : ''}
        </div>` : ''}

        <div style="margin-bottom:6px;font-size:12.5px;font-weight:700;color:#475569;text-transform:uppercase;letter-spacing:.03em">
          Тренерская статистика · Сезон ${__cliCtx.e(data.season || '')}
        </div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(108px,1fr));gap:8px">
          ${kpiHtml}
        </div>

        ${admirersHtml}
        ${compTableHtml}
        ${matchesTableHtml}

        <div class="row" style="margin-top:16px;justify-content:flex-end">
          <button type="button" class="btn" id="cm_close_btn">Закрыть</button>
        </div>
      `;

      mEl.querySelector('#cm_close_top')?.addEventListener('click', close);
      mEl.querySelector('#cm_close_btn')?.addEventListener('click', close);
      mEl.querySelectorAll('[data-cm-link]').forEach((a: any) => a.addEventListener('click', close));
    } catch (err: any) {
      if (!mEl.isConnected) return;
      card.innerHTML = `
        <div class="warn">${__cliCtx.e(err.message || 'Не удалось загрузить статистику тренера')}</div>
        <div class="row" style="margin-top:12px;justify-content:flex-end">
          <button type="button" class="btn alt" id="cm_err_close">Закрыть</button>
        </div>`;
      mEl.querySelector('#cm_err_close')?.addEventListener('click', close);
    }
  });
}
document.addEventListener('click', (ev: any) => {
  const trg = ev.target.closest('[data-coach-stats]');
  if (!trg) return;
  ev.preventDefault();
  const cid = trg.getAttribute('data-coach-stats');
  if (cid) openCoachDetailsModal(cid);
});
function openDirectorDetailsModal(directorKey: any) {
  if (!directorKey) return;
  __cliCtx.modal('<div class="muted" style="padding:18px 8px;text-align:center">⏳ Загрузка статистики генерального директора…</div>', async (mEl: any, close: any) => {
    const card = mEl.firstElementChild;
    if (card) card.style.maxWidth = '820px';
    try {
      const data = await __cliCtx.api('/director/' + encodeURIComponent(directorKey) + '/stats');
      if (!mEl.isConnected) return;
      const d = data.director || {};
      const t = data.totals || {};
      const allT = data.allTimeTotals || {};
      const mg = data.management || {};
      const ls = data.leagueStanding || null;
      const favs = Array.isArray(data.favoritePlayers) ? data.favoritePlayers : [];
      const admirers = Array.isArray(data.admirers) ? data.admirers : [];
      const byComp = Array.isArray(data.byComp) ? data.byComp : [];
      const matches = Array.isArray(data.recentMatches) ? data.recentMatches : [];
      const maxFav = Number(data.maxFavorites || 2);

      const mkStatBox = (lbl: any, val: any, sub: any = '', hi: any = false) => `
        <div style="background:${hi ? '#f0fdf4' : '#f8fafc'};border:1px solid ${hi ? '#86efac' : '#e2e8f0'};border-radius:8px;padding:9px 10px;text-align:center">
          <div style="font-size:18px;font-weight:800;color:${hi ? '#15803d' : '#0f172a'};line-height:1.2">${val}</div>
          <div style="font-size:11px;color:#64748b;margin-top:3px;font-weight:600">${__cliCtx.e(lbl)}</div>
          ${sub ? `<div style="font-size:10.5px;color:#94a3b8;margin-top:1px">${__cliCtx.e(sub)}</div>` : ''}
        </div>`;

      const kpiHtml = [
        mkStatBox('Матчи', t.games || 0, allT.games > t.games ? `всего: ${allT.games}` : ''),
        mkStatBox('Победы', t.wins || 0, t.games > 0 ? `${t.winRate || 0}% игр` : '', (t.wins || 0) > 0),
        mkStatBox('Ничьи / Пораж.', `${t.draws || 0} / ${t.losses || 0}`),
        mkStatBox('Очки за игру', t.games > 0 ? Number(t.ppg || 0).toFixed(2) : '—', `${t.points || 0} очк.`, (t.ppg || 0) >= 1.7),
        mkStatBox('Мячи (З : П)', `${t.gf || 0} : ${t.ga || 0}`, `разн. ${t.gd > 0 ? '+' + t.gd : (t.gd || 0)}`),
        mkStatBox('Сухие матчи', t.cleanSheets || 0, t.games > 0 ? `${Math.round(((t.cleanSheets || 0) / t.games) * 100)}% игр` : ''),
        mkStatBox('Трансферы', mg.transfersTotal || 0, `+${mg.transfersIn || 0} прих. / -${mg.transfersOut || 0} ух.`),
        mkStatBox('За гендира', data.admirersTotal || 0, 'игроков с дов. ≥60', (data.admirersTotal || 0) > 0)
      ].join('');

      const favsHtml = `
        <div style="margin-top:16px;padding:12px 14px;border-radius:10px;background:linear-gradient(180deg,#fffdf7,#ffffff);border:1px solid #fde68a">
          <div style="font-size:12.5px;font-weight:700;color:#92400e;margin-bottom:8px">⭐ Любимчики гендиректора (${favs.length}/${maxFav})</div>
          ${favs.length ? `
            <div class="row" style="gap:8px;flex-wrap:wrap">
              ${favs.map((f: any) => `
                <div style="background:#fef3c7;border:1px solid #fcd34d;border-radius:8px;padding:6px 10px;display:inline-flex;align-items:center;gap:6px;flex-wrap:wrap;font-size:12.5px">
                  <span class="muted" style="font-weight:700">${__cliCtx.e(f.pos || '')}</span>
                  <button type="button" data-player-stats="${__cliCtx.e(f.id)}" data-dm-link style="background:none;border:0;padding:0;margin:0;cursor:pointer;font:inherit;font-weight:800;color:#92400e;text-decoration:underline;text-decoration-style:dotted;text-underline-offset:2px">${__cliCtx.e(f.name)}</button>
                  ${f.teamName ? `<span class="muted" style="font-size:11.5px">(${__cliCtx.e(f.teamName)})</span>` : ''}
                  ${f.isUnlocked
                    ? `<span style="color:#15803d;font-weight:700;font-size:11px">· ✅ можно сменить</span>`
                    : (f.unlockDateRu ? `<span class="muted" style="font-size:11px">· 🔒 до ${__cliCtx.e(f.unlockDateRu)}</span>` : '')}
                  ${Number(f.benchStreak || 0) >= 3 ? `<span style="color:#b91c1c;font-weight:700;font-size:11px">· ⚠ ${f.benchStreak} м. на скамейке</span>` : ''}
                </div>
              `).join('')}
            </div>
          ` : `<div class="muted small">Любимчики клуба пока не выбраны.</div>`}
        </div>`;

      const admirersHtml = `
        <div style="margin-top:12px;padding:11px 13px;border-radius:10px;background:#f8fafc;border:1px solid #e2e8f0">
          <div style="font-size:12.5px;font-weight:700;color:#0f172a;margin-bottom:8px">🤝 Игроки, для которых это любимый гендиректор (${data.admirersTotal || 0})</div>
          ${admirers.length ? `
            <div class="row" style="gap:6px;flex-wrap:wrap">
              ${admirers.map((a: any) => `
                <button type="button" data-player-stats="${__cliCtx.e(a.id)}" data-dm-link class="tag sm" style="cursor:pointer;background:${a.isCurrentClub ? '#f0fdf4' : '#ffffff'};border-color:${a.isCurrentClub ? '#86efac' : '#cbd5e1'};color:#0f172a;padding:4px 8px;display:inline-flex;align-items:center;gap:5px">
                  <span class="muted" style="font-weight:700">${__cliCtx.e(a.pos || '')}</span>
                  <b>${__cliCtx.e(a.name)}</b>
                  <span class="muted">(${__cliCtx.e(a.teamName || 'Св. агент')})</span>
                  <span style="color:#15803d;font-weight:700">${Number(a.score || 0)}</span>
                </button>
              `).join('')}
            </div>
          ` : `<div class="muted small">Пока ни у одного футболиста доверие не достигло отметки 60/100.</div>`}
        </div>`;

      const compTableHtml = byComp.length ? `
        <div style="margin-top:16px">
          <h4 style="margin:0 0 8px;font-size:13.5px;color:#0f172a">🏆 По турнирам (${__cliCtx.e(data.season || '')})</h4>
          <div class="wrap">
            <table style="font-size:12.5px">
              <thead>
                <tr>
                  <th class="l">Турнир</th>
                  <th>И</th>
                  <th>В</th>
                  <th>Н</th>
                  <th>П</th>
                  <th>Мячи</th>
                  <th>Сух.</th>
                  <th>Очки</th>
                  <th>О/и</th>
                </tr>
              </thead>
              <tbody>
                ${byComp.map((x: any) => `<tr>
                  <td class="l"><b>${__cliCtx.e(x.compName)}</b></td>
                  <td>${x.games}</td>
                  <td style="color:#15803d;font-weight:700">${x.wins}</td>
                  <td>${x.draws}</td>
                  <td style="color:#b91c1c">${x.losses}</td>
                  <td>${x.gf}:${x.ga}</td>
                  <td>${x.cleanSheets}</td>
                  <td><b>${x.points}</b></td>
                  <td>${Number(x.ppg || 0).toFixed(2)}</td>
                </tr>`).join('')}
              </tbody>
            </table>
          </div>
        </div>` : '';

      const matchesTableHtml = matches.length ? `
        <div style="margin-top:16px">
          <h4 style="margin:0 0 8px;font-size:13.5px;color:#0f172a">📋 Последние матчи при гендиректоре (${matches.length})</h4>
          <div class="wrap" style="max-height:260px;overflow:auto;border:1px solid var(--line);border-radius:8px">
            <table style="font-size:12px">
              <thead>
                <tr>
                  <th class="l">Дата / Турнир</th>
                  <th class="l">Матч</th>
                  <th>Исход</th>
                </tr>
              </thead>
              <tbody>
                ${matches.map((m: any) => {
                  const badge = m.result === 'W'
                    ? '<span class="tag sm" style="background:#dcfce7;color:#15803d;font-weight:700">Победа</span>'
                    : (m.result === 'D'
                      ? '<span class="tag sm" style="background:#fef3c7;color:#92400e;font-weight:700">Ничья</span>'
                      : '<span class="tag sm" style="background:#fee2e2;color:#b91c1c;font-weight:700">Поражение</span>');
                  return `<tr>
                    <td class="l" style="white-space:nowrap">
                      <div style="font-weight:600">${__cliCtx.e(m.date || '—')}</div>
                      <div class="muted" style="font-size:11px">${__cliCtx.e(m.compName)}${m.label ? ` · ${__cliCtx.e(m.label)}` : ''}</div>
                    </td>
                    <td class="l" style="white-space:normal;min-width:210px">
                      <a href="#/match/${__cliCtx.e(m.fid)}" data-dm-link style="color:inherit;text-decoration:none;display:inline-flex;align-items:center;gap:5px;flex-wrap:wrap">
                        <span style="${m.side === 'home' ? 'font-weight:700' : ''}">${__cliCtx.e(m.homeName)}</span>
                        <span class="tag sm" style="background:#f8fafc;font-weight:800">${m.hg}:${m.ag}</span>
                        <span style="${m.side === 'away' ? 'font-weight:700' : ''}">${__cliCtx.e(m.awayName)}</span>
                      </a>
                    </td>
                    <td>${badge}</td>
                  </tr>`;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>` : `<div class="empty" style="margin-top:14px">В текущем сезоне (${__cliCtx.e(data.season || '')}) матчей при этом гендиректоре пока нет.${allT.games > 0 ? ` Всего за карьеру: <b>${allT.games}</b> матчей (${allT.wins}В-${allT.draws}Н-${allT.losses}П).` : ''}</div>`;

      const initialLetter = String(d.displayName || 'Г').trim().charAt(0).toUpperCase() || 'Г';
      const avatarHtml = d.photoUrl
        ? `<img src="${__cliCtx.e(d.photoUrl)}" alt="" style="width:48px;height:48px;border-radius:50%;object-fit:cover;border:2px solid #bfdbfe">`
        : `<div style="width:48px;height:48px;border-radius:50%;background:#eff6ff;border:2px solid #bfdbfe;color:#1e40af;display:flex;align-items:center;justify-content:center;font-size:20px;font-weight:800">${__cliCtx.e(initialLetter)}</div>`;

      const me = __cliCtx.S?.me || {};
      const editTeamId = d.currentTeamId || (Array.isArray(d.managedTeams) && d.managedTeams[0]?.id) || '';
      const canEditName = Boolean(
        d.isHuman &&
        editTeamId &&
        (me.role === 'admin' || (me.role === 'club' && (me.teamId === editTeamId || (Array.isArray(d.managedTeams) && d.managedTeams.some((mt: any) => mt.id === me.teamId)))))
      );
      const tgDefName = String(d.telegramDefaultName || '').trim();

      card.innerHTML = `
        <div class="row sp" style="align-items:flex-start;gap:12px;margin-bottom:14px">
          <div class="row" style="gap:12px;align-items:center;flex:1">
            ${avatarHtml}
            <div style="flex:1;min-width:0">
              <div class="row" style="gap:8px;align-items:center;flex-wrap:wrap">
                <span class="tag sm" style="background:#eff6ff;color:#1e40af;border-color:#bfdbfe;font-weight:700">👔 Гендиректор</span>
                <h3 id="dm_dir_name" style="margin:0;font-size:19px">${__cliCtx.e(d.displayName || 'Гендиректор')}</h3>
                ${d.telegramUsername ? `<span class="tag sm" style="background:#f1f5f9;color:#334155">@${__cliCtx.e(String(d.telegramUsername).replace(/^@/, ''))}</span>` : ''}
                ${canEditName ? `<button type="button" class="btn alt sm" id="dm_edit_name_btn" style="padding:2px 8px;min-height:0;font-size:11.5px" title="Изменить имя генерального директора">✏️ Изменить имя</button>` : ''}
                ${!d.isHuman ? `<span class="tag sm" style="background:#f8fafc;color:#64748b">ИИ-управление</span>` : ''}
              </div>
              ${canEditName ? `
                <div id="dm_edit_name_row" style="display:none;margin-top:8px;gap:6px;align-items:center;flex-wrap:wrap">
                  <input id="dm_edit_name_inp" maxlength="60" value="${__cliCtx.e(d.displayName || '')}" placeholder="Имя / никнейм" style="max-width:230px;padding:5px 9px;font-size:13px">
                  <button type="button" class="btn sm" id="dm_edit_name_save">Сохранить</button>
                  ${tgDefName && tgDefName !== d.displayName ? `<button type="button" class="btn alt sm" id="dm_edit_name_tg" title="Вернуть имя из Telegram: ${__cliCtx.e(tgDefName)}">✈️ Из Telegram</button>` : ''}
                  <button type="button" class="btn alt sm" id="dm_edit_name_cancel">Отмена</button>
                </div>` : ''}
              <div class="row" style="gap:8px;align-items:center;flex-wrap:wrap;margin-top:6px;font-size:13px;color:#475569">
                ${d.currentTeamLogo ? `<img class="t-logo sm" src="${d.currentTeamLogo}" alt="" style="width:20px;height:20px">` : ''}
                ${d.currentTeamId
                  ? `<a href="#/team/${__cliCtx.e(d.currentTeamId)}" data-dm-link style="font-weight:700;color:#0f172a;text-decoration:none">${__cliCtx.e(d.currentTeamName || 'Клуб')}</a>`
                  : `<b>${__cliCtx.e(d.currentTeamName || 'Без активного клуба')}</b>`}
                ${d.currentCompName ? `<span class="muted">(${__cliCtx.e(d.currentCompName)})</span>` : ''}
                ${ls ? `<span class="tag sm" style="background:#eff6ff;color:#1e40af;border-color:#bfdbfe">${ls.pos}-е место · ${ls.pts} очк.</span>` : ''}
                ${d.fanPoints != null ? `<span class="tag sm" style="background:#fff7ed;color:#c2410c;border-color:#fed7aa">🔥 Народный рейтинг ${d.fanPoints}</span>` : ''}
                ${d.clubReputation != null ? `<span class="tag sm" style="background:#fef3c7;color:#92400e">⭐ Репутация ${d.clubReputation}</span>` : ''}
              </div>
              ${Array.isArray(d.managedTeams) && d.managedTeams.length > 1 ? `
                <div class="muted small" style="margin-top:4px">Клубы: ${d.managedTeams.map((mt: any) => `<a href="#/team/${__cliCtx.e(mt.id)}" data-dm-link style="color:#1d4ed8">${__cliCtx.e(mt.name)}</a>`).join(', ')}</div>
              ` : ''}
            </div>
          </div>
          <button type="button" class="btn alt sm" id="dm_close_top">✕</button>
        </div>

        <div style="margin-bottom:6px;font-size:12.5px;font-weight:700;color:#475569;text-transform:uppercase;letter-spacing:.03em">
          Результаты и управление · Сезон ${__cliCtx.e(data.season || '')}
        </div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(105px,1fr));gap:8px">
          ${kpiHtml}
        </div>

        ${favsHtml}
        ${data.dramaSummary ? `
          <div style="margin-top:12px;padding:10px 13px;border-radius:10px;background:#f8fafc;border:1px solid #e2e8f0">
            <div class="row" style="gap:8px;flex-wrap:wrap;align-items:center">
              <span style="font-size:12px;font-weight:700;color:#475569;text-transform:uppercase;letter-spacing:.03em">Климат и отношения</span>
              ${data.dramaSummary.coachTrust != null ? `<span class="tag sm" style="background:${data.dramaSummary.coachTrust < 40 ? '#fef2f2' : '#eff6ff'};color:${data.dramaSummary.coachTrust < 40 ? '#991b1b' : '#1e40af'};border-color:${data.dramaSummary.coachTrust < 40 ? '#fca5a5' : '#bfdbfe'};font-weight:700">Доверие с тренером${data.dramaSummary.coachName ? ` (${__cliCtx.e(data.dramaSummary.coachName)})` : ''}: ${data.dramaSummary.coachTrust}/100</span>` : ''}
              <span class="tag sm" style="background:${data.dramaSummary.activeConflictsCount ? '#fef2f2' : '#f0fdf4'};color:${data.dramaSummary.activeConflictsCount ? '#991b1b' : '#15803d'};border-color:${data.dramaSummary.activeConflictsCount ? '#fca5a5' : '#86efac'}">Конфликты: ${data.dramaSummary.activeConflictsCount || 0}</span>
              ${data.dramaSummary.coachResignationsCount ? `<span class="tag sm" style="background:#fffbeb;color:#92400e;border-color:#fcd34d">Отставок тренеров: ${data.dramaSummary.coachResignationsCount}</span>` : ''}
            </div>
          </div>` : ''}
        ${admirersHtml}
        ${compTableHtml}
        ${matchesTableHtml}

        <div class="row" style="margin-top:16px;justify-content:flex-end">
          <button type="button" class="btn" id="dm_close_btn">Закрыть</button>
        </div>
      `;

      const editBtn = mEl.querySelector('#dm_edit_name_btn');
      const editRow = mEl.querySelector('#dm_edit_name_row');
      const editInp = mEl.querySelector('#dm_edit_name_inp');
      if (editBtn && editRow) {
        editBtn.addEventListener('click', () => {
          const opening = editRow.style.display === 'none';
          editRow.style.display = opening ? 'flex' : 'none';
          if (opening && editInp) {
            editInp.focus();
            editInp.select?.();
          }
        });
      }
      mEl.querySelector('#dm_edit_name_cancel')?.addEventListener('click', () => {
        if (editRow) editRow.style.display = 'none';
      });
      const saveDirectorName = async (payload: any) => {
        const res = await __cliCtx.act(() => __cliCtx.api('/club/director-name', payload));
        if (!res) return;
        __cliCtx.toast(res.message || 'Имя гендиректора обновлено');
        close();
        const appEl = document.querySelector('#app');
        if (appEl && location.hash.startsWith('#/club')) __cliCtx.pgClub(appEl);
        openDirectorDetailsModal(res.director?.directorKey || directorKey);
      };
      mEl.querySelector('#dm_edit_name_save')?.addEventListener('click', () => {
        const v = String(editInp?.value || '').trim();
        if (v.length < 2) return __cliCtx.toast('Введите имя (минимум 2 символа)', true);
        saveDirectorName({ displayName: v, teamId: editTeamId });
      });
      mEl.querySelector('#dm_edit_name_tg')?.addEventListener('click', () => {
        saveDirectorName({ resetToTelegram: true, teamId: editTeamId });
      });

      mEl.querySelector('#dm_close_top')?.addEventListener('click', close);
      mEl.querySelector('#dm_close_btn')?.addEventListener('click', close);
      mEl.querySelectorAll('[data-dm-link]').forEach((a: any) => a.addEventListener('click', close));
    } catch (err: any) {
      if (!mEl.isConnected) return;
      card.innerHTML = `
        <div class="warn">${__cliCtx.e(err.message || 'Не удалось загрузить статистику гендиректора')}</div>
        <div class="row" style="margin-top:12px;justify-content:flex-end">
          <button type="button" class="btn alt" id="dm_err_close">Закрыть</button>
        </div>`;
      mEl.querySelector('#dm_err_close')?.addEventListener('click', close);
    }
  });
}
document.addEventListener('click', (ev: any) => {
  const trg = ev.target.closest('[data-director-stats]');
  if (!trg) return;
  ev.preventDefault();
  const dKey = trg.getAttribute('data-director-stats');
  if (dKey) openDirectorDetailsModal(dKey);
});
function confirmModal({ title = 'Подтверждение', msg, okText = 'Да, продолжить', okStyle = '', onOk }: any) {
  const m = __cliCtx.modal(`
    <div style="max-width:440px;padding:4px">
      <h3 style="margin:0 0 10px;display:flex;align-items:center;gap:8px;font-size:16px">
        <span>⚠️</span>
        <span>${__cliCtx.e(title)}</span>
      </h3>
      <p style="font-size:14px;line-height:1.55;color:#334155;margin:0 0 18px">
        ${__cliCtx.e(msg)}
      </p>
      <div class="row" style="gap:10px;justify-content:flex-end">
        <button class="btn alt" id="modal_cancel_btn">Отмена</button>
        <button class="btn" id="modal_ok_btn" style="${okStyle || 'background:#dc2626;color:#fff;font-weight:700'}">${__cliCtx.e(okText)}</button>
      </div>
    </div>
  `, (mEl: any) => {
    mEl.querySelector('#modal_cancel_btn').onclick = () => mEl.remove();
    mEl.querySelector('#modal_ok_btn').onclick = async (ev: any) => {
      ev.target.disabled = true;
      try {
        await onOk();
        mEl.remove();
      } catch (err: any) {
        __cliCtx.toast(err.message || 'Ошибка', true);
        ev.target.disabled = false;
      }
    };
  });
  return m;
}
const fmtD = (d: any) => {
  try {
    return new Date(d + 'T12:00:00').toLocaleDateString('ru-RU', { weekday: 'short', day: 'numeric', month: 'short' });
  } catch {
    return d;
  }
};
const fmtRuDate = (d: any) => {
  const s = String(d || '').trim();
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return `${m[3]}.${m[2]}.${m[1]}`;
  return s;
};
const getGameDate = () => {
  const gd = String(__cliCtx.S.st?.gameDate || '').slice(0, 10);
  if (/^\d{4}-\d{2}-\d{2}$/.test(gd)) return gd;
  const sm = String(__cliCtx.S.st?.season || '').match(/^(\d{4})/);
  if (sm) return `${sm[1]}-07-18`;
  return new Date().toISOString().slice(0, 10);
};
const defaultLoanUntil = (typeVal: any = 'loan') => {
  const base = getGameDate();
  const yr = +base.slice(0, 4);
  const mo = +base.slice(5, 7);
  const seasonStr = String(__cliCtx.S.st?.season || '');
  const sm = seasonStr.match(/^(\d{4})/);
  const startYr = sm ? +sm[1] : (mo >= 6 ? yr : yr - 1);
  const endYr = startYr + 1;
  const tt = String(typeVal || '').toLowerCase();
  if (tt === 'loan_2') return `${endYr + 1}-06-30`;
  if (tt === 'loan_1.5') {
    if (base >= `${endYr}-05-15`) return `${endYr + 1}-12-31`;
    return mo >= 6 ? `${endYr}-12-31` : `${endYr + 1}-06-30`;
  }
  if (tt === 'loan_0.5') {
    if (mo >= 6 && mo <= 11) return `${startYr}-12-31`;
    if (base >= `${endYr}-05-15`) return `${endYr}-12-31`;
    return mo === 12 ? `${yr + 1}-06-30` : `${endYr}-06-30`;
  }
  if (base >= `${endYr}-05-15`) return `${endYr + 1}-06-30`;
  return `${endYr}-06-30`;
};
const openAdminLoanModal = (p: any, onSaved: any) => {
  if (!p || __cliCtx.S.me?.role !== 'admin') return;
  const gd = getGameDate();
  const isCurrentlyLoaned = !!(p.loanFrom || p.loanUntil || (p.loanTerm && /аренд/i.test(p.loanTerm)));
  const teamsList = (__cliCtx.S.st?.teams || []).map((t: any) => `<option value="${__cliCtx.e(t.name)}">`).join('');
  const d05 = defaultLoanUntil('loan_0.5');
  const d1 = defaultLoanUntil('loan_1');
  const d15 = defaultLoanUntil('loan_1.5');
  const d2 = defaultLoanUntil('loan_2');
  __cliCtx.modal(`<h3>🔄 Срок и условия аренды</h3>
    <div style="margin-bottom:10px;padding:8px 12px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px">
      <div style="font-weight:700;font-size:15px">${__cliCtx.e(p.name)} <span class="tag sm">${__cliCtx.e(p.pos || 'ЦП')}</span></div>
      <div class="small muted" style="margin-top:3px">🎮 Игровое время: <b>${__cliCtx.e(fmtRuDate(gd))}</b>${__cliCtx.S.st?.season ? ` · Сезон ${__cliCtx.e(__cliCtx.S.st.season)}` : ''}</div>
    </div>
    <label style="display:flex;align-items:center;gap:8px;cursor:pointer;font-weight:600;margin-bottom:10px">
      <input type="checkbox" id="ml_isLoan" ${isCurrentlyLoaned ? 'checked' : ''} style="width:auto">
      <span>Игрок находится в аренде</span>
    </label>
    <div class="row" style="gap:10px;flex-wrap:wrap">
      <div style="flex:1.3;min-width:170px">
        <label style="font-weight:600;color:#0369a1">В аренде из клуба</label>
        <input id="ml_from" list="ml_teams_dl" value="${__cliCtx.e(p.loanFrom || '')}" placeholder="Например: Зенит или Реал Мадрид">
        <datalist id="ml_teams_dl">${teamsList}</datalist>
      </div>
      <div style="flex:1;min-width:155px">
        <label style="font-weight:600;color:#0369a1">Аренда до даты</label>
        <input type="date" id="ml_until" value="${__cliCtx.e(p.loanUntil || (isCurrentlyLoaned ? '' : d1))}">
      </div>
    </div>
    <div class="row" style="gap:6px;margin-top:8px;flex-wrap:wrap;align-items:center">
      <span class="small muted" style="font-weight:600">По игровому времени:</span>
      <button type="button" class="btn alt sm" data-ml-preset="${d05}">0.5 года (${fmtRuDate(d05)})</button>
      <button type="button" class="btn alt sm" data-ml-preset="${d1}">1 год / сезон (${fmtRuDate(d1)})</button>
      <button type="button" class="btn alt sm" data-ml-preset="${d15}">1.5 года (${fmtRuDate(d15)})</button>
      <button type="button" class="btn alt sm" data-ml-preset="${d2}">2 года (${fmtRuDate(d2)})</button>
    </div>
    <div style="margin-top:10px">
      <label style="font-weight:600;color:#0369a1">Условия аренды</label>
      <input id="ml_term" value="${__cliCtx.e(p.loanTerm || '')}" placeholder="Например: Аренда с правом выкупа">
    </div>
    <div class="row sp" style="margin-top:14px;flex-wrap:wrap;gap:8px">
      <div class="row" style="gap:8px">
        <button class="btn" id="ml_save">Сохранить</button>
        <button type="button" class="btn alt" id="ml_clear" style="color:#b91c1c;border-color:#fca5a5">Снять аренду</button>
      </div>
      <button type="button" class="btn alt" id="ml_cancel">Отмена</button>
    </div>`, (m: any) => {
    const chk = m.querySelector('#ml_isLoan');
    const inpFrom = m.querySelector('#ml_from');
    const inpUntil = m.querySelector('#ml_until');
    const inpTerm = m.querySelector('#ml_term');
    m.querySelector('#ml_cancel').onclick = () => m.remove();
    m.querySelectorAll('[data-ml-preset]').forEach((btn: any) => {
      btn.onclick = () => {
        if (chk) chk.checked = true;
        if (inpUntil) inpUntil.value = btn.dataset.mlPreset;
      };
    });
    m.querySelector('#ml_clear').onclick = async () => {
      const r = await __cliCtx.act(() => __cliCtx.api('/admin/player', {
        id: p.id,
        clearLoan: true,
        isLoan: false
      }), 'Статус аренды снят');
      if (r) { m.remove(); if (typeof onSaved === 'function') onSaved(r.player); }
    };
    m.querySelector('#ml_save').onclick = async () => {
      const loanFromVal = inpFrom?.value?.trim() || '';
      const loanUntilVal = inpUntil?.value?.trim() || '';
      const loanTermVal = inpTerm?.value?.trim() || '';
      const isLoanVal = !!chk?.checked || !!(loanFromVal || loanUntilVal);
      const r = await __cliCtx.act(() => __cliCtx.api('/admin/player', {
        id: p.id,
        isLoan: isLoanVal,
        clearLoan: !isLoanVal,
        loanFrom: loanFromVal,
        loanUntil: loanUntilVal || null,
        loanTerm: loanTermVal
      }), 'Срок аренды обновлён');
      if (r) { m.remove(); if (typeof onSaved === 'function') onSaved(r.player); }
    };
  });
};
const fmtDayOfWeek = (d: any) => {
  try {
    return new Date(d + 'T12:00:00Z').toLocaleDateString('ru-RU', { weekday: 'short' });
  } catch {
    return '';
  }
};
const addDaysStr = (d: any, n: any) => {
  try {
    const dt = new Date(d + 'T12:00:00Z');
    dt.setUTCDate(dt.getUTCDate() + n);
    return dt.toISOString().slice(0, 10);
  } catch {
    return d;
  }
};
window.openMatchScheduleModal = async function(fixtureOrId: any, onSaved: any) {
  if (__cliCtx.S.me?.role !== 'admin') {
    __cliCtx.toast('Ручная установка даты и времени доступна только администратору');
    return;
  }
  let f = typeof fixtureOrId === 'object' && fixtureOrId ? fixtureOrId : null;
  if (!f && typeof fixtureOrId === 'string') {
    f = (__cliCtx.S.st?.fixtures || []).find((x: any) => x.id === fixtureOrId);
    if (!f) {
      try {
        const m = await __cliCtx.api('/match/' + fixtureOrId);
        f = m?.fixture;
      } catch (err: any) {
        __cliCtx.toast('Матч не найден');
        return;
      }
    }
  }
  if (!f) {
    __cliCtx.toast('Матч не найден');
    return;
  }

  const curGameDate = f.gameDate || f.date || '2026-08-01';
  const curGameTime = f.gameTime || f.time || '14:00';
  const curRealDate = f.realDate || f.date || '2026-11-08';
  const curRealTime = f.realTime || f.time || '19:00';
  const curStadium = f.stadium || '';
  const isNeutral = !!f.neutralField;

  const homeLogo = f.homeLogo || __cliCtx.teamLogo(f.home);
  const awayLogo = f.awayLogo || __cliCtx.teamLogo(f.away);

  const statusText = f.status === 'done' ? `Сыгран (${f.hg}:${f.ag})` : (f.status === 'live' ? 'Идёт сейчас' : 'Запланирован');
  const statusColor = f.status === 'done' ? '#166534' : (f.status === 'live' ? '#dc2626' : '#2563eb');

  const content = `
    <div style="max-width:540px;width:100%">
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;border-bottom:1px solid var(--line);padding-bottom:10px">
        <div>
          <div style="font-size:12px;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:0.5px">
            ${__cliCtx.e(__cliCtx.compName(f.comp))} · ${__cliCtx.e(f.label || 'Матч')}
          </div>
          <h3 style="margin:2px 0 0;font-size:17px;display:flex;align-items:center;gap:8px">
            ${homeLogo ? `<img src="${homeLogo}" alt="" style="width:20px;height:20px;object-fit:contain"/>` : ''}
            <span>${__cliCtx.e(f.homeName || teamName(f.home))}</span>
            <span style="color:var(--muted)">—</span>
            ${awayLogo ? `<img src="${awayLogo}" alt="" style="width:20px;height:20px;object-fit:contain"/>` : ''}
            <span>${__cliCtx.e(f.awayName || teamName(f.away))}</span>
          </h3>
        </div>
        <div style="text-align:right">
          <span style="background:${statusColor}15;color:${statusColor};border:1px solid ${statusColor}40;padding:2px 8px;border-radius:4px;font-size:11.5px;font-weight:700">
            ${statusText}
          </span>
        </div>
      </div>

      <p class="muted small" style="margin:0 0 14px;line-height:1.4">
        🛠️ <b>Администраторское изменение отдельного матча</b>. Вы можете настроить как игровое время футбольного календаря, так и реальное время онлайн-трансляции (по МСК).
      </p>

      <!-- Блок игрового времени -->
      <div style="background:var(--soft);padding:12px 14px;border-radius:8px;border:1px solid var(--line);margin-bottom:12px">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px">
          <h4 style="margin:0;font-size:14px;color:var(--deep);display:flex;align-items:center;gap:6px">
            <span>🎮</span><span>Игровое футбольное время (сезон)</span>
          </h4>
          <span class="small muted" id="gdate_preview">${fmtD(curGameDate)}</span>
        </div>
        <div class="row" style="gap:10px;margin-bottom:8px">
          <div style="flex:1">
            <label class="small" style="display:block;margin-bottom:3px;font-weight:600">Дата игры</label>
            <input id="sched_modal_gd" type="date" value="${curGameDate}" style="width:100%">
          </div>
          <div style="flex:1">
            <label class="small" style="display:block;margin-bottom:3px;font-weight:600">Время начала</label>
            <input id="sched_modal_gt" type="time" value="${curGameTime}" style="width:100%">
          </div>
        </div>
        <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap">
          <span class="small muted" style="font-size:11px">Быстрый выбор:</span>
          ${['12:00', '14:00', '16:30', '17:00', '19:00', '20:30'].map((t: any) => `<button type="button" class="btn alt sm" style="padding:1px 6px;font-size:11px" onclick="document.getElementById('sched_modal_gt').value='${t}'">${t}</button>`).join('')}
        </div>
      </div>

      <!-- Блок реального времени -->
      <div style="background:#fefce8;padding:12px 14px;border-radius:8px;border:1px solid #fde047;margin-bottom:12px">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px">
          <h4 style="margin:0;font-size:14px;color:#854d0e;display:flex;align-items:center;gap:6px">
            <span>⏰</span><span>Реальное время трансляции (МСК)</span>
          </h4>
          <span class="small" style="color:#a16207" id="rdate_preview">${fmtD(curRealDate)}</span>
        </div>
        <div class="row" style="gap:10px;margin-bottom:8px">
          <div style="flex:1">
            <label class="small" style="display:block;margin-bottom:3px;font-weight:600">Дата по МСК</label>
            <input id="sched_modal_rd" type="date" value="${curRealDate}" style="width:100%">
          </div>
          <div style="flex:1">
            <label class="small" style="display:block;margin-bottom:3px;font-weight:600">Время по МСК</label>
            <input id="sched_modal_rt" type="time" value="${curRealTime}" style="width:100%">
          </div>
        </div>
        <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap">
          <span class="small muted" style="font-size:11px;color:#854d0e">Быстрый выбор (МСК):</span>
          ${['01:00', '10:00', '13:00', '16:00', '19:00', '21:00'].map((t: any) => `<button type="button" class="btn alt sm" style="padding:1px 6px;font-size:11px" onclick="document.getElementById('sched_modal_rt').value='${t}'">${t}</button>`).join('')}
        </div>
      </div>

      <div id="sched_modal_conflict" style="display:none;background:#fef2f2;border:1px solid #fecaca;color:#991b1b;padding:8px 12px;border-radius:8px;font-size:12px;line-height:1.4;margin-bottom:12px"></div>

      <!-- Блок стадиона и нейтрального поля -->
      <div style="background:var(--soft);padding:10px 14px;border-radius:8px;border:1px solid var(--line);margin-bottom:12px">
        <div class="row" style="gap:10px;align-items:flex-end">
          <div style="flex:1">
            <label class="small" style="display:block;margin-bottom:3px;font-weight:600">Стадион</label>
            <input id="sched_modal_stadium" type="text" value="${__cliCtx.e(curStadium)}" placeholder="Название арены" style="width:100%">
          </div>
          <div style="padding-bottom:6px">
            <label style="display:flex;align-items:center;gap:6px;font-size:12.5px;cursor:pointer;user-select:none">
              <input id="sched_modal_neutral" type="checkbox" ${isNeutral ? 'checked' : ''}>
              <span>Нейтральное поле</span>
            </label>
          </div>
        </div>
      </div>

      <!-- Статус переноса матча -->
      <div style="background:#fffbeb;padding:10px 14px;border-radius:8px;border:1px solid #fde68a;margin-bottom:12px">
        <label style="display:flex;align-items:flex-start;gap:8px;cursor:pointer;user-select:none">
          <input id="sched_modal_postponed" type="checkbox" ${f.postponed ? 'checked' : ''} style="margin-top:2px;width:auto">
          <div>
            <div style="font-size:13px;font-weight:700;color:#92400e">📅 Отметить как перенос матча</div>
            <div class="small" style="color:#b45309;line-height:1.35;margin-top:2px">
              Если включено — клубы с уже поданным составом не смогут его менять. Если выключено — дату и время можно менять свободно, а правки состава остаются доступными.
            </div>
          </div>
        </label>
      </div>

      <!-- Снятие всех ограничений на один матч -->
      <div style="background:#ecfeff;padding:10px 14px;border-radius:8px;border:1px solid #67e8f9;margin-bottom:14px">
        <label style="display:flex;align-items:flex-start;gap:8px;cursor:pointer;user-select:none">
          <input id="sched_modal_no_restrictions" type="checkbox" ${f.noRestrictions ? 'checked' : ''} style="margin-top:2px;width:auto">
          <div>
            <div style="font-size:13px;font-weight:700;color:#155e75">🔓 Снять все ограничения на этот матч</div>
            <div class="small" style="color:#0e7490;line-height:1.35;margin-top:2px">
              Отключает проверку выезда/неявки, тех. поражений, штаба, заявки, лимита легионеров, травм/дисквалификаций, дедлайна за 10 мин, обязательности 11 игроков и вратаря.
            </div>
          </div>
        </label>
      </div>

      ${f.status === 'scheduled' ? `
        <div style="border-top:1px dashed var(--line);padding-top:10px;margin-bottom:12px">
          <label class="small" style="font-weight:600;display:block;margin-bottom:4px">Или вручную проставить счёт (без симуляции):</label>
          <div class="row" style="gap:8px;align-items:center">
            <input id="sched_modal_eh" type="number" min="0" style="width:65px" value="${f.hg == null ? '' : f.hg}" placeholder="0">
            <b>:</b>
            <input id="sched_modal_ea" type="number" min="0" style="width:65px" value="${f.ag == null ? '' : f.ag}" placeholder="0">
            <button class="btn alt sm" id="sched_modal_save_score" type="button">Записать счёт</button>
          </div>
        </div>
      ` : ''}

      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:12px;flex-wrap:wrap">
        <button class="btn alt sm" id="sched_modal_tech_defeat" type="button" style="color:#b91c1c;border-color:rgba(185,28,28,0.35);font-weight:700">🚫 Тех. поражение…</button>
        <div style="display:flex;gap:8px">
          <button class="btn alt" id="sched_modal_cancel" type="button">Отмена</button>
          <button class="btn" id="sched_modal_save" type="button" style="background:#0d7b51;color:#fff;font-weight:700">💾 Сохранить для этого матча</button>
        </div>
      </div>
    </div>
  `;

  const m = __cliCtx.modal(content, (mEl: any) => {
    const gdInput = mEl.querySelector('#sched_modal_gd');
    const rdInput = mEl.querySelector('#sched_modal_rd');
    const gtInput = mEl.querySelector('#sched_modal_gt');
    const rtInput = mEl.querySelector('#sched_modal_rt');
    const stadiumInput = mEl.querySelector('#sched_modal_stadium');
    const neutralInput = mEl.querySelector('#sched_modal_neutral');
    const postponedInput = mEl.querySelector('#sched_modal_postponed');
    const noRestrictionsInput = mEl.querySelector('#sched_modal_no_restrictions');

    const isCupRplFx = (x: any) => {
      if (!x || x.comp !== 'cup') return false;
      if (x.cupPath === 'rpl_group' || x.cupPath === 'rpl_playoff') return true;
      const stg = String(x.cupStage || '').toLowerCase();
      if (stg.startsWith('rpl_playoff') || stg.startsWith('rpl_')) return true;
      const lbl = String(x.label || '').toLowerCase();
      return lbl.includes('путь рпл') || lbl.includes('пути рпл');
    };
    const updateConflictWarn = () => {
      const box = mEl.querySelector('#sched_modal_conflict');
      if (!box) return;
      const allFx = __cliCtx.S.st?.fixtures || [];
      const isRpl = f.comp === 'rpl';
      const isCupRpl = isCupRplFx(f);
      if (!isRpl && !isCupRpl) { box.style.display = 'none'; return; }
      const gd = gdInput.value.trim();
      const rd = rdInput.value.trim();
      const msgs: any = [];
      const opps = allFx.filter((x: any) => x.id !== f.id && (x.season === f.season || !x.season) && (isRpl ? isCupRplFx(x) : x.comp === 'rpl'));
      if (gd && gd !== (f.gameDate || f.date) && opps.some((x: any) => (x.gameDate || x.date) === gd)) {
        msgs.push(isRpl
          ? '⚠️ На выбранную игровую дату уже назначен Кубок России (Путь РПЛ). В один день может быть либо РПЛ, либо Путь РПЛ.'
          : '⚠️ На выбранную игровую дату уже назначены матчи РПЛ. В один день может быть либо РПЛ, либо Путь РПЛ.');
      }
      if (rd && rd !== f.realDate && opps.some((x: any) => x.realDate === rd)) {
        msgs.push(isRpl
          ? '⚠️ На выбранную реальную дату (МСК) уже назначен Кубок России (Путь РПЛ). В один день может быть либо РПЛ, либо Путь РПЛ.'
          : '⚠️ На выбранную реальную дату (МСК) уже назначены матчи РПЛ. В один день может быть либо РПЛ, либо Путь РПЛ.');
      }
      if (msgs.length) {
        box.innerHTML = msgs.join('<br>');
        box.style.display = 'block';
      } else {
        box.style.display = 'none';
      }
    };

    gdInput.onchange = () => {
      const p = mEl.querySelector('#gdate_preview');
      if (p) p.textContent = fmtD(gdInput.value);
      updateConflictWarn();
    };
    rdInput.onchange = () => {
      const p = mEl.querySelector('#rdate_preview');
      if (p) p.textContent = fmtD(rdInput.value);
      updateConflictWarn();
    };
    updateConflictWarn();

    mEl.querySelector('#sched_modal_cancel').onclick = () => m.remove();

    if (mEl.querySelector('#sched_modal_tech_defeat')) {
      mEl.querySelector('#sched_modal_tech_defeat').onclick = () => {
        m.remove();
        window.openTechDefeatModal?.(f, onSaved);
      };
    }

    if (mEl.querySelector('#sched_modal_save_score')) {
      mEl.querySelector('#sched_modal_save_score').onclick = async () => {
        const hg = mEl.querySelector('#sched_modal_eh').value;
        const ag = mEl.querySelector('#sched_modal_ea').value;
        if (hg === '' || ag === '') {
          __cliCtx.toast('Укажите счёт обеих команд');
          return;
        }
        try {
          await __cliCtx.api('/admin/fixture', { id: f.id, hg: +hg, ag: +ag, force: true });
          f.hg = +hg;
          f.ag = +ag;
          f.status = 'done';
          f.tech = null;
          f.note = '';
          __cliCtx.toast('Счёт записан');
          m.remove();
          if (onSaved) onSaved(f);
        } catch (err: any) {
          __cliCtx.toast('Ошибка: ' + (err.message || err));
        }
      };
    }

    mEl.querySelector('#sched_modal_save').onclick = async () => {
      const gDate = gdInput.value.trim();
      const gTime = gtInput.value.trim();
      const rDate = rdInput.value.trim();
      const rTime = rtInput.value.trim();
      const stadium = stadiumInput.value.trim();
      const neutralField = neutralInput.checked;
      const postponed = !!postponedInput?.checked;
      const noRestrictions = !!noRestrictionsInput?.checked;

      if (!/^\d{4}-\d{2}-\d{2}$/.test(gDate)) {
        __cliCtx.toast('Укажите корректную дату игры (ГГГГ-ММ-ДД)');
        return;
      }
      if (!/^\d{1,2}:\d{2}$/.test(gTime)) {
        __cliCtx.toast('Укажите корректное время игры (ЧЧ:ММ)');
        return;
      }
      if (!/^\d{4}-\d{2}-\d{2}$/.test(rDate)) {
        __cliCtx.toast('Укажите корректную реальную дату (ГГГГ-ММ-ДД)');
        return;
      }
      if (!/^\d{1,2}:\d{2}$/.test(rTime)) {
        __cliCtx.toast('Укажите корректное реальное время (ЧЧ:ММ)');
        return;
      }

      try {
        const res = await __cliCtx.api('/admin/fixture', {
          id: f.id,
          gameDate: gDate,
          gameTime: gTime,
          realDate: rDate,
          realTime: rTime,
          stadium,
          neutralField,
          postponed,
          noRestrictions,
          force: true
        });

        // Update local object
        f.gameDate = gDate;
        f.gameTime = gTime;
        f.date = gDate;
        f.time = gTime;
        f.realDate = rDate;
        f.realTime = rTime;
        f.stadium = stadium;
        f.neutralField = neutralField;
        f.noRestrictions = noRestrictions;
        if (res?.fixture) {
          f.postponed = !!res.fixture.postponed;
          if (res.fixture.realStartAt !== undefined) f.realStartAt = res.fixture.realStartAt;
          if (res.fixture.lineupLockAt !== undefined) f.lineupLockAt = res.fixture.lineupLockAt;
        }

        // Also update matching fixture in S.st.fixtures
        if (__cliCtx.S.st && __cliCtx.S.st.fixtures) {
          const matchInSt = __cliCtx.S.st.fixtures.find((x: any) => x.id === f.id);
          if (matchInSt) {
            Object.assign(matchInSt, {
              gameDate: gDate,
              gameTime: gTime,
              date: gDate,
              time: gTime,
              realDate: rDate,
              realTime: rTime,
              stadium,
              neutralField,
              ...(res?.fixture ? {
                postponed: !!res.fixture.postponed,
                realStartAt: res.fixture.realStartAt,
                lineupLockAt: res.fixture.lineupLockAt
              } : {}),
              noRestrictions
            });
          }
        }

        __cliCtx.toast('Настройки матча успешно сохранены!');
        m.remove();
        if (onSaved) onSaved(res.fixture || f);
      } catch (err: any) {
        __cliCtx.toast('Ошибка сохранения: ' + (err.message || err));
      }
    };
  });
};
window.openTechDefeatModal = async function(fixtureOrId: any, onDone: any) {
  if (__cliCtx.S.me?.role !== 'admin') {
    __cliCtx.toast('Присуждение технического поражения доступно только администратору');
    return;
  }
  let f = typeof fixtureOrId === 'object' && fixtureOrId ? fixtureOrId : null;
  if (!f && typeof fixtureOrId === 'string') {
    f = (__cliCtx.S.st?.fixtures || []).find((x: any) => x.id === fixtureOrId);
    if (!f) {
      try {
        const m = await __cliCtx.api('/match/' + fixtureOrId);
        f = m?.fixture;
      } catch {
        __cliCtx.toast('Матч не найден');
        return;
      }
    }
  }
  if (!f) {
    __cliCtx.toast('Матч не найден');
    return;
  }
  const hName = f.homeName || teamName(f.home) || 'Хозяева';
  const aName = f.awayName || teamName(f.away) || 'Гости';
  const hLogo = f.homeLogo || __cliCtx.teamLogo(f.home);
  const aLogo = f.awayLogo || __cliCtx.teamLogo(f.away);
  const isSingleElim = ['cup', 'supercup', 'playoff', 'playoff_rpl_fnl'].includes(f.comp) && !(f.comp === 'cup' && f.cupPath === 'rpl_group') && f.playoffLeg !== 1;
  const presets = ['неявка на матч', 'неподанный состав', 'неукомплектованный тренерский штаб', 'нарушение регламента / лимита', 'решение КДК / администратора'];

  const html = `
    <div style="max-width:520px;width:100%">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;border-bottom:1px solid var(--line);padding-bottom:10px;margin-bottom:12px">
        <div>
          <div class="small muted" style="font-weight:700;text-transform:uppercase">${__cliCtx.e(__cliCtx.compName(f.comp))} · ${__cliCtx.e(f.label || 'Матч')}</div>
          <h3 style="margin:3px 0 0;font-size:17px;display:flex;align-items:center;gap:7px;flex-wrap:wrap">
            ${hLogo ? `<img src="${hLogo}" alt="" style="width:20px;height:20px;object-fit:contain"/>` : ''}
            <span>${__cliCtx.e(hName)}</span>
            <span class="muted">—</span>
            ${aLogo ? `<img src="${aLogo}" alt="" style="width:20px;height:20px;object-fit:contain"/>` : ''}
            <span>${__cliCtx.e(aName)}</span>
          </h3>
        </div>
        <span class="tag" style="background:#fef2f2;color:#991b1b;border-color:#fca5a5;font-weight:700">Тех. поражение</span>
      </div>

      ${(f.status === 'done' || f.status === 'live') ? `
        <div style="background:#fffbeb;border:1px solid #fde68a;color:#92400e;border-radius:8px;padding:8px 12px;font-size:12.5px;margin-bottom:12px">
          ⚠️ ${f.status === 'live' ? 'Матч сейчас идёт в эфире.' : `Матч уже завершён (${f.hg}:${f.ag}).`} Присуждение технического поражения заменит результат, очистит статистику матча и пересчитает таблицу.
        </div>
      ` : ''}

      <div style="margin-bottom:12px">
        <label class="small" style="font-weight:700;display:block;margin-bottom:6px">Кому засчитать техническое поражение:</label>
        <div style="display:grid;gap:8px">
          <label style="display:flex;align-items:center;gap:9px;padding:9px 12px;border:1px solid var(--line);border-radius:8px;background:var(--soft);cursor:pointer">
            <input type="radio" name="td_side" value="home" checked style="width:auto">
            <span>🏠 Хозяевам — <b>${__cliCtx.e(hName)}</b> <span class="muted">(итоговый счёт 0:3)</span></span>
          </label>
          <label style="display:flex;align-items:center;gap:9px;padding:9px 12px;border:1px solid var(--line);border-radius:8px;background:var(--soft);cursor:pointer">
            <input type="radio" name="td_side" value="away" style="width:auto">
            <span>✈️ Гостям — <b>${__cliCtx.e(aName)}</b> <span class="muted">(итоговый счёт 3:0)</span></span>
          </label>
          ${!isSingleElim ? `
            <label style="display:flex;align-items:center;gap:9px;padding:9px 12px;border:1px solid var(--line);border-radius:8px;background:var(--soft);cursor:pointer">
              <input type="radio" name="td_side" value="both" style="width:auto">
              <span>⚖️ Обоим клубам — <b>обоюдное ТП</b> <span class="muted">(счёт 0:0, поражение обеим)</span></span>
            </label>
          ` : `<div class="small muted">ℹ️ В кубковом/стыковом матче на вылет обоюдное ТП недоступно — должен определиться победитель.</div>`}
        </div>
      </div>

      <div style="margin-bottom:14px">
        <label class="small" style="font-weight:700;display:block;margin-bottom:4px">Причина (покажется в протоколе и Telegram):</label>
        <input id="td_reason" type="text" maxlength="200" placeholder="Например: неявка на матч / нарушение регламента" style="width:100%;margin-bottom:6px">
        <div style="display:flex;gap:5px;flex-wrap:wrap">
          ${presets.map((pr: any) => `<button type="button" class="btn alt sm td-preset" data-pr="${__cliCtx.e(pr)}" style="font-size:11px;padding:2px 7px">${__cliCtx.e(pr)}</button>`).join('')}
        </div>
      </div>

      <div style="display:flex;justify-content:flex-end;gap:8px">
        <button class="btn alt" id="td_cancel" type="button">Отмена</button>
        <button class="btn" id="td_apply" type="button" style="background:#dc2626;color:#fff;font-weight:700">🚫 Присудить техническое поражение</button>
      </div>
    </div>
  `;

  __cliCtx.modal(html, (mEl: any) => {
    mEl.querySelectorAll('.td-preset').forEach((btn: any) => {
      btn.onclick = () => {
        const inp = mEl.querySelector('#td_reason');
        if (inp) inp.value = btn.dataset.pr || '';
      };
    });
    mEl.querySelector('#td_cancel').onclick = () => mEl.closest('.mod-bg')?.remove();
    const applyBtn = mEl.querySelector('#td_apply');
    applyBtn.onclick = async () => {
      const sideEl = mEl.querySelector('input[name="td_side"]:checked');
      const side = sideEl ? sideEl.value : 'home';
      const reason = (mEl.querySelector('#td_reason')?.value || '').trim();
      applyBtn.disabled = true;
      try {
        const res = await __cliCtx.api('/admin/fixture/tech-defeat', { id: f.id, side, reason, force: true });
        if (res?.fixture) {
          Object.assign(f, res.fixture);
          if (__cliCtx.S.st?.fixtures) {
            const stItem = __cliCtx.S.st.fixtures.find((x: any) => x.id === f.id);
            if (stItem) Object.assign(stItem, res.fixture);
          }
        }
        __cliCtx.toast('Техническое поражение присуждено');
        mEl.closest('.mod-bg')?.remove();
        if (onDone) onDone(res?.fixture || f);
      } catch (err: any) {
        applyBtn.disabled = false;
        __cliCtx.toast('Ошибка: ' + (err.message || err));
      }
    };
  });
};
window.loadAdminRefereesPool = async function(forceRefresh: any = false, opts: any = {}) {
  const light = opts?.light !== false;
  const compKey = String(opts?.comp || '').trim();
  const now = Date.now();
  const cachedRef = window.__adminRefPool;
  const compFxCache = (window.__adminRefCompFxCache ||= {});
  if (!forceRefresh && cachedRef && (now - cachedRef.at) < 20000 && (!compKey || (compFxCache[compKey] && (now - compFxCache[compKey].at) < 20000))) {
    const fx = compKey ? compFxCache[compKey].fixtures : (cachedRef.data?.fixtures || []);
    return { referees: cachedRef.data?.referees || [], assistants: cachedRef.data?.assistants || [], fixtures: fx };
  }
  const refUrl = light ? '/admin/referees?light=1' : '/admin/referees';
  const fxUrl = compKey ? (`/fixtures?compact=1&comp=${encodeURIComponent(compKey)}`) : '/fixtures?compact=1';
  const needRefs = forceRefresh || !cachedRef || (now - cachedRef.at) >= 20000 || (!light && cachedRef.light);
  const needFx = forceRefresh || (compKey ? (!compFxCache[compKey] || (now - compFxCache[compKey].at) >= 20000) : (!cachedRef?.data?.fixtures?.length || (now - cachedRef.at) >= 20000));
  const [refData, fixtures] = await Promise.all([
    needRefs ? __cliCtx.api(refUrl) : Promise.resolve({ referees: cachedRef.data.referees, assistants: cachedRef.data.assistants }),
    needFx ? __cliCtx.api(fxUrl).catch(() => []) : Promise.resolve(compKey ? compFxCache[compKey].fixtures : (cachedRef.data.fixtures || []))
  ]);
  const fxArr = Array.isArray(fixtures) ? fixtures : [];
  if (compKey) compFxCache[compKey] = { at: Date.now(), fixtures: fxArr };
  const data = {
    referees: refData?.referees || [],
    assistants: refData?.assistants || [],
    fixtures: fxArr
  };
  if (!compKey || needRefs) {
    window.__adminRefPool = { at: Date.now(), light: !!(light && (needRefs ? true : cachedRef?.light)), data: { referees: data.referees, assistants: data.assistants, fixtures: compKey ? (cachedRef?.data?.fixtures || fxArr) : fxArr } };
  }
  return data;
};
function getClientFixtureTourKey(f: any) {
  if (!f) return '';
  const s = f.season || __cliCtx.S.st?.season || __cliCtx.S.st?.settings?.season || '';
  if (f.comp === 'rpl' || f.comp === 'fnl') return `${s}:${f.comp}:${f.round}`;
  if (f.comp === 'cup') {
    const p = f.cupPath || (Number(f.round) <= 6 ? 'rpl_group' : 'regions_qual');
    const r = f.qualRound || f.round || f.cupStage || 1;
    return `${s}:cup:${p}:${r}`;
  }
  return `${s}:${f.comp}:${f.round || 1}`;
}
function clientFixtureSupportsVar(f: any) {
  if (!f) return false;
  if (typeof f.supportsVar === 'boolean') return f.supportsVar;
  if (typeof f.varEnabled === 'boolean') return f.varEnabled;
  if (f.varInfo && typeof f.varInfo.enabled === 'boolean') return f.varInfo.enabled;
  const c = String(f.comp || '').trim().toLowerCase();
  if (c === 'friendly_match' || c === 'friendly' || c === 'intra_squad' || !!f.intraSquad || !!f.friendlyId || f.friendlyVarMode || f.varMode) {
    return __cliCtx.resolveClientVarRule(f).enabled;
  }
  if (c === 'rpl' || c === 'supercup' || c === 'playoff' || c === 'playoff_rpl_fnl' || c.startsWith('tournament_')) return true;
  if (c === 'cup') {
    const cp = f.cupPath || (Number(f.round) <= 6 ? 'rpl_group' : 'regions_qual');
    if (cp === 'regions_qual') {
      const qr = Number(f.qualRound || (Number(f.round) > 100 && Number(f.round) < 200 ? Number(f.round) - 100 : f.round) || 1);
      return qr >= 7;
    }
    if (!f.cupPath && !f.cupStage && f.qualRound) {
      return Number(f.qualRound) >= 7;
    }
    return true;
  }
  return false;
}
function clientFixtureRefereeScope(f: any) {
  if (!f) return 'any';
  if (f.refereeScope) return f.refereeScope;
  const c = String(f.comp || '');
  if (c === 'rpl' || c === 'supercup' || c === 'playoff' || c === 'playoff_rpl_fnl') return 'rpl';
  if (c === 'fnl') return 'fnl';
  if (c === 'cup') {
    const cp = f.cupPath || (Number(f.round) <= 6 ? 'rpl_group' : 'regions_qual');
    const stg = String(f.cupStage || '').toLowerCase();
    if (cp === 'regions_qual' || cp === 'regions_playoff' || stg.startsWith('regions_')) return 'rpl_and_fnl';
    return 'rpl';
  }
  return 'any';
}
function clientRefereeEligibleForFixture(r: any, f: any) {
  if (!r || !f) return false;
  const scope = clientFixtureRefereeScope(f);
  const ls = Array.isArray(r.leagues) ? r.leagues.map((x: any) => String(x || '').toLowerCase()) : [];
  if (scope === 'rpl') return ls.includes('rpl');
  if (scope === 'fnl') return ls.includes('fnl');
  if (scope === 'rpl_and_fnl') return ls.includes('rpl') || ls.includes('fnl') || ls.includes('cup');
  return true;
}
function clientAssistantEligibleForFixture(a: any, f: any) {
  if (!a || !f) return false;
  const ls = Array.isArray(a.leagues) ? a.leagues.map((x: any) => String(x || '').toLowerCase()).filter(Boolean) : [];
  if (!ls.length) return true;
  const scope = clientFixtureRefereeScope(f);
  if (scope === 'rpl') return ls.includes('rpl');
  if (scope === 'fnl') return ls.includes('fnl');
  if (scope === 'rpl_and_fnl') return ls.includes('rpl') || ls.includes('fnl') || ls.includes('cup');
  return true;
}
function clientRefLeaguesLabel(r: any) {
  const ls = Array.isArray(r?.leagues) ? r.leagues.map((x: any) => String(x || '').toLowerCase()) : [];
  const tags: any = [];
  if (ls.includes('rpl')) tags.push('РПЛ');
  if (ls.includes('fnl')) tags.push('ФНЛ');
  return tags.join('/');
}
function buildRefereeCrewEditorHtml(f: any, refs: any, assts: any, prefix: any = 'ref_ed', allFx: any = null) {
  const supportsVar = clientFixtureSupportsVar(f);
  const canToggleVar = f.status === 'scheduled';
  const scope = clientFixtureRefereeScope(f);
  const sortedRefs = [...(refs || [])].sort((a: any, b: any) => (b.rating || 0) - (a.rating || 0) || String(a.name).localeCompare(String(b.name), 'ru'));
  const eligibleRefs = sortedRefs.filter((r: any) => clientRefereeEligibleForFixture(r, f));
  const otherRefs = sortedRefs.filter((r: any) => !clientRefereeEligibleForFixture(r, f));
  const sortedAssts = [...(assts || [])].sort((a: any, b: any) => String(a.name).localeCompare(String(b.name), 'ru'));
  const eligibleAssts = sortedAssts.filter((a: any) => clientAssistantEligibleForFixture(a, f));
  const otherAssts = sortedAssts.filter((a: any) => !clientAssistantEligibleForFixture(a, f));
  const varEligibleRefs = [...eligibleRefs].sort((a: any, b: any) => (b.varRole ? 1 : 0) - (a.varRole ? 1 : 0) || (b.varRating || 0) - (a.varRating || 0) || (b.rating || 0) - (a.rating || 0));
  const varOtherRefs = [...otherRefs].sort((a: any, b: any) => (b.varRole ? 1 : 0) - (a.varRole ? 1 : 0) || (b.varRating || 0) - (a.varRating || 0) || (b.rating || 0) - (a.rating || 0));
  const tourKey = getClientFixtureTourKey(f);
  const fxPool = Array.isArray(allFx) ? allFx : (window.__adminRefPool?.data?.fixtures || __cliCtx.S.st?.fixtures || []);
  const sameTourFx = fxPool.filter((x: any) => x.id !== f.id && getClientFixtureTourKey(x) === tourKey && (f.comp === 'rpl' || f.comp === 'fnl' || f.comp === 'cup' || String(f.comp || '').startsWith('tournament_')));

  const curHeadId = f.refereeId || (sortedRefs.find((r: any) => r.name === f.refereeName)?.id) || '';
  const curHeadName = f.refereeName || '';
  const curA1 = (Array.isArray(f.assistants) && f.assistants[0]) || '';
  const curA2 = (Array.isArray(f.assistants) && f.assistants[1]) || '';
  const curRes = f.reserveReferee || '';
  const curVar = f.varReferee || '';
  const curAvar = f.avarReferee || '';

  const renderHeadOpt = (r: any) => {
    const busy = sameTourFx.find((x: any) => x.refereeId === r.id || x.refereeName === r.name);
    const sel = (curHeadId && r.id === curHeadId) || (!curHeadId && curHeadName && r.name === curHeadName) ? 'selected' : '';
    const lgLbl = clientRefLeaguesLabel(r);
    const meta = [lgLbl || null, r.city, r.rating ? `★${Number(r.rating).toFixed(2)}` : null, r.varRole ? r.varRole : null].filter(Boolean).join(' · ');
    const busyTxt = busy ? ` [занят: ${teamName(busy.home)} — ${teamName(busy.away)}]` : '';
    return `<option value="${__cliCtx.e(r.id)}" data-name="${__cliCtx.e(r.name)}" data-city="${__cliCtx.e(r.city || '')}" ${busy ? `data-busy="${__cliCtx.e(teamName(busy.home) + ' — ' + teamName(busy.away))}"` : ''} ${sel}>${__cliCtx.e(r.name)}${meta ? ` (${__cliCtx.e(meta)})` : ''}${__cliCtx.e(busyTxt)}</option>`;
  };

  const headOptions = [
    `<option value="">— Не назначен —</option>`,
    ...(eligibleRefs.length && otherRefs.length
      ? [`<optgroup label="Подходят для турнира (${eligibleRefs.length})">${eligibleRefs.map(renderHeadOpt).join('')}</optgroup>`]
      : eligibleRefs.map(renderHeadOpt)),
    ...(otherRefs.length
      ? [`<optgroup label="Судьи других лиг (только при совмещении)">${otherRefs.map(renderHeadOpt).join('')}</optgroup>`]
      : []),
    ...(curHeadName && !sortedRefs.some((r: any) => r.id === curHeadId || r.name === curHeadName)
      ? [`<option value="__custom__:${__cliCtx.e(curHeadName)}" data-name="${__cliCtx.e(curHeadName)}" selected>${__cliCtx.e(curHeadName)} (текущий)</option>`]
      : [])
  ].join('');

  const renderAsstOpt = (a: any, selectedName: any) => {
    const lgLbl = clientRefLeaguesLabel(a);
    const meta = [lgLbl || null, a.city || null, a.rating ? `★${Number(a.rating).toFixed(2)}` : null].filter(Boolean).join(' · ');
    return `<option value="${__cliCtx.e(a.name)}" ${a.name === selectedName ? 'selected' : ''}>${__cliCtx.e(a.name)}${meta ? ` (${__cliCtx.e(meta)})` : ''}</option>`;
  };

  const buildAsstOptions = (selectedName: any) => {
    const names = sortedAssts.map((a: any) => a.name);
    const hasCustom = selectedName && !names.includes(selectedName);
    return [
      `<option value="">— Не назначен —</option>`,
      ...(hasCustom ? [`<option value="${__cliCtx.e(selectedName)}" selected>${__cliCtx.e(selectedName)} (текущий)</option>`] : []),
      ...(eligibleAssts.length && otherAssts.length
        ? [`<optgroup label="Подходят для турнира (${eligibleAssts.length})">${eligibleAssts.map((a: any) => renderAsstOpt(a, selectedName)).join('')}</optgroup>`]
        : eligibleAssts.map((a: any) => renderAsstOpt(a, selectedName))),
      ...(otherAssts.length
        ? [`<optgroup label="Помощники других лиг (при совмещении)">${otherAssts.map((a: any) => renderAsstOpt(a, selectedName)).join('')}</optgroup>`]
        : [])
    ].join('');
  };

  const renderRefNameOpt = (r: any, selectedName: any, preferVar: any = false) => {
    const lgLbl = clientRefLeaguesLabel(r);
    const roleTag = r.varRole ? r.varRole : (r.role === 'Резервный судья' ? 'Резерв' : '');
    const ratingTag = preferVar
      ? (Number(r.varRating || 0) > 0 ? `📺★${Number(r.varRating).toFixed(2)}` : (Number(r.rating || 0) > 0 ? `★${Number(r.rating).toFixed(2)}` : null))
      : (Number(r.rating || 0) > 0 ? `★${Number(r.rating).toFixed(2)}` : null);
    const meta = [lgLbl, r.city, ratingTag, roleTag].filter(Boolean).join(' · ');
    return `<option value="${__cliCtx.e(r.name)}" ${r.name === selectedName ? 'selected' : ''}>${__cliCtx.e(r.name)}${meta ? ` (${__cliCtx.e(meta)})` : ''}</option>`;
  };

  const buildRefNameOptions = (eligPool: any, othPool: any, selectedName: any, emptyLabel: any, preferVar: any = false) => {
    const allNames = [...eligPool, ...othPool].map((r: any) => r.name);
    const hasCustom = selectedName && !allNames.includes(selectedName);
    return [
      `<option value="">${__cliCtx.e(emptyLabel)}</option>`,
      ...(hasCustom ? [`<option value="${__cliCtx.e(selectedName)}" selected>${__cliCtx.e(selectedName)} (текущий)</option>`] : []),
      ...(eligPool.length && othPool.length
        ? [`<optgroup label="Подходят для турнира (${eligPool.length})">${eligPool.map((r: any) => renderRefNameOpt(r, selectedName, preferVar)).join('')}</optgroup>`]
        : eligPool.map((r: any) => renderRefNameOpt(r, selectedName, preferVar))),
      ...(othPool.length
        ? [`<optgroup label="Судьи других лиг (при совмещении)">${othPool.map((r: any) => renderRefNameOpt(r, selectedName, preferVar)).join('')}</optgroup>`]
        : [])
    ].join('');
  };

  const scopeBadge = scope === 'fnl'
    ? 'ФНЛ: только арбитры ФНЛ'
    : scope === 'rpl'
      ? (f.comp === 'cup' ? 'Путь РПЛ / Суперфинал: только арбитры РПЛ' : 'Только арбитры РПЛ')
      : scope === 'rpl_and_fnl'
        ? 'Путь регионов: арбитры РПЛ и ФНЛ'
        : 'Все доступные арбитры';

  return `
    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:8px">
      <div class="small muted" id="${prefix}_subtitle">
        ${supportsVar
          ? 'Назначьте всех 6 арбитров бригады или подберите свободную бригаду автоматически.'
          : 'Назначьте 4 арбитров бригады (главный, 2 помощника, резервный) — система VAR в этом матче выключена.'}
      </div>
      <button type="button" class="btn alt sm" id="${prefix}_auto">🎲 Подобрать свободную бригаду</button>
    </div>
    <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:10px">
      <span class="tag" style="background:#eff6ff;color:#1d4ed8;border-color:#bfdbfe;font-weight:700">⚖️ ${__cliCtx.e(scopeBadge)}</span>
      ${canToggleVar ? `
      <label id="${prefix}_var_badge" style="display:inline-flex;align-items:center;gap:6px;padding:3px 10px;border-radius:6px;border:1px solid ${supportsVar ? '#86efac' : '#cbd5e1'};background:${supportsVar ? '#ecfdf5' : '#f1f5f9'};color:${supportsVar ? '#166534' : '#475569'};font-size:12px;font-weight:700;cursor:pointer;user-select:none">
        <input type="checkbox" id="${prefix}_var_enabled" ${supportsVar ? 'checked' : ''}>
        <span id="${prefix}_var_badge_txt">${supportsVar ? '📺 VAR включён' : '🚫 Без VAR'}</span>
      </label>
      ` : `
      <span class="tag" style="background:${supportsVar ? '#ecfdf5' : '#f1f5f9'};color:${supportsVar ? '#166534' : '#475569'};border-color:${supportsVar ? '#86efac' : '#cbd5e1'};font-weight:700">${supportsVar ? '📺 VAR работает' : '🚫 Без VAR'}</span>
      `}
      ${!eligibleRefs.length ? `<span class="tag" style="background:#fef2f2;color:#b91c1c;border-color:#fecaca;font-weight:700">Нет арбитров с допуском в эту лигу</span>` : ''}
    </div>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px;margin-bottom:10px">
      <div>
        <label class="small" style="display:block;margin-bottom:4px;font-weight:700">👨‍⚖️ Главный арбитр</label>
        <select id="${prefix}_head" style="width:100%">${headOptions}</select>
      </div>
      <div>
        <label class="small" style="display:block;margin-bottom:4px;font-weight:700">🚩 1-й помощник судьи</label>
        <select id="${prefix}_a1" style="width:100%">${buildAsstOptions(curA1)}</select>
      </div>
      <div>
        <label class="small" style="display:block;margin-bottom:4px;font-weight:700">🚩 2-й помощник судьи</label>
        <select id="${prefix}_a2" style="width:100%">${buildAsstOptions(curA2)}</select>
      </div>
      <div>
        <label class="small" style="display:block;margin-bottom:4px;font-weight:700">🔁 Резервный судья</label>
        <select id="${prefix}_res" style="width:100%">${buildRefNameOptions(eligibleRefs, otherRefs, curRes, '— Не назначен —')}</select>
      </div>
      <div id="${prefix}_var_wrap" style="display:${supportsVar ? 'block' : 'none'}">
        <label class="small" style="display:block;margin-bottom:4px;font-weight:700">📺 Арбитр ВАР (VAR)</label>
        <select id="${prefix}_var" style="width:100%">${buildRefNameOptions(varEligibleRefs, varOtherRefs, curVar, '— Без ВАР / Не назначен —', true)}</select>
      </div>
      <div id="${prefix}_avar_wrap" style="display:${supportsVar ? 'block' : 'none'}">
        <label class="small" style="display:block;margin-bottom:4px;font-weight:700">🖥️ Ассистент ВАР (AVAR)</label>
        <select id="${prefix}_avar" style="width:100%">${buildRefNameOptions(varEligibleRefs, varOtherRefs, curAvar, '— Без АВАР / Не назначен —', true)}</select>
      </div>
      <div id="${prefix}_no_var_note" style="display:${supportsVar ? 'none' : 'block'};grid-column:1 / -1;background:#f8fafc;border:1px dashed #cbd5e1;border-radius:8px;padding:8px 12px;font-size:12px;color:#475569">
        🚫 В этом матче система VAR выключена — арбитры ВАР и АВАР не назначаются${canToggleVar ? ' (вы можете включить VAR переключателем выше)' : ''}.
      </div>
    </div>
    <div id="${prefix}_warn" style="display:none;background:#fef2f2;border:1px solid #fecaca;color:#991b1b;padding:8px 12px;border-radius:8px;font-size:12px;line-height:1.4;margin-bottom:10px"></div>
    <label style="display:flex;align-items:center;gap:6px;font-size:12.5px;cursor:pointer;margin-bottom:10px;user-select:none">
      <input type="checkbox" id="${prefix}_force">
      <span>Разрешить совмещение (игнорировать занятость арбитра в туре, лигу допуска и дублирование ролей)</span>
    </label>
  `;
}
function bindRefereeCrewEditor(rootEl: any, f: any, refs: any, assts: any, prefix: any, saveBtnEl: any, onSaved: any, allFx: any = null) {
  const initialSupportsVar = clientFixtureSupportsVar(f);
  const eligibleRefs = (refs || []).filter((r: any) => clientRefereeEligibleForFixture(r, f));
  const headEl = rootEl.querySelector(`#${prefix}_head`);
  const a1El = rootEl.querySelector(`#${prefix}_a1`);
  const a2El = rootEl.querySelector(`#${prefix}_a2`);
  const resEl = rootEl.querySelector(`#${prefix}_res`);
  const varEl = rootEl.querySelector(`#${prefix}_var`);
  const avarEl = rootEl.querySelector(`#${prefix}_avar`);
  const forceEl = rootEl.querySelector(`#${prefix}_force`);
  const warnEl = rootEl.querySelector(`#${prefix}_warn`);
  const autoEl = rootEl.querySelector(`#${prefix}_auto`);
  const varToggleEl = rootEl.querySelector(`#${prefix}_var_enabled`);
  const varBadgeEl = rootEl.querySelector(`#${prefix}_var_badge`);
  const varBadgeTxtEl = rootEl.querySelector(`#${prefix}_var_badge_txt`);
  const subtitleEl = rootEl.querySelector(`#${prefix}_subtitle`);
  const varWrapEl = rootEl.querySelector(`#${prefix}_var_wrap`);
  const avarWrapEl = rootEl.querySelector(`#${prefix}_avar_wrap`);
  const noVarNoteEl = rootEl.querySelector(`#${prefix}_no_var_note`);
  const isVarActive = () => varToggleEl ? !!varToggleEl.checked : initialSupportsVar;

  const getHeadInfo = () => {
    const val = headEl.value || '';
    const opt = headEl.selectedOptions[0];
    if (val.startsWith('__custom__:')) {
      return { refereeId: null, refereeName: val.slice('__custom__:'.length), busy: '' };
    }
    return {
      refereeId: val || null,
      refereeName: opt?.dataset?.name || '',
      busy: opt?.dataset?.busy || ''
    };
  };

  const isEligibleRefName = (name: any) => {
    if (!name) return true;
    const refObj = (refs || []).find((r: any) => r.name === name);
    return !refObj || clientRefereeEligibleForFixture(refObj, f);
  };

  const isEligibleAsstName = (name: any) => {
    if (!name) return true;
    const asstObj = (assts || []).find((a: any) => a.name === name);
    return !asstObj || clientAssistantEligibleForFixture(asstObj, f);
  };

  const syncVarUi = () => {
    const active = isVarActive();
    if (varWrapEl) varWrapEl.style.display = active ? 'block' : 'none';
    if (avarWrapEl) avarWrapEl.style.display = active ? 'block' : 'none';
    if (noVarNoteEl) noVarNoteEl.style.display = active ? 'none' : 'block';
    if (varBadgeEl) {
      varBadgeEl.style.borderColor = active ? '#86efac' : '#cbd5e1';
      varBadgeEl.style.background = active ? '#ecfdf5' : '#f1f5f9';
      varBadgeEl.style.color = active ? '#166534' : '#475569';
    }
    if (varBadgeTxtEl) varBadgeTxtEl.textContent = active ? '📺 VAR включён' : '🚫 Без VAR';
    if (subtitleEl) {
      subtitleEl.textContent = active
        ? 'Назначьте всех 6 арбитров бригады или подберите свободную бригаду автоматически.'
        : 'Назначьте 4 арбитров бригады (главный, 2 помощника, резервный) — система VAR в этом матче выключена.';
    }
  };

  const updateWarnings = () => {
    if (!warnEl) return;
    const activeVar = isVarActive();
    const msgs: any = [];
    const h = getHeadInfo();
    const a1 = a1El.value;
    const a2 = a2El.value;
    const res = resEl.value;
    const v = activeVar ? (varEl?.value || '') : '';
    const av = activeVar ? (avarEl?.value || '') : '';
    const force = !!forceEl?.checked;
    if (h.busy) msgs.push(`⚠️ Арбитр <b>${__cliCtx.e(h.refereeName)}</b> уже назначен главным в этом туре на матч «${__cliCtx.e(h.busy)}».`);
    if (!force && h.refereeId) {
      const headObj = (refs || []).find((r: any) => r.id === h.refereeId || r.name === h.refereeName);
      if (headObj && !clientRefereeEligibleForFixture(headObj, f)) {
        msgs.push(`⚠️ Главный арбитр <b>${__cliCtx.e(h.refereeName)}</b> не входит в список судей этого турнира (отметьте «Разрешить совмещение» или выберите арбитра из нужной лиги).`);
      }
    }
    if (!force && a1 && !isEligibleAsstName(a1)) {
      msgs.push(`⚠️ 1-й помощник <b>${__cliCtx.e(a1)}</b> относится к другой лиге.`);
    }
    if (!force && a2 && !isEligibleAsstName(a2)) {
      msgs.push(`⚠️ 2-й помощник <b>${__cliCtx.e(a2)}</b> относится к другой лиге.`);
    }
    if (!force && res && !isEligibleRefName(res)) {
      msgs.push(`⚠️ Резервный судья <b>${__cliCtx.e(res)}</b> относится к другой лиге.`);
    }
    if (!force && activeVar && v && !isEligibleRefName(v)) {
      msgs.push(`⚠️ Арбитр ВАР <b>${__cliCtx.e(v)}</b> относится к другой лиге.`);
    }
    if (!force && activeVar && av && !isEligibleRefName(av)) {
      msgs.push(`⚠️ АВАР <b>${__cliCtx.e(av)}</b> относится к другой лиге.`);
    }
    if (a1 && a2 && a1 === a2) msgs.push('⚠️ 1-й и 2-й помощники судьи совпадают.');
    if (h.refereeName && res && h.refereeName === res) msgs.push('⚠️ Главный арбитр и резервный судья совпадают.');
    if (activeVar && h.refereeName && v && h.refereeName === v) msgs.push('⚠️ Главный арбитр и арбитр ВАР совпадают.');
    if (activeVar && h.refereeName && av && h.refereeName === av) msgs.push('⚠️ Главный арбитр и АВАР совпадают.');
    if (activeVar && v && av && v === av) msgs.push('⚠️ Арбитр ВАР и АВАР совпадают.');
    if (activeVar && res && v && res === v) msgs.push('⚠️ Резервный судья и арбитр ВАР совпадают.');
    if (activeVar && res && av && res === av) msgs.push('⚠️ Резервный судья и АВАР совпадают.');
    if (msgs.length) {
      warnEl.innerHTML = msgs.join('<br>');
      warnEl.style.display = 'block';
    } else {
      warnEl.style.display = 'none';
    }
  };

  if (varToggleEl) {
    varToggleEl.onchange = () => {
      syncVarUi();
      updateWarnings();
    };
  }
  [headEl, a1El, a2El, resEl, varEl, avarEl, forceEl].forEach((el: any) => {
    if (el) el.onchange = updateWarnings;
  });
  syncVarUi();
  updateWarnings();

  if (autoEl) {
    autoEl.onclick = () => {
      if (!eligibleRefs.length) {
        __cliCtx.toast('Нет свободных арбитров с допуском к этому турниру (сначала добавьте судей нужной лиги)', true);
        return;
      }
      const activeVar = isVarActive();
      const homeCity = (__cliCtx.S.st?.teams?.find((t: any) => t.id === f.home)?.city || '').trim().toLowerCase();
      const awayCity = (__cliCtx.S.st?.teams?.find((t: any) => t.id === f.away)?.city || '').trim().toLowerCase();
      const tourKey = getClientFixtureTourKey(f);
      const fxPool = Array.isArray(allFx) ? allFx : (window.__adminRefPool?.data?.fixtures || __cliCtx.S.st?.fixtures || []);
      const sameTourFx = fxPool.filter((x: any) => x.id !== f.id && getClientFixtureTourKey(x) === tourKey && (f.comp === 'rpl' || f.comp === 'fnl' || f.comp === 'cup' || String(f.comp || '').startsWith('tournament_')));
      const busyIds = new Set(sameTourFx.map((x: any) => x.refereeId).filter(Boolean));
      const busyNames = new Set(sameTourFx.map((x: any) => x.refereeName).filter(Boolean));

      const freeRefs = eligibleRefs.filter((r: any) => !busyIds.has(r.id) && !busyNames.has(r.name));
      const nonSameCity = freeRefs.filter((r: any) => {
        const c = (r.city || '').trim().toLowerCase();
        return !c || (c !== homeCity && c !== awayCity);
      });
      const headPool = nonSameCity.length ? nonSameCity : (freeRefs.length ? freeRefs : eligibleRefs);
      if (headPool.length) {
        const picked = headPool[Math.floor(Math.random() * Math.min(headPool.length, 5))];
        headEl.value = picked.id;
      }
      const headName = getHeadInfo().refereeName;
      const eligAsstsPool = (assts || []).filter((a: any) => clientAssistantEligibleForFixture(a, f));
      const baseAssts = eligAsstsPool.length >= 2 ? eligAsstsPool : (assts || []);
      const neutralAssts = baseAssts.filter((a: any) => {
        const c = (a.city || '').trim().toLowerCase();
        return !c || (c !== homeCity && c !== awayCity);
      });
      const asstPickPool = neutralAssts.length >= 2 ? neutralAssts : baseAssts;
      const freeAssts = [...asstPickPool].sort(() => Math.random() - 0.5);
      if (freeAssts[0]) a1El.value = freeAssts[0].name;
      if (freeAssts[1]) a2El.value = freeAssts[1].name;

      const others = eligibleRefs.filter((r: any) => r.name !== headName && !busyNames.has(r.name));
      const otherPool = others.length >= 3 ? others : eligibleRefs.filter((r: any) => r.name !== headName);
      const shuffled = [...otherPool].sort(() => Math.random() - 0.5);
      const pickRes = shuffled.find((r: any) => r.role === 'Резервный судья') || shuffled[0];
      resEl.value = pickRes ? pickRes.name : '';
      if (activeVar && varEl && avarEl) {
        const pickVar = shuffled.find((r: any) => r.varRole && r.name !== resEl.value) || shuffled.find((r: any) => r.name !== resEl.value);
        varEl.value = pickVar ? pickVar.name : '';
        const pickAvar = shuffled.find((r: any) => r.name !== resEl.value && r.name !== varEl.value) || shuffled.find((r: any) => r.name !== varEl.value);
        avarEl.value = pickAvar ? pickAvar.name : '';
      } else {
        if (varEl) varEl.value = '';
        if (avarEl) avarEl.value = '';
      }

      updateWarnings();
      __cliCtx.toast('Свободная бригада подобрана (нажмите «Сохранить»)');
    };
  }

  if (saveBtnEl) {
    saveBtnEl.onclick = async () => {
      const activeVar = isVarActive();
      const h = getHeadInfo();
      const a1 = (a1El.value || '').trim();
      const a2 = (a2El.value || '').trim();
      const reserveReferee = (resEl.value || '').trim();
      const varReferee = activeVar ? ((varEl?.value || '').trim()) : '';
      const avarReferee = activeVar ? ((avarEl?.value || '').trim()) : '';
      const force = !!forceEl?.checked;

      saveBtnEl.disabled = true;
      try {
        const payload: any = {
          fid: f.id,
          refereeId: h.refereeId,
          refereeName: h.refereeName,
          assistants: [a1, a2].filter(Boolean),
          reserveReferee,
          varReferee,
          avarReferee,
          force
        };
        if (varToggleEl) payload.varEnabled = activeVar;
        const res = await __cliCtx.api('/admin/fixture/referee', payload);
        const upd = res.fixture || {};
        const patch: any = {
          refereeId: upd.refereeId ?? res.refereeId ?? h.refereeId,
          refereeName: upd.refereeName ?? res.refereeName ?? (h.refereeName || null),
          assistants: upd.assistants ?? res.assistants ?? [a1, a2].filter(Boolean),
          reserveReferee: upd.reserveReferee ?? res.reserveReferee ?? (reserveReferee || null),
          varReferee: activeVar ? (upd.varReferee ?? res.varReferee ?? (varReferee || null)) : null,
          avarReferee: activeVar ? (upd.avarReferee ?? res.avarReferee ?? (avarReferee || null)) : null,
          supportsVar: upd.supportsVar ?? activeVar,
          manualReferees: true
        };
        if (varToggleEl) {
          patch.varEnabled = activeVar;
          if (f.comp === 'friendly_match' || f.comp === 'friendly' || f.comp === 'intra_squad' || f.intraSquad) {
            patch.friendlyVarMode = activeVar ? 'on' : 'off';
          }
        }
        Object.assign(f, patch);
        if (__cliCtx.M?.fixture?.id === f.id) Object.assign(__cliCtx.M.fixture, patch);
        const matchInSt = (__cliCtx.S.st?.fixtures || []).find((x: any) => x.id === f.id);
        if (matchInSt) Object.assign(matchInSt, patch);
        const matchInPool = (window.__adminRefPool?.data?.fixtures || []).find((x: any) => x.id === f.id);
        if (matchInPool) Object.assign(matchInPool, patch);
        const matchInCompPool = (window.__adminRefCompFxCache?.[f.comp]?.fixtures || []).find((x: any) => x.id === f.id);
        if (matchInCompPool) Object.assign(matchInCompPool, patch);
        __cliCtx.toast('Бригада арбитров на матч обновлена!');
        if (onSaved) onSaved(f);
      } catch (err: any) {
        __cliCtx.toast('Ошибка: ' + (err.message || err));
      } finally {
        saveBtnEl.disabled = false;
      }
    };
  }
}
window.openMatchRefereeModal = async function(fixtureOrId: any, onSaved: any) {
  if (__cliCtx.S.me?.role !== 'admin') {
    __cliCtx.toast('Назначение бригады арбитров доступно только администратору');
    return;
  }
  let f = typeof fixtureOrId === 'object' && fixtureOrId ? fixtureOrId : null;
  if (!f && typeof fixtureOrId === 'string') {
    f = (__cliCtx.M?.fixture?.id === fixtureOrId ? __cliCtx.M.fixture : null) || (__cliCtx.S.st?.fixtures || []).find((x: any) => x.id === fixtureOrId);
    if (!f) {
      try {
        const m = await __cliCtx.api('/match/' + fixtureOrId);
        f = m?.fixture;
      } catch (err: any) {
        __cliCtx.toast('Матч не найден');
        return;
      }
    }
  }
  if (!f) {
    __cliCtx.toast('Матч не найден');
    return;
  }

  let pool: any;
  try {
    pool = await window.loadAdminRefereesPool?.(false, { light: true, comp: f.comp });
  } catch (err: any) {
    __cliCtx.toast('Не удалось загрузить список арбитров: ' + (err.message || err));
    return;
  }
  const refs = pool.referees || [];
  const assts = pool.assistants || [];
  const allFx = pool.fixtures || [];
  const homeLogo = f.homeLogo || __cliCtx.teamLogo(f.home);
  const awayLogo = f.awayLogo || __cliCtx.teamLogo(f.away);
  const statusText = f.status === 'done' ? `Сыгран (${f.hg}:${f.ag})` : (f.status === 'live' ? 'Идёт сейчас' : 'Запланирован');
  const statusColor = f.status === 'done' ? '#166534' : (f.status === 'live' ? '#dc2626' : '#2563eb');

  const content = `
    <div style="max-width:640px;width:100%">
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;border-bottom:1px solid var(--line);padding-bottom:10px;gap:10px">
        <div>
          <div style="font-size:12px;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:0.5px">
            ${__cliCtx.e(__cliCtx.compName(f.comp))} · ${__cliCtx.e(f.label || 'Матч')}
          </div>
          <h3 style="margin:2px 0 0;font-size:17px;display:flex;align-items:center;gap:8px;flex-wrap:wrap">
            ${homeLogo ? `<img src="${homeLogo}" alt="" style="width:20px;height:20px;object-fit:contain"/>` : ''}
            <span>${__cliCtx.e(f.homeName || teamName(f.home))}</span>
            <span style="color:var(--muted)">—</span>
            ${awayLogo ? `<img src="${awayLogo}" alt="" style="width:20px;height:20px;object-fit:contain"/>` : ''}
            <span>${__cliCtx.e(f.awayName || teamName(f.away))}</span>
          </h3>
        </div>
        <div style="text-align:right">
          <span style="background:${statusColor}15;color:${statusColor};border:1px solid ${statusColor}40;padding:2px 8px;border-radius:4px;font-size:11.5px;font-weight:700;white-space:nowrap">
            ${statusText}
          </span>
        </div>
      </div>
      ${f.status === 'done' ? `<div style="background:#fffbeb;border:1px solid #fde68a;color:#92400e;padding:8px 12px;border-radius:8px;font-size:12px;margin-bottom:12px">ℹ️ Матч уже завершён — изменение бригады обновит протокол матча, но накопленная ранее сезонная статистика арбитров не пересчитывается.</div>` : ''}
      ${buildRefereeCrewEditorHtml(f, refs, assts, 'ref_modal', allFx)}
      <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:12px">
        <button class="btn alt" id="ref_modal_cancel" type="button">Отмена</button>
        <button class="btn" id="ref_modal_save" type="button" style="background:#0d7b51;color:#fff;font-weight:700">💾 Сохранить бригаду</button>
      </div>
    </div>
  `;

  __cliCtx.modal(content, (mEl: any) => {
    mEl.querySelector('#ref_modal_cancel').onclick = () => mEl.remove();
    bindRefereeCrewEditor(mEl, f, refs, assts, 'ref_modal', mEl.querySelector('#ref_modal_save'), (savedFx: any) => {
      mEl.remove();
      if (onSaved) onSaved(savedFx);
    }, allFx);
  });
};
window.openMatchCommentatorModal = async function(fixtureOrId: any, onSaved: any) {
  if (__cliCtx.S.me?.role !== 'admin') {
    __cliCtx.toast('Настройка комментаторов доступна только администратору');
    return;
  }
  const f = typeof fixtureOrId === 'object' && fixtureOrId ? fixtureOrId : __cliCtx.M?.fixture;
  if (!f) return __cliCtx.toast('Матч не найден');
  let list = Array.isArray(__cliCtx.M?.commentators) && __cliCtx.M.commentators.length ? __cliCtx.M.commentators : null;
  if (!list) {
    try {
      const r = await __cliCtx.api('/commentators');
      list = r?.commentators || [];
    } catch {
      list = [];
    }
  }
  if (!list.length) return __cliCtx.toast('Список комментаторов недоступен');
  const curComm = f.commentator || {};
  const leadId = curComm.id || list[0].id;
  const coId = curComm.coId || 'none';
  const renderOpt = (c: any, sel: any) => `<option value="${__cliCtx.e(c.id)}" ${c.id === sel ? 'selected' : ''}>${__cliCtx.e(c.name)} — ${__cliCtx.e(c.roleTitle)}</option>`;
  const leadGroups = [
    { label: 'Главные вывески (верхний ярус)', items: list.filter((c: any) => c.tier === 'top' && c.canLead !== false) },
    { label: 'Вся сетка тура', items: list.filter((c: any) => c.tier === 'grid' && c.canLead !== false) },
    { label: 'Середина и низ таблицы', items: list.filter((c: any) => c.tier === 'lower' && c.canLead !== false) },
    { label: 'Северный Кавказ (Ахмат, Динамо Мх)', items: list.filter((c: any) => c.tier === 'caucasus' && c.canLead !== false) },
    { label: 'Прочие комментаторы', items: list.filter((c: any) => !['top', 'grid', 'lower', 'caucasus'].includes(c.tier) && (c.canLead !== false || c.id === leadId)) }
  ].filter((g: any) => g.items.length);
  const optHtml = (sel: any) => leadGroups.map((g: any) => `<optgroup label="${__cliCtx.e(g.label)}">${g.items.map((c: any) => renderOpt(c, sel)).join('')}</optgroup>`).join('');
  const secondCore = list.filter((c: any) => c.tier === 'second');
  const dualVoices = list.filter((c: any) => c.tier !== 'second' && c.tier !== 'caucasus' && c.canCo);
  const caucasusVoices = list.filter((c: any) => c.tier === 'caucasus');
  const otherVoices = list.filter((c: any) => c.tier !== 'second' && c.tier !== 'caucasus' && !c.canCo);
  const coGroups = [
    { label: 'Вторые голоса (напарники в кабине)', items: [...secondCore, ...dualVoices] },
    { label: 'Северный Кавказ (Ахмат, Динамо Мх)', items: caucasusVoices },
    { label: 'Другие комментаторы (для дуэта)', items: otherVoices }
  ].filter((g: any) => g.items.length);
  const coOptHtml = (sel: any) => `<option value="none" ${sel === 'none' ? 'selected' : ''}>Соло-эфир (один комментатор в кабине)</option>` +
    coGroups.map((g: any) => `<optgroup label="${__cliCtx.e(g.label)}">${g.items.map((c: any) => renderOpt(c, sel)).join('')}</optgroup>`).join('');
  const content = `
    <div style="max-width:580px;width:100%">
      <div style="display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid var(--line);padding-bottom:10px;margin-bottom:12px;gap:8px;flex-wrap:wrap">
        <div>
          <div style="font-size:11px;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:.5px">Эфирная кабина</div>
          <h3 style="margin:2px 0 0">🎙️ Комментаторы трансляции</h3>
        </div>
        <span class="tag">${__cliCtx.e(f.homeName)} — ${__cliCtx.e(f.awayName)}</span>
      </div>
      ${curComm.assignmentReason ? `<div class="small muted" style="margin-bottom:10px">Текущий подбор: <b>${__cliCtx.e(curComm.assignmentReason)}</b></div>` : ''}
      ${f.status !== 'scheduled' ? '<div class="warn" style="margin-bottom:10px;font-size:12.5px">Для уже сгенерированного матча смена комментатора обновит подпись эфира (текст новых матчей пишется под выбранный стиль с начала симуляции).</div>' : ''}
      <div style="margin-bottom:10px">
        <label class="small" style="font-weight:700;display:block;margin-bottom:4px">Основной комментатор</label>
        <select id="comm_lead_sel" style="width:100%">${optHtml(leadId)}</select>
        <div id="comm_lead_desc" class="small muted" style="margin-top:4px"></div>
      </div>
      <div style="margin-bottom:14px">
        <label class="small" style="font-weight:700;display:block;margin-bottom:4px">Второй голос в кабине (полноценный напарник)</label>
        <select id="comm_co_sel" style="width:100%">${coOptHtml(coId)}</select>
        <div id="comm_co_desc" class="small muted" style="margin-top:4px"></div>
      </div>
      <div style="display:flex;gap:8px;justify-content:space-between;flex-wrap:wrap">
        <button id="comm_auto_btn" type="button" class="btn alt sm">🎲 Автовыбор</button>
        <div style="display:flex;gap:8px">
          <button id="comm_cancel_btn" type="button" class="btn alt">Отмена</button>
          <button id="comm_save_btn" type="button" class="btn">💾 Сохранить</button>
        </div>
      </div>
    </div>`;
  __cliCtx.modal(content, (mEl: any) => {
    const sLead = mEl.querySelector('#comm_lead_sel');
    const sCo = mEl.querySelector('#comm_co_sel');
    const dLead = mEl.querySelector('#comm_lead_desc');
    const dCo = mEl.querySelector('#comm_co_desc');
    const updDesc = () => {
      const c1 = list.find((x: any) => x.id === sLead.value);
      const c2 = list.find((x: any) => x.id === sCo.value);
      dLead.textContent = c1 ? `${c1.badge ? '[' + c1.badge + '] ' : ''}${c1.styleSummary}` : '';
      dCo.textContent = sCo.value === 'none'
        ? 'Эфир ведёт один комментатор в авторской манере.'
        : (c2 && c2.id === sLead.value ? 'Выберите другого напарника для дуэта (или соло).' : (c2 ? `${c2.badge ? '[' + c2.badge + '] ' : ''}${c2.styleSummary}` : ''));
    };
    sLead.onchange = updDesc;
    sCo.onchange = updDesc;
    updDesc();
    mEl.querySelector('#comm_cancel_btn').onclick = () => mEl.remove();
    mEl.querySelector('#comm_auto_btn').onclick = async () => {
      try {
        const res = await __cliCtx.api('/admin/fixture/commentator', { id: f.id, auto: true });
        if (res?.fixture?.commentator && __cliCtx.M?.fixture) __cliCtx.M.fixture.commentator = res.fixture.commentator;
        __cliCtx.toast('Назначен автоматический подбор комментатора');
        mEl.remove();
        if (onSaved) onSaved(res?.fixture);
      } catch (err: any) { __cliCtx.toast('Ошибка: ' + (err.message || err)); }
    };
    mEl.querySelector('#comm_save_btn').onclick = async () => {
      try {
        const res = await __cliCtx.api('/admin/fixture/commentator', {
          id: f.id,
          commentatorId: sLead.value,
          coCommentatorId: sCo.value
        });
        if (res?.fixture?.commentator && __cliCtx.M?.fixture) __cliCtx.M.fixture.commentator = res.fixture.commentator;
        __cliCtx.toast('Комментаторы матча обновлены');
        mEl.remove();
        if (onSaved) onSaved(res?.fixture);
      } catch (err: any) { __cliCtx.toast('Ошибка: ' + (err.message || err)); }
    };
  });
};
const teamName = (id: any) => (__cliCtx.S.st?.teams?.find((t: any) => t.id === id) || {}).name || '?';
function maybeShowSeasonBreakModal() {
  const sb = __cliCtx.S.st?.seasonBreak;
  if (!sb?.active || !sb?.eventId) return;
  const storageKey = 'wfoh_seen_break_' + sb.eventId;
  try {
    if (localStorage.getItem(storageKey)) return;
    localStorage.setItem(storageKey, '1');
  } catch {}
  const isWinter = sb.type === 'winter';
  const icon = isWinter ? '❄️' : '☀️';
  const accent = isWinter ? '#0284c7' : '#d97706';
  const bg = isWinter ? 'linear-gradient(135deg,#082f49 0%,#0369a1 100%)' : 'linear-gradient(135deg,#14532d 0%,#b45309 100%)';
  const twOpen = !!__cliCtx.S.st?.transferWindow?.isOpen;
  __cliCtx.modal(`
    <div style="max-width:520px">
      <div style="background:${bg};color:#fff;border-radius:12px;padding:18px 20px;margin-bottom:14px">
        <div style="font-size:11px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;opacity:.9;margin-bottom:6px">${icon} Официальное объявление лиги · Сезон ${__cliCtx.e(sb.season || __cliCtx.S.st?.season || '')}</div>
        <h2 style="margin:0 0 6px;color:#fff;font-size:20px">${__cliCtx.e(sb.title || (isWinter ? 'Зимняя пауза официально началась!' : 'Летняя пауза официально началась!'))}</h2>
        <p style="margin:0;font-size:13.5px;line-height:1.45;color:rgba(255,255,255,0.92)">${__cliCtx.e(sb.subtitle || '')}</p>
      </div>
      <div class="panel" style="background:#f8fafc;margin-bottom:12px;padding:12px 14px">
        <div class="small" style="display:flex;flex-direction:column;gap:6px">
          <div>📅 <b>Период паузы:</b> ${fmtD(sb.startDate)} — ${fmtD(sb.endDate)}${sb.durationDays ? ` (${sb.durationDays} дн.)` : ''}</div>
          <div>🏕️ <b>Сборы и турниры:</b> открыты в верхнем меню для всех клубов</div>
          <div>🔄 <b>Трансферное окно:</b> <b style="color:${twOpen ? '#15803d' : '#475569'}">${twOpen ? 'Открыто' : 'По регламенту'}</b></div>
        </div>
      </div>
      <div class="row sp" style="gap:8px;flex-wrap:wrap">
        <div class="row" style="gap:8px;flex-wrap:wrap">
          <a href="#/tournaments" class="btn" id="sb_modal_camps" style="background:${accent};color:#fff;font-weight:700">${icon} Сборы и турниры</a>
          <a href="#/transfers" class="btn alt" id="sb_modal_transfers">🔄 Трансферы</a>
        </div>
        <button type="button" class="btn alt" id="sb_modal_close">Понятно</button>
      </div>
    </div>
  `, (mEl: any, close: any) => {
    mEl.querySelector('#sb_modal_close').onclick = close;
    mEl.querySelector('#sb_modal_camps').onclick = close;
    mEl.querySelector('#sb_modal_transfers').onclick = close;
  });
}
function openStartSeasonBreakModal(type: any, sb: any, onDone: any) {
  const isWinter = type !== 'summer';
  const win = isWinter ? (sb?.winterWindow || {}) : (sb?.summerWindow || {});
  const cfg = isWinter ? (sb?.winterConfig || { afterRound: 18, durationDays: 76 }) : (sb?.summerConfig || { afterRound: 30, durationDays: 38 });
  const curSeason = __cliCtx.S.st?.season || '2026/27';
  const gNow = __cliCtx.S.st?.gameDate || sb?.currentGameDate || '';
  const defDays = Math.max(1, Math.min(240, Number(cfg.durationDays || win.durationDays || (isWinter ? 76 : 38))));
  const defStart = win.start || gNow || (isWinter ? '2026-12-14' : '2027-05-31');
  const defEnd = addDaysStr(defStart, defDays - 1);
  const defTitle = isWinter
    ? `Официальная зимняя пауза в РПЛ · Сезон ${curSeason}`
    : `Официальная летняя пауза и межсезонье · Сезон ${curSeason}`;
  const defSub = isWinter
    ? `После ${cfg.afterRound || 18}-го тура наступает зимняя пауза на ${defDays} дн. Открыты сборы, турниры, спарринги и трансферное окно.`
    : `После ${cfg.afterRound || 30}-го тура наступает летняя пауза на ${defDays} дн. Время сборов, межсезонных турниров, спаррингов и трансферов.`;

  __cliCtx.modal(`
    <div style="max-width:560px">
      <div class="row sp" style="margin-bottom:10px">
        <h3 style="margin:0">${isWinter ? '❄️ Официально начать зимнюю паузу' : '☀️ Официально начать летнюю паузу'}</h3>
        <button type="button" class="btn alt sm" id="sb_st_x">✕</button>
      </div>
      <p class="small muted" style="margin-top:0">
        Задано по настройкам: <b>после ${Number(cfg.afterRound || (isWinter ? 18 : 30))}-го тура</b> · длительность <b>${defDays} дн.</b> При необходимости скорректируйте даты и длительность перед запуском.
      </p>
      <label class="small"><b>Заголовок объявления</b></label>
      <input id="sb_st_title" value="${__cliCtx.e(defTitle)}" style="width:100%;margin-bottom:10px">
      <label class="small"><b>Текст объявления для клубов и главной</b></label>
      <textarea id="sb_st_sub" rows="3" style="width:100%;margin-bottom:10px">${__cliCtx.e(defSub)}</textarea>
      <div class="grid g3" style="gap:10px;margin-bottom:10px">
        <div>
          <label class="small"><b>Дата начала (игровая)</b></label>
          <input type="date" id="sb_st_from" value="${__cliCtx.e(defStart)}" style="width:100%">
        </div>
        <div>
          <label class="small"><b>Сколько дней длится</b></label>
          <input type="number" id="sb_st_days" min="1" max="240" value="${defDays}" style="width:100%">
        </div>
        <div>
          <label class="small"><b>Дата окончания</b></label>
          <input type="date" id="sb_st_to" value="${__cliCtx.e(defEnd)}" style="width:100%">
        </div>
      </div>
      <div class="panel" style="background:#f8fafc;padding:10px 12px;margin-bottom:12px;display:flex;flex-direction:column;gap:6px">
        <label class="small" style="display:flex;align-items:center;gap:8px;cursor:pointer;margin:0"><input type="checkbox" id="sb_opt_tw" checked style="width:auto"><span>Открыть трансферное окно</span></label>
        <label class="small" style="display:flex;align-items:center;gap:8px;cursor:pointer;margin:0"><input type="checkbox" id="sb_opt_camps" checked style="width:auto"><span>Показать вкладку «Сборы и турниры» в верхнем меню всем</span></label>
        <label class="small" style="display:flex;align-items:center;gap:8px;cursor:pointer;margin:0"><input type="checkbox" id="sb_opt_clubs" checked style="width:auto"><span>Отправить официальное уведомление всем клубам</span></label>
        <label class="small" style="display:flex;align-items:center;gap:8px;cursor:pointer;margin:0"><input type="checkbox" id="sb_opt_tg" checked style="width:auto"><span>Опубликовать объявление в Telegram (если подключён)</span></label>
      </div>
      <div class="row sp" style="justify-content:flex-end;gap:8px">
        <button type="button" class="btn alt" id="sb_st_cancel">Отмена</button>
        <button type="button" class="btn" id="sb_st_go" style="background:${isWinter ? '#0284c7' : '#d97706'};color:#fff;font-weight:700">${isWinter ? '❄️ Официально начать зиму' : '☀️ Официально начать лето'}</button>
      </div>
    </div>
  `, (mEl: any, close: any) => {
    const fromEl = mEl.querySelector('#sb_st_from');
    const daysEl = mEl.querySelector('#sb_st_days');
    const toEl = mEl.querySelector('#sb_st_to');
    const syncEndFromDays = () => {
      const f = fromEl?.value;
      const d = Math.max(1, Math.min(240, parseInt(daysEl?.value || '1', 10) || 1));
      if (f && toEl) toEl.value = addDaysStr(f, d - 1);
    };
    const syncDaysFromEnd = () => {
      const f = fromEl?.value;
      const t = toEl?.value;
      if (f && t && daysEl) {
        const diff = Math.round((new Date(t + 'T12:00:00Z').getTime() - new Date(f + 'T12:00:00Z').getTime()) / 86400000) + 1;
        daysEl.value = String(Math.max(1, Math.min(240, diff || 1)));
      }
    };
    if (fromEl) fromEl.addEventListener('change', syncEndFromDays);
    if (daysEl) daysEl.addEventListener('input', syncEndFromDays);
    if (toEl) toEl.addEventListener('change', syncDaysFromEnd);

    mEl.querySelector('#sb_st_x').onclick = close;
    mEl.querySelector('#sb_st_cancel').onclick = close;
    mEl.querySelector('#sb_st_go').onclick = async (ev: any) => {
      const btn = ev.currentTarget;
      btn.disabled = true;
      const r = await __cliCtx.act(() => __cliCtx.api('/admin/season-break/start', {
        type: isWinter ? 'winter' : 'summer',
        title: mEl.querySelector('#sb_st_title')?.value || '',
        subtitle: mEl.querySelector('#sb_st_sub')?.value || '',
        startDate: fromEl?.value || defStart,
        endDate: toEl?.value || defEnd,
        durationDays: Math.max(1, Math.min(240, parseInt(daysEl?.value || String(defDays), 10) || defDays)),
        openTransferWindow: !!mEl.querySelector('#sb_opt_tw')?.checked,
        enableCampsTab: !!mEl.querySelector('#sb_opt_camps')?.checked,
        notifyClubs: !!mEl.querySelector('#sb_opt_clubs')?.checked,
        notifyTg: !!mEl.querySelector('#sb_opt_tg')?.checked
      }), isWinter ? '❄️ Зимняя пауза официально началась!' : '☀️ Летняя пауза официально началась!');
      if (r) {
        close();
        if (typeof onDone === 'function') await onDone(r);
      } else {
        btn.disabled = false;
      }
    };
  });
}
function openEndSeasonBreakModal(sb: any, onDone: any) {
  const isWinter = sb?.type !== 'summer';
  __cliCtx.modal(`
    <div style="max-width:480px">
      <div class="row sp" style="margin-bottom:10px">
        <h3 style="margin:0">▶ Завершить ${isWinter ? 'зимнюю' : 'летнюю'} паузу</h3>
        <button type="button" class="btn alt sm" id="sb_en_x">✕</button>
      </div>
      <p class="small muted" style="margin-top:0">Пауза будет официально закрыта, а сезон вернётся к регулярным матчам.</p>
      <div class="panel" style="background:#f8fafc;padding:10px 12px;margin-bottom:12px;display:flex;flex-direction:column;gap:6px">
        <label class="small" style="display:flex;align-items:center;gap:8px;cursor:pointer;margin:0"><input type="checkbox" id="sb_en_tw" style="width:auto"><span>Закрыть трансферное окно</span></label>
        <label class="small" style="display:flex;align-items:center;gap:8px;cursor:pointer;margin:0"><input type="checkbox" id="sb_en_camps" style="width:auto"><span>Скрыть вкладку «Сборы и турниры» из верхнего меню</span></label>
        <label class="small" style="display:flex;align-items:center;gap:8px;cursor:pointer;margin:0"><input type="checkbox" id="sb_en_clubs" checked style="width:auto"><span>Уведомить клубы о возобновлении сезона</span></label>
        <label class="small" style="display:flex;align-items:center;gap:8px;cursor:pointer;margin:0"><input type="checkbox" id="sb_en_tg" checked style="width:auto"><span>Отправить сообщение в Telegram</span></label>
      </div>
      <div class="row sp" style="justify-content:flex-end;gap:8px">
        <button type="button" class="btn alt" id="sb_en_cancel">Отмена</button>
        <button type="button" class="btn red" id="sb_en_go">▶ Завершить паузу</button>
      </div>
    </div>
  `, (mEl: any, close: any) => {
    mEl.querySelector('#sb_en_x').onclick = close;
    mEl.querySelector('#sb_en_cancel').onclick = close;
    mEl.querySelector('#sb_en_go').onclick = async (ev: any) => {
      const btn = ev.currentTarget;
      btn.disabled = true;
      const r = await __cliCtx.act(() => __cliCtx.api('/admin/season-break/end', {
        closeTransferWindow: !!mEl.querySelector('#sb_en_tw')?.checked,
        hideCampsTab: !!mEl.querySelector('#sb_en_camps')?.checked,
        notifyClubs: !!mEl.querySelector('#sb_en_clubs')?.checked,
        notifyTg: !!mEl.querySelector('#sb_en_tg')?.checked
      }), 'Пауза официально завершена — сезон возобновлён!');
      if (r) {
        close();
        if (typeof onDone === 'function') await onDone(r);
      } else {
        btn.disabled = false;
      }
    };
  });
}
function renderSeasonBreakAdminCardHtml(sb: any) {
  const active = !!sb?.active;
  const isWinter = sb?.type === 'winter';
  const cls = active ? (isWinter ? 'is-winter' : 'is-summer') : '';
  const prog = sb?.progress || { autumnDone: 0, autumnTotal: 0, fullRplDone: 0, fullRplTotal: 0 };
  const wCfg = sb?.winterConfig || { enabled: true, afterRound: 18, durationDays: 76 };
  const sCfg = sb?.summerConfig || { enabled: true, afterRound: 30, durationDays: 38 };
  return `
    <div class="sb-admin-card ${cls}" id="adm_sb_card">
      <div class="row sp" style="gap:12px;flex-wrap:wrap;align-items:flex-start;margin-bottom:12px">
        <div style="flex:1;min-width:260px">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:4px">
            <h3 style="margin:0">❄️ Зимняя и ☀️ Летняя паузы (настройка вручную)</h3>
            ${active
              ? `<span class="tag" style="background:${isWinter ? '#0284c7' : '#d97706'};color:#fff;border-color:transparent;font-weight:700">${isWinter ? '❄️ Зимняя пауза активна' : '☀️ Летняя пауза активна'}</span>`
              : `<span class="tag">Официальная пауза не запущена</span>`}
          </div>
          ${active ? `
            <div style="font-weight:700;font-size:14px;color:var(--deep);margin-bottom:3px">${__cliCtx.e(sb.title)}</div>
            <div class="small muted">${__cliCtx.e(sb.subtitle)}</div>
            <div class="small" style="margin-top:5px">📅 Период: <b>${fmtD(sb.startDate)} — ${fmtD(sb.endDate)}</b> (${sb.durationDays || '—'} дн.) · Запуск: <b>${sb.startedBy === 'auto' ? 'автоматически после тура' : 'администратором'}</b></div>
          ` : `
            <div class="small muted">
              Прогресс РПЛ: до ${wCfg.afterRound}-го тура <b>${prog.autumnDone}/${prog.autumnTotal || 0}</b> игр · Весь сезон <b>${prog.fullRplDone}/${prog.fullRplTotal || 240}</b> игр
            </div>
            ${sb?.recommendedReason ? `<div class="small" style="margin-top:4px;color:#0369a1;font-weight:600">💡 ${__cliCtx.e(sb.recommendedReason)}</div>` : ''}
          `}
        </div>
        <div class="row" style="gap:8px;flex-wrap:wrap">
          ${active
            ? `<button type="button" class="btn red" id="adm_sb_end">▶ Завершить паузу</button>`
            : `
              <button type="button" class="btn" id="adm_sb_start_winter" style="background:#0284c7;color:#fff;font-weight:700">❄️ Начать зиму сейчас</button>
              <button type="button" class="btn" id="adm_sb_start_summer" style="background:#d97706;color:#fff;font-weight:700">☀️ Начать лето сейчас</button>
            `}
        </div>
      </div>

      <div class="grid g2" style="gap:10px;margin-bottom:10px">
        <div class="panel" style="margin:0;padding:12px;background:#f0f9ff;border:1px solid #bae6fd">
          <div class="row sp" style="margin-bottom:8px">
            <b style="color:#0369a1;font-size:13.5px">❄️ Зимняя пауза</b>
            <label class="small" style="display:inline-flex;align-items:center;gap:5px;cursor:pointer;margin:0">
              <input type="checkbox" id="adm_sb_w_en" ${wCfg.enabled !== false ? 'checked' : ''} style="width:auto">
              <span>Включена</span>
            </label>
          </div>
          <div class="grid g2" style="gap:8px">
            <div>
              <label class="small"><b>После какого тура</b></label>
              <input type="number" id="adm_sb_w_round" min="1" max="29" value="${Number(wCfg.afterRound || 18)}" style="width:100%">
            </div>
            <div>
              <label class="small"><b>Сколько дней длится</b></label>
              <input type="number" id="adm_sb_w_days" min="1" max="240" value="${Number(wCfg.durationDays || 76)}" style="width:100%">
            </div>
          </div>
          <div class="small" id="adm_sb_w_preview" style="margin-top:8px;color:#0c4a6e;font-weight:600"></div>
        </div>

        <div class="panel" style="margin:0;padding:12px;background:#fffbeb;border:1px solid #fde68a">
          <div class="row sp" style="margin-bottom:8px">
            <b style="color:#b45309;font-size:13.5px">☀️ Летняя пауза</b>
            <label class="small" style="display:inline-flex;align-items:center;gap:5px;cursor:pointer;margin:0">
              <input type="checkbox" id="adm_sb_s_en" ${sCfg.enabled !== false ? 'checked' : ''} style="width:auto">
              <span>Включена</span>
            </label>
          </div>
          <div class="grid g2" style="gap:8px">
            <div>
              <label class="small"><b>После какого тура</b></label>
              <input type="number" id="adm_sb_s_round" min="1" max="30" value="${Number(sCfg.afterRound || 30)}" style="width:100%">
            </div>
            <div>
              <label class="small"><b>Сколько дней длится</b></label>
              <input type="number" id="adm_sb_s_days" min="1" max="240" value="${Number(sCfg.durationDays || 38)}" style="width:100%">
            </div>
          </div>
          <div class="small" id="adm_sb_s_preview" style="margin-top:8px;color:#78350f;font-weight:600"></div>
        </div>
      </div>

      <div class="row sp" style="gap:10px;flex-wrap:wrap;padding-top:8px;border-top:1px solid rgba(15,23,42,0.08)">
        <div style="display:flex;flex-direction:column;gap:4px">
          <label class="small" style="display:inline-flex;align-items:center;gap:6px;cursor:pointer;margin:0">
            <input type="checkbox" id="adm_sb_reschedule" checked style="width:auto">
            <span>Сдвинуть календарь несыгранных туров под заданные паузы</span>
          </label>
          <label class="small muted" style="display:inline-flex;align-items:center;gap:6px;cursor:pointer;margin:0">
            <input type="checkbox" id="adm_sb_autostart" ${sb?.autoStart !== false ? 'checked' : ''} style="width:auto">
            <span>Официально запускать паузу автоматически, когда завершится указанный тур</span>
          </label>
        </div>
        <button type="button" class="btn" id="adm_sb_save_cfg" style="font-weight:700">💾 Сохранить паузы и обновить календарь</button>
      </div>
    </div>
  `;
}
function bindSeasonBreakAdminCard(rootEl: any, sb: any, onDone: any) {
  if (!rootEl) return;
  const wBtn = rootEl.querySelector('#adm_sb_start_winter');
  const sBtn = rootEl.querySelector('#adm_sb_start_summer');
  const eBtn = rootEl.querySelector('#adm_sb_end');
  const saveBtn = rootEl.querySelector('#adm_sb_save_cfg');

  const wEnEl = rootEl.querySelector('#adm_sb_w_en');
  const wRoundEl = rootEl.querySelector('#adm_sb_w_round');
  const wDaysEl = rootEl.querySelector('#adm_sb_w_days');
  const wPrevEl = rootEl.querySelector('#adm_sb_w_preview');

  const sEnEl = rootEl.querySelector('#adm_sb_s_en');
  const sRoundEl = rootEl.querySelector('#adm_sb_s_round');
  const sDaysEl = rootEl.querySelector('#adm_sb_s_days');
  const sPrevEl = rootEl.querySelector('#adm_sb_s_preview');

  const reschEl = rootEl.querySelector('#adm_sb_reschedule');
  const autoCb = rootEl.querySelector('#adm_sb_autostart');

  const roundDates = sb?.rplRoundDates || {};
  const estimateRoundEnd = (roundNum: any, extraShiftDays: any = 0) => {
    const r = Math.max(1, Math.min(30, parseInt(roundNum, 10) || 1));
    if (roundDates[r]) return addDaysStr(roundDates[r], extraShiftDays);
    const keys = Object.keys(roundDates).map(Number).filter(Boolean).sort((a: any, b: any) => a - b);
    if (keys.length) {
      const lastK = keys[keys.length - 1];
      return addDaysStr(roundDates[lastK], (r - lastK) * 7 + extraShiftDays);
    }
    return sb?.winterWindow?.start ? addDaysStr(sb.winterWindow.start, -1 + extraShiftDays) : '2026-12-13';
  };

  const updatePreviews = () => {
    const wEn = wEnEl ? !!wEnEl.checked : true;
    const wR = Math.max(1, Math.min(29, parseInt(wRoundEl?.value || '18', 10) || 18));
    const wD = Math.max(1, Math.min(240, parseInt(wDaysEl?.value || '76', 10) || 76));
    const oldWinDays = Number(sb?.winterConfig?.durationDays || 76);
    const oldWinRound = Number(sb?.winterConfig?.afterRound || 18);

    if (wPrevEl) {
      if (!wEn) {
        wPrevEl.innerHTML = '<span class="muted">Зимняя пауза отключена</span>';
      } else {
        const wAnchor = estimateRoundEnd(wR, 0);
        const wStart = addDaysStr(wAnchor, 1);
        const wEnd = addDaysStr(wStart, wD - 1);
        wPrevEl.innerHTML = `📅 После ${wR}-го тура: <b>${fmtD(wStart)} — ${fmtD(wEnd)}</b> (${wD} дн.)`;
      }
    }

    const sEn = sEnEl ? !!sEnEl.checked : true;
    const sR = Math.max(1, Math.min(30, parseInt(sRoundEl?.value || '30', 10) || 30));
    const sD = Math.max(1, Math.min(240, parseInt(sDaysEl?.value || '38', 10) || 38));
    if (sPrevEl) {
      if (!sEn) {
        sPrevEl.innerHTML = '<span class="muted">Летняя пауза отключена</span>';
      } else {
        let extraShift = 0;
        if (reschEl?.checked && sR > wR && sR > oldWinRound) {
          extraShift = (wEn ? wD : 0) - (sb?.winterConfig?.enabled !== false ? oldWinDays : 0);
        }
        const sAnchor = estimateRoundEnd(sR, extraShift);
        const sStart = addDaysStr(sAnchor, 1);
        const sEnd = addDaysStr(sStart, sD - 1);
        sPrevEl.innerHTML = `📅 После ${sR}-го тура: <b>${fmtD(sStart)} — ${fmtD(sEnd)}</b> (${sD} дн.)`;
      }
    }
  };

  [wEnEl, wRoundEl, wDaysEl, sEnEl, sRoundEl, sDaysEl, reschEl].forEach((el: any) => {
    if (!el) return;
    el.addEventListener('input', updatePreviews);
    el.addEventListener('change', updatePreviews);
  });
  updatePreviews();

  const buildCurrentSb = () => ({
    ...sb,
    winterConfig: {
      enabled: wEnEl ? !!wEnEl.checked : true,
      afterRound: Math.max(1, Math.min(29, parseInt(wRoundEl?.value || '18', 10) || 18)),
      durationDays: Math.max(1, Math.min(240, parseInt(wDaysEl?.value || '76', 10) || 76))
    },
    summerConfig: {
      enabled: sEnEl ? !!sEnEl.checked : true,
      afterRound: Math.max(1, Math.min(30, parseInt(sRoundEl?.value || '30', 10) || 30)),
      durationDays: Math.max(1, Math.min(240, parseInt(sDaysEl?.value || '38', 10) || 38))
    }
  });

  if (wBtn) wBtn.onclick = () => openStartSeasonBreakModal('winter', buildCurrentSb(), onDone);
  if (sBtn) sBtn.onclick = () => openStartSeasonBreakModal('summer', buildCurrentSb(), onDone);
  if (eBtn) eBtn.onclick = () => openEndSeasonBreakModal(sb, onDone);

  if (saveBtn) {
    saveBtn.onclick = async () => {
      saveBtn.disabled = true;
      const cur = buildCurrentSb();
      const rescheduleFixtures = reschEl ? !!reschEl.checked : true;
      const autoStart = autoCb ? !!autoCb.checked : true;
      const r = await __cliCtx.act(
        () => __cliCtx.api('/admin/season-break/config', {
          autoStart,
          rescheduleFixtures,
          winterConfig: cur.winterConfig,
          summerConfig: cur.summerConfig
        }),
        rescheduleFixtures ? 'Паузы сохранены, календарь пересчитан!' : 'Настройки пауз сохранены!'
      );
      saveBtn.disabled = false;
      if (r) {
        if (__cliCtx.S.st && r.seasonBreak) __cliCtx.S.st.seasonBreak = r.seasonBreak;
        __cliCtx.drawChrome();
        if (typeof onDone === 'function') await onDone(r);
      }
    };
  }
}
function openClubReputationModal({ team, fanPoints, onSaved }: any) {
  if (!team) return;
  const curRep = Math.max(1, Math.min(100, Math.round(Number(team.reputation ?? 60))));
  const curFan = Math.max(10, Math.min(100, Math.round(Number(fanPoints ?? team.fanPoints ?? 35))));
  __cliCtx.modal(`
    <h3>⭐ Репутация клуба: ${__cliCtx.e(team.name)}</h3>
    <p class="muted small" style="margin-top:0">Репутация (1–100) влияет на силу команды в симуляции, привлекательность для игроков и прогноз посещаемости.</p>
    <div class="row" style="gap:10px;flex-wrap:wrap">
      <div style="flex:1;min-width:170px">
        <label>Репутация клуба (1–100)</label>
        <input type="number" id="m_rep_val" min="1" max="100" step="1" value="${curRep}">
      </div>
      <div style="flex:1;min-width:170px">
        <label>Народный рейтинг (10–100)</label>
        <input type="number" id="m_fan_val" min="10" max="100" step="1" value="${curFan}">
      </div>
    </div>
    <div class="row" style="gap:6px;flex-wrap:wrap;margin-top:8px">
      <span class="small muted">Быстро репутация:</span>
      ${[40, 55, 65, 75, 85, 92].map((v: any) => `<button type="button" class="btn alt sm" data-rep-preset="${v}">${v}</button>`).join('')}
    </div>
    <div class="row" style="gap:8px;justify-content:flex-end;margin-top:14px">
      <button type="button" class="btn alt" id="m_rep_cancel">Отмена</button>
      <button type="button" class="btn" id="m_rep_save">Сохранить</button>
    </div>
  `, (m: any) => {
    m.querySelectorAll('[data-rep-preset]').forEach((btn: any) => {
      btn.onclick = () => {
        const inp = m.querySelector('#m_rep_val');
        if (inp) inp.value = btn.dataset.repPreset;
      };
    });
    m.querySelector('#m_rep_cancel').onclick = () => m.remove();
    m.querySelector('#m_rep_save').onclick = async () => {
      const repVal = Number(m.querySelector('#m_rep_val')?.value);
      const fanVal = Number(m.querySelector('#m_fan_val')?.value);
      if (!Number.isFinite(repVal) || repVal < 1 || repVal > 100) return __cliCtx.toast('Укажите репутацию от 1 до 100', true);
      if (!Number.isFinite(fanVal) || fanVal < 10 || fanVal > 100) return __cliCtx.toast('Укажите народный рейтинг от 10 до 100', true);
      const btn = m.querySelector('#m_rep_save');
      if (btn) btn.disabled = true;
      const r = await __cliCtx.act(() => __cliCtx.api('/admin/team-reputation', {
        teamId: team.id,
        reputation: Math.round(repVal),
        fanPoints: Math.round(fanVal)
      }), (res: any) => res?.message || 'Репутация обновлена');
      if (r) {
        m.remove();
        await __cliCtx.loadState();
        if (typeof onSaved === 'function') await onSaved(r);
      } else if (btn) {
        btn.disabled = false;
      }
    };
  });
}
}
