// @ts-nocheck
// Coach/player speech personas, MOTM/halftime/fallback/AI interviews & round/month awards
// Extracted from server.ts (40 top-level statements).



export function registerInterviewsAwardsModule(__srvCtx: any) {
  Object.defineProperties(__srvCtx, {
    assembleMatchInterviewsFromParts: { enumerable: true, configurable: true, get: () => assembleMatchInterviewsFromParts },
    awardLineSlotPenalty: { enumerable: true, configurable: true, get: () => awardLineSlotPenalty },
    awardLineSlots: { enumerable: true, configurable: true, get: () => awardLineSlots },
    awardMatchLine: { enumerable: true, configurable: true, get: () => awardMatchLine },
    awardNormPos: { enumerable: true, configurable: true, get: () => awardNormPos },
    awardPosBucket: { enumerable: true, configurable: true, get: () => awardPosBucket },
    buildContextualInterviewAnswer: { enumerable: true, configurable: true, get: () => buildContextualInterviewAnswer },
    buildDynamicMotmInterview: { enumerable: true, configurable: true, get: () => buildDynamicMotmInterview },
    buildFallbackMatchInterviews: { enumerable: true, configurable: true, get: () => buildFallbackMatchInterviews },
    buildTeamOfMonth: { enumerable: true, configurable: true, get: () => buildTeamOfMonth },
    buildTeamOfRound: { enumerable: true, configurable: true, get: () => buildTeamOfRound },
    ensureDistinctHalftimeSides: { enumerable: true, configurable: true, get: () => ensureDistinctHalftimeSides },
    ensureMonthAwardsWithAI: { enumerable: true, configurable: true, get: () => ensureMonthAwardsWithAI },
    ensureRoundAwardsWithAI: { enumerable: true, configurable: true, get: () => ensureRoundAwardsWithAI },
    formatAwardMonthLabelRu: { enumerable: true, configurable: true, get: () => formatAwardMonthLabelRu },
    generateMatchInterviewsWithAI: { enumerable: true, configurable: true, get: () => generateMatchInterviewsWithAI },
    getMatchMotm: { enumerable: true, configurable: true, get: () => getMatchMotm },
    hashStrSeed: { enumerable: true, configurable: true, get: () => hashStrSeed },
    isLegacyCannedInterview: { enumerable: true, configurable: true, get: () => isLegacyCannedInterview },
    normalizeQaList: { enumerable: true, configurable: true, get: () => normalizeQaList },
    resolveCoachSpeechPersona: { enumerable: true, configurable: true, get: () => resolveCoachSpeechPersona },
    resolvePlayerSpeechPersona: { enumerable: true, configurable: true, get: () => resolvePlayerSpeechPersona },
    stripOuterQuotes: { enumerable: true, configurable: true, get: () => stripOuterQuotes },
  });

function stripOuterQuotes(s: string): string {
  let out = String(s || "").trim();
  for (let i = 0; i < 3; i++) {
    const prev = out;
    if (
      (out.startsWith("«") && out.endsWith("»")) ||
      (out.startsWith("„") && out.endsWith("“")) ||
      (out.startsWith("“") && out.endsWith("”"))
    ) {
      out = out.slice(1, -1).trim();
    } else if (
      (out.startsWith('"') && out.endsWith('"')) ||
      (out.startsWith("'") && out.endsWith("'"))
    ) {
      out = out.slice(1, -1).trim();
    }
    if (out === prev) break;
  }
  return out;
}

function hashStrSeed(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function pickBySeed<T>(arr: T[], seed: number, offset = 0): T {
  return arr[(seed + offset) % arr.length];
}

type InterviewQAItem = { question: string; answer: string };

function normalizeQaList(raw: any, minCount = 0, maxCount = 4): InterviewQAItem[] {
  if (!Array.isArray(raw)) return [];
  const out: InterviewQAItem[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const q = stripOuterQuotes(String(item.question || item.q || "")).slice(0, 220).trim();
    const a = stripOuterQuotes(String(item.answer || item.a || item.text || "")).slice(0, 520).trim();
    if (q.length >= 6 && a.length >= 8) {
      out.push({ question: q, answer: a });
      if (out.length >= maxCount) break;
    }
  }
  return out.length >= minCount ? out : [];
}

type CoachVoiceArchetype =
  | "blunt_ironic"
  | "fiery_emotional"
  | "strict_demanding"
  | "calm_restraint"
  | "analytical_pragmatic"
  | "open_passionate";

type PlayerVoiceArchetype =
  | "hothead_edgy"
  | "veteran_leader"
  | "young_hungry"
  | "stoic_concise"
  | "flair_expressive";

function resolveCoachSpeechPersona(coach: any, seed = 0): {
  archetype: CoachVoiceArchetype;
  label: string;
  promptGuide: string;
} {
  const nameL = String(coach?.name || "").toLowerCase();
  const tempL = String(coach?.temperament || "").toLowerCase();
  const styleL = String(coach?.styleTitle || coach?.style || coach?.tactic || "").toLowerCase();
  const natL = String(coach?.nationality || "").toLowerCase();

  let archetype: CoachVoiceArchetype;
  if (/карпин/.test(nameL) || /харизмат|иронич|остр|прямолин|дерзк/.test(tempL)) {
    archetype = "blunt_ironic";
  } else if (/станкович|тедеско|абаскал|спаллет/.test(nameL) || /эмоц|вспыль|горяч|импульс|страст/.test(tempL)) {
    archetype = "fiery_emotional";
  } else if (/рахимов|мусаев|черчес|берды|син ён|талалаев|юран/.test(nameL) || /строг|требоват|жёстк|жестк|дисциплин/.test(tempL)) {
    archetype = "strict_demanding";
  } else if (/семак|шабаров|слуцк|николич|галактион|мориясу|иванкович/.test(nameL)) {
    if (/николич|галактион|мориясу|иванкович/.test(nameL) || /аналит|прагмат|опыт|систем/.test(tempL)) {
      archetype = "analytical_pragmatic";
    } else {
      archetype = "calm_restraint";
    }
  } else if (/личка|осиньк|игнашев/.test(nameL) || /открыт|атак|смел|тоталь/.test(tempL + " " + styleL)) {
    archetype = "open_passionate";
  } else if (/аналит|прагмат|расчёт|опыт/.test(tempL)) {
    archetype = "analytical_pragmatic";
  } else if (/сдержан|спокой|уравновеш|выдерж/.test(tempL)) {
    archetype = "calm_restraint";
  } else {
    const pool: CoachVoiceArchetype[] = [
      "blunt_ironic",
      "fiery_emotional",
      "strict_demanding",
      "calm_restraint",
      "analytical_pragmatic",
      "open_passionate"
    ];
    archetype = pool[Math.abs(seed) % pool.length];
  }

  const guides: Record<CoachVoiceArchetype, { label: string; promptGuide: string }> = {
    blunt_ironic: {
      label: "язвительно-прямолинейный",
      promptGuide: "Манера речи: жёсткая прямота, сухая ирония и сарказм. Ненавидит банальные вопросы — отвечает короткими рублеными фразами, может переспросить журналиста («А вы сами игру смотрели?»), поддеть прессу или честно назвать провал провалом без сглаживания углов."
    },
    fiery_emotional: {
      label: "взрывной и горячий",
      promptGuide: "Манера речи: на голом нерве и адреналине, короткие эмоциональные выплески, реплики с «!»; яростно защищает раздевалку или закипает из-за ошибок, судейских пауз и безволия. Говорит сердцем, иногда на грани срыва, не прячется за дипломатией."
    },
    strict_demanding: {
      label: "жёсткий и требовательный",
      promptGuide: "Манера речи: строгий, сухой, бескомпромиссный тон командира. Фиксирует конкретные просчёты в дисциплине и стыках, не терпит самодовольства даже после побед, может открыто пригрозить скамейкой тем, кто выключился из эпизода."
    },
    calm_restraint: {
      label: "сдержанный с холодком",
      promptGuide: "Манера речи: внешне ровный, тихий, без истерик и громких лозунгов; на колкие провокации отвечает коротко, сдержанно, но колюче и с достоинством — одной плотной фразой ставит журналиста на место, при этом не раздаёт дешёвого позитива."
    },
    analytical_pragmatic: {
      label: "холодный тактик-аналитик",
      promptGuide: "Манера речи: разбор по фазам, зонам, подборам и заменам, без соплей и общих слов. Если журналист задаёт дилетантский или провокационный вопрос — спокойно, чуть свысока разбирает эпизод на детали и указывает, что именно пошло не так."
    },
    open_passionate: {
      label: "открытый и живой",
      promptGuide: `Манера речи: искренний, разговорчивый, живой${natL && !/росси|белорус|украин|казах/.test(natL) ? " (с лёгкой прямой простотой иностранного специалиста без канцелярита)" : ""}; открыто говорит о риске, зрелище, ошибках своих и чужих, не боится самоиронии и честных признаний про нервы на бровке.`
    }
  };

  return {
    archetype,
    label: guides[archetype].label,
    promptGuide: guides[archetype].promptGuide
  };
}

function resolvePlayerSpeechPersona(pObj: any, pos = "ЦП", ageRaw?: any, seed = 0): {
  archetype: PlayerVoiceArchetype;
  label: string;
  promptGuide: string;
} {
  const charL = String(pObj?.character || "").toLowerCase();
  const styleL = String(pObj?.style || "").toLowerCase();
  const natL = String(pObj?.nation || pObj?.nationality || "").toLowerCase();
  const age = Number(ageRaw ?? pObj?.age ?? 25) || 25;
  const posU = String(pos || pObj?.pos || "ЦП").toUpperCase();

  let archetype: PlayerVoiceArchetype;
  if (/дерзк|жёстк|жестк|вспыль|упрям|конфликт|остр|прямолин|нетерп|бунтар|агресс|эмоц/.test(charL)) {
    archetype = "hothead_edgy";
  } else if (/лидер|вожак|капитан|опыт|авторитет|боев|характер|волев/.test(charL) || age >= 29) {
    archetype = "veteran_leader";
  } else if (age <= 21 || /молод|скромн|нервн|застенч|голодн|старат|горяч/.test(charL)) {
    archetype = "young_hungry";
  } else if (posU === "ВР" || posU === "GK" || /хладнокров|спокой|выдерж|сдержан|молчалив|суров|работяг/.test(charL)) {
    archetype = "stoic_concise";
  } else if ((natL && !/росси|белорус|казах/.test(natL)) || /креатив|технич|кураж|уверен|амбиц|артист|ярк|смел/.test(charL + " " + styleL)) {
    archetype = "flair_expressive";
  } else {
    const pool: PlayerVoiceArchetype[] = [
      "hothead_edgy",
      "veteran_leader",
      "young_hungry",
      "stoic_concise",
      "flair_expressive"
    ];
    archetype = pool[Math.abs(seed) % pool.length];
  }

  const guides: Record<PlayerVoiceArchetype, { label: string; promptGuide: string }> = {
    hothead_edgy: {
      label: "колючий и вспыльчивый",
      promptGuide: "Манера игрока: на взводе, язвительный, без фильтра. Огрызается на неудобные вопросы, открыто злится на судей, промахи или бардак на поле, может бросить встречный вопрос («Вы сами-то видели этот стык?») или обрезать разговор."
    },
    veteran_leader: {
      label: "жёсткий ветеран раздевалки",
      promptGuide: "Манера игрока: тяжёлый голос авторитета из раздевалки — без розовых очков, напрямую называет вещи своими именами («развалились на 10 минут», «так в футбол не играют»), требует ответственности от партнёров и от себя."
    },
    young_hungry: {
      label: "живой и нефильтрованный молодой",
      promptGuide: "Манера игрока: ещё не натренирован штампами пресс-службы — говорит сбитым дыханием на живом адреналине, искренне выпаливает про мандраж, злость на себя, подсказ тренера или радость без фальшивой скромности."
    },
    stoic_concise: {
      label: "сухой и немногословный",
      promptGuide: "Манера игрока: суровый, лаконичный, без лишних эмоций и красивых оборотов. Короткие рубленые фразы («Забей мы свои два — вопросов бы не было»), раздражается от пустого хайпа и журналистской драмы."
    },
    flair_expressive: {
      label: "эмоциональный и азартный",
      promptGuide: `Манера игрока: живой, эмоциональный, с драйвом${natL && !/росси|белорус|казах/.test(natL) ? " (прямые энергичные фразы без канцеляризмов)" : ""}; говорит про кураж, трибуны, жёсткие стыки и самолюбие, не стесняется самоиронии или дерзкой уверенности.`
    }
  };

  return {
    archetype,
    label: guides[archetype].label,
    promptGuide: guides[archetype].promptGuide
  };
}

function buildMatchPainPointsNote(params: {
  events: any[];
  homeName: string;
  awayName: string;
  hg: number;
  ag: number;
  htH: number;
  htA: number;
  stats?: any;
  derby?: boolean;
}): string[] {
  const { events = [], homeName, awayName, hg, ag, htH, htA, stats, derby } = params;
  const hooks: string[] = [];
  const goals = events.filter((e: any) => e?.type === "goal" || e?.type === "own_goal");
  const reds = events.filter((e: any) => e?.type === "red" || e?.type === "second_yellow");
  const vars = events.filter((e: any) => e?.type === "var" || e?.type === "ref_error" || e?.disallowedGoal);
  const penMisses = events.filter((e: any) => e?.type === "pen_miss");
  const lateGoals = goals.filter((e: any) => Number(e?.min || 0) >= 80);
  const ownGoals = goals.filter((e: any) => e?.type === "own_goal");
  const earlySubs = events.filter((e: any) => e?.type === "sub" && Number(e?.min || 0) <= 55);
  const hT = stats?.teams?.home || {};
  const aT = stats?.teams?.away || {};

  if (htH > htA && hg <= ag) {
    hooks.push(`«${homeName}» вела к перерыву (${htH}:${htA}), но упустила преимущество во 2-м тайме (${hg}:${ag}) — жёсткий повод спросить тренера и игроков о провале после перерыва.`);
  }
  if (htA > htH && ag <= hg) {
    hooks.push(`«${awayName}» вела к перерыву (${htH}:${htA}), но развалилась/отдала матч во 2-м тайме (${hg}:${ag}) — неудобный вопрос о характере и заменах.`);
  }
  if (goals.length >= 2) {
    for (let i = 1; i < goals.length; i++) {
      if (goals[i].team !== goals[i - 1].team && Number(goals[i].min || 0) - Number(goals[i - 1].min || 0) <= 7) {
        const lostFocus = goals[i].team === "home" ? awayName : homeName;
        hooks.push(`Быстрый ответный мяч: «${lostFocus}» пропустила на ${goals[i].min}' сразу после своего гола (${goals[i - 1].min}') — повод уколоть за потерю концентрации.`);
        break;
      }
    }
  }
  if (lateGoals.length) {
    const lg = lateGoals[lateGoals.length - 1];
    hooks.push(`Развязка на ${lg.min}-й минуте — острый вопрос про нервы, усталость и ошибки в концовке.`);
  }
  if (reds.length) {
    const r = reds[0];
    const rSide = r.team === "home" ? homeName : awayName;
    const rPl = Array.isArray(r.players) && r.players[0] ? r.players[0] : (r.person || "игрок");
    hooks.push(`Удаление (${r.min}', ${rPl}, «${rSide}») — жёсткий вопрос про дисциплину, потерю головы или спорность красной.`);
  }
  if (vars.length) {
    hooks.push(`Спорный VAR / судейский инцидент (${vars.map((v: any) => `${v.min}'`).join(", ")}) — провокационный вопрос: мешал судья или команда сама ищет оправдания.`);
  }
  if (ownGoals.length) {
    hooks.push(`Автогол на ${ownGoals[0].min}' — крайне неловкая тема для обороны и тренера.`);
  }
  if (penMisses.length) {
    hooks.push(`Нереализованный пенальти (${penMisses[0].min}') — болезненный вопрос про нервы бьющего и упущенный шанс.`);
  }
  if (Number(hT.sot ?? 99) <= 2 && hg === 0) {
    hooks.push(`«${homeName}» почти не била в створ дома (${hT.sot ?? 0} уд. в створ) — неудобный вопрос про стерильность атаки под свист трибун.`);
  }
  if (Number(aT.sot ?? 99) <= 2 && ag === 0) {
    hooks.push(`«${awayName}» практически не создала остроты в створ (${aT.sot ?? 0}) — вопрос, зачем вообще ехали играть настолько трусливо/беззубо.`);
  }
  if (earlySubs.length) {
    const es = earlySubs[0];
    const outNm = Array.isArray(es.players) && es.players[1] ? es.players[1] : "";
    if (outNm) hooks.push(`Ранняя замена ${outNm} на ${es.min}' — можно спросить тренера, был ли это провал выбора старта.`);
  }
  if (hg === 0 && ag === 0) {
    hooks.push(`Нулевая ничья 0:0 — колкий вопрос про отсутствие риска и скучную концовку для болельщиков.`);
  }
  if (Math.abs(hg - ag) >= 3) {
    const loser = hg < ag ? homeName : awayName;
    hooks.push(`Крупный разгром ${hg}:${ag} — безжалостный вопрос тренеру «${loser}» про провал плана, стыд перед фанатами и ответственность.`);
  }
  if (derby) {
    hooks.push(`Принципиальное дерби — повышенный градус, любая осечка или ошибка воспринимается как удар по самолюбию клуба.`);
  }
  return hooks.slice(0, 6);
}

function buildDynamicMotmInterview(_f: any, _best: any, _homeName: string, _awayName: string, _coachHome: any, _coachAway: any, _match?: any) {
  return { headline: "", quote: "", qa: [] as InterviewQAItem[], tacticsComment: "", mood: "" };
}

function isLegacyCannedInterview(q: string, t: string): boolean {
  const txt = `${q || ""} ${t || ""}`;
  return /Мы настраивались на тяжёлую борьбу в матче против серьёзного соперника|Мы готовились к трудному матчу, соперник оказал серьезное сопротивление|Матч получился напряжённым, но мы держали концентрацию|Установка .+ сработала: мы действовали компактно и знали, как использовать слабые зоны соперника|Установка тренера была предельно ясной: надёжность сзади/.test(txt);
}

function buildContextualInterviewAnswer(_question: string, _f: any, _motm: any, _HName: string, _AName: string, _match: any, _sideCoach: any): string {
  return "";
}

function getMatchMotm(match, fixture, homeName, awayName, coachHome, coachAway) {
  if (fixture?.tech) return null;
  const cached = Array.isArray(match?.ratings) && match.ratings.length ? match.ratings : null;
  const ratings = cached || __srvCtx.computeMatchRatings(match, fixture, homeName, awayName);
  if (!ratings.length) {
    return null;
  }
  const hg = Number(fixture?.hg ?? match?.stats?.teams?.home?.g ?? 0);
  const ag = Number(fixture?.ag ?? match?.stats?.teams?.away?.g ?? 0);
  const winTid = hg > ag ? fixture?.home : (ag > hg ? fixture?.away : null);
  const aiMotmId = match?.aiMotmId ? String(match.aiMotmId) : "";
  const topRating = ratings.reduce((mx, r) => Math.max(mx, r?.rating != null ? Number(r.rating) : 0), 0);
  const best = [...ratings].sort((a, b) =>
    (b.rating ?? -1) - (a.rating ?? -1) ||
    (aiMotmId && Math.abs(Number(b.rating || 0) - topRating) <= 0.1 ? ((String(b.playerId) === aiMotmId ? 1 : 0) - (String(a.playerId) === aiMotmId ? 1 : 0)) : 0) ||
    b.goals - a.goals ||
    b.assists - a.assists ||
    ((winTid && b.teamId === winTid ? 1 : 0) - (winTid && a.teamId === winTid ? 1 : 0)) ||
    b.saves - a.saves ||
    b.tackles - a.tackles
  )[0];
  let headline = `«${best.name}: без сглаживания углов после ${homeName} — ${awayName}»`;
  if (best.goals >= 3) {
    headline = `«${best.name} оформил хет-трик в матче ${homeName} — ${awayName}!»`;
  } else if (best.goals === 2) {
    headline = `«${best.name} оформил дубль в напряжённой встрече ${homeName} — ${awayName}»`;
  } else if (best.goals >= 1 && best.assists >= 1) {
    headline = `«${best.name} (${best.goals}+${best.assists}) вытащил атаку в матче ${homeName} — ${awayName}»`;
  } else if (best.goals >= 1) {
    headline = `«${best.name}: важный гол и честная оценка игры»`;
  } else if (best.assists >= 2) {
    headline = `«${best.name} отдал ${best.assists} голевые передачи в игре ${homeName} — ${awayName}»`;
  } else if (best.pos === "ВР" && best.saves >= 3) {
    headline = `«${best.name} (${best.saves} сейвов) откровенно высказался о работе обороны»`;
  } else if (best.tackles >= 3) {
    headline = `«${best.name} выиграл ключевые стыки (${best.tackles} отборов) в нервной игре»`;
  }
  const aiInt = match?.aiMotmInterview;
  const dyn = buildDynamicMotmInterview(fixture, best, homeName, awayName, coachHome, coachAway, match);
  const finalHeadline = (aiInt?.headline && aiInt.headline.length >= 8) ? aiInt.headline : headline;
  const aiQa = normalizeQaList(aiInt?.qa, 1, 4);
  const finalQa = aiQa.length ? aiQa : dyn.qa;
  const finalQuote = (aiInt?.quote && aiInt.quote.length >= 12) ? aiInt.quote : (finalQa[0]?.answer || dyn.quote);
  const finalMood = aiInt?.mood || dyn.mood || "blunt";
  return {
    ...best,
    pid: best.playerId,
    teamName: best.team,
    teamLogo: __srvCtx.teamLogo(best.teamId),
    headline: finalHeadline,
    interview: {
      headline: finalHeadline,
      quote: finalQuote,
      qa: finalQa,
      tacticsComment: "",
      mood: finalMood
    }
  };
}

function computeHalftimeScoreFromEvents(events: any[]): [number, number] {
  let htH = 0, htA = 0;
  const evs = Array.isArray(events) ? events : [];
  const hasHtMarker = evs.some((ev: any) => ev?.type === "halftime");
  for (const ev of evs) {
    if (ev?.type === "halftime") break;
    if (!hasHtMarker && Number(ev?.min || 0) > 45) break;
    if (ev?.type === "goal" || ev?.type === "own_goal") {
      if (ev.team === "home") htH++;
      else if (ev.team === "away") htA++;
    }
  }
  return [htH, htA];
}

function getFirstHalfEvents(events: any[]): any[] {
  const evs = Array.isArray(events) ? events : [];
  const hasHtMarker = evs.some((ev: any) => ev?.type === "halftime");
  const out: any[] = [];
  for (const ev of evs) {
    if (ev?.type === "halftime") break;
    if (!hasHtMarker && Number(ev?.min || 0) > 45) break;
    if (Number(ev?.min ?? 0) >= 0) out.push(ev);
  }
  return out;
}

function getPosGroupRu(posRaw: string): "GK" | "DEF" | "MID" | "FWD" {
  const p = String(posRaw || "").toUpperCase();
  if (p === "ВР" || p === "GK") return "GK";
  if (["ЦЗ", "ЛЗ", "ПЗ", "ЛФЗ", "ПФЗ", "ЗЩ", "ЗАЩ", "DEF", "CB", "LB", "RB"].includes(p)) return "DEF";
  if (["ЦФ", "ЛВ", "ПВ", "НП", "ФРВ", "ЛН", "ПН", "FWD", "ST", "CF", "LW", "RW"].includes(p)) return "FWD";
  return "MID";
}

function normalizeInterviewQ(q: string): string {
  return String(q || "")
    .toLowerCase()
    .replace(/«[^»]*»/g, " ")
    .replace(/\d+[:\-]\d+|\d+/g, " ")
    .replace(/[^\p{L}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function areQuestionsTooSimilar(qA: string, qB: string): boolean {
  const nA = normalizeInterviewQ(qA);
  const nB = normalizeInterviewQ(qB);
  if (!nA || !nB) return false;
  if (nA === nB) return true;
  const tokA = new Set(nA.split(" ").filter((w) => w.length >= 3));
  const tokB = new Set(nB.split(" ").filter((w) => w.length >= 3));
  if (!tokA.size || !tokB.size) return false;
  let inter = 0;
  for (const w of tokA) if (tokB.has(w)) inter++;
  const union = tokA.size + tokB.size - inter;
  return union > 0 && (inter / union) >= 0.58;
}

function ensureDistinctHalftimeSides(ht: any, fallbackHt?: any) {
  if (!ht?.home || !ht?.away) return ht;
  const homeQa: InterviewQAItem[] = Array.isArray(ht.home.qa) ? ht.home.qa : [];
  const awayQa: InterviewQAItem[] = Array.isArray(ht.away.qa) ? ht.away.qa : [];
  if (!homeQa.length || !awayQa.length) return ht;
  const fbAwayQa: InterviewQAItem[] = Array.isArray(fallbackHt?.away?.qa) ? fallbackHt.away.qa : [];
  const nextAwayQa: InterviewQAItem[] = [];
  for (let i = 0; i < awayQa.length; i++) {
    const item = awayQa[i];
    const collides = homeQa.some((h) => areQuestionsTooSimilar(h.question, item.question));
    if (!collides) {
      nextAwayQa.push(item);
      continue;
    }
    const replacement = fbAwayQa.find((cand) =>
      !homeQa.some((h) => areQuestionsTooSimilar(h.question, cand.question)) &&
      !nextAwayQa.some((prev) => areQuestionsTooSimilar(prev.question, cand.question))
    );
    if (replacement) {
      nextAwayQa.push({ ...replacement });
    } else if (awayQa.length > 1) {
      // Keep non-colliding AI items without injecting hardcoded template prose
      continue;
    } else {
      nextAwayQa.push(item);
    }
  }
  if (nextAwayQa.length) {
    ht.away.qa = nextAwayQa;
    if (nextAwayQa[0]?.answer) ht.away.quote = nextAwayQa[0].answer;
  }
  return ht;
}

function pickHalftimeInterviewPlayer(side: "home" | "away", f: any, ctx: any, events: any[]) {
  const tid = f?.[side];
  const teamName = __srvCtx.sideDisplayName(f, side);
  const starters: string[] = Array.isArray(ctx?.lineup?.[side]?.starters) ? ctx.lineup[side].starters : [];
  const firstHalf = getFirstHalfEvents(events);
  const scoreMap = new Map<string, number>();
  const pidByName = new Map<string, string>();
  const allPool = (starters.length ? starters : __srvCtx.squadOf(tid).map((p: any) => p.id)).filter(Boolean);
  for (const pid of allPool) {
    scoreMap.set(pid, 0);
    const nm = String(ctx?.names?.[pid] || __srvCtx.player(pid)?.name || "").trim().toLowerCase();
    if (nm) pidByName.set(nm, pid);
  }
  for (const ev of firstHalf) {
    if (ev?.team !== side) continue;
    const w = ev.type === "goal" || ev.type === "own_goal" ? 5
      : ev.type === "save" || ev.type === "post" ? 3
      : ev.type === "yellow" || ev.type === "red" || ev.type === "penalty" ? 2
      : ev.type === "shot" || ev.type === "tackle" || ev.type === "highlight" ? 1 : 0;
    if (!w) continue;
    const pids: string[] = Array.isArray(ev.pids) ? ev.pids : [];
    const names: string[] = Array.isArray(ev.players) ? ev.players : [];
    pids.forEach((pid, idx) => {
      if (scoreMap.has(pid)) scoreMap.set(pid, (scoreMap.get(pid) || 0) + (idx === 0 ? w : Math.max(1, w - 2)));
    });
    names.forEach((nm, idx) => {
      const pid = pidByName.get(String(nm || "").trim().toLowerCase());
      if (pid) scoreMap.set(pid, (scoreMap.get(pid) || 0) + (idx === 0 ? w : Math.max(1, w - 2)));
    });
  }
  const ranked = [...allPool].sort((a, b) => (scoreMap.get(b) || 0) - (scoreMap.get(a) || 0));
  const activePool = ranked.filter((pid) => (scoreMap.get(pid) || 0) > 0);
  const pickFrom = activePool.length >= 2 ? activePool.slice(0, Math.min(4, activePool.length)) : allPool;
  const seed = hashStrSeed(`${f?.id || "fx"}_${side}_${tid || side}_${firstHalf.length}_${side === "home" ? 17 : 53}_ht_player`);
  const chosenPid = pickFrom.length ? pickFrom[seed % pickFrom.length] : "";
  const pObj = chosenPid ? __srvCtx.player(chosenPid) : null;
  return {
    playerId: chosenPid || `${side}_ht_p`,
    playerName: ctx?.names?.[chosenPid] || pObj?.name || "Игрок основы",
    pos: ctx?.pos?.[chosenPid] || pObj?.pos || "ЦП",
    teamId: tid,
    teamName,
    teamLogo: __srvCtx.teamLogo(tid)
  };
}

function buildFallbackMatchInterviews(params: {
  fixture: any;
  events: any[];
  ctx: any;
  homeName: string;
  awayName: string;
  coachHome?: any;
  coachAway?: any;
  motm?: any;
  finalScore?: [number, number];
}) {
  const { fixture: f, events = [], ctx, homeName, awayName } = params;
  if (f?.tech) return null;
  const coachHome = params.coachHome || ctx?.coaches?.home?.coach || __srvCtx.getCoachForTeam(f?.home);
  const coachAway = params.coachAway || ctx?.coaches?.away?.coach || __srvCtx.getCoachForTeam(f?.away);
  const [htH, htA] = events.length
    ? computeHalftimeScoreFromEvents(events)
    : (Array.isArray(f?.ht) ? [Number(f.ht[0] || 0), Number(f.ht[1] || 0)] : [0, 0]);
  const htHomeP = pickHalftimeInterviewPlayer("home", f, ctx, events);
  const htAwayP = pickHalftimeInterviewPlayer("away", f, ctx, events);
  const cHomeName = coachHome?.name || `Тренер «${homeName}»`;
  const cAwayName = coachAway?.name || `Тренер «${awayName}»`;
  const motmRaw = params.motm || null;
  const motmOut = motmRaw ? {
    playerId: motmRaw.playerId || motmRaw.pid || "",
    playerName: motmRaw.name || motmRaw.playerName || "",
    pos: motmRaw.pos || "",
    teamId: motmRaw.teamId || "",
    teamName: motmRaw.teamName || motmRaw.team || "",
    teamLogo: motmRaw.teamLogo || __srvCtx.teamLogo(motmRaw.teamId),
    rating: motmRaw.rating || "7.0",
    headline: motmRaw.headline || "",
    quote: "",
    qa: [] as InterviewQAItem[],
    tacticsComment: "",
    mood: ""
  } : null;
  return {
    source: "unavailable",
    preMatch: {
      home: { coachName: cHomeName, teamId: f?.home, teamName: homeName, teamLogo: __srvCtx.teamLogo(f?.home), quote: "", qa: [] as InterviewQAItem[] },
      away: { coachName: cAwayName, teamId: f?.away, teamName: awayName, teamLogo: __srvCtx.teamLogo(f?.away), quote: "", qa: [] as InterviewQAItem[] }
    },
    halftime: {
      htScore: [htH, htA],
      home: { ...htHomeP, quote: "", qa: [] as InterviewQAItem[] },
      away: { ...htAwayP, quote: "", qa: [] as InterviewQAItem[] }
    },
    postMatch: {
      home: { coachName: cHomeName, teamId: f?.home, teamName: homeName, teamLogo: __srvCtx.teamLogo(f?.home), quote: "", qa: [] as InterviewQAItem[] },
      away: { coachName: cAwayName, teamId: f?.away, teamName: awayName, teamLogo: __srvCtx.teamLogo(f?.away), quote: "", qa: [] as InterviewQAItem[] }
    },
    motm: motmOut
  };
}

async function generateMatchInterviewsWithAI(params: {
  fixture: any;
  events: any[];
  ctx: any;
  light?: boolean;
  lightStats?: any;
  finalScore?: [number, number];
  existing?: any;
  missingSections?: {
    preHome?: boolean;
    preAway?: boolean;
    htHome?: boolean;
    htAway?: boolean;
    postHome?: boolean;
    postAway?: boolean;
    motm?: boolean;
  };
}) {
  const f = params.fixture;
  if (f?.tech) {
    return {
      interviews: null,
      hasPart1Ai: false,
      hasPart2Ai: false,
      hasAnyAi: false,
      preliminaryRatingsRes: { ratings: [], source: "formula", aiMotmId: null }
    };
  }
  const events = params.events || [];
  const ctx = params.ctx || {};
  const homeName = __srvCtx.sideDisplayName(f, "home");
  const awayName = __srvCtx.sideDisplayName(f, "away");
  const coachHome = ctx?.coaches?.home?.coach || __srvCtx.getCoachForTeam(f?.home);
  const coachAway = ctx?.coaches?.away?.coach || __srvCtx.getCoachForTeam(f?.away);
  const [hg, ag] = params.finalScore || [Number(f?.hg ?? f?.final?.[0] ?? 0), Number(f?.ag ?? f?.final?.[1] ?? 0)];
  const prelimStats = __srvCtx.computeStats(events, ctx, { final: true });
  if (params.light && params.lightStats) __srvCtx.applyLightStats(prelimStats, params.lightStats, ctx);
  const prelimMotm = getMatchMotm({ events, ctx, stats: prelimStats }, { ...f, hg, ag }, homeName, awayName, coachHome, coachAway);
  const baseObj = params.existing && typeof params.existing === "object"
    ? JSON.parse(JSON.stringify(params.existing))
    : buildFallbackMatchInterviews({
        fixture: f,
        events,
        ctx,
        homeName,
        awayName,
        coachHome,
        coachAway,
        motm: prelimMotm,
        finalScore: [hg, ag]
      });

  if (typeof __srvCtx.hasLLM !== "function" || !__srvCtx.hasLLM() || typeof __srvCtx.llmJSON !== "function") {
    return null;
  }

  try {
    const [htH, htA] = baseObj.halftime.htScore;
    const firstHalfEvLines: string[] = [];
    const secondHalfEvLines: string[] = [];
    let subsCount = 0;
    let cardsCount = 0;
    for (const ev of events) {
      if (ev?.type === "sub") subsCount++;
      if (ev?.type === "yellow" || ev?.type === "red") cardsCount++;
      if (["goal", "own_goal", "red", "penalty", "var", "ref_error", "post", "save", "sub", "injury"].includes(ev?.type)) {
        const sLbl = ev.team === "home" ? homeName : ev.team === "away" ? awayName : "";
        const pl = Array.isArray(ev.players) && ev.players.length ? ` (${ev.players.join(", ")})` : "";
        const line = `${ev.min}' ${ev.type}${sLbl ? ` [${sLbl}]` : ""}${pl}: ${String(ev.text || "").slice(0, 95)}`;
        if (Number(ev?.min || 0) <= 45) {
          if (firstHalfEvLines.length < 14) firstHalfEvLines.push(line);
        } else {
          if (secondHalfEvLines.length < 16) secondHalfEvLines.push(line);
        }
      }
    }
    const hT = prelimStats?.teams?.home || {};
    const aT = prelimStats?.teams?.away || {};
    const possH = Array.isArray(prelimStats?.poss) ? prelimStats.poss[0] : 50;
    const htHomeCard = baseObj.halftime.home.playerId ? __srvCtx.player(baseObj.halftime.home.playerId) : null;
    const htAwayCard = baseObj.halftime.away.playerId ? __srvCtx.player(baseObj.halftime.away.playerId) : null;
    const motmCard = (prelimMotm?.pid || prelimMotm?.playerId) ? __srvCtx.player(prelimMotm.pid || prelimMotm.playerId) : null;
    const seed = hashStrSeed(`${f?.id || "m"}_${homeName}_${awayName}_${hg}_${ag}`);
    const cHomePersona = resolveCoachSpeechPersona(coachHome, seed);
    const cAwayPersona = resolveCoachSpeechPersona(coachAway, seed ^ 0x51f29a13);
    const htHomePersona = resolvePlayerSpeechPersona(htHomeCard, baseObj.halftime.home.pos, htHomeCard?.age, seed ^ 0x13579bdf);
    const htAwayPersona = resolvePlayerSpeechPersona(htAwayCard, baseObj.halftime.away.pos, htAwayCard?.age, seed ^ 0x2468ace1);
    const motmPersona = resolvePlayerSpeechPersona(motmCard, baseObj.motm?.pos || "ЦП", motmCard?.age, seed ^ 0x7a3b91cd);
    const painPoints = buildMatchPainPointsNote({
      events,
      homeName,
      awayName,
      hg,
      ag,
      htH,
      htA,
      stats: prelimStats,
      derby: !!f?.derby
    });

    const sys = `Ты — жёсткий спортивный корреспондент в микст-зоне и на пресс-конференции РПЛ + сценарист живых футбольных диалогов.
Твоя главная задача — УНИЧТОЖИТЬ однотипность и пресс-службовский картон! Каждый спикер должен звучать КАК РАЗНЫЙ ЖИВОЙ ЧЕЛОВЕК со своим характером, ритмом речи, эмоциями и реакцией на давление.

ЖЕЛЕЗНЫЕ ПРАВИЛА РЕАЛИЗМА:
1. РАЗНЫЕ МАНЕРЫ ОБЩЕНИЯ (КРИТИЧНО!):
   - Никогда не заставляй обоих тренеров и игроков говорить одним ровным «журнальным» языком!
   - Строго соблюдай переданный ниже голосовой паспорт каждого спикера (кто-то язвит и бросает встречные вопросы журналисту, кто-то взрывается с «!», кто-то суров и рубит короткими фразами, кто-то сдержан с холодком, кто-то говорит как молодой игрок на адреналине или уставший ветеран).
2. БАЛАНС ОБЫЧНЫХ И НЕУДОБНЫХ ВОПРОСОВ (КАК В РЕАЛЬНОЙ ЖИЗНИ!):
   - Не делай КАЖДОЕ интервью сплошным допросом с наездами! Большинство вопросов — живые, предметные и футбольные (выбор старта, атмосфера трибун, конкретные голы/сейвы, физика, дорога, интрига матча).
   - Очень неудобные и колкие вопросы задавай НЕ всегда, а ИНОГДА и ПО ДЕЛУ: когда в матче есть реальная болевая точка (упущенное преимущество, провальная замена, красная, привоз, ноль ударов, разгром, спорный VAR) либо примерно в 1 из 3–4 вопросов для журналистской остроты.
3. ЖИВЫЕ, КОЛКИЕ И ЭМОЦИОНАЛЬНЫЕ ОТВЕТЫ (БЕЗ ШТАМПОВ ПРЕСС-СЛУЖБЫ):
   - СТРОГО ЗАПРЕЩЕНЫ штампы вроде «мы настраивались на тяжёлую борьбу», «ребята отдали все силы», «будем работать на тренировках», «главное — три очка и командный дух».
   - Даже на обычный вопрос спикер отвечает в своём характере: с живыми эмоциями, иронией, усталостью, самокритикой, встречной репликой или (на особенно провокационный вопрос при плохом исходе) коротким отказом. Без матерной брани.
   - НИ ОДИН вопрос в рамках всего матча не должен повторяться или зеркалить другой блок!
4. ГЛАВНЫЕ ТРЕНЕРЫ ТОЛЬКО ДО И ПОСЛЕ МАТЧА:
   - ДО МАТЧА (preMatchHome, preMatchAway): ОБЯЗАТЕЛЬНО по 3–4 РАЗНЫХ вопроса и ответа каждому тренеру (состав и стартовый план, атмосфера/погода/выезд, стандарты/скамейка и, при случае, один колючий вопрос — БЕЗ предсказаний счёта и минут голов!).
   - ПОСЛЕ МАТЧА (postMatchHome, postMatchAway): ОБЯЗАТЕЛЬНО по 3–4 РАЗНЫХ вопроса и характерных ответа каждому тренеру по итогам игры.
5. В ПЕРЕРЫВЕ (halftimePlayerHome, halftimePlayerAway): интервью дают ТОЛЬКО 2 игрока — по одному от каждой команды (тренеров в перерыве НЕ интервьюируем!). ОБЯЗАТЕЛЬНО по 3–4 ПОЛНОСТЬЮ РАЗНЫХ вопроса и ответа строго по событиям 1-го тайма и счёту ${htH}:${htA} (игроки НЕ знают 2-й тайм!). КАТЕГОРИЧЕСКИ ЗАПРЕЩЕНО задавать обоим игрокам одинаковые, шаблонные или зеркальные вопросы!
6. ЛУЧШИЙ ИГРОК МАТЧА ПОСЛЕ МАТЧА (motmQa): ОБЯЗАТЕЛЬНО 3–4 РАЗНЫХ живых вопроса и эмоциональных ответа (вплоть до раздражения или отказа при тяжёлом поражении). СТРОГО ЗАПРЕЩЕНО спрашивать лучшего игрока о тактике, схемах или установках тренера, и игрок НЕ должен рассуждать о тактике!
Отвечай строго одним JSON-объектом.`;

    const miss = params.missingSections;
    const onlyMissingHint = miss
      ? `\nСгенерируй как минимум следующие недостающие блоки (остальные можно также выдать свежими или краткими): ${Object.entries(miss).filter(([, v]) => v).map(([k]) => k).join(", ")}.`
      : "";

    const motmRel = motmCard?.id && __srvCtx.getPlayerRelationshipsSummary
      ? __srvCtx.getPlayerRelationshipsSummary(__srvCtx.getRelationshipsCtx(), motmCard)
      : null;
    const motmRelTxt = [
      motmRel?.favoriteCoach?.isCurrentClubCoach ? `любимый тренер — ${motmRel.favoriteCoach.name}` : "",
      motmRel?.favoriteDirector?.isCurrentClubDirector ? `доверительные отношения с гендиректором (${motmRel.favoriteDirector.name})` : "",
      motmRel?.isClubFavoritePlayer ? `любимый игрок гендиректора` : "",
    ].filter(Boolean).join(", ");
    const user = `Матч: ${homeName} ${hg}:${ag} ${awayName} (после 1-го тайма ${htH}:${htA})${f?.derby ? " — ДЕРБИ" : ""}${f?.pen ? `, серия пенальти ${f.pen.hg}:${f.pen.ag}` : ""}.
Турнир: ${__srvCtx.compName(f) || f.comp} (${__srvCtx.roundLabel(f) || ""}). Погода: ${f?.weatherShort || f?.weather || "обычная"}.
Статистика: владение ${possH}:${100 - possH}%, удары ${hT.sh ?? 0}:${aT.sh ?? 0} (в створ ${hT.sot ?? 0}:${aT.sot ?? 0}), xG ${hT.xg ?? 0}:${aT.xg ?? 0}, карточки: ${cardsCount}, замен: ${subsCount}.

ГОЛОСОВЫЕ ПАСПОРТА И ХАРАКТЕРЫ СПИКЕРОВ (ОБЯЗАТЕЛЬНО СОБЛЮДАЙ РАЗНИЦУ!):
- Тренер «${homeName}» (до и после матча): ${baseObj.preMatch.home.coachName} | характер: ${coachHome?.temperament || "уравновешенный"} | архетип: ${cHomePersona.label}. ${cHomePersona.promptGuide}
- Тренер «${awayName}» (до и после матча): ${baseObj.preMatch.away.coachName} | характер: ${coachAway?.temperament || "уравновешенный"} | архетип: ${cAwayPersona.label}. ${cAwayPersona.promptGuide}
- Игрок «${homeName}» в перерыве: ${baseObj.halftime.home.playerName} (${baseObj.halftime.home.pos}${htHomeCard?.age ? `, ${htHomeCard.age} л.` : ""}${htHomeCard?.character ? `, характер: ${htHomeCard.character}` : ""}) | архетип: ${htHomePersona.label}. ${htHomePersona.promptGuide}
- Игрок «${awayName}» в перерыве: ${baseObj.halftime.away.playerName} (${baseObj.halftime.away.pos}${htAwayCard?.age ? `, ${htAwayCard.age} л.` : ""}${htAwayCard?.character ? `, характер: ${htAwayCard.character}` : ""}) | архетип: ${htAwayPersona.label}. ${htAwayPersona.promptGuide}
- Лучший игрок матча (MOTM, после матча): ${baseObj.motm?.playerName || baseObj.halftime.home.playerName} (${baseObj.motm?.teamName || homeName}, поз. ${baseObj.motm?.pos || "ЦП"}${motmCard?.age ? `, ${motmCard.age} л.` : ""}${baseObj.motm?.rating != null ? `, оценка ${baseObj.motm.rating}` : ""}, голы ${prelimMotm?.goals || 0}, ассисты ${prelimMotm?.assists || 0}, сейвы ${prelimMotm?.saves || 0}, отборы ${prelimMotm?.tackles || 0}${motmCard?.character ? `, характер: ${motmCard.character}` : ""}${motmRelTxt ? `, личные связи: ${motmRelTxt}` : ""}) | архетип: ${motmPersona.label}. ${motmPersona.promptGuide}

БОЛЕВЫЕ ТОЧКИ МАТЧА (ИСПОЛЬЗУЙ ДЛЯ ОСТРЫХ ВОПРОСОВ ПО СИТУАЦИИ, А НЕ В КАЖДОМ ПУНКТЕ):
${painPoints.length ? painPoints.map((h) => `- ${h}`).join("\n") : `- Обычная боевая игра без явных скандалов: сочетай предметные футбольные вопросы и редкую журнальную колкость.`}

События 1-го тайма (ТОЛЬКО для перерыва):
${firstHalfEvLines.length ? firstHalfEvLines.join("\n") : "Упорная позиционная борьба без голов и удалений в первом тайме."}

События 2-го тайма и концовки:
${secondHalfEvLines.length ? secondHalfEvLines.join("\n") : "Второй тайм прошёл в плотной борьбе без крупных инцидентов."}${onlyMissingHint}

Верни строго JSON вида (В КАЖДОМ массиве ОБЯЗАТЕЛЬНО по 3–4 РАЗНЫХ вопроса и ответа!):
{
  "preMatchHome": [ { "question": "вопрос 1", "answer": "..." }, { "question": "вопрос 2", "answer": "..." }, { "question": "вопрос 3", "answer": "..." } ],
  "preMatchAway": [ { "question": "вопрос 1", "answer": "..." }, { "question": "вопрос 2", "answer": "..." }, { "question": "вопрос 3", "answer": "..." } ],
  "halftimePlayerHome": [ { "question": "вопрос 1 по 1-му тайму", "answer": "..." }, { "question": "вопрос 2", "answer": "..." }, { "question": "вопрос 3", "answer": "..." } ],
  "halftimePlayerAway": [ { "question": "другой вопрос 1 по 1-му тайму", "answer": "..." }, { "question": "вопрос 2", "answer": "..." }, { "question": "вопрос 3", "answer": "..." } ],
  "postMatchHome": [ { "question": "вопрос 1", "answer": "..." }, { "question": "вопрос 2", "answer": "..." }, { "question": "вопрос 3", "answer": "..." } ],
  "postMatchAway": [ { "question": "вопрос 1", "answer": "..." }, { "question": "вопрос 2", "answer": "..." }, { "question": "вопрос 3", "answer": "..." } ],
  "motmHeadline": "яркий нешаблонный заголовок для интервью лучшего игрока",
  "motmQa": [ { "question": "не про тактику! 1", "answer": "..." }, { "question": "вопрос 2", "answer": "..." }, { "question": "вопрос 3", "answer": "..." } ],
  "motmMood": "tense | irritated | proud | blunt | refusal | fired_up"
}`;

    const aiRes: any = await __srvCtx.aiCtx.run({ ai: true, calls: 0, cap: 2 }, async () =>
      __srvCtx.llmJSON(sys, user, { task: "match-interviews", temp: 0.88, max: 8500 })
    );
    if (aiRes && typeof aiRes === "object") {
      const applyQaPureAi = (target: any, rawList: any, legacyStr: any, maxQ: number, onlyIfMissing: boolean): boolean => {
        if (!target) return false;
        if (onlyIfMissing && target._isAi) return true;
        const qa = normalizeQaList(rawList, 1, maxQ);
        if (qa.length) {
          target.qa = qa;
          target.quote = qa[0].answer;
          target._isAi = true;
          return true;
        }
        const s = stripOuterQuotes(String(legacyStr || "")).slice(0, 420).trim();
        if (s.length >= 12) {
          target.quote = s;
          target.qa = [{ question: "Как вы оцените этот эпизод и игру?", answer: s }];
          target._isAi = true;
          return true;
        }
        return false;
      };

      const onlyMiss = !!miss;
      applyQaPureAi(baseObj.preMatch.home, aiRes.preMatchHome, typeof aiRes.preMatchHome === "string" ? aiRes.preMatchHome : "", 4, onlyMiss);
      applyQaPureAi(baseObj.preMatch.away, aiRes.preMatchAway, typeof aiRes.preMatchAway === "string" ? aiRes.preMatchAway : "", 4, onlyMiss);
      applyQaPureAi(baseObj.halftime.home, aiRes.halftimePlayerHome, aiRes.halftimeHome, 4, onlyMiss);
      applyQaPureAi(baseObj.halftime.away, aiRes.halftimePlayerAway, aiRes.halftimeAway, 4, onlyMiss);
      ensureDistinctHalftimeSides(baseObj.halftime);
      applyQaPureAi(baseObj.postMatch.home, aiRes.postMatchHome, typeof aiRes.postMatchHome === "string" ? aiRes.postMatchHome : "", 4, onlyMiss);
      applyQaPureAi(baseObj.postMatch.away, aiRes.postMatchAway, typeof aiRes.postMatchAway === "string" ? aiRes.postMatchAway : "", 4, onlyMiss);

      if (baseObj.motm && (!onlyMiss || !baseObj.motm._isAi)) {
        const mh = stripOuterQuotes(String(aiRes.motmHeadline || "")).slice(0, 160).trim();
        if (mh.length >= 8) baseObj.motm.headline = mh;
        const mQa = normalizeQaList(aiRes.motmQa, 1, 4);
        if (mQa.length) {
          baseObj.motm.qa = mQa;
          baseObj.motm.quote = mQa[0].answer;
          baseObj.motm._isAi = true;
        } else {
          const mq = stripOuterQuotes(String(aiRes.motmQuote || "")).slice(0, 600).trim();
          if (mq.length >= 12) {
            baseObj.motm.quote = mq;
            baseObj.motm._isAi = true;
          }
        }
        baseObj.motm.tacticsComment = "";
        if (aiRes.motmMood) baseObj.motm.mood = String(aiRes.motmMood).slice(0, 32);
      }
      baseObj.source = "ai";
    }
  } catch (e: any) {
    console.warn("generateMatchInterviewsWithAI unavailable:", e?.message || e);
    return null;
  }
  if (baseObj.source !== "ai") return null;
  ensureDistinctHalftimeSides(baseObj.halftime);
  return baseObj;
}

function assembleMatchInterviewsFromParts(params: {
  fixture: any;
  events: any[];
  ctx: any;
  part1?: any;
  part2?: any;
  ratingsData?: any;
  finalScore?: [number, number];
}) {
  const f = params.fixture;
  const events = params.events || [];
  const ctx = params.ctx || {};
  const homeName = __srvCtx.sideDisplayName(f, "home");
  const awayName = __srvCtx.sideDisplayName(f, "away");
  const coachHome = ctx?.coaches?.home?.coach || __srvCtx.getCoachForTeam(f?.home);
  const coachAway = ctx?.coaches?.away?.coach || __srvCtx.getCoachForTeam(f?.away);
  const [hg, ag] = params.finalScore || [Number(f?.hg ?? f?.final?.[0] ?? 0), Number(f?.ag ?? f?.final?.[1] ?? 0)];
  const prelimStats = __srvCtx.computeStats(events, ctx, { final: true });
  const preliminaryRatingsRes = (params.ratingsData && Array.isArray(params.ratingsData.ratings) && params.ratingsData.ratings.length > 0)
    ? __srvCtx.mergeMatchRatingsResult(__srvCtx.computeMatchRatings({ events, ctx, stats: prelimStats }, { ...f, hg, ag }, homeName, awayName), params.ratingsData)
    : null;
  const prelimMotm = getMatchMotm({
    events,
    ctx,
    stats: prelimStats,
    ...(preliminaryRatingsRes ? {
      ratings: preliminaryRatingsRes.ratings,
      aiMotmId: preliminaryRatingsRes.aiMotmId,
      aiMotmInterview: preliminaryRatingsRes.aiMotmInterview
    } : {})
  }, { ...f, hg, ag }, homeName, awayName, coachHome, coachAway);

  const fallback = buildFallbackMatchInterviews({
    fixture: f,
    events,
    ctx,
    homeName,
    awayName,
    coachHome,
    coachAway,
    motm: prelimMotm,
    finalScore: [hg, ag]
  });

  const p1 = params.part1 && typeof params.part1 === "object" ? params.part1 : null;
  const p2 = params.part2 && typeof params.part2 === "object" ? params.part2 : null;
  const rd = params.ratingsData && typeof params.ratingsData === "object" ? params.ratingsData : null;

  const applyQaBlock = (target: any, rawItem: any, maxQ: number): boolean => {
    if (!target || rawItem == null) return false;
    const rawList = Array.isArray(rawItem) ? rawItem : (Array.isArray(rawItem?.qa) ? rawItem.qa : null);
    const qa = rawList ? normalizeQaList(rawList, 1, maxQ) : [];
    if (qa.length) {
      target.qa = qa;
      target.quote = qa[0].answer;
      target._isAi = true;
      return true;
    }
    const legacyStr = typeof rawItem === "string" ? rawItem : (rawItem?.quote || rawItem?.answer || "");
    const s = stripOuterQuotes(String(legacyStr || "")).slice(0, 420).trim();
    if (s.length >= 12) {
      target.quote = s;
      target.qa = [{ question: "Короткий комментарий по ситуации", answer: s }];
      target._isAi = true;
      return true;
    }
    return false;
  };

  let hasPreHomeAi = false;
  let hasPreAwayAi = false;
  let hasHtHomeAi = false;
  let hasHtAwayAi = false;
  let hasPostHomeAi = false;
  let hasPostAwayAi = false;
  let hasMotmAi = false;

  if (p1) {
    hasPreHomeAi = applyQaBlock(fallback.preMatch.home, p1.preMatchHome ?? p1.preMatch?.home, 4);
    hasPreAwayAi = applyQaBlock(fallback.preMatch.away, p1.preMatchAway ?? p1.preMatch?.away, 4);

    const idx = ctx?.names ? __srvCtx.indexNames(ctx) : [];
    for (const side of ["home", "away"] as const) {
      const rawHt = side === "home"
        ? (p1.halftimePlayerHome ?? p1.halftimeHome ?? p1.halftime?.home)
        : (p1.halftimePlayerAway ?? p1.halftimeAway ?? p1.halftime?.away);
      if (!rawHt) continue;
      const candName = typeof rawHt === "object" && !Array.isArray(rawHt)
        ? String(rawHt.playerName || rawHt.name || rawHt.player || "").trim()
        : "";
      if (candName && idx.length) {
        const pid = __srvCtx.resolve(idx, candName, side);
        if (pid) {
          const pObj = __srvCtx.player(pid);
          fallback.halftime[side].playerId = pid;
          fallback.halftime[side].playerName = ctx?.names?.[pid] || pObj?.name || candName;
          fallback.halftime[side].pos = ctx?.pos?.[pid] || pObj?.pos || fallback.halftime[side].pos;
        }
      }
      const okHt = applyQaBlock(fallback.halftime[side], rawHt, 4);
      if (side === "home") hasHtHomeAi = okHt;
      else hasHtAwayAi = okHt;
    }
  }

  if (p2) {
    hasPostHomeAi = applyQaBlock(fallback.postMatch.home, p2.postMatchHome ?? p2.postMatch?.home, 4);
    hasPostAwayAi = applyQaBlock(fallback.postMatch.away, p2.postMatchAway ?? p2.postMatch?.away, 4);
  }

  const miRaw = rd?.motmInterview || rd?.motm_interview || p2?.motmInterview || p2?.motm_interview || p2?.motm || null;
  if (fallback.motm && miRaw && typeof miRaw === "object") {
    const mh = stripOuterQuotes(String(miRaw.headline || "")).slice(0, 160).trim();
    if (mh.length >= 8) fallback.motm.headline = mh;
    const mQa = normalizeQaList(miRaw.qa, 1, 4);
    if (mQa.length) {
      fallback.motm.qa = mQa;
      fallback.motm.quote = mQa[0].answer;
      fallback.motm._isAi = true;
      hasMotmAi = true;
    } else {
      const mq = stripOuterQuotes(String(miRaw.quote || "")).slice(0, 600).trim();
      if (mq.length >= 12) {
        fallback.motm.quote = mq;
        fallback.motm._isAi = true;
        hasMotmAi = true;
      }
    }
    fallback.motm.tacticsComment = "";
    if (miRaw.mood) fallback.motm.mood = String(miRaw.mood).slice(0, 32);
  }

  const hasPart1Ai = hasPreHomeAi || hasPreAwayAi || hasHtHomeAi || hasHtAwayAi;
  const hasPart2Ai = hasPostHomeAi || hasPostAwayAi || hasMotmAi;
  const allAiComplete = hasPreHomeAi && hasPreAwayAi && hasHtHomeAi && hasHtAwayAi && hasPostHomeAi && hasPostAwayAi && (!fallback.motm || hasMotmAi);

  if (!hasPart1Ai && !hasPart2Ai) {
    return {
      interviews: null,
      hasPart1Ai: false,
      hasPart2Ai: false,
      hasAnyAi: false,
      allAiComplete: false,
      missingSections: {
        preHome: true,
        preAway: true,
        htHome: true,
        htAway: true,
        postHome: true,
        postAway: true,
        motm: Boolean(fallback.motm),
      },
      preliminaryRatingsRes
    };
  }
  fallback.source = "ai";
  if (!hasPreHomeAi) fallback.preMatch.home = null;
  if (!hasPreAwayAi) fallback.preMatch.away = null;
  if (!hasPreHomeAi && !hasPreAwayAi) fallback.preMatch = null;
  if (!hasHtHomeAi) fallback.halftime.home = null;
  if (!hasHtAwayAi) fallback.halftime.away = null;
  if (!hasHtHomeAi && !hasHtAwayAi) fallback.halftime = null;
  if (!hasPostHomeAi) fallback.postMatch.home = null;
  if (!hasPostAwayAi) fallback.postMatch.away = null;
  if (!hasPostHomeAi && !hasPostAwayAi) fallback.postMatch = null;
  if (fallback.motm && !hasMotmAi) fallback.motm = null;
  if (fallback.halftime) ensureDistinctHalftimeSides(fallback.halftime);

  return {
    interviews: fallback,
    hasPart1Ai,
    hasPart2Ai,
    hasAnyAi: hasPart1Ai || hasPart2Ai,
    allAiComplete,
    missingSections: {
      preHome: !hasPreHomeAi,
      preAway: !hasPreAwayAi,
      htHome: !hasHtHomeAi,
      htAway: !hasHtAwayAi,
      postHome: !hasPostHomeAi,
      postAway: !hasPostAwayAi,
      motm: Boolean(fallback.motm && !hasMotmAi),
    },
    preliminaryRatingsRes
  };
}

var RU_AWARD_MONTHS = [
  "Январь", "Февраль", "Март", "Апрель", "Май", "Июнь",
  "Июль", "Август", "Сентябрь", "Октябрь", "Ноябрь", "Декабрь"
];

function formatAwardMonthLabelRu(ym) {
  const [y, m] = String(ym || "").split("-");
  const idx = parseInt(m, 10) - 1;
  return idx >= 0 && idx < 12 ? `${RU_AWARD_MONTHS[idx]} ${y}` : String(ym || "");
}

function awardPosBucket(pos) {
  const p = String(pos || "").toUpperCase();
  if (p === "ВР" || p === "GK") return "gk";
  if (["ЦЗ", "ЛЗ", "ПЗ", "ЛФЗ", "ПФЗ", "ЗАЩ", "DEF", "CB", "LB", "RB"].includes(p)) return "def";
  if (["ЛВ", "ПВ", "ЦФ", "СТ", "НАП", "FWD", "ST", "LW", "RW"].includes(p)) return "fwd";
  return "mid";
}

function awardNormPos(pos) {
  const p = String(pos || "").trim().toUpperCase();
  if (p === "GK") return "ВР";
  if (p === "CB" || p === "DEF" || p === "ЗАЩ") return "ЦЗ";
  if (p === "LB" || p === "ЛФЗ") return "ЛЗ";
  if (p === "RB" || p === "ПФЗ") return "ПЗ";
  if (p === "DM") return "ОП";
  if (p === "CM" || p === "MID") return "ЦП";
  if (p === "AM") return "АП";
  if (p === "LM") return "ЛП";
  if (p === "RM") return "ПП";
  if (p === "LW") return "ЛВ";
  if (p === "RW") return "ПВ";
  if (p === "ST" || p === "СТ" || p === "НАП" || p === "FWD") return "ЦФ";
  return p || "ЦП";
}

function awardLineSlotPenalty(c, slotPos) {
  const prim = awardNormPos(c?.pos || "ЦП");
  const alts = Array.isArray(c?.altPositions) ? c.altPositions.map(awardNormPos) : [];
  if (prim === slotPos) return 0;
  if (alts.includes(slotPos)) return 0.08;
  const bP = awardPosBucket(prim);
  const bS = awardPosBucket(slotPos);
  if (bP !== bS) return 2.5;
  if (bS === "def") {
    if ((prim === "ЦЗ" && (slotPos === "ЛЗ" || slotPos === "ПЗ")) || ((prim === "ЛЗ" || prim === "ПЗ") && slotPos === "ЦЗ")) {
      return 0.48;
    }
    if ((prim === "ЛЗ" && slotPos === "ПЗ") || (prim === "ПЗ" && slotPos === "ЛЗ")) {
      return 0.58;
    }
    return 0.35;
  }
  if (bS === "fwd") {
    if ((prim === "ЛВ" && slotPos === "ПВ") || (prim === "ПВ" && slotPos === "ЛВ")) return 0.28;
    return 0.32;
  }
  if ((prim === "ЛП" && slotPos === "ПП") || (prim === "ПП" && slotPos === "ЛП")) return 0.25;
  if (["ОП", "ЦП", "АП"].includes(prim) && ["ОП", "ЦП", "АП"].includes(slotPos)) return 0.12;
  return 0.22;
}

function awardLineSlots(d, m, f) {
  const defSlots = d === 1 ? ["ЦЗ"]
    : d === 2 ? ["ЦЗ", "ЦЗ"]
    : d === 3 ? ["ЦЗ", "ЦЗ", "ЦЗ"]
    : d === 4 ? ["ЛЗ", "ЦЗ", "ЦЗ", "ПЗ"]
    : d === 5 ? ["ЛЗ", "ЦЗ", "ЦЗ", "ЦЗ", "ПЗ"]
    : ["ЛЗ", ...Array(Math.max(0, d - 2)).fill("ЦЗ"), "ПЗ"];
  const midSlots = m === 1 ? ["ЦП"]
    : m === 2 ? ["ЦП", "ЦП"]
    : m === 3 ? ["ОП", "ЦП", "АП"]
    : m === 4 ? ["ЛП", "ЦП", "ЦП", "ПП"]
    : m === 5 ? ["ЛП", "ОП", "ЦП", "АП", "ПП"]
    : ["ЛП", "ОП", "ЦП", "ЦП", "АП", "ПП", ...Array(Math.max(0, m - 6)).fill("ЦП")];
  const fwdSlots = f === 1 ? ["ЦФ"]
    : f === 2 ? ["ЦФ", "ЦФ"]
    : f === 3 ? ["ЛВ", "ЦФ", "ПВ"]
    : f === 4 ? ["ЛВ", "ЦФ", "ЦФ", "ПВ"]
    : ["ЛВ", ...Array(Math.max(0, f - 2)).fill("ЦФ"), "ПВ"];
  return { defSlots, midSlots, fwdSlots };
}

function awardMatchLine(pool, slots, candScore) {
  if (!slots.length || pool.length < slots.length) return null;
  const sub = pool.slice(0, Math.min(pool.length, Math.max(slots.length + 12, 20)));
  const m = slots.length;
  const assign = new Array(m).fill(-1);
  const usedIdx = new Set<number>();
  const adj = (ci, si) => candScore(sub[ci]) - awardLineSlotPenalty(sub[ci], slots[si]);
  const slotOrder = Array.from({ length: m }, (_, si) => si).sort((a, b) => {
    const isCenter = (s) => (s === "ЦЗ" || s === "ЦП" || s === "ЦФ") ? 1 : 0;
    return isCenter(slots[a]) - isCenter(slots[b]) || a - b;
  });
  for (const si of slotOrder) {
    let bestCi = -1;
    let bestVal = -Infinity;
    for (let ci = 0; ci < sub.length; ci++) {
      if (usedIdx.has(ci)) continue;
      const v = adj(ci, si);
      if (v > bestVal) {
        bestVal = v;
        bestCi = ci;
      }
    }
    if (bestCi < 0) return null;
    assign[si] = bestCi;
    usedIdx.add(bestCi);
  }
  let improved = true;
  for (let iter = 0; iter < 40 && improved; iter++) {
    improved = false;
    for (let si = 0; si < m; si++) {
      for (let sj = si + 1; sj < m; sj++) {
        const cur = adj(assign[si], si) + adj(assign[sj], sj);
        const sw = adj(assign[sj], si) + adj(assign[si], sj);
        if (sw > cur + 1e-6) {
          const tmp = assign[si];
          assign[si] = assign[sj];
          assign[sj] = tmp;
          improved = true;
        }
      }
    }
    for (let si = 0; si < m; si++) {
      const curScore = adj(assign[si], si);
      for (let ci = 0; ci < sub.length; ci++) {
        if (usedIdx.has(ci)) continue;
        const candScoreVal = adj(ci, si);
        if (candScoreVal > curScore + 1e-6) {
          usedIdx.delete(assign[si]);
          usedIdx.add(ci);
          assign[si] = ci;
          improved = true;
        }
      }
    }
  }
  return assign.map((ci, si) => ({ ...sub[ci], slotPos: slots[si] }));
}

function getRoundAwardsCacheKey(season: string, comp: string, round: string | number): string {
  return `${String(season || __srvCtx.S())}::${String(comp || "rpl")}::${String(round || "")}`;
}

function computeRoundFxSignature(roundFx: any[]): string {
  return (roundFx || [])
    .map((f: any) => `${f.id}:${f.hg ?? ""}:${f.ag ?? ""}:${f.status || ""}:${f.pen ? `${f.pen.hg ?? ""}-${f.pen.ag ?? ""}` : ""}`)
    .sort()
    .join("|");
}

function collectRoundAwardsData(round: any, comp: any, fixtures: any[], matchesMap: any, teamsMap: any) {
  const roundFx = (fixtures || []).filter((f: any) =>
    f.comp === comp && f.status === "done" && !f.tech && (__srvCtx.roundLabel(f) === round || String(f.round) === String(round))
  );
  if (!roundFx.length) {
    return { roundFx, season: __srvCtx.S(), roundSignature: "", byPid: new Map(), coachScores: new Map(), matchBriefs: [] as any[], all: [] as any[] };
  }
  const season = String(roundFx[0]?.season || __srvCtx.S());
  const roundSignature = computeRoundFxSignature(roundFx);
  const dates = roundFx.map((f: any) => String(f.date || "")).filter(Boolean).sort();
  const minDate = dates[0] || "";
  let preTable: any[] = [];
  let curTable: any[] = [];
  try {
    preTable = minDate ? __srvCtx.table(comp, minDate) : [];
    curTable = __srvCtx.table(comp);
  } catch {
    preTable = [];
    curTable = [];
  }
  const preByTid = new Map<string, any>(preTable.map((r: any) => [String(r.id), r]));
  const curByTid = new Map<string, any>(curTable.map((r: any) => [String(r.id), r]));
  const totalTeamsInTable = Math.max(curTable.length, preTable.length, 1);

  const teamStrengthValue = (tid: string): number => {
    const r = __srvCtx.rosterOf(tid) || [];
    return r.reduce((sum: number, pl: any) => sum + Number(pl?.marketValue || 0), 0);
  };
  const findDerby = (tidA: string, tidB: string) => {
    const derbies = Array.isArray(__srvCtx.db?.derbies) ? __srvCtx.db.derbies : [];
    return derbies.find((d: any) =>
      d && ((d.a === tidA && d.b === tidB) || (d.a === tidB && d.b === tidA))
    ) || null;
  };

  const byPid = new Map<string, any>();
  const coachScores = new Map<string, any>();
  const matchBriefs: any[] = [];

  for (const f of roundFx) {
    const m = matchesMap?.[f.id];
    const hTeam = teamsMap?.[f.home] || __srvCtx.team(f.home) || {};
    const aTeam = teamsMap?.[f.away] || __srvCtx.team(f.away) || {};
    const hName = hTeam.name || __srvCtx.tn(f.home) || f.home;
    const aName = aTeam.name || __srvCtx.tn(f.away) || f.away;
    const hg = Number(f.hg ?? f.st?.teams?.home?.g ?? 0);
    const ag = Number(f.ag ?? f.st?.teams?.away?.g ?? 0);
    const derby = findDerby(f.home, f.away);
    const hPre = preByTid.get(String(f.home));
    const aPre = preByTid.get(String(f.away));
    const hCur = curByTid.get(String(f.home));
    const aCur = curByTid.get(String(f.away));
    const hPrePos = hPre?.p > 0 ? hPre.pos : (hCur?.pos || null);
    const aPrePos = aPre?.p > 0 ? aPre.pos : (aCur?.pos || null);

    const ratings = (Array.isArray(m?.ratings) && m.ratings.length)
      ? m.ratings
      : __srvCtx.computeMatchRatings(m || { stats: f.st }, f, hName, aName);
    const pStats = f.st?.players || m?.stats?.players || {};
    for (const r of ratings) {
      const pid = r.playerId || r.id;
      if (!pid) continue;
      const ps = pStats[pid] || {};
      const dbP = __srvCtx.player(pid);
      const pos = dbP?.pos || r.pos || ps.pos || "ЦП";
      const isGk = pos === "ВР";
      const g = Number(r.goals ?? ps.g ?? 0);
      const a = Number(r.assists ?? ps.a ?? 0);
      const sv = isGk ? Number(r.saves ?? ps.sv ?? 0) : 0;
      const tk = Number(r.tackles ?? ps.tk ?? 0);
      const cs = isGk ? Number(r.cs ?? ps.cs ?? 0) : 0;
      const xg = +Number(r.xg ?? ps.xg ?? 0).toFixed(2);
      const sh = Number(r.shots ?? ps.sh ?? 0);
      const yc = Number(r.yc ?? ps.yc ?? 0);
      const rc = Number(r.rc ?? ps.rc ?? 0);
      const tid = r.teamId || ps.t || f.home;
      const isHome = String(tid) === String(f.home);
      const oppTid = isHome ? f.away : f.home;
      const oppTitle = isHome ? aName : hName;
      const tObj = teamsMap?.[tid] || __srvCtx.team(tid) || {};
      const statParts: string[] = [];
      if (g > 0) statParts.push(`${g}Г`);
      if (a > 0) statParts.push(`${a}П`);
      if (isGk && sv > 0) statParts.push(`${sv} сейв.`);
      if (isGk && cs > 0) statParts.push("сух.");
      if (!statParts.length && tk > 0) statParts.push(`${tk} отб.`);
      const item = {
        pid,
        playerId: pid,
        n: r.name || ps.n || dbP?.name || "Игрок",
        name: r.name || ps.n || dbP?.name || "Игрок",
        pos,
        altPositions: __srvCtx.normalizeAltPositions(dbP?.altPositions, pos),
        team: tObj.name || r.team || __srvCtx.tn(tid),
        teamId: tid,
        teamLogo: tObj.logo || __srvCtx.teamLogo(tid),
        rating: (r.rating != null && r.rating !== "" && Number.isFinite(Number(r.rating)) && Number(r.rating) > 0) ? +Number(r.rating).toFixed(1) : null,
        g, a, sv, tk, cs, xg, sh, yc, rc,
        min: Number(r.min ?? ps.min ?? 90),
        stat: statParts.join(" · "),
        matchId: f.id,
        matchScore: `${hName} ${hg}:${ag} ${aName}`,
        side: isHome ? "home" : "away",
        teamGoals: isHome ? hg : ag,
        oppGoals: isHome ? ag : hg,
        oppId: oppTid,
        oppName: oppTitle,
        oppRank: isHome ? aPrePos : hPrePos,
        teamRank: isHome ? hPrePos : aPrePos,
        isDerby: Boolean(derby)
      };
      const prev = byPid.get(pid);
      if (!prev || (item.rating ?? -1) > (prev.rating ?? -1)) byPid.set(pid, item);
    }

    const stH = f.st?.teams?.home || m?.stats?.teams?.home || {};
    const stA = f.st?.teams?.away || m?.stats?.teams?.away || {};
    const possArr = f.st?.poss || m?.stats?.poss;
    const possH = Array.isArray(possArr) ? possArr[0] : (stH.poss ?? 50);
    const possA = Array.isArray(possArr) ? possArr[1] : (100 - possH);
    const events = Array.isArray(m?.events) ? m.events : (Array.isArray(f.events) ? f.events : []);
    const keyEvs: string[] = [];
    for (const ev of events) {
      if (["goal", "own_goal", "pen_goal", "pen_miss", "red", "var"].includes(ev?.type) || ev?.disallowedGoal) {
        const sTag = ev.team === "home" ? hName : ev.team === "away" ? aName : "";
        const txt = String(ev.text || "").replace(/\s+/g, " ").trim().slice(0, 110);
        keyEvs.push(`${ev.min}' ${ev.type}${sTag ? ` (${sTag})` : ""}: ${txt}`);
      }
    }
    const hValM = +(teamStrengthValue(f.home) / 1e6).toFixed(1);
    const aValM = +(teamStrengthValue(f.away) / 1e6).toFixed(1);
    const hCoach = __srvCtx.getCoachForTeam(f.home);
    const aCoach = __srvCtx.getCoachForTeam(f.away);
    matchBriefs.push({
      fixtureId: f.id,
      homeId: f.home,
      awayId: f.away,
      homeName: hName,
      awayName: aName,
      hg, ag,
      pen: f.pen ? `${f.pen.hg}:${f.pen.ag}` : "",
      derbyName: derby?.name || "",
      homeComp: __srvCtx.compOf(__srvCtx.team(f.home)?.comp || comp)?.name || "",
      awayComp: __srvCtx.compOf(__srvCtx.team(f.away)?.comp || comp)?.name || "",
      homeRankBefore: hPrePos,
      awayRankBefore: aPrePos,
      homeRankNow: hCur?.pos || null,
      awayRankNow: aCur?.pos || null,
      homePtsBefore: hPre?.pts ?? 0,
      awayPtsBefore: aPre?.pts ?? 0,
      homeForm: hPre?.form || hCur?.form || "",
      awayForm: aPre?.form || aCur?.form || "",
      homeValM: hValM,
      awayValM: aValM,
      homeCoach: hCoach?.name || "Главный тренер",
      awayCoach: aCoach?.name || "Главный тренер",
      statsText: `влад ${possH}%-${possA}%, уд ${stH.sh ?? 0}(${stH.sot ?? 0})-${stA.sh ?? 0}(${stA.sot ?? 0}), xG ${Number(stH.xg || 0).toFixed(2)}-${Number(stA.xg || 0).toFixed(2)}, КК ${stH.rc ?? 0}-${stA.rc ?? 0}`,
      keyEvents: keyEvs.slice(0, 14)
    });

    for (const side of ["home", "away"]) {
      const tid = f[side];
      const oppId = side === "home" ? f.away : f.home;
      const gf = side === "home" ? hg : ag;
      const ga = side === "home" ? ag : hg;
      const tObj = teamsMap?.[tid] || __srvCtx.team(tid) || {};
      const oppName = teamsMap?.[oppId]?.name || __srvCtx.tn(oppId);
      const myRank = side === "home" ? hPrePos : aPrePos;
      const oppRank = side === "home" ? aPrePos : hPrePos;
      const myVal = side === "home" ? hValM : aValM;
      const oppVal = side === "home" ? aValM : hValM;

      // Контекстная оценка даже для запасного расчёта: учитывает сенсационность и силу соперника,
      // а не разгром аутсайдера 4:0.
      const gd = gf - ga;
      const cappedGd = gd > 0 ? (Math.min(2, gd) * 0.35 + Math.max(0, gd - 2) * 0.08) : gd * 0.35;
      let upsetBonus = 0;
      if (gf > ga && myRank && oppRank) {
        const rankDiff = myRank - oppRank; // > 0 если более низкая команда обыграла более высокую
        if (rankDiff >= 3) upsetBonus += Math.min(2.6, (rankDiff / totalTeamsInTable) * 2.8);
        else if (oppRank <= 3 && myRank <= 4) upsetBonus += 1.1; // топ-матч лидеров
        else if (rankDiff <= -6) upsetBonus -= 0.7; // предсказуемая победа фаворита над аутсайдером
      } else if (gf > ga && oppVal > myVal * 1.45) {
        upsetBonus += 1.2;
      }
      const derbyBonus = derby && gf > ga ? 0.65 : (derby && gf === ga ? 0.2 : 0);
      let pts = gf > ga ? 3 : gf === ga ? 1 : 0;
      pts += cappedGd + upsetBonus + derbyBonus + (side === "away" && gf > ga ? 0.55 : 0) + (ga === 0 && gf >= ga ? 0.35 : 0);

      let reason = gf > ga
        ? `Победа над «${oppName}» (${gf}:${ga})`
        : gf === ga
          ? `Ничья с «${oppName}» (${gf}:${ga})`
          : `Матч против «${oppName}» (${gf}:${ga})`;
      if (gf > ga && myRank && oppRank && myRank - oppRank >= 4) {
        reason = `Сенсационная победа ${myRank}-й команды над ${oppRank}-й «${oppName}» (${gf}:${ga})`;
      } else if (gf > ga && derby) {
        reason = `Победа в дерби («${derby.name || oppName}») со счётом ${gf}:${ga}`;
      } else if (gf > ga && myRank && oppRank && myRank <= 3 && oppRank <= 3) {
        reason = `Ключевая победа в битве лидеров над «${oppName}» (${gf}:${ga})`;
      }

      const cur = coachScores.get(tid);
      if (!cur || pts > cur.pts) {
        coachScores.set(tid, {
          tid,
          teamName: tObj.name || __srvCtx.tn(tid),
          teamLogo: tObj.logo || __srvCtx.teamLogo(tid),
          coach: __srvCtx.getCoachForTeam(tid),
          pts,
          reason
        });
      }
    }
  }

  return {
    roundFx,
    season,
    roundSignature,
    byPid,
    coachScores,
    matchBriefs,
    all: [...byPid.values()]
  };
}

function applyCachedRoundAwards(round: any, comp: any, data: ReturnType<typeof collectRoundAwardsData>, cached: any) {
  if (!cached || cached.selectionSource !== "ai") return null;
  const starters: any[] = [];
  const usedPids = new Set<string>();
  const aiStarters = Array.isArray(cached.starters) ? cached.starters : [];
  for (const s of aiStarters) {
    const pid = String(s?.playerId || s?.pid || "");
    const base = data.byPid.get(pid);
    if (!base || usedPids.has(pid)) continue;
    usedPids.add(pid);
    starters.push({
      ...base,
      slotPos: awardNormPos(s.slotPos || base.pos),
      aiReason: String(s.reason || "").trim(),
      reason: String(s.reason || "").trim()
    });
  }

  const expectedCount = Math.min(11, data.all.length);
  const hasAnyGkInPool = data.all.some((p: any) => awardPosBucket(p.pos) === "gk");
  const hasGkStarter = starters.some((p) => awardPosBucket(p.slotPos || p.pos) === "gk");
  if (!starters.length || starters.length < expectedCount || (hasAnyGkInPool && !hasGkStarter)) {
    return null;
  }

  const bpId = String(cached.bestPlayer?.playerId || cached.bestPlayer?.pid || "");
  const bpBase = bpId ? data.byPid.get(bpId) || null : null;
  const coachTid = String(cached.coachOfRound?.teamId || cached.coachOfRound?.tid || "");
  const coachBase = coachTid ? data.coachScores.get(coachTid) || null : null;

  return {
    round,
    comp,
    formation: String(cached.formation || "4-3-3"),
    teamReason: String(cached.teamReason || "").trim(),
    selectionSource: "ai",
    aiModel: String(cached.aiModel || ""),
    starters,
    players: starters,
    bestPlayer: bpBase ? {
      ...bpBase,
      reason: String(cached.bestPlayer?.reason || bpBase.aiReason || "").trim()
    } : null,
    coachOfRound: coachBase ? {
      title: "Тренер тура",
      teamId: coachBase.tid,
      teamName: coachBase.teamName,
      teamLogo: coachBase.teamLogo,
      coach: coachBase.coach,
      reason: String(cached.coachOfRound?.reason || "").trim()
    } : null
  };
}

function buildTeamOfRound(round, comp, fixtures, matchesMap, teamsMap) {
  const data = collectRoundAwardsData(round, comp, fixtures, matchesMap, teamsMap);
  if (!data.roundFx.length) {
    return { round, comp, formation: "4-3-3", starters: [], players: [], bestPlayer: null, coachOfRound: null, selectionSource: "empty" };
  }
  const cacheKey = getRoundAwardsCacheKey(data.season, comp, round);
  const cached = __srvCtx.db?.settings?.roundAwardsAiCache?.[cacheKey];
  if (cached && cached.signature === data.roundSignature && cached.selectionSource === "ai") {
    const applied = applyCachedRoundAwards(round, comp, data, cached);
    if (applied) return applied;
  }

  return {
    round,
    comp,
    formation: "4-3-3",
    teamReason: "",
    selectionSource: __srvCtx.provList().length > 0 ? "unavailable" : "no_key",
    starters: [],
    players: [],
    bestPlayer: null,
    coachOfRound: null
  };
}

var _roundAwardsInFlight = new Map<string, Promise<any>>();

function selectRoundCandidatesForAi(all: any[], maxCount = 115): any[] {
  if (all.length <= maxCount) return all;
  const picked = new Map<string, any>();
  const add = (p: any) => {
    const id = String(p?.pid || p?.playerId || "");
    if (id && !picked.has(id)) picked.set(id, p);
  };
  // 1. Все авторы голов и ассистов, а также вратари с >= 45 мин
  for (const p of all) {
    if ((p.g || 0) > 0 || (p.a || 0) > 0 || (awardPosBucket(p.pos) === "gk" && (p.min || 0) >= 45)) {
      add(p);
    }
  }
  // 2. По лучшим игрокам каждой команды и каждой линии
  const byTeam = new Map<string, any[]>();
  for (const p of all) {
    const k = String(p.teamId || p.team || "");
    if (!byTeam.has(k)) byTeam.set(k, []);
    byTeam.get(k)!.push(p);
  }
  for (const list of byTeam.values()) {
    list.sort((a, b) => (b.rating || 0) - (a.rating || 0) || (b.min || 0) - (a.min || 0));
    for (const p of list.slice(0, 4)) add(p);
  }
  const rest = [...all].sort((a, b) =>
    ((b.g || 0) * 2 + (b.a || 0) * 1.5 + (b.sv || 0) * 0.25 + (b.tk || 0) * 0.2 + (b.rating || 0)) -
    ((a.g || 0) * 2 + (a.a || 0) * 1.5 + (a.sv || 0) * 0.25 + (a.tk || 0) * 0.2 + (a.rating || 0))
  );
  for (const p of rest) {
    if (picked.size >= maxCount) break;
    add(p);
  }
  return [...picked.values()];
}

async function ensureRoundAwardsWithAI(
  round: any,
  comp: any,
  fixtures: any[],
  matchesMap: any,
  teamsMap: any,
  opts: { force?: boolean } = {}
) {
  const data = collectRoundAwardsData(round, comp, fixtures, matchesMap, teamsMap);
  if (!data.roundFx.length) {
    return buildTeamOfRound(round, comp, fixtures, matchesMap, teamsMap);
  }
  const cacheKey = getRoundAwardsCacheKey(data.season, comp, round);
  __srvCtx.db.settings ||= {};
  __srvCtx.db.settings.roundAwardsAiCache ||= {};
  const existing = __srvCtx.db.settings.roundAwardsAiCache[cacheKey];
  if (!opts.force && existing && existing.signature === data.roundSignature && existing.selectionSource === "ai") {
    const applied = applyCachedRoundAwards(round, comp, data, existing);
    if (applied) return applied;
  }

  if (__srvCtx.provList().length === 0) {
    return {
      round,
      comp,
      formation: "4-3-3",
      teamReason: "",
      starters: [],
      players: [],
      bestPlayer: null,
      coachOfRound: null,
      selectionSource: "no_key",
      aiNotice: "Для выбора тренера, игрока и сборной тура нейросетью задайте GEMINI_API_KEY в Settings > Secrets."
    };
  }

  const inflightKey = `${cacheKey}::${data.roundSignature}`;
  if (!opts.force && _roundAwardsInFlight.has(inflightKey)) {
    return await _roundAwardsInFlight.get(inflightKey)!;
  }

  const runPromise = (async () => {
    const candidates = selectRoundCandidatesForAi(data.all, 115);
    const matchLines = data.matchBriefs.map((mb: any) => {
      const hRankTxt = mb.homeRankBefore ? `#${mb.homeRankBefore} (${mb.homePtsBefore}о)` : (mb.homeComp || "—");
      const aRankTxt = mb.awayRankBefore ? `#${mb.awayRankBefore} (${mb.awayPtsBefore}о)` : (mb.awayComp || "—");
      const penTxt = mb.pen ? ` [пен. ${mb.pen}]` : "";
      const derbyTxt = mb.derbyName ? ` · ДЕРБИ: ${mb.derbyName}` : "";
      const evTxt = mb.keyEvents.length ? `\n    События: ${mb.keyEvents.join("; ")}` : "";
      return `• [${mb.fixtureId}] ${mb.homeName} [${mb.homeId}] (${hRankTxt}, сост. ${mb.homeValM}M€, тренер: ${mb.homeCoach}) ${mb.hg}:${mb.ag}${penTxt} ${mb.awayName} [${mb.awayId}] (${aRankTxt}, сост. ${mb.awayValM}M€, тренер: ${mb.awayCoach})${derbyTxt}\n    Стат: ${mb.statsText}${evTxt}`;
    });

    const playerLines = candidates.map((p: any) => {
      const rankCtx = p.teamRank && p.oppRank ? ` (#${p.teamRank} vs #${p.oppRank})` : "";
      const altTxt = Array.isArray(p.altPositions) && p.altPositions.length ? ` (альт:${p.altPositions.join(",")})` : "";
      return `${p.pid} | ${p.name} | ${p.team} [${p.teamId}] | ${p.matchScore}${rankCtx} | поз:${p.pos}${altTxt} | мин:${p.min} | Г:${p.g} П:${p.a} xG:${p.xg} уд:${p.sh} отб:${p.tk} сейв:${p.sv} сух:${p.cs} ЖК:${p.yc} КК:${p.rc} | оценка:${p.rating != null ? p.rating : "нет оценки ИИ"}`;
    });

    const compTitle = __srvCtx.compOf(comp)?.name || comp;
    const sysPrompt = `Ты — главный футбольный эксперт и председатель жюри премии по итогам тура (${compTitle}).
Твоя задача — выбрать ТРЕНЕРА ТУРА, ИГРОКА ТУРА и СБОРНУЮ ТУРА (ровно 11 игроков + схема), оценивая РЕАЛЬНУЮ футбольную ценность и турнирный контекст, а НЕ слепо по разнице мячей или цифре индекса!

ПРИНЦИПЫ ВЫБОРА:
1. ТРЕНЕР ТУРА:
   - Не награждай автоматически тренера фаворита за разгром аутсайдера 3:0 или 4:0 (например, 1-е место обыграло 16-е 4:0 — это ожиданная победа).
   - Гораздо выше ценится: победа команды из нижней/средней части таблицы над лидером или фаворитом (например, аутсайдер обыграл 1-ю команду 2:0, или андердог выстоял в гостях), победа в дерби или битве топ-конкурентов (#1 против #2 со счётом 1:0), выездная победа при грамотном тактическом плане, характер в меньшинстве, переигрывание сильного соперника по xG и моментам.
   - Дай конкретное живое объяснение (1–2 предложения по-русски), почему именно этот тренер победил в номинации (упомяни соперника, счёт и контекст).

2. ИГРОК ТУРА:
   - Смотри на цену действий в конкретном матче: победный гол/ассист в дерби 1:0 или в сенсационной победе над лидером, вратарь с серией сейвов, остановивший фаворита, важнее, чем лишние голы в одностороннем разгроме 5:0.
   - Дай чёткое объяснение (1–2 предложения по-русски), за что именно он признан лучшим игроком тура.

3. СБОРНАЯ ТУРА (РОВНО 11 РАЗНЫХ ИГРОКОВ):
   - Выбери схему строго из списка: "4-3-3", "4-2-3-1", "4-4-2", "3-5-2", "3-4-3", "5-3-2".
   - В составе ОБЯЗАТЕЛЬНО: 1 вратарь ("ВР") и 10 полевых игроков на реальных позициях схемы.
   - Допустимые коды slotPos: "ВР", "ЛЗ", "ЦЗ", "ПЗ", "ОП", "ЦП", "АП", "ЛП", "ПП", "ЛВ", "ЦФ", "ПВ".
     • Для "4-3-3": ВР; ЛЗ, ЦЗ, ЦЗ, ПЗ; ОП, ЦП, АП; ЛВ, ЦФ, ПВ.
     • Для "4-2-3-1": ВР; ЛЗ, ЦЗ, ЦЗ, ПЗ; ОП, ОП, ЛП, АП, ПП; ЦФ.
     • Для "4-4-2": ВР; ЛЗ, ЦЗ, ЦЗ, ПЗ; ЛП, ЦП, ЦП, ПП; ЦФ, ЦФ.
     • Для "3-5-2": ВР; ЦЗ, ЦЗ, ЦЗ; ЛП, ОП, ЦП, АП, ПП; ЦФ, ЦФ.
     • Для "3-4-3": ВР; ЦЗ, ЦЗ, ЦЗ; ЛП, ЦП, ЦП, ПП; ЛВ, ЦФ, ПВ.
     • Для "5-3-2": ВР; ЛЗ, ЦЗ, ЦЗ, ЦЗ, ПЗ; ОП, ЦП, АП; ЦФ, ЦФ.
   - Для каждого из 11 игроков укажи точный playerId из списка и короткое пояснение reason (6–14 слов по-русски).
   - Напиши teamReason (1–2 предложения): общий комментарий жюри, почему именно такой состав и схема собраны в этом туре.

Верни строго один JSON-объект:
{
  "coachOfRound": {
    "teamId": "точный teamId из квадратных скобок матча",
    "reason": "пояснение 1-2 предложения"
  },
  "bestPlayer": {
    "playerId": "точный playerId из начала строки игрока",
    "reason": "пояснение 1-2 предложения"
  },
  "formation": "4-3-3",
  "teamReason": "общий комментарий жюри по сборной тура (1-2 предложения)",
  "starters": [
    { "playerId": "точный_pid", "slotPos": "ВР", "reason": "коротко почему в сборной" }
  ]
}`;

    const userPrompt = `Турнир: ${compTitle} · ${round}
Сыгранные матчи тура (${data.matchBriefs.length}):
${matchLines.join("\n")}

Кандидаты в сборную тура и на звание игрока тура (${playerLines.length} игроков):
${playerLines.join("\n")}`;

    try {
      const raw: any = await __srvCtx.aiCtx.run({ ai: true, calls: 0, cap: 2 }, async () =>
        __srvCtx.llmJSON(sysPrompt, userPrompt, { task: "round-awards-ai", temp: 0.45, max: 5200 })
      );

      // 1. Валидация тренера тура
      const validTeamIds = new Set<string>([...data.coachScores.keys()].map(String));
      let chosenTid = String(raw?.coachOfRound?.teamId || raw?.coachOfRound?.tid || "").trim();
      if (!validTeamIds.has(chosenTid)) {
        const needle = String(raw?.coachOfRound?.teamName || chosenTid || "").toLowerCase();
        const found = [...data.coachScores.values()].find((c: any) =>
          needle && (String(c.teamName || "").toLowerCase() === needle || String(c.coach?.name || "").toLowerCase() === needle)
        );
        chosenTid = found ? String(found.tid) : "";
      }
      if (!validTeamIds.has(chosenTid)) {
        throw new Error("Нейросеть не указала корректного тренера тура из команд участников.");
      }
      const coachReason = stripOuterQuotes(String(raw?.coachOfRound?.reason || "")).slice(0, 340).trim();

      // 2. Валидация сборной тура (ровно 11 уникальных игроков, 1 ВР + 10 полевых)
      const VALID_SLOTS = new Set(["ВР", "ЛЗ", "ЦЗ", "ПЗ", "ОП", "ЦП", "АП", "ЛП", "ПП", "ЛВ", "ЦФ", "ПВ"]);
      const rawStarters = Array.isArray(raw?.starters) ? raw.starters : [];
      const validatedStarters: Array<{ playerId: string; slotPos: string; reason: string }> = [];
      const usedPids = new Set<string>();
      let hasGk = false;

      const resolvePlayerByIdOrName = (rawId: string, rawName?: string) => {
        if (rawId && data.byPid.has(rawId)) return data.byPid.get(rawId);
        const nm = String(rawName || "").trim().toLowerCase();
        if (!nm) return null;
        return data.all.find((p: any) => String(p.name || "").toLowerCase() === nm) || null;
      };

      for (const item of rawStarters) {
        const pObj = resolvePlayerByIdOrName(String(item?.playerId || item?.pid || "").trim(), item?.name);
        if (!pObj) continue;
        const pid = String(pObj.pid || pObj.playerId);
        if (usedPids.has(pid)) continue;
        let slot = awardNormPos(String(item?.slotPos || pObj.pos || "ЦП"));
        if (!VALID_SLOTS.has(slot)) slot = awardNormPos(pObj.pos || "ЦП");
        const isGkSlot = slot === "ВР" || awardPosBucket(pObj.pos) === "gk";
        if (isGkSlot) {
          if (hasGk) continue;
          slot = "ВР";
          hasGk = true;
        }
        usedPids.add(pid);
        validatedStarters.push({
          playerId: pid,
          slotPos: slot,
          reason: stripOuterQuotes(String(item?.reason || "")).slice(0, 180).trim()
        });
        if (validatedStarters.length >= 11) break;
      }

      const expectedCount = Math.min(11, data.all.length);
      const hasAnyGkInPool = data.all.some((p: any) => awardPosBucket(p.pos) === "gk");
      if (validatedStarters.length < expectedCount || (hasAnyGkInPool && !hasGk)) {
        throw new Error(`Нейросеть вернула неполный состав сборной тура (${validatedStarters.length}/${expectedCount}).`);
      }

      // Определяем схему по фактическим линиям на поле
      const defCount = validatedStarters.filter((s) => awardPosBucket(s.slotPos) === "def").length;
      const midCount = validatedStarters.filter((s) => awardPosBucket(s.slotPos) === "mid").length;
      const fwdCount = validatedStarters.filter((s) => awardPosBucket(s.slotPos) === "fwd").length;
      const ALLOWED_FORMATIONS = new Set(["4-3-3", "4-2-3-1", "4-4-2", "3-5-2", "3-4-3", "5-3-2"]);
      let formation = String(raw?.formation || "").trim();
      const computedFm = (defCount + midCount + fwdCount === 10) ? `${defCount}-${midCount}-${fwdCount}` : "4-3-3";
      if (!ALLOWED_FORMATIONS.has(formation)) {
        formation = ALLOWED_FORMATIONS.has(computedFm) ? computedFm : "4-3-3";
      } else if (formation === "4-2-3-1" && !(defCount === 4 && midCount === 5 && fwdCount === 1)) {
        formation = computedFm;
      } else if (formation !== "4-2-3-1" && formation !== computedFm && defCount + midCount + fwdCount === 10) {
        formation = computedFm;
      }

      // 3. Валидация игрока тура
      const bpObj = resolvePlayerByIdOrName(String(raw?.bestPlayer?.playerId || raw?.bestPlayer?.pid || "").trim(), raw?.bestPlayer?.name);
      if (!bpObj) {
        throw new Error("Нейросеть не указала корректного лучшего игрока тура.");
      }
      const bpReason = stripOuterQuotes(String(raw?.bestPlayer?.reason || "")).slice(0, 340).trim();
      const teamReason = stripOuterQuotes(String(raw?.teamReason || "")).slice(0, 360).trim();

      const cachePayload = {
        signature: data.roundSignature,
        selectionSource: "ai",
        aiModel: __srvCtx.getGeminiModel(),
        updatedAt: new Date().toISOString(),
        formation,
        teamReason,
        coachOfRound: {
          teamId: chosenTid,
          reason: coachReason
        },
        bestPlayer: {
          playerId: String(bpObj.pid || bpObj.playerId),
          reason: bpReason
        },
        starters: validatedStarters
      };

      __srvCtx.db.settings.roundAwardsAiCache[cacheKey] = cachePayload;
      __srvCtx.invalidateAgg();
      __srvCtx.save("settings");
      const applied = applyCachedRoundAwards(round, comp, data, cachePayload);
      if (!applied) {
        throw new Error("Не удалось применить выбор нейросети по наградам тура.");
      }
      return applied;
    } catch (err: any) {
      const errMsg = String(err?.message || err || "Не удалось получить выбор нейросети");
      console.warn(`[Round Awards AI ${comp} ${round}]:`, errMsg);
      return {
        round,
        comp,
        formation: "4-3-3",
        teamReason: "",
        starters: [],
        players: [],
        bestPlayer: null,
        coachOfRound: null,
        selectionSource: "error",
        aiError: errMsg
      };
    } finally {
      _roundAwardsInFlight.delete(inflightKey);
    }
  })();

  if (!opts.force) {
    _roundAwardsInFlight.set(inflightKey, runPromise);
  }
  return await runPromise;
}

function getMonthAwardsCacheKey(season: string, comp: string, month: string, isSeason: boolean): string {
  return `${String(season || __srvCtx.S())}::${String(comp || "rpl")}::${isSeason ? "season" : String(month || "")}`;
}

function collectMonthAwardsData(month: string, comp: string, fixtures: any[], matchesMap: any, teamsMap: any, isSeason = false) {
  const monthFx = (fixtures || []).filter((f) =>
    f.comp === comp && f.status === "done" && !f.tech && (isSeason || String(f.date || "").startsWith(month))
  );
  const monthLabel = isSeason ? "Сезон" : formatAwardMonthLabelRu(month);
  if (!monthFx.length) {
    return {
      monthFx,
      monthLabel,
      season: __srvCtx.S(),
      signature: "",
      byPid: new Map<string, any>(),
      coachMap: new Map<string, any>(),
      list: [] as any[]
    };
  }
  const season = String(monthFx[0]?.season || __srvCtx.S());
  const signature = computeRoundFxSignature(monthFx);
  const aggMap = new Map<string, any>();
  const coachMap = new Map<string, any>();
  for (const f of monthFx) {
    const m = matchesMap?.[f.id];
    const hTeam = teamsMap?.[f.home] || __srvCtx.team(f.home) || {};
    const aTeam = teamsMap?.[f.away] || __srvCtx.team(f.away) || {};
    const hName = hTeam.name || __srvCtx.tn(f.home) || f.home;
    const aName = aTeam.name || __srvCtx.tn(f.away) || f.away;
    const ratings = (Array.isArray(m?.ratings) && m.ratings.length)
      ? m.ratings
      : __srvCtx.computeMatchRatings(m || { stats: f.st }, f, hName, aName);
    const pStats = f.st?.players || m?.stats?.players || {};
    for (const r of ratings) {
      const pid = String(r.playerId || r.id || "");
      if (!pid) continue;
      const ps = pStats[pid] || {};
      const dbP = __srvCtx.player(pid);
      const pos = dbP?.pos || r.pos || ps.pos || "ЦП";
      const isGk = pos === "ВР";
      const tid = r.teamId || ps.t || f.home;
      const tObj = teamsMap?.[tid] || __srvCtx.team(tid) || {};
      const cur = aggMap.get(pid) || {
        pid,
        playerId: pid,
        n: r.name || ps.n || dbP?.name || "Игрок",
        name: r.name || ps.n || dbP?.name || "Игрок",
        pos,
        altPositions: __srvCtx.normalizeAltPositions(dbP?.altPositions, pos),
        team: tObj.name || r.team || __srvCtx.tn(tid),
        teamId: tid,
        teamLogo: tObj.logo || __srvCtx.teamLogo(tid),
        ratingSum: 0,
        ratedCount: 0,
        count: 0,
        g: 0, a: 0, sv: 0, tk: 0, cs: 0, min: 0
      };
      const rVal = r.rating != null && r.rating !== "" ? Number(r.rating) : NaN;
      if (Number.isFinite(rVal) && rVal > 0) {
        cur.ratingSum += rVal;
        cur.ratedCount += 1;
      }
      cur.count += 1;
      cur.g += Number(r.goals ?? ps.g ?? 0);
      cur.a += Number(r.assists ?? ps.a ?? 0);
      if (isGk) {
        cur.sv += Number(r.saves ?? ps.sv ?? 0);
        cur.cs += Number(r.cs ?? ps.cs ?? 0);
      }
      cur.tk += Number(r.tackles ?? ps.tk ?? 0);
      cur.min += Number(r.min ?? ps.min ?? 90);
      cur.team = tObj.name || cur.team;
      cur.teamId = tid;
      cur.teamLogo = tObj.logo || cur.teamLogo;
      aggMap.set(pid, cur);
    }
    const hg = Number(f.hg ?? f.st?.teams?.home?.g ?? 0);
    const ag = Number(f.ag ?? f.st?.teams?.away?.g ?? 0);
    for (const side of ["home", "away"]) {
      const tid = String(f[side] || "");
      const gf = side === "home" ? hg : ag;
      const ga = side === "home" ? ag : hg;
      const tObj = teamsMap?.[tid] || __srvCtx.team(tid) || {};
      const c = coachMap.get(tid) || {
        tid,
        teamName: tObj.name || __srvCtx.tn(tid),
        teamLogo: tObj.logo || __srvCtx.teamLogo(tid),
        coach: __srvCtx.getCoachForTeam(tid),
        w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0
      };
      c.gf += gf;
      c.ga += ga;
      if (gf > ga) { c.w++; c.pts += 3; }
      else if (gf === ga) { c.d++; c.pts += 1; }
      else { c.l++; }
      coachMap.set(tid, c);
    }
  }
  const byPid = new Map<string, any>();
  const list = [...aggMap.values()].map((p) => {
    const avgRating = p.ratedCount > 0 ? +(p.ratingSum / p.ratedCount).toFixed(2) : null;
    const statParts: string[] = [];
    if (p.g > 0) statParts.push(`${p.g}Г`);
    if (p.a > 0) statParts.push(`${p.a}П`);
    if (p.pos === "ВР" && p.sv > 0) statParts.push(`${p.sv} сейв.`);
    if (p.pos === "ВР" && p.cs > 0) statParts.push(`${p.cs} сух.`);
    if (!statParts.length && p.tk > 0) statParts.push(`${p.tk} отб.`);
    const item = {
      ...p,
      avgRating,
      rating: avgRating,
      stat: statParts.join(" · ")
    };
    byPid.set(String(p.pid), item);
    return item;
  });
  return { monthFx, monthLabel, season, signature, byPid, coachMap, list };
}

function applyCachedMonthAwards(month: string, comp: string, isSeason: boolean, data: ReturnType<typeof collectMonthAwardsData>, cached: any) {
  if (!cached || cached.selectionSource !== "ai") return null;
  const starters: any[] = [];
  const usedPids = new Set<string>();
  const aiStarters = Array.isArray(cached.starters) ? cached.starters : [];
  for (const s of aiStarters) {
    const pid = String(s?.playerId || s?.pid || "");
    const base = data.byPid.get(pid);
    if (!base || usedPids.has(pid)) continue;
    usedPids.add(pid);
    starters.push({
      ...base,
      slotPos: awardNormPos(s.slotPos || base.pos),
      aiReason: String(s.reason || "").trim(),
      reason: String(s.reason || "").trim()
    });
  }
  const expectedCount = Math.min(11, data.list.length);
  const hasAnyGkInPool = data.list.some((p: any) => awardPosBucket(p.pos) === "gk");
  const hasGkStarter = starters.some((p) => awardPosBucket(p.slotPos || p.pos) === "gk");
  if (!starters.length || starters.length < expectedCount || (hasAnyGkInPool && !hasGkStarter)) {
    return null;
  }

  const bpId = String(cached.bestPlayer?.playerId || cached.bestPlayer?.pid || "");
  const bpBase = bpId ? data.byPid.get(bpId) || null : null;
  const coachTid = String(cached.coachOfMonth?.teamId || cached.coachOfMonth?.tid || "");
  const coachBase = coachTid ? data.coachMap.get(coachTid) || null : null;

  return {
    month,
    monthLabel: data.monthLabel,
    comp,
    isSeason,
    formation: String(cached.formation || "4-3-3"),
    teamReason: String(cached.teamReason || "").trim(),
    selectionSource: "ai",
    aiModel: String(cached.aiModel || ""),
    starters,
    players: starters,
    bestPlayer: bpBase ? {
      ...bpBase,
      reason: String(cached.bestPlayer?.reason || bpBase.aiReason || "").trim()
    } : null,
    coachOfMonth: coachBase ? {
      title: isSeason ? "Тренер года" : "Тренер месяца",
      teamId: coachBase.tid,
      teamName: coachBase.teamName,
      teamLogo: coachBase.teamLogo,
      coach: coachBase.coach,
      reason: String(cached.coachOfMonth?.reason || "").trim()
    } : null
  };
}

function buildTeamOfMonth(month, comp, fixtures, matchesMap, teamsMap, isSeason = false) {
  const data = collectMonthAwardsData(month, comp, fixtures, matchesMap, teamsMap, isSeason);
  if (!data.monthFx.length) {
    return {
      month,
      monthLabel: data.monthLabel,
      comp,
      isSeason,
      formation: "4-3-3",
      starters: [],
      players: [],
      bestPlayer: null,
      coachOfMonth: null,
      selectionSource: "empty"
    };
  }
  const cacheKey = getMonthAwardsCacheKey(data.season, comp, month, isSeason);
  const cached = __srvCtx.db?.settings?.monthAwardsAiCache?.[cacheKey];
  if (cached && cached.signature === data.signature && cached.selectionSource === "ai") {
    const applied = applyCachedMonthAwards(month, comp, isSeason, data, cached);
    if (applied) return applied;
  }
  return {
    month,
    monthLabel: data.monthLabel,
    comp,
    isSeason,
    formation: "4-3-3",
    teamReason: "",
    starters: [],
    players: [],
    bestPlayer: null,
    coachOfMonth: null,
    selectionSource: __srvCtx.provList().length > 0 ? "unavailable" : "no_key"
  };
}

var _monthAwardsInFlight = new Map<string, Promise<any>>();

async function ensureMonthAwardsWithAI(
  month: string,
  comp: string,
  fixtures: any[],
  matchesMap: any,
  teamsMap: any,
  isSeason = false,
  opts: { force?: boolean } = {}
) {
  const data = collectMonthAwardsData(month, comp, fixtures, matchesMap, teamsMap, isSeason);
  if (!data.monthFx.length) {
    return {
      month,
      monthLabel: data.monthLabel,
      comp,
      isSeason,
      formation: "4-3-3",
      starters: [],
      players: [],
      bestPlayer: null,
      coachOfMonth: null,
      selectionSource: "empty"
    };
  }
  const cacheKey = getMonthAwardsCacheKey(data.season, comp, month, isSeason);
  __srvCtx.db.settings ||= {};
  __srvCtx.db.settings.monthAwardsAiCache ||= {};
  const existing = __srvCtx.db.settings.monthAwardsAiCache[cacheKey];
  if (!opts.force && existing && existing.signature === data.signature && existing.selectionSource === "ai") {
    const applied = applyCachedMonthAwards(month, comp, isSeason, data, existing);
    if (applied) return applied;
  }

  if (__srvCtx.provList().length === 0) {
    return {
      month,
      monthLabel: data.monthLabel,
      comp,
      isSeason,
      formation: "4-3-3",
      teamReason: "",
      starters: [],
      players: [],
      bestPlayer: null,
      coachOfMonth: null,
      selectionSource: "no_key",
      aiNotice: `Для выбора ${isSeason ? "итоговой сборной сезона" : "тренера, игрока и сборной месяца"} нейросетью задайте GEMINI_API_KEY в Settings > Secrets.`
    };
  }

  const inflightKey = `${cacheKey}::${data.signature}`;
  if (!opts.force && _monthAwardsInFlight.has(inflightKey)) {
    return await _monthAwardsInFlight.get(inflightKey)!;
  }

  const runPromise = (async () => {
    const periodLabel = isSeason ? "сезона" : `месяца (${data.monthLabel})`;
    const candidates = selectRoundCandidatesForAi(
      data.list.map((p: any) => ({ ...p, g: p.g, a: p.a, sv: p.sv, tk: p.tk })),
      120
    );
    const coachLines = [...data.coachMap.values()]
      .sort((a: any, b: any) => b.pts - a.pts || (b.gf - b.ga) - (a.gf - a.ga))
      .map((c: any) => `${c.tid} | ${c.teamName} | тренер: ${c.coach?.name || "Главный тренер"} | ${c.w}В ${c.d}Н ${c.l}П | мячи ${c.gf}:${c.ga} | очки:${c.pts}`);
    const playerLines = candidates.map((p: any) => {
      const altTxt = Array.isArray(p.altPositions) && p.altPositions.length ? ` (альт:${p.altPositions.join(",")})` : "";
      return `${p.pid} | ${p.name} | ${p.team} [${p.teamId}] | поз:${p.pos}${altTxt} | игр:${p.count} мин:${p.min} | Г:${p.g} П:${p.a} сейв:${p.sv} сух:${p.cs} отб:${p.tk} | ср.оценка:${p.avgRating != null ? p.avgRating : "нет оценки ИИ"}`;
    });
    const compTitle = __srvCtx.compOf(comp)?.name || comp;
    const sysPrompt = `Ты — главный футбольный эксперт и председатель жюри премии ${compTitle} по итогам ${periodLabel}.
Выбери ТРЕНЕРА ${isSeason ? "ГОДА" : "МЕСЯЦА"}, ЛУЧШЕГО ИГРОКА и СБОРНУЮ (ровно 11 уникальных игроков: 1 вратарь "ВР" + 10 полевых на позициях схемы).
Допустимые схемы: "4-3-3", "4-2-3-1", "4-4-2", "3-5-2", "3-4-3", "5-3-2".
Допустимые коды slotPos: "ВР", "ЛЗ", "ЦЗ", "ПЗ", "ОП", "ЦП", "АП", "ЛП", "ПП", "ЛВ", "ЦФ", "ПВ".
Верни строго один JSON-объект:
{
  "coachOfMonth": { "teamId": "точный teamId из списка", "reason": "живое пояснение 1-2 предложения" },
  "bestPlayer": { "playerId": "точный playerId из списка", "reason": "живое пояснение 1-2 предложения" },
  "formation": "4-3-3",
  "teamReason": "общий комментарий жюри 1-2 предложения",
  "starters": [ { "playerId": "точный_pid", "slotPos": "ВР", "reason": "коротко почему в сборной" } ]
}`;
    const userPrompt = `Турнир: ${compTitle} · ${data.monthLabel} · Матчей сыграно: ${data.monthFx.length}
Кандидаты среди тренеров:
${coachLines.join("\n")}

Кандидаты в сборную (${playerLines.length} игроков):
${playerLines.join("\n")}`;

    try {
      const raw: any = await __srvCtx.aiCtx.run({ ai: true, calls: 0, cap: 2 }, async () =>
        __srvCtx.llmJSON(sysPrompt, userPrompt, { task: "month-awards-ai", temp: 0.45, max: 5200 })
      );

      const validTeamIds = new Set<string>([...data.coachMap.keys()].map(String));
      let chosenTid = String(raw?.coachOfMonth?.teamId || raw?.coachOfMonth?.tid || "").trim();
      if (!validTeamIds.has(chosenTid)) {
        const needle = String(raw?.coachOfMonth?.teamName || chosenTid || "").toLowerCase();
        const found = [...data.coachMap.values()].find((c: any) =>
          needle && (String(c.teamName || "").toLowerCase() === needle || String(c.coach?.name || "").toLowerCase() === needle)
        );
        chosenTid = found ? String(found.tid) : "";
      }
      if (!validTeamIds.has(chosenTid)) {
        throw new Error(`Нейросеть не указала корректного тренера ${periodLabel}.`);
      }
      const coachReason = stripOuterQuotes(String(raw?.coachOfMonth?.reason || "")).slice(0, 340).trim();

      const VALID_SLOTS = new Set(["ВР", "ЛЗ", "ЦЗ", "ПЗ", "ОП", "ЦП", "АП", "ЛП", "ПП", "ЛВ", "ЦФ", "ПВ"]);
      const rawStarters = Array.isArray(raw?.starters) ? raw.starters : [];
      const validatedStarters: Array<{ playerId: string; slotPos: string; reason: string }> = [];
      const usedPids = new Set<string>();
      let hasGk = false;
      const resolvePlayer = (rawId: string, rawName?: string) => {
        if (rawId && data.byPid.has(rawId)) return data.byPid.get(rawId);
        const nm = String(rawName || "").trim().toLowerCase();
        if (!nm) return null;
        return data.list.find((p: any) => String(p.name || "").toLowerCase() === nm) || null;
      };
      for (const item of rawStarters) {
        const pObj = resolvePlayer(String(item?.playerId || item?.pid || "").trim(), item?.name);
        if (!pObj) continue;
        const pid = String(pObj.pid || pObj.playerId);
        if (usedPids.has(pid)) continue;
        let slot = awardNormPos(String(item?.slotPos || pObj.pos || "ЦП"));
        if (!VALID_SLOTS.has(slot)) slot = awardNormPos(pObj.pos || "ЦП");
        const isGkSlot = slot === "ВР" || awardPosBucket(pObj.pos) === "gk";
        if (isGkSlot) {
          if (hasGk) continue;
          slot = "ВР";
          hasGk = true;
        }
        usedPids.add(pid);
        validatedStarters.push({
          playerId: pid,
          slotPos: slot,
          reason: stripOuterQuotes(String(item?.reason || "")).slice(0, 180).trim()
        });
        if (validatedStarters.length >= 11) break;
      }

      const expectedCount = Math.min(11, data.list.length);
      const hasAnyGkInPool = data.list.some((p: any) => awardPosBucket(p.pos) === "gk");
      if (validatedStarters.length < expectedCount || (hasAnyGkInPool && !hasGk)) {
        throw new Error(`Нейросеть вернула неполный состав сборной ${periodLabel} (${validatedStarters.length}/${expectedCount}).`);
      }

      const defCount = validatedStarters.filter((s) => awardPosBucket(s.slotPos) === "def").length;
      const midCount = validatedStarters.filter((s) => awardPosBucket(s.slotPos) === "mid").length;
      const fwdCount = validatedStarters.filter((s) => awardPosBucket(s.slotPos) === "fwd").length;
      const ALLOWED_FORMATIONS = new Set(["4-3-3", "4-2-3-1", "4-4-2", "3-5-2", "3-4-3", "5-3-2"]);
      let formation = String(raw?.formation || "").trim();
      const computedFm = (defCount + midCount + fwdCount === 10) ? `${defCount}-${midCount}-${fwdCount}` : "4-3-3";
      if (!ALLOWED_FORMATIONS.has(formation)) {
        formation = ALLOWED_FORMATIONS.has(computedFm) ? computedFm : "4-3-3";
      } else if (formation === "4-2-3-1" && !(defCount === 4 && midCount === 5 && fwdCount === 1)) {
        formation = computedFm;
      } else if (formation !== "4-2-3-1" && formation !== computedFm && defCount + midCount + fwdCount === 10) {
        formation = computedFm;
      }

      const bpObj = resolvePlayer(String(raw?.bestPlayer?.playerId || raw?.bestPlayer?.pid || "").trim(), raw?.bestPlayer?.name);
      if (!bpObj) {
        throw new Error(`Нейросеть не указала корректного лучшего игрока ${periodLabel}.`);
      }
      const bpReason = stripOuterQuotes(String(raw?.bestPlayer?.reason || "")).slice(0, 340).trim();
      const teamReason = stripOuterQuotes(String(raw?.teamReason || "")).slice(0, 360).trim();

      const cachePayload = {
        signature: data.signature,
        selectionSource: "ai",
        aiModel: __srvCtx.getGeminiModel(),
        updatedAt: new Date().toISOString(),
        formation,
        teamReason,
        coachOfMonth: {
          teamId: chosenTid,
          reason: coachReason
        },
        bestPlayer: {
          playerId: String(bpObj.pid || bpObj.playerId),
          reason: bpReason
        },
        starters: validatedStarters
      };

      __srvCtx.db.settings.monthAwardsAiCache[cacheKey] = cachePayload;
      __srvCtx.invalidateAgg();
      __srvCtx.save("settings");
      const applied = applyCachedMonthAwards(month, comp, isSeason, data, cachePayload);
      if (!applied) {
        throw new Error(`Не удалось применить выбор нейросети по наградам ${periodLabel}.`);
      }
      return applied;
    } catch (err: any) {
      const errMsg = String(err?.message || err || "Не удалось получить выбор нейросети");
      console.warn(`[Month Awards AI ${comp} ${month} season=${isSeason}]:`, errMsg);
      return {
        month,
        monthLabel: data.monthLabel,
        comp,
        isSeason,
        formation: "4-3-3",
        teamReason: "",
        starters: [],
        players: [],
        bestPlayer: null,
        coachOfMonth: null,
        selectionSource: "error",
        aiError: errMsg
      };
    } finally {
      _monthAwardsInFlight.delete(inflightKey);
    }
  })();

  if (!opts.force) {
    _monthAwardsInFlight.set(inflightKey, runPromise);
  }
  return await runPromise;
}
}
