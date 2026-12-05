import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/useAuth.js';

const roleNames = {
  admin: 'Администратор',
  manager: 'Менеджер',
  viewer: 'Наблюдатель',
};

export default function AdminHomePage() {
  const { user, profile, role, signOut } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState('');

  async function handleSignOut() {
    const { error: signOutError } = await signOut();

    if (signOutError) {
      setError('Не удалось выйти из аккаунта.');
      return;
    }

    navigate('/admin/login', { replace: true });
  }

  return (
    <main className="admin-state">
      <h1>Панель управления</h1>

      <p>
        Добро пожаловать, {profile?.display_name || user?.email}!
      </p>

      <p>
        Ваша роль: <strong>{roleNames[role] || role}</strong>
      </p>

      <p>Авторизация Supabase работает.</p>

      {error && <p role="alert">{error}</p>}

      <Link to="/admin/events">Управление мероприятиями</Link>

      <Link to="/admin/requests">
        Перейти к заявкам
      </Link>

      <Link to="/admin/staff">
        Управление сотрудниками
      </Link>

      <button
        className="admin-primary-button"
        onClick={handleSignOut}
      >
        Выйти
      </button>

      <Link to="/">Вернуться на сайт</Link>
    </main>
  );
}