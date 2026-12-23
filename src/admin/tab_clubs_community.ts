import { mountTelegramBindingsWidget } from '../telegram_bindings_client.ts';
import type { AdminTabRuntime } from './admin_shared.ts';

export async function renderAdminClubsCommunityTab(rt: AdminTabRuntime): Promise<void> {
  const { __cliCtx, ov, T, ab, re, renderSeq, isAlive, openQuickBotMsgModal, openRemoveClubUserModal } = rt;
  if (__cliCtx.AT === 'clubs') {
    const isNatTeam = (t: any) => !!(t && (t.national || t.nationalForeign || String(t.id || '').startsWith('tm_nt') || t.comp === 'national' || t.comp === 'national_u21'));
    const teamCatLabel = (t: any) => {
      if (isNatTeam(t)) {
        if (t.id === 'tm_nt_main') return '🇷🇺 Сборная России';
        if (t.id === 'tm_nt_u21') return '🇷🇺 Сборная России U21';
        return t.comp === 'national_u21' ? '🏳️ Сборная U21' : '🏳️ Сборная';
      }
      return t.comp === 'europe' ? '🌍 Европа' : __cliCtx.compName(t.comp);
    };
    const natClubs = T.filter(isNatTeam);
    const euClubs = T.filter((t: any) => !isNatTeam(t) && t.comp === 'europe');
    const ruClubs = T.filter((t: any) => !isNatTeam(t) && t.comp !== 'europe');
    const ownedClubs = T.filter((t: any) => !!t.hasOwner);
    const aiClubs = T.filter((t: any) => !t.hasOwner);
    const shownTeams = __cliCtx.AC_FILT === 'national'
      ? natClubs
      : (__cliCtx.AC_FILT === 'europe'
          ? euClubs
          : (__cliCtx.AC_FILT === 'ru'
              ? ruClubs
              : (__cliCtx.AC_FILT === 'owned' ? ownedClubs : (__cliCtx.AC_FILT === 'ai' ? aiClubs : T))));
    ab.innerHTML = `<div class="panel">
      <div class="row sp" style="flex-wrap:wrap;gap:8px">
        <h3>Команды и логотипы (${shownTeams.length} из ${T.length})</h3>
        <span class="row" style="gap:8px;flex-wrap:wrap">
          <button class="btn" id="imp_tm" style="background:#0f766e;color:#fff">🌐 Состав с Transfermarkt</button>
          <button class="btn alt" id="impsq">📥 Импорт составов из файла</button>
          <button class="btn" id="addt_nat" style="background:#047857;color:#fff">+ 🏳️ Сборная</button>
          <button class="btn" id="addt_eu" style="background:#4338ca;color:#fff">+ 🌍 Клуб Европы / свой</button>
          <button class="btn" id="addt">+ Новая команда</button>
        </span>
      </div>
      <div class="row" style="gap:6px;margin:10px 0;flex-wrap:wrap">
        <button type="button" class="btn sm ${__cliCtx.AC_FILT === 'all' ? 'on' : 'alt'}" data-ac-filt="all">Все команды (${T.length})</button>
        <button type="button" class="btn sm ${__cliCtx.AC_FILT === 'owned' ? 'on' : 'alt'}" data-ac-filt="owned" style="${__cliCtx.AC_FILT === 'owned' ? 'background:#15803d;color:#fff' : 'border-color:#86efac;color:#166534'}">👤 С владельцем (${ownedClubs.length})</button>
        <button type="button" class="btn sm ${__cliCtx.AC_FILT === 'ai' ? 'on' : 'alt'}" data-ac-filt="ai" style="${__cliCtx.AC_FILT === 'ai' ? 'background:#1d4ed8;color:#fff' : 'border-color:#93c5fd;color:#1e40af'}">🤖 Без владельца · ИИ (${aiClubs.length})</button>
        <button type="button" class="btn sm ${__cliCtx.AC_FILT === 'ru' ? 'on' : 'alt'}" data-ac-filt="ru">🏆 Лиги России и Медиалига (${ruClubs.length})</button>
        <button type="button" class="btn sm ${__cliCtx.AC_FILT === 'europe' ? 'on' : 'alt'}" data-ac-filt="europe" style="${__cliCtx.AC_FILT === 'europe' ? 'background:#4338ca;color:#fff' : 'border-color:#a5b4fc;color:#3730a3'}">🌍 Европа / пользовательские (${euClubs.length})</button>
        <button type="button" class="btn sm ${__cliCtx.AC_FILT === 'national' ? 'on' : 'alt'}" data-ac-filt="national" style="${__cliCtx.AC_FILT === 'national' ? 'background:#047857;color:#fff' : 'border-color:#6ee7b7;color:#065f46'}">🏳️ Сборные (${natClubs.length})</button>
      </div>
      <p class="muted small"><b>Разделение управления:</b> клубам <b>👤 с владельцем</b> при невыполнении обязательств (заявка, штаб, состав, выезд) назначается ТП 0:3; клубам и сборным <b>🤖 без владельца</b> подавать состав вручную не нужно — ИИ сам выбирает состав и тактику без ТП.</p>
      <div class="wrap"><table><thead><tr><th class="l">Эмблема</th><th class="l">Команда</th><th class="l">Репутация</th><th class="l">Управление</th><th class="l">Лига / Категория</th><th class="l">Код</th><th>В составе</th><th>Заявка на сезон</th><th></th></tr></thead><tbody>${shownTeams.map((t: any) => {
        const isNat = isNatTeam(t);
        const isExtended = isNat || t.comp === 'europe';
        const catBadge = isNat
          ? `<span class="tag sm" style="background:#ecfdf5;color:#065f46;border-color:#a7f3d0">${__cliCtx.e(teamCatLabel(t))}</span>`
          : (t.comp === 'europe'
              ? '<span class="tag sm" style="background:#eef2ff;color:#3730a3;border-color:#c7d2fe">🌍 Европа</span>'
              : __cliCtx.e(__cliCtx.compName(t.comp)));
        return `<tr>
        <td class="l"><img class="t-logo md" src="${t.logo}" alt="${__cliCtx.e(t.name)}"/></td>
        <td class="l"><b>${__cliCtx.e(t.name)}</b>${t.country && isExtended ? `<div class="small muted">${isNat ? '🏳️' : '🌍'} ${__cliCtx.e(t.country)}</div>` : ''}${t.stadium ? `<div class="small muted"><button type="button" data-open-stadium="${__cliCtx.e(t.stadiumId || t.id)}" style="background:none;border:0;padding:0;color:var(--green);cursor:pointer;font-size:12px;text-align:left">🏟 ${__cliCtx.e(t.stadium)}${t.city ? ` · ${__cliCtx.e(t.city)}` : ''}${t.stadiumInfo?.capacity ? ` (${Number(t.stadiumInfo.capacity).toLocaleString('ru-RU')})` : ''}</button></div>` : ''}</td>
        <td class="l" style="white-space:nowrap">
          <button type="button" class="btn alt sm" data-edit-rep="${t.id}" style="background:#fefce8;border-color:#fde047;color:#854d0e;font-weight:700" title="Изменить репутацию и народный рейтинг клуба">⭐ ${Number(t.reputation ?? 60)}/100</button>
          <div class="small muted" style="margin-top:2px">🔥 ${Math.round(Number(t.fanPoints ?? 35))}/100</div>
        </td>
        <td class="l" style="white-space:nowrap">
          <div class="row" style="gap:4px;align-items:center;flex-wrap:nowrap">
            <button type="button" class="btn sm" data-toggle-owner="${t.id}" data-cur-owner="${t.hasOwner ? '1' : '0'}" style="${t.hasOwner ? 'background:#dcfce7;color:#166534;border:1px solid #86efac' : 'background:#eff6ff;color:#1d4ed8;border:1px solid #bfdbfe'}" title="${t.hasOwner ? 'Есть владелец (строгие обязательства, иначе ТП). Нажмите, чтобы передать ИИ' : 'Без владельца (ИИ выбирает состав и тактику, ТП не назначается). Нажмите, чтобы назначить владельца'}">${t.hasOwner ? '👤 Владелец' : '🤖 ИИ (без ТП)'}</button>
            ${t.hasOwner ? `<button type="button" class="btn sm" data-kick-owner="${t.id}" data-kick-name="${__cliCtx.e(t.name)}" style="background:#fee2e2;color:#b91c1c;border:1px solid #fca5a5" title="Убрать пользователя из клуба, сбросить сессии/Telegram и обновить код входа">🚫 Убрать</button>` : ''}
          </div>
        </td>
        <td class="l">${catBadge}</td>
        <td class="l">${t.code ? `<span class="code" data-cp="${t.code}" style="cursor:pointer" title="Скопировать">${t.code}</span>` : '<span class="muted">—</span>'}</td>
        <td><b>${t.roster ?? t.squad}</b></td>
        <td>${isExtended ? `<b>${t.squad}</b> <span class="muted small">в заявке</span>` : `<b>${t.squad}/28</b> ${t.submitted ? '<span class="tag" style="background:#dcfce7;color:#166534;font-size:11px">подана</span>' : (t.hasOwner ? '<span class="muted small">черновик</span>' : '<span class="tag sm" style="background:#eff6ff;color:#1d4ed8;font-size:11px">авто ИИ</span>')}`}</td>
        <td class="l" style="white-space:nowrap"><button class="btn sm" data-tm-team="${t.id}" style="background:#0f766e;color:#fff" title="Подтянуть актуальный состав с Transfermarkt">🌐 ТМ</button> <button class="btn alt sm" data-populate-club="${t.id}" title="Наполнить команду: создать игроков или переместить из других команд">👥 Наполнить</button> <button class="btn alt sm" data-club-squad="${t.id}" title="Открыть состав команды">Состав</button> <button class="btn alt sm" data-te="${t.id}">Изменить</button> <button class="btn alt sm" data-im="${t.id}">Загрузить</button></td>
      </tr>`;
      }).join('') || `<tr><td colspan="9" class="empty">${__cliCtx.AC_FILT === 'national' ? 'В этом разделе пока нет сборных. Нажмите «+ 🏳️ Сборная» или «🌐 Состав с Transfermarkt».' : 'В этом разделе пока нет команд.'}</td></tr>`}</tbody></table></div>
    </div>`;

    ab.querySelectorAll('[data-ac-filt]').forEach((b: any) => b.onclick = () => { __cliCtx.AC_FILT = b.dataset.acFilt || 'all'; re(); });
    ab.querySelectorAll('[data-cp]').forEach((s: any) => s.onclick = () => { navigator.clipboard?.writeText(s.dataset.cp); __cliCtx.toast('Код скопирован'); });
    ab.querySelectorAll('[data-toggle-owner]').forEach((b: any) => b.onclick = async () => {
      const nextOwned = b.dataset.curOwner !== '1';
      b.disabled = true;
      const r = await __cliCtx.act(() => __cliCtx.api('/admin/team-owner', { teamId: b.dataset.toggleOwner, hasOwner: nextOwned }),
        (res: any) => res.hasOwner ? `«${res.team?.name}»: назначен статус «С владельцем» (ТП за невыполнение)` : `«${res.team?.name}»: переведён под управление ИИ (без ТП)`);
      if (r) re();
      else b.disabled = false;
    });
    ab.querySelectorAll('[data-kick-owner]').forEach((b: any) => b.onclick = () => {
      openRemoveClubUserModal({
        teamId: b.dataset.kickOwner,
        teamName: b.dataset.kickName || ''
      }, () => re());
    });

    const openPopulateClubModal = (targetTeam: any, onDone: any) => {
      let popMode = 'move';
      let popSrc = '';
      let popQ = '';
      let popSelected = new Set();
      let popList: any = [];
      let popChanged = false;
      const natOpts = T.filter((x: any) => x.id !== targetTeam.id && isNatTeam(x));
      const euOpts = T.filter((x: any) => x.id !== targetTeam.id && !isNatTeam(x) && x.comp === 'europe');
      const ruOpts = T.filter((x: any) => x.id !== targetTeam.id && !isNatTeam(x) && x.comp !== 'europe');
      const m = __cliCtx.modal(`
        <h3>👥 Наполнить команду: ${__cliCtx.e(targetTeam.name)}</h3>
        <div class="row sp" style="flex-wrap:wrap;gap:8px;margin-bottom:10px;padding:8px 10px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px">
          <div class="row" style="gap:8px;align-items:center">
            ${targetTeam.logo ? `<img class="t-logo sm" src="${targetTeam.logo}" alt=""/>` : ''}
            <div>
              <b>${__cliCtx.e(targetTeam.name)}</b>
              <div class="small muted">${__cliCtx.e(teamCatLabel(targetTeam))}${targetTeam.country ? ` · ${__cliCtx.e(targetTeam.country)}` : ''}</div>
            </div>
          </div>
          <div id="pop_roster_badge" class="tag">В составе: ${targetTeam.roster ?? targetTeam.squad ?? 0}</div>
        </div>
        <div class="tabs" style="margin-bottom:10px">
          <button type="button" id="pop_tab_move" class="on">↔ Переместить существующих игроков</button>
          <button type="button" id="pop_tab_create">➕ Создать нового игрока в команде</button>
        </div>
        <div id="pop_pane_move">
          <div class="row" style="gap:8px;flex-wrap:wrap;margin-bottom:8px">
            <input id="pop_q" placeholder="Поиск по фамилии или зарубежному клубу…" style="flex:1;min-width:190px">
            <select id="pop_src" style="max-width:240px">
              <option value="">Откуда угодно (кроме «${__cliCtx.e(targetTeam.name)}»)</option>
              <option value="__europe__">🌍 Вся Европа (клубы + пул)</option>
              <option value="__abroad_pool__">🌍 Просто «Европа» (пул)</option>
              <option value="__national__">🏳️ Игроки сборных</option>
              <option value="__free__">🆓 Свободные агенты</option>
              ${natOpts.length ? `<optgroup label="🏳️ Сборные">${natOpts.map((x: any) => `<option value="${x.id}">🏳️ ${__cliCtx.e(x.name)}</option>`).join('')}</optgroup>` : ''}
              ${euOpts.length ? `<optgroup label="🌍 Созданные клубы (Европа)">${euOpts.map((x: any) => `<option value="${x.id}">${__cliCtx.e(x.name)}</option>`).join('')}</optgroup>` : ''}
              ${ruOpts.length ? `<optgroup label="🏆 Клубы лиг России">${ruOpts.map((x: any) => `<option value="${x.id}">${__cliCtx.e(x.name)}</option>`).join('')}</optgroup>` : ''}
            </select>
          </div>
          <div class="row sp" style="gap:8px;margin-bottom:8px;flex-wrap:wrap">
            <label class="small" style="display:inline-flex;align-items:center;gap:6px;cursor:pointer;margin:0"><input type="checkbox" id="pop_reg" checked style="width:auto"> Сразу включить в заявку клуба</label>
            <div class="row" style="gap:6px">
              <button type="button" class="btn alt sm" id="pop_sel_all">Выбрать видимых</button>
              <button type="button" class="btn sm" id="pop_move_go" disabled style="background:#0f766e;color:#fff">Переместить выбранных (0)</button>
            </div>
          </div>
          <div id="pop_list" style="max-height:310px;overflow:auto;border:1px solid var(--line);border-radius:8px;padding:4px"></div>
        </div>
        <div id="pop_pane_create" style="display:none">
          <div class="row" style="gap:8px;flex-wrap:wrap">
            <div style="flex:2;min-width:200px"><label>Имя и фамилия</label><input id="pop_new_name" placeholder="Например: Марко Верратти"></div>
            <div style="flex:0.8;min-width:90px"><label>Номер №</label><input type="number" id="pop_new_num" min="1" max="99" placeholder="№"></div>
          </div>
          <div class="row" style="gap:8px;flex-wrap:wrap">
            <div style="flex:1;min-width:110px">
              <label>Позиция</label>
              <select id="pop_new_pos">${__cliCtx.CLIENT_POSES.map((pos: any) => `<option value="${pos}" ${pos === 'ЦП' ? 'selected' : ''}>${pos}</option>`).join('')}</select>
            </div>
            <div style="flex:1;min-width:140px"><label>Дата/год рождения</label><input id="pop_new_born" placeholder="1998 или 1998-05-14"></div>
            <div style="flex:1.2;min-width:160px"><label>Гражданство</label><input id="pop_new_nation" value="${__cliCtx.e(targetTeam.country && targetTeam.country !== 'Европа' ? targetTeam.country : 'Россия')}" placeholder="Россия, Франция, Бразилия…"></div>
          </div>
          <label class="small" style="display:inline-flex;align-items:center;gap:6px;cursor:pointer;margin:8px 0"><input type="checkbox" id="pop_new_reg" checked style="width:auto"> Включить в заявку клуба</label>
          <div class="row" style="gap:8px;margin-top:8px">
            <button type="button" class="btn" id="pop_create_go" style="background:#0f766e;color:#fff">➕ Создать игрока в «${__cliCtx.e(targetTeam.name)}»</button>
          </div>
        </div>
        <div class="row" style="justify-content:flex-end;margin-top:14px">
          <button type="button" class="btn alt" id="pop_close">Готово / Закрыть</button>
        </div>`, (m: any) => {
        const updMoveBtn = () => {
          const btn = m.querySelector('#pop_move_go');
          if (!btn) return;
          btn.disabled = popSelected.size === 0;
          btn.textContent = `Переместить выбранных (${popSelected.size})`;
        };
        const renderPopList = () => {
          const box = m.querySelector('#pop_list');
          if (!box) return;
          if (!popList.length) {
            box.innerHTML = '<div class="empty" style="padding:18px">Подходящих игроков не найдено. Попробуйте другой фильтр или вкладку «Создать нового игрока».</div>';
            return;
          }
          box.innerHTML = popList.map((p: any) => {
            const chk = popSelected.has(p.id) ? 'checked' : '';
            return `<label class="row sp" style="padding:6px 8px;border-bottom:1px solid var(--line);cursor:pointer;margin:0;gap:8px">
              <span class="row" style="gap:8px;align-items:center;flex:1;min-width:0">
                <input type="checkbox" data-pop-chk="${p.id}" ${chk} style="width:auto">
                ${__cliCtx.clientPosBadgeHtml(p)}
                <b style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${__cliCtx.e(p.name)}</b>
                <span class="muted small">${__cliCtx.e(p.nation || 'Россия')}${__cliCtx.age(p.born) && __cliCtx.age(p.born) !== '—' ? ` · ${__cliCtx.age(p.born)} л.` : ''}</span>
              </span>
              <span class="tag sm" style="${p.isAbroad ? 'background:#eef2ff;color:#3730a3' : ''}">${p.isAbroad && !p.teamLogo ? '🌍 ' : ''}${__cliCtx.e(p.team)}</span>
            </label>`;
          }).join('');
          box.querySelectorAll('[data-pop-chk]').forEach((cEl: any) => {
            cEl.onchange = () => {
              if (cEl.checked) popSelected.add(cEl.dataset.popChk);
              else popSelected.delete(cEl.dataset.popChk);
              updMoveBtn();
            };
          });
        };
        const loadPopPlayers = async () => {
          const params = new URLSearchParams({
            q: popQ,
            excludeTeamId: targetTeam.id,
            limit: '250'
          });
          if (popSrc) params.set('teamId', popSrc);
          popList = await __cliCtx.api('/admin/players?' + params.toString());
          renderPopList();
        };
        const refreshRosterBadge = async () => {
          const cur = await __cliCtx.api(`/admin/players?teamId=${encodeURIComponent(targetTeam.id)}&limit=300`);
          const badge = m.querySelector('#pop_roster_badge');
          if (badge) badge.textContent = `В составе: ${cur.length}`;
        };

        m.querySelector('#pop_tab_move').onclick = () => {
          popMode = 'move';
          m.querySelector('#pop_tab_move').className = 'on';
          m.querySelector('#pop_tab_create').className = '';
          m.querySelector('#pop_pane_move').style.display = '';
          m.querySelector('#pop_pane_create').style.display = 'none';
        };
        m.querySelector('#pop_tab_create').onclick = () => {
          popMode = 'create';
          m.querySelector('#pop_tab_create').className = 'on';
          m.querySelector('#pop_tab_move').className = '';
          m.querySelector('#pop_pane_create').style.display = '';
          m.querySelector('#pop_pane_move').style.display = 'none';
          m.querySelector('#pop_new_name')?.focus();
        };

        let qt: any = null;
        m.querySelector('#pop_q').oninput = (ev: any) => {
          popQ = ev.target.value;
          clearTimeout(qt);
          qt = setTimeout(loadPopPlayers, 220);
        };
        m.querySelector('#pop_src').onchange = (ev: any) => {
          popSrc = ev.target.value;
          loadPopPlayers();
        };
        m.querySelector('#pop_sel_all').onclick = () => {
          const allSel = popList.length > 0 && popList.every((p: any) => popSelected.has(p.id));
          if (allSel) popList.forEach((p: any) => popSelected.delete(p.id));
          else popList.forEach((p: any) => popSelected.add(p.id));
          renderPopList();
          updMoveBtn();
        };
        m.querySelector('#pop_move_go').onclick = async () => {
          if (!popSelected.size) return;
          const ids = [...popSelected];
          const r = await __cliCtx.act(() => __cliCtx.api('/admin/player/move', {
            playerIds: ids,
            targetTeamId: targetTeam.id,
            register: !!m.querySelector('#pop_reg')?.checked
          }), (res: any) => res.message || `Перемещено: ${res.movedCount}`);
          if (r) {
            popChanged = true;
            popSelected.clear();
            updMoveBtn();
            await Promise.all([loadPopPlayers(), refreshRosterBadge()]);
          }
        };
        m.querySelector('#pop_create_go').onclick = async () => {
          const nameVal = m.querySelector('#pop_new_name').value.trim();
          if (!nameVal) return __cliCtx.toast('Введите имя игрока', true);
          const r = await __cliCtx.act(() => __cliCtx.api('/admin/player', {
            name: nameVal,
            pos: m.querySelector('#pop_new_pos').value,
            born: m.querySelector('#pop_new_born').value.trim(),
            nation: m.querySelector('#pop_new_nation').value.trim() || 'Россия',
            number: m.querySelector('#pop_new_num').value || null,
            teamId: targetTeam.id,
            register: !!m.querySelector('#pop_new_reg')?.checked
          }), (res: any) => `Игрок ${res.player?.name || nameVal} создан в «${targetTeam.name}»`);
          if (r) {
            popChanged = true;
            m.querySelector('#pop_new_name').value = '';
            m.querySelector('#pop_new_num').value = '';
            await refreshRosterBadge();
          }
        };
        const closePop = () => {
          m.remove();
          if (popChanged && typeof onDone === 'function') onDone();
        };
        m.querySelector('#pop_close').onclick = closePop;
        loadPopPlayers();
      });
    };

    const teamForm = (t: any, defaultComp: any = '') => {
      const curLogo = t?.logo || '';
      const initComp = t?.comp || defaultComp || (__cliCtx.AC_FILT === 'national' ? 'national' : (__cliCtx.AC_FILT === 'europe' ? 'europe' : 'rpl'));
      const compChoices = (__cliCtx.S.st?.comps || []).filter((c: any) => c.type === 'league' || c.type === 'abroad' || c.type === 'national');
      const isInitNat = initComp === 'national' || initComp === 'national_u21';
      const fmtFormComp = (c: any) => {
        if (c.id === 'europe') return '🌍 Европа / свой клуб';
        if (c.id === 'national') return t?.id === 'tm_nt_main' ? '🇷🇺 Сборная России' : '🏳️ Сборная';
        if (c.id === 'national_u21') return t?.id === 'tm_nt_u21' ? '🇷🇺 Сборная России U21' : '🏳️ Сборная U21';
        return c.name;
      };
      const defaultCountry = t?.country || (isInitNat ? '' : (initComp === 'europe' ? 'Европа' : 'Россия'));
      const m = __cliCtx.modal(`
      <h3>${t ? 'Команда: ' + __cliCtx.e(t.name) : (isInitNat ? '🏳️ Новая сборная' : (initComp === 'europe' ? '🌍 Новый зарубежный клуб (Европа)' : 'Новая команда'))}</h3>
      <div class="logo-preview-box">
        <img id="prevImg" class="t-logo lg" src="${curLogo}" alt="Превью логотипа"/>
        <div>
          <div style="font-weight:600">Эмблема команды</div>
          <div class="small muted">Векторный SVG или URL изображения</div>
        </div>
      </div>
      <label>Название</label><input id="tn" value="${__cliCtx.e(t?.name || '')}" placeholder="${isInitNat ? 'Например: Сборная Испании или Аргентина' : 'Например: Реал Мадрид или Спартак'}">
      <div class="row" style="gap:10px;flex-wrap:wrap">
        <div style="flex:1;min-width:200px">
          <label>Лига / Категория</label>
          <select id="tc">${compChoices.map((c: any) => `<option value="${c.id}" ${initComp === c.id ? 'selected' : ''}>${__cliCtx.e(fmtFormComp(c))}</option>`).join('')}</select>
        </div>
        <div style="flex:1;min-width:160px">
          <label>Страна</label>
          <input id="tcountry" value="${__cliCtx.e(defaultCountry)}" placeholder="${isInitNat ? 'Испания, Бразилия, Германия…' : 'Испания, Франция, Россия…'}">
        </div>
      </div>
      <label>Основной клуб (для дубля / молодёжки)</label>
      <select id="tparent">
        <option value="">— Автоматически по названию —</option>
        ${T.filter((x: any) => x.id !== t?.id).map((x: any) => `<option value="${x.id}" ${t?.parentTeamId === x.id ? 'selected' : ''}>${__cliCtx.e(x.name)} (${__cliCtx.e(teamCatLabel(x))})</option>`).join('')}
      </select>
      <label>Логотип (SVG Data URI или URL ссылки на картинку)</label>
      <input id="tlogo" value="${__cliCtx.e(curLogo)}" placeholder="Оставьте пустым для авто-генерации герба">
      <label>Город</label><input id="tci" value="${__cliCtx.e(t?.city || '')}">
      <div class="row" style="gap:8px;align-items:flex-end;flex-wrap:wrap">
        <div style="flex:1;min-width:220px"><label>Стадион</label><input id="ts" value="${__cliCtx.e(t?.stadium || '')}"></div>
        ${t ? `<button type="button" class="btn alt sm" id="t_open_stad_pass" style="margin-bottom:2px">🏟️ Паспорт арены</button>` : ''}
      </div>
      <div class="row">
        <div style="flex:1"><label>Широта (для погоды)</label><input id="tla" value="${t?.lat ?? ''}"></div>
        <div style="flex:1"><label>Долгота</label><input id="tlo" value="${t?.lon ?? ''}"></div>
      </div>
      <div class="row">
        <div style="flex:1"><label>Репутация клуба (1–100)</label><input type="number" id="trep" min="1" max="100" step="1" value="${Math.round(Number(t?.reputation ?? 60))}"></div>
        ${t ? `<div style="flex:1"><label>Народный рейтинг (10–100)</label><input type="number" id="tfan" min="10" max="100" step="1" value="${Math.round(Number(t?.fanPoints ?? 35))}"></div>` : ''}
      </div>
      <label class="small" style="display:flex;align-items:center;gap:8px;margin-top:10px;cursor:pointer">
        <input type="checkbox" id="thasowner" ${t?.hasOwner ? 'checked' : ''} style="width:auto">
        <span>👤 У команды есть владелец (если снято — управляет ИИ: сам выбирает состав и тактику без ТП)</span>
      </label>
      <div class="row" style="margin-top:16px">
        <button class="btn" id="tsv">Сохранить</button>
        ${t ? '<button class="btn alt" id="trg">Новый код</button><button class="btn alt" id="tcc">Убрать код</button><button class="btn red" id="tdl">Удалить</button>' : ''}
      </div>`, (m: any) => {
        const stadPassBtn = m.querySelector('#t_open_stad_pass');
        if (stadPassBtn && t) {
          stadPassBtn.onclick = async () => {
            const stMod = await __cliCtx.ensureStadiums();
            stMod.openStadiumModal(t.stadiumId || t.id, t);
          };
        }
        const inpLogo = m.querySelector('#tlogo');
        const prevImg = m.querySelector('#prevImg');
        inpLogo.oninput = () => {
          prevImg.src = inpLogo.value.trim() || 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="60" height="60"/>';
        };
        m.querySelector('#tc')?.addEventListener('change', (ev: any) => {
          const cInp = m.querySelector('#tcountry');
          if (!cInp) return;
          const v = ev.target.value;
          if (v === 'europe' && (!cInp.value.trim() || cInp.value.trim() === 'Россия')) cInp.value = 'Европа';
          else if ((v === 'national' || v === 'national_u21') && (cInp.value.trim() === 'Европа' || cInp.value.trim() === 'Россия')) cInp.value = '';
          else if (v !== 'europe' && v !== 'national' && v !== 'national_u21' && cInp.value.trim() === 'Европа') cInp.value = 'Россия';
        });

        const send = (x: any) => __cliCtx.act(() => __cliCtx.api('/admin/team', {
          id: t?.id,
          name: m.querySelector('#tn').value,
          comp: m.querySelector('#tc').value,
          country: m.querySelector('#tcountry')?.value || '',
          parentTeamId: m.querySelector('#tparent').value || '',
          logo: m.querySelector('#tlogo').value,
          city: m.querySelector('#tci').value,
          stadium: m.querySelector('#ts').value,
          lat: m.querySelector('#tla').value,
          lon: m.querySelector('#tlo').value,
          reputation: m.querySelector('#trep')?.value,
          ...(t ? { fanPoints: m.querySelector('#tfan')?.value } : {}),
          hasOwner: !!m.querySelector('#thasowner')?.checked,
          ...x
        }), (r: any) => x.delete ? 'Команда удалена' : 'Команда сохранена').then(async (r: any) => {
          if (r) {
            if (!x.delete && r.team && isNatTeam(r.team) && __cliCtx.AC_FILT !== 'all' && __cliCtx.AC_FILT !== 'ai') __cliCtx.AC_FILT = 'national';
            m.remove();
            await __cliCtx.loadState();
            re();
          }
        });

        m.querySelector('#tsv').onclick = () => send({});
        if (t) {
          m.querySelector('#trg').onclick = () => send({ regen: 1 });
          m.querySelector('#tcc').onclick = () => send({ clearCode: 1 });
          m.querySelector('#tdl').onclick = () => confirm('Удалить команду? Игроки будут откреплены от клуба.') && send({ delete: 1 });
        }
      });
    };

    const addtBtn = __cliCtx.$('#addt');
    if (addtBtn) addtBtn.onclick = () => teamForm(null);
    const addtNatBtn = __cliCtx.$('#addt_nat');
    if (addtNatBtn) addtNatBtn.onclick = () => teamForm(null, 'national');
    const addtEuBtn = __cliCtx.$('#addt_eu');
    if (addtEuBtn) addtEuBtn.onclick = () => teamForm(null, 'europe');
    const impsqBtn = __cliCtx.$('#impsq');
    if (impsqBtn) impsqBtn.onclick = () => {
      __cliCtx.modal(`<h3>Импорт составов из файла</h3>
        <p class="muted small">Файл .txt: «Клуб:» → строки «номер, ФИО, позиция, возраст (дата рождения), гражданство», затем «Тренерский штаб:». Сначала нажмите «Проверить» — база при этом не меняется. Игроки с тем же ФИО и датой рождения обновляются, а не дублируются, поэтому файл можно загружать повторно, когда составы меняются.</p>
        <input type="file" id="sqf" accept=".txt,text/plain" multiple/>
        <textarea id="sqt" rows="5" style="width:100%;margin-top:8px" placeholder="…или вставьте текст с составами сюда"></textarea>
        <label class="small" style="display:block;margin:6px 0"><input type="checkbox" id="sqr"/> Убрать из составов клубов игроков, которых нет в файле (останутся в базе «без клуба»)</label>
        <label class="small" style="display:block;margin:6px 0"><input type="checkbox" id="sqs" checked/> Загрузить тренерский штаб</label>
        <div class="row" style="gap:8px;margin:8px 0"><button class="btn" id="sqc">Проверить</button><button class="btn" id="sqg" disabled>Загрузить в базу</button><button class="btn" id="sqx">Закрыть</button></div>
        <div id="sqo" style="max-height:50vh;overflow:auto"></div>`, (m: any) => {
        const out = m.querySelector('#sqo'), go = m.querySelector('#sqg'), txt = m.querySelector('#sqt');
        const stale = () => { go.disabled = true; };
        m.querySelector('#sqx').onclick = () => m.remove();
        m.querySelector('#sqf').onchange = async (ev: any) => {
          const parts: any = [];
          for (const f of ev.target.files) parts.push(await f.text());
          txt.value = parts.join('\n\n');
          stale();
        };
        txt.oninput = stale; m.querySelector('#sqr').onchange = stale; m.querySelector('#sqs').onchange = stale;
        const collectMap = () => {
          const map: any = {};
          out.querySelectorAll('select[data-club]').forEach((sel: any) => { if (sel.value) map[sel.dataset.club] = sel.value; });
          return map;
        };
        const run = async (apply: any) => {
          if (!txt.value.trim()) return __cliCtx.toast('Выберите файл или вставьте текст', true);
          const btn = apply ? go : m.querySelector('#sqc');
          btn.disabled = true;
          const r = await __cliCtx.act(() => __cliCtx.api('/admin/squads/import', { text: txt.value, apply, replace: m.querySelector('#sqr').checked, staff: m.querySelector('#sqs').checked, map: collectMap() }),
            (r: any) => apply ? `Загружено: новых игроков ${r.totals.added}, обновлено ${r.totals.updated}, переведено ${r.totals.moved}, штаб ${r.totals.staffSet}` : false);
          btn.disabled = false;
          if (!r) return;
          const t = r.totals, bad = r.clubs.filter((c: any) => !c.teamId);
          const opts = (c: any) => `<option value="">— пропустить —</option>` + T.map((x: any) => `<option value="${x.id}">${__cliCtx.e(x.name)}</option>`).join('');
          out.innerHTML = `<p><b>${apply ? 'Готово' : 'Проверка'}:</b> клубов в файле ${t.clubs}, найдено команд ${t.matched}${t.unmatched ? `, <span style="color:var(--red,#c33)">не найдено ${t.unmatched}</span>` : ''}; игроков ${t.players}: новых <b>${t.added}</b>, обновлено ${t.updated}, переведено из других клубов ${t.moved}${t.removed ? `, убрано из составов ${t.removed}` : ''}; штаб: ${t.staffSet}.</p>`
            + (bad.length ? `<div class="panel"><b>Не удалось сопоставить — выберите команду и нажмите «Проверить» ещё раз:</b><table><tbody>${bad.map((c: any) => `<tr><td class="l">${__cliCtx.e(c.club)} (${c.players})</td><td><select data-club="${__cliCtx.e(c.club)}">${opts(c)}</select></td></tr>`).join('')}</tbody></table></div>` : '')
            + `<div class="wrap"><table><thead><tr><th class="l">Клуб в файле</th><th class="l">Команда в базе</th><th>Игроков</th><th>Новых</th><th>Обн.</th><th>Переведено</th><th>Убрано</th><th>Штаб</th></tr></thead><tbody>${r.clubs.filter((c: any) => c.teamId).map((c: any) => `<tr><td class="l">${__cliCtx.e(c.club)}</td><td class="l">${__cliCtx.e(c.team)}${c.how === 'alias' ? ' <span class="muted small" title="сопоставлено по таблице соответствий — проверьте">⚠</span>' : ''}</td><td>${c.players}</td><td>${c.added}</td><td>${c.updated}</td><td>${c.moved}</td><td>${c.removed}</td><td>${c.staffSet}${c.staffSkipped.length ? ` <span class="muted small" title="${__cliCtx.e(c.staffSkipped.join('; '))}">(+${c.staffSkipped.length} без роли)</span>` : ''}</td></tr>`).join('')}</tbody></table></div>`
            + (r.warnings.length ? `<details style="margin-top:8px"><summary class="small">Замечания (${r.warnings.length})</summary><ul class="small">${r.warnings.slice(0, 80).map((w: any) => `<li>${__cliCtx.e(w)}</li>`).join('')}${r.warnings.length > 80 ? `<li>…и ещё ${r.warnings.length - 80}</li>` : ''}</ul></details>` : '');
          if (apply) { go.disabled = true; re(); } else go.disabled = false;
        };
        m.querySelector('#sqc').onclick = () => run(false);
        go.onclick = () => run(true);
      });
    };
    ab.querySelectorAll('[data-populate-club]').forEach((b: any) => b.onclick = () => {
      const targetTeam = T.find((t: any) => t.id === b.dataset.populateClub);
      if (targetTeam) openPopulateClubModal(targetTeam, () => re());
    });
    ab.querySelectorAll('[data-club-squad]').forEach((b: any) => b.onclick = () => {
      __cliCtx.CLUB_TID = b.dataset.clubSquad;
      __cliCtx.CT = 'squad';
      location.hash = '#/club';
    });
    ab.querySelectorAll('[data-edit-rep]').forEach((b: any) => b.onclick = () => {
      const targetTeam = T.find((t: any) => t.id === b.dataset.editRep);
      if (targetTeam) __cliCtx.openClubReputationModal({ team: targetTeam, fanPoints: targetTeam.fanPoints ?? 35, onSaved: () => re() });
    });
    ab.querySelectorAll('[data-te]').forEach((b: any) => b.onclick = () => teamForm(T.find((t: any) => t.id === b.dataset.te)));
    ab.querySelectorAll('[data-im]').forEach((b: any) => b.onclick = () => {
      const t = T.find((x: any) => x.id === b.dataset.im);
      __cliCtx.modal(`<h3>Игроки ${__cliCtx.e(t.name)}</h3><p class="muted small">Вставьте список фамилий (по одной в строке или через запятую). Нейросеть заполнит карточки: позиция, возраст, стиль, достижения, статистика.</p><textarea id="nm" style="min-height:200px" placeholder="Иванов&#10;Петров&#10;Сидоров"></textarea><div class="row" style="margin-top:12px"><button class="btn" id="goi">Загрузить</button><button class="btn alt" id="gor">Обновить карточки (форма, новости)</button></div>`, (m: any) => {
        m.querySelector('#goi').onclick = async (ev: any) => {
          ev.target.disabled = true;
          ev.target.textContent = 'Работаю…';
          const r = await __cliCtx.act(() => __cliCtx.api('/admin/import', { teamId: t.id, names: m.querySelector('#nm').value }), (r: any) => `Добавлено ${r.added}, из них найдено нейросетью: ${r.verified}`);
          if (r) { m.remove(); re(); }
          else { ev.target.disabled = false; ev.target.textContent = 'Загрузить'; }
        };
        m.querySelector('#gor').onclick = async (ev: any) => {
          ev.target.disabled = true;
          const r = await __cliCtx.act(() => __cliCtx.api('/admin/refresh', { teamId: t.id }), (r: any) => `Обновлено карточек: ${r.updated}`);
          ev.target.disabled = false;
        };
      });
    });

    const openTransfermarktModal = (prefillTeam: any = null) => {
      const compChoices = (__cliCtx.S.st?.comps || []).filter((c: any) => c.type === 'league' || c.type === 'abroad' || c.type === 'national');
      const clubTeams = T.filter((x: any) => !isNatTeam(x));
      const natTeams = T.filter(isNatTeam);
      const defaultTmComp = __cliCtx.AC_FILT === 'national' ? 'national' : 'europe';
      let parsedData: any = null;
      let checkedSet = new Set();
      let compManualOverride = false;

      const fmtTmCompLabel = (c: any) => {
        if (c.id === 'national') return '🏳️ Сборная';
        if (c.id === 'national_u21') return '🏳️ Сборная U21';
        if (c.id === 'europe') return '🌍 Европа / свой клуб';
        return c.name;
      };

      __cliCtx.modal(`<div style="max-width:860px">
        <div class="row sp" style="margin-bottom:8px">
          <h3 style="margin:0">🌐 Парсер состава с Transfermarkt</h3>
          <button type="button" class="btn alt sm" id="tm_close">✕ Закрыть</button>
        </div>
        <p class="small muted" style="margin:0 0 10px">Введите название клуба/сборной (или выберите <b>Свободные агенты</b>) и ссылку или вставьте таблицу/HTML — система подтянет заявки, номера, позиции, даты рождения и гражданство.</p>

        <div class="row" style="gap:8px;flex-wrap:wrap">
          <div style="flex:1.4;min-width:210px">
            <label>Название клуба / сборной</label>
            <input id="tm_club" value="${__cliCtx.e(prefillTeam?.name || '')}" placeholder="Например: Зенит, Сборная Испании, Свободные агенты">
          </div>
          <div style="flex:1.2;min-width:200px">
            <label>Куда загрузить</label>
            <select id="tm_target">
              <option value="__new__" ${!prefillTeam ? 'selected' : ''}>➕ Создать новый клуб или сборную</option>
              <option value="__free__">🆓 Свободные агенты (без клуба)</option>
              ${natTeams.length ? `<optgroup label="🏳️ Сборные">${natTeams.map((x: any) => `<option value="${__cliCtx.e(x.id)}" ${prefillTeam?.id === x.id ? 'selected' : ''}>🏳️ ${__cliCtx.e(x.name)}</option>`).join('')}</optgroup>` : ''}
              ${clubTeams.length ? `<optgroup label="Клубы">${clubTeams.map((x: any) => `<option value="${__cliCtx.e(x.id)}" ${prefillTeam?.id === x.id ? 'selected' : ''}>${__cliCtx.e(x.name)} (${x.comp === 'europe' ? 'Европа' : __cliCtx.e(__cliCtx.compName(x.comp))})</option>`).join('')}</optgroup>` : ''}
            </select>
          </div>
          <div id="tm_comp_wrap" style="flex:1;min-width:170px;display:${prefillTeam ? 'none' : 'block'}">
            <label>Категория / лига</label>
            <select id="tm_comp">
              <option value="europe" ${defaultTmComp === 'europe' ? 'selected' : ''}>🌍 Европа / свой клуб</option>
              <option value="national" ${defaultTmComp === 'national' ? 'selected' : ''}>🏳️ Сборная</option>
              <option value="national_u21" ${(defaultTmComp as any) === 'national_u21' ? 'selected' : ''}>🏳️ Сборная U21</option>
              ${compChoices.filter((c: any) => c.id !== 'europe' && c.type !== 'national').map((c: any) => `<option value="${__cliCtx.e(c.id)}">${__cliCtx.e(fmtTmCompLabel(c))}</option>`).join('')}
            </select>
          </div>
        </div>

        <div class="row" style="gap:8px;flex-wrap:wrap;margin-top:6px">
          <div style="flex:1;min-width:210px">
            <label>Дополнительные данные (страна, лига, сезон)</label>
            <input id="tm_hint" value="${__cliCtx.e(prefillTeam ? [prefillTeam.country, prefillTeam.city].filter(Boolean).join(', ') : '')}" placeholder="Например: Россия РПЛ 2025/26 или Испания">
          </div>
          <div style="flex:1.2;min-width:220px">
            <label>Ссылка на Transfermarkt (необязательно)</label>
            <input id="tm_url" placeholder="https://www.transfermarkt.world/.../kader/verein/...">
          </div>
        </div>

        <details id="tm_raw_details" style="margin:8px 0;padding:8px 10px;border:1px dashed var(--line);border-radius:8px;background:#f8fafc">
          <summary style="cursor:pointer;font-size:12.5px;font-weight:700;color:var(--deep)">📋 Обойти лимит ИИ / блокировку: вставить HTML или текст таблицы с Transfermarkt (без нейросети)</summary>
          <div class="small muted" style="margin:6px 0">Откройте страницу состава клуба или сборной на <b>transfermarkt.world</b> или <b>transfermarkt.ru</b> в своём браузере, выделите таблицу (или нажмите <code>Ctrl+A → Ctrl+C</code> / <code>Ctrl+U</code> для HTML) и вставьте ниже — разберём состав с флагами гражданства.</div>
          <textarea id="tm_raw_input" rows="4" placeholder="Вставьте сюда скопированный текст таблицы или HTML страницы Transfermarkt..." style="font-size:12px"></textarea>
          <div id="tm_raw_html_note" class="small" style="display:none;color:#065f46;margin-top:4px;font-weight:600"></div>
        </details>

        <div class="row" style="gap:8px;margin:10px 0">
          <button type="button" class="btn" id="tm_parse_btn" style="background:#0f766e;color:#fff">🔍 Загрузить состав с Transfermarkt</button>
          <span id="tm_status" class="small muted"></span>
        </div>

        <div id="tm_preview" style="display:none;margin-top:10px;border-top:1px solid var(--line);padding-top:10px">
          <div id="tm_club_meta" class="row" style="gap:8px;flex-wrap:wrap;margin-bottom:8px;padding:8px 10px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px"></div>
          <div class="row sp" style="gap:8px;flex-wrap:wrap;margin-bottom:8px">
            <div id="tm_club_opts_wrap" class="row" style="gap:10px;flex-wrap:wrap">
              <label class="small" style="display:inline-flex;align-items:center;gap:5px;cursor:pointer;margin:0"><input type="checkbox" id="tm_reg" checked style="width:auto"> Включить в заявку</label>
              <label class="small" style="display:inline-flex;align-items:center;gap:5px;cursor:pointer;margin:0" title="Текущие игроки этой команды, которых нет в списке импорта, будут переведены в свободные агенты"><input type="checkbox" id="tm_replace" style="width:auto"> Убрать отсутствующих из команды</label>
              <label class="small" id="tm_coach_wrap" style="display:none;align-items:center;gap:5px;cursor:pointer;margin:0"><input type="checkbox" id="tm_coach_chk" checked style="width:auto"> <span id="tm_coach_lbl"></span></label>
            </div>
            <div class="row" style="gap:6px">
              <button type="button" class="btn alt sm" id="tm_sel_all">Выбрать всех</button>
              <button type="button" class="btn alt sm" id="tm_sel_none">Снять</button>
            </div>
          </div>
          <div id="tm_tbl_wrap" style="max-height:330px;overflow:auto;border:1px solid var(--line);border-radius:8px"></div>
          <div class="row sp" style="margin-top:12px;gap:8px">
            <span id="tm_cnt_lbl" class="small muted"></span>
            <button type="button" class="btn" id="tm_apply_btn" style="background:#15803d;color:#fff">✅ Импортировать выбранных</button>
          </div>
        </div>
      </div>`, (m: any) => {
        m.querySelector('#tm_close').onclick = () => m.remove();
        const targetSel = m.querySelector('#tm_target');
        const compWrap = m.querySelector('#tm_comp_wrap');
        const compSel = m.querySelector('#tm_comp');
        const clubOptsWrap = m.querySelector('#tm_club_opts_wrap');
        const clubInp = m.querySelector('#tm_club');
        const urlInp = m.querySelector('#tm_url');
        const rawInpEl = m.querySelector('#tm_raw_input');
        const rawHtmlNote = m.querySelector('#tm_raw_html_note');
        let pastedHtmlInput = '';
        if (rawInpEl) {
          rawInpEl.addEventListener('paste', (ev: any) => {
            const htmlClip = ev.clipboardData?.getData('text/html') || '';
            if (htmlClip && (/<table/i.test(htmlClip) || /hauptlink|flaggenrahmen|inline-table|<tr\b/i.test(htmlClip))) {
              pastedHtmlInput = htmlClip;
              if (rawHtmlNote) {
                rawHtmlNote.textContent = '✅ Из буфера обмена захвачена HTML-таблица (номера, даты, флаги гражданства)';
                rawHtmlNote.style.display = 'block';
              }
            } else {
              pastedHtmlInput = '';
              if (rawHtmlNote) rawHtmlNote.style.display = 'none';
            }
          });
          rawInpEl.addEventListener('input', (ev: any) => {
            if (ev.inputType !== 'insertFromPaste') {
              pastedHtmlInput = '';
              if (rawHtmlNote) rawHtmlNote.style.display = 'none';
            } else if (!rawInpEl.value.trim()) {
              pastedHtmlInput = '';
              if (rawHtmlNote) rawHtmlNote.style.display = 'none';
            }
          });
        }
        const maybeAutoComp = () => {
          if (compManualOverride || !compSel || targetSel.value !== '__new__') return;
          const nm = (clubInp.value || '').trim();
          const u = (urlInp?.value || '').trim();
          if (/\bсборн/i.test(nm) || /nationalmannschaft/i.test(u)) {
            compSel.value = /\bu-?21\b|молод[её]ж/i.test(nm) ? 'national_u21' : 'national';
          }
        };
        compSel?.addEventListener('change', () => { compManualOverride = true; });
        clubInp?.addEventListener('input', maybeAutoComp);
        urlInp?.addEventListener('input', maybeAutoComp);

        const syncTargetUi = () => {
          const v = targetSel.value;
          compWrap.style.display = v === '__new__' ? 'block' : 'none';
          if (clubOptsWrap) clubOptsWrap.style.display = v === '__free__' ? 'none' : 'flex';
          if (v === '__free__' && !clubInp.value.trim()) {
            clubInp.placeholder = 'Необязательно (импорт в свободные агенты)';
          } else {
            clubInp.placeholder = 'Например: Зенит, Сборная Испании, Свободные агенты';
          }
          if (v !== '__new__' && v !== '__free__') {
            const tm = T.find((x: any) => x.id === v);
            if (tm && !clubInp.value.trim()) clubInp.value = tm.name;
          }
        };
        targetSel.onchange = syncTargetUi;

        const updateCount = () => {
          const cntLbl = m.querySelector('#tm_cnt_lbl');
          const applyBtn = m.querySelector('#tm_apply_btn');
          const total = parsedData?.players?.length || 0;
          const sel = checkedSet.size;
          if (cntLbl) cntLbl.textContent = `Выбрано игроков: ${sel} из ${total}`;
          if (applyBtn) {
            applyBtn.disabled = sel === 0;
            applyBtn.textContent = `✅ Импортировать выбранных (${sel})`;
          }
        };

        const renderTable = () => {
          const wrap = m.querySelector('#tm_tbl_wrap');
          if (!wrap || !parsedData) return;
          const rows = parsedData.players || [];
          wrap.innerHTML = `<table style="margin:0"><thead><tr>
            <th style="width:32px">✓</th>
            <th>№</th>
            <th class="l">Игрок</th>
            <th class="l">Поз.</th>
            <th>Дата рожд.</th>
            <th class="l">Гражданство</th>
            <th class="l">База</th>
          </tr></thead><tbody>${rows.map((p: any, idx: any) => `<tr>
            <td><input type="checkbox" data-tm-idx="${idx}" ${checkedSet.has(idx) ? 'checked' : ''} style="width:auto"></td>
            <td><input type="number" min="1" max="99" data-tm-num="${idx}" value="${p.number ?? ''}" style="width:52px;padding:3px 5px;font-size:12px;text-align:center"></td>
            <td class="l"><input data-tm-name="${idx}" value="${__cliCtx.e(p.name)}" style="min-width:160px;padding:3px 6px;font-size:12.5px"></td>
            <td class="l"><select data-tm-pos="${idx}" style="width:74px;padding:3px 4px;font-size:12px">${__cliCtx.CLIENT_POSES.map((pos: any) => `<option value="${pos}" ${p.pos === pos ? 'selected' : ''}>${pos}</option>`).join('')}</select></td>
            <td><input data-tm-born="${idx}" value="${__cliCtx.e(p.born || '')}" placeholder="ГГГГ-ММ-ДД" style="width:100px;padding:3px 5px;font-size:12px"></td>
            <td class="l"><input data-tm-nation="${idx}" list="nat_list" value="${__cliCtx.e(p.nation || '')}" placeholder="Страна" style="width:120px;padding:3px 6px;font-size:12px"></td>
            <td class="l small">${p.existsInDb ? `<span class="tag sm" style="background:#fef3c7;color:#92400e">${__cliCtx.e(p.existingTeam || 'в базе')}</span>` : `<span class="tag sm" style="background:#dcfce7;color:#166534">новый</span>`}</td>
          </tr>`).join('')}</tbody></table>`;

          wrap.querySelectorAll('[data-tm-idx]').forEach((cb: any) => {
            cb.onchange = () => {
              const i = Number(cb.dataset.tmIdx);
              if (cb.checked) checkedSet.add(i); else checkedSet.delete(i);
              updateCount();
            };
          });
          wrap.querySelectorAll('[data-tm-num]').forEach((inp: any) => {
            inp.oninput = () => { const v = parseInt(inp.value, 10); parsedData.players[Number(inp.dataset.tmNum)].number = Number.isFinite(v) ? v : null; };
          });
          wrap.querySelectorAll('[data-tm-name]').forEach((inp: any) => {
            inp.oninput = () => { parsedData.players[Number(inp.dataset.tmName)].name = inp.value; };
          });
          wrap.querySelectorAll('[data-tm-pos]').forEach((sel: any) => {
            sel.onchange = () => { parsedData.players[Number(sel.dataset.tmPos)].pos = sel.value; };
          });
          wrap.querySelectorAll('[data-tm-born]').forEach((inp: any) => {
            inp.oninput = () => { parsedData.players[Number(inp.dataset.tmBorn)].born = inp.value; };
          });
          wrap.querySelectorAll('[data-tm-nation]').forEach((inp: any) => {
            inp.oninput = () => { parsedData.players[Number(inp.dataset.tmNation)].nation = inp.value; };
          });
          updateCount();
        };

        m.querySelector('#tm_sel_all').onclick = () => {
          if (!parsedData) return;
          parsedData.players.forEach((_: any, i: any) => checkedSet.add(i));
          renderTable();
        };
        m.querySelector('#tm_sel_none').onclick = () => {
          checkedSet.clear();
          renderTable();
        };

        m.querySelector('#tm_parse_btn').onclick = async () => {
          const btn = m.querySelector('#tm_parse_btn');
          const status = m.querySelector('#tm_status');
          const tidVal = targetSel.value;
          const clubName = clubInp.value.trim();
          const urlVal = m.querySelector('#tm_url').value.trim();
          const hintVal = m.querySelector('#tm_hint').value.trim();
          const rawTextInput = (m.querySelector('#tm_raw_input')?.value || '').trim();
          const rawInput = (pastedHtmlInput && rawTextInput) ? pastedHtmlInput : rawTextInput;
          if (!clubName && !urlVal && !rawInput) {
            return __cliCtx.toast('Введите название клуба/сборной, ссылку или вставьте данные Transfermarkt', true);
          }
          btn.disabled = true;
          btn.textContent = rawInput ? '⚡ Разбираю…' : '⏳ Ищу состав…';
          status.textContent = rawInput ? 'Разбираю вставленные данные…' : 'Обращаюсь к Transfermarkt и проверяю заявку…';
          try {
            const compVal = m.querySelector('#tm_comp')?.value || prefillTeam?.comp || 'europe';
            const r = await __cliCtx.api('/admin/transfermarkt/parse', {
              teamId: (tidVal !== '__new__' && tidVal !== '__free__') ? tidVal : undefined,
              clubName: clubName || (tidVal === '__free__' ? 'Свободные агенты' : ''),
              comp: compVal,
              hint: hintVal,
              url: urlVal,
              rawInput,
              rawText: rawTextInput
            });
            parsedData = r;
            checkedSet = new Set((r.players || []).map((_: any, i: any) => i));
            const ci = r.clubInfo || {};
            if (ci.name && !clubInp.value.trim() && tidVal !== '__free__') clubInp.value = ci.name;
            if (ci.isNational && !compManualOverride && compSel && tidVal === '__new__') {
              compSel.value = /\bu-?21\b|молод[её]ж/i.test(ci.name || clubName) ? 'national_u21' : 'national';
            }
            const metaBox = m.querySelector('#tm_club_meta');
            metaBox.innerHTML = `<div style="flex:1;min-width:220px"><b>${__cliCtx.e(tidVal === '__free__' ? '🆓 Свободные агенты (без клуба)' : (ci.name || clubName))}</b> <span class="tag sm" style="background:#ecfdf5;color:#065f46">${__cliCtx.e(r.source === 'transfermarkt_html' ? 'HTML Transfermarkt' : 'Поиск Transfermarkt')}</span><div class="small muted">${__cliCtx.e(r.sourceNote || '')}</div></div>
              <div class="small muted">${[ci.country ? (ci.isNational ? '🏳️ ' : '🌍 ') + ci.country : '', ci.city ? '🏙️ ' + ci.city : '', ci.stadium ? '🏟️ ' + ci.stadium : ''].filter(Boolean).map(__cliCtx.e).join(' · ')}</div>`;
            const coachWrap = m.querySelector('#tm_coach_wrap');
            const coachLbl = m.querySelector('#tm_coach_lbl');
            if (ci.coachName && tidVal !== '__free__') {
              coachWrap.style.display = 'inline-flex';
              coachLbl.textContent = `Гл. тренер: ${ci.coachName}`;
            } else {
              coachWrap.style.display = 'none';
            }
            m.querySelector('#tm_preview').style.display = 'block';
            renderTable();
            status.textContent = `Найдено игроков: ${(r.players || []).length}`;
          } catch (err: any) {
            status.textContent = '';
            const msg = err?.message || 'Не удалось загрузить состав';
            if (/квот|quota|вставьте/i.test(msg)) {
              const det = m.querySelector('#tm_raw_details');
              if (det) det.open = true;
            }
            __cliCtx.toast(msg, true);
          } finally {
            btn.disabled = false;
            btn.textContent = '🔍 Загрузить состав с Transfermarkt';
          }
        };

        m.querySelector('#tm_apply_btn').onclick = async () => {
          if (!parsedData) return;
          const selected = (parsedData.players || []).filter((_: any, i: any) => checkedSet.has(i));
          if (!selected.length) return __cliCtx.toast('Выберите хотя бы одного игрока', true);
          const tidVal = targetSel.value;
          const isFree = tidVal === '__free__';
          const ci = parsedData.clubInfo || {};
          const btn = m.querySelector('#tm_apply_btn');
          btn.disabled = true;
          const r = await __cliCtx.act(() => __cliCtx.api('/admin/transfermarkt/apply', {
            freeAgents: isFree,
            teamId: (!isFree && tidVal !== '__new__') ? tidVal : undefined,
            forceCreate: tidVal === '__new__',
            clubName: clubInp.value.trim() || ci.name,
            comp: m.querySelector('#tm_comp')?.value || 'europe',
            country: ci.country || '',
            city: ci.city || '',
            stadium: ci.stadium || '',
            coachName: (!isFree && m.querySelector('#tm_coach_chk')?.checked) ? (ci.coachName || '') : '',
            applyCoach: !isFree && !!m.querySelector('#tm_coach_chk')?.checked && !!ci.coachName,
            register: !isFree && !!m.querySelector('#tm_reg')?.checked,
            replace: !isFree && !!m.querySelector('#tm_replace')?.checked,
            players: selected
          }), (res: any) => {
            const st = res.stats || {};
            if (res.freeAgents) {
              return `Свободные агенты: добавлено ${st.added || 0}, обновлено ${st.updated || 0}, освобождено из клубов ${st.moved || 0}`;
            }
            return `«${res.team?.name}»: новых ${st.added || 0}, обн. ${st.updated || 0}, переведено ${st.moved || 0}${st.registered ? `, в заявке +${st.registered}` : ''}`;
          });
          if (r) {
            if (r.team && isNatTeam(r.team) && __cliCtx.AC_FILT !== 'all' && __cliCtx.AC_FILT !== 'ai') __cliCtx.AC_FILT = 'national';
            m.remove();
            re();
          } else {
            btn.disabled = false;
          }
        };
      });
    };

    const impTmBtn = __cliCtx.$('#imp_tm');
    if (impTmBtn) impTmBtn.onclick = () => openTransfermarktModal(null);
    ab.querySelectorAll('[data-tm-team]').forEach((b: any) => b.onclick = () => {
      const t = T.find((x: any) => x.id === b.dataset.tmTeam);
      if (t) openTransfermarktModal(t);
    });
  }
  else if (__cliCtx.AT === 'platform_stats') {
    __cliCtx.ensureAnalytics().then((m: any) => {
      if (renderSeq !== __cliCtx.ADMIN_RENDER_SEQ || !ab.isConnected) return;
      return m.renderAdminPlatformStatsTab(ab, {
        api: __cliCtx.api,
        e: __cliCtx.e,
        fmtD: __cliCtx.fmtD,
        toast: __cliCtx.toast,
        teamLogo: __cliCtx.teamLogo,
        isAdmin: () => true,
        onConfigChanged: (cfg: any) => {
          if (__cliCtx.S.st) __cliCtx.S.st.wrappedConfig = cfg;
          __cliCtx.drawChrome();
        },
      });
    }).catch((err: any) => {
      if (renderSeq === __cliCtx.ADMIN_RENDER_SEQ && ab.isConnected) {
        ab.innerHTML = `<div class="panel warn">${__cliCtx.e(err.message)}</div>`;
      }
    });
  }
  else if (__cliCtx.AT === 'participants') {
    const resp = await __cliCtx.api('/admin/participants');
    if (renderSeq !== __cliCtx.ADMIN_RENDER_SEQ || !ab.isConnected) return;
    const sum = resp.summary || {};
    const allParticipants = Array.isArray(resp.participants) ? resp.participants : [];

    const fmtAgoRu = (ts: any) => {
      if (!ts) return 'Ни разу';
      const diff = Math.max(0, Date.now() - Number(ts));
      const mins = Math.floor(diff / 60000);
      if (mins < 1) return 'Только что';
      if (mins < 60) return `${mins} мин. назад`;
      const hrs = Math.floor(mins / 60);
      if (hrs < 24) return `${hrs} ч. назад`;
      const days = Math.floor(hrs / 24);
      if (days === 1) return '1 день назад';
      if (days < 5) return `${days} дн. назад`;
      return `${days} дн. назад`;
    };
    const fmtMskDt = (ts: any) => {
      if (!ts) return '—';
      try {
        return new Date(Number(ts)).toLocaleString('ru-RU', {
          timeZone: 'Europe/Moscow',
          day: '2-digit',
          month: '2-digit',
          hour: '2-digit',
          minute: '2-digit'
        }) + ' МСК';
      } catch {
        return '—';
      }
    };
    const fmtMatchDate = (m: any) => {
      if (!m) return '';
      const d = (sum.timeMode === 'real' ? (m.realDate || m.date) : m.date) || '';
      const t = (sum.timeMode === 'real' ? (m.realTime || m.time) : m.time) || '';
      return `${d ? __cliCtx.fmtD(d) : ''}${t ? ' ' + t : ''}`.trim();
    };
    const statusBadgeHtml = (p: any) => {
      if (p.onlineNow) {
        return '<span class="tag sm" style="background:#dcfce7;color:#15803d;border-color:#86efac;font-weight:700">🟢 Онлайн сейчас</span>';
      }
      if (p.activityStatus === 'active') {
        return `<span class="tag sm" style="background:#ecfdf5;color:#047857;border-color:#a7f3d0;font-weight:700">🟢 Активен · ${__cliCtx.e(fmtAgoRu(p.lastSeenAt || p.lastLineupAt))}</span>`;
      }
      if (p.activityStatus === 'idle') {
        return `<span class="tag sm" style="background:#fef3c7;color:#92400e;border-color:#fcd34d;font-weight:700">🟡 ${__cliCtx.e(fmtAgoRu(p.lastSeenAt))}</span>`;
      }
      return `<span class="tag sm" style="background:#fee2e2;color:#b91c1c;border-color:#fca5a5;font-weight:700">${p.lastSeenAt ? `🔴 Неактивен · ${__cliCtx.e(fmtAgoRu(p.lastSeenAt))}` : '🔴 Не заходил'}</span>`;
    };

    const filterList = () => {
      const qNorm = String(__cliCtx.PART_Q || '').toLowerCase().replace(/ё/g, 'е').trim();
      let list = allParticipants.filter((p: any) => {
        if (__cliCtx.PART_ONLY_CODES && !p.code) return false;
        if (__cliCtx.PART_COMP !== 'all') {
          if (__cliCtx.PART_COMP === '2la') {
            if (!String(p.comp || '').startsWith('2la')) return false;
          } else if (__cliCtx.PART_COMP === '2lb') {
            if (!String(p.comp || '').startsWith('2lb')) return false;
          } else if (__cliCtx.PART_COMP === 'media') {
            if (p.comp !== 'media' && p.comp !== 'media_div2') return false;
          } else if (p.comp !== __cliCtx.PART_COMP) {
            return false;
          }
        }
        if (__cliCtx.PART_STATUS === 'online' && !p.onlineNow) return false;
        if (__cliCtx.PART_STATUS === 'owned' && !p.hasOwner) return false;
        if (__cliCtx.PART_STATUS === 'ai' && p.hasOwner) return false;
        if (__cliCtx.PART_STATUS === 'active' && p.activityStatus !== 'online' && p.activityStatus !== 'active') return false;
        if (__cliCtx.PART_STATUS === 'no_lineup' && !(p.hasOwner && p.nextMatch && !p.nextMatch.submitted)) return false;
        if (__cliCtx.PART_STATUS === 'inactive' && p.activityStatus !== 'inactive' && p.activityStatus !== 'idle') return false;
        if (qNorm) {
          const hay = `${p.name || ''} ${p.ownerName || ''} ${p.telegramUsername || ''} ${p.code || ''} ${p.compName || ''}`.toLowerCase().replace(/ё/g, 'е');
          if (!hay.includes(qNorm)) return false;
        }
        return true;
      });
      if (__cliCtx.PART_SORT === 'recent') {
        list = [...list].sort((a: any, b: any) => (b.onlineNow ? 1 : 0) - (a.onlineNow ? 1 : 0) || (Number(b.lastSeenAt || 0) - Number(a.lastSeenAt || 0)) || a.name.localeCompare(b.name, 'ru'));
      } else if (__cliCtx.PART_SORT === 'stale') {
        list = [...list].sort((a: any, b: any) => (Number(a.lastSeenAt || 0) - Number(b.lastSeenAt || 0)) || a.name.localeCompare(b.name, 'ru'));
      } else if (__cliCtx.PART_SORT === 'lineups') {
        list = [...list].sort((a: any, b: any) => (b.consecutiveSubmittedCount - a.consecutiveSubmittedCount) || (b.submittedUpcomingCount - a.submittedUpcomingCount) || a.name.localeCompare(b.name, 'ru'));
      }
      return list;
    };

    const renderParticipantsRows = (list: any) => {
      if (!list.length) {
        return '<tr><td colspan="6" class="empty">Участники по заданным фильтрам не найдены.</td></tr>';
      }
      return list.map((p: any) => {
        const isExpanded = __cliCtx.PART_EXPANDED.has(p.id);
        const nm = p.nextMatch;
        let nextHtml = '<span class="muted small">Нет предстоящих матчей</span>';
        if (nm) {
          nextHtml = `
            <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap">
              ${nm.submitted
                ? '<span class="tag sm" style="background:#dcfce7;color:#15803d;border-color:#86efac;font-weight:700">✅ Подан</span>'
                : (!p.hasOwner
                  ? '<span class="tag sm" style="background:#eff6ff;color:#1d4ed8;border-color:#bfdbfe;font-weight:700">🤖 Выберет ИИ</span>'
                  : (nm.partial
                    ? '<span class="tag sm" style="background:#fef3c7;color:#92400e;border-color:#fcd34d;font-weight:700">⏳ Частично (1/2)</span>'
                    : '<span class="tag sm" style="background:#fee2e2;color:#b91c1c;border-color:#fca5a5;font-weight:700">⚠️ Не подан</span>'))}
              <span class="small"><b>${__cliCtx.e(nm.label || nm.compName)}</b></span>
            </div>
            <div class="small muted" style="margin-top:2px">${nm.isHome ? 'vs' : '@'} ${__cliCtx.e(nm.opponentName)}${fmtMatchDate(nm) ? ` · ${__cliCtx.e(fmtMatchDate(nm))}` : ''}</div>`;
        }

        let throughHtml = '';
        if (!p.totalScheduled) {
          throughHtml = '<span class="muted small">Календарь пуст</span>';
        } else if (p.consecutiveSubmittedCount > 0) {
          throughHtml = `<div class="small" style="color:#15803d;font-weight:700">До: ${__cliCtx.e(p.submittedThroughLabel || '')}</div>
            <div class="small muted">Подряд: ${p.consecutiveSubmittedCount} из ${p.totalScheduled}${p.submittedUpcomingCount > p.consecutiveSubmittedCount ? ` · всего ${p.submittedUpcomingCount}` : ''}${p.submittedThroughDate ? ` (по ${__cliCtx.e(__cliCtx.fmtD(p.submittedThroughDate))})` : ''}</div>`;
        } else if (!p.hasOwner) {
          throughHtml = `<div class="small" style="color:#1d4ed8;font-weight:600">🤖 Авто-управление ИИ (${p.totalScheduled} игр)</div>
            <div class="small muted">Состав и тактика подбираются ИИ без ТП</div>`;
        } else if (p.submittedUpcomingCount > 0) {
          throughHtml = `<div class="small" style="color:#b45309;font-weight:700">Ближайший не подан</div>
            <div class="small muted">Есть ${p.submittedUpcomingCount} из ${p.totalScheduled} (до: ${__cliCtx.e(p.furthestSubmittedLabel || '')})</div>`;
        } else {
          throughHtml = `<div class="small" style="color:#b91c1c;font-weight:600">Не поданы (0 из ${p.totalScheduled})</div>`;
        }

        const expandRow = isExpanded ? `
          <tr style="background:#f8fafc">
            <td colspan="6" style="padding:10px 14px">
              <div style="font-size:12px;font-weight:700;color:#334155;margin-bottom:6px">📅 Ближайшие матчи клуба «${__cliCtx.e(p.name)}» (подано ${p.submittedUpcomingCount} из ${p.totalScheduled}):</div>
              ${p.upcomingFixtures?.length ? `
                <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(235px,1fr));gap:6px">
                  ${p.upcomingFixtures.map((fx: any) => `
                    <div style="padding:6px 9px;border-radius:7px;background:#fff;border:1px solid ${fx.submitted ? '#86efac' : (fx.partial ? '#fcd34d' : '#fecaca')};display:flex;justify-content:space-between;align-items:center;gap:6px">
                      <div style="min-width:0">
                        <div style="font-size:12px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${__cliCtx.e(fx.compName)}${fx.label ? ` · ${__cliCtx.e(fx.label)}` : ''}</div>
                        <div class="muted" style="font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${fx.isHome ? 'Дома' : 'В гостях'} · ${__cliCtx.e(fx.opponentName)}</div>
                        <div class="muted" style="font-size:10.5px">${__cliCtx.e(fmtMatchDate(fx))}${fx.savedAt ? ` · сохр. ${__cliCtx.e(fmtMskDt(fx.savedAt))}` : ''}</div>
                      </div>
                      <span class="tag sm" style="flex-shrink:0;background:${fx.submitted ? '#dcfce7' : (fx.partial ? '#fef3c7' : '#fee2e2')};color:${fx.submitted ? '#15803d' : (fx.partial ? '#92400e' : '#b91c1c')}">${fx.submitted ? '✅' : (fx.partial ? '1/2' : '❌')}</span>
                    </div>
                  `).join('')}
                </div>
              ` : '<div class="muted small">Нет предстоящих матчей в расписании.</div>'}
            </td>
          </tr>` : '';

        return `
          <tr>
            <td class="l" style="min-width:210px">
              <div class="t-cell" style="align-items:flex-start">
                ${p.logo ? `<img class="t-logo sm" src="${p.logo}" alt="" style="margin-top:2px"/>` : ''}
                <div>
                  <div>
                    <b class="team-clickable" data-open-team-stats="${p.id}" style="cursor:pointer" title="Открыть информацию и статистику клуба">${__cliCtx.e(p.name)}</b>
                    <span class="tag sm" style="margin-left:4px;font-size:10.5px">${__cliCtx.e(p.compName)}</span>
                    <button type="button" class="tag sm" data-part-owner="${p.id}" data-cur-owner="${p.hasOwner ? '1' : '0'}" style="margin-left:4px;font-size:10.5px;cursor:pointer;${p.hasOwner ? 'background:#dcfce7;color:#166534;border-color:#86efac' : 'background:#eff6ff;color:#1d4ed8;border-color:#bfdbfe'}" title="Переключить: с владельцем / ИИ без владельца">${p.hasOwner ? '👤 Владелец' : '🤖 ИИ'}</button>
                  </div>
                  <div class="small muted" style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-top:2px">
                    ${p.ownerName ? `<span>👤 ${__cliCtx.e(p.ownerName)}</span>` : ''}
                    ${p.telegramUsername ? `<span>@${__cliCtx.e(p.telegramUsername)}</span>` : (p.tgLinked ? '<span>TG привязан</span>' : '')}
                    ${p.code ? `<span class="code" data-cp="${__cliCtx.e(p.code)}" style="cursor:pointer;font-size:11px;padding:1px 5px" title="Скопировать код входа">${__cliCtx.e(p.code)}</span>` : '<span style="font-size:11px">без кода</span>'}
                  </div>
                </div>
              </div>
            </td>
            <td class="l" style="min-width:190px">
              <div>${statusBadgeHtml(p)}</div>
              <div class="small muted" style="margin-top:3px">
                Визит: <b>${__cliCtx.e(fmtMskDt(p.lastSeenAt))}</b>
                ${p.lastLoginAt && p.lastLoginAt !== p.lastSeenAt ? `<br>Вход: ${__cliCtx.e(fmtMskDt(p.lastLoginAt))}` : ''}
                ${p.lastPath ? `<br>Страница: <code>${__cliCtx.e(p.lastPath)}</code>` : ''}
              </div>
            </td>
            <td style="white-space:nowrap">
              ${(p.comp === 'europe' || p.comp === 'national' || p.comp === 'national_u21')
                ? `<b>${p.squadCount}</b> <span class="muted small">в заявке</span>`
                : `${p.seasonSubmitted
                    ? `<span class="tag sm" style="background:#dcfce7;color:#15803d;font-weight:700">✅ Подана</span>`
                    : (!p.hasOwner ? `<span class="tag sm" style="background:#eff6ff;color:#1d4ed8;font-weight:700">🤖 Авто ИИ</span>` : `<span class="tag sm" style="background:#f1f5f9;color:#475569">Черновик</span>`)}
                  <div class="small muted" style="margin-top:2px">${p.squadCount}/28 (сост. ${p.rosterCount})</div>`}
            </td>
            <td class="l" style="min-width:205px">${nextHtml}</td>
            <td class="l" style="min-width:210px">
              ${throughHtml}
              ${p.lastLineupAt ? `<div class="small muted">Посл. отправка: ${__cliCtx.e(fmtAgoRu(p.lastLineupAt))}</div>` : ''}
            </td>
            <td style="text-align:right;white-space:nowrap">
              <div class="row" style="gap:4px;justify-content:flex-end;flex-wrap:wrap">
                ${(p.hasOwner || p.ownerName || p.tgLinked || p.activeSessionsCount > 0 || p.lastLoginAt)
                  ? `<button type="button" class="btn sm" data-part-kick="${__cliCtx.e(p.id)}" data-part-kick-team="${__cliCtx.e(p.name)}" data-part-kick-owner="${__cliCtx.e(p.ownerName || '')}" data-part-kick-user="${__cliCtx.e(p.telegramUsername || '')}" data-part-kick-seen="${__cliCtx.e(fmtAgoRu(p.lastSeenAt || p.lastLoginAt))}" style="background:#fee2e2;color:#b91c1c;border:1px solid #fca5a5" title="Убрать пользователя из клуба (сброс сессий, Telegram и кода)">🚫 Убрать</button>`
                  : ''}
                ${p.tgId
                  ? `<button type="button" class="btn sm" data-part-msg="${__cliCtx.e(p.tgId)}" data-part-label="${__cliCtx.e(p.ownerName || '')}" data-part-user="${__cliCtx.e(p.telegramUsername || '')}" data-part-team="${__cliCtx.e(p.name)}" style="background:#0284c7;color:#fff" title="Отправить личное сообщение в Telegram-бот">✉️ В бот</button>`
                  : `<button type="button" class="btn alt sm" data-part-link-tg="${__cliCtx.e(p.id)}" title="Привязать Telegram ID этого участника">+ TG</button>`}
                ${p.totalScheduled ? `<button type="button" class="btn alt sm" data-part-expand="${p.id}">${isExpanded ? 'Скрыть туры' : `По турам (${p.upcomingFixtures?.length || 0})`}</button>` : ''}
                <button type="button" class="btn alt sm" data-part-club="${p.id}" title="Открыть кабинет этого клуба">🏟️ Клуб</button>
              </div>
            </td>
          </tr>
          ${expandRow}`;
      }).join('');
    };

    ab.innerHTML = `
      <div class="panel" style="margin-bottom:12px">
        <div class="row sp" style="gap:10px;flex-wrap:wrap;margin-bottom:12px">
          <div>
            <h3 style="margin:0;font-size:17px">👥 Участники и активность клубов (${__cliCtx.e(sum.season || '')})</h3>
            <div class="small muted">Отслеживание последних заходов, онлайна, сезонной заявки и подачи составов на предстоящие туры.</div>
          </div>
          <div class="row" style="gap:6px;flex-wrap:wrap">
            <button type="button" class="btn sm" id="part_open_rating_btn" style="background:#7c3aed;color:#fff">🏆 Топ активных</button>
            <button type="button" class="btn sm" id="part_open_bot_msg_btn" style="background:#0284c7;color:#fff">✉️ Рассылка в бот</button>
            <button type="button" class="btn alt sm" id="part_refresh_btn">🔄 Обновить</button>
          </div>
        </div>

        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:10px;margin-bottom:14px">
          <div style="background:#f0fdf4;border:1px solid #86efac;border-radius:10px;padding:10px 12px">
            <div style="font-size:20px;font-weight:800;color:#15803d">${sum.onlineClubs || 0} <span style="font-size:12px;font-weight:600">клубов</span></div>
            <div class="small" style="color:#166534;font-weight:600">🟢 Сейчас онлайн</div>
            <div class="muted" style="font-size:11px">Всего на сайте: ${sum.totalSiteOnline || 1}</div>
          </div>
          <div style="background:#f8fafc;border:1px solid #cbd5e1;border-radius:10px;padding:10px 12px">
            <div style="font-size:20px;font-weight:800;color:#0f172a">${sum.active24h || 0}</div>
            <div class="small" style="color:#334155;font-weight:600">✅ Активны за 24 часа</div>
            <div class="muted" style="font-size:11px">С кодом входа: ${sum.withCodesCount || 0}</div>
          </div>
          <div style="background:#eff6ff;border:1px solid #bfdbfe;border-radius:10px;padding:10px 12px">
            <div style="font-size:20px;font-weight:800;color:#1d4ed8">${sum.ownedClubsCount || 0} / ${sum.aiClubsCount || 0}</div>
            <div class="small" style="color:#1e40af;font-weight:600">👤 Владелец / 🤖 ИИ</div>
            <div class="muted" style="font-size:11px">Подано: ${sum.nextMatchSubmitted || 0} · Ждут (владельцы): ${sum.nextMatchMissing || 0}</div>
          </div>
          <div style="background:#fef2f2;border:1px solid #fecaca;border-radius:10px;padding:10px 12px">
            <div style="font-size:20px;font-weight:800;color:#b91c1c">${sum.inactiveCount || 0}</div>
            <div class="small" style="color:#991b1b;font-weight:600">🔴 Давно / не заходили</div>
            <div class="muted" style="font-size:11px">Пауза 1–3 дня: ${sum.idleCount || 0}</div>
          </div>
        </div>

        <div class="row" style="gap:8px;flex-wrap:wrap;align-items:center">
          <input id="part_q" type="search" value="${__cliCtx.e(__cliCtx.PART_Q)}" placeholder="🔍 Поиск клуба, менеджера, @tg или кода..." style="flex:1;min-width:210px">
          <select id="part_comp" style="min-width:165px">
            <option value="all" ${__cliCtx.PART_COMP === 'all' ? 'selected' : ''}>Все лиги (${allParticipants.length})</option>
            <option value="rpl" ${__cliCtx.PART_COMP === 'rpl' ? 'selected' : ''}>РПЛ</option>
            <option value="fnl" ${__cliCtx.PART_COMP === 'fnl' ? 'selected' : ''}>Первая лига (ФНЛ)</option>
            <option value="media" ${__cliCtx.PART_COMP === 'media' ? 'selected' : ''}>Медиалига</option>
            <option value="2la" ${__cliCtx.PART_COMP === '2la' ? 'selected' : ''}>Вторая лига А</option>
            <option value="2lb" ${__cliCtx.PART_COMP === '2lb' ? 'selected' : ''}>Вторая лига Б</option>
            <option value="europe" ${__cliCtx.PART_COMP === 'europe' ? 'selected' : ''}>Европа</option>
          </select>
          <select id="part_status" style="min-width:195px">
            <option value="all" ${__cliCtx.PART_STATUS === 'all' ? 'selected' : ''}>Все клубы и статусы</option>
            <option value="owned" ${__cliCtx.PART_STATUS === 'owned' ? 'selected' : ''}>👤 Только с владельцем (контроль ТП)</option>
            <option value="ai" ${__cliCtx.PART_STATUS === 'ai' ? 'selected' : ''}>🤖 Без владельца (ИИ · без ТП)</option>
            <option value="online" ${__cliCtx.PART_STATUS === 'online' ? 'selected' : ''}>🟢 Только онлайн сейчас</option>
            <option value="active" ${__cliCtx.PART_STATUS === 'active' ? 'selected' : ''}>✅ Активные (за 24 ч)</option>
            <option value="no_lineup" ${__cliCtx.PART_STATUS === 'no_lineup' ? 'selected' : ''}>⚠️ Не подан (у владельцев)</option>
            <option value="inactive" ${__cliCtx.PART_STATUS === 'inactive' ? 'selected' : ''}>🔴 Неактивные / > 24 ч назад</option>
          </select>
          <select id="part_sort" style="min-width:195px">
            <option value="league" ${__cliCtx.PART_SORT === 'league' ? 'selected' : ''}>Сорт: По лиге и названию</option>
            <option value="recent" ${__cliCtx.PART_SORT === 'recent' ? 'selected' : ''}>Сорт: Сначала свежие визиты</option>
            <option value="stale" ${__cliCtx.PART_SORT === 'stale' ? 'selected' : ''}>Сорт: Сначала неактивные</option>
            <option value="lineups" ${__cliCtx.PART_SORT === 'lineups' ? 'selected' : ''}>Сорт: По поданным турам</option>
          </select>
          <label class="small" style="display:inline-flex;align-items:center;gap:5px;cursor:pointer;margin:0">
            <input type="checkbox" id="part_only_codes" ${__cliCtx.PART_ONLY_CODES ? 'checked' : ''} style="width:auto"> Только с кодом входа
          </label>
        </div>
      </div>

      <div class="panel">
        <div class="row sp" style="margin-bottom:8px;flex-wrap:wrap;gap:6px">
          <div class="small muted" id="part_shown_count"></div>
        </div>
        <div class="wrap" style="overflow-x:auto">
          <table style="width:100%;font-size:13px">
            <thead>
              <tr>
                <th class="l">Клуб / Участник</th>
                <th class="l">Последний визит</th>
                <th>Заявка (${__cliCtx.e(sum.season || '')})</th>
                <th class="l">Ближайший матч</th>
                <th class="l">Составы (до какого тура)</th>
                <th></th>
              </tr>
            </thead>
            <tbody id="part_tbody"></tbody>
          </table>
        </div>
      </div>
    `;

    const paintParticipantsTable = () => {
      const filtered = filterList();
      const tbody = __cliCtx.$('#part_tbody');
      const cnt = __cliCtx.$('#part_shown_count');
      if (cnt) cnt.textContent = `Показано участников: ${filtered.length} из ${allParticipants.length}`;
      if (tbody) tbody.innerHTML = renderParticipantsRows(filtered);
      ab.querySelectorAll('#part_tbody [data-cp]').forEach((s: any) => {
        s.onclick = () => { navigator.clipboard?.writeText(s.dataset.cp); __cliCtx.toast('Код скопирован'); };
      });
      ab.querySelectorAll('#part_tbody [data-part-expand]').forEach((b: any) => {
        b.onclick = () => {
          const tid = b.dataset.partExpand;
          if (__cliCtx.PART_EXPANDED.has(tid)) __cliCtx.PART_EXPANDED.delete(tid);
          else __cliCtx.PART_EXPANDED.add(tid);
          paintParticipantsTable();
        };
      });
      ab.querySelectorAll('#part_tbody [data-part-club]').forEach((b: any) => {
        b.onclick = () => {
          __cliCtx.CLUB_TID = b.dataset.partClub;
          location.hash = '#/club';
        };
      });
      ab.querySelectorAll('#part_tbody [data-part-kick]').forEach((b: any) => {
        b.onclick = () => {
          openRemoveClubUserModal({
            teamId: b.dataset.partKick,
            teamName: b.dataset.partKickTeam,
            ownerName: b.dataset.partKickOwner,
            telegramUsername: b.dataset.partKickUser,
            lastSeenText: b.dataset.partKickSeen
          }, () => re());
        };
      });
      ab.querySelectorAll('#part_tbody [data-part-msg]').forEach((b: any) => {
        b.onclick = () => {
          openQuickBotMsgModal({
            tgId: b.dataset.partMsg,
            label: b.dataset.partLabel,
            username: b.dataset.partUser,
            teamName: b.dataset.partTeam
          });
        };
      });
      ab.querySelectorAll('#part_tbody [data-part-link-tg]').forEach((b: any) => {
        b.onclick = () => {
          __cliCtx.BOT_MSG_LINK_TEAM = b.dataset.partLinkTg || '';
          __cliCtx.AT = 'bot_msg';
          re();
        };
      });
      ab.querySelectorAll('#part_tbody [data-part-owner]').forEach((b: any) => {
        b.onclick = async () => {
          const nextOwned = b.dataset.curOwner !== '1';
          b.disabled = true;
          const r = await __cliCtx.act(() => __cliCtx.api('/admin/team-owner', { teamId: b.dataset.partOwner, hasOwner: nextOwned }),
            (res: any) => res.hasOwner ? `«${res.team?.name}»: отмечен владелец (контроль ТП)` : `«${res.team?.name}»: переведён на управление ИИ (без ТП)`);
          if (r) re();
          else b.disabled = false;
        };
      });
    };

    paintParticipantsTable();
    if (__cliCtx.$('#part_open_rating_btn')) __cliCtx.$('#part_open_rating_btn').onclick = () => { __cliCtx.AT = 'users_rating'; re(); };
    if (__cliCtx.$('#part_open_bot_msg_btn')) __cliCtx.$('#part_open_bot_msg_btn').onclick = () => { __cliCtx.AT = 'bot_msg'; re(); };
    if (__cliCtx.$('#part_refresh_btn')) __cliCtx.$('#part_refresh_btn').onclick = re;
    if (__cliCtx.$('#part_q')) __cliCtx.$('#part_q').oninput = (ev: any) => { __cliCtx.PART_Q = ev.target.value || ''; paintParticipantsTable(); };
    if (__cliCtx.$('#part_comp')) __cliCtx.$('#part_comp').onchange = (ev: any) => { __cliCtx.PART_COMP = ev.target.value; paintParticipantsTable(); };
    if (__cliCtx.$('#part_status')) __cliCtx.$('#part_status').onchange = (ev: any) => { __cliCtx.PART_STATUS = ev.target.value; paintParticipantsTable(); };
    if (__cliCtx.$('#part_sort')) __cliCtx.$('#part_sort').onchange = (ev: any) => { __cliCtx.PART_SORT = ev.target.value; paintParticipantsTable(); };
    if (__cliCtx.$('#part_only_codes')) __cliCtx.$('#part_only_codes').onchange = (ev: any) => { __cliCtx.PART_ONLY_CODES = !!ev.target.checked; paintParticipantsTable(); };
  }
  else if (__cliCtx.AT === 'users_rating') {
    const resp = await __cliCtx.api('/admin/users-rating');
    if (renderSeq !== __cliCtx.ADMIN_RENDER_SEQ || !ab.isConnected) return;
    const sum = resp.summary || {};
    const allUsers = Array.isArray(resp.users) ? resp.users : [];
    const topActive = Array.isArray(resp.topActive) ? resp.topActive : [];
    const recentRemovals = Array.isArray(resp.recentRemovals) ? resp.recentRemovals : [];

    const fmtAgoRu = (ts: any) => {
      if (!ts) return 'Ни разу';
      const diff = Math.max(0, Date.now() - Number(ts));
      const mins = Math.floor(diff / 60000);
      if (mins < 1) return 'Только что';
      if (mins < 60) return `${mins} мин. назад`;
      const hrs = Math.floor(mins / 60);
      if (hrs < 24) return `${hrs} ч. назад`;
      const days = Math.floor(hrs / 24);
      return `${days} дн. назад`;
    };
    const fmtMskDt = (ts: any) => {
      if (!ts) return '—';
      try {
        return new Date(Number(ts)).toLocaleString('ru-RU', {
          timeZone: 'Europe/Moscow',
          day: '2-digit',
          month: '2-digit',
          hour: '2-digit',
          minute: '2-digit'
        }) + ' МСК';
      } catch {
        return '—';
      }
    };
    const tierBadgeHtml = (u: any) => {
      if (u.onlineNow) {
        return '<span class="tag sm" style="background:#dcfce7;color:#15803d;border-color:#86efac;font-weight:700">🟢 Онлайн</span>';
      }
      if (u.tier === 'top') {
        return '<span class="tag sm" style="background:#fef3c7;color:#b45309;border-color:#fcd34d;font-weight:700">🔥 Топ-актив</span>';
      }
      if (u.tier === 'active') {
        return '<span class="tag sm" style="background:#ecfdf5;color:#047857;border-color:#a7f3d0;font-weight:700">🟢 Активен</span>';
      }
      if (u.tier === 'low') {
        return '<span class="tag sm" style="background:#ffedd5;color:#c2410c;border-color:#fdba74;font-weight:700">🟡 Слабый</span>';
      }
      return '<span class="tag sm" style="background:#fee2e2;color:#b91c1c;border-color:#fca5a5;font-weight:700">🔴 Неактивен</span>';
    };
    const safeImgUrl = (url: any) => {
      const s = String(url || '').trim();
      if (!s) return '';
      if (/^(https?:\/\/|\/|data:image\/(png|jpeg|jpg|webp|svg\+xml))/i.test(s)) return s;
      return '';
    };

    const filterUsers = () => {
      const qNorm = String(__cliCtx.UR_Q || '').toLowerCase().replace(/ё/g, 'е').trim();
      let list = allUsers.filter((u: any) => {
        if (__cliCtx.UR_FILT === 'clubs' && u.kind !== 'club') return false;
        if (__cliCtx.UR_FILT === 'top' && u.tier !== 'top') return false;
        if (__cliCtx.UR_FILT === 'candidates' && !u.removalCandidate) return false;
        if (__cliCtx.UR_FILT === 'inactive' && u.tier !== 'inactive' && u.tier !== 'low') return false;
        if (__cliCtx.UR_FILT === 'spectators' && u.kind !== 'spectator') return false;
        if (qNorm) {
          const hay = `${u.displayName || ''} ${u.teamName || ''} ${u.telegramUsername || ''} ${u.tgId || ''} ${u.compName || ''}`.toLowerCase().replace(/ё/g, 'е');
          if (!hay.includes(qNorm)) return false;
        }
        return true;
      });
      if (__cliCtx.UR_SORT === 'score_asc') {
        list = [...list].sort((a: any, b: any) => (a.score - b.score) || (Number(a.lastSeenAt || 0) - Number(b.lastSeenAt || 0)));
      } else if (__cliCtx.UR_SORT === 'recent') {
        list = [...list].sort((a: any, b: any) => (b.onlineNow ? 1 : 0) - (a.onlineNow ? 1 : 0) || (Number(b.lastSeenAt || 0) - Number(a.lastSeenAt || 0)) || (b.score - a.score));
      } else if (__cliCtx.UR_SORT === 'lineups') {
        list = [...list].sort((a: any, b: any) => (b.lineupsSubmittedTotal - a.lineupsSubmittedTotal) || (b.score - a.score));
      } else {
        list = [...list].sort((a: any, b: any) => (a.rank - b.rank));
      }
      return list;
    };

    const medalOf = (idx: any) => idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `#${idx + 1}`;

    ab.innerHTML = `
      <div class="panel" style="margin-bottom:12px">
        <div class="row sp" style="gap:10px;flex-wrap:wrap;margin-bottom:12px">
          <div>
            <h3 style="margin:0;font-size:17px">🏆 Рейтинг активности пользователей (${__cliCtx.e(sum.season || '')})</h3>
            <div class="small muted">Оценка строится по реальным действиям: онлайн и визиты, поданные составы, заявка на сезон, трансферы, прогнозы и реклама (с вычетом ТП).</div>
          </div>
          <div class="row" style="gap:6px;flex-wrap:wrap">
            <button type="button" class="btn alt sm" id="ur_open_part_btn">👥 Участники клубов</button>
            <button type="button" class="btn alt sm" id="ur_refresh_btn">🔄 Обновить</button>
          </div>
        </div>

        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin-bottom:14px">
          <div style="background:#f8fafc;border:1px solid #cbd5e1;border-radius:10px;padding:10px 12px">
            <div style="font-size:20px;font-weight:800;color:#0f172a">${sum.totalUsers || 0}</div>
            <div class="small" style="color:#334155;font-weight:600">👤 Всего в рейтинге</div>
            <div class="muted" style="font-size:11px">В клубах: ${sum.clubManagersCount || 0} · Зрители: ${sum.spectatorsCount || 0}</div>
          </div>
          <div style="background:#fffbeb;border:1px solid #fcd34d;border-radius:10px;padding:10px 12px">
            <div style="font-size:20px;font-weight:800;color:#b45309">${sum.topCount || 0}</div>
            <div class="small" style="color:#92400e;font-weight:600">🔥 Топ-актив</div>
            <div class="muted" style="font-size:11px">Онлайн сейчас: ${sum.onlineNowCount || 0}</div>
          </div>
          <div style="background:#f0fdf4;border:1px solid #86efac;border-radius:10px;padding:10px 12px">
            <div style="font-size:20px;font-weight:800;color:#15803d">${sum.activeCount || 0}</div>
            <div class="small" style="color:#166534;font-weight:600">🟢 Активные</div>
            <div class="muted" style="font-size:11px">Слабые (1–3 дн.): ${sum.lowCount || 0}</div>
          </div>
          <div style="background:#fef2f2;border:1px solid #fecaca;border-radius:10px;padding:10px 12px">
            <div style="font-size:20px;font-weight:800;color:#b91c1c">${sum.inactiveCount || 0}</div>
            <div class="small" style="color:#991b1b;font-weight:600">🔴 Неактивные</div>
            <div class="muted" style="font-size:11px">Кандидаты на снятие с клуба: ${sum.removalCandidatesCount || 0}</div>
          </div>
        </div>

        ${topActive.length ? `
          <div style="margin-bottom:14px">
            <div style="font-size:13px;font-weight:800;color:#1e293b;margin-bottom:8px">👑 Топ самых активных пользователей</div>
            <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:8px">
              ${topActive.slice(0, 8).map((u: any, idx: any) => {
                const avatar = safeImgUrl(u.teamLogo) || safeImgUrl(u.photoUrl);
                return `
                  <div style="background:${idx === 0 ? 'linear-gradient(135deg,#fffbeb,#fef3c7)' : '#ffffff'};border:1.5px solid ${idx === 0 ? '#f59e0b' : (idx < 3 ? '#cbd5e1' : '#e2e8f0')};border-radius:10px;padding:10px;display:flex;flex-direction:column;gap:6px">
                    <div class="row sp" style="gap:6px;align-items:flex-start">
                      <div class="row" style="gap:8px;align-items:center;min-width:0;flex:1">
                        <span style="font-size:16px;font-weight:800;flex-shrink:0">${medalOf(idx)}</span>
                        ${avatar ? `<img src="${__cliCtx.e(avatar)}" alt="" style="width:26px;height:26px;border-radius:6px;object-fit:contain;flex-shrink:0">` : ''}
                        <div style="min-width:0">
                          <div style="font-weight:700;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${__cliCtx.e(u.displayName)}</div>
                          <div class="small muted" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${u.teamName ? `${__cliCtx.e(u.teamName)} · ${__cliCtx.e(u.compName)}` : 'Зритель / Прогнозы'}</div>
                        </div>
                      </div>
                      <span class="tag sm" style="background:#0f172a;color:#fff;font-weight:800;flex-shrink:0">${u.score} б.</span>
                    </div>
                    <div class="row sp" style="gap:6px;flex-wrap:wrap;font-size:11px;color:#475569">
                      <span>${u.onlineNow ? '🟢 Онлайн' : `🕒 ${__cliCtx.e(fmtAgoRu(u.lastSeenAt))}`}</span>
                      <span>📋 ${u.lineupsSubmittedTotal} сост. · 🎯 ${u.predictionsCount} прог.</span>
                    </div>
                  </div>`;
              }).join('')}
            </div>
          </div>
        ` : ''}

        <div class="row" style="gap:8px;flex-wrap:wrap;align-items:center">
          <input id="ur_q" type="search" value="${__cliCtx.e(__cliCtx.UR_Q)}" placeholder="🔍 Поиск пользователя, клуба или @username..." style="flex:1;min-width:210px">
          <select id="ur_filt" style="min-width:210px">
            <option value="all" ${__cliCtx.UR_FILT === 'all' ? 'selected' : ''}>Все пользователи (${allUsers.length})</option>
            <option value="clubs" ${__cliCtx.UR_FILT === 'clubs' ? 'selected' : ''}>🏟️ Менеджеры клубов (${sum.clubManagersCount || 0})</option>
            <option value="candidates" ${__cliCtx.UR_FILT === 'candidates' ? 'selected' : ''}>⚠️ Кандидаты на удаление из клуба (${sum.removalCandidatesCount || 0})</option>
            <option value="top" ${__cliCtx.UR_FILT === 'top' ? 'selected' : ''}>🔥 Топ-актив (${sum.topCount || 0})</option>
            <option value="inactive" ${__cliCtx.UR_FILT === 'inactive' ? 'selected' : ''}>🔴 Неактивные и слабые</option>
            <option value="spectators" ${__cliCtx.UR_FILT === 'spectators' ? 'selected' : ''}>🎫 Зрители без клуба (${sum.spectatorsCount || 0})</option>
          </select>
          <select id="ur_sort" style="min-width:205px">
            <option value="score_desc" ${__cliCtx.UR_SORT === 'score_desc' ? 'selected' : ''}>Сорт: Топ активных (баллы ↓)</option>
            <option value="score_asc" ${__cliCtx.UR_SORT === 'score_asc' ? 'selected' : ''}>Сорт: Неактивные (баллы ↑)</option>
            <option value="recent" ${__cliCtx.UR_SORT === 'recent' ? 'selected' : ''}>Сорт: Свежие визиты</option>
            <option value="lineups" ${__cliCtx.UR_SORT === 'lineups' ? 'selected' : ''}>Сорт: По поданным составам</option>
          </select>
        </div>
      </div>

      <div class="panel">
        <div class="row sp" style="margin-bottom:8px;flex-wrap:wrap;gap:6px">
          <div class="small muted" id="ur_shown_count"></div>
        </div>
        <div class="wrap" style="overflow-x:auto">
          <table style="width:100%;font-size:13px">
            <thead>
              <tr>
                <th>#</th>
                <th class="l">Пользователь / Клуб</th>
                <th>Уровень</th>
                <th>Баллы</th>
                <th class="l">Активность в клубе и на сайте</th>
                <th class="l">Последний визит</th>
                <th></th>
              </tr>
            </thead>
            <tbody id="ur_tbody"></tbody>
          </table>
        </div>
      </div>

      ${recentRemovals.length ? `
        <div class="panel" style="margin-top:12px">
          <h4 style="margin:0 0 8px;font-size:14px">🗂️ Последние удаления из клубов (${recentRemovals.length})</h4>
          <div style="display:grid;gap:6px">
            ${recentRemovals.slice(0, 8).map((rm: any) => `
              <div class="row sp" style="padding:6px 10px;border-radius:8px;background:#f8fafc;border:1px solid #e2e8f0;font-size:12px;gap:8px;flex-wrap:wrap">
                <div>
                  <b>${__cliCtx.e(rm.teamName || 'Клуб')}</b> · снят: <b>${__cliCtx.e(rm.ownerName || 'Участник')}</b>
                  ${rm.tgUsername ? ` (<span>@${__cliCtx.e(rm.tgUsername)}</span>)` : ''}
                  ${rm.reason ? ` — <span class="muted">${__cliCtx.e(rm.reason)}</span>` : ''}
                </div>
                <div class="small muted">${__cliCtx.e(fmtMskDt(rm.at))}${rm.rotateCode ? ' · код обновлён' : ''}</div>
              </div>
            `).join('')}
          </div>
        </div>
      ` : ''}
    `;

    const paintUsersTable = () => {
      const list = filterUsers();
      const cntEl = __cliCtx.$('#ur_shown_count');
      const tbody = __cliCtx.$('#ur_tbody');
      if (cntEl) cntEl.textContent = `Показано пользователей: ${list.length} из ${allUsers.length}`;
      if (!tbody) return;
      if (!list.length) {
        tbody.innerHTML = '<tr><td colspan="7" class="empty">По выбранным фильтрам пользователей нет.</td></tr>';
        return;
      }
      tbody.innerHTML = list.map((u: any) => {
        const logoUrl = safeImgUrl(u.teamLogo);
        const photoUrl = safeImgUrl(u.photoUrl);
        const bd = u.breakdown || {};
        return `
          <tr style="${u.removalCandidate ? 'background:#fff5f5' : ''}">
            <td style="font-weight:800;white-space:nowrap">${u.rank <= 3 ? medalOf(u.rank - 1) : `#${u.rank}`}</td>
            <td class="l" style="min-width:210px">
              <div class="row" style="gap:8px;align-items:center">
                ${logoUrl
                  ? `<img src="${__cliCtx.e(logoUrl)}" class="t-logo sm" alt="">`
                  : (photoUrl ? `<img src="${__cliCtx.e(photoUrl)}" style="width:24px;height:24px;border-radius:50%;object-fit:cover" alt="">` : '')}
                <div>
                  <div style="font-weight:700">${__cliCtx.e(u.displayName)}</div>
                  <div class="small muted">
                    ${u.teamName
                      ? `<b class="team-clickable" data-open-team-stats="${__cliCtx.e(u.teamId)}" style="cursor:pointer">${__cliCtx.e(u.teamName)}</b> · ${__cliCtx.e(u.compName)}`
                      : '🎫 Зритель / Прогнозы'}
                    ${u.telegramUsername ? ` · @${__cliCtx.e(u.telegramUsername)}` : ''}
                  </div>
                </div>
              </div>
            </td>
            <td style="white-space:nowrap">
              ${tierBadgeHtml(u)}
              ${u.removalCandidate ? '<div style="font-size:10.5px;color:#b91c1c;font-weight:700;margin-top:2px">⚠️ Кандидат на снятие</div>' : ''}
            </td>
            <td style="white-space:nowrap">
              <span class="tag sm" style="background:#0f172a;color:#fff;font-weight:800;font-size:12px">${u.score} б.</span>
              <div class="small muted" style="font-size:10px;margin-top:2px" title="Свежесть + Визиты + Составы + Клуб + Интерактив - ТП">
                +${bd.recencyPts || 0}/+${bd.visitsPts || 0}/+${bd.lineupsPts || 0}${bd.techPenalty ? `/<span style="color:#dc2626">-${bd.techPenalty}</span>` : ''}
              </div>
            </td>
            <td class="l" style="min-width:220px;font-size:12px">
              <div>
                ${u.kind === 'club'
                  ? `Составы: <b>${u.lineupsSubmittedTotal}</b>${u.totalScheduled ? ` (ближ.: ${u.nextMatchSubmitted ? '✅' : '❌'}, ${u.submittedUpcomingCount}/${u.totalScheduled})` : ''} · Заявка: ${u.seasonSubmitted ? '✅' : '—'}`
                  : 'Без клуба'}
              </div>
              <div class="small muted">
                Визиты: <b>${u.visitsCount}</b> · Трансферы: ${u.transfersCount} · Прогнозы: ${u.predictionsCount} · Реклама: ${u.adsCount}${u.techDefeatsCount ? ` · <span style="color:#dc2626;font-weight:700">ТП: ${u.techDefeatsCount}</span>` : ''}
              </div>
            </td>
            <td class="l" style="white-space:nowrap;font-size:12px">
              <div><b>${__cliCtx.e(fmtAgoRu(u.lastSeenAt))}</b></div>
              <div class="small muted">${__cliCtx.e(fmtMskDt(u.lastSeenAt))}</div>
            </td>
            <td style="text-align:right;white-space:nowrap">
              <div class="row" style="gap:4px;justify-content:flex-end;flex-wrap:wrap">
                ${u.kind === 'club' && u.teamId
                  ? `<button type="button" class="btn sm" data-ur-kick="${__cliCtx.e(u.teamId)}" data-ur-team="${__cliCtx.e(u.teamName)}" data-ur-owner="${__cliCtx.e(u.displayName)}" data-ur-user="${__cliCtx.e(u.telegramUsername || '')}" data-ur-seen="${__cliCtx.e(fmtAgoRu(u.lastSeenAt))}" style="background:#fee2e2;color:#b91c1c;border:1px solid #fca5a5" title="Убрать пользователя из клуба">🚫 Убрать</button>`
                  : ''}
                ${u.tgId
                  ? `<button type="button" class="btn sm" data-ur-msg="${__cliCtx.e(u.tgId)}" data-ur-label="${__cliCtx.e(u.displayName)}" data-ur-user="${__cliCtx.e(u.telegramUsername || '')}" data-ur-team="${__cliCtx.e(u.teamName || '')}" style="background:#0284c7;color:#fff" title="Написать в Telegram-бот">✉️ В бот</button>`
                  : ''}
                ${u.teamId
                  ? `<button type="button" class="btn alt sm" data-ur-club="${__cliCtx.e(u.teamId)}" title="Открыть кабинет клуба">🏟️ Клуб</button>`
                  : ''}
              </div>
            </td>
          </tr>
        `;
      }).join('');

      ab.querySelectorAll('#ur_tbody [data-ur-kick]').forEach((b: any) => {
        b.onclick = () => {
          openRemoveClubUserModal({
            teamId: b.dataset.urKick,
            teamName: b.dataset.urTeam,
            ownerName: b.dataset.urOwner,
            telegramUsername: b.dataset.urUser,
            lastSeenText: b.dataset.urSeen
          }, () => re());
        };
      });
      ab.querySelectorAll('#ur_tbody [data-ur-msg]').forEach((b: any) => {
        b.onclick = () => {
          openQuickBotMsgModal({
            tgId: b.dataset.urMsg,
            label: b.dataset.urLabel,
            username: b.dataset.urUser,
            teamName: b.dataset.urTeam
          });
        };
      });
      ab.querySelectorAll('#ur_tbody [data-ur-club]').forEach((b: any) => {
        b.onclick = () => {
          __cliCtx.CLUB_TID = b.dataset.urClub;
          location.hash = '#/club';
        };
      });
    };

    paintUsersTable();
    if (__cliCtx.$('#ur_open_part_btn')) __cliCtx.$('#ur_open_part_btn').onclick = () => { __cliCtx.AT = 'participants'; re(); };
    if (__cliCtx.$('#ur_refresh_btn')) __cliCtx.$('#ur_refresh_btn').onclick = re;
    if (__cliCtx.$('#ur_q')) __cliCtx.$('#ur_q').oninput = (ev: any) => { __cliCtx.UR_Q = ev.target.value || ''; paintUsersTable(); };
    if (__cliCtx.$('#ur_filt')) __cliCtx.$('#ur_filt').onchange = (ev: any) => { __cliCtx.UR_FILT = ev.target.value; paintUsersTable(); };
    if (__cliCtx.$('#ur_sort')) __cliCtx.$('#ur_sort').onchange = (ev: any) => { __cliCtx.UR_SORT = ev.target.value; paintUsersTable(); };
  }
  else if (__cliCtx.AT === 'bot_msg') {
    const data = await __cliCtx.api('/admin/telegram/recipients');
    if (renderSeq !== __cliCtx.ADMIN_RENDER_SEQ || !ab.isConnected) return;
    const recipients = Array.isArray(data.recipients) ? data.recipients : [];
    const clubsWithoutTg = Array.isArray(data.clubsWithoutTg) ? data.clubsWithoutTg : [];
    const history = Array.isArray(data.history) ? data.history : [];
    const validIds = new Set(recipients.map((r: any) => r.tgId));
    for (const id of [...__cliCtx.BOT_MSG_SEL]) {
      if (!validIds.has(id)) __cliCtx.BOT_MSG_SEL.delete(id);
    }
    const clubRecipients = recipients.filter((r: any) => Boolean(r.teamId));

    const fmtMskFull = (ts: any) => {
      if (!ts) return '—';
      try {
        return new Date(Number(ts)).toLocaleString('ru-RU', {
          timeZone: 'Europe/Moscow',
          day: '2-digit',
          month: '2-digit',
          year: '2-digit',
          hour: '2-digit',
          minute: '2-digit'
        }) + ' МСК';
      } catch {
        return '—';
      }
    };

    const getFilteredRecipients = () => {
      const qNorm = String(__cliCtx.BOT_MSG_Q || '').toLowerCase().replace(/ё/g, 'е').trim();
      if (!qNorm) return recipients;
      return recipients.filter((r: any) => {
        const hay = `${r.displayName || ''} ${r.teamName || ''} ${r.compName || ''} ${r.username || ''} ${r.tgId || ''}`.toLowerCase().replace(/ё/g, 'е');
        return hay.includes(qNorm);
      });
    };

    const getTargetCount = () => {
      if (__cliCtx.BOT_MSG_MODE === 'all') return recipients.length;
      if (__cliCtx.BOT_MSG_MODE === 'clubs') return clubRecipients.length;
      if (__cliCtx.BOT_MSG_MODE === 'custom_id') return String(__cliCtx.BOT_MSG_CUSTOM_ID || '').trim() ? 1 : 0;
      return __cliCtx.BOT_MSG_SEL.size;
    };

    const allTeamOpts = [
      ...(clubsWithoutTg.length ? [`<optgroup label="Клубы без привязанного Telegram">${clubsWithoutTg.map((c: any) => `<option value="${__cliCtx.e(c.id)}" ${__cliCtx.BOT_MSG_LINK_TEAM === c.id ? 'selected' : ''}>${__cliCtx.e(c.name)} (${__cliCtx.e(c.compName)})</option>`).join('')}</optgroup>`] : []),
      `<optgroup label="Все клубы">${T.slice().sort((a: any, b: any) => a.name.localeCompare(b.name, 'ru')).map((t: any) => `<option value="${__cliCtx.e(t.id)}" ${__cliCtx.BOT_MSG_LINK_TEAM === t.id ? 'selected' : ''}>${__cliCtx.e(t.name)}</option>`).join('')}</optgroup>`
    ].join('');

    const renderLastResHtml = () => {
      if (!__cliCtx.BOT_MSG_LAST_RES) return '';
      const r = __cliCtx.BOT_MSG_LAST_RES;
      const items = Array.isArray(r.results) ? r.results : [];
      return `
        <div style="margin-top:12px;padding:10px 12px;border-radius:8px;border:1px solid ${r.failedCount ? '#fde68a' : '#86efac'};background:${r.failedCount ? '#fffbeb' : '#f0fdf4'}">
          <div style="font-weight:700;font-size:13px;margin-bottom:6px">
            Результат отправки: доставлено <b>${r.sentCount || 0}</b> из <b>${r.totalTargets || 0}</b>${r.failedCount ? `, ошибок: <span style="color:#b91c1c">${r.failedCount}</span>` : ' ✅'}
          </div>
          <div style="max-height:150px;overflow-y:auto;display:flex;flex-direction:column;gap:4px">
            ${items.map((it: any) => `
              <div class="small" style="display:flex;justify-content:space-between;gap:8px;padding:3px 6px;background:#fff;border-radius:5px;border:1px solid #e2e8f0">
                <span>${it.ok ? '✅' : '❌'} <b>${__cliCtx.e(it.label || it.tgId)}</b></span>
                <span class="muted">${it.ok ? 'Доставлено' : __cliCtx.e(it.error || 'Ошибка')}</span>
              </div>
            `).join('')}
          </div>
        </div>
      `;
    };

    ab.innerHTML = `
      <div class="panel" style="margin-bottom:12px">
        <div class="row sp" style="gap:10px;flex-wrap:wrap">
          <div>
            <h3 style="margin:0;font-size:17px">✉️ Сообщения пользователям в Telegram-бот</h3>
            <div class="small muted">Отправляйте сообщения всем участникам сразу, владельцам клубов, выбранным пользователям или по конкретному Telegram ID.</div>
          </div>
          <div class="row" style="gap:6px;flex-wrap:wrap">
            <button type="button" class="btn alt sm" id="bm_sync_btn" title="Загрузить пользователей, которые писали /start боту">🔄 Подтянуть из бота</button>
            <button type="button" class="btn alt sm" id="bm_refresh_btn">🔄 Обновить</button>
          </div>
        </div>
        <div class="row" style="gap:8px;margin-top:10px;flex-wrap:wrap;align-items:center">
          ${data.hasBotToken
            ? `<span class="tag sm" style="background:#dcfce7;color:#15803d;border-color:#86efac;font-weight:700">✅ Бот подключён</span>`
            : `<span class="tag sm" style="background:#fee2e2;color:#b91c1c;border-color:#fca5a5;font-weight:700">⚠️ Токен бота не задан (вкладка «Настройки»)</span>`}
          <span class="tag sm">👥 Всего контактов: <b>${recipients.length}</b></span>
          <span class="tag sm">🏟️ Привязано клубов: <b>${clubRecipients.length}</b></span>
          ${data.defaultChannel ? `<span class="tag sm">📢 Канал: <code>${__cliCtx.e(data.defaultChannel)}</code></span>` : ''}
        </div>
      </div>

      <div id="bm_bindings_box"></div>

      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(340px,1fr));gap:12px;margin-bottom:12px;align-items:start">
        <div class="panel">
          <h3 style="margin:0 0 10px;font-size:16px">📨 Написать сообщение</h3>
          <div class="small muted" style="margin-bottom:6px">Кому отправить:</div>
          <div class="row" style="gap:6px;flex-wrap:wrap;margin-bottom:10px" id="bm_mode_tabs">
            <button type="button" class="btn sm ${__cliCtx.BOT_MSG_MODE === 'all' ? '' : 'alt'}" data-bm-mode="all">📢 Всем (${recipients.length})</button>
            <button type="button" class="btn sm ${__cliCtx.BOT_MSG_MODE === 'clubs' ? '' : 'alt'}" data-bm-mode="clubs">🏟️ Клубам (${clubRecipients.length})</button>
            <button type="button" class="btn sm ${__cliCtx.BOT_MSG_MODE === 'selected' ? '' : 'alt'}" data-bm-mode="selected">🎯 Выбранным (<span id="bm_sel_badge">${__cliCtx.BOT_MSG_SEL.size}</span>)</button>
            <button type="button" class="btn sm ${__cliCtx.BOT_MSG_MODE === 'custom_id' ? '' : 'alt'}" data-bm-mode="custom_id">🆔 По Telegram ID</button>
          </div>

          <div id="bm_custom_wrap" style="margin-bottom:10px;display:${__cliCtx.BOT_MSG_MODE === 'custom_id' ? 'block' : 'none'}">
            <label class="small muted" style="display:block;margin-bottom:4px">Числовой Telegram ID пользователя (или @username канала)</label>
            <input id="bm_custom_id" value="${__cliCtx.e(__cliCtx.BOT_MSG_CUSTOM_ID)}" placeholder="Например: 123456789 или @mychannel" style="width:100%">
          </div>

          <div id="bm_sel_summary" class="small" style="margin-bottom:10px;padding:7px 10px;border-radius:6px;background:#f8fafc;border:1px solid #e2e8f0;display:${__cliCtx.BOT_MSG_MODE === 'selected' ? 'flex' : 'none'};justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
            <span id="bm_sel_summary_txt"></span>
            <button type="button" class="btn alt sm" id="bm_clear_sel_btn">Очистить</button>
          </div>

          <div class="row" style="gap:6px;flex-wrap:wrap;margin-bottom:8px">
            <span class="small muted" style="align-self:center">Шаблон:</span>
            <button type="button" class="btn alt sm" data-bm-tpl="welcome">📘 Новичку</button>
            <button type="button" class="btn alt sm" data-bm-tpl="lineup">⏰ О составе</button>
            <button type="button" class="btn alt sm" data-bm-tpl="news">📢 Важная новость</button>
            <button type="button" class="btn alt sm" data-bm-tpl="round">⚽ Старт тура</button>
          </div>

          <div class="row sp" style="gap:8px;margin-bottom:6px;flex-wrap:wrap">
            <div class="row" style="gap:10px;align-items:center">
              <label class="small" style="display:inline-flex;align-items:center;gap:4px;cursor:pointer;margin:0">
                <input type="radio" name="bm_parse" value="HTML" ${__cliCtx.BOT_MSG_PARSE === 'HTML' ? 'checked' : ''} style="width:auto"> HTML
              </label>
              <label class="small" style="display:inline-flex;align-items:center;gap:4px;cursor:pointer;margin:0">
                <input type="radio" name="bm_parse" value="plain" ${__cliCtx.BOT_MSG_PARSE === 'plain' ? 'checked' : ''} style="width:auto"> Обычный текст
              </label>
            </div>
            <span class="small muted">Поддержка: &lt;b&gt;, &lt;i&gt;, &lt;code&gt;</span>
          </div>

          <textarea id="bm_text" rows="7" maxlength="8000" placeholder="Введите текст сообщения для пользователей..." style="width:100%;font-size:14px;line-height:1.45">${__cliCtx.e(__cliCtx.BOT_MSG_TEXT)}</textarea>

          <div class="row sp" style="margin-top:10px;gap:8px;flex-wrap:wrap">
            <span class="small muted" id="bm_char_cnt">${__cliCtx.BOT_MSG_TEXT.length} / 8000</span>
            <button type="button" class="btn" id="bm_send_btn" style="background:#0284c7;color:#fff;font-weight:700" ${!data.hasBotToken ? 'disabled' : ''}>
              📨 Отправить (<span id="bm_target_cnt">${getTargetCount()}</span>)
            </button>
          </div>
          <div id="bm_last_res_wrap">${renderLastResHtml()}</div>
        </div>

        <div class="panel">
          <div class="row sp" style="margin-bottom:8px;gap:8px;flex-wrap:wrap">
            <h3 style="margin:0;font-size:16px">👥 Получатели в боте</h3>
            <div class="row" style="gap:4px;flex-wrap:wrap">
              <button type="button" class="btn alt sm" id="bm_sel_vis_btn">Выбрать всех</button>
              <button type="button" class="btn alt sm" id="bm_sel_clubs_btn">Только клубы</button>
            </div>
          </div>
          <input id="bm_q" type="search" value="${__cliCtx.e(__cliCtx.BOT_MSG_Q)}" placeholder="🔍 Поиск по имени, клубу, @username или Telegram ID..." style="width:100%;margin-bottom:8px">
          <div id="bm_rec_list" style="max-height:390px;overflow-y:auto;display:flex;flex-direction:column;gap:6px"></div>

          <details style="margin-top:12px;border-top:1px solid #e2e8f0;padding-top:10px" ${__cliCtx.BOT_MSG_LINK_TEAM ? 'open' : ''}>
            <summary style="cursor:pointer;font-weight:700;font-size:13px;color:#0f172a">➕ Добавить или привязать Telegram ID к клубу</summary>
            <div class="small muted" style="margin:6px 0 8px">
              Если пользователь ещё не открывал Mini App в Telegram, укажите его числовой Telegram ID вручную (узнать можно через @userinfobot), и он сразу появится в списке рассылки.
            </div>
            <div style="display:grid;gap:8px">
              <input id="bm_link_tgid" placeholder="Telegram ID (только цифры, например 512345678)">
              <input id="bm_link_name" placeholder="Имя или @username (необязательно)">
              <select id="bm_link_team">
                <option value="">— Без привязки к клубу (просто пользователь) —</option>
                ${allTeamOpts}
              </select>
              <button type="button" class="btn alt sm" id="bm_link_save_btn">💾 Сохранить контакт</button>
            </div>
          </details>
        </div>
      </div>

      <div class="panel">
        <h3 style="margin:0 0 10px;font-size:16px">📜 История отправок (${history.length})</h3>
        ${history.length ? `
          <div class="wrap" style="overflow-x:auto">
            <table style="width:100%;font-size:13px">
              <thead>
                <tr>
                  <th class="l">Время</th>
                  <th class="l">Получатели</th>
                  <th>Доставка</th>
                  <th class="l">Текст</th>
                </tr>
              </thead>
              <tbody>
                ${history.map((h: any) => `
                  <tr>
                    <td class="l" style="white-space:nowrap">${__cliCtx.e(fmtMskFull(h.at))}</td>
                    <td class="l"><b>${__cliCtx.e(h.targetSummary || '')}</b></td>
                    <td style="white-space:nowrap">
                      <span class="tag sm" style="background:${h.failedCount ? '#fef3c7' : '#dcfce7'};color:${h.failedCount ? '#92400e' : '#15803d'};font-weight:700">
                        ✅ ${Number(h.sentCount || 0)} / ${Number(h.targetCount || 0)}
                      </span>
                      ${h.failedCount ? `<span class="small" style="color:#b91c1c;margin-left:4px">(${Number(h.failedCount)} ош.)</span>` : ''}
                    </td>
                    <td class="l" style="max-width:440px">
                      <div class="small" style="white-space:pre-wrap;word-break:break-word;max-height:66px;overflow:hidden">${__cliCtx.e(h.text || '')}</div>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        ` : `<div class="small muted">История рассылок через сайт пока пуста.</div>`}
      </div>
    `;

    const paintComposerCounters = () => {
      const cnt = getTargetCount();
      if (__cliCtx.$('#bm_sel_badge')) __cliCtx.$('#bm_sel_badge').textContent = String(__cliCtx.BOT_MSG_SEL.size);
      if (__cliCtx.$('#bm_target_cnt')) __cliCtx.$('#bm_target_cnt').textContent = String(cnt);
      if (__cliCtx.$('#bm_custom_wrap')) __cliCtx.$('#bm_custom_wrap').style.display = __cliCtx.BOT_MSG_MODE === 'custom_id' ? 'block' : 'none';
      if (__cliCtx.$('#bm_sel_summary')) {
        __cliCtx.$('#bm_sel_summary').style.display = __cliCtx.BOT_MSG_MODE === 'selected' ? 'flex' : 'none';
        const names = recipients.filter((r: any) => __cliCtx.BOT_MSG_SEL.has(r.tgId)).slice(0, 3).map((r: any) => r.teamName ? `${r.displayName} (${r.teamName})` : r.displayName);
        const extra = __cliCtx.BOT_MSG_SEL.size > 3 ? ` и ещё ${__cliCtx.BOT_MSG_SEL.size - 3}` : '';
        if (__cliCtx.$('#bm_sel_summary_txt')) {
          __cliCtx.$('#bm_sel_summary_txt').innerHTML = __cliCtx.BOT_MSG_SEL.size
            ? `Выбрано: <b>${__cliCtx.BOT_MSG_SEL.size}</b> (${__cliCtx.e(names.join(', '))}${__cliCtx.e(extra)})`
            : 'Отметьте галочками нужных участников справа или нажмите «Только ему».';
        }
      }
      ab.querySelectorAll('#bm_mode_tabs [data-bm-mode]').forEach((btn: any) => {
        const active = btn.dataset.bmMode === __cliCtx.BOT_MSG_MODE;
        btn.className = `btn sm ${active ? '' : 'alt'}`;
      });
    };

    const paintRecipientsList = () => {
      const box = __cliCtx.$('#bm_rec_list');
      if (!box) return;
      const list = getFilteredRecipients();
      if (!list.length) {
        box.innerHTML = recipients.length
          ? `<div class="small muted" style="padding:14px;text-align:center">Никого не найдено по запросу «${__cliCtx.e(__cliCtx.BOT_MSG_Q)}».</div>`
          : `<div class="small muted" style="padding:14px;background:#f8fafc;border-radius:8px;border:1px dashed #cbd5e1;line-height:1.5">
              Пока нет пользователей бота в базе.<br>
              • Пользователи добавляются автоматически при входе через Telegram Mini App,<br>
              • Нажмите <b>«🔄 Подтянуть из бота»</b> сверху, если участники уже нажимали <code>/start</code>,<br>
              • Или добавьте нужный Telegram ID вручную в блоке ниже.
            </div>`;
        return;
      }
      box.innerHTML = list.map((r: any) => {
        const checked = __cliCtx.BOT_MSG_SEL.has(r.tgId);
        return `
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:7px 9px;border:1px solid ${checked ? '#38bdf8' : '#e2e8f0'};background:${checked ? '#f0f9ff' : '#fff'};border-radius:8px">
            <label style="display:flex;align-items:center;gap:8px;cursor:pointer;flex:1;min-width:0;margin:0">
              <input type="checkbox" data-bm-chk="${__cliCtx.e(r.tgId)}" ${checked ? 'checked' : ''} style="width:auto;flex-shrink:0">
              ${r.teamLogo ? `<img class="t-logo sm" src="${r.teamLogo}" alt="" style="flex-shrink:0">` : ''}
              <div style="min-width:0;flex:1">
                <div style="font-weight:700;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">
                  ${__cliCtx.e(r.displayName)}
                  ${r.teamName ? `<span class="tag sm" style="margin-left:4px;font-size:10.5px">${__cliCtx.e(r.teamName)}</span>` : ''}
                  ${r.blockedBot ? `<span class="tag sm" style="background:#fee2e2;color:#b91c1c;margin-left:4px;font-size:10px">Бот заблокирован</span>` : ''}
                </div>
                <div class="small muted" style="font-size:11px">
                  ${r.username ? `@${__cliCtx.e(r.username)} · ` : ''}ID ${__cliCtx.e(r.tgId)}${r.compName ? ` · ${__cliCtx.e(r.compName)}` : ''}
                </div>
              </div>
            </label>
            <button type="button" class="btn alt sm" data-bm-only="${__cliCtx.e(r.tgId)}" title="Выбрать только этого пользователя" style="flex-shrink:0">✉️ Только ему</button>
          </div>
        `;
      }).join('');

      box.querySelectorAll('[data-bm-chk]').forEach((chk: any) => {
        chk.onchange = () => {
          const id = chk.dataset.bmChk;
          if (chk.checked) __cliCtx.BOT_MSG_SEL.add(id);
          else __cliCtx.BOT_MSG_SEL.delete(id);
          if (__cliCtx.BOT_MSG_SEL.size > 0 && __cliCtx.BOT_MSG_MODE !== 'selected') __cliCtx.BOT_MSG_MODE = 'selected';
          paintComposerCounters();
          paintRecipientsList();
        };
      });
      box.querySelectorAll('[data-bm-only]').forEach((btn: any) => {
        btn.onclick = () => {
          const id = btn.dataset.bmOnly;
          __cliCtx.BOT_MSG_SEL.clear();
          __cliCtx.BOT_MSG_SEL.add(id);
          __cliCtx.BOT_MSG_MODE = 'selected';
          paintComposerCounters();
          paintRecipientsList();
          const ta = __cliCtx.$('#bm_text');
          if (ta) ta.focus();
        };
      });
    };

    paintComposerCounters();
    paintRecipientsList();

    ab.querySelectorAll('#bm_mode_tabs [data-bm-mode]').forEach((btn: any) => {
      btn.onclick = () => {
        __cliCtx.BOT_MSG_MODE = btn.dataset.bmMode;
        paintComposerCounters();
      };
    });
    if (__cliCtx.$('#bm_custom_id')) __cliCtx.$('#bm_custom_id').oninput = (ev: any) => {
      __cliCtx.BOT_MSG_CUSTOM_ID = ev.target.value || '';
      paintComposerCounters();
    };
    if (__cliCtx.$('#bm_clear_sel_btn')) __cliCtx.$('#bm_clear_sel_btn').onclick = () => {
      __cliCtx.BOT_MSG_SEL.clear();
      paintComposerCounters();
      paintRecipientsList();
    };
    if (__cliCtx.$('#bm_sel_vis_btn')) __cliCtx.$('#bm_sel_vis_btn').onclick = () => {
      for (const r of getFilteredRecipients()) __cliCtx.BOT_MSG_SEL.add(r.tgId);
      __cliCtx.BOT_MSG_MODE = 'selected';
      paintComposerCounters();
      paintRecipientsList();
    };
    if (__cliCtx.$('#bm_sel_clubs_btn')) __cliCtx.$('#bm_sel_clubs_btn').onclick = () => {
      __cliCtx.BOT_MSG_SEL.clear();
      for (const r of getFilteredRecipients()) {
        if (r.teamId) __cliCtx.BOT_MSG_SEL.add(r.tgId);
      }
      __cliCtx.BOT_MSG_MODE = 'selected';
      paintComposerCounters();
      paintRecipientsList();
    };
    if (__cliCtx.$('#bm_q')) __cliCtx.$('#bm_q').oninput = (ev: any) => {
      __cliCtx.BOT_MSG_Q = ev.target.value || '';
      paintRecipientsList();
    };
    ab.querySelectorAll('input[name="bm_parse"]').forEach((radio: any) => {
      radio.onchange = () => { __cliCtx.BOT_MSG_PARSE = radio.value === 'plain' ? 'plain' : 'HTML'; };
    });
    if (__cliCtx.$('#bm_text')) __cliCtx.$('#bm_text').oninput = (ev: any) => {
      __cliCtx.BOT_MSG_TEXT = ev.target.value || '';
      if (__cliCtx.$('#bm_char_cnt')) __cliCtx.$('#bm_char_cnt').textContent = `${__cliCtx.BOT_MSG_TEXT.length} / 8000`;
    };
    ab.querySelectorAll('[data-bm-tpl]').forEach((btn: any) => {
      btn.onclick = () => {
        const t = btn.dataset.bmTpl;
        const tplMap: Record<string, any> = {
          welcome: '👋 <b>Добро пожаловать в VRPL!</b>\n\n<b>1. Можно играть сразу (без кода):</b>\n• Делайте прогнозы в «Прогноз на тур» за VLF Coins и очки\n• Голосуйте в «Симпатиях» и смотрите LIVE-трансляции и «Матч ТВ»\n• Профиль подтягивается из Telegram автоматически\n\n<b>2. Если вы получили код клуба (XXXX-XXXX):</b>\n• Введите код во вкладке «Войти» → откроется «Мой клуб»\n• ✈️ Логистика выезда закрывается <b>за 60 минут</b> до начала гостевого матча (МСК)\n• ⚽ Состав и тактика закрываются <b>за 10 минут</b> до старта (обязательно 11 игроков и вратарь, иначе ТП 0:3)\n\n📘 Подробная памятка всегда открыта в приложении во вкладке <b>«Новичкам»</b>!',
          lineup: '⏰ <b>Напоминание о составе!</b>\nНе забудьте подать состав и тактику своего клуба на ближайший матч на сайте лиги.',
          news: '📢 <b>Важное объявление администрации</b>\n',
          round: '⚽ <b>Новый тур уже открыт!</b>\nПроверьте расписание матчей и подготовьте команду к игре.'
        };
        const txt = tplMap[t] || '';
        const ta = __cliCtx.$('#bm_text');
        if (ta) {
          ta.value = txt;
          __cliCtx.BOT_MSG_TEXT = txt;
          if (__cliCtx.$('#bm_char_cnt')) __cliCtx.$('#bm_char_cnt').textContent = `${__cliCtx.BOT_MSG_TEXT.length} / 8000`;
          ta.focus();
        }
      };
    });

    const bmBindingsBox = __cliCtx.$('#bm_bindings_box');
    if (bmBindingsBox) {
      mountTelegramBindingsWidget({
        container: bmBindingsBox,
        api: __cliCtx.api,
        toast: __cliCtx.toast,
        esc: __cliCtx.e,
        defaultScope: 'personal_bot',
        stateKey: 'admin_bot_msg_bindings',
      });
    }

    if (__cliCtx.$('#bm_refresh_btn')) __cliCtx.$('#bm_refresh_btn').onclick = re;
    if (__cliCtx.$('#bm_sync_btn')) __cliCtx.$('#bm_sync_btn').onclick = async (ev: any) => {
      const btn = ev.currentTarget;
      btn.disabled = true;
      const prev = btn.textContent;
      btn.textContent = 'Синхронизация...';
      try {
        const res = await __cliCtx.api('/admin/telegram/sync-bot-users', {});
        __cliCtx.toast(`Проверено обновлений: ${res.updatesChecked}, найдено: ${res.usersFound} (+${res.added} новых)`);
        re();
      } catch (err: any) {
        __cliCtx.toast(err.message || 'Не удалось подтянуть пользователей', true);
        btn.disabled = false;
        btn.textContent = prev;
      }
    };
    if (__cliCtx.$('#bm_link_save_btn')) __cliCtx.$('#bm_link_save_btn').onclick = async () => {
      const tgId = String(__cliCtx.$('#bm_link_tgid')?.value || '').trim();
      const displayName = String(__cliCtx.$('#bm_link_name')?.value || '').trim();
      const teamId = String(__cliCtx.$('#bm_link_team')?.value || '').trim();
      const isUserOnly = displayName.startsWith('@');
      const r = await __cliCtx.act(() => __cliCtx.api('/admin/telegram/link-club', {
        tgId,
        teamId,
        username: isUserOnly ? displayName : '',
        displayName: isUserOnly ? '' : displayName
      }), 'Контакт сохранён');
      if (r) {
        __cliCtx.BOT_MSG_LINK_TEAM = '';
        re();
      }
    };

    const executeSend = async () => {
      const btn = __cliCtx.$('#bm_send_btn');
      const text = String(__cliCtx.$('#bm_text')?.value || '').trim();
      if (!text) return __cliCtx.toast('Введите текст сообщения', true);
      const payload = {
        mode: __cliCtx.BOT_MSG_MODE,
        parseMode: __cliCtx.BOT_MSG_PARSE,
        text,
        customChatId: __cliCtx.BOT_MSG_MODE === 'custom_id' ? String(__cliCtx.$('#bm_custom_id')?.value || '').trim() : '',
        recipientIds: __cliCtx.BOT_MSG_MODE === 'selected' ? [...__cliCtx.BOT_MSG_SEL] : []
      };
      if (btn) {
        btn.disabled = true;
        btn.textContent = 'Отправка...';
      }
      try {
        const res = await __cliCtx.api('/admin/telegram/send-direct', payload);
        __cliCtx.BOT_MSG_LAST_RES = res;
        if (res.sentCount > 0 && res.failedCount === 0) {
          __cliCtx.toast(`Доставлено сообщений: ${res.sentCount}`);
          __cliCtx.BOT_MSG_TEXT = '';
        } else if (res.sentCount > 0) {
          __cliCtx.toast(`Отправлено: ${res.sentCount}, ошибок: ${res.failedCount}`, true);
        } else {
          __cliCtx.toast('Не удалось доставить ни одного сообщения', true);
        }
        re();
      } catch (err: any) {
        __cliCtx.toast(err.message || 'Ошибка отправки', true);
        if (btn) {
          btn.disabled = false;
          btn.innerHTML = `📨 Отправить (<span id="bm_target_cnt">${getTargetCount()}</span>)`;
        }
      }
    };

    if (__cliCtx.$('#bm_send_btn')) __cliCtx.$('#bm_send_btn').onclick = () => {
      const text = String(__cliCtx.$('#bm_text')?.value || '').trim();
      if (!text) return __cliCtx.toast('Введите текст сообщения', true);
      const targetCnt = getTargetCount();
      if (!targetCnt) return __cliCtx.toast('Выберите хотя бы одного получателя', true);
      if (targetCnt > 1) {
        __cliCtx.confirmModal({
          title: 'Подтверждение рассылки в бот',
          msg: `Отправить это сообщение в Telegram-бот сразу ${targetCnt} получателям?`,
          okText: `Да, отправить (${targetCnt})`,
          okStyle: 'background:#0284c7;color:#fff;font-weight:700',
          onOk: executeSend
        });
      } else {
        executeSend();
      }
    };
  }
  else if (__cliCtx.AT === 'stadiums') {
    await __cliCtx.ensureStadiums().then((m: any) => m.renderAdminStadiumsTab(ab, ov, re));
  }
  else if (__cliCtx.AT === 'channels') {
    await __cliCtx.ensureChannels().then((m: any) => m.renderAdminChannelsTab(ab, ov, re));
  }
  else if (__cliCtx.AT === 'tv') {
    await __cliCtx.ensureMatchTv().then((m: any) => m.renderAdminTvTab(ab, ov, re));
  }
}
