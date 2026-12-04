import { useState } from 'react';

// Положи фото в папку public/ и при необходимости поменяй названия
const HISTORY_HERO_IMG = '/history-hero.jpg';
const ACHIEVEMENTS_IMG = '/achievements-2024.jpg';

const achievements = [
  {
    num: '01',
    title: 'Мариуполь',
    text: 'Возвели филиал Нахимовского военно-морского училища на 560 мест всего за 390 дней.',
  },
  {
    num: '02',
    title: 'Крым',
    text: 'Открыли уникальный контент-центр и киностудию с полным циклом кинопроизводства в бухте Капсель.',
  },
  {
    num: '03',
    title: 'Севастополь',
    text: 'Создали самый большой музейный комплекс России — «Новый Херсонес», византийский город в натуральную величину.',
  },
  {
    num: '04',
    title: 'Образование и медицина',
    text: 'Построили и реконструировали десятки школ, суворовских училищ, детских центров и военных госпиталей по всей стране (от Ульяновска до Сахалина).',
  },
];

const goals = [
  {
    num: '01',
    title: 'Скорость',
    text: 'Возведение объектов в рекордные сроки без потери качества.',
  },
  {
    num: '02',
    title: 'Масштаб',
    text: 'Реализация стратегических проектов государственной важности.',
  },
  {
    num: '03',
    title: 'Развитие',
    text: 'Наращивание собственных производственных мощностей (запуск цифровой верфи в Петрозаводске, цехов по изготовлению конструкций).',
  },
  {
    num: '04',
    title: 'Восстановление',
    text: 'Восстановление исторического наследия и строительство новых центров притяжения (мемориалы, форты, детские лагеря).',
  },
];

function HistoryPage() {
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [achImgFailed, setAchImgFailed] = useState(false);

  return (
    <>
      {/* 1. История создания */}
      <div id="history-top" className="anchor" />
      <section className="stack-block history-hero">
        <div className="container history-hero-grid">
          <div className="history-hero-left">
            <div className="history-badges">
              <span className="pill-badge">01 / О НАС</span>
              <span className="badge-note">О ДВИЖЕНИИ</span>
            </div>

            <h1>
              История <br />
              создания
            </h1>

            <p className="history-lead">
              2024 год стал для ППК «ВСК» годом рекордов и масштабных свершений.
              Мы возводим объекты стратегического, оборонного и социального
              назначения по всей России — от Крыма до Дальнего Востока. Наша
              команда — это тысячи профессионалов, которые работают в сжатые
              сроки и с неизменным качеством.
            </p>

            <p className="history-slogan">
              Строим будущее страны — создаём карьеру мечты.
            </p>
          </div>

          <div className="history-photo">
            {!heroImgFailed ? (
              <img
                src={HISTORY_HERO_IMG}
                alt="История создания ППК ВСК"
                onError={() => setHeroImgFailed(true)}
              />
            ) : (
              <div className="media-stub">
                <b>Фото раздела «История»</b>
                <span>Положи файл в public/history-hero.jpg</span>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 2. Наши достижения в 2024 */}
      <div id="achievements" className="anchor" />
      <section className="stack-block history-achievements">
        <div className="container">
          <div className="ach-head">
            <span className="pill-badge">2024 ГОД</span>
            <h2>Наши достижения в 2024</h2>
            <p className="ach-sub">
              Для военных строителей 2024-й — это год больших социальных строек
              и трудовых подвигов:
            </p>
          </div>

          <div className="ach-layout">
            <div className="ach-photo">
              {!achImgFailed ? (
                <img
                  src={ACHIEVEMENTS_IMG}
                  alt="Объекты ППК ВСК 2024"
                  onError={() => setAchImgFailed(true)}
                />
              ) : (
                <div className="media-stub dark">
                  <b>Фото достижений 2024</b>
                  <span>Положи файл в public/achievements-2024.jpg</span>
                </div>
              )}
            </div>

            <div className="ach-grid">
              {achievements.map((item) => (
                <div className="ach-card" key={item.num}>
                  <span className="ach-num">{item.num}</span>
                  <h3>{item.title}</h3>
                  <p>{item.text}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 3. Цели и задачи */}
      <div id="goals" className="anchor" />
      <section className="stack-block history-goals">
        <div className="container">
          <div className="goals-head">
            <span className="goals-label">ПРИОРИТЕТЫ ДВИЖЕНИЯ</span>
            <h2>Цели и задачи</h2>
          </div>

          <div className="goals-grid">
            {goals.map((item) => (
              <div className="goal-card" key={item.num}>
                <span className="goal-num">{item.num}</span>
                <h3>{item.title}</h3>
                <p>{item.text}</p>
              </div>
            ))}
          </div>

          <div className="goals-quote">
            <span className="goals-year">К 2030 ГОДУ</span>
            <p>
              «Только ДЕЛА. Только ФАКТЫ. Главные приоритеты на ближайшие годы —
              повышение эффективности, ритмичный ввод в строй важнейших объектов
              и ликвидация долгостроя к 2030 году».
            </p>
          </div>
        </div>
      </section>
    </>
  );
}

export default HistoryPage;