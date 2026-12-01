import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Menu, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();

  const isHome = location.pathname === '/';

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const getDashboardPath = () => {
    if (!user) return '/login';
    if (user.role === 'admin') return '/admin/dashboard';
    if (user.role === 'petugas') return '/petugas/dashboard';
    return '/penyewa/dashboard';
  };

  const isActive = (path) => location.pathname === path;

  const navPositionClass = isHome ? 'fixed top-0 inset-x-0' : 'sticky top-0';
  const navSurfaceClass =
    isHome && !scrolled && !mobileMenuOpen
      ? 'bg-gradient-to-b from-black/50 to-transparent border-b border-transparent'
      : 'bg-[#111110]/95 backdrop-blur-md border-b border-white/10';

  const linkClass = (active) =>
    `text-[13px] tracking-wide transition-colors duration-200 ${
      active ? 'text-white font-medium' : 'text-white/80 hover:text-white font-normal'
    }`;

  return (
    <nav className={`${navPositionClass} ${navSurfaceClass} z-50 text-white transition-all duration-300`}>
      <div className="max-w-[1400px] mx-auto px-6 sm:px-10">
        <div className="grid grid-cols-3 items-center h-20">
          {/* Left Navigation */}
          <div className="flex items-center">
            <div className="hidden md:flex items-center gap-8">
              <a href="/#tentang" className={linkClass(false)}>
                Tentang
              </a>
              <Link to="/lapangan" className={linkClass(isActive('/lapangan'))}>
                Katalog
              </Link>
            </div>

            {/* Mobile Menu Toggle */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label="Toggle Menu"
              className="md:hidden p-1.5 -ml-1.5 text-white/85 hover:text-white transition-colors cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>

          {/* Center Brand Text Only */}
          <div className="flex justify-center">
            <Link
              to="/"
              className="font-serif text-xl sm:text-2xl tracking-[0.24em] uppercase text-white font-normal select-none hover:opacity-85 transition-opacity"
            >
              Bemberno
            </Link>
          </div>

          {/* Right Navigation */}
          <div className="flex items-center justify-end gap-6 sm:gap-8">
            <div className="hidden md:flex items-center gap-8">
              <a href="/#cara-booking" className={linkClass(false)}>
                Cara Booking
              </a>

              {isAuthenticated ? (
                <div className="relative">
                  <button
                    onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                    className="text-[13px] tracking-wide text-white/90 hover:text-white transition-colors cursor-pointer"
                  >
                    {user?.nama}
                  </button>

                  <AnimatePresence>
                    {userDropdownOpen && (
                      <>
                        <div className="fixed inset-0 z-40" onClick={() => setUserDropdownOpen(false)} />
                        <motion.div
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: 6 }}
                          transition={{ duration: 0.15 }}
                          className="absolute right-0 mt-3 w-44 bg-[#181816] border border-white/15 py-1.5 z-50 text-xs text-stone-200 shadow-2xl"
                        >
                          <div className="py-1">
                            <Link
                              to={getDashboardPath()}
                              onClick={() => setUserDropdownOpen(false)}
                              className="block px-4 py-2 hover:bg-white/5 text-stone-200 hover:text-white transition-colors"
                            >
                              Dashboard
                            </Link>
                            <Link
                              to="/profile"
                              onClick={() => setUserDropdownOpen(false)}
                              className="block px-4 py-2 hover:bg-white/5 text-stone-200 hover:text-white transition-colors"
                            >
                              Profile
                            </Link>
                          </div>

                          <div className="border-t border-white/10 pt-1">
                            <button
                              onClick={() => {
                                setUserDropdownOpen(false);
                                logout();
                              }}
                              className="w-full text-left px-4 py-2 hover:bg-white/5 text-stone-400 hover:text-white transition-colors cursor-pointer"
                            >
                              Keluar
                            </button>
                          </div>
                        </motion.div>
                      </>
                    )}
                  </AnimatePresence>
                </div>
              ) : (
                <>
                  <Link to="/login" className={linkClass(isActive('/login'))}>
                    Masuk
                  </Link>
                  <Link
                    to="/register"
                    className="text-[13px] tracking-wide text-white border-b border-white/40 hover:border-white pb-0.5 transition-colors"
                  >
                    Daftar
                  </Link>
                </>
              )}
            </div>

            {/* Mobile right quick link */}
            <Link
              to={isAuthenticated ? getDashboardPath() : '/lapangan'}
              className="md:hidden text-xs tracking-wide text-white/85 hover:text-white"
            >
              {isAuthenticated ? 'Dashboard' : 'Katalog'}
            </Link>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="md:hidden px-6 pb-6 pt-2 bg-[#111110] border-b border-white/10 space-y-3 text-sm"
          >
            <Link
              to="/"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2 text-white/85 hover:text-white border-b border-white/5"
            >
              Beranda
            </Link>
            <a
              href="/#tentang"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2 text-white/85 hover:text-white border-b border-white/5"
            >
              Tentang
            </a>
            <Link
              to="/lapangan"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2 text-white/85 hover:text-white border-b border-white/5"
            >
              Katalog Lapangan
            </Link>
            <a
              href="/#cara-booking"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2 text-white/85 hover:text-white border-b border-white/5"
            >
              Cara Booking
            </a>

            <div className="pt-2 flex flex-col gap-2.5">
              {isAuthenticated ? (
                <>
                  <Link
                    to={getDashboardPath()}
                    onClick={() => setMobileMenuOpen(false)}
                    className="w-full py-2.5 text-center border border-white/25 text-white text-xs tracking-wider uppercase"
                  >
                    Dashboard ({user?.role})
                  </Link>
                  <button
                    onClick={() => {
                      setMobileMenuOpen(false);
                      logout();
                    }}
                    className="w-full py-2.5 text-center text-stone-400 hover:text-white text-xs tracking-wider uppercase cursor-pointer"
                  >
                    Keluar
                  </button>
                </>
              ) : (
                <div className="grid grid-cols-2 gap-3 pt-1">
                  <Link
                    to="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="py-2.5 text-center border border-white/25 text-white text-xs tracking-wider uppercase"
                  >
                    Masuk
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMobileMenuOpen(false)}
                    className="py-2.5 text-center bg-white text-[#111110] text-xs font-medium tracking-wider uppercase"
                  >
                    Daftar
                  </Link>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
}
