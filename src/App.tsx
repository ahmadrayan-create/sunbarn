import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'motion/react';
import { OwnerLayout } from './components/OwnerLayout';
import { ProtectedRoute } from './components/ProtectedRoute';
import { LanguageProvider } from './context/LanguageContext';
import { AnimalDetailPage } from './pages/AnimalDetailPage';
import { BillingPage } from './pages/BillingPage';
import { HealthPage } from './pages/HealthPage';
import { HerdPage } from './pages/HerdPage';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { MoneyPage } from './pages/MoneyPage';
import { MunshiPage } from './pages/MunshiPage';
import { OwnerDashboardPage } from './pages/OwnerDashboardPage';
import { SettingsPage } from './pages/SettingsPage';
import { SignupPage } from './pages/SignupPage';
import { SunPage } from './pages/SunPage';

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <LanguageProvider>
        <div className="paper-grain-overlay" aria-hidden="true" />
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<LandingPage />} />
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
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </LanguageProvider>
    </MotionConfig>
  );
}
