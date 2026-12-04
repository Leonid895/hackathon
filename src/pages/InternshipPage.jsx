import { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { internshipAreas, internshipBenefits } from '../data/siteContent.js';
import { sendForm } from '../utils/submitForm.js';
import './InternshipPage.css';

const heroImage = `${import.meta.env.BASE_URL}hero.jpg`;

export default function InternshipPage() {
  const [status, setStatus] = useState('idle');
  const [errorMessage, setErrorMessage] = useState('');
  const location = useLocation();

  useEffect(() => {
    const section = new URLSearchParams(location.search).get('section');
    if (section !== 'application') return;

    requestAnimationFrame(() => {
      document.getElementById('application')?.scrollIntoView({ behavior: 'smooth' });
    });
  }, [location.search]);

  async function handleSubmit(event) {
    event.preventDefault();
    const formElement = event.currentTarget;
    setStatus('sending');
    setErrorMessage('');

    try {
      await sendForm(new FormData(formElement), 'Заявка на стажировку в ППК «ВСК»');
      formElement.reset();
      setStatus('success');
    } catch (error) {
      setErrorMessage(error.message);
      setStatus('error');
    }
  }

  return (
    <>
      <section className="internship-hero">
        <div className="internship-hero-inner">
          <div className="internship-hero-copy" data-reveal>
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
          <div className="internship-hero-image" data-reveal>
            <img src={heroImage} alt="Строительная площадка ППК «ВСК»" />
          </div>
        </div>
      </section>

      <section className="section internship-benefits">
        <div className="section-heading" data-reveal>
          <span className="eyebrow">01 / ПОЧЕМУ ВСК</span>
          <h2>Первый опыт, который имеет значение</h2>
          <p>Стажировка — это возможность учиться на практике, задавать вопросы и постепенно брать на себя новые задачи.</p>
        </div>

        <div className="benefits-grid">
          {internshipBenefits.map((benefit) => (
            <article className="benefit-card" data-reveal key={benefit.number}>
              <span>{benefit.number}</span>
              <h3>{benefit.title}</h3>
              <p>{benefit.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="section internship-roles">
        <div className="section-heading" data-reveal>
          <span className="eyebrow">02 / НАПРАВЛЕНИЯ</span>
          <h2>Кого мы ждём</h2>
          <p>Выбери направление, которое ближе к твоей специальности и интересам.</p>
        </div>

        <div className="internship-role-grid">
          {internshipAreas.map((area) => (
            <article className="internship-role-card" data-reveal key={area.number}>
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
          <div className="application-copy" data-reveal>
            <span className="eyebrow eyebrow-light">03 / АНКЕТА</span>
            <h2>Готов начать?</h2>
            <p>
              Заполни анкету — заявка отправится напрямую на электронную почту.
            </p>
            <div className="application-note">
              <CheckCircle2 size={19} />
              <span>Заполнение займёт всего пару минут</span>
            </div>
          </div>

          <form className="application-form" data-reveal onSubmit={handleSubmit}>
            <h3>Анкета кандидата</h3>
            <label>
              Имя
              <input name="firstName" type="text" autoComplete="given-name" placeholder="Имя" required />
            </label>
            <label>
              Фамилия
              <input name="lastName" type="text" autoComplete="family-name" placeholder="Фамилия" required />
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
            <div className="internship-honeypot" aria-hidden="true">
              <label>Не заполняйте это поле<input name="_honey" type="text" tabIndex="-1" autoComplete="off" /></label>
            </div>
            <label className="application-consent">
              <input name="consent" type="checkbox" value="Согласие дано" required />
              <span>Согласен(на) на передачу указанных данных для ответа на заявку.</span>
            </label>
            <button type="submit" className="button button-blue form-submit" disabled={status === 'sending'}>
              {status === 'sending' ? 'Отправляем…' : 'Отправить заявку'}
              {status !== 'sending' && <ArrowRight size={18} />}
            </button>
            {status === 'success' && (
              <p className="form-status form-status-success" role="status">
                Заявка принята сервисом отправки. Спасибо!
              </p>
            )}
            {status === 'error' && (
              <p className="form-status form-status-error" role="alert">
                {errorMessage}
              </p>
            )}
            <p className="form-footnote">
              Укажи актуальные контактные данные — ответ придёт на оставленную электронную почту.
            </p>
          </form>
        </div>
      </section>
    </>
  );
}
