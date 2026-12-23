// Вкладка «Автотесты» в админке: запуск юнит- и дымовых проверок API прямо из интерфейса.

interface DiagnosticsBridge {
  api: (path: string, body?: any) => Promise<any>;
  e: (s: any) => string;
  toast: (msg: string, isErr?: boolean) => void;
}

let lastDiagnosticsReport: any = null;
let lastOnlyFailed = false;

export async function renderAdminDiagnosticsTab(
  ab: HTMLElement,
  bridge: DiagnosticsBridge,
  isAlive: () => boolean
) {
  const { api, e, toast } = bridge;
  ab.innerHTML = `<div class="panel"><div class="small muted">Загрузка списка автотестов…</div></div>`;

  let suitesMeta: Array<{ id: string; title: string; description: string; count: number }> = [];
  let totalChecks = 0;
  try {
    const data = await api('/admin/diagnostics/suites');
    suitesMeta = Array.isArray(data?.suites) ? data.suites : [];
    totalChecks = Number(data?.totalChecks || suitesMeta.reduce((s, x) => s + Number(x.count || 0), 0));
  } catch (err: any) {
    if (!isAlive()) return;
    ab.innerHTML = `<div class="panel"><div class="err">Не удалось загрузить список тестов: ${e(err?.message || err)}</div></div>`;
    return;
  }
  if (!isAlive()) return;

  let runningSuite = '';

  const render = () => {
    const rep = lastDiagnosticsReport;
    const summaryHtml = rep ? `
      <div class="row" style="gap:10px;flex-wrap:wrap;margin-top:12px">
        <div class="panel" style="margin:0;padding:10px 14px;min-width:130px;flex:1;background:${rep.failed === 0 ? '#f0fdf4' : '#fef2f2'};border-color:${rep.failed === 0 ? '#86efac' : '#fca5a5'}">
          <div class="small muted">Статус</div>
          <div style="font-size:18px;font-weight:800;color:${rep.failed === 0 ? '#166534' : '#991b1b'}">${rep.failed === 0 ? '✅ Всё ОК' : '❌ Есть ошибки'}</div>
        </div>
        <div class="panel" style="margin:0;padding:10px 14px;min-width:110px;flex:1">
          <div class="small muted">Успешно</div>
          <div style="font-size:18px;font-weight:800;color:#15803d">${rep.passed} / ${rep.total}</div>
        </div>
        <div class="panel" style="margin:0;padding:10px 14px;min-width:110px;flex:1">
          <div class="small muted">Ошибок</div>
          <div style="font-size:18px;font-weight:800;color:${rep.failed ? '#dc2626' : '#64748b'}">${rep.failed}</div>
        </div>
        <div class="panel" style="margin:0;padding:10px 14px;min-width:110px;flex:1">
          <div class="small muted">Время</div>
          <div style="font-size:18px;font-weight:800">${rep.durationMs} мс</div>
        </div>
      </div>
      <div class="row sp" style="gap:8px;flex-wrap:wrap;margin-top:10px;align-items:center">
        <div class="small muted">Последний запуск: ${e(new Date(rep.ranAt).toLocaleString('ru-RU'))}${rep.suite && rep.suite !== 'all' ? ` · набор: <b>${e(rep.suite)}</b>` : ''}</div>
        ${rep.failed > 0 ? `<label class="small row" style="gap:6px;cursor:pointer;margin:0"><input type="checkbox" id="diag_only_failed" ${lastOnlyFailed ? 'checked' : ''} style="width:auto;margin:0"> Показать только ошибки</label>` : ''}
      </div>
    ` : `
      <div class="small muted" style="margin-top:10px">Все проверки полностью безопасны для боевой базы: юнит-, регрессионные, движковые и Telegram-тесты выполняются на изолированных объектах в памяти без записи в БД и без реальных запросов во внешние API.</div>
    `;

    const suiteResultsById: Record<string, any> = {};
    if (rep && Array.isArray(rep.suites)) {
      for (const s of rep.suites) suiteResultsById[s.id] = s;
    }

    const cardsHtml = suitesMeta.map((meta) => {
      const sr = suiteResultsById[meta.id];
      const isBusy = runningSuite === meta.id || runningSuite === 'all';
      const checksToShow = sr
        ? (lastOnlyFailed && rep?.failed > 0 ? sr.checks.filter((c: any) => !c.ok) : sr.checks)
        : [];
      const badge = sr
        ? (sr.failed === 0
            ? `<span class="tag" style="background:#dcfce7;color:#166534;border-color:#86efac;font-weight:700">✅ ${sr.passed}/${sr.passed + sr.failed} · ${sr.durationMs} мс</span>`
            : `<span class="tag" style="background:#fee2e2;color:#991b1b;border-color:#fca5a5;font-weight:700">❌ Ошибок: ${sr.failed} (${sr.passed}/${sr.passed + sr.failed}) · ${sr.durationMs} мс</span>`)
        : `<span class="tag">${meta.count} проверок</span>`;

      const checksHtml = sr ? (
        checksToShow.length ? `
          <div style="margin-top:10px;border-top:1px solid #e2e8f0;padding-top:8px;display:grid;gap:6px">
            ${checksToShow.map((c: any) => `
              <div style="padding:6px 8px;border-radius:8px;background:${c.ok ? '#f8fafc' : '#fef2f2'};border:1px solid ${c.ok ? '#e2e8f0' : '#fecaca'}">
                <div class="row sp" style="gap:8px;align-items:flex-start">
                  <div class="small" style="font-weight:${c.ok ? '500' : '700'};color:${c.ok ? '#0f172a' : '#991b1b'}">${c.ok ? '✅' : '❌'} ${e(c.name)}</div>
                  <div class="small muted" style="white-space:nowrap">${c.durationMs} мс</div>
                </div>
                ${c.detail ? `<div class="small" style="color:#b91c1c;margin-top:4px;font-family:monospace;white-space:pre-wrap;word-break:break-word">${e(c.detail)}</div>` : ''}
              </div>
            `).join('')}
          </div>
        ` : `<div class="small muted" style="margin-top:8px">В этом наборе ошибок нет.</div>`
      ) : '';

      return `
        <div class="panel" style="margin-top:10px">
          <div class="row sp" style="gap:10px;flex-wrap:wrap;align-items:flex-start">
            <div style="flex:1;min-width:220px">
              <div class="row" style="gap:8px;flex-wrap:wrap;align-items:center">
                <h3 style="margin:0;font-size:15px">${e(meta.title)}</h3>
                ${badge}
              </div>
              <div class="small muted" style="margin-top:4px">${e(meta.description)}</div>
            </div>
            <button type="button" class="btn alt sm" data-diag-run="${e(meta.id)}" ${runningSuite ? 'disabled' : ''}>
              ${isBusy ? 'Выполняется…' : 'Запустить'}
            </button>
          </div>
          ${checksHtml}
        </div>
      `;
    }).join('');

    ab.innerHTML = `
      <div class="panel">
        <div class="row sp" style="gap:10px;flex-wrap:wrap;align-items:center">
          <div>
            <h2 style="margin:0;font-size:18px">🧪 Автотесты и диагностика</h2>
            <div class="small muted" style="margin-top:2px">Всего проверок: <b>${totalChecks}</b> в ${suitesMeta.length} наборах (логика, движок, драма, КДК, мораль, трансляция, безопасность, БД, RBAC и дымовые тесты API)</div>
          </div>
          <div class="row" style="gap:8px;flex-wrap:wrap">
            <button type="button" class="btn" id="diag_run_all" ${runningSuite ? 'disabled' : ''}>
              ${runningSuite === 'all' ? '⏳ Проверка…' : '▶ Запустить все тесты'}
            </button>
            ${rep ? `<button type="button" class="btn alt sm" id="diag_clear" ${runningSuite ? 'disabled' : ''}>Очистить</button>` : ''}
          </div>
        </div>
        ${summaryHtml}
      </div>
      ${cardsHtml}
    `;

    const runSuite = async (suiteId: string) => {
      if (runningSuite) return;
      runningSuite = suiteId;
      render();
      try {
        const res = await api('/admin/diagnostics/run', { suite: suiteId });
        if (!isAlive()) return;
        if (suiteId === 'all' || !lastDiagnosticsReport) {
          lastDiagnosticsReport = res;
        } else {
          // Обновляем только запущенный набор в общем отчёте
          const merged = new Map<string, any>();
          for (const s of lastDiagnosticsReport.suites || []) merged.set(s.id, s);
          for (const s of res.suites || []) merged.set(s.id, s);
          const suites = suitesMeta.map((m) => merged.get(m.id)).filter(Boolean);
          const passed = suites.reduce((sum, s) => sum + Number(s.passed || 0), 0);
          const failed = suites.reduce((sum, s) => sum + Number(s.failed || 0), 0);
          lastDiagnosticsReport = {
            ...res,
            suite: suiteId,
            suites,
            passed,
            failed,
            total: passed + failed,
            ok: failed === 0,
          };
        }
        toast(
          res.failed === 0
            ? `Все проверки прошли: ${res.passed}/${res.total} (${res.durationMs} мс)`
            : `Обнаружены ошибки: ${res.failed} из ${res.total}`,
          res.failed > 0
        );
      } catch (err: any) {
        if (!isAlive()) return;
        toast(`Ошибка запуска тестов: ${err?.message || err}`, true);
      } finally {
        runningSuite = '';
        if (isAlive()) render();
      }
    };

    const btnAll = ab.querySelector('#diag_run_all') as HTMLButtonElement | null;
    if (btnAll) btnAll.onclick = () => { void runSuite('all'); };
    const btnClear = ab.querySelector('#diag_clear') as HTMLButtonElement | null;
    if (btnClear) btnClear.onclick = () => { lastDiagnosticsReport = null; lastOnlyFailed = false; render(); };
    const onlyFailEl = ab.querySelector('#diag_only_failed') as HTMLInputElement | null;
    if (onlyFailEl) onlyFailEl.onchange = () => { lastOnlyFailed = !!onlyFailEl.checked; render(); };
    ab.querySelectorAll<HTMLButtonElement>('[data-diag-run]').forEach((b) => {
      b.onclick = () => {
        const sid = b.dataset.diagRun || '';
        if (sid) void runSuite(sid);
      };
    });
  };

  render();
}
