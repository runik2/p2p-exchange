'use client';

import { useState } from 'react';
import { useAuth } from '@/lib/auth';

export default function Navbar() {
  const { user, logout, isAuthenticated } = useAuth();
  const [isOpen, setIsOpen] = useState(false);

  const handleLogout = async () => {
    try {
      await logout();
      window.location.href = '/';
    } catch (error) {
      console.error('Logout failed:', error);
    }
  };

  return (
    <nav className="glass fixed top-0 left-0 right-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-primary to-secondary rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-xl">P2P</span>
            </div>
            <span className="text-white font-bold text-xl hidden sm:block">
              Exchange
            </span>
          </div>

          <div className="flex items-center gap-4">
            {isAuthenticated && (
              <>
                <span className="text-slate-300 hidden sm:block">
                  {user?.full_name || user?.email}
                </span>
                <div className="w-8 h-8 bg-gradient-to-br from-primary to-secondary rounded-full flex items-center justify-center text-white font-semibold">
                  {user?.email?.[0].toUpperCase()}
                </div>
                <button
                  onClick={handleLogout}
                  className="bg-red-500/20 hover:bg-red-500/40 text-red-400 px-4 py-2 rounded-lg transition-all duration-300"
                >
                  Выйти
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
