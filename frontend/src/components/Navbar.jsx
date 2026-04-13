import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';

export default function Navbar({ title = 'FASTFOOD POS' }) {
  const location = useLocation();
  const navigate = useNavigate();
  const isAdmin = localStorage.getItem('ff_isAdmin') === 'true';

  const navLinks = [
    { to: '/',      label: 'HOME' },
    { to: '/pos',   label: 'POS',   adminOnly: true },
    { to: '/admin', label: 'ADMIN', adminOnly: false },
  ];

  const visibleLinks = navLinks.filter(l => !l.adminOnly || isAdmin);

  return (
    <nav className="navbar sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-3 group">
            <div className="bg-[#E4002B] rounded-full w-10 h-10 flex items-center justify-center text-white font-black text-lg shadow-glow">
              🍗
            </div>
            <div>
              <div className="font-black text-lg leading-none tracking-wider text-white">FASTFOOD</div>
              <div className="text-[#E4002B] text-xs font-black tracking-widest leading-none mt-0.5">POS SYSTEM</div>
            </div>
          </Link>

          {/* Nav Links */}
          <div className="hidden md:flex items-center gap-1">
            {visibleLinks.map(({ to, label }) => {
              const active = location.pathname === to;
              return (
                <Link key={to} to={to}
                  className={`px-5 py-2 rounded-xl font-bold text-sm transition-all ${
                    active
                      ? 'bg-[#E4002B] text-white shadow-glow'
                      : 'text-[#660000] hover:text-white hover:bg-[#0A0A0A]'
                  }`}>
                  {label}
                </Link>
              );
            })}
          </div>

          {/* Right badge + Logout */}
          <div className="hidden md:flex items-center gap-2">
            {isAdmin && (
              <button
                onClick={() => { localStorage.removeItem('ff_isAdmin'); navigate('/'); }}
                className="bg-[#0A0A0A] border border-[#1E0000] rounded-full px-4 py-1.5 text-xs font-bold text-[#660000] hover:text-white hover:border-[#E4002B] transition-all cursor-pointer"
              >
                LOGOUT
              </button>
            )}
            <div className="bg-[#0A0A0A] border border-[#1E0000] rounded-full px-4 py-1.5 flex items-center gap-2">
              <div className="w-2 h-2 bg-[#E4002B] rounded-full animate-pulse" />
              <span className="text-[#660000] text-xs font-bold">LIVE</span>
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
}
