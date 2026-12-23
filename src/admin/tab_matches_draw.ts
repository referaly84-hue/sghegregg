import type { AdminTabRuntime } from './admin_shared.ts';

export async function renderAdminMatchesDrawTab(rt: AdminTabRuntime): Promise<void> {
  const { __cliCtx, ov, T, ab, re, renderSeq, isAlive } = rt;
  if (__cliCtx.AT === 'matches') {
    const all = await __cliCtx.api(`/fixtures?comp=${__cliCtx.AF.comp}&compact=1`);
    if (renderSeq !== __cliCtx.ADMIN_RENDER_SEQ || !ab.isConnected) return;
    const labels = [...new Set(all.map((f: any) => f.label))];
    if (!__cliCtx.AF.round || !labels.includes(__cliCtx.AF.round)) __cliCtx.AF.round = (all.find((f: any) => f.status !== 'done') || all[all.length - 1] || {}).label || '';
    const rawAdminList = all.filter((f: any) => f.label === __cliCtx.AF.round);
    const list = __cliCtx.TIME_MODE === 'real' ? __cliCtx.sortFixturesByActiveTime(rawAdminList) : rawAdminList;
    const curSeason = ov.settings.season || __cliCtx.S.st?.season || '2026/27';
    const [y1, y2] = curSeason.split('/');
    const nextSeason = `${+y1 + 1}/${(+y2 + 1) % 100}`;

    ab.innerHTML = `
    <div class="draw-admin-banner">
      <div class="draw-banner-content">
        <div class="draw-banner-title">
          <span class="draw-live-dot"></span>
          <span>🎲 Жеребьёвка Кубка России и Медиалиги</span>
          <span class="draw-tag-highlight">Прямой эфир · ТВ-студия</span>
        </div>
        <p class="draw-banner-desc">
          Проведите торжественную жеребьевку с анимированным лототроном, шарами, живым комментированием и гостями студии (FONBET Кубок России: Путь РПЛ и Путь Регионов, а также Winline Кубок Медиалиги).
        </p>
      </div>
      <div class="draw-banner-actions">
        <a href="#/draw" class="draw-launch-btn">📺 Начать прямую трансляцию жеребьёвки →</a>
      </div>
    </div>

    ${__cliCtx.renderSeasonBreakAdminCardHtml(ov.seasonBreak)}

    <div class="season-rotate-card">
      <div style="display:flex;align-items:center;gap:8px;font-weight:700;font-size:16px;color:#0d2f21;margin-bottom:8px">
        <span style="display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;background:#3b82f6;color:#fff;border-radius:4px;font-size:13px">🔄</span>
        <span>Переход к следующему сезону (${__cliCtx.e(nextSeason)})</span>
      </div>
      <p style="margin:0 0 14px;color:#3d5245;font-size:13.5px;line-height:1.55">
        Текущий сезон: <b>${__cliCtx.e(curSeason)}</b>. Перед полным переносом формируются переходные стыковые матчи во всех лигах (РПЛ ⇄ Первая лига, Первая лига ⇄ 2-я лига «А», Медиалига). Все стыки необходимо сыграть перед окончательным переходом к сезону ${__cliCtx.e(nextSeason)}.
      </p>
      <button class="season-rotate-btn" id="btn_open_season_modal">
        ⚔️ Стыковые матчи и переход к сезону ${__cliCtx.e(nextSeason)} →
      </button>
    </div>

    <div class="panel">
      <h3 style="margin:0 0 6px;font-size:16px">Сезон</h3>
      <p class="muted small" style="margin:0 0 14px">Сейчас: ${__cliCtx.e(curSeason)}, матчей в расписании: ${all.length ? 'есть' : 'нет'}. Расписание строится для РПЛ, ФНЛ, ФНЛ-2, ПФЛ, Медиалиги и Кубка России сразу.</p>
      <div class="row" style="flex-wrap:wrap;gap:10px;margin-bottom:12px">
        <input id="sn" value="${__cliCtx.e(curSeason)}" style="width:130px" title="Название сезона">
        <div class="sd-box"><label for="sd" class="small" style="margin:0 0 4px">Дата начала сезона</label><input id="sd" type="date" title="Дата начала сезона (по игровому времени — только июль). Это старт всего сезона (Суперкубок, РПЛ, кубок и все лиги считаются от неё), а не дата первого тура РПЛ"></div>
        <button class="btn" id="gen" style="background:#0d7b51;font-weight:700">Создать расписание сезона</button>
        <button class="btn" id="btn_delete_schedule" style="background:#dc2626;color:#fff;font-weight:700" title="Удалить расписание сезона">🗑️ Удаление расписания</button>
      </div>
      <div class="row" style="flex-wrap:wrap;gap:10px;align-items:center;background:var(--soft);padding:8px 12px;border-radius:6px;border:1px solid var(--line)">
        <span class="small"><b>Реальное время:</b> старт с даты (Суперкубок 1-м, РПЛ и Кубок в разные дни, ФНЛ параллельно):</span>
        <input id="real_sd" type="date" value="${__cliCtx.e(ov.settings.realStartDate || '')}" style="width:150px">
        <button class="btn alt sm" id="btn_recalc_realtimes">🎲 Пересчитать реальные даты и часы (по МСК)</button>
      </div>
    </div>
    <div id="adm_matches_season_tickets_host"></div>
    <div class="panel"><div class="row">${(__cliCtx.S.st?.comps || []).filter((c: any) => c.type !== 'abroad').map((c: any) => `<button class="btn sm ${c.id === __cliCtx.AF.comp ? '' : 'alt'}" data-c="${c.id}">${__cliCtx.e(c.name)}</button>`).join('')}<select id="rsel" style="max-width:200px">${labels.map((l: any) => `<option ${l === __cliCtx.AF.round ? 'selected' : ''}>${__cliCtx.e(l)}</option>`).join('')}</select>
    <button class="btn" id="runr">Запустить все матчи этого тура</button></div>
    ${list.length ? `<div class="row" style="margin-top:10px;padding-top:10px;border-top:1px solid var(--line);gap:8px;flex-wrap:wrap;align-items:center">
      <span class="small"><b>Сдвиг даты всего тура (реальное время):</b></span>
      <input type="date" id="round_real_date" value="${__cliCtx.e((list.find((f: any) => f.status !== 'done') || list[0])?.realDate || list[0]?.date || '')}" style="width:155px" title="Новая дата реального времени (МСК) для всех матчей тура">
      <label style="display:inline-flex;align-items:center;gap:5px;font-size:12px;cursor:pointer;user-select:none;color:#92400e"><input type="checkbox" id="adm_round_mark_postponed" style="width:auto"><span>Отметить как перенос</span></label>
      <button class="btn alt sm" id="btn_move_round_date" title="Изменить дату всего тура на выбранную, оставив время каждого матча прежним">📅 Применить к туру</button>
      <span class="small muted">время каждого матча сохранится</span>
    </div>
    <div class="row" style="margin-top:8px;padding-top:8px;border-top:1px solid var(--line);gap:6px;flex-wrap:wrap;align-items:center">
      <span class="small"><b>Время всего тура (МСК):</b></span>
      <button class="btn alt sm" data-adm-rslot="morning" title="Расставить матчи тура на утро (09:00–11:45 МСК)">🌅 Утро</button>
      <button class="btn alt sm" data-adm-rslot="afternoon" title="Расставить матчи тура на обед (12:30–15:30 МСК)">☀️ Обед</button>
      <button class="btn alt sm" data-adm-rslot="evening" title="Расставить матчи тура на вечер (17:30–21:00 МСК)">🌆 Вечер</button>
      <button class="btn alt sm" data-adm-rslot="night" title="Расставить матчи тура на ночь (22:00–23:45 МСК)">🌙 Ночь</button>
      <button class="btn alt sm" data-adm-rslot="late_night" title="Расставить матчи тура на 00:20–05:30 МСК">🌌 00:20–05:30</button>
      <input type="time" id="adm_round_real_time" value="${__cliCtx.e((list.find((f: any) => f.status !== 'done') || list[0])?.realTime || list[0]?.time || '19:00')}" style="width:110px" title="Точное время (МСК) сразу для всех несыгранных матчей тура">
      <button class="btn alt sm" id="btn_move_round_time" title="Поставить указанное время сразу всем несыгранным матчам тура">🕒 Всем</button>
    </div>` : ''}
    <p class="muted small">Все матчи тура играются с подробными событиями, статистикой и мгновенным дублированием каждого события в Telegram-канал. Автозапуск по времени включается в «Настройках».</p></div>
    <div class="panel">${list.length ? list.map((f: any) => `<div class="row sp" style="padding:6px 0;border-bottom:1px solid var(--line)"><div style="flex:1;min-width:260px">${__cliCtx.fxRow(f)}</div><div class="row"><button class="btn alt sm" data-mot="${f.id}" title="${f.isMatchOfTheTour ? (f.matchOfTheTourManual === true ? 'Сбросить ручное закрепление на автовыбор' : 'Выбран автоматически как Матч тура (нажмите, чтобы закрепить вручную)') : 'Назначить главным матчем этого тура'}" style="${f.isMatchOfTheTour ? 'background:#fefce8;color:#854d0e;border-color:#f59e0b;font-weight:700' : ''}">${f.isMatchOfTheTour ? (f.matchOfTheTourManual === true ? '⭐ Матч тура (ручн.)' : '⭐ Матч тура (авто)') : '☆ Матч тура'}</button><button class="btn alt sm" data-ed="${f.id}" title="Изменить дату и время этого матча">📅 Дата/время</button><button class="btn alt sm" data-edref="${f.id}" title="Изменить бригаду арбитров этого матча">⚖️ Судьи</button><button class="btn alt sm" data-norestr="${f.id}" title="${f.noRestrictions ? 'Вернуть стандартные ограничения на этот матч' : 'Снять все ограничения на этот матч (выезд, состав, лимит, дедлайн и др.)'}" style="${f.noRestrictions ? 'background:#ecfeff;color:#0e7490;border-color:#0891b2;font-weight:700' : ''}">${f.noRestrictions ? '🔓 Без огранич.' : '🔓 Снять огранич.'}</button><button class="btn alt sm" data-tech="${f.id}" title="Присудить техническое поражение команде (0:3 / 3:0)" style="color:#b91c1c;border-color:rgba(185,28,28,0.35)">🚫 ТП</button>${f.status === 'scheduled' ? `<button class="btn sm" data-run="${f.id}">Запуск</button><button class="btn alt sm" data-lu="${f.id}">Составы</button>` : ''}${['done', 'live', 'queued', 'generating'].includes(f.status) ? `<button class="btn alt sm" data-rs="${f.id}">Сбросить</button>` : ''}</div></div>`).join('') : '<div class="empty">Нет матчей. Создайте расписание сезона.</div>'}</div>`;

    ab.querySelectorAll('[data-c]').forEach((b: any) => b.onclick = () => { __cliCtx.AF.comp = b.dataset.c; __cliCtx.AF.round = ''; re(); });
    const admStHost = __cliCtx.$('#adm_matches_season_tickets_host');
    if (admStHost) {
      __cliCtx.ensureStadiumAct().then((sa: any) => {
        if (admStHost.isConnected && sa?.renderAdminSeasonTicketsPanel) {
          sa.renderAdminSeasonTicketsPanel(admStHost, {
            compact: true,
            onEvaluated: () => {
              __cliCtx.api('/admin/overview').then((freshOv: any) => {
                if (freshOv && Array.isArray(freshOv.teams) && __cliCtx.S.st) __cliCtx.S.st.teams = freshOv.teams;
              }).catch(() => {});
            }
          });
        }
      }).catch(() => {});
    }
    const rsel = __cliCtx.$('#rsel');
    if (rsel) rsel.onchange = (ev: any) => { __cliCtx.AF.round = ev.target.value; re(); };
    const isJuly = (v: any) => /^\d{4}-07-\d{2}$/.test(v || '');
    { const sdEl = __cliCtx.$('#sd'), rsdEl = __cliCtx.$('#real_sd'); let rsdTouched = false;
      if (sdEl) sdEl.addEventListener('change', () => { if (sdEl.value && !isJuly(sdEl.value)) { __cliCtx.toast('Игровой сезон можно начинать только в июле (реальное время — любое)', true); sdEl.value = sdEl.value.slice(0, 4) + '-07-18'; sdEl.dispatchEvent(new Event('input')); } });
      if (rsdEl) rsdEl.addEventListener('input', () => { rsdTouched = true; });
      if (sdEl && rsdEl) sdEl.addEventListener('input', () => { if (!rsdTouched) rsdEl.value = sdEl.value; }); }
    const btnGen = __cliCtx.$('#gen');
    if (btnGen) btnGen.onclick = () => {
      if (!isJuly(__cliCtx.$('#sd').value)) return __cliCtx.toast('Игровой сезон можно начинать только в июле. Реальное время можно выбрать любое.', true);
      const doGen = async () => {
        const r = await __cliCtx.act(() => __cliCtx.api('/admin/season', { start: __cliCtx.$('#sd').value, realStart: __cliCtx.$('#real_sd').value || __cliCtx.$('#sd').value, name: __cliCtx.$('#sn').value, force: 1 }), (r: any) => `Создано матчей: ${r.fixtures}`);
        if (r) re();
      };
      if (all.length) {
        __cliCtx.confirmModal({
          title: 'Пересоздание расписания',
          msg: `Расписание этого сезона уже есть (${all.length} матчей). Создать его заново? Сыгранные матчи будут перезаписаны.`,
          okText: 'Создать расписание',
          okStyle: 'background:#0d7b51;color:#fff;font-weight:700',
          onOk: doGen
        });
      } else {
        doGen();
      }
    };
    __cliCtx.$('#btn_delete_schedule') && (__cliCtx.$('#btn_delete_schedule').onclick = () => {
      __cliCtx.confirmModal({
        title: 'Удаление расписания',
        msg: `Вы действительно хотите полностью удалить всё расписание сезона ${curSeason}? Все сыгранные и запланированные матчи чемпионатов и кубка будут стёрты.`,
        okText: '🗑️ Удалить расписание',
        okStyle: 'background:#dc2626;color:#fff;font-weight:700',
        onOk: async () => {
          await __cliCtx.api('/admin/schedule/delete', { all: true, season: curSeason });
          __cliCtx.toast('Расписание успешно удалено');
          re();
        }
      });
    });
    const btnOpenSeasonModal = __cliCtx.$('#btn_open_season_modal');
    if (btnOpenSeasonModal) {
      btnOpenSeasonModal.onclick = async () => {
        const prev = await __cliCtx.api('/season/rotation-preview');
        if (!prev) return;

        const m = __cliCtx.modal('<div id="season_modal_body">Загрузка данных...</div>', (mEl: any) => {
          const bodyEl = mEl.querySelector('#season_modal_body');

          const renderContent = (data: any) => {
            const ties = data.playoffs || [];
            const statusBadge = !data.playoffsCreated
              ? `<span style="background:#fef3c7;color:#92400e;padding:3px 9px;border-radius:4px;font-size:12px;font-weight:700">Стыки не созданы</span>`
              : (!data.playoffsAllPlayed
                ? `<span style="background:#fed7aa;color:#c2410c;padding:3px 9px;border-radius:4px;font-size:12px;font-weight:700">Сыграно: ${data.playoffsPlayed} из ${data.playoffsTotal}</span>`
                : `<span style="background:#dcfce7;color:#166534;padding:3px 9px;border-radius:4px;font-size:12px;font-weight:700">Все стыки сыграны (${data.playoffsPlayed}/${data.playoffsTotal}) ✅</span>`);

            let tiesHtml = '';
            if (ties.length) {
              tiesHtml = `<div style="display:flex;flex-direction:column;gap:9px;margin-top:12px">` + ties.map((t: any) => {
                const legs = t.legs || [];
                const isDone = t.isDone;
                const statusIcon = isDone ? '✅' : (legs.some((l: any) => l.status === 'done') ? '⏳' : '⚪');
                const badgeStyle = isDone ? 'background:#dcfce7;color:#166534;border:1px solid #bbf7d0' : 'background:#f1f5f9;color:#475569;border:1px solid #e2e8f0';

                let legsDetail = '';
                if (legs.length) {
                  legsDetail = `<div style="font-size:12px;color:#475569;margin-top:5px;display:flex;gap:12px;flex-wrap:wrap">` +
                    legs.map((l: any, i: any) => `<span>Матч ${i + 1}: <b>${l.status === 'done' ? `${l.hg}:${l.ag}${l.pen ? ` (пен. ${l.pen.hg}:${l.pen.ag})` : ''}` : 'не сыгран'}</b></span>`).join('') +
                    `</div>`;
                }

                return `
                  <div style="background:#fff;border:1px solid #d8e4dc;border-radius:7px;padding:11px 13px">
                    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
                      <div style="font-weight:600;font-size:13.5px;color:#10261c;display:flex;align-items:center;gap:6px">
                        <span>${statusIcon}</span>
                        <span style="color:#1d4ed8">${__cliCtx.e(t.categoryTitle || 'Стык')}</span>:
                        <span style="font-weight:700">${__cliCtx.e(t.title)}</span>
                      </div>
                      <span style="font-size:11.5px;font-weight:700;padding:2px 8px;border-radius:4px;${badgeStyle}">
                        ${isDone ? 'Завершён' : (legs.some((l: any) => l.status === 'done') ? '1-й матч сыгран' : 'Ожидает')}
                      </span>
                    </div>
                    ${legsDetail}
                    <div style="font-size:12.5px;margin-top:6px;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
                      <div>Счёт: <b>${__cliCtx.e(t.scoreText || '—')}</b></div>
                      ${t.winnerName ? `<div style="color:${isDone ? '#15803d' : '#2563eb'};font-weight:600">🏆 ${__cliCtx.e(t.winnerNote || ('Победитель: ' + t.winnerName))}</div>` : '<div style="color:#64748b;font-size:11.5px">Победитель определится на поле</div>'}
                    </div>
                  </div>
                `;
              }).join('') + `</div>`;
            }

            let noticeBanner = '';
            if (!data.playoffsCreated) {
              noticeBanner = `<div style="margin-top:12px;background:#fffbeb;border:1px solid #fde68a;border-radius:6px;padding:12px 14px;color:#92400e;font-size:13px;line-height:1.5">
                <b>⚠️ Стыковые матчи еще не созданы!</b><br>
                Нажмите «Создать переходные матчи во всех лигах» ниже, чтобы сформировать матчи между РПЛ, Первой лигой, Второй лигой и Медиалигой.
              </div>`;
            } else if (!data.playoffsAllPlayed) {
              noticeBanner = `<div style="margin-top:12px;background:#fff7ed;border:1px solid #fed7aa;border-radius:6px;padding:12px 14px;color:#9a3412;font-size:13px;line-height:1.5">
                <b>⏳ Необходимо сыграть все переходные матчи (сыграно ${data.playoffsPlayed} из ${data.playoffsTotal})!</b><br>
                Вы можете нажать «Сыграть все стыковые матчи» для быстрой симуляции или запустить их в общем расписании. Полный переход станет доступен после окончания всех стыков.
              </div>`;
            } else {
              noticeBanner = `<div style="margin-top:12px;background:#f0fdf4;border:1px solid #bbf7d0;border-radius:6px;padding:12px 14px;color:#166534;font-size:13px;line-height:1.5">
                <b>✅ Все переходные стыковые матчи завершены (${data.playoffsPlayed}/${data.playoffsTotal})!</b><br>
                Победители определены на футбольном поле. Теперь можно подтвердить окончательный переход к новому сезону ${__cliCtx.e(data.nextSeason)}.
              </div>`;
            }

            bodyEl.innerHTML = `
              <div style="display:flex;align-items:center;gap:10px;margin-bottom:6px">
                <span style="display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;background:#3b82f6;color:#fff;border-radius:5px;font-size:14px">🔄</span>
                <h2 style="margin:0;font-size:18px;font-weight:700;color:#0d2f21">Переход к сезону ${__cliCtx.e(data.nextSeason)}</h2>
              </div>
              <div style="color:var(--muted);font-size:13.5px;margin-bottom:16px;line-height:1.45">
                По регламенту соревнований ротация включает прямой обмен, переходные стыковые матчи во всех лигах и генерацию календаря нового сезона:
              </div>

              <div style="border:1px solid #d8e4dc;background:#f5f9f6;border-radius:8px;padding:16px 18px;margin-bottom:18px">
                <div style="color:#dc2626;font-weight:700;font-size:13.5px;display:flex;align-items:center;gap:6px;margin-bottom:6px">
                  <span>⬇️</span><span>Прямой вылет из РПЛ в Первую лигу (15–16 места):</span>
                </div>
                <div style="margin-left:14px;font-size:13.5px;line-height:1.6;color:var(--ink)">
                  • <b>${__cliCtx.e(data.relegations[0]?.name || 'ЦСКА')}</b> (${data.relegations[0]?.place || 15}-е место, ${data.relegations[0]?.pts || 0} очк.)<br>
                  • <b>${__cliCtx.e(data.relegations[1]?.name || 'Акрон')}</b> (${data.relegations[1]?.place || 16}-е место, ${data.relegations[1]?.pts || 0} очк.)
                </div>

                <div style="color:#16a34a;font-weight:700;font-size:13.5px;display:flex;align-items:center;gap:6px;margin-top:14px;margin-bottom:6px">
                  <span>⬆️</span><span>Прямой выход из Первой лиги в РПЛ (1–2 места):</span>
                </div>
                <div style="margin-left:14px;font-size:13.5px;line-height:1.6;color:var(--ink)">
                  • <b>${__cliCtx.e(data.promotions[0]?.name || 'Арсенал Тула')}</b> (${data.promotions[0]?.place || 1}-е место, ${data.promotions[0]?.pts || 0} очк.)<br>
                  • <b>${__cliCtx.e(data.promotions[1]?.name || 'Велес')}</b> (${data.promotions[1]?.place || 2}-е место, ${data.promotions[1]?.pts || 0} очк.)
                </div>

                <div style="border-top:1px solid #d8e4dc;margin-top:16px;padding-top:14px">
                  <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:8px">
                    <div style="color:#2563eb;font-weight:700;font-size:14px;display:flex;align-items:center;gap:6px">
                      <span>⚔️</span><span>Переходные стыковые матчи во всех лигах:</span>
                    </div>
                    <div>${statusBadge}</div>
                  </div>

                  <div style="display:flex;gap:10px;flex-wrap:wrap;margin:10px 0">
                    <button id="btn_modal_create_playoffs" class="btn" style="background:#2563eb;color:#fff;font-weight:700;padding:8px 14px;font-size:13px;border-radius:6px;cursor:pointer">
                      ${data.playoffsCreated ? '🔄 Пересоздать стыковые матчи' : '⚔️ Создать переходные матчи во всех лигах'}
                    </button>
                    ${data.playoffsCreated && !data.playoffsAllPlayed ? `
                      <button id="btn_modal_run_playoffs" class="btn" style="background:#ea580c;color:#fff;font-weight:700;padding:8px 14px;font-size:13px;border-radius:6px;cursor:pointer">
                        ⚡ Сыграть все стыковые матчи (${data.playoffsTotal - data.playoffsPlayed} ост.)
                      </button>
                    ` : ''}
                  </div>

                  ${tiesHtml}
                  ${noticeBanner}
                </div>
              </div>

              ${data.supercup ? `
                <div style="border:1px solid #fde047;background:#fefce8;border-radius:8px;padding:12px 16px;margin-bottom:18px">
                  <div style="color:#854d0e;font-weight:700;font-size:13.5px;display:flex;align-items:center;gap:6px;margin-bottom:6px">
                    <span>🏆</span><span>Суперкубок России нового сезона (${__cliCtx.e(data.nextSeason)}):</span>
                  </div>
                  <div style="font-size:14.5px;font-weight:700;color:var(--ink);display:flex;align-items:center;gap:8px;margin:6px 0">
                    <img src="${__cliCtx.e(data.supercup.homeLogo || '')}" alt="" style="width:24px;height:24px;object-fit:contain" onerror="this.style.display='none'">
                    <span>${__cliCtx.e(data.supercup.homeName || '')}</span>
                    <span style="color:#64748b;font-weight:400;margin:0 4px">против</span>
                    <img src="${__cliCtx.e(data.supercup.awayLogo || '')}" alt="" style="width:24px;height:24px;object-fit:contain" onerror="this.style.display='none'">
                    <span>${__cliCtx.e(data.supercup.awayName || '')}</span>
                  </div>
                  <div style="font-size:12px;color:#a16207;line-height:1.4">${__cliCtx.e(data.supercup.reason || '')}</div>
                </div>
              ` : ''}

              <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-bottom:18px">
                <div>
                  <label style="display:block;font-size:13px;font-weight:600;color:#2b4235;margin-bottom:6px">Название нового сезона</label>
                  <input id="modal_season_name" value="${__cliCtx.e(data.nextSeason)}" style="width:100%;height:38px;padding:6px 12px;border:1px solid #cdd9d0;border-radius:6px;font-size:14px;background:#fff">
                </div>
                <div>
                  <label style="display:block;font-size:13px;font-weight:600;color:#2b4235;margin-bottom:6px">Дата старта нового сезона</label>
                  <input id="modal_season_date" type="date" value="${__cliCtx.e(data.defaultStartDate)}" style="width:100%;height:38px;padding:6px 12px;border:1px solid #cdd9d0;border-radius:6px;font-size:14px;background:#fff">
                </div>
              </div>

              <div style="display:flex;justify-content:space-between;align-items:center;gap:12px">
                <button id="modal_cancel_btn" class="btn alt" style="padding:10px 22px;border-radius:6px;font-weight:600;background:#f3f6f3;border:1px solid #cdd9d0;color:var(--ink);cursor:pointer">Отмена</button>
                ${data.canRotate ? `
                  <button id="modal_confirm_btn" class="btn" style="flex:1;padding:10px 20px;border-radius:6px;font-weight:700;background:#0d7b51;color:#fff;border:none;cursor:pointer">
                    🚀 Подтвердить полный переход к сезону ${__cliCtx.e(data.nextSeason)}
                  </button>
                ` : `
                  <button id="modal_confirm_btn" disabled class="btn" style="flex:1;padding:10px 20px;border-radius:6px;font-weight:700;background:#9ca3af;color:#fff;border:none;cursor:not-allowed;opacity:0.65" title="Сначала сыграйте все стыковые матчи">
                    🔒 Полный переход заблокирован (сыграйте все стыки: ${data.playoffsPlayed}/${data.playoffsTotal})
                  </button>
                `}
              </div>
            `;

            // Bind handlers
            bodyEl.querySelector('#modal_cancel_btn').onclick = () => { mEl.remove(); re(); };

            const btnCreate = bodyEl.querySelector('#btn_modal_create_playoffs');
            if (btnCreate) {
              btnCreate.onclick = async () => {
                btnCreate.disabled = true;
                btnCreate.innerText = 'Создание стыковых матчей...';
                const r = await __cliCtx.act(() => __cliCtx.api('/admin/playoffs/generate', {}), 'Переходные стыковые матчи созданы во всех лигах!');
                if (r) {
                  const fresh = await __cliCtx.api('/season/rotation-preview');
                  renderContent(fresh);
                } else {
                  btnCreate.disabled = false;
                  btnCreate.innerText = '⚔️ Создать переходные матчи во всех лигах';
                }
              };
            }

            const btnRun = bodyEl.querySelector('#btn_modal_run_playoffs');
            if (btnRun) {
              btnRun.onclick = async () => {
                btnRun.disabled = true;
                btnRun.innerText = 'Симуляция матчей...';
                const r = await __cliCtx.act(() => __cliCtx.api('/admin/playoffs/run-all', {}), 'Все стыковые матчи сыграны!');
                if (r) {
                  const fresh = await __cliCtx.api('/season/rotation-preview');
                  renderContent(fresh);
                } else {
                  btnRun.disabled = false;
                  btnRun.innerText = '⚡ Сыграть все стыковые матчи';
                }
              };
            }

            const btnConfirm = bodyEl.querySelector('#modal_confirm_btn');
            if (btnConfirm && data.canRotate) {
              btnConfirm.onclick = async () => {
                const nextSeasonVal = bodyEl.querySelector('#modal_season_name').value.trim();
                const startDateVal = bodyEl.querySelector('#modal_season_date').value.trim();
                if (!nextSeasonVal) return __cliCtx.toast('Укажите название сезона', true);
                if (startDateVal && !/^\d{4}-07-\d{2}$/.test(startDateVal)) return __cliCtx.toast('Игровой сезон можно начинать только в июле', true);
                btnConfirm.disabled = true;
                btnConfirm.innerText = 'Выполняется полный переход...';
                const res = await __cliCtx.act(() => __cliCtx.api('/season/switch', { rotate: true, nextSeason: nextSeasonVal, startDate: startDateVal }), (r: any) => `Сезон успешно сменён на ${r.season}!`);
                if (res) {
                  mEl.remove();
                  __cliCtx.S.st = await __cliCtx.api('/state');
                  __cliCtx.drawChrome();
                  re();
                } else {
                  btnConfirm.disabled = false;
                  btnConfirm.innerText = `Подтвердить полный переход к сезону ${__cliCtx.e(data.nextSeason)}`;
                }
              };
            }
          };

          renderContent(prev);
        });
      };
    }
    const btnRecalcRt = __cliCtx.$('#btn_recalc_realtimes');
    __cliCtx.bindSeasonBreakAdminCard(ab, ov.seasonBreak, async () => {
      try { __cliCtx.S.st = await __cliCtx.api('/state'); __cliCtx.drawChrome(); } catch {}
      re();
    });
    if (btnRecalcRt) {
      btnRecalcRt.onclick = async () => {
        const rsd = __cliCtx.$('#real_sd')?.value || '';
        const r = await __cliCtx.act(() => __cliCtx.api('/admin/schedule/real-times', { realStartDate: rsd }), 'Реальное время пересчитано (Суперкубок 1-м, РПЛ и Кубок в разные дни)');
        if (r) { __cliCtx.S.st = await __cliCtx.api('/state'); re(); }
      };
    }
    const btnRunR = ab.querySelector('#runr');
    if (btnRunR) btnRunR.onclick = async () => {
      const comp = __cliCtx.AF.comp, rd = list[0]?.round;
      const r = await __cliCtx.act(() => __cliCtx.api('/admin/run', { comp, round: rd }), (r: any) => `Запущено: ${r.full} с трансляцией, ${r.bg} со счётом`);
      if (r) setTimeout(re, 800);
    };
    const btnMoveRoundDate = __cliCtx.$('#btn_move_round_date');
    if (btnMoveRoundDate) {
      btnMoveRoundDate.onclick = async () => {
        const rDate = (__cliCtx.$('#round_real_date')?.value || '').trim();
        const markPostponed = !!__cliCtx.$('#adm_round_mark_postponed')?.checked;
        if (!/^\d{4}-\d{2}-\d{2}$/.test(rDate)) return __cliCtx.toast('Укажите дату переноса тура', true);
        const r = await __cliCtx.act(
          () => __cliCtx.api('/admin/round/real-date', { comp: __cliCtx.AF.comp, label: __cliCtx.AF.round, ids: list.map((f: any) => f.id), realDate: rDate, ...(markPostponed ? { postponed: true } : {}) }),
          (res: any) => `Дата тура изменена на ${__cliCtx.fmtD(rDate)} (матчей: ${res.updated}${markPostponed ? ', отмечен как перенос' : ''}, время сохранено)`
        );
        if (r) {
          __cliCtx.S.st = await __cliCtx.api('/state');
          re();
        }
      };
    }
    ab.querySelectorAll('[data-adm-rslot]').forEach((b: any) => b.onclick = async () => {
      const slot = b.dataset.admRslot;
      const r = await __cliCtx.act(
        () => __cliCtx.api('/admin/round/real-time', { comp: __cliCtx.AF.comp, label: __cliCtx.AF.round, ids: list.map((f: any) => f.id), slot }),
        (res: any) => `Время тура: ${res.slotLabel} (матчей обновлено: ${res.updated})`
      );
      if (r) {
        __cliCtx.S.st = await __cliCtx.api('/state');
        re();
      }
    });
    const btnMoveRoundTime = __cliCtx.$('#btn_move_round_time');
    if (btnMoveRoundTime) {
      btnMoveRoundTime.onclick = async () => {
        const rt = (__cliCtx.$('#adm_round_real_time')?.value || '').trim();
        if (!/^([01]?\d|2[0-3]):[0-5]\d$/.test(rt)) return __cliCtx.toast('Укажите время в формате ЧЧ:ММ', true);
        const r = await __cliCtx.act(
          () => __cliCtx.api('/admin/round/real-time', { comp: __cliCtx.AF.comp, label: __cliCtx.AF.round, ids: list.map((f: any) => f.id), realTime: rt }),
          (res: any) => `Время ${res.slotLabel} МСК поставлено всему туру (матчей: ${res.updated})`
        );
        if (r) {
          __cliCtx.S.st = await __cliCtx.api('/state');
          re();
        }
      };
    }
    ab.querySelectorAll('[data-run]').forEach((b: any) => b.onclick = async () => {
      const r = await __cliCtx.act(() => __cliCtx.api('/admin/run', { fid: b.dataset.run }), (r: any) => r.full ? 'Матч запущен, идёт подготовка' : 'Счёт готов');
      if (r) setTimeout(re, 800);
    });
    ab.querySelectorAll('[data-rs]').forEach((b: any) => b.onclick = async () => {
      if (confirm('Сбросить матч? Результат и статистика пропадут.')) {
        await __cliCtx.act(() => __cliCtx.api('/admin/fixture', { id: b.dataset.rs, reset: 1 }), 'Сброшен');
        re();
      }
    });
    ab.querySelectorAll('[data-lu]').forEach((b: any) => b.onclick = async () => {
      const l = await __cliCtx.api('/admin/lineups/' + b.dataset.lu);
      __cliCtx.modal(['home', 'away'].map((s: any) => {
        const badge = l[s].submitted
          ? '<span class="tag" style="background:#dcfce7;color:#166534">👤 подан</span>'
          : l[s].pendingAiLineup && !(l[s].starters || []).length
            ? '<span class="tag" style="background:#fffbeb;color:#92400e">⏳ ИИ сформирует перед матчем</span>'
            : (l[s].hasOwner === false || l[s].aiGenerated
              ? '<span class="tag" style="background:#eff6ff;color:#1d4ed8">🤖 ИИ-состав и тактика</span>'
              : '<span class="tag" style="background:#fee2e2;color:#991b1b">⚠️ не подан (риск ТП)</span>');
        const body = l[s].pendingAiLineup && !(l[s].starters || []).length
          ? '<p class="small muted">Состав и тактика для клуба без владельца будут выбраны нейросетью перед началом матча.</p>'
          : `<p class="small"><b>Старт:</b> ${__cliCtx.e((l[s].starters || []).join(', '))}<br><b>Скамейка:</b> ${__cliCtx.e((l[s].bench || []).join(', '))}${l[s].roleSummary?.length ? `<br><b>Стандарты/капитан:</b> ${__cliCtx.e(l[s].roleSummary.join('; '))}` : ''}${l[s].plannedSubsSummary?.length ? `<br><b>Плановые замены:</b> ${__cliCtx.e(l[s].plannedSubsSummary.join('; '))}` : ''}${l[s].slotMismatches?.length ? `<br><span style="color:#b45309"><b>Перестановки в схеме:</b> ${__cliCtx.e(l[s].slotMismatches.join('; '))}</span>` : ''}</p>`;
        return `<div class="row" style="gap:10px;flex-wrap:wrap">${l[s].logo ? `<img class="t-logo md" src="${l[s].logo}" alt=""/>` : ''}<h3 style="margin:0">${__cliCtx.e(l[s].team)} · ${__cliCtx.e(l[s].formation)} ${badge}</h3></div>${body}<div class="qa small">Тактика: ${__cliCtx.e(l[s].tactics || '—')}\nРечь тренера: ${__cliCtx.e(l[s].speech || '(молчание)')}\nТренировки: ${__cliCtx.e(l[s].training || '—')}</div>`;
      }).join('<hr>'));
    });
    ab.querySelectorAll('[data-ed]').forEach((b: any) => b.onclick = () => {
      window.openMatchScheduleModal?.(b.dataset.ed, () => re());
    });
    ab.querySelectorAll('[data-edref]').forEach((b: any) => b.onclick = () => {
      window.openMatchRefereeModal?.(b.dataset.edref, () => re());
    });
    ab.querySelectorAll('[data-norestr]').forEach((b: any) => b.onclick = async () => {
      const fxObj = list.find((x: any) => x.id === b.dataset.norestr);
      if (!fxObj) return;
      const nextVal = !fxObj.noRestrictions;
      const r = await __cliCtx.act(() => __cliCtx.api('/admin/fixture', { id: fxObj.id, noRestrictions: nextVal }), nextVal ? 'Все ограничения на матч сняты' : 'Стандартные ограничения возвращены');
      if (r) re();
    });
    ab.querySelectorAll('[data-tech]').forEach((b: any) => b.onclick = () => {
      window.openTechDefeatModal?.(b.dataset.tech, () => re());
    });
    ab.querySelectorAll('[data-mot]').forEach((b: any) => b.onclick = async () => {
      const fxObj = list.find((x: any) => x.id === b.dataset.mot);
      if (!fxObj) return;
      const mode = fxObj.matchOfTheTourManual === true ? 'auto' : 'pin';
      const r = await __cliCtx.act(
        () => __cliCtx.api('/admin/match-of-the-tour', { id: fxObj.id, mode }),
        () => mode === 'pin' ? 'Матч закреплён как «Матч тура»' : 'Включён автовыбор «Матча тура»'
      );
      if (r) re();
    });
  }
  else if (__cliCtx.AT === 'draw') {
    const drawData = await __cliCtx.api('/draw/data').catch(() => null);
    if (renderSeq !== __cliCtx.ADMIN_RENDER_SEQ || !ab.isConnected) return;
    const cupState = drawData?.currentCupState || {};
    const rplGroups = cupState.rplGroups || {};
    const hasRplGroups = Object.keys(rplGroups).length > 0;
    const hasRegionsPairs = !!drawData?.hasRegionsPairs;
    const hasMediaCup = !!drawData?.hasMediaCup;
    const anyGroupsExist = hasRplGroups || hasRegionsPairs || hasMediaCup;

    ab.innerHTML = `
    <div class="draw-admin-banner">
      <div class="draw-banner-content">
        <div class="draw-banner-title">
          <span class="draw-live-dot"></span>
          <span>Прямой эфир: Жеребьёвка Кубка России и Медиалиги</span>
          <span class="draw-tag-highlight">ТВ-Студия · Останкино</span>
        </div>
        <p class="draw-banner-desc">
          Торжественная церемония определения сетки турниров с анимированным лототроном, вытягиванием капсул с шарами, живым комментированием матчевых экспертов и реакциями зрителей.
        </p>
      </div>
      <div class="draw-banner-actions">
        <a href="#/draw" class="draw-launch-btn">📺 Открыть прямой эфир жеребьёвки →</a>
      </div>
    </div>

    <div class="panel" style="margin-bottom:16px;background:#fef2f2;border:1.5px solid #fecaca;border-radius:10px;padding:14px 18px">
      <div class="row sp" style="flex-wrap:wrap;gap:12px;align-items:center">
        <div>
          <div style="font-weight:800;color:#991b1b;font-size:15px;display:flex;align-items:center;gap:6px">
            <span>🗑️ Управление и удаление групп / сетки турниров</span>
          </div>
          <div class="small" style="color:#7f1d1d;margin-top:3px;line-height:1.4">
            Вы можете удалить группы и сетку сразу во <b>всех 3 турнирах</b> или очистить <b>только какой-то один</b> турнир для проведения новой жеребьёвки.
          </div>
          <div class="small muted" style="margin-top:6px;display:flex;gap:12px;flex-wrap:wrap">
            <span>Путь РПЛ: <b>${hasRplGroups ? '✅ 4 группы' : '—'}</b></span>
            <span>Путь Регионов: <b>${hasRegionsPairs ? `✅ ${drawData.regionsQual1FixturesCount || 0} матчей` : '—'}</b></span>
            <span>Медиалига: <b>${hasMediaCup ? `✅ ${drawData.mediaCupFixturesCount || 0} матчей` : '—'}</b></span>
          </div>
        </div>
        <div class="row" style="gap:8px;flex-wrap:wrap">
          <button class="btn sm" id="btn_clear_all_draw_groups" style="background:#dc2626;color:#fff;font-weight:700;box-shadow:0 2px 8px rgba(220,38,38,0.25)" ${!anyGroupsExist ? 'disabled title="Нет сформированных групп"' : ''}>
            💥 Удалить группы сразу во всех 3 турнирах
          </button>
        </div>
      </div>
    </div>

    <div class="grid g3">
      <div class="panel" style="display:flex;flex-direction:column;justify-content:space-between">
        <div>
          <div style="font-size:24px;margin-bottom:8px">🏆</div>
          <h3 style="margin:0 0 6px">Кубок России · Путь РПЛ</h3>
          <p class="small muted" style="margin-bottom:12px">16 клубов элиты разбиваются на 4 группы по 4 команды (A, B, C, D) через 4 корзины посева.</p>
          <div style="margin-bottom:14px;font-size:12.5px">
            Статус: <b>${hasRplGroups ? '✅ Группы сформированы' : '⏳ Жеребьёвка ожидает проведения'}</b>
          </div>
        </div>
        <div style="display:flex;flex-direction:column;gap:8px;margin-top:8px">
          <a href="#/draw" class="btn" style="display:block;text-align:center;background:#1b5c3f;color:#fff;font-weight:700">Провести жеребьёвку РПЛ →</a>
          <button class="btn alt sm" data-del-groups="cup_rpl" style="color:#b91c1c;border-color:#fca5a5" ${!hasRplGroups ? 'disabled' : ''}>🗑️ Удалить группы Пути РПЛ</button>
        </div>
      </div>

      <div class="panel" style="display:flex;flex-direction:column;justify-content:space-between">
        <div>
          <div style="font-size:24px;margin-bottom:8px">⚡</div>
          <h3 style="margin:0 0 6px">Путь Регионов · 1-й раунд</h3>
          <p class="small muted" style="margin-bottom:12px">Звёзды Медиалиги (Амкал, 2Drots, Броуки, Десятка, Lit Energy) против амбициозных клубов Второй лиги России.</p>
          <div style="margin-bottom:14px;font-size:12.5px">
            Статус: <b>${hasRegionsPairs ? `✅ Пары сформированы (${drawData?.regionsQual1FixturesCount || 0} матчей)` : '⏳ Ожидают жеребьёвки'}</b>
          </div>
        </div>
        <div style="display:flex;flex-direction:column;gap:8px;margin-top:8px">
          <a href="#/draw" class="btn" style="display:block;text-align:center;background:#0d7b51;color:#fff;font-weight:700">Жеребьёвка 1-го раунда →</a>
          <button class="btn alt sm" data-del-groups="cup_regions" style="color:#b91c1c;border-color:#fca5a5" ${!hasRegionsPairs ? 'disabled' : ''}>🗑️ Удалить пары 1-го раунда</button>
        </div>
      </div>

      <div class="panel" style="display:flex;flex-direction:column;justify-content:space-between">
        <div>
          <div style="font-size:24px;margin-bottom:8px">👑</div>
          <h3 style="margin:0 0 6px">Winline Кубок Медиалиги</h3>
          <p class="small muted" style="margin-bottom:12px">Отдельный турнир для медиафутбольных грандов: жеребьёвка группового этапа или сетки плей-офф с матчами в Москве.</p>
          <div style="margin-bottom:14px;font-size:12.5px">
            Статус: <b>${hasMediaCup ? `✅ Сетка / группы сформированы (${drawData?.mediaCupFixturesCount || 0} матчей)` : '⏳ Ожидают жеребьёвки'}</b>
          </div>
        </div>
        <div style="display:flex;flex-direction:column;gap:8px;margin-top:8px">
          <a href="#/draw" class="btn" style="display:block;text-align:center;background:#f0c419;color:#0d2f21;font-weight:800">Жеребьёвка Медиалиги →</a>
          <button class="btn alt sm" data-del-groups="media_cup" style="color:#b91c1c;border-color:#fca5a5" ${!hasMediaCup ? 'disabled' : ''}>🗑️ Удалить группы / сетку Медиалиги</button>
        </div>
      </div>
    </div>

    ${hasRplGroups ? `
    <div class="panel" style="margin-top:16px">
      <h3>Текущие группы Пути РПЛ</h3>
      <div class="draw-groups-grid">
        ${['A', 'B', 'C', 'D'].map((gid: any) => {
          const grp = rplGroups[gid] || { teams: [] };
          return `
          <div class="draw-group-box">
            <div class="draw-group-head">Группа ${gid}</div>
            <div class="draw-slots-list">
              ${(grp.teams || []).map((tid: any, idx: any) => `
                <div class="draw-slot-row filled">
                  <div class="draw-slot-num">${idx + 1}</div>
                  <img class="t-logo sm" src="${__cliCtx.teamLogo(tid)}" style="width:20px;height:20px;object-fit:contain" alt=""/>
                  <div style="font-weight:700">${__cliCtx.e(__cliCtx.teamName(tid))}</div>
                </div>
              `).join('')}
            </div>
          </div>`;
        }).join('')}
      </div>
    </div>` : ''}
    `;

    const btnClearAll = ab.querySelector('#btn_clear_all_draw_groups');
    if (btnClearAll) {
      btnClearAll.onclick = async () => {
        if (!confirm('Вы уверены, что хотите удалить группы и сетку сразу во ВСЕХ 3 турнирах (Путь РПЛ, Путь Регионов, Кубок Медиалиги)?')) return;
        const r = await __cliCtx.act(() => __cliCtx.api('/admin/draw/clear-groups', { tournament: 'all' }), 'Группы во всех 3 турнирах успешно удалены');
        if (r) {
          __cliCtx.S.st = await __cliCtx.api('/state');
          re();
        }
      };
    }

    ab.querySelectorAll('[data-del-groups]').forEach((btn: any) => {
      btn.onclick = async () => {
        const t = btn.dataset.delGroups;
        const titles: Record<string, any> = {
          cup_rpl: 'группы Кубка России (Путь РПЛ)',
          cup_regions: 'пары 1-го раунда Пути Регионов',
          media_cup: 'группы и сетку турнира Winline Кубок Медиалиги'
        };
        if (!confirm(`Удалить ${titles[t] || 'группы этого турнира'}?`)) return;
        const r = await __cliCtx.act(() => __cliCtx.api('/admin/draw/clear-groups', { tournament: t }), 'Группы турнира успешно удалены');
        if (r) {
          __cliCtx.S.st = await __cliCtx.api('/state');
          re();
        }
      };
    });
  }
  else if (__cliCtx.AT === 'internal') {
    const it = await __cliCtx.api('/admin/internal-tournament');
    if (renderSeq !== __cliCtx.ADMIN_RENDER_SEQ || !ab.isConnected) return;
    const logo = (u: any) => u ? `<img class="t-logo" src="${u}" alt=""/>` : '';
    ab.innerHTML = `<div class="panel"><h3>Внутренний турнир внутри РПЛ · ${__cliCtx.e(it.season)}</h3>
      <p class="muted small">Негласный турнир: в таблицы идут только очные матчи РПЛ между клубами одной группы. Отдельные матчи играть не нужно — результаты берутся из обычного календаря РПЛ. Очки: победа 3, ничья 1.</p></div>` +
      it.groups.map((g: any) => `<div class="panel"><h3>Группа «${__cliCtx.e(g.name)}» <span class="muted small">· сыграно ${g.played} из ${g.total}</span></h3>
        ${g.missing.length ? `<div class="warn" style="margin-bottom:8px">Нет в базе РПЛ: ${g.missing.map(__cliCtx.e).join(', ')}</div>` : ''}
        <div class="wrap"><table class="idx-table"><thead><tr><th>#</th><th class="l">Клуб</th><th>И</th><th>В</th><th>Н</th><th>П</th><th>Мячи</th><th>Р</th><th>О</th><th>Форма</th></tr></thead><tbody>
        ${g.rows.map((r: any) => `<tr><td>${r.pos}</td><td class="l"><div class="t-cell">${logo(r.logo)} ${__cliCtx.e(r.name)}</div></td><td>${r.p}</td><td>${r.w}</td><td>${r.d}</td><td>${r.l}</td><td>${r.gf}–${r.ga}</td><td>${r.gd > 0 ? '+' : ''}${r.gd}</td><td><b>${r.pts}</b></td><td>${__cliCtx.e(r.form)}</td></tr>`).join('')}
        </tbody></table></div>
        <details style="margin-top:10px"><summary class="small" style="cursor:pointer">Матчи группы (${g.games.length})</summary>
          ${g.games.length ? g.games.map((m: any) => `<div class="row sp" style="padding:5px 0;border-bottom:1px solid var(--line)"><span class="small muted" style="min-width:120px">${__cliCtx.fmtD(m.date)} ${m.time || ''} · тур ${m.round}</span><span style="flex:1"><a href="#/match/${m.id}">${__cliCtx.e(m.homeName)} — ${__cliCtx.e(m.awayName)}</a></span><b>${m.status === 'done' ? m.hg + ' : ' + m.ag : '—'}</b></div>`).join('') : '<div class="empty">В календаре РПЛ пока нет очных матчей этой группы.</div>'}
        </details></div>`).join('');
  }
  else if (__cliCtx.AT === 'derbies') {
    const d = await __cliCtx.api('/derbies');
    if (renderSeq !== __cliCtx.ADMIN_RENDER_SEQ || !ab.isConnected) return;
    const opts = T.map((t: any) => `<option value="${t.id}">${__cliCtx.e(t.name)}</option>`).join('');
    ab.innerHTML = `<div class="panel"><h3>Дерби и принципиальные соперники</h3><p class="muted small">Эти пары попадают в запрос каждого матча как «ПРОТИВОСТОЯНИЕ». Если пары здесь нет, нейросеть всё равно учтёт известное ей соперничество сама, но лучше вписать важное явно.</p>
    <table><thead><tr><th class="l">Пара</th><th class="l">Название</th><th class="l">Заметка</th><th></th></tr></thead><tbody>${d.map((x: any) => `<tr>
      <td class="l">
        <div class="t-cell">
          ${x.aLogo ? `<img class="t-logo" src="${x.aLogo}" alt=""/>` : ''} ${__cliCtx.e(x.aName)} — ${x.bLogo ? `<img class="t-logo" src="${x.bLogo}" alt=""/>` : ''} ${__cliCtx.e(x.bName)}
        </div>
      </td>
      <td class="l"><b>${__cliCtx.e(x.name)}</b> ${x.principled ? '<span class="tag" style="background:#ede9fe;color:#5b21b6;border-color:#c4b5fd">не дерби</span>' : '<span class="tag derby">дерби</span>'}</td>
      <td class="l small" style="white-space:normal">${__cliCtx.e(x.note)}</td>
      <td style="white-space:nowrap"><div class="row" style="gap:6px;justify-content:flex-end"><button class="btn alt sm" data-de="${x.id}">изменить</button><button class="btn alt sm" data-dd="${x.id}">убрать</button></div></td>
    </tr>`).join('')}</tbody></table></div>
    <div class="panel"><h3>Добавить пару</h3><div class="row"><select id="da" style="flex:1">${opts}</select><select id="db" style="flex:1">${opts}</select></div><label>Название</label><input id="dn" placeholder="Например: Южное дерби"><label>Заметка для нейросети</label><input id="dt" placeholder="Почему этот матч особенный"><label style="display:flex;gap:8px;align-items:center;margin-top:8px"><input type="checkbox" id="dpr" style="width:auto"> Просто принципиальный матч (не помечать как дерби)</label><div class="row" style="margin-top:12px"><button class="btn" id="dadd">Добавить</button></div></div>`;

    const btnDadd = ab.querySelector('#dadd');
    if (btnDadd) btnDadd.onclick = async () => {
      const r = await __cliCtx.act(() => __cliCtx.api('/admin/derby', { a: __cliCtx.$('#da').value, b: __cliCtx.$('#db').value, name: __cliCtx.$('#dn').value, note: __cliCtx.$('#dt').value, principled: __cliCtx.$('#dpr').checked }), 'Добавлено');
      if (r) re();
    };
    ab.querySelectorAll('[data-de]').forEach((b: any) => b.onclick = () => {
      const item = d.find((x: any) => x.id === b.dataset.de);
      if (!item) return;
      __cliCtx.modal(`<h3>Редактировать противостояние</h3>
        <div class="small muted" style="margin-bottom:8px">${__cliCtx.e(item.aName)} — ${__cliCtx.e(item.bName)}</div>
        <label>Название</label><input id="de_name" value="${__cliCtx.e(item.name || '')}">
        <label>Описание / заметка для нейросети</label><textarea id="de_note" placeholder="Описание противостояния">${__cliCtx.e(item.note || '')}</textarea>
        <label style="display:flex;gap:8px;align-items:center;margin-top:10px">
          <input type="checkbox" id="de_pr" style="width:auto" ${item.principled ? 'checked' : ''}>
          Просто принципиальный матч (не дерби)
        </label>
        <div class="row" style="margin-top:14px;justify-content:flex-end">
          <button class="btn alt" id="de_cancel" type="button">Отмена</button>
          <button class="btn" id="de_save" type="button">Сохранить</button>
        </div>`, (mEl: any) => {
          mEl.querySelector('#de_cancel').onclick = () => mEl.remove();
          mEl.querySelector('#de_save').onclick = async () => {
            const r = await __cliCtx.act(() => __cliCtx.api('/admin/derby', {
              id: item.id,
              edit: 1,
              name: mEl.querySelector('#de_name').value,
              note: mEl.querySelector('#de_note').value,
              principled: mEl.querySelector('#de_pr').checked
            }), 'Обновлено');
            if (r) { mEl.remove(); re(); }
          };
        });
    });
    ab.querySelectorAll('[data-dd]').forEach((b: any) => b.onclick = async () => {
      await __cliCtx.act(() => __cliCtx.api('/admin/derby', { id: b.dataset.dd, delete: 1 }));
      re();
    });
  }
  else if (__cliCtx.AT === 'tournaments') {
    const campsExt = await __cliCtx.ensureCamps();
    if (!isAlive()) return;
    await campsExt.renderAdminTournamentsTab(ab, {
      api: __cliCtx.api,
      act: __cliCtx.act,
      e: __cliCtx.e,
      fmtD: __cliCtx.fmtD,
      teamLogo: __cliCtx.teamLogo,
      teamName: __cliCtx.teamName,
      toast: __cliCtx.toast,
      campsTabEnabled: !!ov?.settings?.campsTabEnabled,
      seasonBreak: ov?.seasonBreak,
      onStartSeasonBreak: (tp: any) => __cliCtx.openStartSeasonBreakModal(tp, ov?.seasonBreak, async () => {
        try { __cliCtx.S.st = await __cliCtx.api('/state'); __cliCtx.drawChrome(); } catch {}
        return re();
      }),
      onEndSeasonBreak: () => __cliCtx.openEndSeasonBreakModal(ov?.seasonBreak, async () => {
        try { __cliCtx.S.st = await __cliCtx.api('/state'); __cliCtx.drawChrome(); } catch {}
        return re();
      }),
      getTeams: () => T,
      refreshAdmin: async () => {
        try { __cliCtx.S.st = await __cliCtx.api('/state'); __cliCtx.drawChrome(); } catch {}
        return re();
      }
    });
  }
  else if (__cliCtx.AT === 'friendly') {
    const fd = await __cliCtx.api('/admin/friendly-requests');
    if (renderSeq !== __cliCtx.ADMIN_RENDER_SEQ || !ab.isConnected) return;
    const stT: Record<string, any> = { approved: '✅ Матч назначен', rejected: '❌ Отклонена', cancelled: '↩ Отозвана', expired: '⌛ Истекла' };
    const appr = (v: any) => v === 'approved' ? '✅' : v === 'rejected' ? '❌' : v === 'not_required' ? '—' : '⏳';
    const line = (r: any) => `<div class="row sp" style="gap:8px;flex-wrap:wrap"><span><b>${__cliCtx.e(r.clubName)} — ${__cliCtx.e(r.opponentName)}</b> <span class="muted small">(${__cliCtx.e(r.opponentCompName)})</span></span>${(r.isClosedFriendly || r.friendlyPrivacy === 'closed') ? '<span class="tag sm" style="background:#1e293b;color:#f8fafc;border-color:#334155;font-weight:700">🔒 Закрытый (только в боте)</span>' : '<span class="tag sm" style="background:#ecfdf5;color:#065f46;border-color:#a7f3d0">🔓 Открытый (в канал)</span>'}</div>
<div class="small" style="margin:4px 0">
  🎮 <b>Игровое:</b> ${__cliCtx.e(r.gameDate || r.date)} ${__cliCtx.e(r.gameTime || r.time)} · 
  ⏰ <b>Настоящее:</b> ${__cliCtx.e(r.realDate || r.date)} ${__cliCtx.e(r.realTime || r.time || '19:00')} МСК · 
  ${__cliCtx.e(r.venueText)}${r.venue === 'neutral' ? ` (${__cliCtx.e(r.stadium)}${r.city ? ', ' + __cliCtx.e(r.city) : ''})` : ''} · ${r.nationalType ? `📺 <b>${r.adsSpent || 100} просм. рекламы</b>` : '💶 <b>' + __cliCtx.e(r.formattedBudget) + '</b>'}
</div>
<div class="small">Условия: ${__cliCtx.e(r.conditions)}</div>
${(r.matchFormatInfo || r.subRules || r.varInfo || r.tieBreakerInfo) ? `<div class="small">⏱ Формат: <b>${__cliCtx.e((r.matchFormatInfo || __cliCtx.resolveClientMatchFormat(r)).label)}</b> · 🔄 Замены: <b>${__cliCtx.e((r.subRules || __cliCtx.resolveClientMatchSubRules(r)).label)}</b> · ⚖️ При ничьей: <b>${__cliCtx.e((r.tieBreakerInfo || __cliCtx.resolveClientTieBreakerRule(r)).shortLabel)}</b> · 📺 VAR: <b>${__cliCtx.e((r.varInfo || __cliCtx.resolveClientVarRule(r)).shortLabel)}</b></div>` : ''}
<div class="muted small">Админ: ${appr(r.adminApproval)} · Клуб-соперник: ${r.needOpponentApproval ? appr(r.opponentApproval) : (r.intraSquad ? 'не требуется (внутрикомандный)' : 'не требуется (не РПЛ)')}</div>`;
    ab.innerHTML = `
      <div class="panel">
        <div class="row sp" style="flex-wrap:wrap;gap:8px;margin-bottom:6px">
          <h3 style="margin:0">Заявки на товарищеские матчи (${fd.pending.length})</h3>
          <button class="btn sm" id="btn_clear_all_friendlies" style="background:#dc2626;color:#fff;font-weight:700">🗑️ Удалить все товарищеские матчи</button>
        </div>
        <p class="muted small">Паузы на сборные: ${fd.breaks.map((b: any) => __cliCtx.e(b.start) + ' — ' + __cliCtx.e(b.end)).join('; ') || 'нет'}</p>
        ${fd.pending.length ? fd.pending.map((r: any) => `<div class="panel" style="margin-top:10px">${line(r)}
          <div class="row" style="gap:8px;margin-top:8px">
            ${r.adminApproval === 'pending' ? `<button class="btn" data-fa-ok="${r.id}">Одобрить</button>` : '<span class="small">Вы одобрили, ждём клуб-соперника</span>'}
            <button class="btn sm" data-fa-no="${r.id}">Отклонить</button></div></div>`).join('') : '<div class="muted small">Новых заявок нет.</div>'}
      </div>
      <div class="panel" style="margin-top:12px"><h3 style="margin:0">Закрытые</h3>
        ${fd.closed.length ? fd.closed.map((r: any) => `<div class="panel" style="margin-top:8px">${line(r)}<div class="small" style="margin-top:4px">${stT[r.status] || r.status}${r.rejectReason && r.status !== 'approved' ? ' — ' + __cliCtx.e(r.rejectReason) : ''}</div></div>`).join('') : '<div class="muted small">Пока пусто.</div>'}
      </div>`;
    if (__cliCtx.$('#btn_clear_all_friendlies')) __cliCtx.$('#btn_clear_all_friendlies').onclick = () => {
      __cliCtx.confirmModal({
        title: 'Удаление товарищеских матчей',
        msg: 'Удалить все клубные товарищеские матчи из календаря и расписания?',
        okText: '🗑️ Удалить все',
        okStyle: 'background:#dc2626;color:#fff;font-weight:700',
        onOk: async () => {
          const r = await __cliCtx.act(() => __cliCtx.api('/admin/friendlies/clear', {}), (d: any) => `Удалено товарищеских матчей: ${d.deletedCount || 0}`);
          if (r) re();
        }
      });
    };
    ab.querySelectorAll('[data-fa-ok]').forEach((b: any) => b.onclick = async () => { await __cliCtx.act(() => __cliCtx.api('/admin/friendly/resolve', { id: b.dataset.faOk, action: 'approve' }), 'Одобрено'); re(); });
    ab.querySelectorAll('[data-fa-no]').forEach((b: any) => b.onclick = async () => { const comment = prompt('Причина отказа (необязательно):') || ''; await __cliCtx.act(() => __cliCtx.api('/admin/friendly/resolve', { id: b.dataset.faNo, action: 'reject', comment }), 'Отклонено'); re(); });
  }
}
