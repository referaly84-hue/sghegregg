// Leaders & statistics page (pgLeaders)
// Extracted from src/app_client.js and migrated to TypeScript.
export function registerClientLeaders(__cliCtx: any) {
  Object.defineProperties(__cliCtx, {
    pgLeaders: { enumerable: true, configurable: true, get: () => pgLeaders }
  });

async function pgLeaders(app: any, reqTab?: any, reqComp?: any) {
  const rSeq = __cliCtx.ROUTE_SEQ;
  if (reqTab && ['ind', 'analytics', 'var_esk', 'attendance', 'records', 'round', 'month', 'season', 'fairplay', 'peoples'].includes(reqTab)) {
    __cliCtx.LD.tab = reqTab;
  } else if (reqTab && !reqComp && String(reqTab).startsWith('tournament_')) {
    reqComp = reqTab;
  }
  if (__cliCtx.LD.tab === 'directors') __cliCtx.LD.tab = 'ind';
  if (reqComp) {
    const nextComp = decodeURIComponent(String(reqComp));
    if (nextComp && nextComp !== __cliCtx.LD.comp) {
      __cliCtx.LD.comp = nextComp;
      __cliCtx.LD.round = '';
      __cliCtx.LD.month = '';
      __cliCtx.LD.teamRound = 'all';
      __cliCtx.LD.fpAll = false;
      __cliCtx.LD.peoplesAll = false;
    }
  }
  const currentCompObj = (__cliCtx.S.st?.comps || []).find((c: any) => c.id === __cliCtx.LD.comp);
  const logoUrl = __cliCtx.compLogo(__cliCtx.LD.comp);

  let tabContent = '';
  let stadiumActMod: any = null;
  let advStatsMod: any = null;

  try {
  if (__cliCtx.LD.tab === 'ind') {
    const [d, advMetricData] = await Promise.all([
      __cliCtx.api('/leaders?comp=' + __cliCtx.LD.comp),
      (__cliCtx.LD.metric === 'duos' || __cliCtx.LD.metric === 'jokers')
        ? __cliCtx.api('/stats/analytics?comp=' + encodeURIComponent(__cliCtx.LD.comp) + '&scope=comp')
        : Promise.resolve(null)
    ]);
    if (__cliCtx.LD.metric === 'km' || __cliCtx.LD.metric === 'maxSpeed') __cliCtx.LD.metric = 'g';
    const PM = [
      ['g', 'Голы'], ['a', 'Передачи'], ['ga', 'Гол+пас'], ['duos', '🤝 Лучшие дуэты'], ['jokers', '🃏 Джокеры'],
      ['generations', '⏳ Поколения (≤21 / 33+)'], ['xg', 'xG'],
      ['sh', 'Удары'], ['tk', 'Отборы'], ['sv', 'Сейвы'],
      ['savePct', 'Save % (ВР)'], ['bestCleanStreakMin', 'Сухая серия (мин)'], ['cs', 'Сухие матчи'],
      ['tor', 'Сборная тура'], ['ff', 'Фолы (совершил)'], ['fa', 'Фолы (на нём)'], ['yc', 'Жёлтые'], ['rc', 'Красные']
    ];
    const PER90_ELIGIBLE = ['g', 'a', 'ga', 'xg', 'sh', 'tk', 'sv', 'ff', 'fa', 'yc', 'rc'];
    if (__cliCtx.LD.metric.endsWith('90') && PER90_ELIGIBLE.includes(__cliCtx.LD.metric.slice(0, -2))) {
      __cliCtx.LD.metric = __cliCtx.LD.metric.slice(0, -2);
      __cliCtx.LD.per90 = true;
    }
    const TC = [['m', 'И'], ['g', 'Г'], ['ga', 'ПР'], ['xg', 'xG'], ['xga', 'xGA'], ['xPts', 'xPTS'], ['co', 'Угл'], ['penF', 'Пен+'], ['penA', 'Пен−'], ['refF', 'Суд+'], ['refA', 'Суд−'], ['fo', 'Фолы'], ['foA', 'Фолы пр.'], ['yc', 'ЖК'], ['rc', 'КК'], ['tk', 'Отб'], ['sv', 'Сейвы'], ['cs', 'Сухие'], ['avgAge', 'Ср. возр.'], ['legionSharePct', 'Лег. %']];
    const playersList = d?.players || [];
    const teamsList = d?.teams || [];
    const teamAgeReport = d?.teamAgeReport || { rounds: [], teams: [] };
    const p90 = (v: any, m: any) => (m > 0 ? +((v / m) * 90).toFixed(2) : 0);
    if (__cliCtx.LD.ageGroup === 'legion') __cliCtx.LD.ageGroup = 'all';
    const matchesAgeGroup = (ageVal: any, grp: any = __cliCtx.LD.ageGroup) => {
      if (!grp || grp === 'all') return true;
      const a = Number(ageVal);
      if (!Number.isFinite(a) || a <= 0) return false;
      if (grp === 'u21') return a <= 21;
      if (grp === 'vet33') return a >= 33;
      return true;
    };
    const ageBadgeHtml = (ageVal: any) => {
      const a = Number(ageVal);
      if (!Number.isFinite(a) || a <= 0) return '<span class="muted">—</span>';
      if (a <= 21) return `<span class="tag sm" style="background:#ecfdf5;color:#047857;border-color:#a7f3d0">${a} л.</span>`;
      if (a >= 33) return `<span class="tag sm" style="background:#fef3c7;color:#92400e;border-color:#fde68a">${a} л.</span>`;
      return `<span class="muted">${a} л.</span>`;
    };
    const pc = [...playersList.reduce((m: any, x: any) => {
      if (!m.has(x.pid)) {
        m.set(x.pid, { ...x });
      } else {
        const o = m.get(x.pid);
        for (const k of ['min', 'g', 'a', 'yc', 'rc', 'tk', 'sv', 'sh', 'xg', 'ff', 'fa', 'cs', 'conceded', 'm']) o[k] = (o[k] || 0) + (x[k] || 0);
        o.tor = Math.max(o.tor || 0, x.tor || 0);
        o.bestCleanStreakMin = Math.max(o.bestCleanStreakMin || 0, x.bestCleanStreakMin || 0);
        if (o.age == null && x.age != null) o.age = x.age;
        if (o.isLegionnaire == null && x.isLegionnaire != null) o.isLegionnaire = x.isLegionnaire;
      }
      return m;
    }, new Map()).values()].map((x: any) => {
      const mins = Number(x.min || 0);
      const ga = (x.g || 0) + (x.a || 0);
      const shotsFaced = (x.sv || 0) + (x.conceded || 0);
      const ageNum = x.age != null && Number(x.age) > 0 ? Number(x.age) : null;
      return {
        ...x,
        age: ageNum,
        ga,
        g90: p90(x.g || 0, mins),
        a90: p90(x.a || 0, mins),
        ga90: p90(ga, mins),
        xg90: p90(x.xg || 0, mins),
        sh90: p90(x.sh || 0, mins),
        tk90: p90(x.tk || 0, mins),
        sv90: p90(x.sv || 0, mins),
        ff90: p90(x.ff || 0, mins),
        fa90: p90(x.fa || 0, mins),
        yc90: p90(x.yc || 0, mins),
        rc90: p90(x.rc || 0, mins),
        savePct: shotsFaced > 0 ? +(((x.sv || 0) / shotsFaced) * 100).toFixed(1) : null
      };
    });

    const u21Pool = pc.filter((x: any) => matchesAgeGroup(x.age, 'u21'));
    const primePool = pc.filter((x: any) => x.age != null && x.age >= 22 && x.age <= 32);
    const vet33Pool = pc.filter((x: any) => matchesAgeGroup(x.age, 'vet33'));
    const matchesPlayerFilter = (x: any, grp: any = __cliCtx.LD.ageGroup) => matchesAgeGroup(x?.age, grp);
    const ageFilterHtml = `
      <span class="small muted" style="margin-left:8px">Категория:</span>
      <button type="button" class="btn sm ${__cliCtx.LD.ageGroup === 'all' ? '' : 'alt'}" data-age-group="all">Все игроки</button>
      <button type="button" class="btn sm ${__cliCtx.LD.ageGroup === 'u21' ? '' : 'alt'}" data-age-group="u21">🌱 Молодые ≤21 (${u21Pool.length})</button>
      <button type="button" class="btn sm ${__cliCtx.LD.ageGroup === 'vet33' ? '' : 'alt'}" data-age-group="vet33">🎖️ Старшее поколение 33+ (${vet33Pool.length})</button>`;

    const supportsPer90 = PER90_ELIGIBLE.includes(__cliCtx.LD.metric);
    const per90Active = !!__cliCtx.LD.per90 && supportsPer90;
    const activeField = per90Active ? (__cliCtx.LD.metric + '90') : __cliCtx.LD.metric;
    const showMinFilter = per90Active || __cliCtx.LD.metric === 'savePct' || __cliCtx.LD.metric === 'generations';
    const minReq = showMinFilter ? Number(__cliCtx.LD.minMins || 0) : 0;
    const currentMetricObj = PM.find((x: any) => x[0] === __cliCtx.LD.metric);
    const baseMetricLabel = currentMetricObj ? currentMetricObj[1] : __cliCtx.LD.metric;
    const metricLabel = per90Active ? `${baseMetricLabel} / 90` : baseMetricLabel;
    const sortedPlayers = pc.filter((x: any) => {
      if (!matchesPlayerFilter(x, __cliCtx.LD.ageGroup)) return false;
      if (minReq > 0 && (x.min || 0) < minReq) return false;
      if (__cliCtx.LD.metric === 'sv') return (!x.pos || x.pos === 'ВР') && (x.sv || 0) > 0;
      if (__cliCtx.LD.metric === 'cs') return (!x.pos || x.pos === 'ВР') && (x.cs || 0) > 0;
      if (__cliCtx.LD.metric === 'savePct') return x.pos === 'ВР' && x.savePct != null && ((x.sv || 0) + (x.conceded || 0)) > 0;
      if (__cliCtx.LD.metric === 'bestCleanStreakMin') return x.pos === 'ВР' && (x.bestCleanStreakMin || 0) > 0;
      return (x[activeField] || 0) > 0;
    }).sort((a: any, b: any) => (b[activeField] || 0) - (a[activeField] || 0) || b.min - a.min);
    const fmtLeaderVal = (x: any) => {
      if (per90Active || __cliCtx.LD.metric === 'xg') return (+(x[activeField] || 0)).toFixed(2);
      if (__cliCtx.LD.metric === 'savePct') return x.savePct != null ? `${Number(x.savePct).toFixed(1)}%` : '—';
      if (__cliCtx.LD.metric === 'bestCleanStreakMin') return `${x.bestCleanStreakMin || 0}'`;
      return x[activeField];
    };
    const ageLabelNote = __cliCtx.LD.ageGroup === 'u21'
      ? ' в категории «Молодые (до 21 года)»'
      : __cliCtx.LD.ageGroup === 'vet33'
        ? ' в категории «Старшее поколение (33+ лет)»'
        : '';
    const emptyMetricMsg = minReq > 0
      ? `Нет игроков${ageLabelNote} с показателем > 0 и не менее ${minReq} сыгранных минут.`
      : `Пока нет игроков${ageLabelNote} с показателем больше нуля в сыгранных матчах.`;

    const isDuosView = __cliCtx.LD.metric === 'duos';
    const isJokersView = __cliCtx.LD.metric === 'jokers';
    const isGenerationsView = __cliCtx.LD.metric === 'generations';
    const rawDuosList = Array.isArray(advMetricData?.duos) ? advMetricData.duos : [];
    const duosList = rawDuosList.filter((x: any) => __cliCtx.LD.ageGroup === 'all' || (matchesAgeGroup(x.primaryAge, __cliCtx.LD.ageGroup) && matchesAgeGroup(x.secondaryAge, __cliCtx.LD.ageGroup)));
    const rawJokersList = Array.isArray(advMetricData?.jokers) ? advMetricData.jokers : [];
    const jokersList = [...rawJokersList]
      .filter((j: any) => matchesPlayerFilter(j, __cliCtx.LD.ageGroup) && (!__cliCtx.LD.per90 || (j.subMin || 0) >= Number(__cliCtx.LD.minMins || 0)))
      .sort((a: any, b: any) => __cliCtx.LD.per90
        ? ((b.subGaPer90 || 0) - (a.subGaPer90 || 0) || (b.subGa || 0) - (a.subGa || 0) || (b.subMin || 0) - (a.subMin || 0))
        : ((b.subGa || 0) - (a.subGa || 0) || (b.subGoals || 0) - (a.subGoals || 0) || (b.subGaPer90 || 0) - (a.subGaPer90 || 0)));

    const renderGenerationsHtml = () => {
      const knownPlayers = pc.filter((x: any) => x.age != null && x.age > 0);
      const sumBucket = (arr: any) => arr.reduce((acc: any, x: any) => {
        acc.count += 1;
        acc.min += Number(x.min || 0);
        acc.g += Number(x.g || 0);
        acc.a += Number(x.a || 0);
        acc.ga += Number(x.ga || 0);
        acc.xg += Number(x.xg || 0);
        return acc;
      }, { count: 0, min: 0, g: 0, a: 0, ga: 0, xg: 0 });
      const totalKnownMin = knownPlayers.reduce((s: any, x: any) => s + Number(x.min || 0), 0);
      const bU21 = sumBucket(u21Pool);
      const bPrime = sumBucket(primePool);
      const bVet = sumBucket(vet33Pool);
      const pctMin = (m: any) => (totalKnownMin > 0 ? Math.round((m / totalKnownMin) * 100) : 0);

      const renderCohortCard = (title: any, sub: any, b: any, accent: any, bg: any) => `
        <div class="panel" style="margin-bottom:0;border-top:3px solid ${accent};background:${bg}">
          <div style="font-weight:800;font-size:15px;color:var(--ink)">${title}</div>
          <div class="small muted" style="margin-bottom:10px">${sub}</div>
          <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;font-variant-numeric:tabular-nums">
            <div><div class="small muted">Игроков</div><div style="font:800 18px Unbounded,sans-serif;color:var(--deep)">${b.count}</div></div>
            <div><div class="small muted">Минуты</div><div style="font:800 18px Unbounded,sans-serif;color:var(--deep)">${b.min.toLocaleString('ru-RU')}' <span class="small muted" style="font-weight:600">(${pctMin(b.min)}%)</span></div></div>
            <div><div class="small muted">Голы + пасы</div><div style="font:700 15px Onest,sans-serif;color:var(--ink)">${b.ga} <span class="small muted">(${b.g} г · ${b.a} п)</span></div></div>
            <div><div class="small muted">xG</div><div style="font:700 15px Onest,sans-serif;color:var(--ink)">${b.xg.toFixed(2)}</div></div>
          </div>
        </div>`;

      const sortCohort = (arr: any) => [...arr]
        .filter((x: any) => (minReq <= 0 || (x.min || 0) >= minReq))
        .sort((a: any, b: any) => __cliCtx.LD.per90
          ? ((b.ga90 || 0) - (a.ga90 || 0) || (b.ga || 0) - (a.ga || 0) || (b.min || 0) - (a.min || 0))
          : ((b.ga || 0) - (a.ga || 0) || (b.g || 0) - (a.g || 0) || (b.min || 0) - (a.min || 0)));

      const topU21 = sortCohort(u21Pool);
      const topVet = sortCohort(vet33Pool);

      const renderCohortTable = (title: any, list: any, emptyText: any) => `
        <div class="panel wrap" style="margin-bottom:0">
          <h3 style="margin:0 0 10px">${title}</h3>
          ${list.length ? `
          <table class="idx-table">
            <thead>
              <tr>
                <th>#</th>
                <th class="l">Игрок</th>
                <th>Возр.</th>
                <th class="l">Команда</th>
                <th>И</th>
                <th>Мин</th>
                <th>Г</th>
                <th>П</th>
                <th>${__cliCtx.LD.per90 ? 'Г+П / 90' : 'Г+П'}</th>
              </tr>
            </thead>
            <tbody>
              ${list.slice(0, 30).map((x: any, i: any) => `
                <tr>
                  <td class="pos">${i + 1}</td>
                  <td class="l">${x.pid && !String(x.pid).startsWith('match_') ? `<span style="cursor:pointer;font-weight:600" data-player-stats="${__cliCtx.e(x.pid)}">${__cliCtx.e(x.n)}</span>` : __cliCtx.e(x.n)}</td>
                  <td>${ageBadgeHtml(x.age)}</td>
                  <td class="l muted"><div class="t-cell">${x.teamLogo ? `<img class="t-logo" src="${__cliCtx.e(x.teamLogo)}" alt=""/>` : ''}<span>${__cliCtx.e(x.team)}</span></div></td>
                  <td>${x.m}</td>
                  <td class="muted">${x.min || 0}'</td>
                  <td>${x.g || 0}</td>
                  <td>${x.a || 0}</td>
                  <td><b>${__cliCtx.LD.per90 ? Number(x.ga90 || 0).toFixed(2) : (x.ga || 0)}</b></td>
                </tr>`).join('')}
            </tbody>
          </table>` : `<div class="empty">${emptyText}</div>`}
        </div>`;

      const clubMap = new Map();
      for (const x of knownPlayers) {
        const tid = String(x.t || '');
        if (!tid) continue;
        if (!clubMap.has(tid)) {
          clubMap.set(tid, {
            tid,
            team: x.team || tid,
            teamLogo: x.teamLogo || '',
            weightedAgeSum: 0,
            totalMin: 0,
            u21Pids: new Set(),
            u21Min: 0,
            u21Ga: 0,
            vetPids: new Set(),
            vetMin: 0,
            vetGa: 0
          });
        }
        const row = clubMap.get(tid);
        const mins = Number(x.min || 0);
        row.weightedAgeSum += x.age * mins;
        row.totalMin += mins;
        if (x.age <= 21) {
          row.u21Pids.add(x.pid);
          row.u21Min += mins;
          row.u21Ga += Number(x.ga || 0);
        } else if (x.age >= 33) {
          row.vetPids.add(x.pid);
          row.vetMin += mins;
          row.vetGa += Number(x.ga || 0);
        }
      }
      const clubRows = [...clubMap.values()]
        .filter((r: any) => r.totalMin > 0)
        .map((r: any) => ({
          ...r,
          avgAge: +(r.weightedAgeSum / r.totalMin).toFixed(1),
          u21Count: r.u21Pids.size,
          vetCount: r.vetPids.size
        }))
        .sort((a: any, b: any) => (b.u21Min + b.vetMin) - (a.u21Min + a.vetMin) || a.avgAge - b.avgAge);

      return `
        <div class="row" style="margin-bottom:12px;gap:6px;align-items:center;flex-wrap:wrap">
          <span class="small muted">Подсчёт:</span>
          <button type="button" class="btn sm ${!__cliCtx.LD.per90 ? '' : 'alt'}" data-per90="0">Обычная</button>
          <button type="button" class="btn sm ${__cliCtx.LD.per90 ? '' : 'alt'}" data-per90="1">⏱ На 90 минут</button>
          <span class="small muted" style="margin-left:8px">Порог минут:</span>
          ${[[0, 'Все'], [90, '≥ 90 мин'], [180, '≥ 180 мин'], [450, '≥ 450 мин']].map(([mv, lbl]: any) => `<button class="btn sm ${Number(__cliCtx.LD.minMins || 0) === mv ? '' : 'alt'}" data-min-mins="${mv}">${lbl}</button>`).join('')}
        </div>
        ${knownPlayers.length ? `
          <div class="grid g3" style="margin-bottom:14px">
            ${renderCohortCard('🌱 Молодые игроки (≤ 21 года)', 'Игроки до 21 года включительно (стандарт U-21)', bU21, '#059669', '#f0fdf4')}
            ${renderCohortCard('⚖️ Основной возраст (22–32 года)', 'Пиковые игроки основного состава', bPrime, '#64748b', 'var(--panel)')}
            ${renderCohortCard('🎖️ Старшее поколение (33+ лет)', 'Опытные ветераны от 33 лет и старше', bVet, '#d97706', '#fffbeb')}
          </div>
          <div class="grid g2" style="margin-bottom:14px">
            ${renderCohortTable('🌱 Топ молодых игроков (до 21 года)', topU21, minReq > 0 ? `Нет молодых игроков (≤ 21) с не менее ${minReq} мин.` : 'В сыгранных матчах этого турнира пока нет игроков до 21 года.')}
            ${renderCohortTable('🎖️ Топ старшего поколения (33+ лет)', topVet, minReq > 0 ? `Нет игроков 33+ с не менее ${minReq} мин.` : 'В сыгранных матчах этого турнира пока нет игроков от 33 лет.')}
          </div>
          ${clubRows.length ? `
          <div class="panel wrap">
            <h3 style="margin:0 0 10px">📊 Возрастной баланс клубов (по сыгранным минутам)</h3>
            <table class="idx-table">
              <thead>
                <tr>
                  <th class="l">Команда</th>
                  <th>Ср. возраст</th>
                  <th>Игр. ≤21</th>
                  <th>Мин ≤21</th>
                  <th>Г+П ≤21</th>
                  <th>Игр. 33+</th>
                  <th>Мин 33+</th>
                  <th>Г+П 33+</th>
                </tr>
              </thead>
              <tbody>
                ${clubRows.map((r: any) => `
                  <tr>
                    <td class="l"><div class="t-cell team-clickable" data-open-team-stats="${__cliCtx.e(r.tid)}">${r.teamLogo ? `<img class="t-logo" src="${__cliCtx.e(r.teamLogo)}" alt=""/>` : ''}<span>${__cliCtx.e(r.team)}</span></div></td>
                    <td><b>${r.avgAge} л.</b></td>
                    <td>${r.u21Count}</td>
                    <td>${r.u21Min}'</td>
                    <td><b>${r.u21Ga}</b></td>
                    <td>${r.vetCount}</td>
                    <td>${r.vetMin}'</td>
                    <td><b>${r.vetGa}</b></td>
                  </tr>`).join('')}
              </tbody>
            </table>
          </div>` : ''}
        ` : '<div class="panel"><div class="empty">Возрастная статистика появится, когда в матчах турнира сыграют игроки с указанной датой рождения или возрастом.</div></div>'}`;
    };

    const renderTeamAgeOrLegionHtml = (mode: any) => {
      const rounds = Array.isArray(teamAgeReport?.rounds) ? teamAgeReport.rounds : [];
      const rows = Array.isArray(teamAgeReport?.teams) ? teamAgeReport.teams : [];
      if (__cliCtx.LD.teamRound !== 'all' && !rounds.includes(__cliCtx.LD.teamRound)) __cliCtx.LD.teamRound = 'all';
      const isAllRounds = __cliCtx.LD.teamRound === 'all';
      const isAgeTab = mode === 'age';

      const sortByField = (arr: any, key: any, dir: any, getter: any) => [...arr].sort((a: any, b: any) => {
        const va = getter(a, key);
        const vb = getter(b, key);
        if (va == null && vb == null) return String(a.team || '').localeCompare(String(b.team || ''), 'ru');
        if (va == null) return 1;
        if (vb == null) return -1;
        const mul = dir === 'asc' ? 1 : -1;
        if (typeof va === 'string' || typeof vb === 'string') {
          const cmp = String(va).localeCompare(String(vb), 'ru');
          if (cmp !== 0) return cmp * mul;
        } else {
          const cmp = Number(va) - Number(vb);
          if (cmp !== 0) return cmp * mul;
        }
        return String(a.team || '').localeCompare(String(b.team || ''), 'ru');
      });

      const thTeamSort = (key: any, label: any, opts: any = {}) => {
        const active = __cliCtx.LD.teamAgeSort === key;
        const arrow = active ? ` ${__cliCtx.LD.teamAgeDir === 'asc' ? '▴' : '▾'}` : '';
        return `<th class="${opts.left ? 'l ' : ''}s" style="cursor:pointer" data-ta-sort="${key}" title="${__cliCtx.e(opts.title || 'Нажмите для сортировки')}">${label}${arrow}</th>`;
      };

      const renderTeamCell = (r: any) => `<div class="t-cell team-clickable" data-open-team-stats="${__cliCtx.e(r.tid)}" title="Посмотреть статистику команды и игроков">${r.teamLogo ? `<img class="t-logo" src="${__cliCtx.e(r.teamLogo)}" alt=""/>` : ''}<span>${__cliCtx.e(r.team)}</span></div>`;

      const roundFilterBar = `
        <div class="row" style="margin-bottom:12px;gap:6px;align-items:center;flex-wrap:wrap">
          <span class="small muted">Срез:</span>
          <button type="button" class="btn sm ${isAllRounds ? '' : 'alt'}" data-team-round="all">📊 В общем (в среднем)</button>
          ${rounds.map((r: any) => `<button type="button" class="btn sm ${__cliCtx.LD.teamRound === r ? '' : 'alt'}" data-team-round="${__cliCtx.e(r)}">${__cliCtx.e(r)}</button>`).join('')}
        </div>`;

      if (!rows.length) {
        return `${roundFilterBar}<div class="panel"><div class="empty">Статистика команд появится после первых сыгранных матчей.</div></div>`;
      }

      if (isAgeTab) {
        if (isAllRounds) {
          const ageCandidates = rows
            .map((r: any) => ({ ...r, effAge: r.avgAge ?? r.rosterAvgAge, effAgeIsRoster: r.avgAge == null && r.rosterAvgAge != null }))
            .filter((r: any) => r.effAge != null);
          const sortedByAgeAsc = [...ageCandidates].sort((a: any, b: any) => a.effAge - b.effAge);
          const youngestTeam = sortedByAgeAsc[0] || null;
          const oldestTeam = sortedByAgeAsc.length ? sortedByAgeAsc[sortedByAgeAsc.length - 1] : null;
          const leagueAvgAge = ageCandidates.length
            ? +(ageCandidates.reduce((s: any, r: any) => s + r.effAge, 0) / ageCandidates.length).toFixed(1)
            : null;
          const getOverallAgeVal = (r: any, k: any) => {
            if (k === 'youngestRoundAge') return r.youngestRound?.avgAge ?? null;
            if (k === 'oldestRoundAge') return r.oldestRound?.avgAge ?? null;
            return r[k] ?? null;
          };
          const sortedRows = sortByField(rows, __cliCtx.LD.teamAgeSort, __cliCtx.LD.teamAgeDir, getOverallAgeVal);
          const hasAnyRoundAge = rounds.length > 0 && rows.some((r: any) => Object.values(r.byRound || {}).some((x: any) => x.avgAge != null));

          return `
            ${roundFilterBar}
            <div class="grid g3" style="margin-bottom:14px">
              <div class="panel" style="margin-bottom:0;border-top:3px solid #059669;background:#f0fdf4">
                <div class="small muted">👶 Самая молодая команда</div>
                ${youngestTeam ? `
                  <div style="display:flex;align-items:center;gap:8px;margin-top:6px">
                    ${youngestTeam.teamLogo ? `<img class="t-logo" src="${__cliCtx.e(youngestTeam.teamLogo)}" alt=""/>` : ''}
                    <strong style="font-size:15px">${__cliCtx.e(youngestTeam.team)}</strong>
                  </div>
                  <div style="font:800 22px Unbounded,sans-serif;color:#065f46;margin-top:6px">${youngestTeam.effAge} л.</div>
                  <div class="small muted" style="margin-top:3px">${youngestTeam.effAgeIsRoster ? 'По текущей заявке' : 'В среднем на поле'}${youngestTeam.youngestRound ? ` · мин. тур: ${youngestTeam.youngestRound.avgAge} л.` : ''}</div>
                ` : '<div class="muted small" style="margin-top:8px">Нет данных о возрасте игроков</div>'}
              </div>
              <div class="panel" style="margin-bottom:0;border-top:3px solid #64748b;background:var(--panel)">
                <div class="small muted">⚖️ Средний возраст по лиге</div>
                ${leagueAvgAge != null ? `
                  <div style="font:800 24px Unbounded,sans-serif;color:var(--deep);margin-top:10px">${leagueAvgAge} л.</div>
                  <div class="small muted" style="margin-top:6px">По командам с известными данными (${ageCandidates.length} из ${rows.length})</div>
                ` : '<div class="muted small" style="margin-top:8px">Нет данных о возрасте игроков</div>'}
              </div>
              <div class="panel" style="margin-bottom:0;border-top:3px solid #d97706;background:#fffbeb">
                <div class="small muted">🎖️ Самая возрастная команда</div>
                ${oldestTeam ? `
                  <div style="display:flex;align-items:center;gap:8px;margin-top:6px">
                    ${oldestTeam.teamLogo ? `<img class="t-logo" src="${__cliCtx.e(oldestTeam.teamLogo)}" alt=""/>` : ''}
                    <strong style="font-size:15px">${__cliCtx.e(oldestTeam.team)}</strong>
                  </div>
                  <div style="font:800 22px Unbounded,sans-serif;color:#92400e;margin-top:6px">${oldestTeam.effAge} л.</div>
                  <div class="small muted" style="margin-top:3px">${oldestTeam.effAgeIsRoster ? 'По текущей заявке' : 'В среднем на поле'}${oldestTeam.oldestRound ? ` · пик: ${oldestTeam.oldestRound.avgAge} л. (${__cliCtx.e(oldestTeam.oldestRound.round)})` : ''}</div>
                ` : '<div class="muted small" style="margin-top:8px">Нет данных о возрасте игроков</div>'}
              </div>
            </div>

            <div class="scroll-hint"><span>👉 Прокручивайте таблицу вправо</span></div>
            <div class="panel wrap" style="margin-bottom:14px">
              <div class="row sp" style="margin-bottom:10px;gap:8px;flex-wrap:wrap">
                <h3 style="margin:0">⏳ Средний возраст команд (в среднем за турнир)</h3>
                <span class="small muted">Расчёт на поле взвешен по сыгранным минутам</span>
              </div>
              <table class="idx-table">
                <thead>
                  <tr>
                    <th>#</th>
                    ${thTeamSort('team', 'Команда', { left: true })}
                    ${thTeamSort('avgAge', 'Ср. возр. (матчи)', { title: 'Средний возраст игроков на поле с учётом сыгранных минут' })}
                    ${thTeamSort('avgStartAge', 'Ср. возр. (старт)', { title: 'Средний возраст стартового состава' })}
                    ${thTeamSort('rosterAvgAge', 'Ср. возр. (заявка)', { title: 'Средний возраст текущего состава клуба' })}
                    ${thTeamSort('youngestRoundAge', 'Самый мол. тур', { title: 'Самый низкий средний возраст состава среди туров' })}
                    ${thTeamSort('oldestRoundAge', 'Самый возр. тур', { title: 'Самый высокий средний возраст состава среди туров' })}
                    ${thTeamSort('matches', 'Матчи')}
                  </tr>
                </thead>
                <tbody>
                  ${sortedRows.map((r: any, idx: any) => `
                    <tr>
                      <td class="pos">${idx + 1}</td>
                      <td class="l">${renderTeamCell(r)}</td>
                      <td>${r.avgAge != null ? `<b>${r.avgAge} л.</b>` : '<span class="muted">—</span>'}</td>
                      <td class="muted">${r.avgStartAge != null ? `${r.avgStartAge} л.` : '—'}</td>
                      <td class="muted">${r.rosterAvgAge != null ? `${r.rosterAvgAge} л.` : '—'}</td>
                      <td class="small">${r.youngestRound ? `<b>${r.youngestRound.avgAge}</b> <span class="muted">(${__cliCtx.e(r.youngestRound.round)})</span>` : '<span class="muted">—</span>'}</td>
                      <td class="small">${r.oldestRound ? `<b>${r.oldestRound.avgAge}</b> <span class="muted">(${__cliCtx.e(r.oldestRound.round)})</span>` : '<span class="muted">—</span>'}</td>
                      <td>${r.matches || 0}</td>
                    </tr>`).join('')}
                </tbody>
              </table>
            </div>

            ${rounds.length ? `
            <div class="panel wrap">
              <div style="margin-bottom:10px">
                <h3 style="margin:0">🗓️ Средний возраст по турам и в среднем</h3>
                <span class="small muted">Средний возраст игроков команды на поле в каждом туре</span>
              </div>
              ${hasAnyRoundAge ? `
              <div class="scroll-hint"><span>👉 Прокручивайте матрицу туров вправо</span></div>
              <table class="idx-table">
                <thead>
                  <tr>
                    <th class="l">Команда</th>
                    ${rounds.map((rn: any) => `<th>${__cliCtx.e(rn)}</th>`).join('')}
                    <th>В среднем</th>
                  </tr>
                </thead>
                <tbody>
                  ${sortedRows.map((r: any) => `
                    <tr>
                      <td class="l">${renderTeamCell(r)}</td>
                      ${rounds.map((rn: any) => {
                        const rd = r.byRound?.[rn];
                        if (!rd || rd.avgAge == null) return '<td class="muted">—</td>';
                        return `<td title="${rd.avgStartAge != null ? `Старт: ${rd.avgStartAge} л.` : ''}"><b>${rd.avgAge}</b></td>`;
                      }).join('')}
                      <td style="background:var(--soft)">${r.avgAge != null ? `<b>${r.avgAge} л.</b>` : '<span class="muted">—</span>'}</td>
                    </tr>`).join('')}
                </tbody>
              </table>` : '<div class="empty">Подробная разбивка по турам заполнится после матчей, в которых участвовали игроки с заполненными датами рождения или возрастом.</div>'}
            </div>` : ''}`;
        }

        const roundAgeRows = rows.map((r: any) => {
          const rd = r.byRound?.[__cliCtx.LD.teamRound] || null;
          return {
            tid: r.tid,
            team: r.team,
            teamLogo: r.teamLogo,
            matches: rd?.matches || 0,
            avgAge: rd?.avgAge ?? null,
            avgStartAge: rd?.avgStartAge ?? null,
            overallAvgAge: r.avgAge
          };
        });
        const rAgeCands = roundAgeRows.filter((r: any) => r.avgAge != null).sort((a: any, b: any) => a.avgAge - b.avgAge);
        const rYoung = rAgeCands[0] || null;
        const rOld = rAgeCands.length ? rAgeCands[rAgeCands.length - 1] : null;
        const sortedRoundAge = sortByField(roundAgeRows, __cliCtx.LD.teamAgeSort, __cliCtx.LD.teamAgeDir, (r: any, k: any) => r[k] ?? null);

        return `
          ${roundFilterBar}
          <div class="grid g2" style="margin-bottom:14px">
            <div class="panel" style="margin-bottom:0;border-top:3px solid #059669;background:#f0fdf4">
              <div class="small muted">👶 Самая молодая в туре</div>
              ${rYoung ? `<div style="font-weight:700;margin-top:6px">${__cliCtx.e(rYoung.team)}</div><div style="font:800 20px Unbounded,sans-serif;color:#065f46;margin-top:4px">${rYoung.avgAge} л.</div><div class="small muted">${rYoung.avgStartAge != null ? `Старт: ${rYoung.avgStartAge} л.` : ''}</div>` : '<div class="muted small" style="margin-top:8px">Нет данных</div>'}
            </div>
            <div class="panel" style="margin-bottom:0;border-top:3px solid #d97706;background:#fffbeb">
              <div class="small muted">🎖️ Самая возрастная в туре</div>
              ${rOld ? `<div style="font-weight:700;margin-top:6px">${__cliCtx.e(rOld.team)}</div><div style="font:800 20px Unbounded,sans-serif;color:#92400e;margin-top:4px">${rOld.avgAge} л.</div><div class="small muted">${rOld.avgStartAge != null ? `Старт: ${rOld.avgStartAge} л.` : ''}</div>` : '<div class="muted small" style="margin-top:8px">Нет данных</div>'}
            </div>
          </div>
          <div class="panel wrap">
            <h3 style="margin:0 0 10px">⏳ Средний возраст команд — ${__cliCtx.e(__cliCtx.LD.teamRound)}</h3>
            <table class="idx-table">
              <thead>
                <tr>
                  <th>#</th>
                  ${thTeamSort('team', 'Команда', { left: true })}
                  ${thTeamSort('avgAge', 'Ср. возр. (матч)')}
                  ${thTeamSort('avgStartAge', 'Ср. возр. (старт)')}
                  ${thTeamSort('overallAvgAge', 'Среднее за турнир')}
                </tr>
              </thead>
              <tbody>
                ${sortedRoundAge.map((r: any, idx: any) => `
                  <tr>
                    <td class="pos">${idx + 1}</td>
                    <td class="l">${renderTeamCell(r)}</td>
                    <td>${r.avgAge != null ? `<b>${r.avgAge} л.</b>` : '<span class="muted">—</span>'}</td>
                    <td class="muted">${r.avgStartAge != null ? `${r.avgStartAge} л.` : '—'}</td>
                    <td class="muted">${r.overallAvgAge != null ? `${r.overallAvgAge} л.` : '—'}</td>
                  </tr>`).join('')}
              </tbody>
            </table>
          </div>`;
      }

      // Legionnaires tab
      if (isAllRounds) {
        const legCandidates = rows
          .map((r: any) => ({ ...r, effLegPct: r.legionSharePct ?? r.rosterLegionPct, effLegIsRoster: r.legionSharePct == null && r.rosterLegionPct != null }))
          .filter((r: any) => r.effLegPct != null);
        const topLegionTeam = [...legCandidates].filter((r: any) => r.effLegPct > 0).sort((a: any, b: any) => b.effLegPct - a.effLegPct || (b.avgLegionPlayed || 0) - (a.avgLegionPlayed || 0))[0] || null;
        const mostLocalTeam = [...legCandidates].sort((a: any, b: any) => a.effLegPct - b.effLegPct || (a.avgLegionPlayed || 0) - (b.avgLegionPlayed || 0))[0] || null;
        const topGaLegionTeam = [...rows].filter((r: any) => r.legionGa > 0).sort((a: any, b: any) => b.legionGa - a.legionGa || (b.legionGaPct || 0) - (a.legionGaPct || 0))[0] || null;

        const sortedRows = sortByField(rows, __cliCtx.LD.teamAgeSort, __cliCtx.LD.teamAgeDir, (r: any, k: any) => r[k] ?? null);
        const hasAnyRoundLeg = rounds.length > 0 && rows.some((r: any) => Object.values(r.byRound || {}).some((x: any) => x.legionSharePct != null));

        return `
          ${roundFilterBar}
          <div class="grid g3" style="margin-bottom:14px">
            <div class="panel" style="margin-bottom:0;border-top:3px solid #0284c7;background:#f0f9ff">
              <div class="small muted">🌍 Больше всего легионеров</div>
              ${topLegionTeam ? `
                <div style="display:flex;align-items:center;gap:8px;margin-top:6px">
                  ${topLegionTeam.teamLogo ? `<img class="t-logo" src="${__cliCtx.e(topLegionTeam.teamLogo)}" alt=""/>` : ''}
                  <strong style="font-size:15px">${__cliCtx.e(topLegionTeam.team)}</strong>
                </div>
                <div style="font:800 22px Unbounded,sans-serif;color:#0369a1;margin-top:6px">${topLegionTeam.effLegPct}%</div>
                <div class="small muted" style="margin-top:3px">${topLegionTeam.effLegIsRoster ? `В заявке: ${topLegionTeam.rosterLegionCount} из ${topLegionTeam.rosterCount}` : `В среднем ${topLegionTeam.avgLegionPlayed ?? 0} лег./матч`}</div>
              ` : '<div class="muted small" style="margin-top:8px">Пока нет данных о легионерах</div>'}
            </div>
            <div class="panel" style="margin-bottom:0;border-top:3px solid #7c3aed;background:#f5f3ff">
              <div class="small muted">🎯 Лучший вклад легионеров (Г+П)</div>
              ${topGaLegionTeam ? `
                <div style="display:flex;align-items:center;gap:8px;margin-top:6px">
                  ${topGaLegionTeam.teamLogo ? `<img class="t-logo" src="${__cliCtx.e(topGaLegionTeam.teamLogo)}" alt=""/>` : ''}
                  <strong style="font-size:15px">${__cliCtx.e(topGaLegionTeam.team)}</strong>
                </div>
                <div style="font:800 22px Unbounded,sans-serif;color:#6d28d9;margin-top:6px">${topGaLegionTeam.legionGa}</div>
                <div class="small muted" style="margin-top:3px">${topGaLegionTeam.legionGoals} гол. · ${topGaLegionTeam.legionAssists} пас.${topGaLegionTeam.legionGaPct != null ? ` (${topGaLegionTeam.legionGaPct}% от команды)` : ''}</div>
              ` : '<div class="muted small" style="margin-top:8px">Пока нет результативных действий</div>'}
            </div>
            <div class="panel" style="margin-bottom:0;border-top:3px solid #059669;background:#f0fdf4">
              <div class="small muted">🏠 Минимум легионеров</div>
              ${mostLocalTeam ? `
                <div style="display:flex;align-items:center;gap:8px;margin-top:6px">
                  ${mostLocalTeam.teamLogo ? `<img class="t-logo" src="${__cliCtx.e(mostLocalTeam.teamLogo)}" alt=""/>` : ''}
                  <strong style="font-size:15px">${__cliCtx.e(mostLocalTeam.team)}</strong>
                </div>
                <div style="font:800 22px Unbounded,sans-serif;color:#065f46;margin-top:6px">${mostLocalTeam.effLegPct}%</div>
                <div class="small muted" style="margin-top:3px">${mostLocalTeam.effLegIsRoster ? `В заявке: ${mostLocalTeam.rosterLegionCount} из ${mostLocalTeam.rosterCount}` : `В среднем ${mostLocalTeam.avgLegionPlayed ?? 0} лег./матч`}</div>
              ` : '<div class="muted small" style="margin-top:8px">Нет данных о гражданстве</div>'}
            </div>
          </div>

          <div class="scroll-hint"><span>👉 Прокручивайте таблицу вправо</span></div>
          <div class="panel wrap" style="margin-bottom:14px">
            <div class="row sp" style="margin-bottom:10px;gap:8px;flex-wrap:wrap">
              <h3 style="margin:0">🌍 Легионеры команд (в среднем за турнир)</h3>
              <span class="small muted">Легионеры — без игроков из России и стран ЕАЭС</span>
            </div>
            <table class="idx-table">
              <thead>
                <tr>
                  <th>#</th>
                  ${thTeamSort('team', 'Команда', { left: true })}
                  ${thTeamSort('avgLegionPlayed', 'Лег. / матч', { title: 'Сколько легионеров в среднем выходило на поле за игру' })}
                  ${thTeamSort('avgLegionStarters', 'В старте (ср.)', { title: 'Среднее число легионеров в стартовом составе' })}
                  ${thTeamSort('legionSharePct', 'Доля мин лег.', { title: 'Процент игрового времени команды, сыгранный легионерами' })}
                  ${thTeamSort('legionUniqueCount', 'Всего играло', { title: 'Уникальных легионеров, выходивших на поле в турнире' })}
                  ${thTeamSort('legionGa', 'Г+П лег.', { title: 'Голы + передачи легионеров и их доля от командных' })}
                  ${thTeamSort('rosterLegionPct', 'Лег. в заявке', { title: 'Количество и доля легионеров в текущем составе' })}
                </tr>
              </thead>
              <tbody>
                ${sortedRows.map((r: any, idx: any) => `
                  <tr>
                    <td class="pos">${idx + 1}</td>
                    <td class="l">${renderTeamCell(r)}</td>
                    <td>${r.avgLegionPlayed != null ? `<b>${r.avgLegionPlayed}</b>` : '<span class="muted">—</span>'}</td>
                    <td class="muted">${r.avgLegionStarters != null ? r.avgLegionStarters : '—'}</td>
                    <td>${r.legionSharePct != null ? `<span class="tag sm">${r.legionSharePct}%</span>` : '<span class="muted">—</span>'}</td>
                    <td>${r.matchesWithNat > 0 ? r.legionUniqueCount : '<span class="muted">—</span>'}</td>
                    <td>${r.matchesWithNat > 0 ? `<b>${r.legionGa || 0}</b>${r.legionGaPct != null ? ` <span class="small muted">(${r.legionGaPct}%)</span>` : ''}` : '<span class="muted">—</span>'}</td>
                    <td class="small">${r.rosterCount > 0 ? `${r.rosterLegionCount}/${r.rosterCount} <span class="muted">(${r.rosterLegionPct ?? 0}%)</span>` : '<span class="muted">—</span>'}</td>
                  </tr>`).join('')}
              </tbody>
            </table>
          </div>

          ${rounds.length ? `
          <div class="panel wrap">
            <div style="margin-bottom:10px">
              <h3 style="margin:0">🗓️ Легионеры по турам и в среднем</h3>
              <span class="small muted">Выходившие на поле легионеры и доля их минут в каждом туре</span>
            </div>
            ${hasAnyRoundLeg ? `
            <div class="scroll-hint"><span>👉 Прокручивайте матрицу туров вправо</span></div>
            <table class="idx-table">
              <thead>
                <tr>
                  <th class="l">Команда</th>
                  ${rounds.map((rn: any) => `<th>${__cliCtx.e(rn)}</th>`).join('')}
                  <th>В среднем</th>
                </tr>
              </thead>
              <tbody>
                ${sortedRows.map((r: any) => `
                  <tr>
                    <td class="l">${renderTeamCell(r)}</td>
                    ${rounds.map((rn: any) => {
                      const rd = r.byRound?.[rn];
                      if (!rd || rd.legionSharePct == null) return '<td class="muted">—</td>';
                      return `<td title="В старте: ${rd.legionStarters ?? 0}, Г+П: ${rd.legionGa || 0}"><b>${rd.legionPlayed ?? 0}</b> <span class="small muted">(${rd.legionSharePct}%)</span></td>`;
                    }).join('')}
                    <td style="background:var(--soft)">${r.legionSharePct != null ? `<b>${r.avgLegionPlayed ?? 0}</b> <span class="small muted">(${r.legionSharePct}%)</span>` : '<span class="muted">—</span>'}</td>
                  </tr>`).join('')}
              </tbody>
            </table>` : '<div class="empty">Подробная разбивка по турам заполнится после матчей, в которых участвовали игроки с указанным гражданством.</div>'}
          </div>` : ''}`;
      }

      const roundLegRows = rows.map((r: any) => {
        const rd = r.byRound?.[__cliCtx.LD.teamRound] || null;
        return {
          tid: r.tid,
          team: r.team,
          teamLogo: r.teamLogo,
          matches: rd?.matches || 0,
          legionPlayed: rd?.legionPlayed ?? null,
          legionStarters: rd?.legionStarters ?? null,
          legionSharePct: rd?.legionSharePct ?? null,
          legionGoals: rd?.legionGoals ?? 0,
          legionAssists: rd?.legionAssists ?? 0,
          legionGa: rd?.legionGa ?? 0
        };
      });
      const rLegTop = [...roundLegRows].filter((r: any) => r.legionSharePct != null && r.legionSharePct > 0).sort((a: any, b: any) => b.legionSharePct - a.legionSharePct || (b.legionPlayed || 0) - (a.legionPlayed || 0))[0] || null;
      const rLegGaTop = [...roundLegRows].filter((r: any) => r.legionGa > 0).sort((a: any, b: any) => b.legionGa - a.legionGa || (b.legionGoals || 0) - (a.legionGoals || 0))[0] || null;
      const sortedRoundLeg = sortByField(roundLegRows, __cliCtx.LD.teamAgeSort, __cliCtx.LD.teamAgeDir, (r: any, k: any) => r[k] ?? null);

      return `
        ${roundFilterBar}
        <div class="grid g2" style="margin-bottom:14px">
          <div class="panel" style="margin-bottom:0;border-top:3px solid #0284c7;background:#f0f9ff">
            <div class="small muted">🌍 Лидер по легионерам в туре</div>
            ${rLegTop ? `<div style="font-weight:700;margin-top:6px">${__cliCtx.e(rLegTop.team)}</div><div style="font:800 20px Unbounded,sans-serif;color:#0369a1;margin-top:4px">${rLegTop.legionSharePct}%</div><div class="small muted">Сыграло лег.: ${rLegTop.legionPlayed ?? 0} · старт: ${rLegTop.legionStarters ?? 0}</div>` : '<div class="muted small" style="margin-top:8px">Нет данных</div>'}
          </div>
          <div class="panel" style="margin-bottom:0;border-top:3px solid #7c3aed;background:#f5f3ff">
            <div class="small muted">🎯 Г+П легионеров в туре</div>
            ${rLegGaTop ? `<div style="font-weight:700;margin-top:6px">${__cliCtx.e(rLegGaTop.team)}</div><div style="font:800 20px Unbounded,sans-serif;color:#6d28d9;margin-top:4px">${rLegGaTop.legionGa}</div><div class="small muted">${rLegGaTop.legionGoals} гол. · ${rLegGaTop.legionAssists} пас.</div>` : '<div class="muted small" style="margin-top:8px">Нет данных</div>'}
          </div>
        </div>
        <div class="panel wrap">
          <h3 style="margin:0 0 10px">🌍 Легионеры команд — ${__cliCtx.e(__cliCtx.LD.teamRound)}</h3>
          <table class="idx-table">
            <thead>
              <tr>
                <th>#</th>
                ${thTeamSort('team', 'Команда', { left: true })}
                ${thTeamSort('legionPlayed', 'Сыграло лег.')}
                ${thTeamSort('legionStarters', 'В старте лег.')}
                ${thTeamSort('legionSharePct', 'Доля мин лег.')}
                ${thTeamSort('legionGoals', 'Голы лег.')}
                ${thTeamSort('legionAssists', 'Пасы лег.')}
                ${thTeamSort('legionGa', 'Г+П лег.')}
              </tr>
            </thead>
            <tbody>
              ${sortedRoundLeg.map((r: any, idx: any) => `
                <tr>
                  <td class="pos">${idx + 1}</td>
                  <td class="l">${renderTeamCell(r)}</td>
                  <td>${r.legionPlayed != null ? `<b>${r.legionPlayed}</b>` : '<span class="muted">—</span>'}</td>
                  <td>${r.legionStarters != null ? r.legionStarters : '<span class="muted">—</span>'}</td>
                  <td>${r.legionSharePct != null ? `<span class="tag sm">${r.legionSharePct}%</span>` : '<span class="muted">—</span>'}</td>
                  <td>${r.matches > 0 ? r.legionGoals : '<span class="muted">—</span>'}</td>
                  <td>${r.matches > 0 ? r.legionAssists : '<span class="muted">—</span>'}</td>
                  <td>${r.matches > 0 ? `<b>${r.legionGa || 0}</b>` : '<span class="muted">—</span>'}</td>
                </tr>`).join('')}
            </tbody>
          </table>
        </div>`;
    };

    tabContent = `
    <div class="tabs"><button data-v="p" class="${__cliCtx.LD.view === 'p' ? 'on' : ''}">Игроки</button><button data-v="t" class="${__cliCtx.LD.view === 't' ? 'on' : ''}">Команды</button></div>
    ${__cliCtx.LD.view === 'p' ? `<div class="row" style="margin-bottom:10px;gap:6px;flex-wrap:wrap">${PM.map(([k, t]: any) => `<button class="btn sm ${k === __cliCtx.LD.metric ? '' : 'alt'}" data-m="${k}">${t}</button>`).join('')}</div>
      ${isGenerationsView ? renderGenerationsHtml() : isDuosView ? `
        <div class="row sp" style="margin-bottom:10px;gap:6px;flex-wrap:wrap">
          <span class="small muted">Связки «Ассистент → Автор гола» в выбранном турнире</span>
          <div class="row" style="gap:6px;align-items:center;flex-wrap:wrap">${ageFilterHtml}</div>
        </div>
        ${duosList.length ? '<div class="scroll-hint"><span>👉 Прокручивайте таблицу вправо</span></div>' : ''}
        <div class="panel wrap">${duosList.length ? `<table class="idx-table"><thead><tr><th>#</th><th class="l">Дуэт</th><th class="l">Команда</th><th>Матчи</th><th>Совм. голов</th><th>Разбивка</th></tr></thead><tbody>${duosList.slice(0, 40).map((x: any, i: any) => `<tr><td class="pos">${i + 1}</td><td class="l">${x.primaryId && !String(x.primaryId).startsWith('match_') ? `<span style="cursor:pointer;font-weight:600" data-player-stats="${__cliCtx.e(x.primaryId)}">${__cliCtx.e(x.primaryName)}</span>` : `<b>${__cliCtx.e(x.primaryName)}</b>`}${x.primaryAge ? ` <span class="small muted">(${x.primaryAge})</span>` : ''} + ${x.secondaryId && !String(x.secondaryId).startsWith('match_') ? `<span style="cursor:pointer;font-weight:600" data-player-stats="${__cliCtx.e(x.secondaryId)}">${__cliCtx.e(x.secondaryName)}</span>` : `<b>${__cliCtx.e(x.secondaryName)}</b>`}${x.secondaryAge ? ` <span class="small muted">(${x.secondaryAge})</span>` : ''}</td><td class="l muted"><div class="t-cell team-clickable" data-open-team-stats="${__cliCtx.e(x.teamId)}">${x.teamLogo ? `<img class="t-logo" src="${__cliCtx.e(x.teamLogo)}" alt=""/>` : ''}<span>${__cliCtx.e(x.team)}</span></div></td><td>${x.matchesCount || 1}</td><td><b>${x.totalGoals}</b></td><td class="muted small">${x.primaryScored}:${x.secondaryScored}</td></tr>`).join('')}</tbody></table>` : `<div class="empty">${__cliCtx.LD.ageGroup !== 'all' ? `Нет дуэтов, где оба игрока относятся к выбранной категории${ageLabelNote}.` : 'Пока нет совместных голов с ассистом в сыгранных матчах выбранного турнира.'}</div>`}</div>
      ` : isJokersView ? `
        <div class="row" style="margin-bottom:12px;gap:6px;align-items:center;flex-wrap:wrap">
          <span class="small muted">Подсчёт:</span>
          <button type="button" class="btn sm ${!__cliCtx.LD.per90 ? '' : 'alt'}" data-per90="0">Обычная</button>
          <button type="button" class="btn sm ${__cliCtx.LD.per90 ? '' : 'alt'}" data-per90="1">⏱ На 90 минут</button>
          ${ageFilterHtml}
        </div>
        ${jokersList.length ? '<div class="scroll-hint"><span>👉 Прокручивайте таблицу вправо</span></div>' : ''}
        <div class="panel wrap">${jokersList.length ? `<table class="idx-table"><thead><tr><th>#</th><th class="l">Игрок</th><th>Возр.</th><th class="l">Команда</th><th>Замен</th><th>Мин</th><th>Г</th><th>П</th><th>${!__cliCtx.LD.per90 ? 'Г+П ▾' : 'Г+П'}</th><th>${__cliCtx.LD.per90 ? 'Г+П / 90 ▾' : 'Г+П / 90'}</th></tr></thead><tbody>${jokersList.slice(0, 50).map((j: any, i: any) => `<tr><td class="pos">${i + 1}</td><td class="l">${j.pid && !String(j.pid).startsWith('match_') ? `<span style="cursor:pointer;font-weight:600" data-player-stats="${__cliCtx.e(j.pid)}">${__cliCtx.e(j.name)}</span>` : `<b>${__cliCtx.e(j.name)}</b>`}</td><td>${ageBadgeHtml(j.age)}</td><td class="l muted"><div class="t-cell team-clickable" data-open-team-stats="${__cliCtx.e(j.teamId)}">${j.teamLogo ? `<img class="t-logo" src="${__cliCtx.e(j.teamLogo)}" alt=""/>` : ''}<span>${__cliCtx.e(j.team)}</span></div></td><td>${j.subIns}</td><td class="muted">${j.subMin}'</td><td>${j.subGoals}</td><td>${j.subAssists}</td><td><b>${j.subGa}</b></td><td><span class="tag sm">${Number(j.subGaPer90 || 0).toFixed(2)}</span></td></tr>`).join('')}</tbody></table>` : `<div class="empty">${__cliCtx.LD.ageGroup !== 'all' ? `Нет результативных выходов на замену${ageLabelNote} в сыгранных матчах выбранного турнира.` : 'Пока нет результативных действий после выхода на замену в сыгранных матчах выбранного турнира.'}</div>`}</div>
      ` : `
        <div class="row" style="margin-bottom:12px;gap:6px;align-items:center;flex-wrap:wrap">
          <span class="small muted">Подсчёт:</span>
          <button type="button" class="btn sm ${!__cliCtx.LD.per90 ? '' : 'alt'}" data-per90="0">Обычная</button>
          <button type="button" class="btn sm ${__cliCtx.LD.per90 ? '' : 'alt'}" data-per90="1">⏱ На 90 минут</button>
          ${__cliCtx.LD.per90 && !supportsPer90 ? '<span class="small muted">(для этого показателя действует обычный подсчёт)</span>' : ''}
          ${ageFilterHtml}
          ${showMinFilter ? `<span class="small muted" style="margin-left:8px">Порог минут:</span>
            ${[[0, 'Все'], [90, '≥ 90 мин'], [180, '≥ 180 мин'], [450, '≥ 450 мин']].map(([mv, lbl]: any) => `<button class="btn sm ${Number(__cliCtx.LD.minMins || 0) === mv ? '' : 'alt'}" data-min-mins="${mv}">${lbl}</button>`).join('')}` : ''}
        </div>
        ${pc.length && sortedPlayers.length ? '<div class="scroll-hint"><span>👉 Прокручивайте таблицу вправо</span></div>' : ''}
        <div class="panel wrap">${pc.length ? (sortedPlayers.length ? `<table class="idx-table"><thead><tr><th>#</th><th class="l">Игрок</th><th>Возр.</th><th class="l">Команда</th><th>Матчи</th><th>Мин</th><th>${metricLabel}</th></tr></thead><tbody>${sortedPlayers.slice(0, 50).map((x: any, i: any) => `<tr><td class="pos">${i + 1}</td><td class="l">${x.pid && !String(x.pid).startsWith('match_') ? `<span style="cursor:pointer;font-weight:600" data-player-stats="${__cliCtx.e(x.pid)}">${__cliCtx.e(x.n)}</span>` : __cliCtx.e(x.n)}</td><td>${ageBadgeHtml(x.age)}</td><td class="l muted"><div class="t-cell">${x.teamLogo ? `<img class="t-logo" src="${__cliCtx.e(x.teamLogo)}" alt=""/>` : ''}<span>${__cliCtx.e(x.team)}</span></div></td><td>${x.m}</td><td class="muted">${x.min || 0}'</td><td><b>${fmtLeaderVal(x)}</b></td></tr>`).join('')}</tbody></table>` : `<div class="empty">${emptyMetricMsg}</div>`) : '<div class="empty">Статистика появится после первых полностью сыгранных матчей (запустите тур в разделе «Расписание»).</div>'}</div>
      `}`
    : `<div class="row" style="margin-bottom:12px;gap:6px;align-items:center;flex-wrap:wrap">
        <button type="button" class="btn sm ${__cliCtx.LD.teamMode === 'stats' ? '' : 'alt'}" data-team-mode="stats">📊 Общая статистика</button>
        <button type="button" class="btn sm ${__cliCtx.LD.teamMode === 'age' ? '' : 'alt'}" data-team-mode="age">⏳ Возраст (по турам)</button>
        <button type="button" class="btn sm ${__cliCtx.LD.teamMode === 'legion' ? '' : 'alt'}" data-team-mode="legion">🌍 Легионеры (по турам)</button>
      </div>
      ${(__cliCtx.LD.teamMode === 'age' || __cliCtx.LD.teamMode === 'legion') ? renderTeamAgeOrLegionHtml(__cliCtx.LD.teamMode) : `${teamsList.length ? '<div class="scroll-hint"><span>👉 Прокручивайте таблицу вправо (21 показатель)</span></div>' : ''}
      <div class="panel wrap">${teamsList.length ? `<table><thead><tr><th class="l">Команда</th>${TC.map(([k, t]: any) => `<th class="s" data-s="${k}">${t}${__cliCtx.LD.sort === k ? ' ▾' : ''}</th>`).join('')}</tr></thead><tbody>${[...teamsList].map((x: any) => ({ ...x })).sort((a: any, b: any) => {
        const va = a[__cliCtx.LD.sort], vb = b[__cliCtx.LD.sort];
        if (va == null && vb == null) return 0;
        if (va == null) return 1;
        if (vb == null) return -1;
        return Number(vb) - Number(va);
      }).map((x: any) => `<tr><td class="l"><div class="t-cell team-clickable" data-open-team-stats="${x.tid}" title="Посмотреть статистику команды и игроков">${x.teamLogo ? `<img class="t-logo" src="${__cliCtx.e(x.teamLogo)}" alt=""/>` : ''}<span>${__cliCtx.e(x.team)}</span></div></td>${TC.map(([k]: any) => {
        if (k === 'xg' || k === 'xga') return `<td>${(+(x[k] || 0)).toFixed(2)}</td>`;
        if (k === 'avgAge') return `<td>${x.avgAge != null ? `${Number(x.avgAge).toFixed(1)} л.` : '—'}</td>`;
        if (k === 'legionSharePct') return `<td>${x.legionSharePct != null ? `${Number(x.legionSharePct).toFixed(1)}%` : '—'}</td>`;
        return `<td>${x[k] || 0}</td>`;
      }).join('')}</tr>`).join('')}</tbody></table><p class="small muted" style="margin-top:8px">xPTS — ожидаемые целые очки по xG (3 за перевес, 1 за равную игру, 0 при уступке по моментам). Суд+ — ошибки арбитра в пользу команды, Суд− — против. Пен+ / Пен− — пенальти в пользу / против. ПР — пропущенные мячи. Ср. возр. и Лег. % — средний возраст и доля минут легионеров.</p>` : '<div class="empty">Статистика команд появится после первых сыгранных матчей.</div>'}</div>`}`}`;
  } else if (['analytics', 'var_esk', 'attendance', 'records'].includes(__cliCtx.LD.tab)) {
    advStatsMod = await __cliCtx.ensureAdvStats();
    tabContent = `<div id="ld_adv_host"><div class="panel"><div class="empty">Загрузка раздела аналитики…</div></div></div>`;
  } else if (__cliCtx.LD.tab === 'round') {
    const rData = await __cliCtx.api(`/awards/round?comp=${__cliCtx.LD.comp}${__cliCtx.LD.round ? '&round=' + encodeURIComponent(__cliCtx.LD.round) : ''}`);
    const rounds = rData.availableRounds || [];
    const tor = rData.teamOfRound;
    const torLeaders = Array.isArray(rData.topAppearanceLeaders) ? rData.topAppearanceLeaders : [];
    const aiNoticeHtml = tor?.selectionSource === 'no_key'
      ? `<div class="panel" style="margin-bottom:12px;padding:10px 14px;background:#fffbeb;border-color:#fde68a;color:#92400e;font-size:13px">${__cliCtx.e(tor.aiNotice || 'Для выбора тренера, игрока и сборной тура нейросетью задайте GEMINI_API_KEY в Settings > Secrets.')}</div>`
      : tor?.selectionSource === 'error'
        ? `<div class="panel" style="margin-bottom:12px;padding:10px 14px;background:#fef2f2;border-color:#fecaca;color:#991b1b;font-size:13px;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">
            <span>Не удалось получить выбор нейросети: ${__cliCtx.e(tor.aiError || 'ошибка запроса')}.</span>
            <button type="button" class="btn sm" data-ai-reselect="1" data-ai-comp="${__cliCtx.e(__cliCtx.LD.comp)}" data-ai-round="${__cliCtx.e(rData.selectedRound)}">Повторить выбор нейросетью</button>
          </div>`
        : '';

    tabContent = `
    <div class="row sp" style="margin-bottom:14px;gap:8px;flex-wrap:wrap">
      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
        <span style="font-weight:600">Выберите тур:</span>
        <div class="row" style="gap:6px">
          ${rounds.length ? rounds.map((r: any) => `<button class="btn sm ${r === rData.selectedRound ? '' : 'alt'}" data-sel-round="${__cliCtx.e(r)}">${__cliCtx.e(r)}</button>`).join('') : '<span class="muted small">Туры ещё не сыграны</span>'}
        </div>
      </div>
      ${rounds.length ? `<button type="button" class="btn sm alt" data-ai-reselect="1" data-ai-comp="${__cliCtx.e(__cliCtx.LD.comp)}" data-ai-round="${__cliCtx.e(rData.selectedRound)}">Перевыбрать нейросетью</button>` : ''}
    </div>
    ${aiNoticeHtml}
    ${tor?.bestPlayer ? `
    <div class="panel motm-hero" style="margin-bottom:14px">
      <div class="row sp">
        <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap">
          <span class="motm-badge">⭐ Лучший игрок ${__cliCtx.e(rData.selectedRound)}</span>
          ${tor.bestPlayer.teamLogo ? `<img class="t-logo md" src="${tor.bestPlayer.teamLogo}" alt=""/>` : ''}
          <h2 style="margin:0">${__cliCtx.e(tor.bestPlayer.name)}</h2>
          <span class="tag">${__cliCtx.e(tor.bestPlayer.pos)} · ${__cliCtx.e(tor.bestPlayer.team)}</span>
          ${tor.bestPlayer.torCount > 0 ? `<span class="tag" style="background:#fef3c7;color:#92400e;border-color:#fde68a;font-weight:700">⭐ Попаданий в сб. тура: ${tor.bestPlayer.torCount}</span>` : ''}
          ${tor.selectionSource === 'ai' ? `<span class="small muted">Выбор нейросети</span>` : ''}
        </div>
        <div class="motm-rating" title="Оценка за тур">${tor.bestPlayer.rating}</div>
      </div>
      <p style="margin:8px 0 0;font-size:13.5px;line-height:1.45;color:var(--ink)">${__cliCtx.e(tor.bestPlayer.reason || 'Ярчайшее индивидуальное выступление тура')}</p>
    </div>` : ''}
    ${__cliCtx.renderSoccerPitch11(tor?.starters || [], tor?.coachOfRound, tor?.formation, tor)}
    ${torLeaders.length ? `
    <div class="panel wrap" style="margin-top:16px">
      <div class="row sp" style="margin-bottom:10px;gap:8px;flex-wrap:wrap">
        <h3 style="margin:0">⭐ Рекордсмены по попаданиям в сборную тура</h3>
        <span class="small muted">${__cliCtx.e(currentCompObj?.name || __cliCtx.LD.comp)} · всего туров: ${rounds.length}</span>
      </div>
      <table class="idx-table">
        <thead>
          <tr>
            <th>#</th>
            <th class="l">Игрок</th>
            <th>Поз.</th>
            <th class="l">Команда</th>
            <th>Г + П</th>
            <th>Попаданий</th>
          </tr>
        </thead>
        <tbody>
          ${torLeaders.slice(0, 20).map((x: any, idx: any) => `
            <tr>
              <td class="pos">${idx + 1}</td>
              <td class="l">${x.pid && !String(x.pid).startsWith('match_') ? `<span style="cursor:pointer;font-weight:700" data-player-stats="${__cliCtx.e(x.pid)}">${__cliCtx.e(x.n)}</span>` : `<b>${__cliCtx.e(x.n)}</b>`}</td>
              <td><span class="tag sm">${__cliCtx.e(x.pos)}</span></td>
              <td class="l muted"><div class="t-cell">${x.teamLogo ? `<img class="t-logo" src="${x.teamLogo}" alt=""/>` : ''}<span>${__cliCtx.e(x.team)}</span></div></td>
              <td>${x.g || 0} + ${x.a || 0}</td>
              <td><b>⭐ ${x.tor}</b></td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>` : ''}`;
  } else if (__cliCtx.LD.tab === 'month') {
    const mData = await __cliCtx.api(`/awards/month?comp=${__cliCtx.LD.comp}${__cliCtx.LD.month ? '&month=' + encodeURIComponent(__cliCtx.LD.month) : ''}`);
    const months = mData.availableMonths || [];
    const tom = mData.teamOfMonth;
    const monthAiNoticeHtml = tom?.selectionSource === 'no_key'
      ? `<div class="panel" style="margin-bottom:12px;padding:10px 14px;background:#fffbeb;border-color:#fde68a;color:#92400e;font-size:13px">${__cliCtx.e(tom.aiNotice || 'Для выбора тренера, игрока и сборной месяца нейросетью задайте GEMINI_API_KEY в Settings > Secrets.')}</div>`
      : tom?.selectionSource === 'error'
        ? `<div class="panel" style="margin-bottom:12px;padding:10px 14px;background:#fef2f2;border-color:#fecaca;color:#991b1b;font-size:13px;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">
            <span>Не удалось получить выбор нейросети: ${__cliCtx.e(tom.aiError || 'ошибка запроса')}.</span>
            <button type="button" class="btn sm" data-ai-month-reselect="1" data-ai-comp="${__cliCtx.e(__cliCtx.LD.comp)}" data-ai-month="${__cliCtx.e(mData.selectedMonth)}">Повторить выбор нейросетью</button>
          </div>`
        : '';

    tabContent = `
    <div class="row sp" style="margin-bottom:14px;gap:8px;flex-wrap:wrap">
      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
        <span style="font-weight:600">Выберите месяц:</span>
        <div class="row" style="gap:6px">
          ${months.length ? months.map((m: any) => `<button class="btn sm ${m === mData.selectedMonth ? '' : 'alt'}" data-sel-month="${__cliCtx.e(m)}">${__cliCtx.e(__cliCtx.formatMonthNameRu(m))}</button>`).join('') : '<span class="muted small">Матчи месяца ещё не сыграны</span>'}
        </div>
      </div>
      ${months.length ? `<button type="button" class="btn sm alt" data-ai-month-reselect="1" data-ai-comp="${__cliCtx.e(__cliCtx.LD.comp)}" data-ai-month="${__cliCtx.e(mData.selectedMonth)}">Перевыбрать нейросетью</button>` : ''}
    </div>
    ${monthAiNoticeHtml}
    ${tom?.bestPlayer ? `
    <div class="panel motm-hero" style="margin-bottom:14px">
      <div class="row sp">
        <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap">
          <span class="motm-badge">⭐ Игрок месяца (${__cliCtx.e(tom.monthLabel || __cliCtx.formatMonthNameRu(mData.selectedMonth))})</span>
          ${tom.bestPlayer.teamLogo ? `<img class="t-logo md" src="${tom.bestPlayer.teamLogo}" alt=""/>` : ''}
          <h2 style="margin:0">${__cliCtx.e(tom.bestPlayer.name)}</h2>
          <span class="tag">${__cliCtx.e(tom.bestPlayer.pos)} · ${__cliCtx.e(tom.bestPlayer.team)}</span>
          ${tom.selectionSource === 'ai' ? `<span class="small muted">Выбор нейросети</span>` : ''}
        </div>
        <div class="motm-rating" title="Средняя оценка">${tom.bestPlayer.avgRating ?? tom.bestPlayer.rating ?? '—'}</div>
      </div>
      ${tom.bestPlayer.reason ? `<p style="margin:8px 0 0;font-size:13.5px;color:var(--ink)">${__cliCtx.e(tom.bestPlayer.reason)}</p>` : ''}
    </div>` : ''}
    ${__cliCtx.renderSoccerPitch11(tom?.starters || [], tom?.coachOfMonth, tom?.formation, tom)}`;
  } else if (__cliCtx.LD.tab === 'season') {
    const sData = await __cliCtx.api('/awards/season?comp=' + __cliCtx.LD.comp);
    const ts = sData.topScorer, ta = sData.topAssister, bg = sData.bestGk, ps = sData.playerOfSeason, cs = sData.coachOfSeason;
    const tos = sData.teamOfSeason;
    const seasonAiNoticeHtml = tos?.selectionSource === 'no_key'
      ? `<div class="panel" style="margin:12px 0;padding:10px 14px;background:#fffbeb;border-color:#fde68a;color:#92400e;font-size:13px">${__cliCtx.e(tos.aiNotice || 'Для выбора итоговой сборной сезона и MVP нейросетью задайте GEMINI_API_KEY в Settings > Secrets.')}</div>`
      : tos?.selectionSource === 'error'
        ? `<div class="panel" style="margin:12px 0;padding:10px 14px;background:#fef2f2;border-color:#fecaca;color:#991b1b;font-size:13px;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">
            <span>Не удалось получить выбор нейросети: ${__cliCtx.e(tos.aiError || 'ошибка запроса')}.</span>
            <button type="button" class="btn sm" data-ai-season-reselect="1" data-ai-comp="${__cliCtx.e(__cliCtx.LD.comp)}">Повторить выбор нейросетью</button>
          </div>`
        : '';

    tabContent = `
    <div class="awards-grid">
      <div class="award-card">
        <div class="award-icon">🥇</div>
        <div class="award-title">Золотая бутса</div>
        <div class="small muted">Лучший бомбардир турнира</div>
        ${ts ? `
        <div class="award-player">${__cliCtx.e(ts.n)}</div>
        <div class="small muted">${__cliCtx.e(ts.team)}</div>
        <div class="award-stat">${ts.g} голов</div>
        ` : '<div class="muted small" style="margin-top:10px">Определяется в сезоне</div>'}
      </div>

      <div class="award-card">
        <div class="award-icon">🎯</div>
        <div class="award-title">Лучший ассистент</div>
        <div class="small muted">Король голевых передач</div>
        ${ta ? `
        <div class="award-player">${__cliCtx.e(ta.n)}</div>
        <div class="small muted">${__cliCtx.e(ta.team)}</div>
        <div class="award-stat">${ta.a} передач</div>
        ` : '<div class="muted small" style="margin-top:10px">Определяется в сезоне</div>'}
      </div>

      <div class="award-card">
        <div class="award-icon">🧤</div>
        <div class="award-title">Лучший вратарь</div>
        <div class="small muted">Сухие матчи и спасения</div>
        ${bg ? `
        <div class="award-player">${__cliCtx.e(bg.n)}</div>
        <div class="small muted">${__cliCtx.e(bg.team)}</div>
        <div class="award-stat">${bg.cs} на ноль · ${bg.sv} спас.</div>
        ` : '<div class="muted small" style="margin-top:10px">Определяется в сезоне</div>'}
      </div>

      <div class="award-card">
        <div class="award-icon">⭐</div>
        <div class="award-title">Игрок сезона (MVP)</div>
        <div class="small muted">Главная звезда чемпионата</div>
        ${ps ? `
        <div class="award-player">${__cliCtx.e(ps.n)}</div>
        <div class="small muted">${__cliCtx.e(ps.team)}</div>
        <div class="award-stat">${ps.g + ps.a} Г+П (оценка ${ps.rating || '—'})</div>
        ` : '<div class="muted small" style="margin-top:10px">Определяется нейросетью после матчей</div>'}
      </div>

      <div class="award-card">
        <div class="award-icon">👔</div>
        <div class="award-title">Тренер года</div>
        <div class="small muted">${__cliCtx.e(cs?.teamName || 'Чемпион')}</div>
        ${cs ? `
        <div class="award-player">${__cliCtx.e(cs.coach?.name || cs.name)}</div>
        ${__cliCtx.S.me?.role === 'admin' && (cs.coach?.styleTitle || cs.style) ? `<div class="small muted">${__cliCtx.e(cs.coach?.styleTitle || cs.style || '')}</div>` : ''}
        <div class="award-stat" style="font-size:16px">${__cliCtx.e(cs.title || 'Триумфатор')}</div>
        ` : '<div class="muted small" style="margin-top:10px">Определяется по титулу</div>'}
      </div>
    </div>
    <div class="row sp" style="margin:20px 0 10px;gap:8px;flex-wrap:wrap">
      <h3 style="margin:0">Сборная сезона (11 лучших игроков турнира · схема ${__cliCtx.e(tos?.formation || '4-3-3')})</h3>
      ${(tos?.selectionSource && tos.selectionSource !== 'empty') ? `<button type="button" class="btn sm alt" data-ai-season-reselect="1" data-ai-comp="${__cliCtx.e(__cliCtx.LD.comp)}">Перевыбрать нейросетью</button>` : ''}
    </div>
    ${seasonAiNoticeHtml}
    ${__cliCtx.renderSoccerPitch11(tos?.starters || [], cs, tos?.formation, tos)}`;
  } else if (__cliCtx.LD.tab === 'fairplay') {
    const isNonLeague = ['cup', 'media_cup', 'friendly_match'].includes(__cliCtx.LD.comp);
    const fpComp = (__cliCtx.LD.fpAll || isNonLeague) ? 'all' : __cliCtx.LD.comp;
    const [fpData, finesMod] = await Promise.all([
      __cliCtx.api('/fines/fair-play?comp=' + encodeURIComponent(fpComp)),
      __cliCtx.ensureFines()
    ]);
    tabContent = finesMod.renderPublicFairPlayHtml(fpData, {
      myTeamId: __cliCtx.S.me?.teamId || '',
      compTitle: fpComp === 'all' ? 'Все лиги' : (currentCompObj?.name || __cliCtx.LD.comp),
      showAllComps: __cliCtx.LD.fpAll || isNonLeague,
      canToggleAll: !isNonLeague
    });
  } else if (__cliCtx.LD.tab === 'peoples') {
    stadiumActMod = await __cliCtx.ensureStadiumAct();
    tabContent = `<div id="ld_peoples_host"><div class="panel"><div class="empty">Загрузка Народного рейтинга клубов…</div></div></div>`;
  }
  } catch (err: any) {
    tabContent = `<div class="panel warn" style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap"><span>Не удалось загрузить статистику: ${__cliCtx.e(err?.message || 'ошибка сервера')}</span><button type="button" class="btn sm" id="ld_retry_btn">Повторить</button></div>`;
  }

  if (rSeq !== __cliCtx.ROUTE_SEQ || !app.isConnected) return;
  app.innerHTML = `
  <div class="comp-banner" style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px;">
    <div style="display:flex;align-items:center;gap:16px;">
      <img src="${logoUrl}" alt="${__cliCtx.e(currentCompObj?.name || 'Статистика')}" class="comp-banner-logo" onerror="this.style.display='none'"/>
      <div>
        <h1 class="comp-banner-title" style="margin:0">Статистика и награды</h1>
        <div class="comp-banner-sub">Лидеры турнира, сборные туров и месяцев, рейтинг Фэйр-плэй, Народный рейтинг и расширенная аналитика xG</div>
      </div>
    </div>
  </div>
  <div style="margin-bottom:16px;margin-top:14px;position:relative;display:inline-block;max-width:100%" id="ld_comp_dd">
    <button type="button" id="ld_comp_btn" style="display:inline-flex;align-items:center;gap:10px;background:var(--panel);border:1.5px solid var(--line);border-radius:10px;padding:8px 14px;box-shadow:0 2px 8px rgba(16,38,28,.06);cursor:pointer;font-weight:700;font-size:15px;color:var(--ink);min-width:290px;max-width:100%;justify-content:space-between">
      <span style="display:inline-flex;align-items:center;gap:10px;min-width:0">
        <img src="${logoUrl}" alt="" style="width:22px;height:22px;object-fit:contain;flex-shrink:0" onerror="this.style.display='none'"/>
        <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${__cliCtx.e(currentCompObj?.name || 'Выберите турнир')}</span>
      </span>
      <span class="muted" style="font-size:12px;flex-shrink:0">▾</span>
    </button>
    <div id="ld_comp_menu" style="display:none;position:absolute;top:calc(100% + 6px);left:0;z-index:50;background:var(--panel);border:1.5px solid var(--line);border-radius:12px;box-shadow:0 10px 28px rgba(16,38,28,.14);min-width:330px;max-width:calc(100vw - 24px);max-height:380px;overflow-y:auto;padding:6px">
      ${(() => {
        const allC = (__cliCtx.S.st?.comps || []).filter((c: any) => c.type === 'league' || c.type === 'tournament' || c.id === 'cup' || c.id === 'media_cup' || c.id === 'friendly_match');
        const importantOrder = ['rpl', 'cup', 'fnl'];
        const important = importantOrder.map((id: any) => allC.find((c: any) => c.id === id)).filter(Boolean);
        const tournaments = allC.filter((c: any) => c.type === 'tournament');
        const l2a = allC.filter((c: any) => c.id.startsWith('2la'));
        const l2b = allC.filter((c: any) => c.id.startsWith('2lb'));
        const media = allC.filter((c: any) => c.id.startsWith('media'));
        const renderGroup = (gTitle: any, list: any) => !list.length ? '' : `
          <div style="padding:4px 10px;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.04em;color:var(--muted)">${gTitle}</div>
          ${list.map((c: any) => {
            const act = c.id === __cliCtx.LD.comp;
            return `<button type="button" data-dd-comp="${c.id}" style="width:100%;display:flex;align-items:center;gap:10px;padding:8px 10px;border:none;border-radius:8px;background:${act ? 'var(--soft)' : 'transparent'};cursor:pointer;text-align:left;color:var(--ink)">
              <img src="${__cliCtx.compLogo(c.id)}" alt="" style="width:22px;height:22px;object-fit:contain;flex-shrink:0" onerror="this.style.display='none'"/>
              <div style="flex:1;min-width:0">
                <div style="font-weight:${act ? '700' : '600'};font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${__cliCtx.e(c.name)}</div>
                ${c.level ? `<div class="small muted" style="font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${__cliCtx.e(c.level)}</div>` : ''}
              </div>
              ${act ? '<span style="color:var(--green);font-weight:700">✓</span>' : ''}
            </button>`;
          }).join('')}`;
        return renderGroup('Важные', important)
          + renderGroup('Зимние и летние турниры', tournaments)
          + renderGroup('Вторая лига «А»', l2a)
          + renderGroup('Вторая лига «Б»', l2b)
          + renderGroup('Медиалига', media);
      })()}
    </div>
  </div>
  <div class="tabs" style="margin-bottom:16px">
    <button data-ltab="ind" class="${__cliCtx.LD.tab === 'ind' ? 'on' : ''}">📊 Лидеры статистики</button>
    <button data-ltab="round" class="${__cliCtx.LD.tab === 'round' ? 'on' : ''}">⭐ Сборная тура</button>
    <button data-ltab="month" class="${__cliCtx.LD.tab === 'month' ? 'on' : ''}">🏆 Сборная месяца</button>
    <button data-ltab="analytics" class="${__cliCtx.LD.tab === 'analytics' ? 'on' : ''}">📈 Аналитика</button>
    <button data-ltab="var_esk" class="${__cliCtx.LD.tab === 'var_esk' ? 'on' : ''}">📺 ВАР и ЭСК</button>
    <button data-ltab="attendance" class="${__cliCtx.LD.tab === 'attendance' ? 'on' : ''}">🏟️ Посещаемость</button>
    <button data-ltab="peoples" class="${__cliCtx.LD.tab === 'peoples' ? 'on' : ''}">🔥 Народный рейтинг</button>
    <button data-ltab="fairplay" class="${__cliCtx.LD.tab === 'fairplay' ? 'on' : ''}">🌿 Фэйр-плей</button>
    <button data-ltab="season" class="${__cliCtx.LD.tab === 'season' ? 'on' : ''}">🎖️ Итоги сезона</button>
    <button data-ltab="records" class="${__cliCtx.LD.tab === 'records' ? 'on' : ''}">🏆 Книга рекордов</button>
  </div>
  ${tabContent}`;

  const ddBtn = app.querySelector('#ld_comp_btn');
  const ddMenu = app.querySelector('#ld_comp_menu');
  if (ddBtn && ddMenu) {
    ddBtn.onclick = (ev: any) => {
      ev.stopPropagation();
      ddMenu.style.display = ddMenu.style.display === 'none' ? 'block' : 'none';
    };
    ddMenu.querySelectorAll('[data-dd-comp]').forEach((b: any) => b.onclick = () => {
      __cliCtx.LD.comp = b.dataset.ddComp;
      __cliCtx.LD.round = '';
      __cliCtx.LD.month = '';
      __cliCtx.LD.teamRound = 'all';
      __cliCtx.LD.fpAll = false;
      __cliCtx.LD.peoplesAll = false;
      void pgLeaders(app);
    });
    document.addEventListener('click', () => { if (ddMenu) ddMenu.style.display = 'none'; }, { once: true });
  }
  const retryBtn = app.querySelector('#ld_retry_btn');
  if (retryBtn) retryBtn.onclick = () => { void pgLeaders(app); };
  app.querySelectorAll('[data-ltab]').forEach((b: any) => b.onclick = () => { __cliCtx.LD.tab = b.dataset.ltab; void pgLeaders(app); });
  app.querySelectorAll('[data-sel-round]').forEach((b: any) => b.onclick = () => { __cliCtx.LD.round = b.dataset.selRound; void pgLeaders(app); });
  app.querySelectorAll('[data-sel-month]').forEach((b: any) => b.onclick = () => { __cliCtx.LD.month = b.dataset.selMonth; void pgLeaders(app); });
  app.querySelectorAll('[data-v]').forEach((b: any) => b.onclick = () => { __cliCtx.LD.view = b.dataset.v; void pgLeaders(app); });
  app.querySelectorAll('[data-m]').forEach((b: any) => b.onclick = () => { __cliCtx.LD.metric = b.dataset.m; void pgLeaders(app); });
  app.querySelectorAll('[data-per90]').forEach((b: any) => b.onclick = () => { __cliCtx.LD.per90 = b.dataset.per90 === '1'; void pgLeaders(app); });
  app.querySelectorAll('[data-min-mins]').forEach((b: any) => b.onclick = () => { __cliCtx.LD.minMins = Number(b.dataset.minMins || 0); void pgLeaders(app); });
  app.querySelectorAll('[data-age-group]').forEach((b: any) => b.onclick = () => { __cliCtx.LD.ageGroup = b.dataset.ageGroup || 'all'; void pgLeaders(app); });
  app.querySelectorAll('[data-team-mode]').forEach((b: any) => b.onclick = () => {
    const nextMode = b.dataset.teamMode || 'stats';
    __cliCtx.LD.teamMode = nextMode;
    if (nextMode === 'age') {
      __cliCtx.LD.teamAgeSort = 'avgAge';
      __cliCtx.LD.teamAgeDir = 'asc';
    } else if (nextMode === 'legion') {
      __cliCtx.LD.teamAgeSort = 'legionSharePct';
      __cliCtx.LD.teamAgeDir = 'desc';
    }
    void pgLeaders(app);
  });
  app.querySelectorAll('[data-team-round]').forEach((b: any) => b.onclick = () => { __cliCtx.LD.teamRound = b.dataset.teamRound || 'all'; void pgLeaders(app); });
  app.querySelectorAll('[data-ta-sort]').forEach((th: any) => th.onclick = () => {
    const key = th.dataset.taSort || 'avgAge';
    if (__cliCtx.LD.teamAgeSort === key) {
      __cliCtx.LD.teamAgeDir = __cliCtx.LD.teamAgeDir === 'asc' ? 'desc' : 'asc';
    } else {
      __cliCtx.LD.teamAgeSort = key;
      __cliCtx.LD.teamAgeDir = (key === 'team' || key === 'avgAge' || key === 'rosterAvgAge' || key === 'youngestRoundAge' || key === 'avgStartAge' || key === 'overallAvgAge') ? 'asc' : 'desc';
    }
    void pgLeaders(app);
  });
  app.querySelectorAll('[data-s]').forEach((b: any) => b.onclick = () => { __cliCtx.LD.sort = b.dataset.s; void pgLeaders(app); });
  app.querySelectorAll('[data-fp-all-comps]').forEach((b: any) => b.onclick = () => { __cliCtx.LD.fpAll = !__cliCtx.LD.fpAll; void pgLeaders(app); });
  app.querySelectorAll('[data-ai-reselect]').forEach((aiReselectBtn: any) => {
    aiReselectBtn.onclick = async () => {
      const targetComp = aiReselectBtn.dataset.aiComp || __cliCtx.LD.comp;
      const targetRound = aiReselectBtn.dataset.aiRound || __cliCtx.LD.round;
      const prevTxt = aiReselectBtn.textContent;
      aiReselectBtn.disabled = true;
      aiReselectBtn.textContent = 'Нейросеть анализирует тур…';
      try {
        await __cliCtx.api('/awards/round/ai', { comp: targetComp, round: targetRound });
      } catch (err: any) {
        console.warn('Round AI reselect error:', err);
      } finally {
        if (aiReselectBtn.isConnected) {
          aiReselectBtn.disabled = false;
          aiReselectBtn.textContent = prevTxt;
        }
        await pgLeaders(app);
      }
    };
  });
  app.querySelectorAll('[data-ai-month-reselect]').forEach((btn: any) => {
    btn.onclick = async () => {
      const targetComp = btn.dataset.aiComp || __cliCtx.LD.comp;
      const targetMonth = btn.dataset.aiMonth || __cliCtx.LD.month;
      const prevTxt = btn.textContent;
      btn.disabled = true;
      btn.textContent = 'Нейросеть анализирует месяц…';
      try {
        await __cliCtx.api('/awards/month/ai', { comp: targetComp, month: targetMonth, isSeason: false });
      } catch (err: any) {
        console.warn('Month AI reselect error:', err);
      } finally {
        if (btn.isConnected) {
          btn.disabled = false;
          btn.textContent = prevTxt;
        }
        await pgLeaders(app);
      }
    };
  });
  app.querySelectorAll('[data-ai-season-reselect]').forEach((btn: any) => {
    btn.onclick = async () => {
      const targetComp = btn.dataset.aiComp || __cliCtx.LD.comp;
      const prevTxt = btn.textContent;
      btn.disabled = true;
      btn.textContent = 'Нейросеть анализирует сезон…';
      try {
        await __cliCtx.api('/awards/month/ai', { comp: targetComp, isSeason: true });
      } catch (err: any) {
        console.warn('Season AI reselect error:', err);
      } finally {
        if (btn.isConnected) {
          btn.disabled = false;
          btn.textContent = prevTxt;
        }
        await pgLeaders(app);
      }
    };
  });

  if (advStatsMod) {
    const advHost = app.querySelector('#ld_adv_host');
    if (advHost) {
      const advHelpers = {
        api: __cliCtx.api,
        e: __cliCtx.e,
        fmtD: __cliCtx.fmtD,
        compName: (id: any) => (__cliCtx.S.st?.comps || []).find((c: any) => c.id === id)?.name || id
      };
      if (__cliCtx.LD.tab === 'analytics') await advStatsMod.renderAnalyticsTab(advHost, __cliCtx.LD.comp, advHelpers);
      else if (__cliCtx.LD.tab === 'var_esk') await advStatsMod.renderVarEskTab(advHost, __cliCtx.LD.comp, advHelpers);
      else if (__cliCtx.LD.tab === 'attendance') await advStatsMod.renderAttendanceTab(advHost, __cliCtx.LD.comp, advHelpers);
      else if (__cliCtx.LD.tab === 'records') await advStatsMod.renderRecordsTab(advHost, __cliCtx.LD.comp, advHelpers);
    }
  }

  if (__cliCtx.LD.tab === 'peoples' && stadiumActMod) {
    const peoplesHost = app.querySelector('#ld_peoples_host');
    if (peoplesHost) {
      const isNonLeague = ['cup', 'media_cup', 'friendly_match'].includes(__cliCtx.LD.comp);
      const prShowAll = __cliCtx.LD.peoplesAll || isNonLeague;
      await stadiumActMod.renderPeoplesRatingPanel(peoplesHost, {
        embeddedInLeaders: true,
        comp: prShowAll ? '' : __cliCtx.LD.comp,
        compTitle: prShowAll ? 'Все лиги' : (currentCompObj?.name || __cliCtx.LD.comp),
        showAllComps: prShowAll,
        canToggleAll: !isNonLeague,
        onToggleAllComps: () => { __cliCtx.LD.peoplesAll = !__cliCtx.LD.peoplesAll; pgLeaders(app); }
      });
    }
  }
}
}
