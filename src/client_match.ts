// Match page, live match painter & soccer pitch renderer
// Extracted from src/app_client.js and migrated to TypeScript.
export function registerClientMatch(__cliCtx: any) {
  Object.defineProperties(__cliCtx, {
    LD: { enumerable: true, configurable: true, get: () => LD },
    M: { enumerable: true, configurable: true, get: () => M, set: (v: any) => { M = v; } },
    pgMatch: { enumerable: true, configurable: true, get: () => pgMatch },
    renderSoccerPitch11: { enumerable: true, configurable: true, get: () => renderSoccerPitch11 }
  });

const fmtEvT = (x: any) => { const t = x.min * 60 + (x.sec || 0), a = Math.abs(t); return (t < 0 ? '−' : '') + Math.floor(a / 60) + ':' + String(a % 60).padStart(2, '0'); };
let M: any = null, evs: any = [], mtab = 'live', mStatsView = 'table', mStatsSelPid: any = null, mShotSide = 'all', mShotOutcome = 'all', mShotSelId: any = null;
async function pgMatch(app: any, id: any) {
  if (__cliCtx.S.matchCleanup) { __cliCtx.S.matchCleanup(); __cliCtx.S.matchCleanup = null; }
  if (__cliCtx.S.es) { __cliCtx.S.es.close(); __cliCtx.S.es = null; }
  const myToken = ++__cliCtx.S.matchToken;
  const isAlive = () => __cliCtx.S.matchToken === myToken && location.hash.includes(id);

  try {
    M = await __cliCtx.api('/match/' + id);
  } catch (err: any) {
    if (!isAlive()) return;
    app.innerHTML = `
      <div style="margin-bottom:12px">
        <button type="button" class="btn alt sm" id="pm_err_back">← Назад</button>
      </div>
      <div class="panel" style="padding:20px;text-align:center">
        <div style="font-size:28px;margin-bottom:8px">🔒</div>
        <h3 style="margin:0 0 6px">Матч недоступен</h3>
        <div class="muted small">${__cliCtx.e(err?.message || 'Этот закрытый товарищеский матч могут видеть только клубы-участники и администратор.')}</div>
      </div>`;
    app.querySelector('#pm_err_back')?.addEventListener('click', () => history.back());
    return;
  }
  if (!isAlive() || !M.fixture) return;
  evs = (M.events || []).slice();
  mtab = 'live';
  mStatsSelPid = null;
  mShotSide = 'all';
  mShotOutcome = 'all';
  mShotSelId = null;
  drawMatch(document.getElementById('app'), id);

  const evKey = (ev: any) => (ev && Number.isFinite(Number(ev.i))) ? `i:${Number(ev.i)}` : `${ev?.min}:${ev?.sec || 0}:${ev?.type}:${ev?.text || ''}`;
  const mergeEvents = (incoming: any) => {
    if (!Array.isArray(incoming) || !incoming.length) return false;
    const seen = new Set(evs.map(evKey));
    let added = false;
    for (const ev of incoming) {
      const k = evKey(ev);
      if (!seen.has(k)) {
        seen.add(k);
        evs.push(ev);
        added = true;
      }
    }
    if (added) {
      evs.sort((a: any, b: any) => (Number(a?.i) || 0) - (Number(b?.i) || 0));
    }
    return added;
  };
  const lastEvIdx = () => evs.reduce((mx: any, x: any) => Number.isFinite(Number(x?.i)) ? Math.max(mx, Number(x.i)) : mx, -1);

  if (M.fixture.status === 'live') {
    let lastSseAt = Date.now();
    let lastSyncAt = 0;
    let syncing = false;
    let hasOpened = false;
    let pollTimer: any = null;

    const cleanupLive = () => {
      if (pollTimer) { clearInterval(pollTimer); pollTimer = null; }
      document.removeEventListener('visibilitychange', onVisChange);
      if (__cliCtx.S.es) { __cliCtx.S.es.close(); __cliCtx.S.es = null; }
    };
    const syncMatch = async (force: any = false) => {
      if (!isAlive() || syncing) return;
      const now = Date.now();
      if (!force && now - lastSyncAt < 900) return;
      syncing = true;
      lastSyncAt = now;
      try {
        const x = await __cliCtx.api('/match/' + id);
        if (!isAlive() || !x?.fixture) return;
        const prevStatus = M.fixture.status;
        const prevHg = M.fixture.hg;
        const prevAg = M.fixture.ag;
        const added = mergeEvents(x.events || []);
        M = x;
        if (x.fixture.status === 'done') {
          evs = (x.events || []).slice();
          cleanupLive();
          drawMatch(document.getElementById('app'), id);
          return;
        }
        if (added || prevStatus !== x.fixture.status || prevHg !== x.fixture.hg || prevAg !== x.fixture.ag) {
          paintMatch();
        }
      } catch { } finally {
        syncing = false;
      }
    };
    const onVisChange = () => {
      if (document.visibilityState === 'visible') syncMatch(true);
    };
    document.addEventListener('visibilitychange', onVisChange);
    __cliCtx.S.matchCleanup = cleanupLive;

    const esTok = __cliCtx.S.tok ? '&token=' + encodeURIComponent(__cliCtx.S.tok) : '';
    const es = new EventSource('/api/live/' + encodeURIComponent(id) + '?after=' + lastEvIdx() + esTok);
    __cliCtx.S.es = es;
    es.onopen = () => {
      lastSseAt = Date.now();
      hasOpened = true;
    };
    es.onmessage = (m: any) => {
      if (!isAlive()) return;
      lastSseAt = Date.now();
      let d: any;
      try { d = JSON.parse(m.data); } catch { return; }
      if (d.type === 'ping' || d.type === 'hello') return;
      if (d.type === 'snapshot') {
        if (d.stats) M.stats = d.stats;
        if (d.ratings) M.ratings = d.ratings;
        if (d.hg != null) M.fixture.hg = d.hg;
        if (d.ag != null) M.fixture.ag = d.ag;
        paintMatch();
      } else if (d.type === 'event' && d.e) {
        const added = mergeEvents([d.e]);
        if (Array.isArray(d.e.score)) {
          M.fixture.hg = d.e.score[0];
          M.fixture.ag = d.e.score[1];
        }
        if (d.stats) M.stats = d.stats;
        if (d.ratings) M.ratings = d.ratings;
        if (added || (mtab === 'stats' && (d.stats || d.ratings))) paintMatch();
        if (d.e.type === 'halftime') syncMatch(true);
        if (!d.stats && ['goal', 'own_goal', 'red', 'yellow', 'penalty', 'sub'].includes(d.e.type)) refreshStats(id);
      } else if (d.type === 'end') {
        syncMatch(true);
      }
    };
    es.onerror = () => {
      if (!isAlive()) return;
      syncMatch(false);
    };

    pollTimer = setInterval(() => {
      if (!isAlive()) { cleanupLive(); return; }
      if (document.hidden) return;
      const sseHealthy = __cliCtx.S.es && __cliCtx.S.es.readyState === 1 && (Date.now() - lastSseAt < 25000);
      if (!sseHealthy) syncMatch(false);
    }, 5000);
    return;
  }

  if (M.fixture.status === 'scheduled' || M.fixture.status === 'queued' || M.fixture.status === 'generating') {
    let preMatchInflight = false;
    const t = setInterval(async () => {
      if (!isAlive()) return clearInterval(t);
      if (document.hidden || preMatchInflight) return;
      preMatchInflight = true;
      try {
        const x = await __cliCtx.api('/match/' + id);
        if (!isAlive()) return clearInterval(t);
        if (x.fixture.status !== M.fixture.status) { clearInterval(t); pgMatch(document.getElementById('app'), id); }
      } catch { } finally {
        preMatchInflight = false;
      }
    }, 4000);
    __cliCtx.S.matchCleanup = () => clearInterval(t);
  }
}
async function refreshStats(id: any) {
  try {
    const x = await __cliCtx.api('/match/' + id);
    M.stats = x.stats;
    M.ratings = x.ratings || M.ratings;
    if (x.motm) M.motm = x.motm;
    if (mtab === 'stats') paintMatch();
  } catch { }
}
function drawMatch(app: any, id: any) {
  const f = M.fixture, c = M.ctx;
  const homeLogo = f.homeLogo || __cliCtx.teamLogo(f.home);
  const awayLogo = f.awayLogo || __cliCtx.teamLogo(f.away);

  const motm = M.motm;
  const motmPlayer = motm ? (motm.player || motm) : null;
  const motmTeamLogo = motmPlayer ? (motmPlayer.teamLogo || __cliCtx.teamLogo(motmPlayer.teamId || motmPlayer.team)) : null;

  const mfHdr = (c && c.matchFormat) || f.matchFormat;
  const tbHdr = (c && c.tieBreakerRule) || f.tieBreakerRule;
  const mfHdrHtml = (mfHdr && (f.comp === 'friendly_match' || f.comp === 'friendly' || f.comp === 'intra_squad' || f.intraSquad || mfHdr.isCustom))
    ? ` · <span class="tag" style="background:#eff6ff;color:#1d4ed8;border-color:#bfdbfe;font-weight:700">⏱ ${__cliCtx.e(mfHdr.label)}</span>`
    : '';
  const tbHdrHtml = (tbHdr && (f.comp === 'friendly_match' || f.comp === 'friendly' || f.comp === 'intra_squad' || f.intraSquad || tbHdr.isCustom) && tbHdr.mode !== 'none')
    ? ` · <span class="tag" style="background:#fefce8;color:#854d0e;border-color:#fde047;font-weight:700">⚖️ ${__cliCtx.e(tbHdr.shortLabel)}</span>`
    : '';
  const closedHdrHtml = (f.isClosedFriendly || f.friendlyPrivacy === 'closed')
    ? ` · <span class="tag" style="background:#1e293b;color:#f8fafc;border-color:#475569;font-weight:700" title="Транслируется только в боте для команд-участниц">🔒 Закрытый формат (только в боте)</span>`
    : '';

  const isMot = !!(c?.isMatchOfTheTour || f.isMatchOfTheTour);
  const motReason = c?.matchOfTheTourReason || f.matchOfTheTourReason || '';
  const motCap = Number(c?.stadiumCapacity || f.stadiumCapacity || 0);

  app.innerHTML = `
  <div style="margin-bottom:12px;display:flex;align-items:center;gap:10px">
    <button id="btn-back" class="btn alt sm" type="button" style="cursor:pointer">← Назад</button>
    <span class="muted small">${__cliCtx.e(c ? c.comp + (c.roundLabel ? ' · ' + c.roundLabel : '') : f.label)}</span>
  </div>
  <div class="score">
  <div class="meta">${isMot ? `<span class="tag mot" style="margin-right:6px;vertical-align:middle">⭐ МАТЧ ТУРА</span>` : ''}${__cliCtx.e(c ? c.comp + ', ' + c.roundLabel : f.label)}${(c && c.stadium) || f.stadium ? ` · <button type="button" data-open-stadium="${__cliCtx.e(c?.stadiumId || f.stadiumId || f.home)}" title="Открыть паспорт стадиона" style="background:rgba(255,255,255,0.12);border:1px solid rgba(255,255,255,0.22);border-radius:5px;padding:1px 7px;color:inherit;cursor:pointer;font-size:inherit">🏟 ${__cliCtx.e((c && c.stadium) || f.stadium)}</button>` : ''}${f.neutralField ? ' · <span class="tag" style="background:#fef3c7;color:#92400e;border-color:#fde047;font-weight:700">Нейтральное поле</span>' : ''}${mfHdrHtml}${tbHdrHtml}${closedHdrHtml}</div>
  <div class="meta" style="font-size:12.5px;color:var(--muted);margin-top:2px;display:flex;align-items:center;justify-content:center;gap:6px;flex-wrap:wrap">
    <span>🎮 Игровое: <b>${__cliCtx.fmtD(f.gameDate || f.date)} ${f.gameTime || f.time || ''}</b></span> · 
    <span>⏰ Реальное: <b>${__cliCtx.fmtD(f.realDate || f.date)} ${f.realTime ? f.realTime + ' МСК' : ''}</b></span>
    ${__cliCtx.S.me?.role === 'admin' ? `<button id="btn_edit_match_schedule" class="btn alt sm" type="button" style="padding:2px 8px;font-size:11px;font-weight:700;margin-left:6px;cursor:pointer">✏️ Изменить дату и время</button>` : ''}
  </div>
  ${(f.refereeName || __cliCtx.S.me?.role === 'admin') ? `<div class="meta" style="margin-top:4px;font-size:12px;display:flex;align-items:center;justify-content:center;gap:6px;flex-wrap:wrap"><span>${f.refereeName ? `Судья: <b>${__cliCtx.e(f.refereeName)}</b>${f.assistants?.length ? ` · Помощники: ${f.assistants.map(__cliCtx.e).join(', ')}` : ''}${f.reserveReferee ? ` · Резервный: ${__cliCtx.e(f.reserveReferee)}` : ''}${(__cliCtx.clientFixtureSupportsVar(f) && f.varReferee) ? ` · ВАР: ${__cliCtx.e(f.varReferee)}` : ''}${(__cliCtx.clientFixtureSupportsVar(f) && f.avarReferee) ? ` · АВАР: ${__cliCtx.e(f.avarReferee)}` : ''}${!__cliCtx.clientFixtureSupportsVar(f) ? ' · Без VAR' : ''}` : `Судейская бригада не назначена${!__cliCtx.clientFixtureSupportsVar(f) ? ' (без VAR)' : ''}`}</span>${__cliCtx.S.me?.role === 'admin' ? `<button id="btn_edit_match_referees" class="btn alt sm" type="button" style="padding:2px 8px;font-size:11px;font-weight:700;cursor:pointer">⚖️ ${f.refereeName ? 'Изменить бригаду арбитров' : 'Назначить бригаду арбитров'}</button>` : ''}</div>` : ''}
  ${(f.commentator?.name || __cliCtx.S.me?.role === 'admin') ? `<div class="booth-bar"><span title="${__cliCtx.e(f.commentator?.assignmentReason || '')}">🎙️ ${f.commentator?.duo ? 'В кабине (дуэт)' : 'В эфире'}: <b style="color:#fff">${__cliCtx.e(f.commentator?.label || 'Автовыбор')}</b>${f.commentator?.roleTitle ? ` · ${__cliCtx.e(f.commentator.roleTitle)}` : ''}${f.commentator?.badge ? ` <span style="opacity:.82;font-size:11px">· ${__cliCtx.e(f.commentator.badge)}</span>` : ''}</span>${__cliCtx.S.me?.role === 'admin' ? `<button id="btn_edit_match_commentator" class="btn alt sm" type="button" style="padding:2px 8px;font-size:11px;font-weight:700;cursor:pointer">🎙️ Сменить комментатора</button>` : ''}</div>` : ''}
  <div class="line">
    <div class="tm-box r">
      <div class="tm r">${__cliCtx.e(f.homeName)}</div>
      ${homeLogo ? `<img class="t-logo lg" src="${homeLogo}" alt="${__cliCtx.e(f.homeName)}"/>` : ''}
    </div>
    <div class="num" id="sc">${f.hg == null ? '—' : f.hg + ' : ' + f.ag}</div>
    <div class="tm-box">
      ${awayLogo ? `<img class="t-logo lg" src="${awayLogo}" alt="${__cliCtx.e(f.awayName)}"/>` : ''}
      <div class="tm">${__cliCtx.e(f.awayName)}</div>
    </div>
  </div>
  <div class="meta" id="sub">${f.status === 'live' ? '<span class="live-dot"></span>Идёт матч' : f.status === 'done' ? (f.tech ? '<span class="tag" style="background:#fef2f2;color:#991b1b;border-color:#fca5a5;font-weight:700">🚫 Техническое поражение</span>' : 'Матч завершён') + (f.pen ? ` · ${(f.hg === f.ag) ? 'по пенальти' : 'серия пенальти'} ${f.pen.hg}:${f.pen.ag}` : '') : f.status === 'generating' || f.status === 'queued' ? 'Матч готовится…' : 'Матч ещё не начался'}</div>
  ${f.tech && f.note ? `<div style="margin-top:8px;font-size:13px;color:#991b1b;background:#fef2f2;border:1px solid #fecaca;border-radius:8px;padding:6px 12px;display:inline-block">${__cliCtx.e(f.note)}</div>` : ''}
  ${__cliCtx.S.me?.role === 'admin' ? `<div style="margin-top:10px;display:flex;justify-content:center;gap:8px;flex-wrap:wrap">${f.status === 'scheduled' ? `<button id="btn_start_match" class="btn" type="button" style="cursor:pointer;font-weight:700">▶ Начать игру</button>` : ''}${!isMot ? `<button id="btn_toggle_mot_match" class="btn alt sm" type="button" style="cursor:pointer;font-weight:700;background:rgba(254,252,232,0.92);color:#854d0e;border-color:#f59e0b">⭐ Сделать матчем тура</button>` : ''}<button id="btn_tech_defeat_match" class="btn alt sm" type="button" style="cursor:pointer;color:#b91c1c;border-color:rgba(185,28,28,0.4);font-weight:700">🚫 Тех. поражение</button></div>` : ''}
  ${(c && (c.weather || (c.derby && c.derby !== 'нет'))) ? `
  <div class="meta" style="margin:8px auto 0;padding:6px 12px;background:#f0f9ff;border:1px solid #bae6fd;border-radius:8px;display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:6px;color:#0369a1;font-size:13px;max-width:100%;width:fit-content;overflow-wrap:anywhere">
    ${c.weather ? `<span>${(c.weatherDetails && c.weatherDetails.icon) || '🌤️'}</span><span><b>Погода:</b> ${__cliCtx.e(c.weather)}</span>` : ''}
    ${c.derby && c.derby !== 'нет' ? `${c.weather ? ' · ' : ''}${c.derby.startsWith('Принципиальный матч (НЕ дерби)') ? `<span class="tag" style="background:#ede9fe;color:#5b21b6;border-color:#c4b5fd">${__cliCtx.e(c.derby.replace('Принципиальный матч (НЕ дерби): ', '').split('.')[0])}</span>` : `<span class="tag derby">${__cliCtx.e(c.derby.split('.')[0])}</span>`}` : ''}
  </div>` : ''}
</div>
${isMot ? `
<div class="mot-match-strip">
  <div style="min-width:0">
    <div style="font-size:12.5px;font-weight:800;color:#854d0e">⭐ ГЛАВНЫЙ МАТЧ ТУРА${motReason ? ` · ${__cliCtx.e(motReason)}` : ''}</div>
    <div class="small" style="color:#451a03;margin-top:2px">
      Расширенный федеральный эфир и студийный разбор${motCap > 0 ? ` · Аншлаг (до ${motCap.toLocaleString('ru-RU')} зрит.)` : ''} · +2 бонус-очка в Лиге прогнозов за верный заход
    </div>
  </div>
  ${__cliCtx.S.me?.role === 'admin' ? `<button id="btn_toggle_mot_match" class="btn alt sm" type="button" style="white-space:nowrap;border-color:#d97706;color:#854d0e;font-weight:700">${f.matchOfTheTourManual === true ? '↺ Вернуть автовыбор тура' : '✕ Снять статус матча тура'}</button>` : ''}
</div>` : ''}
<div id="sa_match_strip_host">${window.__RPL_STADIUM_ACT__ ? window.__RPL_STADIUM_ACT__.renderMatchdaySummaryStrip(M) : ''}</div>
${f.status === 'done' && f.pen && Array.isArray(f.pen.kicks) && f.pen.kicks.length ? `
<div class="panel" style="background:#fefce8;border-color:#fde047">
  <div class="row sp" style="margin-bottom:8px;flex-wrap:wrap;gap:8px">
    <h3 style="margin:0">🥅 Серия послематчевых пенальти: ${__cliCtx.e(f.homeName)} ${f.pen.hg} : ${f.pen.ag} ${__cliCtx.e(f.awayName)}</h3>
    <span class="tag" style="background:#fef08a;color:#713f12;font-weight:700">Победитель: ${__cliCtx.e(f.pen.winner === 'home' ? f.homeName : f.awayName)}</span>
  </div>
  <div style="display:grid;gap:6px">
    ${f.pen.kicks.map((k: any) => `<div style="display:flex;align-items:flex-start;gap:8px;padding:6px 8px;border-radius:6px;background:${k.scored ? '#f0fdf4' : '#fef2f2'};border:1px solid ${k.scored ? '#bbf7d0' : '#fecaca'};font-size:13px">
      <span style="flex-shrink:0">${k.scored ? '✅' : k.outcome === 'saved' ? '🧤' : '❌'}</span>
      <div style="flex:1;min-width:0">
        <div><b>Удар ${k.round} · ${__cliCtx.e(k.teamName)}</b> — <b>${__cliCtx.e(k.takerName)}</b> <span class="muted">(вр. ${__cliCtx.e(k.gkName)})</span> · <b>${k.scoreAfter[0]}:${k.scoreAfter[1]}</b></div>
        <div class="small muted">${__cliCtx.e(k.text)}</div>
      </div>
    </div>`).join('')}
  </div>
</div>` : ''}
${!f.tech && motm && motmPlayer ? `
<div class="motm-hero">
  <div class="row sp" style="gap:10px">
    <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap">
      <span class="motm-badge">⭐ Игрок матча (MOTM)</span>
      ${motmTeamLogo ? `<img class="t-logo md" src="${motmTeamLogo}" alt=""/>` : ''}
      <b style="font-size:16px">${__cliCtx.e(motmPlayer.name)}</b>
      <span class="tag">${__cliCtx.e(motmPlayer.pos)} · ${__cliCtx.e(motmPlayer.team || motmPlayer.teamName || '')}</span>
    </div>
    <div class="motm-rating" title="Оценка за матч">${motmPlayer.rating != null ? motmPlayer.rating : '—'}</div>
  </div>
  <div style="margin-top:8px;font-size:13.5px;color:var(--ink)">${__cliCtx.e(motm.headline || motm.interview?.headline || '')}</div>
</div>` : ''}
<div class="tabs" id="mt">${[['live', 'Трансляция'], ['stats', 'Статистика'], ['lineups', 'Составы'], ['h2h', 'Последние встречи'], ...(!f.tech && (M.interviews || motm || f.status === 'live' || f.status === 'done') ? [['interview', '🎙️ Интервью и MOTM']] : []), ...(__cliCtx.S.me?.role === 'admin' ? [['admin', 'Админ']] : [])].map(([k, t]: any) => `<button data-k="${k}" class="${k === mtab ? 'on' : ''}">${t}</button>`).join('')}</div>
<div id="mbody"></div>`;

  const bBack = app.querySelector('#btn-back');
  if (bBack) {
    bBack.onclick = (ev: any) => {
      ev.preventDefault();
      if (__cliCtx.PREV_HASH && __cliCtx.PREV_HASH !== location.hash && !__cliCtx.PREV_HASH.startsWith('#/match/')) {
        location.hash = __cliCtx.PREV_HASH;
      } else if (f.comp) {
        location.hash = `#/fixtures/${f.comp}`;
      } else {
        location.hash = '#/';
      }
    };
  }

  if (!window.__RPL_STADIUM_ACT__) {
    __cliCtx.ensureStadiumAct().then((sa: any) => {
      const host = app.querySelector('#sa_match_strip_host');
      if (host && host.isConnected) host.innerHTML = sa.renderMatchdaySummaryStrip(M);
    }).catch(() => {});
  }

  const mtEl = __cliCtx.$('#mt');
  if (mtEl) mtEl.onclick = (ev: any) => {
    const k = ev.target?.closest?.('button[data-k]')?.dataset?.k;
    if (k) {
      mtab = k;
      document.querySelectorAll('#mt button').forEach((b: any) => b.classList.toggle('on', b.dataset.k === k));
      paintMatch();
    }
  };
  const bStart = app.querySelector('#btn_start_match');
  if (bStart) {
    bStart.onclick = async () => {
      bStart.disabled = true;
      const r = await __cliCtx.act(() => __cliCtx.api('/admin/run', { fid: f.id }), (r: any) => r.full ? 'Матч запущен, идёт подготовка' : 'Счёт готов');
      if (r) pgMatch(document.getElementById('app'), id); else bStart.disabled = false;
    };
  }
  const bEdSched = app.querySelector('#btn_edit_match_schedule');
  if (bEdSched) {
    bEdSched.onclick = () => {
      window.openMatchScheduleModal?.(f, () => drawMatch(document.getElementById('app'), id));
    };
  }
  const bEdRefs = app.querySelector('#btn_edit_match_referees');
  if (bEdRefs) {
    bEdRefs.onclick = () => {
      window.openMatchRefereeModal?.(f, () => drawMatch(document.getElementById('app'), id));
    };
  }
  const bEdComm = app.querySelector('#btn_edit_match_commentator');
  if (bEdComm) {
    bEdComm.onclick = () => {
      window.openMatchCommentatorModal?.(f, () => drawMatch(document.getElementById('app'), id));
    };
  }
  const bTechDefeat = app.querySelector('#btn_tech_defeat_match');
  if (bTechDefeat) {
    bTechDefeat.onclick = () => {
      window.openTechDefeatModal?.(f, () => pgMatch(document.getElementById('app'), id));
    };
  }
  const bToggleMot = app.querySelector('#btn_toggle_mot_match');
  if (bToggleMot) {
    bToggleMot.onclick = async () => {
      bToggleMot.disabled = true;
      const mode = isMot ? (f.matchOfTheTourManual === true ? 'auto' : 'exclude') : 'pin';
      const r = await __cliCtx.act(
        () => __cliCtx.api('/admin/match-of-the-tour', { id: f.id, mode }),
        () => mode === 'pin' ? 'Матч назначен главным матчем тура!' : mode === 'auto' ? 'Возвращён автовыбор матча тура' : 'Статус матча тура пересчитан для тура'
      );
      if (r) pgMatch(document.getElementById('app'), id); else bToggleMot.disabled = false;
    };
  }
  paintMatch();
}
function paintMatch() {
  const f = M.fixture, id = f.id;
  __cliCtx.$('#sc') && (__cliCtx.$('#sc').textContent = f.hg == null ? '—' : f.hg + ' : ' + f.ag);
  const isVarConcluded = (t: any) => /(?:решени[ея]\s+принят|вердикт|окончательн[а-яё]*\s+решени|отмен[её]н|отменя[ею]т|не\s+засчитан|не\s+засчитыва|подтвержд|засчитан|в\s+силе|назначен\s+пенальти|пенальти\s+назначен|пенальти\s+не\s+будет|нет\s+пенальти|указ[аы]вает\s+на\s+точку|став[ия]т\s+на\s+точку|игра\s+продолж|спорный\s+мяч|красная\s+отмен|красную\s+карточку\s+отмен|оста[её]т[а-яё]*\s+первоначальн|гол\s+засчитан|нет\s+гола)/i.test(t || '');
  const isComplexTxt = (t: any) => /(?:монит|экран|бровк|лини[ияюей]|миллиметр|погранич|сложн|спорн|красн|удален|пенальти|рукой|игр[аеу]\s+рукой|долг|затягива|офсайд|напряжен)/i.test(t || '');
  let isOngoingVar = false, isComplexVar = false;
  if (f.status === 'live' && evs.length) {
    const endT = (evs[evs.length - 1].min || 0) * 60 + (evs[evs.length - 1].sec || 0);
    for (let idx = evs.length - 1; idx >= Math.max(0, evs.length - 8); idx--) {
      const ev = evs[idx];
      const dt = endT - ((ev.min || 0) * 60 + (ev.sec || 0));
      if (dt > 360 || ev.min < 0) break;
      if (['goal', 'own_goal', 'penalty', 'offside', 'red', 'ref_error', 'kickoff', 'halftime', 'fulltime'].includes(ev.type)) break;
      if (ev.type === 'var' && isVarConcluded(ev.text)) break;
      if (isComplexTxt(ev.text)) isComplexVar = true;
      if (ev.type === 'var' || ev.varPause) {
        isOngoingVar = true;
        if (idx < evs.length - 1 && evs[idx + 1]?.type === 'var') isComplexVar = true;
      } else if (!['commentator_intro', 'crowd', 'tactical_note', 'verbal_warning', 'highlight', 'fact'].includes(ev.type)) {
        break;
      }
    }
  }
  const subEl = __cliCtx.$('#sub');
  if (subEl && f.status === 'live') {
    subEl.innerHTML = isOngoingVar
      ? `<span class="live-dot"></span>Идёт матч · 📺 ${isComplexVar ? 'Сложная проверка ВАР…' : 'Идёт проверка ВАР…'}`
      : '<span class="live-dot"></span>Идёт матч';
  }
  const b = __cliCtx.$('#mbody');
  if (!b) return;

  if (mtab === 'live') {
    if (!evs.length) {
      if (f.tech) {
        b.innerHTML = `<div class="panel" style="background:#fef2f2;border:1px solid #fecaca;color:#991b1b;padding:14px 16px"><b>🚫 Техническое поражение (${f.hg}:${f.ag})</b>${f.note ? `<div style="margin-top:6px;font-size:13.5px">${__cliCtx.e(f.note)}</div>` : ''}</div>`;
        return;
      }
      b.innerHTML = `<div class="empty panel">${f.status === 'scheduled' ? 'Трансляция начнётся, когда матч будет запущен.' : 'Ждём первые события…'}</div>`;
      return;
    }
    const varBanner = isOngoingVar
      ? `<div class="var-live-banner ${isComplexVar ? 'complex' : ''}"><span class="var-live-dot"></span><div><b>📺 ${isComplexVar ? 'СЛОЖНАЯ ПРОВЕРКА ВАР' : 'ИДЁТ ПРОВЕРКА ВАР'}</b> · ${isComplexVar ? 'Арбитры изучают сложный эпизод (линии / монитор), напряжение растёт — ждём официального решения…' : 'Видеоассистенты проверяют эпизод — ждём решения арбитра…'}</div></div>`
      : '';
    b.innerHTML = varBanner + '<div class="panel">' + [...evs].map((x: any, chronoIdx: number) => {
      const prevChrono = chronoIdx > 0 ? evs[chronoIdx - 1] : null;
      const isGoal = x.type === 'goal' || x.type === 'own_goal' || x.type === 'pen_shootout_goal';
      const isFact = x.type === 'fact';
      const cls = isGoal ? 'goal' : (x.type === 'red' || x.type === 'pen_shootout_miss') ? 'red' : isFact ? 'fact' : ['yellow', 'injury', 'penalty', 'sub', 'pen_shootout_start', 'pen_shootout_save', 'var', 'ref_error', 'highlight', 'incident', 'halftime', 'fulltime'].includes(x.type) || x.disallowedGoal || x.varPause ? 'key' : ['commentator_intro', 'tactical_note', 'stat_display'].includes(x.type) ? 'commentary' : '';
      const tLogo = x.team === 'home' ? (f.homeLogo || __cliCtx.teamLogo(f.home)) : (x.team === 'away' ? (f.awayLogo || __cliCtx.teamLogo(f.away)) : null);
      const evIcon = __cliCtx.EVI[x.type] || '·';
      const EVENT_LABELS: Record<string, string> = {
        yellow: '🟨 Жёлтая карточка',
        red: '🟥 Удаление',
        sub: '🔁 Замена',
        var: '📺 Проверка ВАР',
        injury: '🚑 Травма',
        offside: '🚫 Офсайд',
        corner: '🚩 Угловой',
        penalty: '🎯 Пенальти',
        ref_error: '🧑‍⚖️ Ошибка арбитра'
      };
      const scoreBadge = (x.type === 'goal' || x.type === 'own_goal')
        ? `<div class="pl"><b>${x.type === 'own_goal' ? '⚽ АВТОГОЛ' : '⚽ ГОЛ'} · ${x.score[0]}:${x.score[1]}</b></div>`
        : String(x.type || '').startsWith('pen_shootout_') && Array.isArray(x.penScore)
          ? `<div class="pl"><b>${x.type === 'pen_shootout_goal' ? '✅ ЗАБИТ' : x.type === 'pen_shootout_save' ? '🧤 СЕЙВ ВРАТАРЯ' : '❌ ПРОМАХ'} · серия ${x.penScore[0]}:${x.penScore[1]}</b></div>`
          : x.disallowedGoal && Array.isArray(x.score)
            ? `<div class="pl"><b style="color:var(--red)">🚫 ГОЛ ОТМЕНЁН · счёт ${x.score[0]}:${x.score[1]}</b></div>`
            : (x.type === 'halftime' || x.type === 'fulltime') && Array.isArray(x.score)
              ? `<div class="pl"><b>${x.type === 'halftime' ? '⏸ Перерыв' : '🏁 Итог'} · ${x.score[0]}:${x.score[1]}</b></div>`
              : '';
      const typeNote = isFact
        ? `<span class="ev-type-note">📖 Факт эфира${x.speaker ? ' · ' + __cliCtx.e(x.speaker) : ''}</span>`
        : x.type === 'verbal_warning'
          ? '<span class="ev-type-note warn-note">☝️ Устное внушение арбитра</span>'
          : EVENT_LABELS[x.type]
            ? `<span class="ev-type-note ${x.type === 'red' ? 'red-note' : x.type === 'sub' ? 'sub-note' : 'warn-note'}">${EVENT_LABELS[x.type]}</span>`
            : '';
      const prevDt = prevChrono ? Math.abs(((Number(x.min) || 0) * 60 + (Number(x.sec) || 0)) - ((Number(prevChrono.min) || 0) * 60 + (Number(prevChrono.sec) || 0))) : 999;
      const sameConsecutiveSpeaker = !!(prevChrono && x.speaker && prevChrono.speaker === x.speaker && prevDt <= 15);
      const speakerHtml = (!isFact && x.speaker && !sameConsecutiveSpeaker) ? `<span class="ev-speaker">🎙️ ${__cliCtx.e(x.speaker)}:</span>` : '';
      let evTextClean = String(x.text || '');
      if (x.speaker) {
        const spEsc = String(x.speaker).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        evTextClean = evTextClean.replace(new RegExp(`^\\s*${spEsc}\\s*[:—\\-]\\s*`, 'i'), '').trim();
      }
      const timeLabel = x.penKickLabel ? __cliCtx.e(x.penKickLabel) : (x.min < 0 ? 'до матча' : fmtEvT(x));
      const personBadge = x.person ? `<div class="pl">👔 ${__cliCtx.e(x.person)} <span class="muted small">(${x.role === 'head' ? 'гл. тренер' : 'тренерский штаб'})</span></div>` : '';
      const benchBadge = x.benchCard ? ' <span class="tag" style="font-size:10.5px;background:#f1f5f9;color:#475569;border-color:#cbd5e1">со скамейки</span>' : '';
      let playersLine = '';
      if (!isFact && !['lineup', 'warmup', 'walkout', 'anthem'].includes(x.type) && Array.isArray(x.players) && x.players.length) {
        if (x.type === 'sub') {
          const inP = x.players[0];
          const outP = x.players[1];
          if (inP && outP) {
            playersLine = `<div class="pl">⬆️ <b>${__cliCtx.e(inP)}</b> <span class="muted">вместо</span> ⬇️ ${__cliCtx.e(outP)}${benchBadge}</div>`;
          } else if (inP) {
            playersLine = `<div class="pl">⬆️ Выходит: <b>${__cliCtx.e(inP)}</b>${benchBadge}</div>`;
          } else if (outP) {
            playersLine = `<div class="pl">⬇️ Уходит: ${__cliCtx.e(outP)}${benchBadge}</div>`;
          }
        } else if (x.type === 'goal' && x.players.length >= 2) {
          playersLine = `<div class="pl">⚽ <b>${__cliCtx.e(x.players[0])}</b> <span class="muted">(пас: ${__cliCtx.e(x.players.slice(1).join(', '))})</span>${benchBadge}</div>`;
        } else {
          playersLine = `<div class="pl">${__cliCtx.e(x.players.join(', '))}${benchBadge}</div>`;
        }
      } else if (x.benchCard) {
        playersLine = `<div class="pl">${benchBadge}</div>`;
      }
      return `<div class="ev ${cls}">
        <div class="m">${timeLabel}</div>
        <div class="ev-mark"><span class="ev-ic" title="${__cliCtx.e(x.type || '')}">${evIcon}</span>${tLogo ? `<img class="t-logo ev-tm" src="${tLogo}" alt=""/>` : ''}</div>
        <div>${typeNote}${speakerHtml}${__cliCtx.e(evTextClean)}${personBadge}${playersLine}${scoreBadge}</div>
      </div>`;
    }).reverse().join('') + '</div>';
  } else if (mtab === 'stats') {
    if (f.tech) {
      b.innerHTML = `<div class="panel" style="background:#fef2f2;border:1px solid #fecaca;color:#991b1b;padding:14px 16px"><b>🚫 Техническое поражение (${f.hg}:${f.ag})</b><div style="margin-top:6px;font-size:13.5px">${f.note ? __cliCtx.e(f.note) : 'Матч не состоялся на поле, статистика игроков и команд не начислялась.'}</div></div>`;
      return;
    }
    const s = M.stats;
    if (!s || !s.teams) { b.innerHTML = '<div class="empty panel">Статистика появится после начала матча.</div>'; return; }
    const H = s.teams.home, A = s.teams.away;
    const bar = (n: any, h: any, a: any) => {
      const t = (+h + +a) || 1;
      return `<div class="bar2"><div class="v">${h}</div><div><div class="c">${n}</div><div class="bb"><i style="width:${h / t * 100}%"></i><i style="width:${a / t * 100}%"></i></div></div><div class="v">${a}</div></div>`;
    };
    const pl = Object.entries(s.players).map(([pid, p]: any) => ({ ...p, id: p.id || pid })).sort((a: any, b: any) => b.min - a.min);
    const plById = Object.fromEntries(pl.map((p: any) => [p.id, p]));
    const getRatingEntry = (pid: any, pObj: any) => {
      if (M.ratings && !Array.isArray(M.ratings) && M.ratings[pid]) return M.ratings[pid];
      if (Array.isArray(M.ratings)) {
        const hit = M.ratings.find((r: any) => (r.playerId || r.id) === pid || (pObj?.n && r.name === pObj.n));
        if (hit) return hit;
      }
      return null;
    };
    const getRatNum = (pid: any, pObj: any) => {
      const rEntry = getRatingEntry(pid, pObj);
      const rawRat = rEntry?.rating ?? pObj?.rating;
      return rawRat !== undefined && rawRat !== null && rawRat !== '' && Number.isFinite(Number(rawRat)) ? Number(rawRat) : null;
    };
    const isMotmPid = (pid: any, pName: any) => !!(M.motm && ((M.motm.player?.id && M.motm.player.id === pid) || (M.motm.pid && M.motm.pid === pid) || (M.motm.playerId && M.motm.playerId === pid) || (M.motm.name && pName && M.motm.name === pName)));
    const ratColorTag = (ratNum: any) => ratNum !== null ? (ratNum >= 8.0 ? 'background:#ffd700;color:#3f2e00' : (ratNum >= 7.0 ? 'background:#e3f4e8;color:#0d5929' : (ratNum < 6.0 ? 'background:#ffebee;color:#b71c1c' : 'background:var(--soft)'))) : 'background:var(--soft);color:var(--muted)';
    const ratPitchBg = (ratNum: any) => ratNum === null ? '#64748b' : (ratNum >= 8.5 ? '#0284c7' : (ratNum >= 7.5 ? '#16a34a' : (ratNum >= 7.0 ? '#65a30d' : (ratNum >= 6.3 ? '#d97706' : '#dc2626'))));
    let playerSectionHtml = '';
    if (mStatsView === 'table') {
      playerSectionHtml = `<div class="panel wrap"><table><thead><tr><th class="l">Игрок</th><th>Оценка</th><th>Мин</th><th>Г</th><th>П</th><th>Уд</th><th>xG</th><th>Отб</th><th>Сейвы</th><th>Фолы</th><th>ЖК</th><th>КК</th></tr></thead><tbody>${pl.map((p: any) => {
        const rEntry = getRatingEntry(p.id, p);
        const ratNum = getRatNum(p.id, p);
        const rat = ratNum !== null ? ratNum.toFixed(1) : '—';
        const isMotm = isMotmPid(p.id, p.n);
        return `<tr><td class="l">${isMotm ? '⭐ ' : ''}<b>${__cliCtx.e(p.n)}</b> <span class="muted small">${p.side === 'home' ? __cliCtx.e(M.fixture.homeName) : __cliCtx.e(M.fixture.awayName)}</span></td><td><span class="tag" style="font-weight:700;${ratColorTag(ratNum)}"${rEntry?.reason ? ` title="${__cliCtx.e(rEntry.reason)}"` : ''}>${rat}</span></td><td>${p.min === 0 && (p.yc > 0 || p.rc > 0 || p.benchCard) ? '<span class="muted">0 (скам.)</span>' : p.min}</td><td>${p.g}</td><td>${p.a}</td><td>${p.sh}</td><td>${p.xg}</td><td>${p.tk}</td><td>${p.sv}</td><td>${p.ff}/${p.fa}</td><td>${p.yc}</td><td>${p.rc}</td></tr>`;
      }).join('')}</tbody></table></div>`;
    } else if (mStatsView === 'pitch') {
      const subOutMin: any = {};
      const subInMin: any = {};
      for (const ev of (evs || [])) {
        if (ev?.type === 'sub') {
          if (ev.pids?.[0]) subInMin[ev.pids[0]] = ev.min;
          if (ev.pids?.[1]) subOutMin[ev.pids[1]] = ev.min;
        }
      }
      const splitFormationRows = (starters: any, formation: any, reverseRows: any) => {
        const list = [...(starters || [])];
        if (!list.length) return [];
        const poolMap: any = {};
        const pseudoSlots: any = [];
        const pidList: any = [];
        list.forEach((lp: any, idx: any) => {
          const key = String(lp?.id || idx);
          pidList.push(key);
          poolMap[key] = {
            pos: __cliCtx.clientNormPos(lp?.pos || 'ЦП'),
            altPositions: Array.isArray(lp?.altPositions) ? lp.altPositions : undefined
          };
          if (lp?.slotPos) pseudoSlots.push({ pid: key, slot: lp.slotPos });
        });
        const hasValidExplicitSlots =
          pseudoSlots.length === list.length &&
          !__cliCtx.clientAreExplicitSlotsCorrupted(pseudoSlots, pidList, formation, poolMap);

        let ordered = list;
        if (!hasValidExplicitSlots && typeof __cliCtx.clientFormationSlots === 'function' && typeof __cliCtx.clientMatchStartersToSlots === 'function') {
          const slotList = __cliCtx.clientFormationSlots(formation, list.length);
          if (slotList.length === list.length) {
            const matched = __cliCtx.clientMatchStartersToSlots(slotList, pidList, poolMap);
            ordered = matched.map((m: any) => {
              const origIdx = pidList.indexOf(m.pid);
              const orig = (origIdx >= 0 ? list[origIdx] : null) || list[m.idx];
              return orig ? { ...orig, _pitchSlot: m.slotPos } : orig;
            }).filter(Boolean);
          }
        }
        const grouped = typeof __cliCtx.clientGroupPitchNodes === 'function'
          ? __cliCtx.clientGroupPitchNodes(ordered, formation, (lp: any) => (hasValidExplicitSlots ? lp.slotPos : lp._pitchSlot) || lp.slotPos || lp.pos)
          : null;
        const rows = grouped ? grouped.rowsBottomToTop : [ordered];
        return reverseRows ? [...rows].reverse() : rows;
      };
      const buildSideData = (side: any) => {
        const lu = M.lineups?.[side] || {};
        let starters = Array.isArray(lu.starters) && lu.starters.length ? lu.starters : [];
        let bench = Array.isArray(lu.bench) && lu.bench.length ? lu.bench : [];
        if (!starters.length) {
          const sidePls = pl.filter((x: any) => x.side === side);
          starters = sidePls.filter((x: any) => x.started !== false).slice(0, 11).map((x: any) => ({ id: x.id, name: x.n, pos: x.pos || 'ЦП' }));
          bench = sidePls.filter((x: any) => !starters.some((st: any) => st.id === x.id)).map((x: any) => ({ id: x.id, name: x.n, pos: x.pos || 'ЦП' }));
        }
        return {
          name: lu.name || (side === 'home' ? M.fixture.homeName : M.fixture.awayName),
          logo: side === 'home' ? (M.fixture.homeLogo || __cliCtx.teamLogo(M.fixture.home)) : (M.fixture.awayLogo || __cliCtx.teamLogo(M.fixture.away)),
          formation: lu.formation || '4-3-3',
          captain: lu.roles?.captain || null,
          starters,
          bench
        };
      };
      const homeD = buildSideData('home');
      const awayD = buildSideData('away');
      const allLineupPlayers = [...homeD.starters, ...homeD.bench, ...awayD.starters, ...awayD.bench];

      const shortName = (full: any) => {
        const parts = String(full || '').trim().split(/\s+/);
        if (parts.length <= 1) return parts[0] || '';
        return parts[parts.length - 1];
      };

      const renderPitchNode = (lp: any, side: any, isCap: any) => {
        const pid = lp.id;
        const pStat = plById[pid] || { id: pid, n: lp.name, side, min: 0, g: 0, a: 0, sh: 0, xg: 0, tk: 0, sv: 0, ff: 0, fa: 0, yc: 0, rc: 0 };
        const ratNum = getRatNum(pid, pStat);
        const rat = ratNum !== null ? ratNum.toFixed(1) : '—';
        const motm = isMotmPid(pid, pStat.n || lp.name);
        const natPos = lp.pos || pStat.pos || 'ИГР';
        const posLabel = lp.slotPos || lp._pitchSlot || natPos;
        const isGk = posLabel === 'ВР' || posLabel === 'GK';
        const outM = subOutMin[pid];
        const goalsHtml = pStat.g > 0 ? `<span class="m-pitch-pill-ico" title="Голы: ${pStat.g}">⚽${pStat.g > 1 ? pStat.g : ''}</span>` : '';
        const astHtml = pStat.a > 0 ? `<span class="m-pitch-pill-ico" title="Передачи: ${pStat.a}">🎯${pStat.a > 1 ? pStat.a : ''}</span>` : '';
        const cardsHtml = `${pStat.rc > 0 ? '<span class="m-pitch-pill-ico" style="background:#dc2626;color:#fff" title="Красная карточка">🟥</span>' : (pStat.yc > 0 ? '<span class="m-pitch-pill-ico" style="background:#fef08a;color:#713f12" title="Жёлтая карточка">🟨</span>' : '')}`;
        const subBadge = outM != null ? `<span class="m-pitch-ev-br" title="Заменён на ${outM}'">🔻${outM}'</span>` : '';
        const posTitle = natPos && posLabel !== natPos ? `${posLabel}, родная: ${natPos}` : posLabel;
        return `<div class="m-pitch-node ${mStatsSelPid === pid ? 'sel' : ''}" data-mstats-pid="${__cliCtx.e(pid)}" title="${__cliCtx.e(lp.name || pStat.n)} (${__cliCtx.e(posTitle)})">
          <div class="m-pitch-avatar">
            <div class="m-pitch-circle ${side} ${isGk ? 'gk' : ''}">
              <span>${__cliCtx.e(posLabel)}</span>
              ${isCap ? '<span class="m-pitch-circle-num">© КАП</span>' : ''}
            </div>
            <div class="m-pitch-rating" style="background:${ratPitchBg(ratNum)}${motm ? ';border-color:#ffd700' : ''}">${motm ? '⭐' : ''}${rat}</div>
            ${(goalsHtml || astHtml) ? `<div class="m-pitch-ev-tl">${goalsHtml}${astHtml}</div>` : ''}
            ${cardsHtml ? `<div class="m-pitch-ev-bl">${cardsHtml}</div>` : ''}
            ${subBadge}
          </div>
          <div class="m-pitch-name">${__cliCtx.e(shortName(lp.name || pStat.n))}</div>
        </div>`;
      };

      const homeRows = splitFormationRows(homeD.starters, homeD.formation, false);
      const awayRows = splitFormationRows(awayD.starters, awayD.formation, true);

      const renderBenchSide = (d: any, side: any) => {
        const subbedFromStats = pl.filter((x: any) => x.side === side && !d.starters.some((st: any) => st.id === x.id) && !d.bench.some((bn: any) => bn.id === x.id));
        const benchAll = [...d.bench, ...subbedFromStats.map((x: any) => ({ id: x.id, name: x.n, pos: x.pos || 'ИГР' }))];
        return `<div class="m-pitch-bench-card">
          <div class="row" style="gap:6px;margin-bottom:4px">
            ${d.logo ? `<img class="t-logo" src="${d.logo}" alt=""/>` : ''}
            <b>${__cliCtx.e(d.name)} · Запасные</b>
          </div>
          ${benchAll.length ? benchAll.map((bp: any) => {
            const pid = bp.id;
            const pStat = plById[pid];
            const ratNum = pStat ? getRatNum(pid, pStat) : null;
            const rat = ratNum !== null ? ratNum.toFixed(1) : '—';
            const inM = subInMin[pid];
            const didPlay = !!(pStat && pStat.min > 0) || inM != null;
            const badges: any = [];
            if (inM != null) badges.push(`🔼 ${inM}'`);
            if (pStat?.g > 0) badges.push(`⚽${pStat.g}`);
            if (pStat?.a > 0) badges.push(`🎯${pStat.a}`);
            if (pStat?.yc > 0) badges.push('🟨');
            if (pStat?.rc > 0) badges.push('🟥');
            return `<div class="m-pitch-bench-item ${mStatsSelPid === pid ? 'sel' : ''}" data-mstats-pid="${__cliCtx.e(pid)}" style="${didPlay ? '' : 'opacity:0.65'}">
              <div style="min-width:0">
                <div><span class="tag" style="font-size:10.5px;margin-right:4px">${__cliCtx.e(bp.pos || pStat?.pos || 'ИГР')}</span><b>${__cliCtx.e(bp.name)}</b></div>
                <div class="small muted">${didPlay ? `${pStat?.min || 0}'${badges.length ? ' · ' + badges.join(' · ') : ''}` : (badges.length ? `На скамейке · ${badges.join(' · ')}` : 'Не выходил на поле')}</div>
              </div>
              <span class="tag" style="font-weight:800;color:#fff;border:0;background:${ratPitchBg(ratNum)}">${rat}</span>
            </div>`;
          }).join('') : '<div class="muted small">Нет данных по запасным</div>'}
        </div>`;
      };

      let selDetailHtml = '';
      if (mStatsSelPid) {
        const sp = plById[mStatsSelPid];
        const lp = allLineupPlayers.find((x: any) => x.id === mStatsSelPid);
        const sName = sp?.n || lp?.name || mStatsSelPid;
        const rEntry = sp ? getRatingEntry(mStatsSelPid, sp) : null;
        const ratNum = sp ? getRatNum(mStatsSelPid, sp) : null;
        const motm = isMotmPid(mStatsSelPid, sName);
        selDetailHtml = `<div class="m-pitch-detail">
          <div class="row sp" style="margin-bottom:8px">
            <div class="row" style="gap:8px">
              <b>${motm ? '⭐ ' : ''}${__cliCtx.e(sName)}</b>
              <span class="tag">${__cliCtx.e(lp?.slotPos || lp?.pos || sp?.pos || 'ИГР')}</span>
              <span class="tag" style="font-weight:800;color:#fff;border:0;background:${ratPitchBg(ratNum)}">${ratNum !== null ? ratNum.toFixed(1) : '—'}</span>
            </div>
            <button type="button" class="btn alt sm" id="mstats_close_det">✕</button>
          </div>
          ${rEntry?.reason ? `<div class="small muted" style="margin-bottom:8px">📝 <i>${__cliCtx.e(rEntry.reason)}</i></div>` : ''}
          ${sp ? `<div class="row" style="gap:8px;flex-wrap:wrap;font-size:13px">
            <span class="tag">⏱️ Мин: <b>${sp.min}</b></span>
            <span class="tag">⚽ Голы: <b>${sp.g}</b></span>
            <span class="tag">🎯 Пасы: <b>${sp.a}</b></span>
            <span class="tag">💥 Удары: <b>${sp.sh}</b> (xG ${sp.xg})</span>
            <span class="tag">🛡 Отборы: <b>${sp.tk}</b></span>
            <span class="tag">🧤 Сейвы: <b>${sp.sv}</b></span>
            <span class="tag">✋ Фолы: <b>${sp.ff}/${sp.fa}</b></span>
            <span class="tag">🟨/🟥: <b>${sp.yc}/${sp.rc}</b></span>
          </div>` : '<div class="muted small">Игрок не принимал участия в матче.</div>'}
        </div>`;
      }

      playerSectionHtml = `<div class="m-pitch-wrap">
        <div class="m-pitch-header">
          <div class="m-pitch-team-hdr">
            ${homeD.logo ? `<img class="t-logo" src="${homeD.logo}" alt=""/>` : ''}
            <span>${__cliCtx.e(homeD.name)}</span>
            <span class="m-pitch-fm">${__cliCtx.e(homeD.formation)}</span>
          </div>
          <div class="muted small">Нажмите на игрока для подробной статистики</div>
          <div class="m-pitch-team-hdr">
            <span class="m-pitch-fm">${__cliCtx.e(awayD.formation)}</span>
            <span>${__cliCtx.e(awayD.name)}</span>
            ${awayD.logo ? `<img class="t-logo" src="${awayD.logo}" alt=""/>` : ''}
          </div>
        </div>
        <div class="m-pitch-board">
          <div class="m-pitch-line-mid"></div>
          <div class="m-pitch-circle-mid"></div>
          <div class="m-pitch-box-top"></div>
          <div class="m-pitch-box-bot"></div>
          <div class="m-pitch-half home">
            ${homeRows.map((row: any) => `<div class="m-pitch-row">${row.map((lp: any) => renderPitchNode(lp, 'home', homeD.captain === lp.id)).join('')}</div>`).join('')}
          </div>
          <div class="m-pitch-half away">
            ${awayRows.map((row: any) => `<div class="m-pitch-row">${row.map((lp: any) => renderPitchNode(lp, 'away', awayD.captain === lp.id)).join('')}</div>`).join('')}
          </div>
        </div>
        ${selDetailHtml}
        <div class="m-pitch-bench-grid">
          ${renderBenchSide(homeD, 'home')}
          ${renderBenchSide(awayD, 'away')}
        </div>
      </div>`;
    } else if (mStatsView === 'shots') {
      const shotMap = s.shotMap || { shots: [], goalkeepers: { home: [], away: [] }, zones: { home: {}, away: {} } };
      const allShots = Array.isArray(shotMap.shots) ? shotMap.shots : [];
      const hName = M.fixture.homeName || 'Хозяева';
      const aName = M.fixture.awayName || 'Гости';
      const hLogo = M.fixture.homeLogo || __cliCtx.teamLogo(M.fixture.home);
      const aLogo = M.fixture.awayLogo || __cliCtx.teamLogo(M.fixture.away);

      const teamFiltered = allShots.filter((sh: any) => mShotSide === 'all' || sh.side === mShotSide);
      const filteredShots = teamFiltered.filter((sh: any) => mShotOutcome === 'all' || sh.outcome === mShotOutcome);
      const cntSideHome = allShots.filter((sh: any) => sh.side === 'home').length;
      const cntSideAway = allShots.filter((sh: any) => sh.side === 'away').length;
      const cntGoal = teamFiltered.filter((sh: any) => sh.outcome === 'goal').length;
      const cntSave = teamFiltered.filter((sh: any) => sh.outcome === 'save').length;
      const cntPost = teamFiltered.filter((sh: any) => sh.outcome === 'post').length;
      const cntMiss = teamFiltered.filter((sh: any) => sh.outcome === 'miss' || sh.outcome === 'blocked').length;

      const selectedShot = filteredShots.find((sh: any) => sh.id === mShotSelId) || allShots.find((sh: any) => sh.id === mShotSelId) || null;

      const outcomeMeta = (sh: any) => {
        if (sh.outcome === 'goal') return { color: '#22c55e', stroke: '#fef08a', ico: '⚽', label: 'Гол', badgeBg: '#dcfce7', badgeFg: '#166534' };
        if (sh.outcome === 'save') {
          const hero = sh.saveDifficulty === 'heroic';
          return {
            color: hero ? '#0ea5e9' : '#38bdf8',
            stroke: hero ? '#ffd700' : '#ffffff',
            ico: hero ? '🔥🧤' : '🧤',
            label: hero ? 'Топ-сейв' : (sh.saveDifficulty === 'hard' ? 'Сложный сейв' : 'Сейв'),
            badgeBg: hero ? '#e0f2fe' : '#f0f9ff',
            badgeFg: '#075985'
          };
        }
        if (sh.outcome === 'post') return { color: '#f59e0b', stroke: '#ffffff', ico: '🥅', label: 'Каркас', badgeBg: '#fef3c7', badgeFg: '#92400e' };
        if (sh.outcome === 'blocked') return { color: '#94a3b8', stroke: '#ffffff', ico: '🛡', label: 'Заблокирован', badgeBg: '#f1f5f9', badgeFg: '#475569' };
        return { color: '#ef4444', stroke: '#ffffff', ico: '↗', label: 'Мимо', badgeBg: '#fee2e2', badgeFg: '#991b1b' };
      };

      const renderShapeMarker = (cx: any, cy: any, r: any, side: any, color: any, stroke: any, sw: any, isSelected: any, isDimmed: any) => {
        const op = isDimmed ? 0.25 : 0.94;
        const halo = isSelected ? `<circle cx="${cx}" cy="${cy}" r="${(r + 5).toFixed(1)}" fill="none" stroke="#ffd700" stroke-width="2.5" stroke-dasharray="3 2"/>` : '';
        if (side === 'away') {
          const pts = `${cx},${(cy - r).toFixed(1)} ${(cx + r).toFixed(1)},${cy} ${cx},${(cy + r).toFixed(1)} ${(cx - r).toFixed(1)},${cy}`;
          return `${halo}<polygon points="${pts}" fill="${color}" fill-opacity="${op}" stroke="${stroke}" stroke-width="${sw}"/>`;
        }
        return `${halo}<circle cx="${cx}" cy="${cy}" r="${r.toFixed(1)}" fill="${color}" fill-opacity="${op}" stroke="${stroke}" stroke-width="${sw}"/>`;
      };

      // Pitch SVG (attacking half: Goal at top y=22, x=12..328)
      const pitchMarkersSvg = filteredShots.map((sh: any) => {
        const px = +(12 + (Number(sh.pitchX || 50) / 100) * 316).toFixed(1);
        const py = +(22 + (Number(sh.pitchY || 20) / 100) * 204).toFixed(1);
        const r = Math.min(11.5, Math.max(5.2, 4.4 + Math.sqrt(Number(sh.xg || 0.1)) * 7.2));
        const meta = outcomeMeta(sh);
        const isSel = selectedShot && selectedShot.id === sh.id;
        const isDim = selectedShot && selectedShot.id !== sh.id;
        const gxAim = +(151.7 + ((Number(sh.goalX || 50) - 18) / 64) * 36.6).toFixed(1);
        const ray = isSel ? `<line x1="${px}" y1="${py}" x2="${Math.max(138, Math.min(202, gxAim)).toFixed(1)}" y2="22" stroke="#ffd700" stroke-width="1.8" stroke-dasharray="4 3" opacity="0.9"/>` : '';
        const titleTxt = `${sh.min}' ${sh.shooterName} (${sh.pitchZoneLabel}, xG ${sh.xg}) — ${meta.label}`;
        return `<g class="m-shots-marker" data-shot-sel="${__cliCtx.e(sh.id)}">
          <title>${__cliCtx.e(titleTxt)}</title>
          ${ray}
          ${renderShapeMarker(px, py, isSel ? r + 1.8 : r, sh.side, meta.color, isSel ? '#ffd700' : meta.stroke, isSel ? 2.4 : 1.5, isSel, isDim)}
        </g>`;
      }).join('');

      // Goal Frame SVG (360 x 198; Left post=64.8, Right post=295.2, Crossbar=46.8, Line=159.9)
      const goalMarkersSvg = filteredShots.filter((sh: any) => sh.outcome !== 'blocked').map((sh: any) => {
        const gx = +(Number(sh.goalX ?? 50) * 3.6).toFixed(1);
        const gy = +(Number(sh.goalY ?? 54) * 1.95).toFixed(1);
        const meta = outcomeMeta(sh);
        const isSel = selectedShot && selectedShot.id === sh.id;
        const isDim = selectedShot && selectedShot.id !== sh.id;
        const baseR = sh.outcome === 'save' ? (sh.saveDifficulty === 'heroic' ? 9.5 : 7.8) : (sh.outcome === 'goal' ? 8.2 : 6.4);
        const r = isSel ? baseR + 2 : baseR;
        const titleTxt = `${sh.min}' ${sh.shooterName} → ${sh.goalZoneLabel}${sh.outcome === 'save' ? ` (сейв: ${sh.gkName}, PSxG ${sh.psxg})` : ` (${meta.label})`}`;
        const iconText = sh.outcome === 'save'
          ? `<text x="${gx}" y="${(gy + 3.2).toFixed(1)}" text-anchor="middle" font-size="9.5" style="pointer-events:none;user-select:none">🧤</text>`
          : (sh.outcome === 'goal'
            ? `<text x="${gx}" y="${(gy + 3.2).toFixed(1)}" text-anchor="middle" font-size="9" font-weight="800" fill="#052e16" style="pointer-events:none;user-select:none">⚽</text>`
            : '');
        return `<g class="m-shots-marker" data-shot-sel="${__cliCtx.e(sh.id)}">
          <title>${__cliCtx.e(titleTxt)}</title>
          ${renderShapeMarker(gx, gy, r, sh.side, meta.color, isSel ? '#ffd700' : meta.stroke, isSel ? 2.6 : 1.6, isSel, isDim)}
          ${iconText}
        </g>`;
      }).join('');

      // Pitch Zone Counts for active team filter
      const zCnt = { sixYard: 0, box: 0, outside: 0, setPiece: 0 };
      const zGoals = { sixYard: 0, box: 0, outside: 0, setPiece: 0 };
      for (const sh of filteredShots) {
        const k = (sh.isPenalty || sh.isFreekick) ? 'setPiece' : (sh.pitchZone === 'six_yard' ? 'sixYard' : (String(sh.pitchZone || '').startsWith('outside') ? 'outside' : 'box'));
        zCnt[k]++;
        if (sh.outcome === 'goal') zGoals[k]++;
      }

      // GK Impact Cards
      const renderGkSideCard = (side: any) => {
        const gkList = Array.isArray(shotMap.goalkeepers?.[side]) ? shotMap.goalkeepers[side] : [];
        const tName = side === 'home' ? hName : aName;
        const tLogo = side === 'home' ? hLogo : aLogo;
        const attOpponent = side === 'home' ? 'away' : 'home';
        if (!gkList.length) {
          return `<div class="m-shots-gk-card">
            <div class="row" style="gap:8px">${tLogo ? `<img class="t-logo" src="${tLogo}" alt=""/>` : ''}<b>${__cliCtx.e(tName)} · Вратарь</b></div>
            <div class="muted small">Ударов в створ ворот не было.</div>
          </div>`;
        }
        return gkList.map((gk: any) => {
          const gp = Number(gk.goalsPrevented || 0);
          const gpColor = gp > 0.15 ? '#15803d' : (gp < -0.25 ? '#b91c1c' : 'var(--ink)');
          const gpSign = gp > 0 ? '+' : '';
          const gpLabel = gp >= 0.6 ? 'Вытащил команду' : (gp > 0.15 ? 'Надёжно в рамке' : (gp < -0.4 ? 'Ниже ожидаемого' : 'По ожиданию'));
          return `<div class="m-shots-gk-card">
            <div class="row sp" style="gap:8px;flex-wrap:wrap">
              <div class="row" style="gap:8px;min-width:0">
                ${tLogo ? `<img class="t-logo" src="${tLogo}" alt=""/>` : ''}
                <div>
                  <div style="font-weight:800;font-size:14px">🧤 ${__cliCtx.e(gk.name)}</div>
                  <div class="small muted">${__cliCtx.e(tName)} · ${__cliCtx.e(gpLabel)}</div>
                </div>
              </div>
              <button type="button" class="btn alt sm" data-shot-focus-side="${attOpponent}" title="Показать все удары по воротам этого вратаря">🎯 По его воротам</button>
            </div>
            <div class="m-shots-gk-metrics">
              <div class="m-shots-gk-m"><b>${gk.saves}/${gk.shotsFaced}</b><span>Сейвы (${gk.savePct}%)</span></div>
              <div class="m-shots-gk-m"><b style="color:${gpColor}">${gpSign}${gp.toFixed(2)}</b><span>Спасено голов</span></div>
              <div class="m-shots-gk-m"><b>${Number(gk.psxgFaced || 0).toFixed(2)}</b><span>xG в створ</span></div>
              <div class="m-shots-gk-m"><b>${gk.goalsConceded}</b><span>Пропущено</span></div>
            </div>
            <div class="row" style="gap:6px;flex-wrap:wrap;font-size:11.5px">
              <span class="tag" style="background:#e0f2fe;border-color:#7dd3fc;color:#075985">🔥 Топ-сейвы: <b>${gk.heroSaves || 0}</b></span>
              <span class="tag">🧤 Сложные: <b>${gk.hardSaves || 0}</b></span>
              <span class="tag">✓ Штатные: <b>${gk.routineSaves || 0}</b></span>
              ${gk.zoneSaves?.corners ? `<span class="tag">Из углов: <b>${gk.zoneSaves.corners}</b></span>` : ''}
              ${gk.zoneSaves?.top ? `<span class="tag">Из верхних зон: <b>${gk.zoneSaves.top}</b></span>` : ''}
            </div>
          </div>`;
        }).join('');
      };

      const selDetailBlock = selectedShot ? (() => {
        const sm = outcomeMeta(selectedShot);
        const attName = selectedShot.side === 'home' ? hName : aName;
        return `<div class="m-shots-detail">
          <div class="row sp" style="gap:8px;flex-wrap:wrap;margin-bottom:6px">
            <div class="row" style="gap:8px;flex-wrap:wrap">
              <span class="tag" style="font-weight:800;font-variant-numeric:tabular-nums">${selectedShot.min}'</span>
              <span class="tag" style="background:${sm.badgeBg};color:${sm.badgeFg};font-weight:800">${sm.ico} ${__cliCtx.e(sm.label)}</span>
              <b>${__cliCtx.e(selectedShot.shooterName)}</b>
              <span class="muted small">(${__cliCtx.e(attName)})</span>
              ${selectedShot.outcome === 'save' ? `<span class="small">→ 🧤 <b>${__cliCtx.e(selectedShot.gkName)}</b></span>` : ''}
            </div>
            <button type="button" class="btn alt sm" id="mshot_close_det">✕</button>
          </div>
          <div class="row" style="gap:6px;flex-wrap:wrap;margin-bottom:6px;font-size:12px">
            <span class="tag">📍 Откуда: <b>${__cliCtx.e(selectedShot.pitchZoneLabel)}</b></span>
            <span class="tag">🥅 Куда: <b>${__cliCtx.e(selectedShot.goalZoneLabel)}</b></span>
            <span class="tag">xG: <b>${selectedShot.xg}</b></span>
            ${selectedShot.onTarget ? `<span class="tag">xG в створ (PSxG): <b>${selectedShot.psxg}</b></span>` : ''}
          </div>
          ${(selectedShot.shotText || selectedShot.text) ? `<div class="small" style="color:var(--ink);line-height:1.45">${selectedShot.shotText && selectedShot.text && selectedShot.shotText !== selectedShot.text ? `${__cliCtx.e(selectedShot.shotText)} ${__cliCtx.e(selectedShot.text)}` : __cliCtx.e(selectedShot.text || selectedShot.shotText)}</div>` : ''}
        </div>`;
      })() : `<div class="muted small" style="padding:2px 4px">Нажмите на любую точку на поле, в створе ворот или в списке ниже — обе карты подсветят эпизод и покажут детали удара и сейва.</div>`;

      playerSectionHtml = allShots.length ? `<div class="m-shots-wrap">
        <div class="m-shots-filters">
          <div class="m-shots-fgroup">
            <span class="small muted" style="font-weight:700;margin-right:2px">Кто бьёт:</span>
            <button type="button" class="m-shots-fbtn ${mShotSide === 'all' ? 'on' : ''}" data-shot-side="all">Все (${allShots.length})</button>
            <button type="button" class="m-shots-fbtn ${mShotSide === 'home' ? 'on' : ''}" data-shot-side="home">○ ${__cliCtx.e(hName)} (${cntSideHome})</button>
            <button type="button" class="m-shots-fbtn ${mShotSide === 'away' ? 'on' : ''}" data-shot-side="away">◇ ${__cliCtx.e(aName)} (${cntSideAway})</button>
          </div>
          <div class="m-shots-fgroup">
            <button type="button" class="m-shots-fbtn ${mShotOutcome === 'all' ? 'on' : ''}" data-shot-out="all">Все (${teamFiltered.length})</button>
            <button type="button" class="m-shots-fbtn ${mShotOutcome === 'goal' ? 'on' : ''}" data-shot-out="goal">⚽ Голы (${cntGoal})</button>
            <button type="button" class="m-shots-fbtn ${mShotOutcome === 'save' ? 'on' : ''}" data-shot-out="save">🧤 Сейвы (${cntSave})</button>
            <button type="button" class="m-shots-fbtn ${mShotOutcome === 'post' ? 'on' : ''}" data-shot-out="post">🥅 Каркас (${cntPost})</button>
            <button type="button" class="m-shots-fbtn ${mShotOutcome === 'miss' ? 'on' : ''}" data-shot-out="miss">↗ Мимо (${cntMiss})</button>
          </div>
        </div>

        <div class="m-shots-boards">
          <div class="m-shots-card">
            <div class="m-shots-card-hdr">
              <b>📍 Откуда били</b>
              <span class="small muted">Размер точки = xG момента</span>
            </div>
            <div class="m-shots-svg-box">
              <svg viewBox="0 0 340 240" aria-label="Карта ударов по воротам">
                <defs>
                  <pattern id="pitchStripes" width="340" height="36" patternUnits="userSpaceOnUse">
                    <rect width="340" height="18" fill="#1e7340"/>
                    <rect y="18" width="340" height="18" fill="#196336"/>
                  </pattern>
                </defs>
                <rect width="340" height="240" fill="url(#pitchStripes)"/>
                <!-- Goal net projection at top -->
                <rect x="151.7" y="13" width="36.6" height="9" fill="rgba(255,255,255,0.12)" stroke="rgba(255,255,255,0.85)" stroke-width="1.6"/>
                <!-- Outer touchlines & goal line -->
                <rect x="12" y="22" width="316" height="210" fill="none" stroke="rgba(255,255,255,0.68)" stroke-width="1.6"/>
                <!-- 18-yard penalty area -->
                <rect x="76.3" y="22" width="187.4" height="66" fill="none" stroke="rgba(255,255,255,0.68)" stroke-width="1.5"/>
                <!-- 6-yard goal area -->
                <rect x="127.5" y="22" width="85" height="22" fill="none" stroke="rgba(255,255,255,0.68)" stroke-width="1.4"/>
                <!-- Penalty spot & arc -->
                <circle cx="170" cy="66.1" r="2.2" fill="rgba(255,255,255,0.85)"/>
                <path d="M 140.5 88 A 36 36 0 0 0 199.5 88" fill="none" stroke="rgba(255,255,255,0.68)" stroke-width="1.4"/>
                <!-- Corner arcs -->
                <path d="M 12 29 A 7 7 0 0 0 19 22" fill="none" stroke="rgba(255,255,255,0.6)" stroke-width="1.2"/>
                <path d="M 321 22 A 7 7 0 0 0 328 29" fill="none" stroke="rgba(255,255,255,0.6)" stroke-width="1.2"/>
                <!-- Halfway center circle arc at bottom -->
                <path d="M 134 232 A 36 36 0 0 1 206 232" fill="none" stroke="rgba(255,255,255,0.5)" stroke-width="1.4"/>
                ${pitchMarkersSvg}
              </svg>
            </div>
            <div class="m-shots-zones">
              <div class="m-shots-zcell"><b>${zCnt.sixYard}</b><span>Вратарская (${zGoals.sixYard} г.)</span></div>
              <div class="m-shots-zcell"><b>${zCnt.box}</b><span>Штрафная (${zGoals.box} г.)</span></div>
              <div class="m-shots-zcell"><b>${zCnt.outside}</b><span>Издали (${zGoals.outside} г.)</span></div>
              <div class="m-shots-zcell"><b>${zCnt.setPiece}</b><span>Стандарты (${zGoals.setPiece} г.)</span></div>
            </div>
          </div>

          <div class="m-shots-card">
            <div class="m-shots-card-hdr">
              <b>🥅 Куда били и где сейвили</b>
              <span class="small muted">Створ 7.32 × 2.44 м</span>
            </div>
            <div class="m-shots-svg-box" style="background:#0f172a">
              <svg viewBox="0 0 360 198" aria-label="Карта створа ворот и сейвов вратарей">
                <defs>
                  <linearGradient id="goalSkyGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stop-color="#0f172a"/>
                    <stop offset="100%" stop-color="#1e293b"/>
                  </linearGradient>
                  <pattern id="goalNetMesh" width="12" height="12" patternUnits="userSpaceOnUse">
                    <path d="M 12 0 L 0 0 0 12" fill="none" stroke="rgba(255,255,255,0.13)" stroke-width="0.9"/>
                  </pattern>
                </defs>
                <rect width="360" height="160" fill="url(#goalSkyGrad)"/>
                <!-- Grass below goal line -->
                <rect y="160" width="360" height="38" fill="#166534"/>
                <line x1="0" y1="160" x2="360" y2="160" stroke="rgba(255,255,255,0.65)" stroke-width="2"/>
                <!-- Outer miss guide text -->
                <text x="180" y="21" text-anchor="middle" font-size="9.5" fill="rgba(255,255,255,0.38)" font-weight="700">ВЫШЕ ВОРОТ</text>
                <text x="31" y="106" text-anchor="middle" font-size="8.5" fill="rgba(255,255,255,0.32)" font-weight="700">МИМО</text>
                <text x="329" y="106" text-anchor="middle" font-size="8.5" fill="rgba(255,255,255,0.32)" font-weight="700">МИМО</text>
                <!-- Goal net interior (X=64.8..295.2, Y=46.8..159.9) -->
                <rect x="64.8" y="46.8" width="230.4" height="113.1" fill="url(#goalNetMesh)"/>
                <!-- 3x3 internal zone guides -->
                <line x1="141.6" y1="46.8" x2="141.6" y2="159.9" stroke="rgba(255,255,255,0.16)" stroke-dasharray="3 3" stroke-width="1"/>
                <line x1="218.4" y1="46.8" x2="218.4" y2="159.9" stroke="rgba(255,255,255,0.16)" stroke-dasharray="3 3" stroke-width="1"/>
                <line x1="64.8" y1="84.5" x2="295.2" y2="84.5" stroke="rgba(255,255,255,0.16)" stroke-dasharray="3 3" stroke-width="1"/>
                <line x1="64.8" y1="122.2" x2="295.2" y2="122.2" stroke="rgba(255,255,255,0.16)" stroke-dasharray="3 3" stroke-width="1"/>
                <!-- Subtle goalkeeper silhouette in goal center -->
                <g opacity="0.16" fill="#cbd5e1">
                  <circle cx="180" cy="108" r="8"/>
                  <path d="M 164 120 Q 180 115 196 120 L 204 134 L 195 137 L 190 129 L 190 158 L 182 158 L 180 142 L 178 158 L 170 158 L 170 129 L 165 137 L 156 134 Z"/>
                </g>
                <!-- Crisp white frame: left post, crossbar, right post -->
                <path d="M 64.8 160 L 64.8 46.8 L 295.2 46.8 L 295.2 160" fill="none" stroke="#f8fafc" stroke-width="5.5" stroke-linejoin="round" stroke-linecap="round"/>
                ${goalMarkersSvg}
              </svg>
            </div>
            <div class="m-shots-legend">
              <span class="m-shots-leg-item"><span class="m-shots-leg-dot" style="background:#22c55e;border-color:#fef08a"></span>Гол</span>
              <span class="m-shots-leg-item"><span class="m-shots-leg-dot" style="background:#0ea5e9;border-color:#ffd700"></span>Топ-сейв</span>
              <span class="m-shots-leg-item"><span class="m-shots-leg-dot" style="background:#38bdf8"></span>Сейв</span>
              <span class="m-shots-leg-item"><span class="m-shots-leg-dot" style="background:#f59e0b"></span>Каркас</span>
              <span class="m-shots-leg-item"><span class="m-shots-leg-dot" style="background:#ef4444"></span>Мимо</span>
              <span class="m-shots-leg-item" style="margin-left:auto">○ ${__cliCtx.e(hName)} · ◇ ${__cliCtx.e(aName)}</span>
            </div>
          </div>
        </div>

        ${selDetailBlock}

        <div>
          <h4 style="margin:0 0 8px">🧤 Нагрузка и спасения вратарей</h4>
          <div class="m-shots-gk-grid">
            ${renderGkSideCard('home')}
            ${renderGkSideCard('away')}
          </div>
        </div>

        <div class="panel" style="padding:12px 14px">
          <div class="row sp" style="margin-bottom:8px;flex-wrap:wrap;gap:6px">
            <b>Все удары и сейвы по фильтру (${filteredShots.length})</b>
            <span class="small muted">Нажмите строку для подсветки на картах</span>
          </div>
          ${filteredShots.length ? `<div class="m-shots-feed">
            ${filteredShots.map((sh: any) => {
              const sm = outcomeMeta(sh);
              const tName = sh.side === 'home' ? hName : aName;
              const isSel = selectedShot && selectedShot.id === sh.id;
              return `<div class="m-shots-row ${isSel ? 'sel' : ''}" data-shot-sel="${__cliCtx.e(sh.id)}">
                <div style="display:flex;align-items:center;gap:8px;min-width:0;flex-wrap:wrap">
                  <b style="font-variant-numeric:tabular-nums;min-width:26px">${sh.min}'</b>
                  <span class="tag" style="background:${sm.badgeBg};color:${sm.badgeFg};font-weight:700">${sm.ico} ${__cliCtx.e(sm.label)}</span>
                  <b>${__cliCtx.e(sh.shooterName)}</b>
                  <span class="muted small">${__cliCtx.e(tName)} · ${__cliCtx.e(sh.pitchZoneLabel)} → ${__cliCtx.e(sh.goalZoneLabel)}</span>
                </div>
                <div style="display:flex;align-items:center;gap:6px;flex-shrink:0">
                  ${sh.outcome === 'save' ? `<span class="small muted">🧤 ${__cliCtx.e(sh.gkName)}</span>` : ''}
                  <span class="tag" style="font-variant-numeric:tabular-nums">xG ${sh.xg}</span>
                </div>
              </div>`;
            }).join('')}
          </div>` : '<div class="muted small">Нет ударов, подходящих под выбранный фильтр.</div>'}
        </div>
      </div>` : `<div class="panel empty">Нет событий ударов и сейвов для построения карты.</div>`;
    }

    const totalShotCount = Array.isArray(s.shotMap?.shots) ? s.shotMap.shots.length : 0;
    b.innerHTML = `<div class="panel">
      ${bar('Владение, %', s.poss[0], s.poss[1])}
      ${bar('Удары', H.sh, A.sh)}
      ${bar('В створ', H.sot, A.sot)}
      ${bar('xG', H.xg, A.xg)}
      ${bar('Угловые', H.co, A.co)}
      ${bar('Фолы', H.fo, A.fo)}
      ${bar('Отборы', H.tk, A.tk)}
      ${bar('Сейвы', H.sv, A.sv)}
      ${bar('Офсайды', H.off, A.off)}
      ${bar('Жёлтые', H.yc, A.yc)}
      ${bar('Красные', H.rc, A.rc)}
      ${bar('Пенальти', H.penF, A.penF)}
    </div>
    ${Array.isArray(s.staffCards) && s.staffCards.length ? `<div class="panel">
      <h4 style="margin:0 0 8px">👔 Карточки тренерского штаба</h4>
      <div style="display:flex;flex-wrap:wrap;gap:6px">
        ${s.staffCards.map((sc: any) => `<span class="tag" style="font-size:12px;${sc.type === 'red' ? 'background:#fef2f2;color:#991b1b;border-color:#fca5a5' : 'background:#fefce8;color:#854d0e;border-color:#fde047'}">${sc.type === 'red' ? '🟥' : '🟨'} <b>${__cliCtx.e(sc.person)}</b> (${sc.role === 'head' ? 'гл. тренер' : 'штаб'}, ${__cliCtx.e(sc.side === 'home' ? M.fixture.homeName : M.fixture.awayName)}, ${sc.min}')</span>`).join('')}
      </div>
    </div>` : ''}
    <div class="m-stats-bar">
      <h3 style="margin:0">Статистика игроков</h3>
      <div class="m-stats-switch">
        <button type="button" class="${mStatsView === 'table' ? 'on' : ''}" data-mstats-view="table">📋 Таблица</button>
        <button type="button" class="${mStatsView === 'pitch' ? 'on' : ''}" data-mstats-view="pitch">🏟️ На поле</button>
        <button type="button" class="${mStatsView === 'shots' ? 'on' : ''}" data-mstats-view="shots">🎯 Удары и сейвы${totalShotCount ? ` (${totalShotCount})` : ''}</button>
      </div>
    </div>
    ${playerSectionHtml}`;

    b.querySelectorAll('[data-mstats-view]').forEach((btn: any) => {
      btn.onclick = () => {
        mStatsView = btn.dataset.mstatsView;
        paintMatch();
      };
    });
    b.querySelectorAll('[data-mstats-pid]').forEach((node: any) => {
      node.onclick = () => {
        const pid = node.dataset.mstatsPid;
        mStatsSelPid = (mStatsSelPid === pid) ? null : pid;
        paintMatch();
      };
    });
    b.querySelectorAll('[data-shot-side]').forEach((btn: any) => {
      btn.onclick = () => {
        mShotSide = btn.dataset.shotSide;
        mShotSelId = null;
        paintMatch();
      };
    });
    b.querySelectorAll('[data-shot-out]').forEach((btn: any) => {
      btn.onclick = () => {
        mShotOutcome = btn.dataset.shotOut;
        mShotSelId = null;
        paintMatch();
      };
    });
    b.querySelectorAll('[data-shot-focus-side]').forEach((btn: any) => {
      btn.onclick = () => {
        mShotSide = btn.dataset.shotFocusSide;
        mShotOutcome = 'all';
        mShotSelId = null;
        paintMatch();
      };
    });
    b.querySelectorAll('[data-shot-sel]').forEach((node: any) => {
      node.onclick = () => {
        const sid = node.dataset.shotSel;
        mShotSelId = (mShotSelId === sid) ? null : sid;
        paintMatch();
      };
    });
    const closeShotDet = b.querySelector('#mshot_close_det');
    if (closeShotDet) closeShotDet.onclick = () => { mShotSelId = null; paintMatch(); };
    const closeDet = b.querySelector('#mstats_close_det');
    if (closeDet) closeDet.onclick = () => { mStatsSelPid = null; paintMatch(); };
  } else if (mtab === 'interview') {
    if (f.tech) {
      b.innerHTML = `<div class="panel" style="background:#fef2f2;border:1px solid #fecaca;color:#991b1b;padding:14px 16px"><b>🚫 Техническое поражение — интервью не проводились</b><div style="margin-top:6px;font-size:13.5px">${f.note ? __cliCtx.e(f.note) : 'Матч на поле не состоялся, поэтому послематчевые интервью и награда MOTM отсутствуют.'}</div></div>`;
      return;
    }
    const motm = M.motm;
    const iv = M.interviews || null;
    if (!motm && !iv) {
      b.innerHTML = '<div class="empty panel">Интервью и лучший игрок матча формируются при создании матча и обновляются по ходу игры.</div>';
      return;
    }

    const cleanQuoteTxt = (txt: any) => String(txt || '').replace(/^[«"'„“]+|[»"'”]+$/g, '').trim();
    const renderQaBlocks = (qaList: any, fallbackQuote: any) => {
      const items = Array.isArray(qaList)
        ? qaList.filter((item: any) => item && (item.question || item.answer))
        : [];
      if (items.length) {
        return `<div class="interview-qa-list">${items.map((item: any) => `
          <div class="interview-qa-item">
            ${item.question ? `<div class="interview-q">❓ ${__cliCtx.e(item.question)}</div>` : ''}
            ${item.answer ? `<div class="interview-quote">«${__cliCtx.e(cleanQuoteTxt(item.answer))}»</div>` : ''}
          </div>`).join('')}</div>`;
      }
      if (fallbackQuote) {
        return `<div class="interview-quote" style="margin:0">«${__cliCtx.e(cleanQuoteTxt(fallbackQuote))}»</div>`;
      }
      return '';
    };

    const renderSideQuoteCard = (entry: any, side: any, roleLabel: any) => {
      if (!entry) return '';
      const hasQa = Array.isArray(entry.qa) && entry.qa.some((x: any) => x && (x.question || x.answer));
      if (!hasQa && !entry.quote) return '';
      const tLogo = side === 'home' ? (f.homeLogo || __cliCtx.teamLogo(f.home)) : (f.awayLogo || __cliCtx.teamLogo(f.away));
      const tName = entry.teamName || (side === 'home' ? f.homeName : f.awayName);
      const speaker = entry.coachName || entry.playerName || tName;
      const meta = entry.pos ? `${__cliCtx.e(entry.pos)} · ${__cliCtx.e(tName)}` : `Главный тренер · ${__cliCtx.e(tName)}`;
      return `<div class="interview-card" style="margin:0">
        <div class="row sp" style="gap:8px;margin-bottom:8px;flex-wrap:wrap">
          <div style="display:flex;align-items:center;gap:8px;min-width:0">
            ${tLogo ? `<img class="t-logo" src="${tLogo}" alt=""/>` : ''}
            <div style="min-width:0">
              <div style="font-weight:800;font-size:14.5px;color:var(--ink)">${__cliCtx.e(speaker)}</div>
              <div class="small muted">${meta}</div>
            </div>
          </div>
          <span class="tag" style="font-size:11px">${__cliCtx.e(roleLabel)}</span>
        </div>
        ${renderQaBlocks(entry.qa, entry.quote)}
      </div>`;
    };

    const preSectionHtml = (iv?.preMatch?.home || iv?.preMatch?.away) ? `
      <div class="panel" style="margin-bottom:14px">
        <div class="row sp" style="margin-bottom:10px;flex-wrap:wrap;gap:6px">
          <h3 style="margin:0">🎙️ Перед матчем — главные тренеры</h3>
          <span class="small muted">Подтрибунное флеш-интервью</span>
        </div>
        <div class="grid g2" style="gap:12px">
          ${renderSideQuoteCard(iv.preMatch.home, 'home', 'Хозяева · До матча')}
          ${renderSideQuoteCard(iv.preMatch.away, 'away', 'Гости · До матча')}
        </div>
      </div>` : '';

    const htSectionHtml = (iv?.halftime?.home || iv?.halftime?.away) ? `
      <div class="panel" style="margin-bottom:14px">
        <div class="row sp" style="margin-bottom:10px;flex-wrap:wrap;gap:6px">
          <h3 style="margin:0">⏸️ В перерыве — по игроку от каждой команды</h3>
          ${Array.isArray(iv.halftime.htScore) ? `<span class="tag" style="font-variant-numeric:tabular-nums">Перерыв · ${iv.halftime.htScore[0]}:${iv.halftime.htScore[1]}</span>` : ''}
        </div>
        <div class="grid g2" style="gap:12px">
          ${renderSideQuoteCard(iv.halftime.home, 'home', 'Игрок хозяев · Перерыв')}
          ${renderSideQuoteCard(iv.halftime.away, 'away', 'Игрок гостей · Перерыв')}
        </div>
      </div>` : (f.status === 'live' ? `
      <div class="panel" style="margin-bottom:14px">
        <h3 style="margin:0 0 6px">⏸️ В перерыве — флеш-интервью игроков</h3>
        <div class="muted small">Комментарии по одному игроку из каждой команды появятся в эфире в перерыве матча.</div>
      </div>` : '');

    const postCoachSectionHtml = (iv?.postMatch?.home || iv?.postMatch?.away) ? `
      <div class="panel" style="margin-bottom:14px">
        <div class="row sp" style="margin-bottom:10px;flex-wrap:wrap;gap:6px">
          <h3 style="margin:0">🏁 После матча — пресс-конференция тренеров</h3>
          <span class="small muted">Вопросы по итогам игры</span>
        </div>
        <div class="grid g2" style="gap:12px">
          ${renderSideQuoteCard(iv.postMatch.home, 'home', 'Тренер хозяев')}
          ${renderSideQuoteCard(iv.postMatch.away, 'away', 'Тренер гостей')}
        </div>
      </div>` : (f.status !== 'done' ? `
      <div class="panel" style="margin-bottom:14px">
        <h3 style="margin:0 0 6px">🏁 После матча — тренеры и лучший игрок</h3>
        <div class="muted small">Послематчевые интервью обоих тренеров и лучшего игрока матча откроются после финального свистка.</div>
      </div>` : '');

    const p = motm ? (motm.player || motm) : null;
    const tLogo = p ? (p.teamLogo || __cliCtx.teamLogo(p.teamId || p.team)) : null;
    const motmQa = (Array.isArray(motm?.qa) && motm.qa.length)
      ? motm.qa
      : (Array.isArray(motm?.interview?.qa) && motm.interview.qa.length ? motm.interview.qa : []);
    const motmQuoteFallback = motm?.quote || motm?.interview?.quote || '';
    const motmBlockHtml = motm && p ? `
    <div class="panel motm-hero" style="margin-bottom:14px">
      <div class="row sp">
        <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap">
          <span class="motm-badge">⭐ Игрок матча (MOTM)</span>
          ${tLogo ? `<img class="t-logo md" src="${tLogo}" alt=""/>` : ''}
          <h2 style="margin:0">${__cliCtx.e(p.name)}</h2>
          <span class="tag">${__cliCtx.e(p.pos)} · ${__cliCtx.e(p.team || p.teamName || '')}</span>
        </div>
        <div class="motm-rating" title="Оценка">${p.rating != null ? p.rating : '—'}</div>
      </div>
      <p style="margin:10px 0 0;font-size:14px;color:var(--ink)">${__cliCtx.e(motm.headline || motm.interview?.headline || '')}</p>
      <div class="row" style="margin-top:10px;gap:8px">
        ${p.goals ? `<span class="tag" style="background:#e3f4e8;border-color:var(--green)">⚽ Голы: ${p.goals}</span>` : ''}
        ${p.assists ? `<span class="tag" style="background:#e3f4e8;border-color:var(--green)">🎯 Передачи: ${p.assists}</span>` : ''}
        ${p.saves ? `<span class="tag" style="background:#e8f0fe">🧤 Сейвы: ${p.saves}</span>` : ''}
        ${p.xg ? `<span class="tag">xG: ${p.xg}</span>` : ''}
        ${p.shots ? `<span class="tag">Удары: ${p.shots}</span>` : ''}
        ${p.tackles ? `<span class="tag">Отборы: ${p.tackles}</span>` : ''}
      </div>
    </div>

    <div class="interview-card">
      <div class="row sp" style="margin-bottom:10px;flex-wrap:wrap;gap:6px">
        <h3 style="margin:0;display:flex;align-items:center;gap:8px">
          <span>🎙️ Интервью лучшего игрока матча в микст-зоне</span>
        </h3>
        <span class="small muted">Прямой эфир ТВ</span>
      </div>
      ${renderQaBlocks(motmQa, motmQuoteFallback)}

      <div style="margin-top:18px;border-top:1px dashed var(--line);padding-top:14px">
        <div class="row sp" style="margin-bottom:6px;gap:8px;flex-wrap:wrap">
          <h4 style="margin:0;font-size:14px">Задать вопрос лучшему игроку матча (как журналист)</h4>
          <span class="tag" id="iq_quota_badge">Осталось вопросов: ${Math.max(0, Number(M.interviewQuota?.remaining ?? 3))} из ${Number(M.interviewQuota?.limit ?? 3)}</span>
        </div>
        <div class="small muted" style="margin-bottom:8px">Можно задать до 3 вопросов за матч. Каждый вопрос — 1 просмотр Adsgram (перерыв 2 мин) или без ограничений через MGRAM (перерыв 2 сек).</div>
        <div class="row" style="gap:8px;flex-wrap:wrap">
          <input id="iq" placeholder="Например: Что почувствовали в момент решающего эпизода?" style="flex:1;min-width:240px" ${(M.interviewQuota?.remaining ?? 3) <= 0 ? 'disabled' : ''}>
          <button class="btn" id="iask" style="font-variant-numeric:tabular-nums" ${(M.interviewQuota?.remaining ?? 3) <= 0 ? 'disabled' : ''}>${(M.interviewQuota?.remaining ?? 3) <= 0 ? 'Лимит вопросов (3/3)' : 'Спросить игрока'}</button>
          <button type="button" class="btn mgram-btn" id="iask_mgram" data-mgram-btn="1" ${(M.interviewQuota?.remaining ?? 3) <= 0 ? 'disabled data-mgram-locked="1"' : ''} style="font-variant-numeric:tabular-nums">${(M.interviewQuota?.remaining ?? 3) <= 0 ? 'Лимит (3/3)' : '⚡ MGRAM'}</button>
        </div>
        <div id="ians" style="margin-top:12px">
          ${Array.isArray(M.interviewQuota?.history) ? M.interviewQuota.history.map((item: any) => `
          <div class="interview-card" style="margin-top:8px">
            <p><b>❓ Вопрос журналиста:</b> ${__cliCtx.e(item.question)}</p>
            <div class="interview-quote"><b>🗣️ ${__cliCtx.e(item.player || p.name)}:</b> «${__cliCtx.e(String(item.answer || '').replace(/^[«"'„“]+|[»"'”]+$/g, '').trim())}»</div>
          </div>`).join('') : ''}
        </div>
      </div>
    </div>` : '';

    b.innerHTML = `${preSectionHtml}${htSectionHtml}${postCoachSectionHtml}${motmBlockHtml}`;

    const fmtIvCd = (ms: any) => {
      const s = Math.max(1, Math.ceil(ms / 1000));
      const m = Math.floor(s / 60);
      const r = s % 60;
      return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
    };
    const syncInterviewCooldownUi = () => {
      if (window.__ivCdTimer) { clearInterval(window.__ivCdTimer); window.__ivCdTimer = null; }
      const btn = __cliCtx.$('#iask');
      const mgBtn = __cliCtx.$('#iask_mgram');
      if (!btn && !mgBtn) return;
      const remQ = Number(M.interviewQuota?.remaining ?? 3);
      if (remQ <= 0) {
        if (btn) {
          btn.disabled = true;
          btn.textContent = 'Лимит вопросов (3/3)';
        }
        if (mgBtn) {
          mgBtn.disabled = true;
          mgBtn.dataset.mgramLocked = '1';
          mgBtn.textContent = 'Лимит (3/3)';
        }
        return;
      }
      const target = Number(M.interviewQuota?.nextAvailableAt || 0) ||
        (Number(M.interviewQuota?.cooldownRemainingMs || 0) > 0 ? Date.now() + Number(M.interviewQuota.cooldownRemainingMs) : 0);
      const tick = () => {
        const curBtn = __cliCtx.$('#iask');
        if (!curBtn || !document.body.contains(curBtn)) {
          if (window.__ivCdTimer) { clearInterval(window.__ivCdTimer); window.__ivCdTimer = null; }
          return;
        }
        const rem = target - Date.now();
        if (rem > 0) {
          curBtn.disabled = true;
          curBtn.textContent = `Перерыв ${fmtIvCd(rem)}`;
        } else {
          if (window.__ivCdTimer) { clearInterval(window.__ivCdTimer); window.__ivCdTimer = null; }
          M.interviewQuota.nextAvailableAt = null;
          M.interviewQuota.cooldownRemainingMs = 0;
          curBtn.disabled = false;
          curBtn.textContent = 'Спросить игрока';
        }
      };
      if (target > Date.now()) {
        tick();
        window.__ivCdTimer = setInterval(tick, 1000);
      }
    };
    const iaskEl = __cliCtx.$('#iask');
    if (iaskEl) {
      syncInterviewCooldownUi();
      iaskEl.onclick = async () => {
      const qState = M.interviewQuota || { used: 0, limit: 3, remaining: 3, history: [] };
      if (Number(qState.remaining ?? 3) <= 0) {
        __cliCtx.toast('Вы уже задали максимальное количество вопросов для этого матча (3/3).', true);
        return;
      }
      if (Number(qState.nextAvailableAt || 0) > Date.now()) {
        syncInterviewCooldownUi();
        return;
      }
      const q = __cliCtx.$('#iq').value.trim().replace(/\s+/g, ' ');
      const btn = __cliCtx.$('#iask');
      btn.disabled = true;
      try {
        // 1. Сначала реклама Adsgram
        const ext = await __cliCtx.ensureExt();
        const adRes = await ext.runAdsgramBlock(
          'interview_ask',
          `Вопрос игроку: ${p.name}`,
          'Сначала просмотрите рекламу Adsgram, затем ваш вопрос пройдёт проверку и будет передан игроку в микст-зону.'
        );
        if (!adRes) return;
        // 2. После просмотра рекламы — отправка на сервер (там проверка корректности вопроса и запрос к ИИ)
        const pendingEl = document.createElement('div');
        pendingEl.className = 'qa';
        pendingEl.textContent = 'Проверяем вопрос и передаём игроку…';
        __cliCtx.$('#ians').prepend(pendingEl);
        const res = await __cliCtx.api(`/match/${id}/interview`, { question: q, adProof: adRes.adProof });
        const cleanAns = String(res.answer || '').replace(/^[«"'„“]+|[»"'”]+$/g, '').trim();
        pendingEl.outerHTML = `
        <div class="interview-card" style="margin-top:8px">
          <p><b>❓ Вопрос журналиста:</b> ${__cliCtx.e(res.question)}</p>
          <div class="interview-quote"><b>🗣️ ${__cliCtx.e(res.player)}:</b> «${__cliCtx.e(cleanAns)}»</div>
        </div>`;
        __cliCtx.$('#iq').value = '';
        const newRem = Math.max(0, Number(res.remaining ?? (qState.remaining - 1)));
        const newUsed = Number(res.used ?? (qState.used + 1));
        const newLimit = Number(res.limit ?? 3);
        M.interviewQuota = {
          used: newUsed,
          limit: newLimit,
          remaining: newRem,
          cooldownMs: res.cooldownMs ?? qState.cooldownMs ?? 120000,
          cooldownRemainingMs: Number(res.cooldownRemainingMs || 0),
          nextAvailableAt: res.nextAvailableAt || null,
          history: [{ question: res.question, answer: cleanAns, player: res.player }, ...(qState.history || [])]
        };
        const badge = __cliCtx.$('#iq_quota_badge');
        if (badge) badge.textContent = `Осталось вопросов: ${newRem} из ${newLimit}`;
        if (newRem <= 0) {
          __cliCtx.$('#iq').disabled = true;
          btn.textContent = 'Лимит вопросов (3/3)';
        }
      } catch (err: any) {
        __cliCtx.$('#ians').querySelectorAll('.qa').forEach((el: any) => el.remove());
        const errBox = document.createElement('div');
        errBox.className = 'warn';
        errBox.style.marginTop = '8px';
        errBox.textContent = err?.message || 'Ошибка отправки вопроса';
        __cliCtx.$('#ians').prepend(errBox);
      } finally {
        syncInterviewCooldownUi();
        if (Number(M.interviewQuota?.remaining ?? 3) > 0 && !(Number(M.interviewQuota?.nextAvailableAt || 0) > Date.now())) {
          btn.disabled = false;
        }
      }
    };
    }
    const iaskMgramEl = __cliCtx.$('#iask_mgram');
    if (iaskMgramEl) {
      window.__RPL_EXT__?.startMgramCooldownTick?.();
      iaskMgramEl.onclick = async () => {
        const qState = M.interviewQuota || { used: 0, limit: 3, remaining: 3, history: [] };
        if (Number(qState.remaining ?? 3) <= 0) {
          __cliCtx.toast('Вы уже задали максимальное количество вопросов для этого матча (3/3).', true);
          return;
        }
        const q = __cliCtx.$('#iq').value.trim().replace(/\s+/g, ' ');
        const btn = __cliCtx.$('#iask_mgram');
        btn.disabled = true;
        btn.dataset.busy = '1';
        try {
          const ext = await __cliCtx.ensureExt();
          const adRes = await ext.runMgramBlock(
            'interview_ask',
            `MGRAM · Вопрос игроку: ${p.name}`,
            'Выполните быстрое задание MGRAM (без лимитов, пауза 2 сек), затем ваш вопрос будет передан игроку в микст-зону.'
          );
          if (!adRes) return;
          const pendingEl = document.createElement('div');
          pendingEl.className = 'qa';
          pendingEl.textContent = 'Проверяем вопрос и передаём игроку…';
          __cliCtx.$('#ians').prepend(pendingEl);
          const res = await __cliCtx.api(`/match/${id}/interview`, { question: q, adProof: adRes.adProof });
          const cleanAns = String(res.answer || '').replace(/^[«"'„“]+|[»"'”]+$/g, '').trim();
          pendingEl.outerHTML = `
          <div class="interview-card" style="margin-top:8px">
            <p><b>❓ Вопрос журналиста:</b> ${__cliCtx.e(res.question)}</p>
            <div class="interview-quote"><b>🗣️ ${__cliCtx.e(res.player)}:</b> «${__cliCtx.e(cleanAns)}»</div>
          </div>`;
          __cliCtx.$('#iq').value = '';
          const newRem = Math.max(0, Number(res.remaining ?? (qState.remaining - 1)));
          const newUsed = Number(res.used ?? (qState.used + 1));
          const newLimit = Number(res.limit ?? 3);
          M.interviewQuota = {
            used: newUsed,
            limit: newLimit,
            remaining: newRem,
            cooldownMs: qState.cooldownMs ?? 120000,
            cooldownRemainingMs: Number(qState.cooldownRemainingMs || 0),
            nextAvailableAt: qState.nextAvailableAt || null,
            history: [{ question: res.question, answer: cleanAns, player: res.player }, ...(qState.history || [])]
          };
          const badge = __cliCtx.$('#iq_quota_badge');
          if (badge) badge.textContent = `Осталось вопросов: ${newRem} из ${newLimit}`;
          if (newRem <= 0) {
            __cliCtx.$('#iq').disabled = true;
            syncInterviewCooldownUi();
          }
        } catch (err: any) {
          __cliCtx.$('#ians').querySelectorAll('.qa').forEach((el: any) => el.remove());
          const errBox = document.createElement('div');
          errBox.className = 'warn';
          errBox.style.marginTop = '8px';
          errBox.textContent = err?.message || 'Ошибка отправки вопроса';
          __cliCtx.$('#ians').prepend(errBox);
        } finally {
          delete btn.dataset.busy;
          if (Number(M.interviewQuota?.remaining ?? 3) > 0) {
            btn.disabled = false;
            window.__RPL_EXT__?.startMgramCooldownTick?.();
          } else {
            syncInterviewCooldownUi();
          }
        }
      };
    }
  } else if (mtab === 'lineups') {
    const L = M.lineups;
    if (f.tech && !L) { b.innerHTML = `<div class="panel" style="background:#fef2f2;border:1px solid #fecaca;color:#991b1b;padding:14px 16px"><b>🚫 Техническое поражение (${f.hg}:${f.ag})</b><div style="margin-top:6px;font-size:13.5px">${f.note ? __cliCtx.e(f.note) : 'Матч не состоялся на поле.'}</div></div>`; return; }
    if (!L) { b.innerHTML = '<div class="empty panel">Составы откроются перед началом матча.</div>'; return; }
    b.innerHTML = '<div class="grid g2">' + ['home', 'away'].map((s: any) => {
      const sideLineup = L[s] || { starters: [], bench: [], name: s === 'home' ? f.homeName : f.awayName, formation: '4-3-3' };
      const sideTid = f[s];
      const logo = s === 'home' ? (f.homeLogo || __cliCtx.teamLogo(f.home)) : (f.awayLogo || __cliCtx.teamLogo(f.away));
      const canSeeTactics = __cliCtx.S.me?.role === 'admin' || (__cliCtx.S.me?.teamId && __cliCtx.S.me.teamId === sideTid) || sideLineup.speech !== undefined || sideLineup.tactics !== undefined;
      const coachData = M.coaches?.[s];
      const coachInfo = coachData?.coach;

      const isPendingAi = !!(sideLineup.pendingAiLineup && !sideLineup.starters?.length);
      const isAiClubLineup = !isPendingAi && !!(sideLineup.aiGenerated || sideLineup.hasOwner === false);
      return `<div class="panel">
        <div class="row" style="margin-bottom:12px;flex-wrap:wrap;gap:8px">
          ${logo ? `<img class="t-logo md" src="${logo}" alt=""/>` : ''}
          <h3 style="margin:0">${__cliCtx.e(sideLineup.name)} · ${__cliCtx.e(sideLineup.formation)}</h3>
          ${isPendingAi
            ? `<span class="tag sm" style="background:#fffbeb;color:#92400e;border-color:#fcd34d;font-weight:700" title="Клуб без владельца — ИИ выберет состав и тактику перед стартом матча">⏳ ИИ сформирует состав перед матчем</span>`
            : (isAiClubLineup ? `<span class="tag sm" style="background:#eff6ff;color:#1d4ed8;border-color:#bfdbfe;font-weight:700" title="Клуб без владельца — состав и тактику выбрал ИИ">🤖 Состав и тактика ИИ</span>` : '')}
        </div>
        ${(coachInfo || (Array.isArray(M.staffBans?.[s]) && M.staffBans[s].length)) ? `
        <div style="background:rgba(255,255,255,0.03);border:1px solid var(--line);border-radius:8px;padding:10px 12px;margin-bottom:12px">
          ${coachInfo ? `<div><b>👔 Тренер:</b> ${__cliCtx.e(coachInfo.name)}${__cliCtx.S.me?.role === 'admin' && (coachInfo.styleTitle || coachInfo.style) ? ` <span class="muted small">(${__cliCtx.e(coachInfo.styleTitle || coachInfo.style)})</span>` : ''}</div>` : ''}
          ${Array.isArray(M.staffBans?.[s]) && M.staffBans[s].length ? `<div class="small" style="color:#b91c1c;margin-top:${coachInfo ? '5px' : '0'}">${M.staffBans[s].map((bTxt: any) => `🚫 ${__cliCtx.e(bTxt)}`).join('<br>')}</div>` : ''}
        </div>` : ''}
        <h4 style="margin:0 0 6px">Стартовый состав (11)</h4>
        ${sideLineup.starters?.length ? sideLineup.starters.map((p: any) => {
          const isCap = sideLineup.roles?.captain && sideLineup.roles.captain === p.id;
          const capBadge = isCap ? ` <span class="tag" style="background:#fef3c7;color:#92400e;border-color:#fcd34d;font-weight:700;font-size:10.5px" title="Капитан команды">К</span>` : '';
          const pAll = __cliCtx.clientPlayerPositions(p);
          const slotDiff = p.slotPos && p.pos && p.slotPos !== p.pos;
          const isAltMatch = slotDiff && pAll.slice(1).includes(p.slotPos);
          const isForced = p.fitSeverity === 'forced' || p.fitSeverity === 'critical';
          const slotBadge = slotDiff
            ? (isAltMatch
              ? ` <span class="tag" style="font-size:10.5px;background:#f0fdf4;color:#15803d;border-color:#86efac" title="Выходит на своей дополнительной позиции">доп. поз.: ${__cliCtx.e(p.slotPos)}</span>`
              : ` <span class="tag" style="font-size:10.5px;${isForced ? 'background:#fffbeb;color:#b45309;border-color:#fcd34d' : 'background:#eff6ff;color:#1e40af;border-color:#bfdbfe'}" title="${isForced ? 'Предупреждение по роли в схеме (ВР/поле или ЦЗ↔ЦФ)' : 'Смена/адаптация роли в схеме (оценка по профилю)'}">в схеме: ${__cliCtx.e(p.slotPos)}</span>`)
            : '';
          return `<div>${__cliCtx.clientPosBadgeHtml(p, 'min-width:32px;display:inline-block;text-align:center')} ${__cliCtx.e(p.name)}${capBadge}${slotBadge}${p.loan ? ` <span class="muted small">(из «${__cliCtx.e(p.loan)}»)</span>` : ''}</div>`;
        }).join('') : `<div class="muted small">${isPendingAi ? 'Состав и тактика для клуба без владельца будут выбраны нейросетью перед началом матча.' : 'Стартовый состав уточняется ближе к игре.'}</div>`}
        <h4 style="margin-top:14px;margin-bottom:6px">Запасные</h4>
        <div class="muted small">${sideLineup.bench?.length ? sideLineup.bench.map((p: any) => {
          const ps = M.stats?.players?.[p.id];
          const cardBadge = ps ? `${ps.yc > 0 ? ' 🟨'.repeat(Math.min(2, ps.yc)) : ''}${ps.rc > 0 ? ' 🟥' : ''}` : '';
          return `${__cliCtx.e(p.name)}${cardBadge}`;
        }).join(', ') : (isPendingAi ? 'Запасные будут определены ИИ перед стартом матча.' : 'Запасные не заявлены')}</div>
        ${(() => {
          const r = sideLineup.roles || {};
          const rNames = sideLineup.roleNames || {};
          const allP = [...(sideLineup.starters || []), ...(sideLineup.bench || [])];
          const defs = [
            ['captain', 'Капитан'], ['penalty', 'Пенальти'],
            ['freekickNear', 'Ближний штрафной'], ['freekickFar', 'Дальний штрафной'],
            ['freekickRight', 'Штрафной справа'], ['freekickLeft', 'Штрафной слева'],
            ['cornerRight', 'Угловой справа'], ['cornerLeft', 'Угловой слева']
          ];
          const items = defs.filter(([k]: any) => r[k]).map(([k, lbl]: any) => {
            const pid = r[k];
            const found = allP.find((x: any) => x.id === pid);
            const nm = rNames[k] || found?.name || pid;
            return `<span class="tag" style="font-size:11px;background:rgba(255,255,255,0.06)"><b>${__cliCtx.e(lbl)}:</b> ${__cliCtx.e(nm)}</span>`;
          });
          return items.length ? `<h4 style="margin-top:14px;margin-bottom:6px">⭐ Исполнители стандартов</h4><div style="display:flex;flex-wrap:wrap;gap:6px">${items.join('')}</div>` : '';
        })()}
        ${Array.isArray(sideLineup.plannedSubs) && sideLineup.plannedSubs.length ? `
        <h4 style="margin-top:14px;margin-bottom:6px">🔄 Плановые замены</h4>
        <div style="display:flex;flex-direction:column;gap:4px;font-size:12.5px">
          ${sideLineup.plannedSubs.map((ps: any) => `<div><span class="tag" style="font-weight:700">${ps.minute}'</span> <b>${__cliCtx.e(ps.inName)}</b> вместо ${__cliCtx.e(ps.outName)} <span class="muted small">(${__cliCtx.e(ps.conditionLabel || 'при любом счёте')})</span></div>`).join('')}
        </div>` : ''}
        ${canSeeTactics ? `
        <h4 style="margin-top:14px;margin-bottom:6px;display:flex;align-items:center;gap:6px">
          <span>${sideLineup.aiGenerated ? '🤖 Тактика на игру' : '🔒 Тактика на игру'}</span>
          <span class="tag" style="font-size:10.5px;${sideLineup.aiGenerated ? 'background:#eff6ff;color:#1d4ed8;border-color:#bfdbfe' : 'background:#e8f0fe;color:#1a73e8;border-color:#aecbfa'}">${sideLineup.aiGenerated ? 'выбрано ИИ' : 'только для клуба'}</span>
        </h4>
        <div class="qa">${__cliCtx.e(sideLineup.tactics || '(тактика не заполнена)')}</div>
        <h4 style="margin-top:14px;margin-bottom:6px;display:flex;align-items:center;gap:6px">
          <span>🗣️ Речь тренера</span>
        </h4>
        <div class="qa">${__cliCtx.e(sideLineup.speech || '(тренер промолчал)')}</div>
        ${sideLineup.training ? `
        <h4 style="margin-top:14px;margin-bottom:6px">Тренировочный план</h4>
        <div class="qa">${__cliCtx.e(sideLineup.training)}</div>` : ''}
        ` : `
        <div class="small muted" style="margin-top:14px;padding:8px 10px;background:var(--soft);border-radius:6px;border:1px dashed var(--line)">
          🔒 Тактика, речь тренера и план тренировок доступны только владельцу клуба и администратору.
        </div>`}
      </div>`;
    }).join('') + '</div>';
  } else if (mtab === 'h2h') {
    const h2h = M.h2h;
    if (!h2h || !h2h.matches || !h2h.matches.length) {
      b.innerHTML = `<div class="panel">
        <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px;margin-bottom:14px">
          <div>
            <h3 style="margin:0;display:flex;align-items:center;gap:8px">
              <span>⚔️</span> Последние встречи
            </h3>
            <div class="small muted" style="margin-top:2px">Статистика очных матчей, сыгранных в симуляции</div>
          </div>
          <div class="tag" style="background:#f1f5f9;font-weight:700">Всего игр: 0</div>
        </div>
        <div class="empty">Матчей между этими командами ещё не было.</div>
      </div>`;
      return;
    }

    const { homeTeam, awayTeam, stats, matches } = h2h;
    const total = stats.total || matches.length;
    const homeWinPct = Math.round((stats.homeWins / total) * 100);
    const drawPct = Math.round((stats.draws / total) * 100);
    const awayWinPct = Math.round((stats.awayWins / total) * 100);

    b.innerHTML = `
      <div class="panel" style="margin-bottom:16px">
        <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px;margin-bottom:14px">
          <div>
            <h3 style="margin:0;display:flex;align-items:center;gap:8px">
              <span>⚔️</span> Последние встречи (сыгранные матчи: ${total})
            </h3>
            <div class="small muted" style="margin-top:2px">Статистика очных поединков, сыгранных в симуляции</div>
          </div>
          <div class="tag" style="background:#f1f5f9;font-weight:700">Всего игр: ${total}</div>
        </div>

        <div style="display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:12px;background:var(--soft);padding:14px 18px;border-radius:12px;border:1px solid var(--line);margin-bottom:14px">
          <div style="display:flex;align-items:center;gap:12px">
            <img class="t-logo lg" src="${homeTeam.logo}" alt="${__cliCtx.e(homeTeam.name)}" style="width:48px;height:48px;object-fit:contain"/>
            <div>
              <div style="font-weight:800;font-size:16px">${__cliCtx.e(homeTeam.name)}</div>
              <div style="color:var(--accent);font-weight:700;font-size:18px">${stats.homeWins} <span style="font-size:12px;color:var(--muted);font-weight:normal">побед</span></div>
              <div class="small muted">${stats.homeGoals} забито</div>
            </div>
          </div>

          <div style="text-align:center;padding:0 12px">
            <div style="font-size:11px;text-transform:uppercase;letter-spacing:1px;color:var(--muted);font-weight:700">Ничьи</div>
            <div style="font-weight:800;font-size:22px;color:var(--ink)">${stats.draws}</div>
            <div class="small muted" style="font-size:11px">раздел очков</div>
          </div>

          <div style="display:flex;align-items:center;justify-content:flex-end;gap:12px;text-align:right">
            <div>
              <div style="font-weight:800;font-size:16px">${__cliCtx.e(awayTeam.name)}</div>
              <div style="color:#2563eb;font-weight:700;font-size:18px">${stats.awayWins} <span style="font-size:12px;color:var(--muted);font-weight:normal">побед</span></div>
              <div class="small muted">${stats.awayGoals} забито</div>
            </div>
            <img class="t-logo lg" src="${awayTeam.logo}" alt="${__cliCtx.e(awayTeam.name)}" style="width:48px;height:48px;object-fit:contain"/>
          </div>
        </div>

        <div style="margin-top:10px">
          <div style="display:flex;justify-content:space-between;font-size:11px;color:var(--muted);margin-bottom:4px;font-weight:600">
            <span>${homeWinPct}% побед ${__cliCtx.e(homeTeam.name)}</span>
            <span>${drawPct}% ничьих</span>
            <span>${awayWinPct}% побед ${__cliCtx.e(awayTeam.name)}</span>
          </div>
          <div style="display:flex;height:8px;border-radius:4px;overflow:hidden;background:#e2e8f0">
            <div style="width:${homeWinPct}%;background:var(--accent)" title="Победы ${__cliCtx.e(homeTeam.name)}: ${stats.homeWins}"></div>
            <div style="width:${drawPct}%;background:#94a3b8" title="Ничьи: ${stats.draws}"></div>
            <div style="width:${awayWinPct}%;background:#2563eb" title="Победы ${__cliCtx.e(awayTeam.name)}: ${stats.awayWins}"></div>
          </div>
        </div>
      </div>

      <div class="panel">
        <h3 style="margin:0 0 12px">Хронология последних встреч</h3>
        <div style="display:flex;flex-direction:column;gap:10px">
          ${matches.map((m: any, idx: any) => {
            const isHomeWinner = m.outcome === 'home';
            const isAwayWinner = m.outcome === 'away';
            const isDraw = m.outcome === 'draw';

            let badgeHtml = '';
            if (isDraw) {
              badgeHtml = '<span class="tag" style="background:#f1f5f9;color:var(--muted);font-size:11px">Ничья</span>';
            } else if (isHomeWinner) {
              badgeHtml = `<span class="tag" style="background:#ecfdf5;color:#059669;border-color:#a7f3d0;font-size:11px">Победа ${__cliCtx.e(homeTeam.name)}</span>`;
            } else {
              badgeHtml = `<span class="tag" style="background:#eff6ff;color:#2563eb;border-color:#bfdbfe;font-size:11px">Победа ${__cliCtx.e(awayTeam.name)}</span>`;
            }

            return `
              <div style="display:flex;align-items:center;justify-content:space-between;padding:12px 14px;border:1px solid var(--line);border-radius:8px;background:#fff;gap:10px;flex-wrap:wrap">
                <div style="display:flex;align-items:center;gap:10px;min-width:140px">
                  <span class="tag" style="font-size:11px;font-weight:700;background:var(--soft)">#${idx + 1}</span>
                  <div>
                    <div style="font-weight:600;font-size:13px">${__cliCtx.e(m.date)}</div>
                    <div class="small muted" style="font-size:11px">${__cliCtx.e(m.comp)}${m.round ? ` · ${__cliCtx.e(m.round)}` : ''}</div>
                  </div>
                </div>

                <div style="display:flex;align-items:center;justify-content:center;gap:10px;flex:1;min-width:240px">
                  <div style="display:flex;align-items:center;gap:8px;flex:1;justify-content:flex-end;font-weight:${m.homeId === m.winnerId ? '700' : '500'}">
                    <span>${__cliCtx.e(m.homeName)}</span>
                    <img class="t-logo sm" src="${m.homeLogo}" alt="" style="width:22px;height:22px;object-fit:contain"/>
                  </div>
                  <div style="background:var(--soft);padding:4px 10px;border-radius:6px;font-weight:800;font-size:15px;letter-spacing:1px;min-width:54px;text-align:center">
                    ${__cliCtx.e(m.score)}
                  </div>
                  <div style="display:flex;align-items:center;gap:8px;flex:1;justify-content:flex-start;font-weight:${m.awayId === m.winnerId ? '700' : '500'}">
                    <img class="t-logo sm" src="${m.awayLogo}" alt="" style="width:22px;height:22px;object-fit:contain"/>
                    <span>${__cliCtx.e(m.awayName)}</span>
                  </div>
                </div>

                <div style="display:flex;align-items:center;gap:8px;justify-content:flex-end;min-width:130px">
                  ${badgeHtml}
                  ${m.isSimulated ? `
                    <a href="#/match/${m.id}" class="btn alt sm" style="font-size:11px;padding:3px 8px" title="Открыть протокол сыгранного матча">
                      Матч →
                    </a>
                  ` : ''}
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;
  } else if (mtab === 'admin') {
    const c = M.ctx || {};
    b.innerHTML = `
    <div class="panel" style="border-left:4px solid #0d7b51">
      <div class="row sp" style="margin-bottom:8px">
        <h3 style="margin:0;font-size:16px">📅 Ручная настройка даты и времени этого матча</h3>
        <span class="tag" style="background:#dcfce7;color:#166534;border-color:#86efac;font-weight:700">Администратор</span>
      </div>
      <p class="muted small" style="margin:0 0 12px">
        Вы можете вручную изменить дату и время проведения <b>только этого отдельного матча</b> (игровое время календаря и реальное время онлайн-трансляции по МСК).
      </p>

      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr));gap:12px;margin-bottom:12px">
        <div style="background:var(--soft);padding:10px 12px;border-radius:6px;border:1px solid var(--line);min-width:0">
          <h4 style="margin:0 0 6px;color:var(--deep);font-size:13.5px">🎮 Игровое футбольное время (сезон)</h4>
          <div class="row" style="gap:8px;margin-bottom:6px">
            <div style="flex:1;min-width:120px"><label class="small" style="font-weight:600">Дата игры</label><input id="mtab_gd" type="date" value="${f.gameDate || f.date}"></div>
            <div style="flex:1;min-width:120px"><label class="small" style="font-weight:600">Время начала</label><input id="mtab_gt" type="time" value="${f.gameTime || f.time || '14:00'}"></div>
          </div>
          <div style="display:flex;gap:4px;flex-wrap:wrap">
            <span class="small muted" style="font-size:11px">Быстро:</span>
            ${['12:00', '14:00', '16:30', '17:00', '19:00', '20:30'].map((t: any) => `<button type="button" class="btn alt sm" style="padding:1px 5px;font-size:11px" onclick="document.getElementById('mtab_gt').value='${t}'">${t}</button>`).join('')}
          </div>
        </div>

        <div style="background:#fefce8;padding:10px 12px;border-radius:6px;border:1px solid #fde047;min-width:0">
          <h4 style="margin:0 0 6px;color:#854d0e;font-size:13.5px">⏰ Реальное время трансляции (МСК)</h4>
          <div class="row" style="gap:8px;margin-bottom:6px">
            <div style="flex:1;min-width:120px"><label class="small" style="font-weight:600">Дата по МСК</label><input id="mtab_rd" type="date" value="${f.realDate || f.date}"></div>
            <div style="flex:1;min-width:120px"><label class="small" style="font-weight:600">Время по МСК</label><input id="mtab_rt" type="time" value="${f.realTime || f.time || '19:00'}"></div>
          </div>
          <div style="display:flex;gap:4px;flex-wrap:wrap">
            <span class="small muted" style="font-size:11px;color:#854d0e">Быстро:</span>
            ${['01:00', '10:00', '13:00', '16:00', '19:00', '21:00'].map((t: any) => `<button type="button" class="btn alt sm" style="padding:1px 5px;font-size:11px" onclick="document.getElementById('mtab_rt').value='${t}'">${t}</button>`).join('')}
          </div>
        </div>
      </div>

      <div class="row" style="gap:10px;margin-bottom:12px;align-items:flex-end">
        <div style="flex:1">
          <label class="small" style="font-weight:600">Стадион</label>
          <input id="mtab_stadium" value="${__cliCtx.e(f.stadium || '')}" placeholder="Стадион проведения">
        </div>
        <div style="padding-bottom:6px">
          <label style="display:flex;align-items:center;gap:6px;font-size:13px;cursor:pointer">
            <input id="mtab_neutral" type="checkbox" ${f.neutralField ? 'checked' : ''}>
            <span>Нейтральное поле</span>
          </label>
        </div>
      </div>

      <div style="background:#fffbeb;padding:9px 12px;border-radius:6px;border:1px solid #fde68a;margin-bottom:12px">
        <label style="display:flex;align-items:flex-start;gap:8px;font-size:13px;cursor:pointer;user-select:none">
          <input id="mtab_postponed" type="checkbox" ${f.postponed ? 'checked' : ''} style="margin-top:2px;width:auto">
          <div>
            <div style="font-weight:700;color:#92400e">📅 Отметить как перенос матча (фиксировать уже поданные составы)</div>
            <div class="small" style="color:#b45309;margin-top:1px">Без этой галочки изменение даты или времени не блокирует редактирование состава.</div>
          </div>
        </label>
      </div>

      <button class="btn" id="btn_save_mtab_schedule" style="background:#0d7b51;font-weight:700">💾 Сохранить дату и время для этого матча</button>
    </div>

    <div class="panel" style="border-left:4px solid #0891b2">
      <div class="row sp" style="margin-bottom:8px">
        <h3 style="margin:0;font-size:16px">🔓 Режим без ограничений (только этот матч)</h3>
        <span class="tag" style="background:${f.noRestrictions ? '#ecfeff;color:#0e7490;border-color:#67e8f9' : '#f1f5f9;color:#475569;border-color:#cbd5e1'};font-weight:700">${f.noRestrictions ? 'Ограничения сняты' : 'Стандартный регламент'}</span>
      </div>
      <p class="muted small" style="margin:0 0 10px">
        Когда режим включён, для этого матча отключаются все проверки: выезд и неявка, тех. поражения, лимит легионеров, 10-минутный дедлайн, травмы/дисквалификации, заявка клуба, тренерский штаб, обязательность 11 игроков и вратаря.
      </p>
      <button class="btn ${f.noRestrictions ? 'alt' : ''}" id="btn_mtab_toggle_norestr" type="button" style="${f.noRestrictions ? 'border-color:#0891b2;color:#0e7490;font-weight:700' : 'background:#0891b2;color:#fff;font-weight:700'}">
        ${f.noRestrictions ? '🔒 Вернуть стандартные ограничения на матч' : '🔓 Снять все ограничения на этот матч'}
      </button>
    </div>

    <div class="panel" style="border-left:4px solid #dc2626">
      <div class="row sp" style="margin-bottom:8px">
        <h3 style="margin:0;font-size:16px">🚫 Техническое поражение команде (0:3 / 3:0)</h3>
        <span class="tag" style="background:#fef2f2;color:#991b1b;border-color:#fca5a5;font-weight:700">КДК / Админ</span>
      </div>
      ${f.tech ? `<div style="background:#fef2f2;border:1px solid #fecaca;color:#991b1b;padding:8px 12px;border-radius:8px;font-size:13px;margin-bottom:10px"><b>Текущий статус:</b> ${__cliCtx.e(f.note || `Техническое поражение (${f.hg}:${f.ag})`)}</div>` : ''}
      <p class="muted small" style="margin:0 0 10px">
        Присуждает выбранной команде поражение со счётом <b>0:3</b> (или обоюдное <b>0:0</b>) с автоматическим пересчётом таблицы, кубка и статистики.
      </p>
      <div style="display:grid;gap:8px;margin-bottom:10px">
        <label style="display:flex;align-items:center;gap:8px;font-size:13.5px;cursor:pointer"><input type="radio" name="mtab_td_side" value="home" checked style="width:auto"> Хозяевам — <b>${__cliCtx.e(f.homeName)}</b> (0:3)</label>
        <label style="display:flex;align-items:center;gap:8px;font-size:13.5px;cursor:pointer"><input type="radio" name="mtab_td_side" value="away" style="width:auto"> Гостям — <b>${__cliCtx.e(f.awayName)}</b> (3:0)</label>
        ${!(['cup', 'supercup', 'playoff', 'playoff_rpl_fnl'].includes(f.comp) && !(f.comp === 'cup' && f.cupPath === 'rpl_group') && f.playoffLeg !== 1) ? `<label style="display:flex;align-items:center;gap:8px;font-size:13.5px;cursor:pointer"><input type="radio" name="mtab_td_side" value="both" style="width:auto"> Обоим клубам (0:0)</label>` : ''}
      </div>
      <div class="row" style="gap:8px;flex-wrap:wrap">
        <input id="mtab_td_reason" placeholder="Причина (например: неявка на матч / нарушение регламента)" style="flex:1;min-width:220px" maxlength="200">
        <button class="btn" id="btn_mtab_td_apply" type="button" style="background:#dc2626;color:#fff;font-weight:700">🚫 Присудить ТП</button>
        ${f.status === 'done' ? `<button class="btn alt" id="btn_mtab_reset_match" type="button">↩ Сбросить матч</button>` : ''}
      </div>
    </div>

    <div class="panel" id="mtab_ref_panel" style="border-left:4px solid #2563eb">
      <div class="row sp" style="margin-bottom:8px">
        <h3 style="margin:0;font-size:16px">⚖️ Бригада арбитров на этот матч</h3>
        <span class="tag" style="background:#dbeafe;color:#1e40af;border-color:#93c5fd;font-weight:700">Администратор</span>
      </div>
      <div id="mtab_ref_body" class="muted small">Загрузка списка арбитров…</div>
    </div>

    <div class="panel" style="border-left:4px solid #7c3aed">
      <div class="row sp" style="margin-bottom:8px">
        <h3 style="margin:0;font-size:16px">🎙️ Комментаторы трансляции</h3>
        <span class="tag" style="background:#ede9fe;color:#5b21b6;border-color:#c4b5fd;font-weight:700">Эфир</span>
      </div>
      <div class="small" style="margin-bottom:10px">
        Сейчас назначено: <b>${__cliCtx.e(f.commentator?.label || 'Автовыбор')}</b>${f.commentator?.assignmentReason ? ` <span class="muted">(${__cliCtx.e(f.commentator.assignmentReason)})</span>` : ''}
        ${f.commentator?.styleSummary ? `<div class="muted" style="margin-top:3px">${__cliCtx.e(f.commentator.styleSummary)}</div>` : ''}
      </div>
      <button class="btn alt sm" id="btn_mtab_comm" type="button" style="font-weight:700">🎙️ Выбрать комментатора / дуэт</button>
    </div>

    <div class="panel" style="border-left:4px solid #6d28d9">
      <div class="row sp" style="margin-bottom:6px">
        <h3 style="margin:0;font-size:16px">📝 Пометка / добавление нейросети для этого матча</h3>
        <span class="tag" style="background:#f3e8ff;color:#6b21a8;border-color:#d8b4fe;font-weight:700">К промпту</span>
      </div>
      <p class="muted small" style="margin:0 0 8px">
        Не заменяет системный промпт — просто добавляется в контекст именно этого матча, чтобы ИИ учёл ваше пожелание (драма, стиль, акцент на конкретном игроке или интриге).
      </p>
      <textarea id="mtab_ai_note" maxlength="1500" placeholder="Например: Принципиальная игра — добавь побольше борьбы в центре, эмоций тренеров и интриги в концовке..." style="min-height:76px;margin-bottom:8px;font:13px/1.45 system-ui,sans-serif">${__cliCtx.e(M.adminAiNote || '')}</textarea>
      <div class="row" style="gap:8px;flex-wrap:wrap">
        <button class="btn sm" id="btn_mtab_save_ai_note" type="button" style="background:#6d28d9;color:#fff;font-weight:700">💾 Сохранить пометку для матча</button>
        ${M.adminAiNote ? `<button class="btn alt sm" id="btn_mtab_clear_ai_note" type="button">Очистить</button>` : ''}
      </div>
    </div>

    <div class="panel">
      <h3>Вопрос по матчу</h3>
      <div class="row"><input id="q" placeholder="Почему проиграла эта команда? Как сыграл такой-то игрок?" style="flex:1;min-width:240px"><button class="btn" id="ask" ${f.status !== 'done' ? 'disabled' : ''}>Спросить</button></div>
      ${f.status !== 'done' ? '<p class="muted small">Вопросы доступны после окончания матча.</p>' : ''}
      <div id="ans"></div>
    </div>
    ${M.genProgress && M.genProgress.upToMin > 0 ? `<div class="panel" style="background:#f0fdf4;border:1px solid #86efac;color:#166534;margin-bottom:10px"><b>✓ Часть матча уже сохранена (до ${Number(M.genProgress.upToMin)}-й мин.):</b> повторный запуск сразу продолжит с ${Number(M.genProgress.nextFromMin || (M.genProgress.upToMin + 1))}-й минуты без перезапуска готового отрезка.</div>` : ''}
    ${M.err ? `<div class="warn">Последняя ошибка запуска: ${__cliCtx.e(M.err)}</div>` : ''}
    ${M.fallback ? '<div class="warn">Часть этого архивного матча создана старым резервным генератором (сейчас шаблонная генерация отключена).</div>' : ''}
    <div class="panel">
      <h3>Контекст, который получила нейросеть</h3>
      <div class="small">
        <p><b>Мотивация:</b> ${__cliCtx.e(c.motiv?.home)}<br>${__cliCtx.e(c.motiv?.away)}</p>
        <p><b>Усталость:</b> ${__cliCtx.e(c.fat?.home)}<br>${__cliCtx.e(c.fat?.away)}</p>
        <p><b>Гонка бомбардиров:</b> ${__cliCtx.e(c.race)}</p>
      </div>
    </div>`;

    const btnSaveTabSched = __cliCtx.$('#btn_save_mtab_schedule');
    if (btnSaveTabSched) {
      btnSaveTabSched.onclick = async () => {
        const gd = __cliCtx.$('#mtab_gd').value.trim();
        const gt = __cliCtx.$('#mtab_gt').value.trim();
        const rd = __cliCtx.$('#mtab_rd').value.trim();
        const rt = __cliCtx.$('#mtab_rt').value.trim();
        const stad = __cliCtx.$('#mtab_stadium').value.trim();
        const neut = __cliCtx.$('#mtab_neutral').checked;
        const postp = !!__cliCtx.$('#mtab_postponed')?.checked;

        if (!/^\d{4}-\d{2}-\d{2}$/.test(gd)) return __cliCtx.toast('Некорректная дата игры (ГГГГ-ММ-ДД)');
        if (!/^\d{1,2}:\d{2}$/.test(gt)) return __cliCtx.toast('Некорректное время игры (ЧЧ:ММ)');
        if (!/^\d{4}-\d{2}-\d{2}$/.test(rd)) return __cliCtx.toast('Некорректная реальная дата (ГГГГ-ММ-ДД)');
        if (!/^\d{1,2}:\d{2}$/.test(rt)) return __cliCtx.toast('Некорректное реальное время (ЧЧ:ММ)');

        try {
          const res = await __cliCtx.api('/admin/fixture', {
            id: f.id,
            gameDate: gd,
            gameTime: gt,
            realDate: rd,
            realTime: rt,
            stadium: stad,
            neutralField: neut,
            postponed: postp,
            force: true
          });
          f.gameDate = gd;
          f.gameTime = gt;
          f.date = gd;
          f.time = gt;
          f.realDate = rd;
          f.realTime = rt;
          f.stadium = stad;
          f.neutralField = neut;
          if (res?.fixture) f.postponed = !!res.fixture.postponed;
          if (__cliCtx.S.st?.fixtures) {
            const mSt = __cliCtx.S.st.fixtures.find((x: any) => x.id === f.id);
            if (mSt) Object.assign(mSt, { gameDate: gd, gameTime: gt, date: gd, time: gt, realDate: rd, realTime: rt, stadium: stad, neutralField: neut, ...(res?.fixture ? { postponed: !!res.fixture.postponed } : {}) });
          }
          __cliCtx.toast('Дата и время матча успешно сохранены!');
          drawMatch(document.getElementById('app'), id);
        } catch (x: any) {
          __cliCtx.toast('Ошибка: ' + (x.message || x));
        }
      };
    }

    const btnSaveAiNote = __cliCtx.$('#btn_mtab_save_ai_note');
    if (btnSaveAiNote) {
      btnSaveAiNote.onclick = async () => {
        const val = (__cliCtx.$('#mtab_ai_note')?.value || '').trim();
        btnSaveAiNote.disabled = true;
        try {
          await __cliCtx.api('/admin/fixture', { id: f.id, aiNote: val });
          M.adminAiNote = val;
          __cliCtx.toast(val ? 'Пометка для нейросети сохранена!' : 'Пометка для матча очищена');
          drawMatch(document.getElementById('app'), id);
        } catch (x: any) {
          btnSaveAiNote.disabled = false;
          __cliCtx.toast('Ошибка: ' + (x.message || x), true);
        }
      };
    }
    const btnClearAiNote = __cliCtx.$('#btn_mtab_clear_ai_note');
    if (btnClearAiNote) {
      btnClearAiNote.onclick = async () => {
        btnClearAiNote.disabled = true;
        try {
          await __cliCtx.api('/admin/fixture', { id: f.id, aiNote: '' });
          M.adminAiNote = '';
          __cliCtx.toast('Пометка для матча очищена');
          drawMatch(document.getElementById('app'), id);
        } catch (x: any) {
          btnClearAiNote.disabled = false;
          __cliCtx.toast('Ошибка: ' + (x.message || x), true);
        }
      };
    }

    const btnToggleNoRestr = __cliCtx.$('#btn_mtab_toggle_norestr');
    if (btnToggleNoRestr) {
      btnToggleNoRestr.onclick = async () => {
        btnToggleNoRestr.disabled = true;
        const nextVal = !f.noRestrictions;
        try {
          const res = await __cliCtx.api('/admin/fixture', { id: f.id, noRestrictions: nextVal });
          f.noRestrictions = !!res?.fixture?.noRestrictions;
          if (__cliCtx.S.st?.fixtures) {
            const mSt = __cliCtx.S.st.fixtures.find((x: any) => x.id === f.id);
            if (mSt) mSt.noRestrictions = f.noRestrictions;
          }
          __cliCtx.toast(f.noRestrictions ? 'Все ограничения на этот матч сняты' : 'Стандартные ограничения возвращены');
          drawMatch(document.getElementById('app'), id);
        } catch (x: any) {
          btnToggleNoRestr.disabled = false;
          __cliCtx.toast('Ошибка: ' + (x.message || x));
        }
      };
    }

    const btnMtabTd = __cliCtx.$('#btn_mtab_td_apply');
    if (btnMtabTd) {
      btnMtabTd.onclick = () => {
        const side = (document.querySelector('input[name="mtab_td_side"]:checked') as HTMLInputElement | null)?.value || 'home';
        const reason = (__cliCtx.$('#mtab_td_reason')?.value || '').trim();
        const runApply = async () => {
          btnMtabTd.disabled = true;
          const r = await __cliCtx.act(() => __cliCtx.api('/admin/fixture/tech-defeat', { id: f.id, side, reason, force: true }), 'Техническое поражение присуждено');
          if (r) pgMatch(document.getElementById('app'), id);
          else btnMtabTd.disabled = false;
        };
        if (f.status === 'done' || f.status === 'live') {
          __cliCtx.confirmModal({
            title: 'Техническое поражение',
            msg: `Матч «${f.homeName} — ${f.awayName}» уже ${f.status === 'live' ? 'идёт' : 'завершён (' + f.hg + ':' + f.ag + ')'}. Заменить результат на техническое поражение?`,
            okText: 'Присудить ТП',
            okStyle: 'background:#dc2626;color:#fff;font-weight:700',
            onOk: runApply
          });
        } else {
          runApply();
        }
      };
    }
    const btnMtabReset = __cliCtx.$('#btn_mtab_reset_match');
    if (btnMtabReset) {
      btnMtabReset.onclick = () => {
        __cliCtx.confirmModal({
          title: 'Сброс матча',
          msg: 'Сбросить результат и техническое поражение, вернув матч в расписание?',
          okText: 'Сбросить',
          okStyle: 'background:#dc2626;color:#fff;font-weight:700',
          onOk: async () => {
            await __cliCtx.act(() => __cliCtx.api('/admin/fixture', { id: f.id, reset: 1 }), 'Матч сброшен');
            pgMatch(document.getElementById('app'), id);
          }
        });
      };
    }

    const refBodyEl = __cliCtx.$('#mtab_ref_body');
    if (refBodyEl) {
      window.loadAdminRefereesPool?.(false, { light: true, comp: f.comp }).then((pool: any) => {
        if (!document.body.contains(refBodyEl)) return;
        const refs = pool.referees || [];
        const assts = pool.assistants || [];
        const allFx = pool.fixtures || [];
        refBodyEl.innerHTML = `
          ${f.status === 'done' ? '<div style="background:#fffbeb;border:1px solid #fde68a;color:#92400e;padding:8px 12px;border-radius:8px;font-size:12px;margin-bottom:10px">ℹ️ Матч уже завершён — изменение бригады обновит протокол матча.</div>' : ''}
          ${__cliCtx.buildRefereeCrewEditorHtml(f, refs, assts, 'mtab_ref', allFx)}
          <button class="btn" id="btn_save_mtab_referees" type="button" style="background:#2563eb;font-weight:700">💾 Сохранить бригаду арбитров</button>
        `;
        __cliCtx.bindRefereeCrewEditor(refBodyEl, f, refs, assts, 'mtab_ref', __cliCtx.$('#btn_save_mtab_referees'), () => {
          drawMatch(document.getElementById('app'), id);
        }, allFx);
      }).catch((err: any) => {
        refBodyEl.innerHTML = `<div class="warn">Не удалось загрузить судейский корпус: ${__cliCtx.e(err.message || err)}</div>`;
      });
    }

    const btnMtabComm = __cliCtx.$('#btn_mtab_comm');
    if (btnMtabComm) {
      btnMtabComm.onclick = () => {
        window.openMatchCommentatorModal?.(f, () => drawMatch(document.getElementById('app'), id));
      };
    }

    const askBtn = __cliCtx.$('#ask');
    if (askBtn) askBtn.onclick = async () => {
      const ansEl = __cliCtx.$('#ans');
      if (ansEl) ansEl.innerHTML = '<div class="qa">Думаю…</div>';
      try {
        const r = await __cliCtx.api('/admin/ask', { fid: f.id, question: __cliCtx.$('#q')?.value || '' });
        if (ansEl) ansEl.innerHTML = `<div class="qa">${__cliCtx.e(r.answer)}</div>`;
      } catch (x: any) {
        if (ansEl) ansEl.innerHTML = `<div class="warn">${__cliCtx.e(x.message)}</div>`;
      }
    };
  }
}
function renderSoccerPitch11(players: any, coach: any, formation: any, extra: any) {
  if (!players || !players.length) {
    return '<div class="empty panel">Символическая сборная формируется после сыгранных матчей.</div>';
  }

  const effPos = (p: any) => String(p.slotPos || p.pos || '').toUpperCase();
  const gkList = players.filter((p: any) => ['ВР', 'GK'].includes(effPos(p)));
  const defOrder : Record<string, any> = { ЛЗ: 0, ЛФЗ: 0, LB: 0, ЦЗ: 1, ЗАЩ: 1, CB: 1, DEF: 1, ПЗ: 2, ПФЗ: 2, RB: 2 };
  const midOrder : Record<string, any> = { ЛП: 0, LM: 0, ОП: 1, DM: 1, ЦП: 2, CM: 2, MID: 2, АП: 3, AM: 3, ПП: 4, RM: 4 };
  const fwdOrder : Record<string, any> = { ЛВ: 0, LW: 0, ЦФ: 1, НАП: 1, ST: 1, СТ: 1, FWD: 1, ПВ: 2, RW: 2 };
  const defList = players.filter((p: any) => !gkList.includes(p) && effPos(p) in defOrder).sort((a: any, b: any) => (defOrder[effPos(a)] ?? 1) - (defOrder[effPos(b)] ?? 1));
  const midList = players.filter((p: any) => !gkList.includes(p) && !defList.includes(p) && effPos(p) in midOrder).sort((a: any, b: any) => (midOrder[effPos(a)] ?? 2) - (midOrder[effPos(b)] ?? 2));
  const fwdList = players.filter((p: any) => !gkList.includes(p) && !defList.includes(p) && !midList.includes(p) && effPos(p) in fwdOrder).sort((a: any, b: any) => (fwdOrder[effPos(a)] ?? 1) - (fwdOrder[effPos(b)] ?? 1));

  const remaining = players.filter((p: any) => !gkList.includes(p) && !defList.includes(p) && !midList.includes(p) && !fwdList.includes(p));
  while (remaining.length) {
    const rem = remaining.shift();
    if (gkList.length < 1) gkList.push(rem);
    else midList.push(rem);
  }
  const fmLabel = formation || `${defList.length}-${midList.length}-${fwdList.length}`;
  const isAi = extra?.selectionSource === 'ai';

  const pCard = (p: any) => {
    if (!p) return '<div class="pitch-player" style="visibility:hidden"></div>';
    const tLogo = p.teamLogo || __cliCtx.teamLogo(p.team);
    const rat = p.rating != null && Number(p.rating) > 0 ? (+p.rating).toFixed(1) : (p.avgRating != null && Number(p.avgRating) > 0 ? (+p.avgRating).toFixed(1) : '—');
    const statText = p.stat || (p.g ? `${p.g}Г ${p.a || 0}П` : (p.sv ? `${p.sv} сейвов` : (p.tk ? `${p.tk} отб.` : '')));
    const dispPos = p.slotPos && p.pos && String(p.slotPos).toUpperCase() !== String(p.pos).toUpperCase() ? `${p.slotPos} (${p.pos})` : (p.slotPos || p.pos);
    const torBadge = p.torCount > 0 ? `<div style="font:700 9.5px Onest,system-ui,sans-serif;background:rgba(13,47,33,0.82);color:#fde68a;padding:1px 5px;border-radius:4px;margin-top:2px" title="Попаданий в сборную тура за сезон">⭐ ${p.torCount}× сб. тура</div>` : '';
    const whyTitle = p.aiReason || p.reason || '';
    return `
    <div class="pitch-player" ${whyTitle ? `title="${__cliCtx.e(whyTitle)}"` : ''}>
      <div class="pitch-player-avatar">
        ${tLogo ? `<img src="${tLogo}" alt=""/>` : '⚽'}
        <div class="pitch-player-rating">${rat}</div>
      </div>
      <div class="pitch-player-name">${__cliCtx.e(p.n || p.name)}</div>
      <div class="pitch-player-team">${__cliCtx.e(p.team)} · ${__cliCtx.e(dispPos)}</div>
      ${statText ? `<div class="pitch-player-stat">${__cliCtx.e(statText)}</div>` : ''}
      ${torBadge}
    </div>`;
  };

  const playersWithReasons = players.filter((p: any) => (p.aiReason || p.reason || '').trim());

  return `
  ${coach ? `
  <div class="panel" style="display:flex;align-items:flex-start;gap:14px;background:var(--soft);margin-bottom:12px">
    <div style="font-size:32px;line-height:1">👔</div>
    <div style="flex:1;min-width:0">
      <div class="row" style="gap:6px;margin-bottom:4px;flex-wrap:wrap">
        <span class="tag" style="background:#ffd700;color:#453300;font-weight:700">${__cliCtx.e(coach.title || 'Тренер сборной')}</span>
        <span class="tag">${__cliCtx.e(coach.teamName)}</span>
        ${isAi ? '<span class="small muted">Выбор нейросети</span>' : ''}
      </div>
      <h3 style="margin:0">${__cliCtx.e(coach.coach?.name || coach.name)}</h3>
      ${coach.reason ? `<p style="margin:6px 0 0;font-size:13.5px;line-height:1.45;color:var(--ink)">${__cliCtx.e(coach.reason)}</p>` : ''}
      ${__cliCtx.S.me?.role === 'admin' && (coach.coach?.styleTitle || coach.style) ? `<div class="small muted" style="margin-top:4px">${__cliCtx.e(coach.coach?.styleTitle || coach.style)}</div>` : ''}
    </div>
  </div>` : ''}
  ${extra?.teamReason ? `
  <div class="panel" style="margin-bottom:12px;padding:12px 14px;background:var(--panel)">
    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:4px">
      <strong style="font-size:13.5px;color:var(--deep)">📋 Сборная тура · Схема ${__cliCtx.e(fmLabel)}</strong>
      ${isAi ? '<span class="small muted">Сформировано нейросетью</span>' : ''}
    </div>
    <p style="margin:0;font-size:13.5px;line-height:1.45;color:var(--ink)">${__cliCtx.e(extra.teamReason)}</p>
  </div>` : ''}
  <div class="pitch-container">
    <div class="pitch-center-circle"></div>
    <div class="pitch-center-line"></div>
    <div class="pitch-penalty-top"></div>
    <div class="pitch-penalty-bottom"></div>
    <div style="position:relative;z-index:2;text-align:center;margin-bottom:8px">
      <span style="display:inline-block;background:rgba(0,0,0,0.48);color:#fff;font:700 11.5px Onest,system-ui,sans-serif;padding:3px 11px;border-radius:12px;border:1px solid rgba(255,255,255,0.28)">Схема ${__cliCtx.e(fmLabel)}</span>
    </div>
    ${fwdList.length ? `<div class="pitch-row">${fwdList.map(pCard).join('')}</div>` : ''}
    ${midList.length ? `<div class="pitch-row">${midList.map(pCard).join('')}</div>` : ''}
    ${defList.length ? `<div class="pitch-row">${defList.map(pCard).join('')}</div>` : ''}
    <div class="pitch-row">
      ${pCard(gkList[0] || players[0])}
    </div>
  </div>
  ${playersWithReasons.length ? `
  <div class="panel" style="margin-top:12px">
    <h3 style="margin:0 0 10px;font-size:15px">Почему эти игроки попали в сборную тура</h3>
    <div class="grid g2" style="gap:8px">
      ${playersWithReasons.map((p: any) => {
        const dispPos = p.slotPos || p.pos;
        const tLogo = p.teamLogo || __cliCtx.teamLogo(p.team);
        const rat = p.rating != null && Number.isFinite(+p.rating) && +p.rating > 0 ? (+p.rating).toFixed(1) : '—';
        return `<div style="display:flex;align-items:flex-start;gap:10px;padding:8px 10px;border:1px solid var(--line);border-radius:8px;background:var(--soft)">
          ${tLogo ? `<img src="${tLogo}" alt="" style="width:22px;height:22px;object-fit:contain;flex-shrink:0;margin-top:2px"/>` : ''}
          <div style="flex:1;min-width:0">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:6px">
              <strong style="font-size:13px;color:var(--ink)">${__cliCtx.e(dispPos)} · ${__cliCtx.e(p.n || p.name)}</strong>
              <span class="small muted" style="font-variant-numeric:tabular-nums">${__cliCtx.e(p.team)} · ${rat}</span>
            </div>
            <div class="small" style="margin-top:2px;line-height:1.4;color:var(--muted)">${__cliCtx.e(p.aiReason || p.reason)}</div>
          </div>
        </div>`;
      }).join('')}
    </div>
  </div>` : ''}`;
}
let LD = { comp: 'rpl', tab: 'ind', view: 'p', metric: 'g', per90: false, minMins: 0, ageGroup: 'all', sort: 'g', teamMode: 'stats', teamRound: 'all', teamAgeSort: 'avgAge', teamAgeDir: 'asc', round: '', month: '', fpAll: false, peoplesAll: false };
}
