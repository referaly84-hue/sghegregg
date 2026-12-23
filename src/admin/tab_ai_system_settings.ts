import { renderAdminDiagnosticsTab } from '../client_diagnostics.ts';
import { mountTelegramBindingsWidget } from '../telegram_bindings_client.ts';
import type { AdminTabRuntime } from './admin_shared.ts';

export async function renderAdminAiSystemSettingsTab(rt: AdminTabRuntime): Promise<void> {
  const { __cliCtx, ov, ab, re, renderSeq, isAlive } = rt;
  if (__cliCtx.AT === 'aiq') {
    const q = await __cliCtx.api('/admin/ai-queue');
    if (renderSeq !== __cliCtx.ADMIN_RENDER_SEQ || !ab.isConnected) return;
    const fmt = (ms: any) => new Date(ms).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
    const hm = (ms: any) => new Date(ms).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const ST: Record<string, any> = { wait: ['ждёт', '#2563eb'], queued: ['в очереди на запрос', '#b45309'], gen: ['идёт запрос к ИИ', '#b45309'], hold: ['готов, ждёт начала', '#166534'], live: ['в эфире', '#dc2626'], retry: ['ошибка — автоповтор', '#d97706'], overdue: ['пропущен (запуск вручную)', '#6b7280'], excluded: ['исключён из автозапуска', '#6b7280'], error: ['ошибка — нужен ручной запуск', '#dc2626'] };
    ab.innerHTML = `
    <div class="panel"><h3>Очередь нейросети</h3>
      <p class="muted small" style="margin:0 0 8px">ИИ доступен только администратору. По расписанию реального времени сами играются <b>РПЛ, Кубок России (и Суперкубок), переходные и товарищеские матчи</b>: запрос уходит за ${q.leadSec} с до начала и только для этого матча (${q.items.some((i: any) => !i.light) ? '2 запроса: по тайму' : 'по тайму'}). Первая и Вторая лиги и Медиалига запускаются только вручную и симулируются одним запросом — счёт и статистика.</p>
      <div class="row" style="gap:14px;flex-wrap:wrap;margin-bottom:8px;align-items:center">
        <span class="tag" style="background:${q.auto ? '#f0fdf4' : '#fef2f2'};color:${q.auto ? '#166534' : '#991b1b'}">Автозапуск: ${q.auto ? 'включён' : 'выключен'}</span>
        <button class="btn sm ${q.auto ? 'alt' : ''}" id="aq_toggle_auto">${q.auto ? '⏸ Выключить автозапуск' : '▶ Включить автозапуск'}</button>
        <span class="tag">Ключей: ${q.keys}${q.keysCooling ? ` (на паузе: ${q.keysCooling})` : ''}</span>
        <span class="tag">Идёт запросов: ${q.running} · в очереди: ${q.queued}</span>
        <span class="tag">За час: ${q.lastHour.ok} успешных, ${q.lastHour.fail} ошибок</span>
      </div>
      <div class="row" style="gap:10px;align-items:flex-end;flex-wrap:wrap">
        <div><label>Запрос за … сек до матча</label><input id="aq_lead" type="number" min="0" max="900" value="${q.leadSec}" style="width:120px"></div>
        <div><label>Макс. запросов на матч</label><input id="aq_cap" type="number" min="1" value="${q.maxAiCalls}" style="width:120px"></div>
        <div><label>Матчей одновременно</label><input id="aq_par" type="number" min="1" value="${q.parallel}" style="width:120px"></div>
        <button class="btn sm" id="aq_save">Сохранить</button>
      </div>
    </div>
    <div class="panel"><h3>Запланированные симуляции (ближайшие 14 дней)</h3>
      ${q.items.length ? `<div class="wrap"><table><thead><tr><th class="l">Матч</th><th class="l">Турнир</th><th class="l">Начало</th><th class="l">Запрос к ИИ</th><th>Запросов</th><th class="l">Статус</th><th></th></tr></thead><tbody>${q.items.map((i: any) => {
        const [t, c] = ST[i.state] || [i.state, '#111'];
        return `<tr><td class="l">${__cliCtx.e(i.home)} — ${__cliCtx.e(i.away)}</td><td class="l">${__cliCtx.e(i.comp)}<div class="muted small">${__cliCtx.e(i.round || '')}</div></td><td class="l">${fmt(i.startAt)}</td><td class="l">${i.auto ? hm(i.triggerAt).slice(0, 8) + ' · ' + fmt(i.triggerAt).slice(0, 5) : '<span class="muted">вручную</span>'}</td><td>${i.aiCalls ? i.aiCalls + ' / ' : ''}${i.requests}${i.light ? ' (сводка)' : ''}</td><td class="l"><span style="color:${c};font-weight:600">${t}</span>${i.genProgress && i.genProgress.upToMin > 0 ? `<div class="small" style="color:#166534;font-weight:600">✓ Готово до ${Number(i.genProgress.upToMin)}' — продолжит с ${Number(i.genProgress.nextFromMin || (i.genProgress.upToMin + 1))}'</div>` : ''}${i.err ? `<div class="muted small">${__cliCtx.e(i.err)}</div>` : ''}</td><td><div class="row" style="gap:4px;justify-content:flex-end">
          ${i.state === 'queued' ? `<button class="btn alt sm" data-qdeq="${i.id}">Убрать из очереди</button>` : ''}
          ${['wait', 'hold', 'overdue', 'error', 'excluded'].includes(i.state) ? `<button class="btn sm" data-qrun="${i.id}">Запустить сейчас</button>` : ''}
          ${i.auto && ['wait', 'error', 'overdue'].includes(i.state) ? `<button class="btn alt sm" data-qtog="${i.id}" data-v="1">Исключить из авто</button>` : ''}
          ${i.auto && i.state === 'excluded' ? `<button class="btn alt sm" data-qtog="${i.id}" data-v="0">Вернуть в авто</button>` : ''}
        </div></td></tr>`;
      }).join('')}</tbody></table></div>` : '<div class="empty">Нет матчей в очереди и на ближайшие 14 дней.</div>'}
    </div>`;
    const aqToggleBtn = __cliCtx.$('#aq_toggle_auto');
    if (aqToggleBtn) aqToggleBtn.onclick = async () => {
      await __cliCtx.act(() => __cliCtx.api('/admin/settings', { auto: !q.auto }), !q.auto ? 'Автозапуск включён' : 'Автозапуск выключен');
      re();
    };
    const aqSaveBtn = __cliCtx.$('#aq_save');
    if (aqSaveBtn) aqSaveBtn.onclick = async () => {
      await __cliCtx.act(() => __cliCtx.api('/admin/settings', { aiLeadSec: +(__cliCtx.$('#aq_lead')?.value || 0), maxAiCalls: +(__cliCtx.$('#aq_cap')?.value || 10), aiParallel: +(__cliCtx.$('#aq_par')?.value || 2) }), 'Сохранено');
      re();
    };
    ab.querySelectorAll('[data-qrun]').forEach((b: any) => b.onclick = async () => {
      const r = await __cliCtx.act(() => __cliCtx.api('/admin/run', { fid: b.dataset.qrun }), 'Матч запущен');
      if (r) setTimeout(re, 800);
    });
    ab.querySelectorAll('[data-qtog]').forEach((b: any) => b.onclick = async () => {
      await __cliCtx.act(() => __cliCtx.api('/admin/ai-queue/toggle', { id: b.dataset.qtog, noAuto: b.dataset.v === '1' }), b.dataset.v === '1' ? 'Исключён из автозапуска' : 'Возвращён в автозапуск');
      re();
    });
    ab.querySelectorAll('[data-qdeq]').forEach((b: any) => b.onclick = async () => {
      await __cliCtx.act(() => __cliCtx.api('/admin/ai-queue/dequeue', { id: b.dataset.qdeq }), 'Убран из очереди');
      re();
    });
  }
  else if (__cliCtx.AT === 'aihistory') {
    ab.innerHTML = `
      <div class="panel" style="background:linear-gradient(135deg, #f0fdf4 0%, #ecfdf5 100%);border:1px solid #bbf7d0">
        <div class="row sp" style="flex-wrap:wrap;gap:12px;align-items:flex-start">
          <div style="flex:1;min-width:280px">
            <h2 style="margin:0 0 6px;color:#065f46">📜 История запросов к нейросети (ИИ)</h2>
            <div class="small" style="color:#047857">
              Полный журнал всех обращений к искусственному интеллекту: симуляция матчей, генерация портретов игроков, жеребьевка и трансферы. Показан точный текст каждого отправленного запроса (промпт) и полученный ответ.
            </div>
          </div>
          <div class="row" style="gap:8px">
            <button class="btn sm" id="aih_reload">🔄 Обновить</button>
            <button class="btn sm red" id="aih_clear">🗑 Очистить историю</button>
          </div>
        </div>
        <div id="aih_stats" class="row" style="gap:12px;margin-top:14px;flex-wrap:wrap"></div>
      </div>

      <div class="panel" style="padding:14px 18px;margin-bottom:14px">
        <div class="row" style="gap:12px;flex-wrap:wrap;align-items:flex-end">
          <div style="flex:2;min-width:240px">
            <label style="font-size:12px;font-weight:600;margin-bottom:4px">Поиск по тексту запроса / ответу / ошибке</label>
            <input id="aih_search" placeholder="Введите слово или фразу из промпта..." style="width:100%">
          </div>
          <div style="flex:1;min-width:160px">
            <label style="font-size:12px;font-weight:600;margin-bottom:4px">Тип задачи</label>
            <select id="aih_filter_task" style="width:100%"><option value="">Все задачи</option></select>
          </div>
          <div style="flex:1;min-width:140px">
            <label style="font-size:12px;font-weight:600;margin-bottom:4px">Статус</label>
            <select id="aih_filter_status" style="width:100%">
              <option value="">Все статусы</option>
              <option value="ok">✅ Только успешные</option>
              <option value="error">❌ Только ошибки</option>
            </select>
          </div>
        </div>
      </div>

      <div id="aih_list">Загрузка истории...</div>
    `;

    const loadHistory = async () => {
      if (__cliCtx.AT !== 'aihistory' || !isAlive()) return;
      const q = encodeURIComponent(ab.querySelector('#aih_search')?.value || '');
      const task = encodeURIComponent(ab.querySelector('#aih_filter_task')?.value || '');
      const status = encodeURIComponent(ab.querySelector('#aih_filter_status')?.value || '');
      const res = await __cliCtx.api(`/admin/ai-history?q=${q}&task=${task}&status=${status}&limit=100`);
      if (__cliCtx.AT !== 'aihistory' || !isAlive()) return;
      const listEl = ab.querySelector('#aih_list');
      const statsEl = ab.querySelector('#aih_stats');
      if (!listEl || !statsEl) return;
      if (!res || !res.ok) {
        listEl.innerHTML = '<div class="empty">Не удалось загрузить историю.</div>';
        return;
      }

      const st = res.stats || { total: 0, ok: 0, errors: 0, avgMs: 0 };
      statsEl.innerHTML = `
        <span class="tag" style="background:#fff;border:1px solid #a7f3d0;font-weight:700;color:#065f46;padding:5px 12px">Всего запросов: ${st.total}</span>
        <span class="tag" style="background:#dcfce7;border:1px solid #86efac;font-weight:700;color:#166534;padding:5px 12px">✅ Успешно: ${st.ok}</span>
        <span class="tag" style="background:#fee2e2;border:1px solid #fca5a5;font-weight:700;color:#991b1b;padding:5px 12px">❌ Ошибок: ${st.errors}</span>
        <span class="tag" style="background:#f1f5f9;border:1px solid #cbd5e1;font-weight:700;color:#334155;padding:5px 12px">⚡ Среднее время: ${st.avgMs} мс</span>
      `;

      const sel = ab.querySelector('#aih_filter_task');
      if (sel && sel.options.length <= 1 && res.tasks) {
        res.tasks.forEach((t: any) => {
          const opt = document.createElement('option');
          opt.value = t;
          opt.textContent = t;
          sel.appendChild(opt);
        });
      }

      if (!res.items || !res.items.length) {
        listEl.innerHTML = '<div class="panel empty" style="text-align:center;padding:36px">Пока нет записей в истории запросов к ИИ. Как только нейросеть получит запрос (симуляция матча, создание портрета игрока и др.), он сразу отобразится здесь с полным текстом.</div>';
        return;
      }

      listEl.innerHTML = res.items.map((item: any, idx: any) => {
        const timeStr = item.iso ? new Date(item.iso).toLocaleString('ru-RU') : (item.ts ? new Date(item.ts).toLocaleString('ru-RU') : '—');
        const isOk = item.ok;
        const provBadge = item.provider ? `<span class="tag" style="background:#e0f2fe;color:#0369a1;border-color:#bae6fd;font-weight:600">${__cliCtx.e(item.provider)}${item.model ? ': ' + __cliCtx.e(item.model) : ''}</span>` : '';
        const taskBadge = `<span class="tag" style="background:#ede9fe;color:#5b21b6;border-color:#ddd6fe;font-weight:700">${__cliCtx.e(item.task || 'Запрос')}</span>`;
        const statusBadge = isOk
          ? `<span class="tag" style="background:#dcfce7;color:#166534;border-color:#86efac;font-weight:700">✅ Успешно (${item.ms || 0} мс)</span>`
          : `<span class="tag" style="background:#fee2e2;color:#991b1b;border-color:#fca5a5;font-weight:700">❌ Ошибка (${item.ms || 0} мс)</span>`;

        const promptPreview = item.userPrompt ? __cliCtx.e(item.userPrompt.slice(0, 180) + (item.userPrompt.length > 180 ? '…' : '')) : '<i class="muted">текст отсутствует</i>';

        return `
          <div class="panel" style="border-left:4px solid ${isOk ? '#22c55e' : '#ef4444'};margin-bottom:12px;padding:14px 16px">
            <div class="row sp" style="flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:8px">
              <div class="row" style="gap:8px;flex-wrap:wrap;align-items:center">
                <b style="font-size:13px;color:#475569">${timeStr}</b>
                ${taskBadge}
                ${provBadge}
                ${statusBadge}
              </div>
              <div>
                <button class="btn sm alt aih-toggle" data-idx="${idx}" style="font-size:12px">👁 Показать полный текст</button>
              </div>
            </div>

            <div style="font-size:13px;color:#1e293b;margin:6px 0;line-height:1.4">
              <b>Текст запроса (начало):</b> <span style="font-family:ui-monospace,monospace;background:#f8fafc;padding:2px 6px;border-radius:4px;border:1px solid #e2e8f0">${promptPreview}</span>
            </div>

            ${!isOk && item.err ? `<div class="warn" style="margin:8px 0;padding:8px 12px;font-size:13px"><b>Ошибка выполнения:</b> ${__cliCtx.e(item.err)}</div>` : ''}

            <div id="aih_detail_${idx}" style="display:none;margin-top:14px;padding-top:14px;border-top:1px dashed var(--line)">
              <div style="margin-bottom:14px">
                <div class="row sp" style="margin-bottom:6px">
                  <label style="font-weight:800;color:#0f172a;margin:0">📥 Точный текст отправленного запроса (User Prompt):</label>
                  <button class="btn sm aih-copy" data-target="aih_prompt_${idx}" style="font-size:11px">📋 Скопировать текст запроса</button>
                </div>
                <pre id="aih_prompt_${idx}" style="margin:0;padding:12px;background:#0f172a;color:#f8fafc;border-radius:8px;font:12px/1.5 ui-monospace,Consolas,monospace;white-space:pre-wrap;word-break:break-word;max-height:360px;overflow-y:auto">${__cliCtx.e(item.userPrompt || '(пусто)')}</pre>
              </div>

              ${item.systemPrompt ? `
                <div style="margin-bottom:14px">
                  <div class="row sp" style="margin-bottom:6px">
                    <label style="font-weight:700;color:#475569;margin:0">⚙️ Системная инструкция (System Prompt):</label>
                    <button class="btn sm aih-copy" data-target="aih_sys_${idx}" style="font-size:11px">📋 Скопировать</button>
                  </div>
                  <pre id="aih_sys_${idx}" style="margin:0;padding:10px;background:#f1f5f9;color:#334155;border-radius:6px;font:11px/1.4 ui-monospace,Consolas,monospace;white-space:pre-wrap;word-break:break-word;max-height:180px;overflow-y:auto">${__cliCtx.e(item.systemPrompt)}</pre>
                </div>
              ` : ''}

              <div>
                <div class="row sp" style="margin-bottom:6px">
                  <label style="font-weight:800;color:#0f172a;margin:0">📤 Ответ нейросети (AI Response):</label>
                  <button class="btn sm aih-copy" data-target="aih_resp_${idx}" style="font-size:11px">📋 Скопировать ответ</button>
                </div>
                <pre id="aih_resp_${idx}" style="margin:0;padding:12px;background:#1e293b;color:#e2e8f0;border-radius:8px;font:12px/1.5 ui-monospace,Consolas,monospace;white-space:pre-wrap;word-break:break-word;max-height:360px;overflow-y:auto">${__cliCtx.e(item.response || (item.ok ? '(пустой ответ)' : item.err || 'Ошибка'))}</pre>
              </div>
            </div>
          </div>
        `;
      }).join('');

      ab.querySelectorAll('.aih-toggle').forEach((b: any) => {
        b.onclick = () => {
          const det = __cliCtx.$(`#aih_detail_${b.dataset.idx}`);
          if (det) {
            const isHidden = det.style.display === 'none';
            det.style.display = isHidden ? 'block' : 'none';
            b.textContent = isHidden ? '✕ Скрыть текст' : '👁 Показать полный текст';
          }
        };
      });

      ab.querySelectorAll('.aih-copy').forEach((b: any) => {
        b.onclick = () => {
          const el = __cliCtx.$(`#${b.dataset.target}`);
          if (el) {
            navigator.clipboard.writeText(el.innerText || el.textContent || '').then(() => {
              const old = b.textContent;
              b.textContent = '✅ Скопировано!';
              setTimeout(() => { b.textContent = old; }, 1500);
            }).catch(() => __cliCtx.toast('Не удалось скопировать'));
          }
        };
      });
    };

    let searchTimer: any;
    const aihSearch = ab.querySelector('#aih_search');
    const aihTask = ab.querySelector('#aih_filter_task');
    const aihStatus = ab.querySelector('#aih_filter_status');
    const aihReload = ab.querySelector('#aih_reload');
    const aihClear = ab.querySelector('#aih_clear');
    if (aihSearch) aihSearch.oninput = () => { clearTimeout(searchTimer); searchTimer = setTimeout(loadHistory, 300); };
    if (aihTask) aihTask.onchange = loadHistory;
    if (aihStatus) aihStatus.onchange = loadHistory;
    if (aihReload) aihReload.onclick = loadHistory;
    if (aihClear) aihClear.onclick = async () => {
      if (confirm('Вы уверены, что хотите полностью очистить журнал истории запросов к ИИ?')) {
        await __cliCtx.act(() => __cliCtx.api('/admin/ai-history/clear', {}), 'История ИИ очищена');
        loadHistory();
      }
    };

    loadHistory();
  }
  else if (__cliCtx.AT === 'ads') {
    const ext = await __cliCtx.ensureExt();
    if (__cliCtx.AT !== 'ads' || !isAlive()) return;
    await ext.renderAdminAdsTab(ab, ov, re);
  }
  else if (__cliCtx.AT === 'ad_errors') {
    const ext = await __cliCtx.ensureExt();
    if (__cliCtx.AT !== 'ad_errors' || !isAlive()) return;
    await ext.renderAdminAdErrorsTab(ab, ov, re);
  }
  else if (__cliCtx.AT === 'fines') {
    const fnExt = await __cliCtx.ensureFines();
    if (__cliCtx.AT !== 'fines' || !isAlive()) return;
    await fnExt.renderAdminFinesTab(ab, ov, re);
  }
  else if (__cliCtx.AT === 'board_goals') {
    const bgExt = await __cliCtx.ensureBoardGoals();
    if (__cliCtx.AT !== 'board_goals' || !isAlive()) return;
    await bgExt.renderAdminBoardGoalsTab(ab, re, { api: __cliCtx.api, e: __cliCtx.e, toast: __cliCtx.toast, teamLogo: __cliCtx.teamLogo });
  }
  else if (__cliCtx.AT === 'fan_awards') {
    const faExt = await __cliCtx.ensureFanAwards();
    if (__cliCtx.AT !== 'fan_awards' || !isAlive()) return;
    await faExt.renderAdminFanAwardsTab(ab, { api: __cliCtx.api, e: __cliCtx.e, toast: __cliCtx.toast, teamLogo: __cliCtx.teamLogo, isAdmin: () => __cliCtx.S.me?.role === 'admin' });
  }
  else if (__cliCtx.AT === 'stability') {
    const stbExt = await __cliCtx.ensureStability();
    if (__cliCtx.AT !== 'stability' || !isAlive()) return;
    await stbExt.renderAdminStabilityTab(ab, ov, re, {
      api: __cliCtx.api,
      act: __cliCtx.act,
      e: __cliCtx.e,
      toast: __cliCtx.toast,
      getToken: () => __cliCtx.S.tok || '',
      getCode: () => __cliCtx.S.code || ''
    });
  }
  else if (__cliCtx.AT === 'diagnostics') {
    await renderAdminDiagnosticsTab(ab, {
      api: __cliCtx.api,
      e: __cliCtx.e,
      toast: __cliCtx.toast
    }, () => __cliCtx.AT === 'diagnostics' && isAlive());
  }
  else if (__cliCtx.AT === 'ai') {
    ab.innerHTML = '<div class="panel">Загрузка данных ИИ и ключей…</div>';
    const fmtNum = (n: any) => Number(n || 0).toLocaleString('ru-RU');
    const fmtTime = (ms: any) => ms ? new Date(ms).toLocaleTimeString('ru-RU') : '—';
    const statusBadge = (st: any, sec: any) => {
      if (st === 'ready') return '<span class="tag" style="background:#dcfce7;color:#166534;border-color:#86efac;font-weight:700">🟢 Активен</span>';
      if (st === 'cooling') return `<span class="tag" style="background:#fef3c7;color:#92400e;border-color:#fcd34d;font-weight:700">⏳ Пауза 429${sec ? ` (${sec}с)` : ''}</span>`;
      if (st === 'daily_limit') return `<span class="tag" style="background:#ffedd5;color:#9a3412;border-color:#fdba74;font-weight:700">🟠 Дневной лимит${sec ? ` (${Math.ceil(sec / 60)}м)` : ''}</span>`;
      if (st === 'auth_error') return '<span class="tag" style="background:#fee2e2;color:#991b1b;border-color:#fca5a5;font-weight:700">🔴 Ошибка ключа (401/403)</span>';
      return `<span class="tag">${__cliCtx.e(st)}</span>`;
    };

    let lastTestBoxHtml = '';
    const renderAiPanel = async (presetData?: any) => {
      if (__cliCtx.AT !== 'ai' || !isAlive()) return;
      const d = presetData || await __cliCtx.api('/admin/ai-status');
      if (__cliCtx.AT !== 'ai' || !isAlive()) return;
      if (!d || !d.ok) {
        ab.innerHTML = '<div class="empty panel">Не удалось загрузить статус ИИ.</div>';
        return;
      }
      const sum = d.summary || {};
      const cfg = d.appConfig || d.limitsConfig || {};
      const mods = d.models || {};
      const proxy = d.proxy || {};
      const keys = d.keys || [];
      const presets = Array.isArray(mods.presets) && mods.presets.length
        ? mods.presets
        : ['gemini-4-hydrogen', 'gemini-3.6-flash', 'gemini-3.5-flash', 'gemini-3.5-flash-lite', 'gemini-3.1-flash-lite'];
      const curModel = mods.primary || 'gemini-4-hydrogen';
      const isPresetModel = presets.includes(curModel);

      ab.innerHTML = `
        <div class="panel" style="background:linear-gradient(135deg,#ecfdf5 0%,#f0f9ff 100%);border:1px solid #a7f3d0">
          <div class="row sp" style="flex-wrap:wrap;gap:12px;align-items:flex-start">
            <div style="flex:1;min-width:260px">
              <h2 style="margin:0 0 6px;color:#065f46">🧠 ИИ: модель, ключи и Cloudflare Worker</h2>
              <div class="small" style="color:#047857;line-height:1.5">
                Активная модель Gemini: <b><code>${__cliCtx.e(curModel)}</code></b> · Балансировка: <b>Round-Robin</b> по всем активным ключам
                <br>
                Прокси: ${proxy.active
                  ? `<span style="color:#065f46;font-weight:700">🟢 Cloudflare Worker</span> (<code>${__cliCtx.e(proxy.workerUrl)}</code>${proxy.hasWorkerSecret ? ' · секрет задан' : ''})`
                  : '<span class="muted">⚪ Напрямую (Cloudflare Worker не задан)</span>'}
              </div>
            </div>
            <div class="row" style="gap:8px;flex-wrap:wrap">
              <button type="button" class="btn sm" id="ai_refresh_btn">🔄 Обновить</button>
              <button type="button" class="btn sm alt" id="ai_test_all_btn" ${!keys.length ? 'disabled' : ''}>🧪 Проверить все ключи</button>
              <button type="button" class="btn sm alt" id="ai_reset_all_btn" ${!keys.length ? 'disabled' : ''}>🔓 Сбросить паузы</button>
            </div>
          </div>

          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(195px,1fr));gap:10px;margin-top:14px">
            <div style="background:#fff;border:1px solid #d1fae5;border-radius:8px;padding:10px 12px">
              <div class="small muted">Ключи Gemini</div>
              <div style="font-size:20px;font-weight:800;color:#065f46;margin:2px 0">${sum.readyKeys || 0} / ${sum.totalKeys || 0} <span style="font-size:12px;font-weight:600">готово</span></div>
              <div class="small muted">На паузе: ${sum.coolingKeys || 0} · Ошибки: ${sum.invalidKeys || 0}</div>
            </div>
            <div style="background:#fff;border:1px solid #ddd6fe;border-radius:8px;padding:10px 12px">
              <div class="small muted">Запросы за сутки (${__cliCtx.e(d.today)})</div>
              <div style="font-size:20px;font-weight:800;color:#5b21b6;margin:2px 0">${fmtNum(sum.rpdToday)}</div>
              <div class="small muted">Успешно: ${fmtNum(sum.okToday)} · Успех: ${sum.successRate ?? 100}%</div>
            </div>
            <div style="background:#fff;border:1px solid #fecaca;border-radius:8px;padding:10px 12px">
              <div class="small muted">Ошибки и 429 за сутки</div>
              <div style="font-size:20px;font-weight:800;color:#991b1b;margin:2px 0">${fmtNum(sum.errorsToday)}</div>
              <div class="small muted">429-лимитов: ${fmtNum(sum.rateLimitsToday)}</div>
            </div>
            <div style="background:#fff;border:1px solid #fde68a;border-radius:8px;padding:10px 12px">
              <div class="small muted">Токены за сутки и скорость</div>
              <div style="font-size:20px;font-weight:800;color:#92400e;margin:2px 0">${fmtNum(sum.tokensToday)}</div>
              <div class="small muted">Ср. ответ: ${sum.avgMs || 0} мс</div>
            </div>
          </div>
        </div>

        <div id="ai_test_results">${lastTestBoxHtml}</div>

        <div class="panel">
          <h3>⚙️ Модель ИИ и Cloudflare Worker</h3>
          <div class="grid g2">
            <div>
              <label>Модель Gemini (одна для всех ключей)</label>
              <select id="ai_primary_model_sel">
                ${presets.map((m: any) => `<option value="${__cliCtx.e(m)}" ${curModel === m ? 'selected' : ''}>${__cliCtx.e(m)}</option>`).join('')}
                <option value="__custom__" ${!isPresetModel ? 'selected' : ''}>Своя модель…</option>
              </select>
              <input id="ai_primary_model" value="${__cliCtx.e(curModel)}" placeholder="gemini-4-hydrogen" style="margin-top:6px;${isPresetModel ? 'display:none' : ''}">
              <div class="small muted" style="margin-top:3px">Все ключи Gemini работают на этой выбранной модели по кругу (Round-Robin).</div>
            </div>
            <div>
              <label>URL Cloudflare Worker (прокси)</label>
              <input id="ai_worker_url" value="${__cliCtx.e(proxy.workerUrl || '')}" placeholder="https://my-proxy.workers.dev">
              <div class="small muted" style="margin-top:3px">Запросы к Gemini (/gemini), Mistral (/mistral), OpenRouter (/openrouter) и Telegram (/telegram) пойдут через этот Worker.</div>
            </div>
          </div>

          <div class="grid g2" style="margin-top:10px">
            <div>
              <label>PROXY_SECRET (заголовок <code>x-proxy-secret</code>)</label>
              <input id="ai_worker_secret" type="password" value="" autocomplete="off" placeholder="${proxy.hasWorkerSecret ? '•••••• (задан, оставьте пустым чтобы не менять)' : 'Введите PROXY_SECRET из настроек Worker'}">
              ${proxy.hasWorkerSecret ? `<label style="display:inline-flex;align-items:center;gap:6px;cursor:pointer;margin-top:4px;font-size:12px"><input type="checkbox" id="ai_clear_worker_secret" style="width:auto"> Очистить PROXY_SECRET</label>` : ''}
            </div>
            <div style="display:flex;align-items:flex-end">
              <div class="small muted" style="line-height:1.45">
                В Cloudflare Worker: <code>PROXY_SECRET</code> в Variables. Оставьте поле URL пустым, чтобы отправлять запросы напрямую.
              </div>
            </div>
          </div>

          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px;margin-top:12px">
            <div>
              <label>Макс. ИИ-запросов на матч</label>
              <input id="ai_max_calls" type="number" min="1" value="${cfg.maxAiCalls || 12}">
            </div>
            <div>
              <label>Матчей в ИИ одновременно</label>
              <input id="ai_parallel" type="number" min="1" value="${cfg.aiParallel || 2}">
            </div>
            <div>
              <label>Запрос за … сек до матча</label>
              <input id="ai_lead_sec" type="number" min="0" max="900" value="${cfg.aiLeadSec ?? 240}">
            </div>
            <div>
              <label>Запросов на матч (части)</label>
              <select id="ai_chunks">
                <option value="2" selected>2 (по таймам — 2 части)</option>
              </select>
            </div>
          </div>

          <div class="row" style="gap:18px;flex-wrap:wrap;margin-top:12px">
            <label style="display:inline-flex;align-items:center;gap:6px;cursor:pointer"><input type="checkbox" id="ai_grounding" ${cfg.grounding ? 'checked' : ''} style="width:auto"> Поиск Google при создании карточек</label>
            <label style="display:inline-flex;align-items:center;gap:6px;cursor:pointer"><input type="checkbox" id="ai_auto" ${cfg.auto ? 'checked' : ''} style="width:auto"> Автозапуск матчей по расписанию</label>
            <span class="small muted">Лимит вопросов в интервью MOTM: <b>${cfg.interviewLimit || 3}</b> на игрока за матч</span>
          </div>

          <div style="margin-top:14px">
            <button type="button" class="btn" id="ai_save_btn">💾 Сохранить настройки ИИ и прокси</button>
          </div>
        </div>

        <div class="panel">
          <div class="row sp" style="flex-wrap:wrap;gap:8px;margin-bottom:8px">
            <h3 style="margin:0">🔑 Ключи Gemini (${keys.length})</h3>
            ${mods.mistral || mods.openrouter ? `<span class="small muted">Цепочка резерва (после 3 ошибок): ${mods.mistral ? `Mistral (<code>${__cliCtx.e(mods.mistral)}</code>${mods.mistralUsingFallback ? ' · запасная' : ''}, зап. <code>${__cliCtx.e(mods.mistralFallback || 'ministral-8b-latest')}</code>) ` : ''}${mods.openrouter ? `→ OpenRouter (<code>${__cliCtx.e(mods.openrouter)}</code>)` : ''}</span>` : ''}
          </div>
          <p class="small muted" style="margin:0 0 12px;line-height:1.45">
            Все запросы равномерно распределяются по ключам (Round-Robin) на выбранной модели <code>${__cliCtx.e(curModel)}</code>. При 429 или ошибке ключ уходит на паузу и запрос переходит на следующий ключ. Список ключей редактируется во вкладке «⚙️ Настройки».
          </p>

          ${keys.length ? `<div style="display:grid;gap:10px">
            ${keys.map((k: any) => `
              <div style="border:1px solid var(--line);border-left:4px solid ${k.status === 'ready' ? '#16a34a' : k.status === 'auth_error' ? '#dc2626' : '#d97706'};border-radius:8px;padding:12px 14px;background:#fff">
                <div class="row sp" style="flex-wrap:wrap;gap:8px;align-items:center">
                  <div class="row" style="gap:8px;flex-wrap:wrap;align-items:center">
                    <b style="font-size:15px">Ключ #${k.index} <code style="background:var(--soft);padding:2px 6px;border-radius:4px">${__cliCtx.e(k.tail)}</code></b>
                    <span class="tag">${__cliCtx.e(k.source)}</span>
                    ${statusBadge(k.status, k.cooldownRemainingSec)}
                  </div>
                  <div class="row" style="gap:6px">
                    <button type="button" class="btn sm alt" data-ai-test="${__cliCtx.e(k.keyId)}">🧪 Тест</button>
                    <button type="button" class="btn sm alt" data-ai-reset="${__cliCtx.e(k.keyId)}">🔓 Сброс паузы</button>
                  </div>
                </div>

                <div class="row" style="gap:12px;flex-wrap:wrap;margin-top:8px;font-size:12px;color:#475569">
                  <span>📨 Запросов: <b>${fmtNum(k.rpdToday)}</b></span>
                  <span>✅ Успешно: <b>${fmtNum(k.okToday)}</b></span>
                  <span>❌ Ошибок: <b>${fmtNum(k.errorsToday)}</b></span>
                  <span>⚠️ 429: <b>${fmtNum(k.rateLimitsToday)}</b></span>
                  <span>🪙 Токены: <b>${fmtNum(k.tokensToday)}</b></span>
                  <span>⚡ Ср. время: <b>${k.avgMs} мс</b></span>
                  <span>🕒 Посл. запрос: <b>${fmtTime(k.lastUsedAt)}</b></span>
                </div>

                ${k.lastError ? `<div class="warn" style="margin-top:8px;padding:7px 10px;font-size:12px"><b>Последняя ошибка (${k.lastErrorStatus || '—'}, ${fmtTime(k.lastErrorAt)}):</b> ${__cliCtx.e(k.lastError)}</div>` : ''}
              </div>
            `).join('')}
          </div>` : '<div class="empty">Ключи Gemini не найдены. Добавьте ключи во вкладке «Настройки» или через переменную окружения GEMINI_API_KEY.</div>'}
        </div>
      `;

      const aiRefreshBtn = ab.querySelector('#ai_refresh_btn');
      if (aiRefreshBtn) aiRefreshBtn.onclick = () => renderAiPanel();

      const aiPrimarySel = ab.querySelector('#ai_primary_model_sel');
      if (aiPrimarySel) {
        aiPrimarySel.onchange = () => {
          const selVal = aiPrimarySel.value;
          const inp = ab.querySelector('#ai_primary_model');
          if (!inp) return;
          if (selVal === '__custom__') {
            inp.style.display = '';
            inp.focus();
          } else {
            inp.style.display = 'none';
            inp.value = selVal;
          }
        };
      }

      const aiSaveBtn = ab.querySelector('#ai_save_btn');
      if (aiSaveBtn) {
        aiSaveBtn.onclick = async () => {
          const selVal = ab.querySelector('#ai_primary_model_sel')?.value;
          const primaryModel = selVal === '__custom__' ? (ab.querySelector('#ai_primary_model')?.value?.trim() || 'gemini-4-hydrogen') : (selVal || curModel);
          const clearEl = ab.querySelector('#ai_clear_worker_secret');
          const updated = await __cliCtx.act(() => __cliCtx.api('/admin/ai/settings', {
            primaryModel,
            workerUrl: ab.querySelector('#ai_worker_url')?.value?.trim() || '',
            workerSecret: ab.querySelector('#ai_worker_secret')?.value || '',
            clearWorkerSecret: !!(clearEl && clearEl.checked),
            maxAiCalls: +(ab.querySelector('#ai_max_calls')?.value || 12),
            aiParallel: +(ab.querySelector('#ai_parallel')?.value || 2),
            aiLeadSec: +(ab.querySelector('#ai_lead_sec')?.value ?? 240),
            chunks: +(ab.querySelector('#ai_chunks')?.value || 2),
            grounding: !!ab.querySelector('#ai_grounding')?.checked,
            auto: !!ab.querySelector('#ai_auto')?.checked
          }), 'Настройки ИИ и Cloudflare Worker сохранены');
          if (updated && isAlive()) renderAiPanel(updated);
        };
      }

      const aiResetAllBtn = ab.querySelector('#ai_reset_all_btn');
      if (aiResetAllBtn) {
        aiResetAllBtn.onclick = async () => {
          const updated = await __cliCtx.act(() => __cliCtx.api('/admin/ai/reset-cooldowns', {}), 'Паузы всех ключей сброшены');
          if (updated && isAlive()) renderAiPanel(updated);
        };
      }

      ab.querySelectorAll('[data-ai-reset]').forEach((btn: any) => {
        btn.onclick = async () => {
          const updated = await __cliCtx.act(() => __cliCtx.api('/admin/ai/reset-cooldowns', { keyId: btn.dataset.aiReset }), 'Пауза ключа сброшена');
          if (updated && isAlive()) renderAiPanel(updated);
        };
      });

      const runKeyTest = async (keyId: any) => {
        const selVal = ab.querySelector('#ai_primary_model_sel')?.value;
        const testedModel = (selVal === '__custom__' ? ab.querySelector('#ai_primary_model')?.value?.trim() : selVal) || mods.primary;
        const res = await __cliCtx.act(() => __cliCtx.api('/admin/ai/test-key', { keyId, model: testedModel }));
        if (res && res.results && isAlive()) {
          lastTestBoxHtml = `<div class="panel" style="border-left:4px solid #0284c7;background:#f0f9ff">
            <div class="row sp" style="margin-bottom:6px"><b>🧪 Результат проверки ключей (${__cliCtx.e(testedModel)})</b><button type="button" class="btn sm alt" onclick="this.closest('.panel').remove()">✕</button></div>
            <div style="display:grid;gap:6px">
              ${res.results.map((r: any) => r.ok
                ? `<div class="small" style="color:#166534">✅ Ключ <code>${__cliCtx.e(r.tail)}</code> (${__cliCtx.e(r.model)}) — ответ «${__cliCtx.e(r.reply)}» за <b>${r.ms} мс</b> (токенов: ${r.usage?.totalTokens || 0})</div>`
                : `<div class="small" style="color:#991b1b">❌ Ключ <code>${__cliCtx.e(r.tail)}</code> (${__cliCtx.e(r.model)}) — ошибка ${r.status || ''}: ${__cliCtx.e(r.error)}</div>`
              ).join('')}
            </div>
          </div>`;
          renderAiPanel(res.status);
        }
      };

      const aiTestAllBtn = ab.querySelector('#ai_test_all_btn');
      if (aiTestAllBtn) aiTestAllBtn.onclick = () => runKeyTest('');
      ab.querySelectorAll('[data-ai-test]').forEach((btn: any) => {
        btn.onclick = () => runKeyTest(btn.dataset.aiTest);
      });
    };

    await renderAiPanel();
  }
  else if (__cliCtx.AT === 'settings') {
    const s = ov.settings, k = ov.keys, mo = ov.models || {};
    ab.innerHTML = `<div class="panel" style="border:1px solid ${s.secretsStatus?.parseError ? '#fca5a5' : (s.secretsStatus?.empty || s.secretsStatus?.exists === false ? '#fde68a' : '#86efac')};background:${s.secretsStatus?.parseError ? '#fef2f2' : (s.secretsStatus?.empty || s.secretsStatus?.exists === false ? '#fffbeb' : '#f0fdf4')};margin-bottom:14px">
      <div class="row sp" style="align-items:center;flex-wrap:wrap;gap:10px">
        <div style="flex:1;min-width:240px">
          <h3 style="margin:0 0 4px;color:${s.secretsStatus?.parseError ? '#991b1b' : (s.secretsStatus?.empty || s.secretsStatus?.exists === false ? '#92400e' : '#166534')}">📁 Отдельный файл секретов: ${__cliCtx.e(s.secretsStatus?.location || 'secrets.json')}</h3>
          <p class="small muted" style="margin:0">Файл <code>secrets.json</code> лежит в корне проекта рядом с <code>server.ts</code> и защищён от прямого доступа по HTTP. Не публикуйте заполненные ключи в публичный репозиторий; также можно загрузить или вставить JSON кнопками справа.</p>
          <div class="small muted" style="margin-top:4px">Сейчас активно: БД <b>${s.pgActive ? 'PostgreSQL' : (s.hasDatabaseUrl ? 'PostgreSQL (ошибка)' : 'нет')}</b> · Gemini <b>${k.geminiCount || 0}</b> · Mistral <b>${k.mistralCount || 0}</b> · OpenRouter <b>${k.openrouterCount || 0}</b> · Worker <b>${s.workerUrl ? 'да' : 'нет'}</b> · Telegram <b>${s.hasTgToken ? 'да' : 'нет'}</b> · Flyer <b>${s.hasFlyeroApiKey ? 'да' : 'нет'}</b> · MGRAM <b>${s.hasMgramApiKey ? 'да' : 'нет'}</b></div>
          ${s.secretsStatus?.parseError ? `<div style="margin-top:6px;font-size:12px;color:#991b1b"><b>Ошибка JSON в файле:</b> ${__cliCtx.e(s.secretsStatus.parseError)}</div>` : ''}
        </div>
        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
          ${s.secretsStatus?.parseError
            ? '<span class="tag" style="background:#fee2e2;color:#991b1b;border-color:#fca5a5;font-weight:700">Ошибка JSON</span>'
            : (s.secretsStatus?.exists === false
              ? '<span class="tag" style="background:#fef3c7;color:#92400e;border-color:#fde68a;font-weight:700">Файл не найден</span>'
              : (s.secretsStatus?.empty
                ? '<span class="tag" style="background:#fef3c7;color:#92400e;border-color:#fde68a;font-weight:700">secrets.json пустой</span>'
                : '<span class="tag" style="background:#dcfce7;color:#166534;border-color:#86efac;font-weight:700">secrets.json загружен</span>'))}
          <label class="btn alt sm" id="btn_import_secrets" style="position:relative;overflow:hidden;cursor:pointer;display:inline-flex;align-items:center">📤 Загрузить secrets.json<input type="file" id="inp_import_secrets" accept=".json,application/json" style="position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer"></label>
          <button type="button" class="btn alt sm" id="btn_paste_secrets">📋 Вставить JSON</button>
        </div>
      </div>
      <div id="box_paste_secrets" hidden style="margin-top:10px;padding-top:10px;border-top:1px solid rgba(0,0,0,0.08)">
        <label style="font-size:12px">Вставьте содержимое вашего файла <code>secrets.json</code>:</label>
        <textarea id="txt_import_secrets" rows="6" style="font:12px/1.4 ui-monospace,Consolas,monospace" placeholder='{
  "databaseUrl": "postgresql://...",
  "geminiKeys": ["..."],
  "workerUrl": "https://...",
  "tgToken": "...",
  "tgChat": "@..."
}'></textarea>
        <div class="row" style="margin-top:8px;gap:8px">
          <button type="button" class="btn sm" id="btn_apply_paste_secrets">Применить JSON в secrets.json</button>
          <button type="button" class="btn alt sm" id="btn_cancel_paste_secrets">Отмена</button>
        </div>
      </div>
    </div>
    <div class="panel"><h3>Код администратора</h3><div class="code">${__cliCtx.e(s.adminCode)}</div><p class="muted small">Его можно переопределить переменной окружения ADMIN_CODE.</p></div>
    <div class="panel">
      <div class="row sp" style="flex-wrap:wrap;gap:8px;margin-bottom:6px">
        <h3 style="margin:0">🗄 База данных (URL в secrets.json)</h3>
        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
          ${s.pgActive
            ? '<span class="tag" style="background:#dcfce7;color:#166534;border-color:#86efac;font-weight:700">PostgreSQL активен</span>'
            : (s.hasDatabaseUrl
              ? '<span class="tag" style="background:#fef2f2;color:#991b1b;border-color:#fca5a5;font-weight:700">PostgreSQL недоступен · откат на db.json запрещён</span>'
              : '<span class="tag">Локальный файл data/db.json</span>')}
          <button type="button" class="btn alt sm" id="pg_reconnect_btn">🔄 Проверить и переподключить БД</button>
        </div>
      </div>
      <label>PostgreSQL / Neon URL (<code>databaseUrl</code> или <code>url</code> в <code>secrets.json</code>)</label>
      <input id="s_database_url" type="password" value="" autocomplete="off" placeholder="${s.hasDatabaseUrl ? __cliCtx.e(s.databaseUrlMasked || '••••••') + ' (задан, пусто — не менять)' : 'postgresql://user:password@host/db?sslmode=require'}">
      ${s.hasDatabaseUrl ? `<label style="display:inline-flex;align-items:center;gap:6px;cursor:pointer;margin-top:6px;font-size:12px"><input type="checkbox" id="s_clear_database_url" style="width:auto"> Очистить URL базы данных (перейти на локальный data/db.json)</label>` : ''}
      ${s.pgError && !s.pgActive ? `<div style="background:#fef2f2;border:1px solid #fca5a5;color:#991b1b;padding:8px 10px;border-radius:8px;margin-top:6px;font-size:12px"><b>Ошибка PostgreSQL:</b> ${__cliCtx.e(s.pgError)}</div>` : ''}
      <div class="small muted" style="margin-top:4px">Хранится в <code>secrets.json</code> (ключ <code>databaseUrl</code>, также поддерживаются <code>url</code>, <code>pgUrl</code>, <code>postgresUrl</code>). Подключается сразу после сохранения без перезапуска.</div>
      <div style="margin-top:12px;padding-top:12px;border-top:1px solid #e5e7eb">
        <div class="row sp" style="flex-wrap:wrap;gap:8px;align-items:center">
          <div>
            <b style="font-size:13px">🧹 Просмотр и выборочная очистка шаблонных описаний игроков</b>
            <div class="small muted">Сначала загрузите список изменений, отфильтруйте по лиге/типу/имени, снимите галочки с тех, кого не нужно трогать, и примените только к выбранным. В PostgreSQL создаётся бэкап-таблица и кэш в памяти обновляется сразу.</div>
          </div>
        </div>
        <div style="margin-top:8px;display:flex;gap:10px;align-items:center;flex-wrap:wrap;font-size:12px">
          <label style="display:inline-flex;align-items:center;gap:5px;cursor:pointer;margin:0"><input type="checkbox" class="pg-cleanup-reason" value="style:template" checked style="width:auto"> Шаблонный <code>style</code></label>
          <label style="display:inline-flex;align-items:center;gap:5px;cursor:pointer;margin:0"><input type="checkbox" class="pg-cleanup-reason" value="style:star_comparison" checked style="width:auto"> Сравнения со звёздами мира</label>
          <label style="display:inline-flex;align-items:center;gap:5px;cursor:pointer;margin:0"><input type="checkbox" class="pg-cleanup-reason" value="form:broken_object" checked style="width:auto"> Битый <code>form</code> (<code>[object Object]</code>)</label>
          <label style="display:inline-flex;align-items:center;gap:5px;cursor:pointer;margin:0"><input type="checkbox" class="pg-cleanup-reason" value="form:template" checked style="width:auto"> Шаблонный <code>form</code></label>
          <label style="display:inline-flex;align-items:center;gap:5px;cursor:pointer;margin:0"><input type="checkbox" class="pg-cleanup-reason" value="form:national_template" checked style="width:auto"> Шаблонный <code>form</code> (сборные)</label>
          <label style="display:inline-flex;align-items:center;gap:5px;cursor:pointer;margin:0"><input type="checkbox" class="pg-cleanup-reason" value="character:template" checked style="width:auto"> Шаблонный <code>character</code></label>
          <label style="display:inline-flex;align-items:center;gap:5px;cursor:pointer;margin:0"><input type="checkbox" class="pg-cleanup-reason" value="news:template" checked style="width:auto"> Шумовой <code>news</code></label>
          <label style="display:inline-flex;align-items:center;gap:5px;cursor:pointer;margin:0"><input type="checkbox" id="pg_cleanup_trim_long" checked style="width:auto"> Подрезать длинные досье (<code>--trim-long</code>)</label>
        </div>
        <div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap;align-items:center">
          <button type="button" class="btn alt sm" id="pg_cleanup_dry_btn">🔍 Загрузить предпросмотр</button>
          <button type="button" class="btn sm" id="pg_cleanup_apply_btn" disabled>🧹 Применить к выбранным (0)</button>
        </div>
        <div id="pg_cleanup_confirm_box" hidden style="margin-top:8px;background:#fffbeb;border:1px solid #fcd34d;color:#92400e;padding:10px 12px;border-radius:8px;font-size:12px">
          <b id="pg_cleanup_confirm_title">Подтвердите выборочную очистку описаний:</b> перед записью в PostgreSQL будет создана отдельная бэкап-таблица только для выбранных строк, вся замена пройдёт в одной транзакции.
          <div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap">
            <button type="button" class="btn sm" id="pg_cleanup_confirm_yes">✅ Подтвердить и применить</button>
            <button type="button" class="btn alt sm" id="pg_cleanup_confirm_no">Отмена</button>
          </div>
        </div>
        <div id="pg_cleanup_result_box" hidden style="margin-top:10px"></div>
        <div id="pg_cleanup_browser_box" hidden style="margin-top:10px"></div>
      </div>
      <div style="margin-top:12px;padding-top:12px;border-top:1px solid #e5e7eb">
        <div class="row sp" style="flex-wrap:wrap;gap:8px;align-items:center">
          <div>
            <b style="font-size:13px">🧑‍💼 Нормализация тренеров (<code>staff</code>) и судей (<code>referees</code>, <code>assistants</code>)</b>
            <div class="small muted">Приводит строковую/пустую репутацию главных тренеров к числу, заполняет пустой <code>style</code>, добавляет недостающих гл. тренеров, убирает заглушку ИИ и подрезает длинные биографии судей. Таблица <code>coaches</code> — устаревшая (главные тренеры хранятся в <code>staff</code> с ролью <code>head</code>).</div>
          </div>
        </div>
        <div style="margin-top:8px;display:flex;gap:10px;align-items:center;flex-wrap:wrap;font-size:12px">
          <label style="display:inline-flex;align-items:center;gap:5px;cursor:pointer;margin:0"><input type="checkbox" class="pg-staff-reason" value="staff:reputation" checked style="width:auto"> Репутация гл. тренера → число</label>
          <label style="display:inline-flex;align-items:center;gap:5px;cursor:pointer;margin:0"><input type="checkbox" class="pg-staff-reason" value="staff:style" checked style="width:auto"> Стиль гл. тренера (<code>style</code>)</label>
          <label style="display:inline-flex;align-items:center;gap:5px;cursor:pointer;margin:0"><input type="checkbox" class="pg-staff-reason" value="staff:missing_head" checked style="width:auto"> Команды без гл. тренера</label>
          <label style="display:inline-flex;align-items:center;gap:5px;cursor:pointer;margin:0"><input type="checkbox" class="pg-staff-reason" value="referees:bio_trim" checked style="width:auto"> Длинные досье судей (&gt;700)</label>
          <label style="display:inline-flex;align-items:center;gap:5px;cursor:pointer;margin:0"><input type="checkbox" class="pg-staff-reason" value="referees:bio_placeholder" checked style="width:auto"> Заглушка ИИ у судей</label>
          <label style="display:inline-flex;align-items:center;gap:5px;cursor:pointer;margin:0"><input type="checkbox" class="pg-staff-reason" value="assistants:bio_placeholder" checked style="width:auto"> Заглушка ИИ у ассистентов</label>
          <label style="display:inline-flex;align-items:center;gap:5px;cursor:pointer;margin:0"><input type="checkbox" class="pg-staff-reason" value="assistants:bio_trim" checked style="width:auto"> Длинные досье ассистентов (&gt;450)</label>
          <label style="display:inline-flex;align-items:center;gap:5px;cursor:pointer;margin:0"><input type="checkbox" class="pg-staff-reason" value="assistants:city_missing" style="width:auto"> Пустой город ассистента → «Не указан»</label>
        </div>
        <div class="small muted" style="margin-top:4px">Вымышленные города для реальных ассистентов не подставляются — при желании можно явно отметить пустой город как «Не указан».</div>
        <div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap;align-items:center">
          <button type="button" class="btn alt sm" id="pg_staff_dry_btn">🔍 Предпросмотр штаба и судей</button>
          <button type="button" class="btn sm" id="pg_staff_apply_btn" disabled>🛠 Применить к выбранным (0)</button>
        </div>
        <div id="pg_staff_confirm_box" hidden style="margin-top:8px;background:#fffbeb;border:1px solid #fcd34d;color:#92400e;padding:10px 12px;border-radius:8px;font-size:12px">
          <b id="pg_staff_confirm_title">Подтвердите правки штаба и судей:</b> перед обновлением в PostgreSQL будут созданы отдельные резервные таблицы для изменяемых строк, вся операция пройдёт в одной транзакции.
          <div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap">
            <button type="button" class="btn sm" id="pg_staff_confirm_yes">✅ Подтвердить и применить</button>
            <button type="button" class="btn alt sm" id="pg_staff_confirm_no">Отмена</button>
          </div>
        </div>
        <div id="pg_staff_result_box" hidden style="margin-top:10px"></div>
        <div id="pg_staff_browser_box" hidden style="margin-top:10px"></div>
      </div>
    </div>
    <div class="panel"><h3>Нейросеть и Cloudflare Worker</h3><p class="muted small">Цепочка резерва: Gemini (<code>${__cliCtx.e(mo.gemini || 'gemini-4-hydrogen')}</code>, после 3 ошибок всех ключей) → Mistral AI (<code>${__cliCtx.e(mo.mistral || 'ministral-14b-latest')}</code>, после 3 ошибок → <code>${__cliCtx.e(mo.mistralFallback || 'ministral-8b-latest')}</code>) → OpenRouter (<code>${__cliCtx.e(mo.openrouter || 'openrouter/free')}</code>). Подробнее во вкладке «🧠 ИИ».</p>
    ${[['gemini', 'Google Gemini (AI Studio)', 'gemini-4-hydrogen'], ['mistral', 'Mistral AI', 'ministral-14b-latest'], ['openrouter', 'OpenRouter', 'openrouter/free']].map(([n, t, d]: any) => `<div class="row" style="margin-top:8px;align-items:flex-start"><div style="flex:1;min-width:230px">${n === 'gemini' ? `<label>${t} ${k.geminiCount ? '<span class="tag">активных ключей: ' + k.geminiCount + (k.geminiFileCount || k.geminiEnvCount ? ` (secrets.json: ${k.geminiFileCount || 0}, env: ${k.geminiEnvCount || 0})` : '') + (k.geminiCooling ? ' (на паузе: ' + k.geminiCooling + ')' : '') + '</span>' : '<span class="tag" style="background:#fef2f2;color:#991b1b;border-color:#fca5a5">ключей нет</span>'}</label><textarea id="k_gemini" rows="5" style="font:13px/1.4 ui-monospace,Consolas,monospace" autocomplete="off" placeholder="${k.geminiCount ? 'Сейчас: ' + (k.geminiTails || []).join(', ') + '. Вставьте любые ключи (по одному в строке, без ограничений — хоть 50 штук). Пусто — не менять.' : 'Вставьте ключи Gemini, по одному в строке (неограниченно: 10, 20, 50+ штук). Будет работать балансировка Round-Robin.'}"></textarea><div class="muted small" style="margin-top:3px">✨ Поддерживается любое количество ключей Gemini (до 50+). Все ключи используют одну выбранную модель по кругу (Round-Robin).</div>` : `<label>${t} ${k[n + 'Count'] ? '<span class="tag">активных ключей: ' + k[n + 'Count'] + '</span>' : (k[n] ? '<span class="tag">ключ есть</span>' : '')}</label><textarea id="k_${n}" rows="3" style="font:13px/1.4 ui-monospace,Consolas,monospace" autocomplete="off" placeholder="${k[n + 'Count'] ? 'Сейчас: ' + (k[n + 'Tails'] || []).join(', ') + '. Вставьте ключи по одному в строке (пусто — не менять).' : 'Вставьте один или несколько ключей, по одному в строке'}"></textarea><div class="muted small" style="margin-top:3px">Можно добавить несколько ключей (по одному в строке или через запятую).</div>`}</div><div style="flex:1;min-width:200px"><label>${n === 'mistral' ? 'Основная модель Mistral' : 'Модель'}</label><input id="m_${n}" value="${__cliCtx.e(mo[n] || '')}" placeholder="${d}">${n === 'mistral' ? `<label style="margin-top:8px">Запасная модель (после 3 ошибок)</label><input id="m_mistralFallback" value="${__cliCtx.e(mo.mistralFallback || 'ministral-8b-latest')}" placeholder="ministral-8b-latest">` : ''}</div></div>`).join('')}
    <div class="row" style="margin-top:10px"><div style="flex:1;min-width:230px"><label>URL Cloudflare Worker (прокси)</label><input id="s_worker_url" value="${__cliCtx.e(s.workerUrl || '')}" placeholder="https://my-proxy.workers.dev"></div><div style="flex:1;min-width:200px"><label>PROXY_SECRET</label><input id="s_worker_secret" type="password" value="" autocomplete="off" placeholder="${s.hasWorkerSecret ? '•••••• (задан, пусто — не менять)' : 'вставьте PROXY_SECRET'}"></div></div>
    <label style="margin-top:10px"><input type="checkbox" id="gr" ${s.grounding ? 'checked' : ''} style="width:auto"> Поиск Google при создании карточек (только Gemini)</label></div>
    <div class="panel"><h3>Трансляция и Telegram</h3><div class="row"><div style="flex:1;min-width:200px"><label>Секунд реального времени на минуту матча</label><input id="spm" type="number" step="0.5" value="${s.secPerMin}"></div><div style="flex:1;min-width:200px"><label>Пауза на перерыве, сек</label><input id="brk" type="number" value="${s.breakSec}"></div></div>
    <div class="row"><div style="flex:1;min-width:220px"><label>Токен Telegram-бота</label><input id="tgt" type="password" value="${__cliCtx.e(s.tgToken)}" placeholder="123456:ABC…"></div><div style="flex:1;min-width:200px"><label>ID канала или чата</label><input id="tgc" value="${__cliCtx.e(s.tgChat)}" placeholder="@matchsmotr"></div></div>
    <div class="row sp" style="margin-top:10px;align-items:center;flex-wrap:wrap;gap:8px">
      <span class="muted small">💡 Все события матчей, трансферы, серии пенальти, расписание РПЛ и Кубка России на день в 00:00 МСК и сборная тура отправляются в Telegram. Бот должен быть администратором канала.</span>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button type="button" class="btn alt sm" id="tg_today_btn">📅 Отправить матчи на сегодня</button>
        <button type="button" class="btn alt sm" id="tg_test_btn">🔔 Проверить отправку в Telegram</button>
      </div>
    </div>
    <div id="tg_test_res" style="margin-top:8px" hidden></div>
    ${ov.telegramStatus && !ov.telegramStatus.ok ? `
      <div style="background:#fef2f2;border:1px solid #f87171;color:#991b1b;padding:12px 14px;border-radius:8px;margin-top:10px;font-size:13px;line-height:1.5">
        <b>⚠️ Статус Telegram: Бот не добавлен в администраторы канала!</b><br/>
        Ответ Telegram: <i>${__cliCtx.e(ov.telegramStatus.error || 'Forbidden: bot is not a member of the channel chat')}</i>.<br/>
        <b>Как исправить:</b> Откройте канал <b>${__cliCtx.e(s.tgChat || '@matchsmotr')}</b> в Telegram → <i>Управление каналом</i> → <i>Администраторы</i> → <i>Добавить администратора</i> → найдите бота <b>@RPLVIRT_bot</b> и выдайте ему разрешение <b>«Публикация сообщений»</b>.
      </div>
    ` : ''}
    <label style="margin-top:10px">Адрес сайта (для ссылок в Telegram)</label><input id="url" value="${__cliCtx.e(s.siteUrl)}" placeholder="https://mysite.ru">
    <label style="margin-top:10px">Версия приложения (отображается сразу везде)</label>
    <input id="s_app_version" value="${__cliCtx.e(s.appVersion || '')}" placeholder="${__cliCtx.e(s.activeAppVersion || '1.0.1')}" maxlength="32">
    <div class="muted small" style="margin-top:2px">Сейчас активно: <b>v${__cliCtx.e(s.activeAppVersion || '1.0.1')}</b>. Обновляется сразу в углу экрана, <code>/api/health</code>, бэкапах, алертах об ошибках и гайде (если оставить пустым — берётся из <code>package.json</code>).</div>
    <div id="s_tg_bindings_box" style="margin-top:12px"></div></div>
    <div class="panel">
      <h3 style="margin:0 0 6px">Поиск и нейросети (SEO, Яндекс Вебмастер, ЭПОС)</h3>
      <div class="muted small" style="margin-bottom:10px">Файлы для поисковиков и ИИ (<code>robots.txt</code>, <code>sitemap.xml</code>, <code>llms.txt</code>, <code>llms-full.txt</code>, <code>rss.xml</code>) и SSR-страницы разделов работают автоматически. Ниже можно подключить верификацию, Яндекс Метрику и IndexNow.</div>
      <div class="row">
        <div style="flex:1;min-width:200px"><label>Код проверки Яндекс Вебмастер</label><input id="s_seo_yandex" value="${__cliCtx.e(s.yandexVerification || '')}" placeholder="content из meta yandex-verification"></div>
        <div style="flex:1;min-width:200px"><label>Код проверки Google Search Console</label><input id="s_seo_google" value="${__cliCtx.e(s.googleVerification || '')}" placeholder="content из meta google-site-verification"></div>
      </div>
      <div class="row" style="margin-top:8px">
        <div style="flex:1;min-width:180px"><label>ID счётчика Яндекс Метрики</label><input id="s_seo_metrika" value="${__cliCtx.e(s.yandexMetrikaId || '')}" placeholder="Например: 98765432"></div>
        <div style="flex:1;min-width:180px"><label>Код проверки Bing (msvalidate.01)</label><input id="s_seo_bing" value="${__cliCtx.e(s.bingVerification || '')}" placeholder="Необязательно"></div>
        <div style="flex:1;min-width:180px"><label>Ключ IndexNow</label><input id="s_seo_indexnow" value="${__cliCtx.e(s.indexNowKey || '')}" placeholder="Сгенерируется автоматически"></div>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:12px">
        <button type="button" class="btn alt sm" id="s_seo_ping_indexnow">Отправить страницы в IndexNow</button>
        <a class="small" href="/robots.txt" target="_blank" rel="noopener">robots.txt</a>
        <a class="small" href="/sitemap.xml" target="_blank" rel="noopener">sitemap.xml</a>
        <a class="small" href="/llms.txt" target="_blank" rel="noopener">llms.txt</a>
        <a class="small" href="/llms-full.txt" target="_blank" rel="noopener">llms-full.txt</a>
        <a class="small" href="/rss.xml" target="_blank" rel="noopener">rss.xml</a>
        <a class="small" href="/ai-profile.json" target="_blank" rel="noopener">ai-profile.json</a>
        <a class="small" href="/promo" target="_blank" rel="noopener"><b>Центр продвижения и UTM</b></a>
        <a class="small" href="/compare" target="_blank" rel="noopener">Сравнение</a>
        <a class="small" href="/telegram-football" target="_blank" rel="noopener">Лендинг Telegram</a>
        <a class="small" href="/api/seo/audit" target="_blank" rel="noopener">SEO-аудит (JSON)</a>
      </div>
      <div id="s_seo_ping_out" class="muted small" style="margin-top:6px"></div>
    </div>
    <div class="panel">
      <div class="row sp" style="flex-wrap:wrap;gap:8px;margin-bottom:6px">
        <h3 style="margin:0">🎯 Flyer (обязательная подписка при входе · 1 подписка раз в ${Number.isFinite(Number(s.flyeroIntervalHours)) ? Number(s.flyeroIntervalHours) : 24} ч.)</h3>
        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
          ${s.hasFlyeroApiKey
            ? `<span class="tag" style="background:#dcfce7;color:#166534;border-color:#86efac;font-weight:700">Ключ задан (${__cliCtx.e(s.flyeroKeyMasked || '••••')})</span>`
            : '<span class="tag" style="background:#fef3c7;color:#92400e;border-color:#fde68a;font-weight:700">Ключ не задан</span>'}
          <span class="tag">Активных перерывов: ${Number(s.flyeroPassedUsersCount || 0)}</span>
        </div>
      </div>
      <div class="row">
        <div style="flex:1;min-width:170px">
          <label>Перерыв между проверками Flyer (часов, 0 = каждый вход)</label>
          <input id="s_flyero_hours" type="number" min="0" max="168" step="0.5" value="${Number.isFinite(Number(s.flyeroIntervalHours)) ? Number(s.flyeroIntervalHours) : 24}">
          <div class="muted small" style="margin-top:2px">По умолчанию 24 часа (после прохождения).</div>
        </div>
        <div style="flex:1;min-width:170px">
          <label>Подписок Flyer за 24 часа</label>
          <select id="s_flyero_limit" disabled>
            <option value="1" selected>1 подписка (фиксировано)</option>
          </select>
        </div>
        <div style="flex:1;min-width:220px">
          <label>API-ключ Flyer (<code>flyeroApiKey</code> в файле <code>secret</code> / <code>secrets.json</code>)</label>
          <input id="s_flyero_key" type="password" value="" autocomplete="off" placeholder="${s.hasFlyeroApiKey ? `${__cliCtx.e(s.flyeroKeyMasked || '••••')} (задан, пусто — не менять)` : 'Вставьте ключ Flyer API'}">
          ${s.hasFlyeroApiKey ? `<label style="display:inline-flex;align-items:center;gap:6px;cursor:pointer;margin-top:6px;font-size:12px"><input type="checkbox" id="s_clear_flyero_key" style="width:auto"> Очистить сохранённый ключ Flyer</label>` : ''}
        </div>
      </div>
      <label style="margin-top:8px"><input type="checkbox" id="s_flyero_enabled" ${s.flyeroEnabled !== false ? 'checked' : ''} style="width:auto"> Включить обязательную стартовую проверку подписок Flyer при запуске</label>
      <label style="margin-top:6px"><input type="checkbox" id="s_flyero_outside_tg" ${s.requireFlyeroOutsideTg ? 'checked' : ''} style="width:auto"> Требовать Flyer даже при открытии вне Telegram Mini App</label>
      <div class="row" style="margin-top:10px;gap:8px;flex-wrap:wrap">
        <button type="button" class="btn alt sm" id="s_flyero_test_btn">▶ Проверить Flyer API</button>
        <button type="button" class="btn alt sm" id="s_flyero_reset_btn">🔄 Сбросить перерывы Flyer</button>
      </div>
      <div id="s_flyero_test_res" style="margin-top:8px" hidden></div>
    </div>
    <div class="panel">
      <div class="row sp" style="flex-wrap:wrap;gap:8px;margin-bottom:6px">
        <h3 style="margin:0">⚡ MGRAM (безлимитная реклама / задания · пауза 2 сек)</h3>
        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
          ${s.hasMgramApiKey
            ? `<span class="tag" style="background:#dcfce7;color:#166534;border-color:#86efac;font-weight:700">Токен задан (${__cliCtx.e(s.mgramKeyMasked || '••••')})</span>`
            : '<span class="tag" style="background:#fef3c7;color:#92400e;border-color:#fde68a;font-weight:700">Токен не задан</span>'}
        </div>
      </div>
      <div class="row">
        <div style="flex:1;min-width:220px">
          <label>Токен MGRAM (<code>mgramApiKey</code> в файле <code>secret</code> / <code>secrets.json</code>)</label>
          <input id="s_mgram_key" type="password" value="" autocomplete="off" placeholder="${s.hasMgramApiKey ? `${__cliCtx.e(s.mgramKeyMasked || '••••')} (задан, пусто — не менять)` : 'Вставьте токен MGRAM (api.mgram.biz)'}">
          ${s.hasMgramApiKey ? `<label style="display:inline-flex;align-items:center;gap:6px;cursor:pointer;margin-top:6px;font-size:12px"><input type="checkbox" id="s_clear_mgram_key" style="width:auto"> Очистить сохранённый токен MGRAM</label>` : ''}
        </div>
      </div>
      <label style="margin-top:8px"><input type="checkbox" id="s_mgram_enabled" ${s.mgramEnabled !== false ? 'checked' : ''} style="width:auto"> Включить MGRAM рядом с Adsgram (безлимитное выполнение с паузой 2 секунды)</label>
      <div class="row" style="margin-top:10px;gap:8px;flex-wrap:wrap">
        <button type="button" class="btn alt sm" id="s_mgram_test_btn">▶ Проверить MGRAM API</button>
      </div>
      <div id="s_mgram_test_res" style="margin-top:8px" hidden></div>
    </div>
    <div class="panel"><h3>Игра</h3><div class="row"><div style="flex:1;min-width:200px"><label>Максимум игроков в заявке</label><input id="sqm" type="number" min="1" max="28" value="${Math.min(28, s.squadMax || 28)}"><div class="muted small" style="margin-top:2px">Максимум по регламенту: 28 игроков</div></div><div style="flex:1;min-width:200px"><label>Запросов на матч</label><select id="chk"><option value="2" selected>2 (по таймам — 2 части)</option></select></div></div>
    <label style="margin-top:8px"><input type="checkbox" id="auto" ${s.auto ? 'checked' : ''} style="width:auto"> Автозапуск матчей по расписанию</label>
    <label style="margin-top:6px"><input type="checkbox" id="s_camps_tab_enabled" ${s.campsTabEnabled ? 'checked' : ''} style="width:auto"> Показывать вкладку «Сборы и турниры» в верхнем меню (для всех; в разделе Клуб она доступна всегда)</label>
    <label style="margin-top:6px"><input type="checkbox" id="tdef" ${s.techDefeat ? 'checked' : ''} style="width:auto"> Авто-ТП 0:3 для клубов С ВЛАДЕЛЬЦЕМ (при неподанном составе, неполном штабе, отсутствии заявки или неоформленном выезде + штраф КДК; клубам без владельца ИИ сам подбирает состав и тактику без ТП)</label>
    ${(() => {
      const tdComps = (ov.comps && ov.comps.length ? ov.comps : (__cliCtx.S.st?.comps || []).filter((c: any) => c && c.id && c.id !== 'friendly_match' && c.type !== 'friendly' && c.type !== 'abroad' && c.type !== 'national' && c.type !== 'tournament').flatMap((c: any) => c.id === 'cup' ? [
        { id: 'cup_rpl', name: 'Кубок России · Путь РПЛ', level: 'Группы, плей-офф Пути РПЛ и Суперфинал' },
        { id: 'cup_regions', name: 'Кубок России · Путь регионов', level: 'Отбор (Р1–Р6) и плей-офф Пути регионов' }
      ] : [c]));
      const rawSel = Array.isArray(s.techDefeatComps) ? s.techDefeatComps : tdComps.map((c: any) => c.id);
      const selComps = rawSel.flatMap((id: any) => id === 'cup' ? ['cup_rpl', 'cup_regions'] : [id]);
      return `<div id="tdef_comps_box" style="margin:10px 0 4px 22px;padding:12px 14px;border:1px solid var(--bd);border-radius:10px;background:var(--bg2,#f8fafc);${s.techDefeat ? '' : 'opacity:0.55;'}">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:8px">
          <div>
            <b style="font-size:13px">Лиги и турниры с Авто-ТН</b>
            <div class="muted small">Выберите соревнования, в которых срабатывает автоматическое техническое поражение 0:3 (товарищеские матчи исключены всегда).</div>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            <button type="button" class="btn alt sm" id="tdef_all">Выбрать все</button>
            <button type="button" class="btn alt sm" id="tdef_pro">РПЛ + Кубок (Путь РПЛ) + ФНЛ</button>
            <button type="button" class="btn alt sm" id="tdef_none">Снять все</button>
          </div>
        </div>
        <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:6px 12px">
          ${tdComps.map((c: any) => `<label style="display:flex;align-items:flex-start;gap:7px;margin:0;padding:5px 7px;border-radius:7px;background:var(--card,#fff);border:1px solid var(--bd);cursor:pointer;font-size:12.5px">
            <input type="checkbox" class="tdef-comp" value="${__cliCtx.e(c.id)}" ${selComps.includes(c.id) ? 'checked' : ''} style="width:auto;margin-top:2px">
            <span><b>${__cliCtx.e(c.name)}</b>${c.level ? `<br><span class="muted small">${__cliCtx.e(c.level)}</span>` : ''}</span>
          </label>`).join('')}
        </div>
      </div>`;
    })()}</div>
    <div class="panel" style="border-left:4px solid #7c3aed">
      <div class="row sp" style="margin-bottom:6px;flex-wrap:wrap;gap:8px">
        <h3 style="margin:0">📝 Пометка / добавление к промпту для нейросети</h3>
        <select id="s_ai_note_scope" style="width:auto;max-width:320px" title="В каких запросах к нейросети прикреплять эту пометку">
          <option value="all" ${(s.aiPromptNoteScope || 'all') === 'all' ? 'selected' : ''}>Учитывать во всех ИИ-запросах</option>
          <option value="matches_tv" ${s.aiPromptNoteScope === 'matches_tv' ? 'selected' : ''}>Матчи, интервью, оценки и Матч ТВ</option>
          <option value="matches" ${s.aiPromptNoteScope === 'matches' ? 'selected' : ''}>Только генерация матчей и интервью</option>
        </select>
      </div>
      <p class="muted small" style="margin:0 0 8px">Это <b>не</b> замена системного промпта — базовые правила и формат JSON остаются нетронутыми. Текст ниже автоматически добавляется к запросам, чтобы нейросеть видела ваши указания (акцент тура, стиль трансляции, манера комментаторов и т.п.). Оставьте пустым, чтобы отключить.</p>
      <textarea id="s_ai_note" maxlength="4000" placeholder="Например: В этом туре дерби повышенный накал — делай акцент на борьбе, эмоциях тренеров у бровки и живом русском языке комментаторов..." style="min-height:92px;font:13px/1.45 system-ui,sans-serif">${__cliCtx.e(s.aiPromptNote || '')}</textarea>
    </div>
    <div class="panel"><h3>Системный промпт матча</h3><textarea id="sys" style="min-height:220px;font:13px/1.4 ui-monospace,Consolas,monospace">${__cliCtx.e(s.systemPrompt)}</textarea></div>
    <div class="row"><button class="btn" id="ssv">Сохранить настройки</button></div>
    <div class="panel" style="margin-top:16px"><h3>Последние запросы к нейросети</h3><div class="wrap"><table><thead><tr><th class="l">Время</th><th class="l">Задача</th><th class="l">Провайдер</th><th>мс</th><th class="l">Результат</th></tr></thead><tbody>${ov.log.map((l: any) => `<tr><td class="l">${new Date(l.ts).toLocaleTimeString('ru-RU')}</td><td class="l">${__cliCtx.e(l.task)}</td><td class="l">${__cliCtx.e(l.p)}</td><td>${l.ms}</td><td class="l small" style="white-space:normal">${l.ok ? 'ок' : __cliCtx.e(l.err)}</td></tr>`).join('') || '<tr><td colspan="5" class="empty">Пока пусто</td></tr>'}</tbody></table></div></div>`;

    const tgTestBtn = __cliCtx.$('#tg_test_btn');
    if (tgTestBtn) tgTestBtn.onclick = async () => {
      const btn = tgTestBtn;
      const resBox = __cliCtx.$('#tg_test_res');
      btn.disabled = true;
      btn.textContent = 'Отправляю тест… ⏳';
      if (resBox) resBox.hidden = true;
      const token = (__cliCtx.$('#tgt')?.value || '').trim();
      const chat = (__cliCtx.$('#tgc')?.value || '').trim();
      const r = await __cliCtx.act(() => __cliCtx.api('/admin/telegram/test', { tgToken: token, tgChat: chat }));
      if (!btn.isConnected) return;
      btn.disabled = false;
      btn.textContent = '🔔 Проверить отправку в Telegram';
      if (r && resBox) {
        resBox.hidden = false;
        if (r.ok) {
          resBox.innerHTML = `<div class="tag" style="background:#f0fdf4;color:#166534;border:1px solid #86efac;padding:8px 12px;display:block;white-space:normal">${__cliCtx.e(r.message)}</div>`;
        } else {
          resBox.innerHTML = `<div class="tag" style="background:#fef2f2;color:#991b1b;border:1px solid #f87171;padding:8px 12px;display:block;white-space:normal">${__cliCtx.e(r.error || 'Ошибка отправки')}</div>`;
        }
      }
    };
    const tgTodayBtn = __cliCtx.$('#tg_today_btn');
    if (tgTodayBtn) {
      tgTodayBtn.onclick = async () => {
        const resBox = __cliCtx.$('#tg_test_res');
        tgTodayBtn.disabled = true;
        tgTodayBtn.textContent = 'Отправляю… ⏳';
        const r = await __cliCtx.act(() => __cliCtx.api('/admin/telegram/send-today', {}));
        tgTodayBtn.disabled = false;
        tgTodayBtn.textContent = '📅 Отправить матчи на сегодня';
        if (r) {
          resBox.hidden = false;
          resBox.innerHTML = `<div class="tag" style="background:#f0fdf4;color:#166534;border:1px solid #86efac;padding:8px 12px;display:block;white-space:normal">${__cliCtx.e(r.message)}</div>`;
        }
      };
    }

    const sTgBindingsBox = __cliCtx.$('#s_tg_bindings_box');
    if (sTgBindingsBox) {
      mountTelegramBindingsWidget({
        container: sTgBindingsBox,
        api: __cliCtx.api,
        toast: __cliCtx.toast,
        esc: __cliCtx.e,
        getCustomToken: () => String(__cliCtx.$('#tgt')?.value || '').trim(),
        defaultScope: 'global',
        compact: true,
        stateKey: 'admin_settings_tg_bindings',
      });
    }

    const applyImportedSecretsJson = async (rawJson: any) => {
      const r = await __cliCtx.act(() => __cliCtx.api('/admin/secrets/import', { rawJson }), (res: any) => {
        if (res?.hasDatabaseUrl && !res?.pgActive && res?.pgError) {
          return 'secrets.json импортирован · ошибка БД: ' + res.pgError;
        }
        return res?.pgActive ? 'secrets.json импортирован · PostgreSQL подключён!' : 'secrets.json успешно импортирован!';
      });
      if (r && r.hasDatabaseUrl && !r.pgActive && r.pgError) {
        __cliCtx.toast('Ошибка PostgreSQL: ' + r.pgError, true);
      }
      if (r) re();
      return r;
    };
    const inpImportSec = __cliCtx.$('#inp_import_secrets');
    if (inpImportSec) {
      inpImportSec.onchange = async () => {
        const f = inpImportSec.files && inpImportSec.files[0];
        if (!f) return;
        try {
          const rawJson = await f.text();
          await applyImportedSecretsJson(rawJson);
        } finally {
          inpImportSec.value = '';
        }
      };
    }
    const btnPasteSec = __cliCtx.$('#btn_paste_secrets');
    const boxPasteSec = __cliCtx.$('#box_paste_secrets');
    const txtPasteSec = __cliCtx.$('#txt_import_secrets');
    const btnApplyPasteSec = __cliCtx.$('#btn_apply_paste_secrets');
    const btnCancelPasteSec = __cliCtx.$('#btn_cancel_paste_secrets');
    if (btnPasteSec && boxPasteSec) {
      btnPasteSec.onclick = () => {
        boxPasteSec.hidden = !boxPasteSec.hidden;
        if (!boxPasteSec.hidden && txtPasteSec) txtPasteSec.focus();
      };
    }
    if (btnCancelPasteSec && boxPasteSec) {
      btnCancelPasteSec.onclick = () => { boxPasteSec.hidden = true; };
    }
    if (btnApplyPasteSec && txtPasteSec) {
      btnApplyPasteSec.onclick = async () => {
        const rawJson = txtPasteSec.value.trim();
        if (!rawJson) return __cliCtx.toast('Вставьте содержимое JSON из secrets.json', true);
        btnApplyPasteSec.disabled = true;
        btnApplyPasteSec.textContent = 'Применяю… ⏳';
        try {
          await applyImportedSecretsJson(rawJson);
        } finally {
          btnApplyPasteSec.disabled = false;
          btnApplyPasteSec.textContent = 'Применить JSON в secrets.json';
        }
      };
    }

    const pgReconnectBtn = __cliCtx.$('#pg_reconnect_btn');
    if (pgReconnectBtn) {
      pgReconnectBtn.onclick = async () => {
        pgReconnectBtn.disabled = true;
        pgReconnectBtn.textContent = 'Подключаюсь… ⏳';
        const r = await __cliCtx.act(() => __cliCtx.api('/admin/database/reconnect', {}));
        pgReconnectBtn.disabled = false;
        pgReconnectBtn.textContent = '🔄 Проверить и переподключить БД';
        if (r) {
          if (r.pgActive) __cliCtx.toast('PostgreSQL подключён и база загружена!');
          else if (r.pgError) __cliCtx.toast('PostgreSQL недоступен: ' + r.pgError, true);
          else __cliCtx.toast('URL базы не задан — используется локальный data/db.json');
          re();
        }
      };
    }

    const pgCleanupDryBtn = __cliCtx.$('#pg_cleanup_dry_btn');
    const pgCleanupApplyBtn = __cliCtx.$('#pg_cleanup_apply_btn');
    const pgCleanupTrimChk = __cliCtx.$('#pg_cleanup_trim_long');
    const pgCleanupConfirmBox = __cliCtx.$('#pg_cleanup_confirm_box');
    const pgCleanupConfirmTitle = __cliCtx.$('#pg_cleanup_confirm_title');
    const pgCleanupConfirmYes = __cliCtx.$('#pg_cleanup_confirm_yes');
    const pgCleanupConfirmNo = __cliCtx.$('#pg_cleanup_confirm_no');
    const pgCleanupResBox = __cliCtx.$('#pg_cleanup_result_box');
    const pgCleanupBrowserBox = __cliCtx.$('#pg_cleanup_browser_box');

    let cleanupItems: any[] = [];
    const cleanupSelectedIds = new Set<string>();
    let cleanupSearch = '';
    let cleanupCompFilter = 'all';
    let cleanupReasonFilter = 'all';
    let cleanupPageLimit = 50;

    const getSelectedCleanupReasons = (): string[] => {
      const reasons: string[] = [];
      ab.querySelectorAll('.pg-cleanup-reason').forEach((el: any) => {
        if (el?.checked && el.value) reasons.push(String(el.value));
      });
      if (pgCleanupTrimChk?.checked) {
        reasons.push('style:trim', 'form:trim', 'stats2y:trim', 'news:trim');
      }
      return reasons;
    };

    const getFilteredCleanupItems = () => {
      const q = cleanupSearch.trim().toLowerCase();
      return cleanupItems.filter((it) => {
        if (cleanupCompFilter !== 'all' && it.comp !== cleanupCompFilter) return false;
        if (cleanupReasonFilter !== 'all' && !(it.changes || []).includes(cleanupReasonFilter)) return false;
        if (q) {
          const hay = `${it.name || ''} ${it.team || ''} ${it.pos || ''} ${it.comp || ''}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
    };

    const syncCleanupApplyLabel = () => {
      const count = cleanupSelectedIds.size;
      if (pgCleanupApplyBtn) {
        pgCleanupApplyBtn.textContent = `🧹 Применить к выбранным (${count})`;
        pgCleanupApplyBtn.disabled = count === 0;
      }
      if (pgCleanupConfirmTitle) {
        pgCleanupConfirmTitle.textContent = `Подтвердите выборочную очистку для ${count} игроков:`;
      }
      const selCountEl = pgCleanupBrowserBox?.querySelector('#pg_cln_sel_count');
      if (selCountEl) selCountEl.textContent = String(count);
    };

    const renderCleanupResult = (r: any) => {
      if (!pgCleanupResBox) return;
      const e = __cliCtx.e;
      const reasonEntries = Object.entries(r.reasonCounts || {});
      const compEntries = Object.entries(r.byComp || {});
      const bg = r.applied ? '#f0fdf4' : '#f8fafc';
      const bd = r.applied ? '#86efac' : '#cbd5e1';
      pgCleanupResBox.hidden = false;
      pgCleanupResBox.innerHTML = `<div style="background:${bg};border:1px solid ${bd};border-radius:8px;padding:10px 12px;font-size:12px;line-height:1.45">
        <div style="font-weight:700;margin-bottom:4px">${r.applied ? '✅ Готово: выбранные описания обновлены и кэш в памяти перечитан' : '🔍 Предпросмотр загружен — база не изменена'}</div>
        <div>Хранилище: <b>${r.storage === 'postgresql' ? 'PostgreSQL' : 'Локальный data/db.json'}</b> · Всего игроков: <b>${e(r.totalPlayers)}</b> · ${r.applied ? 'Обновлено' : 'Найдено к очистке'}: <b>${e(r.updateCount)}</b> · <code>--trim-long</code>: <b>${r.trimLong ? 'ВКЛ' : 'ВЫКЛ'}</b></div>
        ${r.backupTable ? `<div style="margin-top:6px">Бэкап-таблица: <code>${e(r.backupTable)}</code><br/>Откат: <code style="user-select:all">${e(r.rollbackSql || '')}</code></div>` : ''}
        ${r.itemsTruncated ? `<div style="margin-top:4px;color:#92400e">В таблице показаны первые ${e((r.items || []).length)} строк — сузьте фильтры типов правок для точного выбора.</div>` : ''}
        ${reasonEntries.length ? `<div style="margin-top:6px"><b>По типам правок:</b> ${reasonEntries.map(([k, v]) => `<span class="tag">${e(k)}: ${e(v)}</span>`).join(' ')}</div>` : '<div class="muted" style="margin-top:4px">По выбранным критериям описаний к очистке не найдено.</div>'}
        ${compEntries.length ? `<div style="margin-top:4px"><b>По лигам:</b> ${compEntries.map(([k, v]) => `${e(k)}: <b>${e(v)}</b>`).join(' · ')}</div>` : ''}
      </div>`;
    };

    const renderCleanupBrowser = () => {
      if (!pgCleanupBrowserBox) return;
      if (!cleanupItems.length) {
        pgCleanupBrowserBox.hidden = true;
        pgCleanupBrowserBox.innerHTML = '';
        syncCleanupApplyLabel();
        return;
      }
      const e = __cliCtx.e;
      const comps = Array.from(new Set(cleanupItems.map((x) => x.comp))).sort();
      const reasons = Array.from(new Set(cleanupItems.flatMap((x) => x.changes || []))).sort();
      const filtered = getFilteredCleanupItems();
      const visible = filtered.slice(0, cleanupPageLimit);
      pgCleanupBrowserBox.hidden = false;
      pgCleanupBrowserBox.innerHTML = `<div style="border:1px solid #cbd5e1;border-radius:8px;padding:10px;background:#fff">
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:8px">
          <input id="pg_cln_search" type="search" value="${e(cleanupSearch)}" placeholder="Поиск по имени или клубу…" style="flex:1;min-width:180px;margin:0;padding:6px 8px;font-size:12px">
          <select id="pg_cln_comp" style="width:auto;min-width:140px;margin:0;padding:6px 8px;font-size:12px">
            <option value="all"${cleanupCompFilter === 'all' ? ' selected' : ''}>Все лиги (${cleanupItems.length})</option>
            ${comps.map((c) => `<option value="${e(c)}"${cleanupCompFilter === c ? ' selected' : ''}>${e(c)} (${cleanupItems.filter((x) => x.comp === c).length})</option>`).join('')}
          </select>
          <select id="pg_cln_reason" style="width:auto;min-width:170px;margin:0;padding:6px 8px;font-size:12px">
            <option value="all"${cleanupReasonFilter === 'all' ? ' selected' : ''}>Все типы правок</option>
            ${reasons.map((rKey) => `<option value="${e(rKey)}"${cleanupReasonFilter === rKey ? ' selected' : ''}>${e(rKey)} (${cleanupItems.filter((x) => (x.changes || []).includes(rKey)).length})</option>`).join('')}
          </select>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;justify-content:space-between;margin-bottom:8px;font-size:12px">
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            <button type="button" class="btn alt sm" id="pg_cln_sel_filtered">☑ Выбрать всех в фильтре (${filtered.length})</button>
            <button type="button" class="btn alt sm" id="pg_cln_sel_none">☐ Снять выбор</button>
          </div>
          <span class="muted">Показано: <b>${visible.length}</b> из <b>${filtered.length}</b> · Выбрано всего: <b id="pg_cln_sel_count">${cleanupSelectedIds.size}</b></span>
        </div>
        <div style="max-height:420px;overflow:auto;display:flex;flex-direction:column;gap:6px;padding-right:4px">
          ${visible.length ? visible.map((it) => {
            const checked = cleanupSelectedIds.has(it.id);
            return `<label style="display:flex;gap:8px;align-items:flex-start;border:1px solid ${checked ? '#93c5fd' : '#e5e7eb'};background:${checked ? '#eff6ff' : '#fafafa'};border-radius:6px;padding:7px 9px;cursor:pointer;margin:0;font-size:12px;line-height:1.4">
              <input type="checkbox" class="pg-cln-item" data-id="${e(it.id)}"${checked ? ' checked' : ''} style="width:auto;margin-top:3px;flex-shrink:0">
              <div style="flex:1;min-width:0">
                <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
                  <b>${e(it.name)}</b>
                  <span class="muted">${e(it.team)} · ${e(it.comp)}${it.pos ? ' · ' + e(it.pos) : ''}</span>
                  ${(it.changes || []).map((ch: string) => `<span class="tag" style="font-size:11px;padding:1px 5px">${e(ch)}</span>`).join('')}
                </div>
                ${(it.diffs || []).map((d: any) => `<div style="margin-top:4px;font-size:11px;border-left:2px solid #cbd5e1;padding-left:6px">
                  <div><b>${e(d.field)}</b> <span class="muted">(${e(d.beforeLen)} → ${e(d.afterLen)} симв.)</span></div>
                  <div style="color:#991b1b;word-break:break-word">ДО: ${e(d.before || '—')}</div>
                  <div style="color:#166534;word-break:break-word">ПОСЛЕ: ${e(d.after || '(очищено)')}</div>
                </div>`).join('')}
              </div>
            </label>`;
          }).join('') : '<div class="muted small" style="padding:12px;text-align:center">По текущему фильтру ничего не найдено.</div>'}
        </div>
        ${filtered.length > visible.length ? `<div style="margin-top:8px;text-align:center"><button type="button" class="btn alt sm" id="pg_cln_more">Показать ещё (${Math.min(100, filtered.length - visible.length)} из ${filtered.length - visible.length})</button></div>` : ''}
      </div>`;

      const searchEl = pgCleanupBrowserBox.querySelector('#pg_cln_search') as HTMLInputElement | null;
      if (searchEl) {
        searchEl.oninput = () => {
          cleanupSearch = searchEl.value;
          cleanupPageLimit = 50;
          const caret = searchEl.selectionStart ?? cleanupSearch.length;
          renderCleanupBrowser();
          const nextSearch = pgCleanupBrowserBox.querySelector('#pg_cln_search') as HTMLInputElement | null;
          if (nextSearch) {
            nextSearch.focus();
            try { nextSearch.setSelectionRange(caret, caret); } catch {}
          }
        };
      }
      const compEl = pgCleanupBrowserBox.querySelector('#pg_cln_comp') as HTMLSelectElement | null;
      if (compEl) compEl.onchange = () => { cleanupCompFilter = compEl.value; cleanupPageLimit = 50; renderCleanupBrowser(); };
      const reasonEl = pgCleanupBrowserBox.querySelector('#pg_cln_reason') as HTMLSelectElement | null;
      if (reasonEl) reasonEl.onchange = () => { cleanupReasonFilter = reasonEl.value; cleanupPageLimit = 50; renderCleanupBrowser(); };
      const selFilteredBtn = pgCleanupBrowserBox.querySelector('#pg_cln_sel_filtered') as HTMLButtonElement | null;
      if (selFilteredBtn) selFilteredBtn.onclick = () => {
        for (const it of getFilteredCleanupItems()) cleanupSelectedIds.add(it.id);
        renderCleanupBrowser();
      };
      const selNoneBtn = pgCleanupBrowserBox.querySelector('#pg_cln_sel_none') as HTMLButtonElement | null;
      if (selNoneBtn) selNoneBtn.onclick = () => {
        cleanupSelectedIds.clear();
        renderCleanupBrowser();
      };
      const moreBtn = pgCleanupBrowserBox.querySelector('#pg_cln_more') as HTMLButtonElement | null;
      if (moreBtn) moreBtn.onclick = () => { cleanupPageLimit += 100; renderCleanupBrowser(); };
      pgCleanupBrowserBox.querySelectorAll('.pg-cln-item').forEach((chk: any) => {
        chk.onchange = () => {
          const id = String(chk.getAttribute('data-id') || '');
          if (!id) return;
          if (chk.checked) cleanupSelectedIds.add(id);
          else cleanupSelectedIds.delete(id);
          const lbl = chk.closest('label');
          if (lbl) {
            lbl.style.borderColor = chk.checked ? '#93c5fd' : '#e5e7eb';
            lbl.style.background = chk.checked ? '#eff6ff' : '#fafafa';
          }
          syncCleanupApplyLabel();
        };
      });
      syncCleanupApplyLabel();
    };

    const runCleanupRequest = async (apply: boolean) => {
      const trimLong = Boolean(pgCleanupTrimChk?.checked);
      const reasons = getSelectedCleanupReasons();
      if (!reasons.length) {
        __cliCtx.toast('Отметьте хотя бы один тип правок.', true);
        return;
      }
      if (apply && cleanupSelectedIds.size === 0) {
        __cliCtx.toast('Выберите хотя бы одного игрока в предпросмотре.', true);
        return;
      }
      if (pgCleanupDryBtn) pgCleanupDryBtn.disabled = true;
      if (pgCleanupApplyBtn) pgCleanupApplyBtn.disabled = true;
      if (pgCleanupConfirmYes) pgCleanupConfirmYes.disabled = true;
      if (pgCleanupConfirmBox) pgCleanupConfirmBox.hidden = true;
      try {
        const payload: any = { apply, trimLong, reasons, includeItems: !apply };
        if (apply) payload.selectedIds = Array.from(cleanupSelectedIds);
        const r = await __cliCtx.act(() => __cliCtx.api('/admin/database/cleanup-player-templates', payload));
        if (r) {
          renderCleanupResult(r);
          if (r.applied) {
            const doneIds = new Set<string>((r.appliedIds || []).map((x: any) => String(x)));
            cleanupItems = cleanupItems.filter((it) => !doneIds.has(String(it.id)));
            for (const id of doneIds) cleanupSelectedIds.delete(id);
            renderCleanupBrowser();
            __cliCtx.toast(`Обновлено игроков: ${r.updateCount}` + (r.backupTable ? ` · бэкап: ${r.backupTable}` : ''));
          } else {
            cleanupItems = Array.isArray(r.items) ? r.items : [];
            cleanupSelectedIds.clear();
            for (const it of cleanupItems) cleanupSelectedIds.add(it.id);
            cleanupSearch = '';
            cleanupCompFilter = 'all';
            cleanupReasonFilter = 'all';
            cleanupPageLimit = 50;
            renderCleanupBrowser();
            __cliCtx.toast(`Предпросмотр: найдено ${r.updateCount} из ${r.totalPlayers} игроков`);
          }
        }
      } finally {
        if (pgCleanupDryBtn) pgCleanupDryBtn.disabled = false;
        if (pgCleanupConfirmYes) pgCleanupConfirmYes.disabled = false;
        syncCleanupApplyLabel();
      }
    };

    if (pgCleanupDryBtn) pgCleanupDryBtn.onclick = () => runCleanupRequest(false);
    if (pgCleanupApplyBtn) pgCleanupApplyBtn.onclick = () => {
      if (cleanupSelectedIds.size === 0) {
        __cliCtx.toast('Сначала загрузите предпросмотр и выберите игроков.', true);
        return;
      }
      if (pgCleanupConfirmBox) pgCleanupConfirmBox.hidden = false;
    };
    if (pgCleanupConfirmNo) pgCleanupConfirmNo.onclick = () => {
      if (pgCleanupConfirmBox) pgCleanupConfirmBox.hidden = true;
    };
    if (pgCleanupConfirmYes) pgCleanupConfirmYes.onclick = () => runCleanupRequest(true);

    const pgStaffDryBtn = __cliCtx.$('#pg_staff_dry_btn');
    const pgStaffApplyBtn = __cliCtx.$('#pg_staff_apply_btn');
    const pgStaffConfirmBox = __cliCtx.$('#pg_staff_confirm_box');
    const pgStaffConfirmTitle = __cliCtx.$('#pg_staff_confirm_title');
    const pgStaffConfirmYes = __cliCtx.$('#pg_staff_confirm_yes');
    const pgStaffConfirmNo = __cliCtx.$('#pg_staff_confirm_no');
    const pgStaffResBox = __cliCtx.$('#pg_staff_result_box');
    const pgStaffBrowserBox = __cliCtx.$('#pg_staff_browser_box');

    const STAFF_REASON_LABELS: Record<string, string> = {
      'staff:reputation': 'Репутация → число',
      'staff:style': 'Стиль (style)',
      'staff:missing_head': 'Новый гл. тренер',
      'referees:bio_trim': 'Обрезка bio судьи',
      'referees:bio_placeholder': 'Заглушка судьи',
      'assistants:bio_placeholder': 'Заглушка ассистента',
      'assistants:bio_trim': 'Обрезка bio ассистента',
      'assistants:city_missing': 'Город → «Не указан»'
    };

    let staffItems: any[] = [];
    const staffSelectedKeys = new Set<string>();
    let staffSearch = '';
    let staffTableFilter = 'all';
    let staffReasonFilter = 'all';
    let staffPageLimit = 50;

    const getSelectedStaffReasons = (): string[] => {
      const reasons: string[] = [];
      ab.querySelectorAll('.pg-staff-reason').forEach((el: any) => {
        if (el?.checked && el.value) reasons.push(String(el.value));
      });
      return reasons;
    };

    const getFilteredStaffItems = () => {
      const q = staffSearch.trim().toLowerCase();
      return staffItems.filter((it) => {
        if (staffTableFilter !== 'all' && it.table !== staffTableFilter) return false;
        if (staffReasonFilter !== 'all' && !(it.changes || []).includes(staffReasonFilter)) return false;
        if (q) {
          const hay = `${it.name || ''} ${it.subtitle || ''} ${it.table || ''} ${it.id || ''}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
    };

    const syncStaffApplyLabel = () => {
      const count = staffSelectedKeys.size;
      if (pgStaffApplyBtn) {
        pgStaffApplyBtn.textContent = `🛠 Применить к выбранным (${count})`;
        pgStaffApplyBtn.disabled = count === 0;
      }
      if (pgStaffConfirmTitle) {
        pgStaffConfirmTitle.textContent = `Подтвердите выборочные правки для ${count} записей (staff/судьи):`;
      }
      const selCountEl = pgStaffBrowserBox?.querySelector('#pg_stf_sel_count');
      if (selCountEl) selCountEl.textContent = String(count);
    };

    const renderStaffResult = (r: any) => {
      if (!pgStaffResBox) return;
      const e = __cliCtx.e;
      const reasonEntries = Object.entries(r.reasonCounts || {});
      const tableEntries = Object.entries(r.countsByTable || {}).filter(([, n]) => Number(n) > 0);
      const backupList = Object.entries(r.backupTables || {});
      const bg = r.applied ? '#f0fdf4' : '#f8fafc';
      const bd = r.applied ? '#86efac' : '#cbd5e1';
      pgStaffResBox.hidden = false;
      pgStaffResBox.innerHTML = `<div style="background:${bg};border:1px solid ${bd};border-radius:8px;padding:10px 12px;font-size:12px">
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;justify-content:space-between">
          <b>${r.applied ? '✅ Изменения штаба и судей применены' : '🔎 Предпросмотр готов (база не изменена)'}</b>
          <span class="tag">${e(r.storage === 'postgresql' ? 'PostgreSQL' : 'Локальный db.json')}</span>
        </div>
        <div style="margin-top:6px">Записей к изменению: <b>${Number(r.updateCount || 0)}</b> (проверено: ${Number(r.totalScanned || 0)})${tableEntries.length ? ' · ' + tableEntries.map(([t, n]) => `<code>${e(t)}</code>: ${Number(n)}`).join(', ') : ''}</div>
        ${reasonEntries.length ? `<div style="margin-top:6px;display:flex;gap:6px;flex-wrap:wrap">${reasonEntries.map(([k, v]) => `<span class="tag">${e(STAFF_REASON_LABELS[k] || k)}: <b>${Number(v)}</b></span>`).join('')}</div>` : ''}
        ${backupList.length ? `<div style="margin-top:6px"><b>Резервные таблицы:</b> ${backupList.map(([t, bn]) => `<code>${e(t)}</code> → <code>${e(String(bn))}</code>`).join(', ')}</div>` : ''}
        ${r.rollbackSql ? `<div style="margin-top:6px"><div class="small muted">SQL для отката:</div><pre style="margin:4px 0 0;background:#fff;border:1px solid #e2e8f0;border-radius:6px;padding:6px 8px;overflow:auto;font-size:11px;white-space:pre-wrap">${e(r.rollbackSql)}</pre></div>` : ''}
      </div>`;
    };

    const renderStaffBrowser = () => {
      if (!pgStaffBrowserBox) return;
      const e = __cliCtx.e;
      if (!staffItems.length) {
        pgStaffBrowserBox.hidden = true;
        pgStaffBrowserBox.innerHTML = '';
        syncStaffApplyLabel();
        return;
      }
      const filtered = getFilteredStaffItems();
      const visible = filtered.slice(0, staffPageLimit);
      const reasonOptions = Array.from(new Set(staffItems.flatMap((it) => it.changes || []))).sort();
      pgStaffBrowserBox.hidden = false;
      pgStaffBrowserBox.innerHTML = `<div style="border:1px solid #e5e7eb;border-radius:8px;padding:10px;background:#fff">
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:8px">
          <input id="pg_stf_search" value="${e(staffSearch)}" placeholder="Поиск по имени, клубу, городу…" style="flex:1;min-width:180px;margin:0">
          <select id="pg_stf_table" style="width:auto;margin:0">
            <option value="all"${staffTableFilter === 'all' ? ' selected' : ''}>Все таблицы (${staffItems.length})</option>
            <option value="staff"${staffTableFilter === 'staff' ? ' selected' : ''}>staff (тренеры)</option>
            <option value="referees"${staffTableFilter === 'referees' ? ' selected' : ''}>referees (судьи)</option>
            <option value="assistants"${staffTableFilter === 'assistants' ? ' selected' : ''}>assistants (ассистенты)</option>
          </select>
          <select id="pg_stf_reason" style="width:auto;margin:0">
            <option value="all"${staffReasonFilter === 'all' ? ' selected' : ''}>Все правки</option>
            ${reasonOptions.map((rk) => `<option value="${e(rk)}"${staffReasonFilter === rk ? ' selected' : ''}>${e(STAFF_REASON_LABELS[rk] || rk)}</option>`).join('')}
          </select>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:8px;font-size:12px">
          <span>Показано: <b>${visible.length}</b> из <b>${filtered.length}</b> · Выбрано: <b id="pg_stf_sel_count">${staffSelectedKeys.size}</b></span>
          <button type="button" class="btn alt sm" id="pg_stf_sel_filtered">Выбрать по фильтру</button>
          <button type="button" class="btn alt sm" id="pg_stf_sel_none">Снять всё</button>
        </div>
        <div style="display:flex;flex-direction:column;gap:6px;max-height:380px;overflow:auto;padding-right:2px">
          ${visible.length ? visible.map((it) => {
            const checked = staffSelectedKeys.has(it.key);
            return `<label style="display:block;border:1px solid ${checked ? '#93c5fd' : '#e5e7eb'};background:${checked ? '#eff6ff' : '#fafafa'};border-radius:7px;padding:8px 10px;cursor:pointer;margin:0">
              <div style="display:flex;gap:8px;align-items:flex-start">
                <input type="checkbox" class="pg-stf-item" data-key="${e(it.key)}"${checked ? ' checked' : ''} style="width:auto;margin-top:3px">
                <div style="flex:1;min-width:0;font-size:12px">
                  <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
                    <b>${e(it.name || it.id)}</b>
                    <span class="tag">${e(it.table)}${it.action === 'insert' ? ' · NEW' : ''}</span>
                    <span class="muted small">${e(it.subtitle || '')}</span>
                    ${(it.changes || []).map((ch: string) => `<span class="tag" style="font-size:11px">${e(STAFF_REASON_LABELS[ch] || ch)}</span>`).join('')}
                  </div>
                  ${(it.diffs || []).map((d: any) => `<div style="margin-top:4px;font-size:11px;line-height:1.35">
                    <code>${e(d.field)}</code>${d.beforeLen > 120 || d.afterLen > 120 ? ` <span class="muted">(${Number(d.beforeLen)} → ${Number(d.afterLen)} симв.)</span>` : ''}:
                    <span style="color:#991b1b">${e(d.before)}</span> → <span style="color:#166534">${e(d.after)}</span>
                  </div>`).join('')}
                </div>
              </div>
            </label>`;
          }).join('') : '<div class="muted small" style="padding:12px;text-align:center">По текущему фильтру ничего не найдено.</div>'}
        </div>
        ${filtered.length > visible.length ? `<div style="margin-top:8px;text-align:center"><button type="button" class="btn alt sm" id="pg_stf_more">Показать ещё (${Math.min(100, filtered.length - visible.length)} из ${filtered.length - visible.length})</button></div>` : ''}
      </div>`;

      const searchEl = pgStaffBrowserBox.querySelector('#pg_stf_search') as HTMLInputElement | null;
      if (searchEl) {
        searchEl.oninput = () => {
          staffSearch = searchEl.value;
          staffPageLimit = 50;
          const caret = searchEl.selectionStart ?? staffSearch.length;
          renderStaffBrowser();
          const nextEl = pgStaffBrowserBox.querySelector('#pg_stf_search') as HTMLInputElement | null;
          if (nextEl) {
            nextEl.focus();
            try { nextEl.setSelectionRange(caret, caret); } catch {}
          }
        };
      }
      const tblEl = pgStaffBrowserBox.querySelector('#pg_stf_table') as HTMLSelectElement | null;
      if (tblEl) tblEl.onchange = () => { staffTableFilter = tblEl.value; staffPageLimit = 50; renderStaffBrowser(); };
      const rsnEl = pgStaffBrowserBox.querySelector('#pg_stf_reason') as HTMLSelectElement | null;
      if (rsnEl) rsnEl.onchange = () => { staffReasonFilter = rsnEl.value; staffPageLimit = 50; renderStaffBrowser(); };
      const selFilteredBtn = pgStaffBrowserBox.querySelector('#pg_stf_sel_filtered') as HTMLButtonElement | null;
      if (selFilteredBtn) selFilteredBtn.onclick = () => {
        for (const it of getFilteredStaffItems()) staffSelectedKeys.add(it.key);
        renderStaffBrowser();
      };
      const selNoneBtn = pgStaffBrowserBox.querySelector('#pg_stf_sel_none') as HTMLButtonElement | null;
      if (selNoneBtn) selNoneBtn.onclick = () => {
        staffSelectedKeys.clear();
        renderStaffBrowser();
      };
      const moreBtn = pgStaffBrowserBox.querySelector('#pg_stf_more') as HTMLButtonElement | null;
      if (moreBtn) moreBtn.onclick = () => { staffPageLimit += 100; renderStaffBrowser(); };
      pgStaffBrowserBox.querySelectorAll('.pg-stf-item').forEach((chk: any) => {
        chk.onchange = () => {
          const key = String(chk.getAttribute('data-key') || '');
          if (!key) return;
          if (chk.checked) staffSelectedKeys.add(key);
          else staffSelectedKeys.delete(key);
          const lbl = chk.closest('label');
          if (lbl) {
            lbl.style.borderColor = chk.checked ? '#93c5fd' : '#e5e7eb';
            lbl.style.background = chk.checked ? '#eff6ff' : '#fafafa';
          }
          syncStaffApplyLabel();
        };
      });
      syncStaffApplyLabel();
    };

    const runStaffRequest = async (apply: boolean) => {
      const reasons = getSelectedStaffReasons();
      if (!reasons.length) {
        __cliCtx.toast('Отметьте хотя бы один тип правок штаба/судей.', true);
        return;
      }
      if (apply && staffSelectedKeys.size === 0) {
        __cliCtx.toast('Выберите хотя бы одну запись в предпросмотре.', true);
        return;
      }
      if (pgStaffDryBtn) pgStaffDryBtn.disabled = true;
      if (pgStaffApplyBtn) pgStaffApplyBtn.disabled = true;
      if (pgStaffConfirmYes) pgStaffConfirmYes.disabled = true;
      if (pgStaffConfirmBox) pgStaffConfirmBox.hidden = true;
      try {
        const payload: any = { apply, reasons, includeItems: !apply };
        if (apply) payload.selectedKeys = Array.from(staffSelectedKeys);
        const r = await __cliCtx.act(() => __cliCtx.api('/admin/database/cleanup-staff-officials', payload));
        if (r) {
          renderStaffResult(r);
          if (r.applied) {
            const doneKeys = new Set<string>((r.appliedKeys || []).map((x: any) => String(x)));
            staffItems = staffItems.filter((it) => !doneKeys.has(String(it.key)));
            for (const k of doneKeys) staffSelectedKeys.delete(k);
            renderStaffBrowser();
            const bkCount = Object.keys(r.backupTables || {}).length;
            __cliCtx.toast(`Обновлено записей: ${r.updateCount}` + (bkCount ? ` · бэкап-таблиц: ${bkCount}` : ''));
          } else {
            staffItems = Array.isArray(r.items) ? r.items : [];
            staffSelectedKeys.clear();
            for (const it of staffItems) staffSelectedKeys.add(it.key);
            staffSearch = '';
            staffTableFilter = 'all';
            staffReasonFilter = 'all';
            staffPageLimit = 50;
            renderStaffBrowser();
            __cliCtx.toast(`Предпросмотр штаба и судей: найдено ${r.updateCount} правок`);
          }
        }
      } finally {
        if (pgStaffDryBtn) pgStaffDryBtn.disabled = false;
        if (pgStaffConfirmYes) pgStaffConfirmYes.disabled = false;
        syncStaffApplyLabel();
      }
    };

    if (pgStaffDryBtn) pgStaffDryBtn.onclick = () => runStaffRequest(false);
    if (pgStaffApplyBtn) pgStaffApplyBtn.onclick = () => {
      if (staffSelectedKeys.size === 0) {
        __cliCtx.toast('Сначала загрузите предпросмотр и выберите записи.', true);
        return;
      }
      if (pgStaffConfirmBox) pgStaffConfirmBox.hidden = false;
    };
    if (pgStaffConfirmNo) pgStaffConfirmNo.onclick = () => {
      if (pgStaffConfirmBox) pgStaffConfirmBox.hidden = true;
    };
    if (pgStaffConfirmYes) pgStaffConfirmYes.onclick = () => runStaffRequest(true);

    const tdefChk = __cliCtx.$('#tdef');
    const tdefBox = __cliCtx.$('#tdef_comps_box');
    if (tdefChk && tdefBox) {
      tdefChk.onchange = () => {
        tdefBox.style.opacity = tdefChk.checked ? '1' : '0.55';
      };
    }
    if (__cliCtx.$('#tdef_all')) __cliCtx.$('#tdef_all').onclick = () => ab.querySelectorAll('.tdef-comp').forEach((x: any) => { x.checked = true; });
    if (__cliCtx.$('#tdef_none')) __cliCtx.$('#tdef_none').onclick = () => ab.querySelectorAll('.tdef-comp').forEach((x: any) => { x.checked = false; });
    if (__cliCtx.$('#tdef_pro')) __cliCtx.$('#tdef_pro').onclick = () => {
      const pro = new Set(['rpl', 'supercup', 'cup_rpl', 'playoff', 'fnl']);
      ab.querySelectorAll('.tdef-comp').forEach((x: any) => { x.checked = pro.has(x.value); });
    };

    const flyeroTestBtn = __cliCtx.$('#s_flyero_test_btn');
    if (flyeroTestBtn) {
      flyeroTestBtn.onclick = async () => {
        const resBox = __cliCtx.$('#s_flyero_test_res');
        flyeroTestBtn.disabled = true;
        flyeroTestBtn.textContent = 'Проверяю Flyero… ⏳';
        if (resBox) resBox.hidden = true;
        try {
          const r = await __cliCtx.api('/admin/ads/flyero/test', {
            tgInitData: window.Telegram?.WebApp?.initData || '',
            tgUser: window.Telegram?.WebApp?.initDataUnsafe?.user || null
          });
          if (resBox) {
            resBox.hidden = false;
            resBox.innerHTML = `<div class="tag" style="background:#f0fdf4;color:#166534;border:1px solid #86efac;padding:8px 12px;display:block;white-space:normal">${__cliCtx.e(r?.message || 'Flyero API работает!')}</div>`;
          }
          __cliCtx.toast(r?.message || 'Flyero API работает!');
        } catch (err: any) {
          const msg = err?.message || 'Ошибка проверки Flyero API';
          if (resBox) {
            resBox.hidden = false;
            resBox.innerHTML = `<div class="tag" style="background:#fef2f2;color:#991b1b;border:1px solid #f87171;padding:8px 12px;display:block;white-space:normal">${__cliCtx.e(msg)}</div>`;
          }
          __cliCtx.toast(msg, true);
        } finally {
          if (flyeroTestBtn.isConnected) {
            flyeroTestBtn.disabled = false;
            flyeroTestBtn.textContent = '▶ Проверить Flyero API';
          }
        }
      };
    }

    const flyeroResetBtn = __cliCtx.$('#s_flyero_reset_btn');
    if (flyeroResetBtn) {
      flyeroResetBtn.onclick = async () => {
        flyeroResetBtn.disabled = true;
        try {
          const r = await __cliCtx.act(() => __cliCtx.api('/admin/ads/flyero/reset-passes', {}), (res: any) => res?.message || 'Перерывы Flyero сброшены');
          if (r) re();
        } finally {
          if (flyeroResetBtn.isConnected) flyeroResetBtn.disabled = false;
        }
      };
    }

    const mgramTestBtn = __cliCtx.$('#s_mgram_test_btn');
    if (mgramTestBtn) {
      mgramTestBtn.onclick = async () => {
        const resBox = __cliCtx.$('#s_mgram_test_res');
        mgramTestBtn.disabled = true;
        mgramTestBtn.textContent = 'Проверяю MGRAM… ⏳';
        if (resBox) resBox.hidden = true;
        try {
          const r = await __cliCtx.api('/admin/ads/mgram/test', {
            tgInitData: window.Telegram?.WebApp?.initData || '',
            tgUser: window.Telegram?.WebApp?.initDataUnsafe?.user || null
          });
          if (resBox) {
            resBox.hidden = false;
            resBox.innerHTML = `<div class="tag" style="background:#f0fdf4;color:#166534;border:1px solid #86efac;padding:8px 12px;display:block;white-space:normal">${__cliCtx.e(r?.message || 'MGRAM API работает!')}</div>`;
          }
          __cliCtx.toast(r?.message || 'MGRAM API работает!');
        } catch (err: any) {
          const msg = err?.message || 'Ошибка проверки MGRAM API';
          if (resBox) {
            resBox.hidden = false;
            resBox.innerHTML = `<div class="tag" style="background:#fef2f2;color:#991b1b;border:1px solid #f87171;padding:8px 12px;display:block;white-space:normal">${__cliCtx.e(msg)}</div>`;
          }
          __cliCtx.toast(msg, true);
        } finally {
          if (mgramTestBtn.isConnected) {
            mgramTestBtn.disabled = false;
            mgramTestBtn.textContent = '▶ Проверить MGRAM API';
          }
        }
      };
    }

    const ssvBtn = __cliCtx.$('#ssv');
    if (ssvBtn) ssvBtn.onclick = async () => {
      const keys: any = {}, models: any = {};
      for (const n of ['gemini', 'mistral', 'openrouter']) {
        keys[n] = __cliCtx.$('#k_' + n).value;
        models[n] = __cliCtx.$('#m_' + n).value;
        if (!keys[n]) delete keys[n];
      }
      if (__cliCtx.$('#m_mistralFallback')) models.mistralFallback = __cliCtx.$('#m_mistralFallback').value;
      const clearDbEl = __cliCtx.$('#s_clear_database_url');
      const clearFlyeroEl = __cliCtx.$('#s_clear_flyero_key');
      const clearMgramEl = __cliCtx.$('#s_clear_mgram_key');
      const flyeroHoursRaw = __cliCtx.$('#s_flyero_hours')?.value;
      const flyeroIntervalHours = flyeroHoursRaw !== undefined && flyeroHoursRaw !== '' ? Number(flyeroHoursRaw) : undefined;
      const flyeroLimitRaw = __cliCtx.$('#s_flyero_limit')?.value;
      const flyeroTasksLimit = flyeroLimitRaw !== undefined && flyeroLimitRaw !== '' ? Number(flyeroLimitRaw) : undefined;
      const techDefeatComps = Array.from(ab.querySelectorAll('.tdef-comp:checked')).map((x: any) => x.value);
      const r = await __cliCtx.act(() => __cliCtx.api('/admin/settings', { keys, models, databaseUrl: __cliCtx.$('#s_database_url')?.value || '', clearDatabaseUrl: !!(clearDbEl && clearDbEl.checked), workerUrl: __cliCtx.$('#s_worker_url').value.trim(), workerSecret: __cliCtx.$('#s_worker_secret').value, grounding: __cliCtx.$('#gr').checked, secPerMin: __cliCtx.$('#spm').value, breakSec: __cliCtx.$('#brk').value, tgToken: __cliCtx.$('#tgt').value, tgChat: __cliCtx.$('#tgc').value, siteUrl: __cliCtx.$('#url').value, yandexVerification: __cliCtx.$('#s_seo_yandex')?.value?.trim() ?? '', googleVerification: __cliCtx.$('#s_seo_google')?.value?.trim() ?? '', bingVerification: __cliCtx.$('#s_seo_bing')?.value?.trim() ?? '', yandexMetrikaId: __cliCtx.$('#s_seo_metrika')?.value?.trim() ?? '', indexNowKey: __cliCtx.$('#s_seo_indexnow')?.value?.trim() ?? '', appVersion: __cliCtx.$('#s_app_version')?.value?.trim() ?? '', flyeroEnabled: __cliCtx.$('#s_flyero_enabled') ? __cliCtx.$('#s_flyero_enabled').checked : undefined, flyeroIntervalHours, flyeroTasksLimit, requireFlyeroOutsideTg: __cliCtx.$('#s_flyero_outside_tg') ? __cliCtx.$('#s_flyero_outside_tg').checked : undefined, flyeroApiKey: __cliCtx.$('#s_flyero_key')?.value?.trim() || '', clearFlyeroApiKey: !!(clearFlyeroEl && clearFlyeroEl.checked), mgramEnabled: __cliCtx.$('#s_mgram_enabled') ? __cliCtx.$('#s_mgram_enabled').checked : undefined, mgramApiKey: __cliCtx.$('#s_mgram_key')?.value?.trim() || '', clearMgramApiKey: !!(clearMgramEl && clearMgramEl.checked), squadMax: __cliCtx.$('#sqm').value, chunks: __cliCtx.$('#chk').value, auto: __cliCtx.$('#auto').checked, campsTabEnabled: __cliCtx.$('#s_camps_tab_enabled') ? __cliCtx.$('#s_camps_tab_enabled').checked : undefined, techDefeat: __cliCtx.$('#tdef').checked, techDefeatComps, aiPromptNote: __cliCtx.$('#s_ai_note')?.value ?? '', aiPromptNoteScope: __cliCtx.$('#s_ai_note_scope')?.value || 'all', systemPrompt: __cliCtx.$('#sys').value }), (r: any) => {
        if (r?.databaseUrlChanged) {
          if (r.pgActive) return 'Настройки сохранены · PostgreSQL подключён!';
          if (r.pgError) return 'Настройки сохранены · PostgreSQL недоступен: ' + r.pgError;
          return 'Настройки сохранены · локальный data/db.json';
        }
        return 'Настройки сохранены';
      });
      if (r && r.databaseUrlChanged && !r.pgActive && r.pgError) {
        __cliCtx.toast('Ошибка PostgreSQL: ' + r.pgError, true);
      }
      if (r) { try { __cliCtx.S.st = await __cliCtx.api('/state'); __cliCtx.drawChrome(); } catch {} }
      re();
    };
    const seoPingBtn = __cliCtx.$('#s_seo_ping_indexnow');
    if (seoPingBtn) seoPingBtn.onclick = async () => {
      const out = __cliCtx.$('#s_seo_ping_out');
      seoPingBtn.disabled = true;
      if (out) out.textContent = 'Отправка URL в Яндекс и Bing IndexNow…';
      try {
        const res = await __cliCtx.api('/admin/seo/indexnow', {});
        const summary = (res.results || []).map((x: any) => `${x.name}: ${x.ok ? 'OK (' + x.status + ')' : (x.error || x.status)}`).join(' · ');
        if (out) out.textContent = `Отправлено ${res.submittedCount || 0} URL. ${summary}`;
        __cliCtx.toast(res.ok ? 'IndexNow обновлён' : 'Проверьте домен сайта в настройках', !res.ok);
      } catch (e: any) {
        if (out) out.textContent = 'Ошибка: ' + (e?.message || 'не удалось отправить');
        __cliCtx.toast(e?.message || 'Ошибка IndexNow', true);
      } finally {
        seoPingBtn.disabled = false;
      }
    };
  }
}
