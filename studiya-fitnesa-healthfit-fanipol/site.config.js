window.SITE_CONFIG = {
  demoMode: true,
  slug: 'studiya-fitnesa-healthfit-fanipol',
  company: {
    name: 'Студия фитнеса HealthFit',
    city: 'Фаниполь',
    address: 'ул. Янки Купалы, 3',
    phoneDisplay: '+375 (44) 751-18-60',
    phoneHref: 'tel:+375447511860',
    hours: 'Пн–Сб 08:30 – 21:30'
  },
  configurator: {
    directions: [
      { id: 'pilates', title: 'Пилатес и здоровая спина', desc: 'Укрепление кора, мобильность позвоночника, бережная работа без ударной нагрузки', badge: 'Хит студии' },
      { id: 'functional', title: 'Функциональный фитнес', desc: 'Силовой тонус, выносливость, работа с собственным весом и гантелями', badge: 'Жиросжигание' },
      { id: 'stretch', title: 'Растяжка и МФР', desc: 'Снятие мышечных зажимов, роллы для фасций, лёгкость в теле после офиса', badge: 'Антистресс' },
      { id: 'mini', title: 'Мини-группа до 6 человек', desc: 'Почти персональный контроль техники тренером в комфортном темпе', badge: 'До 6 чел.' }
    ],
    plans: [
      { id: 'trial', title: 'Пробное занятие', classes: 1, prices: { pilates: 18, functional: 18, stretch: 16, mini: 24 }, note: 'Первое знакомство со студией' },
      { id: 'pack8', title: '8 занятий', classes: 8, prices: { pilates: 112, functional: 116, stretch: 104, mini: 160 }, note: 'Оптимально 2 раза в неделю' },
      { id: 'pack12', title: '12 занятий', classes: 12, prices: { pilates: 150, functional: 156, stretch: 138, mini: 216 }, note: '3 раза в неделю, выгода до 15%' },
      { id: 'unlim', title: 'Безлимит на 30 дней', classes: 20, prices: { pilates: 185, functional: 190, stretch: 170, mini: 260 }, note: 'Свободное посещение по графику' }
    ]
  },
  scheduleTabs: [
    {
      id: 'morning',
      label: 'Утро 08:30–12:00',
      slots: [
        { time: '09:00', title: 'Пилатес и здоровая спина', level: 'Любой уровень', spots: '3 места' },
        { time: '10:30', title: 'Мягкая растяжка и МФР', level: 'Без ограничений', spots: '4 места' }
      ]
    },
    {
      id: 'evening',
      label: 'Вечер 17:30–21:00',
      slots: [
        { time: '18:00', title: 'Функциональный фитнес', level: 'Средний / Базовый', spots: '2 места' },
        { time: '19:15', title: 'Пилатес + Core', level: 'Любой уровень', spots: '3 места' },
        { time: '20:20', title: 'Растяжка после рабочего дня', level: 'МФР + релакс', spots: '5 мест' }
      ]
    },
    {
      id: 'mini',
      label: 'Мини-группы',
      slots: [
        { time: 'Вт / Чт 18:30', title: 'Мини-группа «Осанка и тонус»', level: 'До 6 человек', spots: '2 места' },
        { time: 'Сб 11:00', title: 'Субботний функциональный микс', level: 'До 6 человек', spots: '3 места' }
      ]
    }
  ]
};
