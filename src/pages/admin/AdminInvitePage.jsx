import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';

import { useAuth } from "../../context/useAuth.js";
import { supabase } from '../../lib/supabase.js';
import './AdminLoginPage.css';

export default function AdminInvitePage() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const callbackError = new URLSearchParams(location.search).get('error');

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');

    if (password.length < 8) {
      setError('Пароль должен содержать минимум 8 символов.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Пароли не совпадают.');
      return;
    }

    setSubmitting(true);

    try {
      const { error: updateError } = await supabase.auth.updateUser({
        password,
      });

      if (updateError) {
        setError(updateError.message);
        return;
      }

      navigate('/admin', { replace: true });
    } catch {
      setError('Не удалось сохранить пароль. Попробуйте ещё раз.');
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return <main className="admin-state">Проверяем приглашение...</main>;
  }

  if (callbackError || !user) {
    return (
      <main className="admin-login-page">
        <section className="admin-login-card">
          <div className="admin-login-logo">ВСК</div>
          <h1>Не удалось принять приглашение</h1>
          <p className="admin-login-description">
            {callbackError
              ? 'Ссылка недействительна или срок её действия истёк.'
              : 'Сессия приглашения не найдена. Возможно, ссылка уже использована или устарела.'}
          </p>
          <Link className="admin-login-back" to="/admin/login">
            Перейти ко входу
          </Link>
        </section>
      </main>
    );
  }

  return (
    <main className="admin-login-page">
      <section className="admin-login-card">
        <div className="admin-login-logo">ВСК</div>

        <p className="admin-login-eyebrow">ПРИГЛАШЕНИЕ СОТРУДНИКА</p>

        <h1>Завершение регистрации</h1>

        <p className="admin-login-description">
          Приглашение отправлено на {user.email}.
          Придумайте пароль для входа в систему.
        </p>

        <form onSubmit={handleSubmit}>
          <label htmlFor="invite-password">Новый пароль</label>
          <input
            id="invite-password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="new-password"
            minLength={8}
            required
          />

          <label htmlFor="invite-confirm-password">Повторите пароль</label>
          <input
            id="invite-confirm-password"
            type="password"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            autoComplete="new-password"
            minLength={8}
            required
          />

          {error && (
            <p className="admin-login-error" role="alert">
              {error}
            </p>
          )}

          <button
            className="admin-primary-button"
            type="submit"
            disabled={submitting}
          >
            {submitting ? 'Сохраняем...' : 'Создать пароль'}
          </button>
        </form>
      </section>
    </main>
  );
}