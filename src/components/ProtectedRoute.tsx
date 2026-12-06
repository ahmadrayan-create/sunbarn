import { useEffect, useState, type ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { BackendNotice } from './BackendNotice';
import { RegisterSkeleton } from './RegisterSkeleton';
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
      <div className="min-h-screen bg-milk text-ink px-4 sm:px-8 py-12">
        <div className="max-w-5xl mx-auto">
          <RegisterSkeleton rows={5} label={t.app.loading} />
        </div>
      </div>
    );
  }

  if (!authenticated) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
}
