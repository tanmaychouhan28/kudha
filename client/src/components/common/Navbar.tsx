import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { LogOut, Store, User as UserIcon } from 'lucide-react';
import { KudhaLogo } from './KudhaLogo';

export const Navbar: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const isActive = (path: string) => location.pathname === path;

  return (
    <header
      className={`sticky top-0 z-40 transition-all duration-300 ${
        scrolled
          ? 'bg-[#EBE6DC]/95 backdrop-blur-md border-b-2 border-[#14452F]/20 shadow-sm'
          : 'bg-[#F4F1EA]/92 backdrop-blur-sm border-b border-[#D6CFC2]/80'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-[72px] sm:h-[78px] flex items-center justify-between gap-4">
        {/* Brand Logo */}
        <Link to="/" className="group shrink-0 transition-transform duration-200 hover:-translate-y-0.5">
          <KudhaLogo className="group-hover:[&>svg]:rotate-[-6deg] [&>svg]:transition-transform [&>svg]:duration-300" />
        </Link>

        {/* Minimal Center Navigation (no duplicates) */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#3A4F42]">
          {user?.role === 'DEALER' ? (
            <Link
              to="/dealer/dashboard"
              className={`k-nav-link transition-colors duration-200 ${
                isActive('/dealer/dashboard')
                  ? 'is-active text-[#14452F] font-bold'
                  : 'hover:text-[#14452F]'
              }`}
            >
              Dashboard
            </Link>
          ) : (
            <>
              <a href="/#how-it-works" className="k-nav-link hover:text-[#14452F] transition-colors duration-200">
                How It Works
              </a>
              <Link
                to="/sell"
                className={`k-nav-link transition-colors duration-200 ${
                  isActive('/sell') ? 'is-active text-[#14452F] font-bold' : 'hover:text-[#14452F]'
                }`}
              >
                Sell Scrap
              </Link>
              {user && (
                <Link
                  to="/bookings"
                  className={`k-nav-link transition-colors duration-200 ${
                    isActive('/bookings') ? 'is-active text-[#14452F] font-bold' : 'hover:text-[#14452F]'
                  }`}
                >
                  My Bookings
                </Link>
              )}
            </>
          )}
        </nav>

        {/* Single Clean Right Action */}
        <div className="flex items-center gap-3">
          {user ? (
            <>
              {user.role === 'CUSTOMER' && (
                <Link
                  to="/profile"
                  className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#E4F0E9] hover:bg-[#E4F0E9] text-xs font-semibold text-[#14452F] transition-all duration-200"
                >
                  <UserIcon className="w-3.5 h-3.5 text-[#227A4E]" />
                  <span>{user.fullName.split(' ')[0]}</span>
                </Link>
              )}
              {user.role === 'DEALER' && (
                <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#E4F0E9] text-xs font-semibold text-[#14452F]">
                  <Store className="w-3.5 h-3.5 text-[#227A4E]" />
                  <span>{user.dealerProfile?.businessName || user.fullName}</span>
                </span>
              )}
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[#CFE0D2] bg-white hover:bg-[#E4F0E9] hover:border-[#227A4E] text-xs font-semibold text-[#1E2421] transition-all duration-200"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Sign Out</span>
              </button>
            </>
          ) : (
            <>
              <Link
                to="/dealer/auth"
                className="k-nav-link hidden sm:inline-block text-sm font-medium text-[#5A635E] hover:text-[#14452F] transition-colors duration-200"
              >
                Dealers
              </Link>
              <Link to="/auth" className="k-btn-primary py-2 px-5 text-sm">
                Sign In
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
};

export default Navbar;
