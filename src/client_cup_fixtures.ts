// Cup bracket, cup view, league table & fixtures pages
// Extracted from src/app_client.js and migrated to TypeScript.
export function registerClientCupFixtures(__cliCtx: any) {
  Object.defineProperties(__cliCtx, {
    pgFixtures: { enumerable: true, configurable: true, get: () => pgFixtures },
    pgTable: { enumerable: true, configurable: true, get: () => pgTable }
  });

let CUP_LAST_LIST_TAB = 'groups';
let CUP_BRACKET_SCOPE = 'all'; 
function renderCupBracketHtml(cupData: any) {
  const st = cupData.state || {};
  const fx = Array.isArray(cupData.fixtures) ? cupData.fixtures : [];
  const groups = st.rplGroups || {};

  const teamsMap = new Map();
  const regTeam = (obj: any) => {
    if (!obj || !obj.id) return;
    const prev = teamsMap.get(obj.id) || {};
    teamsMap.set(obj.id, {
      id: obj.id,
      name: obj.name || prev.name || __cliCtx.teamName(obj.id),
      logo: obj.logo || prev.logo || __cliCtx.teamLogo(obj.id) || ''
    });
  };
  (__cliCtx.S.st?.teams || []).forEach(regTeam);
  (cupData.teams || []).forEach(regTeam);
  ['A', 'B', 'C', 'D'].forEach((gid: any) => {
    (groups[gid]?.table || []).forEach(regTeam);
  });

  const getTeam = (id: any) => {
    if (!id) return null;
    if (teamsMap.has(id)) return teamsMap.get(id);
    const n = __cliCtx.teamName(id);
    if (n && n !== '?') {
      return { id, name: n, logo: __cliCtx.teamLogo(id) || '' };
    }
    return null;
  };

  const fmtWhen = (f: any) => {
    if (!f) return '';
    const ti = __cliCtx.formatMatchTime(f);
    if (f.status === 'live') return `LIVE${ti.timeStr ? ' · ' + ti.timeStr : ''}`;
    if (f.status === 'done') return ti.dateStr || '';
    return [ti.dateStr, ti.timeStr].filter(Boolean).join(' · ');
  };

  const singleMatchWinner = (f: any) => {
    if (!f || f.status !== 'done') return null;
    if (f.tech?.winner === 'home') return f.home;
    if (f.tech?.winner === 'away') return f.away;
    const hg = Number(f.hg ?? 0);
    const ag = Number(f.ag ?? 0);
    if (hg > ag) return f.home;
    if (ag > hg) return f.away;
    if (f.pen) {
      if (f.pen.winner === 'home') return f.home;
      if (f.pen.winner === 'away') return f.away;
      if (Number(f.pen.hg ?? 0) > Number(f.pen.ag ?? 0)) return f.home;
      if (Number(f.pen.ag ?? 0) > Number(f.pen.hg ?? 0)) return f.away;
    }
    return null;
  };

  const groupRowSlot = (gid: any, posIdx: any) => {
    const row = groups[gid]?.table?.[posIdx];
    const seed = `${gid}${posIdx + 1}`;
    if (!row) return { team: null, seed, placeholder: `Место ${posIdx + 1} гр. ${gid}` };
    return { team: getTeam(row.id) || { id: row.id, name: row.name, logo: row.logo || __cliCtx.teamLogo(row.id) || '' }, seed, placeholder: `${seed} · ${row.name}` };
  };

  const pickTieFixtures = (stageFx: any, tieId: any, pairIndex: any, fallbackPairNum: any) => {
    const byTie = stageFx.filter((f: any) => f.tieId === tieId);
    if (byTie.length) {
      return [...byTie].sort((a: any, b: any) => (Number(a.leg) || Number(a.round) || 0) - (Number(b.leg) || Number(b.round) || 0) || String(a.date || '').localeCompare(String(b.date || '')));
    }
    if (fallbackPairNum) {
      const byLbl = stageFx.filter((f: any) => (f.label || '').includes(`Пара ${fallbackPairNum}`));
      if (byLbl.length) {
        return [...byLbl].sort((a: any, b: any) => (Number(a.leg) || Number(a.round) || 0) - (Number(b.leg) || Number(b.round) || 0) || String(a.date || '').localeCompare(String(b.date || '')));
      }
    }
    const grouped: any = [];
    const seenKeys = new Map();
    const sorted = [...stageFx].sort((a: any, b: any) => (Number(a.round) || 0) - (Number(b.round) || 0) || String(a.date || '').localeCompare(String(b.date || '')));
    for (const f of sorted) {
      const key = [f.home || '', f.away || ''].sort().join('|');
      if (!seenKeys.has(key)) {
        seenKeys.set(key, grouped.length);
        grouped.push([]);
      }
      grouped[seenKeys.get(key)].push(f);
    }
    return grouped[pairIndex] || [];
  };

  const resolveTwoLegTie = (legs: any, slot1: any, slot2: any, stageTitle: any) => {
    const sorted = [...(legs || [])].sort((a: any, b: any) => (Number(a.leg) || Number(a.round) || 0) - (Number(b.leg) || Number(b.round) || 0) || String(a.date || '').localeCompare(String(b.date || '')));
    const leg1 = sorted[0] || null;
    const leg2 = sorted[1] || null;
    const hasFixtures = sorted.length > 0;

    const t1Id = (leg2 && leg2.home) || (leg1 && leg1.away) || slot1?.team?.id || null;
    const t2Id = (leg2 && leg2.away) || (leg1 && leg1.home) || slot2?.team?.id || null;
    const team1 = t1Id ? getTeam(t1Id) : (slot1?.team || null);
    const team2 = t2Id ? getTeam(t2Id) : (slot2?.team || null);

    let hasAnyScore = false;
    let agg1 = 0;
    let agg2 = 0;
    for (const lf of sorted) {
      if (lf && (lf.status === 'done' || lf.status === 'live') && lf.hg !== null && lf.hg !== undefined && lf.ag !== null && lf.ag !== undefined) {
        hasAnyScore = true;
        if (lf.home === t1Id) agg1 += Number(lf.hg || 0);
        else if (lf.away === t1Id) agg1 += Number(lf.ag || 0);
        if (lf.home === t2Id) agg2 += Number(lf.hg || 0);
        else if (lf.away === t2Id) agg2 += Number(lf.ag || 0);
      }
    }

    let winnerId: any = null;
    if (leg1 && leg2 && leg1.status === 'done' && leg2.status === 'done') {
      if (leg2.tech?.winner === 'home') winnerId = leg2.home;
      else if (leg2.tech?.winner === 'away') winnerId = leg2.away;
      else if (agg1 > agg2) winnerId = t1Id;
      else if (agg2 > agg1) winnerId = t2Id;
      else if (leg2.pen) {
        if (leg2.pen.winner === 'home') winnerId = leg2.home;
        else if (leg2.pen.winner === 'away') winnerId = leg2.away;
        else if (Number(leg2.pen.hg ?? 0) > Number(leg2.pen.ag ?? 0)) winnerId = leg2.home;
        else if (Number(leg2.pen.ag ?? 0) > Number(leg2.pen.hg ?? 0)) winnerId = leg2.away;
      }
    } else if (leg1 && leg1.status === 'done' && leg1.tech?.winner && !leg2) {
      winnerId = leg1.tech.winner === 'home' ? leg1.home : leg1.away;
    }

    const legBadge = (lf: any, num: any) => {
      if (!lf) return '';
      if (lf.status === 'done' || lf.status === 'live') {
        const s1 = lf.home === t1Id ? lf.hg : lf.ag;
        const s2 = lf.home === t2Id ? lf.hg : lf.ag;
        return `${num}-й: ${s1}:${s2}`;
      }
      return `${num}-й: ${fmtWhen(lf)}`;
    };

    const penText = leg2?.pen ? ` · пен. ${leg2.pen.hg}:${leg2.pen.ag}` : '';
    const isLive = sorted.some((lf: any) => lf?.status === 'live');
    const isDone = Boolean(winnerId);

    const statusLabel = isLive
      ? 'LIVE'
      : (isDone ? 'Завершён' : (hasFixtures ? '2 матча' : 'Прогноз'));

    const footParts: any = [];
    if (leg1) footParts.push(legBadge(leg1, 1));
    if (leg2) footParts.push(legBadge(leg2, 2));
    const footInfo = hasFixtures
      ? `${footParts.join(' · ')}${penText}`
      : 'По итогам группового этапа';

    const links = sorted.length === 2
      ? `<span style="display:inline-flex;gap:8px"><a href="#/match/${sorted[0].id}">М1</a><a href="#/match/${sorted[1].id}">М2</a></span>`
      : (sorted[0] ? `<a href="#/match/${sorted[0].id}">Матч →</a>` : '');

    const loserId = winnerId ? (winnerId === t1Id ? t2Id : t1Id) : null;
    return {
      title: stageTitle,
      statusLabel,
      projected: !hasFixtures,
      team1,
      team2,
      seed1: slot1?.seed || '',
      seed2: slot2?.seed || '',
      placeholder1: slot1?.placeholder || 'Ожидается',
      placeholder2: slot2?.placeholder || 'Ожидается',
      score1: hasAnyScore ? String(agg1) : '—',
      score2: hasAnyScore ? String(agg2) : '—',
      winnerId,
      loserId,
      footInfo,
      linksHtml: links
    };
  };

  const resolveSingleMatch = (f: any, slot1: any, slot2: any, stageTitle: any, opts: any = {}) => {
    const t1Id = f?.home || slot1?.team?.id || null;
    const t2Id = f?.away || slot2?.team?.id || null;
    const team1 = t1Id ? getTeam(t1Id) : (slot1?.team || null);
    const team2 = t2Id ? getTeam(t2Id) : (slot2?.team || null);
    const hasScore = f && (f.status === 'done' || f.status === 'live') && f.hg !== null && f.hg !== undefined && f.ag !== null && f.ag !== undefined;
    const winnerId = singleMatchWinner(f);
    const isDone = Boolean(winnerId);
    const isLive = f?.status === 'live';

    const statusLabel = opts.isSuperfinal
      ? (isLive ? 'LIVE · Лужники' : (isDone ? 'Завершён · Лужники' : 'Лужники · 1 матч'))
      : (isLive ? 'LIVE' : (isDone ? 'Завершён' : (f ? '1 матч' : 'Прогноз')));

    const penText = f?.pen ? ` · пен. ${f.pen.hg}:${f.pen.ag}` : '';
    const footInfo = f
      ? `${fmtWhen(f)}${penText}`
      : (opts.fallbackNote || 'Ожидается по итогам этапа');

    const linksHtml = f ? `<a href="#/match/${f.id}">${f.status === 'done' ? 'Протокол →' : 'Матч →'}</a>` : '';

    return {
      title: stageTitle,
      statusLabel,
      projected: !f,
      isSuperfinal: Boolean(opts.isSuperfinal),
      team1,
      team2,
      seed1: slot1?.seed || '',
      seed2: slot2?.seed || '',
      placeholder1: slot1?.placeholder || 'Ожидается',
      placeholder2: slot2?.placeholder || 'Ожидается',
      score1: hasScore ? String(f.hg) : '—',
      score2: hasScore ? String(f.ag) : '—',
      winnerId,
      footInfo,
      linksHtml
    };
  };

  const renderNode = (node: any) => {
    const r1Cls = node.winnerId
      ? (node.team1 && node.winnerId === node.team1.id ? 'is-win' : 'is-loss')
      : (!node.team1 ? 'is-tbd' : '');
    const r2Cls = node.winnerId
      ? (node.team2 && node.winnerId === node.team2.id ? 'is-win' : 'is-loss')
      : (!node.team2 ? 'is-tbd' : '');

    const rowHtml = (team: any, seed: any, placeholder: any, score: any, cls: any, isWin: any) => {
      const clickableAttr = team?.id ? `data-open-team-stats="${__cliCtx.e(team.id)}" style="cursor:pointer" title="Статистика клуба ${__cliCtx.e(team.name)}"` : '';
      const logoHtml = team?.logo
        ? `<img class="cup-node-logo" src="${__cliCtx.e(team.logo)}" alt="" loading="lazy" onerror="this.style.display='none'"/>`
        : '';
      const seedHtml = seed && !team ? `<span class="cup-node-seed">${__cliCtx.e(seed)}</span>` : (seed && node.projected ? `<span class="cup-node-seed">${__cliCtx.e(seed)}</span>` : '');
      const nameTxt = team ? `${isWin ? '✓ ' : ''}${team.name}` : placeholder;
      return `<div class="cup-node-row ${cls}" ${clickableAttr}>
        ${logoHtml}
        ${seedHtml}
        <span class="cup-node-name">${__cliCtx.e(nameTxt)}</span>
        <span class="cup-node-score">${__cliCtx.e(score)}</span>
      </div>`;
    };

    const winnerTeam = node.winnerId ? getTeam(node.winnerId) : null;
    const champBar = node.isSuperfinal && winnerTeam
      ? `<div class="cup-node-champ">🏆 Обладатель Кубка: ${__cliCtx.e(winnerTeam.name)}</div>`
      : '';

    return `<div class="cup-node${node.projected ? ' is-projected' : ''}${node.isSuperfinal ? ' is-superfinal' : ''}">
      <div class="cup-node-head">
        <span>${__cliCtx.e(node.title)}</span>
        <span>${__cliCtx.e(node.statusLabel)}</span>
      </div>
      ${rowHtml(node.team1, node.seed1, node.placeholder1, node.score1, r1Cls, node.winnerId && node.team1 && node.winnerId === node.team1.id)}
      ${rowHtml(node.team2, node.seed2, node.placeholder2, node.score2, r2Cls, node.winnerId && node.team2 && node.winnerId === node.team2.id)}
      <div class="cup-node-foot">
        <span class="cup-node-name" title="${__cliCtx.e(node.footInfo)}">${__cliCtx.e(node.footInfo)}</span>
        ${node.linksHtml || ''}
      </div>
      ${champBar}
    </div>`;
  };

  // --- Standings projection & RPL Path fixtures ---
  const rplGroupFx = fx.filter((f: any) => f.cupPath === 'rpl_group');
  const rplGroupsDone = rplGroupFx.length >= 48 && rplGroupFx.every((f: any) => f.status === 'done');

  const r16Fx = fx.filter((f: any) => f.cupStage === 'rpl_playoff_r16');
  const qfFx = fx.filter((f: any) => f.cupStage === 'rpl_playoff_qf');
  const sfFx = fx.filter((f: any) => f.cupStage === 'rpl_playoff_sf');

  const r16Pairings = Array.isArray(st.playoffRpl?.r16Pairings) ? st.playoffRpl.r16Pairings : [];
  const r16Nodes = ['A', 'B', 'C', 'D'].map((wg: any, idx: any) => {
    const p = r16Pairings[idx];
    const slotA = groupRowSlot(p?.winGroup || wg, 0);
    const slotB = p?.runnerGroup
      ? groupRowSlot(p.runnerGroup, 1)
      : { team: null, seed: '2*', placeholder: `2-е место (не гр. ${wg}, жребий)` };
    const tieTitle = p?.runnerGroup
      ? `1/8 · Пара ${idx + 1} (1${p.winGroup}—2${p.runnerGroup})`
      : `1/8 · Пара ${idx + 1}`;
    return resolveTwoLegTie(pickTieFixtures(r16Fx, `r16_${idx + 1}`, idx, idx + 1), slotA, slotB, tieTitle);
  });

  const slotFromWinner = (winnerId: any, fallbackText: any) => {
    const team = winnerId ? getTeam(winnerId) : null;
    return { team, seed: '', placeholder: fallbackText };
  };

  const qfNodes = [
    resolveTwoLegTie(
      pickTieFixtures(qfFx, 'qf_1', 0, 1),
      slotFromWinner(r16Nodes[0].winnerId, 'Победитель 1/8 (1)'),
      slotFromWinner(r16Nodes[1].winnerId, 'Победитель 1/8 (2)'),
      '1/4 · Пара 1'
    ),
    resolveTwoLegTie(
      pickTieFixtures(qfFx, 'qf_2', 1, 2),
      slotFromWinner(r16Nodes[2].winnerId, 'Победитель 1/8 (3)'),
      slotFromWinner(r16Nodes[3].winnerId, 'Победитель 1/8 (4)'),
      '1/4 · Пара 2'
    )
  ];

  const rplFinalNode = resolveTwoLegTie(
    pickTieFixtures(sfFx, 'sf_1', 0, null),
    slotFromWinner(qfNodes[0].winnerId, 'Победитель 1/4 (1)'),
    slotFromWinner(qfNodes[1].winnerId, 'Победитель 1/4 (2)'),
    'Финал Пути РПЛ'
  );

  // --- Regions Path Qualifying & Playoff ---
  const qualFx = fx.filter((f: any) => f.cupPath === 'regions_qual');
  const r6DoneWinners = qualFx
    .filter((f: any) => Number(f.qualRound) === 6 && f.status === 'done')
    .map(singleMatchWinner)
    .filter(Boolean);

  const sortRegFx = (list: any) => [...list].sort((a: any, b: any) => (Number(a.pos) || 0) - (Number(b.pos) || 0) || String(a.date || '').localeCompare(String(b.date || '')) || String(a.id || '').localeCompare(String(b.id || '')));
  const regR16Fx = sortRegFx(fx.filter((f: any) => f.cupStage === 'regions_r16'));
  const regR16P2Fx = sortRegFx(fx.filter((f: any) => f.cupStage === 'regions_r16_p2'));
  const regQfFx = sortRegFx(fx.filter((f: any) => f.cupStage === 'regions_qf'));
  const regSfFx = sortRegFx(fx.filter((f: any) => f.cupStage === 'regions_sf'));
  const regFinalFx = sortRegFx(fx.filter((f: any) => f.cupStage === 'regions_final'));

  const isLegacyRegionsTree = regFinalFx.length > 0 && regR16P2Fx.length === 0 && regSfFx.length === 0;

  const regThirdSeeds = ['A', 'B', 'C', 'D'].map((gid: any) => groupRowSlot(gid, 2));
  const regR16Nodes = [0, 1, 2, 3].map((idx: any) => {
    const r6WinSlot = r6DoneWinners[idx]
      ? { team: getTeam(r6DoneWinners[idx]), seed: 'Р6', placeholder: 'Победитель 6-го раунда' }
      : { team: null, seed: 'Р6', placeholder: `Победитель 6-го раунда (${idx + 1})` };
    return resolveSingleMatch(
      regR16Fx[idx] || null,
      r6WinSlot,
      regThirdSeeds[idx],
      isLegacyRegionsTree ? `1/8 Регионов · ${idx + 1}` : `1/8 · Этап 1 (${idx + 1})`,
      { fallbackNote: 'Победитель Р6 против 3-го места гр. РПЛ' }
    );
  });

  const matchByTeamOrIdx = (list: any, teamId: any, usedSet: any, fallbackIdx: any) => {
    if (teamId) {
      const hit = list.find((f: any) => !usedSet.has(f.id) && (f.home === teamId || f.away === teamId));
      if (hit) {
        usedSet.add(hit.id);
        return hit;
      }
    }
    const fb = list[fallbackIdx];
    if (fb && !usedSet.has(fb.id)) {
      usedSet.add(fb.id);
      return fb;
    }
    return list.find((f: any) => !usedSet.has(f.id)) || null;
  };

  const usedRegP2 = new Set();
  const regR16P2Nodes = [0, 1, 2, 3].map((idx: any) => {
    const wId = regR16Nodes[idx].winnerId;
    const fxMatch = matchByTeamOrIdx(regR16P2Fx, wId, usedRegP2, idx);
    return resolveSingleMatch(
      fxMatch,
      slotFromWinner(wId, `Победитель 1/8 Рег (${idx + 1})`),
      { team: null, seed: 'РПЛ', placeholder: 'Проигравший 1/8 РПЛ (жребий)' },
      `1/8 · Этап 2 (${idx + 1})`,
      { fallbackNote: 'Победитель 1/8 Рег vs проигравший 1/8 РПЛ' }
    );
  });

  const regBaseQuarterSource = isLegacyRegionsTree ? regR16Nodes : regR16P2Nodes;
  const regQfNodes = [
    resolveSingleMatch(
      regQfFx[0] || null,
      slotFromWinner(regBaseQuarterSource[0].winnerId, isLegacyRegionsTree ? 'Победитель 1/8 (1)' : 'Победитель Этапа 2 (1)'),
      slotFromWinner(regBaseQuarterSource[1].winnerId, isLegacyRegionsTree ? 'Победитель 1/8 (2)' : 'Победитель Этапа 2 (2)'),
      '1/4 Регионов · 1'
    ),
    resolveSingleMatch(
      regQfFx[1] || null,
      slotFromWinner(regBaseQuarterSource[2].winnerId, isLegacyRegionsTree ? 'Победитель 1/8 (3)' : 'Победитель Этапа 2 (3)'),
      slotFromWinner(regBaseQuarterSource[3].winnerId, isLegacyRegionsTree ? 'Победитель 1/8 (4)' : 'Победитель Этапа 2 (4)'),
      '1/4 Регионов · 2'
    )
  ];

  const usedRegSf = new Set();
  const regSfNodes = [0, 1].map((idx: any) => {
    const wId = regQfNodes[idx].winnerId;
    const fxMatch = matchByTeamOrIdx(regSfFx, wId, usedRegSf, idx);
    return resolveSingleMatch(
      fxMatch,
      slotFromWinner(wId, `Победитель 1/4 (${idx + 1})`),
      { team: null, seed: 'РПЛ', placeholder: 'Проигравший 1/4 РПЛ (жребий)' },
      `1/2 Регионов · ${idx + 1}`,
      { fallbackNote: 'Победитель 1/4 Рег vs проигравший 1/4 РПЛ' }
    );
  });

  const regFinalSource = isLegacyRegionsTree ? regQfNodes : regSfNodes;
  const regFinalNode = resolveSingleMatch(
    regFinalFx[0] || null,
    slotFromWinner(regFinalSource[0].winnerId, isLegacyRegionsTree ? 'Победитель 1/4 (1)' : 'Победитель 1/2 (1)'),
    slotFromWinner(regFinalSource[1].winnerId, isLegacyRegionsTree ? 'Победитель 1/4 (2)' : 'Победитель 1/2 (2)'),
    'Финал Пути регионов'
  );

  // --- Superfinal ---
  const superFx = fx.find((f: any) => f.cupStage === 'superfinal' || f.cupPath === 'superfinal' || (f.label || '').includes('Суперфинал')) || null;
  const superFinalNode = resolveSingleMatch(
    superFx,
    slotFromWinner(rplFinalNode.winnerId, 'Победитель Пути РПЛ'),
    slotFromWinner(regFinalNode.winnerId, 'Победитель Пути регионов'),
    'Суперфинал Кубка',
    { isSuperfinal: true, fallbackNote: st.finalDate ? `${__cliCtx.fmtD(st.finalDate)} · Лужники` : '6 июня · БСА «Лужники»' }
  );

  const showRpl = CUP_BRACKET_SCOPE !== 'regions';
  const showReg = CUP_BRACKET_SCOPE !== 'rpl';

  const renderTreeColumns = (r16List: any, qfList: any, finNode: any, pathTitle: any, pathSub: any, colLabels: any) => `
    <div class="cup-br-path-block">
      <div class="cup-br-path-title">
        <span>${pathTitle}</span>
        <span class="cup-br-path-sub">${pathSub}</span>
      </div>
      <div class="cup-br-cols-head">
        ${colLabels.map((lbl: any) => `<div class="cup-br-col-label">${__cliCtx.e(lbl)}</div>`).join('')}
      </div>
      <div class="cup-br-tree">
        <div class="cup-br-round">
          <div class="cup-br-pair">
            <div class="cup-br-slot">${renderNode(r16List[0])}</div>
            <div class="cup-br-slot">${renderNode(r16List[1])}</div>
          </div>
          <div class="cup-br-pair">
            <div class="cup-br-slot">${renderNode(r16List[2])}</div>
            <div class="cup-br-slot">${renderNode(r16List[3])}</div>
          </div>
        </div>
        <div class="cup-br-round">
          <div class="cup-br-pair">
            <div class="cup-br-slot">${renderNode(qfList[0])}</div>
            <div class="cup-br-slot">${renderNode(qfList[1])}</div>
          </div>
        </div>
        <div class="cup-br-round">
          <div class="cup-br-single-col">
            <div class="cup-br-slot">${renderNode(finNode)}</div>
          </div>
        </div>
      </div>
    </div>`;

  const renderRegionsDoubleElimTree = () => `
    <div class="cup-br-path-block">
      <div class="cup-br-path-title">
        <span>🌍 Путь регионов</span>
        <span class="cup-br-path-sub">Плей-офф на вылет (1 матч) · с выбывшими из 1/8 и 1/4 Пути РПЛ</span>
      </div>
      <div class="cup-br-cols-head">
        ${['1/8 · Этап 1', '1/8 · Этап 2 (с РПЛ)', '1/4 финала', '1/2 финала (с РПЛ)', 'Финал Пути регионов'].map((lbl: any) => `<div class="cup-br-col-label">${__cliCtx.e(lbl)}</div>`).join('')}
      </div>
      <div class="cup-br-tree">
        <div class="cup-br-round">
          <div class="cup-br-pass-col">
            ${regR16Nodes.map((n: any) => `<div class="cup-br-slot">${renderNode(n)}</div>`).join('')}
          </div>
        </div>
        <div class="cup-br-round">
          <div class="cup-br-pair">
            <div class="cup-br-slot">${renderNode(regR16P2Nodes[0])}</div>
            <div class="cup-br-slot">${renderNode(regR16P2Nodes[1])}</div>
          </div>
          <div class="cup-br-pair">
            <div class="cup-br-slot">${renderNode(regR16P2Nodes[2])}</div>
            <div class="cup-br-slot">${renderNode(regR16P2Nodes[3])}</div>
          </div>
        </div>
        <div class="cup-br-round">
          <div class="cup-br-pass-col">
            <div class="cup-br-slot">${renderNode(regQfNodes[0])}</div>
            <div class="cup-br-slot">${renderNode(regQfNodes[1])}</div>
          </div>
        </div>
        <div class="cup-br-round">
          <div class="cup-br-pair">
            <div class="cup-br-slot">${renderNode(regSfNodes[0])}</div>
            <div class="cup-br-slot">${renderNode(regSfNodes[1])}</div>
          </div>
        </div>
        <div class="cup-br-round">
          <div class="cup-br-single-col">
            <div class="cup-br-slot">${renderNode(regFinalNode)}</div>
          </div>
        </div>
      </div>
    </div>`;

  // --- Qualifying rounds 1..6 ---
  let qualHtml = '';
  if (showReg && qualFx.length) {
    const qualRoundsMap = new Map();
    for (const f of qualFx) {
      const qr = Number(f.qualRound) || 0;
      const key = qr > 0 ? `r_${qr}` : (f.label || 'Отборочный раунд');
      if (!qualRoundsMap.has(key)) {
        qualRoundsMap.set(key, { order: qr || 99, title: qr > 0 ? `${qr}-й раунд` : (f.label || 'Раунд'), matches: [] });
      }
      qualRoundsMap.get(key).matches.push(f);
    }
    const qualCols = [...qualRoundsMap.values()].sort((a: any, b: any) => a.order - b.order);
    qualHtml = `
    <div class="cup-qual-section">
      <div class="cup-br-path-title" style="margin-bottom:10px">
        <span>🌍 Отборочные раунды Пути регионов</span>
        <span class="cup-br-path-sub">На вылет · 1 матч (раунды 1–6 выводят 4 клуба в весеннюю 1/8 финала)</span>
      </div>
      <div class="cup-qual-grid">
        ${qualCols.map((col: any) => {
          const sortedM = [...col.matches].sort((a: any, b: any) => String(a.date || '').localeCompare(String(b.date || '')) || String(a.id || '').localeCompare(String(b.id || '')));
          return `<div class="cup-qual-col">
            <div class="cup-qual-col-head">
              <span>${__cliCtx.e(col.title)}</span>
              <span class="muted" style="font-weight:500">${sortedM.length} м.</span>
            </div>
            ${sortedM.map((mf: any) => renderNode(resolveSingleMatch(mf, null, null, col.title))).join('')}
          </div>`;
        }).join('')}
      </div>
    </div>`;
  }

  const stageNote = r16Fx.length
    ? 'Весенний плей-офф сформирован · пунктиром отмечены незавершённые пары'
    : (rplGroupsDone
        ? 'Групповой этап завершён · пары готовы к старту весеннего плей-офф'
        : 'Предварительный посев по текущим таблицам групп A–D (обновляется после каждого тура)');

  return `
  <div class="panel" style="margin-top:12px">
    <div class="cup-br-toolbar">
      <div class="cup-br-scope" role="group" aria-label="Путь турнира">
        <button type="button" class="${CUP_BRACKET_SCOPE === 'all' ? 'on' : ''}" data-cup-bscope="all">Вся сетка</button>
        <button type="button" class="${CUP_BRACKET_SCOPE === 'rpl' ? 'on' : ''}" data-cup-bscope="rpl">🏆 Путь РПЛ</button>
        <button type="button" class="${CUP_BRACKET_SCOPE === 'regions' ? 'on' : ''}" data-cup-bscope="regions">🌍 Путь регионов</button>
      </div>
      <div class="cup-br-meta">
        <span>${__cliCtx.e(stageNote)}</span>
      </div>
    </div>

    <div class="cup-br-scroll">
      <div class="cup-br-board">
        <div class="cup-br-paths">
          ${showRpl ? renderTreeColumns(r16Nodes, qfNodes, rplFinalNode, '🏆 Путь РПЛ', 'Двухматчевые противостояния · случайная жеребьёвка 1/8', ['1/8 финала (жребий)', '1/4 финала', 'Финал Пути РПЛ']) : ''}
          ${showReg ? (isLegacyRegionsTree
            ? renderTreeColumns(regR16Nodes, regQfNodes, regFinalNode, '🌍 Путь регионов', 'Плей-офф на вылет (1 матч)', ['1/8 финала', '1/4 финала', 'Финал Пути регионов'])
            : renderRegionsDoubleElimTree()) : ''}
        </div>
        <div class="cup-br-convergence">
          <div class="cup-br-fork ${CUP_BRACKET_SCOPE === 'all' ? 'dual' : 'single'}"></div>
          <div class="cup-br-final-col">
            <div class="cup-br-col-label" style="margin-bottom:8px">👑 Суперфинал</div>
            ${renderNode(superFinalNode)}
          </div>
        </div>
      </div>
    </div>
    ${qualHtml}
  </div>`;
}
function renderCupView(cupData: any) {
  const st = cupData.state || {};
  const fx = Array.isArray(cupData.fixtures) ? cupData.fixtures : [];
  const groups = st.rplGroups || {};
  const isBracket = __cliCtx.CUP_TAB === 'bracket';

  let body = '';
  if (isBracket) {
    body = renderCupBracketHtml(cupData);
  } else if (__cliCtx.CUP_TAB === 'groups') {
    const hasGroups = ['A', 'B', 'C', 'D'].some((gid: any) => groups[gid] && (groups[gid].table?.length || groups[gid].teams?.length));
    body = hasGroups ? `
    <div class="cup-groups-grid">
      ${['A', 'B', 'C', 'D'].map((gid: any) => {
        const g = groups[gid];
        if (!g) return '';
        const gTeamIds = new Set((g.table || []).map((r: any) => r.id).concat(g.teams || []));
        const gFx = fx.filter((f: any) =>
          f.groupId === gid ||
          f.cupInfo?.group === gid ||
          (f.label || '').includes(`Группа ${gid}`) ||
          (f.cupPath === 'rpl_group' && gTeamIds.has(f.home) && gTeamIds.has(f.away))
        ).sort((a: any, b: any) => (Number(a.round) || 0) - (Number(b.round) || 0) || String(a.date || '').localeCompare(String(b.date || '')));
        return `<div class="cup-group-card">
          <div class="row sp" style="margin-bottom:10px">
            <h3 style="margin:0;display:flex;align-items:center;gap:8px">
              <span class="tag bg" style="font-weight:800;color:var(--deep);border-color:var(--green)">${__cliCtx.e(g.name || `Группа ${gid}`)}</span>
            </h3>
          </div>
          <div class="wrap">
            <table>
              <thead>
                <tr>
                  <th class="l">Клуб</th>
                  <th title="Игры">И</th>
                  <th title="Победы в осн. время (3 очка)">В</th>
                  <th title="Победы по пенальти (2 очка)">ВП</th>
                  <th title="Поражения по пенальти (1 очко)">ПП</th>
                  <th title="Поражения в осн. время (0 очков)">П</th>
                  <th title="Мячи">М</th>
                  <th title="Очки">О</th>
                </tr>
              </thead>
              <tbody>
                ${(g.table || []).map((r: any) => {
                  const zcls = r.pos <= 2 ? 'zone-top' : (r.pos === 3 ? 'zone-playoff' : 'zone-bad');
                  const tLogo = __cliCtx.teamLogo(r.id);
                  return `<tr class="${zcls}">
                    <td class="l">
                      <div class="t-cell team-clickable" data-open-team-stats="${__cliCtx.e(r.id)}" style="cursor:pointer">
                        <span class="pos">${r.pos}</span>
                        ${tLogo ? `<img class="t-logo" src="${tLogo}" alt=""/>` : ''}
                        <span>${__cliCtx.e(r.name)}</span>
                      </div>
                    </td>
                    <td>${r.p}</td>
                    <td>${r.w}</td>
                    <td>${r.wp || 0}</td>
                    <td>${r.lp || 0}</td>
                    <td>${r.l}</td>
                    <td class="muted">${r.gf}:${r.ga}</td>
                    <td><b>${r.pts}</b></td>
                  </tr>`;
                }).join('')}
              </tbody>
            </table>
          </div>
          <div style="margin-top:12px;border-top:1px dashed var(--line);padding-top:8px">
            <div class="small muted" style="font-weight:600;margin-bottom:6px">Матчи группы:</div>
            ${gFx.length ? gFx.map(__cliCtx.fxRow).join('') : '<div class="muted small">Матчи не сыграны</div>'}
          </div>
        </div>`;
      }).join('')}
    </div>` : `<div class="panel"><div class="empty">Группы Пути РПЛ ещё не сформированы. Проведите жеребьёвку Кубка России.</div></div>`;
  } else if (__cliCtx.CUP_TAB === 'regions') {
    const qualFx = fx.filter((f: any) => f.cupPath === 'regions_qual' || f.cupInfo?.path === 'regions' || (f.label || '').includes('Путь регионов'));
    const rounds = [...new Set(qualFx.map((f: any) => f.label || (f.cupInfo?.stage || 'Отборочный раунд')))];
    body = `
    <div class="panel">
      <h3>Матчи раундов Пути регионов</h3>
      ${rounds.length ? rounds.map((rLabel: any) => {
        const list = qualFx.filter((f: any) => (f.label || f.cupInfo?.stage) === rLabel);
        return `<div style="margin-bottom:16px"><h4 style="margin:8px 0 6px;color:var(--deep)">${__cliCtx.e(rLabel)}</h4>${list.map(__cliCtx.fxRow).join('')}</div>`;
      }).join('') : '<div class="empty">Отборочные матчи Пути регионов сформируются при создании сезона.</div>'}
    </div>`;
  } else if (__cliCtx.CUP_TAB === 'playoff') {
    const playFx = fx.filter((f: any) => f.cupPath === 'rpl_playoff' || f.cupPath === 'regions_playoff' || ['r16', 'qf', 'sf', 'playoff'].includes(f.cupInfo?.stage) || (f.label || '').includes('1/8') || (f.label || '').includes('1/4') || (f.label || '').includes('1/2') || (f.label || '').includes('Финал Пути'));
    body = `
    <div class="panel">
      <div class="row sp" style="margin-bottom:10px;gap:8px;flex-wrap:wrap">
        <h3 style="margin:0">Матчи плей-офф</h3>
        <button type="button" class="btn alt sm" data-cup-view="bracket">🌳 Открыть турнирную сетку</button>
      </div>
      ${playFx.length ? playFx.map(__cliCtx.fxRow).join('') : '<div class="empty">Матчи весеннего плей-офф стартуют после завершения группового этапа и 6 раундов Пути регионов.</div>'}
    </div>`;
  } else if (__cliCtx.CUP_TAB === 'final') {
    const finalFx = fx.find((f: any) => f.cupPath === 'superfinal' || f.cupStage === 'superfinal' || f.cupInfo?.stage === 'super_final' || f.cupInfo?.path === 'final' || (f.label || '').includes('Суперфинал'));
    body = `
    <div class="panel score" style="text-align:center;padding:32px 20px">
      <span class="tag gold" style="font-weight:800;letter-spacing:1px;margin-bottom:12px;background:#ffd700;color:#3d2f00">СУПЕРФИНАЛ КУБКА РОССИИ 2026/2027</span>
      <h1 style="color:#fff;margin:10px 0">Победитель Пути РПЛ — Победитель Пути регионов</h1>
      <div style="font-size:16px;color:#d2eedb;margin-bottom:12px">📅 6 июня 2027 года · 🏟️ Москва, БСА «Лужники» (нейтральное поле)</div>
      <div style="margin-bottom:18px"><span class="badge" style="background:#fef3c7;color:#92400e;font-size:12px;font-weight:700;padding:3px 10px;border-radius:999px;border:1px solid #fde047">Все финалы Кубка России проводятся в Лужниках на нейтральном поле</span></div>
      <div style="max-width:540px;margin:0 auto;background:rgba(0,0,0,0.3);padding:14px;border-radius:10px;border:1px solid rgba(255,255,255,0.15)">
        ${finalFx ? __cliCtx.fxRow(finalFx) : '<div style="color:#b8d2c1">Участники Суперфинала определятся по итогам полуфинальных матчей в мае 2027 года. Победитель завоёвывает Хрустальный Кубок России!</div>'}
      </div>
    </div>`;
  }

  return `
  <div class="cup-tabs-bar">
    <div class="tabs cup-tabs">
      ${[
        ['groups', '🏆 Путь РПЛ'],
        ['regions', '🌍 Путь регионов'],
        ['playoff', '⚔️ Плей-офф'],
        ['final', '👑 Финал']
      ].map(([id, title]: any) => `<button type="button" class="${!isBracket && __cliCtx.CUP_TAB === id ? 'on' : ''}" data-cup-tab="${id}">${title}</button>`).join('')}
    </div>
    <div class="cup-view-switch" role="group" aria-label="Режим отображения Кубка">
      <button type="button" class="${!isBracket ? 'on' : ''}" data-cup-view="list">📋 Таблицы и матчи</button>
      <button type="button" class="${isBracket ? 'on' : ''}" data-cup-view="bracket">🌳 Турнирная сетка</button>
    </div>
  </div>
  ${body}`;
}
async function pgTable(app: any, comp: any = 'rpl') {
  const rSeq = __cliCtx.ROUTE_SEQ;
  const currentCompObj = (__cliCtx.S.st?.comps || []).find((c: any) => c.id === comp);
  const title = currentCompObj?.name || 'Таблицы';
  const logoUrl = __cliCtx.compLogo(comp);

  if (comp === 'supercup') {
    const rawList = await __cliCtx.api('/fixtures?comp=supercup&compact=1').catch(() => []);
    if (rSeq !== __cliCtx.ROUTE_SEQ || !app.isConnected) return;
    const f = rawList[0];
    const isDone = f?.status === 'done';
    const isLive = f?.status === 'live';
    const hTeam = (__cliCtx.S.st?.teams || []).find((t: any) => t.id === f?.home);
    const aTeam = (__cliCtx.S.st?.teams || []).find((t: any) => t.id === f?.away);
    const hName = hTeam?.name || f?.homeName || 'Спартак';
    const aName = aTeam?.name || f?.awayName || 'Зенит';
    const hLogo = __cliCtx.teamLogo(f?.home || hTeam?.id);
    const aLogo = __cliCtx.teamLogo(f?.away || aTeam?.id);

    let winnerName = '';
    if (isDone) {
      if (f.hg > f.ag) winnerName = hName;
      else if (f.ag > f.hg) winnerName = aName;
      else if (f.pen) winnerName = f.pen.winner === 'home' || f.pen.hg > f.pen.ag ? hName : aName;
      else winnerName = hName;
    }

    const seasonYear = f?.season ? f.season.split('/')[0] : '2026';

    app.innerHTML = `
    <div class="comp-banner" style="background:linear-gradient(135deg, #4a0408 0%, #7a0c12 50%, #b8161f 100%);color:#fff;border-color:#f5d76e;">
      <div class="sc-banner-row">
        <img src="${logoUrl}" alt="${__cliCtx.e(title)}" class="comp-banner-logo sc-banner-logo" onerror="this.src='/logos/leagues/cup-trophy.svg'"/>
        <div style="min-width:0">
          <h1 class="comp-banner-title" style="color:#fff;display:flex;align-items:center;gap:10px;flex-wrap:wrap">
            Суперкубок России по футболу
            <span style="font-size:12px;background:#f5d76e;color:#5c1015;padding:3px 8px;border-radius:6px;font-weight:800;letter-spacing:.05em">ТРОФЕЙ</span>
          </h1>
          <div class="comp-banner-sub" style="color:#fde68a">Матч открытия сезона · Битва за национальный Суперкубок</div>
        </div>
      </div>
    </div>
    ${__cliCtx.renderCompTabs(comp, 'table')}

    ${winnerName ? `
      <div class="panel sc-winner-panel" style="background:linear-gradient(135deg, #fefce8 0%, #fef08a 100%);border:2px solid #eab308;text-align:center;box-shadow:0 8px 24px rgba(234,179,8,0.2)">
        <div style="font-size:36px;margin-bottom:6px">🏆👑</div>
        <div class="muted small" style="text-transform:uppercase;letter-spacing:.08em;font-weight:700;color:#854d0e">Обладатель Суперкубка России ${__cliCtx.e(seasonYear)}</div>
        <h2 style="font-size:26px;color:#713f12;margin:6px 0 12px;font-family:Unbounded,sans-serif">${__cliCtx.e(winnerName)}</h2>
        <div class="small" style="color:#a16207">Поздравляем клуб и болельщиков с завоеванием первого национального трофея сезона!</div>
      </div>
    ` : ''}

    <div class="panel sc-card-panel" style="border:2px solid var(--line);box-shadow:0 4px 16px rgba(0,0,0,0.04)">
      <div class="row sp" style="margin-bottom:16px;border-bottom:1px solid var(--line);padding-bottom:12px;flex-wrap:wrap;gap:8px">
        <div style="font-weight:700;font-size:16px;display:flex;align-items:center;gap:8px">
          <span>🏆</span> ${__cliCtx.e(f?.label || 'Суперкубок России · Финал')}
        </div>
        <div class="small muted" style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
          <span class="badge" style="background:#fef3c7;color:#92400e;font-size:11px;font-weight:700;padding:2px 8px;border-radius:999px;border:1px solid #fde047">Нейтральное поле</span>
          <span>🏟️ ${__cliCtx.e(f?.stadium || 'Стадион «Нижний Новгород» (г. Нижний Новгород)')}</span>
          <span>·</span>
          <span>📅 ${__cliCtx.e(f?.date || '2026-07-11')} ${__cliCtx.e(f?.time || '17:30')}</span>
        </div>
      </div>

      ${f?.note ? `<div style="font-size:12.5px;color:#854d0e;background:#fefce8;border:1px solid #fde047;border-radius:6px;padding:6px 12px;margin-bottom:14px"><b>Участники турнира:</b> ${__cliCtx.e(f.note)}</div>` : ''}

      <div class="sc-matchup">
        <div class="sc-team-col">
          <img src="${hLogo}" alt="" class="sc-team-logo" onerror="this.style.display='none'">
          <b class="sc-team-name">${__cliCtx.e(hName)}</b>
        </div>

        <div class="sc-center-col">
          ${isDone ? `
            <div class="sc-score-num">
              ${f.hg} : ${f.ag}
            </div>
            ${f.pen ? `<div class="tag" style="background:#fef08a;color:#713f12;font-size:12px;font-weight:700">пенальти ${f.pen.hg} : ${f.pen.ag}</div>` : ''}
            <span class="badge" style="background:#22c55e;color:#fff;font-size:12px">Завершён</span>
          ` : isLive ? `
            <div class="sc-score-num" style="color:#dc2626;display:flex;align-items:center;gap:6px">
              <span class="live-dot"></span> LIVE
            </div>
            <span class="badge warn">Идёт матч</span>
          ` : `
            <div class="sc-vs">VS</div>
            <div style="font-size:13px;color:var(--muted)">17:30 МСК</div>
            <span class="badge">Запланирован</span>
          `}
        </div>

        <div class="sc-team-col">
          <img src="${aLogo}" alt="" class="sc-team-logo" onerror="this.style.display='none'">
          <b class="sc-team-name">${__cliCtx.e(aName)}</b>
          <span class="tag" style="background:#eff6ff;color:#1e40af;font-size:12px">Обладатель Кубка</span>
        </div>
      </div>

      <div style="text-align:center;margin-top:16px;padding-top:14px;border-top:1px solid var(--line)">
        ${f ? `<a class="btn" style="padding:10px 24px;font-size:15px;font-weight:700" href="#/match/${f.id}">
          ${isDone ? '📄 Протокол и обзор матча' : isLive ? '🔴 Прямая трансляция' : '⚡ Перейти к матчу / Симуляция'}
        </a>` : '<div class="muted">Матч генерируется...</div>'}
      </div>
    </div>

    <div class="grid g2" style="margin-top:16px">
      <div class="panel">
        <h3 style="margin:0 0 10px;display:flex;align-items:center;gap:6px"><span>📜</span> Регламент Суперкубка</h3>
        <ul style="margin:0;padding-left:18px;font-size:13.5px;color:var(--muted);line-height:1.6">
          <li><b>Формат:</b> один матч строго на нейтральном поле перед стартом чемпионата РПЛ. Первый Суперкубок сезона 2026/27 проводится в Нижнем Новгороде (Стадион «Нижний Новгород»).</li>
          <li><b>Участники:</b> Чемпион России сезона 2025/26 против Обладателя Кубка России.</li>
          <li><b>Ничья:</b> при равном счёте по истечении 90 минут сразу назначается серия 11-метровых ударов (без дополнительного времени).</li>
          <li><b>Заявка:</b> до 5 замен в 3 слота в игровое время.</li>
        </ul>
      </div>

      <div class="panel">
        <h3 style="margin:0 0 10px;display:flex;align-items:center;gap:6px"><span>⭐</span> Рекордсмены турнира</h3>
        <div style="display:flex;flex-direction:column;gap:6px;font-size:13.5px">
          <div class="row sp" style="padding:6px 0;border-bottom:1px solid var(--line);align-items:center">
            <span style="display:inline-flex;align-items:center;gap:8px">
              <span>🥇</span>
              <img class="t-logo" src="${__cliCtx.teamLogo('Зенит')}" alt="Зенит" style="width:20px;height:20px;object-fit:contain" onerror="this.style.display='none'"/>
              <b>«Зенит» Санкт-Петербург</b>
            </span>
            <b style="color:var(--green)">9 титулов</b>
          </div>
          <div class="row sp" style="padding:6px 0;border-bottom:1px solid var(--line);align-items:center">
            <span style="display:inline-flex;align-items:center;gap:8px">
              <span>🥈</span>
              <img class="t-logo" src="${__cliCtx.teamLogo('ЦСКА')}" alt="ЦСКА" style="width:20px;height:20px;object-fit:contain" onerror="this.style.display='none'"/>
              <b>ЦСКА Москва</b>
            </span>
            <b>7 титулов</b>
          </div>
          <div class="row sp" style="padding:6px 0;border-bottom:1px solid var(--line);align-items:center">
            <span style="display:inline-flex;align-items:center;gap:8px">
              <span>🥉</span>
              <img class="t-logo" src="${__cliCtx.teamLogo('Локомотив')}" alt="Локомотив" style="width:20px;height:20px;object-fit:contain" onerror="this.style.display='none'"/>
              <b>«Локомотив» Москва</b>
            </span>
            <b>3 титула</b>
          </div>
          <div class="row sp" style="padding:6px 0;border-bottom:1px solid var(--line);align-items:center">
            <span style="display:inline-flex;align-items:center;gap:8px">
              <span>⭐</span>
              <img class="t-logo" src="${__cliCtx.teamLogo('Рубин')}" alt="Рубин" style="width:20px;height:20px;object-fit:contain" onerror="this.style.display='none'"/>
              <b>«Рубин» Казань</b>
            </span>
            <b>2 титула</b>
          </div>
          <div class="row sp" style="padding:6px 0;align-items:center">
            <span style="display:inline-flex;align-items:center;gap:8px">
              <span>⭐</span>
              <img class="t-logo" src="${__cliCtx.teamLogo('Спартак')}" alt="Спартак" style="width:20px;height:20px;object-fit:contain" onerror="this.style.display='none'"/>
              <b>«Спартак» Москва</b>
            </span>
            <b>1 титул</b>
          </div>
        </div>
      </div>
    </div>`;

    app.querySelectorAll('[data-nav]').forEach((b: any) => b.onclick = () => location.hash = '#/table/' + b.dataset.nav);
    return;
  }

  if (comp === 'cup') {
    const cupData = await __cliCtx.api('/cup/structure');
    if (rSeq !== __cliCtx.ROUTE_SEQ || !app.isConnected) return;
    app.innerHTML = `
    <div class="comp-banner" style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px;">
      <div style="display:flex;align-items:center;gap:16px;">
        <img src="${logoUrl}" alt="${__cliCtx.e(title)}" class="comp-banner-logo" onerror="this.style.display='none'"/>
        <div>
          <h1 class="comp-banner-title">FONBET Кубок России</h1>
          <div class="comp-banner-sub">Сезон ${__cliCtx.e(__cliCtx.S.st?.season || '2026/27')}</div>
        </div>
      </div>
    </div>
    ${__cliCtx.renderCompTabs(comp, 'table')}
    ${renderCupView(cupData)}`;

    app.querySelectorAll('[data-cup-tab]').forEach((b: any) => b.onclick = () => {
      CUP_LAST_LIST_TAB = b.dataset.cupTab;
      __cliCtx.CUP_TAB = b.dataset.cupTab;
      pgTable(app, 'cup');
    });
    app.querySelectorAll('[data-cup-view]').forEach((b: any) => b.onclick = () => {
      const next = b.dataset.cupView;
      if (next === 'bracket') {
        if (__cliCtx.CUP_TAB !== 'bracket') CUP_LAST_LIST_TAB = __cliCtx.CUP_TAB;
        __cliCtx.CUP_TAB = 'bracket';
      } else {
        __cliCtx.CUP_TAB = CUP_LAST_LIST_TAB || 'groups';
      }
      pgTable(app, 'cup');
    });
    app.querySelectorAll('[data-cup-bscope]').forEach((b: any) => b.onclick = () => {
      CUP_BRACKET_SCOPE = b.dataset.cupBscope;
      pgTable(app, 'cup');
    });
    app.querySelectorAll('[data-nav]').forEach((b: any) => b.onclick = () => location.hash = '#/table/' + b.dataset.nav);
    return;
  }

  if (comp === 'media_cup') {
    const mc = await __cliCtx.api('/media_cup/structure');
    if (rSeq !== __cliCtx.ROUTE_SEQ || !app.isConnected) return;
    const renderStage = (stageTitle: any, list: any) => {
      if (!list || !list.length) return '';
      return `<div class="panel" style="margin-top:16px">
        <h3 style="margin:0 0 10px">${__cliCtx.e(stageTitle)}</h3>
        <div style="display:grid;gap:8px">
          ${list.map((f: any) => `<div class="row sp" style="padding:8px 12px;background:var(--soft);border-radius:8px">
            <span class="small muted">${__cliCtx.e(f.label || '')}</span>
            <div class="row" style="gap:10px;font-weight:600">
              <span>${__cliCtx.e(f.homeName)}</span>
              <span class="badge">${f.status === 'done' ? `${f.hg}:${f.ag}` : 'vs'}</span>
              <span>${__cliCtx.e(f.awayName)}</span>
            </div>
            <a class="btn alt sm" href="#/match/${f.id}">Матч</a>
          </div>`).join('')}
        </div>
      </div>`;
    };
    app.innerHTML = `
    <div class="comp-banner">
      <img src="${logoUrl}" alt="${__cliCtx.e(title)}" class="comp-banner-logo" onerror="this.style.display='none'"/>
      <div>
        <h1 class="comp-banner-title">${__cliCtx.e(title)}</h1>
        <div class="comp-banner-sub">1-е места выходят в 1/4 финала · 2-е и 3-и места играют стыки за плей-офф</div>
      </div>
    </div>
    ${__cliCtx.renderCompTabs(comp, 'table')}
    <div class="cup-groups-grid">
      ${['A', 'B', 'C', 'D'].map((gid: any) => {
        const gRows = mc.groups?.[gid] || [];
        return `<div class="cup-group-card">
          <div class="row sp" style="margin-bottom:10px"><b>Группа ${gid}</b><span class="small muted">${gRows.length} команд</span></div>
          ${gRows.length ? __cliCtx.tableHtml(gRows, { comp: 'media_cup', compact: true }) : '<div class="empty">Нет данных</div>'}
        </div>`;
      }).join('')}
    </div>
    ${renderStage('⚔️ Стыки за плей-офф (2-е и 3-и места)', mc.playIn)}
    ${renderStage('🏆 1/4 финала (Плей-офф)', mc.quarterfinals)}
    ${renderStage('🔥 1/2 финала', mc.semifinals)}
    ${renderStage('👑 Финал', mc.final)}`;
    app.querySelectorAll('[data-nav]').forEach((b: any) => b.onclick = () => location.hash = '#/table/' + b.dataset.nav);
    return;
  }

  const rows = await __cliCtx.api('/table/' + comp);
  if (rSeq !== __cliCtx.ROUTE_SEQ || !app.isConnected) return;
  app.innerHTML = `
  <div class="comp-banner">
    <img src="${logoUrl}" alt="${__cliCtx.e(title)}" class="comp-banner-logo" onerror="this.style.display='none'"/>
    <div>
      <h1 class="comp-banner-title">${__cliCtx.e(title)}</h1>
      <div class="comp-banner-sub">${__cliCtx.e(currentCompObj?.level || 'Сезон ' + (__cliCtx.S.st?.season || '2026/27'))}${rows.length ? ' · ' + rows.length + ' команд' : ''}</div>
    </div>
  </div>
  ${__cliCtx.renderCompTabs(comp, 'table')}
  <div class="panel">${rows.length ? __cliCtx.tableHtml(rows, { comp }) : '<div class="empty">В этом турнире нет команд.</div>'}</div>`;
  app.querySelectorAll('[data-nav]').forEach((b: any) => b.onclick = () => location.hash = '#/table/' + b.dataset.nav);
}
let CUP_FX_FILTER = 'all';
let FX_VIEW = 'rounds'; 
let CAL_YEAR = 2026;
let CAL_MONTH = 6; 
let CAL_SELECTED_DAY: any = null;
let CAL_COMP_FILTER = 'all';
const MONTH_NAMES = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];
const SEASON_MONTHS = [
  { y: 2026, m: 6, label: 'Июл \'26' },
  { y: 2026, m: 7, label: 'Авг \'26' },
  { y: 2026, m: 8, label: 'Сен \'26' },
  { y: 2026, m: 9, label: 'Окт \'26' },
  { y: 2026, m: 10, label: 'Ноя \'26' },
  { y: 2026, m: 11, label: 'Дек \'26' },
  { y: 2027, m: 0, label: 'Янв \'27' },
  { y: 2027, m: 1, label: 'Фев \'27' },
  { y: 2027, m: 2, label: 'Мар \'27' },
  { y: 2027, m: 3, label: 'Апр \'27' },
  { y: 2027, m: 4, label: 'Май \'27' },
  { y: 2027, m: 5, label: 'Июн \'27' },
  { y: 2027, m: 6, label: 'Июл \'27' }
];
async function pgFixtures(app: any, comp: any = 'rpl', round?: any) {
  const rSeq = __cliCtx.ROUTE_SEQ;
  if (comp !== 'cup' && FX_VIEW === 'bracket') FX_VIEW = 'rounds';
  const currentCompObj = (__cliCtx.S.st?.comps || []).find((c: any) => c.id === comp);
  const title = currentCompObj?.name || (({ friendly_match: 'Товарищеские матчи', national: 'Сборная России', national_u21: 'Сборная России U21' } as Record<string, string>)[comp]) || 'Расписание';
  const logoUrl = __cliCtx.compLogo(comp);

  const infoBadge = comp === 'rpl'
    ? `<div class="muted small" style="margin-bottom:12px;background:var(--soft);padding:8px 12px;border-radius:6px;border:1px solid var(--line)">📅 <b>Календарь РПЛ:</b> без кубка Пути РПЛ на неделе — матчи начинаются с пятницы: Пт (1 матч 19:00), Сб (3–4 матча), Вс (3–4 матча); в кубковые недели — Сб (3 матча), Вс (4 матча), Пн (1 матч). Матчи не пересекаются с паузами на сборные и зимним перерывом.</div>`
    : (comp === 'supercup'
      ? `<div class="muted small" style="margin-bottom:12px;background:#fefce8;padding:8px 12px;border-radius:6px;border:1px solid #fde047;color:#854d0e">🏆 <b>Суперкубок России:</b> официальный матч открытия футбольного сезона за национальный Суперкубок на нейтральном стадионе между Чемпином России и Обладателем Кубка страны.</div>`
      : (comp === 'cup'
        ? `<div class="muted small" style="margin-bottom:12px;background:var(--soft);padding:8px 12px;border-radius:6px;border:1px solid var(--line)">🏆 <b>FONBET Кубок России:</b> недели Пути регионов и Пути РПЛ строго чередуются через неделю. В Пути РПЛ каждый тур: Вт (2 матча), Ср (4 матча), Чт (2 матча). Плей-офф составляется только после завершения группового этапа.</div>`
        : (comp === 'friendly_match'
          ? `<div class="muted small" style="margin-bottom:12px;background:var(--soft);padding:8px 12px;border-radius:6px;border:1px solid var(--line)">🤝 <b>Товарищеские матчи клубов:</b> контрольные игры сборов и спарринги, назначенные в системе лиги.</div>`
          : ((comp === 'national' || comp === 'national_u21')
            ? `<div class="muted small" style="margin-bottom:12px;background:#fef2f2;padding:8px 12px;border-radius:6px;border:1px solid #fecaca;color:#991b1b">🇷🇺 <b>${comp === 'national_u21' ? 'Молодёжная сборная России U21' : 'Национальная сборная России'}:</b> матчи в международные окна ФИФА. Полный список вызванных игроков и подробности сборов — в разделе <a href="${comp === 'national_u21' ? '#/national/u21' : '#/national'}" style="font-weight:700;color:#991b1b">Сборная →</a></div>`
            : ''))));

  const viewSwitcher = `
  <div class="row sp" style="margin-bottom:12px;align-items:center;flex-wrap:wrap;gap:8px">
    <div class="tabs" style="margin:0">
      <button class="${FX_VIEW === 'rounds' ? 'on' : ''}" data-fxv="rounds">📋 По турам</button>
      ${comp === 'cup' ? `<button class="${FX_VIEW === 'bracket' ? 'on' : ''}" data-fxv="bracket">🌳 Турнирная сетка</button>` : ''}
      <button class="${FX_VIEW === 'calendar' ? 'on' : ''}" data-fxv="calendar">🗓️ Календарик событий</button>
    </div>
    <div class="row" style="gap:8px;align-items:center;flex-wrap:wrap">
      <div class="tabs time-mode-tabs" style="margin:0" title="Переключение режима отображения времени">
        <button class="${__cliCtx.TIME_MODE === 'game' ? 'on' : ''}" data-tmode="game" title="Игровой футбольный календарь (недельные интервалы, матчи по выходным)">🎮 Игровое время</button>
        <button class="${__cliCtx.TIME_MODE === 'real' ? 'on' : ''}" data-tmode="real" title="Реалистичное время трансляций (1 тур в день, случайное время по МСК)">⏰ Реальное время</button>
      </div>
      ${__cliCtx.TIME_MODE === 'real' ? `
        <div class="row" style="gap:4px;align-items:center;background:var(--soft);padding:3px 6px;border-radius:6px;border:1px solid var(--line);font-size:12px">
          <span class="muted small">Пояс:</span>
          <button class="tz-toggle-pill ${__cliCtx.TIME_ZONE_MODE === 'local' ? 'active' : ''}" data-tz="local" title="Синхронизация с вашим устройством">📱 ${__cliCtx.getUserTzAbbr()}</button>
          <button class="tz-toggle-pill ${__cliCtx.TIME_ZONE_MODE === 'msk' ? 'active' : ''}" data-tz="msk" title="Московское время (UTC+3)">🏛️ МСК</button>
        </div>
      ` : ''}
    </div>
  </div>`;

  if (comp === 'cup' && FX_VIEW === 'bracket') {
    const cupData = await __cliCtx.api('/cup/structure');
    if (rSeq !== __cliCtx.ROUTE_SEQ || !app.isConnected) return;
    app.innerHTML = `
    <div class="comp-banner">
      <img src="${logoUrl}" alt="${__cliCtx.e(title)}" class="comp-banner-logo" onerror="this.style.display='none'"/>
      <div>
        <h1 class="comp-banner-title">${__cliCtx.e(title)} · Турнирная сетка</h1>
        <div class="comp-banner-sub">${__cliCtx.e(currentCompObj?.level || 'Сезон ' + (__cliCtx.S.st?.season || '2026/27'))}</div>
      </div>
    </div>
    ${viewSwitcher}
    ${__cliCtx.renderCompTabs(comp, 'fixtures')}
    ${infoBadge}
    ${renderCupBracketHtml(cupData)}`;

    app.querySelectorAll('[data-fxv]').forEach((b: any) => b.onclick = () => {
      FX_VIEW = b.dataset.fxv;
      pgFixtures(app, comp);
    });
    app.querySelectorAll('[data-nav]').forEach((b: any) => b.onclick = () => location.hash = '#/fixtures/' + b.dataset.nav);
    app.querySelectorAll('[data-cup-bscope]').forEach((b: any) => b.onclick = () => {
      CUP_BRACKET_SCOPE = b.dataset.cupBscope;
      pgFixtures(app, 'cup');
    });
    app.querySelectorAll('[data-tmode]').forEach((b: any) => b.onclick = () => {
      __cliCtx.TIME_MODE = b.dataset.tmode;
      localStorage.setItem('rpl_time_mode', __cliCtx.TIME_MODE);
      pgFixtures(app, comp, round);
    });
    app.querySelectorAll('[data-tz]').forEach((b: any) => b.onclick = () => {
      __cliCtx.TIME_ZONE_MODE = b.dataset.tz;
      localStorage.setItem('rpl_tz_mode', __cliCtx.TIME_ZONE_MODE);
      pgFixtures(app, comp, round);
    });
    return;
  }

  if (FX_VIEW === 'calendar') {
    const [allRawResp, ntData, ntU21Data] = await Promise.all([
      __cliCtx.api('/fixtures?compact=1').catch(() => []),
      __cliCtx.api('/national').catch(() => ({ breaks: [] })),
      __cliCtx.api('/national?team=u21').catch(() => ({ current: { matches: [] } }))
    ]);
    if (rSeq !== __cliCtx.ROUTE_SEQ || !app.isConnected) return;
    const allRaw = Array.isArray(allRawResp) ? allRawResp : [];
    const activeFilter = CAL_COMP_FILTER;
    const breaks = ntData.breaks || [];

    // Определяем сетку выбранного месяца
    const firstDayDate = new Date(Date.UTC(CAL_YEAR, CAL_MONTH, 1));
    const startDow = (firstDayDate.getUTCDay() + 6) % 7; // 0 for Mon, 6 for Sun
    const daysInMonth = new Date(Date.UTC(CAL_YEAR, CAL_MONTH + 1, 0)).getUTCDate();
    const daysInPrevMonth = new Date(Date.UTC(CAL_YEAR, CAL_MONTH, 0)).getUTCDate();

    // Группируем матчи по датам
    const matchesByDate: any = {};
    const existingIds = new Set();
    (allRaw || []).forEach((f: any) => {
      if (f.id) existingIds.add(f.id);
      if (!f.date) return;
      if (activeFilter !== 'all' && f.comp !== activeFilter) return;
      matchesByDate[f.date] = matchesByDate[f.date] || [];
      matchesByDate[f.date].push(f);
    });

    // Добавляем товарищеские матчи сборной, если ещё не пришли из /fixtures
    if (activeFilter === 'all' || activeFilter === 'national') {
      (ntData?.current?.matches || []).forEach((m: any) => {
        if (!m.date && !m.gameDate) return;
        const mapped = __cliCtx.mapNationalMatchToFixture(m, 'main', ntData?.current?.title || 'Товарищеский матч');
        if (existingIds.has(mapped.id)) return;
        existingIds.add(mapped.id);
        matchesByDate[mapped.date] = matchesByDate[mapped.date] || [];
        matchesByDate[mapped.date].push(mapped);
      });
    }
    if (activeFilter === 'all' || activeFilter === 'national_u21') {
      (ntU21Data?.current?.matches || []).forEach((m: any) => {
        if (!m.date && !m.gameDate) return;
        const mapped = __cliCtx.mapNationalMatchToFixture(m, 'u21', ntU21Data?.current?.title || 'Товарищеский матч U21');
        if (existingIds.has(mapped.id)) return;
        existingIds.add(mapped.id);
        matchesByDate[mapped.date] = matchesByDate[mapped.date] || [];
        matchesByDate[mapped.date].push(mapped);
      });
    }

    // Рендерим ячейки календаря
    const cells: any = [];
    // Дни предыдущего месяца
    for (let p = startDow - 1; p >= 0; p--) {
      const dNum = daysInPrevMonth - p;
      cells.push(`<div class="cal-cell other-month"><div class="cal-day-num">${dNum}</div></div>`);
    }

    const activeSb = __cliCtx.S.st?.seasonBreak?.active ? __cliCtx.S.st.seasonBreak : null;
    // Дни текущего месяца
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${CAL_YEAR}-${String(CAL_MONTH + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const isSel = CAL_SELECTED_DAY === dateStr;
      const curBreak = breaks.find((b: any) => String(b.id).indexOf('ib_') === 0 && dateStr >= b.start && dateStr <= b.end);
      const isWinter = breaks.some((b: any) => String(b.id).indexOf('winter_break') === 0 && dateStr >= b.start && dateStr <= b.end)
        || (activeSb?.type === 'winter' && activeSb.startDate && activeSb.endDate && dateStr >= activeSb.startDate && dateStr <= activeSb.endDate);
      const isSummer = breaks.some((b: any) => String(b.id).indexOf('summer_break') === 0 && dateStr >= b.start && dateStr <= b.end)
        || (activeSb?.type === 'summer' && activeSb.startDate && activeSb.endDate && dateStr >= activeSb.startDate && dateStr <= activeSb.endDate);
      const mList = matchesByDate[dateStr] || [];

      let cellClasses = 'cal-cell';
      if (isSel) cellClasses += ' selected';
      if (curBreak) cellClasses += ' has-break';
      else if (isWinter) cellClasses += ' has-winter';
      else if (isSummer) cellClasses += ' has-summer';

      let periodBadge = '';
      if (curBreak) periodBadge = `<span class="cal-period-badge break" title="${__cliCtx.e(curBreak.name)}">🇷🇺 Сборные</span>`;
      else if (isWinter) periodBadge = `<span class="cal-period-badge winter" title="Зимняя пауза в РПЛ">❄️ Зима</span>`;
      else if (isSummer) periodBadge = `<span class="cal-period-badge summer" title="Летняя пауза и межсезонье">☀️ Лето</span>`;

      const compCounts: any = {};
      mList.forEach((f: any) => {
        const c = f.comp || 'other';
        compCounts[c] = (compCounts[c] || 0) + 1;
      });

      const compMeta : Record<string, any> = {
        rpl: { label: 'РПЛ', cls: 'rpl', title: 'Мир Российская Премьер-Лига' },
        supercup: { label: 'Суперкубок', cls: 'cup', title: 'Суперкубок России' },
        cup: { label: 'FONBET Кубок', cls: 'cup', title: 'FONBET Кубок России' },
        media_cup: { label: 'Кубок Лиги', cls: 'media_cup', title: 'Winline Кубок Лиги' },
        fnl: { label: 'Первая лига', cls: 'fnl', title: 'МЕЛБЕТ-Первая Лига' },
        '2la': { label: 'Вторая А', cls: 'fnl2a', title: 'Вторая лига «А»' },
        '2lb': { label: 'Вторая Б', cls: 'fnl2b', title: 'Вторая лига «Б»' },
        media: { label: 'Медиалига', cls: 'media', title: 'Winline Медиалига' },
        friendly_match: { label: 'Товарищеский', cls: 'friendly', title: 'Товарищеский матч' },
        national: { label: '🇷🇺 Сборная', cls: 'national', title: 'Товарищеский матч сборной' },
        national_u21: { label: '🇷🇺 Россия U21', cls: 'national_u21', title: 'Товарищеский матч молодёжной сборной U21' },
        other: { label: 'Матч', cls: 'other', title: 'Матч' }
      };

      const tournamentBadges = Object.entries(compCounts).map(([cKey, count]: any) => {
        const meta = compMeta[cKey] || { label: cKey.toUpperCase(), cls: 'other', title: cKey };
        return `<div class="cal-tourn-pill ${meta.cls}" title="${meta.title}: ${count} ${count === 1 ? 'матч' : (count < 5 ? 'матча' : 'матчей')}">
          <span class="cal-tourn-dot"></span>
          <span class="cal-tourn-name">${meta.label}</span>
          ${count > 1 ? `<span class="cal-tourn-badge-count">${count}</span>` : ''}
        </div>`;
      }).join('');

      cells.push(`
        <div class="${cellClasses}" data-cal-day="${dateStr}">
          <div class="cal-day-num">
            <span>${d}</span>
            ${periodBadge}
          </div>
          <div style="display:flex;flex-direction:column;gap:3px;margin-top:4px;overflow:hidden">
            ${tournamentBadges}
          </div>
        </div>
      `);
    }

    // Если день выбран, рендерим панель событий дня
    let selectedDayHtml = '';
    if (CAL_SELECTED_DAY) {
      const curBreak = breaks.find((b: any) => String(b.id).indexOf('ib_') === 0 && CAL_SELECTED_DAY >= b.start && CAL_SELECTED_DAY <= b.end);
      const isWinter = breaks.some((b: any) => String(b.id).indexOf('winter_break') === 0 && CAL_SELECTED_DAY >= b.start && CAL_SELECTED_DAY <= b.end)
        || (activeSb?.type === 'winter' && activeSb.startDate && activeSb.endDate && CAL_SELECTED_DAY >= activeSb.startDate && CAL_SELECTED_DAY <= activeSb.endDate);
      const isSummer = breaks.some((b: any) => String(b.id).indexOf('summer_break') === 0 && CAL_SELECTED_DAY >= b.start && CAL_SELECTED_DAY <= b.end)
        || (activeSb?.type === 'summer' && activeSb.startDate && activeSb.endDate && CAL_SELECTED_DAY >= activeSb.startDate && CAL_SELECTED_DAY <= activeSb.endDate);
      const rawDayList = matchesByDate[CAL_SELECTED_DAY] || [];
      const dayList = __cliCtx.TIME_MODE === 'real' ? __cliCtx.sortFixturesByActiveTime(rawDayList) : rawDayList;
      selectedDayHtml = `
      <div class="panel" style="margin-top:16px;border:1.5px solid var(--green)">
        <div class="row sp" style="margin-bottom:10px">
          <h3 style="margin:0">События на ${__cliCtx.fmtD(CAL_SELECTED_DAY)} (${__cliCtx.fmtDayOfWeek(CAL_SELECTED_DAY)})</h3>
          <span class="tag">${dayList.length} событий</span>
        </div>
        ${curBreak ? `<div class="panel" style="background:#fee2e2;border:1px solid #fca5a5;padding:8px 12px;margin-bottom:10px"><b>🇷🇺 ${__cliCtx.e(curBreak.name)}</b>: пауза в чемпионатах на матчи национальных сборных.</div>` : ''}
        ${isWinter ? `<div class="panel" style="background:#e0f2fe;border:1px solid #bae6fd;padding:8px 12px;margin-bottom:10px"><b>❄️ Зимняя пауза в РПЛ</b>: клубы проводят сборы, турниры межсезонья и товарищеские матчи.</div>` : ''}
        ${isSummer ? `<div class="panel" style="background:#fef3c7;border:1px solid #fcd34d;padding:8px 12px;margin-bottom:10px"><b>☀️ Летняя пауза и межсезонье</b>: клубы проводят летние сборы, турниры и контрольные игры.</div>` : ''}
        ${dayList.length ? dayList.map((f: any) => {
          if (f.isNational && !f.fixtureId) {
            const isU21Match = !!f.isNationalU21;
            return `<div class="row sp" style="padding:10px 12px;background:var(--soft);border-radius:8px;margin-bottom:8px;gap:8px;flex-wrap:wrap">
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;min-width:0;flex:1"><img src="${isU21Match ? '/logos/russia-u21.svg' : '/logos/russia.svg'}" alt="" style="width:18px;height:18px;object-fit:contain;flex-shrink:0"/><span class="tag live" style="background:${isU21Match ? '#4f46e5' : '#b91c1c'}">${isU21Match ? 'Сборная России U21' : 'Сборная России'}</span> <b>${__cliCtx.e(f.homeName)} — ${__cliCtx.e(f.awayName)}</b> · ${__cliCtx.e(f.time)}</div>
              <a class="btn alt sm" href="${isU21Match ? '#/national/u21' : '#/national'}">${isU21Match ? 'В раздел U21' : 'В раздел Сборная'}</a>
            </div>`;
          }
          return __cliCtx.fxRow(f, f.comp === 'national' || f.comp === 'national_u21');
        }).join('') : '<div class="empty">Матчей и событий на этот день нет.</div>'}
      </div>`;
    }

    app.innerHTML = `
    <div class="comp-banner">
      <img src="${logoUrl}" alt="${__cliCtx.e(title)}" class="comp-banner-logo" onerror="this.style.display='none'"/>
      <div>
        <h1 class="comp-banner-title">Календарь футбольных событий</h1>
        <div class="comp-banner-sub">Сезон ${__cliCtx.e(__cliCtx.S.st?.season || '2026/27')} · Все матчи, кубковые мидвики, паузы на сборные, зимняя и летняя пауза</div>
      </div>
    </div>
    ${viewSwitcher}
    ${infoBadge}

    <div class="cal-container">
      <div class="cal-nav-bar">
        <div class="row" style="gap:8px;align-items:center">
          <button class="btn alt sm" id="cal_prev">← Предыдущий</button>
          <b style="font-size:17px;font-family:Unbounded,sans-serif">${MONTH_NAMES[CAL_MONTH]} ${CAL_YEAR}</b>
          <button class="btn alt sm" id="cal_next">Следующий →</button>
        </div>
        <div class="row" style="gap:8px;align-items:center">
          <label for="cal_filter" class="muted small" style="margin:0;font-weight:600">Турнир:</label>
          <select id="cal_filter" style="width:auto;padding:5px 10px;border-radius:6px;border:1px solid var(--line);background:var(--panel);font-weight:600">
            <option value="all" ${activeFilter === 'all' ? 'selected' : ''}>Все турниры и события</option>
            <option value="rpl" ${activeFilter === 'rpl' ? 'selected' : ''}>РПЛ</option>
            <option value="cup" ${activeFilter === 'cup' ? 'selected' : ''}>FONBET Кубок России</option>
            <option value="fnl" ${activeFilter === 'fnl' ? 'selected' : ''}>Первая лига</option>
            <option value="supercup" ${activeFilter === 'supercup' ? 'selected' : ''}>🏆 Суперкубок России</option>
            <option value="media_cup" ${activeFilter === 'media_cup' ? 'selected' : ''}>Winline Кубок Лиги</option>
            <option value="friendly_match" ${activeFilter === 'friendly_match' ? 'selected' : ''}>🤝 Товарищеские матчи</option>
            <option value="national" ${activeFilter === 'national' ? 'selected' : ''}>Сборная России (паузы и матчи)</option>
            <option value="national_u21" ${activeFilter === 'national_u21' ? 'selected' : ''}>Сборная России U21 (до 21 года)</option>
          </select>
        </div>
      </div>

      <div class="cal-month-pills">
        ${SEASON_MONTHS.map((m: any) => `
          <button class="cal-month-pill ${m.y === CAL_YEAR && m.m === CAL_MONTH ? 'on' : ''}" data-set-ym="${m.y}-${m.m}">${m.label}</button>
        `).join('')}
      </div>

      <div class="cal-grid">
        <div class="cal-weekday">Пн</div>
        <div class="cal-weekday">Вт</div>
        <div class="cal-weekday">Ср</div>
        <div class="cal-weekday">Чт</div>
        <div class="cal-weekday">Пт</div>
        <div class="cal-weekday">Сб</div>
        <div class="cal-weekday">Вс</div>
        ${cells.join('')}
      </div>

      ${selectedDayHtml}

      <div class="table-legend" style="margin-top:10px">
        <span class="table-legend-item"><span class="table-legend-dot" style="background:#1b5c3f"></span> <b>РПЛ</b> (с пятницы без кубка на неделе)</span>
        <span class="table-legend-item"><span class="table-legend-dot" style="background:#d97706"></span> <b>FONBET Кубок России</b> (мидвики)</span>
        <span class="table-legend-item"><span class="table-legend-dot" style="background:#2563eb"></span> <b>Первая лига</b></span>
        <span class="table-legend-item"><span class="table-legend-dot" style="background:#b91c1c"></span> <b>🏆 Суперкубок России</b></span>
        <span class="table-legend-item"><span class="table-legend-dot" style="background:#7e22ce"></span> <b>Winline Кубок Лиги</b></span>
        <span class="table-legend-item"><span class="table-legend-dot" style="background:#64748b"></span> <b>🤝 Товарищеские</b></span>
        <span class="table-legend-item"><span class="table-legend-dot" style="background:#e11d48"></span> <b>🇷🇺 Сборные</b></span>
        <span class="table-legend-item"><span class="table-legend-dot" style="background:#0284c7"></span> <b>❄️ Зимняя пауза</b></span>
        <span class="table-legend-item"><span class="table-legend-dot" style="background:#f59e0b"></span> <b>☀️ Летняя пауза</b></span>
      </div>
    </div>`;

    app.querySelectorAll('[data-fxv]').forEach((b: any) => b.onclick = () => {
      FX_VIEW = b.dataset.fxv;
      pgFixtures(app, comp);
    });

    const cPrev = __cliCtx.$('#cal_prev');
    if (cPrev) {
      cPrev.onclick = () => {
        CAL_MONTH--;
        if (CAL_MONTH < 0) { CAL_MONTH = 11; CAL_YEAR--; }
        pgFixtures(app, comp);
      };
    }

    const cNext = __cliCtx.$('#cal_next');
    if (cNext) {
      cNext.onclick = () => {
        CAL_MONTH++;
        if (CAL_MONTH > 11) { CAL_MONTH = 0; CAL_YEAR++; }
        pgFixtures(app, comp);
      };
    }

    const cFilter = __cliCtx.$('#cal_filter');
    if (cFilter) {
      cFilter.onchange = () => {
        CAL_COMP_FILTER = cFilter.value;
        pgFixtures(app, comp);
      };
    }

    app.querySelectorAll('[data-set-ym]').forEach((b: any) => b.onclick = () => {
      const [y, m] = b.dataset.setYm.split('-').map(Number);
      CAL_YEAR = y;
      CAL_MONTH = m;
      pgFixtures(app, comp);
    });

    app.querySelectorAll('[data-cal-day]').forEach((b: any) => b.onclick = () => {
      CAL_SELECTED_DAY = b.dataset.calDay;
      pgFixtures(app, comp);
    });

    app.querySelectorAll('[data-fxv]').forEach((b: any) => b.onclick = () => {
      FX_VIEW = b.dataset.fxv;
      pgFixtures(app, comp);
    });
    app.querySelectorAll('[data-tmode]').forEach((b: any) => b.onclick = () => {
      __cliCtx.TIME_MODE = b.dataset.tmode;
      localStorage.setItem('rpl_time_mode', __cliCtx.TIME_MODE);
      pgFixtures(app, comp);
    });
    app.querySelectorAll('[data-tz]').forEach((b: any) => b.onclick = () => {
      __cliCtx.TIME_ZONE_MODE = b.dataset.tz;
      localStorage.setItem('rpl_tz_mode', __cliCtx.TIME_ZONE_MODE);
      pgFixtures(app, comp);
    });

    return;
  }

  // Режим отображения по турам (Round view)
  const isNationalComp = comp === 'national' || comp === 'national_u21';
  let rawAll: any = [];
  if (isNationalComp) {
    const ntType = comp === 'national_u21' ? 'u21' : 'main';
    const [fxResp, ntData] = await Promise.all([
      __cliCtx.api('/fixtures?comp=' + comp + '&compact=1').catch(() => []),
      __cliCtx.api(ntType === 'u21' ? '/national?team=u21' : '/national').catch(() => null)
    ]);
    if (rSeq !== __cliCtx.ROUTE_SEQ || !app.isConnected) return;
    const synced = Array.isArray(fxResp) ? fxResp : [];
    const existingIds = new Set(synced.map((x: any) => x.id));
    const curMatches = (ntData?.current?.matches || [])
      .map((m: any) => __cliCtx.mapNationalMatchToFixture(m, ntType, ntData?.current?.title || 'Ближайшая пауза'))
      .filter((m: any) => !existingIds.has(m.id));
    const archMatches = (ntData?.archive || []).flatMap((a: any) => (a.matches || [])
      .map((m: any) => __cliCtx.mapNationalMatchToFixture(m, ntType, a.title || 'Архивный сбор'))
      .filter((m: any) => !existingIds.has(m.id)));
    rawAll = [...synced, ...curMatches, ...archMatches];
  } else {
    const rawAllResp = await __cliCtx.api('/fixtures?comp=' + comp + '&compact=1').catch(() => []);
    if (rSeq !== __cliCtx.ROUTE_SEQ || !app.isConnected) return;
    rawAll = Array.isArray(rawAllResp) ? rawAllResp : [];
  }
  let all = rawAll;
  if (comp === 'cup' && CUP_FX_FILTER === 'rpl') {
    all = rawAll.filter((f: any) => f.cupPath === 'rpl_group' || f.cupPath === 'rpl_playoff');
  } else if (comp === 'cup' && CUP_FX_FILTER === 'regions') {
    all = rawAll.filter((f: any) => f.cupPath === 'regions_qual' || f.cupPath === 'regions_playoff');
  }

  const rounds = [...new Set(all.map((f: any) => f.label))];
  let cur = round ? decodeURIComponent(round) : (all.find((f: any) => f.status !== 'done') || all[all.length - 1] || {}).label;
  if (!rounds.includes(cur)) cur = rounds[0];
  const rawRoundList = all.filter((f: any) => f.label === cur);
  const list = __cliCtx.TIME_MODE === 'real' ? __cliCtx.sortFixturesByActiveTime(rawRoundList) : rawRoundList;
  const i = rounds.indexOf(cur);

  const rplCount = rawAll.filter((f: any) => f.cupPath === 'rpl_group' || f.cupPath === 'rpl_playoff').length;
  const regCount = rawAll.filter((f: any) => f.cupPath === 'regions_qual' || f.cupPath === 'regions_playoff').length;
  const cupFilterTabs = comp === 'cup' ? `
  <div class="tabs cup-tabs" style="margin-bottom:12px">
    <button class="${CUP_FX_FILTER === 'all' ? 'on' : ''}" data-cf="all">Все раунды Кубка (${rawAll.length})</button>
    <button class="${CUP_FX_FILTER === 'rpl' ? 'on' : ''}" data-cf="rpl">🏆 Путь РПЛ (${rplCount})</button>
    <button class="${CUP_FX_FILTER === 'regions' ? 'on' : ''}" data-cf="regions">🌍 Путь регионов (${regCount})</button>
  </div>` : '';

  const adminRoundShiftBar = (__cliCtx.S.me?.role === 'admin' && list.length && !isNationalComp) ? (() => {
    const firstActive = list.find((f: any) => f.status !== 'done') || list[0];
    const curRd = firstActive?.realDate || firstActive?.date || '';
    const curRt = firstActive?.realTime || firstActive?.time || '19:00';
    return `<div class="panel" style="margin-bottom:12px;padding:10px 14px;background:var(--soft);border:1px solid var(--line)">
      <div class="row" style="gap:8px;flex-wrap:wrap;align-items:center">
        <span class="small"><b>Сдвиг даты всего тура (реальное время):</b></span>
        <input type="date" id="fx_round_real_date" value="${__cliCtx.e(curRd)}" style="width:155px" title="Новая дата реального времени (МСК) для всего тура">
        <label style="display:inline-flex;align-items:center;gap:5px;font-size:12px;cursor:pointer;user-select:none;color:#92400e"><input type="checkbox" id="fx_round_mark_postponed" style="width:auto"><span>Отметить как перенос</span></label>
        <button class="btn alt sm" id="fx_btn_move_round_date" title="Изменить дату всего тура на выбранную, оставив время каждого матча прежним">📅 Применить к туру</button>
        <span class="small muted">время каждого матча сохранится</span>
      </div>
      <div class="row" style="gap:6px;flex-wrap:wrap;align-items:center;margin-top:8px;padding-top:8px;border-top:1px solid var(--line)">
        <span class="small"><b>Время всего тура (МСК):</b></span>
        <button class="btn alt sm" data-fx-rslot="morning" title="Расставить матчи тура на утро (09:00–11:45 МСК)">🌅 Утро</button>
        <button class="btn alt sm" data-fx-rslot="afternoon" title="Расставить матчи тура на обед (12:30–15:30 МСК)">☀️ Обед</button>
        <button class="btn alt sm" data-fx-rslot="evening" title="Расставить матчи тура на вечер (17:30–21:00 МСК)">🌆 Вечер</button>
        <button class="btn alt sm" data-fx-rslot="night" title="Расставить матчи тура на ночь (22:00–23:45 МСК)">🌙 Ночь</button>
        <button class="btn alt sm" data-fx-rslot="late_night" title="Расставить матчи тура на 00:20–05:30 МСК">🌌 00:20–05:30</button>
        <input type="time" id="fx_round_real_time" value="${__cliCtx.e(curRt)}" style="width:110px" title="Точное время (МСК) сразу для всех несыгранных матчей тура">
        <button class="btn alt sm" id="fx_btn_move_round_time" title="Поставить указанное время сразу всем несыгранным матчам тура">🕒 Всем</button>
      </div>
    </div>`;
  })() : '';

  app.innerHTML = `
  <div class="comp-banner">
    <img src="${logoUrl}" alt="${__cliCtx.e(title)}" class="comp-banner-logo" onerror="this.style.display='none'"/>
    <div>
      <h1 class="comp-banner-title">${__cliCtx.e(title)} · Расписание</h1>
      <div class="comp-banner-sub">${__cliCtx.e(currentCompObj?.level || 'Сезон ' + (__cliCtx.S.st?.season || '2026/27'))}</div>
    </div>
  </div>
  ${viewSwitcher}
  ${__cliCtx.renderCompTabs(comp, 'fixtures')}
  ${infoBadge}
  ${cupFilterTabs}
  ${all.length
    ? `<div class="row sp" style="margin-bottom:12px"><button class="btn alt sm" id="pv" ${i <= 0 ? 'disabled' : ''}>← Назад</button><b>${__cliCtx.e(cur)}</b><button class="btn alt sm" id="nx" ${i >= rounds.length - 1 ? 'disabled' : ''}>Вперёд →</button></div>${adminRoundShiftBar}<div class="panel">${list.map((f: any) => __cliCtx.fxRow(f, isNationalComp || comp === 'friendly_match')).join('')}</div>`
    : `<div class="empty panel">${isNationalComp ? 'Товарищеские матчи сборной ещё не назначены.' : 'Расписание ещё не создано — администратор сделает это в разделе «Админка».'}</div>`}`;

  app.querySelectorAll('[data-fxv]').forEach((b: any) => b.onclick = () => {
    FX_VIEW = b.dataset.fxv;
    pgFixtures(app, comp);
  });
  app.querySelectorAll('[data-tmode]').forEach((b: any) => b.onclick = () => {
    __cliCtx.TIME_MODE = b.dataset.tmode;
    localStorage.setItem('rpl_time_mode', __cliCtx.TIME_MODE);
    pgFixtures(app, comp, round);
  });
  app.querySelectorAll('[data-tz]').forEach((b: any) => b.onclick = () => {
    __cliCtx.TIME_ZONE_MODE = b.dataset.tz;
    localStorage.setItem('rpl_tz_mode', __cliCtx.TIME_ZONE_MODE);
    pgFixtures(app, comp, round);
  });
  app.querySelectorAll('[data-nav]').forEach((b: any) => b.onclick = () => location.hash = '#/fixtures/' + b.dataset.nav);
  app.querySelectorAll('[data-cf]').forEach((b: any) => b.onclick = () => {
    CUP_FX_FILTER = b.dataset.cf;
    pgFixtures(app, 'cup');
  });
  __cliCtx.$('#pv') && (__cliCtx.$('#pv').onclick = () => location.hash = `#/fixtures/${comp}/${encodeURIComponent(String(rounds[i - 1]))}`);
  __cliCtx.$('#nx') && (__cliCtx.$('#nx').onclick = () => location.hash = `#/fixtures/${comp}/${encodeURIComponent(String(rounds[i + 1]))}`);
  const btnFxMoveDate = __cliCtx.$('#fx_btn_move_round_date');
  if (btnFxMoveDate) {
    btnFxMoveDate.onclick = async () => {
      const rDate = (__cliCtx.$('#fx_round_real_date')?.value || '').trim();
      const markPostponed = !!__cliCtx.$('#fx_round_mark_postponed')?.checked;
      if (!/^\d{4}-\d{2}-\d{2}$/.test(rDate)) return __cliCtx.toast('Укажите дату переноса тура', true);
      const r = await __cliCtx.act(
        () => __cliCtx.api('/admin/round/real-date', { comp, label: cur, ids: list.map((f: any) => f.id), realDate: rDate, ...(markPostponed ? { postponed: true } : {}) }),
        (res: any) => `Дата тура изменена на ${__cliCtx.fmtD(rDate)} (матчей: ${res.updated}${markPostponed ? ', отмечен как перенос' : ''}, время сохранено)`
      );
      if (r) {
        __cliCtx.S.st = await __cliCtx.api('/state');
        pgFixtures(app, comp, round);
      }
    };
  }
  app.querySelectorAll('[data-fx-rslot]').forEach((b: any) => b.onclick = async () => {
    const slot = b.dataset.fxRslot;
    const r = await __cliCtx.act(
      () => __cliCtx.api('/admin/round/real-time', { comp, label: cur, ids: list.map((f: any) => f.id), slot }),
      (res: any) => `Время тура: ${res.slotLabel} (матчей обновлено: ${res.updated})`
    );
    if (r) {
      __cliCtx.S.st = await __cliCtx.api('/state');
      pgFixtures(app, comp, round);
    }
  });
  const btnFxMoveTime = __cliCtx.$('#fx_btn_move_round_time');
  if (btnFxMoveTime) {
    btnFxMoveTime.onclick = async () => {
      const rt = (__cliCtx.$('#fx_round_real_time')?.value || '').trim();
      if (!/^([01]?\d|2[0-3]):[0-5]\d$/.test(rt)) return __cliCtx.toast('Укажите время в формате ЧЧ:ММ', true);
      const r = await __cliCtx.act(
        () => __cliCtx.api('/admin/round/real-time', { comp, label: cur, ids: list.map((f: any) => f.id), realTime: rt }),
        (res: any) => `Время ${res.slotLabel} МСК поставлено всему туру (матчей: ${res.updated})`
      );
      if (r) {
        __cliCtx.S.st = await __cliCtx.api('/state');
        pgFixtures(app, comp, round);
      }
    };
  }
}
}
