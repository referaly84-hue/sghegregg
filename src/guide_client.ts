export {};

export type GuideSectionKey = 'start' | 'deadlines' | 'club' | 'fan' | 'leagues' | 'faq';

export interface GuideHelpers {
  e: (s: any) => string;
  S: { tok: string; code: string; me: any; st: any };
  teamName: (id: string) => string;
  compName: (id: string) => string;
  getClubTid?: () => string;
}

declare global {
  interface Window {
    __RPL_GUIDE__?: {
      renderGuidePage: (app: HTMLElement, helpers: GuideHelpers, section?: string) => void;
      renderHomeWelcomeBanner: (host: HTMLElement, helpers: GuideHelpers) => void;
    };
  }
}

const GUIDE_SEEN_KEY = 'rpl_guide_seen';
const GUIDE_CHECK_KEY = 'rpl_guide_checklist_v1';

const IMG_HERO = '/src/assets/images/guide_hero_stadium_1797430456388.webp';
const IMG_FAN = '/src/assets/images/guide_fan_predictions_1797430455918.webp';
const IMG_COACH = '/src/assets/images/guide_coach_tactics_1797430455831.webp';
const IMG_AWAY = '/src/assets/images/guide_away_logistics_1797430457274.webp';

interface ChecklistItem {
  id: string;
  role: 'all' | 'club' | 'fan';
  title: string;
  desc: string;
  href: string;
  linkText: string;
}

const CHECKLIST_ITEMS: ChecklistItem[] = [
  {
    id: 'tg_profile',
    role: 'all',
    title: 'Откройте Mini App через Telegram-бота',
    desc: 'Имя и аватар Telegram подтягиваются автоматически — отдельной регистрации не требуется.',
    href: '#/predictions',
    linkText: 'Проверить профиль',
  },
  {
    id: 'time_mode',
    role: 'all',
    title: 'Переключите «ИГРА» и «РЕАЛ» в расписании',
    desc: 'ИГРА показывает календарь сезона, а РЕАЛ — точное время старта эфиров по Москве (МСК).',
    href: '#/fixtures/rpl',
    linkText: 'В расписание',
  },
  {
    id: 'first_prediction',
    role: 'fan',
    title: 'Соберите первый купон в «Прогноз на тур»',
    desc: 'На старте у вас 5 монет. Ставьте 1–10+ мон. за 2 мин до матча и соревнуйтесь в 4 таблицах Лиги прогнозов.',
    href: '#/predictions',
    linkText: 'К прогнозам',
  },
  {
    id: 'club_login',
    role: 'club',
    title: 'Войдите по коду клуба (если выдал админ)',
    desc: 'Код формата XXXX-XXXX вводится во вкладке «Войти» — сразу откроются все 17 вкладок «Моего клуба».',
    href: '#/login',
    linkText: 'Ввести код',
  },
  {
    id: 'club_squad_staff',
    role: 'club',
    title: 'Проверьте заявку (лимит 12+7) и слоты штаба',
    desc: 'Убедитесь, что все обязательные специалисты штаба наняты и соблюдён лимит на легионеров.',
    href: '#/club',
    linkText: 'В «Мой клуб»',
  },
  {
    id: 'club_logistics',
    role: 'club',
    title: 'Оформите смету выезда (10 блоков) за 1 час до матча',
    desc: 'Перед гостевой игрой заполните транспорт, отель, питание, медицину и квоту во вкладке «✈️ Выезд».',
    href: '#/club',
    linkText: 'Открыть выезды',
  },
  {
    id: 'club_lineup',
    role: 'club',
    title: 'Сохраните состав, речь, тренировки и премиальные за 10 мин',
    desc: '11 готовых игроков и 1 вратарь на поле — иначе сработает техническое поражение 0:3.',
    href: '#/club',
    linkText: 'Выставить состав',
  },
];

interface FaqItem {
  id: string;
  q: string;
  a: string;
}

const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'get-code',
    q: 'Где взять код для управления клубом и обязательно ли он нужен?',
    a: 'Код выдаёт администратор лиги лично тем участникам, которые берут клуб под управление. Но играть можно и без кода: открыв Mini App в боте, вы сразу участвуете как болельщик и прогнозист — смотрите LIVE-матчи, задаёте вопросы лучшему игроку матча, голосуете в «Симпатиях», соревнуетесь в «Прогнозах на тур», изучаете 10 вкладок статистики и следите за сборной и «Матч ТВ».',
  },
  {
    id: 'two-dates',
    q: 'Почему в расписании указаны две даты — ИГРА и РЕАЛ?',
    a: '«ИГРА» — это дата внутри футбольного сезона (осенние и весенние туры 2026/27, паузы на сборную и сборы). «РЕАЛ» — реальная дата и время по Москве (МСК), когда матч реально запустится в LIVE. Все дедлайны — выезд (60 мин), состав/премиальные (10 мин) и закрытие ставок в прогнозах (2 мин) — считаются строго по времени РЕАЛ.',
  },
  {
    id: 'owner-vs-ai',
    q: 'Чем отличается «Клуб с владельцем» от клуба «Без владельца (ИИ)»?',
    a: 'За клуб с владельцем отвечает живой менеджер: нужно следить за заявкой, штабом, гостевыми выездами и составом до дедлайна (иначе действует контроль обязательств вплоть до штрафа или ТП 0:3). За свободные клубы без владельца состав и тактику автоматически выбирает ИИ, и техническое поражение им не назначается.',
  },
  {
    id: 'coins-and-prizes',
    q: 'Какая валюта используется в «Прогнозах на тур» и какие призы за сезон?',
    a: 'Ставки в «Прогнозе на тур» делаются в монетах (мон. / м.) — не путать с бюджетом клуба в евро. Каждому участнику на старте выдаётся 5 монет, а типичная ставка — 1, 2, 3, 5 или 10+ монет. Баланс пополняется через 3 блока Adsgram, безлимитный ⚡ MGRAM или задания Linkni. Топ-3 по итогам сезона получают призы: 1 место — €1 250 000 + 10 мон. + 🏆 Кубок победителя; 2 место — €500 000 + 5 мон.; 3 место — €250 000 + 3 мон.',
  },
  {
    id: 'adsgram-mgram-linkni',
    q: 'Чем отличаются спонсоры и реклама Adsgram, ⚡ MGRAM и Linkni?',
    a: 'У Adsgram действуют дневные лимиты (например, в «Спонсорах» 3 блока по 10 показов в сутки, а суммарные просмотры открывают бонус РФС; в прогнозах 3 блока +1/+2/+3 монеты с обновлением раз в 24 часа) и паузы между показами (2–3 мин). ⚡ MGRAM — отдельный безлимитный блок (пауза всего 2 секунды, без суточных лимитов, +€1 000 клубу или пополнение монет, также обходит паузу в трансферах и вопросах интервью). Linkni — партнёрские задания с подпиской на спонсоров в Telegram за крупную награду.',
  },
  {
    id: 'lineup-lock',
    q: 'Почему кнопка сохранения состава и премиальных неактивна перед матчем?',
    a: 'Ровно за 10 минут до реального старта игры состав, тактика, речь тренера, тренировочный план и настройка премиальных блокируются для расчёта симуляции (для вторых команд/дублей ограничение по премиальным и часовой блок выезда сняты). Ориентируйтесь на плашку «⏳ Таймер правок» в правом нижнем углу экрана. Исключение — матчи с пометкой «🔓 Без ограничений».',
  },
  {
    id: 'legion-limit',
    q: 'Как работает лимит на легионеров 12+7 и кто не считается легионером?',
    a: 'В РПЛ и Первой лиге действует лимит 12+7: до 12 легионеров в сезонной заявке и до 7 одновременно на поле (общий резерв клуба не ограничен). Граждане стран ЕАЭС и Беларуси (Беларусь, Казахстан, Армения, Киргизия) под лимит не подпадают. Если игрок с российским паспортом заигран за чужую сборную — он считается легионером.',
  },
  {
    id: 'watchlist-cooldown',
    q: 'Как работает «✏️ Поставить на карандаш» и трансферный кулдаун?',
    a: 'Во вкладках «Трансферы» и «🔄 Рынок тренеров» любого игрока или тренера можно добавить кнопкой «✏️ Поставить на карандаш» — так формируется личный шорт-лист с фильтрами для быстрого контракта или слежки. Между рекламными трансферными действиями действует перерыв 60 секунд (трансферный кулдаун), который можно не ждать при использовании безлимитного ⚡ MGRAM.',
  },
  {
    id: 'dossiers-clicks',
    q: 'Как быстро открыть досье игрока, тренера или паспорт стадиона?',
    a: 'Почти все имена и арены в таблицах и карточках «Моего клуба» интерактивны: кликните по имени игрока — откроется его карточка со статистикой, формой и кнопкой «Поговорить»; кликните по имени главного тренера или специалиста штаба — откроется его досье; кликните по бейджу арены — откроется паспорт стадиона и билетная программа.',
  },
  {
    id: 'journalist-qa',
    q: 'Как задать вопрос лучшему игроку матча на странице игры?',
    a: 'Откройте любой идущий или завершённый матч (#/match/...) и перейдите на вкладку «🎙️ Интервью и MOTM». Там публикуются предматчевые, перерывные и послематчевые интервью, а ниже есть форма «Задать вопрос лучшему игроку матча (как журналист)» — можно задать до 3 вопросов за игру через Adsgram или ⚡ MGRAM.',
  },
  {
    id: 'camps-own-club',
    q: 'Зачем нужен раздел «Сборы и турниры» и как создать свой клуб?',
    a: 'Во время зимней или летней паузы в верхнем меню появляется сезонная вкладка «❄️/☀️ Сборы и турниры» (#/tournaments). Там публикуются таблицы межсезонных турниров, а также доступна форма «Создать свой клуб (для турниров)» — можно зарегистрировать собственную (например, медийную или зарубежную) команду для участия в турнире.',
  },
  {
    id: 'doubles-transfer',
    q: 'Как переводить игроков в дубль или вторую команду?',
    a: 'Если у вашего клуба есть вторая команда (например, во Второй лиге), наверху страницы «Мой клуб» появляется панель «🏛 Команды клуба» и кнопка «🔄 Перевод игроков» (а также вкладка «🔄 Перевод»). Там можно переводить футболистов между основой и дочерними командами клуба.',
  },
  {
    id: 'cache-vpn',
    q: 'Что делать, если в Telegram зависла старая версия или не грузится эфир?',
    a: '1) Отключите VPN или смените сервер VPN — часто именно он режет соединение с эфиром или рекламой. 2) Сделайте двойной тап (два быстрых нажатия) по полупрозрачному номеру версии в правом нижнем углу экрана (например, v1.0.1) — это мгновенно очистит кэш Telegram Mini App и перезагрузит свежую версию.',
  },
  {
    id: 'postponed-match',
    q: 'Что означают значки «Перенесён» и «Без ограничений» в расписании?',
    a: '«📅 Перенесён» означает сдвиг времени матча по календарю (клубы, подавшие состав ранее, не могут менять его во время переноса). «🔓 Без ограничений» означает, что администратор снял для этого матча все проверки (выезд, дедлайн 10 мин, лимит легионеров, травмы, штаб и обязательные 11 игроков).',
  },
];

function safeReadChecks(): Record<string, boolean> {
  try {
    const raw = localStorage.getItem(GUIDE_CHECK_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function safeWriteChecks(map: Record<string, boolean>) {
  try {
    localStorage.setItem(GUIDE_CHECK_KEY, JSON.stringify(map));
  } catch {}
}

function normalizeSection(raw?: string): GuideSectionKey {
  const v = String(raw || '').toLowerCase().trim();
  if (v === 'deadlines' || v === 'tactics' || v === 'limits' || v === 'away') return 'deadlines';
  if (v === 'club' || v === 'owner' || v === 'bank') return 'club';
  if (v === 'fan' || v === 'viewer' || v === 'predictions' || v === 'stats') return 'fan';
  if (v === 'leagues' || v === 'regulations' || v === 'rules' || v === 'cup') return 'leagues';
  if (v === 'faq' || v === 'help' || v === 'tips') return 'faq';
  return 'start';
}

function getUserContextSummary(helpers: GuideHelpers) {
  const { S, teamName, compName, getClubTid } = helpers;
  const tg = window.__TG_USER__;
  const isAdmin = S.me?.role === 'admin';
  const isClub = S.me?.role === 'club';
  const clubTid = isClub ? ((typeof getClubTid === 'function' ? getClubTid() : '') || S.me?.teamId || '') : '';
  const clubObj = clubTid ? (S.st?.teams || []).find((t: any) => t.id === clubTid) : null;
  const clubTitle = clubObj?.name || S.me?.teamName || (clubTid ? teamName(clubTid) : '');
  const leagueTitle = clubObj?.comp ? compName(clubObj.comp) : '';

  if (isAdmin) {
    return {
      roleKind: 'admin' as const,
      roleText: 'Администратор лиги',
      subText: 'Полный доступ ко всем клубам, расписанию, жеребьёвке и боту',
    };
  }
  if (isClub) {
    return {
      roleKind: 'club' as const,
      roleText: `Владелец клуба · ${clubTitle || 'Клуб'}`,
      subText: leagueTitle ? `Турнир: ${leagueTitle} · открыты все 17 вкладок «Моего клуба»` : 'Открыт доступ ко всем 17 вкладкам управления клубом',
    };
  }
  if (tg?.displayName) {
    return {
      roleKind: 'tg' as const,
      roleText: `Зритель в Telegram · ${tg.displayName}`,
      subText: tg.linkedTeamId
        ? 'Telegram привязан к клубу — после ввода кода откроется кабинет владельца'
        : 'Профиль уже работает: доступны прогнозы на монеты, вопросы игрокам, голосования, LIVE и статистика',
    };
  }
  return {
    roleKind: 'guest' as const,
    roleText: 'Гость (зритель)',
    subText: 'Откройте из Telegram-бота для автопрофиля или введите код клуба во вкладке «Войти»',
  };
}

function figureCardHtml(src: string, alt: string, caption: string, fallbackIcon = '⚽'): string {
  return `
    <div class="g-illus-frame">
      <img src="${src}" alt="${alt}" loading="lazy" referrerpolicy="no-referrer" onerror="this.style.display='none';if(this.nextElementSibling)this.nextElementSibling.style.display='flex'" />
      <div class="g-illus-fallback" style="display:none"><span>${fallbackIcon}</span><b>${alt}</b></div>
      ${caption ? `<div class="g-illus-caption">${caption}</div>` : ''}
    </div>
  `;
}

function renderHomeWelcomeBanner(host: HTMLElement, helpers: GuideHelpers) {
  if (!host) return;
  let seen = false;
  try {
    seen = localStorage.getItem(GUIDE_SEEN_KEY) === '1';
  } catch {}
  if (seen) {
    host.innerHTML = '';
    return;
  }

  const { e, S } = helpers;
  const ctx = getUserContextSummary(helpers);
  const isClub = S.me?.role === 'club';
  const primarySection = isClub ? '#/guide/deadlines' : '#/guide/start';

  host.innerHTML = `
    <section class="guide-welcome-banner" aria-label="Знакомство с симулятором">
      <div class="g-welcome-grid">
        <div class="g-welcome-media">
          <img src="${IMG_HERO}" alt="Арена VRPL" loading="lazy" referrerpolicy="no-referrer" onerror="this.style.display='none'" />
          <div class="g-welcome-media-scrim">
            <div class="guide-kicker-line">Полный гид · ${e(ctx.roleText)}</div>
            <h2 class="guide-welcome-title">Впервые в VRPL?</h2>
            <p class="guide-welcome-desc">
              ${isClub
                ? 'Ваш клуб подключён! Наглядный разбор всех инструментов владельца: шкала дедлайнов (60 мин смета выезда и 10 мин состав/премиальные), схема 12+7, все 17 вкладок «Моего клуба» и VLF Банк.'
                : 'Наглядный гид по всей игре: старт без кода (5 монет в прогнозах, 5 групп рынков, вопросы игрокам после матча, 10 вкладок статистики) и полный разбор управления клубом.'}
            </p>
            <div class="guide-welcome-actions">
              <a href="${primarySection}" class="btn guide-btn-primary">📘 Открыть полный гайд</a>
              <button type="button" class="btn alt" id="guide_banner_dismiss">Понятно, скрыть</button>
            </div>
          </div>
        </div>

        <div class="g-welcome-cards">
          <a href="#/guide/fan" class="guide-mini-step">
            <img class="g-mini-thumb" src="${IMG_FAN}" alt="Зрителю и прогнозы" loading="lazy" referrerpolicy="no-referrer" onerror="this.style.display='none'" />
            <div class="g-mini-text">
              <b>1. Без кода: Прогнозы и эфиры</b>
              <span>5 монет на старте, 5 групп рынков (закрытие за 2 мин), вопросы игрокам и 10 вкладок статистики.</span>
            </div>
          </a>
          <a href="#/guide/deadlines" class="guide-mini-step">
            <img class="g-mini-thumb" src="${IMG_COACH}" alt="Тактика и дедлайны" loading="lazy" referrerpolicy="no-referrer" onerror="this.style.display='none'" />
            <div class="g-mini-text">
              <b>2. Владельцу: Дедлайны и сметы</b>
              <span>10 блоков выезда (за 60 мин), состав 12+7, речь тренера, тренировки и премиальные (за 10 мин).</span>
            </div>
          </a>
          <a href="#/guide/club" class="guide-mini-step">
            <img class="g-mini-thumb" src="/logos/leagues/rpl.svg" alt="Мой клуб и VLF Банк" style="object-fit:contain;background:rgba(255,255,255,0.1);padding:5px" onerror="this.style.display='none'" />
            <div class="g-mini-text">
              <b>3. Кабинет клуба и VLF Банк</b>
              <span>Все 17 вкладок «Моего клуба», «на карандаш», спонсоры Adsgram/MGRAM/Linkni и калькулятор VLF.</span>
            </div>
          </a>
        </div>
      </div>
    </section>
  `;

  const dismissBtn = host.querySelector('#guide_banner_dismiss') as HTMLButtonElement | null;
  if (dismissBtn) {
    dismissBtn.onclick = () => {
      try {
        localStorage.setItem(GUIDE_SEEN_KEY, '1');
      } catch {}
      host.innerHTML = '';
    };
  }
}

function renderInteractiveTimeMockup(mode: 'game' | 'real'): string {
  const isGame = mode === 'game';
  return `
    <div class="g-demo-box">
      <div class="g-demo-top">
        <div>
          <div class="g-demo-title">Интерактивный пример · Как переключаются две даты матча</div>
          <div class="small muted">Нажмите любую кнопку справа и посмотрите, что меняется в строке расписания:</div>
        </div>
        <div class="g-seg" role="group" aria-label="Режим времени">
          <button type="button" class="g-seg-btn ${isGame ? 'on' : ''}" data-demo-tmode="game">🎮 ИГРА</button>
          <button type="button" class="g-seg-btn ${!isGame ? 'on' : ''}" data-demo-tmode="real">⏰ РЕАЛ (МСК)</button>
        </div>
      </div>

      <div class="g-mock-fx">
        <div class="g-mock-fx-date">
          <span>${isGame ? '19 окт · 19:30' : 'Сегодня · 20:00 МСК'}</span>
          <span class="time-mode-badge ${isGame ? 'game' : 'real'}">${isGame ? 'ИГРА' : 'РЕАЛ'}</span>
        </div>
        <div class="g-mock-fx-teams">
          <div class="g-mock-team r">
            <b>Спартак</b>
            <img src="/logos/spartak.svg" alt="Спартак" onerror="this.style.display='none'" />
          </div>
          <div class="g-mock-sc">${isGame ? '19:30' : '20:00'}</div>
          <div class="g-mock-team">
            <img src="/logos/zenit.svg" alt="Зенит" onerror="this.style.display='none'" />
            <b>Зенит</b>
          </div>
        </div>
        <div class="g-mock-fx-tags">
          <span>⭐ Матч тура</span>
          <span>·</span>
          <span>⛅ +9°C</span>
          <span>·</span>
          <span>Дерби двух столиц</span>
        </div>
      </div>

      <div class="g-callout-row">
        <div class="g-callout-item ${isGame ? 'is-active' : ''}">
          <b>🎮 В режиме «ИГРА»</b>
          <span>Видно дату внутри футбольного сезона 2026/27: какой это месяц чемпионата, есть ли рядом пауза на сборную или межсезонные сборы.</span>
        </div>
        <div class="g-callout-item ${!isGame ? 'is-active' : ''}">
          <b>⏰ В режиме «РЕАЛ (МСК)»</b>
          <span>Видно реальное время запуска трансляции по Москве. Именно от него считаются <b>−60 мин</b> на выезд, <b>−10 мин</b> на состав/премии и <b>−2 мин</b> на ставки!</span>
        </div>
      </div>
    </div>
  `;
}

function renderSectionStart(helpers: GuideHelpers, checks: Record<string, boolean>, demoTMode: 'game' | 'real'): string {
  const { e, S } = helpers;
  const completedCount = CHECKLIST_ITEMS.filter((it) => Boolean(checks[it.id])).length;
  const pct = Math.round((completedCount / CHECKLIST_ITEMS.length) * 100);
  const isClub = S.me?.role === 'club';

  return `
    <div class="guide-section-stack">
      <div class="panel">
        <div class="guide-section-head">
          <div>
            <h2>Глава 1 · Два способа играть в VRPL</h2>
            <p class="muted small" style="margin:4px 0 0">Выберите свою роль — код клуба для старта не обязателен. Открыты сразу два полноценных сценария игры.</p>
          </div>
        </div>

        <div class="g-visual-split-cards">
          <article class="g-illus-card ${!isClub ? 'is-highlighted' : ''}">
            ${figureCardHtml(IMG_FAN, 'Зритель и прогнозист в VRPL', 'Открыли бота — профиль Telegram сразу готов к прогнозам, интервью и эфирам', '🎯')}
            <div class="g-illus-card-body">
              <div class="guide-role-meta">Без кода · Старт за 5 секунд</div>
              <h3>👤 Зритель и прогнозист</h3>
              <ul class="guide-list">
                <li><b>Автопрофиль из Telegram:</b> ваше имя и аватар сразу видны во всех таблицах Лиги прогнозов.</li>
                <li><b>Прогноз на тур:</b> на старте выдаётся <b>5 монет (мон.)</b>; ставки по 1–10+ мон. закрываются за <b>2 минуты</b> до матча, работают 5 групп рынков и 4 таблицы лидеров.</li>
                <li><b>LIVE-эфиры, интервью и ТВ:</b> поминутный репортаж, xG, разборы в «Матч ТВ», а также <b>до 3 вопросов лучшему игроку матча</b> от лица журналиста.</li>
                <li><b>Симпатии, сборы, трансферы и сборная:</b> 10 вкладок статистики, Зал славы, лента трансферов, голосование за соперника сборной и создание своего клуба для турниров.</li>
              </ul>
              <div class="guide-card-actions">
                <a href="#/predictions" class="btn sm">🎯 Прогнозы</a>
                <button type="button" class="btn alt sm" data-guide-jump="fan">Весь обзор для зрителя →</button>
              </div>
            </div>
          </article>

          <article class="g-illus-card ${isClub ? 'is-highlighted' : ''}">
            ${figureCardHtml(IMG_COACH, 'Владелец и тренер клуба', 'Планшет тактики, сметы выезда, премиальные и 17 вкладок кабинета клуба', '🏟️')}
            <div class="g-illus-card-body">
              <div class="guide-role-meta">По коду XXXX-XXXX · Для менеджеров клубов</div>
              <h3>🏟️ Владелец клуба</h3>
              <ul class="guide-list">
                <li><b>Тактика, речь и тренировки:</b> схема 11+12, стандарты, сценарии замен, <b>🗣️ Речь тренера</b>, <b>🏋️ Тренировочный план</b> (с учётом усталости) и <b>💰 Премиальные на матч</b>.</li>
                <li><b>Выездная логистика и стадион:</b> смета выезда из <b>10 блоков</b> и квота делегации (за 60 мин), билеты, газон, шоу «Матча тура» и <b>гостевой сектор</b>.</li>
                <li><b>Финансы и спонсоры:</b> бюджет в евро (€), контракты, бонусы РФС, <b>Adsgram</b>, безлимитный <b>⚡ MGRAM</b>, задания <b>Linkni</b> и полноценный <b>🏦 VLF Банк</b>.</li>
                <li><b>17 вкладок клуба и рынок:</b> шорт-лист <b>«✏️ На карандаш»</b> (игроки и тренеры), зарубежные офферы, спарринги (в т.ч. со сборной), сборы, КДК и Цели совета.</li>
              </ul>
              <div class="guide-card-actions">
                ${isClub
                  ? `<a href="#/club" class="btn sm">⚽ В «Мой клуб»</a>`
                  : `<a href="#/login" class="btn sm">🔑 Ввести код</a>`}
                <button type="button" class="btn alt sm" data-guide-jump="deadlines">Шкала дедлайнов →</button>
              </div>
            </div>
          </article>
        </div>
      </div>

      <div class="panel">
        <h2 style="margin-top:0">Как читать время матчей (наглядный пример)</h2>
        ${renderInteractiveTimeMockup(demoTMode)}
      </div>

      <div class="panel">
        <div class="row sp" style="gap:10px;align-items:center;margin-bottom:8px">
          <div>
            <h2 style="margin:0">Чек-лист первого дня</h2>
            <p class="muted small" style="margin:4px 0 0">Отмечайте выполненные пункты — удобно ориентироваться при первом визите.</p>
          </div>
          <div class="guide-progress-readout">
            Выполнено: <b id="guide_chk_progress">${completedCount} / ${CHECKLIST_ITEMS.length}</b>
          </div>
        </div>
        <div class="g-progress-track" aria-hidden="true">
          <div class="g-progress-fill" id="guide_chk_bar" style="width:${pct}%"></div>
        </div>

        <div class="guide-checklist">
          ${CHECKLIST_ITEMS.map((item) => {
            const done = Boolean(checks[item.id]);
            const scopeLabel = item.role === 'all' ? 'Для всех' : (item.role === 'club' ? 'Владельцу' : 'Зрителю');
            return `
              <div class="guide-check-row ${done ? 'is-done' : ''}">
                <label class="guide-check-label">
                  <input type="checkbox" data-guide-chk="${e(item.id)}" ${done ? 'checked' : ''} />
                  <div class="guide-check-body">
                    <div class="guide-check-title">
                      <span>${e(item.title)}</span>
                      <span class="guide-check-scope"> · ${scopeLabel}</span>
                    </div>
                    <div class="guide-check-desc">${e(item.desc)}</div>
                  </div>
                </label>
                <a href="${e(item.href)}" class="btn alt sm guide-check-link">${e(item.linkText)} →</a>
              </div>
            `;
          }).join('')}
        </div>
      </div>

      <div class="g-next-chapter-bar">
        <span class="muted small">Дальше разберём шкалу дедлайнов, 10 блоков выезда, премиальные, речь тренера и лимит 12+7</span>
        <button type="button" class="btn" data-guide-jump="deadlines">Глава 2: Дедлайны и тактика →</button>
      </div>
    </div>
  `;
}

type PitchScenario = 'valid' | 'legion' | 'nogk';

function renderInteractivePitchDemo(scenario: PitchScenario): string {
  const isLegionErr = scenario === 'legion';
  const isNoGkErr = scenario === 'nogk';

  const statusHtml = isLegionErr
    ? `<div class="g-pitch-alert is-err"><b>❌ Нарушение лимита легионеров (8 / 7 на поле)</b><span>На поле одновременно 8 легионеров при максимуме 7. Замените одного на игрока с паспортом РФ или ЕАЭС (Беларусь, Казахстан, Армения, Киргизия).</span></div>`
    : isNoGkErr
      ? `<div class="g-pitch-alert is-err"><b>❌ Нет вратаря или менее 11 готовых игроков (ТП 0:3)</b><span>В основе обязательно должен стоять вратарь (ВР) и ровно 11 доступных футболистов без травм и дисквалификаций.</span></div>`
      : `<div class="g-pitch-alert is-ok"><b>✅ Состав валиден · Допуск к матчу получен</b><span>В основе 11 игроков, 1 вратарь и 6 легионеров из 7 разрешённых. Граждане ЕАЭС (например, Беларусь и Казахстан) не тратят слот легионера!</span></div>`;

  const token = (pos: string, num: string, name: string, natKind: 'ru' | 'eaeu' | 'leg' | 'err', extra = '') => {
    const badge = natKind === 'eaeu' ? 'ЕАЭС' : (natKind === 'leg' || natKind === 'err' ? 'ЛЕГ' : 'РФ');
    return `
      <div class="g-p-node ${natKind === 'err' ? 'is-err' : ''} ${extra}">
        <div class="g-p-jersey ${natKind}">${isNoGkErr && pos === 'ВР' ? '!' : num}</div>
        <div class="g-p-name">${isNoGkErr && pos === 'ВР' ? 'Нет ВР!' : name}</div>
        <div class="g-p-nat ${natKind}">${pos} · ${badge}</div>
      </div>
    `;
  };

  return `
    <div class="g-demo-box">
      <div class="g-demo-top">
        <div>
          <div class="g-demo-title">Интерактивный симулятор · Как проверяется старт 4-3-3 и лимит 12+7</div>
          <div class="small muted">Попереключайте сценарии и посмотрите, на что смотрит система перед стартом матча:</div>
        </div>
        <div class="g-seg" role="group" aria-label="Сценарий проверки состава">
          <button type="button" class="g-seg-btn ${scenario === 'valid' ? 'on' : ''}" data-demo-pitch="valid">✅ Всё верно</button>
          <button type="button" class="g-seg-btn ${scenario === 'legion' ? 'on' : ''}" data-demo-pitch="legion">🌍 8 легионеров</button>
          <button type="button" class="g-seg-btn ${scenario === 'nogk' ? 'on' : ''}" data-demo-pitch="nogk">🧤 Без вратаря</button>
        </div>
      </div>

      ${statusHtml}

      <div class="g-pitch-board">
        <div class="g-pitch-lines">
          <div class="g-pitch-half"></div>
          <div class="g-pitch-circle"></div>
          <div class="g-pitch-box-top"></div>
          <div class="g-pitch-box-bot"></div>
        </div>
        <div class="g-pitch-rows">
          <div class="g-pitch-row">
            ${token('ЛВ', '11', 'Маркиньос', 'leg')}
            ${token('ЦФ', '9', 'Угальде', 'leg')}
            ${token('ПВ', '7', 'Солари', 'leg')}
          </div>
          <div class="g-pitch-row">
            ${token('ЦП', '8', 'Барко', 'leg')}
            ${token('ОП', '18', 'Умяров', isLegionErr ? 'err' : 'ru')}
            ${token('АП', '10', 'Мартинс', 'leg')}
          </div>
          <div class="g-pitch-row">
            ${token('ЛЗ', '2', 'Рябчук', 'leg')}
            ${token('ЦЗ', '4', 'Джику', isLegionErr ? 'err' : 'ru')}
            ${token('ЦЗ', '6', 'Алип (КЗ)', 'eaeu')}
            ${token('ПЗ', '97', 'Денисов', 'ru')}
          </div>
          <div class="g-pitch-row">
            ${token('ВР', '98', 'Максименко', isNoGkErr ? 'err' : 'ru', isNoGkErr ? 'is-missing' : '')}
          </div>
        </div>
      </div>

      <div class="g-pitch-legend">
        <span><i class="g-dot ru"></i> РФ (лимит не занимает)</span>
        <span><i class="g-dot eaeu"></i> ЕАЭС и Беларусь (тоже без лимита!)</span>
        <span><i class="g-dot leg"></i> Легионер (макс. 7 на поле, 12 в заявке)</span>
      </div>
    </div>
  `;
}

const AWAY_BLOCKS: Array<{ num: string; title: string; desc: string }> = [
  { num: '01', title: 'Билеты, транспорт и делегация', desc: 'Выбор чартера, регулярного рейса, поезда или автобуса, состав делегации и квота гостевого сектора.' },
  { num: '02', title: 'Гостиница и окно заезда', desc: 'Уровень отеля рядом со стадионом и время заселения перед игрой.' },
  { num: '03', title: 'Питание команды', desc: 'Спортивное меню, перекусы в дороге и предматчевый рацион.' },
  { num: '04', title: 'Медицина и восстановление', desc: 'Массаж, криопроцедуры, физиотерапия и снятие мышечной усталости после перелёта.' },
  { num: '05', title: 'Режим и атмосфера', desc: 'Концентрация перед игрой, прогулка, разбор соперника или тимбилдинг.' },
  { num: '06', title: 'Трансфер по городу', desc: 'Охраняемый автобус, сопровождение от аэропорта/вокзала до отеля и арены.' },
  { num: '07', title: 'Поле и разведка арены', desc: 'Предматчевая тренировка на газоне соперника, проверка освещения и трибун.' },
  { num: '08', title: 'Резервный маршрут', desc: 'План Б на случай непогоды, задержки рейса или перекрытия дорог.' },
  { num: '09', title: 'Особые опции выезда и сервис', desc: 'Дополнительные условия комфорта: тихий этаж, ранний доступ в раздевалку и пр.' },
  { num: '10', title: 'Чек-лист и инвентарь', desc: 'Официальные мячи лиги, комплекты формы, аптечка и инвентарь начальника команды.' },
];

function renderSectionDeadlines(pitchScenario: PitchScenario, selectedAwayBlock: number): string {
  const curBlock = AWAY_BLOCKS[selectedAwayBlock] || AWAY_BLOCKS[0];

  return `
    <div class="guide-section-stack">
      <div class="panel">
        <h2 style="margin-top:0">Глава 2 · Шкала времени перед матчем</h2>
        <p class="muted small" style="margin-top:0">Если у вашего клуба статус <b>👤 С владельцем</b>, перед каждым официальным матчем действуют чёткие дедлайны по реальному времени (МСК).</p>

        <div class="g-timeline">
          <div class="g-tl-step">
            <div class="g-tl-badge is-neutral">Заранее</div>
            <div class="g-tl-body">
              <h3>Заявка, штаб и подготовка</h3>
              <p>Проверьте обязательные слоты штаба, травмы и жёлтые карточки (4 ЖК = пропуск игры). На домашней арене выберите цену билетов и шоу-программу (в «⭐ Матче тура» нужно минимум 2 активности).</p>
            </div>
          </div>

          <div class="g-tl-step">
            <div class="g-tl-badge is-warn">− 60 мин</div>
            <div class="g-tl-body">
              <h3>Закрывается ✈️ Логистика выезда</h3>
              <p>Перед гостевым матчем оформите пошаговую смету выезда из 10 блоков (для вторых команд/дублей часовой блок снят). Расчёт цен: <b>1 € = 105 ₽</b>.</p>
            </div>
          </div>

          <div class="g-tl-step">
            <div class="g-tl-badge is-urgent">− 10 мин</div>
            <div class="g-tl-body">
              <h3>Закрываются ⚽ Состав и 💰 Премиальные</h3>
              <p>Блокируются стартовые 11, схема, замены, речь тренера, тренировочный план и премиальные (для вторых команд ограничение 10 мин снято). Без 11 игроков и вратаря засчитают <b>ТП 0:3</b>.</p>
            </div>
          </div>

          <div class="g-tl-step">
            <div class="g-tl-badge is-live">00:00</div>
            <div class="g-tl-body">
              <h3>Стартовый свисток и LIVE</h3>
              <p>За 2 минуты до старта закрываются ставки в «Прогнозах», а в 00:00 стартует прямой текстовый репортаж с учётом вашей тактики, речи, тренировок, премиальных и выезда.</p>
            </div>
          </div>
        </div>
      </div>

      <div class="panel">
        <h2 style="margin-top:0">Предматчевые инструменты во вкладке «Матчи и тактика»</h2>
        <p class="muted small" style="margin-top:0">Кроме расстановки 11 игроков, замен по минутам/счёту и выбора исполнителей стандартов, в карточке ближайшего матча есть ещё 3 мощных рычага влияния на симуляцию:</p>

        <div class="g-anatomy-grid">
          <div class="g-anatomy-item">
            <b>💰 Премиальные на матч</b>
            <span>Назначаются из бюджета клуба (командные — победа, ничья, крупный счёт, «сухарь»; или личные — голы, ассисты, гол+пас, оценка) не позже <b>−10 мин</b> до игры. Текст обещания передаётся в ИИ-промпт и повышает мотивацию, а <b>деньги списываются только после финального свистка</b>, если условие выполнено.</span>
          </div>
          <div class="g-anatomy-item">
            <b>🗣️ Речь тренера</b>
            <span>Свободный текст обращения тренера к раздевалке (до 10 000 символов). Настраивает команду на дерби, просит играть жёстко или спокойно, подбадривает новичков — напрямую влияет на психологию в матче.</span>
          </div>
          <div class="g-anatomy-item">
            <b>🏋️ Тренировочный план и усталость</b>
            <span>План недели перед игрой (до 7 000 символов: прессинг, стандарты, восстановление) + контроль <b>усталости игроков</b>. Уставшие футболисты теряют резкость и рискуют травмами — разгрузить их помогают ротация, паузы и качественная логистика выезда.</span>
          </div>
        </div>
      </div>

      <div class="panel">
        <div class="g-media-feature">
          ${figureCardHtml(IMG_AWAY, 'Выездная логистика команды', 'Смета из 10 блоков и выкуп гостевого сектора напрямую влияют на свежесть команды на чужом поле', '✈️')}
          <div class="g-media-feature-body">
            <div class="guide-kicker-line">Раздел «✈️ Выезд», Гостевой сектор и Таймер правок</div>
            <h3>Пошаговая смета выезда (10 блоков) и гостевая квота</h3>
            <p>За час до гостевого матча (МСК) начальник команды заполняет смету выезда. Нажмите на любой из 10 шагов ниже, чтобы увидеть, за что он отвечает:</p>

            <div class="g-away-steps-grid" role="tablist" aria-label="10 блоков сметы выезда">
              ${AWAY_BLOCKS.map((b, idx) => `
                <button type="button" class="g-away-step-btn ${selectedAwayBlock === idx ? 'on' : ''}" data-demo-away="${idx}">
                  <b>${b.num}</b>
                  <span>${b.title}</span>
                </button>
              `).join('')}
            </div>

            <div class="g-away-step-detail">
              <b>Блок ${curBlock.num}. ${curBlock.title}</b>
              <span>${curBlock.desc}</span>
            </div>

            <div class="g-mini-corner-preview" style="margin-top:10px">
              <div class="g-mini-corner-hdr">🎟️ Гостевой сектор и ⏳ Таймер правок</div>
              <div class="g-mini-corner-row">
                <span>Гостевая квота и выездной сектор</span>
                <b>7% (РПЛ) · 10% (ФНЛ/Кубок) · выкуп/перепродажа билетов</b>
              </div>
              <div class="g-mini-corner-row">
                <span>⏳ Виджет «Таймер правок» в углу экрана</span>
                <b>Обратный отсчёт до −60 мин и −10 мин в реальном времени</b>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="panel">
        ${renderInteractivePitchDemo(pitchScenario)}
      </div>

      <div class="g-next-chapter-bar">
        <button type="button" class="btn alt" data-guide-jump="start">← Назад: Старт</button>
        <button type="button" class="btn" data-guide-jump="club">Глава 3: Кабинет «Мой клуб» (все 17 вкладок и VLF Банк) →</button>
      </div>
    </div>
  `;
}

type BankDemoTab = 'overview' | 'analytics' | 'goals' | 'limits';

function renderInteractiveBankDemo(bankTab: BankDemoTab, calcEur: number): string {
  const safeEur = Number.isFinite(calcEur) && calcEur >= 0 ? calcEur : 100000;
  const rubVal = Math.round(safeEur * 105);

  const tabBody =
    bankTab === 'analytics'
      ? `
        <div class="g-bank-panel">
          <div class="g-bank-kpis">
            <div class="g-bank-kpi is-in"><span>Доходы за период</span><b>+€2 850 000</b></div>
            <div class="g-bank-kpi is-out"><span>Расходы за период</span><b>−€1 420 000</b></div>
            <div class="g-bank-kpi"><span>Чистый поток</span><b>+€1 430 000</b></div>
          </div>
          <div class="g-bank-rows">
            <div><span>🎟️ Билеты и день матча</span><b>+€1 150 000 (40%)</b></div>
            <div><span>💰 Спонсоры, Adsgram, MGRAM и РФС</span><b>+€950 000 (33%)</b></div>
            <div><span>🔄 Трансферы и аренды</span><b>−€820 000 (58% расходов)</b></div>
            <div><span>✈️ Выезды и сборы</span><b>−€360 000 (25% расходов)</b></div>
          </div>
        </div>`
      : bankTab === 'goals'
        ? `
          <div class="g-bank-panel">
            <div class="g-bank-goal">
              <div class="g-bank-goal-top"><b>🎯 Копилка «Топ-нападающий в ТО»</b><span>€3 200 000 / €5 000 000 (64%)</span></div>
              <div class="g-progress-track" style="margin:6px 0"><div class="g-progress-fill" style="width:64%"></div></div>
              <div class="small muted">Целевой резерв защищает бюджет от случайных трат до открытия трансферного окна.</div>
            </div>
            <div class="g-bank-goal">
              <div class="g-bank-goal-top"><b>🏟️ Копилка «Обновление газона и VIP-лож»</b><span>€900 000 / €1 000 000 (90%)</span></div>
              <div class="g-progress-track" style="margin:6px 0"><div class="g-progress-fill" style="width:90%"></div></div>
              <div class="small muted">Можно пополнять и возвращать средства в основной бюджет без комиссий.</div>
            </div>
          </div>`
        : bankTab === 'limits'
          ? `
            <div class="g-bank-panel">
              <div class="g-bank-rows">
                <div><span>🔄 Лимит на трансферы</span><b>€2 400 000 / €4 000 000</b></div>
                <div><span>✈️ Лимит на выездную логистику</span><b>€180 000 / €450 000</b></div>
                <div><span>💰 Лимит на премиальные игрокам</span><b>€350 000 / €600 000</b></div>
              </div>
              <div class="g-pitch-alert is-ok" style="margin:10px 0 0">
                <b>🩺 Аудит финансового здоровья: 88 / 100 (Стабильно)</b>
                <span>Подушка безопасности покрывает ближайшие выезды и обязательства, лимиты расходов соблюдены.</span>
              </div>
            </div>`
          : `
            <div class="g-bank-panel">
              <div class="g-bank-split">
                <div>
                  <div class="g-bank-subhdr">📜 Лента операций</div>
                  <div class="g-bank-rows">
                    <div><span>⚡ MGRAM · спонсорский показ</span><b style="color:#15803d">+€1 000</b></div>
                    <div><span>💰 Премия: победа и «сухарь»</span><b style="color:#b91c1c">−€150 000</b></div>
                    <div><span>🎟️ Выручка за домашний матч</span><b style="color:#15803d">+€410 000</b></div>
                  </div>
                </div>
                <div>
                  <div class="g-bank-subhdr">📅 Календарь обязательств и планов</div>
                  <div class="g-bank-rows">
                    <div><span>✈️ Выезд к Краснодару (смета)</span><b>Через 2 ч → ✈️ Выезд</b></div>
                    <div><span>💰 Премия на тур (резерв)</span><b>До −10 мин → Матчи</b></div>
                    <div><span>🏕 Сбор в межсезонье</span><b>План → Сборы</b></div>
                  </div>
                </div>
              </div>
            </div>`;

  return `
    <div class="g-demo-box">
      <div class="g-demo-top">
        <div>
          <div class="g-demo-title">Интерактивный обзор · Как на самом деле устроен «🏦 VLF Банк»</div>
          <div class="small muted">В банке клуба нет кредитов и вкладов — здесь 4 живых раздела контроля бюджета и валютный калькулятор VLF:</div>
        </div>
        <div class="g-seg" role="tablist" aria-label="Вкладки VLF Банка">
          <button type="button" class="g-seg-btn ${bankTab === 'overview' ? 'on' : ''}" data-demo-bank="overview">📜 Обзор и лента</button>
          <button type="button" class="g-seg-btn ${bankTab === 'analytics' ? 'on' : ''}" data-demo-bank="analytics">📊 Аналитика</button>
          <button type="button" class="g-seg-btn ${bankTab === 'goals' ? 'on' : ''}" data-demo-bank="goals">🐷 Копилки</button>
          <button type="button" class="g-seg-btn ${bankTab === 'limits' ? 'on' : ''}" data-demo-bank="limits">🛡️ Лимиты и аудит</button>
        </div>
      </div>

      ${tabBody}

      <div class="g-bank-calc">
        <div class="g-bank-calc-lbl"><b>💱 Валютный калькулятор VLF</b><span>Фиксированный курс симулятора: 1 € = 105 ₽ (для билетов, смет выезда и бюджета)</span></div>
        <div class="g-bank-calc-controls">
          <label class="small">Сумма в евро (€): <input type="number" min="0" step="1000" id="g_bank_calc_eur" value="${safeEur}" /></label>
          <span class="g-bank-calc-eq">= <b id="g_bank_calc_rub">${rubVal.toLocaleString('ru-RU')} ₽</b></span>
        </div>
      </div>
    </div>
  `;
}

function renderSectionClub(helpers: GuideHelpers, bankTab: BankDemoTab, calcEur: number): string {
  const { S } = helpers;
  const isClub = S.me?.role === 'club';

  return `
    <div class="guide-section-stack">
      <div class="panel">
        <div class="row sp" style="gap:10px;align-items:center;margin-bottom:12px">
          <div>
            <h2 style="margin:0">Глава 3 · Шапка клуба, досье в один клик и уведомления</h2>
            <p class="muted small" style="margin:4px 0 0">Наглядный разбор верхней карточки на странице «Мой клуб» и полезных интерфейсных возможностей.</p>
          </div>
          ${isClub ? `<a href="#/club" class="btn sm">Открыть «Мой клуб» →</a>` : `<a href="#/login" class="btn alt sm">Войти по коду</a>`}
        </div>

        <div class="g-club-anatomy">
          <div class="g-club-mock-hero">
            <img src="/logos/cska.svg" alt="Логотип клуба" onerror="this.style.display='none'" />
            <div>
              <div class="g-club-mock-badges">
                <span class="g-badge-ex is-green">👤 С владельцем</span>
                <span class="g-badge-ex is-blue">🏟 ВЭБ Арена (кликабельно!)</span>
                <span class="g-badge-ex is-gold">⭐ Репутация: 82/100</span>
                <span class="g-badge-ex is-green">🔥 Народный рейтинг: 68/100 ↑</span>
                <span class="g-badge-ex is-gold">💰 Бюджет: €14 500 000</span>
              </div>
              <div style="font:700 18px Unbounded,sans-serif;color:var(--deep);margin-top:6px">Пример шапки клуба</div>
            </div>
          </div>

          <div class="g-anatomy-grid">
            <div class="g-anatomy-item">
              <b>🖱️ Досье в один клик</b>
              <span>Нажмите на <b>имя игрока</b> (откроется карточка со статистикой, усталостью и беседой), на <b>имя тренера/специалиста штаба</b> (откроется тренерское досье) или на <b>название арены</b> в шапке (откроется паспорт стадиона и билеты).</span>
            </div>
            <div class="g-anatomy-item">
              <b>🔔 Уведомления и счётчики на вкладках</b>
              <span>О новых событиях и списаниях бюджета (<code>🔔</code> / <code>💸</code>) игра предупреждает мгновенными уведомлениями и сообщениями в Telegram-боте, а на вкладках загораются бейджи-напоминания (нехватка штаба, незапланированный выезд, приглашения на сборы, «Матч тура»).</span>
            </div>
            <div class="g-anatomy-item">
              <b>🏛 Команды клуба (Основа и Дубль)</b>
              <span>Если у клуба есть вторая команда, над вкладками появляется панель быстрого переключения, а также кнопка <b>«🔄 Перевод игроков»</b>.</span>
            </div>
          </div>
        </div>
      </div>

      <div class="panel">
        <h2 style="margin-top:0">Полный навигатор по всем 17 вкладкам «Моего клуба»</h2>
        <p class="muted small" style="margin-top:0">В кабинете клуба 17 вкладок (вкладка «🔄 Перевод» видна клубам со второй командой). Вот зачем нужна каждая из них:</p>

        <div class="g-club-groups">
          <div class="g-club-group">
            <div class="g-club-group-hdr is-green">⚽ Поле, состав, статистика и тренеры (5 вкладок)</div>
            <div class="g-club-group-list">
              <div><b>1. Матчи и тактика:</b> схема, старт 11, скамейка (до 12), стандарты, замены по минуте/счёту, <b>💰 Премиальные на матч</b>, <b>🗣️ Речь тренера</b> и <b>🏋️ Тренировочный план</b>.</div>
              <div><b>2. Состав и заявка:</b> управление заявкой (в ТО + 2 тура после него, лимит 12+7), травмы, ЖК, усталость и кнопка <b>«Поговорить»</b> (1 раз за ТО через Adsgram #62767 или ⚡ MGRAM).</div>
              <div><b>3. 🧑‍🏫 Штаб:</b> главный тренер и обязательные специалисты (ассистенты, вратари, физподготовка, врачи — красные пустые слоты нужно закрыть; досрочное расторжение контракта стоит компенсацию <b>€100 000</b>).</div>
              <div><b>4. 📊 Статистика:</b> персональный статистический центр именно вашего клуба — форма команды (В/Н/П), xG/xGA, лучшие бомбардиры, вратари, минуты на поле и архив игр.</div>
              <div><b>5. 🔄 Перевод (если есть дубль):</b> быстрое перемещение игроков между основой и второй командой семьи клуба.</div>
            </div>
          </div>

          <div class="g-club-group">
            <div class="g-club-group-hdr is-amber">✈️ Выезд и 🏟️ Стадион (2 вкладки)</div>
            <div class="g-club-group-list">
              <div><b>6. Стадион:</b> цены на билеты, абонементы, состояние газона, апгрейды, обязательные 2+ шоу-активности в <b>⭐ Матчах тура</b>, а также <b>гостевая квота и гостевой сектор</b> (7% в РПЛ, 10% в ФНЛ/Кубке; в товарищеских играх хозяева задают квоту сами вплоть до 0%, а гости выкупают и перепродают билеты).</div>
              <div><b>7. ✈️ Выезд:</b> счётчик незапланированных поездок, <b>пошаговая смета выезда из 10 блоков</b> (транспорт, отель, питание, медицина, режим, городской трансфер, разведка поля, резервный маршрут, сервис, чек-лист) и квота делегации до <b>−60 мин</b>.</div>
            </div>
          </div>

          <div class="g-club-group">
            <div class="g-club-group-hdr is-slate">🔄 Рынок игроков, тренеров и спарринги (4 вкладки)</div>
            <div class="g-club-group-list">
              <div><b>8. Трансферы:</b> покупка, аренда (в т.ч. с обязательным выкупом), обмен игроками, свободные агенты, кнопка <b>«✏️ Поставить на карандаш»</b> (личный шорт-лист) и <b>трансферный кулдаун 60 сек</b> (обход — через безлимитный ⚡ MGRAM).</div>
              <div><b>9. 🌍 Зарубежные предложения:</b> входящие офферы от заграничных клубов по вашим футболистам и согласование сделок.</div>
              <div><b>10. 🔄 Рынок тренеров:</b> поиск свободных специалистов и тренеров из других клубов, входящие/исходящие офферы и кнопка <b>«✏️ Поставить на карандаш»</b> для тренеров.</div>
              <div><b>11. Товарищеские:</b> приглашения клубам в паузу на сборные, внутрикомандные спарринги (Основа vs Запас), <b>заявка на матч со сборной России / U21</b> (накопление рекламных просмотров с частичным возвратом при отказе, лимит 30/сутки, пауза 3 мин), <b>закрытые</b> (видны только участникам и админу) или открытые спарринги и длина таймов.</div>
            </div>
          </div>

          <div class="g-club-group">
            <div class="g-club-group-hdr is-blue">💰 Финансы, спонсоры, Совет и сезон (6 вкладок)</div>
            <div class="g-club-group-list">
              <div><b>12. 💰 Спонсоры:</b> контракты с задачами, <b>3 блока Adsgram</b> (по 10 показов/24 ч) для бонуса РФС, безлимитный <b>⚡ MGRAM</b> (+€1 000/просмотр, пауза 2 сек!) и партнёрские задания <b>Linkni</b>.</div>
              <div><b>13. 🏦 VLF Банк:</b> лента операций, аналитика по категориям, календарь обязательств, копилки, лимиты расходов, аудит финансового здоровья и валютный калькулятор VLF.</div>
              <div><b>14. 💼 Цели совета:</b> основные цели и <b>дополнительные вызовы</b> (ротация каждый сезон), архив вердиктов Совета директоров, премии за успех и санкции за провал.</div>
              <div><b>15. 🏕 Сборы и турниры:</b> приглашения в зимние/летние турниры, оплата дороги и сборы в межсезонных паузах.</div>
              <div><b>16. ⚖️ КДК и Фэйр-плэй:</b> постановления о штрафах (болельщики, неявки, дисциплина), журнал решений и таблица Фэйр-плэй.</div>
              <div><b>17. 🤝 Общество:</b> социальные акции в будние дни для роста 🔥 Народного рейтинга (10–100) и посещаемости.</div>
            </div>
          </div>
        </div>
      </div>

      <div class="panel">
        ${renderInteractiveBankDemo(bankTab, calcEur)}
      </div>

      <div class="g-next-chapter-bar">
        <button type="button" class="btn alt" data-guide-jump="deadlines">← Назад: Дедлайны и тактика</button>
        <button type="button" class="btn" data-guide-jump="fan">Глава 4: Прогнозы (монеты), интервью и 10 вкладок статистики →</button>
      </div>
    </div>
  `;
}

type MarketGroupKey = 'main' | 'goals' | 'halves' | 'stats' | 'exact';
type CouponPickKey = 'p1' | 'draw' | 'exact';
type StatsTabKey = 'ind' | 'round' | 'month' | 'analytics' | 'var_esk' | 'attendance' | 'peoples' | 'fairplay' | 'season' | 'records';

const MARKET_GROUP_INFO: Record<MarketGroupKey, { label: string; desc: string; samples: string[] }> = {
  main: {
    label: 'Форы и Тоталы',
    desc: 'Базовые исходы (П1 / Х / П2), двойной шанс (1X / 12 / X2), обе забьют, форы и общие тоталы голов.',
    samples: ['П1 (1.95)', 'Ф1 (−1.5) (3.10)', 'ТБ 2.5 (1.85)'],
  },
  goals: {
    label: 'ИТ и Комбо',
    desc: 'Индивидуальные тоталы хозяев и гостей, а также комбинированные ставки (например, П1 + ТБ 1.5).',
    samples: ['ИТБ1 1.5 (2.05)', 'П1 и ОЗ (3.60)', '1Х и ТМ 3.5 (1.72)'],
  },
  halves: {
    label: 'Таймы',
    desc: 'Исходы, тоталы и голы отдельно в 1-м и 2-м таймах или сравнение результативности таймов.',
    samples: ['1-й тайм П1 (2.45)', 'Гол в обоих таймах (1.80)', '2-й тайм ТБ 1.5 (2.15)'],
  },
  stats: {
    label: 'Статистика и События',
    desc: 'Угловые, жёлтые карточки, пенальти или удаления в матче.',
    samples: ['ЖК ТБ 4.5 (1.90)', 'Угловые П1 (1.78)', 'Пенальти в матче (2.85)'],
  },
  exact: {
    label: 'Точный счёт',
    desc: 'Угаданный точный счёт даёт повышенный коэффициент и доп. бонус: +5 очков в таблицу и +2 монеты.',
    samples: ['Счёт 2:1 (7.20)', 'Счёт 1:1 (6.40)', 'Счёт 2:0 (8.50)'],
  },
};

const STATS_TABS_INFO: Record<StatsTabKey, { icon: string; title: string; badge: string; desc: string; highlights: string[] }> = {
  ind: {
    icon: '📊',
    title: 'Лидеры статистики',
    badge: 'Вкладка 1 из 10',
    desc: 'Рейтинг игроков по голам, ассистам, гол+пас, xG, сейвам вратарей, сухим матчам, фолам и карточкам.',
    highlights: ['Фильтры поколений: 🌱 Молодые ≤21 и 🎖️ Старшее поколение 33+', 'Переключатель «в среднем за 90 минут» с порогом минут', 'Клик по любому игроку открывает его полное досье'],
  },
  round: {
    icon: '⭐',
    title: 'Сборная тура',
    badge: 'Вкладка 2 из 10',
    desc: 'Символическая сборная 11 лучших футболистов по итогам конкретного тура лиги.',
    highlights: ['Выбор любого сыгранного тура чемпионата', 'Расстановка по позициям (ВР, защитники, полузащитники, нападающие)', 'Показаны оценки за матч, голы и голевые передачи'],
  },
  month: {
    icon: '🏆',
    title: 'Сборная месяца',
    badge: 'Вкладка 3 из 10',
    desc: 'Лучшие 11 игроков и лучший тренер по итогам календарного игрового месяца.',
    highlights: ['Учёт стабильности оценок на дистанции месяца', 'Отдельный выбор лучшего главного тренера месяца', 'История всех месяцев сезона'],
  },
  analytics: {
    icon: '📈',
    title: 'Аналитика (xPTS, дуэты, пенальти, вратари)',
    badge: 'Вкладка 4 из 10',
    desc: 'Глубокая продвинутая статистика качества игры команд и игроков по моментам (xG/xGA).',
    highlights: ['Таблица ожидаемых очков (xPTS): режимы «Подробно (перебор/недобор)» и «Обычная таблица»', 'Лучшие атакующие дуэты, суперджокеры со скамейки и поколения ≤21 / 33+', 'Пенальти (бьющие и вратари) + надёжность вратарей (Save% и рекордные «сухие» минуты)'],
  },
  var_esk: {
    icon: '📺',
    title: 'ВАР и ЭСК РФС',
    badge: 'Вкладка 5 из 10',
    desc: 'Судейская статистика: сколько решений ВАР принято в пользу или против каждого клуба и вердикты ЭСК РФС.',
    highlights: ['Баланс вмешательств ВАР (отменённые голы, назначенные пенальти, КК)', 'Официальные разборы спорных эпизодов от ЭСК РФС', 'Помогает оценить судейский баланс по всему сезону'],
  },
  attendance: {
    icon: '🏟️',
    title: 'Посещаемость',
    badge: 'Вкладка 6 из 10',
    desc: 'Аналитика зрительского интереса: средняя посещаемость и % заполняемости стадионов.',
    highlights: ['Сортировка по абсолютному числу зрителей и % заполнения трибун', 'Рекорды домашних матчей и влияние цен на билеты', 'Связь с активностями «Матча тура» и Народным рейтингом'],
  },
  peoples: {
    icon: '🔥',
    title: 'Народный рейтинг',
    badge: 'Вкладка 7 из 10',
    desc: 'Общелиговой рейтинг любви болельщиков к клубам (шкала от 10 до 100 с трендами ↑ / ↓).',
    highlights: ['Растёт от социальных акций в «🤝 Обществе», шоу на стадионе и зрелищной игры', 'Падает при закрытых играх, завышенных ценах на билеты и простоях', 'Напрямую влияет на посещаемость и интерес к клубу'],
  },
  fairplay: {
    icon: '🌿',
    title: 'Фэйр-плей',
    badge: 'Вкладка 8 из 10',
    desc: 'Таблица дисциплины и честной игры всех клубов турнира.',
    highlights: ['Учёт жёлтых, вторых жёлтых и прямых красных карточек', 'Сравнение нарушений и корректности игры команд', 'Отдельная номинация «Самая корректная команда»'],
  },
  season: {
    icon: '🎖️',
    title: 'Итоги сезона',
    badge: 'Вкладка 9 из 10',
    desc: 'Сводная витрина главных лауреатов, чемпионов, лучших игроков и тренеров по завершении сезона.',
    highlights: ['Командные трофеи и призовые места по всем лигам', 'Индивидуальные награды: MVP, бомбардир, вратарь, открытие сезона', 'Постоянный сезонный архив для сравнения поколений'],
  },
  records: {
    icon: '🏆',
    title: 'Книга рекордов',
    badge: 'Вкладка 10 из 10',
    desc: 'Исторические достижения симулятора за все сезоны: рекорды побед, голов, посещаемости и серий.',
    highlights: ['Крупнейшие счета и самые результативные матчи', 'Рекордные победные, беспроигрышные и «сухие» серии', 'Вечные рекорды игроков и клубов лиги'],
  },
};

function renderInteractiveCouponDemo(
  pick: CouponPickKey,
  stake: number,
  marketGroup: MarketGroupKey
): string {
  const oddMap: Record<CouponPickKey, { label: string; odd: number; isExact?: boolean }> = {
    p1: { label: 'Победа Спартака (П1)', odd: 1.95 },
    draw: { label: 'Ничья (Х)', odd: 3.4 },
    exact: { label: 'Точный счёт 2:1', odd: 7.2, isExact: true },
  };
  const cur = oddMap[pick];
  const winCoins = Math.round(stake * cur.odd * 100) / 100 + (cur.isExact ? 2 : 0);
  const pts = Math.max(1, Math.round(stake * cur.odd * 1.5)) + (cur.isExact ? 5 : 0);
  const grp = MARKET_GROUP_INFO[marketGroup];

  return `
    <div class="g-demo-box">
      <div class="g-demo-top">
        <div>
          <div class="g-demo-title">Интерактивный пример · Купон «Прогноз на тур» (валюта — монеты) и 5 групп рынков</div>
          <div class="small muted">На старте у каждого <b>5 монет</b>. Выберите сумму ставки, группу рынков или исход — расчёт обновится сразу:</div>
        </div>
        <div class="g-seg" role="group" aria-label="Ставка в монетах">
          ${[1, 3, 5, 10].map((v) => `
            <button type="button" class="g-seg-btn ${stake === v ? 'on' : ''}" data-demo-stake="${v}">${v} мон.</button>
          `).join('')}
        </div>
      </div>

      <div class="g-fan-demo-split">
        <div class="g-mock-scoreboard">
          <div class="g-mock-sb-meta"><span class="live-dot"></span>LIVE · 76' · ⭐ Матч тура · Дедлайн ставок: −2 мин</div>
          <div class="g-mock-sb-line">
            <div class="g-mock-sb-team">
              <img src="/logos/spartak.svg" alt="Спартак" onerror="this.style.display='none'" />
              <b>Спартак</b>
            </div>
            <div class="g-mock-sb-num">2 : 1</div>
            <div class="g-mock-sb-team">
              <img src="/logos/cska.svg" alt="ЦСКА" onerror="this.style.display='none'" />
              <b>ЦСКА</b>
            </div>
          </div>
          <div class="g-mock-sb-comm">🎙️ <b>Комментатор:</b> «Удар в дальний угол — и штанга спасает армейцев! xG 1.94 – 1.18 · После игры можно задать до 3 вопросов MOTM!»</div>
        </div>

        <div class="g-mock-coupon">
          <div class="g-mock-coupon-hdr">🎯 Купон прогноза · Ставка: <b>${stake} мон.</b> (баланс со старта: 5 мон.)</div>
          <div class="g-mock-odd-row">
            <button type="button" class="g-odd-btn ${pick === 'p1' ? 'on' : ''}" data-demo-pick="p1">
              <span>П1</span><b>1.95</b>
            </button>
            <button type="button" class="g-odd-btn ${pick === 'draw' ? 'on' : ''}" data-demo-pick="draw">
              <span>Х</span><b>3.40</b>
            </button>
            <button type="button" class="g-odd-btn ${pick === 'exact' ? 'on' : ''}" data-demo-pick="exact">
              <span>Счёт 2:1</span><b>7.20</b>
            </button>
          </div>
          <div class="g-mock-coupon-res">
            <div>Выбрано: <b>${cur.label}</b></div>
            <div>При заходе: <b>+${winCoins} мон.</b> и <b>+${pts} очк.</b>${cur.isExact ? ' (включая +2 мон. и +5 очк. за точный счёт)' : ''} + бонус за ⭐ Матч тура</div>
          </div>
        </div>
      </div>

      <div class="g-mkt-explorer">
        <div class="small" style="font-weight:700;color:var(--deep);margin-bottom:6px">5 групп рынков внутри каждого матча:</div>
        <div class="g-mkt-tabs">
          ${(['main', 'goals', 'halves', 'stats', 'exact'] as MarketGroupKey[]).map((k) => `
            <button type="button" class="g-seg-btn ${marketGroup === k ? 'on' : ''}" data-demo-mkt="${k}">${MARKET_GROUP_INFO[k].label}</button>
          `).join('')}
        </div>
        <div class="g-mkt-body">
          <div><b>${grp.label}:</b> ${grp.desc}</div>
          <div class="g-mkt-pills">
            ${grp.samples.map((s) => `<span class="tag">${s}</span>`).join('')}
          </div>
        </div>
      </div>
    </div>
  `;
}

function renderSectionFan(
  demoPick: CouponPickKey,
  demoStake: number,
  demoMarket: MarketGroupKey,
  statsTab: StatsTabKey
): string {
  const curStats = STATS_TABS_INFO[statsTab];

  return `
    <div class="guide-section-stack">
      <div class="panel">
        <div class="g-media-feature">
          ${figureCardHtml(IMG_FAN, 'Прогнозы на тур и эфиры для болельщиков', 'Участвовать в прогнозах, голосованиях, интервью и турнирах можно сразу после входа в бота', '🎯')}
          <div class="g-media-feature-body">
            <div class="guide-kicker-line">Глава 4 · Для зрителей и всех участников (код не нужен)</div>
            <h3>Прогнозы на монеты, интервью с MOTM и 10 вкладок статистики</h3>
            <p>Как только вы открыли Mini App в Telegram, ваш профиль готов к турниру прогнозистов. На баланс сразу начисляются <b>5 монет (мон. / м.)</b>, а пополнять их можно через 3 блока <b>Adsgram</b> (+1 / +2 / +3 мон., сброс каждые 24 ч), безлимитный <b>⚡ MGRAM</b> и задания <b>Linkni</b>.</p>
            <div class="guide-card-actions">
              <a href="#/predictions" class="btn sm">🎯 К прогнозам</a>
              <a href="#/leaders" class="btn alt sm">📊 Статистика</a>
              <a href="#/awards" class="btn alt sm">🏅 Симпатии</a>
              <a href="#/tv" class="btn alt sm">📺 Матч ТВ</a>
            </div>
          </div>
        </div>
      </div>

      <div class="panel">
        ${renderInteractiveCouponDemo(demoPick, demoStake, demoMarket)}

        <div class="g-anatomy-grid" style="margin-top:12px">
          <div class="g-anatomy-item">
            <b>⏱️ Правило дедлайна (2 минуты)</b>
            <span>Приём ставок на любой матч закрывается строго <b>за 2 минуты до реального старта</b> (по МСК). Ставки принимаются отдельно на исходы или пакетом из купона.</span>
          </div>
          <div class="g-anatomy-item">
            <b>📊 4 таблицы «Лиги прогнозов»</b>
            <span>Вкладка лидеров делит всех участников на 4 зачёта: <b>1) Лучшие по угадыванию</b>, <b>2) Лучшие по не угадыванию</b>, <b>3) Лучшие по КПД (%)</b> и <b>4) Лучшие по очкам</b>.</span>
          </div>
          <div class="g-anatomy-item">
            <b>🏆 Сезонные призы Топ-3</b>
            <span>🥇 <b>1 место:</b> €1 250 000 + 10 мон. + 🏆 Кубок победителя · 🥈 <b>2 место:</b> €500 000 + 5 мон. · 🥉 <b>3 место:</b> €250 000 + 3 мон.</span>
          </div>
        </div>
      </div>

      <div class="panel">
        <h2 style="margin-top:0">🎙️ Страница матча (<code>#/match/...</code>) и Студия «ТВ»</h2>
        <p class="muted small" style="margin-top:0">У каждого матча есть 5 разделов для всех зрителей (при техническом поражении 0:3 интервью не проводятся):</p>
        <div class="g-anatomy-grid">
          <div class="g-anatomy-item">
            <b>⚡ Трансляция, Статистика, Составы и H2H</b>
            <span>Поминутный репортаж и <b>карта ударов / xG</b> во вкладке <b>Трансляция</b>, командные цифры в <b>Статистике</b>, оценки игроков (1–10) в <b>Составах</b> и история очных игр в <b>Последних встречах</b>.</span>
          </div>
          <div class="g-anatomy-item">
            <b>🗣️ Интервью до, в перерыве, после + до 3 вопросов MOTM</b>
            <span>Во вкладке <b>«🎙️ Интервью и MOTM»</b> выходят комментарии до игры, флеш-интервью в перерыве и слова тренеров + MOTM после свистка. Любой зритель может задать <b>до 3 вопросов лучшему игроку матча (как журналист)</b> через Adsgram (2 мин) или ⚡ MGRAM (2 сек)!</span>
          </div>
          <div class="g-anatomy-item">
            <b>📺 Студия «ТВ» («Ночной разбор») и 🎲 Жеребьёвка LIVE</b>
            <span>В разделе <b>📺 ТВ</b> (<code>#/tv</code>) выходят журнальные выпуски <b>«Ночного разбора»</b> с экспертами, прогнозами на тур и таблицей <b>точности экспертов</b>. А во время жеребьёвки в меню загорается красная кнопка <b>🎲 Жеребьёвка LIVE</b>.</span>
          </div>
        </div>
      </div>

      <div class="panel">
        <div class="row sp" style="gap:10px;align-items:center;margin-bottom:10px">
          <div>
            <h2 style="margin:0">📊 Раздел «Статистика» (<code>#/leaders</code>) — все 10 вкладок</h2>
            <p class="muted small" style="margin:4px 0 0">Нажмите на любую из 10 вкладок ниже, чтобы узнать, что в ней находится:</p>
          </div>
          <a href="#/leaders" class="btn alt sm">Открыть статистику →</a>
        </div>

        <div class="g-stats-tabs-nav" role="tablist" aria-label="10 вкладок раздела Статистика">
          ${(['ind', 'round', 'month', 'analytics', 'var_esk', 'attendance', 'peoples', 'fairplay', 'season', 'records'] as StatsTabKey[]).map((k) => {
            const it = STATS_TABS_INFO[k];
            return `
              <button type="button" class="g-seg-btn ${statsTab === k ? 'on' : ''}" data-demo-statstab="${k}">
                ${it.icon} ${it.title}
              </button>
            `;
          }).join('')}
        </div>

        <div class="g-stats-detail-card">
          <div class="g-stats-detail-head">
            <span class="g-stats-detail-icon">${curStats.icon}</span>
            <div>
              <div class="small muted">${curStats.badge}</div>
              <h3>${curStats.title}</h3>
            </div>
          </div>
          <p>${curStats.desc}</p>
          <ul class="guide-list">
            ${curStats.highlights.map((h) => `<li>${h}</li>`).join('')}
          </ul>
        </div>
      </div>

      <div class="panel">
        <h2 style="margin-top:0">Другие открытые разделы и возможности для всех</h2>
        <div class="g-feature-cards">
          <div class="g-feature-card">
            <img src="/logos/leagues/rpl.svg" alt="Трансферы и профиль клуба" onerror="this.style.display='none'" />
            <div>
              <h3>🔄 Публичные «Трансферы» (<code>#/transfers</code>) и карточка клуба</h3>
              <p>Полная лента переходов, аренд, обменов, свободных агентов и зарубежных сделок. А клик по любому клубу в таблице открывает его страницу <code>#/team/...</code> с формой <b>В/Н/П</b>, статистикой и составом.</p>
            </div>
          </div>

          <div class="g-feature-card">
            <img src="/logos/leagues/cup-trophy.svg" alt="Сборы и турниры" onerror="this.style.display='none'" />
            <div>
              <h3>❄️/☀️ «Сборы и турниры» (<code>#/tournaments</code>)</h3>
              <p>Во время зимней или летней паузы открывается сезонная вкладка межсезонных турниров (с уведомлением при старте паузы). Прямо там можно <b>создать свой собственный клуб</b> (медийный или зарубежный) для участия в турнирах!</p>
            </div>
          </div>

          <div class="g-feature-card">
            <img src="/logos/russia.svg" alt="Сборная России" onerror="this.style.display='none'" />
            <div>
              <h3>🇷🇺 Сборная России / U21 и выбор соперника</h3>
              <p>Расширенные и итоговые составы, голосование за кандидатов-игроков, а также <b>предложение и выбор соперника для товарищеского матча</b> основной сборной России и U21 — голосовать может любой пользователь.</p>
            </div>
          </div>

          <div class="g-feature-card">
            <img src="/logos/match-tv.png" alt="Симпатии, стадионы и Wrapped" onerror="this.style.display='none'" />
            <div>
              <h3>🏅 «Симпатии» (Зал славы), 🏟️ Стадионы и ✨ Wrapped</h3>
              <p>В <b>🏅 Симпатиях</b> (<code>#/awards</code>) можно голосовать (Adsgram <code>int-65712</code>), добавлять новых номинантов и смотреть Зал славы. В <b>🏟️ Стадионах</b> (<code>#/stadiums</code>) — база арен с вместимостью, газоном и матчами, а в <b>✨ Итогах (Wrapped)</b> (<code>#/wrapped</code>) — интерактивные Stories сезона.</p>
            </div>
          </div>
        </div>
      </div>

      <div class="g-next-chapter-bar">
        <button type="button" class="btn alt" data-guide-jump="club">← Назад: Кабинет клуба</button>
        <button type="button" class="btn" data-guide-jump="leagues">Глава 5: Лиги, Кубок и FAQ →</button>
      </div>
    </div>
  `;
}

function renderSectionLeagues(): string {
  return `
    <div class="guide-section-stack">
      <div class="panel">
        <h2 style="margin-top:0">Глава 5 · Пирамида российских лиг и зоны таблицы</h2>
        <p class="muted small" style="margin-top:0">Слева от каждой команды в турнирной таблице есть цветная полоса — она сразу показывает судьбу клуба по итогам сезона.</p>

        <div class="g-standings-mini">
          <div class="g-st-row zone-gold"><b>1</b><img src="/logos/krasnodar.svg" alt="" onerror="this.style.display='none'" /><span>Чемпионство / Прямое золото</span><small>Золотая полоса</small></div>
          <div class="g-st-row zone-top"><b>2</b><img src="/logos/zenit.svg" alt="" onerror="this.style.display='none'" /><span>Повышение в классе (1–2 место в ФНЛ / 2А)</span><small>Зелёная полоса</small></div>
          <div class="g-st-row zone-playoff"><b>13</b><img src="/logos/pari-nn.svg" alt="" onerror="this.style.display='none'" /><span>Стыковые матчи (борьба за лигу)</span><small>Оранжевая полоса</small></div>
          <div class="g-st-row zone-bad"><b>16</b><img src="/logos/sochi.svg" alt="" onerror="this.style.display='none'" /><span>Зона вылета в лигу ниже</span><small>Красная полоса</small></div>
        </div>

        <div class="g-leagues-grid">
          <div class="g-league-card">
            <img src="/logos/leagues/rpl.svg" alt="РПЛ" onerror="this.style.display='none'" />
            <div>
              <h3>РПЛ (16 клубов)</h3>
              <p><b>1:</b> Чемпион России · <b>13–14:</b> Стыки с Первой лигой · <b>15–16:</b> Вылет в ФНЛ.</p>
            </div>
          </div>

          <div class="g-league-card">
            <img src="/logos/leagues/fnl.svg" alt="Первая лига" onerror="this.style.display='none'" />
            <div>
              <h3>Первая лига / ФНЛ</h3>
              <p><b>1–2:</b> Прямой выход в РПЛ · <b>3–4:</b> Стыки за РПЛ · <b>16–18:</b> Вылет во Вторую лигу «А».</p>
            </div>
          </div>

          <div class="g-league-card">
            <img src="/logos/leagues/2la.svg" alt="Вторая лига А" onerror="this.style.display='none'" />
            <div>
              <h3>Вторая лига «А» (Золото / Серебро)</h3>
              <p><b>Золото 1–2:</b> в ФНЛ (3 — стык), 7–10 в Серебро. <b>Серебро 1–4:</b> в Золото, 7–10 во 2-ю «Б».</p>
            </div>
          </div>

          <div class="g-league-card">
            <img src="/logos/leagues/2lb.svg" alt="Вторая лига Б" onerror="this.style.display='none'" />
            <div>
              <h3>Вторая лига «Б» (4 группы: Юг, Запад, Центр, Урал)</h3>
              <p><b>1-е место в группе:</b> выход в дивизион «А» (Серебро) · <b>аутсайдеры:</b> вылет в Третью лигу.</p>
            </div>
          </div>

          <div class="g-league-card">
            <img src="/logos/leagues/media.svg" alt="Медиалига" onerror="this.style.display='none'" />
            <div>
              <h3>Медиалига (Winline MFL, 2-й див., Кубок Лиги)</h3>
              <p><b>1–4:</b> 1/2 финала плей-офф MFL · <b>5–8:</b> квалификационные стыки плей-офф.</p>
            </div>
          </div>
        </div>
      </div>

      <div class="panel">
        <h2 style="margin-top:0">Схема Кубка России и Суперкубка</h2>
        <div class="g-cup-diagram">
          <div class="g-cup-col">
            <div class="g-cup-node">
              <img src="/logos/leagues/cup.svg" alt="Путь РПЛ" onerror="this.style.display='none'" />
              <div>
                <b>Путь РПЛ</b>
                <span>4 группы (A, B, C, D) → Плей-офф на вылет в 2 матча</span>
              </div>
            </div>
            <div class="g-cup-node">
              <img src="/logos/leagues/2lb.svg" alt="Путь регионов" onerror="this.style.display='none'" />
              <div>
                <b>Путь регионов</b>
                <span>Квалификация и одноматчевый плей-офф для клубов всех лиг + выбывших из Пути РПЛ</span>
              </div>
            </div>
          </div>

          <div class="g-cup-arrow" aria-hidden="true">→</div>

          <div class="g-cup-col">
            <div class="g-cup-node is-gold">
              <img src="/logos/leagues/cup-trophy.svg" alt="Суперфинал" onerror="this.style.display='none'" />
              <div>
                <b>🏆 Суперфинал Кубка России</b>
                <span>Победитель Пути РПЛ против победителя Пути регионов в главном финале</span>
              </div>
            </div>
            <div class="g-cup-node">
              <img src="/logos/leagues/supercup.svg" alt="Суперкубок" onerror="this.style.display='none'" />
              <div>
                <b>⚔️ Суперкубок России</b>
                <span>Чемпион РПЛ против обладателя Кубка перед стартом нового сезона</span>
              </div>
            </div>
          </div>
        </div>

        <div class="guide-card-actions" style="margin-top:14px">
          <a href="#/table/rpl" class="btn sm">🏆 Таблица РПЛ</a>
          <a href="#/table/cup" class="btn alt sm">🏅 Сетка Кубка России</a>
          <a href="#/tournaments" class="btn alt sm">🏕 Сборы и турниры</a>
          <button type="button" class="btn alt sm" data-guide-jump="faq">Частые вопросы и лайфхаки →</button>
        </div>
      </div>
    </div>
  `;
}

function renderSectionFaq(e: (s: any) => string, openIds: Set<string>, appVer: string): string {
  const vTag = 'v' + String(appVer || '1.0.1').replace(/^v/i, '');
  return `
    <div class="guide-section-stack">
      <div class="panel">
        <h2 style="margin-top:0">Глава 6 · Частые вопросы и полезные приёмы</h2>
        <p class="muted small" style="margin:0 0 12px">Нажмите на любой вопрос, чтобы раскрыть подробный ответ.</p>

        <div class="g-cache-tip-card">
          <div class="g-cache-tip-copy">
            <b>Лайфхак №1 · Если в Telegram залипла старая версия</b>
            <span>В правом нижнем углу экрана еле заметно указана версия (<code>${e(vTag)}</code>). Нажмите на неё <b>дважды подряд</b> (двойной тап) — кэш очистится сам и интерфейс обновится.</span>
          </div>
          <div class="g-cache-mock" aria-hidden="true">
            <div class="g-cache-mock-screen">Экран приложения</div>
            <div class="g-cache-mock-tag">${e(vTag)} 👆×2</div>
          </div>
        </div>

        <div class="guide-faq-list">
          ${FAQ_ITEMS.map((item) => {
            const isOpen = openIds.has(item.id);
            return `
              <div class="guide-faq-item ${isOpen ? 'is-open' : ''}">
                <button type="button" class="guide-faq-btn" data-faq-toggle="${e(item.id)}" aria-expanded="${isOpen ? 'true' : 'false'}">
                  <span>${e(item.q)}</span>
                  <span class="guide-faq-chevron" aria-hidden="true">${isOpen ? '−' : '+'}</span>
                </button>
                <div class="guide-faq-ans" style="${isOpen ? '' : 'display:none'}">
                  <p>${e(item.a)}</p>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>

      <div class="panel">
        <h2 style="margin-top:0">Куда перейти прямо сейчас</h2>
        <div class="guide-card-actions">
          <a href="#/" class="btn alt sm">🏠 Главная</a>
          <a href="#/fixtures/rpl" class="btn alt sm">📅 Расписание</a>
          <a href="#/predictions" class="btn alt sm">🎯 Прогноз на тур</a>
          <a href="#/leaders" class="btn alt sm">📊 Статистика</a>
          <a href="#/transfers" class="btn alt sm">🔄 Трансферы</a>
          <a href="#/tournaments" class="btn alt sm">🏕 Сборы и турниры</a>
          <a href="#/awards" class="btn alt sm">🏅 Симпатии</a>
          <a href="#/national" class="btn alt sm">🇷🇺 Сборная</a>
          <a href="#/stadiums" class="btn alt sm">🏟️ Стадионы</a>
          <a href="#/login" class="btn sm">🔑 Войти по коду клуба</a>
        </div>
      </div>
    </div>
  `;
}

const GUIDE_TABS: Array<{ key: GuideSectionKey; step: string; label: string }> = [
  { key: 'start', step: 'Шаг 1', label: '🚀 Старт и роли' },
  { key: 'deadlines', step: 'Шаг 2', label: '⏱️ Дедлайны и тактика' },
  { key: 'club', step: 'Шаг 3', label: '🏟️ Кабинет клуба' },
  { key: 'fan', step: 'Шаг 4', label: '🎯 Прогнозы и статистика' },
  { key: 'leagues', step: 'Шаг 5', label: '🏆 Лиги и Кубок' },
  { key: 'faq', step: 'Справка', label: '❓ Вопросы и советы' },
];

function renderGuidePage(app: HTMLElement, helpers: GuideHelpers, rawSection?: string) {
  const { e, S } = helpers;
  let activeSection: GuideSectionKey = normalizeSection(rawSection);
  let demoTMode: 'game' | 'real' = 'game';
  let pitchScenario: PitchScenario = 'valid';
  let selectedAwayBlock = 0;
  let bankTab: BankDemoTab = 'overview';
  let calcEur = 100000;
  let demoPick: CouponPickKey = 'p1';
  let demoStake = 5;
  let demoMarket: MarketGroupKey = 'main';
  let statsTab: StatsTabKey = 'analytics';

  const openFaq = new Set<string>(['get-code', 'coins-and-prizes']);
  const checks = safeReadChecks();
  const ctx = getUserContextSummary(helpers);
  const seasonName = String(S.st?.season || '2026/27');

  try {
    localStorage.setItem(GUIDE_SEEN_KEY, '1');
  } catch {}

  const paint = () => {
    const bodyHtml =
      activeSection === 'deadlines'
        ? renderSectionDeadlines(pitchScenario, selectedAwayBlock)
        : activeSection === 'club'
          ? renderSectionClub(helpers, bankTab, calcEur)
          : activeSection === 'fan'
            ? renderSectionFan(demoPick, demoStake, demoMarket, statsTab)
            : activeSection === 'leagues'
              ? renderSectionLeagues()
              : activeSection === 'faq'
                ? renderSectionFaq(e, openFaq, String(S.st?.version || '1.0.1'))
                : renderSectionStart(helpers, checks, demoTMode);

    app.innerHTML = `
      <div class="guide-page">
        <section class="g-hero-split">
          <div class="g-hero-copy">
            <div class="guide-hero-meta">
              <span>VRPL</span>
              <span aria-hidden="true">·</span>
              <span>Сезон ${e(seasonName)}</span>
              <span aria-hidden="true">·</span>
              <span>${e(ctx.roleText)}</span>
            </div>
            <h1>Наглядный гид по симулятору</h1>
            <p class="guide-hero-lead">${e(ctx.subText)}. Интерактивные симуляторы состава, VLF Банка, сметы выезда, купона прогнозов и обзор всех вкладок без скучных стен текста.</p>
            <div class="guide-hero-cta">
              ${S.me?.role === 'club'
                ? `<a href="#/club" class="btn guide-hero-btn-gold">⚽ Открыть «Мой клуб»</a>`
                : `<a href="#/predictions" class="btn guide-hero-btn-gold">🎯 Сделать прогноз на тур</a>`}
              ${S.me ? '' : `<a href="#/login" class="btn guide-hero-btn-ghost">🔑 Войти по коду клуба</a>`}
            </div>
          </div>
          <div class="g-hero-art">
            <img src="${IMG_HERO}" alt="Стадион VRPL" referrerpolicy="no-referrer" onerror="this.style.display='none'" />
          </div>
        </section>

        <div class="g-chapter-nav" role="tablist" aria-label="Главы инструкции">
          ${GUIDE_TABS.map((t) => `
            <button
              type="button"
              role="tab"
              aria-selected="${activeSection === t.key ? 'true' : 'false'}"
              class="g-chapter-btn ${activeSection === t.key ? 'on' : ''}"
              data-guide-tab="${t.key}"
            >
              <span class="g-chapter-step">${t.step}</span>
              <span class="g-chapter-name">${t.label}</span>
            </button>
          `).join('')}
        </div>

        <div id="guide_body">${bodyHtml}</div>
      </div>
    `;

    app.querySelectorAll('[data-guide-tab]').forEach((btn) => {
      (btn as HTMLButtonElement).onclick = () => {
        activeSection = normalizeSection((btn as HTMLElement).dataset.guideTab);
        const targetHash = `#/guide/${activeSection}`;
        if (location.hash !== targetHash && window.history?.replaceState) {
          try {
            window.history.replaceState(null, '', targetHash);
          } catch {}
        }
        paint();
      };
    });

    app.querySelectorAll('[data-guide-jump]').forEach((btn) => {
      (btn as HTMLButtonElement).onclick = () => {
        activeSection = normalizeSection((btn as HTMLElement).dataset.guideJump);
        const targetHash = `#/guide/${activeSection}`;
        if (location.hash !== targetHash && window.history?.replaceState) {
          try {
            window.history.replaceState(null, '', targetHash);
          } catch {}
        }
        paint();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      };
    });

    app.querySelectorAll('[data-demo-tmode]').forEach((btn) => {
      (btn as HTMLButtonElement).onclick = () => {
        demoTMode = (btn as HTMLElement).dataset.demoTmode === 'real' ? 'real' : 'game';
        paint();
      };
    });

    app.querySelectorAll('[data-demo-pitch]').forEach((btn) => {
      (btn as HTMLButtonElement).onclick = () => {
        const val = (btn as HTMLElement).dataset.demoPitch;
        pitchScenario = val === 'legion' || val === 'nogk' ? val : 'valid';
        paint();
      };
    });

    app.querySelectorAll('[data-demo-away]').forEach((btn) => {
      (btn as HTMLButtonElement).onclick = () => {
        const idx = Number((btn as HTMLElement).dataset.demoAway);
        selectedAwayBlock = Number.isInteger(idx) && idx >= 0 && idx < AWAY_BLOCKS.length ? idx : 0;
        paint();
      };
    });

    app.querySelectorAll('[data-demo-bank]').forEach((btn) => {
      (btn as HTMLButtonElement).onclick = () => {
        const val = (btn as HTMLElement).dataset.demoBank;
        bankTab = val === 'analytics' || val === 'goals' || val === 'limits' ? val : 'overview';
        paint();
      };
    });

    const calcInp = app.querySelector('#g_bank_calc_eur') as HTMLInputElement | null;
    if (calcInp) {
      calcInp.oninput = () => {
        const n = Number(calcInp.value);
        calcEur = Number.isFinite(n) && n >= 0 ? n : 0;
        const rubEl = app.querySelector('#g_bank_calc_rub');
        if (rubEl) rubEl.textContent = `${Math.round(calcEur * 105).toLocaleString('ru-RU')} ₽`;
      };
    }

    app.querySelectorAll('[data-demo-pick]').forEach((btn) => {
      (btn as HTMLButtonElement).onclick = () => {
        const val = (btn as HTMLElement).dataset.demoPick;
        demoPick = val === 'draw' || val === 'exact' ? val : 'p1';
        paint();
      };
    });

    app.querySelectorAll('[data-demo-stake]').forEach((btn) => {
      (btn as HTMLButtonElement).onclick = () => {
        const val = Number((btn as HTMLElement).dataset.demoStake);
        demoStake = [1, 3, 5, 10].includes(val) ? val : 5;
        paint();
      };
    });

    app.querySelectorAll('[data-demo-mkt]').forEach((btn) => {
      (btn as HTMLButtonElement).onclick = () => {
        const val = (btn as HTMLElement).dataset.demoMkt as MarketGroupKey;
        demoMarket = val in MARKET_GROUP_INFO ? val : 'main';
        paint();
      };
    });

    app.querySelectorAll('[data-demo-statstab]').forEach((btn) => {
      (btn as HTMLButtonElement).onclick = () => {
        const val = (btn as HTMLElement).dataset.demoStatstab as StatsTabKey;
        statsTab = val in STATS_TABS_INFO ? val : 'ind';
        paint();
      };
    });

    app.querySelectorAll('[data-guide-chk]').forEach((chk) => {
      (chk as HTMLInputElement).onchange = () => {
        const id = (chk as HTMLElement).dataset.guideChk || '';
        if (!id) return;
        checks[id] = (chk as HTMLInputElement).checked;
        safeWriteChecks(checks);
        const row = chk.closest('.guide-check-row');
        if (row) row.classList.toggle('is-done', checks[id]);
        const doneCnt = CHECKLIST_ITEMS.filter((it) => Boolean(checks[it.id])).length;
        const progEl = app.querySelector('#guide_chk_progress');
        if (progEl) progEl.textContent = `${doneCnt} / ${CHECKLIST_ITEMS.length}`;
        const barEl = app.querySelector('#guide_chk_bar') as HTMLElement | null;
        if (barEl) barEl.style.width = `${Math.round((doneCnt / CHECKLIST_ITEMS.length) * 100)}%`;
      };
    });

    app.querySelectorAll('[data-faq-toggle]').forEach((btn) => {
      (btn as HTMLButtonElement).onclick = () => {
        const id = (btn as HTMLElement).dataset.faqToggle || '';
        if (!id) return;
        if (openFaq.has(id)) openFaq.delete(id);
        else openFaq.add(id);
        const itemEl = btn.closest('.guide-faq-item');
        const ansEl = itemEl?.querySelector('.guide-faq-ans') as HTMLElement | null;
        const chevEl = btn.querySelector('.guide-faq-chevron');
        const nowOpen = openFaq.has(id);
        btn.setAttribute('aria-expanded', nowOpen ? 'true' : 'false');
        if (itemEl) itemEl.classList.toggle('is-open', nowOpen);
        if (ansEl) ansEl.style.display = nowOpen ? '' : 'none';
        if (chevEl) chevEl.textContent = nowOpen ? '−' : '+';
      };
    });
  };

  paint();
}

window.__RPL_GUIDE__ = {
  renderGuidePage,
  renderHomeWelcomeBanner,
};
