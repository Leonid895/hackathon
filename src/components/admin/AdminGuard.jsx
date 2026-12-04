import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/useAuth.js';

export default function AdminGuard() {
  const { user, role, loading, authError, signOut } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <main className="admin-state">
        <p>Проверяем доступ...</p>
      </main>
    );
  }

  if (!user) {
    return (
      <Navigate
        to="/admin/login"
        state={{ from: location }}
        replace
      />
    );
  }

  if (authError || !role) {
    return (
      <main className="admin-state">
        <h1>Нет доступа к панели</h1>
        <p>
          {authError
            ? 'Не удалось загрузить данные сотрудника. Попробуйте войти снова.'
            : 'Для аккаунта ещё не назначена роль. Обратитесь к администратору.'}
        </p>
        <button className="admin-primary-button" onClick={signOut}>
          Выйти из аккаунта
        </button>
      </main>
    );
  }

  return <Outlet />;
}