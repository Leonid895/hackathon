import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react';

import { AuthContext } from './AuthContext.js';

import { supabase } from '../lib/supabase.js';

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [role, setRole] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState(null);

  const user = session?.user ?? null;

  const userId = user?.id ?? null;

  // Получаем текущую сессию и подписываемся на её изменения.
  useEffect(() => {
    let active = true;

    async function initializeSession() {
      const { data, error } = await supabase.auth.getSession();

      if (!active) return;

      if (error) {
        setAuthError(error.message);
        setLoading(false);
        return;
      }

      setSession(data.session);
      setLoading(Boolean(data.session?.user));
    }

    initializeSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, newSession) => {
      setSession(newSession);

      if (event === 'SIGNED_OUT' || !newSession) {
        setProfile(null);
        setRole(null);
        setAuthError(null);
        setLoading(false);
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  // Загружаем профиль и роль авторизованного сотрудника.
  useEffect(() => {
    let active = true;

    async function loadStaffData() {
      if (!userId) {
        setProfile(null);
        setRole(null);
        setLoading(false);
        return;
      }

      setLoading(true);
      setAuthError(null);

      const [profileResult, roleResult] = await Promise.all([
        supabase
          .from('profiles')
          .select('id, display_name')
          .eq('id', userId)
          .maybeSingle(),

        supabase
          .from('user_roles')
          .select('role')
          .eq('user_id', userId)
          .maybeSingle(),
      ]);

      if (!active) return;

      if (profileResult.error || roleResult.error) {
        setAuthError(
          profileResult.error?.message ||
          roleResult.error?.message ||
          'Не удалось загрузить данные сотрудника.'
        );

        setProfile(null);
        setRole(null);
      } else {
        setProfile(profileResult.data);
        setRole(roleResult.data?.role ?? null);
      }

      setLoading(false);
    }

    loadStaffData();

    return () => {
      active = false;
    };
  }, [userId]);

  // Вход по электронной почте и паролю.
  const signIn = useCallback(async (email, password) => {
    return supabase.auth.signInWithPassword({
      email,
      password,
    });
  }, []);

  // Выход из аккаунта.
  const signOut = useCallback(async () => {
    return supabase.auth.signOut();
  }, []);

  const value = useMemo(
    () => ({
      session,
      user,
      profile,
      role,
      loading,
      authError,
      signIn,
      signOut,
    }),
    [session, user, profile, role, loading, authError, signIn, signOut]
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}
