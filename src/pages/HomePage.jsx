import { useEffect } from 'react';
import { Link, useLocation, useOutletContext } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Building2, GraduationCap, Users } from 'lucide-react';
import {
  eventFormats,
  internshipAreas,
  specialists,
  contacts,
} from '../data/siteContent.js';
import './HomePage.css';
import './CalendarStrip.css';

const heroImage = `${import.meta.env.BASE_URL}hero.jpg`;

export default function HomePage() {
  const location = useLocation();
  const { openContact } = useOutletContext();

  useEffect(() => {
    const section = new URLSearchParams(location.search).get('section');

    if (!section) {
      window.scrollTo({ top: 0, behavior: 'auto' });
      return;
    }

    requestAnimationFrame(() => {
      document.getElementById(section)?.scrollIntoView({ behavior: 'smooth' });
    });
  }, [location.search]);

  return (
    <>
      <section className="home-hero">
        <div className="home-hero-inner">
          <div className="hero-copy" data-reveal>
            <span className="eyebrow eyebrow-light">ВОЗМОЖНОСТИ ДЛЯ МОЛОДЁЖИ</span>
            <h1>Начни карьеру в военно-строительной компании</h1>
            <p>
              Практика, стажировки и профессиональное развитие в команде,
              которая создаёт важные для страны объекты.
            </p>
            <div className="hero-buttons">
              <Link className="button button-blue" to="/internship">
                Стажировки и практика <ArrowRight size={18} />
              </Link>
              <Link className="button button-outline" to="/history">
                О движении
              </Link>
            </div>
            <div className="hero-note">
              <span className="hero-note-line" />
              Для студентов, выпускников и специалистов 18–35 лет
            </div>
          </div>

          <div className="hero-image-wrap" data-reveal>
            <img src={heroImage} alt="Строительная деятельность ППК «ВСК»" />
            <div className="hero-image-caption">
              <strong>Твой профессиональный старт</strong>
              <span>Учись. Пробуй. Создавай.</span>
            </div>
          </div>
        </div>
        <div className="hero-bottom-line">
          <span>ППК «ВСК»</span>
          <span>АКТИВ МОЛОДЁЖИ</span>
          <span>КАРЬЕРА • ПРАКТИКА • РАЗВИТИЕ</span>
        </div>
      </section>

      <section className="section about-section" id="about">
        <div className="section-heading" data-reveal>
          <span className="eyebrow">01 / О ДВИЖЕНИИ</span>
          <h2>Актив молодёжи ППК «ВСК»</h2>
          <p>
            Объединяем молодых специалистов, студентов и выпускников.
            Помогаем знакомиться с профессией, находить единомышленников
            и делать первые шаги в большой строительной отрасли.
          </p>
        </div>

        <div className="about-features">
          <article className="feature-card" data-reveal>
            <span className="feature-icon"><GraduationCap size={23} /></span>
            <h3>Профессиональный старт</h3>
            <p>Практика и стажировки, которые помогают применить знания в реальных задачах.</p>
          </article>
          <article className="feature-card" data-reveal>
            <span className="feature-icon"><Users size={23} /></span>
            <h3>Сильное окружение</h3>
            <p>Общение с молодыми специалистами, наставниками и экспертами компании.</p>
          </article>
          <article className="feature-card" data-reveal>
            <span className="feature-icon"><Building2 size={23} /></span>
            <h3>Большие проекты</h3>
            <p>Знакомство с современной строительной отраслью и масштабными объектами.</p>
          </article>
        </div>
      </section>

      <section className="section team-section">
        <div className="section-heading section-heading-row" data-reveal>
          <div>
            <span className="eyebrow">02 / КОМАНДА</span>
            <h2>Наши молодые специалисты</h2>
          </div>
          <p>В строительстве много разных профессий. Найди направление, которое подходит именно тебе.</p>
        </div>

        <div className="specialist-grid">
          {specialists.map((person) => (
            <article className="specialist-card" data-reveal key={person.number}>
              <div className="specialist-number">{person.number}</div>
              <div className="specialist-symbol">{person.title.slice(0, 1)}</div>
              <div>
                <h3>{person.title}</h3>
                <p>{person.text}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="section events-section" id="events">
        <div className="section-heading" data-reveal>
          <span className="eyebrow eyebrow-light">03 / ВСТРЕЧИ И СОБЫТИЯ</span>
          <h2>Мероприятия Актива</h2>
          <p>Знакомься с отраслью не только по учебникам — участвуй, задавай вопросы и пробуй новое.</p>
        </div>

        <div className="event-grid">
          {eventFormats.map((event) => (
            <article className="event-card" data-reveal key={event.number}>
              <div className="event-card-top">
                <span>{event.label}</span>
                <span>{event.number}</span>
              </div>
              <h3>{event.title}</h3>
              <p>{event.text}</p>
              <Link to="/internship" className="event-more">
                Узнать о возможностях <ArrowUpRight size={16} />
              </Link>
            </article>
          ))}
        </div>
      </section>

      <section className="calendar-strip">
        <div data-reveal>
          <span className="eyebrow">04 / АФИША</span>
          <h2>Ближайшие мероприятия</h2>
          <p>
            Актуальные даты, места проведения и регистрация публикуются
            в официальном канале компании.
          </p>
        </div>
        <a data-reveal className="button button-blue" href={contacts.maxChannel} target="_blank" rel="noreferrer">
          Смотреть афишу <ArrowUpRight size={17} />
        </a>
      </section>

      <section className="section opportunities-section">
        <div className="section-heading section-heading-row" data-reveal>
          <div>
            <span className="eyebrow">05 / КАРЬЕРА</span>
            <h2>Стажировки и практика</h2>
          </div>
          <Link className="text-link" to="/internship">
            Все подробности <ArrowRight size={18} />
          </Link>
        </div>

        <div className="areas-grid">
          {internshipAreas.map((area) => (
            <Link className="area-card" data-reveal to="/internship" key={area.number}>
              <div className="area-card-top">
                <span>{area.type}</span>
                <span>{area.number}</span>
              </div>
              <h3>{area.title}</h3>
              <p>{area.text}</p>
              <span className="area-arrow"><ArrowUpRight size={18} /></span>
            </Link>
          ))}
        </div>

        <div className="opportunity-banner" data-reveal>
          <div>
            <span className="eyebrow eyebrow-light">СЛЕДУЮЩИЙ ШАГ</span>
            <h3>Готов попробовать себя в деле?</h3>
            <p>Расскажи о себе — подготовим письмо для отдела компании.</p>
          </div>
          <Link className="button button-white" to="/internship?section=application">
            Заполнить анкету <ArrowRight size={18} />
          </Link>
        </div>
      </section>

      <section className="contact-banner" id="contacts">
        <div data-reveal>
          <span className="eyebrow eyebrow-light">БУДЕМ НА СВЯЗИ</span>
          <h2>Есть вопросы? Напиши нам.</h2>
          <p>
            По вопросам стажировок и практики можно связаться с компанией
            по электронной почте или через официальный канал.
          </p>
        </div>
        <div className="contact-actions" data-reveal>
          <button className="button button-blue" type="button" onClick={openContact}>
            Написать нам <ArrowUpRight size={17} />
          </button>
          <a className="contact-secondary" href={contacts.maxChannel} target="_blank" rel="noreferrer">
            МАХ «Военстрой» <ArrowUpRight size={16} />
          </a>
        </div>
      </section>
    </>
  );
}
