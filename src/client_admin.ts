// Admin panel page (pgAdmin) orchestrator
import { createAdminModals } from './admin/admin_shared.ts';
import { renderAdminMatchesDrawTab } from './admin/tab_matches_draw.ts';
import { renderAdminClubsCommunityTab } from './admin/tab_clubs_community.ts';
import { renderAdminSquadsOfficialsTab } from './admin/tab_squads_officials.ts';
import { renderAdminTransfersBudgetTab } from './admin/tab_transfers_budget.ts';
import { renderAdminAiSystemSettingsTab } from './admin/tab_ai_system_settings.ts';

export function registerClientAdmin(__cliCtx: any) {
  Object.defineProperties(__cliCtx, {
    pgAdmin: { enumerable: true, configurable: true, get: () => pgAdmin },
  });

  async function pgAdmin(app: any) {
    if (__cliCtx.S.me?.role !== 'admin') return (location.hash = '#/login');
    const rSeq = __cliCtx.ROUTE_SEQ;
    const renderSeq = ++__cliCtx.ADMIN_RENDER_SEQ;
    const ov = await __cliCtx.api('/admin/overview');
    if (rSeq !== __cliCtx.ROUTE_SEQ || renderSeq !== __cliCtx.ADMIN_RENDER_SEQ || !app.isConnected) return;
    const T = ov.teams;
    if (__cliCtx.S.st && Array.isArray(T)) __cliCtx.S.st.teams = T;
    const tabs = [
      ['matches', `Матчи${ov.pendingSeasonTicketsCount ? ' (🎫 ' + ov.pendingSeasonTicketsCount + ')' : ''}`],
      ['tournaments', 'Турниры'],
      ['draw', '🎲 Жеребьёвка'],
      ['friendly', `Товарищеские${ov.pendingFriendlyCount ? ' (' + ov.pendingFriendlyCount + ')' : ''}`],
      ['internal', 'Внутренний турнир'],
      ['derbies', 'Дерби'],
      ['clubs', 'Клубы и логотипы'],
      ['players', `Игроки${ov.pendingSquadEditRequestsCount ? ' (' + ov.pendingSquadEditRequestsCount + ')' : ''}`],
      ['coaches', `Тренеры и штаб${ov.pendingCoachRequestsCount ? ' (' + ov.pendingCoachRequestsCount + ')' : ''}`],
      ['stadiums', `🏟️ Стадионы${ov.pendingSeasonTicketsCount ? ' (🎫 ' + ov.pendingSeasonTicketsCount + ')' : ''}`],
      ['referees', 'Судьи'],
      ['commentators', '🎙️ Комментаторы'],
      ['transfers', `Трансферы${ov.transfers.length ? ' (' + ov.transfers.length + ')' : ''}`],
      ['budget', 'Бюджет'],
      ['board_goals', '💼 Цели совета'],
      ['fan_awards', '🏅 Симпатии'],
      ['fines', '⚖️ КДК и Фэйр-плэй'],
      ['platform_stats', '📈 Статистика'],
      ['participants', '👥 Участники'],
      ['users_rating', '🏆 Рейтинг активности'],
      ['bot_msg', '✉️ Рассылка в бот'],
      ['channels', '📡 Каналы'],
      ['tv', '📺 ТВ'],
      ['ads', '📢 Реклама'],
      ['ad_errors', `🚫 Ошибка рекламы${ov.adErrorsCount ? ' (' + ov.adErrorsCount + ')' : ''}`],
      ['ai', '🧠 ИИ'],
      ['aiq', '🤖 Очередь ИИ'],
      ['aihistory', '📜 История ИИ'],
      [
        'stability',
        `🛡️ Стабильность${ov.stabilityOpenIncidentsCount ? ' (' + (ov.stabilityCriticalCount ? '🚨 ' : '') + ov.stabilityOpenIncidentsCount + ')' : ''}`,
      ],
      ['diagnostics', '🧪 Автотесты'],
      ['settings', 'Настройки'],
    ];
    app.innerHTML = `<h1>Админка</h1><div class="tabs">${tabs.map(([k, t]: any) => `<button data-a="${k}" class="${k === __cliCtx.AT ? 'on' : ''}">${t}</button>`).join('')}</div><div id="ab"></div>`;
    app.querySelectorAll('[data-a]').forEach((b: any) => (b.onclick = () => { __cliCtx.AT = b.dataset.a; pgAdmin(app); }));
    const ab = __cliCtx.$('#ab');
    const re = () => pgAdmin(app);
    if (!ab) return;
    const isAlive = () => rSeq === __cliCtx.ROUTE_SEQ && renderSeq === __cliCtx.ADMIN_RENDER_SEQ && ab.isConnected;

    const { openQuickBotMsgModal, openRemoveClubUserModal } = createAdminModals(__cliCtx, re);

    if (!ov.keys.gemini && !ov.keys.mistral && !ov.keys.openrouter) {
      ab.insertAdjacentHTML(
        'beforebegin',
        '<div class="warn" style="margin-bottom:12px">Ключей нейросети нет: генерация матчей и карточек игроков недоступна (сервер вернёт ошибку до добавления ключа). Добавьте ключ во вкладке «Настройки».</div>'
      );
    }

    const rt = {
      __cliCtx,
      ov,
      T,
      ab,
      re,
      renderSeq,
      isAlive,
      openQuickBotMsgModal,
      openRemoveClubUserModal,
    };

    if (['matches', 'draw', 'internal', 'derbies', 'tournaments', 'friendly'].includes(__cliCtx.AT)) {
      await renderAdminMatchesDrawTab(rt);
    } else if (['clubs', 'platform_stats', 'participants', 'users_rating', 'bot_msg', 'stadiums', 'channels', 'tv'].includes(__cliCtx.AT)) {
      await renderAdminClubsCommunityTab(rt);
    } else if (['players', 'referees', 'commentators', 'coaches'].includes(__cliCtx.AT)) {
      await renderAdminSquadsOfficialsTab(rt);
    } else if (['transfers', 'budget'].includes(__cliCtx.AT)) {
      await renderAdminTransfersBudgetTab(rt);
    } else {
      await renderAdminAiSystemSettingsTab(rt);
    }
  }
}
