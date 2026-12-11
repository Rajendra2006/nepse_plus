import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { TimezoneProvider } from './context/TimezoneContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AppShell } from './components/layout/AppShell';
import { MarketOverviewPage } from './pages/MarketOverviewPage';
import { ScreenerPage } from './pages/ScreenerPage';
import { StockDetailPage } from './pages/StockDetailPage';
import { TechnicalAnalysisPage } from './pages/TechnicalAnalysisPage';
import { FundamentalAnalysisPage } from './pages/FundamentalAnalysisPage';
import { HeatmapPage } from './pages/HeatmapPage';
import { SectorsPage } from './pages/SectorsPage';
import { BrokersPage } from './pages/BrokersPage';
import { IpoFpoPage } from './pages/IpoFpoPage';
import { PortfolioPage } from './pages/PortfolioPage';
import { WatchlistPage } from './pages/WatchlistPage';
import { SignalsPage } from './pages/SignalsPage';
import { NewsPage } from './pages/NewsPage';
import { LoginPage, RegisterPage, ResetPasswordPage } from './pages/AuthPages';
import { SettingsPage } from './pages/SettingsPage';
import { AdminPage } from './pages/AdminPage';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

function AdminRoute({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== 'ADMIN') return <Navigate to="/" replace />;
  return <>{children}</>;
}

export default function App() {
  return (
    <ThemeProvider>
      <TimezoneProvider>
        <AuthProvider>
          <BrowserRouter>
            <AppShell>
              <Routes>
              <Route path="/" element={<MarketOverviewPage />} />
              <Route path="/screener" element={<ScreenerPage />} />
              <Route path="/stocks/:symbol" element={<StockDetailPage />} />
              <Route path="/technical-analysis" element={<TechnicalAnalysisPage />} />
              <Route path="/fundamental-analysis" element={<FundamentalAnalysisPage />} />
              <Route path="/heatmap" element={<HeatmapPage />} />
              <Route path="/sectors" element={<SectorsPage />} />
              <Route path="/brokers" element={<BrokersPage />} />
              <Route path="/ipo-fpo" element={<IpoFpoPage />} />
              <Route path="/signals" element={<SignalsPage />} />
              <Route path="/news" element={<NewsPage />} />

              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/reset-password" element={<ResetPasswordPage />} />

              <Route
                path="/portfolio"
                element={
                  <ProtectedRoute>
                    <PortfolioPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/watchlist"
                element={
                  <ProtectedRoute>
                    <WatchlistPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/settings"
                element={
                  <ProtectedRoute>
                    <SettingsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin"
                element={
                  <AdminRoute>
                    <AdminPage />
                  </AdminRoute>
                }
              />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </AppShell>
        </BrowserRouter>
      </AuthProvider>
      </TimezoneProvider>
    </ThemeProvider>
  );
}
