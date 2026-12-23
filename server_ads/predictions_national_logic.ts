import { familyNamesOf, isReserveOrYouthName } from '../src/club_families.ts';
import {
  type AdServerContext,
  STARTER_COINS,
  clampNum,
  ensureOwnerProfile,
  ensureWallet,
  roundCoins,
} from './ads_economy_logic.ts';

export const SEASON_PRIZES = [
  {
    place: 1,
    label: '1 место',
    prizeEur: 1_250_000,
    prizeCoins: 10,
    hasCup: true,
    cupTitle: 'Кубок победителя Лиги прогнозов',
    badge: '🏆 Кубок победителя Лиги прогнозов',
  },
  {
    place: 2,
    label: '2 место',
    prizeEur: 500_000,
    prizeCoins: 5,
    hasCup: false,
    cupTitle: '',
    badge: '🥈 2 место Лиги прогнозов',
  },
  {
    place: 3,
    label: '3 место',
    prizeEur: 250_000,
    prizeCoins: 3,
    hasCup: false,
    cupTitle: '',
    badge: '🥉 3 место Лиги прогнозов',
  },
];


export type PredictionMarketGroup = 'main' | 'goals' | 'halves' | 'stats' | 'exact';

export interface PredictionMarketOption {
  pick: string;
  label: string;
  shortLabel: string;
  odd: number;
  basePts: number;
}

export interface PredictionMarketDef {
  id: string;
  group: PredictionMarketGroup;
  title: string;
  subtitle: string;
  options: PredictionMarketOption[];
}

export const PREDICTION_MARKETS: PredictionMarketDef[] = [
  {
    id: 'outcome',
    group: 'main',
    title: 'Исход матча',
    subtitle: 'Основное время (П1 / Х / П2)',
    options: [
      { pick: '1', label: 'П1 (Хозяева)', shortLabel: 'П1', odd: 1.32, basePts: 2 },
      { pick: 'X', label: 'Ничья (Х)', shortLabel: 'Х', odd: 1.40, basePts: 2 },
      { pick: '2', label: 'П2 (Гости)', shortLabel: 'П2', odd: 1.41, basePts: 2 },
    ],
  },
  {
    id: 'double_chance',
    group: 'main',
    title: 'Двойной шанс',
    subtitle: 'Перестраховка исхода',
    options: [
      { pick: '1X', label: '1Х (Хозяева не проиграют)', shortLabel: '1Х', odd: 1.15, basePts: 2 },
      { pick: '12', label: '12 (Без ничьей)', shortLabel: '12', odd: 1.16, basePts: 2 },
      { pick: 'X2', label: 'Х2 (Гости не проиграют)', shortLabel: 'Х2', odd: 1.24, basePts: 2 },
    ],
  },
  {
    id: 'hcp_0',
    group: 'main',
    title: 'Фора (0)',
    subtitle: 'Возврат ставки при ничьей',
    options: [
      { pick: 'f1_0', label: 'Фора 1 (0)', shortLabel: 'Ф1 (0)', odd: 1.21, basePts: 2 },
      { pick: 'f2_0', label: 'Фора 2 (0)', shortLabel: 'Ф2 (0)', odd: 1.35, basePts: 2 },
    ],
  },
  {
    id: 'hcp_m10',
    group: 'main',
    title: 'Фора (-1.0 / +1.0)',
    subtitle: 'Возврат при разнице ровно 1 мяч',
    options: [
      { pick: 'f1_m10', label: 'Фора 1 (-1.0)', shortLabel: 'Ф1 (-1.0)', odd: 1.39, basePts: 2 },
      { pick: 'f2_p10', label: 'Фора 2 (+1.0)', shortLabel: 'Ф2 (+1.0)', odd: 1.17, basePts: 2 },
    ],
  },
  {
    id: 'hcp_m15',
    group: 'main',
    title: 'Фора (-1.5 / +1.5)',
    subtitle: 'Победа в 2+ гола или удержание',
    options: [
      { pick: 'f1_m15', label: 'Фора 1 (-1.5)', shortLabel: 'Ф1 (-1.5)', odd: 1.42, basePts: 2 },
      { pick: 'f2_p15', label: 'Фора 2 (+1.5)', shortLabel: 'Ф2 (+1.5)', odd: 1.13, basePts: 2 },
    ],
  },
  {
    id: 'hcp_p10',
    group: 'main',
    title: 'Фора (+1.0 / -1.0)',
    subtitle: 'Возврат при победе гостей в 1 мяч',
    options: [
      { pick: 'f1_p10', label: 'Фора 1 (+1.0)', shortLabel: 'Ф1 (+1.0)', odd: 1.11, basePts: 2 },
      { pick: 'f2_m10', label: 'Фора 2 (-1.0)', shortLabel: 'Ф2 (-1.0)', odd: 1.44, basePts: 2 },
    ],
  },
  {
    id: 'hcp_p15',
    group: 'main',
    title: 'Фора (+1.5 / -1.5)',
    subtitle: 'Удержание хозяев или разгром гостей',
    options: [
      { pick: 'f1_p15', label: 'Фора 1 (+1.5)', shortLabel: 'Ф1 (+1.5)', odd: 1.09, basePts: 2 },
      { pick: 'f2_m15', label: 'Фора 2 (-1.5)', shortLabel: 'Ф2 (-1.5)', odd: 1.46, basePts: 2 },
    ],
  },
  {
    id: 'total_1_5',
    group: 'main',
    title: 'Тотал голов 1.5',
    subtitle: 'Суммарно забито в матче',
    options: [
      { pick: 'over_1_5', label: 'Тотал больше 1.5', shortLabel: 'ТБ 1.5', odd: 1.16, basePts: 2 },
      { pick: 'under_1_5', label: 'Тотал меньше 1.5', shortLabel: 'ТМ 1.5', odd: 1.40, basePts: 2 },
    ],
  },
  {
    id: 'total_2_0',
    group: 'main',
    title: 'Тотал голов 2.0',
    subtitle: 'Возврат при ровно 2 голах',
    options: [
      { pick: 'over_2_0', label: 'Тотал больше 2.0', shortLabel: 'ТБ 2.0', odd: 1.21, basePts: 2 },
      { pick: 'under_2_0', label: 'Тотал меньше 2.0', shortLabel: 'ТМ 2.0', odd: 1.35, basePts: 2 },
    ],
  },
  {
    id: 'total_goals',
    group: 'main',
    title: 'Тотал голов 2.5',
    subtitle: 'Классический тотал матча',
    options: [
      { pick: 'over_2_5', label: 'Тотал больше 2.5', shortLabel: 'ТБ 2.5', odd: 1.29, basePts: 2 },
      { pick: 'under_2_5', label: 'Тотал меньше 2.5', shortLabel: 'ТМ 2.5', odd: 1.28, basePts: 2 },
    ],
  },
  {
    id: 'total_3_0',
    group: 'main',
    title: 'Тотал голов 3.0',
    subtitle: 'Возврат при ровно 3 голах',
    options: [
      { pick: 'over_3_0', label: 'Тотал больше 3.0', shortLabel: 'ТБ 3.0', odd: 1.36, basePts: 2 },
      { pick: 'under_3_0', label: 'Тотал меньше 3.0', shortLabel: 'ТМ 3.0', odd: 1.20, basePts: 2 },
    ],
  },
  {
    id: 'total_3_5',
    group: 'main',
    title: 'Тотал голов 3.5',
    subtitle: 'Верховой или закрытый матч',
    options: [
      { pick: 'over_3_5', label: 'Тотал больше 3.5', shortLabel: 'ТБ 3.5', odd: 1.40, basePts: 2 },
      { pick: 'under_3_5', label: 'Тотал меньше 3.5', shortLabel: 'ТМ 3.5', odd: 1.16, basePts: 2 },
    ],
  },
  {
    id: 'btts',
    group: 'main',
    title: 'Обе забьют',
    subtitle: 'Голы обеих команд в матче',
    options: [
      { pick: 'yes', label: 'Обе забьют: Да', shortLabel: 'ОЗ Да', odd: 1.28, basePts: 2 },
      { pick: 'no', label: 'Обе забьют: Нет', shortLabel: 'ОЗ Нет', odd: 1.29, basePts: 2 },
    ],
  },
  {
    id: 'it1_0_5',
    group: 'goals',
    title: 'Инд. тотал Хозяев 0.5',
    subtitle: 'Забьют ли хозяева',
    options: [
      { pick: 'over_0_5', label: 'ИТ1 Б 0.5', shortLabel: 'ИТ1 Б 0.5', odd: 1.13, basePts: 2 },
      { pick: 'under_0_5', label: 'ИТ1 М 0.5', shortLabel: 'ИТ1 М 0.5', odd: 1.43, basePts: 2 },
    ],
  },
  {
    id: 'it1_1_5',
    group: 'goals',
    title: 'Инд. тотал Хозяев 1.5',
    subtitle: '2+ гола хозяев',
    options: [
      { pick: 'over_1_5', label: 'ИТ1 Б 1.5', shortLabel: 'ИТ1 Б 1.5', odd: 1.32, basePts: 2 },
      { pick: 'under_1_5', label: 'ИТ1 М 1.5', shortLabel: 'ИТ1 М 1.5', odd: 1.24, basePts: 2 },
    ],
  },
  {
    id: 'it2_0_5',
    group: 'goals',
    title: 'Инд. тотал Гостей 0.5',
    subtitle: 'Забьют ли гости',
    options: [
      { pick: 'over_0_5', label: 'ИТ2 Б 0.5', shortLabel: 'ИТ2 Б 0.5', odd: 1.18, basePts: 2 },
      { pick: 'under_0_5', label: 'ИТ2 М 0.5', shortLabel: 'ИТ2 М 0.5', odd: 1.38, basePts: 2 },
    ],
  },
  {
    id: 'it2_1_5',
    group: 'goals',
    title: 'Инд. тотал Гостей 1.5',
    subtitle: '2+ гола гостей',
    options: [
      { pick: 'over_1_5', label: 'ИТ2 Б 1.5', shortLabel: 'ИТ2 Б 1.5', odd: 1.39, basePts: 2 },
      { pick: 'under_1_5', label: 'ИТ2 М 1.5', shortLabel: 'ИТ2 М 1.5', odd: 1.17, basePts: 2 },
    ],
  },
  {
    id: 'first_goal',
    group: 'goals',
    title: 'Первый гол в матче',
    subtitle: 'Кто откроет счёт',
    options: [
      { pick: 'home', label: 'Первый гол: Хозяева', shortLabel: '1-й гол К1', odd: 1.26, basePts: 2 },
      { pick: 'none', label: 'Голов не будет (0:0)', shortLabel: 'Без голов', odd: 1.48, basePts: 2 },
      { pick: 'away', label: 'Первый гол: Гости', shortLabel: '1-й гол К2', odd: 1.34, basePts: 2 },
    ],
  },
  {
    id: 'both_halves_goal',
    group: 'goals',
    title: 'Голы в обоих таймах',
    subtitle: 'Минимум по 1 голу в 1Т и 2Т',
    options: [
      { pick: 'yes', label: 'Голы в обоих таймах: Да', shortLabel: 'Оба тайма Да', odd: 1.27, basePts: 2 },
      { pick: 'no', label: 'Голы в обоих таймах: Нет', shortLabel: 'Оба тайма Нет', odd: 1.30, basePts: 2 },
    ],
  },
  {
    id: 'combo_w_total',
    group: 'goals',
    title: 'Комбо: Исход + Тотал',
    subtitle: 'Двойное условие на матч',
    options: [
      { pick: '1_over15', label: 'П1 и ТБ 1.5', shortLabel: 'П1 и ТБ 1.5', odd: 1.36, basePts: 2 },
      { pick: '1_over25', label: 'П1 и ТБ 2.5', shortLabel: 'П1 и ТБ 2.5', odd: 1.41, basePts: 2 },
      { pick: '1_under25', label: 'П1 и ТМ 2.5', shortLabel: 'П1 и ТМ 2.5', odd: 1.44, basePts: 2 },
      { pick: '2_over15', label: 'П2 и ТБ 1.5', shortLabel: 'П2 и ТБ 1.5', odd: 1.43, basePts: 2 },
      { pick: '2_over25', label: 'П2 и ТБ 2.5', shortLabel: 'П2 и ТБ 2.5', odd: 1.46, basePts: 2 },
      { pick: '2_under25', label: 'П2 и ТМ 2.5', shortLabel: 'П2 и ТМ 2.5', odd: 1.48, basePts: 2 },
      { pick: '1x_over15', label: '1Х и ТБ 1.5', shortLabel: '1Х и ТБ 1.5', odd: 1.25, basePts: 2 },
      { pick: 'x2_over15', label: 'Х2 и ТБ 1.5', shortLabel: 'Х2 и ТБ 1.5', odd: 1.34, basePts: 2 },
      { pick: 'x_under25', label: 'Ничья и ТМ 2.5', shortLabel: 'Х и ТМ 2.5', odd: 1.43, basePts: 2 },
    ],
  },
  {
    id: 'combo_w_btts',
    group: 'goals',
    title: 'Комбо: Исход + Обе забьют',
    subtitle: 'Исход с условием по голам обеих команд',
    options: [
      { pick: '1_btts_y', label: 'П1 и ОЗ — Да', shortLabel: 'П1 и ОЗ Да', odd: 1.43, basePts: 2 },
      { pick: '1_btts_n', label: 'П1 и ОЗ — Нет', shortLabel: 'П1 и ОЗ Нет', odd: 1.41, basePts: 2 },
      { pick: '2_btts_y', label: 'П2 и ОЗ — Да', shortLabel: 'П2 и ОЗ Да', odd: 1.47, basePts: 2 },
      { pick: '2_btts_n', label: 'П2 и ОЗ — Нет', shortLabel: 'П2 и ОЗ Нет', odd: 1.45, basePts: 2 },
      { pick: '1x_btts_y', label: '1Х и ОЗ — Да', shortLabel: '1Х и ОЗ Да', odd: 1.34, basePts: 2 },
      { pick: 'x2_btts_y', label: 'Х2 и ОЗ — Да', shortLabel: 'Х2 и ОЗ Да', odd: 1.38, basePts: 2 },
    ],
  },
  {
    id: 'ht_outcome',
    group: 'halves',
    title: '1-й тайм: Исход',
    subtitle: 'Результат к перерыву',
    options: [
      { pick: '1', label: '1-й тайм: П1', shortLabel: '1Т П1', odd: 1.37, basePts: 2 },
      { pick: 'X', label: '1-й тайм: Ничья', shortLabel: '1Т Х', odd: 1.31, basePts: 2 },
      { pick: '2', label: '1-й тайм: П2', shortLabel: '1Т П2', odd: 1.43, basePts: 2 },
    ],
  },
  {
    id: 'ht_total_0_5',
    group: 'halves',
    title: '1-й тайм: Тотал 0.5',
    subtitle: 'Голы до перерыва',
    options: [
      { pick: 'over_0_5', label: '1Т Тотал больше 0.5', shortLabel: '1Т ТБ 0.5', odd: 1.19, basePts: 2 },
      { pick: 'under_0_5', label: '1Т Тотал меньше 0.5', shortLabel: '1Т ТМ 0.5', odd: 1.37, basePts: 2 },
    ],
  },
  {
    id: 'ht_total_1_5',
    group: 'halves',
    title: '1-й тайм: Тотал 1.5',
    subtitle: 'Результативный 1-й тайм',
    options: [
      { pick: 'over_1_5', label: '1Т Тотал больше 1.5', shortLabel: '1Т ТБ 1.5', odd: 1.38, basePts: 2 },
      { pick: 'under_1_5', label: '1Т Тотал меньше 1.5', shortLabel: '1Т ТМ 1.5', odd: 1.18, basePts: 2 },
    ],
  },
  {
    id: 'ht_ft',
    group: 'halves',
    title: 'Тайм / Матч',
    subtitle: 'Исход 1-го тайма и всего матча',
    options: [
      { pick: '1_1', label: 'Тайм/Матч: П1 / П1', shortLabel: 'П1/П1', odd: 1.40, basePts: 2 },
      { pick: 'X_1', label: 'Тайм/Матч: Х / П1', shortLabel: 'Х/П1', odd: 1.45, basePts: 2 },
      { pick: '2_1', label: 'Тайм/Матч: П2 / П1', shortLabel: 'П2/П1', odd: 1.95, basePts: 3 },
      { pick: '1_X', label: 'Тайм/Матч: П1 / Х', shortLabel: 'П1/Х', odd: 1.49, basePts: 2 },
      { pick: 'X_X', label: 'Тайм/Матч: Х / Х', shortLabel: 'Х/Х', odd: 1.45, basePts: 2 },
      { pick: '2_X', label: 'Тайм/Матч: П2 / Х', shortLabel: 'П2/Х', odd: 1.50, basePts: 2 },
      { pick: '1_2', label: 'Тайм/Матч: П1 / П2', shortLabel: 'П1/П2', odd: 2.15, basePts: 3 },
      { pick: 'X_2', label: 'Тайм/Матч: Х / П2', shortLabel: 'Х/П2', odd: 1.47, basePts: 2 },
      { pick: '2_2', label: 'Тайм/Матч: П2 / П2', shortLabel: 'П2/П2', odd: 1.46, basePts: 2 },
    ],
  },
  {
    id: 'corners',
    group: 'stats',
    title: 'Угловые: Тотал 8.5',
    subtitle: 'Подачи с угла поля',
    options: [
      { pick: 'over_8_5', label: 'Угловых больше 8.5', shortLabel: 'Угл Б 8.5', odd: 1.26, basePts: 2 },
      { pick: 'under_8_5', label: 'Угловых меньше 8.5', shortLabel: 'Угл М 8.5', odd: 1.30, basePts: 2 },
    ],
  },
  {
    id: 'corners_9_5',
    group: 'stats',
    title: 'Угловые: Тотал 9.5',
    subtitle: 'Повышенный тотал угловых',
    options: [
      { pick: 'over_9_5', label: 'Угловых больше 9.5', shortLabel: 'Угл Б 9.5', odd: 1.32, basePts: 2 },
      { pick: 'under_9_5', label: 'Угловых меньше 9.5', shortLabel: 'Угл М 9.5', odd: 1.24, basePts: 2 },
    ],
  },
  {
    id: 'corners_outcome',
    group: 'stats',
    title: 'Угловые: Исход',
    subtitle: 'Кто подаст больше угловых',
    options: [
      { pick: '1', label: 'Угловые: П1', shortLabel: 'Угл П1', odd: 1.25, basePts: 2 },
      { pick: 'X', label: 'Угловые: Ничья', shortLabel: 'Угл Х', odd: 1.47, basePts: 2 },
      { pick: '2', label: 'Угловые: П2', shortLabel: 'Угл П2', odd: 1.35, basePts: 2 },
    ],
  },
  {
    id: 'yellow_cards',
    group: 'stats',
    title: 'Жёлтые карточки: Тотал 3.5',
    subtitle: 'Всего предупреждений в матче',
    options: [
      { pick: 'over_3_5', label: 'ЖК больше 3.5', shortLabel: 'ЖК Б 3.5', odd: 1.25, basePts: 2 },
      { pick: 'under_3_5', label: 'ЖК меньше 3.5', shortLabel: 'ЖК М 3.5', odd: 1.31, basePts: 2 },
    ],
  },
  {
    id: 'yc_4_5',
    group: 'stats',
    title: 'Жёлтые карточки: Тотал 4.5',
    subtitle: 'Жёсткая игра и споры',
    options: [
      { pick: 'over_4_5', label: 'ЖК больше 4.5', shortLabel: 'ЖК Б 4.5', odd: 1.34, basePts: 2 },
      { pick: 'under_4_5', label: 'ЖК меньше 4.5', shortLabel: 'ЖК М 4.5', odd: 1.22, basePts: 2 },
    ],
  },
  {
    id: 'sot_7_5',
    group: 'stats',
    title: 'Удары в створ: Тотал 7.5',
    subtitle: 'Точные удары обеих команд',
    options: [
      { pick: 'over_7_5', label: 'Удары в створ больше 7.5', shortLabel: 'Створ Б 7.5', odd: 1.24, basePts: 2 },
      { pick: 'under_7_5', label: 'Удары в створ меньше 7.5', shortLabel: 'Створ М 7.5', odd: 1.33, basePts: 2 },
    ],
  },
  {
    id: 'sot_9_5',
    group: 'stats',
    title: 'Удары в створ: Тотал 9.5',
    subtitle: 'Открытый атакующий футбол',
    options: [
      { pick: 'over_9_5', label: 'Удары в створ больше 9.5', shortLabel: 'Створ Б 9.5', odd: 1.34, basePts: 2 },
      { pick: 'under_9_5', label: 'Удары в створ меньше 9.5', shortLabel: 'Створ М 9.5', odd: 1.22, basePts: 2 },
    ],
  },
  {
    id: 'fouls_21_5',
    group: 'stats',
    title: 'Фолы: Тотал 21.5',
    subtitle: 'Нарушения правил в матче',
    options: [
      { pick: 'over_21_5', label: 'Фолов больше 21.5', shortLabel: 'Фолы Б 21.5', odd: 1.28, basePts: 2 },
      { pick: 'under_21_5', label: 'Фолов меньше 21.5', shortLabel: 'Фолы М 21.5', odd: 1.29, basePts: 2 },
    ],
  },
  {
    id: 'penalty_yn',
    group: 'stats',
    title: 'Пенальти в матче',
    subtitle: 'Будет ли назначен 11-метровый',
    options: [
      { pick: 'yes', label: 'Пенальти: Да', shortLabel: 'Пенальти Да', odd: 1.40, basePts: 2 },
      { pick: 'no', label: 'Пенальти: Нет', shortLabel: 'Пенальти Нет', odd: 1.15, basePts: 2 },
    ],
  },
  {
    id: 'red_yn',
    group: 'stats',
    title: 'Удаление (КК) в матче',
    subtitle: 'Покажет ли арбитр красную карточку',
    options: [
      { pick: 'yes', label: 'Удаление: Да', shortLabel: 'КК Да', odd: 1.44, basePts: 2 },
      { pick: 'no', label: 'Удаление: Нет', shortLabel: 'КК Нет', odd: 1.10, basePts: 2 },
    ],
  },
  {
    id: 'goal_75_yn',
    group: 'stats',
    title: 'Гол на 75+ минуте',
    subtitle: 'Забитый мяч в концовке (75-90+ мин)',
    options: [
      { pick: 'yes', label: 'Гол на 75+ мин: Да', shortLabel: 'Гол 75+ Да', odd: 1.32, basePts: 2 },
      { pick: 'no', label: 'Гол на 75+ мин: Нет', shortLabel: 'Гол 75+ Нет', odd: 1.24, basePts: 2 },
    ],
  },
  {
    id: 'specials',
    group: 'stats',
    title: 'Спецсобытия (архив)',
    subtitle: 'Совместимость со старыми ставками',
    options: [
      { pick: 'penalty_yes', label: 'Будет назначен пенальти', shortLabel: 'Пенальти', odd: 1.40, basePts: 2 },
      { pick: 'red_yes', label: 'Будет удаление (КК)', shortLabel: 'Красная', odd: 1.44, basePts: 2 },
      { pick: 'goal_75_plus', label: 'Гол на 75+ минуте', shortLabel: 'Гол 75+', odd: 1.32, basePts: 2 },
      { pick: 'ht_draw', label: 'Ничья в 1-м тайме', shortLabel: 'Ничья 1Т', odd: 1.31, basePts: 2 },
    ],
  },
  {
    id: 'exact_score',
    group: 'exact',
    title: 'Точный счёт',
    subtitle: 'Итоговый счёт основного времени',
    options: [
      { pick: 'exact', label: 'Точный счёт', shortLabel: 'Точн. счёт', odd: 1.48, basePts: 2 },
    ],
  },
];

export function findMarketOption(market: string, pick: string): { marketDef: PredictionMarketDef; option: PredictionMarketOption } | null {
  const m = PREDICTION_MARKETS.find((x) => x.id === market);
  if (!m) return null;
  const opt = m.options.find((o) => o.pick === pick);
  if (!opt) return null;
  return { marketDef: m, option: opt };
}

const BET_LOCK_BEFORE_MS = 2 * 60 * 1000;

export function getFixtureKickoffMs(f: any): number {
  if (!f) return Number.NaN;
  const hold = Number(f.hold);
  if (Number.isFinite(hold) && hold > 0) return hold;
  const rawD = String(f.realDate || f.date || '').trim();
  const d = /^\d{4}-\d{2}-\d{2}$/.test(rawD) ? rawD : '';
  if (!d) return Number.NaN;
  const rawT = String(f.realTime || f.time || '12:00').trim();
  let t = '12:00:00';
  const m = rawT.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?/);
  if (m) {
    const hh = String(Math.min(23, Math.max(0, Number(m[1])))).padStart(2, '0');
    const mm = String(Math.min(59, Math.max(0, Number(m[2])))).padStart(2, '0');
    const ss = String(Math.min(59, Math.max(0, Number(m[3] || 0)))).padStart(2, '0');
    t = `${hh}:${mm}:${ss}`;
  }
  const ms = new Date(`${d}T${t}+03:00`).getTime();
  return Number.isFinite(ms) ? ms : Number.NaN;
}

export function getFixtureBetLockInfo(f: any, nowMs = Date.now()): { kickoffAt: number | null; betCloseAt: number | null; locked: boolean } {
  const kickoffMs = getFixtureKickoffMs(f);
  const kickoffAt = Number.isFinite(kickoffMs) ? kickoffMs : null;
  const betCloseAt = kickoffAt !== null ? kickoffAt - BET_LOCK_BEFORE_MS : null;
  const statusLocked = !f || f.status !== 'scheduled';
  const timeLocked = betCloseAt !== null && nowMs >= betCloseAt;
  return { kickoffAt, betCloseAt, locked: statusLocked || timeLocked };
}

function roundBookieOdd(raw: number): number {
  const clamped = clampNum(raw, 1.04, 3.0);
  return Math.round(clamped * 100) / 100;
}

function oddFromProb(prob: number, _margin = 1.055, minOdd = 1.04, maxOdd = 3.0, rareCutoff = 0.032): number {
  const p = clampNum(prob, 0.0005, 0.96);
  let raw: number;
  if (p >= rareCutoff) {
    const t = clampNum((0.96 - p) / (0.96 - rareCutoff), 0, 1);
    raw = 1.04 + 0.46 * Math.pow(t, 0.92);
  } else {
    const r = clampNum((rareCutoff - p) / (rareCutoff - 0.0005), 0, 1);
    raw = 1.50 + 1.50 * Math.pow(r, 1.85);
  }
  const lo = clampNum(minOdd, 1.04, 1.50);
  const hi = clampNum(maxOdd, lo, 3.0);
  return roundBookieOdd(clampNum(raw, lo, hi));
}

function pairOddsFromProbs(pA: number, pB: number, margin = 1.058): [number, number] {
  const sum = pA + pB;
  if (sum <= 0.0001) return [1.28, 1.28];
  const nA = clampNum(pA / sum, 0.02, 0.98);
  const nB = 1 - nA;
  return [
    oddFromProb(nA, margin, 1.04, 3.0),
    oddFromProb(nB, margin, 1.04, 3.0),
  ];
}

function tripleOddsFromProbs(pA: number, pB: number, pC: number, margin = 1.065): [number, number, number] {
  const sum = Math.max(0.001, pA + pB + pC);
  return [
    oddFromProb(pA / sum, margin, 1.05, 3.0),
    oddFromProb(pB / sum, margin, 1.05, 3.0),
    oddFromProb(pC / sum, margin, 1.05, 3.0),
  ];
}

function poissonP(k: number, lambda: number): number {
  let res = Math.exp(-lambda);
  for (let i = 1; i <= k; i++) res = (res * lambda) / i;
  return res;
}

function poissonCDF(maxK: number, lambda: number): number {
  let s = 0;
  for (let k = 0; k <= maxK; k++) s += poissonP(k, lambda);
  return clampNum(s, 0, 1);
}

function buildPoissonGrid(lambdaH: number, lambdaA: number, maxG = 7): number[][] {
  const grid: number[][] = [];
  let sumGrid = 0;
  for (let h = 0; h <= maxG; h++) {
    grid[h] = [];
    for (let a = 0; a <= maxG; a++) {
      let p = poissonP(h, lambdaH) * poissonP(a, lambdaA);
      // Slight low-score calibration without over-inflating draws
      if (h === 0 && a === 0) p *= 0.98;
      else if (h === 1 && a === 1) p *= 1.01;
      else if ((h === 1 && a === 0) || (h === 0 && a === 1)) p *= 0.99;
      grid[h][a] = p;
      sumGrid += p;
    }
  }
  for (let h = 0; h <= maxG; h++) {
    for (let a = 0; a <= maxG; a++) grid[h][a] /= sumGrid;
  }
  return grid;
}

function getTeamFormAndStrength(
  ctx: AdServerContext,
  teamId: string,
  fixture?: any
): {
  power: number;
  attPower: number;
  defPower: number;
  formDelta: number;
  budgetEdge: number;
  style: string;
  compTier: number;
} {
  const db = ctx.getDb();
  const t = ctx.team(teamId);
  const comp = String(t?.comp || 'rpl');
  const compTier = comp === 'rpl' ? 0 : comp === 'fnl' ? -5.8 : -7.8;
  const compBase = comp === 'rpl' ? 76.5 : comp === 'fnl' ? 70.5 : 64.5;

  const players = (Array.isArray(db.players) ? db.players : []).filter((p: any) => p.teamId === teamId && !p.archived);
  const playerById = new Map<string, any>(players.map((p: any) => [p.id, p]));

  const lineupObj = fixture?.id ? (db.lineups?.[`${fixture.id}:${teamId}`] || db.lineups?.[`${fixture.id}:${teamId}:home`]) : null;
  const starterIds: string[] = Array.isArray(lineupObj?.starters) ? lineupObj.starters : [];
  const activePool = starterIds.length >= 9
    ? starterIds.map((pid) => playerById.get(pid)).filter(Boolean)
    : players.slice(0, 14);

  let mvSum = 0;
  let mvCount = 0;
  for (const p of activePool) {
    const rawMv = Number(p?.marketValue || 0);
    if (rawMv > 0) {
      const mvEur = rawMv >= 1000 ? rawMv : rawMv * 1e6;
      mvSum += clampNum(Math.log10(Math.max(100_000, mvEur) / 1_000_000) * 1.4, -1.5, 2.2);
      mvCount++;
    }
  }
  const mvEdge = mvCount > 0 ? mvSum / mvCount : 0;
  const lineupPenalty = starterIds.length > 0 && starterIds.length < 11 ? -1.4 : 0;

  // Club financial/reputation edge so top clubs cleanly separate from bottom underdogs
  const rawBudget = Number(t?.budget || 6_000_000);
  const baseBudgetEdge = clampNum(Math.log10(Math.max(500_000, rawBudget) / 6_000_000) * 3.1, -2.6, 3.8);
  const rawRep = Number(t?.reputation);
  const repEdge = Number.isFinite(rawRep) && rawRep > 0 ? clampNum((rawRep - 60) * 0.06, -1.8, 2.2) : 0;
  const budgetEdge = clampNum(baseBudgetEdge + repEdge, -3.2, 4.5);

  // Season form & attack/defense balance from completed fixtures
  const season = ctx.S();
  const done = (Array.isArray(db.fixtures) ? db.fixtures : []).filter(
    (fx: any) => (fx.season || season) === season && fx.status === 'done' && (fx.home === teamId || fx.away === teamId)
  );
  let pts = 0;
  let gd = 0;
  let gfTotal = 0;
  let gaTotal = 0;
  let contribTotal = 0;
  const activeIdSet = new Set<string>(activePool.map((p: any) => String(p.id)));
  for (const fx of done) {
    const isH = fx.home === teamId;
    const gf = Number(isH ? fx.hg : fx.ag) || 0;
    const ga = Number(isH ? fx.ag : fx.hg) || 0;
    gfTotal += gf;
    gaTotal += ga;
    gd += gf - ga;
    if (gf > ga) pts += 3;
    else if (gf === ga) pts += 1;
    const stPlayers = fx.st?.players;
    if (stPlayers && typeof stPlayers === 'object') {
      for (const pid of activeIdSet) {
        const ps = stPlayers[pid];
        if (ps) contribTotal += Number(ps.g || 0) * 0.4 + Number(ps.a || 0) * 0.25;
      }
    }
  }
  const n = done.length;
  const ppg = n > 0 ? pts / n : 1.35;
  const gdpm = n > 0 ? gd / n : 0;
  const gfpm = n > 0 ? gfTotal / n : 1.3;
  const gapm = n > 0 ? gaTotal / n : 1.3;
  const weight = Math.min(1, n / 6);
  const formDelta = weight * ((ppg - 1.35) * 2.2 + gdpm * 1.15);
  const contribEdge = n > 0 ? clampNum(contribTotal / Math.max(1, n) * 0.35, 0, 1.5) : 0;

  const power = compBase + mvEdge + contribEdge + lineupPenalty;
  const attPower = power + weight * clampNum((gfpm - 1.3) * 2.4, -2.5, 2.8);
  const defPower = power + weight * clampNum((1.3 - gapm) * 2.4, -2.5, 2.8);

  const style = String(db.tactics?.[teamId]?.style || 'balanced');
  return { power, attPower, defPower, formDelta, budgetEdge, style, compTier };
}

export function computeFixtureMarkets(ctx: AdServerContext, f: any): {
  markets: PredictionMarketDef[];
  quickScores: Array<{ h: number; a: number; score: string; odd: number }>;
  exactMatrix: number[][];
  calcExactOdd: (eh: number, ea: number) => number;
  expectedGoals: { home: number; away: number };
  probs: { p1: number; pX: number; p2: number };
  refereeName: string | null;
} {
  const db = ctx.getDb();
  const home = getTeamFormAndStrength(ctx, f.home, f);
  const away = getTeamFormAndStrength(ctx, f.away, f);
  const isDerby = !!(Array.isArray(db.derbies) && db.derbies.some((d: any) => (d.a === f.home && d.b === f.away) || (d.a === f.away && d.b === f.home)));
  const isNeutral = !!f.neutralField || f.comp === 'supercup';

  const homePower = home.power + home.budgetEdge + home.formDelta + home.compTier;
  const awayPower = away.power + away.budgetEdge + away.formDelta + away.compTier;
  const homeAdv = isNeutral ? 0 : 1.65;
  const diff = clampNum((homePower + homeAdv) - awayPower, -15, 15);

  const tempoShiftH = clampNum((home.attPower - away.defPower) * 0.028, -0.15, 0.15);
  const tempoShiftA = clampNum((away.attPower - home.defPower) * 0.028, -0.15, 0.15);

  const styleTempo = (s: string, opp: string) => {
    let m = 1.0;
    if (s === 'attack') m *= 1.13;
    else if (s === 'press') m *= 1.07;
    else if (s === 'bus') m *= 0.85;
    if (opp === 'attack') m *= 1.09;
    else if (opp === 'bus') m *= 0.87;
    if (isDerby) m *= 0.96;
    return m;
  };

  // Weather impact
  const wTxt = String(f.weather || '').toLowerCase();
  const badPitch = /(дожд|снег|ливн|тяжёл|тяжел|гряз)/.test(wTxt);
  const weatherTempo = badPitch ? 0.94 : 1.0;

  const baseGoal = isNeutral ? 1.33 : 1.37;
  const lambdaH = clampNum(baseGoal * Math.exp(0.112 * diff) * (1 + tempoShiftH) * styleTempo(home.style, away.style) * weatherTempo, 0.45, 3.15);
  const lambdaA = clampNum(baseGoal * Math.exp(-0.112 * diff) * (1 + tempoShiftA) * styleTempo(away.style, home.style) * weatherTempo, 0.35, 2.85);
  const totalLambda = lambdaH + lambdaA;

  // Referee style
  const refObj = Array.isArray(db.referees)
    ? db.referees.find((r: any) => r.id === f.refId || r.name === f.referee)
    : null;
  const refStyle = String(refObj?.style || 'balanced');
  const refName = refObj?.name || (typeof f.referee === 'string' && f.referee) || null;

  // Full-time, 1st-half, and 2nd-half Poisson grids
  const gridFT = buildPoissonGrid(lambdaH, lambdaA, 7);
  const gridHT = buildPoissonGrid(lambdaH * 0.44, lambdaA * 0.44, 4);
  const grid2T = buildPoissonGrid(lambdaH * 0.56, lambdaA * 0.56, 4);

  // Aggregate FT probabilities
  let p1 = 0, pX = 0, p2 = 0;
  let pOver15 = 0, pOver25 = 0, pOver35 = 0;
  let pTot2Win = 0, pTot2Loss = 0;
  let pTot3Win = 0, pTot3Loss = 0;
  let pBtts = 0;
  let pF1m15 = 0, pF2m15 = 0;
  let pF1m10Win = 0, pF1m10Loss = 0;
  let pF2m10Win = 0, pF2m10Loss = 0;
  let pIt1_05 = 0, pIt1_15 = 0, pIt2_05 = 0, pIt2_15 = 0;
  let p1_o15 = 0, p1_o25 = 0, p1_u25 = 0;
  let p2_o15 = 0, p2_o25 = 0, p2_u25 = 0;
  let p1x_o15 = 0, px2_o15 = 0, px_u25 = 0;
  let p1_by = 0, p1_bn = 0, p2_by = 0, p2_bn = 0, p1x_by = 0, px2_by = 0;

  for (let h = 0; h <= 7; h++) {
    for (let a = 0; a <= 7; a++) {
      const p = gridFT[h][a];
      const tot = h + a;
      const diffG = h - a;
      const btts = h > 0 && a > 0;

      if (h > a) p1 += p;
      else if (h === a) pX += p;
      else p2 += p;

      if (tot >= 2) pOver15 += p;
      if (tot >= 3) pOver25 += p;
      if (tot >= 4) pOver35 += p;

      if (tot >= 3) pTot2Win += p;
      else if (tot <= 1) pTot2Loss += p;

      if (tot >= 4) pTot3Win += p;
      else if (tot <= 2) pTot3Loss += p;

      if (btts) pBtts += p;
      if (diffG >= 2) pF1m15 += p;
      if (diffG <= -2) pF2m15 += p;
      if (diffG >= 2) pF1m10Win += p;
      else if (diffG <= 0) pF1m10Loss += p;
      if (diffG <= -2) pF2m10Win += p;
      else if (diffG >= 0) pF2m10Loss += p;

      if (h >= 1) pIt1_05 += p;
      if (h >= 2) pIt1_15 += p;
      if (a >= 1) pIt2_05 += p;
      if (a >= 2) pIt2_15 += p;

      if (h > a && tot >= 2) p1_o15 += p;
      if (h > a && tot >= 3) p1_o25 += p;
      if (h > a && tot <= 2) p1_u25 += p;
      if (a > h && tot >= 2) p2_o15 += p;
      if (a > h && tot >= 3) p2_o25 += p;
      if (a > h && tot <= 2) p2_u25 += p;
      if (h >= a && tot >= 2) p1x_o15 += p;
      if (a >= h && tot >= 2) px2_o15 += p;
      if (h === a && tot <= 2) px_u25 += p;

      if (h > a && btts) p1_by += p;
      if (h > a && !btts) p1_bn += p;
      if (a > h && btts) p2_by += p;
      if (a > h && !btts) p2_bn += p;
      if (h >= a && btts) p1x_by += p;
      if (a >= h && btts) px2_by += p;
    }
  }

  // 1st Half probabilities & Both-halves / HT-FT convolution
  let pHt1 = 0, pHtX = 0, pHt2 = 0, pHtOver05 = 0, pHtOver15 = 0;
  let p2tOver05 = 0;
  for (let h = 0; h <= 4; h++) {
    for (let a = 0; a <= 4; a++) {
      const p = gridHT[h][a];
      if (h > a) pHt1 += p;
      else if (h === a) pHtX += p;
      else pHt2 += p;
      if (h + a >= 1) pHtOver05 += p;
      if (h + a >= 2) pHtOver15 += p;

      const pSec = grid2T[h][a];
      if (h + a >= 1) p2tOver05 += pSec;
    }
  }
  const pBothHalvesGoal = clampNum(pHtOver05 * p2tOver05, 0.25, 0.78);

  // HT/FT convolution
  const htFtProbs: Record<string, number> = {
    '1_1': 0, 'X_1': 0, '2_1': 0,
    '1_X': 0, 'X_X': 0, '2_X': 0,
    '1_2': 0, 'X_2': 0, '2_2': 0,
  };
  for (let hh = 0; hh <= 4; hh++) {
    for (let ha = 0; ha <= 4; ha++) {
      const ph = gridHT[hh][ha];
      const htRes = hh > ha ? '1' : hh < ha ? '2' : 'X';
      for (let sh = 0; sh <= 4; sh++) {
        for (let sa = 0; sa <= 4; sa++) {
          const ps = grid2T[sh][sa];
          const fh = hh + sh;
          const fa = ha + sa;
          const ftRes = fh > fa ? '1' : fh < fa ? '2' : 'X';
          htFtProbs[`${htRes}_${ftRes}`] += ph * ps;
        }
      }
    }
  }

  // First goal probabilities
  const pZeroZero = gridFT[0][0];
  const pAnyGoal = Math.max(0.01, 1 - pZeroZero);
  const pFirstHome = pAnyGoal * (lambdaH / Math.max(0.05, totalLambda));
  const pFirstAway = pAnyGoal * (lambdaA / Math.max(0.05, totalLambda));

  // Coherent bookmaker odds tuned so almost all lines sit at 1.04–1.50 and only very rare longshots reach up to 3.00
  const [odd1, oddX, odd2] = tripleOddsFromProbs(p1, pX, p2, 1.09);
  const odd1X = oddFromProb(p1 + pX, 1.08, 1.04, 3.0);
  const odd12 = oddFromProb(p1 + p2, 1.08, 1.04, 3.0);
  const oddX2 = oddFromProb(pX + p2, 1.08, 1.04, 3.0);

  const [oddF1_0, oddF2_0] = pairOddsFromProbs(p1, p2, 1.085);
  const [oddF1_m10, oddF2_p10] = pairOddsFromProbs(pF1m10Win, pF1m10Loss, 1.09);
  const [oddF1_m15, oddF2_p15] = pairOddsFromProbs(pF1m15, 1 - pF1m15, 1.09);
  const [oddF1_p10, oddF2_m10] = pairOddsFromProbs(pF2m10Loss, pF2m10Win, 1.09);
  const [oddF1_p15, oddF2_m15] = pairOddsFromProbs(1 - pF2m15, pF2m15, 1.09);

  const [oddO15, oddU15] = pairOddsFromProbs(pOver15, 1 - pOver15, 1.085);
  const [oddO20, oddU20] = pairOddsFromProbs(pTot2Win, pTot2Loss, 1.09);
  const [oddO25, oddU25] = pairOddsFromProbs(pOver25, 1 - pOver25, 1.095);
  const [oddO30, oddU30] = pairOddsFromProbs(pTot3Win, pTot3Loss, 1.09);
  const [oddO35, oddU35] = pairOddsFromProbs(pOver35, 1 - pOver35, 1.09);
  const [oddBttsY, oddBttsN] = pairOddsFromProbs(pBtts, 1 - pBtts, 1.095);

  const [oddIt1_05o, oddIt1_05u] = pairOddsFromProbs(pIt1_05, 1 - pIt1_05, 1.085);
  const [oddIt1_15o, oddIt1_15u] = pairOddsFromProbs(pIt1_15, 1 - pIt1_15, 1.095);
  const [oddIt2_05o, oddIt2_05u] = pairOddsFromProbs(pIt2_05, 1 - pIt2_05, 1.085);
  const [oddIt2_15o, oddIt2_15u] = pairOddsFromProbs(pIt2_15, 1 - pIt2_15, 1.095);

  const [oddHt1, oddHtX, oddHt2] = tripleOddsFromProbs(pHt1, pHtX, pHt2, 1.10);
  const [oddHtO05, oddHtU05] = pairOddsFromProbs(pHtOver05, 1 - pHtOver05, 1.085);
  const [oddHtO15, oddHtU15] = pairOddsFromProbs(pHtOver15, 1 - pHtOver15, 1.095);
  const [oddBothHalvesY, oddBothHalvesN] = pairOddsFromProbs(pBothHalvesGoal, 1 - pBothHalvesGoal, 1.095);
  const [oddFgH, oddFgNone, oddFgA] = tripleOddsFromProbs(pFirstHome, pZeroZero, pFirstAway, 1.095);

  // Statistical lines (driven by team tactics, xG, derby, referee & weather)
  const attackScore = (s: string) => (s === 'attack' ? 0.8 : s === 'possession' ? 0.6 : s === 'press' ? 0.3 : s === 'bus' ? -0.6 : 0);
  const cornerExpH = clampNum(4.7 + (lambdaH - 1.3) * 1.15 + attackScore(home.style) + (badPitch ? 0.35 : 0), 3.0, 7.5);
  const cornerExpA = clampNum(4.1 + (lambdaA - 1.2) * 1.15 + attackScore(away.style) + (badPitch ? 0.35 : 0), 2.5, 7.0);
  const cornerExpTotal = cornerExpH + cornerExpA;
  const pCoOver85 = 1 - poissonCDF(8, cornerExpTotal);
  const pCoOver95 = 1 - poissonCDF(9, cornerExpTotal);
  const [oddCoO85, oddCoU85] = pairOddsFromProbs(pCoOver85, 1 - pCoOver85, 1.095);
  const [oddCoO95, oddCoU95] = pairOddsFromProbs(pCoOver95, 1 - pCoOver95, 1.095);

  // Corner 1X2
  let pCo1 = 0, pCoX = 0, pCo2 = 0;
  for (let ch = 0; ch <= 12; ch++) {
    const ph = poissonP(ch, cornerExpH);
    for (let ca = 0; ca <= 12; ca++) {
      const p = ph * poissonP(ca, cornerExpA);
      if (ch > ca) pCo1 += p;
      else if (ch === ca) pCoX += p;
      else pCo2 += p;
    }
  }
  const [oddCo1, oddCoX, oddCo2] = tripleOddsFromProbs(pCo1, pCoX, pCo2, 1.10);

  // Yellow cards
  const pressCards = (home.style === 'press' ? 0.55 : home.style === 'bus' ? 0.30 : 0) + (away.style === 'press' ? 0.55 : away.style === 'bus' ? 0.30 : 0);
  const refCardDelta = refStyle === 'strict' ? 0.75 : refStyle === 'lenient' ? -0.55 : 0;
  const ycExp = clampNum(3.65 + pressCards + (isDerby ? 0.95 : 0) + refCardDelta + (badPitch ? 0.25 : 0), 2.3, 6.4);
  const pYcOver35 = 1 - poissonCDF(3, ycExp);
  const pYcOver45 = 1 - poissonCDF(4, ycExp);
  const [oddYcO35, oddYcU35] = pairOddsFromProbs(pYcOver35, 1 - pYcOver35, 1.095);
  const [oddYcO45, oddYcU45] = pairOddsFromProbs(pYcOver45, 1 - pYcOver45, 1.095);

  // Shots on target (SOT)
  const sotExp = clampNum(5.2 + totalLambda * 1.45 + (home.style === 'attack' ? 0.5 : 0) + (away.style === 'attack' ? 0.5 : 0), 5.8, 13.0);
  const pSot75 = 1 - poissonCDF(7, sotExp);
  const pSot95 = 1 - poissonCDF(9, sotExp);
  const [oddSotO75, oddSotU75] = pairOddsFromProbs(pSot75, 1 - pSot75, 1.095);
  const [oddSotO95, oddSotU95] = pairOddsFromProbs(pSot95, 1 - pSot95, 1.095);

  // Fouls
  const foulExp = clampNum(21.4 + pressCards * 2.2 + (isDerby ? 3.2 : 0) + (refStyle === 'strict' ? 1.5 : -0.5) + (badPitch ? 1.2 : 0), 15.5, 29.5);
  const pFouls215 = 1 - poissonCDF(21, foulExp);
  const [oddFoO215, oddFoU215] = pairOddsFromProbs(pFouls215, 1 - pFouls215, 1.095);

  // Events (Penalty, Red Card, Goal 75+)
  const pPen = clampNum(0.22 + (totalLambda - 2.55) * 0.04 + (isDerby ? 0.04 : 0) + (refStyle === 'strict' ? 0.04 : 0), 0.16, 0.36);
  const pRed = clampNum(0.13 + (isDerby ? 0.06 : 0) + (refStyle === 'strict' ? 0.04 : 0) + pressCards * 0.03, 0.10, 0.28);
  const pLate75 = clampNum(1 - Math.exp(-0.24 * totalLambda), 0.34, 0.58);
  const [oddPenY, oddPenN] = pairOddsFromProbs(pPen, 1 - pPen, 1.09);
  const [oddRedY, oddRedN] = pairOddsFromProbs(pRed, 1 - pRed, 1.09);
  const [oddLateY, oddLateN] = pairOddsFromProbs(pLate75, 1 - pLate75, 1.095);

  const calcExactOdd = (eh: number, ea: number) => {
    const h = clampNum(Math.round(eh), 0, 15);
    const a = clampNum(Math.round(ea), 0, 15);
    const p = h <= 7 && a <= 7
      ? gridFT[h][a]
      : Math.max(0.0005, poissonP(Math.min(h, 12), lambdaH) * poissonP(Math.min(a, 12), lambdaA));
    return oddFromProb(p, 1.10, 1.15, 3.0, 0.012);
  };

  // 6x6 exact score coefficient matrix for instant accurate custom scores in UI
  const exactMatrix: number[][] = [];
  for (let h = 0; h <= 5; h++) {
    exactMatrix[h] = [];
    for (let a = 0; a <= 5; a++) {
      exactMatrix[h][a] = calcExactOdd(h, a);
    }
  }

  const quickCandidates: Array<[number, number]> = [
    [1, 0], [2, 0], [2, 1], [3, 0], [3, 1],
    [0, 0], [1, 1], [2, 2],
    [0, 1], [0, 2], [1, 2], [1, 3],
  ];
  const quickScores = quickCandidates.map(([h, a]) => ({
    h,
    a,
    score: `${h}:${a}`,
    odd: calcExactOdd(h, a),
  }));

  const mk = (
    id: string,
    group: PredictionMarketGroup,
    title: string,
    subtitle: string,
    opts: Array<{ pick: string; label: string; shortLabel: string; odd: number }>
  ): PredictionMarketDef => ({
    id,
    group,
    title,
    subtitle,
    options: opts.map((o) => ({ ...o, basePts: Math.max(1, Math.round(o.odd * 1.5)) })),
  });

  const homeNm = ctx.tn(f.home);
  const awayNm = ctx.tn(f.away);

  const markets: PredictionMarketDef[] = [
    mk('outcome', 'main', 'Исход матча', 'Основное время (П1 / Х / П2)', [
      { pick: '1', label: `П1 (${homeNm})`, shortLabel: 'П1', odd: odd1 },
      { pick: 'X', label: 'Ничья (Х)', shortLabel: 'Х', odd: oddX },
      { pick: '2', label: `П2 (${awayNm})`, shortLabel: 'П2', odd: odd2 },
    ]),
    mk('double_chance', 'main', 'Двойной шанс', 'Перестраховка исхода', [
      { pick: '1X', label: `1Х (${homeNm} не проиграет)`, shortLabel: '1Х', odd: odd1X },
      { pick: '12', label: '12 (Без ничьей)', shortLabel: '12', odd: odd12 },
      { pick: 'X2', label: `Х2 (${awayNm} не проиграет)`, shortLabel: 'Х2', odd: oddX2 },
    ]),
    mk('hcp_0', 'main', 'Фора (0)', 'Возврат ставки при ничьей', [
      { pick: 'f1_0', label: `Ф1 (0) · ${homeNm}`, shortLabel: 'Ф1 (0)', odd: oddF1_0 },
      { pick: 'f2_0', label: `Ф2 (0) · ${awayNm}`, shortLabel: 'Ф2 (0)', odd: oddF2_0 },
    ]),
    mk('hcp_m10', 'main', 'Фора (-1.0 / +1.0)', 'Возврат при разнице ровно 1 мяч', [
      { pick: 'f1_m10', label: 'Фора 1 (-1.0)', shortLabel: 'Ф1 (-1.0)', odd: oddF1_m10 },
      { pick: 'f2_p10', label: 'Фора 2 (+1.0)', shortLabel: 'Ф2 (+1.0)', odd: oddF2_p10 },
    ]),
    mk('hcp_m15', 'main', 'Фора (-1.5 / +1.5)', 'Победа в 2+ мяча или удержание', [
      { pick: 'f1_m15', label: 'Фора 1 (-1.5)', shortLabel: 'Ф1 (-1.5)', odd: oddF1_m15 },
      { pick: 'f2_p15', label: 'Фора 2 (+1.5)', shortLabel: 'Ф2 (+1.5)', odd: oddF2_p15 },
    ]),
    mk('hcp_p10', 'main', 'Фора (+1.0 / -1.0)', 'Возврат при победе гостей в 1 мяч', [
      { pick: 'f1_p10', label: 'Фора 1 (+1.0)', shortLabel: 'Ф1 (+1.0)', odd: oddF1_p10 },
      { pick: 'f2_m10', label: 'Фора 2 (-1.0)', shortLabel: 'Ф2 (-1.0)', odd: oddF2_m10 },
    ]),
    mk('hcp_p15', 'main', 'Фора (+1.5 / -1.5)', 'Удержание хозяев или победа гостей в 2+', [
      { pick: 'f1_p15', label: 'Фора 1 (+1.5)', shortLabel: 'Ф1 (+1.5)', odd: oddF1_p15 },
      { pick: 'f2_m15', label: 'Фора 2 (-1.5)', shortLabel: 'Ф2 (-1.5)', odd: oddF2_m15 },
    ]),
    mk('total_1_5', 'main', 'Тотал 1.5', 'Суммарно голов в матче', [
      { pick: 'over_1_5', label: 'Тотал больше 1.5', shortLabel: 'ТБ 1.5', odd: oddO15 },
      { pick: 'under_1_5', label: 'Тотал меньше 1.5', shortLabel: 'ТМ 1.5', odd: oddU15 },
    ]),
    mk('total_2_0', 'main', 'Тотал 2.0', 'Возврат при ровно 2 голах', [
      { pick: 'over_2_0', label: 'Тотал больше 2.0', shortLabel: 'ТБ 2.0', odd: oddO20 },
      { pick: 'under_2_0', label: 'Тотал меньше 2.0', shortLabel: 'ТМ 2.0', odd: oddU20 },
    ]),
    mk('total_goals', 'main', 'Тотал 2.5', 'Основной тотал матча', [
      { pick: 'over_2_5', label: 'Тотал больше 2.5', shortLabel: 'ТБ 2.5', odd: oddO25 },
      { pick: 'under_2_5', label: 'Тотал меньше 2.5', shortLabel: 'ТМ 2.5', odd: oddU25 },
    ]),
    mk('total_3_0', 'main', 'Тотал 3.0', 'Возврат при ровно 3 голах', [
      { pick: 'over_3_0', label: 'Тотал больше 3.0', shortLabel: 'ТБ 3.0', odd: oddO30 },
      { pick: 'under_3_0', label: 'Тотал меньше 3.0', shortLabel: 'ТМ 3.0', odd: oddU30 },
    ]),
    mk('total_3_5', 'main', 'Тотал 3.5', 'Верховой / низовой матч', [
      { pick: 'over_3_5', label: 'Тотал больше 3.5', shortLabel: 'ТБ 3.5', odd: oddO35 },
      { pick: 'under_3_5', label: 'Тотал меньше 3.5', shortLabel: 'ТМ 3.5', odd: oddU35 },
    ]),
    mk('btts', 'main', 'Обе забьют', 'Голы обеих команд', [
      { pick: 'yes', label: 'Обе забьют: Да', shortLabel: 'ОЗ Да', odd: oddBttsY },
      { pick: 'no', label: 'Обе забьют: Нет', shortLabel: 'ОЗ Нет', odd: oddBttsN },
    ]),

    // Goals & Combos
    mk('it1_0_5', 'goals', `ИТ ${homeNm} 0.5`, 'Индивидуальный тотал хозяев', [
      { pick: 'over_0_5', label: `ИТ1 Б 0.5 (${homeNm})`, shortLabel: 'ИТ1 Б 0.5', odd: oddIt1_05o },
      { pick: 'under_0_5', label: `ИТ1 М 0.5 (${homeNm})`, shortLabel: 'ИТ1 М 0.5', odd: oddIt1_05u },
    ]),
    mk('it1_1_5', 'goals', `ИТ ${homeNm} 1.5`, '2+ гола хозяев', [
      { pick: 'over_1_5', label: `ИТ1 Б 1.5 (${homeNm})`, shortLabel: 'ИТ1 Б 1.5', odd: oddIt1_15o },
      { pick: 'under_1_5', label: `ИТ1 М 1.5 (${homeNm})`, shortLabel: 'ИТ1 М 1.5', odd: oddIt1_15u },
    ]),
    mk('it2_0_5', 'goals', `ИТ ${awayNm} 0.5`, 'Индивидуальный тотал гостей', [
      { pick: 'over_0_5', label: `ИТ2 Б 0.5 (${awayNm})`, shortLabel: 'ИТ2 Б 0.5', odd: oddIt2_05o },
      { pick: 'under_0_5', label: `ИТ2 М 0.5 (${awayNm})`, shortLabel: 'ИТ2 М 0.5', odd: oddIt2_05u },
    ]),
    mk('it2_1_5', 'goals', `ИТ ${awayNm} 1.5`, '2+ гола гостей', [
      { pick: 'over_1_5', label: `ИТ2 Б 1.5 (${awayNm})`, shortLabel: 'ИТ2 Б 1.5', odd: oddIt2_15o },
      { pick: 'under_1_5', label: `ИТ2 М 1.5 (${awayNm})`, shortLabel: 'ИТ2 М 1.5', odd: oddIt2_15u },
    ]),
    mk('first_goal', 'goals', 'Первый гол в матче', 'Кто откроет счёт', [
      { pick: 'home', label: `Первый гол: ${homeNm}`, shortLabel: '1-й К1', odd: oddFgH },
      { pick: 'none', label: 'Голов не будет (0:0)', shortLabel: 'Без голов', odd: oddFgNone },
      { pick: 'away', label: `Первый гол: ${awayNm}`, shortLabel: '1-й К2', odd: oddFgA },
    ]),
    mk('both_halves_goal', 'goals', 'Голы в обоих таймах', 'Хотя бы по 1 голу в каждом тайме', [
      { pick: 'yes', label: 'Голы в обоих таймах: Да', shortLabel: 'Оба 1Т/2Т Да', odd: oddBothHalvesY },
      { pick: 'no', label: 'Голы в обоих таймах: Нет', shortLabel: 'Оба 1Т/2Т Нет', odd: oddBothHalvesN },
    ]),
    mk('combo_w_total', 'goals', 'Исход + Тотал', 'Комбинированные ставки', [
      { pick: '1_over15', label: 'П1 и ТБ 1.5', shortLabel: 'П1 и ТБ 1.5', odd: oddFromProb(p1_o15, 1.075, 1.05, 3.0) },
      { pick: '1_over25', label: 'П1 и ТБ 2.5', shortLabel: 'П1 и ТБ 2.5', odd: oddFromProb(p1_o25, 1.075, 1.05, 3.0) },
      { pick: '1_under25', label: 'П1 и ТМ 2.5', shortLabel: 'П1 и ТМ 2.5', odd: oddFromProb(p1_u25, 1.075, 1.05, 3.0) },
      { pick: '2_over15', label: 'П2 и ТБ 1.5', shortLabel: 'П2 и ТБ 1.5', odd: oddFromProb(p2_o15, 1.075, 1.05, 3.0) },
      { pick: '2_over25', label: 'П2 и ТБ 2.5', shortLabel: 'П2 и ТБ 2.5', odd: oddFromProb(p2_o25, 1.075, 1.05, 3.0) },
      { pick: '2_under25', label: 'П2 и ТМ 2.5', shortLabel: 'П2 и ТМ 2.5', odd: oddFromProb(p2_u25, 1.075, 1.05, 3.0) },
      { pick: '1x_over15', label: '1Х и ТБ 1.5', shortLabel: '1Х и ТБ 1.5', odd: oddFromProb(p1x_o15, 1.07, 1.04, 3.0) },
      { pick: 'x2_over15', label: 'Х2 и ТБ 1.5', shortLabel: 'Х2 и ТБ 1.5', odd: oddFromProb(px2_o15, 1.07, 1.04, 3.0) },
      { pick: 'x_under25', label: 'Ничья и ТМ 2.5', shortLabel: 'Х и ТМ 2.5', odd: oddFromProb(px_u25, 1.075, 1.05, 3.0) },
    ]),
    mk('combo_w_btts', 'goals', 'Исход + Обе забьют', 'Победа/ничья и голы команд', [
      { pick: '1_btts_y', label: 'П1 и ОЗ — Да', shortLabel: 'П1 и ОЗ Да', odd: oddFromProb(p1_by, 1.075, 1.05, 3.0) },
      { pick: '1_btts_n', label: 'П1 и ОЗ — Нет', shortLabel: 'П1 и ОЗ Нет', odd: oddFromProb(p1_bn, 1.075, 1.05, 3.0) },
      { pick: '2_btts_y', label: 'П2 и ОЗ — Да', shortLabel: 'П2 и ОЗ Да', odd: oddFromProb(p2_by, 1.075, 1.05, 3.0) },
      { pick: '2_btts_n', label: 'П2 и ОЗ — Нет', shortLabel: 'П2 и ОЗ Нет', odd: oddFromProb(p2_bn, 1.075, 1.05, 3.0) },
      { pick: '1x_btts_y', label: '1Х и ОЗ — Да', shortLabel: '1Х и ОЗ Да', odd: oddFromProb(p1x_by, 1.07, 1.04, 3.0) },
      { pick: 'x2_btts_y', label: 'Х2 и ОЗ — Да', shortLabel: 'Х2 и ОЗ Да', odd: oddFromProb(px2_by, 1.07, 1.04, 3.0) },
    ]),

    // Halves
    mk('ht_outcome', 'halves', '1-й тайм: Исход', 'Счёт к перерыву', [
      { pick: '1', label: '1-й тайм: П1', shortLabel: '1Т П1', odd: oddHt1 },
      { pick: 'X', label: '1-й тайм: Ничья', shortLabel: '1Т Х', odd: oddHtX },
      { pick: '2', label: '1-й тайм: П2', shortLabel: '1Т П2', odd: oddHt2 },
    ]),
    mk('ht_total_0_5', 'halves', '1-й тайм: Тотал 0.5', 'Забитые мячи в 1-м тайме', [
      { pick: 'over_0_5', label: '1Т Тотал больше 0.5', shortLabel: '1Т ТБ 0.5', odd: oddHtO05 },
      { pick: 'under_0_5', label: '1Т Тотал меньше 0.5', shortLabel: '1Т ТМ 0.5', odd: oddHtU05 },
    ]),
    mk('ht_total_1_5', 'halves', '1-й тайм: Тотал 1.5', 'Результативность 1-го тайма', [
      { pick: 'over_1_5', label: '1Т Тотал больше 1.5', shortLabel: '1Т ТБ 1.5', odd: oddHtO15 },
      { pick: 'under_1_5', label: '1Т Тотал меньше 1.5', shortLabel: '1Т ТМ 1.5', odd: oddHtU15 },
    ]),
    mk('ht_ft', 'halves', 'Тайм / Матч', 'Итог 1-го тайма и итоговый результат', [
      { pick: '1_1', label: 'Тайм/Матч: П1 / П1', shortLabel: 'П1/П1', odd: oddFromProb(htFtProbs['1_1'], 1.10, 1.08, 3.0) },
      { pick: 'X_1', label: 'Тайм/Матч: Х / П1', shortLabel: 'Х/П1', odd: oddFromProb(htFtProbs['X_1'], 1.10, 1.10, 3.0) },
      { pick: '2_1', label: 'Тайм/Матч: П2 / П1', shortLabel: 'П2/П1', odd: oddFromProb(htFtProbs['2_1'], 1.12, 1.15, 3.0) },
      { pick: '1_X', label: 'Тайм/Матч: П1 / Х', shortLabel: 'П1/Х', odd: oddFromProb(htFtProbs['1_X'], 1.10, 1.12, 3.0) },
      { pick: 'X_X', label: 'Тайм/Матч: Х / Х', shortLabel: 'Х/Х', odd: oddFromProb(htFtProbs['X_X'], 1.10, 1.10, 3.0) },
      { pick: '2_X', label: 'Тайм/Матч: П2 / Х', shortLabel: 'П2/Х', odd: oddFromProb(htFtProbs['2_X'], 1.10, 1.12, 3.0) },
      { pick: '1_2', label: 'Тайм/Матч: П1 / П2', shortLabel: 'П1/П2', odd: oddFromProb(htFtProbs['1_2'], 1.12, 1.15, 3.0) },
      { pick: 'X_2', label: 'Тайм/Матч: Х / П2', shortLabel: 'Х/П2', odd: oddFromProb(htFtProbs['X_2'], 1.10, 1.10, 3.0) },
      { pick: '2_2', label: 'Тайм/Матч: П2 / П2', shortLabel: 'П2/П2', odd: oddFromProb(htFtProbs['2_2'], 1.10, 1.08, 3.0) },
    ]),

    // Stats & Events
    mk('corners', 'stats', 'Угловые: Тотал 8.5', 'Подачи с угла поля', [
      { pick: 'over_8_5', label: 'Угловых больше 8.5', shortLabel: 'Угл Б 8.5', odd: oddCoO85 },
      { pick: 'under_8_5', label: 'Угловых меньше 8.5', shortLabel: 'Угл М 8.5', odd: oddCoU85 },
    ]),
    mk('corners_9_5', 'stats', 'Угловые: Тотал 9.5', 'Повышенный тотал угловых', [
      { pick: 'over_9_5', label: 'Угловых больше 9.5', shortLabel: 'Угл Б 9.5', odd: oddCoO95 },
      { pick: 'under_9_5', label: 'Угловых меньше 9.5', shortLabel: 'Угл М 9.5', odd: oddCoU95 },
    ]),
    mk('corners_outcome', 'stats', 'Угловые: Исход', 'Кто подаст больше угловых', [
      { pick: '1', label: `Угловые: П1 (${homeNm})`, shortLabel: 'Угл П1', odd: oddCo1 },
      { pick: 'X', label: 'Угловые: Ничья', shortLabel: 'Угл Х', odd: oddCoX },
      { pick: '2', label: `Угловые: П2 (${awayNm})`, shortLabel: 'Угл П2', odd: oddCo2 },
    ]),
    mk('yellow_cards', 'stats', 'Жёлтые карточки: Тотал 3.5', 'Всего предупреждений', [
      { pick: 'over_3_5', label: 'ЖК больше 3.5', shortLabel: 'ЖК Б 3.5', odd: oddYcO35 },
      { pick: 'under_3_5', label: 'ЖК меньше 3.5', shortLabel: 'ЖК М 3.5', odd: oddYcU35 },
    ]),
    mk('yc_4_5', 'stats', 'Жёлтые карточки: Тотал 4.5', 'Жёсткость матча и судьи', [
      { pick: 'over_4_5', label: 'ЖК больше 4.5', shortLabel: 'ЖК Б 4.5', odd: oddYcO45 },
      { pick: 'under_4_5', label: 'ЖК меньше 4.5', shortLabel: 'ЖК М 4.5', odd: oddYcU45 },
    ]),
    mk('sot_7_5', 'stats', 'Удары в створ: Тотал 7.5', 'Удары в створ ворот', [
      { pick: 'over_7_5', label: 'Удары в створ больше 7.5', shortLabel: 'Створ Б 7.5', odd: oddSotO75 },
      { pick: 'under_7_5', label: 'Удары в створ меньше 7.5', shortLabel: 'Створ М 7.5', odd: oddSotU75 },
    ]),
    mk('sot_9_5', 'stats', 'Удары в створ: Тотал 9.5', 'Высокая острота у ворот', [
      { pick: 'over_9_5', label: 'Удары в створ больше 9.5', shortLabel: 'Створ Б 9.5', odd: oddSotO95 },
      { pick: 'under_9_5', label: 'Удары в створ меньше 9.5', shortLabel: 'Створ М 9.5', odd: oddSotU95 },
    ]),
    mk('fouls_21_5', 'stats', 'Фолы: Тотал 21.5', 'Суммарно нарушений правил', [
      { pick: 'over_21_5', label: 'Фолов больше 21.5', shortLabel: 'Фолы Б 21.5', odd: oddFoO215 },
      { pick: 'under_21_5', label: 'Фолов меньше 21.5', shortLabel: 'Фолы М 21.5', odd: oddFoU215 },
    ]),
    mk('penalty_yn', 'stats', 'Пенальти в матче', 'Назначение 11-метрового', [
      { pick: 'yes', label: 'Пенальти: Да', shortLabel: 'Пенальти Да', odd: oddPenY },
      { pick: 'no', label: 'Пенальти: Нет', shortLabel: 'Пенальти Нет', odd: oddPenN },
    ]),
    mk('red_yn', 'stats', 'Удаление (КК) в матче', 'Красная карточка любому игроку', [
      { pick: 'yes', label: 'Удаление (КК): Да', shortLabel: 'КК Да', odd: oddRedY },
      { pick: 'no', label: 'Удаление (КК): Нет', shortLabel: 'КК Нет', odd: oddRedN },
    ]),
    mk('goal_75_yn', 'stats', 'Гол на 75+ минуте', 'Забитый мяч в концовке', [
      { pick: 'yes', label: 'Гол на 75+ мин: Да', shortLabel: 'Гол 75+ Да', odd: oddLateY },
      { pick: 'no', label: 'Гол на 75+ мин: Нет', shortLabel: 'Гол 75+ Нет', odd: oddLateN },
    ]),
    {
      id: 'exact_score',
      group: 'exact',
      title: 'Точный счёт',
      subtitle: 'Итоговый счёт матча',
      options: [{ pick: 'exact', label: 'Точный счёт', shortLabel: 'Точн. счёт', odd: quickScores[0]?.odd || 1.48, basePts: 2 }],
    },
  ];

  return {
    markets,
    quickScores,
    exactMatrix,
    calcExactOdd,
    expectedGoals: { home: Math.round(lambdaH * 100) / 100, away: Math.round(lambdaA * 100) / 100 },
    probs: {
      p1: Math.round(p1 * 1000) / 10,
      pX: Math.round(pX * 1000) / 10,
      p2: Math.round(p2 * 1000) / 10,
    },
    refereeName: refName,
  };
}


function extractFixtureMatchSummary(ctx: AdServerContext, f: any) {
  const hg = Number(f.hg);
  const ag = Number(f.ag);
  const st = f.st || null;
  const matchObj = ctx.getMatch ? ctx.getMatch(f.id) : null;
  const events: any[] = Array.isArray(matchObj?.events) ? matchObj.events : [];
  const hasStats = !!(st && st.teams && st.teams.home && st.teams.away);
  const hasEvents = events.length > 0;

  let totalYc: number | null = null;
  let totalCorners: number | null = null;
  let homeCorners: number | null = null;
  let awayCorners: number | null = null;
  let totalSot: number | null = null;
  let totalFouls: number | null = null;
  let totalPenalties: number | null = null;
  let totalRed: number | null = null;
  let lateGoal75: boolean | null = null;
  let htH: number | null = null;
  let htA: number | null = null;
  let htDraw: boolean | null = null;
  let firstGoalSide: 'home' | 'away' | 'none' | null = null;

  if (hasStats) {
    totalYc = Number(st.teams.home.yc || 0) + Number(st.teams.away.yc || 0);
    homeCorners = Number(st.teams.home.co || 0);
    awayCorners = Number(st.teams.away.co || 0);
    totalCorners = homeCorners + awayCorners;
    totalSot = Number(st.teams.home.sot || 0) + Number(st.teams.away.sot || 0);
    totalFouls = Number(st.teams.home.fo || 0) + Number(st.teams.away.fo || 0);
    totalPenalties = Number(st.teams.home.penF || 0) + Number(st.teams.away.penF || 0);
    totalRed = Number(st.teams.home.rc || 0) + Number(st.teams.away.rc || 0);
  } else if (hasEvents) {
    totalYc = events.filter((e) => e.type === 'yellow').length;
    homeCorners = events.filter((e) => e.type === 'corner' && e.team === 'home').length;
    awayCorners = events.filter((e) => e.type === 'corner' && e.team === 'away').length;
    totalCorners = homeCorners + awayCorners;
    totalSot = events.filter((e) => e.type === 'goal' || e.type === 'save').length;
    totalFouls = events.filter((e) => e.type === 'foul').length;
    totalPenalties = events.filter((e) => e.type === 'penalty').length;
    totalRed = events.filter((e) => e.type === 'red').length;
  }

  if (typeof f.lateGoal75 === 'boolean') {
    lateGoal75 = f.lateGoal75;
  } else if (hasEvents) {
    lateGoal75 = events.some((e) => (e.type === 'goal' || e.type === 'own_goal') && Number(e.min || 0) >= 75);
  }

  if (Array.isArray(f.ht) && f.ht.length >= 2) {
    htH = Number(f.ht[0]);
    htA = Number(f.ht[1]);
    htDraw = htH === htA;
  } else if (hasEvents) {
    let h1 = 0;
    let a1 = 0;
    for (const ev of events) {
      if (ev.type === 'halftime') break;
      if (Number(ev.min || 0) > 45 && !events.some((x) => x.type === 'halftime')) break;
      if (ev.type === 'goal' || ev.type === 'own_goal') {
        if (ev.team === 'home') h1++;
        else if (ev.team === 'away') a1++;
      }
    }
    htH = h1;
    htA = a1;
    htDraw = h1 === a1;
  }

  if (hg === 0 && ag === 0) {
    firstGoalSide = 'none';
  } else if (hasEvents) {
    const fg = events.find((e) => e.type === 'goal' || e.type === 'own_goal');
    if (fg && (fg.team === 'home' || fg.team === 'away')) firstGoalSide = fg.team;
  }

  return {
    hg,
    ag,
    htH,
    htA,
    htDraw,
    firstGoalSide,
    totalYc,
    totalCorners,
    homeCorners,
    awayCorners,
    totalSot,
    totalFouls,
    totalPenalties,
    totalRed,
    lateGoal75,
    hasStats,
  };
}

export function settlePredictionsForFixture(ctx: AdServerContext, f: any): number {
  if (!f || f.status !== 'done') return 0;
  const db = ctx.getDb();
  if (!Array.isArray(db.predictions) || !db.predictions.length) return 0;
  const hg = Number(f.hg);
  const ag = Number(f.ag);
  if (!Number.isFinite(hg) || !Number.isFinite(ag)) return 0;
  const sum = extractFixtureMatchSummary(ctx, f);
  const actual: '1' | 'X' | '2' = hg > ag ? '1' : hg < ag ? '2' : 'X';
  const tot = hg + ag;
  const diffG = hg - ag;
  const bothScored = hg > 0 && ag > 0;

  let settledCount = 0;
  const nowIso = new Date().toISOString();

  const detailBits: string[] = [`${hg}:${ag}`];
  if (sum.htH !== null && sum.htA !== null) detailBits.push(`1Т ${sum.htH}:${sum.htA}`);
  if (sum.totalYc !== null) detailBits.push(`ЖК ${sum.totalYc}`);
  if (sum.totalCorners !== null) detailBits.push(`Угл ${sum.totalCorners}`);
  if (sum.totalSot !== null) detailBits.push(`Створ ${sum.totalSot}`);
  if (sum.totalPenalties !== null && sum.totalPenalties > 0) detailBits.push(`Пен ${sum.totalPenalties}`);
  if (sum.totalRed !== null && sum.totalRed > 0) detailBits.push(`КК ${sum.totalRed}`);
  const statSummaryText = detailBits.join(' · ');

  for (const p of db.predictions) {
    if (p.fixtureId !== f.id || p.status !== 'pending') continue;
    const stake = Math.max(1, Number(p.stake || 1));
    const market = String(p.market || 'outcome');
    const found = findMarketOption(market, p.pick);
    const odd = Number(p.odd || found?.option.odd || 1.35);
    const basePts = Number(p.basePts || Math.max(1, Math.round(odd * 1.5)) || found?.option.basePts || 3);

    let outcomeState: 'won' | 'lost' | 'void' = 'lost';
    let exactBonus = false;

    if (market === 'outcome') {
      outcomeState = p.pick === actual ? 'won' : 'lost';
      if (
        outcomeState === 'won' &&
        p.exactHome !== null &&
        p.exactHome !== undefined &&
        p.exactAway !== null &&
        p.exactAway !== undefined &&
        Number(p.exactHome) === hg &&
        Number(p.exactAway) === ag
      ) {
        exactBonus = true;
      }
    } else if (market === 'double_chance') {
      const ok =
        (p.pick === '1X' && (actual === '1' || actual === 'X')) ||
        (p.pick === '12' && (actual === '1' || actual === '2')) ||
        (p.pick === 'X2' && (actual === 'X' || actual === '2'));
      outcomeState = ok ? 'won' : 'lost';
    } else if (market === 'hcp_0') {
      if (diffG === 0) outcomeState = 'void';
      else outcomeState = p.pick === 'f1_0' ? (diffG > 0 ? 'won' : 'lost') : (diffG < 0 ? 'won' : 'lost');
    } else if (market === 'hcp_m10') {
      if (diffG === 1) outcomeState = 'void';
      else outcomeState = p.pick === 'f1_m10' ? (diffG >= 2 ? 'won' : 'lost') : (diffG <= 0 ? 'won' : 'lost');
    } else if (market === 'hcp_m15') {
      outcomeState = p.pick === 'f1_m15' ? (diffG >= 2 ? 'won' : 'lost') : (diffG <= 1 ? 'won' : 'lost');
    } else if (market === 'hcp_p10') {
      if (diffG === -1) outcomeState = 'void';
      else outcomeState = p.pick === 'f1_p10' ? (diffG >= 0 ? 'won' : 'lost') : (diffG <= -2 ? 'won' : 'lost');
    } else if (market === 'hcp_p15') {
      outcomeState = p.pick === 'f1_p15' ? (diffG >= -1 ? 'won' : 'lost') : (diffG <= -2 ? 'won' : 'lost');
    } else if (market === 'total_1_5') {
      outcomeState = p.pick === 'over_1_5' ? (tot >= 2 ? 'won' : 'lost') : (tot <= 1 ? 'won' : 'lost');
    } else if (market === 'total_2_0') {
      if (tot === 2) outcomeState = 'void';
      else outcomeState = p.pick === 'over_2_0' ? (tot >= 3 ? 'won' : 'lost') : (tot <= 1 ? 'won' : 'lost');
    } else if (market === 'total_goals') {
      outcomeState = p.pick === 'over_2_5' ? (tot >= 3 ? 'won' : 'lost') : (tot <= 2 ? 'won' : 'lost');
    } else if (market === 'total_3_0') {
      if (tot === 3) outcomeState = 'void';
      else outcomeState = p.pick === 'over_3_0' ? (tot >= 4 ? 'won' : 'lost') : (tot <= 2 ? 'won' : 'lost');
    } else if (market === 'total_3_5') {
      outcomeState = p.pick === 'over_3_5' ? (tot >= 4 ? 'won' : 'lost') : (tot <= 3 ? 'won' : 'lost');
    } else if (market === 'btts') {
      outcomeState = p.pick === 'yes' ? (bothScored ? 'won' : 'lost') : (!bothScored ? 'won' : 'lost');
    } else if (market === 'it1_0_5') {
      outcomeState = p.pick === 'over_0_5' ? (hg >= 1 ? 'won' : 'lost') : (hg === 0 ? 'won' : 'lost');
    } else if (market === 'it1_1_5') {
      outcomeState = p.pick === 'over_1_5' ? (hg >= 2 ? 'won' : 'lost') : (hg <= 1 ? 'won' : 'lost');
    } else if (market === 'it2_0_5') {
      outcomeState = p.pick === 'over_0_5' ? (ag >= 1 ? 'won' : 'lost') : (ag === 0 ? 'won' : 'lost');
    } else if (market === 'it2_1_5') {
      outcomeState = p.pick === 'over_1_5' ? (ag >= 2 ? 'won' : 'lost') : (ag <= 1 ? 'won' : 'lost');
    } else if (market === 'first_goal') {
      outcomeState = sum.firstGoalSide === null ? 'void' : (p.pick === sum.firstGoalSide ? 'won' : 'lost');
    } else if (market === 'both_halves_goal') {
      if (sum.htH === null || sum.htA === null) outcomeState = 'void';
      else {
        const g1 = sum.htH + sum.htA;
        const g2 = Math.max(0, (hg - sum.htH) + (ag - sum.htA));
        const ok = g1 >= 1 && g2 >= 1;
        outcomeState = p.pick === 'yes' ? (ok ? 'won' : 'lost') : (!ok ? 'won' : 'lost');
      }
    } else if (market === 'combo_w_total') {
      const checks: Record<string, boolean> = {
        '1_over15': actual === '1' && tot >= 2,
        '1_over25': actual === '1' && tot >= 3,
        '1_under25': actual === '1' && tot <= 2,
        '2_over15': actual === '2' && tot >= 2,
        '2_over25': actual === '2' && tot >= 3,
        '2_under25': actual === '2' && tot <= 2,
        '1x_over15': (actual === '1' || actual === 'X') && tot >= 2,
        'x2_over15': (actual === 'X' || actual === '2') && tot >= 2,
        'x_under25': actual === 'X' && tot <= 2,
      };
      outcomeState = checks[p.pick] ? 'won' : 'lost';
    } else if (market === 'combo_w_btts') {
      const checks: Record<string, boolean> = {
        '1_btts_y': actual === '1' && bothScored,
        '1_btts_n': actual === '1' && !bothScored,
        '2_btts_y': actual === '2' && bothScored,
        '2_btts_n': actual === '2' && !bothScored,
        '1x_btts_y': (actual === '1' || actual === 'X') && bothScored,
        'x2_btts_y': (actual === 'X' || actual === '2') && bothScored,
      };
      outcomeState = checks[p.pick] ? 'won' : 'lost';
    } else if (market === 'ht_outcome') {
      if (sum.htH === null || sum.htA === null) outcomeState = 'void';
      else {
        const htActual = sum.htH > sum.htA ? '1' : sum.htH < sum.htA ? '2' : 'X';
        outcomeState = p.pick === htActual ? 'won' : 'lost';
      }
    } else if (market === 'ht_total_0_5') {
      if (sum.htH === null || sum.htA === null) outcomeState = 'void';
      else {
        const htTot = sum.htH + sum.htA;
        outcomeState = p.pick === 'over_0_5' ? (htTot >= 1 ? 'won' : 'lost') : (htTot === 0 ? 'won' : 'lost');
      }
    } else if (market === 'ht_total_1_5') {
      if (sum.htH === null || sum.htA === null) outcomeState = 'void';
      else {
        const htTot = sum.htH + sum.htA;
        outcomeState = p.pick === 'over_1_5' ? (htTot >= 2 ? 'won' : 'lost') : (htTot <= 1 ? 'won' : 'lost');
      }
    } else if (market === 'ht_ft') {
      if (sum.htH === null || sum.htA === null) outcomeState = 'void';
      else {
        const htActual = sum.htH > sum.htA ? '1' : sum.htH < sum.htA ? '2' : 'X';
        outcomeState = p.pick === `${htActual}_${actual}` ? 'won' : 'lost';
      }
    } else if (market === 'exact_score') {
      const eh = Number(p.exactHome);
      const ea = Number(p.exactAway);
      outcomeState = Number.isFinite(eh) && Number.isFinite(ea) && eh === hg && ea === ag ? 'won' : 'lost';
    } else if (market === 'yellow_cards') {
      if (sum.totalYc === null) outcomeState = 'void';
      else outcomeState = p.pick === 'over_3_5' ? (sum.totalYc >= 4 ? 'won' : 'lost') : (sum.totalYc <= 3 ? 'won' : 'lost');
    } else if (market === 'yc_4_5') {
      if (sum.totalYc === null) outcomeState = 'void';
      else outcomeState = p.pick === 'over_4_5' ? (sum.totalYc >= 5 ? 'won' : 'lost') : (sum.totalYc <= 4 ? 'won' : 'lost');
    } else if (market === 'corners') {
      if (sum.totalCorners === null) outcomeState = 'void';
      else outcomeState = p.pick === 'over_8_5' ? (sum.totalCorners >= 9 ? 'won' : 'lost') : (sum.totalCorners <= 8 ? 'won' : 'lost');
    } else if (market === 'corners_9_5') {
      if (sum.totalCorners === null) outcomeState = 'void';
      else outcomeState = p.pick === 'over_9_5' ? (sum.totalCorners >= 10 ? 'won' : 'lost') : (sum.totalCorners <= 9 ? 'won' : 'lost');
    } else if (market === 'corners_outcome') {
      if (sum.homeCorners === null || sum.awayCorners === null) outcomeState = 'void';
      else {
        const coAct = sum.homeCorners > sum.awayCorners ? '1' : sum.homeCorners < sum.awayCorners ? '2' : 'X';
        outcomeState = p.pick === coAct ? 'won' : 'lost';
      }
    } else if (market === 'sot_7_5') {
      if (sum.totalSot === null) outcomeState = 'void';
      else outcomeState = p.pick === 'over_7_5' ? (sum.totalSot >= 8 ? 'won' : 'lost') : (sum.totalSot <= 7 ? 'won' : 'lost');
    } else if (market === 'sot_9_5') {
      if (sum.totalSot === null) outcomeState = 'void';
      else outcomeState = p.pick === 'over_9_5' ? (sum.totalSot >= 10 ? 'won' : 'lost') : (sum.totalSot <= 9 ? 'won' : 'lost');
    } else if (market === 'fouls_21_5') {
      if (sum.totalFouls === null) outcomeState = 'void';
      else outcomeState = p.pick === 'over_21_5' ? (sum.totalFouls >= 22 ? 'won' : 'lost') : (sum.totalFouls <= 21 ? 'won' : 'lost');
    } else if (market === 'penalty_yn') {
      if (sum.totalPenalties === null) outcomeState = 'void';
      else outcomeState = p.pick === 'yes' ? (sum.totalPenalties > 0 ? 'won' : 'lost') : (sum.totalPenalties === 0 ? 'won' : 'lost');
    } else if (market === 'red_yn') {
      if (sum.totalRed === null) outcomeState = 'void';
      else outcomeState = p.pick === 'yes' ? (sum.totalRed > 0 ? 'won' : 'lost') : (sum.totalRed === 0 ? 'won' : 'lost');
    } else if (market === 'goal_75_yn') {
      if (sum.lateGoal75 === null) outcomeState = 'void';
      else outcomeState = p.pick === 'yes' ? (sum.lateGoal75 ? 'won' : 'lost') : (!sum.lateGoal75 ? 'won' : 'lost');
    } else if (market === 'specials') {
      if (p.pick === 'penalty_yes') {
        outcomeState = sum.totalPenalties === null ? 'void' : sum.totalPenalties > 0 ? 'won' : 'lost';
      } else if (p.pick === 'red_yes') {
        outcomeState = sum.totalRed === null ? 'void' : sum.totalRed > 0 ? 'won' : 'lost';
      } else if (p.pick === 'goal_75_plus') {
        outcomeState = sum.lateGoal75 === null ? 'void' : sum.lateGoal75 ? 'won' : 'lost';
      } else if (p.pick === 'ht_draw') {
        outcomeState = sum.htDraw === null ? 'void' : sum.htDraw ? 'won' : 'lost';
      }
    }

    p.status = outcomeState;
    p.actualOutcome = actual;
    p.actualScore = `${hg}:${ag}`;
    p.statSummary = statSummaryText;
    p.settledAt = nowIso;

    const motBonus = ctx.getMatchOfTheTourInfo?.(f)?.isMatchOfTheTour ? 2 : 0;
    if (outcomeState === 'won') {
      const pts = Math.max(1, Math.round(stake * odd * 1.5)) + (exactBonus ? 5 : 0) + motBonus;
      const coinsBack = roundCoins(stake * odd) + (exactBonus ? 2 : 0);
      p.pointsAwarded = pts;
      p.motBonusAwarded = motBonus;
      p.coinsWon = coinsBack;
      p.exactHit = exactBonus || market === 'exact_score';
      const w = ensureWallet(db, p.actorKey);
      w.coins = roundCoins(Number(w.coins || 0) + coinsBack);
      w.totalEarnedCoins = roundCoins(Number(w.totalEarnedCoins || 0) + coinsBack);
    } else if (outcomeState === 'void') {
      p.pointsAwarded = 0;
      p.motBonusAwarded = 0;
      p.coinsWon = roundCoins(stake);
      p.exactHit = false;
      const w = ensureWallet(db, p.actorKey);
      w.coins = roundCoins(Number(w.coins || 0) + stake);
    } else {
      p.pointsAwarded = 0;
      p.motBonusAwarded = 0;
      p.coinsWon = 0;
      p.exactHit = false;
    }
    settledCount++;
  }
  return settledCount;
}

function familyTierRankForLeaderboard(tm: any): number {
  if (!tm) return 999;
  const compOrder: Record<string, number> = {
    rpl: 0,
    fnl: 1,
    '2la_gold': 2,
    '2la_silver': 3,
    '2lb_1': 4,
    '2lb_2': 4,
    '2lb_3': 4,
    '2lb_4': 4,
    media: 5,
    media_div2: 6,
  };
  const cRank = compOrder[tm.comp] ?? 8;
  const nm = String(tm.name || '').trim();
  const isRes = !!tm.parentTeamId || isReserveOrYouthName(nm);
  const subRank = !isRes ? 0 : /(?:-2| 2)(?:\s|$)/i.test(nm) ? 1 : /(?:-3| 3)(?:\s|$)/i.test(nm) ? 2 : 3;
  return (isRes ? 20 : 0) + subRank * 10 + cRank;
}

function clubFamilyTeamIds(ctx: AdServerContext, teamId: string): string[] {
  const db = ctx.getDb();
  const teams = Array.isArray(db.teams) ? db.teams : [];
  const startTeam = ctx.team(teamId);
  if (!startTeam) return [teamId];
  const visited = new Set<string>([teamId]);
  const queue: string[] = [teamId];
  while (queue.length) {
    const curId = queue.shift()!;
    const cur = ctx.team(curId);
    if (!cur) continue;
    const nameKeys = new Set(familyNamesOf(cur.name).map((n) => n.trim().toLowerCase()));
    for (const x of teams) {
      if (!x || !x.id || visited.has(x.id)) continue;
      const xKey = String(x.name || '').trim().toLowerCase();
      const byName = nameKeys.has(xKey);
      const byParent =
        (x.parentTeamId && x.parentTeamId === cur.id) ||
        (cur.parentTeamId && cur.parentTeamId === x.id) ||
        (cur.parentTeamId && x.parentTeamId && cur.parentTeamId === x.parentTeamId);
      if (byName || byParent) {
        visited.add(x.id);
        queue.push(x.id);
      }
    }
  }
  return [...visited].sort((a, b) => {
    const ta = ctx.team(a);
    const tb = ctx.team(b);
    const diff = familyTierRankForLeaderboard(ta) - familyTierRankForLeaderboard(tb);
    if (diff !== 0) return diff;
    return String(ta?.name || '').localeCompare(String(tb?.name || ''), 'ru');
  });
}

export function computePredictionLeaderboard(ctx: AdServerContext, season: string, filterMembers?: Set<string>) {
  const db = ctx.getDb();
  const preds = (Array.isArray(db.predictions) ? db.predictions : []).filter((p: any) => p.season === season);
  const wallets = db.predictionWallets || {};
  const profiles = db.ownerProfiles || {};
  const tgLinks = db.telegramClubLinks || {};

  // Merge reserve/dubl clubs (e.g. Динамо + Динамо-2) into the main club row when they share an owner or belong to the same club structure
  const activeClubKeys = new Set<string>();
  for (const key of Object.keys(wallets)) {
    if (key.startsWith('club:')) activeClubKeys.add(key);
  }
  for (const key of Object.keys(profiles)) {
    if (key.startsWith('club:')) activeClubKeys.add(key);
  }
  for (const p of preds) {
    if (typeof p?.actorKey === 'string' && p.actorKey.startsWith('club:')) activeClubKeys.add(p.actorKey);
  }
  if (filterMembers) {
    for (const key of filterMembers) {
      if (key.startsWith('club:')) activeClubKeys.add(key);
    }
  }
  for (const tid of Object.values(tgLinks)) {
    if (typeof tid === 'string' && ctx.team(tid)) activeClubKeys.add(`club:${tid}`);
  }

  const clubFamilyCanonicalMap = new Map<string, string>();
  const seenClubFamilyKeys = new Set<string>();
  for (const clubKey of activeClubKeys) {
    if (seenClubFamilyKeys.has(clubKey)) continue;
    const tid = clubKey.slice(5);
    const famIds = clubFamilyTeamIds(ctx, tid);
    const activeFamKeys = famIds.map((id) => `club:${id}`).filter((k) => activeClubKeys.has(k));
    for (const k of activeFamKeys) seenClubFamilyKeys.add(k);
    if (activeFamKeys.length <= 1) continue;
    const mainKey = activeFamKeys[0];
    let groupTg = String(profiles[mainKey]?.telegramId || '').replace(/[^0-9]/g, '');
    for (const k of activeFamKeys.slice(1)) {
      const kTg = String(profiles[k]?.telegramId || '').replace(/[^0-9]/g, '');
      if (groupTg && kTg && groupTg !== kTg) continue;
      if (!groupTg && kTg) groupTg = kTg;
      clubFamilyCanonicalMap.set(k, mainKey);
    }
  }

  // Build canonical identity mapping so a Telegram user with both user:tg_... and club:... (or admin:...) is never duplicated
  const tgIdToClubKey = new Map<string, string>();
  const usernameToClubKey = new Map<string, string>();
  const tgIdToAdminKey = new Map<string, string>();
  const usernameToAdminKey = new Map<string, string>();

  const pickBetterClubKey = (curKey: string | undefined, candKey: string): string => {
    const candCanon = clubFamilyCanonicalMap.get(candKey) || candKey;
    if (!curKey) return candCanon;
    const curCanon = clubFamilyCanonicalMap.get(curKey) || curKey;
    if (curCanon === candCanon) return curCanon;
    const curRank = familyTierRankForLeaderboard(ctx.team(curCanon.slice(5)));
    const candRank = familyTierRankForLeaderboard(ctx.team(candCanon.slice(5)));
    return candRank < curRank ? candCanon : curCanon;
  };

  for (const [tgKey, tid] of Object.entries(tgLinks)) {
    const cleanTg = String(tgKey || '').replace(/^tg_/, '').replace(/[^0-9]/g, '');
    if (cleanTg && typeof tid === 'string' && ctx.team(tid)) {
      tgIdToClubKey.set(cleanTg, pickBetterClubKey(tgIdToClubKey.get(cleanTg), `club:${tid}`));
    }
  }
  for (const [k, p] of Object.entries(profiles) as Array<[string, any]>) {
    if (!p || typeof p !== 'object') continue;
    const tgId = String(p.telegramId || '').replace(/[^0-9]/g, '');
    const uname = String(p.telegramUsername || '').trim().toLowerCase();
    if (k.startsWith('club:')) {
      if (tgId) tgIdToClubKey.set(tgId, pickBetterClubKey(tgIdToClubKey.get(tgId), k));
      if (uname) usernameToClubKey.set(uname, pickBetterClubKey(usernameToClubKey.get(uname), k));
    } else if (k.startsWith('admin:')) {
      if (tgId && !tgIdToAdminKey.has(tgId)) tgIdToAdminKey.set(tgId, k);
      if (uname && !usernameToAdminKey.has(uname)) usernameToAdminKey.set(uname, k);
    }
  }

  const canonicalActorKey = (rawKey: string): string => {
    if (!rawKey) return rawKey;
    if (rawKey.startsWith('club:')) {
      return clubFamilyCanonicalMap.get(rawKey) || rawKey;
    }
    if (rawKey.startsWith('admin:')) return rawKey;
    const prof = profiles[rawKey];
    const tgId = String(
      prof?.telegramId || (rawKey.startsWith('user:tg_') ? rawKey.slice(8) : '')
    ).replace(/[^0-9]/g, '');
    const uname = String(prof?.telegramUsername || '').trim().toLowerCase();
    if (tgId && tgIdToClubKey.has(tgId)) {
      const ck = tgIdToClubKey.get(tgId)!;
      return clubFamilyCanonicalMap.get(ck) || ck;
    }
    if (uname && usernameToClubKey.has(uname)) {
      const ck = usernameToClubKey.get(uname)!;
      return clubFamilyCanonicalMap.get(ck) || ck;
    }
    if (tgId && tgIdToAdminKey.has(tgId)) return tgIdToAdminKey.get(tgId)!;
    if (uname && usernameToAdminKey.has(uname)) return usernameToAdminKey.get(uname)!;
    if (tgId && profiles[`user:tg_${tgId}`]) return `user:tg_${tgId}`;
    return rawKey;
  };

  const isGenericDisplayName = (name: any) => {
    const s = String(name || '').trim();
    return !s || /^Владелец ФК\b/.test(s) || s === 'Зритель РПЛ' || s === 'Участник' || s === 'Администратор лиги';
  };

  const canonFilterMembers = filterMembers
    ? new Set(Array.from(filterMembers).map((k) => canonicalActorKey(k)))
    : null;

  const map = new Map<string, any>();
  const ensureEntry = (rawActorKey: string) => {
    const actorKey = canonicalActorKey(rawActorKey);
    const rawProf = rawActorKey !== actorKey ? profiles[rawActorKey] : null;
    if (map.has(actorKey)) {
      const existing = map.get(actorKey);
      if (rawActorKey !== actorKey && !existing.aliasSet.has(rawActorKey)) {
        existing.aliasSet.add(rawActorKey);
        existing.coins = Math.max(existing.coins, Number(wallets[rawActorKey]?.coins ?? 0));
      }
      if (rawProf) {
        if (isGenericDisplayName(existing.displayName) && !isGenericDisplayName(rawProf.displayName)) {
          existing.displayName = rawProf.displayName;
        }
        if (!existing.photoUrl && rawProf.photoUrl) {
          existing.photoUrl = rawProf.photoUrl;
        }
        if (!existing.telegramUsername && rawProf.telegramUsername) {
          existing.telegramUsername = rawProf.telegramUsername;
        }
      }
      return existing;
    }
    const prof = ensureOwnerProfile(
      ctx,
      actorKey,
      !isGenericDisplayName(rawProf?.displayName) ? rawProf?.displayName : undefined,
      rawProf?.photoUrl,
      rawProf?.telegramId || rawProf?.telegramUsername
        ? { tgId: rawProf.telegramId || undefined, username: rawProf.telegramUsername || undefined }
        : undefined
    );
    const tid = prof.teamId || (actorKey.startsWith('club:') ? actorKey.slice(5) : null);
    const t = tid ? ctx.team(tid) : null;
    const favT = prof.favoriteTeamId ? ctx.team(prof.favoriteTeamId) : null;
    const profileKind = prof.profileKind || (actorKey.startsWith('club:') ? 'owner' : actorKey.startsWith('admin:') ? 'admin' : 'spectator');
    const cupCount = (Array.isArray(db.predictionSeasonAwards) ? db.predictionSeasonAwards : []).filter((aw: any) =>
      Array.isArray(aw?.winners) && aw.winners.some((w: any) => (w.actorKey === actorKey || canonicalActorKey(w.actorKey) === actorKey) && (w.hasCup || w.place === 1))
    ).length;
    const cleanDisplayName = !isGenericDisplayName(prof.displayName)
      ? prof.displayName
      : prof.telegramUsername
        ? `@${prof.telegramUsername}`
        : profileKind === 'admin'
          ? 'Администратор лиги'
          : 'Участник';
    const entry = {
      actorKey,
      aliasSet: new Set<string>([actorKey, rawActorKey]),
      profileKind,
      displayName: cleanDisplayName,
      photoUrl: prof.photoUrl || '',
      telegramUsername: prof.telegramUsername || '',
      teamId: tid,
      teamName: t?.name || null,
      teamLogo: tid ? ctx.teamLogo(tid) : null,
      favoriteTeamName: favT?.name || null,
      cups: cupCount,
      correct: 0,
      wrong: 0,
      pending: 0,
      exactHits: 0,
      total: 0,
      kpd: 0,
      points: 0,
      coinsWon: 0,
      coins: Number(wallets[actorKey]?.coins ?? wallets[rawActorKey]?.coins ?? STARTER_COINS),
    };
    map.set(actorKey, entry);
    return entry;
  };

  for (const key of Object.keys(wallets)) {
    if (!filterMembers || filterMembers.has(key) || canonFilterMembers!.has(canonicalActorKey(key))) ensureEntry(key);
  }
  for (const key of Object.keys(profiles)) {
    if (!filterMembers || filterMembers.has(key) || canonFilterMembers!.has(canonicalActorKey(key))) ensureEntry(key);
  }
  if (filterMembers) {
    for (const key of filterMembers) ensureEntry(key);
  }

  for (const p of preds) {
    const canon = canonicalActorKey(p.actorKey);
    if (filterMembers && !filterMembers.has(p.actorKey) && !canonFilterMembers!.has(canon)) continue;
    const row = ensureEntry(p.actorKey);
    if (p.status === 'won') {
      row.correct++;
      row.total++;
      row.points += Number(p.pointsAwarded || 0);
      row.coinsWon += Number(p.coinsWon || 0);
      if (p.exactHit) row.exactHits++;
    } else if (p.status === 'lost') {
      row.wrong++;
      row.total++;
    } else if (p.status === 'pending') {
      row.pending++;
    }
  }

  const list = Array.from(map.values()).map(({ aliasSet, ...r }) => ({
    ...r,
    aliasActorKeys: Array.from(aliasSet),
    kpd: r.total > 0 ? Math.round((r.correct / r.total) * 1000) / 10 : 0,
  }));

  list.sort(
    (a, b) =>
      b.points - a.points ||
      b.correct - a.correct ||
      b.kpd - a.kpd ||
      a.wrong - b.wrong ||
      a.displayName.localeCompare(b.displayName, 'ru')
  );

  return list.map((r, idx) => ({ ...r, rank: idx + 1 }));
}

export function awardSeasonPredictionPrizes(ctx: AdServerContext, season?: string) {
  const db = ctx.getDb();
  const targetSeason = season || ctx.S();
  db.predictionSeasonAwards ||= [];
  if (db.predictionSeasonAwards.some((a: any) => a.season === targetSeason)) {
    return { alreadyAwarded: true, season: targetSeason, winners: [] };
  }
  ctx.ensureInitialBudgets();
  const board = computePredictionLeaderboard(ctx, targetSeason).filter((r) => r.total > 0 || r.points > 0);
  const top3 = board.slice(0, 3);
  if (!top3.length) {
    return { alreadyAwarded: false, season: targetSeason, winners: [] };
  }
  const nowIso = new Date().toISOString();
  const winners: any[] = [];

  top3.forEach((row, idx) => {
    const prize = SEASON_PRIZES[idx];
    const w = ensureWallet(db, row.actorKey);
    w.coins = Number(w.coins || 0) + prize.prizeCoins;
    w.totalEarnedCoins = Number(w.totalEarnedCoins || 0) + prize.prizeCoins;

    let awardedEur = 0;
    if (row.teamId) {
      const t = ctx.team(row.teamId);
      if (t) {
        t.budget = Number(t.budget || 0) + prize.prizeEur;
        awardedEur = prize.prizeEur;
        if (prize.hasCup) {
          t.predictionCups ||= [];
          t.predictionCups.unshift({
            id: 'pcup_' + ctx.uid(),
            season: targetSeason,
            title: prize.cupTitle,
            winnerName: row.displayName,
            date: nowIso.slice(0, 10),
          });
        }
        db.budgetHistory ||= [];
        db.budgetHistory.push({
          id: 'bh_' + ctx.uid(),
          teamId: t.id,
          amount: prize.prizeEur,
          type: 'prediction_prize',
          typeLabel: 'Приз Лиги прогнозов',
          description: `${prize.badge} (Сезон ${targetSeason}): +€${prize.prizeEur.toLocaleString('ru-RU')}, +${prize.prizeCoins} мон.${prize.hasCup ? ' + Кубок победителя' : ''}`,
          date: nowIso,
        });
      }
    }

    const prof = ensureOwnerProfile(ctx, row.actorKey);
    prof.trophies ||= [];
    prof.trophies.unshift({
      id: 'tr_' + ctx.uid(),
      title: `${prize.badge} — Сезон ${targetSeason}`,
      detail: `Очки: ${row.points} · Угадано: ${row.correct}/${row.total} · КПД: ${row.kpd}%${prize.hasCup ? ' · Награда: Кубок победителя' : ''}`,
      date: nowIso.slice(0, 10),
    });

    winners.push({
      place: prize.place,
      badge: prize.badge,
      hasCup: !!prize.hasCup,
      cupTitle: prize.cupTitle || '',
      actorKey: row.actorKey,
      displayName: row.displayName,
      teamId: row.teamId,
      teamName: row.teamName,
      points: row.points,
      correct: row.correct,
      wrong: row.wrong,
      kpd: row.kpd,
      prizeEur: awardedEur,
      prizeCoins: prize.prizeCoins,
    });
  });

  const record = { season: targetSeason, awardedAt: nowIso, winners };
  db.predictionSeasonAwards.unshift(record);
  ctx.save(["predictionSeasonAwards", "predictionWallets", "teams", "budgetHistory", "ownerProfiles"]);
  return { alreadyAwarded: false, ...record };
}

export function getNationalProposals(ntCurrent: any) {
  ntCurrent.playerProposals ||= [];
  ntCurrent.opponentProposals ||= [];
  return {
    playerProposals: ntCurrent.playerProposals as Array<{
      pid: string;
      proposedBy: string;
      proposedByTeamId: string | null;
      proposedByName: string;
      note: string;
      votes: number;
      voters: string[];
      createdAt: string;
    }>,
    opponentProposals: ntCurrent.opponentProposals as Array<{
      id: string;
      opponent: string;
      comment: string;
      proposedBy: string;
      proposedByName: string;
      votes: number;
      voters: string[];
      createdAt: string;
    }>,
  };
}

/**
 * Parses lightweight match & contribution counts from a player's `stats2y` string
 * (e.g. "34 матчей, 6 результативных действий" or "30 матчей, 10 сухих матчей").
 */
function parseStats2yNums(stats2yRaw: any): { matches2y: number; actions2y: number } {
  const s = String(stats2yRaw || '').toLowerCase();
  if (!s) return { matches2y: 0, actions2y: 0 };
  const mMatch = s.match(/(\d+)\s*матч/);
  const aMatch = s.match(/(\d+)\s*(?:результатив|сух|гол|очк)/);
  return {
    matches2y: mMatch ? Math.min(100, Number(mMatch[1]) || 0) : 0,
    actions2y: aMatch ? Math.min(60, Number(aMatch[1]) || 0) : 0,
  };
}

/**
 * Applies real season stats, match rating, league tier, 2-year background, and
 * fan/club proposal vote priority to the national team candidate pool (without OVR):
 * - Prioritizes top-tier domestic (RPL) and abroad legionnaires over lower/media tiers.
 * - Good-form players receive a bounded tie-breaker bonus proportional to votes
 *   so 4 votes beats 1 vote when both played well.
 * - Terrible-form players (matches > 0 and avgRating < 5.9) get ZERO vote boost so
 *   a terribly performing player with 4 votes will still lose to a solid player with 1 vote.
 */
export function scoreNationalCandidateWithVotes(
  p: any,
  votesMap: Map<string, number>,
  opts?: {
    isAbroad?: boolean;
    leagueComp?: string | null;
    avgRating?: number;
    matches?: number;
    starts?: number;
    goals?: number;
    assists?: number;
    minutes?: number;
    saves?: number;
    cleanSheets?: number;
    tackles?: number;
    shots?: number;
    xg?: number;
    foulsEarned?: number;
    foulsCommitted?: number;
    teamWins?: number;
    teamGA?: number;
    yc?: number;
    rc?: number;
    workrateIndex?: number;
    stats2y?: string;
    isRegistered?: boolean;
  }
): number {
  const avgRating = Number(
    opts?.avgRating ??
      p?.avgRating ??
      (Number(p?.rating) > 0 && Number(p?.rating) <= 10.5 ? Number(p.rating) : 0)
  );
  const matches = Number(opts?.matches ?? p?.matches ?? 0);
  const starts = Number(opts?.starts ?? p?.starts ?? Math.round(matches * 0.7));
  const goals = Number(opts?.goals ?? p?.goals ?? 0);
  const assists = Number(opts?.assists ?? p?.assists ?? 0);
  const minutes = Number(opts?.minutes ?? p?.minutes ?? 0);
  const saves = Number(opts?.saves ?? p?.saves ?? 0);
  const cleanSheets = Number(opts?.cleanSheets ?? p?.cleanSheets ?? 0);
  const tackles = Number(opts?.tackles ?? p?.tackles ?? 0);
  const shots = Number(opts?.shots ?? p?.shots ?? 0);
  const xg = Number(opts?.xg ?? p?.xg ?? 0);
  const foulsEarned = Number(opts?.foulsEarned ?? p?.foulsEarned ?? 0);
  const foulsCommitted = Number(opts?.foulsCommitted ?? p?.foulsCommitted ?? 0);
  const teamWins = Number(opts?.teamWins ?? p?.teamWins ?? 0);
  const teamGA = Number(opts?.teamGA ?? p?.teamGA ?? 0);
  const rc = Number(opts?.rc ?? p?.rc ?? 0);
  const pos = String(p?.pos || '').trim().toUpperCase();
  const isGk = pos === 'ВР' || pos === 'GK';
  const isDef = ['ЦЗ', 'ЛЗ', 'ПЗ', 'ЛФЗ', 'ПФЗ', 'ЗАЩ'].includes(pos);
  const isDmCm = pos === 'ОП' || pos === 'ЦП';
  const isAmWing = ['АП', 'ЛП', 'ПП', 'ЛВ', 'ПВ'].includes(pos);

  const abroad = Boolean(
    opts?.isAbroad ||
    (p?.abroadClub && String(p.abroadClub).trim()) ||
    p?.teamComp === 'europe' ||
    p?.isAbroad
  );
  const comp = String(opts?.leagueComp || p?.leagueComp || p?.teamComp || p?.comp || '').toLowerCase();

  let tierBonus = 0;
  if (abroad) {
    // Легионеры за границей не имеют матчей в статистике РПЛ, но имеют высокий приоритет
    tierBonus = 78;
  } else if (comp === 'rpl') {
    tierBonus = 46;
  } else if (comp === 'fnl') {
    tierBonus = 18;
  } else if (comp === '2la_gold') {
    tierBonus = 6;
  } else if (comp === '2la_silver') {
    tierBonus = 3;
  } else if (comp.startsWith('2lb')) {
    tierBonus = -2;
  } else if (comp.startsWith('media')) {
    tierBonus = -22;
  } else if (!p?.teamId) {
    tierBonus = -12;
  }

  const { matches2y, actions2y } = parseStats2yNums(opts?.stats2y ?? p?.stats2y);
  const bgBonus = Math.min(18, matches2y * 0.18 + actions2y * 0.35);
  const regBonus = opts?.isRegistered ? 4 : 0;
  const injPenalty = p?.out ? -10 : 0;

  let baseScore = tierBonus + bgBonus + regBonus + injPenalty;
  if (matches > 0) {
    const minAvg = minutes / Math.max(1, matches);
    const equivMatches = minutes / 90;
    // Надёжность выборки: 1–2 случайных матча или короткие выходы на замену не перебивают стабильных работяг
    const countRel = matches >= 6 ? 1.0 : matches === 5 ? 0.92 : matches === 4 ? 0.80 : matches === 3 ? 0.64 : matches === 2 ? 0.46 : 0.26;
    const minRel = Math.min(1.0, Math.max(0.35, minAvg / 70));
    const sampleRel = countRel * minRel;

    // 1. Объём игрового времени и роль в основе команды
    baseScore += Math.min(equivMatches, 20) * 2.2 + Math.min(starts, 18) * 1.45 + Math.min(matches, 20) * 0.8;
    // Бонус «рабочей лошадки» за стабильно высокие минуты за матч
    if (matches >= 4 && minAvg >= 75) baseScore += 5.0;
    else if (matches >= 4 && minAvg >= 60) baseScore += 2.5;

    // 2. Позиционный вклад по реальной игре на поле (черновая работа, прессинг, обострение, командный результат)
    if (isGk) {
      const gaPerGame = teamGA / Math.max(1, matches);
      baseScore += saves * 0.85 + cleanSheets * 5.2 + teamWins * 1.4;
      baseScore -= Math.max(0, gaPerGame - 1.1) * 3.5 * sampleRel;
    } else if (isDef) {
      const gaPerGame = teamGA / Math.max(1, matches);
      baseScore += tackles * 1.2 + cleanSheets * 3.0 + teamWins * 1.6 + foulsEarned * 0.45 + goals * 4.2 + assists * 3.5;
      baseScore -= Math.max(0, gaPerGame - 1.25) * 2.4 * sampleRel;
    } else if (isDmCm) {
      baseScore += tackles * 1.15 + foulsEarned * 0.65 + shots * 0.55 + xg * 2.4 + assists * 3.8 + goals * 4.2 + teamWins * 1.5 + cleanSheets * 1.1;
    } else if (isAmWing) {
      baseScore += goals * 4.3 + assists * 3.8 + xg * 2.8 + shots * 0.60 + foulsEarned * 0.65 + tackles * 0.80 + teamWins * 1.3;
    } else {
      baseScore += goals * 4.5 + assists * 3.4 + xg * 3.0 + shots * 0.62 + foulsEarned * 0.55 + tackles * 0.60 + teamWins * 1.2;
    }
    baseScore -= foulsCommitted * 0.12 + rc * 2.5;

    // 3. Оценка за матчи (СрОц) — лишь умеренный модификатор, масштабированный по надёжности выборки
    if (avgRating > 0) {
      const ratingDelta = Math.max(-6, Math.min(11, (avgRating - 6.45) * 6.5));
      baseScore += ratingDelta * sampleRel;
    }
  }

  const votes = votesMap.get(p?.id) || 0;
  if (votes <= 0) return baseScore;
  const terribleForm = !abroad && matches >= 3 && avgRating > 0 && avgRating < 5.85;
  if (terribleForm) return baseScore;
  const voteBonus = Math.min(votes, 15) * 3.5;
  return baseScore + voteBonus;
}

export function buildNationalProposalAiLines(ntCurrent: any): {
  votesMap: Map<string, number>;
  notesByPid: Map<string, string>;
  aiInstructionSuffix: string;
} {
  const { playerProposals } = getNationalProposals(ntCurrent);
  const votesMap = new Map<string, number>();
  const notesByPid = new Map<string, string>();
  for (const prop of playerProposals) {
    votesMap.set(prop.pid, Number(prop.votes || 1));
    if (prop.note) notesByPid.set(prop.pid, prop.note);
  }
  const abroadHint = ' ВАЖНО: Российские легионеры, выступающие за рубежом (помечены [ЛЕГИОНЕР: ...]), имеют ВЫСОКИЙ ПРИОРИТЕТ при вызове в сборную, даже если у них 0 матчей в статистике РПЛ — они получают практику в зарубежных чемпионатах и должны активно вызываться в состав.';
  const aiInstructionSuffix = (playerProposals.length
    ? ' Клубы и болельщики предложили часть кандидатов через голосование (указано [ПРЕДЛОЖЕН: X гол.]). Если два игрока показывают сопоставимую работу и вклад на поле и осталось спорное место в заявке — отдавай приоритет игроку с большим числом голосов (например 4 голоса важнее 1). Но если игрок с высоким числом голосов мало играет или проваливается по игре (СрОц < 5.85 на дистанции), бери стабильно работающего на поле кандидата даже с 1 голосом.'
    : '') + abroadHint;
  return { votesMap, notesByPid, aiInstructionSuffix };
}

