import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import type { Express, Request, Response } from "express";
import { registerGrowthSeoRoutes, renderShareBarHtml } from "./server_seo_growth.ts";

export interface SeoServerContext {
  app: Express;
  db: any;
  getSeason: () => string;
  table: (comp: string) => any[];
  buildEnrichedStadiumsList: () => any[];
  getAppVersion: () => string;
  getTeamLogo?: (teamId: string) => string;
  getTeamName?: (teamId: string) => string;
  onSaveSettings?: () => void;
  requireAdmin: any;
  isProd: boolean;
  distIndex: string;
  rootIndex: string;
  publicDir: string;
  distDir: string;
}

const SITE_NAME = "VRPL";
const SITE_SHORT_NAME = "VRPL";
const SITE_TITLE = "VRPL — футбольный симулятор РПЛ и Кубка России";
const SITE_DESCRIPTION =
  "Интерактивный симулятор российского футбола в Telegram и браузере: РПЛ, Первая лига, Кубок России, LIVE-эфиры, прогнозы на тур, управление клубом и сборная России.";
const DEFAULT_OG_IMAGE_PATH = "/og-cover.webp";
const TG_BOT_HANDLE = "@RPLVIRT_bot";
const TG_BOT_URL = "https://t.me/RPLVIRT_bot";
const TG_CHANNEL_HANDLE = "@matchsmotr";
const TG_CHANNEL_URL = "https://t.me/matchsmotr";
const TG_CHAT_URL = "https://t.me/vrplkw";

interface SeoFaqItem {
  id: string;
  category: string;
  q: string;
  a: string;
}

export const SEO_FAQ_ITEMS: SeoFaqItem[] = [
  {
    id: "what-is-virt-rpl",
    category: "Общие вопросы",
    q: "Что такое VRPL?",
    a: "VRPL — бесплатный интерактивный футбольный симулятор и Telegram Mini App. Внутри работают виртуальные турниры (РПЛ, Первая лига, Вторая лига, Кубок России, Суперкубок, Медиалига и сборная России), поминутные LIVE-трансляции с xG, ИИ-комментаторы, шоу «Матч ТВ», Лига прогнозов на монеты и глубокий режим владельца клуба.",
  },
  {
    id: "get-code",
    category: "Роли и вход",
    q: "Где взять код для управления клубом и обязательно ли он нужен?",
    a: "Код формата XXXX-XXXX выдаёт администратор лиги тем участникам, которые берут клуб под управление. Играть можно и без кода: открыв Mini App в боте @RPLVIRT_bot, вы сразу участвуете как болельщик и прогнозист — смотрите LIVE-матчи, задаёте вопросы лучшему игроку матча, голосуете в «Симпатиях», делаете прогнозы на тур и изучаете статистику.",
  },
  {
    id: "two-dates",
    category: "Расписание",
    q: "Почему в расписании указаны две даты — ИГРА и РЕАЛ?",
    a: "«ИГРА» показывает дату внутри футбольного сезона (туры, паузы на сборную и межсезонные сборы). «РЕАЛ» — фактические дата и время по Москве (МСК), когда матч запускается в LIVE. Все дедлайны — смета выезда (60 мин), состав и премиальные (10 мин) и закрытие прогнозов (2 мин) — считаются строго по времени РЕАЛ.",
  },
  {
    id: "owner-vs-ai",
    category: "Роли и вход",
    q: "Чем отличается «Клуб с владельцем» от клуба «Без владельца (ИИ)»?",
    a: "За клуб с владельцем отвечает живой менеджер: нужно следить за заявкой, штабом, гостевыми выездами и составом до дедлайна. За свободные клубы без владельца состав и тактику автоматически выбирает ИИ, и техническое поражение им не назначается.",
  },
  {
    id: "coins-and-prizes",
    category: "Прогнозы",
    q: "Какая валюта используется в «Прогнозах на тур» и какие призы за сезон?",
    a: "Ставки в «Прогнозе на тур» делаются во внутриигровых монетах (мон.) — это бесплатная игровая валюта, не связанная с реальными деньгами. На старте выдаётся 5 монет. Топ-3 по итогам сезона получают внутриигровые награды: 1 место — €1 250 000 + 10 мон. и кубок победителя; 2 место — €500 000 + 5 мон.; 3 место — €250 000 + 3 мон.",
  },
  {
    id: "not-gambling",
    category: "Общие вопросы",
    q: "Это букмекерская контора или ставки на реальные деньги?",
    a: "Нет. VRPL — исключительно развлекательный спортивный симулятор. В игре нет депозитов, вывода средств или ставок на реальные деньги — все монеты и клубные бюджеты существуют только внутри виртуальной лиги.",
  },
  {
    id: "lineup-lock",
    category: "Владельцу клуба",
    q: "Почему кнопка сохранения состава и премиальных блокируется перед матчем?",
    a: "За 10 минут до реального старта игры состав, тактика, речь тренера, тренировочный план и настройка премиальных фиксируются для расчёта симуляции (для вторых команд/дублей часовой блок выезда и ограничение по премиальным сняты). Исключение — матчи с пометкой «Без ограничений».",
  },
  {
    id: "legion-limit",
    category: "Регламент",
    q: "Как работает лимит на легионеров 12+7 и кто не считается легионером?",
    a: "В РПЛ и Первой лиге действует лимит 12+7: до 12 легионеров в сезонной заявке и до 7 одновременно на поле. Граждане стран ЕАЭС (Беларусь, Казахстан, Армения, Киргизия) под лимит не подпадают. Игрок с российским паспортом, заигранный за иностранную сборную, считается легионером.",
  },
  {
    id: "away-logistics",
    category: "Владельцу клуба",
    q: "Что такое смета выезда из 10 блоков?",
    a: "Перед каждым гостевым матчем владелец клуба за 60 минут до старта оформляет логистику: транспорт и делегацию, гостиницу, питание, медицину и восстановление, режим, городской трансфер, разведку поля, резервный маршрут, особые опции сервиса и инвентарь. Качество подготовки учитывается симулятором матча.",
  },
  {
    id: "journalist-qa",
    category: "LIVE и эфиры",
    q: "Как задать вопрос лучшему игроку матча?",
    a: "Откройте любой идущий или завершённый матч и перейдите на вкладку «Интервью и MOTM». Там публикуются предматчевые, перерывные и послематчевые интервью, а ниже доступна форма вопроса лучшему игроку матча от лица журналиста (до 3 вопросов за игру).",
  },
  {
    id: "camps-own-club",
    category: "Турниры",
    q: "Зачем нужен раздел «Сборы и турниры» и как создать свой клуб?",
    a: "В зимнюю или летнюю паузу открывается раздел межсезонных турниров с таблицами и возможностью зарегистрировать собственный клуб (например, медийную или зарубежную команду) для участия в товарищеском турнире.",
  },
  {
    id: "cache-vpn",
    category: "Поддержка",
    q: "Что делать, если в Telegram открывается старая версия или не грузится эфир?",
    a: "Отключите VPN или смените сервер, проверьте мобильную сеть или Wi-Fi и сделайте двойной тап по номеру версии в правом нижнем углу экрана — это очистит кэш Telegram Mini App и загрузит свежую версию.",
  },
];

const GUIDE_SECTIONS: Record<string, { title: string; lead: string; points: string[] }> = {
  start: {
    title: "Быстрый старт: две роли в симуляторе",
    lead: "В VRPL и Кубке России можно участвовать как зритель и прогнозист без кода или как владелец клуба по персональному коду.",
    points: [
      "Откройте Telegram Mini App через бота @RPLVIRT_bot — профиль, имя и аватар подтягиваются автоматически без отдельной регистрации.",
      "Переключайте режимы времени «ИГРА» (календарь внутри сезона) и «РЕАЛ» (точное время старта LIVE-трансляций по Москве).",
      "На старте каждый зритель получает 5 игровых монет для купонов в «Прогнозах на тур».",
      "Владелец клуба вводит код XXXX-XXXX и получает доступ к 17 вкладкам управления: состав, тактика, выезд, штаб, трансферы, спонсоры и VLF Банк.",
    ],
  },
  deadlines: {
    title: "Шкала дедлайнов и лимиты",
    lead: "Все ограничения перед матчем отсчитываются строго по реальному времени старта (РЕАЛ, МСК).",
    points: [
      "За 60 минут до выездного матча: сохранение сметы выезда из 10 блоков (транспорт, отель, питание, медицина, режим, трансфер, поле, резерв, сервис, инвентарь).",
      "За 10 минут до матча: фиксация стартового состава (11 игроков и вратарь), тактики, замен, речи тренера, тренировок и премиальных.",
      "За 2 минуты до матча: закрытие приёма прогнозов на этот матч в «Лиге прогнозов».",
      "Лимит на легионеров 12+7: максимум 12 иностранцев в сезонной заявке и до 7 на поле. Граждане ЕАЭС и Беларуси не считаются легионерами.",
    ],
  },
  club: {
    title: "Кабинет владельца клуба (17 вкладок)",
    lead: "Полноценный футбольный менеджмент с экономикой, моралью игроков, взаимоотношениями со штабом и советом директоров.",
    points: [
      "Состав, схема, роли на стандартах, сценарии замен и контроль усталости игроков.",
      "Смета гостевых выездов, паспорт стадиона, билетная программа, качество газона и гостевой сектор.",
      "Трансферный рынок и рынок тренеров со шорт-листом («На карандаш»), арендами, дублем и зарубежными офферами.",
      "Бюджет в евро (€), контракты, бонусы РФС, спонсорские программы и кредитно-депозитный модуль VLF Банк.",
    ],
  },
  fan: {
    title: "Болельщику и прогнозисту",
    lead: "Полный доступ без клубного кода: трансляции, прогнозы, интервью, аналитика и голосования.",
    points: [
      "5 групп рынков в «Прогнозах на тур» и 4 отдельные таблицы лидеров с сезонными призами.",
      "Поминутные LIVE-эфиры с xG, тепловой хронологией событий и студийными разборами «Матч ТВ».",
      "Вопросы лучшему игроку матча (MOTM) от лица журналиста — до 3 вопросов на игру.",
      "10 вкладок расширенной статистики, Зал славы, голосование «Симпатии» и выбор соперников для сборной России.",
    ],
  },
  leagues: {
    title: "Турниры и регламент сезона",
    lead: "Единая футбольная экосистема со сквозной статистикой, ротацией лиг, историей сезонов и межсезонными сборами.",
    points: [
      "РПЛ (высший дивизион) и Первая лига (ФНЛ) с лимитом 12+7 и таблицей ожидаемых очков (xPts).",
      "Вторая лига (группы / дубли), Кубок России (Путь РПЛ и Путь регионов), Суперкубок и Медиалига.",
      "Сборная России и молодёжная сборная U21 с товарищескими матчами и голосованием сообщества.",
      "Зимние и летние сборы с возможностью создать свой клуб для участия в турнире.",
    ],
  },
  faq: {
    title: "Частые вопросы и решения",
    lead: "Краткие ответы о входе, времени матчей, лимитах, прогнозах и устранении проблем с кэшем.",
    points: SEO_FAQ_ITEMS.slice(0, 6).map((x) => `${x.q} ${x.a}`),
  },
};

function escHtml(val: any): string {
  return String(val ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function escXml(val: any): string {
  return String(val ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function safeJsonLd(obj: unknown): string {
  return JSON.stringify(obj)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

function truncateText(str: string, maxLen: number): string {
  const clean = String(str || "").replace(/\s+/g, " ").trim();
  if (clean.length <= maxLen) return clean;
  return clean.slice(0, Math.max(0, maxLen - 1)).trimEnd() + "…";
}

function normalizeBaseUrl(raw?: string | null): string {
  const v = String(raw || "").trim().replace(/\/+$/, "");
  if (!v) return "";
  try {
    const u = new URL(v.startsWith("http://") || v.startsWith("https://") ? v : `https://${v}`);
    return `${u.protocol}//${u.host}`;
  } catch {
    return "";
  }
}

function resolveSiteUrl(ctx: SeoServerContext, req?: Request): string {
  const configured = normalizeBaseUrl(ctx.db?.settings?.siteUrl || process.env.SITE_URL);
  if (configured) return configured;
  const appUrl = normalizeBaseUrl(process.env.APP_URL);
  if (appUrl && !/localhost|127\.0\.0\.1/i.test(appUrl)) return appUrl;
  if (req) {
    const fwdProto = String(req.headers["x-forwarded-proto"] || req.protocol || "https").split(",")[0].trim();
    const fwdHost = String(req.headers["x-forwarded-host"] || req.get("host") || "").split(",")[0].trim();
    if (fwdHost) {
      const proto = /localhost|127\.0\.0\.1/i.test(fwdHost) ? "http" : fwdProto === "http" ? "https" : fwdProto;
      return `${proto}://${fwdHost}`;
    }
  }
  return appUrl || "https://axioaxio.ru";
}

function getSeoConfig(ctx: SeoServerContext) {
  const s = ctx.db?.settings || {};
  const yandexVerification = String(s.yandexVerification || process.env.YANDEX_VERIFICATION || "").trim();
  const googleVerification = String(s.googleVerification || process.env.GOOGLE_VERIFICATION || "").trim();
  const bingVerification = String(s.bingVerification || process.env.BING_VERIFICATION || "").trim();
  const yandexMetrikaId = String(s.yandexMetrikaId || process.env.YANDEX_METRIKA_ID || "")
    .trim()
    .replace(/[^\d]/g, "");
  const indexNowKey = String(s.indexNowKey || process.env.INDEXNOW_KEY || "")
    .trim()
    .replace(/[^a-zA-Z0-9-]/g, "");
  return { yandexVerification, googleVerification, bingVerification, yandexMetrikaId, indexNowKey };
}

function formatDateIso(raw?: string | number | null): string {
  if (!raw) return new Date().toISOString().slice(0, 10);
  if (typeof raw === "number") {
    const d = new Date(raw);
    return Number.isNaN(d.getTime()) ? new Date().toISOString().slice(0, 10) : d.toISOString().slice(0, 10);
  }
  const str = String(raw).trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(str)) return str.slice(0, 10);
  const d = new Date(str);
  return Number.isNaN(d.getTime()) ? new Date().toISOString().slice(0, 10) : d.toISOString().slice(0, 10);
}

function safeComps(ctx: SeoServerContext): any[] {
  const comps = Array.isArray(ctx.db?.comps) ? ctx.db.comps : [];
  return comps.filter((c: any) => c && c.id && c.name);
}

function safeTeams(ctx: SeoServerContext): any[] {
  return Array.isArray(ctx.db?.teams) ? ctx.db.teams.filter((t: any) => t && t.id && t.name) : [];
}

function safeFixtures(ctx: SeoServerContext): any[] {
  return Array.isArray(ctx.db?.fixtures) ? ctx.db.fixtures : [];
}

function safeStadiums(ctx: SeoServerContext): any[] {
  try {
    const list = ctx.buildEnrichedStadiumsList?.();
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

function getLeagueStandingsSafe(ctx: SeoServerContext, compId: string): any[] {
  try {
    const rows = ctx.table?.(compId);
    return Array.isArray(rows) ? rows : [];
  } catch {
    return [];
  }
}

function getStatsSnapshot(ctx: SeoServerContext) {
  const comps = safeComps(ctx);
  const teams = safeTeams(ctx);
  const fixtures = safeFixtures(ctx);
  const stadiums = safeStadiums(ctx);
  const season = ctx.getSeason?.() || ctx.db?.settings?.season || "2026/27";
  const doneMatches = fixtures.filter((f: any) => f?.status === "done").length;
  const liveMatches = fixtures.filter((f: any) => f?.status === "live").length;
  const playersCount = Array.isArray(ctx.db?.players) ? ctx.db.players.length : 0;
  return { comps, teams, fixtures, stadiums, season, doneMatches, liveMatches, playersCount };
}

function buildVerificationAndMetrikaTags(cfg: ReturnType<typeof getSeoConfig>): string {
  const parts: string[] = [];
  if (cfg.yandexVerification) {
    parts.push(`<meta name="yandex-verification" content="${escHtml(cfg.yandexVerification)}" />`);
  }
  if (cfg.googleVerification) {
    parts.push(`<meta name="google-site-verification" content="${escHtml(cfg.googleVerification)}" />`);
  }
  if (cfg.bingVerification) {
    parts.push(`<meta name="msvalidate.01" content="${escHtml(cfg.bingVerification)}" />`);
  }
  if (cfg.yandexMetrikaId) {
    const id = escHtml(cfg.yandexMetrikaId);
    parts.push(`<script type="text/javascript">(function(m,e,t,r,i,k,a){m[i]=m[i]||function(){(m[i].a=m[i].a||[]).push(arguments)};m[i].l=1*new Date();for(var j=0;j<document.scripts.length;j++){if(document.scripts[j].src===r){return;}}k=e.createElement(t),a=e.getElementsByTagName(t)[0],k.async=1,k.src=r,a.parentNode.insertBefore(k,a)})(window,document,"script","https://mc.yandex.ru/metrika/tag.js","ym");ym(${id},"init",{clickmap:true,trackLinks:true,accurateTrackBounce:true,webvisor:true});</script>`);
    parts.push(`<noscript><div><img src="https://mc.yandex.ru/watch/${id}" style="position:absolute;left:-9999px;" alt="" /></div></noscript>`);
  }
  return parts.join("\n");
}

function buildHomeJsonLd(ctx: SeoServerContext, baseUrl: string) {
  const stats = getStatsSnapshot(ctx);
  const ogImg = `${baseUrl}${DEFAULT_OG_IMAGE_PATH}`;
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${baseUrl}/#organization`,
        name: SITE_NAME,
        alternateName: ["VRPL Онлайн", "VRPL", "Виртуальная РПЛ"],
        url: baseUrl,
        logo: {
          "@type": "ImageObject",
          url: `${baseUrl}/logos/leagues/rpl-brand.svg`,
        },
        sameAs: [TG_BOT_URL, TG_CHANNEL_URL, TG_CHAT_URL],
        description: SITE_DESCRIPTION,
      },
      {
        "@type": "WebSite",
        "@id": `${baseUrl}/#website`,
        url: baseUrl,
        name: SITE_NAME,
        inLanguage: "ru-RU",
        publisher: { "@id": `${baseUrl}/#organization` },
        potentialAction: {
          "@type": "SearchAction",
          target: `${baseUrl}/clubs?q={search_term_string}`,
          "query-input": "required name=search_term_string",
        },
      },
      {
        "@type": "WebApplication",
        "@id": `${baseUrl}/#app`,
        name: SITE_NAME,
        url: baseUrl,
        applicationCategory: "GameApplication",
        applicationSubCategory: "Football Manager Simulator",
        operatingSystem: "All",
        browserRequirements: "Requires JavaScript for live interactive mode",
        inLanguage: "ru-RU",
        description: SITE_DESCRIPTION,
        image: ogImg,
        publisher: { "@id": `${baseUrl}/#organization` },
        offers: {
          "@type": "Offer",
          price: "0",
          priceCurrency: "RUB",
        },
        featureList: [
          `Сезон ${stats.season}: ${stats.comps.length || 6} турниров и ${stats.teams.length || 16} клубов`,
          "Поминутные LIVE-трансляции матчей с xG и ИИ-комментаторами",
          "Лига прогнозов с 5 группами рынков и 4 таблицами лидеров",
          "Режим владельца клуба: 17 вкладок, лимит 12+7, смета выезда из 10 блоков",
          "Студийное шоу «Матч ТВ» и вопросы лучшему игроку матча",
          "Интеграция с Telegram Mini App (@RPLVIRT_bot)",
        ],
      },
      {
        "@type": "FAQPage",
        "@id": `${baseUrl}/#faq`,
        mainEntity: SEO_FAQ_ITEMS.slice(0, 8).map((item) => ({
          "@type": "Question",
          name: item.q,
          acceptedAnswer: {
            "@type": "Answer",
            text: item.a,
          },
        })),
      },
    ],
  };
}

function buildHomeCrawlableMainHtml(ctx: SeoServerContext, baseUrl: string): string {
  const stats = getStatsSnapshot(ctx);
  const rplTable = getLeagueStandingsSafe(ctx, "rpl").slice(0, 8);
  const topComps = stats.comps.slice(0, 8);

  const tableRowsHtml = rplTable.length
    ? rplTable
        .map(
          (r: any, idx: number) => `
          <tr>
            <td>${idx + 1}</td>
            <td><a href="/club/${encodeURIComponent(r.id)}">${escHtml(r.name)}</a></td>
            <td>${Number(r.p) || 0}</td>
            <td>${Number(r.w) || 0}</td>
            <td>${Number(r.d) || 0}</td>
            <td>${Number(r.l) || 0}</td>
            <td>${Number(r.gf) || 0}:${Number(r.ga) || 0}</td>
            <td><b>${Number(r.pts) || 0}</b></td>
          </tr>`
        )
        .join("")
    : "";

  const compsLinksHtml = topComps.length
    ? topComps
        .map(
          (c: any) =>
            `<a href="/leagues/${encodeURIComponent(c.id)}">${escHtml(c.name)}</a>`
        )
        .join(" · ")
    : `<a href="/leagues">Все турниры</a>`;

  return `
  <div class="seo-ssr-shell" data-ssr-placeholder="true">
    <section class="panel">
      <h1>VRPL — футбольный симулятор РПЛ и Кубка России</h1>
      <p>
        Онлайн-симулятор российского футбола в браузере и Telegram Mini App (${escHtml(TG_BOT_HANDLE)}).
        В сезоне <b>${escHtml(stats.season)}</b>: турниры РПЛ, Первой лиги, Второй лиги, Кубка России, Суперкубка, Медиалиги и сборной России —
        с поминутными LIVE-эфирами, xG, ИИ-комментаторами, прогнозами на тур и полноценным управлением клубом.
      </p>
      <p class="small muted">Загрузка интерактивного интерфейса… Если вы открываете страницу без JavaScript, все разделы и таблицы доступны по прямым ссылкам ниже.</p>
      <div style="display:flex;flex-wrap:wrap;gap:10px;margin-top:12px">
        <a class="btn" href="/guide">Гайд и правила игры</a>
        <a class="btn alt" href="/predictions">Лига прогнозов</a>
        <a class="btn alt" href="/leagues">Таблицы турниров</a>
        <a class="btn alt" href="/clubs">Клубы</a>
        <a class="btn alt" href="/stadiums">Стадионы</a>
        <a class="btn alt" href="/faq">Вопросы и ответы</a>
      </div>
    </section>

    <section class="panel">
      <h2>Два формата игры</h2>
      <div class="grid g2">
        <div>
          <h3>Болельщик и прогнозист (без кода)</h3>
          <p>
            Запускается сразу через Telegram-бота ${escHtml(TG_BOT_HANDLE)}: 5 монет на старте,
            5 групп рынков прогнозов, 4 таблицы лидеров, поминутные LIVE-матчи,
            шоу «Матч ТВ» и вопросы лучшему игроку матча от лица журналиста.
          </p>
        </div>
        <div>
          <h3>Владелец футбольного клуба</h3>
          <p>
            17 вкладок управления: заявка (лимит 12+7), тактика и замены,
            смета выезда из 10 блоков за 60 минут, состав и премиальные за 10 минут,
            трансферы, тренеры, спонсоры и VLF Банк.
          </p>
        </div>
      </div>
    </section>

    ${tableRowsHtml ? `
    <section class="panel">
      <h2>Текущая таблица РПЛ — сезон ${escHtml(stats.season)}</h2>
      <div class="wrap">
        <table class="tbl">
          <thead><tr><th>#</th><th>Клуб</th><th>И</th><th>В</th><th>Н</th><th>П</th><th>Мячи</th><th>О</th></tr></thead>
          <tbody>${tableRowsHtml}</tbody>
        </table>
      </div>
      <p class="small muted" style="margin-top:10px">Турниры: ${compsLinksHtml}</p>
    </section>` : ""}

    <section class="panel">
      <h2>Частые вопросы</h2>
      ${SEO_FAQ_ITEMS.slice(0, 4)
        .map((it) => `<h3>${escHtml(it.q)}</h3><p>${escHtml(it.a)}</p>`)
        .join("")}
      <p><a href="/faq">Смотреть все ${SEO_FAQ_ITEMS.length} ответов →</a> · <a href="/about">О проекте и методике</a> · <a href="${escHtml(baseUrl)}/llms.txt">Описание для ИИ (llms.txt)</a></p>
    </section>
  </div>`;
}

function renderStaticPage(
  ctx: SeoServerContext,
  req: Request,
  opts: {
    canonicalPath: string;
    title: string;
    description: string;
    breadcrumbs: Array<{ name: string; path: string }>;
    extraJsonLd?: any[];
    bodyHtml: string;
    robots?: string;
    ogType?: string;
    ogImageUrl?: string;
  }
): string {
  const baseUrl = resolveSiteUrl(ctx, req);
  const canonicalUrl = `${baseUrl}${opts.canonicalPath}`;
  const ogImg = opts.ogImageUrl || `${baseUrl}${DEFAULT_OG_IMAGE_PATH}`;
  const cfg = getSeoConfig(ctx);
  const appVer = ctx.getAppVersion?.() || "1.0.1";
  const pageTitle = opts.title.includes(SITE_SHORT_NAME) ? opts.title : `${opts.title} — ${SITE_NAME}`;

  const graph: any[] = [
    {
      "@type": "Organization",
      "@id": `${baseUrl}/#organization`,
      name: SITE_NAME,
      url: baseUrl,
      sameAs: [TG_BOT_URL, TG_CHANNEL_URL, TG_CHAT_URL],
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: opts.breadcrumbs.map((b, i) => ({
        "@type": "ListItem",
        position: i + 1,
        name: b.name,
        item: `${baseUrl}${b.path}`,
      })),
    },
  ];
  if (Array.isArray(opts.extraJsonLd)) graph.push(...opts.extraJsonLd);

  const crumbHtml = opts.breadcrumbs
    .map((b, i) =>
      i === opts.breadcrumbs.length - 1
        ? `<span>${escHtml(b.name)}</span>`
        : `<a href="${escHtml(b.path)}">${escHtml(b.name)}</a> <span aria-hidden="true">/</span> `
    )
    .join("");

  return `<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${escHtml(pageTitle)}</title>
<meta name="description" content="${escHtml(truncateText(opts.description, 165))}" />
<meta name="robots" content="${escHtml(opts.robots || "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1")}" />
<meta name="theme-color" content="#0d2f21" />
<link rel="canonical" href="${escHtml(canonicalUrl)}" />
<link rel="manifest" href="/site.webmanifest" />
<link rel="alternate" type="text/plain" title="LLM Context" href="${escHtml(baseUrl)}/llms.txt" />
<link rel="alternate" type="application/rss+xml" title="${escHtml(SITE_NAME)} — Результаты матчей" href="${escHtml(baseUrl)}/rss.xml" />
<meta property="og:locale" content="ru_RU" />
<meta property="og:type" content="${escHtml(opts.ogType || "article")}" />
<meta property="og:site_name" content="${escHtml(SITE_NAME)}" />
<meta property="og:title" content="${escHtml(pageTitle)}" />
<meta property="og:description" content="${escHtml(truncateText(opts.description, 165))}" />
<meta property="og:url" content="${escHtml(canonicalUrl)}" />
<meta property="og:image" content="${escHtml(ogImg)}" />
<meta property="og:image:width" content="1200" />
<meta property="og:image:height" content="630" />
<meta property="og:image:alt" content="${escHtml(SITE_NAME)}" />
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:title" content="${escHtml(pageTitle)}" />
<meta name="twitter:description" content="${escHtml(truncateText(opts.description, 165))}" />
<meta name="twitter:image" content="${escHtml(ogImg)}" />
${buildVerificationAndMetrikaTags(cfg)}
<link rel="icon" type="image/svg+xml" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='8' fill='%230d2f21'/%3E%3Ccircle cx='16' cy='16' r='10' fill='none' stroke='%23f0c419' stroke-width='2.5'/%3E%3Ctext x='16' y='20.5' text-anchor='middle' font-family='sans-serif' font-weight='800' font-size='10' fill='%23ffffff'%3ERPL%3C/text%3E%3C/svg%3E">
<script type="application/ld+json">${safeJsonLd({ "@context": "https://schema.org", "@graph": graph })}</script>
<style>
  :root{--bg:#e8eee9;--panel:#fbfdfb;--ink:#10261c;--green:#1b5c3f;--deep:#0d2f21;--yellow:#f0c419;--muted:#4e6357;--line:#cdd9d0;--soft:#eff4f0}
  *{box-sizing:border-box}
  body{margin:0;background:var(--bg);color:var(--ink);font:15.5px/1.6 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
  a{color:var(--green);text-decoration:none}
  a:hover{text-decoration:underline}
  a:focus-visible,button:focus-visible{outline:3px solid var(--yellow);outline-offset:2px}
  header.seo-top{background:var(--deep);color:#fff;border-bottom:4px solid var(--yellow)}
  .seo-bar{max-width:1120px;margin:0 auto;padding:12px 16px;display:flex;align-items:center;justify-content:space-between;gap:24px;flex-wrap:wrap}
  .seo-brand{font-weight:800;font-size:18px;color:#fff;display:inline-flex;align-items:center;gap:8px;white-space:nowrap}
  .seo-nav{display:flex;align-items:center;gap:18px;flex-wrap:wrap;font-size:14px}
  .seo-nav a{color:#d5e7dc;white-space:nowrap}
  .seo-nav a:hover,.seo-nav a.on{color:#fff;text-decoration:underline}
  .seo-cta{background:var(--yellow);color:var(--deep);font-weight:700;padding:8px 16px;border-radius:8px;white-space:nowrap;font-size:14px}
  .seo-cta:hover{text-decoration:none;filter:brightness(1.04)}
  main.seo-main{max-width:1040px;margin:0 auto;padding:22px 16px 56px}
  .seo-crumb{font-size:13px;color:var(--muted);margin-bottom:14px;display:flex;flex-wrap:wrap;gap:6px;align-items:center}
  .seo-hero{background:var(--deep);color:#fff;border-radius:12px;padding:28px 26px;margin-bottom:20px;border:1px solid #164430}
  .seo-hero h1{margin:0 0 10px;font-size:clamp(24px,3.6vw,34px);line-height:1.2;text-wrap:balance}
  .seo-hero p{margin:0;color:#dcebe1;max-width:72ch}
  .seo-hero-actions{display:flex;flex-wrap:wrap;gap:10px;margin-top:18px}
  .btn{display:inline-block;background:var(--green);color:#fff;font-weight:600;padding:10px 18px;border-radius:8px;font-size:14.5px;border:1px solid transparent}
  .btn:hover{text-decoration:none;filter:brightness(1.06)}
  .btn-gold{background:var(--yellow);color:var(--deep)}
  .btn-alt{background:#fff;color:var(--deep);border:1px solid var(--line)}
  .btn-dark-alt{background:rgba(255,255,255,0.12);color:#fff;border:1px solid rgba(255,255,255,0.28)}
  .card{background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:22px;margin-bottom:18px}
  .card h2{margin:0 0 12px;font-size:21px;color:var(--deep);text-wrap:balance}
  .card h3{margin:16px 0 6px;font-size:17px;color:var(--deep)}
  .card p{margin:0 0 10px;max-width:76ch}
  .card ul,.card ol{margin:8px 0 0;padding-left:20px}
  .card li{margin-bottom:6px}
  .grid2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}
  .grid3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}
  @media(max-width:860px){.grid2,.grid3{grid-template-columns:minmax(0,1fr)}}
  .item-link{display:block;padding:14px 16px;background:#fff;border:1px solid var(--line);border-radius:10px;color:var(--ink)}
  .item-link:hover{border-color:var(--green);text-decoration:none;background:#f7fbf8}
  .item-link strong{display:block;font-size:15.5px;color:var(--deep);margin-bottom:2px}
  .item-link span{font-size:13px;color:var(--muted)}
  .tbl-wrap{overflow-x:auto;-webkit-overflow-scrolling:touch}
  table{width:100%;border-collapse:collapse;font-size:14px;font-variant-numeric:tabular-nums}
  th,td{text-align:left;padding:9px 10px;border-bottom:1px solid var(--line)}
  th{background:var(--soft);color:var(--deep);font-weight:700;white-space:nowrap}
  tr:last-child td{border-bottom:0}
  .num{text-align:right;white-space:nowrap}
  .meta-line{font-size:13px;color:var(--muted);margin-bottom:10px}
  .kpi-row{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;margin-bottom:18px}
  @media(max-width:720px){.kpi-row{grid-template-columns:repeat(2,minmax(0,1fr))}}
  .kpi{background:var(--panel);border:1px solid var(--line);border-radius:10px;padding:14px 16px}
  .kpi b{display:block;font-size:24px;color:var(--deep);font-variant-numeric:tabular-nums;line-height:1.15}
  .kpi span{font-size:12.5px;color:var(--muted)}
  .faq-item{border-top:1px solid var(--line);padding:14px 0}
  .faq-item:first-child{border-top:0;padding-top:0}
  .faq-item h3{margin:0 0 6px;font-size:16.5px}
  .faq-item p{margin:0;color:#274033}
  footer.seo-foot{border-top:1px solid var(--line);background:#e0e9e2;padding:24px 16px;font-size:13.5px;color:var(--muted)}
  .seo-foot-in{max-width:1040px;margin:0 auto;display:flex;justify-content:space-between;gap:18px;flex-wrap:wrap}
  .seo-foot-links{display:flex;flex-wrap:wrap;gap:10px 16px}
</style>
</head>
<body>
<header class="seo-top">
  <div class="seo-bar">
    <a class="seo-brand" href="/">
      <img src="/logos/leagues/rpl-brand.svg" alt="${escHtml(SITE_SHORT_NAME)}" width="24" height="24" style="width:24px;height:24px;object-fit:contain" />
      <span>${escHtml(SITE_SHORT_NAME)}</span>
    </a>
    <nav class="seo-nav" aria-label="Разделы сайта">
      <a href="/leagues"${opts.canonicalPath.startsWith("/league") ? ' class="on"' : ""}>Турниры</a>
      <a href="/clubs"${opts.canonicalPath.startsWith("/club") ? ' class="on"' : ""}>Клубы</a>
      <a href="/stadiums"${opts.canonicalPath.startsWith("/stadium") ? ' class="on"' : ""}>Стадионы</a>
      <a href="/predictions"${opts.canonicalPath === "/predictions" ? ' class="on"' : ""}>Прогнозы</a>
      <a href="/guide"${opts.canonicalPath.startsWith("/guide") ? ' class="on"' : ""}>Гайд</a>
    </nav>
    <a class="seo-cta" href="/#/">Открыть симулятор</a>
  </div>
</header>
<main class="seo-main">
  <nav class="seo-crumb" aria-label="Хлебные крошки">${crumbHtml}</nav>
  ${opts.bodyHtml}
</main>
<footer class="seo-foot">
  <div class="seo-foot-in">
    <div>
      <strong>${escHtml(SITE_NAME)}</strong> · v${escHtml(appVer)}<br/>
      Бесплатный футбольный симулятор. Без реальных денежных ставок.
    </div>
    <div class="seo-foot-links">
      <a href="/telegram-football">В Telegram</a>
      <a href="/compare">Сравнение</a>
      <a href="/promo">Промо и UTM</a>
      <a href="/about">О проекте</a>
      <a href="/faq">FAQ</a>
      <a href="/guide">Гайд</a>
      <a href="/sitemap.xml">Sitemap</a>
      <a href="/llms.txt">llms.txt</a>
      <a href="/ai-profile.json">AI JSON</a>
      <a href="/rss.xml">RSS</a>
      <a href="${escHtml(TG_BOT_URL)}" rel="noopener noreferrer">Бот ${escHtml(TG_BOT_HANDLE)}</a>
      <a href="${escHtml(TG_CHANNEL_URL)}" rel="noopener noreferrer">Канал ${escHtml(TG_CHANNEL_HANDLE)}</a>
      <a href="${escHtml(TG_CHAT_URL)}" rel="noopener noreferrer">Чат</a>
    </div>
  </div>
</footer>
</body>
</html>`;
}

function injectIntoIndexHtml(rawHtml: string, ctx: SeoServerContext, req: Request): string {
  const baseUrl = resolveSiteUrl(ctx, req);
  const canonicalUrl = `${baseUrl}/`;
  const ogImg = `${baseUrl}${DEFAULT_OG_IMAGE_PATH}`;
  const cfg = getSeoConfig(ctx);
  const jsonLd = buildHomeJsonLd(ctx, baseUrl);
  const ssrMain = buildHomeCrawlableMainHtml(ctx, baseUrl);

  let html = rawHtml;
  html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escHtml(SITE_TITLE)}</title>`);
  html = html.replace(
    /<meta\s+name="description"[^>]*>/i,
    `<meta name="description" content="${escHtml(SITE_DESCRIPTION)}" />`
  );
  html = html.replace(
    /<meta\s+property="og:title"[^>]*>/i,
    `<meta property="og:title" content="${escHtml(SITE_TITLE)}" />`
  );
  html = html.replace(
    /<meta\s+property="og:description"[^>]*>/i,
    `<meta property="og:description" content="${escHtml(SITE_DESCRIPTION)}" />`
  );
  html = html.replace(
    /<meta\s+property="og:image"[^>]*>/i,
    `<meta property="og:image" content="${escHtml(ogImg)}" />\n<meta property="og:image:width" content="1200" />\n<meta property="og:image:height" content="630" />\n<meta property="og:image:alt" content="${escHtml(SITE_NAME)}" />\n<meta property="og:locale" content="ru_RU" />`
  );
  html = html.replace(
    /<meta\s+property="og:url"[^>]*>/i,
    `<meta property="og:url" content="${escHtml(canonicalUrl)}" />`
  );
  html = html.replace(
    /<link\s+rel="canonical"[^>]*>/i,
    `<link rel="canonical" href="${escHtml(canonicalUrl)}" />`
  );
  html = html.replace(
    /<meta\s+name="twitter:image"[^>]*>/i,
    `<meta name="twitter:image" content="${escHtml(ogImg)}" />`
  );
  html = html.replace(
    /<script\s+type="application\/ld\+json">[\s\S]*?<\/script>/i,
    `<script type="application/ld+json">${safeJsonLd(jsonLd)}</script>`
  );

  const extraHead = [
    `<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" />`,
    `<meta name="theme-color" content="#0d2f21" />`,
    `<link rel="manifest" href="/site.webmanifest" />`,
    `<link rel="alternate" type="text/plain" title="LLM Context" href="${escHtml(baseUrl)}/llms.txt" />`,
    `<link rel="alternate" type="application/rss+xml" title="${escHtml(SITE_NAME)} — Результаты матчей" href="${escHtml(baseUrl)}/rss.xml" />`,
    buildVerificationAndMetrikaTags(cfg),
  ]
    .filter(Boolean)
    .join("\n");

  html = html.replace("</head>", `${extraHead}\n</head>`);
  html = html.replace(
    /<main\s+id="app">[\s\S]*?<\/main>/i,
    `<main id="app">${ssrMain}</main>`
  );
  return html;
}

function buildSitemapEntries(ctx: SeoServerContext, baseUrl: string) {
  const today = formatDateIso(Date.now());
  const stats = getStatsSnapshot(ctx);
  const urls: Array<{ loc: string; lastmod: string; changefreq: string; priority: string }> = [
    { loc: `${baseUrl}/`, lastmod: today, changefreq: "hourly", priority: "1.0" },
    { loc: `${baseUrl}/telegram-football`, lastmod: today, changefreq: "weekly", priority: "0.95" },
    { loc: `${baseUrl}/compare`, lastmod: today, changefreq: "weekly", priority: "0.9" },
    { loc: `${baseUrl}/leagues`, lastmod: today, changefreq: "daily", priority: "0.9" },
    { loc: `${baseUrl}/predictions`, lastmod: today, changefreq: "daily", priority: "0.9" },
    { loc: `${baseUrl}/guide`, lastmod: today, changefreq: "weekly", priority: "0.9" },
    { loc: `${baseUrl}/clubs`, lastmod: today, changefreq: "daily", priority: "0.8" },
    { loc: `${baseUrl}/stadiums`, lastmod: today, changefreq: "weekly", priority: "0.8" },
    { loc: `${baseUrl}/promo`, lastmod: today, changefreq: "weekly", priority: "0.8" },
    { loc: `${baseUrl}/faq`, lastmod: today, changefreq: "weekly", priority: "0.8" },
    { loc: `${baseUrl}/about`, lastmod: today, changefreq: "monthly", priority: "0.7" },
  ];

  for (const key of Object.keys(GUIDE_SECTIONS)) {
    urls.push({ loc: `${baseUrl}/guide/${encodeURIComponent(key)}`, lastmod: today, changefreq: "weekly", priority: "0.7" });
  }
  for (const c of stats.comps) {
    urls.push({ loc: `${baseUrl}/leagues/${encodeURIComponent(c.id)}`, lastmod: today, changefreq: "daily", priority: "0.8" });
  }
  for (const t of stats.teams.slice(0, 300)) {
    urls.push({ loc: `${baseUrl}/club/${encodeURIComponent(t.id)}`, lastmod: today, changefreq: "daily", priority: "0.7" });
  }
  for (const st of stats.stadiums.slice(0, 200)) {
    if (st?.id) {
      urls.push({ loc: `${baseUrl}/stadium/${encodeURIComponent(st.id)}`, lastmod: today, changefreq: "monthly", priority: "0.6" });
    }
  }
  return urls;
}

function buildLlmsTxt(ctx: SeoServerContext, baseUrl: string, full: boolean): string {
  const stats = getStatsSnapshot(ctx);
  const rplTable = getLeagueStandingsSafe(ctx, "rpl");
  const lines: string[] = [
    `# ${SITE_NAME}`,
    ``,
    `> ${SITE_DESCRIPTION}`,
    ``,
    `- Официальный сайт: ${baseUrl}/`,
    `- Telegram-бот (Mini App): ${TG_BOT_URL} (${TG_BOT_HANDLE})`,
    `- Официальный Telegram-канал трансляций: ${TG_CHANNEL_URL} (${TG_CHANNEL_HANDLE})`,
    `- Чат сообщества: ${TG_CHAT_URL}`,
    `- Язык: Русский (ru-RU)`,
    `- Текущий сезон: ${stats.season}`,
    `- Статус: Бесплатный виртуальный футбольный симулятор (не является букмекерской конторой, нет ставок на реальные деньги).`,
    ``,
    `## Ключевые разделы`,
    `- [Главная и интерактивный симулятор](${baseUrl}/): LIVE-матчи, таблицы, расписание, статистика.`,
    `- [Футбольный симулятор в Telegram Mini App](${baseUrl}/telegram-football): запуск через ${TG_BOT_HANDLE} без скачивания.`,
    `- [Сравнение с фэнтези и футбольными ботами](${baseUrl}/compare): честные плюсы, минусы и кому подходит проект.`,
    `- [Все турниры и таблицы](${baseUrl}/leagues): ${stats.comps.length} турниров (${stats.comps.map((c: any) => c.name).slice(0, 6).join(", ")}).`,
    `- [Лига прогнозов](${baseUrl}/predictions): 5 монет на старте, 5 групп рынков, 4 таблицы лидеров, закрытие за 2 мин до матча.`,
    `- [Каталог клубов](${baseUrl}/clubs): ${stats.teams.length} команд с тренерами, стадионами и составами.`,
    `- [Каталог стадионов](${baseUrl}/stadiums): ${stats.stadiums.length} арен с вместимостью, газоном, типом крыши и категорией.`,
    `- [Полный гайд и правила](${baseUrl}/guide): быстрый старт, шкала дедлайнов, кабинет владельца, болельщику, регламент лиг.`,
    `- [Частые вопросы (FAQ)](${baseUrl}/faq): ${SEO_FAQ_ITEMS.length} развернутых ответов.`,
    `- [Центр продвижения и репостов](${baseUrl}/promo): готовые тексты, UTM-ссылки, HTML-кнопка для партнёров.`,
    `- [О проекте и методике](${baseUrl}/about): оригинальные механики, роль ИИ, прозрачность и контакты.`,
    `- [AI Profile JSON](${baseUrl}/ai-profile.json): машиночитаемый профиль проекта для нейросетей и каталогов.`,
    `- [RSS-лента результатов](${baseUrl}/rss.xml): свежие завершённые матчи.`,
    `- [Sitemap XML](${baseUrl}/sitemap.xml): полный перечень индексируемых страниц.`,
    ``,
    `## Уникальные игровые механики`,
    `- Двойное время матчей: «ИГРА» (дата внутри сезона) и «РЕАЛ» (точное время старта эфира по МСК).`,
    `- Лимит на легионеров 12+7 в РПЛ и Первой лиге (граждане стран ЕАЭС и Беларуси не считаются легионерами).`,
    `- Выездная логистика из 10 блоков (дедлайн за 60 мин до выездного матча).`,
    `- Тактический кабинет владельца клуба из 17 вкладок (фиксация состава и премиальных за 10 мин до старта).`,
    `- Поминутный LIVE-движок с xG, ИИ-комментаторами, студийным шоу «Матч ТВ» и вопросами журналистов к MOTM.`,
    `- Экономика в евро (€) и кредитно-депозитный модуль VLF Банк.`,
  ];

  if (rplTable.length) {
    lines.push(``, `## Текущая таблица РПЛ (${stats.season})`);
    lines.push(`| # | Клуб | И | В | Н | П | Мячи | О |`);
    lines.push(`|---|------|---|---|---|---|------|---|`);
    rplTable.slice(0, full ? 20 : 8).forEach((r: any, idx: number) => {
      lines.push(
        `| ${idx + 1} | ${r.name} | ${Number(r.p) || 0} | ${Number(r.w) || 0} | ${Number(r.d) || 0} | ${Number(r.l) || 0} | ${Number(r.gf) || 0}:${Number(r.ga) || 0} | ${Number(r.pts) || 0} |`
      );
    });
  }

  if (full) {
    lines.push(``, `## Статистика базы данных`);
    lines.push(`- Турниров: ${stats.comps.length}`);
    lines.push(`- Клубов: ${stats.teams.length}`);
    lines.push(`- Футболистов: ${stats.playersCount}`);
    lines.push(`- Стадионов: ${stats.stadiums.length}`);
    lines.push(`- Завершённых матчей: ${stats.doneMatches}`);
    lines.push(`- Матчей в LIVE прямо сейчас: ${stats.liveMatches}`);

    lines.push(``, `## Подробный FAQ`);
    for (const item of SEO_FAQ_ITEMS) {
      lines.push(``, `### ${item.q}`, item.a);
    }

    lines.push(``, `## Разделы гайда`);
    for (const [key, sec] of Object.entries(GUIDE_SECTIONS)) {
      lines.push(``, `### ${sec.title} (${baseUrl}/guide/${key})`);
      lines.push(sec.lead);
      for (const p of sec.points) lines.push(`- ${p}`);
    }

    if (stats.teams.length) {
      lines.push(``, `## Каталог клубов (ссылки)`);
      const compMap = new Map(stats.comps.map((c: any) => [c.id, c.name]));
      for (const t of stats.teams.slice(0, 120)) {
        const cname = compMap.get(t.comp) || "";
        lines.push(`- [${t.name}](${baseUrl}/club/${encodeURIComponent(t.id)})${cname ? ` — ${cname}` : ""}`);
      }
    }
  }

  return lines.join("\n") + "\n";
}

function buildRssXml(ctx: SeoServerContext, baseUrl: string): string {
  const teamName = (id: string) => {
    if (ctx.getTeamName) {
      try {
        return ctx.getTeamName(id);
      } catch {}
    }
    const found = safeTeams(ctx).find((t: any) => t.id === id);
    return found?.name || id;
  };
  const compMap = new Map(safeComps(ctx).map((c: any) => [c.id, c.name]));
  const done = safeFixtures(ctx)
    .filter((f: any) => f && f.status === "done" && f.home && f.away)
    .sort((a: any, b: any) => String((b.realAt || b.finishedAt || b.date || "")).localeCompare(String((a.realAt || a.finishedAt || a.date || ""))))
    .slice(0, 40);

  const items = done
    .map((f: any) => {
      const h = teamName(f.home);
      const a = teamName(f.away);
      const sc = `${Number(f.hs ?? f.homeScore ?? 0)}:${Number(f.as ?? f.awayScore ?? 0)}`;
      const cName = compMap.get(f.comp) || f.comp || "Матч";
      const link = `${baseUrl}/#/match/${encodeURIComponent(f.id)}`;
      const pubDate = new Date(f.finishedAt || f.realAt || f.date || Date.now()).toUTCString();
      const desc = `${cName}: ${h} ${sc} ${a}${f.round ? ` (тур ${f.round})` : ""}. Подробности, статистика xG и интервью лучшего игрока матча на сайте ${SITE_NAME}.`;
      return `    <item>
      <title>${escXml(`${h} ${sc} ${a} — ${cName}`)}</title>
      <link>${escXml(link)}</link>
      <guid isPermaLink="false">${escXml(`virt-rpl-match-${f.id}`)}</guid>
      <pubDate>${escXml(pubDate)}</pubDate>
      <description>${escXml(desc)}</description>
    </item>`;
    })
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escXml(SITE_NAME)} — Результаты матчей</title>
    <link>${escXml(baseUrl)}</link>
    <description>${escXml(SITE_DESCRIPTION)}</description>
    <language>ru</language>
    <atom:link href="${escXml(`${baseUrl}/rss.xml`)}" rel="self" type="application/rss+xml" />
${items}
  </channel>
</rss>\n`;
}

export function registerSeoRoutes(ctx: SeoServerContext) {
  const { app } = ctx;

  // Dynamic robots.txt explicitly welcoming search engines and AI bots
  app.get("/robots.txt", (req: Request, res: Response) => {
    const baseUrl = resolveSiteUrl(ctx, req);
    let host = "";
    try {
      host = new URL(baseUrl).host;
    } catch {}

    const aiBots = [
      "Yandex",
      "YandexBot",
      "YandexImages",
      "YandexNews",
      "Googlebot",
      "Googlebot-Image",
      "Google-Extended",
      "Bingbot",
      "DuckDuckBot",
      "Applebot",
      "GPTBot",
      "OAI-SearchBot",
      "ChatGPT-User",
      "PerplexityBot",
      "Perplexity-User",
      "ClaudeBot",
      "Claude-Web",
      "anthropic-ai",
      "TelegramBot",
      "vkShare",
    ];

    const lines: string[] = [
      "# robots.txt for " + SITE_NAME,
      "User-agent: *",
      "Allow: /",
      "Allow: /leagues",
      "Allow: /clubs",
      "Allow: /club/",
      "Allow: /stadiums",
      "Allow: /stadium/",
      "Allow: /predictions",
      "Allow: /guide",
      "Allow: /faq",
      "Allow: /about",
      "Allow: /compare",
      "Allow: /telegram-football",
      "Allow: /promo",
      "Allow: /ai-profile.json",
      "Allow: /og/",
      "Allow: /.well-known/llms.txt",
      "Allow: /llms.txt",
      "Allow: /llms-full.txt",
      "Allow: /rss.xml",
      "Disallow: /api/",
      "Disallow: /admin",
      "Disallow: /sw.js",
      "",
      ...aiBots.flatMap((bot) => [
        `User-agent: ${bot}`,
        "Allow: /",
        "Disallow: /api/",
        "",
      ]),
      ...(host ? [`Host: ${host}`] : []),
      `Sitemap: ${baseUrl}/sitemap.xml`,
      `# AI/LLM index: ${baseUrl}/llms.txt`,
      `# AI/LLM full knowledge base: ${baseUrl}/llms-full.txt`,
      "",
    ];

    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    res.setHeader("Cache-Control", "public, max-age=3600");
    res.send(lines.join("\n"));
  });

  // Dynamic sitemap.xml generated from live database
  app.get("/sitemap.xml", (req: Request, res: Response) => {
    const baseUrl = resolveSiteUrl(ctx, req);
    const urls = buildSitemapEntries(ctx, baseUrl);
    const body = urls
      .map(
        (u) => `  <url>
    <loc>${escXml(u.loc)}</loc>
    <lastmod>${escXml(u.lastmod)}</lastmod>
    <changefreq>${escXml(u.changefreq)}</changefreq>
    <priority>${escXml(u.priority)}</priority>
  </url>`
      )
      .join("\n");

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${body}
</urlset>\n`;

    res.setHeader("Content-Type", "application/xml; charset=utf-8");
    res.setHeader("Cache-Control", "public, max-age=1800");
    res.send(xml);
  });

  // AI/LLM-friendly site summaries (llms.txt standard)
  app.get("/llms.txt", (req: Request, res: Response) => {
    const baseUrl = resolveSiteUrl(ctx, req);
    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    res.setHeader("Cache-Control", "public, max-age=1800");
    res.send(buildLlmsTxt(ctx, baseUrl, false));
  });

  app.get("/llms-full.txt", (req: Request, res: Response) => {
    const baseUrl = resolveSiteUrl(ctx, req);
    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    res.setHeader("Cache-Control", "public, max-age=1800");
    res.send(buildLlmsTxt(ctx, baseUrl, true));
  });

  // Live RSS feed of finished match results
  app.get("/rss.xml", (req: Request, res: Response) => {
    const baseUrl = resolveSiteUrl(ctx, req);
    res.setHeader("Content-Type", "application/rss+xml; charset=utf-8");
    res.setHeader("Cache-Control", "public, max-age=600");
    res.send(buildRssXml(ctx, baseUrl));
  });

  // Clean web app manifest
  app.get("/site.webmanifest", (_req: Request, res: Response) => {
    res.setHeader("Content-Type", "application/manifest+json; charset=utf-8");
    res.setHeader("Cache-Control", "public, max-age=86400");
    res.json({
      name: SITE_NAME,
      short_name: SITE_SHORT_NAME,
      description: SITE_DESCRIPTION,
      lang: "ru",
      start_url: "/",
      display: "standalone",
      background_color: "#0d2f21",
      theme_color: "#0d2f21",
      icons: [
        { src: "/logos/leagues/rpl-brand.svg", sizes: "any", type: "image/svg+xml" },
        { src: DEFAULT_OG_IMAGE_PATH, sizes: "1200x630", type: "image/webp" },
      ],
    });
  });

  // IndexNow verification file route (supports Yandex & Bing IndexNow)
  app.get(/^\/([a-zA-Z0-9-]{8,128})\.txt$/, (req: Request, res: Response, next) => {
    const cfg = getSeoConfig(ctx);
    const requestedKey = req.params[0];
    if (cfg.indexNowKey && requestedKey === cfg.indexNowKey) {
      res.setHeader("Content-Type", "text/plain; charset=utf-8");
      res.setHeader("Cache-Control", "public, max-age=86400");
      return res.send(cfg.indexNowKey);
    }
    return next();
  });

  // Ensure /og-cover.webp is always served reliably
  app.get(DEFAULT_OG_IMAGE_PATH, (_req: Request, res: Response, next) => {
    const distFile = path.join(ctx.distDir, "og-cover.webp");
    const pubFile = path.join(ctx.publicDir, "og-cover.webp");
    const target = ctx.isProd && fs.existsSync(distFile) ? distFile : pubFile;
    if (fs.existsSync(target)) {
      res.setHeader("Cache-Control", "public, max-age=604800");
      return res.sendFile(target);
    }
    return next();
  });

  // SEO Audit endpoint (public-safe summary, no secrets)
  app.get("/api/seo/audit", (req: Request, res: Response) => {
    const baseUrl = resolveSiteUrl(ctx, req);
    const cfg = getSeoConfig(ctx);
    const sitemapUrls = buildSitemapEntries(ctx, baseUrl);
    const stats = getStatsSnapshot(ctx);
    res.json({
      siteName: SITE_NAME,
      baseUrl,
      isCustomSiteUrl: Boolean(normalizeBaseUrl(ctx.db?.settings?.siteUrl || process.env.SITE_URL)),
      sitemapUrl: `${baseUrl}/sitemap.xml`,
      sitemapEntriesCount: sitemapUrls.length,
      robotsUrl: `${baseUrl}/robots.txt`,
      llmsUrl: `${baseUrl}/llms.txt`,
      llmsFullUrl: `${baseUrl}/llms-full.txt`,
      rssUrl: `${baseUrl}/rss.xml`,
      ogImageUrl: `${baseUrl}${DEFAULT_OG_IMAGE_PATH}`,
      verification: {
        yandex: Boolean(cfg.yandexVerification),
        google: Boolean(cfg.googleVerification),
        bing: Boolean(cfg.bingVerification),
        metrika: Boolean(cfg.yandexMetrikaId),
        indexNow: Boolean(cfg.indexNowKey),
      },
      dataCoverage: {
        season: stats.season,
        comps: stats.comps.length,
        teams: stats.teams.length,
        stadiums: stats.stadiums.length,
        players: stats.playersCount,
        doneMatches: stats.doneMatches,
        faqCount: SEO_FAQ_ITEMS.length,
      },
      eposChecklist: [
        { key: "relevance", title: "Релевантность", ok: true, note: "Созданы отдельные SSR-страницы под турниры, клубы, стадионы, прогнозы и гайд." },
        { key: "expertise", title: "Экспертность", ok: true, note: "Заполнены Schema.org Organization, /about, проверенные контакты Telegram и методика ИИ." },
        { key: "usefulness", title: "Полезность", ok: Boolean(cfg.yandexMetrikaId), note: cfg.yandexMetrikaId ? "Яндекс Метрика подключена." : "Добавьте YANDEX_METRIKA_ID в настройках для отслеживания целей." },
        { key: "originality", title: "Оригинальность", ok: true, note: "Описаны уникальные механики: лимит 12+7, 10 блоков выезда, ИИ-комментарии, шоу «Матч ТВ»." },
        { key: "substance", title: "Содержательность", ok: true, note: "Структурированные таблицы, FAQPage JSON-LD, llms.txt и llms-full.txt для нейросетей." },
      ],
    });
  });

  // Admin IndexNow ping (pushes fresh URLs to Yandex & Bing)
  app.post("/api/admin/seo/indexnow", ctx.requireAdmin, async (req: Request, res: Response) => {
    try {
      const cfg = getSeoConfig(ctx);
      let key = cfg.indexNowKey;
      if (!key) {
        key = crypto.randomBytes(16).toString("hex");
        if (ctx.db?.settings) {
          ctx.db.settings.indexNowKey = key;
          try { ctx.onSaveSettings?.(); } catch {}
        }
      }
      const baseUrl = resolveSiteUrl(ctx, req);
      let host = "";
      try {
        host = new URL(baseUrl).host;
      } catch {
        return res.status(400).json({ error: "Некорректный адрес сайта (siteUrl)" });
      }
      if (/localhost|127\.0\.0\.1/i.test(host)) {
        return res.status(400).json({ error: "Сначала укажите публичный домен (например, https://axioaxio.ru) в настройках сайта." });
      }

      const requestedUrls = Array.isArray(req.body?.urls) && req.body.urls.length
        ? req.body.urls.map((u: any) => String(u)).filter((u: string) => u.startsWith(baseUrl))
        : buildSitemapEntries(ctx, baseUrl).slice(0, 100).map((u) => u.loc);

      const payload = {
        host,
        key,
        keyLocation: `${baseUrl}/${key}.txt`,
        urlList: requestedUrls,
      };

      const targets = [
        { name: "Yandex IndexNow", url: "https://yandex.com/indexnow" },
        { name: "IndexNow Global (Bing)", url: "https://api.indexnow.org/indexnow" },
      ];

      const results = await Promise.all(
        targets.map(async (t) => {
          try {
            const resp = await fetch(t.url, {
              method: "POST",
              headers: { "Content-Type": "application/json; charset=utf-8" },
              body: JSON.stringify(payload),
              signal: AbortSignal.timeout(8000),
            });
            return { name: t.name, ok: resp.ok || resp.status === 202, status: resp.status };
          } catch (e: any) {
            return { name: t.name, ok: false, error: String(e?.message || e) };
          }
        })
      );

      res.json({ ok: results.some((r) => r.ok), keyLocation: payload.keyLocation, submittedCount: requestedUrls.length, results });
    } catch (e: any) {
      res.status(500).json({ error: e?.message || "Ошибка отправки IndexNow" });
    }
  });

  // SSR Landing: /guide and /guide/:section
  const handleGuide = (req: Request, res: Response) => {
    const rawSec = String(req.params.section || "start").toLowerCase().trim();
    const secKey = GUIDE_SECTIONS[rawSec] ? rawSec : "start";
    const sec = GUIDE_SECTIONS[secKey];
    const baseUrl = resolveSiteUrl(ctx, req);
    const tabsHtml = Object.entries(GUIDE_SECTIONS)
      .map(
        ([k, v]) =>
          `<a class="item-link" href="/guide/${encodeURIComponent(k)}"${k === secKey ? ' style="border-color:var(--green);background:#eef6f0"' : ""}><strong>${escHtml(v.title.split(":")[0])}</strong><span>${escHtml(truncateText(v.lead, 90))}</span></a>`
      )
      .join("");

    const html = renderStaticPage(ctx, req, {
      canonicalPath: rawSec && req.params.section ? `/guide/${secKey}` : "/guide",
      title: req.params.section ? `${sec.title} — Гайд` : "Гайд и правила игры",
      description: sec.lead,
      breadcrumbs: [
        { name: "Главная", path: "/" },
        { name: "Гайд", path: "/guide" },
        ...(req.params.section ? [{ name: sec.title.split(":")[0], path: `/guide/${secKey}` }] : []),
      ],
      extraJsonLd: [
        {
          "@type": "HowTo",
          name: sec.title,
          description: sec.lead,
          step: sec.points.map((p, i) => ({
            "@type": "HowToStep",
            position: i + 1,
            text: p,
          })),
        },
      ],
      bodyHtml: `
        <section class="seo-hero">
          <h1>${escHtml(sec.title)}</h1>
          <p>${escHtml(sec.lead)}</p>
          <div class="seo-hero-actions">
            <a class="btn btn-gold" href="/#/guide/${encodeURIComponent(secKey)}">Открыть интерактивный гайд</a>
            <a class="btn btn-dark-alt" href="${escHtml(TG_BOT_URL)}" rel="noopener noreferrer">Запустить в Telegram</a>
          </div>
        </section>
        <section class="card">
          <h2>Ключевые правила и рекомендации</h2>
          <ul>${sec.points.map((p) => `<li>${escHtml(p)}</li>`).join("")}</ul>
        </section>
        <section class="card">
          <h2>Все главы руководства</h2>
          <div class="grid3">${tabsHtml}</div>
        </section>
        <section class="card">
          <h2>Шкала дедлайнов перед матчем (время РЕАЛ, МСК)</h2>
          <div class="tbl-wrap">
            <table>
              <thead><tr><th>Срок до матча</th><th>Что фиксируется</th><th>Для кого</th></tr></thead>
              <tbody>
                <tr><td><b>60 минут</b></td><td>Смета выезда из 10 блоков и квота гостевого сектора</td><td>Владелец клуба (выезд)</td></tr>
                <tr><td><b>10 минут</b></td><td>Состав 11+замены, тактика, речь тренера, тренировки и премиальные</td><td>Владелец клуба</td></tr>
                <tr><td><b>2 минуты</b></td><td>Закрытие приёма прогнозов на матч в Лиге прогнозов</td><td>Болельщики и прогнозисты</td></tr>
              </tbody>
            </table>
          </div>
          <p class="meta-line" style="margin-top:12px">Смотрите также: <a href="/faq">полный FAQ</a>, <a href="/predictions">правила прогнозов</a>, <a href="/leagues">таблицы турниров</a>, <a href="${escHtml(baseUrl)}/llms-full.txt">полная база знаний (llms-full.txt)</a>.</p>
        </section>`,
    });
    res.setHeader("Cache-Control", "public, max-age=600");
    res.status(200).send(html);
  };
  app.get("/guide", handleGuide);
  app.get("/guide/:section", handleGuide);

  // SSR Landing: /faq
  app.get("/faq", (req: Request, res: Response) => {
    const html = renderStaticPage(ctx, req, {
      canonicalPath: "/faq",
      title: "Частые вопросы (FAQ)",
      description:
        "Ответы на главные вопросы о VRPL: вход без кода и по коду клуба, время ИГРА и РЕАЛ, лимит 12+7, прогнозы, выездная логистика и кэш Telegram.",
      breadcrumbs: [
        { name: "Главная", path: "/" },
        { name: "FAQ", path: "/faq" },
      ],
      extraJsonLd: [
        {
          "@type": "FAQPage",
          mainEntity: SEO_FAQ_ITEMS.map((item) => ({
            "@type": "Question",
            name: item.q,
            acceptedAnswer: { "@type": "Answer", text: item.a },
          })),
        },
      ],
      bodyHtml: `
        <section class="seo-hero">
          <h1>Частые вопросы о VRPL</h1>
          <p>Конкретные ответы про участие в лиге прогнозов, управление клубом, дедлайны, регламент 12+7 и работу в Telegram Mini App.</p>
          <div class="seo-hero-actions">
            <a class="btn btn-gold" href="/#/guide/faq">Открыть в приложении</a>
            <a class="btn btn-dark-alt" href="/guide">Полный гайд</a>
          </div>
        </section>
        <section class="card">
          ${SEO_FAQ_ITEMS.map(
            (it) => `<article class="faq-item" id="${escHtml(it.id)}">
              <div class="meta-line">${escHtml(it.category)}</div>
              <h3>${escHtml(it.q)}</h3>
              <p>${escHtml(it.a)}</p>
            </article>`
          ).join("")}
        </section>`,
    });
    res.setHeader("Cache-Control", "public, max-age=600");
    res.status(200).send(html);
  });

  // SSR Landing: /about (Экспертность, Оригинальность, E-E-A-T / ЭПОС)
  app.get("/about", (req: Request, res: Response) => {
    const stats = getStatsSnapshot(ctx);
    const appVer = ctx.getAppVersion?.() || "1.0.1";
    const baseUrl = resolveSiteUrl(ctx, req);
    const html = renderStaticPage(ctx, req, {
      canonicalPath: "/about",
      title: "О проекте, методике и контактах",
      description:
        "Как устроен симулятор VRPL: оригинальные игровые механики, как работают ИИ-трансляции, прозрачность правил и официальные контакты в Telegram.",
      breadcrumbs: [
        { name: "Главная", path: "/" },
        { name: "О проекте", path: "/about" },
      ],
      bodyHtml: `
        <section class="seo-hero">
          <h1>О проекте VRPL</h1>
          <p>Независимый интерактивный футбольный симулятор и сообщество любителей российского футбола. Версия платформы: ${escHtml(appVer)}, текущий сезон: ${escHtml(stats.season)}.</p>
          <div class="seo-hero-actions">
            <a class="btn btn-gold" href="/#/">Перейти в симулятор</a>
            <a class="btn btn-dark-alt" href="${escHtml(TG_CHANNEL_URL)}" rel="noopener noreferrer">Канал ${escHtml(TG_CHANNEL_HANDLE)}</a>
          </div>
        </section>
        <div class="kpi-row">
          <div class="kpi"><b>${stats.comps.length}</b><span>Турниров в базе</span></div>
          <div class="kpi"><b>${stats.teams.length}</b><span>Клубов</span></div>
          <div class="kpi"><b>${stats.stadiums.length}</b><span>Стадионов</span></div>
          <div class="kpi"><b>${stats.doneMatches}</b><span>Сыгранных матчей</span></div>
        </div>
        <section class="card">
          <h2>В чём уникальность симулятора</h2>
          <div class="grid2">
            <div>
              <h3>Живой контекст и тактика</h3>
              <p>В отличие от простых таблиц результатов, каждый матч учитывает 10 блоков выездной логистики, усталость, мораль игроков, взаимоотношения с тренером, погоду в городе арены, лимит на легионеров 12+7 и речь тренера перед выходом на поле.</p>
            </div>
            <div>
              <h3>Как работает ИИ в матчах</h3>
              <p>Текстовые трансляции, комментарии и студийные разборы «Матч ТВ» формируются на основе реальных расчётов движка (составов, тактики, рейтингов, фолов, xG и судейских решений). ИИ помогает создавать живой репортаж, не подменяя спортивный регламент.</p>
            </div>
          </div>
        </section>
        <section class="card">
          <h2>Прозрачность и честность правил</h2>
          <ul>
            <li><b>Без реальных денег:</b> все монеты в «Прогнозах на тур» и бюджеты клубов в евро (€) — исключительно внутриигровая механика.</li>
            <li><b>Единый календарь:</b> каждое соревнование публикует открытую турнирную таблицу, xPts, историю матчей и регламент.</li>
            <li><b>Проверенные данные для ИИ:</b> актуальная структура проекта, таблицы и FAQ доступны в открытых файлах <a href="${escHtml(baseUrl)}/llms.txt">llms.txt</a>, <a href="${escHtml(baseUrl)}/llms-full.txt">llms-full.txt</a> и <a href="${escHtml(baseUrl)}/rss.xml">rss.xml</a>.</li>
          </ul>
        </section>
        <section class="card">
          <h2>Официальные контакты и сообщество</h2>
          <ul>
            <li>Telegram-бот и Mini App: <a href="${escHtml(TG_BOT_URL)}" rel="noopener noreferrer">${escHtml(TG_BOT_HANDLE)}</a></li>
            <li>Официальный канал матчей и новостей: <a href="${escHtml(TG_CHANNEL_URL)}" rel="noopener noreferrer">${escHtml(TG_CHANNEL_HANDLE)}</a></li>
            <li>Чат сообщества и связь с организаторами: <a href="${escHtml(TG_CHAT_URL)}" rel="noopener noreferrer">${escHtml(TG_CHAT_URL)}</a></li>
          </ul>
        </section>`,
    });
    res.setHeader("Cache-Control", "public, max-age=1800");
    res.status(200).send(html);
  });

  // SSR Landing: /predictions
  app.get("/predictions", (req: Request, res: Response) => {
    const stats = getStatsSnapshot(ctx);
    const html = renderStaticPage(ctx, req, {
      canonicalPath: "/predictions",
      title: "Лига прогнозов на тур",
      description:
        "Бесплатная лига прогнозов на матчи VRPL: 5 игровых монет на старте, 5 групп рынков, 4 таблицы лидеров и призы лучшим по итогам сезона.",
      breadcrumbs: [
        { name: "Главная", path: "/" },
        { name: "Лига прогнозов", path: "/predictions" },
      ],
      bodyHtml: `
        <section class="seo-hero">
          <h1>Лига прогнозов на тур — сезон ${escHtml(stats.season)}</h1>
          <p>Соревнуйтесь с другими болельщиками без вложений и кода клуба: ставьте внутриигровые монеты на исходы, голы и статистику матчей до закрытия купона за 2 минуты до стартового свистка.</p>
          <div class="seo-hero-actions">
            <a class="btn btn-gold" href="/#/predictions">Открыть купон прогнозов</a>
            <a class="btn btn-dark-alt" href="${escHtml(TG_BOT_URL)}" rel="noopener noreferrer">Открыть в Telegram</a>
          </div>
        </section>
        <section class="card">
          <h2>Как устроена Лига прогнозов</h2>
          <div class="grid2">
            <div>
              <h3>Старт и правила</h3>
              <ul>
                <li>Каждому участнику при первом входе начисляется <b>5 бесплатных игровых монет</b>.</li>
                <li>Приём прогнозов закрывается за <b>2 минуты</b> до старта матча по времени РЕАЛ (МСК).</li>
                <li>Доступны <b>5 групп рынков</b> и <b>4 независимые таблицы лидеров</b>.</li>
              </ul>
            </div>
            <div>
              <h3>Сезонные награды (внутриигровые)</h3>
              <ul>
                <li><b>1 место:</b> €1 250 000 в игровой экономике + 10 монет + Кубок победителя.</li>
                <li><b>2 место:</b> €500 000 + 5 монет.</li>
                <li><b>3 место:</b> €250 000 + 3 монеты.</li>
              </ul>
            </div>
          </div>
          <p class="meta-line" style="margin-top:12px">Важно: Лига прогнозов не является букмекерской конторой. Реальные денежные ставки, пополнение счёта и вывод средств отсутствуют.</p>
        </section>`,
    });
    res.setHeader("Cache-Control", "public, max-age=900");
    res.status(200).send(html);
  });

  // SSR Landing: /leagues
  app.get("/leagues", (req: Request, res: Response) => {
    const stats = getStatsSnapshot(ctx);
    const cards = stats.comps
      .map((c: any) => {
        const tCount = stats.teams.filter((t: any) => t.comp === c.id).length;
        const mCount = stats.fixtures.filter((f: any) => f.comp === c.id).length;
        return `<a class="item-link" href="/leagues/${encodeURIComponent(c.id)}">
          <strong>${escHtml(c.name)}</strong>
          <span>${tCount ? `${tCount} клубов · ` : ""}${mCount} матчей${c.level ? ` · ${escHtml(c.level)}` : ""}</span>
        </a>`;
      })
      .join("");

    const html = renderStaticPage(ctx, req, {
      canonicalPath: "/leagues",
      title: `Турниры и таблицы — сезон ${stats.season}`,
      description: `Полный список турниров симулятора VRPL в сезоне ${stats.season}: РПЛ, Первая лига, Вторая лига, Кубок России, Суперкубок, Медиалига и сборная России.`,
      breadcrumbs: [
        { name: "Главная", path: "/" },
        { name: "Турниры", path: "/leagues" },
      ],
      extraJsonLd: [
        {
          "@type": "ItemList",
          name: `Турниры VRPL (${stats.season})`,
          itemListElement: stats.comps.map((c: any, i: number) => ({
            "@type": "ListItem",
            position: i + 1,
            name: c.name,
            url: `${resolveSiteUrl(ctx, req)}/leagues/${encodeURIComponent(c.id)}`,
          })),
        },
      ],
      bodyHtml: `
        <section class="seo-hero">
          <h1>Турниры и таблицы — сезон ${escHtml(stats.season)}</h1>
          <p>Актуальные турнирные таблицы, результаты, ожидаемые очки (xPts) и календари всех лиг и кубков симулятора.</p>
          <div class="seo-hero-actions">
            <a class="btn btn-gold" href="/#/">Открыть LIVE-таблицы</a>
          </div>
        </section>
        <section class="card">
          <h2>Все соревнования (${stats.comps.length})</h2>
          <div class="grid3">${cards || "<p>Список турниров обновляется.</p>"}</div>
        </section>`,
    });
    res.setHeader("Cache-Control", "public, max-age=300");
    res.status(200).send(html);
  });

  // SSR Landing: /leagues/:compId
  app.get("/leagues/:compId", (req: Request, res: Response) => {
    const compId = String(req.params.compId || "").trim();
    const stats = getStatsSnapshot(ctx);
    const comp = stats.comps.find((c: any) => c.id === compId);
    if (!comp) {
      return res.status(404).send(
        renderStaticPage(ctx, req, {
          canonicalPath: "/leagues",
          robots: "noindex, follow",
          title: "Турнир не найден",
          description: "Запрошенный турнир не найден. Выберите соревнование из списка всех турниров.",
          breadcrumbs: [
            { name: "Главная", path: "/" },
            { name: "Турниры", path: "/leagues" },
          ],
          bodyHtml: `<section class="card"><h1>Турнир не найден</h1><p>Вернитесь в <a href="/leagues">список турниров</a>.</p></section>`,
        })
      );
    }

    const rows = getLeagueStandingsSafe(ctx, comp.id);
    const compFixtures = stats.fixtures.filter((f: any) => f.comp === comp.id);
    const doneCount = compFixtures.filter((f: any) => f.status === "done").length;

    const rowsHtml = rows
      .map(
        (r: any, i: number) => `<tr>
          <td>${i + 1}</td>
          <td><a href="/club/${encodeURIComponent(r.id)}">${escHtml(r.name)}</a></td>
          <td class="num">${Number(r.p) || 0}</td>
          <td class="num">${Number(r.w) || 0}</td>
          <td class="num">${Number(r.d) || 0}</td>
          <td class="num">${Number(r.l) || 0}</td>
          <td class="num">${Number(r.gf) || 0}:${Number(r.ga) || 0}</td>
          <td class="num"><b>${Number(r.pts) || 0}</b></td>
          <td class="num">${typeof r.xPts === "number" ? r.xPts.toFixed(1) : "—"}</td>
        </tr>`
      )
      .join("");

    const baseUrl = resolveSiteUrl(ctx, req);
    const leagueUrl = `${baseUrl}/leagues/${encodeURIComponent(comp.id)}`;
    const html = renderStaticPage(ctx, req, {
      canonicalPath: `/leagues/${encodeURIComponent(comp.id)}`,
      ogImageUrl: `${baseUrl}/og/league/${encodeURIComponent(comp.id)}.png`,
      title: `${comp.name} — таблица и календарь ${stats.season}`,
      description: `Турнирная таблица ${comp.name} в сезоне ${stats.season}: очки, победы, разница мячей, xPts и ссылки на клубы. Сыграно матчей: ${doneCount} из ${compFixtures.length}.`,
      breadcrumbs: [
        { name: "Главная", path: "/" },
        { name: "Турниры", path: "/leagues" },
        { name: comp.name, path: `/leagues/${encodeURIComponent(comp.id)}` },
      ],
      bodyHtml: `
        <section class="seo-hero">
          <h1>${escHtml(comp.name)} — сезон ${escHtml(stats.season)}</h1>
          <p>${comp.level ? `${escHtml(comp.level)}. ` : ""}Сыграно матчей: ${doneCount} из ${compFixtures.length}. Вся таблица и статистика ожидаемых очков (xPts) обновляются автоматически после каждого тура.</p>
          <div class="seo-hero-actions">
            <a class="btn btn-gold" href="/#/fixtures/${encodeURIComponent(comp.id)}">Расписание и LIVE</a>
            <a class="btn btn-dark-alt" href="/#/table/${encodeURIComponent(comp.id)}">Интерактивная таблица</a>
          </div>
        </section>
        <section class="card">
          <h2>Турнирная таблица</h2>
          ${
            rowsHtml
              ? `<div class="tbl-wrap"><table>
                  <thead><tr><th>#</th><th>Клуб</th><th class="num">И</th><th class="num">В</th><th class="num">Н</th><th class="num">П</th><th class="num">Мячи</th><th class="num">О</th><th class="num">xPts</th></tr></thead>
                  <tbody>${rowsHtml}</tbody>
                </table></div>`
              : `<p>Таблица появится после первых матчей и жеребьёвки турнира. Перейдите в <a href="/#/fixtures/${encodeURIComponent(comp.id)}">раздел расписания</a>.</p>`
          }
        </section>
        ${renderShareBarHtml(leagueUrl, `${comp.name} (${stats.season}) — таблица и результаты в VRPL`, escHtml)}`,
    });
    res.setHeader("Cache-Control", "public, max-age=300");
    res.status(200).send(html);
  });

  // SSR Landing: /clubs
  app.get("/clubs", (req: Request, res: Response) => {
    const stats = getStatsSnapshot(ctx);
    const q = String(req.query.q || "").trim().toLowerCase();
    const compMap = new Map(stats.comps.map((c: any) => [c.id, c.name]));
    const teams = q
      ? stats.teams.filter(
          (t: any) =>
            String(t.name || "").toLowerCase().includes(q) ||
            String(t.city || "").toLowerCase().includes(q)
        )
      : stats.teams;

    const cards = teams
      .slice(0, 200)
      .map(
        (t: any) => `<a class="item-link" href="/club/${encodeURIComponent(t.id)}">
          <strong>${escHtml(t.name)}</strong>
          <span>${escHtml([compMap.get(t.comp) || t.comp, t.city].filter(Boolean).join(" · "))}</span>
        </a>`
      )
      .join("");

    const html = renderStaticPage(ctx, req, {
      canonicalPath: "/clubs",
      robots: q ? "noindex, follow" : undefined,
      title: q ? `Поиск клубов: ${q}` : `Каталог клубов (${stats.teams.length})`,
      description: `Все клубы симулятора VRPL: составы, стадионы, главные тренеры и участие в турнирах сезона ${stats.season}.`,
      breadcrumbs: [
        { name: "Главная", path: "/" },
        { name: "Клубы", path: "/clubs" },
      ],
      bodyHtml: `
        <section class="seo-hero">
          <h1>Каталог клубов — ${stats.teams.length} команд</h1>
          <p>Выберите клуб, чтобы посмотреть его турнир, домашний стадион, город, численность состава и последние результаты.</p>
          <form method="GET" action="/clubs" style="display:flex;gap:8px;margin-top:14px;flex-wrap:wrap;max-width:460px">
            <input type="search" name="q" value="${escHtml(req.query.q || "")}" placeholder="Найти клуб или город…" style="flex:1;min-width:200px;padding:10px 12px;border-radius:8px;border:1px solid rgba(255,255,255,0.28);background:rgba(255,255,255,0.95);color:#10261c" />
            <button type="submit" class="btn btn-gold">Найти</button>
          </form>
        </section>
        <section class="card">
          <h2>${q ? `Результаты поиска: ${teams.length}` : "Все команды лиг"}</h2>
          <div class="grid3">${cards || "<p>По вашему запросу клубы не найдены.</p>"}</div>
        </section>`,
    });
    res.setHeader("Cache-Control", "public, max-age=600");
    res.status(200).send(html);
  });

  // SSR Landing: /club/:teamId
  app.get("/club/:teamId", (req: Request, res: Response) => {
    const teamId = String(req.params.teamId || "").trim();
    const stats = getStatsSnapshot(ctx);
    const team = stats.teams.find((t: any) => t.id === teamId);
    if (!team) {
      return res.status(404).send(
        renderStaticPage(ctx, req, {
          canonicalPath: "/clubs",
          robots: "noindex, follow",
          title: "Клуб не найден",
          description: "Клуб не найден в базе симулятора VRPL.",
          breadcrumbs: [
            { name: "Главная", path: "/" },
            { name: "Клубы", path: "/clubs" },
          ],
          bodyHtml: `<section class="card"><h1>Клуб не найден</h1><p>Перейдите в <a href="/clubs">каталог клубов</a>.</p></section>`,
        })
      );
    }

    const comp = stats.comps.find((c: any) => c.id === team.comp);
    const squad = Array.isArray(ctx.db?.players)
      ? ctx.db.players.filter((p: any) => p && p.teamId === team.id)
      : [];
    const stadium = stats.stadiums.find((st: any) =>
      Array.isArray(st.teams) ? st.teams.some((x: any) => x.id === team.id) : st.id === team.stadiumId
    );
    const recent = stats.fixtures
      .filter((f: any) => f && f.status === "done" && (f.home === team.id || f.away === team.id))
      .slice(-8)
      .reverse();
    const tName = (id: string) => stats.teams.find((x: any) => x.id === id)?.name || id;
    const baseUrl = resolveSiteUrl(ctx, req);

    const html = renderStaticPage(ctx, req, {
      canonicalPath: `/club/${encodeURIComponent(team.id)}`,
      ogImageUrl: `${baseUrl}/og/club/${encodeURIComponent(team.id)}.png`,
      title: `${team.name} — профиль клуба, состав и стадион`,
      description: `Профиль клуба ${team.name}${comp ? ` (${comp.name})` : ""}${team.city ? `, город ${team.city}` : ""}: заявка (${squad.length} игроков), домашняя арена и результаты в сезоне ${stats.season}.`,
      breadcrumbs: [
        { name: "Главная", path: "/" },
        { name: "Клубы", path: "/clubs" },
        { name: team.name, path: `/club/${encodeURIComponent(team.id)}` },
      ],
      extraJsonLd: [
        {
          "@type": "SportsTeam",
          name: team.name,
          sport: "Football",
          url: `${baseUrl}/club/${encodeURIComponent(team.id)}`,
          ...(comp ? { memberOf: { "@type": "SportsOrganization", name: comp.name } } : {}),
          ...(stadium ? { location: { "@type": "StadiumOrArena", name: stadium.name, address: stadium.city || team.city || "" } } : {}),
        },
      ],
      bodyHtml: `
        <section class="seo-hero">
          <h1>${escHtml(team.name)}</h1>
          <p>${escHtml([comp?.name, team.city, stadium ? `Арена: ${stadium.name}` : ""].filter(Boolean).join(" · ") || `Участник симулятора ${SITE_NAME}`)}</p>
          <div class="seo-hero-actions">
            <a class="btn btn-gold" href="/#/team/${encodeURIComponent(team.id)}">Открыть статистику клуба</a>
            ${comp ? `<a class="btn btn-dark-alt" href="/leagues/${encodeURIComponent(comp.id)}">Таблица: ${escHtml(comp.name)}</a>` : ""}
          </div>
        </section>
        <div class="kpi-row">
          <div class="kpi"><b>${squad.length || "—"}</b><span>Игроков в базе</span></div>
          <div class="kpi"><b>${stadium?.capacity ? Number(stadium.capacity).toLocaleString("ru-RU") : "—"}</b><span>Вместимость арены</span></div>
          <div class="kpi"><b>${recent.length}</b><span>Последних матчей</span></div>
          <div class="kpi"><b>${escHtml(stats.season)}</b><span>Текущий сезон</span></div>
        </div>
        ${
          stadium
            ? `<section class="card"><h2>Домашний стадион</h2><p><a href="/stadium/${encodeURIComponent(stadium.id)}"><b>${escHtml(stadium.name)}</b></a>${stadium.city ? ` (${escHtml(stadium.city)})` : ""}${stadium.pitchType ? ` · газон: ${escHtml(stadium.pitchType)}` : ""}${stadium.roof ? ` · крыша: ${escHtml(stadium.roof)}` : ""}.</p></section>`
            : ""
        }
        ${
          recent.length
            ? `<section class="card"><h2>Последние результаты</h2><div class="tbl-wrap"><table>
                <thead><tr><th>Дата</th><th>Матч</th><th class="num">Счёт</th></tr></thead>
                <tbody>${recent
                  .map(
                    (f: any) => `<tr>
                      <td>${escHtml(f.date || "—")}</td>
                      <td>${escHtml(tName(f.home))} — ${escHtml(tName(f.away))}</td>
                      <td class="num"><b>${Number(f.hs ?? f.homeScore ?? 0)}:${Number(f.as ?? f.awayScore ?? 0)}</b></td>
                    </tr>`
                  )
                  .join("")}</tbody>
              </table></div></section>`
            : ""
        }
        ${
          squad.length
            ? `<section class="card"><h2>Состав команды</h2><div class="tbl-wrap"><table>
                <thead><tr><th>Игрок</th><th>Позиция</th><th>Гражданство</th></tr></thead>
                <tbody>${squad
                  .slice(0, 40)
                  .map(
                    (p: any) => `<tr>
                      <td>${escHtml(p.name || p.fullName || "Игрок")}</td>
                      <td>${escHtml(p.pos || p.position || "—")}</td>
                      <td>${escHtml(p.nat || p.nationality || "Россия")}</td>
                    </tr>`
                  )
                  .join("")}</tbody>
              </table></div></section>`
            : ""
        }
        ${renderShareBarHtml(`${baseUrl}/club/${encodeURIComponent(team.id)}`, `${team.name} — профиль клуба в VRPL`, escHtml)}`,
    });
    res.setHeader("Cache-Control", "public, max-age=600");
    res.status(200).send(html);
  });

  // SSR Landing: /stadiums
  app.get("/stadiums", (req: Request, res: Response) => {
    const stadiums = safeStadiums(ctx)
      .slice()
      .sort((a: any, b: any) => (Number(b.capacity) || 0) - (Number(a.capacity) || 0));

    const cards = stadiums
      .slice(0, 200)
      .map(
        (st: any) => `<a class="item-link" href="/stadium/${encodeURIComponent(st.id)}">
          <strong>${escHtml(st.name)}</strong>
          <span>${escHtml([st.city, st.capacity ? `${Number(st.capacity).toLocaleString("ru-RU")} мест` : "", st.pitchType].filter(Boolean).join(" · "))}</span>
        </a>`
      )
      .join("");

    const html = renderStaticPage(ctx, req, {
      canonicalPath: "/stadiums",
      title: `Каталог стадионов (${stadiums.length})`,
      description: `Паспорта стадионов VRPL: города, вместимость трибун, тип газона, крыша, категория арены и домашние клубы.`,
      breadcrumbs: [
        { name: "Главная", path: "/" },
        { name: "Стадионы", path: "/stadiums" },
      ],
      bodyHtml: `
        <section class="seo-hero">
          <h1>Каталог стадионов — ${stadiums.length} арен</h1>
          <p>Полная справочная база домашних арен клубов: вместимость, покрытие газона, наличие крыши и привязанные команды.</p>
          <div class="seo-hero-actions">
            <a class="btn btn-gold" href="/#/stadiums">Интерактивный каталог</a>
          </div>
        </section>
        <section class="card">
          <h2>Все стадионы</h2>
          <div class="grid3">${cards || "<p>База стадионов загружается.</p>"}</div>
        </section>`,
    });
    res.setHeader("Cache-Control", "public, max-age=1800");
    res.status(200).send(html);
  });

  // SSR Landing: /stadium/:id
  app.get("/stadium/:id", (req: Request, res: Response) => {
    const id = String(req.params.id || "").trim();
    const stadium = safeStadiums(ctx).find((st: any) => st.id === id);
    if (!stadium) {
      return res.status(404).send(
        renderStaticPage(ctx, req, {
          canonicalPath: "/stadiums",
          robots: "noindex, follow",
          title: "Стадион не найден",
          description: "Арена не найдена в базе стадионов VRPL.",
          breadcrumbs: [
            { name: "Главная", path: "/" },
            { name: "Стадионы", path: "/stadiums" },
          ],
          bodyHtml: `<section class="card"><h1>Стадион не найден</h1><p>Вернитесь в <a href="/stadiums">каталог стадионов</a>.</p></section>`,
        })
      );
    }

    const baseUrl = resolveSiteUrl(ctx, req);
    const homeTeams = Array.isArray(stadium.teams) ? stadium.teams : [];
    const html = renderStaticPage(ctx, req, {
      canonicalPath: `/stadium/${encodeURIComponent(stadium.id)}`,
      title: `${stadium.name} — паспорт стадиона`,
      description: `Стадион ${stadium.name}${stadium.city ? ` (${stadium.city})` : ""}: вместимость ${stadium.capacity ? Number(stadium.capacity).toLocaleString("ru-RU") : "уточняется"}, газон ${stadium.pitchType || "—"}, крыша ${stadium.roof || "—"}.`,
      breadcrumbs: [
        { name: "Главная", path: "/" },
        { name: "Стадионы", path: "/stadiums" },
        { name: stadium.name, path: `/stadium/${encodeURIComponent(stadium.id)}` },
      ],
      extraJsonLd: [
        {
          "@type": "StadiumOrArena",
          name: stadium.name,
          url: `${baseUrl}/stadium/${encodeURIComponent(stadium.id)}`,
          ...(stadium.capacity ? { maximumAttendeeCapacity: Number(stadium.capacity) } : {}),
          address: {
            "@type": "PostalAddress",
            addressLocality: stadium.city || "",
            streetAddress: stadium.address || "",
            addressCountry: "RU",
          },
        },
      ],
      bodyHtml: `
        <section class="seo-hero">
          <h1>${escHtml(stadium.name)}</h1>
          <p>${escHtml([stadium.city, stadium.address, stadium.category].filter(Boolean).join(" · ") || "Арена симулятора VRPL")}</p>
          <div class="seo-hero-actions">
            <a class="btn btn-gold" href="/#/stadium/${encodeURIComponent(stadium.id)}">Открыть паспорт в приложении</a>
            <a class="btn btn-dark-alt" href="/stadiums">Все стадионы</a>
          </div>
        </section>
        <div class="kpi-row">
          <div class="kpi"><b>${stadium.capacity ? Number(stadium.capacity).toLocaleString("ru-RU") : "—"}</b><span>Вместимость</span></div>
          <div class="kpi"><b>${escHtml(stadium.pitchType || "—")}</b><span>Тип газона</span></div>
          <div class="kpi"><b>${escHtml(stadium.roof || "—")}</b><span>Крыша</span></div>
          <div class="kpi"><b>${escHtml(stadium.category || "—")}</b><span>Категория</span></div>
        </div>
        ${
          homeTeams.length
            ? `<section class="card"><h2>Домашние клубы</h2><div class="grid3">${homeTeams
                .map(
                  (t: any) => `<a class="item-link" href="/club/${encodeURIComponent(t.id)}"><strong>${escHtml(t.name)}</strong><span>Открыть профиль клуба</span></a>`
                )
                .join("")}</div></section>`
            : ""
        }`,
    });
    res.setHeader("Cache-Control", "public, max-age=1800");
    res.status(200).send(html);
  });

  // Register growth, comparison, Telegram landing, promo hub, dynamic PNG OG cards, and AI profile JSON
  registerGrowthSeoRoutes({
    app,
    db: ctx.db,
    getSeason: ctx.getSeason,
    table: ctx.table,
    buildEnrichedStadiumsList: ctx.buildEnrichedStadiumsList,
    resolveSiteUrl: (req?: Request) => resolveSiteUrl(ctx, req),
    renderStaticPage: (req, opts) => renderStaticPage(ctx, req, opts),
    escHtml,
    truncateText,
    getLlmsTxt: (baseUrl, full) => buildLlmsTxt(ctx, baseUrl, full),
    siteName: SITE_NAME,
    siteDescription: SITE_DESCRIPTION,
    tgBotHandle: TG_BOT_HANDLE,
    tgBotUrl: TG_BOT_URL,
    tgChannelHandle: TG_CHANNEL_HANDLE,
    tgChannelUrl: TG_CHANNEL_URL,
    tgChatUrl: TG_CHAT_URL,
  });

  // SSR Injection for root "/" (works in both production and development!)
  app.get("/", (req: Request, res: Response, next) => {
    const templatePath = ctx.isProd && fs.existsSync(ctx.distIndex) ? ctx.distIndex : ctx.rootIndex;
    if (!fs.existsSync(templatePath)) return next();
    try {
      const raw = fs.readFileSync(templatePath, "utf8");
      const enhanced = injectIntoIndexHtml(raw, ctx, req);
      res.setHeader("Content-Type", "text/html; charset=utf-8");
      res.setHeader("Cache-Control", "no-cache");
      return res.send(enhanced);
    } catch (err) {
      console.error("[SEO / inject error]", err);
      return next();
    }
  });
}
