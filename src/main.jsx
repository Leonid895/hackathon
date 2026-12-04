import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter } from 'react-router-dom';

import App from './App.jsx';
import { supabase } from './lib/supabase.js';
import { AuthProvider } from './context/AuthProvider.jsx';

import './styles/global.css';

async function startApp() {
  const initialHash = window.location.hash.slice(1);
  const authParams = new URLSearchParams(initialHash);

  const isInviteCallback =
    authParams.get('type') === 'invite' ||
    authParams.has('error_code');

  if (isInviteCallback) {
    let callbackError =
      authParams.get('error_description') ||
      authParams.get('error') ||
      '';

    try {
      const { error } = await supabase.auth.getSession();

      if (error && !callbackError) {
        callbackError = error.message;
      }
    } catch {
      callbackError = 'Не удалось подтвердить приглашение.';
    }

    const errorQuery = callbackError
      ? `?error=${encodeURIComponent(callbackError)}`
      : '';

    // Убираем токены из URL и передаём управление HashRouter.
    window.history.replaceState(
      window.history.state,
      '',
      `${window.location.pathname}${window.location.search}#/admin/invite${errorQuery}`
    );
  }

  createRoot(document.getElementById('root')).render(
    <StrictMode>
      <HashRouter>
        <AuthProvider>
          <App />
        </AuthProvider>
      </HashRouter>
    </StrictMode>
  );
}

startApp().catch((error) => {
  console.error('Application initialization failed:', error);
});