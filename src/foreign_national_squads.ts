export interface PresetNationalPlayerDef {
  num: number | null;
  name: string;
  pos: string;
  altPositions?: string[];
  born?: string;
  age: number;
  club: string;
  marketValueEur: number | null;
  foot?: string;
  style?: string;
}

export interface PresetNationalTeamDef {
  key: "кндр" | "япония" | "китай";
  tid: string;
  name: string;
  aliases: string[];
  country: string;
  city: string;
  stadium: string;
  coach: {
    name: string;
    nationality: string;
    age: number;
    style: string;
    styleTitle: string;
    favoriteFormation: string;
    reputation: number;
    temperament: string;
    quote: string;
  };
  players: PresetNationalPlayerDef[];
}

export function formatMarketValueRu(mv: number | null): string {
  if (mv == null || mv <= 0) return "—";
  if (mv >= 1_000_000) {
    const m = mv / 1_000_000;
    const str = Number.isInteger(m) ? `${m},0` : m.toFixed(1).replace(".", ",");
    return `${str} млн €`;
  }
  return `${Math.round(mv / 1000)} тыс. €`;
}

export const PRESET_FOREIGN_NATIONAL_TEAMS: Record<"кндр" | "япония" | "китай", PresetNationalTeamDef> = {
  "кндр": {
    key: "кндр",
    tid: "tm_ntf_kndr",
    name: "КНДР",
    aliases: ["кндр", "сборная кндр", "северная корея", "сборная северной кореи", "dprk", "north korea"],
    country: "КНДР",
    city: "Пхеньян",
    stadium: "Стадион имени Ким Ир Сена",
    coach: {
      name: "Син Ён Нам",
      nationality: "КНДР",
      age: 48,
      style: "counter",
      styleTitle: "Жёсткая дисциплина и контратаки",
      favoriteFormation: "4-4-2",
      reputation: 74,
      temperament: "Строгий",
      quote: "Выдержка, коллективная дисциплина и самоотдача до последней секунды — основа нашей команды."
    },
    players: [
      { num: 1, name: "Кан Чу Хёк", pos: "ВР", born: "1997-05-31", age: 29, club: "Хвэбуль", marketValueEur: 325_000 },
      { num: 21, name: "Ю Кван Чжун", pos: "ВР", born: "2000-11-05", age: 26, club: "Рёмён", marketValueEur: 200_000 },
      { num: 18, name: "Син Тхэ Сон", pos: "ВР", born: "2000-05-30", age: 26, club: "25 апреля", marketValueEur: 150_000 },
      { num: 16, name: "Ким Ю Сон", pos: "ЦЗ", born: "2003-07-18", age: 23, club: "Амноккан", marketValueEur: 450_000 },
      { num: 3, name: "Чан Кук Чхоль", pos: "ЦЗ", born: "1994-02-16", age: 32, club: "Хвэбуль", marketValueEur: 350_000 },
      { num: 23, name: "Чон Кым Сон", pos: "ЦЗ", born: "1997-01-24", age: 29, club: "Римёнсу", marketValueEur: 150_000 },
      { num: 5, name: "Чон Хви Нам", pos: "ЦЗ", born: "2003-05-15", age: 23, club: "Рёмён", marketValueEur: 125_000 },
      { num: 24, name: "Ким Пом Хёк", pos: "ЛЗ", born: "2000-04-15", age: 26, club: "Рёмён", marketValueEur: 350_000 },
      { num: 27, name: "Чхве Ок Чхоль", pos: "ЛЗ", born: "1998-11-11", age: 28, club: "Кигванчха", marketValueEur: 350_000 },
      { num: 19, name: "Ким Сон Хе", pos: "ЛЗ", born: "2003-01-15", age: 23, club: "Сёнбон", marketValueEur: 175_000 },
      { num: 2, name: "Ким Джин Хёк", pos: "ПЗ", born: "2002-03-25", age: 24, club: "Сёнбон", marketValueEur: 150_000 },
      { num: 25, name: "Чхве Рён Иль", pos: "ПЗ", born: "2004-03-23", age: 22, club: "Рёмён", marketValueEur: 150_000 },
      { num: 6, name: "Ке Тхам", pos: "ОП", born: "2000-10-06", age: 26, club: "Рёмён", marketValueEur: 225_000 },
      { num: 15, name: "Ра Мён Сон", pos: "ОП", born: "2003-01-06", age: 23, club: "Амноккан", marketValueEur: 175_000 },
      { num: 22, name: "Хан Чхун Гук", pos: "ЦП", born: "2002-03-28", age: 24, club: "Неизвестный клуб", marketValueEur: null },
      { num: 17, name: "Кан Кук Чхоль", pos: "ЦП", born: "1999-09-29", age: 27, club: "Римёнсу", marketValueEur: 350_000 },
      { num: 28, name: "Ри Ын Чхоль", pos: "ЦП", born: "1995-07-13", age: 31, club: "Кигванчха", marketValueEur: 275_000 },
      { num: 8, name: "Син Кван Нам", pos: "ЦП", born: "2003-11-01", age: 23, club: "Неизвестный клуб", marketValueEur: 100_000 },
      { num: 13, name: "Чхве Кук", pos: "АП", born: "2005-03-21", age: 21, club: "Вольмидо", marketValueEur: 125_000 },
      { num: 10, name: "Ри Иль Сон", pos: "ЛВ", born: "2004-01-14", age: 22, club: "Рёмён", marketValueEur: 400_000 },
      { num: 12, name: "Чхве Чу Сон", pos: "ЛВ", born: "1996-01-27", age: 30, club: "Амноккан", marketValueEur: 250_000 },
      { num: 7, name: "Ким Кук Джин", pos: "ЛВ", born: "2000-10-11", age: 26, club: "Кигванчха", marketValueEur: 225_000 },
      { num: 20, name: "Пэк Чхун Сон", pos: "ПВ", born: "2000-02-25", age: 26, club: "Рёмён", marketValueEur: 325_000 },
      { num: 11, name: "Пак Кван Хун", pos: "ПВ", born: "1997-04-18", age: 29, club: "Римёнсу", marketValueEur: 225_000 },
      { num: 14, name: "Рян Кван Мён", pos: "ПВ", born: "2005-04-12", age: 21, club: "Неизвестный клуб", marketValueEur: 125_000 },
      { num: 10, name: "Хан Кван Сон", pos: "ЦФ", born: "1998-09-11", age: 28, club: "25 апреля", marketValueEur: 350_000 },
      { num: 9, name: "Ри Чо Гук", pos: "ЦФ", born: "2002-05-09", age: 24, club: "Рёмён", marketValueEur: 325_000 },
      { num: 26, name: "Чон Иль Гван", pos: "ЦФ", born: "1992-10-30", age: 34, club: "Рёмён", marketValueEur: 225_000 },
      { num: 4, name: "Ри Кым Чхоль", pos: "ЦФ", born: "2004-03-26", age: 22, club: "Рёмён", marketValueEur: 125_000 }
    ]
  },
  "япония": {
    key: "япония",
    tid: "tm_ntf_yaponiya",
    name: "Япония",
    aliases: ["япония", "сборная японии", "japan"],
    country: "Япония",
    city: "Токио",
    stadium: "Японский национальный стадион",
    coach: {
      name: "Хадзимэ Мориясу",
      nationality: "Япония",
      age: 57,
      style: "press",
      styleTitle: "Высокая интенсивность и быстрый прессинг",
      favoriteFormation: "4-2-3-1",
      reputation: 84,
      temperament: "Аналитический",
      quote: "Мы стремимся навязать высокий темп и доминировать за счёт скорости и взаимодействия."
    },
    players: [
      { num: 1, name: "Дзион Судзуки", pos: "ВР", born: "2002-08-21", age: 24, club: "Астон Вилла", marketValueEur: 30_000_000 },
      { num: 12, name: "Лео Кокубо", pos: "ВР", born: "2001-01-23", age: 25, club: "Сент-Труйден", marketValueEur: 5_000_000 },
      { num: null, name: "Кэйсукэ Осако", pos: "ВР", born: "1999-07-28", age: 27, club: "Санфречче Хиросима", marketValueEur: 2_000_000 },
      { num: 23, name: "Томоки Хаякава", pos: "ВР", born: "1999-03-03", age: 27, club: "Касима Антлерс", marketValueEur: 2_000_000 },
      { num: 21, name: "Хироки Ито", pos: "ЦЗ", born: "1999-05-12", age: 27, club: "Бавария Мюнхен", marketValueEur: 18_000_000 },
      { num: 5, name: "Цуёси Ватанабэ", pos: "ЦЗ", born: "1997-02-05", age: 29, club: "Фейеноорд Роттердам", marketValueEur: 8_000_000 },
      { num: 16, name: "Коки Матида", pos: "ЦЗ", born: "1997-08-25", age: 29, club: "Хоффенхайм", marketValueEur: 6_000_000 },
      { num: null, name: "Такэхиро Томиясу", pos: "ЦЗ", born: "1998-11-05", age: 28, club: "Кристал Пэлас", marketValueEur: 5_000_000 },
      { num: 3, name: "Аюму Сэко", pos: "ЦЗ", born: "2000-06-07", age: 26, club: "Гавр", marketValueEur: 5_000_000 },
      { num: 4, name: "Ко Итакура", pos: "ЦЗ", born: "1997-01-27", age: 29, club: "Боруссия Мёнхенгладбах", marketValueEur: 4_000_000 },
      { num: 25, name: "Дзюнносукэ Судзуки", pos: "ЦЗ", born: "2003-07-12", age: 23, club: "Копенгаген", marketValueEur: 3_500_000 },
      { num: null, name: "Хаято Араки", pos: "ЦЗ", born: "1996-08-07", age: 30, club: "Санфречче Хиросима", marketValueEur: 1_500_000 },
      { num: null, name: "Сёго Танигути", pos: "ЦЗ", born: "1991-07-15", age: 35, club: "Сент-Труйден", marketValueEur: 750_000 },
      { num: null, name: "Мая Йосида", pos: "ЦЗ", born: "1988-08-24", age: 38, club: "Лос-Анджелес Гэлакси", marketValueEur: 100_000 },
      { num: null, name: "Юто Нагатомо", pos: "ЛЗ", born: "1986-09-12", age: 40, club: "ФК Токио", marketValueEur: 100_000 },
      { num: 2, name: "Юкинари Сугавара", pos: "ПЗ", born: "2000-06-28", age: 26, club: "Кальяри", marketValueEur: 5_500_000 },
      { num: null, name: "Дайки Хасиока", pos: "ПЗ", born: "1999-05-17", age: 27, club: "Боруссия Мёнхенгладбах", marketValueEur: 1_500_000 },
      { num: 6, name: "Сюто Накано", pos: "ПЗ", born: "2000-06-27", age: 26, club: "Санфречче Хиросима", marketValueEur: 1_400_000 },
      { num: null, name: "Хенри Хироки Мотидзуки", pos: "ПЗ", born: "2001-09-20", age: 25, club: "Матида Зельвия", marketValueEur: 750_000 },
      { num: 24, name: "Кайсю Сано", pos: "ОП", born: "2000-12-30", age: 25, club: "Майнц 05", marketValueEur: 40_000_000 },
      { num: 22, name: "Кодай Сано", pos: "ОП", born: "2003-09-25", age: 23, club: "ПСВ Эйндховен", marketValueEur: 18_000_000 },
      { num: null, name: "Сатоси Танака", pos: "ОП", born: "2002-08-13", age: 24, club: "Шальке 04 Гельзенкирхен", marketValueEur: 4_000_000 },
      { num: null, name: "Ватару Эндо", pos: "ОП", born: "1993-02-09", age: 33, club: "Ливерпуль", marketValueEur: 3_000_000 },
      { num: null, name: "Коки Кумасака", pos: "ОП", born: "2001-04-15", age: 25, club: "Касива Рейсол", marketValueEur: 400_000 },
      { num: 17, name: "Ао Танака", pos: "ЦП", born: "1998-09-10", age: 28, club: "Лидс Юнайтед", marketValueEur: 15_000_000 },
      { num: 15, name: "Даити Камада", pos: "ЦП", born: "1996-08-05", age: 30, club: "Кристал Пэлас", marketValueEur: 10_000_000 },
      { num: null, name: "Джоэл Тима Фудзита", pos: "ЦП", born: "2002-02-16", age: 24, club: "Санкт-Паули", marketValueEur: 6_000_000 },
      { num: 27, name: "Курю Мацуки", pos: "АП", born: "2003-04-30", age: 23, club: "Саутгемптон", marketValueEur: 3_000_000 },
      { num: null, name: "Каору Митома", pos: "ЛВ", born: "1997-05-20", age: 29, club: "Брайтон энд Хоув Альбион", marketValueEur: 22_000_000 },
      { num: 11, name: "Дайдзэн Маэда", pos: "ЛВ", born: "1997-10-20", age: 29, club: "Ипсвич Таун", marketValueEur: 13_000_000 },
      { num: 13, name: "Кэйто Накамура", pos: "ЛВ", born: "2000-07-28", age: 26, club: "Олимпик Лион", marketValueEur: 12_000_000 },
      { num: 8, name: "Такуми Минамино", pos: "ЛВ", born: "1995-01-16", age: 31, club: "Монако", marketValueEur: 10_000_000 },
      { num: null, name: "Рюносукэ Сато", pos: "ЛВ", born: "2006-10-16", age: 20, club: "Валенсия", marketValueEur: 4_000_000 },
      { num: null, name: "Сюнсукэ Сайто", pos: "ЛВ", born: "2005-04-26", age: 21, club: "Вестерло", marketValueEur: 4_000_000 },
      { num: 7, name: "Юки Сома", pos: "ЛВ", born: "1997-02-25", age: 29, club: "Матида Зельвия", marketValueEur: 2_000_000 },
      { num: 20, name: "Такэфуса Кубо", pos: "ПВ", born: "2001-06-04", age: 25, club: "Реал Сосьедад", marketValueEur: 20_000_000 },
      { num: 10, name: "Рицу Доан", pos: "ПВ", born: "1998-06-16", age: 28, club: "Айнтрахт Франкфурт", marketValueEur: 17_000_000 },
      { num: 26, name: "Тацухиро Сакамото", pos: "ПВ", born: "1996-10-22", age: 30, club: "Ковентри Сити", marketValueEur: 4_500_000 },
      { num: 14, name: "Дзюня Ито", pos: "ПВ", born: "1993-03-09", age: 33, club: "Генк", marketValueEur: 3_000_000 },
      { num: 18, name: "Юито Судзуки", pos: "АП", altPositions: ["ЦФ"], born: "2001-10-25", age: 25, club: "Фрайбург", marketValueEur: 28_000_000, style: "оттянутый нападающий, острые включения между линиями" },
      { num: null, name: "Аясэ Уэда", pos: "ЦФ", born: "1998-08-28", age: 28, club: "Лилль", marketValueEur: 20_000_000 },
      { num: 9, name: "Кэйсукэ Гото", pos: "ЦФ", born: "2005-06-03", age: 21, club: "Фрайбург", marketValueEur: 10_000_000 },
      { num: null, name: "Кэнто Сиогай", pos: "ЦФ", born: "2005-03-26", age: 21, club: "Вольфсбург", marketValueEur: 6_000_000 },
      { num: null, name: "Сюто Матино", pos: "ЦФ", born: "1999-09-30", age: 27, club: "Боруссия Мёнхенгладбах", marketValueEur: 3_000_000 },
      { num: 19, name: "Коки Огава", pos: "ЦФ", born: "1997-08-08", age: 29, club: "Матида Зельвия", marketValueEur: 2_000_000 },
      { num: 28, name: "Сио Фукуда", pos: "ЦФ", born: "2004-04-08", age: 22, club: "Карлсруэ", marketValueEur: 2_000_000 },
      { num: null, name: "Кайна Танимура", pos: "ЦФ", born: "1998-03-05", age: 28, club: "Йокогама Ф. Маринос", marketValueEur: 1_400_000 }
    ]
  },
  "китай": {
    key: "китай",
    tid: "tm_ntf_kitay",
    name: "Китай",
    aliases: ["китай", "сборная китая", "china"],
    country: "Китай",
    city: "Пекин",
    stadium: "Стадион «Уокерс»",
    coach: {
      name: "Бранко Иванкович",
      nationality: "Хорватия",
      age: 72,
      style: "possession",
      styleTitle: "Прагматичная организация и компактность",
      favoriteFormation: "4-4-2",
      reputation: 78,
      temperament: "Опытный",
      quote: "Опыт и строгая тактическая структура позволяют бороться с любым соперником."
    },
    players: [
      { num: 1, name: "Ли Хао", pos: "ВР", age: 22, club: "Циндао Вест Кост", marketValueEur: 750_000 },
      { num: 12, name: "Янь Бинлян", pos: "ВР", age: 26, club: "Тяньцзинь Цзиньмэнь Тайгер", marketValueEur: 300_000 },
      { num: 23, name: "Янь Цзюньлин", pos: "ВР", age: 35, club: "Шанхай Порт", marketValueEur: 150_000 },
      { num: 5, name: "Цзян Шэнлун", pos: "ЦЗ", age: 25, club: "Шанхай Шэньхуа", marketValueEur: 700_000 },
      { num: 4, name: "Лю Хаофань", pos: "ЦЗ", age: 23, club: "Чжэцзян Гринтаун", marketValueEur: 600_000 },
      { num: 3, name: "Умиджан Юсуп", pos: "ЦЗ", age: 22, club: "Шанхай Порт", marketValueEur: 400_000 },
      { num: 2, name: "Тайас Браунинг", pos: "ЦЗ", age: 32, club: "Шанхай Порт", marketValueEur: 350_000 },
      { num: 18, name: "Хань Пэнфэй", pos: "ЦЗ", age: 33, club: "Чэнду Жунчэн", marketValueEur: 100_000 },
      { num: 13, name: "Ху Хэтао", pos: "ЛЗ", age: 23, club: "Чэнду Жунчэн", marketValueEur: 900_000 },
      { num: 19, name: "Лю Ян", pos: "ЛЗ", age: 31, club: "Шаньдун Тайшань Цзинань", marketValueEur: 300_000 },
      { num: 21, name: "Алекс Ян", pos: "ПЗ", age: 21, club: "Шанхай Порт", marketValueEur: 500_000 },
      { num: 6, name: "Сюй Бинь", pos: "ОП", age: 22, club: "Вулверхэмптон Уондерерс U21", marketValueEur: 450_000 },
      { num: 8, name: "Ян Минъян", pos: "ОП", age: 31, club: "Чэнду Жунчэн", marketValueEur: 400_000 },
      { num: 16, name: "Хуан Цзяхуэй", pos: "ОП", age: 26, club: "Тяньцзинь Цзиньмэнь Тайгер", marketValueEur: 400_000 },
      { num: 15, name: "Ван Шанъюань", pos: "ОП", age: 33, club: "Хэнань", marketValueEur: 150_000 },
      { num: 24, name: "Хуан Шэнхао", pos: "ОП", age: 19, club: "Гуандун Джи-Пауэр", marketValueEur: 25_000 },
      { num: 15, name: "У Си", pos: "ЦП", age: 37, club: "Шанхай Шэньхуа", marketValueEur: 25_000 },
      { num: 10, name: "Сержиньо", pos: "АП", age: 31, club: "Бейцзин Гоань", marketValueEur: 1_500_000 },
      { num: 11, name: "Ван Юйдун", pos: "ЛВ", age: 20, club: "Чжэцзян Гринтаун", marketValueEur: 1_800_000 },
      { num: 7, name: "Линь Лянмин", pos: "ЛВ", age: 29, club: "Бейцзин Гоань", marketValueEur: 600_000 },
      { num: 25, name: "Буньямин Абдусалам", pos: "ЛВ", age: 18, club: "Юньнань Юйкунь", marketValueEur: 50_000 },
      { num: 20, name: "Се Вэньнэн", pos: "ПВ", age: 25, club: "Шаньдун Тайшань Цзинань", marketValueEur: 750_000 },
      { num: 22, name: "Ба Дунь", pos: "ПВ", age: 31, club: "Тяньцзинь Цзиньмэнь Тайгер", marketValueEur: 250_000 },
      { num: 9, name: "Чжан Юйнин", pos: "ЦФ", age: 29, club: "Бейцзин Гоань", marketValueEur: 700_000 },
      { num: 17, name: "Бехрам Абдувели", pos: "ЦФ", age: 23, club: "Чэнду Жунчэн", marketValueEur: 500_000 },
      { num: 14, name: "Ван Цзымин", pos: "ЦФ", age: 30, club: "Чэнду Жунчэн", marketValueEur: 225_000 }
    ]
  }
};

export function resolvePresetForeignNational(rawCountryOrName: string): PresetNationalTeamDef | null {
  const s = String(rawCountryOrName || "")
    .trim()
    .toLowerCase()
    .replace(/ё/g, "е")
    .replace(/\bu-?21\b/gi, "")
    .replace(/^(?:молод[её]жная\s+)?(?:сборная\s+)?/i, "")
    .replace(/\s+/g, " ")
    .trim();
  if (!s) return null;
  for (const def of Object.values(PRESET_FOREIGN_NATIONAL_TEAMS)) {
    if (def.key === s || def.aliases.includes(s)) return def;
  }
  return null;
}

export function buildPresetForeignPlayers(def: PresetNationalTeamDef, tid: string, isU21: boolean, curYear = 2026) {
  let source = def.players.slice();
  if (isU21) {
    const young = source.filter((p) => p.age <= 23);
    if (young.length >= 18) {
      source = young;
    } else {
      // Prioritize youngest players while preserving GK + full squad balance
      const gks = source.filter((p) => p.pos === "ВР").sort((a, b) => a.age - b.age).slice(0, 3);
      const gkSet = new Set(gks.map((p) => p.name));
      const others = source.filter((p) => !gkSet.has(p.name)).sort((a, b) => a.age - b.age);
      source = [...gks, ...others].slice(0, Math.min(25, source.length));
    }
  }
  return source.map((p, idx) => {
    const birthYear = curYear - p.age;
    const birthMonth = String((idx % 12) + 1).padStart(2, "0");
    const birthDay = String(((idx * 3) % 27) + 1).padStart(2, "0");
    const born = p.born || `${birthYear}-${birthMonth}-${birthDay}`;
    const mvStr = formatMarketValueRu(p.marketValueEur);
    return {
      id: `p_${tid}_${idx + 1}`,
      teamId: tid,
      name: p.name,
      pos: p.pos,
      altPositions: Array.isArray(p.altPositions) ? [...p.altPositions] : [],
      num: p.num ?? null,
      number: p.num ?? null,
      born,
      age: p.age,
      nation: def.country,
      abroadClub: p.club,
      marketValue: p.marketValueEur,
      foot: p.foot || (idx % 4 === 0 ? "левая" : "правая"),
      playedForOtherNationalTeam: true,
      otherNationalTeam: def.country,
      foreignNational: true,
      presetNationalKey: def.key,
      style: p.style || (p.pos === "ВР" ? "надёжный на линии и при выходах" : "сбалансированный, дисциплинированный"),
      stats2y: `Клуб: ${p.club}${mvStr !== "—" ? ` · Стоимость: ${mvStr}` : ""}`,
      form: "готовится к матчу сборной в отличном тонусе",
      character: "выдержанный, заряжен на матч сборной"
    };
  });
}
