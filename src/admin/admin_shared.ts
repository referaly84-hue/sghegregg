export interface AdminTabRuntime {
  __cliCtx: any;
  ov: any;
  T: any[];
  ab: any;
  re: () => void;
  renderSeq: number;
  isAlive: () => boolean;
  openQuickBotMsgModal: (target: any) => void;
  openRemoveClubUserModal: (target: any, onRemoved: any) => void;
}

export function createAdminModals(__cliCtx: any, re: () => void) {
  const openQuickBotMsgModal = (target: any) => {
    const tgId = String(target?.tgId || '').trim();
    if (!tgId) return __cliCtx.toast('У этого участника не привязан Telegram ID', true);
    const titleLabel = target.teamName ? `${target.teamName}${target.label ? ` · ${target.label}` : ''}` : (target.label || `ID ${tgId}`);
    __cliCtx.modal(`
      <div style="max-width:520px;padding:4px">
        <div class="row sp" style="margin-bottom:10px;gap:8px;align-items:flex-start">
          <div>
            <h3 style="margin:0;font-size:17px">✉️ Сообщение в Telegram-бот</h3>
            <div class="small muted" style="margin-top:3px">
              Получатель: <b>${__cliCtx.e(titleLabel)}</b>
              ${target.username ? ` · <span>@${__cliCtx.e(target.username)}</span>` : ''}
              · <code>ID ${__cliCtx.e(tgId)}</code>
            </div>
          </div>
          <button type="button" class="btn alt sm" id="qbm_close_x">✕</button>
        </div>
        <div class="row" style="gap:8px;margin-bottom:8px;flex-wrap:wrap;align-items:center">
          <label class="small" style="display:inline-flex;align-items:center;gap:5px;cursor:pointer;margin:0">
            <input type="radio" name="qbm_parse" value="HTML" checked style="width:auto"> HTML (&lt;b&gt;, &lt;i&gt;, &lt;code&gt;)
          </label>
          <label class="small" style="display:inline-flex;align-items:center;gap:5px;cursor:pointer;margin:0">
            <input type="radio" name="qbm_parse" value="plain" style="width:auto"> Обычный текст
          </label>
        </div>
        <textarea id="qbm_text" rows="6" maxlength="8000" placeholder="Введите текст сообщения для отправки пользователю в личку от имени бота..." style="width:100%;font-size:14px;line-height:1.45"></textarea>
        <div id="qbm_err" class="small" style="color:#b91c1c;margin-top:6px;display:none"></div>
        <div class="row sp" style="margin-top:12px;gap:8px;flex-wrap:wrap">
          <span class="small muted" id="qbm_cnt">0 / 8000</span>
          <div class="row" style="gap:8px">
            <button type="button" class="btn alt" id="qbm_cancel">Отмена</button>
            <button type="button" class="btn" id="qbm_send" style="background:#0284c7;color:#fff;font-weight:700">📨 Отправить в бот</button>
          </div>
        </div>
      </div>
    `, (mEl: any) => {
      const ta = mEl.querySelector('#qbm_text');
      const cnt = mEl.querySelector('#qbm_cnt');
      const errEl = mEl.querySelector('#qbm_err');
      const closeBtn = () => mEl.remove();
      mEl.querySelector('#qbm_close_x').onclick = closeBtn;
      mEl.querySelector('#qbm_cancel').onclick = closeBtn;
      if (ta) {
        ta.oninput = () => { if (cnt) cnt.textContent = `${ta.value.length} / 8000`; };
        setTimeout(() => ta.focus(), 40);
      }
      mEl.querySelector('#qbm_send').onclick = async (ev: any) => {
        const btn = ev.currentTarget;
        const text = String(ta?.value || '').trim();
        if (!text) {
          if (errEl) { errEl.textContent = 'Введите текст сообщения'; errEl.style.display = 'block'; }
          return;
        }
        const parseMode = mEl.querySelector('input[name="qbm_parse"]:checked')?.value === 'plain' ? 'plain' : 'HTML';
        if (errEl) errEl.style.display = 'none';
        btn.disabled = true;
        const prevTxt = btn.textContent;
        btn.textContent = 'Отправка...';
        try {
          const res = await __cliCtx.api('/admin/telegram/send-direct', {
            mode: 'selected',
            recipientIds: [tgId],
            text,
            parseMode
          });
          if (res.sentCount > 0) {
            __cliCtx.toast(`Сообщение доставлено: ${titleLabel}`);
            mEl.remove();
          } else {
            const reason = res.results?.[0]?.error || 'Не удалось доставить сообщение';
            if (errEl) { errEl.textContent = reason; errEl.style.display = 'block'; }
            btn.disabled = false;
            btn.textContent = prevTxt;
          }
        } catch (err: any) {
          if (errEl) { errEl.textContent = err.message || 'Ошибка отправки'; errEl.style.display = 'block'; }
          btn.disabled = false;
          btn.textContent = prevTxt;
        }
      };
    });
  };

  const openRemoveClubUserModal = (target: any, onRemoved: any) => {
    const teamId = String(target?.teamId || '').trim();
    const teamName = String(target?.teamName || 'Клуб').trim();
    if (!teamId) return;
    const ownerLabel = String(target?.ownerName || target?.displayName || '').trim();
    const tgUser = String(target?.telegramUsername || '').replace(/^@/, '').trim();
    const lastSeenLabel = target?.lastSeenText || 'неизвестно';
    __cliCtx.modal(`
      <div style="max-width:520px;padding:4px">
        <div class="row sp" style="margin-bottom:10px;gap:8px;align-items:flex-start">
          <div>
            <h3 style="margin:0;font-size:17px;color:#991b1b">🚫 Убрать пользователя из клуба</h3>
            <div class="small muted" style="margin-top:4px">
              Клуб: <b>${__cliCtx.e(teamName)}</b>
              ${ownerLabel ? ` · Пользователь: <b>${__cliCtx.e(ownerLabel)}</b>` : ''}
              ${tgUser ? ` (<span>@${__cliCtx.e(tgUser)}</span>)` : ''}
            </div>
            ${target?.lastSeenText ? `<div class="small muted" style="margin-top:2px">Последняя активность: <b>${__cliCtx.e(lastSeenLabel)}</b></div>` : ''}
          </div>
          <button type="button" class="btn alt sm" id="rcu_close_x">✕</button>
        </div>

        <div style="background:#fef2f2;border:1px solid #fecaca;border-radius:8px;padding:10px 12px;margin-bottom:12px;font-size:13px;color:#7f1d1d;line-height:1.45">
          Будут выполнены следующие действия:
          <ul style="margin:6px 0 0 18px;padding:0">
            <li>Все активные сессии владельца в клубе будут немедленно завершены</li>
            <li>Привязка Telegram и профиль владельца клуба будут откреплены</li>
            <li>Клуб перейдёт под управление ИИ (без технических поражений за неявку)</li>
          </ul>
        </div>

        <label style="display:block;font-size:13px;font-weight:600;margin-bottom:4px">Причина открепления (для журнала админки)</label>
        <input id="rcu_reason" type="text" maxlength="120" value="Неактивность пользователя" placeholder="Например: Неактивен более 5 дней" style="width:100%;margin-bottom:10px">

        <label class="small" style="display:flex;align-items:center;gap:8px;cursor:pointer;margin-bottom:8px">
          <input type="checkbox" id="rcu_rotate_code" checked style="width:auto">
          <span><b>🔄 Сменить код входа клуба</b> (рекомендуется — старый код перестанет работать)</span>
        </label>
        <label class="small" style="display:flex;align-items:center;gap:8px;cursor:pointer;margin-bottom:12px">
          <input type="checkbox" id="rcu_family" style="width:auto">
          <span>Также открепить пользователя от связанных команд (дубль / молодёжка)</span>
        </label>

        <div id="rcu_err" class="small" style="color:#b91c1c;margin-bottom:8px;display:none"></div>
        <div class="row sp" style="gap:8px;justify-content:flex-end">
          <button type="button" class="btn alt" id="rcu_cancel">Отмена</button>
          <button type="button" class="btn red" id="rcu_confirm" style="font-weight:700">🚫 Удалить из клуба</button>
        </div>
      </div>
    `, (mEl: any) => {
      const closeM = () => mEl.remove();
      mEl.querySelector('#rcu_close_x').onclick = closeM;
      mEl.querySelector('#rcu_cancel').onclick = closeM;
      mEl.querySelector('#rcu_confirm').onclick = async (ev: any) => {
        const btn = ev.currentTarget;
        const errEl = mEl.querySelector('#rcu_err');
        const reason = String(mEl.querySelector('#rcu_reason')?.value || '').trim() || 'Неактивность пользователя';
        const rotateCode = !!mEl.querySelector('#rcu_rotate_code')?.checked;
        const propagateFamily = !!mEl.querySelector('#rcu_family')?.checked;
        if (errEl) errEl.style.display = 'none';
        btn.disabled = true;
        const prev = btn.textContent;
        btn.textContent = 'Удаление...';
        try {
          const res = await __cliCtx.api('/admin/club/remove-user', {
            teamId,
            reason,
            rotateCode,
            propagateFamily
          });
          mEl.remove();
          __cliCtx.toast(
            res?.rotatedCode && res?.newCode
              ? `Пользователь убран из «${teamName}». Новый код клуба: ${res.newCode}`
              : `Пользователь убран из «${teamName}», клуб переведён на ИИ`
          );
          if (typeof onRemoved === 'function') onRemoved(res);
          else re();
        } catch (err: any) {
          if (errEl) {
            errEl.textContent = err?.message || 'Не удалось убрать пользователя из клуба';
            errEl.style.display = 'block';
          }
          btn.disabled = false;
          btn.textContent = prev;
        }
      };
    });
  };

  return { openQuickBotMsgModal, openRemoveClubUserModal };
}
