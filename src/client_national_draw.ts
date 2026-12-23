// National team page & interactive live draw studio
// Extracted from src/app_client.js and migrated to TypeScript.
export function registerClientNationalDraw(__cliCtx: any) {
  Object.defineProperties(__cliCtx, {
    DRAW_CTX: { enumerable: true, configurable: true, get: () => DRAW_CTX },
    WEATHER_CITY: { enumerable: true, configurable: true, get: () => WEATHER_CITY, set: (v: any) => { WEATHER_CITY = v; } },
    WEATHER_DATE: { enumerable: true, configurable: true, get: () => WEATHER_DATE, set: (v: any) => { WEATHER_DATE = v; } },
    pgDraw: { enumerable: true, configurable: true, get: () => pgDraw },
    pgNational: { enumerable: true, configurable: true, get: () => pgNational },
    updateDrawViewersDisplay: { enumerable: true, configurable: true, get: () => updateDrawViewersDisplay }
  });

const NT_QUOTA_DEFAULTS: Record<string, any> = {
  extended: { ВР: 4, ЛЗ: 3, ЦЗ: 7, ПЗ: 3, ОП: 4, ЛП: 2, ЦП: 5, ПП: 2, АП: 3, ЛВ: 2, ЦФ: 3, ПВ: 2 },
  final: { ВР: 3, ЛЗ: 2, ЦЗ: 4, ПЗ: 2, ОП: 2, ЛП: 1, ЦП: 3, ПП: 1, АП: 2, ЛВ: 2, ЦФ: 2, ПВ: 1 }
};
const NT_POS_ORDER: Record<string, any> = {
  ВР: 0,
  ЛЗ: 1, ЛФЗ: 2, ЦЗ: 3, ПЗ: 4, ПФЗ: 5,
  ОП: 6, ЛП: 7, ЦП: 8, ПП: 9, АП: 10,
  ЛВ: 11, ЦФ: 12, СТ: 13, ПВ: 14
};
function sortNationalList(list: any, sortKey: any = __cliCtx.NT_SORT, sortDir: any = __cliCtx.NT_SORT_DIR) {
  const dir = sortDir === 'desc' ? -1 : 1;
  const posIdx = (p: any) => NT_POS_ORDER[String(p?.pos || '')] ?? 99;
  const clubStr = (p: any) => String(p?.teamName || p?.abroadClub || (p?.teamId ? __cliCtx.teamName(p.teamId) : '') || '');
  const ageVal = (p: any) => (p?.age != null ? Number(p.age) : 99);
  const nameStr = (p: any) => String(p?.name || '');
  return [...(list || [])].sort((a: any, b: any) => {
    if (sortKey === 'club') {
      const c = __cliCtx.RU_COLLATOR.compare(clubStr(a), clubStr(b)) * dir;
      if (c !== 0) return c;
      if (posIdx(a) !== posIdx(b)) return posIdx(a) - posIdx(b);
      if (ageVal(a) !== ageVal(b)) return ageVal(a) - ageVal(b);
      return __cliCtx.RU_COLLATOR.compare(nameStr(a), nameStr(b));
    }
    if (sortKey === 'age') {
      const av = ageVal(a), bv = ageVal(b);
      if (av !== bv) return (av - bv) * dir;
      if (posIdx(a) !== posIdx(b)) return posIdx(a) - posIdx(b);
      const c = __cliCtx.RU_COLLATOR.compare(clubStr(a), clubStr(b));
      if (c !== 0) return c;
      return __cliCtx.RU_COLLATOR.compare(nameStr(a), nameStr(b));
    }
    if (sortKey === 'matches' || sortKey === 'goals' || sortKey === 'assists' || sortKey === 'rating') {
      const val = (p: any) => sortKey === 'rating' ? Number(p?.avgRating || p?.rating || 0) : Number(p?.[sortKey] || 0);
      const d = (val(a) - val(b)) * dir;
      if (d !== 0) return d;
    }
    const pCmp = (posIdx(a) - posIdx(b)) * (sortKey === 'pos' ? dir : 1);
    if (pCmp !== 0) return pCmp;
    const cCmp = __cliCtx.RU_COLLATOR.compare(clubStr(a), clubStr(b));
    if (cCmp !== 0) return cCmp;
    if (ageVal(a) !== ageVal(b)) return ageVal(a) - ageVal(b);
    return __cliCtx.RU_COLLATOR.compare(nameStr(a), nameStr(b));
  });
}
async function pgNational(app: any, subTeam?: any) {
  const rSeq = __cliCtx.ROUTE_SEQ;
  const ntSeq = ++__cliCtx.NT_RENDER_SEQ;
  if ((subTeam === 'u21' || subTeam === 'main') && __cliCtx.NT_TEAM !== subTeam) {
    __cliCtx.NT_TEAM = subTeam;
    __cliCtx.NT_VIEW_STAGE = null;
    __cliCtx.NT_ADD_QUERY = '';
  } else if (subTeam === 'u21' || subTeam === 'main') {
    __cliCtx.NT_TEAM = subTeam;
  }
  const isU21 = __cliCtx.NT_TEAM === 'u21';
  const teamLabel = isU21 ? 'Россия U21' : 'Россия';
  const isAdmin = __cliCtx.S.me?.role === 'admin';
  const [data, plData] = await Promise.all([
    __cliCtx.api(`/national?team=${__cliCtx.NT_TEAM}`),
    isAdmin ? __cliCtx.api(`/admin/players?eligible=${__cliCtx.NT_TEAM}&limit=5000&compact=1`) : Promise.resolve([])
  ]);
  if (rSeq !== __cliCtx.ROUTE_SEQ || ntSeq !== __cliCtx.NT_RENDER_SEQ || !app.isConnected) return;
  const cur = data.current || { title: isU21 ? 'Ближайшая пауза молодёжной сборной U21' : 'Ближайшая пауза на матчи сборных', stage: 'extended', extendedPlayers: [], finalPlayers: [], matches: [] };
  const archive = data.archive || [];
  const allPlayers = Array.isArray(plData) ? plData : sortNationalList(plData?.players || [], 'pos', 'asc');
  const activeStage = (__cliCtx.NT_VIEW_STAGE === 'extended' || __cliCtx.NT_VIEW_STAGE === 'final')
    ? __cliCtx.NT_VIEW_STAGE
    : (cur.stage === 'final' ? 'final' : 'extended');
  const activeList = activeStage === 'final' ? (cur.finalPlayers || []) : (cur.extendedPlayers || []);
  const activeIds = new Set(activeList.map((x: any) => x.id));
  const finalIds = new Set((cur.finalPlayers || []).map((x: any) => x.id));
  const seniorFinalIds = new Set(isU21 && Array.isArray(cur.seniorFinalIds) ? cur.seniorFinalIds : []);
  const addSourcePlayers = (activeStage === 'final'
    ? sortNationalList([...(cur.extendedPlayers || [])], 'pos', 'asc')
    : allPlayers).filter((p: any) => !(isU21 && seniorFinalIds.has(p.id)));
  const normNtSearch = (s: any) => String(s || '').toLowerCase().replace(/ё/g, 'е').trim();
  const filterAddPlayers = (q: any) => {
    const tokens = normNtSearch(q).split(/\s+/).filter(Boolean);
    if (!tokens.length) return addSourcePlayers;
    return addSourcePlayers.filter((p: any) => {
      const clubStr = p.abroadClub ? `${p.abroadClub} ${p.abroadCountry || ''}` : (p.teamName || __cliCtx.teamName(p.teamId));
      const hay = normNtSearch(`${p.name || ''} ${clubStr || ''} ${p.pos || ''}`);
      return tokens.every((t: any) => hay.includes(t));
    });
  };
  const renderAddPlayerOptions = (list: any) => {
    if (!list.length) {
      return activeStage === 'final' && !(cur.extendedPlayers || []).length
        ? '<option value="">— Сначала добавьте игроков в расширенный состав —</option>'
        : '<option value="">— Игроки не найдены —</option>';
    }
    return list.slice(0, 400).map((p: any) => {
      const clubTitle = p.abroadClub
        ? `${p.abroadClub}${p.abroadCountry ? ' · ' + p.abroadCountry : ''}`
        : (p.teamName || __cliCtx.teamName(p.teamId));
      return `<option value="${p.id}">${activeIds.has(p.id) ? '✓ ' : ''}${(p.abroadClub || p.isAbroad) ? '🌍 ' : ''}[${__cliCtx.e(p.pos)}] ${__cliCtx.e(p.name)} — ${__cliCtx.e(clubTitle)}${p.age != null ? ', ' + p.age + ' л.' : ''}${p.matches > 0 ? `, ${p.matches}м ${p.goals || 0}+${p.assists || 0}` : ''}${activeIds.has(p.id) ? ' (уже в списке)' : ''}</option>`;
    }).join('');
  };
  const initFilteredAddPlayers = filterAddPlayers(__cliCtx.NT_ADD_QUERY);

  const sortArrow = (k: any) => __cliCtx.NT_SORT === k ? (__cliCtx.NT_SORT_DIR === 'desc' ? ' ▼' : ' ▲') : '';
  const thSort = (k: any, label: any, alignLeft: any = false) =>
    `<th class="${alignLeft ? 'l' : ''}" data-nt-sort="${k}" style="cursor:pointer;user-select:none;white-space:nowrap" title="Сортировать">${label}${sortArrow(k)}</th>`;

  const renderPlayersTable = (list: any, canEdit: any, interactiveSort: any = true, stageMode: any = activeStage) => {
    if (!list.length) {
      return `<div class="empty">${stageMode === 'final' ? 'Основной состав сборной ещё не сформирован (переведите игроков из расширенного состава).' : 'Расширенный состав на ближайшую паузу ещё не опубликован.'}</div>`;
    }
    const sortedList = sortNationalList(list, __cliCtx.NT_SORT, __cliCtx.NT_SORT_DIR);
    return `<div class="scroll-hint"><span>👉 Прокручивайте состав вправо</span></div><div class="wrap"><table class="nt-table">
      <thead><tr><th>№</th><th class="l">Игрок</th>${interactiveSort ? thSort('pos', 'Поз.') : '<th>Поз.</th>'}${interactiveSort ? thSort('age', 'Возр.') : '<th>Возр.</th>'}${interactiveSort ? thSort('club', 'Клуб', true) : '<th class="l">Клуб</th>'}${interactiveSort ? thSort('matches', 'Матчи') : '<th>Матчи</th>'}${interactiveSort ? thSort('goals', 'Голы') : '<th>Голы</th>'}${interactiveSort ? thSort('assists', 'Пасы') : '<th>Пасы</th>'}${interactiveSort ? thSort('rating', 'Оценка') : '<th>Оценка</th>'}${canEdit ? '<th></th>' : ''}</tr></thead>
      <tbody>
        ${sortedList.map((p: any, i: any) => `<tr>
          <td><b>${i + 1}</b></td>
          <td class="l"><b>${__cliCtx.e(p.name)}</b>${p.isAbroad ? ' <span class="tag sm" style="background:#eff6ff;color:#1d4ed8;border-color:#bfdbfe;font-size:10.5px">🌍 Легионер</span>' : ''}</td>
          <td><span class="tag">${__cliCtx.e(p.pos)}</span></td>
          <td class="small muted">${p.age != null ? `${p.age} л.` : '—'}</td>
          <td class="l"><div class="t-cell">${(p.teamLogo || __cliCtx.teamLogo(p.abroadClub || p.teamName)) ? `<img class="t-logo" src="${p.teamLogo || __cliCtx.teamLogo(p.abroadClub || p.teamName)}" alt=""/>` : ''}<span>${__cliCtx.e(p.teamName)}${p.isAbroad && p.abroadCountry && !String(p.teamName || '').includes(p.abroadCountry) ? ` <span class="muted small">(${__cliCtx.e(p.abroadCountry)})</span>` : ''}</span></div></td>
          <td>${p.matches || 0}</td>
          <td>${p.goals || 0}</td>
          <td>${p.assists || 0}</td>
          <td>${Number(p.avgRating || p.rating || 0) > 0 ? `<span class="tag sm" style="background:#f0fdf4;color:#15803d;border-color:#86efac">★ ${Number(p.avgRating || p.rating).toFixed(2)}</span>` : '<span class="muted">—</span>'}</td>
          ${canEdit ? `<td><div class="row" style="gap:6px;flex-wrap:nowrap;justify-content:flex-end">${stageMode === 'extended' ? (finalIds.has(p.id) ? '<span class="tag sm" style="background:#dcfce7;color:#15803d;border-color:#86efac;font-weight:700;white-space:nowrap">✓ В основном</span>' : `<button class="btn sm" data-nt-to-final="${p.id}" title="Быстро перевести игрока в основной состав">+ В основной</button>`) : ''}<button class="btn alt sm" data-nt-rem="${p.id}">Убрать</button></div></td>` : ''}
        </tr>`).join('')}
      </tbody>
    </table></div>`;
  };

  const breaks = (data.breaks || []).filter((b: any) => b.id.startsWith('ib_'));
  const breakDateOptions = breaks.map((b: any) => {
    const opts: any = [];
    let curD = b.start;
    while (curD <= b.end) {
      opts.push(`<option value="${curD}">${__cliCtx.fmtD(curD)} (${__cliCtx.fmtDayOfWeek(curD)})</option>`);
      curD = __cliCtx.addDaysStr(curD, 1);
    }
    return `<optgroup label="${__cliCtx.e(b.name)} (${__cliCtx.fmtD(b.start)} — ${__cliCtx.fmtD(b.end)})">${opts.join('')}</optgroup>`;
  }).join('');

  const renderMatches = (matches: any, canEdit?: any) => {
    if (!matches || !matches.length) return '<div class="empty">Товарищеские матчи на эту паузу ещё не назначены.</div>';
    const rusLogo = isU21 ? '/logos/russia-u21.svg' : '/logos/russia.svg';
    return `<div style="display:grid;gap:8px">
      ${matches.map((m: any) => {
        const oppLogo = m.opponentLogo || __cliCtx.teamLogo(m.opponent);
        const gDate = m.gameDate || m.date;
        const gTime = m.gameTime || m.time || '19:00';
        const rDate = m.realDate || m.date;
        const rTime = m.realTime || m.time || '19:00';
        const st = m.status || 'scheduled';
        let stTag = `<span class="tag">${isU21 ? 'Товарищеский матч U21' : 'Товарищеский матч'}</span>`;
        if (st === 'done' && m.hg != null && m.ag != null) {
          stTag = `<span class="tag" style="background:#166534;color:#fff;font-weight:700">${m.hg}:${m.ag}${m.pen ? ` (пен. ${m.pen.hg}:${m.pen.ag})` : ''}</span>`;
        } else if (st === 'live') {
          stTag = `<span class="tag live">LIVE${m.hg != null && m.ag != null ? ` ${m.hg}:${m.ag}` : ''}</span>`;
        } else if (st === 'generating') {
          stTag = `<span class="tag" style="background:#fef3c7;color:#92400e">Идёт генерация…</span>`;
        } else if (st === 'queued') {
          stTag = `<span class="tag" style="background:#e0f2fe;color:#0369a1">В очереди</span>`;
        }
        return `<div class="row sp" style="padding:10px 14px;background:var(--soft);border-radius:8px;gap:8px;flex-wrap:wrap">
        <div class="row" style="gap:12px;align-items:center;flex-wrap:wrap">
          <div style="display:flex;align-items:center;gap:8px">
            <img src="${m.home ? rusLogo : (oppLogo || rusLogo)}" alt="" class="t-logo" style="width:24px;height:24px;object-fit:contain"/>
            <b>${m.home ? `${teamLabel} — ${__cliCtx.e(m.opponent)}` : `${__cliCtx.e(m.opponent)} — ${teamLabel}`}</b>
            <img src="${m.home ? (oppLogo || rusLogo) : rusLogo}" alt="" class="t-logo" style="width:24px;height:24px;object-fit:contain"/>
          </div>
          <div class="small muted" style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
            <span>🎮 Игровое: <b>${__cliCtx.fmtD(gDate)} (${__cliCtx.fmtDayOfWeek(gDate)}) ${__cliCtx.e(gTime)}</b></span>
            <span>·</span>
            <span>⏰ Настоящее: <b>${__cliCtx.fmtD(rDate)} ${__cliCtx.e(rTime)} МСК</b></span>
          </div>
        </div>
        <div class="row" style="gap:8px;align-items:center">
          ${stTag}
          ${m.fixtureId ? `<a class="btn alt sm" href="#/match/${__cliCtx.e(m.fixtureId)}">${st === 'live' ? 'Смотреть' : (st === 'done' ? 'Обзор' : 'Матч')}</a>` : ''}
          ${canEdit ? `<button class="btn alt sm" data-nt-del-match="${m.id}" title="Удалить матч" style="color:#ef4444;border-color:rgba(239,68,68,0.3)">✕</button>` : ''}
        </div>
      </div>`;
      }).join('')}
    </div>`;
  };

  const getNtPosConfig = (stKey: any) => {
    const k = stKey === 'final' ? 'final' : 'extended';
    const base = { ...(NT_QUOTA_DEFAULTS[k]), ...(cur.posConfig?.[k] || {}), ...(__cliCtx.NT_POS_CONFIG_DRAFT[__cliCtx.NT_TEAM]?.[k] || {}) };
    const out: any = {};
    for (const g of __cliCtx.NT_QUOTA_GROUPS) {
      for (const p of g.poses) out[p] = Math.max(0, Math.min(20, Math.round(Number(base[p]) || 0)));
    }
    return out;
  };
  const sumNtPosConfig = (cfg: any) => Object.values(cfg || {}).reduce((s: any, n: any) => s + (Number(n) || 0), 0);
  const extCfg = getNtPosConfig('extended');
  const finCfg = getNtPosConfig('final');
  const extTargetTotal = sumNtPosConfig(extCfg) || 40;
  const finTargetTotal = sumNtPosConfig(finCfg) || 25;
  const quotaStage = (__cliCtx.NT_POS_QUOTA_STAGE === 'extended' || __cliCtx.NT_POS_QUOTA_STAGE === 'final')
    ? __cliCtx.NT_POS_QUOTA_STAGE
    : activeStage;
  const activeQuotaCfg = quotaStage === 'final' ? finCfg : extCfg;
  const activeQuotaTotal = sumNtPosConfig(activeQuotaCfg);

  let body = '';
  if (__cliCtx.NT_TAB === 'current') {
    body = `
      <div class="panel">
        <div class="row sp" style="margin-bottom:10px;flex-wrap:wrap;gap:8px">
          <div>
            <h3 style="margin:0">${__cliCtx.e(cur.title)}</h3>
            <div class="small muted">${activeStage === 'final' ? `Основной состав (попадают в сборную, план: ${finTargetTotal}) · В составе: ${activeList.length}` : `Расширенный состав (кандидаты, план: ${extTargetTotal}) · В списке: ${activeList.length} · В основном составе: ${(cur.finalPlayers || []).length}`}${isU21 ? ' · Возрастной лимит: до 21 года' : ''}</div>
          </div>
          <div class="row" style="gap:6px;flex-wrap:wrap">
            <button class="btn ${activeStage === 'extended' ? '' : 'alt'} sm" data-nt-stage="extended">Расширенный состав (${(cur.extendedPlayers || []).length})</button>
            <button class="btn ${activeStage === 'final' ? '' : 'alt'} sm" data-nt-stage="final">Основной состав (${(cur.finalPlayers || []).length})</button>
            ${isAdmin ? `<button type="button" class="btn sm" id="nt_pub_active" style="background:#0284c7;color:#fff" ${activeList.length ? '' : 'disabled'} title="Отправить открытый сейчас состав в Telegram">📢 Опубликовать в ТГ</button>` : ''}
          </div>
        </div>
        ${activeList.length ? `<div class="row" style="gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:10px">
          <span class="small muted">Сортировка:</span>
          <button class="btn ${__cliCtx.NT_SORT === 'pos' ? '' : 'alt'} sm" data-nt-sort-btn="pos">По позиции${__cliCtx.NT_SORT === 'pos' ? sortArrow('pos') : ''}</button>
          <button class="btn ${__cliCtx.NT_SORT === 'club' ? '' : 'alt'} sm" data-nt-sort-btn="club">По клубу${__cliCtx.NT_SORT === 'club' ? sortArrow('club') : ''}</button>
          <button class="btn ${__cliCtx.NT_SORT === 'age' ? '' : 'alt'} sm" data-nt-sort-btn="age">По возрасту${__cliCtx.NT_SORT === 'age' ? sortArrow('age') : ''}</button>
          <button class="btn ${__cliCtx.NT_SORT === 'goals' ? '' : 'alt'} sm" data-nt-sort-btn="goals">По голам${__cliCtx.NT_SORT === 'goals' ? sortArrow('goals') : ''}</button>
          <button class="btn ${__cliCtx.NT_SORT === 'rating' ? '' : 'alt'} sm" data-nt-sort-btn="rating">По оценке${__cliCtx.NT_SORT === 'rating' ? sortArrow('rating') : ''}</button>
        </div>` : ''}
        <div id="nt_squad_table_wrap">${renderPlayersTable(activeList, isAdmin, true)}</div>
      </div>

      <div class="panel">
        <h3 style="margin:0 0 10px">Товарищеские матчи в эту паузу</h3>
        ${renderMatches(cur.matches, isAdmin)}
      </div>

      ${isAdmin ? `
      <div class="panel" style="border:1.5px solid var(--green)">
        <h3 style="margin:0 0 10px">${isU21 ? 'Управление молодёжной сборной U21 (Админ)' : 'Управление сборной (Админ)'}</h3>
        <div class="row" style="gap:8px;flex-wrap:wrap;margin-bottom:12px">
          <input id="nt_title" value="${__cliCtx.e(cur.title)}" placeholder="Название паузы (например: Ноябрьский сбор 2026)" style="flex:1;min-width:240px">
          <button class="btn" id="nt_gen_ext">Сформировать расширенный (${extTargetTotal}) ИИ</button>
          <button class="btn" id="nt_gen_fin">Сформировать основной (${finTargetTotal}) ИИ</button>
          <button class="btn alt" id="nt_arch_btn">В архив</button>
        </div>
        <div style="margin-bottom:12px;padding:10px 12px;background:var(--soft);border:1px solid var(--border,rgba(148,163,184,0.28));border-radius:8px">
          <div class="row sp" style="gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:8px">
            <div class="row" style="gap:6px;flex-wrap:wrap;align-items:center">
              <span class="small" style="font-weight:700">🎯 Игроков на позицию:</span>
              <button type="button" class="btn ${quotaStage === 'extended' ? '' : 'alt'} sm" data-nt-qstage="extended">Расширенный (${extTargetTotal})</button>
              <button type="button" class="btn ${quotaStage === 'final' ? '' : 'alt'} sm" data-nt-qstage="final">Основной (${finTargetTotal})</button>
            </div>
            <div class="row" style="gap:8px;align-items:center">
              <span class="small muted">Итого: <b id="nt_pos_total">${activeQuotaTotal}</b></span>
              <button type="button" class="btn alt sm" id="nt_pos_reset">Сбросить (${quotaStage === 'final' ? 25 : 40})</button>
            </div>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:flex-end">
            ${__cliCtx.NT_QUOTA_GROUPS.map((grp: any) => `
              <div style="display:flex;flex-direction:column;gap:4px">
                <span class="small muted" style="font-size:11px;font-weight:600">${grp.label}</span>
                <div style="display:flex;gap:5px;flex-wrap:wrap">
                  ${grp.poses.map((pos: any) => `
                    <label style="display:flex;flex-direction:column;align-items:center;gap:2px;font-size:11px;font-weight:600">
                      <span>${pos}</span>
                      <input type="number" min="0" max="20" step="1" data-nt-pos-input="${pos}" value="${activeQuotaCfg[pos]}" style="width:48px;padding:4px 5px;text-align:center;font-size:12.5px">
                    </label>
                  `).join('')}
                </div>
              </div>
            `).join('')}
          </div>
        </div>
        <div class="row" style="gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:12px;padding:10px 12px;background:rgba(2,132,199,0.08);border:1px solid rgba(2,132,199,0.28);border-radius:8px">
          <span class="small" style="font-weight:700;color:#0369a1">📢 Публикация состава в Telegram:</span>
          <select id="nt_pub_target" style="width:auto;min-width:210px;padding:6px 10px;font-size:13px">
            <option value="channel"${__cliCtx.NT_PUB_TARGET === 'channel' ? ' selected' : ''}>В каналы (${isU21 ? 'Россия U21' : 'Сборная'} + ТВ)</option>
            <option value="channel_and_bot"${__cliCtx.NT_PUB_TARGET === 'channel_and_bot' ? ' selected' : ''}>В каналы и всем в бот</option>
            <option value="bot_all"${__cliCtx.NT_PUB_TARGET === 'bot_all' ? ' selected' : ''}>Всем пользователям в бот</option>
          </select>
          <button type="button" class="btn sm" id="nt_pub_ext" style="background:#0284c7;color:#fff" ${(cur.extendedPlayers || []).length ? '' : 'disabled'}>Расширенный (${(cur.extendedPlayers || []).length})</button>
          <button type="button" class="btn sm" id="nt_pub_fin" style="background:#0284c7;color:#fff" ${(cur.finalPlayers || []).length ? '' : 'disabled'}>Основной (${(cur.finalPlayers || []).length})</button>
          <button type="button" class="btn alt sm" id="nt_pub_both" ${((cur.extendedPlayers || []).length && (cur.finalPlayers || []).length) ? '' : 'disabled'}>Оба состава сразу</button>
          ${cur.lastPublishedTelegram?.at ? `<span class="small muted" style="margin-left:auto">Опубликовано: ${__cliCtx.e(new Date(cur.lastPublishedTelegram.at).toLocaleString('ru-RU', { timeZone: 'Europe/Moscow', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }))} МСК</span>` : ''}
        </div>
        <div style="margin-bottom:12px">
          <div class="row" style="gap:8px;flex-wrap:wrap;margin-bottom:4px">
            <input id="nt_add_search" type="search" value="${__cliCtx.e(__cliCtx.NT_ADD_QUERY)}" placeholder="${activeStage === 'final' ? '🔍 Поиск игрока из расширенного состава...' : '🔍 Поиск футболиста по ФИО (или клубу)...'}" autocomplete="off" style="flex:1;min-width:220px">
            <select id="nt_add_pid" style="flex:1.4;min-width:260px">
              ${renderAddPlayerOptions(initFilteredAddPlayers)}
            </select>
            <button class="btn alt" id="nt_add_btn" ${initFilteredAddPlayers.length ? '' : 'disabled'}>Добавить в ${activeStage === 'final' ? 'основной состав' : 'расширенный состав'}</button>
          </div>
          <div id="nt_add_count" class="small muted">${activeStage === 'final' ? (addSourcePlayers.length ? `Из расширенного состава: ${initFilteredAddPlayers.length} из ${addSourcePlayers.length}` : 'В основной состав можно добавить только игроков из расширенного состава') : (__cliCtx.NT_ADD_QUERY.trim() ? `Найдено: ${initFilteredAddPlayers.length} из ${addSourcePlayers.length}${initFilteredAddPlayers.length > 400 ? ' (показаны первые 400 — уточните ФИО)' : ''}` : `Доступно игроков: ${addSourcePlayers.length}${addSourcePlayers.length > 400 ? ' (в списке первые 400 — введите ФИО для поиска по всем)' : ''}`)}</div>
        </div>
        <div style="margin-bottom:6px;font-size:12px;color:var(--muted)">
          ℹ️ <b>Товарищеские матчи ${isU21 ? 'сборной U21' : 'сборной'}:</b> выберите соперника, игровое время в окне ФИФА и настоящее время матча (МСК)
        </div>
        <div class="row" style="gap:8px;flex-wrap:wrap;align-items:flex-end">
          <label class="small" style="flex:2;min-width:180px">Соперник<br><input id="nt_opp" list="${isU21 ? 'nat_opp_u21_list' : 'nat_opp_main_list'}" placeholder="${isU21 ? 'Соперник (например: Россия, Сербия U21, Беларусь U21)' : 'Соперник (например: Россия U21, Сербия, Камерун)'}" style="width:100%"></label>
          <button type="button" class="btn alt sm" id="nt_opp_quick_ru" style="margin-bottom:0" title="Подставить соперника">${isU21 ? '🇷🇺 Россия' : '⚡ Россия U21'}</button>
          <label class="small" style="flex:2;min-width:200px">🎮 Игровая дата (пауза ФИФА)<br><select id="nt_date" style="width:100%">${breakDateOptions || '<option value="2026-11-14">2026-11-14</option>'}</select></label>
          <label class="small" style="width:85px">🎮 Время<br><input id="nt_time" value="19:00" style="width:100%"></label>
          <label class="small" style="flex:1;min-width:140px">⏰ Настоящая дата<br><input type="date" id="nt_real_date" style="width:100%"></label>
          <label class="small" style="width:85px">⏰ Время<br><input id="nt_real_time" value="19:00" style="width:100%"></label>
          <button class="btn alt" id="nt_add_match" style="margin-bottom:0">Добавить матч</button>
        </div>
      </div>` : ''}`;
  } else {
    body = archive.length ? archive.map((a: any) => {
      const list = Array.isArray(a.finalPlayers) ? a.finalPlayers : [];
      return `<div class="panel">
        <div class="row sp" style="margin-bottom:10px">
          <b>${__cliCtx.e(a.title)}</b>
          <span class="small muted">Архив · ${__cliCtx.e(a.archivedAt || '')} · Игроков: ${list.length}</span>
        </div>
        ${renderMatches(a.matches)}
        <div style="margin-top:10px">${renderPlayersTable(list, false, false, 'final')}</div>
      </div>`;
    }).join('') : '<div class="panel"><div class="empty">Архив сборов пуст.</div></div>';
  }

  const coachName = data.coach?.name && data.coach.name !== 'Не назначен' ? data.coach.name : (isU21 ? 'Иван Шабаров' : 'Валерий Карпин');
  app.innerHTML = `
  <div class="comp-banner" style="display:flex;align-items:center;gap:18px">
    <img src="${isU21 ? '/logos/russia-u21.svg' : '/logos/russia.svg'}" alt="${isU21 ? 'Сборная России U21' : 'Сборная России'}" class="comp-banner-logo" style="width:72px;height:72px;object-fit:contain;filter:drop-shadow(0 2px 6px rgba(0,0,0,0.25))" onerror="this.style.display='none'"/>
    <div>
      <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
        <h1 class="comp-banner-title" style="margin:0">${isU21 ? 'Молодёжная сборная России U21' : 'Сборная России'}</h1>
        ${isU21 ? '<span class="tag" style="background:#4f46e5;color:#fff;border-color:#4338ca;font-weight:700">До 21 года</span>' : ''}
      </div>
      <div class="comp-banner-sub">${isU21 ? 'Игроки до 21 года включительно · Вызов на международную паузу, товарищеские матчи и архив сборов' : 'Вызов игроков на международную паузу, товарищеские матчи и архив сборов'} · Главный тренер: <b>${__cliCtx.e(coachName)}</b></div>
    </div>
  </div>
  <div class="tabs" style="margin-bottom:10px">
    <button data-nt-team="main" class="${__cliCtx.NT_TEAM === 'main' ? 'on' : ''}">🇷🇺 Основная сборная</button>
    <button data-nt-team="u21" class="${__cliCtx.NT_TEAM === 'u21' ? 'on' : ''}">⚡ Сборная U21 (до 21 года)</button>
  </div>
  <div class="tabs" style="margin-bottom:16px">
    <button data-nt-tab="current" class="${__cliCtx.NT_TAB === 'current' ? 'on' : ''}">Ближайшая пауза</button>
    <button data-nt-tab="archive" class="${__cliCtx.NT_TAB === 'archive' ? 'on' : ''}">Архив (${archive.length})</button>
  </div>
  ${body}
  ${__cliCtx.NT_TAB === 'current' ? '<div id="nt_proposals_mount"></div>' : ''}`;
  const ntProposalsMount = __cliCtx.$('#nt_proposals_mount');
  if (__cliCtx.NT_TAB === 'current' && ntProposalsMount) {
    __cliCtx.ensureExt().then((ext: any) => {
      if (rSeq !== __cliCtx.ROUTE_SEQ || ntSeq !== __cliCtx.NT_RENDER_SEQ || !ntProposalsMount.isConnected) return;
      return ext.renderNationalProposalsSection(ntProposalsMount, { ...cur, adQuota: data.adQuota }, isAdmin, () => pgNational(app), __cliCtx.NT_TEAM);
    });
  }

  const bindSquadTable = () => {
    app.querySelectorAll('#nt_squad_table_wrap [data-nt-sort]').forEach((el: any) => {
      el.onclick = () => applySort(el.dataset.ntSort);
    });
    app.querySelectorAll('#nt_squad_table_wrap [data-nt-to-final]').forEach((b: any) => {
      b.onclick = async () => {
        __cliCtx.NT_VIEW_STAGE = 'extended';
        const r = await __cliCtx.act(() => __cliCtx.api('/admin/national/squad', { team: __cliCtx.NT_TEAM, action: 'add', stage: 'final', pid: b.dataset.ntToFinal }), 'Игрок добавлен в основной состав');
        if (r) pgNational(app);
      };
    });
    app.querySelectorAll('#nt_squad_table_wrap [data-nt-rem]').forEach((b: any) => {
      b.onclick = async () => {
        await __cliCtx.act(() => __cliCtx.api('/admin/national/squad', { team: __cliCtx.NT_TEAM, action: 'remove', stage: activeStage, pid: b.dataset.ntRem }), 'Игрок убран из списка');
        pgNational(app);
      };
    });
  };
  const applySort = (key: any) => {
    if (__cliCtx.NT_SORT === key) {
      __cliCtx.NT_SORT_DIR = __cliCtx.NT_SORT_DIR === 'asc' ? 'desc' : 'asc';
    } else {
      __cliCtx.NT_SORT = key;
      __cliCtx.NT_SORT_DIR = (key === 'matches' || key === 'goals' || key === 'assists' || key === 'rating') ? 'desc' : 'asc';
    }
    const wrap = __cliCtx.$('#nt_squad_table_wrap');
    if (wrap) wrap.innerHTML = renderPlayersTable(activeList, isAdmin, true);
    const sortLabels: Record<string, any> = { pos: 'По позиции', club: 'По клубу', age: 'По возрасту', goals: 'По голам', rating: 'По оценке' };
    app.querySelectorAll('[data-nt-sort-btn]').forEach((btn: any) => {
      const k = btn.dataset.ntSortBtn;
      btn.className = `btn ${__cliCtx.NT_SORT === k ? '' : 'alt'} sm`;
      btn.textContent = (sortLabels[k] || k) + (__cliCtx.NT_SORT === k ? sortArrow(k) : '');
    });
    bindSquadTable();
  };
  app.querySelectorAll('[data-nt-sort-btn]').forEach((el: any) => {
    el.onclick = () => applySort(el.dataset.ntSortBtn);
  });
  bindSquadTable();

  app.querySelectorAll('[data-nt-team]').forEach((b: any) => b.onclick = () => {
    const next = b.dataset.ntTeam === 'u21' ? 'u21' : 'main';
    if (__cliCtx.NT_TEAM === next) return;
    __cliCtx.NT_TEAM = next;
    __cliCtx.NT_VIEW_STAGE = null;
    __cliCtx.NT_POS_QUOTA_STAGE = null;
    __cliCtx.NT_ADD_QUERY = '';
    const targetHash = next === 'u21' ? '#/national/u21' : '#/national';
    if (location.hash !== targetHash) history.replaceState(null, '', targetHash);
    pgNational(app);
  });
  app.querySelectorAll('[data-nt-tab]').forEach((b: any) => b.onclick = () => { __cliCtx.NT_TAB = b.dataset.ntTab; pgNational(app); });
  app.querySelectorAll('[data-nt-stage]').forEach((b: any) => b.onclick = async () => {
    const nextStage = b.dataset.ntStage === 'final' ? 'final' : 'extended';
    __cliCtx.NT_VIEW_STAGE = nextStage;
    __cliCtx.NT_POS_QUOTA_STAGE = nextStage;
    if (isAdmin) {
      await __cliCtx.act(() => __cliCtx.api('/admin/national/squad', { team: __cliCtx.NT_TEAM, action: 'stage', stage: nextStage }));
    }
    pgNational(app);
  });
  const syncPosQuotaDisplay = () => {
    const cfg = { ...(NT_QUOTA_DEFAULTS[quotaStage]), ...(__cliCtx.NT_POS_CONFIG_DRAFT[__cliCtx.NT_TEAM]?.[quotaStage] || getNtPosConfig(quotaStage)) };
    let tot = 0;
    app.querySelectorAll('[data-nt-pos-input]').forEach((inp: any) => {
      const pos = inp.dataset.ntPosInput;
      const val = Math.max(0, Math.min(20, Math.round(Number(inp.value) || 0)));
      cfg[pos] = val;
      tot += val;
    });
    __cliCtx.NT_POS_CONFIG_DRAFT[__cliCtx.NT_TEAM] ||= {};
    __cliCtx.NT_POS_CONFIG_DRAFT[__cliCtx.NT_TEAM][quotaStage] = cfg;
    if (__cliCtx.$('#nt_pos_total')) __cliCtx.$('#nt_pos_total').textContent = String(tot);
    const qBtn = app.querySelector(`[data-nt-qstage="${quotaStage}"]`);
    if (qBtn) qBtn.textContent = (quotaStage === 'final' ? 'Основной' : 'Расширенный') + ` (${tot})`;
    const genBtn = quotaStage === 'final' ? __cliCtx.$('#nt_gen_fin') : __cliCtx.$('#nt_gen_ext');
    if (genBtn) genBtn.textContent = (quotaStage === 'final' ? `Сформировать основной (${tot}) ИИ` : `Сформировать расширенный (${tot}) ИИ`);
  };
  app.querySelectorAll('[data-nt-pos-input]').forEach((inp: any) => {
    inp.oninput = syncPosQuotaDisplay;
    inp.onchange = () => {
      inp.value = String(Math.max(0, Math.min(20, Math.round(Number(inp.value) || 0))));
      syncPosQuotaDisplay();
    };
  });
  app.querySelectorAll('[data-nt-qstage]').forEach((b: any) => {
    b.onclick = () => {
      __cliCtx.NT_POS_QUOTA_STAGE = b.dataset.ntQstage === 'final' ? 'final' : 'extended';
      pgNational(app);
    };
  });
  if (__cliCtx.$('#nt_pos_reset')) __cliCtx.$('#nt_pos_reset').onclick = () => {
    __cliCtx.NT_POS_CONFIG_DRAFT[__cliCtx.NT_TEAM] ||= {};
    __cliCtx.NT_POS_CONFIG_DRAFT[__cliCtx.NT_TEAM][quotaStage] = { ...NT_QUOTA_DEFAULTS[quotaStage] };
    pgNational(app);
  };
  if (__cliCtx.$('#nt_gen_ext')) __cliCtx.$('#nt_gen_ext').onclick = async () => {
    __cliCtx.NT_VIEW_STAGE = 'extended';
    __cliCtx.NT_POS_QUOTA_STAGE = 'extended';
    const posCounts = getNtPosConfig('extended');
    const total = sumNtPosConfig(posCounts) || 40;
    const r = await __cliCtx.act(() => __cliCtx.api('/admin/national/generate', { team: __cliCtx.NT_TEAM, stage: 'extended', title: __cliCtx.$('#nt_title')?.value || '', posCounts }), `Расширенный состав (${total}) сформирован`);
    if (r) pgNational(app);
  };
  if (__cliCtx.$('#nt_gen_fin')) __cliCtx.$('#nt_gen_fin').onclick = async () => {
    __cliCtx.NT_VIEW_STAGE = 'final';
    __cliCtx.NT_POS_QUOTA_STAGE = 'final';
    const posCounts = getNtPosConfig('final');
    const total = sumNtPosConfig(posCounts) || 25;
    const r = await __cliCtx.act(() => __cliCtx.api('/admin/national/generate', { team: __cliCtx.NT_TEAM, stage: 'final', title: __cliCtx.$('#nt_title')?.value || '', posCounts }), `Основной состав (${total}) сформирован`);
    if (r) pgNational(app);
  };
  if (__cliCtx.$('#nt_pub_target')) __cliCtx.$('#nt_pub_target').onchange = (ev: any) => {
    __cliCtx.NT_PUB_TARGET = ev.target.value || 'channel';
  };
  const publishNationalToTg = async (mode: any, btnEl: any) => {
    if (!btnEl || btnEl.disabled) return;
    const prevTxt = btnEl.textContent;
    const allPubBtns = ['#nt_pub_active', '#nt_pub_ext', '#nt_pub_fin', '#nt_pub_both'].map((sel: any) => __cliCtx.$(sel)).filter(Boolean);
    allPubBtns.forEach((b: any) => { b.disabled = true; });
    btnEl.textContent = 'Отправка…';
    try {
      const target = __cliCtx.$('#nt_pub_target')?.value || __cliCtx.NT_PUB_TARGET || 'channel';
      __cliCtx.NT_PUB_TARGET = target;
      const title = __cliCtx.$('#nt_title')?.value?.trim() || '';
      const r = await __cliCtx.act(
        () => __cliCtx.api('/admin/national/publish-telegram', { team: __cliCtx.NT_TEAM, mode, target, title }),
        (res: any) => res?.message || 'Состав опубликован в Telegram'
      );
      if (r) {
        pgNational(app);
        return;
      }
    } finally {
      if (document.body.contains(btnEl)) {
        btnEl.textContent = prevTxt;
        pgNational(app);
      }
    }
  };
  if (__cliCtx.$('#nt_pub_active')) __cliCtx.$('#nt_pub_active').onclick = () => publishNationalToTg(activeStage === 'final' ? 'final' : 'extended', __cliCtx.$('#nt_pub_active'));
  if (__cliCtx.$('#nt_pub_ext')) __cliCtx.$('#nt_pub_ext').onclick = () => publishNationalToTg('extended', __cliCtx.$('#nt_pub_ext'));
  if (__cliCtx.$('#nt_pub_fin')) __cliCtx.$('#nt_pub_fin').onclick = () => publishNationalToTg('final', __cliCtx.$('#nt_pub_fin'));
  if (__cliCtx.$('#nt_pub_both')) __cliCtx.$('#nt_pub_both').onclick = () => publishNationalToTg('both', __cliCtx.$('#nt_pub_both'));
  if (__cliCtx.$('#nt_add_search') && __cliCtx.$('#nt_add_pid')) {
    const searchEl = __cliCtx.$('#nt_add_search');
    const selEl = __cliCtx.$('#nt_add_pid');
    const countEl = __cliCtx.$('#nt_add_count');
    const addBtnEl = __cliCtx.$('#nt_add_btn');
    searchEl.oninput = () => {
      __cliCtx.NT_ADD_QUERY = searchEl.value || '';
      const prevVal = selEl.value;
      const matched = filterAddPlayers(__cliCtx.NT_ADD_QUERY);
      selEl.innerHTML = renderAddPlayerOptions(matched);
      if (prevVal && matched.some((p: any) => p.id === prevVal)) {
        selEl.value = prevVal;
      } else if (matched.length) {
        selEl.value = matched[0].id;
      }
      if (addBtnEl) addBtnEl.disabled = !matched.length;
      if (countEl) {
        countEl.textContent = activeStage === 'final'
          ? (addSourcePlayers.length
              ? `Из расширенного состава: ${matched.length} из ${addSourcePlayers.length}`
              : 'В основной состав можно добавить только игроков из расширенного состава')
          : (__cliCtx.NT_ADD_QUERY.trim()
              ? `Найдено: ${matched.length} из ${addSourcePlayers.length}${matched.length > 400 ? ' (показаны первые 400 — уточните ФИО)' : ''}`
              : `Доступно игроков: ${addSourcePlayers.length}${addSourcePlayers.length > 400 ? ' (в списке первые 400 — введите ФИО для поиска по всем)' : ''}`);
      }
    };
  }
  if (__cliCtx.$('#nt_add_btn')) __cliCtx.$('#nt_add_btn').onclick = async () => {
    const pid = __cliCtx.$('#nt_add_pid')?.value;
    if (!pid) return;
    const r = await __cliCtx.act(() => __cliCtx.api('/admin/national/squad', { team: __cliCtx.NT_TEAM, action: 'add', stage: activeStage, pid }), 'Игрок добавлен в сборную');
    if (r) {
      __cliCtx.NT_ADD_QUERY = '';
      pgNational(app);
    }
  };
  if (__cliCtx.$('#nt_real_date') && !__cliCtx.$('#nt_real_date').value) {
    const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Moscow' });
    __cliCtx.$('#nt_real_date').value = today;
  }
  if (__cliCtx.$('#nt_opp_quick_ru')) __cliCtx.$('#nt_opp_quick_ru').onclick = () => {
    if (__cliCtx.$('#nt_opp')) {
      __cliCtx.$('#nt_opp').value = isU21 ? 'Россия' : 'Россия U21';
      __cliCtx.$('#nt_opp').focus();
    }
  };
  if (__cliCtx.$('#nt_add_match')) __cliCtx.$('#nt_add_match').onclick = async () => {
    const r = await __cliCtx.act(() => __cliCtx.api('/admin/national/match', {
      team: __cliCtx.NT_TEAM,
      opponent: __cliCtx.$('#nt_opp').value,
      gameDate: __cliCtx.$('#nt_date').value,
      gameTime: __cliCtx.$('#nt_time').value,
      realDate: __cliCtx.$('#nt_real_date').value,
      realTime: __cliCtx.$('#nt_real_time').value,
      date: __cliCtx.$('#nt_date').value,
      time: __cliCtx.$('#nt_time').value,
      home: true
    }), 'Товарищеский матч добавлен');
    if (r) pgNational(app);
  };
  app.querySelectorAll('[data-nt-del-match]').forEach((b: any) => b.onclick = async () => {
    await __cliCtx.act(() => __cliCtx.api('/admin/national/match/delete', { team: __cliCtx.NT_TEAM, matchId: b.dataset.ntDelMatch }), 'Товарищеский матч удалён');
    pgNational(app);
  });
  if (__cliCtx.$('#nt_arch_btn')) __cliCtx.$('#nt_arch_btn').onclick = async () => {
    __cliCtx.NT_VIEW_STAGE = null;
    const r = await __cliCtx.act(() => __cliCtx.api('/admin/national/archive', { team: __cliCtx.NT_TEAM }), 'Сбор отправлен в архив');
    if (r) pgNational(app);
  };
}
let WEATHER_CITY = 'Москва';
let WEATHER_DATE = new Date().toISOString().slice(0, 10);
let DRAW_CTX: any = {
  tourn: 'cup_rpl', // 'cup_rpl' | 'cup_regions' | 'media_cup'
  mediaMode: 'groups', // 'groups' | 'playoff'
  stage: 'warmup', // 'warmup' | 'draw' | 'postdraw'
  data: null,
  step: 0,
  maxSteps: 16,
  warmupStep: 0,
  warmupAuto: true,
  postdrawStep: 0,
  postdrawAuto: false,
  auto: false,
  speed: 1, // 1: 3800ms, 2: 2200ms, 4: 800ms
  INTERVAL_MS: 7000, // 7 секунд между репликами студии
  timer: null,
  warmupTimer: null,
  postdrawTimer: null,
  viewersTicker: null,
  preshowScripts: {},
  postdrawScripts: {},
  preshowLoading: {},
  postdrawLoading: {},
  preshowAiMeta: {},
  postdrawAiMeta: {},
  sound: true,
  voice: true,
  revealing: false,
  viewers: 1,
  peakViewers: 1,
  totalOnline: 1,
  pots: { pot1: [], pot2: [], pot3: [], pot4: [] },
  groups: { A: [], B: [], C: [], D: [] },
  regionsPairs: [],
  mediaGroups: { A: [], B: [], C: [] },
  mediaPairs: [],
  history: [],
  currentBall: null,
  chat: [
    { author: 'Фанаты Спартака 🔴⚪', text: 'Ждём нормальную группу! Только победа в Кубке!' },
    { author: '2D Family 🥷', text: 'Дроты готовы шуметь в Кубке России! Самураи вперёд!' },
    { author: 'Питерский Сектор 🔵', text: 'Зенит заберёт трофей в Питер! Без шансов!' },
    { author: 'Амкаловец 🖤', text: 'Герман уже в студии! Верим в повторение сенсации!' }
  ]
};
function formatDrawViewersWord(n: any) {
  var num = Math.abs(n || 1) % 100;
  var num10 = num % 10;
  if (num > 10 && num < 20) return 'зрителей';
  if (num10 > 1 && num10 < 5) return 'зрителя';
  if (num10 === 1) return 'зритель';
  return 'зрителей';
}
function startDrawViewersTicker() {
  if (DRAW_CTX.viewersTicker) clearInterval(DRAW_CTX.viewersTicker);
  const pollPresence = async () => {
    if (!location.hash.startsWith('#/draw')) {
      if (DRAW_CTX.viewersTicker) {
        clearInterval(DRAW_CTX.viewersTicker);
        DRAW_CTX.viewersTicker = null;
      }
      return;
    }
    try {
      const stats = await __cliCtx.api('/presence/stats');
      if (stats && stats.ok) {
        DRAW_CTX.viewers = stats.drawViewers || 1;
        DRAW_CTX.peakViewers = stats.peakViewers || 1;
        DRAW_CTX.totalOnline = stats.totalOnline || 1;
        updateDrawViewersDisplay();
      }
    } catch (e: any) {}
  };
  pollPresence();
  let presenceInflight = false;
  DRAW_CTX.viewersTicker = setInterval(async () => {
    if (document.hidden || presenceInflight) return;
    presenceInflight = true;
    try { await pollPresence(); } finally { presenceInflight = false; }
  }, 3000);
}
function updateDrawViewersDisplay() {
  const viewers = Math.max(1, DRAW_CTX.viewers || 1);
  const peak = Math.max(viewers, DRAW_CTX.peakViewers || viewers);
  const total = Math.max(viewers, DRAW_CTX.totalOnline || viewers);

  const nums = document.querySelectorAll('.draw-viewers-num');
  nums.forEach((el: any) => el.textContent = viewers.toLocaleString('ru-RU'));

  const words = document.querySelectorAll('.draw-viewers-word');
  words.forEach((el: any) => el.textContent = formatDrawViewersWord(viewers));

  const peaks = document.querySelectorAll('.draw-viewers-peak-val');
  peaks.forEach((el: any) => el.textContent = peak.toLocaleString('ru-RU'));

  const totals = document.querySelectorAll('.draw-viewers-total-val');
  totals.forEach((el: any) => el.textContent = total.toLocaleString('ru-RU'));
}
let _drawAudio: any = null;
function getDrawAudio() {
  if (!_drawAudio) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) _drawAudio = new AC();
  }
  if (_drawAudio && _drawAudio.state === 'suspended') {
    _drawAudio.resume().catch(() => {});
  }
  return _drawAudio;
}
function playBallStirSound() {
  if (!DRAW_CTX.sound) return;
  const ctx = getDrawAudio(); if (!ctx) return;
  try {
    const len = Math.floor(ctx.sampleRate * 0.35);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.12));
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 900;
    filter.Q.value = 2.5;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.2, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.34);
    src.connect(filter);
    filter.connect(g);
    g.connect(ctx.destination);
    src.start();
  } catch (e: any) {}
}
function playDrumrollSound() {
  if (!DRAW_CTX.sound) return;
  const ctx = getDrawAudio(); if (!ctx) return;
  try {
    const now = ctx.currentTime;
    for (let i = 0; i < 7; i++) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.frequency.value = 130 + Math.random() * 35;
      g.gain.setValueAtTime(0.12, now + i * 0.045);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.045 + 0.04);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now + i * 0.045);
      osc.stop(now + i * 0.045 + 0.045);
    }
  } catch (e: any) {}
}
function playBallPopSound() {
  if (!DRAW_CTX.sound) return;
  const ctx = getDrawAudio(); if (!ctx) return;
  try {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(450, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(1200, ctx.currentTime + 0.07);
    osc.frequency.exponentialRampToValueAtTime(320, ctx.currentTime + 0.22);
    g.gain.setValueAtTime(0.3, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.24);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.25);
  } catch (e: any) {}
}
function playFanfareSound() {
  if (!DRAW_CTX.sound) return;
  const ctx = getDrawAudio(); if (!ctx) return;
  try {
    const notes = [261.63, 329.63, 392.00, 523.25]; // C, E, G, C
    const now = ctx.currentTime;
    notes.forEach((freq: any, idx: any) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      const t = now + idx * 0.085;
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.2, t + 0.03);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.33);
    });
  } catch (e: any) {}
}
function speakCommentator(text: any) {
  if (!DRAW_CTX.voice || !window.speechSynthesis) return;
  try {
    window.speechSynthesis.cancel();
    const clean = String(text || '').replace(/«|»|"/g, '').slice(0, 260);
    const ut = new SpeechSynthesisUtterance(clean);
    ut.lang = 'ru-RU';
    ut.rate = 1.05;
    ut.pitch = 0.98;
    const voices = window.speechSynthesis.getVoices() || [];
    const ru = voices.find((v: any) => v.lang.startsWith('ru') && (v.name.includes('Male') || v.name.includes('Dmitri') || v.name.includes('Pavel') || v.name.includes('Maxim'))) || voices.find((v: any) => v.lang.startsWith('ru'));
    if (ru) ut.voice = ru;
    window.speechSynthesis.speak(ut);
  } catch (e: any) {}
}
function triggerConfetti(container: any) {
  if (!container) return;
  for (let i = 0; i < 24; i++) {
    const conf = document.createElement('div');
    conf.style.position = 'absolute';
    conf.style.width = (6 + Math.random() * 8) + 'px';
    conf.style.height = (8 + Math.random() * 10) + 'px';
    conf.style.backgroundColor = ['#f0c419', '#ef4444', '#3b82f6', '#10b981', '#ec4899', '#ffffff'][Math.floor(Math.random() * 6)];
    conf.style.left = (Math.random() * 100) + '%';
    conf.style.top = '-10px';
    conf.style.opacity = '1';
    conf.style.transform = `rotate(${Math.random() * 360}deg)`;
    conf.style.transition = `all ${1 + Math.random() * 1.5}s ease-out`;
    conf.style.pointerEvents = 'none';
    conf.style.zIndex = '999';
    container.appendChild(conf);
    setTimeout(() => {
      conf.style.transform = `translate(${(Math.random() - 0.5) * 120}px, ${220 + Math.random() * 180}px) rotate(${Math.random() * 720}deg)`;
      conf.style.opacity = '0';
    }, 20);
    setTimeout(() => conf.remove(), 2500);
  }
}
function spawnFloatingEmoji(emoji: any, container: any) {
  if (!container) return;
  const em = document.createElement('div');
  em.textContent = emoji;
  em.style.position = 'absolute';
  em.style.left = (15 + Math.random() * 70) + '%';
  em.style.bottom = '40px';
  em.style.fontSize = (22 + Math.random() * 10) + 'px';
  em.style.transition = 'all 1.6s cubic-bezier(0.1, 0.8, 0.3, 1)';
  em.style.opacity = '1';
  em.style.pointerEvents = 'none';
  em.style.zIndex = '99';
  container.appendChild(em);
  setTimeout(() => {
    em.style.transform = `translate(${(Math.random() - 0.5) * 60}px, -180px) scale(1.3)`;
    em.style.opacity = '0';
  }, 20);
  setTimeout(() => em.remove(), 1700);
}
const FALLBACK_WARMUPS: Record<string, any> = {
  cup_rpl: [
    {
      speaker: 'Роман Нагучев',
      role: 'Ведущий ТВ',
      avatar: '🎙️',
      topic: 'Приветствие и открытие эфира',
      text: 'Добрый вечер, футбольная страна! Мы выходим в прямой ТВ-эфир из студии в Останкино! Сегодня нас ждёт грандиозное событие — жеребьёвка группового этапа FONBET Кубка России!'
    },
    {
      speaker: 'Андрей Тихонов',
      role: 'Легенда Спартака',
      avatar: '⭐',
      topic: 'Формат Пути РПЛ',
      text: 'Приветствую, Роман, приветствую всех зрителей! Формат турнира с Путем РПЛ и Путем Регионов доказал свою феноменальную зрелищность. Никаких проходных матчей — каждый тур в группе на вес золота!'
    },
    {
      speaker: 'Герман El Classico',
      role: 'Президент ФК Амкал',
      avatar: '👑',
      topic: 'Атмосфера в студии и зрители',
      text: 'Всем салют! Зал в Останкино уже заполнен до отказа, представители клубов на местах! В чате трансляции сумасшедший ажиотаж, зрители и игроки подтягиваются десятками тысяч!'
    },
    {
      speaker: 'Роман Нагучев',
      role: 'Ведущий ТВ',
      avatar: '🎙️',
      topic: 'Корзины посева и супердерби',
      text: 'Взгляните на корзины посева! В первой корзине — Зенит, Краснодар, Динамо и Локомотив. А во второй — Спартак и ЦСКА! Это значит, что супердерби и битвы двух столиц практически неизбежны!'
    },
    {
      speaker: 'Андрей Тихонов',
      role: 'Легенда Спартака',
      avatar: '⭐',
      topic: 'Интрига и прогноз эксперта',
      text: 'Спартаку и Зениту в одной группе всегда тесно, но болельщикам только этого и нужно! Если сегодня жребий сведёт грандов, мы получим аншлаги и суперматчи с первых же туров!'
    },
    {
      speaker: 'Роман Нагучев',
      role: 'Ведущий ТВ',
      avatar: '🎙️',
      topic: 'Переход к лототрону',
      text: 'Зрители заняли места у экранов, напряжение достигло пика, лототрон проверен! Андрей, Герман, прошу занять места у чаши — мы открываем официальную церемонию вытягивания шаров!'
    }
  ],
  cup_regions: [
    {
      speaker: 'Роман Нагучев',
      role: 'Ведущий ТВ',
      avatar: '🎙️',
      topic: 'Старт Пути регионов',
      text: 'Снова приветствуем всех! На очереди — самая интригующая и народная часть Кубка: 1-й отборочный раунд Пути регионов!'
    },
    {
      speaker: 'Герман El Classico',
      role: 'Президент ФК Амкал',
      avatar: '👑',
      topic: 'Медиафутбол в Кубке России',
      text: 'Вот он, момент истины для всего медиафутбола! Амкал, 2Drots, Broke Boys, ФК 10, Lit Energy — все мы здесь, чтобы бросить вызов профессионалам из Второй лиги!'
    },
    {
      speaker: 'Андрей Тихонов',
      role: 'Легенда футбола',
      avatar: '⭐',
      topic: 'Ожидания клубов Второй лиги',
      text: 'Для клубов Второй лиги приезд медиакоманд — это праздник и огромная мотивация. Регионы готовят полные трибуны, это будут настоящие кубковые зарубы!'
    },
    {
      speaker: 'Роман Нагучев',
      role: 'Ведущий ТВ',
      avatar: '🎙️',
      topic: 'Переход к жеребьёвке',
      text: 'Давайте переходить к жеребьёвке 1-го раунда! Сейчас мы узнаем, кто с кем сойдётся на старте кубкового марафона!'
    }
  ],
  media_cup: [
    {
      speaker: 'Роман Нагучев',
      role: 'Ведущий прямого эфира',
      avatar: '🎙️',
      topic: 'Открытие жеребьевки MFL',
      text: 'Прямой эфир продолжается! На очереди — долгожданная жеребьёвка грандиозного Winline Кубка Медиалиги!'
    },
    {
      speaker: 'Герман El Classico',
      role: 'Президент ФК Амкал',
      avatar: '👑',
      topic: 'Составы участников MFL',
      text: 'В этом розыгрыше собрались абсолютно все титаны: 2Drots, Амкал, Broke Boys, Десятка Азамата, Lit Energy Литвина, СКА Басты! Составы усилены до предела!'
    },
    {
      speaker: 'Андрей Тихонов',
      role: 'Эксперт студии',
      avatar: '⭐',
      topic: 'Оценка эксперта',
      text: 'Уровень медиафутбола сегодня очень высок. Многие игроки прошли академии топ-клубов. Интрига колоссальная!'
    },
    {
      speaker: 'Роман Нагучев',
      role: 'Ведущий прямого эфира',
      avatar: '🎙️',
      topic: 'Старт жеребьевки MFL',
      text: 'Все готовы! Давайте запускать лототрон и формировать группы Кубка Медиалиги!'
    }
  ]
};
function formatDrawPotsBrief(tourn: any) {
  const p = DRAW_CTX.pots || {};
  const lines: any = [];
  if (tourn === 'cup_regions') {
    if (p.pot1?.length) lines.push(`Медиаклубы (хозяева): ${p.pot1.map((t: any) => t.name).join(', ')}`);
    if (p.pot2?.length) lines.push(`Вторая лига (гости): ${p.pot2.map((t: any) => t.name).join(', ')}`);
  } else {
    ['pot1', 'pot2', 'pot3', 'pot4'].forEach((k: any, idx: any) => {
      if (p[k]?.length) lines.push(`Корзина ${idx + 1}: ${p[k].map((t: any) => t.name).join(', ')}`);
    });
  }
  return lines.join('\n');
}
function formatDrawResultsSummary(tourn: any) {
  if (tourn === 'cup_rpl') {
    return ['A', 'B', 'C', 'D'].map((g: any) => {
      const list = DRAW_CTX.groups?.[g] || [];
      return `Группа ${g}: ${list.length ? list.map((t: any) => t.name).join(', ') : 'пока не заполнена'}`;
    }).join('\n');
  }
  if (tourn === 'cup_regions') {
    return (DRAW_CTX.regionsPairs || []).map((pair: any, idx: any) =>
      `Пара ${idx + 1}: ${pair?.[0]?.name || '?'} — ${pair?.[1]?.name || '?'}`
    ).join('\n');
  }
  return ['A', 'B', 'C'].map((g: any) => {
    const list = DRAW_CTX.mediaGroups?.[g] || [];
    return `Группа ${g}: ${list.length ? list.map((t: any) => t.name).join(', ') : 'пока не заполнена'}`;
  }).join('\n');
}
function initDrawTournament(type: any) {
  DRAW_CTX.tourn = type;
  DRAW_CTX.step = 0;
  DRAW_CTX.warmupStep = 0;
  DRAW_CTX.postdrawStep = 0;
  DRAW_CTX.stage = 'warmup'; // Сначала пре-шоу и разогрев!
  DRAW_CTX.history = [];
  DRAW_CTX.currentBall = null;
  if (DRAW_CTX.timer) { clearInterval(DRAW_CTX.timer); DRAW_CTX.timer = null; }
  if (DRAW_CTX.warmupTimer) { clearInterval(DRAW_CTX.warmupTimer); DRAW_CTX.warmupTimer = null; }
  if (DRAW_CTX.postdrawTimer) { clearInterval(DRAW_CTX.postdrawTimer); DRAW_CTX.postdrawTimer = null; }
  DRAW_CTX.auto = false;
  DRAW_CTX.warmupAuto = true;
  DRAW_CTX.postdrawAuto = false;
  DRAW_CTX.viewers = Math.max(1, DRAW_CTX.data?.viewers || 1);
  DRAW_CTX.peakViewers = Math.max(DRAW_CTX.viewers, DRAW_CTX.data?.peakViewers || 1);
  DRAW_CTX.totalOnline = Math.max(DRAW_CTX.viewers, DRAW_CTX.data?.totalOnline || 1);
  startDrawViewersTicker();

  const d = DRAW_CTX.data;
  if (!d) return;

  if (d.preshowScripts && typeof d.preshowScripts === 'object') {
    DRAW_CTX.preshowScripts = { ...d.preshowScripts, ...DRAW_CTX.preshowScripts };
  }
  if (d.postdrawScripts && typeof d.postdrawScripts === 'object') {
    DRAW_CTX.postdrawScripts = { ...d.postdrawScripts, ...DRAW_CTX.postdrawScripts };
  }

  if (type === 'cup_rpl') {
    DRAW_CTX.maxSteps = 16;
    const p = d.rplPots || {};
    DRAW_CTX.pots = {
      pot1: [...(p.pot1 || [])],
      pot2: [...(p.pot2 || [])],
      pot3: [...(p.pot3 || [])],
      pot4: [...(p.pot4 || [])]
    };
    DRAW_CTX.groups = { A: [], B: [], C: [], D: [] };
  } else if (type === 'cup_regions') {
    DRAW_CTX.maxSteps = 16;
    const media = [...(d.mediaTeams || [])].sort(() => Math.random() - 0.5);
    const second = [...(d.secondLeagueTeams || [])].sort(() => Math.random() - 0.5);
    DRAW_CTX.pots = {
      pot1: media.slice(0, 8),
      pot2: second.slice(0, 8),
      pot3: [],
      pot4: []
    };
    DRAW_CTX.regionsPairs = [];
  } else if (type === 'media_cup') {
    DRAW_CTX.maxSteps = 12;
    const media = [...(d.mediaTeams || [])].sort(() => Math.random() - 0.5);
    DRAW_CTX.pots = {
      pot1: media.slice(0, 4),
      pot2: media.slice(4, 8),
      pot3: media.slice(8, 12),
      pot4: []
    };
    DRAW_CTX.mediaGroups = { A: [], B: [], C: [] };
    DRAW_CTX.mediaPairs = [];
  }

  // Запускаем генерацию 35 фраз пре-шоу одним промптом ИИ
  loadDrawAiScript('preshow', type, false);
}
async function loadDrawAiScript(phase: any, tourn: any, force: any = false) {
  const isPost = phase === 'postdraw';
  const targetTourn = tourn || DRAW_CTX.tourn || 'cup_rpl';
  const expectedCount = isPost ? 15 : 35;
  const loadingMap = isPost ? DRAW_CTX.postdrawLoading : DRAW_CTX.preshowLoading;
  const scriptMap = isPost ? DRAW_CTX.postdrawScripts : DRAW_CTX.preshowScripts;
  const metaMap = isPost ? DRAW_CTX.postdrawAiMeta : DRAW_CTX.preshowAiMeta;

  if (!force && Array.isArray(scriptMap[targetTourn]) && scriptMap[targetTourn].length === expectedCount) {
    return scriptMap[targetTourn];
  }
  if (loadingMap[targetTourn] && !force) return null;

  loadingMap[targetTourn] = true;
  const appEl = __cliCtx.$('#app');
  if (appEl && location.hash.startsWith('#/draw') && DRAW_CTX.tourn === targetTourn) {
    if ((!isPost && DRAW_CTX.stage === 'warmup') || (isPost && DRAW_CTX.stage === 'postdraw')) {
      renderDrawPage(appEl);
    }
  }

  try {
    const res = await __cliCtx.api('/draw/ai-script', {
      phase,
      tournament: targetTourn,
      force: !!force,
      potsSummary: !isPost ? formatDrawPotsBrief(targetTourn) : '',
      resultsSummary: isPost ? formatDrawResultsSummary(targetTourn) : ''
    });
    if (res && Array.isArray(res.phrases) && res.phrases.length) {
      scriptMap[targetTourn] = res.phrases;
      metaMap[targetTourn] = { aiGenerated: !!res.aiGenerated, cached: !!res.cached };
      if (DRAW_CTX.data) {
        if (isPost) DRAW_CTX.data.postdrawScripts = { ...(DRAW_CTX.data.postdrawScripts || {}), [targetTourn]: res.phrases };
        else DRAW_CTX.data.preshowScripts = { ...(DRAW_CTX.data.preshowScripts || {}), [targetTourn]: res.phrases };
      }
      if (force) {
        if (isPost) DRAW_CTX.postdrawStep = 0;
        else DRAW_CTX.warmupStep = 0;
        __cliCtx.toast(res.aiGenerated
          ? `✨ Сгенерировано ${res.phrases.length} ИИ-реплик для студии!`
          : `🎙️ Подготовлено ${res.phrases.length} реплик эфира!`);
      }
    }
  } catch (err: any) {
    console.warn('loadDrawAiScript error:', err);
  } finally {
    loadingMap[targetTourn] = false;
    const curApp = __cliCtx.$('#app');
    if (curApp && location.hash.startsWith('#/draw') && DRAW_CTX.tourn === targetTourn) {
      if (!isPost && DRAW_CTX.stage === 'warmup') {
        const list = getTournamentDialogues(targetTourn);
        if (DRAW_CTX.warmupStep === 0 && list[0]) speakCommentator(list[0].text);
        if (DRAW_CTX.warmupAuto) startWarmupAuto(curApp, list);
        renderDrawPage(curApp);
      } else if (isPost && DRAW_CTX.stage === 'postdraw') {
        const list = getPostdrawDialogues(targetTourn);
        if (DRAW_CTX.postdrawStep === 0 && list[0]) speakCommentator(list[0].text);
        if (DRAW_CTX.postdrawAuto) startPostdrawAuto(curApp);
        renderDrawPage(curApp);
      }
    }
  }
  return scriptMap[targetTourn] || null;
}
function getTournamentDialogues(tourn: any) {
  const aiList = DRAW_CTX.preshowScripts?.[tourn] || DRAW_CTX.data?.preshowScripts?.[tourn];
  if (Array.isArray(aiList) && aiList.length) {
    return aiList;
  }
  const custom = DRAW_CTX.data?.warmupDialogues;
  if (custom && custom[tourn] && custom[tourn].length) {
    return custom[tourn];
  }
  return FALLBACK_WARMUPS[tourn] || FALLBACK_WARMUPS.cup_rpl;
}
function getPostdrawDialogues(tourn: any) {
  const aiList = DRAW_CTX.postdrawScripts?.[tourn] || DRAW_CTX.data?.postdrawScripts?.[tourn];
  if (Array.isArray(aiList) && aiList.length) {
    return aiList;
  }
  return [
    {
      speaker: 'Роман Нагучев',
      role: 'Ведущий прямого эфира ТВ',
      avatar: '🎙️',
      topic: 'Итоги жеребьёвки',
      text: 'Все шары из чаши Останкино вытянуты! Эксперты уже изучают итоговые группы и пары — начинаем разбор раскладов!'
    }
  ];
}
async function pgDraw(app: any, sub: any) {
  if (sub && ['cup_rpl', 'cup_regions', 'media_cup'].includes(sub)) {
    DRAW_CTX.tourn = sub;
  }

  // Загружаем данные турниров и корзин
  if (!DRAW_CTX.data) {
    app.innerHTML = '<div class="empty">Подключение к телевизионной студии…</div>';
    try {
      DRAW_CTX.data = await __cliCtx.api('/draw/data');
      if (DRAW_CTX.data.liveDraw) {
        if (!__cliCtx.S.st) __cliCtx.S.st = {};
        __cliCtx.S.st.liveDraw = DRAW_CTX.data.liveDraw;
      }
      if (DRAW_CTX.data.preshowScripts) {
        DRAW_CTX.preshowScripts = { ...DRAW_CTX.data.preshowScripts, ...DRAW_CTX.preshowScripts };
      }
      if (DRAW_CTX.data.postdrawScripts) {
        DRAW_CTX.postdrawScripts = { ...DRAW_CTX.data.postdrawScripts, ...DRAW_CTX.postdrawScripts };
      }
    } catch (e: any) {
      app.innerHTML = `<div class="panel warn">Ошибка загрузки студии: ${e.message}</div>`;
      return;
    }
  }

  const isLive = !!(__cliCtx.S.st?.liveDraw?.active || DRAW_CTX.data?.liveDraw?.active);
  const isAdmin = __cliCtx.S.me?.role === 'admin' || DRAW_CTX.data?.isAdmin;

  // 1. Обычный пользователь зашёл при выключенном эфире
  if (!isLive && !isAdmin) {
    renderDrawStandby(app);
    return;
  }

  // 2. Администратор при выключенном эфире видит пульт управления и запуск
  if (!isLive && isAdmin) {
    renderAdminDrawLaunch(app);
    return;
  }

  // 3. Прямой эфир активен: инициализируем турнир и запускаем показ
  if (DRAW_CTX.step === 0 && !DRAW_CTX.history.length && !DRAW_CTX.pots.pot1.length) {
    initDrawTournament(__cliCtx.S.st?.liveDraw?.tournament || DRAW_CTX.tourn);
  }

  renderDrawPage(app);
}
function renderDrawStandby(app: any) {
  app.innerHTML = `
  <div class="draw-standby-box">
    <div class="draw-standby-radar">📡</div>
    <div style="display:inline-block;margin-bottom:12px">
      <span class="tag" style="background:#e2e8f0;color:#0d2f21;font-weight:700">ОСТАНКИНО · СТУДИЯ ТВ</span>
    </div>
    <h1 style="font-family:Unbounded,sans-serif;font-size:22px;margin:0 0 12px;color:var(--deep)">Студия готовится к прямому эфиру</h1>
    <p style="color:var(--muted);font-size:14.5px;line-height:1.6;max-width:540px;margin:0 auto 24px">
      Прямая трансляция жеребьёвки Кубка России и Кубка Медиалиги начнётся после запуска эфира администратором.
      Сначала в студии соберутся комментаторы (Роман Нагучев, Андрей Тихонов и Герман El Classico) для разогрева и обсуждения корзин, а затем откроется лототрон.
    </p>

    <div class="draw-audience-pulse" style="margin-bottom:28px">
      <span class="draw-live-dot" style="background:#34d399;box-shadow:0 0 8px #34d399"></span>
      <span>Слушатель сигнала эфира активен · Страница включится автоматически</span>
    </div>

    <div class="grid g3" style="text-align:left;margin-bottom:24px">
      <div class="panel" style="background:#f8fafc">
        <div style="font-size:20px;margin-bottom:6px">🏆</div>
        <div style="font-weight:700;font-size:13px;color:var(--deep)">Путь РПЛ</div>
        <div class="small muted">16 топ-клубов России в 4 корзинах посева</div>
      </div>
      <div class="panel" style="background:#f8fafc">
        <div style="font-size:20px;margin-bottom:6px">⚡</div>
        <div style="font-weight:700;font-size:13px;color:var(--deep)">Путь Регионов</div>
        <div class="small muted">Медиаклубы против Второй лиги в 1-м раунде</div>
      </div>
      <div class="panel" style="background:#f8fafc">
        <div style="font-size:20px;margin-bottom:6px">👑</div>
        <div style="font-weight:700;font-size:13px;color:var(--deep)">Кубок Медиалиги</div>
        <div class="small muted">12 грандов MFL в битве за главный медиатрофей</div>
      </div>
    </div>

    <div style="display:flex;justify-content:center;gap:12px;flex-wrap:wrap">
      <a href="#/" class="btn" style="background:#1b5c3f;color:#fff;font-weight:700">← На главную</a>
      <a href="#/table/rpl" class="btn alt">📊 Турнирные таблицы</a>
      <a href="#/fixtures/rpl" class="btn alt">📅 Расписание матчей</a>
    </div>
  </div>`;

  // Быстрый опрос статуса эфира каждые 2.5 секунды (с паузой на скрытой вкладке и лёгким /state?lite=1)
  let standbyInflight = false;
  const standbyTimer = setInterval(async () => {
    if (!location.hash.startsWith('#/draw')) {
      clearInterval(standbyTimer);
      return;
    }
    if (document.hidden || standbyInflight) return;
    standbyInflight = true;
    try {
      const st = await __cliCtx.api('/state?lite=1');
      if (st && st.liveDraw?.active) {
        clearInterval(standbyTimer);
        __cliCtx.S.st = st;
        __cliCtx.drawChrome();
        __cliCtx.toast('🔴 Прямой эфир запущен! Добро пожаловать в студию!');
        __cliCtx.route();
      }
    } catch (e: any) {} finally {
      standbyInflight = false;
    }
  }, 2500);
}
function renderAdminDrawLaunch(app: any) {
  const curTourn = DRAW_CTX.tourn || 'cup_rpl';
  app.innerHTML = `
  <div class="panel" style="max-width:820px;margin:20px auto;border-radius:16px;box-shadow:0 10px 35px rgba(0,0,0,0.06)">
    <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;margin-bottom:16px;padding-bottom:14px;border-bottom:2px solid var(--soft)">
      <div>
        <h1 style="font-size:20px;margin:0 0 4px">🎙️ Центр управления прямым эфиром жеребьёвки</h1>
        <div class="small muted">Останкино · Трансляция ТВ-студии и синхронизация с Telegram</div>
      </div>
      <span class="tag" style="background:#e2e8f0;color:#334155;font-weight:800;font-size:11px">
        ⚪ ЭФИР ВЫКЛЮЧЕН (ВКЛАДКА СКРЫТА У ПОЛЬЗОВАТЕЛЕЙ)
      </span>
    </div>

    <div style="background:#ecfdf5;border-left:4px solid #10b981;padding:12px 16px;border-radius:6px;margin-bottom:20px;font-size:13.5px;color:#065f46;line-height:1.5">
      <b>Как работает прямой эфир:</b><br/>
      1. Как только вы нажмёте кнопку запуска, вкладка <b>«🔴 Жеребьёвка LIVE» моментально появится</b> в меню у всех зрителей сайта.<br/>
      2. В ваш Telegram-канал автоматически отправится <b>официальный анонс трансляции</b> со ссылкой для болельщиков.<br/>
      3. Эфир начнётся с <b>разогрева и пре-шоу комментаторов</b> (Роман Нагучев, Андрей Тихонов, Герман El Classico), пока зрители и клубы собираются.<br/>
      4. Все реплики и каждый вытянутый шар шага за шагом транслируются в Telegram!
    </div>

    <h3 style="margin:0 0 10px">Выберите турнир для проведения жеребьёвки:</h3>
    <div class="grid g3" style="margin-bottom:24px">
      <label class="panel" style="cursor:pointer;border:${curTourn === 'cup_rpl' ? '2px solid #1b5c3f;background:#f0fdf4' : '1px solid var(--line)'}">
        <input type="radio" name="admin_draw_tourn" value="cup_rpl" ${curTourn === 'cup_rpl' ? 'checked' : ''} style="margin-right:8px"/>
        <b>🏆 Путь РПЛ</b>
        <p class="small muted" style="margin:6px 0 0">FONBET Кубок России. 16 топ-клубов разбиваются на 4 группы через 4 корзины.</p>
      </label>

      <label class="panel" style="cursor:pointer;border:${curTourn === 'cup_regions' ? '2px solid #1b5c3f;background:#f0fdf4' : '1px solid var(--line)'}">
        <input type="radio" name="admin_draw_tourn" value="cup_regions" ${curTourn === 'cup_regions' ? 'checked' : ''} style="margin-right:8px"/>
        <b>⚡ Путь Регионов</b>
        <p class="small muted" style="margin:6px 0 0">1-й отборочный раунд. 8 медиаклубов (Амкал, 2D, Broke Boys) против Второй лиги.</p>
      </label>

      <label class="panel" style="cursor:pointer;border:${curTourn === 'media_cup' ? '2px solid #1b5c3f;background:#f0fdf4' : '1px solid var(--line)'}">
        <input type="radio" name="admin_draw_tourn" value="media_cup" ${curTourn === 'media_cup' ? 'checked' : ''} style="margin-right:8px"/>
        <b>👑 Кубок Медиалиги</b>
        <p class="small muted" style="margin:6px 0 0">Winline Кубок MFL. 12 медиакоманд разбиваются на 3 группы в Москве.</p>
      </label>
    </div>

    <div style="display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap">
      <button class="btn" id="btn_admin_launch_live" style="background:#d3342b;color:#fff;font-family:Unbounded,sans-serif;font-size:14px;font-weight:800;padding:12px 26px;box-shadow:0 4px 18px rgba(211,52,43,0.35)">
        🔴 Запустить прямой ТВ-эфир жеребьёвки
      </button>

      <a href="#/admin" class="btn alt">← Вернуться в админку</a>
    </div>

    <div style="margin-top:16px;padding-top:14px;border-top:1px dashed var(--line);display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px">
      <div class="small muted">
        Для повторного проведения жеребьёвки:
      </div>
      <div class="row" style="gap:8px;flex-wrap:wrap">
        <button class="btn alt sm" id="btn_studio_clear_cur" style="color:#b91c1c;border-color:#fca5a5">
          🗑️ Удалить группы этого турнира
        </button>
        <button class="btn alt sm" id="btn_studio_clear_all" style="color:#b91c1c;border-color:#fca5a5">
          💥 Удалить группы сразу во всех 3 турнирах
        </button>
      </div>
    </div>
  </div>`;

  app.querySelectorAll('input[name="admin_draw_tourn"]').forEach((inp: any) => {
    inp.onchange = () => {
      DRAW_CTX.tourn = inp.value;
      renderAdminDrawLaunch(app);
    };
  });

  const btnStudioCur = __cliCtx.$('#btn_studio_clear_cur');
  if (btnStudioCur) {
    btnStudioCur.onclick = async () => {
      const cur = DRAW_CTX.tourn || 'cup_rpl';
      const names: Record<string, any> = { cup_rpl: 'группы Кубка России (Путь РПЛ)', cup_regions: 'пары 1-го раунда Пути Регионов', media_cup: 'сетку и группы Кубка Медиалиги' };
      if (!confirm(`Удалить ${names[cur] || 'группы этого турнира'}?`)) return;
      const r = await __cliCtx.act(() => __cliCtx.api('/admin/draw/clear-groups', { tournament: cur }), 'Группы турнира удалены');
      if (r) {
        DRAW_CTX.data = null;
        __cliCtx.S.st = await __cliCtx.api('/state');
        renderAdminDrawLaunch(app);
      }
    };
  }

  const btnStudioAll = __cliCtx.$('#btn_studio_clear_all');
  if (btnStudioAll) {
    btnStudioAll.onclick = async () => {
      if (!confirm('Вы уверены, что хотите удалить группы и сетку сразу во ВСЕХ 3 турнирах (Путь РПЛ, Путь Регионов, Кубок Медиалиги)?')) return;
      const r = await __cliCtx.act(() => __cliCtx.api('/admin/draw/clear-groups', { tournament: 'all' }), 'Группы во всех 3 турнирах удалены');
      if (r) {
        DRAW_CTX.data = null;
        __cliCtx.S.st = await __cliCtx.api('/state');
        renderAdminDrawLaunch(app);
      }
    };
  }

  const btnLaunch = __cliCtx.$('#btn_admin_launch_live');
  if (btnLaunch) {
    btnLaunch.onclick = async () => {
      btnLaunch.disabled = true;
      btnLaunch.innerText = 'Запуск прямого эфира…';
      try {
        const res = await __cliCtx.api('/admin/draw/start', { tournament: DRAW_CTX.tourn });
        if (res && res.liveDraw) {
          if (!__cliCtx.S.st) __cliCtx.S.st = {};
          __cliCtx.S.st.liveDraw = res.liveDraw;
          __cliCtx.drawChrome();
          initDrawTournament(DRAW_CTX.tourn);
          playFanfareSound();
          __cliCtx.toast('🔴 Прямой эфир успешно запущен! Оповещение отправлено в Telegram.');

          // Отправляем первую приветственную реплику в Telegram
          const dialogues = getTournamentDialogues(DRAW_CTX.tourn);
          if (dialogues.length) {
            const first = dialogues[0];
            __cliCtx.api('/draw/tg-event', {
              type: 'warmup',
              payload: { speaker: first.speaker, role: first.role, text: first.text }
            }).catch(() => {});
          }

          renderDrawPage(app);
        }
      } catch (err: any) {
        __cliCtx.toast('Ошибка запуска: ' + err.message);
        btnLaunch.disabled = false;
        btnLaunch.innerText = '🔴 Запустить прямой ТВ-эфир жеребьёвки';
      }
    };
  }
}
function renderDrawPage(app: any) {
  if (DRAW_CTX.stage === 'warmup') {
    renderDrawWarmupStudio(app);
  } else if (DRAW_CTX.stage === 'postdraw') {
    renderDrawPostStudio(app);
  } else {
    renderDrawLotteryStage(app);
  }
}
function renderDrawWarmupStudio(app: any) {
  const isRpl = DRAW_CTX.tourn === 'cup_rpl';
  const isRegions = DRAW_CTX.tourn === 'cup_regions';
  const isMedia = DRAW_CTX.tourn === 'media_cup';

  const dialogues = getTournamentDialogues(DRAW_CTX.tourn);
  const curIdx = Math.min(DRAW_CTX.warmupStep, dialogues.length - 1);
  const curItem = dialogues[curIdx] || dialogues[0];

  const tournTitle = isRpl
    ? '🏆 FONBET КУБОК РОССИИ · ПУТЬ РПЛ'
    : isRegions
    ? '⚡ FONBET КУБОК РОССИИ · ПУТЬ РЕГИОНОВ'
    : '👑 WINLINE КУБОК МЕДИАЛИГИ (MFL)';

  const hostsList = [
    { name: 'Роман Нагучев', role: 'Ведущий прямого эфира ТВ', avatar: '🎙️' },
    { name: isMedia ? 'Герман El Classico' : 'Андрей Тихонов', role: isMedia ? 'Президент ФК Амкал' : 'Легенда Спартака и сборной', avatar: isMedia ? '👑' : '⭐' },
    { name: isMedia ? 'Андрей Тихонов' : 'Герман El Classico', role: isMedia ? 'Легенда футбола' : 'Президент ФК Амкал', avatar: isMedia ? '⭐' : '👑' }
  ];

  app.innerHTML = `
  <div class="draw-warmup-wrap" id="draw_wrap">
    <!-- Верхняя ТВ-панель -->
    <div class="draw-warmup-topbar">
      <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap">
        <div class="draw-live-badge"><span class="draw-live-dot"></span>LIVE ЭФИР</div>
        <div>
          <div class="draw-event-title">${tournTitle} · ПРЕ-ШОУ ЖЕРЕБЬЁВКИ</div>
          <div class="draw-viewers-count" id="draw_viewers">
            <span class="draw-live-dot" style="background:#22c55e;box-shadow:0 0 8px #22c55e"></span>
            👁️ <b class="draw-viewers-num">${DRAW_CTX.viewers || 1}</b> <span class="draw-viewers-word">${formatDrawViewersWord(DRAW_CTX.viewers || 1)}</span> онлайн · 
            <span style="color:#4ade80;font-weight:700">🟢 Реальный онлайн на сайте</span>
            <span style="color:#94a3b8;font-size:11.5px">(${(DRAW_CTX.viewers || 1) === 1 ? 'вы единственный зритель' : 'всего на сайте: ' + (DRAW_CTX.totalOnline || DRAW_CTX.viewers || 1)})</span>
            <span style="color:#38bdf8;font-weight:700;font-size:11px;margin-left:6px">🔥 Пик: <span class="draw-viewers-peak-val">${DRAW_CTX.peakViewers || DRAW_CTX.viewers || 1}</span></span>
          </div>
        </div>
      </div>

      <div class="draw-top-controls">
        <button class="draw-sound-toggle ${DRAW_CTX.sound ? 'active' : ''}" id="btn_toggle_sound" title="Звуковые эффекты">
          ${DRAW_CTX.sound ? '🔔 Звук ВКЛ' : '🔕 Звук ВЫКЛ'}
        </button>
        <button class="draw-sound-toggle ${DRAW_CTX.voice ? 'active' : ''}" id="btn_toggle_voice" title="Озвучка синтезатором">
          ${DRAW_CTX.voice ? '🗣️ Голос ВКЛ' : '🔇 Голос ВЫКЛ'}
        </button>
        ${(__cliCtx.S.me?.role === 'admin' || DRAW_CTX.data?.isAdmin) ? `
          <button class="draw-speed-btn" id="btn_admin_stop_draw" style="background:#ef4444;border-color:#f87171;color:#fff;font-weight:700" title="Остановить прямой эфир">
            ⏹ Завершить трансляцию
          </button>
        ` : ''}
      </div>
    </div>

    <!-- Виджет синхронизации с Telegram -->
    <div class="draw-tg-sync-bar" id="draw_tg_sync_bar">
      <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
        <span style="background:linear-gradient(135deg,#0284c7,#0369a1);color:#fff;font-weight:800;font-size:11px;padding:3px 10px;border-radius:20px;display:inline-flex;align-items:center;gap:6px">
          <span class="draw-live-dot" style="background:#38bdf8;box-shadow:0 0 6px #38bdf8"></span>
          ✈️ Telegram-трансляция
        </span>
        <span style="font-size:12px;color:#cbd5e1;font-weight:600">
          Автоматическая отправка событий жеребьёвки в Telegram-бот
        </span>
      </div>
    </div>

    <!-- Переключатель турниров для админа -->
    ${(__cliCtx.S.me?.role === 'admin' || DRAW_CTX.data?.isAdmin) ? `
    <div class="tabs" style="padding:10px 18px 0;margin-bottom:0;background:#07100b;border-bottom:1px solid rgba(255,255,255,0.08)">
      <button class="${isRpl ? 'on' : ''}" data-tourn="cup_rpl" style="font-weight:700">🏆 Путь РПЛ</button>
      <button class="${isRegions ? 'on' : ''}" data-tourn="cup_regions" style="font-weight:700">⚡ Путь Регионов</button>
      <button class="${isMedia ? 'on' : ''}" data-tourn="media_cup" style="font-weight:700">👑 Кубок Медиалиги</button>
    </div>` : ''}

    <!-- Сетка студии пре-шоу -->
    <div class="draw-warmup-grid">
      <!-- Основная зона студии: ведущие, тема и реплика -->
      <div class="draw-warmup-main">
        <!-- Карточки спикеров в студии -->
        <div class="draw-warmup-hosts-row">
          ${hostsList.map((h: any) => {
            const isSpeaking = curItem.speaker.includes(h.name.split(' ')[0]);
            return `
            <div class="draw-warmup-host-card ${isSpeaking ? 'speaking' : ''}">
              ${isSpeaking ? '<span class="draw-warmup-host-badge">🔴 В ЭФИРЕ</span>' : ''}
              <div class="draw-host-avatar" style="font-size:20px;width:42px;height:42px">${h.avatar}</div>
              <div class="draw-host-info">
                <div class="draw-host-name" style="font-size:13px">${__cliCtx.e(h.name)}</div>
                <div class="draw-host-role">${__cliCtx.e(h.role)}</div>
              </div>
            </div>`;
          }).join('')}
        </div>

        <!-- Статус ИИ-сценария 35 фраз -->
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:10px;padding:8px 12px;border-radius:10px;background:rgba(16,185,129,0.08);border:1px solid rgba(16,185,129,0.25)">
          <div style="font-size:12px;color:#cbd5e1;display:flex;align-items:center;gap:8px;flex-wrap:wrap">
            ${DRAW_CTX.preshowLoading?.[DRAW_CTX.tourn]
              ? '<span style="color:#facc15;font-weight:700">⏳ Gemini AI пишет сценарий пре-шоу из 35 реплик для этого турнира…</span>'
              : `<span style="color:#4ade80;font-weight:700">🤖 ${DRAW_CTX.preshowAiMeta?.[DRAW_CTX.tourn]?.aiGenerated === false ? 'Эфирный сценарий студии' : 'Gemini AI сценарий'}: ${dialogues.length} реплик · пауза 7 сек</span>`
            }
          </div>
          <button class="draw-btn-secondary" id="btn_regen_preshow" style="padding:4px 10px;font-size:11px" ${DRAW_CTX.preshowLoading?.[DRAW_CTX.tourn] ? 'disabled' : ''}>
            ✨ Сгенерировать заново (ИИ)
          </button>
        </div>

        <!-- Центральная реплика прямого эфира -->
        <div class="draw-warmup-speech-hero">
          <div class="draw-warmup-topic-tag">
            <span>🔥 ТЕМА: ${__cliCtx.e(curItem.topic)}</span>
          </div>
          <div style="display:flex;align-items:center;gap:10px;margin-bottom:10px">
            <span style="font-size:22px">${curItem.avatar}</span>
            <div>
              <span style="font-weight:800;color:#f0c419;font-size:15px">${__cliCtx.e(curItem.speaker)}</span>
              <span style="color:#94a3b8;font-size:12px;margin-left:6px">(${__cliCtx.e(curItem.role)})</span>
            </div>
          </div>
          <div class="draw-warmup-speech-text" id="warmup_speech_text">
            «${__cliCtx.e(curItem.text)}»
          </div>
        </div>

        <!-- Хроника реплик в студии -->
        <div>
          <div style="font-family:Unbounded,sans-serif;font-size:11px;font-weight:800;color:#94a3b8;margin-bottom:8px;text-transform:uppercase;display:flex;align-items:center;justify-content:space-between">
            <span>Диалог студии ТВ (Реплика ${curIdx + 1} из ${dialogues.length} · 7 сек)</span>
            <span style="color:${DRAW_CTX.warmupAuto ? '#4ade80' : '#94a3b8'}">${DRAW_CTX.warmupAuto ? '● АВТО-ЭФИР (7с)' : '⏸ ПАУЗА'}</span>
          </div>
          <div class="draw-warmup-feed" id="warmup_feed">
            ${dialogues.slice(0, curIdx + 1).map((dItem: any, idx: any) => `
              <div class="draw-warmup-feed-item ${idx === curIdx ? 'active' : ''}">
                <span style="font-size:16px">${dItem.avatar}</span>
                <div style="flex:1">
                  <div style="font-weight:700;color:#f0c419;margin-bottom:2px">
                    ${__cliCtx.e(dItem.speaker)} <span style="font-weight:400;color:#94a3b8;font-size:11px">· ${__cliCtx.e(dItem.topic)}</span>
                  </div>
                  <div style="color:#e2e8f0;line-height:1.4">«${__cliCtx.e(dItem.text)}»</div>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      </div>

      <!-- Правая панель: Чат зрителей и ИИ-студия -->
      <div class="draw-chat-panel">
        <div>
          <div class="draw-chat-header">
            <span>💬 ЧАТ ТРАНСЛЯЦИИ</span>
            <span style="font-size:10px;color:#4ade80">● В СЕТИ (<span class="draw-viewers-num">${DRAW_CTX.viewers || 1}</span>)</span>
          </div>
          <div class="draw-chat-messages" id="draw_chat_msgs">
            ${DRAW_CTX.chat.slice(-10).map((m: any) => `
              <div class="draw-chat-msg ${m.isAi ? 'draw-ai-chat-msg' : ''}">
                <span class="draw-chat-author" style="${m.isAi ? 'color:#f0c419;font-weight:800' : ''}">${__cliCtx.e(m.author)}:</span>
                <span>${__cliCtx.e(m.text)}</span>
              </div>
            `).join('')}
          </div>
        </div>

        <div style="position:relative">
          <div style="font-size:11px;color:#94a3b8;font-weight:600;margin-bottom:4px">Быстрая реакция в студию:</div>
          <div class="draw-chat-emojis">
            <button class="draw-chat-emoji-btn" data-emo="🔥" title="Огонь!">🔥</button>
            <button class="draw-chat-emoji-btn" data-emo="⚽" title="Футбол!">⚽</button>
            <button class="draw-chat-emoji-btn" data-emo="👏" title="Аплодисменты!">👏</button>
            <button class="draw-chat-emoji-btn" data-emo="🏆" title="Кубок!">🏆</button>
            <button class="draw-chat-emoji-btn" data-emo="😱" title="Интрига!">😱</button>
          </div>
        </div>

        <!-- Форма вопроса в эфир с ИИ-ответом экспертов -->
        <div class="draw-ai-ask-card">
          <div style="font-family:Unbounded,sans-serif;font-size:10.5px;font-weight:800;color:#f0c419;margin-bottom:6px;display:flex;align-items:center;justify-content:space-between">
            <span>🎙️ ВОПРОС В СТУДИЮ (ИИ)</span>
            <span style="font-size:9.5px;color:#4ade80;background:rgba(74,222,128,0.15);padding:1px 6px;border-radius:8px">Gemini AI</span>
          </div>
          <div style="display:flex;gap:4px;margin-bottom:6px;flex-wrap:wrap">
            <button class="draw-ai-speaker-btn active" data-spk="Роман Нагучев" style="font-size:10px;padding:2px 7px;border-radius:4px;border:1px solid #1b5c3f;background:#1b5c3f;color:#fff;cursor:pointer">🎙️ Нагучев</button>
            <button class="draw-ai-speaker-btn" data-spk="Андрей Тихонов" style="font-size:10px;padding:2px 7px;border-radius:4px;border:1px solid rgba(255,255,255,0.15);background:transparent;color:#cbd5e1;cursor:pointer">⭐ Тихонов</button>
            <button class="draw-ai-speaker-btn" data-spk="Герман El Classico" style="font-size:10px;padding:2px 7px;border-radius:4px;border:1px solid rgba(255,255,255,0.15);background:transparent;color:#cbd5e1;cursor:pointer">👑 Герман</button>
          </div>
          <div style="display:flex;gap:6px">
            <input type="text" id="draw_ai_question_input" class="input" style="flex:1;padding:6px 8px;font-size:12px;background:rgba(0,0,0,0.4);border-color:rgba(255,255,255,0.15);color:#fff" placeholder="Спросить у эксперта в Останкино..." />
            <button id="btn_send_draw_ai_question" class="btn primary sm" style="padding:6px 10px;font-size:11px;font-weight:700" title="Отправить вопрос">Отправить</button>
          </div>
          <div style="display:flex;gap:4px;margin-top:6px;flex-wrap:wrap">
            <button class="draw-quick-q-chip" data-q="Кто главный фаворит Кубка России?" style="font-size:10px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.1);border-radius:4px;color:#94a3b8;padding:2px 6px;cursor:pointer">⚡ Фаворит?</button>
            <button class="draw-quick-q-chip" data-q="Какая группа смерти самая опасная для Спартака?" style="font-size:10px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.1);border-radius:4px;color:#94a3b8;padding:2px 6px;cursor:pointer">🔴 Группа смерти?</button>
            <button class="draw-quick-q-chip" data-q="Сможет ли Акрон с Дзюбой обыграть Зенит?" style="font-size:10px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.1);border-radius:4px;color:#94a3b8;padding:2px 6px;cursor:pointer">⚽ Акрон и Дзюба?</button>
          </div>
        </div>
      </div>
    </div>

    <!-- Нижняя панель управления пре-шоу -->
    <div class="draw-controls-bar">
      <button class="draw-btn-step" id="btn_next_warmup" ${curIdx >= dialogues.length - 1 ? 'disabled' : ''}>
        🎙️ Следующая тема / реплика (${curIdx + 1}/${dialogues.length})
      </button>

      <button class="draw-btn-auto" id="btn_toggle_warmup_auto">
        ${DRAW_CTX.warmupAuto ? '⏸ Приостановить (7 сек)' : '▶ Авто-разогрев (7 сек)'}
      </button>

      <button class="draw-btn-apply" id="btn_start_lottery_bowl" style="background:linear-gradient(135deg,#f0c419,#eab308);color:#0d2f21">
        ⚡ Запустить лототрон (Перейти к жеребьёвке) →
      </button>

      <button class="draw-btn-secondary" id="btn_reset_warmup" title="Начать разогрев с 1-й реплики">
        🔄 Сначала
      </button>
    </div>
  </div>

  <!-- Корзины посева на пре-шоу -->
  ${renderPotsPreview(DRAW_CTX.tourn)}
  `;

  attachWarmupEvents(app, dialogues);
  if (DRAW_CTX.warmupAuto && !DRAW_CTX.warmupTimer && !DRAW_CTX.preshowLoading?.[DRAW_CTX.tourn]) {
    startWarmupAuto(app, dialogues);
  }
}
function renderPotsPreview(tourn: any) {
  const isRpl = tourn === 'cup_rpl';
  if (!isRpl) return '';

  const pots = DRAW_CTX.pots;
  return `
  <div class="panel" style="margin-top:20px">
    <div class="row sp" style="margin-bottom:12px;align-items:center">
      <div>
        <h3 style="margin:0;font-size:16px">📋 Корзины посева Пути РПЛ</h3>
        <span class="muted small">16 клубов распределены по 4 корзинам по итогам прошлого сезона</span>
      </div>
      <a href="#rpl_dossiers_block" class="btn alt sm" style="font-size:11px">📖 Подробные досье всех 16 команд ↓</a>
    </div>
    <div class="draw-pots-row">
      ${[1, 2, 3, 4].map((pNum: any) => {
        const list = pots['pot' + pNum] || [];
        return `
        <div class="draw-pot-card">
          <div class="draw-pot-header">
            <span>КОРЗИНА ${pNum}</span>
            <span class="tag" style="background:#1b5c3f;color:#fff;font-size:10px">${list.length} клуба</span>
          </div>
          <div class="draw-pot-teams">
            ${list.map((t: any) => `
              <div class="draw-pot-team">
                <img src="${t.logo || __cliCtx.teamLogo(t.id)}" style="width:20px;height:20px;object-fit:contain" alt=""/>
                <span style="font-weight:600">${__cliCtx.e(t.name)}</span>
              </div>
            `).join('')}
          </div>
        </div>`;
      }).join('')}
    </div>
  </div>

  <!-- Подробные досье всех 16 клубов РПЛ -->
  ${renderRplClubDossiers()}
  `;
}
function renderRplClubDossiers() {
  const dossiersMap = DRAW_CTX.data?.rplDossiers || {};
  let list = Object.values(dossiersMap);

  if (!list.length) {
    const rplTeams = (window.db?.teams || []).filter((t: any) => t.comp === 'rpl');
    list = rplTeams.map((t: any, idx: any) => ({
      id: t.id,
      name: t.name,
      city: t.city || 'Россия',
      pot: (idx % 4) + 1,
      coach: 'Главный тренер',
      stars: ['Лидер атаки', 'Капитан', 'Вратарь'],
      tactics: 'Боевой кубковый футбол, активный прессинг и быстрые фланговые выпады.',
      strengths: 'Сплочённый коллектив, дисциплина в обороне и характер.',
      weaknesses: 'Ограниченная ротация и нагрузка в двух турнирах одновременно.',
      cupGoal: 'Выход из группы и прорыв в решающие раунды плей-офф.',
      studioQuote: `«${t.name} — опасный соперник для любого гранда из первой корзины!»`
    }));
  }

  list.sort((a: any, b: any) => (a.pot || 4) - (b.pot || 4) || a.name.localeCompare(b.name, 'ru'));

  return `
  <div class="panel" id="rpl_dossiers_block" style="margin-top:24px;border:1px solid rgba(240,196,25,0.25);background:linear-gradient(180deg,#0a1b14 0%,#08120d 100%);color:#f8fafc">
    <div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:12px;margin-bottom:16px;border-bottom:1px solid rgba(255,255,255,0.08);padding-bottom:14px">
      <div>
        <div style="display:flex;align-items:center;gap:8px;margin-bottom:4px">
          <span style="font-size:20px">������</span>
          <h3 style="margin:0;font-family:Unbounded,sans-serif;font-size:17px;color:#f0c419">Подробные досье всех 16 команд Пути РПЛ</h3>
          <span class="tag" style="background:#1b5c3f;color:#fff;font-size:11px;font-weight:700">16 клубов</span>
        </div>
        <div style="font-size:12.5px;color:#94a3b8;line-height:1.4">
          Тактический разбор экспертов ТВ, ключевые звёзды, сильные стороны, уязвимости и кубковые амбиции перед вытягиванием шаров
        </div>
      </div>

      <!-- Живой поиск клуба -->
      <div style="min-width:240px">
        <input type="text" id="rpl_dossier_search" placeholder="🔍 Найти клуб (Спартак, Факел...)" style="width:100%;padding:7px 12px;font-size:12px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.15);border-radius:6px;color:#fff" />
      </div>
    </div>

    <!-- Фильтры по корзинам -->
    <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:18px">
      <button type="button" class="draw-pot-filter-btn active" data-pot="all" style="padding:6px 12px;font-size:11.5px;font-weight:700;border-radius:6px;cursor:pointer;background:#f0c419;color:#0d2f21;border:none">Все 16 клубов</button>
      <button type="button" class="draw-pot-filter-btn" data-pot="1" style="padding:6px 12px;font-size:11.5px;font-weight:700;border-radius:6px;cursor:pointer;background:rgba(255,255,255,0.08);color:#f8fafc;border:1px solid rgba(255,255,255,0.15)">Корзина 1 · Фавориты</button>
      <button type="button" class="draw-pot-filter-btn" data-pot="2" style="padding:6px 12px;font-size:11.5px;font-weight:700;border-radius:6px;cursor:pointer;background:rgba(255,255,255,0.08);color:#f8fafc;border:1px solid rgba(255,255,255,0.15)">Корзина 2 · Претенденты</button>
      <button type="button" class="draw-pot-filter-btn" data-pot="3" style="padding:6px 12px;font-size:11.5px;font-weight:700;border-radius:6px;cursor:pointer;background:rgba(255,255,255,0.08);color:#f8fafc;border:1px solid rgba(255,255,255,0.15)">Корзина 3 · Середняки</button>
      <button type="button" class="draw-pot-filter-btn" data-pot="4" style="padding:6px 12px;font-size:11.5px;font-weight:700;border-radius:6px;cursor:pointer;background:rgba(255,255,255,0.08);color:#f8fafc;border:1px solid rgba(255,255,255,0.15)">Корзина 4 · Андердоги</button>
    </div>

    <!-- Сетка карточек всех 16 клубов -->
    <div class="draw-rpl-dossiers-grid">
      ${list.map((d: any) => {
        const potColors: any = ({
          1: { bg: '#fef08a', color: '#854d0e', border: '#f0c419', label: 'Корзина 1' },
          2: { bg: '#bae6fd', color: '#0369a1', border: '#38bdf8', label: 'Корзина 2' },
          3: { bg: '#bbf7d0', color: '#15803d', border: '#4ade80', label: 'Корзина 3' },
          4: { bg: '#fbcfe8', color: '#9d174d', border: '#f472b6', label: 'Корзина 4' }
        } as Record<number, any>)[d.pot] || { bg: '#e2e8f0', color: '#334155', border: '#94a3b8', label: `Корзина ${d.pot}` };

        return `
        <div class="draw-club-dossier-card" data-pot="${d.pot}" data-team="${__cliCtx.e(d.name)}" style="border-top:3px solid ${potColors.border}">
          <div class="draw-dossier-head">
            <img src="${__cliCtx.teamLogo(d.id)}" class="draw-dossier-logo" alt="${__cliCtx.e(d.name)}"/>
            <div style="flex:1;min-width:0">
              <div class="draw-dossier-title">${__cliCtx.e(d.name)}</div>
              <div class="draw-dossier-city">📍 ${__cliCtx.e(d.city || 'Россия')}</div>
            </div>
            <span class="draw-dossier-pot-badge" style="background:${potColors.bg};color:${potColors.color}">
              ${potColors.label}
            </span>
          </div>

          <div style="margin-bottom:8px;font-size:11.5px;color:#94a3b8">
            <b style="color:#cbd5e1">Главный тренер:</b> ${__cliCtx.e(d.coach)}
          </div>

          <!-- Звезды -->
          <div style="margin-bottom:10px">
            <div style="font-size:11px;color:#94a3b8;font-weight:700;margin-bottom:4px;text-transform:uppercase">
              ⭐ Лидеры и звёзды:
            </div>
            <div class="draw-dossier-stars-list">
              ${(d.stars || []).map((s: any) => `<span class="draw-dossier-star-tag">${__cliCtx.e(s)}</span>`).join('')}
            </div>
          </div>

          <!-- Тактический профиль -->
          <div class="draw-dossier-section">
            <div class="draw-dossier-section-title">⚙️ Тактика и схема</div>
            <div class="draw-dossier-text">${__cliCtx.e(d.tactics)}</div>
          </div>

          <!-- Сильные стороны -->
          <div class="draw-dossier-section">
            <div class="draw-dossier-section-title" style="color:#4ade80">💪 Сильные стороны</div>
            <div class="draw-dossier-text">${__cliCtx.e(d.strengths)}</div>
          </div>

          <!-- Уязвимости -->
          <div class="draw-dossier-section">
            <div class="draw-dossier-section-title" style="color:#f87171">⚠️ Уязвимости</div>
            <div class="draw-dossier-text">${__cliCtx.e(d.weaknesses)}</div>
          </div>

          <!-- Амбиции в Кубке -->
          <div class="draw-dossier-section">
            <div class="draw-dossier-section-title" style="color:#f0c419">🏆 Кубковые амбиции</div>
            <div class="draw-dossier-text">${__cliCtx.e(d.cupGoal)}</div>
          </div>

          <!-- Цитата эксперта студии -->
          <div class="draw-dossier-quote">
            ${__cliCtx.e(d.studioQuote)}
          </div>

          <!-- Кнопка вопроса ИИ -->
          <button type="button" class="btn-ask-ai-club" data-team="${__cliCtx.e(d.name)}" data-pot="${d.pot}" style="width:100%;margin-top:10px;padding:7px 10px;background:rgba(240,196,25,0.12);color:#f0c419;border:1px solid rgba(240,196,25,0.3);border-radius:6px;font-size:11.5px;font-weight:700;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:6px">
            <span>❓</span>
            <span>Спросить ИИ-экспертов о клубе</span>
          </button>
        </div>`;
      }).join('')}
    </div>
  </div>`;
}
function attachWarmupEvents(app: any, dialogues: any) {
  // Переключение вкладок турниров (для админа)
  app.querySelectorAll('[data-tourn]').forEach((btn: any) => {
    btn.onclick = () => {
      initDrawTournament(btn.dataset.tourn);
      renderDrawPage(app);
    };
  });

  // Звук
  const btnSoundW = __cliCtx.$('#btn_toggle_sound');
  if (btnSoundW) btnSoundW.onclick = () => {
    DRAW_CTX.sound = !DRAW_CTX.sound;
    renderDrawPage(app);
  };

  // Голос
  const btnVoiceW = __cliCtx.$('#btn_toggle_voice');
  if (btnVoiceW) btnVoiceW.onclick = () => {
    DRAW_CTX.voice = !DRAW_CTX.voice;
    renderDrawPage(app);
  };

  // Остановка трансляции админом
  const btnStop = __cliCtx.$('#btn_admin_stop_draw');
  if (btnStop) {
    btnStop.onclick = async () => {
      if (!confirm('Завершить прямую трансляцию жеребьёвки?')) return;
      await stopBroadcastByAdmin(app);
    };
  }

  // Следующая реплика
  const btnNext = __cliCtx.$('#btn_next_warmup');
  if (btnNext) {
    btnNext.onclick = () => {
      advanceWarmupStep(app, false);
    };
  }

  // Авто-разогрев
  const btnAuto = __cliCtx.$('#btn_toggle_warmup_auto');
  if (btnAuto) {
    btnAuto.onclick = () => {
      DRAW_CTX.warmupAuto = !DRAW_CTX.warmupAuto;
      if (DRAW_CTX.warmupAuto) {
        startWarmupAuto(app, dialogues);
      } else {
        if (DRAW_CTX.warmupTimer) { clearInterval(DRAW_CTX.warmupTimer); DRAW_CTX.warmupTimer = null; }
      }
      renderDrawWarmupStudio(app);
    };
  }

  // Переход к лототрону
  const btnStartBowl = __cliCtx.$('#btn_start_lottery_bowl');
  if (btnStartBowl) {
    btnStartBowl.onclick = () => {
      startDrawFromWarmup(app);
    };
  }

  // Сброс разогрева
  const btnReset = __cliCtx.$('#btn_reset_warmup');
  if (btnReset) {
    btnReset.onclick = () => {
      DRAW_CTX.warmupStep = 0;
      if (DRAW_CTX.warmupTimer) { clearInterval(DRAW_CTX.warmupTimer); DRAW_CTX.warmupTimer = null; }
      DRAW_CTX.warmupAuto = false;
      renderDrawWarmupStudio(app);
    };
  }

  // Перегенерация 35 фраз ИИ
  const btnRegen = __cliCtx.$('#btn_regen_preshow');
  if (btnRegen) {
    btnRegen.onclick = () => {
      if (DRAW_CTX.warmupTimer) { clearInterval(DRAW_CTX.warmupTimer); DRAW_CTX.warmupTimer = null; }
      DRAW_CTX.warmupStep = 0;
      DRAW_CTX.warmupAuto = true;
      loadDrawAiScript('preshow', DRAW_CTX.tourn, true);
    };
  }

  // Реакции зрителей
  app.querySelectorAll('[data-emo]').forEach((btn: any) => {
    btn.onclick = () => {
      const emo = btn.dataset.emo;
      spawnFloatingEmoji(emo, __cliCtx.$('#draw_wrap'));
      DRAW_CTX.chat.push({
        author: __cliCtx.S.me?.teamName || 'Вы (Зритель)',
        text: emo.repeat(3) + ' Отличный эфир!'
      });
      renderChatMessages();
    };
  });

  // ИИ и карточки команд
  attachAiChatEvents(app);

  // Автопрокрутка ленты реплик вниз к активной фразе
  const wf = __cliCtx.$('#warmup_feed');
  if (wf) wf.scrollTop = wf.scrollHeight;
}
function advanceWarmupStep(app: any, isAuto: any) {
  const dialogues = getTournamentDialogues(DRAW_CTX.tourn);
  if (DRAW_CTX.warmupStep >= dialogues.length - 1) {
    if (isAuto) {
      if (DRAW_CTX.warmupTimer) { clearInterval(DRAW_CTX.warmupTimer); DRAW_CTX.warmupTimer = null; }
      DRAW_CTX.warmupAuto = false;
      __cliCtx.toast('🎙️ Пре-шоу комментаторов завершено! Переходим к лототрону!');
      setTimeout(() => startDrawFromWarmup(app), 1200);
    }
    return;
  }

  DRAW_CTX.warmupStep++;

  const curItem = dialogues[DRAW_CTX.warmupStep];
  if (curItem) {
    speakCommentator(curItem.text);
  }

  renderDrawWarmupStudio(app);
}
function startWarmupAuto(app: any, dialogues: any) {
  if (DRAW_CTX.warmupTimer) clearInterval(DRAW_CTX.warmupTimer);
  DRAW_CTX.warmupTimer = setInterval(() => {
    const liveList = getTournamentDialogues(DRAW_CTX.tourn);
    if (!location.hash.startsWith('#/draw') || DRAW_CTX.stage !== 'warmup') {
      clearInterval(DRAW_CTX.warmupTimer);
      DRAW_CTX.warmupTimer = null;
      return;
    }
    if (DRAW_CTX.warmupStep >= liveList.length - 1) {
      clearInterval(DRAW_CTX.warmupTimer);
      DRAW_CTX.warmupTimer = null;
      DRAW_CTX.warmupAuto = false;
      __cliCtx.toast('🎙️ Пре-шоу комментаторов завершено! Переходим к лототрону!');
      setTimeout(() => startDrawFromWarmup(app), 1400);
      return;
    }
    advanceWarmupStep(app, true);
  }, DRAW_CTX.INTERVAL_MS || 7000);
}
function startDrawFromWarmup(app: any) {
  if (DRAW_CTX.warmupTimer) { clearInterval(DRAW_CTX.warmupTimer); DRAW_CTX.warmupTimer = null; }
  DRAW_CTX.warmupAuto = false;
  DRAW_CTX.stage = 'draw';
  playDrumrollSound();
  playFanfareSound();
  __cliCtx.toast('🎱 Официальная жеребьёвка началась! Лототрон запущен!');

  // Отправляем в Telegram объявление о начале работы лототрона
  __cliCtx.api('/draw/tg-event', {
    type: 'draw_start',
    payload: { tournament: DRAW_CTX.tourn }
  }).then((res: any) => {
    if (res && res.viewers) {
      DRAW_CTX.viewers = Math.max(DRAW_CTX.viewers, res.viewers);
      DRAW_CTX.peakViewers = Math.max(DRAW_CTX.peakViewers, DRAW_CTX.viewers);
      updateDrawViewersDisplay();
    }
  }).catch(() => {});

  if (DRAW_CTX.step < DRAW_CTX.maxSteps) {
    DRAW_CTX.auto = true;
    renderDrawPage(app);
    startAutoDraw(app);
  } else {
    renderDrawPage(app);
  }
}
async function stopBroadcastByAdmin(app: any) {
  try {
    await __cliCtx.api('/admin/draw/stop', {});
    if (DRAW_CTX.timer) { clearInterval(DRAW_CTX.timer); DRAW_CTX.timer = null; }
    if (DRAW_CTX.warmupTimer) { clearInterval(DRAW_CTX.warmupTimer); DRAW_CTX.warmupTimer = null; }
    if (DRAW_CTX.postdrawTimer) { clearInterval(DRAW_CTX.postdrawTimer); DRAW_CTX.postdrawTimer = null; }
    DRAW_CTX.auto = false;
    DRAW_CTX.warmupAuto = false;
    DRAW_CTX.postdrawAuto = false;
    if (!__cliCtx.S.st) __cliCtx.S.st = {};
    if (__cliCtx.S.st.liveDraw) __cliCtx.S.st.liveDraw.active = false;
    __cliCtx.drawChrome();
    __cliCtx.toast('🏁 Трансляция завершена. Вкладка скрыта у обычных пользователей.');
    renderAdminDrawLaunch(app);
  } catch (err: any) {
    __cliCtx.toast('Ошибка остановки: ' + err.message, true);
  }
}
function renderDrawLotteryStage(app: any) {
  const isRpl = DRAW_CTX.tourn === 'cup_rpl';
  const isRegions = DRAW_CTX.tourn === 'cup_regions';
  const isMedia = DRAW_CTX.tourn === 'media_cup';

  const lastComment = DRAW_CTX.history.length
    ? DRAW_CTX.history[DRAW_CTX.history.length - 1]
    : {
        commentator: 'Лототрон заряжен! Эксперты готовы доставать первые шары церемонии!',
        guest: '«Поехали! Пусть жребий расставит всё по своим местам!»',
        dramaLevel: 'normal'
      };

  let totalBallsLeft = 0;
  Object.values(DRAW_CTX.pots).forEach((arr: any) => totalBallsLeft += arr.length);

  app.innerHTML = `
  <div class="draw-broadcast-wrap" id="draw_wrap">
    <!-- Верхняя панель трансляции (Broadcast Header) -->
    <div class="draw-topbar">
      <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap">
        <div class="draw-live-badge"><span class="draw-live-dot"></span>LIVE ЭФИР</div>
        <div>
          <div class="draw-event-title">
            ${isRpl ? '🏆 FONBET КУБОК РОССИИ · ЖЕРЕБЬЁВКА ПУТИ РПЛ' : isRegions ? '⚡ FONBET КУБОК РОССИИ · ПУТЬ РЕГИОНОВ' : '👑 WINLINE КУБОК МЕДИАЛИГИ (MFL)'}
          </div>
          <div class="draw-viewers-count" id="draw_viewers">
            <span class="draw-live-dot" style="background:#22c55e;box-shadow:0 0 8px #22c55e"></span>
            👁️ <b class="draw-viewers-num">${DRAW_CTX.viewers || 1}</b> <span class="draw-viewers-word">${formatDrawViewersWord(DRAW_CTX.viewers || 1)}</span> онлайн · 
            <span style="color:#4ade80;font-weight:700">🟢 Реальный онлайн · Лототрон активен</span>
            <span style="color:#94a3b8;font-size:11.5px">(${(DRAW_CTX.viewers || 1) === 1 ? 'вы единственный зритель' : 'всего на сайте: ' + (DRAW_CTX.totalOnline || DRAW_CTX.viewers || 1)})</span>
            <span style="color:#38bdf8;font-weight:700;font-size:11px;margin-left:6px">🔥 Пик: <span class="draw-viewers-peak-val">${DRAW_CTX.peakViewers || DRAW_CTX.viewers || 1}</span></span>
          </div>
        </div>
      </div>

      <div class="draw-top-controls">
        <button class="draw-sound-toggle ${DRAW_CTX.sound ? 'active' : ''}" id="btn_toggle_sound" title="Включить/выключить звуковые эффекты">
          ${DRAW_CTX.sound ? '🔔 Звук ВКЛ' : '🔕 Звук ВЫКЛ'}
        </button>
        <button class="draw-sound-toggle ${DRAW_CTX.voice ? 'active' : ''}" id="btn_toggle_voice" title="Голос комментатора">
          ${DRAW_CTX.voice ? '🗣️ Голос ВКЛ' : '🔇 Голос ВЫКЛ'}
        </button>
        <button class="draw-speed-btn" id="btn_change_speed" title="Скорость автоэфира">
          ⚡ ${DRAW_CTX.speed === 1 ? '1x (Эфир)' : DRAW_CTX.speed === 2 ? '2x (Быстро)' : '⚡ Турбо'}
        </button>
        ${(__cliCtx.S.me?.role === 'admin' || DRAW_CTX.data?.isAdmin) ? `
          <button class="draw-speed-btn" id="btn_admin_stop_draw" style="background:#ef4444;border-color:#f87171;color:#fff;font-weight:700">
            ⏹ Завершить прямой эфир
          </button>
        ` : ''}
      </div>
    </div>

    <!-- Виджет синхронизации с Telegram -->
    <div class="draw-tg-sync-bar" id="draw_tg_sync_bar">
      <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
        <span style="background:linear-gradient(135deg,#0284c7,#0369a1);color:#fff;font-weight:800;font-size:11px;padding:3px 10px;border-radius:20px;display:inline-flex;align-items:center;gap:6px">
          <span class="draw-live-dot" style="background:#38bdf8;box-shadow:0 0 6px #38bdf8"></span>
          ✈️ Telegram-трансляция
        </span>
        <span style="font-size:12px;color:#cbd5e1;font-weight:600">
          Автоматическая отправка событий жеребьёвки в Telegram-бот
        </span>
      </div>
    </div>

    <!-- Вкладки переключения турниров (для админа) -->
    ${(__cliCtx.S.me?.role === 'admin' || DRAW_CTX.data?.isAdmin) ? `
    <div class="tabs" style="padding:10px 18px 0;margin-bottom:0;background:#0c1711;border-bottom:1px solid rgba(255,255,255,0.08)">
      <button class="${isRpl ? 'on' : ''}" data-tourn="cup_rpl" style="font-weight:700">🏆 Путь РПЛ (4 группы)</button>
      <button class="${isRegions ? 'on' : ''}" data-tourn="cup_regions" style="font-weight:700">⚡ Путь Регионов (Медиалига vs 2-я лига)</button>
      <button class="${isMedia ? 'on' : ''}" data-tourn="media_cup" style="font-weight:700">👑 Кубок Медиалиги (MFL)</button>
    </div>` : ''}

    <!-- Главная сетка ТВ-студии -->
    <div class="draw-studio-grid">
      <!-- Левая колонка: Ведущие и комментарии -->
      <div class="draw-desk-panel">
        <div class="draw-hosts-card">
          <div class="draw-host-row">
            <div class="draw-host-avatar">🎙️</div>
            <div class="draw-host-info">
              <div class="draw-host-name">Роман Нагучев</div>
              <div class="draw-host-role">Ведущий прямого эфира ТВ</div>
            </div>
          </div>
          <div class="draw-speech-bubble ${lastComment.dramaLevel === 'derby' ? 'derby' : ''}" id="host_speech">
            ${__cliCtx.e(lastComment.commentator)}
          </div>
        </div>

        <div class="draw-hosts-card">
          <div class="draw-host-row">
            <div class="draw-host-avatar" style="background:linear-gradient(135deg,#f0c419,#ef4444)">⭐</div>
            <div class="draw-host-info">
              <div class="draw-host-name">${isMedia ? 'Герман El Classico' : 'Андрей Тихонов'}</div>
              <div class="draw-host-role">${isMedia ? 'Президент ФК Амкал' : 'Легенда футбола России'}</div>
            </div>
          </div>
          <div class="draw-speech-bubble" id="guest_speech" style="border-color:rgba(240,196,25,0.3);background:rgba(240,196,25,0.08);color:#fef08a">
            ${__cliCtx.e(lastComment.guest)}
          </div>
        </div>

        <!-- Корзины посева (Pots status) -->
        <div style="margin-top:auto">
          <div style="font-family:Unbounded,sans-serif;font-size:11px;font-weight:800;color:#94a3b8;margin-bottom:6px;text-transform:uppercase">
            Статус корзин (Осталось шаров: ${totalBallsLeft})
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            <span class="tag" style="background:#f0c419;color:#0d2f21;font-weight:700">Корзина 1: ${DRAW_CTX.pots.pot1.length}</span>
            <span class="tag" style="background:#38bdf8;color:#0d2f21;font-weight:700">Корзина 2: ${DRAW_CTX.pots.pot2.length}</span>
            ${DRAW_CTX.pots.pot3.length ? `<span class="tag" style="background:#4ade80;color:#0d2f21;font-weight:700">Корзина 3: ${DRAW_CTX.pots.pot3.length}</span>` : ''}
            ${DRAW_CTX.pots.pot4.length ? `<span class="tag" style="background:#f472b6;color:#0d2f21;font-weight:700">Корзина 4: ${DRAW_CTX.pots.pot4.length}</span>` : ''}
          </div>
        </div>
      </div>

      <!-- Центральная сцена: Лототрон с шарами и показ капсулы -->
      <div class="draw-center-stage" id="stage_center">
        <!-- Стеклянный лототрон -->
        <div class="draw-lottery-bowl" id="lottery_bowl" title="Лототрон с шарами">
          <div class="draw-bowl-reflection"></div>
          <div class="draw-balls-container" id="balls_container">
            ${generateBallsHtml(totalBallsLeft)}
          </div>
        </div>

        <!-- Центральный спотлайт раскрытого шара -->
        <div class="draw-reveal-spotlight" id="reveal_spotlight">
          ${renderCurrentRevealCard(DRAW_CTX.currentBall)}
        </div>
      </div>

      <!-- Правая колонка: Чат зрителей и реакции -->
      <div class="draw-chat-panel" id="chat_panel">
        <div>
          <div class="draw-chat-header">
            <span>💬 ЧАТ ТРАНСЛЯЦИИ</span>
            <span style="font-size:10px;color:#4ade80">● В СЕТИ</span>
          </div>
          <div class="draw-chat-messages" id="draw_chat_msgs">
            ${DRAW_CTX.chat.slice(-8).map((m: any) => `
              <div class="draw-chat-msg ${m.isAi ? 'draw-ai-chat-msg' : ''}">
                <span class="draw-chat-author" style="${m.isAi ? 'color:#f0c419;font-weight:800' : ''}">${__cliCtx.e(m.author)}:</span>
                <span>${__cliCtx.e(m.text)}</span>
              </div>
            `).join('')}
          </div>
        </div>

        <div style="position:relative">
          <div style="font-size:11px;color:#94a3b8;font-weight:600;margin-bottom:4px">Реакция зрителя:</div>
          <div class="draw-chat-emojis">
            <button class="draw-chat-emoji-btn" data-emo="🔥" title="Огонь!">🔥</button>
            <button class="draw-chat-emoji-btn" data-emo="⚽" title="Гол!">⚽</button>
            <button class="draw-chat-emoji-btn" data-emo="👏" title="Аплодисменты!">👏</button>
            <button class="draw-chat-emoji-btn" data-emo="🏆" title="Кубок!">🏆</button>
            <button class="draw-chat-emoji-btn" data-emo="😱" title="Шок!">😱</button>
          </div>
        </div>

        <!-- Вопрос ИИ в прямой эфир во время жеребьёвки -->
        <div class="draw-ai-ask-card" style="margin-top:10px;padding:8px 10px">
          <div style="font-family:Unbounded,sans-serif;font-size:10.5px;font-weight:800;color:#f0c419;margin-bottom:5px;display:flex;align-items:center;justify-content:space-between">
            <span>🎙️ СПРОСИТЬ ЭКСПЕРТА (ИИ)</span>
            <span style="font-size:9px;color:#4ade80;background:rgba(74,222,128,0.15);padding:1px 5px;border-radius:6px">Gemini AI</span>
          </div>
          <div style="display:flex;gap:4px;margin-bottom:5px;flex-wrap:wrap">
            <button class="draw-ai-speaker-btn active" data-spk="Роман Нагучев" style="font-size:10px;padding:2px 6px;border-radius:4px;border:1px solid #1b5c3f;background:#1b5c3f;color:#fff;cursor:pointer">🎙️ Нагучев</button>
            <button class="draw-ai-speaker-btn" data-spk="Андрей Тихонов" style="font-size:10px;padding:2px 6px;border-radius:4px;border:1px solid rgba(255,255,255,0.15);background:transparent;color:#cbd5e1;cursor:pointer">⭐ Тихонов</button>
            <button class="draw-ai-speaker-btn" data-spk="Герман El Classico" style="font-size:10px;padding:2px 6px;border-radius:4px;border:1px solid rgba(255,255,255,0.15);background:transparent;color:#cbd5e1;cursor:pointer">👑 Герман</button>
          </div>
          <div style="display:flex;gap:5px">
            <input type="text" id="draw_ai_question_input" class="input" style="flex:1;padding:5px 8px;font-size:11.5px;background:rgba(0,0,0,0.4);border-color:rgba(255,255,255,0.15);color:#fff" placeholder="Спросить про группу или шар..." />
            <button id="btn_send_draw_ai_question" class="btn primary sm" style="padding:5px 8px;font-size:11px;font-weight:700">Отправить</button>
          </div>
          <div style="display:flex;gap:4px;margin-top:5px;flex-wrap:wrap">
            <button class="draw-quick-q-chip" data-q="Как оцениваешь текущие группы жеребьёвки?" style="font-size:9.5px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.1);border-radius:4px;color:#94a3b8;padding:2px 5px;cursor:pointer">⚖️ Оценка групп?</button>
            <button class="draw-quick-q-chip" data-q="Кому из фаворитов достались самые неудобные соперники?" style="font-size:9.5px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.1);border-radius:4px;color:#94a3b8;padding:2px 5px;cursor:pointer">💀 Неудобные соперники?</button>
          </div>
        </div>
      </div>
    </div>

    <!-- Нижняя панель управления эфиром -->
    <div class="draw-controls-bar">
      <button class="draw-btn-step" id="btn_draw_ball" ${DRAW_CTX.step >= DRAW_CTX.maxSteps ? 'disabled' : ''}>
        🎱 Достать следующий шар (${DRAW_CTX.step + 1}/${DRAW_CTX.maxSteps})
      </button>

      <button class="draw-btn-auto" id="btn_toggle_auto">
        ${DRAW_CTX.auto ? '⏸ Приостановить автоэфир' : '▶ Запустить автоэфир'}
      </button>

      <button class="draw-btn-secondary" id="btn_stir_balls" title="Перемешать шары в чаше">
        ������ Перемешать шары
      </button>

      <button class="draw-btn-secondary" id="btn_return_warmup" title="Вернуться к разогреву">
        🎙️ К пре-шоу
      </button>

      ${DRAW_CTX.step >= DRAW_CTX.maxSteps ? `
        <button class="draw-btn-apply" id="btn_go_postdraw" style="background:linear-gradient(135deg,#3b82f6,#1d4ed8);color:#fff">
          🎙️ Обсудить итоги в студии (15 реплик ИИ) →
        </button>
      ` : ''}

      ${(__cliCtx.S.me?.role === 'admin' || DRAW_CTX.data?.isAdmin) ? `
        <button class="draw-btn-apply" id="btn_apply_draw" ${DRAW_CTX.step < 4 ? 'disabled title="Проведите хотя бы несколько раундов"' : ''}>
          💾 Утвердить и применить к турниру
        </button>
      ` : `
        <span style="font-size:12px;color:#94a3b8;padding:6px 10px;background:rgba(255,255,255,0.05);border-radius:6px">
          Режим зрителя · Войдите как админ для сохранения
        </span>
      `}
    </div>
  </div>

  <!-- Результаты: Группы или Пары матчей -->
  ${isRpl ? renderRplGroupsView() : isRegions ? renderRegionsPairsView() : renderMediaCupView()}

  <!-- История комментариев церемонии -->
  ${DRAW_CTX.history.length ? `
  <div class="panel" style="margin-top:20px">
    <div class="row sp" style="margin-bottom:12px">
      <h3 style="margin:0">🎙️ Хроника прямого эфира жеребьёвки</h3>
      <span class="tag" style="background:#1b5c3f;color:#fff;font-weight:700">${DRAW_CTX.history.length} событий</span>
    </div>
    <div style="display:flex;flex-direction:column;gap:10px;max-height:300px;overflow-y:auto">
      ${[...DRAW_CTX.history].reverse().map((h: any) => `
        <div style="background:var(--soft);border-left:4px solid ${h.dramaLevel === 'derby' ? '#ef4444' : '#1b5c3f'};padding:10px 14px;border-radius:6px;font-size:13px">
          <div style="display:flex;align-items:center;gap:8px;margin-bottom:4px">
            <span style="font-weight:800;color:var(--deep)">${__cliCtx.e(h.team.name)}</span>
            <span class="tag" style="font-size:11px">${__cliCtx.e(h.slot)}</span>
            ${h.dramaLevel === 'derby' ? '<span class="tag live" style="font-size:10px">ДЕРБИ</span>' : ''}
          </div>
          <div style="color:var(--ink);line-height:1.4">${__cliCtx.e(h.commentator)}</div>
        </div>
      `).join('')}
    </div>
  </div>` : ''}
  `;

  attachDrawEvents(app);
}
function generateBallsHtml(count: any) {
  const balls: any = [];
  const total = Math.max(8, Math.min(count, 16));
  for (let i = 0; i < total; i++) {
    const angle = (i / total) * Math.PI * 2;
    const rad = 50 + (i % 3) * 15;
    const x = Math.round(78 + Math.cos(angle) * rad);
    const y = Math.round(78 + Math.sin(angle) * rad);
    const potClass = ['pot1', 'pot2', 'pot3', 'pot4', 'media'][i % 5];
    balls.push(`<div class="draw-sphere-ball ${potClass}" style="left:${x}px;top:${y}px;transform:rotate(${i * 45}deg);">${i + 1}</div>`);
  }
  return balls.join('');
}
function renderCurrentRevealCard(item: any) {
  if (!item) {
    return `
    <div style="padding:24px 16px;background:rgba(255,255,255,0.05);border:1px dashed rgba(255,255,255,0.15);border-radius:12px;color:#94a3b8;font-size:13px;width:100%">
      <div style="font-size:32px;margin-bottom:6px">🎱</div>
      <div style="font-family:Unbounded,sans-serif;font-weight:700;color:#f8fafc;margin-bottom:4px">Лототрон заряжен</div>
      <div>Нажмите «Достать шар» или включите автоэфир</div>
    </div>`;
  }

  const { team, slot } = item;
  return `
  <div class="draw-capsule-anim">${slot.includes('A') ? 'A' : slot.includes('B') ? 'B' : slot.includes('C') ? 'C' : 'D'}</div>
  <div class="draw-ribbon-card" id="ribbon_card">
    <div class="draw-ribbon-dest">${__cliCtx.e(slot)}</div>
    <img src="${team.logo || __cliCtx.teamLogo(team.id)}" class="draw-ribbon-crest" alt=""/>
    <h3 class="draw-ribbon-name">${__cliCtx.e(team.name)}</h3>
    <p class="draw-ribbon-sub">${__cliCtx.e(team.city || __cliCtx.compName(team.comp) || 'Россия')}</p>
  </div>`;
}
function renderRplGroupsView() {
  const groupIds = ['A', 'B', 'C', 'D'];
  return `
  <div class="panel" style="margin-top:20px">
    <div class="row sp" style="margin-bottom:14px">
      <h3 style="margin:0;font-size:16px">🏆 Групповой этап Пути РПЛ (4 группы)</h3>
      <span class="muted small">1-е и 2-е места выходят в 1/8 финала Пути РПЛ, 3-е место переходит в Путь регионов</span>
    </div>

    <div class="draw-groups-grid">
      ${groupIds.map((gid: any) => {
        const teams = DRAW_CTX.groups[gid] || [];
        return `
        <div class="draw-group-box">
          <div class="draw-group-head">
            <span>ГРУППА ${gid}</span>
            <span class="tag" style="background:#1b5c3f;color:#fff;font-size:11px">${teams.length}/4</span>
          </div>
          <div class="draw-slots-list">
            ${[0, 1, 2, 3].map((slotIdx: any) => {
              const tm = teams[slotIdx];
              if (tm) {
                return `
                <div class="draw-slot-row filled ${slotIdx === teams.length - 1 ? 'newly-added' : ''}">
                  <div class="draw-slot-num">${slotIdx + 1}</div>
                  <img src="${tm.logo || __cliCtx.teamLogo(tm.id)}" style="width:24px;height:24px;object-fit:contain" alt=""/>
                  <div style="flex:1">
                    <div style="font-weight:700;color:var(--deep)">${__cliCtx.e(tm.name)}</div>
                    <div style="font-size:11px;color:var(--muted)">Корзина ${slotIdx + 1}</div>
                  </div>
                </div>`;
              }
              return `
              <div class="draw-slot-row">
                <div class="draw-slot-num">${slotIdx + 1}</div>
                <div class="draw-slot-empty">Корзина ${slotIdx + 1} (Ожидание)</div>
              </div>`;
            }).join('')}
          </div>
        </div>`;
      }).join('')}
    </div>
  </div>`;
}
function renderRegionsPairsView() {
  const pairs = DRAW_CTX.regionsPairs || [];
  return `
  <div class="panel" style="margin-top:20px">
    <div class="row sp" style="margin-bottom:14px">
      <h3 style="margin:0;font-size:16px">⚡ 1-й отборочный раунд Пути регионов</h3>
      <span class="muted small">Медиакоманды принимают клубы Второй лиги в Москве и регионах России</span>
    </div>

    <div class="draw-pairs-grid">
      ${[0, 1, 2, 3, 4, 5, 6, 7].map((idx: any) => {
        const pair = pairs[idx] || [];
        const home = pair[0];
        const away = pair[1];
        return `
        <div class="draw-pair-card">
          <div class="draw-pair-team">
            ${home ? `
              <img src="${home.logo || __cliCtx.teamLogo(home.id)}" style="width:26px;height:26px;object-fit:contain" alt=""/>
              <div>
                <div>${__cliCtx.e(home.name)}</div>
                <div style="font-size:10.5px;color:var(--muted)">Медиалига</div>
              </div>
            ` : '<span class="muted small">Медиаклуб…</span>'}
          </div>

          <div class="draw-pair-vs">VS</div>

          <div class="draw-pair-team" style="justify-content:flex-end;text-align:right">
            ${away ? `
              <div>
                <div>${__cliCtx.e(away.name)}</div>
                <div style="font-size:10.5px;color:var(--muted)">${__cliCtx.e(away.city || '2-я лига')}</div>
              </div>
              <img src="${away.logo || __cliCtx.teamLogo(away.id)}" style="width:26px;height:26px;object-fit:contain" alt=""/>
            ` : '<span class="muted small">2-я лига…</span>'}
          </div>
        </div>`;
      }).join('')}
    </div>
  </div>`;
}
function renderMediaCupView() {
  const groupIds = ['A', 'B', 'C'];
  return `
  <div class="panel" style="margin-top:20px">
    <div class="row sp" style="margin-bottom:14px">
      <h3 style="margin:0;font-size:16px">👑 Групповой этап Winline Кубка Медиалиги</h3>
      <span class="muted small">12 медиакоманд разбиваются на 3 группы по 4 команды с матчами в Москве</span>
    </div>

    <div class="draw-groups-grid" style="grid-template-columns:repeat(3,minmax(0,1fr))">
      ${groupIds.map((gid: any) => {
        const teams = DRAW_CTX.mediaGroups[gid] || [];
        return `
        <div class="draw-group-box">
          <div class="draw-group-head">
            <span>ГРУППА ${gid}</span>
            <span class="tag" style="background:#f0c419;color:#0d2f21;font-size:11px;font-weight:800">${teams.length}/4</span>
          </div>
          <div class="draw-slots-list">
            ${[0, 1, 2, 3].map((slotIdx: any) => {
              const tm = teams[slotIdx];
              if (tm) {
                return `
                <div class="draw-slot-row filled ${slotIdx === teams.length - 1 ? 'newly-added' : ''}">
                  <div class="draw-slot-num">${slotIdx + 1}</div>
                  <img src="${tm.logo || __cliCtx.teamLogo(tm.id)}" style="width:24px;height:24px;object-fit:contain" alt=""/>
                  <div style="flex:1">
                    <div style="font-weight:700;color:var(--deep)">${__cliCtx.e(tm.name)}</div>
                    <div style="font-size:11px;color:var(--muted)">Корзина ${slotIdx + 1}</div>
                  </div>
                </div>`;
              }
              return `
              <div class="draw-slot-row">
                <div class="draw-slot-num">${slotIdx + 1}</div>
                <div class="draw-slot-empty">Слот ${slotIdx + 1} (Ожидание)</div>
              </div>`;
            }).join('')}
          </div>
        </div>`;
      }).join('')}
    </div>
  </div>`;
}
function attachDrawEvents(app: any) {
  app.querySelectorAll('[data-tourn]').forEach((btn: any) => {
    btn.onclick = () => {
      initDrawTournament(btn.dataset.tourn);
      renderDrawPage(app);
    };
  });

  const btnSound = __cliCtx.$('#btn_toggle_sound');
  if (btnSound) btnSound.onclick = () => {
    DRAW_CTX.sound = !DRAW_CTX.sound;
    renderDrawPage(app);
  };

  const btnVoice = __cliCtx.$('#btn_toggle_voice');
  if (btnVoice) btnVoice.onclick = () => {
    DRAW_CTX.voice = !DRAW_CTX.voice;
    renderDrawPage(app);
  };

  const btnSpeed = __cliCtx.$('#btn_change_speed');
  if (btnSpeed) btnSpeed.onclick = () => {
    DRAW_CTX.speed = DRAW_CTX.speed === 1 ? 2 : DRAW_CTX.speed === 2 ? 4 : 1;
    if (DRAW_CTX.auto) {
      clearInterval(DRAW_CTX.timer);
      startAutoDraw(app);
    }
    renderDrawPage(app);
  };

  const btnStop = __cliCtx.$('#btn_admin_stop_draw');
  if (btnStop) {
    btnStop.onclick = async () => {
      if (!confirm('Завершить прямую трансляцию жеребьёвки?')) return;
      await stopBroadcastByAdmin(app);
    };
  }

  const btnStir = __cliCtx.$('#btn_stir_balls');
  if (btnStir) btnStir.onclick = () => {
    playBallStirSound();
    animateSphereStir();
  };

  const btnDrawBall = __cliCtx.$('#btn_draw_ball');
  if (btnDrawBall) btnDrawBall.onclick = () => {
    stepDraw(app);
  };

  const btnReturnWarmup = __cliCtx.$('#btn_return_warmup');
  if (btnReturnWarmup) btnReturnWarmup.onclick = () => {
    DRAW_CTX.stage = 'warmup';
    renderDrawWarmupStudio(app);
  };

  const btnGoPostdraw = __cliCtx.$('#btn_go_postdraw');
  if (btnGoPostdraw) {
    btnGoPostdraw.onclick = () => {
      startPostdrawFromLottery(app);
    };
  }

  const btnToggleAuto = __cliCtx.$('#btn_toggle_auto');
  if (btnToggleAuto) btnToggleAuto.onclick = () => {
    DRAW_CTX.auto = !DRAW_CTX.auto;
    if (DRAW_CTX.auto) {
      startAutoDraw(app);
    } else {
      if (DRAW_CTX.timer) { clearInterval(DRAW_CTX.timer); DRAW_CTX.timer = null; }
    }
    renderDrawPage(app);
  };

  const btnApply = __cliCtx.$('#btn_apply_draw');
  if (btnApply) {
    btnApply.onclick = async () => {
      await applyDrawResults(app);
    };
  }

  app.querySelectorAll('[data-emo]').forEach((btn: any) => {
    btn.onclick = () => {
      const emo = btn.dataset.emo;
      spawnFloatingEmoji(emo, __cliCtx.$('#stage_center'));
      DRAW_CTX.chat.push({
        author: __cliCtx.S.me?.teamName || 'Вы (Зритель)',
        text: emo.repeat(3) + ' Огонь эфир!'
      });
      renderChatMessages();
    };
  });

  // ИИ-чат и события
  attachAiChatEvents(app);
}
function renderChatMessages() {
  const box = __cliCtx.$('#draw_chat_msgs');
  if (!box) return;
  box.innerHTML = DRAW_CTX.chat.slice(-8).map((m: any) => `
    <div class="draw-chat-msg ${m.isAi ? 'draw-ai-chat-msg' : ''}" style="${m.isPending ? 'opacity:0.75;font-style:italic' : ''}">
      <span class="draw-chat-author" style="${m.isAi ? 'color:#f0c419;font-weight:800' : ''}">${__cliCtx.e(m.author)}:</span>
      <span>${__cliCtx.e(m.text)}</span>
    </div>
  `).join('');
  box.scrollTop = box.scrollHeight;
}
function attachAiChatEvents(app: any) {
  // Выбор комментатора
  app.querySelectorAll('.draw-ai-speaker-btn').forEach((btn: any) => {
    btn.onclick = () => {
      app.querySelectorAll('.draw-ai-speaker-btn').forEach((b: any) => {
        b.classList.remove('active');
        b.style.background = 'transparent';
        b.style.borderColor = 'rgba(255,255,255,0.15)';
        b.style.color = '#cbd5e1';
      });
      btn.classList.add('active');
      btn.style.background = '#1b5c3f';
      btn.style.borderColor = '#1b5c3f';
      btn.style.color = '#fff';
      DRAW_CTX.selectedAiSpeaker = btn.dataset.spk || btn.dataset.speaker || 'auto';
    };
  });

  // Отправка вопроса
  const btnSend = __cliCtx.$('#btn_send_draw_ai_question');
  const input = __cliCtx.$('#draw_ai_question_input');
  if (btnSend && input) {
    btnSend.onclick = () => sendDrawAiQuestion();
    input.onkeydown = (ev: any) => {
      if (ev.key === 'Enter') {
        ev.preventDefault();
        sendDrawAiQuestion();
      }
    };
  }

  // Быстрые подсказки-вопросы (chips)
  app.querySelectorAll('.draw-quick-q-chip').forEach((chip: any) => {
    chip.onclick = () => {
      const q = chip.dataset.q || chip.textContent.trim();
      if (input) input.value = q;
      sendDrawAiQuestion(q);
    };
  });

  // Кнопки "Спросить ИИ-экспертов о клубе" в досье команд
  app.querySelectorAll('.btn-ask-ai-club').forEach((btn: any) => {
    btn.onclick = () => {
      const tName = btn.dataset.team;
      const tPot = btn.dataset.pot;
      const q = `Подробно оцени шансы команды ${tName} (Корзина ${tPot}) в Кубке России: как скажется посев, какие главные тактические козыри и с кем лучше разойтись в группе?`;
      if (input) input.value = q;
      sendDrawAiQuestion(q, tName);
      const chatPanel = __cliCtx.$('#chat_panel') || __cliCtx.$('#warmup_chat_panel');
      if (chatPanel) chatPanel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    };
  });

  // Фильтр досье клубов по корзинам
  app.querySelectorAll('.draw-pot-filter-btn').forEach((btn: any) => {
    btn.onclick = () => {
      app.querySelectorAll('.draw-pot-filter-btn').forEach((b: any) => {
        b.classList.remove('active');
        b.style.background = 'rgba(255,255,255,0.08)';
        b.style.color = '#f8fafc';
        b.style.border = '1px solid rgba(255,255,255,0.15)';
      });
      btn.classList.add('active');
      btn.style.background = '#f0c419';
      btn.style.color = '#0d2f21';
      btn.style.border = 'none';

      const targetPot = btn.dataset.pot;
      const cards = app.querySelectorAll('.draw-club-dossier-card');
      cards.forEach((card: any) => {
        if (targetPot === 'all' || card.dataset.pot === targetPot) {
          card.style.display = '';
        } else {
          card.style.display = 'none';
        }
      });
    };
  });

  // Живой поиск по досье клубов
  const searchInput = __cliCtx.$('#rpl_dossier_search');
  if (searchInput) {
    searchInput.oninput = () => {
      const query = searchInput.value.toLowerCase().trim();
      const cards = app.querySelectorAll('.draw-club-dossier-card');
      cards.forEach((card: any) => {
        const text = card.textContent.toLowerCase();
        if (!query || text.includes(query)) {
          card.style.display = '';
        } else {
          card.style.display = 'none';
        }
      });
    };
  }
}
async function sendDrawAiQuestion(customQuestion?: any, clubName?: any) {
  const input = __cliCtx.$('#draw_ai_question_input');
  const question = (customQuestion || (input ? input.value : '')).trim();
  if (!question) {
    __cliCtx.toast('Введите вопрос для экспертов студии');
    return;
  }
  if (input) input.value = '';

  const activeBtn: any = document.querySelector('.draw-ai-speaker-btn.active');
  const speaker = activeBtn ? (activeBtn.dataset.spk || activeBtn.dataset.speaker) : (DRAW_CTX.selectedAiSpeaker || 'auto');

  // Добавляем реплику пользователя
  const myAuthor = __cliCtx.S.me?.teamName ? `${__cliCtx.S.me.teamName} (Вы)` : 'Вы (Зритель)';
  DRAW_CTX.chat.push({
    author: myAuthor,
    text: question
  });
  renderChatMessages();

  // Индикатор ожидания ответа
  const pendingObj = {
    author: '🤖 Экспертиза Останкино',
    text: 'Анализирую тактические расклады и корзины...',
    isPending: true,
    isAi: true
  };
  DRAW_CTX.chat.push(pendingObj);
  renderChatMessages();

  try {
    const res = await __cliCtx.api('/draw/ai-chat', {
      question,
      speaker,
      clubName: clubName || '',
      tournament: DRAW_CTX.tourn,
      step: DRAW_CTX.step,
      lastTeam: DRAW_CTX.currentBall ? DRAW_CTX.currentBall.team.name : ''
    });

    const pIdx = DRAW_CTX.chat.indexOf(pendingObj);
    if (pIdx !== -1) DRAW_CTX.chat.splice(pIdx, 1);

    if (res && res.answer) {
      DRAW_CTX.chat.push({
        author: res.speaker || '🎙️ Роман Нагучев',
        text: res.answer,
        isAi: true
      });
      renderChatMessages();
      if (DRAW_CTX.voice) {
        speakCommentator(res.answer.slice(0, 160));
      }
    }
  } catch (err: any) {
    const pIdx = DRAW_CTX.chat.indexOf(pendingObj);
    if (pIdx !== -1) DRAW_CTX.chat.splice(pIdx, 1);
    DRAW_CTX.chat.push({
      author: '🎙️ Роман Нагучев',
      text: 'В студии кратковременные помехи эфира, но борьба за кубковые корзины продолжается прямо сейчас!',
      isAi: true
    });
    renderChatMessages();
  }
}
function animateSphereStir() {
  const container = __cliCtx.$('#balls_container');
  if (!container) return;
  container.style.transition = 'transform 0.6s ease-in-out';
  container.style.transform = `rotate(${360 + Math.random() * 360}deg) scale(1.1)`;
  setTimeout(() => {
    container.style.transform = 'rotate(0deg) scale(1)';
  }, 650);
}
function startAutoDraw(app: any) {
  if (DRAW_CTX.timer) clearInterval(DRAW_CTX.timer);
  const delay = DRAW_CTX.speed === 1 ? 3800 : DRAW_CTX.speed === 2 ? 2200 : 800;

  DRAW_CTX.timer = setInterval(async () => {
    if (!location.hash.startsWith('#/draw') || DRAW_CTX.stage !== 'draw') {
      clearInterval(DRAW_CTX.timer);
      DRAW_CTX.timer = null;
      return;
    }
    if (DRAW_CTX.step >= DRAW_CTX.maxSteps) {
      clearInterval(DRAW_CTX.timer);
      DRAW_CTX.timer = null;
      DRAW_CTX.auto = false;
      playFanfareSound();
      __cliCtx.toast('🎉 Жеребьёвка завершена! Переходим в студию для обсуждения итогов!');
      setTimeout(() => startPostdrawFromLottery(app), 1800);
      return;
    }
    await stepDraw(app);
  }, delay);
}
async function stepDraw(app: any) {
  if (DRAW_CTX.step >= DRAW_CTX.maxSteps) {
    playFanfareSound();
    __cliCtx.toast('Все шары уже вытянуты!');
    return;
  }

  playDrumrollSound();
  animateSphereStir();

  const isRpl = DRAW_CTX.tourn === 'cup_rpl';
  const isRegions = DRAW_CTX.tourn === 'cup_regions';
  const isMedia = DRAW_CTX.tourn === 'media_cup';

  let drawnTeam: any = null;
  let targetSlot = '';
  let targetGroup = '';
  let rivals: any = [];

  if (isRpl) {
    const potIdx = Math.floor(DRAW_CTX.step / 4) + 1;
    const groupOrder = ['A', 'B', 'C', 'D'];
    targetGroup = groupOrder[DRAW_CTX.step % 4];
    const potKey = 'pot' + potIdx;
    const currentPot = DRAW_CTX.pots[potKey];

    if (!currentPot || !currentPot.length) return;
    const randIdx = Math.floor(Math.random() * currentPot.length);
    drawnTeam = currentPot.splice(randIdx, 1)[0];

    DRAW_CTX.groups[targetGroup].push(drawnTeam);
    targetSlot = `Группа ${targetGroup} (Корзина ${potIdx})`;
    rivals = DRAW_CTX.groups[targetGroup].filter((t: any) => t.id !== drawnTeam.id);

  } else if (isRegions) {
    const pairIdx = Math.floor(DRAW_CTX.step / 2);
    const isHome = DRAW_CTX.step % 2 === 0;

    if (isHome) {
      const pot = DRAW_CTX.pots.pot1;
      if (!pot.length) return;
      const randIdx = Math.floor(Math.random() * pot.length);
      drawnTeam = pot.splice(randIdx, 1)[0];
      if (!DRAW_CTX.regionsPairs[pairIdx]) DRAW_CTX.regionsPairs[pairIdx] = [];
      DRAW_CTX.regionsPairs[pairIdx][0] = drawnTeam;
      targetSlot = `Пара ${pairIdx + 1} (Хозяева)`;
    } else {
      const pot = DRAW_CTX.pots.pot2;
      if (!pot.length) return;
      const randIdx = Math.floor(Math.random() * pot.length);
      drawnTeam = pot.splice(randIdx, 1)[0];
      DRAW_CTX.regionsPairs[pairIdx][1] = drawnTeam;
      targetSlot = `Пара ${pairIdx + 1} (Гости)`;
      rivals = [DRAW_CTX.regionsPairs[pairIdx][0]];
    }

  } else if (isMedia) {
    const potIdx = Math.floor(DRAW_CTX.step / 4) + 1;
    const groupOrder = ['A', 'B', 'C'];
    targetGroup = groupOrder[DRAW_CTX.step % 3];
    const potKey = 'pot' + potIdx;
    const currentPot = DRAW_CTX.pots[potKey] || DRAW_CTX.pots.pot1;

    if (!currentPot || !currentPot.length) return;
    const randIdx = Math.floor(Math.random() * currentPot.length);
    drawnTeam = currentPot.splice(randIdx, 1)[0];

    DRAW_CTX.mediaGroups[targetGroup].push(drawnTeam);
    targetSlot = `Группа ${targetGroup} (Позиция ${DRAW_CTX.mediaGroups[targetGroup].length})`;
    rivals = DRAW_CTX.mediaGroups[targetGroup].filter((t: any) => t.id !== drawnTeam.id);
  }

  DRAW_CTX.step++;
  DRAW_CTX.currentBall = {
    team: drawnTeam,
    slot: targetSlot,
    group: targetGroup
  };

  setTimeout(() => playBallPopSound(), 180);

  // Запрос комментария ведущего
  let commentaryData = {
    commentator: `Шар открыт! В слот ${targetSlot} отправляется ${drawnTeam.name}!`,
    guest: '«Отличный жребий, интрига закручивается!»',
    dramaLevel: 'normal'
  };

  try {
    const res = await __cliCtx.api('/draw/commentary', {
      tournament: DRAW_CTX.tourn,
      step: DRAW_CTX.step,
      team: drawnTeam,
      targetSlot,
      assignedGroup: targetGroup,
      rivalsInSlot: rivals
    });
    if (res && res.commentator) commentaryData = res;
  } catch (e: any) {}

  DRAW_CTX.history.push({
    team: drawnTeam,
    slot: targetSlot,
    ...commentaryData
  });

  // Озвучка комментатора
  speakCommentator(commentaryData.commentator);

  // Отправка события вытянутого шара в Telegram!
  __cliCtx.api('/draw/tg-event', {
    type: 'ball',
    payload: {
      teamName: drawnTeam.name,
      slot: targetSlot,
      commentator: commentaryData.commentator,
      guest: commentaryData.guest,
      isDerby: commentaryData.dramaLevel === 'derby'
    }
  }).then((res: any) => {
    if (res && res.viewers) {
      DRAW_CTX.viewers = Math.max(DRAW_CTX.viewers, res.viewers);
      DRAW_CTX.peakViewers = Math.max(DRAW_CTX.peakViewers, DRAW_CTX.viewers);
      updateDrawViewersDisplay();
    }
  }).catch(() => {});

  // Конфетти для дерби и топ клубов
  if (commentaryData.dramaLevel === 'derby' || drawnTeam.pot === 1 || DRAW_CTX.step === DRAW_CTX.maxSteps) {
    playFanfareSound();
    triggerConfetti(__cliCtx.$('#stage_center'));
  }

  // Если все шары вытянуты - шлём финишное резюме в Telegram и сразу запускаем ИИ-обсуждение итогов (15 фраз)
  if (DRAW_CTX.step === DRAW_CTX.maxSteps) {
    let summaryText = '';
    if (isRpl) {
      summaryText = ['A', 'B', 'C', 'D'].map((g: any) =>
        `<b>Группа ${g}:</b> ${(DRAW_CTX.groups[g] || []).map((t: any) => t.name).join(', ')}`
      ).join('\n');
    } else if (isRegions) {
      summaryText = (DRAW_CTX.regionsPairs || []).map((p: any, i: any) =>
        `<b>Пара ${i + 1}:</b> ${p[0]?.name || '?'} vs ${p[1]?.name || '?'}`
      ).join('\n');
    } else if (isMedia) {
      summaryText = ['A', 'B', 'C'].map((g: any) =>
        `<b>Группа ${g}:</b> ${(DRAW_CTX.mediaGroups[g] || []).map((t: any) => t.name).join(', ')}`
      ).join('\n');
    }

    const tName = isRpl ? 'Кубок России (Путь РПЛ)' : isRegions ? 'Кубок России (Путь Регионов)' : 'Кубок Медиалиги';
    __cliCtx.api('/draw/tg-event', {
      type: 'finish',
      payload: { tournamentName: tName, summary: summaryText }
    }).catch(() => {});

    // Генерируем 15 реплик обсуждения итогов одним ИИ-запросом по выпавшим группам/парам
    loadDrawAiScript('postdraw', DRAW_CTX.tourn, true);
    if (!DRAW_CTX.auto) {
      setTimeout(() => {
        if (location.hash.startsWith('#/draw') && DRAW_CTX.stage === 'draw' && DRAW_CTX.step >= DRAW_CTX.maxSteps) {
          startPostdrawFromLottery(app);
        }
      }, 2500);
    }
  }

  // Добавляем фанатские реплики в чат
  const fanReplies = [
    `Ого! ${drawnTeam.name} в ${targetSlot}! 🔥`,
    `Вот это жребий! Держитесь теперь! 🚀`,
    `Кубок наш! Верим в ${drawnTeam.name}! 🏆`,
    `Шикарная группа собирается! Ждём матчи!`
  ];
  DRAW_CTX.chat.push({
    author: `Болельщик (${drawnTeam.name})`,
    text: fanReplies[Math.floor(Math.random() * fanReplies.length)]
  });

  renderDrawPage(app);
}
function startPostdrawFromLottery(app: any) {
  if (DRAW_CTX.timer) { clearInterval(DRAW_CTX.timer); DRAW_CTX.timer = null; }
  DRAW_CTX.auto = false;
  DRAW_CTX.stage = 'postdraw';
  DRAW_CTX.postdrawStep = 0;
  DRAW_CTX.postdrawAuto = true;
  loadDrawAiScript('postdraw', DRAW_CTX.tourn, false);
  renderDrawPage(app);
}
function renderDrawPostStudio(app: any) {
  const isRpl = DRAW_CTX.tourn === 'cup_rpl';
  const isRegions = DRAW_CTX.tourn === 'cup_regions';
  const isMedia = DRAW_CTX.tourn === 'media_cup';

  const dialogues = getPostdrawDialogues(DRAW_CTX.tourn);
  const curIdx = Math.min(DRAW_CTX.postdrawStep, dialogues.length - 1);
  const curItem = dialogues[curIdx] || dialogues[0];

  const tournTitle = isRpl
    ? '🏆 FONBET КУБОК РОССИИ · ПУТЬ РПЛ'
    : isRegions
    ? '⚡ FONBET КУБОК РОССИИ · ПУТЬ РЕГИОНОВ'
    : '👑 WINLINE КУБОК МЕДИАЛИГИ (MFL)';

  const hostsList = [
    { name: 'Роман Нагучев', role: 'Ведущий прямого эфира ТВ', avatar: '🎙️' },
    { name: isMedia ? 'Герман El Classico' : 'Андрей Тихонов', role: isMedia ? 'Президент ФК Амкал' : 'Легенда Спартака и сборной', avatar: isMedia ? '👑' : '⭐' },
    { name: isMedia ? 'Андрей Тихонов' : 'Герман El Classico', role: isMedia ? 'Легенда футбола' : 'Президент ФК Амкал', avatar: isMedia ? '⭐' : '👑' }
  ];

  app.innerHTML = `
  <div class="draw-warmup-wrap" id="draw_wrap">
    <div class="draw-warmup-topbar">
      <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap">
        <div class="draw-live-badge"><span class="draw-live-dot"></span>LIVE ИТОГИ</div>
        <div>
          <div class="draw-event-title">${tournTitle} · ОБСУЖДЕНИЕ ИТОГОВ В СТУДИИ</div>
          <div class="draw-viewers-count" id="draw_viewers">
            <span class="draw-live-dot" style="background:#22c55e;box-shadow:0 0 8px #22c55e"></span>
            👁️ <b class="draw-viewers-num">${DRAW_CTX.viewers || 1}</b> <span class="draw-viewers-word">${formatDrawViewersWord(DRAW_CTX.viewers || 1)}</span> онлайн ·
            <span style="color:#38bdf8;font-weight:700;font-size:11px;margin-left:6px">🔥 Пик: <span class="draw-viewers-peak-val">${DRAW_CTX.peakViewers || DRAW_CTX.viewers || 1}</span></span>
          </div>
        </div>
      </div>

      <div class="draw-top-controls">
        <button class="draw-sound-toggle ${DRAW_CTX.sound ? 'active' : ''}" id="btn_toggle_sound">
          ${DRAW_CTX.sound ? '🔔 Звук ВКЛ' : '🔕 Звук ВЫКЛ'}
        </button>
        <button class="draw-sound-toggle ${DRAW_CTX.voice ? 'active' : ''}" id="btn_toggle_voice">
          ${DRAW_CTX.voice ? '🗣️ Голос ВКЛ' : '🔇 Голос ВЫКЛ'}
        </button>
        ${(__cliCtx.S.me?.role === 'admin' || DRAW_CTX.data?.isAdmin) ? `
          <button class="draw-speed-btn" id="btn_admin_stop_draw" style="background:#ef4444;border-color:#f87171;color:#fff;font-weight:700">
            ⏹ Завершить трансляцию
          </button>
        ` : ''}
      </div>
    </div>

    <div class="draw-warmup-grid">
      <div class="draw-warmup-main">
        <div class="draw-warmup-hosts-row">
          ${hostsList.map((h: any) => {
            const isSpeaking = curItem.speaker.includes(h.name.split(' ')[0]);
            return `
            <div class="draw-warmup-host-card ${isSpeaking ? 'speaking' : ''}">
              ${isSpeaking ? '<span class="draw-warmup-host-badge">🔴 В ЭФИРЕ</span>' : ''}
              <div class="draw-host-avatar" style="font-size:20px;width:42px;height:42px">${h.avatar}</div>
              <div class="draw-host-info">
                <div class="draw-host-name" style="font-size:13px">${__cliCtx.e(h.name)}</div>
                <div class="draw-host-role">${__cliCtx.e(h.role)}</div>
              </div>
            </div>`;
          }).join('')}
        </div>

        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:10px;padding:8px 12px;border-radius:10px;background:rgba(56,189,248,0.08);border:1px solid rgba(56,189,248,0.25)">
          <div style="font-size:12px;color:#cbd5e1">
            ${DRAW_CTX.postdrawLoading?.[DRAW_CTX.tourn]
              ? '<span style="color:#facc15;font-weight:700">⏳ Gemini AI разбирает итоговые группы и готовит 15 реплик обсуждения…</span>'
              : `<span style="color:#38bdf8;font-weight:700">🤖 ${DRAW_CTX.postdrawAiMeta?.[DRAW_CTX.tourn]?.aiGenerated === false ? 'Студийный разбор итогов' : 'Gemini AI разбор итогов'}: ${dialogues.length} реплик · пауза 7 сек</span>`
            }
          </div>
          <button class="draw-btn-secondary" id="btn_regen_postdraw" style="padding:4px 10px;font-size:11px" ${DRAW_CTX.postdrawLoading?.[DRAW_CTX.tourn] ? 'disabled' : ''}>
            ✨ Сгенерировать итоги заново (ИИ)
          </button>
        </div>

        <div class="draw-warmup-speech-hero">
          <div class="draw-warmup-topic-tag">
            <span>📊 РАЗБОР ИТОГОВ: ${__cliCtx.e(curItem.topic)}</span>
          </div>
          <div style="display:flex;align-items:center;gap:10px;margin-bottom:10px">
            <span style="font-size:22px">${curItem.avatar}</span>
            <div>
              <span style="font-weight:800;color:#f0c419;font-size:15px">${__cliCtx.e(curItem.speaker)}</span>
              <span style="color:#94a3b8;font-size:12px;margin-left:6px">(${__cliCtx.e(curItem.role)})</span>
            </div>
          </div>
          <div class="draw-warmup-speech-text" id="postdraw_speech_text">
            «${__cliCtx.e(curItem.text)}»
          </div>
        </div>

        <div>
          <div style="font-family:Unbounded,sans-serif;font-size:11px;font-weight:800;color:#94a3b8;margin-bottom:8px;text-transform:uppercase;display:flex;align-items:center;justify-content:space-between">
            <span>Обсуждение итогов (Реплика ${curIdx + 1} из ${dialogues.length} · 7 сек)</span>
            <span style="color:${DRAW_CTX.postdrawAuto ? '#4ade80' : '#94a3b8'}">${DRAW_CTX.postdrawAuto ? '● АВТО-ЭФИР (7с)' : '⏸ ПАУЗА'}</span>
          </div>
          <div class="draw-warmup-feed" id="postdraw_feed">
            ${dialogues.slice(0, curIdx + 1).map((dItem: any, idx: any) => `
              <div class="draw-warmup-feed-item ${idx === curIdx ? 'active' : ''}">
                <span style="font-size:16px">${dItem.avatar}</span>
                <div style="flex:1">
                  <div style="font-weight:700;color:#f0c419;margin-bottom:2px">
                    ${__cliCtx.e(dItem.speaker)} <span style="font-weight:400;color:#94a3b8;font-size:11px">· ${__cliCtx.e(dItem.topic)}</span>
                  </div>
                  <div style="color:#e2e8f0;line-height:1.4">«${__cliCtx.e(dItem.text)}»</div>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      </div>

      <div class="draw-chat-panel">
        <div>
          <div class="draw-chat-header">
            <span>💬 ЧАТ ТРАНСЛЯЦИИ</span>
            <span style="font-size:10px;color:#4ade80">● В СЕТИ (<span class="draw-viewers-num">${DRAW_CTX.viewers || 1}</span>)</span>
          </div>
          <div class="draw-chat-messages" id="draw_chat_msgs">
            ${DRAW_CTX.chat.slice(-10).map((m: any) => `
              <div class="draw-chat-msg ${m.isAi ? 'draw-ai-chat-msg' : ''}">
                <span class="draw-chat-author" style="${m.isAi ? 'color:#f0c419;font-weight:800' : ''}">${__cliCtx.e(m.author)}:</span>
                <span>${__cliCtx.e(m.text)}</span>
              </div>
            `).join('')}
          </div>
        </div>

        <div style="position:relative">
          <div style="font-size:11px;color:#94a3b8;font-weight:600;margin-bottom:4px">Быстрая реакция в студию:</div>
          <div class="draw-chat-emojis">
            <button class="draw-chat-emoji-btn" data-emo="🔥">🔥</button>
            <button class="draw-chat-emoji-btn" data-emo="⚽">⚽</button>
            <button class="draw-chat-emoji-btn" data-emo="👏">👏</button>
            <button class="draw-chat-emoji-btn" data-emo="🏆">🏆</button>
            <button class="draw-chat-emoji-btn" data-emo="😱">😱</button>
          </div>
        </div>

        <div class="draw-ai-ask-card">
          <div style="font-family:Unbounded,sans-serif;font-size:10.5px;font-weight:800;color:#f0c419;margin-bottom:6px;display:flex;align-items:center;justify-content:space-between">
            <span>🎙️ ВОПРОС ПО ИТОГАМ (ИИ)</span>
            <span style="font-size:9.5px;color:#4ade80;background:rgba(74,222,128,0.15);padding:1px 6px;border-radius:8px">Gemini AI</span>
          </div>
          <div style="display:flex;gap:4px;margin-bottom:6px;flex-wrap:wrap">
            <button class="draw-ai-speaker-btn active" data-spk="Роман Нагучев" style="font-size:10px;padding:2px 7px;border-radius:4px;border:1px solid #1b5c3f;background:#1b5c3f;color:#fff;cursor:pointer">🎙️ Нагучев</button>
            <button class="draw-ai-speaker-btn" data-spk="Андрей Тихонов" style="font-size:10px;padding:2px 7px;border-radius:4px;border:1px solid rgba(255,255,255,0.15);background:transparent;color:#cbd5e1;cursor:pointer">⭐ Тихонов</button>
            <button class="draw-ai-speaker-btn" data-spk="Герман El Classico" style="font-size:10px;padding:2px 7px;border-radius:4px;border:1px solid rgba(255,255,255,0.15);background:transparent;color:#cbd5e1;cursor:pointer">👑 Герман</button>
          </div>
          <div style="display:flex;gap:6px">
            <input type="text" id="draw_ai_question_input" class="input" style="flex:1;padding:6px 8px;font-size:12px;background:rgba(0,0,0,0.4);border-color:rgba(255,255,255,0.15);color:#fff" placeholder="Спросить про итоги групп..." />
            <button id="btn_send_draw_ai_question" class="btn primary sm" style="padding:6px 10px;font-size:11px;font-weight:700">Отправить</button>
          </div>
        </div>
      </div>
    </div>

    <div class="draw-controls-bar">
      <button class="draw-btn-step" id="btn_next_postdraw" ${curIdx >= dialogues.length - 1 ? 'disabled' : ''}>
        🎙️ Следующая реплика (${curIdx + 1}/${dialogues.length})
      </button>

      <button class="draw-btn-auto" id="btn_toggle_postdraw_auto">
        ${DRAW_CTX.postdrawAuto ? '⏸ Приостановить (7 сек)' : '▶ Авто-обсуждение (7 сек)'}
      </button>

      <button class="draw-btn-secondary" id="btn_reset_postdraw">
        🔄 Сначала
      </button>

      <button class="draw-btn-secondary" id="btn_back_to_bowl">
        🎱 К лототрону и шарам
      </button>

      ${(__cliCtx.S.me?.role === 'admin' || DRAW_CTX.data?.isAdmin) ? `
        <button class="draw-btn-apply" id="btn_apply_draw_post" ${DRAW_CTX.step < 4 ? 'disabled' : ''}>
          💾 Утвердить и применить к турниру
        </button>
      ` : ''}
    </div>
  </div>

  <!-- Итоговые группы или пары прямо под студией -->
  ${isRpl ? renderRplGroupsView() : isRegions ? renderRegionsPairsView() : renderMediaCupView()}
  `;

  attachPostdrawEvents(app);
  if (DRAW_CTX.postdrawAuto && !DRAW_CTX.postdrawTimer && !DRAW_CTX.postdrawLoading?.[DRAW_CTX.tourn]) {
    startPostdrawAuto(app);
  }
}
function attachPostdrawEvents(app: any, dialogues?: any) {
  const btnSoundP = __cliCtx.$('#btn_toggle_sound');
  if (btnSoundP) btnSoundP.onclick = () => { DRAW_CTX.sound = !DRAW_CTX.sound; renderDrawPage(app); };
  const btnVoiceP = __cliCtx.$('#btn_toggle_voice');
  if (btnVoiceP) btnVoiceP.onclick = () => { DRAW_CTX.voice = !DRAW_CTX.voice; renderDrawPage(app); };

  const btnStop = __cliCtx.$('#btn_admin_stop_draw');
  if (btnStop) {
    btnStop.onclick = async () => {
      if (!confirm('Завершить прямую трансляцию жеребьёвки?')) return;
      await stopBroadcastByAdmin(app);
    };
  }

  const btnNext = __cliCtx.$('#btn_next_postdraw');
  if (btnNext) btnNext.onclick = () => advancePostdrawStep(app, false);

  const btnAuto = __cliCtx.$('#btn_toggle_postdraw_auto');
  if (btnAuto) {
    btnAuto.onclick = () => {
      DRAW_CTX.postdrawAuto = !DRAW_CTX.postdrawAuto;
      if (DRAW_CTX.postdrawAuto) startPostdrawAuto(app);
      else if (DRAW_CTX.postdrawTimer) { clearInterval(DRAW_CTX.postdrawTimer); DRAW_CTX.postdrawTimer = null; }
      renderDrawPostStudio(app);
    };
  }

  const btnReset = __cliCtx.$('#btn_reset_postdraw');
  if (btnReset) {
    btnReset.onclick = () => {
      DRAW_CTX.postdrawStep = 0;
      if (DRAW_CTX.postdrawTimer) { clearInterval(DRAW_CTX.postdrawTimer); DRAW_CTX.postdrawTimer = null; }
      DRAW_CTX.postdrawAuto = false;
      renderDrawPostStudio(app);
    };
  }

  const btnRegen = __cliCtx.$('#btn_regen_postdraw');
  if (btnRegen) {
    btnRegen.onclick = () => {
      if (DRAW_CTX.postdrawTimer) { clearInterval(DRAW_CTX.postdrawTimer); DRAW_CTX.postdrawTimer = null; }
      DRAW_CTX.postdrawStep = 0;
      DRAW_CTX.postdrawAuto = true;
      loadDrawAiScript('postdraw', DRAW_CTX.tourn, true);
    };
  }

  const btnBack = __cliCtx.$('#btn_back_to_bowl');
  if (btnBack) {
    btnBack.onclick = () => {
      if (DRAW_CTX.postdrawTimer) { clearInterval(DRAW_CTX.postdrawTimer); DRAW_CTX.postdrawTimer = null; }
      DRAW_CTX.postdrawAuto = false;
      DRAW_CTX.stage = 'draw';
      renderDrawLotteryStage(app);
    };
  }

  const btnApplyPost = __cliCtx.$('#btn_apply_draw_post');
  if (btnApplyPost) {
    btnApplyPost.onclick = async () => { await applyDrawResults(app); };
  }

  app.querySelectorAll('[data-emo]').forEach((btn: any) => {
    btn.onclick = () => {
      const emo = btn.dataset.emo;
      spawnFloatingEmoji(emo, __cliCtx.$('#draw_wrap'));
      DRAW_CTX.chat.push({ author: __cliCtx.S.me?.teamName || 'Вы (Зритель)', text: emo.repeat(3) + ' Мощные итоги!' });
      renderChatMessages();
    };
  });

  attachAiChatEvents(app);

  const pf = __cliCtx.$('#postdraw_feed');
  if (pf) pf.scrollTop = pf.scrollHeight;
}
function advancePostdrawStep(app: any, isAuto: any) {
  const dialogues = getPostdrawDialogues(DRAW_CTX.tourn);
  if (DRAW_CTX.postdrawStep >= dialogues.length - 1) {
    if (isAuto) {
      if (DRAW_CTX.postdrawTimer) { clearInterval(DRAW_CTX.postdrawTimer); DRAW_CTX.postdrawTimer = null; }
      DRAW_CTX.postdrawAuto = false;
      playFanfareSound();
      __cliCtx.toast('🎙️ Обсуждение итогов жеребьёвки завершено!');
      renderDrawPostStudio(app);
    }
    return;
  }
  DRAW_CTX.postdrawStep++;
  const curItem = dialogues[DRAW_CTX.postdrawStep];
  if (curItem) speakCommentator(curItem.text);
  renderDrawPostStudio(app);
}
function startPostdrawAuto(app: any, dialogues?: any) {
  if (DRAW_CTX.postdrawTimer) clearInterval(DRAW_CTX.postdrawTimer);
  DRAW_CTX.postdrawTimer = setInterval(() => {
    const liveList = getPostdrawDialogues(DRAW_CTX.tourn);
    if (!location.hash.startsWith('#/draw') || DRAW_CTX.stage !== 'postdraw') {
      clearInterval(DRAW_CTX.postdrawTimer);
      DRAW_CTX.postdrawTimer = null;
      return;
    }
    if (DRAW_CTX.postdrawStep >= liveList.length - 1) {
      clearInterval(DRAW_CTX.postdrawTimer);
      DRAW_CTX.postdrawTimer = null;
      DRAW_CTX.postdrawAuto = false;
      playFanfareSound();
      __cliCtx.toast('🎙️ Студийное обсуждение итогов жеребьёвки завершено!');
      renderDrawPostStudio(app);
      return;
    }
    advancePostdrawStep(app, true);
  }, DRAW_CTX.INTERVAL_MS || 7000);
}
async function applyDrawResults(app: any) {
  if (!confirm('Вы уверены, что хотите утвердить эти результаты жеребьёвки и обновить официальное расписание турнира?')) {
    return;
  }

  try {
    if (DRAW_CTX.tourn === 'cup_rpl') {
      const groupsPayload: any = {};
      ['A', 'B', 'C', 'D'].forEach((gid: any) => {
        groupsPayload[gid] = (DRAW_CTX.groups[gid] || []).map((t: any) => t.id);
      });
      const res = await __cliCtx.api('/admin/draw/apply-cup-rpl', { groups: groupsPayload });
      playFanfareSound();
      triggerConfetti(__cliCtx.$('#draw_wrap'));
      __cliCtx.modal(`
        <div style="text-align:center;padding:16px 8px">
          <div style="font-size:48px;margin-bottom:8px">🏆</div>
          <h2 style="font-family:Unbounded,sans-serif;font-size:18px;margin:0 0 10px">Жеребьёвка Пути РПЛ утверждена!</h2>
          <p style="font-size:14px;color:#334155;line-height:1.5;margin-bottom:18px">
            Сформированы все 4 группы. В календарь внесено <b>${res.count || 48} матчей</b> группового этапа с судейскими бригадами и стадионами.
          </p>
          <div class="row" style="justify-content:center;gap:10px">
            <a href="#/fixtures/cup" class="btn" style="background:#1b5c3f;color:#fff;font-weight:700">📅 Открыть матчи Кубка России</a>
            <button class="btn alt" onclick="document.querySelector('#modal').remove()">Закрыть</button>
          </div>
        </div>
      `);
    } else if (DRAW_CTX.tourn === 'cup_regions') {
      const pairsPayload = (DRAW_CTX.regionsPairs || []).map((p: any) => [p[0]?.id, p[1]?.id]);
      const res = await __cliCtx.api('/admin/draw/apply-cup-regions', { pairs: pairsPayload });
      playFanfareSound();
      triggerConfetti(__cliCtx.$('#draw_wrap'));
      __cliCtx.modal(`
        <div style="text-align:center;padding:16px 8px">
          <div style="font-size:48px;margin-bottom:8px">⚡</div>
          <h2 style="font-family:Unbounded,sans-serif;font-size:18px;margin:0 0 10px">1-й раунд Пути регионов утвержден!</h2>
          <p style="font-size:14px;color:#334155;line-height:1.5;margin-bottom:18px">
            Медиакоманды узнали своих соперников из Второй лиги. Все матчи добавлены в официальную сетку Кубка.
          </p>
          <div class="row" style="justify-content:center;gap:10px">
            <a href="#/fixtures/cup" class="btn" style="background:#1b5c3f;color:#fff;font-weight:700">📅 Открыть сетку Кубка</a>
            <button class="btn alt" onclick="document.querySelector('#modal').remove()">Закрыть</button>
          </div>
        </div>
      `);
    } else if (DRAW_CTX.tourn === 'media_cup') {
      const groupsPayload: any = {};
      ['A', 'B', 'C'].forEach((gid: any) => {
        groupsPayload[gid] = (DRAW_CTX.mediaGroups[gid] || []).map((t: any) => t.id);
      });
      const res = await __cliCtx.api('/admin/draw/apply-media-cup', {
        name: 'Winline Кубок Медиалиги',
        mode: 'groups',
        groups: groupsPayload
      });
      playFanfareSound();
      triggerConfetti(__cliCtx.$('#draw_wrap'));
      __cliCtx.modal(`
        <div style="text-align:center;padding:16px 8px">
          <div style="font-size:48px;margin-bottom:8px">👑</div>
          <h2 style="font-family:Unbounded,sans-serif;font-size:18px;margin:0 0 10px">Кубок Медиалиги сформирован!</h2>
          <p style="font-size:14px;color:#334155;line-height:1.5;margin-bottom:18px">
            Турнир успешно внесён в систему! Матчи медиакоманд назначены на лучших стадионах Москвы.
          </p>
          <div class="row" style="justify-content:center;gap:10px">
            <a href="#/fixtures/media_cup" class="btn" style="background:#f0c419;color:#0d2f21;font-weight:800">📅 Расписание Кубка Медиалиги</a>
            <button class="btn alt" onclick="document.querySelector('#modal').remove()">Закрыть</button>
          </div>
        </div>
      `);
    }
  } catch (err: any) {
    __cliCtx.toast('Ошибка сохранения: ' + err.message);
  }
}
}
