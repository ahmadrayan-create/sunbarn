import { Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'motion/react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { OwnerLayout } from './components/OwnerLayout';
import { ProtectedRoute } from './components/ProtectedRoute';
import { RegisterSkeleton } from './components/RegisterSkeleton';
import { RouteMeta } from './components/RouteMeta';
import { LanguageProvider } from './context/LanguageContext';
import { ToastProvider } from './components/Toast';
import { AnimalDetailPage } from './pages/AnimalDetailPage';
import { BillingPage } from './pages/BillingPage';
import { HealthPage } from './pages/HealthPage';
import { HerdPage } from './pages/HerdPage';
import { HowItWorksPage } from './pages/HowItWorksPage';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { MoneyPage } from './pages/MoneyPage';
import { MunshiPage } from './pages/MunshiPage';
import { OwnerDashboardPage } from './pages/OwnerDashboardPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { SettingsPage } from './pages/SettingsPage';
import { SignupPage } from './pages/SignupPage';
import { SunPage } from './pages/SunPage';

function RegisterRouteFallback() {
  return (
    <div className="min-h-screen bg-milk text-ink px-4 sm:px-8 py-10">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="pb-4 border-b border-hairline flex items-center justify-between">
          <div className="h-6 w-32 bg-milk-2 rounded-[2px]" />
          <div className="h-6 w-20 bg-milk-2 rounded-[2px]" />
        </div>
        <RegisterSkeleton rows={6} />
      </div>
    </div>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ErrorBoundary>
        <LanguageProvider>
          <ToastProvider>
            <div className="paper-grain-overlay" aria-hidden="true" />
            <BrowserRouter>
              <RouteMeta />
              <Suspense fallback={<RegisterRouteFallback />}>
                <Routes>
                  <Route path="/" element={<LandingPage />} />
                  <Route path="/how-it-works" element={<HowItWorksPage />} />
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/signup" element={<SignupPage />} />
                  <Route path="/m" element={<Navigate to="/m/OKARA1" replace />} />
                  <Route path="/m/:farmCode" element={<MunshiPage />} />
                  <Route
                    path="/app"
                    element={
                      <ProtectedRoute>
                        <OwnerLayout />
                      </ProtectedRoute>
                    }
                  >
                    <Route index element={<OwnerDashboardPage />} />
                    <Route path="herd" element={<HerdPage />} />
                    <Route path="money" element={<MoneyPage />} />
                    <Route path="sun" element={<SunPage />} />
                    <Route path="health" element={<HealthPage />} />
                    <Route path="animals/:id" element={<AnimalDetailPage />} />
                    <Route path="settings" element={<SettingsPage />} />
                    <Route path="billing" element={<BillingPage />} />
                  </Route>
                  <Route path="*" element={<NotFoundPage />} />
                </Routes>
              </Suspense>
            </BrowserRouter>
          </ToastProvider>
        </LanguageProvider>
      </ErrorBoundary>
    </MotionConfig>
  );
}
