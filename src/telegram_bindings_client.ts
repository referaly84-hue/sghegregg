/* Инспектор привязок Telegram-бота, отвязка сторонних сервисов и редактор команд */

export interface MountTelegramBindingsOptions {
  container: HTMLElement;
  api: (path: string, body?: any) => Promise<any>;
  toast: (msg: string, isErr?: boolean) => void;
  esc: (v: any) => string;
  getCustomToken?: () => string;
  defaultScope?: "personal_bot" | "global";
  compact?: boolean;
  stateKey?: string;
  onChanged?: (inspection: any) => void;
}

interface BotCommandDraft {
  command: string;
  description: string;
  mode: "dynamic" | "custom_text";
  handlerKey?: string;
  replyText: string;
  enabled: boolean;
  showInMenu: boolean;
  attachWebAppButton: boolean;
  isBuiltin?: boolean;
}

const HANDLER_LABELS: Record<string, string> = {
  start: "Приветствие + клуб игрока + список команд",
  matches: "Матчи на сегодня и ближайшие игры (live/расписание)",
  table_rpl: "Актуальная турнирная таблица РПЛ",
  table_fnl: "Актуальная турнирная таблица ФНЛ",
  my_club: "Клуб пользователя, бюджет и следующий матч",
  help: "Автоматический список включённых команд",
};

const SCOPE_STATE = new Map<string | HTMLElement, {
  loading: boolean;
  acting: boolean;
  error: string;
  data: any | null;
  lastActions: string[];
  tokenScope: "personal_bot" | "global";
  manualToken: string;
  cmdsLoaded: boolean;
  cmdsLoading: boolean;
  cmdsSaving: boolean;
  cmdsError: string;
  commands: BotCommandDraft[];
  unknownCommandReply: string;
  hasWebAppUrl: boolean;
  webAppUrl: string;
  newCmdName: string;
  newCmdDesc: string;
  newCmdReply: string;
  showCommandsEditor: boolean;
}>();

export function mountTelegramBindingsWidget(opts: MountTelegramBindingsOptions) {
  const { container, api, toast, esc, getCustomToken, defaultScope = "personal_bot", compact = false, stateKey, onChanged } = opts;

  const mapKey: string | HTMLElement = stateKey || container;
  let st = SCOPE_STATE.get(mapKey);
  if (!st) {
    st = {
      loading: false,
      acting: false,
      error: "",
      data: null,
      lastActions: [],
      tokenScope: defaultScope,
      manualToken: "",
      cmdsLoaded: false,
      cmdsLoading: false,
      cmdsSaving: false,
      cmdsError: "",
      commands: [],
      unknownCommandReply: "",
      hasWebAppUrl: false,
      webAppUrl: "",
      newCmdName: "",
      newCmdDesc: "",
      newCmdReply: "",
      showCommandsEditor: !compact,
    };
    SCOPE_STATE.set(mapKey, st);
  }

  const getTokenPayload = () => {
    const typedFromExternal = getCustomToken ? String(getCustomToken() || "").trim() : "";
    const manual = String(st!.manualToken || "").trim();
    const chosen = manual || (typedFromExternal && !typedFromExternal.includes("•") ? typedFromExternal : "");
    return {
      botToken: chosen || undefined,
      tokenScope: st!.tokenScope,
    };
  };

  const loadCommands = async () => {
    if (!container.isConnected) return;
    st!.cmdsLoading = true;
    st!.cmdsError = "";
    render();
    try {
      const res = await api("/admin/telegram/commands");
      if (!container.isConnected) return;
      st!.commands = Array.isArray(res?.commands) ? res.commands : [];
      st!.unknownCommandReply = String(res?.unknownCommandReply || "");
      st!.hasWebAppUrl = Boolean(res?.hasWebAppUrl);
      st!.webAppUrl = String(res?.webAppUrl || "");
      st!.cmdsLoaded = true;
    } catch (err: any) {
      if (!container.isConnected) return;
      st!.cmdsError = err?.message || "Не удалось загрузить команды бота";
    } finally {
      st!.cmdsLoading = false;
      if (container.isConnected) render();
    }
  };

  const saveCommands = async (syncMenu = true) => {
    if (!container.isConnected || st!.cmdsSaving) return;
    st!.cmdsSaving = true;
    st!.cmdsError = "";
    render();
    try {
      const res = await api("/admin/telegram/commands", {
        ...getTokenPayload(),
        commands: st!.commands,
        unknownCommandReply: st!.unknownCommandReply,
        syncMenu,
      });
      if (!container.isConnected) return;
      if (Array.isArray(res?.commands)) {
        st!.commands = res.commands;
      }
      if (res?.inspection) {
        st!.data = res.inspection;
        if (onChanged) onChanged(res.inspection);
      }
      if (syncMenu && res?.syncError) {
        st!.cmdsError = res.syncError;
        toast(res.syncError, true);
      } else {
        toast(syncMenu && res?.syncedToTelegram
          ? "Команды сохранены и меню «/» обновлено в Telegram!"
          : "Команды сохранены на сервере");
      }
    } catch (err: any) {
      if (!container.isConnected) return;
      st!.cmdsError = err?.message || "Не удалось сохранить команды";
      toast(st!.cmdsError, true);
    } finally {
      st!.cmdsSaving = false;
      if (container.isConnected) render();
    }
  };

  const resetDefaultCommands = async (mode: "merge" | "replace") => {
    if (!container.isConnected || st!.cmdsSaving) return;
    st!.cmdsSaving = true;
    st!.cmdsError = "";
    render();
    try {
      const res = await api("/admin/telegram/commands/reset", {
        ...getTokenPayload(),
        mode,
        syncMenu: true,
      });
      if (!container.isConnected) return;
      if (Array.isArray(res?.commands)) {
        st!.commands = res.commands;
      }
      if (res?.inspection) {
        st!.data = res.inspection;
        if (onChanged) onChanged(res.inspection);
      }
      toast(mode === "merge"
        ? "Недостающие стандартные команды добавлены и отправлены в Telegram"
        : "Команды сброшены к стандартным");
    } catch (err: any) {
      if (!container.isConnected) return;
      st!.cmdsError = err?.message || "Не удалось восстановить стандартные команды";
      toast(st!.cmdsError, true);
    } finally {
      st!.cmdsSaving = false;
      if (container.isConnected) render();
    }
  };

  const runInspect = async () => {
    if (!container.isConnected) return;
    st!.loading = true;
    st!.error = "";
    render();
    try {
      const res = await api("/admin/telegram/inspect-bindings", getTokenPayload());
      if (!container.isConnected) return;
      st!.data = res;
      st!.error = "";
    } catch (err: any) {
      if (!container.isConnected) return;
      st!.error = err?.message || "Не удалось проверить привязки бота";
    } finally {
      st!.loading = false;
      if (container.isConnected) render();
    }
  };

  const runUnbind = async (payload: Record<string, any>, successFallback: string) => {
    if (!container.isConnected || st!.acting) return;
    st!.acting = true;
    st!.error = "";
    render();
    try {
      const res = await api("/admin/telegram/unbind-services", {
        ...getTokenPayload(),
        ...payload,
      });
      if (!container.isConnected) return;
      const applied = Array.isArray(res?.actionsApplied) ? res.actionsApplied : [];
      const errs = Array.isArray(res?.errors) ? res.errors : [];
      st!.lastActions = applied;
      if (res?.inspection) {
        st!.data = res.inspection;
        if (onChanged) onChanged(res.inspection);
      }
      if (errs.length) {
        st!.error = errs.join("; ");
        toast(errs[0], true);
      } else {
        toast(applied[0] || successFallback);
      }
    } catch (err: any) {
      if (!container.isConnected) return;
      st!.error = err?.message || "Не удалось выполнить отвязку";
      toast(st!.error, true);
    } finally {
      st!.acting = false;
      if (container.isConnected) render();
    }
  };

  const renderResponderBadge = (sev: string) => {
    if (sev === "danger") {
      return `<span style="display:inline-block;padding:2px 8px;border-radius:6px;background:#fee2e2;color:#991b1b;font-size:11.5px;font-weight:700">Сторонний перехват</span>`;
    }
    if (sev === "warning") {
      return `<span style="display:inline-block;padding:2px 8px;border-radius:6px;background:#fef3c7;color:#92400e;font-size:11.5px;font-weight:700">Требует внимания</span>`;
    }
    if (sev === "ok") {
      return `<span style="display:inline-block;padding:2px 8px;border-radius:6px;background:#dcfce7;color:#166534;font-size:11.5px;font-weight:700">Чисто</span>`;
    }
    return `<span style="display:inline-block;padding:2px 8px;border-radius:6px;background:#f1f5f9;color:#334155;font-size:11.5px;font-weight:700">Инфо</span>`;
  };

  const renderCommandsEditorHtml = () => {
    if (!st!.showCommandsEditor) return "";
    if (st!.cmdsLoading && !st!.cmdsLoaded) {
      return `<div class="small muted" style="padding:10px 0">Загрузка списка команд бота...</div>`;
    }
    return `
      <div style="margin-top:14px;padding-top:14px;border-top:1px solid var(--line, #e2e8f0)">
        <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:10px">
          <div>
            <div style="font:700 14.5px/1.3 Unbounded,system-ui,sans-serif;color:#0f172a">
              Настройка команд бота («/»)
            </div>
            <div class="small muted" style="margin-top:3px;line-height:1.45">
              Управляйте встроенными командами (<code>/start</code>, <code>/matches</code>, <code>/table</code>, <code>/fnl</code>, <code>/club</code>, <code>/help</code>) и добавляйте свои ответы. Нажмите «Сохранить и обновить меню в Telegram», чтобы команды появились в кнопке «/» у всех пользователей.
            </div>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            <button type="button" class="btn alt sm" data-tgb-cmd-act="merge_defaults" ${st!.cmdsSaving ? "disabled" : ""} style="white-space:nowrap">
              Добавить недостающие
            </button>
            <button type="button" class="btn sm" data-tgb-cmd-act="save_sync" ${st!.cmdsSaving ? "disabled" : ""} style="white-space:nowrap">
              ${st!.cmdsSaving ? "Сохраняю..." : "Сохранить и обновить меню в Telegram"}
            </button>
          </div>
        </div>

        ${st!.cmdsError ? `
          <div style="background:#fef2f2;border:1px solid #fca5a5;color:#991b1b;padding:8px 10px;border-radius:8px;font-size:12.5px;margin-bottom:10px">
            ${esc(st!.cmdsError)}
          </div>
        ` : ""}

        <div style="display:flex;flex-direction:column;gap:10px">
          ${st!.commands.map((c, idx) => {
            const hasBuiltinHandler = Boolean(c.handlerKey && HANDLER_LABELS[c.handlerKey]);
            const showReplyTextarea = c.mode === "custom_text" || c.handlerKey === "start";
            return `
              <div data-cmd-row="${idx}" style="border:1px solid ${c.enabled ? "#cbd5e1" : "#e2e8f0"};border-radius:10px;padding:11px 12px;background:${c.enabled ? "#ffffff" : "#f8fafc"}">
                <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:8px">
                  <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
                    <label style="display:inline-flex;align-items:center;gap:6px;font-weight:700;font-size:13px;cursor:pointer;margin:0">
                      <input type="checkbox" data-cmd-field="enabled" data-cmd-idx="${idx}" ${c.enabled ? "checked" : ""} style="width:auto;margin:0">
                      <code>/${esc(c.command)}</code>
                    </label>
                    ${hasBuiltinHandler ? `<span class="small muted">${esc(HANDLER_LABELS[c.handlerKey!] || "")}</span>` : `<span class="small muted">Пользовательская команда</span>`}
                  </div>
                  <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
                    <label style="display:inline-flex;align-items:center;gap:5px;font-size:12px;cursor:pointer;margin:0">
                      <input type="checkbox" data-cmd-field="showInMenu" data-cmd-idx="${idx}" ${c.showInMenu ? "checked" : ""} style="width:auto;margin:0">
                      В меню «/»
                    </label>
                    <label style="display:inline-flex;align-items:center;gap:5px;font-size:12px;cursor:pointer;margin:0" title="${st!.hasWebAppUrl ? `Кнопка откроет ${esc(st!.webAppUrl)}` : "Задайте HTTPS-адрес сайта в Настройках, чтобы кнопка открывала приложение"}">
                      <input type="checkbox" data-cmd-field="attachWebAppButton" data-cmd-idx="${idx}" ${c.attachWebAppButton ? "checked" : ""} style="width:auto;margin:0">
                      Кнопка «Открыть VRPL»
                    </label>
                    <button type="button" class="btn alt sm" data-tgb-cmd-del="${idx}" style="padding:3px 8px;font-size:11.5px;color:#b91c1c;border-color:#fca5a5">
                      Удалить
                    </button>
                  </div>
                </div>

                <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:8px">
                  <div>
                    <label class="small muted" style="display:block;margin-bottom:3px">Описание команды в меню Telegram</label>
                    <input type="text" maxlength="256" data-cmd-field="description" data-cmd-idx="${idx}" value="${esc(c.description)}" placeholder="Например: Матчи на сегодня" style="width:100%">
                  </div>
                  ${hasBuiltinHandler ? `
                    <div>
                      <label class="small muted" style="display:block;margin-bottom:3px">Режим ответа</label>
                      <select data-cmd-field="mode" data-cmd-idx="${idx}" style="width:100%">
                        <option value="dynamic" ${c.mode === "dynamic" ? "selected" : ""}>Авто-данные лиги (${esc(c.handlerKey)})</option>
                        <option value="custom_text" ${c.mode === "custom_text" ? "selected" : ""}>Свой текст ответа</option>
                      </select>
                    </div>
                  ` : ""}
                </div>

                ${showReplyTextarea ? `
                  <div style="margin-top:8px">
                    <label class="small muted" style="display:block;margin-bottom:3px">
                      ${c.handlerKey === "start" && c.mode === "dynamic"
                        ? "Текст приветствия (после него бот автоматически покажет клуб игрока и список команд)"
                        : "Текст ответа бота (поддерживается HTML и переменные {name}, {username}, {club}, {siteUrl})"}
                    </label>
                    <textarea rows="3" maxlength="3800" data-cmd-field="replyText" data-cmd-idx="${idx}" style="width:100%;font-size:12.5px;line-height:1.4" placeholder="Введите ответ бота на команду /${esc(c.command)}">${esc(c.replyText || "")}</textarea>
                  </div>
                ` : ""}
              </div>
            `;
          }).join("")}
        </div>

        <div style="margin-top:12px;padding:12px;border:1px dashed #94a3b8;border-radius:10px;background:#f8fafc">
          <div style="font-weight:700;font-size:13px;color:#0f172a;margin-bottom:8px">Добавить свою команду</div>
          <div style="display:grid;grid-template-columns:minmax(150px,220px) 1fr;gap:8px;margin-bottom:8px">
            <div>
              <label class="small muted" style="display:block;margin-bottom:3px">Команда (латиница, без /)</label>
              <input type="text" maxlength="32" data-tgb-new="command" value="${esc(st!.newCmdName)}" placeholder="rules" style="width:100%;font-family:ui-monospace,Consolas,monospace">
            </div>
            <div>
              <label class="small muted" style="display:block;margin-bottom:3px">Описание в меню «/»</label>
              <input type="text" maxlength="256" data-tgb-new="description" value="${esc(st!.newCmdDesc)}" placeholder="Регламент лиги и контакты" style="width:100%">
            </div>
          </div>
          <div style="margin-bottom:8px">
            <label class="small muted" style="display:block;margin-bottom:3px">Ответ бота (можно использовать &lt;b&gt;, &lt;a href="..."&gt; и {name}, {club})</label>
            <textarea rows="2" maxlength="3800" data-tgb-new="replyText" placeholder="Например: Привет, {name}! Правила лиги: https://t.me/vrplkw" style="width:100%;font-size:12.5px">${esc(st!.newCmdReply)}</textarea>
          </div>
          <button type="button" class="btn alt sm" data-tgb-cmd-act="add_new">Добавить команду в список</button>
        </div>

        <div style="margin-top:10px">
          <label class="small muted" style="display:block;margin-bottom:3px">Ответ на неизвестную команду (необязательно; если пусто — бот не отвечает на чужие /команды)</label>
          <input type="text" maxlength="1000" data-tgb-unknown value="${esc(st!.unknownCommandReply)}" placeholder="Например: Неизвестная команда. Нажмите /help для списка команд." style="width:100%">
        </div>

        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-top:10px">
          <button type="button" class="btn alt sm" data-tgb-cmd-act="reset_all" ${st!.cmdsSaving ? "disabled" : ""}>
            Сбросить к стандартным (6 команд)
          </button>
          <button type="button" class="btn sm" data-tgb-cmd-act="save_sync" ${st!.cmdsSaving ? "disabled" : ""}>
            ${st!.cmdsSaving ? "Сохраняю..." : "Сохранить и обновить меню в Telegram"}
          </button>
        </div>
      </div>
    `;
  };

  const render = () => {
    if (!container.isConnected) return;
    const d = st!.data;
    const bot = d?.bot;
    const wh = d?.webhook || {};
    const cmdEntries = Array.isArray(d?.commandEntries) ? d.commandEntries : [];
    const responders = Array.isArray(d?.responders) ? d.responders : [];
    const menuBtn = d?.menuButton || { type: "default" };
    const profile = d?.profile || {};
    const tokensInfo = d?.tokensInfo || {};
    const hasRisk = Boolean(d?.hasThirdPartyRisk);
    const hasWebhook = Boolean(wh.url);
    const hasExternalWebhook = Boolean(hasWebhook && wh.service?.category !== "self");

    const borderCol = !d || !d.configured
      ? "var(--line, #cbd5e1)"
      : hasRisk
        ? "#fca5a5"
        : "#86efac";
    const headerBg = !d || !d.configured
      ? "#f8fafc"
      : hasRisk
        ? "#fef2f2"
        : "#f0fdf4";

    container.innerHTML = `
      <div class="panel" style="border:1px solid ${borderCol};padding:${compact ? "14px" : "16px"};margin-bottom:${compact ? "0" : "12px"}">
        <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:10px 12px;border-radius:10px;background:${headerBg};margin-bottom:12px">
          <div style="flex:1;min-width:240px">
            <div style="font:700 15px/1.3 Unbounded,system-ui,sans-serif;color:#0f172a">
              Привязки бота, сторонние сервисы и команды
            </div>
            <div class="small muted" style="margin-top:4px;line-height:1.45">
              Показывает, куда привязан Telegram-бот (Webhook, команды «/», кнопка меню, описание, конфликты <code>getUpdates</code>), отвязывает сторонние конструкторы и настраивает команды бота.
            </div>
            ${bot ? `
              <div style="margin-top:6px;font-size:12.5px;color:#0f172a;font-variant-numeric:tabular-nums">
                Бот: <b>@${esc(bot.username || "—")}</b> · ${esc(bot.firstName || "")} · ID <code>${esc(bot.id)}</code>
                ${tokensInfo.inspectedTokenMasked ? ` · токен <code>${esc(tokensInfo.inspectedTokenMasked)}</code>` : ""}
              </div>
            ` : ""}
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
            <button type="button" class="btn alt sm" data-tgb-act="toggle_commands" style="white-space:nowrap">
              ${st!.showCommandsEditor ? "Скрыть команды" : `Настроить команды (${st!.commands.length || 6})`}
            </button>
            <button type="button" class="btn alt sm" data-tgb-act="inspect" ${st!.loading || st!.acting ? "disabled" : ""} style="white-space:nowrap">
              ${st!.loading ? "Проверяю..." : "Проверить привязки"}
            </button>
            ${d?.configured ? `
              <button type="button" class="btn sm" data-tgb-act="unbind_all" ${st!.loading || st!.acting ? "disabled" : ""} style="white-space:nowrap;background:${hasRisk ? "#dc2626" : "#0f172a"};border-color:${hasRisk ? "#dc2626" : "#0f172a"}">
                ${st!.acting ? "Отвязываю..." : "Отвязать всё стороннее"}
              </button>
            ` : ""}
          </div>
        </div>

        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:flex-end;margin-bottom:12px">
          ${tokensInfo.usesSeparatePersonalToken ? `
            <div style="min-width:210px">
              <label class="small muted" style="display:block;margin-bottom:4px">Какой сохранённый токен проверить</label>
              <select data-tgb-scope style="width:100%">
                <option value="personal_bot" ${st!.tokenScope === "personal_bot" ? "selected" : ""}>Личный бот (${esc(tokensInfo.personalTokenMasked || "—")})</option>
                <option value="global" ${st!.tokenScope === "global" ? "selected" : ""}>Общий токен из Настроек (${esc(tokensInfo.globalTokenMasked || "—")})</option>
              </select>
            </div>
          ` : ""}
          <div style="flex:1;min-width:240px">
            <label class="small muted" style="display:block;margin-bottom:4px">Другой токен бота для проверки/очистки (необязательно)</label>
            <input type="password" data-tgb-manual-token value="${esc(st!.manualToken)}" placeholder="Оставьте пустым для текущего сохранённого токена" autocomplete="off" style="width:100%">
          </div>
        </div>

        ${st!.error ? `
          <div style="background:#fef2f2;border:1px solid #fca5a5;color:#991b1b;padding:10px 12px;border-radius:8px;font-size:12.5px;margin-bottom:10px">
            ${esc(st!.error)}
          </div>
        ` : ""}

        ${st!.lastActions.length ? `
          <div style="background:#f0fdf4;border:1px solid #86efac;color:#166534;padding:10px 12px;border-radius:8px;font-size:12.5px;margin-bottom:12px">
            <b>Выполнено:</b>
            <ul style="margin:4px 0 0 18px;padding:0">
              ${st!.lastActions.map((a) => `<li>${esc(a)}</li>`).join("")}
            </ul>
          </div>
        ` : ""}

        ${!d && st!.loading ? `
          <div class="small muted" style="padding:12px 0">Запрашиваю у Telegram информацию о Webhook, командах, кнопке меню и активных обработчиках...</div>
        ` : !d ? `
          <div class="small muted" style="padding:6px 0">Нажмите «Проверить привязки», чтобы узнать, какие сервисы подключены к боту.</div>
        ` : !d.configured ? `
          <div style="background:#fffbeb;border:1px solid #fde68a;color:#92400e;padding:10px 12px;border-radius:8px;font-size:12.5px">
            ${esc(d.message || "Токен Telegram-бота пока не задан.")}
          </div>
        ` : `
          <div style="margin-bottom:12px">
            <div style="font-weight:700;font-size:13.5px;color:#0f172a;margin-bottom:8px">Кто сейчас может отвечать на команды в чате с ботом</div>
            <div style="display:flex;flex-direction:column;gap:8px">
              ${responders.map((r: any) => `
                <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:10px 12px;border:1px solid ${r.severity === "danger" ? "#fca5a5" : (r.severity === "warning" ? "#fde68a" : "#e2e8f0")};border-radius:10px;background:${r.severity === "danger" ? "#fff5f5" : (r.severity === "warning" ? "#fffbeb" : "#ffffff")}">
                  <div style="flex:1;min-width:240px">
                    <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:4px">
                      <span style="font-weight:700;font-size:13px;color:#0f172a">${esc(r.title)}</span>
                      ${renderResponderBadge(r.severity)}
                    </div>
                    <div style="font-size:12.5px;color:#1e293b">
                      Сервис: <b>${esc(r.serviceName)}</b>
                    </div>
                    ${r.target ? `
                      <div style="font-size:12px;color:#475569;margin-top:2px;word-break:break-all;font-family:ui-monospace,Consolas,monospace">
                        ${esc(r.target)}
                      </div>
                    ` : ""}
                    ${r.detail ? `
                      <div class="small muted" style="margin-top:4px;line-height:1.4">
                        ${esc(r.detail)}
                      </div>
                    ` : ""}
                  </div>
                  <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
                    ${r.type === "webhook" ? `
                      <button type="button" class="btn sm" data-tgb-act="delete_webhook" ${st!.acting ? "disabled" : ""} style="background:#dc2626;border-color:#dc2626;white-space:nowrap">
                        Отвязать Webhook
                      </button>
                    ` : ""}
                    ${r.type === "commands" ? `
                      <button type="button" class="btn alt sm" data-tgb-act="clear_commands" ${st!.acting ? "disabled" : ""} style="white-space:nowrap">
                        Удалить все команды
                      </button>
                    ` : ""}
                    ${r.type === "menu_button" ? `
                      <button type="button" class="btn alt sm" data-tgb-act="reset_menu" ${st!.acting ? "disabled" : ""} style="white-space:nowrap">
                        Сбросить кнопку меню
                      </button>
                    ` : ""}
                    ${r.type === "profile_text" ? `
                      <button type="button" class="btn alt sm" data-tgb-act="clear_descriptions" ${st!.acting ? "disabled" : ""} style="white-space:nowrap">
                        Очистить описание
                      </button>
                    ` : ""}
                  </div>
                </div>
              `).join("")}
            </div>
          </div>

          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:10px;padding-top:10px;border-top:1px solid var(--line, #e2e8f0)">
            <div style="padding:10px 12px;border:1px solid #e2e8f0;border-radius:10px;background:#f8fafc">
              <div style="font-weight:700;font-size:12.5px;color:#0f172a;margin-bottom:4px">Webhook (куда Telegram шлёт сообщения)</div>
              ${hasWebhook ? `
                <div style="font-size:12px;color:${hasExternalWebhook ? "#991b1b" : "#166534"};word-break:break-all;font-family:ui-monospace,Consolas,monospace;margin-bottom:4px">${esc(wh.url)}</div>
                <div class="small muted" style="font-variant-numeric:tabular-nums">
                  ${wh.ipAddress ? `IP: ${esc(wh.ipAddress)} · ` : ""}Очередь: ${Number(wh.pendingUpdateCount || 0)}
                </div>
              ` : `
                <div class="small muted">Webhook не задан (пусто). Сообщения обрабатываются через <code>getUpdates</code>.</div>
              `}
            </div>

            <div style="padding:10px 12px;border:1px solid #e2e8f0;border-radius:10px;background:#f8fafc">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:4px">
                <div style="font-weight:700;font-size:12.5px;color:#0f172a">Команды в меню «/» (Telegram)</div>
                <div style="display:flex;gap:4px">
                  ${cmdEntries.length ? `<button type="button" class="btn alt sm" data-tgb-act="clear_commands" ${st!.acting ? "disabled" : ""} style="padding:3px 8px;font-size:11px">Очистить</button>` : ""}
                  <button type="button" class="btn alt sm" data-tgb-act="restore_start" ${st!.acting ? "disabled" : ""} style="padding:3px 8px;font-size:11px">Только /start</button>
                </div>
              </div>
              ${cmdEntries.length ? `
                <div style="display:flex;flex-direction:column;gap:4px;max-height:130px;overflow:auto">
                  ${cmdEntries.map((ce: any) => `
                    <div class="small" style="line-height:1.35">
                      <b>${esc(ce.scopeLabel)}${ce.languageCode ? ` (${esc(ce.languageCode)})` : ""}:</b>
                      ${ce.commands.map((c: any) => `<code>/${esc(c.command)}</code>${c.description ? ` — ${esc(c.description)}` : ""}`).join(", ")}
                    </div>
                  `).join("")}
                </div>
              ` : `
                <div class="small muted">Слэш-команды в Telegram пока не установлены.</div>
              `}
            </div>

            <div style="padding:10px 12px;border:1px solid #e2e8f0;border-radius:10px;background:#f8fafc">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:4px">
                <div style="font-weight:700;font-size:12.5px;color:#0f172a">Кнопка меню и описание бота</div>
                <div style="display:flex;gap:4px">
                  ${menuBtn.type !== "default" ? `<button type="button" class="btn alt sm" data-tgb-act="reset_menu" ${st!.acting ? "disabled" : ""} style="padding:3px 8px;font-size:11px">Сбросить кнопку</button>` : ""}
                  ${(profile.description || profile.shortDescription) ? `<button type="button" class="btn alt sm" data-tgb-act="clear_descriptions" ${st!.acting ? "disabled" : ""} style="padding:3px 8px;font-size:11px">Очистить текст</button>` : ""}
                </div>
              </div>
              <div class="small" style="line-height:1.4">
                Кнопка: <b>${esc(menuBtn.type === "web_app" ? `Mini App (${menuBtn.text || "Меню"})` : (menuBtn.type === "commands" ? "Список команд" : "Стандартная"))}</b>
                ${menuBtn.webAppUrl ? `<br><code style="word-break:break-all">${esc(menuBtn.webAppUrl)}</code>` : ""}
                ${profile.shortDescription ? `<div class="muted" style="margin-top:4px">Короткое описание: ${esc(profile.shortDescription)}</div>` : ""}
                ${profile.description ? `<div class="muted" style="margin-top:2px">Описание: ${esc(profile.description)}</div>` : ""}
              </div>
            </div>
          </div>

          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-top:10px;padding-top:10px;border-top:1px solid var(--line, #e2e8f0)">
            <div class="small muted" style="flex:1;min-width:240px;line-height:1.4">
              После отвязки стороннего Webhook ваш бот в Telegram сразу перестанет отвечать шаблонным текстом PuzzleBot. Если другой сервис подключён без Webhook (через <code>getUpdates</code>), перевыпустите токен командой <code>/revoke</code> в <b>@BotFather</b>.
            </div>
            ${d.canBindSelfWebhook ? `
              <button type="button" class="btn alt sm" data-tgb-act="bind_self_webhook" ${st!.acting ? "disabled" : ""} style="white-space:nowrap">
                Привязать Webhook к этому серверу
              </button>
            ` : ""}
          </div>
        `}

        ${renderCommandsEditorHtml()}
      </div>
    `;

    const scopeSel = container.querySelector("[data-tgb-scope]") as HTMLSelectElement | null;
    if (scopeSel) {
      scopeSel.onchange = () => {
        st!.tokenScope = (scopeSel.value === "global" ? "global" : "personal_bot");
        runInspect();
      };
    }

    const manTok = container.querySelector("[data-tgb-manual-token]") as HTMLInputElement | null;
    if (manTok) {
      manTok.oninput = () => {
        st!.manualToken = manTok.value;
      };
    }

    container.querySelectorAll("[data-tgb-act]").forEach((btnEl) => {
      const btn = btnEl as HTMLButtonElement;
      btn.onclick = () => {
        const act = btn.dataset.tgbAct;
        if (act === "toggle_commands") {
          st!.showCommandsEditor = !st!.showCommandsEditor;
          if (st!.showCommandsEditor && !st!.cmdsLoaded && !st!.cmdsLoading) {
            loadCommands();
          } else {
            render();
          }
          return;
        }
        if (act === "inspect") return runInspect();
        if (act === "unbind_all") {
          return runUnbind({ action: "unbind_all", dropPendingUpdates: true, clearThirdPartyDescriptions: true }, "Сторонние сервисы отвязаны");
        }
        if (act === "delete_webhook") {
          return runUnbind({ deleteWebhook: true, dropPendingUpdates: true }, "Webhook отвязан");
        }
        if (act === "clear_commands") {
          return runUnbind({ clearCommands: true }, "Все слэш-команды очищены");
        }
        if (act === "restore_start") {
          return runUnbind({ clearCommands: true, restoreStartCommand: true }, "Оставлена только команда /start");
        }
        if (act === "reset_menu") {
          return runUnbind({ resetMenuButton: true }, "Кнопка меню сброшена");
        }
        if (act === "clear_descriptions") {
          return runUnbind({ clearDescription: true, clearShortDescription: true }, "Описание профиля бота очищено");
        }
        if (act === "bind_self_webhook") {
          return runUnbind({ bindSelfWebhook: true }, "Webhook привязан к нашему серверу");
        }
      };
    });

    container.querySelectorAll<HTMLElement>("[data-cmd-field]").forEach((el) => {
      const idx = Number(el.dataset.cmdIdx);
      const field = el.dataset.cmdField;
      if (!Number.isInteger(idx) || !st!.commands[idx] || !field) return;
      const cmd = st!.commands[idx];
      if (el instanceof HTMLInputElement && el.type === "checkbox") {
        el.onchange = () => {
          (cmd as any)[field] = el.checked;
          if (field === "enabled") render();
        };
      } else if (el instanceof HTMLSelectElement) {
        el.onchange = () => {
          (cmd as any)[field] = el.value;
          render();
        };
      } else if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) {
        el.oninput = () => {
          (cmd as any)[field] = el.value;
        };
      }
    });

    container.querySelectorAll<HTMLButtonElement>("[data-tgb-cmd-del]").forEach((btn) => {
      btn.onclick = () => {
        const idx = Number(btn.dataset.tgbCmdDel);
        if (!Number.isInteger(idx) || !st!.commands[idx]) return;
        st!.commands.splice(idx, 1);
        render();
      };
    });

    const newCmdEl = container.querySelector<HTMLInputElement>('[data-tgb-new="command"]');
    if (newCmdEl) {
      newCmdEl.oninput = () => {
        st!.newCmdName = newCmdEl.value;
      };
    }
    const newDescEl = container.querySelector<HTMLInputElement>('[data-tgb-new="description"]');
    if (newDescEl) {
      newDescEl.oninput = () => {
        st!.newCmdDesc = newDescEl.value;
      };
    }
    const newReplyEl = container.querySelector<HTMLTextAreaElement>('[data-tgb-new="replyText"]');
    if (newReplyEl) {
      newReplyEl.oninput = () => {
        st!.newCmdReply = newReplyEl.value;
      };
    }
    const unkEl = container.querySelector<HTMLInputElement>("[data-tgb-unknown]");
    if (unkEl) {
      unkEl.oninput = () => {
        st!.unknownCommandReply = unkEl.value;
      };
    }

    container.querySelectorAll<HTMLButtonElement>("[data-tgb-cmd-act]").forEach((btn) => {
      btn.onclick = () => {
        const act = btn.dataset.tgbCmdAct;
        if (act === "save_sync") return saveCommands(true);
        if (act === "merge_defaults") return resetDefaultCommands("merge");
        if (act === "reset_all") return resetDefaultCommands("replace");
        if (act === "add_new") {
          const cleanName = String(st!.newCmdName || "")
            .trim()
            .replace(/^\/+/, "")
            .toLowerCase()
            .replace(/[^a-z0-9_]/g, "")
            .slice(0, 32);
          if (!cleanName) {
            return toast("Укажите имя команды латиницей (буквы a-z, цифры и _)", true);
          }
          if (st!.commands.some((c) => c.command === cleanName)) {
            return toast(`Команда /${cleanName} уже есть в списке`, true);
          }
          const cleanDesc = String(st!.newCmdDesc || "").trim() || `Команда /${cleanName}`;
          const cleanReply = String(st!.newCmdReply || "").trim() || `Ответ команды /${cleanName}`;
          st!.commands.push({
            command: cleanName,
            description: cleanDesc,
            mode: "custom_text",
            replyText: cleanReply,
            enabled: true,
            showInMenu: true,
            attachWebAppButton: false,
            isBuiltin: false,
          });
          st!.newCmdName = "";
          st!.newCmdDesc = "";
          st!.newCmdReply = "";
          render();
          toast(`Команда /${cleanName} добавлена — нажмите «Сохранить и обновить меню в Telegram»`);
        }
      };
    });
  };

  render();
  if (!st.data && !st.loading) {
    runInspect();
  }
  if (st.showCommandsEditor && !st.cmdsLoaded && !st.cmdsLoading) {
    loadCommands();
  }
}
