import { useState, useEffect } from 'react';
import HistoryPage from './HistoryPage';
import './App.css';

const HERO_IMAGE = '/hero.jpg';

const specialists = [
  { id: '01', initials: 'ИИ', name: 'Иван Иванов', role: 'Инженер-строитель' },
  { id: '02', initials: 'АС', name: 'Анна Смирнова', role: 'Инженер ПТО' },
  { id: '03', initials: 'ДК', name: 'Дмитрий Козлов', role: 'Инженер-проектировщик' },
  { id: '04', initials: 'МП', name: 'Мария Петрова', role: 'Специалист по охране труда' },
];

const pastEvents = [
  {
    id: 1,
    tag: 'Форум',
    date: '14 ноября',
    title: 'Слёт молодых строителей ВСК',
    text: 'Обсудили цифровые технологии в проектировании и разобрали реальные кейсы с объектов компании.',
    speaker: 'Алексей Волков',
    speakerRole: 'Руководитель Актива молодёжи',
  },
  {
    id: 2,
    tag: 'Экскурсия',
    date: '28 октября',
    title: 'Выезд на строительную площадку',
    text: 'Студенты профильных вузов познакомились с работой геодезистов и контролем качества на месте.',
    speaker: 'Елена Соколова',
    speakerRole: 'Главный инженер проекта',
  },
  {
    id: 3,
    tag: 'Обучение',
    date: '10 октября',
    title: 'Мастер-класс по сметному делу',
    text: 'На практике разобрали расчёт объёмов, проверку расценок и работу с исполнительной документацией.',
    speaker: 'Сергей Морозов',
    speakerRole: 'Ведущий сметчик ППК «ВСК»',
  },
];

const calendarEvents = [
  {
    id: 1,
    day: '07',
    month: 'ДЕК',
    weekday: 'Пн, 15:00',
    place: 'Главный офис / Онлайн',
    title: 'Школа молодого лидера',
  },
  {
    id: 2,
    day: '18',
    month: 'ДЕК',
    weekday: 'Пт, 14:00',
    place: 'Учебный центр ВСК',
    title: 'День открытых дверей для студентов',
  },
  {
    id: 3,
    day: '24',
    month: 'ЯНВ',
    weekday: 'Вс, 11:00',
    place: 'Проектный блок',
    title: 'Инженерный кейс-чемпионат',
  },
];

const internships = [
  {
    num: '01',
    type: 'Стажировка',
    title: 'Инженер-строитель',
    text: 'Изучай рабочие чертежи и знакомься с тем, как на стройплощадке контролируют ход работ.',
  },
  {
    num: '02',
    type: 'Практика',
    title: 'Сметчик',
    text: 'Учись рассчитывать объёмы и стоимость работ, проверять расценки и составлять сметы.',
  },
  {
    num: '03',
    type: 'Стажировка',
    title: 'Инженер ПТО',
    text: 'Знакомься с исполнительной документацией и учись сверять объёмы выполненных работ.',
  },
  {
    num: '04',
    type: 'Практика',
    title: 'Геодезист',
    text: 'Участвуй в замерах на площадке и учись переносить проектные отметки на местность.',
  },
  {
    num: '05',
    type: 'Стажировка',
    title: 'Инженер-проектировщик',
    text: 'Помогай готовить чертежи и проверять, как конструктивные решения сочетаются в проекте.',
  },
  {
    num: '06',
    type: 'Практика',
    title: 'Специалист по охране труда',
    text: 'Узнай, как выявляют риски, проводят инструктажи и проверяют соблюдение требований безопасности.',
  },
];

function App() {
  const [page, setPage] = useState('home');
  const [activeBlock, setActiveBlock] = useState('top');
  const [imgFailed, setImgFailed] = useState(false);
  const [filter, setFilter] = useState('Все');
  const [modalTitle, setModalTitle] = useState('');
  const [name, setName] = useState('');
  const [contact, setContact] = useState('');
  const [isSent, setIsSent] = useState(false);

  const visibleInternships =
    filter === 'Все'
      ? internships
      : internships.filter((item) => item.type === filter);

  // переход на страницу «История»
  const goToHistory = () => {
    setPage('history');
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  // переход на главную и плавный скролл к нужному блоку
  const goToHomeSection = (sectionId) => {
    if (page !== 'home') {
      setPage('home');
      setTimeout(() => {
        if (!sectionId || sectionId === 'top') {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        } else {
          document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
        }
      }, 40);
    } else if (!sectionId || sectionId === 'top') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  // подсветка активного пункта меню при скролле на главной
  useEffect(() => {
    if (page !== 'home') return;

    const anchors = document.querySelectorAll('.anchor');

    const handleScroll = () => {
      if (window.innerHeight + window.scrollY >= document.body.offsetHeight - 40) {
        setActiveBlock('contacts');
        return;
      }

      let current = 'top';
      anchors.forEach((el) => {
        if (el.getBoundingClientRect().top <= window.innerHeight * 0.45) {
          current = el.id;
        }
      });

      setActiveBlock(current);
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [page]);

  // появление карточек при прокрутке на обеих страницах
  useEffect(() => {
    const cards = document.querySelectorAll(
      '.team-card, .news-card, .calendar-card, .intern-card, .ach-card, .goal-card'
    );

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((entry) => entry.isIntersecting);

        visible.forEach((entry, index) => {
          setTimeout(() => {
            entry.target.classList.add('show');
          }, index * 60);
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.08 }
    );

    cards.forEach((card) => observer.observe(card));
    return () => observer.disconnect();
  }, [page, filter]);

  const openModal = (title) => {
    setModalTitle(title);
    setIsSent(false);
    setName('');
    setContact('');
  };

  const closeModal = () => setModalTitle('');

  const handleSubmit = (e) => {
    e.preventDefault();
    setIsSent(true);
  };

  return (
    <div className="wrapper">
      <header className="header">
        <div className="container header-content">
          <button
            type="button"
            className="logo"
            onClick={() => goToHomeSection('top')}
          >
            <div className="logo-icon">ВСК</div>
            <div className="logo-text">
              <span>МИНИСТЕРСТВО ОБОРОНЫ РОССИЙСКОЙ ФЕДЕРАЦИИ</span>
              <b>ВОЕННО-СТРОИТЕЛЬНЫЙ КОМПЛЕКС</b>
            </div>
          </button>

          <nav className="menu">
            <button
              type="button"
              className={page === 'home' && activeBlock === 'top' ? 'nav-btn active' : 'nav-btn'}
              onClick={() => goToHomeSection('top')}
            >
              Главная
            </button>
            <button
              type="button"
              className={page === 'history' ? 'nav-btn active' : 'nav-btn'}
              onClick={goToHistory}
            >
              История
            </button>
            <button
              type="button"
              className={page === 'home' && activeBlock === 'events' ? 'nav-btn active' : 'nav-btn'}
              onClick={() => goToHomeSection('events')}
            >
              Мероприятия
            </button>
            <button
              type="button"
              className={page === 'home' && activeBlock === 'internships' ? 'nav-btn active' : 'nav-btn'}
              onClick={() => goToHomeSection('internships')}
            >
              Стажировки
            </button>
            <button
              type="button"
              className={page === 'home' && activeBlock === 'contacts' ? 'nav-btn active' : 'nav-btn'}
              onClick={() => goToHomeSection('contacts')}
            >
              Контакты
            </button>
          </nav>

          <button
            type="button"
            className="write-btn"
            onClick={() => openModal('Написать в Актив молодёжи')}
          >
            Написать
          </button>
        </div>
      </header>

      <main className="stack-list">
        {page === 'history' ? (
          <HistoryPage />
        ) : (
          <>
            {/* 1. Баннер с логотипом ППК «ВСК», УТП и картинкой справа */}
            <div id="top" className="anchor" />
            <section className="stack-block block-hero">
              <div className="container hero-grid">
                <div className="hero-left">
                  <div className="hero-brand">
                    <span className="hero-emblem">ППК «ВСК»</span>
                    <span className="hero-brand-line">Старт карьеры • 18–35 лет</span>
                  </div>

                  <h1>
                    НАЧНИ КАРЬЕРУ В <br />
                    ВОЕННО-СТРОИТЕЛЬНОЙ КОМПАНИИ
                  </h1>

                  <p className="hero-desc">
                    Стажировки, практика и мероприятия для молодых специалистов,
                    студентов и выпускников.
                  </p>

                  <div className="hero-actions">
                    <button
                      type="button"
                      className="main-btn"
                      onClick={() => goToHomeSection('internships')}
                    >
                      Стажировки
                    </button>
                    <button
                      type="button"
                      className="ghost-btn"
                      onClick={goToHistory}
                    >
                      История создания
                    </button>
                  </div>
                </div>

                <div className="hero-media">
                  {!imgFailed ? (
                    <img
                      src={HERO_IMAGE}
                      alt="Работа на объекте ППК ВСК"
                      onError={() => setImgFailed(true)}
                    />
                  ) : (
                    <div className="media-stub dark">
                      <b>Фото главного экрана</b>
                      <span>Положи файл в public/hero.jpg</span>
                    </div>
                  )}
                </div>
              </div>
            </section>

            {/* 2. Краткое описание деятельности Актива */}
            <div id="about" className="anchor" />
            <section className="stack-block block-about">
              <div className="container about-box">
                <div className="section-label">01 / О ДЕЯТЕЛЬНОСТИ АКТИВА</div>
                <h2>Актив молодёжи ППК «ВСК»</h2>
                <p className="about-text">
                  Мы — молодые специалисты, студенты и выпускники, которые объединились,
                  чтобы развивать Военно-строительную компанию и реализовывать крутые
                  проекты. Наша цель — создать комфортную среду для старта карьеры и
                  профессионального роста каждого.
                </p>

                <div className="about-pillars">
                  <div className="pillar">
                    <b>Карьера и практика</b>
                    <span>Помогаем студентам и выпускникам попасть на объекты ВСК</span>
                  </div>
                  <div className="pillar">
                    <b>Проекты и развитие</b>
                    <span>Проводим форумы, выезды на стройплощадки и кейс-чемпионаты</span>
                  </div>
                  <div className="pillar">
                    <b>Команда 18–35</b>
                    <span>Объединяем инженеров, проектировщиков и сметчиков по всей стране</span>
                  </div>
                </div>

                <button
                  type="button"
                  className="about-history-btn"
                  onClick={goToHistory}
                >
                  Подробнее об истории и достижениях →
                </button>
              </div>
            </section>

            {/* 3. Наши молодые специалисты */}
            <div id="specialists" className="anchor" />
            <section className="stack-block block-team">
              <div className="container">
                <div className="section-label sky">02 / КОМАНДА</div>
                <h2 className="light-title">Наши молодые специалисты</h2>

                <div className="team-grid">
                  {specialists.map((item) => (
                    <div className="team-card" key={item.id}>
                      <div className="team-photo">
                        <span className="card-num">{item.id}</span>
                        <div className="avatar-placeholder">{item.initials}</div>
                      </div>
                      <div className="team-info">
                        <div className="team-name">{item.name}</div>
                        <div className="team-role">{item.role}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* 4. Наши мероприятия (новостная лента) */}
            <div id="events" className="anchor" />
            <section className="stack-block block-news">
              <div className="container">
                <div className="section-label">03 / НОВОСТНАЯ ЛЕНТА</div>
                <h2>Наши мероприятия</h2>
                <p className="section-sub">
                  Как проходят встречи, форумы и выезды Актива молодёжи ППК «ВСК»
                </p>

                <div className="news-grid">
                  {pastEvents.map((item) => (
                    <article className="news-card" key={item.id}>
                      <div className="news-photo">
                        <span className="news-tag">{item.tag}</span>
                        <span className="news-date">{item.date}</span>
                        <div className="photo-stub">Фото мероприятия</div>
                      </div>
                      <div className="news-body">
                        <h3>{item.title}</h3>
                        <p>{item.text}</p>
                        <div className="news-speaker">
                          <b>{item.speaker}</b>
                          <span>{item.speakerRole}</span>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            </section>

            {/* 5. Афиша мероприятий (Календарь) */}
            <div id="calendar" className="anchor" />
            <section className="stack-block block-calendar">
              <div className="container">
                <div className="section-label sky">04 / КАЛЕНДАРЬ</div>
                <h2 className="light-title">Афиша мероприятий</h2>
                <p className="section-sub light-sub">
                  Календарь ближайших мероприятий — выбирай событие и записывайся заранее
                </p>

                <div className="calendar-grid">
                  {calendarEvents.map((ev) => (
                    <div className="calendar-card" key={ev.id}>
                      <div className="cal-date-box">
                        <span className="cal-day">{ev.day}</span>
                        <span className="cal-month">{ev.month}</span>
                      </div>
                      <div className="cal-meta">
                        <span>{ev.weekday}</span>
                        <span>{ev.place}</span>
                      </div>
                      <h3>{ev.title}</h3>
                      <button
                        type="button"
                        className="cal-btn"
                        onClick={() => openModal(`Запись: ${ev.title} (${ev.day} ${ev.month})`)}
                      >
                        Записаться
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* 6. Места на стажировку и практику */}
            <div id="internships" className="anchor" />
            <section className="stack-block block-internships">
              <div className="container">
                <div className="section-label">05 / КАТАЛОГ НАПРАВЛЕНИЙ</div>
                <h2>Места на стажировку и практику</h2>
                <p className="section-sub">
                  Выбери направление и узнай, с какими задачами можно познакомиться в ППК «ВСК».
                </p>

                <div className="filter-bar">
                  {['Все', 'Стажировка', 'Практика'].map((tab) => (
                    <button
                      type="button"
                      key={tab}
                      className={filter === tab ? 'filter-btn active' : 'filter-btn'}
                      onClick={() => setFilter(tab)}
                    >
                      {tab}
                    </button>
                  ))}
                </div>

                <div className="internships-grid">
                  {visibleInternships.map((item) => (
                    <div
                      className="intern-card"
                      key={item.num}
                      onClick={() => openModal(`${item.type}: ${item.title}`)}
                    >
                      <div className="intern-top">
                        <span className="intern-num">{item.num}</span>
                        <span className="intern-type">{item.type}</span>
                      </div>
                      <h3>{item.title}</h3>
                      <p>{item.text}</p>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          </>
        )}

        {/* Общий футер */}
        <div id="contacts" className="anchor" />
        <footer className="stack-block footer">
          <div className="container">
            <div className="footer-top">
              <div className="footer-about">
                <div className="footer-small">АКТИВ МОЛОДЁЖИ</div>
                <div className="footer-title">ППК «ВСК»</div>
                <p>
                  Публично-правовая компания «Военно-строительная компания». Стажировки,
                  практика и мероприятия для молодых специалистов.
                </p>
              </div>

              <div className="footer-col">
                <div className="footer-col-title">РАЗДЕЛЫ</div>
                <button type="button" className="link-btn" onClick={() => goToHomeSection('top')}>
                  Главная
                </button>
                <button type="button" className="link-btn" onClick={goToHistory}>
                  История создания
                </button>
                <button type="button" className="link-btn" onClick={() => goToHomeSection('events')}>
                  Наши мероприятия
                </button>
                <button type="button" className="link-btn" onClick={() => goToHomeSection('calendar')}>
                  Афиша
                </button>
                <button type="button" className="link-btn" onClick={() => goToHomeSection('internships')}>
                  Стажировки и практика
                </button>
              </div>

              <div className="footer-col">
                <div className="footer-col-title">НА СВЯЗИ</div>
                <a href="https://vskmo.ru/" target="_blank" rel="noreferrer">
                  Основной сайт vskmo.ru
                </a>
                <a href="#">Канал в Макс «Военстрой»</a>
                <button
                  type="button"
                  className="link-btn"
                  onClick={() => openModal('Написать руководителю Актива')}
                >
                  Написать руководителю
                </button>
              </div>
            </div>

            <div className="footer-bottom">© ППК «ВСК» — Актив молодёжи</div>
          </div>
        </footer>
      </main>

      {modalTitle && (
        <div className="modal-bg" onClick={closeModal}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="close-btn" onClick={closeModal}>
              ×
            </button>

            {isSent ? (
              <div className="sent-box">
                <h3>Заявка отправлена</h3>
                <p>Мы получили обращение по теме «{modalTitle}» и скоро свяжемся.</p>
                <button type="button" className="main-btn" onClick={closeModal}>
                  Закрыть
                </button>
              </div>
            ) : (
              <>
                <div className="section-label">ЗАЯВКА</div>
                <h3 className="modal-heading">{modalTitle}</h3>
                <form className="modal-form" onSubmit={handleSubmit}>
                  <input
                    type="text"
                    placeholder="Имя и фамилия"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                  <input
                    type="text"
                    placeholder="Телефон или Telegram"
                    value={contact}
                    onChange={(e) => setContact(e.target.value)}
                    required
                  />
                  <button type="submit" className="main-btn">
                    Отправить
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default App;