import { useEffect, useState, type ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { RegisterSkeleton } from './RegisterSkeleton';
import { useLanguage } from '../context/LanguageContext';
import { supabase } from '../lib/supabase';
import {
  getDemoSession,
  initDataSource,
  setDataMode,
  setDemoSession,
  withTimeout,
} from '../services/dataSource';

export function ProtectedRoute({ children }: { children: ReactNode }) {
  const { t } = useLanguage();
  const location = useLocation();
  const [checking, setChecking] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);

  useEffect(() => {
    let mounted = true;
    const params = new URLSearchParams(location.search);
    const urlDemo = params.get('demo') === '1';

    const checkAuth = async () => {
      await initDataSource().catch(() => 'demo');

      if (urlDemo) {
        setDataMode('demo', true);
        if (!getDemoSession()) {
          setDemoSession('demo-farm-okara1', 'demo@sunbarn.pk');
        }
        if (mounted) {
          setAuthenticated(true);
          setChecking(false);
        }
        return;
      }

      if (getDemoSession()) {
        if (mounted) {
          setAuthenticated(true);
          setChecking(false);
        }
        return;
      }

      if (!supabase) {
        if (mounted) {
          setAuthenticated(false);
          setChecking(false);
        }
        return;
      }

      try {
        const { data } = await withTimeout(
          supabase.auth.getSession(),
          4500,
          'Auth session check timed out',
        );
        if (mounted) {
          setAuthenticated(Boolean(data.session) || Boolean(getDemoSession()));
        }
      } catch {
        if (mounted) {
          setAuthenticated(Boolean(getDemoSession()));
        }
      } finally {
        if (mounted) setChecking(false);
      }
    };

    void checkAuth();

    const sub = supabase?.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;
      setAuthenticated(Boolean(session) || Boolean(getDemoSession()));
    });

    return () => {
      mounted = false;
      sub?.data.subscription.unsubscribe();
    };
  }, [location.search]);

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
