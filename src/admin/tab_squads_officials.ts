import type { AdminTabRuntime } from './admin_shared.ts';

export async function renderAdminSquadsOfficialsTab(rt: AdminTabRuntime): Promise<void> {
  const { __cliCtx, ov, T, ab, re, renderSeq, isAlive } = rt;
  if (__cliCtx.AT === 'players') {
    const isNatPlTeam = (t: any) => !!(t && (t.national || t.nationalForeign || String(t.id || '').startsWith('tm_nt') || t.comp === 'national' || t.comp === 'national_u21'));
    const natTeams = T.filter(isNatPlTeam);
    const realTeams = T.filter((t: any) => !isNatPlTeam(t));
    const euTeams = realTeams.filter((t: any) => t.comp === 'europe');
    const ruTeams = realTeams.filter((t: any) => t.comp !== 'europe');
    const buildFilterClubOpts = (sel: any) => `
      <option value="" ${sel === '' ? 'selected' : ''}>Все команды и игроки</option>
      <option value="__europe__" ${sel === '__europe__' ? 'selected' : ''}>🌍 Вся Европа (клубы + пул)</option>
      <option value="__abroad_pool__" ${sel === '__abroad_pool__' ? 'selected' : ''}>🌍 Просто «Европа» (вне клубов)</option>
      <option value="__national__" ${sel === '__national__' ? 'selected' : ''}>🏳️ Игроки сборных</option>
      <option value="__free__" ${sel === '__free__' ? 'selected' : ''}>🆓 Свободные агенты (без клуба)</option>
      ${natTeams.length ? `<optgroup label="🏳️ Сборные">${natTeams.map((t: any) => `<option value="${t.id}" ${sel === t.id ? 'selected' : ''}>🏳️ ${__cliCtx.e(t.name)}</option>`).join('')}</optgroup>` : ''}
      ${euTeams.length ? `<optgroup label="🌍 Созданные клубы (Европа)">${euTeams.map((t: any) => `<option value="${t.id}" ${sel === t.id ? 'selected' : ''}>🌍 ${__cliCtx.e(t.name)}</option>`).join('')}</optgroup>` : ''}
      <optgroup label="🏆 Клубы России и Медиалиги">${ruTeams.map((t: any) => `<option value="${t.id}" ${sel === t.id ? 'selected' : ''}>${__cliCtx.e(t.name)}</option>`).join('')}</optgroup>
    `;
    const buildPlayerTargetOpts = (selTeamId: any, isAbroadPool: any) => {
      const selVal = selTeamId ? selTeamId : (isAbroadPool ? '__europe__' : '');
      return `
        <option value="" ${selVal === '' ? 'selected' : ''}>🆓 Без клуба (свободный агент)</option>
        <option value="__europe__" ${selVal === '__europe__' ? 'selected' : ''}>🌍 Европа (зарубежный пул / свой зарубежный клуб)</option>
        ${natTeams.length ? `<optgroup label="🏳️ Сборные">${natTeams.map((t: any) => `<option value="${t.id}" ${selVal === t.id ? 'selected' : ''}>🏳️ ${__cliCtx.e(t.name)}${t.country ? ` (${__cliCtx.e(t.country)})` : ''}</option>`).join('')}</optgroup>` : ''}
        ${euTeams.length ? `<optgroup label="🌍 Созданные клубы (Европа)">${euTeams.map((t: any) => `<option value="${t.id}" ${selVal === t.id ? 'selected' : ''}>🌍 ${__cliCtx.e(t.name)}${t.country ? ` (${__cliCtx.e(t.country)})` : ''}</option>`).join('')}</optgroup>` : ''}
        <optgroup label="🏆 Клубы России и Медиалиги">${ruTeams.map((t: any) => `<option value="${t.id}" ${selVal === t.id ? 'selected' : ''}>${__cliCtx.e(t.name)}</option>`).join('')}</optgroup>
      `;
    };
    const buildAbroadDatalist = () => {
      const names = new Set(['Европа', ...(ov.abroadPoolNames || []), ...(ov.foreignClubPresets || []).map((c: any) => c.name)]);
      return `<datalist id="f_abroad_dl">${[...names].map((n: any) => `<option value="${__cliCtx.e(n)}">`).join('')}</datalist>`;
    };

    const sqReqData = await __cliCtx.api('/admin/squad-edit-requests').catch(() => ({ pending: [], history: [] }));
    if (__cliCtx.AT !== 'players' || !isAlive()) return;
    const pendingSqReqs = sqReqData.pending || [];
    const historySqReqs = sqReqData.history || [];
    const sqReqCard = (r: any) => {
      const isNat = r.kind === 'nation';
      const changeHtml = isNat
        ? `гражданство: <span class="tag">${__cliCtx.e(r.prevNation || '—')}</span> → <b style="color:#0f172a">${__cliCtx.e(r.nextNation)}</b>${r.wasLegionnaire && !r.becomesLegionnaire ? ' <span class="tag" style="background:#fef2f2;color:#991b1b;border-color:#fca5a5">перестанет быть легионером</span>' : (!r.wasLegionnaire && r.becomesLegionnaire ? ' <span class="tag" style="background:#fff7ed;color:#9a3412;border-color:#fdba74">станет легионером</span>' : '')}`
        : `позиции: <span class="tag">${__cliCtx.e([r.prevPos, ...(r.prevAltPositions || [])].filter(Boolean).join('/'))}</span> → <b style="color:#0f172a">${__cliCtx.e([r.nextPos, ...(r.nextAltPositions || [])].filter(Boolean).join('/'))}</b>`;
      return `<div style="padding:10px 12px;border:1px solid #fcd34d;background:#fffbeb;border-radius:8px;margin-top:8px" data-sreq="${__cliCtx.e(r.id)}">
        <div class="row sp" style="gap:8px;flex-wrap:wrap;align-items:center">
          <div class="row" style="gap:8px;align-items:center;flex-wrap:wrap">
            ${r.clubLogo ? `<img class="t-logo sm" src="${r.clubLogo}" alt="">` : ''}
            <b>${__cliCtx.e(r.clubName)}</b>
            <span class="muted small">·</span>
            <b style="font-size:15px;color:#0f172a">${__cliCtx.e(r.playerName)}</b>
            <span class="small">${changeHtml}</span>
          </div>
          <div class="row" style="gap:6px;flex-wrap:wrap">
            <input class="sreq-reason" placeholder="Причина отказа (если отклонить)" style="width:190px;font-size:12px">
            <button class="btn sm sreq-ok">✅ Одобрить</button>
            <button class="btn sm warn sreq-no">❌ Отклонить</button>
          </div>
        </div>
        ${r.createdAt ? `<div class="small muted" style="margin-top:4px">Подано: ${__cliCtx.e(new Date(r.createdAt).toLocaleString('ru-RU'))}</div>` : ''}
      </div>`;
    };

    ab.innerHTML = `<div class="panel" style="${pendingSqReqs.length ? 'border:1px solid #f59e0b;margin-bottom:12px' : 'margin-bottom:12px'}">
      <div class="row sp" style="gap:8px;flex-wrap:wrap;align-items:center">
        <div>
          <h3 style="margin:0">🛂 Заявки клубов на смену гражданства и позиций${pendingSqReqs.length ? ` (${pendingSqReqs.length})` : ''}</h3>
          <p class="muted small" style="margin:4px 0 0">Обычные клубы не могут самостоятельно менять гражданство (натурализация / лимит легионеров) и позиции игроков — все запросы проходят модерацию администратора.</p>
        </div>
      </div>
      ${pendingSqReqs.length ? pendingSqReqs.map(sqReqCard).join('') : '<p class="muted small" style="margin:8px 0 0">Новых заявок на смену гражданства или позиций нет.</p>'}
      ${historySqReqs.length ? `
      <details style="margin-top:10px">
        <summary class="small muted" style="cursor:pointer">История решений по гражданству и позициям (${historySqReqs.length})</summary>
        <div style="margin-top:6px">
          ${historySqReqs.map((r: any) => `<div class="small" style="padding:5px 0;border-top:1px dashed var(--line)">
            ${r.status === 'approved' ? '✅' : r.status === 'cancelled' ? '↩' : '❌'}
            <b>${__cliCtx.e(r.clubName)}</b> · <b>${__cliCtx.e(r.playerName)}</b>:
            ${r.kind === 'nation' ? `${__cliCtx.e(r.prevNation || '—')} → ${__cliCtx.e(r.nextNation)}` : `${__cliCtx.e([r.prevPos, ...(r.prevAltPositions || [])].filter(Boolean).join('/'))} → ${__cliCtx.e([r.nextPos, ...(r.nextAltPositions || [])].filter(Boolean).join('/'))}`}
            <span class="muted">(${r.status === 'approved' ? 'одобрено' : r.status === 'cancelled' ? 'отозвано' : 'отклонено'}${r.rejectReason ? ': ' + __cliCtx.e(r.rejectReason) : ''})</span>
          </div>`).join('')}
        </div>
      </details>` : ''}
    </div>
    <div class="panel">
      <div class="row sp" style="flex-wrap:wrap;gap:10px;margin-bottom:14px;background:#fef2f2;border:1.5px solid #fca5a5;padding:12px 14px;border-radius:8px">
        <div>
          <div style="font-weight:800;color:#991b1b;font-size:15px">Управление базой футболистов</div>
          <div class="small" style="color:#7f1d1d;margin-top:2px">Удаление всех игроков из базы.</div>
        </div>
        <div class="row" style="gap:8px;flex-wrap:wrap">
          <button class="btn sm" id="btn_clear_all_players" style="background:#dc2626;color:#fff;font-weight:800;cursor:pointer">🗑️ Удалить всех игроков из базы</button>
        </div>
      </div>
      <div class="row sp" style="flex-wrap:wrap;gap:10px;margin-bottom:14px;background:#eff6ff;border:1.5px solid #bfdbfe;padding:12px 14px;border-radius:8px">
        <div style="flex:1;min-width:240px">
          <div style="font-weight:800;color:#1e3a8a;font-size:15px">Портреты футболистов (ИИ)</div>
          <div class="small" style="color:#1e40af;margin-top:2px">Нейросеть заполняет карточку: стиль игры, достижения, статистику за 2 сезона, форму, характер, новости. Один игрок — кнопка «Портрет» в его строке.</div>
          <label class="small" style="display:flex;align-items:center;gap:6px;margin-top:6px;cursor:pointer"><input type="checkbox" id="por_empty" style="width:auto"> только тем, у кого портрета ещё нет</label>
          <div id="por_status" class="small" style="margin-top:6px;font-weight:700;color:#1e3a8a"></div>
        </div>
        <div class="row" style="gap:8px;flex-wrap:wrap;align-items:flex-start">
          <button class="btn sm" id="btn_por_club" style="font-weight:700">🧑‍🎨 Портреты выбранного клуба</button>
          <button class="btn sm" id="btn_por_all" style="background:#1d4ed8;color:#fff;font-weight:800">🧑‍🎨 Портреты всем игрокам</button>
          <button class="btn red sm" id="btn_por_stop" style="display:none">Остановить</button>
        </div>
      </div>
      <div class="row"><input id="pq" value="${__cliCtx.e(__cliCtx.AP_QUERY)}" placeholder="Поиск по фамилии или зарубежному клубу" style="flex:1;min-width:200px"><select id="pt" style="max-width:270px">${buildFilterClubOpts(__cliCtx.AP_TEAM_FILT)}</select><button class="btn" id="pnew">+ Игрок</button></div><div id="plist" class="wrap" style="margin-top:10px"></div></div>`;

    ab.querySelectorAll('[data-sreq]').forEach((box: any) => {
      const requestId = box.dataset.sreq;
      box.querySelector('.sreq-ok').onclick = async () => {
        const r = await __cliCtx.act(() => __cliCtx.api('/admin/squad-edit-request/respond', { requestId, action: 'approve' }), (x: any) => x.message || 'Одобрено');
        if (r) re();
      };
      box.querySelector('.sreq-no').onclick = async () => {
        const reason = box.querySelector('.sreq-reason')?.value?.trim() || '';
        const r = await __cliCtx.act(() => __cliCtx.api('/admin/squad-edit-request/respond', { requestId, action: 'reject', reason }), (x: any) => x.message || 'Отклонено');
        if (r) re();
      };
    });

    const openMovePlayerModal = (pl: any, onMoved: any) => {
      const isPool = !pl.teamId && !!pl.abroadClub;
      const m = __cliCtx.modal(`
        <h3>↔ Переместить игрока: ${__cliCtx.e(pl.name)}</h3>
        <div class="small muted" style="margin-bottom:10px">Текущий статус: <b>${pl.isAbroad ? '🌍 ' : ''}${__cliCtx.e(pl.team)}</b></div>
        <label>Куда переместить</label>
        <select id="mv_teamId">${buildPlayerTargetOpts(pl.teamId, isPool)}</select>
        <div id="mv_abroad_wrap" style="display:${isPool ? '' : 'none'};margin-top:8px;padding:10px;background:#eef2ff;border:1px solid #c7d2fe;border-radius:8px">
          <label style="color:#3730a3;font-weight:600">Зарубежный клуб или пул (можно оставить «Европа»)</label>
          <input id="mv_abroadClub" list="f_abroad_dl" value="${__cliCtx.e(pl.abroadClub || 'Европа')}" placeholder="Европа, Монако, Реал Мадрид…">
          <label style="color:#3730a3;font-weight:600">Страна (необязательно)</label>
          <input id="mv_abroadCountry" value="${__cliCtx.e(pl.abroadCountry || '')}" placeholder="Например: Европа, Франция, Испания">
          ${buildAbroadDatalist()}
        </div>
        <label class="small" style="display:inline-flex;align-items:center;gap:6px;cursor:pointer;margin-top:10px"><input type="checkbox" id="mv_reg" checked style="width:auto"> Автоматически включить в заявку нового клуба</label>
        <div class="row sp" style="margin-top:14px">
          <button type="button" class="btn" id="mv_save">↔ Переместить</button>
          <button type="button" class="btn alt" id="mv_cancel">Отмена</button>
        </div>`, (m: any) => {
        const sel = m.querySelector('#mv_teamId');
        const aw = m.querySelector('#mv_abroad_wrap');
        sel.onchange = () => {
          aw.style.display = sel.value === '__europe__' ? '' : 'none';
          if (sel.value === '__europe__' && !m.querySelector('#mv_abroadClub').value.trim()) {
            m.querySelector('#mv_abroadClub').value = 'Европа';
          }
        };
        m.querySelector('#mv_cancel').onclick = () => m.remove();
        m.querySelector('#mv_save').onclick = async () => {
          const target = sel.value || '__free__';
          const r = await __cliCtx.act(() => __cliCtx.api('/admin/player/move', {
            playerId: pl.id,
            targetTeamId: target,
            abroadClub: target === '__europe__' ? (m.querySelector('#mv_abroadClub').value.trim() || 'Европа') : '',
            abroadCountry: target === '__europe__' ? m.querySelector('#mv_abroadCountry').value.trim() : '',
            register: !!m.querySelector('#mv_reg')?.checked
          }), (res: any) => res.message || 'Игрок перемещён');
          if (r) { m.remove(); if (typeof onMoved === 'function') onMoved(); }
        };
      });
    };

    const load = async () => {
      if (__cliCtx.AT !== 'players' || !isAlive()) return;
      __cliCtx.AP_QUERY = __cliCtx.$('#pq')?.value || '';
      __cliCtx.AP_TEAM_FILT = __cliCtx.$('#pt')?.value || '';
      const l = await __cliCtx.api(`/admin/players?q=${encodeURIComponent(__cliCtx.AP_QUERY)}&teamId=${encodeURIComponent(__cliCtx.AP_TEAM_FILT)}`);
      if (__cliCtx.AT !== 'players' || !isAlive() || !__cliCtx.$('#plist')) return;
      __cliCtx.$('#plist').innerHTML = `<table><thead><tr><th>№</th><th class="l">Имя</th><th>Поз.</th><th>Возр.</th><th class="l">Гражданство / Легионер</th><th class="l">Клуб</th><th class="l">Статус / Дисциплина</th><th class="l">Карточка</th><th></th></tr></thead><tbody>${l.map((p: any) => {
        const leg = __cliCtx.resolveLegionBadge(p);
        const legBadge = `<span class="tag" style="display:inline-flex;align-items:center;gap:4px;white-space:nowrap;${leg.tagClass === 'legion' ? 'background:#fee2e2;color:#991b1b;border-color:#fca5a5' : (leg.tagClass === 'eaeu' ? 'background:#f0fdf4;color:#166534;border-color:#bbf7d0' : 'background:#eff6ff;color:#1e40af;border-color:#bfdbfe')}" title="${__cliCtx.e(leg.details || '')}">${__cliCtx.e(leg.label)}</span>`;
        const gd = __cliCtx.getGameDate();
        const isExp = !!(p.loanUntil && gd && p.loanUntil < gd);
        const hasLn = !!(p.loanFrom || p.loanUntil || (p.loanTerm && /аренд/i.test(p.loanTerm)));
        return `<tr>
          <td><b style="color:#1e3a8a">${p.number || p.num || '—'}</b></td>
          <td class="l"><a href="javascript:void(0)" data-player-stats="${__cliCtx.e(p.id)}" style="color:inherit;font-weight:700">${__cliCtx.e(p.name)}</a>${hasLn ? `<div class="small" style="color:${isExp ? '#b91c1c' : '#0369a1'};font-weight:600">🔄 В аренде${p.loanFrom ? ` из ${__cliCtx.e(p.loanFrom)}` : ''}${p.loanUntil ? ` до ${__cliCtx.e(__cliCtx.fmtRuDate(p.loanUntil))}${isExp ? ' (истекла)' : ''}` : ''}</div>${__cliCtx.formatClientLoanStatsHtml(p)}` : ''}</td>
          <td>${__cliCtx.clientPosBadgeHtml(p)}</td>
          <td>${__cliCtx.age(p.born)}${__cliCtx.isBday(p.born) ? ' 🎂' : ''}</td>
          <td class="l" style="white-space:nowrap">${legBadge}</td>
          <td class="l"><div class="t-cell">${p.teamLogo ? `<img class="t-logo" src="${p.teamLogo}" alt=""/>` : ''}<span>${p.isAbroad && !p.teamLogo ? '🌍 ' : ''}${__cliCtx.e(p.team)}</span>${p.teamComp === 'europe' ? ' <span class="tag sm" style="background:#eef2ff;color:#3730a3;border-color:#c7d2fe">Европа</span>' : ''}</div></td>
          <td class="l">${(() => {
            const parts: any = [];
            if (p.banText) parts.push(`<span class="tag" style="background:#fee2e2;color:#991b1b;border-color:#fca5a5">${__cliCtx.e(p.banText)}</span>`);
            if (p.out && p.outText) parts.push(`<span class="tag" style="background:#fef3c7;color:#92400e;border-color:#fcd34d">${__cliCtx.e(p.outText)}</span>`);
            if (p.yellowText) parts.push(`<div class="muted small" style="margin-top:2px">🟨 ${__cliCtx.e(p.yellowText)}</div>`);
            return parts.length ? parts.join(' ') : '<span class="muted small">готов</span>';
          })()}</td>
          <td class="l">${p.portraitNotFound ? '<span class="tag" style="background:#fef2f2;color:#991b1b;border-color:#fca5a5" title="Игрок не найден в достоверных данных — заполните карточку вручную">не найден в ИИ</span>' : (p.verified ? '<span class="tag">нейросеть</span>' : '<span class="tag bg">вручную / пусто</span>')}</td>
          <td style="white-space:nowrap">${(p.familyTargets || []).map((ft: any) => `<button type="button" class="btn alt sm" data-admin-fam-move="${p.id}" data-from="${__cliCtx.e(p.teamId)}" data-to="${__cliCtx.e(ft.id)}" style="border-color:#86efac;color:#14532d;background:#f0fdf4" title="Быстрый перевод в «${__cliCtx.e(ft.name)}»">${ft.isMain ? '↑ В основу' : `→ ${__cliCtx.e(ft.name)}`}</button>`).join(' ')} <button class="btn alt sm" data-pm="${p.id}" style="border-color:#a5b4fc;color:#3730a3;background:#eef2ff" title="Переместить в другой клуб, Европу или свободные агенты">↔ Переместить</button> <button class="btn alt sm" data-pl-loan="${p.id}" title="Настроить или изменить срок аренды">${hasLn ? '✏️ Срок' : '🔄 Аренда'}</button> <button class="btn sm" data-pp="${p.id}" title="Сделать портрет (ИИ)">🧑‍🎨 Портрет</button> <button class="btn alt sm" data-pe="${p.id}">Править</button></td>
        </tr>`;
      }).join('') || '<tr><td colspan="9" class="empty">В базе данных нет игроков. Вы можете добавить игрока кнопкой «+ Игрок»</td></tr>'}</tbody></table>`;
      __cliCtx.$('#plist').querySelectorAll('[data-pe]').forEach((b: any) => b.onclick = () => pform(l.find((p: any) => p.id === b.dataset.pe)));
      __cliCtx.$('#plist').querySelectorAll('[data-pm]').forEach((b: any) => b.onclick = () => {
        const pl = l.find((p: any) => p.id === b.dataset.pm);
        if (pl) openMovePlayerModal(pl, load);
      });
      __cliCtx.$('#plist').querySelectorAll('[data-admin-fam-move]').forEach((b: any) => b.onclick = async () => {
        b.disabled = true;
        const r = await __cliCtx.act(() => __cliCtx.api('/club/family/transfer', { teamId: b.dataset.from, playerId: b.dataset.adminFamMove, toTeamId: b.dataset.to, register: true }), (res: any) => res.message || 'Игрок переведён');
        if (r) load();
        else b.disabled = false;
      });
      __cliCtx.$('#plist').querySelectorAll('[data-pl-loan]').forEach((b: any) => b.onclick = () => {
        const pl = l.find((p: any) => p.id === b.dataset.plLoan);
        if (pl) __cliCtx.openAdminLoanModal(pl, load);
      });
      __cliCtx.$('#plist').querySelectorAll('[data-pp]').forEach((b: any) => b.onclick = async () => {
        const old = b.textContent;
        b.disabled = true; b.textContent = 'Работаю…';
        const r = await __cliCtx.act(() => __cliCtx.api('/admin/player/portrait', { playerId: b.dataset.pp }), 'Портрет готов');
        b.disabled = false; b.textContent = old;
        if (r) load();
      });
    };

    // портреты многим сразу: фоновая задача с прогрессом
    let porTimer: any = null;
    const porShow = (s: any) => {
      const el = __cliCtx.$('#por_status'); if (!el || !isAlive()) return clearInterval(porTimer);
      if (__cliCtx.$('#btn_por_stop')) __cliCtx.$('#btn_por_stop').style.display = s.running ? '' : 'none';
      if (__cliCtx.$('#btn_por_club')) __cliCtx.$('#btn_por_club').disabled = !!s.running;
      if (__cliCtx.$('#btn_por_all')) __cliCtx.$('#btn_por_all').disabled = !!s.running;
      if (s.running) el.textContent = `⏳ ${s.scope}: обработано ${s.done} из ${s.total} (обновлено ${s.updated}, не найдено ${s.notFound}, ошибок ${s.failed})`;
      else if (s.total) el.textContent = `✅ ${s.scope}: готово ${s.done} из ${s.total} — обновлено ${s.updated}, не найдено ${s.notFound}, ошибок ${s.failed}${s.error ? '. ' + s.error : ''}`;
      else el.textContent = '';
    };
    let porInflight = false;
    const porPoll = async () => {
      if (__cliCtx.AT !== 'players' || !isAlive()) return clearInterval(porTimer);
      if (document.hidden || porInflight) return;
      porInflight = true;
      let s: any;
      try { s = await __cliCtx.api('/admin/players/portraits-status'); } catch (x: any) { porInflight = false; return clearInterval(porTimer); }
      porInflight = false;
      if (__cliCtx.AT !== 'players' || !isAlive()) return clearInterval(porTimer);
      porShow(s);
      if (!s.running) { clearInterval(porTimer); porTimer = null; load(); }
    };
    const porStart = async (teamId: any) => {
      const r = await __cliCtx.act(() => __cliCtx.api('/admin/players/portraits-all', { teamId, onlyEmpty: !!__cliCtx.$('#por_empty')?.checked }), (r: any) => `Запущено: ${r.total} игроков (${r.scope})`);
      if (r && isAlive()) { clearInterval(porTimer); porTimer = setInterval(porPoll, 2500); porPoll(); }
    };
    const btnPorAll = __cliCtx.$('#btn_por_all');
    if (btnPorAll) btnPorAll.onclick = () => {
      if (confirm('Сделать портреты ВСЕМ игрокам базы? Это много запросов к нейросети и может занять много времени (идёт в фоне, можно остановить).')) porStart('');
    };
    const btnPorClub = __cliCtx.$('#btn_por_club');
    if (btnPorClub) btnPorClub.onclick = () => {
      const tid = __cliCtx.$('#pt')?.value;
      if (!tid || tid.startsWith('__')) return __cliCtx.toast('Выберите конкретный клуб из списка команд', true);
      porStart(tid);
    };
    const btnPorStop = __cliCtx.$('#btn_por_stop');
    if (btnPorStop) btnPorStop.onclick = async () => { await __cliCtx.api('/admin/players/portraits-stop', {}); __cliCtx.toast('Останавливаю после текущей пачки…'); };
    porPoll(); // если задача уже идёт — подхватить прогресс

    const btnClearAllPl = __cliCtx.$('#btn_clear_all_players');
    if (btnClearAllPl) btnClearAllPl.onclick = async () => {
      if (!confirm('Вы уверены, что хотите удалить ВСЕХ игроков из базы данных? Это действие очистит списки игроков во всех клубах.')) return;
      const r = await __cliCtx.act(() => __cliCtx.api('/admin/players/clear-all', {}), 'Все игроки удалены из базы данных');
      if (r) load();
    };

    const pform = (p: any) => {
      const f = (k: any, l: any, ta?: any) => `<label>${l}</label>${ta ? `<textarea id="f_${k}" style="min-height:60px">${__cliCtx.e(p?.[k] || '')}</textarea>` : `<input id="f_${k}" value="${__cliCtx.e(p?.[k] || '')}">`}`;
      const banCompOpts = (__cliCtx.S.st?.comps || []).filter((c: any) => c.id !== 'friendly_match' && c.type !== 'abroad' && c.type !== 'national');
      const pTeamObj = T.find((t: any) => t.id === p?.teamId);
      const banByCompMap = (p?.banByComp && typeof p.banByComp === 'object') ? p.banByComp : {};
      const activeBanComps = Object.keys(banByCompMap).filter((k: any) => (banByCompMap[k]?.left || 0) > 0);
      const initBanComp = (p?.banLeft > 0)
        ? 'all'
        : (activeBanComps[0] || (pTeamObj?.comp === 'playoff_rpl_fnl' ? 'playoff' : pTeamObj?.comp) || 'rpl');
      const initBanEntry = initBanComp === 'all'
        ? { left: p?.banLeft || 0, reason: p?.banReason || '', label: p?.banLabel || '' }
        : (banByCompMap[initBanComp] || { left: 0, reason: '', label: '' });
      const hasAnyBan = !!(p?.banLeft > 0 || p?.banUntil || activeBanComps.length > 0);
      const defTid = p ? (p.teamId || '') : (__cliCtx.AP_TEAM_FILT === '__free__' ? '' : (__cliCtx.AP_TEAM_FILT === '__abroad_pool__' || __cliCtx.AP_TEAM_FILT === '__europe__' ? '__europe__' : __cliCtx.AP_TEAM_FILT));
      const defIsAbroadPool = p ? (!p.teamId && !!p.abroadClub) : (defTid === '__europe__');
      __cliCtx.modal(`<h3>${p ? __cliCtx.e(p.name) : 'Новый игрок'}</h3>
        <div class="row">
          <div style="flex:2">${f('name', 'Имя')}</div>
          <div style="flex:1"><label>Игровой номер (№)</label><input type="number" id="f_number" value="${__cliCtx.e(p?.number ?? p?.num ?? '')}" placeholder="№" min="1" max="99"></div>
        </div>
        <div class="row">
          <div style="flex:1">
            <label>Основная позиция</label>
            <select id="f_pos">${(__cliCtx.CLIENT_POSES.includes(__cliCtx.clientNormPos(p?.pos || 'ЦП')) ? __cliCtx.CLIENT_POSES : [__cliCtx.clientNormPos(p?.pos || 'ЦП'), ...__cliCtx.CLIENT_POSES]).map((pos: any) => `<option value="${pos}" ${__cliCtx.clientNormPos(p?.pos || 'ЦП') === pos ? 'selected' : ''}>${pos}</option>`).join('')}</select>
          </div>
          <div style="flex:1">${f('born', 'Дата рождения (ГГГГ или ГГГГ-ММ-ДД)')}</div>
        </div>
        <div>
          <label>Дополнительные позиции (до 2, всего до 3 с основной)</label>
          <div id="f_alt_pos_wrap" style="display:flex;flex-wrap:wrap;gap:6px;margin:4px 0 8px"></div>
        </div>
        <div class="row">
          <div style="flex:1">${f('nation', 'Гражданство/Страна (Россия, Белоруссия, Армения, Казахстан, Бразилия и т.д.)')}</div>
          <div style="flex:1">
            <label>Клуб / Европа</label>
            <select id="f_teamId">${buildPlayerTargetOpts(defTid === '__europe__' ? '' : defTid, defIsAbroadPool)}</select>
          </div>
        </div>
        <div id="f_abroad_wrap" style="display:${defIsAbroadPool ? '' : 'none'};background:#eef2ff;border:1px solid #c7d2fe;margin:8px 0;padding:10px;border-radius:8px">
          <div class="row" style="gap:10px;flex-wrap:wrap">
            <div style="flex:1.4;min-width:180px">
              <label style="color:#3730a3;font-weight:600">Зарубежный клуб или пул</label>
              <input id="f_abroadClub" list="f_abroad_dl" value="${__cliCtx.e(p?.abroadClub || 'Европа')}" placeholder="Европа или название зарубежного клуба">
              ${buildAbroadDatalist()}
            </div>
            <div style="flex:1;min-width:140px">
              <label style="color:#3730a3;font-weight:600">Страна (необязательно)</label>
              <input id="f_abroadCountry" value="${__cliCtx.e(p?.abroadCountry || '')}" placeholder="Европа, Испания, Англия…">
            </div>
          </div>
          <div class="small" style="color:#4338ca;margin-top:4px">Оставьте «Европа» — игрок будет числиться в европейском пуле, откуда его можно перенести в любой созданный клуб.</div>
        </div>
        <div class="panel" style="background:var(--soft);margin:8px 0;padding:10px">
          <label style="display:flex;align-items:center;gap:8px;cursor:pointer;font-weight:600">
            <input type="checkbox" id="f_playedForOtherNationalTeam" ${p?.playedForOtherNationalTeam ? 'checked' : ''} style="width:auto">
            <span>Заигран за другую национальную сборную</span>
          </label>
          <div class="small muted" style="margin-top:4px">
            ⚠️ <b>Регламент РПЛ:</b> российский паспорт не спасает — если игрок сыграл за другую национальную сборную, он остаётся легионером.
          </div>
          <div style="margin-top:8px">
            <label>Название другой сборной (если заигран):</label>
            <input id="f_otherNationalTeam" value="${__cliCtx.e(p?.otherNationalTeam || '')}" placeholder="Например: Армения, Грузия, Сербия, Казахстан">
          </div>
        </div>
        
        <!-- Секция Дисквалификации -->
        <div class="panel" style="background:#fef2f2;border:1px solid #fecaca;margin:10px 0;padding:12px">
          <div class="row sp" style="margin-bottom:8px;flex-wrap:wrap;gap:6px">
            <h4 style="margin:0;color:#991b1b;display:flex;align-items:center;gap:6px;flex-wrap:wrap">
              <span>🔴 Дисквалификация игрока</span>
              ${hasAnyBan ? `<span class="tag" style="background:#fee2e2;color:#991b1b;border-color:#f87171">${__cliCtx.e(p?.banText || 'Активна')}</span>` : '<span class="tag" style="background:#fff;color:#6b7280">Нет</span>'}
            </h4>
            <button type="button" class="btn sm" id="quick_clear_ban" style="background:#fff;color:#991b1b;border:1px solid #fca5a5">Снять всю дисквалификацию</button>
          </div>
          ${p?.yellowText ? `<div class="small" style="margin-bottom:8px;color:#92400e">🟨 <b>Жёлтые карточки (по турнирам):</b> ${__cliCtx.e(p.yellowText)}</div>` : ''}
          <div style="margin-bottom:8px">
            <label style="color:#991b1b;font-weight:600">Турнир дисквалификации</label>
            <select id="f_banComp">
              <option value="all" ${initBanComp === 'all' ? 'selected' : ''}>Все турниры (глобально)</option>
              ${banCompOpts.map((c: any) => {
                const cnt = banByCompMap[c.id]?.left || 0;
                return `<option value="${__cliCtx.e(c.id)}" ${initBanComp === c.id ? 'selected' : ''}>${__cliCtx.e(c.name)}${cnt > 0 ? ` (${cnt} м.)` : ''}</option>`;
              }).join('')}
            </select>
          </div>
          <div class="row" style="gap:10px">
            <div style="flex:1;min-width:140px">
              <label style="color:#991b1b;font-weight:600">Матчей дисквалификации</label>
              <input type="number" id="f_banLeft" min="0" max="25" value="${initBanEntry.left || 0}">
            </div>
            <div style="flex:1;min-width:160px">
              <label style="color:#991b1b;font-weight:600">Дисквалификация до даты (все турниры)</label>
              <input type="date" id="f_banUntil" value="${p?.banUntil || ''}">
            </div>
          </div>
          <div class="row" style="gap:10px;margin-top:6px">
            <div style="flex:1;min-width:160px">
              <label style="color:#991b1b;font-weight:600">Причина (красная, перебор ЖК, решение КДК)</label>
              <input id="f_banReason" value="${__cliCtx.e(initBanEntry.reason || '')}" placeholder="например: Прямая красная карточка / решение КДК">
            </div>
            <div style="flex:1;min-width:160px">
              <label style="color:#991b1b;font-weight:600">Метка срока</label>
              <input id="f_banLabel" value="${__cliCtx.e(initBanEntry.label || '')}" placeholder="например: 3 матча, до конца сезона, 2 месяца">
            </div>
          </div>
          <div class="row" style="gap:6px;margin-top:8px;flex-wrap:wrap">
            <span class="small muted" style="align-self:center;font-weight:600">Быстро задать:</span>
            <button type="button" class="btn sm alt" id="btn_ban_1">+1 матч</button>
            <button type="button" class="btn sm alt" id="btn_ban_2">+2 матча</button>
            <button type="button" class="btn sm alt" id="btn_ban_3">+3 матча (КДК)</button>
            <button type="button" class="btn sm alt" id="btn_ban_5">+5 матчей</button>
            <button type="button" class="btn sm alt" id="btn_ban_1m">1 месяц</button>
          </div>
        </div>

        <!-- Секция Травмы -->
        <div class="panel" style="background:#fffbeb;border:1px solid #fde68a;margin:10px 0;padding:12px">
          <div class="row sp" style="margin-bottom:8px">
            <h4 style="margin:0;color:#92400e;display:flex;align-items:center;gap:6px">
              <span>🏥 Травма / Лазарет</span>
              ${p?.out && p.out.until ? '<span class="tag" style="background:#fef3c7;color:#92400e;border-color:#f59e0b">Травмирован</span>' : '<span class="tag" style="background:#fff;color:#6b7280">Здоров</span>'}
            </h4>
            <button type="button" class="btn sm" id="quick_clear_inj" style="background:#fff;color:#92400e;border:1px solid #fcd34d">Здоров (снять травму)</button>
          </div>
          <label style="display:flex;align-items:center;gap:8px;cursor:pointer;font-weight:600;margin-bottom:8px">
            <input type="checkbox" id="f_hasInjury" ${p?.out && p.out.until ? 'checked' : ''} style="width:auto">
            <span>Игрок находится в лазарете (травмирован)</span>
          </label>
          <div class="row" style="gap:10px">
            <div style="flex:1;min-width:160px">
              <label style="color:#92400e;font-weight:600">Дата окончания травмы</label>
              <input type="date" id="f_outUntil" value="${p?.out?.until || ''}">
            </div>
            <div style="flex:1;min-width:120px">
              <label style="color:#92400e;font-weight:600">Срок травмы (дней)</label>
              <input type="number" id="f_outDays" min="1" max="365" value="${p?.out?.days || ''}" placeholder="дней">
            </div>
          </div>
          <div style="margin-top:6px">
            <label style="color:#92400e;font-weight:600">Характер травмы / диагноз</label>
            <input id="f_outReason" value="${__cliCtx.e(p?.out?.reason || p?.out?.label || '')}" placeholder="например: Разрыв крестообразных связок, растяжение мышцы, сотрясение">
          </div>
          <div class="row" style="gap:6px;margin-top:8px;flex-wrap:wrap">
            <span class="small muted" style="align-self:center;font-weight:600">Быстро задать:</span>
            <button type="button" class="btn sm alt" id="btn_inj_7">7 дней</button>
            <button type="button" class="btn sm alt" id="btn_inj_14">14 дней (2 нед)</button>
            <button type="button" class="btn sm alt" id="btn_inj_30">1 месяц</button>
            <button type="button" class="btn sm alt" id="btn_inj_60">2 месяца</button>
            <button type="button" class="btn sm alt" id="btn_inj_90">3 месяца (кресты)</button>
            <button type="button" class="btn sm alt" id="btn_inj_180">6 месяцев</button>
          </div>
        </div>

        <!-- Секция Аренды -->
        <div class="panel" style="background:#f0f9ff;border:1px solid #bae6fd;margin:10px 0;padding:12px">
          <div class="row sp" style="margin-bottom:8px;flex-wrap:wrap;gap:6px">
            <h4 style="margin:0;color:#0369a1;display:flex;align-items:center;gap:6px">
              <span>🔄 Аренда игрока</span>
              ${(p?.loanFrom || p?.loanUntil) ? `<span class="tag" style="background:#e0f2fe;color:#0369a1;border-color:#7dd3fc">В аренде${p?.loanUntil ? ' до ' + __cliCtx.e(__cliCtx.fmtRuDate(p.loanUntil)) : ''}</span>` : '<span class="tag" style="background:#fff;color:#6b7280">На контракте</span>'}
            </h4>
            <button type="button" class="btn sm" id="quick_clear_loan" style="background:#fff;color:#0369a1;border:1px solid #7dd3fc">Снять аренду</button>
          </div>
          <label style="display:flex;align-items:center;gap:8px;cursor:pointer;font-weight:600;margin-bottom:8px">
            <input type="checkbox" id="f_isLoan" ${(p?.loanFrom || p?.loanUntil) ? 'checked' : ''} style="width:auto">
            <span>Игрок находится в аренде в этом клубе</span>
          </label>
          <div class="row" style="gap:10px">
            <div style="flex:1.4;min-width:160px">
              <label style="color:#0369a1;font-weight:600">В аренде из клуба</label>
              <input id="f_loanFrom" value="${__cliCtx.e(p?.loanFrom || '')}" placeholder="Например: Зенит или Реал Мадрид">
            </div>
            <div style="flex:1;min-width:155px">
              <label style="color:#0369a1;font-weight:600">Аренда до даты</label>
              <input type="date" id="f_loanUntil" value="${__cliCtx.e(p?.loanUntil || '')}">
            </div>
          </div>
          <div class="row" style="gap:6px;margin-top:8px;flex-wrap:wrap;align-items:center">
            <span class="small muted" style="font-weight:600">🎮 Игровое время (${__cliCtx.e(__cliCtx.fmtRuDate(__cliCtx.getGameDate()))}):</span>
            <button type="button" class="btn sm alt" id="btn_loan_05">0.5 года (${__cliCtx.fmtRuDate(__cliCtx.defaultLoanUntil('loan_0.5'))})</button>
            <button type="button" class="btn sm alt" id="btn_loan_1">1 год / сезон (${__cliCtx.fmtRuDate(__cliCtx.defaultLoanUntil('loan_1'))})</button>
            <button type="button" class="btn sm alt" id="btn_loan_15">1.5 года (${__cliCtx.fmtRuDate(__cliCtx.defaultLoanUntil('loan_1.5'))})</button>
            <button type="button" class="btn sm alt" id="btn_loan_2">2 года (${__cliCtx.fmtRuDate(__cliCtx.defaultLoanUntil('loan_2'))})</button>
          </div>
          <div style="margin-top:6px">
            <label style="color:#0369a1;font-weight:600">Условия аренды</label>
            <input id="f_loanTerm" value="${__cliCtx.e(p?.loanTerm || '')}" placeholder="Например: Аренда с правом выкупа">
          </div>
        </div>

        ${f('style', 'Стиль игры', 1)}
        <label>Достижения (по одному в строке)</label>
        <textarea id="f_ach" style="min-height:60px">${__cliCtx.e((p?.achievements || []).join('\n'))}</textarea>
        ${f('stats2y', 'Статистика за 2 сезона', 1)}
        ${f('form', 'Текущая форма', 1)}
        ${f('character', 'Характер', 1)}
        ${f('news', 'Новости', 1)}
        <div class="row" style="margin-top:14px">
          <button class="btn" id="psv">Сохранить</button>
          ${p ? '<button class="btn alt" id="pgen">🧑‍🎨 Сделать портрет (ИИ)</button><button class="btn red" id="pdl">Удалить</button>' : ''}
        </div>`, (m: any) => {
        const g = (k: any) => m.querySelector('#f_' + k).value;
        const fTeamSel = m.querySelector('#f_teamId');
        const fAbroadWrap = m.querySelector('#f_abroad_wrap');
        if (fTeamSel && fAbroadWrap) {
          fTeamSel.addEventListener('change', () => {
            fAbroadWrap.style.display = fTeamSel.value === '__europe__' ? '' : 'none';
            if (fTeamSel.value === '__europe__' && !m.querySelector('#f_abroadClub').value.trim()) {
              m.querySelector('#f_abroadClub').value = 'Европа';
            }
          });
        }
        let selectedAltPos = new Set(__cliCtx.clientPlayerPositions(p).slice(1));
        const renderAltPosChips = () => {
          const wrap = m.querySelector('#f_alt_pos_wrap');
          const prim = m.querySelector('#f_pos')?.value || 'ЦП';
          if (!wrap) return;
          selectedAltPos.delete(prim);
          wrap.innerHTML = __cliCtx.CLIENT_POSES.filter((pos: any) => pos !== prim).map((pos: any) => {
            const on = selectedAltPos.has(pos);
            return `<button type="button" class="btn sm ${on ? '' : 'alt'}" data-adm-alt="${pos}" style="${on ? '' : 'opacity:.8'}">${on ? '✓ ' : ''}${pos}</button>`;
          }).join('');
          wrap.querySelectorAll('[data-adm-alt]').forEach((b: any) => {
            b.onclick = () => {
              const pos = b.dataset.admAlt;
              if (selectedAltPos.has(pos)) selectedAltPos.delete(pos);
              else {
                if (selectedAltPos.size >= 2) return __cliCtx.toast('Можно выбрать до 2 дополнительных позиций (всего 3)', true);
                selectedAltPos.add(pos);
              }
              renderAltPosChips();
            };
          });
        };
        renderAltPosChips();
        m.querySelector('#f_pos')?.addEventListener('change', renderAltPosChips);
        if (p) m.querySelector('#pgen').onclick = async (ev: any) => {
          ev.target.disabled = true; ev.target.textContent = 'Работаю…';
          const r = await __cliCtx.act(() => __cliCtx.api('/admin/player/portrait', { playerId: p.id }), 'Портрет готов и сохранён');
          ev.target.disabled = false; ev.target.textContent = '🧑‍🎨 Сделать портрет (ИИ)';
          if (r && r.player) {
            for (const k of ['style', 'stats2y', 'form', 'character', 'news']) { const el = m.querySelector('#f_' + k); if (el) el.value = r.player[k] || ''; }
            if (r.player.pos && m.querySelector('#f_pos')) m.querySelector('#f_pos').value = __cliCtx.clientNormPos(r.player.pos);
            selectedAltPos = new Set(__cliCtx.clientPlayerPositions(r.player).slice(1));
            renderAltPosChips();
            m.querySelector('#f_ach').value = (r.player.achievements || []).join('\n');
            Object.assign(p, r.player);
            load();
          }
        };

        const addDaysToToday = (days: any) => {
          const d = new Date();
          d.setDate(d.getDate() + days);
          return d.toISOString().split('T')[0];
        };
        let clearAllBansFlag = false;
        m.querySelector('#f_banComp')?.addEventListener('change', (ev: any) => {
          clearAllBansFlag = false;
          const v = ev.target.value;
          const entry = v === 'all'
            ? { left: p?.banLeft || 0, reason: p?.banReason || '', label: p?.banLabel || '' }
            : (banByCompMap[v] || { left: 0, reason: '', label: '' });
          m.querySelector('#f_banLeft').value = entry.left || 0;
          m.querySelector('#f_banReason').value = entry.reason || '';
          m.querySelector('#f_banLabel').value = entry.label || '';
        });
        m.querySelector('#f_banLeft')?.addEventListener('input', () => { clearAllBansFlag = false; });
        m.querySelector('#f_banUntil')?.addEventListener('input', () => { clearAllBansFlag = false; });
        m.querySelector('#quick_clear_ban')?.addEventListener('click', () => {
          clearAllBansFlag = true;
          m.querySelector('#f_banLeft').value = 0;
          m.querySelector('#f_banUntil').value = '';
          m.querySelector('#f_banReason').value = '';
          m.querySelector('#f_banLabel').value = '';
        });
        m.querySelector('#btn_ban_1')?.addEventListener('click', () => { clearAllBansFlag = false; m.querySelector('#f_banLeft').value = 1; m.querySelector('#f_banReason').value = 'Вторая жёлтая карточка'; m.querySelector('#f_banLabel').value = '1 матч'; });
        m.querySelector('#btn_ban_2')?.addEventListener('click', () => { clearAllBansFlag = false; m.querySelector('#f_banLeft').value = 2; m.querySelector('#f_banReason').value = 'Прямая красная карточка'; m.querySelector('#f_banLabel').value = '2 матча'; });
        m.querySelector('#btn_ban_3')?.addEventListener('click', () => { clearAllBansFlag = false; m.querySelector('#f_banLeft').value = 3; m.querySelector('#f_banReason').value = 'Решение КДК РФС'; m.querySelector('#f_banLabel').value = '3 матча'; });
        m.querySelector('#btn_ban_5')?.addEventListener('click', () => { clearAllBansFlag = false; m.querySelector('#f_banLeft').value = 5; m.querySelector('#f_banReason').value = 'Решение КДК РФС (грубое нарушение)'; m.querySelector('#f_banLabel').value = '5 матчей'; });
        m.querySelector('#btn_ban_1m')?.addEventListener('click', () => { clearAllBansFlag = false; m.querySelector('#f_banUntil').value = addDaysToToday(30); m.querySelector('#f_banLabel').value = '1 месяц'; m.querySelector('#f_banReason').value = 'Дисквалификация на 1 месяц'; });

        const setInj = (days: any, label: any) => {
          const chk = m.querySelector('#f_hasInjury');
          if (chk) chk.checked = true;
          m.querySelector('#f_outDays').value = days;
          m.querySelector('#f_outUntil').value = addDaysToToday(days);
          if (!m.querySelector('#f_outReason').value || m.querySelector('#f_outReason').value.includes('травма')) {
            m.querySelector('#f_outReason').value = label;
          }
        };
        m.querySelector('#quick_clear_inj')?.addEventListener('click', () => {
          const chk = m.querySelector('#f_hasInjury');
          if (chk) chk.checked = false;
          m.querySelector('#f_outDays').value = '';
          m.querySelector('#f_outUntil').value = '';
          m.querySelector('#f_outReason').value = '';
        });
        m.querySelector('#btn_inj_7')?.addEventListener('click', () => setInj(7, 'Ушиб / легкое растяжение (7 дней)'));
        m.querySelector('#btn_inj_14')?.addEventListener('click', () => setInj(14, 'Растяжение мышцы (2 недели)'));
        m.querySelector('#btn_inj_30')?.addEventListener('click', () => setInj(30, 'Мышечный надрыв (1 месяц)'));
        m.querySelector('#btn_inj_60')?.addEventListener('click', () => setInj(60, 'Трещина / перелом (2 месяца)'));
        m.querySelector('#btn_inj_90')?.addEventListener('click', () => setInj(90, 'Разрыв крестообразных связок (3 месяца)'));
        m.querySelector('#btn_inj_180')?.addEventListener('click', () => setInj(180, 'Тяжелая травма колена (6 месяцев)'));

        m.querySelector('#quick_clear_loan')?.addEventListener('click', () => {
          const chk = m.querySelector('#f_isLoan');
          if (chk) chk.checked = false;
          m.querySelector('#f_loanFrom').value = '';
          m.querySelector('#f_loanUntil').value = '';
          m.querySelector('#f_loanTerm').value = '';
        });
        const setLoanPreset = (tp: any) => {
          const chk = m.querySelector('#f_isLoan');
          if (chk) chk.checked = true;
          m.querySelector('#f_loanUntil').value = __cliCtx.defaultLoanUntil(tp);
        };
        m.querySelector('#btn_loan_05')?.addEventListener('click', () => setLoanPreset('loan_0.5'));
        m.querySelector('#btn_loan_1')?.addEventListener('click', () => setLoanPreset('loan_1'));
        m.querySelector('#btn_loan_15')?.addEventListener('click', () => setLoanPreset('loan_1.5'));
        m.querySelector('#btn_loan_2')?.addEventListener('click', () => setLoanPreset('loan_2'));

        m.querySelector('#psv').onclick = async () => {
          const banCompVal = m.querySelector('#f_banComp')?.value || 'all';
          const banLeftVal = parseInt(m.querySelector('#f_banLeft')?.value || '0', 10) || 0;
          const banUntilVal = m.querySelector('#f_banUntil')?.value?.trim() || null;
          const banReasonVal = m.querySelector('#f_banReason')?.value?.trim() || '';
          const banLabelVal = m.querySelector('#f_banLabel')?.value?.trim() || '';

          const hasInjury = m.querySelector('#f_hasInjury')?.checked;
          const outUntilVal = m.querySelector('#f_outUntil')?.value?.trim();
          const outDaysVal = parseInt(m.querySelector('#f_outDays')?.value || '0', 10) || 0;
          const outReasonVal = m.querySelector('#f_outReason')?.value?.trim() || '';

          let outPayload: any = null;
          if (hasInjury && outUntilVal) {
            outPayload = {
              until: outUntilVal,
              days: outDaysVal || 14,
              label: outReasonVal || 'Травма',
              reason: outReasonVal || 'Травма'
            };
          }

          const isLoanVal = !!m.querySelector('#f_isLoan')?.checked;
          const loanFromVal = m.querySelector('#f_loanFrom')?.value?.trim() || '';
          const loanUntilVal = m.querySelector('#f_loanUntil')?.value?.trim() || '';
          const loanTermVal = m.querySelector('#f_loanTerm')?.value?.trim() || '';
          const selectedTeamVal = g('teamId');

          const r = await __cliCtx.act(() => __cliCtx.api('/admin/player', {
            banComp: banCompVal,
            banLeft: banLeftVal,
            banUntil: banUntilVal,
            banReason: banReasonVal,
            banLabel: banLabelVal,
            clearBan: clearAllBansFlag || (banLeftVal === 0 && !banUntilVal),
            clearAllBans: clearAllBansFlag,
            out: outPayload,
            clearInjury: !outPayload,
            isLoan: isLoanVal || !!(loanFromVal || loanUntilVal),
            clearLoan: !isLoanVal && !loanFromVal && !loanUntilVal,
            loanFrom: loanFromVal,
            loanUntil: loanUntilVal || null,
            loanTerm: loanTermVal,
            id: p?.id,
            name: g('name'),
            number: m.querySelector('#f_number')?.value || null,
            num: m.querySelector('#f_number')?.value || null,
            pos: g('pos'),
            altPositions: [...selectedAltPos],
            born: g('born'),
            nation: g('nation') || 'Россия',
            playedForOtherNationalTeam: m.querySelector('#f_playedForOtherNationalTeam')?.checked,
            otherNationalTeam: g('otherNationalTeam'),
            teamId: selectedTeamVal,
            abroadClub: selectedTeamVal === '__europe__' ? (m.querySelector('#f_abroadClub')?.value?.trim() || 'Европа') : '',
            abroadCountry: selectedTeamVal === '__europe__' ? (m.querySelector('#f_abroadCountry')?.value?.trim() || '') : '',
            style: g('style'),
            achievements: g('ach'),
            stats2y: g('stats2y'),
            form: g('form'),
            character: g('character'),
            news: g('news')
          }), 'Сохранено');
          if (r) { m.remove(); load(); }
        };
        if (p) m.querySelector('#pdl').onclick = async () => {
          if (confirm('Удалить игрока?')) {
            await __cliCtx.act(() => __cliCtx.api('/admin/player', { id: p.id, delete: 1 }), 'Удалён');
            m.remove(); load();
          }
        };
      });
    };

    let t: any;
    __cliCtx.$('#pq') && (__cliCtx.$('#pq').oninput = () => { clearTimeout(t); t = setTimeout(load, 250); });
    __cliCtx.$('#pt') && (__cliCtx.$('#pt').onchange = load);
    __cliCtx.$('#pnew') && (__cliCtx.$('#pnew').onclick = () => pform(null));
    load();
  }
  else if (__cliCtx.AT === 'referees') {
    const [rData, fxAll] = await Promise.all([
      __cliCtx.api('/admin/referees'),
      __cliCtx.api('/fixtures?compact=1').catch(() => [])
    ]);
    if (!isAlive()) return;
    const refs = rData.referees || [];
    const assts = rData.assistants || [];
    let rfLeagueFilter = window.__rfLeagueFilter || 'all';
    let rfVarFilter = window.__rfVarFilter || 'var_only';
    const hasRefLeague = (r: any, lg: any) => Array.isArray(r.leagues) && r.leagues.map((x: any) => String(x || '').toLowerCase()).includes(lg);
    const rplCount = refs.filter((r: any) => hasRefLeague(r, 'rpl')).length;
    const fnlCount = refs.filter((r: any) => hasRefLeague(r, 'fnl')).length;
    const filteredRefs = refs.filter((r: any) => rfLeagueFilter === 'all' ? true : hasRefLeague(r, rfLeagueFilter));
    const varSpecializedRefs = filteredRefs.filter((r: any) => r.varRole || Number(r.varMatches || 0) > 0 || Number(r.varRating || 0) > 0);
    const varPool = rfVarFilter === 'all' ? filteredRefs : (varSpecializedRefs.length ? varSpecializedRefs : filteredRefs);
    const varSortedRefs = [...varPool].sort((a: any, b: any) => {
      const dr = Number(b.varRating || 0) - Number(a.varRating || 0);
      if (Math.abs(dr) > 0.001) return dr;
      const dm = Number(b.varMatches || 0) - Number(a.varMatches || 0);
      if (dm !== 0) return dm;
      const dov = Number(b.varOverturnsTotal || 0) - Number(a.varOverturnsTotal || 0);
      if (dov !== 0) return dov;
      const dvr = (b.varRole ? 1 : 0) - (a.varRole ? 1 : 0);
      if (dvr !== 0) return dvr;
      return String(a.name || '').localeCompare(String(b.name || ''), 'ru');
    });
    const filteredAssts = assts.filter((a: any) => rfLeagueFilter === 'all' ? true : (!Array.isArray(a.leagues) || !a.leagues.length || hasRefLeague(a, rfLeagueFilter)));
    const aiSt = rData.aiStatus || {};
    const missingTotalAi = Math.max(Number(aiSt.missingHeadAi || 0), Number(aiSt.missingVarAi || 0));
    ab.innerHTML = `
      <div class="panel">
        <div class="row sp" style="margin-bottom:10px;gap:8px;flex-wrap:wrap">
          <h3 style="margin:0">Судейский корпус <span class="tag" style="background:#fef3c7;color:#92400e;margin-left:6px">🔒 Видно только администратору</span></h3>
          <div class="row" style="gap:8px;flex-wrap:wrap">
            <button class="btn" id="rf_eval_ai_missing" ${!aiSt.hasLLM ? 'disabled title="Не настроен ключ ИИ"' : ''}>🤖 Оценить неоценённые матчи ИИ${missingTotalAi > 0 ? ` (${missingTotalAi})` : ''}</button>
            <button class="btn alt" id="rf_eval_ai_force" ${!aiSt.hasLLM ? 'disabled title="Не настроен ключ ИИ"' : ''}>🔄 Переоценить все матчи ИИ (2–10)</button>
            <button class="btn alt" id="rf_all_bio">Сделать / обновить портрет всем арбитрам (ИИ)</button>
          </div>
        </div>
        <div class="small muted" style="margin-bottom:10px">
          🤖 Оценки за каждый матч ставит ИИ-инспектор по шкале <b>от 2.00 до 10.00</b>.
          ${(aiSt.totalHeadDone || aiSt.totalVarDone)
            ? ` Оценено ИИ: главные — <b>${(aiSt.totalHeadDone || 0) - (aiSt.missingHeadAi || 0)}</b> из <b>${aiSt.totalHeadDone || 0}</b> · ВАР — <b>${(aiSt.totalVarDone || 0) - (aiSt.missingVarAi || 0)}</b> из <b>${aiSt.totalVarDone || 0}</b>.`
            : ' Завершённых матчей пока нет.'}
          ${!aiSt.hasLLM ? ' <b style="color:#b91c1c">(ключ нейросети сейчас не настроен)</b>' : ''}
        </div>
        <div class="row" style="gap:8px;flex-wrap:wrap">
          <input id="rf_name" placeholder="Имя и фамилия" style="flex:2;min-width:180px">
          <input id="rf_city" placeholder="Город" style="flex:1;min-width:110px">
          <input id="rf_bio" placeholder="Портрет арбитра (необязательно)" style="flex:2;min-width:200px">
          <select id="rf_league_preset" style="width:auto;min-width:170px">
            <option value="rpl,cup,friendly">Корпус РПЛ (+ Кубок)</option>
            <option value="fnl,cup,friendly">Корпус ФНЛ (+ Кубок)</option>
            <option value="rpl,fnl,cup,friendly">РПЛ и ФНЛ (+ Кубок)</option>
          </select>
          <input id="rf_leagues" value="rpl,cup,friendly" placeholder="Лиги (rpl,fnl,cup,friendly)" style="flex:1;min-width:140px">
          <button class="btn alt" id="rf_add">Добавить судью</button>
        </div>
      </div>
      <div class="panel wrap">
        <div class="row sp" style="gap:8px;flex-wrap:wrap;margin-bottom:6px">
          <h3 style="margin:0">Таблица рейтинга главных и резервных арбитров (${filteredRefs.length}${rfLeagueFilter !== 'all' ? ` из ${refs.length}` : ''})</h3>
          <div class="row" style="gap:6px;flex-wrap:wrap" id="rf_league_filters">
            <button type="button" class="btn sm ${rfLeagueFilter === 'all' ? '' : 'alt'}" data-rfl="all">Все (${refs.length})</button>
            <button type="button" class="btn sm ${rfLeagueFilter === 'rpl' ? '' : 'alt'}" data-rfl="rpl">РПЛ (${rplCount})</button>
            <button type="button" class="btn sm ${rfLeagueFilter === 'fnl' ? '' : 'alt'}" data-rfl="fnl">ФНЛ (${fnlCount})</button>
          </div>
        </div>
        <p class="muted small">Рейтинг арбитра — среднее арифметическое оценок ИИ-инспектора за матчи в роли главного судьи (шкала <b>2.00–10.00</b>). В РПЛ и Пути РПЛ Кубка работают только судьи РПЛ, в ФНЛ — только судьи ФНЛ, в Пути регионов Кубка — судьи РПЛ и ФНЛ.</p>
        <table>
          <thead><tr><th>#</th><th class="l">Арбитр</th><th class="l">Город</th><th>Гл. матчи</th><th>ЖК</th><th>КК</th><th>Пен.</th><th>Ср. рейтинг</th><th></th></tr></thead>
          <tbody>
            ${filteredRefs.length ? filteredRefs.map((r: any, i: any) => {
              const extraRoles = (r.varMatches || 0) + (r.reserveMatches || 0);
              const hasMainR = Number(r.matches || 0) > 0 || Number(r.rating || 0) > 0;
              const mainR = Number(r.rating || 0);
              const ratingDisp = hasMainR ? mainR.toFixed(2) : '—';
              const mainColor = !hasMainR ? '#64748b' : mainR >= 7.8 ? '#15803d' : mainR < 6.0 ? '#b91c1c' : '#1e293b';
              const hasVarR = Number(r.varMatches || 0) > 0 || Number(r.varRating || 0) > 0;
              const isRpl = hasRefLeague(r, 'rpl');
              const isFnl = hasRefLeague(r, 'fnl');
              return `<tr>
              <td><b>${i + 1}</b></td>
              <td class="l">
                <a href="javascript:void(0)" data-rfp="${r.id}" style="font-weight:700;color:var(--deep);text-decoration:underline;text-underline-offset:3px">${__cliCtx.e(r.name)}</a>
                ${isRpl ? ` <span class="tag" style="background:#eff6ff;color:#1d4ed8;border-color:#bfdbfe">РПЛ</span>` : ''}
                ${isFnl ? ` <span class="tag" style="background:#ecfdf5;color:#166534;border-color:#86efac">ФНЛ</span>` : ''}
                ${r.varRole ? ` <span class="tag">${__cliCtx.e(r.varRole)}</span>` : ''}
                ${r.role && r.role !== 'Главный арбитр' ? ` <span class="tag" style="background:#f1f5f9;color:#475569">${__cliCtx.e(r.role)}</span>` : ''}
              </td>
              <td class="l">${__cliCtx.e(r.city)}</td>
              <td><b>${r.matches || 0}</b>${extraRoles > 0 ? `<div class="small muted">ВАР/рез: ${extraRoles}</div>` : ''}</td>
              <td>${r.yellows || 0}</td>
              <td>${r.reds || 0}</td>
              <td>${r.penalties || 0}</td>
              <td><b style="color:${mainColor}">${ratingDisp}</b>${hasVarR ? `<div class="small muted">ВАР: ${Number(r.varRating || 0).toFixed(2)}</div>` : ''}</td>
              <td><button class="btn alt sm" data-rfp="${r.id}">Профиль и история</button></td>
            </tr>`;
            }).join('') : `<tr><td colspan="9" class="muted" style="text-align:center;padding:18px">В выбранной категории пока нет арбитров</td></tr>`}
          </tbody>
        </table>
      </div>
      <div class="panel wrap">
        <div class="row sp" style="gap:8px;flex-wrap:wrap;margin-bottom:6px">
          <h3 style="margin:0">📺 Таблица рейтинга арбитров ВАР (VAR / AVAR) (${varSortedRefs.length})</h3>
          <div class="row" style="gap:6px;flex-wrap:wrap" id="rf_var_filters">
            <button type="button" class="btn sm ${rfVarFilter === 'var_only' ? '' : 'alt'}" data-rfv="var_only">Специалисты и матчи ВАР (${varSpecializedRefs.length})</button>
            <button type="button" class="btn sm ${rfVarFilter === 'all' ? '' : 'alt'}" data-rfv="all">Весь корпус (${filteredRefs.length})</button>
          </div>
        </div>
        <p class="muted small">Отдельный рейтинг работы в видеокомнате (VAR и AVAR, шкала <b>2.00–10.00</b>). Оценки главному VAR и ассистенту AVAR за каждый матч выставляет ИИ-инспектор с учётом точности вмешательств, проверок и допущенных просчётов.</p>
        <table>
          <thead><tr><th>#</th><th class="l">Арбитр</th><th class="l">Город</th><th>ВАР</th><th>АВАР</th><th>Пров.</th><th>Пересм.</th><th>Ошибки</th><th>Рейтинг ВАР</th><th></th></tr></thead>
          <tbody>
            ${varSortedRefs.length ? varSortedRefs.map((r: any, i: any) => {
              const hasVarRating = Number(r.varMatches || 0) > 0 || Number(r.varRating || 0) > 0;
              const varR = Number(r.varRating || 0);
              const varDisp = hasVarRating ? varR.toFixed(2) : '—';
              const varColor = !hasVarRating ? '#64748b' : varR >= 7.8 ? '#15803d' : varR < 6.0 ? '#b91c1c' : '#1e293b';
              const isRpl = hasRefLeague(r, 'rpl');
              const isFnl = hasRefLeague(r, 'fnl');
              return `<tr>
              <td><b>${i + 1}</b></td>
              <td class="l">
                <a href="javascript:void(0)" data-rfp="${r.id}" data-rftab="var_rating" style="font-weight:700;color:var(--deep);text-decoration:underline;text-underline-offset:3px">${__cliCtx.e(r.name)}</a>
                ${isRpl ? ` <span class="tag" style="background:#eff6ff;color:#1d4ed8;border-color:#bfdbfe">РПЛ</span>` : ''}
                ${isFnl ? ` <span class="tag" style="background:#ecfdf5;color:#166534;border-color:#86efac">ФНЛ</span>` : ''}
                ${r.varRole ? ` <span class="tag">${__cliCtx.e(r.varRole)}</span>` : ''}
              </td>
              <td class="l">${__cliCtx.e(r.city)}</td>
              <td><b>${r.varOnlyMatches || 0}</b></td>
              <td>${r.avarMatches || 0}</td>
              <td>${r.varChecksTotal || 0}</td>
              <td>${r.varOverturnsTotal || 0}</td>
              <td>${(r.varErrorsTotal || 0) > 0 ? `<b style="color:#b91c1c">${r.varErrorsTotal}</b>` : '0'}</td>
              <td><b style="color:${varColor}">${varDisp}</b></td>
              <td><button class="btn alt sm" data-rfp="${r.id}" data-rftab="var_rating">Разбор ВАР</button></td>
            </tr>`;
            }).join('') : `<tr><td colspan="10" class="muted" style="text-align:center;padding:18px">В выбранной категории пока нет арбитров ВАР</td></tr>`}
          </tbody>
        </table>
      </div>
      <div class="panel wrap">
        <h3>Помощники судьи (${filteredAssts.length}${rfLeagueFilter !== 'all' ? ` из ${assts.length}` : ''})</h3>
        <table>
          <thead><tr><th>#</th><th class="l">Помощник</th><th class="l">Город</th><th>Матчи</th><th>Ср. рейтинг</th><th></th></tr></thead>
          <tbody>
            ${filteredAssts.length ? filteredAssts.map((a: any, i: any) => {
              const isRpl = hasRefLeague(a, 'rpl');
              const isFnl = hasRefLeague(a, 'fnl');
              return `<tr>
              <td>${i + 1}</td>
              <td class="l">
                <a href="javascript:void(0)" data-asp="${a.id}" style="font-weight:700;color:var(--deep);text-decoration:underline;text-underline-offset:3px">${__cliCtx.e(a.name)}</a>
                ${isRpl ? ` <span class="tag" style="background:#eff6ff;color:#1d4ed8;border-color:#bfdbfe">РПЛ</span>` : ''}
                ${isFnl ? ` <span class="tag" style="background:#ecfdf5;color:#166534;border-color:#86efac">ФНЛ</span>` : ''}
              </td>
              <td class="l">${__cliCtx.e(a.city || '—')}</td>
              <td>${a.matches || 0}</td>
              <td><b>${(Number(a.matches || 0) > 0 || Number(a.rating || 0) > 0) ? Number(a.rating || 0).toFixed(2) : '—'}</b></td>
              <td><button class="btn alt sm" data-asp="${a.id}">Портрет / профиль</button></td>
            </tr>`;
            }).join('') : `<tr><td colspan="6" class="muted" style="text-align:center;padding:18px">В выбранной категории пока нет помощников</td></tr>`}
          </tbody>
        </table>
      </div>
      <div class="panel" style="margin-top:14px">
        <h3 style="margin:0 0 8px">Назначение судей на туры (сбалансированная ротация и учёт города)</h3>
        <div class="row" style="gap:8px;flex-wrap:wrap">
          <select id="rf_assign_comp" style="width:auto">
            <option value="rpl">РПЛ</option>
            <option value="fnl">Первая лига (ФНЛ)</option>
            <option value="cup">FONBET Кубок России</option>
          </select>
          <input id="rf_assign_round" type="number" min="1" value="1" style="width:90px" placeholder="Тур №"/>
          <button class="btn" id="rf_assign_btn">Назначить судей на тур</button>
          <button class="btn alt" id="rf_reassign_btn" type="button">🔄 Перераспределить будущие туры</button>
        </div>
        <p class="small muted" style="margin:6px 0 0">Кнопка «Перераспределить будущие туры» равномерно распределяет главных арбитров РПЛ, Первой лиги и Кубка на ещё не сыгранные туры согласно их допуску (РПЛ / ФНЛ).</p>
      </div>
      <div class="panel" style="margin-top:14px">
        <h3 style="margin:0 0 6px">⚖️ Назначение бригады арбитров на отдельный матч</h3>
        <p class="muted small" style="margin:0 0 10px">Выберите любой матч сезона, чтобы вручную поменять главного арбитра, помощников, резервного судью, ВАР и АВАР.</p>
        <div class="row" style="gap:8px;flex-wrap:wrap;margin-bottom:8px">
          <select id="rf_match_comp" style="width:auto">
            <option value="rpl">РПЛ</option>
            <option value="fnl">Первая лига (ФНЛ)</option>
            <option value="cup">FONBET Кубок России</option>
            <option value="supercup">Суперкубок России</option>
            <option value="all">Все турниры</option>
          </select>
          <select id="rf_match_sel" style="flex:1;min-width:280px"></select>
          <button class="btn" id="rf_match_edit_btn" type="button">⚖️ Изменить бригаду судей</button>
        </div>
        <div id="rf_match_crew_preview" class="small muted"></div>
      </div>`;
    ab.querySelectorAll('[data-rfl]').forEach((btn: any) => btn.onclick = () => {
      window.__rfLeagueFilter = btn.dataset.rfl;
      re();
    });
    ab.querySelectorAll('[data-rfv]').forEach((btn: any) => btn.onclick = () => {
      window.__rfVarFilter = btn.dataset.rfv;
      re();
    });
    const rfPresetSel = __cliCtx.$('#rf_league_preset');
    const rfLeaguesInp = __cliCtx.$('#rf_leagues');
    if (rfPresetSel && rfLeaguesInp) {
      rfPresetSel.onchange = () => { rfLeaguesInp.value = rfPresetSel.value; };
    }
    const rfCompSel = __cliCtx.$('#rf_match_comp');
    const rfMatchSel = __cliCtx.$('#rf_match_sel');
    const rfPreview = __cliCtx.$('#rf_match_crew_preview');
    const fillMatchSelector = () => {
      const compVal = rfCompSel.value;
      const curSeason = __cliCtx.S.st?.season || __cliCtx.S.st?.settings?.season;
      const allFx = (Array.isArray(fxAll) ? fxAll : []).filter((x: any) => (!curSeason || !x.season || x.season === curSeason) && (compVal === 'all' || x.comp === compVal));
      const sortedFx = [...allFx].sort((a: any, b: any) => {
        const aDone = a.status === 'done' ? 1 : 0;
        const bDone = b.status === 'done' ? 1 : 0;
        if (aDone !== bDone) return aDone - bDone;
        return String(a.date || '').localeCompare(String(b.date || '')) || (Number(a.round || 0) - Number(b.round || 0));
      });
      if (!sortedFx.length) {
        rfMatchSel.innerHTML = '<option value="">Нет матчей в выбранном турнире</option>';
        rfPreview.innerHTML = '';
        return;
      }
      const prevVal = rfMatchSel.value;
      rfMatchSel.innerHTML = sortedFx.map((x: any) => {
        const sc = x.status === 'done' ? ` (${x.hg}:${x.ag})` : (x.status === 'live' ? ' [LIVE]' : '');
        const lbl = x.label || __cliCtx.compName(x.comp);
        return `<option value="${__cliCtx.e(x.id)}">${__cliCtx.e(lbl)} · ${__cliCtx.e(x.homeName || __cliCtx.teamName(x.home))} — ${__cliCtx.e(x.awayName || __cliCtx.teamName(x.away))}${sc}</option>`;
      }).join('');
      if (prevVal && sortedFx.some((x: any) => x.id === prevVal)) rfMatchSel.value = prevVal;
      renderCrewPreview();
    };
    const renderCrewPreview = () => {
      const fxObj = (Array.isArray(fxAll) ? fxAll : []).find((x: any) => x.id === rfMatchSel.value);
      if (!fxObj) { rfPreview.innerHTML = ''; return; }
      const hasVar = __cliCtx.clientFixtureSupportsVar(fxObj);
      if (!fxObj.refereeName) {
        rfPreview.innerHTML = `Текущая бригада: <i>не назначена</i>${!hasVar ? ' · <b>Без VAR</b>' : ''}`;
        return;
      }
      rfPreview.innerHTML = `Текущая бригада: <b>${__cliCtx.e(fxObj.refereeName)}</b>` +
        (fxObj.assistants?.length ? ` · Помощники: ${fxObj.assistants.map(__cliCtx.e).join(', ')}` : '') +
        (fxObj.reserveReferee ? ` · Резервный: ${__cliCtx.e(fxObj.reserveReferee)}` : '') +
        ((hasVar && fxObj.varReferee) ? ` · ВАР: ${__cliCtx.e(fxObj.varReferee)}` : '') +
        ((hasVar && fxObj.avarReferee) ? ` · АВАР: ${__cliCtx.e(fxObj.avarReferee)}` : '') +
        (!hasVar ? ' · <b>Без VAR</b>' : '');
    };
    rfCompSel.onchange = fillMatchSelector;
    rfMatchSel.onchange = renderCrewPreview;
    fillMatchSelector();
    const rfMatchEditBtn = __cliCtx.$('#rf_match_edit_btn');
    if (rfMatchEditBtn) rfMatchEditBtn.onclick = () => {
      const fxObj = (Array.isArray(fxAll) ? fxAll : []).find((x: any) => x.id === rfMatchSel.value);
      if (!fxObj && !rfMatchSel.value) return __cliCtx.toast('Выберите матч');
      window.openMatchRefereeModal?.(fxObj || rfMatchSel.value, (savedFx: any) => {
        if (fxObj && savedFx && fxObj !== savedFx) Object.assign(fxObj, savedFx);
        renderCrewPreview();
      });
    };
    const rfAssignBtn = __cliCtx.$('#rf_assign_btn');
    if (rfAssignBtn) rfAssignBtn.onclick = async () => {
      const comp = __cliCtx.$('#rf_assign_comp')?.value;
      const round = __cliCtx.$('#rf_assign_round')?.value;
      const r = await __cliCtx.act(() => __cliCtx.api('/admin/referees/assign-round', { comp, round }), `Судьи назначены на тур ${round}`);
      if (r) re();
    };
    const rfReassignBtn = __cliCtx.$('#rf_reassign_btn');
    if (rfReassignBtn) {
      rfReassignBtn.onclick = async () => {
        const res = await __cliCtx.act(() => __cliCtx.api('/admin/referees/reassign-upcoming', {}));
        if (res) {
          __cliCtx.toast(`Перераспределено матчей: ${res.count || 0} · задействовано главных судей: ${res.uniqueHeadRefs || 0}`);
          re();
        }
      };
    }
    const runBulkAiEval = async (force: any) => {
      const msg = force
        ? 'Все завершённые матчи переоценены ИИ (2.00–10.00)'
        : 'Неоценённые матчи получили оценки ИИ (2.00–10.00)';
      const r = await __cliCtx.act(() => __cliCtx.api('/admin/referees/evaluate-ai', { force }), msg);
      if (r) {
        if (r.evaluated === 0 && !r.failed) __cliCtx.toast('Все завершённые матчи уже оценены ИИ');
        else __cliCtx.toast(`ИИ оценил матчей: ${r.evaluated || 0}${r.failed ? ` · ошибок: ${r.failed}` : ''}`);
        re();
      }
    };
    const rfEvalMissingBtn = __cliCtx.$('#rf_eval_ai_missing');
    if (rfEvalMissingBtn) rfEvalMissingBtn.onclick = () => runBulkAiEval(false);
    const rfEvalForceBtn = __cliCtx.$('#rf_eval_ai_force');
    if (rfEvalForceBtn) rfEvalForceBtn.onclick = () => runBulkAiEval(true);
    const rfAllBioBtn = __cliCtx.$('#rf_all_bio');
    if (rfAllBioBtn) rfAllBioBtn.onclick = async () => {
      const r = await __cliCtx.act(() => __cliCtx.api('/admin/referees/portfolios-all', {}), 'Портреты всех арбитров и ассистентов обновлены');
      if (r) re();
    };
    const rfAddBtn = __cliCtx.$('#rf_add');
    if (rfAddBtn) rfAddBtn.onclick = async () => {
      const r = await __cliCtx.act(() => __cliCtx.api('/admin/referee', {
        name: __cliCtx.$('#rf_name')?.value || '',
        city: __cliCtx.$('#rf_city')?.value || '',
        bio: __cliCtx.$('#rf_bio')?.value || '',
        rating: 0,
        leagues: (__cliCtx.$('#rf_leagues')?.value || '').split(',').map((s: any) => s.trim().toLowerCase()).filter(Boolean)
      }), 'Судья добавлен');
      if (r) re();
    };
    ab.querySelectorAll('[data-asp]').forEach((b: any) => b.onclick = () => {
      const a = assts.find((x: any) => x.id === b.dataset.asp);
      if (!a) return;
      const curLeagues = Array.isArray(a.leagues) ? a.leagues.map((x: any) => String(x || '').toLowerCase()) : ['rpl', 'cup', 'friendly'];
      const m = __cliCtx.modal(`
        <div class="row sp" style="margin-bottom:8px">
          <h3 style="margin:0">Профиль помощника судьи: ${__cliCtx.e(a.name)}</h3>
          <button type="button" class="btn alt sm" id="as_close">✕</button>
        </div>
        <p class="small"><b>Матчи:</b> ${a.matches || 0} · <b>Рейтинг:</b> ${Number(a.rating || 0).toFixed(2)} <span class="tag" style="background:#fef3c7;color:#92400e">🔒 Только для админа</span></p>
        <div class="row" style="gap:10px;flex-wrap:wrap;margin-bottom:8px">
          <div style="flex:1;min-width:160px">
            <label>Город</label>
            <input id="as_city_inp" value="${__cliCtx.e(a.city || '')}" placeholder="Например, Москва">
          </div>
          <div style="flex:1;min-width:180px">
            <label>Допуск к лигам</label>
            <div class="row" style="gap:12px;margin-top:6px">
              <label style="display:flex;align-items:center;gap:5px;font-weight:600;margin:0"><input type="checkbox" id="as_lg_rpl" ${curLeagues.includes('rpl') ? 'checked' : ''}> РПЛ</label>
              <label style="display:flex;align-items:center;gap:5px;font-weight:600;margin:0"><input type="checkbox" id="as_lg_fnl" ${curLeagues.includes('fnl') ? 'checked' : ''}> ФНЛ</label>
            </div>
          </div>
        </div>
        <label>Портрет помощника судьи (можно редактировать вручную)</label>
        <textarea id="as_bio_inp" rows="5" placeholder="Опишите манеру работы ассистента на линии, точность офсайдов, взаимодействие с главным арбитром...">${__cliCtx.e(a.bio || '')}</textarea>
        <div class="row" style="margin-top:12px">
          <button type="button" class="btn" id="as_save_bio">💾 Сохранить профиль</button>
        </div>
      `);
      m.querySelector('#as_close').onclick = () => m.remove();
      m.querySelector('#as_save_bio').onclick = async () => {
        const newBio = m.querySelector('#as_bio_inp').value;
        const newCity = m.querySelector('#as_city_inp').value.trim();
        const nextLeagues: any = [];
        if (m.querySelector('#as_lg_rpl').checked) nextLeagues.push('rpl');
        if (m.querySelector('#as_lg_fnl').checked) nextLeagues.push('fnl');
        nextLeagues.push('cup', 'friendly');
        const res = await __cliCtx.act(() => __cliCtx.api('/admin/assistant', { id: a.id, bio: newBio, city: newCity, leagues: nextLeagues }), 'Профиль помощника сохранён');
        if (res) {
          a.bio = newBio;
          a.city = newCity;
          a.leagues = nextLeagues;
          re();
        }
      };
    });

    const openRefereeModal = async (refId: any, initialTab: any = 'profile') => {
      const m = __cliCtx.modal('<div style="padding:20px;text-align:center" class="muted">Загрузка профиля, истории матчей и аналитики арбитра…</div>');
      if (m.firstElementChild) m.firstElementChild.style.maxWidth = '900px';
      let det: any;
      try {
        det = await __cliCtx.api('/admin/referee/' + encodeURIComponent(refId) + '/details');
      } catch (err: any) {
        m.remove();
        __cliCtx.toast(err.message || 'Не удалось загрузить профиль арбитра', true);
        return;
      }
      const r = det.referee || {};
      const history = det.history || [];
      const rb = det.ratingBreakdown || {};
      const vrb = det.varRatingBreakdown || {};
      const tc = det.tierComparison || {};
      const topSt = tc.top || {};
      const weakSt = tc.weak || {};
      const midSt = tc.mid || {};

      let activeModalTab = initialTab || 'profile';
      let histFilter = 'all';
      let ratingFilter = 'head';
      let varRatingFilter = 'all';

      const reloadRefDetails = async () => {
        try {
          const fresh = await __cliCtx.api('/admin/referee/' + encodeURIComponent(refId) + '/details');
          if (fresh && fresh.referee) {
            det = fresh;
            renderModalBody();
            re();
          }
        } catch (err: any) {
          __cliCtx.toast(err.message || 'Не удалось обновить данные арбитра', true);
        }
      };

      const tierBadge = (t: any, reason: any) => {
        if (t === 'top') return `<span class="tag" style="background:#fef2f2;color:#b91c1c;border-color:#fca5a5" title="${__cliCtx.e(reason || '')}">🔥 Топовый</span>`;
        if (t === 'weak') return `<span class="tag" style="background:#f1f5f9;color:#475569;border-color:#cbd5e1" title="${__cliCtx.e(reason || '')}">📉 Слабый</span>`;
        return `<span class="tag" style="background:#eff6ff;color:#1d4ed8;border-color:#bfdbfe" title="${__cliCtx.e(reason || '')}">⚖️ Обычный</span>`;
      };

      const fmtSigned = (v: any) => {
        const num = Number(v || 0);
        return (num > 0 ? '+' : '') + num.toFixed(2);
      };

      const sourceBadge = (src: any) => src === 'ai'
        ? `<span class="tag" style="background:#f0fdf4;color:#15803d;border-color:#86efac">🤖 ИИ-инспектор</span>`
        : `<span class="tag" style="background:#fef3c7;color:#92400e;border-color:#fcd34d">⏳ Не оценено ИИ</span>`;

      const renderFactorCard = (f: any) => {
        if (f.isContext) {
          return `<div style="border:1px solid var(--line);border-radius:6px;padding:7px 9px;background:#fcfcfd">
            <div class="row sp" style="margin-bottom:3px">
              <b class="small">${__cliCtx.e(f.label)}</b>
              <span class="small muted">контекст</span>
            </div>
            <div class="small muted" style="line-height:1.4">${__cliCtx.e(f.reason)}</div>
          </div>`;
        }
        const fv = Number(f.delta || 0);
        const valTxt = f.isBase ? fv.toFixed(2) : fmtSigned(fv);
        const fc = f.isBase ? (fv >= 7.8 ? '#15803d' : fv < 6.0 ? '#b91c1c' : '#1e293b') : (fv > 0 ? '#15803d' : fv < 0 ? '#b91c1c' : '#475569');
        return `<div style="border:1px solid var(--line);border-radius:6px;padding:7px 9px;background:#fcfcfd">
          <div class="row sp" style="margin-bottom:3px">
            <b class="small">${__cliCtx.e(f.label)}</b>
            <b class="small" style="color:${fc}">${valTxt}</b>
          </div>
          <div class="small muted" style="line-height:1.4">${__cliCtx.e(f.reason)}</div>
        </div>`;
      };

      const renderRatingMatches = () => {
        const history = det.history || [];
        const list = history.filter((h: any) => ratingFilter === 'head' ? h.roleInMatch === 'head' : true);
        if (!history.length) {
          return '<div class="empty">Отработанных матчей пока нет — подробная оценка за каждую игру появится после первого проведённого матча.</div>';
        }
        if (!list.length) {
          return '<div class="empty">Матчей в роли главного судьи пока нет. Переключите фильтр на «Все отработанные», чтобы увидеть игры в других ролях.</div>';
        }
        return `<div style="display:flex;flex-direction:column;gap:10px">
          ${list.map((h: any) => {
            const scoreTxt = `<b>${h.hg} : ${h.ag}</b>${h.pen ? ` <span class="small muted">(пен. ${h.pen[0]}:${h.pen[1]})</span>` : ''}`;
            if (h.roleInMatch !== 'head') {
              return `<div style="border:1px solid var(--line);border-radius:8px;padding:10px 12px;background:#f8fafc">
                <div class="row sp" style="gap:8px;flex-wrap:wrap;margin-bottom:6px">
                  <div>
                    <a href="#/match/${h.fid}" data-close-modal="1" style="font-weight:700;color:var(--deep)">${__cliCtx.e(h.homeName)} — ${__cliCtx.e(h.awayName)}</a> · ${scoreTxt}
                    <span class="small muted" style="margin-left:6px">${__cliCtx.e(__cliCtx.fmtD(h.date || ''))} · ${__cliCtx.e(h.label || h.comp)}</span>
                  </div>
                  <div class="row" style="gap:6px">
                    ${tierBadge(h.tier, h.tierReason)}
                    <span class="tag">${__cliCtx.e(h.roleLabel)}</span>
                    ${(h.roleInMatch === 'var' || h.roleInMatch === 'avar') && h.varMatchRating != null
                      ? `<span class="tag" style="background:#eff6ff;color:#1d4ed8;border-color:#bfdbfe">📺 ВАР: ${Number(h.varMatchRating).toFixed(2)}</span>`
                      : `<span class="tag" style="background:#e2e8f0;color:#334155">без оценки гл. судьи</span>`}
                  </div>
                </div>
                <div class="small muted">${__cliCtx.e(h.ratingExplanation || '')}</div>
              </div>`;
            }
            const mr = h.evalSource === 'ai' && h.matchRating != null ? Number(h.matchRating) : null;
            const gColor = mr === null ? '#64748b' : (mr >= 7.8 ? '#15803d' : mr < 6.0 ? '#b91c1c' : '#334155');
            const gBg = mr === null ? '#f8fafc' : (mr >= 7.8 ? '#ecfdf5' : mr < 6.0 ? '#fef2f2' : '#f1f5f9');
            const gBorder = mr === null ? '#cbd5e1' : (mr >= 7.8 ? '#86efac' : mr < 6.0 ? '#fca5a5' : '#cbd5e1');
            return `<div style="border:1px solid var(--line);border-radius:10px;padding:12px;background:#fff">
              <div class="row sp" style="gap:8px;flex-wrap:wrap;margin-bottom:8px">
                <div>
                  <div>
                    <a href="#/match/${h.fid}" data-close-modal="1" style="font-weight:700;color:var(--deep);font-size:15px">${__cliCtx.e(h.homeName)} — ${__cliCtx.e(h.awayName)}</a> · ${scoreTxt}
                  </div>
                  <div class="small muted" style="margin-top:3px;display:flex;gap:6px;flex-wrap:wrap;align-items:center">
                    <span>${__cliCtx.e(__cliCtx.fmtD(h.date || ''))}${h.time ? ` ${__cliCtx.e(h.time)}` : ''} · ${__cliCtx.e(h.label || h.comp)}</span>
                    ${tierBadge(h.tier, h.tierReason)}
                    ${sourceBadge(h.evalSource)}
                  </div>
                </div>
                <div class="row" style="gap:8px;align-items:center">
                  <div style="display:flex;align-items:center;gap:6px;background:${gBg};border:1px solid ${gBorder};border-radius:8px;padding:6px 10px">
                    <span class="small muted">Оценка ИИ (2–10):</span>
                    <b style="color:${gColor};font-size:15px">${mr !== null ? mr.toFixed(2) : '—'}</b>
                  </div>
                  <button type="button" class="btn alt sm" data-eval-fid="${h.fid}">🤖 ${h.evalSource === 'ai' ? 'Переоценить ИИ' : 'Оценить ИИ'}</button>
                </div>
              </div>

              <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:8px;margin-bottom:8px">
                ${(h.ratingFactors || []).map(renderFactorCard).join('')}
              </div>

              <div class="small" style="padding:7px 10px;background:${h.evalSource === 'ai' ? '#f0fdf4' : '#fffbeb'};border:1px solid ${h.evalSource === 'ai' ? '#bbf7d0' : '#fde68a'};border-radius:6px;color:${h.evalSource === 'ai' ? '#14532d' : '#78350f'}">
                <b>Вердикт:</b> ${__cliCtx.e(h.ratingExplanation || '')}
              </div>
            </div>`;
          }).join('')}
        </div>`;
      };

      const renderVarRatingMatches = () => {
        const history = det.history || [];
        const varHist = history.filter((h: any) => h.roleInMatch === 'var' || h.roleInMatch === 'avar');
        const list = varHist.filter((h: any) => varRatingFilter === 'all' ? true : h.roleInMatch === varRatingFilter);
        if (!varHist.length) {
          return '<div class="empty">Отработанных матчей в роли VAR или AVAR пока нет — подробный разбор оценки видеокомнаты появится после первого матча на ВАР.</div>';
        }
        if (!list.length) {
          return '<div class="empty">Матчей в выбранной роли видеокомнаты пока нет.</div>';
        }
        return `<div style="display:flex;flex-direction:column;gap:10px">
          ${list.map((h: any) => {
            const scoreTxt = `<b>${h.hg} : ${h.ag}</b>${h.pen ? ` <span class="small muted">(пен. ${h.pen[0]}:${h.pen[1]})</span>` : ''}`;
            const vmr = h.varEvalSource === 'ai' && h.varMatchRating != null ? Number(h.varMatchRating) : null;
            const gColor = vmr === null ? '#64748b' : (vmr >= 7.8 ? '#15803d' : vmr < 6.0 ? '#b91c1c' : '#1d4ed8');
            const gBg = vmr === null ? '#f8fafc' : (vmr >= 7.8 ? '#ecfdf5' : vmr < 6.0 ? '#fef2f2' : '#eff6ff');
            const gBorder = vmr === null ? '#cbd5e1' : (vmr >= 7.8 ? '#86efac' : vmr < 6.0 ? '#fca5a5' : '#bfdbfe');
            return `<div style="border:1px solid var(--line);border-radius:10px;padding:12px;background:#fff">
              <div class="row sp" style="gap:8px;flex-wrap:wrap;margin-bottom:8px">
                <div>
                  <div>
                    <a href="#/match/${h.fid}" data-close-modal="1" style="font-weight:700;color:var(--deep);font-size:15px">${__cliCtx.e(h.homeName)} — ${__cliCtx.e(h.awayName)}</a> · ${scoreTxt}
                  </div>
                  <div class="small muted" style="margin-top:3px;display:flex;gap:6px;flex-wrap:wrap;align-items:center">
                    <span>${__cliCtx.e(__cliCtx.fmtD(h.date || ''))}${h.time ? ` ${__cliCtx.e(h.time)}` : ''} · ${__cliCtx.e(h.label || h.comp)}</span>
                    <span class="tag">${__cliCtx.e(h.roleLabel)}</span>
                    ${tierBadge(h.tier, h.tierReason)}
                    ${sourceBadge(h.varEvalSource)}
                  </div>
                </div>
                <div class="row" style="gap:8px;align-items:center">
                  <div style="display:flex;align-items:center;gap:6px;background:${gBg};border:1px solid ${gBorder};border-radius:8px;padding:6px 10px">
                    <span class="small muted">Оценка ВАР:</span>
                    <b style="color:${gColor};font-size:15px">${vmr !== null ? vmr.toFixed(2) : '—'}</b>
                  </div>
                  <button type="button" class="btn alt sm" data-eval-fid="${h.fid}">🤖 ${h.varEvalSource === 'ai' ? 'Переоценить ИИ' : 'Оценить ИИ'}</button>
                </div>
              </div>

              <div class="small muted" style="margin-bottom:8px">
                Эпизодов ВАР: <b>${h.varEpisodes ?? 0}</b> · Пересмотров: <b>${h.varOverturns ?? 0}</b> · Подтверждений: <b>${h.varConfirmations ?? 0}</b> · Ошибок в протоколе: <b style="color:${(h.refErr || 0) > 0 ? '#b91c1c' : '#15803d'}">${h.refErr ?? 0}</b>
              </div>

              <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:8px;margin-bottom:8px">
                ${(h.varFactors || []).map(renderFactorCard).join('')}
              </div>

              <div class="small" style="padding:7px 10px;background:${h.varEvalSource === 'ai' ? '#eff6ff' : '#fffbeb'};border:1px solid ${h.varEvalSource === 'ai' ? '#bfdbfe' : '#fde68a'};border-radius:6px;color:${h.varEvalSource === 'ai' ? '#1e3a8a' : '#78350f'}">
                <b>Вердикт ВАР:</b> ${__cliCtx.e(h.varRatingExplanation || '')}
              </div>
            </div>`;
          }).join('')}
        </div>`;
      };

      const renderHistoryRows = () => {
        const history = det.history || [];
        if (!history.length) {
          return '<div class="empty">Отработанных матчей пока нет.</div>';
        }
        const filtered = history.filter((h: any) => {
          if (histFilter === 'top') return h.tier === 'top';
          if (histFilter === 'mid') return h.tier === 'mid';
          if (histFilter === 'weak') return h.tier === 'weak';
          if (histFilter === 'head') return h.roleInMatch === 'head';
          if (histFilter === 'var') return h.roleInMatch === 'var' || h.roleInMatch === 'avar';
          return true;
        });
        if (!filtered.length) {
          return '<div class="empty">По выбранному фильтру отработанных матчей нет.</div>';
        }
        return `<div class="wrap"><table>
          <thead><tr>
            <th class="l">Дата / Турнир</th>
            <th class="l">Отработанный матч</th>
            <th class="l">Роль</th>
            <th>ЖК</th>
            <th>КК</th>
            <th>Пен.</th>
            <th>Ошибки</th>
            <th>Оценка (2–10)</th>
          </tr></thead>
          <tbody>
            ${filtered.map((h: any) => {
              const scoreTxt = `<b>${h.hg} : ${h.ag}</b>${h.pen ? ` <span class="small muted">(пен. ${h.pen[0]}:${h.pen[1]})</span>` : ''}`;
              const mr = h.roleInMatch === 'head' && h.evalSource === 'ai' && h.matchRating != null ? Number(h.matchRating) : null;
              const vmr = (h.roleInMatch === 'var' || h.roleInMatch === 'avar') && h.varEvalSource === 'ai' && h.varMatchRating != null ? Number(h.varMatchRating) : null;
              const gradeTxt = mr !== null
                ? `<b style="color:${mr >= 7.8 ? '#15803d' : mr < 6.0 ? '#b91c1c' : '#334155'}" title="Оценка ИИ-инспектора">🤖 ${mr.toFixed(2)}</b>`
                : vmr !== null
                  ? `<b style="color:${vmr >= 7.8 ? '#15803d' : vmr < 6.0 ? '#b91c1c' : '#1d4ed8'}" title="Оценка ИИ-инспектора (ВАР)">📺 🤖 ${vmr.toFixed(2)}</b>`
                  : (h.roleInMatch === 'head' || h.roleInMatch === 'var' || h.roleInMatch === 'avar' ? '<span class="muted" title="Ожидает оценки ИИ">⏳ ИИ</span>' : '<span class="muted">—</span>');
              return `<tr>
                <td class="l" style="white-space:nowrap">
                  <div><b>${__cliCtx.e(__cliCtx.fmtD(h.date || ''))}</b>${h.time ? ` <span class="small muted">${__cliCtx.e(h.time)}</span>` : ''}</div>
                  <div class="small muted">${__cliCtx.e(h.label || h.comp)}</div>
                </td>
                <td class="l" style="white-space:normal;min-width:210px">
                  <div><a href="#/match/${h.fid}" data-close-modal="1" style="font-weight:700;color:var(--deep)">${__cliCtx.e(h.homeName)} — ${__cliCtx.e(h.awayName)}</a> · ${scoreTxt}</div>
                  <div style="margin-top:4px;display:flex;gap:6px;flex-wrap:wrap;align-items:center">
                    ${tierBadge(h.tier, h.tierReason)}
                    <span class="small muted">${__cliCtx.e(h.tierReason || '')}</span>
                  </div>
                </td>
                <td class="l"><span class="tag">${__cliCtx.e(h.roleLabel)}</span></td>
                <td>${h.yc ?? 0}</td>
                <td>${h.rc ?? 0}</td>
                <td>${h.penCount ?? 0}</td>
                <td>${h.refErr ? `<b style="color:#b91c1c">${h.refErr}</b>` : '0'}</td>
                <td>${gradeTxt}</td>
              </tr>`;
            }).join('')}
          </tbody>
        </table></div>`;
      };

      const renderModalBody = () => {
        const box = m.firstElementChild;
        if (!box) return;
        const r = det.referee || {};
        const history = det.history || [];
        const rb = det.ratingBreakdown || {};
        const vrb = det.varRatingBreakdown || {};
        const tc = det.tierComparison || {};
        const topSt = tc.top || {};
        const weakSt = tc.weak || {};
        const midSt = tc.mid || {};
        const hasMainRating = Number(r.matches || 0) > 0 || Number(r.rating || 0) > 0;
        const hasVarRating = Number(r.varMatches || 0) > 0 || Number(r.varRating || 0) > 0;
        const extraRoleCount = (r.varMatches || 0) + (r.reserveMatches || 0);
        const varHistCount = history.filter((x: any) => x.roleInMatch === 'var' || x.roleInMatch === 'avar').length;
        box.innerHTML = `
          <div class="row sp" style="align-items:flex-start;gap:10px;margin-bottom:10px">
            <div>
              <div class="row" style="gap:8px;align-items:center">
                <h3 style="margin:0;font-size:19px">${__cliCtx.e(r.name)}</h3>
                <span class="tag" style="background:#fef3c7;color:#92400e;font-weight:700">🔒 Только для админа</span>
                ${r.varRole ? `<span class="tag">${__cliCtx.e(r.varRole)}</span>` : ''}
                ${r.role && r.role !== 'Главный арбитр' ? `<span class="tag" style="background:#f1f5f9;color:#475569">${__cliCtx.e(r.role)}</span>` : ''}
              </div>
              <div class="small muted" style="margin-top:4px">
                Город: <b>${__cliCtx.e(r.city || '—')}</b> · Возраст: <b>${r.age || 40} лет</b> · Лиги: <b>${(r.leagues || []).join(', ').toUpperCase() || '—'}</b>
              </div>
            </div>
            <button type="button" class="btn alt sm" id="rf_m_close">✕ Закрыть</button>
          </div>

          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(115px,1fr));gap:8px;margin-bottom:14px">
            <div style="background:var(--soft);border:1px solid var(--line);border-radius:8px;padding:8px 10px">
              <div class="small muted">Средний рейтинг</div>
              <div style="font-size:18px;font-weight:800;color:var(--deep)">${hasMainRating ? Number(r.rating || 0).toFixed(2) : '—'}</div>
              ${!(r.matches > 0) && rb.seedRating ? `<div class="small muted">класс до старта: ${Number(rb.seedRating).toFixed(2)}</div>` : ''}
            </div>
            <div style="background:#eff6ff;border:1px solid #bfdbfe;border-radius:8px;padding:8px 10px">
              <div class="small muted">Рейтинг ВАР</div>
              <div style="font-size:18px;font-weight:800;color:#1d4ed8">${hasVarRating ? Number(r.varRating || 0).toFixed(2) : '—'}</div>
              <div class="small muted">ВАР: ${r.varOnlyMatches || 0} · АВАР: ${r.avarMatches || 0}</div>
            </div>
            <div style="background:var(--soft);border:1px solid var(--line);border-radius:8px;padding:8px 10px">
              <div class="small muted">Главным судьёй</div>
              <div style="font-size:18px;font-weight:800">${r.matches || 0}</div>
              <div class="small muted">ВАР/рез.: ${extraRoleCount} · всего: ${history.length}</div>
            </div>
            <div style="background:var(--soft);border:1px solid var(--line);border-radius:8px;padding:8px 10px">
              <div class="small muted">ЖК / КК</div>
              <div style="font-size:18px;font-weight:800">${r.yellows || 0} / <span style="color:${(r.reds || 0) > 0 ? '#b91c1c' : 'inherit'}">${r.reds || 0}</span></div>
            </div>
            <div style="background:var(--soft);border:1px solid var(--line);border-radius:8px;padding:8px 10px">
              <div class="small muted">Пенальти</div>
              <div style="font-size:18px;font-weight:800">${r.penalties || 0}</div>
            </div>
          </div>

          <div class="tabs" id="rf_m_tabs">
            <button type="button" class="${activeModalTab === 'profile' ? 'on' : ''}" data-mtab="profile">✍️ Портрет и профиль</button>
            <button type="button" class="${activeModalTab === 'rating' ? 'on' : ''}" data-mtab="rating">⭐ Рейтинг</button>
            <button type="button" class="${activeModalTab === 'var_rating' ? 'on' : ''}" data-mtab="var_rating">📺 Рейтинг ВАР${varHistCount ? ` (${varHistCount})` : ''}</button>
            <button type="button" class="${activeModalTab === 'analytics' ? 'on' : ''}" data-mtab="analytics">⚖️ Топ vs Слабые</button>
            <button type="button" class="${activeModalTab === 'history' ? 'on' : ''}" data-mtab="history">📜 История игр (${history.length})</button>
          </div>

          <div id="rf_tab_profile" style="display:${activeModalTab === 'profile' ? 'block' : 'none'}">
            <p class="small muted" style="margin:0 0 8px">Напишите портрет арбитра вручную — этот текст напрямую используется при судействе матчей в симуляторе и виден только вам.</p>
            <label style="margin-top:4px">Подробный портрет арбитра</label>
            <textarea id="rf_bio_inp" rows="6" placeholder="Опишите биографию, характер, как держит игру, реакцию на давление трибун, работу с карточками и ВАР...">${__cliCtx.e(r.bio || '')}</textarea>
            <div class="row" style="gap:8px;margin-top:10px;flex-wrap:wrap">
              <div style="flex:1;min-width:130px">
                <label style="margin-top:2px">Город</label>
                <input id="rf_city_inp" value="${__cliCtx.e(r.city || '')}">
              </div>
              <div style="width:90px">
                <label style="margin-top:2px">Возраст</label>
                <input id="rf_age_inp" type="number" min="22" max="65" value="${r.age || 40}">
              </div>
              <div style="width:155px">
                <label style="margin-top:2px">Рейтинг (2–10) ${r.matches > 0 ? '(авто ИИ)' : '(до 1-го матча)'}</label>
                <input id="rf_rating_inp" type="number" step="0.05" min="0" max="10" placeholder="2.00–10.00" value="${Number(r.rating || 0).toFixed(2)}" ${r.matches > 0 ? 'disabled title="После начала сезона рейтинг считается автоматически как среднее оценок ИИ за матчи (2.00–10.00)"' : 'title="От 2.00 до 10.00 (или 0 — не задан)"'}>
              </div>
              <div style="width:165px">
                <label style="margin-top:2px">Рейтинг ВАР (2–10) ${r.varMatches > 0 ? '(авто ИИ)' : '(до 1-го ВАР)'}</label>
                <input id="rf_var_rating_inp" type="number" step="0.05" min="0" max="10" placeholder="2.00–10.00" value="${Number(r.varRating || 0).toFixed(2)}" ${r.varMatches > 0 ? 'disabled title="После первого матча на ВАР/АВАР рейтинг считается автоматически как среднее оценок ИИ видеокомнаты (2.00–10.00)"' : 'title="От 2.00 до 10.00 (или 0 — не задан)"'}>
              </div>
              <div style="flex:1;min-width:120px">
                <label style="margin-top:2px">Роль VAR</label>
                <input id="rf_varRole_inp" value="${__cliCtx.e(r.varRole || '')}" placeholder="ВАР/АВАР или пусто">
              </div>
            </div>
            <div style="margin-top:10px">
              <label style="margin-top:2px;display:block;margin-bottom:6px">Допуск к турнирам (лиги судейства)</label>
              <div class="row" style="gap:14px;flex-wrap:wrap;background:#f8fafc;border:1px solid var(--line);border-radius:8px;padding:8px 12px">
                ${[['rpl', 'РПЛ (и Путь РПЛ Кубка)'], ['fnl', 'Первая лига (ФНЛ)'], ['cup', 'Кубок России (Путь регионов)'], ['friendly', 'Товарищеские']].map(([lg, lbl]: any) => {
                  const chk = (r.leagues || []).map((x: any) => String(x || '').toLowerCase()).includes(lg) ? 'checked' : '';
                  return `<label style="display:flex;align-items:center;gap:6px;font-size:13px;cursor:pointer;margin:0"><input type="checkbox" class="rf_league_chk" value="${lg}" ${chk}> <span>${lbl}</span></label>`;
                }).join('')}
              </div>
            </div>
            <div class="row" style="margin-top:14px;gap:10px;flex-wrap:wrap">
              <button type="button" class="btn" id="rf_save_btn">💾 Сохранить портрет и профиль</button>
              <button type="button" class="btn alt" id="rf_gen_bio">✨ Сгенерировать портрет (ИИ)</button>
            </div>
          </div>

          <div id="rf_tab_rating" style="display:${activeModalTab === 'rating' ? 'block' : 'none'}">
            <div class="panel" style="background:#f8fafc;margin-bottom:12px">
              <div class="row sp" style="gap:8px;flex-wrap:wrap;margin-bottom:8px">
                <h4 style="margin:0">🤖 Как ИИ оценивает главного арбитра (2.00–10.00)</h4>
                ${(rb.headMatches > 0) ? `<button type="button" class="btn sm" id="rf_modal_eval_all">🤖 Оценить / переоценить все игры ИИ</button>` : ''}
              </div>
              <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px;margin-bottom:10px">
                <div style="background:#ecfdf5;border:1px solid #86efac;border-radius:8px;padding:8px">
                  <div class="small muted">Средний рейтинг (сезон)</div>
                  <b style="color:#166534">${(rb.headMatches > 0 || rb.currentRating > 0) ? Number(rb.currentRating ?? r.rating ?? 0).toFixed(2) : '—'}</b>
                </div>
                <div style="background:#fff;border:1px solid var(--line);border-radius:8px;padding:8px">
                  <div class="small muted">Главных / ИИ-оценок</div>
                  <b>${rb.headMatches ?? r.matches ?? 0} / <span style="color:#15803d">${rb.aiEvaluatedMatches ?? 0}</span></b>
                </div>
                <div style="background:#fff;border:1px solid var(--line);border-radius:8px;padding:8px">
                  <div class="small muted">Лучшая оценка</div>
                  <b style="color:#15803d">${Number(rb.bestRating || 0) > 0 ? Number(rb.bestRating).toFixed(2) : '—'}</b>
                </div>
                <div style="background:#fff;border:1px solid var(--line);border-radius:8px;padding:8px">
                  <div class="small muted">Худшая оценка</div>
                  <b style="color:${Number(rb.worstRating || 0) > 0 && Number(rb.worstRating) < 6.0 ? '#b91c1c' : '#334155'}">${Number(rb.worstRating || 0) > 0 ? Number(rb.worstRating).toFixed(2) : '—'}</b>
                </div>
                <div style="background:#fff;border:1px solid var(--line);border-radius:8px;padding:8px">
                  <div class="small muted">ВАР / Резервный</div>
                  <b>${rb.varMatches ?? r.varMatches ?? 0} / ${rb.reserveMatches ?? r.reserveMatches ?? 0}</b>
                </div>
              </div>
              <div class="small muted" style="margin-bottom:8px">
                Средние показатели (по ${rb.recordedMatches || 0} отработанным матчам в поле): <b>${rb.averages?.ycPerMatch ?? 0}</b> ЖК/матч · <b>${rb.averages?.rcPerMatch ?? 0}</b> КК/матч · <b>${rb.averages?.penPerMatch ?? 0}</b> пен./матч · <b>${rb.averages?.foulsPerMatch ?? 0}</b> фолов/матч · <b>${rb.averages?.errPerMatch ?? 0}</b> ошибок/матч.
              </div>
              <ul class="small" style="margin:0;padding-left:18px;line-height:1.55;color:#334155">
                ${(rb.formulaRules || []).map((rule: any) => `<li>${__cliCtx.e(rule)}</li>`).join('')}
              </ul>
            </div>

            <div class="panel" style="background:#fff;margin-bottom:0">
              <div class="row sp" style="gap:8px;margin-bottom:10px;flex-wrap:wrap">
                <h4 style="margin:0">📋 Разбор оценок ИИ по каждой отработанной игре</h4>
                <div class="row" style="gap:6px" id="rf_rating_filters">
                  <button type="button" class="btn sm ${ratingFilter === 'head' ? '' : 'alt'}" data-rfm="head">Главным (${history.filter((x: any) => x.roleInMatch === 'head').length})</button>
                  <button type="button" class="btn sm ${ratingFilter === 'all' ? '' : 'alt'}" data-rfm="all">Все отработанные (${history.length})</button>
                </div>
              </div>
              <div id="rf_rating_body">${renderRatingMatches()}</div>
            </div>
          </div>

          <div id="rf_tab_var_rating" style="display:${activeModalTab === 'var_rating' ? 'block' : 'none'}">
            <div class="panel" style="background:#f8fafc;margin-bottom:12px">
              <div class="row sp" style="gap:8px;flex-wrap:wrap;margin-bottom:8px">
                <h4 style="margin:0">📺 Как ИИ оценивает видеокомнату ВАР (2.00–10.00)</h4>
                ${(vrb.varMatches > 0) ? `<button type="button" class="btn sm" id="rf_modal_var_eval_all">🤖 Оценить / переоценить матчи ВАР ИИ</button>` : ''}
              </div>
              <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px;margin-bottom:10px">
                <div style="background:#eff6ff;border:1px solid #bfdbfe;border-radius:8px;padding:8px">
                  <div class="small muted">Рейтинг ВАР (сезон)</div>
                  <b style="color:#1d4ed8">${(vrb.varMatches > 0 || vrb.currentVarRating > 0) ? Number(vrb.currentVarRating ?? r.varRating ?? 0).toFixed(2) : '—'}</b>
                </div>
                <div style="background:#fff;border:1px solid var(--line);border-radius:8px;padding:8px">
                  <div class="small muted">ВАР / АВАР (ИИ)</div>
                  <b>${vrb.varOnlyMatches ?? r.varOnlyMatches ?? 0} / ${vrb.avarMatches ?? r.avarMatches ?? 0} (<span style="color:#15803d">${vrb.aiEvaluatedVarMatches ?? 0}</span>)</b>
                </div>
                <div style="background:#fff;border:1px solid var(--line);border-radius:8px;padding:8px">
                  <div class="small muted">Лучшая оценка ВАР</div>
                  <b style="color:#15803d">${Number(vrb.bestVarRating || 0) > 0 ? Number(vrb.bestVarRating).toFixed(2) : '—'}</b>
                </div>
                <div style="background:#fff;border:1px solid var(--line);border-radius:8px;padding:8px">
                  <div class="small muted">Худшая оценка ВАР</div>
                  <b style="color:${Number(vrb.worstVarRating || 0) > 0 && Number(vrb.worstVarRating) < 6.0 ? '#b91c1c' : '#334155'}">${Number(vrb.worstVarRating || 0) > 0 ? Number(vrb.worstVarRating).toFixed(2) : '—'}</b>
                </div>
                <div style="background:#fff;border:1px solid var(--line);border-radius:8px;padding:8px">
                  <div class="small muted">Пров. / Пересм.</div>
                  <b>${vrb.totalVarEpisodes ?? r.varChecksTotal ?? 0} / ${vrb.totalVarOverturns ?? r.varOverturnsTotal ?? 0}</b>
                </div>
              </div>
              <div class="small muted" style="margin-bottom:8px">
                Средние показатели видеокомнаты (по ${vrb.varMatches || 0} отработанным матчам): <b>${vrb.averages?.episodesPerMatch ?? 0}</b> пров./матч · <b>${vrb.averages?.overturnsPerMatch ?? 0}</b> пересм./матч · <b>${vrb.averages?.errPerMatch ?? 0}</b> ошибок/матч.
              </div>
              <ul class="small" style="margin:0;padding-left:18px;line-height:1.55;color:#334155">
                ${(vrb.formulaRules || []).map((rule: any) => `<li>${__cliCtx.e(rule)}</li>`).join('')}
              </ul>
            </div>

            <div class="panel" style="background:#fff;margin-bottom:0">
              <div class="row sp" style="gap:8px;margin-bottom:10px;flex-wrap:wrap">
                <h4 style="margin:0">📋 Разбор оценок ИИ ВАР по каждому матчу</h4>
                <div class="row" style="gap:6px" id="rf_var_rating_filters">
                  <button type="button" class="btn sm ${varRatingFilter === 'all' ? '' : 'alt'}" data-rfvm="all">Все ВАР/АВАР (${varHistCount})</button>
                  <button type="button" class="btn sm ${varRatingFilter === 'var' ? '' : 'alt'}" data-rfvm="var">Главный VAR (${history.filter((x: any) => x.roleInMatch === 'var').length})</button>
                  <button type="button" class="btn sm ${varRatingFilter === 'avar' ? '' : 'alt'}" data-rfvm="avar">AVAR (${history.filter((x: any) => x.roleInMatch === 'avar').length})</button>
                </div>
              </div>
              <div id="rf_var_rating_body">${renderVarRatingMatches()}</div>
            </div>
          </div>

          <div id="rf_tab_analytics" style="display:${activeModalTab === 'analytics' ? 'block' : 'none'}">
            <div class="panel" style="background:#fff;margin-bottom:0">
              <h4 style="margin:0 0 6px">⚖️ Как судит топовые матчи vs слабые матчи</h4>
              <p class="small" style="margin:0 0 10px;padding:8px 10px;background:#fefce8;border:1px solid #fde047;border-radius:6px;color:#713f12">
                <b>Вывод:</b> ${__cliCtx.e(tc.summary || '')}
              </p>
              <div class="grid g2" style="gap:10px">
                <div style="border:1.5px solid #fecaca;background:#fff5f5;border-radius:8px;padding:12px">
                  <div class="row sp" style="margin-bottom:6px">
                    <b style="color:#991b1b">🔥 Топовые матчи</b>
                    <span class="tag" style="background:#fee2e2;color:#991b1b">${topSt.matches || 0} гл. · ${topSt.otherRoleMatches || 0} ВАР/рез.</span>
                  </div>
                  <div class="small" style="line-height:1.55">
                    <div>ЖК / матч: <b>${topSt.avgYellows ?? 0}</b> (всего ${topSt.yellows || 0})</div>
                    <div>КК / матч: <b>${topSt.avgReds ?? 0}</b> (всего ${topSt.reds || 0}) · Пен.: <b>${topSt.penalties || 0}</b></div>
                    <div>Фолы / матч: <b>${topSt.avgFouls ?? 0}</b> · Ошибки: <b style="color:${(topSt.errors || 0) > 0 ? '#b91c1c' : '#15803d'}">${topSt.errors || 0}</b></div>
                    <div>Средняя оценка: <b style="color:${topSt.avgRating != null && Number(topSt.avgRating) >= 7.8 ? '#15803d' : (topSt.avgRating != null && Number(topSt.avgRating) > 0 && Number(topSt.avgRating) < 6.0) ? '#b91c1c' : '#334155'}">${topSt.avgRating != null ? Number(topSt.avgRating).toFixed(2) : '—'}</b></div>
                  </div>
                  <div class="small muted" style="margin-top:8px;padding-top:8px;border-top:1px solid #fecaca">${__cliCtx.e(topSt.assessment || '')}</div>
                </div>
                <div style="border:1.5px solid #cbd5e1;background:#f8fafc;border-radius:8px;padding:12px">
                  <div class="row sp" style="margin-bottom:6px">
                    <b style="color:#1e293b">📉 Слабые / рядовые матчи</b>
                    <span class="tag" style="background:#e2e8f0;color:#334155">${weakSt.matches || 0} гл. · ${weakSt.otherRoleMatches || 0} ВАР/рез.</span>
                  </div>
                  <div class="small" style="line-height:1.55">
                    <div>ЖК / матч: <b>${weakSt.avgYellows ?? 0}</b> (всего ${weakSt.yellows || 0})</div>
                    <div>КК / матч: <b>${weakSt.avgReds ?? 0}</b> (всего ${weakSt.reds || 0}) · Пен.: <b>${weakSt.penalties || 0}</b></div>
                    <div>Фолы / матч: <b>${weakSt.avgFouls ?? 0}</b> · Ошибки: <b style="color:${(weakSt.errors || 0) > 0 ? '#b91c1c' : '#15803d'}">${weakSt.errors || 0}</b></div>
                    <div>Средняя оценка: <b style="color:${weakSt.avgRating != null && Number(weakSt.avgRating) >= 7.8 ? '#15803d' : (weakSt.avgRating != null && Number(weakSt.avgRating) > 0 && Number(weakSt.avgRating) < 6.0) ? '#b91c1c' : '#334155'}">${weakSt.avgRating != null ? Number(weakSt.avgRating).toFixed(2) : '—'}</b></div>
                  </div>
                  <div class="small muted" style="margin-top:8px;padding-top:8px;border-top:1px solid #cbd5e1">${__cliCtx.e(weakSt.assessment || '')}</div>
                </div>
              </div>
              <div class="small muted" style="margin-top:8px">Обычных (средних) отработанных матчей в истории: <b>${midSt.matches || 0}</b> (среднее ЖК/матч: ${midSt.avgYellows ?? 0}, КК: ${midSt.reds || 0}, ср. оценка: ${midSt.avgRating != null ? Number(midSt.avgRating).toFixed(2) : '—'}).</div>
            </div>
          </div>

          <div id="rf_tab_history" style="display:${activeModalTab === 'history' ? 'block' : 'none'}">
            <div class="row" style="gap:6px;margin-bottom:10px;flex-wrap:wrap" id="rf_hist_filters">
              <button type="button" class="btn sm ${histFilter === 'all' ? '' : 'alt'}" data-hf="all">Все отработанные (${history.length})</button>
              <button type="button" class="btn sm ${histFilter === 'top' ? '' : 'alt'}" data-hf="top">🔥 Топовые (${history.filter((x: any) => x.tier === 'top').length})</button>
              <button type="button" class="btn sm ${histFilter === 'mid' ? '' : 'alt'}" data-hf="mid">⚖️ Обычные (${history.filter((x: any) => x.tier === 'mid').length})</button>
              <button type="button" class="btn sm ${histFilter === 'weak' ? '' : 'alt'}" data-hf="weak">📉 Слабые (${history.filter((x: any) => x.tier === 'weak').length})</button>
              <button type="button" class="btn sm ${histFilter === 'head' ? '' : 'alt'}" data-hf="head">Только главным (${history.filter((x: any) => x.roleInMatch === 'head').length})</button>
              <button type="button" class="btn sm ${histFilter === 'var' ? '' : 'alt'}" data-hf="var">📺 ВАР / АВАР (${varHistCount})</button>
            </div>
            <div id="rf_hist_body">${renderHistoryRows()}</div>
          </div>
        `;

        const bindEvalButtons = (rootEl: any) => {
          rootEl.querySelectorAll('[data-close-modal]').forEach((lnk: any) => lnk.onclick = () => m.remove());
          rootEl.querySelectorAll('[data-eval-fid]').forEach((btn: any) => {
            btn.onclick = async () => {
              const fid = btn.dataset.evalFid;
              const res = await __cliCtx.act(() => __cliCtx.api('/admin/referee/evaluate-match-ai', { fid }), 'Оценки судей за матч выставлены ИИ (2.00–10.00)');
              if (res) await reloadRefDetails();
            };
          });
        };

        box.querySelector('#rf_m_close').onclick = () => m.remove();
        box.querySelectorAll('[data-mtab]').forEach((btn: any) => {
          btn.onclick = () => {
            activeModalTab = btn.dataset.mtab;
            renderModalBody();
          };
        });
        box.querySelectorAll('[data-rfm]').forEach((btn: any) => {
          btn.onclick = () => {
            ratingFilter = btn.dataset.rfm;
            box.querySelectorAll('[data-rfm]').forEach((x: any) => x.classList.toggle('alt', x.dataset.rfm !== ratingFilter));
            const rbEl = box.querySelector('#rf_rating_body');
            if (rbEl) {
              rbEl.innerHTML = renderRatingMatches();
              bindEvalButtons(rbEl);
            }
          };
        });
        box.querySelectorAll('[data-rfvm]').forEach((btn: any) => {
          btn.onclick = () => {
            varRatingFilter = btn.dataset.rfvm;
            box.querySelectorAll('[data-rfvm]').forEach((x: any) => x.classList.toggle('alt', x.dataset.rfvm !== varRatingFilter));
            const vrbEl = box.querySelector('#rf_var_rating_body');
            if (vrbEl) {
              vrbEl.innerHTML = renderVarRatingMatches();
              bindEvalButtons(vrbEl);
            }
          };
        });
        box.querySelectorAll('[data-hf]').forEach((btn: any) => {
          btn.onclick = () => {
            histFilter = btn.dataset.hf;
            box.querySelectorAll('[data-hf]').forEach((x: any) => x.classList.toggle('alt', x.dataset.hf !== histFilter));
            const hb = box.querySelector('#rf_hist_body');
            if (hb) {
              hb.innerHTML = renderHistoryRows();
              bindEvalButtons(hb);
            }
          };
        });
        bindEvalButtons(box);

        const evalAllForRef = async () => {
          const res = await __cliCtx.act(() => __cliCtx.api('/admin/referees/evaluate-ai', { force: true, refereeId: r.id }), 'Матчи арбитра оценены ИИ (2.00–10.00)');
          if (res) await reloadRefDetails();
        };
        const modalEvalAllBtn = box.querySelector('#rf_modal_eval_all');
        if (modalEvalAllBtn) modalEvalAllBtn.onclick = evalAllForRef;
        const modalVarEvalAllBtn = box.querySelector('#rf_modal_var_eval_all');
        if (modalVarEvalAllBtn) modalVarEvalAllBtn.onclick = evalAllForRef;

        const saveBtn = box.querySelector('#rf_save_btn');
        if (saveBtn) {
          saveBtn.onclick = async () => {
            const managedSet = new Set(['rpl', 'fnl', 'cup', 'friendly']);
            const preservedLeagues = (r.leagues || []).map((x: any) => String(x || '').toLowerCase()).filter((x: any) => x && !managedSet.has(x));
            const checkedLeagues = Array.from(box.querySelectorAll('.rf_league_chk:checked')).map((cb: any) => cb.value);
            const payload = {
              id: r.id,
              name: r.name,
              bio: box.querySelector('#rf_bio_inp').value,
              city: box.querySelector('#rf_city_inp').value,
              age: box.querySelector('#rf_age_inp').value,
              rating: box.querySelector('#rf_rating_inp').value,
              varRating: box.querySelector('#rf_var_rating_inp').value,
              varRole: box.querySelector('#rf_varRole_inp').value,
              leagues: Array.from(new Set([...checkedLeagues, ...preservedLeagues]))
            };
            const res = await __cliCtx.act(() => __cliCtx.api('/admin/referee', payload), 'Портрет и профиль арбитра сохранены');
            if (res && res.referee) {
              Object.assign(r, res.referee);
              if (rb) rb.currentRating = Number(r.rating || 0);
              if (vrb) vrb.currentVarRating = Number(r.varRating || 0);
              renderModalBody();
              re();
            }
          };
        }
        const genBtn = box.querySelector('#rf_gen_bio');
        if (genBtn) {
          genBtn.onclick = async () => {
            const res = await __cliCtx.act(() => __cliCtx.api('/admin/referee/portfolio', { refereeId: r.id }), 'Портфолио сгенерировано и сохранено');
            if (res) {
              r.bio = res.bio;
              const ta = box.querySelector('#rf_bio_inp');
              if (ta) ta.value = res.bio;
            }
          };
        }
      };

      renderModalBody();
    };

    ab.querySelectorAll('[data-rfp]').forEach((b: any) => b.onclick = () => openRefereeModal(b.dataset.rfp, b.dataset.rftab || 'profile'));
  }
  else if (__cliCtx.AT === 'commentators') {
    const [cData, fxAll] = await Promise.all([
      __cliCtx.api('/commentators'),
      __cliCtx.api('/fixtures?compact=1&includeCommentator=1').catch(() => [])
    ]);
    if (__cliCtx.AT !== 'commentators' || !isAlive()) return;
    const list = Array.isArray(cData?.commentators) ? cData.commentators : [];
    const curSeason = __cliCtx.S.st?.season || __cliCtx.S.st?.settings?.season;
    const seasonFixtures = (Array.isArray(fxAll) ? fxAll : []).filter((x: any) => !curSeason || !x.season || x.season === curSeason);

    const leadMatchesById: any = {};
    const coMatchesById: any = {};
    for (const c of list) {
      leadMatchesById[c.id] = [];
      coMatchesById[c.id] = [];
    }
    for (const f of seasonFixtures) {
      const b = f.commentator;
      if (!b) continue;
      if (b.id && leadMatchesById[b.id]) leadMatchesById[b.id].push(f);
      if (b.coId && coMatchesById[b.coId]) coMatchesById[b.coId].push(f);
    }

    window._commTierFilter = window._commTierFilter || 'all';
    window._commSearch = window._commSearch || '';

    const tierFilters = [
      { id: 'all', label: `Все (${list.length})` },
      { id: 'top', label: `Верхний ярус (${list.filter((c: any) => c.tier === 'top').length})` },
      { id: 'grid', label: `Вся сетка тура (${list.filter((c: any) => c.tier === 'grid').length})` },
      { id: 'lower', label: `Середина и низ (${list.filter((c: any) => c.tier === 'lower').length})` },
      { id: 'second', label: `Вторые голоса (${list.filter((c: any) => c.canCo && (c.tier === 'second' || c.tier === 'grid')).length})` },
      { id: 'caucasus', label: `Северный Кавказ (${list.filter((c: any) => c.tier === 'caucasus').length})` }
    ];

    const roleCapabilityText = (c: any) => {
      if (c.canLead && c.canCo) return 'Основной + второй голос в кабине';
      if (c.canCo && !c.canLead) return 'Второй голос (полноценный напарник в кабине)';
      return 'Основной комментатор';
    };

    const byId = Object.fromEntries(list.map((c: any) => [c.id, c]));

    ab.innerHTML = `
      <div class="panel">
        <div class="row sp" style="margin-bottom:8px;flex-wrap:wrap;gap:8px">
          <h3 style="margin:0">🎙️ Комментаторский пул и эфирные кабины (${list.length})</h3>
          <span class="tag" style="background:#ede9fe;color:#5b21b6;border-color:#c4b5fd;font-weight:700">Живая трансляция · ИИ-стиль</span>
        </div>
        <p class="small muted" style="margin:0 0 10px;line-height:1.5">
          Каждый комментатор обладает собственной манерой речи, акцентами, темпом и набором фактов. Матчи автоматически распределяются по статусу вывески и положению команд в таблице, а на любой матч можно вручную задать ведущего и второго голоса.
        </p>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:8px;margin-bottom:12px">
          <div style="padding:8px 10px;border-radius:8px;background:#fef2f2;border:1px solid #fecaca;font-size:12.5px">
            <b style="color:#991b1b">🔥 Главные вывески (верхний ярус)</b>
            <div class="muted" style="margin-top:2px">Нагучев, Трушечкин, Генич, Шнякин (ключевая четвёрка) и Черданцев — дерби, лидеры таблицы, финалы и центральные матчи тура.</div>
          </div>
          <div style="padding:8px 10px;border-radius:8px;background:#eff6ff;border:1px solid #bfdbfe;font-size:12.5px">
            <b style="color:#1e40af">📺 Вся сетка тура</b>
            <div class="muted" style="margin-top:2px">Моссаковский, Аксёнов, Неценко, Жичкин, а также Минин, Журавель, Меламед, Дурасов, Логинов и Кларк — базовая обойма матчей чемпионата и Кубка.</div>
          </div>
          <div style="padding:8px 10px;border-radius:8px;background:#f8fafc;border:1px solid #cbd5e1;font-size:12.5px">
            <b style="color:#334155">⚖️ Середина и низ таблицы</b>
            <div class="muted" style="margin-top:2px">Пирожков и Шмельков чаще получают упорные игры середины и нижней части таблицы, а также матчи низших лиг.</div>
          </div>
          <div style="padding:8px 10px;border-radius:8px;background:#f0fdf4;border:1px solid #bbf7d0;font-size:12.5px">
            <b style="color:#166534">🤝 Вторые голоса и Северный Кавказ</b>
            <div class="muted" style="margin-top:2px">Крестинин, Коптев, Денисов, Родников, Дурасов, Меламед и Журавель — напарники в кабине. Ибрагимов и Ахмадов подключаются на «Ахмат» и махачкалинское «Динамо».</div>
          </div>
        </div>
        <div class="row" style="gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:8px" id="comm_tier_bar">
          ${tierFilters.map((f: any) => `<button type="button" class="btn sm ${window._commTierFilter === f.id ? '' : 'alt'}" data-ctier="${f.id}">${__cliCtx.e(f.label)}</button>`).join('')}
          <input id="comm_search_inp" value="${__cliCtx.e(window._commSearch)}" placeholder="Поиск по имени, стилю или тегу…" style="flex:1;min-width:210px">
        </div>
      </div>

      <div id="comm_cards_wrap"></div>

      <div class="panel" style="margin-top:14px">
        <h3 style="margin:0 0 6px">🎙️ Ручное назначение комментаторов на отдельный матч</h3>
        <p class="muted small" style="margin:0 0 10px">Выберите любой матч сезона, чтобы посмотреть текущую эфирную кабину или изменить основного комментатора и второго голоса.</p>
        <div class="row" style="gap:8px;flex-wrap:wrap;margin-bottom:8px">
          <select id="cm_match_comp" style="width:auto">
            <option value="rpl">РПЛ</option>
            <option value="cup">FONBET Кубок России</option>
            <option value="fnl">Первая лига (ФНЛ)</option>
            <option value="supercup">Суперкубок России</option>
            <option value="all">Все турниры</option>
          </select>
          <select id="cm_match_sel" style="flex:1;min-width:280px"></select>
          <button class="btn" id="cm_match_edit_btn" type="button">🎙️ Изменить комментаторов</button>
        </div>
        <div id="cm_match_preview" class="small muted"></div>
      </div>`;

    const cardsWrap = __cliCtx.$('#comm_cards_wrap');
    const openCommMatchesModal = (c: any) => {
      const asLead = leadMatchesById[c.id] || [];
      const asCo = coMatchesById[c.id] || [];
      const allAssigned = [
        ...asLead.map((fx: any) => ({ fx, role: 'Основной комментатор' })),
        ...asCo.map((fx: any) => ({ fx, role: 'Второй голос (напарник)' }))
      ].sort((a: any, b: any) => String(a.fx.date || '').localeCompare(String(b.fx.date || '')) || (Number(a.fx.round || 0) - Number(b.fx.round || 0)));

      __cliCtx.modal(`
        <div style="max-width:760px;width:100%">
          <div class="row sp" style="border-bottom:1px solid var(--line);padding-bottom:10px;margin-bottom:10px;gap:8px">
            <div>
              <div class="small muted" style="font-weight:700;text-transform:uppercase">${__cliCtx.e(c.tierLabel || c.badge)}</div>
              <h3 style="margin:2px 0 0">🎙️ ${__cliCtx.e(c.name)} — назначения в сезоне (${allAssigned.length})</h3>
            </div>
            <button type="button" class="btn alt sm" id="cm_m_close">✕ Закрыть</button>
          </div>
          <div class="small" style="margin-bottom:10px;padding:8px 10px;background:var(--soft);border-radius:8px;border:1px solid var(--line)">
            <b>Роль:</b> ${__cliCtx.e(roleCapabilityText(c))} · <b>Главных эфиров:</b> ${asLead.length} · <b>Вторым голосом:</b> ${asCo.length}
          </div>
          <div style="max-height:420px;overflow:auto;display:grid;gap:6px">
            ${allAssigned.length ? allAssigned.map(({ fx, role }: any) => {
              const sc = fx.status === 'done' ? `<b>${fx.hg}:${fx.ag}</b>` : (fx.status === 'live' ? '<span class="tag" style="background:#fee2e2;color:#b91c1c">LIVE</span>' : '<span class="muted">Запланирован</span>');
              return `<div class="row sp" style="padding:7px 10px;border:1px solid var(--line);border-radius:8px;gap:8px;flex-wrap:wrap">
                <div style="min-width:220px;flex:1">
                  <div class="small muted">${__cliCtx.e(__cliCtx.fmtD(fx.date || ''))} · ${__cliCtx.e(fx.label || __cliCtx.compName(fx.comp))}</div>
                  <div><a href="#/match/${__cliCtx.e(fx.id)}" style="font-weight:700;color:var(--deep)" data-close-modal>${__cliCtx.e(fx.homeName || __cliCtx.teamName(fx.home))} — ${__cliCtx.e(fx.awayName || __cliCtx.teamName(fx.away))}</a> ${sc}</div>
                  <div class="small muted">${__cliCtx.e(role)} · Кабина: <b>${__cliCtx.e(fx.commentator?.label || '')}</b></div>
                </div>
                <button type="button" class="btn alt sm" data-cm-fx="${__cliCtx.e(fx.id)}">✏️ Изменить</button>
              </div>`;
            }).join('') : '<div class="empty">Назначенных матчей в этом сезоне пока нет.</div>'}
          </div>
        </div>`, (mEl: any) => {
        mEl.querySelector('#cm_m_close').onclick = () => mEl.remove();
        mEl.querySelectorAll('[data-close-modal]').forEach((a: any) => a.onclick = () => mEl.remove());
        mEl.querySelectorAll('[data-cm-fx]').forEach((btn: any) => btn.onclick = () => {
          const targetFx = seasonFixtures.find((x: any) => x.id === btn.dataset.cmFx);
          if (!targetFx) return;
          mEl.remove();
          window.openMatchCommentatorModal?.(targetFx, () => re());
        });
      });
    };

    const renderCommentatorCards = () => {
      const fTier = window._commTierFilter || 'all';
      const q = (window._commSearch || '').trim().toLowerCase();
      const filtered = list.filter((c: any) => {
        if (fTier === 'second') {
          if (!(c.canCo && (c.tier === 'second' || c.tier === 'grid'))) return false;
        } else if (fTier !== 'all') {
          if (c.tier !== fTier) return false;
        }
        if (q) {
          const hay = [c.name, c.roleTitle, c.badge, c.tierLabel, c.styleSummary, c.speechRules, c.soloSample, ...(c.signatureTags || [])].join(' ').toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });

      if (!filtered.length) {
        cardsWrap.innerHTML = '<div class="panel"><div class="empty">По выбранному фильтру комментаторы не найдены.</div></div>';
        return;
      }

      cardsWrap.innerHTML = `<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(340px,1fr));gap:12px">
        ${filtered.map((c: any) => {
          const leadList = leadMatchesById[c.id] || [];
          const coList = coMatchesById[c.id] || [];
          const doneCount = leadList.filter((x: any) => x.status === 'done').length + coList.filter((x: any) => x.status === 'done').length;
          const prefCo = c.preferredCoId ? byId[c.preferredCoId] : null;
          return `
            <div class="panel" style="margin:0;border-left:5px solid ${__cliCtx.e(c.accent || '#0d7b51')};display:flex;flex-direction:column;justify-content:space-between;gap:10px">
              <div>
                <div class="row sp" style="align-items:flex-start;gap:8px;margin-bottom:6px">
                  <div>
                    <div style="font-size:17px;font-weight:800;color:var(--ink)">${__cliCtx.e(c.name)}</div>
                    <div class="small" style="font-weight:600;color:${__cliCtx.e(c.accent || 'var(--deep)')}">${__cliCtx.e(c.roleTitle)}</div>
                  </div>
                  <div style="display:flex;gap:4px;flex-wrap:wrap;justify-content:flex-end">
                    <span class="tag" style="font-weight:700">${__cliCtx.e(c.badge || c.tierLabel)}</span>
                    ${c.isBigFour ? '<span class="tag" style="background:#fef3c7;color:#92400e;border-color:#fcd34d;font-weight:700">⭐ Топ-4 афиш</span>' : ''}
                  </div>
                </div>

                <div class="small muted" style="margin-bottom:8px">
                  <b>Роль в эфире:</b> ${__cliCtx.e(roleCapabilityText(c))}${prefCo ? ` · <b>Частая пара:</b> ${__cliCtx.e(prefCo.name)}` : ''}
                </div>

                <div style="font-size:13.5px;line-height:1.48;margin-bottom:8px;color:var(--ink)">
                  ${__cliCtx.e(c.styleSummary)}
                </div>

                ${c.speechRules ? `<div style="font-size:12.5px;line-height:1.45;padding:7px 9px;background:var(--soft);border:1px solid var(--line);border-radius:7px;margin-bottom:8px;color:#334155">
                  <b>Как работает в трансляции:</b> ${__cliCtx.e(c.speechRules)}
                </div>` : ''}

                ${c.soloSample ? `<div style="font-size:12.5px;line-height:1.45;padding:7px 9px;background:#f8fafc;border-left:3px solid ${__cliCtx.e(c.accent || '#0d7b51')};border-radius:4px;margin-bottom:8px;font-style:italic;color:#1e293b">
                  «${__cliCtx.e(c.soloSample)}»
                </div>` : ''}

                ${(c.signatureTags || []).length ? `<div class="row" style="gap:5px;flex-wrap:wrap">
                  ${c.signatureTags.map((tg: any) => `<span class="tag" style="background:#fff;font-size:11.5px">#${__cliCtx.e(tg)}</span>`).join('')}
                </div>` : ''}
              </div>

              <div class="row sp" style="padding-top:8px;border-top:1px solid var(--line);gap:8px;flex-wrap:wrap">
                <div class="small muted">
                  ${c.canLead ? `<b>${leadList.length}</b> осн.` : ''}${c.canLead && c.canCo ? ' · ' : ''}${c.canCo ? `<b>${coList.length}</b> 2-й голос` : ''}${doneCount > 0 ? ` · сыграно ${doneCount}` : ''}
                </div>
                <button type="button" class="btn alt sm" data-comm-matches="${__cliCtx.e(c.id)}">📋 Матчи в сезоне (${leadList.length + coList.length})</button>
              </div>
            </div>`;
        }).join('')}
      </div>`;

      cardsWrap.querySelectorAll('[data-comm-matches]').forEach((btn: any) => {
        btn.onclick = () => {
          const comm = byId[btn.dataset.commMatches];
          if (comm) openCommMatchesModal(comm);
        };
      });
    };

    ab.querySelectorAll('[data-ctier]').forEach((btn: any) => {
      btn.onclick = () => {
        window._commTierFilter = btn.dataset.ctier;
        ab.querySelectorAll('[data-ctier]').forEach((b: any) => b.classList.toggle('alt', b.dataset.ctier !== window._commTierFilter));
        renderCommentatorCards();
      };
    });
    const commSearchInp = __cliCtx.$('#comm_search_inp');
    if (commSearchInp) {
      commSearchInp.oninput = () => {
        window._commSearch = commSearchInp.value;
        renderCommentatorCards();
      };
    }
    renderCommentatorCards();

    const cmCompSel = __cliCtx.$('#cm_match_comp');
    const cmMatchSel = __cliCtx.$('#cm_match_sel');
    const cmPreview = __cliCtx.$('#cm_match_preview');
    const renderCmPreview = () => {
      const fxObj = seasonFixtures.find((x: any) => x.id === cmMatchSel.value);
      if (!fxObj) { cmPreview.innerHTML = ''; return; }
      const b = fxObj.commentator;
      if (!b) {
        cmPreview.innerHTML = 'Кабина: <i>Автовыбор</i>';
        return;
      }
      cmPreview.innerHTML = `Текущая кабина: <b>${__cliCtx.e(b.label)}</b>` +
        (b.roleTitle ? ` · ${__cliCtx.e(b.roleTitle)}` : '') +
        (b.assignmentReason ? ` <span class="muted">(${__cliCtx.e(b.assignmentReason)})</span>` : '');
    };
    const fillCmMatches = () => {
      const compVal = cmCompSel.value;
      const fxList = seasonFixtures.filter((x: any) => compVal === 'all' || x.comp === compVal).sort((a: any, b: any) => {
        const aDone = a.status === 'done' ? 1 : 0;
        const bDone = b.status === 'done' ? 1 : 0;
        if (aDone !== bDone) return aDone - bDone;
        return String(a.date || '').localeCompare(String(b.date || '')) || (Number(a.round || 0) - Number(b.round || 0));
      });
      if (!fxList.length) {
        cmMatchSel.innerHTML = '<option value="">Нет матчей в выбранном турнире</option>';
        cmPreview.innerHTML = '';
        return;
      }
      const prev = cmMatchSel.value;
      cmMatchSel.innerHTML = fxList.map((x: any) => {
        const sc = x.status === 'done' ? ` (${x.hg}:${x.ag})` : (x.status === 'live' ? ' [LIVE]' : '');
        const lbl = x.label || __cliCtx.compName(x.comp);
        return `<option value="${__cliCtx.e(x.id)}">${__cliCtx.e(lbl)} · ${__cliCtx.e(x.homeName || __cliCtx.teamName(x.home))} — ${__cliCtx.e(x.awayName || __cliCtx.teamName(x.away))}${sc}</option>`;
      }).join('');
      if (prev && fxList.some((x: any) => x.id === prev)) cmMatchSel.value = prev;
      renderCmPreview();
    };
    cmCompSel.onchange = fillCmMatches;
    cmMatchSel.onchange = renderCmPreview;
    fillCmMatches();
    const cmMatchEditBtn = __cliCtx.$('#cm_match_edit_btn');
    if (cmMatchEditBtn) cmMatchEditBtn.onclick = () => {
      const fxObj = seasonFixtures.find((x: any) => x.id === cmMatchSel.value);
      if (!fxObj) return __cliCtx.toast('Выберите матч');
      window.openMatchCommentatorModal?.(fxObj, () => re());
    };
  }
  else if (__cliCtx.AT === 'coaches') {
    const [cData, crData] = await Promise.all([
      __cliCtx.api('/admin/coaches'),
      __cliCtx.api('/admin/coach-requests').catch(() => ({ pending: [], history: [] }))
    ]);
    if (__cliCtx.AT !== 'coaches' || !isAlive()) return;
    const allStaff = cData.staff || cData.coaches || [];
    const pendingCoachReqs = crData.pending || [];
    const historyCoachReqs = crData.history || [];
    window._stfRole = window._stfRole || 'all';
    window._stfClub = window._stfClub || 'all';
    window._stfQuery = window._stfQuery || '';

    const roleIcons: Record<string, any> = { head: '👔', assistant: '📋', gk: '🧤', fitness: '⚡', set_pieces: '🚩', attack: '🎯', doctor: '🩺' };
    const roleTitles: Record<string, any> = {
      head: 'Главный тренер',
      assistant: 'Ассистент тренера',
      gk: 'Тренер вратарей',
      fitness: 'Тренер по физподготовке',
      set_pieces: 'Тренер по стандартам',
      attack: 'Тренер нападающих / аналитик',
      doctor: 'Главный врач клуба'
    };

    const cntRole = (r: any) => allStaff.filter((s: any) => s.role === r).length;
    const q = (window._stfQuery || '').toLowerCase().trim();
    const filteredStaff = allStaff.filter((s: any) => {
      if (window._stfRole !== 'all' && s.role !== window._stfRole) return false;
      if (window._stfClub === 'free' && s.teamId) return false;
      if (window._stfClub !== 'all' && window._stfClub !== 'free' && s.teamId !== window._stfClub) return false;
      if (q) {
        const text = `${s.name} ${s.specialty || ''} ${s.bio || ''} ${s.teamName || ''} ${s.nationality || ''}`.toLowerCase();
        if (!text.includes(q)) return false;
      }
      return true;
    });

    const coachReqCard = (r: any) => `
      <div style="padding:10px 12px;border:1px solid #fcd34d;background:#fffbeb;border-radius:8px;margin-top:8px" data-creq="${__cliCtx.e(r.id)}">
        <div class="row sp" style="gap:8px;flex-wrap:wrap;align-items:center">
          <div class="row" style="gap:8px;align-items:center;flex-wrap:wrap">
            ${r.clubLogo ? `<img class="t-logo sm" src="${r.clubLogo}" alt="">` : ''}
            <b>${__cliCtx.e(r.clubName)}</b>
            <span class="muted small">→ на должность «${__cliCtx.e(r.roleTitle || 'Главный тренер')}»:</span>
            <b style="font-size:15px;color:#0f172a">${__cliCtx.e(r.name)}</b>
            ${r.age ? `<span class="tag">${r.age} л.</span>` : ''}
            ${r.nationality ? `<span class="tag">${__cliCtx.e(r.nationality)}</span>` : ''}
          </div>
          <div class="row" style="gap:6px;flex-wrap:wrap">
            <input class="creq-reason" placeholder="Причина отказа (если отклонить)" style="width:190px;font-size:12px">
            <button class="btn sm creq-ok">✅ Одобрить замену</button>
            <button class="btn sm warn creq-no">❌ Отклонить</button>
          </div>
        </div>
        <div class="small muted" style="margin-top:4px">
          Текущий специалист: <b>${__cliCtx.e(r.currentCoachName || 'Не назначен')}</b> (остаётся до одобрения)${r.createdAt ? ' · подано: ' + __cliCtx.e(new Date(r.createdAt).toLocaleString('ru-RU')) : ''}
        </div>
        ${r.brief ? `<div class="small" style="margin-top:4px;color:#475569">📝 Комментарий клуба: ${__cliCtx.e(r.brief)}</div>` : ''}
      </div>`;

    ab.innerHTML = `
      <div class="panel" style="${pendingCoachReqs.length ? 'border:1px solid #f59e0b' : ''}">
        <div class="row sp" style="gap:8px;flex-wrap:wrap;align-items:center">
          <div>
            <h3 style="margin:0">👔 Заявки на замену тренеров и штаба${pendingCoachReqs.length ? ` (${pendingCoachReqs.length})` : ''}</h3>
            <p class="muted small" style="margin:4px 0 0">Клубы не могут заменить действующего тренера или специалиста штаба без одобрения администратора — пока заявка не одобрена, в команде остаётся текущий специалист. Нового специалиста клуб может добавить сам только на вакантную должность.</p>
          </div>
        </div>
        ${pendingCoachReqs.length
          ? pendingCoachReqs.map(coachReqCard).join('')
          : '<p class="muted small" style="margin:8px 0 0">Новых заявок на замену нет.</p>'}
        ${historyCoachReqs.length ? `
        <details style="margin-top:10px">
          <summary class="small muted" style="cursor:pointer">История решений по заменам (${historyCoachReqs.length})</summary>
          <div style="margin-top:6px">
            ${historyCoachReqs.map((r: any) => `<div class="small" style="padding:5px 0;border-top:1px dashed var(--line)">
              ${r.status === 'approved' ? '✅' : r.status === 'cancelled' ? '↩' : '❌'}
              <b>${__cliCtx.e(r.clubName)}</b> (${__cliCtx.e(r.roleTitle || 'Главный тренер')}): ${__cliCtx.e(r.prevName || '—')} → <b>${__cliCtx.e(r.name)}</b>
              <span class="muted">(${r.status === 'approved' ? 'одобрено' : r.status === 'cancelled' ? 'отозвано' : 'отклонено'}${r.rejectReason ? ': ' + __cliCtx.e(r.rejectReason) : ''})</span>
            </div>`).join('')}
          </div>
        </details>` : ''}
      </div>
      <div class="panel">
        <div class="row sp" style="flex-wrap:wrap;gap:10px;margin-bottom:12px">
          <div>
            <h3 style="margin:0">Тренеры и тренерский штаб клубов</h3>
            <p class="muted small" style="margin:4px 0 0">Управление главными тренерами, ассистентами, тренерами вратарей, специалистами по физподготовке и врачами.</p>
          </div>
          <div class="row" style="gap:8px">
            <span class="tag">Всего в базе: <b>${allStaff.length}</b></span>
            <span class="tag" style="background:#e0f2fe;color:#0369a1">Главных: <b>${cntRole('head')}</b></span>
            <span class="tag" style="background:#ecfdf5;color:#047857">Штаб: <b>${allStaff.length - cntRole('head') - cntRole('doctor')}</b></span>
            <span class="tag" style="background:#fee2e2;color:#b91c1c">Врачи: <b>${cntRole('doctor')}</b></span>
            ${allStaff.some((x: any) => x.pending) ? `<button class="btn sm" id="stf_all_portraits" title="Нейросеть составит портреты всем, кого клубы назначили и кто ещё без портрета">🎨 Портреты ожидающим (${allStaff.filter((x: any) => x.pending).length})</button>` : ''}
          </div>
        </div>

        <div class="filter-pills">
          <button class="pill-btn ${window._stfRole === 'all' ? 'active' : ''}" data-stf-role="all">Все должности (${allStaff.length})</button>
          <button class="pill-btn ${window._stfRole === 'head' ? 'active' : ''}" data-stf-role="head">👔 Главные тренеры (${cntRole('head')})</button>
          <button class="pill-btn ${window._stfRole === 'assistant' ? 'active' : ''}" data-stf-role="assistant">📋 Ассистенты (${cntRole('assistant')})</button>
          <button class="pill-btn ${window._stfRole === 'gk' ? 'active' : ''}" data-stf-role="gk">🧤 Тренеры вратарей (${cntRole('gk')})</button>
          <button class="pill-btn ${window._stfRole === 'fitness' ? 'active' : ''}" data-stf-role="fitness">⚡ Физподготовка (${cntRole('fitness')})</button>
          <button class="pill-btn ${window._stfRole === 'set_pieces' ? 'active' : ''}" data-stf-role="set_pieces">🚩 Стандарты (${cntRole('set_pieces')})</button>
          <button class="pill-btn ${window._stfRole === 'attack' ? 'active' : ''}" data-stf-role="attack">🎯 Атака / Аналитики (${cntRole('attack')})</button>
          <button class="pill-btn ${window._stfRole === 'doctor' ? 'active' : ''}" data-stf-role="doctor">🩺 Врачи (${cntRole('doctor')})</button>
        </div>

        <div class="row" style="gap:10px;flex-wrap:wrap">
          <div style="flex:2;min-width:240px">
            <input id="stf_q" placeholder="🔍 Поиск по ФИО, клубу, специализации..." value="${__cliCtx.e(window._stfQuery)}" style="width:100%">
          </div>
          <div style="flex:1;min-width:200px">
            <select id="stf_club_filter" style="width:100%">
              <option value="all">Все клубы (${T.length})</option>
              <option value="free" ${window._stfClub === 'free' ? 'selected' : ''}>— Без клуба —</option>
              ${T.map((t: any) => `<option value="${t.id}" ${window._stfClub === t.id ? 'selected' : ''}>${__cliCtx.e(t.name)} (${__cliCtx.e(__cliCtx.compName(t.comp))})</option>`).join('')}
            </select>
          </div>
        </div>
      </div>

      <div class="panel">
        <h4 style="margin:0 0 10px">➕ Добавить специалиста в штаб</h4>
        <div class="row" style="gap:8px;flex-wrap:wrap;align-items:flex-end">
          <div style="flex:1.2;min-width:180px">
            <label class="small muted">Должность в штабе</label>
            <select id="stf_new_role" style="width:100%">
              <option value="head">👔 Главный тренер</option>
              <option value="assistant">📋 Ассистент / Старший тренер</option>
              <option value="gk">🧤 Тренер вратарей</option>
              <option value="fitness">⚡ Тренер по физподготовке</option>
              <option value="set_pieces">🚩 Тренер по стандартам</option>
              <option value="attack">🎯 Тренер нападающих / аналитик</option>
              <option value="doctor">🩺 Главный врач клуба</option>
            </select>
          </div>
          <div style="flex:2;min-width:200px">
            <label class="small muted">ФИО специалиста</label>
            <input id="stf_new_name" placeholder="Напр. Валерий Карпин или Иван Карминати" style="width:100%">
          </div>
          <div style="flex:1.5;min-width:160px">
            <label class="small muted">Клуб</label>
            <select id="stf_new_team" style="width:100%">
              <option value="">— Без клуба —</option>
              ${T.map((t: any) => `<option value="${t.id}">${__cliCtx.e(t.name)}</option>`).join('')}
            </select>
          </div>
          <div style="flex:0.8;min-width:80px">
            <label class="small muted">Возраст</label>
            <input id="stf_new_age" type="number" value="" placeholder="Опц." min="25" max="85" style="width:100%">
          </div>
          <div style="flex:1;min-width:110px">
            <label class="small muted">Гражданство</label>
            <input id="stf_new_nat" value="" placeholder="Напр. Россия" style="width:100%">
          </div>
          <div class="row" style="gap:6px;margin-top:4px">
            <button class="btn" id="stf_btn_ai" title="Нейросеть найдёт реальные данные и составит честный профиль без прикрас">Создать профиль (ИИ)</button>
            <button class="btn alt" id="stf_btn_man">Добавить вручную</button>
          </div>
        </div>
      </div>

      <div class="panel wrap">
        <div class="row sp" style="margin-bottom:12px">
          <h3 style="margin:0">Список специалистов (${filteredStaff.length})</h3>
          ${(window._stfRole !== 'all' || window._stfClub !== 'all' || window._stfQuery) ? `<button class="btn sm alt" id="stf_reset">Сбросить фильтры</button>` : ''}
        </div>
        <table>
          <thead>
            <tr>
              <th class="l" style="width:140px">Должность</th>
              <th class="l">Специалист и профиль</th>
              <th>Возраст</th>
              <th class="l">Гражданство</th>
              <th class="l" style="width:230px">Клуб</th>
              <th style="width:110px">Действия</th>
            </tr>
          </thead>
          <tbody>
            ${filteredStaff.length ? filteredStaff.map((c: any) => `<tr>
              <td class="l">
                <span class="staff-role-badge ${c.role || 'head'}">
                  ${roleIcons[c.role] || '👔'} ${__cliCtx.e(c.roleTitle || roleTitles[c.role] || 'Тренер')}
                </span>
                ${c.role === 'head' && c.favoriteFormation ? `<div class="small muted" style="margin-top:4px">Схема: <b>${__cliCtx.e(c.favoriteFormation)}</b></div>` : ''}
              </td>
              <td class="l">
                <div style="font-weight:700;font-size:14.5px;color:var(--ink)">${__cliCtx.e(c.name)}</div>
                ${c.specialty ? `<div class="small" style="color:var(--deep);font-weight:600;margin-top:2px">${__cliCtx.e(c.specialty)}</div>` : ''}
                ${c.pending ? `<div class="small" style="margin-top:3px"><span class="tag" style="background:#fef9c3;color:#854d0e;border-color:#fde047">ждёт портрета ИИ</span></div>` : (c.portraitStatus === 'not_found' ? `<div class="small" style="margin-top:3px"><span class="tag" style="background:#fef2f2;color:#991b1b;border-color:#fca5a5">не найден в ИИ — заполните вручную</span></div>` : '')}
                ${c.brief ? `<div class="small" style="white-space:normal;max-width:340px;line-height:1.35;margin-top:3px;color:#475569">📝 От клуба: ${__cliCtx.e(c.brief)}</div>` : ''}
                ${c.bio ? `<div class="muted small" style="white-space:normal;max-width:340px;line-height:1.35;margin-top:3px">${__cliCtx.e(c.bio)}</div>` : ''}
              </td>
              <td><b>${c.age || '—'}</b></td>
              <td class="l">${__cliCtx.e(c.nationality || c.nat || '—')}</td>
              <td class="l">
                <div class="row" style="gap:6px">
                  <select class="ch_tm" data-cid="${c.id}" style="max-width:160px;font-size:12px">
                    <option value="">— Без клуба —</option>
                    ${T.map((t: any) => `<option value="${t.id}" ${c.teamId === t.id ? 'selected' : ''}>${__cliCtx.e(t.name)}</option>`).join('')}
                  </select>
                  <button class="btn sm" data-ch-save="${c.id}" title="Сохранить назначение клуба">✓</button>
                </div>
              </td>
              <td>
                <div class="row" style="gap:6px;justify-content:center">
                  <button class="btn sm ${c.pending ? '' : 'alt'}" data-stf-portrait="${c.id}" title="Составить портрет через нейросеть">🎨</button>
                  <button class="btn sm alt" data-stf-edit="${c.id}" title="Редактировать специалиста">✏️</button>
                  <button class="btn sm warn" data-stf-del="${c.id}" title="Удалить из штаба">✕</button>
                </div>
              </td>
            </tr>`).join('') : '<tr><td colspan="6" class="empty">По заданным фильтрам специалисты не найдены.</td></tr>'}
          </tbody>
        </table>
      </div>`;

    // Обработчики фильтров
    ab.querySelectorAll('[data-stf-role]').forEach((b: any) => b.onclick = () => {
      window._stfRole = b.dataset.stfRole;
      re();
    });
    const stfClubFilter = ab.querySelector('#stf_club_filter') || __cliCtx.$('#stf_club_filter');
    if (stfClubFilter) {
      stfClubFilter.onchange = (ev: any) => {
        window._stfClub = ev.target.value;
        re();
      };
    }
    const stfQ = ab.querySelector('#stf_q') || __cliCtx.$('#stf_q');
    if (stfQ) {
      stfQ.oninput = (ev: any) => {
        window._stfQuery = ev.target.value;
      };
      stfQ.onkeydown = (ev: any) => {
        if (ev.key === 'Enter') re();
      };
    }
    const stfReset = ab.querySelector('#stf_reset') || __cliCtx.$('#stf_reset');
    if (stfReset) {
      stfReset.onclick = () => {
        window._stfRole = 'all';
        window._stfClub = 'all';
        window._stfQuery = '';
        re();
      };
    }

    // Добавление специалиста (ИИ)
    const stfBtnAi = ab.querySelector('#stf_btn_ai') || __cliCtx.$('#stf_btn_ai');
    if (stfBtnAi) {
      stfBtnAi.onclick = async () => {
        const name = (ab.querySelector('#stf_new_name')?.value || __cliCtx.$('#stf_new_name')?.value || '').trim();
        if (!name) return __cliCtx.toast('Укажите ФИО специалиста', true);
        const role = ab.querySelector('#stf_new_role')?.value || __cliCtx.$('#stf_new_role')?.value || 'assistant';
        const teamId = ab.querySelector('#stf_new_team')?.value || __cliCtx.$('#stf_new_team')?.value || '';
        const ageRaw = Number(ab.querySelector('#stf_new_age')?.value || __cliCtx.$('#stf_new_age')?.value);
        const age = ageRaw >= 25 && ageRaw <= 85 ? Math.round(ageRaw) : undefined;
        const nationality = (ab.querySelector('#stf_new_nat')?.value || __cliCtx.$('#stf_new_nat')?.value || '').trim();
        stfBtnAi.disabled = true;
        const oldTxt = stfBtnAi.textContent;
        stfBtnAi.textContent = 'Ищу реальные данные…';
        const r = await __cliCtx.act(() => __cliCtx.api('/admin/coach', { name, role, teamId, age, nationality, mode: 'ai' }), 'Реальный профиль сформирован нейросетью');
        stfBtnAi.disabled = false;
        stfBtnAi.textContent = oldTxt;
        if (r) re();
      };
    }

    // Добавление специалиста (Вручную)
    const stfBtnMan = ab.querySelector('#stf_btn_man') || __cliCtx.$('#stf_btn_man');
    if (stfBtnMan) {
      stfBtnMan.onclick = async () => {
        const name = (ab.querySelector('#stf_new_name')?.value || __cliCtx.$('#stf_new_name')?.value || '').trim();
        if (!name) return __cliCtx.toast('Укажите ФИО специалиста', true);
        const role = ab.querySelector('#stf_new_role')?.value || __cliCtx.$('#stf_new_role')?.value || 'assistant';
        const teamId = ab.querySelector('#stf_new_team')?.value || __cliCtx.$('#stf_new_team')?.value || '';
        const ageRaw = Number(ab.querySelector('#stf_new_age')?.value || __cliCtx.$('#stf_new_age')?.value);
        const age = ageRaw >= 25 && ageRaw <= 85 ? Math.round(ageRaw) : undefined;
        const nationality = (ab.querySelector('#stf_new_nat')?.value || __cliCtx.$('#stf_new_nat')?.value || '').trim();
        const r = await __cliCtx.act(() => __cliCtx.api('/admin/coach', { name, role, teamId, age, nationality, bio: '', mode: 'manual' }), 'Специалист добавлен');
        if (r) re();
      };
    }

    // Портрет ИИ: одному и всем ожидающим
    ab.querySelectorAll('[data-stf-portrait]').forEach((b: any) => b.onclick = async () => {
      const oldTxt = b.textContent;
      b.disabled = true;
      b.textContent = '…';
      const r = await __cliCtx.act(() => __cliCtx.api('/admin/staff/portrait', { id: b.dataset.stfPortrait }), 'Портрет готов');
      if (r) re();
      else { b.disabled = false; b.textContent = oldTxt; re(); }
    });
    __cliCtx.$('#stf_all_portraits') && (__cliCtx.$('#stf_all_portraits').onclick = async (ev: any) => {
      ev.target.disabled = true;
      const r = await __cliCtx.act(() => __cliCtx.api('/admin/staff/portraits-all', {}));
      if (r) { __cliCtx.toast(`Портретов готово: ${r.updated}${r.notFound ? `, не найдено в ИИ: ${r.notFound}` : ''}${r.failed ? `, не вышло: ${r.failed}` : ''}${r.left ? `, осталось: ${r.left} (нажмите ещё раз)` : ''}`); re(); } else ev.target.disabled = false;
    });

    // Одобрение / отклонение заявок на смену главного тренера
    ab.querySelectorAll('[data-creq]').forEach((box: any) => {
      const requestId = box.dataset.creq;
      const send = (action: any) => async () => {
        const reason = box.querySelector('.creq-reason')?.value.trim() || '';
        const r = await __cliCtx.act(() => __cliCtx.api('/admin/coach-request/respond', { requestId, action, reason }), (res: any) => res.message || (action === 'approve' ? 'Замена одобрена' : 'Заявка отклонена'));
        if (r) re();
      };
      box.querySelector('.creq-ok').onclick = send('approve');
      box.querySelector('.creq-no').onclick = send('reject');
    });

    // Быстрое назначение клуба
    ab.querySelectorAll('[data-ch-save]').forEach((b: any) => b.onclick = async () => {
      const cid = b.dataset.chSave;
      const sel = ab.querySelector(`.ch_tm[data-cid="${cid}"]`);
      await __cliCtx.act(() => __cliCtx.api('/admin/coach/assign', { coachId: cid, teamId: sel?.value || '' }), 'Клуб обновлён');
      re();
    });

    // Редактирование специалиста
    ab.querySelectorAll('[data-stf-edit]').forEach((b: any) => b.onclick = () => {
      const s = allStaff.find((x: any) => x.id === b.dataset.stfEdit);
      if (!s) return;
      const m = __cliCtx.modal(`
        <h3>Редактировать специалиста</h3>
        <label>Должность в штабе</label>
        <select id="ed_stf_role" style="width:100%;margin-bottom:8px">
          <option value="head" ${s.role === 'head' ? 'selected' : ''}>👔 Главный тренер</option>
          <option value="assistant" ${s.role === 'assistant' ? 'selected' : ''}>📋 Ассистент / Старший тренер</option>
          <option value="gk" ${s.role === 'gk' ? 'selected' : ''}>🧤 Тренер вратарей</option>
          <option value="fitness" ${s.role === 'fitness' ? 'selected' : ''}>⚡ Тренер по физподготовке</option>
          <option value="set_pieces" ${s.role === 'set_pieces' ? 'selected' : ''}>🚩 Тренер по стандартам</option>
          <option value="attack" ${s.role === 'attack' ? 'selected' : ''}>🎯 Тренер нападающих / аналитик</option>
          <option value="doctor" ${s.role === 'doctor' ? 'selected' : ''}>🩺 Главный врач клуба</option>
        </select>
        <label>ФИО</label>
        <input id="ed_stf_name" value="${__cliCtx.e(s.name)}" style="width:100%;margin-bottom:8px">
        <div class="row" style="gap:8px;margin-bottom:8px">
          <div style="flex:1">
            <label>Клуб</label>
            <select id="ed_stf_team" style="width:100%">
              <option value="">— Без клуба —</option>
              ${T.map((t: any) => `<option value="${t.id}" ${s.teamId === t.id ? 'selected' : ''}>${__cliCtx.e(t.name)}</option>`).join('')}
            </select>
          </div>
          <div style="flex:0.6">
            <label>Возраст</label>
            <input id="ed_stf_age" type="number" value="${s.age || ''}" placeholder="Опц." style="width:100%">
          </div>
          <div style="flex:1">
            <label>Гражданство</label>
            <input id="ed_stf_nat" value="${__cliCtx.e(s.nationality || s.nat || '')}" placeholder="Напр. Россия" style="width:100%">
          </div>
        </div>
        ${s.role === 'head' ? `
        <label>Любимая тактическая схема</label>
        <input id="ed_stf_fm" value="${__cliCtx.e(s.favoriteFormation || '')}" placeholder="Напр. 4-3-3" style="width:100%;margin-bottom:8px">` : ''}
        <label>Специализация в штабе</label>
        <input id="ed_stf_spec" value="${__cliCtx.e(s.specialty || '')}" placeholder="Напр. Подготовка вратарей к пенальти" style="width:100%;margin-bottom:8px">
        <label>Биография и опыт работы</label>
        <textarea id="ed_stf_bio" style="width:100%;min-height:90px">${__cliCtx.e(s.bio || '')}</textarea>
        <div class="row" style="margin-top:14px;gap:8px">
          <button class="btn" id="ed_stf_save">Сохранить изменения</button>
          <button class="btn alt" id="ed_stf_cancel">Отмена</button>
        </div>
      `, (m: any) => {
        m.querySelector('#ed_stf_cancel').onclick = () => m.remove();
        m.querySelector('#ed_stf_save').onclick = async () => {
          const name = m.querySelector('#ed_stf_name').value.trim();
          if (!name) return __cliCtx.toast('Укажите ФИО', true);
          const role = m.querySelector('#ed_stf_role').value;
          const teamId = m.querySelector('#ed_stf_team').value;
          const age = Number(m.querySelector('#ed_stf_age').value) || s.age;
          const nationality = m.querySelector('#ed_stf_nat').value.trim();
          const favoriteFormation = m.querySelector('#ed_stf_fm')?.value.trim();
          const specialty = m.querySelector('#ed_stf_spec').value.trim();
          const bio = m.querySelector('#ed_stf_bio').value.trim();
          const res = await __cliCtx.act(() => __cliCtx.api('/admin/coach/update', { id: s.id, name, role, teamId, age, nationality, favoriteFormation, specialty, bio }), 'Профиль сохранён');
          if (res) {
            m.remove();
            re();
          }
        };
      });
    });

    // Удаление специалиста
    ab.querySelectorAll('[data-stf-del]').forEach((b: any) => b.onclick = async () => {
      const s = allStaff.find((x: any) => x.id === b.dataset.stfDel);
      if (!s) return;
      const res = await __cliCtx.act(() => __cliCtx.api('/admin/coach/delete', { id: s.id }), 'Специалист удалён');
      if (res) re();
    });
  }
}
