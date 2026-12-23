import type { AdminTabRuntime } from './admin_shared.ts';

export async function renderAdminTransfersBudgetTab(rt: AdminTabRuntime): Promise<void> {
  const { __cliCtx, ov, T, ab, re, renderSeq, isAlive } = rt;
  if (__cliCtx.AT === 'transfers') {
    const [compData, trqData, plData] = await Promise.all([
      __cliCtx.api('/admin/transfers/competitions').catch(() => ({ competitions: [] })),
      __cliCtx.api('/admin/transfer-requests'),
      __cliCtx.api('/admin/players?q=')
    ]);
    if (__cliCtx.AT !== 'transfers' || !isAlive()) return;
    const competitions = compData.competitions || [];
    const groups = trqData.groups || [];
    const allPlayers = (Array.isArray(plData) ? plData : (plData?.players || [])).slice().sort((a: any, b: any) => __cliCtx.RU_COLLATOR.compare(a.name || '', b.name || ''));

    const competitionsHtml = competitions.length ? `
      <div class="panel" style="background:linear-gradient(135deg, #1e1b4b, #312e81);color:#fff;border-radius:12px;padding:16px;margin-bottom:16px;box-shadow:0 8px 24px rgba(49,46,129,0.25)">
        <div class="row sp" style="flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:10px">
          <div>
            <h3 style="margin:0;color:#f8fafc;display:flex;align-items:center;gap:8px;font-size:18px">
              <span>🔥 Конкуренция за игроков</span>
              <span style="background:#ef4444;color:#fff;border-radius:999px;padding:2px 8px;font-size:12px;font-weight:700">${competitions.length}</span>
            </h3>
            <p style="margin:4px 0 0;font-size:13px;color:#c7d2fe;line-height:1.4">
              Сразу несколько клубов сделали предложения по одному футболисту. Клуб с максимальным финансовым предложением отмечен короной 👑. ИИ анализирует все предложения от лица игрока и определяет его выбор!
            </p>
          </div>
        </div>

        <div style="display:flex;flex-direction:column;gap:12px">
          ${competitions.map((c: any) => `
            <div class="panel" style="background:#ffffff;color:#0f172a;border-radius:10px;padding:14px;border:1px solid #c7d2fe">
              <div class="row sp" style="flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:8px">
                <div class="row" style="gap:8px;align-items:center">
                  <span class="tag" style="background:#4338ca;color:#fff;font-weight:700">${__cliCtx.e(c.pos)}</span>
                  <b style="font-size:17px;color:#1e1b4b">${__cliCtx.e(c.playerName)}</b>
                  <span class="muted small">${c.age ? c.age + ' лет' : ''}</span>
                  <span class="tag" style="background:#f1f5f9;color:#334155">${c.type === 'league' ? 'Чемпионат РПЛ' : 'Трансфер из Европы'} (${__cliCtx.e(c.currentClub)})</span>
                </div>
                <div style="background:#fef9c3;border:1.5px solid #facc15;padding:4px 10px;border-radius:6px;font-size:13px;color:#854d0e;font-weight:800">
                  👑 Лидер по сумме: «${__cliCtx.e(c.financialLeaderName)}» (${__cliCtx.e(c.financialLeaderFee)})
                </div>
              </div>

              <div style="margin:8px 0">
                <div class="small muted" style="font-weight:700;margin-bottom:6px">Конкурирующие предложения клубов:</div>
                <div style="display:flex;flex-direction:column;gap:6px">
                  ${c.offers.map((o: any, idx: any) => `
                    <div class="row sp" style="padding:6px 10px;background:${o.isLeader ? '#fefce8' : '#f8fafc'};border:1px solid ${o.isLeader ? '#fde047' : '#e2e8f0'};border-radius:6px;flex-wrap:wrap;gap:8px;align-items:center">
                      <div class="row" style="gap:8px;align-items:center">
                        <span class="muted small" style="font-weight:700;width:18px">${idx + 1}.</span>
                        ${o.clubLogo ? `<img class="t-logo sm" src="${o.clubLogo}" alt="" style="width:20px;height:20px">` : ''}
                        <b style="font-size:14px">${__cliCtx.e(o.clubName)}</b>
                        <span class="tag" style="background:#f1f5f9;font-weight:700">${__cliCtx.e(o.fee)}</span>
                        <span class="muted small">(${o.type === 'loan' ? 'Аренда' : o.type === 'exchange' ? '🔄 Обмен' : 'Выкуп'})</span>
                        ${o.exchangePlayerName ? `<span class="tag sm" style="background:#f5f3ff;color:#6b21a8">+ Обмен на ${__cliCtx.e(o.exchangePlayerName)}</span>` : ''}
                        ${o.isLeader ? '<span class="tag sm" style="background:#facc15;color:#713f12;font-weight:800">👑 Максимальная сумма</span>' : ''}
                      </div>
                      <div class="row" style="gap:6px;align-items:center">
                        <span class="muted small">Бюджет: €${(o.clubBudget / 1_000_000).toFixed(1)}M</span>
                        ${c.type === 'league' ? `
                          <button class="btn sm" data-adm-approve="${o.transferId}" style="background:#166534;color:#fff;font-size:11.5px;padding:3px 8px">Одобрить эту сделку ✅</button>
                        ` : `
                          <button class="btn sm" data-trq-ok="${o.requestId}" style="background:#166534;color:#fff;font-size:11.5px;padding:3px 8px">Одобрить эту сделку ✅</button>
                        `}
                      </div>
                    </div>
                  `).join('')}
                </div>
              </div>

              <div class="row sp" style="margin-top:10px;padding-top:8px;border-top:1px dashed #cbd5e1;align-items:center;flex-wrap:wrap;gap:8px">
                <button class="btn sm" data-comp-ai="${c.id}" data-type="${c.type}" data-pid="${c.pid || ''}" data-key="${c.nameKey || ''}" style="background:#4f46e5;color:#fff;display:flex;align-items:center;gap:6px">
                  🤖 Спросить у ИИ: Анализ всех предложений и выбор игрока
                </button>
                <span class="muted small">При одобрении одной сделки остальные заявки на игрока отклоняются автоматически</span>
              </div>

              <div id="ai_comp_${c.id}">${__cliCtx.renderCompetitionAiBlock(c.aiVerdict)}</div>
            </div>
          `).join('')}
        </div>
      </div>
    ` : '';

    const admTw = ov.transferWindow || { isOpen: true, canEdit: true, inGracePeriod: false, currentRound: 0, label: 'Трансферное окно открыто', reason: '' };
    const twBg = admTw.isOpen ? '#f0fdf4' : (admTw.inGracePeriod ? '#fffbeb' : '#fef2f2');
    const twBorder = admTw.isOpen ? '#86efac' : (admTw.inGracePeriod ? '#fcd34d' : '#fca5a5');
    ab.innerHTML = `
      <div class="panel" style="background:${twBg};border:1.5px solid ${twBorder};margin-bottom:14px">
        <div class="row sp" style="flex-wrap:wrap;gap:10px;align-items:center">
          <div>
            <div style="font-weight:800;font-size:15px">🪟 Трансферное окно и окно заявки на сезон</div>
            <div class="small muted" style="margin-top:3px">Статус: <b>${__cliCtx.e(admTw.label)}</b> · Текущий тур РПЛ: <b>${admTw.currentRound || 0}</b>. После закрытия окна клубы могут менять заявку ещё в течение 2 туров.</div>
          </div>
          <div class="row" style="gap:8px">
            <button class="btn sm" id="tw_open" style="background:#15803d;color:#fff" ${admTw.isOpen ? 'disabled' : ''}>🟢 Открыть трансферное окно</button>
            <button class="btn sm alt" id="tw_close" ${!admTw.isOpen ? 'disabled' : ''}>🔒 Закрыть трансферное окно</button>
          </div>
        </div>
      </div>
      <div class="row sp" style="flex-wrap:wrap;gap:10px;margin-bottom:14px;background:#fef2f2;border:1.5px solid #fca5a5;padding:12px 14px;border-radius:8px">
        <div>
          <div style="font-weight:800;color:#991b1b;font-size:15px">Очистка трансферных предложений</div>
          <div class="small" style="color:#7f1d1d;margin-top:2px">Удаляет все заявки на трансферы из Европы, предложения за рубеж и неподтверждённые предложения между клубами. История проведённых трансферов остаётся.</div>
        </div>
        <button class="btn sm" id="btn_clear_offers" style="background:#dc2626;color:#fff;font-weight:800">🗑️ Удалить все трансферные предложения</button>
      </div>
      ${competitionsHtml}

      <div class="panel" id="adm_trq_panel">
        <h3>Заявки на трансфер из Европы от клубов (сгруппированы по клубам)</h3>
        <p class="muted small">Каждая заявка содержит параметры, найденные нейросетью. Нажмите «Спросить у ИИ» для отдельной заявки или проверьте все заявки клуба разом.</p>
        <div id="adm_trq_wrap"></div>
      </div>

      <div class="panel" id="adm_fo_panel" style="border:1.5px solid #bfdbfe;background:#f8fbff">
        <div class="row sp" style="flex-wrap:wrap;gap:8px;align-items:center">
          <div>
            <h3 style="margin:0">🌍 Зарубежные предложения клубам (из Европы и за рубеж)</h3>
            <p class="muted small" style="margin:4px 0 0">Предложения от европейских и зарубежных клубов по игрокам лиги (скаутинг, аренды, продажи) и решения скаутов.</p>
          </div>
          <span class="tag" style="background:#dbeafe;color:#1e40af;font-weight:700">Всего: ${(ov.foreignOffers || []).length}</span>
        </div>
        <div id="adm_fo_wrap" style="margin-top:10px"></div>
      </div>

      <div class="panel">
        <h3>Прямой трансфер игрока (с указанием суммы и сохранением статистики)</h3>
        <p class="muted small">Назначьте трансфер или аренду игрока. Обязательно указывается сумма сделки. Если это трансфер или аренда между клубами РПЛ, запрос поступит и администратору, и владельцу клуба-продавца (сделка состоится только при согласии обоих). Вы также можете провести трансфер принудительно.</p>
        <div class="row" style="gap:10px;flex-wrap:wrap;align-items:flex-end">
          <div style="flex:1 1 420px;min-width:340px;max-width:100%">
            <label class="small muted">Игрок</label>
            <div class="sug" style="margin-bottom:6px">
              <input id="dt_psearch" placeholder="Начните вводить имя или фамилию игрока..." autocomplete="off" style="width:100%;color:#0f172a;background:#fff;font-size:14px">
              <div class="list" id="dt_plist" hidden></div>
            </div>
            <select id="dt_pid" style="width:100%;min-width:340px;font-size:14px;color:#0f172a;background:#fff">
              ${allPlayers.map((p: any) => `<option value="${p.id}">${__cliCtx.e(p.name)} — ${p.pos}, ${__cliCtx.e(p.team || __cliCtx.teamName(p.teamId))}</option>`).join('')}
            </select>
          </div>
          <div style="align-self:center;font-weight:bold;padding-top:14px">→</div>
          <div style="flex:1.5;min-width:180px">
            <label class="small muted">Куда переходит</label>
            <select id="dt_to" style="width:100%">
              ${T.map((t: any) => `<option value="${t.id}">${__cliCtx.e(t.name)} (${t.comp.toUpperCase()})</option>`).join('')}
            </select>
          </div>
          <div style="flex:1.2;min-width:160px">
            <label class="small muted">Тип сделки</label>
            <select id="dt_type" style="width:100%">
              <option value="direct">Прямой трансфер</option>
              <option value="loan_0.5">Аренда (0.5 года)</option>
              <option value="loan_1">Аренда (1 год)</option>
              <option value="loan_1.5">Аренда (1.5 года)</option>
              <option value="loan_2">Аренда (2 года)</option>
              <option value="loan_mandatory_rpl">🛡️ Аренда с обязательным выкупом</option>
            </select>
          </div>
          <div id="dt_loan_until_wrap" style="display:none;flex:1;min-width:165px">
            <label class="small muted" title="Расчёт по игровому времени">Аренда до (игр. время)</label>
            <input type="date" id="dt_loan_until" value="${__cliCtx.defaultLoanUntil('loan_1')}" style="width:100%">
          </div>
          <div style="flex:1.2;min-width:180px">
            <label class="small muted">Sell-on clause (0–90%)</label>
            <div style="display:flex;align-items:center;gap:6px">
              <input type="number" id="dt_sell_on" min="0" max="90" step="1" value="0" placeholder="0-90%" style="width:75px">
              <span class="small muted" style="font-weight:700">%</span>
              <div class="row" style="gap:3px">
                <button type="button" class="btn alt sm" style="padding:2px 6px;font-size:11px" onclick="$('#dt_sell_on').value=15">15%</button>
                <button type="button" class="btn alt sm" style="padding:2px 6px;font-size:11px" onclick="$('#dt_sell_on').value=20">20%</button>
                <button type="button" class="btn alt sm" style="padding:2px 6px;font-size:11px" onclick="$('#dt_sell_on').value=30">30%</button>
              </div>
            </div>
          </div>
          <div style="flex:1.4;min-width:190px">
            <label class="small muted">Сумма сделки (млн €)</label>
            <input id="dt_fee" inputmode="decimal" value="1" placeholder="Напр. 1 (= 1 млн €)" style="width:100%">
            <div id="dt_fee_hint" class="fee-hint"></div>
            ${__cliCtx.feeQuickChipsHtml('dt_fee')}
          </div>
          <div style="flex:2;min-width:240px">
            <label class="small muted">Комментарий к трансферу (необязательно)</label>
            <input id="dt_comment" maxlength="280" placeholder="Пусто = автоматический комментарий (по уровню клубов и роли игрока)" style="width:100%">
          </div>
          <div style="flex:1.4;min-width:180px;align-self:center;padding-top:14px">
            <label style="cursor:pointer;display:flex;align-items:center;gap:6px;font-size:12px;font-weight:600;margin:0">
              <input type="checkbox" id="dt_force" style="width:auto"> ⚡ Принудительно без ожидания клуба
            </label>
          </div>
          <div style="align-self:center;padding-top:14px">
            <button class="btn" id="dt_go">Оформить сделку</button>
          </div>
        </div>

        <div id="dt_complex_wrap" style="display:none;margin-top:10px;padding:12px 14px;background:#fffbeb;border:1px solid #fde68a;border-radius:8px">
          <div class="row sp" style="flex-wrap:wrap;gap:8px;align-items:flex-start">
            <label style="cursor:pointer;display:flex;align-items:center;gap:6px;font-size:13.5px;font-weight:700;color:#92400e;margin:0;padding-top:4px">
              <input type="checkbox" id="dt_mandatory_rpl" style="width:auto"> 🛡️ Аренда с обязательным правом выкупа
            </label>
            <div id="dt_buyout_wrap" style="display:flex;flex-direction:column;gap:2px;min-width:170px">
              <div style="display:flex;align-items:center;gap:6px">
                <span class="small muted" style="font-weight:600">Выкуп (млн €):</span>
                <input id="dt_buyout_fee" inputmode="decimal" placeholder="Напр. 1" value="1" style="width:110px;padding:4px 8px;font-size:13px">
              </div>
              <div id="dt_buyout_hint" class="fee-hint"></div>
            </div>
          </div>
          <div style="margin-top:8px">
            <label class="small muted" style="display:block;margin-bottom:4px;font-weight:600;color:#78350f">
              Условие обязательного выкупа (любое условие):
            </label>
            <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
              <input id="dt_condition" list="dt_cond_presets" placeholder="Введите условие (напр. Сохранение прописки в РПЛ, выход в еврокубки, от 15 матчей...)" value="Сохранение прописки в РПЛ" style="flex:1;min-width:260px;padding:5px 8px;font-size:13px">
              <datalist id="dt_cond_presets">
                <option value="Сохранение прописки в РПЛ">
                <option value="Выход в еврокубки / топ-4">
                <option value="Сыграно от 15 матчей в сезоне">
                <option value="Забито не менее 10 мячей">
                <option value="Безусловный обязательный выкуп по окончании сезона">
              </datalist>
            </div>
            <div class="row" style="gap:4px;margin-top:5px;flex-wrap:wrap">
              <span class="small muted" style="font-size:11px">Пресеты:</span>
              <button type="button" class="btn alt sm" style="padding:1px 6px;font-size:11px" onclick="$('#dt_condition').value='Сохранение прописки в РПЛ'">В РПЛ</button>
              <button type="button" class="btn alt sm" style="padding:1px 6px;font-size:11px" onclick="$('#dt_condition').value='Выход в топ-4'">Топ-4</button>
              <button type="button" class="btn alt sm" style="padding:1px 6px;font-size:11px" onclick="$('#dt_condition').value='Сыграно от 15 матчей'">От 15 матчей</button>
              <button type="button" class="btn alt sm" style="padding:1px 6px;font-size:11px" onclick="$('#dt_condition').value='Безусловный выкуп'">Безусловный</button>
            </div>
          </div>
        </div>
      </div>

      <div class="panel">
        <h3>Проверить состав на реализм (ИИ)</h3>
        <p class="muted small">Нейросеть проверит состав выбранного клуба на реализм (например, наличие нереалистичных суперзвёзд) и укажет, что исправить.</p>
        <div class="row" style="gap:8px">
          <select id="cs_tid" style="flex:1;max-width:280px">
            ${T.map((t: any) => `<option value="${t.id}">${__cliCtx.e(t.name)} (${t.comp.toUpperCase()})</option>`).join('')}
          </select>
          <button class="btn" id="cs_go">Проверить состав</button>
        </div>
        <div id="cs_out" style="margin-top:10px"></div>
      </div>

      <div class="panel" id="adm_rpl_tr_panel">
        <div class="row sp" style="flex-wrap:wrap;gap:8px">
          <div>
            <h3 style="margin:0">Трансферы и переходы РПЛ</h3>
            <p class="muted small" style="margin:4px 0 0">
              Сделки между клубами РПЛ требуют обоюдного согласия: администратора лиги и владельца клуба-продавца. Ниже показано решение клуба, а также доступен совет спортивного ИИ-аналитика. Поддерживаются денежные трансферы, аренды и обмены игроками.
            </p>
          </div>
          <span class="tag" style="background:#e0f2fe;color:#0369a1;font-weight:bold">Всего сделок: ${(ov.allTransfers || ov.transfers || []).length}</span>
        </div>
        <div id="adm_rpl_tr_wrap" style="margin-top:12px"></div>
      </div>`;

    const allEuroReqs = groups.flatMap((g: any) => g.requests || []);
    const euroStatusOf = (st: any) => (st === 'approved' || st === 'rejected' || st === 'scheduled') ? st : 'pending';
    const euroCounts = {
      pending: allEuroReqs.filter((r: any) => euroStatusOf(r.status) === 'pending').length,
      scheduled: allEuroReqs.filter((r: any) => euroStatusOf(r.status) === 'scheduled').length,
      approved: allEuroReqs.filter((r: any) => euroStatusOf(r.status) === 'approved').length,
      rejected: allEuroReqs.filter((r: any) => euroStatusOf(r.status) === 'rejected').length
    };
    const renderAdminEuroRequests = () => {
      const wrap = document.getElementById('adm_trq_wrap');
      if (!wrap) return;
      const filteredGroups = groups
        .map((g: any) => ({ ...g, requests: (g.requests || []).filter((r: any) => euroStatusOf(r.status) === __cliCtx.ADM_TRQ_TAB) }))
        .filter((g: any) => g.requests.length > 0);
      const emptyMsg = __cliCtx.ADM_TRQ_TAB === 'approved'
        ? 'Подтверждённых заявок на трансферы из Европы пока нет.'
        : __cliCtx.ADM_TRQ_TAB === 'scheduled'
        ? 'Одобренных заявок из Европы в ожидании открытия ТО пока нет.'
        : __cliCtx.ADM_TRQ_TAB === 'rejected'
        ? 'Отклонённых заявок на трансферы из Европы пока нет.'
        : 'Ожидающих заявок на трансферы из Европы пока нет.';

      wrap.innerHTML = `
        <div class="tabs" style="margin:10px 0 12px">
          <button type="button" data-trq-tab="pending" class="${__cliCtx.ADM_TRQ_TAB === 'pending' ? 'on' : ''}">⏳ Ожидающие (${euroCounts.pending})</button>
          <button type="button" data-trq-tab="scheduled" class="${__cliCtx.ADM_TRQ_TAB === 'scheduled' ? 'on' : ''}">🗓️ Ждут ТО (${euroCounts.scheduled})</button>
          <button type="button" data-trq-tab="approved" class="${__cliCtx.ADM_TRQ_TAB === 'approved' ? 'on' : ''}">✅ Подтверждённые (${euroCounts.approved})</button>
          <button type="button" data-trq-tab="rejected" class="${__cliCtx.ADM_TRQ_TAB === 'rejected' ? 'on' : ''}">❌ Отклонённые (${euroCounts.rejected})</button>
        </div>
        ${filteredGroups.length ? filteredGroups.map((g: any) => `
          <div class="panel" style="margin-top:10px;border:1px solid var(--line)">
            <div class="row sp" style="margin-bottom:8px;flex-wrap:wrap;gap:8px;align-items:center">
              <div class="row" style="gap:8px;align-items:center">
                ${g.clubLogo ? `<img class="t-logo sm" src="${g.clubLogo}" alt="">` : ''}
                <b style="font-size:16px">${__cliCtx.e(g.clubName)}</b>
                <span class="tag">${g.comp.toUpperCase()}</span>
                <span class="muted small">Заявок: ${g.requests.length}</span>
              </div>
              ${__cliCtx.ADM_TRQ_TAB === 'pending' && g.requests.length ? `<button class="btn sm" data-ai-club="${g.clubId}">🤖 Проверить все заявки клуба с помощью ИИ (${g.requests.length})</button>` : ''}
            </div>
            <div id="ai_res_${g.clubId}"></div>
            ${g.requests.map((r: any) => `
              <div style="padding:10px 0;border-top:1px solid var(--line)">
                <div class="row sp" style="flex-wrap:wrap;gap:8px;align-items:center">
                  <div style="flex:1">
                    <div class="row" style="gap:6px;align-items:center;flex-wrap:wrap">
                      <b style="font-size:15px">${__cliCtx.e(r.playerName)}</b>
                      <span class="tag">${r.pos}</span>
                      <span class="muted small">${r.age} л. · ${__cliCtx.e(r.nationality)}</span>
                      <span class="muted small">из европейского клуба <b>${__cliCtx.e(r.fromClub)}</b></span>
                      <span class="tag" style="background:#fef3c7;color:#92400e;font-weight:800">${__cliCtx.e(r.fee)}</span>
                      <span class="tag sm">${(r.transferType === 'loan' || r.transferType === 'loan_mandatory_rpl') ? `Аренда${r.loanUntil ? ' до ' + __cliCtx.fmtRuDate(r.loanUntil) : ''}` : 'Покупка'}</span>
                    </div>
                    ${r.marketValue ? `<div class="muted small" style="margin-top:2px">Ориентир рыночной стоимости: <b>${__cliCtx.e(r.marketValue)}</b></div>` : ''}
                    ${r.status === 'rejected' && r.rejectReason ? `<div class="small" style="color:#991b1b;margin-top:3px">Причина: ${__cliCtx.e(r.rejectReason)}</div>` : ''}
                  </div>
                  <div class="row" style="gap:6px">
                    <button class="btn sm alt" data-trq-ai="${r.id}" style="display:flex;align-items:center;gap:4px">🤖 Спросить у ИИ</button>
                    ${r.status === 'pending'
                      ? `<button class="btn sm" data-trq-ok="${r.id}">Одобрить ✅</button><button class="btn alt sm" data-trq-no="${r.id}">Отклонить ❌</button>`
                      : r.status === 'scheduled'
                      ? `<span class="tag" style="background:#e0f2fe;color:#0369a1;font-weight:700">🗓️ Ждёт открытия ТО</span><button class="btn alt sm" data-trq-no="${r.id}">Отклонить ❌</button>`
                      : `<span class="tag" style="background:${r.status === 'approved' ? '#dcfce7;color:#166534' : '#fee2e2;color:#991b1b'};font-weight:700">${r.status === 'approved' ? '✅ Подтверждено' : '❌ Отклонено'}</span>`}
                  </div>
                </div>
                <div id="ai_trq_${r.id}">${__cliCtx.renderEuropeanAiVerdict(r.aiVerdict)}</div>
              </div>
            `).join('')}
          </div>
        `).join('') : `<div class="empty">${emptyMsg}</div>`}
      `;

      wrap.querySelectorAll('[data-trq-tab]').forEach((btn: any) => btn.onclick = () => {
        __cliCtx.ADM_TRQ_TAB = btn.dataset.trqTab;
        renderAdminEuroRequests();
      });
      wrap.querySelectorAll('[data-trq-ai]').forEach((b: any) => b.onclick = async () => {
        const reqId = b.dataset.trqAi;
        const targetDiv = document.getElementById('ai_trq_' + reqId);
        const prevHtml = targetDiv ? targetDiv.innerHTML : '';
        if (targetDiv) targetDiv.innerHTML = '<div class="muted small" style="margin-top:6px">⏳ ИИ анализирует реалистичность трансфера из Европы, бюджет и риски...</div>';
        const r = await __cliCtx.act(() => __cliCtx.api('/admin/transfer-requests/check-ai', { requestId: reqId }), 'Проверка ИИ завершена');
        if (!r) {
          if (targetDiv) targetDiv.innerHTML = prevHtml;
          return;
        }
        const checked = (r.results || r.requests)?.[0];
        if (checked?.aiVerdict && targetDiv) {
          targetDiv.innerHTML = __cliCtx.renderEuropeanAiVerdict(checked.aiVerdict);
        } else {
          re();
        }
      });
      wrap.querySelectorAll('[data-ai-club]').forEach((b: any) => b.onclick = async () => {
        const clubId = b.dataset.aiClub;
        const r = await __cliCtx.act(() => __cliCtx.api('/admin/transfer-requests/check-ai', { clubId }), 'Проверка всех заявок клуба завершена');
        if (r) re();
      });
      wrap.querySelectorAll('[data-trq-ok]').forEach((b: any) => b.onclick = async () => {
        await __cliCtx.act(() => __cliCtx.api('/admin/transfer-requests/resolve', { requestId: b.dataset.trqOk, action: 'approve' }), (res: any) => res?.message || 'Трансфер одобрен');
        re();
      });
      wrap.querySelectorAll('[data-trq-no]').forEach((b: any) => b.onclick = async () => {
        await __cliCtx.act(() => __cliCtx.api('/admin/transfer-requests/resolve', { requestId: b.dataset.trqNo, action: 'reject' }), (res: any) => res?.message || 'Заявка отклонена');
        re();
      });
    };
    renderAdminEuroRequests();

    const allForeignOffers = Array.isArray(ov.foreignOffers) ? ov.foreignOffers : [];
    const foStatusOf = (st: any) => st === 'accepted' ? 'accepted' : st === 'scheduled' ? 'scheduled' : (st === 'rejected' || st === 'withdrawn') ? 'rejected' : 'pending';
    const foCounts = {
      pending: allForeignOffers.filter((o: any) => foStatusOf(o.status) === 'pending').length,
      scheduled: allForeignOffers.filter((o: any) => foStatusOf(o.status) === 'scheduled').length,
      accepted: allForeignOffers.filter((o: any) => foStatusOf(o.status) === 'accepted').length,
      rejected: allForeignOffers.filter((o: any) => foStatusOf(o.status) === 'rejected').length,
    };
    const renderAdminForeignOffers = () => {
      const wrap = document.getElementById('adm_fo_wrap');
      if (!wrap) return;
      const list = allForeignOffers.filter((o: any) => foStatusOf(o.status) === __cliCtx.ADM_FO_TAB);
      const scoutDecs = Array.isArray(ov.foreignScoutDecisions) ? ov.foreignScoutDecisions : [];
      const emptyMsg = __cliCtx.ADM_FO_TAB === 'accepted'
        ? 'Принятых зарубежных предложений пока нет.'
        : __cliCtx.ADM_FO_TAB === 'scheduled'
        ? 'Согласованных зарубежных предложений в ожидании открытия ТО пока нет.'
        : __cliCtx.ADM_FO_TAB === 'rejected'
        ? 'Отклонённых или отозванных зарубежных предложений пока нет.'
        : 'Ожидающих предложений из Европы и зарубежных клубов сейчас нет.';
      wrap.innerHTML = `
        <div class="tabs" style="margin:4px 0 12px">
          <button type="button" data-fo-tab="pending" class="${__cliCtx.ADM_FO_TAB === 'pending' ? 'on' : ''}">⏳ Ожидающие (${foCounts.pending})</button>
          <button type="button" data-fo-tab="scheduled" class="${__cliCtx.ADM_FO_TAB === 'scheduled' ? 'on' : ''}">🗓️ Ждут ТО (${foCounts.scheduled})</button>
          <button type="button" data-fo-tab="accepted" class="${__cliCtx.ADM_FO_TAB === 'accepted' ? 'on' : ''}">✅ Принятые (${foCounts.accepted})</button>
          <button type="button" data-fo-tab="rejected" class="${__cliCtx.ADM_FO_TAB === 'rejected' ? 'on' : ''}">❌ Отклонённые / отозванные (${foCounts.rejected})</button>
        </div>
        ${list.length ? `<div style="display:flex;flex-direction:column;gap:8px">${list.map((o: any) => `
          <div style="padding:10px 12px;background:#fff;border:1px solid #cbd5e1;border-radius:8px">
            <div class="row sp" style="flex-wrap:wrap;gap:8px;align-items:center">
              <div class="row" style="gap:8px;align-items:center;flex-wrap:wrap">
                ${o.clubLogo ? `<img class="t-logo sm" src="${o.clubLogo}" alt="">` : ''}
                <b>${__cliCtx.e(o.clubName || __cliCtx.teamName(o.clubId))}</b>
                <span style="color:var(--muted)">→</span>
                <b>${__cliCtx.e(o.playerName)}</b>
                <span class="tag sm">${__cliCtx.e(o.pos || '')}</span>
                <span>в</span>
                <b>${o.buyerFlag ? `${__cliCtx.e(o.buyerFlag)} ` : '🌍 '}${__cliCtx.e(o.buyerClub)}</b>
                <span class="muted small">(${__cliCtx.e(o.buyerCountry || 'Европа')}${o.buyerLeague ? ` · ${__cliCtx.e(o.buyerLeague)}` : ''})</span>
                <span class="tag" style="background:#fef3c7;color:#92400e;font-weight:800">${__cliCtx.e(o.fee || '')}</span>
                <span class="tag sm" style="background:#e0f2fe;color:#0369a1">${o.type === 'loan' ? `Аренда${o.loanDurationLabel ? ` (${__cliCtx.e(o.loanDurationLabel)})` : ''}` : 'Покупка'}</span>
              </div>
              <div class="row" style="gap:6px;align-items:center">
                ${o.status === 'pending' ? `
                  <button type="button" class="btn sm" data-adm-fo-ok="${o.id}">✅ Провести</button>
                  <button type="button" class="btn sm alt" data-adm-fo-no="${o.id}">❌ Отклонить</button>
                ` : o.status === 'scheduled' ? `
                  <span class="tag" style="background:#e0f2fe;color:#0369a1;font-weight:700">🗓️ Ждёт открытия ТО</span>
                  <button type="button" class="btn sm alt" data-adm-fo-no="${o.id}">❌ Отклонить</button>
                ` : `
                  <span class="tag" style="background:${o.status === 'accepted' ? '#dcfce7;color:#166534' : o.status === 'withdrawn' ? '#ffedd5;color:#9a3412' : '#fee2e2;color:#991b1b'};font-weight:700">
                    ${o.status === 'accepted' ? '✅ Принято' : o.status === 'withdrawn' ? '🚫 Отозвано' : '❌ Отклонено'}
                  </span>
                `}
              </div>
            </div>
            ${(o.triggerReason || o.scoutReport) ? `<div class="small muted" style="margin-top:5px;line-height:1.4">${__cliCtx.e(o.triggerReason || o.scoutReport)}</div>` : ''}
            ${o.wageOffer ? `<div class="small muted" style="margin-top:3px">Зарплата в новом клубе: <b>${__cliCtx.e(o.wageOffer)}</b>${o.date ? ` · ${new Date(o.date).toLocaleDateString('ru-RU')}` : ''}</div>` : ''}
          </div>
        `).join('')}</div>` : `<div class="empty">${emptyMsg}</div>`}
        ${scoutDecs.length ? `
          <details style="margin-top:10px">
            <summary class="small muted" style="cursor:pointer;font-weight:700">🚫 Отказы зарубежных скаутов (${scoutDecs.length})</summary>
            <div style="display:flex;flex-direction:column;gap:6px;margin-top:8px">
              ${scoutDecs.slice(0, 10).map((d: any) => `
                <div class="small" style="padding:6px 10px;background:#fff7ed;border:1px solid #fed7aa;border-radius:6px">
                  <b>${__cliCtx.e(d.foreignClubName)}</b> ${__cliCtx.e(d.foreignFlag || '')} (${__cliCtx.e(d.foreignCountry || '')}) → <b>${__cliCtx.e(d.playerName)}</b>: ${__cliCtx.e(d.reason || '')}
                </div>
              `).join('')}
            </div>
          </details>
        ` : ''}
      `;
      wrap.querySelectorAll('[data-fo-tab]').forEach((btn: any) => btn.onclick = () => {
        __cliCtx.ADM_FO_TAB = btn.dataset.foTab;
        renderAdminForeignOffers();
      });
      wrap.querySelectorAll('[data-adm-fo-ok]').forEach((b: any) => b.onclick = async () => {
        const r = await __cliCtx.act(() => __cliCtx.api('/admin/foreign-offer/respond', { offerId: b.dataset.admFoOk, action: 'accept' }), (res: any) => res?.message || 'Зарубежный трансфер проведён');
        if (r) re();
      });
      wrap.querySelectorAll('[data-adm-fo-no]').forEach((b: any) => b.onclick = async () => {
        const r = await __cliCtx.act(() => __cliCtx.api('/admin/foreign-offer/respond', { offerId: b.dataset.admFoNo, action: 'reject' }), (res: any) => res?.message || 'Предложение отклонено');
        if (r) re();
      });
    };
    renderAdminForeignOffers();

    const allRplTr = ov.allTransfers || ov.transfers || [];
    const rplStatusOf = (st: any) => (st === 'approved' || st === 'rejected' || st === 'scheduled') ? st : 'pending';
    const isForeignTr = (t: any) => !!(t && (t.isForeign || String(t.id || '').startsWith('tr_trq_') || String(t.id || '').startsWith('tr_fo_') || String(t.id || '').startsWith('tr_in_') || !t.to));
    const rplCounts = {
      pending: allRplTr.filter((t: any) => rplStatusOf(t.status) === 'pending').length,
      scheduled: allRplTr.filter((t: any) => rplStatusOf(t.status) === 'scheduled').length,
      approved: allRplTr.filter((t: any) => rplStatusOf(t.status) === 'approved').length,
      rejected: allRplTr.filter((t: any) => rplStatusOf(t.status) === 'rejected').length,
      foreign: allRplTr.filter((t: any) => isForeignTr(t)).length
    };
    const renderAdminRplTransfers = () => {
      const wrap = document.getElementById('adm_rpl_tr_wrap');
      if (!wrap) return;
      const filtered = __cliCtx.ADM_RPL_TR_TAB === 'foreign'
        ? allRplTr.filter((t: any) => isForeignTr(t))
        : allRplTr.filter((t: any) => rplStatusOf(t.status) === __cliCtx.ADM_RPL_TR_TAB);
      const emptyMsg = __cliCtx.ADM_RPL_TR_TAB === 'foreign'
        ? 'Зарубежных трансферов пока нет'
        : __cliCtx.ADM_RPL_TR_TAB === 'scheduled'
        ? 'Одобренных трансферов в ожидании открытия ТО пока нет'
        : __cliCtx.ADM_RPL_TR_TAB === 'approved'
        ? 'Подтверждённых трансферов пока нет'
        : __cliCtx.ADM_RPL_TR_TAB === 'rejected'
        ? 'Отклонённых трансферов пока нет'
        : 'Ожидающих трансферных заявок нет';

      wrap.innerHTML = `
        <div class="tabs" style="margin:0 0 12px;flex-wrap:wrap">
          <button type="button" data-rpl-tr-tab="pending" class="${__cliCtx.ADM_RPL_TR_TAB === 'pending' ? 'on' : ''}">⏳ Ожидающие (${rplCounts.pending})</button>
          <button type="button" data-rpl-tr-tab="scheduled" class="${__cliCtx.ADM_RPL_TR_TAB === 'scheduled' ? 'on' : ''}">🗓️ Ждут ТО (${rplCounts.scheduled})</button>
          <button type="button" data-rpl-tr-tab="approved" class="${__cliCtx.ADM_RPL_TR_TAB === 'approved' ? 'on' : ''}">✅ Подтверждённые (${rplCounts.approved})</button>
          <button type="button" data-rpl-tr-tab="rejected" class="${__cliCtx.ADM_RPL_TR_TAB === 'rejected' ? 'on' : ''}">❌ Отклонённые (${rplCounts.rejected})</button>
          <button type="button" data-rpl-tr-tab="foreign" class="${__cliCtx.ADM_RPL_TR_TAB === 'foreign' ? 'on' : ''}">🌍 Зарубежные / из Европы (${rplCounts.foreign})</button>
        </div>
        <div style="display:flex;flex-direction:column;gap:12px">
          ${filtered.length ? filtered.map((t: any) => {
            const isRpl = t.isRplToRpl;
            const isForeign = isForeignTr(t);
            const isForeignInbound = isForeign && (!t.from || t.foreignDirection === 'inbound' || String(t.id || '').startsWith('tr_trq_') || String(t.id || '').startsWith('tr_in_'));
            const isExchange = t.type === 'exchange';
            const isFreeAgent = t.type === 'free_agent';
            const adminStatusBadge = t.adminApproval === 'approved'
              ? '<span class="tag" style="background:#dcfce7;color:#166534;font-weight:600">✅ Администратор: Одобрено</span>'
              : t.adminApproval === 'rejected'
              ? '<span class="tag" style="background:#fee2e2;color:#991b1b;font-weight:600">❌ Администратор: Отклонено</span>'
              : '<span class="tag" style="background:#fef3c7;color:#92400e;font-weight:600">⏳ Администратор: Ожидает решения</span>';

            const clubStatusBadge = isRpl
              ? (t.clubApproval === 'approved'
                ? `<span class="tag" style="background:#dcfce7;color:#166534;font-weight:600">✅ Клуб «${__cliCtx.e(t.fromName || __cliCtx.teamName(t.from))}»: Согласился</span>`
                : t.clubApproval === 'rejected'
                ? `<span class="tag" style="background:#fee2e2;color:#991b1b;font-weight:600">❌ Клуб «${__cliCtx.e(t.fromName || __cliCtx.teamName(t.from))}»: Отклонил</span>`
                : `<span class="tag" style="background:#fef3c7;color:#92400e;font-weight:600">⏳ Клуб «${__cliCtx.e(t.fromName || __cliCtx.teamName(t.from))}»: Ожидает ответа владельца</span>`)
              : isFreeAgent
              ? '<span class="tag" style="background:#f0fdf4;color:#166534">🆓 Свободный агент (без клуба)</span>'
              : isForeign
              ? `<span class="tag" style="background:#dbeafe;color:#1e40af;font-weight:700">${t.buyerFlag ? __cliCtx.e(t.buyerFlag) + ' ' : '🌍 '}${isForeignInbound ? 'Из Европы / зарубежного клуба' : `За рубеж${t.buyerCountry ? ' (' + __cliCtx.e(t.buyerCountry) + ')' : ''}`}</span>`
              : '<span class="tag muted">Клуб: Внешний переход</span>';

            const finalStatusBadge = t.status === 'approved'
              ? '<span class="tag" style="background:#22c55e;color:#fff;font-weight:700">Завершён ✅</span>'
              : t.status === 'scheduled'
              ? '<span class="tag" style="background:#0284c7;color:#fff;font-weight:700">🗓️ Одобрен · ждёт ТО</span>'
              : t.status === 'rejected'
              ? '<span class="tag" style="background:#ef4444;color:#fff;font-weight:700">Отклонён ❌</span>'
              : '<span class="tag" style="background:#f59e0b;color:#fff;font-weight:700">Ожидает согласования</span>';

            return `
              <div class="panel" style="border:1.5px solid ${isExchange ? '#c4b5fd' : isForeign ? '#93c5fd' : isFreeAgent ? '#86efac' : 'var(--line)'};padding:12px 14px;border-radius:10px;background:#ffffff">
                <div class="row sp" style="flex-wrap:wrap;gap:10px;align-items:center">
                  <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
                    <span style="font-size:16px;font-weight:700">${__cliCtx.e(t.pName || t.playerName)}</span>
                    <span class="tag">${__cliCtx.e(t.pos || 'Игрок')}</span>
                    <span class="tag" style="background:${isExchange ? '#7c3aed;color:#fff' : isForeign ? '#dbeafe;color:#1e40af' : isFreeAgent ? '#dcfce7;color:#166534' : '#f1f5f9'};font-weight:600">
                      ${isExchange ? '🔄 Обмен игроками' : isFreeAgent ? '🆓 Свободный агент' : (t.type === 'loan' || t.type === 'loan_mandatory_rpl') ? `🔄 Аренда${t.loanUntil ? ' до ' + __cliCtx.fmtRuDate(t.loanUntil) : ''}` : isForeign ? '🌍 Зарубежный трансфер' : '📦 Трансфер'}
                    </span>
                    <span class="tag" style="background:#fef3c7;color:#92400e;font-weight:800;font-size:13px">💰 ${__cliCtx.e(t.fee || 'По договоренности')}</span>
                    ${isRpl ? '<span class="tag" style="background:#e0f2fe;color:#0369a1;font-weight:700">РПЛ / ФНЛ (Двойное одобрение)</span>' : ''}
                    ${(t.mandatoryBuyoutOnRplRetention || t.mandatoryBuyout) ? `<span class="tag sm" style="background:#fffbeb;color:#92400e;font-weight:700;border:1px solid #fde68a">🛡️ Выкуп (${__cliCtx.e(t.loanCondition || 'при сохранении в РПЛ')})</span>` : ''}
                    ${t.sellOnPercent ? `<span class="tag sm" style="background:#f5f3ff;color:#6b21a8;font-weight:700;border:1px solid #ddd6fe">🏷️ Sell-on ${t.sellOnPercent}%</span>` : ''}
                  </div>
                  <div>${finalStatusBadge}</div>
                </div>

                ${isExchange ? `
                  <div style="background:#f5f3ff;border:1px solid #ddd6fe;padding:8px 12px;border-radius:6px;margin:8px 0;font-size:13.5px;color:#5b21b6">
                    🔄 <b>Условия обмена:</b> ${__cliCtx.e(t.fromName || __cliCtx.teamName(t.from))} отдает <b>${__cliCtx.e(t.pName)}</b> (${t.pos}) в обмен на <b>${__cliCtx.e(t.exchangePName || 'Игрок')}</b> (${__cliCtx.e(t.exchangePos || 'Игрок')}) из ${__cliCtx.e(t.toName || __cliCtx.teamName(t.to))}${t.fee && t.fee !== '€0' ? ` с доплатой <b>${__cliCtx.e(t.fee)}</b>` : ' без доплаты'}.
                  </div>
                ` : ''}

                ${(t.mandatoryBuyoutOnRplRetention || t.mandatoryBuyout) ? `
                  <div style="background:#fffbeb;border:1px solid #fde68a;padding:8px 12px;border-radius:6px;margin:8px 0;font-size:13px;color:#92400e;font-weight:600">
                    🛡️ <b>Сложный механизм:</b> Аренда с обязательным правом выкупа за <b>${__cliCtx.e(t.buyoutFee || '€8.0M')}</b> при условии: «<b>${__cliCtx.e(t.loanCondition || 'Сохранение прописки в РПЛ')}</b>».
                  </div>
                ` : ''}

                ${t.sellOnPercent ? `
                  <div style="background:#f5f3ff;border:1px solid #ddd6fe;padding:8px 12px;border-radius:6px;margin:8px 0;font-size:13px;color:#6b21a8;font-weight:600">
                    🏷️ <b>Пункт о перепродаже:</b> Бывший клуб ${__cliCtx.e(t.sellOnClubName || 'продавца')} получает <b>${t.sellOnPercent}%</b> с суммы будущей перепродажи футболиста (sell-on clause).
                  </div>
                ` : ''}

                <div class="row sp" style="margin-top:8px;padding-top:8px;border-top:1px solid var(--line);flex-wrap:wrap;gap:8px">
                  <div style="display:flex;align-items:center;gap:8px">
                    ${t.fromLogo ? `<img class="t-logo sm" src="${t.fromLogo}" alt="">` : (isForeignInbound ? '<span>🌍</span>' : '')}
                    <b>${__cliCtx.e(t.fromName || __cliCtx.teamName(t.from))}</b>
                    <span style="color:var(--muted);font-weight:bold">→</span>
                    ${t.toLogo ? `<img class="t-logo sm" src="${t.toLogo}" alt="">` : (isForeign && !isForeignInbound ? `<span>${__cliCtx.e(t.buyerFlag || '🌍')}</span>` : '')}
                    <b>${__cliCtx.e(t.toName || __cliCtx.teamName(t.to))}</b>
                    ${t.buyerCountry ? `<span class="muted small">(${__cliCtx.e(t.buyerCountry)})</span>` : ''}
                    ${t.note ? `<span class="muted small">(${__cliCtx.e(t.note)})</span>` : ''}
                  </div>
                  <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
                    ${adminStatusBadge}
                    ${clubStatusBadge}
                  </div>
                </div>

                ${t.comment ? `
                  <div class="small" style="margin-top:8px;background:#eff6ff;padding:7px 12px;border-radius:6px;color:#1e3a8a;border:1px solid #bfdbfe;line-height:1.4">
                    <b>💬 Комментарий:</b> ${__cliCtx.e(t.comment)}
                  </div>
                ` : ''}

                ${t.statsForNewClub ? `
                  <div class="small" style="margin-top:8px;background:#f8fafc;padding:6px 12px;border-radius:6px;color:#334155;border:1px solid #e2e8f0">
                    <b style="color:#059669">⚡ Польза новому клубу:</b> ${__cliCtx.e(t.statsForNewClub.summary || '')} (Игр: ${t.statsForNewClub.matches || 0}, голов: ${t.statsForNewClub.goals || 0}, ассистов: ${t.statsForNewClub.assists || 0}, ср. оценка: ${Number(t.statsForNewClub.rating || 0).toFixed(2)})
                  </div>
                ` : ''}

                ${t.status === 'rejected' && t.rejectReason ? `<div class="small" style="color:#991b1b;margin-top:6px">Причина отказа: ${__cliCtx.e(t.rejectReason)}</div>` : ''}

                <div class="row sp" style="margin-top:10px;gap:8px;flex-wrap:wrap;align-items:center">
                  <div class="row" style="gap:6px;flex-wrap:wrap">
                    <button class="btn sm alt" data-ai-advice="${t.id}" style="display:flex;align-items:center;gap:4px">
                      🤖 Спросить совет у ИИ
                    </button>
                    ${t.status === 'pending' && (t.adminApproval !== 'approved' || (isForeign && t.foreignOfferId)) ? `
                      <button class="btn sm" data-adm-approve="${t.id}">${isForeign && t.foreignOfferId ? '✅ Провести зарубежный трансфер' : '✅ Одобрить от админа'}</button>
                    ` : ''}
                    ${(t.status === 'pending' || t.status === 'scheduled') ? `
                      <button class="btn sm alt" data-adm-reject="${t.id}">❌ Отклонить</button>
                    ` : ''}
                    ${t.status === 'pending' && isRpl && t.clubApproval !== 'approved' ? `
                      <button class="btn sm" style="background:#ea580c;color:#fff" data-adm-force="${t.id}" title="Принудительно провести трансфер без ожидания согласия клуба">⚡ Принудительно</button>
                    ` : ''}
                  </div>
                  <div class="small muted">${t.date ? new Date(t.date).toLocaleDateString('ru-RU') : ''}</div>
                </div>

                <div id="ai_adv_${t.id}">${__cliCtx.renderAiAdviceBlock(t.aiAdvice)}</div>
              </div>
            `;
          }).join('') : `<div class="empty">${emptyMsg}</div>`}
        </div>
      `;

      wrap.querySelectorAll('[data-rpl-tr-tab]').forEach((btn: any) => btn.onclick = () => {
        __cliCtx.ADM_RPL_TR_TAB = btn.dataset.rplTrTab;
        renderAdminRplTransfers();
      });
      wrap.querySelectorAll('[data-ai-advice]').forEach((b: any) => b.onclick = async () => {
        const transferId = b.dataset.aiAdvice;
        const targetDiv = document.getElementById('ai_adv_' + transferId);
        const prevHtml = targetDiv ? targetDiv.innerHTML : '';
        if (targetDiv) targetDiv.innerHTML = '<div class="muted small" style="margin-top:8px">⏳ ИИ анализирует трансфер, справедливую цену и риски...</div>';
        const r = await __cliCtx.act(() => __cliCtx.api('/admin/transfer/ai-advice', { transferId }), 'ИИ сформировал рекомендацию');
        if (!r) {
          if (targetDiv) targetDiv.innerHTML = prevHtml;
          return;
        }
        if (r.advice && targetDiv) {
          targetDiv.innerHTML = __cliCtx.renderAiAdviceBlock(r.advice);
        } else {
          re();
        }
      });
      wrap.querySelectorAll('[data-adm-approve]').forEach((b: any) => b.onclick = async () => {
        const transferId = b.dataset.admApprove;
        const r = await __cliCtx.act(() => __cliCtx.api('/admin/transfer/respond', { transferId, action: 'approve' }), (res: any) => res?.message || 'Одобрено');
        if (r) re();
      });
      wrap.querySelectorAll('[data-adm-reject]').forEach((b: any) => b.onclick = async () => {
        const transferId = b.dataset.admReject;
        const r = await __cliCtx.act(() => __cliCtx.api('/admin/transfer/respond', { transferId, action: 'reject' }), (res: any) => res?.message || 'Сделка отклонена');
        if (r) re();
      });
      wrap.querySelectorAll('[data-adm-force]').forEach((b: any) => b.onclick = async () => {
        const transferId = b.dataset.admForce;
        const r = await __cliCtx.act(() => __cliCtx.api('/admin/transfer/respond', { transferId, action: 'approve', force: true }), (res: any) => res?.message || 'Сделка завершена принудительно');
        if (r) re();
      });
    };
    renderAdminRplTransfers();

    ab.querySelectorAll('[data-comp-ai]').forEach((b: any) => b.onclick = async () => {
      const compId = b.dataset.compAi;
      const type = b.dataset.type;
      const pid = b.dataset.pid;
      const nameKey = b.dataset.key;
      const targetDiv = document.getElementById('ai_comp_' + compId);
      const prevHtml = targetDiv ? targetDiv.innerHTML : '';
      if (targetDiv) targetDiv.innerHTML = '<div class="muted small" style="margin-top:8px">⏳ ИИ оценивает все предложения, спортивную мотивацию и выбор футболиста...</div>';
      const r = await __cliCtx.act(() => __cliCtx.api('/admin/transfers/competition-ai', { competitionId: compId, type, pid, nameKey }), 'ИИ оценил конкуренцию');
      if (!r) {
        if (targetDiv) targetDiv.innerHTML = prevHtml;
        return;
      }
      if (r.aiVerdict && targetDiv) {
        targetDiv.innerHTML = __cliCtx.renderCompetitionAiBlock(r.aiVerdict);
      } else {
        re();
      }
    });

    const btnClearOffers = __cliCtx.$('#btn_clear_offers');
    if (btnClearOffers) btnClearOffers.onclick = async () => {
      if (!confirm('Удалить ВСЕ трансферные предложения (заявки из Европы, предложения за рубеж и неподтверждённые предложения между клубами)? Это действие нельзя отменить.')) return;
      const r = await __cliCtx.act(() => __cliCtx.api('/admin/transfers/clear-offers', {}), (r: any) => r.message);
      if (r) re();
    };

    ab.querySelectorAll('[data-trq-ai]').forEach((b: any) => b.onclick = async () => {
      const reqId = b.dataset.trqAi;
      const targetDiv = document.getElementById('ai_trq_' + reqId);
      const prevHtml = targetDiv ? targetDiv.innerHTML : '';
      if (targetDiv) targetDiv.innerHTML = '<div class="muted small" style="margin-top:6px">⏳ ИИ анализирует реалистичность трансфера из Европы, бюджет и риски...</div>';
      const r = await __cliCtx.act(() => __cliCtx.api('/admin/transfer-requests/check-ai', { requestId: reqId }), 'Проверка ИИ завершена');
      if (!r) {
        if (targetDiv) targetDiv.innerHTML = prevHtml;
        return;
      }
      const checked = (r.results || r.requests)?.[0];
      if (checked?.aiVerdict && targetDiv) {
        targetDiv.innerHTML = __cliCtx.renderEuropeanAiVerdict(checked.aiVerdict);
      } else {
        re();
      }
    });

    // ── заявки клубов на смену главного тренера и покупку штаба ──
    {
      const [so, cr] = await Promise.all([
        __cliCtx.api('/admin/staff-offers').catch(() => ({ pending: [], history: [] })),
        __cliCtx.api('/admin/coach-requests').catch(() => ({ pending: [], history: [] }))
      ]);
      const ap = (v: any) => v === 'approved' ? '✅' : v === 'rejected' ? '❌' : v === 'not_required' ? '—' : '⏳';
      const card = (o: any) => `
        <div class="panel" style="margin-top:8px" data-so="${__cliCtx.e(o.id)}">
          <div><b>${__cliCtx.e(o.toName)}</b> → <b>${__cliCtx.e(o.staffName)}</b> <span class="muted small">(${__cliCtx.e(o.roleTitle)}, из «${__cliCtx.e(o.fromName)}»)</span></div>
          <div class="small" style="margin-top:3px">Компенсация: <b>${__cliCtx.e(o.fee)}</b>${o.note ? ' · ' + __cliCtx.e(o.note) : ''}${o.replaces?.length ? ` · <span style="color:#991b1b">освободит должность: ${__cliCtx.e(o.replaces.join(', '))}</span>` : ''}</div>
          ${o.leavesVacancy ? '<div class="small" style="color:#991b1b;margin-top:3px">⚠ У клуба-продавца опустеет обязательная должность</div>' : ''}
          <div class="small muted" style="margin-top:4px">Клуб-продавец: ${ap(o.clubApproval)} · Админ: ${ap(o.adminApproval)}</div>
          <div class="row" style="gap:8px;margin-top:8px;flex-wrap:wrap">
            <button class="btn sm so-ok">Одобрить</button>
            ${o.needClub && o.clubApproval !== 'approved' ? '<button class="btn sm so-force" title="Одобрить за клуб-продавца">Одобрить принудительно</button>' : ''}
            <button class="btn sm warn so-no">Отклонить</button>
          </div>
        </div>`;
      const crCard = (r: any) => `
        <div class="panel" style="margin-top:8px;background:#fffbeb;border:1px solid #fcd34d" data-creq="${__cliCtx.e(r.id)}">
          <div><b>${__cliCtx.e(r.clubName)}</b> → замена (${__cliCtx.e(r.roleTitle || 'Главный тренер')}): <b>${__cliCtx.e(r.name)}</b> <span class="muted small">(${r.age ? r.age + ' л., ' : ''}${__cliCtx.e(r.nationality || 'гражданство не указано')})</span></div>
          <div class="small muted" style="margin-top:3px">Текущий специалист: <b>${__cliCtx.e(r.currentCoachName || 'Не назначен')}</b> (остаётся до одобрения)</div>
          ${r.brief ? `<div class="small" style="margin-top:3px">📝 ${__cliCtx.e(r.brief)}</div>` : ''}
          <div class="row" style="gap:8px;margin-top:8px;flex-wrap:wrap">
            <input class="creq-reason" placeholder="Причина отказа (если отклонить)" style="width:200px;font-size:12px">
            <button class="btn sm creq-ok">✅ Одобрить замену</button>
            <button class="btn sm warn creq-no">❌ Отклонить</button>
          </div>
        </div>`;
      ab.insertAdjacentHTML('afterbegin', `
        ${(cr.pending || []).length ? `
        <div class="panel" style="margin-bottom:14px;border:1px solid #f59e0b">
          <h3 style="margin:0">👔 Заявки на замену тренеров и штаба (${cr.pending.length})</h3>
          ${cr.pending.map(crCard).join('')}
        </div>` : ''}
        <div class="panel" style="margin-bottom:14px">
          <h3 style="margin:0">🧑‍🏫 Заявки на тренеров и штаб${so.pending.length ? ` (${so.pending.length})` : ''}</h3>
          ${so.pending.length ? so.pending.map(card).join('') : '<p class="muted small" style="margin:6px 0 0">Новых заявок нет.</p>'}
        </div>`);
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
      ab.querySelectorAll('[data-so]').forEach((box: any) => {
        const offerId = box.dataset.so;
        const go = (action: any, force?: any, okMsg?: any) => async () => {
          const r = await __cliCtx.act(() => __cliCtx.api('/admin/staff-offer/respond', { offerId, action, force }), (x: any) => x.message || okMsg);
          if (r) re();
        };
        box.querySelector('.so-ok').onclick = go('approve', false);
        const f = box.querySelector('.so-force'); if (f) f.onclick = go('approve', true);
        box.querySelector('.so-no').onclick = go('reject', false);
      });
    }

    __cliCtx.$('#tw_open') && (__cliCtx.$('#tw_open').onclick = async () => {
      const r = await __cliCtx.act(() => __cliCtx.api('/admin/transfer-window', { action: 'open' }), (res: any) => res?.message || 'Трансферное окно открыто');
      if (r) re();
    });
    __cliCtx.$('#tw_close') && (__cliCtx.$('#tw_close').onclick = async () => {
      const r = await __cliCtx.act(() => __cliCtx.api('/admin/transfer-window', { action: 'close' }), (res: any) => res?.message || 'Трансферное окно закрыто (действует льгота 2 тура)');
      if (r) re();
    });
    ab.querySelectorAll('[data-ai-club]').forEach((b: any) => b.onclick = async () => {
      const clubId = b.dataset.aiClub;
      const r = await __cliCtx.act(() => __cliCtx.api('/admin/transfer-requests/check-ai', { clubId }), 'Проверка всех заявок клуба завершена');
      if (r) re();
    });
    ab.querySelectorAll('[data-trq-ok]').forEach((b: any) => b.onclick = async () => {
      await __cliCtx.act(() => __cliCtx.api('/admin/transfer-requests/resolve', { requestId: b.dataset.trqOk, action: 'approve' }), (res: any) => res?.message || 'Трансфер одобрен');
      re();
    });
    ab.querySelectorAll('[data-trq-no]').forEach((b: any) => b.onclick = async () => {
      await __cliCtx.act(() => __cliCtx.api('/admin/transfer-requests/resolve', { requestId: b.dataset.trqNo, action: 'reject' }), (res: any) => res?.message || 'Заявка отклонена');
      re();
    });
    __cliCtx.bindFeeWidget(ab, '#dt_fee', '#dt_fee_hint');
    __cliCtx.bindFeeWidget(ab, '#dt_buyout_fee', '#dt_buyout_hint');

    const dtType = __cliCtx.$('#dt_type');
    const dtComplexWrap = __cliCtx.$('#dt_complex_wrap');
    const dtChkMandatory = __cliCtx.$('#dt_mandatory_rpl');
    const dtLoanWrap = __cliCtx.$('#dt_loan_until_wrap');
    const dtLoanInp = __cliCtx.$('#dt_loan_until');
    const syncDtLoanVisibility = () => {
      const v = dtType?.value || 'direct';
      const isLn = v.includes('loan') || !!dtChkMandatory?.checked;
      if (dtLoanWrap) dtLoanWrap.style.display = isLn ? 'block' : 'none';
      if (isLn && dtLoanInp) dtLoanInp.value = __cliCtx.defaultLoanUntil(v);
    };
    if (dtType) {
      dtType.onchange = () => {
        if (dtType.value === 'loan_mandatory_rpl') {
          if (dtComplexWrap) dtComplexWrap.style.display = 'block';
          if (dtChkMandatory) dtChkMandatory.checked = true;
        } else {
          if (dtComplexWrap) dtComplexWrap.style.display = dtChkMandatory?.checked ? 'block' : 'none';
        }
        syncDtLoanVisibility();
      };
    }
    if (dtChkMandatory && dtComplexWrap) {
      dtChkMandatory.onchange = () => {
        if (dtChkMandatory.checked && dtType && dtType.value !== 'loan_mandatory_rpl') {
          dtType.value = 'loan_mandatory_rpl';
        }
        syncDtLoanVisibility();
      };
    }
    syncDtLoanVisibility();

    const dtPsearch = __cliCtx.$('#dt_psearch');
    const dtPlist = __cliCtx.$('#dt_plist');
    const dtPid = __cliCtx.$('#dt_pid');
    if (dtPsearch && dtPlist && dtPid) {
      let dtSearchTimer: any;
      const formatOpt = (p: any) => `${p.name} — ${p.pos}, ${p.team || __cliCtx.teamName(p.teamId)}`;
      const syncSelectOptions = (list: any, preserveId?: any) => {
        const currentVal = preserveId || dtPid.value;
        dtPid.innerHTML = list.length
          ? list.map((p: any) => `<option value="${p.id}">${__cliCtx.e(formatOpt(p))}</option>`).join('')
          : '<option value="">Игроки не найдены</option>';
        if (currentVal && list.some((p: any) => p.id === currentVal)) {
          dtPid.value = currentVal;
        } else if (list.length) {
          dtPid.value = list[0].id;
        }
      };
      const renderDtList = (list: any) => {
        if (!list.length) {
          dtPlist.innerHTML = '<div style="color:#64748b;cursor:default">Игроки по запросу не найдены</div>';
          dtPlist.hidden = false;
          return;
        }
        dtPlist.innerHTML = list.slice(0, 40).map((p: any) => `
          <div data-id="${p.id}" data-name="${__cliCtx.e(p.name)}" data-pos="${__cliCtx.e(p.pos)}" data-team="${__cliCtx.e(p.team || __cliCtx.teamName(p.teamId))}" style="display:flex;align-items:center;justify-content:space-between;gap:14px">
            <span style="font-weight:700;color:#0f172a">${__cliCtx.e(p.name)}</span>
            <span class="muted small" style="white-space:nowrap">${__cliCtx.e(p.pos)} · ${__cliCtx.e(p.team || __cliCtx.teamName(p.teamId))}${p.age ? ` · ${p.age} л.` : ''}</span>
          </div>
        `).join('');
        dtPlist.hidden = false;
      };
      dtPsearch.oninput = () => {
        const q = dtPsearch.value.trim();
        clearTimeout(dtSearchTimer);
        if (!q) {
          dtPlist.hidden = true;
          syncSelectOptions(allPlayers);
          return;
        }
        const ql = q.toLowerCase();
        const localMatches = allPlayers.filter((p: any) => (p.name || '').toLowerCase().includes(ql) || (p.team || __cliCtx.teamName(p.teamId) || '').toLowerCase().includes(ql));
        renderDtList(localMatches);
        syncSelectOptions(localMatches);
        dtSearchTimer = setTimeout(async () => {
          try {
            const res = await __cliCtx.api('/admin/players?q=' + encodeURIComponent(q));
            const remote = (Array.isArray(res) ? res : (res?.players || [])).slice().sort((a: any, b: any) => (a.name || '').localeCompare(b.name || '', 'ru'));
            if (dtPsearch.value.trim() === q) {
              const mergedMap = new Map();
              remote.forEach((p: any) => mergedMap.set(p.id, p));
              localMatches.forEach((p: any) => { if (!mergedMap.has(p.id)) mergedMap.set(p.id, p); });
              const merged = Array.from(mergedMap.values());
              renderDtList(merged);
              syncSelectOptions(merged);
            }
          } catch (_: any) {}
        }, 160);
      };
      dtPsearch.onfocus = () => {
        if (dtPsearch.value.trim()) dtPsearch.oninput();
      };
      dtPsearch.onkeydown = (ev: any) => {
        if (ev.key === 'Escape') dtPlist.hidden = true;
      };
      dtPlist.onclick = (ev: any) => {
        const row = ev.target.closest('[data-id]');
        if (!row) return;
        const pid = row.dataset.id;
        const pname = row.dataset.name || '';
        const ppos = row.dataset.pos || '';
        const pteam = row.dataset.team || '';
        if (!Array.from(dtPid.options).some((o: any) => o.value === pid)) {
          const opt = document.createElement('option');
          opt.value = pid;
          opt.textContent = `${pname} — ${ppos}, ${pteam}`;
          dtPid.prepend(opt);
        }
        dtPid.value = pid;
        dtPsearch.value = pname;
        dtPlist.hidden = true;
      };
      const onDocClick = (ev: any) => {
        if (!document.contains(dtPlist)) {
          document.removeEventListener('click', onDocClick);
          return;
        }
        if (!ev.target.closest('#dt_psearch') && !ev.target.closest('#dt_plist')) {
          dtPlist.hidden = true;
        }
      };
      document.addEventListener('click', onDocClick);
    }

    const dtGoBtn = __cliCtx.$('#dt_go');
    if (dtGoBtn) dtGoBtn.onclick = async () => {
      const transferType = __cliCtx.$('#dt_type')?.value || 'transfer';
      const feeRaw = __cliCtx.$('#dt_fee')?.value?.trim() || '';
      const feeMln = __cliCtx.parseFeeToMillions(feeRaw);
      if (!feeRaw || !Number.isFinite(feeMln)) return __cliCtx.toast('Укажите сумму сделки (например: 1 = €1 000 000, или 0)');
      const fee = __cliCtx.formatFeeMillions(feeMln);
      const force = !!__cliCtx.$('#dt_force')?.checked;
      const mandatoryBuyout = !!(__cliCtx.$('#dt_mandatory_rpl')?.checked || transferType === 'loan_mandatory_rpl');
      let buyoutFee = fee;
      if (mandatoryBuyout) {
        const bRaw = __cliCtx.$('#dt_buyout_fee')?.value?.trim() || '';
        const bMln = bRaw ? __cliCtx.parseFeeToMillions(bRaw) : feeMln;
        if (bRaw && !Number.isFinite(bMln)) return __cliCtx.toast('Укажите корректную сумму выкупа (например: 1 = €1 000 000)');
        buyoutFee = __cliCtx.formatFeeMillions(bMln);
      }
      const loanCondition = __cliCtx.$('#dt_condition')?.value || 'Сохранение прописки в РПЛ';
      let sellOnPercent = Number(__cliCtx.$('#dt_sell_on')?.value || 0);
      if (sellOnPercent > 90) {
        __cliCtx.toast('Максимальный процент перепродажи — 90%');
        sellOnPercent = 90;
        if (__cliCtx.$('#dt_sell_on')) __cliCtx.$('#dt_sell_on').value = 90;
      }
      if (sellOnPercent < 0) sellOnPercent = 0;

      const isDtLoan = transferType.includes('loan') || mandatoryBuyout;
      const dtLoanUntil = isDtLoan ? (__cliCtx.$('#dt_loan_until')?.value?.trim() || __cliCtx.defaultLoanUntil(transferType)) : undefined;
      const dtComment = __cliCtx.$('#dt_comment')?.value?.trim() || undefined;
      const r = await __cliCtx.act(() => __cliCtx.api('/admin/transfer/direct', {
        pid: __cliCtx.$('#dt_pid')?.value,
        toTeamId: __cliCtx.$('#dt_to')?.value,
        transferType,
        loanUntil: dtLoanUntil,
        fee,
        force,
        mandatoryBuyout,
        buyoutFee,
        loanCondition,
        sellOnPercent,
        ...(dtComment ? { comment: dtComment } : {})
      }), (res: any) => res?.message || 'Трансфер зарегистрирован');
      if (r) re();
    };
    const csGoBtn = __cliCtx.$('#cs_go');
    if (csGoBtn) csGoBtn.onclick = async () => {
      const r = await __cliCtx.act(() => __cliCtx.api('/admin/check-squad', { teamId: __cliCtx.$('#cs_tid')?.value }));
      if (!r || !__cliCtx.$('#cs_out')) return;
      __cliCtx.$('#cs_out').innerHTML = `<div class="panel" style="background:${r.realistic ? '#f0fdf4' : '#fef2f2'}">
        <b>${r.realistic ? '✅ Состав реалистичен' : '⚠️ Найдены замечания'}</b>
        <p style="margin:6px 0">${__cliCtx.e(r.summary)}</p>
        ${r.flaggedPlayers?.length ? `<ul>${r.flaggedPlayers.map((p: any) => `<li><b>${__cliCtx.e(p.name)}</b>: ${__cliCtx.e(p.reason)} <i>(${__cliCtx.e(p.suggestion)})</i></li>`).join('')}</ul>` : ''}
      </div>`;
    };
    ab.querySelectorAll('[data-ai-advice]').forEach((b: any) => b.onclick = async () => {
      const transferId = b.dataset.aiAdvice;
      const targetDiv = document.getElementById('ai_adv_' + transferId);
      const prevHtml = targetDiv ? targetDiv.innerHTML : '';
      if (targetDiv) targetDiv.innerHTML = '<div class="muted small" style="margin-top:8px">⏳ ИИ анализирует трансфер, справедливую цену и риски...</div>';
      const r = await __cliCtx.act(() => __cliCtx.api('/admin/transfer/ai-advice', { transferId }), 'ИИ сформировал рекомендацию');
      if (!r) {
        if (targetDiv) targetDiv.innerHTML = prevHtml;
        return;
      }
      if (r.advice && targetDiv) {
        targetDiv.innerHTML = __cliCtx.renderAiAdviceBlock(r.advice);
      } else {
        re();
      }
    });
    ab.querySelectorAll('[data-adm-approve]').forEach((b: any) => b.onclick = async () => {
      const transferId = b.dataset.admApprove;
      const r = await __cliCtx.act(() => __cliCtx.api('/admin/transfer/respond', { transferId, action: 'approve' }), (res: any) => res?.message || 'Одобрено');
      if (r) re();
    });
    ab.querySelectorAll('[data-adm-reject]').forEach((b: any) => b.onclick = async () => {
      const transferId = b.dataset.admReject;
      const r = await __cliCtx.act(() => __cliCtx.api('/admin/transfer/respond', { transferId, action: 'reject' }), (res: any) => res?.message || 'Сделка отклонена');
      if (r) re();
    });
    ab.querySelectorAll('[data-adm-force]').forEach((b: any) => b.onclick = async () => {
      const transferId = b.dataset.admForce;
      const r = await __cliCtx.act(() => __cliCtx.api('/admin/transfer/respond', { transferId, action: 'approve', force: true }), (res: any) => res?.message || 'Сделка завершена принудительно');
      if (r) re();
    });
    ab.querySelectorAll('[data-ap]').forEach((b: any) => b.onclick = async () => { await __cliCtx.act(() => __cliCtx.api('/admin/transfer', { id: b.dataset.ap, approve: 1 }), (res: any) => res?.message || 'Одобрено'); re(); });
    ab.querySelectorAll('[data-rj]').forEach((b: any) => b.onclick = async () => { await __cliCtx.act(() => __cliCtx.api('/admin/transfer', { id: b.dataset.rj }), (res: any) => res?.message || 'Отклонено'); re(); });
  }
  else if (__cliCtx.AT === 'budget') {
    const bData = await __cliCtx.api('/admin/budgets');
    if (renderSeq !== __cliCtx.ADMIN_RENDER_SEQ || !ab.isConnected) return;
    const bTeams = bData.teams || [];
    const bHistory = bData.history || [];
    const rplScale = bData.rplScale || [];
    const fnlScale = bData.fnlScale || [];
    const cupScale = bData.cupScale || {};
    const rplStandings = bData.rplStandings || [];
    const fnlStandings = bData.fnlStandings || [];
    const cupSuggestions = bData.cupSuggestions || [];

    const rplTeams = bTeams.filter((t: any) => t.comp === 'rpl');
    const fnlTeams = bTeams.filter((t: any) => t.comp === 'fnl');
    const otherTeams = bTeams.filter((t: any) => t.comp !== 'rpl' && t.comp !== 'fnl');

    let prizeTab = window.__adminBudgetPrizeTab || 'rpl';
    let teamFilterComp = window.__adminBudgetCompFilter || 'rpl';
    let cupCompFilter = window.__adminBudgetCupFilter || 'all';
    let histFilterComp = window.__adminBudgetHistFilter || 'all';
    let teamSearchQuery = '';

    function calcLeagueKpi(compScope: any) {
      const pool = compScope === 'fnl'
        ? fnlTeams
        : compScope === 'all'
          ? [...rplTeams, ...fnlTeams]
          : rplTeams;
      const total = pool.reduce((a: any, b: any) => a + (b.budget || 0), 0);
      const avg = pool.length ? Math.round(total / pool.length) : 0;
      const richest = pool.length ? [...pool].sort((a: any, b: any) => (b.budget || 0) - (a.budget || 0))[0] : null;
      const titleSuffix = compScope === 'fnl' ? 'ФНЛ' : (compScope === 'all' ? 'РПЛ и ФНЛ' : 'РПЛ');
      const divDesc = compScope === 'fnl'
        ? `Все ${pool.length} клубов Первой лиги`
        : compScope === 'all'
          ? `${rplTeams.length} клубов РПЛ + ${fnlTeams.length} клубов ФНЛ`
          : `Все ${pool.length} клубов Премьер-Лиги`;
      return { total, avg, richest, titleSuffix, divDesc };
    }

    function renderBudgetView(preserveSearchFocus: any = false) {
      window.__adminBudgetPrizeTab = prizeTab;
      window.__adminBudgetCompFilter = teamFilterComp;
      window.__adminBudgetCupFilter = cupCompFilter;
      window.__adminBudgetHistFilter = histFilterComp;

      const kpi = calcLeagueKpi(teamFilterComp);
      const filteredTeams = bTeams.filter((t: any) => {
        if (teamFilterComp !== 'all' && t.comp !== teamFilterComp) return false;
        if (teamSearchQuery && !t.name.toLowerCase().includes(teamSearchQuery.toLowerCase())) return false;
        return true;
      });
      const filteredHistory = bHistory.filter((h: any) => {
        if (histFilterComp === 'all') return true;
        const hComp = h.comp || bTeams.find((t: any) => t.id === h.teamId)?.comp || '';
        return hComp === histFilterComp;
      });

      ab.innerHTML = `
        <div class="row sp" style="flex-wrap:wrap;gap:10px;margin-bottom:12px">
          <div class="tabs" style="margin:0">
            <button type="button" class="${teamFilterComp === 'rpl' ? 'on' : ''}" data-bleague="rpl" style="padding:6px 14px;font-weight:700">🏆 РПЛ (${rplTeams.length})</button>
            <button type="button" class="${teamFilterComp === 'fnl' ? 'on' : ''}" data-bleague="fnl" style="padding:6px 14px;font-weight:700">🥈 Первая лига ФНЛ (${fnlTeams.length})</button>
            <button type="button" class="${teamFilterComp === 'all' ? 'on' : ''}" data-bleague="all" style="padding:6px 14px;font-weight:700">🌐 Все лиги (${bTeams.length})</button>
          </div>
        </div>

        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px;margin-bottom:16px">
          <div class="panel" style="background:#f0fdf4;border:1px solid #86efac;padding:14px;border-radius:10px">
            <div class="muted small" style="color:#166534;font-weight:600">Суммарный фонд ${__cliCtx.e(kpi.titleSuffix)}</div>
            <div style="font-size:24px;font-weight:800;color:#14532d;margin-top:4px">€${(kpi.total / 1_000_000).toFixed(1)}M</div>
            <div class="small muted">${__cliCtx.e(kpi.divDesc)}</div>
          </div>
          <div class="panel" style="background:#eff6ff;border:1px solid #93c5fd;padding:14px;border-radius:10px">
            <div class="muted small" style="color:#1e40af;font-weight:600">Средний бюджет клуба ${__cliCtx.e(kpi.titleSuffix)}</div>
            <div style="font-size:24px;font-weight:800;color:#1e3a8a;margin-top:4px">€${(kpi.avg / 1_000_000).toFixed(1)}M</div>
            <div class="small muted">Среднее по выбранной лиге</div>
          </div>
          <div class="panel" style="background:#fffbeb;border:1px solid #fde68a;padding:14px;border-radius:10px">
            <div class="muted small" style="color:#92400e;font-weight:600">Лидер по финансам (${__cliCtx.e(kpi.titleSuffix)})</div>
            <div style="font-size:22px;font-weight:800;color:#78350f;margin-top:4px;display:flex;align-items:center;gap:6px">
              ${kpi.richest?.logo ? `<img class="t-logo sm" src="${kpi.richest.logo}" alt="">` : ''}
              ${__cliCtx.e(kpi.richest?.name || '—')}
            </div>
            <div class="small muted">Баланс: €${((kpi.richest?.budget || 0) / 1_000_000).toFixed(1)}M</div>
          </div>
        </div>

        <div class="panel" style="border:2px solid #22c55e;box-shadow:0 4px 15px rgba(34,197,94,0.08);margin-bottom:18px">
          <div class="row sp" style="flex-wrap:wrap;gap:10px;margin-bottom:12px;border-bottom:1px solid var(--line);padding-bottom:10px">
            <div>
              <h3 style="margin:0;color:#166534;display:flex;align-items:center;gap:8px">
                <span>🏆</span> Таблица распределения призовых (конец сезона)
              </h3>
              <p class="muted small" style="margin:4px 0 0">
                Заполните итоговые места клубов в РПЛ, ФНЛ и Кубке России. Можно расставить клубы вручную или автозаполнением по текущей таблице. <b>Начисление средств произойдёт после подтверждения по кнопке «Начислить призовые».</b>
              </p>
            </div>
            <div class="tabs" style="margin:0;flex-wrap:wrap">
              <button type="button" id="tab_prz_rpl" class="${prizeTab === 'rpl' ? 'on' : ''}" style="padding:6px 12px;font-weight:700">🏆 Чемпионат РПЛ (${rplScale.length})</button>
              <button type="button" id="tab_prz_fnl" class="${prizeTab === 'fnl' ? 'on' : ''}" style="padding:6px 12px;font-weight:700">🥈 Первая лига ФНЛ (${fnlScale.length})</button>
              <button type="button" id="tab_prz_cup" class="${prizeTab === 'cup' ? 'on' : ''}" style="padding:6px 12px;font-weight:700">🍷 Кубок России</button>
            </div>
          </div>

          <div id="prz_rpl_box" style="display:${prizeTab === 'rpl' ? 'block' : 'none'}">
            <div class="row sp" style="margin-bottom:12px;flex-wrap:wrap;gap:8px">
              <div class="small muted">
                Шкала призовых РПЛ: от <b>€13,0 млн</b> (1 место) до <b>€3,4 млн</b> (16 место).
              </div>
              <button type="button" class="btn sm alt" id="btn_autofill_rpl" style="font-weight:700;display:flex;align-items:center;gap:6px">
                ⚡ Заполнить по текущей таблице РПЛ
              </button>
            </div>

            <div class="wrap">
              <table style="font-size:13px">
                <thead>
                  <tr>
                    <th style="width:50px;text-align:center">Место</th>
                    <th class="l" style="width:220px">Статус / Награда</th>
                    <th class="l">Клуб (выберите или измените)</th>
                    <th style="width:160px">Призовые (€)</th>
                    <th class="l" style="width:140px">Сумма в млн €</th>
                  </tr>
                </thead>
                <tbody>
                  ${rplScale.map((item: any) => {
                    const defaultTeamId = rplStandings[item.place - 1]?.teamId || (rplTeams[item.place - 1]?.id || '');
                    return `
                      <tr>
                        <td style="font-weight:800;text-align:center;font-size:14px">${item.place}</td>
                        <td class="l">
                          <span class="tag" style="background:${item.place === 1 ? '#fef08a;color:#854d0e;font-weight:800' : item.place <= 3 ? '#e0f2fe;color:#0369a1;font-weight:700' : item.place >= 15 ? '#fee2e2;color:#991b1b;font-weight:700' : '#f1f5f9'}">
                            ${__cliCtx.e(item.label)}
                          </span>
                        </td>
                        <td class="l">
                          <select class="rpl-prize-sel" data-place="${item.place}" style="width:100%;max-width:280px;font-weight:600">
                            <option value="">-- Выберите клуб --</option>
                            ${rplTeams.map((t: any) => `<option value="${t.id}" ${t.id === defaultTeamId ? 'selected' : ''}>${__cliCtx.e(t.name)}</option>`).join('')}
                          </select>
                        </td>
                        <td>
                          <input type="number" class="rpl-prize-amt" data-place="${item.place}" value="${item.prize}" step="100000" style="width:140px;font-weight:700;padding:4px 8px">
                        </td>
                        <td class="l small" id="fmt_rpl_${item.place}" style="font-weight:700;color:#166534">
                          €${(item.prize / 1_000_000).toFixed(1)}M
                        </td>
                      </tr>
                    `;
                  }).join('')}
                </tbody>
              </table>
            </div>
          </div>

          <div id="prz_fnl_box" style="display:${prizeTab === 'fnl' ? 'block' : 'none'}">
            <div class="row sp" style="margin-bottom:12px;flex-wrap:wrap;gap:8px">
              <div class="small muted">
                Шкала призовых Первой лиги (ФНЛ): от <b>€2,5 млн</b> (1 место) до <b>€0,5 млн</b> (18 место).
              </div>
              <button type="button" class="btn sm alt" id="btn_autofill_fnl" style="font-weight:700;display:flex;align-items:center;gap:6px">
                ⚡ Заполнить по текущей таблице ФНЛ
              </button>
            </div>

            <div class="wrap">
              <table style="font-size:13px">
                <thead>
                  <tr>
                    <th style="width:50px;text-align:center">Место</th>
                    <th class="l" style="width:230px">Статус / Награда</th>
                    <th class="l">Клуб (выберите или измените)</th>
                    <th style="width:160px">Призовые (€)</th>
                    <th class="l" style="width:140px">Сумма в млн €</th>
                  </tr>
                </thead>
                <tbody>
                  ${fnlScale.map((item: any) => {
                    const defaultTeamId = fnlStandings[item.place - 1]?.teamId || (fnlTeams[item.place - 1]?.id || '');
                    return `
                      <tr>
                        <td style="font-weight:800;text-align:center;font-size:14px">${item.place}</td>
                        <td class="l">
                          <span class="tag" style="background:${item.place <= 2 ? '#dcfce7;color:#166534;font-weight:800' : item.place <= 4 ? '#fef3c7;color:#92400e;font-weight:700' : item.place >= 16 ? '#fee2e2;color:#991b1b;font-weight:700' : '#f1f5f9'}">
                            ${__cliCtx.e(item.label)}
                          </span>
                        </td>
                        <td class="l">
                          <select class="fnl-prize-sel" data-place="${item.place}" style="width:100%;max-width:280px;font-weight:600">
                            <option value="">-- Выберите клуб --</option>
                            ${fnlTeams.map((t: any) => `<option value="${t.id}" ${t.id === defaultTeamId ? 'selected' : ''}>${__cliCtx.e(t.name)}</option>`).join('')}
                          </select>
                        </td>
                        <td>
                          <input type="number" class="fnl-prize-amt" data-place="${item.place}" value="${item.prize}" step="50000" style="width:140px;font-weight:700;padding:4px 8px">
                        </td>
                        <td class="l small" id="fmt_fnl_${item.place}" style="font-weight:700;color:#166534">
                          €${(item.prize / 1_000_000).toFixed(2)}M
                        </td>
                      </tr>
                    `;
                  }).join('')}
                </tbody>
              </table>
            </div>
          </div>

          <div id="prz_cup_box" style="display:${prizeTab === 'cup' ? 'block' : 'none'}">
            <div class="row sp" style="margin-bottom:12px;flex-wrap:wrap;gap:8px">
              <div class="small muted">
                Путь РПЛ: группа (€300K + €100K/поб.) и плей-офф · Путь регионов (ФНЛ): отбор (€50K + €50K/поб.) и плей-офф.
              </div>
              <div class="row" style="gap:8px;flex-wrap:wrap">
                <div class="tabs" style="margin:0">
                  <button type="button" class="${cupCompFilter === 'all' ? 'on' : ''}" data-cupcomp="all" style="padding:4px 10px;font-size:12px">Все (${cupSuggestions.length})</button>
                  <button type="button" class="${cupCompFilter === 'rpl' ? 'on' : ''}" data-cupcomp="rpl" style="padding:4px 10px;font-size:12px">РПЛ (${cupSuggestions.filter((c: any) => (c.comp || 'rpl') === 'rpl').length})</button>
                  <button type="button" class="${cupCompFilter === 'fnl' ? 'on' : ''}" data-cupcomp="fnl" style="padding:4px 10px;font-size:12px">ФНЛ (${cupSuggestions.filter((c: any) => c.comp === 'fnl').length})</button>
                </div>
                <button type="button" class="btn sm alt" id="btn_autocalc_cup" style="font-weight:700;display:flex;align-items:center;gap:6px">
                  ⚡ Рассчитать по результатам матчей Кубка
                </button>
              </div>
            </div>

            <div class="wrap">
              <table style="font-size:13px">
                <thead>
                  <tr>
                    <th class="l" style="width:240px">Клуб</th>
                    <th class="l" style="width:210px">Стадия в Кубке</th>
                    <th style="width:110px">Побед в отб./гр.</th>
                    <th style="width:170px">Призовые (€)</th>
                    <th class="l">Формула и обоснование</th>
                  </tr>
                </thead>
                <tbody id="cup_rows_tbody">
                  ${cupSuggestions.map((cs: any) => {
                    const csComp = cs.comp || (rplTeams.some((t: any) => t.id === cs.teamId) ? 'rpl' : 'fnl');
                    const visible = cupCompFilter === 'all' || cupCompFilter === csComp;
                    return `
                    <tr data-cup-tid="${cs.teamId}" data-cup-comp="${csComp}" style="display:${visible ? '' : 'none'}">
                      <td class="l">
                        <div class="row" style="gap:8px">
                          ${cs.logo ? `<img class="t-logo xs" src="${cs.logo}" alt="">` : ''}
                          <select class="cup-prize-sel" style="max-width:200px;font-weight:600">
                            <optgroup label="РПЛ">
                              ${rplTeams.map((t: any) => `<option value="${t.id}" ${t.id === cs.teamId ? 'selected' : ''}>${__cliCtx.e(t.name)}</option>`).join('')}
                            </optgroup>
                            <optgroup label="Первая лига (ФНЛ)">
                              ${fnlTeams.map((t: any) => `<option value="${t.id}" ${t.id === cs.teamId ? 'selected' : ''}>${__cliCtx.e(t.name)}</option>`).join('')}
                            </optgroup>
                          </select>
                        </div>
                      </td>
                      <td class="l">
                        <select class="cup-prize-stage" style="width:100%;font-size:12px">
                          <optgroup label="Путь РПЛ">
                            <option value="Групповой этап" ${cs.stage === 'Групповой этап' ? 'selected' : ''}>Групповой этап</option>
                            <option value="1/8 финала" ${cs.stage === '1/8 финала' ? 'selected' : ''}>1/8 финала (+€110K)</option>
                            <option value="1/4 финала" ${cs.stage === '1/4 финала' ? 'selected' : ''}>1/4 финала (+€220K)</option>
                            <option value="Полуфинал Пути РПЛ" ${cs.stage === 'Полуфинал Пути РПЛ' ? 'selected' : ''}>Полуфинал Пути РПЛ (+€330K)</option>
                          </optgroup>
                          <optgroup label="Путь регионов (ФНЛ)">
                            <option value="Путь регионов · Отбор" ${cs.stage === 'Путь регионов · Отбор' ? 'selected' : ''}>Путь регионов · Отбор</option>
                            <option value="Путь регионов · 1/8 финала" ${cs.stage === 'Путь регионов · 1/8 финала' ? 'selected' : ''}>Путь регионов · 1/8 (+€100K)</option>
                            <option value="Путь регионов · 1/4 финала" ${cs.stage === 'Путь регионов · 1/4 финала' ? 'selected' : ''}>Путь регионов · 1/4 (+€200K)</option>
                            <option value="Путь регионов · 1/2 финала" ${cs.stage === 'Путь регионов · 1/2 финала' ? 'selected' : ''}>Путь регионов · 1/2 (+€350K)</option>
                            <option value="Финал Пути регионов" ${cs.stage === 'Финал Пути регионов' ? 'selected' : ''}>Финал Пути регионов (+€550K)</option>
                          </optgroup>
                          <optgroup label="Суперфинал">
                            <option value="Финал (Финалист)" ${cs.stage.includes('Финалист') ? 'selected' : ''}>Финалист Кубка (+€710K)</option>
                            <option value="Финал (Обладатель Кубка)" ${cs.stage.includes('Обладатель') || cs.stage === 'Финал Кубка России' ? 'selected' : ''}>🏆 Обладатель Кубка (+€1 460K)</option>
                          </optgroup>
                        </select>
                      </td>
                      <td>
                        <input type="number" class="cup-prize-gwins" value="${cs.groupWins || 0}" min="0" max="6" style="width:70px;text-align:center;padding:4px">
                      </td>
                      <td>
                        <input type="number" class="cup-prize-amt" value="${cs.prize || 300000}" step="50000" style="width:140px;font-weight:700;padding:4px 8px">
                      </td>
                      <td class="l small muted cup-prize-breakdown">
                        ${__cliCtx.e(cs.breakdown || '')}
                      </td>
                    </tr>
                  `;
                  }).join('')}
                </tbody>
              </table>
            </div>
          </div>

          <div style="margin-top:16px;padding-top:14px;border-top:1px solid var(--line);display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px">
            <div>
              <span class="small muted">Сумма призовых:</span>
              <span id="prize_sum_preview" style="font-size:17px;font-weight:800;color:#166534;margin-left:8px">...</span>
            </div>
            <button type="button" class="btn" id="btn_award_prizes_submit" style="background:#16a34a;padding:12px 24px;font-size:15px;font-weight:800;box-shadow:0 4px 14px rgba(22,163,74,0.25)">
              🏆 Начислить призовые в бюджеты клубов
            </button>
          </div>
        </div>

        <div class="panel" style="margin-bottom:18px">
          <h3>💰 Ручное пополнение или корректировка бюджета</h3>
          <p class="muted small">Вы можете в любой момент начислить или списать произвольную сумму со счёта любого клуба РПЛ, ФНЛ и других лиг (спонсорские выплаты, инвестиции владельцев, штрафы КДК и т.д.).</p>
          <div class="row" style="gap:10px;flex-wrap:wrap;align-items:flex-end">
            <div style="flex:2;min-width:200px">
              <label class="small muted">Клуб</label>
              <select id="adj_tid" style="width:100%">
                <optgroup label="РПЛ (${rplTeams.length})">
                  ${rplTeams.map((t: any) => `<option value="${t.id}" ${teamFilterComp === 'rpl' && t.id === rplTeams[0]?.id ? 'selected' : ''}>${__cliCtx.e(t.name)} (РПЛ, баланс: €${((t.budget || 0) / 1_000_000).toFixed(2)}M)</option>`).join('')}
                </optgroup>
                <optgroup label="Первая лига ФНЛ (${fnlTeams.length})">
                  ${fnlTeams.map((t: any) => `<option value="${t.id}" ${teamFilterComp === 'fnl' && t.id === fnlTeams[0]?.id ? 'selected' : ''}>${__cliCtx.e(t.name)} (ФНЛ, баланс: €${((t.budget || 0) / 1_000_000).toFixed(2)}M)</option>`).join('')}
                </optgroup>
                ${otherTeams.length ? `<optgroup label="Другие лиги (${otherTeams.length})">
                  ${otherTeams.map((t: any) => `<option value="${t.id}">${__cliCtx.e(t.name)} (${__cliCtx.e(__cliCtx.compName(t.comp))}, баланс: €${((t.budget || 0) / 1_000_000).toFixed(2)}M)</option>`).join('')}
                </optgroup>` : ''}
              </select>
            </div>
            <div style="flex:1.5;min-width:160px">
              <label class="small muted">Действие</label>
              <select id="adj_mode" style="width:100%">
                <option value="add">➕ Добавить к бюджету</option>
                <option value="subtract">➖ Списать с бюджета</option>
                <option value="set">🟰 Установить точный баланс</option>
              </select>
            </div>
            <div style="flex:1.8;min-width:210px">
              <label class="small muted">Сумма</label>
              <div style="display:flex;gap:6px;align-items:center">
                <input type="number" id="adj_amt" value="1" step="0.1" min="0" style="flex:1;min-width:90px">
                <select id="adj_unit" style="width:110px">
                  <option value="mln" selected>млн €</option>
                  <option value="eur">€ (евро)</option>
                </select>
              </div>
              <div id="adj_amt_hint" class="fee-hint">Итого: €1 000 000</div>
            </div>
            <div style="flex:2.2;min-width:210px">
              <label class="small muted">Обоснование / примечание</label>
              <input id="adj_reason" placeholder="Например: Спонсорский контракт, инвестиции" style="width:100%">
            </div>
            <div style="padding-top:19px">
              <button type="button" class="btn" id="adj_submit">Применить</button>
            </div>
          </div>
          <div class="row" style="gap:6px;margin-top:8px;flex-wrap:wrap">
            <span class="small muted">Быстрый выбор:</span>
            <button type="button" class="btn sm alt quick-amt" data-mln="0.5">+500K</button>
            <button type="button" class="btn sm alt quick-amt" data-mln="1">+1 млн</button>
            <button type="button" class="btn sm alt quick-amt" data-mln="3">+3 млн</button>
            <button type="button" class="btn sm alt quick-amt" data-mln="5">+5 млн</button>
            <button type="button" class="btn sm alt quick-amt" data-mln="10">+10 млн</button>
          </div>
        </div>

        <div class="panel" style="margin-bottom:18px">
          <div class="row sp" style="flex-wrap:wrap;gap:10px;margin-bottom:12px">
            <div>
              <h3 style="margin:0">Текущие бюджеты команд (${filteredTeams.length})</h3>
              <p class="muted small" style="margin:4px 0 0">Актуальный финансовый баланс клубов РПЛ, ФНЛ и других дивизионов.</p>
            </div>
            <div class="row" style="gap:8px;flex-wrap:wrap">
              <div class="tabs" style="margin:0">
                <button type="button" class="${teamFilterComp === 'rpl' ? 'on' : ''}" data-bfilter="rpl" style="padding:4px 10px;font-size:12px">РПЛ (${rplTeams.length})</button>
                <button type="button" class="${teamFilterComp === 'fnl' ? 'on' : ''}" data-bfilter="fnl" style="padding:4px 10px;font-size:12px">Первая лига (${fnlTeams.length})</button>
                <button type="button" class="${teamFilterComp === 'all' ? 'on' : ''}" data-bfilter="all" style="padding:4px 10px;font-size:12px">Все клубы (${bTeams.length})</button>
              </div>
              <input id="b_search" placeholder="Поиск клуба..." value="${__cliCtx.e(teamSearchQuery)}" style="width:180px;padding:4px 8px;font-size:13px">
            </div>
          </div>

          <div class="wrap">
            <table>
              <thead>
                <tr>
                  <th class="l">Клуб</th>
                  <th class="l">Лига</th>
                  <th class="l">Город / Стадион</th>
                  <th>Текущий бюджет</th>
                  <th>Действие</th>
                </tr>
              </thead>
              <tbody>
                ${filteredTeams.length ? filteredTeams.map((t: any) => `
                  <tr>
                    <td class="l">
                      <div class="row" style="gap:8px">
                        ${t.logo ? `<img class="t-logo sm" src="${t.logo}" alt="">` : ''}
                        <b>${__cliCtx.e(t.name)}</b>
                      </div>
                    </td>
                    <td class="l"><span class="tag">${__cliCtx.e(__cliCtx.compName(t.comp))}</span></td>
                    <td class="l small muted">${__cliCtx.e(t.city || '')} ${t.stadium ? `· ${__cliCtx.e(t.stadium)}` : ''}</td>
                    <td style="font-size:15px;font-weight:800;color:${(t.budget || 0) < 0 ? '#b91c1c' : '#15803d'}">
                      ${(t.budget || 0) < 0 ? '-€' + Math.abs(Math.round(t.budget || 0)).toLocaleString('ru-RU') : '€' + Math.round(t.budget || 0).toLocaleString('ru-RU')}
                    </td>
                    <td>
                      <button type="button" class="btn sm alt" data-edit-team="${t.id}" data-team-name="${__cliCtx.e(t.name)}" data-team-budget="${t.budget || 0}">
                        💰 Изменить / Пополнить
                      </button>
                    </td>
                  </tr>
                `).join('') : '<tr><td colspan="5" class="empty">Клубы не найдены</td></tr>'}
              </tbody>
            </table>
          </div>
        </div>

        <div class="panel">
          <div class="row sp" style="margin-bottom:12px;flex-wrap:wrap;gap:8px">
            <div>
              <h3 style="margin:0">📜 История бюджета и финансовых операций (${filteredHistory.length}${histFilterComp !== 'all' ? ` из ${bHistory.length}` : ''})</h3>
              <span class="muted small">Полный аудит поступлений, призовых, трансферов и списаний</span>
            </div>
            <div class="tabs" style="margin:0">
              <button type="button" class="${histFilterComp === 'all' ? 'on' : ''}" data-hfilter="all" style="padding:4px 10px;font-size:12px">Все</button>
              <button type="button" class="${histFilterComp === 'rpl' ? 'on' : ''}" data-hfilter="rpl" style="padding:4px 10px;font-size:12px">РПЛ</button>
              <button type="button" class="${histFilterComp === 'fnl' ? 'on' : ''}" data-hfilter="fnl" style="padding:4px 10px;font-size:12px">ФНЛ</button>
            </div>
          </div>

          <div class="wrap">
            <table style="font-size:12.5px">
              <thead>
                <tr>
                  <th class="l">Дата</th>
                  <th class="l">Клуб</th>
                  <th class="l">Категория</th>
                  <th>Сумма операции</th>
                  <th>Баланс после</th>
                  <th class="l">Основание / Примечание</th>
                </tr>
              </thead>
              <tbody>
                ${filteredHistory.length ? filteredHistory.map((h: any) => {
                  const isPositive = (h.amount || 0) >= 0;
                  const hComp = h.comp || bTeams.find((t: any) => t.id === h.teamId)?.comp || '';
                  return `
                    <tr>
                      <td class="l small muted">${h.date ? new Date(h.date).toLocaleDateString('ru-RU') + ' ' + new Date(h.date).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }) : '—'}</td>
                      <td class="l"><b>${__cliCtx.e(h.teamName || 'Клуб')}</b>${hComp ? ` <span class="tag" style="font-size:10px;padding:1px 5px">${__cliCtx.e(hComp === 'rpl' ? 'РПЛ' : hComp === 'fnl' ? 'ФНЛ' : __cliCtx.compName(hComp))}</span>` : ''}</td>
                      <td class="l">
                        <span class="tag" style="font-size:11px;background:${h.type?.includes('prize') ? '#e0f2fe;color:#0369a1' : h.type?.includes('initial') ? '#fef3c7;color:#92400e' : h.type?.includes('transfer') ? '#f1f5f9;color:#334155' : '#f0fdf4;color:#166534'}">
                          ${__cliCtx.e(h.typeLabel || h.type || 'Операция')}
                        </span>
                      </td>
                      <td style="font-weight:700;color:${isPositive ? '#16a34a' : '#dc2626'}">
                        ${isPositive ? '+' : ''}€${(h.amount || 0).toLocaleString('ru-RU')}
                      </td>
                      <td style="font-weight:700;color:var(--ink)">
                        €${(h.newBudget || 0).toLocaleString('ru-RU')}
                      </td>
                      <td class="l small muted">${__cliCtx.e(h.description || '—')}</td>
                    </tr>
                  `;
                }).join('') : '<tr><td colspan="6" class="empty">История финансовых операций пуста</td></tr>'}
              </tbody>
            </table>
          </div>
        </div>
      `;

      bindBudgetEvents();
      if (preserveSearchFocus) {
        const sEl: any = document.getElementById('b_search');
        if (sEl) {
          sEl.focus();
          const len = sEl.value.length;
          sEl.setSelectionRange(len, len);
        }
      }
    }

    function calculateTotalPrizePreview() {
      let rplSum = 0;
      let fnlSum = 0;
      let cupSum = 0;
      ab.querySelectorAll('.rpl-prize-amt').forEach((inp: any) => { rplSum += Number(inp.value) || 0; });
      ab.querySelectorAll('.fnl-prize-amt').forEach((inp: any) => { fnlSum += Number(inp.value) || 0; });
      ab.querySelectorAll('.cup-prize-amt').forEach((inp: any) => { cupSum += Number(inp.value) || 0; });
      const activeSum = prizeTab === 'fnl' ? fnlSum : prizeTab === 'cup' ? cupSum : rplSum;
      const activeLbl = prizeTab === 'fnl' ? 'ФНЛ' : prizeTab === 'cup' ? 'Кубок' : 'РПЛ';
      const prevEl = document.getElementById('prize_sum_preview');
      if (prevEl) {
        prevEl.textContent = `${activeLbl}: €${activeSum.toLocaleString('ru-RU')} (~€${(activeSum / 1_000_000).toFixed(1)} млн) · Всего (РПЛ+ФНЛ+Кубок): €${(rplSum + fnlSum + cupSum).toLocaleString('ru-RU')}`;
      }
    }

    function bindBudgetEvents() {
      const switchPrizeTab = (tab: any) => {
        prizeTab = tab;
        window.__adminBudgetPrizeTab = tab;
        __cliCtx.$('#prz_rpl_box').style.display = tab === 'rpl' ? 'block' : 'none';
        __cliCtx.$('#prz_fnl_box').style.display = tab === 'fnl' ? 'block' : 'none';
        __cliCtx.$('#prz_cup_box').style.display = tab === 'cup' ? 'block' : 'none';
        __cliCtx.$('#tab_prz_rpl')?.classList.toggle('on', tab === 'rpl');
        __cliCtx.$('#tab_prz_fnl')?.classList.toggle('on', tab === 'fnl');
        __cliCtx.$('#tab_prz_cup')?.classList.toggle('on', tab === 'cup');
        calculateTotalPrizePreview();
      };

      __cliCtx.$('#tab_prz_rpl')?.addEventListener('click', () => switchPrizeTab('rpl'));
      __cliCtx.$('#tab_prz_fnl')?.addEventListener('click', () => switchPrizeTab('fnl'));
      __cliCtx.$('#tab_prz_cup')?.addEventListener('click', () => switchPrizeTab('cup'));

      ab.querySelectorAll('[data-bleague]').forEach((b: any) => {
        b.onclick = () => {
          teamFilterComp = b.dataset.bleague;
          if (teamFilterComp === 'rpl' || teamFilterComp === 'fnl') {
            prizeTab = teamFilterComp;
            if (histFilterComp !== 'all') histFilterComp = teamFilterComp;
          }
          renderBudgetView();
        };
      });

      ab.querySelectorAll('[data-cupcomp]').forEach((b: any) => {
        b.onclick = () => {
          cupCompFilter = b.dataset.cupcomp;
          window.__adminBudgetCupFilter = cupCompFilter;
          ab.querySelectorAll('[data-cupcomp]').forEach((btn: any) => btn.classList.toggle('on', btn.dataset.cupcomp === cupCompFilter));
          ab.querySelectorAll('#cup_rows_tbody tr').forEach((tr: any) => {
            tr.style.display = (cupCompFilter === 'all' || tr.dataset.cupComp === cupCompFilter) ? '' : 'none';
          });
        };
      });

      ab.querySelectorAll('[data-hfilter]').forEach((b: any) => {
        b.onclick = () => {
          histFilterComp = b.dataset.hfilter;
          renderBudgetView();
        };
      });

      __cliCtx.$('#btn_autofill_rpl')?.addEventListener('click', () => {
        rplStandings.forEach((rs: any) => {
          const sel = ab.querySelector(`.rpl-prize-sel[data-place="${rs.place}"]`);
          if (sel) sel.value = rs.teamId;
        });
        __cliCtx.toast('Команды расставлены по текущей турнирной таблице РПЛ');
      });

      __cliCtx.$('#btn_autofill_fnl')?.addEventListener('click', () => {
        fnlStandings.forEach((fs: any) => {
          const sel = ab.querySelector(`.fnl-prize-sel[data-place="${fs.place}"]`);
          if (sel) sel.value = fs.teamId;
        });
        __cliCtx.toast('Команды расставлены по текущей турнирной таблице ФНЛ');
      });

      __cliCtx.$('#btn_autocalc_cup')?.addEventListener('click', () => {
        cupSuggestions.forEach((cs: any) => {
          const row = ab.querySelector(`tr[data-cup-tid="${cs.teamId}"]`);
          if (row) {
            const sel = row.querySelector('.cup-prize-sel');
            const stage = row.querySelector('.cup-prize-stage');
            const gwins = row.querySelector('.cup-prize-gwins');
            const amt = row.querySelector('.cup-prize-amt');
            const bd = row.querySelector('.cup-prize-breakdown');
            if (sel) sel.value = cs.teamId;
            if (stage) stage.value = cs.stage;
            if (gwins) gwins.value = cs.groupWins;
            if (amt) amt.value = cs.prize;
            if (bd) bd.textContent = cs.breakdown;
          }
        });
        calculateTotalPrizePreview();
        __cliCtx.toast('Призовые Кубка рассчитаны по результатам матчей');
      });

      ab.querySelectorAll('.rpl-prize-amt').forEach((inp: any) => {
        inp.oninput = () => {
          const place = inp.dataset.place;
          const val = Number(inp.value) || 0;
          const fmtEl = document.getElementById(`fmt_rpl_${place}`);
          if (fmtEl) fmtEl.textContent = `€${(val / 1_000_000).toFixed(1)}M`;
          calculateTotalPrizePreview();
        };
      });

      ab.querySelectorAll('.fnl-prize-amt').forEach((inp: any) => {
        inp.oninput = () => {
          const place = inp.dataset.place;
          const val = Number(inp.value) || 0;
          const fmtEl = document.getElementById(`fmt_fnl_${place}`);
          if (fmtEl) fmtEl.textContent = `€${(val / 1_000_000).toFixed(2)}M`;
          calculateTotalPrizePreview();
        };
      });

      ab.querySelectorAll('.cup-prize-amt').forEach((inp: any) => {
        inp.oninput = calculateTotalPrizePreview;
      });

      ab.querySelectorAll('[data-bfilter]').forEach((b: any) => {
        b.onclick = () => {
          teamFilterComp = b.dataset.bfilter;
          if (teamFilterComp === 'rpl' || teamFilterComp === 'fnl') {
            prizeTab = teamFilterComp;
          }
          renderBudgetView();
        };
      });

      const searchInp = document.getElementById('b_search');
      if (searchInp) {
        searchInp.oninput = (ev: any) => {
          teamSearchQuery = ev.target.value;
          renderBudgetView(true);
        };
      }

      const updateAdjPreview = () => {
        const amtInp: any = (document.getElementById('adj_amt') as any);
        const unitSel: any = (document.getElementById('adj_unit') as any);
        const hintEl = document.getElementById('adj_amt_hint');
        if (!amtInp || !hintEl) return;
        const val = Number(String(amtInp.value || '').replace(/\s+/g, '').replace(',', '.'));
        const isMln = (unitSel?.value || 'mln') === 'mln';
        if (!Number.isFinite(val) || val < 0) {
          hintEl.textContent = 'Введите корректную сумму';
          hintEl.className = 'fee-hint err';
          return;
        }
        const eur = Math.round(isMln ? val * 1_000_000 : val);
        hintEl.textContent = `Итого: €${eur.toLocaleString('ru-RU')}${eur > 0 ? ` (${(eur / 1_000_000).toFixed(2).replace(/\.?0+$/, '')} млн €)` : ''}`;
        hintEl.className = eur === 0 ? 'fee-hint zero' : 'fee-hint';
      };

      const adjAmtInp = (document.getElementById('adj_amt') as any);
      const adjUnitSel = (document.getElementById('adj_unit') as any);
      if (adjAmtInp) adjAmtInp.oninput = updateAdjPreview;
      if (adjUnitSel) {
        adjUnitSel.onchange = () => {
          const cur = Number(String(adjAmtInp?.value || '').replace(',', '.'));
          if (adjAmtInp && Number.isFinite(cur)) {
            if (adjUnitSel.value === 'eur' && cur < 1000) adjAmtInp.value = Math.round(cur * 1_000_000);
            else if (adjUnitSel.value === 'mln' && cur >= 1000) adjAmtInp.value = parseFloat((cur / 1_000_000).toFixed(6));
            adjAmtInp.step = adjUnitSel.value === 'mln' ? '0.1' : '100000';
          }
          updateAdjPreview();
        };
      }
      updateAdjPreview();

      ab.querySelectorAll('.quick-amt').forEach((b: any) => {
        b.onclick = () => {
          const mln = Number(b.dataset.mln);
          if (!adjAmtInp) return;
          adjAmtInp.value = (adjUnitSel?.value || 'mln') === 'mln' ? mln : Math.round(mln * 1_000_000);
          updateAdjPreview();
        };
      });

      __cliCtx.$('#adj_submit')?.addEventListener('click', async () => {
        const teamId = __cliCtx.$('#adj_tid').value;
        const mode = __cliCtx.$('#adj_mode').value;
        const amount = __cliCtx.$('#adj_amt').value;
        const unit = __cliCtx.$('#adj_unit')?.value || 'mln';
        const reason = __cliCtx.$('#adj_reason').value;
        const r = await __cliCtx.act(() => __cliCtx.api('/admin/budget/adjust', { teamId, mode, amount, unit, reason }), 'Бюджет обновлен');
        if (r) re();
      });

      ab.querySelectorAll('[data-edit-team]').forEach((b: any) => {
        b.onclick = () => {
          const tid = b.dataset.editTeam;
          const tname = b.dataset.teamName;
          const tbudget = Number(b.dataset.teamBudget) || 0;

          const m = __cliCtx.modal(`
            <h3>💰 Корректировка бюджета: ${__cliCtx.e(tname)}</h3>
            <div style="background:#f0fdf4;padding:10px 14px;border-radius:8px;border:1px solid #86efac;margin-bottom:14px">
              Текущий баланс клуба: <b style="font-size:18px;color:#166534">€${tbudget.toLocaleString('ru-RU')}</b>
            </div>
            <label>Операция</label>
            <select id="m_adj_mode">
              <option value="add">➕ Добавить к бюджету (+)</option>
              <option value="subtract">➖ Списать с бюджета (-)</option>
              <option value="set">🟰 Установить точную сумму (=)</option>
            </select>
            <label style="margin-top:8px">Сумма</label>
            <div style="display:flex;gap:6px;align-items:center">
              <input type="number" id="m_adj_amt" value="1" step="0.1" min="0" style="flex:1">
              <select id="m_adj_unit" style="width:115px">
                <option value="mln" selected>млн €</option>
                <option value="eur">€ (евро)</option>
              </select>
            </div>
            <div id="m_adj_hint" class="fee-hint">Итого: €1 000 000</div>
            <div class="row" style="gap:6px;margin-top:6px;flex-wrap:wrap">
              <button type="button" class="btn sm alt m-q-amt" data-mln="0.5">+500K</button>
              <button type="button" class="btn sm alt m-q-amt" data-mln="1">+1 млн</button>
              <button type="button" class="btn sm alt m-q-amt" data-mln="5">+5 млн</button>
              <button type="button" class="btn sm alt m-q-amt" data-mln="10">+10 млн</button>
            </div>
            <label style="margin-top:8px">Обоснование / комментарий</label>
            <input id="m_adj_reason" placeholder="Например: Спонсорский контракт">
            <div class="row" style="margin-top:16px;justify-content:flex-end;gap:8px">
              <button class="btn alt" id="m_adj_cancel">Отмена</button>
              <button class="btn" id="m_adj_save">Сохранить</button>
            </div>
          `, (mEl: any) => {
            const mInp = mEl.querySelector('#m_adj_amt');
            const mUnit = mEl.querySelector('#m_adj_unit');
            const mHint = mEl.querySelector('#m_adj_hint');
            const updateMPreview = () => {
              const val = Number(String(mInp?.value || '').replace(/\s+/g, '').replace(',', '.'));
              const isMln = (mUnit?.value || 'mln') === 'mln';
              if (!Number.isFinite(val) || val < 0) {
                mHint.textContent = 'Введите корректную сумму';
                mHint.className = 'fee-hint err';
                return;
              }
              const eur = Math.round(isMln ? val * 1_000_000 : val);
              mHint.textContent = `Итого: €${eur.toLocaleString('ru-RU')}${eur > 0 ? ` (${(eur / 1_000_000).toFixed(2).replace(/\.?0+$/, '')} млн €)` : ''}`;
              mHint.className = eur === 0 ? 'fee-hint zero' : 'fee-hint';
            };
            if (mInp) mInp.oninput = updateMPreview;
            if (mUnit) {
              mUnit.onchange = () => {
                const cur = Number(String(mInp?.value || '').replace(',', '.'));
                if (mInp && Number.isFinite(cur)) {
                  if (mUnit.value === 'eur' && cur < 1000) mInp.value = Math.round(cur * 1_000_000);
                  else if (mUnit.value === 'mln' && cur >= 1000) mInp.value = parseFloat((cur / 1_000_000).toFixed(6));
                  mInp.step = mUnit.value === 'mln' ? '0.1' : '100000';
                }
                updateMPreview();
              };
            }
            updateMPreview();
            mEl.querySelector('#m_adj_cancel').onclick = () => m.remove();
            mEl.querySelectorAll('.m-q-amt').forEach((qb: any) => qb.onclick = () => {
              const mln = Number(qb.dataset.mln);
              mInp.value = (mUnit?.value || 'mln') === 'mln' ? mln : Math.round(mln * 1_000_000);
              updateMPreview();
            });
            mEl.querySelector('#m_adj_save').onclick = async () => {
              const mode = mEl.querySelector('#m_adj_mode').value;
              const amount = mEl.querySelector('#m_adj_amt').value;
              const unit = mUnit?.value || 'mln';
              const reason = mEl.querySelector('#m_adj_reason').value;
              const res = await __cliCtx.act(() => __cliCtx.api('/admin/budget/adjust', { teamId: tid, mode, amount, unit, reason }), 'Бюджет клуба обновлён');
              if (res) {
                m.remove();
                re();
              }
            };
          });
        };
      });

      __cliCtx.$('#btn_award_prizes_submit')?.addEventListener('click', () => {
        const rplAwards: any = [];
        ab.querySelectorAll('.rpl-prize-sel').forEach((sel: any) => {
          const place = Number(sel.dataset.place);
          const teamId = sel.value;
          const amtInp = ab.querySelector(`.rpl-prize-amt[data-place="${place}"]`);
          const prize = Number(amtInp?.value) || 0;
          if (teamId && prize > 0) {
            const teamObj = bTeams.find((t: any) => t.id === teamId);
            rplAwards.push({ place, teamId, teamName: teamObj?.name || 'Клуб', prize });
          }
        });

        const fnlAwards: any = [];
        ab.querySelectorAll('.fnl-prize-sel').forEach((sel: any) => {
          const place = Number(sel.dataset.place);
          const teamId = sel.value;
          const amtInp = ab.querySelector(`.fnl-prize-amt[data-place="${place}"]`);
          const prize = Number(amtInp?.value) || 0;
          if (teamId && prize > 0) {
            const teamObj = bTeams.find((t: any) => t.id === teamId);
            fnlAwards.push({ place, teamId, teamName: teamObj?.name || 'Клуб', prize });
          }
        });

        const cupAwards: any = [];
        ab.querySelectorAll('#cup_rows_tbody tr').forEach((row: any) => {
          const sel = row.querySelector('.cup-prize-sel');
          const stage = row.querySelector('.cup-prize-stage');
          const gwins = row.querySelector('.cup-prize-gwins');
          const amt = row.querySelector('.cup-prize-amt');
          const teamId = sel?.value;
          const prize = Number(amt?.value) || 0;
          if (teamId && prize > 0) {
            const teamObj = bTeams.find((t: any) => t.id === teamId);
            cupAwards.push({
              teamId,
              teamName: teamObj?.name || 'Клуб',
              stageLabel: stage?.value || 'Кубок России',
              wins: Number(gwins?.value) || 0,
              prize
            });
          }
        });

        if (!rplAwards.length && !fnlAwards.length && !cupAwards.length) {
          __cliCtx.toast('Выберите хотя бы один клуб для начисления', true);
          return;
        }

        const buildSelectedAwards = (useRpl: any, useFnl: any, useCup: any) => {
          const clubMap: any = {};
          const addEntry = (teamId: any, name: any, prize: any, detail: any) => {
            clubMap[teamId] = clubMap[teamId] || { name, total: 0, details: [] };
            clubMap[teamId].total += prize;
            clubMap[teamId].details.push(detail);
          };
          if (useRpl) {
            for (const a of rplAwards) addEntry(a.teamId, a.teamName, a.prize, `${a.place} место РПЛ: €${(a.prize / 1_000_000).toFixed(2)}M`);
          }
          if (useFnl) {
            for (const a of fnlAwards) addEntry(a.teamId, a.teamName, a.prize, `${a.place} место ФНЛ: €${(a.prize / 1_000_000).toFixed(2)}M`);
          }
          if (useCup) {
            for (const a of cupAwards) addEntry(a.teamId, a.teamName, a.prize, `Кубок (${a.stageLabel}): €${(a.prize / 1_000_000).toFixed(2)}M`);
          }
          const clubList = Object.values(clubMap).sort((a: any, b: any) => b.total - a.total);
          const totalPrizeSum = clubList.reduce((acc: any, c: any) => acc + c.total, 0);
          return { clubList, totalPrizeSum };
        };

        const m = __cliCtx.modal(`
          <div class="row sp" style="margin-bottom:12px">
            <h3 style="margin:0;color:#166534">🏆 Подтверждение начисления призовых</h3>
            <button type="button" class="btn alt sm" id="m_prz_close">✕</button>
          </div>
          <div style="display:flex;gap:12px;flex-wrap:wrap;background:#f0fdf4;border:1px solid #bbf7d0;border-radius:8px;padding:10px 12px;margin-bottom:10px">
            <label style="display:flex;align-items:center;gap:6px;margin:0;font-weight:700;cursor:pointer"><input type="checkbox" id="m_prz_inc_rpl" ${prizeTab === 'rpl' ? 'checked' : ''} style="width:auto"> 🏆 РПЛ (${rplAwards.length})</label>
            <label style="display:flex;align-items:center;gap:6px;margin:0;font-weight:700;cursor:pointer"><input type="checkbox" id="m_prz_inc_fnl" ${prizeTab === 'fnl' ? 'checked' : ''} style="width:auto"> 🥈 ФНЛ (${fnlAwards.length})</label>
            <label style="display:flex;align-items:center;gap:6px;margin:0;font-weight:700;cursor:pointer"><input type="checkbox" id="m_prz_inc_cup" ${prizeTab === 'cup' ? 'checked' : ''} style="width:auto"> 🍷 Кубок (${cupAwards.length})</label>
          </div>
          <p class="small muted" id="m_prz_summary"></p>
          <div id="m_prz_list" style="max-height:46vh;overflow-y:auto;border:1px solid var(--line);border-radius:8px;padding:8px;margin:12px 0;background:#f8fafc"></div>
          <div class="warn small" style="margin-bottom:14px">
            ⚠️ Средства будут немедленно зачислены на балансы выбранных клубов, а в журнал аудита будут добавлены официальные бухгалтерские записи.
          </div>
          <div class="row sp" style="margin-top:16px">
            <button type="button" class="btn alt" id="m_prz_cancel">Отмена</button>
            <button type="button" class="btn" id="m_prz_confirm" style="background:#16a34a;font-weight:800;padding:10px 20px">
              ✅ Подтвердить и начислить призовые
            </button>
          </div>
        `, (mEl: any) => {
          const chkRpl: any = mEl.querySelector('#m_prz_inc_rpl');
          const chkFnl: any = mEl.querySelector('#m_prz_inc_fnl');
          const chkCup: any = mEl.querySelector('#m_prz_inc_cup');
          const sumEl = mEl.querySelector('#m_prz_summary');
          const listEl = mEl.querySelector('#m_prz_list');
          const confirmBtn = mEl.querySelector('#m_prz_confirm');

          const refreshModalPreview = () => {
            const { clubList, totalPrizeSum }: any = buildSelectedAwards(chkRpl.checked, chkFnl.checked, chkCup.checked);
            sumEl.innerHTML = clubList.length
              ? `Выплат будет начислено для <b>${clubList.length} клубов</b> на общую сумму <b>€${totalPrizeSum.toLocaleString('ru-RU')}</b> (~€${(totalPrizeSum / 1_000_000).toFixed(1)} млн).`
              : 'Выберите хотя бы один турнир выше для начисления призовых.';
            listEl.innerHTML = clubList.length
              ? clubList.map((c: any, i: any) => `
                <div style="display:flex;justify-content:space-between;align-items:center;padding:8px 6px;border-bottom:1px solid #e2e8f0;font-size:13px">
                  <div>
                    <b style="font-size:14px">${i + 1}. ${__cliCtx.e(c.name)}</b>
                    <div class="small muted">${__cliCtx.e(c.details.join(' + '))}</div>
                  </div>
                  <div style="font-weight:800;color:#15803d;font-size:14px">
                    +€${c.total.toLocaleString('ru-RU')}
                  </div>
                </div>
              `).join('')
              : '<div class="empty">Нет выбранных выплат</div>';
            confirmBtn.disabled = !clubList.length;
          };

          [chkRpl, chkFnl, chkCup].forEach((c: any) => c.onchange = refreshModalPreview);
          refreshModalPreview();

          mEl.querySelector('#m_prz_close').onclick = () => m.remove();
          mEl.querySelector('#m_prz_cancel').onclick = () => m.remove();
          confirmBtn.onclick = async () => {
            const payload = {
              rplAwards: chkRpl.checked ? rplAwards : [],
              fnlAwards: chkFnl.checked ? fnlAwards : [],
              cupAwards: chkCup.checked ? cupAwards : []
            };
            const res = await __cliCtx.act(() => __cliCtx.api('/admin/budget/award-prizes', payload), 'Призовые успешно начислены!');
            if (res) {
              m.remove();
              re();
            }
          };
        });
      });

      calculateTotalPrizePreview();
    }

    renderBudgetView();
  }
}
