import { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { contacts, internshipAreas, internshipBenefits } from '../data/siteContent.js';
import './InternshipPage.css';

const heroImage = `${import.meta.env.BASE_URL}hero.jpg`;

export default function InternshipPage() {
  const [submitted, setSubmitted] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const section = new URLSearchParams(location.search).get('section');
    if (section !== 'application') return;

    requestAnimationFrame(() => {
      document.getElementById('application')?.scrollIntoView({ behavior: 'smooth' });
    });
  }, [location.search]);

  function handleSubmit(event) {
    event.preventDefault();

    const form = new FormData(event.currentTarget);
    const name = form.get('name');
    const email = form.get('email');
    const phone = form.get('phone') || 'Не указан';
    const position = form.get('position');
    const message = form.get('message') || 'Нет дополнительного комментария';

    const subject = encodeURIComponent('Заявка на стажировку в ППК «ВСК»');
    const body = encodeURIComponent(
      'Имя: ' + name + '\n' +
      'Почта: ' + email + '\n' +
      'Телефон: ' + phone + '\n' +
      'Направление: ' + position + '\n' +
      'Комментарий: ' + message
    );

    window.location.href = 'mailto:' + contacts.email + '?subject=' + subject + '&body=' + body;
    setSubmitted(true);
  }

  return (
    <>
      <section className="internship-hero">
        <div className="internship-hero-inner">
          <div>
            <span className="eyebrow eyebrow-light">ТВОЙ СЛЕДУЮЩИЙ ШАГ</span>
            <h1>Начни карьеру со стройки будущего</h1>
            <p>
              Получи первый профессиональный опыт, познакомься с командой
              и попробуй себя в задачах настоящей строительной компании.
            </p>
            <a
              className="button button-gold"
              href="#application"
              onClick={(event) => {
                event.preventDefault();
                document.getElementById('application')?.scrollIntoView({ behavior: 'smooth' });
              }}
            >
              Заполнить анкету <ArrowRight size={18} />
            </a>
          </div>
          <div className="internship-hero-image">
            <img src={heroImage} alt="Строительная площадка ППК «ВСК»" />
          </div>
        </div>
      </section>

      <section className="section internship-benefits">
        <div className="section-heading">
          <span className="eyebrow">01 / ПОЧЕМУ ВСК</span>
          <h2>Первый опыт, который имеет значение</h2>
          <p>Стажировка — это возможность учиться на практике, задавать вопросы и постепенно брать на себя новые задачи.</p>
        </div>

        <div className="benefits-grid">
          {internshipBenefits.map((benefit) => (
            <article className="benefit-card" key={benefit.number}>
              <span>{benefit.number}</span>
              <h3>{benefit.title}</h3>
              <p>{benefit.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="section internship-roles">
        <div className="section-heading">
          <span className="eyebrow">02 / НАПРАВЛЕНИЯ</span>
          <h2>Кого мы ждём</h2>
          <p>Выбери направление, которое ближе к твоей специальности и интересам.</p>
        </div>

        <div className="internship-role-grid">
          {internshipAreas.map((area) => (
            <article className="internship-role-card" key={area.number}>
              <span>{area.number}</span>
              <div>
                <small>{area.type}</small>
                <h3>{area.title}</h3>
                <p>{area.text}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="application-section" id="application">
        <div className="application-inner">
          <div className="application-copy">
            <span className="eyebrow eyebrow-light">03 / АНКЕТА</span>
            <h2>Готов начать?</h2>
            <p>
              Заполни форму. Мы подготовим письмо на корпоративную почту —
              останется проверить его и нажать «Отправить» в своём почтовом приложении.
            </p>
            <div className="application-note">
              <CheckCircle2 size={19} />
              <span>Заполнение займёт всего пару минут</span>
            </div>
          </div>

          <form className="application-form" onSubmit={handleSubmit}>
            <h3>Анкета кандидата</h3>
            <label>
              Имя и фамилия
              <input name="name" type="text" placeholder="Как к тебе обращаться" required />
            </label>
            <label>
              Электронная почта
              <input name="email" type="email" placeholder="name@example.com" required />
            </label>
            <label>
              Телефон
              <input name="phone" type="tel" placeholder="+7 (___) ___-__-__" />
            </label>
            <label>
              Интересующее направление
              <select name="position" defaultValue="" required>
                <option value="" disabled>Выбери направление</option>
                {internshipAreas.map((area) => (
                  <option value={area.title} key={area.number}>{area.title}</option>
                ))}
              </select>
            </label>
            <label>
              Комментарий
              <textarea name="message" rows="3" placeholder="Расскажи немного о себе (необязательно)" />
            </label>
            <button type="submit" className="button button-blue form-submit">
              Подготовить письмо <ArrowRight size={18} />
            </button>
            {submitted && (
              <p className="form-status" role="status">
                Проверь, открылось ли почтовое приложение. Заявка ещё не отправлена — её нужно подтвердить там.
              </p>
            )}
            <p className="form-footnote">
              Форма использует почтовое приложение на устройстве и не сохраняет данные на сайте.
            </p>
          </form>
        </div>
      </section>
    </>
  );
}
