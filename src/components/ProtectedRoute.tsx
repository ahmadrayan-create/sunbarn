import { useEffect, useState, type ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { BackendNotice } from './BackendNotice';
import { useLanguage } from '../context/LanguageContext';
import { isBackendConnected, supabase } from '../lib/supabase';

export function ProtectedRoute({ children }: { children: ReactNode }) {
  const { t } = useLanguage();
  const [checking, setChecking] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);

  useEffect(() => {
    const client = supabase;
    if (!client || !isBackendConnected()) {
      setChecking(false);
      return;
    }

    let mounted = true;
    void client.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      setAuthenticated(Boolean(data.session));
      setChecking(false);
    });

    const { data: sub } = client.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;
      setAuthenticated(Boolean(session));
    });

    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  if (!isBackendConnected()) {
    return <BackendNotice />;
  }

  if (checking) {
    return (
      <div className="min-h-screen bg-milk text-ink flex items-center justify-center px-4">
        <p className="font-mono-tabular text-sm text-muted">{t.app.loading}</p>
      </div>
    );
  }

  if (!authenticated) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
}
