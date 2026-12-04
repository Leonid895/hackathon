import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/useAuth.js';
import './AdminLoginPage.css';

export default function AdminLoginPage() {
  const { user, loading, signIn } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (loading) {
    return (
      <main className="admin-state">
        <p>Загрузка...</p>
      </main>
    );
  }

  if (user) {
    return <Navigate to="/admin" replace />;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const { error: loginError } = await signIn(
        email.trim(),
        password
      );

      if (loginError) {
        setError('Не удалось войти. Проверьте почту и пароль.');
        return;
      }

      navigate('/admin', { replace: true });
    } catch {
      setError('Ошибка подключения. Попробуйте ещё раз.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="admin-login-page">
      <section className="admin-login-card">
        <div className="admin-login-logo">ВСК</div>

        <p className="admin-login-eyebrow">
          ВНУТРЕННЯЯ СИСТЕМА
        </p>

        <h1>Панель управления</h1>

        <p className="admin-login-description">
          Войдите с помощью учётной записи сотрудника.
        </p>

        <form onSubmit={handleSubmit}>
          <label htmlFor="admin-email">Рабочая почта</label>
          <input
            id="admin-email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="name@example.com"
            autoComplete="username"
            required
          />

          <label htmlFor="admin-password">Пароль</label>
          <input
            id="admin-password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Введите пароль"
            autoComplete="current-password"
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
            {submitting ? 'Входим...' : 'Войти'}
          </button>
        </form>

        <Link className="admin-login-back" to="/">
          Вернуться на сайт
        </Link>
      </section>
    </main>
  );
}