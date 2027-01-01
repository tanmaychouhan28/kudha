import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { Navbar } from './components/common/Navbar';
import { ScrollProgress } from './components/common/ScrollProgress';
import { MobileBottomNav } from './components/common/MobileBottomNav';
import { HomePage } from './pages/HomePage';
import { CustomerAuthPage } from './pages/customer/CustomerAuthPage';
import { SellScrapPage } from './pages/customer/SellScrapPage';
import { MyBookingsPage } from './pages/customer/MyBookingsPage';
import { ProfilePage } from './pages/customer/ProfilePage';
import { DealerAuthPage } from './pages/dealer/DealerAuthPage';
import { DealerDashboardPage } from './pages/dealer/DealerDashboardPage';

const ScrollToTop: React.FC = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname]);
  return null;
};

const AnimatedMain: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { pathname } = useLocation();
  return (
    <main key={pathname} className="flex-1 k-page-enter">
      {children}
    </main>
  );
};

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <ToastProvider>
        <BrowserRouter>
          <ScrollToTop />
          <ScrollProgress />
          <div className="min-h-screen flex flex-col bg-[#F4F1EA] text-[#1E2421] overflow-x-clip">
            <Navbar />
            <AnimatedMain>
              <Routes>
                {/* Public Homepage */}
                <Route path="/" element={<HomePage />} />

                {/* Customer Routes */}
                <Route path="/auth" element={<CustomerAuthPage />} />
                <Route path="/sell" element={<SellScrapPage />} />
                <Route path="/bookings" element={<MyBookingsPage />} />
                <Route path="/profile" element={<ProfilePage />} />

                {/* Dealer Routes */}
                <Route path="/dealer/auth" element={<DealerAuthPage />} />
                <Route path="/dealer/dashboard" element={<DealerDashboardPage />} />

                {/* Fallback */}
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </AnimatedMain>
            <MobileBottomNav />
          </div>
        </BrowserRouter>
      </ToastProvider>
    </AuthProvider>
  );
};

export default App;
