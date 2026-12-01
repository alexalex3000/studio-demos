const CATEGORIES = [
  { id: 'all', label: 'Весь ассортимент' },
  { id: 'classic', label: 'Классический мёд' },
  { id: 'rare', label: 'Редкие сорта' },
  { id: 'bee', label: 'Пчелопродукты' },
  { id: 'gifts', label: 'Подарочные наборы' },
];

const PRODUCTS = [
  {
    id: 'linden-honey',
    name: 'Липовый мёд',
    category: 'classic',
    badge: 'Хит продаж',
    description: 'Ароматный светло-янтарный мёд с нежным мятно-цветочным послевкусием. Сбор с липовых рощ в июле.',
    harvest: 'Сбор 2026',
    image: './assets/jar-linden.jpg',
    variants: [
      { weight: '250 г', price: 13 },
      { weight: '500 г', price: 24 },
      { weight: '1 кг', price: 44 },
    ],
  },
  {
    id: 'buckwheat-honey',
    name: 'Гречишный мёд',
    category: 'classic',
    badge: 'Богат железом',
    description: 'Насыщенный тёмно-коричневый сорт с терпким карамельным вкусом и ярким согревающим ароматом.',
    harvest: 'Сбор 2026',
    image: './assets/jar-buckwheat.jpg',
    variants: [
      { weight: '250 г', price: 12 },
      { weight: '500 г', price: 22 },
      { weight: '1 кг', price: 40 },
    ],
  },
  {
    id: 'meadow-honey',
    name: 'Разнотравье луговое',
    category: 'classic',
    badge: 'Для всей семьи',
    description: 'Мягкий универсальный мёд с клевера, донника, одуванчика и луговых трав. Идеален к чаю и выпечке.',
    harvest: 'Сбор 2026',
    image: './assets/jar-linden.jpg',
    variants: [
      { weight: '250 г', price: 11 },
      { weight: '500 г', price: 20 },
      { weight: '1 кг', price: 36 },
    ],
  },
  {
    id: 'forest-honey',
    name: 'Лесной мёд с малиной и крушиной',
    category: 'rare',
    badge: 'Ограниченная партия',
    description: 'Редкий лесной сбор с выраженными древесными и ягодными нотками. Кристаллизуется мелким нежным зерном.',
    harvest: 'Сбор 2026',
    image: './assets/jar-buckwheat.jpg',
    variants: [
      { weight: '250 г', price: 15 },
      { weight: '500 г', price: 28 },
      { weight: '1 кг', price: 52 },
    ],
  },
  {
    id: 'heather-honey',
    name: 'Вересковый мёд',
    category: 'rare',
    badge: 'Гурман-сорт',
    description: 'Густой желеобразный мёд осеннего сбора с богатым пряным вкусом и лёгкой благородной горчинкой.',
    harvest: 'Сентябрь 2026',
    image: './assets/jar-buckwheat.jpg',
    variants: [
      { weight: '250 г', price: 17 },
      { weight: '500 г', price: 32 },
    ],
  },
  {
    id: 'comb-honey',
    name: 'Сотовый мёд в деревянной рамке',
    category: 'bee',
    badge: '100% натуральный',
    description: 'Запечатанный пчёлами мёд прямо в восковых сотах. Сохраняет максимум ферментов, прополиса и природного аромата.',
    harvest: 'Сбор 2026',
    image: './assets/hero-honey.jpg',
    variants: [
      { weight: '350 г', price: 21 },
      { weight: '700 г', price: 39 },
    ],
  },
  {
    id: 'perga-natural',
    name: 'Перга пчелиная (пчелиный хлеб)',
    category: 'bee',
    badge: 'Для иммунитета',
    description: 'Очищенная цветочная пыльца, ферментированная в сотах. Природный источник витаминов и аминокислот.',
    harvest: 'Сбор 2026',
    image: './assets/jar-linden.jpg',
    variants: [
      { weight: '100 г', price: 18 },
      { weight: '250 г', price: 42 },
    ],
  },
  {
    id: 'gift-trio',
    name: 'Подарочный набор «Три вкуса пасеки»',
    category: 'gifts',
    badge: 'Подарок',
    description: 'Липовый, гречишный и лесной мёд в трёх стеклянных баночках с деревянной ложкой-веретеном в крафтовой коробке.',
    harvest: 'Набор 3×250 г',
    image: './assets/hero-honey.jpg',
    variants: [
      { weight: '750 г (набор)', price: 42 },
    ],
  },
];

globalThis.HONEY_DATA = { CATEGORIES, PRODUCTS };
