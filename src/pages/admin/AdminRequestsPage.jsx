import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { RefreshCw, Search, Inbox } from 'lucide-react';

import { supabase } from '../../lib/supabase.js';
import './AdminRequestsPage.css';

const statusNames = {
  new: 'Новая',
  in_progress: 'В работе',
  processed: 'Обработана',
  archived: 'В архиве',
};

const typeNames = {
  contact: 'Обращение',
  internship: 'Стажировка',
};

function formatDate(value) {
  return new Intl.DateTimeFormat('ru-RU', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value));
}

export default function AdminRequestsPage() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');

  const loadRequests = useCallback(async () => {
    const { data, error: requestError } = await supabase
      .from('requests')
      .select(`
        id,
        created_at,
        request_type,
        first_name,
        last_name,
        email,
        phone,
        topic,
        position,
        message,
        status,
        assigned_to,
        email_notification_status
      `)
      .order('created_at', { ascending: false })
      .limit(100);

    if (requestError) {
      setError('Не удалось загрузить заявки. Проверьте подключение и права доступа.');
      console.error('Loading requests failed:', requestError);
    } else {
      setRequests(data ?? []);
    }

    setLoading(false);
  }, []);

  useEffect(() => {
    void Promise.resolve().then(() => loadRequests());
  }, [loadRequests]);

  function refreshRequests() {
    setLoading(true);
    setError('');
    void loadRequests();
  }

  const filteredRequests = useMemo(() => {
    const query = search.trim().toLocaleLowerCase('ru-RU');

    return requests.filter((request) => {
      const matchesSearch = !query || [
        request.first_name,
        request.last_name,
        request.email,
        request.phone,
        request.topic,
        request.position,
      ].some((value) =>
        String(value ?? '').toLocaleLowerCase('ru-RU').includes(query)
      );

      const matchesStatus =
        statusFilter === 'all' || request.status === statusFilter;

      const matchesType =
        typeFilter === 'all' || request.request_type === typeFilter;

      return matchesSearch && matchesStatus && matchesType;
    });
  }, [requests, search, statusFilter, typeFilter]);

  return (
    <main className="admin-requests-page">
      <div className="admin-requests-content">
        <header className="admin-requests-header">
          <div>
            <Link to="/admin" className="admin-back-link">
              ← Панель управления
            </Link>

            <p className="admin-requests-eyebrow">
              УПРАВЛЕНИЕ ОБРАЩЕНИЯМИ
            </p>

            <h1>Заявки</h1>

            <p className="admin-requests-description">
              Просмотр и поиск обращений с сайта.
            </p>
          </div>

          <button
            className="admin-refresh-button"
            onClick={refreshRequests}
            disabled={loading}
            type="button"
          >
            <RefreshCw size={16} />
            Обновить
          </button>
        </header>

        <section className="admin-requests-panel">
          <div className="admin-requests-toolbar">
            <label className="admin-search">
              <Search size={18} />
              <input
                type="search"
                placeholder="Поиск по имени, почте, телефону..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </label>

            <select
              aria-label="Фильтр по статусу"
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
            >
              <option value="all">Все статусы</option>
              <option value="new">Новые</option>
              <option value="in_progress">В работе</option>
              <option value="processed">Обработанные</option>
              <option value="archived">В архиве</option>
            </select>

            <select
              aria-label="Фильтр по типу"
              value={typeFilter}
              onChange={(event) => setTypeFilter(event.target.value)}
            >
              <option value="all">Все типы</option>
              <option value="contact">Обращения</option>
              <option value="internship">Стажировки</option>
            </select>
          </div>

          <div className="admin-requests-summary">
            Найдено заявок: <strong>{filteredRequests.length}</strong>
            <span> · Загружено последних: {requests.length}</span>
          </div>

          {loading && (
            <div className="admin-requests-message">
              Загружаем заявки...
            </div>
          )}

          {!loading && error && (
            <div className="admin-requests-error" role="alert">
              {error}
              <button onClick={refreshRequests} type="button">
                Повторить
              </button>
            </div>
          )}

          {!loading && !error && filteredRequests.length === 0 && (
            <div className="admin-requests-empty">
              <Inbox size={32} />
              <h2>Заявок не найдено</h2>
              <p>
                {requests.length === 0
                  ? 'Пока в базе нет обращений с сайта.'
                  : 'Попробуйте изменить параметры поиска.'}
              </p>
            </div>
          )}

          {!loading && !error && filteredRequests.length > 0 && (
            <div className="admin-requests-table-wrap">
              <table className="admin-requests-table">
                <thead>
                  <tr>
                    <th>Дата</th>
                    <th>Заявитель</th>
                    <th>Тип</th>
                    <th>Тема / направление</th>
                    <th>Электронная почта</th>
                    <th>Статус</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredRequests.map((request) => (
                    <tr key={request.id}>
                      <td className="admin-request-date">
                        {formatDate(request.created_at)}
                      </td>

                      <td>
                        <Link
                          className="admin-request-name-link"
                          to={`/admin/requests/${request.id}`}
                        >
                          <strong>
                            {request.first_name} {request.last_name}
                          </strong>
                        </Link>
                        {request.phone && (
                          <span className="admin-request-secondary">
                            {request.phone}
                          </span>
                        )}
                      </td>

                      <td>
                        {typeNames[request.request_type] ?? request.request_type}
                      </td>

                      <td>
                        {request.request_type === 'internship'
                          ? request.position
                          : request.topic}
                      </td>

                      <td>
                        <a href={`mailto:${request.email}`}>
                          {request.email}
                        </a>
                      </td>

                      <td>
                        <span className={`admin-status admin-status-${request.status}`}>
                          {statusNames[request.status] ?? request.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}