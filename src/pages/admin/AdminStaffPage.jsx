import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  RefreshCw,
  UserPlus,
  Shield,
  Users,
  UserX,
  UserCheck,
  Copy,
} from 'lucide-react';

import { FunctionsHttpError } from '@supabase/supabase-js';
import { useAuth } from '../../context/useAuth.js';
import { supabase } from '../../lib/supabase.js';
import './AdminStaffPage.css';

const roleNames = {
  admin: 'Администратор',
  manager: 'Менеджер',
  viewer: 'Наблюдатель',
};

async function getFunctionError(error) {
  if (error instanceof FunctionsHttpError) {
    try {
      const payload = await error.context.json();

      if (typeof payload?.error === 'string') {
        return payload.error;
      }

      if (typeof payload?.message === 'string') {
        return payload.message;
      }
    } catch {
      // Не удалось прочитать тело ответа.
    }
  }

  return error?.message || 'Произошла ошибка. Попробуйте ещё раз.';
}

export default function AdminStaffPage() {
  const { user, role } = useAuth();

  const [staff, setStaff] = useState([]);
  const [roleDrafts, setRoleDrafts] = useState({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [savingUser, setSavingUser] = useState(null);

  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [inviteRole, setInviteRole] = useState('viewer');

  const [inviteMode, setInviteMode] = useState('email');
  const [generatedInviteLink, setGeneratedInviteLink] = useState('');
  const [copiedInviteLink, setCopiedInviteLink] = useState(false);

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const isAdmin = role === 'admin';

  const activeAdminCount = staff.filter(
    (member) =>
      member.role === 'admin' && member.disabled_at === null
  ).length;

  const fetchStaff = useCallback(async () => {
    const [rolesResult, profilesResult] = await Promise.all([
      supabase
        .from('user_roles')
        .select('user_id, role, created_at, updated_at')
        .order('created_at', { ascending: true }),

      supabase
        .from('profiles')
        .select('id, display_name, disabled_at')
        .order('display_name'),
    ]);

    if (rolesResult.error) throw rolesResult.error;
    if (profilesResult.error) throw profilesResult.error;

    const profiles = new Map(
      (profilesResult.data || []).map((item) => [
        item.id,
        {
          display_name: item.display_name,
          disabled_at: item.disabled_at,
        },
      ])
    );

    return (rolesResult.data || []).map((item) => {
      const profile = profiles.get(item.user_id);

      return {
        ...item,
        display_name: profile?.display_name || 'Без имени',
        disabled_at: profile?.disabled_at ?? null,
      };
    });
  }, []);

  const applyStaff = useCallback((members) => {
    setStaff(members);

    setRoleDrafts(
      Object.fromEntries(
        members.map((item) => [item.user_id, item.role])
      )
    );
  }, []);

  const refreshStaff = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const members = await fetchStaff();
      applyStaff(members);
    } catch (loadError) {
      console.error('Staff loading failed:', loadError);
      setError('Не удалось загрузить список сотрудников.');
    } finally {
      setLoading(false);
    }
  }, [fetchStaff, applyStaff]);

  useEffect(() => {
    if (!isAdmin) return;

    let active = true;

    async function loadInitialStaff() {
      try {
        const members = await fetchStaff();

        if (!active) return;

        applyStaff(members);
      } catch (loadError) {
        if (!active) return;

        console.error('Staff loading failed:', loadError);
        setError('Не удалось загрузить список сотрудников.');
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadInitialStaff();

    return () => {
      active = false;
    };
  }, [isAdmin, fetchStaff, applyStaff]);

  async function handleInvite(event) {
    event.preventDefault();

    setSubmitting(true);
    setError('');
    setSuccess('');
    setGeneratedInviteLink('');
    setCopiedInviteLink(false);

    try {
      const { data, error: inviteError } =
        await supabase.functions.invoke('invite-staff', {
          body: {
            email: email.trim(),
            displayName: displayName.trim(),
            role: inviteRole,
            deliveryMode: inviteMode,
          },
        });

      if (inviteError) {
        throw new Error(await getFunctionError(inviteError));
      }

      if (!data?.success) {
        throw new Error(
          data?.error || 'Не удалось создать приглашение.'
        );
      }

      if (inviteMode === 'link') {
        if (!data.inviteLink) {
          throw new Error('Сервер не вернул ссылку приглашения.');
        }

        setGeneratedInviteLink(data.inviteLink);
        setSuccess('Ссылка приглашения успешно создана.');
      } else {
        setSuccess('Приглашение отправлено на электронную почту.');
      }

      setEmail('');
      setDisplayName('');
      setInviteRole('viewer');

      await refreshStaff();
    } catch (inviteError) {
      console.error('Staff invitation failed:', inviteError);

      setError(
        inviteError.message || 'Ошибка приглашения сотрудника.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function copyInviteLink() {
    if (!generatedInviteLink) return;

    try {
      await navigator.clipboard.writeText(generatedInviteLink);
      setCopiedInviteLink(true);
    } catch (copyError) {
      console.error('Copy failed:', copyError);
      setError(
        'Не удалось скопировать автоматически. ' +
        'Выдели ссылку в поле и нажми Ctrl+C.'
      );
    }
  }

  async function handleRoleUpdate(userId) {
    const newRole = roleDrafts[userId];

    const currentMember = staff.find(
      (item) => item.user_id === userId
    );

    if (
      !currentMember ||
      newRole === currentMember.role ||
      currentMember.disabled_at !== null
    ) {
      return;
    }

    if (
      userId === user?.id &&
      newRole !== 'admin' &&
      activeAdminCount <= 1
    ) {
      setError(
        'Нельзя понизить последнего администратора. ' +
        'Сначала назначьте другого сотрудника администратором.'
      );

      setSuccess('');
      return;
    }

    setSavingUser(userId);
    setError('');
    setSuccess('');

    try {
      const { data, error: updateError } =
        await supabase.functions.invoke('update-staff-role', {
          body: {
            userId,
            role: newRole,
          },
        });

      if (updateError) {
        throw new Error(await getFunctionError(updateError));
      }

      if (!data?.success) {
        throw new Error(
          data?.error || 'Не удалось изменить роль.'
        );
      }

      setSuccess(
        `Роль сотрудника «${currentMember.display_name}» изменена.`
      );

      await refreshStaff();
    } catch (updateError) {
      console.error('Role update failed:', updateError);
      setError(
        updateError.message || 'Ошибка изменения роли.'
      );
    } finally {
      setSavingUser(null);
    }
  }

  async function handleStaffStatusChange(userId, active) {
    const member = staff.find(
      (item) => item.user_id === userId
    );

    if (!member) return;

    if (userId === user?.id) {
      setError('Нельзя изменить доступ к собственному аккаунту.');
      return;
    }

    if (
      !active &&
      member.role === 'admin' &&
      activeAdminCount <= 1
    ) {
      setError(
        'Нельзя уволить последнего активного администратора.'
      );
      return;
    }

    const action = active
      ? 'восстановить доступ'
      : 'уволить сотрудника';

    const confirmed = window.confirm(
      `Вы действительно хотите ${action}: ${member.display_name}?`
    );

    if (!confirmed) return;

    setSavingUser(userId);
    setError('');
    setSuccess('');

    try {
      const { data, error: statusError } =
        await supabase.functions.invoke('set-staff-active', {
          body: {
            userId,
            active,
          },
        });

      if (statusError) {
        throw new Error(await getFunctionError(statusError));
      }

      if (!data?.success) {
        throw new Error(
          data?.error || 'Не удалось изменить доступ сотрудника.'
        );
      }

      const defaultMessage = active
        ? `Доступ сотрудника «${member.display_name}» восстановлен.`
        : `Сотрудник «${member.display_name}» уволен. Доступ отключён.`;

      setSuccess(data.warning || defaultMessage);

      await refreshStaff();
    } catch (statusError) {
      console.error('Staff status update failed:', statusError);
      setError(
        statusError.message || 'Ошибка изменения доступа сотрудника.'
      );
    } finally {
      setSavingUser(null);
    }
  }

  if (!isAdmin) {
    return (
      <main className="staff-page-state">
        <Shield size={32} />

        <h1>Недостаточно прав</h1>

        <p>
          Управление сотрудниками доступно только администраторам.
        </p>

        <Link to="/admin">Вернуться в панель</Link>
      </main>
    );
  }

  return (
    <main className="admin-staff-page">
      <div className="admin-staff-content">

        <Link to="/admin" className="admin-staff-back">
          ← Панель управления
        </Link>

        <header className="admin-staff-header">
          <div>
            <p className="admin-staff-eyebrow">
              АДМИНИСТРИРОВАНИЕ
            </p>

            <h1>Сотрудники</h1>

            <p>
              Приглашение сотрудников, управление ролями и доступом.
            </p>
          </div>

          <button
            className="admin-staff-refresh"
            onClick={refreshStaff}
            disabled={loading}
            type="button"
          >
            <RefreshCw size={16} />
            Обновить
          </button>
        </header>

        {error && (
          <div className="admin-staff-alert error" role="alert">
            {error}
          </div>
        )}

        {success && (
          <div className="admin-staff-alert success" role="status">
            {success}
          </div>
        )}

        <section className="admin-staff-card">
          <div className="admin-staff-card-heading">
            <UserPlus size={20} />
            <h2>Пригласить сотрудника</h2>
          </div>

          <form
            className="admin-staff-invite-form"
            onSubmit={handleInvite}
          >
            <div>
              <label htmlFor="staff-name">
                Имя сотрудника
              </label>

              <input
                id="staff-name"
                value={displayName}
                onChange={(event) =>
                  setDisplayName(event.target.value)
                }
                placeholder="Например, Иван Иванов"
                maxLength={120}
              />
            </div>

            <div>
              <label htmlFor="staff-email">
                Электронная почта
              </label>

              <input
                id="staff-email"
                type="email"
                value={email}
                onChange={(event) =>
                  setEmail(event.target.value)
                }
                placeholder="name@example.com"
                required
              />
            </div>

            <div>
              <label htmlFor="staff-role">Роль</label>

              <select
                id="staff-role"
                value={inviteRole}
                onChange={(event) =>
                  setInviteRole(event.target.value)
                }
              >
                <option value="viewer">Наблюдатель</option>
                <option value="manager">Менеджер</option>
                <option value="admin">Администратор</option>
              </select>
            </div>

            <div>
              <label htmlFor="staff-invite-mode">
                Способ приглашения
              </label>

              <select
                id="staff-invite-mode"
                value={inviteMode}
                onChange={(event) => {
                  setInviteMode(event.target.value);
                  setGeneratedInviteLink('');
                  setCopiedInviteLink(false);
                }}
              >
                <option value="email">
                  Отправить письмо
                </option>

                <option value="link">
                  Создать ссылку без письма
                </option>
              </select>
            </div>

            <button
              className="admin-staff-primary"
              type="submit"
              disabled={submitting}
            >
              <UserPlus size={16} />

              {submitting
                ? (inviteMode === 'link' ? 'Создаём ссылку...' : 'Отправляем...')
                : (inviteMode === 'link'
                  ? 'Сгенерировать ссылку'
                  : 'Отправить приглашение')}
            </button>
          </form>

          {generatedInviteLink && (
            <div
              className="admin-staff-alert success"
              style={{ marginTop: 16 }}
            >
              <strong>Ссылка приглашения создана</strong>

              <p>
                Скопируй ссылку и открой её в браузере или отправь
                человеку, которого приглашаешь.
              </p>

              <input
                type="text"
                readOnly
                value={generatedInviteLink}
                onFocus={(event) => event.target.select()}
                style={{
                  width: '100%',
                  marginTop: 10,
                  boxSizing: 'border-box',
                }}
                aria-label="Ссылка приглашения"
              />

              <button
                type="button"
                className="admin-staff-primary"
                onClick={copyInviteLink}
                style={{ marginTop: 10 }}
              >
                <Copy size={16} />
                {copiedInviteLink ? 'Скопировано!' : 'Копировать ссылку'}
              </button>

              <p className="admin-staff-hint">
                Ссылка одноразовая. Не публикуй её в открытом доступе.
              </p>
            </div>
          )}

          <p className="admin-staff-hint">
            {inviteMode === 'link'
              ? 'Письмо отправляться не будет. Ссылка появится здесь после генерации.'
              : 'Сотрудник получит письмо со ссылкой для создания аккаунта.'}
          </p>
        </section>

        <section className="admin-staff-card">
          <div className="admin-staff-card-heading">
            <Users size={20} />

            <h2>Команда</h2>

            <span>{staff.length}</span>
          </div>

          {loading && (
            <p className="admin-staff-empty">
              Загружаем сотрудников...
            </p>
          )}

          {!loading && !error && staff.length === 0 && (
            <p className="admin-staff-empty">
              Сотрудников пока нет.
            </p>
          )}

          {!loading && staff.length > 0 && (
            <div className="admin-staff-table-wrap">
              <table className="admin-staff-table">
                <thead>
                  <tr>
                    <th>Сотрудник</th>
                    <th>Роль</th>
                    <th>Доступ</th>
                    <th>Изменить роль</th>
                    <th>Действие</th>
                  </tr>
                </thead>

                <tbody>
                  {staff.map((member) => {
                    const draft =
                      roleDrafts[member.user_id] || member.role;

                    const changed = draft !== member.role;

                    const isSaving =
                      savingUser === member.user_id;

                    const isActive =
                      member.disabled_at === null;

                    return (
                      <tr
                        key={member.user_id}
                        style={{
                          opacity: isActive ? 1 : 0.6,
                        }}
                      >
                        <td>
                          <strong>{member.display_name}</strong>

                          {member.user_id === user?.id && (
                            <span className="admin-staff-you">
                              Это вы
                            </span>
                          )}
                        </td>

                        <td>
                          <span
                            className={`admin-role-badge role-${member.role}`}
                          >
                            {roleNames[member.role]}
                          </span>
                        </td>

                        <td>
                          <strong>
                            {isActive ? 'Активен' : 'Уволен'}
                          </strong>
                        </td>

                        <td>
                          <select
                            aria-label={`Новая роль: ${member.display_name}`}
                            value={draft}
                            disabled={!isActive || savingUser !== null}
                            onChange={(event) =>
                              setRoleDrafts((previous) => ({
                                ...previous,
                                [member.user_id]: event.target.value,
                              }))
                            }
                          >
                            <option value="viewer">
                              Наблюдатель
                            </option>

                            <option value="manager">
                              Менеджер
                            </option>

                            <option value="admin">
                              Администратор
                            </option>
                          </select>

                          <button
                            className="admin-staff-save"
                            type="button"
                            disabled={
                              !isActive ||
                              !changed ||
                              savingUser !== null
                            }
                            onClick={() =>
                              handleRoleUpdate(member.user_id)
                            }
                          >
                            Сохранить роль
                          </button>
                        </td>

                        <td>
                          <button
                            className="admin-staff-save"
                            type="button"
                            disabled={
                              isSaving ||
                              savingUser !== null ||
                              member.user_id === user?.id
                            }
                            onClick={() =>
                              handleStaffStatusChange(
                                member.user_id,
                                !isActive
                              )
                            }
                          >
                            {isSaving ? (
                              'Сохраняем...'
                            ) : isActive ? (
                              <>
                                <UserX size={14} />
                                Уволить
                              </>
                            ) : (
                              <>
                                <UserCheck size={14} />
                                Восстановить
                              </>
                            )}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

      </div>
    </main>
  );
}