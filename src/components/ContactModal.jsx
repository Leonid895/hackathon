import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowRight, X } from 'lucide-react';
import { sendForm } from '../utils/submitForm.js';
import './ContactModal.css';

export default function ContactModal({ onClose }) {
  const [status, setStatus] = useState('idle');
  const [errorMessage, setErrorMessage] = useState('');
  const firstNameRef = useRef(null);
  const statusRef = useRef(status);

  useEffect(() => {
    statusRef.current = status;
  }, [status]);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    const previousActiveElement = document.activeElement;
    document.body.style.overflow = 'hidden';
    firstNameRef.current?.focus();

    function handleKeyDown(event) {
      if (event.key === 'Escape' && statusRef.current !== 'sending') {
        onClose();
      }
    }

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
      previousActiveElement?.focus?.();
    };
  }, [onClose]);

  async function handleSubmit(event) {
    event.preventDefault();
    const formElement = event.currentTarget;
    setStatus('sending');
    setErrorMessage('');

    try {
      await sendForm(new FormData(formElement), 'Обращение с сайта ППК «ВСК»');
      formElement.reset();
      setStatus('success');
    } catch (error) {
      setErrorMessage(error.message);
      setStatus('error');
    }
  }

  function handleBackdropMouseDown(event) {
    if (event.target === event.currentTarget && status !== 'sending') {
      onClose();
    }
  }

  return createPortal(
    <div className="contact-modal-backdrop" onMouseDown={handleBackdropMouseDown}>
      <section
        className="contact-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="contact-modal-title"
        aria-describedby="contact-modal-description"
      >
        <div className="contact-modal-heading">
          <div>
            <span className="eyebrow">ОБРАТНАЯ СВЯЗЬ</span>
            <h2 id="contact-modal-title">Напишите нам</h2>
            <p id="contact-modal-description">
              Заполните форму — сообщение придёт на электронную почту, и мы сможем ответить вам.
            </p>
          </div>
          <button
            className="contact-modal-close"
            type="button"
            aria-label="Закрыть форму"
            onClick={onClose}
            disabled={status === 'sending'}
          >
            <X size={21} />
          </button>
        </div>

        <form className="contact-form" onSubmit={handleSubmit}>
          <div className="contact-form-grid">
            <label className="contact-field">
              Имя
              <input ref={firstNameRef} name="firstName" type="text" autoComplete="given-name" placeholder="Ваше имя" required />
            </label>
            <label className="contact-field">
              Фамилия
              <input name="lastName" type="text" autoComplete="family-name" placeholder="Ваша фамилия" required />
            </label>
            <label className="contact-field">
              Электронная почта
              <input name="email" type="email" autoComplete="email" placeholder="name@example.com" required />
            </label>
            <label className="contact-field">
              Телефон <span>(необязательно)</span>
              <input name="phone" type="tel" autoComplete="tel" placeholder="+7 (___) ___-__-__" />
            </label>
            <label className="contact-field contact-field-full">
              Тема обращения
              <select name="topic" defaultValue="" required>
                <option value="" disabled>Выберите тему</option>
                <option value="Стажировка и практика">Стажировка и практика</option>
                <option value="Мероприятия и актив молодёжи">Мероприятия и актив молодёжи</option>
                <option value="Сотрудничество">Сотрудничество</option>
                <option value="Другой вопрос">Другой вопрос</option>
              </select>
            </label>
            <label className="contact-field contact-field-full">
              Сообщение
              <textarea name="message" rows="4" minLength="5" placeholder="Напишите, чем мы можем помочь" required />
            </label>
          </div>

          <div className="contact-honeypot" aria-hidden="true">
            <label>
              Не заполняйте это поле
              <input name="_honey" type="text" tabIndex="-1" autoComplete="off" />
            </label>
          </div>

          <label className="contact-consent">
            <input name="consent" type="checkbox" value="Согласие дано" required />
            <span>Согласен(на) на передачу указанных данных для ответа на обращение.</span>
          </label>

          <button className="button button-blue contact-submit" type="submit" disabled={status === 'sending'}>
            {status === 'sending' ? 'Отправляем…' : 'Отправить сообщение'}
            {status !== 'sending' && <ArrowRight size={18} />}
          </button>

          {status === 'success' && (
            <p className="contact-status contact-status-success" role="status">
              Сообщение принято сервисом отправки. Спасибо за обращение!
            </p>
          )}
          {status === 'error' && (
            <p className="contact-status contact-status-error" role="alert">
              {errorMessage}
            </p>
          )}

          <p className="contact-form-note">
            Тестовая версия: обращения отправляются через FormSubmit на временный адрес. Перед запуском адрес получателя нужно заменить на корпоративный.
          </p>
        </form>
      </section>
    </div>,
    document.body
  );
}
