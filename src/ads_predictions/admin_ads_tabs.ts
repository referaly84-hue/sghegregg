import { B, ensureExtStyles, fmtCoins, fmtCountdown, fmtEuro, fmtShortCooldown, isRealConfiguredSdkBlockId } from './styles_and_auth.ts';
import { runAdsgramBlock } from './ad_providers_client.ts';

// ─── Admin Settings Adsgram Block Panel ───────────────────────────────────────
export function renderAdminAdsSettingsHtml(ov: any, e: (s: any) => string): string {
  const defs = ov.settings?.adsgramBlockDefs || [];
  const blocks = ov.settings?.adsgramBlocks || {};
  if (!defs.length) return '';
  const baseUrl = String(ov.settings?.appBaseUrl || ov.settings?.siteUrl || (typeof location !== 'undefined' ? location.origin : '')).replace(/\/+$/, '');
  const sdkRewardUrl = baseUrl ? `${baseUrl}/api/ads/sdk-reward?userid=[userId]` : '/api/ads/sdk-reward?userid=[userId]';
  const isBlockOk = (_d: any, val: string) => {
    const v = String(val || '').trim();
    return isRealConfiguredSdkBlockId(v);
  };

  return `
    <div class="panel" style="margin-top:16px">
      <h3>Рекламная сеть Adsgram (отдельный Block ID для каждой кнопки)</h3>
      <p class="small muted" style="margin:0 0 10px">Укажите реальные Block ID из личного кабинета Adsgram: числовой ID (<code>62768</code> — Reward), <code>int-12345</code> (Interstitial) или <code>task-12345</code> (Task). По правилам Adsgram на одно Mini App допускается не более 1 блока типа Task — один и тот же <code>task-...</code> можно указать в обоих полях для баннерных заданий.</p>
      <div class="grid g2">
        ${defs.map((d: any) => {
          const curVal = String(blocks[d.key] || d.defaultBlockId);
          const ok = isBlockOk(d, curVal);
          return `
          <label class="small" style="display:block">
            <span style="display:flex;justify-content:space-between;gap:6px;align-items:center">
              <span>${e(d.label)}</span>
              <span style="font-size:11px;font-weight:700;color:${ok ? '#15803d' : '#b91c1c'}">${ok ? '✓ Подключён' : '✕ Заглушка'}</span>
            </span>
            <input id="ads_blk_${e(d.key)}" value="${e(curVal)}" style="width:100%;margin-top:4px;font-family:monospace">
          </label>`;
        }).join('')}
      </div>

      <div style="margin-top:14px;padding:12px 14px;background:var(--soft);border:1px solid var(--line);border-radius:10px">
        <div style="font-weight:700;font-size:13.5px;margin-bottom:6px">Серверная проверка Mini App SDK (S2S Reward URL)</div>
        <div class="small muted" style="line-height:1.5;margin-bottom:8px">
          <b>SDK Reward URL</b> (необязательно; включайте галочку ниже только если прописали этот URL во всех Reward-блоках в кабинете Adsgram):<br>
          <code style="user-select:all;word-break:break-all">${e(sdkRewardUrl)}</code>
        </div>
        <label class="small" style="display:flex;align-items:center;gap:8px;cursor:pointer">
          <input type="checkbox" id="ads_require_s2s" ${ov.settings?.requireAdsgramS2S ? 'checked' : ''} style="width:auto">
          <span>Требовать строгое S2S-подтверждение от сервера Adsgram (Reward URL) для мини-приложения</span>
        </label>
      </div>

      <div style="margin-top:14px;padding-top:12px;border-top:1px solid var(--line);display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px">
        <div class="small muted">Наградить Топ-3 Лиги прогнозов по итогам текущего сезона (€1 250 000 + 10 мон. + Кубок / €500 000 + 5 мон. / €250 000 + 3 мон.)</div>
        <button type="button" class="btn alt sm" id="btn_award_pred_season">Выдать призы Лиги прогнозов</button>
      </div>
    </div>
  `;
}

export function collectAdminAdsBlocks(ov: any): Record<string, string> {
  const defs = ov.settings?.adsgramBlockDefs || [];
  const out: Record<string, string> = {};
  for (const d of defs) {
    const inp = document.getElementById('ads_blk_' + d.key) as HTMLInputElement | null;
    if (inp && inp.value.trim()) out[d.key] = inp.value.trim();
  }
  return out;
}

export function collectAdminAdsRequireS2S(): boolean {
  const inp = document.getElementById('ads_require_s2s') as HTMLInputElement | null;
  return !!inp?.checked;
}

// ─── Admin Tab: Personal Ads Cabinet ("Реклама") ──────────────────────────────
let ADM_ADS_SUBTAB: 'overview' | 'clubs' | 'wallets' | 'logs' | 'settings' = 'overview';
let ADM_ADS_CLUB_Q = '';
let ADM_ADS_CLUB_COMP = 'all';
let ADM_ADS_WALLET_Q = '';
let ADM_ADS_LOG_TYPE = 'all';
let ADM_ADS_LOG_Q = '';
let LAST_TEST_RESULT: { blockKey: string; ok: boolean; msg: string; ts: number } | null = null;

function fmtRelTime(ts: number): string {
  if (!ts) return '—';
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return `${diffSec}с назад`;
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}м назад`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}ч назад`;
  return new Date(ts).toLocaleDateString('ru-RU');
}

function formatBadgeHtml(sdkType: string): string {
  if (sdkType === 'interstitial') return '<span class="adcab-badge info">Interstitial (int-)</span>';
  if (sdkType === 'task') return '<span class="adcab-badge warn">Task (task-)</span>';
  return '<span class="adcab-badge ok">Rewarded</span>';
}

function catLabelRu(cat: string): string {
  switch (cat) {
    case 'sponsors': return 'Спонсоры / РФС';
    case 'friendly': return 'Товарищеские';
    case 'predictions': return 'Лига прогнозов';
    case 'national': return 'Сборная России';
    case 'interview': return 'Интервью';
    case 'transfers': return 'Трансферы';
    case 'morale': return 'Настроение и состав';
    case 'logistics': return 'Логистика выездов';
    case 'community': return 'Работа с обществом';
    case 'fan_awards': return 'Зрительские симпатии';
    default: return cat;
  }
}

export async function renderAdminAdsTab(ab: HTMLElement, ov: any, _reloadAdmin: () => void) {
  ensureExtStyles();
  const { api, act, e, toast } = B();

  ab.innerHTML = '<div class="panel">Загрузка личного кабинета рекламы Adsgram…</div>';

  let dash: any;
  try {
    dash = await api('/admin/ads/dashboard');
  } catch (err: any) {
    ab.innerHTML = `<div class="panel warn">Не удалось загрузить статистику рекламы: ${e(err?.message || 'Ошибка сервера')}</div>`;
    return;
  }

  const paint = () => {
    const k = dash.kpis || {};
    const cfg = dash.config || {};
    const fmt = dash.formatStats || {};
    const uniqueTaskIds: string[] = Array.isArray(cfg.uniqueTaskIds) ? cfg.uniqueTaskIds : [];
    const taskRuleOk = uniqueTaskIds.length <= 1;

    const approvalRateTotal = (k.totalSponsorApprovals + k.totalSponsorDeclines) > 0
      ? Math.round((k.totalSponsorApprovals / (k.totalSponsorApprovals + k.totalSponsorDeclines)) * 100)
      : 95;

    const heroHtml = `
      <div class="adcab-hero">
        <div>
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:4px">
            <h2>Личный кабинет рекламы</h2>
            <span class="adcab-badge ${cfg.requireAdsgramS2S ? 'ok' : 'muted'}">S2S: ${cfg.requireAdsgramS2S ? 'Строгий режим ВКЛ' : 'Клиентский режим'}</span>
            <span class="adcab-badge ${taskRuleOk ? 'ok' : 'err'}">Task-блоков: ${uniqueTaskIds.length}/1</span>
          </div>
          <div class="adcab-hero-sub">
            Полная аналитика по всем ${(dash.blocksTable || []).length} рекламным блокам Adsgram, выплатам клубам в евро, начислению монет болельщикам, активным сессиям, S2S-подтверждениям и логам ошибок SDK.
          </div>
        </div>
        <div class="row" style="gap:8px;flex-wrap:wrap">
          <button type="button" class="btn sm" id="adcab_refresh" style="background:#f0c419;color:#0d2f21;font-weight:700">🔄 Обновить</button>
          <button type="button" class="btn sm alt" id="adcab_clear_logs">🧹 Очистить журнал</button>
        </div>
      </div>

      ${!taskRuleOk ? `
        <div class="warn" style="margin-bottom:14px">
          <b>⚠️ Внимание по правилам Adsgram:</b> сейчас указано <b>${uniqueTaskIds.length}</b> разных ID формата <code>task-*</code> (${uniqueTaskIds.map((x) => `<code>${e(x)}</code>`).join(', ')}).
          Adsgram разрешает только <b>1 блок типа Task на одно Mini App</b>. Укажите один и тот же <code>task-...</code> во всех Task-полях во вкладке «Настройки блоков», иначе лишние блоки не будут отдавать рекламу!
        </div>
      ` : ''}

      <div class="adcab-kpis">
        <div class="adcab-kpi">
          <span class="adcab-kpi-lbl">Просмотров завершено</span>
          <span class="adcab-kpi-val">${Number(k.totalCompleted || 0).toLocaleString('ru-RU')}</span>
          <span class="adcab-kpi-sub">За сессию: ${k.totalCompletedSession || 0} / ${k.totalStartedSession || 0} запусков</span>
        </div>
        <div class="adcab-kpi">
          <span class="adcab-kpi-lbl">Выплачено клубам</span>
          <span class="adcab-kpi-val" style="color:#15803d">${fmtEuro(k.totalEurAllTime || 0)}</span>
          <span class="adcab-kpi-sub">За 24ч: ${fmtEuro(k.totalEurCycle || 0)} · Одобрено ${approvalRateTotal}%</span>
        </div>
        <div class="adcab-kpi">
          <span class="adcab-kpi-lbl">Монет с рекламы</span>
          <span class="adcab-kpi-val" style="color:#b45309">${Number(k.totalCoinsIssuedByAds || 0).toLocaleString('ru-RU')}</span>
          <span class="adcab-kpi-sub">На руках: ${fmtCoins(k.totalCoinsInCirculation || 0)} мон. (${k.totalWallets || 0} чел.)</span>
        </div>
        <div class="adcab-kpi">
          <span class="adcab-kpi-lbl">Конверсия показа</span>
          <span class="adcab-kpi-val">${k.completionRatePct !== null && k.completionRatePct !== undefined ? k.completionRatePct + '%' : '—'}</span>
          <span class="adcab-kpi-sub">Ошибок: ${k.totalErrorsSession || 0} · Пропусков: ${k.totalCancelsSession || 0}</span>
        </div>
        <div class="adcab-kpi">
          <span class="adcab-kpi-lbl">S2S Callbacks</span>
          <span class="adcab-kpi-val">${k.s2sReceivedSession || 0}</span>
          <span class="adcab-kpi-sub">Совпало с сессиями: ${k.s2sMatchedSession || 0}</span>
        </div>
        <div class="adcab-kpi">
          <span class="adcab-kpi-lbl">Активность сейчас</span>
          <span class="adcab-kpi-val">${k.activeSessionsCount || 0}</span>
          <span class="adcab-kpi-sub">Клубов в 24ч цикле: ${k.activeClubsInCycleCount || 0}</span>
        </div>
      </div>

      <div class="adcab-subtabs">
        <button type="button" data-adcab-tab="overview" class="${ADM_ADS_SUBTAB === 'overview' ? 'on' : ''}">📊 Обзор и блоки (${(dash.blocksTable || []).length})</button>
        <button type="button" data-adcab-tab="clubs" class="${ADM_ADS_SUBTAB === 'clubs' ? 'on' : ''}">🏢 Клубы и спонсоры (${(dash.clubsTable || []).length})</button>
        <button type="button" data-adcab-tab="wallets" class="${ADM_ADS_SUBTAB === 'wallets' ? 'on' : ''}">🪙 Игроки и монеты (${(dash.walletsTable || []).length})</button>
        <button type="button" data-adcab-tab="logs" class="${ADM_ADS_SUBTAB === 'logs' ? 'on' : ''}">📜 Журнал и S2S (${(dash.recentEvents || []).length})</button>
        <button type="button" data-adcab-tab="settings" class="${ADM_ADS_SUBTAB === 'settings' ? 'on' : ''}">⚙️ Настройки блоков</button>
      </div>
    `;

    let bodyHtml = '';

    if (ADM_ADS_SUBTAB === 'overview') {
      const renderFmtCard = (title: string, subtitle: string, fObj: any, badgeCls: string) => {
        const conv = fObj?.startedSession > 0 ? Math.round((fObj.completedSession / fObj.startedSession) * 100) + '%' : '—';
        return `
          <div class="panel" style="margin-bottom:0">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px">
              <b style="font-size:14.5px">${e(title)}</b>
              <span class="adcab-badge ${badgeCls}">${fObj?.configured || 0}/${fObj?.blocks || 0} ID</span>
            </div>
            <div class="small muted" style="margin-bottom:10px">${e(subtitle)}</div>
            <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;text-align:center;background:var(--soft);padding:8px;border-radius:8px;font-variant-numeric:tabular-nums">
              <div><div class="small muted">Всего</div><b>${fObj?.completed || 0}</b></div>
              <div><div class="small muted">Запуски/Ок</div><b>${fObj?.startedSession || 0}/${fObj?.completedSession || 0}</b></div>
              <div><div class="small muted">Ошибки / %</div><b>${fObj?.errorsSession || 0} · ${conv}</b></div>
            </div>
          </div>`;
      };

      const topErrors: any[] = dash.topErrorReasons || [];
      const sponsorsBr: any[] = dash.sponsorsBreakdown || [];
      const blocksTable: any[] = dash.blocksTable || [];

      bodyHtml = `
        <div class="adcab-fmt-grid">
          ${renderFmtCard('Rewarded (Видео)', 'Числовой Block ID · 15–30с видео с обязательным досмотром', fmt.reward, 'ok')}
          ${renderFmtCard('Interstitial (int-)', 'Префикс int- · Короткие полноэкранные блоки 5–10с', fmt.interstitial, 'info')}
          ${renderFmtCard('Task (task-)', 'Префикс task- · Карточка задания с переходом (макс. 1 на App)', fmt.task, 'warn')}
        </div>

        ${LAST_TEST_RESULT ? `
          <div class="panel" style="border-left:4px solid ${LAST_TEST_RESULT.ok ? '#16a34a' : '#dc2626'};background:${LAST_TEST_RESULT.ok ? '#f0fdf4' : '#fef2f2'};margin-bottom:14px">
            <div class="row sp" style="gap:8px;align-items:center">
              <div>
                <b>Тест блока <code>${e(LAST_TEST_RESULT.blockKey)}</code> (${new Date(LAST_TEST_RESULT.ts).toLocaleTimeString('ru-RU')}):</b>
                <span>${e(LAST_TEST_RESULT.msg)}</span>
              </div>
              <button type="button" class="btn sm alt" id="adcab_close_test">Скрыть</button>
            </div>
          </div>
        ` : ''}

        <div class="panel">
          <h3 style="margin:0 0 10px">Выручка клубов по источникам (за всё время)</h3>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px">
            ${sponsorsBr.map((sp) => `
              <div style="border:1px solid var(--line);border-top:3px solid ${e(sp.accentColor)};border-radius:10px;padding:11px 13px;background:#fff;font-variant-numeric:tabular-nums">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:4px">
                  <b style="font-size:14px">${e(sp.name)}</b>
                  <code class="small">${e(sp.blockId)}</code>
                </div>
                <div style="font:700 18px Unbounded,sans-serif;color:#15803d;margin:4px 0">${fmtEuro(sp.eur)}</div>
                <div class="small muted">Одобрено: <b>${sp.approved}</b>${sp.declined ? ` · Отказ (5%): <b>${sp.declined}</b>` : ''}</div>
                <div class="small muted">Посл.: ${fmtRelTime(sp.lastAt)}</div>
              </div>
            `).join('')}
          </div>
        </div>

        ${topErrors.length ? `
          <div class="panel" style="border-left:4px solid #f59e0b;background:#fffbeb">
            <h3 style="margin:0 0 8px;color:#92400e">Частые причины отказов и ошибок SDK (текущая сессия сервера)</h3>
            <div style="display:flex;flex-wrap:wrap;gap:8px">
              ${topErrors.map((er) => `
                <span class="adcab-badge warn" style="white-space:normal;padding:5px 10px">
                  <b>${er.count}×</b> ${e(er.reason)}
                </span>
              `).join('')}
            </div>
          </div>
        ` : ''}

        ${(() => {
          const fly = cfg.flyero || {};
          const mg = cfg.mgram || {};
          const lnk = cfg.linkni || {};
          return `
            <div class="grid g2" style="margin-bottom:14px">
              <div class="panel" style="margin-bottom:0;border-top:3px solid ${fly.configured ? '#16a34a' : '#f59e0b'}">
                <div class="row sp" style="gap:8px;margin-bottom:6px">
                  <h3 style="margin:0">Flyer (при запуске · 1 подписка раз в ${Number.isFinite(Number(fly.intervalHours)) ? Number(fly.intervalHours) : 24}ч)</h3>
                  <span class="adcab-badge ${fly.configured ? 'ok' : 'warn'}">${fly.configured ? '✓ Ключ найден' : '✕ Ключ не задан'}</span>
                </div>
                <div class="small muted" style="line-height:1.45;margin-bottom:10px">
                  Ключ читается из файла <code>secrets</code> / <code>secrets.json</code> (переменная <code>flyeroApiKey</code>) в корне проекта.<br>
                  Webhook URL для Flyer (необязательно): <code style="user-select:all;word-break:break-all">${e(fly.webhookUrl || '/api/ads/flyero/webhook')}</code>
                </div>
                <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;text-align:center;background:var(--soft);padding:8px;border-radius:8px;margin-bottom:10px;font-variant-numeric:tabular-nums">
                  <div><div class="small muted">Показов</div><b>${fly.shown || 0}</b></div>
                  <div><div class="small muted">Пройдено</div><b>${fly.completed || 0}</b></div>
                  <div><div class="small muted">Активных проп.</div><b>${fly.passedUsersCount || 0}</b></div>
                </div>
                <div class="row" style="gap:8px;flex-wrap:wrap">
                  <button type="button" class="btn alt sm" id="adcab_test_flyero">▶ Проверить Flyer API</button>
                  <button type="button" class="btn alt sm" id="adcab_reset_flyero">🔄 Сбросить перерывы</button>
                  <button type="button" class="btn alt sm" id="adcab_copy_flyero_wh">📋 Копировать Webhook</button>
                </div>
              </div>

              <div class="panel" style="margin-bottom:0;border-top:3px solid ${mg.configured ? '#6d28d9' : '#f59e0b'}">
                <div class="row sp" style="gap:8px;margin-bottom:6px">
                  <h3 style="margin:0">⚡ MGRAM (отдельно от Adsgram · пауза 2с)</h3>
                  <span class="adcab-badge ${mg.configured ? 'ok' : 'warn'}">${mg.configured ? '✓ Токен найден' : '✕ Токен не задан'}</span>
                </div>
                <div class="small muted" style="line-height:1.45;margin-bottom:10px">
                  Токен читается из файла секретов (переменная <code>mgramApiKey</code>). Просмотры MGRAM считаются отдельно и не идут в счёт Adsgram.<br>
                  Webhook URL для MGRAM: <code style="user-select:all;word-break:break-all">${e(mg.webhookUrl || '/api/ads/mgram/webhook')}</code>
                </div>
                <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px;text-align:center;background:var(--soft);padding:8px;border-radius:8px;margin-bottom:10px;font-variant-numeric:tabular-nums">
                  <div><div class="small muted">Показов</div><b>${mg.shown || 0}</b></div>
                  <div><div class="small muted">Выполнено</div><b>${mg.completed || 0}</b></div>
                  <div><div class="small muted">Выплачено</div><b>${fmtEuro(mg.eur || 0)}</b></div>
                  <div><div class="small muted">Монеты</div><b>${mg.coins || 0}</b></div>
                </div>
                <div class="row" style="gap:8px;flex-wrap:wrap">
                  <button type="button" class="btn alt sm" id="adcab_test_mgram">▶ Проверить MGRAM API</button>
                  <button type="button" class="btn alt sm" id="adcab_copy_mgram_wh">📋 Копировать Webhook</button>
                </div>
              </div>
            </div>
            <div class="panel" style="margin-bottom:14px;border-top:3px solid #2563eb">
              <div class="row sp" style="gap:8px;margin-bottom:6px">
                <h3 style="margin:0">Linkni (Спонсоры и Прогнозы)</h3>
                <span class="adcab-badge ${lnk.enabled !== false ? 'info' : 'muted'}">sell_code: <code>${e(lnk.sellCode || '12t3d')}</code></span>
              </div>
              <div class="small muted" style="line-height:1.45;margin-bottom:8px">
                Webhook URL для настроек Linkni:<br>
                <code style="user-select:all;word-break:break-all">${e(lnk.webhookUrl || '/webhook')}</code>
              </div>
              <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:6px;text-align:center;background:var(--soft);padding:8px;border-radius:8px;margin-bottom:10px;font-variant-numeric:tabular-nums">
                <div><div class="small muted">Спонсоры Linkni</div><b>${lnk.sponsorCompleted || 0} (${fmtEuro(lnk.sponsorEur || 0)})</b></div>
                <div><div class="small muted">Прогнозы Linkni</div><b>${lnk.predictionsCompleted || 0} (${lnk.predictionsCoins || 0} мон.)</b></div>
              </div>
              <div class="row" style="gap:8px;flex-wrap:wrap">
                <button type="button" class="btn alt sm" id="adcab_test_linkni">▶ Проверить Linkni API</button>
                <button type="button" class="btn alt sm" id="adcab_copy_linkni_wh">📋 Копировать Webhook</button>
              </div>
            </div>
          `;
        })()}

        <div class="panel">
          <div class="row sp" style="margin-bottom:10px;flex-wrap:wrap;gap:8px">
            <div>
              <h3 style="margin:0 0 2px">Все рекламные блоки приложения (${blocksTable.length})</h3>
              <div class="small muted">Нажмите «▶ Тест» внутри Telegram Mini App для проверки выдачи рекламы конкретного блока без начисления баланса.</div>
            </div>
          </div>
          <div class="wrap">
            <table>
              <thead>
                <tr>
                  <th class="l">Блок и категория</th>
                  <th class="l">Block ID</th>
                  <th>Формат</th>
                  <th class="l">Награда / Лимит</th>
                  <th>Заверш. всего</th>
                  <th>Запуски / Ош.</th>
                  <th>Выдано</th>
                  <th>Посл.</th>
                  <th>Проверка</th>
                </tr>
              </thead>
              <tbody style="font-variant-numeric:tabular-nums">
                ${blocksTable.map((b) => {
                  const issued = b.eur > 0 ? fmtEuro(b.eur) : b.coins > 0 ? `${b.coins} мон.` : '—';
                  return `
                    <tr>
                      <td class="l" style="min-width:210px">
                        <div style="font-weight:700">${e(b.label)}</div>
                        <div class="small muted">${e(catLabelRu(b.category))} · key: <code>${e(b.key)}</code></div>
                      </td>
                      <td class="l">
                        <code style="font-weight:700">${e(b.blockId)}</code>
                        <div class="small">${b.configured ? '<span style="color:#15803d">✓ Активен</span>' : '<span style="color:#b91c1c">✕ Заглушка</span>'}</div>
                      </td>
                      <td>${formatBadgeHtml(b.sdkType)}</td>
                      <td class="l small">${e(b.rewardLabel)}<div class="muted">лимит: ${b.maxPerCycle > 0 ? `${b.maxPerCycle}/цикл` : 'безлимит'}</div></td>
                      <td><b>${b.completed}</b>${b.declinedCount ? `<div class="small muted">отказ: ${b.declinedCount}</div>` : ''}</td>
                      <td>
                        <div>${b.sessionStarted} / ${b.sessionCompleted}</div>
                        <div class="small ${(b.sessionErrors + b.sessionCancels) > 0 ? 'warn' : 'muted'}" style="padding:0;background:none;border:0">ош:${b.sessionErrors} · отм:${b.sessionCancels}</div>
                      </td>
                      <td><b>${issued}</b></td>
                      <td class="small muted">${fmtRelTime(b.lastAt)}</td>
                      <td>
                        <button type="button" class="btn alt sm" data-adcab-test="${e(b.key)}" data-adcab-lbl="${e(b.label)}">▶ Тест</button>
                      </td>
                    </tr>`;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;
    } else if (ADM_ADS_SUBTAB === 'clubs') {
      const q = ADM_ADS_CLUB_Q.trim().toLowerCase();
      const clubs: any[] = (dash.clubsTable || []).filter((c: any) => {
        if (ADM_ADS_CLUB_COMP !== 'all' && c.comp !== ADM_ADS_CLUB_COMP) return false;
        if (q && !String(c.name || '').toLowerCase().includes(q)) return false;
        return true;
      });
      bodyHtml = `
        <div class="panel">
          <div class="row sp" style="gap:10px;flex-wrap:wrap;margin-bottom:12px">
            <div class="row" style="gap:6px;flex-wrap:wrap">
              ${[['all', 'Все лиги'], ['rpl', 'РПЛ'], ['fnl', 'Первая лига'], ['fnl2', '2-я лига']].map(([cid, cname]) => `
                <button type="button" class="btn sm ${ADM_ADS_CLUB_COMP === cid ? '' : 'alt'}" data-adcab-ccomp="${cid}">${cname}</button>
              `).join('')}
            </div>
            <input id="adcab_club_q" value="${e(ADM_ADS_CLUB_Q)}" placeholder="Поиск клуба…" style="max-width:240px">
          </div>
          <div class="wrap">
            <table>
              <thead>
                <tr>
                  <th class="l">Клуб</th>
                  <th>Спонсоры (30)</th>
                  <th>РФС (€1000)</th>
                  <th>Товар.</th>
                  <th>За 24ч</th>
                  <th>Всего с рекл.</th>
                  <th class="l">Статус / Сброс</th>
                </tr>
              </thead>
              <tbody style="font-variant-numeric:tabular-nums">
                ${clubs.map((c) => {
                  const cdTxt = c.activeCooldownMs > 0 ? `КД ${fmtShortCooldown(c.activeCooldownMs)}` : '';
                  const resetTxt = c.cycleActive && c.remainingMs > 0 ? `Сброс ${fmtCountdown(c.remainingMs)}` : 'Цикл свободен';
                  const spViews = Number(c.sponsorViews ?? c.gazpromViews ?? 0);
                  const spDeclined = Number(c.sponsorDeclined ?? c.gazpromDeclined ?? 0);
                  return `
                    <tr>
                      <td class="l">
                        <div class="t-cell">
                          ${c.logo ? `<img class="t-logo" src="${e(c.logo)}" alt="">` : ''}
                          <div>
                            <b>${e(c.name)}</b>
                            <div class="small muted">${e(c.compName)} · Бюджет: ${fmtEuro(c.budget)}</div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <b>${spViews}/30</b>
                        <div class="small muted">Г:${c.gazpromViews || 0} · Т:${c.tbankViews || 0} · А:${c.aeroflotViews || 0}${spDeclined ? ` · отк:${spDeclined}` : ''}</div>
                      </td>
                      <td>
                        <div><b>${c.totalViewsCycle}/30</b></div>
                        <div class="small">${c.rfsClaimed ? `<span style="color:#15803d;font-weight:700">Бонус (${c.rfsExtraViews}/30)</span>` : c.rfsUnlocked ? '<span style="color:#0284c7">Открыт</span>' : '<span class="muted">закрыт</span>'}</div>
                      </td>
                      <td><b>${c.friendlyAdsTotal}</b></td>
                      <td><b>${fmtEuro(c.earnedEurCycle + c.rfsEarnedEurCycle)}</b></td>
                      <td><b style="color:#15803d">${fmtEuro(c.allTimeAdEur)}</b><div class="small muted">${c.allTimeAdTxCount} выпл.</div></td>
                      <td class="l small">
                        <div>${resetTxt}</div>
                        ${cdTxt ? `<div style="color:#b45309;font-weight:600">${cdTxt}</div>` : `<div class="muted">Посл.: ${fmtRelTime(c.lastAdAt)}</div>`}
                      </td>
                    </tr>`;
                }).join('') || '<tr><td colspan="7" class="empty">Клубы не найдены</td></tr>'}
              </tbody>
            </table>
          </div>
        </div>
      `;
    } else if (ADM_ADS_SUBTAB === 'wallets') {
      const q = ADM_ADS_WALLET_Q.trim().toLowerCase();
      const wallets: any[] = (dash.walletsTable || []).filter((w: any) => {
        if (!q) return true;
        return `${w.displayName} ${w.tgId} ${w.telegramUsername} ${w.teamName}`.toLowerCase().includes(q);
      });
      bodyHtml = `
        <div class="panel">
          <div class="row sp" style="gap:10px;flex-wrap:wrap;margin-bottom:12px">
            <div>
              <h3 style="margin:0 0 2px">Кошельки болельщиков и владельцев (Лига прогнозов)</h3>
              <div class="small muted">Показывается баланс монет, сколько получено всего и активность по рекламным блокам монет за текущие 24 часа.</div>
            </div>
            <input id="adcab_wallet_q" value="${e(ADM_ADS_WALLET_Q)}" placeholder="Поиск по имени, @username, TG ID…" style="max-width:260px">
          </div>
          <div class="wrap">
            <table>
              <thead>
                <tr>
                  <th class="l">Пользователь</th>
                  <th class="l">Telegram</th>
                  <th>Баланс</th>
                  <th>Всего заработано</th>
                  <th>За 24ч (+1 / +2 / +3)</th>
                  <th class="l">Последний просмотр</th>
                </tr>
              </thead>
              <tbody style="font-variant-numeric:tabular-nums">
                ${wallets.map((w) => `
                  <tr>
                    <td class="l">
                      <div class="t-cell">
                        ${w.photoUrl ? `<img src="${e(w.photoUrl)}" alt="" style="width:26px;height:26px;border-radius:50%;object-fit:cover">` : ''}
                        <div>
                          <b>${e(w.displayName)}</b>
                          <div class="small muted">${w.teamName ? `Клуб: ${e(w.teamName)}` : (w.profileKind === 'admin' ? 'Администратор' : 'Болельщик')}</div>
                        </div>
                      </div>
                    </td>
                    <td class="l small">
                      ${w.tgId ? `<code>${e(w.tgId)}</code>` : '<span class="muted">Браузер</span>'}
                      ${w.telegramUsername ? `<div>@${e(w.telegramUsername)}</div>` : ''}
                    </td>
                    <td><b style="color:#b45309">${fmtCoins(w.coins)} мон.</b></td>
                    <td><b>${fmtCoins(w.totalEarnedCoins)}</b> <span class="small muted">(~${fmtCoins(w.earnedAdEst)} с рекл.)</span></td>
                    <td><b>${w.cycleTotal}</b> <span class="small muted">(${w.cycleShort} / ${w.cycleBanner} / ${w.cycleLong})</span></td>
                    <td class="l small muted">${fmtRelTime(w.lastAdAt)}</td>
                  </tr>`).join('') || '<tr><td colspan="6" class="empty">Кошельки не найдены</td></tr>'}
              </tbody>
            </table>
          </div>
        </div>
      `;
    } else if (ADM_ADS_SUBTAB === 'logs') {
      const q = ADM_ADS_LOG_Q.trim().toLowerCase();
      const events: any[] = (dash.recentEvents || []).filter((ev: any) => {
        if (ADM_ADS_LOG_TYPE !== 'all' && ev.type !== ADM_ADS_LOG_TYPE) return false;
        if (q) {
          const hay = `${ev.actorLabel} ${ev.blockKey} ${ev.blockId} ${ev.tgId} ${ev.detail}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
      const activeSess: any[] = dash.activeSessions || [];
      const s2sList: any[] = dash.recentS2S || [];

      const evBadge = (tp: string) => {
        if (tp === 'credit') return '<span class="adcab-badge ok">💰 Начислено</span>';
        if (tp === 'complete') return '<span class="adcab-badge ok">✅ Досмотрено</span>';
        if (tp === 'start') return '<span class="adcab-badge info">▶ Запуск</span>';
        if (tp === 's2s') return '<span class="adcab-badge info">🔗 S2S Webhook</span>';
        if (tp === 'cancel') return '<span class="adcab-badge warn">⏭ Отмена/Пропуск</span>';
        return '<span class="adcab-badge err">❌ Ошибка</span>';
      };

      bodyHtml = `
        <div class="grid g2">
          <div class="panel" style="margin-bottom:0">
            <h3 style="margin:0 0 6px">Активные просмотры прямо сейчас (${activeSess.length})</h3>
            <div class="small muted" style="margin-bottom:10px">Сессии в окне последних 15 минут, ещё не использованные для действия.</div>
            ${activeSess.length ? `
              <div class="wrap">
                <table>
                  <thead><tr><th class="l">Кто</th><th class="l">Блок</th><th>Прошло</th><th>Статус</th></tr></thead>
                  <tbody style="font-variant-numeric:tabular-nums">
                    ${activeSess.map((s) => `
                      <tr>
                        <td class="l small"><b>${e(s.actorLabel)}</b>${s.tgId ? ` <span class="muted">#${e(s.tgId)}</span>` : ''}</td>
                        <td class="l small"><code>${e(s.blockId)}</code> <span class="muted">(${e(s.blockKey)})</span></td>
                        <td>${s.elapsedSec}с</td>
                        <td>${s.verified ? '<span class="adcab-badge ok">Подтверждена</span>' : s.s2sConfirmed ? '<span class="adcab-badge info">S2S есть</span>' : '<span class="adcab-badge muted">Смотрит</span>'}</td>
                      </tr>`).join('')}
                  </tbody>
                </table>
              </div>
            ` : '<div class="small muted">Сейчас нет активных рекламных сессий.</div>'}
          </div>

          <div class="panel" style="margin-bottom:0">
            <h3 style="margin:0 0 6px">S2S Reward URL и входящие отклики (${s2sList.length})</h3>
            <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;background:var(--soft);padding:8px 10px;border-radius:8px;border:1px solid var(--line);margin-bottom:10px">
              <code id="adcab_s2s_url" style="font-size:12px;word-break:break-all;flex:1">${e(cfg.sdkRewardUrl)}</code>
              <button type="button" class="btn sm alt" id="adcab_copy_s2s">📋 Копировать</button>
            </div>
            ${s2sList.length ? `
              <div class="wrap" style="max-height:220px;overflow-y:auto">
                <table>
                  <thead><tr><th class="l">Время</th><th class="l">TG ID</th><th class="l">Block ID</th><th>Статус</th></tr></thead>
                  <tbody style="font-variant-numeric:tabular-nums">
                    ${s2sList.slice(0, 25).map((r) => `
                      <tr>
                        <td class="l small">${new Date(r.receivedAt).toLocaleTimeString('ru-RU')}</td>
                        <td class="l"><code>${e(r.tgId)}</code></td>
                        <td class="l"><code>${e(r.blockId || '—')}</code></td>
                        <td>${r.used ? '<span class="adcab-badge ok">Засчитан</span>' : '<span class="adcab-badge info">В ожидании</span>'}</td>
                      </tr>`).join('')}
                  </tbody>
                </table>
              </div>
            ` : '<div class="small muted">S2S callback-запросы от Adsgram ещё не поступали в этой сессии сервера.</div>'}
          </div>
        </div>

        <div class="panel" style="margin-top:14px">
          <div class="row sp" style="gap:10px;flex-wrap:wrap;margin-bottom:12px">
            <div class="row" style="gap:6px;flex-wrap:wrap">
              ${[
                ['all', 'Все'],
                ['credit', 'Начисления'],
                ['complete', 'Досмотрено'],
                ['error', 'Ошибки / Нет рекламы'],
                ['cancel', 'Отмены / Пропуски'],
                ['s2s', 'S2S'],
                ['start', 'Запуски'],
              ].map(([tp, tl]) => `
                <button type="button" class="btn sm ${ADM_ADS_LOG_TYPE === tp ? '' : 'alt'}" data-adcab-logt="${tp}">${tl}</button>
              `).join('')}
            </div>
            <input id="adcab_log_q" value="${e(ADM_ADS_LOG_Q)}" placeholder="Фильтр: клуб, блок, ошибка, TG ID…" style="max-width:260px">
          </div>

          <div class="wrap">
            <table>
              <thead>
                <tr>
                  <th class="l">Время</th>
                  <th>Событие</th>
                  <th class="l">Кто / TG ID</th>
                  <th class="l">Блок (ID)</th>
                  <th class="l">Подробности и причина</th>
                </tr>
              </thead>
              <tbody style="font-variant-numeric:tabular-nums">
                ${events.map((ev) => `
                  <tr>
                    <td class="l small muted" style="white-space:nowrap">${new Date(ev.ts).toLocaleTimeString('ru-RU')}</td>
                    <td>${evBadge(ev.type)}</td>
                    <td class="l small"><b>${e(ev.actorLabel)}</b>${ev.tgId ? `<div class="muted">TG: ${e(ev.tgId)}</div>` : ''}</td>
                    <td class="l small"><code>${e(ev.blockId || '—')}</code><div class="muted">${e(ev.blockKey || '')}</div></td>
                    <td class="l small" style="white-space:normal;min-width:240px">
                      ${e(ev.detail)}
                      ${ev.durationMs ? ` <span class="muted">(${(ev.durationMs / 1000).toFixed(1)}с)</span>` : ''}
                    </td>
                  </tr>`).join('') || '<tr><td colspan="5" class="empty">Событий по выбранному фильтру пока нет.</td></tr>'}
              </tbody>
            </table>
          </div>
        </div>
      `;
    } else if (ADM_ADS_SUBTAB === 'settings') {
      const defs: any[] = cfg.defs || [];
      const blocksMap = cfg.blocks || {};
      const categories = ['sponsors', 'predictions', 'friendly', 'national', 'interview', 'transfers', 'morale', 'logistics', 'community', 'fan_awards'];

      bodyHtml = `
        <div class="panel">
          <h3 style="margin:0 0 6px">Управление Block ID и проверкой Adsgram</h3>
          <p class="small muted" style="margin:0 0 14px">
            Формат ID в Adsgram: число (<code>62768</code>) — длинная Reward-реклама; <code>int-...</code> — короткий Interstitial; <code>task-...</code> — карточка Task (не более 1 уникального Task-блока на приложение!).
          </p>

          ${categories.map((cat) => {
            const items = defs.filter((d) => d.category === cat);
            if (!items.length) return '';
            return `
              <div style="margin-bottom:16px">
                <div style="font-weight:700;font-size:13.5px;color:#0d2f21;margin-bottom:8px;padding-bottom:4px;border-bottom:1px solid var(--line)">${e(catLabelRu(cat))}</div>
                <div class="grid g2">
                  ${items.map((d) => {
                    const val = String(blocksMap[d.key] || d.defaultBlockId);
                    const ok = isRealConfiguredSdkBlockId(val);
                    return `
                      <label class="small" style="display:block">
                        <span style="display:flex;justify-content:space-between;gap:6px;align-items:center">
                          <span>${e(d.label)}</span>
                          <span style="font-weight:700;color:${ok ? '#15803d' : '#b91c1c'}">${ok ? '✓ Валидный ID' : '✕ Неверный формат'}</span>
                        </span>
                        <input id="adcab_blk_${e(d.key)}" value="${e(val)}" style="width:100%;margin-top:4px;font-family:monospace">
                      </label>`;
                  }).join('')}
                </div>
              </div>`;
          }).join('')}

          <div style="margin-top:12px;padding:12px 14px;background:var(--soft);border:1px solid var(--line);border-radius:10px">
            <div style="font-weight:700;font-size:13.5px;margin-bottom:6px">Серверная проверка Mini App SDK (S2S Reward URL)</div>
            <div class="small muted" style="line-height:1.5;margin-bottom:8px">
              Если включаете строгую проверку — обязательно пропишите этот Reward URL во всех Reward-блоках в кабинете Adsgram:<br>
              <code style="user-select:all;word-break:break-all">${e(cfg.sdkRewardUrl)}</code>
            </div>
            <label class="small" style="display:flex;align-items:center;gap:8px;cursor:pointer">
              <input type="checkbox" id="adcab_require_s2s" ${cfg.requireAdsgramS2S ? 'checked' : ''} style="width:auto">
              <span>Требовать строгое S2S-подтверждение от сервера Adsgram (Reward URL) для Reward/Task блоков</span>
            </label>
          </div>

          <div style="margin-top:12px;padding:12px 14px;background:var(--soft);border:1px solid var(--line);border-radius:10px">
            <div style="font-weight:700;font-size:13.5px;margin-bottom:6px">Flyer (1 подписка раз в ${Number.isFinite(Number(cfg.flyero?.intervalHours)) ? Number(cfg.flyero.intervalHours) : 24}ч), MGRAM (безлимит 2с) и Linkni</div>
            <div class="grid g2" style="margin-bottom:10px">
              <label class="small" style="display:block">
                <span>Linkni <code>sell_code</code> или ссылка <code>t.me/linknibot/app?startapp=x_...</code></span>
                <input id="adcab_linkni_sell" value="${e(cfg.linkni?.sellCode || '12t3d')}" style="width:100%;margin-top:4px;font-family:monospace">
              </label>
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
                <label class="small" style="display:block">
                  <span>Перерыв Flyer (ч.)</span>
                  <input type="number" min="0" max="168" step="0.5" id="adcab_flyero_hours" value="${Number(cfg.flyero?.intervalHours ?? 24)}" style="width:100%;margin-top:4px">
                </label>
                <label class="small" style="display:block">
                  <span>Подписок за 24ч</span>
                  <select id="adcab_flyero_limit" disabled style="width:100%;margin-top:4px">
                    <option value="1" selected>1 подписка (фикс.)</option>
                  </select>
                </label>
              </div>
            </div>
            <div class="grid g2" style="margin-bottom:10px">
              <div>
                <label class="small" style="display:block">
                  <span>API-ключ Flyer (<code>flyeroApiKey</code> в файле секретов)</span>
                  <input id="adcab_flyero_key" type="password" value="" autocomplete="off" placeholder="${cfg.flyero?.configured ? `${e(cfg.flyero?.keyMasked || '••••')} (задан, пусто — не менять)` : 'Вставьте ключ Flyer API'}" style="width:100%;margin-top:4px;font-family:monospace">
                </label>
                ${cfg.flyero?.configured ? `<label class="small" style="display:inline-flex;align-items:center;gap:6px;cursor:pointer;margin-top:4px"><input type="checkbox" id="adcab_flyero_clear_key" style="width:auto"><span>Очистить ключ Flyer</span></label>` : ''}
              </div>
              <div>
                <label class="small" style="display:block">
                  <span>Токен MGRAM (<code>mgramApiKey</code> в файле секретов)</span>
                  <input id="adcab_mgram_key" type="password" value="" autocomplete="off" placeholder="${cfg.mgram?.configured ? `${e(cfg.mgram?.keyMasked || '••••')} (задан, пусто — не менять)` : 'Вставьте токен MGRAM API'}" style="width:100%;margin-top:4px;font-family:monospace">
                </label>
                ${cfg.mgram?.configured ? `<label class="small" style="display:inline-flex;align-items:center;gap:6px;cursor:pointer;margin-top:4px"><input type="checkbox" id="adcab_mgram_clear_key" style="width:auto"><span>Очистить токен MGRAM</span></label>` : ''}
              </div>
            </div>
            <div class="small muted" style="line-height:1.5;margin-bottom:8px">
              <b>Webhook URL для Flyer:</b> <code style="user-select:all;word-break:break-all">${e(cfg.flyero?.webhookUrl || '/api/ads/flyero/webhook')}</code><br>
              <b>Webhook URL для MGRAM:</b> <code style="user-select:all;word-break:break-all">${e(cfg.mgram?.webhookUrl || '/api/ads/mgram/webhook')}</code><br>
              <b>Webhook URL для Linkni:</b> <code style="user-select:all;word-break:break-all">${e(cfg.linkni?.webhookUrl || '/webhook')}</code><br>
              <b>Ключ Flyer:</b> ${cfg.flyero?.configured ? '<span style="color:#15803d;font-weight:700">✓ Обнаружен (' + e(cfg.flyero?.keyMasked || 'задан') + ')</span>' : '<span style="color:#b45309;font-weight:700">✕ Не задан</span>'} ·
              <b>Токен MGRAM:</b> ${cfg.mgram?.configured ? '<span style="color:#15803d;font-weight:700">✓ Обнаружен (' + e(cfg.mgram?.keyMasked || 'задан') + ')</span>' : '<span style="color:#b45309;font-weight:700">✕ Не задан</span>'}
            </div>
            <div style="display:flex;flex-direction:column;gap:6px">
              <label class="small" style="display:flex;align-items:center;gap:8px;cursor:pointer">
                <input type="checkbox" id="adcab_flyero_enabled" ${cfg.flyero?.enabled !== false ? 'checked' : ''} style="width:auto">
                <span>Включить обязательную стартовую рекламу Flyer при запуске</span>
              </label>
              <label class="small" style="display:flex;align-items:center;gap:8px;cursor:pointer">
                <input type="checkbox" id="adcab_flyero_outside_tg" ${cfg.flyero?.requireOutsideTg ? 'checked' : ''} style="width:auto">
                <span>Требовать Flyer даже при открытии вне Telegram Mini App</span>
              </label>
              <label class="small" style="display:flex;align-items:center;gap:8px;cursor:pointer">
                <input type="checkbox" id="adcab_mgram_enabled" ${cfg.mgram?.enabled !== false ? 'checked' : ''} style="width:auto">
                <span>Включить рекламу ⚡ MGRAM рядом со всеми кнопками Adsgram (безлимит, пауза 2с)</span>
              </label>
              <label class="small" style="display:flex;align-items:center;gap:8px;cursor:pointer">
                <input type="checkbox" id="adcab_linkni_enabled" ${cfg.linkni?.enabled !== false ? 'checked' : ''} style="width:auto">
                <span>Включить партнёрскую рекламу Linkni в разделах «Спонсоры» и «Прогноз на тур»</span>
              </label>
            </div>
          </div>

          <div class="row sp" style="margin-top:14px;flex-wrap:wrap;gap:10px">
            <div class="row" style="gap:8px;flex-wrap:wrap">
              <button type="button" class="btn" id="adcab_save_cfg">💾 Сохранить настройки рекламы</button>
              <button type="button" class="btn alt sm" id="adcab_reset_blocks">🔄 Сбросить Block ID по умолчанию</button>
            </div>
            <button type="button" class="btn alt sm" id="adcab_award_pred">🏆 Выдать призы Топ-3 Лиги прогнозов за сезон</button>
          </div>
        </div>
      `;
    }

    ab.innerHTML = heroHtml + bodyHtml;

    // Wire actions
    const refreshBtn = document.getElementById('adcab_refresh');
    if (refreshBtn) refreshBtn.onclick = () => renderAdminAdsTab(ab, ov, _reloadAdmin);

    const clearBtn = document.getElementById('adcab_clear_logs');
    if (clearBtn) {
      clearBtn.onclick = async () => {
        if (!confirm('Очистить журнал рекламных событий и счётчики текущей сессии сервера? (Выплаты в базе не затронутся)')) return;
        await act(() => api('/admin/ads/clear-logs', {}), 'Журнал рекламы очищен');
        renderAdminAdsTab(ab, ov, _reloadAdmin);
      };
    }

    const closeTestBtn = document.getElementById('adcab_close_test');
    if (closeTestBtn) {
      closeTestBtn.onclick = () => {
        LAST_TEST_RESULT = null;
        paint();
      };
    }

    ab.querySelectorAll('[data-adcab-tab]').forEach((b) => {
      (b as HTMLButtonElement).onclick = () => {
        ADM_ADS_SUBTAB = (b as HTMLElement).dataset.adcabTab as any;
        paint();
      };
    });

    ab.querySelectorAll('[data-adcab-test]').forEach((b) => {
      (b as HTMLButtonElement).onclick = async () => {
        const btn = b as HTMLButtonElement;
        if (btn.disabled) return;
        btn.disabled = true;
        const bk = btn.dataset.adcabTest!;
        const lbl = btn.dataset.adcabLbl || bk;
        try {
          const adRes = await runAdsgramBlock(bk, `Тест блока: ${lbl}`, 'Проверка выдачи Adsgram без начисления наград', { isAdminTest: true });
          LAST_TEST_RESULT = adRes
            ? { blockKey: bk, ok: true, msg: 'Блок отработал успешно, получено подтверждение от сервера!', ts: Date.now() }
            : { blockKey: bk, ok: false, msg: 'Показ не завершён или реклама не выдана (см. детали в «Журнал и S2S»).', ts: Date.now() };
          renderAdminAdsTab(ab, ov, _reloadAdmin);
        } catch (err: any) {
          LAST_TEST_RESULT = { blockKey: bk, ok: false, msg: err?.message || 'Ошибка теста', ts: Date.now() };
          renderAdminAdsTab(ab, ov, _reloadAdmin);
        }
      };
    });

    ab.querySelectorAll('[data-adcab-ccomp]').forEach((b) => {
      (b as HTMLButtonElement).onclick = () => {
        ADM_ADS_CLUB_COMP = (b as HTMLElement).dataset.adcabCcomp || 'all';
        paint();
      };
    });

    const clubQ = document.getElementById('adcab_club_q') as HTMLInputElement | null;
    if (clubQ) {
      clubQ.oninput = () => {
        ADM_ADS_CLUB_Q = clubQ.value;
        const pos = clubQ.selectionStart ?? ADM_ADS_CLUB_Q.length;
        paint();
        const next = document.getElementById('adcab_club_q') as HTMLInputElement | null;
        if (next) {
          next.focus();
          try { next.setSelectionRange(pos, pos); } catch {}
        }
      };
    }

    const walletQ = document.getElementById('adcab_wallet_q') as HTMLInputElement | null;
    if (walletQ) {
      walletQ.oninput = () => {
        ADM_ADS_WALLET_Q = walletQ.value;
        const pos = walletQ.selectionStart ?? ADM_ADS_WALLET_Q.length;
        paint();
        const next = document.getElementById('adcab_wallet_q') as HTMLInputElement | null;
        if (next) {
          next.focus();
          try { next.setSelectionRange(pos, pos); } catch {}
        }
      };
    }

    ab.querySelectorAll('[data-adcab-logt]').forEach((b) => {
      (b as HTMLButtonElement).onclick = () => {
        ADM_ADS_LOG_TYPE = (b as HTMLElement).dataset.adcabLogt || 'all';
        paint();
      };
    });

    const logQ = document.getElementById('adcab_log_q') as HTMLInputElement | null;
    if (logQ) {
      logQ.oninput = () => {
        ADM_ADS_LOG_Q = logQ.value;
        const pos = logQ.selectionStart ?? ADM_ADS_LOG_Q.length;
        paint();
        const next = document.getElementById('adcab_log_q') as HTMLInputElement | null;
        if (next) {
          next.focus();
          try { next.setSelectionRange(pos, pos); } catch {}
        }
      };
    }

    const copyS2sBtn = document.getElementById('adcab_copy_s2s');
    if (copyS2sBtn) {
      copyS2sBtn.onclick = () => {
        const u = document.getElementById('adcab_s2s_url')?.textContent || cfg.sdkRewardUrl || '';
        navigator.clipboard?.writeText(u).then(() => toast('Reward URL скопирован')).catch(() => toast('Не удалось скопировать', true));
      };
    }

    const testFlyeroBtn = document.getElementById('adcab_test_flyero') as HTMLButtonElement | null;
    if (testFlyeroBtn) {
      testFlyeroBtn.onclick = async () => {
        testFlyeroBtn.disabled = true;
        try {
          const r = await api('/admin/ads/flyero/test', {
            tgInitData: window.Telegram?.WebApp?.initData || '',
            tgUser: window.Telegram?.WebApp?.initDataUnsafe?.user || null,
          });
          toast(r.message || 'Flyero API работает!');
        } catch (err: any) {
          toast(err?.message || 'Ошибка проверки Flyero API', true);
        } finally {
          if (document.body.contains(testFlyeroBtn)) testFlyeroBtn.disabled = false;
        }
      };
    }

    const resetFlyeroBtn = document.getElementById('adcab_reset_flyero') as HTMLButtonElement | null;
    if (resetFlyeroBtn) {
      resetFlyeroBtn.onclick = async () => {
        resetFlyeroBtn.disabled = true;
        try {
          const r = await api('/admin/ads/flyero/reset-passes', {});
          toast(r.message || 'Перерывы Flyer сброшены');
          renderAdminAdsTab(ab, ov, _reloadAdmin);
        } catch (err: any) {
          toast(err?.message || 'Ошибка сброса перерывов Flyer', true);
        } finally {
          if (document.body.contains(resetFlyeroBtn)) resetFlyeroBtn.disabled = false;
        }
      };
    }

    const copyFlyeroWhBtn = document.getElementById('adcab_copy_flyero_wh');
    if (copyFlyeroWhBtn) {
      copyFlyeroWhBtn.onclick = () => {
        const u = cfg.flyero?.webhookUrl || `${location.origin}/api/ads/flyero/webhook`;
        navigator.clipboard?.writeText(u).then(() => toast('Webhook URL Flyer скопирован')).catch(() => toast('Не удалось скопировать', true));
      };
    }

    const testMgramBtn = document.getElementById('adcab_test_mgram') as HTMLButtonElement | null;
    if (testMgramBtn) {
      testMgramBtn.onclick = async () => {
        testMgramBtn.disabled = true;
        try {
          const r = await api('/admin/ads/mgram/test', {});
          toast(r.message || 'MGRAM API подключён!');
        } catch (err: any) {
          toast(err?.message || 'Ошибка проверки MGRAM API', true);
        } finally {
          if (document.body.contains(testMgramBtn)) testMgramBtn.disabled = false;
        }
      };
    }

    const copyMgramWhBtn = document.getElementById('adcab_copy_mgram_wh');
    if (copyMgramWhBtn) {
      copyMgramWhBtn.onclick = () => {
        const u = cfg.mgram?.webhookUrl || `${location.origin}/api/ads/mgram/webhook`;
        navigator.clipboard?.writeText(u).then(() => toast('Webhook URL MGRAM скопирован')).catch(() => toast('Не удалось скопировать', true));
      };
    }

    const testLinkniBtn = document.getElementById('adcab_test_linkni') as HTMLButtonElement | null;
    if (testLinkniBtn) {
      testLinkniBtn.onclick = async () => {
        testLinkniBtn.disabled = true;
        try {
          const r = await api('/admin/ads/linkni/test', {});
          toast(r.message || 'Linkni API работает!');
        } catch (err: any) {
          toast(err?.message || 'Ошибка проверки Linkni API', true);
        } finally {
          if (document.body.contains(testLinkniBtn)) testLinkniBtn.disabled = false;
        }
      };
    }

    const copyLinkniWhBtn = document.getElementById('adcab_copy_linkni_wh');
    if (copyLinkniWhBtn) {
      copyLinkniWhBtn.onclick = () => {
        const u = cfg.linkni?.webhookUrl || `${location.origin}/webhook`;
        navigator.clipboard?.writeText(u).then(() => toast('Webhook URL Linkni скопирован')).catch(() => toast('Не удалось скопировать', true));
      };
    }

    const saveCfgBtn = document.getElementById('adcab_save_cfg');
    if (saveCfgBtn) {
      saveCfgBtn.onclick = async () => {
        const adsgramBlocks: Record<string, string> = {};
        for (const d of cfg.defs || []) {
          const inp = document.getElementById('ads_blk_' + d.key) as HTMLInputElement | null;
          const inp2 = document.getElementById('adcab_blk_' + d.key) as HTMLInputElement | null;
          const elInp = inp2 || inp;
          if (elInp && elInp.value.trim()) adsgramBlocks[d.key] = elInp.value.trim();
        }
        const requireAdsgramS2S = !!(document.getElementById('adcab_require_s2s') as HTMLInputElement | null)?.checked;
        const linkniSellCode = (document.getElementById('adcab_linkni_sell') as HTMLInputElement | null)?.value?.trim();
        const flyeroIntervalHours = Number((document.getElementById('adcab_flyero_hours') as HTMLInputElement | null)?.value ?? 24);
        const flyeroTasksLimit = Number((document.getElementById('adcab_flyero_limit') as HTMLSelectElement | null)?.value ?? 1);
        const flyeroEnabled = !!(document.getElementById('adcab_flyero_enabled') as HTMLInputElement | null)?.checked;
        const requireFlyeroOutsideTg = !!(document.getElementById('adcab_flyero_outside_tg') as HTMLInputElement | null)?.checked;
        const flyeroApiKey = (document.getElementById('adcab_flyero_key') as HTMLInputElement | null)?.value?.trim() || '';
        const clearFlyeroApiKey = !!(document.getElementById('adcab_flyero_clear_key') as HTMLInputElement | null)?.checked;
        const mgramEnabled = !!(document.getElementById('adcab_mgram_enabled') as HTMLInputElement | null)?.checked;
        const mgramApiKey = (document.getElementById('adcab_mgram_key') as HTMLInputElement | null)?.value?.trim() || '';
        const clearMgramApiKey = !!(document.getElementById('adcab_mgram_clear_key') as HTMLInputElement | null)?.checked;
        const linkniEnabled = !!(document.getElementById('adcab_linkni_enabled') as HTMLInputElement | null)?.checked;
        await act(
          () =>
            api('/admin/ads/settings', {
              adsgramBlocks,
              requireAdsgramS2S,
              ...(linkniSellCode ? { linkniSellCode } : {}),
              flyeroIntervalHours,
              flyeroTasksLimit,
              flyeroEnabled,
              requireFlyeroOutsideTg,
              ...(flyeroApiKey ? { flyeroApiKey } : {}),
              ...(clearFlyeroApiKey ? { clearFlyeroApiKey: true } : {}),
              mgramEnabled,
              ...(mgramApiKey ? { mgramApiKey } : {}),
              ...(clearMgramApiKey ? { clearMgramApiKey: true } : {}),
              linkniEnabled,
            }),
          'Настройки рекламы сохранены'
        );
        renderAdminAdsTab(ab, ov, _reloadAdmin);
      };
    }

    const resetBlocksBtn = document.getElementById('adcab_reset_blocks');
    if (resetBlocksBtn) {
      resetBlocksBtn.onclick = async () => {
        if (!confirm('Сбросить все Adsgram Block ID к значениям по умолчанию из server_ads_predictions.ts?')) return;
        await act(
          () => api('/admin/ads/settings', { resetAdsgramBlocks: true }),
          'Block ID сброшены к значениям по умолчанию'
        );
        renderAdminAdsTab(ab, ov, _reloadAdmin);
      };
    }

    const awardPredBtn = document.getElementById('adcab_award_pred');
    if (awardPredBtn) {
      awardPredBtn.onclick = async () => {
        await act(() => api('/admin/predictions/award-season', {}), 'Призы Лиги прогнозов выданы Топ-3');
      };
    }
  };

  paint();
}

// ─── Admin Tab: Ad Errors ("Ошибка рекламы") ──────────────────────────────────
let ADM_ADERR_CAT = 'all';
let ADM_ADERR_BLK = 'all';
let ADM_ADERR_Q = '';

function adErrCatBadgeCls(cat: string): string {
  switch (cat) {
    case 'no_click':
    case 'too_fast':
    case 's2s_fail':
    case 'sdk_blocked':
    case 'config_block':
      return 'err';
    case 'skip_cancel':
    case 'cooldown':
    case 'limit':
    case 'outside_telegram':
    case 'session_proof':
      return 'warn';
    case 'no_ad':
      return 'info';
    default:
      return 'muted';
  }
}

export async function renderAdminAdErrorsTab(ab: HTMLElement, _ov: any, reloadAdmin: () => void) {
  ensureExtStyles();
  const { api, act, e } = B();

  ab.innerHTML = '<div class="panel">Загрузка журнала ошибок рекламы…</div>';

  let data: any;
  try {
    data = await api('/admin/ads/errors');
  } catch (err: any) {
    ab.innerHTML = `<div class="panel warn">Не удалось загрузить журнал ошибок рекламы: ${e(err?.message || 'Ошибка сервера')}</div>`;
    return;
  }

  const paint = () => {
    const allErrors: any[] = Array.isArray(data.errors) ? data.errors : [];
    const categoryCounts: Record<string, number> = data.categoryCounts || {};
    const categoryLabels: Record<string, string> = data.categoryLabels || {};
    const topMistakes: any[] = Array.isArray(data.topMistakes) ? data.topMistakes : [];
    const blocks: any[] = Array.isArray(data.blocks) ? data.blocks : [];

    const orderedCats = [
      'skip_cancel',
      'no_click',
      'too_fast',
      'cooldown',
      'limit',
      'outside_telegram',
      's2s_fail',
      'no_ad',
      'sdk_blocked',
      'session_proof',
      'config_block',
      'other',
    ].filter((c) => Number(categoryCounts[c] || 0) > 0 || ADM_ADERR_CAT === c);

    const q = ADM_ADERR_Q.trim().toLowerCase();
    const filtered = allErrors.filter((item) => {
      if (ADM_ADERR_CAT !== 'all' && item.category !== ADM_ADERR_CAT) return false;
      if (ADM_ADERR_BLK !== 'all' && item.blockKey !== ADM_ADERR_BLK) return false;
      if (!q) return true;
      const hay = [
        item.actorLabel,
        item.teamName,
        item.tgId,
        item.tgUsername ? '@' + item.tgUsername : '',
        item.blockLabel,
        item.blockId,
        item.blockKey,
        item.categoryLabel,
        item.userMistake,
        item.howToFix,
        item.detail,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });

    const catButtonsHtml = [
      `<button type="button" data-aderr-cat="all" class="${ADM_ADERR_CAT === 'all' ? 'on' : ''}">Все ошибки (${allErrors.length})</button>`,
      ...orderedCats.map(
        (cat) =>
          `<button type="button" data-aderr-cat="${e(cat)}" class="${ADM_ADERR_CAT === cat ? 'on' : ''}">${e(
            categoryLabels[cat] || cat
          )} (${Number(categoryCounts[cat] || 0)})</button>`
      ),
    ].join('');

    const topHtml = topMistakes.length
      ? `<div class="aderr-topgrid">
          ${topMistakes
            .slice(0, 4)
            .map(
              (m) => `
              <div class="aderr-topcard" data-aderr-top="${e(m.category)}">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
                  <span class="adcab-badge err">${e(m.category)}</span>
                  <b style="font-size:15px;color:#991b1b">${Number(m.count || 0)}×</b>
                </div>
                <div class="small" style="margin-top:6px;color:#1e293b;font-weight:600;line-height:1.35">${e(m.label)}</div>
              </div>`
            )
            .join('')}
        </div>`
      : '';

    const rowsHtml = filtered.length
      ? filtered
          .map((item) => {
            const dt = new Date(item.ts || Date.now());
            const timeStr = dt.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
            const dateStr = dt.toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit' });
            const secStr =
              item.durationMs !== undefined && item.durationMs !== null
                ? `${(Number(item.durationMs) / 1000).toFixed(1)} сек`
                : '';
            const clickStr = item.requiresClick
              ? item.clicked
                ? ' · Клик: да'
                : ' · Клик: НЕТ'
              : '';
            const badgeCls = adErrCatBadgeCls(item.category);

            return `
              <tr>
                <td style="white-space:nowrap;vertical-align:top">
                  <div style="font-weight:700">${e(timeStr)}</div>
                  <div class="small muted">${e(dateStr)} · ${e(fmtRelTime(item.ts))}</div>
                </td>
                <td style="vertical-align:top;min-width:170px">
                  <div style="font-weight:700;color:#0f172a">${e(item.actorLabel || 'Пользователь')}</div>
                  ${item.teamName ? `<div class="small" style="color:#166534;font-weight:600">Клуб: ${e(item.teamName)}</div>` : ''}
                  <div class="small muted">
                    ${item.tgId ? `TG ID: <code>${e(item.tgId)}</code>` : 'Браузер (без TG ID)'}
                    ${item.tgUsername ? ` · @${e(item.tgUsername)}` : ''}
                  </div>
                </td>
                <td style="vertical-align:top;min-width:190px">
                  <div style="font-weight:600">${e(item.blockLabel || item.blockKey || '—')}</div>
                  <div class="small muted" style="margin-top:2px">
                    ID: <code>${e(item.blockId || '—')}</code>
                    ${item.blockKey ? ` · <code>${e(item.blockKey)}</code>` : ''}
                  </div>
                  <div style="margin-top:4px"><span class="adcab-badge muted">${e(item.stageLabel || item.stage)}</span></div>
                </td>
                <td style="vertical-align:top;min-width:320px">
                  <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                    <span class="adcab-badge ${badgeCls}">${e(item.categoryLabel || item.category)}</span>
                    ${secStr ? `<span class="small muted">Длительность: <b>${e(secStr)}</b>${e(clickStr)}</span>` : ''}
                  </div>
                  <div class="aderr-mistake">${e(item.userMistake)}</div>
                  ${item.howToFix ? `<div class="aderr-fix"><b>Что нужно:</b> ${e(item.howToFix)}</div>` : ''}
                  ${item.detail && item.detail !== item.userMistake ? `<div class="aderr-tech">Техническая причина: ${e(item.detail)}</div>` : ''}
                </td>
              </tr>`;
          })
          .join('')
      : `<tr><td colspan="4" class="small muted" style="text-align:center;padding:24px">
          ${
            allErrors.length
              ? 'По выбранным фильтрам ошибочных запросов не найдено.'
              : 'Ошибочных запросов пока нет — все недавние показы рекламы прошли без отказов.'
          }
        </td></tr>`;

    ab.innerHTML = `
      <div class="aderr-hero">
        <div>
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:4px">
            <h2>Ошибка рекламы</h2>
            <span class="adcab-badge err">Ошибок: ${Number(data.totalErrors || 0)}</span>
          </div>
          <div class="aderr-hero-sub">
            Показываются только ошибочные запросы, при которых награда за рекламу не была зачислена: что именно пользователь сделал не так (пропустил, не кликнул, не выдержал перерыв, открыл вне Telegram, включил AdBlock) или почему сервер отклонил показ.
          </div>
        </div>
        <div class="row" style="gap:8px;flex-wrap:wrap">
          <button type="button" class="btn sm" id="aderr_refresh" style="background:#f0c419;color:#0d2f21;font-weight:700">🔄 Обновить</button>
          <button type="button" class="btn sm alt" id="aderr_clear">🧹 Очистить ошибки</button>
        </div>
      </div>

      ${topHtml}

      <div class="adcab-subtabs">${catButtonsHtml}</div>

      <div class="panel">
        <div class="row sp" style="gap:10px;flex-wrap:wrap;margin-bottom:12px">
          <div class="row" style="gap:8px;flex-wrap:wrap;flex:1">
            <select id="aderr_blk" style="min-width:240px;max-width:340px">
              <option value="all">Все рекламные блоки</option>
              ${blocks
                .map(
                  (b) =>
                    `<option value="${e(b.key)}" ${ADM_ADERR_BLK === b.key ? 'selected' : ''}>${e(b.label)} (${e(b.blockId)})</option>`
                )
                .join('')}
            </select>
            <input type="text" id="aderr_q" value="${e(ADM_ADERR_Q)}" placeholder="Поиск: имя, @username, TG ID, клуб, Block ID, причина…" style="min-width:260px;flex:1" />
          </div>
          <div class="small muted">Показано: <b>${filtered.length}</b> из <b>${allErrors.length}</b></div>
        </div>

        <div style="overflow-x:auto">
          <table class="tbl" style="width:100%">
            <thead>
              <tr>
                <th>Время</th>
                <th>Пользователь / Клуб</th>
                <th>Блок и этап</th>
                <th>Что сделал не так и почему не зачислилось</th>
              </tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        </div>
      </div>
    `;

    const refreshBtn = document.getElementById('aderr_refresh');
    if (refreshBtn) {
      refreshBtn.onclick = () => renderAdminAdErrorsTab(ab, _ov, reloadAdmin);
    }

    const clearBtn = document.getElementById('aderr_clear');
    if (clearBtn) {
      clearBtn.onclick = async () => {
        await act(() => api('/admin/ads/errors/clear', {}), 'Журнал ошибок рекламы очищен');
        ADM_ADERR_CAT = 'all';
        ADM_ADERR_BLK = 'all';
        ADM_ADERR_Q = '';
        reloadAdmin();
      };
    }

    ab.querySelectorAll('[data-aderr-cat]').forEach((btn) => {
      (btn as HTMLButtonElement).onclick = () => {
        ADM_ADERR_CAT = (btn as HTMLElement).dataset.aderrCat || 'all';
        paint();
      };
    });

    ab.querySelectorAll('[data-aderr-top]').forEach((card) => {
      (card as HTMLElement).onclick = () => {
        const label = (card as HTMLElement).dataset.aderrTop || '';
        const matchedCat = Object.keys(categoryLabels).find((k) => categoryLabels[k] === label);
        if (matchedCat) {
          ADM_ADERR_CAT = ADM_ADERR_CAT === matchedCat ? 'all' : matchedCat;
          paint();
        }
      };
    });

    const blkSel = document.getElementById('aderr_blk') as HTMLSelectElement | null;
    if (blkSel) {
      blkSel.onchange = () => {
        ADM_ADERR_BLK = blkSel.value || 'all';
        paint();
      };
    }

    const qInp = document.getElementById('aderr_q') as HTMLInputElement | null;
    if (qInp) {
      qInp.oninput = () => {
        ADM_ADERR_Q = qInp.value || '';
        const pos = qInp.selectionStart ?? ADM_ADERR_Q.length;
        paint();
        const nextInp = document.getElementById('aderr_q') as HTMLInputElement | null;
        if (nextInp) {
          nextInp.focus();
          try {
            nextInp.setSelectionRange(pos, pos);
          } catch {}
        }
      };
    }
  };

  paint();
}

