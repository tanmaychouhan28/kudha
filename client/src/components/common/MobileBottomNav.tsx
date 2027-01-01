import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Home, PlusCircle, CalendarCheck, User, Store } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export const MobileBottomNav: React.FC = () => {
  const { user } = useAuth();
  const { pathname } = useLocation();

  if (user?.role === 'DEALER') {
    return (
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#E0E8E1] px-4 py-2 flex justify-around shadow-[0_-4px_16px_rgba(14,77,45,0.06)]">
        {[
          { to: '/dealer/dashboard', label: 'Dashboard', icon: Store },
          { to: '/', label: 'Home', icon: Home },
        ].map((item) => {
          const Icon = item.icon;
          const active = pathname === item.to;
          return (
            <Link
              key={item.label}
              to={item.to}
              className={`relative flex flex-col items-center gap-0.5 text-[11px] font-semibold px-5 py-1.5 rounded-md transition-all duration-200 active:scale-95 ${
                active ? 'text-[#14452F] bg-[#E4F0E9]' : 'text-[#6B7F73]'
              }`}
            >
              <Icon className={`w-5 h-5 ${active ? 'text-[#227A4E]' : ''}`} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    );
  }

  const items = [
    { to: '/', label: 'Home', icon: Home },
    { to: '/sell', label: 'Sell', icon: PlusCircle },
    { to: user ? '/bookings' : '/auth?redirect=/bookings', label: 'Bookings', icon: CalendarCheck, match: '/bookings' },
    { to: user ? '/profile' : '/auth?redirect=/profile', label: 'Profile', icon: User, match: '/profile' },
  ];

  return (
    <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#E0E8E1] px-2 py-1.5 grid grid-cols-4 gap-1 shadow-[0_-4px_16px_rgba(14,77,45,0.06)]">
      {items.map((item) => {
        const Icon = item.icon;
        const active = pathname === (item.match || item.to);
        return (
          <Link
            key={item.label}
            to={item.to}
            className={`relative flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-md text-[11px] font-semibold transition-all duration-200 active:scale-95 ${
              active ? 'text-[#14452F] bg-[#E4F0E9]' : 'text-[#6B7F73]'
            }`}
          >
            <Icon className={`w-5 h-5 transition-transform duration-200 ${active ? 'text-[#227A4E] scale-105' : ''}`} />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
};
