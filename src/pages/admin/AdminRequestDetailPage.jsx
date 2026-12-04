import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, RefreshCw, Save, Send } from 'lucide-react';

import { useAuth } from '../../context/useAuth.js';
import { supabase } from '../../lib/supabase.js';
import './AdminRequestDetailPage.css';

const statusNames = {
  new: 'Новая',
  in_progress: 'В работе',
  processed: 'Обработана',
  archived: 'В архиве',
};

const typeNames = {
  contact: 'Обращение с сайта',
  internship: 'Заявка на стажировку',
};

const roleNames = {
  admin: 'Администратор',
  manager: 'Менеджер',
  viewer: 'Наблюдатель',
};

const notificationNames = {
  pending: 'Ожидает отправки',
  sent: 'Отправлено',
  failed: 'Ошибка отправки',
  not_configured: 'Не настроено',
};

function formatDate(value) {
  if (!value) return '—';

  return new Intl.DateTimeFormat('ru-RU', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value));
}

function getActivityDescription(item, people) {
  const details = item.details || {};

  if (item.action === 'request_created') {
    return 'Заявка создана';
  }

  if (item.action === 'note_added') {
    return 'Добавлена внутренняя заметка';
  }

  if (item.action === 'request_updated') {
    const changes = [];

    if (details.old_status !== details.new_status) {
      changes.push(
        `Статус: ${statusNames[details.old_status] || details.old_status}`
        + ` → ${statusNames[details.new_status] || details.new_status}`
      );
    }

    if (details.old_assigned_to !== details.new_assigned_to) {
      const oldName =
        people.get(details.old_assigned_to) || 'Не назначен';

      const newName =
        people.get(details.new_assigned_to) || 'Не назначен';

      changes.push(`Ответственный: ${oldName} → ${newName}`);
    }

    return changes.join(' · ') || 'Данные заявки обновлены';
  }

  return item.action;
}

export default function AdminRequestDetailPage() {
  const { id } = useParams();
  const { user, role } = useAuth();

  const canManage = role === 'admin' || role === 'manager';

  const [request, setRequest] = useState(null);
  const [notes, setNotes] = useState([]);
  const [activity, setActivity] = useState([]);
  const [people, setPeople] = useState(new Map());
  const [staff, setStaff] = useState([]);

  const [statusDraft, setStatusDraft] = useState('new');
  const [assignedDraft, setAssignedDraft] = useState('');
  const [noteDraft, setNoteDraft] = useState('');

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [addingNote, setAddingNote] = useState(false);

  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  // Получение данных заявки. Функция только возвращает данные
  // и не изменяет состояние React.
  const fetchData = useCallback(async () => {
    const {
      data: requestData,
      error: requestError,
    } = await supabase
      .from('requests')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (requestError) {
      throw requestError;
    }

    if (!requestData) {
      return {
        request: null,
        notes: [],
        activity: [],
        people: new Map(),
        staff: [],
      };
    }

    const [notesResult, activityResult, staffResult] =
      await Promise.all([
        supabase
          .from('request_notes')
          .select('id, request_id, author_id, body, created_at')
          .eq('request_id', id)
          .order('created_at', { ascending: false }),

        supabase
          .from('request_activity')
          .select('id, actor_id, action, details, created_at')
          .eq('request_id', id)
          .order('created_at', { ascending: false }),

        canManage
          ? supabase.rpc('list_active_assignable_staff')
          : Promise.resolve({ data: [], error: null }),
      ]);

    if (notesResult.error || activityResult.error) {
      throw notesResult.error || activityResult.error;
    }

    const notesData = notesResult.data || [];
    const activityData = activityResult.data || [];
    const staffData = staffResult.data || [];

    const personIds = [
      requestData.assigned_to,
      ...notesData.map((item) => item.author_id),
      ...activityData.map((item) => item.actor_id),
    ].filter(Boolean);

    const uniqueIds = [...new Set(personIds)];

    let peopleData = [];

    if (uniqueIds.length > 0) {
      const {
        data,
        error: peopleError,
      } = await supabase
        .from('profiles')
        .select('id, display_name')
        .in('id', uniqueIds);

      if (peopleError) {
        console.error(
          'Could not load employee names:',
          peopleError
        );
      } else {
        peopleData = data || [];
      }
    }

    const peopleMap = new Map(
      peopleData.map((person) => [
        person.id,
        person.display_name,
      ])
    );

    staffData.forEach((person) => {
      peopleMap.set(person.user_id, person.display_name);
    });

    if (staffResult.error) {
      console.error(
        'Could not load assignable staff:',
        staffResult.error
      );
    }

    return {
      request: requestData,
      notes: notesData,
      activity: activityData,
      people: peopleMap,
      staff: staffData,
    };
  }, [id, canManage]);

  // Запись полученных данных в состояние React.
  const applyData = useCallback((data) => {
    setRequest(data.request);
    setNotes(data.notes);
    setActivity(data.activity);
    setPeople(data.people);
    setStaff(data.staff);

    setStatusDraft(data.request?.status || 'new');
    setAssignedDraft(data.request?.assigned_to || '');
  }, []);

  // Первоначальная загрузка.
  useEffect(() => {
    let active = true;

    async function loadInitialData() {
      try {
        const data = await fetchData();

        if (!active) return;

        applyData(data);
      } catch (loadError) {
        if (!active) return;

        console.error('Request loading failed:', loadError);
        setError('Не удалось загрузить заявку.');
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void loadInitialData();

    return () => {
      active = false;
    };
  }, [fetchData, applyData]);

  // Повторная загрузка данных по кнопке или после изменений.
  const refreshData = useCallback(async ({ showLoader = false } = {}) => {
    if (showLoader) {
      setLoading(true);
    }

    setError('');

    try {
      const data = await fetchData();
      applyData(data);
    } catch (loadError) {
      console.error('Request refresh failed:', loadError);
      setError('Не удалось обновить данные заявки.');
    } finally {
      if (showLoader) {
        setLoading(false);
      }
    }
  }, [fetchData, applyData]);

  // Сохранение изменений заявки.
  async function saveChanges(event) {
    event.preventDefault();

    if (!canManage || !request) return;

    setSaving(true);
    setError('');
    setMessage('');

    try {
      const { data, error: updateError } = await supabase
        .from('requests')
        .update({
          status: statusDraft,
          assigned_to: assignedDraft || null,
        })
        .eq('id', request.id)
        .select('*')
        .single();

      if (updateError) {
        throw updateError;
      }

      setRequest(data);
      setMessage('Изменения сохранены.');

      await refreshData();
    } catch (updateError) {
      console.error('Request update failed:', updateError);

      setError(
        'Не удалось сохранить изменения. Проверьте права доступа.'
      );
    } finally {
      setSaving(false);
    }
  }

  // Добавление внутренней заметки.
  async function addNote(event) {
    event.preventDefault();

    const body = noteDraft.trim();

    if (!canManage || !body || !user) return;

    setAddingNote(true);
    setError('');
    setMessage('');

    try {
      const { error: noteError } = await supabase
        .from('request_notes')
        .insert({
          request_id: id,
          author_id: user.id,
          body,
        });

      if (noteError) {
        throw noteError;
      }

      setNoteDraft('');
      setMessage('Заметка добавлена.');

      await refreshData();
    } catch (noteError) {
      console.error('Adding note failed:', noteError);
      setError('Не удалось добавить заметку.');
    } finally {
      setAddingNote(false);
    }
  }

  // Состояние первоначальной загрузки.
  if (loading) {
    return (
      <main className="admin-detail-state">
        Загружаем заявку...
      </main>
    );
  }

  // Ошибка загрузки.
  if (error && !request) {
    return (
      <main className="admin-detail-state">
        <h1>Ошибка загрузки</h1>

        <p>{error}</p>

        <button
          onClick={() => refreshData({ showLoader: true })}
          type="button"
        >
          Повторить
        </button>
      </main>
    );
  }

  // Заявка не найдена.
  if (!request) {
    return (
      <main className="admin-detail-state">
        <h1>Заявка не найдена</h1>

        <Link to="/admin/requests">
          Вернуться к заявкам
        </Link>
      </main>
    );
  }

  const applicantName =
    `${request.first_name} ${request.last_name}`;

  const assignedName = request.assigned_to
    ? people.get(request.assigned_to) || 'Сотрудник'
    : 'Не назначен';

  return (
    <main className="admin-detail-page">
      <div className="admin-detail-content">

        <Link
          to="/admin/requests"
          className="admin-detail-back"
        >
          <ArrowLeft size={16} />
          Все заявки
        </Link>

        <header className="admin-detail-header">
          <div>
            <p className="admin-detail-eyebrow">
              {typeNames[request.request_type]}
            </p>

            <h1>{applicantName}</h1>

            <p className="admin-detail-subtitle">
              Создана {formatDate(request.created_at)}
            </p>
          </div>

          <span
            className={`admin-status admin-status-${request.status}`}
          >
            {statusNames[request.status]}
          </span>
        </header>

        {error && (
          <div
            className="admin-detail-alert error"
            role="alert"
          >
            {error}
          </div>
        )}

        {message && (
          <div
            className="admin-detail-alert success"
            role="status"
          >
            {message}
          </div>
        )}

        <div className="admin-detail-grid">

          <div className="admin-detail-main">

            {/* Информация о заявителе */}
            <section className="admin-detail-card">
              <h2>Информация о заявителе</h2>

              <div className="admin-detail-info-grid">

                <div>
                  <span>Имя</span>
                  <strong>{applicantName}</strong>
                </div>

                <div>
                  <span>Электронная почта</span>

                  <a href={`mailto:${request.email}`}>
                    {request.email}
                  </a>
                </div>

                <div>
                  <span>Телефон</span>

                  <strong>
                    {request.phone || 'Не указан'}
                  </strong>
                </div>

                <div>
                  <span>Тип заявки</span>

                  <strong>
                    {typeNames[request.request_type]}
                  </strong>
                </div>

                {request.topic && (
                  <div>
                    <span>Тема обращения</span>
                    <strong>{request.topic}</strong>
                  </div>
                )}

                {request.position && (
                  <div>
                    <span>Направление</span>
                    <strong>{request.position}</strong>
                  </div>
                )}

                <div>
                  <span>Уведомление EmailJS</span>

                  <strong>
                    {notificationNames[request.email_notification_status]
                      || request.email_notification_status}
                  </strong>
                </div>

                <div>
                  <span>Согласие на обработку данных</span>

                  <strong>
                    {request.consent ? 'Получено' : 'Не получено'}
                  </strong>
                </div>

                <div>
                  <span>Дата согласия</span>

                  <strong>
                    {formatDate(request.consent_at)}
                  </strong>
                </div>

              </div>

              {request.source_page && (
                <div className="admin-detail-source">
                  <span>Источник заявки</span>

                  <a
                    href={request.source_page}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Открыть страницу
                  </a>
                </div>
              )}
            </section>

            {/* Сообщение заявителя */}
            <section className="admin-detail-card">
              <h2>Сообщение</h2>

              <p className="admin-detail-message">
                {request.message || 'Заявитель не оставил сообщение.'}
              </p>
            </section>

            {/* Внутренние заметки */}
            <section className="admin-detail-card">
              <div className="admin-detail-section-heading">
                <h2>Внутренние заметки</h2>

                <span>{notes.length}</span>
              </div>

              {notes.length === 0 && (
                <p className="admin-detail-muted">
                  Пока нет заметок по этой заявке.
                </p>
              )}

              <div className="admin-notes-list">
                {notes.map((note) => (
                  <article
                    className="admin-note"
                    key={note.id}
                  >
                    <div className="admin-note-header">
                      <strong>
                        {people.get(note.author_id) || 'Сотрудник'}
                      </strong>

                      <time>
                        {formatDate(note.created_at)}
                      </time>
                    </div>

                    <p>{note.body}</p>
                  </article>
                ))}
              </div>

              {canManage && (
                <form
                  className="admin-note-form"
                  onSubmit={addNote}
                >
                  <label htmlFor="admin-note-input">
                    Добавить заметку
                  </label>

                  <textarea
                    id="admin-note-input"
                    value={noteDraft}
                    onChange={(event) =>
                      setNoteDraft(event.target.value)
                    }
                    placeholder="Напишите внутренний комментарий..."
                    maxLength={4000}
                    rows={4}
                    required
                  />

                  <button
                    className="admin-primary-button"
                    type="submit"
                    disabled={addingNote || !noteDraft.trim()}
                  >
                    <Send size={15} />

                    {addingNote
                      ? 'Добавляем...'
                      : 'Добавить заметку'}
                  </button>
                </form>
              )}
            </section>

          </div>

          {/* Правая колонка */}
          <aside className="admin-detail-sidebar">

            {/* Обработка заявки */}
            <section className="admin-detail-card">
              <h2>Обработка заявки</h2>

              <div className="admin-detail-assigned">
                <span>Текущий ответственный</span>

                <strong>{assignedName}</strong>
              </div>

              {canManage ? (
                <form
                  className="admin-detail-edit-form"
                  onSubmit={saveChanges}
                >
                  <label htmlFor="request-status">
                    Статус
                  </label>

                  <select
                    id="request-status"
                    value={statusDraft}
                    onChange={(event) =>
                      setStatusDraft(event.target.value)
                    }
                  >
                    <option value="new">Новая</option>
                    <option value="in_progress">В работе</option>
                    <option value="processed">Обработана</option>
                    <option value="archived">В архиве</option>
                  </select>

                  <label htmlFor="request-assignee">
                    Ответственный
                  </label>

                  <select
                    id="request-assignee"
                    value={assignedDraft}
                    onChange={(event) =>
                      setAssignedDraft(event.target.value)
                    }
                  >
                    <option value="">Не назначен</option>

                    {staff.map((person) => (
                      <option
                        key={person.user_id}
                        value={person.user_id}
                      >
                        {person.display_name} — {roleNames[person.role]}
                      </option>
                    ))}
                  </select>

                  {staff.length === 0 && (
                    <p className="admin-detail-hint">
                      Пока нет сотрудников с ролью менеджера
                      или администратора.
                    </p>
                  )}

                  <button
                    className="admin-primary-button"
                    type="submit"
                    disabled={saving}
                  >
                    <Save size={15} />

                    {saving
                      ? 'Сохраняем...'
                      : 'Сохранить изменения'}
                  </button>
                </form>
              ) : (
                <p className="admin-detail-readonly">
                  У вас роль наблюдателя. Изменять заявки нельзя.
                </p>
              )}
            </section>

            {/* История действий */}
            <section className="admin-detail-card">
              <div className="admin-detail-section-heading">
                <h2>История действий</h2>

                <button
                  className="admin-icon-button"
                  onClick={() => refreshData()}
                  type="button"
                  aria-label="Обновить историю"
                >
                  <RefreshCw size={15} />
                </button>
              </div>

              {activity.length === 0 && (
                <p className="admin-detail-muted">
                  История пока пуста.
                </p>
              )}

              <div className="admin-activity-list">
                {activity.map((item) => (
                  <article
                    className="admin-activity-item"
                    key={item.id}
                  >
                    <span className="admin-activity-dot" />

                    <div>
                      <strong>
                        {getActivityDescription(item, people)}
                      </strong>

                      <p>
                        {people.get(item.actor_id) || 'Система'}
                      </p>

                      <time>
                        {formatDate(item.created_at)}
                      </time>
                    </div>
                  </article>
                ))}
              </div>
            </section>

          </aside>
        </div>
      </div>
    </main>
  );
}